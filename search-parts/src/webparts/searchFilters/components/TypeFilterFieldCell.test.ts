jest.mock('../../../controls/PropertyPaneAsyncCombo/components/AsyncCombo', () => ({
    AsyncCombo: () => null
}));

import { TypeFilterFieldCell, ITypeFilterFieldCellProps } from './TypeFilterFieldCell';

describe('Type filter field cell', () => {

    const baseProps: ITypeFilterFieldCellProps = {
        suggestedName: 'type',
        typeLabel: 'Type',
        onUpdate: () => { /* default */ }
    };

    it('stores the generated name and display name on a new row', () => {
        const onUpdate = jest.fn();
        const component = new TypeFilterFieldCell({ ...baseProps, onUpdate });

        component.componentDidMount();

        expect(onUpdate).toHaveBeenCalledWith('filterName', 'type');
        expect(onUpdate).toHaveBeenCalledWith('displayValue', 'Type');
    });

    it('keeps a name and display name the author already set', () => {
        const onUpdate = jest.fn();
        const component = new TypeFilterFieldCell({
            ...baseProps,
            value: 'type2',
            displayName: 'Content type',
            onUpdate
        });

        component.componentDidMount();

        expect(onUpdate).not.toHaveBeenCalled();
    });

    it('only fills the values once', () => {
        const onUpdate = jest.fn();
        const component = new TypeFilterFieldCell({ ...baseProps, onUpdate });

        component.componentDidMount();
        component.componentDidMount();

        expect(onUpdate).toHaveBeenCalledTimes(2);
    });
});
