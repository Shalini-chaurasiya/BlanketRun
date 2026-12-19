import "dotenv/config";

import express from "express";
import cors from "cors";


// ================= IMPORT ROUTES =================

import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import profileRoutes from "./routes/profileRoutes.js";
import inventoryRoutes from "./routes/inventoryRoutes.js";
import requirementRoutes from "./routes/requirementRoutes.js";
import pickupRoutes from "./routes/pickupRoutes.js";
import homePickupRoutes from "./routes/homePickupRoutes.js";
import donationRoutes from "./routes/donationRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import trackingRoutes from "./routes/trackingRoutes.js";


// ================= IMPORT UTILITIES =================

import { isEmailConfigured } from "./utils/sendEmail.js";


// ================= INITIALIZE EXPRESS =================

const app = express();


// ================= ENVIRONMENT VALIDATION =================

const requiredEnvVariables = [

    "JWT_SECRET",

    "USERS_TABLE",

    "FRONTEND_URL"
];


for (const variable of requiredEnvVariables) {

    if (!process.env[variable]?.trim()) {

        throw new Error(
            `${variable} is missing in environment variables`
        );
    }
}


// ================= JWT VALIDATION =================

if (process.env.JWT_SECRET.trim().length < 32) {

    throw new Error(
        "JWT_SECRET must contain at least 32 characters"
    );
}


// ================= DYNAMODB TABLE CONFIGURATION =================

const usersTable =
    process.env.USERS_TABLE;


const inventoryTable =
    process.env.INVENTORY_TABLE ||
    "BlanketRunInventory";


const centreEventsTable =
    process.env.CENTRE_EVENTS_TABLE ||
    "BlanketRunCentreEvents";


const requestsTable =
    process.env.REQUESTS_TABLE ||
    "BlanketRunRequests";


const donationsTable =
    process.env.DONATIONS_TABLE ||
    "BlanketRunDonations";


const notificationsTable =
    process.env.NOTIFICATIONS_TABLE ||
    "BlanketRunNotifications";


const trackingTable =
    process.env.TRACKING_TABLE ||
    "BlanketRunTracking";


// ================= DYNAMODB TABLE VALIDATION =================

const tableNames = [

    usersTable,

    inventoryTable,

    centreEventsTable,

    requestsTable,

    donationsTable,

    notificationsTable,

    trackingTable
];


for (const tableName of tableNames) {

    if (
        !tableName.trim() ||
        tableName !== tableName.trim()
    ) {

        throw new Error(
            "Invalid DynamoDB table name configuration"
        );
    }
}


// Ensure all configured table names are different

if (new Set(tableNames).size !== tableNames.length) {

    throw new Error(
        "DynamoDB table names must be different"
    );
}


// ================= SMTP VALIDATION =================

// Email is only required for password reset.
// The backend can start without SMTP configuration.

const smtpPort = Number(process.env.SMTP_PORT);


if (!isEmailConfigured()) {

    console.warn(
        "SMTP is not configured: password reset emails are disabled"
    );

} else if (

    !Number.isInteger(smtpPort) ||

    smtpPort < 1 ||

    smtpPort > 65535

) {

    throw new Error(
        "SMTP_PORT must be a valid port number"
    );
}


// ================= FRONTEND URL VALIDATION =================

let frontendOrigin;

try {

    const frontendUrl = new URL(
        process.env.FRONTEND_URL.trim()
    );


    if (
        !["http:", "https:"].includes(
            frontendUrl.protocol
        )
    ) {

        throw new Error();
    }


    frontendOrigin = frontendUrl.origin;

} catch {

    throw new Error(
        "FRONTEND_URL must be a valid HTTP or HTTPS URL"
    );
}


// ================= SECURITY SETTINGS =================

app.disable("x-powered-by");


// ================= CORS CONFIGURATION =================

app.use(

    cors({

        origin: frontendOrigin,

        methods: [
            "GET",
            "POST",
            "PUT",
            "PATCH",
            "DELETE",
            "OPTIONS"
        ],

        allowedHeaders: [
            "Content-Type",
            "Authorization"
        ]
    })
);


// ================= JSON BODY PARSER =================

app.use(

    express.json({

        limit: "100kb"
    })
);


// ================= HEALTH CHECK =================

app.get("/api/health", (req, res) => {

    return res.status(200).json({

        success: true,

        message: "Blanket Run Backend is running",

        timestamp: new Date().toISOString()
    });
});


// ================= AUTHENTICATION ROUTES =================

app.use(

    "/api/auth",

    authRoutes
);


// ================= PROFILE ROUTES =================

app.use(

    "/api/users",

    profileRoutes
);


// ================= USER ROUTES =================

app.use(

    "/api/users",

    userRoutes
);


// ================= DONOR ROUTES =================

app.use(

    "/api/donations",

    donationRoutes
);


// ================= COLLECTION CENTRE ROUTES =================

app.use(

    "/api/inventory",

    inventoryRoutes
);


// ================= SHELTER REQUIREMENT ROUTES =================

app.use(

    "/api/requests",

    requirementRoutes
);


// ================= VOLUNTEER PICKUP ROUTES =================

app.use(

    "/api/pickups",

    pickupRoutes
);


// ================= DONOR HOME PICKUP ROUTES =================

app.use(

    "/api/home-pickups",

    homePickupRoutes
);


// ================= NOTIFICATION ROUTES =================

app.use(

    "/api/notifications",

    notificationRoutes
);


// ================= LIVE TRACKING ROUTES =================

// Prevent caching of sensitive location information.

app.use(

    "/api/tracking",

    (req, res, next) => {

        res.setHeader(
            "Cache-Control",
            "private, no-store"
        );

        next();
    },

    trackingRoutes
);


// ================= INVALID ROUTE =================

app.use((req, res) => {

    return res.status(404).json({

        success: false,

        message: "Route not found"
    });
});


// ================= GLOBAL ERROR HANDLER =================

app.use((err, req, res, next) => {

    if (res.headersSent) {

        return next(err);
    }


    // ================= INVALID JSON =================

    if (err.type === "entity.parse.failed") {

        return res.status(400).json({

            success: false,

            message: "Invalid JSON request"
        });
    }


    // ================= REQUEST BODY TOO LARGE =================

    if (err.type === "entity.too.large") {

        return res.status(413).json({

            success: false,

            message: "Request body too large"
        });
    }


    // ================= DYNAMODB RESOURCE NOT FOUND =================

    if (err.name === "ResourceNotFoundException") {

        console.error(

            "DynamoDB resource not found:",

            err.message
        );


        return res.status(500).json({

            success: false,

            message: "Database resource unavailable"
        });
    }


    // ================= DYNAMODB WRITE CONFLICT =================

    if (err.name === "ConditionalCheckFailedException") {

        return res.status(409).json({

            success: false,

            message:
                "Data has changed. Please refresh and try again."
        });
    }


    // ================= DYNAMODB TRANSACTION CONFLICT =================

    if (

        err.name === "TransactionConflictException" ||

        (
            err.name === "TransactionCanceledException" &&

            err.CancellationReasons?.some(

                (reason) =>

                    [
                        "ConditionalCheckFailed",
                        "TransactionConflict"
                    ].includes(reason.Code)
            )
        )
    ) {

        return res.status(409).json({

            success: false,

            message:
                "Donation, inventory, pickup, tracking session or shelter requirement has changed. Please refresh and try again."
        });
    }


    // ================= DYNAMODB THROTTLING =================

    if (

        err.name === "ProvisionedThroughputExceededException" ||

        err.name === "ThrottlingException"

    ) {

        return res.status(503).json({

            success: false,

            message:
                "Database is temporarily busy. Please try again later."
        });
    }


    // ================= DATABASE ACCESS ERROR =================

    if (err.name === "AccessDeniedException") {

        console.error(

            "DynamoDB permission error:",

            err.message
        );


        return res.status(500).json({

            success: false,

            message: "Database access unavailable"
        });
    }


    // ================= INTERNAL SERVER ERROR =================

    console.error(

        "Server error:",

        err.message
    );


    return res.status(500).json({

        success: false,

        message: "Internal server error"
    });
});


// ================= EXPORT APP =================

export default app;