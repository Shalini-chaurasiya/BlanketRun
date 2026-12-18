import "dotenv/config";

import {
    CreateTableCommand,
    DescribeTableCommand,
    UpdateTableCommand,
    waitUntilTableExists
} from "@aws-sdk/client-dynamodb";

import {
    ScanCommand,
    UpdateCommand
} from "@aws-sdk/lib-dynamodb";

import docClient, { client } from "../config/dynamodb.js";


// ================= TABLE NAME =================

const REQUESTS_TABLE =
    process.env.REQUESTS_TABLE ||
    "BlanketRunRequests";


// ================= CREATE REQUESTS TABLE =================

const createRequestsTable = async () => {

    try {

        const params = {

            TableName: REQUESTS_TABLE,

            AttributeDefinitions: [

                {
                    AttributeName: "requestId",
                    AttributeType: "S"
                },

                {
                    AttributeName: "shelterId",
                    AttributeType: "S"
                },

                {
                    AttributeName: "openState",
                    AttributeType: "S"
                },

                {
                    AttributeName: "requiredBy",
                    AttributeType: "S"
                }
            ],

            KeySchema: [

                {
                    AttributeName: "requestId",
                    KeyType: "HASH"
                }
            ],

            GlobalSecondaryIndexes: [

                {
                    IndexName: "ShelterIndex",

                    KeySchema: [

                        {
                            AttributeName: "shelterId",
                            KeyType: "HASH"
                        }
                    ],

                    Projection: {
                        ProjectionType: "ALL"
                    }
                },

                {
                    IndexName: "OpenRequirementsIndex",

                    KeySchema: [

                        {
                            AttributeName: "openState",
                            KeyType: "HASH"
                        },

                        {
                            AttributeName: "requiredBy",
                            KeyType: "RANGE"
                        }
                    ],

                    Projection: {
                        ProjectionType: "ALL"
                    }
                }
            ],

            BillingMode: "PAY_PER_REQUEST"
        };


        await client.send(
            new CreateTableCommand(params)
        );

        console.log(
            "BlanketRunRequests table created successfully!"
        );

    } catch (error) {

        if (error.name === "ResourceInUseException") {

            console.log("Requests table already exists!");

        } else {

            throw error;
        }
    }


    // ================= WAIT FOR TABLE =================

    await waitUntilTableExists(

        {
            client,
            maxWaitTime: 120,
            minDelay: 1,
            maxDelay: 5
        },

        {
            TableName: REQUESTS_TABLE
        }
    );


    // ================= VERIFY TABLE =================

    const result = await client.send(

        new DescribeTableCommand({

            TableName: REQUESTS_TABLE
        })
    );


    let table = result.Table;

    let index = table.GlobalSecondaryIndexes?.find(
        (item) => item.IndexName === "ShelterIndex"
    );
    let openIndex = table.GlobalSecondaryIndexes?.find(
        (item) => item.IndexName === "OpenRequirementsIndex"
    );

    if (!openIndex) {
        await client.send(
            new UpdateTableCommand({
                TableName: REQUESTS_TABLE,
                AttributeDefinitions: [
                    {
                        AttributeName: "openState",
                        AttributeType: "S"
                    },
                    {
                        AttributeName: "requiredBy",
                        AttributeType: "S"
                    }
                ],
                GlobalSecondaryIndexUpdates: [
                    {
                        Create: {
                            IndexName: "OpenRequirementsIndex",
                            KeySchema: [
                                {
                                    AttributeName: "openState",
                                    KeyType: "HASH"
                                },
                                {
                                    AttributeName: "requiredBy",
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

    while (!openIndex || openIndex.IndexStatus !== "ACTIVE") {
        await new Promise((resolve) => setTimeout(resolve, 1000));

        const updatedDescription = await client.send(
            new DescribeTableCommand({
                TableName: REQUESTS_TABLE
            })
        );

        openIndex =
            updatedDescription.Table.GlobalSecondaryIndexes?.find(
                (item) =>
                    item.IndexName === "OpenRequirementsIndex"
            );
    }

    let lastKey;

    do {
        const scan = await docClient.send(
            new ScanCommand({
                TableName: REQUESTS_TABLE,
                ExclusiveStartKey: lastKey
            })
        );

        for (const request of scan.Items || []) {
            const remainingQuantity = Math.max(
                0,
                (request.cancelled ? 0 : request.requiredQuantity) -
                (request.receivedQuantity || 0) -
                (request.reservedQuantity || 0)
            );
            const openState =
                !request.cancelled && remainingQuantity > 0
                    ? "OPEN"
                    : "CLOSED";

            if (request.openState !== openState) {
                await docClient.send(
                    new UpdateCommand({
                        TableName: REQUESTS_TABLE,
                        Key: {
                            requestId: request.requestId
                        },
                        UpdateExpression:
                            "SET openState = :openState",
                        ExpressionAttributeValues: {
                            ":openState": openState
                        }
                    })
                );
            }
        }

        lastKey = scan.LastEvaluatedKey;
    } while (lastKey);

    const refreshedTable = await client.send(
        new DescribeTableCommand({
            TableName: REQUESTS_TABLE
        })
    );

    table = refreshedTable.Table;

    index = refreshedTable.Table.GlobalSecondaryIndexes?.find(
        (item) => item.IndexName === "ShelterIndex"
    );
    openIndex =
        refreshedTable.Table.GlobalSecondaryIndexes?.find(
            (item) =>
                item.IndexName === "OpenRequirementsIndex"
        );


    if (
        table.KeySchema.length !== 1 ||
        table.KeySchema[0].AttributeName !== "requestId" ||
        index?.KeySchema[0].AttributeName !== "shelterId" ||
        index?.Projection.ProjectionType !== "ALL" ||
        openIndex?.KeySchema[0].AttributeName !== "openState" ||
        openIndex?.KeySchema[1].AttributeName !== "requiredBy" ||
        openIndex?.Projection.ProjectionType !== "ALL" ||
        table.AttributeDefinitions.some(
            (attribute) =>
                [
                    "requestId",
                    "shelterId",
                    "openState",
                    "requiredBy"
                ].includes(
                    attribute.AttributeName
                ) &&
                attribute.AttributeType !== "S"
        )
    ) {

        throw new Error(
            "Invalid table structure or ShelterIndex missing"
        );
    }


    console.log(
        REQUESTS_TABLE,
        table.TableStatus
    );

    console.log(
        "ShelterIndex",
        index.IndexStatus
    );

    console.log(
        "OpenRequirementsIndex",
        openIndex.IndexStatus
    );
};


createRequestsTable().catch((error) => {

    console.error(
        "Table creation error:",
        error.message
    );

    process.exitCode = 1;
});