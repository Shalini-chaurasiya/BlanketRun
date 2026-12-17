import { Boxes } from "lucide-react";

import EmptyState from "../../components/EmptyState.jsx";

import { ITEMS } from "../../constants/items.js";

// Blueprint screen 17: per item, On hand = Available + Reserved
const StockTable = ({ stock }) => {

    const rows = ITEMS.filter(({ key }) => (stock?.[key]?.onHand ?? 0) > 0);

    return (
        <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 sm:p-6">

            <h2 className="text-lg font-bold text-primary">
                Stock
            </h2>

            <p className="text-sm text-gray-500 mt-1 mb-4">
                Reserved = promised to a volunteer who hasn't collected it yet.
            </p>

            {rows.length === 0 ? (
                <EmptyState
                    icon={Boxes}
                    message="No stock yet"
                />
            ) : (
                <div className="overflow-x-auto -mx-2">
                    <table className="w-full text-left min-w-[280px]">

                        <caption className="sr-only">
                            Stock at this centre per item
                        </caption>

                        <thead>
                            <tr className="text-xs uppercase tracking-wide text-gray-500 border-b border-gray-100">
                                <th scope="col" className="px-2 py-2 font-semibold">Item</th>
                                <th scope="col" className="px-2 py-2 font-semibold text-right">On hand</th>
                                <th scope="col" className="px-2 py-2 font-semibold text-right">Available</th>
                                <th scope="col" className="px-2 py-2 font-semibold text-right">Reserved</th>
                            </tr>
                        </thead>

                        <tbody>
                            {rows.map(({ key, label }) => (
                                <tr key={key} className="border-b border-gray-50 last:border-0">
                                    <th scope="row" className="px-2 py-3 font-semibold">
                                        {label}
                                    </th>
                                    <td className="px-2 py-3 text-right font-bold text-primary">
                                        {stock[key].onHand}
                                    </td>
                                    <td className="px-2 py-3 text-right">
                                        {stock[key].available}
                                    </td>
                                    <td className="px-2 py-3 text-right text-amber-700">
                                        {stock[key].reserved}
                                    </td>
                                </tr>
                            ))}
                        </tbody>

                    </table>
                </div>
            )}

        </section>
    );
};

export default StockTable;
