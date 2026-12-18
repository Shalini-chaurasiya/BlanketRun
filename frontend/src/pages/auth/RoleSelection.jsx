import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check } from "lucide-react";
import RoleArt from "../../components/scene/RoleArt.jsx";
import Button from "../../components/ui/Button.jsx";
import NightPage from "../../components/ui/NightPage.jsx";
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
        <NightPage
            bar={
                <Button to="/" variant="quietOnNight" className="-mr-2">
                    Back to home
                </Button>
            }
        >
            <main className="mx-auto w-full max-w-6xl space-y-6 px-5 py-4 sm:px-8 sm:py-8">
                <Steps steps={["Choose your role", "Log in or register"]} current={1} />

                <div>
                    <h1 className="wide text-2xl sm:text-3xl">How do you want to help?</h1>
                    <p className="mt-1.5 max-w-[60ch] text-mist">
                        Pick the one that fits you. It is saved when you log in, and
                        existing accounts keep the role they have.
                    </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
                    {roleTiles.map(({ id, title, line }) => {
                        const isSelected = selectedRole === id;

                        return (
                            <button
                                key={id}
                                type="button"
                                aria-pressed={isSelected}
                                onClick={() => setSelectedRole(id)}
                                className={
                                    "relative flex items-center gap-4 rounded-panel border-4 bg-paper p-3 pr-10 text-left text-ink transition-colors lg:flex-col lg:items-start lg:p-5 " +
                                    (isSelected
                                        ? "border-marigold"
                                        : "border-paper hover:border-mist")
                                }
                            >
                                <RoleArt
                                    role={id}
                                    className="h-14 w-20 shrink-0 sm:h-20 sm:w-28 lg:h-28 lg:w-full"
                                />
                                <span className="min-w-0">
                                    <span className="condensed block text-xl font-bold">
                                        {title}
                                    </span>
                                    <span className="mt-0.5 block text-sm sm:text-base">
                                        {line}
                                    </span>
                                </span>
                                <span
                                    aria-hidden="true"
                                    className={
                                        "absolute right-2 top-2 flex size-6 items-center justify-center rounded-full border-2 " +
                                        (isSelected
                                            ? "border-marigold bg-marigold text-ink"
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
                        variant="claim"
                        disabled={!selectedRole}
                        onClick={() => continueToAuth("login")}
                        className="sm:w-56"
                    >
                        Log in
                    </Button>
                    <Button
                        type="button"
                        variant="paper"
                        disabled={!selectedRole}
                        onClick={() => continueToAuth("register")}
                        className="sm:w-56"
                    >
                        Create account
                    </Button>
                </div>
            </main>
        </NightPage>
    );
};

export default RoleSelection;
