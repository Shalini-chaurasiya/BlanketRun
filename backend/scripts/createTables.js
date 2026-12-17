import "dotenv/config";

import {
    CreateTableCommand
} from "@aws-sdk/client-dynamodb";

import { client } from "../config/dynamodb.js";

const createUsersTable = async () => {
    try {
        const params = {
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

        await client.send(new CreateTableCommand(params));

        console.log("Users table created successfully!");

    } catch (error) {

        if (error.name === "ResourceInUseException") {
            console.log("Users table already exists!");
        } else {
            console.error("Table creation error:", error.message);
            process.exitCode = 1;
        }
    }
};

createUsersTable();