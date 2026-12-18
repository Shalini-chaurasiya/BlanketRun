import { Package } from "lucide-react";

// Drawn on lucide's grid (24×24, 2px stroke, round caps) because lucide has
// no blanket icon.
const paths = {
    blanket: (
        <>
            <path d="M20 4H7.5a4 4 0 0 0 0 8H20z" />
            <path d="M20 12v8H7.5a4 4 0 0 1 0-8" />
            <path d="M15.5 4v8" />
            <path d="M15.5 16v4" />
        </>
    ),
    jacket: (
        <>
            <path d="M9 3 4.5 5 2 15h4v6h12v-6h4L19.5 5 15 3" />
            <path d="m9 3 3 4 3-4" />
            <path d="M12 7v14" />
            <path d="M6 15v-4" />
            <path d="M18 15v-4" />
        </>
    ),
    sweater: (
        <>
            <path d="M8.5 3 4.5 5 2 15h4v6h12v-6h4L19.5 5l-4-2" />
            <path d="M8.5 3a3.5 3.5 0 0 0 7 0" />
            <path d="M6 17.5h12" />
            <path d="m8.5 13 1.75-2L12 13l1.75-2 1.75 2" />
        </>
    ),
};

export default function ItemIcon({ type, size = 24, className = "" }) {
    if (!paths[type]) {
        return <Package size={size} aria-hidden="true" className={className} />;
    }

    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className={className}
        >
            {paths[type]}
        </svg>
    );
}
