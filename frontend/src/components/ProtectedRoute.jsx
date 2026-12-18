import { Navigate } from "react-router-dom";

import {
    RefreshCw,
    AlertCircle
} from "lucide-react";

import { useAuth } from "../context/AuthContext.jsx";

import Button from "./ui/Button.jsx";


// ================= DASHBOARD ROUTES =================

const dashboardRoutes = {

    donor: "/donor/dashboard",

    volunteer: "/volunteer/dashboard",

    collectionCentre: "/centre/dashboard",

    shelter: "/shelter/dashboard"
};


// ================= PROTECTED ROUTE =================

const ProtectedRoute = ({
    children,
    allowedRoles = [],
    step = "dashboard"
}) => {

    const {
        user,
        loading,
        authError,
        fetchUser,
        logout
    } = useAuth();


    // ================= LOADING =================

    if (loading) {

        return (

            <div
                role="status"
                className="night-sky flex min-h-dvh flex-col items-center justify-center gap-5 text-paper"
            >

                <div
                    aria-hidden="true"
                    className="size-12 animate-spin rounded-full border-4 border-marigold border-t-transparent motion-reduce:animate-none"
                />

                <p className="font-medium">
                    Loading your account…
                </p>

            </div>
        );
    }


    // ================= NETWORK ERROR =================

    if (authError) {

        return (

            <div className="night-sky flex min-h-dvh items-center justify-center px-5">

                <div
                    role="alert"
                    className="w-full max-w-md rounded-docket bg-paper p-6 sm:p-8"
                >

                    <AlertCircle
                        size={32}
                        aria-hidden="true"
                        className="text-brick"
                    />

                    <h1 className="mt-4 text-2xl">
                        Your account did not load
                    </h1>

                    <p className="mt-2 text-slate">
                        {authError}
                    </p>

                    <div className="mt-6 flex flex-wrap gap-3">

                        <Button
                            type="button"
                            icon={RefreshCw}
                            onClick={fetchUser}
                        >
                            Try again
                        </Button>

                        <Button
                            type="button"
                            variant="quiet"
                            onClick={logout}
                        >
                            Return to log in
                        </Button>

                    </div>

                </div>

            </div>
        );
    }


    // ================= NOT AUTHENTICATED =================

    if (!user) {

        return (
            <Navigate
                to="/select-role"
                replace
            />
        );
    }


    // ================= ROLE NOT SELECTED =================

    if (!user.role) {

        if (step === "role") {
            return children;
        }

        return (
            <Navigate
                to="/select-role"
                replace
            />
        );
    }


    // ================= INVALID ROLE =================

    if (!Object.hasOwn(dashboardRoutes, user.role)) {

        return (
            <Navigate
                to="/"
                replace
            />
        );
    }


    const dashboard = dashboardRoutes[user.role];


    // ================= PROFILE INCOMPLETE =================

    if (!user.isProfileComplete) {

        if (step === "profile") {
            return children;
        }

        return (
            <Navigate
                to="/complete-profile"
                replace
            />
        );
    }


    // ================= PROFILE ALREADY COMPLETED =================

    if (step === "profile" || step === "role") {

        return (
            <Navigate
                to={dashboard}
                replace
            />
        );
    }


    // ================= ROLE AUTHORIZATION =================

    if (
        allowedRoles.length > 0 &&
        !allowedRoles.includes(user.role)
    ) {

        return (
            <Navigate
                to={dashboard}
                replace
            />
        );
    }


    // ================= AUTHORIZED ACCESS =================

    return children;
};


export default ProtectedRoute;