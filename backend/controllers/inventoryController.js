import { createHash } from "node:crypto";

import {
    QueryCommand,
    GetCommand,
    TransactWriteCommand
} from "@aws-sdk/lib-dynamodb";

import docClient from "../config/dynamodb.js";


// ================= TABLE NAMES =================

const INVENTORY_TABLE =
    process.env.INVENTORY_TABLE ||
    "BlanketRunInventory";

const EVENTS_TABLE =
    process.env.CENTRE_EVENTS_TABLE ||
    "BlanketRunCentreEvents";


// ================= VALID ITEM TYPES =================

const itemTypes = [
    "blanket",
    "jacket",
    "sweater",
    "gloves",
    "socks"
];

const makeCustomItemType = (name) =>
    `other:${createHash("sha256")
        .update(name.normalize("NFC").toLowerCase())
        .digest("hex")
        .slice(0, 32)}`;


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

const validate = (condition, message) => {

    if (!condition) {

        const error = new Error(message);

        error.invalid = true;

        throw error;
    }
};


// Validate text fields

const validateText = (value, max = 100) => {

    validate(
        typeof value === "string" &&
        value.trim().length > 0 &&
        value.trim().length <= max,

        "Enter a valid name or description"
    );

    return value.trim();
};


// Validate item quantity

const validateQuantity = (quantity) => {

    validate(
        Number.isSafeInteger(quantity) &&
        quantity > 0 &&
        quantity <= 99999,

        "Quantity must be between 1 and 99999"
    );

    return quantity;
};

const resolveItem = (itemType, itemName) => {
    if (itemTypes.includes(itemType)) {
        return { itemType };
    }

    const name = validateText(itemName, 80).normalize("NFC");
    const customType = makeCustomItemType(name);

    validate(
        itemType === "other" || itemType === customType,
        "Select Other and enter a valid item name"
    );

    return {
        itemType: customType,
        itemName: name
    };
};


// ================= FETCH CENTRE RECORDS =================

const fetchRecords = async (tableName, centreId) => {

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


// ================= GET INVENTORY AND DASHBOARD =================

export const getInventory = async (req, res) => {

    try {

        // Logged-in collection centre ID

        const centreId = req.user.userId;


        // Fetch inventory and transaction records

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


        // Format inventory

        const stock = itemTypes.map((itemType) => {

            const item = inventory.find(
                (record) => record.itemType === itemType
            );

            return {

                itemType,

                availableQuantity:
                    item?.availableQuantity ?? 0,

                reservedQuantity:
                    item?.reservedQuantity ?? 0
            };
        });

        const customItems = new Map();

        for (const record of [...inventory, ...records]) {
            if (
                record.itemType?.startsWith("other:") &&
                typeof record.itemName === "string" &&
                !customItems.has(record.itemType)
            ) {
                customItems.set(record.itemType, record.itemName);
            }
        }

        for (const [itemType, itemName] of customItems) {
            const item = inventory.find(
                (record) => record.itemType === itemType
            );

            stock.push({
                itemType,
                itemName,
                availableQuantity: item?.availableQuantity ?? 0,
                reservedQuantity: item?.reservedQuantity ?? 0
            });
        }


        // Calculate available stock

        const available = stock.reduce(

            (total, item) =>
                total + item.availableQuantity,

            0
        );


        // Calculate reserved stock

        const reserved = stock.reduce(

            (total, item) =>
                total + item.reservedQuantity,

            0
        );


        // Dashboard statistics

        const stats = {

            total: available + reserved,

            available,

            reserved,

            pending: records.filter(
                (record) => record.status === "Expected"
            ).length,

            pickups: records.filter(
                (record) => record.status === "Reserved"
            ).length,

            completedPickups: records.filter(
                (record) => record.status === "Outgoing"
            ).length,

            lowStock: stock.filter(
                (item) => item.availableQuantity <= 5
            ).length
        };


        // Return only statistics

        if (req.path === "/stats") {

            return res.status(200).json({

                success: true,

                stats
            });
        }


        // Latest records first

        records.sort(

            (a, b) =>
                b.updatedAt.localeCompare(a.updatedAt)
        );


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


// ================= INVENTORY OPERATIONS =================

const inventoryOperation = (status) => {

    return async (req, res) => {

        const centreId = req.user.userId;

        const body = req.body || {};

        const now = new Date().toISOString();


        // Required previous transaction status

        const previousStatus = {

            Received: "Expected",

            Outgoing: "Reserved",

            Released: "Reserved"

        }[status];


        // Existing transaction or new transaction

        const id = previousStatus
            ? req.params.id
            : body.requestId;


        try {

            // ================= VALIDATE ID =================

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


                if (
                    existingRecord.status !== previousStatus
                ) {

                    return sendError(
                        res,
                        409,
                        "Transaction already processed"
                    );
                }


                record = {

                    ...existingRecord,

                    status,

                    updatedAt: now
                };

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
                    ["Drop-off", "Home pickup"].includes(
                        body.mode
                    ),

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


                // Only usable items increase available stock

                if (body.condition === "Good") {

                    availableChange = record.quantity;
                }
            }


            // ================= STOCK CORRECTION =================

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


                // Reduce available stock

                availableChange = -record.quantity;


                // Increase reserved stock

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


                // Restore available inventory

                availableChange = quantity;


                // Remove reservation

                reservedChange = -quantity;
            }


            // ================= EVENT TRANSACTION =================

            const eventTransaction = {

                Put: {

                    TableName: EVENTS_TABLE,

                    Item: record
                }
            };


            // Prevent duplicate confirmation

            if (previousStatus) {

                eventTransaction.Put.ConditionExpression =
                    "#status = :previousStatus";


                eventTransaction.Put.ExpressionAttributeNames = {

                    "#status": "status"
                };


                eventTransaction.Put.ExpressionAttributeValues = {

                    ":previousStatus": previousStatus
                };

            } else {

                // Prevent duplicate request IDs

                eventTransaction.Put.ConditionExpression =
                    "attribute_not_exists(centreId)";
            }


            const transactions = [eventTransaction];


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

                if (record.itemName) {
                    values[":itemName"] = record.itemName;
                    updateExpression +=
                        ", itemName = if_not_exists(itemName, :itemName)";
                }

                updateExpression += `
                    ADD availableQuantity :available,
                        reservedQuantity :reserved
                `;


                const conditionsList = [];


                // Prevent negative available stock

                if (availableChange < 0) {

                    conditionsList.push(
                        "availableQuantity >= :minimumAvailable"
                    );

                    values[":minimumAvailable"] =
                        -availableChange;
                }


                // Prevent negative reserved stock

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


                transactions.push(inventoryTransaction);
            }


            // ================= EXECUTE TRANSACTION =================

            const command = new TransactWriteCommand({

                TransactItems: transactions
            });


            await docClient.send(command);


            // ================= SUCCESS RESPONSE =================

            return res.status(200).json({

                success: true,

                message: "Inventory operation successful",

                record
            });


        } catch (error) {


            // Validation error

            if (error.invalid) {

                return sendError(
                    res,
                    400,
                    error.message
                );
            }


            // Transaction conflict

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


// Reserve volunteer pickup

export const reservePickup =
    inventoryOperation("Reserved");


// Confirm volunteer handover

export const confirmHandover =
    inventoryOperation("Outgoing");


// Cancel volunteer pickup

export const cancelPickup =
    inventoryOperation("Released");