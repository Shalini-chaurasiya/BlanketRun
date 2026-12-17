import "dotenv/config";

import {
    CreateTableCommand
} from "@aws-sdk/client-dynamodb";

import { client } from "../config/dynamodb.js";

// Creates one table; reports "already exists" instead of failing if it is there
const createTable = async (label, params) => {
    try {
        await client.send(new CreateTableCommand(params));

        console.log(`${label} table created successfully!`);

    } catch (error) {

        if (error.name === "ResourceInUseException") {
            console.log(`${label} table already exists!`);
        } else {
            console.error(`${label} table creation error:`, error.message);
            process.exitCode = 1;
        }
    }
};


// ================= USERS =================

const usersTable = {
    TableName: process.env.USERS_TABLE,

    AttributeDefinitions: [
        {
            AttributeName: "email",
            AttributeType: "S"
        }
    ],

    KeySchema: [
        {
            AttributeName: "email",
            KeyType: "HASH"
        }
    ],

    BillingMode: "PAY_PER_REQUEST"
};


// ================= BUNDLES =================

const bundlesTable = {
    TableName: process.env.BUNDLES_TABLE,

    // Only key attributes (table and index keys) are declared here
    AttributeDefinitions: [
        { AttributeName: "bundleId", AttributeType: "S" },
        { AttributeName: "centreId", AttributeType: "S" },
        { AttributeName: "status", AttributeType: "S" },
        { AttributeName: "createdAt", AttributeType: "S" }
    ],

    KeySchema: [
        {
            AttributeName: "bundleId",
            KeyType: "HASH"
        }
    ],

    GlobalSecondaryIndexes: [
        {
            // A centre's own bundles, newest first (centre dashboard)
            IndexName: "centreId-createdAt-index",
            KeySchema: [
                { AttributeName: "centreId", KeyType: "HASH" },
                { AttributeName: "createdAt", KeyType: "RANGE" }
            ],
            Projection: { ProjectionType: "ALL" }
        },
        {
            // All bundles in one status, e.g. every available bundle (volunteer list, spec 03)
            IndexName: "status-createdAt-index",
            KeySchema: [
                { AttributeName: "status", KeyType: "HASH" },
                { AttributeName: "createdAt", KeyType: "RANGE" }
            ],
            Projection: { ProjectionType: "ALL" }
        }
    ],

    BillingMode: "PAY_PER_REQUEST"
};


// ================= NEEDS =================

const needsTable = {
    TableName: process.env.NEEDS_TABLE,

    // Only key attributes (table and index keys) are declared here
    AttributeDefinitions: [
        { AttributeName: "needId", AttributeType: "S" },
        { AttributeName: "shelterId", AttributeType: "S" },
        { AttributeName: "item", AttributeType: "S" },
        { AttributeName: "shelterCity", AttributeType: "S" },
        { AttributeName: "createdAt", AttributeType: "S" }
    ],

    // needId = "<shelterId>_<item>", so one need per item per shelter is enforced by the key
    KeySchema: [
        {
            AttributeName: "needId",
            KeyType: "HASH"
        }
    ],

    GlobalSecondaryIndexes: [
        {
            // A shelter's own needs (shelter dashboard)
            IndexName: "shelterId-item-index",
            KeySchema: [
                { AttributeName: "shelterId", KeyType: "HASH" },
                { AttributeName: "item", KeyType: "RANGE" }
            ],
            Projection: { ProjectionType: "ALL" }
        },
        {
            // Needs in one city (volunteer list, spec 03)
            IndexName: "shelterCity-createdAt-index",
            KeySchema: [
                { AttributeName: "shelterCity", KeyType: "HASH" },
                { AttributeName: "createdAt", KeyType: "RANGE" }
            ],
            Projection: { ProjectionType: "ALL" }
        }
    ],

    BillingMode: "PAY_PER_REQUEST"
};


const createTables = async () => {
    await createTable("Users", usersTable);
    await createTable("Bundles", bundlesTable);
    await createTable("Needs", needsTable);
};

createTables();
