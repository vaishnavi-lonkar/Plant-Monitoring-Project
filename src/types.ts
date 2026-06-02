/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface NPKHealth {
  n: number; // Nitrogen (mg/kg)
  p: number; // Phosphorus (mg/kg)
  k: number; // Potassium (mg/kg)
}

export interface PlantNode {
  id: string;
  name: string;
  species: string;
  threshold: number; // 0 - 100
  currentMoisture: number; // 0 - 100%
  currentTemp: number; // °C
  currentHumidity: number; // %
  currentLight: number; // Lux
  npk: NPKHealth;
  pumpActive: boolean;
  manualOverride: 'auto' | 'force_on' | 'force_off';
  waterTankLevel: number; // 0 - 100%
  espStatus: 'online' | 'offline';
  lastSeen: string; // ISO string
}

export interface TelemetryRecord {
  timestamp: string;
  moisture: number;
  temp: number;
  humidity: number;
  light: number;
  isWatering: boolean;
  node_id: string;
}

export interface AlertLog {
  id: string;
  timestamp: string;
  node_id: string;
  nodeName: string;
  text: string;
  severity: 'info' | 'warning' | 'danger' | 'success';
}

export interface Message {
  role: 'user' | 'model';
  text: string;
  timestamp: string;
}
