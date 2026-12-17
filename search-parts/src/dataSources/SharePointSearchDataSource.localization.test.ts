jest.mock('@pnp/modern-search-extensibility', () => ({
    BaseDataSource: class { },
    BuiltinTemplateSlots: {},
    FilterBehavior: {},
    FilterSortType: {},
    FilterSortDirection: {},
    FilterType: {},
    PagingBehavior: {},
    SortFieldDirection: {}
}));
jest.mock('@microsoft/sp-property-pane', () => ({}));
jest.mock('CommonStrings', () => ({
    General: {},
    DataSources: { SharePointSearch: { TermNotFound: 'Term not found {0}', MixedKqlRefinementsError: 'Unsupported OR combination', ConflictingTypeRefinerError: 'Conflicting numeric refiner' } }
}), { virtual: true });
jest.mock('@microsoft/sp-core-library', () => ({
    Text: { format: (s: string, ...args: string[]) => args.reduce((acc, arg, i) => acc.replace(`{${i}}`, arg), s) },
    Log: { warn: jest.fn(), error: jest.fn() },
    Guid: {},
    ServiceScope: {}
}));
jest.mock('@microsoft/sp-page-context', () => ({}));
jest.mock('@fluentui/react', () => ({}));
jest.mock('@pnp/common/storage', () => ({ PnPClientStorage: class { } }));
jest.mock('../helpers/DataSourceHelper', () => ({}));
jest.mock('../services/searchService/SharePointSearchService', () => ({}));
jest.mock('../helpers/LocalizationHelper', () => ({}));
jest.mock('../services/tokenService/TokenService', () => ({}));
jest.mock('../services/taxonomyService/TaxonomyService', () => ({}));
jest.mock('../controls/PropertyPaneAsyncCombo/PropertyPaneAsyncCombo', () => ({}));
jest.mock('../controls/PropertyPaneAsyncCombo/components/AsyncCombo', () => ({}));
jest.mock('../helpers/DateHelper', () => ({}));
jest.mock('../controls/PropertyPaneNonReactiveTextField/PropertyPaneNonReactiveTextField', () => ({}));
jest.mock('../helpers/DataFilterHelper', () => ({}));
jest.mock('../helpers/EnumHelper', () => ({}));
jest.mock('./AvailableDataSources', () => ({ BuiltinDataSourceProviderKeys: {}, DEFAULT_SHAREPOINT_SEARCH_MAX_BUCKETS: 100, DEFAULT_TYPE_REFINER_MAX_BUCKETS: 2000 }));
jest.mock('../common/Constants', () => ({ AutoCalculatedDataSourceFields: {}, SortableFields: ['Author', 'Created', 'FileType'] }));
jest.mock('../helpers/ObjectHelper', () => ({}));
jest.mock('../layouts/AvailableTemplates', () => ({ BuiltinFilterTemplates: { Type: 'Type' } }));
jest.mock('../styles/Common.module.scss', () => ({}));
jest.mock('@microsoft/sp-lodash-subset', () => ({
    sortBy: require('lodash/sortBy'),
    isEmpty: require('lodash/isEmpty'),
    uniq: require('lodash/uniq'),
    cloneDeep: require('lodash/cloneDeep')
}));

import { SharePointSearchDataSource } from './SharePointSearchDataSource';
import * as typeRefinementMapping from '../helpers/TypeRefinementMapping';

describe('SharePointSearchDataSource query refinements', () => {
    const source: any = Object.create(SharePointSearchDataSource.prototype);
    const type = { filterName: 'Type', operator: 'or', values: [{ name: 'Word', value: 'word', kql: 'filetype:docx' }] };
    const ordinary = { filterName: 'Author', operator: 'or', values: [{ name: 'A', value: 'token' }] };

    it('rejects OR across KQL and ordinary filters and within a mixed row', () => {
        expect(() => source.getKqlFilters({ filterOperator: 'or', selectedFilters: [type, ordinary] }))
            .toThrow('Unsupported OR combination');
        expect(() => source.getKqlFilters({ selectedFilters: [type, ordinary] }))
            .toThrow('Unsupported OR combination');
        expect(() => source.getKqlFilters({ filterOperator: 'and', selectedFilters: [{ ...type, values: [...type.values, ...ordinary.values] }] }))
            .toThrow('Unsupported OR combination');
    });

    it('preserves trusted KQL and leaves ordinary values for FQL with AND', () => {
        const mixed = { ...type, operator: 'and', values: [...type.values, ...ordinary.values] };
        expect(source.getKqlFilters({ filterOperator: 'and', selectedFilters: [mixed, ordinary] }))
            .toEqual([{ ...type, operator: 'and' }]);
        expect(source.getKqlFilters({ filterOperator: 'or', selectedFilters: [type] })).toEqual([type]);
        expect(source.getKqlFilters({ filterOperator: 'or', selectedFilters: [ordinary] })).toEqual([]);
    });

    it('combines a connected item restriction separately when Type is selected under OR', () => {
        const item = { ...ordinary, isConnectedItemSelection: true };
        const original = { filterOperator: 'or', selectedFilters: [item, type] };
        const result = source.separateConnectedItemFilters(original);
        expect(result.filters.selectedFilters).toEqual([type]);
        expect(result.itemFilters).toEqual([item]);
        expect(source.getKqlFilters(result.filters)).toEqual([type]);
        expect(original.selectedFilters).toEqual([item, type]);
        expect(source.separateConnectedItemFilters({ ...original, filterOperator: 'and' }).itemFilters).toEqual([]);
        expect(source.separateConnectedItemFilters({ ...original, selectedFilters: [item] }).itemFilters).toEqual([]);
    });

    it('deduplicates Type and FileType refiners while retaining the ordinary sort and sufficient buckets', () => {
        const configs = [{ selectedTemplate: 'Type' }, { selectedTemplate: 'Checkbox' }, { selectedTemplate: 'Type' }];
        const specs = [
            'filetype(filter=2000/0/*,deephits=500),contentclass(filter=2000/0/*,deephits=500)',
            'FileType(filter=10/0/*,sort=name/ascending,deephits=1000000)',
            'filetype(filter=2000/0/*,deephits=500),promotedstate(discretize=manual/1/2/3,deephits=500)'
        ];
        expect(source.mergeTypeRefiners(specs, configs)).toBe(
            'FileType(filter=2000/0/*,sort=name/ascending,deephits=1000000),contentclass(filter=2000/0/*,deephits=500),promotedstate(discretize=manual/1/2/3,deephits=500)'
        );
    });

    it('keeps a larger ordinary FileType limit and supports either refiner order', () => {
        expect(source.mergeTypeRefiners([
            'FileType(filter=3000/0/*,sort=frequency/descending,deephits=1000000)',
            'filetype(filter=2000/0/*,deephits=500)'
        ], [{ selectedTemplate: 'Checkbox' }, { selectedTemplate: 'Type' }]))
            .toBe('FileType(filter=3000/0/*,sort=frequency/descending,deephits=1000000)');
    });

    it('uses the largest Type limit regardless of row order, including for an ordinary FileType refiner', () => {
        const type2000 = 'filetype(filter=2000/0/*,deephits=500)';
        const type4000 = 'filetype(filter=4000/0/*,deephits=500)';
        const ordinarySpec = 'FileType(filter=10/0/*,sort=name/ascending,deephits=1000000)';
        for (const specs of [[type2000, type4000, ordinarySpec], [type4000, type2000, ordinarySpec]]) {
            expect(source.mergeTypeRefiners(specs, [
                { selectedTemplate: 'Type' }, { selectedTemplate: 'Type' }, { selectedTemplate: 'Checkbox' }
            ])).toBe('FileType(filter=4000/0/*,sort=name/ascending,deephits=1000000)');
        }
    });

    it('preserves explicit Type limits below the default', () => {
        expect(source.mergeTypeRefiners([
            'filetype(filter=30/0/*,deephits=500)',
            'FileType(filter=10/0/*,sort=name/ascending,deephits=1000000)'
        ], [{ selectedTemplate: 'Type' }, { selectedTemplate: 'Checkbox' }]))
            .toBe('FileType(filter=30/0/*,sort=name/ascending,deephits=1000000)');
    });

    it('retains the ordinary default when Type requests fewer buckets', () => {
        expect(source.mergeTypeRefiners([
            'filetype(filter=30/0/*,deephits=500)',
            'FileType(deephits=1000000)'
        ], [{ selectedTemplate: 'Type' }, { selectedTemplate: 'Checkbox' }]))
            .toBe('FileType(filter=100/0/*,deephits=1000000)');
    });

    it.each(['contentclass', 'contenttypeid'])('preserves ordinary sorting and Type buckets for %s', field => {
        expect(source.mergeTypeRefiners([
            `${field}(filter=200/0/*,deephits=500)`,
            `${field}(filter=10/0/*,sort=name/ascending,deephits=1000000)`
        ], [{ selectedTemplate: 'Type' }, { selectedTemplate: 'Checkbox' }]))
            .toBe(`${field}(filter=200/0/*,sort=name/ascending,deephits=1000000)`);
    });

    it('rejects a numeric Type refiner that would change an ordinary refiner', () => {
        expect(() => source.mergeTypeRefiners([
            'promotedstate(discretize=manual/1/2/3,deephits=500)',
            'PromotedState(filter=10/0/*,sort=name/ascending,deephits=1000000)'
        ], [{ selectedTemplate: 'Type' }, { selectedTemplate: 'Checkbox' }]))
            .toThrow('Conflicting numeric refiner');
    });

    it('reports the actual Type backing limit without replacing ordinary FileType warning metadata', () => {
        const instance: any = Object.create(SharePointSearchDataSource.prototype);
        instance._typeRefinementMapping = typeRefinementMapping;
        const filters = [{ filterName: 'FileType', values: Array.from({ length: 10 }, (_, i) => ({ name: `${i}`, value: `${i}` })) }];
        const context = { filters: { filtersConfiguration: [
            { filterName: 'Type', selectedTemplate: 'Type', maxBuckets: 4000 },
            { filterName: 'FileType', selectedTemplate: 'Checkbox', maxBuckets: 10 }
        ], selectedFilters: [] } };
        const warning = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
        instance.logRefinerCounts(context, filters, 'FileType(filter=4000/0/*,deephits=1000000)');
        expect(filters[0]).toMatchObject({
            configuredMaxBuckets: 10, isMaxBucketsExceeded: true,
            typeRefinerLimitInfo: { configuredMaxBuckets: 4000, isMaxBucketsExceeded: false, returnedValueCount: 10 }
        });
        warning.mockRestore();
    });

    it('reports the effective edit-mode limit for Type-only backing refiners', () => {
        const instance: any = Object.create(SharePointSearchDataSource.prototype);
        instance._typeRefinementMapping = typeRefinementMapping;
        instance.editMode = true;
        const filters = [{ filterName: 'filetype', values: Array.from({ length: 100 }, (_, i) => ({ name: `${i}`, value: `${i}` })) }];
        const context = { filters: { filtersConfiguration: [
            { filterName: 'Type', selectedTemplate: 'Type', maxBuckets: 4000 }
        ], selectedFilters: [] } };
        instance.logRefinerCounts(context, filters, 'filetype(filter=100/0/*,deephits=500)');
        expect(filters[0]).toMatchObject({ configuredMaxBuckets: 100, isMaxBucketsExceeded: true, isEditModeCapApplied: true });
    });

    it('does not report an edit cap when Type explicitly requests exactly 100', () => {
        const instance: any = Object.create(SharePointSearchDataSource.prototype);
        instance._typeRefinementMapping = typeRefinementMapping;
        instance.editMode = true;
        const filters = [{ filterName: 'filetype', values: Array.from({ length: 100 }, (_, i) => ({ name: `${i}`, value: `${i}` })) }];
        const context = { filters: { filtersConfiguration: [
            { filterName: 'Type', selectedTemplate: 'Type', maxBuckets: 100 }
        ], selectedFilters: [] } };
        instance.logRefinerCounts(context, filters, 'filetype(filter=100/0/*,deephits=500)');
        expect(filters[0]).toMatchObject({ configuredMaxBuckets: 100, isEditModeCapApplied: false });
    });

    it('returns the total count for each request', async () => {
        const instance: any = Object.create(SharePointSearchDataSource.prototype);
        instance.properties = { enableLocalization: false };
        instance.buildSharePointSearchQuery = jest.fn().mockResolvedValue({});
        instance._sharePointSearchService = { search: jest.fn().mockResolvedValue({ relevantResults: [], refinementResults: [], totalRows: 42 }) };
        instance.logRefinerCounts = jest.fn();
        instance._getMergedTaxonomyFilters = jest.fn().mockResolvedValue([]);
        const result = await instance.getData({ pageNumber: 1 });
        expect(result.totalItemCount).toBe(42);
    });

    it('ignores connected item selections when collecting Type category values', () => {
        const typeRow = { filterName: 'FileType', values: [{ name: 'Word', value: 'word' }] };
        const itemRow = { filterName: 'FileType', values: [{ name: 'pdf', value: 'pdf' }], isConnectedItemSelection: true };
        const otherRow = { filterName: 'Author', values: [{ name: 'A', value: 'a' }] };
        expect(source.getSelectedTypeValues([typeRow, itemRow, otherRow], 'FileType')).toEqual(['word']);
        expect(source.getSelectedTypeValues([itemRow], 'FileType')).toEqual([]);
        expect(source.getSelectedTypeValues(undefined, 'FileType')).toEqual([]);
    });
});

describe('SharePointSearchDataSource sort suggestions', () => {
    function createDataSource(getAvailableManagedProperties: jest.Mock, cachedFields = [{ key: 'Created', text: 'Created' }]): SharePointSearchDataSource {
        const source: SharePointSearchDataSource = Object.create(SharePointSearchDataSource.prototype);
        Object.defineProperties(source, {
            properties: { value: {
                sortList: [{ sortField: 'CustomAlias' }, { sortField: '{QueryString.sort}' }],
                selectedProperties: ['Title', 'TITLE', 'FileType', 'Author']
            } },
            _sortableFields: { value: cachedFields },
            _sharePointSearchService: { value: { getAvailableManagedProperties } }
        });
        return source;
    }

    it.each(['verified', 'notSortable', 'failed', 'unknown'])('preserves a saved row casing and its %s status without duplicating the field', status => {
        const source = createDataSource(jest.fn());
        const shared = [{ key: 'Title', text: 'Title', data: status, disabled: status === 'notSortable' }, { key: 'Created', text: 'Created' }];
        const firstRow = source['getSortOptionsForRow'](shared, 'Title');
        const secondRow = source['getSortOptionsForRow'](shared, 'TITLE');
        expect(firstRow[0]).toEqual({ key: 'Title', text: 'Title', data: status, disabled: status === 'notSortable' });
        expect(secondRow[0]).toEqual({ key: 'TITLE', text: 'TITLE', data: status, disabled: status === 'notSortable' });
        expect(secondRow.filter(option => String(option.key).toLowerCase() === 'title')).toHaveLength(1);
        expect(shared[0].key).toBe('Title');
        expect(secondRow[1]).toEqual(shared[1]);
    });

    it('merges suggestions and shows only fields with sortable flags', async () => {
        const source = createDataSource(jest.fn().mockResolvedValue([
            { name: 'RefinableString199' }, { name: 'title' }
        ]));
        const options = await source['getCheckedSortFields']();
        expect(options.map(option => [option.key, option.data, Boolean(option.disabled)])).toEqual([
            ['Author', 'verified', false],
            ['RefinableString199', 'verified', false],
            ['Created', 'verified', false]
        ]);
    });

    it('checks suggestions beyond the former 100-field limit', async () => {
        const source = createDataSource(jest.fn().mockResolvedValue(
            [...Array.from({ length: 110 }, (_, index) => ({ name: `Field${index}` })), { name: 'RefinableString199' }]
        ));
        const options = await source['getCheckedSortFields']();
        expect(options.find(option => option.key === 'Field109')).toBeUndefined();
        expect(options.find(option => option.key === 'RefinableString199')).toMatchObject({ data: 'verified' });
    });

    it('retains configured and built-in suggestions when discovery fails', async () => {
        const source = createDataSource(jest.fn().mockRejectedValue(new Error('HTTP 403')));
        const options = await source['getCheckedSortFields']();
        expect(options.map(option => option.key)).toEqual([
            'Author', 'Created'
        ]);
        expect(options.find(option => option.key === 'Author')).toMatchObject({ data: 'verified' });
    });

    it('recovers verified built-in suggestions after an empty cache when discovery fails', async () => {
        const source = createDataSource(jest.fn().mockRejectedValue(new Error('HTTP 403')), []);
        source.properties.sortList = [];
        source.properties.selectedProperties = [];

        const options = await source['getCheckedSortFields']();
        expect(options.map(option => option.key)).toEqual(['Author', 'Created']);
        expect(options.every(option => option.data === 'verified')).toBe(true);
    });
});

const FINANCE_ID = '8ead6aea-9b46-4831-9b06-1c4d8410f672';
const INFRA_ID = '8a7d788f-96d7-4b84-a005-0377dce115e1';

const term = (id: string, labels: { Language: number; Value: string; IsDefaultForLanguage?: boolean }[]) => ({
    Id: `/Guid(${id})/`,
    Labels: { _Child_Items_: labels.map(label => ({ IsDefaultForLanguage: true, ...label })) }
});

describe('SharePointSearchDataSource taxonomy refiner labels', () => {
    beforeAll(() => {
        // jsdom does not expose TextEncoder, which is used to build the FQL filter values
        (globalThis as any).TextEncoder = (globalThis as any).TextEncoder || require('util').TextEncoder;
    });

    const terms = [
        term(FINANCE_ID, [{ Language: 1030, Value: 'Økonomi' }, { Language: 1033, Value: 'Finance' }]),
        term(INFRA_ID, [{ Language: 1030, Value: 'Infrastruktur' }, { Language: 1033, Value: 'Infrastructure' }])
    ];

    function createDataSource(termStoreDefaultLanguage = 1030) {
        const dataSource: any = Object.create(SharePointSearchDataSource.prototype);
        dataSource._pageContext = { site: { absoluteUrl: 'https://contoso.sharepoint.com/sites/hq' } };
        dataSource._taxonomyService = {
            getTermsById: jest.fn().mockResolvedValue(terms),
            getTermStoreDefaultLanguage: jest.fn().mockResolvedValue(termStoreDefaultLanguage)
        };
        return dataSource;
    }

    const rawFilters = () => [{
        filterName: 'RefinableString105',
        values: [
            { name: `GTSet|#2644c876-0cf6-4eae-ab88-8389afff4f01`, value: 'GTSet', count: 4 },
            { name: `L0|#0${FINANCE_ID}|Økonomi`, value: 'b', count: 1 },
            { name: `L0|#0${FINANCE_ID}|Finance`, value: 'a', count: 3 },
            { name: `L0|#0${INFRA_ID}|Infrastruktur`, value: 'c', count: 1 },
            { name: `L0|#0${INFRA_ID}|Infrastructure`, value: 'd', count: 1 }
        ]
    }];

    it('merges language variants per term, keeps the highest count and uses the term store default language label when localization is off', async () => {
        const dataSource = createDataSource(1030);

        const [filter] = await dataSource._getLocalizedFilters(rawFilters(), undefined, true);

        expect(filter.values.map((v: any) => [v.name, v.count])).toEqual([['Økonomi', 3], ['Infrastruktur', 1]]);
        expect(filter.values[0].value).toBe(`or(GP0|#${FINANCE_ID},L0|#0${FINANCE_ID})`);
    });

    it('ignores the page language when localization is off', async () => {
        const dataSource = createDataSource(1030);

        const [filter] = await dataSource._getLocalizedFilters(rawFilters(), 1033, true);

        expect(filter.values.map((v: any) => v.name)).toEqual(['Økonomi', 'Infrastruktur']);
        expect(dataSource._taxonomyService.getTermStoreDefaultLanguage).toHaveBeenCalled();
    });

    it('uses the first label when localization is off and the term store default language cannot be retrieved', async () => {
        const dataSource = createDataSource();
        dataSource._taxonomyService.getTermStoreDefaultLanguage = jest.fn().mockRejectedValue(new Error('boom'));

        const [filter] = await dataSource._getLocalizedFilters(rawFilters(), undefined, true);

        expect(filter.values.map((v: any) => v.name)).toEqual(['Økonomi', 'Infrastruktur']);
    });

    it('uses the page language label when localization is on', async () => {
        const dataSource = createDataSource(1030);

        const [filter] = await dataSource._getLocalizedFilters(rawFilters(), 1033);

        expect(filter.values.map((v: any) => v.name)).toEqual(['Finance', 'Infrastructure']);
        expect(dataSource._taxonomyService.getTermStoreDefaultLanguage).not.toHaveBeenCalled();
    });

    it('falls back to the term store default language when localization is on and the page language has no label', async () => {
        const dataSource = createDataSource(1030);

        const [filter] = await dataSource._getLocalizedFilters(rawFilters(), 1036);

        expect(filter.values.map((v: any) => v.name)).toEqual(['Økonomi', 'Infrastruktur']);
    });

    it('does not drop non-taxonomy values whose label contains GPP or GTSet', async () => {
        const dataSource = createDataSource();
        const filters = [
            ...rawFilters(),
            { filterName: 'RefinableString01', values: [{ name: 'GPP Program', value: 'GPP Program', count: 2 }, { name: 'GTSet review', value: 'GTSet review', count: 1 }] }
        ];

        const result = await dataSource._getLocalizedFilters(filters, 1033, true);

        expect(result[1].values.map((v: any) => v.name)).toEqual(['GPP Program', 'GTSet review']);
    });
});
