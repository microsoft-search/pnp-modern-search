import { buildCalendarFile, downloadCalendarFile, escapeText, foldLine, getCalendarFileName, toPlainText } from './CalendarFileHelper';

const NOW = new Date(Date.UTC(2026, 0, 2, 3, 4, 5));

function contentLines(content: string): string[] {
    // Unfold continuation lines (RFC 5545 section 3.1) before reading properties
    return content.replace(/\r\n /g, '').split('\r\n');
}

function property(content: string, name: string): string | undefined {
    const line = contentLines(content).find(l => l.indexOf(`${name}:`) === 0 || l.indexOf(`${name};`) === 0);
    return line;
}

function utf8Octets(value: string): number {
    return unescape(encodeURIComponent(value)).length;
}

describe('CalendarFileHelper.buildCalendarFile', () => {

    it('creates a timed event in UTC with CRLF line endings', () => {
        const { content, error } = buildCalendarFile({
            title: 'Team meeting',
            start: '2026-04-15T14:00:00Z',
            end: '2026-04-15T15:30:00Z',
            location: 'Room 1'
        }, NOW);

        expect(error).toBeUndefined();
        expect(content).toMatch(/^BEGIN:VCALENDAR\r\n/);
        expect(content).toMatch(/END:VCALENDAR\r\n$/);
        expect(content.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/);
        expect(property(content, 'DTSTAMP')).toBe('DTSTAMP:20260102T030405Z');
        expect(property(content, 'DTSTART')).toBe('DTSTART:20260415T140000Z');
        expect(property(content, 'DTEND')).toBe('DTEND:20260415T153000Z');
        expect(property(content, 'SUMMARY')).toBe('SUMMARY:Team meeting');
        expect(property(content, 'LOCATION')).toBe('LOCATION:Room 1');
        expect(property(content, 'PRODID')).toBe('PRODID:-//PnP//Modern Search//EN');
    });

    it('converts a time zone offset to UTC', () => {
        const { content } = buildCalendarFile({ title: 'Offset', start: '2026-04-15T10:00:00+02:00' }, NOW);
        expect(property(content, 'DTSTART')).toBe('DTSTART:20260415T080000Z');
    });

    it('ends a timed event one hour after the start when no end is given', () => {
        const { content } = buildCalendarFile({ title: 'No end', start: '2026-04-15T23:30:00Z' }, NOW);
        expect(property(content, 'DTEND')).toBe('DTEND:20260416T003000Z');
    });

    it('accepts an end equal to the start and omits DTEND, which must be later than DTSTART', () => {
        const { content, error } = buildCalendarFile({ start: '2026-04-15T14:00:00Z', end: '2026-04-15T14:00:00Z' }, NOW);
        expect(error).toBeUndefined();
        expect(property(content, 'DTSTART')).toBe('DTSTART:20260415T140000Z');
        expect(property(content, 'DTEND')).toBeUndefined();
    });

    it('creates an all-day event from the date written in the value, without a time zone shift', () => {
        const { content } = buildCalendarFile({
            title: 'Holiday',
            start: '2026-04-15T00:00:00Z',
            end: '2026-04-15T23:59:00Z',
            allDay: true
        }, NOW);

        expect(property(content, 'DTSTART')).toBe('DTSTART;VALUE=DATE:20260415');
        // DTEND is exclusive: the day after the last day
        expect(property(content, 'DTEND')).toBe('DTEND;VALUE=DATE:20260416');
    });

    it('creates a multi-day all-day event with an inclusive last day across a month end', () => {
        const { content } = buildCalendarFile({ start: '2026-01-30', end: '2026-01-31', allDay: true }, NOW);
        expect(property(content, 'DTSTART')).toBe('DTSTART;VALUE=DATE:20260130');
        expect(property(content, 'DTEND')).toBe('DTEND;VALUE=DATE:20260201');
    });

    it('creates a one-day all-day event when no end is given', () => {
        const { content } = buildCalendarFile({ start: '2026-12-31', allDay: true }, NOW);
        expect(property(content, 'DTEND')).toBe('DTEND;VALUE=DATE:20270101');
    });

    it.each([
        [{ start: '' }, 'missingStart'],
        [{ start: '   ' }, 'missingStart'],
        [{}, 'missingStart'],
        [{ start: 'not a date' }, 'invalidStart'],
        [{ start: '2026-04-15T14:00:00Z', end: 'later' }, 'invalidEnd'],
        [{ start: '2026-04-15T14:00:00Z', end: '2026-04-15T13:00:00Z' }, 'endBeforeStart'],
        [{ start: '2026-02-31', allDay: true }, 'invalidStart'],
        [{ start: 'soon', allDay: true }, 'invalidStart'],
        [{ start: '2026-04-15', end: '2026-13-01', allDay: true }, 'invalidEnd'],
        [{ start: '2026-04-15', end: '2026-04-14', allDay: true }, 'endBeforeStart']
    ])('rejects %j with %s', (input, expected) => {
        const result = buildCalendarFile(input, NOW);
        expect(result.error).toBe(expected);
        expect(result.content).toBeUndefined();
    });

    it('escapes special characters in text values', () => {
        const { content } = buildCalendarFile({
            title: 'Budget; Q1, Q2 \\ review',
            start: '2026-04-15T14:00:00Z',
            description: 'Line 1\r\nLine 2\nLine 3'
        }, NOW);

        expect(property(content, 'SUMMARY')).toBe('SUMMARY:Budget\\; Q1\\, Q2 \\\\ review');
        expect(property(content, 'DESCRIPTION')).toBe('DESCRIPTION:Line 1\\nLine 2\\nLine 3');
    });

    it('converts HTML such as hit highlighting to plain text without running it', () => {
        const { content } = buildCalendarFile({
            title: '<c0>Annual</c0> review',
            start: '2026-04-15T14:00:00Z',
            description: '<b>Agenda</b><img src="x" onerror="window.__calendarXss = true"> &amp; notes <ddd/>'
        }, NOW);

        expect(property(content, 'SUMMARY')).toBe('SUMMARY:Annual review');
        expect(property(content, 'DESCRIPTION')).toBe('DESCRIPTION:Agenda & notes');
        expect((window as any).__calendarXss).toBeUndefined();
    });

    it('adds a web link as the URL property and at the end of the description', () => {
        const { content } = buildCalendarFile({
            title: 'Linked',
            start: '2026-04-15T14:00:00Z',
            description: 'Details',
            url: 'https://contoso.sharepoint.com/sites/events/page.aspx?id=1'
        }, NOW);

        expect(property(content, 'URL')).toBe('URL:https://contoso.sharepoint.com/sites/events/page.aspx?id=1');
        expect(property(content, 'DESCRIPTION')).toBe('DESCRIPTION:Details\\n\\nhttps://contoso.sharepoint.com/sites/events/page.aspx?id=1');
    });

    // eslint-disable-next-line no-script-url -- verifies that script links are rejected
    it.each(['javascript:alert(1)','data:text/html,hi', '/sites/relative', 'not a url'])('ignores a link that is not a web address: %s', url => {
        const { content } = buildCalendarFile({ title: 'Linked', start: '2026-04-15T14:00:00Z', url }, NOW);
        expect(property(content, 'URL')).toBeUndefined();
        expect(property(content, 'DESCRIPTION')).toBeUndefined();
    });

    it.each([
        'https://contoso.example/event\r\nATTENDEE:mailto:injected@example.test',
        'https://contoso.example/event\nATTENDEE:mailto:injected@example.test',
        'https://contoso.example/event\rX-INJECTED:1',
        'https://contoso.example/ev\tent',
    ])('ignores a link that contains control characters, so it cannot add properties: %j', url => {
        const { content } = buildCalendarFile({ title: 'Linked', start: '2026-04-15T14:00:00Z', url }, NOW);
        expect(property(content, 'URL')).toBeUndefined();
        expect(property(content, 'DESCRIPTION')).toBeUndefined();
        expect(property(content, 'ATTENDEE')).toBeUndefined();
        expect(property(content, 'X-INJECTED')).toBeUndefined();
        expect(contentLines(content).every(line => /^(BEGIN|END|VERSION|PRODID|CALSCALE|METHOD|UID|DTSTAMP|DTSTART|DTEND|SUMMARY):/.test(line) || line === '')).toBe(true);
    });

    it('omits empty optional properties', () => {
        const { content } = buildCalendarFile({ start: '2026-04-15T14:00:00Z' }, NOW);
        expect(property(content, 'SUMMARY')).toBe('SUMMARY:');
        expect(property(content, 'LOCATION')).toBeUndefined();
        expect(property(content, 'DESCRIPTION')).toBeUndefined();
    });

    it('uses a stable UID when one is given, so importing again updates the event', () => {
        const first = buildCalendarFile({ start: '2026-04-15T14:00:00Z', uid: '{3F2504E0-4F89-11D3-9A0C-0305E82C3301}' }, NOW);
        const second = buildCalendarFile({ start: '2026-04-15T14:00:00Z', uid: '{3F2504E0-4F89-11D3-9A0C-0305E82C3301}' }, NOW);
        expect(property(first.content, 'UID')).toBe('UID:{3F2504E0-4F89-11D3-9A0C-0305E82C3301}@pnp-modern-search');
        expect(property(second.content, 'UID')).toBe(property(first.content, 'UID'));
    });

    it('keeps a UID that already contains a domain', () => {
        const { content } = buildCalendarFile({ start: '2026-04-15T14:00:00Z', uid: 'event-42@contoso.com' }, NOW);
        expect(property(content, 'UID')).toBe('UID:event-42@contoso.com');
    });

    it('keeps distinct identifiers distinct', () => {
        const uid = (value: string): string => property(buildCalendarFile({ start: '2026-04-15T14:00:00Z', uid: value }, NOW).content, 'UID');
        expect(uid('https://contoso.example/a/b')).not.toBe(uid('https://contoso.example/ab'));
        expect(uid('https://contoso.example/a/b')).toBe('UID:https://contoso.example/a/b@pnp-modern-search');
    });

    it('keeps an identifier with only non-ASCII characters, so it is stable', () => {
        const first = buildCalendarFile({ start: '2026-04-15T14:00:00Z', uid: 'événement' }, NOW);
        const second = buildCalendarFile({ start: '2026-04-15T14:00:00Z', uid: 'événement' }, NOW);
        expect(property(first.content, 'UID')).toBe('UID:événement@pnp-modern-search');
        expect(property(second.content, 'UID')).toBe(property(first.content, 'UID'));
    });

    it('escapes an identifier that contains TEXT special characters or line breaks', () => {
        const { content } = buildCalendarFile({ start: '2026-04-15T14:00:00Z', uid: 'a;b,c\r\nX-INJECTED:1' }, NOW);
        expect(property(content, 'UID')).toBe('UID:a\\;b\\,c\\nX-INJECTED:1@pnp-modern-search');
        expect(property(content, 'X-INJECTED')).toBeUndefined();
    });

    it('generates a unique UID when none is given', () => {
        const first = buildCalendarFile({ start: '2026-04-15T14:00:00Z' }, NOW);
        const second = buildCalendarFile({ start: '2026-04-15T14:00:00Z' }, NOW);
        expect(property(first.content, 'UID')).toMatch(/^UID:\S+@pnp-modern-search$/);
        expect(property(first.content, 'UID')).not.toBe(property(second.content, 'UID'));
    });

    it('folds long lines to 75 octets without splitting multi-byte characters', () => {
        const description = 'Réunion trimestrielle — 会议 😀 '.repeat(20);
        const { content } = buildCalendarFile({ start: '2026-04-15T14:00:00Z', description }, NOW);

        const physicalLines = content.split('\r\n');
        physicalLines.forEach(line => expect(utf8Octets(line)).toBeLessThanOrEqual(75));
        expect(physicalLines.some(line => line.indexOf(' ') === 0)).toBe(true);
        expect(property(content, 'DESCRIPTION')).toBe(`DESCRIPTION:${escapeText(description.trim())}`);
        expect(content).not.toMatch(/�/);
    });
});

describe('CalendarFileHelper helpers', () => {

    it('does not fold a line of exactly 75 octets', () => {
        const line = 'X'.repeat(75);
        expect(foldLine(line)).toBe(line);
        expect(foldLine(line + 'Y')).toBe(`${line}\r\n Y`);
    });

    it('returns an empty string for missing text', () => {
        expect(toPlainText(undefined)).toBe('');
        expect(toPlainText('  plain  ')).toBe('plain');
    });

    it.each([
        ['Team meeting', 'Team meeting.ics'],
        ['Q1: plan / review? "draft" | final*', 'Q1 plan review draft final.ics'],
        ['<c0>Annual</c0> review', 'Annual review.ics'],
        ['  ', 'event.ics'],
        [undefined, 'event.ics'],
        ['...', 'event.ics'],
        ['Line\tbreak\nname', 'Line break name.ics'],
        ['a'.repeat(200), `${'a'.repeat(120)}.ics`]
    ])('creates a safe file name from %j', (name, expected) => {
        expect(getCalendarFileName(name)).toBe(expected);
    });
});

describe('CalendarFileHelper.downloadCalendarFile', () => {
    const originalCreateObjectURL = URL.createObjectURL;
    const originalRevokeObjectURL = URL.revokeObjectURL;

    afterEach(() => {
        jest.useRealTimers();
        jest.restoreAllMocks();
        URL.createObjectURL = originalCreateObjectURL;
        URL.revokeObjectURL = originalRevokeObjectURL;
    });

    it('downloads the file with the calendar media type and releases the object URL', () => {
        jest.useFakeTimers();
        let blob: Blob | undefined;
        URL.createObjectURL = jest.fn((value: Blob) => { blob = value; return 'blob:calendar'; });
        URL.revokeObjectURL = jest.fn();
        let downloaded: HTMLAnchorElement | undefined;
        jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
            downloaded = this;
        });

        downloadCalendarFile('BEGIN:VCALENDAR\r\nEND:VCALENDAR\r\n', 'Team meeting.ics');

        expect(blob.type).toBe('text/calendar;charset=utf-8');
        expect(downloaded.download).toBe('Team meeting.ics');
        expect(downloaded.href).toBe('blob:calendar');
        expect(document.body.contains(downloaded)).toBe(false);
        jest.runAllTimers();
        expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:calendar');
    });
});
