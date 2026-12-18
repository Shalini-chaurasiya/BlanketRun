import { useState } from "react";
import { Package, Truck, CheckCircle } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import useRequirements from "../../hooks/useRequirements.js";
import useLiveRefresh from "../../hooks/useLiveRefresh.js";
import NotificationPanel from "../../components/notifications/NotificationPanel.jsx";
import AppShell from "../../components/ui/AppShell.jsx";
import PageHeader from "../../components/ui/PageHeader.jsx";
import ShelterNavbar from "../../components/shelter/ShelterNavbar.jsx";
import ShelterSidebar from "../../components/shelter/ShelterSidebar.jsx";
import RequirementCard from "../../components/shelter/RequirementCard.jsx";
import MyRequirements from "./MyRequirements.jsx";
import RequirementForm from "./RequirementForm.jsx";
import IncomingDeliveries from "./IncomingDeliveries.jsx";
import DeliveryHistory from "./DeliveryHistory.jsx";
import ShelterNotifications from "./ShelterNotifications.jsx";

// What each page is called and what it is for.
const headings = {
    Dashboard: {
        description:
            "What you asked for, what is on the way and what has arrived. Cancelled needs are left out.",
    },
    "My Requirements": {
        title: "My requirements",
        description: "Everything you have asked for, including cancelled needs.",
    },
    "Create Requirement": {
        title: "Create requirement",
        description: "Volunteers see it as soon as a centre has the items.",
    },
    "Edit Remaining Need": {
        title: "Edit remaining need",
        description:
            "If your need changes, volunteers already on the way are told.",
    },
    "Incoming Deliveries": {
        title: "Incoming deliveries",
        description: "Count each delivery when it arrives, then confirm it.",
    },
    "Delivery History": {
        title: "Delivery history",
        description: "Deliveries you have confirmed.",
    },
    Notifications: {
        title: "Notifications",
        description: "Changes to your needs and deliveries.",
    },
};

export default function ShelterDashboard() {
    const { user, logout } = useAuth();
    return <Workspace key={user.userId} user={user} logout={logout} />;
}
function Workspace({ user, logout }) {
    const [page, setPage] = useState("Dashboard");
    const [id, setId] = useState(null);
    const { requests, loading, error, busy, refresh, sync, save } =
        useRequirements();
    // A reload would reset an open edit form, so wait until it closes.
    useLiveRefresh(sync, {
        paused: busy || (page === "Edit Remaining Need" && Boolean(id)),
    });
    function go(next, key = null) {
        setPage(next);
        setId(key);
    }
    const active = requests.filter((r) => !r.cancelled);
    const editable = active.filter((r) => r.status !== "Fulfilled");
    const selected = editable.find((r) => r.requestId === id);
    const deliveries = requests.flatMap((r) =>
        r.deliveries.map((d) => ({
            ...d,
            requestId: r.requestId,
            version: r.version,
            itemType: r.itemType,
        })),
    );
    const incoming = deliveries.filter((d) => !["Cancelled", "Confirmed"].includes(d.status));
    const sum = (key) => active.reduce((n, r) => n + r[key], 0);
    const props = { go, busy, save };
    function content() {
        if (error) return <p role="alert">{error}</p>;
        if (loading) return <p role="status">Loading requirements…</p>;
        switch (page) {
            case "Dashboard":
                return (
                    <>
                        <section className="grid grid-cols-3 gap-1 sm:gap-4 bg-white border border-stone-200 p-2 sm:p-4 rounded-2xl">
                            <RequirementCard
                                title="Requested"
                                icon={Package}
                                value={sum("requiredQuantity")}
                            />
                            <RequirementCard
                                title="Incoming"
                                icon={Truck}
                                value={sum("reservedQuantity")}
                            />
                            <RequirementCard
                                title="Received"
                                icon={CheckCircle}
                                value={sum("receivedQuantity")}
                            />
                        </section>
                        <MyRequirements rows={active} overview {...props} />
                    </>
                );
            case "My Requirements":
                return <MyRequirements rows={requests} {...props} />;
            case "Create Requirement":
                return <RequirementForm key="new" {...props} />;
            case "Edit Remaining Need":
                return selected ? (
                    <RequirementForm
                        key={selected.requestId + selected.version}
                        row={selected}
                        {...props}
                    />
                ) : (
                    <MyRequirements rows={editable} {...props} />
                );
            case "Incoming Deliveries":
                return <IncomingDeliveries deliveries={incoming} {...props} />;
            case "Delivery History":
                return (
                    <DeliveryHistory
                        deliveries={deliveries.filter((d) => d.status === "Confirmed")}
                    />
                );
            case "Notifications":
                return (
                    <>
                        <NotificationPanel go={go} />
                        <h2 className="text-xl font-bold">Needs attention</h2>
                        <ShelterNotifications
                            rows={requests}
                            incoming={incoming}
                            go={go}
                        />
                    </>
                );
        }
    }
    const showRefresh =
        (!page.includes("Requirement") && !id) ||
        Boolean(error) ||
        page === "My Requirements";

    return (
        <AppShell
            bar={<ShelterNavbar go={go} busy={busy} />}
            nav={<ShelterSidebar page={page} logout={logout} go={go} busy={busy} />}
        >
            <PageHeader
                title={
                    page === "Dashboard"
                        ? user.profile?.shelterName || user.name
                        : headings[page].title
                }
                description={headings[page].description}
                source={requests}
                live={!loading && !error}
                onRefresh={showRefresh ? refresh : undefined}
                refreshDisabled={busy || loading}
            />
                    {requests.some((r) => r.excessQuantity > 0) && (
                        <button
                            className="rounded-xl bg-amber-100 p-3"
                            onClick={() => go("Notifications")}
                        >
                            Incoming items need reassignment. View alerts
                        </button>
                    )}
                    {content()}
        </AppShell>
    );
}
