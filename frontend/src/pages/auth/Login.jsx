import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import toast from "react-hot-toast";

import { useAuth } from "../../context/AuthContext.jsx";
import AuthShell from "../../components/ui/AuthShell.jsx";
import Button from "../../components/ui/Button.jsx";
import Field from "../../components/ui/Field.jsx";
import PasswordInput from "../../components/ui/PasswordInput.jsx";
import { roleTiles } from "../../components/ui/roles.js";
import { control } from "../../components/ui/styles.js";

const Login = () => {

    const navigate = useNavigate();

    const { login, selectRole, logout } = useAuth();
    const [searchParams] = useSearchParams();
    const selectedRole = searchParams.get("role");

    const [formData, setFormData] = useState({
        email: "",
        password: ""
    });

    const [loading, setLoading] = useState(false);

    const role = roleTiles.find((tile) => tile.id === selectedRole);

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
                navigate("/", { replace: true });
                return;
            }

            if (user.role !== selectedRole) {
                const roleNames = {
                    donor: "Donor",
                    volunteer: "Volunteer",
                    collectionCentre: "Collection centre",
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
            navigate("/", { replace: true });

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
        <AuthShell
            back={{ to: "/", label: "Back to home" }}
            image="/Login.webp"
            imageAlt="A snow-covered cabin at dusk with its windows lit"
            caption="Someone is waiting for a warm place tonight. See where you are needed."
        >
            <h1 className="text-2xl sm:text-3xl">Log in</h1>
            <p className="mt-1 text-slate">
                To your {role?.title.toLowerCase()} account.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                <Field
                    label="Email address"
                    htmlFor="email"
                    error="Enter a full email address, like name@example.com."
                >
                    <input
                        id="email"
                        type="email"
                        name="email"
                        placeholder="name@example.com"
                        value={formData.email}
                        onChange={handleChange}
                        autoComplete="email"
                        required
                        className={control}
                    />
                </Field>

                <Field
                    label="Password"
                    htmlFor="password"
                    error="Enter your password."
                >
                    <PasswordInput
                        id="password"
                        name="password"
                        value={formData.password}
                        onChange={handleChange}
                        autoComplete="current-password"
                        required
                    />
                </Field>

                <Button
                    type="submit"
                    className="w-full"
                    loading={loading}
                    loadingLabel="Logging in…"
                >
                    Log in
                </Button>
            </form>

            <div className="mt-4 flex flex-col items-start">
                <Button
                    to={`/forgot-password?role=${encodeURIComponent(selectedRole)}`}
                    variant="quiet"
                    className="-ml-2"
                >
                    Forgot password?
                </Button>
                <Button
                    to={`/register?role=${selectedRole}`}
                    variant="quiet"
                    className="-ml-2"
                >
                    New here? Create an account
                </Button>
            </div>
        </AuthShell>
    );
};

export default Login;
