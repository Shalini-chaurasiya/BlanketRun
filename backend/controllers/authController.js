import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";

import {
    PutCommand,
    GetCommand
} from "@aws-sdk/lib-dynamodb";

import docClient from "../config/dynamodb.js";

const USERS_TABLE = process.env.USERS_TABLE;


// ================= REGISTER =================

export const register = async (req, res) => {
    try {

        const { name, email, password } = req.body || {};

        // Validate required fields
        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string" ||
            !name.trim() ||
            !email.trim() ||
            !password.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "All fields are required"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        // Validate email
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (
            !emailRegex.test(normalizedEmail) ||
            normalizedEmail.length > 254
        ) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid email"
            });
        }

        // Validate name
        if (
            name.trim().length < 2 ||
            name.trim().length > 100
        ) {
            return res.status(400).json({
                success: false,
                message: "Name must contain 2 to 100 characters"
            });
        }

        // Validate password
        if (
            password.length < 8 ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 8 characters and at most 72 bytes"
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 12);

        // Create new user
        const user = {
            userId: crypto.randomUUID(),
            name: name.trim(),
            email: normalizedEmail,
            passwordHash: hashedPassword,
            role: null,
            isProfileComplete: false,
            tokenVersion: 0,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        // Save user in DynamoDB
        await docClient.send(
            new PutCommand({
                TableName: USERS_TABLE,
                Item: user,
                ConditionExpression: "attribute_not_exists(email)"
            })
        );

        return res.status(201).json({
            success: true,
            message: "Registration successful",

            user: {
                userId: user.userId,
                name: user.name,
                email: user.email,
                role: user.role,
                isProfileComplete: user.isProfileComplete
            }
        });

    } catch (error) {

        if (error.name === "ConditionalCheckFailedException") {
            return res.status(409).json({
                success: false,
                message: "User already exists"
            });
        }

        console.error("Registration error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};


// ================= LOGIN =================

export const login = async (req, res) => {
    try {

        const { email, password } = req.body || {};

        // Validate required fields
        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        // Find user by email
        const result = await docClient.send(
            new GetCommand({
                TableName: USERS_TABLE,

                Key: {
                    email: normalizedEmail
                },

                ConsistentRead: true
            })
        );

        const user = result.Item;

        if (
            !user ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        // Compare password
        const isMatch = await bcrypt.compare(
            password,
            user.passwordHash
        );

        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        // Generate JWT token
        const token = jwt.sign(
            {
                userId: user.userId,
                email: user.email,
                tokenVersion: user.tokenVersion ?? 0
            },
            process.env.JWT_SECRET,
            {
                expiresIn: process.env.JWT_EXPIRES_IN || "1d",
                algorithm: "HS256"
            }
        );

        return res.status(200).json({
            success: true,
            message: "Login successful",
            token,

            user: {
                userId: user.userId,
                name: user.name,
                email: user.email,
                role: user.role,
                profile: user.profile || null,
                isProfileComplete: user.isProfileComplete
            }
        });

    } catch (error) {

        console.error("Login error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};


// ================= GET CURRENT USER =================

export const getMe = async (req, res) => {

    return res.status(200).json({
        success: true,
        user: req.user
    });

};