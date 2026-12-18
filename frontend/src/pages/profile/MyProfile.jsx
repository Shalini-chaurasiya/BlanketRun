import { Pencil, LogOut, KeyRound } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import Button from "../../components/ui/Button.jsx";
import Panel from "../../components/ui/Panel.jsx";
import ProfileLayout from "./ProfileLayout.jsx";
import { fieldsFor, optionLabel, roles } from "./profileFields.js";

export default function MyProfile() {
    const { logout } = useAuth();
    return (
        <ProfileLayout>
            {account => (
                <Panel as="article">
                    <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4 border-b border-rule pb-6">
                        <div className="min-w-0 break-words">
                            <h1 className="text-2xl sm:text-3xl">{account.name}</h1>
                            <p className="mt-1">{roles[account.role][0]}</p>
                            <p className="text-slate">{account.email}</p>
                        </div>
                        <Button to="/profile/edit" icon={Pencil}>
                            Edit profile
                        </Button>
                    </header>
                    <h2 className="mt-6 text-xl">My profile</h2>
                    <dl className="mt-4 grid gap-x-6 gap-y-5 sm:grid-cols-2">
                        {fieldsFor(account.role).map(([key, label, type]) => {
                            const value = account.profile?.[key];
                            return (
                                <div key={key} className="min-w-0">
                                    <dt className="text-sm text-slate">{label}</dt>
                                    <dd className="break-words">
                                        {type === "url" && /^https:\/\//i.test(value) ? (
                                            <a
                                                className="inline-flex min-h-11 items-center font-medium text-pine underline underline-offset-4"
                                                href={value}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                            >
                                                Open in Google Maps
                                            </a>
                                        ) : Array.isArray(type) && value ? (
                                            optionLabel(value)
                                        ) : (
                                            value || "—"
                                        )}
                                    </dd>
                                </div>
                            );
                        })}
                    </dl>
                    <footer className="mt-6 flex flex-wrap justify-between gap-x-4 border-t border-rule pt-4">
                        <Button
                            to="/forgot-password"
                            variant="quiet"
                            icon={KeyRound}
                            className="-ml-2"
                        >
                            Reset password
                        </Button>
                        <Button
                            type="button"
                            variant="danger"
                            icon={LogOut}
                            className="-mx-2"
                            onClick={logout}
                        >
                            Log out
                        </Button>
                    </footer>
                </Panel>
            )}
        </ProfileLayout>
    );
}
