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
        <AuthShell
            back={{ to: "/", label: "Back to home" }}
            image="/Register.webp"
            imageAlt="Folded blankets stacked under a scarf and a woollen hat"
            caption="One spare blanket is one warm night for somebody in your city."
        >
            <h1 className="text-2xl sm:text-3xl">Create account</h1>
            <p className="mt-1 text-slate">
                You are joining as a {role?.title.toLowerCase()}.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                <Field
                    label="Full name"
                    htmlFor="name"
                    error="Enter your name, at least 2 characters."
                >
                    <input
                        id="name"
                        type="text"
                        name="name"
                        value={formData.name}
                        onChange={handleChange}
                        autoComplete="name"
                        minLength={2}
                        maxLength={100}
                        required
                        className={control}
                    />
                </Field>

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
                    hint="Use at least 8 characters."
                    error="This password is too short."
                >
                    <PasswordInput
                        id="password"
                        name="password"
                        value={formData.password}
                        onChange={handleChange}
                        autoComplete="new-password"
                        minLength={8}
                        required
                    />
                </Field>

                <Button
                    type="submit"
                    className="w-full"
                    loading={loading}
                    loadingLabel="Creating account…"
                >
                    Create account
                </Button>
            </form>

            <Button
                to={`/login?role=${selectedRole}`}
                variant="quiet"
                className="-ml-2 mt-4"
            >
                Already have an account? Log in
            </Button>
        </AuthShell>
    );
};

export default Register;
