jest.mock('CommonStrings', () => ({
    Controls: {
        AddToCalendarButtonText: 'Add to calendar',
        AddToCalendarSuccessMessage: 'Calendar file downloaded',
        AddToCalendarErrorMessage: 'The calendar file could not be created',
        CopyLinkButtonText: 'Copy link',
        CopyLinkSuccessMessage: 'Link copied',
        CopyLinkErrorMessage: 'The link could not be copied'
    }
}), { virtual: true });
jest.mock('@pnp/modern-search-extensibility', () => ({
    // Minimal stand-in for the published base class: custom element + JSON attribute parsing
    BaseWebComponent: class extends HTMLElement {
        protected resolveAttributes(): { [key: string]: any } {
            const props: { [key: string]: any } = {};
            Array.from(this.attributes).forEach(attribute => {
                const name = attribute.name.replace(/^data-/, '').replace(/-([a-z0-9])/g, (_m, c) => c.toUpperCase());
                try { props[name] = JSON.parse(attribute.value); } catch { props[name] = attribute.value; }
            });
            return props;
        }

        protected disconnectedCallback(): void {
            // Mirrors the published base class
            jest.requireActual('react-dom').unmountComponentAtNode(this);
        }
    }
}));
jest.mock('../helpers/ClipboardHelper', () => ({
    ...jest.requireActual('../helpers/ClipboardHelper'),
    copyTextToClipboard: jest.fn()
}));

import * as React from 'react';
import * as ReactDOM from 'react-dom';
import { act } from 'react-dom/test-utils';
import { initializeIcons } from '@fluentui/react';
import { AddToCalendar, AddToCalendarWebComponent } from './AddToCalendarComponent';
import { CopyLink, CopyLinkWebComponent } from './CopyLinkComponent';
import { FEEDBACK_DURATION_MS } from './TemplateActionButton';
import { copyTextToClipboard } from '../helpers/ClipboardHelper';

initializeIcons(undefined, { disableWarnings: true });
customElements.define('pnp-add-to-calendar', AddToCalendarWebComponent);
customElements.define('pnp-copy-link', CopyLinkWebComponent);

const copyMock = copyTextToClipboard as jest.Mock;

async function flushPromises(): Promise<void> {
    for (let i = 0; i < 20; i++) {
        await Promise.resolve();
    }
}

describe('Template action web components', () => {
    let host: HTMLDivElement;
    const originalCreateObjectURL = URL.createObjectURL;
    const originalRevokeObjectURL = URL.revokeObjectURL;
    let downloads: HTMLAnchorElement[];
    let blobs: Blob[];

    const render = (element: React.ReactElement) => {
        act(() => { ReactDOM.render(element, host); });
    };
    const button = (): HTMLButtonElement => host.querySelector('button');
    // Visible text of the button (the icon is rendered separately)
    const label = (): string => host.querySelector('.ms-Button-label')?.textContent ?? '';
    const readBlob = (blob: Blob): Promise<string> => new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(reader.error);
        reader.readAsText(blob);
    });
    const status = (): HTMLElement => host.querySelector('[role="status"]');
    const click = async (target: HTMLElement = button()) => {
        await act(async () => {
            target.click();
            await flushPromises();
        });
    };

    beforeEach(() => {
        host = document.createElement('div');
        document.body.appendChild(host);
        downloads = [];
        blobs = [];
        URL.createObjectURL = jest.fn((blob: Blob) => { blobs.push(blob); return 'blob:calendar'; });
        URL.revokeObjectURL = jest.fn();
        jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
            downloads.push(this);
        });
        copyMock.mockReset();
    });

    afterEach(() => {
        act(() => { ReactDOM.unmountComponentAtNode(host); });
        host.remove();
        jest.useRealTimers();
        jest.restoreAllMocks();
        URL.createObjectURL = originalCreateObjectURL;
        URL.revokeObjectURL = originalRevokeObjectURL;
    });

    describe('<pnp-copy-link>', () => {

        it('shows the localized label and copies an absolute link', async () => {
            copyMock.mockResolvedValue(true);
            render(<CopyLink url='/sites/hr/SitePages/Policy.aspx' />);

            expect(label()).toBe('Copy link');
            expect(button().getAttribute('aria-label')).toBe('Copy link');
            await click();

            expect(copyMock).toHaveBeenCalledWith(`${window.location.origin}/sites/hr/SitePages/Policy.aspx`);
            expect(label()).toBe('Link copied');
            expect(status().textContent).toBe('Link copied');
            expect(status().getAttribute('aria-live')).toBe('polite');
        });

        it('uses the custom label and success message', async () => {
            copyMock.mockResolvedValue(true);
            render(<CopyLink url='https://contoso.com/a' label='Share' successMessage='Ready to paste' />);

            expect(label()).toBe('Share');
            await click();
            expect(status().textContent).toBe('Ready to paste');
        });

        it('shows an error when the link cannot be copied', async () => {
            copyMock.mockResolvedValue(false);
            render(<CopyLink url='https://contoso.com/a' />);

            await click();
            expect(label()).toBe('The link could not be copied');
            expect(status().textContent).toBe('The link could not be copied');
        });

        it('restores the label after the feedback delay', async () => {
            jest.useFakeTimers();
            copyMock.mockResolvedValue(true);
            render(<CopyLink url='https://contoso.com/a' />);

            await click();
            expect(label()).toBe('Link copied');
            act(() => { jest.advanceTimersByTime(FEEDBACK_DURATION_MS); });
            expect(label()).toBe('Copy link');
            expect(status().textContent).toBe('');
        });

        it('is disabled without a link', () => {
            render(<CopyLink />);
            expect(button().disabled || button().getAttribute('aria-disabled') === 'true').toBe(true);
        });

        it('shows only the icon with an accessible name and a tooltip', async () => {
            copyMock.mockResolvedValue(true);
            render(<CopyLink url='https://contoso.com/a' iconOnly={true} />);

            expect(label()).toBe('');
            expect(button().getAttribute('aria-label')).toBe('Copy link');
            expect(button().getAttribute('title')).toBe('Copy link');
            await click();
            expect(button().getAttribute('title')).toBe('Link copied');
            expect(status().textContent).toBe('Link copied');
        });

        it('does not follow a surrounding link or trigger a clickable card', async () => {
            copyMock.mockResolvedValue(true);
            const link = document.createElement('a');
            link.href = 'https://contoso.com/item';
            const cardClick = jest.fn();
            link.addEventListener('click', cardClick);
            document.body.appendChild(link);
            link.appendChild(host);
            render(<CopyLink url='https://contoso.com/a' />);

            const event = new MouseEvent('click', { bubbles: true, cancelable: true });
            await act(async () => {
                button().dispatchEvent(event);
                await flushPromises();
            });

            expect(copyMock).toHaveBeenCalledTimes(1);
            expect(event.defaultPrevented).toBe(true);
            expect(cardClick).not.toHaveBeenCalled();
            document.body.appendChild(host);
            link.remove();
        });

        it('reads data-url and keeps text values as text', async () => {
            copyMock.mockResolvedValue(true);
            host.innerHTML = '<pnp-copy-link data-url="https://contoso.com/item" data-label="1234"></pnp-copy-link>';
            expect(label()).toBe('1234');
            await click();
            expect(copyMock).toHaveBeenCalledWith('https://contoso.com/item');
            host.innerHTML = '';
        });

        it('warns the template author when data-url is missing', () => {
            const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
            host.innerHTML = '<pnp-copy-link></pnp-copy-link>';
            expect(warn).toHaveBeenCalledWith(expect.stringContaining('data-url is missing'));
            host.innerHTML = '';
        });
    });

    describe('<pnp-add-to-calendar>', () => {

        it('downloads an .ics file named after the title and confirms it', async () => {
            render(<AddToCalendar title='Team meeting' start='2026-04-15T14:00:00Z' end='2026-04-15T15:00:00Z' location='Room 1' />);

            expect(label()).toBe('Add to calendar');
            await click();

            expect(downloads).toHaveLength(1);
            expect(downloads[0].download).toBe('Team meeting.ics');
            expect(blobs[0].type).toBe('text/calendar;charset=utf-8');
            expect(label()).toBe('Calendar file downloaded');
            expect(status().textContent).toBe('Calendar file downloaded');
        });

        it('uses the custom file name, label and success message', async () => {
            render(<AddToCalendar title='Team meeting' start='2026-04-15T14:00:00Z' fileName='meeting-invite' label='Save the date' successMessage='Open the file to add the event' />);

            expect(label()).toBe('Save the date');
            await click();
            expect(downloads[0].download).toBe('meeting-invite.ics');
            expect(status().textContent).toBe('Open the file to add the event');
        });

        it('shows an error and explains the problem to the template author for an invalid date', async () => {
            const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
            render(<AddToCalendar title='Broken' start='2026-04-15T14:00:00Z' end='yesterday' />);

            await click();
            expect(downloads).toHaveLength(0);
            expect(label()).toBe('The calendar file could not be created');
            expect(warn).toHaveBeenCalledWith(expect.stringContaining('data-end is not a valid date (yesterday)'));
        });

        it('shows and announces the localized error when the download fails', async () => {
            const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
            URL.createObjectURL = jest.fn(() => { throw new Error('Blocked'); });
            render(<AddToCalendar title='Team meeting' start='2026-04-15T14:00:00Z' />);

            await click();
            expect(downloads).toHaveLength(0);
            expect(label()).toBe('The calendar file could not be created');
            expect(status().textContent).toBe('The calendar file could not be created');
            expect(warn).toHaveBeenCalledWith(expect.stringContaining('could not be created'), expect.any(Error));
        });

        it('is disabled without a start date', () => {
            render(<AddToCalendar title='No date' />);
            expect(button().disabled || button().getAttribute('aria-disabled') === 'true').toBe(true);
        });

        it('maps data attributes and keeps numeric and boolean-like text as text', async () => {
            host.innerHTML = `<pnp-add-to-calendar
                data-title="2026"
                data-start="2026-04-15"
                data-end="2026-04-16"
                data-all-day="true"
                data-location="true"
                data-description="&lt;b&gt;Kick-off&lt;/b&gt;"
                data-url="https://contoso.com/events/1"
                data-uid="42"
                data-file-name="kick-off"></pnp-add-to-calendar>`;

            await click();

            expect(downloads).toHaveLength(1);
            expect(downloads[0].download).toBe('kick-off.ics');
            const text = await readBlob(blobs[0]);
            expect(text).toContain('SUMMARY:2026\r\n');
            expect(text).toContain('LOCATION:true\r\n');
            expect(text).toContain('DTSTART;VALUE=DATE:20260415\r\n');
            expect(text).toContain('DTEND;VALUE=DATE:20260417\r\n');
            expect(text).toContain('DESCRIPTION:Kick-off\\n\\nhttps://contoso.com/events/1\r\n');
            expect(text).toContain('UID:42@pnp-modern-search\r\n');
            host.innerHTML = '';
        });

        it.each([['1', true], ['True', true], ['yes', true], ['0', false], ['false', false], ['', false]])(
            'reads data-all-day="%s" from a boolean managed property as all-day=%s', async (value, isAllDay) => {
                host.innerHTML = `<pnp-add-to-calendar data-start="2026-04-15T00:00:00Z" data-all-day="${value}"></pnp-add-to-calendar>`;
                await click();
                const text = await readBlob(blobs[0]);
                expect(text).toContain(isAllDay ? 'DTSTART;VALUE=DATE:20260415\r\n' : 'DTSTART:20260415T000000Z\r\n');
                host.innerHTML = '';
            });
    });
});
