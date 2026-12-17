import {
    GetCommand,
    PutCommand,
    QueryCommand,
    UpdateCommand
} from "@aws-sdk/lib-dynamodb";

import { unmarshall } from "@aws-sdk/util-dynamodb";

import docClient from "../config/dynamodb.js";
import { ITEM_TYPES } from "../config/items.js";

const NEEDS_TABLE = process.env.NEEDS_TABLE;

const URGENCIES = ["high", "medium", "low"];
const URGENCY_ORDER = { high: 0, medium: 1, low: 2 };

const MAX_QTY = 1000;
const MAX_NEED_ID = 200;

const EDITABLE_FIELDS = ["version", "qtyNeeded", "urgency", "deadline"];


// ================= HELPERS =================

const validQty = (value) =>
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= MAX_QTY;

// Today's date in India as YYYY-MM-DD (the event runs on IST)
const todayIST = () =>
    new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

// A real calendar date in YYYY-MM-DD, today (IST) or later.
// Plain string comparison works because the format is fixed-width.
const validDeadline = (value) => {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    const parsed = new Date(`${value}T00:00:00Z`);

    if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
        return false;
    }

    return value >= todayIST();
};

// remaining = what still needs to be sent, never below 0
const withRemaining = (need) => ({
    ...need,
    remaining: Math.max(
        0,
        need.qtyNeeded - (need.qtyReceived ?? 0) - (need.qtyIncoming ?? 0)
    )
});

const badRequest = (res, message) =>
    res.status(400).json({ success: false, message });

const notFound = (res) =>
    res.status(404).json({ success: false, message: "Need not found" });


// ================= CREATE A NEED =================

export const createNeed = async (req, res) => {
    try {
        const { item, qtyNeeded, urgency, deadline } = req.body || {};

        if (!ITEM_TYPES.includes(item)) {
            return badRequest(res, "Choose blankets, jackets or sweaters");
        }

        if (!validQty(qtyNeeded)) {
            return badRequest(res, `Quantity must be a whole number from 1 to ${MAX_QTY}`);
        }

        if (!URGENCIES.includes(urgency)) {
            return badRequest(res, "Urgency must be high, medium or low");
        }

        // deadline is optional: undefined or null means none
        if (deadline !== undefined && deadline !== null && !validDeadline(deadline)) {
            return badRequest(res, "Deadline must be today or a later date");
        }

        const profile = req.user.profile || {};
        const now = new Date().toISOString();

        const need = {
            // One need per item per shelter: the key itself makes a second one impossible
            needId: `${req.user.userId}_${item}`,
            shelterId: req.user.userId,

            // Copied so the volunteer list needs no lookup per need
            shelterName: profile.organisationName,
            shelterAddress: profile.address,
            shelterCity: profile.city,
            shelterPincode: profile.pincode,

            item,
            qtyNeeded,
            qtyIncoming: 0,
            qtyReceived: 0,
            urgency,

            version: 1,
            createdAt: now,
            updatedAt: now
        };

        if (deadline) {
            need.deadline = deadline;
        }

        await docClient.send(
            new PutCommand({
                TableName: NEEDS_TABLE,
                Item: need,
                ConditionExpression: "attribute_not_exists(needId)"
            })
        );

        return res.status(201).json({
            success: true,
            message: "Need posted",
            need: withRemaining(need)
        });

    } catch (error) {

        if (error.name === "ConditionalCheckFailedException") {
            const item = req.body.item;

            return res.status(409).json({
                success: false,
                message: `You already have a need for ${item}. Edit it instead.`,
                needId: `${req.user.userId}_${item}`
            });
        }

        console.error("Create need error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};


// ================= LIST MY NEEDS =================

export const getMyNeeds = async (req, res) => {
    try {
        const needs = [];
        let lastKey;

        do {
            const result = await docClient.send(
                new QueryCommand({
                    TableName: NEEDS_TABLE,
                    IndexName: "shelterId-item-index",

                    KeyConditionExpression: "shelterId = :shelterId",

                    ExpressionAttributeValues: {
                        ":shelterId": req.user.userId
                    },

                    ExclusiveStartKey: lastKey
                })
            );

            needs.push(...(result.Items || []).map(withRemaining));

            lastKey = result.LastEvaluatedKey;

        } while (lastKey);

        // Most urgent first, then by item name
        needs.sort((a, b) =>
            (URGENCY_ORDER[a.urgency] ?? 9) - (URGENCY_ORDER[b.urgency] ?? 9) ||
            a.item.localeCompare(b.item)
        );

        const totals = needs.reduce(
            (sum, need) => ({
                requested: sum.requested + need.qtyNeeded,
                incoming: sum.incoming + (need.qtyIncoming ?? 0),
                received: sum.received + (need.qtyReceived ?? 0),
                remaining: sum.remaining + need.remaining
            }),
            { requested: 0, incoming: 0, received: 0, remaining: 0 }
        );

        return res.status(200).json({
            success: true,
            message: "Needs fetched",
            needs,
            totals
        });

    } catch (error) {

        console.error("Get needs error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};


// ================= GET ONE OF MY NEEDS =================

export const getNeed = async (req, res) => {
    try {
        const { needId } = req.params;

        if (needId.length > MAX_NEED_ID) {
            return notFound(res);
        }

        const result = await docClient.send(
            new GetCommand({
                TableName: NEEDS_TABLE,
                Key: { needId },

                // The edit page must see the latest version
                ConsistentRead: true
            })
        );

        // Another shelter's need looks the same as a missing one
        if (!result.Item || result.Item.shelterId !== req.user.userId) {
            return notFound(res);
        }

        return res.status(200).json({
            success: true,
            message: "Need fetched",
            need: withRemaining(result.Item)
        });

    } catch (error) {

        console.error("Get need error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};


// ================= EDIT A NEED =================

export const updateNeed = async (req, res) => {
    const { needId } = req.params;
    const body = req.body || {};

    try {
        if (needId.length > MAX_NEED_ID) {
            return notFound(res);
        }

        // Received / incoming are only changed by deliveries (spec 03)
        const unknownField = Object.keys(body).find(
            (key) => !EDITABLE_FIELDS.includes(key)
        );

        if (unknownField) {
            return badRequest(res, `Unknown field: ${unknownField}`);
        }

        const { version, qtyNeeded, urgency, deadline } = body;

        if (!Number.isInteger(version) || version < 1) {
            return badRequest(res, "Version is required");
        }

        if (qtyNeeded === undefined && urgency === undefined && deadline === undefined) {
            return badRequest(res, "Nothing to update");
        }

        if (qtyNeeded !== undefined && !validQty(qtyNeeded)) {
            return badRequest(res, `Quantity must be a whole number from 1 to ${MAX_QTY}`);
        }

        if (urgency !== undefined && !URGENCIES.includes(urgency)) {
            return badRequest(res, "Urgency must be high, medium or low");
        }

        // deadline: null removes it
        if (deadline !== undefined && deadline !== null && !validDeadline(deadline)) {
            return badRequest(res, "Deadline must be today or a later date");
        }

        const now = new Date().toISOString();

        const setParts = [
            "#version = #version + :one",
            "updatedAt = :now"
        ];
        const removeParts = [];

        const names = { "#version": "version" };

        const values = {
            ":one": 1,
            ":now": now,
            ":me": req.user.userId,
            ":seen": version
        };

        let condition = "shelterId = :me AND #version = :seen";

        if (qtyNeeded !== undefined) {
            // previousQtyNeeded reads the old value inside the same atomic update
            setParts.push(
                "previousQtyNeeded = qtyNeeded",
                "qtyNeeded = :qty",
                "qtyChangedAt = :now"
            );
            values[":qty"] = qtyNeeded;

            // Never below what the shelter has already received
            condition += " AND qtyReceived <= :qty";
        }

        if (urgency !== undefined) {
            setParts.push("urgency = :urgency");
            values[":urgency"] = urgency;
        }

        if (deadline === null) {
            removeParts.push("deadline");
        } else if (deadline !== undefined) {
            setParts.push("deadline = :deadline");
            values[":deadline"] = deadline;
        }

        const updateExpression =
            `SET ${setParts.join(", ")}` +
            (removeParts.length ? ` REMOVE ${removeParts.join(", ")}` : "");

        const result = await docClient.send(
            new UpdateCommand({
                TableName: NEEDS_TABLE,
                Key: { needId },

                UpdateExpression: updateExpression,
                ConditionExpression: condition,

                ExpressionAttributeNames: names,
                ExpressionAttributeValues: values,

                ReturnValues: "ALL_NEW",

                // On failure, return the need as it was so we can tell which rule failed
                ReturnValuesOnConditionCheckFailure: "ALL_OLD"
            })
        );

        return res.status(200).json({
            success: true,
            message: "Need updated",
            need: withRemaining(result.Attributes)
        });

    } catch (error) {

        if (error.name === "ConditionalCheckFailedException") {

            // lib-dynamodb leaves this item in DynamoDB's raw format
            const old = error.Item ? unmarshall(error.Item) : null;

            if (!old || old.shelterId !== req.user.userId) {
                return notFound(res);
            }

            if (old.version !== body.version) {
                return res.status(409).json({
                    success: false,
                    message: "This need changed while you were editing. Please review the latest numbers.",
                    need: withRemaining(old)
                });
            }

            return badRequest(
                res,
                `You have already received ${old.qtyReceived}. The need cannot be lower than that.`
            );
        }

        console.error("Update need error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};
