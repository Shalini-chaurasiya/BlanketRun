import { randomUUID } from "node:crypto";

import { BatchWriteCommand } from "@aws-sdk/lib-dynamodb";

import docClient from "../config/dynamodb.js";


export const NOTIFICATIONS_TABLE =
    process.env.NOTIFICATIONS_TABLE ||
    "BlanketRunNotifications";

const KEEP_SECONDS = 30 * 24 * 60 * 60;
const BATCH_SIZE = 25;
const MAX_ATTEMPTS = 3;


// ================= ITEM WORDING =================

const plurals = {
    blanket: "blankets",
    jacket: "jackets",
    sweater: "sweaters"
};

// Custom items are stored as "other:<hash>", so prefer their saved name.

export const describeItems = (quantity, itemType, itemName) => {

    const name =
        itemName ||
        (quantity === 1 ? itemType : plurals[itemType] || itemType);

    return `${quantity} ${name}`;
};


// ================= SEND NOTIFICATIONS =================

// Call this only after the stock transaction has committed.
// It never throws: a lost notification must not fail a stock change
// that has already been saved.

export const notify = async (notifications) => {

    const now = Date.now();

    const writes = notifications
        .filter((notification) => notification?.userId)
        .map(({ userId, type, about = "delivery", title, message, read = false }) => ({
            PutRequest: {
                Item: {
                    userId,
                    // Millisecond prefix keeps the list in time order.
                    id: `${now}-${randomUUID()}`,
                    type,
                    about,
                    title,
                    message,
                    ...(read ? { readAt: new Date(now).toISOString() } : {}),
                    createdAt: new Date(now).toISOString(),
                    expiresAt: Math.floor(now / 1000) + KEEP_SECONDS
                }
            }
        }));

    try {

        for (let start = 0; start < writes.length; start += BATCH_SIZE) {

            let pending = writes.slice(start, start + BATCH_SIZE);

            for (
                let attempt = 1;
                pending.length && attempt <= MAX_ATTEMPTS;
                attempt += 1
            ) {

                const result = await docClient.send(
                    new BatchWriteCommand({
                        RequestItems: {
                            [NOTIFICATIONS_TABLE]: pending
                        }
                    })
                );

                pending =
                    result.UnprocessedItems?.[NOTIFICATIONS_TABLE] || [];

                if (pending.length && attempt < MAX_ATTEMPTS) {
                    await new Promise((resolve) =>
                        setTimeout(resolve, 50 * 2 ** attempt)
                    );
                }
            }

            if (pending.length) {
                console.error(
                    `Notifications not delivered: ${pending.length}`
                );
            }
        }

    } catch (error) {

        console.error("Notification write error:", error.message);
    }
};
