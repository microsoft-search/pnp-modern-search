define([], function () {
    return {
        General: {
            PlaceHolder: {
                EditLabel: "Modifier",
                IconText: "Filtres de recherche par @PnP",
                Description: "Affiche les filtres d'un composant Web connecté des résultats de recherche ",
                ConfigureBtnLabel: "Configurer"
            },
            NoAvailableFilterMessage: "Aucun filtre disponible à afficher.",
            WebPartDefaultTitle: "Composant Web des filtres de recherche",
            StaticPeoplePicker: {
                RemoveSelectedUserTitle: "Retirer {0}",
                SearchUsersPlaceholder: "Rechercher des utilisateurs",
                LoadingTenantUsersLabel: "Chargement des utilisateurs du locataire...",
                NoUsersFoundMessage: "Aucun utilisateur trouvé.",
                UnverifiedDomainsWarning: "Certaines personnes sélectionnées n'ont pas pu être vérifiées par rapport aux domaines autorisés et ont été conservées.",
                DisallowedDomainsWarning: "Une personne sélectionnée a été retirée, car son domaine de messagerie n'est pas autorisé."
            }
        },
        PropertyPane: {
            ConnectionsPage: {
                UseDataResultsWebPartLabel: "Se connecter à un composant Web des résultats des données",
                UseDataResultsFromComponentsLabel: "Utiliser les données de ces composants Web",
                UseDataResultsFromComponentsDescription: "Si vous connectez plusieurs composants Web, les valeurs et les nombres de filtres seront fusionnés avec les noms de filtres similaires",
                UseDataVerticalsWebPartLabel: "Se connecter à un composant WebPart de verticales",
                UseDataVerticalsFromComponentLabel: "Utiliser les verticales de ce composant",
                LinkToVerticalLabel: "Afficher les données uniquement lorsque les verticales suivantes sont sélectionnées",
                LinkToVerticalLabelHoverMessage: "Les filtres ne seront affichés que si la verticale sélectionnée correspond à celles configurées pour ce composant WebPart. Sinon, le composant WebPart restera vide (pas de marge ni de remplissage) en mode affichage.",
                BidirectionalConnectionWarning: "Un ou plusieurs composants WebPart de résultats de recherche connectés n'ont pas été configurés pour se reconnecter à ce composant WebPart de filtres. Les deux composants WebPart doivent être connectés l'un à l'autre pour que les filtres fonctionnent correctement."
            },
            FiltersSettingsPage: {
                SettingsGroupName: "Paramètres des filtres",
                FilterOperator: "Opérateur à utiliser entre les filtres"
            },
            DataFilterCollection: {
                SelectFilterComboBoxLabel: "Sélectionner un champ",
                RefinerCheckVerified: "Utilisable comme filtre dans l’instantané du schéma",
                RefinerCheckUnknown: "Non vérifié dans l’instantané du schéma",
                RefinerCheckFailed: "Échec de la vérification de l’instantané du schéma",
                RefinerCheckNotRefinable: "Non utilisable comme filtre dans l’instantané du schéma",
                FilterNameLabel: "Champ de filtre",
                FilterMaxBuckets: "Nombre de valeurs",
                FilterMaxBucketsWarning: "Le nombre maximum de valeurs est 1000",
                FilterLimitReachedWarningToggle: "Afficher un avertissement lorsque la limite est atteinte",
                FilterLimitReachedWarningMessage: "Limite de résultats atteinte — tous les éléments correspondants ne sont pas affichés. Affinez votre recherche pour réduire la liste.",
                EditModeRefinerLimitReachedWarningMessage: "En mode édition, les filtres sont limités à 100 éléments maximum.",
                PeopleTemplateQUserMappingWarning: "Avertissement du modèle Personnes : les valeurs ne ressemblent pas à des identités utilisateur. Cette propriété n'est probablement pas mappée à une propriété analysée Q_USER.",
                FilterDisplayName: "Nom d'affichage",
                FilterTemplate: "Modèle",
                AllowedEmailDomains: "Domaines de messagerie autorisés",
                AllowedEmailDomainsPlaceholder: "contoso.com; fabrikam.com",
                AllowedEmailDomainsInvalid: "Saisissez des domaines de messagerie valides séparés par des points-virgules ou des virgules.",
                AllowedEmailDomainsButton: "Domaines ({0})",
                AllowedEmailDomainsDialogDescription: "Seules les personnes dont l'adresse e-mail appartient à l'un de ces domaines peuvent être sélectionnées. Laissez la liste vide pour autoriser tout le monde.",
                AllowedEmailDomainsNewDomain: "Domaine à ajouter",
                AllowedEmailDomainsAdd: "Ajouter",
                AllowedEmailDomainsRemove: "Supprimer {0}",
                AllowedEmailDomainsEmpty: "Aucun domaine configuré. Tout le monde peut être sélectionné.",
                AllowedEmailDomainsInvalidEntry: "Saisissez un domaine valide, par exemple contoso.com.",
                FilterExpandByDefault: "Agrandir par défaut",
                ExpandAllNodesByDefault: "Développer tous les nœuds par défaut",
                ShowParentInSelectionPill: "Afficher le terme parent dans les étiquettes de sélection",
                HideNodesNotInDataSet: "Masquer les nœuds absents du jeu de données actuel",
                FilterType: "Type de filtre",
                FilterTypeRefiner: "Ce modèle de filtre sert de raffineur et reçoit/envoie les valeurs disponibles/sélectionnées à partir de/vers la source de données connectée.",
                FilterTypeStaticFilter: "Ce modèle de filtre agit comme un filtre statique et envoie uniquement les valeurs sélectionnées de façon arbitraire à la source de données connectée. Les valeurs des filtres entrants ne sont pas prises en compte",
                CustomizeFiltersBtnLabel: "Modifier",
                CustomizeFiltersHeader: "Modifier les filtres",
                CustomizeFiltersDescription: "Les champs suggérés proviennent des résultats connectés. Un test SharePoint peut confirmer les champs qui renvoient des valeurs d’affinement, mais ne valide pas le schéma de recherche. Vous pouvez aussi saisir un champ manuellement. Les filtres statiques et personnalisés peuvent suivre d’autres règles. Pour en savoir plus : https://microsoft-search.github.io/pnp-modern-search/usage/search-filters/#filter-settings",
                CustomizeFiltersFieldLabel: "Personnaliser les filtres",
                ShowCount: "Afficher le nombre",
                Operator: "Opérateur entre les valeurs",
                ANDOperator: "ET",
                OROperator: "OU",
                IsMulti: "Valeur multiple",
                Templates: {
                    CheckBoxTemplate: "Case à cocher",
                    DateRangeTemplate: "Période",
                    ComboBoxTemplate: "Zone de liste modifiable",
                    DateIntervalTemplate: "Intervalle de dates",
                    PeopleTemplate: "Modèle de personne",
                    StaticPeopleTemplate: "Sélecteur de personnes",
                    TaxonomyPickerTemplate: "Sélecteur de taxonomie",
                    HierarchicalFilterTemplate: "Filtre hiérarchique",
                    TypeTemplate: "Type",
                },
                SortBy: "Trier les valeurs par",
                SortDirection: "Sens de tri",
                SortByName: "Par nom",
                SortByCount: "Par nombre",
                SortAscending: "Croissant",
                SortDescending: "Décroissant"
            },
            LayoutPage: {
                ClearAllFiltersGroupName: "Effacer tous les filtres",
                ShowClearAllFiltersToggleLabel: "Afficher le bouton « Tout effacer »",
                ClearAllActionText: "Tout effacer",
                AvailableLayoutsGroupName: "Mises en page disponibles",
                LayoutTemplateOptionsGroupName: "Options de mise en page",
                TemplateUrlFieldLabel: "Utiliser une adresse URL de modèle externe",
                TemplateUrlPlaceholder: "https://myfile.html",
                ErrorTemplateExtension: "Le modèle doit être un fichier .txt, .htm ou .html valide",
                ErrorTemplateResolve: "Impossible de résoudre le modèle indiqué. Renseignements sur l'erreur '{0}'",
                FiltersTemplateFieldLabel: "Modifier le modèle de filtres",
                FiltersTemplatePanelHeader: "Modifier le modèle de filtres"
            },
            InformationPage: {
                Extensibility: {
                    PanelHeader: "Configurez les bibliothèques d’extensibilité pour qu’elles soient chargées au démarrage.",
                    PanelDescription: "Ajoutez ou supprimez vos identifiants personnalisés de la bibliothèque d’extensibilités ici. Vous pouvez préciser un nom d’affichage et décider si la bibliothèque doit être téléchargée ou non au démarrage. Seuls les mises en page de filtres, les contrôles de filtre, les composants Web et les assistants d’expressions entre accolades personnalisés sont chargés ici."
                }
            }
        },
        Styling: {
            StylingOptionsGroupName: "Options de style",
            FilterBackgroundColorLabel: "Couleur d'arrière-plan du filtre",
            FilterBorderColorLabel: "Couleur de bordure du filtre",
            FilterBorderThicknessLabel: "Épaisseur de bordure du filtre",
            ResetToDefaultLabel: "Réinitialiser le style par défaut",
            ResetToDefaultDescription: "Réinitialiser toutes les options de style à leurs valeurs par défaut"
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
            Video: "Vidéo",
            Audio: "Audio",
            Archive: "Archive",
            Email: "E-mail",
            Design: "Conception",
            Font: "Police",
            Text: "Texte",
            Markdown: "Markdown",
            Code: "Code",
            WebPage: "Page web",
            Site: "Site",
            Page: "Page",
            News: "Actualités",
            List: "Liste",
            ListItem: "Élément de liste",
            Folder: "Dossier",
            DocumentSet: "Jeu de documents"
        }
    }
});