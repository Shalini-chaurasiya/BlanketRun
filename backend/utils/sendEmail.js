import "dotenv/config";
import nodemailer from "nodemailer";

let transporter;

export const isEmailConfigured = () =>
    ["SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASS"].every(
        (name) => process.env[name]?.trim()
    );

const getTransporter = () => {
    const host = process.env.SMTP_HOST?.trim();
    const port = Number(process.env.SMTP_PORT);
    const user = process.env.SMTP_USER?.trim();
    const pass = process.env.SMTP_PASS;
    const isGmail = host?.toLowerCase() === "smtp.gmail.com";
    const normalizedPass = isGmail ? pass?.replace(/\s/g, "") : pass;

    if (
        !host ||
        !Number.isInteger(port) ||
        port < 1 ||
        port > 65535 ||
        !user ||
        !normalizedPass
    ) {
        throw new Error("SMTP configuration is incomplete or invalid");
    }

    if (!transporter) {
        transporter = nodemailer.createTransport({
            host,
            port,
            secure: port === 465,
            requireTLS: port !== 465,
            auth: {
                user,
                pass: normalizedPass
            }
        });
    }

    return transporter;
};

const sendEmail = async ({ email, subject, html, text }) => {
    return getTransporter().sendMail({
        from: `"Blanket Run" <${process.env.SMTP_USER.trim()}>`,
        to: email,
        subject,
        html,
        text
    });
};

export default sendEmail;