export const roles = {
    donor: ["Donor", "/donor/dashboard"],
    volunteer: ["Volunteer", "/volunteer/dashboard"],
    collectionCentre: ["Collection Centre", "/centre/dashboard"],
    shelter: ["Shelter", "/shelter/dashboard"]
};

const extra = {
    donor: [],
    volunteer: [
        ["vehicleType", "Vehicle", ["walking", "bicycle", "bike", "car", "van", "truck"]],
        ["availability", "Availability", ["weekdays", "weekends", "everyday", "flexible"]]
    ],
    collectionCentre: [
        ["centreName", "Collection centre name"],
        ["openingTime", "Opening time", "time"],
        ["closingTime", "Closing time", "time"]
    ],
    shelter: [["shelterName", "Shelter name"], ["capacity", "Accommodation capacity", "number"]]
};

export function fieldsFor(role) {
    return [
        ["phone", "Mobile number", "tel"],
        ["address", "Street address"],
        ["city", "City"],
        ["pincode", "PIN code"],
        ...extra[role],
        ...(["collectionCentre", "shelter"].includes(role) ? [["mapsLink", "Google Maps link", "url"]] : [])
    ];
}
