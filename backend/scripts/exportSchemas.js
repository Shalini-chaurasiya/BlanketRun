import "dotenv/config";

import {
    ListTablesCommand,
    DescribeTableCommand
} from "@aws-sdk/client-dynamodb";

import { client } from "../config/dynamodb.js";

const exportSchemas = async () => {
    try {
        if (!process.env.DYNAMODB_ENDPOINT) {
            throw new Error(
                "Local DynamoDB endpoint is missing"
            );
        }

        const result = await client.send(
            new ListTablesCommand({})
        );

        const schemas = [];

        for (const tableName of result.TableNames) {

            const { Table } = await client.send(
                new DescribeTableCommand({
                    TableName: tableName
                })
            );

            const schema = {
                TableName: Table.TableName,

                AttributeDefinitions:
                    Table.AttributeDefinitions,

                KeySchema: Table.KeySchema,

                BillingMode: "PAY_PER_REQUEST"
            };

            if (Table.GlobalSecondaryIndexes?.length) {

                schema.GlobalSecondaryIndexes =
                    Table.GlobalSecondaryIndexes.map(
                        (index) => ({
                            IndexName: index.IndexName,
                            KeySchema: index.KeySchema,
                            Projection: index.Projection
                        })
                    );
            }

            schemas.push(schema);
        }

        console.log(
            JSON.stringify(schemas, null, 2)
        );

    } catch (error) {

        console.error(
            "Schema export failed:",
            error.message
        );

        process.exitCode = 1;
    }
};

exportSchemas();