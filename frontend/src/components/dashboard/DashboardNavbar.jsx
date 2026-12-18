import RoleBar from "../ui/RoleBar.jsx";

export default function DashboardNavbar({ navigate, busy }) {
    return <RoleBar role="Collection centre" go={navigate} busy={busy} />;
}
