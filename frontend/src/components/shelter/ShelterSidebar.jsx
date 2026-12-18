import {
    Bell,
    ClipboardList,
    History,
    LayoutDashboard,
    Package,
    SquarePlus,
    Truck,
} from "lucide-react";
import RoleNav from "../ui/RoleNav.jsx";

// `page` is the value the dashboard and notifications use. Do not rename it.
const groups = [
    [
        { page: "Dashboard", label: "Dashboard", icon: LayoutDashboard },
        {
            page: "My Requirements",
            label: "My requirements",
            short: "Needs",
            icon: ClipboardList,
        },
        {
            page: "Create Requirement",
            label: "Create requirement",
            short: "Add need",
            icon: SquarePlus,
        },
        {
            page: "Edit Remaining Need",
            label: "Edit remaining need",
            icon: Package,
        },
        {
            page: "Incoming Deliveries",
            label: "Incoming deliveries",
            short: "Incoming",
            icon: Truck,
        },
    ],
    [
        { page: "Delivery History", label: "Delivery history", icon: History },
        { page: "Notifications", label: "Notifications", icon: Bell },
    ],
];

const tabs = [
    "Dashboard",
    "My Requirements",
    "Create Requirement",
    "Incoming Deliveries",
];

export default function ShelterSidebar({ page, go, logout, busy }) {
    return (
        <RoleNav
            label="Shelter"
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
