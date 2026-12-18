jest.mock('@pnp/modern-search-extensibility', () => ({
    BaseLayout: class { public properties = {}; }
}));
jest.mock('@microsoft/sp-property-pane', () => ({
    PropertyPaneToggle: (targetProperty: string, properties: unknown) => ({ targetProperty, properties }),
    PropertyPaneTextField: (targetProperty: string, properties: unknown) => ({ targetProperty, properties })
}));
jest.mock('@microsoft/sp-core-library', () => ({
    Text: { format: (text: string, ...values: string[]) => values.reduce((result, value, i) => result.replace(`{${i}}`, value), text) }
}));
jest.mock('CommonStrings', () => ({
    HandlebarsHelpers: { CountMessageLong: '{0} results for {1}', CountMessageShort: '{0} results' },
    Layouts: {
        EventCards: {
            StartDateFieldLabel: 'Start date property',
            EndDateFieldLabel: 'End date property',
            LocationFieldLabel: 'Location property',
            AllDayFieldLabel: 'All-day event property',
            ManagedPropertyDescription: 'Managed property name.',
            ManagedPropertyNotSelectedMessage: "'{0}' is not in the selected properties.",
            ShowSummaryLabel: 'Show summary',
            ShowAddToCalendarLabel: 'Show Add to calendar button',
            ShowCopyLinkLabel: 'Show Copy link button'
        }
    }
}), { virtual: true });

import * as Handlebars from 'handlebars';
import { EVENT_CARDS_DEFAULT_FIELDS, EventCardsLayout, IEventCardsLayoutProperties } from './EventCardsLayout';
import { getHandlebarsHelpers } from '../../../helpers/HandlebarsHelpers';
import { getExtendedHandlebarsHelpers } from '../../../helpers/HandlebarsHelpersExtended';

const readFileSync: (path: string, encoding: string) => string = require('fs').readFileSync;
const resolve: (...paths: string[]) => string = require('path').resolve;
const currentDirectory: () => string = require('process').cwd;

describe('EventCardsLayout', () => {

    async function createLayout(properties: Partial<IEventCardsLayoutProperties> = {}): Promise<EventCardsLayout> {
        const layout = new EventCardsLayout({});
        layout.properties = { ...properties } as IEventCardsLayoutProperties;
        await layout.onInit();
        return layout;
    }

    it('uses the SharePoint events list managed properties and shows everything by default', async () => {
        const layout = await createLayout();
        expect(layout.properties).toEqual({
            ...EVENT_CARDS_DEFAULT_FIELDS,
            showSummary: true,
            showAddToCalendar: true,
            showCopyLink: true
        });
    });

    it('keeps saved values, including fields cleared on purpose', async () => {
        const layout = await createLayout({ startDateField: 'StartOWSDATE', locationField: '', showCopyLink: false });
        expect(layout.properties.startDateField).toBe('StartOWSDATE');
        expect(layout.properties.locationField).toBe('');
        expect(layout.properties.endDateField).toBe(EVENT_CARDS_DEFAULT_FIELDS.endDateField);
        expect(layout.properties.showCopyLink).toBe(false);
    });

    it('exposes the field and display settings in the property pane', async () => {
        const layout = await createLayout();
        const fields = layout.getPropertyPaneFieldsConfiguration([]).map(field => field.targetProperty);
        expect(fields).toEqual([
            'layoutProperties.startDateField',
            'layoutProperties.endDateField',
            'layoutProperties.locationField',
            'layoutProperties.allDayField',
            'layoutProperties.showSummary',
            'layoutProperties.showAddToCalendar',
            'layoutProperties.showCopyLink'
        ]);
    });

    it.each([
        ['EventDateOWSDATE', ''],
        ['eventdateowsdate', ''],
        ['', ''],
        ['  ', ''],
        ['StartOWSDATE', "'StartOWSDATE' is not in the selected properties."]
    ])('validates %j against the selected properties', async (value, expected) => {
        const layout = await createLayout();
        const field = layout.getPropertyPaneFieldsConfiguration(['Title', 'EventDateOWSDATE'])
            .find(f => f.targetProperty === 'layoutProperties.startDateField');
        expect(field.properties.onGetErrorMessage(value)).toBe(expected);
    });

    it.each([
        ['eventdateowsdate', 'EventDateOWSDATE'],
        ['  EventDateOWSDATE ', 'EventDateOWSDATE'],
        ['StartOWSDATE', 'StartOWSDATE'],
        ['', '']
    ])('stores %j as %j, the spelling used to read the results', async (value, expected) => {
        const layout = await createLayout();
        layout.getPropertyPaneFieldsConfiguration(['Title', 'EventDateOWSDATE']);
        layout.properties.startDateField = value;
        layout.onPropertyUpdate('layoutProperties.startDateField', EVENT_CARDS_DEFAULT_FIELDS.startDateField, value);
        expect(layout.properties.startDateField).toBe(expected);
    });

    it('does not change other properties when they are updated', async () => {
        const layout = await createLayout({ showSummary: false });
        layout.getPropertyPaneFieldsConfiguration(['Title']);
        layout.onPropertyUpdate('layoutProperties.showSummary', true, false);
        layout.onPropertyUpdate('selectedLayoutKey', 'Cards', 'EventCards');
        expect(layout.properties).toEqual({ ...EVENT_CARDS_DEFAULT_FIELDS, showSummary: false, showAddToCalendar: true, showCopyLink: true });
    });

    it('does not validate when the selected properties are unknown', async () => {
        const layout = await createLayout();
        const field = layout.getPropertyPaneFieldsConfiguration([])
            .find(f => f.targetProperty === 'layoutProperties.locationField');
        expect(field.properties.onGetErrorMessage('Anything')).toBe('');
    });
});

describe('Event cards template', () => {

    const templatePath = resolve(currentDirectory(), 'src', 'layouts', 'results', 'eventCards', 'event-cards.html');
    const dataContent = readFileSync(templatePath, 'utf8').match(/<content id="data-content">([\s\S]*?)<\/content>/)[1];

    function render(items: Record<string, unknown>[], layoutProperties: Partial<IEventCardsLayoutProperties> = {}): HTMLElement {
        const handlebars = Handlebars.create();
        handlebars.registerHelper({ ...getHandlebarsHelpers(), ...getExtendedHandlebarsHelpers() });
        // Stand-in for the TemplateService date helper: shows which format and time handling were requested
        // (time handling 0, the default conversion, is not shown).
        // The short date format ("L") returns the day only, so that dates on the same day compare as equal.
        handlebars.registerHelper('getDate', (date: string, format: string, timeHandling?: unknown) =>
            format === 'L' ? String(date).slice(0, 10) : `[${format}${typeof timeHandling === 'number' && timeHandling !== 0 ? `/${timeHandling}` : ''}:${date}]`);
        handlebars.registerPartial('resultTypes', '{{> @partial-block }}');

        const markup = handlebars.compile(dataContent)({
            data: { items, totalItemsCount: items.length },
            theme: { semanticColors: {}, palette: {} },
            slots: { Title: 'Title', Path: 'Path', Summary: 'HitHighlightedSummary' },
            properties: {
                showResultsCount: false,
                paging: { showPaging: false },
                dataSourceProperties: { sortList: [] },
                layoutProperties: {
                    ...EVENT_CARDS_DEFAULT_FIELDS,
                    showSummary: true,
                    showAddToCalendar: true,
                    showCopyLink: true,
                    ...layoutProperties
                }
            },
            sort: {},
            filters: {}
        });
        const host = document.createElement('div');
        host.innerHTML = markup;
        return host;
    }

    const timedEvent = {
        Title: 'Quarterly review',
        Path: 'https://contoso.sharepoint.com/sites/events/Lists/Events/DispForm.aspx?ID=7',
        HitHighlightedSummary: 'Review of <c0>quarterly</c0> results',
        UniqueID: '{3F2504E0-4F89-11D3-9A0C-0305E82C3301}',
        EventDateOWSDATE: '2026-04-15T14:00:00Z',
        EndDateOWSDATE: '2026-04-15T15:30:00Z',
        LocationOWSTEXT: 'Room 1',
        fAllDayEventOWSBOOL: '0'
    };

    const text = (element: Element): string => element.textContent.replace(/\s+/g, ' ').trim();

    it('renders a card with the title link, dates, location, summary and both buttons', () => {
        const host = render([timedEvent]);
        const card = host.querySelector('[data-ui-test-id="eventCard"]');

        const link = card.querySelector('.eventCards--title a');
        expect(link.getAttribute('href')).toBe(timedEvent.Path);
        expect(link.textContent).toBe('Quarterly review');
        expect(text(card.querySelector('.eventCards--date'))).toBe('[MMM:2026-04-15T14:00:00Z] [D:2026-04-15T14:00:00Z]');
        const meta = card.querySelectorAll('.eventCards--meta');
        expect(text(meta[0])).toBe('[LLL:2026-04-15T14:00:00Z] – [LT:2026-04-15T15:30:00Z]');
        expect(text(meta[1])).toBe('Room 1');
        expect(card.querySelector('.eventCards--summary').innerHTML).toBe('Review of <strong>quarterly</strong> results');

        const calendar = card.querySelector('pnp-add-to-calendar');
        expect(calendar.getAttribute('data-title')).toBe('Quarterly review');
        expect(calendar.getAttribute('data-start')).toBe('2026-04-15T14:00:00Z');
        expect(calendar.getAttribute('data-end')).toBe('2026-04-15T15:30:00Z');
        expect(calendar.getAttribute('data-all-day')).toBe('false');
        expect(calendar.getAttribute('data-location')).toBe('Room 1');
        expect(calendar.getAttribute('data-description')).toBe('Review of <c0>quarterly</c0> results');
        expect(calendar.getAttribute('data-url')).toBe(timedEvent.Path);
        expect(calendar.getAttribute('data-uid')).toBe(timedEvent.UniqueID);
        expect(card.querySelector('pnp-copy-link').getAttribute('data-url')).toBe(timedEvent.Path);
    });

    it('shows the full end date and time when a timed event ends on another day', () => {
        const host = render([{ ...timedEvent, EndDateOWSDATE: '2026-04-16T10:00:00Z' }]);
        expect(text(host.querySelector('.eventCards--meta'))).toBe('[LLL:2026-04-15T14:00:00Z] – [LLL:2026-04-16T10:00:00Z]');
    });

    it.each(['1', 'True', 'true', 'TRUE', 'tRuE', 'Yes', 'yEs', true, 1] as unknown[])('shows an all-day event (%j) without times and without a time zone shift', allDay => {
        const host = render([{ ...timedEvent, fAllDayEventOWSBOOL: allDay, EventDateOWSDATE: '2026-04-15T00:00:00Z', EndDateOWSDATE: '2026-04-17T23:59:00Z' }]);
        expect(text(host.querySelector('.eventCards--date'))).toBe('[MMM/2:2026-04-15T00:00:00Z] [D/2:2026-04-15T00:00:00Z]');
        expect(text(host.querySelector('.eventCards--meta'))).toBe('[LL/2:2026-04-15T00:00:00Z] – [LL/2:2026-04-17T23:59:00Z]');
        expect(host.querySelector('pnp-add-to-calendar').getAttribute('data-all-day')).toBe('true');
    });

    it('does not repeat the date of a one-day all-day event', () => {
        const host = render([{ ...timedEvent, fAllDayEventOWSBOOL: '1', EventDateOWSDATE: '2026-04-15T00:00:00Z', EndDateOWSDATE: '2026-04-15T23:59:00Z' }]);
        expect(text(host.querySelector('.eventCards--meta'))).toBe('[LL/2:2026-04-15T00:00:00Z]');
    });

    it.each([
        ['2026-04-15T00:00:00Z', '2026-04-17T23:59:00Z'],
        ['2026-04-15T00:00:00.0000000Z', '2026-04-17T23:59:00.0000000Z'],
        ['2026-04-15T00:00Z', '2026-04-17T23:59:59Z'],
    ])('treats an event from %s to %s as all-day when the all-day field is empty', (start, end) => {
        const { fAllDayEventOWSBOOL, ...withoutAllDay } = timedEvent;
        const host = render([{ ...withoutAllDay, EventDateOWSDATE: start, EndDateOWSDATE: end }]);
        expect(fAllDayEventOWSBOOL).toBeDefined();
        expect(text(host.querySelector('.eventCards--date'))).toBe(`[MMM/2:${start}] [D/2:${start}]`);
        expect(text(host.querySelector('.eventCards--meta'))).toBe(`[LL/2:${start}] – [LL/2:${end}]`);
        expect(host.querySelector('pnp-add-to-calendar').getAttribute('data-all-day')).toBe('true');
    });

    it.each([null, ''])('infers an all-day event from the times when the all-day field is %j', allDay => {
        const host = render([{ ...timedEvent, fAllDayEventOWSBOOL: allDay, EventDateOWSDATE: '2026-04-15T00:00:00Z', EndDateOWSDATE: '2026-04-15T23:59:00Z' }]);
        expect(text(host.querySelector('.eventCards--meta'))).toBe('[LL/2:2026-04-15T00:00:00Z]');
        expect(host.querySelector('pnp-add-to-calendar').getAttribute('data-all-day')).toBe('true');
    });

    it.each([
        ['the all-day field is 0', { fAllDayEventOWSBOOL: '0', EventDateOWSDATE: '2026-04-15T00:00:00Z', EndDateOWSDATE: '2026-04-15T23:59:00Z' }],
        ['the all-day field is the number 0', { fAllDayEventOWSBOOL: 0, EventDateOWSDATE: '2026-04-15T00:00:00Z', EndDateOWSDATE: '2026-04-15T23:59:00Z' }],
        ['the all-day field is false', { fAllDayEventOWSBOOL: false, EventDateOWSDATE: '2026-04-15T00:00:00Z', EndDateOWSDATE: '2026-04-15T23:59:00Z' }],
        ['the all-day field is "False"', { fAllDayEventOWSBOOL: 'False', EventDateOWSDATE: '2026-04-15T00:00:00Z', EndDateOWSDATE: '2026-04-15T23:59:00Z' }],
        ['the event does not start at midnight UTC', { fAllDayEventOWSBOOL: null, EventDateOWSDATE: '2026-04-15T00:30:00Z', EndDateOWSDATE: '2026-04-15T23:59:00Z' }],
        ['the event does not end at 23:59 UTC', { fAllDayEventOWSBOOL: null, EventDateOWSDATE: '2026-04-15T00:00:00Z', EndDateOWSDATE: '2026-04-15T12:00:00Z' }],
        ['the event has no end', { fAllDayEventOWSBOOL: null, EventDateOWSDATE: '2026-04-15T00:00:00Z', EndDateOWSDATE: null }],
    ])('keeps an event timed when %s', (_case, fields) => {
        const host = render([{ ...timedEvent, ...fields }]);
        expect(text(host.querySelector('.eventCards--meta'))).toMatch(/^\[LLL:/);
        expect(host.querySelector('pnp-add-to-calendar').getAttribute('data-all-day')).toBe('false');
    });

    it('omits the date, location and calendar button when the item has no start date or location', () => {
        const host = render([{ Title: 'No date', Path: 'https://contoso.com/item' }]);
        const card = host.querySelector('[data-ui-test-id="eventCard"]');
        expect(card.querySelector('.eventCards--date')).toBeNull();
        expect(card.querySelector('.eventCards--meta')).toBeNull();
        expect(card.querySelector('pnp-add-to-calendar')).toBeNull();
        expect(card.querySelector('pnp-copy-link')).not.toBeNull();
    });

    it('uses the path as a stable identifier when UniqueID is not available', () => {
        const { UniqueID, ...withoutId } = timedEvent;
        const host = render([withoutId]);
        expect(UniqueID).toBeDefined();
        expect(host.querySelector('pnp-add-to-calendar').getAttribute('data-uid')).toBe(timedEvent.Path);
    });

    it('reads the configured managed properties', () => {
        const host = render([{ Title: 'Custom', Path: 'https://contoso.com/a', StartOWSDATE: '2026-05-01T09:00:00Z', VenueOWSTEXT: 'Hall B' }], {
            startDateField: 'StartOWSDATE',
            endDateField: '',
            locationField: 'VenueOWSTEXT',
            allDayField: ''
        });
        expect(text(host.querySelector('.eventCards--meta'))).toBe('[LLL:2026-05-01T09:00:00Z]');
        expect(host.querySelectorAll('.eventCards--meta')[1].textContent.trim()).toBe('Hall B');
        expect(host.querySelector('pnp-add-to-calendar').getAttribute('data-start')).toBe('2026-05-01T09:00:00Z');
        expect(host.querySelector('pnp-add-to-calendar').getAttribute('data-all-day')).toBe('false');
    });

    it.each([
        [{ showAddToCalendar: false }, false, true, true],
        [{ showCopyLink: false }, true, false, true],
        [{ showAddToCalendar: false, showCopyLink: false }, false, false, false],
    ])('hides buttons when turned off: %j', (settings, hasCalendar, hasCopyLink, hasActions) => {
        const host = render([timedEvent], settings);
        expect(!!host.querySelector('pnp-add-to-calendar')).toBe(hasCalendar);
        expect(!!host.querySelector('pnp-copy-link')).toBe(hasCopyLink);
        expect(!!host.querySelector('.eventCards--actions')).toBe(hasActions);
    });

    it('hides the summary when turned off', () => {
        const host = render([timedEvent], { showSummary: false });
        expect(host.querySelector('.eventCards--summary')).toBeNull();
    });

    it('escapes item values', () => {
        const host = render([{ ...timedEvent, Title: '<img src=x onerror=alert(1)>', LocationOWSTEXT: '<b>Room</b>' }]);
        expect(host.querySelector('.eventCards--title a').textContent).toBe('<img src=x onerror=alert(1)>');
        expect(host.querySelector('img')).toBeNull();
        expect(host.querySelectorAll('.eventCards--meta')[1].textContent.trim()).toBe('<b>Room</b>');
    });
});
