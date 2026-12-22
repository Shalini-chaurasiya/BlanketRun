import {
    GetCommand,
    PutCommand,
    QueryCommand
} from "@aws-sdk/lib-dynamodb";

import docClient from "../config/dynamodb.js";
import { contactProfile } from "../utils/contactProfile.js";
import { claimExpiryOf, claimFields } from "../utils/claims.js";
import { describeItems, notify } from "../utils/notify.js";


// ================= TABLE CONFIGURATION =================

const REQUESTS_TABLE =
    process.env.REQUESTS_TABLE ||
    "BlanketRunRequests";


// ================= VALID ITEM TYPES =================

const validItems = [
    "blanket",
    "jacket",
    "sweater",
    "gloves",
    "socks"
];


// ================= VALID PRIORITIES =================

const validPriorities = [
    "High",
    "Medium",
    "Low"
];


// ================= VALIDATION HELPER =================

const validate = (
    condition,
    message,
    status = 400
) => {

    if (!condition) {

        const error = new Error(message);

        error.httpStatus = status;

        throw error;
    }
};


// ================= VALIDATE TEXT =================

const validateText = (value) => {

    validate(
        typeof value === "string" &&
        value.length <= 500,

        "Text must contain at most 500 characters"
    );

    return value.trim();
};


// ================= VALIDATE REQUIREMENT =================

const validateRequirement = (body) => {

    const {
        priority,
        requiredBy,
        requiredQuantity,
        description
    } = body;


    // Validate priority

    validate(
        validPriorities.includes(priority),

        "Select a valid priority"
    );


    // Validate quantity

    validate(
        Number.isSafeInteger(requiredQuantity) &&
        requiredQuantity >= 1 &&
        requiredQuantity <= 99999,

        "Quantity must be between 1 and 99999"
    );


    // Validate deadline

    validate(
        typeof requiredBy === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(requiredBy) &&
        Number.isFinite(Date.parse(requiredBy)) &&
        new Date(requiredBy)
            .toISOString()
            .slice(0, 10) === requiredBy,

        "Enter a valid deadline"
    );


    return {

        priority,

        requiredBy,

        requiredQuantity,

        description: validateText(
            description ?? ""
        )
    };
};


// ================= CALCULATE REQUIREMENT STATUS =================

const calculateRequirementStatus = (request) => {

    const receivedQuantity =
        request.receivedQuantity ?? 0;

    const reservedQuantity =
        request.reservedQuantity ?? 0;

    const deliveries =
        request.deliveries ?? [];


    // Total quantity still required by shelter

    const need = request.cancelled
        ? 0
        : Math.max(
            0,
            request.requiredQuantity -
            receivedQuantity
        );


    // Quantity available for new reservations

    const remainingQuantity = Math.max(
        0,
        need - reservedQuantity
    );


    // Detect excess inventory when shelter reduces need

    const excessQuantity = Math.max(
        0,
        reservedQuantity - need
    );


    // ================= DETERMINE STATUS =================

    let status = "Open";


    if (request.cancelled) {

        status = "Cancelled";

    } else if (need === 0) {

        status = "Fulfilled";

    } else if (remainingQuantity === 0) {

        status = "Allocated";

    } else if (receivedQuantity > 0) {

        status = "Partial";
    }


    // ================= ACTIVE VOLUNTEER PICKUP =================

    const hasActiveVolunteerPickup = deliveries.some(

        (delivery) =>

            delivery.volunteerId &&

            [
                "Claimed",
                "In Transit",
                "Delivered"
            ].includes(delivery.status)
    );


    return {

        ...request,

        receivedQuantity,

        reservedQuantity,

        deliveries,

        status,

        openState:

            !request.cancelled &&
            remainingQuantity > 0 &&
            !hasActiveVolunteerPickup

                ? "OPEN"

                : "CLOSED",

        remainingQuantity,

        excessQuantity,

        needsReview: excessQuantity > 0,

        ...claimFields(deliveries)
    };
};


// ================= EXPORT FOR VOLUNTEER CONTROLLER =================

// Used by pickupController.js

export const summarize = calculateRequirementStatus;


// ================= REQUIREMENT NOTIFICATIONS =================

// Tells the people already working on this requirement what changed.

const requirementNotifications = (operation, previous, request, deliveryId) => {

    const { itemType, shelterName } = request;

    if (operation === "confirm") {

        const delivery = request.deliveries.find(
            (item) => item.deliveryId === deliveryId
        );

        const receipt = {
            type: "delivery_completed",
            title: "Delivery confirmed",
            message: `${shelterName} received ${delivery.actualQuantity} of ${describeItems(delivery.quantity, itemType)}.`
        };

        return [
            { userId: delivery.volunteerId, ...receipt },
            { userId: delivery.centreId, ...receipt }
        ];
    }

    const needChanged =
        operation === "cancel" ||
        previous.requiredQuantity !== request.requiredQuantity ||
        previous.requiredBy !== request.requiredBy;

    if (!needChanged) {
        return [];
    }

    const need = request.cancelled
        ? 0
        : Math.max(0, request.requiredQuantity - request.receivedQuantity);

    const active = request.deliveries.filter((delivery) =>
        ["Reserved", "Claimed", "In Transit"].includes(delivery.status)
    );

    const changed = {
        type: "requirement_changed",
        title: "Shelter requirement changed",
        message: request.cancelled
            ? `${shelterName} no longer needs ${itemType} items.`
            : `${shelterName} now needs ${describeItems(need, itemType)} by ${request.requiredBy}.`
    };

    // One notice per person, even with several deliveries.
    const people = new Set(
        active.flatMap((delivery) =>
            [delivery.volunteerId, delivery.centreId].filter(Boolean)
        )
    );

    const notifications = [...people].map((userId) => ({
        userId,
        ...changed
    }));

    for (const delivery of active) {

        const excess = Math.max(0, delivery.quantity - need);

        if (!excess) continue;

        const items = describeItems(excess, itemType);

        notifications.push({
            // Centre-managed deliveries have no volunteer account.
            userId: delivery.volunteerId || delivery.centreId,
            type: "excess_inventory",
            title: "Excess items need a new home",
            message: delivery.status === "In Transit"
                ? delivery.volunteerId
                    ? `You are carrying ${items} more than ${shelterName} needs. Reassign them to another shelter or return them.`
                    : `${delivery.volunteerName} is carrying ${items} more than ${shelterName} needs. Contact them to redirect the extra.`
                : `${items} reserved for ${shelterName} are no longer needed. Cancel the pickup and reserve the new amount.`
        });
    }

    return notifications;
};


// ================= GET SHELTER REQUIREMENTS =================

export const list = async (req, res) => {

    try {

        const shelterId = req.user.userId;

        const requests = [];

        let lastKey;


        // Fetch all requirements belonging to this shelter

        do {

            const command = new QueryCommand({

                TableName: REQUESTS_TABLE,

                IndexName: "ShelterIndex",

                KeyConditionExpression:
                    "shelterId = :shelterId",

                ExpressionAttributeValues: {

                    ":shelterId": shelterId
                },

                ExclusiveStartKey: lastKey
            });


            const result = await docClient.send(
                command
            );


            const items = result.Items || [];


            requests.push(

                ...items.map(
                    calculateRequirementStatus
                )
            );


            lastKey = result.LastEvaluatedKey;

        } while (lastKey);


        // ================= SORT REQUIREMENTS =================

        requests.sort(

            (a, b) =>

                b.updatedAt.localeCompare(a.updatedAt)
        );


        // ================= SUCCESS RESPONSE =================

        return res.status(200).json({

            success: true,

            message: "Requirements fetched successfully",

            requests
        });


    } catch (error) {

        console.error(
            "Fetch requirements error:",
            error.message
        );


        return res.status(500).json({

            success: false,

            message: "Unable to fetch requirements"
        });
    }
};


// ================= GET OPEN REQUIREMENTS =================

// Used by Collection Centre

export const listOpen = async (req, res) => {

    try {

        const requests = [];

        let lastKey;


        do {

            const result = await docClient.send(

                new QueryCommand({

                    TableName: REQUESTS_TABLE,

                    IndexName: "OpenRequirementsIndex",

                    KeyConditionExpression:
                        "openState = :openState",

                    ExpressionAttributeValues: {

                        ":openState": "OPEN"
                    },

                    ScanIndexForward: true,

                    ExclusiveStartKey: lastKey
                })
            );


            requests.push(
                ...(result.Items || [])
            );


            lastKey = result.LastEvaluatedKey;

        } while (lastKey);


        // ================= FILTER AVAILABLE REQUIREMENTS =================

        const availableRequests = requests

            .map(calculateRequirementStatus)

            .filter(
                (request) =>

                    request.openState === "OPEN" &&

                    request.remainingQuantity > 0 &&

                    !request.cancelled
            )

            .map((request) => ({

                requestId: request.requestId,

                shelterName: request.shelterName,

                itemType: request.itemType,

                description: request.description,

                priority: request.priority,

                requiredBy: request.requiredBy,

                requiredQuantity:
                    request.requiredQuantity,

                remainingQuantity:
                    request.remainingQuantity,

                version: request.version
            }));


        return res.status(200).json({

            success: true,

            requests: availableRequests
        });


    } catch (error) {

        console.error(
            "Fetch open requirements error:",
            error.message
        );


        return res.status(500).json({

            success: false,

            message: "Unable to fetch open requirements"
        });
    }
};


// ================= REQUIREMENT OPERATIONS =================

export const save = (operation) => {

    return async (req, res) => {

        try {

            const body = req.body || {};

            const shelterId = req.user.userId;


            const requestId = operation === "create"

                ? body.requestId

                : req.params.id;


            // ================= VALIDATE OPERATION =================

            validate(
                [
                    "create",
                    "edit",
                    "cancel",
                    "confirm"
                ].includes(operation),

                "Invalid requirement operation"
            );


            // ================= VALIDATE REQUEST ID =================

            validate(
                typeof requestId === "string" &&

                /^[a-zA-Z0-9_-]{8,80}$/.test(
                    requestId
                ),

                "Invalid request ID"
            );


            const now = new Date().toISOString();

            let request;

            let previousRequest;

            let condition;


            // ================= CREATE REQUIREMENT =================

            if (operation === "create") {

                validate(
                    validItems.includes(body.itemType),

                    "Select a valid item type"
                );


                const validatedData =
                    validateRequirement(body);


                request = {

                    requestId,

                    shelterId,

                    shelterName:

                        req.user.profile?.shelterName ||

                        req.user.name,

                    itemType: body.itemType,

                    ...validatedData,

                    reservedQuantity: 0,

                    receivedQuantity: 0,

                    deliveries: [],

                    version: 1,

                    cancelled: false,

                    createdAt: now
                };


                // Prevent duplicate requirement creation

                condition = {

                    ConditionExpression:
                        "attribute_not_exists(requestId)"
                };

            } else {


                // ================= FETCH EXISTING REQUIREMENT =================

                const result = await docClient.send(

                    new GetCommand({

                        TableName: REQUESTS_TABLE,

                        Key: {
                            requestId
                        },

                        ConsistentRead: true
                    })
                );


                const currentRequest = result.Item;

                previousRequest = currentRequest;


                // ================= VERIFY SHELTER OWNERSHIP =================

                validate(
                    currentRequest &&

                    currentRequest.shelterId === shelterId,

                    "Requirement not found",

                    404
                );


                // ================= VERSION VALIDATION =================

                // Prevent concurrent or outdated modifications.

                validate(
                    Number.isSafeInteger(body.version) &&

                    currentRequest.version === body.version,

                    "Requirement has changed. Please refresh.",

                    409
                );


                request = {

                    ...currentRequest,

                    deliveries:
                        currentRequest.deliveries ?? [],

                    version: currentRequest.version + 1
                };


                // ================= CONDITIONAL WRITE =================

                condition = {

                    ConditionExpression:

                        "shelterId = :shelterId AND " +

                        "#version = :oldVersion",


                    ExpressionAttributeNames: {

                        "#version": "version"
                    },


                    ExpressionAttributeValues: {

                        ":shelterId": shelterId,

                        ":oldVersion": currentRequest.version
                    }
                };


                // ================= CONFIRM DELIVERY =================

                if (operation === "confirm") {

                    const deliveryId =
                        req.params.deliveryId;


                    const delivery =
                        request.deliveries.find(

                            (item) =>

                                item.deliveryId === deliveryId
                        );


                    // Only delivered shipments can be confirmed.

                    validate(
                        delivery &&

                        delivery.status === "Delivered",

                        "Only delivered shipments can be confirmed once",

                        409
                    );


                    // ================= VALIDATE RESERVED QUANTITY =================

                    validate(
                        Number.isSafeInteger(
                            delivery.quantity
                        ) &&

                        delivery.quantity > 0 &&

                        request.reservedQuantity >=
                        delivery.quantity,

                        "Reservation quantity mismatch",

                        409
                    );


                    // ================= ACTUAL RECEIVED QUANTITY =================

                    const actualQuantity =
                        body.actualQuantity;


                    validate(
                        Number.isSafeInteger(
                            actualQuantity
                        ) &&

                        actualQuantity >= 0 &&

                        actualQuantity <= delivery.quantity,

                        "Enter a valid received quantity"
                    );


                    const notes = validateText(
                        body.notes ?? ""
                    );


                    // Notes required for missing items.

                    validate(
                        actualQuantity === delivery.quantity ||

                        notes.length > 0,

                        "Explain the missing items"
                    );


                    // ================= UPDATE DELIVERY =================

                    delivery.status = "Confirmed";

                    delivery.receivedAt = now;

                    delivery.updatedAt = now;

                    delivery.actualQuantity =
                        actualQuantity;

                    delivery.notes = notes;


                    // Release reserved quantity

                    request.reservedQuantity -=
                        delivery.quantity;


                    // Increase actual received quantity

                    request.receivedQuantity +=
                        actualQuantity;


                } else {


                    // ================= VALIDATE REQUIREMENT STATUS =================

                    validate(
                        !request.cancelled &&

                        request.receivedQuantity <
                        request.requiredQuantity,

                        "Requirement is already closed",

                        409
                    );


                    // ================= CANCEL REQUIREMENT =================

                    if (operation === "cancel") {

                        request.cancelled = true;

                        request.cancelledAt = now;


                        // Existing reservations are preserved.
                        // Volunteers must cancel or return items
                        // through the pickup controller.


                    } else {


                        // ================= EDIT REQUIREMENT =================

                        const validatedData =
                            validateRequirement(body);


                        validate(
                            validatedData.requiredQuantity >=
                            request.receivedQuantity,

                            "Requirement cannot be less than already received items"
                        );


                        // ================= HANDLE CHANGING NEEDS =================

                        const previousQuantity =
                            request.requiredQuantity;


                        Object.assign(
                            request,
                            validatedData
                        );


                        if (
                            previousQuantity !==
                            validatedData.requiredQuantity
                        ) {

                            request.previousRequiredQuantity =
                                previousQuantity;

                            request.requirementChangedAt =
                                now;
                        }


                        // Do not automatically remove reservations.
                        // The volunteer controller checks the
                        // latest requirement before collection
                        // and delivery.
                    }
                }
            }


            // ================= UPDATE TIMESTAMP =================

            request.updatedAt = now;


            // ================= RECALCULATE STATUS =================

            const updatedRequest =
                calculateRequirementStatus(request);


            // ================= SAVE TO DYNAMODB =================

            const command = new PutCommand({

                TableName: REQUESTS_TABLE,

                Item: updatedRequest,

                ...condition
            });


            await docClient.send(command);


            if (previousRequest) {

                await notify(
                    requirementNotifications(
                        operation,
                        previousRequest,
                        updatedRequest,
                        req.params.deliveryId
                    )
                );
            }


            // ================= SUCCESS MESSAGES =================

            const messages = {

                create:
                    "Requirement created successfully",

                edit:
                    "Requirement updated successfully",

                cancel:
                    "Requirement cancelled successfully",

                confirm:
                    "Delivery confirmed successfully"
            };


            // ================= SUCCESS RESPONSE =================

            return res.status(

                operation === "create" ? 201 : 200

            ).json({

                success: true,

                message: messages[operation],

                request: updatedRequest
            });


        } catch (error) {


            // ================= CONCURRENT UPDATE ERROR =================

            if (
                error.name ===
                "ConditionalCheckFailedException"
            ) {

                return res.status(409).json({

                    success: false,

                    message:
                        "Requirement already saved or modified. Please refresh."
                });
            }


            // ================= VALIDATION ERROR =================

            if (error.httpStatus) {

                return res.status(
                    error.httpStatus
                ).json({

                    success: false,

                    message: error.message
                });
            }


            // ================= INTERNAL SERVER ERROR =================

            console.error(
                "Requirement operation error:",
                error.message
            );


            return res.status(500).json({

                success: false,

                message: "Unable to save requirement"
            });
        }
    };
};
export async function deliveryPhone(req, res) {
    res.set("Cache-Control", "no-store");
    const unavailable = () => res.status(404).json({ message: "Delivery contact unavailable" });
    try {
        const { Item: request } = await docClient.send(new GetCommand({
            TableName: REQUESTS_TABLE,
            Key: { requestId: req.params.id },
            ConsistentRead: true
        }));
        if (!request || request.cancelled || request.shelterId !== req.user.userId) return unavailable();
        const delivery = request.deliveries?.find(item => item.deliveryId === req.params.deliveryId);
        if (!delivery?.volunteerId || !(delivery.quantity > 0) ||
            !["Claimed", "In Transit", "Delivered"].includes(delivery.status) ||
            (delivery.status === "Claimed" && !(Date.parse(claimExpiryOf(delivery)) > Date.now()))) {
            return unavailable();
        }
        const volunteer = await contactProfile(delivery.volunteerId, "volunteer", true);
        const phone = volunteer?.profile?.phone;
        if (!/^[6-9]\d{9}$/.test(phone)) return unavailable();
        return res.status(200).json({ phone });
    } catch {
        return res.status(500).json({ message: "Unable to load delivery contact" });
    }
}
