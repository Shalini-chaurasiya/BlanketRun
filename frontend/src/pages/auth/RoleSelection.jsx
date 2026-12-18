import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check } from "lucide-react";
import Button from "../../components/ui/Button.jsx";
import SimpleBar from "../../components/ui/SimpleBar.jsx";
import Steps from "../../components/ui/Steps.jsx";
import { roleTiles } from "../../components/ui/roles.js";

const RoleSelection = () => {

    const navigate = useNavigate();
    const [selectedRole, setSelectedRole] = useState("");

    const continueToAuth = (path) => {
        if (selectedRole) {
            navigate(`/${path}?role=${encodeURIComponent(selectedRole)}`);
        }
    };

    return (
        <div className="min-h-dvh bg-frost text-ink">
            <SimpleBar className="max-w-4xl">
                <Button to="/" variant="quietOnPine" className="-mr-2">
                    Back to home
                </Button>
            </SimpleBar>

            <main className="mx-auto max-w-4xl space-y-6 px-5 py-8 sm:space-y-8 sm:px-8 sm:py-12">
                <Steps steps={["Choose your role", "Log in or register"]} current={1} />

                <div>
                    <h1 className="text-2xl sm:text-3xl">How do you want to help?</h1>
                    <p className="mt-1 max-w-[60ch] text-slate">
                        Pick the one that fits you. It is saved when you log in, and
                        existing accounts keep the role they have.
                    </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
                    {roleTiles.map(({ id, title, icon: Icon, line }) => {
                        const isSelected = selectedRole === id;

                        return (
                            <button
                                key={id}
                                type="button"
                                aria-pressed={isSelected}
                                onClick={() => setSelectedRole(id)}
                                className={
                                    "flex items-start gap-4 rounded-panel border-2 bg-paper p-4 text-left transition-colors sm:p-6 " +
                                    (isSelected
                                        ? "border-pine"
                                        : "border-rule hover:border-control")
                                }
                            >
                                <Icon
                                    size={32}
                                    strokeWidth={1.75}
                                    aria-hidden="true"
                                    className="mt-0.5 shrink-0 text-pine"
                                />
                                <span className="min-w-0 flex-1">
                                    <span className="condensed block text-xl font-bold">
                                        {title}
                                    </span>
                                    <span className="mt-1 block">{line}</span>
                                </span>
                                <span
                                    aria-hidden="true"
                                    className={
                                        "flex size-6 shrink-0 items-center justify-center rounded-full border-2 " +
                                        (isSelected
                                            ? "border-pine bg-pine text-paper"
                                            : "border-control")
                                    }
                                >
                                    {isSelected && <Check size={16} strokeWidth={3} />}
                                </span>
                            </button>
                        );
                    })}
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                    <Button
                        type="button"
                        disabled={!selectedRole}
                        onClick={() => continueToAuth("login")}
                        className="sm:w-56"
                    >
                        Log in
                    </Button>
                    <Button
                        type="button"
                        variant="secondary"
                        disabled={!selectedRole}
                        onClick={() => continueToAuth("register")}
                        className="sm:w-56"
                    >
                        Create account
                    </Button>
                </div>
            </main>
        </div>
    );
};

export default RoleSelection;
