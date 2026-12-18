export default function DataTable({ labels, children }) {
    return (
        <div className="overflow-x-auto">
            <table className="w-full whitespace-nowrap text-left text-sm sm:text-base">
                <thead className="bg-[#e4ecde] text-sm">
                    <tr>
                        {labels.map((label) => (
                            <th
                                scope="col"
                                className="px-3 py-3 first:rounded-l-lg last:rounded-r-lg"
                                key={label}
                            >
                                {label}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y divide-stone-200 [&_td]:px-3 [&_td]:py-4">
                    {children}
                </tbody>
            </table>
        </div>
    );
}
