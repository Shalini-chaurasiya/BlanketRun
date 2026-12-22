import assert from "node:assert/strict";
import { test } from "node:test";
import db from "../config/dynamodb.js";
import { removeNotification, clearNotifications } from "../controllers/notificationController.js";

const user = { userId: "owner" };
const id = "1700000000000-12345678-1234-1234-1234-123456789012";
const response = () => ({ status(code) { this.code = code; return this; }, json() {} });

test("delete uses only the authenticated user's key", async t => {
    const send = t.mock.method(db, "send", async () => ({}));
    const res = response();
    await removeNotification({ user, params: { id, userId: "other" } }, res);
    assert.equal(res.code, 200);
    assert.deepEqual(send.mock.calls[0].arguments[0].input.Key, { userId: "owner", id });
});

test("a read marker or missing cutoff cannot be deleted", async t => {
    const send = t.mock.method(db, "send", async () => ({}));
    const res = response();
    await removeNotification({ user, params: { id: "read-marker" } }, res);
    assert.equal(res.code, 400);
    await clearNotifications({ user, query: {} }, res);
    assert.equal(res.code, 400);
    assert.equal(send.mock.callCount(), 0);
});

test("clear uses the same owner and cutoff across pages", async t => {
    const batches = [];
    const cursor = { userId: "owner", id: "older" };
    t.mock.method(db, "send", async ({ input }) => {
        if (input.TransactItems) return batches.push(input.TransactItems.map(item => item.Delete.Key));
        assert.equal(input.KeyConditionExpression, "userId = :userId AND id <= :upTo");
        assert.deepEqual(input.ExpressionAttributeValues, { ":userId": "owner", ":upTo": id });
        if (!input.ExclusiveStartKey) return { Items: [{ id: "older" }], LastEvaluatedKey: cursor };
        assert.deepEqual(input.ExclusiveStartKey, cursor);
        return { Items: [{ id }] };
    });
    const res = response();
    await clearNotifications({ user, query: { upTo: id } }, res);
    assert.equal(res.code, 200);
    assert.deepEqual(batches, [[cursor], [{ userId: "owner", id }]]);
});
