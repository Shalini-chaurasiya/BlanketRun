export default function DataTable({ labels, children }) {
    return (
        <div className="overflow-x-auto rounded-xl border border-stone-200/80">
            <table className="w-full whitespace-nowrap text-left text-sm sm:text-[15px]">
                <thead className="bg-sage text-xs font-semibold uppercase tracking-wide text-primary">
                    <tr>
                        {labels.map((label) => (
                            <th
                                scope="col"
                                className="px-4 py-3.5"
                                key={label}
                            >
                                {label}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y divide-stone-200/80 bg-white [&_td]:px-4 [&_td]:py-3.5 [&_tr]:transition-colors [&_tr:hover]:bg-sage/35">
                    {children}
                </tbody>
            </table>
        </div>
    );
}
