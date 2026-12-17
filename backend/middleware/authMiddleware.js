import jwt from "jsonwebtoken";

import {
    GetCommand
} from "@aws-sdk/lib-dynamodb";

import docClient from "../config/dynamodb.js";

const USERS_TABLE = process.env.USERS_TABLE;


// ================= VERIFY JWT TOKEN =================

export const protect = async (req, res, next) => {
    try {

        const authorization = req.headers.authorization;

        if (
            !authorization ||
            !authorization.startsWith("Bearer ")
        ) {
            return res.status(401).json({
                success: false,
                message: "Access denied. Please login"
            });
        }

        const token = authorization.split(" ")[1];

        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Token missing"
            });
        }

        // Verify JWT token
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET,
            {
                algorithms: ["HS256"]
            }
        );

        // Fetch latest user details from DynamoDB
        const result = await docClient.send(
            new GetCommand({
                TableName: USERS_TABLE,

                Key: {
                    email: decoded.email
                },

                ConsistentRead: true
            })
        );

        const user = result.Item;

        // Check whether user exists
        if (!user || user.userId !== decoded.userId) {
            return res.status(401).json({
                success: false,
                message: "User not found"
            });
        }

        // Invalidate previous sessions after password reset
        if (
            (decoded.tokenVersion ?? 0) !==
            (user.tokenVersion ?? 0)
        ) {
            return res.status(401).json({
                success: false,
                message: "Session expired. Please login again"
            });
        }

        // Attach only safe user information
        req.user = {
            userId: user.userId,
            name: user.name,
            email: user.email,
            role: user.role,
            profile: user.profile || null,
            isProfileComplete: user.isProfileComplete,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt
        };

        next();

    } catch (error) {

        if (error.name === "TokenExpiredError") {
            return res.status(401).json({
                success: false,
                message: "Session expired. Please login again"
            });
        }

        if (
            error.name === "JsonWebTokenError" ||
            error.name === "NotBeforeError"
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid token"
            });
        }

        console.error("Authentication error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};


// ================= ROLE AUTHORIZATION =================

export const authorizeRoles = (...roles) => {

    return (req, res, next) => {

        if (
            !req.user ||
            !roles.includes(req.user.role)
        ) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized"
            });
        }

        next();
    };
};


// ================= PROFILE COMPLETION =================

export const requireCompleteProfile = (req, res, next) => {

    if (!req.user?.isProfileComplete) {
        return res.status(403).json({
            success: false,
            message: "Please complete your profile first"
        });
    }

    next();
};