import { Navigate } from "react-router-dom";

import {
    RefreshCw,
    AlertCircle
} from "lucide-react";

import { useAuth } from "../context/AuthContext.jsx";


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

            <div className="min-h-screen flex flex-col items-center justify-center bg-cream gap-5">

                <div className="h-12 w-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />

                <p className="text-primary font-medium text-sm">
                    Loading your account...
                </p>

            </div>
        );
    }


    // ================= NETWORK ERROR =================

    if (authError) {

        return (

            <div className="min-h-screen flex items-center justify-center bg-cream px-5">

                <div className="bg-white rounded-3xl shadow-lg p-8 max-w-md w-full text-center">

                    <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-5">

                        <AlertCircle
                            size={32}
                            className="text-red-500"
                        />

                    </div>

                    <h2 className="text-2xl font-bold text-primary mb-3">
                        Something went wrong
                    </h2>

                    <p className="text-gray-500 mb-6">
                        {authError}
                    </p>

                    <button
                        type="button"
                        onClick={fetchUser}
                        className="w-full flex items-center justify-center gap-2 bg-primary text-white py-3 rounded-xl font-semibold hover:bg-secondary transition cursor-pointer"
                    >

                        <RefreshCw size={18} />

                        Try Again

                    </button>

                    <button
                        type="button"
                        onClick={logout}
                        className="mt-4 text-primary font-medium hover:underline cursor-pointer"
                    >
                        Return to Login
                    </button>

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