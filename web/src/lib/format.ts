// Formatting for people: sizes, rates, durations, dates. The panel's helpers (agent data) and the
// template's (app lock, durations).
import { ref } from 'vue';
const UNITS = ['B', 'KiB', 'MiB', 'GiB', 'TiB'];

export function bytes(n: number, digits = 1): string {
    let i = 0;
    while (n >= 1024 && i < UNITS.length - 1) {
        n /= 1024;
        i++;
    }
    return `${n.toFixed(i === 0 ? 0 : digits)} ${UNITS[i]}`;
}

export function rate(n: number): string {
    return bytes(n) + '/s';
}

export function pct(n: number): string {
    return `${Math.round(n)}%`;
}

export function duration(seconds: number): string {
    const d = Math.floor(seconds / 86400);
    const h = Math.floor((seconds % 86400) / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    if (d >= 7) return `${Math.floor(d / 7)} w ${d % 7} d`;
    if (d > 0) return `${d} d ${h} h`;
    if (h > 0) return `${h} h ${m} min`;
    return `${m} min`;
}

const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

/** "5 minutes ago", "in 3 days": an ISO date (the agent's) or a time in ms. */
export function ago(when?: string | number | null): string {
    if (!when) return 'never';
    const iso = when;
    const s = (new Date(when).getTime() - Date.now()) / 1000;
    const abs = Math.abs(s);
    if (abs < 60) return 'just now';
    if (abs < 3600) return rtf.format(Math.round(s / 60), 'minute');
    if (abs < 86400) return rtf.format(Math.round(s / 3600), 'hour');
    if (abs < 86400 * 30) return rtf.format(Math.round(s / 86400), 'day');
    return new Date(iso).toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function dateTime(iso: string): string {
    return new Date(iso).toLocaleString('en', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

// Untagged images come back as a full digest; the short form is what `docker ps` shows.
export function image(ref: string): string {
    return ref.startsWith('sha256:') ? ref.slice(7, 19) : ref;
}

// Formatting: durations, countdowns, times and relative dates (English UI, en-GB order).

// One shared clock for every countdown on screen, ticking each second
export const now = ref(Date.now());
setInterval(() => (now.value = Date.now()), 1000);

const timeFmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' });
const dayTimeFmt = new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
});
const dateFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

/** 21:30 today, "Tue 18 Nov, 21:30" another day. */
export function clockTime(ms: number): string {
    const d = new Date(ms);
    return sameDay(d, new Date()) ? timeFmt.format(d) : dayTimeFmt.format(d);
}

export function dateOnly(ms: number): string {
    return dateFmt.format(new Date(ms));
}

/** 90 -> "1h 30m", 1440 -> "1d", 15 -> "15m" */
export { hoursLabel, minutesLabel } from './duration';

const pad = (n: number) => String(n).padStart(2, '0');

/** Remaining time as a clock: "1d 04:12:09", "04:12:09", "12:09". */
export function countdown(ms: number): string {
    const s = Math.max(0, Math.ceil(ms / 1000));
    const d = Math.floor(s / 86400);
    const h = Math.floor((s % 86400) / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    const clock = h || d ? `${pad(h)}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
    return d ? `${d}d ${clock}` : clock;
}

/** Short remaining time for lists: "2h 14m", "3d 4h", "45s". */
export function shortLeft(ms: number): string {
    const s = Math.max(0, Math.ceil(ms / 1000));
    if (s < 60) return `${s}s`;
    const min = Math.ceil(s / 60);
    if (min < 60) return `${min}m`;
    const h = Math.floor(min / 60);
    if (h < 24) return `${h}h ${pad(min % 60)}m`;
    return `${Math.floor(h / 24)}d ${h % 24}h`;
}

/** Time until a future moment: "in 3 days", "in 5 h". */
export function inTime(ms: number): string {
    const s = Math.round((ms - Date.now()) / 1000);
    if (s <= 0) return 'expired';
    const h = Math.round(s / 3600);
    if (h < 1) return `in ${Math.max(1, Math.round(s / 60))} min`;
    if (h < 48) return `in ${h} h`;
    return `in ${Math.round(h / 24)} days`;
}
