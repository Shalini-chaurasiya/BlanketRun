import assert from "node:assert/strict";
import { test } from "node:test";
import db from "../config/dynamodb.js";
import { change, list } from "../controllers/homePickupController.js";

const user = {
    userId: "volunteer1", name: "Volunteer",
    profile: { phone: "9876543210", vehicleType: "Bike", address: "private" }
};
const donation = {
    donationId: "donation1", status: "Scheduled", mode: "Home pickup",
    donationType: "Physical", centreId: "centre123", pickupVersion: 0,
    itemType: "Blankets", quantity: 1, address: "Pickup address",
    pickupLocation: { latitude: 25, longitude: 81 }
};

function response() {
    return {
        status(code) { this.code = code; return this; },
        json(body) { this.body = body; }
    };
}

test("only the assigned volunteer sees the pickup pin and address during a claim", async t => {
    const row = { ...donation };
    t.mock.method(db, "send", async () => ({ Items: [row] }));
    const res = response();
    await list({ user }, res);
    assert.equal(res.body.rows[0].address, undefined);
    assert.equal(res.body.rows[0].pickupLocation, undefined);
    Object.assign(row, { pickupStatus: "Claimed", assignedVolunteerId: user.userId });
    await list({ user }, res);
    assert.deepEqual(res.body.rows[0].pickupLocation, donation.pickupLocation);
    assert.equal(res.body.rows[0].address, donation.address);
    await list({ user: { userId: "other" } }, res);
    assert.deepEqual(res.body.rows, []);
    row.pickupStatus = "Collected";
    await list({ user }, res);
    assert.equal(res.body.rows[0].pickupLocation, undefined);
    assert.equal(res.body.rows[0].address, undefined);
});

for (const action of ["claim", "cancel", "collect"]) {
    test("contact fields in " + action + " transaction", async t => {
        const row = action === "claim" ? donation : {
            ...donation, pickupStatus: "Claimed", assignedVolunteerId: user.userId
        };
        const event = { ...row, status: "Expected", donorManaged: true };
        let writes;
        t.mock.method(db, "send", async command => {
            const input = command.input;
            if (input.Key) return { Item: input.Key.centreId ? event : row };
            if (input.TransactItems) writes = input.TransactItems;
            return {};
        });
        const res = response();
        await change(action)({ user, params: donation, body: { pickupVersion: 0 } }, res);
        assert.equal(res.code, action === "claim" ? 201 : 200);
        const update = writes[0].Update;
        assert.doesNotMatch(JSON.stringify(writes[1]), /pickupContact|9876543210/);
        if (action === "claim") {
            assert.deepEqual(update.ExpressionAttributeValues[":contact"], {
                phone: user.profile.phone, vehicleType: "Bike"
            });
            assert.match(update.UpdateExpression, /pickupContact = :contact/);
        } else {
            assert.match(update.UpdateExpression, /REMOVE .*pickupContact/);
        }
    });
}
