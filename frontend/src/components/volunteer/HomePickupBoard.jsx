import HomePickupCard from "./HomePickupCard.jsx";
import EmptyState from "../ui/EmptyState.jsx";
import ErrorNote from "../ui/ErrorNote.jsx";
import { DocketSkeletons, LoadingBlocks } from "../ui/Skeleton.jsx";

export default function HomePickupBoard({
    rows,
    loading,
    error,
    busy,
    refresh,
    advance,
}) {
    if (loading) {
        return (
            <LoadingBlocks label="Loading home pickups…">
                <DocketSkeletons />
            </LoadingBlocks>
        );
    }

    if (error) {
        return <ErrorNote onRetry={refresh}>{error}</ErrorNote>;
    }

    const available = rows.filter(
        (row) => row.pickupStatus === "Available" && !row.isAssigned,
    );
    const assigned = rows.filter((row) => row.isAssigned);

    return (
        <div className="space-y-8">
            <section className="space-y-4">
                <h2 className="text-xl">Available home pickups</h2>
                {available.length ? (
                    <div className="grid items-start gap-5 xl:grid-cols-2">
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
                    <EmptyState>
                        No home pickups right now. New ones appear here when a donor
                        asks for one.
                    </EmptyState>
                )}
            </section>

            <section className="space-y-4">
                <h2 className="text-xl">My home pickups</h2>
                {assigned.length ? (
                    <div className="grid items-start gap-5 xl:grid-cols-2">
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
                    <EmptyState>
                        You have no home pickups. Claim one above and it moves here.
                    </EmptyState>
                )}
            </section>
        </div>
    );
}
