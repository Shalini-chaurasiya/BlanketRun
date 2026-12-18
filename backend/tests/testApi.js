// Importing this file runs the real API against temporary DynamoDB Local
// tables, which are created before the tests and deleted after them.

import "dotenv/config";

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { after, before } from "node:test";

const endpoint =
    process.env.DYNAMODB_ENDPOINT || "http://localhost:8000";

if (
    !["localhost", "127.0.0.1", "[::1]"].includes(new URL(endpoint).hostname)
) {
    throw new Error("These tests only run against DynamoDB Local.");
}

export const run = `Test${Date.now()}`;

const tableNames = {
    USERS_TABLE: `${run}Users`,
    INVENTORY_TABLE: `${run}Inventory`,
    CENTRE_EVENTS_TABLE: `${run}Events`,
    REQUESTS_TABLE: `${run}Requests`,
    DONATIONS_TABLE: `${run}Donations`,
    NOTIFICATIONS_TABLE: `${run}Notifications`
};

// Set before the app is imported: controllers read these once.
Object.assign(process.env, tableNames, {
    DYNAMODB_ENDPOINT: endpoint,
    JWT_SECRET: "test-only-secret-that-is-long-enough",
    FRONTEND_URL: "http://localhost:5173"
});

let server;
let baseUrl;
export let people;

export const call = async (user, method, path, body) => {

    const response = await fetch(baseUrl + path, {
        method,
        headers: {
            "Content-Type": "application/json",
            ...(user ? { Authorization: `Bearer ${user.token}` } : {})
        },
        body: body && JSON.stringify(body)
    });

    return { code: response.status, body: await response.json() };
};

export const must = async (...args) => {

    const result = await call(...args);

    assert.ok(
        result.code < 300,
        `${args[1]} ${args[2]} → ${result.code} ${result.body.message}`
    );

    return result.body;
};

export const createUser = async (role, label) => {

    const email = `${role}-${label}@test.invalid`.toLowerCase();
    const password = "Password123!";

    await must(null, "POST", "/auth/register", {
        name: `${role} ${label}`,
        email,
        password
    });

    const { token, user } = await must(null, "POST", "/auth/login", {
        email,
        password
    });

    const account = { token, id: user.userId };

    await must(account, "PATCH", "/users/role", { role });

    await must(account, "PATCH", "/users/profile", {
        phone: "9876543210",
        address: "12 Test Street",
        city: "Delhi",
        pincode: "110001",
        vehicleType: "car",
        availability: "everyday",
        centreName: `Centre ${label}`,
        openingTime: "00:00",
        closingTime: "23:59",
        shelterName: `Shelter ${label}`,
        capacity: 50,
        mapsLink: "https://maps.google.com/?q=1"
    });

    return account;
};

export const inbox = (user) => must(user, "GET", "/notifications");

export const clearInboxes = async () => {

    for (const user of Object.values(people)) {

        const { latestId } = await inbox(user);

        if (latestId) {
            await must(user, "PATCH", "/notifications/read-all", {
                upTo: latestId
            });
        }
    }
};

// Who got which unread notification types, e.g. { shelter: ["pickup_claimed"] }
export const unreadTypes = async () => {

    const result = {};

    for (const [name, user] of Object.entries(people)) {

        const types = (await inbox(user)).notifications
            .filter((item) => !item.read)
            .map((item) => item.type)
            .sort();

        if (types.length) result[name] = types;
    }

    return result;
};

export const addStock = (quantity) =>
    must(people.centre, "POST", "/inventory", {
        requestId: randomUUID(),
        itemType: "blanket",
        quantity,
        condition: "Good"
    });

export const blanketStock = async () =>
    (await must(people.centre, "GET", "/inventory")).stock.find(
        (item) => item.itemType === "blanket"
    );

export const centreRecord = async (id) =>
    (await must(people.centre, "GET", "/inventory")).records.find(
        (record) => record.id === id
    );

export const createNeed = async (shelter, requiredQuantity) =>
    (
        await must(shelter, "POST", "/requests", {
            requestId: randomUUID(),
            itemType: "blanket",
            priority: "High",
            requiredBy: "2099-12-31",
            requiredQuantity
        })
    ).request;

export const editNeed = async (shelter, need, version, requiredQuantity) =>
    (
        await must(shelter, "PATCH", `/requests/${need.requestId}`, {
            version,
            priority: "High",
            requiredBy: "2099-12-31",
            requiredQuantity
        })
    ).request;

export const claimAndCollect = async (need, quantity) => {

    const claimed = await must(
        people.volunteer,
        "POST",
        `/pickups/${need.requestId}/claim`,
        { version: need.version, centreId: people.centre.id, quantity }
    );

    const { deliveryId } = claimed.delivery;

    const collected = await must(
        people.volunteer,
        "PATCH",
        `/pickups/${need.requestId}/${deliveryId}/collect`,
        { version: claimed.version }
    );

    return {
        deliveryId,
        version: collected.version,
        path: `/pickups/${need.requestId}/${deliveryId}`
    };
};

export const scheduleDonation = async (mode) =>
    (
        await must(people.donor, "POST", "/donations", {
            donationId: randomUUID(),
            centreId: people.centre.id,
            itemType: "jacket",
            quantity: 4,
            condition: "Good",
            mode,
            date: "2099-12-01",
            time: "10:00",
            address: "Flat 7, Secret Lane"
        })
    ).donation;


before(async () => {

    for (const script of [
        "createTables",
        "createInventoryTables",
        "createRequestsTable",
        "createDonationsTable",
        "createNotificationsTable"
    ]) {

        const result = spawnSync(
            process.execPath,
            [`scripts/${script}.js`],
            { env: process.env, encoding: "utf8" }
        );

        assert.equal(result.status, 0, `${script}: ${result.stderr}`);
    }

    const { default: app } = await import("../app.js");

    await new Promise((resolve) => {
        server = app.listen(0, resolve);
    });

    baseUrl = `http://localhost:${server.address().port}/api`;

    people = {
        donor: await createUser("donor", "one"),
        otherDonor: await createUser("donor", "two"),
        volunteer: await createUser("volunteer", "one"),
        otherVolunteer: await createUser("volunteer", "two"),
        centre: await createUser("collectionCentre", "one"),
        otherCentre: await createUser("collectionCentre", "two"),
        shelter: await createUser("shelter", "one"),
        otherShelter: await createUser("shelter", "two")
    };

    await addStock(500);
});


after(async () => {

    server?.close();

    const { client } = await import("../config/dynamodb.js");
    const { DeleteTableCommand } = await import("@aws-sdk/client-dynamodb");

    await Promise.allSettled(
        Object.values(tableNames).map((TableName) =>
            client.send(new DeleteTableCommand({ TableName }))
        )
    );
});
