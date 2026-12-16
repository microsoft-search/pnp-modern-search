define([], function () {
    return {
        General: {
            PlaceHolder: {
                EditLabel: "Muokkaa",
                IconText: "PnP Haun suodattimet",
                Description: "Näyttää suodattimet yhdistetylle hakutulosten webosalle",
                ConfigureBtnLabel: "Konfiguroi"
            },
            NoAvailableFilterMessage: "Ei suodattimia näytettäväksi.",
            WebPartDefaultTitle: "Haun suodattimet webosa",
            StaticPeoplePicker: {
                RemoveSelectedUserTitle: "Poista {0}",
                SearchUsersPlaceholder: "Hae käyttäjiä",
                LoadingTenantUsersLabel: "Ladataan vuokraajan käyttäjiä...",
                NoUsersFoundMessage: "Käyttäjiä ei löytynyt.",
                UnverifiedDomainsWarning: "Joidenkin valittujen henkilöiden toimialuetta ei voitu tarkistaa sallittujen toimialueiden perusteella, joten valinnat säilytettiin.",
                DisallowedDomainsWarning: "Valittu henkilö poistettiin, koska hänen sähköpostinsa toimialue ei ole sallittu."
            }
        },
        PropertyPane: {
            ConnectionsPage: {
                UseDataResultsWebPartLabel: "Yhdistä hakutulosten webosaan",
                UseDataResultsFromComponentsLabel: "Käytä tuloksia näistä hakutulosten webosista",
                UseDataResultsFromComponentsDescription: "Jos yhdistät useamman kuin yhden hakutulosten webosan, suodatinarvot ja tulosmäärät yhdistetään samannimisille suodattimille.",
                LinkToVerticalLabel: "Näytä suodattimet vain, kun nämä vertikaalit ovat valittuna",
                LinkToVerticalLabelHoverMessage: "Suodattimet näytetään vain, jos valittu vertikaali on sama kuin tälle webosalle konfiguroitu. Muussa tapauksessa suodatinwebosa on tyhjä (ei vie tilaa eikä näytä kehystä) sivun lukutilassa.",
                BidirectionalConnectionWarning: "Yhtä tai useampaa yhdistettyä hakutulokset-webosaa ei ole määritetty yhdistämään takaisin tähän suodatin-webosaan. Molemmat webosat on yhdistettävä toisiinsa, jotta suodattimet toimivat oikein."
            },
            FiltersSettingsPage: {
                SettingsGroupName: "Suodattimien asetukset",
                FilterOperator: "Suodattimien välinen operaattori"
            },
            DataFilterCollection: {
                SelectFilterComboBoxLabel: "Valitse kenttä",
                RefinerCheckVerified: "Suodatettavissa rakenteen tilannekuvan mukaan",
                RefinerCheckUnknown: "Ei vahvistettu rakenteen tilannekuvassa",
                RefinerCheckFailed: "Rakenteen tilannekuvan tarkistus epäonnistui",
                RefinerCheckNotRefinable: "Ei suodatettavissa rakenteen tilannekuvan mukaan",
                FilterNameLabel: "Suodatinkenttä",
                FilterMaxBuckets: "# arvojen määrä",
                FilterMaxBucketsWarning: "Arvojen enimmäismäärä on 1000",
                FilterLimitReachedWarningToggle: "Näytä varoitus, kun raja saavutetaan",
                FilterLimitReachedWarningMessage: "Tulosten enimmäismäärä on saavutettu — kaikkia vastaavia kohteita ei näytetä. Rajaa luetteloa tarkentamalla hakua.",
                EditModeRefinerLimitReachedWarningMessage: "Muokkaustilassa tarkentimet on rajoitettu enintään 100 kohteeseen.",
                PeopleTemplateQUserMappingWarning: "Henkilömallin varoitus: arvot eivät näytä käyttäjäidentiteeteiltä. Tätä ominaisuutta ei todennäköisesti ole yhdistetty Q_USER-indeksoituun ominaisuuteen.",
                FilterDisplayName: "Näyttönimi",
                FilterTemplate: "Templaatti",
                AllowedEmailDomains: "Sallitut sähköpostitoimialueet",
                AllowedEmailDomainsPlaceholder: "contoso.com; fabrikam.com",
                AllowedEmailDomainsInvalid: "Anna kelvolliset sähköpostitoimialueet puolipisteellä tai pilkulla erotettuina.",
                AllowedEmailDomainsButton: "Toimialueet ({0})",
                AllowedEmailDomainsDialogDescription: "Vain henkilöt, joiden sähköpostiosoite kuuluu johonkin näistä toimialueista, voidaan valita. Jätä luettelo tyhjäksi salliaksesi kaikki.",
                AllowedEmailDomainsNewDomain: "Lisättävä toimialue",
                AllowedEmailDomainsAdd: "Lisää",
                AllowedEmailDomainsRemove: "Poista {0}",
                AllowedEmailDomainsEmpty: "Toimialueita ei ole määritetty. Kaikki voidaan valita.",
                AllowedEmailDomainsInvalidEntry: "Anna kelvollinen toimialue, esimerkiksi contoso.com.",
                FilterExpandByDefault: "Näytä oletuksena laajennettuna",
                ExpandAllNodesByDefault: "Laajenna kaikki solmut oletusarvoisesti",
                ShowParentInSelectionPill: "Näytä ylempi termi valintatunnisteissa",
                HideNodesNotInDataSet: "Piilota solmut, jotka eivät ole nykyisessä tietojoukossa",
                FilterType: "Suodatintyyppi",
                FilterTypeRefiner: "Tämä suodatintemplaatti mukautuu sisältölähteen palauttaman tulosjoukon saatavilla olevien arvojen perusteella, ja rajaa hakutulosta suodattimesta valittujen arvojen perusteella.",
                FilterTypeStaticFilter: "Tämä suodatintemplaatti on staattinen ja ainoastaan lähettää valitut suodatinarvot yhdistettyyn sisältölähteeseen. Palautunut hakutulos ei vaikuta suodattimen arvoihin.",
                CustomizeFiltersBtnLabel: "Muokkaa",
                CustomizeFiltersHeader: "Muokkaa suodattimia",
                CustomizeFiltersDescription: "Ehdotetut kentät tulevat yhdistetyistä tuloksista. SharePoint-testi voi vahvistaa tarkennusarvoja palauttavat kentät, mutta se ei tarkista hakurakennetta. Voit myös kirjoittaa kentän itse. Staattiset ja mukautetut suodattimet voivat käyttää eri sääntöjä. Lisätietoja: https://microsoft-search.github.io/pnp-modern-search/usage/search-filters/#filter-settings",
                CustomizeFiltersFieldLabel: "Mukauta suodattimia",
                ShowCount: "Näytä tulosten määrä",
                Operator: "Suodatinarvojen välinen operaattori",
                ANDOperator: "JA",
                OROperator: "TAI",
                IsMulti: "Monivalinta",
                Templates: {
                    CheckBoxTemplate: "Valintaruudut",
                    DateRangeTemplate: "Päivämäärärajaus",
                    ComboBoxTemplate: "Yhdistelmävalinta",
                    DateIntervalTemplate: "Ajankohtarajaus (esim. viime kuussa)",
                    PeopleTemplate: "Henkilö malli",
                    StaticPeopleTemplate: "Henkilövalitsin",
                    TaxonomyPickerTemplate: "Taksonomiavalinta",
                    HierarchicalFilterTemplate: "Hierarkkinen suodatin",
                    TypeTemplate: "Tyyppi",
                },
                SortBy: "Lajitteluperuste",
                SortDirection: "Lajittelun suunta",
                SortByName: "Nimi",
                SortByCount: "Tulosmäärä",
                SortAscending: "Nouseva",
                SortDescending: "Laskeva"
            },
            LayoutPage: {
                ClearAllFiltersGroupName: "Tyhjennä kaikki suodattimet",
                ShowClearAllFiltersToggleLabel: "Näytä \"Tyhjennä kaikki\" -painike",
                ClearAllActionText: "Tyhjennä kaikki",
                AvailableLayoutsGroupName: "Tarjolla olevat muotoilut",
                LayoutTemplateOptionsGroupName: "Muotoiluvaihtoehdot",
                TemplateUrlFieldLabel: "Käytä ulkoisen templaatin URL-osoitetta",
                TemplateUrlPlaceholder: "https://myfile.html",
                ErrorTemplateExtension: "Templaatin pitää olla oikein muotoiltu .txt, .htm tai .html tiedosto",
                ErrorTemplateResolve: "Templaatin tunnistaminen ei onnistunut. Virhetiedot: '{0}'",
                FiltersTemplateFieldLabel: "Muokkaa suodatintemplaattia",
                FiltersTemplatePanelHeader: "Muokkaa suodatintemplaattia"
            },
            InformationPage: {
                Extensibility: {
                    PanelHeader: "Konsiguroi laajennuskirjastot ladattavaksi käynnistyksessä.",
                    PanelDescription: "Lisää/poista mukautetun laajennuskirjastosi ID:t tässä. Voit määrittää näyttönimen ja päättää, ladataanko kirjasto käynnistyksessä. Vain mukautetut suodatintemplaatit, suodatinkontrollit, komponentit ja Handlebar helperit ladataan tässä."
                }
            }
        },
        Styling: {
            StylingOptionsGroupName: "Tyyliasetukset",
            FilterBackgroundColorLabel: "Suodattimen taustav\u00e4ri",
            FilterBorderColorLabel: "Suodattimen reunav\u00e4ri",
            FilterBorderThicknessLabel: "Suodattimen reunan paksuus",
            ResetToDefaultLabel: "Palauta oletustyyli",
            ResetToDefaultDescription: "Palauta kaikki tyyliasetukset oletusarvoihinsa"
        },
        TypeFilter:
        {
            Word: "Word",
            Excel: "Excel",
            PowerPoint: "PowerPoint",
            Visio: "Visio",
            OneNote: "OneNote",
            Pdf: "PDF",
            Image: "Kuva",
            Video: "Video",
            Audio: "Ääni",
            Archive: "Arkisto",
            Email: "Sähköposti",
            Design: "Muotoilu",
            Font: "Fontti",
            Text: "Teksti",
            Markdown: "Markdown",
            Code: "Koodi",
            WebPage: "Web-sivu",
            Site: "Sivusto",
            Page: "Sivu",
            News: "Uutiset",
            List: "Luettelo",
            ListItem: "Luettelon kohde",
            Folder: "Kansio",
            DocumentSet: "Dokumenttijoukko"
        }
    }
});