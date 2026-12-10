import { copyTextToClipboard, toAbsoluteLink } from './ClipboardHelper';

describe('ClipboardHelper.copyTextToClipboard', () => {
    const originalClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
    const originalExecCommand = document.execCommand;

    function setClipboard(value: unknown): void {
        Object.defineProperty(navigator, 'clipboard', { value, configurable: true });
    }

    afterEach(() => {
        if (originalClipboard) {
            Object.defineProperty(navigator, 'clipboard', originalClipboard);
        } else {
            delete (navigator as any).clipboard;
        }
        document.execCommand = originalExecCommand;
    });

    it('uses the Clipboard API when it is available', async () => {
        const writeText = jest.fn(() => Promise.resolve());
        setClipboard({ writeText });
        document.execCommand = jest.fn(() => true);

        await expect(copyTextToClipboard('https://contoso.com/a')).resolves.toBe(true);
        expect(writeText).toHaveBeenCalledWith('https://contoso.com/a');
        expect(document.execCommand).not.toHaveBeenCalled();
    });

    it('falls back to a temporary text area when the Clipboard API is refused', async () => {
        setClipboard({ writeText: jest.fn(() => Promise.reject(new Error('NotAllowedError'))) });
        let copiedValue: string | undefined;
        document.execCommand = jest.fn(() => {
            copiedValue = (document.activeElement as HTMLTextAreaElement).value;
            return true;
        });
        const button = document.createElement('button');
        document.body.appendChild(button);
        button.focus();

        await expect(copyTextToClipboard('https://contoso.com/b')).resolves.toBe(true);
        expect(document.execCommand).toHaveBeenCalledWith('copy');
        expect(copiedValue).toBe('https://contoso.com/b');
        expect(document.querySelector('textarea')).toBeNull();
        expect(document.activeElement).toBe(button);
        button.remove();
    });

    it('falls back when the Clipboard API is not available', async () => {
        setClipboard(undefined);
        document.execCommand = jest.fn(() => true);
        await expect(copyTextToClipboard('text')).resolves.toBe(true);
    });

    it('reports a failure when no copy method works', async () => {
        setClipboard(undefined);
        document.execCommand = jest.fn(() => { throw new Error('unsupported'); });
        await expect(copyTextToClipboard('text')).resolves.toBe(false);
        expect(document.querySelector('textarea')).toBeNull();
    });
});

describe('ClipboardHelper.toAbsoluteLink', () => {
    it('makes a site-relative link absolute', () => {
        expect(toAbsoluteLink('/sites/hr/SitePages/Home.aspx')).toBe(`${window.location.origin}/sites/hr/SitePages/Home.aspx`);
    });

    it.each([
        ['https://contoso.sharepoint.com/sites/hr', 'https://contoso.sharepoint.com/sites/hr'],
        ['  https://contoso.com/a  ', 'https://contoso.com/a'],
        ['//cdn.contoso.com/file', '//cdn.contoso.com/file'],
        ['plain text', 'plain text']
    ])('leaves %j unchanged apart from trimming', (value, expected) => {
        expect(toAbsoluteLink(value)).toBe(expected);
    });
});
