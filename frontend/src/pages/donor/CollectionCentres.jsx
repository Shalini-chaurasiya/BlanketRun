import { Landmark, MapPin } from "lucide-react";
import Button from "../../components/ui/Button.jsx";
import EmptyState from "../../components/ui/EmptyState.jsx";
import ErrorNote from "../../components/ui/ErrorNote.jsx";
import { LoadingBlocks, Skeleton } from "../../components/ui/Skeleton.jsx";

function Centre({ centre, choose }) {
    const address = [
        centre.address,
        centre.city,
        centre.state,
        centre.pincode,
    ]
        .filter(Boolean)
        .join(", ");
    const mapUrl =
        centre.googleMapsLink ||
        `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            address || centre.name,
        )}`;

    return (
        <li className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-5">
            <div className="min-w-0 flex-1 basis-64">
                <h2 className="text-xl">{centre.name}</h2>
                <a
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center gap-1.5 font-medium text-night underline underline-offset-4"
                    href={mapUrl}
                >
                    <MapPin size={18} aria-hidden="true" className="shrink-0" />
                    {address || "View location"}
                </a>
                <p className="text-slate">
                    {centre.hours
                        ? `Open ${centre.hours} IST`
                        : "Opening hours not provided"}
                </p>
            </div>
            <Button type="button" onClick={() => choose("Drop-off", centre.id)}>
                Select centre
            </Button>
        </li>
    );
}

export default function CollectionCentres({
    centres,
    loading,
    error,
    retry,
    choose,
}) {
    if (loading)
        return (
            <LoadingBlocks label="Loading collection centres…">
                <Skeleton className="h-72 rounded-panel" />
            </LoadingBlocks>
        );

    if (error) return <ErrorNote onRetry={retry}>{error}</ErrorNote>;

    if (!centres.length) {
        return (
            <EmptyState icon={Landmark}>
                No collection centre has signed up yet. Check back soon, new centres
                appear here as they join.
            </EmptyState>
        );
    }

    return (
        <ul className="divide-y divide-rule rounded-panel border border-rule bg-paper px-5 lg:px-7">
            {centres.map((centre) => (
                <Centre key={centre.id} centre={centre} choose={choose} />
            ))}
        </ul>
    );
}
