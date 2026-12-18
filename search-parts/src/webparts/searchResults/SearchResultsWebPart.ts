import * as React from 'react';
import * as ReactDom from 'react-dom';
import { Version, Text, DisplayMode, ServiceScope, Log } from '@microsoft/sp-core-library';
import { IWebPartPropertiesMetadata } from '@microsoft/sp-webpart-base';
import * as webPartStrings from 'SearchResultsWebPartStrings';
import * as commonStrings from 'CommonStrings';
import { ISearchResultsContainerProps } from './components/ISearchResultsContainerProps';
import { IDataSource, IDataSourceDefinition, IComponentDefinition, ILayoutDefinition, ILayout, IDataFilter, LayoutType, FilterComparisonOperator, IDataFilterValue, IDataFilterResult, FilterConditionOperator, ExtensibilityConstants, ISortInfo, LayoutRenderType, IQueryModifierDefinition, IQueryModifier, BaseQueryModifier } from '@pnp/modern-search-extensibility';

import {
    IPropertyPaneConfiguration,
    IPropertyPaneChoiceGroupOption,
    IPropertyPaneGroup,
    IPropertyPaneField,
    PropertyPaneHorizontalRule,
    PropertyPaneToggle,
    PropertyPaneTextField,
    PropertyPaneSlider,
    IPropertyPanePage
} from "@microsoft/sp-property-pane";
import ISearchResultsWebPartProps, { QueryTextSource } from './ISearchResultsWebPartProps';
import { AvailableDataSources, BuiltinDataSourceProviderKeys, getDataSourceDefaultMaxBuckets } from '../../dataSources/AvailableDataSources';
import { ServiceKey } from "@microsoft/sp-core-library";
const SearchResultsContainer = React.lazy(() => import(
    /* webpackChunkName: 'pnp-modern-search-results-container' */
    './components/SearchResultsContainer'
));
import { AvailableLayouts, BuiltinLayoutsKeys } from '../../layouts/AvailableLayouts';
import { ITemplateService, FileFormat } from '../../services/templateService/ITemplateService';
import { TemplateService } from '../../services/templateService/TemplateService';
import { ServiceScopeHelper } from '../../helpers/ServiceScopeHelper';
import { cloneDeep, isEmpty, isEqual, uniq, uniqBy } from "@microsoft/sp-lodash-subset";
import { DynamicProperty } from '@microsoft/sp-component-base';
import { ITemplateSlot, IDataContext, ITokenService, SortFieldDirection, IExtensibilityLibrary } from '@pnp/modern-search-extensibility';
import { TokenService, BuiltinTokenNames } from '../../services/tokenService/TokenService';
import { TaxonomyService } from '../../services/taxonomyService/TaxonomyService';
import { SharePointSearchService } from '../../services/searchService/SharePointSearchService';
import IDynamicDataService from '../../services/dynamicDataService/IDynamicDataService';
import { IDataFilterSourceData } from '../../models/dynamicData/IDataFilterSourceData';
import { ComponentType, DynamicDataProperties } from '../../common/ComponentType';
import { DynamicDataService } from '../../services/dynamicDataService/DynamicDataService';
import { IDynamicDataCallables, IDynamicDataPropertyDefinition } from '@microsoft/sp-dynamic-data';
import { IDataResultSourceData, IResultPageInfo } from '../../models/dynamicData/IDataResultSourceData';
import { LayoutHelper } from '../../helpers/LayoutHelper';
import { ExtensibilityUsageHelper } from '../../helpers/ExtensibilityUsageHelper';
import { HandlebarsCustomizationTracker } from '../../helpers/HandlebarsCustomizationTracker';
import { IAsyncComboProps } from '../../controls/PropertyPaneAsyncCombo/components/IAsyncComboProps';
import type { AsyncCombo as AsyncComboType } from '../../controls/PropertyPaneAsyncCombo/components/AsyncCombo';
import { Constants } from '../../common/Constants';
import { GlobalSettings } from '@fluentui/react/lib/Utilities';
import PnPTelemetry from "@pnp/telemetry-js";
import { IPageEventInfo } from '../../components/PaginationComponent';
import { IExtensibilityConfiguration } from '../../models/common/IExtensibilityConfiguration';
import { IDataVerticalSourceData } from '../../models/dynamicData/IDataVerticalSourceData';
import { BaseWebPart } from '../../common/BaseWebPart';
import commonStyles from '../../styles/Common.module.scss';
import { UrlHelper } from '../../helpers/UrlHelper';
import { buildSortUrl, getSortQueryStringParameterName, isReservedSortQueryStringParameter, readSortFromUrl } from '../../helpers/SortQueryStringHelper';
import { ObjectHelper } from '../../helpers/ObjectHelper';
import { ItemSelectionMode } from '../../models/common/IItemSelectionProps';
import { DynamicPropertyHelper } from '../../helpers/DynamicPropertyHelper';
import { IQueryModifierConfiguration } from '../../queryModifier/IQueryModifierConfiguration';
import { loadMsGraphToolkit } from '../../helpers/GraphToolKitHelper';
import { SelectedItemsEditService } from '../../services/selectedItemsEditService/SelectedItemsEditService';
import type { DataSourcePropertyPaneBuilder as DataSourcePropertyPaneBuilderType } from './propertyPane/DataSourcePropertyPaneBuilder';
import type { AboutPropertyPaneBuilder as AboutPropertyPaneBuilderType } from './propertyPane/AboutPropertyPaneBuilder';
import type { ConnectionsPropertyPaneBuilder as ConnectionsPropertyPaneBuilderType } from './propertyPane/ConnectionsPropertyPaneBuilder';
import { TokenSetter } from './services/TokenSetter';
import type { StylingPageGroupsBuilder as StylingPageGroupsBuilderType } from './propertyPane/StylingPageGroupsBuilder';

// Import statements for templates
import defaultSimpleListTemplate from '../../layouts/resultTypes/default_simple_list.html';
import defaultCardsTemplate from '../../layouts/resultTypes/default_cards.html';
import defaultCustomTemplate from '../../layouts/resultTypes/default_custom.html';
import defaultPeopleTemplate from '../../layouts/resultTypes/default_people.html';
import { MessageBar, MessageBarType } from '@fluentui/react/lib/MessageBar';
import { Link } from '@fluentui/react/lib/Link';
import { IComboBoxOption } from '@fluentui/react/lib/ComboBox';
import { IToggleProps, Toggle } from '@fluentui/react/lib/Toggle';

const LogSource = "SearchResultsWebPart";

export default class SearchResultsWebPart extends BaseWebPart<ISearchResultsWebPartProps> implements IDynamicDataCallables {

    /**
     * The error message
     */
    private errorMessage: string = undefined;

    /**
     * Flag to track if extensions have been loaded
     */
    private extensionsLoaded: boolean = false;

    /**
     * Promise guard to prevent concurrent loadExtensions calls during render re-entry
     */
    private _extensionsLoadingPromise: Promise<void> = null;
    private readonly handlebarsCustomizationTracker = new HandlebarsCustomizationTracker();

    /**
     * Dynamic data related fields
     */
    private _filtersConnectionSourceData: DynamicProperty<IDataFilterSourceData>;
    private _verticalsConnectionSourceData: DynamicProperty<IDataVerticalSourceData>;

    private _currentDataResultsSourceData: IDataResultSourceData = {
        availableFieldsFromResults: [],
        availablefilters: [],
        selectedItems: [],
        isLoading: true
    };

    /**
     * Dynamically loaded components for property pane
     */
    private _placeholderComponent: any = null;
    private _propertyFieldCodeEditor: any = null;
    private _propertyFieldCodeEditorLanguages: any = null;
    private _propertyFieldCollectionData: any = null;
    private _propertyFieldToogleWithCallout: any = null;
    private _propertyPaneWebPartInformation: any = null;
    private _propertyFieldCalloutTriggers: any = null;
    private _propertyFieldNumber: any = null;
    private _customCollectionFieldType: any = null;
    private _textDialogComponent: any = null;
    private _propertyPanePropertyEditor = null;
    private _propertyPaneResourcesRequested = false;

    private _connectionsPropertyPaneBuilderClass: typeof ConnectionsPropertyPaneBuilderType = null;

    private _dataSourcePropertyPaneBuilderClass: typeof DataSourcePropertyPaneBuilderType = null;
    private _aboutPropertyPaneBuilderClass: typeof AboutPropertyPaneBuilderType = null;
    private _stylingPageGroupsBuilderClass: typeof StylingPageGroupsBuilderType = null;
    private _asyncComboComponent: typeof AsyncComboType = null;
    private _propertyFieldMessage: typeof import('@pnp/spfx-property-controls/lib/PropertyFieldMessage').PropertyFieldMessage = null;

    /**
     * The selected data source for the WebPart
     */
    private dataSource: IDataSource;

    /**
     * Properties to avoid to recreate instances every render
     */
    private lastDataSourceKey: string;
    private lastLayoutKey: string;
    private lastQueryModifierKeys: string[] = [];

    /**
     * The selected layout for the Web Part
     */
    private layout: ILayout;

    /**
     * The template content to display
     */
    private templateContentToDisplay: string;

    /**
     * Array of slot names currently used in the selected layout.
     */
    private layoutSlotNames: string[];

    /**
     * Array of slot names currently used in result types (if layout-type is 'Handlebars').
     */
    private resultTypesSlotNames: string[];

    /**
     * The template service instance
     */
    private templateService: ITemplateService = undefined;

    /**
     * The available data source definitions (not instanciated)
     */
    private availableDataSourceDefinitions: IDataSourceDefinition[] = AvailableDataSources.BuiltinDataSources;

    /**
     * The available layout definitions (not instanciated)
     */
    private availableLayoutDefinitions: ILayoutDefinition[] = AvailableLayouts.BuiltinLayouts.filter(layout => { return layout.type === LayoutType.Results; });

    /**
     * Available layouts to display in the property pane regarding the render ype
     */
    private availableLayoutsInPropertyPane: ILayoutDefinition[] = [];

    /**
     * The available web component definitions (not registered yet)
     */
    private availableWebComponentDefinitions: IComponentDefinition<any>[] = [];

    /**
     * The available custom QueryModifier definitions (not registered yet)
     */
    private availableCustomQueryModifierDefinitions: IQueryModifierDefinition[] = [];

    /**
     * The current page number
     */
    private currentPageNumber: number = 1;

    /**
    * The current selected custom query modifiers
    */
    private _selectedCustomQueryModifier: IQueryModifier[] = [];

    /**
     * The token service instance
     */
    private tokenService: ITokenService;

    /**
     * the dynamic data service instance
     */
    private dynamicDataService: IDynamicDataService;

    /**
     * The service scope for this specific Web Part instance
     */
    private webPartInstanceServiceScope: ServiceScope;

    private _lastSelectedFilters: IDataFilter[] = [];
    private _lastInputQueryText: string = undefined;
    private _lastSelectedVerticalKey: string = undefined;
    private _filtersToIgnoreAfterVerticalChange: IDataFilter[] = undefined;

    /**
     * The default template slots when the data source is instanciated for the first time
     */
    private _defaultTemplateSlots: ITemplateSlot[];

    /**
     * Sort related properties
     */
    private _currentSelectedSortFieldName: string = null;
    private _currentSelectedSortDirection: SortFieldDirection = SortFieldDirection.Ascending;

    private _pushStateCallback = null;

    /**
     * Event handler references for cleanup during SPA navigation
     */
    private _pagingEventHandler: (ev: CustomEvent) => void = null;
    private _sortingEventHandler: (ev: CustomEvent) => void = null;
    private _popStateHandler: () => void = null;

    /**
     * Tracks whether the initial `?page=N` query string parameter has already been
     * applied to `currentPageNumber`. Used by `getDataContext()` to honor deep-links
     * on the first render and switch to URL-write mode thereafter, without relying
     * on `_lastInputQueryText` (which can legitimately stay `undefined`).
     */
    private _hasInitializedPagingFromQueryString = false;

    /** The sort query string parameter last applied from the URL (undefined while the binding is off) */
    private _appliedSortQueryStringParameter: string = undefined;

    /**
     * The available connections as property pane group
     */
    private propertyPaneConnectionsGroup: IPropertyPaneGroup[] = [];

    /**
     * The current DataContext - is updated in render method
     */
    private _currentDataContext: IDataContext;
    private _queryTokenVersion: number = 0;

    /**
     * Tracks whether other Web Parts on the page could potentially consume data from this Search
     * Results Web Part. Default `false` (no incoming detected) so a brand-new, unconnected Web Part
     * surfaces the rollup-version suggestion on the very first render; the async re-evaluation only
     * needs to flip it to `true` when other consumer-capable Web Parts (Search Filters, other Search
     * Results) are present on the page.
     */
    private _hasPotentialIncomingConnections: boolean = false;

    /**
     * Tracks whether the Web Part has been disposed. Async callbacks (theme change, dynamic data
     * 'available sources changed', extension loading, etc.) may resolve after the instance is torn
     * down; rendering then crashes inside SPFx's async render watchdog (`Cannot read properties of
     * undefined (reading 'webPartTag')`). This flag lets render() bail out safely.
     */
    private _webPartDisposed: boolean = false;

    constructor() {
        super();

        this._bindHashChange = this._bindHashChange.bind(this);
        this._onDataRetrieved = this._onDataRetrieved.bind(this);
        this._onDataLoadingChanged = this._onDataLoadingChanged.bind(this);
        this._onItemSelected = this._onItemSelected.bind(this);
        this._updateTitleProperty = this._updateTitleProperty.bind(this);
    }

    public async render(): Promise<void> {
        try {

            // The Web Part may have been disposed while an async callback (theme change, dynamic data
            // source change, extension loading, ...) was in flight. Rendering a disposed instance
            // crashes SPFx's async render watchdog, so bail out early.
            if (this._webPartDisposed) {
                return;
            }

            // Check audience targeting - if user is not in audience, don't render
            const isInAudience = await this.isInAudience();

            // The Web Part may have been disposed while awaiting audience evaluation; bail out before
            // touching this.context (SPFx tears it down on dispose).
            if (this._webPartDisposed || !this.context) {
                return;
            }

            this._isHiddenByAudience = !isInAudience;
            if (!isInAudience) {
                // eslint-disable-next-line @rushstack/pair-react-dom-render-unmount -- cleanup on audience hide, paired with onDispose
                ReactDom.unmountComponentAtNode(this.domElement);
                this.domElement.innerHTML = '';
                return this.renderCompleted();
            }

            // Loaded here rather than in onInit(): single-part app pages switch to edit mode without initializing the Web Part again
            if (this.displayMode === DisplayMode.Edit && !this._placeholderComponent) {
                const { Placeholder } = await import(
                    /* webpackChunkName: 'pnp-modern-search-property-pane' */
                    '@pnp/spfx-controls-react/lib/Placeholder'
                );
                this._placeholderComponent = Placeholder;
            }

            // Ensure extensions are loaded before rendering.
            // Use a promise guard to prevent concurrent loadExtensions calls if render() is
            // re-entered while loading is still in progress (e.g. via dynamic data callbacks).
            if (!this.extensionsLoaded) {
                if (!this._extensionsLoadingPromise) {
                    this._extensionsLoadingPromise = this.loadExtensions(this.properties.extensibilityLibraryConfiguration);
                }
                try {
                    await this._extensionsLoadingPromise;
                } finally {
                    this._extensionsLoadingPromise = null;
                }
            }

            // Determine the template content to display
            // In the case of an external template is selected, the render is done asynchronously waiting for the content to be fetched
            await this.initTemplate();

            // Refresh the token values with the latest information from environment (i.e connections and settings)
            await this.setTokens();

            // Re-check disposal after the awaited init/token work before resolving context-dependent
            // data source and layout instances (LayoutHelper.getLayoutInstance uses this.context).
            if (this._webPartDisposed || !this.context) {
                return;
            }

            // We resolve data source and layout instances directly in the render method to avoid unexpected render triggers due to Web Part property bag manipulation 
            // SPFx has an inner routine in reactive mode to trigger a render every time a property bag value is updated conflicting with the way data source and layouts share properties (see _afterPropertyUpdated)

            try {

                // Reset the error message every time
                this.errorMessage = undefined;

                // Get and initialize the data source instance if different (i.e avoid to create a new instance every time)
                if (this.lastDataSourceKey !== this.properties.dataSourceKey) {
                    const dataSource = await this.getDataSourceInstance(this.properties.dataSourceKey);
                    await this.loadComponentPropertyPaneResources(dataSource);
                    this.dataSource = dataSource;
                    this.lastDataSourceKey = this.properties.dataSourceKey;
                }

                // Get and initialize layout instance if different (i.e avoid to create a new instance every time)
                if (this.lastLayoutKey !== this.properties.selectedLayoutKey) {
                    const layout = await LayoutHelper.getLayoutInstance(this.webPartInstanceServiceScope, this.context, this.properties, this.properties.selectedLayoutKey, this.availableLayoutDefinitions, this.displayMode);
                    await this.loadComponentPropertyPaneResources(layout);
                    this.layout = layout;
                    this.lastLayoutKey = this.properties.selectedLayoutKey;
                }


                const queryModifierKeys = this.properties.queryModifierConfiguration.filter(c => c.enabled).map(c => c.key);
                // Initialize custom query modifier instances if changed
                if (!isEqual(this.lastQueryModifierKeys, queryModifierKeys)) {
                    this._selectedCustomQueryModifier = await this.initializeQueryModifiers(this.properties.queryModifierConfiguration);
                    this.lastQueryModifierKeys = queryModifierKeys;

                }

            } catch (error) {
                // Catch instanciation or wrong definition errors for extensibility scenarios
                this.errorMessage = error.message ? error.message : error;
            }

            // Refresh the token values with the latest information from environment (i.e connections and settings)
            await this.setTokens();

            // Refresh the property pane to get layout and data source options
            if (this.context && this.context.propertyPane && this.context.propertyPane.isPropertyPaneOpen()) {
                this.context.propertyPane.refresh();
            }

            // Reset page number when switching between verticals (before getDataContext)
            if (this._verticalsConnectionSourceData && this.properties.selectedVerticalKeys.length > 0) {
                const verticalData = DynamicPropertyHelper.tryGetValueSafe(this._verticalsConnectionSourceData);
                const hasChangedVertical = verticalData?.selectedVertical?.key && this._lastSelectedVerticalKey && this._lastSelectedVerticalKey !== verticalData.selectedVertical.key;
                if (hasChangedVertical) {
                    this.currentPageNumber = 1;

                    if (verticalData.clearFiltersOnVerticalChange === true) {
                        const filtersSourceData = DynamicPropertyHelper.tryGetValueSafe(this._filtersConnectionSourceData);
                        this._filtersToIgnoreAfterVerticalChange = filtersSourceData?.selectedFilters;
                        this._lastSelectedFilters = [];

                        if (filtersSourceData?.instanceId) {
                            const filterQueryStringParameter = `f_${filtersSourceData.instanceId}`;
                            const url = new URL(globalThis.location.href);
                            url.searchParams.delete(filterQueryStringParameter);
                            globalThis.history.replaceState({ path: url.toString() }, '', url.toString());
                        }
                    }
                }

                if (verticalData && verticalData.selectedVertical?.key) {
                    this._lastSelectedVerticalKey = verticalData.selectedVertical.key;
                }
            }

            if (this.dataSource) {
                // Re-check disposal after the prior awaits before building the data context.
                if (this._webPartDisposed || !this.context) {
                    return;
                }
                this._currentDataContext = await this.getDataContext();
            }
            return this.renderCompleted();
        } catch (error) {
            this.errorMessage = error?.message ? error.message : error;
            Log.error(LogSource, error);
            return this.renderCompleted();
        }
    }

    public getPropertyDefinitions(): IDynamicDataPropertyDefinition[] {

        // Use the Web Part title as property title since we don't expose sub properties
        let propertyDefinitions: IDynamicDataPropertyDefinition[] = [];

        if (this.properties.itemSelectionProps.allowItemSelection) {
            propertyDefinitions.push({
                id: DynamicDataProperties.AvailableFieldValuesFromResults,
                title: webPartStrings.PropertyPane.ConnectionsPage.AvailableFieldValuesFromResults,
            });
        }

        propertyDefinitions.push(
            {
                id: ComponentType.SearchResults,
                title: this.properties.title ? `${this.properties.title} - ${this.tryGetInstanceId() || ''}` : `${webPartStrings.General.WebPartDefaultTitle} - ${this.tryGetInstanceId() || ''}`,
            }
        );

        return propertyDefinitions;
    }

    public getPropertyValue(propertyId: string) {

        switch (propertyId) {
            case ComponentType.SearchResults:

                // Pass the Handlebars context to consumers, so they can register custom helpers for their own services 
                this._currentDataResultsSourceData.handlebarsContext = this.templateService.Handlebars;
                this._currentDataResultsSourceData.defaultMaxBuckets = getDataSourceDefaultMaxBuckets(this.properties.dataSourceKey);
                this._currentDataResultsSourceData.dataSourceKey = this.properties.dataSourceKey;
                this._currentDataResultsSourceData.connectedFilterSourceReference = this.properties.filtersDataSourceReference;
                this._currentDataResultsSourceData.selectedProperties = this.getSelectedProperties();
                this._currentDataResultsSourceData.connectedSearchBoxSourceId = this.properties.queryText?.reference?.split(':')[0];
                this._currentDataResultsSourceData.extensibilityLibraryConfiguration = (this.properties.extensibilityLibraryConfiguration || [])
                    .filter(configuration => configuration.enabled)
                    .map(configuration => ({ ...configuration }));

                const connectedVerticalData = this._verticalsConnectionSourceData ? DynamicPropertyHelper.tryGetValueSafe(this._verticalsConnectionSourceData) : undefined;
                this._currentDataResultsSourceData.selectedVerticalKey = connectedVerticalData?.selectedVertical?.key;
                this._currentDataResultsSourceData.clearFiltersOnVerticalChange = connectedVerticalData?.clearFiltersOnVerticalChange;

                return this._currentDataResultsSourceData;

            case DynamicDataProperties.AvailableFieldValuesFromResults:

                // Dynamic data values should be flatten https://docs.microsoft.com/en-us/sharepoint/dev/spfx/dynamic-data
                let fields = {};
                this._currentDataResultsSourceData.availableFieldsFromResults.forEach((field: string) => {

                    // Aggregate all values for this specific field across all items
                    // Ex:
                    // "FileType":['docx','pdf']
                    fields[field] = [];
                    this._currentDataResultsSourceData.selectedItems.forEach(selectedItem => {
                        const fieldValue = ObjectHelper.byPath(selectedItem, field);

                        // Special case where there value is a taxonomy item. In this case, we only take the GP0 part as it won't work otherwise with SharePoint search refiners or KQL conditions
                        const taxonomyItemRegExp = /GP0\|#0?((\{){0,1}[0-9a-fA-F]{8}\-[0-9a-fA-F]{4}\-[0-9a-fA-F]{4}\-[0-9a-fA-F]{4}\-[0-9a-fA-F]{12}(\}){0,1})/gi;

                        if (taxonomyItemRegExp.test(fieldValue)) {
                            fieldValue.match(taxonomyItemRegExp).forEach(match => {
                                fields[field].push(match);
                            });
                        } else {

                            if (fieldValue !== undefined && fieldValue !== null) {
                                // Break down multiple values in a field value (like a multi choice or taxonomy column)
                                String(fieldValue).split(";").forEach(value => {
                                    fields[field].push(value);
                                });
                            } else {
                                fields[field].push(undefined);
                            }
                        }
                    });
                });

                return fields;
        }

        throw new Error('Bad property id');
    }

    protected renderCompleted(): void {

        // If hidden by audience targeting, skip rendering and just mark as completed
        if (this._isHiddenByAudience) {
            super.renderCompleted();
            return;
        }

        let renderRootElement: JSX.Element = null;
        let renderDataContainer: JSX.Element = null;
        const instanceId = this.tryGetInstanceId();

        // Check if instanceId is defined - it might not be initialized yet during early render cycles
        if (!instanceId) {
            Log.verbose(`[SearchResultsWebPart.renderCompleted]`, `instanceId is not yet initialized, skipping render`, this.context?.serviceScope);
            super.renderCompleted();
            return;
        }

        if (this.dataSource && instanceId) {

            // The main content WP logic
            renderDataContainer = React.createElement(SearchResultsContainer, {
                dataSource: this.dataSource,
                dataSourceKey: this.properties.dataSourceKey,
                templateContent: this.templateContentToDisplay,
                instanceId: instanceId,
                properties: JSON.parse(JSON.stringify(this.properties)), // Create a copy to avoid unexpected reference value updates from data sources 
                onDataRetrieved: this._onDataRetrieved,
                onDataLoadingChanged: this._onDataLoadingChanged,
                onItemSelected: this._onItemSelected,
                onNoResultsFound: this._onNoResultsFound.bind(this),
                pageContext: this.context.pageContext,
                teamsContext: this.context.sdks.microsoftTeams ? this.context.sdks.microsoftTeams.context : null,
                renderType: this.properties.layoutRenderType,
                dataContext: this._currentDataContext,
                getQueryTokenVersion: () => this._queryTokenVersion,
                lastSubmittedQueryId: GlobalSettings.getValue<number>(Constants.SEARCH_BOX_SUBMISSION_ID_KEY, 0),
                themeVariant: this._themeVariant,
                serviceScope: this.webPartInstanceServiceScope,
                webPartTitleProps: {
                    displayMode: this.displayMode,
                    title: this.properties.title,
                    updateProperty: this._updateTitleProperty,
                    themeVariant: this._themeVariant,
                    className: commonStyles.wpTitle
                },
                titleAction: this.getTitleMoreLink(),
                resultsBackgroundColor: this.properties.resultsBackgroundColor,
                resultsBorderColor: this.properties.resultsBorderColor,
                resultsBorderThickness: this.properties.resultsBorderThickness,
                titleFont: this.properties.titleFont,
                titleFontSize: this.properties.titleFontSize,
                titleFontColor: this.properties.titleFontColor
            } as ISearchResultsContainerProps);

            renderRootElement = React.createElement(React.Suspense, { fallback: null }, renderDataContainer);

        } else {

            if (this.displayMode === DisplayMode.Edit) {
                const placeholder: React.ReactElement<any> = React.createElement(
                    this._placeholderComponent,
                    {
                        iconName: 'Database',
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
        if (this._verticalsConnectionSourceData && this.properties.selectedVerticalKeys.length > 0) {
            const verticalData = DynamicPropertyHelper.tryGetValueSafe(this._verticalsConnectionSourceData);

            // Remove the blank space introduced by the control zone when the Web Part displays nothing
            // WARNING: in theory, we are not supposed to touch DOM outside of the Web Part root element, This will break if the page attribute change
            const parentControlZone = this.getParentControlZone();

            // If the current selected vertical is not the one configured for this Web Part, we show nothing
            if (verticalData && this.properties.selectedVerticalKeys.indexOf(verticalData.selectedVertical?.key) === -1) {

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

                    // Reset data source information
                    this._currentDataResultsSourceData = {
                        availableFieldsFromResults: [],
                        availablefilters: [],
                        isLoading: false,
                        selectedItems: []
                    };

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

        // Suggestion: when in edit mode and this Web Part is not (and is unlikely to be) connected to
        // any other Web Part, surface a warning recommending the lazy-loadable "Search Rollup" variant.
        // Outgoing connections are checked synchronously here; incoming connections are checked
        // asynchronously in `_evaluateRollupSuggestion()` and reflected via `_hasPotentialIncomingConnections`.
        const shouldShowRollupSuggestion = this.displayMode === DisplayMode.Edit
            && this.properties.allowWebPartConnections === true
            && !this._hasOutgoingConnections()
            && !this._hasPotentialIncomingConnections;

        if (shouldShowRollupSuggestion && renderRootElement) {
            const docsHref = 'https://microsoft-search.github.io/pnp-modern-search/usage/search-results/';
            renderRootElement = React.createElement('div', {},
                React.createElement(
                    MessageBar, {
                    messageBarType: MessageBarType.warning,
                },
                    webPartStrings.General.RollupSuggestionMessage,
                    ' ',
                    React.createElement(Link, {
                        target: '_blank',
                        href: docsHref
                    }, webPartStrings.General.RollupSuggestionLinkText)
                ),
                renderRootElement
            );
        }

        // Error message
        if (this.errorMessage) {
            renderRootElement = React.createElement(MessageBar, {
                messageBarType: MessageBarType.error,
            }, this.errorMessage, React.createElement(Link, {
                target: '_blank',
                href: this.properties.documentationLink
            }, commonStrings.General.Resources.PleaseReferToDocumentationMessage));
        }

        // eslint-disable-next-line @rushstack/pair-react-dom-render-unmount -- render is paired with unmount in onDispose
        ReactDom.render(renderRootElement, this.domElement);

        // Re-bind web component events after render to handle SPA navigation scenarios
        // where the DOM element is replaced without triggering onInit
        this.bindPagingEvents();
        this.bindSortingEvents();

        // This call set this.renderedOnce to 'true' so we need to execute it at the very end
        super.renderCompleted();
    }

    protected async onInit(): Promise<void> {
        try {
            // Disable PnP Telemetry
            const telemetry = PnPTelemetry.getInstance();
            telemetry.optOut();
        } catch (error) {
            Log.warn(LogSource, `Opt out for PnP Telemetry failed. Details: ${error}`, this.context.serviceScope);
        }

        // Initializes Web Part properties
        this.initializeProperties();

        // Initializes shared services
        await this.initializeBaseWebPart();

        // Initializes the Web Part instance services
        this.initializeWebPartServices();

        // Bind web component events
        this.bindPagingEvents();

        // Bind worting events
        this.bindSortingEvents();

        this._bindHashChange();
        this._handleQueryStringChange();
        this._handlePopState();

        // Load extensions from extensibility libraries.
        // loadExtensions() also registers web components in the global page context,
        // so we don't need a separate registerWebComponents call here.
        await this.loadExtensions(this.properties.extensibilityLibraryConfiguration);

        // Filter the layouts to be displayed in the property pane according to current render type
        this.availableLayoutsInPropertyPane = this.availableLayoutDefinitions.filter(layout => layout.renderType === this.properties.layoutRenderType);

        if (this.properties.layoutProperties?.showPersonaCard) {
            this.properties.useMicrosoftGraphToolkit = true;
        }

        // Initializes MS Graph Toolkit
        if (this.properties.useMicrosoftGraphToolkit) {
            await loadMsGraphToolkit(this.context);
        }

        // Initializes this component as a discoverable dynamic data source
        if (this.properties.allowWebPartConnections) {
            this.context.dynamicDataSourceManager.initializeSource(this);
        }

        // Initializes dynamic data connections. This could trigger a render if a connection is made with an other component resulting to a render race condition.
        await this.ensureDynamicDataSourcesConnection();

        // Re-evaluate the rollup-version suggestion whenever the set of available dynamic data
        // sources on the page changes (i.e. another Web Part is added or removed). This keeps the
        // inline warning in sync without requiring a property pane change or page refresh.
        if (this.displayMode === DisplayMode.Edit && this.context.dynamicDataProvider) {
            this.context.dynamicDataProvider.registerAvailableSourcesChanged(() => {
                this._evaluateRollupSuggestion().catch(error => {
                    Log.warn(LogSource, `Failed to evaluate rollup suggestion: ${error}`, this.webPartInstanceServiceScope);
                });
            });

            // Initial evaluation. Fire-and-forget: it triggers an additional render only if the
            // computed state actually changes (so an unconnected new Web Part avoids a redundant render).
            this._evaluateRollupSuggestion().catch(error => {
                Log.warn(LogSource, `Failed to evaluate rollup suggestion: ${error}`, this.webPartInstanceServiceScope);
            });
        }

        return super.onInit();
    }

    protected onDispose(): void {
        this._webPartDisposed = true;
        if (this._pushStateCallback) {
            window.history.pushState = this._pushStateCallback;
        }
        if (this._popStateHandler) {
            globalThis.removeEventListener('popstate', this._popStateHandler);
            this._popStateHandler = null;
        }
        // eslint-disable-next-line @rushstack/pair-react-dom-render-unmount -- paired with render in renderCompleted
        ReactDom.unmountComponentAtNode(this.domElement);
    }

    protected get propertiesMetadata(): IWebPartPropertiesMetadata {
        return {
            'filtersData': {
                dynamicPropertyType: 'object'
            },
            'queryText': {
                dynamicPropertyType: 'string'
            }
        };
    }

    protected get dataVersion(): Version {
        return Version.parse('1.0');
    }

    protected getPropertyPaneConfiguration(): IPropertyPaneConfiguration {

        let propertyPanePages: IPropertyPanePage[] = [];
        let layoutSlotsGroup: IPropertyPaneGroup[] = [];
        let commonDataSourceProperties: IPropertyPaneGroup[] = [];

        // Retrieve the property settings for the data source provider
        let dataSourceProperties: IPropertyPaneGroup[] = [];

        // Initialize property pane builders
        const dataSourceBuilder = new this._dataSourcePropertyPaneBuilderClass(
            this.properties,
            this.dataSource,
            this.availableDataSourceDefinitions,
            this.getTemplateSlotOptions.bind(this),
            this.getPagingGroupFields.bind(this),
            this.getDataSourceOptions.bind(this),
            webPartStrings
        );

        const aboutBuilder = new this._aboutPropertyPaneBuilderClass(
            this.getPropertyPaneWebPartInfoGroups.bind(this),
            this.getExtensibilityFields.bind(this),
            this.getAudienceTargetingPropertyPaneGroup.bind(this),
            this._propertyPanePropertyEditor,
            this,
            commonStrings,
            this.onPropertiesImported.bind(this)
        );

        // Build data source page
        propertyPanePages.push({
            groups: dataSourceBuilder.buildDataSourcePage(),
            displayGroupsAsAccordion: true
        });

        // A data source is selected
        if (this.dataSource && !this.errorMessage) {

            dataSourceProperties = this.dataSource.getPropertyPaneGroupsConfiguration();

            // Add template slots if any
            if (this.dataSource.getTemplateSlots().length > 0) {
                layoutSlotsGroup = [{
                    groupName: webPartStrings.PropertyPane.DataSourcePage.TemplateSlots.GroupName,
                    groupFields: this.getTemplateSlotOptions()
                }];
            }

            // Add additional data source groups to the first page
            propertyPanePages[0].groups = propertyPanePages[0].groups.concat(
                dataSourceBuilder.buildAdditionalDataSourceGroups(
                    layoutSlotsGroup,
                    dataSourceProperties,
                    commonDataSourceProperties
                )
            );

            // Add styling and connections pages
            let queryTransformationGroups: IPropertyPaneGroup[] = [];
            if (this._selectedCustomQueryModifier.length > 0) {
                this._selectedCustomQueryModifier.forEach(modifier => {
                    queryTransformationGroups.push(...modifier.getPropertyPaneGroupsConfiguration());
                });
            }

            propertyPanePages.push(
                {
                    displayGroupsAsAccordion: true,
                    groups: this.getStylingPageGroups()
                },
                {
                    groups: [
                        ...this.propertyPaneConnectionsGroup,
                        ...queryTransformationGroups
                    ],
                    displayGroupsAsAccordion: true
                }
            );
        }

        // Add about page
        propertyPanePages.push({
            displayGroupsAsAccordion: true,
            groups: aboutBuilder.buildAboutPage()
        });

        return {
            pages: propertyPanePages
        };
    }

    private async onPropertiesImported(): Promise<void> {
        try {
            if (this._extensionsLoadingPromise) {
                await this._extensionsLoadingPromise;
            }
            this.extensionsLoaded = false;
            this._extensionsLoadingPromise = this.loadExtensions(uniqBy(this.properties.extensibilityLibraryConfiguration, 'id'), true);
            try {
                await this._extensionsLoadingPromise;
            } finally {
                this._extensionsLoadingPromise = null;
            }

            const dataSource = await this.getDataSourceInstance(this.properties.dataSourceKey);
            await this.loadComponentPropertyPaneResources(dataSource);
            this.dataSource = dataSource;
            this.lastDataSourceKey = this.properties.dataSourceKey;

            const isBuiltinLayout = AvailableLayouts.BuiltinLayouts.some(layout => layout.key === this.properties.selectedLayoutKey);
            if (!isBuiltinLayout) {
                this.lastLayoutKey = undefined;
            } else if (this.layout && this.lastLayoutKey === this.properties.selectedLayoutKey) {
                this.layout.properties = this.properties.layoutProperties;
            }

            const queryModifierConfiguration = this.properties.queryModifierConfiguration;
            this._selectedCustomQueryModifier = await this.initializeQueryModifiers(queryModifierConfiguration);
            this.lastQueryModifierKeys = queryModifierConfiguration.filter(c => c.enabled).map(c => c.key);
        } catch (error) {
            this.errorMessage = error?.message ? error.message : error;
            Log.error(LogSource, error);
            this.renderCompleted();
            throw error;
        }
    }

    protected async onPropertyPaneFieldChanged(propertyPath: string, oldValue: any, newValue: any): Promise<void> {

        // Bind connected data sources
        if (propertyPath.localeCompare('filtersDataSourceReference') === 0 && this.properties.filtersDataSourceReference ||
            propertyPath.localeCompare('verticalsDataSourceReference') === 0 && this.properties.verticalsDataSourceReference
        ) {
            await this.ensureDynamicDataSourcesConnection();
            this.context.propertyPane.refresh();
        }

        if (propertyPath.localeCompare('useFilters') === 0) {
            if (!this.properties.useFilters) {
                this.properties.filtersDataSourceReference = undefined;
                this._filtersConnectionSourceData = undefined;
                if (this.properties.allowWebPartConnections) {
                    this.context.dynamicDataSourceManager.notifyPropertyChanged(ComponentType.SearchResults);
                }
            }
        }

        if (propertyPath.localeCompare('useVerticals') === 0) {
            if (!this.properties.useVerticals) {
                this.properties.verticalsDataSourceReference = undefined;
                this.properties.selectedVerticalKeys = [];
                this._verticalsConnectionSourceData = undefined;
            }
        }

        if (propertyPath.localeCompare('useDynamicFiltering') === 0 && !this.properties.useDynamicFiltering) {
            this.properties.selectedItemFieldValue.setValue('');
            this.properties.selectedItemFieldValue.unregister(this.render);
        }

        // Detect if the layout has been changed to custom
        if (propertyPath.localeCompare('inlineTemplateContent') === 0) {

            // Automatically switch the option to 'Custom' if a default template has been edited
            // (meaning the user started from a default template)
            if (this.properties.inlineTemplateContent && (this.properties.selectedLayoutKey !== BuiltinLayoutsKeys.ResultsCustomHandlebars || BuiltinLayoutsKeys.ResultsCustomAdaptiveCards)) {
                this.properties.selectedLayoutKey = this.properties.layoutRenderType === LayoutRenderType.Handlebars ? BuiltinLayoutsKeys.ResultsCustomHandlebars : BuiltinLayoutsKeys.ResultsCustomAdaptiveCards;

                // Reset also the template URL
                this.properties.externalTemplateUrl = '';

                // Reset the layout options (otherwise we stay with the previous layout options)
                this.context.propertyPane.refresh();
            }
        }

        // Notify data source a property has been updated (only if the data source is already selected)
        if ((propertyPath.localeCompare('dataSourceKey') !== 0) && this.dataSource) {
            this.dataSource.onPropertyUpdate(propertyPath, oldValue, newValue);
        }

        // Reset the data source properties
        if (propertyPath.localeCompare('dataSourceKey') === 0 && !isEqual(oldValue, newValue)) {

            // Reset dynamic data source data
            this._currentDataResultsSourceData.availablefilters = [];
            this._currentDataResultsSourceData.availableFieldsFromResults = [];
            this._currentDataResultsSourceData.totalCount = undefined;
            this._currentDataResultsSourceData.resultPage = undefined;

            // Notify dynamic data consumers data have changed
            if (this.properties.allowWebPartConnections) {
                this.context.dynamicDataSourceManager.notifyPropertyChanged(ComponentType.SearchResults);
            }

            this.properties.dataSourceProperties = {};
            this.properties.templateSlots = null;

            // Reset paging information
            this.currentPageNumber = 1;
        }

        // Reset layout properties
        if (propertyPath.localeCompare('selectedLayoutKey') === 0 && !isEqual(oldValue, newValue)) {

            if (this.properties.selectedLayoutKey !== BuiltinLayoutsKeys.ResultsDebug.toString()) {
                this.properties.layoutProperties = {};
            }

            // Update the layout definition
            const layouts = this.availableLayoutDefinitions.filter((layout) => {

                if (newValue === BuiltinLayoutsKeys.ResultsCustomAdaptiveCards || newValue === BuiltinLayoutsKeys.ResultsCustomHandlebars) {
                    // Return the custom template according to the last template type in case we have an inline template already saved
                    return layout.key === newValue && layout.renderType === this.properties.layoutRenderType;
                } else {
                    return layout.key === newValue;
                }
            });

            if (layouts.length > 0) {

                if (newValue === BuiltinLayoutsKeys.ResultsCustomHandlebars || BuiltinLayoutsKeys.ResultsCustomAdaptiveCards) {

                    // We reset the custom template to avoid mismatch between template type and content as we don't link the two
                    this.properties.inlineTemplateContent = null;
                    this.properties.externalTemplateUrl = '';
                } else {
                    // This option should follow the type of the template selected. The is way, if the current template is update, the custom layout will have the correct type to render.
                    this.properties.layoutRenderType = layouts[0].renderType;
                }
            }
        }

        // Reset layout properties
        if (propertyPath.localeCompare('selectedLayoutKey') === 0 && !isEqual(oldValue, newValue) && this.properties.selectedLayoutKey !== BuiltinLayoutsKeys.ResultsDebug.toString()) {
            this.properties.layoutProperties = {};
        }

        // Notify layout a property has been updated (only if the layout is already selected)
        if ((propertyPath.localeCompare('selectedLayoutKey') !== 0) && this.layout) {
            this.layout.onPropertyUpdate(propertyPath, oldValue, newValue);
        }

        // Remove the connection when static query text or unused
        if ((propertyPath.localeCompare('queryTextSource') === 0 && this.properties.queryTextSource === QueryTextSource.StaticValue) ||
            (propertyPath.localeCompare('queryTextSource') === 0 && oldValue === QueryTextSource.StaticValue && newValue === QueryTextSource.DynamicValue) ||
            (propertyPath.localeCompare('useInputQueryText') === 0 && !this.properties.useInputQueryText)) {

            const queryText = DynamicPropertyHelper.tryGetSourceSafe(this.properties.queryText);
            if (queryText && queryText.unregister) {
                queryText.unregister(this.render);
                queryText.queryText.setValue('');
            }
        }

        // Update template slots when default slots from data source change (ex: OData client type)
        if (propertyPath.indexOf('dataSourceProperties') !== -1 && this.dataSource && this._defaultTemplateSlots && !isEqual(this._defaultTemplateSlots, this.dataSource.getTemplateSlots())) {
            this.properties.templateSlots = this.dataSource.getTemplateSlots();
            this._defaultTemplateSlots = this.dataSource.getTemplateSlots();
        }

        if (propertyPath.localeCompare('extensibilityLibraryConfiguration') === 0) {

            // Remove duplicates if any
            const cleanConfiguration = uniqBy(this.properties.extensibilityLibraryConfiguration, 'id');

            // Reset existing definitions to default
            this.availableDataSourceDefinitions = AvailableDataSources.BuiltinDataSources;
            this.availableLayoutDefinitions = AvailableLayouts.BuiltinLayouts.filter(layout => { return layout.type === LayoutType.Results; });
            this.availableWebComponentDefinitions = [];
            this.availableCustomQueryModifierDefinitions = [];
            this._selectedCustomQueryModifier = [];
            this.properties.queryModifierProperties = {};
            this.properties.queryModifierConfiguration = [];
            this.extensionsLoaded = false;

            await this.loadExtensions(cleanConfiguration, true);

            if (this.properties.allowWebPartConnections && this.context?.dynamicDataSourceManager && !this.context.dynamicDataSourceManager.isDisposed) {
                this.context.dynamicDataSourceManager.notifyPropertyChanged(ComponentType.SearchResults);
            }
        }

        if (this.properties.queryTextSource === QueryTextSource.StaticValue || !this.properties.useDefaultQueryText || !this.properties.useInputQueryText) {
            // Reset the default query text
            this.properties.defaultQueryText = undefined;
        }

        if (propertyPath.localeCompare("useMicrosoftGraphToolkit") === 0 && this.properties.useMicrosoftGraphToolkit) {

            // We load this dynamically to avoid tokens renewal failure at page load and decrease the bundle size. Most of the time, MGT won't be used in templates.
            await loadMsGraphToolkit(this.context);
        }

        if (propertyPath.localeCompare('selectedItemFieldValue') === 0) {

            const reference = this.properties.selectedItemFieldValue.reference;

            // Reset the default SPFx property pane field automatically as this configuration is not allowed for this scenario
            if (reference && reference.indexOf(ComponentType.SearchResults) !== -1) {
                this.properties.selectedItemFieldValue.setValue('');
                this.properties.selectedItemFieldValue.unregister(this.render);
            } else {
                if (!oldValue.reference) {
                    this.properties.selectedItemFieldValue.register(this.render);
                }
            }
        }

        if (propertyPath.localeCompare('itemSelectionProps.destinationFieldName') === 0 && !isEqual(oldValue, newValue)) {

            const filterToken = this.tokenService.getTokenValue(BuiltinTokenNames.filters);

            if (filterToken) {
                // Reset previous token value 
                delete filterToken[oldValue];
            }
        }

        if (propertyPath.localeCompare('enableCustomQueryTransformation') === 0 && !newValue) {

            // Disable all providers
            this.properties.queryModifierConfiguration.forEach(modifier => {
                modifier.enabled = false;
            });

            this.properties.queryModifierProperties = {};
        }


        // Refresh list of available connections
        this.propertyPaneConnectionsGroup = await this.getConnectionOptionsGroup();
        this.context.propertyPane.refresh();

        // Reset the page number to 1 every time the Web Part properties change
        this.currentPageNumber = 1;
    }

    protected onAfterPropertyPaneChangesApplied(): void {
        this.ensureDynamicDataSourcesConnection().then(() => this.getConnectionOptionsGroup()).then(connectionOptionsGroup => {
            this.propertyPaneConnectionsGroup = connectionOptionsGroup;
            this.context.propertyPane.refresh();
            this.render();
        }).catch(() => { /* no-op */ });
    }

    public onCustomPropertyUpdate(propertyPath: string, newValue: any, changeCallback?: (targetProperty?: string, newValue?: any) => void): void {

        if (propertyPath.localeCompare('selectedVerticalKeys') === 0) {
            changeCallback(propertyPath, (cloneDeep(newValue) as IComboBoxOption[]).map(v => { return v.key as string; }));
            this.context.propertyPane.refresh();
        }

        if (propertyPath.localeCompare('itemSelectionProps.destinationFieldName') === 0) {
            changeCallback(propertyPath, cloneDeep((newValue as IComboBoxOption).key));
            this.context.propertyPane.refresh();
        }

        if (propertyPath.localeCompare("layoutRenderType") === 0) {

            const filteredLayouts = this.availableLayoutDefinitions.filter(layoutDefinition => layoutDefinition.renderType === LayoutRenderType[newValue as string]);
            this.availableLayoutsInPropertyPane = filteredLayouts;

            // Reset the inline template if the templating mode is updated since they are not compatible between HTML and JSON
            this.properties.inlineTemplateContent = null;
            this.properties.selectedLayoutKey = filteredLayouts[0].key;

            this.properties.layoutRenderType = LayoutRenderType[newValue as string];
            this.render();
            this.context.propertyPane.refresh();
        }
    }

    protected get isRenderAsync(): boolean {
        return true;
    }

    protected async onPropertyPaneConfigurationStart() {
        await this.loadPropertyPaneResources();
    }

    /**
     * Determines the input query text value based on Dynamic Data
     */
    private async _getInputQueryTextValue(): Promise<string> {

        let inputQueryText: string = undefined; // {inputQueryText} token should always resolve as '' by default

        // tryGetValue() will resolve to '' if no Web Part is connected or if the connection is removed
        // The value can be also 'undefined' if the data source is not already loaded on the page.
        let inputQueryFromDataSource = "";
        // Search Box sources publish query text, not URL-encoded values.
        const isSearchBoxQuery = this.properties.queryText?.reference?.split(':')[1] === ComponentType.SearchBox;
        if (this.properties.queryText && this.properties.useInputQueryText) {
            try {
                inputQueryFromDataSource = DynamicPropertyHelper.tryGetValueSafe(this.properties.queryText);
                if (!isSearchBoxQuery && inputQueryFromDataSource !== undefined && typeof (inputQueryFromDataSource) === 'string') {
                    inputQueryFromDataSource = decodeURIComponent(inputQueryFromDataSource);
                }

                // eslint-disable-next-line @typescript-eslint/no-unused-vars
            } catch (error) {
                // Likely issue when q=%25 in spfx
            }
        }

        if (!inputQueryFromDataSource) { // '' or 'undefined'

            if (this.properties.useDefaultQueryText) {
                inputQueryText = this.properties.defaultQueryText;
            } else if (inputQueryFromDataSource !== undefined) {
                inputQueryText = inputQueryFromDataSource;
            }

        } else if (typeof (inputQueryFromDataSource) === 'string') {
            inputQueryText = isSearchBoxQuery ? inputQueryFromDataSource : decodeURIComponent(inputQueryFromDataSource);
        }

        //Check if any custom query modifier is active and modify the inputQueryText
        if (this._selectedCustomQueryModifier && this._selectedCustomQueryModifier.length > 0) {
            inputQueryText = await this.getModifiedInputQueryText(inputQueryText);
        }

        return inputQueryText;
    }

    /**
     * Loads extensions from registered extensibility libraries
     */
    private async loadExtensions(librariesConfiguration: IExtensibilityConfiguration[], forceLoad: boolean = false) {

        const { AvailableComponents } = await import(
            /* webpackChunkName: 'pnp-modern-search-web-components' */
            '../../components/AvailableComponents'
        );
        this.availableWebComponentDefinitions = AvailableComponents.BuiltinComponents;

        const extResolveStart = performance.now();

        // Only attempt to load extensibility libraries when the Web Part actually uses something
        // provided by one (custom data source, layout, query modifier, web component, Handlebars
        // customization or Adaptive Card action handler). This early-exit avoids the slow
        // retry/backoff load of a registered-but-undeployed library — the root cause of slow
        // rendering for installs that left the default library enabled but never used it.
        // The property-pane configuration path passes forceLoad=true so that enabling a library
        // makes its extensions selectable even before anything custom has been applied.
        let librariesToLoad = librariesConfiguration;
        const enabledCount = librariesConfiguration.filter(c => c.enabled).length;
        if (!forceLoad && enabledCount > 0) {
            try {
                const usage = await ExtensibilityUsageHelper.getResultsUsage({
                    dataSourceKey: this.properties.dataSourceKey,
                    selectedLayoutKey: this.properties.selectedLayoutKey,
                    layoutRenderType: this.properties.layoutRenderType,
                    queryModifierConfiguration: this.properties.queryModifierConfiguration,
                    inlineTemplateContent: this.properties.inlineTemplateContent,
                    externalTemplateUrl: this.properties.externalTemplateUrl,
                    layoutProperties: this.properties.layoutProperties,
                    resultTypes: this.properties.resultTypes,
                    templateService: this.templateService,
                    inspectExternalTemplates: this.displayMode !== DisplayMode.Edit,
                    builtinDataSourceKeys: AvailableDataSources.BuiltinDataSources.map(d => d.key),
                    builtinLayoutKeys: AvailableLayouts.BuiltinLayouts.map(l => l.key),
                    builtinComponentNames: this.availableWebComponentDefinitions.map(c => c.componentName)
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

        // Load extensibility library if present
        const extensibilityLibraries = await this.extensibilityService.loadExtensibilityLibraries(librariesToLoad);
        ExtensibilityUsageHelper.debugLog(`[${LogSource}] extensibility resolution took ${(performance.now() - extResolveStart).toFixed(0)}ms (requested ${librariesToLoad.length}, loaded ${extensibilityLibraries.length}).`);
        const customQueryModifierConfiguration: IQueryModifierConfiguration[] = [];

        this.handlebarsCustomizationTracker.reset(this.templateService.Handlebars);
        this.templateService.AdaptiveCardsExtensibilityLibraries = [];
        this.availableDataSourceDefinitions = AvailableDataSources.BuiltinDataSources;
        this.availableLayoutDefinitions = AvailableLayouts.BuiltinLayouts.filter(layout => layout.type === LayoutType.Results);
        this.availableCustomQueryModifierDefinitions = [];

        // Load extensibility additions
        if (extensibilityLibraries.length > 0) {

            // Load customizations from extensibility libraries
            extensibilityLibraries.forEach((extensibilityLibrary: IExtensibilityLibrary) => {

                // Add custom layouts if any
                if (extensibilityLibrary.getCustomLayouts)
                    this.availableLayoutDefinitions = this.availableLayoutDefinitions.concat(extensibilityLibrary.getCustomLayouts());

                // Add custom web components if any
                if (extensibilityLibrary.getCustomWebComponents)
                    this.availableWebComponentDefinitions = this.availableWebComponentDefinitions.concat(extensibilityLibrary.getCustomWebComponents());

                // Registers Handlebars customizations in the local namespace
                if (extensibilityLibrary.registerHandlebarsCustomizations)
                    this.handlebarsCustomizationTracker.register(this.templateService.Handlebars,
                        () => extensibilityLibrary.registerHandlebarsCustomizations(this.templateService.Handlebars));

                // Registers event handler for custom action in Adaptive Cards
                if (extensibilityLibrary.invokeCardAction)
                    this.templateService.AdaptiveCardsExtensibilityLibraries = this.templateService.AdaptiveCardsExtensibilityLibraries.concat(extensibilityLibrary);

                // Add custom data sources if any
                if (extensibilityLibrary.getCustomDataSources)
                    this.availableDataSourceDefinitions = this.availableDataSourceDefinitions.concat(extensibilityLibrary.getCustomDataSources());

                // Add custom query modifiers if any
                if (extensibilityLibrary.getCustomQueryModifiers)
                    this.availableCustomQueryModifierDefinitions = this.availableCustomQueryModifierDefinitions.concat(extensibilityLibrary.getCustomQueryModifiers());
            });
        }

        this.availableCustomQueryModifierDefinitions.forEach(provider => {

            if (!this.properties.queryModifierConfiguration.some(p => p.key === provider.key)) {

                customQueryModifierConfiguration.push({
                    key: provider.key,
                    description: provider.description,
                    enabled: false,
                    name: provider.name,
                    endWhenSuccessfull: false
                });
            }
        });

        // Add custom providers to the available providers
        this.properties.queryModifierConfiguration = this.properties.queryModifierConfiguration.concat(customQueryModifierConfiguration);
        this.availableLayoutsInPropertyPane = this.availableLayoutDefinitions.filter(layout => layout.renderType === this.properties.layoutRenderType);

        // Register web components in the global page context. This must happen every time
        // extensions are loaded (not just once in onInit) so that newly-enabled extension
        // components are upgraded in the DOM. Safe to call repeatedly — the underlying
        // customElements.define() is guarded so already-registered components are skipped.
        // Use the guarded instanceId getter: during transient lifecycle phases (e.g. a property
        // pane change that triggers a reload) the underlying SPFx getter can throw, which would
        // otherwise reject this async method with "Cannot read properties of undefined (reading
        // 'instanceId')". When it's unavailable we skip registration — the components are already
        // defined globally from the initial render, so this call is redundant in that phase.
        const instanceId = this.tryGetInstanceId();
        if (instanceId) {
            await this.templateService.registerWebComponents(this.availableWebComponentDefinitions, instanceId);
        } else {
            Log.verbose(LogSource, `Skipping web component registration because the instanceId is unavailable during the current lifecycle phase.`, this.context?.serviceScope);
        }

        this.extensionsLoaded = true;
    }

    public async loadPropertyPaneResources(): Promise<void> {

        this._propertyPaneResourcesRequested = true;
        await this.loadCommonPropertyPaneResources();
        await this.loadComponentPropertyPaneResources(this.dataSource);
        await this.loadComponentPropertyPaneResources(this.layout);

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

        // Code editor component for property pane controls
        this._textDialogComponent = await import(
            /* webpackChunkName: 'pnp-modern-search-property-pane' */
            '../../controls/TextDialog'
        );

        const { PropertyFieldToggleWithCallout } = await import(
            /* webpackChunkName: 'pnp-modern-search-property-pane' */
            '@pnp/spfx-property-controls/lib/PropertyFieldToggleWithCallout'
        );

        const { PropertyPaneWebPartInformation } = await import(
            /* webpackChunkName: 'pnp-modern-search-property-pane' */
            '@pnp/spfx-property-controls/lib/PropertyPaneWebPartInformation'
        );

        this._propertyPaneWebPartInformation = PropertyPaneWebPartInformation;

        const { CalloutTriggers } = await import(
            /* webpackChunkName: 'pnp-modern-search-property-pane' */
            '@pnp/spfx-property-controls/lib/common/callout/Callout'
        );

        const { PropertyFieldNumber } = await import(
            /* webpackChunkName: 'pnp-modern-search-property-pane' */
            '@pnp/spfx-property-controls/lib/PropertyFieldNumber'
        );

        const { PropertyPanePropertyEditor } = await import(
            /* webpackChunkName: 'pnp-modern-search-property-pane' */
            '@pnp/spfx-property-controls/lib/PropertyPanePropertyEditor'
        );
        this._propertyPanePropertyEditor = PropertyPanePropertyEditor;

        this._propertyFieldToogleWithCallout = PropertyFieldToggleWithCallout;
        this._propertyFieldCalloutTriggers = CalloutTriggers;

        this._propertyFieldNumber = PropertyFieldNumber;

        const { ConnectionsPropertyPaneBuilder } = await import(
            /* webpackChunkName: 'pnp-modern-search-property-pane' */
            './propertyPane/ConnectionsPropertyPaneBuilder'
        );
        this._connectionsPropertyPaneBuilderClass = ConnectionsPropertyPaneBuilder;

        const { DataSourcePropertyPaneBuilder } = await import(
            /* webpackChunkName: 'pnp-modern-search-property-pane' */
            './propertyPane/DataSourcePropertyPaneBuilder'
        );
        this._dataSourcePropertyPaneBuilderClass = DataSourcePropertyPaneBuilder;

        const { AboutPropertyPaneBuilder } = await import(
            /* webpackChunkName: 'pnp-modern-search-property-pane' */
            './propertyPane/AboutPropertyPaneBuilder'
        );
        this._aboutPropertyPaneBuilderClass = AboutPropertyPaneBuilder;

        const { StylingPageGroupsBuilder } = await import(
            /* webpackChunkName: 'pnp-modern-search-property-pane' */
            './propertyPane/StylingPageGroupsBuilder'
        );
        this._stylingPageGroupsBuilderClass = StylingPageGroupsBuilder;

        const { AsyncCombo } = await import(
            /* webpackChunkName: 'pnp-modern-search-property-pane' */
            '../../controls/PropertyPaneAsyncCombo/components/AsyncCombo'
        );
        this._asyncComboComponent = AsyncCombo;

        const { PropertyFieldMessage } = await import(
            /* webpackChunkName: 'pnp-modern-search-property-pane' */
            '@pnp/spfx-property-controls/lib/PropertyFieldMessage'
        );
        this._propertyFieldMessage = PropertyFieldMessage;

        this.propertyPaneConnectionsGroup = await this.getConnectionOptionsGroup();
    }

    /**
     * Built-in data sources and layouts only load their property pane controls when initialized in edit mode.
     * Single-part app pages switch to edit mode without reinitializing the Web Part, so load them on demand.
     */
    private async loadComponentPropertyPaneResources(component: IDataSource | ILayout): Promise<void> {
        if (this._propertyPaneResourcesRequested) {
            await (component as { loadPropertyPaneResources?: () => Promise<void> })?.loadPropertyPaneResources?.();
        }
    }

    /**
     * Binds event fired from pagination web components
     */
    private bindPagingEvents() {

        // Remove existing listener to prevent duplicates during SPA navigation
        if (this._pagingEventHandler) {
            this.domElement.removeEventListener('pageNumberUpdated', this._pagingEventHandler as EventListener);
        }

        this._pagingEventHandler = (ev: CustomEvent) => {

            // We ensure the event if not propagated outside the component (i.e. other Web Part instances)
            ev.stopImmediatePropagation();

            const eventDetails: IPageEventInfo = ev.detail;

            // These information comes from the PaginationWebComponent class
            this.currentPageNumber = eventDetails.pageNumber;

            // Bind to query string if enabled. The render() call below will also keep the URL in
            // sync via getDataContext(), but we update it eagerly here so the address bar reflects
            // the click without waiting for the next render cycle.
            if (this.properties.paging.enableQueryString) {
                this._syncPageQueryString(eventDetails.pageNumber);
            }

            this.render();

        };

        this.domElement.addEventListener('pageNumberUpdated', this._pagingEventHandler as EventListener);
    }

    /**
     * Binds events fired from sorting web components
     */
    private bindSortingEvents() {

        // Remove existing listener to prevent duplicates during SPA navigation
        if (this._sortingEventHandler) {
            this.domElement.removeEventListener(ExtensibilityConstants.EVENT_SORT_BY, this._sortingEventHandler as EventListener);
        }

        this._sortingEventHandler = (ev: CustomEvent) => {

            // We ensure the event if not propagated outside the component (i.e. other Web Part instances)
            ev.stopImmediatePropagation();

            const eventDetails: ISortInfo = ev.detail;

            // These information comes from the SortWebComponent class
            this._currentSelectedSortFieldName = eventDetails.sortFieldName;
            this._currentSelectedSortDirection = eventDetails.sortFieldDirection;

            // A new sort order makes the current page number meaningless, so go back to the first page
            this.currentPageNumber = 1;
            if (this.properties.sorting.enableQueryString) {
                this._pushSortQueryString(eventDetails.sortFieldName, eventDetails.sortFieldDirection);
            }
            if (this.properties.paging.enableQueryString) {
                this._syncPageQueryString(1, true);
            }

            this.render();

        };

        this.domElement.addEventListener(ExtensibilityConstants.EVENT_SORT_BY, this._sortingEventHandler as EventListener);
    }

    /**
     * Initializes required Web Part properties
     */
    private initializeProperties() {
        this.properties.showTitle = this.properties.showTitle ?? true;
        this.properties.selectedLayoutKey = this.properties.selectedLayoutKey ? this.properties.selectedLayoutKey : BuiltinLayoutsKeys.Cards;
        this.properties.resultTypes = this.properties.resultTypes ? this.properties.resultTypes : [];
        this.properties.dataSourceProperties = this.properties.dataSourceProperties ? this.properties.dataSourceProperties : {};

        if (!this.properties.queryText) {
            this.properties.queryText = new DynamicProperty<string>(this.context.dynamicDataProvider);
            this.properties.queryText.setValue('');
        }

        this.properties.queryTextSource = this.properties.queryTextSource ? this.properties.queryTextSource : QueryTextSource.StaticValue;
        this.properties.layoutProperties = this.properties.layoutProperties ? this.properties.layoutProperties : {};

        // Common options 
        this.properties.showSelectedFilters = this.properties.showSelectedFilters !== undefined ? this.properties.showSelectedFilters : false;
        this.properties.showResultsCount = this.properties.showResultsCount !== undefined ? this.properties.showResultsCount : true;
        this.properties.showBlankIfNoResult = this.properties.showBlankIfNoResult !== undefined ? this.properties.showBlankIfNoResult : false;
        this.properties.useMicrosoftGraphToolkit = this.properties.useMicrosoftGraphToolkit !== undefined ? this.properties.useMicrosoftGraphToolkit : false;
        this.properties.titleLinkText = this.properties.titleLinkText ? this.properties.titleLinkText : '';
        this.properties.titleLinkUrl = this.properties.titleLinkUrl ? this.properties.titleLinkUrl : '';
        this.properties.titleLinkOpenInNewTab = this.properties.titleLinkOpenInNewTab ?? false;

        // Item selection properties
        if (!this.properties.selectedItemFieldValue) {
            this.properties.selectedItemFieldValue = new DynamicProperty<string>(this.context.dynamicDataProvider);
            this.properties.selectedItemFieldValue.setValue('');
        }

        this.properties.itemSelectionProps = this.properties.itemSelectionProps !== undefined ? this.properties.itemSelectionProps : {
            allowItemSelection: false,
            destinationFieldName: undefined,
            selectionMode: ItemSelectionMode.AsDataFilter,
            allowMulti: false,
            valuesOperator: FilterConditionOperator.OR,
            selectionPreservedOnEmptyClick: false
        };

        // Seed an example row (disabled by default) so the property pane shows users
        // where to add their extension manifest IDs. Disabled — it doesn't try to load.
        this.properties.extensibilityLibraryConfiguration = this.properties.extensibilityLibraryConfiguration ? this.properties.extensibilityLibraryConfiguration : [{
            name: commonStrings.General.Extensibility.DefaultExtensibilityLibraryName,
            enabled: false,
            id: Constants.DEFAULT_EXTENSIBILITY_LIBRARY_COMPONENT_ID
        }];

        // Custom Query Modifier
        this.properties.queryModifierConfiguration = this.properties.queryModifierConfiguration ? this.properties.queryModifierConfiguration : [];
        this.properties.queryModifierProperties = this.properties.queryModifierProperties ? this.properties.queryModifierProperties : { endWhenSuccessfull: false };

        if (this.properties.selectedVerticalKeys === undefined) {
            this.properties.selectedVerticalKeys = [];
        }

        // Adapt to new schema since 4.1.0
        if (this.properties['selectedVerticalKey'] && this.properties.selectedVerticalKeys.indexOf(this.properties['selectedVerticalKey']) === -1) {
            this.properties.selectedVerticalKeys.push(this.properties['selectedVerticalKey']);
        }

        this.properties.useVerticals = this.properties.useVerticals !== undefined ? this.properties.useVerticals : false;
        this.properties.allowWebPartConnections = this.properties.allowWebPartConnections !== undefined ? this.properties.allowWebPartConnections : true;

        if (!this.properties.paging) {

            this.properties.paging = {
                itemsCountPerPage: 10,
                pagingRange: 5,
                showPaging: true,
                hidePageNumbers: true,
                hideDisabled: true,
                hideFirstLastPages: false,
                hideNavigation: false,
                useNextLinks: false,
                enableQueryString: false
            };
        }

        // Backfill `enableQueryString` for web parts saved before this setting existed so
        // the property pane Toggle binds to a defined boolean instead of `undefined`.
        this.properties.paging.enableQueryString = this.properties.paging.enableQueryString ?? false;
        this.properties.paging.hidePageNumbers = this.properties.paging.hidePageNumbers ?? true;

        // Backfill sort query string settings for web parts saved before this setting existed
        this.properties.sorting = {
            enableQueryString: this.properties.sorting?.enableQueryString ?? false,
            queryStringParameter: getSortQueryStringParameterName(this.properties.sorting?.queryStringParameter)
        };

        // Default adaptive cards host config
        if (!this.properties.adaptiveCardsHostConfig) {
            this.properties.adaptiveCardsHostConfig = JSON.stringify({
                fontFamily: "Segoe UI, Helvetica Neue, sans-serif"
            }, null, "\t");
        }

        this.properties.layoutRenderType = this.properties.layoutRenderType !== undefined ? this.properties.layoutRenderType : LayoutRenderType.Handlebars;
    }

    /**
     * Returns property pane 'Styling' page groups
     */
    private getStylingPageGroups(): IPropertyPaneGroup[] {
        const builder = new this._stylingPageGroupsBuilderClass(
            this.properties,
            this.availableLayoutDefinitions,
            this.templateContentToDisplay,
            this.layoutSlotNames,
            this.resultTypesSlotNames,
            webPartStrings,
            this._propertyFieldCodeEditor,
            this._propertyFieldCodeEditorLanguages,
            this._propertyFieldCollectionData,
            this._customCollectionFieldType,
            this._textDialogComponent,
            this.onPropertyPaneFieldChanged.bind(this),
            this.onTemplateUrlChange.bind(this),
            this.getSelectedProperties.bind(this),
            this.getLayoutTemplateOptions.bind(this),
            this.getTitleStylingPropertyPaneGroup.bind(this),
            this._resetContentStylingToDefault.bind(this),
            this.properties.filtersDataSourceReference,
            {
                simpleList: defaultSimpleListTemplate,
                cards: defaultCardsTemplate,
                custom: defaultCustomTemplate,
                people: defaultPeopleTemplate
            }
        );

        return builder.getStylingPageGroups();
    }



    private _resetContentStylingToDefault(): void {
        // Reset all content styling properties to their default values
        this.properties.resultsBackgroundColor = undefined;
        this.properties.resultsBorderColor = undefined;
        this.properties.resultsBorderThickness = undefined;

        // Refresh the property pane to show the reset values
        this.context.propertyPane.refresh();

        // Re-render the web part to apply changes
        this.render();
    }



    /**
     * Synchronizes the `page` query string parameter with the given page number.
     * Sets `?page=N` for N > 1, removes the parameter for N <= 1 (the default page),
     * and no-ops when the URL is already in sync.
     *
     * Uses the native pushState / replaceState (via History.prototype) so the URL
     * update does not trigger an extra render() through `_handleQueryStringChange()`'s
     * monkey-patched pushState.
     *
     * Pass `replace = true` when reconciling the URL to match an already-derived page
     * number (e.g. from `getDataContext()` after a filter / query reset). That avoids
     * polluting browser history with normalization entries — in particular it prevents
     * the back-button loop that would otherwise occur for a `?page=1` deep-link
     * (push-delete → back → push-delete …). The default (push) is intended for explicit
     * user-initiated page navigation so the back button steps through prior pages.
     *
     * @param pageNumber the desired page number (must be a valid positive integer)
     * @param replace use `replaceState` instead of `pushState`; defaults to false
     * @returns true when the URL was updated, false when it was already in sync
     */
    private _syncPageQueryString(pageNumber: number, replace: boolean = false): boolean {
        const url = new URL(globalThis.location.href);
        const actual = url.searchParams.get('page');
        const desired = pageNumber > 1 ? pageNumber.toString() : null;
        if (desired === actual) {
            return false;
        }
        if (desired === null) {
            url.searchParams.delete('page');
        } else {
            url.searchParams.set('page', desired);
        }
        // Preserve any existing `history.state` (e.g., set by SearchBoxWebPart with
        // `{ path }`) and the current document title rather than overwriting them with
        // empty values — `pushState({}, '', url)` would silently drop state other
        // components on the page may be relying on.
        const state = globalThis.history.state;
        const title = globalThis.document.title;
        if (replace) {
            History.prototype.replaceState.call(globalThis.history, state, title, url.toString());
        } else {
            History.prototype.pushState.call(globalThis.history, state, title, url.toString());
        }
        return true;
    }



    /**
     * Returns property pane 'Paging' group fields
     */
    private getPagingGroupFields(): IPropertyPaneField<any>[] {

        let groupFields: IPropertyPaneField<any>[] = [];

        if (this.dataSource) {

            // Only show paging option if the data source supports it (dynamic or static)
            if (this.dataSource.getPagingBehavior()) {

                groupFields.push(
                    PropertyPaneToggle('paging.showPaging', {
                        label: webPartStrings.PropertyPane.DataSourcePage.ShowPagingFieldName,
                    }),
                    this._propertyFieldNumber('paging.itemsCountPerPage', {
                        label: webPartStrings.PropertyPane.DataSourcePage.ItemsCountPerPageFieldName,
                        maxValue: 500,
                        minValue: 1,
                        value: this.properties.paging.itemsCountPerPage,
                        disabled: !this.properties.paging.showPaging,
                        key: 'paging.itemsCountPerPage'
                    }),
                    PropertyPaneToggle('paging.hidePageNumbers', {
                        label: webPartStrings.PropertyPane.DataSourcePage.HidePageNumbersFieldName,
                        disabled: !this.properties.paging.showPaging
                    }),
                    PropertyPaneSlider('paging.pagingRange', {
                        label: webPartStrings.PropertyPane.DataSourcePage.PagingRangeFieldName,
                        max: 50,
                        min: 0, // 0 = no page numbers displayed
                        step: 1,
                        showValue: true,
                        value: this.properties.paging.pagingRange,
                        disabled: !this.properties.paging.showPaging || this.properties.paging.hidePageNumbers
                    }),
                    PropertyPaneHorizontalRule(),
                    PropertyPaneToggle('paging.hideNavigation', {
                        label: webPartStrings.PropertyPane.DataSourcePage.HideNavigationFieldName,
                        disabled: !this.properties.paging.showPaging || this.properties.paging.hidePageNumbers
                    }),
                    PropertyPaneToggle('paging.hideFirstLastPages', {
                        label: webPartStrings.PropertyPane.DataSourcePage.HideFirstLastPagesFieldName,
                        disabled: !this.properties.paging.showPaging || this.properties.paging.hidePageNumbers
                    }),
                    PropertyPaneToggle('paging.hideDisabled', {
                        label: webPartStrings.PropertyPane.DataSourcePage.HideDisabledFieldName,
                        disabled: !this.properties.paging.showPaging || this.properties.paging.hidePageNumbers
                    }),
                    PropertyPaneToggle('paging.enableQueryString', {
                        label: webPartStrings.PropertyPane.DataSourcePage.EnableQueryStringFieldName,
                        disabled: !this.properties.paging.showPaging
                    })
                );
            }

            // Sort query string options (only relevant when users can pick a sort field)
            if (this.dataSource.getSortableFields().length > 0) {
                const strings = webPartStrings.PropertyPane.DataSourcePage;
                groupFields.push(PropertyPaneHorizontalRule(), PropertyPaneToggle('sorting.enableQueryString', { label: strings.EnableSortQueryStringFieldName }));
                if (this.properties.sorting.enableQueryString) {
                    groupFields.push(PropertyPaneTextField('sorting.queryStringParameter', {
                        label: strings.SortQueryStringParameterFieldName, description: strings.SortQueryStringParameterDescription, placeholder: 'sort',
                        onGetErrorMessage: (value: string) => isReservedSortQueryStringParameter(value) ? strings.SortQueryStringParameterReservedError : ''
                    }));
                }
            }
        }

        return groupFields;
    }

    private getExtensibilityFields(): IPropertyPaneField<any>[] {

        let extensibilityFields: IPropertyPaneField<any>[] = [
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
                                        }).bind(this)
                                    } as IToggleProps)
                                )
                            );
                        }
                    }
                ]
            })
        ];

        return extensibilityFields;
    }

    /**
     * Builds the data source options list from the available data sources
     */
    private getDataSourceOptions(): IPropertyPaneChoiceGroupOption[] {

        let dataSourceOptions: IPropertyPaneChoiceGroupOption[] = [];

        this.availableDataSourceDefinitions.forEach((source) => {
            dataSourceOptions.push({
                iconProps: {
                    officeFabricIconFontName: source.iconName
                },
                imageSize: {
                    width: 200,
                    height: 100
                },
                key: source.key,
                text: source.name,
            });
        });

        return dataSourceOptions;
    }

    /**
     * Returns layout template options if any
     */
    private getLayoutTemplateOptions(): IPropertyPaneField<any>[] {

        if (this.layout && !this.errorMessage) {
            return this.layout.getPropertyPaneFieldsConfiguration(this.getSelectedProperties(), this._currentDataContext);
        } else {
            return [];
        }
    }

    private getTemplateSlotOptions(): IPropertyPaneField<any>[] {

        let templateSlotFields: IPropertyPaneField<any>[] = [];
        if (this.dataSource) {

            let availableOptions: IComboBoxOption[];
            const selectedProperties = this.getSelectedProperties();
            if (selectedProperties.length > 0) {
                availableOptions = selectedProperties.map((field: string) => {
                    return {
                        key: field,
                        text: field
                    };
                });
            }
            else {
                availableOptions = this.dataSource.getTemplateSlots().map(slot => {
                    return {
                        key: slot.slotField,
                        text: slot.slotField
                    };
                });
            }

            templateSlotFields.push(
                this._propertyFieldCollectionData('templateSlots', {
                    manageBtnLabel: webPartStrings.PropertyPane.DataSourcePage.TemplateSlots.ConfigureSlotsBtnLabel,
                    key: 'templateSlots',
                    enableSorting: false,
                    panelHeader: webPartStrings.PropertyPane.DataSourcePage.TemplateSlots.ConfigureSlotsPanelHeader,
                    panelDescription: webPartStrings.PropertyPane.DataSourcePage.TemplateSlots.ConfigureSlotsPanelDescription,
                    label: webPartStrings.PropertyPane.DataSourcePage.TemplateSlots.ConfigureSlotsLabel,
                    value: this.properties.templateSlots,
                    tableClassName: commonStyles.slotTable,
                    fields: [
                        {
                            id: 'slotName',
                            title: webPartStrings.PropertyPane.DataSourcePage.TemplateSlots.SlotNameFieldName,
                            type: this._customCollectionFieldType.string
                        },
                        {
                            id: 'slotField',
                            title: webPartStrings.PropertyPane.DataSourcePage.TemplateSlots.SlotFieldFieldName,
                            type: this._customCollectionFieldType.custom,
                            required: false,
                            onCustomRender: (field, value, onUpdate, item) => {
                                return (
                                    React.createElement("div", null,
                                        React.createElement(this._asyncComboComponent, {
                                            allowFreeform: true,
                                            availableOptions: availableOptions,
                                            placeholder: webPartStrings.PropertyPane.DataSourcePage.TemplateSlots.SlotFieldPlaceholderName,
                                            textDisplayValue: item[field.id] ? item[field.id] : '',
                                            defaultSelectedKey: item[field.id] ? item[field.id] : '',
                                            onLoadOptions: () => {
                                                return Promise.resolve(availableOptions);
                                            },
                                            onUpdateOptions: () => { },
                                            onUpdate: (filterValue: IComboBoxOption) => {
                                                onUpdate(field.id, filterValue.key);
                                            }
                                        } as IAsyncComboProps)
                                    )
                                );
                            }
                        }
                    ]
                })
            );

            if (this.templateContentToDisplay && this.properties.templateSlots) {

                const templateSlotNames = this.properties.templateSlots.map(slot => slot.slotName);
                const layoutSlots = this.layoutSlotNames || [];
                const resultTypesSlots = this.resultTypesSlotNames || [];
                const undefinedTemplateSlots = layoutSlots.concat(resultTypesSlots).filter(slot => !templateSlotNames.includes(slot));

                templateSlotFields.push(
                    this._propertyFieldMessage('messageMissingSlots', {
                        key: 'messageMissingSlotsKey',
                        multiline: true,
                        text: Text.format(webPartStrings.PropertyPane.DataSourcePage.TemplateSlots.MissingSlotsMessage, undefinedTemplateSlots.join(", ")),
                        messageType: MessageBarType.warning,
                        isVisible: undefinedTemplateSlots.length > 0
                    })
                );
            }
        }

        return templateSlotFields;
    }

    private async getConnectionOptionsGroup(): Promise<IPropertyPaneGroup[]> {

        // Class is lazily loaded in `loadPropertyPaneResources()` as part of the property-pane
        // chunk. If the pane was never opened yet (e.g. property-pane refresh fired before
        // `onPropertyPaneConfigurationStart`) we have nothing to render, so return an empty group.
        if (!this._connectionsPropertyPaneBuilderClass) {
            return [];
        }

        const builder = new this._connectionsPropertyPaneBuilderClass({
            properties: this.properties,
            instanceId: this.instanceId,
            webPartStrings: webPartStrings,
            commonStrings: commonStrings,
            dynamicDataService: this.dynamicDataService,
            filtersConnectionSourceData: this._filtersConnectionSourceData,
            verticalsConnectionSourceData: this._verticalsConnectionSourceData,
            hasCustomQueryModifiers: this.availableCustomQueryModifierDefinitions.length > 0,
            propertyFieldToogleWithCallout: this._propertyFieldToogleWithCallout,
            propertyFieldCalloutTriggers: this._propertyFieldCalloutTriggers,
            propertyFieldCollectionData: this._propertyFieldCollectionData,
            customCollectionFieldType: this._customCollectionFieldType,
            propertyPaneWebPartInformation: this._propertyPaneWebPartInformation,
            getSelectedProperties: this.getSelectedProperties.bind(this),
            onCustomPropertyUpdate: this.onCustomPropertyUpdate.bind(this)
        });

        return builder.buildConnectionsGroup();
    }

    /**
     * Gets the data source instance according to the current selected one
     * @param dataSourceKey the selected data source provider key
     * @param dataSourceDefinitions the available source definitions
     * @returns the data source provider instance
     */
    private async getDataSourceInstance(dataSourceKey: string): Promise<IDataSource> {

        let dataSource: IDataSource = undefined;
        let serviceKey: ServiceKey<IDataSource> = undefined;

        if (dataSourceKey) {

            // If it is a builtin data source, we load the corresponding known class file asynchronously for performance purpose
            // We also create the service key at the same time to be able to get an instance
            switch (dataSourceKey) {

                // SharePoint Search API
                case BuiltinDataSourceProviderKeys.SharePointSearch:

                    const { SharePointSearchDataSource } = await import(
                        /* webpackChunkName: 'pnp-modern-search-sharepoint-search-datasource' */
                        '../../dataSources/SharePointSearchDataSource'
                    );

                    serviceKey = ServiceKey.create<IDataSource>('ModernSearch:SharePointSearchDataSource', SharePointSearchDataSource);
                    break;

                // Microsoft Search API
                case BuiltinDataSourceProviderKeys.MicrosoftSearch:

                    const { MicrosoftSearchDataSource } = await import(
                        /* webpackChunkName: 'pnp-modern-search-microsoft-search-datasource' */
                        '../../dataSources/MicrosoftSearchDataSource'
                    );

                    serviceKey = ServiceKey.create<IDataSource>('ModernSearch:SharePointSearchDataSource', MicrosoftSearchDataSource);
                    break;

                default:
                    const source = this.availableDataSourceDefinitions.find(definition => definition.key === dataSourceKey);
                    serviceKey = source.serviceKey;
                    break;
            }

            return new Promise<IDataSource>((resolve, reject) => {

                // Register here services we want to expose to custom data sources (ex: TokenService)
                // The instances are shared across all data sources. It means when properties will be set once for all consumers. Be careful manipulating these instance properties. 
                const childServiceScope = ServiceScopeHelper.registerChildServices(this.webPartInstanceServiceScope, [
                    serviceKey,
                    TaxonomyService.ServiceKey,
                    SharePointSearchService.ServiceKey,
                    TokenService.ServiceKey
                ]);

                childServiceScope.whenFinished(async () => {
                    try {

                        this.tokenService = childServiceScope.consume<ITokenService>(TokenService.ServiceKey);

                        // Initialize the token values
                        await this.setTokens();

                        // Register the data source service in the Web Part scope only (child scope of the current scope)
                        dataSource = childServiceScope.consume<IDataSource>(serviceKey);

                        // Verifiy if the data source implements correctly the IDataSource interface and BaseDataSource methods
                        const isValidDataSource = (dataSourceInstance: IDataSource): dataSourceInstance is IDataSource => {
                            return (
                                (dataSourceInstance as IDataSource).getAppliedFilters !== undefined &&
                                (dataSourceInstance as IDataSource).getData !== undefined &&
                                (dataSourceInstance as IDataSource).getFilterBehavior !== undefined &&
                                (dataSourceInstance as IDataSource).getItemCount !== undefined &&
                                (dataSourceInstance as IDataSource).getPagingBehavior !== undefined &&
                                (dataSourceInstance as IDataSource).getPropertyPaneGroupsConfiguration !== undefined &&
                                (dataSourceInstance as IDataSource).getTemplateSlots !== undefined &&
                                (dataSourceInstance as IDataSource).onInit !== undefined &&
                                (dataSourceInstance as IDataSource).onPropertyUpdate !== undefined &&
                                (dataSourceInstance as IDataSource).getItemsPreview !== undefined

                            );
                        };

                        if (!isValidDataSource(dataSource)) {
                            reject(new Error(Text.format(commonStrings.General.Extensibility.InvalidDataSourceInstance, dataSourceKey)));
                            return;
                        }

                        // Initialize the data source with current Web Part properties
                        if (dataSource) {
                            // Initializes Web part lifecycle methods and properties
                            dataSource.properties = this.properties.dataSourceProperties;
                            dataSource.context = this.context;
                            dataSource.editMode = this.displayMode == DisplayMode.Edit;
                            dataSource.render = this.render;

                            // Initializes available services
                            dataSource.serviceKeys = {
                                TokenService: TokenService.ServiceKey
                            };

                            await dataSource.onInit();

                            // Initialize slots
                            if (isEmpty(this.properties.templateSlots)) {
                                this.properties.templateSlots = dataSource.getTemplateSlots();
                                this._defaultTemplateSlots = dataSource.getTemplateSlots();
                            }

                            resolve(dataSource);
                        }
                    } catch (error) {
                        reject(error);
                    }
                });
            });
        }
    }

    /**
     * Custom handler when the external template file URL
     * @param value the template file URL value
     */
    private async onTemplateUrlChange(value: string): Promise<string> {

        try {
            // Doesn't raise any error if file is empty (otherwise error message will show on initial load...)
            if (isEmpty(value)) {
                return Promise.resolve('');
            } else {

                // Resolves an error if the file isn't a valid .json, .htm or .html file
                let extensions: string[] = [];

                switch (this.properties.layoutRenderType) {
                    case LayoutRenderType.Handlebars:
                        extensions = [".htm", ".html", ".txt"];
                        break;

                    case LayoutRenderType.AdaptiveCards:
                        // Because of SharePoint restrictions, JSON files should be read as TXT files
                        extensions = [".txt", ".json"];
                        break;

                    default:
                        break;
                }

                if (!this.templateService.isValidTemplateFile(value, extensions)) {
                    return Promise.resolve(Text.format(webPartStrings.PropertyPane.LayoutPage.ErrorTemplateExtension, extensions.join(' or ')));
                } else {

                    // Resolves an error if the file doesn't answer a simple head request
                    await this.templateService.ensureFileResolves(value);
                    return Promise.resolve('');
                }
            }
        } catch (error) {
            return Promise.resolve(Text.format(webPartStrings.PropertyPane.LayoutPage.ErrorTemplateResolve, error));
        }
    }

    /**
     * Initializes the template according to the property pane current configuration
     * @returns the template content as a string
     */
    private async initTemplate(): Promise<void> {

        // Gets the template content according to the selected key
        const selectedLayoutTemplateContent = await LayoutHelper.getTemplateContent(this.availableLayoutDefinitions.filter(layout => { return layout.key === this.properties.selectedLayoutKey; })[0]);

        if (this.properties.selectedLayoutKey === BuiltinLayoutsKeys.ResultsCustomHandlebars ||
            this.properties.selectedLayoutKey === BuiltinLayoutsKeys.ResultsCustomAdaptiveCards) {

            if (this.properties.externalTemplateUrl) {
                let fileFormat: FileFormat = this.properties.layoutRenderType === LayoutRenderType.AdaptiveCards ? FileFormat.Json : FileFormat.Text;
                this.templateContentToDisplay = await this.templateService.getFileContent(
                    this.properties.externalTemplateUrl,
                    fileFormat,
                    this.displayMode === DisplayMode.Edit
                );
            } else {
                this.templateContentToDisplay = this.properties.inlineTemplateContent ? this.properties.inlineTemplateContent : selectedLayoutTemplateContent;
            }

        } else {
            this.templateContentToDisplay = selectedLayoutTemplateContent;
        }

        // extract all used slot names from selected layout
        this.layoutSlotNames = LayoutHelper.getUsedSlotNames(this.templateContentToDisplay, this.properties.layoutRenderType);

        // Register result types inside the template      
        if (this.properties.layoutRenderType === LayoutRenderType.Handlebars && this.templateService) {
            await this.templateService.registerResultTypes(
                this.properties.resultTypes,
                this.displayMode === DisplayMode.Edit
            );

            // extract all used slot names from result types
            this.resultTypesSlotNames = [];
            if (this.properties.resultTypes) {
                this.properties.resultTypes.forEach(resultType => { this.resultTypesSlotNames = this.resultTypesSlotNames.concat(LayoutHelper.getUsedSlotNames(resultType.inlineTemplateContent)); });
            }
        }

        return;
    }

    /**
      * Initializes the service scope manager singleton instance
      * The scopes whithin the solution are as follow 
      *   Top root scope (Shared by all client side components)     
      *   |--- ExtensibilityService
      *   |--- DateHelper
      *   |--- Client side component scope (i.e shared with all Web Part instances)
      *     |--- SPHttpClient
      *     |--- <other SPFx http services>
      *     |--- (Web Part Scope (created with startNewChild))
      *       |--- DynamicDataService
      *       |--- TemplateService
      *       |--- (Data Source scope)
      *         |--- SharePointSearchDataSource
      *         |--- TokenService, SearchService, etc.       
    */
    private initializeWebPartServices(): void {

        // Register specific Web Part service instances
        this.webPartInstanceServiceScope = this.context.serviceScope.startNewChild();
        this.templateService = this.webPartInstanceServiceScope.createAndProvide(TemplateService.ServiceKey, TemplateService);
        this.dynamicDataService = this.webPartInstanceServiceScope.createAndProvide(DynamicDataService.ServiceKey, DynamicDataService);
        this.webPartInstanceServiceScope.createAndProvide(SelectedItemsEditService.ServiceKey, SelectedItemsEditService);
        this.webPartInstanceServiceScope.createAndProvide(TaxonomyService.ServiceKey, TaxonomyService);
        this.dynamicDataService.dynamicDataProvider = this.context.dynamicDataProvider;
        this.webPartInstanceServiceScope.finish();
    }

    /**
     * Set token values from Web Part property bag
     */
    private async setTokens() {
        this._queryTokenVersion++;
        const tokenSetter = new TokenSetter(
            this.tokenService,
            this._filtersConnectionSourceData,
            this._verticalsConnectionSourceData,
            this.properties.selectedItemFieldValue,
            this.properties.itemSelectionProps.destinationFieldName,
            this._getInputQueryTextValue.bind(this)
        );

        await tokenSetter.setAllTokens();
    }

    /**
     * Make sure the dynamic properties are correctly connected to the corresponding sources according to the proeprty pane settings
     */
    private async ensureDynamicDataSourcesConnection(): Promise<void> {

        if (!this.properties.allowWebPartConnections) return;
        // Filters Web Part data source
        if (this.properties.filtersDataSourceReference) {

            if (!this._filtersConnectionSourceData) {
                this._filtersConnectionSourceData = new DynamicProperty<IDataFilterSourceData>(this.context.dynamicDataProvider);
            }

            this._filtersConnectionSourceData.setReference(this.properties.filtersDataSourceReference);
            this._filtersConnectionSourceData.register(this.render);

        } else {

            if (this._filtersConnectionSourceData) {
                this._filtersConnectionSourceData.unregister(this.render);
            }
        }

        // Verticals Web Part data source
        if (this.properties.useVerticals) {
            const availableVerticalSources = await this.dynamicDataService.getAvailableDataSourcesByType(ComponentType.SearchVerticals);
            const hasConfiguredVerticalSource = this.properties.verticalsDataSourceReference && availableVerticalSources.some(source => source.key === this.properties.verticalsDataSourceReference);

            // Auto-heal stale provisioning/raw-property references when there is a single Search Verticals source on the page.
            if ((!hasConfiguredVerticalSource || !this.properties.verticalsDataSourceReference) && availableVerticalSources.length === 1) {
                this.properties.verticalsDataSourceReference = availableVerticalSources[0].key;
            }
        }

        if (this.properties.verticalsDataSourceReference) {

            if (!this._verticalsConnectionSourceData) {
                this._verticalsConnectionSourceData = new DynamicProperty<IDataVerticalSourceData>(this.context.dynamicDataProvider);
            }

            this._verticalsConnectionSourceData.setReference(this.properties.verticalsDataSourceReference);
            this._verticalsConnectionSourceData.register(this.render);

        } else {
            if (this._verticalsConnectionSourceData) {
                this._verticalsConnectionSourceData.unregister(this.render);
            }
        }

        if (this.properties.useDynamicFiltering) {
            this.properties.selectedItemFieldValue.register(this.render);
        } else {
            this.properties.selectedItemFieldValue.unregister(this.render);
        }

    }

    /**
     * Returns true if any 'Available connections' toggle is on AND a source has actually been
     * selected for it. Toggling without picking a source doesn't yet consume anything, so it
     * shouldn't suppress the "consider Rollup" suggestion.
     */
    private _hasOutgoingConnections(): boolean {

        const hasInputQueryConnection = this.properties.useInputQueryText === true
            && !!DynamicPropertyHelper.tryGetSourceSafe(this.properties.queryText);
        const hasFiltersConnection = this.properties.useFilters === true
            && !!this.properties.filtersDataSourceReference;
        const hasVerticalsConnection = this.properties.useVerticals === true
            && !!this.properties.verticalsDataSourceReference;
        const hasDynamicFilteringConnection = this.properties.useDynamicFiltering === true
            && !!DynamicPropertyHelper.tryGetSourceSafe(this.properties.selectedItemFieldValue);

        return hasInputQueryConnection
            || hasFiltersConnection
            || hasVerticalsConnection
            || hasDynamicFilteringConnection;
    }

    /**
     * Determines whether any Search Filters Web Part on the page declares a connection back to this
     * instance, by reading each filter source's published `connectedResultsSourceReferences`. This is
     * the one incoming-direction signal we can read reliably; SPFx doesn't otherwise expose
     * subscribers, so consumers like dynamic filtering from another Search Results, OOTB SharePoint
     * List Web Parts, or custom consumers cannot be detected and will not suppress the warning.
     */
    private async _checkPotentialIncomingConnections(): Promise<boolean> {

        const dynamicDataProvider = this.context?.dynamicDataProvider;
        if (!dynamicDataProvider || dynamicDataProvider.isDisposed) {
            return false;
        }

        const instanceId = this.tryGetInstanceId();
        if (!instanceId) {
            return false;
        }

        const availableSources = dynamicDataProvider.getAvailableSources();
        for (const sourceInfo of availableSources) {
            const source = dynamicDataProvider.tryGetSource(sourceInfo.id);
            if (!source) {
                continue;
            }

            let exposesFilterProperty: boolean;
            try {
                const properties = await source.getPropertyDefinitionsAsync();
                exposesFilterProperty = properties.some(prop => prop.id === ComponentType.SearchFilters);
            } catch {
                continue;
            }
            if (!exposesFilterProperty) {
                continue;
            }

            let filterData: IDataFilterSourceData;
            try {
                filterData = source.getPropertyValue(ComponentType.SearchFilters) as IDataFilterSourceData;
            } catch {
                continue;
            }

            const refs = filterData?.connectedResultsSourceReferences;
            if (refs?.some(ref => ref.split(':')[0]?.endsWith(instanceId))) {
                Log.verbose(LogSource, `[_checkPotentialIncomingConnections] Detected incoming filter connection from source '${sourceInfo.id}' for instance '${instanceId}'.`, this.webPartInstanceServiceScope);
                return true;
            }
        }

        return false;
    }

    /**
     * Re-evaluates the asynchronous "potential incoming connections" signal used by the rollup
     * suggestion in `renderCompleted()`. Triggers a re-render only if the resulting state actually
     * changes, so it's safe to call frequently (e.g. from `registerAvailableSourcesChanged`).
     */
    private async _evaluateRollupSuggestion(): Promise<void> {

        // Outside edit mode the suggestion is never shown, so the async check is unnecessary.
        if (this.displayMode !== DisplayMode.Edit) {
            return;
        }

        const hasIncoming = await this._checkPotentialIncomingConnections();
        Log.verbose(LogSource, `[_evaluateRollupSuggestion] outgoing=${this._hasOutgoingConnections()} incoming=${hasIncoming} allowConnections=${this.properties.allowWebPartConnections} (previous incoming=${this._hasPotentialIncomingConnections})`, this.webPartInstanceServiceScope);
        if (hasIncoming !== this._hasPotentialIncomingConnections) {
            this._hasPotentialIncomingConnections = hasIncoming;
            await this.render();
        }
    }

    /**
     * Ensures the string value is a valid GUID
     * @param value the result source id
     */
    private _validateGuid(value: string): string {
        if (value.length > 0) {
            if (!(/^(\{){0,1}[0-9a-fA-F]{8}\-[0-9a-fA-F]{4}\-[0-9a-fA-F]{4}\-[0-9a-fA-F]{4}\-[0-9a-fA-F]{12}(\}){0,1}$/).test(value)) {
                return 'Invalid GUID';
            }
        }

        return '';
    }


    /**
   * Get the data context to be passed to the data source according to current connections/configurations
   */
    private async getDataContext(): Promise<IDataContext> {

        // Input query text
        const inputQueryText = await this._getInputQueryTextValue();

        // Apply the URL sort on first render and when the binding is turned on or its parameter changes (later: sort handler/popstate)
        const sortParameter = this.properties.sorting.enableQueryString ? getSortQueryStringParameterName(this.properties.sorting.queryStringParameter) : undefined;
        if (sortParameter !== this._appliedSortQueryStringParameter) {
            this._appliedSortQueryStringParameter = sortParameter;
            this._applySortFromQueryString();
        }

        // Build the data context to pass to the data source
        let dataContext: IDataContext = {
            pageNumber: this.currentPageNumber,
            itemsCountPerPage: this.properties.paging.itemsCountPerPage,
            filters: {
                selectedFilters: [],
                filtersConfiguration: [],
                instanceId: undefined,
                filterOperator: undefined
            },
            verticals: {
                selectedVertical: undefined
            },
            inputQueryText: inputQueryText,
            originalInputQueryText: inputQueryText,
            queryStringParameters: UrlHelper.getQueryStringParams(),
            sorting: {
                selectedSortableFields: this.dataSource.getSortableFields(),
                selectedSortFieldName: this._currentSelectedSortFieldName,
                selectedSortDirection: this._currentSelectedSortDirection
            }
        };

        // Connected Search Results or SharePoint List Web Part
        const itemFieldValues: string[] = DynamicPropertyHelper.tryGetValuesSafe(this.properties.selectedItemFieldValue);

        if (itemFieldValues && itemFieldValues.length > 0 && this.properties.itemSelectionProps.destinationFieldName) {

            // Set the selected items to the data context. This will force data to be fetched again
            dataContext.selectedItemValues = itemFieldValues;

            // Convert the current selection into search filters format, just like the Data Filter Web Part
            if (this.properties.itemSelectionProps.selectionMode === ItemSelectionMode.AsDataFilter) {

                const filterValues: IDataFilterValue[] = uniq(itemFieldValues) // Remove duplicate values selected by the user
                    .filter(value => !value || typeof value === 'string')
                    .map(fieldValue => {
                        return {
                            name: fieldValue,
                            value: fieldValue,
                            operator: FilterComparisonOperator.Eq
                        };
                    });
                if (filterValues.length > 0) {
                    const itemSelectionFilter: IDataFilter & { isConnectedItemSelection: boolean } = {
                        filterName: this.properties.itemSelectionProps.destinationFieldName,
                        values: filterValues,
                        operator: this.properties.itemSelectionProps.valuesOperator,
                        isConnectedItemSelection: true
                    };
                    dataContext.filters.selectedFilters.push(itemSelectionFilter);
                }
            }
        }

        // Connected Search Filters
        if (this._filtersConnectionSourceData) {
            const filtersSourceData: IDataFilterSourceData = DynamicPropertyHelper.tryGetValueSafe(this._filtersConnectionSourceData);
            if (filtersSourceData) {
                const filtersWereClearedForVerticalChange = this._filtersToIgnoreAfterVerticalChange
                    && isEqual(filtersSourceData.selectedFilters, this._filtersToIgnoreAfterVerticalChange);

                if (!filtersWereClearedForVerticalChange) {
                    this._filtersToIgnoreAfterVerticalChange = undefined;
                }

                const connectedFilters = (filtersWereClearedForVerticalChange ? [] : (filtersSourceData.selectedFilters || [])).map(filter => {
                    const safeFilter = { ...filter } as IDataFilter & { isConnectedItemSelection?: boolean };
                    delete safeFilter.isConnectedItemSelection;
                    return safeFilter;
                });
                const selectedFilters = dataContext.filters.selectedFilters.concat(connectedFilters);

                // Reset the page number if filters have been updated by the user
                if (!isEqual(selectedFilters, this._lastSelectedFilters)) {
                    dataContext.pageNumber = 1;
                    this.currentPageNumber = 1;
                }

                // Use the filter configuration and then get the corresponding values 
                dataContext.filters.filtersConfiguration = filtersSourceData.filterConfiguration;
                dataContext.filters.selectedFilters = selectedFilters;
                dataContext.filters.filterOperator = filtersSourceData.filterOperator;
                dataContext.filters.instanceId = filtersSourceData.instanceId;

                this._lastSelectedFilters = dataContext.filters.selectedFilters;
            }
        }

        // Connected Search Verticals
        if (this._verticalsConnectionSourceData) {
            const verticalsSourceData: IDataVerticalSourceData = DynamicPropertyHelper.tryGetValueSafe(this._verticalsConnectionSourceData);
            if (verticalsSourceData) {
                dataContext.verticals.selectedVertical = verticalsSourceData.selectedVertical;
            }
        }

        // If input query text changes, then we need to reset the paging
        if (!isEqual(dataContext.inputQueryText, this._lastInputQueryText)) {
            dataContext.pageNumber = 1;
            this.currentPageNumber = 1;
        }

        // Pagination in query string
        if (this.properties.paging.enableQueryString) {
            if (!this._hasInitializedPagingFromQueryString) {
                this._hasInitializedPagingFromQueryString = true;
                // Initial render: honor `?page=N` from the URL so deep-links work.
                const pageNumberFromQueryString = Number.parseInt(dataContext.queryStringParameters['page'], 10);
                if (!Number.isNaN(pageNumberFromQueryString) && pageNumberFromQueryString > 0) {
                    dataContext.pageNumber = pageNumberFromQueryString;
                    this.currentPageNumber = pageNumberFromQueryString;
                }
            } else {
                // Any subsequent render: keep the URL aligned with the (possibly just-reset)
                // page number. Centralizing here covers every reset path — input query text
                // change, connected filters change, vertical change, etc. — without each one
                // having to duplicate URL cleanup logic. Use `replaceState` so URL
                // normalization doesn't add browser history entries (which would otherwise
                // create a back-button loop for a `?page=1` deep-link, or surface stale
                // page numbers when the user navigates back across a filter change).
                const urlChanged = this._syncPageQueryString(dataContext.pageNumber, true);
                if (urlChanged && dataContext.queryStringParameters) {
                    if (dataContext.pageNumber > 1) {
                        dataContext.queryStringParameters['page'] = dataContext.pageNumber.toString();
                    } else {
                        delete dataContext.queryStringParameters['page'];
                    }
                }
            }
        }

        this._lastInputQueryText = dataContext.inputQueryText;
        return dataContext;
    }


    private async getModifiedInputQueryText(inputQueryText: string): Promise<string> {
        let queryText = inputQueryText;
        for (const modifier of this._selectedCustomQueryModifier) {

            //Cloned context won't be correct for inputQueryText after first modification!
            const modifiedQueryText = await modifier.modifyQuery(queryText);
            const doBreak = modifier.endWhenSuccessfull && (!isEqual(queryText, modifiedQueryText));
            queryText = modifiedQueryText;

            if (doBreak) {
                break;
            }
        }

        return queryText;
    }

    /**
     * Subscribes to URL hash change if the dynamic property is set to the default 'URL Fragment' property
     */
    private _bindHashChange() {

        if (this.properties.queryText.tryGetSource() && this.properties.queryText.reference.localeCompare('PageContext:UrlData:fragment') === 0) {
            // Manually subscribe to hash change since the default property doesn't
            window.addEventListener('hashchange', this.render);
        } else {
            window.removeEventListener('hashchange', this.render);
        }
    }

    /**
     * Handler when data are retreived from the source
     * @param availableFields the available fields
     * @param filters the available filters from the data source
     * @param pageNumber the current page number
     */
    private _onDataRetrieved(availableDataSourceFields: string[], filters?: IDataFilterResult[], pageNumber?: number, resultPage?: IResultPageInfo, totalCount?: number) {
        this._currentDataResultsSourceData.availableFieldsFromResults = availableDataSourceFields;
        this._currentDataResultsSourceData.resultPage = resultPage;
        this._currentDataResultsSourceData.totalCount = totalCount;
        this.currentPageNumber = pageNumber;

        // Set the available filters from the data source 
        if (filters) {
            this._currentDataResultsSourceData.availablefilters = filters;
        }

        // Check if the Web part is connected to a data vertical
        if (this._verticalsConnectionSourceData && this.properties.selectedVerticalKeys.length > 0) {
            const verticalData = DynamicPropertyHelper.tryGetValueSafe(this._verticalsConnectionSourceData);

            // For edit mode only, we want to see the data
            if (verticalData && this.properties.selectedVerticalKeys.indexOf(verticalData.selectedVertical?.key) === -1 && this.displayMode === DisplayMode.Read) {

                // If the current selected vertical is not the one configured for this Web Part, we reset
                // the data soure information since we don't want to expose them to consumers
                this._currentDataResultsSourceData = {
                    availableFieldsFromResults: [],
                    availablefilters: []
                };
            }
        }

        // Notify dynamic data consumers data have changed
        if (this.properties.allowWebPartConnections && this.context && this.context.dynamicDataSourceManager && !this.context.dynamicDataSourceManager.isDisposed) {
            this.context.dynamicDataSourceManager.notifyPropertyChanged(ComponentType.SearchResults);
        }

        // Extra call to refresh the property pane in the case where data sources rely on results fields in there configuration (ex: ODataDataSource)
        if (this.context && this.context.propertyPane) {
            this.context.propertyPane.refresh();
        }
    }

    private _onDataLoadingChanged(isLoading: boolean): void {
        if (this._currentDataResultsSourceData.isLoading === isLoading) {
            return;
        }

        this._currentDataResultsSourceData.isLoading = isLoading;

        if (this.properties.allowWebPartConnections && this.context?.dynamicDataSourceManager && !this.context.dynamicDataSourceManager.isDisposed) {
            this.context.dynamicDataSourceManager.notifyPropertyChanged(ComponentType.SearchResults);
        }
    }

    /**
     * Handler when an item is selected in the results 
     * @param currentSelectedItems the current selected items
     */
    private _onItemSelected(currentSelectedItems: { [key: string]: any }[]) {

        this._currentDataResultsSourceData.selectedItems = cloneDeep(currentSelectedItems);

        // Notify dynamic data consumers data have changed.
        // Selection changes can occur while the web part is being torn down, so guard against a missing
        // or disposed context/dynamicDataSourceManager (same pattern as _onDataRetrieved).
        if (this.properties.allowWebPartConnections && this.context?.dynamicDataSourceManager && !this.context.dynamicDataSourceManager.isDisposed) {
            this.context.dynamicDataSourceManager.notifyPropertyChanged(DynamicDataProperties.AvailableFieldValuesFromResults);

            // Also notify consumers connected to the whole results source object so a connection to the
            // 'selectedItems' sub-property is refreshed when the selection changes (otherwise it stays empty).
            this.context.dynamicDataSourceManager.notifyPropertyChanged(ComponentType.SearchResults);
        }
    }

    /**
     * Handler when no results have been found
     */
    private _onNoResultsFound() {

        // Remarks: this is the same approach as implemented in function 'renderCompleted' - it may break, if Microsoft changes the page's DOM!
        const parentControlZone = this.getParentControlZone();
        if (parentControlZone) {
            if (this.properties.showBlankIfNoResult) {
                // Remove margin and padding to avoid extra space
                parentControlZone.setAttribute('style', 'margin:0px;padding:0px;');
            }
            else {
                parentControlZone.removeAttribute('style');
            }
        }
    }

    /**
     * Gets the list of selected properties from the data source, filtered to remove empty values.
     * Always recomputed (no caching) to reflect latest user changes immediately.
     */
    private getSelectedProperties(): string[] {
        // Different data sources expose the configured retrievable fields under different property names:
        // SharePoint Search uses 'selectedProperties', while Microsoft Search uses 'fields'. Fall back to
        // 'fields' so consumers (e.g. the Details List "Manage Columns" picker) are populated for both (issue #4825).
        const dataSourceProperties: any = this.dataSource?.properties || {};
        const selectedProperties: string[] = dataSourceProperties.selectedProperties || dataSourceProperties.fields || [];
        return selectedProperties.filter((p: string) => !!p);
    }

    private _updateTitleProperty(value: string) {
        const hadTitle = !!this.properties.title?.trim();
        this.properties.title = value;
        this.renderCompleted();
        if (this.properties.showTitle && hadTitle !== !!value.trim()) {
            this.context.propertyPane.refresh();
        }
    }

    private getTitleMoreLink(): JSX.Element | null {
        const hasTitle = !!this.properties.title?.trim();
        const linkText = this.properties.titleLinkText?.trim();
        const linkUrl = this.properties.titleLinkUrl?.trim();

        if (!this.properties.showTitle || !hasTitle || !linkText || !linkUrl) {
            return null;
        }

        // SharePoint/SPFx page navigation can intercept anchors rendered in the title area,
        // so use a button and handle navigation explicitly to preserve the configured tab behavior.
        return React.createElement('button', {
            type: 'button',
            className: commonStyles.linkButton,
            // Section-aware colors come from the SPFx theme variant, consumed by the SCSS via CSS variables
            style: {
                '--link': this._themeVariant?.semanticColors?.link,
                '--linkHovered': this._themeVariant?.semanticColors?.linkHovered
            } as React.CSSProperties,
            onClick: () => {
                this.navigateToTitleLink(linkUrl, this.properties.titleLinkOpenInNewTab);
            },
        }, linkText);
    }

    private navigateToTitleLink(linkUrl: string, openInNewTab: boolean): void {
        const resolvedUrl = this.resolveTitleLinkUrl(linkUrl);

        if (!resolvedUrl) {
            return;
        }

        if (openInNewTab) {
            window.open(resolvedUrl, '_blank', 'noopener,noreferrer');
            return;
        }

        // Allow SharePoint to intercept the click and do a soft navigation.
        const anchor = document.createElement('a');
        anchor.href = resolvedUrl;
        anchor.style.display = 'none';
        document.body.appendChild(anchor);
        anchor.click();
        document.body.removeChild(anchor);
    }

    private resolveTitleLinkUrl(linkUrl: string): string | null {
        try {
            const parsedUrl = new URL(linkUrl, window.location.href);

            if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
                Log.warn(LogSource, `Blocked navigation to disallowed title link URL scheme: ${parsedUrl.protocol}`);
                return null;
            }

            return parsedUrl.toString();
        } catch {
            Log.warn(LogSource, `Invalid title link URL: ${linkUrl}`);
            return null;
        }
    }

    /**
     * Subscribes to URL query string change events using SharePoint page router
     */
    private _handleQueryStringChange() {

        // To avoid pushState modification from many components on the page (ex: search box, etc.), 
        // only subscribe to query string changes if the connected source is either the searc queyr or explicit query string parameter
        if (/^(PageContext:SearchData:searchQuery)|(PageContext:UrlData:queryParameters)/.test(this.properties.queryText.reference)) {

            ((h) => {
                this._pushStateCallback = history.pushState;
                h.pushState = this.pushStateHandler.bind(this);
            })(window.history);
        }
    }

    private pushStateHandler(state, key, path) {

        this._pushStateCallback.apply(history, [state, key, path]);

        const source = DynamicPropertyHelper.tryGetSourceSafe(this.properties.queryText);

        if (source && source.id === ComponentType.PageEnvironment) {
            this.render();
        }
    }

    /**
     * Applies the sort from the configured query string parameter (missing or not allowed means the default sort).
     * A changed sort resets to page 1; callers that also bind the page read it from the URL afterwards.
     * @returns true when the current sort changed
     */
    private _applySortFromQueryString(): boolean {
        if (!this.dataSource || !this.properties.sorting.enableQueryString) {
            return false;
        }
        const sort = readSortFromUrl(globalThis.location.href, this.properties.sorting.queryStringParameter, this.dataSource.getSortableFields());
        const fieldName = sort?.field ?? null;
        const direction = sort?.direction ?? SortFieldDirection.Ascending;
        if (fieldName === this._currentSelectedSortFieldName && (!fieldName || direction === this._currentSelectedSortDirection)) {
            return false;
        }
        this._currentSelectedSortFieldName = fieldName;
        this._currentSelectedSortDirection = direction;
        this.currentPageNumber = 1;
        return true;
    }

    /**
     * Pushes the sort to the URL so it can be shared and the back button undoes it.
     * Uses `History.prototype` directly for the same reason as `_syncPageQueryString`.
     */
    private _pushSortQueryString(sortFieldName: string, sortDirection: SortFieldDirection): void {
        const url = buildSortUrl(globalThis.location.href, this.properties.sorting.queryStringParameter, sortFieldName, sortDirection);
        if (url) {
            History.prototype.pushState.call(globalThis.history, globalThis.history.state, globalThis.document.title, url);
        }
    }

    /**
     * Subscribes to browser navigation events to handle pagination (ex: ?page=2) and sort (ex: ?sort=Title:asc) with query string.
     * The listener is always attached so that toggling `paging.enableQueryString` from the property
     * pane does not require a full page refresh; the toggle is checked inside the handler instead.
     */
    private _handlePopState() {
        this._popStateHandler = () => {
            let shouldRender = this._applySortFromQueryString();
            if (this.properties.paging.enableQueryString) {
                const queryStringParams = UrlHelper.getQueryStringParams();
                const pageNumberFromQueryString = Number.parseInt(queryStringParams['page'], 10);
                // Missing or invalid `page` param (e.g. navigating back to the initial results URL)
                // should be treated as page 1, otherwise the web part stays on the previous page.
                const pageNumber = !Number.isNaN(pageNumberFromQueryString) && pageNumberFromQueryString > 0
                    ? pageNumberFromQueryString
                    : 1;
                if (this.currentPageNumber !== pageNumber) {
                    this.currentPageNumber = pageNumber;
                    shouldRender = true;
                }
            }

            if (shouldRender) {
                this.render();
            }
        };
        globalThis.addEventListener('popstate', this._popStateHandler);
    }

    private async initializeQueryModifiers(queryModifierConfiguration: IQueryModifierConfiguration[]): Promise<IQueryModifier[]> {

        const promises: Promise<IQueryModifier>[] = [];
        let selectedQueryModifier: IQueryModifier[] = [];

        queryModifierConfiguration.forEach(configuration => {
            if (configuration.enabled) {
                promises.push(this.getQueryModifierInstance(configuration.key, configuration.endWhenSuccessfull, this.availableCustomQueryModifierDefinitions));
            }
        });

        if (promises.length > 0) {
            selectedQueryModifier = await Promise.all(promises);
        } else {
            selectedQueryModifier = [];
        }

        return selectedQueryModifier;
    }

    /**
     * Gets the queryModifier provider instance according to the selected one
     * @param providerKey the selected queryModifier provider key
     * @param queryModifierDefinitions the available source definitions
     * @returns the queryModifier instance
     */
    private async getQueryModifierInstance(providerKey: string, endWhenSuccessfull: boolean, queryModifierDefinitions: IQueryModifierDefinition[]): Promise<IQueryModifier> {

        let queryModifier: IQueryModifier = undefined;
        let serviceKey: ServiceKey<IQueryModifier> = undefined;

        if (providerKey) {

            // Gets the registered service key according to the selected provider definition 
            const matchingDefinitions = queryModifierDefinitions.filter((provider) => { return provider.key === providerKey; });

            // Can only have one data source instance per key
            if (matchingDefinitions.length > 0) {
                serviceKey = matchingDefinitions[0].serviceKey;
            } else {
                // Case when the extensibility library is removed from the catalog or the configuration
                throw new Error(Text.format(commonStrings.General.Extensibility.QueryModifierDefinitionNotFound, providerKey));
            }


            return new Promise<IQueryModifier>((resolve, reject) => {

                const childServiceScope = ServiceScopeHelper.registerChildServices(this.webPartInstanceServiceScope, [
                    serviceKey
                ]);

                childServiceScope.whenFinished(async () => {
                    try {

                        queryModifier = childServiceScope.consume<IQueryModifier>(serviceKey);

                        // Verify a queryModifier is a valid QueryModifier
                        const isValidProvider = (providerInstance: IQueryModifier): providerInstance is BaseQueryModifier<any> => {
                            return (
                                (providerInstance as BaseQueryModifier<any>).getPropertyPaneGroupsConfiguration !== undefined &&
                                (providerInstance as BaseQueryModifier<any>).modifyQuery !== undefined &&
                                (providerInstance as BaseQueryModifier<any>).onPropertyUpdate !== undefined &&
                                (providerInstance as BaseQueryModifier<any>).onInit !== undefined
                            );
                        };


                        if (!isValidProvider(queryModifier)) {
                            reject(new Error(Text.format(commonStrings.General.Extensibility.InvalidQueryModifierInstance, providerKey)));
                            return;
                        }

                        // Initialize the queryModifier
                        if (queryModifier) {

                            queryModifier.properties = this.properties.queryModifierProperties;
                            queryModifier.context = this.context;
                            queryModifier.endWhenSuccessfull = endWhenSuccessfull;
                            await queryModifier.onInit();

                            resolve(queryModifier);
                        }
                    } catch (error) {
                        reject(error);
                    }
                });
            });
        }
    }
}