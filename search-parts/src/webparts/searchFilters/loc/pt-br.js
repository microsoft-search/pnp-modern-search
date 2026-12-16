define([], function () {
    return {
        General: {
            PlaceHolder: {
                EditLabel: "Editar",
                IconText: "Filtros de busca <i>by</i> @PnP",
                Description: "Exibe filtros de uma Web Part de resultados de busca conectada",
                ConfigureBtnLabel: "Configurar"
            },
            NoAvailableFilterMessage: "Nenhum filtro disponível para exibir.",
            WebPartDefaultTitle: "Web Part de Filtro de Busca",
            StaticPeoplePicker: {
                RemoveSelectedUserTitle: "Remover {0}",
                SearchUsersPlaceholder: "Pesquisar usuários",
                LoadingTenantUsersLabel: "Carregando usuários do locatário...",
                NoUsersFoundMessage: "Nenhum usuário encontrado.",
                UnverifiedDomainsWarning: "Não foi possível verificar algumas pessoas selecionadas em relação aos domínios permitidos; elas foram mantidas.",
                DisallowedDomainsWarning: "Uma pessoa selecionada foi removida porque o domínio de e-mail dela não é permitido."
            }
        },
        PropertyPane: {
            ConnectionsPage: {
                UseDataResultsWebPartLabel: "Conectar a uma Web Part de resultados de busca",
                UseDataResultsFromComponentsLabel: "Usar dados destas Web Parts",
                UseDataResultsFromComponentsDescription: "Se você conectar mais de uma Web Part, os valores e contadores do filtro vão ser mesclados em nomes de filtro similares.",
                LinkToVerticalLabel: "Exibir filtros somente quando as seguintes verticais forem selecionadas",
                LinkToVerticalLabelHoverMessage: "Os filtros serão exibidos somente se a vertical selecionada combinar com uma das configuradas para esta Web Part. Caso contrário, a Web Part ficará em branco (sem margens nem preenchimento) no mode de exibição.",
                BidirectionalConnectionWarning: "Uma ou mais Web Parts de resultados de pesquisa conectadas não foram configuradas para se conectar de volta a esta Web Part de filtros. Ambas as Web Parts devem estar conectadas entre si para que os filtros funcionem corretamente."
            },
            FiltersSettingsPage: {
                SettingsGroupName: "Configurações dos filtros",
                FilterOperator: "Operador para usar entre os filtros"
            },
            DataFilterCollection: {
                SelectFilterComboBoxLabel: "Selecionar campo",
                RefinerCheckVerified: "Filtrável no instantâneo do esquema",
                RefinerCheckUnknown: "Não verificado no instantâneo do esquema",
                RefinerCheckFailed: "Falha ao verificar o instantâneo do esquema",
                RefinerCheckNotRefinable: "Não filtrável no instantâneo do esquema",
                FilterNameLabel: "Campo de filtro",
                FilterMaxBuckets: "# de valores",
                FilterMaxBucketsWarning: "O número máximo de valores é 1000",
                FilterLimitReachedWarningToggle: "Mostrar aviso quando o limite for atingido",
                FilterLimitReachedWarningMessage: "Limite de resultados atingido — nem todos os itens correspondentes são exibidos. Refine sua pesquisa para restringir a lista.",
                EditModeRefinerLimitReachedWarningMessage: "No modo de edição, os filtros são limitados a no máximo 100 itens.",
                PeopleTemplateQUserMappingWarning: "Aviso do modelo de pessoas: os valores não parecem identidades de usuário. Esta propriedade provavelmente não está mapeada para uma propriedade rastreada Q_USER.",
                FilterDisplayName: "Nome de exibição",
                FilterTemplate: "Modelo",
                AllowedEmailDomains: "Domínios de e-mail permitidos",
                AllowedEmailDomainsPlaceholder: "contoso.com; fabrikam.com",
                AllowedEmailDomainsInvalid: "Insira domínios de e-mail válidos separados por ponto e vírgula ou vírgula.",
                AllowedEmailDomainsButton: "Domínios ({0})",
                AllowedEmailDomainsDialogDescription: "Somente pessoas cujo endereço de e-mail pertença a um destes domínios podem ser selecionadas. Deixe a lista vazia para permitir todos.",
                AllowedEmailDomainsNewDomain: "Domínio a adicionar",
                AllowedEmailDomainsAdd: "Adicionar",
                AllowedEmailDomainsRemove: "Remover {0}",
                AllowedEmailDomainsEmpty: "Nenhum domínio configurado. Qualquer pessoa pode ser selecionada.",
                AllowedEmailDomainsInvalidEntry: "Insira um domínio válido, por exemplo contoso.com.",
                FilterExpandByDefault: "Expandido por padrão",
                ExpandAllNodesByDefault: "Expandir todos os nós por padrão",
                ShowParentInSelectionPill: "Mostrar o termo pai nos rótulos de seleção",
                HideNodesNotInDataSet: "Ocultar nós que não estão no conjunto de dados atual",
                FilterType: "Tipo de filtro",
                FilterTypeRefiner: "Este modelo de filtro age como um refinador e recebe/envia valores disponíveis/selecionados de/para a fonte de dados conectada.",
                FilterTypeStaticFilter: "Este modelo de filtro age como um filtro estático e apensa envia valores selecionados arbitrários para a fonte de dados selecionada. Valores de filtro de entrada não são levados em consideração.",
                CustomizeFiltersBtnLabel: "Editar",
                CustomizeFiltersHeader: "Editar filtros",
                CustomizeFiltersDescription: "Os campos sugeridos vêm dos resultados conectados. Um teste do SharePoint pode confirmar campos que retornam valores de refinamento, mas não valida o esquema de pesquisa. Você também pode inserir um campo manualmente. Filtros estáticos e personalizados podem usar regras diferentes. Saiba mais: https://microsoft-search.github.io/pnp-modern-search/usage/search-filters/#filter-settings",
                CustomizeFiltersFieldLabel: "Customizar filtros",
                ShowCount: "Exibir contagem",
                Operator: "Operador entre os valores",
                ANDOperator: "E",
                OROperator: "OU",
                IsMulti: "Vários valores",
                Templates: {
                    CheckBoxTemplate: "Caixa de seleção",
                    DateRangeTemplate: "Período",
                    ComboBoxTemplate: "Lista de seleção",
                    DateIntervalTemplate: "Intervalo de datas",
                    PeopleTemplate: "Modelo de pessoa",
                    StaticPeopleTemplate: "Seletor de pessoas",
                    TaxonomyPickerTemplate: "Seletor de taxonomia",
                    HierarchicalFilterTemplate: "Filtro hierárquico",
                    TypeTemplate: "Tipo",
                },
                SortBy: "Ordenar valores por",
                SortDirection: "Direção da ordenação",
                SortByName: "Por nome",
                SortByCount: "Por contagem",
                SortAscending: "Ascendente",
                SortDescending: "Descendente"
            },
            LayoutPage: {
                ClearAllFiltersGroupName: "Limpar todos os filtros",
                ShowClearAllFiltersToggleLabel: "Mostrar botão \"Limpar tudo\"",
                ClearAllActionText: "Limpar tudo",
                AvailableLayoutsGroupName: "Layout disponíveis",
                LayoutTemplateOptionsGroupName: "Opções de layout",
                TemplateUrlFieldLabel: "Usar um URL de modelo externo",
                TemplateUrlPlaceholder: "https://meu-site/meu-arquivo.html",
                ErrorTemplateExtension: "O modelo precisa ser um arquivo .txt, .htm ou .html válido",
                ErrorTemplateResolve: "Não foi possível resolver o modelo especificado. Detalhes do erro: '{0}'",
                FiltersTemplateFieldLabel: "Modelo de edição de filtros",
                FiltersTemplatePanelHeader: "Modelo de edição de filtros"
            },
            InformationPage: {
                Extensibility: {
                    PanelHeader: "Configurar bibliotecas de extensibilidade para carregar no início.",
                    PanelDescription: "Adicione/Remove os IDs de suas bibliotecas de extensibilidade aqui. Você pode especificar um nome de exibição e decidir se a biblioteca deve ser carregada ou não no início. Apenas layouts de filtros, controles de filtro, componentes web e funções para marcadores entre chaves customizados serão carregados aqui."
                }
            }
        },
        Styling: {
            StylingOptionsGroupName: "Opções de estilo",
            FilterBackgroundColorLabel: "Cor de fundo do filtro",
            FilterBorderColorLabel: "Cor da borda do filtro",
            FilterBorderThicknessLabel: "Espessura da borda do filtro",
            ResetToDefaultLabel: "Restaurar estilo padrão",
            ResetToDefaultDescription: "Restaurar todas as opções de estilo para seus valores padrão"
        },
        TypeFilter:
        {
            Word: "Word",
            Excel: "Excel",
            PowerPoint: "PowerPoint",
            Visio: "Visio",
            OneNote: "OneNote",
            Pdf: "PDF",
            Image: "Imagem",
            Video: "Vídeo",
            Audio: "Áudio",
            Archive: "Compactado",
            Email: "Email",
            Design: "Design",
            Font: "Fonte",
            Text: "Texto",
            Markdown: "Markdown",
            Code: "Código",
            WebPage: "Página da Web",
            Site: "Site",
            Page: "Página",
            News: "Notícias",
            List: "Lista",
            ListItem: "Item de lista",
            Folder: "Pasta",
            DocumentSet: "Conjunto de documentos"
        }
    }
});