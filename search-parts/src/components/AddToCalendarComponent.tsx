import * as React from 'react';
import * as ReactDOM from 'react-dom';
import { BaseWebComponent } from '@pnp/modern-search-extensibility';
import { IReadonlyTheme } from '@microsoft/sp-component-base';
import * as strings from 'CommonStrings';
import type { ICalendarEventInput, CalendarEventError } from '../helpers/CalendarFileHelper';
import { getBooleanAttribute, getTextAttribute, ITemplateActionResult, TemplateActionButton } from './TemplateActionButton';

export interface IAddToCalendarProps extends ICalendarEventInput {
    /** Button text. Defaults to the localized "Add to calendar". */
    label?: string;
    /** Name of the downloaded file, without extension. Defaults to the title. */
    fileName?: string;
    /** Text shown and announced after the download. Defaults to the localized message. */
    successMessage?: string;
    /** If true, only the icon is displayed. */
    iconOnly?: boolean;
    themeVariant?: IReadonlyTheme;
}

let calendarFileHelper: Promise<typeof import('../helpers/CalendarFileHelper')> | undefined;

function loadCalendarFileHelper(): Promise<typeof import('../helpers/CalendarFileHelper')> {
    if (!calendarFileHelper) {
        calendarFileHelper = import(
            /* webpackChunkName: 'pnp-modern-search-calendar-file' */
            '../helpers/CalendarFileHelper'
        );
        // Allow a later click to retry if the chunk failed to load
        calendarFileHelper.catch(() => { calendarFileHelper = undefined; });
    }
    return calendarFileHelper;
}

const ERROR_DESCRIPTIONS: { [key in CalendarEventError]: string } = {
    missingStart: 'data-start is missing',
    invalidStart: 'data-start is not a valid date',
    invalidEnd: 'data-end is not a valid date',
    endBeforeStart: 'data-end is before data-start'
};

/**
 * Button that downloads an .ics file so the user can add the event to their calendar.
 */
export class AddToCalendar extends React.Component<IAddToCalendarProps> {

    public componentDidMount(): void {
        // Load the file builder before the first click
        if (this.props.start) {
            loadCalendarFileHelper().catch(() => undefined);
        }
    }

    private _addToCalendar = async (): Promise<ITemplateActionResult> => {
        try {
            const helper = await loadCalendarFileHelper();
            const result = helper.buildCalendarFile(this.props);

            if (!result.content) {
                console.warn(`[PnP Modern Search] <pnp-add-to-calendar>: ${ERROR_DESCRIPTIONS[result.error]} (${result.error === 'invalidEnd' || result.error === 'endBeforeStart' ? this.props.end : this.props.start}).`);
                return { succeeded: false, message: strings.Controls.AddToCalendarErrorMessage };
            }

            helper.downloadCalendarFile(result.content, helper.getCalendarFileName(this.props.fileName || this.props.title));
            return { succeeded: true, message: this.props.successMessage || strings.Controls.AddToCalendarSuccessMessage };
        } catch (error) {
            // The file builder could not be loaded or the download failed
            console.warn('[PnP Modern Search] <pnp-add-to-calendar>: the calendar file could not be created.', error);
            return { succeeded: false, message: strings.Controls.AddToCalendarErrorMessage };
        }
    };

    public render(): React.ReactElement {
        return (
            <TemplateActionButton
                text={this.props.label || strings.Controls.AddToCalendarButtonText}
                iconName='Calendar'
                iconOnly={this.props.iconOnly}
                disabled={!this.props.start}
                themeVariant={this.props.themeVariant}
                onAction={this._addToCalendar}
            />
        );
    }
}

export class AddToCalendarWebComponent extends BaseWebComponent {

    public constructor() {
        super();
    }

    public connectedCallback(): void {
        const props = this.resolveAttributes();
        const start = getTextAttribute(this, 'start');

        if (!start) {
            console.warn('[PnP Modern Search] <pnp-add-to-calendar>: data-start is missing. The button is disabled.');
        }

        ReactDOM.render(
            <AddToCalendar
                title={getTextAttribute(this, 'title')}
                start={start}
                end={getTextAttribute(this, 'end')}
                allDay={getBooleanAttribute(this, 'all-day')}
                location={getTextAttribute(this, 'location')}
                description={getTextAttribute(this, 'description')}
                url={getTextAttribute(this, 'url')}
                uid={getTextAttribute(this, 'uid')}
                fileName={getTextAttribute(this, 'file-name')}
                label={getTextAttribute(this, 'label')}
                successMessage={getTextAttribute(this, 'success-message')}
                iconOnly={getBooleanAttribute(this, 'icon-only')}
                themeVariant={props.themeVariant}
            />,
            this
        );
    }

    protected onDispose(): void {
        ReactDOM.unmountComponentAtNode(this);
    }
}
