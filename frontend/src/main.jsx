import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

import App from "./App.jsx";

import { AuthProvider } from "./context/AuthContext.jsx";


// ================= LEAFLET MAP STYLES =================

import "leaflet/dist/leaflet.css";


// ================= GLOBAL STYLES =================

import "./index.css";


// ================= PASSWORD RESET HANDLING =================

// Handle password reset links received through email

const params = new URLSearchParams(
    window.location.search
);

if (
    window.location.pathname === "/" &&
    params.get("reset-password") === "1"
) {

    window.history.replaceState(
        window.history.state,
        "",
        `/reset-password${window.location.hash}`
    );
}


// ================= RENDER APPLICATION =================

createRoot(document.getElementById("root")).render(
    <StrictMode>
        <BrowserRouter>
            <AuthProvider>
                <App />
            </AuthProvider>
        </BrowserRouter>
    </StrictMode>
);