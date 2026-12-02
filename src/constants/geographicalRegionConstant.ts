/**
 * Each level (depth) of the Geographic Mission's Region tree has its own colour
 * so users can tell the hierarchy apart inside select inputs.
 * Level 1 = root, level 7+ falls back to black.
 */
export const GEOGRAPHICAL_REGION_LEVEL_COLORS: Record<number, string> = {
  1: "#000000",
  2: "#c00000",
  3: "#4472c4",
  4: "#538135",
  5: "#7030a0",
  6: "#ed7d31",
  7: "#000000",
};

const DEFAULT_LEVEL_COLOR = "#000000";

export function geographicalRegionLevelColor(level?: number | string | null): string {
  const key = Number(level);
  return GEOGRAPHICAL_REGION_LEVEL_COLORS[key] ?? DEFAULT_LEVEL_COLOR;
}
