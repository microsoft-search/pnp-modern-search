/**
 * Copies text to the clipboard.
 * Uses the asynchronous Clipboard API, and falls back to a hidden text area when the API is
 * unavailable or refused (ex: some embedded hosts such as Microsoft Teams).
 * @returns true if the text was copied
 */
export async function copyTextToClipboard(text: string): Promise<boolean> {
    if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        try {
            await navigator.clipboard.writeText(text);
            return true;
        } catch {
            // Fall back below
        }
    }
    return copyWithTextArea(text);
}

function copyWithTextArea(text: string): boolean {
    const activeElement = document.activeElement as HTMLElement | null;
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.setAttribute('readonly', '');
    textArea.setAttribute('aria-hidden', 'true');
    textArea.style.position = 'fixed';
    textArea.style.top = '0';
    textArea.style.left = '-9999px';
    textArea.style.opacity = '0';
    document.body.appendChild(textArea);

    let copied = false;
    try {
        textArea.focus();
        textArea.select();
        copied = typeof document.execCommand === 'function' && document.execCommand('copy');
    } catch {
        copied = false;
    } finally {
        document.body.removeChild(textArea);
        // Give focus back to the button that triggered the copy
        if (activeElement && typeof activeElement.focus === 'function') {
            activeElement.focus();
        }
    }
    return copied;
}

/**
 * Makes a site-relative link absolute (ex: "/sites/hr/page.aspx"), so that the copied link works anywhere.
 * Other values are returned unchanged.
 */
export function toAbsoluteLink(value: string): string {
    const trimmed = (value || '').trim();
    if (trimmed.indexOf('/') === 0 && trimmed.indexOf('//') !== 0) {
        try {
            return new URL(trimmed, window.location.href).href;
        } catch {
            return trimmed;
        }
    }
    return trimmed;
}
