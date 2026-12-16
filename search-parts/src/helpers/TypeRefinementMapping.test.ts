jest.mock('@pnp/modern-search-extensibility', () => ({}));

import type { IDataFilterResult } from '@pnp/modern-search-extensibility';
import { FileTypeIconMap } from '@fluentui/react-file-type-icons';
import { buildTypeFilterResult, buildTypeRefiners, TypeRefinementFields, TypeCategories, getTypeCategory } from './TypeRefinementMapping';

const categoryNames = TypeCategories.reduce((names: { [key: string]: string }, category) => {
    names[category.locKey] = category.locKey;
    return names;
}, {});

const refinement = (filterName: string, values: [string, number, string?][]): IDataFilterResult => ({
    filterName,
    values: values.map(([name, count, token]) => ({ name, value: token || name, count }))
});

describe('TypeRefinementMapping', () => {
    it('requests every managed property a category is counted from', () => {
        TypeCategories.forEach(category => {
            category.buckets.forEach(bucket => {
                expect(TypeRefinementFields).toContain(bucket.field);
            });
        });
    });

    it('merges the file extensions of a category into one value', () => {
        const filters = [
            refinement('filetype', [['docx', 10], ['doc', 5], ['pdf', 7]]),
            refinement('contentclass', [['sts_web', 2]])
        ];

        const result = buildTypeFilterResult(filters, categoryNames, 'ContentType');

        const word = result.values.filter(value => value.value === 'word')[0];
        expect(word.count).toBe(15);
        expect(word.name).toBe('Word');
        expect(word.icon).toBe('docx');
        expect(word.kql).toContain('filetype:docx');
        expect(result.filterName).toBe('ContentType');

        expect(result.values.filter(value => value.value === 'site')[0].count).toBe(2);
    });

    it('groups Visio drawings and templates separately from design files', () => {
        const result = buildTypeFilterResult([refinement('filetype', [
            ['vsd', 2], ['vsdx', 3], ['vstx', 4], ['vssm', 5], ['dwg', 6]
        ])], categoryNames, 'Type');
        const visio = result.values.find(value => value.value === 'visio');
        const design = result.values.find(value => value.value === 'design');

        expect(visio.count).toBe(14);
        expect(visio.icon).toBe('vsdx');
        expect(visio.kql).toContain('filetype:vstx');
        expect(design.count).toBe(6);
        expect(design.kql).not.toContain('filetype:vsd');
    });

    it('groups Markdown separately from other text files', () => {
        const result = buildTypeFilterResult([refinement('filetype', [
            ['md', 2], ['markdown', 3], ['txt', 4]
        ])], categoryNames, 'Type');

        expect(result.values.find(value => value.value === 'markdown')).toMatchObject({
            name: 'Markdown', count: 5, icon: 'MarkDownLanguage', kql: 'filetype:md OR filetype:markdown'
        });
        expect(result.values.find(value => value.value === 'text')).toMatchObject({
            count: 4, kql: 'filetype:log OR filetype:rtf OR filetype:txt'
        });
    });

    it('excludes the content types listed as exceptions of a category', () => {
        const filters = [
            refinement('contenttypeid', [['0x012000D3', 4], ['0x0120D52000ABC', 3], ['0x012000C9', 1]])
        ];

        const result = buildTypeFilterResult(filters, categoryNames, 'Type');

        expect(result.values.filter(value => value.value === 'folder')[0].count).toBe(4);
        const documentSet = result.values.filter(value => value.value === 'documentset')[0];
        expect(documentSet.count).toBeUndefined();
        expect(documentSet.kql).toBe('contenttypeid:0x0120D520* AND IsDocument:0');
    });

    it('uses KQL negation for folder and page exclusions', () => {
        expect(getTypeCategory('folder').kql).toBe('contenttypeid:0x0120* AND NOT contenttypeid:0x0120D520* AND NOT contenttypeid:0x012000C9* AND NOT htmlfiletype:"OneNote.Notebook"');
        expect(getTypeCategory('page').kql).toBe('filetype:aspx AND NOT contentclass:sts_list AND NOT contentclass:sts_list_documentlibrary AND NOT (promotedstate:2 OR promotedstate:1)');
    });

    it('counts and filters only generic lists and list items', () => {
        const filters = [refinement('contentclass', [
            ['STS_List_GenericList', 3],
            ['STS_ListItem_GenericList', 5],
            ['STS_List_DocumentLibrary', 11],
            ['STS_ListItem_DocumentLibrary', 13],
            ['STS_ListItem_Events', 17]
        ])];

        const result = buildTypeFilterResult(filters, categoryNames, 'Type');
        const list = result.values.filter(value => value.value === 'list')[0];
        const item = result.values.filter(value => value.value === 'listitem')[0];

        expect(list.count).toBe(3);
        expect(list.kql).toBe('contentclass:sts_list_genericlist');
        expect(item.count).toBe(5);
        expect(item.kql).toBe('contentclass:sts_listitem_genericlist');
        expect(buildTypeFilterResult([refinement('contentclass', [
            ['STS_List_DocumentLibrary', 11],
            ['STS_ListItem_DocumentLibrary', 13]
        ])], categoryNames, 'Type')).toBeUndefined();
    });

    it('lists a category once, and only when the response holds one of its values', () => {
        const result = buildTypeFilterResult([refinement('filetype', [['PDF', 3], ['pdf', 2]])], categoryNames, 'Type');

        expect(result.values.map(value => value.value)).toEqual(['pdf']);
        expect(result.values[0].count).toBe(5);
    });

    it('returns no filter when the response holds no value of any category', () => {
        const result = buildTypeFilterResult([refinement('filetype', [['xyz', 3]])], categoryNames, 'Type');

        expect(result).toBeUndefined();
    });

    it('falls back to the key when a category name is not localized', () => {
        const result = buildTypeFilterResult([refinement('filetype', [['pdf', 1]])], {}, 'Type');

        expect(result.values[0].name).toBe('Pdf');
    });

    it('uses the name of a known category', () => {
        expect(getTypeCategory('news').kql).toBe('promotedstate:1 OR promotedstate:2');
        expect(getTypeCategory('unknown')).toBeUndefined();
    });

    it('counts published and draft news from the numeric buckets', () => {
        // The intervals requested for the numeric property put each value in its own bucket, and the
        // labels are localized, so the buckets are recognized by their refinement tokens.
        const filters = [
            refinement('promotedstate', [
                ['Less than 1', 500, 'range(min, 1)'],
                ['1 up to 2', 7, 'range(1, 2)'],
                ['2 and up', 42, 'range(2, max, to="le")']
            ])
        ];

        const result = buildTypeFilterResult(filters, categoryNames, 'Type');

        expect(result.values.filter(value => value.value === 'news')[0].count).toBe(49);
    });

    it('subtracts news and news drafts from Page, leaving Site unchanged', () => {
        const result = buildTypeFilterResult([
            refinement('filetype', [['aspx', 12]]),
            refinement('contentclass', [['sts_web', 3]]),
            refinement('promotedstate', [
                ['1 up to 2', 2, 'range(1, 2)'],
                ['2 up to 3', 4, 'range(2, 3)'],
                ['3 and up', 1, 'range(3, max)']
            ])
        ], categoryNames, 'Type');

        expect(result.values.find(value => value.value === 'page').count).toBe(6);
        expect(result.values.find(value => value.value === 'news').count).toBe(6);
        expect(result.values.find(value => value.value === 'site').count).toBe(3);
    });

    it('omits Page when all aspx results are news or news drafts', () => {
        const result = buildTypeFilterResult([
            refinement('filetype', [['aspx', 6]]),
            refinement('contentclass', [['sts_web', 1]]),
            refinement('promotedstate', [
                ['1 up to 2', 2, 'range(1, 2)'],
                ['2 up to 3', 4, 'range(2, 3)']
            ])
        ], categoryNames, 'Type');

        expect(result.values.map(value => value.value)).toEqual(['site', 'news']);
    });

    it('offers News when the only results are news drafts', () => {
        const result = buildTypeFilterResult([
            refinement('filetype', [['aspx', 2]]),
            refinement('promotedstate', [['1 up to 2', 2, 'range(1, 2)']])
        ], categoryNames, 'Type');

        expect(result.values.map(value => value.value)).toEqual(['news']);
        expect(result.values[0].count).toBe(2);
        expect(result.values[0].kql).toBe('promotedstate:1 OR promotedstate:2');
    });

    it('does not show categories whose refinement buckets have zero results', () => {
        const result = buildTypeFilterResult([
            refinement('filetype', [['vsdx', 3]]),
            refinement('promotedstate', [['2 and up', 0, 'range(2, max, to="le")']])
        ], categoryNames, 'Type');

        expect(result.values.map(value => value.value)).toEqual(['visio']);
        expect(buildTypeFilterResult([
            refinement('promotedstate', [['2 and up', 0, 'range(2, max, to="le")']])
        ], categoryNames, 'Type')).toBeUndefined();
    });

    it('names an icon Fluent UI can render', () => {
        const extensions: string[] = Object.keys(FileTypeIconMap).reduce((all: string[], name: string) => all.concat(FileTypeIconMap[name].extensions || []), []);

        TypeCategories.forEach(category => {
            // An extension is rendered with the file type icons of the installed Fluent UI version.
            // Anything else is a name of the MDL2 icon font, written like the names of its icon set.
            const isFileTypeIcon = extensions.indexOf(category.icon.toLowerCase()) !== -1;
            const isIconFontName = /^[A-Z][A-Za-z0-9]*$/.test(category.icon);
            expect(isFileTypeIcon || isIconFontName || ['docset', 'splist', 'listitem', 'sponews'].includes(category.icon)).toBe(true);
        });
    });

    it('sends a clause that covers every value the category is counted from', () => {
        TypeCategories.forEach(category => {
            category.buckets.forEach(bucket => {
                (bucket.values || []).forEach(value => expect(category.kql).toContain(`${bucket.field}:${value}`));
                (bucket.prefix || []).forEach(prefix => expect(category.kql).toContain(`${bucket.field}:${prefix}*`));
                (bucket.excludePrefix || []).forEach(prefix => expect(category.kql).toContain(`${bucket.field}:${prefix}*`));
            });
        });
    });
});

describe('Type refiner request', () => {

    // Splits on the commas between refiners, keeping the commas inside the bucket settings
    const refinerTokens = (refiners: string) => refiners.split(/,(?![^(]*\))/);

    it('requests buckets for the properties with many values', () => {
        const tokens = refinerTokens(buildTypeRefiners(2000, 50000));

        expect(tokens).toContain('filetype(filter=2000/0/*,deephits=50000)');
        expect(tokens).toContain('contentclass(filter=2000/0/*,deephits=50000)');
    });

    it('requests fixed intervals for the numeric property', () => {
        const tokens = refinerTokens(buildTypeRefiners(2000, 50000));

        // Without fixed intervals, a numeric property is refined as automatic ranges like `2 up to 5`,
        // and the labels of those ranges are localized.
        expect(tokens).toContain('promotedstate(discretize=manual/1/2/3,deephits=50000)');
    });

    it('requests every property the categories are counted from', () => {
        const refiners = buildTypeRefiners(10, 20);

        TypeRefinementFields.forEach(field => expect(refiners).toContain(field));
    });

    it('requests only the fields needed for selected categories', () => {
        expect(buildTypeRefiners(10, 20, ['visio'])).toBe('filetype(filter=10/0/*,deephits=20)');
        expect(refinerTokens(buildTypeRefiners(10, 20, ['word', 'list', 'news']))).toEqual([
            'filetype(filter=10/0/*,deephits=20)',
            'contentclass(filter=10/0/*,deephits=20)',
            'promotedstate(discretize=manual/1/2/3,deephits=20)'
        ]);
        expect(buildTypeRefiners(10, 20, ['documentset'])).toBe('contenttypeid(filter=10/0/*,deephits=20)');
        expect(refinerTokens(buildTypeRefiners(10, 20, ['page']))).toEqual([
            'filetype(filter=10/0/*,deephits=20)',
            'promotedstate(discretize=manual/1/2/3,deephits=20)'
        ]);
    });

    it('requests all fields when no category is selected or a saved category is unknown', () => {
        expect(buildTypeRefiners(10, 20, [])).toBe(buildTypeRefiners(10, 20));
        expect(buildTypeRefiners(10, 20, ['word', 'unknown'])).toBe(buildTypeRefiners(10, 20));
    });
});
