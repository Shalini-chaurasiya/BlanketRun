import {
    CalendarDays,
    CircleCheck,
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
import Button from "../../components/ui/Button.jsx";
import ErrorNote from "../../components/ui/ErrorNote.jsx";
import PageHeader from "../../components/ui/PageHeader.jsx";
import {
    LoadingBlocks,
    Skeleton,
    TileSkeletons,
} from "../../components/ui/Skeleton.jsx";
import StatTile from "../../components/ui/StatTile.jsx";
import { tileStrip } from "../../components/ui/styles.js";
import DonorNavbar from "../../components/donor/DonorNavbar.jsx";
import DonorSidebar from "../../components/donor/DonorSidebar.jsx";
import DonationList from "../../components/donor/DonationList.jsx";
import CollectionCentres from "./CollectionCentres.jsx";
import DonateItems from "./DonateItems.jsx";
import ScheduleDonation from "./ScheduleDonation.jsx";

const tileRow = tileStrip + "grid-cols-2 sm:grid-cols-5";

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
                        go={go}
                    />
                );
            case "Donation History":
                return (
                    <DonationList
                        rows={rows.filter((r) => r.status !== "Scheduled")}
                        go={go}
                    />
                );
            case "Notifications":
                return <NotificationPanel go={go} />;
            default:
                return (
                    <>
                        <div className={tileRow}>
                            {[
                                {
                                    label: "Total donations",
                                    value: stats.totalDonations,
                                    icon: ClipboardList,
                                    page: "Donation History",
                                },
                                {
                                    label: "Scheduled",
                                    value: stats.scheduledDonations,
                                    icon: CalendarDays,
                                    page: "My Donations",
                                },
                                {
                                    label: "Completed",
                                    value: stats.completedDonations,
                                    icon: CircleCheck,
                                    page: "Donation History",
                                },
                                {
                                    label: "Upcoming pickups",
                                    value: stats.upcomingPickups,
                                    icon: Truck,
                                    page: "My Donations",
                                },
                                {
                                    label: "Items donated",
                                    value: stats.totalItemsDonated,
                                    icon: Layers,
                                    page: "Donation History",
                                },
                            ].map(({ label, value, icon, page: targetPage }) => (
                                <StatTile
                                    key={label}
                                    label={label}
                                    value={value}
                                    icon={icon}
                                    className="max-sm:last:col-span-2"
                                    onClick={() => go(targetPage)}
                                />
                            ))}
                        </div>
                        <section className="space-y-4">
                            <h2 className="text-xl">Recent donations</h2>
                            <DonationList rows={rows.slice(0, 4)} go={go} />
                        </section>
                    </>
                );
        }
    }

    const showsDonations = ![
        "Collection Centres",
        "Schedule",
        "Notifications",
    ].includes(page);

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
            header={
                <PageHeader
                    scene="donor"
                    action={
                        page === "Dashboard" && (
                            <Button
                                type="button"
                                variant="claim"
                                icon={Plus}
                                onClick={() => go("Donate Items")}
                            >
                                Donate items
                            </Button>
                        )
                    }
                    title={title}
                    description={description}
                    source={rows}
                    live={!loading && !error}
                    onRefresh={refresh}
                    refreshDisabled={loading || centresLoading || busy}
                />
            }
        >
            {error && <ErrorNote>{error}</ErrorNote>}
            {showsDonations && loading ? (
                <LoadingBlocks label="Loading your donations…" className="space-y-6">
                    {page === "Dashboard" && (
                        <TileSkeletons count={5} className={tileRow} />
                    )}
                    <Skeleton className="h-80 rounded-panel" />
                </LoadingBlocks>
            ) : (
                content()
            )}
        </AppShell>
    );
}
