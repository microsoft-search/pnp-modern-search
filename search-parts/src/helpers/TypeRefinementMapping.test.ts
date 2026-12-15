jest.mock('@pnp/modern-search-extensibility', () => ({}));

import type { IDataFilterResult } from '@pnp/modern-search-extensibility';
import { FileTypeIconMap } from '@fluentui/react-file-type-icons';
import { buildTypeFilterResult, TypeRefinementFields, TypeCategories, getTypeCategory } from './TypeRefinementMapping';

const categoryNames = TypeCategories.reduce((names: { [key: string]: string }, category) => {
    names[category.locKey] = category.locKey;
    return names;
}, {});

const refinement = (filterName: string, values: [string, number][]): IDataFilterResult => ({
    filterName,
    values: values.map(([name, count]) => ({ name, value: name, count }))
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

    it('excludes the content types listed as exceptions of a category', () => {
        const filters = [
            refinement('contenttypeid', [['0x012000D3', 4], ['0x0120D52000ABC', 3], ['0x012000C9', 1]])
        ];

        const result = buildTypeFilterResult(filters, categoryNames, 'Type');

        expect(result.values.filter(value => value.value === 'folder')[0].count).toBe(4);
        expect(result.values.filter(value => value.value === 'documentset')[0].count).toBe(3);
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
        expect(getTypeCategory('news').kql).toBe('promotedstate:2');
        expect(getTypeCategory('unknown')).toBeUndefined();
    });

    it('names an icon Fluent UI can render', () => {
        const extensions: string[] = Object.keys(FileTypeIconMap).reduce((all: string[], name: string) => all.concat(FileTypeIconMap[name].extensions || []), []);

        TypeCategories.forEach(category => {
            // An extension is rendered with the file type icons of the installed Fluent UI version.
            // Anything else is a name of the MDL2 icon font, written like the names of its icon set.
            const isFileTypeIcon = extensions.indexOf(category.icon.toLowerCase()) !== -1;
            const isIconFontName = /^[A-Z][A-Za-z0-9]*$/.test(category.icon);
            expect(isFileTypeIcon || isIconFontName).toBe(true);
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
