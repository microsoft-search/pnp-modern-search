import { IDataFilterResult, IDataFilterResultValue } from '@pnp/modern-search-extensibility';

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
     * A file extension rendered with the Fluent UI file type icons (ex: 'docx'), or the name of a
     * Fluent UI icon (ex: 'Home')
     */
    icon: string;

    /**
     * The KQL clause applied when the category is selected. The clause is added to the query and not
     * to the refinement filters, so it can use the operators and wildcards the refinement filter
     * syntax (FQL) does not support, and the same clause works for every data source that reads the
     * selected filters as KQL.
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
 * Every category lists the refinement buckets it is counted from, so the numbers shown match the
 * content the KQL clause selects. Categories can overlap on purpose: a page is also a list item, and
 * SharePoint's own refiners behave the same way.
 */
export const TypeCategories: ITypeCategoryDefinition[] = [
    {
        key: 'word',
        locKey: 'Word',
        icon: 'docx',
        kql: 'filetype:doc OR filetype:docm OR filetype:docx OR filetype:dot OR filetype:dotm OR filetype:dotx',
        buckets: [{ field: 'filetype', values: ['doc', 'docm', 'docx', 'dot', 'dotm', 'dotx'] }]
    },
    {
        key: 'excel',
        locKey: 'Excel',
        icon: 'xlsx',
        kql: 'filetype:xls OR filetype:xlsb OR filetype:xlsm OR filetype:xlsx OR filetype:xltm OR filetype:xlam',
        buckets: [{ field: 'filetype', values: ['xls', 'xlsb', 'xlsm', 'xlsx', 'xltm', 'xlam'] }]
    },
    {
        key: 'powerpoint',
        locKey: 'PowerPoint',
        icon: 'pptx',
        kql: 'filetype:potx OR filetype:ppsx OR filetype:ppt OR filetype:pptm OR filetype:pptx',
        buckets: [{ field: 'filetype', values: ['potx', 'ppsx', 'ppt', 'pptm', 'pptx'] }]
    },
    {
        key: 'onenote',
        locKey: 'OneNote',
        icon: 'one',
        kql: 'filetype:one OR filetype:onepkg OR filetype:onetoc OR filetype:onetoc2',
        buckets: [{ field: 'filetype', values: ['one', 'onepkg', 'onetoc', 'onetoc2'] }]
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
        kql: 'filetype:bmp OR filetype:gif OR filetype:heic OR filetype:heif OR filetype:ico OR filetype:jpeg OR filetype:jpe OR filetype:jpg OR filetype:png OR filetype:svg OR filetype:tif OR filetype:tiff OR filetype:webp',
        buckets: [{ field: 'filetype', values: ['bmp', 'gif', 'heic', 'heif', 'ico', 'jpeg', 'jpe', 'jpg', 'png', 'svg', 'tif', 'tiff', 'webp'] }]
    },
    {
        key: 'video',
        locKey: 'Video',
        icon: 'Video',
        kql: 'filetype:3gp OR filetype:asf OR filetype:avi OR filetype:m2ts OR filetype:m4v OR filetype:mkv OR filetype:mov OR filetype:mp4 OR filetype:mts OR filetype:ts OR filetype:webm OR filetype:wmv',
        buckets: [{ field: 'filetype', values: ['3gp', 'asf', 'avi', 'm2ts', 'm4v', 'mkv', 'mov', 'mp4', 'mts', 'ts', 'webm', 'wmv'] }]
    },
    {
        key: 'audio',
        locKey: 'Audio',
        icon: 'MusicInCollection',
        kql: 'filetype:m4a OR filetype:mp3 OR filetype:wav OR filetype:wma',
        buckets: [{ field: 'filetype', values: ['m4a', 'mp3', 'wav', 'wma'] }]
    },
    {
        key: 'archive',
        locKey: 'Archive',
        icon: 'ZipFolder',
        kql: 'filetype:7z OR filetype:gz OR filetype:rar OR filetype:tar OR filetype:zip',
        buckets: [{ field: 'filetype', values: ['7z', 'gz', 'rar', 'tar', 'zip'] }]
    },
    {
        key: 'email',
        locKey: 'Email',
        icon: 'Mail',
        kql: 'filetype:eml OR filetype:msg OR filetype:oft',
        buckets: [{ field: 'filetype', values: ['eml', 'msg', 'oft'] }]
    },
    {
        key: 'design',
        locKey: 'Design',
        icon: 'Design',
        kql: 'filetype:ai OR filetype:dwg OR filetype:obj OR filetype:psd OR filetype:sketch OR filetype:stl OR filetype:vsd OR filetype:vsdx',
        buckets: [{ field: 'filetype', values: ['ai', 'dwg', 'obj', 'psd', 'sketch', 'stl', 'vsd', 'vsdx'] }]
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
        kql: 'filetype:log OR filetype:md OR filetype:markdown OR filetype:rtf OR filetype:txt',
        buckets: [{ field: 'filetype', values: ['log', 'md', 'markdown', 'rtf', 'txt'] }]
    },
    {
        key: 'code',
        locKey: 'Code',
        icon: 'Code',
        kql: 'filetype:cs OR filetype:css OR filetype:java OR filetype:js OR filetype:json OR filetype:jsx OR filetype:ps1 OR filetype:py OR filetype:sh OR filetype:sql OR filetype:ts OR filetype:tsx OR filetype:vb OR filetype:xml OR filetype:yaml OR filetype:yml',
        buckets: [{ field: 'filetype', values: ['cs', 'css', 'java', 'js', 'json', 'jsx', 'ps1', 'py', 'sh', 'sql', 'ts', 'tsx', 'vb', 'xml', 'yaml', 'yml'] }]
    },
    {
        key: 'webpage',
        locKey: 'WebPage',
        icon: 'Globe',
        kql: 'filetype:htm OR filetype:html OR filetype:xhtml',
        buckets: [{ field: 'filetype', values: ['htm', 'html', 'xhtml'] }]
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
        icon: 'Page',
        kql: 'filetype:aspx ANDNOT contentclass:sts_list ANDNOT contentclass:sts_list_documentlibrary',
        buckets: [{ field: 'filetype', values: ['aspx'] }]
    },
    {
        key: 'news',
        locKey: 'News',
        icon: 'News',
        kql: 'promotedstate:2',
        buckets: [{ field: 'promotedstate', values: ['2'] }]
    },
    {
        key: 'list',
        locKey: 'List',
        icon: 'List',
        kql: 'contentclass:sts_list* ANDNOT contentclass:sts_listitem*',
        buckets: [{ field: 'contentclass', prefix: ['sts_list'], excludePrefix: ['sts_listitem'] }]
    },
    {
        key: 'listitem',
        locKey: 'ListItem',
        icon: 'BulletedList',
        kql: 'contentclass:sts_listitem*',
        buckets: [{ field: 'contentclass', prefix: ['sts_listitem'] }]
    },
    {
        // Folders share their content type id prefix with document sets and OneNote notebooks,
        // which are reported by their own categories instead.
        key: 'folder',
        locKey: 'Folder',
        icon: 'Folder',
        kql: 'contenttypeid:0x0120* ANDNOT contenttypeid:0x0120D520* ANDNOT contenttypeid:0x012000C9*',
        buckets: [{ field: 'contenttypeid', prefix: ['0x0120'], excludePrefix: ['0x0120D520', '0x012000C9'] }]
    },
    {
        key: 'documentset',
        locKey: 'DocumentSet',
        icon: 'Folder',
        kql: 'contenttypeid:0x0120D520*',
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
 * The category with the given key, `undefined` when the key is unknown
 */
export function getTypeCategory(key: string): ITypeCategoryDefinition | undefined {
    return TypeCategories.filter(category => category.key === key)[0];
}

/**
 * Tells whether a refinement bucket belongs to the given category
 */
function isBucketInCategory(bucketName: string, bucketValue: string, category: ITypeCategoryDefinition): boolean {
    const value = (bucketValue || '').toLowerCase();
    if (!value) {
        return false;
    }

    return category.buckets.some(bucket => {
        if (bucket.field.toLowerCase() !== bucketName.toLowerCase()) {
            return false;
        }

        const excluded = (bucket.excludePrefix || []).some(prefix => value.startsWith(prefix.toLowerCase()));
        if (excluded) {
            return false;
        }

        const exact = (bucket.values || []).some(candidate => candidate.toLowerCase() === value);
        const prefixed = (bucket.prefix || []).some(prefix => value.startsWith(prefix.toLowerCase()));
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
    const values: IDataFilterResultValue[] = [];

    TypeCategories.forEach(category => {
        let count = 0;
        let matched = false;

        results.forEach(result => {
            (result.values || []).forEach(resultValue => {
                if (isBucketInCategory(result.filterName, `${resultValue.name}`, category)) {
                    matched = true;
                    count += resultValue.count || 0;
                }
            });
        });

        if (matched) {
            values.push({
                name: categoryNames[category.locKey] || category.locKey,
                value: category.key,
                count,
                kql: category.kql,
                icon: category.icon
            });
        }
    });

    if (values.length === 0) {
        return undefined;
    }

    return {
        filterName,
        values
    };
}
