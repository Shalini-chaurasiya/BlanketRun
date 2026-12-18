import { randomUUID } from "node:crypto";

import {
    GetCommand,
    ScanCommand,
    TransactWriteCommand
} from "@aws-sdk/lib-dynamodb";

import db from "../config/dynamodb.js";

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

                Cancelled: delivery.returnedAt
                    ? "returned"
                    : "cancelled"
            };

            const status = statusMap[delivery.status];

            if (!status) {
                continue;
            }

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

                returnedAt: delivery.returnedAt,

                actualQuantity: delivery.actualQuantity,

                needsReview:

                    ["claimed", "collected"].includes(status) &&

                    delivery.quantity > need(request)
            });
        }


        // ================= AVAILABLE PICKUPS =================

        // Skip fulfilled, cancelled or already reserved requests.

        const hasActiveVolunteerPickup = (
            request.deliveries || []
        ).some((delivery) =>
            delivery.volunteerId &&
            ["Claimed", "In Transit", "Delivered"].includes(
                delivery.status
            )
        );

        if (
            !need(request) ||
            (request.reservedQuantity ?? 0) !== 0 ||
            hasActiveVolunteerPickup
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

            createdAt: now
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
            request.reservedQuantity !== delivery.quantity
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

                    : "Shelter requirement reduced. Return the full bundle to the collection centre before confirming return."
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

        } else if (

            action === "cancel" ||

            action === "return"

        ) {

            // Physical return confirmation is mandatory
            // after collection.

            if (
                action === "return" &&
                req.body?.returnedToCentre !== true
            ) {

                return res.status(400).json({

                    success: false,

                    message: "Confirm physical return first"
                });
            }


            delivery.status = "Cancelled";

            delivery.cancelledAt = now;


            if (!beforeCollection) {

                delivery.returnedAt = now;
            }


            // Release shelter reservation.

            request.reservedQuantity -= delivery.quantity;


            // Restore collection centre inventory.

            available = delivery.quantity;

            reserved = beforeCollection

                ? -delivery.quantity

                : 0;


            previous = beforeCollection

                ? "Reserved"

                : "Outgoing";


            eventStatus = beforeCollection

                ? "Released"

                : "Returned";

        } else {

            return res.status(400).json({

                success: false,

                message: "Invalid pickup operation"
            });
        }
    }


    // ================= UPDATE DELIVERY TIMESTAMP =================

    delivery.updatedAt = now;


    // ================= UPDATE SHELTER REQUIREMENT =================

    const updated = summarize({

        ...request,

        version: version + 1,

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

                    ":version": version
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

                    requestId,

                    volunteerManaged: true,

                    volunteer: delivery.volunteerName,

                    itemType: request.itemType,

                    quantity: delivery.quantity,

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

                            ":requestId": requestId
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


        // ================= DOUBLE CLAIM PREVENTION =================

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

            return conflict(res);
        }


        // Forward unexpected errors to Express error handler.

        throw error;
    }


    // ================= SUCCESS RESPONSE =================

    const messages = {

        claim: "Pickup claimed successfully",

        collect: "Items collected successfully",

        deliver: "Delivery marked successfully",

        cancel: "Pickup cancelled successfully",

        return: "Items returned successfully"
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