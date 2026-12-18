export interface TaskItem {
  title: string;
  assignee?: string;
  deadline?: string;
}

export interface MeetingSummaryResponse {
  summary: string;
  hasTasks: boolean;
  tasks: TaskItem[];
}