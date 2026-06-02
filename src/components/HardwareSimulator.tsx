/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Cpu, 
  Droplet, 
  Thermometer, 
  Sun, 
  Wind, 
  Layers, 
  RefreshCw, 
  Wifi, 
  WifiOff, 
  AlertTriangle,
  Flame,
  CloudSun
} from 'lucide-react';
import { PlantNode } from '../types';

interface HardwareSimulatorProps {
  currentNode: PlantNode;
  onUpdateSimulation: (values: Partial<PlantNode>) => void;
  onRefillWater: () => void;
}

export default function HardwareSimulator({ 
  currentNode, 
  onUpdateSimulation, 
  onRefillWater 
}: HardwareSimulatorProps) {
  const [heatWave, setHeatWave] = useState(false);
  const isOnline = currentNode.espStatus === 'online';

  // Quick heat impact intervals
  React.useEffect(() => {
    if (!heatWave || !isOnline) return;
    const interval = setInterval(() => {
      // Rapidly dry soil moisture and raise temperature under simulated heavy sun
      const newMoisture = Math.max(10, currentNode.currentMoisture - 1.5);
      const newTemp = Math.min(48, currentNode.currentTemp + 0.4);
      const newLight = Math.min(2500, currentNode.currentLight + 50);
      onUpdateSimulation({
        currentMoisture: newMoisture,
        currentTemp: newTemp,
        currentLight: newLight
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [heatWave, currentNode.currentMoisture, currentNode.currentTemp, currentNode.currentLight, isOnline]);

  const handleSliderChange = (key: keyof PlantNode, value: number) => {
    onUpdateSimulation({ [key]: value });
  };

  const toggleConnection = () => {
    onUpdateSimulation({ espStatus: isOnline ? 'offline' : 'online' });
  };

  // Determine soil coloration based on moisture level
  const getSoilColor = () => {
    const moisture = currentNode.currentMoisture;
    if (moisture < 30) return '#a16207'; // Dry light sandy brown
    if (moisture < 50) return '#713f12'; // Mild hydrated brown
    return '#451a03'; // Highly saturated deep rich soil
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="hardware-simulator-layout">
      {/* Title Panel */}
      <div className="lg:col-span-12 bg-slate-900 border border-slate-800 p-6 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4" id="sim-status-banner">
        <div>
          <span className="text-xs font-mono tracking-widest uppercase text-emerald-500 font-bold px-2.5 py-1 bg-emerald-950/50 rounded-full border border-emerald-500/20">
            Real-Time Breadboard Emulator
          </span>
          <h2 className="text-2xl font-display font-medium tracking-tight text-white mt-2">
            Virtual Circuit Sandbox
          </h2>
          <p className="text-slate-400 text-sm mt-1">
            Don't have hardware yet? No problem. Test code logic, simulate environment stress factors, and see our virtual NodeMCU react in real-time.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            id="toggle-wifi-btn"
            onClick={toggleConnection}
            className={`px-4 py-2 rounded-xl text-sm font-mono flex items-center gap-2 border transition-all ${
              isOnline 
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20' 
                : 'bg-rose-500/10 text-rose-400 border-rose-500/20 hover:bg-rose-500/20'
            }`}
          >
            {isOnline ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
            <span>MCU Connected: {isOnline ? 'ONLINE' : 'OFFLINE'}</span>
          </button>
        </div>
      </div>

      {/* Control Knob Board */}
      <div className="lg:col-span-4 bg-slate-900 border border-slate-800 p-6 rounded-2xl flex flex-col justify-between" id="sim-control-board">
        <div>
          <h3 className="text-sm font-mono text-slate-400 uppercase tracking-wider mb-4">
            Environmental Forcing Knobs
          </h3>

          <div className="space-y-6">
            {/* Moisture Slider */}
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="flex items-center gap-1.5 text-slate-300">
                  <Droplet className="w-4 h-4 text-blue-400" />
                  Soil Moisture Content
                </span>
                <span className="font-mono text-blue-400 font-semibold">
                  {currentNode.currentMoisture}%
                </span>
              </div>
              <input
                id="sim-moisture-slider"
                type="range"
                min="10"
                max="100"
                step="0.5"
                disabled={!isOnline}
                value={currentNode.currentMoisture}
                onChange={(e) => handleSliderChange('currentMoisture', parseFloat(e.target.value))}
                className="w-full accent-blue-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer disabled:opacity-30"
              />
              <span className="text-[10px] text-slate-500 font-mono block mt-1">
                Autocontrol trigger: &lt; {currentNode.threshold}% | Saturation: &gt; 65%
              </span>
            </div>

            {/* Temperature Slider */}
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="flex items-center gap-1.5 text-slate-300">
                  <Thermometer className="w-4 h-4 text-orange-400" />
                  Room Temperature
                </span>
                <span className="font-mono text-orange-400 font-semibold">
                  {currentNode.currentTemp}°C
                </span>
              </div>
              <input
                id="sim-temperature-slider"
                type="range"
                min="5"
                max="50"
                step="0.1"
                disabled={!isOnline}
                value={currentNode.currentTemp}
                onChange={(e) => handleSliderChange('currentTemp', parseFloat(e.target.value))}
                className="w-full accent-orange-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer disabled:opacity-30"
              />
            </div>

            {/* Humidity Slider */}
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="flex items-center gap-1.5 text-slate-300">
                  <Wind className="w-4 h-4 text-teal-400" />
                  Ambient Air Humidity
                </span>
                <span className="font-mono text-teal-400 font-semibold">
                  {currentNode.currentHumidity}%
                </span>
              </div>
              <input
                id="sim-humidity-slider"
                type="range"
                min="10"
                max="95"
                disabled={!isOnline}
                value={currentNode.currentHumidity}
                onChange={(e) => handleSliderChange('currentHumidity', Number(e.target.value))}
                className="w-full accent-teal-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer disabled:opacity-30"
              />
            </div>

            {/* Light Slider */}
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="flex items-center gap-1.5 text-slate-300">
                  <Sun className="w-4 h-4 text-yellow-400" />
                  Sunlight Level (Lux)
                </span>
                <span className="font-mono text-yellow-400 font-semibold">
                  {currentNode.currentLight} Lux
                </span>
              </div>
              <input
                id="sim-light-slider"
                type="range"
                min="0"
                max="2000"
                disabled={!isOnline}
                value={currentNode.currentLight}
                onChange={(e) => handleSliderChange('currentLight', Number(e.target.value))}
                className="w-full accent-yellow-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer disabled:opacity-30"
              />
            </div>
          </div>
        </div>

        {/* Action button forces */}
        <div className="mt-8 pt-6 border-t border-slate-800 space-y-3">
          <button
            id="trigger-heatwave-btn"
            onClick={() => setHeatWave(!heatWave)}
            disabled={!isOnline}
            className={`w-full py-2.5 rounded-xl text-sm font-medium flex items-center justify-center gap-2 border transition-all ${
              heatWave
                ? 'bg-amber-500 text-slate-950 border-amber-400 pulsing-ring'
                : 'bg-slate-800 text-amber-400 border-slate-700 hover:bg-slate-700/50'
            } disabled:opacity-30`}
          >
            <Flame className="w-4 h-4" />
            <span>{heatWave ? 'Simulating Scorching Sun...' : 'Inflict Sunlight Heatwave'}</span>
          </button>

          <button
            id="pour-water-btn"
            disabled={!isOnline}
            onClick={() => {
              const newMoisture = Math.min(100, currentNode.currentMoisture + 15);
              onUpdateSimulation({ currentMoisture: newMoisture });
            }}
            className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white border border-blue-500/20 rounded-xl text-sm font-medium flex items-center justify-center gap-2 transition-all disabled:opacity-30"
          >
            <Droplet className="w-4 h-4" />
            Pour Cup of Water (+15%)
          </button>
        </div>
      </div>

      {/* Visual Canvas Panel */}
      <div className="lg:col-span-8 bg-slate-950 border border-slate-800 rounded-2xl p-6 flex flex-col items-center justify-center relative overflow-hidden scanlines-bg" id="sim-visual-canvas">
        {/* Connection status overlay */}
        {!isOnline && (
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm z-30 flex flex-col items-center justify-center text-center p-6" id="sim-connection-overlay">
            <WifiOff className="w-16 h-16 text-rose-500 mb-4 animate-bounce" />
            <h4 className="text-lg font-display text-white font-semibold">ESP8266 Offline</h4>
            <p className="text-slate-400 text-sm max-w-sm mt-1">
              Your hardware has been powered down. Turn the connection toggle above back "Online" to resume live sensor streaming.
            </p>
          </div>
        )}

        {/* The Animated IoT Rig (Vector SVG Sandbox) */}
        <div className="w-full max-w-2xl aspect-[16/10] relative flex items-center justify-between px-6 z-10" id="iot-animated-rig">
          
          {/* Water Bucket (Irrigation tank) */}
          <div className="flex flex-col items-center w-28 text-center" id="sim-water-tank">
            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-2">Reservoir</span>
            <div className="relative w-20 h-28 bg-slate-800 border-2 border-slate-700 rounded-b-2xl overflow-hidden shadow-inner flex flex-col justify-end">
              {/* Animated water level */}
              <motion.div 
                className="bg-blue-500/60 w-full"
                animate={{ height: `${currentNode.waterTankLevel}%` }}
                transition={{ duration: 1 }}
              >
                {/* Flowing waves effect if pump active */}
                {currentNode.pumpActive && (
                  <motion.div 
                    className="w-full h-2 bg-blue-400"
                    animate={{ y: [-1, 1, -1] }}
                    transition={{ repeat: Infinity, duration: 1 }}
                  />
                )}
              </motion.div>
              <div className="absolute inset-0 flex items-center justify-center font-mono font-bold text-xs text-sh text-white">
                {Math.round(currentNode.waterTankLevel)}%
              </div>
            </div>
            
            {currentNode.waterTankLevel <= 10 && (
              <span className="text-[10px] text-rose-400 flex items-center gap-1 mt-2">
                <AlertTriangle className="w-3 h-3 text-rose-400 inline" /> Tank Empty
              </span>
            )}

            <button
              id="refill-tank-btn"
              onClick={onRefillWater}
              className="mt-3 px-3 py-1 bg-slate-800 hover:bg-slate-700 text-blue-400 hover:text-white border border-slate-700 rounded-md text-[11px] font-mono flex items-center gap-1 transition-all"
            >
              <RefreshCw className="w-3 h-3" />
              Refill
            </button>
          </div>

          {/* NodeMCU ESP8266 and wires */}
          <div className="flex flex-col items-center w-48 relative" id="sim-esprobe-board">
            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-2">Esp8266 NodeMCU</span>
            
            <div className="w-40 h-24 bg-slate-900 border border-slate-700 rounded-xl p-3 flex flex-col justify-between shadow-2xl relative">
              {/* Copper pins rows top/bottom */}
              <div className="flex justify-between gap-1">
                {Array.from({ length: 12 }).map((_, i) => (
                  <div key={i} className="w-1.5 h-1.5 bg-amber-600 rounded-full border border-slate-950" />
                ))}
              </div>

              {/* Central Microcontroller Chip */}
              <div className="bg-slate-800 rounded px-2.5 py-1.5 border border-slate-700 flex items-center justify-between">
                <Cpu className={`w-6 h-6 ${currentNode.pumpActive ? 'text-blue-400 animate-pulse' : 'text-emerald-500'}`} />
                <div className="text-right">
                  <div className="text-[8px] font-mono text-slate-500">NodeMCU v3</div>
                  <div className="text-[10px] font-mono font-bold text-slate-300">ESP-12F</div>
                </div>
              </div>

              {/* Status LEDs */}
              <div className="flex gap-2 justify-end px-1">
                <span className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-emerald-500 animate-ping' : 'bg-red-500'}`} />
                <span className={`w-1.5 h-1.5 rounded-full ${currentNode.pumpActive ? 'bg-blue-500 animate-pulse' : 'bg-slate-700'}`} />
              </div>

              {/* Copper pins standard lower row */}
              <div className="flex justify-between gap-1">
                {Array.from({ length: 12 }).map((_, i) => (
                  <div key={i} className="w-1.5 h-1.5 bg-amber-600 rounded-full border border-slate-950" />
                ))}
              </div>

              {/* Pin mapping text overlays */}
              <span className="absolute -bottom-5 left-2 text-[8px] font-mono text-slate-500">A0 (Analog Sensor)</span>
              <span className="absolute -bottom-5 right-2 text-[8px] font-mono text-slate-500">D1 (Relay Solenoid)</span>
            </div>

            {/* Virtual Soil Sensor connecting wire (Blue/Gold) */}
            <svg className="absolute top-24 left-10 w-24 h-24 pointer-events-none z-0">
              <path 
                d="M 5,20 C 5,60 80,40 85,80" 
                fill="none" 
                stroke="#6366f1" 
                strokeWidth="2" 
                strokeDasharray={`${currentNode.espStatus === 'online' ? '4,4' : '0'}`}
                className={currentNode.espStatus === 'online' ? 'animate-[dash_10s_linear_infinite]' : ''}
              />
            </svg>

            {/* Relay/Water Pump connecting wire (Orange/Grey) */}
            <svg className="absolute top-24 right-10 w-24 h-24 pointer-events-none z-0">
              <path 
                d="M 85,20 C 85,60 10,40 5,80" 
                fill="none" 
                stroke={currentNode.pumpActive ? '#f97316' : '#64748b'} 
                strokeWidth="2.5"
                strokeDasharray={currentNode.pumpActive ? '5,5' : 'none'}
              />
            </svg>
          </div>

          {/* Plant Pot with active animated water water drop */}
          <div className="flex flex-col items-center w-36 relative" id="sim-plant-pot">
            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-2">My Cultivar Node</span>

            {/* Animated watering water drip drops */}
            <AnimatePresence>
              {currentNode.pumpActive && (
                <div className="absolute -top-6 left-1/2 transform -translate-x-1/2 flex flex-col gap-2 pointer-events-none z-20">
                  <motion.div
                    initial={{ y: -10, opacity: 0 }}
                    animate={{ y: 50, opacity: [0, 1, 1, 0] }}
                    exit={{ opacity: 0 }}
                    transition={{ repeat: Infinity, duration: 1.2, ease: "linear" }}
                  >
                    <Droplet className="w-5 h-5 text-blue-400 fill-blue-500/30" />
                  </motion.div>
                  <motion.div
                    initial={{ y: -10, opacity: 0 }}
                    animate={{ y: 50, opacity: [0, 1, 1, 0] }}
                    exit={{ opacity: 0 }}
                    transition={{ repeat: Infinity, duration: 1.2, ease: "linear", delay: 0.6 }}
                    className="mt-2"
                  >
                    <Droplet className="w-4 h-4 text-blue-400 fill-blue-500/30" />
                  </motion.div>
                </div>
              )}
            </AnimatePresence>

            {/* Node Soil Pot Graphic */}
            <div className="relative w-28 h-32 flex flex-col items-center justify-end">
              {/* Plant Leaves */}
              <div className="absolute top-0 z-10 flex flex-col items-center">
                {/* Stylized vector plant */}
                <div className="relative w-16 h-12 flex justify-center items-end">
                  <motion.div 
                    className="w-4 h-12 bg-emerald-600 rounded-t-full transform origin-bottom"
                    animate={{ rotate: currentNode.pumpActive ? [-2, 2, -2] : 0 }}
                    transition={{ repeat: Infinity, duration: 3 }}
                  />
                  <motion.div 
                    className="w-7 h-7 bg-emerald-500 rounded-tr-full rounded-bl-full absolute -top-1 left-2 transform origin-bottom-left"
                    animate={{ scale: currentNode.currentMoisture < 35 ? 0.8 : 1 }}
                  />
                  <motion.div 
                    className="w-7 h-7 bg-emerald-500 rounded-tl-full rounded-br-full absolute -top-1 right-2 transform origin-bottom-right"
                    animate={{ scale: currentNode.currentMoisture < 35 ? 0.8 : 1 }}
                  />
                </div>
              </div>

              {/* Pot Base container */}
              <div className="w-24 h-20 bg-[#cca47e] border border-stone-600 rounded-b-xl overflow-hidden relative shadow-md z-0 flex flex-col justify-start">
                {/* Pot rim border */}
                <div className="w-full h-3 bg-[#be956f] border-b border-stone-600" />
                
                {/* Soil layers filling the pot dynamically shifting colors */}
                <motion.div 
                  className="w-full h-full"
                  animate={{ backgroundColor: getSoilColor() }}
                  transition={{ duration: 1.5 }}
                />

                {/* Submersed soil Probe */}
                <div className="absolute top-2 left-1/2 transform -translate-x-1/2 w-3.5 h-14 bg-stone-800 border-x border-amber-600 rounded-b flex flex-col items-center justify-between py-1 shadow">
                  <div className="w-1.5 h-1.5 bg-yellow-500 rounded-full" />
                  <div className="w-1 h-3 bg-amber-500" />
                  <span className="text-[6px] font-mono text-slate-400">A0</span>
                </div>
              </div>
            </div>
            
            <div className="mt-3 bg-slate-900 border border-slate-800 px-2 py-1 rounded text-center">
              <span className="text-[11px] text-slate-300 font-mono">Moisture: </span>
              <span className="text-[11px] font-bold font-mono text-blue-400">{Math.round(currentNode.currentMoisture)}%</span>
            </div>
          </div>
          
        </div>

        {/* Legend pins wire guides */}
        <div className="w-full max-w-lg mt-8 grid grid-cols-3 gap-2 bg-slate-900/40 p-3 rounded-xl border border-slate-800 text-center" id="wire-pin-mapping">
          <div>
            <div className="text-[9px] font-mono text-slate-500">ANALOG VALUE INPUT</div>
            <div className="text-xs font-semibold text-indigo-400 mt-0.5">Wire Blue: Probe ➡️ Pin A0</div>
          </div>
          <div>
            <div className="text-[9px] font-mono text-slate-500">DIGITAL CONTROL RELAY</div>
            <div className="text-xs font-semibold text-orange-400 mt-0.5">Wire Orange: Relay ⬅️ Pin D1</div>
          </div>
          <div>
            <div className="text-[9px] font-mono text-slate-500">CLOSED LOOP POWER</div>
            <div className="text-xs font-semibold text-emerald-400 mt-0.5">5V Solenoid DC Rail</div>
          </div>
        </div>
      </div>
    </div>
  );
}
