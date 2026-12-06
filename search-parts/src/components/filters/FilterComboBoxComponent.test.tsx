jest.mock('CommonStrings', () => ({
    Filters: { FilterNoValuesMessage: 'No values', ComboBoxPlaceHolder: 'Select value', ClearAllFiltersButtonLabel: 'Clear' }
}), { virtual: true });
jest.mock('@pnp/modern-search-extensibility', () => ({
    BaseWebComponent: class {},
    ExtensibilityConstants: {},
    FilterConditionOperator: {}
}));
jest.mock('./FilterComboBoxComponent.module.scss', () => ({}));
jest.mock('./FilterMultiComponent', () => ({ FilterMulti: () => null }));
jest.mock('./FilterValueOperatorComponent', () => ({ FilterValueOperator: () => null }));

import * as React from 'react';
import * as ReactDOM from 'react-dom';
import { act, Simulate } from 'react-dom/test-utils';
import { createTheme, SelectableOptionMenuItemType } from '@fluentui/react';
import { FilterComboBox } from './FilterComboBoxComponent';

describe('Combo-box filter input surfaces', () => {
    let host: HTMLDivElement;

    beforeEach(() => {
        host = document.createElement('div');
        document.body.appendChild(host);
    });

    afterEach(() => {
        act(() => { ReactDOM.unmountComponentAtNode(host); });
        host.remove();
    });

    it.each([false, true])('keeps input and dropdown white in a colored section with inverted=%s', isInverted => {
        const theme = createTheme({
            isInverted,
            fonts: { medium: { fontFamily: 'Georgia, serif' } },
            semanticColors: {
                bodyBackground: isInverted ? '#202020' : '#f5f5f5',
                inputBackground: isInverted ? '#202020' : '#f5f5f5',
                inputText: '#eeeeee',
                bodyText: '#eeeeee'
            }
        });
        act(() => {
            ReactDOM.render(<FilterComboBox
                themeVariant={theme}
                defaultOptions={[{ key: 'docx', text: 'Word' }]}
                onChange={jest.fn()}
                onClear={jest.fn()}
            />, host);
        });
        const input = host.querySelector('input');
        expect(getComputedStyle(input.parentElement).backgroundColor).toBe('rgb(255, 255, 255)');
        expect(getComputedStyle(input).color).toBe('rgb(50, 49, 48)');
        expect(getComputedStyle(input.parentElement).fontFamily).toBe('Georgia, serif');

        act(() => { Simulate.click(host.querySelector('button')); });
        const option = document.querySelector('[role="option"]');
        expect(option).not.toBeNull();
        expect(getComputedStyle(option).backgroundColor).toBe('rgb(255, 255, 255)');
        expect(getComputedStyle(option).color).toBe('rgb(50, 49, 48)');
    });

    it('uses section body text for the clear icon outside the white input', () => {
        const theme = createTheme({
            semanticColors: {
                bodyBackground: '#007780',
                bodyText: '#f5f5f5',
                inputText: '#323130'
            }
        });
        const onClear = jest.fn();
        act(() => {
            ReactDOM.render(<FilterComboBox
                isMulti={true}
                themeVariant={theme}
                defaultOptions={[{
                    key: 'docx', text: 'Word', selected: true,
                    itemType: SelectableOptionMenuItemType.Normal,
                    data: { textWithoutCount: 'Word' }
                }]}
                onChange={jest.fn()}
                onClear={onClear}
            />, host);
        });
        const icon = host.querySelector<HTMLElement>('[data-icon-name="ClearFilter"]');
        expect(getComputedStyle(icon).color).toBe('rgb(245, 245, 245)');
        expect(getComputedStyle(host.querySelector('input')).color).toBe('rgb(50, 49, 48)');
        act(() => { Simulate.click(icon); });
        expect(onClear).toHaveBeenCalledTimes(1);
    });
});
