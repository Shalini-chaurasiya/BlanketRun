// Which dashboard section a notification opens, per role.
const targets = {
    donor: ({ type }) =>
        type === "donation_received" ? "Donation History" : "My Donations",

    volunteer: ({ type, about }) => {
        if (about === "donation") return "Home Pickups";
        return ["delivery_completed", "return_confirmed"].includes(type)
            ? "Delivery History"
            : "Dashboard";
    },

    collectionCentre: ({ type, about }) => {
        if (about === "donation") {
            return type === "donation_cancelled" ? "History" : "Collection";
        }
        return ["delivery_completed", "pickup_cancelled"].includes(type)
            ? "History"
            : "Pickups";
    },

    shelter: ({ type }) =>
        type === "pickup_cancelled" ? "My Requirements" : "Incoming Deliveries",
};

export const targetFor = (role, notification) =>
    targets[role]?.(notification);
