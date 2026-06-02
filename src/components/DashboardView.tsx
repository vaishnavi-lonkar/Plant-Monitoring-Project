/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid 
} from 'recharts';
import { 
  Droplet, 
  Thermometer, 
  Sun, 
  Wind, 
  Settings, 
  AlertCircle, 
  CheckCircle, 
  Cpu, 
  Battery, 
  Flame, 
  Activity, 
  RotateCw,
  Gauge,
  Layers,
  Sparkles,
  AlertTriangle
} from 'lucide-react';
import { PlantNode, TelemetryRecord, AlertLog } from '../types';

interface DashboardViewProps {
  nodes: PlantNode[];
  selectedNodeId: string;
  onSelectNode: (id: string) => void;
  onUpdateConfig: (id: string, threshold: number, manualOverride: 'auto' | 'force_on' | 'force_off') => void;
  alerts: AlertLog[];
  onClearAlerts: () => void;
  onRefresh: () => void;
}

export default function DashboardView({
  nodes,
  selectedNodeId,
  onSelectNode,
  onUpdateConfig,
  alerts,
  onClearAlerts,
  onRefresh
}: DashboardViewProps) {
  const [telemetry, setTelemetry] = useState<TelemetryRecord[]>([]);
  const [loadingChart, setLoadingChart] = useState(false);

  const currentNode = nodes.find(n => n.id === selectedNodeId) || nodes[0];

  // Fetch telemetry logs for the selected node on load and whenever active node switches
  useEffect(() => {
    if (!currentNode) return;
    setLoadingChart(true);
    fetch(`/api/nodes/${currentNode.id}/telemetry`)
      .then(res => res.json())
      .then(data => {
        setTelemetry(data);
        setLoadingChart(false);
      })
      .catch(err => {
        console.error('Failed to load telemetry chart history:', err);
        setLoadingChart(false);
      });
  }, [selectedNodeId, currentNode]);

  const handleThresholdChange = (newThreshold: number) => {
    onUpdateConfig(currentNode.id, newThreshold, currentNode.manualOverride);
  };

  const handleOverrideChange = (val: 'auto' | 'force_on' | 'force_off') => {
    onUpdateConfig(currentNode.id, currentNode.threshold, val);
  };

  // Safe formatting for dates
  const formatTimeLabel = (isoStr: string) => {
    try {
      const d = new Date(isoStr);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  // Compute moisture color codes
  const getMoistureColor = (m: number) => {
    if (m < currentNode.threshold) return 'text-rose-400 border-rose-500/20 bg-rose-500/5';
    if (m < 55) return 'text-emerald-400 border-emerald-500/20 bg-emerald-500/5';
    return 'text-blue-400 border-blue-500/20 bg-blue-500/5';
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="dashboard-view-panel">
      
      {/* Node selector rail */}
      <div className="lg:col-span-12 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-4 rounded-2xl" id="plant-selector-rail">
        <div className="flex items-center gap-3">
          <Layers className="w-5 h-5 text-emerald-400" />
          <h3 className="text-sm font-mono tracking-wider text-slate-400 uppercase font-bold">Select Active Garden Node:</h3>
        </div>
        <div className="flex flex-wrap gap-2">
          {nodes.map(n => {
            const isSelected = n.id === selectedNodeId;
            const isUrgent = n.currentMoisture < n.threshold;

            return (
              <button
                key={n.id}
                id={`btn-node-select-${n.id}`}
                onClick={() => onSelectNode(n.id)}
                className={`px-4 py-2.5 rounded-xl text-xs font-mono font-medium flex items-center gap-2 border transition-all ${
                  isSelected 
                    ? 'bg-emerald-600 text-white border-emerald-500 shadow-md ring-2 ring-emerald-500/20' 
                    : 'bg-slate-950 text-slate-300 border-slate-800 hover:bg-slate-800'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${
                  isUrgent 
                    ? 'bg-rose-500 animate-ping' 
                    : n.pumpActive 
                    ? 'bg-blue-400 animate-pulse' 
                    : 'bg-emerald-500'
                }`} />
                <span>{n.name}</span>
                {isUrgent && <span className="text-[9px] bg-rose-950 text-rose-300 px-1.5 py-0.5 rounded border border-rose-800 ml-1">Dry</span>}
              </button>
            );
          })}
        </div>
        <button
          id="btn-manual-sync"
          onClick={onRefresh}
          className="p-2.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 rounded-xl hover:text-white transition-all flex items-center justify-center gap-1.5 text-xs font-mono"
        >
          <RotateCw className="w-3.5 h-3.5" />
          Sync
        </button>
      </div>

      {ifNoCurrentNodeFound(currentNode)}

    </div>
  );

  function ifNoCurrentNodeFound(currentNode: PlantNode) {
    if (!currentNode) {
      return (
        <div className="lg:col-span-12 text-center p-12 bg-slate-900 border border-slate-800 rounded-2xl">
          <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-4" />
          <h4 className="text-white font-semibold">No active nodes registered</h4>
          <p className="text-slate-400 text-sm mt-1">Ready to receive connection from physical NodeMCU microcontrollers...</p>
        </div>
      );
    }

    const mLevel = currentNode.currentMoisture;
    const isDry = mLevel < currentNode.threshold;

    return (
      <>
        {/* Bento Board Stats: Moisture Primary Gauge */}
        <div className="lg:col-span-4 bg-slate-900 border border-slate-800 p-6 rounded-3xl flex flex-col justify-between" id="metric-moisture-gauge">
          <div>
            <div className="flex justify-between items-center mb-4">
              <span className="text-xs font-mono text-slate-400 uppercase tracking-widest font-bold">Soil Moisture</span>
              {currentNode.pumpActive ? (
                <span className="text-xs bg-blue-950 text-blue-300 px-2 py-0.5 rounded-full border border-blue-800 flex items-center gap-1">
                  <RotateCw className="w-3 h-3 animate-spin" /> PUMP ACTIVE
                </span>
              ) : isDry ? (
                <span className="text-xs bg-rose-950 text-rose-300 px-2 py-0.5 rounded-full border border-rose-800 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> DRY
                </span>
              ) : (
                <span className="text-xs bg-emerald-950 text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-800 flex items-center gap-1">
                  <CheckCircle className="w-3 h-3" /> HEALTHY
                </span>
              )}
            </div>

            {/* Simulated circular gauge details */}
            <div className="flex flex-col items-center justify-center py-6">
              <div className="relative w-36 h-36 flex items-center justify-center">
                {/* SVG Dial */}
                <svg className="absolute inset-0 w-full h-full -rotate-90">
                  <circle
                    cx="72"
                    cy="72"
                    r="64"
                    fill="transparent"
                    stroke="#1e293b"
                    strokeWidth="8"
                  />
                  <motion.circle
                    cx="72"
                    cy="72"
                    r="64"
                    fill="transparent"
                    stroke={currentNode.pumpActive ? '#3b82f6' : isDry ? '#f43f5e' : '#10b981'}
                    strokeWidth="8"
                    strokeDasharray="402"
                    animate={{ strokeDashoffset: 402 - (402 * mLevel) / 100 }}
                    transition={{ duration: 1.5 }}
                  />
                </svg>
                <div className="text-center z-10">
                  <span className="text-4xl font-display font-medium tracking-tight text-white block">
                    {Math.round(mLevel)}%
                  </span>
                  <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block mt-1">
                    TARGET &gt; {currentNode.threshold}%
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800 text-center">
            <span className="text-xs text-slate-400">Species: </span>
            <span className="text-xs font-mono font-bold text-slate-200 block italic mt-1">{currentNode.species}</span>
          </div>
        </div>

        {/* Environment Grid variables */}
        <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-3 gap-6" id="bento-secondary-grid">
          {/* Temperature card */}
          <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between">
            <div className="flex justify-between items-start text-slate-400 text-xs">
              <span className="font-mono uppercase tracking-widest font-bold">Temperature</span>
              <Thermometer className="w-4 h-4 text-orange-400" />
            </div>
            <div className="my-3">
              <div className="text-3xl font-display font-medium text-white">{currentNode.currentTemp}°C</div>
              <div className="text-[10px] text-slate-500 font-mono mt-1">Optimal: 18°C - 32°C</div>
            </div>
            <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden">
              <div 
                className="bg-orange-500 h-full" 
                style={{ width: `${Math.min(100, Math.max(0, (currentNode.currentTemp / 50) * 100))}%` }} 
              />
            </div>
          </div>

          {/* Humidity card */}
          <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between">
            <div className="flex justify-between items-start text-slate-400 text-xs">
              <span className="font-mono uppercase tracking-widest font-bold">Air Humidity</span>
              <Wind className="w-4 h-4 text-teal-400" />
            </div>
            <div className="my-3">
              <div className="text-3xl font-display font-medium text-white">{currentNode.currentHumidity}%</div>
              <div className="text-[10px] text-slate-500 font-mono mt-1">Transpirational optimal</div>
            </div>
            <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden">
              <div 
                className="bg-teal-500 h-full" 
                style={{ width: `${currentNode.currentHumidity}%` }} 
              />
            </div>
          </div>

          {/* Light Intensity card */}
          <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between">
            <div className="flex justify-between items-start text-slate-400 text-xs">
              <span className="font-mono uppercase tracking-widest font-bold">Ambient Light</span>
              <Sun className="w-4 h-4 text-yellow-400" />
            </div>
            <div className="my-3">
              <div className="text-3xl font-display font-medium text-white">{currentNode.currentLight} Lux</div>
              <div className="text-[10px] text-slate-500 font-mono mt-1">Photosynthetic radiation</div>
            </div>
            <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden">
              <div 
                className="bg-yellow-500 h-full" 
                style={{ width: `${Math.min(100, (currentNode.currentLight / 2000) * 100)}%` }} 
              />
            </div>
          </div>

          {/* Soil Nutrients NPK Index card (Bento big scale) */}
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl md:col-span-3">
            <div className="flex justify-between items-center mb-4">
              <div className="flex items-center gap-1.5">
                <Gauge className="w-4 h-4 text-emerald-400" />
                <span className="text-xs font-mono uppercase tracking-widest text-slate-400 font-bold">Soil Minerals N-P-K Levels</span>
              </div>
              <span className="text-[10px] bg-slate-950 px-2 py-0.5 rounded border border-slate-800 font-mono text-slate-400">Nutrients</span>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Nitrogen */}
              <div className="bg-slate-950 border border-slate-800 p-3 rounded-xl">
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-mono font-bold text-indigo-400">N - Nitrogen</span>
                  <span className="font-mono text-slate-300 font-bold">{currentNode.npk.n} mg/kg</span>
                </div>
                <div className="w-full bg-slate-850 h-2 rounded-full overflow-hidden mt-1.5">
                  <div className="bg-indigo-500 h-full rounded-full" style={{ width: `${Math.min(100, (currentNode.npk.n / 200) * 100)}%` }} />
                </div>
                <span className="text-[9px] text-slate-500 block mt-1.5 leading-normal">Fosters rich healthy leaf foliage growth.</span>
              </div>

              {/* Phosphorus */}
              <div className="bg-slate-950 border border-slate-800 p-3 rounded-xl">
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-mono font-bold text-pink-400">P - Phosphorus</span>
                  <span className="font-mono text-slate-300 font-bold">{currentNode.npk.p} mg/kg</span>
                </div>
                <div className="w-full bg-slate-850 h-2 rounded-full overflow-hidden mt-1.5">
                  <div className="bg-pink-500 h-full rounded-full" style={{ width: `${Math.min(100, (currentNode.npk.p / 150) * 100)}%` }} />
                </div>
                <span className="text-[9px] text-slate-500 block mt-1.5 leading-normal">Enhances root structure bio-mass and flowering.</span>
              </div>

              {/* Potassium */}
              <div className="bg-slate-950 border border-slate-800 p-3 rounded-xl">
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-mono font-bold text-amber-400">K - Potassium</span>
                  <span className="font-mono text-slate-300 font-bold">{currentNode.npk.k} mg/kg</span>
                </div>
                <div className="w-full bg-slate-850 h-2 rounded-full overflow-hidden mt-1.5">
                  <div className="bg-amber-500 h-full rounded-full" style={{ width: `${Math.min(100, (currentNode.npk.k / 200) * 100)}%` }} />
                </div>
                <span className="text-[9px] text-slate-500 block mt-1.5 leading-normal">Strengthens overall cellular immunity & turgor.</span>
              </div>
            </div>
          </div>
        </div>

        {/* Automated Feedback irrigation control desk */}
        <div className="lg:col-span-4 bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-6" id="irrigation-control-desk">
          <div>
            <h4 className="text-xs font-mono uppercase tracking-widest text-slate-400 font-bold mb-4 flex items-center gap-1.5">
              <Settings className="w-4 h-4 text-blue-400" />
              Solenoid Relay Triggers Config
            </h4>

            {/* Threshold Knob Slider */}
            <div className="mb-6 bg-slate-950 border border-slate-850 rounded-xl p-4">
              <div className="flex justify-between text-xs font-mono mb-2">
                <span className="text-slate-400 font-medium">Automatic Trigger Point</span>
                <span className="text-blue-400 font-bold">{currentNode.threshold}% Soil Moisture</span>
              </div>
              <input
                id="threshold-slider"
                type="range"
                min="15"
                max="60"
                value={currentNode.threshold}
                onChange={(e) => handleThresholdChange(Number(e.target.value))}
                className="w-full accent-blue-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
              />
              <span className="text-[9px] text-slate-500 block mt-1 leading-normal text-right">
                Pump starts when soil climbs below {currentNode.threshold}%
              </span>
            </div>

            {/* Force switches */}
            <div className="space-y-2.5">
              <label id="lbl-override-opts" className="block text-xs font-mono text-slate-400 uppercase tracking-widest mb-1">
                Watering Override
              </label>
              
              <div className="grid grid-cols-3 gap-1 bg-slate-950 p-1 border border-slate-850 rounded-lg">
                <button
                  id="target-override-auto"
                  onClick={() => handleOverrideChange('auto')}
                  className={`py-2 px-2.5 rounded-md text-[11px] font-mono font-medium transition-all text-center ${
                    currentNode.manualOverride === 'auto'
                      ? 'bg-blue-600 text-white shadow'
                      : 'text-slate-400 hover:text-white hover:bg-slate-900'
                  }`}
                >
                  Auto
                </button>
                <button
                  id="target-override-force-on"
                  onClick={() => handleOverrideChange('force_on')}
                  className={`py-2 px-2.5 rounded-md text-[11px] font-mono font-medium transition-all text-center ${
                    currentNode.manualOverride === 'force_on'
                      ? 'bg-emerald-600 text-white shadow font-bold animate-pulse'
                      : 'text-slate-400 hover:text-white hover:bg-slate-900'
                  }`}
                >
                  Force On
                </button>
                <button
                  id="target-override-force-off"
                  onClick={() => handleOverrideChange('force_off')}
                  className={`py-2 px-2.5 rounded-md text-[11px] font-mono font-medium transition-all text-center ${
                    currentNode.manualOverride === 'force_off'
                      ? 'bg-rose-605 bg-rose-600 text-white shadow'
                      : 'text-slate-400 hover:text-white hover:bg-slate-900'
                  }`}
                >
                  Force Off
                </button>
              </div>
            </div>
          </div>

          {/* MCU Status details */}
          <div className="pt-4 border-t border-slate-800 space-y-3 font-mono text-[11px]" id="mcu-status-panel">
            <div className="flex justify-between items-center bg-slate-950/60 p-2.5 rounded border border-slate-800">
              <span className="text-slate-500 uppercase">Hardware SoC:</span>
              <span className="text-slate-300 font-bold uppercase">ESP8266 DevKit</span>
            </div>
            <div className="flex justify-between items-center bg-slate-950/60 p-2.5 rounded border border-slate-800">
              <span className="text-slate-500 uppercase">Power DC Rail:</span>
              <span className="text-slate-300 font-bold flex items-center gap-1">
                <Battery className="w-3.5 h-3.5 text-emerald-500" /> 5.0V Dual Bus
              </span>
            </div>
            <div className="flex justify-between items-center bg-slate-950/60 p-2.5 rounded border border-slate-800">
              <span className="text-slate-500 uppercase">Hardware Link:</span>
              <span className={`font-bold uppercase ${currentNode.espStatus === 'online' ? 'text-emerald-400 animate-pulse' : 'text-rose-500'}`}>
                {currentNode.espStatus}
              </span>
            </div>
          </div>
        </div>

        {/* Real-time analytical graph (Telemetry charting history) */}
        <div className="lg:col-span-8 bg-slate-900 border border-slate-800 p-6 rounded-2xl flex flex-col justify-between" id="telemetry-chart-section">
          <div>
            <div className="flex justify-between items-center mb-4">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-400 animate-pulse" />
                <span className="text-xs font-mono uppercase tracking-widest text-slate-400 font-bold">Live Environmental Metrics History (24h)</span>
              </div>
              <span className="text-[10px] text-slate-500 font-mono">X-Axis: Real-Time Telemetry Stream Logs</span>
            </div>

            <div className="w-full h-64 mt-4" id="recharts-container">
              {loadingChart ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-500">
                  <RotateCw className="w-8 h-8 animate-spin mb-3 text-emerald-400" />
                  <span className="font-mono text-xs">Loading analytics timeline...</span>
                </div>
              ) : telemetry.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={telemetry}
                    margin={{ top: 5, right: 5, left: -20, bottom: 5 }}
                  >
                    <defs>
                      <linearGradient id="colorMoisture" cx="0" cy="0" r="1" r2="0" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.25}/>
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0}/>
                      </linearGradient>
                      <linearGradient id="colorTemp" cx="0" cy="0" r="1" r2="0" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f97316" stopOpacity={0.15}/>
                        <stop offset="95%" stopColor="#f97316" stopOpacity={0.0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis 
                      dataKey="timestamp" 
                      tickFormatter={formatTimeLabel} 
                      stroke="#475569" 
                      tick={{ fill: '#64748b', fontSize: 10, fontFamily: 'monospace' }}
                    />
                    <YAxis 
                      stroke="#475569" 
                      tick={{ fill: '#64748b', fontSize: 10, fontFamily: 'monospace' }} 
                      domain={[0, 100]}
                    />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }}
                      labelStyle={{ color: '#94a3b8', fontSize: '10px', fontFamily: 'monospace' }}
                      itemStyle={{ fontSize: '12px', fontFamily: 'sans-serif' }}
                      formatter={(value: any, name: any) => {
                        if (name === 'isWatering') return [value ? 'Active' : 'Off', 'Pump Relay'];
                        return [value, name];
                      }}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="moisture" 
                      name="Moisture (%)"
                      stroke="#3b82f6" 
                      fillOpacity={1} 
                      fill="url(#colorMoisture)" 
                      strokeWidth={2}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="temp" 
                      name="Temp (°C)"
                      stroke="#f97316" 
                      fillOpacity={1} 
                      fill="url(#colorTemp)" 
                      strokeWidth={1.5}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-slate-500 font-mono text-xs">
                  No telemetry logged yet. Connect virtual or physical hardware node.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Live System security & controller logs */}
        <div className="lg:col-span-12 bg-slate-900 border border-slate-800 p-6 rounded-2xl" id="system-alert-logs">
          <div className="flex justify-between items-center mb-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-mono uppercase tracking-widest text-slate-400 font-bold">Closed-Loop Controller logs (Audits history)</span>
            </div>
            {alerts.length > 0 && (
              <button
                id="btn-clear-logs"
                onClick={onClearAlerts}
                className="text-[10px] font-mono text-rose-400 hover:text-rose-300 transition-all border border-rose-950 px-2 py-0.5 rounded hover:bg-rose-950/20"
              >
                Clear History Logs
              </button>
            )}
          </div>

          <div className="max-h-[220px] overflow-auto divide-y divide-slate-800 bg-slate-950 p-4 border border-slate-850 rounded-xl" id="logs-viewport">
            {alerts.length > 0 ? (
              alerts.map(alert => {
                const isDanger = alert.severity === 'danger';
                const isWarning = alert.severity === 'warning';
                const isSuccess = alert.severity === 'success';

                return (
                  <div key={alert.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-3 first:pt-0 last:pb-0 font-mono text-xs">
                    <div className="flex items-start sm:items-center gap-3">
                      <span className={`w-2 h-2 rounded-full shrink-0 mt-1.5 sm:mt-0 ${
                        isDanger ? 'bg-rose-500 pulsing-ring' : isWarning ? 'bg-amber-500' : isSuccess ? 'bg-emerald-500' : 'bg-blue-400'
                      }`} />
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 bg-slate-900 border border-slate-850 px-1.5 py-0.5 rounded mr-2 uppercase">
                          {alert.nodeName}
                        </span>
                        <span className="text-slate-300 leading-normal">{alert.text}</span>
                      </div>
                    </div>
                    <span className="text-[10px] text-slate-500 self-end sm:self-center shrink-0">
                      {new Date(alert.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-6 text-slate-500 font-mono text-xs">
                Zero system warnings recorded. Standard closed-loop controller is operating safely!
              </div>
            )}
          </div>
        </div>
      </>
    );
  }
}
