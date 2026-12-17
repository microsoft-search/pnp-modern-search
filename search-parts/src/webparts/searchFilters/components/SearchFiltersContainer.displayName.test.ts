jest.mock('../../../controls/TemplateRenderer/TemplateRenderer', () => ({}));
jest.mock('../../../components/StyledWebPartTitle', () => ({}));
jest.mock('SearchFiltersWebPartStrings', () => ({}), { virtual: true });
jest.mock('CommonStrings', () => ({}), { virtual: true });
jest.mock('@pnp/modern-search-extensibility', () => ({
    FilterSortType: { ByName: 'ByName', ByCount: 'ByCount' },
    FilterSortDirection: { Ascending: 'Ascending', Descending: 'Descending' }
}));
jest.mock('@microsoft/sp-core-library', () => ({ DisplayMode: { Edit: 2 } }));
jest.mock('../../../helpers/DataFilterHelper', () => ({
    DataFilterHelper: { getConfigurationForFilter: jest.fn() }
}));
jest.mock('../../../helpers/UrlHelper', () => ({ UrlHelper: {} }));
jest.mock('../../../layouts/AvailableTemplates', () => ({
    BuiltinFilterTemplates: {
        People: 'People',
        Type: 'Type'
    }
}));
jest.mock('@fluentui/react/lib/MessageBar', () => ({}));
jest.mock('../../../styles/Common.module.scss', () => ({}));
jest.mock('@microsoft/sp-lodash-subset', () => ({
    cloneDeep: require('lodash/cloneDeep'),
    sortBy: require('lodash/sortBy'),
    flatten: require('lodash/flatten'),
    isEqual: require('lodash/isEqual')
}));

import SearchFiltersContainer from './SearchFiltersContainer';
import { DataFilterHelper } from '../../../helpers/DataFilterHelper';
import * as typeRefinementMapping from '../../../helpers/TypeRefinementMapping';

describe('SearchFiltersContainer.resolveFilterDisplayName', () => {
    function createContainer(): SearchFiltersContainer {
        const container: SearchFiltersContainer = Object.create(SearchFiltersContainer.prototype);
        (container as any)._peopleDisplayNameByValue = new Map<string, string>();
        (container as any)._peopleDisplayNameByName = new Map<string, string>();
        (container as any)._resolvedDisplayNameCache = new Map<string, string>();
        return container;
    }

    // Issue #4981: localized taxonomy refiners carry the term label as name and an FQL expression as value
    it.each(['Initial', 'Closed', 'Infrastruktur', 'Økonomi', 'In progress'])('keeps the localized term label "%s" instead of the refinement expression', (label) => {
        const value = 'or(GP0|#8a7d788f-96d7-4b84-a005-0377dce115e1,L0|#08a7d788f-96d7-4b84-a005-0377dce115e1)';

        expect(createContainer()['resolveFilterDisplayName'](label, value)).toBe(label);
    });

    it('keeps the extension label instead of the Type fallback key, including restored selections', () => {
        const container = createContainer();
        expect(container['resolveFilterDisplayName']('XYZ', 'filetype:xyz')).toBe('filetype:xyz');
        expect(container['resolveFilterDisplayName']('XYZ', 'filetype:xyz', 'Type')).toBe('XYZ');
        expect(container['resolveFilterDisplayName']('filetype:xyz', 'filetype:xyz', 'Type')).toBe('XYZ');
        expect(container['resolveFilterDisplayName']('', 'filetype:xyz', 'Type')).toBe('XYZ');
    });

    it('displays the fallback label when building the Type filter', async () => {
        const container = createContainer();
        const configuration = { filterName: 'type', selectedTemplate: 'Type', isMulti: true };
        (container as any).props = { filtersConfiguration: [configuration], typeRefinementMapping };
        container.state = { submittedFilters: [], currentUiFilters: [] };
        jest.mocked(DataFilterHelper.getConfigurationForFilter).mockReturnValue(configuration as never);
        const available = { filterName: 'type', values: [
            { name: 'XYZ', value: 'filetype:xyz', count: 3, kql: 'filetype:"xyz"', icon: 'Document' }
        ] };

        const result = await container['buildFilterToDisplay'](available as never, [] as never, [configuration] as never);

        expect(result.values[0]).toEqual(expect.objectContaining({
            name: 'XYZ', value: 'filetype:xyz', kql: 'filetype:"xyz"'
        }));
    });

    it('restores a selected type value’s query and icon from the current refiners', () => {
        const container = createContainer();
        const selected = { name: 'Archive', value: 'archive', selected: true, selectedOnce: true, kql: '', icon: '' };
        const available = { name: 'Archive', value: 'archive', count: 10, kql: 'filetype:zip', icon: 'ZipFolder' };

        const result = container['mergeAvailableValueWithSelection'](available, [selected], new Map([['archive', 0]]));

        expect(result).toEqual(expect.objectContaining({
            selected: true,
            count: 10,
            kql: 'filetype:zip',
            icon: 'ZipFolder'
        }));
    });

    it('keeps type metadata when the selected chip is removed', () => {
        const container = createContainer();
        const current = [{ filterName: 'type', values: [{
            name: 'Archive', value: 'archive', selected: true, count: 10, kql: 'filetype:zip', icon: 'zip'
        }] }];
        const event = { filterName: 'type', filterValues: [{ name: 'Archive', value: 'archive', selected: false }] };
        const config = { isMulti: false };

        const result = container['mergeFilterValuesIntoUiFilters'](current as any, 0, event as any, config as any);

        expect(result[0].values[0]).toEqual(expect.objectContaining({
            selected: false, count: 10, kql: 'filetype:zip', icon: 'zip'
        }));
    });

    it.each([
        ['ByName', 'Ascending', ['documentset', 'pdf', 'word']],
        ['ByName', 'Descending', ['word', 'pdf', 'documentset']],
        ['ByCount', 'Ascending', ['pdf', 'word', 'documentset']],
        ['ByCount', 'Descending', ['word', 'pdf', 'documentset']]
    ])('keeps Type values sorted by %s %s while a multi-selection is pending', (sortBy, sortDirection, expected) => {
        const container = createContainer();
        (container as any).props = { filtersConfiguration: [{ filterName: 'type', sortBy, sortDirection }], typeRefinementMapping };
        const filters = [{ filterName: 'type', selectedTemplate: 'Type', values: [
            { name: 'PDF', value: 'pdf', count: 2, selected: true },
            { name: 'Word', value: 'word', count: 20, selected: false },
            { name: 'Document set', value: 'documentset', count: undefined, selected: false }
        ] }];

        container['updatePendingMultiFilterState'](filters as never, 'type', []);

        expect(filters[0].values.map(value => value.value)).toEqual(expected);
    });

    it.each([
        ['ByName', 'Ascending', ['archive', 'pdf', 'word']],
        ['ByName', 'Descending', ['word', 'pdf', 'archive']],
        ['ByCount', 'Ascending', ['pdf', 'word', 'archive']],
        ['ByCount', 'Descending', ['archive', 'word', 'pdf']]
    ])('sorts the merged Type list by %s %s before display', async (sortBy, sortDirection, expected) => {
        const container = createContainer();
        const configuration = { filterName: 'type', selectedTemplate: 'Type', isMulti: true, sortBy, sortDirection };
        (container as any).props = { filtersConfiguration: [configuration], typeRefinementMapping };
        container.state = { submittedFilters: [], currentUiFilters: [] };
        jest.mocked(DataFilterHelper.getConfigurationForFilter).mockReturnValue(configuration as never);
        const available = { filterName: 'type', values: [
            { name: 'Word', value: 'word', count: 20 },
            { name: 'Archive', value: 'archive', count: 30 },
            { name: 'PDF', value: 'pdf', count: 2 }
        ] };

        const result = await container['buildFilterToDisplay'](available as never, [] as never, [configuration] as never);

        expect(result.values.map(value => value.value)).toEqual(expected);
    });

    it('uses the configured name order after restoring a selected value with no count', async () => {
        const container = createContainer();
        const configuration = { filterName: 'type', selectedTemplate: 'Type', isMulti: true, sortBy: 'ByName', sortDirection: 'Ascending' };
        (container as any).props = { filtersConfiguration: [configuration], typeRefinementMapping };
        container.state = { submittedFilters: [], currentUiFilters: [] };
        jest.mocked(DataFilterHelper.getConfigurationForFilter).mockReturnValue(configuration as never);
        const available = { filterName: 'type', values: [
            { name: 'Word', value: 'word', count: 20 },
            { name: 'PDF', value: 'pdf', count: 2 }
        ] };
        const selected = [{ filterName: 'type', values: [
            { name: 'Document set', value: 'documentset', selected: true, count: 10 }
        ] }];

        const result = await container['buildFilterToDisplay'](available as never, selected as never, [configuration] as never);

        expect(result.values.map(value => value.value)).toEqual(['documentset', 'pdf', 'word']);
        expect(result.values[0]).toMatchObject({ count: 0, hideCount: true });
    });
});
