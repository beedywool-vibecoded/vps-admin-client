// Durations as text, to the second (no dependency: the node tests import it too).

/** Minutes (to the second: 90.5 = 1h 30m 30s) as "1d 2h 30m 15s". */
export function minutesLabel(min: number): string {
    const total = Math.round(Math.abs(min) * 60);
    const d = Math.floor(total / 86400);
    const h = Math.floor((total % 86400) / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    const parts: string[] = [];
    if (d) parts.push(`${d}d`);
    if (h) parts.push(`${h}h`);
    if (m || (!parts.length && !s)) parts.push(`${m}m`);
    if (s) parts.push(`${s}s`);
    return parts.join(' ');
}

/** Hours (to the second) as "2d", "6h", "1h 30m". */
export const hoursLabel = (h: number) => (h > 0 && h % 24 === 0 ? `${h / 24}d` : minutesLabel(h * 60));
