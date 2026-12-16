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
            count: 4, kql: 'filetype:csv OR filetype:log OR filetype:rtf OR filetype:txt OR filetype:vtt'
        });
    });

    it('groups the requested file extensions and keeps other formats separate', () => {
        const result = buildTypeFilterResult([refinement('filetype', [
            ['csv', 2], ['vtt', 3], ['bat', 5], ['cpp', 7], ['cab', 11], ['mht', 13],
            ['mhtml', 17], ['loop', 19], ['fluid', 23], ['note', 1], ['url', 29], ['dll', 31], ['pdb', 37], ['xps', 41]
        ])], categoryNames, 'Type');

        expect(result.values.find(value => value.value === 'text').count).toBe(5);
        expect(result.values.find(value => value.value === 'code').count).toBe(12);
        expect(result.values.find(value => value.value === 'archive').count).toBe(11);
        expect(result.values.find(value => value.value === 'webpage').count).toBe(30);
        expect(result.values.find(value => value.value === 'loop')).toMatchObject({
            name: 'Loop', count: 43, icon: 'loop', kql: 'filetype:fluid OR filetype:loop OR filetype:note'
        });
        expect(result.values.find(value => value.value === 'sharepointlink')).toMatchObject({
            name: 'SharePointLink', count: 29, icon: 'url', kql: 'filetype:url'
        });
        expect(result.values.filter(value => value.value.startsWith('filetype:')).map(value => value.name))
            .toEqual(['DLL', 'PDB', 'XPS']);
    });

    it('groups OneNote parts with other OneNote files', () => {
        const result = buildTypeFilterResult([refinement('filetype', [
            ['one', 2], ['ONEPART', 3], ['onetoc2', 4], ['ms-one-stub', 1]
        ])], categoryNames, 'Type');

        expect(result.values).toEqual([expect.objectContaining({
            name: 'OneNote', value: 'onenote', count: 10,
            kql: expect.stringContaining('filetype:onepart')
        })]);
    });

    it('groups common image, media, archive and Office formats from the long tail', () => {
        const result = buildTypeFilterResult([refinement('filetype', [
            ['avif', 2], ['cr2', 3], ['jfif', 5], ['aac', 7], ['flv', 11], ['bz2', 13],
            ['xltx', 17], ['potm', 19], ['docb', 23]
        ])], categoryNames, 'Type');

        expect(result.values.find(value => value.value === 'image').count).toBe(10);
        expect(result.values.find(value => value.value === 'audio').count).toBe(7);
        expect(result.values.find(value => value.value === 'video').count).toBe(11);
        expect(result.values.find(value => value.value === 'archive').count).toBe(13);
        expect(result.values.find(value => value.value === 'excel').count).toBe(17);
        expect(result.values.find(value => value.value === 'powerpoint').count).toBe(19);
        expect(result.values.find(value => value.value === 'word').count).toBe(23);
    });

    it('excludes the content types listed as exceptions of a category', () => {
        const filters = [
            refinement('contenttypeid', [['0x012000D3', 4], ['0x0120D52000ABC', 3], ['0x012000C9', 1]])
        ];

        const result = buildTypeFilterResult(filters, categoryNames, 'Type');

        expect(result.values.filter(value => value.value === 'folder')[0].count).toBe(4);
        const documentSet = result.values.filter(value => value.value === 'documentset')[0];
        expect(documentSet.count).toBe(0);
        expect(() => documentSet.count.toLocaleString()).not.toThrow();
        expect(documentSet).toHaveProperty('hideCount', true);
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

    it('offers unmatched file extensions individually and combines case variants', () => {
        const result = buildTypeFilterResult([
            refinement('filetype', [['xyz', 3], ['XYZ', 2], ['docx', 4], ['x-custom', 1], ['empty', 0]]),
            refinement('contentclass', [['xyz', 7]])
        ], categoryNames, 'Type');

        expect(result.values.find(value => value.value === 'filetype:xyz')).toEqual({
            name: 'XYZ', value: 'filetype:xyz', count: 5, icon: 'Document', kql: 'filetype:"xyz"'
        });
        expect(result.values.find(value => value.value === 'filetype:x-custom').kql).toBe('filetype:"x-custom"');
        expect(result.values.find(value => value.value === 'word').count).toBe(4);
        expect(result.values.find(value => value.value === 'filetype:docx')).toBeUndefined();
        expect(result.values.find(value => value.value === 'filetype:empty')).toBeUndefined();
    });

    it('quotes unmatched file types when constructing KQL', () => {
        const result = buildTypeFilterResult([refinement('filetype', [['a"b\\c', 3]])], categoryNames, 'Type');
        expect(result.values[0].kql).toBe('filetype:"a\\"b\\\\c"');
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
                (bucket.values || []).forEach(value => {
                    expect(category.kql).toEqual(expect.stringContaining(
                        value.includes('-') ? `${bucket.field}:"${value}"` : `${bucket.field}:${value}`
                    ));
                });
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
        expect(buildTypeRefiners(10, 20, ['filetype:xyz'])).toBe('filetype(filter=10/0/*,deephits=20)');
        expect(refinerTokens(buildTypeRefiners(10, 20, ['filetype:xyz', 'list']))).toEqual([
            'filetype(filter=10/0/*,deephits=20)',
            'contentclass(filter=10/0/*,deephits=20)'
        ]);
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
