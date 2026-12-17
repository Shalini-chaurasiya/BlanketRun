require("dotenv").config();

const {
    ListTablesCommand
} = require("@aws-sdk/client-dynamodb");

const { client } = require("./config/dynamodb");

const testDB = async () => {
    try {
        const result = await client.send(
            new ListTablesCommand({})
        );

        console.log("DynamoDB connected successfully!");
        console.log("Tables:", result.TableNames);

    } catch (error) {
        console.error("Database connection failed:", error.message);
    }
};

testDB();