"use client";
import * as React from "react";
import * as ReactDOM from "react-dom";
import {
  Fabric,
  ShimmeredDetailsList,
  IShimmeredDetailsListProps,
  Checkbox,
  ScrollToMode,
  Sticky,
  StickyPositionType,
  ScrollablePane,
  ScrollbarVisibility,
  ITooltipHostProps,
  TooltipHost,
  ITooltipStyles,
  Shimmer,
  ShimmerElementsGroup,
  ShimmerElementType,
  IShimmerElement,
  mergeStyleSets,
  ITheme,
  Selection,
  IconButton,
  getTheme,
} from "@fluentui/react";
import * as Handlebars from "handlebars";
import { IReadonlyTheme } from "@microsoft/sp-component-base";
import {
  BaseWebComponent,
  BuiltinTemplateSlots,
  ExtensibilityConstants,
  ISortInfo,
  SortFieldDirection,
} from "@pnp/modern-search-extensibility";
import {
  groupBy,
  sortBy,
  findIndex,
  isEmpty,
} from "@microsoft/sp-lodash-subset";
import { FileIcon } from "../components/FileIconComponent";
import {
  DetailsListLayoutMode,
  SelectionMode,
  IColumn,
  IGroup,
  IDetailsRowProps,
  DetailsRow,
  IDetailsHeaderProps,
  CheckboxVisibility,
  IDetailsRowCheckProps,
  DetailsRowCheck,
  IDetailsCheckboxProps,
  ConstrainMode,
  IDetailsList,
  IDetailsColumnProps,
} from "@fluentui/react/lib/DetailsList";
import { ISearchResultsTemplateContext } from "../models/common/ITemplateContext";
import { ObjectHelper } from "../helpers/ObjectHelper";
import { ITemplateService } from "../services/templateService/ITemplateService";
import { TemplateService } from "../services/templateService/TemplateService";
import { ServiceScope, ServiceKey } from "@microsoft/sp-core-library";
import { ISortFieldConfiguration } from "../models/search/ISortFieldConfiguration";
import detailsListStyles from './DetailsListComponent.module.scss';


const DEFAULT_SHIMMER_HEIGHT = 7;
const SHIMMER_LINE_VS_CELL_WIDTH_RATIO = 0.95;

const DEFAULT_CELL_STYLE_PROPS = {
  cellLeftPadding: 12,
  cellRightPadding: 8,
  cellExtraRightPadding: 24,
};

const DEFAULT_ROW_HEIGHTS = {
  rowHeight: 42,
  compactRowHeight: 32,
};

const classNames = mergeStyleSets({
  fileIconHeaderIcon: {
    padding: 0,
    fontSize: "16px",
  },
  fileIconCell: {
    textAlign: "center",
    selectors: {
      "&:before": {
        content: ".",
        display: "inline-block",
        verticalAlign: "middle",
        height: "100%",
        width: "0px",
        visibility: "hidden",
      },
    },
  },
  fileIconImg: {
    verticalAlign: "middle",
    maxHeight: "16px",
    maxWidth: "16px",
  },
  header: {
    margin: 0,
  },
  row: {
    flex: "0 0 auto",
  },
  selectionZone: {
    height: "100%",
    overflow: "hidden",
  },
});

export interface IDetailsListColumnConfiguration {
  /**
   * The name of the column
   */
  name: string;

  /**
   * The value of the column
   */
  value: string;

  /**
   * Alternate column for sorting
   */
  valueSorting: string;

  /**
   * Indicates if the value is an Handlebars expression
   */
  useHandlebarsExpr: boolean;

  /**
   * Column maximum width in px
   */
  maxWidth: string;

  /**
   * Column minimum width in px
   */
  minWidth: string;

  /**
   * Enable sorting on the column
   */
  enableSorting: boolean;

  /**
   * Enable column dynamic resize
   */
  isResizable: boolean;

  /**
   * Enable multiline column
   */
  isMultiline: boolean;

  /**
   * Optional description shown as a tooltip on an info icon in the column header.
   * Leave empty to show no icon.
   */
  columnDescription?: string;

  /**
   * Callback handler when a sort field and direction are selected
   */
  onSort: (
    sortFieldName: string,
    sortFieldDirection: SortFieldDirection
  ) => void;
}

export interface IDetailsListComponentProps {
  /**
   * Current items
   */
  items?: { [key: string]: any }[];

  /**
   * The columns configuration
   */
  columnsConfiguration?: IDetailsListColumnConfiguration[];

  /**
   * Show the file icon or not in the first column
   */
  showFileIcon?: boolean;

  /**
   * The field to use for the file extension ison display
   */
  fileExtensionField?: string;

  /**
   * The field to use to know if the item is a container
   */
  isContainerField?: string;

  contentClassField?: string;

  /**
   * Enble the filtering on the columns
   */
  enableFiltering?: boolean;

  /**
   * If true, the details list shimers are displayed
   */
  showShimmers?: boolean;

  /**
   * If the details lsit should be compact
   */
  isCompact?: boolean;

  /**
   * The current theme settings
   */
  themeVariant?: IReadonlyTheme;

  /**
   * The field to group by
   */
  groupBy?: string;

  /**
   * Additional fields to group items in the list
   */
  additionalGroupBy?: IDetailsListColumnConfiguration[];

  /**
   * The title of group created for all items that could not be grouped
   * (e.g. the grouping value is either null, undefined or empty string)
   */
  groupByOthersGroupTitle?: string;

  /**
   * Show groups as collapsed by default if true. Expanded otherwise
   */
  groupsCollapsed?: boolean;

  /**
   * The Handlebars context to inject in columns content (ex: @root)
   */
  context?: ISearchResultsTemplateContext;

  /**
   * The isolated Handlebars namespace
   */
  handlebars: typeof Handlebars;

  /**
   * The current selection keys. Needed to set the selected state of the component.
   */
  selectedKeys?: string[];

  /**
   * Flag indicating if items can be selected in the results
   */
  allowItemSelection?: boolean;

  /**
   * Allow multiple values to be select=ed
   */
  allowMulti?: boolean;

  /**
   * The sortable fields
   */
  fields?: ISortFieldConfiguration[];

  /**
   * The default selected field
   */
  defaultSelectedField?: string;

  /**
   * The default sort direction
   */
  defaultDirection?: SortFieldDirection;

  /**
   * Callback handler when a sort field and direction are selected
   */
  onSort: (
    sortFieldName: string,
    sortFieldDirection: SortFieldDirection
  ) => void;

  /**
   * The template service instance
   */
  templateService: ITemplateService;

  /**
   * If the header should be sticky
   */
  enableStickyHeader?: boolean;

  /**
   * The height of the list view when sticky header is enabled
   */
  stickyHeaderListViewHeight?: number;

  /**
   * enable in order to have every other row with a different background color
   */
  useAlternatingBackgroundColor?: boolean;
}

export interface IDetailsListComponentState {
  columns: IColumn[];
  items: any[];
  groups: IGroup[];
}

export class DetailsListComponent extends React.Component<
  IDetailsListComponentProps,
  IDetailsListComponentState
> {
  private scrollPositionKey = "scrollPosition";
  private _allItems: any[];
  private _templateContext: ISearchResultsTemplateContext;
  private _selection: Selection;
  private _selectionMode: SelectionMode = SelectionMode.none;
  private _detailsListRef: React.RefObject<IDetailsList>;

  constructor(props: IDetailsListComponentProps) {
    super(props);

    this._detailsListRef = React.createRef<IDetailsList>();

    // Build the intitial groups
    if (this.props.groupBy) {
      // Because groups are determined by a start index and a count, we need to sort items to regroup them in the collection before processing.
      const additionalGroupBy = this.props.additionalGroupBy
        ? this.props.additionalGroupBy.map((field) => field.value)
        : [];
      const preprocessedItems =
        this.props.items &&
        this.props.items.map((i) =>
          !i[this.props.groupBy]
            ? { ...i, [this.props.groupBy]: this.props.groupByOthersGroupTitle }
            : i
        );
      if (preprocessedItems) {
        this._allItems = sortBy(preprocessedItems, [
          this.props.groupBy,
          ...additionalGroupBy,
        ]);
      }
    } else {
      this._allItems = this.props.items ? this.props.items : [];
    }

    if (!isEmpty(this.props.context)) {
      this._selection = new Selection({
        getKey: (item, index) => {
          // Use of the same key format as the main selection mechanism
          // The selection is not managed directly in the details list as it is rendered every time due to Handlebars
          return (item.key = `${this.props.context.paging.currentPageNumber}${index}`);
        },
      });

      if (this.props.allowItemSelection) {
        this._selectionMode = this.props.allowMulti
          ? SelectionMode.multiple
          : SelectionMode.single;
        this._selection.setItems(this._allItems, false);
      }

      this._templateContext = this.props.context;
    }

    const columns: IColumn[] = [];

    // Show file icon option
    if (this.props.showFileIcon) {
      columns.push({
        key: "fileType",
        name: "File Type",
        className: classNames.fileIconCell,
        iconClassName: classNames.fileIconHeaderIcon,
        iconName: "Page",
        isIconOnly: true,
        minWidth: 16,
        maxWidth: 16,
        onRender: (item: any) => {
          const contentclass = (
            ObjectHelper.byPath(item, this.props.contentClassField || BuiltinTemplateSlots.ContentClass) + ""
          ).toLowerCase();
          const fallbackSiteLogo =
            !isEmpty(contentclass) &&
            (contentclass == "sts_site" || contentclass == "sts_web")
              ? ObjectHelper.byPath(item, "SiteLogo")
              : "";

          // A default icon will be displayed if the feld is not a valid extension (a full path with file name works as well)
          return (
            <FileIcon
              extension={ObjectHelper.byPath(
                item,
                this.props.fileExtensionField
              )}
              isContainer={ObjectHelper.byPath(
                item,
                this.props.isContainerField
              )}
              promotedState={ObjectHelper.byPath(item, "PromotedState")}
              contentClass={contentclass}
              imageUrl={fallbackSiteLogo}
            />
          );
        },
      });
    }

    // Build columns dynamically
    if (this.props.columnsConfiguration) {
      this.props.columnsConfiguration.forEach(
        (column: IDetailsListColumnConfiguration) => {
          const allowSorting = column.enableSorting && !!column.valueSorting;

          columns.push({
            key: column.name,
            name: column.name,
            fieldName: column.name,
            minWidth: parseInt(column.minWidth),
            maxWidth: parseInt(column.maxWidth),
            isRowHeader: false,
            isResizable: column.isResizable === true,
            isMultiline: column.isMultiline === true,
            // show sort arrow only if the column is sortable and sorting has been applied by a previous click ('user sort' happened)
            isSorted:
              allowSorting &&
              column.valueSorting === this.props.defaultSelectedField,
            isSortedDescending:
              this.props.defaultDirection === SortFieldDirection.Descending,
            sortAscendingAriaLabel: "Sorted A to Z",
            sortDescendingAriaLabel: "Sorted Z to A",
            onColumnClick: allowSorting ? this._onColumnClick : null,
            data: {
              // Set arbitrary data for the current column
              useHandlebarsExpr: column.useHandlebarsExpr,

              // Set the column value for sorting (i.e field to use)
              value: column.valueSorting,
            },
            isPadded: true,
            onRenderHeader: (headerProps?: IDetailsColumnProps) => {
              return this._onRenderColumnHeaderWithInfo(column, headerProps);
            },
            onRender: (item: any) => {
              let value: any;
              let renderColumnValue: JSX.Element = null;
              let hasError: boolean = false;
              let toolTipText: string = column.useHandlebarsExpr ? value : "";

              // Check if the value in an Handlebars expression
              if (column.useHandlebarsExpr) {
                try {
                  value = this.props.handlebars
                    ? this._processHandleBarsExprValue(column.value, item)
                    : column.value;
                } catch (error) {
                  hasError = true;
                  value = `<span style="color:red;font-style: italic" title="${
                    error.message
                  }">${`Error: ${error.message}`}</span>`;
                }
              } else {
                // A field has been selected
                value = this._resolveColumnValue(item, column.value);
              }
              const tempColumnValueAsHtml = new DOMParser().parseFromString(
                `<span>${value ?? ""}</span>`,
                "text/html"
              );

              // Synchronously rename MGT elements (helper is already initialized in componentDidMount)
              if (this._templateContext?.properties?.useMicrosoftGraphToolkit) {
                (this.props.templateService as any)._replaceDisambiguatedMgtElementNamesSync(tempColumnValueAsHtml);
              }

              const styleElements =
                tempColumnValueAsHtml.getElementsByTagName("style");

              const allStyles = [];

              if (styleElements.length > 0) {
                // The prefix for all CSS selectors
                const elementPrefixId = `${this.props.templateService.TEMPLATE_ID_PREFIX}${this._templateContext.instanceId}`;

                for (let i = 0; i < styleElements.length; i++) {
                  const style = styleElements.item(i);

                  let cssscope = style.dataset.cssscope as string;

                  if (cssscope !== undefined && cssscope === "layer") {
                    allStyles.push(`@layer { ${style.innerText} }`);
                  } else {
                    allStyles.push(
                      this.props.templateService.legacyStyleParser(
                        style,
                        elementPrefixId
                      )
                    );
                  }
                  styleElements.item(i).remove();
                }
              }

              if (
                this._templateContext?.properties?.useMicrosoftGraphToolkit &&
                this.props.templateService.MgtCustomElementHelper
                  ?.isDisambiguated
              ) {
                allStyles.forEach((style, index) => {
                  allStyles[index] = (
                    this.props.templateService as any
                  ).applyDisambiguatedMgtPrefixIfNeeded(style);
                });
              }

              renderColumnValue = (
                <span
                  title={!hasError ? toolTipText : ""}
                  dangerouslySetInnerHTML={{
                    __html: this.props.templateService.sanitizeHtmlWithStylePreservation(
                      `<style>${allStyles.join(" ")}</style>${
                        tempColumnValueAsHtml.body.firstElementChild.innerHTML
                      }`
                    ),
                  }}
                ></span>
              );

              return renderColumnValue;
            },
          });
        }
      );
    }

    this.state = {
      items: this._allItems,
      columns: columns,
      groups: [],
    };

    this._onRenderCustomPlaceholder = this._onRenderCustomPlaceholder.bind(this);
    this._onRenderDetailsHeader = this._onRenderDetailsHeader.bind(this);
    this._onRenderDetailsHeaderSticky = this._onRenderDetailsHeaderSticky.bind(this);
    this._onRenderRow = this._onRenderRow.bind(this);
    this._onColumnClick = this._onColumnClick.bind(this);
  }

  public render() {
    const { columns, items } = this.state;

    let shimmeredDetailsListProps: IShimmeredDetailsListProps = {
      componentRef: this._detailsListRef,
      theme: (this.props.themeVariant as ITheme) || getTheme(),
      items: items,
      compact: this.props.isCompact,
      columns: columns,
      selectionMode: this._selectionMode,
      selection: this._selection,
      layoutMode: DetailsListLayoutMode.justified,
      isHeaderVisible: true,
      enableShimmer: this.props.showShimmers,
      selectionPreservedOnEmptyClick: true,
      enterModalSelectionOnTouch: true,
      disableSelectionZone: true,
      isSelectedOnFocus: false,
      focusZoneProps: {
        shouldRaiseClicks: false,
      },
      onRenderCustomPlaceholder: this._onRenderCustomPlaceholder,
      onRenderRow: this._onRenderRow,
      onRenderDetailsHeader: this.props.enableStickyHeader ? this._onRenderDetailsHeaderSticky : this._onRenderDetailsHeader,
      onShouldVirtualize: () => {
        return this.props.stickyHeaderListViewHeight ? true : false;
      },
    };

      if (this.state.groups.length > 0) {
        shimmeredDetailsListProps.groups = this.state.groups;
        shimmeredDetailsListProps.groupProps = {
        showEmptyGroups: true,
        headerProps: {
          onRenderGroupHeaderCheckbox: () => null,
          styles: {
            headerCount: {
              color: this.props.themeVariant?.semanticColors?.bodyText,
            },
            title: {
              color: this.props.themeVariant?.semanticColors?.bodyText,
            },
            expand: {
              color: this.props.themeVariant?.semanticColors?.bodyText,
            },
          },
        },
      };
    }

    if (this.props.enableStickyHeader) {
      const containerHeight = this.props.stickyHeaderListViewHeight 
        ? `${this.props.stickyHeaderListViewHeight}px` 
        : "500px";

      shimmeredDetailsListProps.layoutMode = DetailsListLayoutMode.fixedColumns;
      shimmeredDetailsListProps.constrainMode = ConstrainMode.unconstrained;

      return (
        <Fabric>
          <div
            style={{
              height: containerHeight,
              position: "relative"
            }}
          >
            <ScrollablePane scrollbarVisibility={ScrollbarVisibility.auto}>
              <ShimmeredDetailsList {...shimmeredDetailsListProps} />
            </ScrollablePane>
          </div>
        </Fabric>
      );
    }

    return (
      <Fabric>
        <ShimmeredDetailsList {...shimmeredDetailsListProps} />
      </Fabric>
    );
  }

  public async componentDidMount() {
    // Pre-initialize MGT helper to avoid race conditions
    if (this._templateContext?.properties?.useMicrosoftGraphToolkit) {
      await (this.props.templateService as any)._ensureMgtCustomElementHelper();
    }

    // Build the intitial groups
    if (this.props.groupBy) {
      const additionalGroupBy = this.props.additionalGroupBy
        ? this.props.additionalGroupBy.map((field) => field.value)
        : [];
      const groups = this._buildGroups(
        this.state.items,
        [this.props.groupBy, ...additionalGroupBy],
        0,
        0,
        this.props.groupByOthersGroupTitle
      );

      this.setState({ groups: groups }, () => {
        this.updateSelection();
      });
    } else {
      this.updateSelection();
    }
  }

  private updateSelection = () => {
    if (this.props.selectedKeys) {
      this.forceUpdate(() => {
        this._selection.setAllSelected(false);
        this.props.selectedKeys.forEach((key) => {
          this._selection.setKeySelected(key, true, true);
        });
        const savedScrollPosition = sessionStorage.getItem(
          `${this.scrollPositionKey}${this._templateContext?.instanceId}`
        );
        if (savedScrollPosition) {
          const { top, left, itemIndex } = JSON.parse(savedScrollPosition);
          const webpartElement = document.querySelector(
            `[data-instance-id="${this._templateContext?.instanceId}"]`
          );
          const itemElement = webpartElement?.querySelector(
            `[data-item-index="${itemIndex}"]`
          )?.parentElement;
          if (itemElement) {
            this._detailsListRef.current?.focusIndex(
              itemIndex,
              false,
              () => itemElement.getBoundingClientRect().height,
              ScrollToMode.auto
            );
            const scrollableContainer = itemElement.closest(
              '[data-is-scrollable="true"]'
            );
            if (scrollableContainer) {
              const scrollToOptions = {
                top: top,
                left: left,
                behavior: "instant",
              };
              scrollableContainer.scrollTo(
                scrollToOptions as unknown as ScrollToOptions
              );
            }
          }
          sessionStorage.removeItem(
            `${this.scrollPositionKey}${this._templateContext?.instanceId}`
          );
        }
      });
    }
  };

  private handleKeyDown = (
    event: React.KeyboardEvent<HTMLDivElement>,
    itemIndex: number
  ) => {
    if (event.key === " ") {
      this.setScrollPosition(event.currentTarget as HTMLElement);
    }
  };

  private handleItemClick = (event: React.MouseEvent<HTMLDivElement>) => {
    this.setScrollPosition(event.currentTarget as HTMLElement);
  };

  private setScrollPosition = (target: HTMLElement) => {
    const itemIndex = this.getItemIndex(target);
    const scrollableContainer = target.closest('[data-is-scrollable="true"]');
    const scrollPosition = {
      top: scrollableContainer.scrollTop,
      left: scrollableContainer.scrollLeft,
      itemIndex: itemIndex,
    };
    sessionStorage.setItem(
      `${this.scrollPositionKey}${this._templateContext?.instanceId}`,
      JSON.stringify(scrollPosition)
    );
  };

  private getItemIndex(target: HTMLElement): string | null {
    if (target.hasAttribute("data-item-index")) {
      return target.getAttribute("data-item-index");
    }
    const closestElement = target.closest("[data-item-index]");
    const closestChild = target.querySelector("[data-item-index]");
    return closestElement
      ? closestElement.getAttribute("data-item-index")
      : closestChild
      ? closestChild.getAttribute("data-item-index")
      : null;
  }

  private _onRenderCustomPlaceholder(rowProps: IDetailsRowProps): JSX.Element {
    // Logic updated from default logic https://github.com/OfficeDev/office-ui-fabric-react/blob/master/packages/office-ui-fabric-react/src/components/DetailsList/ShimmeredDetailsList.base.tsx
    // tslint:disable-next-line:no-shadowed-variable
    const {
      columns,
      compact,
      selectionMode,
      checkboxVisibility,
      cellStyleProps = DEFAULT_CELL_STYLE_PROPS,
    } = rowProps;

    const { rowHeight, compactRowHeight } = DEFAULT_ROW_HEIGHTS;
    const gapHeight: number = compact ? compactRowHeight : rowHeight + 1; // 1px to take into account the border-bottom of DetailsRow.

    const shimmerElementsRow: JSX.Element[] = [];

    const showCheckbox =
      selectionMode !== SelectionMode.none &&
      checkboxVisibility !== CheckboxVisibility.hidden;

    if (showCheckbox) {
      shimmerElementsRow.push(
        <ShimmerElementsGroup
          theme={(this.props.themeVariant as ITheme) || getTheme()}
          backgroundColor={
            this.props.themeVariant?.semanticColors?.bodyBackground ?? "#ffffff"
          }
          key={"checkboxGap"}
          shimmerElements={[
            { type: ShimmerElementType.gap, width: "40px", height: gapHeight },
          ]}
        />
      );
    }

    columns.forEach((column, columnIdx) => {
      const shimmerElements: IShimmerElement[] = [];
      const groupWidth: number =
        cellStyleProps.cellLeftPadding +
        cellStyleProps.cellRightPadding +
        column.calculatedWidth! +
        (column.isPadded ? cellStyleProps.cellExtraRightPadding : 0);

      shimmerElements.push({
        type: ShimmerElementType.gap,
        width: cellStyleProps.cellLeftPadding,
        height: gapHeight,
      });

      if (column.isIconOnly) {
        shimmerElements.push({
          type: ShimmerElementType.line,
          width: column.calculatedWidth!,
          height: column.calculatedWidth!,
        });
        shimmerElements.push({
          type: ShimmerElementType.gap,
          width: cellStyleProps.cellRightPadding,
          height: gapHeight,
        });
      } else {
        shimmerElements.push({
          type: ShimmerElementType.line,
          width: column.calculatedWidth! * SHIMMER_LINE_VS_CELL_WIDTH_RATIO,
          height: DEFAULT_SHIMMER_HEIGHT,
        });
        shimmerElements.push({
          type: ShimmerElementType.gap,
          width:
            cellStyleProps.cellRightPadding +
            (column.calculatedWidth! -
              column.calculatedWidth! * SHIMMER_LINE_VS_CELL_WIDTH_RATIO) +
            (column.isPadded ? cellStyleProps.cellExtraRightPadding : 0),
          height: gapHeight,
        });
      }

      shimmerElementsRow.push(
        <ShimmerElementsGroup
          theme={(this.props.themeVariant as ITheme) || getTheme()}
          key={columnIdx}
          width={`${groupWidth}px`}
          backgroundColor={
            this.props.themeVariant?.semanticColors?.bodyBackground ?? "#ffffff"
          }
          shimmerElements={shimmerElements}
        />
      );
    });
    // When resizing the window from narrow to wider, we need to cover the exposed Shimmer wave until the column resizing logic is done.
    shimmerElementsRow.push(
      <ShimmerElementsGroup
        key={"endGap"}
        width={"100%"}
        backgroundColor={this.props.themeVariant?.semanticColors?.bodyBackground ?? "#ffffff"}
        theme={(this.props.themeVariant as ITheme) || getTheme()}
        shimmerElements={[
          { type: ShimmerElementType.gap, width: "100%", height: gapHeight },
        ]}
      />
    );
    return (
      <Shimmer
        theme={(this.props.themeVariant as ITheme) || getTheme()}
        customElementsGroup={
          <div style={{ display: "flex" }}>{shimmerElementsRow}</div>
        }
      />
    );
  }

  private _onRenderRow(rowProps: IDetailsRowProps): JSX.Element {
    if (this.props.useAlternatingBackgroundColor) {
      if (rowProps.itemIndex % 2 === 0) {
        rowProps.styles = {
          ...rowProps.styles,
          root: {
            backgroundColor:
              this.props.themeVariant?.semanticColors?.bodyBackgroundChecked ?? "#f3f2f1",
          },
        };
      }
    }

    rowProps.onRenderCheck = (props: IDetailsRowCheckProps) => {
      if (this._selectionMode === SelectionMode.multiple) {
        props.onRenderDetailsCheckbox = (
          detailsCheckboxProps: IDetailsCheckboxProps
        ) => {
          return <Checkbox {...detailsCheckboxProps} />;
        };
      }

      return (
        <DetailsRowCheck {...props} theme={(this.props.themeVariant as ITheme) || getTheme()} />
      );
    };

    return (
      <div
        onPointerDown={
          this.props.allowItemSelection ? this.handleItemClick : undefined
        }
        onKeyDown={
          this.props.allowItemSelection
            ? (event) => this.handleKeyDown(event, rowProps.itemIndex)
            : undefined
        }
      >
        <DetailsRow {...rowProps} theme={(this.props.themeVariant as ITheme) || getTheme()} />
      </div>
    );
  }

  private readonly _onRenderColumnHeaderWithInfo = (column: IDetailsListColumnConfiguration, headerProps?: IDetailsColumnProps): JSX.Element => {
    const hasDescription = !!column.columnDescription?.trim();
    const columnWidth = headerProps?.column?.calculatedWidth ?? headerProps?.column?.currentWidth ?? 999;
    const showIcon = hasDescription && columnWidth >= 30;
    const sliderStyles = detailsListStyles as unknown as Record<string, string>;

    return (
      <div className={sliderStyles.columnHeaderWithInfo}>
        <span
          className={sliderStyles.columnHeaderTitle}
          title={column.name}
        >
          {column.name}
        </span>
        {showIcon && (
          <TooltipHost content={column.columnDescription} calloutProps={{ gapSpace: 0 }}>
            <IconButton
              iconProps={{ iconName: "Info" }}
              styles={{
                root: {
                  padding: "0 4px",
                  height: "24px",
                  width: "24px",
                  minWidth: "24px",
                  flexShrink: 0,
                },
                icon: {
                  color: this.props.themeVariant?.semanticColors?.bodySubtext,
                  fontSize: "12px",
                },
                rootHovered: {
                  backgroundColor: this.props.themeVariant?.semanticColors?.listHeaderBackgroundHovered,
                },
              }}
              ariaLabel={`More information about ${column.name}`}
            />
          </TooltipHost>
        )}
      </div>
    );
  };

  private _onRenderColumnHeaderTooltip = (tooltipHostProps: ITooltipHostProps): JSX.Element => {
    const customStyles: Partial<ITooltipStyles> = {};
    customStyles.root = {
      backgroundColor: this.props.themeVariant?.semanticColors?.listBackground ?? "#ffffff",
      color: this.props.themeVariant?.semanticColors?.listText ?? "#323130",
      selectors: {
        ":hover": {
          backgroundColor:
            this.props.themeVariant?.semanticColors?.listHeaderBackgroundHovered ?? "#f3f2f1",
        },
        i: {
          color: this.props.themeVariant?.semanticColors?.listText ?? "#323130",
        },
      },
    };
    //Add data-selection-all-toggle = true to "Select all" radio button div to have the results container Selection object update on clicking the radio button
    const child: any = React.Children.only(tooltipHostProps.children);
    if (child.props.id?.endsWith("-check")) {
      tooltipHostProps.children = React.cloneElement(child, {
        "data-selection-all-toggle": true,
      });
    }

    return (
      <TooltipHost
        {...tooltipHostProps}
        theme={(this.props.themeVariant as ITheme) || getTheme()}
        styles={customStyles}
      />
    );
  };

  private _onRenderDetailsHeader(
    props: IDetailsHeaderProps,
    defaultRender
  ): JSX.Element {
    props.onRenderColumnHeaderTooltip = this._onRenderColumnHeaderTooltip;

    return defaultRender!({
      ...props,
      theme: (this.props.themeVariant as ITheme) || getTheme(),
    });
  }

  private _onRenderDetailsHeaderSticky(
    props: IDetailsHeaderProps,
    defaultRender
  ): JSX.Element {

    return (
      <Sticky stickyPosition={StickyPositionType.Header} isScrollSynced={true} stickyBackgroundColor={this.props.themeVariant?.semanticColors?.listBackground ?? "#ffffff"}>
        {defaultRender({
          ...props,
          className: detailsListStyles.detailsListHeader,
          styles: {
            root: {
              backgroundColor: "transparent",
              color: this.props.themeVariant?.semanticColors?.bodyText ?? "#323130",
              borderBottom: `1px solid ${this.props.themeVariant?.semanticColors?.bodyDivider ?? "#edebe9"}`,
              selectors: {
                i: {
                  color: this.props.themeVariant?.semanticColors?.bodyText ?? "#323130",
                  fontWeight: "600",
                },
                [`.${detailsListStyles.detailsListHeader} .ms-DetailsHeader-cellTitle`]: {
                  color: this.props.themeVariant?.semanticColors?.bodyText ?? "#323130",
                  fontWeight: "600",
                }
              }
            },
          },
          onRenderColumnHeaderTooltip: this._onRenderColumnHeaderTooltip
        })}
      </Sticky>
    );
  }

  private _onColumnClick = (
    ev: React.MouseEvent<HTMLElement>,
    column: IColumn
  ): void => {
    const { columns } = this.state;

    const newColumns: IColumn[] = columns.slice();
    const currColumn: IColumn = newColumns.filter(
      (currCol) => column.key === currCol.key
    )[0];
    newColumns.forEach((newCol: IColumn) => {
      if (newCol === currColumn) {
        currColumn.isSortedDescending = !currColumn.isSortedDescending;
        currColumn.isSorted = true;
      } else {
        newCol.isSorted = false;
        newCol.isSortedDescending = true;
      }
    });

    this.setState(
      {
        columns: newColumns,
      },
      () => {
        const sortDirection = column.isSortedDescending
          ? SortFieldDirection.Ascending
          : SortFieldDirection.Descending;
        this.props.onSort(column.data.value, sortDirection);
      }
    );
  };


  private _buildGroups(
    items: any[],
    groupByFields: string[],
    level: number,
    currentIndex: number,
    othersGroupTitle: string
  ): IGroup[] {
    const groupedItems = groupBy(
      items,
      (i) =>
        ObjectHelper.byPath(i, groupByFields[level]) || othersGroupTitle || ""
    );
    let groups: IGroup[] = [];

    // eslint-disable-next-line guard-for-in
    for (const group in groupedItems) {
      const idx = findIndex(
        items,
        (i: any) =>
          (ObjectHelper.byPath(i, groupByFields[level]) ||
            othersGroupTitle ||
            "") === group
      );

      let groupProps: IGroup = {
        name: group,
        key: group,
        startIndex: currentIndex + idx,
        count: groupedItems[group].length,
        isCollapsed:
          this.props.groupsCollapsed &&
          !groupedItems[group].some((value: any) => {
            return this.props.selectedKeys.includes(value.key);
          }),
        level: level,
        children:
          level < groupByFields.length - 1
            ? this._buildGroups(
                groupedItems[group],
                groupByFields,
                level + 1,
                currentIndex + idx,
                othersGroupTitle
              )
            : [],
      };

      groups.push(groupProps);
    }

    return groups;
  }

  private _resolveColumnValue(item: any, columnValue: string): any {
    if (!columnValue) {
      return undefined;
    }

    const exactValue = ObjectHelper.byPath(item, columnValue);
    if (this._hasRenderableValue(exactValue)) {
      return exactValue;
    }

    const externalItemValue = this._resolveExternalItemFieldValue(item, columnValue);
    if (this._hasRenderableValue(externalItemValue)) {
      return externalItemValue;
    }
  }

  private _resolveExternalItemFieldValue(item: any, fieldName: string): any {
    return ObjectHelper.byPath(item, `resource.fields.${fieldName}`)
      ?? ObjectHelper.byPath(item, `resource.properties.${fieldName}`)
      ?? ObjectHelper.byPath(item, `resource.${fieldName}`)
      ?? ObjectHelper.byPath(item, fieldName);
  }

  private _hasRenderableValue(value: any): boolean {
    return value !== undefined && value !== null && value !== '';
  }

  private _processHandleBarsExprValue(columnValue: string, item: any): string {
    let exprValue: string = null;

    // Create a temp context with the current so we can use global registered helper on the current item
    const tempTemplateContent = `{{#with item as |item|}}${columnValue}{{/with}}`;
    let template = this.props.handlebars.compile(tempTemplateContent);

    // Pass the current item as context
    exprValue = template(
      {
        item: item,
      },
      {
        data: {
          root: {
            ...this._templateContext,
          },
        },
      }
    );
    exprValue = exprValue ? exprValue.trim() : null;

    return exprValue;
  }
}

export class DetailsListWebComponent extends BaseWebComponent {
  public constructor() {
    super();
  }

  public connectedCallback() {
    let props = this.resolveAttributes();
    let serviceScope: ServiceScope = this._serviceScope; // Default is the root shared service scope regardless the current Web Part
    let templateServiceKey: ServiceKey<any> = TemplateService.ServiceKey; // Defaut service key for TemplateService

    if (props.instanceId) {
      // Get the service scope and keys associated to the current Web Part displaying the component
      serviceScope = this._webPartServiceScopes.get(props.instanceId)
        ? this._webPartServiceScopes.get(props.instanceId)
        : serviceScope;
      templateServiceKey = this._webPartServiceKeys.get(props.instanceId)
        ? this._webPartServiceKeys.get(props.instanceId).TemplateService
        : templateServiceKey;
    }

    const templateService =
      serviceScope.consume<ITemplateService>(templateServiceKey);

    const fields: ISortFieldConfiguration[] = props.fields;

    const detailsListComponent = (
      <DetailsListComponent
        {...props}
        templateService={templateService}
        handlebars={templateService.Handlebars}
        fields={fields}
        defaultSelectedField={props.defaultSelectedField}
        defaultDirection={props.defaultDirection}
        onSort={(sortFieldName, sortFieldDirection) => {
          // Send the event to the main Web Part
          this.dispatchEvent(
            new CustomEvent(ExtensibilityConstants.EVENT_SORT_BY, {
              detail: {
                sortFieldName: sortFieldName,
                sortFieldDirection: sortFieldDirection,
              } as ISortInfo,
              bubbles: true,
              cancelable: true,
            })
          );
        }}
      />
    );
    ReactDOM.render(detailsListComponent, this);
  }

  protected onDispose(): void {
    ReactDOM.unmountComponentAtNode(this);
  }
}
