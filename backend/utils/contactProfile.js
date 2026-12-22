import { ScanCommand } from "@aws-sdk/lib-dynamodb";
import docClient from "../config/dynamodb.js";

// Users are keyed by email, but pickup and delivery records store user IDs.
export async function contactProfile(targetId, targetRole, phoneOnly = false) {
    const showDonor = targetRole === "donor";
    let cursor;
    do {
        const page = await docClient.send(new ScanCommand({
            TableName: process.env.USERS_TABLE,
            FilterExpression: "userId = :id AND #role = :role",
            ExpressionAttributeNames: phoneOnly ? { "#role": "role", "#profile": "profile", "#phone": "phone" } : { "#role": "role", "#profile": "profile", "#phone": "phone", "#name": "name" },
            ExpressionAttributeValues: { ":id": targetId, ":role": targetRole },
            ProjectionExpression: phoneOnly ? "#profile.#phone" : "#name, #profile.#phone, #profile.city" +
                (showDonor ? "" : ", #profile.vehicleType, #profile.availability"),
            ExclusiveStartKey: cursor,
            ConsistentRead: true
        }));
        if (page.Items?.length) return page.Items[0];
        cursor = page.LastEvaluatedKey;
    } while (cursor);
}
