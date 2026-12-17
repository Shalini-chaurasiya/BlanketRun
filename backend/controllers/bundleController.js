import { randomUUID } from "node:crypto";

import {
    PutCommand,
    QueryCommand
} from "@aws-sdk/lib-dynamodb";

import docClient from "../config/dynamodb.js";

const BUNDLES_TABLE = process.env.BUNDLES_TABLE;

const ITEM_TYPES = ["blankets", "jackets", "sweaters"];
const STATUSES = ["available", "claimed", "pickedUp", "delivered"];

const MAX_PER_ITEM = 500;
const MAX_NOTE = 200;
const LIST_LIMIT = 100;


// ================= ADD STOCK (ONE BUNDLE) =================

export const addBundle = async (req, res) => {
    try {
        const { items, note } = req.body || {};

        // items must be a plain object, e.g. { blankets: 20, jackets: 8 }
        if (
            !items ||
            typeof items !== "object" ||
            Array.isArray(items)
        ) {
            return res.status(400).json({
                success: false,
                message: "Items are required"
            });
        }

        const unknownItem = Object.keys(items).find(
            (key) => !ITEM_TYPES.includes(key)
        );

        if (unknownItem) {
            return res.status(400).json({
                success: false,
                message: `Unknown item: ${unknownItem}`
            });
        }

        const validCount = (value) =>
            typeof value === "number" &&
            Number.isInteger(value) &&
            value >= 0 &&
            value <= MAX_PER_ITEM;

        if (!Object.values(items).every(validCount)) {
            return res.status(400).json({
                success: false,
                message: `Each item count must be a whole number from 0 to ${MAX_PER_ITEM}`
            });
        }

        // Missing item keys count as 0
        const cleanItems = Object.fromEntries(
            ITEM_TYPES.map((type) => [type, items[type] ?? 0])
        );

        const totalItems = Object.values(cleanItems).reduce(
            (sum, count) => sum + count,
            0
        );

        if (totalItems === 0) {
            return res.status(400).json({
                success: false,
                message: "Add at least one item"
            });
        }

        if (
            note !== undefined &&
            (typeof note !== "string" || note.trim().length > MAX_NOTE)
        ) {
            return res.status(400).json({
                success: false,
                message: `Note must be ${MAX_NOTE} characters or fewer`
            });
        }

        const profile = req.user.profile || {};
        const now = new Date().toISOString();

        const bundle = {
            bundleId: randomUUID(),
            centreId: req.user.userId,

            // Copied so the volunteer list needs no lookup per bundle
            centreName: profile.organisationName,
            centreAddress: profile.address,
            centreCity: profile.city,
            centrePincode: profile.pincode,
            centreOpeningTime: profile.openingTime,
            centreClosingTime: profile.closingTime,

            items: cleanItems,
            totalItems,

            status: "available",
            version: 1,

            createdAt: now,
            updatedAt: now
        };

        // An empty note is left out, not stored as ""
        const trimmedNote = note?.trim();

        if (trimmedNote) {
            bundle.note = trimmedNote;
        }

        await docClient.send(
            new PutCommand({
                TableName: BUNDLES_TABLE,
                Item: bundle,

                // Never overwrite an existing bundle (UUID clash)
                ConditionExpression: "attribute_not_exists(bundleId)"
            })
        );

        return res.status(201).json({
            success: true,
            message: "Bundle added",
            bundle
        });

    } catch (error) {

        if (error.name === "ConditionalCheckFailedException") {
            return res.status(409).json({
                success: false,
                message: "Could not add stock. Please try again"
            });
        }

        console.error("Add bundle error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};


// ================= LIST MY BUNDLES =================

export const getMyBundles = async (req, res) => {
    try {
        const bundles = [];

        const counts = Object.fromEntries(
            STATUSES.map((status) => [status, 0])
        );

        const stock = Object.fromEntries(
            ITEM_TYPES.map((type) => [
                type,
                { onHand: 0, available: 0, reserved: 0 }
            ])
        );

        let lastKey;

        // Read every page so counts and stock cover all bundles, not only the first 100
        do {
            const result = await docClient.send(
                new QueryCommand({
                    TableName: BUNDLES_TABLE,
                    IndexName: "centreId-createdAt-index",

                    KeyConditionExpression: "centreId = :centreId",

                    ExpressionAttributeValues: {
                        ":centreId": req.user.userId
                    },

                    // Newest first
                    ScanIndexForward: false,

                    ExclusiveStartKey: lastKey
                })
            );

            for (const bundle of result.Items || []) {

                if (bundles.length < LIST_LIMIT) {
                    bundles.push(bundle);
                }

                if (bundle.status in counts) {
                    counts[bundle.status] += 1;
                }

                // available -> Available; claimed -> Reserved (still at the centre).
                // pickedUp and delivered have left the centre, so they are not stock.
                const bucket =
                    bundle.status === "available" ? "available" :
                    bundle.status === "claimed" ? "reserved" :
                    null;

                if (bucket) {
                    for (const type of ITEM_TYPES) {
                        const count = bundle.items?.[type] ?? 0;

                        stock[type][bucket] += count;
                        stock[type].onHand += count;
                    }
                }
            }

            lastKey = result.LastEvaluatedKey;

        } while (lastKey);

        return res.status(200).json({
            success: true,
            message: "Bundles fetched",
            bundles,
            counts,
            stock
        });

    } catch (error) {

        console.error("Get bundles error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};
