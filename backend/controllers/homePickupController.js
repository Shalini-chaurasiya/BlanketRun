import {
    GetCommand,
    ScanCommand,
    TransactWriteCommand
} from "@aws-sdk/lib-dynamodb";

import docClient from "../config/dynamodb.js";
import { describeItems, notify } from "../utils/notify.js";

const DONATIONS_TABLE =
    process.env.DONATIONS_TABLE ||
    "BlanketRunDonations";

const EVENTS_TABLE =
    process.env.CENTRE_EVENTS_TABLE ||
    "BlanketRunCentreEvents";

const sendError = (res, status, message) =>
    res.status(status).json({
        success: false,
        message
    });

const conflict = (res) =>
    sendError(
        res,
        409,
        "This home pickup has changed. Refresh and try again."
    );

const validId = (id) =>
    typeof id === "string" &&
    /^[a-zA-Z0-9_-]{8,80}$/.test(id);

const pickupRow = (donation, volunteerId) => {
    const assigned =
        donation.assignedVolunteerId === volunteerId;

    return {
        donationId: donation.donationId,
        pickupVersion: donation.pickupVersion ?? 0,
        pickupStatus: donation.pickupStatus ?? "Available",
        isAssigned: assigned,
        itemType: donation.itemType,
        quantity: donation.quantity,
        date: donation.date,
        time: donation.time,
        scheduledAt: donation.scheduledAt,
        centreId: donation.centreId,
        centreName: donation.centreName,
        centreAddress: donation.centreAddress || "",
        ...(assigned
            ? {
                donorName: donation.donorName,
                ...(donation.pickupStatus === "Claimed"
                    ? { address: donation.address, pickupLocation: donation.pickupLocation }
                    : {})
            }
            : {})
    };
};

const pickupProfile = (targetRole) => async (req, res) => {
    const showDonor = targetRole === "donor";
    const { donationId } = req.params;
    if (!validId(donationId)) return sendError(res, 400, "Invalid donation ID");

    res.set("Cache-Control", "no-store");
    try {
        const { Item: pickup } = await docClient.send(new GetCommand({
            TableName: DONATIONS_TABLE,
            Key: { donationId },
            ConsistentRead: true
        }));
        if (
            pickup?.mode !== "Home pickup" ||
            pickup.status !== "Scheduled" ||
            pickup.pickupStatus !== "Claimed" ||
            !pickup.assignedVolunteerId || !pickup.donorId ||
            (showDonor ? pickup.assignedVolunteerId : pickup.donorId) !== req.user.userId
        ) {
            return sendError(res, 404, "Active pickup not found");
        }

        // The user table is keyed by email, while pickups store user IDs.
        const targetId = showDonor ? pickup.donorId : pickup.assignedVolunteerId;
        let cursor;
        do {
            const page = await docClient.send(new ScanCommand({
                TableName: process.env.USERS_TABLE,
                FilterExpression: "userId = :id AND #role = :role",
                ExpressionAttributeNames: { "#role": "role", "#profile": "profile", "#phone": "phone", "#name": "name" },
                ExpressionAttributeValues: { ":id": targetId, ":role": targetRole },
                ProjectionExpression: "#name, #profile.#phone, #profile.city" +
                    (showDonor ? "" : ", #profile.vehicleType, #profile.availability"),
                ExclusiveStartKey: cursor,
                ConsistentRead: true
            }));
            const person = page.Items?.[0];
            if (person) {
                const profile = person.profile || {};
                return res.status(200).json({
                    name: person.name,
                    city: profile.city,
                    phone: /^[6-9]\d{9}$/.test(profile.phone) ? profile.phone : undefined,
                    ...(showDonor ? { pickupAddress: pickup.address } : {
                        vehicleType: profile.vehicleType,
                        availability: profile.availability
                    })
                });
            }
            cursor = page.LastEvaluatedKey;
        } while (cursor);
        return sendError(res, 404, "Profile unavailable");
    } catch {
        return sendError(res, 500, "Unable to load pickup profile");
    }
};

export const donorContact = pickupProfile("donor");
export const volunteerContact = pickupProfile("volunteer");

export const list = async (req, res) => {
    try {
        const donations = [];
        let lastKey;

        do {
            const result = await docClient.send(
                new ScanCommand({
                    TableName: DONATIONS_TABLE,
                    ConsistentRead: true,
                    ExclusiveStartKey: lastKey
                })
            );

            donations.push(...(result.Items || []));
            lastKey = result.LastEvaluatedKey;
        } while (lastKey);

        const rows = donations
            .filter((donation) => {
                if (
                    donation.mode !== "Home pickup" ||
                    !["Scheduled", "Completed"].includes(donation.status)
                ) {
                    return false;
                }

                const status = donation.pickupStatus ?? "Available";
                const assigned =
                    donation.assignedVolunteerId === req.user.userId;

                return (
                    (donation.status === "Scheduled" &&
                        status === "Available") ||
                    (assigned &&
                        ["Claimed", "Collected", "Delivered", "Verified"].includes(status))
                );
            })
            .map((donation) => pickupRow(donation, req.user.userId));

        return res.status(200).json({
            success: true,
            rows
        });
    } catch (error) {
        console.error("Fetch home pickups error:", error.message);
        return sendError(res, 500, "Unable to fetch home pickups");
    }
};

export const change = (action) => async (req, res) => {
    const { donationId } = req.params;
    const { pickupVersion } = req.body || {};

    if (!validId(donationId)) {
        return sendError(res, 400, "Invalid donation ID");
    }

    if (!Number.isSafeInteger(pickupVersion) || pickupVersion < 0) {
        return sendError(res, 400, "Invalid pickup version");
    }

    try {
        const donationResult = await docClient.send(
            new GetCommand({
                TableName: DONATIONS_TABLE,
                Key: { donationId },
                ConsistentRead: true
            })
        );
        const donation = donationResult.Item;

        if (
            !donation ||
            donation.mode !== "Home pickup" ||
            donation.donationType !== "Physical"
        ) {
            return sendError(res, 404, "Home pickup not found");
        }

        const eventResult = await docClient.send(
            new GetCommand({
                TableName: EVENTS_TABLE,
                Key: {
                    centreId: donation.centreId,
                    id: donationId
                },
                ConsistentRead: true
            })
        );
        const event = eventResult.Item;
        const currentStatus = donation.pickupStatus ?? "Available";
        const currentVersion = donation.pickupVersion ?? 0;

        if (
            donation.status !== "Scheduled" ||
            currentVersion !== pickupVersion
        ) {
            return conflict(res);
        }

        const transitions = {
            claim: {
                from: "Available",
                to: "Claimed",
                timestamp: "claimedAt"
            },
            collect: {
                from: "Claimed",
                to: "Collected",
                timestamp: "collectedAt"
            },
            deliver: {
                from: "Collected",
                to: "Delivered",
                timestamp: "deliveredAt"
            },
            cancel: {
                from: "Claimed",
                to: "Available",
                timestamp: "releasedAt"
            }
        };
        const transition = transitions[action];

        if (!transition || currentStatus !== transition.from) {
            return conflict(res);
        }

        if (
            action !== "claim" &&
            donation.assignedVolunteerId !== req.user.userId
        ) {
            return sendError(res, 403, "This pickup is assigned to another volunteer");
        }

        if (
            !event ||
            event.status !== "Expected" ||
            event.donorManaged !== true ||
            event.donationId !== donationId ||
            (event.pickupStatus ?? "Available") !== currentStatus ||
            (event.pickupVersion ?? 0) !== currentVersion
        ) {
            return conflict(res);
        }

        const nextVersion = currentVersion + 1;
        const now = new Date().toISOString();
        const donationConditions = [];
        const eventConditions = [];
        const donationValues = {
            ":scheduled": "Scheduled",
            ":home": "Home pickup",
            ":centreId": donation.centreId,
            ":nextStatus": transition.to,
            ":nextVersion": nextVersion,
            ":now": now
        };
        const eventValues = {
            ":expected": "Expected",
            ":yes": true,
            ":donationId": donationId,
            ":nextStatus": transition.to,
            ":nextVersion": nextVersion,
            ":now": now
        };
        const donationNames = {
            "#status": "status",
            "#mode": "mode",
            "#pickupTime": transition.timestamp
        };
        const eventNames = {
            "#status": "status",
            "#pickupTime": transition.timestamp
        };

        let donationUpdate =
            "SET pickupStatus = :nextStatus, pickupVersion = :nextVersion, " +
            "updatedAt = :now, #pickupTime = :now";
        let eventUpdate =
            "SET pickupStatus = :nextStatus, pickupVersion = :nextVersion, " +
            "updatedAt = :now, #pickupTime = :now";

        donationConditions.push(
            "#status = :scheduled",
            "#mode = :home",
            "centreId = :centreId"
        );
        eventConditions.push(
            "#status = :expected",
            "donorManaged = :yes",
            "donationId = :donationId"
        );

        if (donation.pickupStatus === undefined) {
            donationConditions.push("attribute_not_exists(pickupStatus)");
        } else {
            donationConditions.push("pickupStatus = :donationPickupStatus");
            donationValues[":donationPickupStatus"] = donation.pickupStatus;
        }

        if (donation.pickupVersion === undefined) {
            donationConditions.push("attribute_not_exists(pickupVersion)");
        } else {
            donationConditions.push("pickupVersion = :donationPickupVersion");
            donationValues[":donationPickupVersion"] =
                donation.pickupVersion;
        }

        if (event.pickupStatus === undefined) {
            eventConditions.push("attribute_not_exists(pickupStatus)");
        } else {
            eventConditions.push("pickupStatus = :eventPickupStatus");
            eventValues[":eventPickupStatus"] = event.pickupStatus;
        }

        if (event.pickupVersion === undefined) {
            eventConditions.push("attribute_not_exists(pickupVersion)");
        } else {
            eventConditions.push("pickupVersion = :eventPickupVersion");
            eventValues[":eventPickupVersion"] = event.pickupVersion;
        }

        if (action === "claim") {
            donationValues[":volunteerId"] = req.user.userId;
            donationValues[":volunteerName"] = req.user.name;
            const { phone, vehicleType } = req.user.profile || {};
            donationValues[":contact"] = {
                phone: phone || "",
                vehicleType: vehicleType || ""
            };
            eventValues[":volunteerId"] = req.user.userId;
            eventValues[":volunteerName"] = req.user.name;
            donationConditions.push(
                "attribute_not_exists(assignedVolunteerId)"
            );
            eventConditions.push(
                "attribute_not_exists(assignedVolunteerId)"
            );
            donationUpdate +=
                ", assignedVolunteerId = :volunteerId, " +
                "assignedVolunteerName = :volunteerName, pickupContact = :contact";
            eventUpdate +=
                ", assignedVolunteerId = :volunteerId, " +
                "assignedVolunteerName = :volunteerName";
        } else {
            donationValues[":volunteerId"] = req.user.userId;
            eventValues[":volunteerId"] = req.user.userId;
            donationConditions.push(
                "assignedVolunteerId = :volunteerId"
            );
            eventConditions.push(
                "assignedVolunteerId = :volunteerId"
            );

            if (action === "collect") {
                donationUpdate += " REMOVE pickupContact";
            }
            if (action === "cancel") {
                donationUpdate +=
                    " REMOVE assignedVolunteerId, assignedVolunteerName, pickupContact";
                eventUpdate +=
                    " REMOVE assignedVolunteerId, assignedVolunteerName";
            }
        }

        const transactions = [
            {
                Update: {
                    TableName: DONATIONS_TABLE,
                    Key: { donationId },
                    UpdateExpression: donationUpdate,
                    ConditionExpression: donationConditions.join(" AND "),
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
                    UpdateExpression: eventUpdate,
                    ConditionExpression: eventConditions.join(" AND "),
                    ExpressionAttributeNames: eventNames,
                    ExpressionAttributeValues: eventValues
                }
            }
        ];

        await docClient.send(
            new TransactWriteCommand({
                TransactItems: transactions
            })
        );

        const items = describeItems(donation.quantity, donation.itemType);
        const name = req.user.name;

        const update = {
            claim: {
                type: "pickup_claimed",
                title: "Pickup claimed",
                message: `${name} will collect ${items} on ${donation.date} at ${donation.time} IST.`
            },
            collect: {
                type: "items_collected",
                title: "Items collected",
                message: `${name} collected ${items} and is heading to ${donation.centreName}.`
            },
            deliver: {
                type: "delivery_completed",
                title: "Delivery completed",
                message: `${name} delivered ${items} to ${donation.centreName}. The centre will verify them next.`
            },
            cancel: {
                type: "pickup_cancelled",
                title: "Pickup cancelled",
                message: `${name} can no longer collect ${items}. The pickup is open to other volunteers again.`
            }
        }[action];

        await notify([
            { userId: donation.donorId, about: "donation", ...update },
            { userId: donation.centreId, about: "donation", ...update }
        ]);

        const messages = {
            claim: "Home pickup claimed successfully",
            collect: "Donation collected successfully",
            deliver: "Donation delivered to the centre",
            cancel: "Home pickup claim released"
        };

        return res.status(action === "claim" ? 201 : 200).json({
            success: true,
            message: messages[action],
            pickup: {
                donationId,
                pickupStatus: transition.to,
                pickupVersion: nextVersion
            }
        });
    } catch (error) {
        if (
            error.name === "TransactionCanceledException" &&
            error.CancellationReasons?.some((reason) =>
                ["ConditionalCheckFailed", "TransactionConflict"].includes(reason.Code)
            )
        ) {
            return conflict(res);
        }

        console.error("Update home pickup error:", error.message);
        return sendError(res, 500, "Unable to update this home pickup");
    }
};
