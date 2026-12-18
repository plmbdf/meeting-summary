"use client";

import { useState, type FormEvent } from "react";
import type { MeetingSummaryResponse } from "@/lib/summary";

const MAX_LENGTH = 20_000;
const EXAMPLE_TEXT =
  "Договорились выпустить первую версию в пятницу. Аня подготовит макет, Борис проверит форму.";

export default function HomePage() {
  const [transcript, setTranscript] = useState("");
  const [result, setResult] = useState<MeetingSummaryResponse | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const runSummarize = async () => {
    setValidationError(null);
    setRequestError(null);

    const trimmed = transcript.trim();
    if (!trimmed) {
      setValidationError("Пожалуйста, введите текст встречи перед запуском обработки.");
      return;
    }

    if (trimmed.length > MAX_LENGTH) {
      setValidationError(`Текст слишком длинный. Максимум ${MAX_LENGTH.toLocaleString("ru-RU")} символов.`);
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch("/api/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript: trimmed }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        setRequestError(
          data?.error || "Не удалось обработать встречу. Попробуйте повторить запрос."
        );
        return;
      }

      setResult(data as MeetingSummaryResponse);
    } catch {
      setRequestError(
        "Не удалось связаться с сервером. Проверьте подключение и попробуйте снова."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runSummarize();
  };

  const handleUseExample = () => {
    setTranscript(EXAMPLE_TEXT);
    setValidationError(null);
    setRequestError(null);
  };

  const handleClear = () => {
    setTranscript("");
    setResult(null);
    setValidationError(null);
    setRequestError(null);
  };

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        {/* Заголовок */}
        <header className="mb-8">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
            <span className="h-1.5 w-1.5 rounded-full bg-indigo-600" />
            AI-помощник для встреч
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Резюме встречи
          </h1>
          <p className="mt-2 text-base text-slate-600">
            Вставьте расшифровку разговора — приложение выделит главные договорённости и список задач.
          </p>
        </header>

        {/* Форма ввода */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <form onSubmit={handleSubmit} noValidate>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="transcript"
                className="text-sm font-semibold text-slate-800"
              >
                Текст расшифровки встречи
              </label>
              <div className="flex items-center gap-3 text-xs">
                <button
                  type="button"
                  onClick={handleUseExample}
                  disabled={isLoading}
                  className="font-medium text-indigo-600 transition hover:text-indigo-800 disabled:opacity-50"
                >
                  Вставить пример
                </button>
                {transcript && (
                  <button
                    type="button"
                    onClick={handleClear}
                    disabled={isLoading}
                    className="text-slate-500 transition hover:text-slate-700 disabled:opacity-50"
                  >
                    Очистить
                  </button>
                )}
              </div>
            </div>

            <textarea
              id="transcript"
              value={transcript}
              onChange={(e) => {
                setTranscript(e.target.value);
                if (validationError) setValidationError(null);
              }}
              placeholder="Вставьте сюда расшифровку встречи..."
              rows={7}
              disabled={isLoading}
              className={`w-full resize-y rounded-xl border bg-slate-50/60 px-4 py-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 transition focus:bg-white focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60 ${
                validationError
                  ? "border-rose-400 focus:border-rose-500 focus:ring-rose-200"
                  : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-100"
              }`}
            />

            <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
              <span>
                {validationError ? (
                  <span className="font-medium text-rose-600">{validationError}</span>
                ) : (
                  "Ответственные и сроки указываются только если они названы в тексте."
                )}
              </span>
              <span
                className={
                  transcript.length > MAX_LENGTH ? "font-semibold text-rose-600" : ""
                }
              >
                {transcript.length.toLocaleString("ru-RU")} / {MAX_LENGTH.toLocaleString("ru-RU")}
              </span>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={isLoading}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-indigo-400"
              >
                {isLoading && (
                  <svg
                    className="h-4 w-4 animate-spin text-white"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                    />
                  </svg>
                )}
                {isLoading ? "Обрабатываем..." : "Сделать резюме"}
              </button>
            </div>
          </form>

          {/* Ошибка сервера / сети */}
          {requestError && !isLoading && (
            <div
              role="alert"
              className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            >
              <span>{requestError}</span>
              <button
                type="button"
                onClick={() => void runSummarize()}
                className="rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
              >
                Повторить
              </button>
            </div>
          )}
        </section>

        {/* Результат */}
        {result && (
          <div className="mt-8 space-y-5">
            {/* Блок 1: Резюме встречи */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="text-lg font-semibold text-slate-900">
                Резюме встречи
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-700 whitespace-pre-line">
                {result.summary}
              </p>
            </section>

            {/* Блок 2: Задачи */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-semibold text-slate-900">Задачи</h2>
                {result.hasTasks && (
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                    {result.tasks.length}
                  </span>
                )}
              </div>

              {!result.hasTasks || result.tasks.length === 0 ? (
                <p className="mt-3 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                  На этой встрече конкретные задачи не обсуждались.
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-slate-100">
                  {result.tasks.map((task, idx) => (
                    <li
                      key={`${task.title}-${idx}`}
                      className="py-3 first:pt-0 last:pb-0"
                    >
                      <div className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:justify-between">
                        <p className="text-sm font-medium text-slate-900">
                          {task.assignee ? (
                            <>
                              <span className="font-semibold text-indigo-700">
                                {task.assignee}
                              </span>
                              <span className="text-slate-400"> — </span>
                            </>
                          ) : null}
                          {task.title}
                        </p>
                        {task.deadline && (
                          <span className="inline-flex w-fit shrink-0 items-center rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">
                            Срок: {task.deadline}
                          </span>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}
      </div>
    </main>
  );
}