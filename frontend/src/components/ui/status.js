import {
    Ban,
    CircleCheck,
    CircleDashed,
    Clock,
    PackageCheck,
    Tag,
    TimerOff,
    TriangleAlert,
    Truck,
    Undo2,
    UserCheck,
} from "lucide-react";

// Every status the API returns, mapped to one tone, icon and label.
// Keys are lower case, so "In Transit" and "in transit" are the same.
const statuses = {
    // Open and waiting for someone
    available: ["available", Tag, "Available"],
    open: ["available", CircleDashed, "Open"],
    partial: ["available", CircleDashed, "Partly received"],
    expected: ["available", Clock, "Expected"],
    scheduled: ["available", Clock, "Scheduled"],

    // Someone has taken it
    claimed: ["claimed", UserCheck, "Claimed"],
    reserved: ["claimed", UserCheck, "Reserved"],
    allocated: ["claimed", UserCheck, "All on the way"],

    // Moving
    collected: ["transit", Truck, "In transit"],
    "in transit": ["transit", Truck, "In transit"],
    outgoing: ["transit", Truck, "In transit"],

    // Done
    delivered: ["done", PackageCheck, "Delivered"],
    confirmed: ["done", CircleCheck, "Confirmed by shelter"],
    verified: ["done", CircleCheck, "Verified by centre"],
    fulfilled: ["done", CircleCheck, "Fulfilled"],
    completed: ["done", CircleCheck, "Completed"],
    received: ["done", PackageCheck, "Received"],
    "walk-in": ["done", PackageCheck, "Walk-in"],

    // Closed without a delivery
    cancelled: ["closed", Ban, "Cancelled"],
    released: ["closed", Ban, "Released"],
    correction: ["closed", CircleDashed, "Correction"],
    returned: ["closed", Undo2, "Returned to centre"],
    reassigned: ["closed", Truck, "Sent to another shelter"],
    expired: ["closed", TimerOff, "Claim expired, back in stock"],

    // Waiting on the centre
    return_pending: ["returning", Undo2, "Return awaiting centre"],
    "return pending": ["returning", Undo2, "Return awaiting centre"],
    "return requested": ["returning", Undo2, "Return requested"],

    // Needs a person
    changed: ["urgent", TriangleAlert, "Requirement changed"],
    low: ["urgent", TriangleAlert, "Low stock"],
};

export const statusFor = (value) => {
    const [tone, icon, label] = statuses[String(value).toLowerCase()] || [
        "closed",
        CircleDashed,
        value,
    ];
    return { tone, icon, label };
};
