/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Terminal, 
  Copy, 
  Check, 
  HelpCircle, 
  Cpu, 
  Settings, 
  Download, 
  Layers 
} from 'lucide-react';

export default function CodeGenerator() {
  const [copied, setCopied] = useState(false);
  const [boardType, setBoardType] = useState<'esp8266' | 'esp32'>('esp8266');
  const [ssid, setSsid] = useState('My_Home_WiFi');
  const [password, setPassword] = useState('WiFi_Passcode_123');
  const [serverUrl, setServerUrl] = useState('http://192.168.1.100:3000');
  const [nodeId, setNodeId] = useState('node-basil');

  const esp8266ModelCode = `/**
 * Smart Plant Monitoring & Irrigation Controller Sketch
 * Compatible with NodeMCU ESP8266 / VS Code Arduino Extension
 * 
 * Target: NodeMCU ESP8266 v3 (ESP-12F)
 * Hardware Connections:
 *   - Soil moisture sensor analog signal connected to Analog Pin: A0
 *   - 5V Relay triggering DC water pump connected to Digital Pin: D1
 *   - VCC of Soil Moisture connected to 3.3V Pin
 *   - GND of Soil Moisture connected to GND Pin
 *   - Relay coil trigger pin connected to D1 
 */

#include <ESP8266WiFi.h>
#include <ESP8266HTTPClient.h>
#include <WiFiClient.h>

// Wi-Fi Connection parameters
const char* ssid = "${ssid}";
const char* password = "${password}";

// Cloud Telemetry Target Endpoint
// Point to your computer's local IP running this server in VS Code
const char* serverApiUrl = "${serverUrl}/api/iot/telemetry";

// Target Pin Definitions
const int SOIL_SENSOR_PIN = A0; // Soil Moisture Probe
const int RELAY_PUMP_PIN = D1;  // Relay Trigger pin (D1 is GPIO5)

// System ID configuration
const char* nodeId = "${nodeId}";

void setup() {
  Serial.begin(115200);
  delay(100);
  Serial.println("\\n🌱 Smart IoT Moisture Monitor Booting up...");

  // Setup Outputs
  pinMode(RELAY_PUMP_PIN, OUTPUT);
  digitalWrite(RELAY_PUMP_PIN, LOW); // Start with pump off (Safe startup)

  // Initialize Wireless Node
  WiFi.begin(ssid, password);
  Serial.print("Connecting to wireless network: ");
  Serial.println(ssid);

  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }

  Serial.println("\\n📶 Wi-Fi connected successfully!");
  Serial.print("MCU Local IP: ");
  Serial.println(WiFi.localIP());
}

void loop() {
  if (WiFi.status() == WL_CONNECTED) {
    // 1. Read Soil moisture analog value (10-bit: 0 to 1023)
    int rawSensorValue = analogRead(SOIL_SENSOR_PIN);
    
    // Map raw ADC readings (e.g. 1023 completely dry, 300 completely water merged)
    // Scale mapping values appropriately based on your sensor model!
    int moisturePercentage = map(rawSensorValue, 1023, 250, 0, 100);
    moisturePercentage = constrain(moisturePercentage, 0, 100);

    Serial.print("📡 Telemetry -> Soil Moisture Raw ADC: ");
    Serial.print(rawSensorValue);
    Serial.print(" mapped to: ");
    Serial.print(moisturePercentage);
    Serial.println("%");

    // 2. Open HTTP Client link
    WiFiClient client;
    HTTPClient http;

    Serial.println("🌐 Communicating with IoT Gateway...");
    http.begin(client, serverApiUrl);
    http.addHeader("Content-Type", "application/json");

    // Prepare JSON payload string
    // This perfectly matches the "/api/iot/telemetry" schema on the Backend!
    String jsonPayload = "{\\"node_id\\":\\"" + String(nodeId) + 
                         "\\",\\"moisture\\":" + String(moisturePercentage) + 
                         ",\\"temp\\":26.5" + 
                         ",\\"humidity\\":52" + 
                         ",\\"light\\":750" + 
                         ",\\"tank_level\\":90}";

    // Send HTTP POST 
    int httpResponseCode = http.POST(jsonPayload);

    if (httpResponseCode > 0) {
      String response = http.getString();
      Serial.print("📥 Response status code: ");
      Serial.println(httpResponseCode);
      Serial.print("📥 Response contents: ");
      Serial.println(response);

      // Simple parsing of response payload for automated watering triggers
      // Payload format: {"authorized":true,"pump_state":1,"threshold":40,"manual_override":"auto","polling_ms":5000}
      if (response.indexOf("\\"pump_state\\":1") > -1) {
        Serial.println("💧 Automated/Manual override command: ACTIVATE WATER PUMP");
        digitalWrite(RELAY_PUMP_PIN, HIGH); // Turn RELAY ON
      } else {
        Serial.println("🛑 Automated/Manual override command: SUSPEND WATER PUMP");
        digitalWrite(RELAY_PUMP_PIN, LOW); // Turn RELAY OFF
      }
    } else {
      Serial.print("⚠️ Transmission Failed. Error: ");
      Serial.println(http.errorToString(httpResponseCode).c_str());
    }

    http.end(); // close connection
  } else {
    Serial.println("❌ Wi-Fi Link Disconnected. Re-attempting connection...");
    WiFi.begin(ssid, password);
  }

  // Poll intervals: default to every 5 seconds to reduce network chatter
  delay(5000);
}`;

  const esp32ModelCode = `/**
 * Smart Plant Monitoring & Irrigation Controller Sketch
 * Compatible with ESP32 Boards / VS Code
 * 
 * Hardware Connections:
 *   - Soil moisture sensor analog signal connected to ADC Pin: GPIO 34 (A0 equivalent)
 *   - 5V Relay triggering DC water pump connected to Digital Pin: GPIO 22 (D1 equivalent)
 *   - VCC of Soil Moisture connected to 3.3V
 *   - GND of Soil Moisture connected to GND
 *   - Relay coil trigger pin connected to GPIO 22
 */

#include <WiFi.h>
#include <HTTPClient.h>

// Wi-Fi Connection parameters
const char* ssid = "${ssid}";
const char* password = "${password}";

// Cloud Telemetry Target Endpoint
const char* serverApiUrl = "${serverUrl}/api/iot/telemetry";

// Target Pin Definitions
const int SOIL_SENSOR_PIN = 34; // GPIO34 (ADC1 CH6)
const int RELAY_PUMP_PIN = 22;  // GPIO22

// System ID configuration
const char* nodeId = "${nodeId}";

void setup() {
  Serial.begin(115200);
  delay(100);
  Serial.println("\\n🌱 Smart ESP32 Soil Sensor Monitoring System...");

  // Setup Outputs
  pinMode(RELAY_PUMP_PIN, OUTPUT);
  digitalWrite(RELAY_PUMP_PIN, LOW); // Start with pump off

  // Initialize Wireless Node
  WiFi.begin(ssid, password);
  Serial.print("Connecting to Wi-Fi: ");
  Serial.println(ssid);

  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }

  Serial.println("\\n📶 Wi-Fi connected successfully!");
  Serial.print("ESP32 Local IP: ");
  Serial.println(WiFi.localIP());
}

void loop() {
  if (WiFi.status() == WL_CONNECTED) {
    // 1. Read Soil moisture analog value (ESP32 is 12-bit, ADC 0 to 4095)
    int rawSensorValue = analogRead(SOIL_SENSOR_PIN);
    
    // Map raw 12-bit ADC readings (e.g., 4095 dry, ~1200 submerged)
    int moisturePercentage = map(rawSensorValue, 4095, 1200, 0, 100);
    moisturePercentage = constrain(moisturePercentage, 0, 100);

    Serial.print("📡 Telemetry -> Soil Moisture ADC: ");
    Serial.print(rawSensorValue);
    Serial.print(" mapped to: ");
    Serial.print(moisturePercentage);
    Serial.println("%");

    // 2. Open HTTP Client
    HTTPClient http;
    WiFiClient client;

    Serial.println("🌐 Transmitting payload...");
    http.begin(client, serverApiUrl);
    http.addHeader("Content-Type", "application/json");

    // Prepare JSON payload string
    String jsonPayload = "{\\"node_id\\":\\"" + String(nodeId) + 
                         "\\",\\"moisture\\":" + String(moisturePercentage) + 
                         ",\\"temp\\":24.8" + 
                         ",\\"humidity\\":58" + 
                         ",\\"light\\":500" + 
                         ",\\"tank_level\\":85}";

    // Send HTTP POST 
    int httpResponseCode = http.POST(jsonPayload);

    if (httpResponseCode > 0) {
      String response = http.getString();
      Serial.print("📥 Response status code: ");
      Serial.println(httpResponseCode);
      Serial.print("📥 Response content: ");
      Serial.println(response);

      if (response.indexOf("\\"pump_state\\":1") > -1) {
        Serial.println("💧 Water Relay Command: ACTIVATE VALVE");
        digitalWrite(RELAY_PUMP_PIN, HIGH); // Turn RELAY ON
      } else {
        Serial.println("🛑 Water Relay Command: SUSPEND VALVE");
        digitalWrite(RELAY_PUMP_PIN, LOW); // Turn RELAY OFF
      }
    } else {
      Serial.print("⚠️ Transmission Failed. Error: ");
      Serial.println(http.errorToString(httpResponseCode).c_str());
    }

    http.end(); // close connection
  } else {
    Serial.println("❌ Link Broken. Re-attempting Wi-Fi connect...");
    WiFi.begin(ssid, password);
  }

  delay(5000);
}`;

  const currentCode = boardType === 'esp8266' ? esp8266ModelCode : esp32ModelCode;

  const handleCopy = () => {
    navigator.clipboard.writeText(currentCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadFile = () => {
    const blob = new Blob([currentCode], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `smart_watering_esp_${boardType === 'esp8266' ? '8266' : '32'}.ino`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="code-generator-section">
      {/* Parameter Selection panel */}
      <div className="lg:col-span-4 space-y-6" id="code-config-form">
        <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl">
          <h3 className="text-base font-display font-medium text-white flex items-center gap-2 mb-4">
            <Settings className="w-4 h-4 text-emerald-400" />
            Hardware Configuration parameters
          </h3>

          <div className="space-y-4">
            {/* Target Board Type */}
            <div>
              <label id="lbl-board-type" className="block text-xs font-mono text-slate-400 uppercase tracking-widest mb-1.5">
                Target SoC Board
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  id="tab-mcu-esp8266"
                  onClick={() => setBoardType('esp8266')}
                  className={`py-2 px-3 rounded-lg border font-mono text-xs text-center transition-all ${
                    boardType === 'esp8266'
                      ? 'bg-emerald-600 text-white border-emerald-500'
                      : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                  }`}
                >
                  ESP8266 NodeMCU
                </button>
                <button
                  id="tab-mcu-esp32"
                  onClick={() => setBoardType('esp32')}
                  className={`py-2 px-3 rounded-lg border font-mono text-xs text-center transition-all ${
                    boardType === 'esp32'
                      ? 'bg-emerald-600 text-white border-emerald-500'
                      : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                  }`}
                >
                  ESP32 standard
                </button>
              </div>
            </div>

            {/* Target Plant Node */}
            <div>
              <label id="lbl-target-node" className="block text-xs font-mono text-slate-400 uppercase tracking-widest mb-1.5">
                Active Node Identifier (ID)
              </label>
              <select
                id="select-node-id"
                value={nodeId}
                onChange={(e) => setNodeId(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 mt-1 font-mono focus:outline-none focus:border-emerald-500"
              >
                <option value="node-basil">Sweet Italian Basil (node-basil)</option>
                <option value="node-chili">Siam Red Chili Pepper (node-chili)</option>
                <option value="node-monstera">Swiss Cheese Fern (node-monstera)</option>
              </select>
            </div>

            {/* WiFi SSID */}
            <div>
              <label id="lbl-wifi-ssid" className="block text-xs font-mono text-slate-400 uppercase tracking-widest mb-1">
                Your Wi-Fi SSID (Name)
              </label>
              <input
                id="input-wifi-ssid"
                type="text"
                value={ssid}
                onChange={(e) => setSsid(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 font-mono focus:outline-none focus:border-emerald-500"
              />
            </div>

            {/* WiFi Password */}
            <div>
              <label id="lbl-wifi-pass" className="block text-xs font-mono text-slate-400 uppercase tracking-widest mb-1">
                Wi-Fi Password
              </label>
              <input
                id="input-wifi-pass"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 font-mono focus:outline-none focus:border-emerald-500"
              />
            </div>

            {/* Server endpoint URL */}
            <div>
              <label id="lbl-api-url" className="block text-xs font-mono text-slate-400 uppercase tracking-widest mb-1">
                Your Laptop Server IP Endpoint
              </label>
              <input
                id="input-api-url"
                type="text"
                value={serverUrl}
                onChange={(e) => setServerUrl(e.target.value)}
                placeholder="http://192.168.1.100:3000"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 font-mono focus:outline-none focus:border-emerald-500"
              />
              <span className="text-[10px] text-slate-500 block mt-1 leading-normal">
                E.g. find your local IPv4 in cmd/terminal by typing <code>ipconfig</code> or <code>ifconfig</code>, then add port 3000.
              </span>
            </div>
          </div>
        </div>

        {/* Installation tutorials */}
        <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl">
          <h3 className="text-base font-display font-medium text-white flex items-center gap-2 mb-4">
            <HelpCircle className="w-4 h-4 text-emerald-400" />
            Wiring & Setup Guide
          </h3>
          <div className="space-y-4 text-sm text-slate-400">
            <div>
              <h4 className="text-slate-200 font-semibold text-xs flex items-center gap-1.5">
                <span className="w-4 h-4 bg-emerald-950 text-emerald-400 border border-emerald-500/30 rounded-full flex items-center justify-center text-[10px] font-mono">1</span>
                Connect the Electronics
              </h4>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Connect the Analog Soil sensors VCC to 3V3, GND to GND, and Signal pin to <b>A0 (on ESP8266)</b>. Next, connect <b>Relay signal D1</b> to trigger your water pump solenoid on / off.
              </p>
            </div>
            <div>
              <h4 className="text-slate-200 font-semibold text-xs flex items-center gap-1.5">
                <span className="w-4 h-4 bg-emerald-950 text-emerald-400 border border-emerald-500/30 rounded-full flex items-center justify-center text-[10px] font-mono">2</span>
                Flash Code in VS Code or Arduino IDE
              </h4>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Install <b>ESP8266 Board core</b> in File &gt; Preferences &gt; Board Managers. Add the default libraries and click <b>Upload</b> to burn the firmware compiler to chip!
              </p>
            </div>
            <div>
              <h4 className="text-slate-200 font-semibold text-xs flex items-center gap-1.5">
                <span className="w-4 h-4 bg-emerald-950 text-emerald-400 border border-emerald-500/30 rounded-full flex items-center justify-center text-[10px] font-mono">3</span>
                Physical Synchronization
              </h4>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                As soon as the physical ESP8266 powers on, it will automatically register itself to this dashboard program and start piping real hardware telemetry to your screen!
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Code Editor Preview panel */}
      <div className="lg:col-span-8 flex flex-col h-[650px] bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden" id="code-editor-panel">
        <div className="bg-slate-900 px-4 py-3 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-emerald-400" />
            <span className="text-xs font-mono font-medium text-slate-300">
              smart_watering_sketch.ino - ({boardType === 'esp8266' ? 'NodeMCU ESP8266' : 'ESP32 standard'})
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              id="copy-to-clipboard-btn"
              onClick={handleCopy}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-mono flex items-center gap-1.5 transition-all border border-slate-700"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy SKU Code
                </>
              )}
            </button>
            <button
              id="download-ino-btn"
              onClick={downloadFile}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-mono flex items-center gap-1.5 transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              Download .ino
            </button>
          </div>
        </div>

        {/* Scrollable syntax styled code view */}
        <div className="flex-1 overflow-auto p-6 font-mono text-xs text-emerald-400 leading-relaxed bg-[#020617] h-full" id="code-editor-viewport">
          <pre className="whitespace-pre">{currentCode}</pre>
        </div>
      </div>
    </div>
  );
}
