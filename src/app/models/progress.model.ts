export interface ProgressState {
  xp: number;
  level: number;
  streak: number;
  lastCompletionDate: string | null;
  completionsToday: number;
  completionsDate: string | null;
}

export const DEFAULT_PROGRESS: ProgressState = {
  xp: 0,
  level: 1,
  streak: 0,
  lastCompletionDate: null,
  completionsToday: 0,
  completionsDate: null,
};
