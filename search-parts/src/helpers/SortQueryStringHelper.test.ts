jest.mock('@pnp/modern-search-extensibility', () => ({
    SortFieldDirection: { Ascending: 1, Descending: 2 }
}));

import { SortFieldDirection } from '@pnp/modern-search-extensibility';
import {
    buildSortUrl, DEFAULT_SORT_QUERY_STRING_PARAMETER, getSortQueryStringParameterName, isReservedSortQueryStringParameter, readSortFromUrl,
    parseSortQueryStringValue, serializeSortQueryStringValue
} from './SortQueryStringHelper';

const allowed = ['LastModifiedTime', 'Title', 'RefinableString10'];

describe('SortQueryStringHelper', () => {

    describe('parseSortQueryStringValue', () => {
        it('parses field and direction', () => {
            expect(parseSortQueryStringValue('LastModifiedTime:desc', allowed)).toEqual({ field: 'LastModifiedTime', direction: SortFieldDirection.Descending });
            expect(parseSortQueryStringValue('Title:asc', allowed)).toEqual({ field: 'Title', direction: SortFieldDirection.Ascending });
        });

        it('defaults to ascending when no direction is given', () => {
            expect(parseSortQueryStringValue('Title', allowed)).toEqual({ field: 'Title', direction: SortFieldDirection.Ascending });
        });

        it('matches fields and directions case-insensitively and returns the configured casing', () => {
            expect(parseSortQueryStringValue('lastmodifiedtime:DESC', allowed)).toEqual({ field: 'LastModifiedTime', direction: SortFieldDirection.Descending });
        });

        it('rejects fields that are not user-sortable', () => {
            expect(parseSortQueryStringValue('Author:asc', allowed)).toBeUndefined();
        });

        it('rejects token-like values so they are never expanded by the token service', () => {
            expect(parseSortQueryStringValue('{User.Email}:asc', allowed)).toBeUndefined();
            expect(parseSortQueryStringValue('{QueryString.x}', [...allowed])).toBeUndefined();
        });

        it('rejects unknown directions', () => {
            expect(parseSortQueryStringValue('Title:up', allowed)).toBeUndefined();
        });

        it('returns undefined for empty input or empty allowlist', () => {
            expect(parseSortQueryStringValue(undefined, allowed)).toBeUndefined();
            expect(parseSortQueryStringValue('', allowed)).toBeUndefined();
            expect(parseSortQueryStringValue('Title:asc', [])).toBeUndefined();
            expect(parseSortQueryStringValue(':asc', allowed)).toBeUndefined();
        });
    });

    describe('serializeSortQueryStringValue', () => {
        it('serializes field and direction', () => {
            expect(serializeSortQueryStringValue('Title', SortFieldDirection.Ascending)).toBe('Title:asc');
            expect(serializeSortQueryStringValue('Title', SortFieldDirection.Descending)).toBe('Title:desc');
        });

        it('returns undefined when no field is selected', () => {
            expect(serializeSortQueryStringValue(undefined, SortFieldDirection.Ascending)).toBeUndefined();
            expect(serializeSortQueryStringValue('', SortFieldDirection.Descending)).toBeUndefined();
        });

        it('round-trips through parse', () => {
            const serialized = serializeSortQueryStringValue('RefinableString10', SortFieldDirection.Descending);
            expect(parseSortQueryStringValue(serialized, allowed)).toEqual({ field: 'RefinableString10', direction: SortFieldDirection.Descending });
        });
    });

    describe('getSortQueryStringParameterName', () => {
        it('falls back to the default when empty', () => {
            expect(getSortQueryStringParameterName(undefined)).toBe(DEFAULT_SORT_QUERY_STRING_PARAMETER);
            expect(getSortQueryStringParameterName('   ')).toBe(DEFAULT_SORT_QUERY_STRING_PARAMETER);
            expect(getSortQueryStringParameterName(' orderby ')).toBe('orderby');
        });
    });

    describe('reserved parameter names', () => {
        it('treats the paging parameter as reserved, case-insensitively', () => {
            expect(isReservedSortQueryStringParameter('page')).toBe(true);
            expect(isReservedSortQueryStringParameter(' Page ')).toBe(true);
            expect(isReservedSortQueryStringParameter('sort')).toBe(false);
            expect(isReservedSortQueryStringParameter(undefined)).toBe(false);
        });

        it('falls back to the default name for a saved reserved name', () => {
            expect(getSortQueryStringParameterName('page')).toBe(DEFAULT_SORT_QUERY_STRING_PARAMETER);
            expect(getSortQueryStringParameterName('PAGE')).toBe(DEFAULT_SORT_QUERY_STRING_PARAMETER);
        });

        it('never reads or writes the sort through the paging parameter', () => {
            const base = 'https://contoso.sharepoint.com/sites/s/SitePages/search.aspx';
            expect(readSortFromUrl(`${base}?page=Title:desc`, 'page', allowed)).toBeUndefined();
            expect(readSortFromUrl(`${base}?page=2&sort=Title:desc`, 'page', allowed)).toEqual({ field: 'Title', direction: SortFieldDirection.Descending });
            const url = new URL(buildSortUrl(`${base}?page=2`, 'page', 'Title', SortFieldDirection.Descending));
            expect(url.searchParams.get('page')).toBe('2');
            expect(url.searchParams.get('sort')).toBe('Title:desc');
        });
    });

    describe('readSortFromUrl', () => {
        const base = 'https://contoso.sharepoint.com/sites/s/SitePages/search.aspx';

        it('reads the sort from the configured parameter', () => {
            expect(readSortFromUrl(`${base}?q=x&sort=Title:desc`, undefined, allowed)).toEqual({ field: 'Title', direction: SortFieldDirection.Descending });
            expect(readSortFromUrl(`${base}?orderby=Title`, 'orderby', allowed)).toEqual({ field: 'Title', direction: SortFieldDirection.Ascending });
        });

        it('decodes encoded values', () => {
            expect(readSortFromUrl(`${base}?sort=Title%3Adesc`, 'sort', allowed)).toEqual({ field: 'Title', direction: SortFieldDirection.Descending });
        });

        it('returns undefined when the parameter is missing or not allowed', () => {
            expect(readSortFromUrl(`${base}?q=x`, 'sort', allowed)).toBeUndefined();
            expect(readSortFromUrl(`${base}?sort=Author:asc`, 'sort', allowed)).toBeUndefined();
        });
    });

    describe('buildSortUrl', () => {
        const base = 'https://contoso.sharepoint.com/sites/s/SitePages/search.aspx';

        it('adds the parameter and keeps other parameters and the hash', () => {
            const url = buildSortUrl(`${base}?q=x&page=2#top`, 'sort', 'Title', SortFieldDirection.Descending);
            const parsed = new URL(url);
            expect(parsed.searchParams.get('sort')).toBe('Title:desc');
            expect(parsed.searchParams.get('q')).toBe('x');
            expect(parsed.searchParams.get('page')).toBe('2');
            expect(parsed.hash).toBe('#top');
        });

        it('replaces an existing value', () => {
            const url = buildSortUrl(`${base}?sort=Title:asc`, 'sort', 'Title', SortFieldDirection.Descending);
            expect(new URL(url).searchParams.get('sort')).toBe('Title:desc');
        });

        it('removes the parameter when no field is selected', () => {
            const url = buildSortUrl(`${base}?q=x&sort=Title:asc`, 'sort', undefined, SortFieldDirection.Ascending);
            expect(new URL(url).searchParams.has('sort')).toBe(false);
            expect(new URL(url).searchParams.get('q')).toBe('x');
        });

        it('returns undefined when the URL is already in sync', () => {
            expect(buildSortUrl(`${base}?sort=Title:desc`, 'sort', 'Title', SortFieldDirection.Descending)).toBeUndefined();
            expect(buildSortUrl(`${base}?q=x`, 'sort', undefined, SortFieldDirection.Ascending)).toBeUndefined();
        });
    });
});
