import { Phone } from "lucide-react";

export default function VolunteerProfile({ name, contact }) {
    const phone = contact?.phone;
    return (
        <details className="mt-2 text-sm">
            <summary className="cursor-pointer font-semibold text-primary">
                View volunteer profile
            </summary>
            <div className="mt-2 rounded-xl bg-cream p-3">
                <p className="font-semibold">{name || "Assigned volunteer"}</p>
                {contact?.vehicleType && <p>Vehicle: {contact.vehicleType}</p>}
                {/^[6-9]\d{9}$/.test(phone) ? (
                    <a href={"tel:+91" + phone} className="mt-2 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-white">
                        <Phone size={16} /> Call +91 {phone}
                    </a>
                ) : <p>Phone number unavailable</p>}
            </div>
        </details>
    );
}
