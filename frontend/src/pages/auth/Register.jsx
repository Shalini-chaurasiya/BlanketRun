import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import {
    User,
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

const Register = () => {

    const navigate = useNavigate();

    const { register } = useAuth();
    const [searchParams] = useSearchParams();
    const selectedRole = searchParams.get("role");

    const [formData, setFormData] = useState({
        name: "",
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

        const { name, email, password } = formData;

        if (!name.trim() || !email.trim() || !password) {
            return toast.error("All fields are required");
        }

        if (password.length < 8) {
            return toast.error(
                "Password must contain at least 8 characters"
            );
        }

        try {
            setLoading(true);

            const data = await register(formData);

            toast.success(data.message);

            navigate(`/login?role=${selectedRole}`);

        } catch (error) {

            toast.error(
                error.response?.data?.message ||
                "Registration failed"
            );

        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-cream flex items-center justify-center px-5 py-10">

            <div className="w-full max-w-6xl grid lg:grid-cols-2 bg-white rounded-3xl shadow-xl overflow-hidden">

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
                        src="/Register.png"
                        alt="Registration illustration"
                        className="w-full max-w-sm object-contain"
                    />

                    <h1 className="text-3xl font-bold text-primary mt-8 text-center">
                        Join Blanket Run
                    </h1>

                    <p className="text-gray-600 text-center mt-4 leading-7 max-w-sm">
                        Become part of a caring community and help
                        bring warmth to those who need it most.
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
                        Create Account
                    </h1>

                    <p className="text-gray-500 mb-8">
                        Start your journey of spreading warmth.
                    </p>

                    <form
                        onSubmit={handleSubmit}
                        className="space-y-5"
                    >

                        {/* Name */}

                        <div>

                            <label
                                htmlFor="name"
                                className="block text-sm font-semibold mb-2"
                            >
                                Full Name
                            </label>

                            <div className="relative">

                                <User
                                    size={20}
                                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                                />

                                <input
                                    id="name"
                                    type="text"
                                    name="name"
                                    placeholder="Enter your full name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    autoComplete="name"
                                    minLength={2}
                                    maxLength={100}
                                    required
                                    className="w-full border border-gray-300 rounded-xl pl-12 pr-4 py-3.5 outline-none focus:border-primary focus:ring-2 focus:ring-emerald-100 transition"
                                />

                            </div>

                        </div>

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
                                    placeholder="Create a password"
                                    value={formData.password}
                                    onChange={handleChange}
                                    autoComplete="new-password"
                                    minLength={8}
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

                            <p className="text-xs text-gray-500 mt-2">
                                Use at least 8 characters.
                            </p>

                        </div>

                        {/* Submit Button */}

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-primary hover:bg-secondary text-white py-3.5 rounded-xl font-semibold flex items-center justify-center gap-2 transition disabled:opacity-60 disabled:cursor-not-allowed"
                        >

                            {loading ? (
                                <>
                                    <span className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                    Creating Account...
                                </>
                            ) : (
                                <>
                                    Create Account
                                    <ArrowRight size={20} />
                                </>
                            )}

                        </button>

                    </form>

                    <p className="text-center text-gray-600 mt-7">

                        Already have an account?{" "}

                        <Link
                            to={`/login?role=${selectedRole}`}
                            className="text-secondary font-semibold hover:underline"
                        >
                            Login
                        </Link>

                    </p>

                </motion.div>

            </div>

        </div>
    );
};

export default Register;