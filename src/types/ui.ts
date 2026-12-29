/** Visual tones shared by status badges and other feedback components. */
export const STATUS_TONES = [
  "primary",
  "info",
  "success",
  "warning",
  "danger",
  "neutral",
] as const;

export type StatusTone = (typeof STATUS_TONES)[number];
