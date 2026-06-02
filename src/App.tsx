/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  BarChart3, 
  Cpu, 
  Sparkles, 
  Terminal, 
  Layers, 
  GraduationCap, 
  Info,
  Calendar,
  Waves,
  Heart,
  Droplets,
  AlertTriangle,
  RefreshCw,
  X
} from 'lucide-react';
import { PlantNode, AlertLog } from './types';
import DashboardView from './components/DashboardView';
import HardwareSimulator from './components/HardwareSimulator';
import AICopilot from './components/AICopilot';
import CodeGenerator from './components/CodeGenerator';

type TabType = 'dashboard' | 'simulator' | 'ai_copilot' | 'code_setup';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
  const [nodes, setNodes] = useState<PlantNode[]>([]);
  const [selectedNodeId, setSelectedNodeId] = useState<string>('node-basil');
  const [alerts, setAlerts] = useState<AlertLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAcademicPopup, setShowAcademicPopup] = useState(false);
  const [apiKeyStatus, setApiKeyStatus] = useState<boolean>(true);

  // Synchronize telemetry nodes and alarm alerts from Express server
  const fetchStateData = () => {
    Promise.all([
      fetch('/api/nodes').then(res => res.json()),
      fetch('/api/alerts').then(res => res.json())
    ])
      .then(([nodesData, alertsData]) => {
        setNodes(nodesData);
        setAlerts(alertsData);
        if (nodesData.length > 0 && !selectedNodeId) {
          setSelectedNodeId(nodesData[0].id);
        }
        setLoading(false);
      })
      .catch(err => {
        console.error('Failed to sync IoT system state:', err);
        setLoading(false);
      });
  };

  // Poll state data periodically to show live simulation variables ticking on dashboard!
  useEffect(() => {
    fetchStateData();
    const interval = setInterval(fetchStateData, 2500); // 2.5sec interval matches server tick
    return () => clearInterval(interval);
  }, []);

  // Sync threshold slider and manual pump config adjustments back to database
  const handleUpdateConfig = async (id: string, threshold: number, manualOverride: 'auto' | 'force_on' | 'force_off') => {
    try {
      const response = await fetch(`/api/nodes/${id}/config`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ threshold, manualOverride }),
      });
      if (response.ok) {
        fetchStateData();
      }
    } catch (err) {
      console.error('Failed to commit nodes config:', err);
    }
  };

  // Sync simulation sliders forces
  const handleUpdateSimulation = async (values: Partial<PlantNode>) => {
    try {
      const response = await fetch(`/api/nodes/${selectedNodeId}/simulation`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      if (response.ok) {
        fetchStateData();
      }
    } catch (err) {
      console.error('Failed to inject simulation values:', err);
    }
  };

  // Refill simulated water tank
  const handleRefillWater = async () => {
    try {
      const response = await fetch(`/api/nodes/${selectedNodeId}/add-water`, {
        method: 'POST',
      });
      if (response.ok) {
        fetchStateData();
      }
    } catch (err) {
      console.error('Failed to refill simulated water reservoir:', err);
    }
  };

  // Clear alarms logs
  const handleClearAlerts = async () => {
    try {
      const response = await fetch('/api/alerts/clear', { method: 'POST' });
      if (response.ok) {
        setAlerts([]);
      }
    } catch (err) {
      console.error('Failed to clear logs:', err);
    }
  };

  const currentNode = nodes.find(n => n.id === selectedNodeId) || nodes[0];

  return (
    <div className="min-h-screen bg-slate-950 font-sans flex flex-col relative" id="applet-primary-layout">
      {/* Dynamic scanline grids back drop for futuristic IoT telemetry vibe */}
      <div className="absolute inset-0 scanlines-bg opacity-20 pointer-events-none z-0" />

      {/* Main Header */}
      <header className="bg-slate-900/80 border-b border-slate-800 backdrop-blur px-6 py-4 flex flex-col md:flex-row items-center justify-between gap-4 z-10" id="main-telemetry-header">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-emerald-600/10 rounded-xl border border-emerald-500/30 flex items-center justify-center animate-pulse">
            <Droplets className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-display font-bold text-white tracking-tight">
                Smart Plant Monitoring System
              </h1>
              <span className="text-[9px] bg-emerald-950/70 border border-emerald-500/20 text-emerald-400 font-mono py-0.5 px-2 rounded-full uppercase tracking-widest font-bold">
                IoT Platform
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1 flex items-center gap-1">
              <span className="text-emerald-500">•</span> MSPM's Shri Shivaji Inst. of Engineering & Management Studies, Parbhani
            </p>
          </div>
        </div>

        {/* Header Controls & Academic Info */}
        <div className="flex items-center gap-3">
          <button
            id="academic-info-btn"
            onClick={() => setShowAcademicPopup(true)}
            className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-mono font-medium flex items-center gap-1.5 transition-all border border-slate-700 hover:text-white"
          >
            <GraduationCap className="w-4 h-4 text-emerald-400" />
            Project Credits
          </button>
          
          <div className="h-4 w-[1px] bg-slate-800 hidden md:block" />
          
          <div className="hidden md:flex flex-col items-end text-right font-mono text-[10px] text-slate-500">
            <span>Server: <span className="text-emerald-400 font-bold">ONLINE</span></span>
            <span className="mt-0.5">Port: <span className="text-blue-400 font-bold">3000</span></span>
          </div>
        </div>
      </header>

      {/* Academic Credits Overlays */}
      {showAcademicPopup && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4" id="academic-modal">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-lg w-full relative shadow-2xl">
            <button
              id="close-academic-modal"
              onClick={() => setShowAcademicPopup(false)}
              className="absolute top-4 right-4 p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-lg transition-all"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="text-center pb-4 border-b border-slate-800">
              <GraduationCap className="w-12 h-12 text-emerald-400 mx-auto mb-2" />
              <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500">Academic Presentation Context</span>
              <h3 className="text-xl font-display font-medium text-white mt-1">Smart Monitor System Using IOT</h3>
              <p className="text-xs text-slate-400 mt-1">Marathwada Shikshan Prasarak Mandal's Shri Shivaji Institute of Engineering & Management Studies, Parbhani</p>
            </div>

            <div className="py-5 space-y-4 text-sm text-slate-300">
              <div>
                <span className="text-[10px] font-mono uppercase text-slate-500 block mb-1">Presented By:</span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono text-xs">
                  <div className="bg-slate-950 p-2.5 rounded border border-slate-850">
                    <p className="font-semibold text-white">V. V. Lonkar</p>
                    <p className="text-[9px] text-slate-500 mt-1">CS25339</p>
                  </div>
                  <div className="bg-slate-950 p-2.5 rounded border border-slate-850">
                    <p className="font-semibold text-white">S. N. Lande</p>
                    <p className="text-[9px] text-slate-500 mt-1">CS25340</p>
                  </div>
                  <div className="bg-slate-950 p-2.5 rounded border border-slate-850">
                    <p className="font-semibold text-white">S. S. Burewad</p>
                    <p className="text-[9px] text-slate-500 mt-1">CS25328</p>
                  </div>
                </div>
              </div>
              
              <div className="bg-slate-950/60 p-3.5 rounded-xl border border-slate-850 flex items-start gap-3">
                <Info className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div className="text-xs text-slate-400 leading-normal">
                  <p className="font-bold text-slate-300">Project Guide: Prof. Late A.G</p>
                  <p className="mt-1">This web service serves as the robust software component. When hardware deliveries are restored, the student engineers can configure their NodeMCU ESP8266 controller using our Code Generator tab to directly connect to port 3000 on their local network!</p>
                </div>
              </div>
            </div>

            <button
              id="confirm-dismiss-academic-btn"
              onClick={() => setShowAcademicPopup(false)}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-sm font-medium transition-all"
            >
              Continue testing Platform
            </button>
          </div>
        </div>
      )}

      {/* Main Body Grid Layout */}
      <div className="flex-1 flex flex-col lg:flex-row z-10" id="main-content-layout">
        
        {/* Left Navigation Rails Tab selection */}
        <aside className="w-full lg:w-64 bg-slate-900 border-r border-slate-800/80 p-5 space-y-2 flex flex-row lg:flex-col items-center lg:items-stretch overflow-x-auto gap-2 lg:gap-0 shrink-0" id="navigation-sidebar">
          
          <div className="hidden lg:block text-center pb-5 mb-4 border-b border-slate-800/60">
            <Cpu className="w-8 h-8 text-emerald-400 mx-auto animate-pulse" />
            <p className="text-xs font-mono text-slate-500 uppercase tracking-widest mt-2">Closed-Loop Controller</p>
          </div>

          <button
            id="tab-select-dashboard"
            onClick={() => setActiveTab('dashboard')}
            className={`w-full py-3 px-4 rounded-xl text-xs font-mono font-medium flex items-center gap-3 transition-all shrink-0 ${
              activeTab === 'dashboard'
                ? 'bg-emerald-600 font-bold text-white shadow'
                : 'text-slate-400 hover:text-white hover:bg-slate-850'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            Dashboard Hub
          </button>

          <button
            id="tab-select-simulator"
            onClick={() => setActiveTab('simulator')}
            className={`w-full py-3 px-4 rounded-xl text-xs font-mono font-medium flex items-center gap-3 transition-all shrink-0 ${
              activeTab === 'simulator'
                ? 'bg-emerald-600 font-bold text-white shadow'
                : 'text-slate-400 hover:text-white hover:bg-slate-850'
            }`}
          >
            <Cpu className="w-4 h-4" />
            Hardware Emulator
          </button>

          <button
            id="tab-select-ai-copilot"
            onClick={() => setActiveTab('ai_copilot')}
            className={`w-full py-3 px-4 rounded-xl text-xs font-mono font-medium flex items-center gap-3 transition-all shrink-0 ${
              activeTab === 'ai_copilot'
                ? 'bg-emerald-600 font-bold text-white shadow'
                : 'text-slate-400 hover:text-white hover:bg-slate-850'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            Gemini Botanist
          </button>

          <button
            id="tab-select-code-setup"
            onClick={() => setActiveTab('code_setup')}
            className={`w-full py-3 px-4 rounded-xl text-xs font-mono font-medium flex items-center gap-3 transition-all shrink-0 ${
              activeTab === 'code_setup'
                ? 'bg-emerald-600 font-bold text-white shadow'
                : 'text-slate-400 hover:text-white hover:bg-slate-850'
            }`}
          >
            <Terminal className="w-4 h-4" />
            VS Code IDE Setup
          </button>

          <div className="hidden lg:flex flex-col flex-1 justify-end pt-8">
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-850 text-[11px] hover:border-slate-800 transition-all cursor-pointer" onClick={() => setShowAcademicPopup(true)}>
              <span className="text-emerald-500 font-bold flex items-center gap-1 mb-1">
                <GraduationCap className="w-4 h-4" /> Class Presentation
              </span>
              <p className="text-slate-500 leading-normal">Smart Monitoring System using IoT. Designed as fully standalone simulation.</p>
            </div>
          </div>
        </aside>

        {/* Center Canvas view */}
        <main className="flex-1 p-6 overflow-y-auto" id="primary-view-canvas">
          {loading ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-500" id="main-loader">
              <RefreshCw className="w-10 h-10 animate-spin text-emerald-400 mb-4" />
              <span className="font-mono text-sm uppercase tracking-widest">Initializing IoT Telemetry Rails...</span>
            </div>
          ) : (
            <div className="fade-in-content space-y-6" id="loaded-canvas-container">
              
              {/* Tab views conditional switch */}
              {activeTab === 'dashboard' && (
                <DashboardView
                  nodes={nodes}
                  selectedNodeId={selectedNodeId}
                  onSelectNode={setSelectedNodeId}
                  onUpdateConfig={handleUpdateConfig}
                  alerts={alerts}
                  onClearAlerts={handleClearAlerts}
                  onRefresh={fetchStateData}
                />
              )}

              {activeTab === 'simulator' && currentNode && (
                <HardwareSimulator
                  currentNode={currentNode}
                  onUpdateSimulation={handleUpdateSimulation}
                  onRefillWater={handleRefillWater}
                />
              )}

              {activeTab === 'ai_copilot' && currentNode && (
                <AICopilot
                  currentNode={currentNode}
                />
              )}

              {activeTab === 'code_setup' && (
                <CodeGenerator />
              )}

            </div>
          )}
        </main>
      </div>

      {/* Main Footer Academic credit card ticker */}
      <footer className="bg-slate-900 border-t border-slate-800 px-6 py-3 text-center sm:text-left text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-2 z-10 font-mono" id="applet-footer">
        <span>© 2026 CS Dept • Shri Shivaji Institute of Eng. & Management Studies, Parbhani</span>
        <span className="flex items-center gap-1">
          Made with <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" /> by Vaishnavi, Shital & Sakshi 
        </span>
      </footer>
    </div>
  );
}
