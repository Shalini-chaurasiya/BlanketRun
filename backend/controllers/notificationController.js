import {
    QueryCommand,
    UpdateCommand
} from "@aws-sdk/lib-dynamodb";

import docClient from "../config/dynamodb.js";
import { NOTIFICATIONS_TABLE } from "../utils/notify.js";


// One marker item per user records "everything up to here is read".
// "read-marker" sorts after every timestamp id, so a descending query
// returns it first, together with the newest notifications.

const READ_MARKER = "read-marker";
const PAGE_SIZE = 50;

const validId = (id) =>
    typeof id === "string" &&
    /^\d{13}-[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id);

const sendError = (res, status, message) =>
    res.status(status).json({
        success: false,
        message
    });


// ================= GET MY NOTIFICATIONS =================

export const list = async (req, res) => {

    try {

        const result = await docClient.send(
            new QueryCommand({
                TableName: NOTIFICATIONS_TABLE,
                KeyConditionExpression: "userId = :userId",
                ExpressionAttributeValues: {
                    ":userId": req.user.userId
                },
                ScanIndexForward: false,
                Limit: PAGE_SIZE + 1
            })
        );

        const items = result.Items || [];

        const readUpTo =
            items.find((item) => item.id === READ_MARKER)?.readUpTo || "";

        const notifications = items
            .filter((item) => item.id !== READ_MARKER)
            .slice(0, PAGE_SIZE)
            .map((item) => ({
                id: item.id,
                type: item.type,
                about: item.about,
                title: item.title,
                message: item.message,
                createdAt: item.createdAt,
                read: Boolean(item.readAt) || item.id <= readUpTo
            }));

        return res.status(200).json({
            success: true,
            message: "Notifications fetched successfully",
            notifications,
            unreadCount: notifications.filter((item) => !item.read).length,
            latestId: notifications[0]?.id || null
        });

    } catch (error) {

        console.error("Fetch notifications error:", error.message);

        return sendError(res, 500, "Unable to fetch notifications");
    }
};


// ================= MARK ONE AS READ =================

export const markRead = async (req, res) => {

    const { id } = req.params;

    if (!validId(id)) {
        return sendError(res, 400, "Invalid notification ID");
    }

    try {

        await docClient.send(
            new UpdateCommand({
                TableName: NOTIFICATIONS_TABLE,
                Key: {
                    userId: req.user.userId,
                    id
                },
                UpdateExpression:
                    "SET readAt = if_not_exists(readAt, :now)",
                ConditionExpression: "attribute_exists(id)",
                ExpressionAttributeValues: {
                    ":now": new Date().toISOString()
                }
            })
        );

        return res.status(200).json({
            success: true,
            message: "Notification marked as read"
        });

    } catch (error) {

        if (error.name === "ConditionalCheckFailedException") {
            return sendError(res, 404, "Notification not found");
        }

        console.error("Mark notification error:", error.message);

        return sendError(res, 500, "Unable to update notification");
    }
};


// ================= MARK ALL AS READ =================

export const markAllRead = async (req, res) => {

    const { upTo } = req.body || {};

    if (!validId(upTo)) {
        return sendError(res, 400, "Invalid notification ID");
    }

    try {

        await docClient.send(
            new UpdateCommand({
                TableName: NOTIFICATIONS_TABLE,
                Key: {
                    userId: req.user.userId,
                    id: READ_MARKER
                },
                UpdateExpression: "SET readUpTo = :upTo",
                // A slower, older request must not move the marker back.
                ConditionExpression:
                    "attribute_not_exists(readUpTo) OR readUpTo < :upTo",
                ExpressionAttributeValues: {
                    ":upTo": upTo
                }
            })
        );

    } catch (error) {

        if (error.name !== "ConditionalCheckFailedException") {

            console.error("Mark all notifications error:", error.message);

            return sendError(res, 500, "Unable to update notifications");
        }
    }

    return res.status(200).json({
        success: true,
        message: "All notifications marked as read"
    });
};
