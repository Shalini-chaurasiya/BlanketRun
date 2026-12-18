import "dotenv/config";


// ================= CLAIM TIME LIMIT =================

const minutes = Number(
    process.env.CLAIM_TTL_MINUTES?.trim() || 30
);

if (!Number.isFinite(minutes) || minutes <= 0) {
    throw new Error("CLAIM_TTL_MINUTES must be a positive number");
}

export const CLAIM_TTL_MINUTES = minutes;

export const CLAIMS_INDEX = "ExpiringClaimsIndex";


export const expiryFor = (createdAt) =>
    new Date(Date.parse(createdAt) + minutes * 60 * 1000).toISOString();


// Claims made before this feature have no saved expiry time.
export const claimExpiryOf = (delivery) =>
    delivery.claimExpiresAt ?? expiryFor(delivery.createdAt);


// ================= INDEX FIELDS =================

// Puts a request in ExpiringClaimsIndex only while it holds an uncollected
// claim. Undefined fields are not saved, which takes it out of the index.
export const claimFields = (deliveries = []) => {

    const claim = deliveries.find(
        (delivery) => delivery.status === "Claimed"
    );

    return {
        claimState: claim ? "CLAIMED" : undefined,
        claimExpiresAt: claim ? claimExpiryOf(claim) : undefined
    };
};
