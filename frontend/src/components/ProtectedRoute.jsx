import { Navigate } from "react-router-dom";

import { useAuth } from "../context/AuthContext.jsx";

const ProtectedRoute = ({
    children,
    allowedRoles = [],
    step = "dashboard"
}) => {

    const { user, loading } = useAuth();

    const dashboardRoutes = {
        donor: "/donor/dashboard",
        volunteer: "/volunteer/dashboard",
        collectionCentre: "/centre/dashboard",
        shelter: "/shelter/dashboard"
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-cream">

                <div className="h-12 w-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />

            </div>
        );
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    if (!user.role) {
        return step === "role"
            ? children
            : <Navigate to="/select-role" replace />;
    }

    if (!user.isProfileComplete) {
        return step === "profile"
            ? children
            : <Navigate to="/complete-profile" replace />;
    }

    const dashboard = dashboardRoutes[user.role];

    if (!dashboard) {
        return <Navigate to="/" replace />;
    }

    if (step !== "dashboard") {
        return <Navigate to={dashboard} replace />;
    }

    if (
        allowedRoles.length > 0 &&
        !allowedRoles.includes(user.role)
    ) {
        return <Navigate to={dashboard} replace />;
    }

    return children;
};

export default ProtectedRoute;