import { Landmark } from "lucide-react";
import { panel, action, linkButton } from "../../components/dashboard/dashboardStyles.js";

export default function CollectionCentres({
    centres,
    loading,
    error,
    retry,
    choose,
}) {
    if (loading) return <p role="status">Loading collection centres…</p>;

    if (error) {
        return (
            <p role="alert" className={panel}>
                {error}{" "}
                <button className={linkButton} onClick={retry}>
                    Retry
                </button>
            </p>
        );
    }

    if (!centres.length) {
        return <p className={panel}>No collection centres are available yet.</p>;
    }

    return centres.map((centre) => {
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
            <article
                className={panel + " flex flex-wrap items-center gap-5"}
                key={centre.id}
            >
                <Landmark
                    className="rounded-xl bg-[#e6f1da] p-4"
                    size={80}
                />
                <div className="grow space-y-1">
                    <h2 className="text-xl font-bold">{centre.name}</h2>
                    <a
                        target="_blank"
                        rel="noopener noreferrer"
                        className={linkButton}
                        href={mapUrl}
                    >
                        {address || "View location"}
                    </a>
                    <p>
                        {centre.hours
                            ? `${centre.hours} IST`
                            : "Opening hours not provided"}
                    </p>
                </div>
                <button
                    className={action}
                    onClick={() => choose("Drop-off", centre.id)}
                >
                    Select centre →
                </button>
            </article>
        );
    });
}
