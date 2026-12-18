import { Link } from "react-router-dom";
import Logo from "./Logo.jsx";
import { onPine } from "./styles.js";

// The bar on pages outside the dashboards: brand, then one link or a name.
export default function SimpleBar({ children, className = "max-w-5xl" }) {
    return (
        <header className={onPine}>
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
