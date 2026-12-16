define([], function () {
    return {
        General: {
            PlaceHolder: {
                EditLabel: "Editar",
                IconText: "Filtros de búsqueda por @PnP",
                Description: "Muestra los filtros de un Web Part de resultados de búsqueda conectado",
                ConfigureBtnLabel: "Configurar"
            },
            NoAvailableFilterMessage: "No hay ningún filtro disponible para mostrar.",
            WebPartDefaultTitle: "Web Part de filtros de búsqueda",
            StaticPeoplePicker: {
                RemoveSelectedUserTitle: "Quitar {0}",
                SearchUsersPlaceholder: "Buscar usuarios",
                LoadingTenantUsersLabel: "Cargando usuarios del inquilino...",
                NoUsersFoundMessage: "No se encontraron usuarios.",
                UnverifiedDomainsWarning: "No se pudieron verificar algunas personas seleccionadas con respecto a los dominios permitidos y se conservaron.",
                DisallowedDomainsWarning: "Se quitó una persona seleccionada porque su dominio de correo electrónico no está permitido."
            }
        },
        PropertyPane: {
            ConnectionsPage: {
                UseDataResultsWebPartLabel: "Conectar con un Web Part de resultados de búsqueda",
                UseDataResultsFromComponentsLabel: "Utilizar los datos de estos Web Parts",
                UseDataResultsFromComponentsDescription: "Si conecta más de un Web Part, los valores de los filtros y los recuentos se fusionarán para nombres de filtros similares.",
                LinkToVerticalLabel: "Muestra los filtros sólo cuando se seleccionan las siguientes verticales",
                LinkToVerticalLabelHoverMessage: "Los filtros se mostrarán sólo si la vertical seleccionada coincide con las configuradas para este Web Part. De lo contrario, el Web Part estará en blanco (sin margen y sin relleno) en el modo de visualización.",
                BidirectionalConnectionWarning: "Uno o más Web Parts de resultados de búsqueda conectados no han sido configurados para conectarse de vuelta a este Web Part de filtros. Ambos Web Parts deben estar conectados entre sí para que los filtros funcionen correctamente."
            },
            FiltersSettingsPage: {
                SettingsGroupName: "Configuración de los filtros",
                FilterOperator: "Operador a utilizar entre filtros"
            },
            DataFilterCollection: {
                SelectFilterComboBoxLabel: "Seleccionar campo",
                RefinerCheckVerified: "Filtrable en la instantánea del esquema",
                RefinerCheckUnknown: "No verificado en la instantánea del esquema",
                RefinerCheckFailed: "Error al comprobar la instantánea del esquema",
                RefinerCheckNotRefinable: "No filtrable en la instantánea del esquema",
                FilterNameLabel: "Campo de filtrado",
                FilterMaxBuckets: "# de valores",
                FilterMaxBucketsWarning: "El número máximo de valores es 1000",
                FilterLimitReachedWarningToggle: "Mostrar advertencia cuando se alcance el límite",
                FilterLimitReachedWarningMessage: "Se alcanzó el límite de resultados — no se muestran todos los elementos coincidentes. Refine su búsqueda para reducir la lista.",
                EditModeRefinerLimitReachedWarningMessage: "En el modo de edición, los filtros están limitados a un máximo de 100 elementos.",
                PeopleTemplateQUserMappingWarning: "Advertencia de plantilla de personas: los valores no parecen identidades de usuario. Es probable que esta propiedad no esté asignada a una propiedad rastreada Q_USER.",
                FilterDisplayName: "Nombre para mostrar",
                FilterTemplate: "Plantilla",
                AllowedEmailDomains: "Dominios de correo electrónico permitidos",
                AllowedEmailDomainsPlaceholder: "contoso.com; fabrikam.com",
                AllowedEmailDomainsInvalid: "Introduzca dominios de correo electrónico válidos separados por punto y coma o comas.",
                AllowedEmailDomainsButton: "Dominios ({0})",
                AllowedEmailDomainsDialogDescription: "Solo se pueden seleccionar personas cuya dirección de correo electrónico pertenezca a uno de estos dominios. Deje la lista vacía para permitir a todos.",
                AllowedEmailDomainsNewDomain: "Dominio que se va a agregar",
                AllowedEmailDomainsAdd: "Agregar",
                AllowedEmailDomainsRemove: "Quitar {0}",
                AllowedEmailDomainsEmpty: "No hay dominios configurados. Se puede seleccionar a cualquier persona.",
                AllowedEmailDomainsInvalidEntry: "Introduzca un dominio válido, por ejemplo contoso.com.",
                FilterExpandByDefault: "Expandir por defecto",
                ExpandAllNodesByDefault: "Expandir todos los nodos por defecto",
                ShowParentInSelectionPill: "Mostrar el término principal en las etiquetas de selección",
                HideNodesNotInDataSet: "Ocultar nodos que no estén en el conjunto de datos actual",
                FilterType: "Tipo de filtro",
                FilterTypeRefiner: "Esta plantilla de filtro actúa como un refinador y recibe/envía valores disponibles/seleccionados desde/a la fuente de datos conectada.",
                FilterTypeStaticFilter: "Esta plantilla de filtro actúa como un filtro estático y sólo envía valores seleccionados arbitrariamente a la fuente de datos conectada. Los valores entrantes del filtro no se tienen en cuenta.",
                CustomizeFiltersBtnLabel: "Editar",
                CustomizeFiltersHeader: "Editar filtros",
                CustomizeFiltersDescription: "Los campos sugeridos proceden de los resultados conectados. Una prueba de SharePoint puede confirmar los campos que devuelven valores de refinador, pero no valida el esquema de búsqueda. También puede escribir un campo manualmente. Los filtros estáticos y personalizados pueden usar otras reglas. Más información: https://microsoft-search.github.io/pnp-modern-search/usage/search-filters/#filter-settings",
                CustomizeFiltersFieldLabel: "Personalizar los filtros",
                ShowCount: "Mostrar el recuento",
                Operator: "Operador entre valores",
                ANDOperator: "Y",
                OROperator: "O",
                IsMulti: "Valores múltiples",
                Templates: {
                    CheckBoxTemplate: "Casilla de verificación",
                    DateRangeTemplate: "Rango de fechas",
                    ComboBoxTemplate: "Caja combo",
                    DateIntervalTemplate: "Intervalo de fechas",
                    PeopleTemplate: "Plantilla de persona",
                    StaticPeopleTemplate: "Selector de personas",
                    TaxonomyPickerTemplate: "Selector de taxonomía",
                    HierarchicalFilterTemplate: "Filtro jerárquico",
                    TypeTemplate: "Tipo",
                },
                SortBy: "Ordenar los valores por",
                SortDirection: "Dirección de ordenación",
                SortByName: "Por nombre",
                SortByCount: "Por el recuento",
                SortAscending: "Ascendente",
                SortDescending: "Descendente"
            },
            LayoutPage: {
                ClearAllFiltersGroupName: "Borrar todos los filtros",
                ShowClearAllFiltersToggleLabel: "Mostrar el botón \"Borrar todo\"",
                ClearAllActionText: "Borrar todo",
                AvailableLayoutsGroupName: "Diseños disponibles",
                LayoutTemplateOptionsGroupName: "Opciones de diseño",
                TemplateUrlFieldLabel: "Utilizar una URL de plantilla externa",
                TemplateUrlPlaceholder: "https://myfile.html",
                ErrorTemplateExtension: "La plantilla debe ser un archivo .txt, .htm o .html válido",
                ErrorTemplateResolve: "No se ha podido resolver la plantilla especificada. Detalles del error: '{0}'",
                FiltersTemplateFieldLabel: "Editar plantilla de filtros",
                FiltersTemplatePanelHeader: "Editar plantilla de filtros"
            },
            InformationPage: {
                Extensibility: {
                    PanelHeader: "Configurar las bibliotecas de extensibilidad para que se carguen al inicio.",
                    PanelDescription: "Añada/elimine sus IDs de bibliotecas de extensibilidad personalizadas aquí. Puede especificar un nombre para mostrar y decidir si la biblioteca debe cargarse o no al inicio. Sólo se cargarán aquí los diseños de filtros, los controles de filtro, los componentes web y los elementos auxiliares de Handlebars personalizados."
                }
            }
        },
        Styling: {
            StylingOptionsGroupName: "Opciones de estilo",
            FilterBackgroundColorLabel: "Color de fondo del filtro",
            FilterBorderColorLabel: "Color de borde del filtro",
            FilterBorderThicknessLabel: "Grosor de borde del filtro",
            ResetToDefaultLabel: "Restablecer estilo por defecto",
            ResetToDefaultDescription: "Restablecer todas las opciones de estilo a sus valores por defecto"
        },
        TypeFilter:
        {
            Word: "Word",
            Excel: "Excel",
            PowerPoint: "PowerPoint",
            Visio: "Visio",
            OneNote: "OneNote",
            Pdf: "PDF",
            Image: "Imagen",
            Video: "Vídeo",
            Audio: "Audio",
            Archive: "Comprimido",
            Email: "Correo electrónico",
            Design: "Diseño",
            Font: "Fuente",
            Text: "Texto",
            Markdown: "Markdown",
            Code: "Código",
            WebPage: "Página web",
            Site: "Sitio",
            Page: "Página",
            News: "Noticias",
            List: "Lista",
            ListItem: "Elemento de lista",
            Folder: "Carpeta",
            DocumentSet: "Conjunto de documentos"
        }
    }
});