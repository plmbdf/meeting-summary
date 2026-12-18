import { NextResponse } from "next/server";
import type { MeetingSummaryResponse } from "@/lib/summary";

const MAX_TRANSCRIPT_LENGTH = 20_000;
const REQUEST_TIMEOUT_MS = 30_000;

const SYSTEM_PROMPT = `Ты анализируешь расшифровку встречи и возвращаешь структурированный результат на русском языке.
Правила:
1. В summary дай краткое резюме встречи. Не придумывай факты, которых не было в тексте.
2. В tasks выпиши задачи, о которых договорились.
3. Если задач не обсуждали, поставь hasTasks: false и верни пустой массив tasks: [].
4. Указывай assignee (ответственного) и deadline (срок) ТОЛЬКО если они явно названы для конкретной задачи в тексте.
5. Не путай общие даты (например, дату релиза версии) со сроком выполнения конкретной задачи, если срок задачи не уточнён.
6. Отвечай строго по схеме JSON.`;

export async function POST(req: Request) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Сервер не настроен: отсутствует OPENAI_API_KEY." },
      { status: 500 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Некорректный формат запроса." },
      { status: 400 }
    );
  }

  const transcript =
    typeof (body as { transcript?: unknown })?.transcript === "string"
      ? (body as { transcript: string }).transcript.trim()
      : "";

  if (!transcript) {
    return NextResponse.json(
      { error: "Введите текст встречи перед отправкой." },
      { status: 400 }
    );
  }

  if (transcript.length > MAX_TRANSCRIPT_LENGTH) {
    return NextResponse.json(
      {
        error: `Текст слишком длинный. Максимум ${MAX_TRANSCRIPT_LENGTH} символов.`,
      },
      { status: 400 }
    );
  }

  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model,
        instructions: SYSTEM_PROMPT,
        input: transcript,
        text: {
          format: {
            type: "json_schema",
            name: "meeting_summary",
            strict: true,
            schema: {
              type: "object",
              additionalProperties: false,
              required: ["summary", "hasTasks", "tasks"],
              properties: {
                summary: { type: "string" },
                hasTasks: { type: "boolean" },
                tasks: {
                  type: "array",
                  items: {
                    type: "object",
                    additionalProperties: false,
                    required: ["title", "assignee", "deadline"],
                    properties: {
                      title: { type: "string" },
                      assignee: { type: ["string", "null"] },
                      deadline: { type: ["string", "null"] },
                    },
                  },
                },
              },
            },
          },
        },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("OpenAI API error:", response.status, errorText);
      return NextResponse.json(
        { error: "Не удалось обработать встречу. Попробуйте ещё раз." },
        { status: 502 }
      );
    }

    const data = await response.json();
    const outputText: string | undefined =
      data?.output_text ??
      data?.output
        ?.flatMap((item: { content?: Array<{ type?: string; text?: string }> }) =>
          item?.content ?? []
        )
        ?.find((part: { type?: string; text?: string }) => part?.type === "output_text")
        ?.text;

    if (!outputText) {
      return NextResponse.json(
        { error: "Модель вернула пустой ответ. Попробуйте повторить запрос." },
        { status: 502 }
      );
    }

    const parsed = JSON.parse(outputText) as {
      summary: string;
      hasTasks: boolean;
      tasks: Array<{
        title: string;
        assignee: string | null;
        deadline: string | null;
      }>;
    };

    const normalized: MeetingSummaryResponse = {
      summary: parsed.summary.trim(),
      hasTasks: parsed.hasTasks && parsed.tasks.length > 0,
      tasks: parsed.hasTasks
        ? parsed.tasks.map((t) => ({
            title: t.title.trim(),
            ...(t.assignee ? { assignee: t.assignee.trim() } : {}),
            ...(t.deadline ? { deadline: t.deadline.trim() } : {}),
          }))
        : [],
    };

    return NextResponse.json(normalized);
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === "AbortError";
    return NextResponse.json(
      {
        error: isTimeout
          ? "Превышено время ожидания ответа. Попробуйте ещё раз."
          : "Ошибка при обращении к сервису анализа. Попробуйте повторить запрос.",
      },
      { status: isTimeout ? 504 : 502 }
    );
  } finally {
    clearTimeout(timer);
  }
}