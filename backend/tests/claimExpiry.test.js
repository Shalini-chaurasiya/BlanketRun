import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { before, test } from "node:test";

import { TransactWriteCommand } from "@aws-sdk/lib-dynamodb";

import {
    blanketStock,
    call,
    centreRecord,
    clearInboxes,
    createNeed,
    editNeed,
    inbox,
    must,
    people,
    run,
    unreadTypes
} from "./testApi.js";

const MINUTE = 60 * 1000;

let releaseExpiredClaims;
let handler;
let docClient;
let client;

before(async () => {

    // Imported here so they read the temporary table names.
    ({ releaseExpiredClaims } = await import("../jobs/releaseExpiredClaims.js"));
    ({ handler } = await import("../releaseClaimsLambda.js"));
    ({ default: docClient, client } = await import("../config/dynamodb.js"));
});


// Runs the job as if this many minutes had passed.
const jobAfter = (minutes) =>
    releaseExpiredClaims(
        new Date(Date.now() + minutes * MINUTE).toISOString()
    );

const claim = async (need, quantity, user = people.volunteer) => {

    const result = await must(
        user,
        "POST",
        `/pickups/${need.requestId}/claim`,
        { version: need.version, centreId: people.centre.id, quantity }
    );

    return {
        ...result.delivery,
        version: result.version,
        path: `/pickups/${need.requestId}/${result.delivery.deliveryId}`
    };
};

const act = (pickup, action, user = people.volunteer) =>
    call(user, "PATCH", `${pickup.path}/${action}`, {
        version: pickup.version
    });

const row = async (pickup) =>
    (await must(people.volunteer, "GET", "/pickups")).rows.find(
        (item) => item.deliveryId === pickup.deliveryId
    );

const savedNeed = async ({ requestId }, user = people.shelter) =>
    (await must(user, "GET", "/requests")).requests.find(
        (item) => item.requestId === requestId
    );

const amounts = async () => {

    const { availableQuantity, reservedQuantity } = await blanketStock();

    return { availableQuantity, reservedQuantity };
};

const saveRequest = async (requestId, changes) => {

    const { UpdateCommand } = await import("@aws-sdk/lib-dynamodb");

    await docClient.send(
        new UpdateCommand({
            TableName: process.env.REQUESTS_TABLE,
            Key: { requestId },
            UpdateExpression:
                "SET " +
                Object.keys(changes).map((key) => `#${key} = :${key}`).join(", "),
            ExpressionAttributeNames: Object.fromEntries(
                Object.keys(changes).map((key) => [`#${key}`, key])
            ),
            ExpressionAttributeValues: Object.fromEntries(
                Object.entries(changes).map(([key, value]) => [`:${key}`, value])
            )
        })
    );
};


// Holds every stock transaction until `count` of them are waiting, then sends
// them together. Everyone has then read the same claim before anyone writes.
const collide = async (count, lastFirst, actions) => {

    const waiting = [];

    docClient.send = async function send(command) {

        if (command instanceof TransactWriteCommand) {

            await new Promise((resolve) => {

                waiting.push(resolve);

                if (waiting.length === count) {
                    if (lastFirst) waiting.reverse();
                    waiting.forEach((go) => go());
                }
            });
        }

        return Object.getPrototypeOf(this).send.call(this, command);
    };

    try {

        return await Promise.all(actions.map((action) => action()));

    } finally {

        delete docClient.send;
    }
};

// Reserved by the centre for a volunteer without an account. It never expires,
// and it keeps reserved stock above zero, so the stock check alone
// cannot hide a claim that is released twice.
const reserveByPhone = async () => {

    const need = await createNeed(people.otherShelter, 50);

    await must(people.centre, "POST", "/inventory/pickups", {
        requestId: randomUUID(),
        itemType: "blanket",
        quantity: 50,
        volunteer: "Phone volunteer",
        shelterRequestId: need.requestId
    });
};


test("a claim expires exactly 30 minutes after it is made", async () => {

    const need = await createNeed(people.shelter, 5);
    const pickup = await claim(need, 5);

    assert.equal(
        Date.parse(pickup.claimExpiresAt) - Date.parse(pickup.createdAt),
        30 * MINUTE
    );
    assert.equal((await row(pickup)).claimExpiresAt, pickup.claimExpiresAt);

    // One millisecond early: nothing happens.
    const early = new Date(Date.parse(pickup.claimExpiresAt) - 1).toISOString();
    assert.equal((await releaseExpiredClaims(early)).found, 0);
    assert.equal((await row(pickup)).status, "claimed");

    // Exactly on time: released.
    assert.equal(
        (await releaseExpiredClaims(pickup.claimExpiresAt)).released,
        1
    );
});


test("an expired claim returns the stock and reopens the request", async () => {

    const before = await amounts();
    const need = await createNeed(people.shelter, 20);
    const pickup = await claim(need, 20);

    assert.deepEqual(await amounts(), {
        availableQuantity: before.availableQuantity - 20,
        reservedQuantity: before.reservedQuantity + 20
    });
    assert.notEqual((await savedNeed(need)).openState, "OPEN");

    await clearInboxes();
    assert.deepEqual(await jobAfter(31), {
        found: 1,
        released: 1,
        skipped: 0,
        failed: 0
    });

    assert.deepEqual(await amounts(), before);
    assert.equal((await centreRecord(pickup.deliveryId)).status, "Released");

    const expired = await row(pickup);
    assert.equal(expired.status, "expired");
    assert.equal(expired.claimExpiresAt, undefined);

    const reopened = await savedNeed(need);
    assert.equal(reopened.openState, "OPEN");
    assert.equal(reopened.reservedQuantity, 0);
    assert.equal(reopened.claimState, undefined);

    assert.deepEqual(await unreadTypes(), {
        volunteer: ["claim_expired"],
        shelter: ["claim_expired"],
        centre: ["claim_expired"]
    });
    assert.match(
        (await inbox(people.shelter)).notifications[0].message,
        /open to other volunteers again/
    );

    // A second run finds nothing, and another volunteer can take it.
    assert.equal((await jobAfter(31)).found, 0);

    const next = await claim(reopened, 20, people.otherVolunteer);
    assert.equal(
        (await act(next, "cancel", people.otherVolunteer)).code,
        200
    );
    assert.deepEqual(await amounts(), before);
});


test("collecting or cancelling after the release explains why", async () => {

    const before = await amounts();
    const pickup = await claim(await createNeed(people.shelter, 5), 5);

    await jobAfter(31);

    for (const action of ["collect", "cancel"]) {

        const { code, body } = await act(pickup, action);

        assert.equal(code, 409);
        assert.match(body.message, /claim expired.*30 minutes/);
    }

    assert.deepEqual(await amounts(), before);
});


test("a late volunteer can still collect until the job runs", async () => {

    const pickup = await claim(await createNeed(people.shelter, 5), 5);
    const past = new Date(Date.now() - MINUTE).toISOString();

    // Make the claim overdue without running the job.
    const saved = await savedNeed({ requestId: pickup.path.split("/")[2] });
    await saveRequest(saved.requestId, {
        claimExpiresAt: past,
        deliveries: saved.deliveries.map((delivery) => ({
            ...delivery,
            claimExpiresAt: past
        }))
    });

    assert.equal((await act(pickup, "collect")).code, 200);
    assert.equal((await releaseExpiredClaims()).found, 0);
});


test("collected items are never released", async () => {

    const pickup = await claim(await createNeed(people.shelter, 5), 5);
    assert.equal((await act(pickup, "collect")).code, 200);

    const before = await amounts();

    assert.equal((await jobAfter(60 * 24 * 365)).found, 0);
    assert.equal((await row(pickup)).status, "collected");
    assert.deepEqual(await amounts(), before);
});


test("collect against the job: exactly one wins, 30 times", async (t) => {

    await reserveByPhone();

    const wins = { volunteer: 0, job: 0 };

    for (let round = 0; round < 30; round += 1) {

        const before = await amounts();
        const pickup = await claim(await createNeed(people.shelter, 3), 3);

        const [collected, job] = await collide(2, round % 2 === 1, [
            () => act(pickup, "collect"),
            () => jobAfter(31)
        ]);

        const volunteerWon = collected.code === 200;
        wins[volunteerWon ? "volunteer" : "job"] += 1;

        assert.deepEqual(job, {
            found: 1,
            released: volunteerWon ? 0 : 1,
            skipped: volunteerWon ? 1 : 0,
            failed: 0
        });

        if (!volunteerWon) {
            assert.equal(collected.code, 409);
            assert.match(collected.body.message, /claim expired/);
        }

        assert.equal(
            (await row(pickup)).status,
            volunteerWon ? "collected" : "expired"
        );

        // Collected items have left the centre; released ones are back.
        assert.deepEqual(await amounts(), {
            availableQuantity:
                before.availableQuantity - (volunteerWon ? 3 : 0),
            reservedQuantity: before.reservedQuantity
        });
    }

    t.diagnostic(`volunteer won ${wins.volunteer}, job won ${wins.job}`);
    assert.ok(wins.volunteer && wins.job, "both sides should win sometimes");
});


test("cancel against the job returns the stock once", async () => {

    for (let round = 0; round < 10; round += 1) {

        const before = await amounts();
        const pickup = await claim(await createNeed(people.shelter, 3), 3);

        const [cancelled, job] = await collide(2, round % 2 === 1, [
            () => act(pickup, "cancel"),
            () => jobAfter(31)
        ]);

        assert.equal((cancelled.code === 200) + job.released, 1);
        assert.deepEqual(await amounts(), before);
    }
});


test("five job runs at once release a claim once", async () => {

    const before = await amounts();
    await claim(await createNeed(people.shelter, 4), 4);
    await clearInboxes();

    const runs = await collide(
        5,
        false,
        Array.from({ length: 5 }, () => () => jobAfter(31))
    );

    assert.equal(
        runs.reduce((total, { released }) => total + released, 0),
        1
    );
    assert.deepEqual(await amounts(), before);
    assert.deepEqual(await unreadTypes(), {
        volunteer: ["claim_expired"],
        shelter: ["claim_expired"],
        centre: ["claim_expired"]
    });
});


test("a shelter edit keeps the deadline; a cancelled request stays closed", async () => {

    const before = await amounts();
    const need = await createNeed(people.shelter, 10);
    const pickup = await claim(need, 10);

    const edited = await editNeed(people.shelter, need, pickup.version, 8);
    assert.equal(edited.claimExpiresAt, pickup.claimExpiresAt);

    await must(people.shelter, "PATCH", `/requests/${need.requestId}/cancel`, {
        version: edited.version
    });

    assert.equal((await jobAfter(31)).released, 1);
    assert.deepEqual(await amounts(), before);
    assert.equal((await savedNeed(need)).openState, "CLOSED");
    assert.doesNotMatch(
        (await inbox(people.shelter)).notifications[0].message,
        /open to other volunteers/
    );
});


test("one broken record does not stop the others", async () => {

    const broken = await createNeed(people.shelter, 2);
    await claim(broken, 2);
    const good = await claim(await createNeed(people.otherShelter, 2), 2);

    await saveRequest(broken.requestId, { reservedQuantity: 0 });

    await assert.rejects(jobAfter(31), /1 of 2 expired claims/);
    assert.equal((await row(good)).status, "expired");

    await saveRequest(broken.requestId, { reservedQuantity: 2 });
    assert.equal((await jobAfter(31)).released, 1);
});


test("the Lambda ignores its event and uses the real time", async () => {

    const pickup = await claim(await createNeed(people.shelter, 2), 2);

    assert.deepEqual(await handler({ time: "2099-01-01T00:00:00Z" }), {
        found: 0,
        released: 0,
        skipped: 0,
        failed: 0
    });
    assert.equal((await act(pickup, "cancel")).code, 200);
});


test("create:requests upgrades an older table and its open claims", async () => {

    const { CreateTableCommand, DeleteTableCommand } = await import(
        "@aws-sdk/client-dynamodb"
    );
    const { PutCommand, QueryCommand } = await import("@aws-sdk/lib-dynamodb");

    const TableName = `${run}OldRequests`;
    const createdAt = "2026-12-18T10:00:00.000Z";
    const key = (AttributeName, KeyType) => ({ AttributeName, KeyType });

    await client.send(
        new CreateTableCommand({
            TableName,
            AttributeDefinitions: [
                "requestId",
                "shelterId",
                "openState",
                "requiredBy"
            ].map((AttributeName) => ({ AttributeName, AttributeType: "S" })),
            KeySchema: [key("requestId", "HASH")],
            GlobalSecondaryIndexes: [
                {
                    IndexName: "ShelterIndex",
                    KeySchema: [key("shelterId", "HASH")],
                    Projection: { ProjectionType: "ALL" }
                },
                {
                    IndexName: "OpenRequirementsIndex",
                    KeySchema: [
                        key("openState", "HASH"),
                        key("requiredBy", "RANGE")
                    ],
                    Projection: { ProjectionType: "ALL" }
                }
            ],
            BillingMode: "PAY_PER_REQUEST"
        })
    );

    try {

        for (const [requestId, status] of [
            ["old-claimed", "Claimed"],
            ["old-in-transit", "In Transit"]
        ]) {
            await docClient.send(
                new PutCommand({
                    TableName,
                    Item: {
                        requestId,
                        shelterId: "shelter",
                        requiredBy: "2099-12-31",
                        requiredQuantity: 5,
                        reservedQuantity: 5,
                        receivedQuantity: 0,
                        version: 2,
                        deliveries: [{ deliveryId: "d", status, quantity: 5, createdAt }]
                    }
                })
            );
        }

        // Running it twice must be harmless.
        for (let attempt = 0; attempt < 2; attempt += 1) {

            const result = spawnSync(
                process.execPath,
                ["scripts/createRequestsTable.js"],
                {
                    env: { ...process.env, REQUESTS_TABLE: TableName },
                    encoding: "utf8"
                }
            );
            assert.equal(result.status, 0, result.stderr);
        }

        const { Items } = await docClient.send(
            new QueryCommand({
                TableName,
                IndexName: "ExpiringClaimsIndex",
                KeyConditionExpression: "claimState = :claimed",
                ExpressionAttributeValues: { ":claimed": "CLAIMED" }
            })
        );

        assert.deepEqual(Items, [
            {
                requestId: "old-claimed",
                claimState: "CLAIMED",
                claimExpiresAt: "2026-12-18T10:30:00.000Z"
            }
        ]);

    } finally {

        await client.send(new DeleteTableCommand({ TableName }));
    }
});
