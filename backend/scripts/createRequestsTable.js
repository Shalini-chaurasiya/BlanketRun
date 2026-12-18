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
import { CLAIMS_INDEX, claimFields } from "../utils/claims.js";


// ================= TABLE NAME =================

const REQUESTS_TABLE =
    process.env.REQUESTS_TABLE ||
    "BlanketRunRequests";


// ================= ADD MISSING INDEX =================

const ensureIndex = async (IndexName, hashKey, rangeKey, ProjectionType) => {

    const findIndex = async () => {

        const { Table } = await client.send(
            new DescribeTableCommand({
                TableName: REQUESTS_TABLE
            })
        );

        return Table.GlobalSecondaryIndexes?.find(
            (item) => item.IndexName === IndexName
        );
    };

    let index = await findIndex();

    if (!index) {

        await client.send(
            new UpdateTableCommand({
                TableName: REQUESTS_TABLE,
                AttributeDefinitions: [hashKey, rangeKey].map(
                    (AttributeName) => ({
                        AttributeName,
                        AttributeType: "S"
                    })
                ),
                GlobalSecondaryIndexUpdates: [
                    {
                        Create: {
                            IndexName,
                            KeySchema: [
                                {
                                    AttributeName: hashKey,
                                    KeyType: "HASH"
                                },
                                {
                                    AttributeName: rangeKey,
                                    KeyType: "RANGE"
                                }
                            ],
                            Projection: { ProjectionType }
                        }
                    }
                ]
            })
        );
    }

    while (index?.IndexStatus !== "ACTIVE") {

        await new Promise((resolve) => setTimeout(resolve, 1000));

        index = await findIndex();
    }
};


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
                },

                {
                    AttributeName: "claimState",
                    AttributeType: "S"
                },

                {
                    AttributeName: "claimExpiresAt",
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
                },

                // Only holds requests with an uncollected volunteer claim.
                {
                    IndexName: CLAIMS_INDEX,

                    KeySchema: [

                        {
                            AttributeName: "claimState",
                            KeyType: "HASH"
                        },

                        {
                            AttributeName: "claimExpiresAt",
                            KeyType: "RANGE"
                        }
                    ],

                    Projection: {
                        ProjectionType: "KEYS_ONLY"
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


    // ================= ADD INDEXES TO OLDER TABLES =================

    // DynamoDB builds one new index at a time.

    await ensureIndex(
        "OpenRequirementsIndex",
        "openState",
        "requiredBy",
        "ALL"
    );

    await ensureIndex(
        CLAIMS_INDEX,
        "claimState",
        "claimExpiresAt",
        "KEYS_ONLY"
    );


    // ================= FILL IN INDEX FIELDS =================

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

            // Claims that were open before the expiry feature.
            const { claimState, claimExpiresAt } =
                claimFields(request.deliveries);

            if (claimState && request.claimState !== claimState) {

                try {

                    await docClient.send(
                        new UpdateCommand({
                            TableName: REQUESTS_TABLE,
                            Key: {
                                requestId: request.requestId
                            },
                            UpdateExpression:
                                "SET claimState = :state, claimExpiresAt = :expiry",
                            ConditionExpression: "#version = :version",
                            ExpressionAttributeNames: {
                                "#version": "version"
                            },
                            ExpressionAttributeValues: {
                                ":state": claimState,
                                ":expiry": claimExpiresAt,
                                ":version": request.version
                            }
                        })
                    );

                } catch (error) {

                    // Changed meanwhile: the API filled in the fields itself.
                    if (error.name !== "ConditionalCheckFailedException") {
                        throw error;
                    }
                }
            }
        }

        lastKey = scan.LastEvaluatedKey;
    } while (lastKey);


    // ================= VERIFY TABLE =================

    const { Table: table } = await client.send(
        new DescribeTableCommand({
            TableName: REQUESTS_TABLE
        })
    );

    const findIndex = (name) =>
        table.GlobalSecondaryIndexes?.find(
            (item) => item.IndexName === name
        );

    const index = findIndex("ShelterIndex");
    const openIndex = findIndex("OpenRequirementsIndex");
    const claimsIndex = findIndex(CLAIMS_INDEX);


    if (
        table.KeySchema.length !== 1 ||
        table.KeySchema[0].AttributeName !== "requestId" ||
        index?.KeySchema[0].AttributeName !== "shelterId" ||
        index?.Projection.ProjectionType !== "ALL" ||
        openIndex?.KeySchema[0].AttributeName !== "openState" ||
        openIndex?.KeySchema[1].AttributeName !== "requiredBy" ||
        openIndex?.Projection.ProjectionType !== "ALL" ||
        claimsIndex?.KeySchema[0].AttributeName !== "claimState" ||
        claimsIndex?.KeySchema[1].AttributeName !== "claimExpiresAt" ||
        table.AttributeDefinitions.some(
            (attribute) =>
                [
                    "requestId",
                    "shelterId",
                    "openState",
                    "requiredBy",
                    "claimState",
                    "claimExpiresAt"
                ].includes(
                    attribute.AttributeName
                ) &&
                attribute.AttributeType !== "S"
        )
    ) {

        throw new Error(
            "Invalid table structure or missing index"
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

    console.log(
        CLAIMS_INDEX,
        claimsIndex.IndexStatus
    );
};


createRequestsTable().catch((error) => {

    console.error(
        "Table creation error:",
        error.message
    );

    process.exitCode = 1;
});