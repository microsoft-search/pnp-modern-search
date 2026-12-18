import * as React from 'react';
import { IDataSourceData, BaseDataSource, ITokenService, ITemplateSlot, IDataFilter, IDataFilterResult, IDataFilterResultValue, BuiltinTemplateSlots, FilterBehavior, FilterSortType, FilterSortDirection, FilterType } from "@pnp/modern-search-extensibility";
import {
    IPropertyPaneGroup,
    IPropertyPaneDropdownOption,
    PropertyPaneDropdownOptionType,
    PropertyPaneToggle,
    PropertyPaneDropdown,
    PropertyPaneLabel,
    PropertyPaneSlider
} from "@microsoft/sp-property-pane";
import * as commonStrings from 'CommonStrings';
import { ServiceScope, Guid, Text, Log } from '@microsoft/sp-core-library';
import { sortBy, isEmpty, uniq, cloneDeep } from "@microsoft/sp-lodash-subset";
import { PagingBehavior } from "@pnp/modern-search-extensibility";
import { DataSourceHelper } from '../helpers/DataSourceHelper';
import { DebugHelper } from '../helpers/DebugHelper';
import { IDataContext } from "@pnp/modern-search-extensibility";
import { SortFieldDirection } from "@pnp/modern-search-extensibility";
import { ISharePointSearchService } from "../services/searchService/ISharePointSearchService";
import { SharePointSearchService } from "../services/searchService/SharePointSearchService";
import LocalizationHelper from "../helpers/LocalizationHelper";
import { PageContext } from "@microsoft/sp-page-context";
import { TokenService } from "../services/tokenService/TokenService";
import { ITaxonomyService } from "../services/taxonomyService/ITaxonomyService";
import { TaxonomyService } from "../services/taxonomyService/TaxonomyService";
import { ISharePointSearchResult } from "../models/search/ISharePointSearchResults";
import { ILocalizableSearchResult, ILocalizableSearchResultProperty } from "../models/search/ILocalizableSearchResult";
import { PropertyPaneAsyncCombo } from "../controls/PropertyPaneAsyncCombo/PropertyPaneAsyncCombo";
import { Dropdown, IComboBoxOption, IDropdownProps, ITextFieldProps, TextField } from '@fluentui/react';
import { ISharePointSearchQuery, SortDirection, ISort } from "../models/search/ISharePointSearchQuery";
import { AsyncCombo } from '../controls/PropertyPaneAsyncCombo/components/AsyncCombo';
import { IAsyncComboProps } from '../controls/PropertyPaneAsyncCombo/components/IAsyncComboProps';
import { renderCheckOption } from '../controls/PropertyPaneAsyncCombo/components/CheckOption';
import { DateHelper } from '../helpers/DateHelper';
import { PropertyPaneNonReactiveTextField } from '../controls/PropertyPaneNonReactiveTextField/PropertyPaneNonReactiveTextField';
import { ITerm } from '../services/taxonomyService/ITaxonomyItems';
import { DataFilterHelper } from '../helpers/DataFilterHelper';
import { ISortFieldConfiguration, } from '../models/search/ISortFieldConfiguration';
import { EnumHelper } from '../helpers/EnumHelper';
import { BuiltinDataSourceProviderKeys, DEFAULT_SHAREPOINT_SEARCH_MAX_BUCKETS, DEFAULT_TYPE_REFINER_MAX_BUCKETS } from './AvailableDataSources';
import { StringHelper } from '../helpers/StringHelper';
import { AutoCalculatedDataSourceFields, SortableFields } from '../common/Constants';
import { ObjectHelper } from '../helpers/ObjectHelper';
import { BuiltinFilterTemplates } from '../layouts/AvailableTemplates';
import commonStyles from '../styles/Common.module.scss';
import { PnPClientStorage } from "@pnp/common/storage";

const TAXONOMY_REFINER_REGEX = /((L0|GP0)\|#.?([0-9a-fA-F]{8}\-[0-9a-fA-F]{4}\-[0-9a-fA-F]{4}\-[0-9a-fA-F]{4}\-[0-9a-fA-F]{12}))\|?/;
const HIDDEN_TAXONOMY_REFINER_VALUE_REGEX = /^(GT0|GP0|GTSet|GPP)\|#/i;
const HIDDEN_TERM_SET_REFINER_VALUE_REGEX = /^(GTSet|GPP)\|#/i;
const EDIT_MODE_REFINER_LIMIT = 100;

/**
 * Number of hits per index partition used to compute Type refiners. Lower than the 1 000 000 used by
 * ordinary refiners because the Type filter asks for multiple refiners. Count accuracy depends on the
 * query and index; the latency and accuracy tradeoff has not been benchmarked.
 */
const TYPE_REFINER_DEEP_HITS = 500;

/**
 * Splits a refinement string on commas outside parentheses, so
 * 'field(filter=50/0/*,deephits=500),other' becomes two entries.
 */
const splitRefinementSpecs = (refiners: string): string[] => {
    const parts: string[] = [];
    let depth = 0;
    let current = '';

    for (const character of refiners) {
        if (character === '(') {
            depth++;
        } else if (character === ')' && depth > 0) {
            depth--;
        }

        if (character === ',' && depth === 0) {
            parts.push(current);
            current = '';
        } else {
            current += character;
        }
    }

    parts.push(current);
    return parts;
};

export enum BuiltinSourceIds {
    Documents = 'e7ec8cee-ded8-43c9-beb5-436b54b31e84',
    ItemsMatchingContentType = '5dc9f503-801e-4ced-8a2c-5d1237132419',
    ItemsMatchingTag = 'e1327b9c-2b8c-4b23-99c9-3730cb29c3f7',
    ItemsRelatedToCurrentUser = '48fec42e-4a92-48ce-8363-c2703a40e67d',
    ItemsWithSameKeywordAsThisItem = '5c069288-1d17-454a-8ac6-9c642a065f48',
    LocalPeopleResults = 'b09a7990-05ea-4af9-81ef-edfab16c4e31',
    LocalReportsAndDataResults = '203fba36-2763-4060-9931-911ac8c0583b',
    LocalSharePointResults = '8413cd39-2156-4e00-b54d-11efd9abdb89',
    LocalVideoResults = '78b793ce-7956-4669-aa3b-451fc5defebf',
    Pages = '5e34578e-4d08-4edc-8bf3-002acf3cdbcc',
    Pictures = '38403c8c-3975-41a8-826e-717f2d41568a',
    Popular = '97c71db1-58ce-4891-8b64-585bc2326c12',
    RecentlyChangedItems = 'ba63bbae-fa9c-42c0-b027-9a878f16557c',
    RecommendedItems = 'ec675252-14fa-4fbe-84dd-8d098ed74181',
    Wiki = '9479bf85-e257-4318-b5a8-81a180f5faa1',
}

/**
 * SharePoint search data source property pane properties
 */
export interface ISharePointSearchDataSourceProperties {

    /**
     * The search query template
     */
    queryTemplate: string;

    /**
     * SharePoint result source GUID
     */
    resultSourceId: string;

    /**
     * Flag indicating if the query rules should enabled/disabled
     */
    enableQueryRules: boolean;

    /**
     * The KQL or FQL refinement filters to apply to the query
     */
    refinementFilters: string;

    /**
     * Flag indicating if the query should be localized
     */
    enableLocalization: boolean;

    /**
     * The search query language to use (locale ID)
     */
    searchQueryLanguage: number;

    /**
     * The search managed properties to retrieve
     */
    selectedProperties: string[];

    /**
     * The search managed properties in hit highligted,splited with ","
     */
    hitHighlightedProperties: string;

    /**
     * The sort fields configuration
     */
    sortList: ISortFieldConfiguration[];

    /**
     * Flag indicating if the audience targeting should be enabled
     */
    enableAudienceTargeting: boolean;

    /**
     * A Boolean value that specifies whether duplicate items are removed from the results. 
     * "true" to remove the duplicate items; otherwise, false. The default value is true.
     */
    trimDuplicates: boolean;

    /**
     * The CollapseSpecification property takes a Spec parameter that can contain multiple fields separated either by a comma or a space, 
     * which evaluated together specify a set of criteria used for collapsing. 
     * More information: https://learn.microsoft.com/en-us/sharepoint/dev/general-development/customizing-search-results-in-sharepoint#collapse-similar-search-results-using-the-collapsespecification-property
     */
    collapseSpecification: string;

    /**
     * Number of minutes before the cache is refreshed. No cache is used if set to 0. 
     */
    cacheTimeout: number;
}

export class SharePointSearchDataSource extends BaseDataSource<ISharePointSearchDataSourceProperties> {

    private _typeRefinementMapping: typeof import('../helpers/TypeRefinementMapping');
    private _availableLanguages: IPropertyPaneDropdownOption[] = [];
    private _availableManagedProperties: IComboBoxOption[] = [];
    private _sortableFields: IComboBoxOption[] = SortableFields.map(field => {
        return {
            key: field,
            text: field,
        } as IComboBoxOption;
    });

    private _resultSourcesOptions: IComboBoxOption[] = [];
    private _sharePointSearchService: ISharePointSearchService;
    private _pageContext: PageContext;
    private _tokenService: ITokenService;
    private _taxonomyService: ITaxonomyService;
    private _currentLocaleId: number;
    private storage: PnPClientStorage = new PnPClientStorage();

    private _propertyFieldCollectionData: any = null;
    private _customCollectionFieldType: any = null;
    private _propertyPaneWebPartInformation: any = null;

    /**
     * The data source items count
     */
    private _itemsCount: number;

    /*
    * A date helper instance
    */
    private dateHelper: DateHelper;

    /**
    * The dayjs library reference
    */
    private dayjs: any;
    props: any;

    public constructor(serviceScope: ServiceScope) {
        super(serviceScope);

        serviceScope.whenFinished(() => {
            this._sharePointSearchService = serviceScope.consume<ISharePointSearchService>(SharePointSearchService.ServiceKey);
            this._pageContext = serviceScope.consume<PageContext>(PageContext.serviceKey);
            this._tokenService = serviceScope.consume<ITokenService>(TokenService.ServiceKey);
            this._taxonomyService = serviceScope.consume<ITaxonomyService>(TaxonomyService.ServiceKey);
        });
    }

    public async onInit(): Promise<void> {

        this.initProperties();

        this.dateHelper = this.serviceScope.consume(DateHelper.ServiceKey);
        this.dayjs = await this.dateHelper.moment();

        if (this.editMode) {
            await this.loadPropertyPaneResources();
        }

        let culture = LocalizationHelper.getTranslatedCultureFromUrl();
        if (culture) {
            this._currentLocaleId = LocalizationHelper.getLocaleId(culture);
        }

        if (!culture || this._currentLocaleId === 0) {
            this._currentLocaleId = LocalizationHelper.getLocaleId(this._pageContext.cultureInfo.currentUICultureName);
        }

        // Initialize the list of available languages
        if (this._availableLanguages.length == 0) {
            const languages = await this._sharePointSearchService.getAvailableQueryLanguages();

            this._availableLanguages = languages.map(language => {
                return {
                    key: language.Lcid,
                    text: `${language.DisplayName} (${language.Lcid})`
                };
            });
        }
    }

    public async loadPropertyPaneResources(): Promise<void> {

        if (!this._propertyPaneWebPartInformation) {
            // Use the same chunk name as the main Web Part to avoid recreating/loading a new one
            const { PropertyFieldCollectionData, CustomCollectionFieldType } = await import(
                /* webpackChunkName: 'pnp-modern-search-property-pane' */
                '@pnp/spfx-property-controls/lib/PropertyFieldCollectionData'
            );

            const { PropertyPaneWebPartInformation } = await import(
                /* webpackChunkName: 'pnp-modern-search-property-pane' */
                '@pnp/spfx-property-controls/lib/PropertyPaneWebPartInformation'
            );

            this._propertyFieldCollectionData = PropertyFieldCollectionData;
            this._customCollectionFieldType = CustomCollectionFieldType;
            this._propertyPaneWebPartInformation = PropertyPaneWebPartInformation;
        }
    }

    public async getData(dataContext: IDataContext): Promise<IDataSourceData> {

        const searchQuery = await this.buildSharePointSearchQuery(dataContext);
        let results;
        if (!this.properties.cacheTimeout) {
            results = await this._sharePointSearchService.search(searchQuery);
        }
        else {
            // Check if the cache is still valid
            const cacheKey = `pnpSearchResults_${this.getHashCode(searchQuery)}`;
            const expiration = new Date(new Date().getTime() + this.properties.cacheTimeout * 60 * 1000);
            results = await this.storage.local.getOrPut(cacheKey, async () => {
                return await this._sharePointSearchService.search(searchQuery);
            }, expiration);
        }

        let data: IDataSourceData & { totalItemCount: number } = {
            items: results.relevantResults,
            filters: results.refinementResults,
            queryModification: results.queryModification,
            secondaryResults: results.secondaryResults,
            spellingSuggestion: results.spellingSuggestion,
            promotedResults: results.promotedResults,
            totalItemCount: results.totalRows
        };

        if (!this.properties.enableLocalization) {
            const rawFilters = data.filters || [];
            data.filters = this.removeHiddenTaxonomyRefinerValues(rawFilters);
            this.logRefinerCounts(dataContext, data.filters, searchQuery.Refiners);
            data.filters = await this._getMergedTaxonomyFilters(rawFilters, data.filters);
        } else {
            this.logRefinerCounts(dataContext, data.filters || [], searchQuery.Refiners);
        }

        // Translates taxonomy refiners and result values by using terms ID if applicable
        if (this.properties.enableLocalization) {
            const localizedFilters = await this._getLocalizedFilters(data.filters, this._currentLocaleId);
            data.filters = localizedFilters;

            const localizedResults = await this._getLocalizedMetadata(data.items, this._currentLocaleId);
            data.items = localizedResults;
        }

        this._itemsCount = results.totalRows;
        DebugHelper.debugLog('[PnP Modern Search][SharePoint Search] Search completed.', {
            pageNumber: dataContext.pageNumber,
            pageSize: searchQuery.RowLimit,
            returnedItems: data.items?.length ?? 0,
            totalResults: results.totalRows
        });

        return data;
    }

    private removeHiddenTaxonomyRefinerValues(filters: IDataFilterResult[]): IDataFilterResult[] {
        return (filters || []).map((filter) => ({
            ...filter,
            values: (filter.values || []).filter((value) => !this.isHiddenTaxonomyRefinerValueName(value?.name))
        }));
    }

    /**
     * When localization is disabled, the same term can be indexed with a different label per site language
     * (e.g. 'L0|#0<id>|Finance' and 'L0|#0<id>|Økonomi'). Merge those variants by term ID and display the
     * term store default language label (regardless of the page language) so each term is shown once.
     * @param rawFilters the refiners as returned by SharePoint search (including hidden GP0/GTSet values)
     * @param fallbackFilters the refiners to return if the taxonomy lookup fails
     */
    private async _getMergedTaxonomyFilters(rawFilters: IDataFilterResult[], fallbackFilters: IDataFilterResult[]): Promise<IDataFilterResult[]> {
        const hasTaxonomyValues = rawFilters.some(filter => (filter.values || []).some(value => TAXONOMY_REFINER_REGEX.test(`${value?.name ?? ''}`)));
        if (!hasTaxonomyValues) {
            return fallbackFilters;
        }

        try {
            // Keep the metadata computed on the fallback filters (e.g. max buckets info) but use the raw values
            const filtersToMerge = rawFilters.map((rawFilter, idx) => ({ ...fallbackFilters[idx], values: rawFilter.values }));
            const mergedFilters = await this._getLocalizedFilters(filtersToMerge, undefined, true);
            return this.removeHiddenTaxonomyRefinerValues(mergedFilters);
        } catch (error) {
            Log.warn('SharePointSearchDataSource', `Unable to resolve taxonomy default labels for refiners: ${error}`);
            return fallbackFilters;
        }
    }

    private isHiddenTaxonomyRefinerValueName(valueName: string): boolean {
        const candidate = `${valueName ?? ''}`.trim();
        return HIDDEN_TAXONOMY_REFINER_VALUE_REGEX.test(candidate);
    }

    /**
     * Collects the values selected for a 'Type' filter row. Selections injected from a connected
     * item (e.g. `FileType=pdf`) share the row name but are not Type categories, so they are
     * excluded; they remain in the query as ordinary refinements.
     */
    private getSelectedTypeValues(selectedFilters: IDataFilter[], filterName: string): string[] {
        return (selectedFilters || [])
            .filter(selected => selected.filterName === filterName && !(selected as typeof selected & { isConnectedItemSelection?: boolean }).isConnectedItemSelection)
            .reduce((values: string[], selected) => values.concat((selected.values || []).map(value => value.value)), []);
    }

    private logRefinerCounts(dataContext: IDataContext, filters: IDataFilterResult[], refiners?: string): void {
        const configuredFilters = dataContext.filters?.filtersConfiguration || [];
        const typeFields = new Set<string>();
        const typeRequestedLimits = new Map<string, number>();
        configuredFilters.filter(config => config.selectedTemplate === BuiltinFilterTemplates.Type).forEach(config => {
            const selectedKeys = this.getSelectedTypeValues(dataContext.filters?.selectedFilters, config.filterName);
            splitRefinementSpecs(this._typeRefinementMapping.buildTypeRefiners(1, TYPE_REFINER_DEEP_HITS, selectedKeys))
                .forEach(spec => {
                    const field = spec.split('(')[0].toLowerCase();
                    typeFields.add(field);
                    typeRequestedLimits.set(field, Math.max(typeRequestedLimits.get(field) || 0, config.maxBuckets || DEFAULT_TYPE_REFINER_MAX_BUCKETS));
                });
        });
        const requestLimits = new Map<string, number>();
        splitRefinementSpecs(refiners || '').forEach(spec => {
            const limit = /filter=(\d+)\/0\/\*/i.exec(spec);
            if (limit) requestLimits.set(spec.split('(')[0].toLowerCase(), Number(limit[1]));
        });

        filters.forEach((filter) => {
            const filterConfiguration = configuredFilters.find(config => config.selectedTemplate !== BuiltinFilterTemplates.Type
                && config.filterName.toLowerCase() === filter.filterName.toLowerCase());
            let configuredLimit = this.getEffectiveRefinerLimit(filterConfiguration?.maxBuckets ?? DEFAULT_SHAREPOINT_SEARCH_MAX_BUCKETS);
            const returnedCount = filter.values?.length ?? 0;
            const filterWithLimitInfo = filter as IDataFilterResult & { isMaxBucketsExceeded?: boolean; configuredMaxBuckets?: number; returnedValueCount?: number; isEditModeCapApplied?: boolean; typeRefinerLimitInfo?: { isMaxBucketsExceeded: boolean; configuredMaxBuckets: number; returnedValueCount: number; isEditModeCapApplied: boolean } };

            const field = filter.filterName.toLowerCase();
            const typeLimit = typeFields.has(field) ? requestLimits.get(field) : undefined;
            if (typeLimit !== undefined) {
                const typeInfo = {
                    isMaxBucketsExceeded: returnedCount >= typeLimit,
                    configuredMaxBuckets: typeLimit,
                    returnedValueCount: returnedCount,
                    isEditModeCapApplied: this.editMode && Math.max(typeRequestedLimits.get(field) || 0, filterConfiguration?.maxBuckets || 0) > typeLimit
                };
                filterWithLimitInfo.typeRefinerLimitInfo = typeInfo;
                if (!filterConfiguration) {
                    configuredLimit = typeLimit;
                }
            } else if (typeFields.has(field) && !filterConfiguration) {
                // Fixed numeric intervals do not have a filter bucket limit.
                console.info(`[PnP Modern Search][SharePoint Search] Refiner '${filter.filterName}' returned ${returnedCount} item(s) using fixed numeric intervals.`);
                return;
            }

            filterWithLimitInfo.isMaxBucketsExceeded = returnedCount >= configuredLimit;
            filterWithLimitInfo.configuredMaxBuckets = configuredLimit;
            filterWithLimitInfo.returnedValueCount = returnedCount;
            filterWithLimitInfo.isEditModeCapApplied = !filterConfiguration && filterWithLimitInfo.typeRefinerLimitInfo
                ? filterWithLimitInfo.typeRefinerLimitInfo.isEditModeCapApplied
                : this.editMode && (!filterConfiguration?.maxBuckets || filterConfiguration.maxBuckets > EDIT_MODE_REFINER_LIMIT);

            if (returnedCount >= configuredLimit) {
                console.warn(
                    `%c[PnP Modern Search][SharePoint Search] Refiner '${filter.filterName}' returned ${returnedCount} item(s), matching or exceeding the configured limit of ${configuredLimit}. Additional values may have been truncated by the API.`,
                    'color:#8a1c00;background:#fff4ce;font-weight:bold;padding:2px 4px;'
                );
                return;
            }

            console.info(`[PnP Modern Search][SharePoint Search] Refiner '${filter.filterName}' returned ${returnedCount} item(s) from the API (limit ${configuredLimit}).`);
        });
    }

    private getEffectiveRefinerLimit(configuredLimit: number = EDIT_MODE_REFINER_LIMIT): number {
        return this.editMode ? Math.min(configuredLimit, EDIT_MODE_REFINER_LIMIT) : configuredLimit;
    }

    private mergeTypeRefiners(specs: string[], configurations: IDataContext['filters']['filtersConfiguration']): string {
        if (!configurations.some(config => config.selectedTemplate === BuiltinFilterTemplates.Type)) {
            return specs.join(',');
        }

        const merged = new Map<string, { type?: string; ordinary?: string }>();
        specs.forEach((spec, index) => {
            const isType = configurations[index].selectedTemplate === BuiltinFilterTemplates.Type;
            splitRefinementSpecs(spec).forEach(part => {
                const field = part.split('(')[0].toLowerCase();
                const entry = merged.get(field) || {};
                if (isType) {
                    const previousLimit = Number(/filter=(\d+)\/0\/\*/i.exec(entry.type || '')?.[1] || 0);
                    const nextLimit = Number(/filter=(\d+)\/0\/\*/i.exec(part)?.[1] || 0);
                    if (!entry.type || nextLimit > previousLimit) entry.type = part;
                } else {
                    entry.ordinary = entry.ordinary || part;
                }
                merged.set(field, entry);
            });
        });

        return Array.from(merged.entries()).map(([field, entry]) => {
            if (!entry.type || !entry.ordinary) return entry.type || entry.ordinary;
            if (/discretize=/i.test(entry.type)) {
                throw new Error(commonStrings.DataSources.SharePointSearch.ConflictingTypeRefinerError);
            }

            const limit = Number(/filter=(\d+)\/0\/\*/i.exec(entry.type)?.[1] || 0);
            const existing = /filter=(\d+)\/0\/\*/i.exec(entry.ordinary);
            if (existing) {
                return entry.ordinary.replace(existing[0], `filter=${Math.max(limit, Number(existing[1]))}/0/*`);
            }
            return entry.ordinary.replace('(', `(filter=${Math.max(limit, this.getEffectiveRefinerLimit(DEFAULT_SHAREPOINT_SEARCH_MAX_BUCKETS))}/0/*,`);
        }).join(',');
    }

    private getKqlFilters(filters: IDataContext['filters']): IDataContext['filters']['selectedFilters'] {
        const selected = filters.selectedFilters || [];
        const kqlFilters = selected.filter(filter => (filter.values || []).some(value => Boolean(value.kql)));
        const activeFilters = selected.filter(filter => (filter.values || []).length > 0);
        const hasMixedOrRow = kqlFilters.some(filter => filter.operator === 'or' && filter.values.some(value => !value.kql));
        const hasOrdinaryValues = activeFilters.some(filter => filter.values.some(value => !value.kql));
        if (hasMixedOrRow || (kqlFilters.length > 0 && (filters.filterOperator ?? 'or') === 'or' && activeFilters.length > 1 && hasOrdinaryValues)) {
            throw new Error(commonStrings.DataSources.SharePointSearch.MixedKqlRefinementsError);
        }
        return kqlFilters.map(filter => ({ ...filter, values: filter.values.filter(value => Boolean(value.kql)) }));
    }

    private separateConnectedItemFilters(filters: IDataContext['filters']): {
        filters: IDataContext['filters'];
        itemFilters: IDataContext['filters']['selectedFilters'];
    } {
        const selected = filters.selectedFilters || [];
        const separate = (filters.filterOperator ?? 'or') === 'or'
            && selected.some(filter => (filter.values || []).some(value => Boolean(value.kql)));
        const itemFilters = separate
            ? selected.filter(filter => (filter as typeof filter & { isConnectedItemSelection?: boolean }).isConnectedItemSelection)
            : [];
        return {
            filters: { ...filters, selectedFilters: selected.filter(filter => !itemFilters.includes(filter)) },
            itemFilters
        };
    }

    public getPropertyPaneGroupsConfiguration(): IPropertyPaneGroup[] {

        let sortCheck: Promise<IComboBoxOption[]> | undefined;
        const loadCheckedSortOptions = (): Promise<IComboBoxOption[]> => {
            if (!sortCheck) {
                sortCheck = this.getCheckedSortFields();
            }
            return sortCheck;
        };

        return [
            {
                groupName: commonStrings.DataSources.SharePointSearch.SourceName,
                groupFields: [
                    PropertyPaneLabel('', {
                        text: commonStrings.DataSources.SharePointSearch.QueryTextFieldLabel
                    }),
                    this._propertyPaneWebPartInformation({
                        description: `<em>${commonStrings.DataSources.SharePointSearch.QueryTextFieldInfoMessage}</em>`,
                        key: 'queryText'
                    }),
                    new PropertyPaneNonReactiveTextField('dataSourceProperties.queryTemplate', {
                        componentKey: `${BuiltinDataSourceProviderKeys.SharePointSearch}-queryTemplate`,
                        defaultValue: this.properties.queryTemplate,
                        label: commonStrings.DataSources.SharePointSearch.QueryTemplateFieldLabel,
                        placeholderText: commonStrings.DataSources.SharePointSearch.QueryTemplatePlaceHolderText,
                        multiline: true,
                        description: commonStrings.DataSources.SharePointSearch.QueryTemplateFieldDescription,
                        applyBtnText: commonStrings.DataSources.SharePointSearch.ApplyQueryTemplateBtnText,
                        allowEmptyValue: false,
                        rows: 8
                    }),
                    new PropertyPaneAsyncCombo('dataSourceProperties.resultSourceId', {
                        availableOptions: this._resultSourcesOptions,
                        allowMultiSelect: false,
                        allowFreeform: true,
                        description: commonStrings.DataSources.SharePointSearch.ResultSourceIdDescription,
                        label: commonStrings.DataSources.SharePointSearch.ResultSourceIdLabel,
                        onLoadOptions: this.getBuiltinSourceIdOptions.bind(this),
                        searchAsYouType: false,
                        defaultSelectedKey: this.properties.resultSourceId,
                        textDisplayValue: EnumHelper.getEnumKeyByEnumValue(BuiltinSourceIds, this.properties.resultSourceId) !== null ? EnumHelper.getEnumKeyByEnumValue(BuiltinSourceIds, this.properties.resultSourceId) : this.properties.resultSourceId,
                        onGetErrorMessage: this.validateSourceId.bind(this),
                        onPropertyChange: this.onCustomPropertyUpdate.bind(this),
                        onUpdateOptions: ((options: IComboBoxOption[]) => {
                            this._resultSourcesOptions = options;
                        }).bind(this)
                    }),
                    new PropertyPaneAsyncCombo('dataSourceProperties.selectedProperties', {
                        availableOptions: this._availableManagedProperties,
                        allowMultiSelect: true,
                        allowFreeform: true,
                        description: commonStrings.DataSources.SharePointSearch.SelectedPropertiesFieldDescription,
                        label: commonStrings.DataSources.SharePointSearch.SelectedPropertiesFieldLabel,
                        placeholder: commonStrings.DataSources.SharePointSearch.SelectedPropertiesPlaceholderLabel,
                        onLoadOptions: this.getAvailableProperties.bind(this),
                        searchAsYouType: false,
                        clearTextOnFocus: true,
                        defaultSelectedKeys: this.properties.selectedProperties,
                        onPropertyChange: this.onCustomPropertyUpdate.bind(this),
                        onUpdateOptions: ((options: IComboBoxOption[]) => {
                            this._availableManagedProperties = DataSourceHelper.parseAndCleanOptions(options);
                        }).bind(this)
                    }),
                    this._propertyFieldCollectionData('dataSourceProperties.sortList', {
                        manageBtnLabel: commonStrings.DataSources.SearchCommon.Sort.EditSortLabel,
                        key: 'sortList',
                        enableSorting: true,
                        panelHeader: commonStrings.DataSources.SearchCommon.Sort.EditSortLabel,
                        panelDescription: commonStrings.DataSources.SearchCommon.Sort.SortListDescription,
                        label: commonStrings.DataSources.SearchCommon.Sort.SortPropertyPaneFieldLabel,
                        value: this.properties.sortList,
                        tableClassName: commonStyles.slotTable,
                        fields: [
                            {
                                id: 'sortField',
                                title: commonStrings.DataSources.SearchCommon.Sort.SortFieldColumnLabel,
                                type: this._customCollectionFieldType.custom,
                                required: true,
                                onCustomRender: ((field, value, onUpdate, item, itemId, onError) => {

                                    const selectedField: string = item[field.id] || '';
                                    return React.createElement("div", { key: `${field.id}-${itemId}` },
                                        React.createElement(AsyncCombo, {
                                            defaultSelectedKey: selectedField,
                                            allowMultiSelect: false,
                                            allowFreeform: true,
                                            availableOptions: [],
                                            loadOptionsOnFirstOpen: true,
                                            addUnlistedSingleValueToOptions: false,
                                            stateKey: JSON.stringify([
                                                this.properties.selectedProperties,
                                                this.properties.sortList?.map(sort => sort.sortField)
                                            ]),
                                            onLoadOptions: () => loadCheckedSortOptions()
                                                .then(options => this.getSortOptionsForRow(options, selectedField)),
                                            onRenderOption: (option, defaultRender) => renderCheckOption(option, {
                                                verified: commonStrings.DataSources.SearchCommon.Sort.SortCheckVerified,
                                                failed: commonStrings.DataSources.SearchCommon.Sort.SortCheckFailed,
                                                notSortable: commonStrings.DataSources.SearchCommon.Sort.SortCheckNotSortable,
                                                unknown: commonStrings.DataSources.SearchCommon.Sort.SortCheckUnknown
                                            }, defaultRender),
                                            onUpdateOptions: ((options: IComboBoxOption[]) => {
                                                this._sortableFields = options;
                                            }).bind(this),
                                            clearTextOnFocus: true,
                                            onUpdate: (option: IComboBoxOption) => {
                                                onUpdate(field.id, option.key as string);
                                            },
                                            placeholder: commonStrings.DataSources.SearchCommon.Sort.SortFieldColumnPlaceholder,
                                            useComboBoxAsMenuWidth: false // Used when screen resolution is too small to display the complete value  
                                        } as IAsyncComboProps));
                                }).bind(this)
                            },
                            {
                                id: 'isDefaultSort',
                                title: commonStrings.DataSources.SearchCommon.Sort.SortFieldDefaultSortLabel,
                                type: this._customCollectionFieldType.boolean
                            },
                            {
                                id: 'sortDirection',
                                title: commonStrings.DataSources.SearchCommon.Sort.SortDirectionColumnLabel,
                                type: this._customCollectionFieldType.custom,
                                onCustomRender: (field, value, onUpdate, item) => {
                                    return (
                                        React.createElement("div", null,
                                            React.createElement(Dropdown, {
                                                options: [
                                                    {
                                                        key: SortFieldDirection.Ascending,
                                                        text: commonStrings.DataSources.SearchCommon.Sort.SortDirectionAscendingLabel
                                                    },
                                                    {
                                                        key: SortFieldDirection.Descending,
                                                        text: commonStrings.DataSources.SearchCommon.Sort.SortDirectionDescendingLabel
                                                    }
                                                ],
                                                disabled: !item.isDefaultSort,
                                                defaultSelectedKey: item.sortDirection ? item.sortDirection : SortFieldDirection.Ascending,
                                                onChange: (ev, option) => onUpdate(field.id, option.key),
                                            } as IDropdownProps)
                                        )
                                    );
                                }
                            },
                            {
                                id: 'isUserSort',
                                title: commonStrings.DataSources.SearchCommon.Sort.SortFieldUserSortLabel,
                                type: this._customCollectionFieldType.boolean
                            },
                            {
                                id: 'sortFieldDisplayName',
                                title: commonStrings.DataSources.SearchCommon.Sort.SortFieldFriendlyNameLabel,
                                type: this._customCollectionFieldType.custom,
                                onCustomRender: (field, value, onUpdate, item) => {
                                    return (
                                        React.createElement("div", null,
                                            React.createElement(TextField, {
                                                defaultValue: value,
                                                disabled: !item.isUserSort,
                                                onChange: (ev, newValue) => {
                                                    onUpdate(field.id, newValue);
                                                }
                                            } as ITextFieldProps)
                                        )
                                    );
                                },
                            }
                        ]
                    }),
                    new PropertyPaneNonReactiveTextField('dataSourceProperties.refinementFilters', {
                        componentKey: `${BuiltinDataSourceProviderKeys.SharePointSearch}-refinementFilters`,
                        defaultValue: this.properties.refinementFilters,
                        label: commonStrings.DataSources.SharePointSearch.RefinementFilters,
                        placeholderText: `ex: FileType:equals("docx")`,
                        multiline: true,
                        allowEmptyValue: true,
                        description: commonStrings.DataSources.SharePointSearch.RefinementFiltersDescription,
                        applyBtnText: commonStrings.DataSources.SharePointSearch.ApplyQueryTemplateBtnText,
                        rows: 3
                    }),
                    PropertyPaneDropdown('dataSourceProperties.searchQueryLanguage', {
                        label: commonStrings.DataSources.SharePointSearch.QueryCultureLabel,
                        options: [{
                            type: PropertyPaneDropdownOptionType.Normal,
                            key: this._currentLocaleId,
                            text: commonStrings.DataSources.SharePointSearch.QueryCultureUseUiLanguageLabel
                        } as IPropertyPaneDropdownOption].concat(sortBy(this._availableLanguages, ['text'])),
                        selectedKey: this.properties.searchQueryLanguage ? this.properties.searchQueryLanguage : this._currentLocaleId
                    }),
                    PropertyPaneToggle('dataSourceProperties.enableQueryRules', {
                        label: commonStrings.DataSources.SharePointSearch.EnableQueryRulesLabel,
                        checked: this.properties.enableQueryRules,
                    }),
                    PropertyPaneToggle('dataSourceProperties.trimDuplicates', {
                        label: commonStrings.DataSources.SharePointSearch.TrimDuplicates
                    }),
                    new PropertyPaneNonReactiveTextField('dataSourceProperties.collapseSpecification', {
                        componentKey: `${BuiltinDataSourceProviderKeys.SharePointSearch}-collapseSpecification`,
                        defaultValue: this.properties.collapseSpecification,
                        label: commonStrings.DataSources.SharePointSearch.CollapseSpecificationLabel,
                        placeholderText: `ex: Author:1 ContentType:2`,
                        multiline: false,
                        allowEmptyValue: true,
                        applyBtnText: commonStrings.DataSources.SharePointSearch.ApplyQueryTemplateBtnText,
                        rows: 2
                    }),
                    PropertyPaneSlider('dataSourceProperties.cacheTimeout', {
                        label: commonStrings.DataSources.SharePointSearch.CacheTimeoutLabel,
                        min: 0,
                        max: 240,
                        step: 5,
                        value: this.properties.cacheTimeout ? this.properties.cacheTimeout : 0
                    }),
                    PropertyPaneToggle('dataSourceProperties.enableAudienceTargeting', {
                        label: commonStrings.DataSources.SharePointSearch.EnableAudienceTargetingTglLabel,
                        checked: this.properties.enableAudienceTargeting,
                    }),
                    PropertyPaneToggle('dataSourceProperties.enableLocalization', {
                        checked: this.properties.enableLocalization,
                        label: commonStrings.DataSources.SharePointSearch.EnableLocalizationLabel,
                        onText: commonStrings.DataSources.SharePointSearch.EnableLocalizationOnLabel,
                        offText: commonStrings.DataSources.SharePointSearch.EnableLocalizationOffLabel
                    }),
                    new PropertyPaneNonReactiveTextField('dataSourceProperties.hitHighlightedProperties', {
                        componentKey: `${BuiltinDataSourceProviderKeys.SharePointSearch}-hitHighlightedProperties`,
                        defaultValue: this.properties.hitHighlightedProperties,
                        label: commonStrings.DataSources.SharePointSearch.HitHighlightedPropertiesFieldLabel,
                        placeholderText: `ex: Department,UserName`,
                        multiline: false,
                        allowEmptyValue: true,
                        description: commonStrings.DataSources.SharePointSearch.HitHighlightedPropertiesFieldDescription,
                        applyBtnText: commonStrings.DataSources.SharePointSearch.ApplyQueryTemplateBtnText,
                        rows: 1
                    })
                ]
            }
        ];
    }

    public onCustomPropertyUpdate(propertyPath: string, newValue: any): void {

        if (propertyPath.localeCompare('dataSourceProperties.selectedProperties') === 0) {
            let options = DataSourceHelper.parseAndCleanOptions((cloneDeep(newValue) as IComboBoxOption[]));
            this.properties.selectedProperties = options.map(v => { return v.key as string; });
            this.context.propertyPane.refresh();
            this.render();
        }

        if (propertyPath.localeCompare('dataSourceProperties.resultSourceId') === 0) {
            this.properties.resultSourceId = (newValue as IComboBoxOption).key as string;
            this.context.propertyPane.refresh();
            this.render();
        }
    }

    public getPagingBehavior(): PagingBehavior {
        return PagingBehavior.Dynamic;
    }

    public getFilterBehavior(): FilterBehavior {
        return FilterBehavior.Dynamic;
    }

    public getItemCount(): number {
        return this._itemsCount;
    }

    public getTemplateSlots(): ITemplateSlot[] {
        return [
            {
                slotName: BuiltinTemplateSlots.Title,
                slotField: 'Title'
            },
            {
                slotName: BuiltinTemplateSlots.Path,
                slotField: 'DefaultEncodingURL'
            },
            {
                slotName: BuiltinTemplateSlots.Summary,
                slotField: 'HitHighlightedSummary'
            },
            {
                slotName: BuiltinTemplateSlots.FileType,
                slotField: 'FileType'
            },
            {
                slotName: BuiltinTemplateSlots.PreviewImageUrl,
                slotField: 'AutoPreviewImageUrl' // Field added automatically
            },
            {
                slotName: BuiltinTemplateSlots.PreviewUrl,
                slotField: 'AutoPreviewUrl' // Field added automatically
            },
            {
                slotName: BuiltinTemplateSlots.Author,
                slotField: 'AuthorOWSUSER'
            },
            {
                slotName: BuiltinTemplateSlots.Tags,
                slotField: 'owstaxidmetadataalltagsinfo'
            },
            {
                slotName: BuiltinTemplateSlots.Date,
                slotField: 'Created'
            },
            {
                slotName: BuiltinTemplateSlots.SiteId,
                slotField: 'NormSiteID'
            },
            {
                slotName: BuiltinTemplateSlots.WebId,
                slotField: 'NormWebID'
            },
            {
                slotName: BuiltinTemplateSlots.ListId,
                slotField: 'NormListID'
            },
            {
                slotName: BuiltinTemplateSlots.ItemId,
                slotField: 'NormUniqueID'
            },
            {
                slotName: BuiltinTemplateSlots.IsFolder,
                slotField: 'ContentTypeId'
            },
            {
                slotName: BuiltinTemplateSlots.ContentClass,
                slotField: 'contentclass'
            },
            {
                slotName: BuiltinTemplateSlots.PersonQuery,
                slotField: 'AADObjectID'
            },
            {
                slotName: BuiltinTemplateSlots.UserDisplayName,
                slotField: 'Title'
            },
            {
                slotName: BuiltinTemplateSlots.UserEmail,
                slotField: 'UserName'
            },
            {
                slotName: BuiltinTemplateSlots.Id,
                slotField: 'DocId'
            },
            {
                slotName: 'SPWebURL',
                slotField: 'SPWebUrl'
            },
            {
                slotName: 'SiteTitle',
                slotField: 'SiteTitle'
            }
        ];
    }

    public getSortableFields(): string[] {
        return this.properties.sortList.filter(sort => sort.isUserSort).map(field => field.sortField);
    }

    /**
     * Enhance items properties with preview information
     * @param data the data to enhance
     * @param slots the configured template slots
     */
    public async getItemsPreview(data: IDataSourceData, slots: { [key: string]: string }): Promise<IDataSourceData> {

        const validPreviewExt = DataSourceHelper.getValidPreviewExtensions();
        // Auto determined preview URL 
        if (slots[BuiltinTemplateSlots.PreviewUrl] === 'AutoPreviewUrl') {

            data.items = data.items.map(item => {
                const contentClass = item[slots[BuiltinTemplateSlots.ContentClass]] || item['contentclass'];
                const hasContentClass = !isEmpty(contentClass);
                const isLibItem = hasContentClass && contentClass.indexOf("Library") !== -1;

                const contentTypeId = item[slots[BuiltinTemplateSlots.IsFolder]] || item['ContentTypeId'];
                const isContainer = DataSourceHelper.isContainerContentType(contentTypeId);

                let pathProperty = item[slots[BuiltinTemplateSlots.Path]] || item['DefaultEncodingURL'];
                if (!pathProperty || (hasContentClass && !isLibItem)) {
                    pathProperty = item['Path']; // Fallback to using Path if DefaultEncodingURL is missing
                }

                item.AutoPreviewUrl = DataSourceHelper.generatePreviewUrl({
                    webUrl: item['SPWebUrl'],
                    uniqueId: item['NormUniqueID'],
                    fileType: item[slots[BuiltinTemplateSlots.FileType]] || item['FileType'],
                    pathProperty: pathProperty,
                    isContainer: isContainer
                });

                return item;
            });
        }
        // Auto determined preview image URL (thumbnail)
        if (slots[BuiltinTemplateSlots.PreviewImageUrl] === AutoCalculatedDataSourceFields.AutoPreviewImageUrl) {

            data.items = data.items.map(item => {

                let contentClass = ObjectHelper.byPath(item, BuiltinTemplateSlots.ContentClass);

                if (!isEmpty(contentClass) && (contentClass.toLocaleLowerCase() == "sts_site" || contentClass.toLocaleLowerCase() == "sts_web")) {
                    item[AutoCalculatedDataSourceFields.AutoPreviewImageUrl] = ObjectHelper.byPath(item, "SiteLogo");
                }
                else {
                    const siteId = ObjectHelper.byPath(item, slots[BuiltinTemplateSlots.SiteId]);
                    const webId = ObjectHelper.byPath(item, slots[BuiltinTemplateSlots.WebId]);
                    const listId = ObjectHelper.byPath(item, slots[BuiltinTemplateSlots.ListId]);
                    const itemId = ObjectHelper.byPath(item, slots[BuiltinTemplateSlots.ItemId]);

                    const isFolder = ObjectHelper.byPath(item, slots[BuiltinTemplateSlots.IsFolder]);
                    const isContainerType = DataSourceHelper.isContainerType(isFolder);

                    // Try thumbnail URL first
                    let thumbNailUrl = ObjectHelper.byPath(item, "PictureThumbnailURL");
                    thumbNailUrl = DataSourceHelper.enhanceThumbnailUrl(thumbNailUrl);

                    if (thumbNailUrl) {
                        item[AutoCalculatedDataSourceFields.AutoPreviewImageUrl] = thumbNailUrl;
                    }
                    else if (siteId && listId && itemId && !isContainerType) {
                        // SharePoint item thumbnail
                        const itemFileType = ObjectHelper.byPath(item, slots[BuiltinTemplateSlots.FileType]);

                        if (itemFileType && validPreviewExt.indexOf(itemFileType.toUpperCase()) !== -1) {
                            item[AutoCalculatedDataSourceFields.AutoPreviewImageUrl] = DataSourceHelper.generateSharePointThumbnailUrl({
                                baseUrl: this.context.pageContext.site.absoluteUrl,
                                siteId,
                                webId,
                                listId,
                                itemId
                            });
                        }
                    } else {
                        // Graph items logic
                        const driveId = ObjectHelper.byPath(item, slots[BuiltinTemplateSlots.DriveId]);
                        if (driveId && siteId && itemId) {
                            item[AutoCalculatedDataSourceFields.AutoPreviewImageUrl] = DataSourceHelper.generateGraphThumbnailUrl({
                                baseUrl: this.context.pageContext.site.absoluteUrl,
                                siteId,
                                driveId,
                                itemId
                            });
                        }
                    }
                }

                // Validate URL is from trusted domain
                item[AutoCalculatedDataSourceFields.AutoPreviewImageUrl] = DataSourceHelper.validatePreviewImageUrl(
                    item[AutoCalculatedDataSourceFields.AutoPreviewImageUrl]
                );

                return item;
            });
        }
        return data;
    }
    private initProperties(): void {
        this.properties.queryTemplate = this.properties.queryTemplate ? this.properties.queryTemplate : "{searchTerms}";
        this.properties.enableQueryRules = this.properties.enableQueryRules !== undefined ? this.properties.enableQueryRules : false;
        this.properties.enableLocalization = this.properties.enableLocalization !== undefined ? this.properties.enableLocalization : false;
        this.properties.refinementFilters = this.properties.refinementFilters ? this.properties.refinementFilters : '';
        this.properties.selectedProperties = this.properties.selectedProperties !== undefined ? this.properties.selectedProperties :
            [
                'Title',
                'Path',
                'DefaultEncodingURL',
                'FileType',
                'HitHighlightedSummary',
                'HitHighlightedProperties',
                'AuthorOWSUSER',
                'owstaxidmetadataalltagsinfo',
                'Created',
                'ListItemID',
                'UniqueID',
                'NormSiteID',
                'NormWebID',
                'NormListID',
                'NormUniqueID',
                'ContentTypeId',
                'contentclass',
                'UserName',
                'JobTitle',
                'WorkPhone',
                'SPSiteURL',
                'SPWebUrl',
                'SiteTitle',
                'CreatedBy',
                'HtmlFileType',
                'SiteLogo',
                'PictureThumbnailURL'
            ];
        this.properties.resultSourceId = this.properties.resultSourceId !== undefined ? this.properties.resultSourceId : BuiltinSourceIds.LocalSharePointResults;
        this.properties.hitHighlightedProperties = this.properties.hitHighlightedProperties ? this.properties.hitHighlightedProperties : '';
        this.properties.trimDuplicates = this.properties.trimDuplicates !== undefined ? this.properties.trimDuplicates : false;

        if (this.properties.sortList !== undefined) {
            // Convert to new schema 4.5.5
            this.properties.sortList = this.properties.sortList.map(sortConfiguration => {
                if (sortConfiguration.isDefaultSort === undefined) {
                    sortConfiguration.isDefaultSort = true;
                }

                return sortConfiguration;
            });
        } else {
            this.properties.sortList = [];
        }
    }

    private async getBuiltinSourceIdOptions(): Promise<IComboBoxOption[]> {

        this._resultSourcesOptions = [
            {
                key: BuiltinSourceIds.Documents,
                text: EnumHelper.getEnumKeyByEnumValue(BuiltinSourceIds, BuiltinSourceIds.Documents)
            },
            {
                key: BuiltinSourceIds.ItemsMatchingContentType,
                text: EnumHelper.getEnumKeyByEnumValue(BuiltinSourceIds, BuiltinSourceIds.ItemsMatchingContentType)
            },
            {
                key: BuiltinSourceIds.ItemsMatchingTag,
                text: EnumHelper.getEnumKeyByEnumValue(BuiltinSourceIds, BuiltinSourceIds.ItemsMatchingTag)
            },
            {
                key: BuiltinSourceIds.ItemsRelatedToCurrentUser,
                text: EnumHelper.getEnumKeyByEnumValue(BuiltinSourceIds, BuiltinSourceIds.ItemsRelatedToCurrentUser)
            },
            {
                key: BuiltinSourceIds.ItemsWithSameKeywordAsThisItem,
                text: EnumHelper.getEnumKeyByEnumValue(BuiltinSourceIds, BuiltinSourceIds.ItemsWithSameKeywordAsThisItem)
            },
            {
                key: BuiltinSourceIds.LocalPeopleResults,
                text: EnumHelper.getEnumKeyByEnumValue(BuiltinSourceIds, BuiltinSourceIds.LocalPeopleResults)
            },
            {
                key: BuiltinSourceIds.LocalReportsAndDataResults,
                text: EnumHelper.getEnumKeyByEnumValue(BuiltinSourceIds, BuiltinSourceIds.LocalReportsAndDataResults)
            },
            {
                key: BuiltinSourceIds.LocalSharePointResults,
                text: EnumHelper.getEnumKeyByEnumValue(BuiltinSourceIds, BuiltinSourceIds.LocalSharePointResults)
            },
            {
                key: BuiltinSourceIds.LocalVideoResults,
                text: EnumHelper.getEnumKeyByEnumValue(BuiltinSourceIds, BuiltinSourceIds.LocalVideoResults)
            },
            {
                key: BuiltinSourceIds.Pages,
                text: EnumHelper.getEnumKeyByEnumValue(BuiltinSourceIds, BuiltinSourceIds.Pages)
            },
            {
                key: BuiltinSourceIds.Pictures,
                text: EnumHelper.getEnumKeyByEnumValue(BuiltinSourceIds, BuiltinSourceIds.Pictures)
            },
            {
                key: BuiltinSourceIds.Popular,
                text: EnumHelper.getEnumKeyByEnumValue(BuiltinSourceIds, BuiltinSourceIds.Popular)
            },
            {
                key: BuiltinSourceIds.RecentlyChangedItems,
                text: EnumHelper.getEnumKeyByEnumValue(BuiltinSourceIds, BuiltinSourceIds.RecentlyChangedItems)
            },
            {
                key: BuiltinSourceIds.RecommendedItems,
                text: EnumHelper.getEnumKeyByEnumValue(BuiltinSourceIds, BuiltinSourceIds.RecommendedItems)
            },
            {
                key: BuiltinSourceIds.Wiki,
                text: EnumHelper.getEnumKeyByEnumValue(BuiltinSourceIds, BuiltinSourceIds.Wiki)
            },
        ];

        return this._resultSourcesOptions;
    }

    private async getAvailableProperties(): Promise<IComboBoxOption[]> {

        const searchManagedProperties = await this._sharePointSearchService.getAvailableManagedProperties();

        this._availableManagedProperties = searchManagedProperties.map(managedProperty => {
            return {
                key: managedProperty.name,
                text: managedProperty.name,
            } as IComboBoxOption;
        });

        return this._availableManagedProperties;
    }

    private getSortOptionsForRow(options: IComboBoxOption[], selectedField: string): IComboBoxOption[] {
        return options.map(option => String(option.key).toLowerCase() === selectedField.toLowerCase()
            ? { ...option, key: selectedField, text: selectedField }
            : option);
    }

    private async getCheckedSortFields(): Promise<IComboBoxOption[]> {
        let discovered: string[] = [];
        try {
            discovered = (await this._sharePointSearchService.getAvailableManagedProperties()).map(property => property.name);
        } catch (error) {
            Log.error('[SharePointSearchDataSource.getCheckedSortFields()]',
                error instanceof Error ? error : new Error(String(error)), this.serviceScope);
        }

        const fields = [
            ...(this.properties.sortList || []).map(sort => sort.sortField),
            ...(this.properties.selectedProperties || []),
            ...discovered,
            ...this._sortableFields.map(option => String(option.key)),
            ...SortableFields
        ];
        const seen = new Set<string>();
        const options: IComboBoxOption[] = fields.filter(field => {
            if (!field || seen.has(field.toLowerCase())) {
                return false;
            }
            seen.add(field.toLowerCase());
            return true;
        }).map(field => ({ key: field, text: field, data: 'unknown' }));
        try {
            const { checkSortSchemaOptions } = await import(
                /* webpackChunkName: 'pnp-modern-search-managed-property-schema' */
                '../helpers/ManagedPropertySchema'
            );
            return checkSortSchemaOptions(options);
        } catch (error) {
            Log.error('[SharePointSearchDataSource.getCheckedSortFields()]',
                error instanceof Error ? error : new Error(String(error)), this.serviceScope);
            return [];
        }
    }

    private async _convertToSortList(sortList: ISortFieldConfiguration[]): Promise<ISort[]> {
        return Promise.all(sortList.map(async e => {

            let direction;

            switch (e.sortDirection) {
                case SortFieldDirection.Ascending:
                    direction = SortDirection.Ascending;
                    break;

                case SortFieldDirection.Descending:
                    direction = SortDirection.Descending;
                    break;

                default:
                    direction = SortDirection.Ascending;
                    break;
            }

            return {
                Property: e.sortField ? await this._tokenService.resolveTokens(e.sortField) : e.sortField,
                Direction: direction
            } as ISort;
        }));
    }

    private async buildSharePointSearchQuery(dataContext: IDataContext): Promise<ISharePointSearchQuery> {

        if (!this._typeRefinementMapping
            && dataContext.filters?.filtersConfiguration?.some(configuration => configuration.selectedTemplate === BuiltinFilterTemplates.Type)) {
            this._typeRefinementMapping = await import(/* webpackChunkName: 'pnp-modern-search-type-refinement' */ '../helpers/TypeRefinementMapping');
        }

        // Build the search query according to options
        let searchQuery: ISharePointSearchQuery = {};

        searchQuery.ClientType = 'PnPModernSearch';
        searchQuery.Properties = [{
            Name: "EnableDynamicGroups",
            Value: {
                BoolVal: true,
                QueryPropertyValueTypeIndex: 3
            }
        }, {
            Name: "EnableMultiGeoSearch",
            Value: {
                BoolVal: true,
                QueryPropertyValueTypeIndex: 3
            }
        }, {
            Name: "ClientFunction",
            Value: {
                StrVal: "PnPSearchWebPart",
                QueryPropertyValueTypeIndex: 1
            }
        }
            // , {
            //     // Sample query: foo:test
            //     // As "foo" is not an OOB schema property it will be treated as text "foo test" instead
            //     // of non-existing property query - yielding results instead of a blank page
            //     Name: "ImplicitPropertiesAsStrings",
            //     Value: {
            //         BoolVal: true,
            //         QueryPropertyValueTypeIndex: 3
            //     }
            // }
        ];
        if (this._pageContext.list) {
            searchQuery.Properties.push({
                Name: "ListId",
                Value: {
                    StrVal: this._pageContext.list.id.toString(),
                    QueryPropertyValueTypeIndex: 1
                }
            });
        }

        if (this._pageContext.listItem) {
            searchQuery.Properties.push({
                Name: "ListItemId",
                Value: {
                    StrVal: this._pageContext.listItem.id.toString(),
                    QueryPropertyValueTypeIndex: 1
                }
            });
        }

        searchQuery.Querytext = await this._tokenService.resolveTokens(dataContext.inputQueryText);

        searchQuery.EnableQueryRules = this.properties.enableQueryRules;
        if (searchQuery.EnableQueryRules == true || searchQuery.EnableQueryRules == null) {
            searchQuery.EnableInterleaving = false;
        }

        searchQuery.QueryTemplate = await this._tokenService.resolveTokens(this.properties.queryTemplate);

        if (this.properties.resultSourceId) {

            if (Guid.isValid(this.properties.resultSourceId)) {
                searchQuery.SourceId = this.properties.resultSourceId;

                // enable phoenetic search for people result source
                if (searchQuery.SourceId && searchQuery.SourceId.toLocaleLowerCase() === BuiltinSourceIds.LocalPeopleResults) {
                    searchQuery.EnableNicknames = true;
                    searchQuery.EnablePhonetic = true;
                } else {
                    searchQuery.EnableNicknames = false;
                    searchQuery.EnablePhonetic = false;
                }

            } else { // result source specified by name: Level|Result source name (i.e: SPSiteSubscription|News in Spain)
                searchQuery = this._setResultSourceByName(this.properties.resultSourceId, searchQuery);
            }
        }

        searchQuery.Culture = this.properties.searchQueryLanguage !== undefined && this.properties.searchQueryLanguage !== null ? this.properties.searchQueryLanguage : this._currentLocaleId;

        // Determine time zone bias
        let timeZoneBias = {
            WebBias: this._pageContext.legacyPageContext.webTimeZoneData.Bias ? this._pageContext.legacyPageContext.webTimeZoneData.Bias : 0,
            WebDST: this._pageContext.legacyPageContext.webTimeZoneData.DaylightBias ? this._pageContext.legacyPageContext.webTimeZoneData.DaylightBias : 0,
            UserBias: null,
            UserDST: null,
            Id: this._pageContext.legacyPageContext.webTimeZoneData.Id
        };

        if (this._pageContext.legacyPageContext.userTimeZoneData) {
            timeZoneBias.UserBias = this._pageContext.legacyPageContext.userTimeZoneData.Bias ? this._pageContext.legacyPageContext.userTimeZoneData.Bias : 0;
            timeZoneBias.UserDST = this._pageContext.legacyPageContext.userTimeZoneData.DaylightBias ? this._pageContext.legacyPageContext.userTimeZoneData.DaylightBias : 0;
            timeZoneBias.Id = this._pageContext.legacyPageContext.webTimeZoneData.Id;
        }

        searchQuery['TimeZoneId'] = timeZoneBias.Id;

        let refinementFilters: string[] = !isEmpty(this.properties.refinementFilters) ? [await this._tokenService.resolveTokens(this.properties.refinementFilters)] : [];

        if (!isEmpty(dataContext.filters)) {

            // Set list of refiners to retrieve
            const refinerConfigurations = dataContext.filters.filtersConfiguration.filter(filterConfig => {
                // 'filterType' is only set for filters using a custom filter control from an extensibility library
                return filterConfig.selectedTemplate !== BuiltinFilterTemplates.StaticPeople && filterConfig.filterType !== FilterType.StaticFilter;
            });
            const refinerSpecs = refinerConfigurations.map(filterConfig => {

                // The 'Type' filter shows categories built from several managed properties, so those
                // properties are requested instead of the name given to the filter.
                if (filterConfig.selectedTemplate === BuiltinFilterTemplates.Type) {
                    const typeLimit = this.getEffectiveRefinerLimit(filterConfig.maxBuckets || DEFAULT_TYPE_REFINER_MAX_BUCKETS);
                    const selectedTypeValues = this.getSelectedTypeValues(dataContext.filters.selectedFilters, filterConfig.filterName);
                    return this._typeRefinementMapping.buildTypeRefiners(typeLimit, TYPE_REFINER_DEEP_HITS, selectedTypeValues);
                }

                // Special case with Date managed properties
                const regexExpr = "(RefinableDate\\d+)(?=,|$)|" +
                    "(RefinableDateInvariant00\\d+)(?=,|$)|" +
                    "(RefinableDateSingle\\d+)(?=,|$)|" +
                    "(LastModifiedTime)(?=,|$)|" +
                    "(LastModifiedTimeForRetention)(?=,|$)|" +
                    "(Created)(?=,|$)|" +
                    "(Date\\d+)(?=,|$)|" +
                    "(EndDate)(?=,|$)|" +
                    "(.+OWSDATE)(?=,|$)|" +
                    "(EventsRollUpEndDate)(?=,|$)|" +
                    "(EventsRollUpStartDate)(?=,|$)|" +
                    "(FirstPublishedDate)(?=,|$)|" +
                    "(ImageDateCreated)(?=,|$)|" +
                    "(LastAnalyticsUpdateTime)(?=,|$)|" +
                    "(ModifierDates)(?=,|$)|" +
                    "(ClassificationLastScan)(?=,|$)|" +
                    "(ComplianceTagWrittenTime)(?=,|$)|" +
                    "(ContentModifiedTime)(?=,|$)|" +
                    "(DocumentAnalyticsLastActivityTimestamp)(?=,|$)|" +
                    "(ExpirationTime)(?=,|$)|" +
                    "(LastSharedByTime)(?=,|$)|" +
                    "(StartDate)(?=,|$)|" +
                    "(TagEventDate)(?=,|$)|" +
                    "(processingtime)(?=,|$)|" +
                    "(ExtractedDate)(?=,|$)";

                const refinableDateRegex = new RegExp(regexExpr.replace(/\s+/gi, ''), 'gi');
                if (refinableDateRegex.test(filterConfig.filterName)) {

                    const todayDate = new Date();
                    // Ignore hours if caching
                    if (this.properties.cacheTimeout) {
                        todayDate.setHours(0, 0, 0, 0);
                    }
                    const today = todayDate.toISOString();

                    const pastYear = this.dayjs(todayDate).subtract(1, 'years').subtract(1, 'minute').toISOString();
                    const past3Months = this.dayjs(todayDate).subtract(3, 'months').subtract(1, 'minute').toISOString();
                    const pastMonth = this.dayjs(todayDate).subtract(1, 'months').subtract(1, 'minute').toISOString();
                    const pastWeek = this.dayjs(todayDate).subtract(1, 'week').subtract(1, 'minute').toISOString();
                    const past24hours = this.dayjs(todayDate).subtract(24, 'hours').subtract(1, 'minute').toISOString();

                    return `${filterConfig.filterName}(discretize=manual/${pastYear}/${past3Months}/${pastMonth}/${pastWeek}/${past24hours}/${today})`;

                } else if (filterConfig.maxBuckets) {
                    const sort = filterConfig.sortBy == FilterSortType.ByName ? "name" : "frequency";
                    const direction = filterConfig.sortDirection == FilterSortDirection.Ascending ? "ascending" : "descending";
                    const effectiveLimit = this.getEffectiveRefinerLimit(filterConfig.maxBuckets);
                    return `${filterConfig.filterName}(filter=${effectiveLimit}/0/*,sort=${sort}/${direction},deephits=1000000)`;
                }
                else {
                    if (this.editMode) {
                        return `${filterConfig.filterName}(filter=${this.getEffectiveRefinerLimit()}/0/*,deephits=1000000)`;
                    }

                    return filterConfig.filterName + "(deephits=1000000)";
                }

            });
            searchQuery.Refiners = this.mergeTypeRefiners(refinerSpecs, refinerConfigurations);

            // Values carrying their own KQL clause (ex: the 'Type' filter) restrict the query itself
            // instead of the refinement filters. The categories can therefore use queryable
            // properties that are not refinable, and counts follow the query being executed.
            const { filters: queryFilters, itemFilters } = this.separateConnectedItemFilters(dataContext.filters);
            const kqlFilters = this.getKqlFilters(queryFilters);

            if (kqlFilters.length > 0) {
                const kqlConditions = DataFilterHelper.buildKqlRefinementString(kqlFilters, this.dayjs, dataContext.filters.filterOperator);
                if (!isEmpty(kqlConditions)) {
                    const updatedQuery = DataFilterHelper.appendKqlCondition(searchQuery.QueryTemplate, searchQuery.Querytext, kqlConditions);
                    searchQuery.QueryTemplate = updatedQuery.queryTemplate;
                    searchQuery.Querytext = updatedQuery.queryText;
                }
            }

            // Get refinement filters
            if (queryFilters.selectedFilters.length > 0) {
                const refinementConditions = DataFilterHelper.buildFqlRefinementString(queryFilters.selectedFilters, this.dayjs);
                if (refinementConditions.length > 1) {
                    refinementFilters = refinementFilters.concat([`${dataContext.filters.filterOperator}(${refinementConditions.join(',')})`]);
                } else {
                    refinementFilters = refinementFilters.concat(refinementConditions);
                }
            }
            if (itemFilters.length > 0) {
                refinementFilters = refinementFilters.concat(DataFilterHelper.buildFqlRefinementString(itemFilters, this.dayjs));
            }

        }

        searchQuery.RefinementFilters = refinementFilters;

        // Paging settings
        searchQuery.RowLimit = dataContext.itemsCountPerPage ? dataContext.itemsCountPerPage : 50;

        if (dataContext.pageNumber === 1) {
            searchQuery.StartRow = 0;
        } else {
            searchQuery.StartRow = (dataContext.pageNumber - 1) * searchQuery.RowLimit;
        }

        searchQuery.TrimDuplicates = this.properties.trimDuplicates;
        searchQuery.CollapseSpecification = this.properties.collapseSpecification;

        if (dataContext.sorting?.selectedSortFieldName
            && dataContext.sorting?.selectedSortDirection) {

            // Manual user sorting
            searchQuery.SortList = [{
                Property: await this._tokenService.resolveTokens(dataContext.sorting.selectedSortFieldName),
                Direction: dataContext.sorting.selectedSortDirection === SortFieldDirection.Ascending ? SortDirection.Ascending : SortDirection.Descending
            }];

        } else {

            // Default sort
            searchQuery.SortList = await this._convertToSortList(this.properties.sortList.filter(sort => sort.isDefaultSort));
        }

        const selectProperties = Array.from(new Set([
            ...this.properties.selectedProperties.filter(Boolean),
            'ListItemID',
            ...((dataContext.filters?.filtersConfiguration || []).some(filter => filter.selectedTemplate === BuiltinFilterTemplates.Type) ? ['PromotedState'] : []),
        ]));

        searchQuery.SelectProperties = selectProperties;

        // Audience targeting
        if (this.properties.enableAudienceTargeting) {
            searchQuery.QueryTemplate = `${searchQuery.QueryTemplate} (ModernAudienceAadObjectIds:{User.Audiences} OR NOT IsAudienceTargeted:true)`;
        }

        // HitHighlighted Properties
        if (this.properties.hitHighlightedProperties.length > 0) {
            searchQuery.HitHighlightedProperties = this.properties.hitHighlightedProperties.split(",");
        }

        return searchQuery;
    }

    /**
     * Ensures the result source id value is a valid GUID
     * @param value the result source id
     */
    private validateSourceId(value: string): string {
        if (value.length > 0) {
            if (!(/^(\{){0,1}[0-9a-fA-F]{8}\-[0-9a-fA-F]{4}\-[0-9a-fA-F]{4}\-[0-9a-fA-F]{4}\-[0-9a-fA-F]{12}(\}){0,1}$/).test(value)) {
                return this._validateSourceName(value);
            }
        }

        return '';
    }

    /**
     * 
     * @param value Ensures the result source name is a string format as Level|Name
     * @returns the result source id
     */
    private _validateSourceName(value: string): string {
        const validLevels: string[] = ["SPSiteSubscription", "SPSite", "SPWeb"];
        if (value.length > 0) {
            const parts: string[] = value.split("|");

            if (parts.length !== 2) return commonStrings.DataSources.SharePointSearch.InvalidResultSourceIdMessage;

            const level: string = parts[0];
            const resultSourceName: string = parts[1];
            if (validLevels.find(i => i.toLowerCase() === level.toLowerCase())) {
                if (!resultSourceName) {
                    return commonStrings.DataSources.SharePointSearch.InvalidResultSourceIdMessage;
                }
            } else {
                return commonStrings.DataSources.SharePointSearch.InvalidResultSourceIdMessage;
            }
        }

        return '';
    }

    /**
     * Configures the SearchQuery to allow search by Result source Name.
     * When searching by result source name, the Source name and level has to be set as properties
     * More info here: https://www.techmikael.com/2015/01/how-to-query-using-result-source-name.html
     * @param _resultSourceId the value from the properties
     * @param searchQuery the SearchQuery being configured
     */
    private _setResultSourceByName(_resultSourceId: string, searchQuery: ISharePointSearchQuery): ISharePointSearchQuery {
        const parts: string[] = _resultSourceId.split("|");
        const level: string = parts[0];
        const resultSourceName: string = parts[1];

        searchQuery.Properties.push({
            Name: "SourceLevel",
            Value: {
                StrVal: level,
                QueryPropertyValueTypeIndex: 1
            }
        });

        searchQuery.Properties.push({
            Name: "SourceName",
            Value: {
                StrVal: resultSourceName,
                QueryPropertyValueTypeIndex: 1
            }
        });

        return searchQuery;
    }

    /**
     * Translates all refinement results according the current culture
     * By default SharePoint stores the taxonomy values according to the current site language. Because we can't create a communication site in French (as of 08/12/2017)
     * we need to do the translation afterwards
     * @param rawFilters The raw refinement results to translate coming from SharePoint search results
     * @param lcid the current culture UI number (ex: '1044'). Falls back to the term store default language label when the term has no label for it
     * @param mergeTermVariantsOnly true when localization is disabled: only taxonomy values are processed, labels always use the term store default language (lcid is ignored) and unknown terms keep their indexed label
     */
    private async _getLocalizedFilters(rawFilters: IDataFilterResult[], lcid: number, mergeTermVariantsOnly: boolean = false): Promise<IDataFilterResult[]> {
        let termsToLocalize: { uniqueIdentifier: string, termId: string, localizedTermLabel: string }[] = [];
        let updatedFilters: IDataFilterResult[] = [];
        let localizedTerms = [];
        // Label found in the indexed value, used as fallback when the term no longer exists in the term store
        const indexedLabelByTermId = new Map<string, string>();

        // 1. Break down multi value strings like property bag properties formated with ';' into single filter value entries
        // The ';' is a reserved character so it can't appear in taxonomy labels
        updatedFilters = rawFilters.map((filterResult) => {

            let updatedValues: IDataFilterResultValue[] = [];

            filterResult.values.forEach((value) => {

                const isTerm = TAXONOMY_REFINER_REGEX.test(value.name);

                if (isTerm) {

                    // Check if it is a multi value term (i.e property bag property formatted with ';')
                    // The ';' is a reserved character so it can't appear in taxonomy labels
                    const values = value.name.split(';');

                    values.forEach((term) => {

                        const matches = TAXONOMY_REFINER_REGEX.exec(term);
                        // We strip the language specific part of the term and use the GP0 value as the filter value
                        // and use also the striped value as the new term/key...
                        // --> 'GP0|#a2cf1afb-44b6-4cf4-bf37-642bb2e9bff3' instead of 'L0|#a2cf1afb-44b6-4cf4-bf37-642bb2e9bff3|Category 1' for the value/filter
                        // --> 'L0|#a2cf1afb-44b6-4cf4-bf37-642bb2e9bff3|' instead of 'L0|#a2cf1afb-44b6-4cf4-bf37-642bb2e9bff3|Category 1' for the name
                        // If the same term is used on sites with different default language, the indexed taxid property value contains the 
                        // translation of that site collection and therefore it comes back as different values meaning the same with the same id but causing
                        // separate filters.
                        // (Example: 'L0|#a2cf1afb-44b6-4cf4-bf37-642bb2e9bff3|Food' and 'L0|#a2cf1afb-44b6-4cf4-bf37-642bb2e9bff3|Nahrung')
                        // Using the GP0 refinement will ensure content will be filtered regardless of translations
                        const strippedTerm = matches[1];

                        const indexedLabel = term.substring(matches.index + matches[0].length).trim();
                        if (indexedLabel && !indexedLabelByTermId.has(matches[3])) {
                            indexedLabelByTermId.set(matches[3], indexedLabel);
                        }

                        // Use FQL expression here to get the correct output. Otherwise a full match is performed
                        const fqlFilterValue = `"ǂǂ${StringHelper._bytesToHex(StringHelper._stringToUTF8Bytes(term))}"`;
                        const existingFilterIdx = updatedValues.map(updatedValue => updatedValue.name).indexOf(strippedTerm);

                        if (existingFilterIdx === -1) {
                            // Create a dedicated filter value entry
                            updatedValues.push({
                                count: value.count,
                                name: strippedTerm,
                                value: fqlFilterValue
                            } as IDataFilterResultValue);

                        } else {
                            // If the term already exists (duplicate from different site/language), 
                            // combine the FQL filter values with OR to match all variants,
                            // and keep the highest count (summing could double-count items tagged with several variants)
                            const existingValue = updatedValues[existingFilterIdx].value;
                            if (existingValue !== fqlFilterValue && existingValue.indexOf(fqlFilterValue) === -1) {
                                updatedValues[existingFilterIdx].value = `or(${existingValue},${fqlFilterValue})`;
                            }
                            if ((value.count ?? 0) > (updatedValues[existingFilterIdx].count ?? 0)) {
                                updatedValues[existingFilterIdx].count = value.count;
                            }
                        }
                    });
                } else {
                    if (!mergeTermVariantsOnly && filterResult.filterName.toString().indexOf("RefinableYesNo") > -1) {
                        let localizedValue = commonStrings.General[value.name] || value.name
                        value.name = localizedValue;
                        updatedValues.push(value);
                    }
                    else {
                        updatedValues.push(value);
                    }

                }
            });

            filterResult.values = cloneDeep(updatedValues);

            return filterResult;
        });

        // 2. Get term IDs to localize
        updatedFilters.forEach((filterResult) => {

            filterResult.values.forEach((value) => {

                // Check if the value seems to be a taxonomy term
                // If the field value looks like a taxonomy value, we get the label according to the current locale
                // To get this type of values, we need to map the RefinableStringXXX properties with ows_taxId_xxx crawled properties
                const isTerm = TAXONOMY_REFINER_REGEX.test(value.name);

                if (isTerm) {

                    let matches = TAXONOMY_REFINER_REGEX.exec(value.name);

                    if (matches.length > 0) {
                        let termId = matches[3];

                        // Duplicates can appear if multiple taxonomy filters with the same values are displayed at the same time.
                        if (termsToLocalize.map(t => t.uniqueIdentifier).indexOf(value.value) === -1) {
                            // The uniqueIdentifier is here to be able to match the original value with the localized one
                            // We use the refinement token, which is unique
                            termsToLocalize.push({
                                uniqueIdentifier: value.value,
                                termId: termId,
                                localizedTermLabel: null
                            });
                        }
                    }
                }
            });
        });

        // 3. Get terms label
        if (termsToLocalize.length > 0) {

            // Get the terms from taxonomy
            // If a term doesn't exist anymore, it won't be retrieved by the API so the termValues count could be less than termsToLocalize count
            const siteUrl = this._pageContext.site.absoluteUrl;
            const termValues = await this._taxonomyService.getTermsById(siteUrl, termsToLocalize.map((t) => { return t.termId; }));

            const getLabelsForLanguage = (term: ITerm, language: number): any[] => {
                const labels = term["Labels"]._Child_Items_.filter((label: any) => label.Language === language);
                // Prefer the default label over synonyms for that language
                const defaultLabels = labels.filter((label: any) => label.IsDefaultForLanguage);
                return defaultLabels.length > 0 ? defaultLabels : labels;
            };

            // When localization is disabled, the term store default language always drives the label.
            // Otherwise, only query it when a term has no label for the page language
            let termStoreDefaultLanguage: number;
            const needsTermStoreDefaultLanguage = mergeTermVariantsOnly || termValues.some((term: ITerm) => getLabelsForLanguage(term, lcid).length === 0);
            if (needsTermStoreDefaultLanguage) {
                try {
                    termStoreDefaultLanguage = await this._taxonomyService.getTermStoreDefaultLanguage(siteUrl);
                } catch (error) {
                    Log.warn('SharePointSearchDataSource', `Unable to retrieve the term store default language: ${error}`);
                }
            }

            termsToLocalize.forEach((termToLocalize) => {

                // Check if the term has been retrieved from taxonomy (i.e. exists)
                const termsFromTaxonomy = termValues.filter((taxonomyTerm: ITerm) => {
                    const termIdFromTaxonomy = taxonomyTerm.Id.substring(taxonomyTerm.Id.indexOf('(') + 1, taxonomyTerm.Id.indexOf(')'));
                    return termIdFromTaxonomy === termToLocalize.termId;
                });

                if (termsFromTaxonomy.length > 0) {

                    // Should be always unique since we can't have two terms with the same ids
                    const termFromTaxonomy: ITerm = termsFromTaxonomy[0];

                    // It supposes the 'Label' property has been selected in the underlying call
                    // A term always have a default label so the collection can't be empty
                    let localizedLabel = mergeTermVariantsOnly ? [] : getLabelsForLanguage(termFromTaxonomy, lcid);

                    // Term does not have a translation for this LCID, use the term store default language label
                    if (localizedLabel.length === 0 && termStoreDefaultLanguage !== undefined) {
                        localizedLabel = getLabelsForLanguage(termFromTaxonomy, termStoreDefaultLanguage);
                    }

                    if (localizedLabel.length === 0) {
                        localizedLabel = termFromTaxonomy["Labels"]._Child_Items_;
                    }

                    localizedTerms.push({
                        uniqueIdentifier: termToLocalize.uniqueIdentifier,
                        termId: termToLocalize.termId,
                        localizedTermLabel: localizedLabel[0].Value
                    });

                } else {
                    const indexedLabel = indexedLabelByTermId.get(termToLocalize.termId);
                    localizedTerms.push({
                        uniqueIdentifier: termToLocalize.uniqueIdentifier,
                        termId: termToLocalize.termId,
                        localizedTermLabel: mergeTermVariantsOnly && indexedLabel
                            ? indexedLabel
                            : Text.format(commonStrings.DataSources.SharePointSearch.TermNotFound, termToLocalize.termId)
                    });
                }
            });

            // 4. Update original filters with localized values
            updatedFilters = updatedFilters.map((filter) => {

                filter.values = filter.values.map((value) => {

                    // Keep only terms (L0 or GP0). The crawl property ows_taxid_xxx return term sets too.
                    // GP0 values should be kept as they represent actual terms when maxBuckets is used.
                    // Check the raw token before the name is replaced by a label that could contain 'GPP' or 'GTSet'
                    if (HIDDEN_TERM_SET_REFINER_VALUE_REGEX.test(`${value.name ?? ''}`.trim())) {
                        return undefined;
                    }

                    // Does a translation exist for that value?
                    const existingFilters = localizedTerms.filter((e) => { return e.uniqueIdentifier === value.value; });

                    if (existingFilters.length > 0) {

                        const isTerm = TAXONOMY_REFINER_REGEX.test(value.name);
                        if (isTerm) {
                            const matches = TAXONOMY_REFINER_REGEX.exec(value.name);
                            const termId = matches[3];
                            const termPrefix = matches[2]; // 'L0' or 'GP0'
                            // Handle both L0 and GP0 formats
                            if (termPrefix.localeCompare("L0") === 0 || termPrefix.localeCompare("GP0") === 0) {
                                const termFilterWithoutTranslations = `GP0|#${termId.toString()}`;
                                const termTextFilter = `L0|#0${termId.toString()}`;

                                // https://docs.microsoft.com/en-us/sharepoint/technical-reference/automatically-created-managed-properties-in-sharepoint

                                // termFilterWithoutTranslations => language agnostic term value
                                // termTextFilter => Text value in case the value is a litteral string (ex: a property bag value or a text column https://microsoft-search.github.io/pnp-modern-search/usage/search-filters/#use-indexed-property-bag-properties-with-taxonomy-values)
                                value.value = `or(${termFilterWithoutTranslations},${termTextFilter})`;
                            }
                        }

                        value.name = existingFilters[0].localizedTermLabel;
                    }

                    return value;

                }).filter(v => v); // Get non-null values

                return filter;
            });
        }

        // Remove duplicate filter values (same name and value) that might appear due to multi-source indexing
        // Keep the highest count: the language agnostic GP0 bucket counts every item tagged with the term
        updatedFilters = updatedFilters.map(filter => {
            const uniqueValues: IDataFilterResultValue[] = [];
            const uniqueValueIdxByKey = new Map<string, number>();

            filter.values.forEach(value => {
                // Create a unique key combining name and value
                const key = `${value.name}|||${value.value}`;
                const existingIdx = uniqueValueIdxByKey.get(key);
                if (existingIdx === undefined) {
                    uniqueValueIdxByKey.set(key, uniqueValues.length);
                    uniqueValues.push(value);
                } else if ((value.count ?? 0) > (uniqueValues[existingIdx].count ?? 0)) {
                    uniqueValues[existingIdx] = value;
                }
            });

            filter.values = uniqueValues;
            return filter;
        });

        return updatedFilters;
    }

    /**
     * Translates all result taxonomy values (owsTaxId...) according the current culture
     * @param rawResults The raw search results to translate coming from SharePoint search
     * @param lcid the current culture UI number (ex: '1044')
     */
    private async _getLocalizedMetadata(rawResults: ISharePointSearchResult[], lcid: number): Promise<ISharePointSearchResult[]> {
        let resultsToLocalize: ILocalizableSearchResult[] = [];

        let updatedResults: ISharePointSearchResult[] = [];
        let localizedTerms = [];

        // Step #1: identify all taxonomy like properties and gather corresponding term ids for such properties.
        rawResults.forEach((result, index) => {

            let properties = [];

            Object.keys(result).forEach((value) => {

                // Check if the value seems to be a taxonomy term value (single or multi)
                const isTerm = /L0\|#.?([0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})/.test(result[value]);

                if (isTerm) {

                    let termIds = [];

                    const regex = /L0\|#.?([0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})/g;
                    const str = result[value];
                    let m;

                    while ((m = regex.exec(str)) !== null) {
                        // This is necessary to avoid infinite loops with zero-width matches
                        if (m.index === regex.lastIndex) {
                            regex.lastIndex++;
                        }

                        termIds.push(m[1]);
                    }

                    properties.push({
                        propertyName: value,
                        termIds: termIds
                    } as ILocalizableSearchResultProperty);
                }
            });

            if (properties.length > 0) {
                resultsToLocalize.push({
                    uniqueIdentifier: index,
                    properties: properties
                });
            }
        });

        // Step #2: flatten and concatenate all terms ids to retrieve them as a single query using the REST endpoint.
        if (resultsToLocalize.length > 0) {

            let allTerms: string[] = [];

            // Concat all term ids from all results to make a single query
            resultsToLocalize.forEach((result) => {
                result.properties.forEach((p) => {
                    allTerms = allTerms.concat(p.termIds);
                });
            });

            // Remove duplicates
            allTerms = uniq<string>(allTerms);

            // Get the terms from taxonomy
            // If a term doesn't exist anymore, it won't be retrieved by the API so the termValues count could be less than termsToLocalize count
            const termValues = await this._taxonomyService.getTermsById(this._pageContext.site.absoluteUrl, allTerms);

            resultsToLocalize.forEach((resultToLocalize) => {

                let updatedProperties: ILocalizableSearchResultProperty[] = [];

                // Browse each proeprty of each result
                resultToLocalize.properties.forEach(property => {

                    let termLabels: string[] = [];

                    // Check if the term has been retrieved from taxonomy (i.e. exists)
                    const termsFromTaxonomy = termValues.filter((taxonomyTerm: ITerm) => {
                        const termIdFromTaxonomy = taxonomyTerm.Id.substring(taxonomyTerm.Id.indexOf('(') + 1, taxonomyTerm.Id.indexOf(')'));
                        return property.termIds.indexOf(termIdFromTaxonomy) !== -1;
                    });

                    if (termsFromTaxonomy.length > 0) {
                        termsFromTaxonomy.forEach((taxonomyTerm: ITerm) => {

                            // It supposes the 'Label' property has been selected in the underlying service call
                            // A term always have a default label so the collection can't be empty
                            let localizedLabel = taxonomyTerm["Labels"]._Child_Items_.filter((label: any) => {
                                return label.Language === lcid && label.IsDefaultForLanguage;
                            });

                            // Term does not have a translation for this LCID, get the default label
                            if (localizedLabel.length === 0) {
                                localizedLabel = taxonomyTerm["Labels"]._Child_Items_;
                            }

                            if (localizedLabel.length > 0) {
                                // There is only one default label for a language
                                termLabels.push(localizedLabel[0].Value);
                            }
                        });

                        updatedProperties.push({
                            propertyName: property.propertyName,
                            termLabels: termLabels
                        });
                    }
                });

                localizedTerms.push({
                    uniqueIdentifier: resultToLocalize.uniqueIdentifier,
                    properties: updatedProperties,
                });
            });

            // Step #3: populate corresponding properties with term labels and returns new results
            updatedResults = rawResults.map((result, index) => {

                const existingResults = localizedTerms.filter((e) => {
                    return e.uniqueIdentifier === index;
                });

                if (existingResults.length > 0) {

                    existingResults[0].properties.forEach((res) => {

                        // Create a new property and keep the original value with the original property name
                        // This allow to let the original value accessible in templates 
                        result[`Auto${res.propertyName}`] = res.termLabels.join('ǂǂ ');
                    });
                }

                return result;
            });

            return updatedResults;

        } else {
            return rawResults;
        }
    }

    /**
     * Generates a ~unique hash code
     *
     * From: https://stackoverflow.com/questions/6122571/simple-non-secure-hash-function-for-javascript
     */
    private getHashCode(searchQuery: ISharePointSearchQuery) {
        let hash = 0;

        if (searchQuery) {
            const str = JSON.stringify(searchQuery);
            // console.log(`Search query: ${str}`);
            if (str.length === 0) {
                return hash;
            }
            for (let i = 0, len = str.length; i < len; i++) {
                let chr = str.charCodeAt(i);
                hash = (hash << 5) - hash + chr;
                hash |= 0; // Convert to 32bit integer
            }
        }
        // console.log(`Search query hash: ${hash}`);
        return hash;
    }
}
