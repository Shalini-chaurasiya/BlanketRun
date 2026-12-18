// columns: [{ label, numeric }], rows: [{ key, cells }], one cell per column.
// On phones each row becomes a labelled list, so nothing scrolls sideways.
// `compact` keeps the table shape there: only for short cells.
// The roles are spelled out because `display: block` removes the built-in ones.
export default function DataTable({ columns, rows, compact = false }) {
    // On phones the stacked rows set their own padding in index.css.
    const padding = compact
        ? "px-2 py-3 align-top first:pl-0 last:pr-0"
        : "md:px-3 md:py-3 md:align-top md:first:pl-0 md:last:pr-0";
    const align = (column) => (column.numeric ? "text-right tabular-nums " : "");

    return (
        <table
            role="table"
            className={"w-full text-left " + (compact ? "" : "data-table")}
        >
            <thead role="rowgroup">
                <tr role="row" className="border-b border-control/60">
                    {columns.map((column) => (
                        <th
                            key={column.label}
                            role="columnheader"
                            scope="col"
                            className={
                                align(column) +
                                "px-2 pb-2 align-bottom text-sm font-semibold text-slate first:pl-0 last:pr-0 md:px-3"
                            }
                        >
                            {column.label}
                        </th>
                    ))}
                </tr>
            </thead>
            <tbody role="rowgroup" className="divide-y divide-rule">
                {rows.map(({ key, cells }) => (
                    <tr key={key} role="row">
                        {cells.map((cell, index) => (
                            <td
                                key={columns[index].label}
                                role="cell"
                                data-label={columns[index].label}
                                className={align(columns[index]) + padding}
                            >
                                {cell}
                            </td>
                        ))}
                    </tr>
                ))}
            </tbody>
        </table>
    );
}
