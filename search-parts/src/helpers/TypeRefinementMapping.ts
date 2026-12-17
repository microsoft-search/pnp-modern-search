import { FilterSortDirection, FilterSortType, IDataFilterResult, IDataFilterResultValue } from '@pnp/modern-search-extensibility';
import { StringHelper } from './StringHelper';

/**
 * Where the result count of a 'Type' category comes from, and how its buckets are recognized
 * in the refinement response.
 */
export interface ITypeRefinementBucket {

    /**
     * The managed property the buckets are read from (ex: 'filetype', 'contentclass')
     */
    field: string;

    /**
     * Exact bucket values that belong to the category, compared case insensitively
     */
    values?: string[];

    /**
     * Bucket value prefixes that belong to the category, compared case insensitively.
     * Used when the member values are too many or too tenant specific to list (ex: content type ids).
     */
    prefix?: string[];

    /**
     * Bucket value prefixes removed from the category, compared case insensitively
     */
    excludePrefix?: string[];

    /**
     * Lower bound of a numeric bucket, read from its refinement token (ex: `range(2, max)` matches 2).
     * Used for numeric properties, whose bucket labels are localized and cannot be matched by name.
     */
    rangeFrom?: number;
}

/**
 * A single value of the 'Type' filter
 */
export interface ITypeCategoryDefinition {

    /**
     * Stable identifier, used as the filter value sent back to the data source
     */
    key: string;

    /**
     * The name of the localized string holding the display name
     */
    locKey: string;

    /**
     * A file extension or special file type rendered with Fluent UI file type icons, or a Fluent UI
     * icon name (ex: 'Home').
     */
    icon: string;

    /**
     * The KQL clause applied when the category is selected. The clause is added to the query and not
     * to the refinement filters, so it can use queryable properties that are not refinable.
     */
    kql: string;

    /**
     * How the count of the category is computed from the refinement response
     */
    buckets: ITypeRefinementBucket[];
}

/**
 * The categories offered by the 'Type' filter, in the order they are displayed.
 *
 * Every category lists the refinement buckets it is counted from. Categories can overlap on purpose,
 * except that news and news drafts are excluded from pages.
 */
export const TypeCategories: ITypeCategoryDefinition[] = [
    {
        key: 'word',
        locKey: 'Word',
        icon: 'docx',
        kql: 'filetype:doc OR filetype:docb OR filetype:docm OR filetype:docx OR filetype:dot OR filetype:dotm OR filetype:dotx',
        buckets: [{ field: 'filetype', values: ['doc', 'docb', 'docm', 'docx', 'dot', 'dotm', 'dotx'] }]
    },
    {
        key: 'excel',
        locKey: 'Excel',
        icon: 'xlsx',
        kql: 'filetype:xlam OR filetype:xlc OR filetype:xls OR filetype:xlsb OR filetype:xlsm OR filetype:xlsx OR filetype:xlt OR filetype:xltm OR filetype:xltx OR filetype:xlw',
        buckets: [{ field: 'filetype', values: ['xlam', 'xlc', 'xls', 'xlsb', 'xlsm', 'xlsx', 'xlt', 'xltm', 'xltx', 'xlw'] }]
    },
    {
        key: 'powerpoint',
        locKey: 'PowerPoint',
        icon: 'pptx',
        kql: 'filetype:pot OR filetype:potm OR filetype:potx OR filetype:pps OR filetype:ppsm OR filetype:ppsx OR filetype:ppt OR filetype:pptm OR filetype:pptx OR filetype:sldm OR filetype:sldx',
        buckets: [{ field: 'filetype', values: ['pot', 'potm', 'potx', 'pps', 'ppsm', 'ppsx', 'ppt', 'pptm', 'pptx', 'sldm', 'sldx'] }]
    },
    {
        key: 'visio',
        locKey: 'Visio',
        icon: 'vsdx',
        kql: 'filetype:vdw OR filetype:vdx OR filetype:vsd OR filetype:vsdm OR filetype:vsdx OR filetype:vss OR filetype:vssm OR filetype:vssx OR filetype:vst OR filetype:vstm OR filetype:vstx OR filetype:vsw OR filetype:vsx OR filetype:vtx',
        buckets: [{ field: 'filetype', values: ['vdw', 'vdx', 'vsd', 'vsdm', 'vsdx', 'vss', 'vssm', 'vssx', 'vst', 'vstm', 'vstx', 'vsw', 'vsx', 'vtx'] }]
    },
    {
        key: 'onenote',
        locKey: 'OneNote',
        icon: 'one',
        kql: 'filetype:"ms-one-stub" OR filetype:one OR filetype:onepart OR filetype:onepkg OR filetype:onetoc OR filetype:onetoc2',
        buckets: [{ field: 'filetype', values: ['ms-one-stub', 'one', 'onepart', 'onepkg', 'onetoc', 'onetoc2'] }]
    },
    {
        key: 'pdf',
        locKey: 'Pdf',
        icon: 'pdf',
        kql: 'filetype:pdf',
        buckets: [{ field: 'filetype', values: ['pdf'] }]
    },
    {
        key: 'image',
        locKey: 'Image',
        icon: 'jpg',
        kql: 'filetype:arw OR filetype:avif OR filetype:bmp OR filetype:cr2 OR filetype:cr3 OR filetype:dng OR filetype:gif OR filetype:heic OR filetype:heif OR filetype:ico OR filetype:jpeg OR filetype:jfif OR filetype:jpe OR filetype:jpg OR filetype:jxr OR filetype:nef OR filetype:orf OR filetype:png OR filetype:raw OR filetype:svg OR filetype:tga OR filetype:tif OR filetype:tiff OR filetype:webp',
        buckets: [{ field: 'filetype', values: ['arw', 'avif', 'bmp', 'cr2', 'cr3', 'dng', 'gif', 'heic', 'heif', 'ico', 'jpeg', 'jfif', 'jpe', 'jpg', 'jxr', 'nef', 'orf', 'png', 'raw', 'svg', 'tga', 'tif', 'tiff', 'webp'] }]
    },
    {
        key: 'video',
        locKey: 'Video',
        icon: 'Video',
        kql: 'filetype:3g2 OR filetype:3gp OR filetype:asf OR filetype:avi OR filetype:flv OR filetype:m2ts OR filetype:m4v OR filetype:mkv OR filetype:mov OR filetype:mp4 OR filetype:mpeg OR filetype:mpg OR filetype:mts OR filetype:ts OR filetype:webm OR filetype:wmv',
        buckets: [{ field: 'filetype', values: ['3g2', '3gp', 'asf', 'avi', 'flv', 'm2ts', 'm4v', 'mkv', 'mov', 'mp4', 'mpeg', 'mpg', 'mts', 'ts', 'webm', 'wmv'] }]
    },
    {
        key: 'audio',
        locKey: 'Audio',
        icon: 'MusicInCollection',
        kql: 'filetype:aac OR filetype:aif OR filetype:aiff OR filetype:au OR filetype:flac OR filetype:m4a OR filetype:mp3 OR filetype:wav OR filetype:wma',
        buckets: [{ field: 'filetype', values: ['aac', 'aif', 'aiff', 'au', 'flac', 'm4a', 'mp3', 'wav', 'wma'] }]
    },
    {
        key: 'archive',
        locKey: 'Archive',
        icon: 'zip',
        kql: 'filetype:7z OR filetype:bz2 OR filetype:cab OR filetype:dmg OR filetype:gz OR filetype:iso OR filetype:rar OR filetype:tar OR filetype:tgz OR filetype:xz OR filetype:zip',
        buckets: [{ field: 'filetype', values: ['7z', 'bz2', 'cab', 'dmg', 'gz', 'iso', 'rar', 'tar', 'tgz', 'xz', 'zip'] }]
    },
    {
        key: 'email',
        locKey: 'Email',
        icon: 'eml',
        kql: 'filetype:eml OR filetype:msg OR filetype:oft',
        buckets: [{ field: 'filetype', values: ['eml', 'msg', 'oft'] }]
    },
    {
        key: 'design',
        locKey: 'Design',
        icon: 'Design',
        kql: 'filetype:ai OR filetype:dwg OR filetype:obj OR filetype:psd OR filetype:sketch OR filetype:stl',
        buckets: [{ field: 'filetype', values: ['ai', 'dwg', 'obj', 'psd', 'sketch', 'stl'] }]
    },
    {
        key: 'font',
        locKey: 'Font',
        icon: 'Font',
        kql: 'filetype:otf OR filetype:ttf OR filetype:woff OR filetype:woff2',
        buckets: [{ field: 'filetype', values: ['otf', 'ttf', 'woff', 'woff2'] }]
    },
    {
        key: 'text',
        locKey: 'Text',
        icon: 'Document',
        kql: 'filetype:csv OR filetype:log OR filetype:rtf OR filetype:txt OR filetype:vtt',
        buckets: [{ field: 'filetype', values: ['csv', 'log', 'rtf', 'txt', 'vtt'] }]
    },
    {
        key: 'markdown',
        locKey: 'Markdown',
        icon: 'MarkDownLanguage',
        kql: 'filetype:md OR filetype:markdown',
        buckets: [{ field: 'filetype', values: ['md', 'markdown'] }]
    },
    {
        key: 'code',
        locKey: 'Code',
        icon: 'Code',
        kql: 'filetype:bat OR filetype:c OR filetype:cmd OR filetype:cpp OR filetype:cs OR filetype:cshtml OR filetype:csproj OR filetype:css OR filetype:graphql OR filetype:h OR filetype:hpp OR filetype:hxx OR filetype:java OR filetype:js OR filetype:json OR filetype:jsonc OR filetype:jsx OR filetype:kql OR filetype:ps1 OR filetype:py OR filetype:sh OR filetype:sql OR filetype:ts OR filetype:tsx OR filetype:vb OR filetype:xaml OR filetype:xml OR filetype:xsd OR filetype:xsl OR filetype:xslt OR filetype:yaml OR filetype:yml',
        buckets: [{ field: 'filetype', values: ['bat', 'c', 'cmd', 'cpp', 'cs', 'cshtml', 'csproj', 'css', 'graphql', 'h', 'hpp', 'hxx', 'java', 'js', 'json', 'jsonc', 'jsx', 'kql', 'ps1', 'py', 'sh', 'sql', 'ts', 'tsx', 'vb', 'xaml', 'xml', 'xsd', 'xsl', 'xslt', 'yaml', 'yml'] }]
    },
    {
        key: 'webpage',
        locKey: 'WebPage',
        icon: 'Globe',
        kql: 'filetype:htm OR filetype:html OR filetype:mht OR filetype:mhtml OR filetype:xhtml',
        buckets: [{ field: 'filetype', values: ['htm', 'html', 'mht', 'mhtml', 'xhtml'] }]
    },
    {
        key: 'loop',
        locKey: 'Loop',
        icon: 'loop',
        kql: 'filetype:fluid OR filetype:loop OR filetype:note',
        buckets: [{ field: 'filetype', values: ['fluid', 'loop', 'note'] }]
    },
    {
        key: 'sharepointlink',
        locKey: 'SharePointLink',
        icon: 'url',
        kql: 'filetype:url',
        buckets: [{ field: 'filetype', values: ['url'] }]
    },
    {
        key: 'site',
        locKey: 'Site',
        icon: 'Home',
        kql: 'contentclass:sts_site OR contentclass:sts_web',
        buckets: [{ field: 'contentclass', values: ['sts_site', 'sts_web'] }]
    },
    {
        key: 'page',
        // Pages are `.aspx` list items. Lists and libraries are indexed as `.aspx` items too, so they
        // are excluded; what is left are modern, wiki, web part and publishing pages.
        locKey: 'Page',
        icon: 'aspx',
        kql: 'filetype:aspx AND NOT contentclass:sts_list AND NOT contentclass:sts_list_documentlibrary AND NOT (promotedstate:2 OR promotedstate:1)',
        buckets: [{ field: 'filetype', values: ['aspx'] }]
    },
    {
        key: 'news',
        locKey: 'News',
        icon: 'sponews',
        kql: 'promotedstate:1 OR promotedstate:2',
        buckets: [
            { field: 'promotedstate', values: ['1'], rangeFrom: 1 },
            { field: 'promotedstate', values: ['2'], rangeFrom: 2 }
        ]
    },
    {
        key: 'list',
        locKey: 'List',
        icon: 'splist',
        kql: 'contentclass:sts_list_genericlist',
        buckets: [{ field: 'contentclass', values: ['sts_list_genericlist'] }]
    },
    {
        key: 'listitem',
        locKey: 'ListItem',
        icon: 'listitem',
        kql: 'contentclass:sts_listitem_genericlist',
        buckets: [{ field: 'contentclass', values: ['sts_listitem_genericlist'] }]
    },
    {
        // Folders share their content type id prefix with document sets and OneNote notebooks.
        key: 'folder',
        locKey: 'Folder',
        icon: 'Folder',
        kql: 'contenttypeid:0x0120* AND NOT contenttypeid:0x0120D520* AND NOT contenttypeid:0x012000C9* AND NOT htmlfiletype:"OneNote.Notebook"',
        buckets: [{ field: 'contenttypeid', prefix: ['0x0120'], excludePrefix: ['0x0120D520', '0x012000C9'] }]
    },
    {
        key: 'documentset',
        locKey: 'DocumentSet',
        icon: 'docset',
        kql: 'contenttypeid:0x0120D520* AND IsDocument:0',
        buckets: [{ field: 'contenttypeid', prefix: ['0x0120D520'] }]
    }
];

/**
 * The managed properties that must be requested as refiners to build the 'Type' filter values
 */
export const TypeRefinementFields: string[] = Array.from(new Set(TypeCategories.reduce((fields: string[], category) => {
    return fields.concat(category.buckets.map(bucket => bucket.field));
}, [])));

/**
 * Numeric fields and their refiner settings. They are requested with fixed intervals, because the
 * automatic intervals differ per response (`2 up to 5`, `5 and up`) and their labels are localized.
 * An interval covers everything below the first threshold, everything between two thresholds, and
 * everything above the last threshold, so the thresholds put each value in its own bucket.
 *
 * Only the parameters of the refiner specification are used: deephits, discretize, sort, filter and
 * cutoff. Anything else makes the whole specification fail to parse.
 */
// Recognizes the lower bound of a numeric refinement token (ex: 'range(2, max, to="le")').
const RANGE_LOWER_BOUND = /^range\(\s*(-?\d+)/i;

const NUMERIC_TYPE_BUCKETS: { [field: string]: string } = {
    // 0 = page, 1 = drafted news, 2 = published news
    'promotedstate': 'discretize=manual/1/2/3'
};

/**
 * Builds the `Refiners` value that reads the buckets the 'Type' categories are made of.
 *
 * A large bucket limit and a deep hit count are needed to avoid truncation, because a single category
 * sums many buckets (there are far more than a few dozen file extensions in a tenant).
 *
 * @param bucketLimit The maximum number of buckets returned per managed property
 * @param deepHits The number of documents the refinement is computed over
 * @param selectedKeys Selected Type category keys, or none to request all Type refiners
 */
export function buildTypeRefiners(bucketLimit: number, deepHits: number, selectedKeys: string[] = []): string {
    const categories = selectedKeys.map(key => getTypeCategory(key));
    const selectedFields = selectedKeys.map((key, index) => {
        const category = categories[index];
        if (category) {
            return category.buckets.map(bucket => bucket.field);
        }
        const isKnownFileType = key.startsWith('filetype:') && key.length > 'filetype:'.length;
        return isKnownFileType ? ['filetype'] : undefined;
    });
    const fields = selectedFields.length > 0 && selectedFields.every(Boolean)
        ? Array.from(new Set(selectedFields.flat()))
        : TypeRefinementFields;

    if (categories.some(category => category?.key === 'page') && !fields.includes('promotedstate')) {
        fields.push('promotedstate');
    }

    return fields.map(field => NUMERIC_TYPE_BUCKETS[field]
        ? `${field}(${NUMERIC_TYPE_BUCKETS[field]},deephits=${deepHits})`
        : `${field}(filter=${bucketLimit}/0/*,deephits=${deepHits})`)
        .join(',');
}

/**
 * The category with the given key, `undefined` when the key is unknown
 */
export function getTypeCategory(key: string): ITypeCategoryDefinition | undefined {
    return TypeCategories.find(category => category.key === key);
}

export function compareTypeFilterValues(
    left: { name: string; count?: number; hideCount?: boolean },
    right: { name: string; count?: number; hideCount?: boolean },
    sortBy: FilterSortType = FilterSortType.ByCount,
    sortDirection: FilterSortDirection = sortBy === FilterSortType.ByName ? FilterSortDirection.Ascending : FilterSortDirection.Descending
): number {
    if (sortBy === FilterSortType.ByName) {
        const byName = left.name.localeCompare(right.name);
        return sortDirection === FilterSortDirection.Descending ? -byName : byName;
    }

    if ((left.hideCount || left.count === undefined) && !right.hideCount && right.count !== undefined) {
        return 1;
    }
    if ((right.hideCount || right.count === undefined) && !left.hideCount && left.count !== undefined) {
        return -1;
    }
    const byCount = (left.count ?? 0) - (right.count ?? 0);
    return (sortDirection === FilterSortDirection.Descending ? -byCount : byCount) || left.name.localeCompare(right.name);
}

/**
 * Tells whether a refinement bucket belongs to the given category
 */
function isBucketInCategory(bucketName: string, bucket: IDataFilterResultValue, category: ITypeCategoryDefinition): boolean {
    const value = (`${bucket?.name}` || '').toLowerCase();
    const token = (`${bucket?.value}` || '').toLowerCase();
    if (!value && !token) {
        return false;
    }

    return category.buckets.some(categoryBucket => {
        if (categoryBucket.field.toLowerCase() !== bucketName.toLowerCase()) {
            return false;
        }

        const excluded = (categoryBucket.excludePrefix || []).some(prefix => value.startsWith(prefix.toLowerCase()));
        if (excluded) {
            return false;
        }

        // Numeric buckets are recognized by the lower bound of their refinement token
        // (ex: `range(2, max, to="le")` starts at 2), because their labels are localized.
        if (categoryBucket.rangeFrom !== undefined) {
            const lowerBound = Number(RANGE_LOWER_BOUND.exec(token)?.[1]);
            return Number.isFinite(lowerBound) && lowerBound === categoryBucket.rangeFrom;
        }

        const exact = (categoryBucket.values || []).some(candidate => {
            if (candidate.toLowerCase() === value) {
                return true;
            }

            // Numeric refiners can report the same value with a decimal part (`2.000000`), so numbers
            // are compared by value and not by text.
            const asNumber = Number(value);
            const candidateAsNumber = Number(candidate);
            return value.length > 0 && Number.isFinite(asNumber) && Number.isFinite(candidateAsNumber) && asNumber === candidateAsNumber;
        });
        const prefixed = (categoryBucket.prefix || []).some(prefix => value.startsWith(prefix.toLowerCase()));
        return exact || prefixed;
    });
}

/**
 * Merges the refinement buckets of all managed properties behind the 'Type' filter into a single
 * filter with one value per category, so the UX shows categories instead of raw file extensions and
 * content classes.
 *
 * The counts follow the query that was sent, which is the same rule every other refiner follows: when
 * a category is selected, the buckets of the remaining categories shrink or disappear.
 *
 * @param refinementResults The refinement results returned by the search API
 * @param categoryNames The localized category names, keyed by the category `locKey`
 * @param filterName The name given to the 'Type' filter in the Web Part configuration
 * @returns The synthetic 'Type' filter, `undefined` when the response holds no matching bucket
 */
export function buildTypeFilterResult(refinementResults: IDataFilterResult[], categoryNames: { [key: string]: string }, filterName: string): IDataFilterResult | undefined {
    const results = refinementResults || [];
    const values: (IDataFilterResultValue & { hideCount?: boolean })[] = [];
    const promotedPageCount = results
        .filter(result => (result.filterName || '').toLowerCase() === 'promotedstate')
        .reduce((total, result) => total + (result.values || []).reduce((sum, value) => {
            const lowerBound = Number(RANGE_LOWER_BOUND.exec(`${value.value ?? ''}`)?.[1]);
            return sum + (lowerBound === 1 || lowerBound === 2 ? value.count || 0 : 0);
        }, 0), 0);

    TypeCategories.forEach(category => {
        let count = 0;
        let matched = false;

        results.forEach(result => {
            (result.values || []).forEach(resultValue => {
                if (resultValue.count !== 0 && isBucketInCategory(result.filterName, resultValue, category)) {
                    matched = true;
                    count += resultValue.count || 0;
                }
            });
        });

        if (category.key === 'page' && matched) {
            count = Math.max(0, count - promotedPageCount);
            matched = count > 0;
        }

        if (matched) {
            values.push({
                name: categoryNames[category.locKey] || category.locKey,
                value: category.key,
                // This refiner also contains documents, so it cannot count only document sets.
                count: category.key === 'documentset' ? 0 : count,
                ...(category.key === 'documentset' ? { hideCount: true } : {}),
                kql: category.kql,
                icon: category.icon
            });
        }
    });

    const unmatchedFileTypes = new Map<string, IDataFilterResultValue>();
    results.filter(result => (result.filterName || '').toLowerCase() === 'filetype').forEach(result => {
        (result.values || []).forEach(bucket => {
            const extension = `${bucket.name ?? ''}`.trim().toLowerCase();
            if (!extension) {
                console.warn('[PnP Modern Search][Type filter] A FileType refinement value has no name.');
                return;
            }
            if (bucket.count === 0 || TypeCategories.some(category => isBucketInCategory('filetype', { ...bucket, name: extension }, category))) {
                return;
            }

            const existing = unmatchedFileTypes.get(extension);
            if (existing) {
                existing.count += bucket.count || 0;
            } else {
                unmatchedFileTypes.set(extension, {
                    name: extension.toUpperCase(),
                    value: `filetype:${extension}`,
                    count: bucket.count || 0,
                    kql: `filetype:${StringHelper.quoteStringRefinementValue(extension)}`,
                    icon: 'Document'
                });
            }
        });
    });
    values.push(...Array.from(unmatchedFileTypes.values()));

    if (values.length === 0) {
        return undefined;
    }

    return {
        filterName,
        values
    };
}
