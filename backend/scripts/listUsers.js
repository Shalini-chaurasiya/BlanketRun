import "dotenv/config";

import { ScanCommand } from "@aws-sdk/lib-dynamodb";

import docClient from "../config/dynamodb.js";

// Dev helper: prints every user in the Users table (without password hashes).
const listUsers = async () => {
    try {
        const items = [];
        let lastKey;

        do {
            const result = await docClient.send(new ScanCommand({
                TableName: process.env.USERS_TABLE,
                ExclusiveStartKey: lastKey
            }));
            items.push(...result.Items);
            lastKey = result.LastEvaluatedKey;
        } while (lastKey);

        const where = process.env.DYNAMODB_ENDPOINT || `AWS (${process.env.AWS_REGION || "ap-south-1"})`;
        console.log(`\n${items.length} users in ${process.env.USERS_TABLE} on ${where}\n`);

        console.table(items.map((u) => ({
            name: u.name,
            email: u.email,
            role: u.role ?? "-",
            city: u.profile?.city ?? "-",
            profileDone: u.isProfileComplete ? "yes" : "no",
            createdAt: u.createdAt
        })));

        if (process.argv.includes("--full")) {
            for (const { passwordHash, resetPasswordToken, ...safe } of items) {
                console.dir(safe, { depth: null });
            }
        }
    } catch (error) {
        console.error("Could not read users:", error.message);
        process.exitCode = 1;
    }
};

listUsers();
