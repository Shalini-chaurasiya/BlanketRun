import { Link } from "react-router-dom";
import { Pencil, LogOut, KeyRound } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import ProfileLayout from "./ProfileLayout.jsx";
import { fieldsFor, roles } from "./profileFields.js";

export default function MyProfile() {
    const { logout } = useAuth();
    return (
        <ProfileLayout>
            {account => (
                <article className="rounded-3xl shadow-lg overflow-hidden bg-white">
                    <header className="bg-primary text-white flex items-center gap-5 flex-wrap p-7">
                        <span className="bg-amber-300 text-primary rounded-full w-16 h-16 flex items-center justify-center text-3xl font-bold">
                            {account.name?.[0]?.toUpperCase()}
                        </span>
                        <div className="flex-1 min-w-0 break-words">
                            <p className="text-amber-200 text-sm">{roles[account.role][0]}</p>
                            <h1 className="font-bold text-2xl">{account.name}</h1>
                            <p className="text-sm text-white/80">{account.email}</p>
                        </div>
                        <Link to="/profile/edit" className="bg-white text-primary flex items-center gap-2 rounded-xl px-4 py-3 font-semibold">
                            <Pencil size={16}/> Edit profile
                        </Link>
                    </header>
                    <div className="p-7">
                        <h2 className="text-xl font-bold text-primary mb-5">My profile</h2>
                        <dl className="grid sm:grid-cols-2 gap-6">
                            {fieldsFor(account.role).map(([key, label, type]) => {
                                const value = account.profile?.[key];
                                return (
                                    <div key={key} className="min-w-0">
                                        <dt className="text-sm text-gray-500">{label}</dt>
                                        <dd className="font-medium break-words mt-1">
                                            {type === "url" && /^https:\/\//i.test(value) ?
                                                <a className="text-primary underline" href={value} target="_blank" rel="noopener noreferrer">Open in Google Maps</a>
                                                : value || "—"}
                                        </dd>
                                    </div>
                                );
                            })}
                        </dl>
                        <footer className="mt-8 pt-6 border-t border-gray-100 flex justify-between gap-4 flex-wrap">
                            <Link to="/forgot-password" className="flex items-center gap-2 text-primary"><KeyRound size={18}/> Reset password</Link>
                            <button onClick={logout} className="flex items-center gap-2 text-red-700"><LogOut size={18}/> Log out</button>
                        </footer>
                    </div>
                </article>
            )}
        </ProfileLayout>
    );
}
