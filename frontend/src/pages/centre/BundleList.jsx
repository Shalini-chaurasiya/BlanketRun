import { PackageOpen, StickyNote } from "lucide-react";

import EmptyState from "../../components/EmptyState.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";

import { timeAgo } from "../../utils/timeAgo.js";

import { describeItems } from "../../constants/items.js";

const BundleList = ({ bundles }) => (
    <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 sm:p-6">

        <h2 className="text-lg font-bold text-primary mb-4">
            Bundles
            {bundles.length > 0 && (
                <span className="text-sm font-normal text-gray-400 ml-2">
                    newest first
                </span>
            )}
        </h2>

        {bundles.length === 0 ? (
            <EmptyState
                icon={PackageOpen}
                message="No bundles yet. Add your first stock so volunteers can pick it up."
            />
        ) : (
            <ul className="divide-y divide-gray-100">
                {bundles.map((bundle) => (
                    <li
                        key={bundle.bundleId}
                        className="py-4 first:pt-0 last:pb-0"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <p className="font-semibold break-words min-w-0">
                                {describeItems(bundle.items)}
                            </p>

                            <StatusBadge status={bundle.status} />
                        </div>

                        {bundle.note && (
                            <p className="text-sm text-gray-600 mt-1.5 flex items-start gap-1.5 break-words">
                                <StickyNote size={15} className="mt-0.5 shrink-0 text-gray-400" aria-hidden="true" />
                                {bundle.note}
                            </p>
                        )}

                        {/* Filled in by spec 03 (claims) */}
                        {bundle.status === "claimed" && bundle.claimedByName && (
                            <p className="text-sm text-amber-700 mt-1.5">
                                Claimed by {bundle.claimedByName}
                                {bundle.claimedAt && ` · ${timeAgo(bundle.claimedAt)}`}
                            </p>
                        )}

                        <p className="text-xs text-gray-400 mt-1.5">
                            Added {timeAgo(bundle.createdAt)}
                        </p>
                    </li>
                ))}
            </ul>
        )}

    </section>
);

export default BundleList;
