import {
    UpdateCommand
} from "@aws-sdk/lib-dynamodb";

import docClient from "../config/dynamodb.js";

const USERS_TABLE = process.env.USERS_TABLE;


// ================= SELECT ROLE =================

export const selectRole = async (req, res) => {
    try {
        const { role } = req.body || {};

        const validRoles = [
            "donor",
            "volunteer",
            "collectionCentre",
            "shelter"
        ];

        if (!validRoles.includes(role)) {
            return res.status(400).json({
                success: false,
                message: "Invalid role"
            });
        }

        if (req.user.role) {
            return res.status(409).json({
                success: false,
                message: "Role already selected"
            });
        }

        await docClient.send(
            new UpdateCommand({
                TableName: USERS_TABLE,

                Key: {
                    email: req.user.email
                },

                UpdateExpression:
                    "SET #role = :role, updatedAt = :updatedAt",

                ConditionExpression:
                    "userId = :userId AND #role = :emptyRole",

                ExpressionAttributeNames: {
                    "#role": "role"
                },

                ExpressionAttributeValues: {
                    ":role": role,
                    ":emptyRole": null,
                    ":userId": req.user.userId,
                    ":updatedAt": new Date().toISOString()
                }
            })
        );

        return res.status(200).json({
            success: true,
            message: "Role selected successfully",
            role,
            isProfileComplete: false
        });

    } catch (error) {

        if (error.name === "ConditionalCheckFailedException") {
            return res.status(409).json({
                success: false,
                message: "Role already selected or account changed"
            });
        }

        console.error("Role selection error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};


// ================= COMPLETE PROFILE =================

export const completeProfile = async (req, res) => {
    try {
        const {
            phone,
            city,
            vehicleType,
            carryingCapacity,
            organisationName,
            address,
            pincode,
            openingTime,
            closingTime,
            shelterCapacity
        } = req.body || {};

        const role = req.user.role;

        if (!role) {
            return res.status(400).json({
                success: false,
                message: "Please select your role first"
            });
        }

        const validText = (value) => {
            return (
                typeof value === "string" &&
                value.trim().length > 0 &&
                value.trim().length <= 300
            );
        };

        const validCapacity = (value) => {
            return (
                (typeof value === "number" ||
                    typeof value === "string") &&
                Number.isSafeInteger(Number(value)) &&
                Number(value) > 0
            );
        };

        // Validate common fields
        if (
            !validText(phone) ||
            !validText(city) ||
            !/^[6-9]\d{9}$/.test(phone.trim())
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid phone number and city are required"
            });
        }

        // Common fields for all roles
        const profile = {
            phone: phone.trim(),
            city: city.trim()
        };


        // ================= VOLUNTEER =================

        if (role === "volunteer") {

            if (
                !validText(vehicleType) ||
                !validCapacity(carryingCapacity)
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Vehicle type and carrying capacity are required"
                });
            }

            profile.vehicleType = vehicleType.trim();
            profile.carryingCapacity = Number(carryingCapacity);
        }


        // ============ CENTRE AND SHELTER ============

        if (
            role === "collectionCentre" ||
            role === "shelter"
        ) {

            if (
                !validText(organisationName) ||
                !validText(address) ||
                !validText(pincode) ||
                !/^[1-9]\d{5}$/.test(pincode.trim())
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Organisation name, address and valid PIN code are required"
                });
            }

            profile.organisationName = organisationName.trim();
            profile.address = address.trim();
            profile.pincode = pincode.trim();
        }


        // ================= COLLECTION CENTRE =================

        if (role === "collectionCentre") {

            const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

            if (
                !validText(openingTime) ||
                !validText(closingTime) ||
                !timeRegex.test(openingTime) ||
                !timeRegex.test(closingTime)
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Valid opening and closing times are required"
                });
            }

            profile.openingTime = openingTime;
            profile.closingTime = closingTime;
        }


        // ================= SHELTER =================

        if (role === "shelter") {

            if (!validCapacity(shelterCapacity)) {
                return res.status(400).json({
                    success: false,
                    message: "Valid shelter capacity is required"
                });
            }

            profile.shelterCapacity = Number(shelterCapacity);
        }


        // ================= UPDATE DATABASE =================

        await docClient.send(
            new UpdateCommand({
                TableName: USERS_TABLE,

                Key: {
                    email: req.user.email
                },

                UpdateExpression:
                    "SET #profile = :profile, isProfileComplete = :completed, updatedAt = :updatedAt",

                ConditionExpression:
                    "userId = :userId AND #role = :role",

                ExpressionAttributeNames: {
                    "#profile": "profile",
                    "#role": "role"
                },

                ExpressionAttributeValues: {
                    ":profile": profile,
                    ":completed": true,
                    ":updatedAt": new Date().toISOString(),
                    ":userId": req.user.userId,
                    ":role": role
                }
            })
        );

        return res.status(200).json({
            success: true,
            message: "Profile completed successfully",
            profile,
            role,
            isProfileComplete: true
        });

    } catch (error) {

        if (error.name === "ConditionalCheckFailedException") {
            return res.status(409).json({
                success: false,
                message: "Account changed. Please refresh"
            });
        }

        console.error("Profile error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};