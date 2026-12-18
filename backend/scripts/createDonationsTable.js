import "dotenv/config";

import {
    CreateTableCommand,
    waitUntilTableExists
} from "@aws-sdk/client-dynamodb";

import { client } from "../config/dynamodb.js";


const DONATIONS_TABLE =
    process.env.DONATIONS_TABLE ||
    "BlanketRunDonations";


// ================= CREATE DONATIONS TABLE =================

const createDonationsTable = async () => {

    try {

        const params = {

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
        };


        await client.send(
            new CreateTableCommand(params)
        );


        await waitUntilTableExists(
            {
                client,
                maxWaitTime: 60
            },
            {
                TableName: DONATIONS_TABLE
            }
        );


        console.log(
            "Donations table created successfully!"
        );

        console.log(
            "Table name:",
            DONATIONS_TABLE
        );


    } catch (error) {

        if (error.name === "ResourceInUseException") {

            console.log(
                "Donations table already exists!"
            );

        } else {

            console.error(
                "Table creation error:",
                error.message
            );

            process.exitCode = 1;
        }
    }
};

createDonationsTable();