jest.mock('../../common/BaseWebPart', () => ({ BaseWebPart: class {} }));
jest.mock('../../services/dynamicDataService/DynamicDataService', () => ({}));
jest.mock('../../controls/PropertyPaneAsyncCombo/components/AsyncCombo', () => ({}));
jest.mock('../../controls/PropertyPaneAsyncCombo/PropertyPaneAsyncCombo', () => ({}));
jest.mock('../../layouts/AvailableLayouts', () => ({ AvailableLayouts: { BuiltinLayouts: [] } }));
jest.mock('../../layouts/AvailableTemplates', () => ({ BuiltinFilterTemplates: { Type: 'TypeFilterTemplate' } }));
jest.mock('../../helpers/LayoutHelper', () => ({}));
jest.mock('../../services/templateService/TemplateService', () => ({}));
jest.mock('../../services/taxonomyService/TaxonomyService', () => ({}));
jest.mock('../../helpers/TaxonomyHelper', () => ({ TaxonomyHelper: { resolveDisplayLabel: (value: string) => value } }));
jest.mock('../../helpers/FilterControlHelper', () => ({}));
jest.mock('../../helpers/ExtensibilityUsageHelper', () => ({}));
jest.mock('../../helpers/ExtensibilityConfigurationHelper', () => ({}));
jest.mock('../../helpers/HandlebarsCustomizationTracker', () => ({ HandlebarsCustomizationTracker: class {} }));
jest.mock('../../dataSources/AvailableDataSources', () => ({ BuiltinDataSourceProviderKeys: { SharePointSearch: 'SharePointSearch' } }));
jest.mock('./components/MaxBucketsEditor', () => ({}));
jest.mock('@pnp/telemetry-js', () => ({}));
jest.mock('../../styles/Common.module.scss', () => ({}));
jest.mock('SearchFiltersWebPartStrings', () => ({ TypeFilter: {} }), { virtual: true });
jest.mock('CommonStrings', () => ({}), { virtual: true });
jest.mock('@microsoft/sp-core-library', () => ({}));
jest.mock('@microsoft/sp-component-base', () => ({}));
jest.mock('@microsoft/sp-property-pane', () => ({}));
jest.mock('@pnp/modern-search-extensibility', () => ({
    FilterSortType: { ByName: 'ByName', ByCount: 'ByCount' },
    FilterSortDirection: { Ascending: 'Ascending', Descending: 'Descending' }
}));
jest.mock('../../helpers/DynamicPropertyHelper', () => ({
    DynamicPropertyHelper: { tryGetValueSafe: jest.fn() }
}));

import SearchFiltersWebPart from './SearchFiltersWebPart';
import { DynamicPropertyHelper } from '../../helpers/DynamicPropertyHelper';
import { FilterSortType } from '@pnp/modern-search-extensibility';
import { IDataResultSourceData } from '../../models/dynamicData/IDataResultSourceData';

class TestSearchFiltersWebPart extends SearchFiltersWebPart {
    public completions: { isLoading: boolean; version: number }[] = [];

    public renderCompleted(): void {
        this.completions.push({
            isLoading: this['captureResultsLoadingState'](),
            version: this['_resultsLoadingCompletionVersion']
        });
    }
}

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
            expect(merge([source]).find(value => value.value === 'documentset').count).toBeUndefined();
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
            ['loading results', (source: IDataResultSourceData) => { source.isLoading = true; }],
            ['another data source', (source: IDataResultSourceData) => { source.dataSourceKey = 'MicrosoftSearch'; }]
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
