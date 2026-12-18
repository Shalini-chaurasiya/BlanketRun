import {
    Bell,
    Clock,
    Gift,
    History,
    LayoutDashboard,
    MapPin,
} from "lucide-react";
import RoleNav from "../ui/RoleNav.jsx";

// `page` is the value the hooks and notifications use. Do not rename it.
const groups = [
    [
        { page: "Dashboard", label: "Dashboard", icon: LayoutDashboard },
        { page: "Donate Items", label: "Donate items", short: "Donate", icon: Gift },
        {
            page: "Collection Centres",
            label: "Collection centres",
            short: "Centres",
            icon: MapPin,
        },
        {
            page: "My Donations",
            label: "My donations",
            short: "Scheduled",
            icon: Clock,
        },
    ],
    [
        { page: "Donation History", label: "Donation history", icon: History },
        { page: "Notifications", label: "Notifications", icon: Bell },
    ],
];

const tabs = ["Dashboard", "Donate Items", "Collection Centres", "My Donations"];

export default function DonorSidebar({ page, go, logout, busy }) {
    return (
        <RoleNav
            label="Donor"
            groups={groups}
            tabs={tabs}
            page={page}
            go={go}
            busy={busy}
            logout={logout}
            logoutDisabled={busy}
        />
    );
}
