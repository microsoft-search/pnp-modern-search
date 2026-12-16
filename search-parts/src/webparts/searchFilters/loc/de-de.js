define([], function () {
    return {
        General: {
            PlaceHolder: {
                EditLabel: "Bearbeiten",
                IconText: "Such Filter von @PnP",
                Description: "Zeigt Filter eines verbundenen Suchergebnis Webparts an.",
                ConfigureBtnLabel: "Konfigurieren"
            },
            NoAvailableFilterMessage: "Keine Filter zum Anzeigen verfügbar.",
            WebPartDefaultTitle: "Suchfilter Web Part",
            StaticPeoplePicker: {
                RemoveSelectedUserTitle: "{0} entfernen",
                SearchUsersPlaceholder: "Benutzer suchen",
                LoadingTenantUsersLabel: "Mandantenbenutzer werden geladen...",
                NoUsersFoundMessage: "Keine Benutzer gefunden.",
                UnverifiedDomainsWarning: "Einige ausgewählte Personen konnten nicht anhand der zulässigen Domänen überprüft werden und wurden beibehalten.",
                DisallowedDomainsWarning: "Eine ausgewählte Person wurde entfernt, weil ihre E-Mail-Domäne nicht zulässig ist."
            }
        },
        PropertyPane: {
            ConnectionsPage: {
                UseDataResultsWebPartLabel: "Verbinde einen Suchergebnis Webpart.",
                UseDataResultsFromComponentsLabel: "Benutze Daten von diesen Webparts",
                UseDataResultsFromComponentsDescription: "Wenn mehr als ein Webpart verbunden ist, dann werden die Filter Werte und die Anzahl für ähnliche Filter Namen zusammengeführt.",
                LinkToVerticalLabel: "Zeige Filter nur an, wenn folgende Vertikale ausgewählt sind",
                LinkToVerticalLabelHoverMessage: "Diese Filter werden nur angezeigt, wenn das ausgewählte Vertikal mit einem der für dieses Webpart konfigurierten übereinstimmt. Ansonsten bleibt das Webpart im Anzeigemodus leer (kein Rand).",
                BidirectionalConnectionWarning: "Ein oder mehrere verbundene Suchergebnis-Webparts wurden nicht so konfiguriert, dass sie eine Rückverbindung zu diesem Filter-Webpart herstellen. Beide Webparts müssen miteinander verbunden sein, damit die Filter korrekt funktionieren."
            },
            FiltersSettingsPage: {
                SettingsGroupName: "Filter Einstellungen",
                FilterOperator: "Operator zwischen den Filtern"
            },
            DataFilterCollection: {
                SelectFilterComboBoxLabel: "Wähle ein Feld",
                RefinerCheckVerified: "Im Schemaschnappschuss als Filter verwendbar",
                RefinerCheckUnknown: "Im Schemaschnappschuss nicht bestätigt",
                RefinerCheckFailed: "Prüfung des Schemaschnappschusses fehlgeschlagen",
                RefinerCheckNotRefinable: "Im Schemaschnappschuss nicht als Filter verwendbar",
                FilterNameLabel: "Filter Feld",
                FilterMaxBuckets: "# der Werte",
                FilterMaxBucketsWarning: "Die maximale Anzahl von Werten ist 1000",
                FilterLimitReachedWarningToggle: "Warnung anzeigen, wenn das Limit erreicht ist",
                FilterLimitReachedWarningMessage: "Ergebnislimit erreicht — nicht alle passenden Elemente werden angezeigt. Verfeinern Sie Ihre Suche, um die Liste einzugrenzen.",
                EditModeRefinerLimitReachedWarningMessage: "Im Bearbeitungsmodus sind Verfeinerer auf maximal 100 Elemente begrenzt.",
                PeopleTemplateQUserMappingWarning: "Warnung für Personenvorlage: Die Werte sehen nicht wie Benutzeridentitäten aus. Diese Eigenschaft ist wahrscheinlich nicht einer Q_USER-Crawleigenschaft zugeordnet.",
                FilterDisplayName: "Anzeige name",
                FilterTemplate: "Vorlage",
                AllowedEmailDomains: "Zulässige E-Mail-Domänen",
                AllowedEmailDomainsPlaceholder: "contoso.com; fabrikam.com",
                AllowedEmailDomainsInvalid: "Geben Sie gültige E-Mail-Domänen ein, getrennt durch Semikolons oder Kommas.",
                AllowedEmailDomainsButton: "Domänen ({0})",
                AllowedEmailDomainsDialogDescription: "Nur Personen, deren E-Mail-Adresse zu einer dieser Domänen gehört, können ausgewählt werden. Lassen Sie die Liste leer, um alle zuzulassen.",
                AllowedEmailDomainsNewDomain: "Hinzuzufügende Domäne",
                AllowedEmailDomainsAdd: "Hinzufügen",
                AllowedEmailDomainsRemove: "{0} entfernen",
                AllowedEmailDomainsEmpty: "Keine Domänen konfiguriert. Alle Personen können ausgewählt werden.",
                AllowedEmailDomainsInvalidEntry: "Geben Sie eine gültige Domäne ein, z. B. contoso.com.",
                FilterExpandByDefault: "Standardmäßig erweitert",
                ExpandAllNodesByDefault: "Alle Knoten standardmäßig erweitern",
                ShowParentInSelectionPill: "Übergeordneten Begriff in Auswahlchips anzeigen",
                HideNodesNotInDataSet: "Knoten ausblenden, die nicht im aktuellen Datensatz enthalten sind",
                FilterType: "Filter Typ",
                FilterTypeRefiner: "Diese Filter Vorlage agiert als ein Verfeinerer und erhält/sendet verfügbare/ausgewählte Werte von/zu einer verbundenen Datenquelle.",
                FilterTypeStaticFilter: "Diese Filter Vorlage agiert als ein statischer Filter und sendet nur willkürlich ausgewählte Werte zu der verbundenen Datenquelle. Einkommende Filter Werte werden nicht beachtet.",
                CustomizeFiltersBtnLabel: "Bearbeiten",
                CustomizeFiltersHeader: "Filter bearbeiten",
                CustomizeFiltersDescription: "Vorgeschlagene Felder stammen aus verbundenen Ergebnissen. Ein SharePoint-Test kann Felder bestätigen, die Verfeinerungswerte zurückgeben, prüft aber nicht das Suchschema. Sie können ein Feld auch manuell eingeben. Für statische und benutzerdefinierte Filter können andere Regeln gelten. Weitere Informationen: https://microsoft-search.github.io/pnp-modern-search/usage/search-filters/#filter-settings",
                CustomizeFiltersFieldLabel: "Filter anpassen",
                ShowCount: "Zeige Anzahl",
                Operator: "Operator zwichen Werten",
                ANDOperator: "AND",
                OROperator: "OR",
                IsMulti: "Mehrere Werte",
                Templates: {
                    CheckBoxTemplate: "Checkbox",
                    DateRangeTemplate: "Datumsbereich",
                    ComboBoxTemplate: "Combobox",
                    DateIntervalTemplate: "Datums Interval",
                    PeopleTemplate: "Personenvorlage",
                    StaticPeopleTemplate: "Personenauswahl",
                    TaxonomyPickerTemplate: "Taxonomy Picker",
                    HierarchicalFilterTemplate: "Hierarchischer Filter",
                    TypeTemplate: "Typ",
                },
                SortBy: "Sortiere Werte nach",
                SortDirection: "Sortier Richtung",
                SortByName: "Nach Name",
                SortByCount: "Nach Anzahl",
                SortAscending: "Aufsteigend",
                SortDescending: "Absteigend"
            },
            LayoutPage: {
                ClearAllFiltersGroupName: "Alle Filter löschen",
                ShowClearAllFiltersToggleLabel: "Schaltfläche \"Alle löschen\" anzeigen",
                ClearAllActionText: "Alle löschen",
                AvailableLayoutsGroupName: "Verfügbare Layouts",
                LayoutTemplateOptionsGroupName: "Layout Optionen",
                TemplateUrlFieldLabel: "Benutze ein externe Vorlagen URL.",
                TemplateUrlPlaceholder: "https://meinedatei.html",
                ErrorTemplateExtension: "Die Vorlage muss eine valide .txt, .htm oder .html Datei sein",
                ErrorTemplateResolve: "Kann die angegebene Vorlage nicht auflösen. Fehler Details: '{0}'",
                FiltersTemplateFieldLabel: "Filter Vorlage bearbeiten",
                FiltersTemplatePanelHeader: "Filter Vorlage bearbeiten"
            },
            InformationPage: {
                Extensibility: {
                    PanelHeader: "Erweiterungsbibliotheken, die beim Start geladen werden, konfigurieren",
                    PanelDescription: "Hier können Sie die IDs Ihrer benutzerdefinierten Erweiterungsbibliotheken hinzufügen/entfernen. Sie können einen Anzeigenamen angeben und entscheiden, ob die Bibliothek beim Starten geladen werden soll oder nicht. Nur benutzerdefinierte Filterlayouts, Filtersteuerelemente, Webkomponenten und Handlebars-Helfer werden hier geladen."
                }
            }
        },
        Styling: {
            StylingOptionsGroupName: "Stiloptionen",
            FilterBackgroundColorLabel: "Filter-Hintergrundfarbe",
            FilterBorderColorLabel: "Filter-Rahmenfarbe",
            FilterBorderThicknessLabel: "Filter-Rahmenstärke",
            ResetToDefaultLabel: "Styling auf Standard zurücksetzen",
            ResetToDefaultDescription: "Alle Styling-Optionen auf ihre Standardwerte zurücksetzen"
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
            Audio: "Audio",
            Archive: "Archiv",
            Email: "E-Mail",
            Design: "Design",
            Font: "Schriftart",
            Text: "Text",
            Markdown: "Markdown",
            Code: "Code",
            WebPage: "Webseite",
            Site: "Website",
            Page: "Seite",
            News: "News",
            List: "Liste",
            ListItem: "Listenelement",
            Folder: "Ordner",
            DocumentSet: "Dokumentensatz"
        }
    }
});