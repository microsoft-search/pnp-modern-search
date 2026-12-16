import { IDataFilter, IDataFilterResult } from "@pnp/modern-search-extensibility";
import { IExtensibilityConfiguration } from "../common/IExtensibilityConfiguration";

export interface IResultPageInfo {
    pageNumber: number;
    pageSize: number;
    returnedCount: number;
    filtersInstanceId?: string;
    selectedFilters?: IDataFilter[];
}

export interface IDataResultSourceData {
    selectedProperties?: string[];
    connectedSearchBoxSourceId?: string;

    /**
     * The available fields extracted from the data source results 
     */
    availableFieldsFromResults: string[];

    /**
     * The Results web part's configured data source key, when known.
     */
    dataSourceKey?: string;

    /**
     * The available filters from the data source results
     */
    availablefilters: IDataFilterResult[];

    /**
     * The source's default number of filter values when no limit is configured, if known.
     */
    defaultMaxBuckets?: number;

    /**
     * Indicates whether the results source is retrieving data.
     */
    isLoading?: boolean;

    /**
     * The Hanlebars context available for consumers
     */
    handlebarsContext?: typeof Handlebars;

    /**
     * The current selected items in the Search Results Web Part
     */
    selectedItems?: { [key: string]: string }[];

    /**
     * The current Results count, adjusted for a short SharePoint Search page when applicable.
     */
    totalCount?: number;

    /**
     * Paging and filter information from the same response as availablefilters.
     */
    resultPage?: IResultPageInfo;

    /**
     * The filter data source reference this results web part is connected to (used for bidirectional connection validation)
     */
    connectedFilterSourceReference?: string;

    /**
     * Enabled extensibility libraries configured on this Search Results Web Part.
     * Search Filters instances saved before they had their own extensibility setting
     * can inherit these through their existing dynamic-data connection.
     */
    extensibilityLibraryConfiguration?: IExtensibilityConfiguration[];

    /**
     * The vertical currently selected in the Search Verticals Web Part this results Web Part is connected to.
     * Lets Search Filters Web Parts connected only to results detect vertical changes.
     */
    selectedVerticalKey?: string;

    /**
     * Whether the connected Search Verticals Web Part clears filters when the selected vertical changes.
     */
    clearFiltersOnVerticalChange?: boolean;
}