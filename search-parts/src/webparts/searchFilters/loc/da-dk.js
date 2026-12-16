define([], function () {
    return {
        General: {
            PlaceHolder: {
                EditLabel: "Redigér",
                IconText: "PnP-søgefiltre",
                Description: "Viser datafiltre fra en forbundet søgeresultats-webpart",
                ConfigureBtnLabel: "Konfigurér"
            },
            NoAvailableFilterMessage: "Ingen tilgængelige filtre at vise.",
            WebPartDefaultTitle: "Søgefiltre-webpart",
            StaticPeoplePicker: {
                RemoveSelectedUserTitle: "Fjern {0}",
                SearchUsersPlaceholder: "Søg efter brugere",
                LoadingTenantUsersLabel: "Indlæser brugere...",
                NoUsersFoundMessage: "Ingen brugere fundet.",
                UnverifiedDomainsWarning: "Nogle valgte personer kunne ikke kontrolleres mod de tilladte domæner og blev bevaret.",
                DisallowedDomainsWarning: "En valgt person blev fjernet, fordi personens e-maildomæne ikke er tilladt."
            }
        },
        PropertyPane: {
            ConnectionsPage: {
                UseDataResultsWebPartLabel: "Forbind til en dataresultat-webpart",
                UseDataResultsFromComponentsLabel: "Anvend data fra disse webparts",
                UseDataResultsFromComponentsDescription: "Hvis du forbinder mere end en webpart, flettes filterværdier til lignende filternavne.",
                LinkToVerticalLabel: "Vis kun filtre, når følgende vertikaler er valgt",
                LinkToVerticalLabelHoverMessage: "Filtrene vil kun blive vist, hvis den valgte vertikal matcher med dem, der er konfigureret til denne webdel. Ellers vil webdelen være tom (ingen margen og ingen polstring) i visningstilstand.",
                BidirectionalConnectionWarning: "En eller flere tilsluttede søgeresultatwebdele er ikke konfigureret til at forbinde tilbage til denne filterwebdel. Begge webdele skal være forbundet til hinanden, for at filtre kan fungere korrekt."
            },
            FiltersSettingsPage: {
                SettingsGroupName: "Indstillinger til filtre",
                FilterOperator: "Operatør til anvendelse mellem filtre"
            },
            DataFilterCollection: {
                SelectFilterComboBoxLabel: "Vælg felt",
                RefinerCheckVerified: "Kan bruges som filter i schemaets øjebliksbillede",
                RefinerCheckUnknown: "Ikke bekræftet i schemaets øjebliksbillede",
                RefinerCheckFailed: "Kontrollen af schemaets øjebliksbillede mislykkedes",
                RefinerCheckNotRefinable: "Kan ikke bruges som filter ifølge schemaets øjebliksbillede",
                FilterNameLabel: "Felt til filter",
                FilterDisplayName: "Visningsnavn",
                FilterMaxBuckets: "Antal værdier",
                FilterMaxBucketsWarning: "Det maksimale antal værdier er 1000",
                FilterLimitReachedWarningToggle: "Vis advarsel, når grænsen er nået",
                FilterLimitReachedWarningMessage: "Resultatgrænsen er nået — ikke alle matchende elementer vises. Forfin din søgning for at indsnævre listen.",
                EditModeRefinerLimitReachedWarningMessage: "I redigeringstilstand er filtrene begrænset til maksimalt 100 elementer.",
                PeopleTemplateQUserMappingWarning: "Advarsel for personskabelon: værdierne ligner ikke brugeridentiteter. Egenskaben er sandsynligvis ikke knyttet til en Q_USER-crawlet egenskab.",
                FilterTemplate: "Skabelon",
                AllowedEmailDomains: "Tilladte e-maildomæner",
                AllowedEmailDomainsPlaceholder: "contoso.com; fabrikam.com",
                AllowedEmailDomainsInvalid: "Angiv gyldige e-maildomæner adskilt af semikolon eller komma.",
                AllowedEmailDomainsButton: "Domæner ({0})",
                AllowedEmailDomainsDialogDescription: "Kun personer, hvis e-mailadresse tilhører et af disse domæner, kan vælges. Lad listen være tom for at tillade alle.",
                AllowedEmailDomainsNewDomain: "Domæne der skal tilføjes",
                AllowedEmailDomainsAdd: "Tilføj",
                AllowedEmailDomainsRemove: "Fjern {0}",
                AllowedEmailDomainsEmpty: "Ingen domæner er konfigureret. Alle kan vælges.",
                AllowedEmailDomainsInvalidEntry: "Angiv et gyldigt domæne, f.eks. contoso.com.",
                FilterExpandByDefault: "Udvid som standard",
                ExpandAllNodesByDefault: "Udvid alle noder som standard",
                ShowParentInSelectionPill: "Vis den overordnede term i valgets mærkat",
                HideNodesNotInDataSet: "Skjul noder, der ikke findes i det aktuelle datasæt",
                // FilterType: "Filtertype",
                FilterTypeRefiner: "Denne skabelon til filtre agerer som en refiner og modtager/sender tilgængelige/valgte værdier fra/til the forbundne datakilde.",
                FilterTypeStaticFilter: "Denne skabelon til filtre agerer som et statisk filter og sender kun vilkårligt udvalgte værdier til den forbundne datakilde. Indgående filterværdier bliver ikke taget i betragtning.",
                CustomizeFiltersBtnLabel: "Redigér",
                CustomizeFiltersHeader: "Redigér filtre",
                CustomizeFiltersDescription: "Foreslåede felter kommer fra tilsluttede resultater. En SharePoint-test kan bekræfte felter, der returnerer refinerværdier, men validerer ikke søgeskemaet. Du kan også indtaste et felt manuelt. Statiske og brugerdefinerede filtre kan bruge andre regler. Se mere på https://microsoft-search.github.io/pnp-modern-search/usage/search-filters/#filter-settings",
                CustomizeFiltersFieldLabel: "Tilpas filtre",
                ShowCount: "Vis antal",
                Operator: "Operatør mellem værdier",
                ANDOperator: "OG",
                OROperator: "ELLER",
                IsMulti: "Multiværdier",
                Templates: {
                    CheckBoxTemplate: "Checkboks",
                    DateRangeTemplate: "Datointerval",
                    ComboBoxTemplate: "Combo-boks",
                    DateIntervalTemplate: "Datointerval",
                    PeopleTemplate: "Personskabelon",
                    StaticPeopleTemplate: "Personvælger",
                    TaxonomyPickerTemplate: "Taksonomivælger",
                    HierarchicalFilterTemplate: "Hierarkisk filter",
                    TypeTemplate: "Type",
                },
                SortBy: "Sortér værdier efter",
                SortDirection: "Sortér efter retning",
                SortByName: "Efter navn",
                SortByCount: "Efter antal",
                SortAscending: "Stigende",
                SortDescending: "Faldende"
            },
            LayoutPage: {
                ClearAllFiltersGroupName: "Ryd alle filtre",
                ShowClearAllFiltersToggleLabel: "Vis knappen \"Ryd alle\"",
                ClearAllActionText: "Ryd alle",
                AvailableLayoutsGroupName: "Mulige layouts",
                LayoutTemplateOptionsGroupName: "Layout-muligheder",
                TemplateUrlFieldLabel: "Anvend en ekstern URL til skabelonen",
                TemplateUrlPlaceholder: "https://myfile.html",
                ErrorTemplateExtension: "Skabelonen skal være en valid .htm eller .html fil",
                ErrorTemplateResolve: "Ude af stand til at vise den specifikke skabelon. Fejloplysninger: '{0}'",
                FiltersTemplateFieldLabel: "Redigér skabelon til filtre",
                FiltersTemplatePanelHeader: "Redigér skabelon til filtre"
            },
            InformationPage: {
                Extensibility: {
                    PanelHeader: "Konfigurér extensibility-biblioteker så de indlæser ved opstart.",
                    PanelDescription: "Tilføj/Fjern ID på dit extensibility-bibliotek her. Du kan specificere et visningsnavn og beslutte, om biblioteket skal indlæses eller ej ved opstart. Kun brugerdefinerede filterlayouts, filterkontroller, web-komponenter og Handlebars-hjælpere vil blive loadet her."
                }
            }
        },
        Styling: {
            StylingOptionsGroupName: "Stilindstillinger",
            FilterBackgroundColorLabel: "Filter baggrundsfarve",
            FilterBorderColorLabel: "Filter kantfarve",
            FilterBorderThicknessLabel: "Filter kanttykkelse",
            ResetToDefaultLabel: "Gendan til standardstil",
            ResetToDefaultDescription: "Gendan alle stilmuligheder til deres standardværdier"
        },
        TypeFilter:
        {
            Word: "Word",
            Excel: "Excel",
            PowerPoint: "PowerPoint",
            Visio: "Visio",
            OneNote: "OneNote",
            Pdf: "PDF",
            Image: "Billede",
            Video: "Video",
            Audio: "Lyd",
            Archive: "Arkiv",
            Email: "E-mail",
            Design: "Design",
            Font: "Skrifttype",
            Text: "Tekst",
            Markdown: "Markdown",
            Code: "Kode",
            WebPage: "Webside",
            Site: "Sted",
            Page: "Side",
            News: "Nyheder",
            List: "Liste",
            ListItem: "Listeelement",
            Folder: "Mappe",
            DocumentSet: "Dokumentsæt"
        }
    }
});