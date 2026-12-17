import { IDataSourceDefinition } from "@pnp/modern-search-extensibility";
import * as strings from 'CommonStrings';

export enum BuiltinDataSourceProviderKeys {
    SharePointSearch = 'SharePointSearch',
    MicrosoftSearch = 'MicrosoftSearch'
}

export const DEFAULT_SHAREPOINT_SEARCH_MAX_BUCKETS = 100;
export const DEFAULT_MICROSOFT_SEARCH_MAX_BUCKETS = 10;
// 1000 is the highest bucket count the SharePoint Search API accepts, and the same ceiling the
// '# of values' field warns about, so the Type filter must not ask for more by default.
export const DEFAULT_TYPE_REFINER_MAX_BUCKETS = 1000;

export function getDataSourceDefaultMaxBuckets(dataSourceKey?: string): number | undefined {
    switch (dataSourceKey) {
        case BuiltinDataSourceProviderKeys.SharePointSearch:
            return DEFAULT_SHAREPOINT_SEARCH_MAX_BUCKETS;
        case BuiltinDataSourceProviderKeys.MicrosoftSearch:
            return DEFAULT_MICROSOFT_SEARCH_MAX_BUCKETS;
        default:
            return undefined;
    }
}

export function getCommonDefaultMaxBuckets(defaults: ReadonlyArray<number | undefined>): number | undefined {
    const first = defaults[0];
    return typeof first === 'number' && Number.isInteger(first) && first > 0 && defaults.every(value => value === first)
        ? first
        : undefined;
}

export class AvailableDataSources {

    /**
     * Returns the list of builtin data sources for the search results
     */
    public static BuiltinDataSources: IDataSourceDefinition[] = [
        {
            name: strings.DataSources.SharePointSearch.SourceName,
            iconName: 'SharePointLogo',
            key: BuiltinDataSourceProviderKeys.SharePointSearch.toString(),
            serviceKey: null // ServiceKey will be created dynamically for builtin source
        },
        {
            name: strings.DataSources.MicrosoftSearch.SourceName,
            iconName: 'OfficeLogo',
            key: BuiltinDataSourceProviderKeys.MicrosoftSearch.toString(),
            serviceKey: null // ServiceKey will be created dynamically for builtin source
        }
    ];
}
