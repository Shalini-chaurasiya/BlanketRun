import { useState } from "react";
import { Package, Truck, CheckCircle } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import useRequirements from "../../hooks/useRequirements.js";
import useLiveRefresh from "../../hooks/useLiveRefresh.js";
import NotificationPanel from "../../components/notifications/NotificationPanel.jsx";
import ShelterNavbar from "../../components/shelter/ShelterNavbar.jsx";
import ShelterSidebar from "../../components/shelter/ShelterSidebar.jsx";
import RequirementCard from "../../components/shelter/RequirementCard.jsx";
import MyRequirements from "./MyRequirements.jsx";
import RequirementForm from "./RequirementForm.jsx";
import IncomingDeliveries from "./IncomingDeliveries.jsx";
import DeliveryHistory from "./DeliveryHistory.jsx";
import ShelterNotifications from "./ShelterNotifications.jsx";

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
    return (
        <div className="flex h-dvh flex-col overflow-hidden bg-[#faf7f1] text-[#10241e]">
            <ShelterNavbar go={go} busy={busy} />
            <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
                <ShelterSidebar page={page} logout={logout} go={go} busy={busy} />
                <main className="min-h-0 min-w-0 w-full max-w-6xl flex-1 space-y-6 overflow-y-auto overscroll-y-contain p-4 sm:p-8">
                    <div className="flex items-center justify-between gap-3">
                        <h1 className="text-2xl sm:text-4xl font-bold tracking-tight">
                            {page === "Dashboard" ? "Shelter Dashboard" : page}
                        </h1>
                        {((!page.includes("Requirement") && !id) ||
                            error ||
                            page === "My Requirements") && (
                            <button
                                className="underline"
                                disabled={busy || loading}
                                onClick={refresh}
                            >
                                Refresh
                            </button>
                        )}
                    </div>
                    <p className="font-medium">
                        {user.profile?.shelterName || user.name}{" "}
                        {page === "Dashboard" && " · Needs overview (excluding cancellations)"}
                    </p>
                    {requests.some((r) => r.excessQuantity > 0) && (
                        <button
                            className="rounded-xl bg-amber-100 p-3"
                            onClick={() => go("Notifications")}
                        >
                            Incoming items need reassignment. View alerts
                        </button>
                    )}
                    {content()}
                </main>
            </div>
        </div>
    );
}
