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
import AppShell from "../../components/ui/AppShell.jsx";
import PageHeader from "../../components/ui/PageHeader.jsx";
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
    const headings = {
        Dashboard: [
            `Welcome, ${user.name}`,
            "Your upcoming donations are listed below.",
        ],
        "Donate Items": [
            "Choose a donation mode",
            "Bring items to a centre, or ask a volunteer to collect them.",
        ],
        "Collection Centres": [
            "Collection centres",
            "Where you can drop off blankets and woollens.",
        ],
        Schedule: [
            choice?.mode === "Home pickup"
                ? "Request home pickup"
                : "Schedule drop-off",
            "Tell the centre what is coming and when.",
        ],
        "My Donations": [
            "My donations",
            "Donations you have scheduled but not handed over yet.",
        ],
        "Donation History": [
            "Donation history",
            "Donations that are completed or cancelled.",
        ],
        Notifications: ["Notifications", "Changes to your donations."],
    };
    const [title, description] = headings[page];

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
        <AppShell
            bar={<DonorNavbar go={go} busy={busy} />}
            nav={
                <DonorSidebar
                    page={page === "Schedule" ? "Donate Items" : page}
                    go={go}
                    logout={logout}
                    busy={busy}
                />
            }
        >
            <PageHeader
                title={title}
                description={description}
                source={rows}
                live={!loading && !error}
                onRefresh={refresh}
                refreshDisabled={loading || centresLoading || busy}
            />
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
        </AppShell>
    );
}
