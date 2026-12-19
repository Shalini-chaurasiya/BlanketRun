import "dotenv/config";

import {

    DescribeTimeToLiveCommand,

    UpdateTimeToLiveCommand

} from "@aws-sdk/client-dynamodb";

import { client } from "../config/dynamodb.js";


// ================= TABLE CONFIGURATION =================

const TRACKING_TABLE =

    process.env.TRACKING_TABLE ||

    "BlanketRunTracking";


// ================= ENABLE TTL =================

const enableTrackingTTL = async () => {

    try {

        const result = await client.send(

            new DescribeTimeToLiveCommand({

                TableName: TRACKING_TABLE
            })
        );


        const ttl = result.TimeToLiveDescription;


        // ================= ENABLE IF DISABLED =================

        if (ttl.TimeToLiveStatus === "DISABLED") {

            await client.send(

                new UpdateTimeToLiveCommand({

                    TableName: TRACKING_TABLE,

                    TimeToLiveSpecification: {

                        AttributeName: "expiresAt",

                        Enabled: true
                    }
                })
            );


            console.log(
                "Tracking TTL enablement requested!"
            );

        } else if (

            ttl.AttributeName !== "expiresAt" ||

            ttl.TimeToLiveStatus === "DISABLING"

        ) {

            throw new Error(
                "Check existing TTL configuration"
            );

        } else {

            console.log(
                "Tracking TTL status:",
                ttl.TimeToLiveStatus
            );
        }


    } catch (error) {

        console.error(
            "TTL configuration error:",
            error.message
        );

        process.exitCode = 1;
    }
};


enableTrackingTTL();