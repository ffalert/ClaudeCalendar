#!/usr/bin/env bash
set -euo pipefail

# SmartCal Raspberry Pi 5 Kiosk Setup
# Run this on the Pi after installing Raspberry Pi OS (64-bit)

echo "=== SmartCal Pi Kiosk Setup ==="

# Prompt for Mac IP
read -p "Enter your Mac's local IP address (e.g. 192.168.1.100): " MAC_IP
SMARTCAL_URL="http://${MAC_IP}:3000"

echo "SmartCal URL: $SMARTCAL_URL"

# Install dependencies
echo "Installing dependencies..."
sudo apt-get update
sudo apt-get install -y \
    chromium-browser \
    unclutter \
    xdotool \
    x11-xserver-utils

# Disable screen blanking
echo "Configuring display..."
sudo raspi-config nonint do_blanking 1 2>/dev/null || true

# Create autostart directory
mkdir -p ~/.config/autostart

# Create kiosk autostart entry
cat > ~/.config/autostart/smartcal-kiosk.desktop << EOF
[Desktop Entry]
Type=Application
Name=SmartCal Kiosk
Exec=/home/$USER/smartcal-kiosk.sh
X-GNOME-Autostart-enabled=true
EOF

# Create kiosk launch script
cat > ~/smartcal-kiosk.sh << 'KIOSK_SCRIPT'
#!/bin/bash

# Wait for desktop to fully load
sleep 5

# Disable screen saver and power management
xset s off
xset -dpms
xset s noblank

# Hide mouse cursor after 3 seconds of inactivity
unclutter -idle 3 -root &

# Launch Chromium in kiosk mode
chromium-browser \
    --kiosk \
    --noerrdialogs \
    --disable-infobars \
    --disable-session-crashed-bubble \
    --disable-translate \
    --no-first-run \
    --start-fullscreen \
    --autoplay-policy=no-user-gesture-required \
    --use-fake-ui-for-media-stream \
    --enable-features=WebRTCPipeWireCapturer \
    --check-for-update-interval=31536000 \
    SMARTCAL_URL_PLACEHOLDER
KIOSK_SCRIPT

# Replace placeholder with actual URL
sed -i "s|SMARTCAL_URL_PLACEHOLDER|${SMARTCAL_URL}|g" ~/smartcal-kiosk.sh
chmod +x ~/smartcal-kiosk.sh

# Create a refresh cron job (reload page every 6 hours to prevent memory leaks)
(crontab -l 2>/dev/null; echo "0 */6 * * * DISPLAY=:0 xdotool key F5") | crontab -

echo ""
echo "=== Pi Kiosk Setup Complete ==="
echo ""
echo "The kiosk will auto-start on boot."
echo "To test now: ~/smartcal-kiosk.sh"
echo "To exit kiosk: Alt+F4 or SSH in and kill chromium"
echo ""
echo "Make sure SmartCal is running on your Mac at $SMARTCAL_URL"
