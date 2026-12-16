define([], function () {
    return {
        General: {
            PlaceHolder: {
                EditLabel: "Edytuj",
                IconText: "Filtry Wyszukiwania by @PnP",
                Description: "Pokazuj filtry z powiązanego składnika wyników wyszukiwania",
                ConfigureBtnLabel: "Konfiguruj"
            },
            NoAvailableFilterMessage: "Brak dostępnych filtrów do wyświetlenia.",
            WebPartDefaultTitle: "Web Part Filtry Wyszukiwania",
            StaticPeoplePicker: {
                RemoveSelectedUserTitle: "Usuń {0}",
                SearchUsersPlaceholder: "Wyszukaj użytkowników",
                LoadingTenantUsersLabel: "Ładowanie użytkowników dzierżawy...",
                NoUsersFoundMessage: "Nie znaleziono użytkowników.",
                UnverifiedDomainsWarning: "Nie można było sprawdzić niektórych wybranych osób względem dozwolonych domen, dlatego je zachowano.",
                DisallowedDomainsWarning: "Wybrana osoba została usunięta, ponieważ jej domena poczty e-mail jest niedozwolona."
            }
        },
        PropertyPane: {
            ConnectionsPage: {
                UseDataResultsWebPartLabel: "Połącz z wynikami Web Parta",
                UseDataResultsFromComponentsLabel: "Użyj danych z następujących Web Partów",
                UseDataResultsFromComponentsDescription: "Jeśli połączysz więcej niż jeden Web Part, wartości filtrów i liczność będzie połączona po nazwach filtrów.",
                LinkToVerticalLabel: "Wyświetlaj filtry tylko wtedy, gdy wybrane są następujące branże",
                LinkToVerticalLabelHoverMessage: "Filtry będą wyświetlane tylko wtedy, gdy wybrana branża pasuje do tych skonfigurowanych dla tego składnika Web Part. W przeciwnym razie składnik Web Part będzie pusty (bez marginesów i dopełnienia) w trybie wyświetlania.",
                BidirectionalConnectionWarning: "Jeden lub więcej połączonych składników Web Part wyników wyszukiwania nie zostało skonfigurowanych do połączenia zwrotnego z tym składnikiem Web Part filtrów. Oba składniki Web Part muszą być ze sobą połączone, aby filtry działały poprawnie."
            },
            FiltersSettingsPage: {
                SettingsGroupName: "Ustawienia filtrów",
                FilterOperator: "Operator używany pomiędzy filtrami"
            },
            DataFilterCollection: {
                SelectFilterComboBoxLabel: "Wybierz pole",
                RefinerCheckVerified: "Można filtrować według migawki schematu",
                RefinerCheckUnknown: "Niezweryfikowane w migawce schematu",
                RefinerCheckFailed: "Sprawdzanie migawki schematu nie powiodło się",
                RefinerCheckNotRefinable: "Nie można filtrować według migawki schematu",
                FilterNameLabel: "Filter field",
                FilterMaxBuckets: "# wartości",
                FilterMaxBucketsWarning: "Maksymalna liczba wartości to 1000",
                FilterLimitReachedWarningToggle: "Pokaż ostrzeżenie po osiągnięciu limitu",
                FilterLimitReachedWarningMessage: "Osiągnięto limit wyników — nie wszystkie pasujące elementy są wyświetlane. Doprecyzuj wyszukiwanie, aby zawęzić listę.",
                EditModeRefinerLimitReachedWarningMessage: "W trybie edycji filtry są ograniczone do maksymalnie 100 elementów.",
                PeopleTemplateQUserMappingWarning: "Ostrzeżenie szablonu osób: wartości nie wyglądają jak tożsamości użytkowników. Ta właściwość prawdopodobnie nie jest mapowana do przeszukiwanej właściwości Q_USER.",
                FilterDisplayName: "Tytuł",
                FilterTemplate: "Szablon",
                AllowedEmailDomains: "Dozwolone domeny poczty e-mail",
                AllowedEmailDomainsPlaceholder: "contoso.com; fabrikam.com",
                AllowedEmailDomainsInvalid: "Wprowadź poprawne domeny poczty e-mail oddzielone średnikami lub przecinkami.",
                AllowedEmailDomainsButton: "Domeny ({0})",
                AllowedEmailDomainsDialogDescription: "Można wybrać tylko osoby, których adres e-mail należy do jednej z tych domen. Pozostaw listę pustą, aby zezwolić wszystkim.",
                AllowedEmailDomainsNewDomain: "Domena do dodania",
                AllowedEmailDomainsAdd: "Dodaj",
                AllowedEmailDomainsRemove: "Usuń {0}",
                AllowedEmailDomainsEmpty: "Nie skonfigurowano domen. Można wybrać każdego.",
                AllowedEmailDomainsInvalidEntry: "Wprowadź poprawną domenę, na przykład contoso.com.",
                FilterExpandByDefault: "Domyślnie rozwinięte",
                ExpandAllNodesByDefault: "Domyślnie rozwiń wszystkie węzły",
                ShowParentInSelectionPill: "Pokaż termin nadrzędny w etykietach wyboru",
                HideNodesNotInDataSet: "Ukryj węzły, których nie ma w bieżącym zestawie danych",
                FilterType: "Rodzaj filtru",
                FilterTypeRefiner: "Ten szablon filtru działa jak zawężacz i odbiera/wysyła dostępne/wybrane wartości z/do połączonego źródła danych.",
                FilterTypeStaticFilter: "Ten szablon filtru działa jak statyczny filtr i jedynie wysyła z góry wybraną wartość do połączonego źródła danych. Przychodzące wartości filtrów nie są brane pod uwagę.",
                CustomizeFiltersBtnLabel: "Edytuj",
                CustomizeFiltersHeader: "Edytuj filtry",
                CustomizeFiltersDescription: "Sugerowane pola pochodzą z połączonych wyników. Test SharePoint może potwierdzić pola zwracające wartości uściślania, ale nie sprawdza schematu wyszukiwania. Możesz też ręcznie wpisać pole. Filtry statyczne i niestandardowe mogą stosować inne reguły. Więcej informacji: https://microsoft-search.github.io/pnp-modern-search/usage/search-filters/#filter-settings",
                CustomizeFiltersFieldLabel: "Zmodyfikuj filtry",
                ShowCount: "Pokaż liczność",
                Operator: "Operator pomiędzy wartościami",
                ANDOperator: "ORAZ",
                OROperator: "LUB",
                IsMulti: "Wiele wartości",
                Templates: {
                    CheckBoxTemplate: "Pole tak/nie",
                    DateRangeTemplate: "Daty od/do",
                    ComboBoxTemplate: "Pole rozwijalne",
                    DateIntervalTemplate: "Okres czasu",
                    PeopleTemplate: "Szablon osoby",
                    StaticPeopleTemplate: "Selektor osób",
                    TaxonomyPickerTemplate: "Wybór terminu",
                    HierarchicalFilterTemplate: "Filtr hierarchiczny",
                    TypeTemplate: "Typ",
                },
                SortBy: "Sortuj po",
                SortDirection: "Kierunek sortowania",
                SortByName: "Po nazwie",
                SortByCount: "Po liczności",
                SortAscending: "Rosnąco",
                SortDescending: "Malejąco"
            },
            LayoutPage: {
                ClearAllFiltersGroupName: "Wyczyść wszystkie filtry",
                ShowClearAllFiltersToggleLabel: "Pokaż przycisk „Wyczyść wszystko”",
                ClearAllActionText: "Wyczyść wszystko",
                AvailableLayoutsGroupName: "Dostępne układy",
                LayoutTemplateOptionsGroupName: "Ustawienia układu",
                TemplateUrlFieldLabel: "Użyj adresu URL zewnętrznego szablonu",
                TemplateUrlPlaceholder: "https://myfile.html",
                ErrorTemplateExtension: "Szablon musi by poprawnym plikiem .txt, .htm lub .html",
                ErrorTemplateResolve: "Nie można rozwiązać wskazanego szablonu. Szczegóły błędu: '{0}'",
                FiltersTemplateFieldLabel: "Edytuj filtry szablonu",
                FiltersTemplatePanelHeader: "Edytuj filtry szablonu"
            },
            InformationPage: {
                Extensibility: {
                    PanelHeader: "Konfiguruj biblioteki rozszerzalności ładowane przy starcie.",
                    PanelDescription: "Dodaj/Usuń identyfikatory niestandardowych bibliotek rozszerzalności. Wybierz nazwę i zdecyduj czy mają być ładowane przy starcie. Tylko niestandardowe układy filtrów, kontrolki filtrów, komponenty web i Handlebars będą tutaj ładowane."
                }
            }
        },
        Styling: {
            StylingOptionsGroupName: "Opcje stylu",
            FilterBackgroundColorLabel: "Kolor tła filtra",
            FilterBorderColorLabel: "Kolor obramowania filtra",
            FilterBorderThicknessLabel: "Grubość obramowania filtra",
            ResetToDefaultLabel: "Przywróć domyślny styl",
            ResetToDefaultDescription: "Przywróć wszystkie opcje stylu do wartości domyślnych"
        },
        TypeFilter:
        {
            Word: "Word",
            Excel: "Excel",
            PowerPoint: "PowerPoint",
            Visio: "Visio",
            OneNote: "OneNote",
            Pdf: "PDF",
            Image: "Obraz",
            Video: "Wideo",
            Audio: "Audio",
            Archive: "Archiwum",
            Email: "E-mail",
            Design: "Projekt",
            Font: "Czcionka",
            Text: "Tekst",
            Markdown: "Markdown",
            Code: "Kod",
            WebPage: "Strona internetowa",
            Site: "Witryna",
            Page: "Strona",
            News: "Wiadomości",
            List: "Lista",
            ListItem: "Element listy",
            Folder: "Folder",
            DocumentSet: "Zestaw dokumentów"
        }
    }
});