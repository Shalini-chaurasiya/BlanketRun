import { Link } from "react-router-dom";
import Logo from "./Logo.jsx";

// The bar on pages outside the dashboards: brand, then one link or a name.
// It is see-through, so it needs a night surface behind it.
export default function SimpleBar({ children, className = "max-w-5xl" }) {
    return (
        <header className="on-night text-paper">
            <div
                className={`mx-auto flex h-16 items-center justify-between gap-4 px-5 sm:px-8 ${className}`}
            >
                <Link to="/" className="flex min-h-11 items-center rounded-control">
                    <Logo light />
                </Link>
                {children}
            </div>
        </header>
    );
}
