The 'event cards' layout displays events as cards. Each card shows the event date, title, time, location and summary, with an **Add to calendar** button and a **Copy link** button.

- **Add to calendar** downloads a calendar file (`.ics`) that users open to add the event to Outlook or another calendar application. See [`<pnp-add-to-calendar>`](../../../extensibility/web_components_list.md#pnp-add-to-calendar).
- **Copy link** copies the link to the event (`Path` [slot](../slots.md)) to the clipboard. See [`<pnp-copy-link>`](../../../extensibility/web_components_list.md#pnp-copy-link).

The title, link and summary come from the `Title`, `Path` and `Summary` [slots](../slots.md). The event dates, location and all-day indicator come from the managed properties set in the layout settings.

| Setting | Description | Default value
| ------- |---------------- | ----------
| **Start date property** | The managed property that contains the event start date. Cards without a start date show no date and no **Add to calendar** button. | `EventDateOWSDATE`
| **End date property** | The managed property that contains the event end date. Optional. | `EndDateOWSDATE`
| **Location property** | The managed property that contains the event location. Optional. | `LocationOWSTEXT`
| **All-day event property** | The managed property that indicates an all-day event. The values `1`, `true` and `yes` (any case) mean an all-day event: only the dates are shown and the calendar file contains an all-day event. Any other value means a timed event. When the property is empty or not set, an event that starts at 00:00 UTC and ends at 23:59 UTC is shown as an all-day event, because this is how SharePoint stores all-day events. Optional. | `fAllDayEventOWSBOOL`
| **Show summary** | Show the summary of the item, from the `Summary` slot. | True.
| **Show Add to calendar button** | Show the **Add to calendar** button on each card that has a start date. | True.
| **Show Copy link button** | Show the **Copy link** button on each card. | True.

The default properties are the managed properties that SharePoint Search usually generates for the columns of a SharePoint events list (**Start Time**, **End Time**, **Location** and **All Day Event**). Check the names in your search schema: they can be different, for example for site columns or lists created from other templates. To hide a piece of information, clear the property name.

> Each property must be in the data source **Selected properties**, otherwise the cards show no value for it. The layout settings show an error when a property is not selected. Add the property to **Selected properties** first, then set it in the layout settings.

The layout displays the results in the order returned by the data source. To show upcoming events only, or the next event first, filter and sort the results in the data source settings, for example with a query template that uses the `{Today}` token and a sortable date property.
