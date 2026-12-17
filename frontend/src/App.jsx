import {
    Routes,
    Route,
    Navigate,
    useSearchParams
} from "react-router-dom";
import { Toaster } from "react-hot-toast";

// Public Pages
import Home from "./pages/Home.jsx";

// Authentication Pages
import Login from "./pages/auth/Login.jsx";
import Register from "./pages/auth/Register.jsx";
import RoleSelection from "./pages/auth/RoleSelection.jsx";
import ForgotPassword from "./pages/auth/ForgotPassword.jsx";
import ResetPassword from "./pages/auth/ResetPassword.jsx";
import CompleteProfile from "./pages/auth/CompleteProfile.jsx";

// Dashboards
import CentreDashboard from "./pages/centre/CentreDashboard.jsx";
import ShelterDashboard from "./pages/shelter/ShelterDashboard.jsx";
import NewNeed from "./pages/shelter/NewNeed.jsx";
import EditNeed from "./pages/shelter/EditNeed.jsx";

// Protected Route
import ProtectedRoute from "./components/ProtectedRoute.jsx";

const validRoles = new Set([
    "donor",
    "volunteer",
    "collectionCentre",
    "shelter"
]);

const RequireRoleChoice = ({ children }) => {
    const [searchParams] = useSearchParams();

    return validRoles.has(searchParams.get("role"))
        ? children
        : <Navigate to="/select-role" replace />;
};

const HomeOrResetPassword = () => {
    const [searchParams] = useSearchParams();

    return searchParams.get("reset-password") === "1"
        ? <ResetPassword />
        : <Home />;
};

const App = () => {
    return (
        <>
            <Toaster
                position="top-right"
                toastOptions={{
                    duration: 3000
                }}
            />

            <Routes>

                {/* ================= PUBLIC ROUTES ================= */}

                <Route
                    path="/"
                    element={<HomeOrResetPassword />}
                />

                <Route
                    path="/register"
                    element={
                        <RequireRoleChoice>
                            <Register />
                        </RequireRoleChoice>
                    }
                />

                <Route
                    path="/login"
                    element={
                        <RequireRoleChoice>
                            <Login />
                        </RequireRoleChoice>
                    }
                />

                <Route
                    path="/forgot-password"
                    element={<ForgotPassword />}
                />

                <Route
                    path="/reset-password"
                    element={<ResetPassword />}
                />


                {/* ================= ROLE SELECTION ================= */}

                <Route
                    path="/select-role"
                    element={<RoleSelection />}
                />


                {/* ================= PROFILE COMPLETION ================= */}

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
                            <h1>My Profile Page</h1>
                        </ProtectedRoute>
                    }
                />


                {/* ================= DONOR DASHBOARD ================= */}

                <Route
                    path="/donor/dashboard"
                    element={
                        <ProtectedRoute allowedRoles={["donor"]}>
                            <h1>Donor Dashboard</h1>
                        </ProtectedRoute>
                    }
                />


                {/* ================= VOLUNTEER DASHBOARD ================= */}

                <Route
                    path="/volunteer/dashboard"
                    element={
                        <ProtectedRoute allowedRoles={["volunteer"]}>
                            <h1>Volunteer Dashboard</h1>
                        </ProtectedRoute>
                    }
                />


                {/* ================= COLLECTION CENTRE DASHBOARD ================= */}

                <Route
                    path="/centre/dashboard"
                    element={
                        <ProtectedRoute allowedRoles={["collectionCentre"]}>
                            <CentreDashboard />
                        </ProtectedRoute>
                    }
                />


                {/* ================= SHELTER DASHBOARD ================= */}

                <Route
                    path="/shelter/dashboard"
                    element={
                        <ProtectedRoute allowedRoles={["shelter"]}>
                            <ShelterDashboard />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/shelter/needs/new"
                    element={
                        <ProtectedRoute allowedRoles={["shelter"]}>
                            <NewNeed />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/shelter/needs/:needId/edit"
                    element={
                        <ProtectedRoute allowedRoles={["shelter"]}>
                            <EditNeed />
                        </ProtectedRoute>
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