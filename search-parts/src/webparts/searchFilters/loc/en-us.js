define([], function () {
    return {
        General: {
            PlaceHolder: {
                EditLabel: "Edit",
                IconText: "Search Filters by @PnP",
                Description: "Displays filters from a connected search results Web Part",
                ConfigureBtnLabel: "Configure"
            },
            NoAvailableFilterMessage: "No available filter to display.",
            WebPartDefaultTitle: "Search Filters Web Part",
            StaticPeoplePicker: {
                RemoveSelectedUserTitle: "Remove {0}",
                SearchUsersPlaceholder: "Search users",
                LoadingTenantUsersLabel: "Loading tenant users...",
                NoUsersFoundMessage: "No users found.",
                UnverifiedDomainsWarning: "Some selected people could not be verified against the allowed domains and were kept.",
                DisallowedDomainsWarning: "A selected person was removed because their email domain is not allowed."
            }
        },
        PropertyPane: {
            ConnectionsPage: {
                UseDataResultsWebPartLabel: "Connect to a search results Web Part",
                UseDataResultsFromComponentsLabel: "Use data from these Web Parts",
                UseDataResultsFromComponentsDescription: "If you connect more than one Web Part, the filter values and counts will be merged for similar filter names.",
                LinkToVerticalLabel: "Display filters only when the following verticals are selected",
                LinkToVerticalLabelHoverMessage: "The filters will be displayed only if the selected vertical matches with the ones configured for this Web Part. Otherwise, the Web part will be blank (no margin and no padding) in display mode.",
                BidirectionalConnectionWarning: "One or more connected search results Web Parts have not been configured to connect back to this filters Web Part. Both web parts must be connected to each other for filters to work correctly."
            },
            FiltersSettingsPage: {
                SettingsGroupName: "Filters settings",
                FilterOperator: "Operator to use between filters"
            },
            DataFilterCollection: {
                SelectFilterComboBoxLabel: "Select field",
                RefinerCheckVerified: "Refinable in schema snapshot",
                RefinerCheckUnknown: "Not verified in schema snapshot",
                RefinerCheckFailed: "Schema snapshot check failed",
                RefinerCheckNotRefinable: "Not refinable in schema snapshot",
                FilterNameLabel: "Filter field",
                FilterMaxBuckets: "# of values",
                FilterMaxBucketsWarning: "The maximum number of values is 1000",
                FilterLimitReachedWarningToggle: "Show warning when limit is reached",
                FilterLimitReachedWarningMessage: "Result limit reached — not all matching items are shown. Refine your search to narrow the list",
                EditModeRefinerLimitReachedWarningMessage: "In Edit mode, refiners are limited to a maximum of 100 items.",
                PeopleTemplateQUserMappingWarning: "People template warning: values do not look like user identities. This property may not be mapped to a Q_USER crawled property.",
                FilterDisplayName: "Display name",
                FilterTemplate: "Template",
                AllowedEmailDomains: "Allowed email domains",
                AllowedEmailDomainsPlaceholder: "contoso.com; fabrikam.com",
                AllowedEmailDomainsInvalid: "Enter valid email domains separated by semicolons or commas.",
                AllowedEmailDomainsButton: "Domains ({0})",
                AllowedEmailDomainsDialogDescription: "Only people whose email address belongs to one of these domains can be selected. Leave the list empty to allow everyone.",
                AllowedEmailDomainsNewDomain: "Domain to add",
                AllowedEmailDomainsAdd: "Add",
                AllowedEmailDomainsRemove: "Remove {0}",
                AllowedEmailDomainsEmpty: "No domains configured. Everyone can be selected.",
                AllowedEmailDomainsInvalidEntry: "Enter a valid domain, for example contoso.com.",
                FilterExpandByDefault: "Expand by default",
                ExpandAllNodesByDefault: "Expand all nodes by default",
                ShowParentInSelectionPill: "Show parent term in selection pills",
                HideNodesNotInDataSet: "Hide nodes not in the current data set",
                // FilterType: "Filter type",
                FilterTypeRefiner: "This filter template acts as a refiner and receives/sends available/selected values from/to the connected data source.",
                FilterTypeStaticFilter: "This filter template acts as a static filter and only sends arbitrary selected values to the connected data source. Incoming filter values are not taken into account.",
                CustomizeFiltersBtnLabel: "Edit",
                CustomizeFiltersHeader: "Edit filters",
                CustomizeFiltersDescription: "Suggested fields come from connected results. SharePoint tests can confirm fields that return refiner values, but do not validate the search schema. You can also enter a field manually. Static and custom filters can use different rules. For more details see https://microsoft-search.github.io/pnp-modern-search/usage/search-filters/#filter-settings",
                CustomizeFiltersFieldLabel: "Customize filters",
                ShowCount: "Show count",
                TermSetId: "Termset id",
                TermGroupId: "Term group id",
                Operator: "Operator between values",
                ANDOperator: "AND",
                OROperator: "OR",
                IsMulti: "Multi values",
                Templates: {
                    CheckBoxTemplate: "Check box",
                    DateRangeTemplate: "Date range",
                    ComboBoxTemplate: "Combo box",
                    DateIntervalTemplate: "Date interval",
                    PeopleTemplate: "People Template",
                    StaticPeopleTemplate: "People Picker",
                    TaxonomyPickerTemplate: "Taxonomy picker",
                    HierarchicalFilterTemplate: "Hierarchical filter",
                    TypeTemplate: "Type",
                },
                SortBy: "Sort values by",
                SortDirection: "Sort direction",
                SortByName: "By name",
                SortByCount: "By count",
                SortAscending: "Ascending",
                SortDescending: "Descending"
            },
            LayoutPage: {
                ClearAllFiltersGroupName: "Clear all filters",
                ShowClearAllFiltersToggleLabel: "Show \"Clear all\" button",
                ClearAllActionText: "Clear all",
                AvailableLayoutsGroupName: "Available layouts",
                LayoutTemplateOptionsGroupName: "Layout options",
                TemplateUrlFieldLabel: "Use an external template URL",
                TemplateUrlPlaceholder: "https://myfile.html",
                ErrorTemplateExtension: "The template must be a valid .txt, .htm or .html file",
                ErrorTemplateResolve: "Unable to resolve the specified template. Error details: '{0}'",
                FiltersTemplateFieldLabel: "Edit filters template",
                FiltersTemplatePanelHeader: "Edit filters template"
            },
            InformationPage: {
                Extensibility: {
                    PanelHeader: "Configure extensibility libraries to load at startup.",
                    PanelDescription: "Add/Remove your custom extensibility library IDs here. You can specify a display name and decide if the library should be loaded or not at startup. Only custom filter layouts, filter controls, web components and Handlebars helpers will be loaded here."
                }
            }
        },
        Styling: {
            StylingOptionsGroupName: "Styling Options",
            FilterBackgroundColorLabel: "Filter Background Color",
            FilterBorderColorLabel: "Filter Border Color",
            FilterBorderThicknessLabel: "Filter Border Thickness",
            ResetToDefaultLabel: "Reset to Default",
            ResetToDefaultDescription: "Reset all content styling options to their default values"
        },
        TypeFilter:
        {
            Word: "Word",
            Excel: "Excel",
            PowerPoint: "PowerPoint",
            Visio: "Visio",
            OneNote: "OneNote",
            Pdf: "PDF",
            Image: "Image",
            Video: "Video",
            Audio: "Audio",
            Archive: "Archive",
            Email: "Email",
            Design: "Design",
            Font: "Font",
            Text: "Text",
            Markdown: "Markdown",
            Code: "Code",
            WebPage: "Web page",
            Site: "Site",
            Page: "Page",
            News: "News",
            List: "List",
            ListItem: "List item",
            Folder: "Folder",
            DocumentSet: "Document set"
        }
    }
});