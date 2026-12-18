import { randomUUID } from "node:crypto";

import {
    GetCommand,
    QueryCommand,
    ScanCommand,
    TransactWriteCommand
} from "@aws-sdk/lib-dynamodb";

import db from "../config/dynamodb.js";
import {
    CLAIM_TTL_MINUTES,
    claimExpiryOf,
    expiryFor
} from "../utils/claims.js";
import { describeItems, notify } from "../utils/notify.js";

import {
    summarize
} from "./requirementController.js";


// ================= TABLE CONFIGURATION =================

const inventory =
    process.env.INVENTORY_TABLE ||
    "BlanketRunInventory";

const requests =
    process.env.REQUESTS_TABLE ||
    "BlanketRunRequests";

const events =
    process.env.CENTRE_EVENTS_TABLE ||
    "BlanketRunCentreEvents";

const users = process.env.USERS_TABLE;


// ================= SCAN DYNAMODB TABLE =================

const scan = async (TableName, options = {}) => {

    const rows = [];

    let cursor;

    do {

        const page = await db.send(
            new ScanCommand({
                TableName,
                ...options,
                ExclusiveStartKey: cursor,
                ConsistentRead: true
            })
        );

        rows.push(...(page.Items || []));

        cursor = page.LastEvaluatedKey;

    } while (cursor);

    return rows;
};


// ================= GET COLLECTION CENTRES =================

const centres = async () => {

    const rows = await scan(users, {

        FilterExpression:
            "#role = :centre AND isProfileComplete = :yes",

        ExpressionAttributeNames: {
            "#role": "role",
            "#name": "name",
            "#profile": "profile",
            "#address": "address"
        },

        ExpressionAttributeValues: {
            ":centre": "collectionCentre",
            ":yes": true
        },

        ProjectionExpression:
            "userId, #name, #profile.centreName, #profile.#address, #profile.city"
    });

    return new Map(

        rows.map((user) => [

            user.userId,

            [
                user.profile?.centreName || user.name,
                user.profile?.address,
                user.profile?.city
            ]
                .filter(Boolean)
                .join(", ")
        ])
    );
};


// ================= CALCULATE SHELTER NEED =================

const need = (request) => {

    if (request.cancelled) {
        return 0;
    }

    return Math.max(
        0,
        request.requiredQuantity -
        (request.receivedQuantity ?? 0)
    );
};

const hasActiveVolunteerPickup = (request) =>
    (request.deliveries || []).some((delivery) =>
        delivery.volunteerId &&
        ["Claimed", "In Transit", "Delivered"].includes(delivery.status)
    );


// ================= FORMAT REQUEST DETAILS =================

const details = (request) => {

    return {

        requestId: request.requestId,

        version: request.version,

        itemType: request.itemType,

        item: request.itemType,

        shelter: request.shelterName,

        priority: request.priority,

        requiredBy: request.requiredBy,

        currentNeed: need(request)
    };
};


// ================= GET ALL PICKUPS =================

export const list = async (req, res) => {

    const [
        allRequests,
        stock,
        centreNames
    ] = await Promise.all([

        scan(requests),

        scan(inventory),

        centres()
    ]);

    const rows = [];

    for (const request of allRequests) {

        // ================= PERSONAL PICKUPS =================

        for (const delivery of request.deliveries || []) {

            if (
                delivery.volunteerId !== req.user.userId
            ) {
                continue;
            }

            const statusMap = {

                Claimed: "claimed",

                "In Transit": "collected",

                Delivered: "delivered",

                Confirmed: "confirmed",

                Cancelled: delivery.returnRequests?.some(
                    (item) => item.status === "Pending"
                )
                    ? "return_pending"
                    : delivery.returnedAt
                        ? "returned"
                        : delivery.reassignedQuantity > 0
                            ? "reassigned"
                            : delivery.releaseReason === "expired"
                                ? "expired"
                                : "cancelled"
            };

            const status = statusMap[delivery.status];

            if (!status) {
                continue;
            }

            const currentNeed = need(request);
            const excessQuantity = Math.max(
                0,
                delivery.quantity - currentNeed
            );

            rows.push({

                ...details(request),

                id: delivery.deliveryId,

                deliveryId: delivery.deliveryId,

                centre: delivery.centreName,

                centreId: delivery.centreId,

                quantity: delivery.quantity,

                status,

                updated: delivery.updatedAt,

                createdAt: delivery.createdAt,

                pickedUpAt: delivery.pickedUpAt,

                deliveredAt: delivery.deliveredAt,

                cancelledAt: delivery.cancelledAt,

                claimExpiresAt:
                    delivery.status === "Claimed"
                        ? claimExpiryOf(delivery)
                        : undefined,

                returnedAt: delivery.returnedAt,

                actualQuantity: delivery.actualQuantity,
                originalQuantity:
                    delivery.originalQuantity ?? delivery.quantity,
                reassignedQuantity:
                    delivery.reassignedQuantity ?? 0,
                returnRequests:
                    delivery.returnRequests || [],
                currentNeed,
                excessQuantity,

                needsReview:

                    ["claimed", "collected"].includes(status) &&

                    excessQuantity > 0
            });
        }


        // ================= AVAILABLE PICKUPS =================

        // Skip fulfilled, cancelled or already reserved requests.

        const activeVolunteerPickup =
            hasActiveVolunteerPickup(request);

        if (
            !need(request) ||
            (request.reservedQuantity ?? 0) !== 0 ||
            activeVolunteerPickup
        ) {
            continue;
        }


        // Match shelter requirements with centre inventory.

        for (const item of stock) {

            if (
                item.itemType !== request.itemType ||
                !(item.availableQuantity > 0) ||
                !centreNames.has(item.centreId)
            ) {
                continue;
            }

            rows.push({

                ...details(request),

                id:
                    request.requestId +
                    ":" +
                    item.centreId,

                centreId: item.centreId,

                centre: centreNames.get(
                    item.centreId
                ),

                quantity: Math.min(
                    need(request),
                    item.availableQuantity
                ),

                status: "available"
            });
        }
    }

    return res.status(200).json({

        success: true,

        rows
    });
};


// ================= CONFLICT RESPONSE =================

const conflict = (res) => {

    return res.status(409).json({

        success: false,

        message:
            "Stock, request or pickup changed. Refresh and try again."
    });
};

const requestVersionCondition = (request) => ({
    ConditionExpression:
        "attribute_exists(requestId) AND shelterId = :shelterId " +
        "AND #version = :version AND reservedQuantity = :reserved " +
        "AND receivedQuantity = :received " +
        "AND requiredQuantity = :required AND cancelled = :cancelled",
    ExpressionAttributeNames: {
        "#version": "version"
    },
    ExpressionAttributeValues: {
        ":shelterId": request.shelterId,
        ":version": request.version,
        ":reserved": request.reservedQuantity ?? 0,
        ":received": request.receivedQuantity ?? 0,
        ":required": request.requiredQuantity,
        ":cancelled": request.cancelled === true
    }
});

const putRequest = (request, current = request) => ({
    Put: {
        TableName: requests,
        Item: summarize(request),
        ...requestVersionCondition(current)
    }
});

const readRequest = async (requestId) => {
    const result = await db.send(new GetCommand({
        TableName: requests,
        Key: { requestId },
        ConsistentRead: true
    }));

    return result.Item;
};

const transactionConflict = (error) =>
    error.name === "TransactionCanceledException";

// ================= LIST ALTERNATE SHELTER REQUIREMENTS =================

export const listAlternatives = async (req, res) => {
    const { requestId, deliveryId } = req.params;
    const source = await readRequest(requestId);
    const delivery = source?.deliveries?.find((item) =>
        item.deliveryId === deliveryId &&
        item.volunteerId === req.user.userId
    );

    if (!delivery || delivery.status !== "In Transit") {
        return res.status(404).json({
            success: false,
            message: "Pickup not found"
        });
    }

    const excessQuantity = Math.max(
        0,
        delivery.quantity - need(source)
    );

    if (!excessQuantity) {
        return res.status(409).json({
            success: false,
            message: "This pickup has no excess quantity to reassign"
        });
    }

    const candidates = await scan(requests);
    const alternatives = candidates
        .filter((request) =>
            request.requestId !== source.requestId &&
            request.itemType === source.itemType &&
            !request.cancelled &&
            need(request) - (request.reservedQuantity ?? 0) > 0 &&
            !hasActiveVolunteerPickup(request)
        )
        .map((request) => ({
            requestId: request.requestId,
            shelterName: request.shelterName,
            itemType: request.itemType,
            remainingQuantity: Math.max(
                0,
                need(request) - (request.reservedQuantity ?? 0)
            ),
            version: request.version
        }));

    return res.status(200).json({
        success: true,
        requests: alternatives
    });
};

// ================= REALLOCATE EXCESS IN-TRANSIT ITEMS =================

export const reassignExcess = async (req, res) => {
    const { requestId, deliveryId } = req.params;
    const {
        version,
        destinationRequestId,
        destinationVersion,
        quantity
    } = req.body || {};

    if (
        typeof destinationRequestId !== "string" ||
        destinationRequestId === requestId ||
        !Number.isSafeInteger(quantity) ||
        quantity < 1 ||
        quantity > 99999
    ) {
        return res.status(400).json({
            success: false,
            message: "Enter a valid destination and quantity"
        });
    }

    const [source, destination] = await Promise.all([
        readRequest(requestId),
        readRequest(destinationRequestId)
    ]);

    if (!source || !destination) {
        return res.status(404).json({
            success: false,
            message: "Requirement not found"
        });
    }

    if (
        !Number.isSafeInteger(version) ||
        version !== source.version ||
        !Number.isSafeInteger(destinationVersion) ||
        destinationVersion !== destination.version
    ) {
        return conflict(res);
    }

    const delivery = (source.deliveries || []).find((item) =>
        item.deliveryId === deliveryId &&
        item.volunteerId === req.user.userId
    );
    const excessQuantity = delivery
        ? Math.max(0, delivery.quantity - need(source))
        : 0;
    const destinationNeed = Math.max(
        0,
        need(destination) - (destination.reservedQuantity ?? 0)
    );

    if (
        !delivery ||
        delivery.status !== "In Transit" ||
        (source.reservedQuantity ?? 0) < delivery.quantity ||
        quantity > excessQuantity ||
        destination.cancelled ||
        source.itemType !== destination.itemType ||
        destinationNeed < quantity ||
        hasActiveVolunteerPickup(destination)
    ) {
        return conflict(res);
    }

    const now = new Date().toISOString();
    const newDeliveryId = randomUUID();
    const originalQuantity =
        delivery.originalQuantity ?? delivery.quantity;
    const sourceBefore = { ...source };
    const destinationBefore = { ...destination };

    delivery.originalQuantity = originalQuantity;
    delivery.quantity -= quantity;
    delivery.reassignedQuantity =
        (delivery.reassignedQuantity ?? 0) + quantity;
    delivery.excessQuantity = Math.max(
        0,
        delivery.quantity - need(source)
    );
    delivery.reassignments = [
        ...(delivery.reassignments || []),
        {
            destinationRequestId,
            deliveryId: newDeliveryId,
            quantity,
            createdAt: now
        }
    ];
    delivery.updatedAt = now;

    // Nothing left to deliver here, so close this shipment.
    if (delivery.quantity === 0) {
        delivery.status = "Cancelled";
        delivery.cancelledAt = now;
    }

    source.reservedQuantity -= quantity;
    source.version += 1;
    source.updatedAt = now;

    const reassignedDelivery = {
        deliveryId: newDeliveryId,
        centreId: delivery.centreId,
        centreName: delivery.centreName,
        quantity,
        originalQuantity: quantity,
        volunteerId: delivery.volunteerId,
        volunteerName: delivery.volunteerName,
        status: "In Transit",
        createdAt: now,
        pickedUpAt: delivery.pickedUpAt,
        updatedAt: now,
        reassignedFromRequestId: requestId,
        reassignedFromDeliveryId: deliveryId
    };

    destination.deliveries ??= [];
    destination.deliveries.push(reassignedDelivery);
    destination.reservedQuantity =
        (destination.reservedQuantity ?? 0) + quantity;
    destination.version += 1;
    destination.updatedAt = now;

    const writes = [
        putRequest(source, sourceBefore),
        putRequest(destination, destinationBefore),
        {
            Update: {
                TableName: events,
                Key: {
                    centreId: delivery.centreId,
                    id: deliveryId
                },
                UpdateExpression:
                    "SET #status = :nextStatus, quantity = :quantity, " +
                    "originalQuantity = if_not_exists(originalQuantity, :original), " +
                    "reassignedQuantity = :reassigned, updatedAt = :now",
                ConditionExpression:
                    "#status = :outgoing AND requestId = :requestId " +
                    "AND volunteerManaged = :yes AND quantity = :oldQuantity",
                ExpressionAttributeNames: {
                    "#status": "status"
                },
                ExpressionAttributeValues: {
                    ":nextStatus":
                        delivery.quantity === 0 ? "Reassigned" : "Outgoing",
                    ":quantity": delivery.quantity,
                    ":original": originalQuantity,
                    ":reassigned": delivery.reassignedQuantity,
                    ":now": now,
                    ":outgoing": "Outgoing",
                    ":requestId": requestId,
                    ":yes": true,
                    ":oldQuantity": delivery.quantity + quantity
                }
            }
        },
        {
            Put: {
                TableName: events,
                Item: {
                    centreId: delivery.centreId,
                    id: newDeliveryId,
                    requestId: destinationRequestId,
                    shelterName: destination.shelterName,
                    volunteerManaged: true,
                    volunteer: delivery.volunteerName,
                    itemType: source.itemType,
                    quantity,
                    originalQuantity: quantity,
                    status: "Outgoing",
                    reassignedFromRequestId: requestId,
                    reassignedFromDeliveryId: deliveryId,
                    createdAt: now,
                    updatedAt: now
                },
                ConditionExpression: "attribute_not_exists(centreId)"
            }
        }
    ];

    try {
        await db.send(new TransactWriteCommand({ TransactItems: writes }));
    } catch (error) {
        if (transactionConflict(error)) {
            return conflict(res);
        }
        throw error;
    }

    const moved = describeItems(quantity, source.itemType);

    await notify([
        {
            userId: destination.shelterId,
            type: "items_reassigned",
            title: "Extra items on the way",
            message: `${delivery.volunteerName} is bringing you ${moved} that another shelter no longer needs.`
        },
        {
            userId: delivery.centreId,
            type: "items_reassigned",
            title: "Excess items reassigned",
            message: `${moved} moved from ${source.shelterName} to ${destination.shelterName}.`
        }
    ]);

    return res.status(200).json({
        success: true,
        message: "Excess items reassigned successfully",
        delivery: reassignedDelivery,
        version: source.version,
        destinationVersion: destination.version
    });
};

// ================= REQUEST A PHYSICAL RETURN TO CENTRE =================

export const requestReturn = async (req, res) => {
    const { requestId, deliveryId } = req.params;
    const { version, quantity, returnAll = false } = req.body || {};
    const request = await readRequest(requestId);

    if (!request) {
        return res.status(404).json({
            success: false,
            message: "Request not found"
        });
    }

    if (!Number.isSafeInteger(version) || version !== request.version) {
        return conflict(res);
    }

    const delivery = (request.deliveries || []).find((item) =>
        item.deliveryId === deliveryId &&
        item.volunteerId === req.user.userId
    );
    const excessQuantity = delivery
        ? Math.max(0, delivery.quantity - need(request))
        : 0;
    const maxReturn = returnAll === true
        ? delivery?.quantity ?? 0
        : excessQuantity;

    if (
        !delivery ||
        delivery.status !== "In Transit" ||
        (request.reservedQuantity ?? 0) < delivery.quantity ||
        !Number.isSafeInteger(quantity) ||
        quantity < 1 ||
        quantity > maxReturn
    ) {
        return conflict(res);
    }

    const now = new Date().toISOString();
    const returnId = randomUUID();
    const requestBefore = { ...request };
    const returnRequest = {
        returnId,
        quantity,
        status: "Pending",
        requestedAt: now,
        centreId: delivery.centreId,
        centreName: delivery.centreName,
        volunteerId: delivery.volunteerId,
        volunteerName: delivery.volunteerName
    };

    delivery.originalQuantity ??= delivery.quantity;
    delivery.quantity -= quantity;
    delivery.returnRequests = [
        ...(delivery.returnRequests || []),
        returnRequest
    ];
    delivery.returnQuantityPending =
        (delivery.returnQuantityPending ?? 0) + quantity;
    delivery.updatedAt = now;

    request.reservedQuantity -= quantity;
    if (delivery.quantity === 0) {
        delivery.status = "Cancelled";
        delivery.cancelledAt = now;
    }
    request.version += 1;
    request.updatedAt = now;

    const returnEvent = {
        centreId: delivery.centreId,
        id: returnId,
        requestId,
        deliveryId,
        shelterName: request.shelterName,
        volunteerManaged: true,
        volunteer: delivery.volunteerName,
        itemType: request.itemType,
        quantity,
        status: "Return Pending",
        returnStatus: "Pending",
        createdAt: now,
        updatedAt: now
    };

    try {
        await db.send(new TransactWriteCommand({
            TransactItems: [
                putRequest(request, requestBefore),
                {
                    // Keep the centre's "In Transit" count truthful.
                    Update: {
                        TableName: events,
                        Key: {
                            centreId: delivery.centreId,
                            id: deliveryId
                        },
                        UpdateExpression:
                            "SET #status = :nextStatus, quantity = :quantity, " +
                            "originalQuantity = if_not_exists(originalQuantity, :original), " +
                            "updatedAt = :now",
                        ConditionExpression:
                            "#status = :outgoing AND requestId = :requestId " +
                            "AND volunteerManaged = :yes",
                        ExpressionAttributeNames: {
                            "#status": "status"
                        },
                        ExpressionAttributeValues: {
                            ":nextStatus":
                                delivery.quantity === 0
                                    ? "Return Requested"
                                    : "Outgoing",
                            ":quantity": delivery.quantity,
                            ":original": delivery.originalQuantity,
                            ":now": now,
                            ":outgoing": "Outgoing",
                            ":requestId": requestId,
                            ":yes": true
                        }
                    }
                },
                {
                    Put: {
                        TableName: events,
                        Item: returnEvent,
                        ConditionExpression:
                            "attribute_not_exists(centreId)"
                    }
                }
            ]
        }));
    } catch (error) {
        if (transactionConflict(error)) {
            return conflict(res);
        }
        throw error;
    }

    await notify([
        {
            userId: delivery.centreId,
            type: "return_requested",
            title: "Items coming back",
            message: `${delivery.volunteerName} is returning ${describeItems(quantity, request.itemType)}. Confirm when they arrive to restore stock.`
        }
    ]);

    return res.status(201).json({
        success: true,
        message: "Return request sent; inventory updates after centre confirmation",
        returnRequest,
        version: request.version
    });
};


// ================= SAVE PICKUP CHANGE =================

// Saves the request, centre stock and centre record together, or nothing.
// Returns null when someone else changed one of them first.
const saveChange = async ({
    request,
    delivery,
    now,
    available,
    reserved,
    previous,
    eventStatus
}) => {

    // ================= UPDATE DELIVERY TIMESTAMP =================

    delivery.updatedAt = now;


    // ================= UPDATE SHELTER REQUIREMENT =================

    const updated = summarize({

        ...request,

        version: request.version + 1,

        updatedAt: now
    });


    // ================= DYNAMODB TRANSACTION =================

    const writes = [

        {
            Put: {

                TableName: requests,

                Item: updated,

                ConditionExpression: "#v = :version",

                ExpressionAttributeNames: {

                    "#v": "version"
                },

                ExpressionAttributeValues: {

                    ":version": request.version
                }
            }
        }
    ];


    // ================= UPDATE INVENTORY =================

    if (available !== 0 || reserved !== 0) {

        writes.push({

            Update: {

                TableName: inventory,

                Key: {

                    centreId: delivery.centreId,

                    itemType: request.itemType
                },

                UpdateExpression:

                    "SET updatedAt = :now " +

                    "ADD availableQuantity :available, " +

                    "reservedQuantity :reserved",


                // Prevent negative inventory.

                ConditionExpression:

                    "availableQuantity >= :minAvailable " +

                    "AND reservedQuantity >= :minReserved",


                ExpressionAttributeValues: {

                    ":now": now,

                    ":available": available,

                    ":reserved": reserved,

                    ":minAvailable": Math.max(
                        0,
                        -available
                    ),

                    ":minReserved": Math.max(
                        0,
                        -reserved
                    )
                }
            }
        });
    }

    // ================= UPDATE CENTRE EVENTS =================

    if (eventStatus) {

        writes.push({

            Put: {

                TableName: events,

                Item: {

                    centreId: delivery.centreId,

                    id: delivery.deliveryId,

                    requestId: request.requestId,

                    volunteerManaged: true,

                    volunteer: delivery.volunteerName,

                    shelterName: request.shelterName,

                    itemType: request.itemType,

                    quantity: delivery.quantity,

                    originalQuantity: delivery.originalQuantity,

                    reassignedQuantity: delivery.reassignedQuantity,

                    status: eventStatus,

                    createdAt: delivery.createdAt,

                    updatedAt: now
                },


                ...(previous

                    ? {

                        ConditionExpression:

                            "#status = :previous " +

                            "AND volunteerManaged = :yes " +

                            "AND requestId = :requestId",

                        ExpressionAttributeNames: {

                            "#status": "status"
                        },

                        ExpressionAttributeValues: {

                            ":previous": previous,

                            ":yes": true,

                            ":requestId": request.requestId
                        }
                    }

                    : {

                        ConditionExpression:

                            "attribute_not_exists(centreId)"
                    }
                )
            }
        });
    }


    // ================= EXECUTE TRANSACTION =================

    try {

        await db.send(

            new TransactWriteCommand({

                TransactItems: writes
            })
        );

    } catch (error) {


        // ================= LOST THE RACE =================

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

            return null;
        }


        // Forward unexpected errors to the caller.

        throw error;
    }


    return updated;
};


// ================= RELEASE A CLAIM =================

// Shared by "Cancel claim" and the expiry job, so both return stock the
// same way. Only for items that have not left the centre.
const release = (request, delivery, now) => {

    delivery.status = "Cancelled";

    delivery.cancelledAt = now;

    // Release shelter reservation.
    request.reservedQuantity -= delivery.quantity;

    return {

        // Restore collection centre inventory.
        available: delivery.quantity,

        reserved: -delivery.quantity,

        previous: "Reserved",

        eventStatus: "Released"
    };
};


const reopenedNote = (request) =>
    request.openState === "OPEN"
        ? " Your request is open to other volunteers again."
        : "";


// ================= EXPIRED CLAIM RESPONSE =================

const hasExpired = (request, deliveryId, volunteerId) =>
    (request?.deliveries || []).some(
        (delivery) =>
            delivery.deliveryId === deliveryId &&
            delivery.volunteerId === volunteerId &&
            delivery.releaseReason === "expired"
    );


const claimExpired = (res) => {

    return res.status(409).json({

        success: false,

        message:
            `Your claim expired because the items were not collected within ${CLAIM_TTL_MINUTES} minutes. ` +
            "They are back in stock, so you can claim them again if they are still available."
    });
};


// ================= EXPIRE A CLAIM =================

// Called by jobs/releaseExpiredClaims.js. Returns false when there is nothing
// to release, or when the volunteer or shelter changed the request first.
export const expireClaim = async (requestId, now) => {

    const request = await readRequest(requestId);

    const delivery = (request?.deliveries || []).find(
        (item) =>
            item.status === "Claimed" &&
            claimExpiryOf(item) <= now
    );

    if (!delivery) {
        return false;
    }

    if ((request.reservedQuantity ?? 0) < delivery.quantity) {
        throw new Error("Reserved quantity does not match the claim");
    }

    delivery.releaseReason = "expired";

    const updated = await saveChange({
        request,
        delivery,
        now,
        ...release(request, delivery, now)
    });

    if (!updated) {
        return false;
    }

    const items = describeItems(delivery.quantity, request.itemType);
    const name = delivery.volunteerName;

    const expired = {
        type: "claim_expired",
        title: "Claim expired"
    };

    await notify([
        {
            userId: delivery.volunteerId,
            ...expired,
            message: `Your claim on ${items} for ${request.shelterName} expired because they were not collected in time. They are back in stock.`
        },
        {
            userId: request.shelterId,
            ...expired,
            message: `${name} did not collect ${items} in time.${reopenedNote(updated)}`
        },
        {
            userId: delivery.centreId,
            ...expired,
            message: `${name} did not collect ${items} in time. They are back in your available stock.`
        }
    ]);

    return true;
};


// ================= PICKUP OPERATIONS =================

export const change = (action) => async (req, res) => {

    const {
        requestId,
        deliveryId
    } = req.params;

    const {
        version,
        centreId,
        quantity
    } = req.body || {};


    // ================= FETCH SHELTER REQUEST =================

    const result = await db.send(

        new GetCommand({

            TableName: requests,

            Key: {
                requestId
            },

            ConsistentRead: true
        })
    );

    const request = result.Item;

    if (!request) {

        return res.status(404).json({

            success: false,

            message: "Request not found"
        });
    }


    // ================= EXPIRED CLAIM =================

    if (hasExpired(request, deliveryId, req.user.userId)) {

        return claimExpired(res);
    }


    // ================= VERSION VALIDATION =================

    // Prevent outdated updates and double claims.

    if (
        !Number.isSafeInteger(version) ||
        version !== request.version
    ) {

        return conflict(res);
    }

    const now = new Date().toISOString();

    let delivery;

    let available = 0;

    let reserved = 0;

    let eventStatus;

    let previous;


    // ================= CLAIM PICKUP =================

    if (action === "claim") {

        // Validate quantity and collection centre.

        if (
            !Number.isSafeInteger(quantity) ||
            quantity < 1 ||
            quantity > 99999 ||
            typeof centreId !== "string" ||
            !centreId.trim()
        ) {

            return res.status(400).json({

                success: false,

                message:
                    "Enter a valid collection centre and quantity"
            });
        }


        // Prevent duplicate reservations.

        if (
            (request.reservedQuantity ?? 0) !== 0 ||
            quantity > need(request)
        ) {

            return conflict(res);
        }


        // Verify collection centre.

        const centreNames = await centres();

        const centreName = centreNames.get(centreId);

        if (!centreName) {

            return res.status(404).json({

                success: false,

                message: "Collection centre unavailable"
            });
        }


        // Create delivery record.

        delivery = {

            deliveryId: randomUUID(),

            centreId,

            centreName,

            quantity,

            volunteerId: req.user.userId,

            volunteerName: req.user.name,

            status: "Claimed",

            createdAt: now,

            claimExpiresAt: expiryFor(now)
        };


        request.deliveries ??= [];

        request.deliveries.push(delivery);

        request.reservedQuantity =
            (request.reservedQuantity ?? 0) + quantity;


        // Reduce available inventory.
        // Increase reserved inventory.

        available = -quantity;

        reserved = quantity;

        eventStatus = "Reserved";

    } else {


        // ================= FIND VOLUNTEER PICKUP =================

        delivery = (request.deliveries || []).find(

            (item) =>

                item.deliveryId === deliveryId &&

                item.volunteerId === req.user.userId
        );


        if (!delivery) {

            return res.status(404).json({

                success: false,

                message: "Pickup not found"
            });
        }


        // ================= VALIDATE CURRENT STATUS =================

        const beforeCollection =

            action === "collect" ||

            action === "cancel";


        const expectedStatus = beforeCollection

            ? "Claimed"

            : "In Transit";


        if (
            delivery.status !== expectedStatus ||
            // The shelter may hold other reservations besides this one.
            (request.reservedQuantity ?? 0) < delivery.quantity
        ) {

            return conflict(res);
        }


        // ================= CHANGING SHELTER REQUIREMENTS =================

        if (

            ["collect", "deliver"].includes(action) &&

            delivery.quantity > need(request)

        ) {

            return res.status(409).json({

                success: false,

                message: beforeCollection

                    ? "Shelter requirement reduced. Cancel this pickup and claim the revised quantity."

                    : "Shelter requirement reduced. Reassign or request a return for the excess quantity first."
            });
        }


        // ================= CONFIRM COLLECTION =================

        if (action === "collect") {

            delivery.status = "In Transit";

            delivery.pickedUpAt = now;


            // Remove physically collected items
            // from the reserved inventory.

            reserved = -delivery.quantity;

            previous = "Reserved";

            eventStatus = "Outgoing";


        // ================= CONFIRM DELIVERY =================

        } else if (action === "deliver") {

            delivery.status = "Delivered";

            delivery.deliveredAt = now;

            previous = "Outgoing";

            eventStatus = "Delivered";

            // Shelter will confirm the actual received quantity.
            // receivedQuantity is updated by the Shelter controller.


        // ================= CANCEL OR RETURN PICKUP =================

        } else if (action === "cancel") {

            ({
                available,
                reserved,
                previous,
                eventStatus
            } = release(request, delivery, now));

        } else {

            return res.status(400).json({

                success: false,

                message: "Invalid pickup operation"
            });
        }
    }


    // ================= SAVE THE CHANGE =================

    const updated = await saveChange({
        request,
        delivery,
        now,
        available,
        reserved,
        previous,
        eventStatus
    });

    if (!updated) {

        // Say so when the expiry job was the one that got there first.
        const latest = deliveryId && await readRequest(requestId);

        return hasExpired(latest, deliveryId, req.user.userId)
            ? claimExpired(res)
            : conflict(res);
    }


    // ================= NOTIFICATIONS =================

    const items = describeItems(delivery.quantity, request.itemType);
    const name = delivery.volunteerName;

    const [type, title, shelterMessage, centreMessage] = {

        claim: [
            "pickup_claimed",
            "Pickup claimed",
            `${name} will bring you ${items} from ${delivery.centreName}.`,
            `${name} is coming to collect ${items} for ${request.shelterName}.`
        ],

        collect: [
            "items_collected",
            "Items collected",
            `${name} has picked up ${items} and is on the way to you.`,
            `${name} collected ${items} for ${request.shelterName}.`
        ],

        deliver: [
            "delivery_completed",
            "Delivery completed",
            `${name} delivered ${items}. Please confirm how many you received.`,
            `${name} delivered ${items} to ${request.shelterName}.`
        ],

        cancel: [
            "pickup_cancelled",
            "Pickup cancelled",
            `${name} can no longer bring ${items}.${reopenedNote(updated)}`,
            `${name} cancelled the pickup of ${items}. They are back in your available stock.`
        ]

    }[action];

    await notify([
        {
            userId: request.shelterId,
            type,
            title,
            message: shelterMessage
        },
        {
            userId: delivery.centreId,
            type,
            title,
            message: centreMessage
        }
    ]);


    // ================= SUCCESS RESPONSE =================

    const messages = {

        claim: "Pickup claimed successfully",

        collect: "Items collected successfully",

        deliver: "Delivery marked successfully",

        cancel: "Pickup cancelled successfully",

    };


    return res.status(

        action === "claim" ? 201 : 200

    ).json({

        success: true,

        message: messages[action],

        delivery,

        version: updated.version
    });
};