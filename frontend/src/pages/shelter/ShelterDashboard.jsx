import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
    ClipboardList,
    Truck,
    PackageCheck,
    HandHeart,
    Plus,
    LogOut,
    RefreshCw,
    TriangleAlert
} from "lucide-react";

import API from "../../services/api.js";
import { useAuth } from "../../context/AuthContext.jsx";

import PageHeader from "../../components/PageHeader.jsx";
import StatCard from "../../components/StatCard.jsx";
import EmptyState from "../../components/EmptyState.jsx";

import { ITEMS } from "../../constants/items.js";

import NeedsTable from "./NeedsTable.jsx";

const NewNeedButton = () => (
    <Link
        to="/shelter/needs/new"
        className="inline-flex items-center gap-2 bg-primary hover:bg-secondary text-white px-5 py-2.5 rounded-xl font-semibold transition"
    >
        <Plus size={18} aria-hidden="true" />
        New need
    </Link>
);

// Blueprint screens 29 + 30: totals, needs table, deliveries on the way
const ShelterDashboard = () => {

    const navigate = useNavigate();
    const { user, logout } = useAuth();

    const profile = user?.profile || {};

    const [data, setData] = useState(null);
    const [error, setError] = useState(false);
    const [loading, setLoading] = useState(true);

    // Bumped by "Try again" to run the load effect again
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        let ignore = false;

        API.get("/needs/mine")
            .then(({ data: response }) => {
                if (ignore) return;

                setData({
                    needs: response.needs,
                    totals: response.totals
                });
                setError(false);
            })
            .catch((err) => {
                if (ignore) return;

                console.error("Could not load needs:", err);
                setError(true);
            })
            .finally(() => {
                if (!ignore) setLoading(false);
            });

        return () => {
            ignore = true;
        };
    }, [reloadKey]);

    const handleRetry = () => {
        setLoading(true);
        setReloadKey((key) => key + 1);
    };

    const handleLogout = () => {
        logout();
        navigate("/", { replace: true });
    };

    const subtitleParts = [
        profile.city,
        profile.shelterCapacity ? `Houses ${profile.shelterCapacity} people` : null
    ].filter(Boolean);

    // One need per item: once every item has one, they are edited instead
    const canAddNeed = data && data.needs.length < ITEMS.length;

    return (
        <div className="min-h-screen bg-cream px-4 py-6 sm:px-8 sm:py-10">

            <div className="max-w-6xl mx-auto space-y-6">

                <PageHeader
                    title={`Needs at ${profile.organisationName || "your shelter"}`}
                    subtitle={subtitleParts.join(" · ")}
                >
                    <button
                        type="button"
                        onClick={handleLogout}
                        className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-primary py-2"
                    >
                        <LogOut size={16} aria-hidden="true" />
                        Log out
                    </button>
                </PageHeader>

                {loading && (
                    <div className="flex justify-center py-20" role="status" aria-label="Loading needs">
                        <div className="h-12 w-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                    </div>
                )}

                {!loading && error && (
                    <div className="bg-white rounded-2xl border border-red-100 shadow-sm p-8 text-center">
                        <TriangleAlert size={32} className="mx-auto text-red-500 mb-3" aria-hidden="true" />
                        <p className="text-gray-700 mb-4">
                            Could not load your needs. Check your connection and try again.
                        </p>
                        <button
                            type="button"
                            onClick={handleRetry}
                            className="inline-flex items-center gap-2 bg-primary hover:bg-secondary text-white px-5 py-2.5 rounded-xl font-semibold transition"
                        >
                            <RefreshCw size={18} aria-hidden="true" />
                            Try again
                        </button>
                    </div>
                )}

                {!loading && !error && data && (
                    <>
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                            <StatCard icon={ClipboardList} value={data.totals.requested} label="Requested" />
                            <StatCard icon={Truck} value={data.totals.incoming} label="Incoming" />
                            <StatCard icon={PackageCheck} value={data.totals.received} label="Received" />
                            <StatCard icon={HandHeart} value={data.totals.remaining} label="Remaining" />
                        </div>

                        <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 sm:p-6">

                            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                                <div>
                                    <h2 className="text-lg font-bold text-primary">
                                        What we need
                                    </h2>
                                    <p className="text-sm text-gray-500 mt-1">
                                        Remaining = still needed after what has arrived and what is on the way.
                                    </p>
                                </div>

                                {canAddNeed && data.needs.length > 0 && <NewNeedButton />}
                            </div>

                            {data.needs.length === 0 ? (
                                <EmptyState
                                    icon={ClipboardList}
                                    message="No needs yet. Tell volunteers what you're short of tonight."
                                    action={<NewNeedButton />}
                                />
                            ) : (
                                <NeedsTable needs={data.needs} />
                            )}

                        </section>

                        <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 sm:p-6">
                            <h2 className="text-lg font-bold text-primary">
                                Deliveries on the way
                            </h2>

                            {/* Filled by spec 03 (runs) */}
                            <EmptyState
                                icon={Truck}
                                message="No deliveries on the way yet."
                            />
                        </section>
                    </>
                )}

            </div>

        </div>
    );
};

export default ShelterDashboard;
