import * as React from 'react';
import { ActionButton, getTheme, IIconProps, ITheme } from '@fluentui/react';
import { IReadonlyTheme } from '@microsoft/sp-component-base';

/**
 * How long the success or error feedback stays on the button before it is reset.
 */
export const FEEDBACK_DURATION_MS = 3000;

export interface ITemplateActionResult {
    succeeded: boolean;
    message: string;
}

export interface ITemplateActionButtonProps {
    /** Button text. Also the accessible name when only the icon is shown. */
    text: string;
    /** Fluent UI icon name. */
    iconName: string;
    /** If true, only the icon is displayed. */
    iconOnly?: boolean;
    /** If true, the button cannot be used. */
    disabled?: boolean;
    themeVariant?: IReadonlyTheme;
    /** Runs the action and returns the feedback to display. */
    onAction: () => Promise<ITemplateActionResult>;
}

export interface ITemplateActionButtonState {
    status?: 'success' | 'error';
    message: string;
    isBusy: boolean;
}

/**
 * Reads a `data-*` attribute as plain text.
 * `BaseWebComponent.resolveAttributes()` parses values as JSON, which would turn a title such as
 * "2026" into a number or "true" into a boolean, so text values are read directly.
 * @returns the value, or undefined when the attribute is missing or empty
 */
export function getTextAttribute(element: Element, name: string): string | undefined {
    const value = element.getAttribute(`data-${name}`);
    return value && value.trim() ? value : undefined;
}

/**
 * Reads a `data-*` attribute as a boolean. `true`, `1` and `yes` (any case) are true, so that
 * boolean managed property values such as "1" or "True" can be passed directly.
 */
export function getBooleanAttribute(element: Element, name: string): boolean {
    const value = getTextAttribute(element, name);
    return !!value && /^(true|1|yes)$/i.test(value.trim());
}

const visuallyHidden: React.CSSProperties = {
    position: 'absolute',
    width: 1,
    height: 1,
    margin: -1,
    padding: 0,
    overflow: 'hidden',
    clip: 'rect(0, 0, 0, 0)',
    whiteSpace: 'nowrap',
    border: 0
};

/**
 * Action button for Handlebars template web components. Shows the result of the action
 * on the button for a few seconds and announces it to screen readers.
 */
export class TemplateActionButton extends React.Component<ITemplateActionButtonProps, ITemplateActionButtonState> {

    private _resetTimer: number | undefined;
    private _isMounted = false;

    public constructor(props: ITemplateActionButtonProps) {
        super(props);
        this.state = { message: '', isBusy: false };
    }

    public componentDidMount(): void {
        this._isMounted = true;
    }

    public componentWillUnmount(): void {
        this._isMounted = false;
        this._clearResetTimer();
    }

    private _clearResetTimer(): void {
        if (this._resetTimer !== undefined) {
            window.clearTimeout(this._resetTimer);
            this._resetTimer = undefined;
        }
    }

    private _onClick = async (event?: React.MouseEvent<unknown>): Promise<void> => {
        // The button can be rendered inside a link or a clickable card: only run the action
        if (event) {
            event.preventDefault();
            event.stopPropagation();
        }

        if (this.state.isBusy || this.props.disabled) {
            return;
        }

        this._clearResetTimer();
        this.setState({ isBusy: true, status: undefined, message: '' });

        let result: ITemplateActionResult;
        try {
            result = await this.props.onAction();
        } catch (error) {
            console.error('[PnP Modern Search] Template action failed', error);
            result = { succeeded: false, message: '' };
        }

        if (!this._isMounted) {
            return;
        }

        this.setState({
            isBusy: false,
            status: result.succeeded ? 'success' : 'error',
            message: result.message
        });

        this._resetTimer = window.setTimeout(() => {
            this._resetTimer = undefined;
            if (this._isMounted) {
                this.setState({ status: undefined, message: '' });
            }
        }, FEEDBACK_DURATION_MS);
    };

    public render(): React.ReactElement {
        const { text, iconName, iconOnly, disabled, themeVariant } = this.props;
        const { status, message, isBusy } = this.state;
        const theme = (themeVariant as ITheme) || getTheme();

        let currentIcon = iconName;
        if (status === 'success') {
            currentIcon = 'CheckMark';
        } else if (status === 'error') {
            currentIcon = 'ErrorBadge';
        }

        const iconProps: IIconProps = { iconName: currentIcon };
        const displayedText = status && message ? message : text;

        return (
            <span style={{ display: 'inline-block', position: 'relative' }}>
                <ActionButton
                    text={iconOnly ? undefined : displayedText}
                    ariaLabel={text}
                    title={iconOnly ? displayedText : undefined}
                    iconProps={iconProps}
                    disabled={disabled || isBusy}
                    onClick={this._onClick}
                    theme={theme}
                    styles={status === 'error' ? { icon: { color: theme.semanticColors?.errorIcon }, iconHovered: { color: theme.semanticColors?.errorIcon } } : undefined}
                />
                <span role='status' aria-live='polite' style={visuallyHidden}>{message}</span>
            </span>
        );
    }
}
