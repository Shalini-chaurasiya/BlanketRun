import {
    ScanCommand,
    QueryCommand,
    GetCommand,
    TransactWriteCommand
} from "@aws-sdk/lib-dynamodb";

import docClient from "../config/dynamodb.js";
import { describeItems, notify } from "../utils/notify.js";


// ================= TABLE CONFIGURATION =================

const USERS_TABLE =
    process.env.USERS_TABLE;

const DONATIONS_TABLE =
    process.env.DONATIONS_TABLE ||
    "BlanketRunDonations";

const EVENTS_TABLE =
    process.env.CENTRE_EVENTS_TABLE ||
    "BlanketRunCentreEvents";


// ================= VALID ITEM TYPES =================

const validItems = [
    "blanket",
    "jacket",
    "sweater",
    "gloves",
    "socks"
];


// ================= VALID DONATION MODES =================

const validModes = [
    "Drop-off",
    "Home pickup"
];


// ================= VALID ITEM CONDITIONS =================

const validConditions = [
    "Good",
    "Needs mild cleaning"
];

const isWithinOpeningHours = (time, openingTime, closingTime) => {
    if (!openingTime || !closingTime) return true;

    const toMinutes = (value) => {
        const [hours, minutes] = value.split(":").map(Number);
        return hours * 60 + minutes;
    };

    const selected = toMinutes(time);
    const opens = toMinutes(openingTime);
    const closes = toMinutes(closingTime);

    return opens < closes
        ? selected >= opens && selected < closes
        : selected >= opens || selected < closes;
};


// ================= ERROR RESPONSE =================

const sendError = (res, status, message) => {

    return res.status(status).json({

        success: false,

        message
    });
};


// ================= VALIDATE DONATION ID =================

const validId = (id) => {

    return (

        typeof id === "string" &&

        /^[a-zA-Z0-9_-]{8,80}$/.test(id)
    );
};


// ================= FETCH COLLECTION CENTRES =================

const fetchCentres = async () => {

    const centres = [];

    let lastKey;

    do {

        const result = await docClient.send(

            new ScanCommand({

                TableName: USERS_TABLE,

                FilterExpression:

                    "#role = :role AND " +
                    "isProfileComplete = :complete",

                ProjectionExpression:
                    "userId, #name, #profile.centreName, " +
                    "#profile.#address, #profile.city, " +
                    "#profile.#state, #profile.pincode, " +
                    "#profile.openingTime, #profile.closingTime, " +
                    "#profile.mapsLink",

                ExpressionAttributeNames: {

                    "#role": "role",

                    "#name": "name",

                    "#profile": "profile",

                    "#address": "address",
                    "#state": "state"
                },

                ExpressionAttributeValues: {

                    ":role": "collectionCentre",

                    ":complete": true
                },

                ExclusiveStartKey: lastKey
            })
        );


        centres.push(...(result.Items || []));

        lastKey = result.LastEvaluatedKey;

    } while (lastKey);


    return centres.map((centre) => {

        const profile = centre.profile || {};

        return {

            id: centre.userId,

            name: profile.centreName || centre.name,

            address: profile.address || "",

            city: profile.city || "",

            state: profile.state || "",

            pincode: profile.pincode || "",

            openingTime: profile.openingTime || "",

            closingTime: profile.closingTime || "",

            hours:
                profile.openingTime && profile.closingTime
                    ? `${profile.openingTime}–${profile.closingTime}`
                    : "",

            googleMapsLink:
                profile.mapsLink || ""
        };
    });
};


// ================= GET COLLECTION CENTRES =================

export const getCentres = async (req, res) => {

    try {

        const centres = await fetchCentres();

        return res.status(200).json({

            success: true,

            message:
                "Collection centres fetched successfully",

            centres
        });


    } catch (error) {

        console.error(
            "Fetch centres error:",
            error.message
        );

        return sendError(
            res,
            500,
            "Unable to fetch collection centres"
        );
    }
};


// ================= CREATE PHYSICAL DONATION =================

export const createDonation = async (req, res) => {

    try {

        const {

            donationId,

            centreId,

            itemType,

            quantity,

            condition,

            mode,

            date,

            time,

            address,
            pickupLocation,

            notes

        } = req.body || {};


        // ================= DONOR DETAILS =================

        const donorId = req.user.userId;

        const donorName = req.user.name;


        // ================= VALIDATE DONATION ID =================

        if (!validId(donationId)) {

            return sendError(
                res,
                400,
                "A valid donation ID is required"
            );
        }


        // ================= VALIDATE COLLECTION CENTRE =================

        if (
            typeof centreId !== "string" ||
            !centreId.trim()
        ) {

            return sendError(
                res,
                400,
                "Please select a collection centre"
            );
        }


        // ================= VALIDATE ITEM TYPE =================

        if (!validItems.includes(itemType)) {

            return sendError(
                res,
                400,
                "Please select a valid item type"
            );
        }


        // ================= VALIDATE QUANTITY =================

        if (
            !Number.isSafeInteger(quantity) ||
            quantity < 1 ||
            quantity > 99999
        ) {

            return sendError(
                res,
                400,
                "Quantity must be between 1 and 99999"
            );
        }


        // ================= VALIDATE CONDITION =================

        if (!validConditions.includes(condition)) {

            return sendError(
                res,
                400,
                "Please select a valid item condition"
            );
        }


        // ================= VALIDATE DONATION MODE =================

        if (!validModes.includes(mode)) {

            return sendError(
                res,
                400,
                "Invalid donation mode"
            );
        }


        // ================= VALIDATE DATE =================

        if (
            typeof date !== "string" ||
            !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
            !Number.isFinite(Date.parse(date)) ||
            new Date(date)
                .toISOString()
                .slice(0, 10) !== date
        ) {

            return sendError(
                res,
                400,
                "Please enter a valid date"
            );
        }


        // ================= VALIDATE TIME =================

        if (
            typeof time !== "string" ||
            !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)
        ) {

            return sendError(
                res,
                400,
                "Please enter a valid time"
            );
        }


        // ================= PREVENT PAST BOOKINGS =================

        const scheduledTime = new Date(
            `${date}T${time}:00+05:30`
        );

        if (scheduledTime.getTime() <= Date.now()) {

            return sendError(
                res,
                400,
                "Please select a future date and time"
            );
        }


        // Only store a validated pin on the donor's home pickup record.
        if (pickupLocation !== undefined && (
            mode !== "Home pickup" ||
            !Number.isFinite(pickupLocation?.latitude) ||
            !Number.isFinite(pickupLocation?.longitude) ||
            Math.abs(pickupLocation.latitude) > 90 ||
            Math.abs(pickupLocation.longitude) > 180
        )) {
            return sendError(res, 400, "Invalid pickup location");
        }

        if (mode === "Home pickup") {

            if (
                typeof address !== "string" ||
                address.trim().length < 5 ||
                address.trim().length > 300
            ) {

                return sendError(
                    res,
                    400,
                    "Please enter a valid pickup address"
                );
            }
        }


        // ================= VALIDATE NOTES =================

        if (
            notes !== undefined &&
            (
                typeof notes !== "string" ||
                notes.length > 500
            )
        ) {

            return sendError(
                res,
                400,
                "Notes must contain at most 500 characters"
            );
        }


        // ================= VERIFY COLLECTION CENTRE =================

        const centres = await fetchCentres();

        const centre = centres.find(
            (item) => item.id === centreId
        );


        if (!centre) {

            return sendError(
                res,
                404,
                "Collection centre not found"
            );
        }

        if (
            mode === "Drop-off" &&
            !isWithinOpeningHours(
                time,
                centre.openingTime,
                centre.closingTime
            )
        ) {
            return sendError(
                res,
                400,
                "Choose a time within the collection centre's opening hours"
            );
        }


        const now = new Date().toISOString();
        const centreAddress = [
            centre.address,
            centre.city,
            centre.state,
            centre.pincode
        ]
            .filter(Boolean)
            .join(", ");


        // ================= CREATE DONATION RECORD =================

        const donation = {

            donationId,

            donorId,

            donorName,

            centreId,

            centreName: centre.name,

            centreAddress,

            donationType: "Physical",

            itemType,

            quantity,

            condition,

            mode,

            date,

            time,

            scheduledAt: scheduledTime.toISOString(),
            ...(pickupLocation && {
                pickupLocation: {
                    latitude: pickupLocation.latitude,
                    longitude: pickupLocation.longitude
                }
            }),

            address:
                mode === "Home pickup"
                    ? address.trim()
                    : "",

            notes: notes?.trim() || "",

            status: "Scheduled",

            version: 1,

            ...(mode === "Home pickup"
                ? {
                    pickupStatus: "Available",
                    pickupVersion: 1
                }
                : {}),

            createdAt: now,

            updatedAt: now
        };


        // ================= CREATE CENTRE EVENT =================

        // This record appears inside Incoming Donations.

        const centreEvent = {

            centreId,

            id: donationId,

            donationId,

            donorId,

            donor: donorName,

            centreName: centre.name,

            centreAddress,

            itemType,

            expected: quantity,

            condition,

            mode,

            date,

            time,

            address:
                mode === "Home pickup"
                    ? address.trim()
                    : "",

            notes: notes?.trim() || "",

            status: "Expected",

            donorManaged: true,

            ...(mode === "Home pickup"
                ? {
                    pickupStatus: "Available",
                    pickupVersion: 1
                }
                : {}),

            createdAt: now,

            updatedAt: now
        };


        // ================= TRANSACTIONAL WRITE =================

        // Both records must be created together.

        await docClient.send(

            new TransactWriteCommand({

                TransactItems: [

                    {
                        Put: {

                            TableName: DONATIONS_TABLE,

                            Item: donation,

                            ConditionExpression:
                                "attribute_not_exists(donationId)"
                        }
                    },

                    {
                        Put: {

                            TableName: EVENTS_TABLE,

                            Item: centreEvent,

                            ConditionExpression:
                                "attribute_not_exists(centreId)"
                        }
                    }
                ]
            })
        );


        // ================= NOTIFICATIONS =================

        const items = describeItems(quantity, itemType);
        const slot = `${date} at ${time} IST`;

        await notify([
            {
                userId: centreId,
                type: "donation_scheduled",
                about: "donation",
                title: "Donation scheduled",
                message: mode === "Home pickup"
                    ? `${donorName} asked for a home pickup of ${items} on ${slot}.`
                    : `${donorName} will drop off ${items} on ${slot}.`
            },
            {
                // A receipt of the donor's own action, so not unread.
                userId: donorId,
                type: "donation_scheduled",
                about: "donation",
                title: "Donation scheduled",
                message: `${items} for ${centre.name} on ${slot}.`,
                read: true
            }
        ]);


        // ================= SUCCESS RESPONSE =================

        return res.status(201).json({

            success: true,

            message: "Donation scheduled successfully",

            donation
        });


    } catch (error) {

        if (
            error.name === "TransactionCanceledException" &&
            error.CancellationReasons?.some(

                (reason) =>

                    [
                        "ConditionalCheckFailed",
                        "TransactionConflict"
                    ].includes(reason.Code)
            )
        ) {

            return sendError(
                res,
                409,
                "Donation already exists or has changed. Please refresh."
            );
        }


        console.error(
            "Create donation error:",
            error.message
        );


        return sendError(
            res,
            500,
            "Unable to schedule donation"
        );
    }
};


// ================= GET MY DONATIONS =================

export const getMyDonations = async (req, res) => {

    try {

        const donorId = req.user.userId;

        const donations = [];

        let lastKey;


        do {

            const result = await docClient.send(

                new QueryCommand({

                    TableName: DONATIONS_TABLE,

                    IndexName: "DonorIndex",

                    KeyConditionExpression:
                        "donorId = :donorId",

                    ExpressionAttributeValues: {

                        ":donorId": donorId
                    },

                    ScanIndexForward: false,

                    ExclusiveStartKey: lastKey
                })
            );


            donations.push(
                ...(result.Items || [])
            );


            lastKey = result.LastEvaluatedKey;

        } while (lastKey);


        // ================= DASHBOARD STATISTICS =================

        const stats = {

            totalDonations: donations.length,


            scheduledDonations: donations.filter(

                (donation) =>
                    donation.status === "Scheduled"

            ).length,


            completedDonations: donations.filter(

                (donation) =>
                    donation.status === "Completed"

            ).length,


            cancelledDonations: donations.filter(

                (donation) =>
                    donation.status === "Cancelled"

            ).length,


            upcomingPickups: donations.filter(

                (donation) =>

                    donation.mode === "Home pickup" &&

                    donation.status === "Scheduled" &&

                    Date.parse(donation.scheduledAt) > Date.now()

            ).length,


            totalItemsDonated: donations

                .filter(
                    (donation) =>

                        donation.donationType === "Physical" &&

                        donation.status === "Completed"
                )

                .reduce(

                    (total, donation) =>

                        total + (donation.receivedQuantity ?? 0),

                    0
                )
        };


        return res.status(200).json({

            success: true,

            message: "Donations fetched successfully",

            donations,

            stats
        });


    } catch (error) {

        console.error(
            "Fetch donations error:",
            error.message
        );


        return sendError(
            res,
            500,
            "Unable to fetch donations"
        );
    }
};


// ================= GET SINGLE DONATION =================

export const getDonationById = async (req, res) => {

    try {

        const { donationId } = req.params;


        if (!validId(donationId)) {

            return sendError(
                res,
                400,
                "Invalid donation ID"
            );
        }


        const result = await docClient.send(

            new GetCommand({

                TableName: DONATIONS_TABLE,

                Key: {
                    donationId
                },

                ConsistentRead: true
            })
        );


        const donation = result.Item;


        // Verify ownership

        if (
            !donation ||
            donation.donorId !== req.user.userId
        ) {

            return sendError(
                res,
                404,
                "Donation not found"
            );
        }


        return res.status(200).json({

            success: true,

            donation
        });


    } catch (error) {

        console.error(
            "Fetch donation error:",
            error.message
        );


        return sendError(
            res,
            500,
            "Unable to fetch donation"
        );
    }
};


// ================= CANCEL DONATION =================

export const cancelDonation = async (req, res) => {

    try {

        const { donationId } = req.params;

        const donorId = req.user.userId;


        if (!validId(donationId)) {

            return sendError(
                res,
                400,
                "Invalid donation ID"
            );
        }


        // ================= FETCH DONATION =================

        const result = await docClient.send(

            new GetCommand({

                TableName: DONATIONS_TABLE,

                Key: {
                    donationId
                },

                ConsistentRead: true
            })
        );


        const donation = result.Item;


        // ================= VERIFY OWNERSHIP =================

        if (
            !donation ||
            donation.donorId !== donorId
        ) {

            return sendError(
                res,
                404,
                "Donation not found"
            );
        }


        // ================= VERIFY STATUS =================

        if (
            donation.status !== "Scheduled" ||
            donation.donationType !== "Physical"
        ) {

            return sendError(
                res,
                409,
                "Only scheduled physical donations can be cancelled"
            );
        }

        const isHomePickup = donation.mode === "Home pickup";
        const pickupStatus = donation.pickupStatus ?? "Available";
        const pickupVersion = donation.pickupVersion ?? 0;

        if (
            isHomePickup &&
            !["Available", "Claimed"].includes(pickupStatus)
        ) {
            return sendError(
                res,
                409,
                "A home pickup cannot be cancelled after collection has started"
            );
        }


        const now = new Date().toISOString();

        const donationValues = {
            ":cancelled": "Cancelled",
            ":scheduled": "Scheduled",
            ":donorId": donorId,
            ":version": donation.version,
            ":one": 1,
            ":now": now
        };
        const donationNames = {
            "#status": "status",
            "#version": "version"
        };
        let donationUpdateExpression =
            "SET #status = :cancelled, updatedAt = :now, cancelledAt = :now";
        let donationConditionExpression =
            "donorId = :donorId AND #status = :scheduled AND #version = :version";

        const eventValues = {
            ":cancelled": "Cancelled",
            ":expected": "Expected",
            ":donorId": donorId,
            ":donationId": donationId,
            ":now": now
        };
        const eventNames = {
            "#status": "status"
        };
        let eventUpdateExpression =
            "SET #status = :cancelled, updatedAt = :now";
        let eventConditionExpression =
            "#status = :expected AND donorId = :donorId AND donationId = :donationId";

        if (isHomePickup) {
            donationValues[":pickupCancelled"] = "Cancelled";
            donationValues[":nextPickupVersion"] = pickupVersion + 1;
            donationUpdateExpression +=
                ", pickupStatus = :pickupCancelled, pickupVersion = :nextPickupVersion " +
                "REMOVE assignedVolunteerId, assignedVolunteerName, pickupContact";
            if (donation.pickupStatus === undefined) {
                donationConditionExpression +=
                    " AND attribute_not_exists(pickupStatus)";
                eventConditionExpression +=
                    " AND attribute_not_exists(pickupStatus)";
            } else {
                donationValues[":pickupStatus"] = pickupStatus;
                eventValues[":pickupStatus"] = pickupStatus;
                donationConditionExpression +=
                    " AND pickupStatus = :pickupStatus";
                eventConditionExpression +=
                    " AND pickupStatus = :pickupStatus";
            }
            if (donation.pickupVersion === undefined) {
                donationConditionExpression +=
                    " AND attribute_not_exists(pickupVersion)";
                eventConditionExpression +=
                    " AND attribute_not_exists(pickupVersion)";
            } else {
                donationValues[":pickupVersion"] = pickupVersion;
                eventValues[":pickupVersion"] = pickupVersion;
                donationConditionExpression +=
                    " AND pickupVersion = :pickupVersion";
                eventConditionExpression +=
                    " AND pickupVersion = :pickupVersion";
            }

            eventValues[":pickupCancelled"] = "Cancelled";
            eventValues[":nextPickupVersion"] = pickupVersion + 1;
            eventUpdateExpression +=
                ", pickupStatus = :pickupCancelled, pickupVersion = :nextPickupVersion " +
                "REMOVE assignedVolunteerId, assignedVolunteerName";
        }


        // ================= UPDATE BOTH TABLES =================

        await docClient.send(

            new TransactWriteCommand({

                TransactItems: [

                    {
                        Update: {

                            TableName: DONATIONS_TABLE,

                            Key: {
                                donationId
                            },

                            UpdateExpression:
                                donationUpdateExpression + " ADD #version :one",

                            ConditionExpression:
                                donationConditionExpression,

                            ExpressionAttributeNames: donationNames,

                            ExpressionAttributeValues: donationValues
                        }
                    },


                    {
                        Update: {

                            TableName: EVENTS_TABLE,

                            Key: {

                                centreId: donation.centreId,

                                id: donationId
                            },

                            UpdateExpression:
                                eventUpdateExpression,

                            ConditionExpression:
                                eventConditionExpression,

                            ExpressionAttributeNames: {
                                ...eventNames
                            },

                            ExpressionAttributeValues: {
                                ...eventValues
                            }
                        }
                    }
                ]
            })
        );


        const items = describeItems(donation.quantity, donation.itemType);

        await notify([
            {
                userId: donation.centreId,
                type: "donation_cancelled",
                about: "donation",
                title: "Donation cancelled",
                message: `${donation.donorName} cancelled ${items} planned for ${donation.date}.`
            },
            {
                userId: donation.assignedVolunteerId,
                type: "pickup_cancelled",
                about: "donation",
                title: "Pickup cancelled",
                message: `The donor cancelled the home pickup of ${items}. You do not need to go.`
            }
        ]);


        return res.status(200).json({

            success: true,

            message: "Donation cancelled successfully"
        });


    } catch (error) {

        if (
            error.name === "TransactionCanceledException" &&
            error.CancellationReasons?.some(

                (reason) =>

                    [
                        "ConditionalCheckFailed",
                        "TransactionConflict"
                    ].includes(reason.Code)
            )
        ) {

            return sendError(
                res,
                409,
                "Donation has already been processed or changed"
            );
        }


        console.error(
            "Cancel donation error:",
            error.message
        );


        return sendError(
            res,
            500,
            "Unable to cancel donation"
        );
    }
};