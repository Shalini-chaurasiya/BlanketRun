import "dotenv/config";

import {
    CreateTableCommand,
    DescribeTimeToLiveCommand,
    UpdateTimeToLiveCommand,
    waitUntilTableExists
} from "@aws-sdk/client-dynamodb";

import { client } from "../config/dynamodb.js";
import { NOTIFICATIONS_TABLE as TableName } from "../utils/notify.js";


const createNotificationsTable = async () => {

    try {

        await client.send(
            new CreateTableCommand({
                TableName,
                AttributeDefinitions: [
                    { AttributeName: "userId", AttributeType: "S" },
                    { AttributeName: "id", AttributeType: "S" }
                ],
                KeySchema: [
                    { AttributeName: "userId", KeyType: "HASH" },
                    { AttributeName: "id", KeyType: "RANGE" }
                ],
                BillingMode: "PAY_PER_REQUEST"
            })
        );

        console.log(`${TableName} created successfully`);

    } catch (error) {

        if (error.name !== "ResourceInUseException") throw error;

        console.log(`${TableName} already exists`);
    }

    await waitUntilTableExists(
        { client, maxWaitTime: 120, minDelay: 1, maxDelay: 5 },
        { TableName }
    );


    // DynamoDB deletes notifications after 30 days, at no write cost.

    const { TimeToLiveDescription } = await client.send(
        new DescribeTimeToLiveCommand({ TableName })
    );

    if (
        !["ENABLED", "ENABLING"].includes(
            TimeToLiveDescription?.TimeToLiveStatus
        )
    ) {

        await client.send(
            new UpdateTimeToLiveCommand({
                TableName,
                TimeToLiveSpecification: {
                    AttributeName: "expiresAt",
                    Enabled: true
                }
            })
        );
    }

    console.log("Notifications table is ready!");
};


createNotificationsTable().catch((error) => {

    console.error("Table creation error:", error.message);

    process.exitCode = 1;
});
