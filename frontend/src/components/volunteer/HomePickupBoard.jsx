import HomePickupCard from "./HomePickupCard.jsx";
import { panel } from "../dashboard/dashboardStyles.js";

export default function HomePickupBoard({
    rows,
    loading,
    error,
    busy,
    refresh,
    advance,
}) {
    if (loading) {
        return <p role="status">Loading home pickups…</p>;
    }

    if (error) {
        return (
            <p role="alert" className={panel}>
                {error}{" "}
                <button className="underline" onClick={refresh}>
                    Retry
                </button>
            </p>
        );
    }

    const available = rows.filter(
        (row) => row.pickupStatus === "Available" && !row.isAssigned,
    );
    const assigned = rows.filter((row) => row.isAssigned);

    return (
        <div className="space-y-6">
            <section className="space-y-4">
                <h2 className="text-xl font-bold">Available home pickups</h2>
                {available.length ? (
                    <div className="grid gap-5 xl:grid-cols-2">
                        {available.map((row) => (
                            <HomePickupCard
                                key={row.donationId}
                                row={row}
                                advance={advance}
                                busy={busy}
                            />
                        ))}
                    </div>
                ) : (
                    <p className={panel}>No home pickups are currently available.</p>
                )}
            </section>

            <section className="space-y-4">
                <h2 className="text-xl font-bold">My home pickups</h2>
                {assigned.length ? (
                    <div className="grid gap-5 xl:grid-cols-2">
                        {assigned.map((row) => (
                            <HomePickupCard
                                key={row.donationId}
                                row={row}
                                advance={advance}
                                busy={busy}
                            />
                        ))}
                    </div>
                ) : (
                    <p className={panel}>You have no assigned home pickups.</p>
                )}
            </section>
        </div>
    );
}
