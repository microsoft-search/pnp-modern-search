/**
 * Renders the values of the 'Type' filter with the filter check box list, from the refinement buckets
 * of a search response to the label, count, icon and clause of a rendered category.
 */
jest.mock('@pnp/modern-search-extensibility', () => ({
    BaseWebComponent: class {},
    FilterComparisonOperator: { Contains: 0 },
    ExtensibilityConstants: {}
}));
jest.mock('./FilterCheckBoxListComponent.module.scss', () => ({}));
jest.mock('../../helpers/TaxonomyHelper', () => ({
    TaxonomyHelper: {
        resolveDisplayLabel: (value: string) => value,
        extractEmailLikeLabel: () => ''
    }
}));
jest.mock('../../helpers/FileTypeIconHelper', () => ({
    FileTypeIconHelper: { getBaseUrl: () => 'https://icons' }
}));
jest.mock('../../helpers/ThemeVariantHelper', () => ({ ThemeVariantHelper: {} }));
jest.mock('../../helpers/BusyCursorHelper', () => ({
    BusyCursorHelper: { setImmediateProgressCursor: () => { /* no cursor in a test */ } }
}));
jest.mock('@fluentui/react-file-type-icons', () => ({
    getFileTypeIconAsUrl: (options: { extension?: string; type?: number }) => `https://icons/${options.extension || ({ 1: 'docset', 2: 'folder', 4: 'listitem', 8: 'sponews', 13: 'splist' } as { [key: number]: string })[options.type]}.svg`,
    FileIconType: { docset: 1, folder: 2, listItem: 4, news: 8, list: 13 },
    FileTypeIconMap: {
        document: { extensions: ['docx', 'pdf', 'zip', 'eml', 'aspx', 'vsdx', 'md'] },
        oneNote: { extensions: ['one'] },
        loop: { extensions: ['loop', 'fluid'] },
        link: { extensions: ['url'] }
    },
    FileTypeIconSize: { small: 16 }
}));
jest.mock('@fluentui/react', () => {
    const react = jest.requireActual<typeof import('react')>('react');
    const fluent = jest.requireActual<typeof import('@fluentui/react')>('@fluentui/react');
    return {
        Checkbox: () => null,
        ChoiceGroup: fluent.ChoiceGroup,
        List: () => null,
        Icon: () => null,
        Text: (props: { children?: React.ReactNode }) => react.createElement('span', null, props.children),
        getTheme: () => ({})
    };
});

import * as React from 'react';
import * as ReactDOM from 'react-dom';
import { act } from 'react-dom/test-utils';
import type { IDataFilterResult, IDataFilterResultValue } from '@pnp/modern-search-extensibility';
import { FilterCheckBoxList, IFilterCheckBoxListValue } from './FilterCheckBoxListComponent';
import { buildTypeFilterResult, TypeCategories } from '../../helpers/TypeRefinementMapping';

interface IRenderedCheckBox {
    props: {
        label?: string;
        title?: string;
        onChange?: (ev: unknown, checked: boolean) => void;
        onRenderLabel?: (props: unknown) => React.ReactNode;
    };
}

// A response of a few buckets per property, shaped like the refinement results of the search API
const refinementResults: IDataFilterResult[] = [
    {
        filterName: 'filetype',
        values: [
            { name: 'docx', value: 'docx', count: 120 },
            { name: 'pdf', value: 'pdf', count: 30 },
            { name: 'zip', value: 'zip', count: 20 },
            { name: 'eml', value: 'eml', count: 10 },
            { name: 'vsdx', value: 'vsdx', count: 8 },
            { name: 'md', value: 'md', count: 7 },
            { name: 'aspx', value: 'aspx', count: 1300 }
        ]
    },
    {
        filterName: 'contenttypeid',
        values: [
            { name: '0x01200001', value: '0x01200001', count: 3 },
            { name: '0x0120D52001', value: '0x0120D52001', count: 2 }
        ]
    },
    {
        filterName: 'contentclass',
        values: [
            { name: 'STS_Web', value: 'STS_Web', count: 5 },
            { name: 'STS_List_GenericList', value: 'STS_List_GenericList', count: 3 },
            { name: 'STS_ListItem_GenericList', value: 'STS_ListItem_GenericList', count: 2 }
        ]
    },
    {
        filterName: 'promotedstate',
        values: [
            { name: 'Less than 1', value: 'range(min, 1)', count: 9000 },
            { name: '2 and up', value: 'range(2, max, to="le")', count: 1200 }
        ]
    }
];

const categoryNames = TypeCategories.reduce((names: { [key: string]: string }, category) => {
    names[category.locKey] = category.locKey;
    return names;
}, {});

const categoryOf = (key: string): IFilterCheckBoxListValue => {
    const values: IFilterCheckBoxListValue[] = buildTypeFilterResult(refinementResults, categoryNames, 'type')
        .values.map((value: IDataFilterResultValue) => ({
            name: value.name,
            value: value.value,
            selected: false,
            disabled: false,
            count: value.count,
            hideCount: (value as IDataFilterResultValue & { hideCount?: boolean }).hideCount,
            kql: value.kql,
            icon: value.icon
        }));

    return values.filter(value => value.value === key)[0];
};

function collect(element: any, predicate: (element: any) => boolean, found: any[] = []): any[] {
    if (!element || typeof element === 'string' || typeof element === 'number' || typeof element === 'boolean') {
        return found;
    }

    if (Array.isArray(element)) {
        element.forEach(child => collect(child, predicate, found));
        return found;
    }

    if (predicate(element)) {
        found.push(element);
    }

    collect(element.props?.children, predicate, found);
    return found;
}

function renderCell(value: IFilterCheckBoxListValue, onChecked: jest.Mock, isTypeFilter = false): any {
    const component = new FilterCheckBoxList({
        filterName: 'type',
        displayName: 'Type',
        isMulti: true,
        isTypeFilter,
        showCount: true,
        values: [value],
        onChecked
    });

    return component['_onRenderCheckBoxCell'](value);
}

function checkBoxOf(rendered: any): IRenderedCheckBox {
    return collect(rendered, element => typeof element.props?.onRenderLabel === 'function')[0] as IRenderedCheckBox;
}

function iconsOf(rendered: any): { iconName?: string; imageProps?: { src?: string } }[] {
    const checkBox = checkBoxOf(rendered);
    return collect(checkBox.props.onRenderLabel(checkBox.props), element => !!element.props && !!(element.props.iconName || element.props.imageProps))
        .map(element => element.props);
}

function countOf(rendered: any): string {
    return collect(rendered, element => element.props?.['data-ui-test-id'] === 'filterCount')
        .map(element => Array.isArray(element.props.children) ? element.props.children.join('') : `${element.props.children}`)[0];
}

describe('Type filter values in the check box list', () => {

    it.each([
        ['Location', false, undefined],
        ['Owner', false, undefined],
        ['Type', true, 'docx']
    ])('reserves radio indicator space for %s labels', (displayName, isTypeFilter, icon) => {
        const host = document.createElement('div');
        document.body.appendChild(host);
        const value = { name: 'Sample value', value: 'sample', selected: false, disabled: false, count: 2, icon };

        try {
            act(() => {
                ReactDOM.render(<FilterCheckBoxList
                    filterName={displayName} displayName={displayName} isTypeFilter={isTypeFilter}
                    showCount values={[value]} onChecked={jest.fn()}
                />, host);
            });

            const label = host.querySelector<HTMLElement>('.ms-ChoiceFieldLabel');
            const field = host.querySelector<HTMLElement>('.ms-ChoiceField-field');
            const radio = host.querySelector<HTMLInputElement>('input[type="radio"]');
            expect(label).not.toBeNull();
            expect(label.id).not.toBe('');
            expect(label.textContent).toContain('Sample value');
            expect(field.getAttribute('for')).toBe(radio.id);
            expect(getComputedStyle(label).paddingLeft).toBe('26px');
            expect(host.querySelector('[data-ui-test-id="filterCount"]').textContent).toBe(isTypeFilter ? '2' : '(2)');
        } finally {
            act(() => { ReactDOM.unmountComponentAtNode(host); });
            host.remove();
        }
    });

    it('restores the rendered radio selection when an immediate update is rejected', () => {
        const host = document.createElement('div');
        document.body.appendChild(host);
        const onChecked = jest.fn();
        const word = { ...categoryOf('word'), selected: true };
        const pdf = categoryOf('pdf');
        act(() => {
            ReactDOM.render(<FilterCheckBoxList filterName='type' values={[word, pdf]} onChecked={onChecked} />, host);
        });
        const radios = host.querySelectorAll('input');
        expect(radios[0].checked).toBe(true);
        act(() => { radios[1].click(); });
        expect(radios[1].checked).toBe(true);
        act(() => { onChecked.mock.calls[0][2](['word']); });
        expect(radios[0].checked).toBe(true);
        expect(radios[1].checked).toBe(false);
        act(() => { ReactDOM.unmountComponentAtNode(host); });
        host.remove();
    });

    it('builds one value per category from the refinement buckets', () => {
        const typeFilter = buildTypeFilterResult(refinementResults, categoryNames, 'type');

        expect(typeFilter.values.map(value => value.value)).toEqual(['word', 'visio', 'pdf', 'archive', 'email', 'markdown', 'site', 'page', 'news', 'list', 'listitem', 'folder', 'documentset']);
    });

    it('renders a category with its name, count and file type icon', () => {
        const rendered = renderCell(categoryOf('word'), jest.fn());

        expect(checkBoxOf(rendered).props.label).toBe('Word');
        expect(countOf(rendered)).toBe('(120)');
        expect(iconsOf(rendered).filter(icon => icon.imageProps?.src === 'https://icons/docx.svg')).toHaveLength(1);
    });

    it('omits the count of a value that hides it, for any filter template', () => {
        const value: IFilterCheckBoxListValue = { name: 'Word', value: 'word', selected: false, disabled: false, count: 120, hideCount: true };

        expect(countOf(renderCell(value, jest.fn(), false))).toBeUndefined();
        expect(countOf(renderCell(value, jest.fn(), true))).toBeUndefined();
    });

    it('renders a category with an icon of the icon font', () => {
        const rendered = renderCell(categoryOf('site'), jest.fn());

        expect(checkBoxOf(rendered).props.label).toBe('Site');
        expect(countOf(rendered)).toBe('(5)');
        expect(iconsOf(rendered).filter(icon => icon.iconName === 'Home')).toHaveLength(1);
    });

    it('uses the color ZIP file icon for Archive', () => {
        const rendered = renderCell(categoryOf('archive'), jest.fn());

        expect(iconsOf(rendered).filter(icon => icon.imageProps?.src === 'https://icons/zip.svg')).toHaveLength(1);
    });

    it('uses the same folder file icon as search results for Type values', () => {
        const rendered = renderCell(categoryOf('folder'), jest.fn(), true);

        expect(iconsOf(rendered)).toEqual([
            expect.objectContaining({ imageProps: expect.objectContaining({ src: 'https://icons/folder.svg', width: '16px', height: '16px' }) })
        ]);
    });

    it('sends the notebook exclusion when Folder is selected', () => {
        const onChecked = jest.fn();
        const rendered = renderCell(categoryOf('folder'), onChecked, true);

        checkBoxOf(rendered).props.onChange({}, true);

        expect(onChecked).toHaveBeenCalledWith('type', expect.objectContaining({
            value: 'folder',
            kql: expect.stringContaining('NOT htmlfiletype:"OneNote.Notebook"')
        }), expect.any(Function));
    });

    it.each([
        ['email', 'eml'],
        ['visio', 'vsdx'],
        ['documentset', 'docset'],
        ['list', 'splist'],
        ['listitem', 'listitem'],
        ['page', 'aspx']
    ])('uses the color file icon for %s', (category, icon) => {
        const rendered = renderCell(categoryOf(category), jest.fn());

        expect(iconsOf(rendered).filter(item => item.imageProps?.src === `https://icons/${icon}.svg`)).toHaveLength(1);
    });

    it('uses the Markdown icon for Markdown', () => {
        expect(iconsOf(renderCell(categoryOf('markdown'), jest.fn()))).toEqual([
            expect.objectContaining({ iconName: 'MarkDownLanguage' })
        ]);
    });

    it('renders news counted from the numeric bucket', () => {
        const rendered = renderCell(categoryOf('news'), jest.fn(), true);

        expect(checkBoxOf(rendered).props.label).toBe('News');
        expect(iconsOf(rendered)).toEqual([
            expect.objectContaining({ imageProps: expect.objectContaining({ src: 'https://icons/sponews.svg', width: '16px', height: '16px' }) })
        ]);
        expect(iconsOf(renderCell({ ...categoryOf('news'), icon: 'News' }, jest.fn(), true))).toEqual(iconsOf(rendered));
    });

    it('renders compact counts with a full accessible value for Type filters', () => {
        const count = 5900000;
        const rendered = renderCell({ ...categoryOf('word'), count }, jest.fn(), true);
        const countElement = collect(rendered, element => element.props?.['data-ui-test-id'] === 'filterCount')[0];

        expect(countOf(rendered)).toBe(new Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 1 }).format(count).replace(/[km]$/i, suffix => suffix.toUpperCase()));
        expect(countElement.props['aria-hidden']).toBe('true');
        const label = checkBoxOf(rendered).props.onRenderLabel(checkBoxOf(rendered).props);
        expect(collect(label, element => element.type === 'span' && element.props.children === ` (${count.toLocaleString()})`)).toHaveLength(1);
        expect(rendered.props.title).toContain(count.toLocaleString());
        expect(countOf(renderCell({ ...categoryOf('word'), count: 693400 }, jest.fn(), true)))
            .toBe(new Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 0 }).format(693400).replace(/[km]$/i, suffix => suffix.toUpperCase()));
    });

    it('does not render a missing Type count', () => {
        expect(countOf(renderCell(categoryOf('documentset'), jest.fn(), true))).toBeUndefined();
    });

    it('puts the full count in the radio label only when the count is shown', () => {
        const value = { ...categoryOf('word'), count: 0 };
        const renderOption = (showCount: boolean, item = value): any => {
            const component = new FilterCheckBoxList({
                filterName: 'type', isTypeFilter: true, showCount, values: [item], onChecked: jest.fn()
            });
            return component['_renderChoiceGroup']().props.children[1].props.options[0];
        };
        const fullCount = (option: any) => collect(option.onRenderLabel(), element => element.type === 'span' && element.props.children === ' (0)');

        expect(fullCount(renderOption(true))).toHaveLength(1);
        expect(fullCount(renderOption(false))).toHaveLength(0);
        expect(fullCount(renderOption(true, { ...value, count: undefined }))).toHaveLength(0);
    });

    it('sends the clause of the category when it is selected', () => {
        const onChecked = jest.fn();
        const rendered = renderCell(categoryOf('word'), onChecked);

        checkBoxOf(rendered).props.onChange({}, true);

        expect(onChecked).toHaveBeenCalledWith('type', expect.objectContaining({
            value: 'word',
            kql: 'filetype:doc OR filetype:docb OR filetype:docm OR filetype:docx OR filetype:dot OR filetype:dotm OR filetype:dotx'
        }), expect.any(Function));
    });

    it('renders and selects an unmatched file extension', () => {
        const result = buildTypeFilterResult([{
            filterName: 'filetype',
            values: [{ name: 'xyz', value: '"xyz"', count: 3 }]
        }], categoryNames, 'type');
        const onChecked = jest.fn();
        const rendered = renderCell({ ...result.values[0], selected: false, disabled: false }, onChecked, true);

        expect(checkBoxOf(rendered).props.label).toBe('XYZ');
        expect(iconsOf(rendered)).toEqual([expect.objectContaining({ iconName: 'Document' })]);
        checkBoxOf(rendered).props.onChange({}, true);
        expect(onChecked).toHaveBeenCalledWith('type', expect.objectContaining({
            value: 'filetype:xyz', kql: 'filetype:"xyz"'
        }), expect.any(Function));
    });

    it.each([
        ['loop', 'loop'],
        ['url', 'url']
    ])('renders the file icon for %s', (extension, icon) => {
        const result = buildTypeFilterResult([{
            filterName: 'filetype',
            values: [{ name: extension, value: extension, count: 3 }]
        }], categoryNames, 'type');
        const rendered = renderCell({ ...result.values[0], selected: false, disabled: false }, jest.fn(), true);

        expect(iconsOf(rendered)).toEqual([
            expect.objectContaining({ imageProps: expect.objectContaining({ src: `https://icons/${icon}.svg` }) })
        ]);
    });

    it('keeps the Type radio indicator visible and highlights the selected value', () => {
        const word = { ...categoryOf('word'), selected: true };
        const create = (isTypeFilter: boolean): any => {
            const component = new FilterCheckBoxList({
                filterName: 'type',
                isTypeFilter,
                values: [word],
                onChecked: jest.fn()
            });
            return component['_renderChoiceGroup']().props.children[1];
        };
        const typeGroup = create(true);
        const regularGroup = create(false);

        expect(typeGroup.props.options[0].styles.field.backgroundColor).toBe('#edebe9');
        const selector = '.ms-ChoiceField-field::before, .ms-ChoiceField-field::after';
        expect(typeGroup.props.styles.root.selectors['@media (forced-colors: none)']).toBeUndefined();
        expect(typeGroup.props.styles.root.selectors[selector]).toBeUndefined();
        expect(regularGroup.props.styles.root.selectors['@media (forced-colors: none)']).toBeUndefined();
    });
});
