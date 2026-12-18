import {
    UpdateCommand
} from "@aws-sdk/lib-dynamodb";

import docClient from "../config/dynamodb.js";

const USERS_TABLE = process.env.USERS_TABLE;


// ================= VALID ROLES =================

const validRoles = [
    "donor",
    "volunteer",
    "collectionCentre",
    "shelter"
];


// ================= VEHICLE TYPES =================

const validVehicles = [
    "walking",
    "bicycle",
    "bike",
    "car",
    "van",
    "truck"
];


// ================= AVAILABILITY =================

const validAvailability = [
    "weekdays",
    "weekends",
    "everyday",
    "flexible"
];


// ================= STRING VALIDATION =================

const isValidString = (value, min, max) => {

    return (
        typeof value === "string" &&
        value.trim().length >= min &&
        value.trim().length <= max
    );
};


// ================= GOOGLE MAPS VALIDATION =================

const isValidMapsLink = (value) => {

    try {

        if (!isValidString(value, 10, 2048)) {
            return false;
        }

        const url = new URL(value.trim());

        if (
            url.protocol !== "https:" ||
            url.username ||
            url.password ||
            url.port
        ) {
            return false;
        }

        if (url.hostname === "maps.app.goo.gl") {
            return url.pathname.length > 1;
        }

        if (url.hostname === "maps.google.com") {
            return true;
        }

        return (
            ["google.com", "www.google.com"].includes(
                url.hostname
            ) &&
            (
                url.pathname === "/maps" ||
                url.pathname.startsWith("/maps/")
            )
        );

    } catch {

        return false;
    }
};


// ================= PROFILE VALIDATION =================

const validateProfile = (role, body) => {

    const {
        phone,
        address,
        city,
        pincode,
        vehicleType,
        availability,
        centreName,
        openingTime,
        closingTime,
        shelterName,
        capacity,
        mapsLink
    } = body || {};


    // Validate role

    if (!validRoles.includes(role)) {

        return {
            error: "Please select a valid role"
        };
    }


    // Validate phone

    if (
        typeof phone !== "string" ||
        !/^[6-9]\d{9}$/.test(phone.trim())
    ) {

        return {
            error: "Enter a valid 10-digit mobile number"
        };
    }


    // Validate address

    if (!isValidString(address, 5, 300)) {

        return {
            error: "Address must contain 5 to 300 characters"
        };
    }


    // Validate city

    if (!isValidString(city, 2, 100)) {

        return {
            error: "Enter a valid city"
        };
    }


    // Validate pincode

    if (
        typeof pincode !== "string" ||
        !/^[1-9]\d{5}$/.test(pincode.trim())
    ) {

        return {
            error: "Enter a valid 6-digit pincode"
        };
    }


    // Common profile details

    const profile = {

        phone: phone.trim(),

        address: address.trim(),

        city: city.trim(),

        pincode: pincode.trim()
    };


    // ================= VOLUNTEER =================

    if (role === "volunteer") {

        if (!validVehicles.includes(vehicleType)) {

            return {
                error: "Select a valid vehicle type"
            };
        }

        if (!validAvailability.includes(availability)) {

            return {
                error: "Select a valid availability"
            };
        }

        profile.vehicleType = vehicleType;

        profile.availability = availability;
    }


    // ================= COLLECTION CENTRE =================

    if (role === "collectionCentre") {

        if (!isValidString(centreName, 2, 150)) {

            return {
                error: "Enter a valid collection centre name"
            };
        }

        const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

        if (
            typeof openingTime !== "string" ||
            typeof closingTime !== "string" ||
            !timeRegex.test(openingTime) ||
            !timeRegex.test(closingTime)
        ) {

            return {
                error: "Enter valid opening and closing times"
            };
        }

        if (openingTime === closingTime) {

            return {
                error: "Opening and closing times must be different"
            };
        }

        profile.centreName = centreName.trim();

        profile.openingTime = openingTime;

        profile.closingTime = closingTime;
    }


    // ================= SHELTER =================

    if (role === "shelter") {

        if (!isValidString(shelterName, 2, 150)) {

            return {
                error: "Enter a valid shelter name"
            };
        }

        if (
            !Number.isSafeInteger(capacity) ||
            capacity < 1
        ) {

            return {
                error: "Enter a valid accommodation capacity"
            };
        }

        profile.shelterName = shelterName.trim();

        profile.capacity = capacity;
    }


    // ================= GOOGLE MAPS =================

    if (
        role === "collectionCentre" ||
        role === "shelter"
    ) {

        if (!isValidMapsLink(mapsLink)) {

            return {
                error: "Enter a valid Google Maps link"
            };
        }

        profile.mapsLink = mapsLink.trim();
    }

    return { profile };
};


// ================= COMPLETE PROFILE =================

export const completeProfile = async (req, res) => {

    try {

        const {
            email,
            userId,
            role,
            isProfileComplete
        } = req.user;


        if (isProfileComplete) {

            return res.status(409).json({
                success: false,
                message: "Profile already completed"
            });
        }


        const { profile, error } = validateProfile(
            role,
            req.body
        );


        if (error) {

            return res.status(400).json({
                success: false,
                message: error
            });
        }


        const updatedAt = new Date().toISOString();


        // Update existing DynamoDB user

        const command = new UpdateCommand({

            TableName: USERS_TABLE,

            Key: {
                email
            },

            UpdateExpression: `
                SET #profile = :profile,
                    #completed = :true,
                    #updatedAt = :updatedAt
            `,

            ConditionExpression: `
                attribute_exists(#email)
                AND #userId = :userId
                AND #role = :role
                AND (
                    attribute_not_exists(#completed)
                    OR #completed = :false
                )
            `,

            ExpressionAttributeNames: {

                "#email": "email",

                "#userId": "userId",

                "#role": "role",

                "#profile": "profile",

                "#completed": "isProfileComplete",

                "#updatedAt": "updatedAt"
            },

            ExpressionAttributeValues: {

                ":userId": userId,

                ":role": role,

                ":profile": profile,

                ":true": true,

                ":false": false,

                ":updatedAt": updatedAt
            },

            ReturnValues: "UPDATED_NEW"
        });


        const result = await docClient.send(command);


        return res.status(200).json({

            success: true,

            message: "Profile completed successfully",

            profile: result.Attributes.profile,

            isProfileComplete:
                result.Attributes.isProfileComplete,

            updatedAt: result.Attributes.updatedAt
        });

    } catch (error) {

        if (
            error.name === "ConditionalCheckFailedException"
        ) {

            return res.status(409).json({
                success: false,
                message: "Profile already completed or account changed"
            });
        }

        console.error(
            "Complete profile error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to complete profile"
        });
    }
};


// ================= GET MY PROFILE =================

export const getMyProfile = async (req, res) => {

    try {

        const user = req.user;

        return res.status(200).json({

            success: true,

            message: "Profile fetched successfully",

            user: {

                userId: user.userId,

                name: user.name,

                email: user.email,

                role: user.role,

                isProfileComplete:
                    user.isProfileComplete,

                profile: user.profile || {},

                createdAt: user.createdAt,

                updatedAt: user.updatedAt
            }
        });

    } catch (error) {

        console.error(
            "Get profile error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to fetch profile"
        });
    }
};


// ================= UPDATE PROFILE =================

export const updateProfile = async (req, res) => {

    try {

        const {
            email,
            userId,
            role,
            isProfileComplete
        } = req.user;


        // Check profile completion

        if (!isProfileComplete) {

            return res.status(403).json({
                success: false,
                message: "Complete your profile first"
            });
        }


        const { name } = req.body || {};


        // Validate name

        if (!isValidString(name, 2, 100)) {

            return res.status(400).json({
                success: false,
                message: "Name must contain 2 to 100 characters"
            });
        }


        // Validate profile details

        const { profile, error } = validateProfile(
            role,
            req.body
        );


        if (error) {

            return res.status(400).json({
                success: false,
                message: error
            });
        }


        const updatedAt = new Date().toISOString();


        // Update DynamoDB record

        const command = new UpdateCommand({

            TableName: USERS_TABLE,

            Key: {
                email
            },

            UpdateExpression: `
                SET #name = :name,
                    #profile = :profile,
                    #updatedAt = :updatedAt
            `,

            ConditionExpression: `
                attribute_exists(#email)
                AND #userId = :userId
                AND #role = :role
                AND #completed = :completed
            `,

            ExpressionAttributeNames: {

                "#email": "email",

                "#userId": "userId",

                "#name": "name",

                "#role": "role",

                "#profile": "profile",

                "#completed": "isProfileComplete",

                "#updatedAt": "updatedAt"
            },

            ExpressionAttributeValues: {

                ":userId": userId,

                ":name": name.trim(),

                ":role": role,

                ":profile": profile,

                ":completed": true,

                ":updatedAt": updatedAt
            },

            ReturnValues: "UPDATED_NEW"
        });


        const result = await docClient.send(command);


        return res.status(200).json({

            success: true,

            message: "Profile updated successfully",

            name: result.Attributes.name,

            profile: result.Attributes.profile,

            updatedAt: result.Attributes.updatedAt
        });

    } catch (error) {

        if (
            error.name === "ConditionalCheckFailedException"
        ) {

            return res.status(409).json({
                success: false,
                message: "Account details changed. Please refresh."
            });
        }

        console.error(
            "Update profile error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to update profile"
        });
    }
};