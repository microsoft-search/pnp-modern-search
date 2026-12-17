import * as React from 'react';
import { ISearchFiltersContainerProps } from './ISearchFiltersContainerProps';
import { TemplateRenderer } from '../../../controls/TemplateRenderer/TemplateRenderer';
import { ISearchFiltersContainerState } from './ISearchFiltersContainerState';
import { isEqual, cloneDeep, sortBy, flatten } from '@microsoft/sp-lodash-subset';
import { StyledWebPartTitle } from '../../../components/StyledWebPartTitle';
import * as webPartStrings from 'SearchFiltersWebPartStrings';
import * as commonStrings from 'CommonStrings';
import update from 'immutability-helper';
import {
    IDataFilterInternal,
    IDataFilterValueInternal,
    IDataFilterValueInfo,
    IDataFilterConfiguration,
    IDataFilterResult,
    IDataFilterResultValue,
    IDataFilter,
    FilterComparisonOperator,
    IDataFilterInfo,
    ExtensibilityConstants,
    FilterConditionOperator,
    LayoutRenderType
} from '@pnp/modern-search-extensibility';
import { ISearchFiltersTemplateContext } from '../../../models/common/ITemplateContext';
import type { IFilterValueWithDisplayLabel } from '../../../models/dynamicData/IDataFilterSourceData';
import { DisplayMode, Log } from '@microsoft/sp-core-library';
import { DataFilterHelper } from '../../../helpers/DataFilterHelper';
import { StringHelper } from '../../../helpers/StringHelper';
import { TaxonomyHelper } from '../../../helpers/TaxonomyHelper';
import { UrlHelper } from '../../../helpers/UrlHelper';
import { BuiltinFilterTemplates } from '../../../layouts/AvailableTemplates';
import { MessageBar, MessageBarType } from '@fluentui/react/lib/MessageBar';
import commonStyles from '../../../styles/Common.module.scss';
import { PeoplePickerDomainHelper } from '../../../helpers/PeoplePickerDomainHelper';
import type { IStaticPeopleFilterConfiguration, IStaticPeopleFilterEventInfo } from '../IStaticPeopleFilterConfiguration';

const DEEPLINK_QUERYSTRING_PARAM_BASE = 'f';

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
}

interface IFilterInternalWithWarning extends IDataFilterInternal {
    showParentInSelectionPill?: boolean;
    hierarchicalTerms?: IHierarchicalTerm[];
    ambiguousTermLabels?: string[];
    allowedEmailDomains?: string;
    domainSelectionRemoved?: boolean;
    showWarningMarker?: boolean;
    showLimitExceededWarning?: boolean;
    limitExceededWarningText?: string;
    showPeopleTemplateMappingWarning?: boolean;
    peopleTemplateMappingWarningText?: string;
    warningMessages?: string[];
    warningMarkerTooltipText?: string;
}

interface IHierarchicalTerm {
    id: string;
    name: string;
    label: string;
    parentId: string;
    pathOfTerm: string;
    children: IHierarchicalTerm[];
}

interface IUpdateDebugContext {
    eventId: number;
    source: string;
    filterName: string;
    startedAt: number;
    lastMarkAt: number;
}

interface IGraphUserEntity {
    displayName?: string;
    mail?: string;
    userPrincipalName?: string;
}

export default class SearchFiltersContainer extends React.Component<ISearchFiltersContainerProps, ISearchFiltersContainerState> {

    private readonly componentRef: React.RefObject<any>;

    /**
     * The URL query parameter name for this specific web part instance
     */
    private readonly deeplinkQueryStringParam: string;
    private _isUpdatingDeepLink: boolean = false;
    private _lastProcessedDeepLink: string = '';
    private _pendingDeepLink: boolean = false;
    private _lastWarnedMissingKqlDeepLink: string = '';
    private _lastWarnedAmbiguousLegacyDeepLink: string | null = null;
    private _nextUpdateDebugEventId: number = 0;
    private _skipNextUiRefreshFromLocalSelection: boolean = false;
    private readonly _enableUpdateDebugLogging: boolean = false;
    private readonly _peopleDisplayNameByValue: Map<string, string> = new Map<string, string>();
    private readonly _peopleDisplayNameByName: Map<string, string> = new Map<string, string>();
    private readonly _resolvedDisplayNameCache: Map<string, string> = new Map<string, string>();
    private readonly _hierarchyCacheByFilterKey: Map<string, IHierarchicalTerm[]> = new Map<string, IHierarchicalTerm[]>();
    private readonly _prunedHierarchyCacheBySelectionKey: Map<string, IHierarchicalTerm[]> = new Map<string, IHierarchicalTerm[]>();
    private _deferredSubmittedUpdateTimer: ReturnType<typeof setTimeout> | null = null;
    private _busyHideTimer: ReturnType<typeof setTimeout> | null = null;
    private _busyWatchdogTimer: ReturnType<typeof setTimeout> | null = null;
    private _busyPrimeTimer: ReturnType<typeof setTimeout> | null = null;
    private _busyCursorAutoHideTimer: ReturnType<typeof setTimeout> | null = null;
    private _isMounted: boolean = false;
    private _hasAttemptedPeopleDisplayNameLookup: boolean = false;
    private _busyStartedAt: number = 0;
    private _latestDeferredSubmittedFilters: IDataFilter[] | null = null;
    private _filterUpdateVersion: number = 0;
    private static readonly _DISPLAY_NAME_CACHE_LIMIT = 5000;
    private static readonly _HIERARCHY_CACHE_LIMIT = 64;
    private static readonly _PRUNED_HIERARCHY_CACHE_LIMIT = 256;
    private static readonly _MIN_BUSY_VISIBLE_MS = 200;
    private static readonly _STATIC_PEOPLE_BUSY_VISIBLE_MS = 3000;
    private static readonly _MAX_BUSY_DURATION_MS = 10000;
    private static readonly _BUSY_PRIME_TIMEOUT_MS = 1500;
    private static readonly _GLOBAL_BUSY_CURSOR_STYLE_ID = 'pnp-modern-search-busy-cursor-style';
    private static readonly _GRAPH_PAGE_SIZE = 200;
    private static readonly _MAX_INITIAL_GRAPH_USERS = 2000;
    private static _tenantPeopleDisplayNameCache: Map<string, string> | null = null;
    private static _tenantPeopleDisplayNameLoadingPromise: Promise<Map<string, string>> | null = null;

    private static setTenantPeopleDisplayNameCache(cache: Map<string, string> | null): void {
        SearchFiltersContainer._tenantPeopleDisplayNameCache = cache;
    }

    private static setTenantPeopleDisplayNameLoadingPromise(promise: Promise<Map<string, string>> | null): void {
        SearchFiltersContainer._tenantPeopleDisplayNameLoadingPromise = promise;
    }

    public constructor(props: ISearchFiltersContainerProps) {

        super(props);

        // Create instance-specific query parameter to avoid conflicts between multiple filter web parts
        this.deeplinkQueryStringParam = `${DEEPLINK_QUERYSTRING_PARAM_BASE}_${this.props.instanceId}`;

        this.state = {
            currentUiFilters: [],
            submittedFilters: [],
            isUpdatingResults: false,
            activeBusyFilterName: undefined
        };

        this.componentRef = React.createRef();
    }

    private readonly buildHierarchy = (allTerms: any[]): IHierarchicalTerm[] => {
        const termMap = new Map<string, IHierarchicalTerm>();
        const rootTerms: IHierarchicalTerm[] = [];

        allTerms.forEach(term => {
            const path = term.PathOfTerm || term.Name;
            const rawTermLabel = term.Labels?._Child_Items_?.length > 0
                ? term.Labels._Child_Items_[0].Value
                : term.Name;
            const termObj: IHierarchicalTerm = {
                id: term.Id,
                name: term.Name,
                label: this.resolveFilterDisplayName(rawTermLabel, term.Name),
                parentId: term.ParentId,
                pathOfTerm: path,
                children: []
            };
            termMap.set(path, termObj);
        });

        termMap.forEach(termObj => {
            const pathParts = termObj.pathOfTerm.split(';');

            if (pathParts.length > 1) {
                const parentPath = pathParts.slice(0, -1).join(';');
                const parent = termMap.get(parentPath);

                if (parent) {
                    parent.children.push(termObj);
                } else {
                    rootTerms.push(termObj);
                }
            } else {
                rootTerms.push(termObj);
            }
        });

        return rootTerms;
    }

    private readonly pruneHierarchy = (terms: IHierarchicalTerm[], resultGuids: Set<string>, selectedGuids: Set<string>, selectedLabels: Set<string>, isZeroResultResponse: boolean = false): IHierarchicalTerm[] => {
        return terms.reduce((visibleTerms: IHierarchicalTerm[], term) => {
            const children = this.pruneHierarchy(term.children || [], resultGuids, selectedGuids, selectedLabels, isZeroResultResponse);
            const termGuid = TaxonomyHelper.normalizeGuid(TaxonomyHelper.extractGuidFromTermId(term.id));
            const isSelectedByGuid = selectedGuids.has(termGuid);

            // GUID-less selections (e.g. plain label refinement values) are matched by label,
            // consistent with the label matching rules used by FilterHierarchicalComponent.
            // Label matching only applies to the zero-result branch: in the non-empty branch
            // an empty pruned result falls back to the full hierarchy, which remains the
            // intended behavior for refiners that supply plain label values.
            const isSelectedByLabel = isZeroResultResponse
                && selectedLabels.size > 0
                && selectedLabels.has(this.normalizeTermLabel(term.label));

            // When hideNodesNotInDataSet is enabled and we have a zero-result response,
            // only keep nodes that are explicitly selected, plus their ancestor path
            // (children.length > 0 after pruning means a descendant is selected).
            // This prevents showing the full hierarchy when search returns no results
            // while retaining selected terms so they can be cleared.
            const keepTerm = isZeroResultResponse
                ? (isSelectedByGuid || isSelectedByLabel || children.length > 0)
                : (resultGuids.has(termGuid) || isSelectedByGuid || children.length > 0);

            if (keepTerm) {
                visibleTerms.push({
                    ...term,
                    children
                });
            }

            return visibleTerms;
        }, []);
    }

    private normalizeTermLabel(label: string): string {
        return TaxonomyHelper.resolveHierarchyLabel(label).toLowerCase();
    }

    private getAmbiguousTermLabels(terms: IHierarchicalTerm[]): string[] {
        const seen = new Set<string>();
        const duplicates = new Set<string>();
        const visit = (nodes: IHierarchicalTerm[]): void => {
            nodes.forEach(term => {
                const label = this.normalizeTermLabel(term.label);
                if (seen.has(label)) duplicates.add(label);
                seen.add(label);
                visit(term.children);
            });
        };
        visit(terms);
        return Array.from(duplicates);
    }

    private readonly buildLabelSetFromFilterValues = (filterValues: Array<{ name?: string; value?: string }>): Set<string> => {
        const labelSet = new Set<string>();

        // Names covered by GUID-backed values in the same selection set: parent selections emit
        // GPP/GP0 tokens plus a plain-label companion value with the same name, which must not
        // be treated as a genuine label-only selection (it would retain unrelated same-named terms)
        const guidBackedNames = new Set<string>();
        (filterValues || []).forEach(filterValue => {
            if (filterValue?.value && TaxonomyHelper.extractGuidsFromFilterValue(filterValue.value).length > 0) {
                const normalizedName = this.normalizeTermLabel(filterValue.name || '');
                if (normalizedName) {
                    guidBackedNames.add(normalizedName);
                }
            }
        });

        const addLabel = (label: string): void => {
            const normalizedLabel = this.normalizeTermLabel(label);
            if (normalizedLabel && !guidBackedNames.has(normalizedLabel)) {
                labelSet.add(normalizedLabel);
            }
        };

        (filterValues || []).forEach(filterValue => {
            if (!filterValue) {
                return;
            }

            // GUID-backed values are matched by GUID only: extracting their display labels
            // would also retain distinct terms that share the same label
            if (filterValue.value && TaxonomyHelper.extractGuidsFromFilterValue(filterValue.value).length > 0) {
                return;
            }

            if (filterValue.name) {
                addLabel(filterValue.name);
            }

            if (filterValue.value) {
                addLabel(filterValue.value.trim().replace(/^"(.*)"$/, '$1'));

                const decodedValue = TaxonomyHelper.decodeHexString(filterValue.value);
                if (decodedValue) {
                    addLabel(decodedValue);
                }
            }
        });

        return labelSet;
    }

    private readonly getLabelSetSignature = (labelSet: Set<string>): string => {
        // JSON serialization avoids ambiguity between e.g. {'a,b'} and {'a','b'}
        // that a plain comma join would produce
        return JSON.stringify(Array.from(labelSet.values()).sort((left, right) => left.localeCompare(right)));
    }

    private readonly buildGuidSetFromFilterValues = (filterValues: Array<{ value: string }>): Set<string> => {
        const guidSet = new Set<string>();

        (filterValues || []).forEach(filterValue => {
            if (!filterValue?.value) {
                return;
            }

            TaxonomyHelper.extractGuidsFromFilterValue(filterValue.value).forEach(guid => guidSet.add(guid));
        });

        return guidSet;
    }

    private extractReadableLabelFromString(value: string): string {
        const cleanedValue = TaxonomyHelper.normalizeReadableLabelCandidate(value);
        if (!cleanedValue) {
            return '';
        }

        const taxonomyLabel = TaxonomyHelper.extractTaxonomyLabel(cleanedValue);
        if (taxonomyLabel) {
            return taxonomyLabel;
        }

        const claimsLabel = TaxonomyHelper.extractClaimsLabel(cleanedValue);
        if (claimsLabel) {
            return claimsLabel;
        }

        if (TaxonomyHelper.isReadablePlainLabel(cleanedValue)) {
            return cleanedValue;
        }

        if (TaxonomyHelper.isReadablePlainLabelWithPipe(cleanedValue)) {
            return cleanedValue;
        }

        const personLikeLabel = TaxonomyHelper.extractPersonLikeLabel(cleanedValue);
        if (personLikeLabel) {
            return personLikeLabel;
        }

        const preferredPipeSegment = cleanedValue
            .split('|')
            .map(part => part.trim())
            .filter(Boolean)
            .find(part => !!TaxonomyHelper.extractPersonLikeLabel(part))
            || TaxonomyHelper.extractFirstReadablePipeSegment(cleanedValue);
        if (preferredPipeSegment) {
            return preferredPipeSegment;
        }

        const emailLikeLabel = TaxonomyHelper.extractEmailLikeLabel(cleanedValue);
        if (emailLikeLabel) {
            return emailLikeLabel;
        }

        const firstReadablePipeSegment = TaxonomyHelper.extractFirstReadablePipeSegment(cleanedValue);
        if (firstReadablePipeSegment) {
            return firstReadablePipeSegment;
        }

        return '';
    }

    private normalizeDisplayCacheKey(value: string): string {
        return `${value ?? ''}`.trim().toLowerCase();
    }

    private setDisplayNameCacheEntry(cache: Map<string, string>, key: string, label: string): void {
        if (!key || !label) {
            return;
        }

        if (cache.size >= SearchFiltersContainer._DISPLAY_NAME_CACHE_LIMIT) {
            cache.clear();
        }

        cache.set(key, label);
    }

    private getDisplayLabelQuality(label: string): number {
        const cleanedLabel = TaxonomyHelper.normalizeReadableLabelCandidate(label);
        if (!cleanedLabel) {
            return 0;
        }

        if (TaxonomyHelper.extractPersonLikeLabel(cleanedLabel)) {
            return 4;
        }

        if (TaxonomyHelper.isReadablePlainLabel(cleanedLabel) && !TaxonomyHelper.extractEmailLikeLabel(cleanedLabel)) {
            return 3;
        }

        if (TaxonomyHelper.isReadablePlainLabelWithPipe(cleanedLabel)) {
            return 4;
        }

        const preferredPipeSegment = cleanedLabel
            .split('|')
            .map(part => part.trim())
            .filter(Boolean)
            .find(part => !!TaxonomyHelper.extractPersonLikeLabel(part))
            || TaxonomyHelper.extractFirstReadablePipeSegment(cleanedLabel);

        if (preferredPipeSegment) {
            const normalizedPipeSegment = preferredPipeSegment.toLowerCase();
            const looksLikeClaimsPrefix = normalizedPipeSegment.startsWith('i:0#');
            const looksLikeEmail = !!TaxonomyHelper.extractEmailLikeLabel(preferredPipeSegment);

            if (!looksLikeClaimsPrefix && !looksLikeEmail) {
                return 2;
            }
        }

        if (TaxonomyHelper.extractClaimsLabel(cleanedLabel) || TaxonomyHelper.extractEmailLikeLabel(cleanedLabel)) {
            return 1;
        }

        return 1;
    }

    private getPreferredDisplayLabel(primaryLabel: string, candidateLabel: string): string {
        if (!candidateLabel) {
            return primaryLabel;
        }

        if (!primaryLabel) {
            return candidateLabel;
        }

        const normalizedPrimary = TaxonomyHelper.normalizeReadableLabelCandidate(primaryLabel).toLowerCase();
        const normalizedCandidate = TaxonomyHelper.normalizeReadableLabelCandidate(candidateLabel).toLowerCase();

        if (normalizedPrimary === normalizedCandidate) {
            return primaryLabel;
        }

        const primaryQuality = this.getDisplayLabelQuality(primaryLabel);
        const candidateQuality = this.getDisplayLabelQuality(candidateLabel);

        if (candidateQuality > primaryQuality) {
            return candidateLabel;
        }

        return primaryLabel;
    }

    private setPreferredDisplayNameCacheEntry(cache: Map<string, string>, key: string, label: string): void {
        if (!key || !label) {
            return;
        }

        const existingLabel = cache.get(key);
        const preferredLabel = this.getPreferredDisplayLabel(existingLabel, label);

        this.setDisplayNameCacheEntry(cache, key, preferredLabel);
    }

    private setLimitedCacheEntry<T>(cache: Map<string, T>, key: string, value: T, limit: number): void {
        if (!key) {
            return;
        }

        if (cache.size >= limit) {
            cache.clear();
        }

        cache.set(key, value);
    }

    private hasPeopleTemplateConfigured(filtersConfiguration: IDataFilterConfiguration[] = this.props.filtersConfiguration): boolean {
        return (filtersConfiguration || []).some(filter => filter.selectedTemplate === BuiltinFilterTemplates.People);
    }

    private applyTenantPeopleDisplayNameCache(cache: Map<string, string>): boolean {
        let cacheChanged = false;

        cache.forEach((displayName, normalizedIdentity) => {
            if (!displayName || !normalizedIdentity) {
                return;
            }

            if (this._peopleDisplayNameByValue.get(normalizedIdentity) !== displayName) {
                this.setDisplayNameCacheEntry(this._peopleDisplayNameByValue, normalizedIdentity, displayName);
                cacheChanged = true;
            }

            if (this._peopleDisplayNameByName.get(normalizedIdentity) !== displayName) {
                this.setDisplayNameCacheEntry(this._peopleDisplayNameByName, normalizedIdentity, displayName);
                cacheChanged = true;
            }
        });

        if (cacheChanged) {
            this._resolvedDisplayNameCache.clear();
        }

        return cacheChanged;
    }

    private async loadTenantPeopleDisplayNameCache(): Promise<Map<string, string>> {
        const msGraphClientFactory = this.props.context?.msGraphClientFactory;
        if (!msGraphClientFactory) {
            return new Map<string, string>();
        }

        const client = await msGraphClientFactory.getClient('3');
        const displayNameCache = new Map<string, string>();
        let users: IGraphUserEntity[] = [];
        let response = await client
            .api('/users')
            .version('v1.0')
            .select('displayName,mail,userPrincipalName')
            .top(SearchFiltersContainer._GRAPH_PAGE_SIZE)
            .get() as { value?: IGraphUserEntity[]; '@odata.nextLink'?: string };

        users = users.concat(Array.isArray(response?.value) ? response.value : []);
        if (users.length > SearchFiltersContainer._MAX_INITIAL_GRAPH_USERS) {
            users = users.slice(0, SearchFiltersContainer._MAX_INITIAL_GRAPH_USERS);
        }

        let nextLink = response?.['@odata.nextLink'];
        let pageCount = 1;

        while (nextLink && pageCount < 100 && users.length < SearchFiltersContainer._MAX_INITIAL_GRAPH_USERS) {
            response = await client.api(nextLink).get() as { value?: IGraphUserEntity[]; '@odata.nextLink'?: string };
            users = users.concat(Array.isArray(response?.value) ? response.value : []);

            if (users.length > SearchFiltersContainer._MAX_INITIAL_GRAPH_USERS) {
                users = users.slice(0, SearchFiltersContainer._MAX_INITIAL_GRAPH_USERS);
            }

            nextLink = response?.['@odata.nextLink'];
            pageCount++;
        }

        users.forEach(user => {
            const displayName = `${user.displayName || ''}`.trim();
            if (!displayName) {
                return;
            }

            const normalizedMail = this.normalizeDisplayCacheKey(user.mail);
            const normalizedUserPrincipalName = this.normalizeDisplayCacheKey(user.userPrincipalName);

            if (normalizedMail) {
                displayNameCache.set(normalizedMail, displayName);
            }

            if (normalizedUserPrincipalName) {
                displayNameCache.set(normalizedUserPrincipalName, displayName);
            }
        });

        return displayNameCache;
    }

    private async ensurePeopleDisplayNameCacheLoaded(): Promise<void> {
        if (this._hasAttemptedPeopleDisplayNameLookup || !this.hasPeopleTemplateConfigured()) {
            return;
        }

        this._hasAttemptedPeopleDisplayNameLookup = true;

        const existingCache = SearchFiltersContainer._tenantPeopleDisplayNameCache;
        if (existingCache) {
            const cacheChanged = this.applyTenantPeopleDisplayNameCache(existingCache);
            if (cacheChanged && this._isMounted) {
                this.getFiltersToDisplay(this.props.availableFilters, this.state.currentUiFilters, this.props.filtersConfiguration);
            }
            return;
        }

        const loadingPromise = SearchFiltersContainer._tenantPeopleDisplayNameLoadingPromise ?? this.loadTenantPeopleDisplayNameCache();
        SearchFiltersContainer.setTenantPeopleDisplayNameLoadingPromise(loadingPromise);

        try {
            const tenantPeopleDisplayNameCache = await loadingPromise;
            SearchFiltersContainer.setTenantPeopleDisplayNameCache(tenantPeopleDisplayNameCache);

            const cacheChanged = this.applyTenantPeopleDisplayNameCache(tenantPeopleDisplayNameCache);
            if (cacheChanged && this._isMounted) {
                this.getFiltersToDisplay(this.props.availableFilters, this.state.currentUiFilters, this.props.filtersConfiguration);
            }
        } catch {
            // Ignore People display-name lookup failures and keep raw identities.
        } finally {
            if (SearchFiltersContainer._tenantPeopleDisplayNameLoadingPromise === loadingPromise) {
                SearchFiltersContainer.setTenantPeopleDisplayNameLoadingPromise(null);
            }
        }
    }

    private getHierarchyCacheKey(filterName: string, termSetId: string, termGroupId: string): string {
        return `${filterName}::${termSetId}::${termGroupId}`;
    }

    private getGuidSetSignature(guidSet: Set<string>): string {
        return Array.from(guidSet.values()).sort((left, right) => left.localeCompare(right)).join(',');
    }

    private queueDeferredSubmittedFiltersUpdate(submittedFilters: IDataFilter[], sourceFilterName?: string): void {
        const filterUpdateVersion = this._filterUpdateVersion;
        this._latestDeferredSubmittedFilters = submittedFilters;

        this.beginResultsUpdate(sourceFilterName);

        if (this._deferredSubmittedUpdateTimer) {
            clearTimeout(this._deferredSubmittedUpdateTimer);
        }

        this._deferredSubmittedUpdateTimer = setTimeout(() => {
            if (filterUpdateVersion !== this._filterUpdateVersion) {
                return;
            }

            const filtersToUpdate = this._latestDeferredSubmittedFilters;

            this._deferredSubmittedUpdateTimer = null;
            this._latestDeferredSubmittedFilters = null;

            if (!filtersToUpdate) {
                return;
            }

            this.props.onUpdateFilters(filtersToUpdate);
            this.setFiltersDeepLink(filtersToUpdate);
        }, 0);
    }

    private beginResultsUpdate(sourceFilterName?: string, onReady?: () => void): void {
        const filterUpdateVersion = this._filterUpdateVersion;
        if (this._busyHideTimer) {
            clearTimeout(this._busyHideTimer);
            this._busyHideTimer = null;
        }

        if (this._busyCursorAutoHideTimer) {
            clearTimeout(this._busyCursorAutoHideTimer);
            this._busyCursorAutoHideTimer = null;
        }

        if (this._busyWatchdogTimer) {
            clearTimeout(this._busyWatchdogTimer);
            this._busyWatchdogTimer = null;
        }

        if (this._busyPrimeTimer) {
            clearTimeout(this._busyPrimeTimer);
            this._busyPrimeTimer = null;
        }

        this._busyStartedAt = performance.now();
        this.setBusyCursor(true);

        this.scheduleBusyWatchdog();

        if (this.isStaticPeopleFilter(sourceFilterName)) {
            this._busyCursorAutoHideTimer = setTimeout(() => {
                this._busyCursorAutoHideTimer = null;

                if (this._isMounted && this.state.isUpdatingResults) {
                    this.setBusyCursor(false);
                }
            }, SearchFiltersContainer._STATIC_PEOPLE_BUSY_VISIBLE_MS);
        }

        this.setState(prevState => ({
            isUpdatingResults: true,
            activeBusyFilterName: sourceFilterName || prevState.activeBusyFilterName
        }), () => {
            if (!onReady || filterUpdateVersion !== this._filterUpdateVersion) {
                return;
            }

            if (typeof globalThis.requestAnimationFrame === 'function') {
                globalThis.requestAnimationFrame(() => {
                    if (filterUpdateVersion === this._filterUpdateVersion) {
                        onReady();
                    }
                });
                return;
            }

            setTimeout(() => {
                if (filterUpdateVersion === this._filterUpdateVersion) {
                    onReady();
                }
            }, 0);
        });
    }

    private setBusyCursor(isBusy: boolean): void {
        if (this.componentRef?.current) {
            this.componentRef.current.style.cursor = isBusy ? 'progress' : '';
        }

        if (globalThis?.document?.documentElement) {
            if (isBusy) {
                globalThis.document.documentElement.style.setProperty('cursor', 'progress', 'important');
            } else {
                globalThis.document.documentElement.style.removeProperty('cursor');
            }
        }

        if (globalThis?.document?.body) {
            if (isBusy) {
                globalThis.document.body.style.setProperty('cursor', 'progress', 'important');
            } else {
                globalThis.document.body.style.removeProperty('cursor');
            }
        }

        this.setGlobalBusyCursorStyle(isBusy);
    }

    private setGlobalBusyCursorStyle(isBusy: boolean): void {
        if (!globalThis?.document) {
            return;
        }

        const styleId = SearchFiltersContainer._GLOBAL_BUSY_CURSOR_STYLE_ID;
        const existingStyle = globalThis.document.getElementById(styleId);

        if (isBusy) {
            if (existingStyle) {
                return;
            }

            const styleElement = globalThis.document.createElement('style');
            styleElement.id = styleId;
            styleElement.textContent = '* { cursor: progress !important; }';
            globalThis.document.head.appendChild(styleElement);
            return;
        }

        if (existingStyle) {
            existingStyle.remove();
        }
    }

    private shouldPrimeBusyCursorFromInteraction(target: EventTarget | null): boolean {
        if (!(target instanceof Element)) {
            return false;
        }

        return !!target.closest('pnp-filtercheckbox, pnp-filtercheckboxlist, pnp-filtercombobox, pnp-filtersearchbox, pnp-filtermultiselect, pnp-filteroperator, pnp-filterdaterange, pnp-filterdateinterval, pnp-filterhierarchical, pnp-peoplefilter');
    }

    private readonly primeBusyCursorFromInteraction = (event: React.PointerEvent<HTMLDivElement>): void => {
        if (this.state.isUpdatingResults) {
            return;
        }

        if (!this.shouldPrimeBusyCursorFromInteraction(event.target)) {
            return;
        }

        this.setBusyCursor(true);

        if (this._busyPrimeTimer) {
            clearTimeout(this._busyPrimeTimer);
        }

        this._busyPrimeTimer = setTimeout(() => {
            this._busyPrimeTimer = null;

            if (!this.state.isUpdatingResults) {
                this.setBusyCursor(false);
            }
        }, SearchFiltersContainer._BUSY_PRIME_TIMEOUT_MS);
    }

    private scheduleBusyWatchdog(): void {
        if (this._busyWatchdogTimer) {
            clearTimeout(this._busyWatchdogTimer);
        }
        const remaining = SearchFiltersContainer._MAX_BUSY_DURATION_MS - (performance.now() - this._busyStartedAt);
        this._busyWatchdogTimer = setTimeout(() => {
            this._busyWatchdogTimer = null;
            if (this.state.isUpdatingResults) {
                this.endResultsUpdate();
            }
        }, Math.max(0, remaining));
    }

    private endResultsUpdate(): void {
        const elapsed = performance.now() - this._busyStartedAt;
        const remaining = SearchFiltersContainer._MIN_BUSY_VISIBLE_MS - elapsed;

        if (this._busyCursorAutoHideTimer) {
            clearTimeout(this._busyCursorAutoHideTimer);
            this._busyCursorAutoHideTimer = null;
        }

        if (this._busyHideTimer) {
            clearTimeout(this._busyHideTimer);
        }

        if (this._busyWatchdogTimer) {
            clearTimeout(this._busyWatchdogTimer);
            this._busyWatchdogTimer = null;
        }

        this._busyHideTimer = setTimeout(() => {
            this._busyHideTimer = null;
            this.setBusyCursor(false);
            this.setState({
                isUpdatingResults: false,
                activeBusyFilterName: undefined
            });
        }, Math.max(0, remaining));
    }

    private warmPeopleDisplayNameCache(name: string, value: string): void {
        const resolvedLabel = this.resolveFilterDisplayName(name, value);
        if (!resolvedLabel) {
            return;
        }

        const normalizedValueKey = this.normalizeDisplayCacheKey(value);
        const normalizedNameKey = this.normalizeDisplayCacheKey(name);

        if (normalizedValueKey) {
            this.setPreferredDisplayNameCacheEntry(this._peopleDisplayNameByValue, normalizedValueKey, resolvedLabel);
        }

        if (normalizedNameKey) {
            this.setPreferredDisplayNameCacheEntry(this._peopleDisplayNameByName, normalizedNameKey, resolvedLabel);
        }
    }

    private warmPeopleDisplayNameCacheFromValues(values: Array<{ name?: string; value?: string }>): void {
        (values || []).forEach(item => {
            this.warmPeopleDisplayNameCache(`${item?.name ?? ''}`, `${item?.value ?? ''}`);
        });
    }

    private shouldPreferPeopleValueDisplayName(rawName: string, rawValue: string, selectedTemplate?: string): boolean {
        if (selectedTemplate !== BuiltinFilterTemplates.People) {
            return false;
        }

        const preferredValueLabel = this.extractPreferredPeopleValueDisplayName(rawValue);
        if (!preferredValueLabel) {
            return false;
        }

        const readableRawName = this.extractReadableLabelFromString(rawName);
        const normalizedPreferredValueLabel = TaxonomyHelper.normalizeReadableLabelCandidate(preferredValueLabel).toLowerCase();
        const normalizedReadableRawName = TaxonomyHelper.normalizeReadableLabelCandidate(readableRawName).toLowerCase();
        const rawNameCandidates = [rawName, TaxonomyHelper.decodeHexString(rawName)]
            .map(candidate => TaxonomyHelper.normalizeReadableLabelCandidate(candidate))
            .filter(Boolean);
        const rawNameLooksLikeIdentityToken = rawNameCandidates.some(candidate => {
            const emailLabel = TaxonomyHelper.extractEmailLikeLabel(candidate);
            return (emailLabel && emailLabel.toLowerCase() === candidate.toLowerCase())
                || !!TaxonomyHelper.extractClaimsLabel(candidate);
        });

        return rawNameLooksLikeIdentityToken || normalizedPreferredValueLabel !== normalizedReadableRawName;
    }

    private extractPreferredPeopleValueDisplayName(rawValue: string): string {
        const preferredDisplayLabel = TaxonomyHelper.extractPreferredPeopleDisplayLabel(rawValue);
        if (preferredDisplayLabel) {
            return preferredDisplayLabel;
        }

        const cleanedValue = TaxonomyHelper.normalizeReadableLabelCandidate(rawValue);
        const decodedValue = TaxonomyHelper.decodeHexString(cleanedValue);

        const readableCleanedValue = this.extractReadableLabelFromString(cleanedValue);
        if (readableCleanedValue) {
            return readableCleanedValue;
        }

        return this.extractReadableLabelFromString(decodedValue);
    }

    private resolveFilterDisplayName(name: string, value: string, selectedTemplate?: string): string {
        const rawName = `${name ?? ''}`;
        const rawValue = `${value ?? ''}`;
        if (selectedTemplate === BuiltinFilterTemplates.Type && rawValue.startsWith('filetype:')) {
            return !rawName || rawName.toLowerCase() === rawValue.toLowerCase()
                ? rawValue.slice('filetype:'.length).toUpperCase()
                : rawName;
        }
        const normalizedRawNameKey = this.normalizeDisplayCacheKey(rawName);
        const normalizedRawValueKey = this.normalizeDisplayCacheKey(rawValue);
        const cacheKey = `${normalizedRawNameKey}::${normalizedRawValueKey}`;
        const readableRawName = this.extractReadableLabelFromString(rawName);
        const resolvedFromSharedCache = this._resolvedDisplayNameCache.get(cacheKey);
        if (resolvedFromSharedCache) {
            return resolvedFromSharedCache;
        }
        const resolvedFromPeopleValueCache = this.resolveDisplayNameFromPeopleCache('value', cacheKey, normalizedRawNameKey, normalizedRawValueKey, readableRawName);
        if (resolvedFromPeopleValueCache) {
            return resolvedFromPeopleValueCache;
        }
        const resolvedFromPeopleNameCache = this.resolveDisplayNameFromPeopleCache('name', cacheKey, normalizedRawNameKey, normalizedRawValueKey, readableRawName);
        if (resolvedFromPeopleNameCache) {
            return resolvedFromPeopleNameCache;
        }
        if (this.shouldPreferPeopleValueDisplayName(rawName, rawValue, selectedTemplate)) {
            const readableRawValue = this.extractPreferredPeopleValueDisplayName(rawValue);
            if (readableRawValue) {
                this.setDisplayNameCacheEntry(this._resolvedDisplayNameCache, cacheKey, readableRawValue);
                return readableRawValue;
            }

            const decodedValue = TaxonomyHelper.decodeHexString(rawValue);
            const readableDecodedValue = this.extractPreferredPeopleValueDisplayName(decodedValue);
            if (readableDecodedValue) {
                this.setDisplayNameCacheEntry(this._resolvedDisplayNameCache, cacheKey, readableDecodedValue);
                return readableDecodedValue;
            }
        }
        const decodedName = TaxonomyHelper.decodeHexString(rawName);
        const readableDecodedName = this.extractReadableLabelFromString(decodedName);
        const readableRawValue = this.extractReadableLabelFromString(rawValue);
        const decodedValue = TaxonomyHelper.decodeHexString(rawValue);
        const readableDecodedValue = this.extractReadableLabelFromString(decodedValue);
        const resolvedRawValue = TaxonomyHelper.resolveDisplayLabel(rawValue);

        const normalizedResolvedValue = this.normalizeDisplayCacheKey(resolvedRawValue);
        const normalizedRawName = this.normalizeDisplayCacheKey(rawName);
        if (normalizedResolvedValue
            && normalizedRawName
            && normalizedResolvedValue !== normalizedRawName
            && normalizedResolvedValue.includes(normalizedRawName)) {
            this.setDisplayNameCacheEntry(this._resolvedDisplayNameCache, cacheKey, resolvedRawValue);
            return resolvedRawValue;
        }

        let preferredResolvedLabel = '';
        const considerResolvedLabel = (candidateLabel: string): void => {
            preferredResolvedLabel = this.getPreferredDisplayLabel(preferredResolvedLabel, candidateLabel);
        };

        considerResolvedLabel(readableRawName);
        considerResolvedLabel(readableDecodedName);
        considerResolvedLabel(decodedName);
        considerResolvedLabel(readableRawValue);
        considerResolvedLabel(readableDecodedValue);
        considerResolvedLabel(resolvedRawValue);
        considerResolvedLabel(decodedValue);

        if (preferredResolvedLabel) {
            this.setDisplayNameCacheEntry(this._resolvedDisplayNameCache, cacheKey, preferredResolvedLabel);
            return preferredResolvedLabel;
        }

        const fallbackValue = rawName || rawValue;
        this.setDisplayNameCacheEntry(this._resolvedDisplayNameCache, cacheKey, fallbackValue);
        return fallbackValue;
    }

    /**
     * Resolves a display name from the people name caches. The 'value' source looks a person by
     * refinement value, the 'name' source looks a person by display name. When the preferred label
     * differs from the cached one, both caches are updated so later lookups agree.
     */
    private resolveDisplayNameFromPeopleCache(source: 'value' | 'name', cacheKey: string, normalizedNameKey: string, normalizedValueKey: string, readableRawName: string): string | undefined {
        const sourceCache = source === 'value' ? this._peopleDisplayNameByValue : this._peopleDisplayNameByName;
        const otherCache = source === 'value' ? this._peopleDisplayNameByName : this._peopleDisplayNameByValue;
        const sourceKey = source === 'value' ? normalizedValueKey : normalizedNameKey;
        const otherKey = source === 'value' ? normalizedNameKey : normalizedValueKey;
        const cachedLabel = sourceCache.get(sourceKey);
        if (!cachedLabel) {
            return undefined;
        }

        const preferredLabel = this.getPreferredDisplayLabel(cachedLabel, readableRawName);
        if (preferredLabel !== cachedLabel) {
            this.setPreferredDisplayNameCacheEntry(sourceCache, sourceKey, preferredLabel);
            this.setPreferredDisplayNameCacheEntry(otherCache, otherKey, preferredLabel);
        }

        this.setDisplayNameCacheEntry(this._resolvedDisplayNameCache, cacheKey, preferredLabel);
        return preferredLabel;
    }

    private isTaxonomyTokenDisplayValue(value: string): boolean {
        const normalizedValue = TaxonomyHelper.normalizeReadableLabelCandidate(value);
        return /^(?:GPP|GP0|L0)\|#/i.test(normalizedValue)
            || normalizedValue.startsWith('ǂǂ');
    }

    private readonly areFilterValuesEquivalent = (leftValue: string, rightValue: string): boolean => {
        if (!leftValue || !rightValue) {
            return false;
        }

        if (leftValue === rightValue) {
            return true;
        }

        // Fast path: for regular string refiners (most cases), skip expensive taxonomy GUID extraction.
        const isLeftTaxonomyLike = leftValue.includes('|#') || leftValue.includes('ǂǂ');
        const isRightTaxonomyLike = rightValue.includes('|#') || rightValue.includes('ǂǂ');

        if (!isLeftTaxonomyLike && !isRightTaxonomyLike) {
            return false;
        }

        const leftGuids = TaxonomyHelper.extractGuidsFromFilterValue(leftValue);
        const rightGuids = TaxonomyHelper.extractGuidsFromFilterValue(rightValue);

        if (leftGuids.length === 0 || rightGuids.length === 0) {
            return false;
        }

        return leftGuids.some(guid => rightGuids.includes(guid));
    }

    private areFilterValueCollectionsEquivalent(leftValues: string[], rightValues: string[]): boolean {
        if (leftValues.length !== rightValues.length) {
            return false;
        }

        const unmatchedRightValues = [...rightValues];
        return leftValues.every(leftValue => {
            const matchIndex = unmatchedRightValues.findIndex(rightValue => this.areFilterValuesEquivalent(leftValue, rightValue));
            if (matchIndex === -1) {
                return false;
            }

            unmatchedRightValues.splice(matchIndex, 1);
            return true;
        });
    }

    private formatLocalizedString(template: string, values: Array<string | number>): string {
        return values.reduce<string>((formattedValue, currentValue, index) => {
            return formattedValue.replace(`{${index}}`, currentValue.toString());
        }, template);
    }

    private createUpdateDebugContext(filterName: string, source: string, startedAt?: number): IUpdateDebugContext {
        const now = performance.now();

        return {
            eventId: ++this._nextUpdateDebugEventId,
            source,
            filterName,
            startedAt: typeof startedAt === 'number' ? startedAt : now,
            lastMarkAt: now
        };
    }

    private logUpdateStep(debugContext: IUpdateDebugContext, step: string, details?: Record<string, unknown>): void {
        const now = performance.now();

        const logPayload: Record<string, unknown> = {
            source: debugContext.source,
            filterName: debugContext.filterName,
            deltaMs: (now - debugContext.lastMarkAt).toFixed(1),
            totalMs: (now - debugContext.startedAt).toFixed(1),
            instanceId: this.props.instanceId
        };

        if (details) {
            Object.assign(logPayload, details);
        }

        console.info(`[PnP Modern Search][Search Filters][Update ${debugContext.eventId}] ${step}`, {
            ...logPayload
        });

        debugContext.lastMarkAt = now;
    }

    private getSelectedFilterUiContext(currentUiFilters: IDataFilterInternal[], availableFilter: IDataFilterResult, filterConfiguration: IHierarchicalFilterConfiguration): {
        selectedFilterIdx: number;
        selectedFilterValues: IDataFilterValueInternal[];
        selectedValueIndexByRaw: Map<string, number>;
    } {
        const selectedFilterIdx = currentUiFilters.findIndex(selectedFilter => selectedFilter.filterName === availableFilter.filterName);
        const selectedFilterValues = selectedFilterIdx === -1 ? [] : currentUiFilters[selectedFilterIdx].values;
        const selectedValueIndexByRaw = new Map<string, number>();

        if (filterConfiguration.selectedTemplate === BuiltinFilterTemplates.People) {
            this.warmPeopleDisplayNameCacheFromValues(availableFilter.values);
            this.warmPeopleDisplayNameCacheFromValues(selectedFilterValues);
        }

        selectedFilterValues.forEach((value, idx) => {
            selectedValueIndexByRaw.set(`${value.value}`, idx);
        });

        return {
            selectedFilterIdx,
            selectedFilterValues,
            selectedValueIndexByRaw
        };
    }

    private getZeroResultValues(currentUiFilters: IDataFilterInternal[], selectedFilterIdx: number, filterConfiguration: IDataFilterConfiguration): IDataFilterValueInternal[] {
        if (selectedFilterIdx === -1) {
            return [];
        }

        if (filterConfiguration.selectedTemplate === BuiltinFilterTemplates.Type) {
            const submittedValues = new Set(this.state.submittedFilters.filter(filter => filter.filterName === currentUiFilters[selectedFilterIdx].filterName)
                .flatMap(filter => filter.values.map(value => `${value.value}`)));
            return currentUiFilters[selectedFilterIdx].values
                .filter(value => value.selected || submittedValues.has(`${value.value}`))
                .map(value => ({ ...value, count: undefined }));
        }

        return currentUiFilters[selectedFilterIdx].values.map(value => {
            if (((value.selected || value.selectedOnce) && filterConfiguration.isMulti) || (value.selected && !filterConfiguration.isMulti)) {
                value.count = 0;
                return value;
            }

            return null;
        }).filter(Boolean);
    }

    private isTokenDisplayName(name?: string): boolean {
        if (!name) {
            return false;
        }

        return name.startsWith('GPP|#')
            || name.startsWith('GP0|#')
            || name.startsWith('L0|#')
            || name.startsWith('#ǂ')
            || name.startsWith('ǂ')
            || (name.startsWith('"') && name.includes('ǂǂ'));
    }

    private isLikelySingleUserValue(rawValue: string): boolean {
        const candidate = `${rawValue ?? ''}`.trim().replace(/^"+|"+$/g, '');
        if (!candidate) {
            return false;
        }

        // Multiple users packed into one value is a strong signal of an invalid People mapping.
        if (candidate.includes(';')) {
            return false;
        }

        if (/^i:0#.*\|[^|@\s]+@[^|@\s]+\.[^|@\s]+$/i.test(candidate)) {
            return true;
        }

        const emailParts = candidate.split('@');
        const hasEmailShape = emailParts.length === 2 && emailParts[0].length > 0 && emailParts[1].includes('.') && !candidate.includes(' ');
        if (hasEmailShape) {
            return true;
        }

        const displayNameParts = candidate.split(/\s+/).filter(Boolean);
        if (displayNameParts.length >= 2) {
            const allPartsLookLikeName = displayNameParts.every(part => {
                const normalized = part.replace(/[.'’-]/g, '');
                return normalized.length > 0 && /^[A-Za-zÀ-ÖØ-öø-ÿ]+$/.test(normalized);
            });

            if (allPartsLookLikeName) {
                return true;
            }
        }

        const readableLabel = this.extractReadableLabelFromString(candidate);
        if (readableLabel && readableLabel !== candidate) {
            return this.isLikelySingleUserValue(readableLabel);
        }

        return false;
    }

    private hasExplicitUserIdentitySignal(rawValue: string): boolean {
        const candidate = `${rawValue ?? ''}`.trim().replace(/^"+|"+$/g, '');
        if (!candidate) {
            return false;
        }

        const decodedCandidate = TaxonomyHelper.decodeHexString(candidate) || candidate;
        const normalizedCandidates = [candidate, decodedCandidate];

        const hasSignal = (value: string): boolean => {
            if (!value) {
                return false;
            }

            if (/i:0#\.[^|]*\|membership\|/i.test(value)) {
                return true;
            }

            if (/\|membership\|/i.test(value)) {
                return true;
            }

            if (value.startsWith('i:0#')) {
                return true;
            }

            if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/i.test(value)) {
                return true;
            }

            if (/(?:L0|GP0|GPP)\|#0?[0-9a-f-]{32,36}\|/i.test(value)) {
                return true;
            }

            if (/\|#0?[0-9a-f-]{32,36}\|/i.test(value)) {
                return true;
            }

            return false;
        };

        if (normalizedCandidates.some(value => hasSignal(value))) {
            return true;
        }

        return false;
    }

    private shouldShowPeopleTemplateMappingWarning(availableFilter: IDataFilterResult, selectedTemplate?: string): boolean {
        if (selectedTemplate === BuiltinFilterTemplates.StaticPeople) {
            return false;
        }

        const values = availableFilter?.values ?? [];
        if (values.length === 0) {
            return false;
        }

        let suspiciousCount = 0;
        let packedMultiValueCount = 0;
        let explicitIdentityCount = 0;
        let plainDisplayNameCount = 0;
        let nonIdentityCount = 0;

        values.forEach(value => {
            const rawName = `${value?.name ?? ''}`;
            const rawValue = `${value?.value ?? ''}`;
            const hasPackedMultiValue = rawName.includes(';') || rawValue.includes(';');

            if (hasPackedMultiValue) {
                packedMultiValueCount++;
                suspiciousCount++;
                return;
            }

            const hasExplicitIdentitySignal = this.hasExplicitUserIdentitySignal(rawName) || this.hasExplicitUserIdentitySignal(rawValue);
            if (hasExplicitIdentitySignal) {
                explicitIdentityCount++;
                return;
            }

            nonIdentityCount++;

            const looksLikeUser = this.isLikelySingleUserValue(rawName) || this.isLikelySingleUserValue(rawValue);
            if (looksLikeUser) {
                plainDisplayNameCount++;
                return;
            }

            if (!looksLikeUser) {
                suspiciousCount++;
            }
        });

        if (packedMultiValueCount > 0) {
            return true;
        }

        // If values look like plain person names but there are no identity-like tokens at all,
        // this is typically a display-name-only mapping instead of a Q_USER mapping.
        if (plainDisplayNameCount > 0 && explicitIdentityCount === 0) {
            return true;
        }

        // Any meaningful amount of non-identity values in a People template indicates mapping
        // away from Q_USER semantics.
        const nonIdentityThreshold = Math.max(1, Math.ceil(values.length * 0.2));
        if (nonIdentityCount >= nonIdentityThreshold) {
            return true;
        }

        // Mixed datasets can contain a few identity-like values. Still warn when the dominant
        // shape clearly looks like plain display names.
        const valueCount = values.length;
        const mostlyPlainDisplayNames = plainDisplayNameCount >= Math.max(3, Math.ceil(valueCount * 0.6));
        const identitySignalsAreMinority = explicitIdentityCount <= Math.floor(valueCount * 0.2);

        if (mostlyPlainDisplayNames && identitySignalsAreMinority) {
            return true;
        }

        return suspiciousCount >= Math.ceil(values.length / 2);
    }

    private getMatchingSelectedValueIndex(availableRawValue: string, selectedValueIndexByRaw: Map<string, number>, selectedFilterValues: IDataFilterValueInternal[]): number {
        const directValueIdx = selectedValueIndexByRaw.get(availableRawValue);
        if (directValueIdx !== undefined) {
            return directValueIdx;
        }

        const needsTaxonomyFallback = availableRawValue.includes('|#') || availableRawValue.includes('ǂǂ');
        if (!needsTaxonomyFallback) {
            return -1;
        }

        return selectedFilterValues.findIndex(value => this.areFilterValuesEquivalent(`${value.value ?? ''}`, availableRawValue));
    }

    private getMatchingStaticPeopleSelectedValueIndex(availableValue: IDataFilterResultValue, selectedFilterValues: IDataFilterValueInternal[]): number {
        const availableLabel = this.resolveFilterDisplayName(`${availableValue?.name ?? ''}`, `${availableValue?.value ?? ''}`)
            .trim()
            .toLowerCase();

        if (!availableLabel) {
            return -1;
        }

        return selectedFilterValues.findIndex(selectedValue => {
            const selectedLabel = this.resolveFilterDisplayName(`${selectedValue?.name ?? ''}`, `${selectedValue?.value ?? ''}`)
                .trim()
                .toLowerCase();

            return selectedLabel === availableLabel;
        });
    }

    private mergeAvailableValueWithSelection(availableValue: IDataFilterResultValue, selectedFilterValues: IDataFilterValueInternal[], selectedValueIndexByRaw: Map<string, number>, selectedTemplate?: string): IDataFilterValueInternal {
        const filterValueInternal: IDataFilterValueInternal & { hideCount?: boolean } = {
            name: this.resolveFilterDisplayName(availableValue.name, `${availableValue.value}`, selectedTemplate),
            selected: false,
            selectedOnce: false,
            disabled: false,
            value: availableValue.value,
            count: availableValue.count,
            hideCount: (availableValue as IDataFilterResultValue & { hideCount?: boolean }).hideCount,
            kql: availableValue.kql,
            icon: availableValue.icon
        };

        let valueIdx = this.getMatchingSelectedValueIndex(`${availableValue.value}`, selectedValueIndexByRaw, selectedFilterValues);
        if (valueIdx === -1 && selectedTemplate === BuiltinFilterTemplates.StaticPeople) {
            valueIdx = this.getMatchingStaticPeopleSelectedValueIndex(availableValue, selectedFilterValues);
        }

        if (valueIdx === -1) {
            return filterValueInternal;
        }

        const updatedValue = selectedFilterValues[valueIdx];
        updatedValue.count = availableValue.count;
        (updatedValue as IDataFilterValueInternal & { hideCount?: boolean }).hideCount = (availableValue as IDataFilterResultValue & { hideCount?: boolean }).hideCount;
        updatedValue.kql = availableValue.kql ?? updatedValue.kql;
        updatedValue.icon = availableValue.icon ?? updatedValue.icon;

        const resolvedAvailableName = this.resolveFilterDisplayName(availableValue.name, `${availableValue.value}`, selectedTemplate);
        const currentNameIsToken = this.isTokenDisplayName(updatedValue.name);
        const availableNameIsToken = this.isTokenDisplayName(availableValue.name);

        if (currentNameIsToken && !availableNameIsToken) {
            updatedValue.name = resolvedAvailableName || updatedValue.name || `${availableValue.value}`;
        } else if (!currentNameIsToken && availableNameIsToken) {
            // Keep current readable label.
        } else {
            updatedValue.name = resolvedAvailableName || updatedValue.name || `${availableValue.value}`;
        }

        return updatedValue;
    }

    private buildDisplayValues(availableFilter: IDataFilterResult, currentUiFilters: IDataFilterInternal[], selectedFilterIdx: number, selectedFilterValues: IDataFilterValueInternal[], selectedValueIndexByRaw: Map<string, number>, filterConfiguration: IHierarchicalFilterConfiguration): IDataFilterValueInternal[] {
        if (availableFilter.values.length === 0) {
            return this.getZeroResultValues(currentUiFilters, selectedFilterIdx, filterConfiguration);
        }

        const hasReadableDisplayValue = availableFilter.values.some(availableValue => {
            const displayName = this.resolveFilterDisplayName(availableValue.name, `${availableValue.value}`, filterConfiguration.selectedTemplate);
            return !!displayName && !this.isTaxonomyTokenDisplayValue(displayName);
        });

        return availableFilter.values.map(availableValue => {
            if (selectedFilterIdx === -1) {
                return {
                    name: this.resolveFilterDisplayName(availableValue.name, `${availableValue.value}`, filterConfiguration.selectedTemplate),
                    selected: false,
                    selectedOnce: false,
                    disabled: false,
                    value: availableValue.value,
                    count: availableValue.count,
                    hideCount: (availableValue as IDataFilterResultValue & { hideCount?: boolean }).hideCount,
                    kql: availableValue.kql,
                    icon: availableValue.icon
                };
            }

            return this.mergeAvailableValueWithSelection(availableValue, selectedFilterValues, selectedValueIndexByRaw, filterConfiguration.selectedTemplate);
        }).filter(value => !hasReadableDisplayValue || !this.isTaxonomyTokenDisplayValue(value.name));
    }

    private appendAdditionalSelectedValues(values: IDataFilterValueInternal[], currentUiFilters: IDataFilterInternal[], selectedFilterIdx: number, selectedTemplate?: string): IDataFilterValueInternal[] {
        if (selectedFilterIdx === -1) {
            return values;
        }

        const currentValueRawSet = new Set(values.map(v => `${v.value}`));
        const additionalValues = currentUiFilters[selectedFilterIdx].values.map(value => {
            const rawValue = `${value.value}`;
            const hasRawMatch = currentValueRawSet.has(rawValue);
            const needsTaxonomyFallback = rawValue.includes('|#') || rawValue.includes('ǂǂ');
            const hasTaxonomyMatch = !hasRawMatch && needsTaxonomyFallback
                ? values.some(v => this.areFilterValuesEquivalent(`${v.value ?? ''}`, `${value.value ?? ''}`))
                : false;

            if (!hasRawMatch && !hasTaxonomyMatch && value.selected) {
                return selectedTemplate === BuiltinFilterTemplates.Type ? { ...value, count: 0, hideCount: true } : value;
            }

            return null;
        }).filter(Boolean);

        return values.concat(additionalValues);
    }


    private getFilterSelectionState(availableFilter: IDataFilterResult, values: IDataFilterValueInternal[], currentUiFilters: IDataFilterInternal[], selectedFilterIdx: number): {
        selectedOnce: boolean;
        hasSelectedValues: boolean;
        canApply: boolean;
        canClear: boolean;
    } {
        const selectedOnce = selectedFilterIdx !== -1 && currentUiFilters[selectedFilterIdx].selectedOnce
            ? currentUiFilters[selectedFilterIdx].selectedOnce
            : values.some(value => value.selectedOnce);
        const hasSelectedValues = values.some(value => value.selected);
        const isStaticPeople = selectedFilterIdx !== -1
            && currentUiFilters[selectedFilterIdx].selectedTemplate === BuiltinFilterTemplates.StaticPeople;
        const currentSelectedValuesInUiForFilter = values
            .filter(value => value.selected)
            .map(value => `${isStaticPeople ? value.name ?? value.value ?? '' : value.value ?? ''}`);
        const alreadySubmittedValuesForFilter = flatten(
            this.state.submittedFilters
                .filter(submittedFilter => submittedFilter.filterName === availableFilter.filterName)
                .map(submittedFilter => submittedFilter.values)
        )
            .map(value => `${value.value ?? ''}`);

        return {
            selectedOnce,
            hasSelectedValues,
            canApply: !this.areFilterValueCollectionsEquivalent(currentSelectedValuesInUiForFilter, alreadySubmittedValuesForFilter),
            canClear: alreadySubmittedValuesForFilter.length > 0 || hasSelectedValues
        };
    }

    private buildFilterResultInternal(availableFilter: IDataFilterResult, filterConfiguration: IHierarchicalFilterConfiguration, values: IDataFilterValueInternal[], currentUiFilters: IDataFilterInternal[], selectedFilterIdx: number, filterWithLimitInfo: IFilterResultWithLimitInfo, selectionState: { selectedOnce: boolean; hasSelectedValues: boolean; canApply: boolean; canClear: boolean; }): IFilterInternalWithWarning & { termSetId?: string; termGroupId?: string; hierarchicalTerms?: IHierarchicalTerm[]; hideNodesNotInDataSet?: boolean; expandAllNodesByDefault?: boolean; isAwaitingResultSignals?: boolean } {
        const filterOperator = selectedFilterIdx === -1 ? filterConfiguration.operator : currentUiFilters[selectedFilterIdx].operator;
        const reachedEditModeRefinerCap = this.props.webPartTitleProps?.displayMode === DisplayMode.Edit
            && filterWithLimitInfo.isMaxBucketsExceeded
            && filterWithLimitInfo.isEditModeCapApplied;
        const showLimitExceededWarning = Boolean(filterWithLimitInfo.isMaxBucketsExceeded && filterConfiguration.showLimitExceededWarning);
        const limitExceededWarningText = showLimitExceededWarning
            ? this.formatLocalizedString(
                webPartStrings.PropertyPane.DataFilterCollection.FilterLimitReachedWarningMessage,
                [filterWithLimitInfo.returnedValueCount ?? values.length, filterWithLimitInfo.configuredMaxBuckets ?? values.length]
            )
            : undefined;
        const editModeRefinerLimitWarningText = reachedEditModeRefinerCap
            ? this.formatLocalizedString(
                webPartStrings.PropertyPane.DataFilterCollection.EditModeRefinerLimitReachedWarningMessage,
                [filterWithLimitInfo.returnedValueCount ?? values.length, filterWithLimitInfo.configuredMaxBuckets ?? values.length]
            )
            : undefined;
        const showPeopleTemplateMappingWarning = this.props.webPartTitleProps?.displayMode === DisplayMode.Edit
            && filterConfiguration.selectedTemplate === BuiltinFilterTemplates.People
            && this.shouldShowPeopleTemplateMappingWarning(availableFilter, filterConfiguration.selectedTemplate);
        const peopleTemplateMappingWarningText = showPeopleTemplateMappingWarning
            ? (webPartStrings.PropertyPane.DataFilterCollection.PeopleTemplateQUserMappingWarning
                || 'People template warning: values do not look like user identities. This property may not be mapped to a Q_USER crawled property.')
            : undefined;
        const warningMessages = [editModeRefinerLimitWarningText, peopleTemplateMappingWarningText].filter(Boolean);
        const warningMarkerTooltipText = [limitExceededWarningText, ...warningMessages].filter(Boolean).join('\n');
        const showWarningMarker = Boolean(showPeopleTemplateMappingWarning || showLimitExceededWarning || reachedEditModeRefinerCap);

        return {
            displayName: filterConfiguration.displayValue?.trim() ? filterConfiguration.displayValue : availableFilter.filterName,
            filterName: availableFilter.filterName,
            isMulti: this.isMultiValueFilter(filterConfiguration),
            showCount: !!filterConfiguration.showCount,
            expandByDefault: !!filterConfiguration.expandByDefault,
            showWarningMarker,
            showLimitExceededWarning,
            limitExceededWarningText,
            showPeopleTemplateMappingWarning,
            peopleTemplateMappingWarningText,
            warningMessages,
            warningMarkerTooltipText,
            selectedOnce: selectionState.selectedOnce,
            selectedTemplate: filterConfiguration.selectedTemplate,
            allowedEmailDomains: filterConfiguration.selectedTemplate === BuiltinFilterTemplates.StaticPeople
                ? (filterConfiguration as IStaticPeopleFilterConfiguration).allowedEmailDomains
                : undefined,
            domainSelectionRemoved: selectedFilterIdx !== -1
                && !!(currentUiFilters[selectedFilterIdx] as IFilterInternalWithWarning).domainSelectionRemoved,
            hasSelectedValues: selectionState.hasSelectedValues,
            values,
            operator: filterOperator,
            sortIdx: filterConfiguration.sortIdx,
            canApply: selectionState.canApply,
            canClear: selectionState.canClear,
            termSetId: filterConfiguration.termSetId,
            termGroupId: filterConfiguration.termGroupId,
            hideNodesNotInDataSet: filterConfiguration.hideNodesNotInDataSet,
            expandAllNodesByDefault: filterConfiguration.expandAllNodesByDefault,
            showParentInSelectionPill: filterConfiguration.showParentInSelectionPill,
            isAwaitingResultSignals: filterWithLimitInfo.isAwaitingResultSignals
        };
    }

    private async populateHierarchicalTerms(filterResultInternal: Pick<IFilterInternalWithWarning, 'hierarchicalTerms' | 'ambiguousTermLabels'>, availableFilter: IDataFilterResult, values: IDataFilterValueInternal[], filterConfiguration: IHierarchicalFilterConfiguration, debugContext?: IUpdateDebugContext): Promise<void> {
        if (filterConfiguration.selectedTemplate !== BuiltinFilterTemplates.Hierarchical
            || !filterConfiguration.termSetId
            || !filterConfiguration.termGroupId
            || !this.props.taxonomyService) {
            return;
        }

        try {
            const hierarchyCacheKey = this.getHierarchyCacheKey(
                availableFilter.filterName,
                filterConfiguration.termSetId,
                filterConfiguration.termGroupId
            );

            let hierarchicalTerms = this._hierarchyCacheByFilterKey.get(hierarchyCacheKey);
            let taxonomyFetchMs = 0;
            let usedHierarchyCache = true;

            if (!hierarchicalTerms) {
                usedHierarchyCache = false;
                const taxonomyStartedAt = performance.now();
                const terms = await this.props.taxonomyService.getTermsByTermSetId(
                    this.props.context.pageContext.web.absoluteUrl,
                    filterConfiguration.termSetId,
                    filterConfiguration.termGroupId,
                    filterConfiguration.cacheDuration
                );
                taxonomyFetchMs = performance.now() - taxonomyStartedAt;

                hierarchicalTerms = this.buildHierarchy(terms);
                this.setLimitedCacheEntry(
                    this._hierarchyCacheByFilterKey,
                    hierarchyCacheKey,
                    hierarchicalTerms,
                    SearchFiltersContainer._HIERARCHY_CACHE_LIMIT
                );
            }

            if (debugContext) {
                this.logUpdateStep(debugContext, 'getFiltersToDisplay:filter:taxonomyFetched', {
                    currentFilter: availableFilter.filterName,
                    termCount: hierarchicalTerms.length,
                    taxonomyFetchMs: taxonomyFetchMs.toFixed(1),
                    usedHierarchyCache
                });
            }

            if (!filterConfiguration.hideNodesNotInDataSet) {
                filterResultInternal.hierarchicalTerms = hierarchicalTerms;
                return;
            }

            const resultGuids = this.buildGuidSetFromFilterValues(availableFilter.values);
            const selectedValues = values.filter(value => value.selected);
            const selectedGuids = this.buildGuidSetFromFilterValues(selectedValues);
            const selectedLabels = this.buildLabelSetFromFilterValues(selectedValues);
            filterResultInternal.ambiguousTermLabels = this.getAmbiguousTermLabels(hierarchicalTerms);
            filterResultInternal.ambiguousTermLabels.forEach(label => selectedLabels.delete(label));
            
            // Detect when search has completed with zero results (not just loading state)
            // to differentiate from initial load where we should show full hierarchy
            const filterWithLimitInfo = availableFilter as IFilterResultWithLimitInfo;
            const isZeroResultResponse = availableFilter.values.length === 0 && !filterWithLimitInfo.isAwaitingResultSignals;
            
            // The zero-result flag changes the pruning semantics, so it must be part of the cache key
            // to avoid collisions between loading and settled zero-result states (both have empty GUID sets)
            const prunedCacheKey = `${hierarchyCacheKey}::${this.getGuidSetSignature(resultGuids)}::${this.getGuidSetSignature(selectedGuids)}::${this.getLabelSetSignature(selectedLabels)}::${isZeroResultResponse ? '0' : '1'}`;

            let prunedHierarchy = this._prunedHierarchyCacheBySelectionKey.get(prunedCacheKey);
            if (!prunedHierarchy) {
                prunedHierarchy = this.pruneHierarchy(hierarchicalTerms, resultGuids, selectedGuids, selectedLabels, isZeroResultResponse);
                this.setLimitedCacheEntry(
                    this._prunedHierarchyCacheBySelectionKey,
                    prunedCacheKey,
                    prunedHierarchy,
                    SearchFiltersContainer._PRUNED_HIERARCHY_CACHE_LIMIT
                );
            }

            // On a settled zero-result response, keep the pruned hierarchy even when empty
            // (only intentionally retained selections remain) instead of restoring the full tree
            filterResultInternal.hierarchicalTerms = (prunedHierarchy.length > 0 || isZeroResultResponse) ? prunedHierarchy : hierarchicalTerms;
        } catch (error) {
            Log.error('SearchFiltersContainer', new Error(`Error fetching hierarchical terms for filter ${availableFilter.filterName}: ${error}`));
        }
    }

    private async buildFilterToDisplay(availableFilter: IDataFilterResult, currentUiFilters: IDataFilterInternal[], filtersConfiguration: IDataFilterConfiguration[], debugContext?: IUpdateDebugContext): Promise<IDataFilterInternal | null> {
        const filterStartedAt = performance.now();
        const filterWithLimitInfo = availableFilter as IFilterResultWithLimitInfo;
        const filterConfiguration = DataFilterHelper.getConfigurationForFilter(availableFilter, filtersConfiguration) as IHierarchicalFilterConfiguration;

        if (!filterConfiguration) {
            return null;
        }

        if (debugContext) {
            this.logUpdateStep(debugContext, 'getFiltersToDisplay:filter:start', {
                currentFilter: availableFilter.filterName,
                availableValueCount: availableFilter.values.length,
                selectedTemplate: filterConfiguration.selectedTemplate
            });
        }

        const { selectedFilterIdx, selectedFilterValues, selectedValueIndexByRaw } = this.getSelectedFilterUiContext(currentUiFilters, availableFilter, filterConfiguration);
        let values = this.buildDisplayValues(availableFilter, currentUiFilters, selectedFilterIdx, selectedFilterValues, selectedValueIndexByRaw, filterConfiguration);
        values = this.appendAdditionalSelectedValues(values, currentUiFilters, selectedFilterIdx, filterConfiguration.selectedTemplate);
        if (filterConfiguration.selectedTemplate === BuiltinFilterTemplates.Type) {
            values.sort((left, right) => this.props.typeRefinementMapping.compareTypeFilterValues(left, right, filterConfiguration.sortBy, filterConfiguration.sortDirection));
        }

        const selectionState = this.getFilterSelectionState(availableFilter, values, currentUiFilters, selectedFilterIdx);

        if (debugContext) {
            this.logUpdateStep(debugContext, 'getFiltersToDisplay:filter:valuesProcessed', {
                currentFilter: availableFilter.filterName,
                uiValueCount: values.length,
                hasSelectedValues: selectionState.hasSelectedValues,
                canApply: selectionState.canApply,
                canClear: selectionState.canClear
            });
        }

        values = values.map(value => {
            value.disabled = !filterConfiguration.isMulti && selectionState.hasSelectedValues && !value.selected;
            return value;
        });

        const filterResultInternal = this.buildFilterResultInternal(
            availableFilter,
            filterConfiguration,
            values,
            currentUiFilters,
            selectedFilterIdx,
            filterWithLimitInfo,
            selectionState
        );

        await this.populateHierarchicalTerms(filterResultInternal, availableFilter, values, filterConfiguration, debugContext);

        if (debugContext) {
            this.logUpdateStep(debugContext, 'getFiltersToDisplay:filter:done', {
                currentFilter: availableFilter.filterName,
                filterElapsedMs: (performance.now() - filterStartedAt).toFixed(1)
            });
        }

        return filterResultInternal;
    }

    private buildFilterValueInternal(filterValue: IDataFilterValueInfo, selectedTemplate?: string): IDataFilterValueInternal {
        return {
            selected: filterValue.selected,
            name: this.resolveFilterDisplayName(`${filterValue.name ?? ''}`, `${filterValue.value ?? ''}`, selectedTemplate),
            value: filterValue.value,
            operator: filterValue.operator,
            kql: filterValue.kql,
            icon: filterValue.icon,
            selectedOnce: true
        };
    }

    private createNewUiFilter(filterInfo: IDataFilterInfo, filterConfiguration: IDataFilterConfiguration): IFilterInternalWithWarning & { termSetId?: string } {
        const filterValuesInternal: IDataFilterValueInternal[] = filterInfo.filterValues.map(filterValue => {
            return {
                selected: filterValue.selected,
                name: this.resolveFilterDisplayName(`${filterValue.name ?? ''}`, `${filterValue.value ?? ''}`, filterConfiguration.selectedTemplate),
                value: filterValue.value,
                kql: filterValue.kql,
                icon: filterValue.icon,
                selectedOnce: true
            };
        });

        return {
            displayName: filterConfiguration.displayValue?.trim() ? filterConfiguration.displayValue : filterInfo.filterName,
            filterName: filterInfo.filterName,
            hasSelectedValues: filterInfo.filterValues.some(value => value.selected),
            selectedOnce: true,
            isMulti: this.isMultiValueFilter(filterConfiguration),
            showCount: !!filterConfiguration.showCount,
            expandByDefault: !!filterConfiguration.expandByDefault,
            values: filterValuesInternal,
            operator: filterInfo.operator ? filterInfo.operator : filterConfiguration.operator,
            selectedTemplate: filterConfiguration.selectedTemplate,
            allowedEmailDomains: filterConfiguration.selectedTemplate === BuiltinFilterTemplates.StaticPeople
                ? (filterConfiguration as IStaticPeopleFilterConfiguration).allowedEmailDomains
                : undefined,
            sortIdx: filterConfiguration.sortIdx,
            termSetId: (filterConfiguration as IHierarchicalFilterConfiguration).termSetId
        };
    }

    private mergeFilterValuesIntoUiFilters(currentUiFilters: IDataFilterInternal[], filterIdx: number, filterInfo: IDataFilterInfo, filterConfiguration: IDataFilterConfiguration): IDataFilterInternal[] {
        let updatedUiFilters = cloneDeep(currentUiFilters);

        if (filterInfo.operator) {
            updatedUiFilters = update(updatedUiFilters, { [filterIdx]: { operator: { $set: filterInfo.operator } } });
        }

        if (!this.isMultiValueFilter(filterConfiguration)) {
            updatedUiFilters[filterIdx].values = updatedUiFilters[filterIdx].values.map(value => ({
                ...value,
                selected: false
            }));
        }

        filterInfo.filterValues.forEach(filterValue => {
            const filterValueInternal = this.buildFilterValueInternal(filterValue, filterConfiguration.selectedTemplate);
            const valueIdx = updatedUiFilters[filterIdx].values.findIndex(value => value.value === filterValue.value);

            if (valueIdx === -1) {
                updatedUiFilters = update(updatedUiFilters, { [filterIdx]: { values: { $push: [filterValueInternal] } } });
                return;
            }

            const existingValue = updatedUiFilters[filterIdx].values[valueIdx];
            const mergedValue: IDataFilterValueInternal & { hideCount?: boolean } = {
                ...filterValueInternal,
                count: existingValue.count,
                hideCount: (existingValue as IDataFilterValueInternal & { hideCount?: boolean }).hideCount,
                kql: filterValueInternal.kql || existingValue.kql,
                icon: filterValueInternal.icon || existingValue.icon
            };
            updatedUiFilters = update(updatedUiFilters, { [filterIdx]: { values: { [valueIdx]: { $set: mergedValue } } } });
        });

        return updatedUiFilters;
    }

    private updatePendingMultiFilterState(currentUiFilters: IDataFilterInternal[], filterName: string, submittedFilters: IDataFilter[] = this.state.submittedFilters): void {
        const updatedFilterIdx = currentUiFilters.findIndex(filter => filter.filterName === filterName);
        if (updatedFilterIdx === -1) {
            return;
        }
        const updatedFilter = currentUiFilters[updatedFilterIdx];
        const filterConfiguration = this.props?.filtersConfiguration?.find(configuration => configuration.filterName === filterName);
        updatedFilter.values = updatedFilter.selectedTemplate === BuiltinFilterTemplates.Type
            ? updatedFilter.values.slice().sort((left, right) => this.props.typeRefinementMapping.compareTypeFilterValues(left, right, filterConfiguration?.sortBy, filterConfiguration?.sortDirection))
            : updatedFilter.values.slice().sort((left, right) => {
                if (left.selected !== right.selected) {
                    return left.selected ? -1 : 1;
                }

                const leftLabel = `${left.name ?? left.value ?? ''}`;
                const rightLabel = `${right.name ?? right.value ?? ''}`;
                return leftLabel.localeCompare(rightLabel);
            });

        const currentSelectedValuesInUiForFilter = updatedFilter.values
            .filter(value => value.selected)
            .map(value => `${updatedFilter.selectedTemplate === BuiltinFilterTemplates.StaticPeople ? value.name ?? value.value : value.value}`)
            .sort((left, right) => left.localeCompare(right));
        const alreadySubmittedValuesForFilter = flatten(
            submittedFilters
                .filter(submittedFilter => submittedFilter.filterName === updatedFilter.filterName)
                .map(submittedFilter => submittedFilter.values)
        )
            .map(value => `${value.value}`)
            ;

        updatedFilter.hasSelectedValues = updatedFilter.values.some(value => value.selected);
        updatedFilter.selectedOnce = true;
        updatedFilter.canApply = !this.areFilterValueCollectionsEquivalent(currentSelectedValuesInUiForFilter, alreadySubmittedValuesForFilter);
        updatedFilter.canClear = alreadySubmittedValuesForFilter.length > 0 || updatedFilter.hasSelectedValues;
    }

    private hasAppliedFilters(filters: IDataFilter[]): boolean {
        return filters.some(filter => filter.values.length > 0);
    }

    private rejectUnsupportedFilterCombination(filters: IDataFilter[]): boolean {
        if (!this.props.hasSharePointSearchSource) return false;
        const activeFilters = filters.filter(filter => (filter.values || []).length > 0);
        const kqlFilters = activeFilters.filter(filter => filter.values.some(value => !!value.kql));
        const mixedOrRow = kqlFilters.some(filter => filter.operator === FilterConditionOperator.OR
            && filter.values.some(value => !value.kql));
        const globalOrMix = (this.props.properties?.filterOperator ?? FilterConditionOperator.OR) === FilterConditionOperator.OR
            && activeFilters.length > 1 && kqlFilters.length > 0
            && activeFilters.some(filter => filter.values.some(value => !value.kql));
        if (!mixedOrRow && !globalOrMix) return false;

        this.setState({ filterCombinationError: commonStrings.DataSources.SharePointSearch.MixedKqlRefinementsError });
        if (this.state.isUpdatingResults && !this.props.isResultsLoading) this.endResultsUpdate();
        return true;
    }

    private getFiltersAfterClear(currentUiFilters: IDataFilterInternal[], filterName: string): IDataFilterInternal[] {
        return currentUiFilters.map(selectedFilter => {
            const updatedFilter = cloneDeep(selectedFilter);

            if (updatedFilter.filterName === filterName) {
                updatedFilter.values = [];
                updatedFilter.selectedOnce = true;
                updatedFilter.hasSelectedValues = false;
                (updatedFilter as IFilterInternalWithWarning).domainSelectionRemoved = false;
            } else {
                updatedFilter.values = updatedFilter.values.filter(selectedValue => selectedValue.selected);
            }

            return updatedFilter;
        });
    }

    private getSubmittedFiltersAfterClear(submittedFilters: IDataFilter[], filterName: string): IDataFilter[] {
        return submittedFilters.map(submittedFilter => {
            if (submittedFilter.filterName !== filterName) {
                return submittedFilter;
            }

            return {
                ...submittedFilter,
                values: []
            };
        });
    }

    private commitPendingMultiFilterState(currentUiFilters: IDataFilterInternal[], debugContext?: IUpdateDebugContext): void {
        if (debugContext) {
            this.logUpdateStep(debugContext, 'onFilterValuesUpdated:multiFastPath:beforeStateCommit');
        }

        this._skipNextUiRefreshFromLocalSelection = true;
        this.setState({
            currentUiFilters: sortBy(currentUiFilters, 'sortIdx')
        }, () => {
            if (debugContext) {
                this.logUpdateStep(debugContext, 'onFilterValuesUpdated:multiFastPath:stateCommitted');
            }

            this.endResultsUpdate();
        });
    }

    private commitSubmittedFilterUpdate(currentUiFilters: IDataFilterInternal[], filterInfo: IDataFilterInfo, filterConfiguration: IDataFilterConfiguration, debugContext?: IUpdateDebugContext): void {
        const submittedFilters = this.getSelectedFiltersFromUIFilters(currentUiFilters);
        if (this.rejectUnsupportedFilterCombination(submittedFilters)) {
            const onRejected = (filterInfo as IDataFilterInfo & { onRejected?: (selectedValues: string[]) => void }).onRejected;
            const accepted = this.state.currentUiFilters.find(filter => filter.filterName === filterInfo.filterName);
            onRejected?.((accepted?.values || []).filter(value => value.selected).map(value => value.value));
            return;
        }
        const sortedCurrentUiFilters = sortBy(currentUiFilters, 'sortIdx');
        this._skipNextUiRefreshFromLocalSelection = true;

        this.setState({
            currentUiFilters: sortedCurrentUiFilters,
            submittedFilters,
            filterCombinationError: undefined
        }, () => {
            if (debugContext) {
                this.logUpdateStep(debugContext, 'onFilterValuesUpdated:submittedStateCommitted', {
                    submittedFilterCount: submittedFilters.length
                });
            }

            this.queueDeferredSubmittedFiltersUpdate(submittedFilters, filterInfo.filterName);

            if (filterConfiguration.isMulti) {
                this.forceUpdate();
            }
        });
    }

    private getClearAllFiltersAction(): JSX.Element | null {
        if (!this.props.properties.showClearAllFilters) {
            return null;
        }

        const hasAppliedFilters = this.hasAppliedFilters(this.state.submittedFilters);
        return React.createElement('button', {
            type: 'button',
            className: commonStyles.linkButton,
            disabled: this.state.isUpdatingResults || !hasAppliedFilters,
            style: {
                '--link': this.props.themeVariant?.semanticColors?.link,
                '--linkHovered': this.props.themeVariant?.semanticColors?.linkHovered
            } as React.CSSProperties,
            onClick: () => this.clearAllFilters()
        }, webPartStrings.PropertyPane.LayoutPage.ClearAllActionText);
    }

    private clearAllFilters(): void {
        if (this.state.isUpdatingResults || !this.hasAppliedFilters(this.state.submittedFilters)) {
            return;
        }

        this._filterUpdateVersion++;
        if (this._deferredSubmittedUpdateTimer) {
            clearTimeout(this._deferredSubmittedUpdateTimer);
            this._deferredSubmittedUpdateTimer = null;
        }
        this._latestDeferredSubmittedFilters = null;

        this.beginResultsUpdate(undefined, () => {
            this.setState(prevState => ({
                currentUiFilters: this.resetSelectedFilterValues(prevState.currentUiFilters),
                submittedFilters: [],
                filterCombinationError: undefined
            }), () => {
                this.getFiltersToDisplay(this.props.availableFilters, this.state.currentUiFilters, this.props.filtersConfiguration).catch(() => {
                    // Ignore UI refresh errors during clear-all
                });
                this.resetFiltersDeepLink();
                this.props.onUpdateFilters([]);
            });
        });
    }

    public render(): React.ReactElement<ISearchFiltersContainerProps> {

        let renderWpContent: JSX.Element = null;
        let templateContent: string = null;
        const renderTitle = <StyledWebPartTitle
            instanceId={this.props.instanceId}
            titleFont={this.props.titleFont}
            titleFontSize={this.props.titleFontSize}
            titleFontColor={this.props.titleFontColor}
            webPartTitleProps={this.props.webPartTitleProps}
            titleAction={this.getClearAllFiltersAction()}
        />;

        // If no filter 
        if (this.state.currentUiFilters.length === 0) {

            if (this.props.webPartTitleProps.displayMode === DisplayMode.Edit) {
                renderWpContent = <MessageBar messageBarType={MessageBarType.info}>{webPartStrings.General.NoAvailableFilterMessage}</MessageBar>;
            }

        } else {

            // Content loading
            templateContent = this.props.templateService.getTemplateMarkup(this.props.templateContent);
            const templateContext = this.getTemplateContext();

            renderWpContent = <TemplateRenderer
                key={`${this.props.instanceId}_${this.props.selectedLayoutKey}`}
                templateContent={templateContent}
                templateContext={templateContext}
                templateService={this.props.templateService}
                instanceId={this.props.instanceId}
                renderType={LayoutRenderType.Handlebars} // Only allow Handlebars for filters
            />;
        }

        const containerStyles: React.CSSProperties = {
            position: 'relative',
            backgroundColor: this.props.filterBackgroundColor || undefined,
            borderStyle: this.props.filterBorderColor || this.props.filterBorderThickness ? 'solid' : undefined,
            borderColor: this.props.filterBorderColor || undefined,
            borderWidth: this.props.filterBorderThickness === undefined ? undefined : `${this.props.filterBorderThickness}px`
        };

        return <div ref={this.componentRef} data-instance-id={this.props.instanceId} style={containerStyles} onPointerDownCapture={this.primeBusyCursorFromInteraction}>
            {renderTitle}
            {this.state.filterCombinationError && <MessageBar messageBarType={MessageBarType.error}>{this.state.filterCombinationError}</MessageBar>}
            {renderWpContent}
        </div>;
    }

    public componentDidMount() {
        this._isMounted = true;

        // Bind events when filter values are selected
        this.bindFilterEvents();

        // Bind events when mutli valued filter value are applied for a specific filter
        this.bindApplyFiltersEvents();

        // Bind events when mutli valued filter value are cleared for a specific filter
        this.bindClearFiltersEvents();

        // Bind events when the values operator is updated for a specific filter
        // Use case when the opeartor control is used directly in the Handlebars template. Otherwise, for nested component usage (ex: combo box), the operator value will be changed through the IDataFilterInfo interface direcrtly and not trought a JavaScript event.
        this.bindFilterValueOperatorUpdated();

        const hasDeepLink = !!this.getFiltersDeepLinkQueryString();

        // Process deep links first so restored selections are not overwritten by an empty initial UI refresh.
        if (hasDeepLink) {
            this.getFiltersDeepLink();
        } else {
            // Initial state
            this.getFiltersToDisplay(this.props.availableFilters, [], this.props.filtersConfiguration).catch(error =>
                Log.error('SearchFiltersContainer', error)
            );
        }

        this.ensurePeopleDisplayNameCacheLoaded().catch(() => {
            // Ignore People display-name lookup failures and keep raw identities.
        });

        this._handleQueryStringChange();
    }

    public componentDidUpdate(prevProps: ISearchFiltersContainerProps, prevState: ISearchFiltersContainerState) {

        if (prevProps.verticalChangeVersion !== this.props.verticalChangeVersion) {
            this._filterUpdateVersion++;
            if (this._deferredSubmittedUpdateTimer) {
                clearTimeout(this._deferredSubmittedUpdateTimer);
                this._deferredSubmittedUpdateTimer = null;
            }
            this._latestDeferredSubmittedFilters = null;

            this.setState(prevState => ({
                currentUiFilters: this.resetSelectedFilterValues(prevState.currentUiFilters),
                submittedFilters: []
            }), () => {
                this.getFiltersToDisplay(this.props.availableFilters, this.state.currentUiFilters, this.props.filtersConfiguration);
                this.resetFiltersDeepLink();
                this.props.onUpdateFilters([]);
            });
            this.endResultsUpdate();
            return;
        }

        if (!this._hasAttemptedPeopleDisplayNameLookup && this.hasPeopleTemplateConfigured(this.props.filtersConfiguration)) {
            this.ensurePeopleDisplayNameCacheLoaded().catch(() => {
                // Ignore People display-name lookup failures and keep raw identities.
            });
        }

        const availableFiltersChanged = !isEqual(prevProps.availableFilters, this.props.availableFilters);
        const currentUiFiltersChanged = !isEqual(prevState.currentUiFilters, this.state.currentUiFilters) && prevState.currentUiFilters.length > 0;

        if (this.state.isUpdatingResults && this.props.isResultsLoading && this._busyHideTimer) {
            clearTimeout(this._busyHideTimer);
            this._busyHideTimer = null;
            this.scheduleBusyWatchdog();
        }

        const resultsLoadingCompleted = !this.props.isResultsLoading
            && (prevProps.isResultsLoading
                || prevProps.resultsLoadingCompletionVersion !== this.props.resultsLoadingCompletionVersion);
        if (this._pendingDeepLink && (availableFiltersChanged || resultsLoadingCompleted)) {
            this.getFiltersDeepLink(resultsLoadingCompleted);
        }
        if (this.state.isUpdatingResults && (resultsLoadingCompleted
            || (availableFiltersChanged && !this.props.isResultsLoading))) {
            this.endResultsUpdate();
        }

        // When filters configuration is updated or the layout is changed 
        const prevPropertiesForComparison = { ...prevProps.properties, showClearAllFilters: undefined };
        const currentPropertiesForComparison = { ...this.props.properties, showClearAllFilters: undefined };
        if (!isEqual(prevProps.selectedLayoutKey, this.props.selectedLayoutKey)
            || !isEqual(prevPropertiesForComparison, currentPropertiesForComparison)) {

            const updatedfilters = this.resetSelectedFilterValues(this.state.currentUiFilters);
            const submittedFilters = this.getSelectedFiltersFromUIFilters(updatedfilters);

            this.getFiltersToDisplay(this.props.availableFilters, [], this.props.filtersConfiguration);

            this.resetFiltersDeepLink();

            this.props.onUpdateFilters(submittedFilters);
        }

        // When new filters are received from the data source
        if (availableFiltersChanged || currentUiFiltersChanged) {

            if (this._skipNextUiRefreshFromLocalSelection && !availableFiltersChanged) {
                this._skipNextUiRefreshFromLocalSelection = false;
                return;
            }

            this.getFiltersToDisplay(this.props.availableFilters, this.state.currentUiFilters, this.props.filtersConfiguration);

            // submittedFilters must NOT be synced here.
            // It is exclusively managed by: bindApplyFiltersEvents (Apply clicked),
            // onFilterValuesUpdated (non-multi immediate apply), and getFiltersDeepLink (deep link restore).
            // Syncing it here would immediately promote pending UI selections to submitted,
            // making canApply always false for multi-select filters.
        }
    }

    /**
     * Determines filters to be sent to the Handlebars templates as context with enhanced information from configuration
     * @param availableFilters the available filter results returned from the data source
     * @param currentUIFilters the current selected filters in the UI
     * @param filtersConfiguration the filter configuration from the property pane
     */
    private async getFiltersToDisplay(availableFilters: IDataFilterResult[], currentUiFilters: IDataFilterInternal[], filtersConfiguration: IDataFilterConfiguration[], debugContext?: IUpdateDebugContext): Promise<void> {

        if (debugContext) {
            this.logUpdateStep(debugContext, 'getFiltersToDisplay:start', {
                availableFilterCount: availableFilters.length,
                currentUiFilterCount: currentUiFilters.length
            });
        }

        const updatedFilters = (await Promise.all(
            availableFilters.map(availableFilter => this.buildFilterToDisplay(availableFilter, currentUiFilters, filtersConfiguration, debugContext))
        )).filter((filter): filter is IDataFilterInternal => Boolean(filter));

        // Keep selected or committed filters visible when results omit them, including pending removals before Apply.
        currentUiFilters.forEach(uiFilter => {
            const isStillAvailable = updatedFilters.some(filter => filter.filterName === uiFilter.filterName);
            const filterConfiguration = filtersConfiguration.find(configuration => configuration.filterName === uiFilter.filterName);
            const hasSubmittedValues = this.state.submittedFilters.some(filter => filter.filterName === uiFilter.filterName && filter.values.length > 0);
            if (!isStillAvailable && filterConfiguration && (uiFilter.values?.some(value => value.selected) || hasSubmittedValues)) {
                const retainedFilter = cloneDeep(uiFilter);
                if (filterConfiguration.selectedTemplate === BuiltinFilterTemplates.Type) {
                    retainedFilter.values = this.getZeroResultValues([retainedFilter], 0, filterConfiguration);
                } else {
                    retainedFilter.values.forEach(value => { value.count = 0; });
                }
                updatedFilters.push(retainedFilter);
            }
        });

        const sortStartedAt = performance.now();
        const sortedFilters = sortBy(updatedFilters, 'sortIdx');

        if (debugContext) {
            this.logUpdateStep(debugContext, 'getFiltersToDisplay:beforeSetState', {
                sortedFilterCount: sortedFilters.length,
                sortMs: (performance.now() - sortStartedAt).toFixed(1)
            });
        }

        this.setState({
            currentUiFilters: sortedFilters
        }, () => {
            if (debugContext) {
                this.logUpdateStep(debugContext, 'getFiltersToDisplay:stateCommitted', {
                    updatedFilterCount: updatedFilters.length
                });
            }
        });
    }

    /**
     * Update the filter status in the state according to values
     * @param filterInfo the information about the updated filter
     */
    private onFilterValuesUpdated(filterInfo: IDataFilterInfo, debugContext?: IUpdateDebugContext) {

        if (debugContext) {
            this.logUpdateStep(debugContext, 'onFilterValuesUpdated:start', {
                selectedValueCount: (filterInfo.filterValues || []).filter(value => value.selected).length,
                forceUpdate: !!filterInfo.forceUpdate
            });
        }

        const filterConfiguration = this.props.filtersConfiguration.find(filter => filter.filterName === filterInfo.filterName);
        if (!filterConfiguration) {
            this.endResultsUpdate();
            return;
        }

        this.processFilterValuesUpdated(filterInfo, filterConfiguration, debugContext);
    }

    private processFilterValuesUpdated(filterInfo: IDataFilterInfo, filterConfiguration: IDataFilterConfiguration, debugContext?: IUpdateDebugContext): void {
        if ((filterInfo as IStaticPeopleFilterEventInfo).reconcileAllowedEmailDomains
            && filterConfiguration.selectedTemplate === BuiltinFilterTemplates.StaticPeople) {
            this.reconcilePeopleDomainSelections(filterInfo, filterConfiguration);
            return;
        }

        let currentUiFilters: IDataFilterInternal[] = [];
        const filterIdx = this.state.currentUiFilters.map(filter => filter.filterName).indexOf(filterInfo.filterName);

        if (filterIdx === -1) {
            currentUiFilters = update(this.state.currentUiFilters, { $push: [this.createNewUiFilter(filterInfo, filterConfiguration)] });
        } else {
            currentUiFilters = this.mergeFilterValuesIntoUiFilters(this.state.currentUiFilters, filterIdx, filterInfo, filterConfiguration);
            (currentUiFilters[filterIdx] as IFilterInternalWithWarning).domainSelectionRemoved = false;
        }

        if (debugContext) {
            this.logUpdateStep(debugContext, 'onFilterValuesUpdated:uiMerged', {
                filterExistsInUi: filterIdx !== -1,
                isMulti: this.isMultiValueFilter(filterConfiguration)
            });
        }

        if (this.isMultiValueFilter(filterConfiguration) && !filterInfo.forceUpdate) {
            this.updatePendingMultiFilterState(currentUiFilters, filterInfo.filterName);
            this.commitPendingMultiFilterState(currentUiFilters, debugContext);
            return;
        }

        this.commitSubmittedFilterUpdate(currentUiFilters, filterInfo, filterConfiguration, debugContext);
    }

    private reconcilePeopleDomainSelections(filterInfo: IDataFilterInfo, filterConfiguration: IDataFilterConfiguration): void {
        const allowlist = PeoplePickerDomainHelper.parse((filterConfiguration as IStaticPeopleFilterConfiguration).allowedEmailDomains);
        const removedValues = filterInfo.filterValues
            .filter(value => !value.selected && PeoplePickerDomainHelper.getStatus({ secondaryText: value.value }, allowlist) === 'disallowed')
            .map(value => value.value);
        let submittedFiltersChanged = false;
        let uiFiltersChanged = false;
        let nextSubmittedFilters: IDataFilter[] = this.state.submittedFilters;

        this._skipNextUiRefreshFromLocalSelection = true;
        this.setState(previousState => {
            const currentUiFilters = cloneDeep(previousState.currentUiFilters);
            const filter = currentUiFilters.find(item => item.filterName === filterInfo.filterName) as IFilterInternalWithWarning | undefined;
            if (!filter) {
                return null;
            }

            const removed = filter.values.filter(value => value.selected && removedValues.includes(value.value));
            if (removed.length === 0) {
                return null;
            }

            removed.forEach(value => { value.selected = false; });
            filter.domainSelectionRemoved = true;
            uiFiltersChanged = true;

            const keysFor = (values: Array<{ name?: string; value?: string }>): Set<string> => new Set(
                values.flatMap(value => [value.name, value.value])
                    .filter(value => !!value)
                    .map(value => value.trim().toLowerCase())
            );
            const removedKeys = keysFor(removed);
            const retainedKeys = keysFor(filter.values.filter(value => value.selected));
            nextSubmittedFilters = previousState.submittedFilters.map(submittedFilter => {
                if (submittedFilter.filterName !== filterInfo.filterName) {
                    return submittedFilter;
                }
                return {
                    ...submittedFilter,
                    values: submittedFilter.values.filter(value => {
                        const keys = keysFor([value]);
                        const matchesRemoved = Array.from(keys).some(key => removedKeys.has(key));
                        const matchesRetained = Array.from(keys).some(key => retainedKeys.has(key));
                        return !matchesRemoved || matchesRetained;
                    })
                };
            }).filter(filterItem => filterItem.values.length > 0);

            submittedFiltersChanged = !isEqual(previousState.submittedFilters, nextSubmittedFilters);
            this.updatePendingMultiFilterState(currentUiFilters, filterInfo.filterName, nextSubmittedFilters);
            return { currentUiFilters: sortBy(currentUiFilters, 'sortIdx'), submittedFilters: nextSubmittedFilters };
        }, () => {
            if (!uiFiltersChanged) {
                this._skipNextUiRefreshFromLocalSelection = false;
            }
            if (submittedFiltersChanged) {
                this.queueDeferredSubmittedFiltersUpdate(nextSubmittedFilters, filterInfo.filterName);
            } else {
                this.endResultsUpdate();
            }
        });
    }

    public componentWillUnmount(): void {
        this._isMounted = false;

        if (this._deferredSubmittedUpdateTimer) {
            clearTimeout(this._deferredSubmittedUpdateTimer);
            this._deferredSubmittedUpdateTimer = null;
        }

        if (this._busyWatchdogTimer) {
            clearTimeout(this._busyWatchdogTimer);
            this._busyWatchdogTimer = null;
        }

        if (this._busyPrimeTimer) {
            clearTimeout(this._busyPrimeTimer);
            this._busyPrimeTimer = null;
        }

        if (this._busyHideTimer) {
            clearTimeout(this._busyHideTimer);
            this._busyHideTimer = null;
        }

        if (this._busyCursorAutoHideTimer) {
            clearTimeout(this._busyCursorAutoHideTimer);
            this._busyCursorAutoHideTimer = null;
        }

        this.setBusyCursor(false);

        this._latestDeferredSubmittedFilters = null;
    }

    private isStaticPeopleFilter(filterName?: string): boolean {
        if (!filterName) {
            return false;
        }

        return this.props.filtersConfiguration.some(filter => filter.filterName === filterName && filter.selectedTemplate === BuiltinFilterTemplates.StaticPeople);
    }

    private addHierarchicalDisplayLabels<T extends IFilterValueWithDisplayLabel>(values: T[], terms: IHierarchicalTerm[], ambiguousLabels = this.getAmbiguousTermLabels(terms)): T[] {
        const guidsByValue = values.map(value => TaxonomyHelper.extractGuidsFromFilterValue(value.value));
        const selectedGuids = new Set(guidsByValue.flat());
        const ambiguous = new Set(ambiguousLabels);
        const labelKeys = values.map((value, index) => guidsByValue[index].length === 0
            ? this.normalizeTermLabel(value.name || value.value)
            : '');
        const selectedLabels = new Set(labelKeys.filter(label => label && !ambiguous.has(label)));
        const labelsByGuid = new Map<string, string>();
        const labelsByKey = new Map<string, string>();
        const visit = (nodes: IHierarchicalTerm[], parentLabel?: string): void => {
            if (labelsByGuid.size === selectedGuids.size && labelsByKey.size === selectedLabels.size) return;
            nodes.forEach(term => {
                const guid = TaxonomyHelper.normalizeGuid(TaxonomyHelper.extractGuidFromTermId(term.id));
                const termLabel = TaxonomyHelper.resolveHierarchyLabel(term.label);
                const key = termLabel.toLowerCase();
                const displayLabel = parentLabel ? `${parentLabel}:${termLabel}` : termLabel;
                if (selectedGuids.has(guid)) {
                    labelsByGuid.set(guid, displayLabel);
                }
                if (selectedLabels.has(key)) labelsByKey.set(key, displayLabel);
                visit(term.children, termLabel);
            });
        };
        visit(terms);

        const labelsByName = new Map<string, Set<string>>();
        const labelledValues = values.map((value, index) => {
            const guids = guidsByValue[index];
            const label = guids.length === 1 ? labelsByGuid.get(guids[0]) : undefined;
            if (!label) return value;
            const labels = labelsByName.get(value.name) ?? new Set<string>();
            labels.add(label);
            labelsByName.set(value.name, labels);
            return { ...value, displayLabel: label };
        });

        // A selected parent can also submit a plain-label companion. Give it the same summary label.
        return labelledValues.map((value, index) => {
            const labels = labelsByName.get(value.name);
            if (guidsByValue[index].length > 0) return value;
            const label = value.value === value.name && labels?.size === 1
                ? Array.from(labels)[0]
                : labelsByKey.get(labelKeys[index]);
            return label ? { ...value, displayLabel: label } : value;
        });
    }

    /**
     * Gets only the selected filters from the UI and converts them to the format sent to the data source.
     */
    private getSelectedFiltersFromUIFilters(currentUiFilters: IDataFilterInternal[]): IDataFilter[] {

        const selectedFilters: IDataFilter[] = currentUiFilters.map(selectedFilter => {

            const newSelectedFilter = cloneDeep(selectedFilter) as IFilterInternalWithWarning;

            // Update the operator to 'or' when single value mode is selected and multiple values are submitted
            if (selectedFilter.values.some(v => v.selected) && !selectedFilter.isMulti && selectedFilter.selectedTemplate !== BuiltinFilterTemplates.DateRange) {
                newSelectedFilter.operator = FilterConditionOperator.OR;
            }

            const values = newSelectedFilter.values.filter(selectedValue => {
                const hasValue = selectedValue.value !== undefined && selectedValue.value !== null && `${selectedValue.value}`.trim().length > 0;
                return selectedValue.selected && hasValue;
            });

            if (values.length > 0) {
                const isStaticPeopleFilter = selectedFilter.selectedTemplate === BuiltinFilterTemplates.StaticPeople;

                newSelectedFilter.values = values.map(value => {

                    let newValue = cloneDeep(value);

                    // Remove useless properties since we don't want to expose them in the data source, especially for consumers
                    delete newValue.selected;
                    delete newValue.selectedOnce;
                    delete newValue.count;
                    delete (newValue as IDataFilterValueInternal & { hideCount?: boolean }).hideCount;

                    // 'Equals' by default
                    if (!newValue.operator) newValue.operator = FilterComparisonOperator.Eq;

                    if (isStaticPeopleFilter) {
                        const displayNameValue = `${newValue.name ?? newValue.value ?? ''}`.trim();
                        newValue.value = displayNameValue;
                        newValue.name = displayNameValue;
                        newValue.operator = FilterComparisonOperator.Eq;
                    } else {
                        // Guard rail: normalize malformed taxonomy tokens before submitting to query/URL.
                        // This prevents trailing garbage characters in GP0/GPP/L0 GUID payloads.
                        newValue.value = this.sanitizeTaxonomyRefinementValue(`${newValue.value ?? ''}`);

                        if (selectedFilter.selectedTemplate === BuiltinFilterTemplates.Hierarchical) {
                            newValue.value = this.normalizeHierarchicalLeafRefinementValue(newValue.value);
                        }
                    }

                    return newValue;
                });

                if (newSelectedFilter.selectedTemplate === BuiltinFilterTemplates.Hierarchical
                    && newSelectedFilter.showParentInSelectionPill && newSelectedFilter.hierarchicalTerms) {
                    newSelectedFilter.values = this.addHierarchicalDisplayLabels(newSelectedFilter.values, newSelectedFilter.hierarchicalTerms, newSelectedFilter.ambiguousTermLabels);
                }

                // Remove useless properties since we don't want to expose them in the data source, especially for consumers
                // We need to return only proeprties used for IDataFilter to avoid confusion
                delete newSelectedFilter.expandByDefault;
                delete newSelectedFilter.hasSelectedValues;
                delete newSelectedFilter.selectedOnce;
                delete newSelectedFilter.showCount;
                delete newSelectedFilter.isMulti;
                delete newSelectedFilter.displayName;
                delete newSelectedFilter.canApply;
                delete newSelectedFilter.canClear;
                delete newSelectedFilter.sortIdx;
                delete newSelectedFilter.selectedTemplate;
                delete newSelectedFilter.allowedEmailDomains;
                delete newSelectedFilter.domainSelectionRemoved;
                // Strip hierarchical term tree — it's re-fetched on load and must not bloat the URL
                delete newSelectedFilter.hierarchicalTerms;
                delete newSelectedFilter.ambiguousTermLabels;
                delete newSelectedFilter.showParentInSelectionPill;
                delete (newSelectedFilter as any).termSetId;
                delete (newSelectedFilter as any).termGroupId;

                return newSelectedFilter;
            }
        });

        return selectedFilters.filter(Boolean);
    }

    private sanitizeTaxonomyRefinementValue(rawValue: string): string {
        if (!rawValue || typeof rawValue !== 'string') {
            return rawValue;
        }

        const decodedValue = TaxonomyHelper.decodeHexString(rawValue);
        if (!decodedValue) {
            return rawValue;
        }

        const tokenRegex = /^((?:GP0|GPP|L0)\|#0?)([-0-9a-f]+)(\|.*)?$/i;
        const tokenMatch = tokenRegex.exec(decodedValue);
        if (!tokenMatch) {
            return rawValue;
        }

        const guidCandidate = tokenMatch[2];
        const extractedGuid = TaxonomyHelper.extractGuidFromTermId(guidCandidate);
        if (!extractedGuid || extractedGuid === guidCandidate) {
            return rawValue;
        }

        return this.encodeTaxonomyRefinementToken(`${tokenMatch[1]}${extractedGuid}${tokenMatch[3] || ''}`);
    }

    private normalizeHierarchicalLeafRefinementValue(rawValue: string): string {
        const leafTokenPattern = /L0\|#0?([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\|/i;
        const singleTokenMatch = leafTokenPattern.exec(rawValue);
        if (singleTokenMatch?.index === 0) {
            // Older deep links contain decoded L0 values. Use the label-independent exact term token.
            return this.encodeTaxonomyRefinementToken(`GP0|#${singleTokenMatch[1]}`);
        }

        return rawValue.replace(/"L0\|#0?([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\|(?:[^"\\]|\\.)*"/gi, (_token, guid: string) => {
            return this.encodeTaxonomyRefinementToken(`GP0|#${guid}`);
        });
    }

    private isMultiValueFilter(filterConfiguration: IDataFilterConfiguration | IHierarchicalFilterConfiguration): boolean {
        return !!filterConfiguration.isMulti;
    }

    private encodeTaxonomyRefinementToken(token: string): string {
        const hex = token
            .split('')
            .map(char => (char.codePointAt(0) || 0).toString(16).padStart(2, '0'))
            .join('');

        return `"ǂǂ${hex}"`;
    }

    /**
     * Binds event fired from filter value web components ('When an single filter value is selected')
     */
    private bindFilterEvents() {

        this.componentRef.current.addEventListener(ExtensibilityConstants.EVENT_FILTER_UPDATED, ((ev: CustomEvent) => {

            // We ensure the event if not propagated outside the component (i.e. other Web Part instances)
            ev.stopImmediatePropagation();

            const dataFilterInfo = ev.detail as IDataFilterInfo & { selectionStartedAt?: number };

            // Only process the filter event if it belongs to this web part instance
            if (dataFilterInfo.instanceId === this.props.instanceId) {
                this.beginResultsUpdate(dataFilterInfo.filterName, () => {
                    const debugContext = this._enableUpdateDebugLogging
                        ? this.createUpdateDebugContext(dataFilterInfo.filterName, ExtensibilityConstants.EVENT_FILTER_UPDATED, dataFilterInfo.selectionStartedAt)
                        : undefined;

                    if (debugContext) {
                        this.logUpdateStep(debugContext, 'event:received', {
                            selectedValueCount: (dataFilterInfo.filterValues || []).filter(value => value.selected).length
                        });
                    }

                    // Need the 'selected' because web components are stateless so we need to know if the filter has been selected or removed
                    this.onFilterValuesUpdated(dataFilterInfo, debugContext);
                });
            }

        }));
    }

    /**
     * Binds event fired from filter value web components ('When all filter values are applied (multi values filter)')
     */
    private bindApplyFiltersEvents() {

        this.componentRef.current.addEventListener(ExtensibilityConstants.EVENT_FILTER_APPLY_ALL, ((ev: CustomEvent) => {

            ev.stopImmediatePropagation();

            const eventDetail = ev.detail as { instanceId: string };

            // Only process the event if it belongs to this web part instance
            if (eventDetail.instanceId === this.props.instanceId) {
                const startedAt = performance.now();
                const currentUiFilters = this.state.currentUiFilters;
                console.info('[PnP Modern Search][Search Filters] applyAll:start', {
                    instanceId: this.props.instanceId
                });

                this.beginResultsUpdate(currentUiFilters.find(filter => filter.values.some(value => value.selected))?.filterName, () => {
                    const submittedFilters = this.getSelectedFiltersFromUIFilters(currentUiFilters);
                    if (this.rejectUnsupportedFilterCombination(submittedFilters)) return;

                    // Set the filter links in URL
                    this.setFiltersDeepLink(submittedFilters);

                    // Refresh the UI
                    this.getFiltersToDisplay(this.props.availableFilters, currentUiFilters, this.props.filtersConfiguration);

                    this.setState({
                        submittedFilters: submittedFilters,
                        filterCombinationError: undefined
                    }, () => {
                        console.info('[PnP Modern Search][Search Filters] applyAll:submittedStateCommitted', {
                            submittedFilterCount: submittedFilters.length,
                            totalMs: (performance.now() - startedAt).toFixed(1),
                            instanceId: this.props.instanceId
                        });
                    });

                    // Send selected filters to the data source
                    this.props.onUpdateFilters(submittedFilters);

                    console.info('[PnP Modern Search][Search Filters] applyAll:onUpdateFiltersDispatched', {
                        totalMs: (performance.now() - startedAt).toFixed(1),
                        instanceId: this.props.instanceId
                    });
                });
            }

        }));
    }

    /**
     * Binds event fired from filter value web components ('When all filter values are cleared (multi values filter)')
     */
    private bindClearFiltersEvents() {

        this.componentRef.current.addEventListener(ExtensibilityConstants.EVENT_FILTER_CLEAR_ALL, ((ev: CustomEvent) => {

            ev.stopImmediatePropagation();

            const eventDetail = ev.detail as { filterName: string; instanceId: string };

            // Only process the event if it belongs to this web part instance
            if (eventDetail.instanceId !== this.props.instanceId) {
                return;
            }

            const startedAt = performance.now();
            console.info('[PnP Modern Search][Search Filters] clearAll:start', {
                filterName: eventDetail.filterName,
                instanceId: this.props.instanceId
            });

            this.beginResultsUpdate(eventDetail.filterName, () => {
                const updatedfilters = this.getFiltersAfterClear(this.state.currentUiFilters, eventDetail.filterName);
                const updateSubmittedFilters = this.getSubmittedFiltersAfterClear(this.state.submittedFilters, eventDetail.filterName);

                this.setState(() => ({
                    submittedFilters: updateSubmittedFilters,
                    filterCombinationError: undefined
                }));

                // Refresh the UI
                this.getFiltersToDisplay(this.props.availableFilters, updatedfilters, this.props.filtersConfiguration);

                // Check whether there are applied filters
                if (this.hasAppliedFilters(updateSubmittedFilters)) {
                    // If yes - update query string
                    this.setFiltersDeepLink(updateSubmittedFilters);
                } else {
                    // If no - remove query string
                    this.resetFiltersDeepLink();
                }

                // Send selected filters to the data source
                this.props.onUpdateFilters(updateSubmittedFilters);

                console.info('[PnP Modern Search][Search Filters] clearAll:done', {
                    filterName: eventDetail.filterName,
                    submittedFilterCount: updateSubmittedFilters.length,
                    totalMs: (performance.now() - startedAt).toFixed(1),
                    instanceId: this.props.instanceId
                });
            });

        }));
    }

    /**
     * Binds events fired from the filter operator components
     */
    private bindFilterValueOperatorUpdated() {

        this.componentRef.current.addEventListener(ExtensibilityConstants.EVENT_FILTER_VALUE_OPERATOR_UPDATED, ((ev: CustomEvent) => {

            ev.stopImmediatePropagation();

            const eventDetail = ev.detail as { filterName: string; operator: any; instanceId: string };

            // Only process the event if it belongs to this web part instance
            if (eventDetail.instanceId !== this.props.instanceId) {
                return;
            }

            const startedAt = performance.now();
            console.info('[PnP Modern Search][Search Filters] operatorUpdate:start', {
                filterName: eventDetail.filterName,
                operator: eventDetail.operator,
                instanceId: this.props.instanceId
            });

            this.beginResultsUpdate(eventDetail.filterName, () => {
                // Find the filter wit hthis specific name
                const filters = cloneDeep(this.state.currentUiFilters).map(filter => {
                    if (filter.filterName === eventDetail.filterName) {

                        filter.operator = eventDetail.operator;
                        filter.canApply = false;
                    }

                    return filter;
                });

                const sortedFilters = sortBy(filters, 'sortIdx');
                const submittedFilters = this.getSelectedFiltersFromUIFilters(sortedFilters);
                if (this.rejectUnsupportedFilterCombination(submittedFilters)) return;

                this.setState({
                    currentUiFilters: sortedFilters,
                    submittedFilters,
                    filterCombinationError: undefined
                }, () => {

                    if (this.hasAppliedFilters(submittedFilters)) {
                        this.setFiltersDeepLink(submittedFilters);
                    } else {
                        this.resetFiltersDeepLink();
                    }

                    this.props.onUpdateFilters(submittedFilters);

                    console.info('[PnP Modern Search][Search Filters] operatorUpdate:stateCommitted', {
                        filterName: eventDetail.filterName,
                        operator: eventDetail.operator,
                        submittedFilterCount: submittedFilters.length,
                        totalMs: (performance.now() - startedAt).toFixed(1),
                        instanceId: this.props.instanceId
                    });
                });
            });

        }));
    }

    // Build the template context
    private getTemplateContext(): ISearchFiltersTemplateContext {
        return {
            filters: this.state.currentUiFilters,
            selectedFilters: this.state.submittedFilters,
            instanceId: this.props.instanceId,
            theme: this.props.themeVariant,
            strings: commonStrings.Filters,
            selectedOnce: this.state.currentUiFilters.some(currentFilter => currentFilter.selectedOnce),
            properties: {
                ...this.props.properties
            },
        };
    }

    /**
     * Retrieves the default filters from the URL and set them as initial state
     */
    /**
     * Normalizes the values of one filter read from a deep link. Clauses from the URL are dropped
     * and rebuilt from trusted data: Type values from the mapping, other values from the matching
     * provider value. A value that needs such a clause which is not available yet is reported as
     * unresolved so the caller can wait for the provider response.
     */
    private sanitizeDeepLinkFilter(filter: IDataFilter): { filter: IDataFilter; values: IDataFilter['values']; unresolvedKql: boolean } {
        const filterConfiguration = DataFilterHelper.getConfigurationForFilter(filter, this.props.filtersConfiguration);
        let unresolvedKql = false;

        const values = (filter.values || []).filter((value: any) => {
            return !!value?.value && `${value.value}`.trim().length > 0;
        }).map((value: any) => {
            const normalizedValue = this.sanitizeTaxonomyRefinementValue(`${value.value ?? ''}`);
            const safeValue = { ...value };
            delete safeValue.kql;
            delete safeValue.requiresKql;

            if (filterConfiguration?.selectedTemplate === BuiltinFilterTemplates.Type) {
                const category = this.props.typeRefinementMapping.getTypeCategory(normalizedValue);
                const extension = /^filetype:([\s\S]+)$/i.exec(normalizedValue);
                const kql = category?.kql || (extension && `filetype:${StringHelper.quoteStringRefinementValue(extension[1])}`);
                return kql ? { ...safeValue, value: normalizedValue, kql } : null;
            }

            const providerFilter = (this.props.availableFilters || [])
                .find(available => available.filterName === filter.filterName);
            const trustedValue = (providerFilter?.values || [])
                .find(available => `${available.value}` === normalizedValue);
            if (value.requiresKql && !trustedValue?.kql) {
                unresolvedKql = true;
            }

            return {
                ...safeValue,
                ...(trustedValue?.kql ? { kql: trustedValue.kql } : {}),
                value: filterConfiguration?.selectedTemplate === BuiltinFilterTemplates.Hierarchical
                    ? this.normalizeHierarchicalLeafRefinementValue(normalizedValue)
                    : normalizedValue
            };
        }).filter(Boolean);

        return { filter, values, unresolvedKql };
    }

    /**
     * Decides what to do with deep-link values whose query clause is missing. Defers once while the
     * provider may still answer, and accepts the link without the clause once Results completed, so a
     * refinement that never arrives cannot block the link forever. Returns true when the caller waits.
     */
    private deferOrAcceptUnresolvedDeepLinkKql(hasUnresolvedKql: boolean, providerResponseCompleted: boolean, queryString: string): boolean {
        if (!hasUnresolvedKql) {
            return false;
        }

        if (!providerResponseCompleted) {
            this.warnWaitingForDeepLinkKql(queryString);
            this._pendingDeepLink = true;
            return true;
        }

        console.warn('[PnP Modern Search][Search Filters] A deep-link selection was applied without its query clause because the provider did not return that refinement.');
        return false;
    }

    /**
     * Tells once per link that a selection waits for a query clause from the provider, and renders
     * the filters so the page is not empty while it waits.
     */
    private warnWaitingForDeepLinkKql(queryString: string): void {
        if (this._lastWarnedMissingKqlDeepLink === queryString) {
            return;
        }

        console.warn('[PnP Modern Search][Search Filters] A deep-link selection requires a query clause from the current provider; waiting for its matching filter value.');
        this._lastWarnedMissingKqlDeepLink = queryString;
        if (this.state.currentUiFilters.length === 0) {
            this.getFiltersToDisplay(this.props.availableFilters, [], this.props.filtersConfiguration).catch(error =>
                Log.error('SearchFiltersContainer', error)
            );
        }
    }

    private getFiltersDeepLink(providerResponseCompleted: boolean = false) {

        const queryString = this.getFiltersDeepLinkQueryString();

        if (!queryString) {
            this._lastProcessedDeepLink = '';
            this._pendingDeepLink = false;
            this._lastWarnedMissingKqlDeepLink = '';
            return;
        }

        if (this._lastProcessedDeepLink === queryString) {
            return;
        }

        if (queryString) {

            try {

                const parsedFilters: IDataFilter[] = JSON.parse(decodeURIComponent(queryString));
                const sanitized = parsedFilters.map(filter => this.sanitizeDeepLinkFilter(filter));
                const dataFilters: IDataFilter[] = sanitized
                    .map(entry => ({ ...entry.filter, values: entry.values }))
                    .filter(filter => filter.values && filter.values.length > 0);

                const hasUnresolvedKql = sanitized.some(entry => entry.unresolvedKql);
                if (this.deferOrAcceptUnresolvedDeepLinkKql(hasUnresolvedKql, providerResponseCompleted, queryString)) {
                    return;
                }
                this._pendingDeepLink = false;
                this._lastWarnedMissingKqlDeepLink = '';
                if (this.rejectUnsupportedFilterCombination(dataFilters)) {
                    this._lastProcessedDeepLink = queryString;
                    if (this.state.currentUiFilters.length === 0 && !this.hasAppliedFilters(this.state.submittedFilters)) {
                        this.getFiltersToDisplay(this.props.availableFilters, [], this.props.filtersConfiguration).catch(error =>
                            Log.error('SearchFiltersContainer', error)
                        );
                    }
                    return;
                }

                const currentUiFilters = dataFilters.map(filter => {

                    const filterConfiguration = DataFilterHelper.getConfigurationForFilter(filter, this.props.filtersConfiguration);

                    return {
                        displayName: filterConfiguration.displayValue?.trim() ? filterConfiguration.displayValue : filter.filterName,
                        expandByDefault: filterConfiguration.expandByDefault,
                        filterName: filter.filterName,
                        isMulti: this.isMultiValueFilter(filterConfiguration),
                        selectedTemplate: filterConfiguration.selectedTemplate,
                        allowedEmailDomains: filterConfiguration.selectedTemplate === BuiltinFilterTemplates.StaticPeople
                            ? (filterConfiguration as IStaticPeopleFilterConfiguration).allowedEmailDomains
                            : undefined,
                        showCount: filterConfiguration.showCount,
                        showWarningMarker: false,
                        showLimitExceededWarning: false,
                        limitExceededWarningText: undefined,
                        showPeopleTemplateMappingWarning: false,
                        peopleTemplateMappingWarningText: undefined,
                        warningMessages: undefined,
                        warningMarkerTooltipText: undefined,
                        selectedOnce: true,
                        operator: filter.operator,
                        values: (filter.values as IDataFilterValueInternal[]).map((value: IDataFilterValueInternal) => {
                            value.selected = true;
                            value.selectedOnce = true;
                            return value;
                        }),
                        canApply: false,
                        canClear: true,
                        sortIdx: filterConfiguration.sortIdx,
                        termSetId: (filterConfiguration as IHierarchicalFilterConfiguration).termSetId,
                        termGroupId: (filterConfiguration as IHierarchicalFilterConfiguration).termGroupId
                    } as unknown as IDataFilterInternal;
                });

                // Avoid re-applying identical deep-link filters on every URL change event.
                // This prevents feedback loops where pushState/popstate keeps triggering identical updates.
                if (isEqual(this.state.submittedFilters, dataFilters)) {
                    this._lastProcessedDeepLink = queryString;
                    return;
                }

                this._lastProcessedDeepLink = queryString;

                // Update selected filters in the UI
                this.setState({
                    currentUiFilters: currentUiFilters,
                    submittedFilters: dataFilters,
                    filterCombinationError: undefined
                }, () => {
                    // Rebuild available values using restored deep-link selection state.
                    // This ensures static people selection remains marked after reload.
                    this.getFiltersToDisplay(this.props.availableFilters, currentUiFilters, this.props.filtersConfiguration);

                    // Update the connected data source only after UI state has been restored.
                    // This prevents a stale getFiltersToDisplay() pass from overwriting deep-link selections on refresh.
                    if (dataFilters.some(filter => this.getHierarchicalDisplayConfiguration(filter))) {
                        this.publishHierarchicalDeepLinkLabels(dataFilters).catch(error =>
                            Log.error('SearchFiltersContainer', error)
                        );
                    } else {
                        this.props.onUpdateFilters(dataFilters);
                    }
                });

            } catch {
                this._lastProcessedDeepLink = '';

                this.setState(prevState => ({
                    currentUiFilters: this.resetSelectedFilterValues(prevState.currentUiFilters),
                    submittedFilters: []
                }), () => {
                    this.getFiltersToDisplay(this.props.availableFilters, [], this.props.filtersConfiguration);
                    this.props.onUpdateFilters([]);
                });

                Log.verbose(`[SearchFiltersContainer.getFiltersDeepLink]`, `Filters format in the query string is invalid.`);
            }
        }
    }

    private getHierarchicalDisplayConfiguration(filter: IDataFilter): IHierarchicalFilterConfiguration | undefined {
        const configuration: IHierarchicalFilterConfiguration = DataFilterHelper.getConfigurationForFilter(filter, this.props.filtersConfiguration);
        return configuration?.selectedTemplate === BuiltinFilterTemplates.Hierarchical && configuration.showParentInSelectionPill
            ? configuration
            : undefined;
    }

    private async publishHierarchicalDeepLinkLabels(filters: IDataFilter[]): Promise<void> {
        const labelledFilters = await Promise.all(filters.map(async filter => {
            const configuration = this.getHierarchicalDisplayConfiguration(filter);
            if (!configuration) return filter;

            const hierarchy: Pick<IFilterInternalWithWarning, 'hierarchicalTerms'> = {};
            await this.populateHierarchicalTerms(hierarchy, { filterName: filter.filterName, values: [] }, [],
                { ...configuration, hideNodesNotInDataSet: false });
            return hierarchy.hierarchicalTerms
                ? { ...filter, values: this.addHierarchicalDisplayLabels(filter.values, hierarchy.hierarchicalTerms) }
                : filter;
        }));

        if (this.state.submittedFilters === filters) {
            this.setState({ submittedFilters: labelledFilters });
            this.props.onUpdateFilters(labelledFilters);
        }
    }

    /**
     * Set the current selected filters as query string in the URL for deep linking
     * @param submittedFilters the current submitted filters
     */
    private setFiltersDeepLink(submittedFilters: IDataFilter[]) {

        const sanitizedSubmittedFilters: IDataFilter[] = (submittedFilters || []).map(filter => {
            return {
                ...filter,
                values: (filter.values || []).map((value: IFilterValueWithDisplayLabel) => {
                    const safeValue = { ...value };
                    delete safeValue.displayLabel;
                    delete safeValue.kql;
                    delete (safeValue as typeof safeValue & { requiresKql?: boolean }).requiresKql;
                    const configuration = (this.props.filtersConfiguration || []).find(item => item.filterName === filter.filterName);
                    if (value.kql && configuration?.selectedTemplate !== BuiltinFilterTemplates.Type) {
                        (safeValue as typeof safeValue & { requiresKql?: boolean }).requiresKql = true;
                    }
                    return {
                        ...safeValue,
                        value: this.sanitizeTaxonomyRefinementValue(`${value.value ?? ''}`)
                    };
                })
            };
        });

        let filtersDeepLinkUrl: string;
        if (sanitizedSubmittedFilters.length > 0) {
            filtersDeepLinkUrl = UrlHelper.addOrReplaceQueryStringParam(globalThis.location.href, this.deeplinkQueryStringParam, JSON.stringify(sanitizedSubmittedFilters));
        } else {
            filtersDeepLinkUrl = UrlHelper.removeQueryStringParam(this.deeplinkQueryStringParam, globalThis.location.href);
        }

        filtersDeepLinkUrl = this.removeLegacyFiltersDeepLink(filtersDeepLinkUrl);

        this._lastProcessedDeepLink = UrlHelper.getQueryStringParam(this.deeplinkQueryStringParam, filtersDeepLinkUrl) || '';

        this._isUpdatingDeepLink = true;
        globalThis.history.pushState({ path: filtersDeepLinkUrl }, '', filtersDeepLinkUrl);
        this._isUpdatingDeepLink = false;
    }

    private resetFiltersDeepLink() {
        // Reset filters query string
        const filtersDeepLinkUrl = this.removeLegacyFiltersDeepLink(
            UrlHelper.removeQueryStringParam(this.deeplinkQueryStringParam, globalThis.location.href)
        );
        this._lastProcessedDeepLink = '';
        this._isUpdatingDeepLink = true;
        globalThis.history.pushState({ path: filtersDeepLinkUrl }, '', filtersDeepLinkUrl);
        this._isUpdatingDeepLink = false;
    }

    /**
     * Subscribes to URL query string change events using SharePoint page router
     * https://docs.microsoft.com/en-us/sharepoint/dev/spfx/web-parts/guidance/intercepting-query-changes-in-webparts
     */
    private _handleQueryStringChange() {

        ((history) => {
            let pushState = history.pushState;
            history.pushState = (state, key, path) => {
                pushState.apply(history, [state, key, path]);
                if (!this._isUpdatingDeepLink) {
                    this.getFiltersDeepLink();
                }
            };
        })(globalThis.history);

        // When the browser 'back' or 'forward' button is pressed
        globalThis.onpopstate = () => {

            const queryString = this.getFiltersDeepLinkQueryString();

            // Initial state where no filter are selected
            if (!queryString) {

                this.setState(prevState => ({
                    currentUiFilters: this.resetSelectedFilterValues(prevState.currentUiFilters),
                    submittedFilters: []
                }));

                // Notify connected Web Parts
                this.props.onUpdateFilters([]);
            }

            this.getFiltersDeepLink();
        };
    }

    private getFiltersDeepLinkQueryString(): string | null {
        const href = globalThis.location.href;
        const queryParams = new URL(href).searchParams;
        const scopedParameterName = this.findQueryStringParameterName(queryParams, this.deeplinkQueryStringParam);

        if (scopedParameterName !== null) {
            return UrlHelper.getQueryStringParam(scopedParameterName, href) || '';
        }

        const legacyParameterName = this.findQueryStringParameterName(queryParams, DEEPLINK_QUERYSTRING_PARAM_BASE);
        if (legacyParameterName === null) {
            return null;
        }

        const legacyQueryString = UrlHelper.getQueryStringParam(legacyParameterName, href);
        if (this.isOnlySearchFiltersInstanceOnPage()) {
            return legacyQueryString;
        }

        if (legacyQueryString && this._lastWarnedAmbiguousLegacyDeepLink !== legacyQueryString) {
            console.warn(`[PnP Modern Search][Search Filters] Ignoring legacy 'f' URL parameter for instance '${this.props.instanceId}' because multiple Search Filters web parts are present. Use 'f_<instanceId>' to target a specific web part.`);
            this._lastWarnedAmbiguousLegacyDeepLink = legacyQueryString;
        }

        return null;
    }

    private findQueryStringParameterName(queryParams: URLSearchParams, expectedName: string): string | null {
        const normalizedName = expectedName.toLowerCase();
        let matchedName: string | null = null;
        queryParams.forEach((_value, name) => {
            if (matchedName === null && name.toLowerCase() === normalizedName) {
                matchedName = name;
            }
        });
        return matchedName;
    }

    private isOnlySearchFiltersInstanceOnPage(): boolean {
        const instanceIds = Array.from(document.querySelectorAll('[data-sp-feature-tag^="pnpSearchFiltersWebPart"]'))
            .map(element => element.getAttribute('data-sp-feature-instance-id'))
            .filter((instanceId): instanceId is string => !!instanceId);

        return instanceIds.length === 1 && instanceIds[0] === this.props.instanceId;
    }

    private removeLegacyFiltersDeepLink(url: string): string {
        if (!this.isOnlySearchFiltersInstanceOnPage()) {
            return url;
        }

        const hashIndex = url.indexOf('#');
        const hash = hashIndex === -1 ? '' : url.substring(hashIndex);
        const urlWithoutHash = hashIndex === -1 ? url : url.substring(0, hashIndex);
        const queryIndex = urlWithoutHash.indexOf('?');
        if (queryIndex === -1) {
            return url;
        }

        const baseUrl = urlWithoutHash.substring(0, queryIndex);
        const parameters = urlWithoutHash.substring(queryIndex + 1).split('&');
        const remainingParameters = parameters.filter(parameter =>
            parameter.split('=', 1)[0].toLowerCase() !== DEEPLINK_QUERYSTRING_PARAM_BASE.toLowerCase()
        );

        if (remainingParameters.length === parameters.length) {
            return url;
        }

        return `${baseUrl}${remainingParameters.length > 0 ? `?${remainingParameters.join('&')}` : ''}${hash}`;
    }

    private resetSelectedFilterValues(currentUiFilters: IDataFilterInternal[]): IDataFilterInternal[] {

        const updatedfilters = currentUiFilters.map(selectedFilter => {
            const updatedFilter = cloneDeep(selectedFilter);
            updatedFilter.values = [];
            (updatedFilter as IFilterInternalWithWarning).domainSelectionRemoved = false;
            return updatedFilter;
        });

        return updatedfilters;
    }
}
