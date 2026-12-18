declare interface ICommonStrings {
    AdvancedSearch: {
      Translations: string;
      Language: string;
      Toggle: string;
      All: string;
      Scope: string;
      Scopes: string;
      Key: string;
      Label: string;
      Property: string;
      QueryParameter: string;
      ScopeParameter: string;
      InvalidConfiguration: string;
      InvalidScope: string;
    };
    Tokens: {
      SelectTokenLabel: string;
      Context: {
        ContextTokensGroupName: string;
        SiteAbsoluteUrl: string;
        SiteRelativeUrl: string;
        WebAbsoluteUrl: string;
        WebRelativeUrl: string;
        WebTitle: string;
        InputQueryText: string;
      },
      Custom: {
        CustomTokensGroupName: string;
        CustomValuePlaceholder: string;
        InvalidtokenFormatErrorMessage: string;
      },
      Date: {
        DateTokensGroupName: string;
        Today: string;
        Yesterday: string;
        Tomorrow: string;
        OneWeekAgo: string;
        OneMonthAgo: string;
        OneYearAgo: string;
      },
      Page: {
        PageTokensGroupName: string;
        PageId: string;
        PageTitle: string;
        PageCustom: string;
      },
      User: {
        UserTokensGroupName: string;
        UserName: string;
        Me: string;
        UserDepartment: string;
        UserCustom: string;
      }
    },
    General:{
      Version: string;
      InstanceId: string;
      About: string;
      Authors: string;
      Resources: {
        GroupName: string;
        Documentation: string;
        PleaseReferToDocumentationMessage: string;
      },
      Extensibility: {
        InvalidDataSourceInstance: string;
        DataSourceDefinitionNotFound: string;
        LayoutDefinitionNotFound: string;
        ProviderDefinitionNotFound: string;
		QueryModifierDefinitionNotFound: string;
        InvalidProviderInstance: string;
        InvalidLayoutInstance: string;
		InvalidQueryModifierInstance: string;
        DefaultExtensibilityLibraryName: string;
      },
      OnTextLabel: string;
      OffTextLabel: string;
      StaticArrayFieldName: string;
      DateFromLabel: string;
      DateTolabel: string;
      DatePickerStrings: {
          months: string[],
          shortMonths: string[],
          days: string[],
          shortDays: string[],
          goToToday: string,
          prevMonthAriaLabel: string,
          nextMonthAriaLabel: string,
          prevYearAriaLabel: string,
          nextYearAriaLabel: string,
          closeButtonAriaLabel: string,
          isRequiredErrorMessage: string,
          invalidInputErrorMessage: string
      };
      DateIntervalStrings: {
        AnyTime: string;
        PastDay: string;
        PastWeek: string;
        PastMonth: string;
        Past3Months: string;
        PastYear: string;
        Older: string;
      }
      SameTabOpenBehavior: string;
      NewTabOpenBehavior: string;
      PageOpenBehaviorLabel: string;
      EmptyFieldErrorMessage: string;
      TagPickerStrings: {
        NoResultsSearchMessage: string;
        SearchPlaceholder: string;
        RemoveButtonAriaLabel: string;
      }
      CurrentVerticalNotSelectedMessage: string;
    },
    DataSources: {
      SharePointSearch: {
        ConflictingTypeRefinerError: string;
        MixedKqlRefinementsError: string;
        SourceName: string;
        SourceConfigurationGroupName: string;
        QueryTextFieldLabel: string;
        QueryTextFieldInfoMessage: string;
        QueryTemplateFieldLabel: string;
        QueryTemplatePlaceHolderText: string;
        QueryTemplateFieldDescription: string;
        ResultSourceIdLabel: string;
        ResultSourceIdDescription: string;
        InvalidResultSourceIdMessage: string;
        EnableQueryRulesLabel: string;
        TrimDuplicates: string;
        RefinementFilters: string;
        RefinementFiltersDescription: string;
        EnableLocalizationLabel: string;
        EnableLocalizationOnLabel: string;
        EnableLocalizationOffLabel: string;
        QueryCultureLabel: string;
        QueryCultureUseUiLanguageLabel: string;
        SelectedPropertiesFieldLabel: string;
        SelectedPropertiesFieldDescription: string;
        SelectedPropertiesPlaceholderLabel: string;
        HitHighlightedPropertiesFieldLabel: string;
        HitHighlightedPropertiesFieldDescription: string;
        TermNotFound: string;
        ApplyQueryTemplateBtnText: string;
        EnableAudienceTargetingTglLabel: string;
        CollapseSpecificationLabel: string;
        CacheTimeoutLabel: string;
        True: string;
        False: string;
      },
      MicrosoftSearch: {
        QueryTextFieldLabel: string;
        QueryTextFieldInfoMessage: string;
        SourceName: string;
        SourceConfigurationGroupName: string;
        EntityTypesField: string;
        SelectedFieldsPropertiesFieldLabel: string;
        SelectedFieldsPropertiesFieldDescription: string;
        SelectedFieldsPlaceholderLabel: string;
        ContentSourcesFieldLabel: string;
        ContentSourcesFieldDescriptionLabel: string;
        ContentSourcesFieldPlaceholderLabel: string;
        ExternalMetadataPermissionWarning: string;
        ExternalMetadataLoadWarning: string;
        EnableTopResultsLabel: string;
        EnableSuggestionLabel: string;
        EnableModificationLabel: string;
        QueryTemplateFieldLabel: string;
        QueryTemplatePlaceHolderText: string;
        QueryTemplateFieldDescription: string;
        ApplyQueryTemplateBtnText: string;
        UseBetaEndpoint: string;
        TrimDuplicates: string;
        showSPEmbeddedContentLabel: string;
        showMSArchivedContentLabel: string;
        CollapseProperties: {
          EditCollapsePropertiesLabel: string;
          CollapsePropertiesDescription: string;
          CollapsePropertiesPropertyPaneFieldLabel: string;
          CollapseLimitFieldLabel: string;
          CollapsePropertiesFieldColumnPlaceholder: string;
        }
      },
      SearchCommon: {
        Sort: {
          SortPropertyPaneFieldLabel
          SortListDescription: string;
          SortDirectionAscendingLabel:string;
          SortDirectionDescendingLabel:string;
          SortErrorMessage:string;
          SortPanelSortFieldLabel:string;
          SortPanelSortFieldAria:string;
          SortPanelSortFieldPlaceHolder:string;
          SortPanelSortDirectionLabel:string;
          SortDirectionColumnLabel: string;
          SortFieldColumnLabel: string;
          SortFieldDefaultSortLabel: string;
          SortFieldUserSortLabel: string;
          SortFieldFriendlyNameLabel: string;
          EditSortLabel: string;
          SortInvalidSortableFieldMessage: string;
          SortFieldColumnPlaceholder: string;
          SortCheckVerified: string;
          SortCheckFailed: string;
          SortCheckNotSortable: string;
          SortCheckUnknown: string;
        };
      }
    },
    Controls: {
      TextDialogButtonText: string;
      TextDialogTitle: string;
      TextDialogCancelButtonText: string;
      TextDialogSaveButtonText: string;
      SelectItemComboPlaceHolder: string;
      AddStaticDataLabel: string;
      TextFieldApplyButtonText: string;
      SortByPlaceholderText: string;
      SortByDefaultOptionText: string;
      DownloadButtonText: string;
      DownloadCSVButtonText: string;
      DownloadCurrentDataAsCSVButtonText: string;
      AddToCalendarButtonText: string;
      AddToCalendarSuccessMessage: string;
      AddToCalendarErrorMessage: string;
      CopyLinkButtonText: string;
      CopyLinkSuccessMessage: string;
      CopyLinkErrorMessage: string;
      ExportTextOnlyColumn: string;
      ExportSearchResultsError: string;
      ExportSearchResultsDismissError: string;
      ExportSearchResultsMissingColumnsWarning: string;
      ExportSearchResultsInvalidColumnsWarning: string;
      SearchResultsMissingTitleWarning: string;
    },
    Layouts: {
      Debug: {
        Name: string;
      };
      CustomHandlebars: {
        Name: string;
      };
      CustomAdaptiveCards: {
        Name: string;
      },
      SimpleList: {
        Name: string;
        ShowFileIconLabel: string;
        ShowItemThumbnailLabel: string;
      }
      DetailsList: {
        Name: string;
        UseHandlebarsExpressionLabel: string;
        MinimumWidthColumnLabel: string;
        MaximumWidthColumnLabel: string;
        SortableColumnLabel: string;
        ResizableColumnLabel: string;
        MultilineColumnLabel: string;
        LinkToItemColumnLabel: string;
        ShowFileIcon: string;
        CompactModeLabel: string;
        ManageDetailsListColumnLabel: string;
        ManageDetailsListColumnDescription: string;
        DisplayNameColumnLabel: string;
        ValueColumnLabel: string;
        ValueSortingColumnLabel: string;
        ValueSortingColumnNoFieldsLabel: string;
        FileExtensionFieldLabel: string;
        GroupByFieldLabel: string;
        GroupByOthersGroupFieldLabel: string;
        GroupByOthersGroupDefaultValue: string;
        AdditionalGroupByButtonLabel: string;
        AdditionalGroupByFieldsLabel: string;
        AdditionalGroupByFieldsDescription: string;
        GroupingDescription: string;
        EnableGrouping: string;
        CollapsedGroupsByDefault: string;
        ResetFieldsBtnLabel: string;
        EnableStickyHeader: string;
        StickyHeaderListViewHeight: string;
        EnableDownload: string;
        EnableCurrentDataCsvExport: string;
        ExportColumnsJsonLabel: string;
        CsvExportGroupName: string;
        EditExportColumnsButtonLabel: string;
        ExportColumnsEditorDescription: string;
        ExportColumnSelectedLabel: string;
        ExportManagedPropertyLabel: string;
        ExportColumnsEditorInvalidJson: string;
        ExportColumnsNoSelection: string;
        ExportColumnsJsonDescription: string;
        ExportColumnsJsonSyntaxError: string;
        ExportColumnsJsonValidationError: string;
        ExportColumnsMissingPropertiesError: string;
        ValidateJsonButtonLabel: string;
        ExportColumnsJsonValid: string;
        EnableDetails: string;
        DetailsButtonLabel: string;
        DetailsPanelHeader: string;
        DetailsUnavailableLabel: string;
        CloseDetailsPanelLabel: string;
        SelectedItemsEditEligibleItemsCountLabel: string;
        SelectedItemsEditLoadingLabel: string;
        SelectedItemsEditNoEligibleItemsLabel: string;
        SelectedItemsEditNoCommonFieldsLabel: string;
        SelectedItemsEditFieldLabel: string;
        UseAlternatingBackgroundColor:string;
        ColumnDescriptionFieldLabel: string;
      };
      Cards: {
        Name: string;
        ManageTilesFieldsLabel: string;
        ManageTilesFieldsPanelDescriptionLabel: string;
        PlaceholderNameFieldLabel: string;
        SupportHTMLColumnLabel: string;
        PlaceholderValueFieldLabel: string;
        UseHandlebarsExpressionLabel: string;
        EnableItemPreview: string;
        EnableItemPreviewHoverMessage: string;
        ShowFileIcon: string;
        CompactModeLabel: string;
        PreferedCardNumberPerRow: string;
        Fields: {
          Title: string;
          Location: string;
          Tags: string;
          PreviewImage: string;
          PreviewUrl: string;
          Url: string;
          Date: string;
          Author: string;
          ProfileImage: string;
          FileExtension: string;
          IsContainer: string;
        },
        ResetFieldsBtnLabel: string;
      };
      Slider: {
        Name: string;
        SliderAutoPlay: string;
        SliderAutoPlayDuration: string;
        SliderPauseAutoPlayOnHover: string;
        SliderGroupCells: string;
        SliderShowPageDots: string;
        SliderWrapAround: string;
        SlideWidth: string;
        SlideHeight: string;
        PreviousPageLabel: string;
        NextPageLabel: string;
        NextLabel: string;
        GoToPageLabel: string;
      };
      EventCards: {
        Name: string;
        StartDateFieldLabel: string;
        EndDateFieldLabel: string;
        LocationFieldLabel: string;
        AllDayFieldLabel: string;
        ManagedPropertyDescription: string;
        ManagedPropertyNotSelectedMessage: string;
        ShowSummaryLabel: string;
        ShowAddToCalendarLabel: string;
        ShowCopyLinkLabel: string;
      };
      People: {
        Name: string;
        ManagePeopleFieldsLabel: string;
        ManagePeopleFieldsPanelDescriptionLabel: string;
        PlaceholderNameFieldLabel: string;
        PlaceholderValueFieldLabel: string;
        UseHandlebarsExpressionLabel: string;
        PersonaSizeOptionsLabel: string,
        PersonaSizeExtraSmall: string;
        PersonaSizeSmall: string;
        PersonaSizeRegular: string;
        PersonaSizeLarge: string;
        PersonaSizeExtraLarge: string;
        ShowInitialsToggleLabel: string;
        SupportHTMLColumnLabel: string;
        ResetFieldsBtnLabel: string;
        ShowPersonaCardOnHover: string;
        ShowPersonaCardOnHoverNative: string;
        ShowPersonaCardOnHoverCalloutMsg: string;
        ShowPersonaCardOnHoverCalloutMsgNative: string;
        ShowPersonaPresenceInfo: string;
        ShowPersonaPresenceInfoCalloutMsg: string;
        ShowHoverOnPictureOnly: string;
        ShowHoverOnPictureOnlyCalloutMsg: string;
        Fields: {
          ImageUrl: string;
          PrimaryText: string;
          SecondaryText: string;
          TertiaryText: string;
          OptionalText: string;
          UPN: string;
        }
      };
      Vertical: {
        Name: string;
      },
      Horizontal: {
        Name: string;
        PreferedFilterNumberPerRow: string;
      },
      Panel: {
        Name: string;
        IsModal: string;
        IsLightDismiss: string;
        Size: string;
        ButtonLabel: string;
        ButtonLabelFieldName: string;
        HeaderText: string;
        HeaderTextFieldName: string;
        SizeOptions: {
          SmallFixedFar: string;
          SmallFixedNear: string;
          Medium: string;
          Large: string;
          LargeFixed: string;
          ExtraLarge: string;
          SmallFluid: string;
        }
      },
      PersonCard: {
        SendEmailLinkSubtitle: string;
        StartChatLinkSubtitle: string;
        ShowMoreSectionButton: string;
        ContactSectionTitle: string;
        ReportsToSectionTitle: string;
        DirectReportsSectionTitle: string;
        OrganizationSectionTitle: string;
        YouWorkWithSubSectionTitle: string;
        UserWorksWithSubSectionTitle: string;
        EmailsSectionTitle: string;
        FilesSectionTitle: string;
        SharedTextSubtitle: string;
        SkillsAndExperienceSectionTitle: string;
        AboutCompactSectionTitle: string;
        SkillsSubSectionTitle: string;
        LanguagesSubSectionTitle: string;
        WorkExperienceSubSectionTitle: string;
        EducationSubSectionTitle: string;
        ProfessionalInterestsSubSectionTitle: string;
        PersonalInterestsSubSectionTitle: string;
        BirthdaySubSectionTitle: string;
        CurrentYearSubtitle: string;
        EndOfCard: string;
        QuickMessage: string;
        ExpandDetailsLabel: string;
        SendMessageLabel: string;
        EmailButtonLabel: string;
        CallButtonLabel: string;
        ChatButtonLabel: string;
        CloseCardLabel: string;
        VideoButtonLabel: string;
        GoBackLabel: string;
        EmailTitle: string;
        ChatTitle: string;
        BusinessPhoneTitle: string;
        CellPhoneTitle: string;
        DepartmentTitle: string;
        PersonTitle: string;
        OfficeLocationTitle: string;
        CopyToClipboardButton: string;
        ShowMoreSubtitle: string;
        SocialMediaSubSectionTitle: string;
      };
    },
    HandlebarsHelpers: {
      CountMessageLong: string;
      CountMessageShort: string;
    },
    PropertyPane: {
      ConnectionsPage: {
        DataConnectionsGroupName: string;
        UseDataVerticalsWebPartLabel: string;
        UseDataVerticalsFromComponentLabel: string;
      },
      InformationPage: {
        Extensibility: {
          GroupName: string;
          FieldLabel: string;
          ManageBtnLabel: string;
          Columns: {
            Name: string;
            Id: string;
            Enabled: string;
          }
        },
        ImportExport: string;
      },
      AudienceTargeting: {
        GroupName: string;
        TargetAudienceLabel: string;
        CacheDurationLabel: string;
        CacheDurationDescription: string;
      },
      TitleFontDefault: string;
      TitleStylingGroupName: string;
      TitleFont: string;
      TitleFontSize: string;
      TitleFontColor: string;
      ResetTitleStylingToDefault: string;
    },
    Filters: {
      ApplyAllFiltersButtonLabel: string;
      ClearAllFiltersButtonLabel: string;
      FilterNoValuesMessage: string;
      OrOperator: string;
      AndOperator: string;
      ComboBoxPlaceHolder: string;
      UseAndOperatorValues: string;
      UseOrOperatorValues: string;
      UseValuesOperators: string;
      LoadingMessage: string;
      SearchPlaceholder: string;
    },
    SuggestionProviders: {
      SharePointStatic: {
        ProviderName: string;
        ProviderDescription: string;
      }
    }
}

declare module 'CommonStrings' {
  const strings: ICommonStrings;
  export = strings;
}
