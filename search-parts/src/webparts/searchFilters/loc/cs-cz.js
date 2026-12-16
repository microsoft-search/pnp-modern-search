define([], function () {
    return {
        General: {
            PlaceHolder: {
                EditLabel: "Upravit",
                IconText: "Filtry vyhledávání od @PnP",
                Description: "Zobrazuje filtry z připojeného webového dílu výsledků vyhledávání",
                ConfigureBtnLabel: "Konfigurovat"
            },
            NoAvailableFilterMessage: "Žádné dostupné filtry k zobrazení.",
            WebPartDefaultTitle: "Webový díl filtrů vyhledávání",
            StaticPeoplePicker: {
                RemoveSelectedUserTitle: "Odebrat {0}",
                SearchUsersPlaceholder: "Hledat uživatele",
                LoadingTenantUsersLabel: "Načítání uživatelů tenanta...",
                NoUsersFoundMessage: "Nebyli nalezeni žádní uživatelé.",
                UnverifiedDomainsWarning: "Některé vybrané osoby nebylo možné ověřit podle povolených domén a byly ponechány.",
                DisallowedDomainsWarning: "Vybraná osoba byla odebrána, protože její e-mailová doména není povolena."
            }
        },
        PropertyPane: {
            ConnectionsPage: {
                UseDataResultsWebPartLabel: "Připojit k webovému dílu výsledků vyhledávání",
                UseDataResultsFromComponentsLabel: "Použít data z těchto webových dílů",
                UseDataResultsFromComponentsDescription: "Pokud připojíte více než jeden webový díl, hodnoty a počty filtrů se sloučí pro podobné názvy filtrů.",
                LinkToVerticalLabel: "Zobrazit filtry pouze při výběru těchto vertikál",
                LinkToVerticalLabelHoverMessage: "Filtry se zobrazí pouze tehdy, pokud vybraná vertikála odpovídá těm, které jsou nakonfigurovány pro tento webový díl. V opačném případě bude webový díl v režimu zobrazení prázdný (bez okrajů a výplní).",
                BidirectionalConnectionWarning: "Jeden nebo více připojených webových dílů výsledků vyhledávání nebylo nakonfigurováno pro zpětné připojení k tomuto webovému dílu filtrů. Oba webové díly musí být vzájemně propojeny, aby filtry fungovaly správně."
            },
            FiltersSettingsPage: {
                SettingsGroupName: "Nastavení filtrů",
                FilterOperator: "Operátor mezi filtry"
            },
            DataFilterCollection: {
                SelectFilterComboBoxLabel: "Vybrat pole",
                RefinerCheckVerified: "Lze použít jako filtr podle snímku schématu",
                RefinerCheckUnknown: "Neověřeno ve snímku schématu",
                RefinerCheckFailed: "Ověření snímku schématu selhalo",
                RefinerCheckNotRefinable: "Nelze použít jako filtr podle snímku schématu",
                FilterNameLabel: "Filtrační pole",
                FilterMaxBuckets: "Počet hodnot",
                FilterMaxBucketsWarning: "Maximální počet hodnot je 1000",
                FilterLimitReachedWarningToggle: "Zobrazit upozornění při dosažení limitu",
                FilterLimitReachedWarningMessage: "Byl dosažen limit výsledků — nejsou zobrazeny všechny odpovídající položky. Upřesněte hledání a zúžte seznam.",
                EditModeRefinerLimitReachedWarningMessage: "V režimu úprav jsou filtry omezeny na maximálně 100 položek.",
                PeopleTemplateQUserMappingWarning: "Upozornění šablony osob: hodnoty nevypadají jako identity uživatelů. Tato vlastnost pravděpodobně není mapována na procházenou vlastnost Q_USER.",
                FilterDisplayName: "Zobrazovaný název",
                FilterTemplate: "Šablona",
                AllowedEmailDomains: "Povolené e-mailové domény",
                AllowedEmailDomainsPlaceholder: "contoso.com; fabrikam.com",
                AllowedEmailDomainsInvalid: "Zadejte platné e-mailové domény oddělené středníky nebo čárkami.",
                AllowedEmailDomainsButton: "Domény ({0})",
                AllowedEmailDomainsDialogDescription: "Vybrat lze pouze osoby, jejichž e-mailová adresa patří do jedné z těchto domén. Ponechte seznam prázdný, chcete-li povolit všechny.",
                AllowedEmailDomainsNewDomain: "Doména k přidání",
                AllowedEmailDomainsAdd: "Přidat",
                AllowedEmailDomainsRemove: "Odebrat {0}",
                AllowedEmailDomainsEmpty: "Nejsou nakonfigurovány žádné domény. Vybrat lze kohokoli.",
                AllowedEmailDomainsInvalidEntry: "Zadejte platnou doménu, například contoso.com.",
                FilterExpandByDefault: "Rozbalit ve výchozím nastavení",
                ExpandAllNodesByDefault: "Rozbalit všechny uzly ve výchozím nastavení",
                ShowParentInSelectionPill: "Zobrazit nadřazený termín ve štítcích výběru",
                HideNodesNotInDataSet: "Skrýt uzly, které nejsou v aktuální sadě dat",
                // FilterType: "Typ filtru",
                FilterTypeRefiner: "Tato šablona filtru funguje jako upřesňující filtr a přijímá/odesílá dostupné/vybrané hodnoty do/z připojeného zdroje dat.",
                FilterTypeStaticFilter: "Tato šablona filtru funguje jako statický filtr a odesílá pouze libovolně vybrané hodnoty do připojeného zdroje dat. Přicházející hodnoty filtrů nejsou brány v úvahu.",
                CustomizeFiltersBtnLabel: "Upravit",
                CustomizeFiltersHeader: "Upravit filtry",
                CustomizeFiltersDescription: "Navrhovaná pole pocházejí z připojených výsledků. Test SharePointu může potvrdit pole, která vracejí hodnoty zpřesnění, ale neověřuje schéma vyhledávání. Pole můžete zadat také ručně. Statické a vlastní filtry mohou používat jiná pravidla. Další informace: https://microsoft-search.github.io/pnp-modern-search/usage/search-filters/#filter-settings",
                CustomizeFiltersFieldLabel: "Přizpůsobit filtry",
                ShowCount: "Zobrazit počet",
                Operator: "Operátor mezi hodnotami",
                ANDOperator: "A (AND)",
                OROperator: "NEBO (OR)",
                IsMulti: "Více hodnot",
                Templates: {
                    CheckBoxTemplate: "Zaškrtávací pole",
                    DateRangeTemplate: "Časové rozmezí",
                    ComboBoxTemplate: "Rozbalovací nabídka",
                    DateIntervalTemplate: "Časový interval",
                    PeopleTemplate: "Šablona pro osoby",
                    StaticPeopleTemplate: "Výběr osob",
                    TaxonomyPickerTemplate: "Výběr taxonomie",
                    HierarchicalFilterTemplate: "Hierarchický filtr",
                    TypeTemplate: "Typ",
                },
                SortBy: "Řadit hodnoty podle",
                SortDirection: "Směr řazení",
                SortByName: "Podle názvu",
                SortByCount: "Podle počtu",
                SortAscending: "Vzestupně",
                SortDescending: "Sestupně"
            },
            LayoutPage: {
                ClearAllFiltersGroupName: "Vymazat všechny filtry",
                ShowClearAllFiltersToggleLabel: "Zobrazit tlačítko \"Vymazat vše\"",
                ClearAllActionText: "Vymazat vše",
                AvailableLayoutsGroupName: "Dostupná rozvržení",
                LayoutTemplateOptionsGroupName: "Možnosti rozvržení",
                TemplateUrlFieldLabel: "Použít externí šablonu URL",
                TemplateUrlPlaceholder: "https://myfile.html",
                ErrorTemplateExtension: "Šablona musí být platný soubor .txt, .htm nebo .html",
                ErrorTemplateResolve: "Nelze načíst zadanou šablonu. Podrobnosti chyby: '{0}'",
                FiltersTemplateFieldLabel: "Upravit šablonu filtrů",
                FiltersTemplatePanelHeader: "Upravit šablonu filtrů"
            },
            InformationPage: {
                Extensibility: {
                    PanelHeader: "Konfigurujte knihovny rozšiřitelnosti pro načtení při spuštění.",
                    PanelDescription: "Přidejte/odeberte ID vlastní knihovny rozšiřitelnosti zde. Můžete zadat zobrazený název a rozhodnout, zda by knihovna měla být načtena nebo ne při spuštění. Zde budou načtena pouze vlastní rozvržení filtrů, ovládací prvky filtrů, webové komponenty a Handlebars pomocníci."
                }
            }
        },
        Styling: {
            StylingOptionsGroupName: "Možnosti stylu",
            FilterBackgroundColorLabel: "Barva pozadí filtru",
            FilterBorderColorLabel: "Barva okraje filtru",
            FilterBorderThicknessLabel: "Tloušťka okraje filtru",
            ResetToDefaultLabel: "Obnovit výchozí styl",
            ResetToDefaultDescription: "Obnovit všechny možnosti stylu na výchozí hodnoty"
        },
        TypeFilter:
        {
            Word: "Word",
            Excel: "Excel",
            PowerPoint: "PowerPoint",
            Visio: "Visio",
            OneNote: "OneNote",
            Pdf: "PDF",
            Image: "Obrázek",
            Video: "Video",
            Audio: "Audio",
            Archive: "Archiv",
            Email: "E-mail",
            Design: "Návrh",
            Font: "Písmo",
            Text: "Text",
            Markdown: "Markdown",
            Code: "Kód",
            WebPage: "Webová stránka",
            Site: "Web",
            Page: "Stránka",
            News: "Zprávy",
            List: "Seznam",
            ListItem: "Položka seznamu",
            Folder: "Složka",
            DocumentSet: "Sada dokumentů"
        }
    }
});
