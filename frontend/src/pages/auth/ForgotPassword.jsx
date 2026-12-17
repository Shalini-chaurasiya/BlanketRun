import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, Layers, Mail } from "lucide-react";
import toast from "react-hot-toast";

import API from "../../services/api.js";

const ForgotPassword = () => {
    const [searchParams] = useSearchParams();
    const selectedRole = searchParams.get("role");
    const loginPath = selectedRole
        ? `/login?role=${encodeURIComponent(selectedRole)}`
        : "/select-role";

    const [email, setEmail] = useState("");
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (event) => {
        event.preventDefault();
        setMessage("");

        try {
            setLoading(true);
            const { data } = await API.post("/auth/forgot-password", {
                email
            });
            setMessage(data.message);
            toast.success(data.message);
        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Unable to process your request. Please try again."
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

                <Link
                    to={loginPath}
                    className="inline-flex items-center gap-2 text-gray-500 hover:text-primary mb-7"
                >
                    <ArrowLeft size={18} />
                    Back to Login
                </Link>

                <h1 className="text-3xl font-bold text-primary mb-3">
                    Forgot Password?
                </h1>
                <p className="text-gray-600 mb-7">
                    Enter your account email and we’ll send a password reset link if an account exists.
                </p>

                <form onSubmit={handleSubmit} className="space-y-5">
                    <div>
                        <label
                            htmlFor="forgot-email"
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
                                id="forgot-email"
                                type="email"
                                value={email}
                                onChange={(event) => setEmail(event.target.value)}
                                autoComplete="email"
                                required
                                maxLength={254}
                                placeholder="Enter your email"
                                className="w-full border border-gray-300 rounded-xl pl-12 pr-4 py-3.5 outline-none focus:border-primary focus:ring-2 focus:ring-emerald-100 transition"
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-primary hover:bg-secondary text-white py-3.5 rounded-xl font-semibold transition disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                        {loading ? "Sending..." : "Send Reset Link"}
                    </button>
                </form>

                {message && (
                    <p
                        role="status"
                        className="mt-5 text-sm text-emerald-800 bg-emerald-50 rounded-xl p-4"
                    >
                        {message}
                    </p>
                )}
            </section>
        </main>
    );
};

export default ForgotPassword;
