jest.mock('../../common/BaseWebPart', () => ({ BaseWebPart: class {} }));
jest.mock('../../services/dynamicDataService/DynamicDataService', () => ({}));
jest.mock('../../controls/PropertyPaneAsyncCombo/components/AsyncCombo', () => ({ AsyncCombo: () => null }));
jest.mock('../../controls/PropertyPaneAsyncCombo/PropertyPaneAsyncCombo', () => ({}));
jest.mock('../../layouts/AvailableLayouts', () => ({ AvailableLayouts: { BuiltinLayouts: [] } }));
jest.mock('../../layouts/AvailableTemplates', () => ({
    BuiltinFilterTemplates: {
        CheckBox: 'CheckboxFilterTemplate',
        StaticPeople: 'StaticPeopleTemplate'
    }
}));
jest.mock('../../helpers/LayoutHelper', () => ({}));
jest.mock('../../services/templateService/TemplateService', () => ({}));
jest.mock('../../services/taxonomyService/TaxonomyService', () => ({}));
jest.mock('../../helpers/TaxonomyHelper', () => ({}));
jest.mock('../../helpers/FilterControlHelper', () => ({}));
jest.mock('../../helpers/ExtensibilityUsageHelper', () => ({}));
jest.mock('../../helpers/ExtensibilityConfigurationHelper', () => ({}));
jest.mock('../../helpers/HandlebarsCustomizationTracker', () => ({ HandlebarsCustomizationTracker: class {} }));
jest.mock('../../dataSources/AvailableDataSources', () => ({
    BuiltinDataSourceProviderKeys: { SharePointSearch: 'SharePointSearch', MicrosoftSearch: 'MicrosoftSearch' },
    getCommonDefaultMaxBuckets: () => undefined
}));
jest.mock('./components/MaxBucketsEditor', () => ({}));
jest.mock('@pnp/telemetry-js', () => ({}));
jest.mock('../../styles/Common.module.scss', () => ({}));
jest.mock('SearchFiltersWebPartStrings', () => ({
    PropertyPane: { DataFilterCollection: { Templates: {} }, FiltersSettingsPage: {} }
}), { virtual: true });
jest.mock('CommonStrings', () => ({}), { virtual: true });
jest.mock('@microsoft/sp-core-library', () => ({}));
jest.mock('@microsoft/sp-component-base', () => ({}));
jest.mock('@microsoft/sp-property-pane', () => ({ PropertyPaneChoiceGroup: () => ({}) }));
jest.mock('@pnp/modern-search-extensibility', () => ({
    FilterConditionOperator: { AND: 'and', OR: 'or' },
    FilterSortType: { ByCount: 1 },
    FilterSortDirection: { Ascending: 0, Descending: 1 }
}));
jest.mock('../../helpers/DynamicPropertyHelper', () => ({
    DynamicPropertyHelper: { tryGetValueSafe: jest.fn() }
}));

import SearchFiltersWebPart from './SearchFiltersWebPart';
import * as React from 'react';
import { DynamicPropertyHelper } from '../../helpers/DynamicPropertyHelper';
import { FilterSortType } from '@pnp/modern-search-extensibility';
import { IDataResultSourceData } from '../../models/dynamicData/IDataResultSourceData';
import { IAsyncComboProps } from '../../controls/PropertyPaneAsyncCombo/components/IAsyncComboProps';

interface FilterNameField {
    id: string;
    type: string;
    onCustomRender?: (
        field: FilterNameField, value: string, onUpdate: (fieldId: string, value: string) => void,
        item: { filterName: string; selectedTemplate: string }
    ) => React.ReactElement<{ children: React.ReactNode }>;
}

class TestSearchFiltersWebPart extends SearchFiltersWebPart {
    public completions: { isLoading: boolean; version: number }[] = [];

    public renderCompleted(): void {
        this.completions.push({
            isLoading: this['captureResultsLoadingState'](),
            version: this['_resultsLoadingCompletionVersion']
        });
    }
}

describe('SearchFiltersWebPart filter field suggestions', () => {
    const source = (dataSourceKey: string, availableFieldsFromResults: string[] = []): IDataResultSourceData => ({
        dataSourceKey, availableFieldsFromResults, availablefilters: []
    });

    const getField = (sources: (IDataResultSourceData | undefined)[]): FilterNameField => {
        const part = new TestSearchFiltersWebPart();
        const dynamicProperties = sources.map(() => ({} as typeof part['_dataSourceDynamicProperties'][number]));
        part['_dataSourceDynamicProperties'] = dynamicProperties;
        jest.mocked(DynamicPropertyHelper.tryGetValueSafe).mockImplementation(property =>
            sources[dynamicProperties.indexOf(property)]);
        part['_customCollectionFieldType'] = { string: 'string', custom: 'custom', dropdown: 'dropdown' };
        const collection = jest.fn((_key: string, options: { fields: FilterNameField[] }) => options);
        part['_propertyFieldCollectionData'] = collection;
        Object.defineProperties(part, {
            properties: { value: { filtersConfiguration: [] } },
            availableFilterControlDefinitions: { value: [{ key: 'custom-control' }] }
        });
        part['getFilterSettings']();
        return collection.mock.calls[0][1].fields.find(field => field.id === 'filterName');
    };

    const renderField = (field: FilterNameField, selectedTemplate: string, onUpdate = jest.fn()) =>
        field.onCustomRender(field, 'ExistingAlias', onUpdate, { filterName: 'ExistingAlias', selectedTemplate });

    it('loads refinable schema suggestions for SharePoint results with no available fields', async () => {
        const field = getField([source('SharePointSearch'), source('SharePointSearch')]);
        expect(field.type).toBe('custom');
        const child = renderField(field, 'CheckboxFilterTemplate').props.children;
        if (!React.isValidElement<IAsyncComboProps>(child)) {
            throw new Error('Expected the async field selector');
        }
        expect(child.props.loadOptionsOnFirstOpen).toBe(true);
        expect(child.props.defaultSelectedKey).toBe('ExistingAlias');
        expect(await child.props.onLoadOptions()).toEqual(expect.arrayContaining([
            expect.objectContaining({ key: 'RefinableString00' })
        ]));
    });

    it.each(['StaticPeopleTemplate', 'custom-control'])('keeps a text input for %s when there are no result fields', template => {
        const field = getField([source('SharePointSearch')]);
        const onUpdate = jest.fn();
        const child = renderField(field, template, onUpdate).props.children;
        if (!React.isValidElement<{ value: string; onChange: (event: undefined, value: string) => void }>(child)) {
            throw new Error('Expected the text field');
        }
        expect(child.props.value).toBe('ExistingAlias');
        child.props.onChange(undefined, 'NewAlias');
        expect(onUpdate).toHaveBeenCalledWith('filterName', 'NewAlias');
    });

    it.each([
        { sources: [] },
        { sources: [source('MicrosoftSearch')] },
        { sources: [source('SharePointSearch'), source('MicrosoftSearch')] },
        { sources: [source('SharePointSearch'), undefined] }
    ])('keeps the plain field when sources are not exclusively known SharePoint results: $sources', ({ sources }) => {
        expect(getField(sources).type).toBe('string');
    });

    it('continues using result fields for non-SharePoint sources', async () => {
        const field = getField([source('MicrosoftSearch', ['resource.fields.Title'])]);
        const child = renderField(field, 'CheckboxFilterTemplate').props.children;
        if (!React.isValidElement<IAsyncComboProps>(child)) {
            throw new Error('Expected the async field selector');
        }
        expect(child.props.loadOptionsOnFirstOpen).toBe(false);
        expect(await child.props.onLoadOptions()).toEqual([{ key: 'Title', text: 'Title' }]);
    });

    it.each(['StaticPeopleTemplate', 'custom-control'])('uses available result fields for %s', async template => {
        const field = getField([source('SharePointSearch', ['Title'])]);
        const child = renderField(field, template).props.children;
        if (!React.isValidElement<IAsyncComboProps>(child)) {
            throw new Error('Expected the async field selector');
        }
        expect(child.props.loadOptionsOnFirstOpen).toBe(false);
        expect(await child.props.onLoadOptions()).toEqual([{ key: 'Title', text: 'Title' }]);
    });
});

describe('SearchFiltersWebPart loading notifications', () => {
    it('merges current limit signals without contaminating source snapshots across queries or vertical changes', () => {
        const part = new TestSearchFiltersWebPart();
        Object.defineProperty(part, 'properties', {
            value: { filtersConfiguration: [{ filterName: 'Title', sortBy: FilterSortType.ByCount }] }
        });

        const filter = (limited: boolean, count: number) => ({
            filterName: 'Title',
            values: count ? [{ name: 'Document', value: 'Document', count }] : [],
            returnedValueCount: limited ? 100 : count,
            configuredMaxBuckets: 100,
            isMaxBucketsExceeded: limited,
            isEditModeCapApplied: limited
        });
        const first: IDataResultSourceData = { availableFieldsFromResults: [], availablefilters: [filter(false, 2)] };
        const second: IDataResultSourceData = { availableFieldsFromResults: [], availablefilters: [filter(true, 1)] };
        const firstSnapshot = JSON.parse(JSON.stringify(first));
        const secondSnapshot = JSON.parse(JSON.stringify(second));
        const source = jest.mocked(DynamicPropertyHelper.tryGetValueSafe);
        const properties = [{} as Parameters<typeof part['mergeFiltersDataFromSources']>[0][number],
            {} as Parameters<typeof part['mergeFiltersDataFromSources']>[0][number]];
        source.mockImplementation(property => property === properties[0] ? first : second);
        const merge = () => part['mergeFiltersDataFromSources'](properties).availablefilters[0];
        expect(merge()).toMatchObject({ isMaxBucketsExceeded: true, returnedValueCount: 100, values: [{ count: 3 }] });
        expect(merge()).toMatchObject({ values: [{ count: 3 }] });
        expect(first).toEqual(firstSnapshot);
        expect(second).toEqual(secondSnapshot);

        // An inactive vertical publishes no applicable filters.
        second.availablefilters = [];
        expect(merge()).toMatchObject({ isMaxBucketsExceeded: false, returnedValueCount: 2, values: [{ count: 2 }] });
        first.availablefilters = [filter(false, 0)];
        expect(merge()).toMatchObject({ isMaxBucketsExceeded: false, returnedValueCount: 0, values: [] });
        second.availablefilters = [filter(true, 1)];
        expect(merge()).toMatchObject({ isMaxBucketsExceeded: true, returnedValueCount: 100 });
    });

    it('captures completion before pending external template renders resume', async () => {
        const part = new TestSearchFiltersWebPart();
        let isLoading = true;
        (DynamicPropertyHelper.tryGetValueSafe as jest.Mock).mockImplementation(() => ({ isLoading }));
        part['_dataSourceDynamicProperties'] = [{} as typeof part['_dataSourceDynamicProperties'][number]];

        let finishTemplate: () => void = () => undefined;
        const template = new Promise<void>(resolve => { finishTemplate = resolve; });
        const initTemplate = jest.fn(() => template);
        Object.defineProperties(part, {
            properties: { value: { selectedLayoutKey: 'Vertical' } },
            lastLayoutKey: { value: 'Vertical' },
            context: { value: { propertyPane: { isPropertyPaneOpen: () => false } } },
            isInAudience: { value: jest.fn().mockResolvedValue(true) },
            ensureExtensionsLoaded: { value: jest.fn().mockResolvedValue(undefined) },
            initTemplate: { value: initTemplate },
            _resetFiltersForChangedVertical: { value: () => false }
        });

        const firstRender = part.render();
        await Promise.resolve();
        await Promise.resolve();
        expect(initTemplate).toHaveBeenCalledTimes(1);

        isLoading = false;
        const secondRender = part.render();
        finishTemplate();
        await Promise.all([firstRender, secondRender]);

        expect(part.completions).toEqual([
            { isLoading: false, version: 1 },
            { isLoading: false, version: 1 }
        ]);
    });
});
