import * as React from 'react';
import { AsyncCombo } from '../../../controls/PropertyPaneAsyncCombo/components/AsyncCombo';

/**
 * Properties of the 'Type' filter field cell
 */
export interface ITypeFilterFieldCellProps {

    /**
     * The managed property name stored on the filter row
     */
    value?: string;

    /**
     * The display name stored on the filter row
     */
    displayName?: string;

    /**
     * The name given to the filter when it has none, ex: 'type'
     */
    suggestedName: string;

    /**
     * The localized name of the 'Type' template, used as display name when the row has none
     */
    typeLabel?: string;

    /**
     * Updates a column of the filter row
     */
    onUpdate: (fieldId: string, value: string) => void;
}

/**
 * Field cell for a filter row using the 'Type' template.
 *
 * The categories are built from several managed properties requested by the data source, so the row does not
 * need a property. The control is disabled and the internal name and display name are filled in automatically
 * to keep the row valid and to name the filter users see.
 */
export class TypeFilterFieldCell extends React.Component<ITypeFilterFieldCellProps> {

    private _defaultsApplied: boolean = false;

    public componentDidMount(): void {
        this._applyDefaults();
    }

    public render(): React.ReactElement<ITypeFilterFieldCellProps> {
        const { value, suggestedName } = this.props;
        const name = value ? value : suggestedName;

        return (
            <div title={name}>
                <AsyncCombo
                    availableOptions={[]}
                    disabled={true}
                    textDisplayValue={name}
                    onUpdate={() => { /* the field is read-only for this template */ }}
                />
            </div>
        );
    }

    /**
     * Stores the generated name and display name on the row once, so the required field column stays valid
     * while the author only picks the template.
     */
    private _applyDefaults(): void {
        if (this._defaultsApplied) {
            return;
        }
        this._defaultsApplied = true;

        const { value, displayName, suggestedName, typeLabel, onUpdate } = this.props;

        if (!value) {
            onUpdate('filterName', suggestedName);
        }

        if (!displayName && typeLabel) {
            onUpdate('displayValue', typeLabel);
        }
    }
}
