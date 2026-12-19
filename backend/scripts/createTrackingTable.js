import "dotenv/config";

import {
    CreateTableCommand,
    DescribeTableCommand,
    waitUntilTableExists
} from "@aws-sdk/client-dynamodb";

import { client } from "../config/dynamodb.js";


// ================= TABLE CONFIGURATION =================

const TRACKING_TABLE =
    process.env.TRACKING_TABLE ||
    "BlanketRunTracking";


// ================= CREATE TRACKING TABLE =================

const createTrackingTable = async () => {

    try {

        const params = {

            TableName: TRACKING_TABLE,

            AttributeDefinitions: [

                {
                    AttributeName: "trackingId",
                    AttributeType: "S"
                }
            ],

            KeySchema: [

                {
                    AttributeName: "trackingId",
                    KeyType: "HASH"
                }
            ],

            BillingMode: "PAY_PER_REQUEST"
        };


        // ================= CREATE TABLE =================

        try {

            await client.send(
                new CreateTableCommand(params)
            );

            console.log(
                "Tracking table created successfully!"
            );

        } catch (error) {

            if (
                error.name !== "ResourceInUseException"
            ) {
                throw error;
            }

            console.log(
                "Tracking table already exists!"
            );
        }


        // ================= WAIT UNTIL ACTIVE =================

        await waitUntilTableExists(
            {
                client,
                maxWaitTime: 60
            },
            {
                TableName: TRACKING_TABLE
            }
        );


        // ================= VERIFY TABLE =================

        const result = await client.send(

            new DescribeTableCommand({

                TableName: TRACKING_TABLE
            })
        );

        const table = result.Table;


        if (
            table.KeySchema.length !== 1 ||
            table.KeySchema[0].AttributeName !== "trackingId" ||
            table.KeySchema[0].KeyType !== "HASH" ||
            !table.AttributeDefinitions.some(
                (attribute) =>
                    attribute.AttributeName === "trackingId" &&
                    attribute.AttributeType === "S"
            )
        ) {

            throw new Error(
                "Invalid tracking table schema"
            );
        }


        console.log(
            "Table Name:",
            table.TableName
        );

        console.log(
            "Table Status:",
            table.TableStatus
        );

        console.log(
            "Tracking table is ready!"
        );


    } catch (error) {

        console.error(
            "Tracking table creation error:",
            error.message
        );

        process.exitCode = 1;
    }
};


// ================= EXECUTE =================

createTrackingTable();