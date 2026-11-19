# main.py — DHT22 temperature/humidity readings over HTTP.
#
#   GET /device/readings   -> 200 application/json
#
# A DHT22 cannot be sampled faster than once every 2 seconds, so recent
# readings are served from cache and the age is reported in the payload.

import json
import socket
import time

import dht
import machine
import network

from config import (
    DHT_PIN,
    HTTP_PORT,
    WIFI_BOOT_DELAY_MS,
    WIFI_PASSWORD,
    WIFI_SSID,
)

DHT_MIN_INTERVAL_MS = 2000
WIFI_ATTEMPT_S = 12
WIFI_RETRY_PAUSE_S = 5

MAC = ":".join("%02X" % b for b in machine.unique_id())
BOOT_MS = time.ticks_ms()

_sensor = dht.DHT22(machine.Pin(DHT_PIN))
_wlan = network.WLAN(network.STA_IF)

_last_ok_ms = None
_last_temp = None
_last_humidity = None

_REASONS = {
    200: "OK",
    404: "Not Found",
    405: "Method Not Allowed",
    503: "Service Unavailable",
}


def _sample_sensor():
    """Return (temperature_c, humidity_pct, age_ms), or None on sensor failure."""
    global _last_ok_ms, _last_temp, _last_humidity

    now = time.ticks_ms()
    since_last = None if _last_ok_ms is None else time.ticks_diff(now, _last_ok_ms)
    if since_last is not None and since_last < DHT_MIN_INTERVAL_MS:
        return _last_temp, _last_humidity, since_last

    for _ in range(3):
        try:
            _sensor.measure()
            _last_temp = _sensor.temperature()
            _last_humidity = _sensor.humidity()
            _last_ok_ms = time.ticks_ms()
            return _last_temp, _last_humidity, 0
        except OSError:
            time.sleep_ms(100)

    return None


def _readings():
    body = {
        "device": MAC,
        "sensor": "DHT22",
        "gpio": DHT_PIN,
        "uptime_s": time.ticks_diff(time.ticks_ms(), BOOT_MS) // 1000,
        "wifi_rssi_dbm": _wlan.status("rssi") if _wlan.isconnected() else None,
    }

    sample = _sample_sensor()
    if sample is None:
        body["ok"] = False
        body["error"] = "DHT22 did not respond"
        if _last_ok_ms is not None:
            body["temperature_c"] = _last_temp
            body["humidity_pct"] = _last_humidity
            body["age_ms"] = time.ticks_diff(time.ticks_ms(), _last_ok_ms)
        return 503, body

    temperature, humidity, age_ms = sample
    body["ok"] = True
    body["temperature_c"] = round(temperature, 1)
    body["humidity_pct"] = round(humidity, 1)
    body["age_ms"] = age_ms
    return 200, body


def _send(conn, status, body):
    payload = json.dumps(body).encode()
    head = (
        "HTTP/1.1 %d %s\r\n"
        "Content-Type: application/json\r\n"
        "Content-Length: %d\r\n"
        "Connection: close\r\n"
        "Cache-Control: no-store\r\n"
        "\r\n"
    ) % (status, _REASONS.get(status, "Error"), len(payload))
    conn.send(head.encode())
    conn.send(payload)


def _handle(conn):
    conn.settimeout(5)

    request = b""
    while b"\r\n\r\n" not in request and len(request) < 1024:
        chunk = conn.recv(256)
        if not chunk:
            break
        request += chunk

    if not request:
        return

    try:
        method, target, _ = request.split(b"\r\n", 1)[0].decode().split(" ")
    except ValueError:
        _send(conn, 404, {"ok": False, "error": "malformed request"})
        return

    path = target.split("?", 1)[0]

    if path != "/device/readings":
        _send(conn, 404, {"ok": False, "error": "not found", "path": path})
    elif method != "GET":
        _send(conn, 405, {"ok": False, "error": "only GET is supported"})
    else:
        status, body = _readings()
        _send(conn, status, body)


def _wait_for_ap(timeout_s=40):
    """Scan until WIFI_SSID is visible. The radio is not usable at cold boot
    until a scan actually returns beacons, so this is the real readiness test."""
    target = WIFI_SSID.encode()
    deadline = time.ticks_add(time.ticks_ms(), timeout_s * 1000)
    while time.ticks_diff(deadline, time.ticks_ms()) > 0:
        try:
            aps = _wlan.scan()
        except OSError:
            aps = []
        if any(a[0] == target for a in aps):
            return True
        time.sleep_ms(1000)
    print("wifi: AP not visible after", timeout_s, "s of scanning")
    return False


def _pick_bssid():
    """Strongest visible BSSID for WIFI_SSID, or None."""
    try:
        aps = [a for a in _wlan.scan() if a[0] == WIFI_SSID.encode()]
    except OSError:
        return None
    if not aps:
        return None
    return max(aps, key=lambda a: a[3])[1]


def _connect_once(timeout_s=WIFI_ATTEMPT_S):
    """One association attempt. Returns True once an IP is held."""
    # After a failed association MicroPython's event handler retries
    # esp_wifi_connect() forever, so every later connect() is rejected with
    # "sta is connecting". disconnect() clears that flag; wait for the driver
    # to actually reach idle before configuring it again.
    if _wlan.status() != 1000:
        for _ in range(20):
            try:
                _wlan.disconnect()
            except OSError:
                pass
            if _wlan.status() == 1000:
                break
            time.sleep_ms(500)
        if _wlan.status() != 1000:
            print("wifi: could not settle, status", _wlan.status())
            return False

    bssid = _pick_bssid()
    try:
        if bssid is None:
            _wlan.connect(WIFI_SSID, WIFI_PASSWORD)
        else:
            _wlan.connect(WIFI_SSID, WIFI_PASSWORD, bssid=bssid)
        print("wifi: connecting to", WIFI_SSID)
    except OSError as exc:
        print("wifi: connect error:", exc)
        return False

    for _ in range(timeout_s * 4):
        if _wlan.isconnected():
            print("wifi: ip", _wlan.ifconfig()[0], "rssi", _wlan.status("rssi"))
            return True
        time.sleep_ms(250)

    print("wifi: attempt failed, status", _wlan.status())
    return False


def _ensure_wifi():
    """Block until an IP is held, retrying until the AP lets us in."""
    if _wlan.isconnected():
        return True

    _wlan.active(True)
    time.sleep_ms(WIFI_BOOT_DELAY_MS)
    _wait_for_ap()

    attempts = 0
    while not _connect_once():
        attempts += 1
        print("wifi: retry", attempts, "in", WIFI_RETRY_PAUSE_S, "s")
        time.sleep(WIFI_RETRY_PAUSE_S)
    return True


def run():
    print("device: mac", MAC)
    print("http: starting, wifi boot delay", WIFI_BOOT_DELAY_MS, "ms")
    _ensure_wifi()

    server = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    server.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    server.bind(("0.0.0.0", HTTP_PORT))
    server.listen(2)
    server.settimeout(2)

    print("http: http://%s:%d/device/readings" % (_wlan.ifconfig()[0], HTTP_PORT))

    while True:
        try:
            conn, _ = server.accept()
        except OSError:
            _ensure_wifi()
            continue

        try:
            _handle(conn)
        except Exception as exc:
            print("http: handler error", exc)
        finally:
            conn.close()


run()
