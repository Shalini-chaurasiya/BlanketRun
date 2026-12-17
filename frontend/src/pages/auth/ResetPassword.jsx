import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Layers, Lock } from "lucide-react";
import toast from "react-hot-toast";

import API from "../../services/api.js";

const ResetPassword = () => {
    const [credentials] = useState(() => {
        const params = new URLSearchParams(window.location.hash.slice(1));
        return {
            email: params.get("email") || "",
            token: params.get("token") || ""
        };
    });

    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [completed, setCompleted] = useState(false);

    useEffect(() => {
        if (window.location.hash) {
            window.history.replaceState(
                window.history.state,
                "",
                `${window.location.pathname}${window.location.search}`
            );
        }
    }, []);

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (password !== confirmPassword) {
            toast.error("Passwords do not match");
            return;
        }

        try {
            setLoading(true);
            const { data } = await API.post("/auth/reset-password", {
                ...credentials,
                password,
                confirmPassword
            });
            setCompleted(true);
            toast.success(data.message);
        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Unable to reset your password. Request a new link and try again."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="min-h-screen bg-cream flex items-center justify-center px-5 py-10">
            <section className="w-full max-w-md bg-white rounded-3xl shadow-xl p-7 sm:p-10">
                <Link
                    to="/"
                    className="flex items-center justify-center gap-2 text-primary mb-8"
                >
                    <Layers size={30} />
                    <span className="text-2xl font-bold">Blanket Run</span>
                </Link>

                {completed ? (
                    <>
                        <h1 className="text-3xl font-bold text-primary mb-3">
                            Password Updated
                        </h1>
                        <p className="text-gray-600 mb-7">
                            Your password has been reset. Choose your role to continue to Login.
                        </p>
                        <Link
                            to="/select-role"
                            className="block w-full text-center bg-primary hover:bg-secondary text-white py-3.5 rounded-xl font-semibold transition"
                        >
                            Continue to Login
                        </Link>
                    </>
                ) : !credentials.email || !credentials.token ? (
                    <>
                        <h1 className="text-3xl font-bold text-primary mb-3">
                            Invalid Reset Link
                        </h1>
                        <p className="text-gray-600 mb-7">
                            This link is incomplete or invalid. Request a new password reset link to continue.
                        </p>
                        <Link
                            to="/forgot-password"
                            className="block w-full text-center bg-primary hover:bg-secondary text-white py-3.5 rounded-xl font-semibold transition"
                        >
                            Request a New Link
                        </Link>
                    </>
                ) : (
                    <>
                        <Link
                            to="/forgot-password"
                            className="inline-flex items-center gap-2 text-gray-500 hover:text-primary mb-7"
                        >
                            <ArrowLeft size={18} />
                            Request a new link
                        </Link>

                        <h1 className="text-3xl font-bold text-primary mb-3">
                            Reset Password
                        </h1>
                        <p className="text-gray-600 mb-7">
                            Create a new password for {credentials.email}.
                        </p>

                        <form onSubmit={handleSubmit} className="space-y-5">
                            <div>
                                <label
                                    htmlFor="new-password"
                                    className="block text-sm font-semibold mb-2"
                                >
                                    New Password
                                </label>
                                <div className="relative">
                                    <Lock
                                        size={20}
                                        className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                                    />
                                    <input
                                        id="new-password"
                                        type="password"
                                        value={password}
                                        onChange={(event) => setPassword(event.target.value)}
                                        autoComplete="new-password"
                                        minLength={8}
                                        maxLength={72}
                                        required
                                        className="w-full border border-gray-300 rounded-xl pl-12 pr-4 py-3.5 outline-none focus:border-primary focus:ring-2 focus:ring-emerald-100 transition"
                                    />
                                </div>
                                <p className="text-xs text-gray-500 mt-2">
                                    Use at least 8 characters.
                                </p>
                            </div>

                            <div>
                                <label
                                    htmlFor="confirm-password"
                                    className="block text-sm font-semibold mb-2"
                                >
                                    Confirm New Password
                                </label>
                                <div className="relative">
                                    <Lock
                                        size={20}
                                        className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                                    />
                                    <input
                                        id="confirm-password"
                                        type="password"
                                        value={confirmPassword}
                                        onChange={(event) => setConfirmPassword(event.target.value)}
                                        autoComplete="new-password"
                                        minLength={8}
                                        maxLength={72}
                                        required
                                        className="w-full border border-gray-300 rounded-xl pl-12 pr-4 py-3.5 outline-none focus:border-primary focus:ring-2 focus:ring-emerald-100 transition"
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full bg-primary hover:bg-secondary text-white py-3.5 rounded-xl font-semibold transition disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                                {loading ? "Updating..." : "Reset Password"}
                            </button>
                        </form>
                    </>
                )}
            </section>
        </main>
    );
};

export default ResetPassword;
