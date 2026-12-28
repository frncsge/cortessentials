import { Fragment, type ReactNode } from "react";
import ActionMenu, { type ActionMenuItem } from "./ActionMenu";

export type DataTableColumn<T> = {
  key: string;
  header: ReactNode;
  align?: "left" | "right";
  headerClassName?: string;
  cellClassName?: string;
  render: (row: T) => ReactNode;
};

export type DataTableSection<T> = {
  key: string;
  label?: ReactNode;
  rows: T[];
};

export type DataTableRowActions = {
  ariaLabel: string;
  items: ActionMenuItem[];
};

type DataTableProps<T> = {
  columns: DataTableColumn<T>[];
  rows?: T[];
  sections?: DataTableSection<T>[];
  getRowKey: (row: T) => string;
  getRowActions?: (row: T) => DataTableRowActions;
};

const CELL_BORDER = "border-b border-border-subtle group-last:border-b-0";

export default function DataTable<T>({
  columns,
  rows,
  sections,
  getRowKey,
  getRowActions,
}: DataTableProps<T>) {
  const resolvedSections: DataTableSection<T>[] =
    sections ?? (rows ? [{ key: "default", rows }] : []);
  const totalColumns = columns.length + (getRowActions ? 1 : 0);

  const renderRow = (row: T) => {
    const actions = getRowActions?.(row);

    return (
      <tr key={getRowKey(row)} className="group bg-light">
        {columns.map((column) => (
          <td
            key={column.key}
            className={`px-4 py-4 align-middle ${
              column.align === "right" ? "text-right" : ""
            } ${column.cellClassName ?? ""} ${CELL_BORDER}`.trim()}
          >
            {column.render(row)}
          </td>
        ))}

        {getRowActions && (
          <td
            className={`px-3 py-4 align-middle whitespace-nowrap text-right ${CELL_BORDER}`}
          >
            {actions && (
              <ActionMenu ariaLabel={actions.ariaLabel} items={actions.items} />
            )}
          </td>
        )}
      </tr>
    );
  };

  return (
    <div className="px-6 pb-4">
      <table className="w-full border-separate border-spacing-0 text-left">
        <thead className="text-xs font-medium text-muted">
          <tr className="bg-surface-subtle">
            {columns.map((column, index) => {
              const isFirst = index === 0;
              const isLastWithoutActions =
                index === columns.length - 1 && !getRowActions;

              return (
                <th
                  key={column.key}
                  scope="col"
                  className={`px-4 py-3 font-medium ${
                    column.align === "right" ? "text-right" : ""
                  } ${isFirst ? "rounded-l-lg" : ""} ${
                    isLastWithoutActions ? "rounded-r-lg" : ""
                  } ${column.headerClassName ?? ""}`.trim()}
                >
                  {column.header}
                </th>
              );
            })}

            {getRowActions && (
              <th scope="col" className="px-3 py-3 w-12 rounded-r-lg">
                <span className="sr-only">Actions</span>
              </th>
            )}
          </tr>
        </thead>

        <tbody className="text-sm">
          {resolvedSections.map((section) => (
            <Fragment key={section.key}>
              {section.label && (
                <tr className="bg-surface-subtle">
                  <td
                    colSpan={totalColumns}
                    className="px-4 py-2 text-xs font-medium text-muted tabular-nums rounded-lg"
                  >
                    {section.label}
                  </td>
                </tr>
              )}
              {section.rows.map((row) => renderRow(row))}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}
