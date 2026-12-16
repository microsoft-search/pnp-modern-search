jest.mock('../../common/BaseWebPart', () => ({ BaseWebPart: class {} }));
jest.mock('../../services/dynamicDataService/DynamicDataService', () => ({}));
jest.mock('../../controls/PropertyPaneAsyncCombo/components/AsyncCombo', () => ({ AsyncCombo: () => null }));
jest.mock('../../controls/PropertyPaneAsyncCombo/PropertyPaneAsyncCombo', () => ({}));
jest.mock('../../layouts/AvailableLayouts', () => ({ AvailableLayouts: { BuiltinLayouts: [] } }));
jest.mock('../../layouts/AvailableTemplates', () => ({
    BuiltinFilterTemplates: {
        CheckBox: 'CheckboxFilterTemplate',
        StaticPeople: 'StaticPeopleTemplate',
        Type: 'TypeFilterTemplate'
    }
}));
jest.mock('../../helpers/LayoutHelper', () => ({}));
jest.mock('../../services/templateService/TemplateService', () => ({}));
jest.mock('../../services/taxonomyService/TaxonomyService', () => ({}));
jest.mock('../../helpers/TaxonomyHelper', () => ({ TaxonomyHelper: { resolveDisplayLabel: (value: string) => value } }));
jest.mock('../../helpers/FilterControlHelper', () => ({}));
jest.mock('../../helpers/ExtensibilityUsageHelper', () => ({}));
jest.mock('../../helpers/ExtensibilityConfigurationHelper', () => ({}));
jest.mock('../../helpers/HandlebarsCustomizationTracker', () => ({ HandlebarsCustomizationTracker: class {} }));
jest.mock('../../dataSources/AvailableDataSources', () => ({
    BuiltinDataSourceProviderKeys: { SharePointSearch: 'SharePointSearch', MicrosoftSearch: 'MicrosoftSearch' },
    DEFAULT_TYPE_REFINER_MAX_BUCKETS: 2000,
    getCommonDefaultMaxBuckets: () => undefined
}));
jest.mock('./components/MaxBucketsEditor', () => ({}));
jest.mock('@pnp/telemetry-js', () => ({}));
jest.mock('../../styles/Common.module.scss', () => ({}));
jest.mock('SearchFiltersWebPartStrings', () => ({
    TypeFilter: {},
    PropertyPane: { DataFilterCollection: { Templates: { TypeTemplate: 'Type' } }, FiltersSettingsPage: {} }
}), { virtual: true });
jest.mock('CommonStrings', () => ({}), { virtual: true });
jest.mock('@microsoft/sp-core-library', () => ({}));
jest.mock('@microsoft/sp-component-base', () => ({}));
jest.mock('@microsoft/sp-property-pane', () => ({ PropertyPaneChoiceGroup: () => ({}) }));
jest.mock('@pnp/modern-search-extensibility', () => ({
    FilterConditionOperator: { AND: 'and', OR: 'or' },
    FilterSortType: { ByName: 'ByName', ByCount: 'ByCount' },
    FilterSortDirection: { Ascending: 'Ascending', Descending: 'Descending' }
}));
jest.mock('../../helpers/DynamicPropertyHelper', () => ({
    DynamicPropertyHelper: { tryGetValueSafe: jest.fn() }
}));

import SearchFiltersWebPart from './SearchFiltersWebPart';
import * as React from 'react';
import { DynamicPropertyHelper } from '../../helpers/DynamicPropertyHelper';
import { FilterSortType } from '@pnp/modern-search-extensibility';
import { IDataResultSourceData } from '../../models/dynamicData/IDataResultSourceData';
import { IAsyncComboProps } from '../../controls/PropertyPaneAsyncCombo/components/IAsyncComboProps';
import { TypeFilterFieldCell, ITypeFilterFieldCellProps } from './components/TypeFilterFieldCell';
import * as typeRefinementMapping from '../../helpers/TypeRefinementMapping';

describe('SearchFiltersWebPart connected source type', () => {
    it.each([
        [[], false],
        [[undefined], false],
        [[{ dataSourceKey: 'MicrosoftSearch' }], false],
        [[{ dataSourceKey: 'CustomProvider' }], false],
        [[{ dataSourceKey: 'MicrosoftSearch' }, { dataSourceKey: 'SharePointSearch' }], true]
    ])('detects SharePoint Search from connected metadata %#', (sources, expected) => {
        const part = new SearchFiltersWebPart();
        const properties = sources.map(() => ({} as typeof part['_dataSourceDynamicProperties'][number]));
        part['_dataSourceDynamicProperties'] = properties;
        jest.mocked(DynamicPropertyHelper.tryGetValueSafe).mockImplementation(property => sources[properties.indexOf(property)] as IDataResultSourceData);
        expect(part['hasSharePointSearchSource']()).toBe(expected);
    });
});

interface FilterNameField {
    id: string;
    type: string;
    onCustomRender?: (
        field: FilterNameField, value: string, onUpdate: (fieldId: string, value: string) => void,
        item: { filterName: string; selectedTemplate: string }, itemId?: string
    ) => React.ReactElement<{ children: React.ReactNode }>;
}

class TestSearchFiltersWebPart extends SearchFiltersWebPart {
    public completions: { isLoading: boolean; version: number }[] = [];

    public constructor() {
        super();
        this['_typeRefinementMapping'] = typeRefinementMapping;
        this['_typeFilterFieldCell'] = TypeFilterFieldCell;
    }

    public renderCompleted(): void {
        this.completions.push({
            isLoading: this['captureResultsLoadingState'](),
            version: this['_resultsLoadingCompletionVersion']
        });
    }
}

describe('SearchFiltersWebPart Type catalog loading', () => {
    it.each([['CheckboxFilterTemplate', false], ['TypeFilterTemplate', true]])(
        'loads the catalog only when the %s template needs it', async (selectedTemplate, expected) => {
            const part = new TestSearchFiltersWebPart();
            part['_typeRefinementMapping'] = undefined;
            Object.defineProperties(part, {
                properties: { value: { selectedLayoutKey: 'Vertical', filtersConfiguration: [{ selectedTemplate }] } },
                lastLayoutKey: { value: 'Vertical' },
                context: { value: { propertyPane: { isPropertyPaneOpen: () => false } } },
                isInAudience: { value: jest.fn().mockResolvedValue(true) },
                ensureExtensionsLoaded: { value: jest.fn().mockResolvedValue(undefined) },
                initTemplate: { value: jest.fn().mockResolvedValue(undefined) },
                _resetFiltersForChangedVertical: { value: () => false }
            });
            await part.render();
            expect(part['errorMessage']).toBeUndefined();
            expect(Boolean(part['_typeRefinementMapping'])).toBe(expected);
            if (expected) expect(part['_typeRefinementMapping'].getTypeCategory('word')).toBeDefined();
        });
});

describe('SearchFiltersWebPart filter field suggestions', () => {
    const source = (dataSourceKey: string, availableFieldsFromResults: string[] = []): IDataResultSourceData => ({
        dataSourceKey, availableFieldsFromResults, availablefilters: []
    });

    const getField = (sources: (IDataResultSourceData | undefined)[]): FilterNameField => {
        const part = new TestSearchFiltersWebPart();
        const dynamicProperties = sources.map(() => ({} as typeof part['_dataSourceDynamicProperties'][number]));
        part['_dataSourceDynamicProperties'] = dynamicProperties;
        jest.mocked(DynamicPropertyHelper.tryGetValueSafe).mockImplementation(property =>
            sources[dynamicProperties.indexOf(property)]);
        part['_customCollectionFieldType'] = { string: 'string', custom: 'custom', dropdown: 'dropdown' };
        const collection = jest.fn((_key: string, options: { fields: FilterNameField[] }) => options);
        part['_propertyFieldCollectionData'] = collection;
        Object.defineProperties(part, {
            properties: { value: { filtersConfiguration: [] } },
            availableFilterControlDefinitions: { value: [{ key: 'custom-control' }] }
        });
        part['getFilterSettings']();
        return collection.mock.calls[0][1].fields.find(field => field.id === 'filterName');
    };

    const renderField = (field: FilterNameField, selectedTemplate: string, onUpdate = jest.fn()) =>
        field.onCustomRender(field, 'ExistingAlias', onUpdate, { filterName: 'ExistingAlias', selectedTemplate });

    it('loads refinable schema suggestions for SharePoint results with no available fields', async () => {
        const field = getField([source('SharePointSearch'), source('SharePointSearch')]);
        expect(field.type).toBe('custom');
        const child = renderField(field, 'CheckboxFilterTemplate').props.children;
        if (!React.isValidElement<IAsyncComboProps>(child)) {
            throw new Error('Expected the async field selector');
        }
        expect(child.props.loadOptionsOnFirstOpen).toBe(true);
        expect(child.props.defaultSelectedKey).toBe('ExistingAlias');
        expect(await child.props.onLoadOptions()).toEqual(expect.arrayContaining([
            expect.objectContaining({ key: 'RefinableString00' })
        ]));
    });

    it('uses the Type field cell when SharePoint has no available result fields', () => {
        const field = getField([source('SharePointSearch')]);
        const onUpdate = jest.fn();
        const element = field.onCustomRender(field, '', onUpdate, { filterName: '', selectedTemplate: 'TypeFilterTemplate' }, 'row-1');
        if (!React.isValidElement<ITypeFilterFieldCellProps>(element)) {
            throw new Error('Expected the Type field cell');
        }
        expect(element.type).toBe(TypeFilterFieldCell);
        expect(element.props).toMatchObject({ suggestedName: 'type', typeLabel: 'Type', onUpdate });
    });

    it('reserves different names for Type rows before the collection is applied', () => {
        const field = getField([source('SharePointSearch')]);
        const item = { filterName: '', selectedTemplate: 'TypeFilterTemplate' };
        const render = (id: string): React.ReactElement<ITypeFilterFieldCellProps> => {
            const element = field.onCustomRender(field, '', jest.fn(), item, id);
            if (!React.isValidElement<ITypeFilterFieldCellProps>(element)) {
                throw new Error('Expected the Type field cell');
            }
            return element;
        };
        expect(render('row-1').props.suggestedName).toBe('type');
        expect(render('row-2').props.suggestedName).toBe('type2');
        expect(render('row-1').props.suggestedName).toBe('type');
    });

    it.each(['StaticPeopleTemplate', 'custom-control'])('keeps a text input for %s when there are no result fields', template => {
        const field = getField([source('SharePointSearch')]);
        const onUpdate = jest.fn();
        const child = renderField(field, template, onUpdate).props.children;
        if (!React.isValidElement<{ value: string; onChange: (event: undefined, value: string) => void }>(child)) {
            throw new Error('Expected the text field');
        }
        expect(child.props.value).toBe('ExistingAlias');
        child.props.onChange(undefined, 'NewAlias');
        expect(onUpdate).toHaveBeenCalledWith('filterName', 'NewAlias');
    });

    it.each([
        { sources: [] },
        { sources: [source('MicrosoftSearch')] }
    ])('keeps the plain field when sources are not exclusively known SharePoint results: $sources', ({ sources }) => {
        expect(getField(sources).type).toBe('string');
    });

    it.each([
        [source('SharePointSearch'), source('MicrosoftSearch')],
        [source('SharePointSearch'), undefined]
    ])('supports Type field naming with mixed connected sources', (...sources) => {
        const field = getField(sources);
        const item = { filterName: '', selectedTemplate: 'TypeFilterTemplate' };
        expect(field.onCustomRender(field, '', jest.fn(), item, 'row').type).toBe(TypeFilterFieldCell);
    });

    it('continues using result fields for non-SharePoint sources', async () => {
        const field = getField([source('MicrosoftSearch', ['resource.fields.Title'])]);
        const child = renderField(field, 'CheckboxFilterTemplate').props.children;
        if (!React.isValidElement<IAsyncComboProps>(child)) {
            throw new Error('Expected the async field selector');
        }
        expect(child.props.loadOptionsOnFirstOpen).toBe(false);
        expect(await child.props.onLoadOptions()).toEqual([{ key: 'Title', text: 'Title' }]);
    });

    it.each(['StaticPeopleTemplate', 'custom-control'])('uses available result fields for %s', async template => {
        const field = getField([source('SharePointSearch', ['Title'])]);
        const child = renderField(field, template).props.children;
        if (!React.isValidElement<IAsyncComboProps>(child)) {
            throw new Error('Expected the async field selector');
        }
        expect(child.props.loadOptionsOnFirstOpen).toBe(false);
        expect(await child.props.onLoadOptions()).toEqual([{ key: 'Title', text: 'Title' }]);
    });
});

describe('SearchFiltersWebPart loading notifications', () => {
    it('merges current limit signals without contaminating source snapshots across queries or vertical changes', () => {
        const part = new TestSearchFiltersWebPart();
        const filtersConfiguration = [{ filterName: 'Title', sortBy: FilterSortType.ByCount }] as unknown as Parameters<typeof part['mergeFiltersDataFromSources']>[1];
        Object.defineProperty(part, 'properties', {
            value: { filtersConfiguration }
        });

        const filter = (limited: boolean, count: number) => ({
            filterName: 'Title',
            values: count ? [{ name: 'Document', value: 'Document', count }] : [],
            returnedValueCount: limited ? 100 : count,
            configuredMaxBuckets: 100,
            isMaxBucketsExceeded: limited,
            isEditModeCapApplied: limited
        });
        const first: IDataResultSourceData = { availableFieldsFromResults: [], availablefilters: [filter(false, 2)] };
        const second: IDataResultSourceData = { availableFieldsFromResults: [], availablefilters: [filter(true, 1)] };
        const firstSnapshot = JSON.parse(JSON.stringify(first));
        const secondSnapshot = JSON.parse(JSON.stringify(second));
        const source = jest.mocked(DynamicPropertyHelper.tryGetValueSafe);
        const properties = [{} as Parameters<typeof part['mergeFiltersDataFromSources']>[0][number],
            {} as Parameters<typeof part['mergeFiltersDataFromSources']>[0][number]];
        source.mockImplementation(property => property === properties[0] ? first : second);
        const merge = () => part['mergeFiltersDataFromSources'](properties, filtersConfiguration).availablefilters[0];
        expect(merge()).toMatchObject({ isMaxBucketsExceeded: true, returnedValueCount: 100, values: [{ count: 3 }] });
        expect(merge()).toMatchObject({ values: [{ count: 3 }] });
        expect(first).toEqual(firstSnapshot);
        expect(second).toEqual(secondSnapshot);

        // An inactive vertical publishes no applicable filters.
        second.availablefilters = [];
        expect(merge()).toMatchObject({ isMaxBucketsExceeded: false, returnedValueCount: 2, values: [{ count: 2 }] });
        first.availablefilters = [filter(false, 0)];
        expect(merge()).toMatchObject({ isMaxBucketsExceeded: false, returnedValueCount: 0, values: [] });
        second.availablefilters = [filter(true, 1)];
        expect(merge()).toMatchObject({ isMaxBucketsExceeded: true, returnedValueCount: 100 });
    });

    it('names the filter rows using the Type template', () => {
        const part = new TestSearchFiltersWebPart();

        const named = part['withTypeFilterNames']([
            { filterName: 'Title', selectedTemplate: 'CheckboxFilterTemplate' },
            { filterName: 'type', selectedTemplate: 'TypeFilterTemplate' },
            { selectedTemplate: 'TypeFilterTemplate' },
            { selectedTemplate: 'TypeFilterTemplate' }
        ] as never) as { filterName: string }[];

        expect(named.map(filter => filter.filterName)).toEqual(['Title', 'type', 'type2', 'type3']);
    });

    it('renames conflicting Type rows without replacing ordinary draft refiners', () => {
        const part = new TestSearchFiltersWebPart();
        const named = part['withTypeFilterNames']([
            { filterName: 'type', selectedTemplate: 'TypeFilterTemplate' },
            { filterName: 'TYPE', selectedTemplate: 'CheckboxFilterTemplate' },
            { filterName: 'Type2', selectedTemplate: 'TypeFilterTemplate' },
            { filterName: 'type2', selectedTemplate: 'TypeFilterTemplate' }
        ] as never);
        expect(named.map(filter => filter.filterName)).toEqual(['type3', 'TYPE', 'Type2', 'type4']);
    });

    it.each([
        ['ByName', 'Ascending', ['documentset', 'pdf', 'word']],
        ['ByName', 'Descending', ['word', 'pdf', 'documentset']],
        ['ByCount', 'Ascending', ['pdf', 'word', 'documentset']],
        ['ByCount', 'Descending', ['word', 'pdf', 'documentset']],
        [undefined, undefined, ['word', 'pdf', 'documentset']]
    ])('sorts Type categories by %s %s', (sortBy, sortDirection, expected) => {
        const part = new TestSearchFiltersWebPart();
        const configuration = [{ filterName: 'type', selectedTemplate: 'TypeFilterTemplate', sortBy, sortDirection }] as never;
        const source = {
            dataSourceKey: 'SharePointSearch',
            availableFieldsFromResults: [],
            availablefilters: [
                { filterName: 'filetype', values: [{ name: 'pdf', value: 'pdf', count: 2 }, { name: 'docx', value: 'docx', count: 20 }] },
                { filterName: 'contenttypeid', values: [{ name: '0x0120D520', value: 'token', count: 100 }] }
            ]
        };
        jest.mocked(DynamicPropertyHelper.tryGetValueSafe).mockReturnValue(source);
        const result = part['mergeFiltersDataFromSources']([{}] as never, configuration);
        const type = result.availablefilters.find(filter => filter.filterName === 'type');
        expect(type.values.map(value => value.value)).toEqual(expected);
    });

    it('uses only SharePoint refiners for Type values and propagates bucket-limit warnings', () => {
        const part = new TestSearchFiltersWebPart();
        const configuration = [{ filterName: 'type', selectedTemplate: 'TypeFilterTemplate' }] as never;
        const sharePoint = {
            dataSourceKey: 'SharePointSearch',
            availableFieldsFromResults: [],
            availablefilters: [{
                filterName: 'filetype', values: [{ name: 'docx', value: 'docx', count: 2 }],
                isMaxBucketsExceeded: true, isEditModeCapApplied: true,
                returnedValueCount: 100, configuredMaxBuckets: 100
            }]
        };
        const graph = {
            dataSourceKey: 'MicrosoftSearch', availableFieldsFromResults: [],
            availablefilters: [{ filterName: 'filetype', values: [{ name: 'docx', value: 'docx', count: 200 }] }]
        };
        const properties = [{} as never, {} as never];
        jest.mocked(DynamicPropertyHelper.tryGetValueSafe).mockImplementation(property => property === properties[0] ? sharePoint : graph);
        const result = part['mergeFiltersDataFromSources'](properties, configuration);
        expect(result.availablefilters.find(filter => filter.filterName === 'type')).toMatchObject({
            values: [expect.objectContaining({ value: 'word', count: 2 })],
            isMaxBucketsExceeded: true, isEditModeCapApplied: true, returnedValueCount: 100, configuredMaxBuckets: 100
        });
    });

    it('subtracts News from Page only within the same results source', () => {
        const part = new TestSearchFiltersWebPart();
        const configuration = [{ filterName: 'type', selectedTemplate: 'TypeFilterTemplate' }] as never;
        const sources = [
            { dataSourceKey: 'SharePointSearch', availableFieldsFromResults: [], availablefilters: [
                { filterName: 'filetype', values: [{ name: 'aspx', value: 'aspx', count: 4 }] }
            ] },
            { dataSourceKey: 'SharePointSearch', availableFieldsFromResults: [], availablefilters: [
                { filterName: 'promotedstate', values: [{ name: 'News', value: 'range(2, 3)', count: 8 }] }
            ] }
        ];
        const properties = sources.map(() => ({}));
        jest.mocked(DynamicPropertyHelper.tryGetValueSafe).mockImplementation(property => sources[properties.indexOf(property)]);
        const result = part['mergeFiltersDataFromSources'](properties as never, configuration);
        expect(result.availablefilters.find(filter => filter.filterName === 'type').values)
            .toContainEqual(expect.objectContaining({ value: 'page', count: 4 }));
    });

    it('uses the Type bucket limit rather than an ordinary FileType limit for the Type warning', () => {
        const part = new TestSearchFiltersWebPart();
        const configuration = [{ filterName: 'type', selectedTemplate: 'TypeFilterTemplate' }] as never;
        const refiner = {
            filterName: 'filetype', values: [{ name: 'docx', value: 'docx', count: 2 }],
            isMaxBucketsExceeded: true, returnedValueCount: 100, configuredMaxBuckets: 10,
            typeRefinerLimitInfo: {
                isMaxBucketsExceeded: false, returnedValueCount: 100, configuredMaxBuckets: 2000, isEditModeCapApplied: false
            }
        };
        const source = { dataSourceKey: 'SharePointSearch', availableFieldsFromResults: [], availablefilters: [refiner] };
        jest.mocked(DynamicPropertyHelper.tryGetValueSafe).mockReturnValue(source);
        const type = part['mergeFiltersDataFromSources']([{}] as never, configuration).availablefilters.find(filter => filter.filterName === 'type');
        expect(type).not.toHaveProperty('isMaxBucketsExceeded', true);
        refiner.typeRefinerLimitInfo.returnedValueCount = 2000;
        expect(part['mergeFiltersDataFromSources']([{}] as never, configuration).availablefilters.find(filter => filter.filterName === 'type'))
            .toMatchObject({ isMaxBucketsExceeded: true, configuredMaxBuckets: 2000 });
    });

    it('applies each Type row limit independently to shared backing refiners', () => {
        const part = new TestSearchFiltersWebPart();
        const configuration = [
            { filterName: 'small', selectedTemplate: 'TypeFilterTemplate', maxBuckets: 1 },
            { filterName: 'large', selectedTemplate: 'TypeFilterTemplate', maxBuckets: 3 },
            { filterName: 'filetype', selectedTemplate: 'CheckboxFilterTemplate', maxBuckets: 3 }
        ] as never;
        const source = {
            dataSourceKey: 'SharePointSearch', availableFieldsFromResults: [],
            availablefilters: [{
                filterName: 'filetype',
                typeRefinerLimitInfo: { configuredMaxBuckets: 3, returnedValueCount: 2, isMaxBucketsExceeded: false, isEditModeCapApplied: false },
                values: [{ name: 'docx', value: 'docx', count: 2 }, { name: 'pdf', value: 'pdf', count: 1 }]
            }]
        };
        jest.mocked(DynamicPropertyHelper.tryGetValueSafe).mockReturnValue(source);
        const filters = part['mergeFiltersDataFromSources']([{}] as never, configuration).availablefilters;
        expect(filters.find(filter => filter.filterName === 'small')).toMatchObject({
            values: [expect.objectContaining({ value: 'word' })],
            isMaxBucketsExceeded: true, configuredMaxBuckets: 1
        });
        expect(filters.find(filter => filter.filterName === 'large').values.map(value => value.value)).toEqual(['word', 'pdf']);
        expect(filters.find(filter => filter.filterName === 'filetype').values).toHaveLength(2);
        expect(source.availablefilters[0].values).toHaveLength(2);
    });

    it('omits Type-only SharePoint refiners from the ordinary filter results', () => {
        const part = new TestSearchFiltersWebPart();
        const configuration = [{ filterName: 'type', selectedTemplate: 'TypeFilterTemplate' }] as never;
        jest.mocked(DynamicPropertyHelper.tryGetValueSafe).mockReturnValue({
            dataSourceKey: 'SharePointSearch', availableFieldsFromResults: [],
            availablefilters: [{ filterName: 'filetype', values: [{ name: 'docx', value: 'docx', count: 1 }] }]
        });
        const filters = part['mergeFiltersDataFromSources']([{}] as never, configuration).availablefilters;
        expect(filters.map(filter => filter.filterName)).toEqual(['type']);
        expect(filters[0].values).toContainEqual(expect.objectContaining({ value: 'word' }));
    });

    it('uses the edit-mode cap for a Type row without limiting fixed numeric buckets', () => {
        const part = new TestSearchFiltersWebPart();
        const configuration = [{ filterName: 'type', selectedTemplate: 'TypeFilterTemplate', maxBuckets: 200 }] as never;
        const source = {
            dataSourceKey: 'SharePointSearch', availableFieldsFromResults: [],
            availablefilters: [
                { filterName: 'filetype', typeRefinerLimitInfo: { configuredMaxBuckets: 100, returnedValueCount: 100, isMaxBucketsExceeded: true, isEditModeCapApplied: true },
                    values: [{ name: 'docx', value: 'docx', count: 1 }] },
                { filterName: 'promotedstate', values: [
                    { name: 'Less than 1', value: 'range(min, 1)', count: 1 },
                    { name: 'News', value: 'range(2, 3)', count: 2 }
                ] }
            ]
        };
        jest.mocked(DynamicPropertyHelper.tryGetValueSafe).mockReturnValue(source);
        const type = part['mergeFiltersDataFromSources']([{}] as never, configuration).availablefilters.find(filter => filter.filterName === 'type');
        expect(type.values).toContainEqual(expect.objectContaining({ value: 'news', count: 2 }));
        expect(type).toMatchObject({ isMaxBucketsExceeded: true, configuredMaxBuckets: 100, isEditModeCapApplied: true });
    });

    it.each(['FileType', 'contentclass', 'contenttypeid'])('keeps each source ordinary %s limit without truncating Type buckets', field => {
        const part = new TestSearchFiltersWebPart();
        const configuration = [
            { filterName: 'type', selectedTemplate: 'TypeFilterTemplate' },
            { filterName: field, selectedTemplate: 'CheckboxFilterTemplate' }
        ] as never;
        const source = (prefix: string) => ({
            dataSourceKey: 'SharePointSearch', availableFieldsFromResults: [], defaultMaxBuckets: 2,
            availablefilters: [{
                filterName: field, configuredMaxBuckets: 2,
                typeRefinerLimitInfo: { configuredMaxBuckets: 2000, returnedValueCount: 3, isMaxBucketsExceeded: false, isEditModeCapApplied: false },
                values: ['a', 'b', 'c'].map(value => ({ name: `${prefix}${value}`, value: `${prefix}${value}`, count: 1 }))
            }]
        });
        const sources = [source('one'), source('two')];
        const properties = [{} as typeof part['_dataSourceDynamicProperties'][number],
            {} as typeof part['_dataSourceDynamicProperties'][number]];
        jest.mocked(DynamicPropertyHelper.tryGetValueSafe).mockImplementation(property => sources[properties.indexOf(property)]);
        const result = part['mergeFiltersDataFromSources'](properties, configuration);
        expect(result.availablefilters.find(filter => filter.filterName === field).values).toHaveLength(4);
        expect(sources[0].availablefilters[0].values).toHaveLength(3);
        if (field === 'FileType') {
            expect(result.availablefilters.find(filter => filter.filterName === 'type').values).toHaveLength(6);
        }
    });

    describe('selected Type counts on a short results page', () => {
        const selected = [{ filterName: 'type', values: [{ name: 'Folder', value: 'folder' }] }];
        const configuration = [{ filterName: 'type', selectedTemplate: 'TypeFilterTemplate', sortBy: 'ByCount', sortDirection: 'Descending' }] as never;
        const createSource = (count: number, pageNumber: number, returnedCount: number): IDataResultSourceData => ({
            dataSourceKey: 'SharePointSearch',
            availableFieldsFromResults: [],
            availablefilters: [
                { filterName: 'contenttypeid', values: [{ name: '0x012001', value: 'folder-token', count }] },
                { filterName: 'filetype', values: [{ name: 'pdf', value: 'pdf', count: 30 }] }
            ],
            resultPage: { pageNumber, pageSize: 10, returnedCount, filtersInstanceId: 'filters-1', selectedFilters: selected }
        });
        const merge = (sources: IDataResultSourceData[]) => {
            const part = new TestSearchFiltersWebPart();
            Object.defineProperty(part, 'instanceId', { value: 'filters-1' });
            part['_selectedFilters'] = selected;
            const properties = sources.map(() => ({}));
            jest.mocked(DynamicPropertyHelper.tryGetValueSafe).mockImplementation(property => sources[properties.indexOf(property)]);
            return part['mergeFiltersDataFromSources'](properties as never, configuration).availablefilters.find(filter => filter.filterName === 'type').values;
        };

        it('caps the selected count using the last page and sorts the corrected values', () => {
            const source = createSource(50, 3, 5);
            const snapshot = JSON.parse(JSON.stringify(source));
            const values = merge([source]);
            expect(values.map(value => value.value)).toEqual(['pdf', 'folder']);
            expect(values.find(value => value.value === 'folder').count).toBe(25);
            expect(source).toEqual(snapshot);
        });

        it('caps only the selected Type on the first page', () => {
            const values = merge([createSource(10, 1, 9)]);
            expect(values.find(value => value.value === 'folder').count).toBe(9);
            expect(values.find(value => value.value === 'pdf').count).toBe(30);
        });

        it('uses the observed page bound instead of a lower estimated total', () => {
            const source = createSource(10, 1, 9);
            source.totalCount = 5;
            expect(merge([source]).find(value => value.value === 'folder').count).toBe(9);
        });

        it('does not invent a count for document sets', () => {
            const source = createSource(50, 3, 5);
            source.availablefilters[0].values.push({ name: '0x0120D520', value: 'documentset-token', count: 40 });
            expect(merge([source]).find(value => value.value === 'documentset')).toMatchObject({ count: 0, hideCount: true });
        });

        it('caps each source before adding counts from connected results web parts', () => {
            expect(merge([createSource(50, 3, 5), createSource(7, 1, 7)])
                .find(value => value.value === 'folder').count).toBe(32);
        });

        it.each([
            ['a full page', (source: IDataResultSourceData) => { source.resultPage.returnedCount = 10; }],
            ['missing paging data', (source: IDataResultSourceData) => { source.resultPage = undefined; }],
            ['a different filter instance', (source: IDataResultSourceData) => { source.resultPage.filtersInstanceId = 'other'; }],
            ['different selected values', (source: IDataResultSourceData) => { source.resultPage.selectedFilters = []; }],
            ['loading results', (source: IDataResultSourceData) => { source.isLoading = true; }]
        ])('does not cap on %s', (_description, change) => {
            const source = createSource(50, 3, 5);
            change(source);
            expect(merge([source]).find(value => value.value === 'folder').count).toBe(50);
        });
    });

    it('captures completion before pending external template renders resume', async () => {
        const part = new TestSearchFiltersWebPart();
        let isLoading = true;
        (DynamicPropertyHelper.tryGetValueSafe as jest.Mock).mockImplementation(() => ({ isLoading }));
        part['_dataSourceDynamicProperties'] = [{} as typeof part['_dataSourceDynamicProperties'][number]];

        let finishTemplate: () => void = () => undefined;
        const template = new Promise<void>(resolve => { finishTemplate = resolve; });
        const initTemplate = jest.fn(() => template);
        Object.defineProperties(part, {
            properties: { value: { selectedLayoutKey: 'Vertical' } },
            lastLayoutKey: { value: 'Vertical' },
            context: { value: { propertyPane: { isPropertyPaneOpen: () => false } } },
            isInAudience: { value: jest.fn().mockResolvedValue(true) },
            ensureExtensionsLoaded: { value: jest.fn().mockResolvedValue(undefined) },
            initTemplate: { value: initTemplate },
            _resetFiltersForChangedVertical: { value: () => false }
        });

        const firstRender = part.render();
        await Promise.resolve();
        await Promise.resolve();
        expect(initTemplate).toHaveBeenCalledTimes(1);

        isLoading = false;
        const secondRender = part.render();
        finishTemplate();
        await Promise.all([firstRender, secondRender]);

        expect(part.completions).toEqual([
            { isLoading: false, version: 1 },
            { isLoading: false, version: 1 }
        ]);
    });
});
