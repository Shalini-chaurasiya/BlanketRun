import { test } from "node:test";
import assert from "node:assert/strict";
import db from "../config/dynamodb.js";
import { deliveryPhone } from "../controllers/requirementController.js";

test("only the receiving shelter sees the active volunteer phone", async t => {
    const delivery = { deliveryId: "d", status: "Claimed", quantity: 5, volunteerId: "v",
        claimExpiresAt: new Date(Date.now() + 60000).toISOString() };
    const request = { shelterId: "s", deliveries: [delivery] };
    let scans = 0;
    t.mock.method(db, "send", async ({ input }) => {
        if (input.Key) return { Item: request };
        scans++;
        assert.deepEqual(input.ExpressionAttributeValues, { ":id": "v", ":role": "volunteer" });
        return { Items: [{ profile: { phone: "9123456789", address: "private" } }] };
    });
    const res = { set() {}, status(code) { this.code = code; return this; }, json(body) { this.body = body; } };
    const load = userId => deliveryPhone({ user: { userId }, params: { id: "r", deliveryId: "d" } }, res);
    await load("other");
    assert.equal(res.code, 404);
    for (const status of ["Claimed", "In Transit", "Delivered"]) {
        delivery.status = status;
        await load("s");
        assert.deepEqual(res.body, { phone: "9123456789" });
    }
    delivery.claimExpiresAt = new Date(0).toISOString();
    for (const status of ["Claimed", "Cancelled", "Confirmed"]) {
        delivery.status = status;
        await load("s");
        assert.equal(res.code, 404);
    }
    assert.equal(scans, 3);
});
