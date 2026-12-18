import crypto from "node:crypto";
import bcrypt from "bcryptjs";

import {
    GetCommand,
    UpdateCommand
} from "@aws-sdk/lib-dynamodb";

import docClient from "../config/dynamodb.js";
import sendEmail, { isEmailConfigured } from "../utils/sendEmail.js";

const USERS_TABLE = process.env.USERS_TABLE;

const hashToken = (token) => {
    return crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");
};


// ================= FORGOT PASSWORD =================

export const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body || {};

        if (
            typeof email !== "string" ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
        ) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid email"
            });
        }

        // Checked before any account lookup, so it reveals nothing.
        if (!isEmailConfigured()) {
            return res.status(503).json({
                success: false,
                message: "Password reset by email is currently unavailable"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        if (normalizedEmail.length > 254) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid email"
            });
        }

        const resetUrl = new URL(
            "/",
            process.env.FRONTEND_URL
        );
        resetUrl.searchParams.set("reset-password", "1");

        const successResponse = {
            success: true,
            message:
                "If an account exists with this email, a password reset link will be sent."
        };

        // Find user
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

        // Avoid revealing whether an account exists
        if (!user) {
            return res.status(200).json(successResponse);
        }

        // Generate secure random token
        const resetToken = crypto
            .randomBytes(32)
            .toString("hex");

        const hashedToken = hashToken(resetToken);

        // Expire after 15 minutes
        const resetTokenExpiry = Date.now() + 15 * 60 * 1000;

        // Store hashed token in DynamoDB
        await docClient.send(
            new UpdateCommand({
                TableName: USERS_TABLE,

                Key: {
                    email: normalizedEmail
                },

                UpdateExpression:
                    "SET resetPasswordToken = :token, resetPasswordExpires = :expires",

                ConditionExpression: "userId = :userId",

                ExpressionAttributeValues: {
                    ":token": hashedToken,
                    ":expires": resetTokenExpiry,
                    ":userId": user.userId
                }
            })
        );

        // Create frontend reset link
        resetUrl.hash = new URLSearchParams({
            token: resetToken,
            email: normalizedEmail
        }).toString();
        const htmlResetUrl = resetUrl.href.replace(/&/g, "&amp;");

        // Send email
        try {
            await sendEmail({
                email: normalizedEmail,

                subject: "Reset Your Password | Blanket Run",

                text: `Reset your Blanket Run password using this link within 15 minutes: ${resetUrl.href}`,

                html: `
                    <div style="
                        font-family: Arial, sans-serif;
                        background-color: #faf8f2;
                        padding: 35px 15px;
                    ">

                        <div style="
                            max-width: 550px;
                            margin: auto;
                            background: white;
                            border-radius: 16px;
                            overflow: hidden;
                        ">

                            <div style="
                                background: #064e3b;
                                padding: 24px;
                                text-align: center;
                                color: white;
                            ">

                                <h1 style="margin: 0;">
                                    Blanket Run
                                </h1>

                                <p>Share Warmth. Deliver Hope.</p>

                            </div>

                            <div style="padding: 32px;">

                                <h2 style="color: #064e3b;">
                                    Reset Your Password
                                </h2>

                                <p>Hello,</p>

                                <p>
                                    We received a request to reset
                                    your Blanket Run password.
                                </p>

                                <p>
                                    Click the button below to create
                                    a new password.
                                </p>

                                <div style="
                                    text-align: center;
                                    margin: 32px 0;
                                ">

                                    <a
                                        href="${htmlResetUrl}"
                                        style="
                                            background: #064e3b;
                                            color: white;
                                            text-decoration: none;
                                            padding: 14px 28px;
                                            border-radius: 8px;
                                            font-weight: bold;
                                            display: inline-block;
                                        "
                                    >
                                        Reset Password
                                    </a>

                                </div>

                                <p style="color: #dc2626;">
                                    This link expires in 15 minutes.
                                </p>

                                <p style="
                                    color: #6b7280;
                                    font-size: 14px;
                                ">
                                    If you did not request a password
                                    reset, you can safely ignore this email.
                                </p>

                                <p>
                                    Regards,<br/>
                                    Team Blanket Run
                                </p>

                            </div>

                        </div>

                    </div>
                `
            });

        } catch (mailError) {
            console.error(
                "Password reset email failed:",
                mailError.code || mailError.name
            );

            try {
                await docClient.send(
                    new UpdateCommand({
                        TableName: USERS_TABLE,
                        Key: {
                            email: normalizedEmail
                        },
                        UpdateExpression:
                            "REMOVE resetPasswordToken, resetPasswordExpires",
                        ConditionExpression:
                            "resetPasswordToken = :token AND userId = :userId",
                        ExpressionAttributeValues: {
                            ":token": hashedToken,
                            ":userId": user.userId
                        }
                    })
                );
            } catch (cleanupError) {
                console.error(
                    "Failed to clear unsent password reset token:",
                    cleanupError.name
                );
            }
        }

        return res.status(200).json(successResponse);

    } catch (error) {

        console.error("Forgot password error:", error.name);

        return res.status(500).json({
            success: false,
            message: "Unable to process request"
        });
    }
};


// ================= RESET PASSWORD =================

export const resetPassword = async (req, res) => {
    try {
        const {
            email,
            token,
            password,
            confirmPassword
        } = req.body || {};

        if (
            typeof email !== "string" ||
            !email.trim() ||
            typeof token !== "string" ||
            !/^[a-f0-9]{64}$/.test(token) ||
            typeof password !== "string" ||
            typeof confirmPassword !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid request or missing fields"
            });
        }

        if (
            !password.trim() ||
            password.length < 8 ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Password must have at least 8 characters and at most 72 bytes"
            });
        }

        if (password !== confirmPassword) {
            return res.status(400).json({
                success: false,
                message: "Passwords do not match"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const hashedToken = hashToken(token);

        // Find user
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
            user.resetPasswordToken !== hashedToken ||
            !user.resetPasswordExpires ||
            user.resetPasswordExpires <= Date.now()
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid or expired reset link"
            });
        }

        // Hash new password
        const hashedPassword = await bcrypt.hash(password, 12);

        // Update password and invalidate reset token
        await docClient.send(
            new UpdateCommand({
                TableName: USERS_TABLE,

                Key: {
                    email: normalizedEmail
                },

                UpdateExpression: `
                    SET passwordHash = :password,
                        updatedAt = :updatedAt,
                        tokenVersion = if_not_exists(tokenVersion, :zero) + :one
                    REMOVE resetPasswordToken, resetPasswordExpires
                `,

                ConditionExpression:
                    "resetPasswordToken = :token AND resetPasswordExpires > :now AND userId = :userId",

                ExpressionAttributeValues: {
                    ":password": hashedPassword,
                    ":updatedAt": new Date().toISOString(),
                    ":token": hashedToken,
                    ":now": Date.now(),
                    ":userId": user.userId,
                    ":zero": 0,
                    ":one": 1
                }
            })
        );

        return res.status(200).json({
            success: true,
            message: "Password reset successfully. Please login."
        });

    } catch (error) {

        if (error.name === "ConditionalCheckFailedException") {
            return res.status(400).json({
                success: false,
                message: "Invalid or expired reset link"
            });
        }

        console.error("Reset password error:", error.name);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};