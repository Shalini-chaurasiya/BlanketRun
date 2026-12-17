import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import {
    Mail,
    Lock,
    Eye,
    EyeOff,
    ArrowRight,
    ArrowLeft,
    Layers
} from "lucide-react";

import { motion } from "framer-motion";
import toast from "react-hot-toast";

import { useAuth } from "../../context/AuthContext.jsx";

const Login = () => {

    const navigate = useNavigate();

    const { login, selectRole, logout } = useAuth();
    const [searchParams] = useSearchParams();
    const selectedRole = searchParams.get("role");

    const [formData, setFormData] = useState({
        email: "",
        password: ""
    });

    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!formData.email.trim() || !formData.password) {
            return toast.error("All fields are required");
        }

        try {
            setLoading(true);

            const data = await login(formData);

            const user = data.user;

            if (!user.role) {
                await selectRole(selectedRole);
                toast.success("Login successful!");
                navigate("/complete-profile", { replace: true });
                return;
            }

            if (user.role !== selectedRole) {
                const roleNames = {
                    donor: "Donor",
                    volunteer: "Volunteer",
                    collectionCentre: "Collection Centre",
                    shelter: "Shelter"
                };

                logout();
                toast.error(
                    `This account uses the ${roleNames[user.role] || user.role} role. Please select it to continue.`
                );
                navigate("/select-role", { replace: true });
                return;
            }

            toast.success("Login successful!");

            // Incomplete profile
            if (!user.isProfileComplete) {
                navigate("/complete-profile", { replace: true });
                return;
            }

            // Role-based dashboard redirection
            const dashboardRoutes = {
                donor: "/donor/dashboard",
                volunteer: "/volunteer/dashboard",
                collectionCentre: "/centre/dashboard",
                shelter: "/shelter/dashboard"
            };

            navigate(
                dashboardRoutes[user.role] || "/",
                { replace: true }
            );

        } catch (error) {

            toast.error(
                error.response?.data?.message ||
                "Login failed"
            );

        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-cream flex items-center justify-center px-5 py-10">

            <div className="w-full max-w-6xl grid lg:grid-cols-2 bg-white rounded-3xl overflow-hidden shadow-xl">

                {/* Left Section */}

                <div className="hidden lg:flex flex-col justify-center items-center bg-sage p-12">

                    <Link
                        to="/"
                        className="flex items-center gap-3 text-primary mb-8"
                    >

                        <Layers size={36} />

                        <h2 className="text-3xl font-bold">
                            Blanket Run
                        </h2>

                    </Link>

                    <img
                        src="/Login.png"
                        alt="Login illustration"
                        className="w-full max-w-sm object-contain"
                    />

                    <h1 className="text-3xl font-bold text-primary mt-8 text-center">
                        Welcome Back!
                    </h1>

                    <p className="text-gray-600 text-center mt-4 leading-7 max-w-sm">

                        Every contribution matters. Continue your
                        journey of making someone's winter warmer.

                    </p>

                </div>

                {/* Right Section */}

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                    className="p-7 sm:p-12 lg:p-16 flex flex-col justify-center"
                >

                    <Link
                        to="/"
                        className="flex items-center gap-2 text-gray-500 hover:text-primary mb-8 w-fit"
                    >
                        <ArrowLeft size={18} />
                        Back to Home
                    </Link>

                    <h1 className="text-3xl sm:text-4xl font-bold text-primary mb-3">
                        Sign In
                    </h1>

                    <p className="text-gray-500 mb-8">
                        Login to your Blanket Run account.
                    </p>

                    <form
                        onSubmit={handleSubmit}
                        className="space-y-6"
                    >

                        {/* Email */}

                        <div>

                            <label
                                htmlFor="email"
                                className="block text-sm font-semibold mb-2"
                            >
                                Email Address
                            </label>

                            <div className="relative">

                                <Mail
                                    size={20}
                                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                                />

                                <input
                                    id="email"
                                    type="email"
                                    name="email"
                                    placeholder="Enter your email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    autoComplete="email"
                                    required
                                    className="w-full border border-gray-300 rounded-xl pl-12 pr-4 py-3.5 outline-none focus:border-primary focus:ring-2 focus:ring-emerald-100 transition"
                                />

                            </div>

                        </div>

                        {/* Password */}

                        <div>

                            <label
                                htmlFor="password"
                                className="block text-sm font-semibold mb-2"
                            >
                                Password
                            </label>

                            <div className="relative">

                                <Lock
                                    size={20}
                                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                                />

                                <input
                                    id="password"
                                    type={showPassword ? "text" : "password"}
                                    name="password"
                                    placeholder="Enter your password"
                                    value={formData.password}
                                    onChange={handleChange}
                                    autoComplete="current-password"
                                    required
                                    className="w-full border border-gray-300 rounded-xl px-12 py-3.5 outline-none focus:border-primary focus:ring-2 focus:ring-emerald-100 transition"
                                />

                                <button
                                    type="button"
                                    aria-label={
                                        showPassword
                                            ? "Hide password"
                                            : "Show password"
                                    }
                                    onClick={() =>
                                        setShowPassword(!showPassword)
                                    }
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-primary"
                                >
                                    {showPassword
                                        ? <EyeOff size={20} />
                                        : <Eye size={20} />
                                    }
                                </button>

                            </div>

                        </div>

                        <div className="flex justify-end">
                            <Link
                                to={`/forgot-password?role=${encodeURIComponent(selectedRole)}`}
                                className="text-sm text-secondary font-semibold hover:underline"
                            >
                                Forgot password?
                            </Link>
                        </div>

                        {/* Login Button */}

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-primary hover:bg-secondary text-white py-3.5 rounded-xl font-semibold flex items-center justify-center gap-2 transition disabled:opacity-60 disabled:cursor-not-allowed"
                        >

                            {loading ? (
                                <>
                                    <span className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                    Signing In...
                                </>
                            ) : (
                                <>
                                    Login
                                    <ArrowRight size={20} />
                                </>
                            )}

                        </button>

                    </form>

                    <p className="text-center text-gray-600 mt-7">

                        Don't have an account?{" "}

                        <Link
                            to={`/register?role=${selectedRole}`}
                            className="text-secondary font-semibold hover:underline"
                        >
                            Register
                        </Link>

                    </p>

                </motion.div>

            </div>

        </div>
    );
};

export default Login;