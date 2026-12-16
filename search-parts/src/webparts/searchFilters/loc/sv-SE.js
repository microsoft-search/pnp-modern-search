define([], function () {
    return {
        General: {
            PlaceHolder: {
                EditLabel: "Redigera",
                IconText: "Sökfilter av @PnP",
                Description: "Visar datafilter från ansluten webbdel för sökresultat",
                ConfigureBtnLabel: "Konfigurera"
            },
            NoAvailableFilterMessage: "Inget tillgängligt filter att visa.",
            WebPartDefaultTitle: "Sökfilters webbdel",
            StaticPeoplePicker: {
                RemoveSelectedUserTitle: "Ta bort {0}",
                SearchUsersPlaceholder: "Sök användare",
                LoadingTenantUsersLabel: "Läser in klientanvändare...",
                NoUsersFoundMessage: "Inga användare hittades.",
                UnverifiedDomainsWarning: "Vissa valda personer kunde inte kontrolleras mot de tillåtna domänerna och behölls därför.",
                DisallowedDomainsWarning: "En vald person togs bort eftersom personens e-postdomän inte är tillåten."
            }
        },
        PropertyPane: {
            ConnectionsPage: {
                UseDataResultsWebPartLabel: "Anslut till en webbdel för dataresultat",
                UseDataResultsFromComponentsLabel: "Använd data från dessa webbdelar",
                UseDataResultsFromComponentsDescription: "Om du ansluter mer än en webbdel slås filtervärden samman till liknande filternamn.",
                LinkToVerticalLabel: "Visa filter endast när följande vertikaler är valda",
                LinkToVerticalLabelHoverMessage: "Filtren kommer endast att visas om den valda vertikalen matchar de som konfigurerats för den här webbdelen. Annars kommer webbdelen att vara tom (ingen marginal och ingen utfyllnad) i visningsläge.",
                BidirectionalConnectionWarning: "En eller flera anslutna sökresultatwebbdelar har inte konfigurerats för att ansluta tillbaka till denna filterwebbdel. Båda webbdelarna måste vara anslutna till varandra för att filtren ska fungera korrekt."
            },
            FiltersSettingsPage: {
                SettingsGroupName: "Filterinställningar",
                FilterOperator: "Operator för användning mellan filter"
            },
            DataFilterCollection: {
                SelectFilterComboBoxLabel: "Välj fält",
                RefinerCheckVerified: "Kan användas som filter enligt schemats ögonblicksbild",
                RefinerCheckUnknown: "Inte verifierat i schemats ögonblicksbild",
                RefinerCheckFailed: "Kontroll av schemats ögonblicksbild misslyckades",
                RefinerCheckNotRefinable: "Kan inte användas som filter enligt schemats ögonblicksbild",
                FilterNameLabel: "Fält för filter",
                FilterMaxBuckets: "# av värden",
                FilterMaxBucketsWarning: "Det maximala antalet värden är 1000",
                FilterLimitReachedWarningToggle: "Visa varning när gränsen uppnås",
                FilterLimitReachedWarningMessage: "Resultatgränsen har nåtts — alla matchande objekt visas inte. Förfina sökningen för att begränsa listan.",
                EditModeRefinerLimitReachedWarningMessage: "I redigeringsläge är filtren begränsade till högst 100 objekt.",
                PeopleTemplateQUserMappingWarning: "Varning för personmall: värdena ser inte ut som användaridentiteter. Den här egenskapen är troligen inte mappad till en Q_USER-genomsökt egenskap.",
                FilterDisplayName: "Visningsnamn",
                FilterTemplate: "Filtermall",
                AllowedEmailDomains: "Tillåtna e-postdomäner",
                AllowedEmailDomainsPlaceholder: "contoso.com; fabrikam.com",
                AllowedEmailDomainsInvalid: "Ange giltiga e-postdomäner avgränsade med semikolon eller kommatecken.",
                AllowedEmailDomainsButton: "Domäner ({0})",
                AllowedEmailDomainsDialogDescription: "Endast personer vars e-postadress tillhör någon av dessa domäner kan väljas. Lämna listan tom för att tillåta alla.",
                AllowedEmailDomainsNewDomain: "Domän att lägga till",
                AllowedEmailDomainsAdd: "Lägg till",
                AllowedEmailDomainsRemove: "Ta bort {0}",
                AllowedEmailDomainsEmpty: "Inga domäner har konfigurerats. Alla kan väljas.",
                AllowedEmailDomainsInvalidEntry: "Ange en giltig domän, till exempel contoso.com.",
                FilterExpandByDefault: "Expandera som standard",
                ExpandAllNodesByDefault: "Expandera alla noder som standard",
                ShowParentInSelectionPill: "Visa överordnad term i valetiketterna",
                HideNodesNotInDataSet: "Dölj noder som inte finns i den aktuella datamängden",
                FilterType: "Filtertyp",
                FilterTypeRefiner: "Denna filtermall fungerar som en raffinör och tar emot/skickar tillgängliga/valda värden från/till den anslutna datakällan.",
                FilterTypeStaticFilter: "Denna filtermall fungerar som ett statiskt filter och skickar endast slumpmässigt valda värden till den anslutna datakällan. Inkommande filtervärden beaktas inte.",
                CustomizeFiltersBtnLabel: "Redigera",
                CustomizeFiltersHeader: "Redigera filter",
                CustomizeFiltersDescription: "Föreslagna fält kommer från anslutna resultat. Ett SharePoint-test kan bekräfta fält som returnerar förfiningsvärden, men validerar inte sökschemat. Du kan också ange ett fält manuellt. Statiska och anpassade filter kan använda andra regler. Mer information: https://microsoft-search.github.io/pnp-modern-search/usage/search-filters/#filter-settings",
                CustomizeFiltersFieldLabel: "Anpassa filter",
                ShowCount: "Visa antal",
                Operator: "Operator mellan värden",
                ANDOperator: "OCH",
                OROperator: "ELLER",
                IsMulti: "Flera värden",
                Templates: {
                    CheckBoxTemplate: "Kryssruta",
                    DateRangeTemplate: "Datumintervall",
                    ComboBoxTemplate: "Kombinationsruta",
                    DateIntervalTemplate: "Datumintervall (fasta intervall)",
                    PeopleTemplate: "Person mall",
                    StaticPeopleTemplate: "Personväljare",
                    TaxonomyPickerTemplate: "Taxonomiväljare",
                    HierarchicalFilterTemplate: "Hierarkiskt filter",
                    TypeTemplate: "Typ",
                },
                SortBy: "Sorteringsordning",
                SortDirection: "Sorteringsriktning",
                SortByName: "Efter namn",
                SortByCount: "Efter antal",
                SortAscending: "Stigande",
                SortDescending: "Fallande"
            },
            LayoutPage: {
                ClearAllFiltersGroupName: "Rensa alla filter",
                ShowClearAllFiltersToggleLabel: "Visa knappen \"Rensa alla\"",
                ClearAllActionText: "Rensa alla",
                AvailableLayoutsGroupName: "Tillgängliga layouter",
                LayoutTemplateOptionsGroupName: "Layoutalternativ",
                TemplateUrlFieldLabel: "Använd en extern URL för mall",
                TemplateUrlPlaceholder: "https://myfile.html",
                ErrorTemplateExtension: "Mallen måste vara en giltig .txt, .htm eller .html-fil",
                ErrorTemplateResolve: "Det går inte att visa den angivna mallen. Felinformation: '{0}'",
                FiltersTemplateFieldLabel: "Redigera filtermall",
                FiltersTemplatePanelHeader: "Redigera filtermall"
            },
            InformationPage: {
                Extensibility: {
                    PanelHeader: "Konfigurera utbyggnadsbibliotek som ska laddas vid start.",
                    PanelDescription: "Lägg till/ta bort anpassade utbyggnadsbiblioteket-ID:n här. Du kan ange ett visningsnamn och bestämma om biblioteket ska laddas eller ej vid start. Här laddas bara anpassade filterlayouter, filterkontroller, webbkomponenter och styrhjälpmedel."
                }
            }
        },
        Styling: {
            StylingOptionsGroupName: "Stilalternativ",
            FilterBackgroundColorLabel: "Filter bakgrundsfärg",
            FilterBorderColorLabel: "Filter kantfärg",
            FilterBorderThicknessLabel: "Filter kanttjocklek",
            ResetToDefaultLabel: "Återställ till standardstil",
            ResetToDefaultDescription: "Återställ alla stilalternativ till sina standardvärden"
        },
        TypeFilter:
        {
            Word: "Word",
            Excel: "Excel",
            PowerPoint: "PowerPoint",
            Visio: "Visio",
            OneNote: "OneNote",
            Pdf: "PDF",
            Image: "Bild",
            Video: "Video",
            Audio: "Ljud",
            Archive: "Arkiv",
            Email: "E-post",
            Design: "Formgivning",
            Font: "Typsnitt",
            Text: "Text",
            Markdown: "Markdown",
            Code: "Kod",
            WebPage: "Webbsida",
            Site: "Plats",
            Page: "Sida",
            News: "Nyheter",
            List: "Lista",
            ListItem: "Listobjekt",
            Folder: "Mapp",
            DocumentSet: "Dokumentuppsättning"
        }
    }
});
