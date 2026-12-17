import * as React from 'react';
import * as ReactDom from 'react-dom';
import { Version, Text, DisplayMode, Log } from '@microsoft/sp-core-library';
import {
    IPropertyPaneConfiguration,
    IPropertyPaneField,
    PropertyPaneTextField,
    IPropertyPaneGroup,
    PropertyPaneChoiceGroup,
    PropertyPaneToggle,
    PropertyPaneDropdown,
    PropertyPaneHorizontalRule,
    PropertyPaneSlider,
    PropertyPaneButton,
    PropertyPaneButtonType
} from '@microsoft/sp-property-pane';
import { DynamicProperty } from '@microsoft/sp-component-base';
import { IPropertyPanePage } from '@microsoft/sp-property-pane';
import * as webPartStrings from 'SearchFiltersWebPartStrings';
import * as commonStrings from 'CommonStrings';
const SearchFilters = React.lazy(() => import(/* webpackChunkName: 'pnp-modern-search-filters-container' */ './components/SearchFiltersContainer'));
const AllowedEmailDomainsEditor = React.lazy(() => import(/* webpackChunkName: 'pnp-modern-search-allowed-domains-editor' */ './components/AllowedEmailDomainsEditor'));
const FilterFieldTextInput = React.lazy(() => import(/* webpackChunkName: 'pnp-modern-search-property-pane' */ '@fluentui/react/lib/TextField')
    .then(({ TextField }) => ({ default: TextField })));
import { ISearchFiltersContainerProps } from './components/ISearchFiltersContainerProps';
import ISearchFiltersWebPartProps from './ISearchFiltersWebPartProps';
import IDynamicDataService from '../../services/dynamicDataService/IDynamicDataService';
import { IDataResultSourceData } from '../../models/dynamicData/IDataResultSourceData';
import { DynamicDataService } from '../../services/dynamicDataService/DynamicDataService';
import { IDynamicDataCallables, IDynamicDataPropertyDefinition } from '@microsoft/sp-dynamic-data';
import { ComponentType } from '../../common/ComponentType';
import { IDataFilterSourceData } from '../../models/dynamicData/IDataFilterSourceData';
import { IDataFilter, ILayoutDefinition, LayoutType, ILayout, FilterConditionOperator, IDataFilterResult, IDataFilterConfiguration, FilterType, IDataFilterResultValue, IComponentDefinition, FilterSortType, FilterSortDirection, IExtensibilityLibrary, IFilterControlDefinition } from '@pnp/modern-search-extensibility';
import { DebugHelper } from '../../helpers/DebugHelper';
import { AsyncCombo } from '../../controls/PropertyPaneAsyncCombo/components/AsyncCombo';
import { IAsyncComboProps } from '../../controls/PropertyPaneAsyncCombo/components/IAsyncComboProps';
import { AvailableLayouts, BuiltinLayoutsKeys } from '../../layouts/AvailableLayouts';
import { LayoutHelper } from '../../helpers/LayoutHelper';
import { TemplateService } from '../../services/templateService/TemplateService';
import { FileFormat, ITemplateService } from '../../services/templateService/ITemplateService';
import { isEmpty, isEqual, uniqBy, cloneDeep, uniq, sortBy } from '@microsoft/sp-lodash-subset';
import { BuiltinFilterTemplates, BuiltinFilterTypes } from '../../layouts/AvailableTemplates';
import { ServiceScope } from '@microsoft/sp-core-library';
import { PropertyPaneAsyncCombo } from '../../controls/PropertyPaneAsyncCombo/PropertyPaneAsyncCombo';
import { BaseWebPart } from '../../common/BaseWebPart';
import commonStyles from '../../styles/Common.module.scss';
import { IDataVerticalSourceData } from '../../models/dynamicData/IDataVerticalSourceData';
import { DynamicPropertyHelper } from '../../helpers/DynamicPropertyHelper';
import PnPTelemetry from '@pnp/telemetry-js';
import { MessageBar, MessageBarType } from '@fluentui/react/lib/MessageBar';
import { IComboBoxOption } from '@fluentui/react/lib/ComboBox';
import { Checkbox } from '@fluentui/react/lib/Checkbox';
import { ITaxonomyService } from '../../services/taxonomyService/ITaxonomyService';
import { TaxonomyService } from '../../services/taxonomyService/TaxonomyService';
import { Dropdown, IDropdownOption, IDropdownProps } from '@fluentui/react/lib/Dropdown';
import { Toggle, IToggleProps } from '@fluentui/react/lib/Toggle';
import { IExtensibilityConfiguration } from '../../models/common/IExtensibilityConfiguration';
import { ExtensibilityUsageHelper } from '../../helpers/ExtensibilityUsageHelper';
import { FilterControlHelper } from '../../helpers/FilterControlHelper';
import { TaxonomyHelper } from '../../helpers/TaxonomyHelper';
import { Constants } from '../../common/Constants';
import { ExtensibilityConfigurationHelper } from '../../helpers/ExtensibilityConfigurationHelper';
import { HandlebarsCustomizationTracker } from '../../helpers/HandlebarsCustomizationTracker';
import { PeoplePickerDomainHelper } from '../../helpers/PeoplePickerDomainHelper';
import { IStaticPeopleFilterConfiguration } from './IStaticPeopleFilterConfiguration';
import { BuiltinDataSourceProviderKeys, DEFAULT_TYPE_REFINER_MAX_BUCKETS, getCommonDefaultMaxBuckets } from '../../dataSources/AvailableDataSources';
import MaxBucketsEditor from './components/MaxBucketsEditor';
import type { TypeFilterFieldCell as TypeFilterFieldCellType } from './components/TypeFilterFieldCell';

const LogSource = "SearchFiltersWebPart";

interface IHierarchicalFilterConfiguration extends IDataFilterConfiguration {
    termSetId?: string;
    termGroupId?: string;
    cacheDuration?: number;
    hideNodesNotInDataSet?: boolean;
    expandAllNodesByDefault?: boolean;
    showParentInSelectionPill?: boolean;
    showLimitExceededWarning?: boolean;
}

interface IFilterResultWithLimitInfo extends IDataFilterResult {
    isMaxBucketsExceeded?: boolean;
    configuredMaxBuckets?: number;
    returnedValueCount?: number;
    isEditModeCapApplied?: boolean;
    isAwaitingResultSignals?: boolean;
    typeRefinerLimitInfo?: {
        isMaxBucketsExceeded: boolean;
        configuredMaxBuckets: number;
        returnedValueCount: number;
        isEditModeCapApplied: boolean;
    };
}

/**
 * Transient UI state used by the hierarchical settings custom property pane renderer.
 */
interface IHierarchicalSettingsUiState {
    showModal: boolean;
    searchText: string;
    expandedGroups: Set<string>;
    cacheMessage: string;
}

export default class SearchFiltersWebPart extends BaseWebPart<ISearchFiltersWebPartProps> implements IDynamicDataCallables {

    /**
     * Dynamic properties for all connected sources
     */
    private _dataSourceDynamicProperties: DynamicProperty<IDataResultSourceData>[] = [];
    private _verticalsSourceData: DynamicProperty<IDataVerticalSourceData>;
    private _selectedFilters: IDataFilter[] = [];
    private _lastSelectedVerticalKey: string = undefined;
    private _verticalChangeVersion: number = 0;
    private _isResultsLoading: boolean = false;
    private _resultsLoadingCompletionVersion: number = 0;
    private readonly _typeFilterDraftNames = new Map<string, string>();
    private _typeRefinementMapping: typeof import('../../helpers/TypeRefinementMapping');
    private _typeFilterFieldCell: typeof TypeFilterFieldCellType;

    private captureResultsLoadingState(): boolean {
        const isLoading = this._dataSourceDynamicProperties.some(dynamicProperty => Boolean(DynamicPropertyHelper.tryGetValueSafe(dynamicProperty)?.isLoading));
        if (this._isResultsLoading && !isLoading) {
            this._resultsLoadingCompletionVersion++;
        }
        this._isResultsLoading = isLoading;
        return isLoading;
    }

    private hasSharePointSearchSource(): boolean {
        return this._dataSourceDynamicProperties.some(property =>
            DynamicPropertyHelper.tryGetValueSafe(property)?.dataSourceKey === BuiltinDataSourceProviderKeys.SharePointSearch);
    }

    /**
     * Resolves the selected vertical from the directly connected Search Verticals Web Part or, when not connected,
     * from the connected Search Results Web Parts (they all share the same verticals connection).
     */
    private _getConnectedVerticalState(): { selectedVerticalKey: string; clearFiltersOnVerticalChange: boolean } {
        const verticalData = this._verticalsSourceData ? DynamicPropertyHelper.tryGetValueSafe(this._verticalsSourceData) : undefined;
        if (verticalData?.selectedVertical?.key) {
            return {
                selectedVerticalKey: verticalData.selectedVertical.key,
                clearFiltersOnVerticalChange: verticalData.clearFiltersOnVerticalChange === true
            };
        }

        for (const dataSourceDynamicProperty of this._dataSourceDynamicProperties) {
            const resultsData = DynamicPropertyHelper.tryGetValueSafe(dataSourceDynamicProperty);
            if (resultsData?.selectedVerticalKey) {
                return {
                    selectedVerticalKey: resultsData.selectedVerticalKey,
                    clearFiltersOnVerticalChange: resultsData.clearFiltersOnVerticalChange === true
                };
            }
        }

        return { selectedVerticalKey: undefined, clearFiltersOnVerticalChange: false };
    }

    private _resetFiltersForChangedVertical(): boolean {
        const { selectedVerticalKey, clearFiltersOnVerticalChange } = this._getConnectedVerticalState();

        if (clearFiltersOnVerticalChange && selectedVerticalKey && this._lastSelectedVerticalKey && this._lastSelectedVerticalKey !== selectedVerticalKey) {
            this._selectedFilters = [];
            this._verticalChangeVersion++;
            this._lastSelectedVerticalKey = selectedVerticalKey;
            return true;
        }

        if (selectedVerticalKey) {
            this._lastSelectedVerticalKey = selectedVerticalKey;
        }

        return false;
    }

    private _onVerticalsDataChanged = (): void => {
        if (this._resetFiltersForChangedVertical()) {
            this.context.dynamicDataSourceManager.notifyPropertyChanged(ComponentType.SearchFilters);
        }

        this.render();
    };

    /**
     * Dynamically loaded components for property pane
     */
    private _placeholderComponent: any = null;
    private _propertyFieldCollectionData: any = null;
    private _propertyFieldCodeEditor: any = null;
    private _propertyFieldCodeEditorLanguages: any = null;
    private _customCollectionFieldType: any = null;
    private _propertyPanePropertyEditor = null;
    private _propertyPaneWebPartInformation: any = null;

    /**
     * Properties to avoid to recreate instances every render
     */
    private lastLayoutKey: string;

    /**
     * The selected layout for the Web Part
     */
    private layout: ILayout;

    /**
     * The template content to display
     */
    private templateContentToDisplay: string;

    /**
     * The error message to display when the Web Part configuration can't be resolved (ex: a custom layout
     * coming from an extensibility library which is not available anymore)
     */
    private errorMessage: string;

    /**
     * The template service instance
     */
    private templateService: ITemplateService = undefined;

    /**
     * The taxonomy service instance
     */
    private taxonomyService: ITaxonomyService = undefined;

    /**
     * the dynamic data service instance
     */
    private dynamicDataService: IDynamicDataService;

    /**
     * The available layout definitions (not instanciated)
     */
    private availableLayoutDefinitions: ILayoutDefinition[] = AvailableLayouts.BuiltinLayouts.filter(layout => { return layout.type === LayoutType.Filter; });

    /**
     * The service scope for this specific Web Part instance
     */
    private webPartInstanceServiceScope: ServiceScope;

    /**
     * The available web component definitions (not registered yet)
     */
    private availableWebComponentDefinitions: IComponentDefinition<any>[] = [];

    /**
     * The custom filter control definitions coming from the registered extensibility libraries
     */
    private availableFilterControlDefinitions: IFilterControlDefinition[] = [];

    /** Stable identity of the effective own/inherited extensibility configuration. */
    private loadedExtensibilityConfigurationKey: string;

    /** Prevents concurrent reloads when dynamic-data callbacks re-enter render. */
    private extensionsLoadingPromise: Promise<void>;

    /** Restores helpers/partials when the effective library configuration changes. */
    private readonly handlebarsCustomizationTracker = new HandlebarsCustomizationTracker();

    /**
     * The available connections as property pane fields
     */
    private propertyPaneConnectionsFields: IPropertyPaneField<any>[] = [];

    /**
     * Cached grouped term sets: map of groupId -> array of term sets in that group
     */
    private readonly groupedTermSets: Map<string, Array<{ id: string, name: string, groupId: string, groupName: string }>> = new Map();
    private readonly hierarchicalSettingsUiStateByItemId: Map<string, IHierarchicalSettingsUiState> = new Map();

    /**
     * Tracks whether the Web Part has been disposed. Async callbacks (dynamic data 'available sources
     * changed', theme change, etc.) may resolve after the instance is torn down; rendering then
     * crashes because 'this.context' is no longer available (`Cannot read properties of undefined
     * (reading 'propertyPane')`). This flag lets render() bail out safely.
     */
    private _webPartDisposed: boolean = false;

    constructor() {
        super();
        this._updateTitleProperty = this._updateTitleProperty.bind(this);
    }

    private _updateTitleProperty(value: string) {
        this.properties.title = value;
        this.renderCompleted();
    }

    private async _loadTermSets(): Promise<void> {
        try {
            if (!this.taxonomyService || !this.context?.pageContext) {
                return;
            }

            const termSets = await this.taxonomyService.getTermSets(this.context.pageContext.web.absoluteUrl);

            this.groupedTermSets.clear();
            for (const ts of termSets) {
                if (!this.groupedTermSets.has(ts.groupId)) {
                    this.groupedTermSets.set(ts.groupId, []);
                }
                const groupedTerms = this.groupedTermSets.get(ts.groupId);
                if (groupedTerms) {
                    groupedTerms.push(ts);
                }
            }
        } catch (error) {
            Log.error(LogSource, new Error(`Error loading term sets: ${error}`));
        }
    }

    /**
     * Gets (or creates) the transient property pane UI state for a hierarchical filter item.
     */
    private getHierarchicalSettingsUiState(itemId: string | number): IHierarchicalSettingsUiState {
        const stateKey = `${this.instanceId}_${String(itemId)}`;
        let uiState = this.hierarchicalSettingsUiStateByItemId.get(stateKey);

        if (!uiState) {
            uiState = {
                showModal: false,
                searchText: '',
                expandedGroups: new Set<string>(),
                cacheMessage: ''
            };
            this.hierarchicalSettingsUiStateByItemId.set(stateKey, uiState);
        }

        return uiState;
    }
    protected async onInit() {
        try {
            // Disable PnP Telemetry
            const telemetry = PnPTelemetry.getInstance();
            telemetry.optOut();
        } catch (error) {
            Log.warn(LogSource, `Opt out for PnP Telemetry failed. Details: ${error}`, this.context.serviceScope);
        }

        this.initializeProperties();

        // Initializes shared services
        await this.initializeBaseWebPart();

        // Initializes the Web Part instance services
        await this.initializeWebPartServices();

        if (this.displayMode === DisplayMode.Edit) {
            const { Placeholder } = await import(
                /* webpackChunkName: 'pnp-modern-search-property-pane' */
                '@pnp/spfx-controls-react/lib/Placeholder'
            );
            this._placeholderComponent = Placeholder;
        }

        this.context.dynamicDataSourceManager.initializeSource(this);

        // Initializes dynamic data connections. This could trigger a render if a connection is made with an other component resulting to a render race condition.
        // That's why we need to fetch the licence info before calling this method
        this.ensureDynamicDataSourcesConnection();

        // Load extensions from the registered extensibility libraries (custom layouts, filter controls,
        // web components and Handlebars customizations). This must happen BEFORE the web components get
        // registered so custom components are part of the same registration pass.
        await this.ensureExtensionsLoaded();

        return super.onInit();
    }

    public async render(): Promise<void> {

        // The Web Part may have been disposed while an async callback (dynamic data 'available sources
        // changed', theme change, ...) was in flight. Rendering a disposed instance crashes because
        // 'this.context' is no longer available (e.g. reading 'propertyPane'), so bail out early.
        if (this._webPartDisposed) {
            return;
        }

        this.captureResultsLoadingState();

        // Check audience targeting - if user is not in audience, don't render
        const isInAudience = await this.isInAudience();
        this._isHiddenByAudience = !isInAudience;
        if (!isInAudience) {
            // eslint-disable-next-line @rushstack/pair-react-dom-render-unmount -- cleanup on audience hide, paired with onDispose
            ReactDom.unmountComponentAtNode(this.domElement);
            this.domElement.innerHTML = '';
            return this.renderCompleted();
        }

        // Reset the error message every time
        this.errorMessage = undefined;

        try {

            // A connected Search Results Web Part may become available after this Web Part initialized.
            // Re-resolve the effective configuration so legacy pages can inherit its libraries.
            await this.ensureExtensionsLoaded();

            if (!this._typeRefinementMapping
                && this.properties.filtersConfiguration?.some(configuration => configuration.selectedTemplate === BuiltinFilterTemplates.Type)) {
                this._typeRefinementMapping = await import(/* webpackChunkName: 'pnp-modern-search-type-refinement' */ '../../helpers/TypeRefinementMapping');
            }

            // Determine the template content to display
            // In the case of an external template is selected, the render is done asynchronously waiting for the content to be fetched
            await this.initTemplate();

            // Re-check disposal after the awaited audience/template work before resolving the layout
            // instance, which uses this.context (torn down on dispose).
            if (this._webPartDisposed || !this.context) {
                return;
            }

            // Get and initialize layout instance if different (i.e avoid to create a new instance every time)
            if (this.lastLayoutKey !== this.properties.selectedLayoutKey) {
                this.layout = await LayoutHelper.getLayoutInstance(this.webPartInstanceServiceScope, this.context, this.properties, this.properties.selectedLayoutKey, this.availableLayoutDefinitions, this.displayMode);
                this.lastLayoutKey = this.properties.selectedLayoutKey;
            }

        } catch (error) {
            // Catch instanciation or wrong definition errors for extensibility scenarios
            this.errorMessage = error.message ? error.message : error;
        }

        if (this._webPartDisposed || !this.context) {
            return;
        }

        // Refresh the property pane to get layout and data source options.
        // Re-check disposal here: the awaits above (audience, template, layout) yield control, and the
        // instance can be disposed in the meantime (e.g. another Web Part's source change races with
        // removal in edit mode), leaving 'this.context' undefined when this code resumes.
        if (this._webPartDisposed || !this.context) {
            return;
        }

        if (this.context.propertyPane.isPropertyPaneOpen()) {
            this.context.propertyPane.refresh();
        }

        // Filters connected only to Search Results Web Parts learn about vertical changes through their data
        if (this._resetFiltersForChangedVertical()) {
            this.context.dynamicDataSourceManager.notifyPropertyChanged(ComponentType.SearchFilters);
        }

        return this.renderCompleted();
    }

    protected renderCompleted(): void {

        // If hidden by audience targeting, skip rendering and just mark as completed
        if (this._isHiddenByAudience) {
            super.renderCompleted();
            return;
        }

        if (!this.errorMessage && !this._typeRefinementMapping
            && this.properties.filtersConfiguration?.some(configuration => configuration.selectedTemplate === BuiltinFilterTemplates.Type)) {
            this.render().catch(error => Log.error(LogSource, error instanceof Error ? error : new Error(String(error))));
            return;
        }

        let renderRootElement: JSX.Element = null;
        let filterResults: IDataFilterResult[] = [];

        // An extensibility error (ex: a custom layout coming from a library which is not deployed anymore)
        // prevents any rendering, so surface it instead of silently displaying nothing.
        if (this.errorMessage) {

            renderRootElement = React.createElement(
                MessageBar,
                { messageBarType: MessageBarType.error },
                this.errorMessage
            );

        } else if (this.templateContentToDisplay && this.properties.filtersConfiguration.length > 0) {
            // Display the Web Part only if a valid configuration is set

            // The options a custom filter control doesn't support are only disabled in the property pane, so render
            // the filters from the normalized configuration to always use the effective values of the control
            const resolvedFiltersConfiguration = this.getResolvedFiltersConfiguration();

            // Get data from connected sources
            if (this._dataSourceDynamicProperties.length > 0) {

                // Merge available filters and values from multiple sources
                const dataResultsSourceData = this.mergeFiltersDataFromSources(this._dataSourceDynamicProperties, resolvedFiltersConfiguration);

                // Get filter results
                filterResults = dataResultsSourceData.availablefilters;
            }

            // Case when no search results WP is connected and we have 'Static' filters configured.
            // OR the data results don't contain this filter name. 
            // We create fake entries for those filters to be able to render them in the template
            // We do this by convenience to avoid refactoring the Handlebars templates
            const isResultsLoading = this.captureResultsLoadingState();
            filterResults = this._initStaticFilters(filterResults, resolvedFiltersConfiguration, isResultsLoading);

            renderRootElement = React.createElement(
                React.Suspense,
                { fallback: null },
                React.createElement(
                    SearchFilters,
                    {
                        templateContent: this.templateContentToDisplay,
                        availableFilters: filterResults,
                        isResultsLoading,
                        resultsLoadingCompletionVersion: this._resultsLoadingCompletionVersion,
                        filtersConfiguration: resolvedFiltersConfiguration,
                        typeRefinementMapping: this._typeRefinementMapping,
                        hasSharePointSearchSource: this.hasSharePointSearchSource(),
                        domElement: this.domElement,
                        instanceId: this.instanceId,
                        selectedLayoutKey: this.properties.selectedLayoutKey,
                        verticalChangeVersion: this._verticalChangeVersion,
                        properties: JSON.parse(JSON.stringify({ ...this.properties, filtersConfiguration: resolvedFiltersConfiguration })),
                        themeVariant: this._themeVariant,
                        context: this.context,
                        onUpdateFilters: (updatedFilters: IDataFilter[]) => {

                            this._selectedFilters = updatedFilters;

                            // Notify dynamic data consumers data have changed
                            this.context.dynamicDataSourceManager.notifyPropertyChanged(ComponentType.SearchFilters);
                        },
                        templateService: this.templateService,
                        taxonomyService: this.taxonomyService,
                        webPartTitleProps: {
                            displayMode: this.displayMode,
                            title: this.properties.title,
                            updateProperty: this._updateTitleProperty,
                            className: commonStyles.wpTitle
                        },
                        filterBackgroundColor: this.properties.filterBackgroundColor,
                        filterBorderColor: this.properties.filterBorderColor,
                        filterBorderThickness: this.properties.filterBorderThickness,
                        titleFont: this.properties.titleFont,
                        titleFontSize: this.properties.titleFontSize,
                        titleFontColor: this.properties.titleFontColor
                    } as ISearchFiltersContainerProps
                )
            );

        } else {
            if (this.displayMode === DisplayMode.Edit) {
                const placeholder: React.ReactElement<any> = React.createElement(
                    this._placeholderComponent,
                    {
                        iconName: 'Filter',
                        iconText: webPartStrings.General.PlaceHolder.IconText,
                        description: webPartStrings.General.PlaceHolder.Description,
                        buttonLabel: webPartStrings.General.PlaceHolder.ConfigureBtnLabel,
                        onConfigure: () => { this.context.propertyPane.open(); }
                    }
                );
                renderRootElement = placeholder;
            } else {
                renderRootElement = null;
                Log.verbose(`[SearchResultsWebPart.renderCompleted]`, `The 'renderRootElement' was null during render.`, this.webPartInstanceServiceScope);
            }
        }

        // Check if the Web part is connected to a data vertical
        if (this._verticalsSourceData && this.properties.selectedVerticalKeys.length > 0) {
            const verticalData = DynamicPropertyHelper.tryGetValueSafe(this._verticalsSourceData);

            // Remove the blank space introduced by the control zone when the Web Part displays nothing
            // WARNING: in theory, we are not supposed to touch DOM outside of the Web Part root element, This will break if the page attribute change
            const parentControlZone = this.getParentControlZone();

            // If the current selected vertical is not the one configured for this Web Part, we show nothing
            if (verticalData && verticalData.selectedVertical && this.properties.selectedVerticalKeys.indexOf(verticalData.selectedVertical.key) === -1) {

                if (this.displayMode === DisplayMode.Edit) {

                    if (parentControlZone) {
                        parentControlZone.removeAttribute('style');
                    }

                    // Get tab name of selected verticals
                    const verticalNames = verticalData.verticalsConfiguration.filter(cfg => {
                        return this.properties.selectedVerticalKeys.indexOf(cfg.key) !== -1;
                    }).map(v => v.tabName);

                    renderRootElement = React.createElement('div', {},
                        React.createElement(
                            MessageBar, {
                            messageBarType: MessageBarType.info,
                        },
                            Text.format(commonStrings.General.CurrentVerticalNotSelectedMessage, verticalNames.join(','))
                        ),
                        renderRootElement
                    );
                } else {

                    renderRootElement = null;

                    // Reset selected filters
                    this._selectedFilters = [];

                    // Remove margin and padding for the empty control zone
                    if (parentControlZone) {
                        parentControlZone.setAttribute('style', 'margin-top:0px;padding:0px');
                    }
                }

            } else {

                if (parentControlZone) {
                    parentControlZone.removeAttribute('style');
                }
            }
        }

        // eslint-disable-next-line @rushstack/pair-react-dom-render-unmount -- render is paired with unmount in onDispose
        ReactDom.render(renderRootElement, this.domElement);

        // This call set this.renderedOnce to 'true' so we need to execute it at the very end
        super.renderCompleted();
    }

    public getPropertyDefinitions(): IDynamicDataPropertyDefinition[] {
        return [
            {
                id: ComponentType.SearchFilters,
                title: this.properties.title ? `${this.properties.title} - ${this.instanceId}` : `${webPartStrings.General.WebPartDefaultTitle} - ${this.instanceId}`
            }
        ];
    }

    public getPropertyValue(propertyId: string) {

        switch (propertyId) {

            case ComponentType.SearchFilters:
                this._resetFiltersForChangedVertical();
                return {
                    filterConfiguration: this.getResolvedFiltersConfiguration(),
                    selectedFilters: this._selectedFilters,
                    filterOperator: this.properties.filterOperator,
                    instanceId: this.instanceId,
                    connectedResultsSourceReferences: this.properties.dataResultsDataSourceReferences
                } as IDataFilterSourceData;

            default:
                throw new Error('Bad property id');
        }
    }

    /**
     * Returns the effective filters configuration, resolving the filter type of the filters using a custom filter
     * control and resetting the options their control doesn't support. Connected data sources don't know about the
     * custom controls registered here, so they rely on the filter type to skip refiners/aggregations for static
     * filters, and on the normalized options to not apply settings the selected control opted out from.
     */
    private getResolvedFiltersConfiguration(): IDataFilterConfiguration[] {
        return this.withTypeFilterNames(FilterControlHelper.normalizeConfigurations(this.properties.filtersConfiguration, this.availableFilterControlDefinitions));
    }

    /**
     * Gives each Type filter a name distinct from all other filter rows.
     *
     * The categories of such a filter are built from several managed properties, so the row can be saved without a
     * property. The name is still needed to attach the categories to the row, and a row without a name would be
     * skipped when the filters are displayed.
     *
     * @param configurations The effective filters configuration
     * @returns The same rows, where a row missing a name got the next unused 'type' name
     */
    private withTypeFilterNames(configurations: IDataFilterConfiguration[]): IDataFilterConfiguration[] {

        const usedNames = (configurations || []).map(configuration => (configuration.filterName || '').toLowerCase());
        const assignedNames = new Set((configurations || [])
            .filter(configuration => configuration.selectedTemplate !== BuiltinFilterTemplates.Type && configuration.filterName)
            .map(configuration => configuration.filterName.toLowerCase()));

        return (configurations || []).map(configuration => {

            if (configuration.selectedTemplate !== BuiltinFilterTemplates.Type) {
                return configuration;
            }

            const currentName = (configuration.filterName || '').toLowerCase();
            if (currentName && !assignedNames.has(currentName)) {
                assignedNames.add(currentName);
                return configuration;
            }

            let candidate = 'type';
            let suffix = 2;
            while (usedNames.includes(candidate)) {
                candidate = `type${suffix++}`;
            }
            usedNames.push(candidate);
            assignedNames.add(candidate);

            return { ...configuration, filterName: candidate };
        });
    }

    public onCustomPropertyUpdate(propertyPath: string, newValue: any, changeCallback?: (targetProperty?: string, newValue?: any) => void): void {

        if (propertyPath.localeCompare('selectedVerticalKeys') === 0) {
            changeCallback(propertyPath, (cloneDeep(newValue) as IComboBoxOption[]).map(v => { return v.key as string; }));
            this.context.propertyPane.refresh();
        }
    }

    protected onDispose(): void {
        this._webPartDisposed = true;
        this.hierarchicalSettingsUiStateByItemId.clear();
        // eslint-disable-next-line @rushstack/pair-react-dom-render-unmount -- paired with render in renderCompleted
        ReactDom.unmountComponentAtNode(this.domElement);
    }

    protected get dataVersion(): Version {
        return Version.parse('1.0');
    }

    protected getPropertyPaneConfiguration(): IPropertyPaneConfiguration {

        let propertyPanePages: IPropertyPanePage[] = [];

        propertyPanePages.push(
            {
                groups: [
                    {
                        groupName: commonStrings.PropertyPane.ConnectionsPage.DataConnectionsGroupName,
                        groupFields: this.propertyPaneConnectionsFields,
                    },
                    {
                        groupName: webPartStrings.PropertyPane.FiltersSettingsPage.SettingsGroupName,
                        groupFields: this.getFilterSettings()
                    }
                ],
                displayGroupsAsAccordion: true
            },
            {
                groups: this.getStylingPageGroups(),
                displayGroupsAsAccordion: true
            }
        );

        // 'About' infos
        propertyPanePages.push(
            {
                displayGroupsAsAccordion: true,
                groups: [
                    ...this.getPropertyPaneWebPartInfoGroups(),
                    this.getAudienceTargetingPropertyPaneGroup(),
                    {
                        groupName: commonStrings.PropertyPane.InformationPage.Extensibility.GroupName,
                        groupFields: this.getExtensibilityFields()
                    },
                    {
                        groupName: commonStrings.PropertyPane.InformationPage.ImportExport,
                        groupFields: [this._propertyPanePropertyEditor({
                            webpart: this,
                            key: 'propertyEditor'
                        })]
                    }
                ]
            }
        );

        return {
            pages: propertyPanePages
        };
    }

    protected async onPropertyPaneConfigurationStart() {
        await this.loadPropertyPaneResources();

        // Force the load of the enabled libraries so custom layouts and filter controls are selectable
        // in the property pane, even if the current configuration doesn't use anything custom yet.
        await this.ensureExtensionsLoaded(true);

        if (this.groupedTermSets.size === 0) {
            await this._loadTermSets();
        }
    }

    protected async onPropertyPaneFieldChanged(propertyPath: string, oldValue: any, newValue: any): Promise<void> {

        if (propertyPath.localeCompare('filtersConfiguration') === 0 && !isEqual(oldValue, newValue)) {

            // Set correct default values according to the template
            const nextConfigurations = newValue as IHierarchicalFilterConfiguration[];
            this.properties.filtersConfiguration = this.withTypeFilterNames(nextConfigurations.map(nextConfiguration => {

                // The options unsupported by a custom filter control are disabled in the property pane, but a value
                // configured before selecting the control could still be persisted, so reset them here as well
                const configuration = FilterControlHelper.normalizeConfiguration(nextConfiguration, this.availableFilterControlDefinitions);

                if (configuration.selectedTemplate === BuiltinFilterTemplates.DateRange
                    || configuration.selectedTemplate === BuiltinFilterTemplates.DateInterval) {
                    configuration.isMulti = false;
                    configuration.operator = FilterConditionOperator.AND;
                }

                if (configuration.selectedTemplate === BuiltinFilterTemplates.StaticPeople) {
                    configuration.maxBuckets = undefined;
                    configuration.showLimitExceededWarning = false;
                }

                // Preserve hierarchical settings set through custom fields.
                const correspondingNewConfig = nextConfigurations.find(c => c.filterName === configuration.filterName);
                if (correspondingNewConfig) {
                    configuration.termSetId = correspondingNewConfig.termSetId;
                    configuration.termGroupId = correspondingNewConfig.termGroupId;
                    configuration.cacheDuration = correspondingNewConfig.cacheDuration;
                    configuration.hideNodesNotInDataSet = correspondingNewConfig.hideNodesNotInDataSet;
                    configuration.expandAllNodesByDefault = correspondingNewConfig.expandAllNodesByDefault;
                    configuration.showParentInSelectionPill = correspondingNewConfig.showParentInSelectionPill;
                }

                return configuration;
            }));

            // Reset filters
            this._selectedFilters = [];

            this.context.dynamicDataSourceManager.notifyPropertyChanged(ComponentType.SearchFilters);
        }

        // Detect if the layout has been changed to custom
        if (propertyPath.localeCompare('inlineTemplateContent') === 0) {

            // Automatically switch the option to 'Custom' if a default template has been edited
            // (meaning the user started from a default template)
            if (this.properties.inlineTemplateContent && this.properties.selectedLayoutKey !== BuiltinLayoutsKeys.FiltersCustom) {
                this.properties.selectedLayoutKey = BuiltinLayoutsKeys.FiltersCustom;

                // Reset also the template URL
                this.properties.externalTemplateUrl = '';

                // Reset the layout options (otherwise we stay with the previous layout options)
                if (this.context.propertyPane.isPropertyPaneOpen()) {
                    this.context.propertyPane.refresh();
                }
            }
        }

        // Notify layout a property has been updated (only if the layout is already selected)
        if ((propertyPath.localeCompare('selectedLayoutKey') !== 0) && this.layout) {
            this.layout.onPropertyUpdate(propertyPath, oldValue, newValue);
        }

        // Reset layout properties
        if (propertyPath.localeCompare('selectedLayoutKey') === 0 && !isEqual(oldValue, newValue) && this.properties.selectedLayoutKey !== BuiltinLayoutsKeys.ResultsDebug.toString()) {
            this.properties.layoutProperties = {};
        }

        if (propertyPath.localeCompare('verticalsDataSourceReference') === 0 && this.properties.verticalsDataSourceReference) {
            this.ensureDynamicDataSourcesConnection();
            this.context.propertyPane.refresh();
        }

        if (propertyPath.localeCompare('useVerticals') === 0) {
            if (!this.properties.useVerticals) {
                this.properties.verticalsDataSourceReference = undefined;
                this.properties.selectedVerticalKeys = [];
                this._verticalsSourceData = undefined;
            }
        }

        if (propertyPath.localeCompare('extensibilityLibraryConfiguration') === 0) {

            // Remove duplicates if any
            this.properties.extensibilityLibraryConfiguration = uniqBy(this.properties.extensibilityLibraryConfiguration, 'id');

            await this.ensureExtensionsLoaded(true);

            // The selected layout may come from a library which is not loaded anymore
            if (this.availableLayoutDefinitions.filter(layout => layout.key === this.properties.selectedLayoutKey).length === 0) {
                this.properties.selectedLayoutKey = BuiltinLayoutsKeys.Vertical;
            }
        }

        // Refresh list of available connections
        this.propertyPaneConnectionsFields = await this.getConnectionOptionsFields();
        this.context.propertyPane.refresh();
    }

    protected get isRenderAsync(): boolean {
        return true;
    }

    private async getDataResultsConnectionFields(): Promise<IPropertyPaneField<any>[]> {

        const availableSources = await this.dynamicDataService.getAvailableDataSourcesByType(ComponentType.SearchResults);
        const sourceOptions = availableSources.map(source => {
            return {
                text: source.text,
                key: source.key
            } as IComboBoxOption;
        });

        // The text to display in the combo
        const textDisplayValues: string[] = [];
        sourceOptions.forEach(option => {
            if (this.properties.dataResultsDataSourceReferences.indexOf(option.key as string) !== -1) {
                textDisplayValues.push(option.text);
            }
        });

        const fields: IPropertyPaneField<any>[] = [
            new PropertyPaneAsyncCombo('dataResultsDataSourceReferences', {
                availableOptions: sourceOptions,
                allowFreeform: false,
                textDisplayValue: textDisplayValues.join(','),
                label: webPartStrings.PropertyPane.ConnectionsPage.UseDataResultsFromComponentsLabel,
                description: webPartStrings.PropertyPane.ConnectionsPage.UseDataResultsFromComponentsDescription,
                onPropertyChange: (propertyPath, newValue: IComboBoxOption | IComboBoxOption[], changeCallback?: (targetProperty?: string, newValue?: any) => void) => {

                    // Persist the new data sources references
                    const values = Array.isArray(newValue) ? newValue : [newValue];
                    changeCallback(propertyPath, values.map(option => option.key as string));
                    this.ensureDynamicDataSourcesConnection();

                    // Refresh the property pane for available fields
                    this.context.propertyPane.refresh();
                },
                defaultSelectedKeys: this.properties.dataResultsDataSourceReferences,
                allowMultiSelect: true
            }),
        ];

        // Check bidirectional connection: do the connected results web parts also connect back to this filter web part?
        if (this.properties.dataResultsDataSourceReferences.length > 0 && this._dataSourceDynamicProperties.length > 0) {
            let hasMissingBackConnection = false;

            this._dataSourceDynamicProperties.forEach((dynProp) => {
                const resultData: IDataResultSourceData = DynamicPropertyHelper.tryGetValueSafe(dynProp);
                if (resultData) {
                    // Extract sourceId from the reference (format: "sourceId:propertyId") and check if it ends with this web part's instanceId
                    const connectedRef = resultData.connectedFilterSourceReference;
                    const isConnectedBack = connectedRef &&
                        connectedRef.split(':')[0].endsWith(this.instanceId);
                    if (!isConnectedBack) {
                        hasMissingBackConnection = true;
                    }
                }
            });

            if (hasMissingBackConnection && this._propertyPaneWebPartInformation) {
                fields.push(
                    this._propertyPaneWebPartInformation({
                        description: `<span style="color: #d83b01;">⚠ ${webPartStrings.PropertyPane.ConnectionsPage.BidirectionalConnectionWarning}</span>`,
                        key: 'bidirectionalResultsWarning'
                    })
                );
            }
        }

        return fields;
    }

    private async getConnectionOptionsFields(): Promise<IPropertyPaneField<any>[]> {

        const dataResultsConnectionsFields = await this.getDataResultsConnectionFields();
        const verticalConnectionFields = await this.getVerticalsConnectionFields();

        const connectionFields: IPropertyPaneField<any>[] = [
            ...dataResultsConnectionsFields,
            PropertyPaneHorizontalRule(),
            ...verticalConnectionFields
        ];

        return connectionFields;
    }

    /**
     * Returns property pane 'Styling' page groups
     */
    private getStylingPageGroups(): IPropertyPaneGroup[] {

        let stylingFields: IPropertyPaneField<any>[] = [
            PropertyPaneChoiceGroup('selectedLayoutKey', {
                options: LayoutHelper.getLayoutOptions(this.availableLayoutDefinitions)
            })
        ];

        // We can customize the template for any layout
        stylingFields.push(
            this._propertyFieldCodeEditor('inlineTemplateContent', {
                label: webPartStrings.PropertyPane.LayoutPage.FiltersTemplateFieldLabel,
                panelTitle: webPartStrings.PropertyPane.LayoutPage.FiltersTemplatePanelHeader,
                initialValue: this.templateContentToDisplay,
                deferredValidationTime: 500,
                onPropertyChange: this.onPropertyPaneFieldChanged.bind(this),
                properties: this.properties,
                disabled: false,
                key: 'inlineTemplateContentCodeEditor',
                language: this._propertyFieldCodeEditorLanguages.Handlebars
            }),
        );

        // Only show the template external URL for 'Custom' option
        if (this.properties.selectedLayoutKey === BuiltinLayoutsKeys.FiltersCustom) {
            stylingFields.push(
                PropertyPaneTextField('externalTemplateUrl', {
                    label: webPartStrings.PropertyPane.LayoutPage.TemplateUrlFieldLabel,
                    placeholder: webPartStrings.PropertyPane.LayoutPage.TemplateUrlPlaceholder,
                    deferredValidationTime: 500,
                    onGetErrorMessage: this.onTemplateUrlChange.bind(this)
                }));
        }

        let groups: IPropertyPaneGroup[] = [
            {
                groupName: webPartStrings.PropertyPane.LayoutPage.AvailableLayoutsGroupName,
                groupFields: stylingFields
            }
        ];

        // Add styling options group
        groups.push({
            groupName: webPartStrings.Styling.StylingOptionsGroupName,
            isCollapsed: true,
            groupFields: [
                this._basePropertyFieldColorPicker('filterBackgroundColor', {
                    label: webPartStrings.Styling.FilterBackgroundColorLabel,
                    selectedColor: this.properties.filterBackgroundColor,
                    onPropertyChange: this.onPropertyPaneFieldChanged,
                    properties: this.properties,
                    disabled: false,
                    debounce: 1000,
                    isHidden: false,
                    alphaSliderHidden: false,
                    style: this._basePropertyFieldColorPickerStyle.Inline,
                    key: 'filterBackgroundColorFieldId'
                }),
                this._basePropertyFieldColorPicker('filterBorderColor', {
                    label: webPartStrings.Styling.FilterBorderColorLabel,
                    selectedColor: this.properties.filterBorderColor,
                    onPropertyChange: this.onPropertyPaneFieldChanged,
                    properties: this.properties,
                    disabled: false,
                    debounce: 1000,
                    isHidden: false,
                    alphaSliderHidden: false,
                    style: this._basePropertyFieldColorPickerStyle.Inline,
                    key: 'filterBorderColorFieldId'
                }),
                PropertyPaneSlider('filterBorderThickness', {
                    label: webPartStrings.Styling.FilterBorderThicknessLabel,
                    min: 0,
                    max: 10,
                    step: 1,
                    showValue: true,
                    value: this.properties.filterBorderThickness || 0
                }),
                PropertyPaneButton('resetContentStylingButton', {
                    text: webPartStrings.Styling.ResetToDefaultLabel,
                    buttonType: PropertyPaneButtonType.Command,
                    icon: 'Refresh',
                    onClick: this._resetContentStylingToDefault.bind(this)
                })
            ]
        });

        // Add web part title styling and clear-all groups
        groups = groups.concat([
            this.getTitleStylingPropertyPaneGroup(),
            {
                groupName: webPartStrings.PropertyPane.LayoutPage.ClearAllFiltersGroupName,
                isCollapsed: false,
                groupFields: [
                    PropertyPaneToggle('showClearAllFilters', {
                        label: webPartStrings.PropertyPane.LayoutPage.ShowClearAllFiltersToggleLabel
                    })
                ]
            }
        ]);

        // Add template options if any
        const layoutOptions = this.getLayoutTemplateOptions();
        if (layoutOptions.length > 0) {
            groups.push({
                groupName: webPartStrings.PropertyPane.LayoutPage.LayoutTemplateOptionsGroupName,
                groupFields: layoutOptions
            });
        }

        return groups;
    }

    /**
     * Determines if a filters configuration option is supported by the control selected for a filter.
     * Builtin controls always support all options, custom controls can opt out from the ones they don't use.
     */
    /**
     * Returns an unused internal name for a filter using the 'Type' template. The name is not a managed property,
     * it only identifies the filter in the configuration, on the dynamic data and in the deep link.
     *
     */
    private getTypeFilterFieldName(itemId: string): string {
        const reserved = this._typeFilterDraftNames.get(itemId);
        if (reserved) {
            return reserved;
        }
        const usedNames = (this.properties.filtersConfiguration || [])
            .map(configuration => (configuration.filterName || '').toLowerCase());
        usedNames.push(...this._typeFilterDraftNames.values());

        let candidate = 'type';
        let suffix = 2;

        while (usedNames.includes(candidate)) {
            candidate = `type${suffix++}`;
        }

        this._typeFilterDraftNames.set(itemId, candidate);
        return candidate;
    }

    private supportsFilterOption(selectedTemplate: string, option: 'multiValues' | 'valuesCount' | 'maxBuckets'): boolean {
        return FilterControlHelper.supportsOption(selectedTemplate, this.availableFilterControlDefinitions, option);
    }

    /**
     * Determines the group fields for filters settings
     */
    private getFilterSettings(): IPropertyPaneField<any>[] {

        let availableFieldOptionsFromResults: IComboBoxOption[] = [];
        const connectedResults = this._dataSourceDynamicProperties
            .map(property => DynamicPropertyHelper.tryGetValueSafe(property));
        const canCheckSharePointRefiners = connectedResults.length > 0
            && connectedResults.every(data => data?.dataSourceKey === BuiltinDataSourceProviderKeys.SharePointSearch);
        const canUseTypeFilter = connectedResults.some(data => data?.dataSourceKey === BuiltinDataSourceProviderKeys.SharePointSearch);
        const hasSavedTypeFilter = (this.properties.filtersConfiguration || [])
            .some(configuration => configuration.selectedTemplate === BuiltinFilterTemplates.Type);
        let refinerSchemaOptions: Promise<IComboBoxOption[]> | undefined;
        const loadRefinerSchemaOptions = (): Promise<IComboBoxOption[]> => {
            if (!refinerSchemaOptions) {
                refinerSchemaOptions = import(
                    /* webpackChunkName: 'pnp-modern-search-managed-property-schema' */
                    '../../helpers/ManagedPropertySchema'
                )
                    .then(({ getRefinableSchemaOptions }) => getRefinableSchemaOptions())
                    .catch(error => {
                        Log.error(LogSource, error instanceof Error ? error : new Error(String(error)), this.context.serviceScope);
                        return [];
                    });
            }
            return refinerSchemaOptions;
        };
        const defaultMaxBuckets = getCommonDefaultMaxBuckets(this._dataSourceDynamicProperties.map(property => {
            const data: IDataResultSourceData | undefined = DynamicPropertyHelper.tryGetValueSafe(property);
            return data?.defaultMaxBuckets;
        }));

        let filterNameCollectionField: any[] = [{
            id: 'filterName',
            title: webPartStrings.PropertyPane.DataFilterCollection.FilterNameLabel,
            type: this._customCollectionFieldType.string,
            required: true
        }];

        if (this._dataSourceDynamicProperties) {

            let allAvailableFieldsFromResults: string[] = [];
            this._dataSourceDynamicProperties.forEach(dataSourceDynamicProperty => {

                const dataResultsData = DynamicPropertyHelper.tryGetValueSafe(dataSourceDynamicProperty);
                if (dataResultsData) {
                    allAvailableFieldsFromResults = allAvailableFieldsFromResults.concat(dataResultsData.availableFieldsFromResults);
                }
            });

            availableFieldOptionsFromResults = uniq(allAvailableFieldsFromResults).map(field => {
                // Trim common prefixes to make field names cleaner for filtering
                let cleanFieldName = field;
                if (field.startsWith('resource.fields.')) {
                    cleanFieldName = field.replace('resource.fields.', '');
                } else if (field.startsWith('resource.listItem.fields.')) {
                    cleanFieldName = field.replace('resource.listItem.fields.', '');
                } else if (field.startsWith('resource.')) {
                    cleanFieldName = field.replace('resource.', '');
                }
                return { key: cleanFieldName, text: cleanFieldName };
            });
        }

        if (availableFieldOptionsFromResults.length > 0 || canUseTypeFilter || hasSavedTypeFilter) {
            filterNameCollectionField = [{
                id: 'filterName',
                title: webPartStrings.PropertyPane.DataFilterCollection.FilterNameLabel,
                type: this._customCollectionFieldType.custom,
                required: true,
                onCustomRender: (field, value, onUpdate, item, itemId) => {
                    // The 'Type' categories come from several managed properties, so the row needs no property
                    if (item.selectedTemplate === BuiltinFilterTemplates.Type) {
                        return React.createElement(this._typeFilterFieldCell, {
                            value: value,
                            displayName: item.displayValue,
                            suggestedName: value || this.getTypeFilterFieldName(itemId),
                            typeLabel: webPartStrings.PropertyPane.DataFilterCollection.Templates.TypeTemplate,
                            onUpdate: onUpdate
                        });
                    }

                    const checkRefiners = canCheckSharePointRefiners
                        && item.selectedTemplate !== BuiltinFilterTemplates.StaticPeople
                        && !this.availableFilterControlDefinitions.some(control => control.key === item.selectedTemplate);
                    if (!checkRefiners && availableFieldOptionsFromResults.length === 0) {
                        return React.createElement(React.Suspense, { fallback: null },
                            React.createElement(FilterFieldTextInput, {
                                placeholder: field.title,
                                value: item[field.id] || '',
                                required: field.required,
                                inputClassName: 'PropertyFieldCollectionData__panel__string-field',
                                onChange: (_event, newValue) => onUpdate(field.id, newValue)
                            })
                        );
                    }
                    return (
                        React.createElement("div", { title: item[field.id] ? item[field.id] : '' },
                            React.createElement(AsyncCombo, {
                                allowFreeform: true,
                                availableOptions: checkRefiners ? [] : availableFieldOptionsFromResults,
                                loadOptionsOnFirstOpen: checkRefiners,
                                addUnlistedSingleValueToOptions: !checkRefiners,
                                stateKey: checkRefiners ? 'sharepoint-refiner-schema' : undefined,
                                placeholder: webPartStrings.PropertyPane.DataFilterCollection.SelectFilterComboBoxLabel,
                                textDisplayValue: item[field.id] ? item[field.id] : '',
                                defaultSelectedKey: item[field.id] ? item[field.id] : '',
                                onLoadOptions: () => {
                                    return checkRefiners ? loadRefinerSchemaOptions() : Promise.resolve(availableFieldOptionsFromResults);
                                },
                                onUpdateOptions: () => { },
                                onUpdate: (filterValue: IComboBoxOption) => {
                                    onUpdate(field.id, filterValue.key);
                                }
                            } as IAsyncComboProps)
                        )
                    );
                }
            }];
        }

        let filterSettings = [
            this._propertyFieldCollectionData('filtersConfiguration', {
                manageBtnLabel: webPartStrings.PropertyPane.DataFilterCollection.CustomizeFiltersBtnLabel,
                key: 'filters',
                enableSorting: true,
                panelHeader: webPartStrings.PropertyPane.DataFilterCollection.CustomizeFiltersHeader,
                panelDescription: webPartStrings.PropertyPane.DataFilterCollection.CustomizeFiltersDescription,
                label: webPartStrings.PropertyPane.DataFilterCollection.CustomizeFiltersFieldLabel,
                value: this.properties.filtersConfiguration,
                tableClassName: `${commonStyles.slotTable} ${commonStyles.filterSettingsTable}`,
                fields: [
                    {
                        id: 'displayValue',
                        title: webPartStrings.PropertyPane.DataFilterCollection.FilterDisplayName,
                        type: this._customCollectionFieldType.string
                    },
                    ...filterNameCollectionField,
                    {
                        id: 'maxBuckets',
                        title: webPartStrings.PropertyPane.DataFilterCollection.FilterMaxBuckets,
                        type: this._customCollectionFieldType.custom,
                        required: false,
                        onCustomRender: (field, value, onUpdate, item, itemId) => {
                            return React.createElement(MaxBucketsEditor, {
                                key: `${field.id}-${itemId}`,
                                value: value,
                                defaultMaxBuckets: item.selectedTemplate === BuiltinFilterTemplates.Type ? DEFAULT_TYPE_REFINER_MAX_BUCKETS : defaultMaxBuckets,
                                disabled: item.selectedTemplate === BuiltinFilterTemplates.StaticPeople || !this.supportsFilterOption(item.selectedTemplate, 'maxBuckets'),
                                onUpdate: newValue => onUpdate(field.id, newValue)
                            });
                        }
                    },
                    {
                        id: 'showLimitExceededWarning',
                        title: webPartStrings.PropertyPane.DataFilterCollection.FilterLimitReachedWarningToggle,
                        type: this._customCollectionFieldType.custom,
                        defaultValue: false,
                        onCustomRender: (field, value, onUpdate, item: IHierarchicalFilterConfiguration, itemId) => {
                            return React.createElement("div", { key: `${field.id}-${itemId}` },
                                React.createElement(Checkbox, {
                                    defaultChecked: item.showLimitExceededWarning ?? false,
                                    disabled: item.selectedTemplate === BuiltinFilterTemplates.DateRange || item.selectedTemplate === BuiltinFilterTemplates.DateInterval || item.selectedTemplate === BuiltinFilterTemplates.StaticPeople || !this.supportsFilterOption(item.selectedTemplate, 'maxBuckets'),
                                    onChange: (ev, checked: boolean) => {
                                        onUpdate(field.id, checked);
                                    }
                                })
                            );
                        }
                    },
                    {
                        id: 'selectedTemplate',
                        title: webPartStrings.PropertyPane.DataFilterCollection.FilterTemplate,
                        type: this._customCollectionFieldType.dropdown,
                        required: true,
                        options: [
                            {
                                key: BuiltinFilterTemplates.CheckBox,
                                text: webPartStrings.PropertyPane.DataFilterCollection.Templates.CheckBoxTemplate
                            },
                            {
                                key: BuiltinFilterTemplates.DateRange,
                                text: webPartStrings.PropertyPane.DataFilterCollection.Templates.DateRangeTemplate
                            },
                            {
                                key: BuiltinFilterTemplates.DateInterval,
                                text: webPartStrings.PropertyPane.DataFilterCollection.Templates.DateIntervalTemplate
                            },
                            {
                                key: BuiltinFilterTemplates.People,
                                text: webPartStrings.PropertyPane.DataFilterCollection.Templates.PeopleTemplate
                            },
                            {
                                key: BuiltinFilterTemplates.StaticPeople,
                                text: webPartStrings.PropertyPane.DataFilterCollection.Templates.StaticPeopleTemplate
                            },
                            {
                                key: BuiltinFilterTemplates.ComboBox,
                                text: webPartStrings.PropertyPane.DataFilterCollection.Templates.ComboBoxTemplate
                            },
                            {
                                key: BuiltinFilterTemplates.Hierarchical,
                                text: webPartStrings.PropertyPane.DataFilterCollection.Templates.HierarchicalFilterTemplate
                            },
                            ...(canUseTypeFilter || hasSavedTypeFilter ? [{
                                key: BuiltinFilterTemplates.Type,
                                text: webPartStrings.PropertyPane.DataFilterCollection.Templates.TypeTemplate,
                                disabled: !canUseTypeFilter
                            }] : []),
                            // Filter controls coming from the registered extensibility libraries
                            ...this.availableFilterControlDefinitions.map(control => {
                                return {
                                    key: control.key,
                                    text: control.name ? control.name : control.key
                                };
                            })
                        ]
                    },
                    {
                        id: 'allowedEmailDomains',
                        title: webPartStrings.PropertyPane.DataFilterCollection.AllowedEmailDomains,
                        type: this._customCollectionFieldType.custom,
                        onGetErrorMessage: (value: unknown, index: number, item: IStaticPeopleFilterConfiguration) =>
                            item.selectedTemplate === BuiltinFilterTemplates.StaticPeople && !PeoplePickerDomainHelper.parse(value).valid
                                ? webPartStrings.PropertyPane.DataFilterCollection.AllowedEmailDomainsInvalid
                                : '',
                        onCustomRender: (field, value, onUpdate, item: IStaticPeopleFilterConfiguration, itemId) => {
                            return React.createElement(React.Suspense, { key: `${field.id}-${itemId}`, fallback: null },
                                React.createElement(AllowedEmailDomainsEditor, {
                                    value,
                                    disabled: item.selectedTemplate !== BuiltinFilterTemplates.StaticPeople,
                                    onSave: (domains: string) => onUpdate(field.id, domains)
                                })
                            );
                        }
                    },

                    {
                        id: 'expandByDefault',
                        title: webPartStrings.PropertyPane.DataFilterCollection.FilterExpandByDefault,
                        type: this._customCollectionFieldType.custom,
                        defaultValue: false,
                        onCustomRender: (field, value, onUpdate, item: IDataFilterConfiguration, itemId) => {
                            return React.createElement("div", { key: `${field.id}-${itemId}` },
                                React.createElement(Checkbox, {
                                    defaultChecked: item.selectedTemplate === BuiltinFilterTemplates.ComboBox ? false : item.expandByDefault,
                                    disabled: item.selectedTemplate === BuiltinFilterTemplates.ComboBox,
                                    onChange: (ev, checked: boolean) => {
                                        onUpdate(field.id, checked);
                                    }
                                })
                            );
                        }
                    },
                    {
                        id: 'showCount',
                        title: webPartStrings.PropertyPane.DataFilterCollection.ShowCount,
                        type: this._customCollectionFieldType.custom,
                        defaultValue: false,
                        onCustomRender: (field, value, onUpdate, item: IDataFilterConfiguration, itemId) => {
                            return React.createElement("div", { key: `${field.id}-${itemId}` },
                                React.createElement(Checkbox, {
                                    defaultChecked: item.selectedTemplate === BuiltinFilterTemplates.DateRange || item.selectedTemplate === BuiltinFilterTemplates.StaticPeople || !this.supportsFilterOption(item.selectedTemplate, 'valuesCount') ? false : item.showCount,
                                    disabled: item.selectedTemplate === BuiltinFilterTemplates.DateRange || item.selectedTemplate === BuiltinFilterTemplates.StaticPeople || !this.supportsFilterOption(item.selectedTemplate, 'valuesCount'),
                                    onChange: (ev, checked: boolean) => {
                                        onUpdate(field.id, checked);
                                    }
                                })
                            );
                        }
                    },
                    {
                        id: 'isMulti',
                        title: webPartStrings.PropertyPane.DataFilterCollection.IsMulti,
                        type: this._customCollectionFieldType.custom,
                        defaultValue: false,
                        onCustomRender: (field, value, onUpdate, item: IDataFilterConfiguration, itemId) => {
                            return React.createElement("div", { key: `${field.id}-${itemId}` },
                                React.createElement(Checkbox, {
                                    defaultChecked: item.selectedTemplate === BuiltinFilterTemplates.DateRange || item.selectedTemplate === BuiltinFilterTemplates.DateInterval || !this.supportsFilterOption(item.selectedTemplate, 'multiValues') ? false : item.isMulti,
                                    disabled: item.selectedTemplate === BuiltinFilterTemplates.DateRange || item.selectedTemplate === BuiltinFilterTemplates.DateInterval || !this.supportsFilterOption(item.selectedTemplate, 'multiValues'),
                                    onChange: (ev, checked: boolean) => {
                                        onUpdate(field.id, checked);
                                    }
                                })
                            );
                        }
                    },
                    {
                        id: 'operator',
                        title: webPartStrings.PropertyPane.DataFilterCollection.Operator,
                        type: this._customCollectionFieldType.custom,
                        defaultValue: FilterConditionOperator.AND,
                        onCustomRender: (field, value, onUpdate, item: IDataFilterConfiguration, itemId) => {

                            return React.createElement("div", { key: `${field.id}-${itemId}` },
                                React.createElement(Dropdown, {
                                    disabled: item.isMulti ? false : true,
                                    onChange: (event: React.FormEvent<HTMLDivElement>, optionItem: IDropdownOption) => {
                                        onUpdate(field.id, optionItem.key);
                                    },
                                    selectedKey: item.selectedTemplate === BuiltinFilterTemplates.DateRange || item.selectedTemplate === BuiltinFilterTemplates.DateInterval ? FilterConditionOperator.AND : item.operator,
                                    options: [
                                        {
                                            key: FilterConditionOperator.AND,
                                            text: webPartStrings.PropertyPane.DataFilterCollection.ANDOperator
                                        },
                                        {
                                            key: FilterConditionOperator.OR,
                                            text: webPartStrings.PropertyPane.DataFilterCollection.OROperator
                                        }
                                    ]
                                } as IDropdownProps));
                        },
                        required: false,
                    },
                    {
                        id: 'sortBy',
                        title: webPartStrings.PropertyPane.DataFilterCollection.SortBy,
                        type: this._customCollectionFieldType.custom,
                        defaultValue: FilterSortType.ByName,
                        onCustomRender: (field, value, onUpdate, item) => {
                            const currentItem = item as IHierarchicalFilterConfiguration;
                            return (
                                React.createElement("div", null,
                                    React.createElement(Dropdown, {
                                        options: [
                                            {
                                                key: FilterSortType.ByName,
                                                text: webPartStrings.PropertyPane.DataFilterCollection.SortByName
                                            },
                                            {
                                                key: FilterSortType.ByCount,
                                                text: webPartStrings.PropertyPane.DataFilterCollection.SortByCount
                                            },
                                        ],
                                        disabled: currentItem.selectedTemplate === BuiltinFilterTemplates.DateRange || currentItem.selectedTemplate === BuiltinFilterTemplates.DateInterval || currentItem.selectedTemplate === BuiltinFilterTemplates.StaticPeople || currentItem.selectedTemplate === BuiltinFilterTemplates.Hierarchical,
                                        selectedKey: item.sortBy ?? (currentItem.selectedTemplate === BuiltinFilterTemplates.Type ? FilterSortType.ByCount : undefined),
                                        onChange: (ev, option) => onUpdate(field.id, option.key),
                                    } as IDropdownProps)
                                )
                            );
                        }
                    },
                    {
                        id: 'sortDirection',
                        title: webPartStrings.PropertyPane.DataFilterCollection.SortDirection,
                        type: this._customCollectionFieldType.custom,
                        defaultValue: FilterSortDirection.Ascending,
                        onCustomRender: (field, value, onUpdate, item) => {
                            const currentItem = item as IHierarchicalFilterConfiguration;
                            return (
                                React.createElement("div", null,
                                    React.createElement(Dropdown, {
                                        options: [
                                            {
                                                key: FilterSortDirection.Ascending,
                                                text: webPartStrings.PropertyPane.DataFilterCollection.SortAscending
                                            },
                                            {
                                                key: FilterSortDirection.Descending,
                                                text: webPartStrings.PropertyPane.DataFilterCollection.SortDescending
                                            },
                                        ],
                                        disabled: currentItem.selectedTemplate === BuiltinFilterTemplates.DateRange || currentItem.selectedTemplate === BuiltinFilterTemplates.DateInterval || currentItem.selectedTemplate === BuiltinFilterTemplates.StaticPeople || currentItem.selectedTemplate === BuiltinFilterTemplates.Hierarchical,
                                        selectedKey: item.sortDirection ?? this.getDefaultTypeSortDirection(currentItem.selectedTemplate, item.sortBy),
                                        onChange: (ev, option) => onUpdate(field.id, option.key),
                                    } as IDropdownProps)
                                )
                            );
                        }
                    },
                    {
                        id: 'hierarchicalSettings',
                        title: 'Hierarchical Settings',
                        type: this._customCollectionFieldType.custom,
                        onCustomRender: (field, value, onUpdate, item: IHierarchicalFilterConfiguration, itemId) => {
                            if (item.selectedTemplate !== BuiltinFilterTemplates.Hierarchical) {
                                return null;
                            }

                            const uiState = this.getHierarchicalSettingsUiState(itemId);
                            const showModal = uiState.showModal;

                            const currentTermSetId = item.termSetId || '';

                            const extractGuid = (guidStr: string): string => {
                                if (!guidStr) {
                                    return '';
                                }

                                const match = /Guid\(([0-9a-fA-F-]{36})\)/.exec(guidStr);
                                return match ? match[1] : guidStr;
                            };

                            let currentTermSetName = 'Not selected';
                            if (currentTermSetId) {
                                Array.from(this.groupedTermSets.values()).forEach(termSets => {
                                    const found = termSets.find(ts => extractGuid(ts.id) === currentTermSetId);
                                    if (found) {
                                        currentTermSetName = found.name;
                                    }
                                });
                            }

                            const expandedGroups = new Set<string>(uiState.expandedGroups);

                            if (currentTermSetId && expandedGroups.size === 0) {
                                Array.from(this.groupedTermSets.keys()).forEach(groupId => {
                                    const termSets = this.groupedTermSets.get(groupId);
                                    if (termSets) {
                                        const hasSelectedTermSet = termSets.some(ts => extractGuid(ts.id) === currentTermSetId);
                                        if (hasSelectedTermSet) {
                                            expandedGroups.add(groupId);
                                            uiState.expandedGroups = new Set(expandedGroups);
                                        }
                                    }
                                });
                            }

                            const toggleGroupExpanded = (groupId: string) => {
                                if (expandedGroups.has(groupId)) {
                                    expandedGroups.delete(groupId);
                                } else {
                                    expandedGroups.add(groupId);
                                }

                                uiState.expandedGroups = new Set(expandedGroups);
                                this.context.propertyPane.refresh();
                            };

                            const effectiveCacheDuration = item.cacheDuration ?? 3;
                            const hideNodesNotInDataSet = item.hideNodesNotInDataSet ?? false;
                            const expandAllNodesByDefault = item.expandAllNodesByDefault ?? false;
                            const showParentInSelectionPill = item.showParentInSelectionPill ?? false;
                            const showParentLabel = webPartStrings.PropertyPane.DataFilterCollection.ShowParentInSelectionPill;

                            if (!showModal) {
                                return React.createElement("div", {
                                    key: `${field.id}-${itemId}`,
                                    style: { marginTop: '10px' }
                                },
                                    React.createElement("div", {
                                        style: {
                                            padding: '10px 12px',
                                            backgroundColor: '#f0f0f0',
                                            border: '1px solid #d0d0d0',
                                            borderRadius: '2px',
                                            marginBottom: '10px'
                                        }
                                    },
                                        React.createElement("div", { style: { marginBottom: '8px' } },
                                            React.createElement("strong", null, 'Term Set: '),
                                            React.createElement("span", { style: { color: '#444' } }, currentTermSetName)
                                        ),
                                        React.createElement("div", null,
                                            React.createElement("strong", null, 'Cache Duration: '),
                                            React.createElement("span", { style: { color: '#444' } }, `${effectiveCacheDuration} days`)
                                        ),
                                        React.createElement("div", { style: { marginTop: '8px' } },
                                            React.createElement("strong", null, `${webPartStrings.PropertyPane.DataFilterCollection.HideNodesNotInDataSet}: `),
                                            React.createElement("span", { style: { color: '#444' } }, hideNodesNotInDataSet ? 'Yes' : 'No')
                                        ),
                                        React.createElement("div", { style: { marginTop: '8px' } },
                                            React.createElement("strong", null, `${webPartStrings.PropertyPane.DataFilterCollection.ExpandAllNodesByDefault}: `),
                                            React.createElement("span", { style: { color: '#444' } }, expandAllNodesByDefault ? 'Yes' : 'No')
                                        )
                                    ),
                                    React.createElement("button", {
                                        className: 'ms-Button ms-Button--primary',
                                        onClick: () => {
                                            uiState.showModal = true;
                                            uiState.cacheMessage = '';
                                            this.context.propertyPane.refresh();
                                        },
                                        style: {
                                            padding: '8px 16px',
                                            backgroundColor: 'var(--themePrimary, #106ebe)',
                                            color: 'var(--white, #ffffff)',
                                            border: 'none',
                                            borderRadius: '2px',
                                            cursor: 'pointer',
                                            fontSize: '14px',
                                            fontWeight: '600'
                                        }
                                    }, 'Edit Hierarchical Settings')
                                );
                            }

                            return React.createElement("div", {
                                key: `${field.id}-modal-${itemId}`,
                                style: {
                                    position: 'fixed',
                                    top: 0,
                                    left: 0,
                                    right: 0,
                                    bottom: 0,
                                    backgroundColor: 'rgba(0, 0, 0, 0.5)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    zIndex: 10000
                                },
                                onClick: (e) => {
                                    if (e.target === e.currentTarget) {
                                        uiState.showModal = false;
                                        this.context.propertyPane.refresh();
                                    }
                                }
                            },
                                React.createElement("div", {
                                    style: {
                                        backgroundColor: 'white',
                                        borderRadius: '4px',
                                        padding: '20px',
                                        width: '90%',
                                        maxWidth: '500px',
                                        maxHeight: '80vh',
                                        overflowY: 'auto',
                                        boxShadow: '0 4px 16px rgba(0, 0, 0, 0.2)'
                                    }
                                },
                                    React.createElement("div", {
                                        style: {
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'center',
                                            marginBottom: '20px',
                                            borderBottom: '1px solid #e0e0e0',
                                            paddingBottom: '10px'
                                        }
                                    },
                                        React.createElement("h3", { style: { margin: 0, fontSize: '16px', fontWeight: '600' } }, 'Hierarchical Filter Settings'),
                                        React.createElement("button", {
                                            onClick: () => {
                                                uiState.showModal = false;
                                                this.context.propertyPane.refresh();
                                            },
                                            style: {
                                                background: 'none',
                                                border: 'none',
                                                fontSize: '24px',
                                                cursor: 'pointer',
                                                padding: 0,
                                                color: '#666'
                                            }
                                        }, '✕')
                                    ),

                                    React.createElement("div", { style: { marginBottom: '20px' } },
                                        React.createElement(Checkbox, {
                                            checked: hideNodesNotInDataSet,
                                            label: webPartStrings.PropertyPane.DataFilterCollection.HideNodesNotInDataSet,
                                            onChange: (ev, checked?: boolean) => {
                                                onUpdate('hideNodesNotInDataSet', checked ?? false);
                                            }
                                        })
                                    ),

                                    React.createElement("div", { style: { marginBottom: '20px' } },
                                        React.createElement(Checkbox, {
                                            checked: expandAllNodesByDefault,
                                            label: webPartStrings.PropertyPane.DataFilterCollection.ExpandAllNodesByDefault,
                                            onChange: (ev, checked?: boolean) => {
                                                onUpdate('expandAllNodesByDefault', checked ?? false);
                                            }
                                        })
                                    ),

                                    React.createElement("div", { style: { marginBottom: '20px' } },
                                        React.createElement(Checkbox, {
                                            checked: showParentInSelectionPill,
                                            label: showParentLabel,
                                            onChange: (_ev, checked) => {
                                                onUpdate('showParentInSelectionPill', checked ?? false);
                                            }
                                        })
                                    ),

                                    React.createElement("div", { style: { marginBottom: '20px' } },
                                        React.createElement("label", {
                                            style: {
                                                display: 'block',
                                                marginBottom: '8px',
                                                fontWeight: '600',
                                                fontSize: '13px'
                                            }
                                        }, 'Select Term Set:'),
                                        React.createElement("input", {
                                            type: 'text',
                                            placeholder: 'Search term sets...',
                                            value: uiState.searchText,
                                            onChange: (e) => {
                                                uiState.searchText = e.target.value.toLowerCase();
                                                this.context.propertyPane.refresh();
                                            },
                                            style: {
                                                width: '100%',
                                                padding: '8px',
                                                marginBottom: '10px',
                                                border: '1px solid #d0d0d0',
                                                borderRadius: '2px',
                                                fontSize: '13px',
                                                boxSizing: 'border-box'
                                            }
                                        }),
                                        React.createElement("div", {
                                            style: {
                                                border: '1px solid #ccc',
                                                borderRadius: '2px',
                                                maxHeight: '200px',
                                                overflowY: 'auto',
                                                padding: '8px'
                                            }
                                        },
                                            (() => {
                                                const searchText = uiState.searchText;

                                                const matchesSearch = (termSetName: string): boolean => {
                                                    if (!searchText) {
                                                        return true;
                                                    }

                                                    return termSetName.toLowerCase().includes(searchText);
                                                };

                                                const groupHasMatches = (termSets: Array<{ id: string, name: string, groupId: string, groupName: string }>): boolean => {
                                                    if (!searchText) {
                                                        return true;
                                                    }

                                                    return termSets.some(ts => matchesSearch(ts.name));
                                                };

                                                if (Array.from(this.groupedTermSets.entries()).length === 0) {
                                                    return React.createElement("div", { style: { color: '#999', fontStyle: 'italic' } },
                                                        'No term sets available. Loading term store...');
                                                }

                                                return Array.from(this.groupedTermSets.entries()).map(([groupId, termSets]) => {
                                                    if (!groupHasMatches(termSets)) {
                                                        return null;
                                                    }

                                                    const groupName = termSets.length > 0 ? termSets[0].groupName : groupId;
                                                    const isExpanded = expandedGroups.has(groupId);

                                                    return React.createElement("div", { key: groupId },
                                                        React.createElement("div", {
                                                            style: {
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                padding: '4px 0',
                                                                cursor: 'pointer',
                                                                userSelect: 'none'
                                                            },
                                                            onClick: () => toggleGroupExpanded(groupId)
                                                        },
                                                            React.createElement("span", {
                                                                style: { marginRight: '6px', minWidth: '16px', fontSize: '12px', fontWeight: 'bold' }
                                                            }, isExpanded ? '▼' : '▶'),
                                                            React.createElement("span", { style: { fontWeight: 'bold', color: '#333' } }, groupName)
                                                        ),
                                                        isExpanded && React.createElement("div", {
                                                            style: { marginLeft: '16px', paddingBottom: '8px' }
                                                        },
                                                            termSets.filter(ts => matchesSearch(ts.name)).map(ts => {
                                                                const cleanTermSetId = extractGuid(ts.id);
                                                                const isSelected = cleanTermSetId === currentTermSetId;

                                                                return React.createElement("div", {
                                                                    key: ts.id,
                                                                    onClick: () => {
                                                                        const cleanGroupId = extractGuid(ts.groupId);
                                                                        onUpdate('termSetId', cleanTermSetId);
                                                                        onUpdate('termGroupId', cleanGroupId);
                                                                    },
                                                                    style: {
                                                                        display: 'flex',
                                                                        alignItems: 'center',
                                                                        padding: '6px 8px',
                                                                        marginBottom: '4px',
                                                                        backgroundColor: isSelected ? '#e3f2fd' : '#f5f5f5',
                                                                        border: isSelected ? '2px solid #2196F3' : '1px solid #ddd',
                                                                        borderRadius: '2px',
                                                                        cursor: 'pointer'
                                                                    }
                                                                },
                                                                    React.createElement("input", {
                                                                        type: 'checkbox',
                                                                        checked: isSelected,
                                                                        readOnly: true,
                                                                        style: { marginRight: '8px', cursor: 'pointer' }
                                                                    }),
                                                                    ts.name
                                                                );
                                                            })
                                                        )
                                                    );
                                                }).filter(x => x !== null);
                                            })()
                                        )
                                    ),

                                    React.createElement("div", { style: { marginBottom: '20px' } },
                                        React.createElement("label", {
                                            style: {
                                                display: 'block',
                                                marginBottom: '8px',
                                                fontWeight: '600',
                                                fontSize: '13px'
                                            }
                                        }, `Cache Duration: ${effectiveCacheDuration} days`),
                                        React.createElement("input", {
                                            type: 'range',
                                            min: 1,
                                            max: 5,
                                            value: effectiveCacheDuration,
                                            onChange: (e) => {
                                                const newValue = Number.parseInt(e.target.value, 10);
                                                onUpdate('cacheDuration', newValue);
                                            },
                                            style: { width: '100%', height: '4px', borderRadius: '2px', outline: 'none', cursor: 'pointer' }
                                        }),
                                        React.createElement("div", {
                                            style: { display: 'flex', justifyContent: 'space-between', marginTop: '4px', fontSize: '12px', color: '#666' }
                                        },
                                            React.createElement("span", null, '1'),
                                            React.createElement("span", null, '5')
                                        )
                                    ),

                                    React.createElement("div", { style: { marginBottom: '20px' } },
                                        React.createElement("button", {
                                            onClick: () => {
                                                if (this.taxonomyService && item.termSetId) {
                                                    this.taxonomyService.clearTermsCache(item.termSetId);
                                                    uiState.cacheMessage = 'Terms cache cleared';
                                                    this.context.propertyPane.refresh();
                                                }
                                            },
                                            style: {
                                                width: '100%',
                                                padding: '10px',
                                                backgroundColor: '#50e6ff',
                                                color: '#333',
                                                border: 'none',
                                                borderRadius: '2px',
                                                cursor: 'pointer',
                                                fontSize: '13px',
                                                fontWeight: '600'
                                            }
                                        }, 'Refresh Cache Now')
                                    ),
                                    uiState.cacheMessage
                                        ? React.createElement(MessageBar, {
                                            messageBarType: MessageBarType.success,
                                            isMultiline: false,
                                            onDismiss: () => {
                                                uiState.cacheMessage = '';
                                                this.context.propertyPane.refresh();
                                            }
                                        }, uiState.cacheMessage)
                                        : null,

                                    React.createElement("div", {
                                        style: { display: 'flex', gap: '8px', justifyContent: 'flex-end' }
                                    },
                                        React.createElement("button", {
                                            className: 'ms-Button ms-Button--primary',
                                            onClick: () => {
                                                uiState.showModal = false;
                                                this.context.propertyPane.refresh();
                                            },
                                            style: {
                                                padding: '8px 16px',
                                                backgroundColor: 'var(--themePrimary, #106ebe)',
                                                color: 'var(--white, #ffffff)',
                                                border: 'none',
                                                borderRadius: '2px',
                                                cursor: 'pointer',
                                                fontSize: '13px',
                                                fontWeight: '600'
                                            }
                                        }, 'Done')
                                    )
                                )
                            );
                        }
                    }
                ]
            }),
            PropertyPaneChoiceGroup('filterOperator', {
                label: webPartStrings.PropertyPane.FiltersSettingsPage.FilterOperator,
                options: [
                    {
                        key: FilterConditionOperator.AND,
                        text: webPartStrings.PropertyPane.DataFilterCollection.ANDOperator
                    },
                    {
                        key: FilterConditionOperator.OR,
                        text: webPartStrings.PropertyPane.DataFilterCollection.OROperator
                    }
                ],
            })
        ];

        return filterSettings;
    }

    private async getVerticalsConnectionFields(): Promise<IPropertyPaneField<any>[]> {

        let verticalsConnectionFields: IPropertyPaneField<any>[] = [
            PropertyPaneToggle('useVerticals', {
                label: commonStrings.PropertyPane.ConnectionsPage.UseDataVerticalsWebPartLabel,
                checked: this.properties.useVerticals
            })
        ];

        if (this.properties.useVerticals) {
            verticalsConnectionFields.splice(1, 0,
                PropertyPaneDropdown('verticalsDataSourceReference', {
                    options: await this.dynamicDataService.getAvailableDataSourcesByType(ComponentType.SearchVerticals),
                    label: commonStrings.PropertyPane.ConnectionsPage.UseDataVerticalsFromComponentLabel
                })
            );

            if (this.properties.verticalsDataSourceReference) {

                // Get all available verticals
                if (this._verticalsSourceData) {
                    const availableVerticals = DynamicPropertyHelper.tryGetValueSafe(this._verticalsSourceData);

                    if (availableVerticals) {

                        // Get the corresponding text for selected keys
                        let selectedKeysAsText: string[] = [];

                        availableVerticals.verticalsConfiguration.forEach(verticalConfiguration => {
                            if (this.properties.selectedVerticalKeys.indexOf(verticalConfiguration.key) !== -1) {
                                selectedKeysAsText.push(verticalConfiguration.tabName);
                            }
                        });

                        verticalsConnectionFields.push(
                            new PropertyPaneAsyncCombo('selectedVerticalKeys', {
                                availableOptions: availableVerticals.verticalsConfiguration.filter(v => !v.isLink).map(verticalConfiguration => {
                                    return {
                                        key: verticalConfiguration.key,
                                        text: verticalConfiguration.tabName
                                    };
                                }),
                                allowMultiSelect: true,
                                allowFreeform: false,
                                description: webPartStrings.PropertyPane.ConnectionsPage.LinkToVerticalLabelHoverMessage,
                                label: webPartStrings.PropertyPane.ConnectionsPage.LinkToVerticalLabel,
                                searchAsYouType: false,
                                defaultSelectedKeys: this.properties.selectedVerticalKeys,
                                textDisplayValue: selectedKeysAsText.join(','),
                                onPropertyChange: this.onCustomPropertyUpdate.bind(this),
                            })
                        );
                    }
                }
            }
        }

        return verticalsConnectionFields;
    }

    /**
     * Custom handler when the external template file URL
     * @param value the template file URL value
     */
    private async onTemplateUrlChange(value: string): Promise<string> {

        try {
            // Doesn't raise any error if file is empty (otherwise error message will show on initial load...)
            if (isEmpty(value)) {
                return '';
            }
            // Resolves an error if the file isn't a valid .htm or .html file
            else if (!this.templateService.isValidTemplateFile(value, [".html", ".htm", ".txt"])) {
                return webPartStrings.PropertyPane.LayoutPage.ErrorTemplateExtension;
            }
            // Resolves an error if the file doesn't answer a simple head request
            else {
                await this.templateService.ensureFileResolves(value);
                return '';
            }
        } catch (error) {
            return Text.format(webPartStrings.PropertyPane.LayoutPage.ErrorTemplateResolve, error);
        }
    }

    /**
     * Initializes the template according to the property pane current configuration
     * @returns the template content as a string
     */
    private async initTemplate(): Promise<void> {

        // Gets the template content according to the selected key. The matching definition can be missing when
        // the layout comes from an extensibility library which is not deployed or registered anymore.
        const selectedLayoutDefinition = this.availableLayoutDefinitions.filter(layout => { return layout.key === this.properties.selectedLayoutKey; })[0];

        if (!selectedLayoutDefinition) {
            throw new Error(Text.format(commonStrings.General.Extensibility.LayoutDefinitionNotFound, this.properties.selectedLayoutKey));
        }

        const selectedLayoutTemplateContent = selectedLayoutDefinition.templateContent;

        if (this.properties.selectedLayoutKey === BuiltinLayoutsKeys.FiltersCustom) {

            if (this.properties.externalTemplateUrl) {
                // We do not support filters as adaptive cards
                this.templateContentToDisplay = await this.templateService.getFileContent(
                    this.properties.externalTemplateUrl,
                    FileFormat.Text,
                    this.displayMode === DisplayMode.Edit
                );
            } else {
                this.templateContentToDisplay = this.properties.inlineTemplateContent ? this.properties.inlineTemplateContent : selectedLayoutTemplateContent;
            }

        } else {
            this.templateContentToDisplay = selectedLayoutTemplateContent;
        }

        return;
    }

    private async initializeWebPartServices(): Promise<void> {
        this.webPartInstanceServiceScope = this.context.serviceScope.startNewChild();
        this.templateService = this.webPartInstanceServiceScope.createAndProvide(TemplateService.ServiceKey, TemplateService);
        this.taxonomyService = this.webPartInstanceServiceScope.createAndProvide(TaxonomyService.ServiceKey, TaxonomyService);
        this.dynamicDataService = this.webPartInstanceServiceScope.createAndProvide(DynamicDataService.ServiceKey, DynamicDataService);
        this.dynamicDataService.dynamicDataProvider = this.context.dynamicDataProvider;
        this.webPartInstanceServiceScope.finish();
    }

    /**
     * Initializes required Web Part properties
     */
    private initializeProperties() {

        this.properties.selectedLayoutKey = this.properties.selectedLayoutKey ? this.properties.selectedLayoutKey : BuiltinLayoutsKeys.Vertical;
        this.properties.inlineTemplateContent = this.properties.inlineTemplateContent ? this.properties.inlineTemplateContent : '';
        this.properties.filterOperator = this.properties.filterOperator ? this.properties.filterOperator : FilterConditionOperator.OR;
        this.properties.showClearAllFilters = this.properties.showClearAllFilters ?? false;
        this.properties.layoutProperties = this.properties.layoutProperties ? this.properties.layoutProperties : {};
        this.properties.dataResultsDataSourceReferences = this.properties.dataResultsDataSourceReferences ? this.properties.dataResultsDataSourceReferences : [];

        if (!this.properties.filtersConfiguration) {
            this.properties.filtersConfiguration = [];
        }

        /* Verticals */
        this.properties.useVerticals = this.properties.useVerticals !== undefined ? this.properties.useVerticals : false;

        if (this.properties.selectedVerticalKeys === undefined) {
            this.properties.selectedVerticalKeys = [];
        }

        // Seed an example row (disabled by default) so the property pane shows users
        // where to add their extension manifest IDs. Disabled — it doesn't try to load.
        this.properties.extensibilityLibraryConfiguration = this.properties.extensibilityLibraryConfiguration ? this.properties.extensibilityLibraryConfiguration : [{
            name: commonStrings.General.Extensibility.DefaultExtensibilityLibraryName,
            enabled: false,
            id: Constants.DEFAULT_EXTENSIBILITY_LIBRARY_COMPONENT_ID
        }];
    }

    /**
     * Loads extensions when the effective configuration changes. Explicit Search Filters
     * configuration wins; otherwise enabled libraries are inherited from connected Results Web Parts.
     */
    private async ensureExtensionsLoaded(forceLoad: boolean = false): Promise<void> {
        if (this.extensionsLoadingPromise !== undefined) {
            await this.extensionsLoadingPromise;
        }

        const effectiveConfiguration = this.getEffectiveExtensibilityLibraryConfiguration();
        const configurationKey = ExtensibilityConfigurationHelper.getConfigurationKey(effectiveConfiguration);
        if (!forceLoad && configurationKey === this.loadedExtensibilityConfigurationKey) {
            return;
        }

        if (configurationKey !== this.loadedExtensibilityConfigurationKey) {
            this.handlebarsCustomizationTracker.reset(this.templateService.Handlebars);
        }

        this.extensionsLoadingPromise = (async () => {
            await this.loadExtensions(effectiveConfiguration, forceLoad);
            const instanceId = this.tryGetInstanceId();
            if (instanceId) {
                await this.templateService.registerWebComponents(this.availableWebComponentDefinitions, instanceId);
            } else {
                Log.verbose(LogSource, "Skipping web component registration because the instance ID is unavailable.", this.context?.serviceScope);
            }
            this.loadedExtensibilityConfigurationKey = configurationKey;
        })();

        try {
            await this.extensionsLoadingPromise;
        } finally {
            this.extensionsLoadingPromise = undefined;
        }
    }

    private getEffectiveExtensibilityLibraryConfiguration(): IExtensibilityConfiguration[] {
        const connectedResultsConfigurations: IExtensibilityConfiguration[] = [];

        this._dataSourceDynamicProperties.forEach(dynamicProperty => {
            const sourceData = DynamicPropertyHelper.tryGetValueSafe(dynamicProperty);
            if (sourceData?.extensibilityLibraryConfiguration) {
                connectedResultsConfigurations.push(...sourceData.extensibilityLibraryConfiguration);
            }
        });

        return ExtensibilityConfigurationHelper.resolveFiltersConfiguration(
            this.properties.extensibilityLibraryConfiguration,
            connectedResultsConfigurations
        );
    }

    /**
     * Loads extensions from the registered extensibility libraries
     * @param librariesConfiguration the extensibility libraries configured on the Web Part
     * @param forceLoad loads the libraries even if nothing custom is currently used (i.e. from the property pane, so custom
     * layouts and filter controls become selectable before anything custom has been applied)
     */
    private async loadExtensions(librariesConfiguration: IExtensibilityConfiguration[], forceLoad: boolean = false) {

        const { AvailableComponents } = await import(
            /* webpackChunkName: 'pnp-modern-search-web-components' */
            '../../components/AvailableComponents'
        );
        this.availableWebComponentDefinitions = AvailableComponents.BuiltinComponents;

        // Only attempt to load extensibility libraries when the Web Part actually uses something provided
        // by one. This avoids the slow retry/backoff load of a registered-but-undeployed library.
        let librariesToLoad = librariesConfiguration || [];
        const enabledCount = librariesToLoad.filter(configuration => configuration.enabled).length;

        if (!forceLoad && enabledCount > 0) {
            try {
                const usage = await ExtensibilityUsageHelper.getFiltersUsage({
                    selectedLayoutKey: this.properties.selectedLayoutKey,
                    filtersConfiguration: this.properties.filtersConfiguration,
                    inlineTemplateContent: this.properties.inlineTemplateContent,
                    externalTemplateUrl: this.properties.externalTemplateUrl,
                    layoutProperties: this.properties.layoutProperties,
                    templateService: this.templateService,
                    inspectExternalTemplates: this.displayMode !== DisplayMode.Edit,
                    builtinLayoutKeys: AvailableLayouts.BuiltinLayouts.map(layout => layout.key),
                    builtinFilterTemplateKeys: Object.keys(BuiltinFilterTypes),
                    builtinComponentNames: this.availableWebComponentDefinitions.map(component => component.componentName)
                });

                if (!usage.usesCustomExtensibility) {
                    librariesToLoad = [];
                    const message = `Skipping load of ${enabledCount} enabled extensibility library/libraries — not used by this Web Part (${usage.reason}).`;
                    Log.verbose(LogSource, message, this.context.serviceScope);
                    ExtensibilityUsageHelper.debugLog(`[${LogSource}] ${message}`);
                } else {
                    const message = `Loading ${enabledCount} enabled extensibility library/libraries — the Web Part uses ${usage.reason}.`;
                    Log.verbose(LogSource, message, this.context.serviceScope);
                    ExtensibilityUsageHelper.debugLog(`[${LogSource}] ${message}`);
                }
            } catch (error) {
                // If usage can't be determined, fall back to loading so nothing custom is missed.
                const details = error instanceof Error ? error.message : String(error);
                Log.warn(LogSource, `Could not evaluate extensibility usage; loading libraries as a fallback. Details: ${details}`, this.context.serviceScope);
            }
        }

        const extensibilityLibraries = await this.extensibilityService.loadExtensibilityLibraries(librariesToLoad);

        // Always start from the builtin definitions so a property pane reload doesn't duplicate entries
        this.availableLayoutDefinitions = AvailableLayouts.BuiltinLayouts.filter(layout => { return layout.type === LayoutType.Filter; });
        this.availableFilterControlDefinitions = [];

        extensibilityLibraries.forEach((extensibilityLibrary: IExtensibilityLibrary) => {

            // Add custom filter layouts if any
            if (extensibilityLibrary.getCustomLayouts) {
                this.availableLayoutDefinitions = this.availableLayoutDefinitions.concat(
                    extensibilityLibrary.getCustomLayouts().filter(layout => layout && layout.type === LayoutType.Filter)
                );
            }

            // Add custom filter controls if any
            if (extensibilityLibrary.getCustomFilterControls) {
                this.availableFilterControlDefinitions = this.availableFilterControlDefinitions.concat(
                    extensibilityLibrary.getCustomFilterControls().filter(control => control && control.key && control.componentName)
                );
            }

            // Add custom web components if any
            if (extensibilityLibrary.getCustomWebComponents) {
                this.availableWebComponentDefinitions = this.availableWebComponentDefinitions.concat(extensibilityLibrary.getCustomWebComponents());
            }

            // Registers Handlebars customizations in the local namespace
            if (extensibilityLibrary.registerHandlebarsCustomizations) {
                this.handlebarsCustomizationTracker.register(
                    this.templateService.Handlebars,
                    () => extensibilityLibrary.registerHandlebarsCustomizations(this.templateService.Handlebars)
                );
            }
        });

        // Remove duplicates coming from multiple libraries declaring the same key
        this.availableLayoutDefinitions = uniqBy(this.availableLayoutDefinitions, 'key');
        this.availableFilterControlDefinitions = uniqBy(this.availableFilterControlDefinitions, 'key');

        // Make the custom controls available to the Handlebars helpers used by the builtin filter layouts
        this.templateService.CustomFilterControls = this.availableFilterControlDefinitions;
    }

    /**
     * Determines the extensibility libraries configuration fields
     */
    private getExtensibilityFields(): IPropertyPaneField<any>[] {

        return [
            this._propertyFieldCollectionData('extensibilityLibraryConfiguration', {
                manageBtnLabel: commonStrings.PropertyPane.InformationPage.Extensibility.ManageBtnLabel,
                key: 'extensibilityLibraryConfiguration',
                enableSorting: true,
                panelHeader: webPartStrings.PropertyPane.InformationPage.Extensibility.PanelHeader,
                panelDescription: webPartStrings.PropertyPane.InformationPage.Extensibility.PanelDescription,
                label: commonStrings.PropertyPane.InformationPage.Extensibility.FieldLabel,
                value: this.properties.extensibilityLibraryConfiguration,
                tableClassName: commonStyles.slotTable,
                fields: [
                    {
                        id: 'name',
                        title: commonStrings.PropertyPane.InformationPage.Extensibility.Columns.Name,
                        type: this._customCollectionFieldType.string
                    },
                    {
                        id: 'id',
                        title: commonStrings.PropertyPane.InformationPage.Extensibility.Columns.Id,
                        type: this._customCollectionFieldType.string,
                        onGetErrorMessage: this._validateGuid.bind(this)
                    },
                    {
                        id: 'enabled',
                        title: commonStrings.PropertyPane.InformationPage.Extensibility.Columns.Enabled,
                        type: this._customCollectionFieldType.custom,
                        required: true,
                        onCustomRender: (field, value, onUpdate, item, itemId) => {
                            return (
                                React.createElement("div", null,
                                    React.createElement(Toggle, {
                                        key: itemId,
                                        checked: value,
                                        offText: commonStrings.General.OffTextLabel,
                                        onText: commonStrings.General.OnTextLabel,
                                        onChange: ((evt, checked) => {
                                            onUpdate(field.id, checked);
                                        })
                                    } as IToggleProps)
                                )
                            );
                        }
                    }
                ]
            })
        ];
    }

    private _validateGuid(value: string): string {
        if (value.length > 0) {
            if (!(/^(\{){0,1}[0-9a-fA-F]{8}\-[0-9a-fA-F]{4}\-[0-9a-fA-F]{4}\-[0-9a-fA-F]{4}\-[0-9a-fA-F]{12}(\}){0,1}$/).test(value)) {
                return 'Invalid GUID';
            }
        }

        return '';
    }

    /**
     * Make sure the dynamic properties are correctly connected to the corresponding sources according to the proeprty pane settings
     */
    private ensureDynamicDataSourcesConnection() {

        // First, unregister the properties every time. Simpler than updated existing ones.
        this._dataSourceDynamicProperties.forEach(dynamicProperty => {
            dynamicProperty.unregister(this.render);
        });

        // Then reset the dynamic properties to an empty array to start connections over.
        this._dataSourceDynamicProperties = [];

        // Search Results Web Part data sources
        if (this.properties.dataResultsDataSourceReferences.length > 0) {

            this.properties.dataResultsDataSourceReferences.forEach(reference => {

                const dataSourceDynamicProperty = new DynamicProperty<IDataResultSourceData>(this.context.dynamicDataProvider);

                // Register the data source manually since we don't want user select properties manually via native property pane controls
                dataSourceDynamicProperty.setReference(reference);
                dataSourceDynamicProperty.register(this.render);

                this._dataSourceDynamicProperties.push(dataSourceDynamicProperty);
            });
        }

        // Search Verticals Web Part data source
        if (this.properties.verticalsDataSourceReference) {

            if (!this._verticalsSourceData) {
                this._verticalsSourceData = new DynamicProperty<IDataVerticalSourceData>(this.context.dynamicDataProvider);
            }

            this._verticalsSourceData.setReference(this.properties.verticalsDataSourceReference);
            this._verticalsSourceData.register(this._onVerticalsDataChanged);

        } else {
            if (this._verticalsSourceData) {
                this._verticalsSourceData.unregister(this._onVerticalsDataChanged);
            }
        }
    }

    public async loadPropertyPaneResources(): Promise<void> {

        await this.loadCommonPropertyPaneResources();

        const { TypeFilterFieldCell } = await import(
            /* webpackChunkName: 'pnp-modern-search-property-pane' */
            './components/TypeFilterFieldCell'
        );
        this._typeFilterFieldCell = TypeFilterFieldCell;

        const { PropertyFieldCodeEditor, PropertyFieldCodeEditorLanguages } = await import(
            /* webpackChunkName: 'pnp-modern-search-code-editor', webpackMode: 'lazy' */
            '@pnp/spfx-property-controls/lib/propertyFields/codeEditor'
        );

        this._propertyFieldCodeEditor = PropertyFieldCodeEditor;
        this._propertyFieldCodeEditorLanguages = PropertyFieldCodeEditorLanguages;

        const { PropertyFieldCollectionData, CustomCollectionFieldType } = await import(
            /* webpackChunkName: 'pnp-modern-search-property-pane' */
            '@pnp/spfx-property-controls/lib/PropertyFieldCollectionData'
        );
        this._propertyFieldCollectionData = PropertyFieldCollectionData;
        this._customCollectionFieldType = CustomCollectionFieldType;

        const { PropertyPanePropertyEditor } = await import(
            /* webpackChunkName: 'pnp-modern-search-property-pane' */
            '@pnp/spfx-property-controls/lib/PropertyPanePropertyEditor'
        );
        this._propertyPanePropertyEditor = PropertyPanePropertyEditor;

        const { PropertyPaneWebPartInformation } = await import(
            /* webpackChunkName: 'pnp-modern-search-property-pane' */
            '@pnp/spfx-property-controls/lib/PropertyPaneWebPartInformation'
        );
        this._propertyPaneWebPartInformation = PropertyPaneWebPartInformation;

        this.propertyPaneConnectionsFields = await this.getConnectionOptionsFields();
    }

    /**
     * Returns layout template options if any
     */
    private getLayoutTemplateOptions(): IPropertyPaneField<any>[] {

        if (this.layout) {
            return this.layout.getPropertyPaneFieldsConfiguration([]);
        } else {
            return [];
        }
    }



    private _resetContentStylingToDefault(): void {
        // Reset all content styling properties to their default values
        this.properties.filterBackgroundColor = undefined;
        this.properties.filterBorderColor = undefined;
        this.properties.filterBorderThickness = undefined;
        // Refresh the property pane to show the reset values
        this.context.propertyPane.refresh();

        // Re-render the web part to apply changes
        this.render();
    }

    private getFilterValueSortName(value: IDataFilterResultValue): string {
        const rawName = `${value?.name ?? ''}`;
        return TaxonomyHelper.resolveDisplayLabel(rawName).toLocaleLowerCase();
    }



    /**
     * Initializes filter results according to 'Static' type filters in the configuration
     * @param filtersConfiguration The current filters configurations
     */
    private _initStaticFilters(filterResults: IDataFilterResult[], filtersConfiguration: IDataFilterConfiguration[], isResultsLoading: boolean = false): IDataFilterResult[] {

        let updatedFilterResults: IFilterResultWithLimitInfo[] = cloneDeep(filterResults);

        // Get the corresponding configuration for this filter
        filtersConfiguration.forEach(filterConfiguration => {

            const shouldKeepVisibleWhenMissing =
                FilterControlHelper.getFilterType(filterConfiguration.selectedTemplate, this.availableFilterControlDefinitions) === FilterType.StaticFilter
                || filterConfiguration.selectedTemplate === BuiltinFilterTemplates.Hierarchical;

            if (shouldKeepVisibleWhenMissing) {

                // Check if the filter already exists
                if (filterResults.filter(filterResult => filterResult.filterName === filterConfiguration.filterName).length === 0) {
                    updatedFilterResults.push({
                        filterName: filterConfiguration.filterName,
                        values: [],
                        isAwaitingResultSignals: isResultsLoading && filterConfiguration.selectedTemplate === BuiltinFilterTemplates.Hierarchical
                    });
                }
            }
        });

        return updatedFilterResults;
    }

    /**
     * Replaces the refinement values behind every 'Type' filter by the categories they describe, so the
     * filter offers 'Word' or 'Image' instead of raw file extensions and content classes. The values of
     * all connected sources are merged first, so a category holds the total count of its buckets.
     *
     * @param filters The refinement values of all connected sources
     * @param filtersConfiguration The effective filters configuration
     * @returns The same filters, with one value per category added for every configured 'Type' filter
     */
    private appendTypeFilterValues(filters: IDataFilterResult[], filtersConfiguration: IDataFilterConfiguration[], sources: IDataResultSourceData[]): IDataFilterResult[] {

        const typeConfigurations = BuiltinFilterTemplates.Type
            ? (filtersConfiguration || [])
                .filter(configuration => configuration.selectedTemplate === BuiltinFilterTemplates.Type)
            : [];

        if (typeConfigurations.length === 0) {
            return filters;
        }

        const { buildTypeFilterResult, getTypeCategory, TypeRefinementFields } = this._typeRefinementMapping;
        const categoryNames = webPartStrings.TypeFilter as { [key: string]: string };
        const typeSources = sources.filter(source => source.dataSourceKey === BuiltinDataSourceProviderKeys.SharePointSearch);
        // The name given to the filter is not a managed property, so a value with that name coming from
        // a source is replaced by the categories.
        const filtersWithoutTypes = filters.filter(filter => {
            return !typeConfigurations.some(configuration => (filter.filterName || '').toLowerCase() === (configuration.filterName || '').toLowerCase());
        });

        return typeConfigurations.reduce((mergedFilters, configuration) => {
            const typeFilter: IFilterResultWithLimitInfo = { filterName: configuration.filterName, values: [] };
            const configuredLimit = configuration.maxBuckets || DEFAULT_TYPE_REFINER_MAX_BUCKETS;
            const limitedRefiners: IFilterResultWithLimitInfo[] = [];
            typeSources.forEach(source => {
                const rowFilters = (source.availablefilters as IFilterResultWithLimitInfo[]).map(filter => {
                    const info = filter.typeRefinerLimitInfo;
                    if (!info) {
                        limitedRefiners.push(filter);
                        return filter;
                    }
                    const limit = Math.min(configuredLimit, info.configuredMaxBuckets);
                    limitedRefiners.push({
                        ...filter,
                        configuredMaxBuckets: limit,
                        returnedValueCount: info.returnedValueCount,
                        isMaxBucketsExceeded: info.returnedValueCount >= limit,
                        isEditModeCapApplied: Boolean(info.isEditModeCapApplied && configuredLimit > limit)
                    });
                    return { ...filter, values: filter.values.slice(0, limit) };
                });
                const rowSource = { ...source, availablefilters: rowFilters };
                const sourceFilter = buildTypeFilterResult(rowFilters, categoryNames, configuration.filterName);
                if (!sourceFilter) return;
                this.correctSelectedTypeCounts([sourceFilter], [configuration], [rowSource]);
                sourceFilter.values.forEach(value => {
                    const existing = typeFilter.values.find(item => item.value === value.value);
                    if (!existing) {
                        typeFilter.values.push(value);
                    } else {
                        existing.count += value.count;
                    }
                });
            });
            const selectedKeys = (this._selectedFilters.find(filter => filter.filterName === configuration.filterName)?.values || [])
                .map(value => value.value);
            const selectedFields = selectedKeys.map(key => {
                const category = getTypeCategory(key);
                if (category) {
                    return category.buckets.map(bucket => bucket.field);
                }
                const isKnownFileType = key.startsWith('filetype:') && key.length > 'filetype:'.length;
                return isKnownFileType ? ['filetype'] : undefined;
            });
            const relevantFields = selectedFields.length > 0 && selectedFields.every(Boolean)
                ? Array.from(new Set(selectedFields.reduce((all, fields) => all.concat(fields), [] as string[])))
                : TypeRefinementFields;
            if (selectedKeys.includes('page') && !relevantFields.includes('promotedstate')) {
                relevantFields.push('promotedstate');
            }
            const exceededRefiners = limitedRefiners
                .filter(filter => relevantFields.includes((filter.filterName || '').toLowerCase()))
                .filter(info => info.isMaxBucketsExceeded);
            const limitedRefiner = exceededRefiners.find(info => info.isEditModeCapApplied) || exceededRefiners[0];
            if (typeFilter && limitedRefiner) {
                typeFilter.isMaxBucketsExceeded = true;
                typeFilter.configuredMaxBuckets = limitedRefiner.configuredMaxBuckets;
                typeFilter.returnedValueCount = limitedRefiner.returnedValueCount;
                typeFilter.isEditModeCapApplied = limitedRefiner.isEditModeCapApplied;
            }

            DebugHelper.debugLog('[PnP Modern Search][Type filter] Built categories', {
                filterName: configuration.filterName,
                refiners: filters.map(filter => filter.filterName),
                categories: typeFilter ? typeFilter.values.map(value => `${value.value}: ${value.count}`) : 'none'
            });

            return typeFilter.values.length ? mergedFilters.concat([typeFilter]) : mergedFilters;
        }, filtersWithoutTypes);
    }

    /**
     * Returns the sort direction used by default for a filter value list. The Type template
     * sorts by name ascending, and by count descending otherwise. Other templates have no default.
     */
    private getDefaultTypeSortDirection(selectedTemplate: string, sortBy?: FilterSortType): FilterSortDirection | undefined {
        if (selectedTemplate !== BuiltinFilterTemplates.Type) {
            return undefined;
        }
        return sortBy === FilterSortType.ByName ? FilterSortDirection.Ascending : FilterSortDirection.Descending;
    }

    private correctSelectedTypeCounts(filters: IDataFilterResult[], configurations: IDataFilterConfiguration[], sources: IDataResultSourceData[]): void {
        const categoryNames = webPartStrings.TypeFilter as { [key: string]: string };
        const { buildTypeFilterResult } = this._typeRefinementMapping;

        configurations.filter(configuration => configuration.selectedTemplate === BuiltinFilterTemplates.Type).forEach(configuration => {
            const selected = this._selectedFilters.find(filter => filter.filterName === configuration.filterName);
            const typeFilter = filters.find(filter => filter.filterName === configuration.filterName);
            if (!selected || !typeFilter) {
                return;
            }

            const selectedKeys = selected.values.map(value => value.value).sort();
            const sourceTypes = sources.filter(source => source.dataSourceKey === BuiltinDataSourceProviderKeys.SharePointSearch).map(source => ({
                source,
                type: buildTypeFilterResult(source.availablefilters, categoryNames, configuration.filterName)
            }));

            typeFilter.values.forEach(value => {
                if (!selectedKeys.includes(value.value) || (value as IDataFilterResultValue & { hideCount?: boolean }).hideCount) {
                    return;
                }

                let correctedCount = 0;
                let wasCapped = false;
                sourceTypes.forEach(({ source, type }) => {
                    const sourceValue = type?.values.find(item => item.value === value.value);
                    if (sourceValue?.count === undefined) {
                        return;
                    }

                    let count = sourceValue.count;
                    const page = source.resultPage;
                    const applied = page?.selectedFilters?.find(filter => filter.filterName === configuration.filterName);
                    const appliedKeys = (applied?.values || []).map(item => item.value).sort();
                    if (source.dataSourceKey === BuiltinDataSourceProviderKeys.SharePointSearch
                        && !source.isLoading
                        && page?.filtersInstanceId && page.filtersInstanceId === this.instanceId
                        && isEqual(appliedKeys, selectedKeys)
                        && Number.isInteger(page.pageNumber) && page.pageNumber >= 1
                        && Number.isInteger(page.pageSize) && page.pageSize > 0
                        && Number.isInteger(page.returnedCount) && page.returnedCount >= 0
                        && page.returnedCount < page.pageSize) {
                        const upperBound = (page.pageNumber - 1) * page.pageSize + page.returnedCount;
                        if (count > upperBound) {
                            count = upperBound;
                            wasCapped = true;
                        }
                    }
                    correctedCount += count;
                });

                if (wasCapped) {
                    value.count = correctedCount;
                }
            });
        });
    }

    /**
     * Merges the filters data coming from multiple connected sources
     * @param dynamicProperties the dynamic properties for connected sources
     * @param filtersConfiguration the effective filters configuration
     */
    private mergeFiltersDataFromSources(dynamicProperties: DynamicProperty<IDataResultSourceData>[], filtersConfiguration: IDataFilterConfiguration[]): IDataResultSourceData {

        let dataResultsSourceData: IDataResultSourceData = {
            availableFieldsFromResults: [],
            availablefilters: []
        };

        let allAvailableFieldsFromResults: string[] = [];
        let allAvailableFilters: IFilterResultWithLimitInfo[] = [];
        const sources: IDataResultSourceData[] = [];

        let allMergedFilters: IFilterResultWithLimitInfo[] = [];

        // Get values for all dynamic properties
        dynamicProperties.forEach(dataSourceDynamicProperty => {

            const dataSourceData = DynamicPropertyHelper.tryGetValueSafe(dataSourceDynamicProperty);
            if (dataSourceData) {
                sources.push(dataSourceData);

                // 1. Concatenate all values from all connected results Web Parts
                allAvailableFieldsFromResults = allAvailableFieldsFromResults.concat(dataSourceData.availableFieldsFromResults);
                const sourceFilters = cloneDeep(dataSourceData.availablefilters) as IFilterResultWithLimitInfo[];
                sourceFilters.forEach(filter => {
                    if (!filter.typeRefinerLimitInfo) {
                        return;
                    }
                    const ordinary = filtersConfiguration.find(configuration =>
                        configuration.selectedTemplate !== BuiltinFilterTemplates.Type
                        && (configuration.filterName || '').toLowerCase() === (filter.filterName || '').toLowerCase());
                    const limit = filter.configuredMaxBuckets ?? ordinary?.maxBuckets ?? dataSourceData.defaultMaxBuckets;
                    if (ordinary && limit > 0) {
                        filter.values = filter.values.slice(0, limit);
                    }
                });
                const hasType = filtersConfiguration.some(configuration => configuration.selectedTemplate === BuiltinFilterTemplates.Type);
                allAvailableFilters = allAvailableFilters.concat(sourceFilters.filter(filter =>
                    !hasType
                    || dataSourceData.dataSourceKey !== BuiltinDataSourceProviderKeys.SharePointSearch
                    || !this._typeRefinementMapping.TypeRefinementFields.includes((filter.filterName || '').toLowerCase())
                    || filtersConfiguration.some(configuration => configuration.selectedTemplate !== BuiltinFilterTemplates.Type
                        && (configuration.filterName || '').toLowerCase() === (filter.filterName || '').toLowerCase())));

                // Merge all custom registred Handlebars helpers from all connected Search Results Web Parts
                if (dataSourceData.handlebarsContext) {
                    Object.keys(dataSourceData.handlebarsContext.helpers).forEach(helperName => {
                        if (!this.templateService.Handlebars.helpers[helperName]) {
                            this.templateService.Handlebars.registerHelper(helperName, dataSourceData.handlebarsContext.helpers[helperName]);
                        }
                    });
                }
            }
        });

        // 2. Concatenate all values from similar filters
        allAvailableFilters.forEach(filterResult => {

            const mergedFilterIdx = allMergedFilters.map(m => m.filterName).indexOf(filterResult.filterName);

            if (mergedFilterIdx === -1) {
                allMergedFilters.push(filterResult);
            } else {

                let allMergedValues: IDataFilterResultValue[] = [];
                const allValues = allMergedFilters[mergedFilterIdx].values.concat(filterResult.values);

                // 3. Sum counts for similar value names
                allValues.forEach(value => {

                    const mergedValueIdx = allMergedValues.map(v => v.name).indexOf(value.name);

                    if (mergedValueIdx === -1) {
                        allMergedValues.push(value);
                    } else {
                        allMergedValues[mergedValueIdx].count = allMergedValues[mergedValueIdx].count + value.count;
                    }
                });

                allMergedFilters[mergedFilterIdx].values = allMergedValues;
                allMergedFilters[mergedFilterIdx].isMaxBucketsExceeded = Boolean(allMergedFilters[mergedFilterIdx].isMaxBucketsExceeded || filterResult.isMaxBucketsExceeded);
                allMergedFilters[mergedFilterIdx].configuredMaxBuckets = allMergedFilters[mergedFilterIdx].configuredMaxBuckets ?? filterResult.configuredMaxBuckets;
                allMergedFilters[mergedFilterIdx].returnedValueCount = Math.max(allMergedFilters[mergedFilterIdx].returnedValueCount ?? 0, filterResult.returnedValueCount ?? 0);
                allMergedFilters[mergedFilterIdx].isEditModeCapApplied = Boolean(allMergedFilters[mergedFilterIdx].isEditModeCapApplied || filterResult.isEditModeCapApplied);
            }
        });

        // 4. Replace the managed properties behind a 'Type' filter by the categories they describe
        const filtersWithTypes = this.appendTypeFilterValues(allMergedFilters, filtersConfiguration, sources);

        // 5. Sort all values according to filter configuration
        const sortedFilters = filtersWithTypes.map(filter => {

            let sortByField = 'name';
            let sortDirection = FilterSortDirection.Ascending;

            const filterConfigurationIdx = filtersConfiguration.map(configuration => configuration.filterName).indexOf(filter.filterName);
            if (filterConfigurationIdx !== -1) {

                const filterConfiguration = filtersConfiguration[filterConfigurationIdx];
                if (filterConfiguration.selectedTemplate === BuiltinFilterTemplates.Type) {
                    filter.values = filter.values.slice().sort((left, right) =>
                        this._typeRefinementMapping.compareTypeFilterValues(left, right, filterConfiguration.sortBy, filterConfiguration.sortDirection));
                    return filter;
                }
                if (filterConfiguration.sortBy === FilterSortType.ByCount) {
                    sortByField = 'count';
                }

                if (filterConfiguration.sortDirection === FilterSortDirection.Descending) {
                    sortDirection = FilterSortDirection.Descending;
                }
            }

            if (sortByField === 'name') {
                filter.values = sortDirection === FilterSortDirection.Ascending ? sortBy(filter.values, [item => this.getFilterValueSortName(item)]) : sortBy(filter.values, [item => this.getFilterValueSortName(item)]).reverse();
            }
            else {
                filter.values = sortDirection === FilterSortDirection.Ascending ? sortBy(filter.values, sortByField) : sortBy(filter.values, sortByField).reverse();
            }

            return filter;
        });

        dataResultsSourceData.availablefilters = sortedFilters;
        dataResultsSourceData.availableFieldsFromResults = uniq(allAvailableFieldsFromResults);

        return dataResultsSourceData;
    }
}
