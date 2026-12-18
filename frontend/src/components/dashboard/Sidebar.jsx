import {
    Bell,
    Box,
    CirclePlus,
    History,
    Layers,
    LayoutDashboard,
    Truck,
} from "lucide-react";
import RoleNav from "../ui/RoleNav.jsx";

// `page` is the value the hooks and notifications use. Do not rename it.
const groups = [
    [
        {
            page: "Collection",
            label: "Dashboard",
            icon: LayoutDashboard,
        },
        { page: "Donations", label: "Donations", icon: Box },
        { page: "Inventory", label: "Inventory", short: "Stock", icon: Layers },
        {
            page: "Add Donation",
            label: "Add donation",
            icon: CirclePlus,
        },
        { page: "Pickups", label: "Pickups", icon: Truck },
    ],
    [
        { page: "History", label: "History", icon: History },
        { page: "Notifications", label: "Notifications", icon: Bell },
    ],
];

const tabs = ["Collection", "Donations", "Inventory", "Pickups"];

export default function Sidebar({ page, navigate, busy, logout }) {
    return (
        <RoleNav
            label="Collection centre"
            groups={groups}
            tabs={tabs}
            page={page}
            go={navigate}
            busy={busy}
            logout={logout}
            home
        />
    );
}
