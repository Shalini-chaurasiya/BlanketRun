import { Link } from "react-router-dom";

import { Pencil, CalendarDays } from "lucide-react";

import UrgencyBadge from "../../components/UrgencyBadge.jsx";

import { itemLabel, formatDeadline } from "./needs.js";

const EditLink = ({ need, className = "" }) => (
    <Link
        to={`/shelter/needs/${encodeURIComponent(need.needId)}/edit`}
        className={`inline-flex items-center gap-1.5 text-sm font-semibold text-secondary hover:text-primary ${className}`}
        aria-label={`Edit ${itemLabel(need.item)} need`}
    >
        <Pencil size={15} aria-hidden="true" />
        Edit
    </Link>
);

// Screen 30: a table from md up, one card per need on phones
const NeedsTable = ({ needs }) => (
    <>
        {/* Phones */}
        <ul className="md:hidden divide-y divide-gray-100">
            {needs.map((need) => (
                <li key={need.needId} className="py-4 first:pt-0 last:pb-0">

                    <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 min-w-0">
                            <p className="font-semibold">{itemLabel(need.item)}</p>
                            <UrgencyBadge urgency={need.urgency} />
                        </div>
                        <EditLink need={need} />
                    </div>

                    <dl className="grid grid-cols-4 gap-2 mt-3 text-center">
                        {[
                            ["Requested", need.qtyNeeded],
                            ["Incoming", need.qtyIncoming],
                            ["Received", need.qtyReceived],
                            ["Remaining", need.remaining]
                        ].map(([label, value]) => (
                            <div key={label} className="bg-cream rounded-xl py-2">
                                <dt className="text-[11px] text-gray-500">{label}</dt>
                                <dd className={`font-bold ${label === "Remaining" ? "text-primary" : ""}`}>{value}</dd>
                            </div>
                        ))}
                    </dl>

                    {need.deadline && (
                        <p className="text-xs text-gray-500 mt-2 flex items-center gap-1">
                            <CalendarDays size={13} aria-hidden="true" />
                            Needed by {formatDeadline(need.deadline)}
                        </p>
                    )}
                </li>
            ))}
        </ul>

        {/* Tablets and up */}
        <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left">

                <caption className="sr-only">
                    Needs at this shelter
                </caption>

                <thead>
                    <tr className="text-xs uppercase tracking-wide text-gray-500 border-b border-gray-100">
                        <th scope="col" className="px-2 py-2 font-semibold">Item</th>
                        <th scope="col" className="px-2 py-2 font-semibold">Urgency</th>
                        <th scope="col" className="px-2 py-2 font-semibold text-right">Requested</th>
                        <th scope="col" className="px-2 py-2 font-semibold text-right">Incoming</th>
                        <th scope="col" className="px-2 py-2 font-semibold text-right">Received</th>
                        <th scope="col" className="px-2 py-2 font-semibold text-right">Remaining</th>
                        <th scope="col" className="px-2 py-2 font-semibold">Deadline</th>
                        <th scope="col" className="px-2 py-2"><span className="sr-only">Actions</span></th>
                    </tr>
                </thead>

                <tbody>
                    {needs.map((need) => (
                        <tr key={need.needId} className="border-b border-gray-50 last:border-0">
                            <th scope="row" className="px-2 py-3 font-semibold">{itemLabel(need.item)}</th>
                            <td className="px-2 py-3"><UrgencyBadge urgency={need.urgency} /></td>
                            <td className="px-2 py-3 text-right">{need.qtyNeeded}</td>
                            <td className="px-2 py-3 text-right text-amber-700">{need.qtyIncoming}</td>
                            <td className="px-2 py-3 text-right">{need.qtyReceived}</td>
                            <td className="px-2 py-3 text-right font-bold text-primary">{need.remaining}</td>
                            <td className="px-2 py-3 text-sm text-gray-600">
                                {need.deadline ? formatDeadline(need.deadline) : "—"}
                            </td>
                            <td className="px-2 py-3 text-right"><EditLink need={need} /></td>
                        </tr>
                    ))}
                </tbody>

            </table>
        </div>
    </>
);

export default NeedsTable;
