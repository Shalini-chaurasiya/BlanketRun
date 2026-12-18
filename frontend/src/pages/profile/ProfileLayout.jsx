import { useEffect, useState } from "react";
import API from "../../services/api.js";
import { useAuth } from "../../context/AuthContext.jsx";
import Button from "../../components/ui/Button.jsx";
import Panel from "../../components/ui/Panel.jsx";
import SimpleBar from "../../components/ui/SimpleBar.jsx";
import { LoadingBlocks, Skeleton } from "../../components/ui/Skeleton.jsx";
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
        <main className="min-h-dvh bg-frost text-ink">
            <SimpleBar className="max-w-3xl">
                <Button
                    to={roles[user.role][1]}
                    variant="quietOnPine"
                    className="-mr-2"
                >
                    Back to dashboard
                </Button>
            </SimpleBar>
            <section className="mx-auto max-w-3xl px-4 py-6 sm:px-8 sm:py-10">
                {error ? (
                    <Panel as="div" role="alert">
                        <p>Your profile did not load. Check your connection and retry.</p>
                        <div className="mt-4 flex flex-wrap gap-3">
                            <Button
                                type="button"
                                onClick={() => {
                                    setError(false);
                                    setRetry((n) => n + 1);
                                }}
                            >
                                Retry
                            </Button>
                            <Button type="button" variant="quiet" onClick={logout}>
                                Log out
                            </Button>
                        </div>
                    </Panel>
                ) : account?.email === email ? (
                    children(account)
                ) : (
                    <LoadingBlocks label="Loading profile…">
                        <Skeleton className="h-96 rounded-panel" />
                    </LoadingBlocks>
                )}
            </section>
        </main>
    );
}
