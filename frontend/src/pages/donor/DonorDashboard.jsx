import {
    CalendarDays,
    CheckCircle2,
    ClipboardList,
    Layers,
    Plus,
    Truck,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import useDonations from "../../hooks/useDonations.js";
import useLiveRefresh from "../../hooks/useLiveRefresh.js";
import NotificationPanel from "../../components/notifications/NotificationPanel.jsx";
import DonorNavbar from "../../components/donor/DonorNavbar.jsx";
import DonorSidebar from "../../components/donor/DonorSidebar.jsx";
import DonationList from "../../components/donor/DonationList.jsx";
import { action, panel } from "../../components/dashboard/dashboardStyles.js";
import CollectionCentres from "./CollectionCentres.jsx";
import DonateItems from "./DonateItems.jsx";
import ScheduleDonation from "./ScheduleDonation.jsx";

export default function DonorDashboard() {
    const { user, logout } = useAuth();
    return <Workspace key={user.userId} user={user} logout={logout} />;
}

function Workspace({ user, logout }) {
    const {
        rows,
        stats,
        centres,
        page,
        go,
        add,
        cancel,
        choice,
        choose,
        loading,
        centresLoading,
        error,
        centresError,
        busy,
        refresh,
        sync,
    } = useDonations();
    useLiveRefresh(sync, { paused: busy });
    const titles = {
        Dashboard: "Donor dashboard",
        "Donate Items": "Choose a donation mode",
        Schedule: choice?.mode === "Home pickup" ? "Request home pickup" : "Schedule drop-off"
    };

    function content() {
        switch (page) {
            case "Donate Items": return <DonateItems go={go} choose={choose} />;
            case "Collection Centres":
                return (
                    <CollectionCentres
                        centres={centres}
                        loading={centresLoading}
                        error={centresError}
                        retry={refresh}
                        choose={choose}
                    />
                );
            case "Schedule":
                return (
                    <ScheduleDonation
                        choice={choice}
                        centres={centres}
                        centresLoading={centresLoading}
                        centresError={centresError}
                        refresh={refresh}
                        add={add}
                        busy={busy}
                        go={go}
                    />
                );
            case "My Donations":
                return (
                    <DonationList
                        rows={rows.filter(r => r.status === "Scheduled")}
                        cancel={cancel}
                        busy={busy}
                    />
                );
            case "Donation History": return <DonationList rows={rows.filter(r => r.status !== "Scheduled")} />;
            case "Notifications":
                return <NotificationPanel go={go} />;
            default: return (
                <>
                    <p>Welcome, {user.name}. Your upcoming donations are listed below.</p>
                    <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
                        {[
                            {
                                label: "Total donations",
                                value: stats.totalDonations,
                                icon: ClipboardList,
                                page: "Donation History",
                                color: "bg-[#e0f1d1]",
                            },
                            {
                                label: "Scheduled donations",
                                value: stats.scheduledDonations,
                                icon: CalendarDays,
                                page: "My Donations",
                                color: "bg-[#ffedbe]",
                            },
                            {
                                label: "Completed donations",
                                value: stats.completedDonations,
                                icon: CheckCircle2,
                                page: "Donation History",
                                color: "bg-[#e0f1d1]",
                            },
                            {
                                label: "Upcoming pickups",
                                value: stats.upcomingPickups,
                                icon: Truck,
                                page: "My Donations",
                                color: "bg-[#ffedbe]",
                            },
                            {
                                label: "Items donated",
                                value: stats.totalItemsDonated,
                                icon: Layers,
                                page: "Donation History",
                                color: "bg-[#e0f1d1]",
                            },
                        ].map(({ label, value, icon: Icon, page: targetPage, color }) => (
                            <button
                                key={label}
                                onClick={() => go(targetPage)}
                                className={`text-left flex items-center gap-5 rounded-2xl p-6 ${color}`}
                            >
                                <Icon size={38} />
                                <span>
                                    <strong className="block text-3xl">{value}</strong>
                                    {label}
                                </span>
                            </button>
                        ))}
                    </div>
                    <div className="grid sm:grid-cols-2 gap-4">
                        <button className={action} onClick={() => go("Donate Items")}><Plus /> Donate items</button>
                    </div>
                    <h2 className="text-xl font-bold">Recent donations</h2>
                    <DonationList rows={rows.slice(0, 4)} />
                </>
            );
        }
    }

    return (
        <div className="min-h-screen bg-[#faf8f1] text-[#073e30]">
            <DonorNavbar go={go} busy={busy} />
            <div className="flex flex-col lg:flex-row min-h-[calc(100vh-5rem)]">
                <DonorSidebar
                    page={page === "Schedule" ? "Donate Items" : page}
                    go={go}
                    logout={logout}
                    busy={busy}
                />
                <main className="flex-1 min-w-0 p-5 lg:p-9 space-y-5 max-w-5xl mx-auto w-full">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <h1 className="text-3xl font-bold">{titles[page] || page}</h1>
                        <button
                            className="underline"
                            disabled={loading || centresLoading || busy}
                            onClick={refresh}
                        >
                            Refresh
                        </button>
                    </div>
                    {error && (
                        <p role="alert" className={panel}>
                            {error}
                        </p>
                    )}
                    {page !== "Collection Centres" &&
                        page !== "Schedule" &&
                        page !== "Notifications" &&
                        loading ? (
                        <p role="status">Loading your donations…</p>
                    ) : (
                        content()
                    )}
                </main>
            </div>
        </div>
    );
}
