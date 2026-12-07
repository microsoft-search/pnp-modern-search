jest.mock('CommonStrings', () => ({
    Filters: {
        FilterNoValuesMessage: 'No values', ComboBoxPlaceHolder: 'Select value',
        ClearAllFiltersButtonLabel: 'Clear', ApplyAllFiltersButtonLabel: 'Apply',
        AndOperator: 'AND', OrOperator: 'OR'
    }
}), { virtual: true });
jest.mock('@pnp/modern-search-extensibility', () => ({
    BaseWebComponent: class {},
    ExtensibilityConstants: {},
    FilterConditionOperator: { AND: 'and', OR: 'or' }
}));
jest.mock('./FilterComboBoxComponent.module.scss', () => ({}));
jest.mock('./FilterMultiComponent.module.scss', () => ({}));
jest.mock('./FilterValueOperatorComponent.module.scss', () => ({}));

import * as React from 'react';
import * as ReactDOM from 'react-dom';
import { act, Simulate } from 'react-dom/test-utils';
import { createTheme, SelectableOptionMenuItemType } from '@fluentui/react';
import { FilterComboBox } from './FilterComboBoxComponent';

describe('Combo-box filter input surfaces', () => {
    let host: HTMLDivElement;
    const render = (element: React.ReactElement) => {
        act(() => { ReactDOM.render(element, host); });
    };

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
        render(<FilterComboBox
                themeVariant={theme}
                defaultOptions={[{ key: 'docx', text: 'Word' }]}
                onChange={jest.fn()}
                onClear={jest.fn()}
            />);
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
        render(<FilterComboBox
                isMulti={true}
                themeVariant={theme}
                defaultOptions={[{
                    key: 'docx', text: 'Word', selected: true,
                    itemType: SelectableOptionMenuItemType.Normal,
                    data: { textWithoutCount: 'Word' }
                }]}
                onChange={jest.fn()}
                onClear={onClear}
            />);
        const icon = host.querySelector<HTMLElement>('[data-icon-name="ClearFilter"]');
        expect(getComputedStyle(icon).color).toBe('rgb(245, 245, 245)');
        expect(getComputedStyle(host.querySelector('input')).color).toBe('rgb(50, 49, 48)');
        act(() => { Simulate.click(icon); });
        expect(onClear).toHaveBeenCalledTimes(1);
    });

    it('keeps real multi-select header controls readable and preserves fonts in an inverted section', () => {
        const theme = createTheme({
            isInverted: true,
            fonts: { medium: { fontFamily: 'Georgia, serif' } },
            semanticColors: {
                bodyBackground: '#202020', bodyText: '#eeeeee',
                buttonBackground: '#202020', buttonText: '#eeeeee'
            }
        });
        render(<FilterComboBox
                isMulti={true}
                themeVariant={theme}
                defaultOptions={[
                    { key: 'FILTER_MULTI', text: '', disabled: true, itemType: SelectableOptionMenuItemType.Header },
                    { key: 'FILTER_VALUES_OPERATOR', text: '', disabled: true, itemType: SelectableOptionMenuItemType.Header },
                    {
                        key: 'docx', text: 'Word', selected: true,
                        itemType: SelectableOptionMenuItemType.Normal,
                        data: { textWithoutCount: 'Word' }
                    }
                ]}
                onChange={jest.fn()}
                onClear={jest.fn()}
            />);
        act(() => { Simulate.click(host.querySelector('button')); });
        const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('.ms-Callout button'));
        const apply = buttons.find(button => button.textContent === 'Apply');
        const clear = buttons.find(button => button.textContent === 'Clear');
        expect(apply.disabled).toBe(true);
        expect(getComputedStyle(apply).color).toBe('rgb(210, 208, 206)');
        expect(getComputedStyle(clear).backgroundColor).toBe('rgb(255, 255, 255)');
        expect(getComputedStyle(clear).color).toBe('rgb(50, 49, 48)');
        expect(getComputedStyle(apply).fontFamily).toBe('Georgia, serif');
        expect(getComputedStyle(clear).fontFamily).toBe('Georgia, serif');
        const labels = Array.from(document.querySelectorAll<HTMLElement>('.ms-ChoiceFieldLabel'));
        expect(labels.map(label => label.textContent)).toEqual(['AND', 'OR']);
        labels.forEach(label => {
            expect(getComputedStyle(label).color).toBe('rgb(50, 49, 48)');
        });
        expect(getComputedStyle(document.querySelector('.ms-ChoiceFieldGroup')).fontFamily).toBe('Georgia, serif');
    });
});
