import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";

import API from "../../services/api.js";
import AuthShell from "../../components/ui/AuthShell.jsx";
import Button from "../../components/ui/Button.jsx";
import Field from "../../components/ui/Field.jsx";
import { control } from "../../components/ui/styles.js";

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
        <AuthShell back={{ to: loginPath, label: "Back to log in" }}>
            <h1 className="text-2xl sm:text-3xl">Forgot your password?</h1>
            <p className="mt-1 text-slate">
                Enter your account email. If an account exists, we send a link to set
                a new password.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                <Field
                    label="Email address"
                    htmlFor="forgot-email"
                    error="Enter a full email address, like name@example.com."
                >
                    <input
                        id="forgot-email"
                        type="email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        autoComplete="email"
                        required
                        maxLength={254}
                        placeholder="name@example.com"
                        className={control}
                    />
                </Field>
                <Button
                    type="submit"
                    className="w-full"
                    loading={loading}
                    loadingLabel="Sending…"
                >
                    Send reset link
                </Button>
            </form>

            {message && (
                <p role="status" className="mt-5 rounded-control bg-moss-tint px-4 py-3">
                    {message}
                </p>
            )}
        </AuthShell>
    );
};

export default ForgotPassword;
