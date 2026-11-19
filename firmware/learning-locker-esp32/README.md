> **Note:** the files directly under `firmware/` (`README.md`, `boot.py`, `config.py`, `main.py`) are a separate MicroPython DHT22 project. They are not used by this controller and were left untouched.

# Learning Locker ESP32 controller

Starter firmware for the ESP32-D0WD-V3 lock controller.

## This board

- **Chip:** ESP32-D0WD-V3, 4 MB flash
- **Wi-Fi station MAC:** `E0:8C:FE:F6:0C:C0`
- **Port during flashing:** `/dev/cu.usbserial-110`

If campus Wi-Fi requires MAC registration, register the **station MAC** above.
The board needs a **2.4 GHz** network. It supports open or WPA2-PSK networks;
it cannot complete WPA2-Enterprise or a browser captive-portal login. If the
campus network isolates wireless clients, the laptop cannot reach the board
even after registration — use a phone hotspot or travel router for the demo.

## First boot

1. Connect to Wi-Fi **Learning-Locker-Setup** with the password from `secrets.h`.
2. Open `http://192.168.4.1` if the captive portal does not open automatically.
3. Choose your 2.4 GHz Wi-Fi network and enter its password.
4. The board joins that network and advertises `http://locker.local`.

The setup AP is only for provisioning. The board joins your real Wi-Fi for the app.

The board also tries `Tufts_Wireless` automatically on every boot before falling
back to the setup AP.

## API

All endpoints require `Authorization: Bearer <DEVICE_SECRET>`:

- `POST /lock`
- `POST /unlock` with optional `{"unlockSeconds": 8}`
- `GET /status`

The local status page at `/` does not require the secret.

## Cloud relay

Set `CLOUD_URL` and `DEVICE_ID` in `secrets.h` to let a hosted app control the
board without inbound access to the campus network:

```c
#define CLOUD_URL "https://your-app.vercel.app"
#define DEVICE_ID "locker-1"
```

The board polls `POST <CLOUD_URL>/api/locker/device/poll` every 3 seconds over
HTTPS, executes the returned `lock`/`unlock` command, and reports the result to
`POST <CLOUD_URL>/api/locker/device/ack`. Failed polls back off to 15 seconds.
Leave `CLOUD_URL` empty to use only the local HTTP API.

TLS uses the Google Trust Services Root R1 certificate in `cloud_ca.h`, which
covers Vercel's `*.vercel.app` certificates. If the relay moves to another
domain or CA, replace that certificate.

## Build and flash

TLS needs the `huge_app` partition scheme on a 4 MB board:

```bash
arduino-cli compile --fqbn esp32:esp32:esp32:PartitionScheme=huge_app .
arduino-cli upload -p /dev/cu.usbserial-110 \
  -b "esp32:esp32:esp32:PartitionScheme=huge_app,UploadSpeed=115200" .
```

`UploadSpeed=115200` is reliable on this board; higher speeds may fail.

## Default wiring

| Function | ESP32 pin | Notes |
| --- | --- | --- |
| Relay IN | GPIO 26 | Relay module input; active HIGH by default |
| Status LED | GPIO 2 | Onboard LED |
| Phone microswitch | GPIO 25 | COM to GND, NO to GPIO 25; internal pull-up; LOW = phone present |
| Manual release (optional) | GPIO 27 | Button to GND; hold 3s; set `MANUAL_RELEASE_PIN = 27` |

## Phone sensor

The current build uses a microswitch on GPIO 25:

- **COM → GND**
- **NO → GPIO 25**
- Internal pull-up; no resistor needed.
- **LOW = phone present.**

Mount it so the phone presses the lever. The board reports `phonePresent`
through `/status`, the cloud poll/ack, and the website. It refuses to lock when
the switch is open.

## Solenoid / relay wiring

- Use a **fail-secure** solenoid lock: de-energized = locked.
- Use a 12V supply rated for the solenoid, with a fuse.
- Switch the solenoid with a relay module or a logic-level MOSFET.
- Put a flyback diode across the solenoid (cathode to +12V).
- Common ground between the ESP32 and the driver if required by the module.
- The relay is de-energized on boot and on Wi-Fi loss. A physical emergency
  release is still mandatory.

## Local app

In the repo root, `.env.local` should contain:

```env
QUIZ_MOCK=1
LOCKER_SESSION_SECRET=<random>
LOCKER_DEVICE_URL=http://locker.local
LOCKER_DEVICE_SECRET=<same as DEVICE_SECRET>
```

If `locker.local` does not resolve, use the board's IP address instead. With
`LOCKER_DEVICE_URL` set, the local app controls the board directly and does not
need KV. The hosted app uses the cloud relay and ignores `LOCKER_DEVICE_URL`.
