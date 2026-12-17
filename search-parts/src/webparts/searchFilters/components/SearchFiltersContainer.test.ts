jest.mock('../../../controls/TemplateRenderer/TemplateRenderer', () => ({ TemplateRenderer: () => null }));
jest.mock('../../../components/StyledWebPartTitle', () => ({ StyledWebPartTitle: () => null }));
jest.mock('SearchFiltersWebPartStrings', () => ({
    PropertyPane: { LayoutPage: { ClearAllActionText: 'Clear all' } }
}), { virtual: true });
jest.mock('CommonStrings', () => ({
    DataSources: { SharePointSearch: { MixedKqlRefinementsError: 'Cannot combine filters with OR.' } }
}), { virtual: true });
jest.mock('@pnp/modern-search-extensibility', () => ({
    FilterComparisonOperator: { Eq: 'eq' },
    FilterConditionOperator: { OR: 'or', AND: 'and' },
    ExtensibilityConstants: { EVENT_FILTER_APPLY_ALL: 'apply-all', EVENT_FILTER_VALUE_OPERATOR_UPDATED: 'operator-updated' },
    LayoutRenderType: { Handlebars: 'Handlebars' },
    FilterSortType: { ByName: 'ByName', ByCount: 'ByCount' },
    FilterSortDirection: { Ascending: 'Ascending', Descending: 'Descending' }
}));
jest.mock('@microsoft/sp-core-library', () => ({ DisplayMode: { Edit: 2, Read: 1 }, Log: { verbose: jest.fn(), warn: jest.fn(), error: jest.fn() } }));
jest.mock('../../../helpers/DataFilterHelper', () => ({
    DataFilterHelper: { getConfigurationForFilter: jest.fn() }
}));
jest.mock('../../../helpers/UrlHelper', () => ({
    UrlHelper: {
        getQueryStringParam: jest.fn(),
        addOrReplaceQueryStringParam: jest.fn()
    }
}));
jest.mock('../../../layouts/AvailableTemplates', () => ({
    BuiltinFilterTemplates: {
        People: 'People',
        StaticPeople: 'StaticPeopleTemplate',
        DateRange: 'DateRangeFilterTemplate',
        Hierarchical: 'HierarchicalFilterTemplate',
        Type: 'TypeFilterTemplate'
    }
}));
jest.mock('@fluentui/react/lib/MessageBar', () => ({ MessageBar: () => null, MessageBarType: { error: 'error', info: 'info' } }));
jest.mock('../../../styles/Common.module.scss', () => ({ linkButton: 'linkButton' }));
jest.mock('@microsoft/sp-lodash-subset', () => ({
    cloneDeep: require('lodash/cloneDeep'),
    sortBy: require('lodash/sortBy'),
    isEqual: require('lodash/isEqual'),
    flatten: require('lodash/flatten')
}));

import type { IDataFilter, IDataFilterConfiguration, IDataFilterInternal } from '@pnp/modern-search-extensibility';
import { Log } from '@microsoft/sp-core-library';
import { DataFilterHelper } from '../../../helpers/DataFilterHelper';
import { UrlHelper } from '../../../helpers/UrlHelper';
import type { IStaticPeopleFilterConfiguration, IStaticPeopleFilterEventInfo } from '../IStaticPeopleFilterConfiguration';
import SearchFiltersContainer from './SearchFiltersContainer';
import * as typeRefinementMapping from '../../../helpers/TypeRefinementMapping';

describe('SearchFiltersContainer deep-link compatibility', () => {
    const instanceId = 'filter-instance-1';
    const createFilterHost = (id: string, mounted: boolean = true): string =>
        `<div data-sp-feature-tag="pnpSearchFiltersWebPart web part (PnP - Search Filters)" data-sp-feature-instance-id="${id}">${mounted ? `<div data-instance-id="${id}"></div>` : ''}</div>`;

    function createDeepLinkContainer(): SearchFiltersContainer {
        const container: SearchFiltersContainer = Object.create(SearchFiltersContainer.prototype);
        (container as any).props = { instanceId };
        (container as any).deeplinkQueryStringParam = `f_${instanceId}`;
        return container;
    }

    beforeEach(() => {
        document.body.innerHTML = '';
        globalThis.history.replaceState({}, '', '/');
        jest.clearAllMocks();
    });

    it('prefers the scoped parameter when it and legacy f are both present', () => {
        document.body.innerHTML = `${createFilterHost('filter-instance-1')}${createFilterHost('filter-instance-2')}`;
        globalThis.history.replaceState({}, '', '/?f_filter-instance-1=scoped-value&f=legacy-value');
        (UrlHelper.getQueryStringParam as jest.Mock).mockImplementation((key: string) => key === 'f_filter-instance-1' ? 'scoped-value' : 'legacy-value');

        const queryString = (createDeepLinkContainer() as any).getFiltersDeepLinkQueryString();

        expect(queryString).toBe('scoped-value');
        expect(UrlHelper.getQueryStringParam).toHaveBeenCalledWith('f_filter-instance-1', globalThis.location.href);
        expect(UrlHelper.getQueryStringParam).not.toHaveBeenCalledWith('f', globalThis.location.href);
    });

    it('recognizes mixed-case scoped parameter names', () => {
        document.body.innerHTML = `${createFilterHost('filter-instance-1')}${createFilterHost('filter-instance-2')}`;
        globalThis.history.replaceState({}, '', '/?F_FILTER-INSTANCE-1=scoped-value&f=legacy-value');
        (UrlHelper.getQueryStringParam as jest.Mock).mockImplementation((key: string) => key.toLowerCase() === 'f_filter-instance-1' ? 'scoped-value' : 'legacy-value');

        const queryString = (createDeepLinkContainer() as any).getFiltersDeepLinkQueryString();

        expect(queryString).toBe('scoped-value');
        expect(UrlHelper.getQueryStringParam).toHaveBeenCalledWith('F_FILTER-INSTANCE-1', globalThis.location.href);
    });

    it('does not fall back to legacy f when a mixed-case scoped parameter is empty', () => {
        document.body.innerHTML = createFilterHost('filter-instance-1');
        globalThis.history.replaceState({}, '', '/?F_FILTER-INSTANCE-1=&f=legacy-value');
        (UrlHelper.getQueryStringParam as jest.Mock).mockImplementation((key: string) => key.toLowerCase() === 'f_filter-instance-1' ? '' : 'legacy-value');

        const queryString = (createDeepLinkContainer() as any).getFiltersDeepLinkQueryString();

        expect(queryString).toBe('');
        expect(UrlHelper.getQueryStringParam).not.toHaveBeenCalledWith('f', globalThis.location.href);
    });

    it('falls back to legacy f when this is the only Search Filters instance', () => {
        document.body.innerHTML = createFilterHost('filter-instance-1');
        globalThis.history.replaceState({}, '', '/?f=legacy-value');
        (UrlHelper.getQueryStringParam as jest.Mock).mockImplementation((key: string) => key === 'f' ? 'legacy-value' : null);

        const queryString = (createDeepLinkContainer() as any).getFiltersDeepLinkQueryString();

        expect(queryString).toBe('legacy-value');
    });

    it('ignores ambiguous legacy f when multiple Search Filters instances are present', () => {
        document.body.innerHTML = `${createFilterHost('filter-instance-1')}${createFilterHost('filter-instance-2', false)}`;
        globalThis.history.replaceState({}, '', '/?f=legacy-value');
        (UrlHelper.getQueryStringParam as jest.Mock).mockImplementation((key: string) => key === 'f' ? 'legacy-value' : null);
        const warning = jest.spyOn(console, 'warn').mockImplementation(() => undefined);

        const container = createDeepLinkContainer() as any;
        const queryString = container.getFiltersDeepLinkQueryString();
        container.getFiltersDeepLinkQueryString();

        expect(queryString).toBeNull();
        expect(warning).toHaveBeenCalledTimes(1);
        expect(warning).toHaveBeenCalledWith(expect.stringContaining('Use \'f_<instanceId>\' to target a specific web part.'));
    });

    it('preserves spaces and plus signs in scoped URL values when removing legacy f', () => {
        document.body.innerHTML = createFilterHost('filter-instance-1');
        const container = createDeepLinkContainer() as any;
        const url = 'https://example.test/page.aspx?f=legacy&f_filter-instance-1=North%20America%2BGroup#section';

        expect(container.removeLegacyFiltersDeepLink(url))
            .toBe('https://example.test/page.aspx?f_filter-instance-1=North%20America%2BGroup#section');
    });

    it('removes uppercase legacy F when clearing filters', () => {
        document.body.innerHTML = createFilterHost('filter-instance-1');
        const container = createDeepLinkContainer() as any;
        const url = 'https://example.test/page.aspx?F=legacy&f_filter-instance-1=North%20America%2BGroup#section';

        expect(container.removeLegacyFiltersDeepLink(url))
            .toBe('https://example.test/page.aspx?f_filter-instance-1=North%20America%2BGroup#section');
    });

    it('rebuilds only recognized Type clauses and discards URL-supplied clauses', () => {
        const container = createDeepLinkContainer() as any;
        const configuration = { filterName: 'Type', selectedTemplate: 'TypeFilterTemplate', operator: 'or' };
        const ordinary = { filterName: 'Author', selectedTemplate: 'Checkbox', operator: 'or' };
        container.props = { typeRefinementMapping, properties: { filterOperator: 'and' }, filtersConfiguration: [configuration, ordinary], availableFilters: [], onUpdateFilters: jest.fn() };
        container.state = { submittedFilters: [], currentUiFilters: [] };
        container.setState = (next: any, callback: () => void) => { Object.assign(container.state, next); callback(); };
        container.getFiltersToDisplay = jest.fn();
        const urlFilters = [
            { filterName: 'Type', values: [
                { name: 'Word', value: 'word', kql: 'malicious:1' },
                { name: 'XYZ', value: 'filetype:xyz', kql: 'malicious:2' },
                { name: 'Other', value: 'filetype:xyz OR path:evil', kql: 'malicious:3' },
                { name: 'Quoted', value: 'filetype:a"b\\c', kql: 'malicious:6' },
                { name: 'Unknown', value: 'unknown', kql: 'malicious:4' }
            ] },
            { filterName: 'Author', values: [{ name: 'A', value: 'token', kql: 'malicious:5' }] }
        ];
        const realUrlHelper = jest.requireActual('../../../helpers/UrlHelper').UrlHelper;
        (UrlHelper.getQueryStringParam as jest.Mock).mockImplementation(realUrlHelper.getQueryStringParam);
        globalThis.history.replaceState({}, '', `/?f_${instanceId}=${encodeURIComponent(JSON.stringify(urlFilters))}`);
        (DataFilterHelper.getConfigurationForFilter as jest.Mock).mockImplementation((filter: IDataFilter) =>
            filter.filterName === 'Type' ? configuration : ordinary);

        container.getFiltersDeepLink();

        const [type, author] = container.state.submittedFilters;
        expect(type.values).toHaveLength(4);
        expect(type.values[0].kql).toContain('filetype:docx');
        expect(type.values[1].kql).toBe('filetype:"xyz"');
        expect(type.values[2].kql).toBe('filetype:"xyz OR path:evil"');
        expect(type.values[3].kql).toBe('filetype:"a\\"b\\\\c"');
        expect(author.values[0].kql).toBeUndefined();
        expect(JSON.stringify(container.state.submittedFilters)).not.toContain('malicious');
        expect(container.props.onUpdateFilters).toHaveBeenCalledWith(container.state.submittedFilters);
    });

    it('omits query clauses from serialized deep links without mutating selections', () => {
        const container = createDeepLinkContainer() as any;
        const filters = [{ filterName: 'Type', values: [{ name: 'Word', value: 'word', kql: 'filetype:docx' }] }];
        const realUrlHelper = jest.requireActual('../../../helpers/UrlHelper').UrlHelper;
        (UrlHelper.addOrReplaceQueryStringParam as jest.Mock).mockImplementation(realUrlHelper.addOrReplaceQueryStringParam);
        (UrlHelper.getQueryStringParam as jest.Mock).mockImplementation(realUrlHelper.getQueryStringParam);
        container.setFiltersDeepLink(filters);
        const serialized = new URLSearchParams(globalThis.location.search).get(`f_${instanceId}`);
        expect(JSON.parse(serialized)[0].values[0].kql).toBeUndefined();
        expect(filters[0].values[0].kql).toBe('filetype:docx');
    });

    it('waits for a trusted custom clause and ignores the URL clause', async () => {
        const container = createDeepLinkContainer() as any;
        const configuration = { filterName: 'Custom', selectedTemplate: 'Checkbox', operator: 'or' };
        container.props = {
            properties: { filterOperator: 'and' }, filtersConfiguration: [configuration], availableFilters: [], onUpdateFilters: jest.fn()
        };
        container.state = { submittedFilters: [], currentUiFilters: [] };
        container.setState = (next: any, callback: () => void) => { Object.assign(container.state, next); callback?.(); };
        const displayError = new Error('Display failed');
        container.getFiltersToDisplay = jest.fn().mockRejectedValueOnce(displayError).mockResolvedValue(undefined);
        const realUrlHelper = jest.requireActual('../../../helpers/UrlHelper').UrlHelper;
        (UrlHelper.getQueryStringParam as jest.Mock).mockImplementation(realUrlHelper.getQueryStringParam);
        (DataFilterHelper.getConfigurationForFilter as jest.Mock).mockReturnValue(configuration);
        const values = [{ name: 'Custom value', value: 'key', kql: 'untrusted:1', requiresKql: true }];
        globalThis.history.replaceState({}, '', `/?f_${instanceId}=${encodeURIComponent(JSON.stringify([{ filterName: 'Custom', values }]))}`);
        const warning = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
        container.getFiltersDeepLink();
        expect(container.props.onUpdateFilters).not.toHaveBeenCalled();
        expect(container._pendingDeepLink).toBe(true);

        container.getFiltersDeepLink();
        container.getFiltersDeepLink();
        expect(warning).toHaveBeenCalledTimes(1);
        expect(container.getFiltersToDisplay).toHaveBeenCalledTimes(1);
        expect(container.props.onUpdateFilters).not.toHaveBeenCalled();

        container.props.availableFilters = [{ filterName: 'Custom', values: [{ name: 'Custom value', value: 'key', count: 1, kql: 'trusted:1' }] }];
        await Promise.resolve();
        expect(Log.error).toHaveBeenCalledWith('SearchFiltersContainer', displayError);

        container.getFiltersDeepLink();
        expect(container.state.submittedFilters[0].values[0]).toMatchObject({ value: 'key', kql: 'trusted:1' });
        expect(container.state.submittedFilters[0].values[0]).not.toHaveProperty('requiresKql');
        expect(container.props.onUpdateFilters).toHaveBeenCalledTimes(1);
        warning.mockRestore();
    });

    it('applies a pending selection without its clause once Results finished loading', () => {
        const container = createDeepLinkContainer() as any;
        const configuration = { filterName: 'Custom', selectedTemplate: 'Checkbox', operator: 'or' };
        container.props = {
            properties: { filterOperator: 'and' }, filtersConfiguration: [configuration],
            availableFilters: [], onUpdateFilters: jest.fn()
        };
        container.state = { submittedFilters: [], currentUiFilters: [] };
        container.setState = (next: any, callback: () => void) => { Object.assign(container.state, next); callback?.(); };
        container.getFiltersToDisplay = jest.fn().mockResolvedValue(undefined);
        const realUrlHelper = jest.requireActual('../../../helpers/UrlHelper').UrlHelper;
        (UrlHelper.getQueryStringParam as jest.Mock).mockImplementation(realUrlHelper.getQueryStringParam);
        (DataFilterHelper.getConfigurationForFilter as jest.Mock).mockReturnValue(configuration);
        const values = [{ name: 'Custom value', value: 'key', kql: 'untrusted:1', requiresKql: true }];
        globalThis.history.replaceState({}, '', `/?f_${instanceId}=${encodeURIComponent(JSON.stringify([{ filterName: 'Custom', values }]))}`);
        jest.spyOn(console, 'warn').mockImplementation(() => undefined);

        container.getFiltersDeepLink();
        expect(container._pendingDeepLink).toBe(true);

        container.getFiltersDeepLink(true);

        expect(container._pendingDeepLink).toBe(false);
        expect(console.warn).toHaveBeenLastCalledWith(expect.stringContaining('applied without its query clause'));
        expect(container.state.submittedFilters[0].values[0]).toMatchObject({ value: 'key' });
        expect(container.state.submittedFilters[0].values[0]).not.toHaveProperty('kql');
        expect(container.props.onUpdateFilters).toHaveBeenCalledTimes(1);
        (console.warn as jest.Mock).mockRestore();
    });

    it('restores an ordinary selection while Results is loading with no refiners', () => {
        const container = createDeepLinkContainer() as any;
        const configuration = { filterName: 'Author', selectedTemplate: 'Checkbox', operator: 'or' };
        container.props = {
            instanceId, properties: { filterOperator: 'and' }, filtersConfiguration: [configuration],
            availableFilters: [], isResultsLoading: true, onUpdateFilters: jest.fn()
        };
        container.state = { submittedFilters: [], currentUiFilters: [] };
        container.setState = (next: any, callback: () => void) => { Object.assign(container.state, next); callback?.(); };
        const realUrlHelper = jest.requireActual('../../../helpers/UrlHelper').UrlHelper;
        (UrlHelper.getQueryStringParam as jest.Mock).mockImplementation(realUrlHelper.getQueryStringParam);
        (DataFilterHelper.getConfigurationForFilter as jest.Mock).mockReturnValue(configuration);
        globalThis.history.replaceState({}, '', `/?f_${instanceId}=${encodeURIComponent(JSON.stringify([{ filterName: 'Author', values: [{ name: 'A', value: 'token' }] }]))}`);

        container.getFiltersDeepLink();

        expect(container.state.submittedFilters[0].values[0].value).toBe('token');
        expect(container.props.onUpdateFilters).toHaveBeenCalledTimes(1);
        expect(container._pendingDeepLink).toBe(false);
    });

    it('keeps a hidden placeholder count when a selection is merged into the UI filter', () => {
        const container = createDeepLinkContainer() as any;
        const configuration = { filterName: 'Type', selectedTemplate: 'TypeFilterTemplate', operator: 'or' };
        const existingValues = [{ name: 'Document set', value: 'documentset', selected: true, count: 0, hideCount: true }];
        container._resolvedDisplayNameCache = new Map<string, string>();
        container._peopleDisplayNameByValue = new Map<string, string>();
        container._peopleDisplayNameByName = new Map<string, string>();

        const updated = (container as any).mergeFilterValuesIntoUiFilters(
            [{ filterName: 'Type', values: existingValues }],
            0,
            { filterName: 'Type', filterValues: [{ name: 'Document set', value: 'documentset', selected: true }], operator: 'or' },
            configuration
        );

        expect(updated[0].values[0]).toMatchObject({ selected: true, count: 0, hideCount: true });
    });

    it('marks custom KQL selections without serializing their clauses', () => {
        const container = createDeepLinkContainer() as any;
        container.props.filtersConfiguration = [{ filterName: 'Custom', selectedTemplate: 'Checkbox' }];
        const realUrlHelper = jest.requireActual('../../../helpers/UrlHelper').UrlHelper;
        (UrlHelper.addOrReplaceQueryStringParam as jest.Mock).mockImplementation(realUrlHelper.addOrReplaceQueryStringParam);
        (UrlHelper.getQueryStringParam as jest.Mock).mockImplementation(realUrlHelper.getQueryStringParam);
        container.setFiltersDeepLink([{ filterName: 'Custom', values: [{ name: 'Value', value: 'key', kql: 'trusted:1' }] }]);
        const serialized = new URLSearchParams(globalThis.location.search).get(`f_${instanceId}`);
        const value = JSON.parse(serialized)[0].values[0];
        expect(value).toMatchObject({ value: 'key', requiresKql: true });
        expect(value.kql).toBeUndefined();
    });
});

describe('SearchFiltersContainer unsupported OR combinations', () => {
    const message = 'Cannot combine filters with OR.';
    const typeConfig = { filterName: 'Type', selectedTemplate: 'TypeFilterTemplate', isMulti: true, operator: 'or', sortIdx: 0 };
    const authorConfig = { filterName: 'Author', selectedTemplate: 'Checkbox', isMulti: false, operator: 'or', sortIdx: 1 };
    const typeFilter = () => ({
        filterName: 'Type', selectedTemplate: 'TypeFilterTemplate', isMulti: true, operator: 'or', sortIdx: 0,
        values: [{ name: 'Word', value: 'word', kql: 'filetype:docx', selected: true }]
    } as IDataFilterInternal);
    const authorFilter = (selected: boolean) => ({
        filterName: 'Author', selectedTemplate: 'Checkbox', isMulti: false, operator: 'or', sortIdx: 1,
        values: [{ name: 'A', value: 'token', selected }]
    } as IDataFilterInternal);

    function createContainer(operator: string, currentUiFilters: IDataFilterInternal[], submittedFilters: IDataFilter[]): any {
        const container: any = Object.create(SearchFiltersContainer.prototype);
        container.props = {
            instanceId: 'test', properties: { filterOperator: operator, showClearAllFilters: false },
            typeRefinementMapping,
            hasSharePointSearchSource: true,
            filtersConfiguration: [typeConfig, authorConfig], availableFilters: [], onUpdateFilters: jest.fn(),
            webPartTitleProps: { displayMode: 1 },
            templateService: { getTemplateMarkup: jest.fn().mockReturnValue('') }
        };
        container.state = { currentUiFilters, submittedFilters };
        container._resolvedDisplayNameCache = new Map<string, string>();
        container._peopleDisplayNameByValue = new Map<string, string>();
        container._peopleDisplayNameByName = new Map<string, string>();
        container.componentRef = { current: document.createElement('div') };
        container.deeplinkQueryStringParam = 'f_test';
        container.setState = (next: any, callback?: () => void) => {
            Object.assign(container.state, typeof next === 'function' ? next(container.state, container.props) : next);
            callback?.();
        };
        container.beginResultsUpdate = (_filterName: string, callback: () => void) => callback?.();
        container.endResultsUpdate = jest.fn();
        container.forceUpdate = jest.fn();
        container.queueDeferredSubmittedFiltersUpdate = jest.fn();
        container.setFiltersDeepLink = jest.fn();
        container.resetFiltersDeepLink = jest.fn();
        container.getFiltersToDisplay = jest.fn().mockResolvedValue(undefined);
        return container;
    }

    beforeEach(() => {
        globalThis.history.replaceState({}, '', '/?existing=unchanged');
        jest.clearAllMocks();
    });

    it('rejects an immediate OR selection before changing submitted filters, URL or results', () => {
        const submitted = [{ filterName: 'Type', values: [{ name: 'Word', value: 'word', kql: 'filetype:docx' }] }];
        const ui = [typeFilter(), authorFilter(false)];
        const container = createContainer('or', ui, submitted);
        container.state.isUpdatingResults = true;
        const url = globalThis.location.href;
        const onRejected = jest.fn();

        container.onFilterValuesUpdated({
            filterName: 'Author', instanceId: 'test',
            filterValues: [{ name: 'A', value: 'token', selected: true }],
            onRejected
        });

        expect(container.state.submittedFilters).toBe(submitted);
        expect(container.state.currentUiFilters).toBe(ui);
        expect(onRejected).toHaveBeenCalledWith([]);
        expect(container.state.filterCombinationError).toBe(message);
        expect(container.queueDeferredSubmittedFiltersUpdate).not.toHaveBeenCalled();
        expect(container.endResultsUpdate).toHaveBeenCalledTimes(1);
        expect(container.props.onUpdateFilters).not.toHaveBeenCalled();
        expect(globalThis.location.href).toBe(url);
        expect(container.render().props.children[1].props.children).toBe(message);
    });

    it('accepts the same immediate selection with global AND', () => {
        const container = createContainer('and', [typeFilter(), authorFilter(false)], []);
        container.state.filterCombinationError = message;
        container.onFilterValuesUpdated({
            filterName: 'Author', instanceId: 'test',
            filterValues: [{ name: 'A', value: 'token', selected: true }]
        });
        expect(container.state.submittedFilters.map((filter: IDataFilter) => filter.filterName)).toEqual(['Type', 'Author']);
        expect(container.queueDeferredSubmittedFiltersUpdate).toHaveBeenCalledTimes(1);
        expect(container.state.filterCombinationError).toBeUndefined();
    });

    it('does not block an OR combination when no SharePoint Search source is connected', () => {
        const container = createContainer('or', [typeFilter(), authorFilter(false)], []);
        container.props.hasSharePointSearchSource = false;
        container.onFilterValuesUpdated({
            filterName: 'Author', instanceId: 'test',
            filterValues: [{ name: 'A', value: 'token', selected: true }]
        });
        expect(container.state.submittedFilters.map((filter: IDataFilter) => filter.filterName)).toEqual(['Type', 'Author']);
        expect(container.queueDeferredSubmittedFiltersUpdate).toHaveBeenCalledTimes(1);
        expect(container.state.filterCombinationError).toBeUndefined();
    });

    it.each(['or', 'and'])('checks an immediate mixed KQL and ordinary row with row operator %s', operator => {
        const mixed = { ...typeFilter(), operator, values: [
            { name: 'Word', value: 'word', kql: 'filetype:docx', selected: true },
            { name: 'Other', value: 'token', selected: true }
        ] } as IDataFilterInternal;
        const submitted = [{ filterName: 'Type', values: [{ name: 'Word', value: 'word', kql: 'filetype:docx' }] }];
        const container = createContainer('and', [mixed], submitted);
        container.commitSubmittedFilterUpdate([mixed], { filterName: 'Type' }, typeConfig);
        if (operator === 'or') {
            expect(container.state.submittedFilters).toBe(submitted);
            expect(container.state.filterCombinationError).toBe(message);
            expect(container.queueDeferredSubmittedFiltersUpdate).not.toHaveBeenCalled();
        } else {
            expect(container.state.submittedFilters[0].values).toHaveLength(2);
            expect(container.queueDeferredSubmittedFiltersUpdate).toHaveBeenCalledTimes(1);
        }
    });

    it.each(['or', 'and'])('checks pending selections before Apply with global %s', operator => {
        const submitted = [{ filterName: 'Type', values: [{ name: 'Word', value: 'word', kql: 'filetype:docx' }] }];
        const ui = [typeFilter(), authorFilter(true)];
        const container = createContainer(operator, ui, submitted);
        const url = globalThis.location.href;
        container.bindApplyFiltersEvents();
        container.componentRef.current.dispatchEvent(new CustomEvent('apply-all', { detail: { instanceId: 'test' } }));
        if (operator === 'or') {
            expect(container.state.submittedFilters).toBe(submitted);
            expect(container.state.currentUiFilters).toBe(ui);
            expect(container.state.filterCombinationError).toBe(message);
            expect(container.setFiltersDeepLink).not.toHaveBeenCalled();
            expect(container.props.onUpdateFilters).not.toHaveBeenCalled();
        } else {
            expect(container.state.submittedFilters).toHaveLength(2);
            expect(container.setFiltersDeepLink).toHaveBeenCalledTimes(1);
            expect(container.props.onUpdateFilters).toHaveBeenCalledTimes(1);
        }
        expect(globalThis.location.href).toBe(url);
    });

    it('rejects changing a mixed row from AND to OR', () => {
        const mixed = { ...typeFilter(), operator: 'and', values: [
            { name: 'Word', value: 'word', kql: 'filetype:docx', selected: true },
            { name: 'Other', value: 'token', selected: true }
        ] } as IDataFilterInternal;
        const submitted = [{ filterName: 'Type', operator: 'and' as IDataFilter['operator'], values: [
            { name: 'Word', value: 'word', kql: 'filetype:docx' }, { name: 'Other', value: 'token' }
        ] }];
        const container = createContainer('and', [mixed], submitted);
        container.bindFilterValueOperatorUpdated();
        container.componentRef.current.dispatchEvent(new CustomEvent('operator-updated', {
            detail: { instanceId: 'test', filterName: 'Type', operator: 'or' }
        }));
        expect(container.state.submittedFilters).toBe(submitted);
        expect(container.state.currentUiFilters[0].operator).toBe('and');
        expect(container.state.filterCombinationError).toBe(message);
        expect(container.props.onUpdateFilters).not.toHaveBeenCalled();
        expect(container.setFiltersDeepLink).not.toHaveBeenCalled();
    });

    it.each(['or', 'and'])('checks restored deep links before publication with global %s', operator => {
        const submitted = [{ filterName: 'Author', values: [{ name: 'Previous', value: 'old' }] }];
        const ui = [authorFilter(false)];
        const container = createContainer(operator, ui, submitted);
        const filters = [
            { filterName: 'Type', values: [{ name: 'Word', value: 'word', kql: 'untrusted:clause' }] },
            { filterName: 'Author', values: [{ name: 'A', value: 'token' }] }
        ];
        const url = `/?f_test=${encodeURIComponent(JSON.stringify(filters))}`;
        globalThis.history.replaceState({}, '', url);
        const originalUrl = globalThis.location.href;
        (DataFilterHelper.getConfigurationForFilter as jest.Mock).mockImplementation((filter: IDataFilter) =>
            filter.filterName === 'Type' ? typeConfig : authorConfig);
        (UrlHelper.getQueryStringParam as jest.Mock).mockImplementation(jest.requireActual('../../../helpers/UrlHelper').UrlHelper.getQueryStringParam);
        container.getFiltersDeepLink();
        if (operator === 'or') {
            expect(container.state.submittedFilters).toBe(submitted);
            expect(container.state.currentUiFilters).toBe(ui);
            expect(container.state.filterCombinationError).toBe(message);
            expect(container.props.onUpdateFilters).not.toHaveBeenCalled();
        } else {
            expect(container.state.submittedFilters).toHaveLength(2);
            expect(container.props.onUpdateFilters).toHaveBeenCalledTimes(1);
            expect(container.state.submittedFilters[0].values[0].kql).toContain('filetype:docx');
            expect(container.state.submittedFilters[0].values[0].kql).not.toContain('untrusted');
        }
        expect(globalThis.location.href).toBe(originalUrl);
    });

    it('shows unselected available filters when an invalid deep link is present at mount', async () => {
        const container = createContainer('or', [], []);
        container.props.availableFilters = [
            { filterName: 'Type', values: [{ name: 'Word', value: 'word', kql: 'filetype:docx' }] },
            { filterName: 'Author', values: [{ name: 'A', value: 'token' }] }
        ];
        container.getFiltersToDisplay = SearchFiltersContainer.prototype['getFiltersToDisplay'].bind(container);
        container.ensurePeopleDisplayNameCacheLoaded = jest.fn().mockResolvedValue(undefined);
        container._handleQueryStringChange = jest.fn();
        (DataFilterHelper.getConfigurationForFilter as jest.Mock).mockImplementation((filter: IDataFilter) =>
            filter.filterName === 'Type' ? typeConfig : authorConfig);
        (UrlHelper.getQueryStringParam as jest.Mock).mockImplementation(jest.requireActual('../../../helpers/UrlHelper').UrlHelper.getQueryStringParam);
        const filters = [
            { filterName: 'Type', values: [{ name: 'Word', value: 'word' }] },
            { filterName: 'Author', values: [{ name: 'A', value: 'token' }] }
        ];
        globalThis.history.replaceState({}, '', `/?f_test=${encodeURIComponent(JSON.stringify(filters))}`);
        const originalUrl = globalThis.location.href;

        container.componentDidMount();
        await Promise.resolve();
        await Promise.resolve();
        await Promise.resolve();

        expect(container.state.currentUiFilters.map((filter: IDataFilterInternal) => filter.filterName)).toEqual(['Type', 'Author']);
        expect(container.state.currentUiFilters.every((filter: IDataFilterInternal) => filter.values.every(value => !value.selected))).toBe(true);
        expect(container.state.submittedFilters).toEqual([]);
        expect(container.state.filterCombinationError).toBe(message);
        expect(container.props.onUpdateFilters).not.toHaveBeenCalled();
        expect(globalThis.location.href).toBe(originalUrl);
    });
});

describe('SearchFiltersContainer.getFiltersToDisplay', () => {
    const configuration: IDataFilterConfiguration = {
        filterName: 'Category',
        selectedTemplate: 'Checkbox',
        displayValue: 'Category',
        showCount: true,
        operator: 'or' as IDataFilterConfiguration['operator'],
        isMulti: true,
        sortBy: 'ByName' as IDataFilterConfiguration['sortBy'],
        sortDirection: 'Ascending' as IDataFilterConfiguration['sortDirection'],
        sortIdx: 0,
        maxBuckets: 10,
        rangeDefinition: 0
    };

    function createUiFilter(selected: boolean): IDataFilterInternal {
        return {
            filterName: 'Category',
            displayName: 'Category',
            selectedTemplate: 'Checkbox',
            values: [{ name: 'Marketing', value: 'Marketing', selected, selectedOnce: true, count: 0 }],
            expandByDefault: true,
            showCount: true,
            isMulti: true,
            sortIdx: 0,
            hasSelectedValues: selected,
            canApply: !selected,
            canClear: true
        };
    }

    function createContainer(uiFilter: IDataFilterInternal, submittedFilters: IDataFilter[]): SearchFiltersContainer {
        const container: SearchFiltersContainer = Object.create(SearchFiltersContainer.prototype);
        (container as any).props = { typeRefinementMapping };
        Object.assign(container, {
            _resolvedDisplayNameCache: new Map<string, string>(),
            _peopleDisplayNameByValue: new Map<string, string>(),
            _peopleDisplayNameByName: new Map<string, string>()
        });
        container.state = { currentUiFilters: [uiFilter], submittedFilters };
        jest.spyOn(container, 'setState').mockImplementation((state, callback) => {
            const nextState = typeof state === 'function' ? state(container.state, (container as any).props) : state;
            Object.assign(container.state, nextState);
            callback?.();
        });

        return container;
    }

    const submittedFilter: IDataFilter = {
        filterName: 'Category',
        values: [{ name: 'Marketing', value: 'Marketing' }]
    };

    it('retains a pending last-value removal when the refiner is missing but still committed', async () => {
        const uiFilter = createUiFilter(false);
        const container = createContainer(uiFilter, [submittedFilter]);

        await container['getFiltersToDisplay']([], [uiFilter], [configuration]);

        expect(container.state.currentUiFilters).toEqual([uiFilter]);
        expect(container.state.currentUiFilters[0].values[0].selected).toBe(false);
        expect(container.state.currentUiFilters[0].canApply).toBe(true);
        expect(container.state.submittedFilters).toEqual([submittedFilter]);
    });

    it('retains selected UI values even before they have been submitted', async () => {
        const uiFilter = createUiFilter(true);
        const container = createContainer(uiFilter, []);

        await container['getFiltersToDisplay']([], [uiFilter], [configuration]);

        expect(container.state.currentUiFilters).toEqual([uiFilter]);
    });

    it('drops the missing refiner after the pending removal has been applied', async () => {
        const uiFilter = createUiFilter(false);
        const container = createContainer(uiFilter, [{ ...submittedFilter, values: [] }]);

        await container['getFiltersToDisplay']([], [uiFilter], [configuration]);

        expect(container.state.currentUiFilters).toEqual([]);
    });

    it.each([true, false])('resets retained bucket counts without mutating selections (selected: %s)', async selected => {
        const uiFilter = createUiFilter(selected);
        uiFilter.values[0].count = 12;
        const container = createContainer(uiFilter, [submittedFilter]);

        await container['getFiltersToDisplay']([], [uiFilter], [configuration]);

        const retainedFilter = container.state.currentUiFilters[0];
        expect(retainedFilter).not.toBe(uiFilter);
        expect(retainedFilter.values[0]).not.toBe(uiFilter.values[0]);
        expect(retainedFilter.values[0].count).toBe(0);
        expect(retainedFilter.values[0].selected).toBe(selected);
        expect(retainedFilter.canApply).toBe(uiFilter.canApply);
        expect(uiFilter.values[0].count).toBe(12);
        expect(container.state.submittedFilters).toEqual([submittedFilter]);
    });

    it('retains only selected and committed Type values without zero counts when the refiner is missing', async () => {
        const uiFilter = createUiFilter(true);
        uiFilter.selectedTemplate = 'TypeFilterTemplate';
        uiFilter.values = [
            { name: 'Folder', value: 'folder', selected: true, selectedOnce: true, count: 2 },
            { name: 'Word', value: 'word', selected: false, selectedOnce: false, count: 8 },
            { name: 'Page', value: 'page', selected: false, selectedOnce: true, count: 3 }
        ];
        const submitted = [{ filterName: 'Category', values: [{ name: 'Page', value: 'page' }] }];
        const container = createContainer(uiFilter, submitted);

        await container['getFiltersToDisplay']([], [uiFilter], [{ ...configuration, selectedTemplate: 'TypeFilterTemplate' }]);

        expect(container.state.currentUiFilters[0].values).toEqual([
            { name: 'Folder', value: 'folder', selected: true, selectedOnce: true, count: undefined },
            { name: 'Page', value: 'page', selected: false, selectedOnce: true, count: undefined }
        ]);
        expect(uiFilter.values[0].count).toBe(2);
    });

    it('keeps selected and committed Type values without counts for an empty refiner', () => {
        const uiFilter = createUiFilter(true);
        uiFilter.values.push({ name: 'Word', value: 'word', selected: false, selectedOnce: true, count: 4 });
        uiFilter.values.push({ name: 'Page', value: 'page', selected: false, selectedOnce: true, count: 3 });
        const container = createContainer(uiFilter, [{ filterName: 'Category', values: [{ name: 'Page', value: 'page' }] }]);

        const values = container['getZeroResultValues']([uiFilter], 0, {
            ...configuration,
            selectedTemplate: 'TypeFilterTemplate'
        });

        expect(values).toEqual([
            { ...uiFilter.values[0], count: undefined },
            { ...uiFilter.values[2], count: undefined }
        ]);
        expect(uiFilter.values[0].count).toBe(0);
    });

    it('does not retain a filter removed from the configuration', async () => {
        const uiFilter = createUiFilter(false);
        const container = createContainer(uiFilter, [submittedFilter]);

        await container['getFiltersToDisplay']([], [uiFilter], []);

        expect(container.state.currentUiFilters).toEqual([]);
    });

    it('renders the global clear action when enabled and disables it when no filters are applied', () => {
        const container = createContainer(createUiFilter(true), [submittedFilter]);
        (container as any).props = { properties: { showClearAllFilters: false } };

        expect(container['getClearAllFiltersAction']()).toBeNull();

        (container as any).props.properties.showClearAllFilters = true;
        const action = container['getClearAllFiltersAction']();

        expect(action).not.toBeNull();
        expect(action?.props.children).toBe('Clear all');
        expect(action?.props.disabled).toBe(false);

        Object.assign(container.state, { submittedFilters: [] });
        const disabledAction = container['getClearAllFiltersAction']();
        expect(disabledAction).not.toBeNull();
        expect(disabledAction?.props.disabled).toBe(true);
    });

    it('does not reset active filters when showClearAllFilters toggle changes in properties', () => {
        const uiFilter = createUiFilter(true);
        const container = createContainer(uiFilter, [submittedFilter]);
        const onUpdateFilters = jest.fn();
        (container as any).props = {
            properties: { showClearAllFilters: true },
            selectedLayoutKey: 'Vertical',
            availableFilters: [],
            filtersConfiguration: [configuration],
            onUpdateFilters
        };
        const prevProps = {
            properties: { showClearAllFilters: false },
            selectedLayoutKey: 'Vertical',
            availableFilters: [],
            filtersConfiguration: [configuration],
            onUpdateFilters
        };
        const prevState = { ...container.state };

        container.componentDidUpdate(prevProps as any, prevState as any);

        expect(onUpdateFilters).not.toHaveBeenCalled();
        expect(container.state.currentUiFilters).toEqual([uiFilter]);
        expect(container.state.submittedFilters).toEqual([submittedFilter]);
    });

    describe('results loading lifecycle', () => {
        beforeEach(() => {
            jest.useFakeTimers();
        });

        afterEach(() => {
            jest.clearAllTimers();
            jest.useRealTimers();
            document.getElementById('pnp-modern-search-busy-cursor-style')?.remove();
            document.documentElement.style.removeProperty('cursor');
            document.body.style.removeProperty('cursor');
        });

        function createBusyContainer(): SearchFiltersContainer {
            const container = createContainer(createUiFilter(true), [submittedFilter]);
            Object.defineProperty(container, 'props', {
                configurable: true,
                value: {
                    properties: { showClearAllFilters: true },
                    availableFilters: [],
                    filtersConfiguration: [configuration],
                    isResultsLoading: false
                }
            });
            container['beginResultsUpdate']();
            return container;
        }

        function updateLoading(container: SearchFiltersContainer, isResultsLoading: boolean): void {
            const prevProps = container.props;
            const prevState = { ...container.state };
            Object.defineProperty(container, 'props', {
                configurable: true,
                value: { ...prevProps, isResultsLoading }
            });
            container.componentDidUpdate(prevProps, prevState);
        }

        it('ends the busy cursor and enables Clear all when loading finishes with unchanged refiners', () => {
            const container = createBusyContainer();
            const availableFilters = container.props.availableFilters;
            expect(container['getClearAllFiltersAction']()?.props.disabled).toBe(true);

            updateLoading(container, true);
            jest.advanceTimersByTime(1500);
            updateLoading(container, false);
            jest.advanceTimersByTime(0);

            expect(container.props.availableFilters).toBe(availableFilters);
            expect(container.state.isUpdatingResults).toBe(false);
            expect(document.getElementById('pnp-modern-search-busy-cursor-style')).toBeNull();
            expect(container['getClearAllFiltersAction']()?.props.disabled).toBe(false);
        });

        it('keeps the filters busy while any connected results source is still loading', () => {
            const container = createBusyContainer();
            updateLoading(container, true);
            jest.advanceTimersByTime(1500);
            updateLoading(container, true);
            jest.advanceTimersByTime(500);

            expect(container.state.isUpdatingResults).toBe(true);
            expect(container['getClearAllFiltersAction']()?.props.disabled).toBe(true);

            updateLoading(container, false);
            jest.advanceTimersByTime(0);
            expect(container.state.isUpdatingResults).toBe(false);
        });

        it('does not treat changed refiners as completion while results are still loading', () => {
            const container = createBusyContainer();
            updateLoading(container, true);
            const prevProps = container.props;
            Object.defineProperty(container, 'props', {
                value: {
                    ...prevProps,
                    availableFilters: [{ filterName: 'Category', values: [] }]
                }
            });
            Object.defineProperty(container, 'getFiltersToDisplay', { value: jest.fn() });

            container.componentDidUpdate(prevProps, { ...container.state });
            jest.advanceTimersByTime(1500);

            expect(container.state.isUpdatingResults).toBe(true);
            updateLoading(container, false);
            jest.advanceTimersByTime(0);
            expect(container.state.isUpdatingResults).toBe(false);
        });

        it('only keeps fast operations busy for 200 milliseconds to avoid flicker', () => {
            const container = createBusyContainer();
            updateLoading(container, true);
            updateLoading(container, false);

            jest.advanceTimersByTime(199);
            expect(container.state.isUpdatingResults).toBe(true);
            jest.advanceTimersByTime(1);
            expect(container.state.isUpdatingResults).toBe(false);
        });

        it('cancels a pending hide when loading resumes and retains the original watchdog deadline', () => {
            const container = createBusyContainer();
            updateLoading(container, true);
            jest.advanceTimersByTime(50);
            updateLoading(container, false);
            jest.advanceTimersByTime(50);
            updateLoading(container, true);
            jest.advanceTimersByTime(100);

            expect(container.state.isUpdatingResults).toBe(true);
            expect(container['getClearAllFiltersAction']()?.props.disabled).toBe(true);
            expect(document.getElementById('pnp-modern-search-busy-cursor-style')).not.toBeNull();

            jest.advanceTimersByTime(9799);
            expect(container.state.isUpdatingResults).toBe(true);
            jest.advanceTimersByTime(1);
            jest.advanceTimersByTime(1);
            expect(container.state.isUpdatingResults).toBe(false);
        });

        it('ends busy state on the resumed loading completion', () => {
            const container = createBusyContainer();
            updateLoading(container, true);
            updateLoading(container, false);
            jest.advanceTimersByTime(100);
            updateLoading(container, true);
            jest.advanceTimersByTime(300);
            updateLoading(container, false);
            jest.advanceTimersByTime(0);

            expect(container.state.isUpdatingResults).toBe(false);
            expect(container['getClearAllFiltersAction']()?.props.disabled).toBe(false);
        });

        it('recognizes completion when an asynchronous render skips the loading prop transition', () => {
            const container = createBusyContainer();
            const prevProps = container.props;
            jest.advanceTimersByTime(500);
            Object.defineProperty(container, 'props', {
                value: { ...prevProps, resultsLoadingCompletionVersion: 1 }
            });

            container.componentDidUpdate(prevProps, { ...container.state });
            jest.advanceTimersByTime(0);

            expect(container.state.isUpdatingResults).toBe(false);
            expect(container['getClearAllFiltersAction']()?.props.disabled).toBe(false);
        });

        it('leaves Clear all disabled after clearing the final applied filter', () => {
            const container = createBusyContainer();
            Object.assign(container.state, { submittedFilters: [] });
            updateLoading(container, true);
            jest.advanceTimersByTime(1500);
            updateLoading(container, false);
            jest.advanceTimersByTime(0);

            expect(container.state.isUpdatingResults).toBe(false);
            expect(container['getClearAllFiltersAction']()?.props.disabled).toBe(true);
        });
    });

    it('clears all applied refiners and invalidates a queued filter update', () => {
        const container = createContainer(createUiFilter(true), [submittedFilter]);
        const otherUiFilter = {
            ...createUiFilter(true),
            filterName: 'Owner',
            values: [{ name: 'Adele', value: 'Adele', selected: true, selectedOnce: true, count: 0 }]
        } as IDataFilterInternal;
        const otherSubmittedFilter: IDataFilter = {
            filterName: 'Owner',
            values: [{ name: 'Adele', value: 'Adele' }]
        };
        container.state.currentUiFilters.push(otherUiFilter);
        container.state.submittedFilters.push(otherSubmittedFilter);

        const onUpdateFilters = jest.fn();
        (container as any).props = {
            properties: { showClearAllFilters: true },
            availableFilters: [],
            filtersConfiguration: [configuration],
            onUpdateFilters
        };
        (container as any)._filterUpdateVersion = 4;
        (container as any)._latestDeferredSubmittedFilters = [submittedFilter];
        (container as any)._deferredSubmittedUpdateTimer = setTimeout(() => undefined, 10000);

        jest.spyOn(container as any, 'beginResultsUpdate').mockImplementation((...args: unknown[]) => {
            const onReady = args[1] as (() => void) | undefined;
            onReady?.();
        });
        jest.spyOn(container as any, 'getFiltersToDisplay').mockResolvedValue(undefined);
        jest.spyOn(container as any, 'resetFiltersDeepLink').mockImplementation(() => undefined);

        container['clearAllFilters']();

        expect(container.state.submittedFilters).toEqual([]);
        expect(container.state.currentUiFilters.every(filter => filter.values.length === 0)).toBe(true);
        expect(onUpdateFilters).toHaveBeenCalledWith([]);
        expect(container['resetFiltersDeepLink']).toHaveBeenCalled();
        expect(container['getFiltersToDisplay']).toHaveBeenCalledWith([], container.state.currentUiFilters, [configuration]);
        expect((container as any)._filterUpdateVersion).toBe(5);
        expect((container as any)._latestDeferredSubmittedFilters).toBeNull();
        expect((container as any)._deferredSubmittedUpdateTimer).toBeNull();
    });
});

describe('SearchFiltersContainer static People domain restrictions', () => {
    const configuration: IStaticPeopleFilterConfiguration = {
        filterName: 'Owner',
        displayValue: 'Owner',
        selectedTemplate: 'StaticPeopleTemplate',
        allowedEmailDomains: 'contoso.com',
        isMulti: true,
        showCount: false,
        operator: 'or' as IDataFilterConfiguration['operator'],
        sortBy: 'ByName' as IDataFilterConfiguration['sortBy'],
        sortDirection: 'Ascending' as IDataFilterConfiguration['sortDirection'],
        sortIdx: 0,
        maxBuckets: 10,
        rangeDefinition: 0
    };

    function createContainer(uiFilters: IDataFilterInternal[] = [], submittedFilters: IDataFilter[] = []): SearchFiltersContainer {
        const container: SearchFiltersContainer = Object.create(SearchFiltersContainer.prototype);
        container.state = { currentUiFilters: uiFilters, submittedFilters };
        (container as any).props = {
            filtersConfiguration: [configuration],
            availableFilters: [],
            webPartTitleProps: { displayMode: 1 },
            onUpdateFilters: jest.fn()
        };
        (container as any).areFilterValuesEquivalent = (left: string, right: string) => left === right;
        jest.spyOn(container, 'setState').mockImplementation((state, callback) => {
            const nextState = typeof state === 'function' ? state(container.state, (container as any).props) : state;
            if (nextState) {
                Object.assign(container.state, nextState);
            }
            callback?.();
        });
        jest.spyOn(container as any, 'queueDeferredSubmittedFiltersUpdate').mockImplementation(() => undefined);
        jest.spyOn(container as any, 'endResultsUpdate').mockImplementation(() => undefined);
        jest.spyOn(container as any, 'resolveFilterDisplayName').mockImplementation((...args: unknown[]) => String(args[0] || args[1]));
        return container;
    }

    function peopleUiFilter(values: Array<{ name: string; value: string; selected: boolean }>): IDataFilterInternal & { allowedEmailDomains: string; domainSelectionRemoved?: boolean } {
        return {
            filterName: 'Owner',
            displayName: 'Owner',
            selectedTemplate: 'StaticPeopleTemplate',
            values: values.map(value => ({ ...value, selectedOnce: true })),
            isMulti: true,
            expandByDefault: false,
            showCount: false,
            sortIdx: 0,
            allowedEmailDomains: 'contoso.com'
        };
    }

    it('passes the setting to the template for displayed and newly created filters', () => {
        const container = createContainer();
        const available = { filterName: 'Owner', values: [] };
        const display = container['buildFilterResultInternal'](
            available,
            configuration,
            [],
            [],
            -1,
            available,
            { selectedOnce: false, hasSelectedValues: false, canApply: false, canClear: false }
        );
        const created = container['createNewUiFilter']({
            filterName: 'Owner',
            instanceId: 'test-instance',
            filterValues: [{ name: 'Alice', value: 'alice@contoso.com', selected: true }]
        }, configuration);

        expect(display.allowedEmailDomains).toBe('contoso.com');
        expect(created.allowedEmailDomains).toBe('contoso.com');
    });

    it('strips the allowlist and warning from submitted filters while preserving display-name queries', () => {
        const filter = peopleUiFilter([{ name: 'Alice', value: 'alice@contoso.com', selected: true }]);
        filter.domainSelectionRemoved = true;
        const container = createContainer([filter]);
        const submitted = container['getSelectedFiltersFromUIFilters']([filter]);

        expect(submitted).toHaveLength(1);
        expect(submitted[0].values[0]).toEqual({ name: 'Alice', value: 'Alice', operator: 'eq' });
        expect(submitted[0]).not.toHaveProperty('allowedEmailDomains');
        expect(submitted[0]).not.toHaveProperty('domainSelectionRemoved');
    });

    it('restores the configured allowlist on a deep-linked filter', () => {
        const container = createContainer();
        const filters: IDataFilter[] = [{ filterName: 'Owner', values: [{ name: 'Alex Smith', value: 'Alex Smith' }] }];
        (DataFilterHelper.getConfigurationForFilter as jest.Mock).mockReturnValue(configuration);
        jest.spyOn(container as any, 'getFiltersDeepLinkQueryString').mockReturnValue(encodeURIComponent(JSON.stringify(filters)));
        jest.spyOn(container as any, 'sanitizeTaxonomyRefinementValue').mockImplementation((...args: unknown[]) => String(args[0]));
        jest.spyOn(container as any, 'getFiltersToDisplay').mockResolvedValue(undefined);

        container['getFiltersDeepLink']();

        expect(container.state.currentUiFilters[0]).toMatchObject({
            allowedEmailDomains: 'contoso.com',
            values: [{ name: 'Alex Smith', value: 'Alex Smith', selected: true }]
        });
        expect(container.state.submittedFilters).toMatchObject(filters);
        expect(container.state.submittedFilters[0]).not.toHaveProperty('allowedEmailDomains');
    });

    it('removes only disallowed submitted values without applying pending changes', () => {
        const owner = peopleUiFilter([
            { name: 'Alice', value: 'alice@contoso.com', selected: true },
            { name: 'Bob', value: 'bob@fabrikam.com', selected: true },
            { name: 'Charlie', value: 'charlie@contoso.com', selected: true }
        ]);
        const other = {
            filterName: 'Category',
            selectedTemplate: 'Checkbox',
            values: [{ name: 'Pending', value: 'Pending', selected: true }],
            isMulti: true,
            sortIdx: 1
        } as IDataFilterInternal;
        const submitted = [
            { filterName: 'Owner', values: [{ name: 'Alice', value: 'Alice' }, { name: 'Bob', value: 'Bob' }] },
            { filterName: 'Category', values: [{ name: 'Applied', value: 'Applied' }] }
        ];
        const container = createContainer([owner, other], submitted);
        const event: IStaticPeopleFilterEventInfo = {
            filterName: 'Owner',
            instanceId: 'test-instance',
            reconcileAllowedEmailDomains: true,
            filterValues: [{ name: 'Bob', value: 'bob@fabrikam.com', selected: false }]
        };

        container['processFilterValuesUpdated'](event, configuration);

        expect(container.state.currentUiFilters[0].values.map(value => value.selected)).toEqual([true, true, false]);
        expect(container.state.currentUiFilters[0].canApply).toBe(true);
        expect(container.state.currentUiFilters[1].values[0].value).toBe('Pending');
        expect(container.state.submittedFilters).toEqual([
            { filterName: 'Owner', values: [{ name: 'Alice', value: 'Alice' }] },
            { filterName: 'Category', values: [{ name: 'Applied', value: 'Applied' }] }
        ]);
        expect(container['queueDeferredSubmittedFiltersUpdate']).toHaveBeenCalledWith(container.state.submittedFilters, 'Owner');
    });

    it('preserves an ambiguous submitted display name shared with a retained person', () => {
        const owner = peopleUiFilter([
            { name: 'Alex Smith', value: 'alex@contoso.com', selected: true },
            { name: 'Alex Smith', value: 'alex@fabrikam.com', selected: true }
        ]);
        const submitted = [{ filterName: 'Owner', values: [{ name: 'Alex Smith', value: 'Alex Smith' }] }];
        const container = createContainer([owner], submitted);

        container['reconcilePeopleDomainSelections']({
            filterName: 'Owner',
            instanceId: 'test-instance',
            filterValues: [{ name: 'Alex Smith', value: 'alex@fabrikam.com', selected: false }]
        }, configuration);

        expect(container.state.submittedFilters).toEqual(submitted);
        expect(container['queueDeferredSubmittedFiltersUpdate']).not.toHaveBeenCalled();
        expect(container['endResultsUpdate']).toHaveBeenCalled();
    });

    it('ignores a stale reconciliation if the domain has since been allowed', () => {
        const owner = peopleUiFilter([{ name: 'Bob', value: 'bob@fabrikam.com', selected: true }]);
        const container = createContainer([owner]);
        container['reconcilePeopleDomainSelections']({
            filterName: 'Owner',
            instanceId: 'test-instance',
            filterValues: [{ name: 'Bob', value: 'bob@fabrikam.com', selected: false }]
        }, { ...configuration, allowedEmailDomains: 'contoso.com; fabrikam.com' } as IStaticPeopleFilterConfiguration);

        expect(container.state.currentUiFilters[0].values[0].selected).toBe(true);
        expect(container['queueDeferredSubmittedFiltersUpdate']).not.toHaveBeenCalled();
    });

    it('clears the domain warning along with selections', () => {
        const owner = peopleUiFilter([{ name: 'Alice', value: 'alice@contoso.com', selected: true }]);
        owner.domainSelectionRemoved = true;
        const container = createContainer([owner]);
        const cleared = container['resetSelectedFilterValues']([owner]);

        expect(cleared[0].values).toEqual([]);
        expect(cleared[0]).toHaveProperty('domainSelectionRemoved', false);
    });
});
