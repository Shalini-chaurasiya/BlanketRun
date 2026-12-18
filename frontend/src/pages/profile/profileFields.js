export const roles = {
    donor: ["Donor", "/donor/dashboard"],
    volunteer: ["Volunteer", "/volunteer/dashboard"],
    collectionCentre: ["Collection centre", "/centre/dashboard"],
    shelter: ["Shelter", "/shelter/dashboard"]
};

// How saved option values read on screen. The values themselves stay the same.
const optionLabels = {
    walking: "On foot",
    bicycle: "Bicycle",
    bike: "Bike or scooter",
    car: "Car",
    van: "Van",
    truck: "Truck",
    weekdays: "Weekdays",
    weekends: "Weekends",
    everyday: "Every day",
    flexible: "Flexible"
};

export const optionLabel = (value) => optionLabels[value] || value;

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
