import { releaseExpiredClaims } from "./jobs/releaseExpiredClaims.js";

// Started every minute by an EventBridge rule.
export const handler = () => releaseExpiredClaims();
