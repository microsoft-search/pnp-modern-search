define([], function () {
    return {
        General: {
            PlaceHolder: {
                EditLabel: "Modifica",
                IconText: "Filtri di ricerca di @PnP",
                Description: "Visualizza filtri da una Web Part dei risultati di ricerca collegato",
                ConfigureBtnLabel: "Configura"
            },
            NoAvailableFilterMessage: "Nessun filtro disponibile da visualizzare.",
            WebPartDefaultTitle: "Web Part dei Filtri di Ricerca",
            StaticPeoplePicker: {
                RemoveSelectedUserTitle: "Rimuovi {0}",
                SearchUsersPlaceholder: "Cerca utenti",
                LoadingTenantUsersLabel: "Caricamento utenti del tenant...",
                NoUsersFoundMessage: "Nessun utente trovato.",
                UnverifiedDomainsWarning: "Non è stato possibile verificare alcune persone selezionate rispetto ai domini consentiti; le selezioni sono state mantenute.",
                DisallowedDomainsWarning: "Una persona selezionata è stata rimossa perché il suo dominio di posta elettronica non è consentito."
            }
        },
        PropertyPane: {
            ConnectionsPage: {
                UseDataResultsWebPartLabel: "Connetti a una Web Part dei risultati di ricerca",
                UseDataResultsFromComponentsLabel: "Usa dati da questa Web Part",
                UseDataResultsFromComponentsDescription: "Se colleghi più di una Web Part, i valori e i conteggi dei filtri saranno uniti per nomi di filtro simili.",
                LinkToVerticalLabel: "Visualizza i filtri solo quando sono selezionati i seguenti verticali",
                LinkToVerticalLabelHoverMessage: "I filtri saranno visualizzati solo se il verticale selezionato corrisponde a quelli configurati per questa Web Part. Altrimenti, la Web Part sarà vuota (nessun margine e nessun padding) in modalità di visualizzazione.",
                BidirectionalConnectionWarning: "Una o più Web Part dei risultati di ricerca connesse non sono state configurate per ricollegarsi a questa Web Part dei filtri. Entrambe le Web Part devono essere collegate tra loro affinché i filtri funzionino correttamente."
            },
            FiltersSettingsPage: {
                SettingsGroupName: "Impostazioni dei filtri",
                FilterOperator: "Operatore da usare tra i filtri"
            },
            DataFilterCollection: {
                SelectFilterComboBoxLabel: "Seleziona campo",
                RefinerCheckVerified: "Filtrabile nell'istantanea dello schema",
                RefinerCheckUnknown: "Non verificato nell'istantanea dello schema",
                RefinerCheckFailed: "Verifica dell'istantanea dello schema non riuscita",
                RefinerCheckNotRefinable: "Non filtrabile nell'istantanea dello schema",
                FilterNameLabel: "Campo filtro",
                FilterMaxBuckets: "# di valori",
                FilterMaxBucketsWarning: "Il numero massimo di valori è 1000",
                FilterLimitReachedWarningToggle: "Mostra avviso quando il limite viene raggiunto",
                FilterLimitReachedWarningMessage: "Limite risultati raggiunto — non vengono mostrati tutti gli elementi corrispondenti. Affina la ricerca per restringere l'elenco.",
                EditModeRefinerLimitReachedWarningMessage: "In modalità di modifica, i filtri sono limitati a un massimo di 100 elementi.",
                PeopleTemplateQUserMappingWarning: "Avviso modello Persone: i valori non sembrano identità utente. Probabilmente questa proprietà non è mappata a una proprietà di ricerca per indicizzazione Q_USER.",
                FilterDisplayName: "Nome visualizzato",
                FilterTemplate: "Modello",
                AllowedEmailDomains: "Domini di posta elettronica consentiti",
                AllowedEmailDomainsPlaceholder: "contoso.com; fabrikam.com",
                AllowedEmailDomainsInvalid: "Immetti domini di posta elettronica validi separati da punti e virgola o virgole.",
                AllowedEmailDomainsButton: "Domini ({0})",
                AllowedEmailDomainsDialogDescription: "È possibile selezionare solo le persone il cui indirizzo di posta elettronica appartiene a uno di questi domini. Lascia l'elenco vuoto per consentire tutti.",
                AllowedEmailDomainsNewDomain: "Dominio da aggiungere",
                AllowedEmailDomainsAdd: "Aggiungi",
                AllowedEmailDomainsRemove: "Rimuovi {0}",
                AllowedEmailDomainsEmpty: "Nessun dominio configurato. È possibile selezionare chiunque.",
                AllowedEmailDomainsInvalidEntry: "Immetti un dominio valido, ad esempio contoso.com.",
                FilterExpandByDefault: "Espandi per impostazione predefinita",
                ExpandAllNodesByDefault: "Espandi tutti i nodi per impostazione predefinita",
                ShowParentInSelectionPill: "Mostra il termine padre nelle etichette di selezione",
                HideNodesNotInDataSet: "Nascondi i nodi non presenti nel set di dati corrente",
                FilterType: "Tipo di filtro",
                FilterTypeRefiner: "Questo modello di filtro agisce come un raffinatore e riceve/invia valori disponibili/selezionati da/a la fonte dati collegata.",
                FilterTypeStaticFilter: "Questo modello di filtro agisce come un filtro statico e invia solo valori selezionati arbitrariamente alla fonte dati collegata. I valori dei filtri in entrata non sono presi in considerazione.",
                CustomizeFiltersBtnLabel: "Modifica",
                CustomizeFiltersHeader: "Modifica filtri",
                CustomizeFiltersDescription: "I campi suggeriti provengono dai risultati connessi. Un test SharePoint può confermare i campi che restituiscono valori di perfezionamento, ma non verifica lo schema di ricerca. Puoi anche inserire un campo manualmente. I filtri statici e personalizzati possono usare regole diverse. Ulteriori informazioni: https://microsoft-search.github.io/pnp-modern-search/usage/search-filters/#filter-settings",
                CustomizeFiltersFieldLabel: "Personalizza filtri",
                ShowCount: "Mostra conteggio",
                Operator: "Operatore tra i valori",
                ANDOperator: "AND",
                OROperator: "OR",
                IsMulti: "Valori multipli",
                Templates: {
                    CheckBoxTemplate: "Casella di controllo",
                    DateRangeTemplate: "Intervallo di date",
                    ComboBoxTemplate: "Casella combinata",
                    DateIntervalTemplate: "Intervallo di tempo",
                    PeopleTemplate: "Modello di persona",
                    StaticPeopleTemplate: "Selettore di persone",
                    TaxonomyPickerTemplate: "Selettore di tassonomia",
                    HierarchicalFilterTemplate: "Filtro gerarchico",
                    TypeTemplate: "Tipo",
                },
                SortBy: "Ordina valori per",
                SortDirection: "Direzione di ordinamento",
                SortByName: "Per nome",
                SortByCount: "Per conteggio",
                SortAscending: "Crescente",
                SortDescending: "Decrescente"
            },
            LayoutPage: {
                ClearAllFiltersGroupName: "Cancella tutti i filtri",
                ShowClearAllFiltersToggleLabel: "Mostra il pulsante \"Cancella tutto\"",
                ClearAllActionText: "Cancella tutto",
                AvailableLayoutsGroupName: "Layout disponibili",
                LayoutTemplateOptionsGroupName: "Opzioni del layout",
                TemplateUrlFieldLabel: "Usa un URL di modello esterno",
                TemplateUrlPlaceholder: "https://myfile.html",
                ErrorTemplateExtension: "Il modello deve essere un file .txt, .htm o .html valido",
                ErrorTemplateResolve: "Impossibile risolvere il modello specificato. Dettagli dell'errore: '{0}'",
                FiltersTemplateFieldLabel: "Modifica modello di filtri",
                FiltersTemplatePanelHeader: "Modifica modello di filtri"
            },
            InformationPage: {
                Extensibility: {
                    PanelHeader: "Configura le librerie di estensibilità da caricare all'avvio.",
                    PanelDescription: "Aggiungi/Rimuovi qui gli ID della tua libreria di estensibilità personalizzata. Puoi specificare un nome visualizzato e decidere se la libreria deve essere caricata o meno all'avvio. Solo i layout dei filtri, i controlli dei filtri, i componenti web e gli helper Handlebars personalizzati saranno caricati qui."
                }
            }
        },
        Styling: {
            StylingOptionsGroupName: "Opzioni di stile",
            FilterBackgroundColorLabel: "Colore di sfondo del filtro",
            FilterBorderColorLabel: "Colore del bordo del filtro",
            FilterBorderThicknessLabel: "Spessore del bordo del filtro",
            ResetToDefaultLabel: "Ripristina stile predefinito",
            ResetToDefaultDescription: "Ripristina tutte le opzioni di stile ai valori predefiniti"
        },
        TypeFilter:
        {
            Word: "Word",
            Excel: "Excel",
            PowerPoint: "PowerPoint",
            Visio: "Visio",
            OneNote: "OneNote",
            Pdf: "PDF",
            Image: "Immagine",
            Video: "Video",
            Audio: "Audio",
            Archive: "Archivio",
            Email: "Posta elettronica",
            Design: "Progettazione",
            Font: "Carattere",
            Text: "Testo",
            Markdown: "Markdown",
            Code: "Codice",
            WebPage: "Pagina Web",
            Site: "Sito",
            Page: "Pagina",
            News: "Novità",
            List: "Elenco",
            ListItem: "Elemento elenco",
            Folder: "Cartella",
            DocumentSet: "Set di documenti"
        }
    }
});