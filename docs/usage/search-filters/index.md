# Search Filters Web Part

The 'Filters' Web Part allows to filter the current results displayed in a 'Search Results' Web Part. This component is higly configurable to meet you requirements and it works for all data sources.

Combo-box inputs and their dropdown lists retain the default white Fluent background regardless of the SharePoint section color, with matching default text colors. The surrounding filter layout continues to use the section theme.

!["PnP Search Filters Web Part"](../../assets/webparts/search-filters/search_filters_wp_picker.png){: .center}

!["PnP Search Filters Web Part"](../../assets/webparts/search-filters/search_filters_wp_default.png){: .center}

## Configuration

### Connection

To use the filters, we must first connect it to one or multiple 'Search Results' Web Parts. In the other hand, you must connect back those Web Parts to the 'Filters' one. It is a **two-ways connection**.

!["Filters connection"](../../assets/webparts/search-filters/wp_connection.png){: .center}

If you connect more than one Web Part, the filter values and counts will be merged for similar filter names:

**Example**

Data sources #1 and #1 expose respectively a _'FileType'_ filter with values and counts `value1:1`, `value2:1` for #1 and `value2:1`, `value4:1` for #2 and both are connected to the filters Web Part. In this case, a single _'FileType'_ filter name will be displayed (because the filter name is the same) with values `value1:1`,`value2:2`,`value3:1`,`value4:1`. If you select a value that is not present in a data source (ex: `value1` for data source #2), you will simply get zero result.

### Filter settings

!["Filter settings"](../../assets/webparts/search-filters/filter_settings.png){: .center}

The filter settings are as follow:

!["Filter settings panel"](../../assets/webparts/search-filters/filter_settings_panel.png){: .center}

| **Setting** | **Description** |
|------------|-----------------|
| **Display Name** | A friendly name for the filter |
| **Filter field** | The internal data source field to use as a filter. Suggestions generally come from connected Results web parts; SharePoint Search refiners can also show schema suggestions when no results are returned. You can also type a field name or alias; existing values are preserved. See [SharePoint refiner field suggestions](#sharepoint-refiner-field-suggestions) for details. Static and custom filters may follow different rules. |
| **# of values** | The maximum number of values to retrieve for a filter, up to 1000 when set explicitly. When left unset, SharePoint Search defaults to 100 and Microsoft Search to 10. Type defaults to 2000, capped at 100 in edit mode. The field shows the applicable default as a hint; it does not save that hint as a configured limit. Enter a number to override the default. |
| **Show warning when limit is reached** | Off by default. When enabled, an info icon appears after the filter title if the connected API returns a number of refiner or aggregation values equal to or greater than the configured **# of values** limit. Hover the icon to see the warning details. |
| **Template** | The template to use to display filter values. The builtin templates are: </br><ul><li>**Check box** <p align="center">!["Check box"](../../assets/webparts/search-filters/checkbox_template.png)</p></li><li>**Date range** <p align="center">!["Date range"](../../assets/webparts/search-filters/daterange_template.png)</p></li><li>**Date interval** <p align="center">!["Date interval"](../../assets/webparts/search-filters/dateinterval_template.png)</p></li><li>**Combo** <p align="center">!["Combo"](../../assets/webparts/search-filters/combo_template.png)</p></br> You can search a value directly in the list by typing keywords in the combo text field.</br></br><li>**People Template** <p align="center">!["People Template"](../../assets/webparts/search-filters/people_template.png) (a refiner for people values)</p></li><li>**People Picker** (searchable picker for tenant users)</li><li>**Hierarchical Refiner** (taxonomy tree for parent/child terms)</li><li>**Type** (content categories like Word, Excel, Image, Site, News. See [Type filter](#type-filter-content-categories))</li></ul>
| **Allowed email domains** | Optional restriction for the **People Picker** template. Select the **Domains (n)** button to open a dialog where you add or remove email domains; leave the list empty to allow all suggestions. |
| **Expand by default** | If applicable for the selected template, display values as expanded.
| **Show count** | If applicable for the selected template, display counts for values.
| **Mutli values** | If applicable for the selected template, allow selection of multiple values.
| **Operator between values** | If multi values is selected, the operator to use between values (OR/AND).
| **Sort values by** | Sort values by name or by count.
| **Sort direction** | Sort values in ascending/descending order.

### SharePoint refiner field suggestions

For built-in filter templates other than Static People and custom filter controls, if at least one Results web part is connected and every connected Results web part uses SharePoint Search, the field dropdown suggests all properties with a displayed Refine flag in the bundled managed-property schema snapshot, even when the connected results are empty. Property names are matched case-insensitively, and no status icons are displayed. The suggestions are no longer limited to fields reported by the connected results. If the snapshot cannot be loaded, no suggestions are shown and details are logged in the browser console.

The snapshot was captured from one tenant's managed-property list and is not a live check of the current tenant, site, aliases, or search results. Flags hidden in that list cannot be verified, so an omitted suggestion is not conclusive proof that it cannot be used. A property flagged as refinable does not guarantee values for a particular query. Check the applicable [search schema](https://learn.microsoft.com/en-us/sharepoint/manage-search-schema) when in doubt. This filtering does not run for Static People, custom filter controls, or when connected sources include Microsoft Search or other data sources; those suggestions continue to come from available result fields. Existing field values are preserved, and manually entered fields and aliases are not blocked or checked.

### Restricting the People Picker by email domain

For a filter using the **People Picker** template, select the **Domains (n)** button in the **Allowed email domains** column. The dialog lists the allowed domains; enter a domain such as `contoso.com` (or several, separated by semicolons or commas) and select **Add**, or use the remove button next to a domain. Select **Save** to apply the changes, including any valid domains still in the input, or **Cancel** to discard them. The button is disabled for other templates. The domains are stored as a semicolon-separated string, so existing configurations continue to work. This option applies to that filter only; it does not affect the separate **People Template** refiner. Leave the list empty to retain the unrestricted picker.

Matching ignores case and requires an exact domain. For example, `contoso.com` permits `person@contoso.com` but not `person@subsidiary.contoso.com`; add the subdomain explicitly if needed. Enter domains without `@`, wildcards, URLs, or IP addresses. The picker excludes suggestions without a usable email-like address, including encoded guest logins. The underlying picker may provide an email-like login when an email address is unavailable, so the domain is not proof of mailbox ownership. Invalid domain settings are reported and disable the picker until corrected; the dialog highlights invalid stored entries and blocks saving until they are removed.

Previously saved selections may contain only a display name instead of an email address. When the domain cannot be verified, the selection is kept and a warning is shown; the selection can be removed with its remove button. Selections with a known disallowed domain are removed. A saved display name can be shared by multiple people, so an ambiguous submitted value may remain until the user clears or reapplies the filter.

The allowlist filters the picker UI, **not access to content or a security boundary**. The People picker applies this restriction after its service has limited the number of returned suggestions, so fewer matches may appear even when other matching users exist.

If you use a custom filters layout based on an older built-in template, add these attributes to its static `pnp-peoplefilter` element:

```html
data-allowed-email-domains="{{filter.allowedEmailDomains}}"
data-domain-selection-removed="{{filter.domainSelectionRemoved}}"
```

### Exact text refiner matching

For SharePoint Search, selected text refiner values retain the original refinement tokens returned by SharePoint, including tokens containing accented characters. These tokens are sent in `RefinementFilters` using FQL syntax rather than converted into plain-text search expressions. This keeps selecting a value such as `Contoso` from also matching a different refiner value such as `Not Contoso`.

Multiple selected values continue to use the configured **Operator between values** (OR/AND). Date ranges, Yes/No filters, and hierarchical taxonomy selections retain their existing handling. Custom filters that supply literal text instead of SharePoint refinement tokens are not automatically converted into exact-match tokens.

### Refiner value limit warning

Use **Show warning when limit is reached** together with **# of values** when a filter can return many refiner or aggregation values.

When the warning is enabled, an info icon is shown next to the filter title if the connected API reports that the configured **# of values** limit was reached. This means the visible filter list may be truncated and not all matching values are currently shown.

The warning reflects the current response. A completed search with no refiner values clears previous limit counts and warnings while retaining the filter controls needed to clear selections. With multiple connected Results web parts, a warning remains when another applicable source currently reports that its limit was reached.

For troubleshooting, PnP Modern Search also writes a browser console message for each refiner or aggregation showing how many values were returned by the API and what limit was configured. When the returned count matches or exceeds the configured limit, the message is emitted as a warning and notes that additional values may have been truncated by the API.

Example console warning:

```text
[PnP Modern Search][SharePoint Search] Refiner 'RefinableString00' returned 500 item(s), matching or exceeding the configured limit of 500. Additional values may have been truncated by the API.
```

This is useful when:

- you keep **# of values** lower than 1000 for performance or readability
- you want to warn users that they should narrow their search before trusting the full filter list
- you need a visible hint that increasing **# of values** may expose more refiner values

### Hierarchical refiner (taxonomy)

Use the **Hierarchical Refiner** template when you want to browse and filter terms as a tree (parent/child hierarchy).

This template is designed for taxonomy-backed fields (typically `RefinableStringXX` values returned by search refiners).

!["Hierarchical Refiner"](../../assets/webparts/search-filters/hierarchical_refiner.png){: .center}

#### Hierarchical settings

When the **Hierarchical Refiner** template is selected, a **Hierarchical Settings** entry appears in the filter row.

| **Setting** | **Description** |
|------------|-----------------|
| **Term Set** | Select the term set used to build the tree. Term sets are grouped by term group, and you can search within available term sets. |
| **Cache Duration** | Number of days to cache retrieved terms (1-5 days, default 3). |
| **Hide nodes not in the current data set** | Removes branches that do not contain any values returned in the current result set. This option is useful when many terms are never or rarely used, making large parts of the tree irrelevant. When a completed search returns zero results, no selectable nodes are displayed (a "No values for this filter" message is shown instead); if a term is already selected, only that term and its ancestor path remain visible so the selection can be cleared. |
| **Expand all nodes by default** | Expands the full taxonomy tree when the filter loads. This is different from the general **Expand by default** option, which only expands the root level. |
| **Show parent term in selection pills** | Displays the immediate parent in the refiner's selection pill and the selected-filter summary above Search Results, for example `B:123` instead of `123`. Off by default. Root terms, tree labels, and filtering are unchanged. |
| **Refresh Cache Now** | Clears the cached terms for the selected term set. The terms are fetched again the next time the hierarchical tree is loaded. |

#### Option behavior with hierarchical template

| **General filter option** | **Behavior with Hierarchical Refiner** |
|---------------------------|----------------------------------------|
| **Expand by default** | Supported. Expands only the root level of the hierarchy. |
| **Show count** | Not shown in the hierarchical tree UI. |
| **Multi values** | The hierarchical tree behaves as single-select in the UI. Only one active selection is kept at a time, even though this general option still exists in the filter configuration. |
| **Operator between values** | Not relevant in practice because hierarchical selection is single-select. |
| **Sort values by / Sort direction** | Disabled for this template. The hierarchy follows term store structure. |

#### Localization and deep links

- Works with localized taxonomy refiner values when **Enable localization** is enabled in the connected SharePoint Search data source.
- The limit warning info icon tooltip is localized using the current UI language for all supported Search Filters languages.
- Deep links generated from hierarchical selections are supported.
- Leaf selections preserve the original encoded SharePoint refinement token. Older deep links containing decoded, label-bearing `L0` values are restored as label-independent exact-term `GP0` tokens.

#### Selection behavior

- Selecting a parent node applies a taxonomy parent token so the selection includes child terms.
- Selecting a leaf node applies that specific term only.
- GUID-backed refiners distinguish terms with identical labels in different branches. Use a managed property mapped to the taxonomy ID crawled property when your term set contains duplicate labels.
- Label-only matches are used only when the label is unique across the full term set, even if other branches are hidden.
- Clearing a parent restored from an older filter link also clears the plain-label value saved with that parent.
- If the search response does not contain a matching leaf refiner bucket, the fallback exact-term token preserves the term GUID's hyphens.
- When a hierarchical value is already selected, the component automatically expands the selected branch so users can see the current context.

### Filter styling

The filter styling section allows you to customize the visual appearance of the filter panel to match your branding and design requirements.

| **Setting** | **Description** | **Default value**
|------------|---------------- | ----------
| **Filter background color** | The background color of the filter panel. | _Transparent_
| **Filter border color** | The border color of the filter panel. | _Theme primary color_
| **Filter border thickness** | The thickness of the filter panel borders (in pixels). | _1px_
| **Reset styling to default** | Reset all styling options to their default values. | N/A

### Web part title styling

The title styling section allows you to customize the visual appearance of the web part title.

| **Setting** | **Description** | **Default value**
|------------|---------------- | ----------
| **Title font** | The font family to use for the web part title. | _Segoe UI_
| **Title font size** | Controls the font size (in pixels) for the web part title. | _16px_
| **Title font color** | The color of the web part title text. | _Theme primary color_
| **Reset title styling to default** | Reset all title styling options to their default values. | N/A

### Clear all filters

The **Show "Clear all" button** toggle is on page 2 of the property pane, below **Web part title styling**. When enabled, a right-aligned **Clear all** action appears beside the Search Filters web part title. It is disabled when no filters are applied or while results are updating. Selecting it clears all applied filters, updates connected results, and removes the filter deep-link query parameter. The feature is disabled by default.

The busy cursor and **Clear all** action follow the loading state of the connected Search Results web parts, even when the returned refiner values do not change. With multiple connected results web parts, the filters remain busy until all have finished loading.

### Operator between filters

!["Operator filters"](../../assets/webparts/search-filters/operator_filters.png){: .center}

You can select the operator to use between filters (OR or AND).

## Filter types: 'Static' filter versus 'Refiner' filter

The Web Part supports two types of filters (_'Static'_ and _'Refiner'_). However, there are some differences that are important to understand between these two if you want to use them properly:

- **Refiner**: a 'Refiner' filter means the filter gets its values from the data source and sends back the selected ones the data source. If the data source has no result, there won't be any refiner values, simple as that.
- **Static filter**: a 'Static' filter means the filter doesn't care about filter values sent by the data source and provides its own arbitrary values regardless of input values. A date range picker (or any picker) are good examples of what an 'Static' filter is. Such a filter do not need necessarily need a Search Results connection.

## Type filter (content categories)

The **Type** template groups the often long list of `FileType`, `contentclass`, `contenttypeid` and `PromotedState` refiner values into a few categories, for example `Word`, `Excel`, `Image`, `Site`, `Page`, `News` and `Folder`. Add a **Refiner** filter and select the **Type** template. You don't pick a managed property: the field column is disabled and the web part fills in the name `type` and the display name `Type` for you. The categories come from several managed properties, which the web part requests by itself.

The web part reads the refinement values of `FileType`, `contentclass`, `contenttypeid`, and `PromotedState`, and merges the values of a category into one entry with a summed result count. It builds and adjusts categories for each connected SharePoint Search response before it adds their counts. Categories without a matching value are not shown. Returned file extensions that do not match a category appear as separate values, such as `XYZ`, rather than in an Other category. Items without a matching refinement value can still lack a Type filter value. All result counts follow the query that is sent, so they reflect the current search term, query template, and other selected filters.

When you select a category, the web part adds a KQL condition to the query template that matches every value of that category. `Word`, for example, sends `(filetype:doc OR filetype:docx OR filetype:docm OR ...)`. You can select several categories. The Type filter's **Operator** setting decides if results must match one category or all selected categories. SharePoint applies the query template and ordinary refinement filters together with AND. If the global operator is OR, the web part reports an error before applying a selection that combines Type and an ordinary refinement filter. An unsupported deep link also shows an error without applying its selections. Set the global operator to AND or clear one of the selections.

When a connected Results or List web part supplies an item-selection filter, SharePoint combines that restriction with Type using AND, even when the global operator is OR.

For custom filter values with KQL, shared links do not contain the query clause. The filter restores it from the current provider's matching value. A new link waits for that value if it is not yet available. Older links can restore a custom clause only when the matching provider value is available.

Counts follow the sent query and can be approximate. Categories can overlap. The **# of values** setting limits the returned buckets per backing property and connected source, not the number of Type categories; a low limit can omit categories or reduce counts. Each Type row uses its own limit even when another filter requests more buckets. `PromotedState` uses fixed numeric intervals instead of this limit. If a backing refiner reaches its limit, **Show warning when limit is reached** shows a warning for the Type filter. Sort Type values by name or count, in ascending or descending order, using the filter settings. When sorted by count, values without a reliable count appear last. After a selection, the Type filter requests only the refinement properties needed by the selected categories; other configured filters still request their own properties. Clear the selection to request all Type properties again. With multi-select, categories based on other properties may not be available until the selection is cleared. When counts are enabled, Type values show compact, locale-formatted counts. The full count is available in the value tooltip.

For custom filter layouts, a Type value with `hideCount: true` has no reliable count. Its numeric `count` is a placeholder, not a result count. Do not display it.

For a selected Type, a short SharePoint Search results page caps its estimated count at the number of results through that page. For example, five results on page three with a page size of ten cap the count at 25. This correction uses each connected Results web part's response separately. Full pages, unselected categories, and categories without a reliable count are unchanged.

The categories are: `Word`, `Excel`, `PowerPoint`, `Visio`, `OneNote`, `Pdf`, `Image`, `Video`, `Audio`, `Archive`, `Email`, `Design`, `Font`, `Text`, `Markdown`, `Code`, `Web page`, `Loop`, `SharePoint link`, `Site`, `Page`, `News`, `List`, `List item`, `Folder`, and `Document set`. `OneNote` includes `.onepart` files. `Loop` includes `.loop`, `.fluid`, and `.note` files. `Text` includes CSV and WebVTT files. `Code` includes batch and C++ source files.

!!! important
    **Type filtering works with the SharePoint Search data source.** The Type template is offered when a connected Results web part uses SharePoint Search. Microsoft Search ignores Type selections and does not contribute Type counts, including when both sources are connected.

    Do not configure an ordinary `PromotedState` refiner together with Type when Type requests that property. The two refiners use different numeric bucket definitions, so the web part reports an error. Remove the ordinary refiner or clear the Type selection that needs `PromotedState`.

`Page` excludes news, news drafts (`PromotedState:2` and `PromotedState:1`), lists, and document libraries. Its count subtracts the returned news and news draft counts from the `.aspx` count, but can still include excluded lists and libraries. It can therefore appear even when its query returns no results. `List` matches `STS_List_GenericList`, and `List item` matches `STS_ListItem_GenericList`. These categories exclude document libraries, their items, and other specialized list types. `Folder` matches content type ids that start with `0x0120`, excluding document set and OneNote notebook prefixes and `HtmlFileType:"OneNote.Notebook"`. Its refiner count can still include notebooks because `HtmlFileType` is not refinable. `Document set` matches the document set content type prefix and excludes documents with `IsDocument:0`. Its count is not shown because the refinement values can include documents. Type uses KQL so conditions can include queryable properties such as `HtmlFileType` that are not refinable. The categories appear only when SharePoint returns matching refinement values. `News` includes both news drafts and published news. It uses `PromotedState`, which is not a refinable property in every tenant schema. With a connected Type filter, SharePoint Search also requests `PromotedState` for result icons. Built-in result layouts use it to show the SharePoint News icon; custom templates must pass the property to `pnp-iconfile` as `data-promoted-state`.

## Use indexed property bag properties with taxonomy values

> **This behavior only works with the SharePoint Search Data source and the _Enabled localization_ flag activated.**

Using an indexed property bag value could be useful to store information about a SharePoint site or other element that can't be tagged with a taxonomy value directly. The PnP Modern Search solution supports property bag properties values that use the following taxonomy value format to be able to filter on them (ex: a taxonomy multi values separated by a semicolon (;)):

`L0|#a2cf1afb-44b6-4cf4-bf37-642bb2e9bff3|Category 1;L0|#02e3406c0-1048-4bce-90eb-e7a51dfa7f31|Category3;L0|#07e094327-23d7-48af-9699-781eb26dc40f|Category2`

These taxonomy values can then be used in the Filters Web Part using a `RefinableStringXX` search managed property to filter specific sites or elements. As an example, you can refer to the ["Create an end-to-end Office 365 groups provisioning solution"](https://github.com/pnp/tutorial-workspace-provisioning) tutorial GitHub project to leverage this format.

## Filter deep linking

The Search Filter Web Part supports deep linking, meaning you can preselect filters from the URL at page load. When filter values are selected, a query string parameter named `f_<instanceId>` is appended to the current URL containing the current filter values data. This instance-specific parameter name avoids conflicts when multiple Search Filters web parts are present on the same page.

> If you have connected the search result web part to a search box, ensure the search term is set to be dynamic and part of the URL in the search box web part. If not, copying the URL will not contain the search terms."

If you need to build those links yourself in a custom results template, you can use the built-in `stringToHex` helper documented in the [templating helpers documentation](../../extensibility/templating.md#stringtohex).

!["Filters deep linking"](../../assets/webparts/search-filters/filter_deep_linking.png){: .center}

!!! important
    **We recommend to use the URL generated from filter values selection instead of crafting the URL manually.**

## Audience Targeting

You can control the visibility of the filter web part based on user group membership. See [Audience Targeting](../search-results/common/audience-targeting.md) for details.
