import * as React from 'react';
import * as ReactDOM from 'react-dom';
import { BaseWebComponent } from '@pnp/modern-search-extensibility';
import { IReadonlyTheme } from '@microsoft/sp-component-base';
import * as strings from 'CommonStrings';
import { copyTextToClipboard, toAbsoluteLink } from '../helpers/ClipboardHelper';
import { getTextAttribute, ITemplateActionResult, TemplateActionButton } from './TemplateActionButton';

export interface ICopyLinkProps {
    /** The link to copy. Site-relative links are made absolute. */
    url?: string;
    /** Button text. Defaults to the localized "Copy link". */
    label?: string;
    /** Text shown and announced after the link is copied. Defaults to the localized message. */
    successMessage?: string;
    /** If true, only the icon is displayed. */
    iconOnly?: boolean;
    themeVariant?: IReadonlyTheme;
}

/**
 * Button that copies a link to the clipboard.
 */
export class CopyLink extends React.Component<ICopyLinkProps> {

    private _copyLink = async (): Promise<ITemplateActionResult> => {
        const copied = await copyTextToClipboard(toAbsoluteLink(this.props.url));
        return copied
            ? { succeeded: true, message: this.props.successMessage || strings.Controls.CopyLinkSuccessMessage }
            : { succeeded: false, message: strings.Controls.CopyLinkErrorMessage };
    };

    public render(): React.ReactElement {
        return (
            <TemplateActionButton
                text={this.props.label || strings.Controls.CopyLinkButtonText}
                iconName='Link'
                iconOnly={this.props.iconOnly}
                disabled={!this.props.url}
                themeVariant={this.props.themeVariant}
                onAction={this._copyLink}
            />
        );
    }
}

export class CopyLinkWebComponent extends BaseWebComponent {

    public constructor() {
        super();
    }

    public connectedCallback(): void {
        const props = this.resolveAttributes();
        // data-copy is accepted as an alias of data-url
        const url = getTextAttribute(this, 'url') || getTextAttribute(this, 'copy');

        if (!url) {
            console.warn('[PnP Modern Search] <pnp-copy-link>: data-url is missing. The button is disabled.');
        }

        ReactDOM.render(
            <CopyLink
                url={url}
                label={getTextAttribute(this, 'label')}
                successMessage={getTextAttribute(this, 'success-message')}
                iconOnly={props.iconOnly === true}
                themeVariant={props.themeVariant}
            />,
            this
        );
    }

    protected onDispose(): void {
        ReactDOM.unmountComponentAtNode(this);
    }
}
