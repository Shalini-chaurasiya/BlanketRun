import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
    Package,
    Truck,
    PackageCheck,
    CircleCheck,
    LogOut,
    RefreshCw,
    TriangleAlert
} from "lucide-react";

import API from "../../services/api.js";
import { useAuth } from "../../context/AuthContext.jsx";

import PageHeader from "../../components/PageHeader.jsx";
import StatCard from "../../components/StatCard.jsx";

import AddStockForm from "./AddStockForm.jsx";
import StockTable from "./StockTable.jsx";
import BundleList from "./BundleList.jsx";

import { ITEMS } from "../../constants/items.js";

// Blueprint screens 13 + 17 + 18: stock, bundle counts, add stock, bundle list
const CentreDashboard = () => {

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

        API.get("/bundles/mine")
            .then(({ data: response }) => {
                if (ignore) return;

                setData({
                    bundles: response.bundles,
                    counts: response.counts,
                    stock: response.stock
                });
                setError(false);
            })
            .catch((err) => {
                if (ignore) return;

                console.error("Could not load bundles:", err);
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

    // Update from the POST response instead of refetching:
    // the index behind GET /bundles/mine can lag a moment behind a new write.
    const handleAdded = (bundle) => {
        setData((prev) => {
            const stock = { ...prev.stock };

            for (const { key } of ITEMS) {
                const count = bundle.items[key] ?? 0;

                stock[key] = {
                    ...stock[key],
                    available: stock[key].available + count,
                    onHand: stock[key].onHand + count
                };
            }

            return {
                bundles: [bundle, ...prev.bundles],
                counts: {
                    ...prev.counts,
                    available: prev.counts.available + 1
                },
                stock
            };
        });
    };

    const handleLogout = () => {
        logout();
        navigate("/", { replace: true });
    };

    const subtitleParts = [
        profile.city,
        profile.openingTime && profile.closingTime
            ? `Open ${profile.openingTime}–${profile.closingTime}`
            : null
    ].filter(Boolean);

    return (
        <div className="min-h-screen bg-cream px-4 py-6 sm:px-8 sm:py-10">

            <div className="max-w-6xl mx-auto space-y-6">

                <PageHeader
                    title={`Stock at ${profile.organisationName || "your centre"}`}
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
                    <div className="flex justify-center py-20" role="status" aria-label="Loading stock">
                        <div className="h-12 w-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                    </div>
                )}

                {!loading && error && (
                    <div className="bg-white rounded-2xl border border-red-100 shadow-sm p-8 text-center">
                        <TriangleAlert size={32} className="mx-auto text-red-500 mb-3" aria-hidden="true" />
                        <p className="text-gray-700 mb-4">
                            Could not load your stock. Check your connection and try again.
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
                            <StatCard icon={Package} value={data.counts.available} label="Available" />
                            <StatCard icon={Truck} value={data.counts.claimed} label="Claimed" />
                            <StatCard icon={PackageCheck} value={data.counts.pickedUp} label="Picked up" />
                            <StatCard icon={CircleCheck} value={data.counts.delivered} label="Delivered" />
                        </div>

                        <div className="grid lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-6 items-start">

                            <AddStockForm onAdded={handleAdded} />

                            <div className="space-y-6 min-w-0">
                                <StockTable stock={data.stock} />
                                <BundleList bundles={data.bundles} />
                            </div>

                        </div>
                    </>
                )}

            </div>

        </div>
    );
};

export default CentreDashboard;
