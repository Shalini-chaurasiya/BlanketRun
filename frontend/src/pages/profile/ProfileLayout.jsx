import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Layers, ArrowLeft } from "lucide-react";
import API from "../../services/api.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { roles } from "./profileFields.js";

export default function ProfileLayout({ children }) {
    const { user, logout } = useAuth();
    const [account, setAccount] = useState(null);
    const [error, setError] = useState(false);
    const [retry, setRetry] = useState(0);
    const email = user.email;
    useEffect(() => {
        const controller = new AbortController();
        API.get("/users/profile", { signal: controller.signal }).then(({ data }) => {
            if (controller.signal.aborted) return;
            if (data.user?.email !== email || !Object.hasOwn(roles, data.user.role)) {
                setError(true);
                return;
            }
            setAccount(data.user);
        }).catch(() => {
            if (controller.signal.aborted) return;
            setError(true);
        });
        return () => controller.abort();
    }, [email, retry]);

    return (
        <main className="min-h-screen bg-cream text-gray-800 pb-12">
            <header className="bg-primary text-white">
                <div className="max-w-4xl mx-auto flex justify-between items-center p-5">
                    <Link to="/" className="flex items-center gap-2 text-xl font-bold"><Layers /> Blanket Run</Link>
                    <Link to={roles[user.role][1]} className="flex items-center gap-1 text-sm"><ArrowLeft size={16}/> Dashboard</Link>
                </div>
            </header>
            <section className="max-w-3xl mx-auto px-4 mt-9">
                {error ? <div role="alert" className="bg-white p-7 rounded-2xl">
                    Could not load your profile.
                    <button className="ml-4 underline" onClick={() => {
                        
                        setError(false);
                        setRetry(n => n + 1);
                    }}>Retry</button><button className="ml-4 underline" onClick={logout}>Sign out</button>
                </div> : account?.email === email ? children(account) : <p role="status">Loading profile…</p>}
            </section>
        </main>
    );
}
