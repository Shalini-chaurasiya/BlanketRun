import { useState } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import Sidebar from "../../components/dashboard/Sidebar.jsx";
import DashboardNavbar from "../../components/dashboard/DashboardNavbar.jsx";
import StockSummary from "../../components/dashboard/StockSummary.jsx";
import IncomingDonations from "./IncomingDonations.jsx";
import ManageInventory from "./ManageInventory.jsx";
import OutgoingPickups from "./OutgoingPickups.jsx";
import TransactionHistory from "./TransactionHistory.jsx";
import StockAlerts from "./StockAlerts.jsx";
import StockForm from "./StockForm.jsx";
import { linkButton } from "../../components/dashboard/dashboardStyles.js";
import useInventory from "../../hooks/useInventory.js";
import useLiveRefresh from "../../hooks/useLiveRefresh.js";
import NotificationPanel from "../../components/notifications/NotificationPanel.jsx";
export default function CentreDashboard() {
    const { user, logout } = useAuth();
    const centre = user?.profile?.centreName || user?.name || "Collection Centre";
    const [page, setPage] = useState("Collection");
    const [type, setType] = useState("Drop-off");

    const [form, setForm] = useState(null);
    function navigate(next) {
        setForm(next === "Add Donation" ? { kind: "walk" } : null);
        setPage(next);
    }
    const overview = page === "Collection";

    const { stock, records, loading, error, busy, save, reload, sync } =
        useInventory(user.userId, navigate, setType);
    useLiveRefresh(sync, { paused: busy });
    function renderPanel() {
        if (error)
            return (
                <p role="alert">
                    {error}{" "}
                    <button className={linkButton} onClick={reload}>
                        Retry
                    </button>
                </p>
            );
        if (loading)
            return (
                <div
                    role="status"
                    className="flex flex-col items-center justify-center gap-4 py-16"
                >
                    <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent" />
                    <p className="text-sm font-medium text-stone-500">
                        Loading inventory…
                    </p>
                </div>
            );
        if (form)
            return (
                <StockForm
                    key={form.kind}
                    form={form}
                    items={stock}
                    save={save}
                    close={() => navigate(page === "Add Donation" ? "Inventory" : page)}
                    busy={busy}
                />
            );
        switch (page) {
            case "Collection":
            case "Donations":
                return (
                    <IncomingDonations
                        records={records}
                        overview={overview}
                        type={type}
                        setType={setType}
                        setForm={setForm}
                        navigate={navigate}
                    />
                );
            case "Inventory":
                return <ManageInventory stock={stock} navigate={navigate} setForm={setForm} />;
            case "Pickups":
                return (
                    <OutgoingPickups
                        records={records}
                        setForm={setForm}
                        busy={busy}
                        save={save}
                    />
                );
            case "History":
                return <TransactionHistory stock={stock} records={records} />;
            case "Notifications":
                return (
                    <>
                        <NotificationPanel go={navigate} />
                        <h2 className="text-xl font-bold">Low stock</h2>
                        <StockAlerts stock={stock} />
                    </>
                );
            default:
                return null;
        }
    }
    return (
        <div className="flex h-dvh flex-col overflow-hidden bg-cream text-[#101b19]">
            <DashboardNavbar navigate={navigate} busy={busy} />
            <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
                <Sidebar page={page} navigate={navigate} busy={busy} logout={logout} />
                <main className="min-h-0 min-w-0 w-full max-w-6xl flex-1 space-y-6 overflow-y-auto overscroll-y-contain p-4 sm:p-8 lg:p-10">
                    <div>
                        <h1 className="font-bold text-2xl sm:text-4xl tracking-tight break-words">
                            {overview
                                ? "Collection Centre Dashboard: " + centre
                                : {
                                      Donations: "Incoming Donations",
                                      Pickups: "Outgoing Pickups",
                                      History: "Centre History",
                                  }[page] || page}
                        </h1>
                        {overview && (
                            <p className="mt-2">
                                Manage stock and incoming donations for this collection centre.
                            </p>
                        )}
                        {!form && (
                            <button
                                className={linkButton + " mt-3 text-sm"}
                                disabled={busy}
                                onClick={reload}
                            >
                                Refresh
                            </button>
                        )}
                    </div>

                    {!form && !loading && !error && (overview || page === "Inventory") && (
                        <StockSummary centre={centre} stock={stock} />
                    )}
                    {renderPanel()}
                </main>
            </div>
        </div>
    );
}
