import assert from "node:assert/strict";
import { test } from "node:test";
import db from "../config/dynamodb.js";
import { change, list, donorContact, volunteerContact } from "../controllers/homePickupController.js";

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
        set() {},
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

test("donor phone is available only to the volunteer with an active claim", async t => {
    const pickup = { ...donation, donorId: "donor001", assignedVolunteerId: user.userId, pickupStatus: "Claimed" };
    let scans = 0;
    t.mock.method(db, "send", async ({ input }) => {
        if (input.Key) return { Item: pickup };
        scans++;
        assert.equal(input.ExpressionAttributeValues[":id"], pickup.donorId);
        if (!input.ExclusiveStartKey) return { LastEvaluatedKey: { email: "next" } };
        return { Items: [{ name: "Donor", profile: { city: "Delhi", phone: "9123456789", address: "private" } }] };
    });
    const req = { user, params: donation };
    const res = response();
    await donorContact(req, res);
    assert.equal(res.code, 200);
    assert.deepEqual(res.body, { name: "Donor", city: "Delhi", phone: "9123456789", pickupAddress: donation.address });
    await donorContact({ ...req, user: { userId: "someoneElse" } }, res);
    assert.equal(res.code, 404);
    for (const status of ["Available", "Cancelled", "Collected", "Delivered"]) {
        pickup.pickupStatus = status;
        await donorContact(req, res);
        assert.equal(res.code, 404);
    }
    assert.equal(scans, 2);
});

test("only the donor can open the current volunteer profile during the claim", async t => {
    const pickup = { ...donation, donorId: "owner", assignedVolunteerId: user.userId, pickupStatus: "Claimed" };
    const profile = { ...user.profile, availability: "Weekends", city: "Delhi" };
    t.mock.method(db, "send", async ({ input }) => {
        if (input.Key) return { Item: pickup };
        assert.deepEqual(input.ExpressionAttributeValues, { ":id": user.userId, ":role": "volunteer" });
        return { Items: [{ name: user.name, profile }] };
    });
    const req = { user: { userId: "owner" }, params: donation };
    const res = response();
    await volunteerContact(req, res);
    assert.deepEqual(res.body, {
        name: "Volunteer", phone: "9876543210", city: "Delhi", vehicleType: "Bike", availability: "Weekends"
    });
    await volunteerContact({ ...req, user }, res);
    assert.equal(res.code, 404);
    pickup.pickupStatus = "Collected";
    await volunteerContact(req, res);
    assert.equal(res.code, 404);
});
