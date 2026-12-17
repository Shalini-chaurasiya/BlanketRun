import { ITEMS } from "../../constants/items.js";

// Same rules as backend/controllers/needController.js
export const MAX_QTY = 1000;

export const URGENCIES = [
    { key: "high", label: "High", hint: "Needed tonight" },
    { key: "medium", label: "Medium", hint: "Next day or two" },
    { key: "low", label: "Low", hint: "When possible" }
];

export const itemLabel = (key) =>
    ITEMS.find((item) => item.key === key)?.label || key;

// "blankets" -> "blankets", but 1 -> "blanket"
export const itemWord = (key, count) => {
    const singular = ITEMS.find((item) => item.key === key)?.singular || key;
    return count === 1 ? singular : `${singular}s`;
};

// Today's date in India as YYYY-MM-DD (min for the deadline input)
export const todayIST = () =>
    new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

// "2026-12-19" -> "19 Dec"
export const formatDeadline = (value) => {
    if (!value) return "";

    return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short"
    });
};

// Whole number from 1 to MAX_QTY, typed as a string in an input
export const isValidQtyInput = (value) =>
    /^\d+$/.test(String(value).trim()) &&
    Number(value) >= 1 &&
    Number(value) <= MAX_QTY;
