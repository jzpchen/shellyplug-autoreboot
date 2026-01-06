/**
 * Shelly Auto-Rebooter Script (mJS)
 * 
 * Monitors internet connectivity by fetching a public URL.
 * If the check fails multiple times, it power cycles the plug.
 */

let CONFIG = {
    // List of reliable URLs to check. Only failing ALL of them counts as an outage.
    urls: [
        "http://connectivitycheck.gstatic.com/generate_204",
        "http://neverssl.com",
        "http://clients3.google.com/generate_204"
    ],

    // Set this to true to force failures and trigger a reboot test
    testMode: false,

    // How often to check (milliseconds)
    pingInterval: 60 * 1000,

    // Number of consecutive failures before rebooting
    failThreshold: 3,

    // Time to stay powered off during reboot (seconds)
    // 20 seconds is enough to drain capacitors and ensure a cold boot.
    rebootDelay: 20,

    // Time to wait after reboot before resuming checks (milliseconds)
    // 15 minutes is usually enough for a 5G gateway to sync.
    postRebootDelay: 15 * 60 * 1000,

    // If reboots fail multiple times, increase the wait (back-off)
    // to avoid excessive power cycling during a real ISP outage.
    // The script will continue this cycle indefinitely until internet is restored.
    maxFastReboots: 3,
    longWaitDelay: 60 * 60 * 1000, // 1 hour
};

let fails = 0;
let rebootCount = 0;
let isRebooting = false;

let currentUrlIndex = 0;

function checkInternet() {
    if (isRebooting) return;

    if (CONFIG.testMode) {
        print("TEST MODE: Simulating failure...");
        handleResult(null, -114, "Test Mode Active");
        return;
    }

    currentUrlIndex = 0;
    tryNextUrl();
}

function tryNextUrl() {
    let url = CONFIG.urls[currentUrlIndex];
    print("Checking internet connectivity via: " + url);
    Shelly.call("HTTP.GET", { url: url, timeout: 10 }, handleResult);
}

function handleResult(res, error_code, error_msg) {
    // Error -13 is "Unsupported encoding".
    let isEncodingError = (error_msg && String(error_msg).indexOf("-13") !== -1);
    let success = (error_code === 0 && res && (res.code === 200 || res.code === 204)) || (isEncodingError && !CONFIG.testMode);

    if (success) {
        print("Internet OK");
        fails = 0;
    } else {
        print("Check failed for " + CONFIG.urls[currentUrlIndex]);

        // If we have more URLs to try, try them before calling it a failure
        if (currentUrlIndex < CONFIG.urls.length - 1 && !CONFIG.testMode) {
            currentUrlIndex++;
            tryNextUrl();
            return;
        }

        // All URLs failed (or we are in test mode)
        fails++;
        let code = res ? res.code : "N/A";
        print("Internet check failed (" + fails + "/" + CONFIG.failThreshold + ")");
        if (fails >= CONFIG.failThreshold) {
            reboot();
        }
    }
}

function reboot() {
    rebootCount++;
    print("Action: Internet restoration required. Total reboots since start: " + rebootCount);
    isRebooting = true;
    fails = 0;

    // Determine cooldown period
    let currentCooldown = CONFIG.postRebootDelay;
    if (rebootCount >= CONFIG.maxFastReboots) {
        print("Warning: Multiple reboots failed. Entering long cooldown (1 hour) to save hardware.");
        currentCooldown = CONFIG.longWaitDelay;
        rebootCount = 0; // Reset counter for the next cycle
    }

    // Turn off, then back on after delay using toggle_after
    Shelly.call("Switch.Set", { id: 0, on: false, toggle_after: CONFIG.rebootDelay }, function (res, err, msg) {
        if (err !== 0) {
            print("Error triggering switch: " + msg);
            isRebooting = false;
            return;
        }

        print("Switch toggled. Cooldown period: " + (currentCooldown / 60000) + " minutes.");

        // Set a timer to resume checks after cooldown
        Timer.set(currentCooldown, false, function () {
            print("Cooldown finished. Resuming monitoring.");
            isRebooting = false;
        });
    });
}

// Start the periodic check
Timer.set(CONFIG.pingInterval, true, checkInternet);

print("Shelly Auto-Rebooter script initialized.");
print("URLs to check: " + CONFIG.urls.length);
print("Check Interval: " + (CONFIG.pingInterval / 1000) + "s");
print("Test Mode: " + (CONFIG.testMode ? "ENABLED (Will simulate failures)" : "disabled (Normal operation)"));

// Run the first check immediately
checkInternet();
