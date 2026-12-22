import {
    GetCommand,
    ScanCommand,
    DeleteCommand,
    TransactWriteCommand
} from "@aws-sdk/lib-dynamodb";

import docClient from "../config/dynamodb.js";


// ================= TABLE CONFIGURATION =================

const DONATIONS_TABLE =
    process.env.DONATIONS_TABLE ||
    "BlanketRunDonations";

const REQUESTS_TABLE =
    process.env.REQUESTS_TABLE ||
    "BlanketRunRequests";

const TRACKING_TABLE =
    process.env.TRACKING_TABLE ||
    "BlanketRunTracking";


// ================= VALIDATION HELPERS =================

const validId = (value) => {

    return (
        typeof value === "string" &&
        /^[a-zA-Z0-9_-]{8,80}$/.test(value)
    );
};


const sendError = (res, status, message) => {

    return res.status(status).json({
        success: false,
        message
    });
};


const unavailable = (res) => {

    return sendError(
        res,
        404,
        "Journey unavailable or no longer active"
    );
};


// ================= TRACKING DATABASE KEY =================

// One active location-sharing session per volunteer.

const trackingKey = (volunteerId) => {

    return {
        trackingId: `V:${volunteerId}`
    };
};


// ================= FETCH SINGLE RECORD =================

const getRecord = async (TableName, Key) => {

    const result = await docClient.send(

        new GetCommand({

            TableName,

            Key,

            ConsistentRead: true
        })
    );

    return result.Item;
};


// ================= BUILD ACTIVE JOURNEYS =================

const getJourneys = (record, type) => {


    // ================= DONOR HOME PICKUP =================

    if (type === "H") {

        if (
            record.mode !== "Home pickup" ||
            record.status !== "Scheduled" ||
            record.pickupStatus !== "Claimed" ||
            !record.assignedVolunteerId ||
            !Number.isSafeInteger(record.pickupVersion)
        ) {

            return [];
        }


        return [

            {
                id: [
                    "H",
                    record.donationId,
                    record.pickupVersion
                ].join("."),

                owner: record.donorId,

                volunteer: record.assignedVolunteerId,

                name: record.assignedVolunteerName,
                pickupContact: record.pickupContact,

                donationId: record.donationId,
                destination: record.donorName,

                status: "Claimed",

                item: record.itemType,

                quantity: record.quantity
            }
        ];
    }


    // ================= SHELTER DELIVERY =================

    if (
        record.cancelled ||
        !Number.isSafeInteger(record.version)
    ) {

        return [];
    }


    return (record.deliveries || [])

        .filter((delivery) =>

            delivery.status === "In Transit" &&
            delivery.quantity > 0 &&
            delivery.volunteerId
        )

        .map((delivery) => ({

            id: [
                "S",
                record.requestId,
                delivery.deliveryId
            ].join("."),

            owner: record.shelterId,

            volunteer: delivery.volunteerId,

            name: delivery.volunteerName,

            destination: record.shelterName,

            item: record.itemType,

            quantity: delivery.quantity,

            status: "In Transit"
        }));
};


// ================= VERIFY JOURNEY ACCESS =================

const canAccess = (journey, user) => {

    // Assigned volunteer

    if (user.role === "volunteer") {

        return journey.volunteer === user.userId;
    }


    // Assigned donor or shelter

    const requiredRole = journey.id.startsWith("H.")

        ? "donor"

        : "shelter";


    return (

        user.role === requiredRole &&

        journey.owner === user.userId
    );
};


// ================= FORMAT JOURNEY RESPONSE =================

const formatJourney = (journey) => {

    return {

        trackingId: journey.id,
        donationId: journey.donationId,

        volunteerName: journey.name,
        ...(journey.pickupContact && { pickupContact: journey.pickupContact }),

        destination: journey.destination,

        status: journey.status,

        type: journey.id.startsWith("H.")

            ? "Home pickup"

            : "Shelter delivery",

        item: journey.item,

        quantity: journey.quantity
    };
};


// ================= RESOLVE ACTIVE JOURNEY =================

const resolveJourney = async (trackingId, user) => {

    const [
        type,
        parentId,
        childId,
        ...extra
    ] = trackingId.split(".");


    if (
        !validId(parentId) ||
        extra.length > 0 ||
        !["H", "S"].includes(type)
    ) {

        return null;
    }


    if (
        type === "H"
            ? !/^\d+$/.test(childId)
            : !validId(childId)
    ) {

        return null;
    }


    const TableName = type === "H"

        ? DONATIONS_TABLE

        : REQUESTS_TABLE;


    const Key = type === "H"

        ? { donationId: parentId }

        : { requestId: parentId };


    const record = await getRecord(
        TableName,
        Key
    );


    if (!record) {

        return null;
    }


    const journey = getJourneys(record, type)

        .find((item) =>

            item.id === trackingId &&

            canAccess(item, user)
        );


    if (!journey) {

        return null;
    }


    // ================= TRANSACTION CONDITIONS =================

    // Recheck the assignment during each database write.

    const guard = type === "H"

        ? {

            ConditionExpression:

                "assignedVolunteerId = :volunteer AND " +
                "donorId = :owner AND " +
                "pickupVersion = :version AND " +
                "#status = :scheduled AND " +
                "pickupStatus = :claimed AND " +
                "#mode = :mode",

            ExpressionAttributeNames: {

                "#status": "status",

                "#mode": "mode"
            },

            ExpressionAttributeValues: {

                ":volunteer": journey.volunteer,

                ":owner": journey.owner,

                ":version": record.pickupVersion,

                ":scheduled": "Scheduled",

                ":claimed": "Claimed",

                ":mode": "Home pickup"
            }
        }

        : {

            ConditionExpression:

                "#version = :version AND " +
                "shelterId = :owner AND " +
                "cancelled = :cancelled",

            ExpressionAttributeNames: {

                "#version": "version"
            },

            ExpressionAttributeValues: {

                ":version": record.version,

                ":owner": journey.owner,

                ":cancelled": false
            }
        };


    return {

        journey,

        check: {

            ConditionCheck: {

                TableName,

                Key,

                ...guard
            }
        }
    };
};


// ================= GET ACTIVE JOURNEYS =================

export const active = async (req, res) => {

    const user = req.user;

    const rows = [];


    for (const type of ["H", "S"]) {


        // Shelter cannot access donor home pickups.

        if (
            type === "H" &&
            user.role === "shelter"
        ) {

            continue;
        }


        // Donor cannot access shelter deliveries.

        if (
            type === "S" &&
            user.role === "donor"
        ) {

            continue;
        }


        let cursor;

        do {

            const result = await docClient.send(

                new ScanCommand({

                    TableName: type === "H"

                        ? DONATIONS_TABLE

                        : REQUESTS_TABLE,


                    ProjectionExpression: type === "H"

                        ? "donationId, donorId, donorName, " +
                          "assignedVolunteerId, assignedVolunteerName, pickupContact, " +
                          "pickupVersion, pickupStatus, #status, " +
                          "#mode, itemType, quantity"

                        : "requestId, shelterId, shelterName, " +
                          "#version, cancelled, deliveries, itemType",


                    ExpressionAttributeNames: type === "H"

                        ? {
                            "#status": "status",
                            "#mode": "mode"
                        }

                        : {
                            "#version": "version"
                        },


                    ConsistentRead: true,

                    ExclusiveStartKey: cursor
                })
            );


            for (const record of result.Items || []) {

                const journeys = getJourneys(
                    record,
                    type
                );

                const accessibleJourneys = journeys

                    .filter((journey) =>
                        canAccess(journey, user)
                    )

                    .map(formatJourney);


                rows.push(...accessibleJourneys);
            }


            cursor = result.LastEvaluatedKey;

        } while (cursor);
    }


    return res
        .set("Cache-Control", "no-store")
        .status(200)
        .json({

            success: true,

            rows
        });
};


// ================= GET LIVE LOCATION =================

export const read = async (req, res) => {

    const { trackingId } = req.params;


    // Verify access before fetching coordinates.

    const first = await resolveJourney(
        trackingId,
        req.user
    );


    if (!first) {

        return unavailable(res);
    }


    const point = await getRecord(

        TRACKING_TABLE,

        trackingKey(first.journey.volunteer)
    );


    // Recheck assignment in case journey changed.

    const current = await resolveJourney(
        trackingId,
        req.user
    );


    if (
        !current ||
        current.journey.volunteer !==
        first.journey.volunteer
    ) {

        return unavailable(res);
    }


    // ================= CHECK LOCATION EXPIRY =================

    const live =

        point &&

        point.journey === trackingId &&

        point.owner === current.journey.owner &&

        point.expiresAt * 1000 > Date.now() &&

        Number.isFinite(point.latitude) &&

        Number.isFinite(point.longitude);


    const location = live

        ? {

            latitude: point.latitude,

            longitude: point.longitude,

            accuracy: point.accuracy,

            updatedAt: point.updatedAt,

            expiresAt: point.expiresAt
        }

        : null;


    return res
        .set("Cache-Control", "no-store")
        .status(200)
        .json({

            success: true,

            row: formatJourney(current.journey),

            location
        });
};


// ================= START OR UPDATE LOCATION =================

export const save = (start) => {

    return async (req, res) => {

        const {

            sessionId,

            latitude,

            longitude,

            accuracy,

            capturedAt

        } = req.body || {};


        const { trackingId } = req.params;

        const now = Date.now();


        // ================= VALIDATE GPS COORDINATES =================

        if (

            !validId(sessionId) ||

            !Number.isFinite(latitude) ||

            Math.abs(latitude) > 90 ||

            !Number.isFinite(longitude) ||

            Math.abs(longitude) > 180 ||

            !Number.isFinite(accuracy) ||

            accuracy < 0 ||

            !Number.isSafeInteger(capturedAt) ||

            capturedAt < now - 30000 ||

            capturedAt > now + 10000

        ) {

            return sendError(
                res,
                400,
                "Invalid or outdated GPS location"
            );
        }


        // ================= VERIFY VOLUNTEER ASSIGNMENT =================

        const current = await resolveJourney(

            trackingId,

            req.user
        );


        if (!current) {

            return unavailable(res);
        }


        const { journey, check } = current;

        const seconds = Math.floor(now / 1000);


        // ================= LOCATION RECORD =================

        const locationRecord = {

            ...trackingKey(journey.volunteer),

            journey: trackingId,

            owner: journey.owner,

            sessionId,

            latitude,

            longitude,

            accuracy,

            capturedAt,

            updatedAt: now,

            // Location becomes inaccessible after 45 seconds.

            expiresAt: seconds + 45
        };


        // ================= SESSION VALIDATION =================

        const guard = start

            ? {

                ConditionExpression:

                    "attribute_not_exists(trackingId) " +
                    "OR expiresAt <= :now" +
                    (validId(req.body.previousSessionId)
                        ? " OR (sessionId = :previous AND journey = :journey AND capturedAt < :capturedAt)"
                        : ""),

                ExpressionAttributeValues: {
                    ...(validId(req.body.previousSessionId) && {
                        ":previous": req.body.previousSessionId,
                        ":journey": trackingId,
                        ":capturedAt": capturedAt
                    }),
                    ":now": seconds
                }
            }

            : {

                ConditionExpression:

                    "sessionId = :session AND " +
                    "journey = :journey AND " +
                    "expiresAt > :now AND " +
                    "capturedAt < :capturedAt",

                ExpressionAttributeValues: {

                    ":session": sessionId,

                    ":journey": trackingId,

                    ":now": seconds,

                    ":capturedAt": capturedAt
                }
            };


        // ================= ATOMIC LOCATION UPDATE =================

        try {

            await docClient.send(

                new TransactWriteCommand({

                    TransactItems: [

                        check,

                        {
                            Put: {

                                TableName: TRACKING_TABLE,

                                Item: locationRecord,

                                ...guard
                            }
                        }
                    ]
                })
            );


            return res.status(200).json({

                success: true,

                message: start

                    ? "Location sharing started"

                    : "Location updated successfully",

                expiresAt: locationRecord.expiresAt
            });


        } catch (error) {

            if (

                error.name === "TransactionCanceledException" &&

                (
                    !error.CancellationReasons ||

                    error.CancellationReasons.some(

                        (reason) =>

                            [
                                "ConditionalCheckFailed",
                                "TransactionConflict"
                            ].includes(reason.Code)
                    )
                )

            ) {

                return sendError(

                    res,

                    409,

                    "Journey changed or another tracking session is active. Refresh and try again."
                );
            }


            throw error;
        }
    };
};


// ================= STOP LOCATION SHARING =================

export const stop = async (req, res) => {

    const { sessionId } = req.body || {};

    const { trackingId } = req.params;


    if (!validId(sessionId)) {

        return sendError(
            res,
            400,
            "Invalid tracking session"
        );
    }


    try {

        await docClient.send(

            new DeleteCommand({

                TableName: TRACKING_TABLE,

                Key: trackingKey(req.user.userId),

                ConditionExpression:

                    "sessionId = :session AND " +
                    "journey = :journey",

                ExpressionAttributeValues: {

                    ":session": sessionId,

                    ":journey": trackingId
                }
            })
        );


    } catch (error) {

        // An already removed session is safe to ignore.

        if (
            error.name !==
            "ConditionalCheckFailedException"
        ) {

            throw error;
        }
    }


    return res.status(200).json({

        success: true,

        message: "Location sharing stopped"
    });
};