import {
    Routes,
    Route,
    Navigate,
    useSearchParams
} from "react-router-dom";

import { Toaster } from "react-hot-toast";


// ================= PUBLIC PAGES =================

import Home from "./pages/Home.jsx";


// ================= AUTHENTICATION PAGES =================

import Login from "./pages/auth/Login.jsx";
import Register from "./pages/auth/Register.jsx";
import RoleSelection from "./pages/auth/RoleSelection.jsx";
import ForgotPassword from "./pages/auth/ForgotPassword.jsx";
import ResetPassword from "./pages/auth/ResetPassword.jsx";


// ================= PROFILE PAGES =================

import CompleteProfile from "./pages/auth/CompleteProfile.jsx";
import MyProfile from "./pages/profile/MyProfile.jsx";
import EditProfile from "./pages/profile/EditProfile.jsx";


// ================= DONOR PAGES =================

import DonorDashboard from "./pages/donor/DonorDashboard.jsx";


// ================= VOLUNTEER PAGES =================

import VolunteerDashboard from "./pages/volunteer/VolunteerDashboard.jsx";


// ================= COLLECTION CENTRE PAGES =================

import CentreDashboard from "./pages/center/CentreDashboard.jsx";


// ================= SHELTER PAGES =================

import ShelterDashboard from "./pages/shelter/ShelterDashboard.jsx";


// ================= PROTECTED ROUTE =================

import ProtectedRoute from "./components/ProtectedRoute.jsx";


// ================= NOTIFICATIONS =================

import NotificationProvider from "./context/NotificationContext.jsx";


// ================= VALID ROLES =================

const validRoles = new Set([
    "donor",
    "volunteer",
    "collectionCentre",
    "shelter"
]);


// ================= ROLE SELECTION VALIDATION =================

const RequireRoleChoice = ({ children }) => {

    const [searchParams] = useSearchParams();

    const role = searchParams.get("role");

    return validRoles.has(role)
        ? children
        : <Navigate to="/select-role" replace />;
};


// ================= DASHBOARD ROUTE =================

// Notifications are only polled while a dashboard is open.

const DashboardRoute = ({ role, children }) => (
    <ProtectedRoute allowedRoles={[role]}>
        <NotificationProvider>
            {children}
        </NotificationProvider>
    </ProtectedRoute>
);


// ================= PASSWORD RESET HANDLING =================

const HomeOrResetPassword = () => {

    const [searchParams] = useSearchParams();

    return searchParams.get("reset-password") === "1"
        ? <ResetPassword />
        : <Home />;
};


// ================= MAIN APPLICATION =================

const App = () => {

    return (
        <>
            {/* ================= TOAST NOTIFICATIONS ================= */}

            <Toaster
                position="top-right"
                toastOptions={{
                    duration: 3000,
                    style: {
                        background: "var(--color-night)",
                        color: "var(--color-paper)",
                        borderRadius: "var(--radius-panel)",
                        fontWeight: 500
                    },
                    success: {
                        iconTheme: { primary: "#ffc24a", secondary: "#101d38" }
                    },
                    error: {
                        iconTheme: { primary: "#f0917f", secondary: "#101d38" }
                    }
                }}
            />

            <Routes>

                {/* ================= HOME ================= */}

                <Route
                    path="/"
                    element={<HomeOrResetPassword />}
                />


                {/* ================= ROLE SELECTION ================= */}

                <Route
                    path="/select-role"
                    element={<RoleSelection />}
                />


                {/* ================= REGISTER ================= */}

                <Route
                    path="/register"
                    element={
                        <RequireRoleChoice>
                            <Register />
                        </RequireRoleChoice>
                    }
                />


                {/* ================= LOGIN ================= */}

                <Route
                    path="/login"
                    element={
                        <RequireRoleChoice>
                            <Login />
                        </RequireRoleChoice>
                    }
                />


                {/* ================= FORGOT PASSWORD ================= */}

                <Route
                    path="/forgot-password"
                    element={<ForgotPassword />}
                />


                {/* ================= RESET PASSWORD ================= */}

                <Route
                    path="/reset-password"
                    element={<ResetPassword />}
                />


                {/* ================= COMPLETE PROFILE ================= */}

                <Route
                    path="/complete-profile"
                    element={
                        <ProtectedRoute step="profile">
                            <CompleteProfile />
                        </ProtectedRoute>
                    }
                />


                {/* ================= MY PROFILE ================= */}

                <Route
                    path="/profile"
                    element={
                        <ProtectedRoute>
                            <MyProfile />
                        </ProtectedRoute>
                    }
                />


                {/* ================= EDIT PROFILE ================= */}

                <Route
                    path="/profile/edit"
                    element={
                        <ProtectedRoute>
                            <EditProfile />
                        </ProtectedRoute>
                    }
                />


                {/* ================= DONOR DASHBOARD ================= */}

                <Route
                    path="/donor/dashboard"
                    element={
                        <DashboardRoute role="donor">
                            <DonorDashboard />
                        </DashboardRoute>
                    }
                />


                {/* ================= VOLUNTEER DASHBOARD ================= */}

                <Route
                    path="/volunteer/dashboard"
                    element={
                        <DashboardRoute role="volunteer">
                            <VolunteerDashboard />
                        </DashboardRoute>
                    }
                />


                {/* ================= COLLECTION CENTRE DASHBOARD ================= */}

                <Route
                    path="/centre/dashboard"
                    element={
                        <DashboardRoute role="collectionCentre">
                            <CentreDashboard />
                        </DashboardRoute>
                    }
                />


                {/* ================= SHELTER DASHBOARD ================= */}

                <Route
                    path="/shelter/dashboard"
                    element={
                        <DashboardRoute role="shelter">
                            <ShelterDashboard />
                        </DashboardRoute>
                    }
                />


                {/* ================= UNKNOWN ROUTES ================= */}

                <Route
                    path="*"
                    element={<Navigate to="/" replace />}
                />

            </Routes>
        </>
    );
};

export default App;