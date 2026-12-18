// Local stand-in for the EventBridge schedule.
//   npm run release:claims             checks every minute
//   npm run release:claims -- --once   checks once

import { releaseExpiredClaims } from "../jobs/releaseExpiredClaims.js";

const run = async () => {

    try {

        const { released } = await releaseExpiredClaims();

        console.log(
            `${new Date().toLocaleTimeString("en-IN")} · released ${released}`
        );

        return true;

    } catch (error) {

        console.error("Release job error:", error.message);

        return false;
    }
};

const succeeded = await run();

if (process.argv.includes("--once")) {

    process.exitCode = succeeded ? 0 : 1;

} else {

    console.log("Checking for expired claims every minute. Ctrl+C to stop.");

    setInterval(run, 60 * 1000);
}
