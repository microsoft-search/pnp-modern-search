import '@pnp/modern-search-extensibility';

/**
 * Augments the filter value contract with the properties added in `@pnp/modern-search-extensibility`
 * for the current (not yet published) release. The Web Parts build against the published package, so
 * without this declaration the new optional properties would not type-check until the package is
 * published and consumed. Values produced by the data sources carry the properties at runtime either way.
 */
declare module '@pnp/modern-search-extensibility' {
    interface IDataFilterValue {

        /**
         * A ready to use KQL clause for this value, used instead of `<filterName>:<name>`.
         */
        kql?: string;

        /**
         * A file extension (ex: 'docx') or a Fluent UI icon name (ex: 'Home') to show before the value name.
         */
        icon?: string;
    }
}
