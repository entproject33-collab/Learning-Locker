# Learning Locker — device firmware

MicroPython on the ESP32 D0WD-V3 in the locker. It joins `Tufts_Wireless` and
serves the DHT22 reading over HTTP.

## Hardware

| DHT22 | ESP32 |
|---|---|
| VCC | 3V3 |
| GND | GND |
| DATA | GPIO 4 |

A 10k pull-up from DATA to 3V3 is required. Most DHT22 breakout boards include
it; a bare sensor does not.

## Files on the device

| File | Purpose |
|---|---|
| `boot.py` | Minimal; WiFi is brought up in `main.py` so a failed association can retry without blocking the REPL. |
| `config.py` | SSID, password, DHT pin, HTTP port. **SSIDs are case-sensitive.** |
| `main.py` | Connects WiFi, then serves `GET /device/readings`. |

## Endpoint

```
GET /device/readings
```

```json
{
  "ok": true,
  "temperature_c": 22.8,
  "humidity_pct": 37.3,
  "age_ms": 0,
  "sensor": "DHT22",
  "gpio": 4,
  "device": "E0:8C:FE:F6:0C:C0",
  "uptime_s": 29,
  "wifi_rssi_dbm": -60
}
```

- The DHT22 cannot be sampled faster than 0.5 Hz, so readings come from cache
  and `age_ms` reports their age.
- If the sensor stops answering, the last good values are returned with
  `"ok": false` and HTTP 503.
- Unknown paths return 404; anything other than GET returns 405.

## Deploy

```sh
uvx --from mpremote mpremote connect /dev/cu.usbserial-110 \
  fs cp config.py boot.py main.py :
uvx --from mpremote mpremote connect /dev/cu.usbserial-110 reset
```

## Notes

- The SSID in `config.py` must match exactly, including case
  (`Tufts_Wireless`, not `Tufts_wireless`). A mismatched SSID surfaces as
  `status 201` (`AUTH_FAIL`) rather than "no AP found", which is misleading.
- On a cold boot the radio is not usable until a scan returns beacons;
  `main.py` waits for the SSID to appear before connecting.
- After a failed association the driver retries in a tight loop and rejects
  new `connect()` calls, so `main.py` issues `disconnect()` and waits for idle
  before trying again.
