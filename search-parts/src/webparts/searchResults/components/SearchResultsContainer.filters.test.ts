jest.mock('../../../controls/TemplateRenderer/TemplateRenderer', () => ({}));
jest.mock('../../../components/StyledWebPartTitle', () => ({}));
jest.mock('../../../services/templateService/TemplateService', () => ({}));
jest.mock('../../../layouts/AvailableLayouts', () => ({}));
jest.mock('../../../dataSources/AvailableDataSources', () => ({
    BuiltinDataSourceProviderKeys: { SharePointSearch: 'SharePointSearch', MicrosoftSearch: 'MicrosoftSearch' }
}));
jest.mock('../../../styles/Common.module.scss', () => ({}));
jest.mock('./SearchResultsContainer.module.scss', () => ({}));
jest.mock('@microsoft/sp-core-library', () => ({ Log: { error: jest.fn() } }));
jest.mock('@pnp/modern-search-extensibility', () => ({}));
jest.mock('SearchResultsWebPartStrings', () => ({}), { virtual: true });
jest.mock('CommonStrings', () => ({}), { virtual: true });

import SearchResultsContainer from './SearchResultsContainer';
import { ISearchResultsContainerProps } from './ISearchResultsContainerProps';
import { IDataFilterResult, IDataSourceData } from '@pnp/modern-search-extensibility';
import { CsvExportController } from '../../../helpers/CsvExportHelper';
import { Selection } from '@fluentui/react/lib/Selection';

describe('Results refiner metadata after empty responses (#5064)', () => {
    it('clears stale counts and warning flags, then uses fresh metadata on subsequent responses', async () => {
        const container: SearchResultsContainer = Object.create(SearchResultsContainer.prototype);
        const response = (count: number): IDataFilterResult & {
            returnedValueCount: number; configuredMaxBuckets: number; isMaxBucketsExceeded: boolean; isEditModeCapApplied: boolean;
        } => ({
            filterName: 'RefinableString00',
            values: [{ name: 'Title', value: 'Title', count: 1 }],
            returnedValueCount: count,
            configuredMaxBuckets: 100,
            isMaxBucketsExceeded: count >= 100,
            isEditModeCapApplied: count >= 100
        });

        const broad = response(100);
        (broad as IDataFilterResult & { typeRefinerLimitInfo?: unknown }).typeRefinerLimitInfo = { configuredMaxBuckets: 2000, returnedValueCount: 3, isMaxBucketsExceeded: false, isEditModeCapApplied: false };
        let data: IDataSourceData = { items: [], filters: [broad] };
        const onDataRetrieved = jest.fn();
        const props = {
            dataContext: { pageNumber: 1, itemsCountPerPage: 10, filters: { instanceId: 'filters-1', selectedFilters: [] } },
            properties: { templateSlots: [] },
            dataSource: {
                getData: jest.fn(async () => data),
                getItemsPreview: jest.fn(async value => value),
                getItemCount: jest.fn(() => data.items.length)
            },
            onDataRetrieved,
            onDataLoadingChanged: jest.fn()
        };
        Object.defineProperty(container, 'props', { value: props });
        container['_exportContextVersion'] = 0;
        container['_exportController'] = new CsvExportController(async () => []);
        container['_selection'] = new Selection();
        container['_lastAvailableSearchFilters'] = [];
        container.state = { data: undefined, isLoading: true, errorMessage: '', renderedOnce: false, selectedItemKeys: [] };
        container.setState = jest.fn();
        container.forceUpdate = jest.fn();
        const load = async (): Promise<IDataFilterResult[]> => {
            await container['getDataFromDataSource'](1);
            return onDataRetrieved.mock.calls[onDataRetrieved.mock.calls.length - 1][1];
        };
        expect((await load())[0]).toMatchObject({ isMaxBucketsExceeded: true, returnedValueCount: 100 });
        data = { items: [], filters: [] };
        for (let i = 0; i < 2; i++) {
            const afterEmpty = (await load())[0];
            expect(afterEmpty).toMatchObject({
                filterName: 'RefinableString00', values: [], returnedValueCount: 0,
                isMaxBucketsExceeded: false, isEditModeCapApplied: false, configuredMaxBuckets: 100
            });
            expect(afterEmpty).not.toHaveProperty('typeRefinerLimitInfo');
        }
        expect(broad).toMatchObject({ returnedValueCount: 100, isMaxBucketsExceeded: true });
        data = { items: [], filters: [response(2)] };
        expect((await load())[0]).toMatchObject({ returnedValueCount: 2, isMaxBucketsExceeded: false });
        data = { items: [], filters: [response(100)] };
        expect((await load())[0]).toMatchObject({ returnedValueCount: 100, isMaxBucketsExceeded: true });
        expect((container.props as ISearchResultsContainerProps).onDataLoadingChanged).toHaveBeenLastCalledWith(false);
        expect(onDataRetrieved.mock.calls[0][3]).toEqual({
            pageNumber: 1, pageSize: 10, returnedCount: 0, filtersInstanceId: 'filters-1', selectedFilters: []
        });
        props.dataContext.pageNumber = 3;
        props.dataContext.filters.selectedFilters.push({ filterName: 'type', values: [{ name: 'Folder', value: 'folder' }] });
        data = { items: [{}, {}, {}, {}, {}], filters: [response(50)] };
        props.dataSource.getItemCount.mockReturnValue(999);
        await container['getDataFromDataSource'](3);
        expect(onDataRetrieved.mock.calls[onDataRetrieved.mock.calls.length - 1][3]).toEqual({
            pageNumber: 3, pageSize: 10, returnedCount: 5, filtersInstanceId: 'filters-1',
            selectedFilters: [{ filterName: 'type', values: [{ name: 'Folder', value: 'folder' }] }]
        });
    });

    it('publishes only Search Filters selections in the page snapshot, keeping the connected item restriction in the query', async () => {
        const container: SearchResultsContainer = Object.create(SearchResultsContainer.prototype);
        const ordinary = { filterName: 'type', values: [{ name: 'Word', value: 'word' }] };
        const connected = { filterName: 'FileType', values: [{ name: 'docx', value: 'docx' }], isConnectedItemSelection: true };
        const getData = jest.fn(async () => ({ items: [], filters: [] }) as IDataSourceData);
        const onDataRetrieved = jest.fn();
        const props = {
            dataContext: { pageNumber: 1, itemsCountPerPage: 10, filters: { instanceId: 'filters-1', selectedFilters: [ordinary, connected] } },
            properties: { templateSlots: [] },
            dataSource: {
                getData,
                getItemsPreview: jest.fn(async value => value),
                getItemCount: jest.fn(() => 0)
            },
            onDataRetrieved,
            onDataLoadingChanged: jest.fn()
        };
        Object.defineProperty(container, 'props', { value: props });
        container['_exportContextVersion'] = 0;
        container['_exportController'] = new CsvExportController(async () => []);
        container['_selection'] = new Selection();
        container['_lastAvailableSearchFilters'] = [];
        container.state = { data: undefined, isLoading: true, errorMessage: '', renderedOnce: false, selectedItemKeys: [] };
        container.setState = jest.fn();
        container.forceUpdate = jest.fn();

        await container['getDataFromDataSource'](1);

        expect((getData.mock.calls[0] as any[])[0].filters.selectedFilters).toEqual([ordinary, connected]);
        expect(onDataRetrieved.mock.calls[0][3]).toEqual({
            pageNumber: 1, pageSize: 10, returnedCount: 0, filtersInstanceId: 'filters-1',
            selectedFilters: [ordinary]
        });
    });
});

describe('Results count on short SharePoint pages', () => {
    function setup(pageNumber: number, pageSize: number, returnedCount: number, total: number, dataSourceKey = 'SharePointSearch') {
        const container: SearchResultsContainer = Object.create(SearchResultsContainer.prototype);
        const data = { items: Array.from({ length: returnedCount }, () => ({})), filters: [] };
        const props = {
            dataSourceKey,
            dataContext: { pageNumber, itemsCountPerPage: pageSize },
            properties: { templateSlots: [] },
            dataSource: {
                getData: jest.fn(async (): Promise<IDataSourceData> => data),
                getItemsPreview: jest.fn(async value => value),
                getItemCount: jest.fn(() => total)
            },
            onDataRetrieved: jest.fn(),
            onDataLoadingChanged: jest.fn()
        };
        Object.defineProperty(container, 'props', { value: props });
        container['_exportContextVersion'] = 0;
        container['_exportController'] = new CsvExportController(async () => []);
        container['_selection'] = new Selection();
        container['_lastAvailableSearchFilters'] = [];
        container.state = { data: undefined, isLoading: true, errorMessage: '', renderedOnce: false, selectedItemKeys: [] };
        container.setState = jest.fn();
        container.forceUpdate = jest.fn();
        return { container, props };
    }

    it.each([
        [1, 10, 9, 10, 'SharePointSearch', 9],
        [3, 10, 5, 100, 'SharePointSearch', 25],
        [3, 10, 0, 100, 'SharePointSearch', 20],
        [1, 10, 0, 10, 'SharePointSearch', 0],
        [1, 10, 9, 5, 'SharePointSearch', 5],
        [1, 10, 10, 100, 'SharePointSearch', 100],
        [1, 0, 0, 100, 'SharePointSearch', 100],
        [0, 10, 5, 100, 'SharePointSearch', 100],
        [1, 10, 9, 100, 'MicrosoftSearch', 100],
        [1, 10, 9, 100, 'CustomSource', 100]
    ])('publishes the adjusted count for page %i, size %i, %i rows and total %i (%s)',
        async (pageNumber, pageSize, returnedCount, total, dataSourceKey, expected) => {
            const { container, props } = setup(pageNumber, pageSize, returnedCount, total, dataSourceKey);
            await container['getDataFromDataSource'](pageNumber);
            expect(container['_totalItemsCount']).toBe(expected);
            expect(container['_exportTotalItemsCount']).toBe(total);
            expect(props.onDataRetrieved.mock.calls[0][4]).toBe(expected);
        });

    it('does not publish an older response after the search context changes', async () => {
        const { container, props } = setup(1, 10, 9, 10);
        let finish: (data: IDataSourceData) => void;
        props.dataSource.getData.mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
        const oldRequest = container['getDataFromDataSource'](1);
        props.dataContext.pageNumber = 3;
        await container['getDataFromDataSource'](3);
        finish({ items: [{}], filters: [] });
        await oldRequest;
        expect(props.onDataRetrieved).toHaveBeenCalledTimes(1);
        expect(props.onDataRetrieved.mock.calls[0][2]).toBe(3);
        expect(container['_totalItemsCount']).toBe(10);
    });

    it('reloads when the source instance changes while an earlier request is in flight', async () => {
        const { container, props } = setup(1, 10, 9, 10);
        let finish: (data: IDataSourceData) => void;
        props.dataSource.getData.mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
        const oldSource = props.dataSource;
        const oldRequest = container['getDataFromDataSource'](1);
        const previousProps = { ...props, dataSource: oldSource };
        props.dataSource = {
            getData: jest.fn(async (): Promise<IDataSourceData> => ({ items: [{}], filters: [] })),
            getItemsPreview: jest.fn(async value => value),
            getItemCount: jest.fn(() => 1)
        };
        Object.assign(props.properties, { dataSourceProperties: {}, itemSelectionProps: { allowItemSelection: true } });
        await container.componentDidUpdate(previousProps as unknown as ISearchResultsContainerProps, container.state);
        finish({ items: [{}], filters: [] });
        await oldRequest;
        expect(props.dataSource.getData).toHaveBeenCalledTimes(1);
        expect(props.onDataRetrieved).toHaveBeenCalledTimes(1);
        expect(props.onDataLoadingChanged).toHaveBeenLastCalledWith(false);
    });

    it('uses the response-specific total rather than the shared provider count', async () => {
        const { container, props } = setup(1, 10, 10, 999, 'MicrosoftSearch');
        props.dataSource.getData.mockResolvedValueOnce({ items: Array.from({ length: 10 }, () => ({})), totalItemCount: 20 });
        await container['getDataFromDataSource'](1);
        expect(container['_totalItemsCount']).toBe(20);
        expect(container['_exportTotalItemsCount']).toBe(20);
        expect(props.dataSource.getItemCount).not.toHaveBeenCalled();
    });

    it('does not replace a newer result with an older request failure', async () => {
        const { container, props } = setup(1, 10, 9, 10);
        let fail: (error: Error) => void;
        props.dataSource.getData.mockImplementationOnce(() => new Promise((_resolve, reject) => { fail = reject; }));
        const oldRequest = container['getDataFromDataSource'](1);
        props.dataContext.pageNumber = 3;
        await container['getDataFromDataSource'](3);
        fail(new Error('older request failed'));
        await oldRequest;
        expect(props.onDataRetrieved).toHaveBeenCalledTimes(1);
        expect(props.onDataLoadingChanged.mock.calls.filter(call => call[0] === false)).toHaveLength(1);
        expect(container['_totalItemsCount']).toBe(10);
    });
});
