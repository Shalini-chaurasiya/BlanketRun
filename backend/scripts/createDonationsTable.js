import "dotenv/config";

import {
    CreateTableCommand,
    DescribeTableCommand,
    UpdateTableCommand,
    waitUntilTableExists
} from "@aws-sdk/client-dynamodb";

import { client } from "../config/dynamodb.js";

const DONATIONS_TABLE =
    process.env.DONATIONS_TABLE ||
    "BlanketRunDonations";

const createDonationsTable = async () => {
    try {
        await client.send(
            new CreateTableCommand({
                TableName: DONATIONS_TABLE,
                AttributeDefinitions: [
                    {
                        AttributeName: "donationId",
                        AttributeType: "S"
                    },
                    {
                        AttributeName: "donorId",
                        AttributeType: "S"
                    },
                    {
                        AttributeName: "createdAt",
                        AttributeType: "S"
                    }
                ],
                KeySchema: [
                    {
                        AttributeName: "donationId",
                        KeyType: "HASH"
                    }
                ],
                GlobalSecondaryIndexes: [
                    {
                        IndexName: "DonorIndex",
                        KeySchema: [
                            {
                                AttributeName: "donorId",
                                KeyType: "HASH"
                            },
                            {
                                AttributeName: "createdAt",
                                KeyType: "RANGE"
                            }
                        ],
                        Projection: {
                            ProjectionType: "ALL"
                        }
                    }
                ],
                BillingMode: "PAY_PER_REQUEST"
            })
        );

        console.log("Donations table created.");
    } catch (error) {
        if (error.name !== "ResourceInUseException") {
            throw error;
        }

        console.log("Donations table already exists.");
    }

    await waitUntilTableExists(
        {
            client,
            maxWaitTime: 120,
            minDelay: 1,
            maxDelay: 5
        },
        {
            TableName: DONATIONS_TABLE
        }
    );

    let description = await client.send(
        new DescribeTableCommand({
            TableName: DONATIONS_TABLE
        })
    );
    let donorIndex = description.Table.GlobalSecondaryIndexes?.find(
        (index) => index.IndexName === "DonorIndex"
    );

    if (!donorIndex) {
        await client.send(
            new UpdateTableCommand({
                TableName: DONATIONS_TABLE,
                AttributeDefinitions: [
                    {
                        AttributeName: "donorId",
                        AttributeType: "S"
                    },
                    {
                        AttributeName: "createdAt",
                        AttributeType: "S"
                    }
                ],
                GlobalSecondaryIndexUpdates: [
                    {
                        Create: {
                            IndexName: "DonorIndex",
                            KeySchema: [
                                {
                                    AttributeName: "donorId",
                                    KeyType: "HASH"
                                },
                                {
                                    AttributeName: "createdAt",
                                    KeyType: "RANGE"
                                }
                            ],
                            Projection: {
                                ProjectionType: "ALL"
                            }
                        }
                    }
                ]
            })
        );
    }

    const deadline = Date.now() + 120000;

    do {
        description = await client.send(
            new DescribeTableCommand({
                TableName: DONATIONS_TABLE
            })
        );
        donorIndex = description.Table.GlobalSecondaryIndexes?.find(
            (index) => index.IndexName === "DonorIndex"
        );

        if (donorIndex?.IndexStatus === "ACTIVE") break;
        if (Date.now() >= deadline) {
            throw new Error("DonorIndex did not become active.");
        }

        await new Promise((resolve) => setTimeout(resolve, 1000));
    } while (true);

    const table = description.Table;
    const keySchemaIsValid =
        table.KeySchema.length === 1 &&
        table.KeySchema[0].AttributeName === "donationId" &&
        table.KeySchema[0].KeyType === "HASH";
    const indexSchemaIsValid =
        donorIndex.KeySchema.length === 2 &&
        donorIndex.KeySchema[0].AttributeName === "donorId" &&
        donorIndex.KeySchema[0].KeyType === "HASH" &&
        donorIndex.KeySchema[1].AttributeName === "createdAt" &&
        donorIndex.KeySchema[1].KeyType === "RANGE" &&
        donorIndex.Projection.ProjectionType === "ALL";

    if (!keySchemaIsValid || !indexSchemaIsValid) {
        throw new Error("Donations table schema or DonorIndex is invalid.");
    }

    console.log(DONATIONS_TABLE, table.TableStatus);
    console.log("DonorIndex", donorIndex.IndexStatus);
};

createDonationsTable().catch((error) => {
    console.error("Create donations table error:", error.message);
    process.exitCode = 1;
});
