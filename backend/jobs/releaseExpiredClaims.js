import { QueryCommand } from "@aws-sdk/lib-dynamodb";

import docClient from "../config/dynamodb.js";
import { expireClaim } from "../controllers/pickupController.js";
import { CLAIMS_INDEX } from "../utils/claims.js";

const REQUESTS_TABLE =
    process.env.REQUESTS_TABLE ||
    "BlanketRunRequests";


// ================= FIND EXPIRED CLAIMS =================

const findExpired = async (now) => {

    const requestIds = [];
    let cursor;

    do {

        const page = await docClient.send(
            new QueryCommand({
                TableName: REQUESTS_TABLE,
                IndexName: CLAIMS_INDEX,
                KeyConditionExpression:
                    "claimState = :claimed AND claimExpiresAt <= :now",
                ExpressionAttributeValues: {
                    ":claimed": "CLAIMED",
                    ":now": now
                },
                ExclusiveStartKey: cursor
            })
        );

        requestIds.push(...page.Items.map((item) => item.requestId));
        cursor = page.LastEvaluatedKey;

    } while (cursor);

    return requestIds;
};


// ================= RELEASE EXPIRED CLAIMS =================

// Runs every minute: on AWS from releaseClaimsLambda.js, locally from
// scripts/releaseClaims.js. Safe to run twice at the same time.
export const releaseExpiredClaims = async (
    now = new Date().toISOString()
) => {

    let requestIds;

    try {

        requestIds = await findExpired(now);

    } catch (error) {

        if (error.message?.includes("specified index")) {
            throw new Error(
                `${CLAIMS_INDEX} is missing. Run "npm run create:requests" once.`,
                { cause: error }
            );
        }

        throw error;
    }

    const result = {
        found: requestIds.length,
        released: 0,
        skipped: 0,
        failed: 0
    };

    for (const requestId of requestIds) {

        // One bad record must not keep the other claims locked.
        try {

            if (await expireClaim(requestId, now)) {
                result.released += 1;
            } else {
                result.skipped += 1;
            }

        } catch (error) {

            result.failed += 1;

            console.error(
                `Could not release the claim on ${requestId}:`,
                error.message
            );
        }
    }

    if (result.found) {
        console.log("Expired claims:", JSON.stringify(result));
    }

    // Makes the run show up as failed in CloudWatch.
    if (result.failed) {
        throw new Error(
            `${result.failed} of ${result.found} expired claims could not be released`
        );
    }

    return result;
};
