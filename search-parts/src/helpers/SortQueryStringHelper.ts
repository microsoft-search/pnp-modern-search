import { SortFieldDirection } from '@pnp/modern-search-extensibility';

export const DEFAULT_SORT_QUERY_STRING_PARAMETER = 'sort';

/**
 * Query string parameters owned by other Search Results features, which the sort must never use.
 * `page` is the fixed paging parameter: sharing it would let the page reset delete the sort.
 */
export const RESERVED_SORT_QUERY_STRING_PARAMETERS = ['page'];

/**
 * Returns true when the name is reserved for another feature (case-insensitive)
 */
export function isReservedSortQueryStringParameter(name: string | undefined): boolean {
    const normalized = (name || '').trim().toLowerCase();
    return RESERVED_SORT_QUERY_STRING_PARAMETERS.indexOf(normalized) !== -1;
}

export interface ISortQueryStringValue {
    field: string;
    direction: SortFieldDirection;
}

/**
 * Parses a sort query string value (`<field>:<asc|desc>`, direction optional and defaulting to ascending).
 *
 * Only fields present in `allowedFields` are accepted (case-insensitive) and the configured casing is returned.
 * This allowlist matters: data sources pass the sort field through the token service, so accepting arbitrary
 * values from the URL would allow token expansion (e.g. `{User.Email}`) or sorting on unintended properties.
 *
 * @returns the parsed value, or undefined if the value is missing, malformed or not allowed
 */
export function parseSortQueryStringValue(rawValue: string | undefined, allowedFields: string[]): ISortQueryStringValue | undefined {

    if (!rawValue || !allowedFields || allowedFields.length === 0) {
        return undefined;
    }

    const value = rawValue.trim();
    const separatorIndex = value.lastIndexOf(':');
    const fieldPart = separatorIndex > 0 ? value.substring(0, separatorIndex) : value;
    const directionPart = separatorIndex > 0 ? value.substring(separatorIndex + 1).trim().toLowerCase() : 'asc';

    let direction: SortFieldDirection;
    if (directionPart === 'asc') {
        direction = SortFieldDirection.Ascending;
    } else if (directionPart === 'desc') {
        direction = SortFieldDirection.Descending;
    } else {
        return undefined;
    }

    const field = fieldPart.trim().toLowerCase();
    const match = allowedFields.find(allowed => allowed && allowed.toLowerCase() === field);

    return match ? { field: match, direction } : undefined;
}

/**
 * Serializes a sort field and direction to a query string value, or undefined when no field is selected
 */
export function serializeSortQueryStringValue(field: string | undefined, direction: SortFieldDirection): string | undefined {
    if (!field) {
        return undefined;
    }
    return `${field}:${direction === SortFieldDirection.Descending ? 'desc' : 'asc'}`;
}

/**
 * Normalizes a configured query string parameter name, falling back to the default when empty or reserved
 */
export function getSortQueryStringParameterName(configured: string | undefined): string {
    const trimmed = (configured || '').trim();
    return trimmed.length > 0 && !isReservedSortQueryStringParameter(trimmed) ? trimmed : DEFAULT_SORT_QUERY_STRING_PARAMETER;
}

/**
 * Reads the sort from a URL's query string parameter (see `parseSortQueryStringValue` for the accepted values)
 */
export function readSortFromUrl(href: string, configuredParameterName: string | undefined, allowedFields: string[]): ISortQueryStringValue | undefined {
    const parameterName = getSortQueryStringParameterName(configuredParameterName);
    return parseSortQueryStringValue(new URL(href).searchParams.get(parameterName) ?? undefined, allowedFields);
}

/**
 * Builds the URL with the sort written to (or removed from, when no field is selected) the query string parameter
 *
 * @returns the new URL, or undefined when the URL already reflects the sort
 */
export function buildSortUrl(href: string, configuredParameterName: string | undefined, field: string | undefined, direction: SortFieldDirection): string | undefined {
    const parameterName = getSortQueryStringParameterName(configuredParameterName);
    const url = new URL(href);
    const desired = serializeSortQueryStringValue(field, direction);

    if ((url.searchParams.get(parameterName) ?? undefined) === desired) {
        return undefined;
    }

    if (desired === undefined) {
        url.searchParams.delete(parameterName);
    } else {
        url.searchParams.set(parameterName, desired);
    }
    return url.toString();
}
