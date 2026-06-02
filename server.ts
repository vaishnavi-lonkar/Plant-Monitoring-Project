/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import { PlantNode, TelemetryRecord, AlertLog, Message } from './src/types.js';

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;
const DB_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DB_DIR, 'iot_db.json');

// Initialize GoogleGenAI client (safe to let key be optional; fail gracefully when calling model)
let ai: GoogleGenAI | null = null;
if (process.env.GEMINI_API_KEY) {
  ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Ensure database directory exists
if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

interface DBStructure {
  nodes: PlantNode[];
  telemetry: TelemetryRecord[];
  alerts: AlertLog[];
}

const DEFAULT_NODES: PlantNode[] = [
  {
    id: 'node-chili',
    name: 'Siam Red Chili Pepper',
    species: 'Capsicum annuum',
    threshold: 35,
    currentMoisture: 42,
    currentTemp: 28.5,
    currentHumidity: 55,
    currentLight: 850,
    npk: { n: 120, p: 90, k: 140 },
    pumpActive: false,
    manualOverride: 'auto',
    waterTankLevel: 85,
    espStatus: 'online',
    lastSeen: new Date().toISOString(),
  },
  {
    id: 'node-monstera',
    name: 'Swiss Cheese Fern',
    species: 'Monstera adansonii',
    threshold: 45,
    currentMoisture: 52,
    currentTemp: 22.1,
    currentHumidity: 68,
    currentLight: 420,
    npk: { n: 80, p: 40, k: 90 },
    pumpActive: false,
    manualOverride: 'auto',
    waterTankLevel: 92,
    espStatus: 'online',
    lastSeen: new Date().toISOString(),
  },
  {
    id: 'node-basil',
    name: 'Sweet Italian Basil',
    species: 'Ocimum basilicum',
    threshold: 40,
    currentMoisture: 24, // Triggered! 24 < 40
    currentTemp: 26.8,
    currentHumidity: 48,
    currentLight: 1200,
    npk: { n: 150, p: 80, k: 120 },
    pumpActive: true, // Started automated irrigation
    manualOverride: 'auto',
    waterTankLevel: 45,
    espStatus: 'online',
    lastSeen: new Date().toISOString(),
  }
];

// Helper to generate mock telemetry for last 24 hours
function generateMockTelemetryHistory(nodeId: string, initialMoisture: number): TelemetryRecord[] {
  const records: TelemetryRecord[] = [];
  const now = new Date();
  
  // Create 24 readings spaced 1 hour apart
  for (let i = 24; i >= 0; i--) {
    const timestamp = new Date(now.getTime() - i * 60 * 60 * 1000).toISOString();
    
    // Simulate natural drying cycles
    // Watered roughly 12 hours ago
    let moisture = initialMoisture;
    let isWatering = false;
    
    if (i > 12) {
      // Natural dry out from 50% down to 36%
      moisture = 50 - (24 - i) * 1.2;
    } else if (i === 12) {
      // Watering event raises soil moisture
      moisture = 75;
      isWatering = true;
    } else {
      // Post watering dry down
      moisture = 75 - (12 - i) * 1.5;
    }
    
    // Add minor variation
    moisture = Math.max(10, Math.min(100, Math.round(moisture + (Math.random() - 0.5) * 2)));

    // Temperature fluctuation (cool at night, warmer at midday)
    const hour = new Date(timestamp).getHours();
    const tempBase = 22 + Math.sin((hour - 8) / 24 * Math.PI * 2) * 5;
    const temp = parseFloat((tempBase + (Math.random() - 0.5)).toFixed(1));

    // Humidity inversely proportional to temperature
    const humidity = Math.round(80 - (temp - 18) * 3 + (Math.random() - 0.5) * 5);

    // Light depends on hour
    let light = 0;
    if (hour >= 6 && hour <= 18) {
      // Day
      light = Math.round(300 + Math.sin((hour - 6) / 12 * Math.PI) * 900 + (Math.random() - 0.5) * 100);
    } else {
      // Night
      light = Math.round(Math.random() * 5);
    }

    records.push({
      timestamp,
      moisture,
      temp,
      humidity,
      light,
      isWatering,
      node_id: nodeId,
    });
  }
  return records;
}

// Initial Database load and seed
let database: DBStructure = {
  nodes: DEFAULT_NODES,
  telemetry: [],
  alerts: [
    {
      id: 'alert-1',
      timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
      node_id: 'node-basil',
      nodeName: 'Sweet Italian Basil',
      text: 'Soil dryness alert: Moisture level fell below 40% threshold.',
      severity: 'danger',
    },
    {
      id: 'alert-2',
      timestamp: new Date(Date.now() - 3.9 * 60 * 60 * 1000).toISOString(),
      node_id: 'node-basil',
      nodeName: 'Sweet Italian Basil',
      text: 'Automated irrigation active: Solenoid Relay engaged DC Pump.',
      severity: 'success',
    }
  ]
};

// Seed telemetry for all nodes on first setup
DEFAULT_NODES.forEach(node => {
  database.telemetry.push(...generateMockTelemetryHistory(node.id, node.currentMoisture));
});

// Load from disk if available
if (fs.existsSync(DB_FILE)) {
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed.nodes && parsed.telemetry && parsed.alerts) {
      database = parsed;
    }
  } catch (e) {
    console.warn('Failed to load database. Initializing with defaults.', e);
  }
} else {
  // Save initial seeded DB
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(database, null, 2), 'utf8');
  } catch (e) {
    console.error('Failed to create initial database file:', e);
  }
}

// Save helper function
function saveDatabase() {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(database, null, 2), 'utf8');
  } catch (e) {
    console.error('Error saving database:', e);
  }
}

// Background simulator tick
// Simulates moisture decay and water level consumption
setInterval(() => {
  let updated = false;
  const nowStr = new Date().toISOString();

  database.nodes = database.nodes.map(node => {
    // If offline, don't tick simulation data
    if (node.espStatus === 'offline') return node;

    let moisture = node.currentMoisture;
    let pumpActive = node.pumpActive;
    let waterLevel = node.waterTankLevel;

    // Check watering triggers based on manual overrides or threshold
    if (node.manualOverride === 'force_on') {
      pumpActive = true;
    } else if (node.manualOverride === 'force_off') {
      pumpActive = false;
    } else {
      // Auto mode
      if (moisture < node.threshold) {
        pumpActive = true;
      } else if (moisture >= 65) {
        // Stop watering once comfortable soil moisture reached
        pumpActive = false;
      }
    }

    // Check if water tank empty (pumping works only when there's water!)
    if (pumpActive && waterLevel <= 0) {
      pumpActive = false;
      // Push alert
      const alertId = `alert-empty-${Date.now()}`;
      if (!database.alerts.some(a => a.node_id === node.id && a.text.includes('empty'))) {
        database.alerts.unshift({
          id: alertId,
          timestamp: nowStr,
          node_id: node.id,
          nodeName: node.name,
          text: `Warning: Irrigation pump on '${node.name}' deactivated because water tank is dry!`,
          severity: 'danger',
        });
        updated = true;
      }
    }

    // Tick values
    if (pumpActive) {
      // Raise moisture by 3-5% per tick
      const wateringAmount = 4 + Math.round(Math.random() * 2);
      moisture = Math.min(100, moisture + wateringAmount);
      // Consume water tank
      waterLevel = Math.max(0, parseFloat((waterLevel - 1.5).toFixed(1)));
      updated = true;
    } else {
      // Natural soil drying: decay moisture slowly (0.05% - 0.15% per Tick)
      const isDay = new Date().getHours() >= 6 && new Date().getHours() <= 18;
      const rate = isDay ? 0.2 : 0.08; // Dries faster during daytime
      moisture = Math.max(10, parseFloat((moisture - rate).toFixed(2)));
    }

    // Return updated node
    if (
      moisture !== node.currentMoisture ||
      pumpActive !== node.pumpActive ||
      waterLevel !== node.waterTankLevel
    ) {
      updated = true;
      
      // Auto register alerts on threshold breaches
      if (node.currentMoisture >= node.threshold && moisture < node.threshold) {
        database.alerts.unshift({
          id: `alert-dry-${Date.now()}`,
          timestamp: nowStr,
          node_id: node.id,
          nodeName: node.name,
          text: `Dryness Threshold Met: Moisture at ${Math.round(moisture)}%. Starting automated irrigation.`,
          severity: 'warning',
        });
      }

      // Check if watering completed
      if (node.pumpActive && !pumpActive && moisture >= 60) {
        database.alerts.unshift({
          id: `alert-comp-${Date.now()}`,
          timestamp: nowStr,
          node_id: node.id,
          nodeName: node.name,
          text: `Irrigation completed successfully for '${node.name}'. Moisture satisfied at ${Math.round(moisture)}%.`,
          severity: 'success',
        });
      }

      // Record detailed logs periodically (limit the frequency of log commits to telemetry history)
      const lastRec = database.telemetry.filter(t => t.node_id === node.id).slice(-1)[0];
      const elapsedMinutes = lastRec ? (Date.now() - new Date(lastRec.timestamp).getTime()) / 60000 : 999;
      
      if (elapsedMinutes >= 1) { // Save telemetry point every 1 minute in real-time
        database.telemetry.push({
          timestamp: nowStr,
          moisture: Math.round(moisture),
          temp: node.currentTemp,
          humidity: node.currentHumidity,
          light: node.currentLight,
          isWatering: pumpActive,
          node_id: node.id
        });
        // Prune logs over 200 items per plant to preserve size
        const nodeTelemetry = database.telemetry.filter(t => t.node_id === node.id);
        if (nodeTelemetry.length > 200) {
          database.telemetry = database.telemetry.filter(t => t.node_id !== node.id).concat(nodeTelemetry.slice(-200));
        }
      }

      return {
        ...node,
        currentMoisture: parseFloat(moisture.toFixed(1)),
        pumpActive,
        waterTankLevel: waterLevel,
        lastSeen: nowStr
      };
    }

    return node;
  });

  if (updated) {
    saveDatabase();
  }
}, 3000); // Ticks simulated state every 3 seconds for active animations

// API ENDPOINTS

// 1. Nodes API
app.get('/api/nodes', (req, res) => {
  res.json(database.nodes);
});

// Update specific configurations for a node (configured thresholds / override toggles)
app.post('/api/nodes/:id/config', (req, res) => {
  const { id } = req.params;
  const { threshold, manualOverride, name, species } = req.body;
  
  const nodeIndex = database.nodes.findIndex(n => n.id === id);
  if (nodeIndex === -1) {
    return res.status(404).json({ error: 'Node not found' });
  }

  const node = database.nodes[nodeIndex];
  if (threshold !== undefined) node.threshold = Number(threshold);
  if (manualOverride !== undefined) node.manualOverride = manualOverride;
  if (name !== undefined) node.name = name;
  if (species !== undefined) node.species = species;

  node.lastSeen = new Date().toISOString();
  saveDatabase();

  res.json({ success: true, node });
});

// Allow injecting simulated environmental values via the Web App UI sliders
app.post('/api/nodes/:id/simulation', (req, res) => {
  const { id } = req.params;
  const { moisture, temp, humidity, light, espStatus } = req.body;

  const nodeIndex = database.nodes.findIndex(n => n.id === id);
  if (nodeIndex === -1) {
    return res.status(444).json({ error: 'Node not found' });
  }

  const node = database.nodes[nodeIndex];
  if (moisture !== undefined) node.currentMoisture = parseFloat(Number(moisture).toFixed(1));
  if (temp !== undefined) node.currentTemp = parseFloat(Number(temp).toFixed(1));
  if (humidity !== undefined) node.currentHumidity = Math.round(Number(humidity));
  if (light !== undefined) node.currentLight = Math.round(Number(light));
  if (espStatus !== undefined) node.espStatus = espStatus;

  node.lastSeen = new Date().toISOString();
  saveDatabase();

  res.json({ success: true, node });
});

// Refill Water Tank
app.post('/api/nodes/:id/add-water', (req, res) => {
  const { id } = req.params;
  const node = database.nodes.find(n => n.id === id);
  if (!node) {
    return res.status(404).json({ error: 'Node not found' });
  }

  node.waterTankLevel = 100;
  node.lastSeen = new Date().toISOString();

  database.alerts.unshift({
    id: `alert-refill-${Date.now()}`,
    timestamp: new Date().toISOString(),
    node_id: id,
    nodeName: node.name,
    text: `Water tank refilled to 100% manually. Safety shutdown lock disengaged.`,
    severity: 'info',
  });

  saveDatabase();
  res.json({ success: true, node });
});

// Retrieve telemetry chart logs
app.get('/api/nodes/:id/telemetry', (req, res) => {
  const { id } = req.params;
  const list = database.telemetry.filter(t => t.node_id === id);
  res.json(list);
});

// Retrieve alerts list
app.get('/api/alerts', (req, res) => {
  res.json(database.alerts);
});

// Clear alerts list
app.post('/api/alerts/clear', (req, res) => {
  database.alerts = [];
  saveDatabase();
  res.json({ success: true });
});

// 2. REAL PHYSICAL IoT ESP8266 HTTP API Endpoints
// Once they build their real board and connect to the local IP, this receives real data!
app.post('/api/iot/telemetry', (req, res) => {
  const { node_id, moisture, temp, humidity, light, tank_level } = req.body;

  if (!node_id) {
    return res.status(400).json({ error: 'node_id is required' });
  }

  let node = database.nodes.find(n => n.id === node_id);
  const nowStr = new Date().toISOString();

  // If node doesn't exist yet, we register it dynamically (Plug & Play!)
  if (!node) {
    node = {
      id: node_id,
      name: `IoT Node ${node_id.replace('node-', '').toUpperCase()}`,
      species: 'Unknown Plant',
      threshold: 30,
      currentMoisture: moisture !== undefined ? Number(moisture) : 50,
      currentTemp: temp !== undefined ? Number(temp) : 25,
      currentHumidity: humidity !== undefined ? Number(humidity) : 60,
      currentLight: light !== undefined ? Number(light) : 100,
      npk: { n: 100, p: 60, k: 80 },
      pumpActive: false,
      manualOverride: 'auto',
      waterTankLevel: tank_level !== undefined ? Number(tank_level) : 100,
      espStatus: 'online',
      lastSeen: nowStr,
    };
    database.nodes.push(node);

    database.alerts.unshift({
      id: `alert-reg-${Date.now()}`,
      timestamp: nowStr,
      node_id: node_id,
      nodeName: node.name,
      text: `🔌 Plug & Play Activation: Brand new physical ESP8266 controller detected and authorized on cloud.`,
      severity: 'info',
    });
  } else {
    // Update existing node properties with real physical sensors values
    node.espStatus = 'online';
    node.lastSeen = nowStr;
    if (moisture !== undefined) node.currentMoisture = parseFloat(Number(moisture).toFixed(1));
    if (temp !== undefined) node.currentTemp = parseFloat(Number(temp).toFixed(1));
    if (humidity !== undefined) node.currentHumidity = Math.round(Number(humidity));
    if (light !== undefined) node.currentLight = Math.round(Number(light));
    if (tank_level !== undefined) node.waterTankLevel = Math.round(Number(tank_level));
  }

  // Auto-watering computation in server (closed loop logic)
  let pumpShouldBeOn = false;
  if (node.manualOverride === 'force_on') {
    pumpShouldBeOn = true;
  } else if (node.manualOverride === 'force_off') {
    pumpShouldBeOn = false;
  } else {
    // Auto Mode
    if (node.currentMoisture < node.threshold) {
      pumpShouldBeOn = true;
    } else if (node.currentMoisture >= 65) {
      pumpShouldBeOn = false;
    } else {
      // Retain prior state to satisfy latching hysteresis
      pumpShouldBeOn = node.pumpActive;
    }
  }

  // Safety cut out
  if (pumpShouldBeOn && node.waterTankLevel <= 0) {
    pumpShouldBeOn = false;
  }

  node.pumpActive = pumpShouldBeOn;

  // Log to database historical telemetry
  database.telemetry.push({
    timestamp: nowStr,
    moisture: node.currentMoisture,
    temp: node.currentTemp,
    humidity: node.currentHumidity,
    light: node.currentLight,
    isWatering: node.pumpActive,
    node_id: node.id
  });

  saveDatabase();

  // Return json instruction directly formatted for ESP8266 controller parsers (e.g. ArduinoJson format!)
  res.json({
    authorized: true,
    pump_state: node.pumpActive ? 1 : 0,
    threshold: node.threshold,
    manual_override: node.manualOverride,
    polling_ms: 5000 // Instruct the hardware to send data every 5 seconds
  });
});

// Standard GET handler for quick testing using a basic web browser on ESP8266
app.get('/api/iot/control', (req, res) => {
  const { node_id } = req.query;
  if (!node_id) {
    return res.status(400).json({ error: 'Missing node_id query param' });
  }
  const node = database.nodes.find(n => n.id === node_id);
  if (!node) {
    return res.status(404).json({ error: 'Node not registered' });
  }
  res.json({
    pump_state: node.pumpActive ? 1 : 0,
    threshold: node.threshold,
    manual_override: node.manualOverride
  });
});


// 3. GEMINI AI GARDEN CO-PILOT ENDPOINTS

app.post('/api/ai/diagnose', async (req, res) => {
  if (!ai) {
    return res.json({
      text: `### ⚠️ Gemini API Key Missing\n\nTo unlock the **AI Smart Horticulturist Diagnoses & Predictive Analytics**, navigate to the **Settings > Secrets** panel in AI Studio and configure the \`GEMINI_API_KEY\` variable.\n\nIn the meantime, our standard local controller algorithms continue running automatically to keep your plants irrigated perfectly!`
    });
  }

  const { id } = req.body;
  const node = database.nodes.find(n => n.id === id);
  if (!node) {
    return res.status(404).json({ error: 'Node not found' });
  }

  // Fetch recent telemetry history to feed into Gemini context
  const history = database.telemetry
    .filter(t => t.node_id === id)
    .slice(-10) // last 10 points
    .map(t => `Time: ${new Date(t.timestamp).toLocaleTimeString()}, Moise: ${t.moisture}%, Temp: ${t.temp}°C, Light: ${t.light} Lux, Solenoid: ${t.isWatering ? 'ON' : 'OFF'}`)
    .join('\n');

  const prompt = `You are an expert agronomy professor and fully certified Smart Horticultural System Advisor.
Analyze the following IoT sensor telemetry data for the plant node:
- **Plant Name**: ${node.name}
- **Plant Species**: ${node.species}
- **Current Moisture Level**: ${node.currentMoisture}% (Irrigation Trigger Threshold is: ${node.threshold}%)
- **Ambient Temperature**: ${node.currentTemp}°C
- **Relay Water Pump State**: ${node.pumpActive ? 'Watering active' : 'Pump idle'}
- **Current Sunlight**: ${node.currentLight} Lux
- **Soil Nutrients (mg/kg)**: Nitrogen ${node.npk.n}, Phosphorus ${node.npk.p}, Potassium ${node.npk.k}

Recent 10 Telemetry Log History points (newest last):
${history}

Generate a beautiful, concise, structured expert diagnosis for this plant in elegant Markdown:
1. **Soil & Hydration Audit**: Is the current moisture comfortable for this species? Is the trigger threshold correctly specified for optimal rooting biology?
2. **Environment & Sunshine Diagnosis**: Critique the light levels and ambient temperature.
3. **Soil Nutrient NPK Health Check**: Give an assessment of the Nitrogen, Phosphorus, Potassium ratios and recommend if any amendment/fertilization is required.
4. **Predictive Analytics & Action Plan**: Recommend a smart watering strategy or next calibration step for when they build the real ESP8266 hardware circuit. Keep it practical and scientifically grounded. Give a cheerful and encouraging note!`;

  try {
    const result = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        temperature: 0.7,
      },
    });
    res.json({ text: result.text || 'Diagnosis compiled empty.' });
  } catch (error: any) {
    console.error('Gemini API Error:', error);
    res.status(500).json({ error: error.message || 'Error occurred during AI analysis.' });
  }
});

app.post('/api/ai/chat', async (req, res) => {
  if (!ai) {
    return res.json({
      text: `### ⚠️ AI Assistant offline\n\nPlease supply a valid \`GEMINI_API_KEY\` in your AI Studio Workspace Secrets to enable conversational garden chatting.`
    });
  }

  const { messages, nodeId } = req.body;
  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: 'Invalid messages body' });
  }

  const node = database.nodes.find(n => n.id === nodeId);
  let systemContext = `You are a helpful companion gardener and embedded engineer assisting users in setting up an IoT Smart Monitoring System using NodeMCU ESP8266 and soil moisture sensors.
Help answer technical wiring queries (A0, D1 relay, solenoid pumps), code questions, or general planting biology queries.`;

  if (node) {
    systemContext += `\nCurrently, you are inspecting the node: ${node.name} (${node.species}) with ${node.currentMoisture}% moisture, threshold ${node.threshold}%.`;
  }

  try {
    // Map existing messaging format into Gemini SDK format
    const contents = messages.map((m: any) => ({
      role: m.role || 'user',
      parts: [{ text: m.text }],
    }));

    const result = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: contents,
      config: {
        systemInstruction: systemContext,
        temperature: 0.8,
      },
    });

    res.json({ text: result.text || 'Assistant responded with silence.' });
  } catch (error: any) {
    console.error('Gemini Chat error:', error);
    res.status(500).json({ error: error.message || 'Error in chat generation.' });
  }
});


// Serve static Vite bundle in production, or mount Vite middleware in development
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`========================================`);
    console.log(`🌱 IoT SMART PLANT MONITOR SERVER READY!`);
    console.log(`🌐 Address: http://localhost:${PORT}`);
    console.log(`🔌 Live Physical Telemetry API: POST http://localhost:3000/api/iot/telemetry`);
    console.log(`========================================`);
  });
}

startServer();
