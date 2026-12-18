import { BedDouble, Gift, Truck, Warehouse } from "lucide-react";

// How each role is shown to people choosing one. Display only.
export const roleTiles = [
    {
        id: "volunteer",
        title: "Volunteer",
        icon: Truck,
        line: "Claim a pickup, collect it from a centre and drive it to a shelter.",
    },
    {
        id: "shelter",
        title: "Shelter",
        icon: BedDouble,
        line: "Post what you need tonight and confirm what arrives.",
    },
    {
        id: "collectionCentre",
        title: "Collection centre",
        icon: Warehouse,
        line: "Count donations in and hand them over to volunteers.",
    },
    {
        id: "donor",
        title: "Donor",
        icon: Gift,
        line: "Drop off blankets and woollens, or ask for a home pickup.",
    },
];
