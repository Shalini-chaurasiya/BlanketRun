import {
    Bell,
    ClipboardList,
    History,
    House,
    LayoutDashboard,
    Package,
    Truck,
} from "lucide-react";
import RoleNav from "../ui/RoleNav.jsx";

// `page` is the value the hooks and notifications use. Do not rename it.
const groups = [
    [
        { page: "Dashboard", label: "Dashboard", icon: LayoutDashboard },
        {
            page: "Available Pickups",
            label: "Available pickups",
            short: "Available",
            icon: ClipboardList,
        },
        { page: "Home Pickups", label: "Home pickups", icon: House },
        { page: "My Pickups", label: "My pickups", icon: Package },
        {
            page: "Active Deliveries",
            label: "Active deliveries",
            short: "In transit",
            icon: Truck,
        },
    ],
    [
        { page: "Delivery History", label: "Delivery history", icon: History },
        { page: "Notifications", label: "Notifications", icon: Bell },
    ],
];

const tabs = ["Dashboard", "Available Pickups", "My Pickups", "Active Deliveries"];

export default function VolunteerSidebar({ page, go, logout, busy }) {
    return (
        <RoleNav
            label="Volunteer"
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
