// Runs the real API against temporary DynamoDB Local tables,
// which are created at the start and deleted at the end.

import "dotenv/config";

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";

const endpoint =
    process.env.DYNAMODB_ENDPOINT || "http://localhost:8000";

if (
    !["localhost", "127.0.0.1", "[::1]"].includes(new URL(endpoint).hostname)
) {
    throw new Error("These tests only run against DynamoDB Local.");
}

const run = `Test${Date.now()}`;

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
let people;

const call = async (user, method, path, body) => {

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

const must = async (...args) => {

    const result = await call(...args);

    assert.ok(
        result.code < 300,
        `${args[1]} ${args[2]} → ${result.code} ${result.body.message}`
    );

    return result.body;
};

const createUser = async (role, label) => {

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

const inbox = (user) => must(user, "GET", "/notifications");

const clearInboxes = async () => {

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
const unreadTypes = async () => {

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

const addStock = (quantity) =>
    must(people.centre, "POST", "/inventory", {
        requestId: randomUUID(),
        itemType: "blanket",
        quantity,
        condition: "Good"
    });

const blanketStock = async () =>
    (await must(people.centre, "GET", "/inventory")).stock.find(
        (item) => item.itemType === "blanket"
    );

const centreRecord = async (id) =>
    (await must(people.centre, "GET", "/inventory")).records.find(
        (record) => record.id === id
    );

const createNeed = async (shelter, requiredQuantity) =>
    (
        await must(shelter, "POST", "/requests", {
            requestId: randomUUID(),
            itemType: "blanket",
            priority: "High",
            requiredBy: "2099-12-31",
            requiredQuantity
        })
    ).request;

const editNeed = async (shelter, need, version, requiredQuantity) =>
    (
        await must(shelter, "PATCH", `/requests/${need.requestId}`, {
            version,
            priority: "High",
            requiredBy: "2099-12-31",
            requiredQuantity
        })
    ).request;

const claimAndCollect = async (need, quantity) => {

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

const scheduleDonation = async (mode) =>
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


test("a drop-off notifies only its centre and donor", async () => {

    await clearInboxes();

    const { centres } = await must(people.donor, "GET", "/donations/centres");
    assert.equal(centres.length, 2);

    const donation = await scheduleDonation("Drop-off");

    assert.deepEqual(await unreadTypes(), { centre: ["donation_scheduled"] });

    // The donor gets a receipt that does not raise the unread count.
    const receipt = (await inbox(people.donor)).notifications[0];
    assert.equal(receipt.type, "donation_scheduled");
    assert.equal(receipt.read, true);

    await clearInboxes();

    await must(
        people.centre,
        "POST",
        `/inventory/expected/${donation.donationId}/receive`,
        { itemType: "jacket", quantity: 3, condition: "Good" }
    );

    assert.deepEqual(await unreadTypes(), { donor: ["donation_received"] });
});


test("a home pickup notifies the donor, centre and assigned volunteer", async () => {

    const donation = await scheduleDonation("Home pickup");
    const path = `/home-pickups/${donation.donationId}`;

    const step = async (method, action, pickupVersion, type) => {

        await clearInboxes();
        await must(people.volunteer, method, `${path}/${action}`, {
            pickupVersion
        });
        assert.deepEqual(await unreadTypes(), {
            donor: [type],
            centre: [type]
        });
    };

    await step("POST", "claim", 1, "pickup_claimed");
    await step("PATCH", "cancel", 2, "pickup_cancelled");
    await step("POST", "claim", 3, "pickup_claimed");
    await step("PATCH", "collect", 4, "items_collected");
    await step("PATCH", "deliver", 5, "delivery_completed");

    await clearInboxes();
    await must(
        people.centre,
        "POST",
        `/inventory/expected/${donation.donationId}/receive`,
        { itemType: "jacket", quantity: 4, condition: "Good" }
    );
    assert.deepEqual(await unreadTypes(), {
        donor: ["donation_received"],
        volunteer: ["donation_received"]
    });

    // The donor's address never appears in anybody's notifications.
    for (const user of Object.values(people)) {
        assert.ok(
            !JSON.stringify(await inbox(user)).includes("Secret Lane")
        );
    }
});


test("a donor cancelling tells the volunteer who was on the way", async () => {

    const donation = await scheduleDonation("Home pickup");

    await must(
        people.volunteer,
        "POST",
        `/home-pickups/${donation.donationId}/claim`,
        { pickupVersion: 1 }
    );

    await clearInboxes();
    await must(
        people.donor,
        "PATCH",
        `/donations/${donation.donationId}/cancel`,
        {}
    );

    assert.deepEqual(await unreadTypes(), {
        volunteer: ["pickup_cancelled"],
        centre: ["donation_cancelled"]
    });
});


test("a shelter delivery notifies the right people at every step", async () => {

    const need = await createNeed(people.shelter, 5);

    await clearInboxes();
    const claimed = await must(
        people.volunteer,
        "POST",
        `/pickups/${need.requestId}/claim`,
        { version: need.version, centreId: people.centre.id, quantity: 5 }
    );
    const path = `/pickups/${need.requestId}/${claimed.delivery.deliveryId}`;
    assert.deepEqual(await unreadTypes(), {
        centre: ["pickup_claimed"],
        shelter: ["pickup_claimed"]
    });

    await clearInboxes();
    await must(people.volunteer, "PATCH", `${path}/collect`, {
        version: claimed.version
    });
    assert.deepEqual(await unreadTypes(), {
        centre: ["items_collected"],
        shelter: ["items_collected"]
    });

    await clearInboxes();
    const delivered = await must(people.volunteer, "PATCH", `${path}/deliver`, {
        version: claimed.version + 1
    });
    assert.deepEqual(await unreadTypes(), {
        centre: ["delivery_completed"],
        shelter: ["delivery_completed"]
    });

    await clearInboxes();
    await must(
        people.shelter,
        "POST",
        `/requests/${need.requestId}/deliveries/${claimed.delivery.deliveryId}/confirm`,
        { version: delivered.version, actualQuantity: 5, notes: "" }
    );
    assert.deepEqual(await unreadTypes(), {
        centre: ["delivery_completed"],
        volunteer: ["delivery_completed"]
    });

    assert.equal(
        (await centreRecord(claimed.delivery.deliveryId)).shelterName,
        "Shelter one"
    );
});


test("a smaller need warns the volunteer, who can move the excess", async () => {

    const need = await createNeed(people.shelter, 10);
    const pickup = await claimAndCollect(need, 10);

    await clearInboxes();
    const edited = await editNeed(people.shelter, need, pickup.version, 6);

    assert.deepEqual(await unreadTypes(), {
        volunteer: ["excess_inventory", "requirement_changed"],
        centre: ["requirement_changed"]
    });

    // The other shelter already has a centre-managed reservation.
    const target = await createNeed(people.otherShelter, 30);
    await clearInboxes();
    await must(people.centre, "POST", "/inventory/pickups", {
        requestId: randomUUID(),
        itemType: "blanket",
        quantity: 5,
        volunteer: "Phone volunteer",
        shelterRequestId: target.requestId
    });
    assert.deepEqual(await unreadTypes(), { otherShelter: ["pickup_claimed"] });

    await clearInboxes();
    const moved = await must(
        people.volunteer,
        "POST",
        `${pickup.path}/reassign`,
        {
            version: edited.version,
            destinationRequestId: target.requestId,
            destinationVersion: target.version + 1,
            quantity: 4
        }
    );
    assert.deepEqual(await unreadTypes(), {
        otherShelter: ["items_reassigned"],
        centre: ["items_reassigned"]
    });

    await must(
        people.volunteer,
        "PATCH",
        `/pickups/${target.requestId}/${moved.delivery.deliveryId}/deliver`,
        { version: moved.destinationVersion }
    );
});


test("a fully reassigned pickup is closed, not left with 0 items", async () => {

    const need = await createNeed(people.shelter, 8);
    const pickup = await claimAndCollect(need, 8);

    const { request } = await must(
        people.shelter,
        "PATCH",
        `/requests/${need.requestId}/cancel`,
        { version: pickup.version }
    );
    const target = await createNeed(people.otherShelter, 8);

    await must(people.volunteer, "POST", `${pickup.path}/reassign`, {
        version: request.version,
        destinationRequestId: target.requestId,
        destinationVersion: target.version,
        quantity: 8
    });

    const { rows } = await must(people.volunteer, "GET", "/pickups");
    assert.equal(
        rows.find((row) => row.deliveryId === pickup.deliveryId).status,
        "reassigned"
    );
    assert.equal(
        (await centreRecord(pickup.deliveryId)).status,
        "Reassigned"
    );
});


test("a return restores stock once, after the centre confirms", async () => {

    const need = await createNeed(people.shelter, 7);
    const pickup = await claimAndCollect(need, 7);
    const before = await blanketStock();

    await clearInboxes();
    const { returnRequest } = await must(
        people.volunteer,
        "PATCH",
        `${pickup.path}/return`,
        { version: pickup.version, quantity: 7, returnAll: true }
    );
    assert.deepEqual(await unreadTypes(), { centre: ["return_requested"] });
    assert.deepEqual(await blanketStock(), before);
    assert.equal(
        (await centreRecord(pickup.deliveryId)).status,
        "Return Requested"
    );

    await clearInboxes();
    const confirm = () =>
        call(
            people.centre,
            "POST",
            `/inventory/returns/${returnRequest.returnId}/confirm`,
            {}
        );
    const codes = (await Promise.all([confirm(), confirm()]))
        .map((result) => result.code)
        .sort();

    assert.deepEqual(codes, [200, 409]);
    assert.equal(
        (await blanketStock()).availableQuantity,
        before.availableQuantity + 7
    );
    assert.deepEqual(await unreadTypes(), { volunteer: ["return_confirmed"] });
});


test("20 simultaneous claims: one winner, one notification", async () => {

    const need = await createNeed(people.shelter, 20);
    const before = await blanketStock();

    await clearInboxes();

    const results = await Promise.all(
        Array.from({ length: 20 }, (_, index) =>
            call(
                index % 2 ? people.volunteer : people.otherVolunteer,
                "POST",
                `/pickups/${need.requestId}/claim`,
                {
                    version: need.version,
                    centreId: people.centre.id,
                    quantity: 20
                }
            )
        )
    );

    assert.equal(results.filter(({ code }) => code === 201).length, 1);
    assert.equal(results.filter(({ code }) => code === 409).length, 19);

    const stock = await blanketStock();
    assert.equal(stock.availableQuantity, before.availableQuantity - 20);
    assert.equal(stock.reservedQuantity, before.reservedQuantity + 20);

    assert.deepEqual(await unreadTypes(), {
        centre: ["pickup_claimed"],
        shelter: ["pickup_claimed"]
    });
});


test("notifications are private and can be marked as read", async () => {

    await clearInboxes();
    await scheduleDonation("Drop-off");
    await scheduleDonation("Drop-off");

    const mine = await inbox(people.centre);
    const [first] = mine.notifications;
    assert.equal(mine.unreadCount, 2);

    assert.equal((await call(null, "GET", "/notifications")).code, 401);

    // Another user cannot see or mark it.
    const theirs = await inbox(people.otherCentre);
    assert.ok(!theirs.notifications.some((item) => item.id === first.id));
    assert.equal(
        (await call(
            people.otherCentre,
            "PATCH",
            `/notifications/${first.id}/read`
        )).code,
        404
    );
    assert.equal((await inbox(people.centre)).unreadCount, 2);

    await must(people.centre, "PATCH", `/notifications/${first.id}/read`);
    assert.equal((await inbox(people.centre)).unreadCount, 1);

    await must(people.centre, "PATCH", "/notifications/read-all", {
        upTo: mine.latestId
    });
    assert.equal((await inbox(people.centre)).unreadCount, 0);

    // Something new after "mark all" is unread again.
    await scheduleDonation("Drop-off");
    assert.equal((await inbox(people.centre)).unreadCount, 1);

    for (const upTo of [undefined, "read-marker", "x", 5]) {
        assert.equal(
            (await call(people.centre, "PATCH", "/notifications/read-all", {
                upTo
            })).code,
            400
        );
    }
});


test("roles cannot use each other's endpoints", async () => {

    const allowed = {
        "/donations": "donor",
        "/pickups": "volunteer",
        "/home-pickups": "volunteer",
        "/inventory": "centre",
        "/requests": "shelter"
    };

    for (const [path, owner] of Object.entries(allowed)) {
        for (const name of ["donor", "volunteer", "centre", "shelter"]) {
            assert.equal(
                (await call(people[name], "GET", path)).code,
                name === owner ? 200 : 403,
                `${name} ${path}`
            );
        }
    }
});
