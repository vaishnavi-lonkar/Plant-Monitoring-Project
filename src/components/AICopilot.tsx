/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { 
  Sparkles, 
  Send, 
  Bot, 
  User, 
  HelpCircle, 
  BrainCircuit, 
  Stethoscope, 
  LineChart, 
  Activity,
  UserCheck
} from 'lucide-react';
import { PlantNode, Message } from '../types';

interface AICopilotProps {
  currentNode: PlantNode;
}

export default function AICopilot({ currentNode }: AICopilotProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'model',
      text: `Hello! I am your **AI Smart Horticulturist and Systems Companion**. 

I have full access to your plant nodes (**${currentNode.name}**) and their live telemetry stream. How can I assist you with your gardening or your NodeMCU ESP8266 electrical hardware configurations today?`,
      timestamp: new Date().toISOString(),
    }
  ]);
  const [inputMsg, setInputMsg] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  
  const [diagnosis, setDiagnosis] = useState<string>('');
  const [isDiagnosing, setIsDiagnosing] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to latest chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Handle gardener chatbot message
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMsg.trim() || isChatLoading) return;

    const userMessage: Message = {
      role: 'user',
      text: inputMsg,
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMsg('');
    setIsChatLoading(true);

    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nodeId: currentNode.id,
          messages: [...messages, userMessage].map(m => ({
            role: m.role,
            text: m.text
          }))
        })
      });

      const data = await response.json();
      if (response.ok) {
        setMessages(prev => [...prev, {
          role: 'model',
          text: data.text,
          timestamp: new Date().toISOString()
        }]);
      } else {
        throw new Error(data.error || 'Server responded with an error.');
      }
    } catch (err: any) {
      setMessages(prev => [...prev, {
        role: 'model',
        text: `⚠️ **Diagnostic Agent Offline**: I was unable to connect to the intelligence gateway.\n\n*Error details: ${err.message || 'Cannot read Gemini service'}. Please ensure your \`GEMINI_API_KEY\` is configured in the AI Studio Settings secrets panel.*`,
        timestamp: new Date().toISOString()
      }]);
    } finally {
      setIsChatLoading(false);
    }
  };

  // Handle agronomic analysis trigger
  const runPlantDiagnosis = async () => {
    setIsDiagnosing(true);
    setDiagnosis('');
    try {
      const response = await fetch('/api/ai/diagnose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: currentNode.id })
      });

      const data = await response.json();
      if (response.ok) {
        setDiagnosis(data.text);
      } else {
        throw new Error(data.error || 'Diagnosis failed');
      }
    } catch (err: any) {
      setDiagnosis(`### ⚠️ Diagnosis Generation Blocked\n\nFailed to compile expert horticultural audit. \n\n*Error: ${err.message}*\n\nPlease configure the \`GEMINI_API_KEY\` in the Secrets menu of AI Studio to enable smart agronomic audits!`);
    } finally {
      setIsDiagnosing(false);
    }
  };

  // Custom regex markdown text formatter to render formatted bold/headers elegantly without react-markdown bugs
  const formatMarkdown = (text: string) => {
    return text.split('\n').map((line, i) => {
      let trimmed = line.trim();
      
      // Headers
      if (trimmed.startsWith('### ')) {
        return <h4 key={i} className="text-md font-bold text-white mt-4 mb-2 font-display">{trimmed.substring(4)}</h4>;
      }
      if (trimmed.startsWith('## ')) {
        return <h3 key={i} className="text-lg font-bold text-emerald-400 mt-5 mb-2 font-display border-b border-slate-800 pb-1">{trimmed.substring(3)}</h3>;
      }
      if (trimmed.startsWith('# ')) {
        return <h2 key={i} className="text-xl font-bold text-emerald-500 mt-6 mb-3 font-display">{trimmed.substring(2)}</h2>;
      }

      // Bullet points
      if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
        return (
          <li key={i} className="ml-5 list-disc text-slate-300 text-sm py-1 leading-relaxed">
            {parseInlines(trimmed.substring(2))}
          </li>
        );
      }

      // Numbered lists
      const numMatch = trimmed.match(/^(\d+)\.\s(.*)/);
      if (numMatch) {
        return (
          <li key={i} className="ml-6 list-decimal text-slate-300 text-sm py-1 leading-relaxed">
            {parseInlines(numMatch[2])}
          </li>
        );
      }

      // Normal paragraphs
      if (trimmed === '') return <div key={i} className="h-2" />;
      return <p key={i} className="text-slate-300 text-sm py-1.5 leading-relaxed">{parseInlines(line)}</p>;
    });
  };

  // Helper parser for bold ** and inline Code `
  const parseInlines = (text: string) => {
    const parts: React.ReactNode[] = [];
    let currentIdx = 0;
    
    // Quick regex scan for **bold** and `code`
    const regex = /(\*\*|`)(.*?)\1/g;
    let match;

    while ((match = regex.exec(text)) !== null) {
      const matchStart = match.index;
      const type = match[1];
      const matchText = match[2];

      // Add text before match
      if (matchStart > currentIdx) {
        parts.push(text.substring(currentIdx, matchStart));
      }

      // Add matched element
      if (type === '**') {
        parts.push(<span key={matchStart} className="font-bold text-emerald-300">{matchText}</span>);
      } else {
        parts.push(<code key={matchStart} className="bg-slate-950 px-1.5 py-0.5 rounded text-xs text-amber-400 font-mono border border-slate-800">{matchText}</code>);
      }

      currentIdx = regex.lastIndex;
    }

    if (currentIdx < text.length) {
      parts.push(text.substring(currentIdx));
    }

    return parts.length > 0 ? parts : text;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="ai-agronomy-copilot">
      
      {/* Smart Diagnostics Advisor */}
      <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between" id="agronomy-audit-board">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Stethoscope className="w-5 h-5 text-emerald-400 animate-pulse" />
            <span className="text-xs font-mono uppercase tracking-widest text-slate-400 font-bold">Agronomic Intelligence</span>
          </div>
          <h3 className="text-xl font-display font-medium text-white mb-3">
            Horticultural Audits
          </h3>
          <p className="text-slate-400 text-xs leading-relaxed mb-6">
            Get an instant AI diagnosis of your plant's soil moisture trends, temperature, light, and NPK indices. Includes custom corrective alerts and next design hardware steps.
          </p>

          <button
            id="run-diagnosis-btn"
            onClick={runPlantDiagnosis}
            disabled={isDiagnosing}
            className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-medium py-3 rounded-xl text-sm flex items-center justify-center gap-2 transition-all shadow-md hover:shadow-emerald-900/10 disabled:opacity-50"
          >
            {isDiagnosing ? (
              <>
                <BrainCircuit className="w-4 h-4 animate-spin text-white" />
                Agro AI Consultation in Progress...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-emerald-200" />
                Analyze Current Soil Telemetry
              </>
            )}
          </button>
        </div>

        {/* Diagnosis Report Output Window */}
        <div className="mt-6 flex-1 min-h-[300px] max-h-[380px] overflow-auto bg-slate-950 border border-slate-800 rounded-xl p-5" id="diagnosis-audit-viewport">
          {isDiagnosing ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-4">
              <BrainCircuit className="w-12 h-12 text-emerald-400 lg:animate-reverse-spin animate-spin mb-4" />
              <h4 className="text-sm font-semibold text-white">Gemini Analyzing Bio-Logs</h4>
              <p className="text-xs text-slate-500 max-w-xs mt-1">
                Parsing soil hydration decay velocities and NPK micro-nutrients ratios for {currentNode.name}...
              </p>
            </div>
          ) : diagnosis ? (
            <div className="space-y-1" id="diagnosis-rendered-report">
              {formatMarkdown(diagnosis)}
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center p-4 text-slate-500">
              <Bot className="w-10 h-10 text-slate-700 mb-2" />
              <p className="text-xs font-mono">Report Viewer Ready</p>
              <p className="text-[11px] max-w-xs mt-1">
                Click "Analyze Current Soil Telemetry" above to compile a smart agronomic report instantly.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Engineer Chat Companion */}
      <div className="lg:col-span-7 flex flex-col h-[580px] bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden" id="gardener-ai-chatbot">
        {/* Chat Header */}
        <div className="bg-slate-950 px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-emerald-950 rounded-xl border border-emerald-500/20 flex items-center justify-center">
              <Bot className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">Botany & Circuits Assistant</h3>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping" />
                <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">GEMINI CORE CO-PILOT</span>
              </div>
            </div>
          </div>
          <div className="bg-slate-900 px-2.5 py-1 rounded-md text-[11px] font-mono text-slate-400 border border-slate-800">
            Selected Node: {currentNode.name}
          </div>
        </div>

        {/* Chat Dialogue History */}
        <div className="flex-1 overflow-auto p-5 space-y-4 bg-slate-950/30" id="chatbot-conversation-scroller">
          {messages.map((m, i) => (
            <div
              key={i}
              className={`flex gap-3 max-w-[85%] ${m.role === 'user' ? 'ml-auto flex-row-reverse' : ''}`}
            >
              <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 border ${
                m.role === 'user' 
                  ? 'bg-blue-950/50 text-blue-400 border-blue-500/20' 
                  : 'bg-emerald-950/50 text-emerald-400 border-emerald-500/20'
              }`}>
                {m.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>
              <div className={`rounded-2xl p-4 text-sm ${
                m.role === 'user'
                  ? 'bg-blue-600/10 text-blue-100 rounded-tr-none border border-blue-500/10'
                  : 'bg-slate-800/80 text-slate-200 rounded-tl-none border border-slate-700/30'
              }`}>
                <div className="whitespace-pre-wrap leading-relaxed space-y-1">
                  {m.role === 'model' ? formatMarkdown(m.text) : m.text}
                </div>
                <div className="text-[9px] text-slate-500 mt-2 text-right">
                  {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </div>
          ))}

          {/* Loading bubble */}
          {isChatLoading && (
            <div className="flex gap-3 max-w-[80%]">
              <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 bg-emerald-950/30 border border-emerald-500/10">
                <Bot className="w-4 h-4 text-emerald-400 animate-pulse" />
              </div>
              <div className="bg-slate-800/40 rounded-2xl rounded-tl-none p-4 text-sm border border-slate-800">
                <div className="flex gap-1.5 items-center justify-center py-1">
                  <span className="w-2 h-2 bg-emerald-500 rounded-full animate-bounce [animation-delay:-0.3s]" />
                  <span className="w-2 h-2 bg-emerald-500 rounded-full animate-bounce [animation-delay:-0.15s]" />
                  <span className="w-2 h-2 bg-emerald-500 rounded-full animate-bounce" />
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Text Form */}
        <form onSubmit={handleSendMessage} className="bg-slate-950 p-4 border-t border-slate-800 flex gap-2">
          <input
            id="chat-input"
            type="text"
            value={inputMsg}
            onChange={(e) => setInputMsg(e.target.value)}
            placeholder="Ask about ESP8266 Wi-Fi libraries, Soil Moisture thresholds, NPK optimization..."
            className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-100 placeholder-slate-500Focus focus:outline-none focus:border-emerald-500"
          />
          <button
            id="chat-submit"
            type="submit"
            disabled={!inputMsg.trim() || isChatLoading}
            className="bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl p-2.5 min-w-[44px] flex items-center justify-center transition-all disabled:opacity-30 disabled:hover:bg-emerald-600"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>

    </div>
  );
}
