import { useEffect, useId, useState } from "react";
import { Phone, UserRound } from "lucide-react";
import API from "../../services/api.js";
import { action, secondaryAction } from "./dashboardStyles.js";

export default function PickupProfile({ donationId, showDonor = false, showPhone = false }) {
    const [open, setOpen] = useState(false);
    const panelId = useId();
    const role = showDonor ? "donor" : "volunteer";
    const path = (showDonor ? "/home-pickups/" : "/donations/") +
        encodeURIComponent(donationId) + "/" + role + "-contact";

    return (
        <div className="mt-2 text-sm">
            {showPhone && <ContactPhone key={path} path={path} role={role} />}
            <button type="button" className={secondaryAction + " mt-2"} aria-expanded={open}
                aria-controls={panelId} onClick={() => setOpen(value => !value)}>
                <UserRound size={17} aria-hidden="true" />
                {open ? "Hide" : "View"} {role} profile
            </button>
            <div id={panelId} hidden={!open}>
                {open && <ProfileDetails key={path} path={path} role={role} hidePhone={showPhone} />}
            </div>
        </div>
    );
}

function PhoneLink({ phone, role }) {
    return /^[6-9]\d{9}$/.test(phone) ? (
        <a className={action + " flex-wrap"} href={"tel:+91" + phone}>
            <Phone size={16} aria-hidden="true" /> Call {role} +91 {phone}
        </a>
    ) : <p>Phone number unavailable</p>;
}

export function ContactPhone({ path, role }) {
    return <div><ProfileDetails path={path} role={role} phoneOnly /></div>;
}

function ProfileDetails({ path, role, phoneOnly, hidePhone }) {
    const [profile, setProfile] = useState(null);
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        const { signal } = controller;
        API.get(path, { signal })
            .then(({ data }) => {
                if (!signal.aborted) setProfile(data);
            })
            .catch(() => {
                if (!signal.aborted) setProfile(false);
            });
        return () => controller.abort();
    }, [path, attempt]);

    if (profile === null) return <p role="status">Loading profile...</p>;
    if (!profile) return (
        <p role="alert">Profile unavailable. <button type="button" className="underline"
            onClick={() => { setProfile(null); setAttempt(value => value + 1); }}>Retry</button></p>
    );

    if (phoneOnly) return <PhoneLink phone={profile.phone} role={role} />;
    return (
        <div className="mt-2 space-y-1 rounded-xl bg-cream p-3 text-stone-900 wrap-anywhere">
            <p className="font-bold">{profile.name}</p>
            {profile.city && <p>City: {profile.city}</p>}
            {profile.pickupAddress && <p>Pickup address: {profile.pickupAddress}</p>}
            {profile.vehicleType && <p>Vehicle: {profile.vehicleType}</p>}
            {profile.availability && <p>Availability: {profile.availability}</p>}
            {!hidePhone && <PhoneLink phone={profile.phone} role={role} />}
        </div>
    );
}
