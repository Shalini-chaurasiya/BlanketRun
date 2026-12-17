import "dotenv/config";

import {
    ListTablesCommand
} from "@aws-sdk/client-dynamodb";

import { client } from "./config/dynamodb.js";

const testDB = async () => {
    try {
        const result = await client.send(
            new ListTablesCommand({})
        );

        console.log("DynamoDB connected successfully!");
        console.log("Tables:", result.TableNames);

    } catch (error) {
        console.error("Database error:", error.message);
        process.exitCode = 1;
    }
};

testDB();