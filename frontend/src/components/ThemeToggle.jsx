import { useState } from "react";
import { Moon, Sun } from "lucide-react";

export default function ThemeToggle({ className = "" }) {
    const [dark, setDark] = useState(() => document.documentElement.dataset.theme === "dark");
    const label = dark ? "Switch to light mode" : "Switch to dark mode";

    function toggleTheme() {
        const theme = dark ? "light" : "dark";
        document.documentElement.dataset.theme = theme;
        setDark(!dark);
        try {
            localStorage.setItem("blanketrun-theme", theme);
        } catch {
            // The current page still supports switching when storage is blocked.
        }
    }

    return (
        <button
            type="button"
            aria-label={label}
            title={label}
            onClick={toggleTheme}
            className={"inline-flex size-10 shrink-0 items-center justify-center rounded-full text-white transition hover:bg-white/15 focus-visible:outline-white " + className}
        >
            {dark ? <Sun size={21} aria-hidden="true" /> : <Moon size={21} aria-hidden="true" />}
        </button>
    );
}
