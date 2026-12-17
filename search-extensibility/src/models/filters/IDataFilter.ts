/**
 * Represents a filter value to be send to a data source
 */
export interface IDataFilterValue {

    /**
     * The filter value display name
     */
    name: string;

    /**
     * Inner value to use when the value is selected
     */
    value: string;

    /**
     * The comparison operator to use with this value. If not provided, the 'Equals' operator will be used.
     */
    operator?: FilterComparisonOperator;

    /**
     * A ready to use KQL clause describing this value, used instead of the
     * `<filterName>:<name>` condition when the value is not a single value of a single
     * managed property. Data sources put such a value in the query instead of in the
     * refinement filters (FQL), which lets one displayed value match several properties
     * and use operators FQL does not support.
     */
    kql?: string;

    /**
     * An icon shown before the value name. The value is a file extension (ex: 'docx'), which is
     * rendered with the Fluent UI file type icons, or the name of a Fluent UI icon (ex: 'Home').
     */
    icon?: string;
}

/**
 * Represents a filter value returned by a data source
 */
export interface IDataFilterResultValue extends IDataFilterValue {

    /**
     * The number of results with this value
     */
    count: number;

    /**
     * The count is unavailable and must not be displayed; `count` is a numeric placeholder.
     */
    hideCount?: boolean;
}

/**
 * Represents a filter to be send to the data source
 */
export interface IDataFilter {

    /**
     * The filter internal name
     */
    filterName: string;

    /**
     * Values available in this filter
     */
    values: IDataFilterValue[];

    /**
     * The logical operator to use between values
     */
    operator?: FilterConditionOperator;
}

/**
 * Represents a filter returned from a data source
 */
export interface IDataFilterResult {

    /**
     * The filter display name
     */
    filterName: string;

    /**
     * Values available in this filter
     */
    values: IDataFilterResultValue[];
}

export enum FilterConditionOperator {
    OR = 'or',
    AND = 'and'
}

export enum FilterComparisonOperator {
    Eq,
    Neq,
    Gt,
    Lt,
    Geq,
    Leq,
    Contains
}