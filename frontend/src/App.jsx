import { lazy, Suspense } from "react";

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


// ================= DONOR DASHBOARD =================

const DonorDashboard = lazy(() =>
    import("./pages/donor/DonorDashboard.jsx")
);


// ================= VOLUNTEER DASHBOARD =================

const VolunteerDashboard = lazy(() =>
    import("./pages/volunteer/VolunteerDashboard.jsx")
);


// ================= COLLECTION CENTRE DASHBOARD =================

const CentreDashboard = lazy(() =>
    import("./pages/center/CentreDashboard.jsx")
);


// ================= SHELTER DASHBOARD =================

const ShelterDashboard = lazy(() =>
    import("./pages/shelter/ShelterDashboard.jsx")
);


// ================= PROTECTED ROUTE =================

import ProtectedRoute from "./components/ProtectedRoute.jsx";


// ================= NOTIFICATION PROVIDER =================

import NotificationProvider from "./context/NotificationContext.jsx";


// ================= VALID ROLES =================

const validRoles = new Set([
    "donor",
    "volunteer",
    "collectionCentre",
    "shelter"
]);


// ================= LOADING SCREEN =================

const LoadingScreen = () => {

    return (

        <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[#faf8f1]">

            <div className="h-12 w-12 border-4 border-[#073e30] border-t-transparent rounded-full animate-spin" />

            <p
                role="status"
                className="text-[#073e30] font-medium"
            >

                Loading Blanket Run...

            </p>

        </div>
    );
};


// ================= ROLE SELECTION VALIDATION =================

const RequireRoleChoice = ({ children }) => {

    const [searchParams] = useSearchParams();

    const role = searchParams.get("role");

    return validRoles.has(role)

        ? children

        : <Navigate to="/select-role" replace />;
};


// ================= DASHBOARD ROUTE =================

// Provides role-based access and notification polling.
// Live tracking is managed inside individual dashboards.

const DashboardRoute = ({
    role,
    children
}) => {

    return (

        <ProtectedRoute allowedRoles={[role]}>

            <NotificationProvider>

                <Suspense fallback={<LoadingScreen />}>

                    {children}

                </Suspense>

            </NotificationProvider>

        </ProtectedRoute>
    );
};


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
                    duration: 3000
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

                {/* Includes physical donations and live pickup tracking */}

                <Route
                    path="/donor/dashboard"
                    element={

                        <DashboardRoute role="donor">

                            <DonorDashboard />

                        </DashboardRoute>
                    }
                />


                {/* ================= VOLUNTEER DASHBOARD ================= */}

                {/* Includes pickups, deliveries and GPS sharing */}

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

                {/* Includes shelter requirements and live delivery tracking */}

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