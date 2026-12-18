/**
 * Builds and downloads iCalendar (.ics, RFC 5545) files for a single event.
 * Used by the `<pnp-add-to-calendar>` web component. Loaded on demand.
 */

export interface ICalendarEventInput {
    /** Event title (SUMMARY). */
    title?: string;
    /** Start date. Timed events: any value `Date` can parse. All-day events: the calendar date written in the value. */
    start?: string;
    /** End date. Optional. For all-day events, the last day of the event (inclusive). */
    end?: string;
    /** If true, the event is created as an all-day event. */
    allDay?: boolean;
    /** Event location. */
    location?: string;
    /** Event description. HTML is converted to plain text. */
    description?: string;
    /** Link back to the item. Added as the URL property and at the end of the description. */
    url?: string;
    /** Stable identifier, so that importing the same event again updates it instead of duplicating it. */
    uid?: string;
}

export type CalendarEventError = 'missingStart' | 'invalidStart' | 'invalidEnd' | 'endBeforeStart';

export interface ICalendarEventResult {
    /** The .ics file content, when the input is valid. */
    content?: string;
    /** The reason the input is invalid. */
    error?: CalendarEventError;
}

const PRODUCT_ID = '-//PnP//Modern Search//EN';
const UID_DOMAIN = 'pnp-modern-search';
const MAX_LINE_OCTETS = 75;
const ONE_HOUR_MS = 60 * 60 * 1000;
const DATE_ONLY_PATTERN = /^\s*(\d{4})-(\d{2})-(\d{2})/;

/**
 * Converts a value that may contain HTML (ex: hit-highlighted summaries) to plain text.
 */
export function toPlainText(value: string | undefined): string {
    if (!value) {
        return '';
    }
    let text = value;
    if (text.indexOf('<') !== -1 && typeof DOMParser !== 'undefined') {
        // DOMParser builds an inert document: scripts are not executed and resources are not loaded.
        text = new DOMParser().parseFromString(text, 'text/html').body.textContent || '';
    }
    return text.replace(/\r\n?/g, '\n').trim();
}

/**
 * Escapes a TEXT value (RFC 5545 section 3.3.11).
 */
export function escapeText(value: string): string {
    return value
        .replace(/\\/g, '\\\\')
        .replace(/\r\n?/g, '\n')
        .replace(/\n/g, '\\n')
        .replace(/;/g, '\\;')
        .replace(/,/g, '\\,');
}

function utf8Length(codePoint: number): number {
    if (codePoint < 0x80) return 1;
    if (codePoint < 0x800) return 2;
    if (codePoint < 0x10000) return 3;
    return 4;
}

/**
 * Folds a content line so that no line is longer than 75 octets (RFC 5545 section 3.1).
 * Continuation lines start with a single space. Multi-byte characters are never split.
 */
export function foldLine(line: string): string {
    const parts: string[] = [];
    let current = '';
    let currentOctets = 0;

    for (const char of Array.from(line)) {
        const octets = utf8Length(char.codePointAt(0));
        // Continuation lines start with a space, which counts toward the limit
        const limit = parts.length === 0 ? MAX_LINE_OCTETS : MAX_LINE_OCTETS - 1;
        if (currentOctets + octets > limit) {
            parts.push(current);
            current = '';
            currentOctets = 0;
        }
        current += char;
        currentOctets += octets;
    }
    parts.push(current);

    return parts.join('\r\n ');
}

function pad(value: number): string {
    return value < 10 ? `0${value}` : `${value}`;
}

/**
 * Formats a date as a UTC DATE-TIME value (ex: 20260415T140000Z).
 */
export function formatUtcDateTime(date: Date): string {
    return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}`
        + `T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`;
}

function formatDate(date: Date): string {
    return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}`;
}

function parseDateTime(value: string | undefined): Date | undefined {
    if (!value || !value.trim()) {
        return undefined;
    }
    const parsed = new Date(value.trim());
    return isNaN(parsed.getTime()) ? undefined : parsed;
}

/**
 * Reads the calendar date written in the value (ex: "2026-04-15T00:00:00Z" gives April 15),
 * ignoring the time and time zone so that the day never shifts.
 * Values that are not ISO dates are parsed and their local date is used.
 * Returns the date at midnight UTC.
 */
function parseCalendarDate(value: string | undefined): Date | undefined {
    if (!value || !value.trim()) {
        return undefined;
    }
    const match = value.match(DATE_ONLY_PATTERN);
    if (match) {
        const year = Number(match[1]);
        const month = Number(match[2]);
        const day = Number(match[3]);
        const date = new Date(Date.UTC(year, month - 1, day));
        // Reject impossible dates such as 2026-02-31
        if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
            return undefined;
        }
        return date;
    }
    const parsed = parseDateTime(value);
    return parsed ? new Date(Date.UTC(parsed.getFullYear(), parsed.getMonth(), parsed.getDate())) : undefined;
}

function addUtcDays(date: Date, days: number): Date {
    return new Date(date.getTime() + days * 24 * ONE_HOUR_MS);
}

function hasControlCharacters(value: string): boolean {
    return Array.from(value).some(char => {
        const code = char.charCodeAt(0);
        return code < 32 || code === 127;
    });
}

function isWebUrl(value: string): boolean {
    // The URL parser silently drops CR, LF and tabs, but the original string is written to the file:
    // reject them so that a URL cannot add lines (properties) to the calendar file.
    if (hasControlCharacters(value)) {
        return false;
    }
    try {
        const protocol = new URL(value).protocol;
        return protocol === 'https:' || protocol === 'http:';
    } catch {
        return false;
    }
}

function createUid(uid: string | undefined): string {
    // Keep the identifier as supplied (escaped as TEXT), so that distinct identifiers give distinct UIDs
    const stable = escapeText((uid || '').trim());
    if (stable) {
        return stable.indexOf('@') === -1 ? `${stable}@${UID_DOMAIN}` : stable;
    }
    return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}@${UID_DOMAIN}`;
}

/**
 * Builds the content of an .ics file for one event.
 * @param event the event
 * @param now the creation time (DTSTAMP). Defaults to the current time.
 */
export function buildCalendarFile(event: ICalendarEventInput, now: Date = new Date()): ICalendarEventResult {

    if (!event.start || !event.start.trim()) {
        return { error: 'missingStart' };
    }

    const dateLines: string[] = [];

    if (event.allDay) {
        const start = parseCalendarDate(event.start);
        if (!start) {
            return { error: 'invalidStart' };
        }
        let lastDay = start;
        if (event.end && event.end.trim()) {
            const end = parseCalendarDate(event.end);
            if (!end) {
                return { error: 'invalidEnd' };
            }
            if (end.getTime() < start.getTime()) {
                return { error: 'endBeforeStart' };
            }
            lastDay = end;
        }
        // DTEND is exclusive for all-day events: the day after the last day
        dateLines.push(`DTSTART;VALUE=DATE:${formatDate(start)}`);
        dateLines.push(`DTEND;VALUE=DATE:${formatDate(addUtcDays(lastDay, 1))}`);
    } else {
        const start = parseDateTime(event.start);
        if (!start) {
            return { error: 'invalidStart' };
        }
        let end = new Date(start.getTime() + ONE_HOUR_MS);
        if (event.end && event.end.trim()) {
            const parsedEnd = parseDateTime(event.end);
            if (!parsedEnd) {
                return { error: 'invalidEnd' };
            }
            if (parsedEnd.getTime() < start.getTime()) {
                return { error: 'endBeforeStart' };
            }
            end = parsedEnd;
        }
        dateLines.push(`DTSTART:${formatUtcDateTime(start)}`);
        // DTEND must be later than DTSTART: a zero-duration event has no DTEND (RFC 5545 section 3.6.1)
        if (end.getTime() > start.getTime()) {
            dateLines.push(`DTEND:${formatUtcDateTime(end)}`);
        }
    }

    const url = (event.url || '').trim();
    const validUrl = url && isWebUrl(url) ? url : '';

    let description = toPlainText(event.description);
    if (validUrl) {
        description = description ? `${description}\n\n${validUrl}` : validUrl;
    }

    const lines: string[] = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        `PRODID:${PRODUCT_ID}`,
        'CALSCALE:GREGORIAN',
        'METHOD:PUBLISH',
        'BEGIN:VEVENT',
        `UID:${createUid(event.uid)}`,
        `DTSTAMP:${formatUtcDateTime(now)}`,
        ...dateLines,
        `SUMMARY:${escapeText(toPlainText(event.title))}`
    ];

    const location = toPlainText(event.location);
    if (location) {
        lines.push(`LOCATION:${escapeText(location)}`);
    }
    if (description) {
        lines.push(`DESCRIPTION:${escapeText(description)}`);
    }
    if (validUrl) {
        lines.push(`URL:${validUrl}`);
    }

    lines.push('END:VEVENT', 'END:VCALENDAR');

    return { content: lines.map(foldLine).join('\r\n') + '\r\n' };
}

/**
 * Returns a file name that is safe on all operating systems, with the .ics extension.
 */
export function getCalendarFileName(name: string | undefined): string {
    const safe = Array.from(toPlainText(name).replace(/\s+/g, ' '))
        .filter(char => char.charCodeAt(0) > 31)
        .join('')
        .replace(/[<>:"/\\|?*]/g, '')
        .replace(/ +/g, ' ')
        .trim()
        .slice(0, 120)
        .replace(/\.+$/, '');
    return `${safe || 'event'}.ics`;
}

/**
 * Starts the download of an .ics file.
 */
export function downloadCalendarFile(content: string, fileName: string): void {
    const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = fileName;
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    // Revoke after the browser has started the download
    setTimeout(() => URL.revokeObjectURL(url), 0);
}
