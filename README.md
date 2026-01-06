# Shelly Plug US Gen4 - Internet Auto-Rebooter

This repository contains a custom mJS script for the **Shelly Plug US Gen4** designed to act as an automated watchdog for network devices (like a T-Mobile 5G Home Internet gateway).

## How it Works

The script monitors internet connectivity by performing periodic HTTP requests to several highly available endpoints (Google, Gstatic, NeverSSL). If the internet is detected as down for a set number of consecutive checks, the Shelly Plug will power cycle the connected device.

### Key Features
- **Triple-URL Redundancy**: Checks multiple global endpoints to avoid false positives.
- **Fail Threshold**: Only reboots after multiple failed pings (default: 3 minutes of outage).
- **Cold Boot Delay**: Stays powered off for 20 seconds to ensure a full hardware reset.
- **Staggered Cooldown**: 
    - **Fast Phase**: 15-minute wait after a reboot to allow the gateway to stabilize.
    - **Slow Phase (Back-off)**: If reboots fail 3 times in a row, it enters a 1-hour cooldown to protect hardware during long ISP outages.

## Setup Instructions

1.  **Connect to Shelly**: Access your Shelly Plug's web interface via its IP address.
2.  **Add Script**: Go to the **Scripts** section and click **Create Script**.
3.  **Paste Code**: Copy the contents of `auto_reboot.js` into the editor.
4.  **Configure**:
    - Ensure `testMode: false` for normal operation.
    - Set **Run on startup** to **ON** (Blue) in the Shelly UI.
5.  **Save & Start**: Click Save and then the Play button.

## Verification

You can test the reboot logic by setting `testMode: true` in the configuration section of the script. The script will simulate internet failures and trigger a reboot sequence as logged in the Shelly console.

---
*Created for use with Shelly Gen4 devices.*
