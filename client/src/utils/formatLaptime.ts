/**
 * Formats a lap time in milliseconds to a human-readable string.
 * Example: 83456 → "1:23.456"
 */
export function formatLaptime(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const millis = ms % 1000;
  return `${minutes}:${String(seconds).padStart(2, "0")}.${String(millis).padStart(3, "0")}`;
}

/**
 * Formats the gap between my laptime and benchmark in seconds.
 * Example: 1234ms difference → "+1.234s"
 */
export function formatGapMs(myLaptimeMs: number, benchmarkMs: number): string {
  const diffMs = myLaptimeMs - benchmarkMs;
  const sign = diffMs >= 0 ? "+" : "-";
  const abs = Math.abs(diffMs);
  const seconds = Math.floor(abs / 1000);
  const millis = abs % 1000;
  return `${sign}${seconds}.${String(millis).padStart(3, "0")}s`;
}
