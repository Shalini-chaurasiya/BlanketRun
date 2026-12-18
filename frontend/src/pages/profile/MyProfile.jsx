import { Pencil, LogOut, KeyRound } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import Button from "../../components/ui/Button.jsx";
import Panel from "../../components/ui/Panel.jsx";
import ProfileLayout from "./ProfileLayout.jsx";
import { fieldsFor, optionLabel } from "./profileFields.js";

export default function MyProfile() {
    const { logout } = useAuth();
    return (
        <ProfileLayout
            action={
                <Button to="/profile/edit" variant="claim" icon={Pencil}>
                    Edit profile
                </Button>
            }
        >
            {account => (
                <Panel as="article">
                    <h2 className="text-xl">My profile</h2>
                    <dl className="mt-4 grid gap-x-6 gap-y-5 sm:grid-cols-2">
                        {fieldsFor(account.role).map(([key, label, type]) => {
                            const value = account.profile?.[key];
                            return (
                                <div key={key} className="min-w-0">
                                    <dt className="text-sm text-slate">{label}</dt>
                                    <dd className="break-words">
                                        {type === "url" && /^https:\/\//i.test(value) ? (
                                            <a
                                                className="inline-flex min-h-11 items-center font-medium text-night underline underline-offset-4"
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
