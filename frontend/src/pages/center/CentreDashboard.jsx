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
import AppShell from "../../components/ui/AppShell.jsx";
import PageHeader from "../../components/ui/PageHeader.jsx";
import NotificationPanel from "../../components/notifications/NotificationPanel.jsx";

// What each page is called and what it is for.
const headings = {
    Collection: {
        description: "Stock and incoming donations at this collection centre.",
    },
    Donations: {
        title: "Incoming donations",
        description: "Donations that are expected but not counted in yet.",
    },
    Inventory: {
        title: "Inventory",
        description: "What is on the shelf, and how much of it is promised.",
    },
    "Add Donation": {
        title: "Add donation",
        description: "Count in items that someone brought to the centre.",
    },
    Pickups: {
        title: "Outgoing pickups",
        description: "Items leaving the centre for a shelter, and returns.",
    },
    History: {
        title: "Centre history",
        description: "Every change to this centre’s stock.",
    },
    Notifications: {
        title: "Notifications",
        description: "Changes to your donations, pickups and stock.",
    },
};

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
        if (loading) return <p role="status">Loading inventory…</p>;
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
        <AppShell
            bar={<DashboardNavbar navigate={navigate} busy={busy} />}
            nav={
                <Sidebar page={page} navigate={navigate} busy={busy} logout={logout} />
            }
        >
            <PageHeader
                title={overview ? centre : headings[page].title}
                description={headings[page].description}
                source={records}
                live={!loading && !error}
                onRefresh={form ? undefined : reload}
                refreshDisabled={busy}
            />

                    {!form && !loading && !error && (overview || page === "Inventory") && (
                        <StockSummary centre={centre} stock={stock} />
                    )}
                    {renderPanel()}
        </AppShell>
    );
}
