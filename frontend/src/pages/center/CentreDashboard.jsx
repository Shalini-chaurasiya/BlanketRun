import { useState } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import Sidebar from "../../components/dashboard/Sidebar.jsx";
import DashboardNavbar from "../../components/dashboard/DashboardNavbar.jsx";
import DataTable from "../../components/dashboard/DataTable.jsx";
import StockSummary from "../../components/dashboard/StockSummary.jsx";
import IncomingDonations from "./IncomingDonations.jsx";
import ManageInventory from "./ManageInventory.jsx";
import OutgoingPickups from "./OutgoingPickups.jsx";
import TransactionHistory from "./TransactionHistory.jsx";
import StockAlerts from "./StockAlerts.jsx";
import StockForm from "./StockForm.jsx";
import useInventory from "../../hooks/useInventory.js";
import useLiveRefresh from "../../hooks/useLiveRefresh.js";
import ActivityList from "../../components/ui/ActivityList.jsx";
import AppShell from "../../components/ui/AppShell.jsx";
import Button from "../../components/ui/Button.jsx";
import ErrorNote from "../../components/ui/ErrorNote.jsx";
import NeedsAction from "../../components/ui/NeedsAction.jsx";
import PageHeader from "../../components/ui/PageHeader.jsx";
import Panel from "../../components/ui/Panel.jsx";
import {
    LoadingBlocks,
    Skeleton,
    TileSkeletons,
} from "../../components/ui/Skeleton.jsx";
import { itemCount, sentenceList } from "../../components/ui/format.js";
import { statusFor } from "../../components/ui/status.js";
import { tileStrip } from "../../components/ui/styles.js";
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

// What the centre has to do next, from the stock and records it already has.
function centreActions(stock, records, navigate) {
    const low = stock.filter((s) => s.available <= 5);
    const waiting = records.filter((d) => d.status === "Reserved").length;
    const returns = records.filter(
        (d) => d.status === "Return Pending" && d.returnStatus === "Pending",
    ).length;
    const openPickups = {
        label: "Open pickups",
        onClick: () => navigate("Pickups"),
    };

    return [
        waiting > 0 && {
            id: "waiting",
            text:
                waiting === 1
                    ? "1 pickup is claimed but not collected yet. Keep it ready."
                    : `${waiting} pickups are claimed but not collected yet. Keep them ready.`,
            action: openPickups,
        },
        returns > 0 && {
            id: "returns",
            text:
                returns === 1
                    ? "1 return needs to be checked in before it counts as stock."
                    : `${returns} returns need to be checked in before they count as stock.`,
            action: openPickups,
        },
        low.length > 0 && {
            id: "low",
            text: `Running low: ${sentenceList(low.map((s) => `${s.item.toLowerCase()} (${s.available} left)`))}.`,
            action: {
                label: "Open inventory",
                onClick: () => navigate("Inventory"),
            },
        },
    ].filter(Boolean);
}

function recordText(d) {
    const load = itemCount(
        d.quantity || d.originalQuantity || d.expected,
        d.itemType,
        d.itemName,
    );
    const shelter = d.shelterName || "a shelter";

    switch (d.status) {
        case "Expected":
            return `${load} expected from ${d.donor}`;
        case "Walk-in":
            return `${load} counted in from a walk-in donor`;
        case "Received":
            return `${load} received from ${d.donor}`;
        case "Correction":
            return `Stock corrected by ${load}`;
        case "Reserved":
            return `${load} reserved for ${shelter}, ${d.volunteer} collects`;
        case "Outgoing":
            return `${d.volunteer} collected ${load} for ${shelter}`;
        case "Delivered":
            return `${d.volunteer} delivered ${load} to ${shelter}`;
        case "Return Pending":
            return `${d.volunteer} is returning ${load}`;
        default:
            return `${load}: ${statusFor(d.status).label.toLowerCase()}`;
    }
}

const stockColumns = [
    { label: "Item" },
    { label: "On hand", numeric: true },
    { label: "Reserved", numeric: true },
    { label: "Available", numeric: true },
];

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
        if (error) return <ErrorNote onRetry={reload}>{error}</ErrorNote>;
        if (loading)
            return (
                <LoadingBlocks label="Loading inventory…" className="space-y-6">
                    {overview && (
                        <TileSkeletons
                            count={3}
                            className={tileStrip + "grid-cols-3"}
                        />
                    )}
                    <Skeleton className="h-96 rounded-panel" />
                </LoadingBlocks>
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
                        <h2 className="text-xl">Low stock</h2>
                        <StockAlerts stock={stock} />
                    </>
                );
            default:
                return null;
        }
    }
    const showOverview = overview && !form && !loading && !error;

    return (
        <AppShell
            bar={<DashboardNavbar navigate={navigate} busy={busy} />}
            nav={
                <Sidebar page={page} navigate={navigate} busy={busy} logout={logout} />
            }
            header={
                <PageHeader
                    scene="collectionCentre"
                    title={overview ? centre : headings[page].title}
                    description={headings[page].description}
                    source={records}
                    live={!loading && !error}
                    onRefresh={form ? undefined : reload}
                    refreshDisabled={busy}
                />
            }
        >
            {showOverview && (
                <NeedsAction items={centreActions(stock, records, navigate)} />
            )}
            {!form && !loading && !error && (overview || page === "Inventory") && (
                <StockSummary stock={stock} />
            )}
            {renderPanel()}
            {showOverview && (
                <div className="grid items-start gap-6 xl:grid-cols-2">
                    <Panel
                        title="Stock"
                        action={
                            <Button
                                type="button"
                                variant="quiet"
                                className="-mr-2"
                                onClick={() => navigate("Inventory")}
                            >
                                Open inventory
                            </Button>
                        }
                    >
                        <DataTable
                            compact
                            columns={stockColumns}
                            rows={stock.map((s) => ({
                                key: s.itemType,
                                cells: [
                                    s.item,
                                    s.available + s.reserved,
                                    s.reserved,
                                    <strong
                                        key="available"
                                        className={s.available <= 5 ? "text-brick" : ""}
                                    >
                                        {s.available}
                                    </strong>,
                                ],
                            }))}
                        />
                    </Panel>
                    <ActivityList
                        items={records.map((d) => ({
                            id: d.id,
                            at: d.updatedAt,
                            text: recordText(d),
                        }))}
                    />
                </div>
            )}
        </AppShell>
    );
}
