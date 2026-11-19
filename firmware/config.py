# config.py — settings shared by boot.py and main.py.
#
# Board: ESP32-D0WD-V3, MicroPython v1.29.0 (ESP32_GENERIC)
#
# DHT22 wiring:
#   VCC  -> 3V3
#   GND  -> GND
#   DATA -> GPIO 4   (change DHT_PIN if you wired it elsewhere)
# A 10k pull-up from DATA to 3V3 is required; most DHT22 breakout boards
# already include it.

WIFI_SSID = "Tufts_Wireless"
WIFI_PASSWORD = ""          # open network, so no key

DHT_PIN = 4
HTTP_PORT = 80

# Delay before the first association attempt. main.py also scans until the
# SSID is actually visible, which is the real readiness gate after a cold boot.
WIFI_BOOT_DELAY_MS = 5000
