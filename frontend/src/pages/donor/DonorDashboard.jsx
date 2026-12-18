import { Layers, Truck, Plus } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import useDonations from "../../hooks/useDonations.js";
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
    const { rows, page, go, add, cancel, choice, choose } = useDonations();
    const scheduled = rows.filter(r => r.status === "Scheduled");
    const count = scheduled.reduce((sum, r) => sum + r.quantity, 0);
    const titles = {
        Dashboard: "Donor dashboard",
        "Donate Items": "Choose a donation mode",
        Schedule: choice?.mode === "Home pickup" ? "Request home pickup" : "Schedule drop-off"
    };

    function content() {
        switch (page) {
            case "Donate Items": return <DonateItems go={go} choose={choose} />;
            case "Collection Centres": return <CollectionCentres choose={choose} />;
            case "Schedule": return <ScheduleDonation choice={choice} add={add} go={go} />;
            case "My Donations": return <DonationList rows={scheduled} cancel={cancel} />;
            case "Donation History": return <DonationList rows={rows.filter(r => r.status !== "Scheduled")} />;
            case "Notifications":
                return rows.length ? rows.map(r => (
                    <p key={r.id} className={panel}>
                        {r.mode} at {r.centre} · {r.date} · {r.status}
                    </p>
                )) : <p className={panel}>No updates yet.</p>;
            default: return (
                <>
                    <p>Welcome, {user.name}. Your upcoming donations are listed below.</p>
                    <div className="grid sm:grid-cols-2 gap-4">
                        <button onClick={() => go("My Donations")} className="text-left flex items-center gap-5 rounded-2xl bg-[#e0f1d1] p-6">
                            <Layers size={38} /><span><strong className="block text-3xl">{count}</strong>Items pledged</span>
                        </button>
                        <button onClick={() => go("My Donations")} className="text-left flex items-center gap-5 rounded-2xl bg-[#ffedbe] p-6">
                            <Truck size={38} /><span><strong className="block text-3xl">
                                {scheduled.filter(r => r.mode === "Home pickup").length}
                            </strong>Upcoming pickups</span>
                        </button>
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
            <DonorNavbar go={go} />
            <div className="flex flex-col lg:flex-row min-h-[calc(100vh-5rem)]">
                <DonorSidebar page={page === "Schedule" ? "Donate Items" : page} go={go} logout={logout} />
                <main className="flex-1 min-w-0 p-5 lg:p-9 space-y-5 max-w-5xl mx-auto w-full">
                    <p className="text-sm bg-amber-100 text-amber-950 rounded-xl p-3">
                        Demo · Sample centres and hours. Bookings are simulated and clear on refresh.
                    </p>
                    <h1 className="text-3xl font-bold">{titles[page] || page}</h1>
                    {content()}
                </main>
            </div>
        </div>
    );
}
