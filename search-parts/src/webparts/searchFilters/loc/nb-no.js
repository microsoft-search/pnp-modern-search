define([], function () {
    return {
        General: {
            PlaceHolder: {
                EditLabel: "Rediger",
                IconText: "Søkefilter-nettdel, av @PnP",
                Description: "Viser filter fra en tilkoblet søkenettdel",
                ConfigureBtnLabel: "Konfigurer"
            },
            NoAvailableFilterMessage: "Det er ingen tilgjengelige filter.",
            WebPartDefaultTitle: "Søkefilter",
            StaticPeoplePicker: {
                RemoveSelectedUserTitle: "Fjern {0}",
                SearchUsersPlaceholder: "Søk etter brukere",
                LoadingTenantUsersLabel: "Laster inn leierbrukere...",
                NoUsersFoundMessage: "Ingen brukere funnet.",
                UnverifiedDomainsWarning: "Noen valgte personer kunne ikke kontrolleres mot de tillatte domenene og ble beholdt.",
                DisallowedDomainsWarning: "En valgt person ble fjernet fordi personens e-postdomene ikke er tillatt."
            }
        },
        PropertyPane: {
            ConnectionsPage: {
                UseDataResultsWebPartLabel: "Koble til den søkeresultat-nettdel",
                UseDataResultsFromComponentsLabel: "Bruk data fra disse nettdelene",
                UseDataResultsFromComponentsDescription: "Om du kobler til mer enn 1 nettdel slås filterverdiene sammen til liknende filternavn.",
                LinkToVerticalLabel: "Vis filtre bare når følgende vertikaler er valgt",
                LinkToVerticalLabelHoverMessage: "Filtrene vil bare vises hvis den valgte vertikalen samsvarer med de som er konfigurert for denne webdelen. Ellers vil webdelen være tom (ingen marg og ingen utfylling) i visningsmodus.",
                BidirectionalConnectionWarning: "En eller flere tilkoblede søkeresultat-webdeler er ikke konfigurert til å koble tilbake til denne filter-webdelen. Begge webdelene må være koblet til hverandre for at filtre skal fungere korrekt."
            },
            FiltersSettingsPage: {
                SettingsGroupName: "Filterinnstillinger",
                FilterOperator: "Uttrykk som skal brukes mellom filter"
            },
            DataFilterCollection: {
                SelectFilterComboBoxLabel: "Velg felt",
                RefinerCheckVerified: "Kan brukes som filter i øyeblikksbildet av skjemaet",
                RefinerCheckUnknown: "Ikke bekreftet i øyeblikksbildet av skjemaet",
                RefinerCheckFailed: "Kontrollen av øyeblikksbildet av skjemaet mislyktes",
                RefinerCheckNotRefinable: "Kan ikke brukes som filter ifølge øyeblikksbildet av skjemaet",
                FilterNameLabel: "Felt for filter",
                FilterMaxBuckets: "Antall verdier",
                FilterMaxBucketsWarning: "Maksimalt antall verdier er 1000",
                FilterLimitReachedWarningToggle: "Vis advarsel når grensen er nådd",
                FilterLimitReachedWarningMessage: "Resultatgrensen er nådd — ikke alle samsvarende elementer vises. Avgrens listen ved å gjøre søket mer spesifikt.",
                EditModeRefinerLimitReachedWarningMessage: "I redigeringsmodus er filtrene begrenset til maksimalt 100 elementer.",
                PeopleTemplateQUserMappingWarning: "Advarsel for personmal: verdiene ser ikke ut som brukeridentiteter. Denne egenskapen er sannsynligvis ikke mappet til en Q_USER-crawlet egenskap.",
                FilterDisplayName: "Visningsnavn",
                FilterTemplate: "Mal",
                AllowedEmailDomains: "Tillatte e-postdomener",
                AllowedEmailDomainsPlaceholder: "contoso.com; fabrikam.com",
                AllowedEmailDomainsInvalid: "Oppgi gyldige e-postdomener atskilt med semikolon eller komma.",
                AllowedEmailDomainsButton: "Domener ({0})",
                AllowedEmailDomainsDialogDescription: "Bare personer med en e-postadresse i ett av disse domenene kan velges. La listen være tom for å tillate alle.",
                AllowedEmailDomainsNewDomain: "Domene som skal legges til",
                AllowedEmailDomainsAdd: "Legg til",
                AllowedEmailDomainsRemove: "Fjern {0}",
                AllowedEmailDomainsEmpty: "Ingen domener er konfigurert. Alle kan velges.",
                AllowedEmailDomainsInvalidEntry: "Oppgi et gyldig domene, for eksempel contoso.com.",
                FilterExpandByDefault: "Utvid som standard",
                ExpandAllNodesByDefault: "Utvid alle noder som standard",
                ShowParentInSelectionPill: "Vis overordnet term i valgetikettene",
                HideNodesNotInDataSet: "Skjul noder som ikke finnes i det gjeldende datasettet",
                // FilterType: "Filtertype",
                FilterTypeRefiner: "Denne filtermalen fungerer som en refiner og mottar/sender tilgjengelige/valgte verdier fra/til den tilkoblede datakilden.",
                FilterTypeStaticFilter: "Denne filtermalen fungerer som et statisk filter og sender angitte verdier til den tilkoblede datakilden. Innkommende filterverdier har ingen effekt.",
                CustomizeFiltersBtnLabel: "Rediger",
                CustomizeFiltersHeader: "Rediger filter",
                CustomizeFiltersDescription: "Foreslåtte felt kommer fra tilkoblede resultater. En SharePoint-test kan bekrefte felt som returnerer avgrensningsverdier, men validerer ikke søkeskjemaet. Du kan også skrive inn et felt manuelt. Statiske og egendefinerte filtre kan bruke andre regler. Mer informasjon: https://microsoft-search.github.io/pnp-modern-search/usage/search-filters/#filter-settings",
                CustomizeFiltersFieldLabel: "Tilpass filter",
                ShowCount: "Vis antall",
                Operator: "Uttrykk mellom verdier",
                ANDOperator: "OG",
                OROperator: "ELLER",
                IsMulti: "Flere verdier",
                Templates: {
                    CheckBoxTemplate: "Avkrysning",
                    DateRangeTemplate: "Datointervall",
                    ComboBoxTemplate: "Kombinasjonsboks",
                    DateIntervalTemplate: "Datointervall (faste intervaller)",
                    PeopleTemplate: "Person mal",
                    StaticPeopleTemplate: "Personvelger",
                    TaxonomyPickerTemplate: "Taksonomivelger",
                    HierarchicalFilterTemplate: "Hierarkisk filter",
                    TypeTemplate: "Type",
                },
                SortBy: "Sorter verdier etter",
                SortDirection: "Sorteringsretning",
                SortByName: "Etter navn",
                SortByCount: "Etter antall",
                SortAscending: "Stigende",
                SortDescending: "Synkende"
            },
            LayoutPage: {
                ClearAllFiltersGroupName: "Fjern alle filtre",
                ShowClearAllFiltersToggleLabel: "Vis knappen \"Fjern alle\"",
                ClearAllActionText: "Fjern alle",
                AvailableLayoutsGroupName: "Tilgjengelige maler",
                LayoutTemplateOptionsGroupName: "Malvalg",
                TemplateUrlFieldLabel: "Bruk URL for mal",
                TemplateUrlPlaceholder: "https://myfile.html",
                ErrorTemplateExtension: "Malen må være en gyldig .txt, .htm eller .html-fil",
                ErrorTemplateResolve: "Det går ikke å vise denne malen. Feil: '{0}'",
                FiltersTemplateFieldLabel: "Rediger filtermal",
                FiltersTemplatePanelHeader: "Rediger filtermal"
            },
            InformationPage: {
                Extensibility: {
                    PanelHeader: "Konfigurer utvidelsesbibliotek som skal lastes ved oppstart.",
                    PanelDescription: "Legg til / fjern ID-en til ditt tilpassede utvidelsesbibliotek her. Du kan angi et visningsnavn og bestemme om biblioteket skal lastes ved oppstart eller ikke. Her lastes kun tilpassede filtermaler, filterkontroller, web-komponenter og Handlebars-hjelpere."
                }
            }
        },
        Styling: {
            StylingOptionsGroupName: "Stilalternativer",
            FilterBackgroundColorLabel: "Filter bakgrunnsfarge",
            FilterBorderColorLabel: "Filter kantfarge",
            FilterBorderThicknessLabel: "Filter kanttykkelse",
            ResetToDefaultLabel: "Tilbakestill til standardstil",
            ResetToDefaultDescription: "Tilbakestill alle stilalternativer til sine standardverdier"
        },
        TypeFilter:
        {
            Word: "Word",
            Excel: "Excel",
            PowerPoint: "PowerPoint",
            Visio: "Visio",
            OneNote: "OneNote",
            Pdf: "PDF",
            Image: "Bilde",
            Video: "Video",
            Audio: "Lyd",
            Archive: "Arkiv",
            Email: "E-post",
            Design: "Utforming",
            Font: "Skrift",
            Text: "Tekst",
            Markdown: "Markdown",
            Code: "Kode",
            WebPage: "Nettside",
            Site: "Nettsted",
            Page: "Side",
            News: "Nyheter",
            List: "Liste",
            ListItem: "Listeelement",
            Folder: "Mappe",
            DocumentSet: "Dokumentsett"
        }
    }
});
