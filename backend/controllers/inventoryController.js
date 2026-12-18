import { createHash } from "node:crypto";

import {
    QueryCommand,
    GetCommand,
    TransactWriteCommand
} from "@aws-sdk/lib-dynamodb";

import docClient from "../config/dynamodb.js";
import { summarize } from "./requirementController.js";
import { describeItems, notify } from "../utils/notify.js";


// ================= TABLE NAMES =================

const INVENTORY_TABLE =
    process.env.INVENTORY_TABLE ||
    "BlanketRunInventory";

const EVENTS_TABLE =
    process.env.CENTRE_EVENTS_TABLE ||
    "BlanketRunCentreEvents";

const REQUESTS_TABLE =
    process.env.REQUESTS_TABLE ||
    "BlanketRunRequests";

const DONATIONS_TABLE =
    process.env.DONATIONS_TABLE ||
    "BlanketRunDonations";


// ================= VALID ITEM TYPES =================

const itemTypes = [
    "blanket",
    "jacket",
    "sweater",
    "gloves",
    "socks"
];


// ================= CUSTOM ITEM TYPE =================

const makeCustomItemType = (name) => {

    const hash = createHash("sha256")
        .update(name.normalize("NFC").toLowerCase())
        .digest("hex")
        .slice(0, 32);

    return `other:${hash}`;
};


// ================= VALID CONDITIONS =================

const conditions = [
    "Good",
    "Needs mild cleaning",
    "Not usable"
];


// ================= ERROR RESPONSE =================

const sendError = (res, status, message) => {

    return res.status(status).json({
        success: false,
        message
    });
};


// ================= VALIDATION HELPERS =================

const validate = (
    condition,
    message,
    httpStatus = 400
) => {

    if (!condition) {

        const error = new Error(message);

        error.invalid = true;
        error.httpStatus = httpStatus;

        throw error;
    }
};


// ================= VALIDATE TEXT =================

const validateText = (value, max = 100) => {

    validate(
        typeof value === "string" &&
        value.trim().length > 0 &&
        value.trim().length <= max,

        "Enter a valid name or description"
    );

    return value.trim();
};


// ================= VALIDATE QUANTITY =================

const validateQuantity = (quantity) => {

    validate(
        Number.isSafeInteger(quantity) &&
        quantity > 0 &&
        quantity <= 99999,

        "Quantity must be between 1 and 99999"
    );

    return quantity;
};


// ================= RESOLVE ITEM TYPE =================

const resolveItem = (itemType, itemName) => {

    if (itemTypes.includes(itemType)) {

        return { itemType };
    }

    const name = validateText(
        itemName,
        80
    ).normalize("NFC");

    const customType = makeCustomItemType(name);

    validate(
        itemType === "other" ||
        itemType === customType,

        "Select Other and enter a valid item name"
    );

    return {
        itemType: customType,
        itemName: name
    };
};


// ================= BUILD SHELTER REQUIREMENT UPDATE =================

const buildRequirementUpdate = async (
    record,
    status,
    body,
    now,
    centreName
) => {

    const transitions = {

        Outgoing: {
            from: "Reserved",
            to: "In Transit",
            timestamp: "pickedUpAt"
        },

        Delivered: {
            from: "In Transit",
            to: "Delivered",
            timestamp: "deliveredAt"
        },

        Released: {
            from: "Reserved",
            to: "Cancelled",
            timestamp: "cancelledAt"
        }
    };


    // ================= VALIDATE SHELTER REQUEST =================

    if (status === "Reserved") {

        validate(
            typeof body.shelterRequestId === "string" &&
            /^[a-zA-Z0-9_-]{8,80}$/.test(
                body.shelterRequestId
            ),

            "Select a shelter requirement"
        );

        record.shelterRequestId =
            body.shelterRequestId;

    } else if (
        !record.shelterRequestId ||
        !transitions[status]
    ) {

        return null;
    }


    // ================= FETCH SHELTER REQUEST =================

    const result = await docClient.send(

        new GetCommand({

            TableName: REQUESTS_TABLE,

            Key: {
                requestId: record.shelterRequestId
            },

            ConsistentRead: true
        })
    );

    const request = result.Item;

    validate(
        Boolean(request),
        "Shelter requirement not found",
        404
    );


    const reservedQuantity =
        request.reservedQuantity ?? 0;

    const receivedQuantity =
        request.receivedQuantity ?? 0;

    const deliveries =
        request.deliveries || [];

    let updatedDeliveries;

    let nextReservedQuantity =
        reservedQuantity;


    // ================= VALIDATE REQUEST DATA =================

    validate(
        typeof request.shelterId === "string" &&
        Number.isSafeInteger(request.version) &&
        Number.isSafeInteger(request.requiredQuantity) &&
        Number.isSafeInteger(receivedQuantity) &&
        Number.isSafeInteger(reservedQuantity) &&
        Array.isArray(deliveries),

        "Shelter requirement data is invalid",

        409
    );


    // ================= RESERVE PICKUP =================

    if (status === "Reserved") {


        // Prevent a conflicting reservation while
        // a volunteer-managed pickup is active.

        validate(
            !deliveries.some((delivery) =>

                delivery.volunteerId &&

                [
                    "Claimed",
                    "In Transit",
                    "Delivered"
                ].includes(delivery.status)
            ),

            "A volunteer pickup is still active for this request.",

            409
        );


        const remainingQuantity = Math.max(
            0,
            request.requiredQuantity -
            receivedQuantity -
            reservedQuantity
        );


        validate(
            !request.cancelled,

            "Shelter requirement is cancelled",

            409
        );


        validate(
            request.itemType === record.itemType,

            "Pickup item does not match the shelter requirement",

            409
        );


        validate(
            record.quantity <= remainingQuantity,

            "Requested quantity is no longer available",

            409
        );


        // Create delivery record.

        const delivery = {

            deliveryId: record.id,

            centreId: record.centreId,

            centreName,

            volunteerName: record.volunteer,

            itemType: record.itemType,

            quantity: record.quantity,

            status: "Reserved",

            createdAt: now
        };


        record.shelterName =
            request.shelterName;

        updatedDeliveries = [
            ...deliveries,
            delivery
        ];

        nextReservedQuantity += record.quantity;

    } else {


        // ================= UPDATE EXISTING DELIVERY =================

        const transition = transitions[status];

        const deliveryIndex = deliveries.findIndex(
            (item) => item.deliveryId === record.id
        );

        const delivery = deliveries[deliveryIndex];


        validate(
            delivery &&
            delivery.status === transition.from,

            "Shelter delivery has changed. Refresh and try again.",

            409
        );


        // ================= RELEASE RESERVED PICKUP =================

        if (status === "Released") {

            validate(
                reservedQuantity >= record.quantity,

                "Shelter reservation quantity mismatch",

                409
            );

            nextReservedQuantity -= record.quantity;
        }


        updatedDeliveries = [...deliveries];

        updatedDeliveries[deliveryIndex] = {

            ...delivery,

            status: transition.to,

            [transition.timestamp]: now
        };
    }


    // ================= CALCULATE REMAINING REQUIREMENT =================

    const remainingQuantity = Math.max(
        0,
        request.requiredQuantity -
        receivedQuantity -
        nextReservedQuantity
    );


    const openState =
        !request.cancelled && remainingQuantity > 0
            ? "OPEN"
            : "CLOSED";


    // ================= SHELTER TRANSACTION =================

    return {

        Update: {

            TableName: REQUESTS_TABLE,

            Key: {
                requestId: request.requestId
            },

            UpdateExpression:

                "SET #deliveries = :deliveries, " +
                "#reserved = :newReserved, " +
                "#version = :newVersion, " +
                "#updatedAt = :now, " +
                "#openState = :openState",


            ConditionExpression:

                "attribute_exists(#requestId) AND " +
                "#shelterId = :shelterId AND " +
                "#version = :oldVersion AND " +
                "#reserved = :oldReserved AND " +
                "#received = :oldReceived AND " +
                "#required = :required AND " +
                "#cancelled = :cancelled",


            ExpressionAttributeNames: {

                "#requestId": "requestId",

                "#shelterId": "shelterId",

                "#deliveries": "deliveries",

                "#reserved": "reservedQuantity",

                "#version": "version",

                "#updatedAt": "updatedAt",

                "#openState": "openState",

                "#received": "receivedQuantity",

                "#required": "requiredQuantity",

                "#cancelled": "cancelled"
            },


            ExpressionAttributeValues: {

                ":shelterId": request.shelterId,

                ":deliveries": updatedDeliveries,

                ":newReserved": nextReservedQuantity,

                ":oldReserved": reservedQuantity,

                ":oldReceived": receivedQuantity,

                ":required": request.requiredQuantity,

                ":oldVersion": request.version,

                ":newVersion": request.version + 1,

                ":cancelled": Boolean(request.cancelled),

                ":now": now,

                ":openState": openState
            }
        }
    };
};


// ================= FETCH DYNAMODB RECORDS =================

const fetchRecords = async (
    tableName,
    centreId
) => {

    const records = [];

    let lastKey;

    do {

        const command = new QueryCommand({

            TableName: tableName,

            KeyConditionExpression:
                "centreId = :centreId",

            ExpressionAttributeValues: {

                ":centreId": centreId
            },

            ConsistentRead: true,

            ExclusiveStartKey: lastKey
        });


        const result = await docClient.send(command);

        records.push(...(result.Items || []));

        lastKey = result.LastEvaluatedKey;

    } while (lastKey);

    return records;
};


// ================= GET INVENTORY =================

export const getInventory = async (req, res) => {

    try {

        const centreId = req.user.userId;


        // Fetch inventory and transaction records.

        const [inventory, records] = await Promise.all([

            fetchRecords(
                INVENTORY_TABLE,
                centreId
            ),

            fetchRecords(
                EVENTS_TABLE,
                centreId
            )
        ]);


        // ================= DEFAULT INVENTORY ITEMS =================

        const stock = itemTypes.map((itemType) => {

            const item = inventory.find(
                (record) =>
                    record.itemType === itemType
            );

            return {

                itemType,

                availableQuantity:
                    item?.availableQuantity ?? 0,

                reservedQuantity:
                    item?.reservedQuantity ?? 0
            };
        });


        // ================= CUSTOM INVENTORY ITEMS =================

        const customItems = new Map();

        for (const record of [...inventory, ...records]) {

            if (
                record.itemType?.startsWith("other:") &&
                typeof record.itemName === "string" &&
                !customItems.has(record.itemType)
            ) {

                customItems.set(
                    record.itemType,
                    record.itemName
                );
            }
        }


        for (const [itemType, itemName] of customItems) {

            const item = inventory.find(
                (record) =>
                    record.itemType === itemType
            );

            stock.push({

                itemType,

                itemName,

                availableQuantity:
                    item?.availableQuantity ?? 0,

                reservedQuantity:
                    item?.reservedQuantity ?? 0
            });
        }


        // ================= CALCULATE AVAILABLE STOCK =================

        const available = stock.reduce(

            (total, item) =>
                total + item.availableQuantity,

            0
        );


        // ================= CALCULATE RESERVED STOCK =================

        const reserved = stock.reduce(

            (total, item) =>
                total + item.reservedQuantity,

            0
        );


        // ================= DASHBOARD STATISTICS =================

        const stats = {

            total: available + reserved,

            available,

            reserved,

            pending: records.filter(
                (record) =>
                    record.status === "Expected"
            ).length,

            pickups: records.filter(
                (record) =>
                    record.status === "Reserved"
            ).length,

            completedPickups: records.filter(
                (record) =>
                    ["Outgoing", "Delivered"].includes(record.status)
            ).length,

            lowStock: stock.filter(
                (item) =>
                    item.availableQuantity <= 5
            ).length
        };


        // ================= RETURN ONLY STATS =================

        if (req.path === "/stats") {

            return res.status(200).json({

                success: true,

                stats
            });
        }


        // ================= SORT TRANSACTION RECORDS =================

        records.sort(

            (a, b) =>
                b.updatedAt.localeCompare(a.updatedAt)
        );


        // ================= SUCCESS RESPONSE =================

        return res.status(200).json({

            success: true,

            stock,

            stats,

            records
        });


    } catch (error) {

        console.error(
            "Inventory fetch error:",
            error.message
        );

        return sendError(
            res,
            500,
            "Unable to fetch inventory"
        );
    }
};

// ================= CONFIRM A VOLUNTEER RETURN =================

export const confirmPickupReturn = async (req, res) => {
    try {
        const centreId = req.user.userId;
        const returnId = req.params.id;

        validate(
            typeof returnId === "string" &&
            /^[a-zA-Z0-9_-]{8,80}$/.test(returnId),
            "Missing or invalid return ID"
        );

        const eventResult = await docClient.send(new GetCommand({
            TableName: EVENTS_TABLE,
            Key: { centreId, id: returnId },
            ConsistentRead: true
        }));
        const event = eventResult.Item;

        validate(
            event &&
            event.status === "Return Pending" &&
            event.returnStatus === "Pending",
            "Return is not awaiting centre confirmation",
            409
        );

        const requestResult = await docClient.send(new GetCommand({
            TableName: REQUESTS_TABLE,
            Key: { requestId: event.requestId },
            ConsistentRead: true
        }));
        const request = requestResult.Item;
        const delivery = request?.deliveries?.find(
            (item) => item.deliveryId === event.deliveryId
        );
        const returnRequest = delivery?.returnRequests?.find(
            (item) => item.returnId === returnId
        );

        validate(
            Number.isSafeInteger(request?.version) &&
            delivery?.centreId === centreId &&
            returnRequest?.status === "Pending" &&
            returnRequest.quantity === event.quantity,
            "Return request changed before confirmation",
            409
        );

        const now = new Date().toISOString();
        const currentRequest = { ...request };
        returnRequest.status = "Confirmed";
        returnRequest.confirmedAt = now;
        returnRequest.confirmedBy = centreId;
        delivery.returnedQuantity =
            (delivery.returnedQuantity ?? 0) + returnRequest.quantity;
        delivery.returnQuantityPending = Math.max(
            0,
            (delivery.returnQuantityPending ?? 0) -
                returnRequest.quantity
        );
        delivery.updatedAt = now;

        if (
            delivery.status === "Cancelled" &&
            delivery.quantity === 0 &&
            delivery.returnRequests.every(
                (item) => item.status === "Confirmed"
            )
        ) {
            delivery.returnedAt = now;
        }

        request.version += 1;
        request.updatedAt = now;

        const updatedEvent = {
            ...event,
            status: "Returned",
            returnStatus: "Confirmed",
            confirmedAt: now,
            updatedAt: now
        };

        await docClient.send(new TransactWriteCommand({
            TransactItems: [
                {
                    Put: {
                        TableName: REQUESTS_TABLE,
                        Item: summarize(request),
                        ConditionExpression:
                            "attribute_exists(requestId) AND shelterId = :shelterId " +
                            "AND #version = :version AND reservedQuantity = :reserved " +
                            "AND receivedQuantity = :received " +
                            "AND requiredQuantity = :required AND cancelled = :cancelled",
                        ExpressionAttributeNames: {
                            "#version": "version"
                        },
                        ExpressionAttributeValues: {
                            ":shelterId": currentRequest.shelterId,
                            ":version": currentRequest.version,
                            ":reserved": currentRequest.reservedQuantity ?? 0,
                            ":received": currentRequest.receivedQuantity ?? 0,
                            ":required": currentRequest.requiredQuantity,
                            ":cancelled": currentRequest.cancelled === true
                        }
                    }
                },
                {
                    Update: {
                        TableName: EVENTS_TABLE,
                        Key: { centreId, id: returnId },
                        UpdateExpression:
                            "SET #status = :returned, returnStatus = :confirmed, " +
                            "confirmedAt = :now, updatedAt = :now",
                        ConditionExpression:
                            "#status = :pending AND returnStatus = :returnPending " +
                            "AND requestId = :requestId AND deliveryId = :deliveryId " +
                            "AND quantity = :quantity",
                        ExpressionAttributeNames: {
                            "#status": "status"
                        },
                        ExpressionAttributeValues: {
                            ":returned": "Returned",
                            ":confirmed": "Confirmed",
                            ":pending": "Return Pending",
                            ":returnPending": "Pending",
                            ":requestId": event.requestId,
                            ":deliveryId": event.deliveryId,
                            ":quantity": event.quantity,
                            ":now": now
                        }
                    }
                },
                {
                    Update: {
                        TableName: INVENTORY_TABLE,
                        Key: {
                            centreId,
                            itemType: event.itemType
                        },
                        UpdateExpression:
                            "SET updatedAt = :now ADD availableQuantity :quantity",
                        ConditionExpression: "attribute_exists(centreId)",
                        ExpressionAttributeValues: {
                            ":now": now,
                            ":quantity": event.quantity
                        }
                    }
                }
            ]
        }));

        await notify([
            {
                userId: delivery.volunteerId,
                type: "return_confirmed",
                title: "Return confirmed",
                message: `${delivery.centreName} received the ${describeItems(event.quantity, event.itemType)} you returned.`
            }
        ]);

        return res.status(200).json({
            success: true,
            message: "Returned items added to available inventory",
            record: updatedEvent,
            version: request.version
        });
    } catch (error) {
        if (error.name === "TransactionCanceledException") {
            return sendError(
                res,
                409,
                "Return was changed or already confirmed"
            );
        }

        if (error.httpStatus) {
            return sendError(res, error.httpStatus, error.message);
        }

        console.error("Confirm pickup return error:", error.message);
        return sendError(res, 500, "Unable to confirm returned items");
    }
};


// ================= INVENTORY OPERATIONS =================

const inventoryOperation = (status) => {

    return async (req, res) => {

        const centreId = req.user.userId;

        const body = req.body || {};

        const now = new Date().toISOString();


        // ================= PREVIOUS TRANSACTION STATUS =================

        const previousStatus = {

            Received: "Expected",

            Outgoing: "Reserved",

            Delivered: "Outgoing",

            Released: "Reserved"

        }[status];


        const id = previousStatus
            ? req.params.id
            : body.requestId;


        try {


            // ================= VALIDATE TRANSACTION ID =================

            validate(
                typeof id === "string" &&
                /^[a-zA-Z0-9_-]{8,80}$/.test(id),

                "Missing or invalid request ID"
            );


            const key = {

                centreId,

                id
            };


            let record;

            let donorDonation;

            let availableChange = 0;

            let reservedChange = 0;


            // ================= EXISTING TRANSACTION =================

            if (previousStatus) {

                const result = await docClient.send(

                    new GetCommand({

                        TableName: EVENTS_TABLE,

                        Key: key,

                        ConsistentRead: true
                    })
                );


                const existingRecord = result.Item;


                if (!existingRecord) {

                    return sendError(
                        res,
                        404,
                        "Transaction not found"
                    );
                }


                // ================= VOLUNTEER PICKUP PROTECTION =================

                // A volunteer-managed pickup must only be
                // processed through the Volunteer controller.

                if (existingRecord.volunteerManaged === true) {

                    return sendError(
                        res,
                        409,
                        "This pickup must be updated from the Volunteer dashboard."
                    );
                }


                // ================= PREVENT DUPLICATE OPERATIONS =================

                if (
                    existingRecord.status !== previousStatus
                ) {

                    return sendError(
                        res,
                        409,
                        "Transaction already processed"
                    );
                }

                if (
                    status === "Received" &&
                    existingRecord.donorManaged === true
                ) {
                    validate(
                        typeof existingRecord.donationId === "string" &&
                        typeof existingRecord.donorId === "string",
                        "Donor donation reference is invalid",
                        409
                    );

                    const donationResult = await docClient.send(
                        new GetCommand({
                            TableName: DONATIONS_TABLE,
                            Key: {
                                donationId: existingRecord.donationId
                            },
                            ConsistentRead: true
                        })
                    );

                    donorDonation = donationResult.Item;

                    validate(
                        donorDonation &&
                        donorDonation.donorId === existingRecord.donorId &&
                        donorDonation.centreId === centreId &&
                        donorDonation.status === "Scheduled" &&
                        donorDonation.donationType === "Physical" &&
                        donorDonation.mode === existingRecord.mode &&
                        Number.isSafeInteger(donorDonation.version),
                        "Scheduled donor donation not found or already processed",
                        409
                    );

                    if (donorDonation.mode === "Home pickup") {
                        validate(
                            existingRecord.pickupStatus === "Delivered" &&
                            donorDonation.pickupStatus === "Delivered" &&
                            Number.isSafeInteger(donorDonation.pickupVersion) &&
                            existingRecord.pickupVersion ===
                                donorDonation.pickupVersion,
                            "The volunteer must deliver this home pickup before centre verification",
                            409
                        );
                    }
                }

                record = {

                    ...existingRecord,

                    status,

                    updatedAt: now
                };

                if (donorDonation?.mode === "Home pickup") {
                    record.pickupStatus = "Verified";
                    record.pickupVersion =
                        donorDonation.pickupVersion + 1;
                }

            } else {


                // ================= NEW TRANSACTION =================

                record = {

                    centreId,

                    id,

                    status,

                    itemType:
                        req.params.itemType ??
                        body.itemType,

                    createdAt: now,

                    updatedAt: now
                };
            }


            // ================= RESOLVE ITEM =================

            const resolvedItem = resolveItem(

                record.itemType,

                record.itemName ?? body.itemName
            );


            record.itemType = resolvedItem.itemType;


            if (resolvedItem.itemName) {

                record.itemName = resolvedItem.itemName;

            } else {

                delete record.itemName;
            }


            // ================= SCHEDULE DONATION =================

            if (status === "Expected") {

                validate(
                    [
                        "Drop-off",
                        "Home pickup"
                    ].includes(body.mode),

                    "Select a valid donation mode"
                );


                validate(
                    typeof body.date === "string" &&
                    /^\d{4}-\d{2}-\d{2}$/.test(body.date) &&
                    Number.isFinite(Date.parse(body.date)) &&
                    new Date(body.date)
                        .toISOString()
                        .slice(0, 10) === body.date,

                    "Enter a valid expected date"
                );


                record.donor = validateText(body.donor);

                record.mode = body.mode;

                record.date = body.date;

                record.expected =
                    validateQuantity(body.quantity);
            }


            // ================= RECEIVE DONATION =================

            else if (
                status === "Walk-in" ||
                status === "Received"
            ) {

                validate(
                    conditions.includes(body.condition),

                    "Select a valid item condition"
                );


                record.condition = body.condition;

                record.quantity =
                    validateQuantity(body.quantity);


                if (status === "Walk-in") {

                    record.donor = "Walk-in";
                }


                if (body.notes) {

                    record.notes = validateText(
                        body.notes,
                        500
                    );
                }


                // Only usable items increase available stock.

                if (body.condition === "Good") {

                    availableChange = record.quantity;
                }
            }


            // ================= INVENTORY CORRECTION =================

            else if (status === "Correction") {

                validate(
                    Number.isSafeInteger(body.delta) &&
                    body.delta !== 0 &&
                    Math.abs(body.delta) <= 99999,

                    "Enter a valid stock adjustment"
                );


                record.notes = validateText(
                    body.notes,
                    500
                );


                record.quantity = body.delta;

                availableChange = body.delta;
            }


            // ================= RESERVE PICKUP =================

            else if (status === "Reserved") {

                record.volunteer =
                    validateText(body.volunteer);


                record.quantity =
                    validateQuantity(body.quantity);


                availableChange = -record.quantity;

                reservedChange = record.quantity;
            }


            // ================= CONFIRM HANDOVER =================

            else if (status === "Outgoing") {

                reservedChange = -validateQuantity(
                    record.quantity
                );
            }


            // ================= CANCEL PICKUP =================

            else if (status === "Released") {

                const quantity = validateQuantity(
                    record.quantity
                );


                availableChange = quantity;

                reservedChange = -quantity;
            }


            // ================= EVENT TRANSACTION =================

            const eventTransaction = {

                Put: {

                    TableName: EVENTS_TABLE,

                    Item: record
                }
            };


            // ================= PREVENT DUPLICATE CONFIRMATION =================

            if (previousStatus) {

                eventTransaction.Put.ConditionExpression =

                    "#status = :previousStatus AND " +

                    "(attribute_not_exists(volunteerManaged) " +

                    "OR volunteerManaged = :manual)";


                eventTransaction.Put.ExpressionAttributeNames = {

                    "#status": "status"
                };


                eventTransaction.Put.ExpressionAttributeValues = {

                    ":previousStatus": previousStatus,

                    ":manual": false
                };

                if (donorDonation?.mode === "Home pickup") {
                    eventTransaction.Put.ConditionExpression +=
                        " AND donorManaged = :donorManaged " +
                        "AND pickupStatus = :delivered " +
                        "AND pickupVersion = :pickupVersion";
                    eventTransaction.Put.ExpressionAttributeValues[
                        ":donorManaged"
                    ] = true;
                    eventTransaction.Put.ExpressionAttributeValues[
                        ":delivered"
                    ] = "Delivered";
                    eventTransaction.Put.ExpressionAttributeValues[
                        ":pickupVersion"
                    ] = donorDonation.pickupVersion;
                }

            } else {


                // Prevent duplicate transaction IDs.

                eventTransaction.Put.ConditionExpression =

                    "attribute_not_exists(centreId)";
            }


            const transactions = [
                eventTransaction
            ];

            if (donorDonation) {
                const isHomePickup =
                    donorDonation.mode === "Home pickup";
                const updateValues = {
                    ":completed": "Completed",
                    ":scheduled": "Scheduled",
                    ":donorId": donorDonation.donorId,
                    ":centreId": centreId,
                    ":version": donorDonation.version,
                    ":one": 1,
                    ":quantity": record.quantity,
                    ":condition": record.condition,
                    ":now": now
                };
                let updateExpression =
                    "SET #status = :completed, receivedQuantity = :quantity, " +
                    "receivedCondition = :condition, receivedAt = :now, updatedAt = :now";
                let conditionExpression =
                    "donorId = :donorId AND centreId = :centreId AND " +
                    "#status = :scheduled AND #version = :version";

                if (isHomePickup) {
                    updateValues[":verified"] = "Verified";
                    updateValues[":delivered"] = "Delivered";
                    updateValues[":pickupVersion"] =
                        donorDonation.pickupVersion;
                    updateValues[":nextPickupVersion"] =
                        donorDonation.pickupVersion + 1;
                    updateExpression +=
                        ", pickupStatus = :verified, " +
                        "pickupVersion = :nextPickupVersion";
                    conditionExpression +=
                        " AND pickupStatus = :delivered " +
                        "AND pickupVersion = :pickupVersion";
                }

                transactions.push({
                    Update: {
                        TableName: DONATIONS_TABLE,
                        Key: {
                            donationId: donorDonation.donationId
                        },
                        UpdateExpression:
                            updateExpression + " ADD #version :one",
                        ConditionExpression: conditionExpression,
                        ExpressionAttributeNames: {
                            "#status": "status",
                            "#version": "version"
                        },
                        ExpressionAttributeValues: updateValues
                    }
                });
            }


            // ================= SHELTER REQUIREMENT TRANSACTION =================

            const requirementTransaction =
                await buildRequirementUpdate(

                    record,

                    status,

                    body,

                    now,

                    req.user.profile?.centreName ||
                    req.user.name ||
                    "Collection Centre"
                );


            if (requirementTransaction) {

                transactions.push(
                    requirementTransaction
                );
            }


            // ================= INVENTORY TRANSACTION =================

            if (
                availableChange !== 0 ||
                reservedChange !== 0
            ) {

                const values = {

                    ":now": now,

                    ":available": availableChange,

                    ":reserved": reservedChange
                };


                let updateExpression = `

                    SET createdAt = if_not_exists(createdAt, :now),
                    updatedAt = :now

                `;


                // Store custom item name.

                if (record.itemName) {

                    values[":itemName"] =
                        record.itemName;


                    updateExpression +=

                        ", itemName = if_not_exists(itemName, :itemName)";
                }


                updateExpression += `

                    ADD availableQuantity :available,
                        reservedQuantity :reserved

                `;


                const conditionsList = [];


                // ================= PREVENT NEGATIVE AVAILABLE STOCK =================

                if (availableChange < 0) {

                    conditionsList.push(

                        "availableQuantity >= :minimumAvailable"
                    );


                    values[":minimumAvailable"] =
                        -availableChange;
                }


                // ================= PREVENT NEGATIVE RESERVED STOCK =================

                if (reservedChange < 0) {

                    conditionsList.push(

                        "reservedQuantity >= :minimumReserved"
                    );


                    values[":minimumReserved"] =
                        -reservedChange;
                }


                const inventoryTransaction = {

                    Update: {

                        TableName: INVENTORY_TABLE,

                        Key: {

                            centreId,

                            itemType: record.itemType
                        },

                        UpdateExpression: updateExpression,

                        ExpressionAttributeValues: values
                    }
                };


                if (conditionsList.length > 0) {

                    inventoryTransaction.Update
                        .ConditionExpression =
                        conditionsList.join(" AND ");
                }


                transactions.push(
                    inventoryTransaction
                );
            }


            // ================= EXECUTE DYNAMODB TRANSACTION =================

            // All operations succeed together or fail together.

            const command = new TransactWriteCommand({

                TransactItems: transactions
            });


            await docClient.send(command);


            // ================= NOTIFICATIONS =================

            const items = describeItems(
                record.quantity ?? record.expected,
                record.itemType,
                record.itemName
            );

            const centreName =
                req.user.profile?.centreName || req.user.name;

            if (donorDonation) {

                const receipt = {
                    type: "donation_received",
                    about: "donation",
                    title: "Donation received"
                };

                await notify([
                    {
                        ...receipt,
                        userId: donorDonation.donorId,
                        message: `${centreName} received ${items}. Thank you!`
                    },
                    {
                        ...receipt,
                        userId: donorDonation.assignedVolunteerId,
                        message: `${centreName} verified the ${items} you brought in.`
                    }
                ]);
            }

            if (requirementTransaction) {

                const [type, title, message] = {

                    Reserved: [
                        "pickup_claimed",
                        "Pickup claimed",
                        `${centreName} set aside ${items} for you. ${record.volunteer} will bring them.`
                    ],

                    Outgoing: [
                        "items_collected",
                        "Items collected",
                        `${record.volunteer} picked up ${items} and is on the way to you.`
                    ],

                    Delivered: [
                        "delivery_completed",
                        "Delivery completed",
                        `${items} from ${centreName} were delivered. Please confirm how many you received.`
                    ],

                    Released: [
                        "pickup_cancelled",
                        "Pickup cancelled",
                        `${centreName} cancelled the delivery of ${items}. Your request is open again.`
                    ]

                }[status];

                await notify([
                    {
                        userId:
                            requirementTransaction.Update
                                .ExpressionAttributeValues[":shelterId"],
                        type,
                        title,
                        message
                    }
                ]);
            }


            // ================= SUCCESS RESPONSE =================

            return res.status(200).json({

                success: true,

                message: "Inventory operation successful",

                record
            });


        } catch (error) {


            // ================= VALIDATION ERROR =================

            if (error.invalid) {

                return sendError(

                    res,

                    error.httpStatus || 400,

                    error.message
                );
            }


            // ================= TRANSACTION CONFLICT =================

            if (

                error.name === "TransactionCanceledException" &&

                (
                    !error.CancellationReasons ||

                    error.CancellationReasons.some(

                        (reason) =>

                            [
                                "ConditionalCheckFailed",
                                "TransactionConflict"
                            ].includes(reason.Code)
                    )
                )
            ) {

                return sendError(

                    res,

                    409,

                    "Insufficient stock, duplicate action or inventory conflict"
                );
            }


            // ================= INTERNAL SERVER ERROR =================

            console.error(

                "Inventory operation error:",

                error.message
            );


            return sendError(

                res,

                500,

                "Unable to update inventory"
            );
        }
    };
};


// ================= EXPORT CONTROLLERS =================


// Add walk-in donation

export const addInventory =
    inventoryOperation("Walk-in");


// Schedule incoming donation

export const scheduleDonation =
    inventoryOperation("Expected");


// Receive scheduled donation

export const receiveDonation =
    inventoryOperation("Received");


// Correct available stock

export const updateInventory =
    inventoryOperation("Correction");


// Reserve pickup manually from Collection Centre

export const reservePickup =
    inventoryOperation("Reserved");


// Confirm handover

export const confirmHandover =
    inventoryOperation("Outgoing");


// Cancel pickup

export const cancelPickup =
    inventoryOperation("Released");


// Mark assigned delivery as delivered

export const markDelivered =
    inventoryOperation("Delivered");