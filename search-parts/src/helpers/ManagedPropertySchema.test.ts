import { getRefinableSchemaOptions, checkSortSchemaOptions } from './ManagedPropertySchema';

describe('refiner schema options', () => {
    it('returns the schema properties marked refinable without status markers', () => {
        const options = getRefinableSchemaOptions();
        const keys = options.map(option => option.key);

        expect(keys).toContain('RefinableString00');
        expect(keys).toContain('Created');
        expect(keys).not.toContain('Author');
        expect(options.length).toBeGreaterThan(100);
        expect(options.every(option => option.data === undefined)).toBe(true);
    });

    describe('sort schema checks', () => {
        it('shows only sortable properties, excluding unchecked expressions and matching names case-insensitively', () => {
            const options = [
                { key: 'aUtHoR', text: 'Author' },
                { key: 'FileType', text: 'FileType' },
                { key: 'AuthorOWSUSER', text: 'AuthorOWSUSER' },
                { key: '{QueryString.sort}', text: '{QueryString.sort}' },
                { key: '[rank]', text: '[rank]' }
            ];
            expect(checkSortSchemaOptions(options)).toEqual([
                { ...options[0], data: 'verified' }
            ]);
            expect(options[0]).not.toHaveProperty('data');
        });

        it('checks properties beyond 100 and excludes disabled options', () => {
            const options = [
                ...Array.from({ length: 100 }, (_, index) => ({ key: `Unknown${index}`, text: `Unknown${index}` })),
                { key: 'Created', text: 'Created', disabled: true },
                { key: 'Author', text: 'Author' }
            ];
            expect(checkSortSchemaOptions(options)).toEqual([{ key: 'Author', text: 'Author', data: 'verified' }]);
        });
    });

});
