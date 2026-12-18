import "dotenv/config";

import {
    CreateTableCommand,
    DescribeTableCommand,
    waitUntilTableExists
} from "@aws-sdk/client-dynamodb";

import { client } from "../config/dynamodb.js";


// ================= TABLE CONFIGURATION =================

const tables = [

    {
        tableName:
            process.env.INVENTORY_TABLE ||
            "BlanketRunInventory",

        partitionKey: "centreId",

        sortKey: "itemType"
    },

    {
        tableName:
            process.env.CENTRE_EVENTS_TABLE ||
            "BlanketRunCentreEvents",

        partitionKey: "centreId",

        sortKey: "id"
    }
];


// ================= CREATE TABLE =================

const createTable = async (table) => {

    const {
        tableName,
        partitionKey,
        sortKey
    } = table;

    try {

        const params = {

            TableName: tableName,

            AttributeDefinitions: [

                {
                    AttributeName: partitionKey,
                    AttributeType: "S"
                },

                {
                    AttributeName: sortKey,
                    AttributeType: "S"
                }
            ],

            KeySchema: [

                {
                    AttributeName: partitionKey,
                    KeyType: "HASH"
                },

                {
                    AttributeName: sortKey,
                    KeyType: "RANGE"
                }
            ],

            BillingMode: "PAY_PER_REQUEST"
        };

        await client.send(
            new CreateTableCommand(params)
        );

        console.log(`${tableName} created successfully`);

    } catch (error) {

        if (error.name === "ResourceInUseException") {

            console.log(`${tableName} already exists`);

        } else {

            throw error;
        }
    }


    // Wait until table is active

    await waitUntilTableExists(
        {
            client,
            maxWaitTime: 90,
            minDelay: 1,
            maxDelay: 5
        },
        {
            TableName: tableName
        }
    );


    // Verify table structure

    const result = await client.send(
        new DescribeTableCommand({
            TableName: tableName
        })
    );

    const keys = result.Table.KeySchema;

    if (
        keys.length !== 2 ||
        keys[0].AttributeName !== partitionKey ||
        keys[1].AttributeName !== sortKey ||
        result.Table.AttributeDefinitions.some(
            (attribute) =>
                [partitionKey, sortKey].includes(
                    attribute.AttributeName
                ) &&
                attribute.AttributeType !== "S"
        )
    ) {

        throw new Error(
            `Incorrect key schema for ${tableName}`
        );
    }

    console.log(
        tableName,
        result.Table.TableStatus
    );
};


// ================= CREATE ALL TABLES =================

const createInventoryTables = async () => {

    try {

        for (const table of tables) {

            await createTable(table);
        }

        console.log("All inventory tables are ready!");

    } catch (error) {

        console.error(
            "Table creation error:",
            error.message
        );

        process.exitCode = 1;
    }
};

createInventoryTables();