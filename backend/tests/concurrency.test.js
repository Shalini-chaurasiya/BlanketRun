import "dotenv/config";

import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import {
    DeleteCommand,
    GetCommand,
    PutCommand,
    QueryCommand
} from "@aws-sdk/lib-dynamodb";

import docClient from "../config/dynamodb.js";
import { change as changeVolunteerPickup } from "../controllers/pickupController.js";
import { save as changeRequirement } from "../controllers/requirementController.js";
import { NOTIFICATIONS_TABLE } from "../utils/notify.js";

const endpoint = process.env.DYNAMODB_ENDPOINT;
const loopbackHosts = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

if (process.env.ALLOW_DYNAMODB_LOCAL_TESTS !== "1") {
    throw new Error(
        "Set ALLOW_DYNAMODB_LOCAL_TESTS=1 to explicitly allow isolated DynamoDB Local writes."
    );
}

if (!endpoint || !loopbackHosts.has(new URL(endpoint).hostname)) {
    throw new Error(
        "Concurrency tests require DYNAMODB_ENDPOINT to point to a loopback host."
    );
}

const tables = {
    users: process.env.USERS_TABLE,
    inventory: process.env.INVENTORY_TABLE || "BlanketRunInventory",
    requests: process.env.REQUESTS_TABLE || "BlanketRunRequests",
    events: process.env.CENTRE_EVENTS_TABLE || "BlanketRunCentreEvents"
};

if (Object.values(tables).some((tableName) => !tableName)) {
    throw new Error("Required DynamoDB table names are missing.");
}

const call = async (handler, request) => {
    const response = {
        statusCode: 200,
        body: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(body) {
            this.body = body;
            return this;
        }
    };

    await handler(request, response);
    return response;
};

const volunteer = (suffix = randomUUID()) => ({
    userId: `audit-volunteer-${suffix}`,
    name: `Audit Volunteer ${suffix}`
});

const deleteNotifications = async (userId) => {
    const { Items = [] } = await docClient.send(
        new QueryCommand({
            TableName: NOTIFICATIONS_TABLE,
            KeyConditionExpression: "userId = :userId",
            ExpressionAttributeValues: { ":userId": userId }
        })
    );

    await Promise.all(
        Items.map(({ id }) =>
            docClient.send(
                new DeleteCommand({
                    TableName: NOTIFICATIONS_TABLE,
                    Key: { userId, id }
                })
            )
        )
    );
};

const createFixture = async ({
    stock = 10,
    requestSpecs = []
} = {}) => {
    const suffix = randomUUID();
    const centreId = `audit-centre-${suffix}`;
    const centreEmail = `${suffix}@concurrency-test.invalid`;
    const shelterId = `audit-shelter-${suffix}`;
    const itemType = "blanket";
    const now = new Date().toISOString();
    const requestRecords = requestSpecs.map((spec) => ({
        requestId: `audit-request-${randomUUID()}`,
        shelterId,
        shelterName: "Isolated Concurrency Test Shelter",
        itemType,
        priority: "High",
        requiredBy: "2099-12-31",
        requiredQuantity: spec.requiredQuantity ?? 5,
        description: "",
        reservedQuantity: spec.reservedQuantity ?? 0,
        receivedQuantity: spec.receivedQuantity ?? 0,
        deliveries: spec.deliveries ?? [],
        version: spec.version ?? 1,
        cancelled: false,
        openState: "OPEN",
        createdAt: now,
        updatedAt: now
    }));

    const centreUser = {
        email: centreEmail,
        userId: centreId,
        name: "Isolated Concurrency Test Centre",
        role: "collectionCentre",
        isProfileComplete: true,
        profile: {
            centreName: "Isolated Concurrency Test Centre",
            address: "Local Test Address",
            city: "Local Test City"
        },
        createdAt: now,
        updatedAt: now
    };

    const cleanup = async () => {
        const requestItems = await Promise.all(
            requestRecords.map(({ requestId }) =>
                docClient.send(
                    new GetCommand({
                        TableName: tables.requests,
                        Key: { requestId }
                    })
                )
            )
        );

        const eventKeys = requestItems.flatMap(({ Item }) =>
            (Item?.deliveries || []).map((delivery) =>
                ({
                    centreId,
                    id: delivery.deliveryId
                })
            )
        );

        const notifiedUsers = new Set([
            centreId,
            shelterId,
            ...requestItems.flatMap(({ Item }) =>
                (Item?.deliveries || [])
                    .map((delivery) => delivery.volunteerId)
                    .filter(Boolean)
            )
        ]);

        const cleanupResults = await Promise.allSettled([
            ...[...notifiedUsers].map(deleteNotifications),
            ...eventKeys.map((Key) =>
                docClient.send(
                    new DeleteCommand({
                        TableName: tables.events,
                        Key
                    })
                )
            ),
            ...requestRecords.map(({ requestId }) =>
                docClient.send(
                    new DeleteCommand({
                        TableName: tables.requests,
                        Key: { requestId }
                    })
                )
            ),
            docClient.send(
                new DeleteCommand({
                    TableName: tables.inventory,
                    Key: { centreId, itemType }
                })
            ),
            docClient.send(
                new DeleteCommand({
                    TableName: tables.users,
                    Key: { email: centreEmail }
                })
            )
        ]);
        const failedCleanup = cleanupResults.find(
            (result) => result.status === "rejected"
        );

        if (failedCleanup) {
            throw failedCleanup.reason;
        }

        const remainingItems = await Promise.all([
            docClient.send(
                new GetCommand({
                    TableName: tables.users,
                    Key: { email: centreEmail }
                })
            ),
            docClient.send(
                new GetCommand({
                    TableName: tables.inventory,
                    Key: { centreId, itemType }
                })
            ),
            ...requestRecords.map(({ requestId }) =>
                docClient.send(
                    new GetCommand({
                        TableName: tables.requests,
                        Key: { requestId }
                    })
                )
            ),
            ...eventKeys.map((Key) =>
                docClient.send(
                    new GetCommand({
                        TableName: tables.events,
                        Key
                    })
                )
            )
        ]);

        assert.ok(
            remainingItems.every(({ Item }) => !Item),
            "isolated DynamoDB fixtures should be removed after each scenario"
        );
    };

    try {
        await Promise.all([
            docClient.send(
                new PutCommand({
                    TableName: tables.users,
                    Item: centreUser
                })
            ),
            docClient.send(
                new PutCommand({
                    TableName: tables.inventory,
                    Item: {
                        centreId,
                        itemType,
                        availableQuantity: stock,
                        reservedQuantity: 0,
                        createdAt: now,
                        updatedAt: now
                    }
                })
            ),
            ...requestRecords.map((Item) =>
                docClient.send(
                    new PutCommand({
                        TableName: tables.requests,
                        Item
                    })
                )
            )
        ]);
    } catch (error) {
        await cleanup();
        throw error;
    }

    return {
        centreId,
        shelterId,
        itemType,
        requestRecords,
        cleanup
    };
};

const claim = (request, centreId, user, quantity) =>
    call(changeVolunteerPickup("claim"), {
        params: { requestId: request.requestId },
        body: {
            version: request.version,
            centreId,
            quantity
        },
        user
    });

const readItem = (TableName, Key) =>
    docClient.send(new GetCommand({ TableName, Key }));

const assertRaceStatuses = (settled, successStatus) => {
    assert.ok(
        settled.every((result) => result.status === "fulfilled"),
        "handlers should resolve with HTTP responses"
    );
    assert.deepEqual(
        settled
            .map((result) => result.value.statusCode)
            .sort((left, right) => left - right),
        [successStatus, 409].sort((left, right) => left - right)
    );
};

test("DynamoDB concurrency safeguards", async (t) => {
    await t.test("two volunteers claim the same pickup", async () => {
        const fixture = await createFixture({
            stock: 8,
            requestSpecs: [{ requiredQuantity: 5 }]
        });
        const request = fixture.requestRecords[0];

        try {
            const settled = await Promise.allSettled([
                claim(request, fixture.centreId, volunteer("a"), 4),
                claim(request, fixture.centreId, volunteer("b"), 4)
            ]);
            assertRaceStatuses(settled, 201);

            const storedRequest = (await readItem(
                tables.requests,
                { requestId: request.requestId }
            )).Item;
            const stock = (await readItem(
                tables.inventory,
                {
                    centreId: fixture.centreId,
                    itemType: fixture.itemType
                }
            )).Item;

            assert.equal(storedRequest.deliveries.length, 1);
            assert.equal(storedRequest.reservedQuantity, 4);
            assert.equal(stock.availableQuantity, 4);
            assert.equal(stock.reservedQuantity, 4);
        } finally {
            await fixture.cleanup();
        }
    });

    await t.test("two volunteers cannot reserve more stock than a centre has", async () => {
        const fixture = await createFixture({
            stock: 5,
            requestSpecs: [
                { requiredQuantity: 5 },
                { requiredQuantity: 5 }
            ]
        });

        try {
            const settled = await Promise.allSettled(
                fixture.requestRecords.map((request, index) =>
                    claim(
                        request,
                        fixture.centreId,
                        volunteer(`stock-${index}`),
                        3
                    )
                )
            );
            assertRaceStatuses(settled, 201);

            const stock = (await readItem(
                tables.inventory,
                {
                    centreId: fixture.centreId,
                    itemType: fixture.itemType
                }
            )).Item;
            const storedRequests = await Promise.all(
                fixture.requestRecords.map(({ requestId }) =>
                    readItem(tables.requests, { requestId })
                )
            );

            assert.equal(stock.availableQuantity, 2);
            assert.equal(stock.reservedQuantity, 3);
            assert.ok(stock.availableQuantity >= 0);
            assert.equal(
                storedRequests.reduce(
                    (total, result) => total + result.Item.reservedQuantity,
                    0
                ),
                3
            );
        } finally {
            await fixture.cleanup();
        }
    });

    await t.test("repeated Claim clicks create one reservation", async () => {
        const fixture = await createFixture({
            stock: 7,
            requestSpecs: [{ requiredQuantity: 5 }]
        });
        const request = fixture.requestRecords[0];
        const sameVolunteer = volunteer("repeat");

        try {
            const settled = await Promise.allSettled([
                claim(request, fixture.centreId, sameVolunteer, 4),
                claim(request, fixture.centreId, sameVolunteer, 4),
                claim(request, fixture.centreId, sameVolunteer, 4)
            ]);

            assert.ok(
                settled.every((result) => result.status === "fulfilled"),
                "claim requests should resolve with HTTP responses"
            );
            assert.deepEqual(
                settled.map((result) => result.value.statusCode).sort(),
                [201, 409, 409]
            );

            const storedRequest = (await readItem(
                tables.requests,
                { requestId: request.requestId }
            )).Item;
            const stock = (await readItem(
                tables.inventory,
                {
                    centreId: fixture.centreId,
                    itemType: fixture.itemType
                }
            )).Item;

            assert.equal(storedRequest.deliveries.length, 1);
            assert.equal(storedRequest.reservedQuantity, 4);
            assert.equal(stock.availableQuantity, 3);
            assert.equal(stock.reservedQuantity, 4);
        } finally {
            await fixture.cleanup();
        }
    });

    await t.test("shelter edit and pickup claim serialize on requirement version", async () => {
        const fixture = await createFixture({
            stock: 6,
            requestSpecs: [{ requiredQuantity: 5 }]
        });
        const request = fixture.requestRecords[0];

        try {
            const settled = await Promise.allSettled([
                claim(request, fixture.centreId, volunteer("edit-race"), 3),
                call(changeRequirement("edit"), {
                    params: { id: request.requestId },
                    body: {
                        version: request.version,
                        priority: "Medium",
                        requiredBy: "2099-12-31",
                        requiredQuantity: 2,
                        description: "Concurrent edit test"
                    },
                    user: { userId: fixture.shelterId }
                })
            ]);

            assert.ok(
                settled.every((result) => result.status === "fulfilled"),
                "handlers should resolve with HTTP responses"
            );
            const statuses = settled
                .map((result) => result.value.statusCode)
                .sort((left, right) => left - right);
            assert.equal(statuses.filter((status) => status === 409).length, 1);
            assert.equal(
                statuses.filter((status) => [200, 201].includes(status)).length,
                1
            );

            const storedRequest = (await readItem(
                tables.requests,
                { requestId: request.requestId }
            )).Item;
            const stock = (await readItem(
                tables.inventory,
                {
                    centreId: fixture.centreId,
                    itemType: fixture.itemType
                }
            )).Item;
            const activeReserved = storedRequest.deliveries
                .filter((delivery) => delivery.status === "Claimed")
                .reduce((total, delivery) => total + delivery.quantity, 0);

            assert.equal(storedRequest.reservedQuantity, activeReserved);
            assert.ok(stock.availableQuantity >= 0);
            assert.ok(stock.reservedQuantity >= 0);
            assert.equal(stock.reservedQuantity, activeReserved);
        } finally {
            await fixture.cleanup();
        }
    });

    await t.test("volunteer cancellation restores reserved stock once", async () => {
        const fixture = await createFixture({
            stock: 6,
            requestSpecs: [{ requiredQuantity: 5 }]
        });
        const request = fixture.requestRecords[0];

        try {
            const user = volunteer("cancel");
            const claimed = await claim(
                request,
                fixture.centreId,
                user,
                3
            );
            assert.equal(claimed.statusCode, 201);

            const cancellation = {
                params: {
                    requestId: request.requestId,
                    deliveryId: claimed.body.delivery.deliveryId
                },
                body: { version: claimed.body.version },
                user
            };
            const settled = await Promise.allSettled([
                call(changeVolunteerPickup("cancel"), cancellation),
                call(changeVolunteerPickup("cancel"), cancellation)
            ]);

            assertRaceStatuses(settled, 200);

            const storedRequest = (await readItem(
                tables.requests,
                { requestId: request.requestId }
            )).Item;
            const stock = (await readItem(
                tables.inventory,
                {
                    centreId: fixture.centreId,
                    itemType: fixture.itemType
                }
            )).Item;
            const event = (await readItem(
                tables.events,
                {
                    centreId: fixture.centreId,
                    id: claimed.body.delivery.deliveryId
                }
            )).Item;

            assert.equal(storedRequest.reservedQuantity, 0);
            assert.equal(storedRequest.deliveries[0].status, "Cancelled");
            assert.equal(stock.availableQuantity, 6);
            assert.equal(stock.reservedQuantity, 0);
            assert.equal(event.status, "Released");
        } finally {
            await fixture.cleanup();
        }
    });

    await t.test("concurrent shelter confirmation updates one delivery once", async () => {
        const deliveryId = `audit-delivery-${randomUUID()}`;
        const fixture = await createFixture({
            stock: 0,
            requestSpecs: [
                {
                    requiredQuantity: 4,
                    reservedQuantity: 3,
                    deliveries: [{
                        deliveryId,
                        centreName: "Isolated Concurrency Test Centre",
                        volunteerName: "Audit Volunteer",
                        itemType: "blanket",
                        quantity: 3,
                        status: "Delivered",
                        createdAt: new Date().toISOString(),
                        deliveredAt: new Date().toISOString()
                    }]
                }
            ]
        });
        const request = fixture.requestRecords[0];

        try {
            const settled = await Promise.allSettled([
                call(changeRequirement("confirm"), {
                    params: {
                        id: request.requestId,
                        deliveryId
                    },
                    body: {
                        version: request.version,
                        actualQuantity: 3,
                        notes: ""
                    },
                    user: { userId: fixture.shelterId }
                }),
                call(changeRequirement("confirm"), {
                    params: {
                        id: request.requestId,
                        deliveryId
                    },
                    body: {
                        version: request.version,
                        actualQuantity: 2,
                        notes: "One item was missing"
                    },
                    user: { userId: fixture.shelterId }
                })
            ]);

            assertRaceStatuses(settled, 200);

            const storedRequest = (await readItem(
                tables.requests,
                { requestId: request.requestId }
            )).Item;

            assert.equal(storedRequest.version, 2);
            assert.equal(storedRequest.reservedQuantity, 0);
            assert.ok([2, 3].includes(storedRequest.receivedQuantity));
            assert.equal(storedRequest.deliveries.length, 1);
            assert.equal(storedRequest.deliveries[0].status, "Confirmed");
        } finally {
            await fixture.cleanup();
        }
    });
});
