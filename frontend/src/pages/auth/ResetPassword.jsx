import { useEffect, useState } from "react";
import toast from "react-hot-toast";

import API from "../../services/api.js";
import AuthShell from "../../components/ui/AuthShell.jsx";
import Button from "../../components/ui/Button.jsx";
import Field from "../../components/ui/Field.jsx";
import { control } from "../../components/ui/styles.js";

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

    if (completed) {
        return (
            <AuthShell>
                <h1 className="text-2xl sm:text-3xl">Password updated</h1>
                <p className="mb-6 mt-1">
                    Choose your role, then log in with the new password.
                </p>
                <Button to="/select-role" className="w-full">
                    Continue to log in
                </Button>
            </AuthShell>
        );
    }

    if (!credentials.email || !credentials.token) {
        return (
            <AuthShell>
                <h1 className="text-2xl sm:text-3xl">This reset link does not work</h1>
                <p className="mb-6 mt-1">
                    It is incomplete or no longer valid. Request a new one and open it
                    from the latest email.
                </p>
                <Button to="/forgot-password" className="w-full">
                    Request a new link
                </Button>
            </AuthShell>
        );
    }

    return (
        <AuthShell back={{ to: "/forgot-password", label: "Request a new link" }}>
            <h1 className="text-2xl sm:text-3xl">Set a new password</h1>
            <p className="mt-1 text-slate [overflow-wrap:anywhere]">
                For {credentials.email}.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                <Field
                    label="New password"
                    htmlFor="new-password"
                    hint="Use at least 8 characters."
                    error="This password is too short."
                >
                    <input
                        id="new-password"
                        type="password"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        autoComplete="new-password"
                        minLength={8}
                        maxLength={72}
                        required
                        className={control}
                    />
                </Field>
                <Field
                    label="Confirm new password"
                    htmlFor="confirm-password"
                    error="Enter the same password again."
                >
                    <input
                        id="confirm-password"
                        type="password"
                        value={confirmPassword}
                        onChange={(event) => setConfirmPassword(event.target.value)}
                        autoComplete="new-password"
                        minLength={8}
                        maxLength={72}
                        required
                        className={control}
                    />
                </Field>
                <Button
                    type="submit"
                    className="w-full"
                    loading={loading}
                    loadingLabel="Updating…"
                >
                    Set new password
                </Button>
            </form>
        </AuthShell>
    );
};

export default ResetPassword;
