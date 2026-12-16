declare interface ISearchFiltersWebPartStrings {
    General: {
        PlaceHolder: {
            EditLabel: string;
            IconText: string;
            Description: string;
            ConfigureBtnLabel: string;
        },
        NoAvailableFilterMessage: string;
        WebPartDefaultTitle: string;
        StaticPeoplePicker: {
            RemoveSelectedUserTitle: string;
            SearchUsersPlaceholder: string;
            LoadingTenantUsersLabel: string;
            NoUsersFoundMessage: string;
            UnverifiedDomainsWarning: string;
            DisallowedDomainsWarning: string;
        };
    },
    PropertyPane: {
        ConnectionsPage: {
            UseDataResultsWebPartLabel: string;
            UseDataResultsFromComponentsLabel: string;
            UseDataResultsFromComponentsDescription: string;
            LinkToVerticalLabel: string;
            LinkToVerticalLabelHoverMessage: string;
            BidirectionalConnectionWarning: string;
        },
        FiltersSettingsPage: {
            SettingsGroupName: string;
            FilterOperator: string;
        },
        DataFilterCollection: {
            SelectFilterComboBoxLabel: string;
            RefinerCheckVerified: string;
            RefinerCheckUnknown: string;
            RefinerCheckFailed: string;
            RefinerCheckNotRefinable: string;
            FilterNameLabel: string;
            FilterMaxBuckets: string;
            FilterMaxBucketsWarning: string;
            FilterLimitReachedWarningToggle: string;
            FilterLimitReachedWarningMessage: string;
            EditModeRefinerLimitReachedWarningMessage: string;
            PeopleTemplateQUserMappingWarning: string;
            FilterDisplayName: string;
            FilterTemplate: string;
            AllowedEmailDomains: string;
            AllowedEmailDomainsPlaceholder: string;
            AllowedEmailDomainsInvalid: string;
            AllowedEmailDomainsButton: string;
            AllowedEmailDomainsDialogDescription: string;
            AllowedEmailDomainsNewDomain: string;
            AllowedEmailDomainsAdd: string;
            AllowedEmailDomainsRemove: string;
            AllowedEmailDomainsEmpty: string;
            AllowedEmailDomainsInvalidEntry: string;
            FilterExpandByDefault: string;
            ExpandAllNodesByDefault: string;
            ShowParentInSelectionPill: string;
            HideNodesNotInDataSet: string;
            FilterType: string;
            FilterTypeRefiner: string;
            FilterTypeStaticFilter: string;
            CustomizeFiltersBtnLabel: string;
            CustomizeFiltersHeader: string;
            CustomizeFiltersDescription: string;
            CustomizeFiltersFieldLabel: string;
            ShowCount: string;
            TermSetId: string;
            TermGroupId: string;
            Operator: string;
            ANDOperator: string;
            OROperator: string;
            IsMulti: string;
            Templates: {
                CheckBoxTemplate: string;
                DateRangeTemplate: string;
                ComboBoxTemplate: string;
                PeopleTemplate: string;
                StaticPeopleTemplate: string;
                DateIntervalTemplate: string;
                TaxonomyPickerTemplate: string;
                HierarchicalFilterTemplate: string;
                TypeTemplate: string;
            },
            SortBy: string;
            SortDirection: string;
            SortByName: string;
            SortByCount: string;
            SortAscending: string;
            SortDescending: string;
        },
        LayoutPage: {
            AvailableLayoutsGroupName: string;
            LayoutTemplateOptionsGroupName: string;
            ClearAllFiltersGroupName: string;
            ShowClearAllFiltersToggleLabel: string;
            ClearAllActionText: string;
            TemplateUrlFieldLabel: string;
            TemplateUrlPlaceholder: string;
            ErrorTemplateExtension: string;
            ErrorTemplateResolve: string;
            FiltersTemplateFieldLabel: string;
            FiltersTemplatePanelHeader: string;
        },
        InformationPage: {
            Extensibility: {
                PanelHeader: string;
                PanelDescription: string;
            }
        }
    },
    Styling: {
        StylingOptionsGroupName: string;
        FilterBackgroundColorLabel: string;
        FilterBorderColorLabel: string;
        FilterBorderThicknessLabel: string;
        ResetToDefaultLabel: string;
        ResetToDefaultDescription: string;
    },
    TypeFilter:
    {
        Word: string;
        Excel: string;
        PowerPoint: string;
        Visio: string;
        OneNote: string;
        Pdf: string;
        Image: string;
        Video: string;
        Audio: string;
        Archive: string;
        Email: string;
        Design: string;
        Font: string;
        Text: string;
        Markdown: string;
        Code: string;
        WebPage: string;
        Site: string;
        Page: string;
        News: string;
        List: string;
        ListItem: string;
        Folder: string;
        DocumentSet: string;
    }
}

declare module 'SearchFiltersWebPartStrings' {
    const strings: ISearchFiltersWebPartStrings;
    export = strings;
}
