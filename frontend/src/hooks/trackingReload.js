// Keep a short-lived handoff on this history entry only. Never store GPS coordinates.
const navigation = performance.getEntriesByType("navigation")[0];
let saved = null;
try {
    const entry = sessionStorage.getItem("trackingReload");
    sessionStorage.removeItem("trackingReload");
    if (navigation?.type === "reload") saved = JSON.parse(entry);
} catch {
    // Storage may be disabled.
}
let activeSession = null;

export function reloadJourney(userId) {
    return saved && saved.path === location.pathname && saved.userId === userId && Date.now() - saved.time < 45000
        ? saved : null;
}

export function rememberSession(trackingId, sessionId) {
    activeSession = { trackingId, sessionId };
}

export function forgetSession(sessionId) {
    if (activeSession?.sessionId === sessionId) activeSession = null;
}

export function takeSession(trackingId, userId) {
    const previous = reloadJourney(userId);
    saved = null;
    return previous?.trackingId === trackingId ? previous.sessionId : null;
}

export function saveJourney(userId, trackingId) {
    const sessionId = activeSession?.trackingId === trackingId ? activeSession.sessionId : null;
    try {
        sessionStorage.setItem("trackingReload", JSON.stringify({
            userId, trackingId, sessionId, time: Date.now(), path: location.pathname
        }));
    } catch {
        // The user can still restart sharing manually.
    }
}
