import React, { useState, useEffect, useCallback } from 'react';
import {
  Activity,
  Clock,
  Compass,
  AlertTriangle,
  Bus,
  Users,
  CheckCircle2,
  Sparkles,
  Send,
  HelpCircle,
  Info,
  Sliders,
  ArrowRight,
  MapPin,
  RotateCcw,
  Shield,
  Train,
  Check,
  Plus,
  TrendingUp,
  SlidersHorizontal,
  ChevronRight,
  Cloud,
  CloudRain,
  Thermometer,
  Wind,
  Sun
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { Incident, TransitLine, GateStatus, CrowdPredictionPoint, Message } from './types';
import AccessibilityMap from './components/AccessibilityMap';
import SustainabilityDashboard from './components/SustainabilityDashboard';

export default function App() {
  // USER ROLE
  const [userRole, setUserRole] = useState<'fan' | 'operator'>('fan');

  // CORE DATA STATE
  const [transitLines, setTransitLines] = useState<TransitLine[]>([]);
  const [gates, setGates] = useState<GateStatus[]>([]);
  const [predictions, setPredictions] = useState<CrowdPredictionPoint[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);

  // FAN STATE
  const [selectedHourIndex, setSelectedHourIndex] = useState<number>(2); // Default to 16:00 (T-2 hours)
  const [ecoFriendlyMode, setEcoFriendlyMode] = useState<boolean>(true);
  const [fanMessage, setFanMessage] = useState<string>('');
  const [isChatLoading, setIsChatLoading] = useState<boolean>(false);
  const [fanChat, setFanChat] = useState<Message[]>([
    {
      id: 'welcome',
      sender: 'assistant',
      text: 'Welcome to the FIFA World Cup 2026™ Stadium Assistant! How can I help you optimize your travel, find accessible lanes, or navigate the stadium facilities today?',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const [newIncidentForm, setNewIncidentForm] = useState({
    title: '',
    description: '',
    category: 'facility' as Incident['category'],
    severity: 'medium' as Incident['severity'],
    location: '',
  });
  const [submittingIncident, setSubmittingIncident] = useState<boolean>(false);
  const [incidentSuccessMsg, setIncidentSuccessMsg] = useState<string | null>(null);

  // OPERATOR STATE
  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(null);
  const [assigneeName, setAssigneeName] = useState<string>('');
  const [generatingSopId, setGeneratingSopId] = useState<string | null>(null);
  const [decisionQuestion, setDecisionQuestion] = useState<string>('');
  const [isDecisionLoading, setIsDecisionLoading] = useState<boolean>(false);
  const [decisionAdvice, setDecisionAdvice] = useState<string | null>(null);

  // WEATHER STATE
  const [weather, setWeather] = useState<{
    currentTemp: number;
    feelsLike: number;
    condition: string;
    rainProbability: number;
    rainAmount: number;
    windSpeed: number;
    aiSuggestions: {
      entryTimes: string;
      comfortAdvice: string[];
      roofStatus: string;
    };
  } | null>(null);
  const [weatherLoading, setWeatherLoading] = useState<boolean>(true);

  // FETCH CORE DATA
  const fetchWeather = async () => {
    try {
      const res = await fetch('/api/weather');
      if (res.ok) {
        const data = await res.json();
        setWeather(data);
      }
    } catch (e) {
      console.error('Error fetching weather:', e);
    } finally {
      setWeatherLoading(false);
    }
  };

  const fetchTransit = async () => {
    try {
      const res = await fetch('/api/transit');
      const data = await res.json();
      setTransitLines(data);
    } catch (e) {
      console.error('Error fetching transit:', e);
    }
  };

  const fetchGates = async () => {
    try {
      const res = await fetch('/api/gates');
      const data = await res.json();
      setGates(data.gates);
      setPredictions(data.predictions);
    } catch (e) {
      console.error('Error fetching gates:', e);
    }
  };

  const fetchIncidents = async () => {
    try {
      const res = await fetch('/api/incidents');
      const data = await res.json();
      setIncidents(data);
    } catch (e) {
      console.error('Error fetching incidents:', e);
    }
  };

  const pollActiveStates = useCallback(() => {
    fetchTransit();
    fetchGates();
    fetchIncidents();
  }, []);

  const fetchAllData = useCallback(() => {
    pollActiveStates();
    fetchWeather();
  }, [pollActiveStates]);

  useEffect(() => {
    fetchAllData();
    
    // High-frequency polling for fast-changing transit, gates, and incidents
    const fastInterval = setInterval(pollActiveStates, 12000);
    
    // Low-frequency polling for slow-changing weather forecasts
    const slowInterval = setInterval(fetchWeather, 180000); 

    return () => {
      clearInterval(fastInterval);
      clearInterval(slowInterval);
    };
  }, [fetchAllData, pollActiveStates]);

  // --- TRANSIT INTERACTION HANDLERS ---
  const handleSimulateTransitDelay = async (id: string, currentDelay: number) => {
    try {
      const newDelay = currentDelay === 0 ? 15 : currentDelay + 10;
      const status = newDelay > 10 ? 'delayed' : 'on-time';
      const res = await fetch(`/api/transit/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ delayMinutes: newDelay, status }),
      });
      if (res.ok) {
        fetchTransit();
      }
    } catch (e) {
      console.error('Error updating transit line:', e);
    }
  };

  const handleResetTransit = async (id: string) => {
    try {
      await fetch(`/api/transit/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ delayMinutes: 0, status: 'on-time' }),
      });
      fetchTransit();
    } catch (e) {
      console.error('Error resetting transit line:', e);
    }
  };

  const handleBoostTransitCapacity = async (id: string) => {
    try {
      const line = transitLines.find(l => l.id === id);
      if (!line) return;
      const newCapacity = Math.min(100, line.capacityPercentage + 15);
      const res = await fetch(`/api/transit/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ capacityPercentage: newCapacity }),
      });
      if (res.ok) {
        fetchTransit();
      }
    } catch (e) {
      console.error('Error boosting transit capacity:', e);
    }
  };

  // --- GATE INTERACTION HANDLERS (LANE CONTROLS) ---
  const handleAdjustLanes = async (id: string, currentActive: number, change: number) => {
    try {
      const res = await fetch(`/api/gates/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ securityLanesActive: currentActive + change }),
      });
      if (res.ok) {
        fetchGates();
      }
    } catch (e) {
      console.error('Error adjusting security lanes:', e);
    }
  };

  // --- INCIDENT INTERACTION HANDLERS ---
  const handleCreateIncident = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newIncidentForm.title || !newIncidentForm.description || !newIncidentForm.location) return;

    setSubmittingIncident(true);
    setIncidentSuccessMsg(null);
    try {
      const res = await fetch('/api/incidents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newIncidentForm),
      });
      if (res.ok) {
        setNewIncidentForm({
          title: '',
          description: '',
          category: 'facility',
          severity: 'medium',
          location: '',
        });
        setIncidentSuccessMsg('Thank you. Incident reported to Stadium Operations Dispatch Center.');
        fetchIncidents();
        setTimeout(() => setIncidentSuccessMsg(null), 5000);
      }
    } catch (err) {
      console.error('Error creating incident:', err);
    } finally {
      setSubmittingIncident(false);
    }
  };

  const handleUpdateIncidentStatus = async (id: string, status: Incident['status'], assignedTo: string | null = null) => {
    try {
      const body: any = { status };
      if (assignedTo !== null) {
        body.assignedTo = assignedTo;
      }
      const res = await fetch(`/api/incidents/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        fetchIncidents();
      }
    } catch (e) {
      console.error('Error updating incident status:', e);
    }
  };

  const handleGenerateSop = async (incidentId: string) => {
    setGeneratingSopId(incidentId);
    try {
      const res = await fetch('/api/gemini/resolve-incident', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ incidentId }),
      });
      if (res.ok) {
        fetchIncidents();
      }
    } catch (e) {
      console.error('Error generating AI SOP guidelines:', e);
    } finally {
      setGeneratingSopId(null);
    }
  };

  // --- GEMINI CHAT HANDLERS (FAN) ---
  const handleSendFanMessage = async (textToSend?: string) => {
    const queryText = textToSend || fanMessage;
    if (!queryText.trim()) return;

    const userMsg: Message = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text: queryText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setFanChat((prev) => [...prev, userMsg]);
    if (!textToSend) setFanMessage('');
    setIsChatLoading(true);

    try {
      const res = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: queryText,
          userRole,
        }),
      });
      const data = await res.json();
      const assistantMsg: Message = {
        id: `ast-${Date.now()}`,
        sender: 'assistant',
        text: data.reply || 'Apologies, I encountered an issue retrieving real-time operations data. Please consult Guest Services at Gate A.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setFanChat((prev) => [...prev, assistantMsg]);
    } catch (e) {
      console.error('Error calling Gemini Chat API:', e);
      setFanChat((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'assistant',
          text: 'Notice: Connection interruption. Our server is initializing, or the Gemini API is temporarily busy. Please try again.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setIsChatLoading(false);
    }
  };

  // --- GEMINI DECISION SUPPORT HANDLERS (OPERATOR) ---
  const handleGetDecisionSupport = async (promptScenario?: string) => {
    const scenario = promptScenario || decisionQuestion;
    if (!scenario.trim()) return;

    setIsDecisionLoading(true);
    setDecisionAdvice(null);
    try {
      const res = await fetch('/api/gemini/decision-support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: scenario }),
      });
      const data = await res.json();
      setDecisionAdvice(data.advice);
    } catch (e) {
      console.error('Error generating strategic advisor response:', e);
      setDecisionAdvice('Failed to reach AI Strategic Advisory System. Verify server status and GEMINI_API_KEY config.');
    } finally {
      setIsDecisionLoading(false);
    }
  };

  // PREDICTIVE FLOW DYNAMIC CONTENT FOR FANS
  const timesArray = ['14:00', '15:00', '16:00', '17:00', '17:30', '18:00'];
  const activePredictionPoint = predictions[selectedHourIndex] || {
    time: '16:00',
    gateALoad: 55,
    gateBLoad: 85,
    gateCLoad: 18,
    gateDLoad: 48,
    totalIncoming: 2060,
  };

  const getOptimalAdviseForFan = () => {
    const hour = timesArray[selectedHourIndex];
    if (hour === '14:00' || hour === '18:00') {
      return {
        text: 'Minimal crowd congestion. Perfect entry window. All gates are running smoothly with wait times under 10 minutes.',
        color: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 border-emerald-100 dark:border-emerald-900/30',
      };
    }
    if (hour === '15:00') {
      return {
        text: 'Moderate queues starting to form. Gate C (VIP/Press) and Gate A (North) are recommended. Avoid Gate B which is accumulating traffic.',
        color: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 border-emerald-100 dark:border-emerald-900/30',
      };
    }
    if (hour === '16:00') {
      return {
        text: 'High incoming transit flows. Wait times at Gate B (East admissions) are now peak (38+ minutes). Use Gate A (North) or Gate D (West) for smoother processing.',
        color: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 border-amber-100 dark:border-amber-900/30',
      };
    }
    if (hour === '17:00' || hour === '17:30') {
      return {
        text: 'CRITICAL PRE-MATCH CONGESTION. Gates are highly crowded (95% load capacity). Highly recommended to delay transit entry by 20 mins or head strictly to designated low-congestion Gate A lanes.',
        color: 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border-red-100 dark:border-red-900/30',
      };
    }
    return {
      text: 'Check dynamic gate sensors for live updates.',
      color: 'text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-gray-800/30 border-gray-100 dark:border-gray-700/30',
    };
  };

  const adviceForFan = getOptimalAdviseForFan();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans antialiased flex flex-col selection:bg-emerald-500 selection:text-slate-900">
      
      {/* HEADER SECTION */}
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur-md sticky top-0 z-30 px-4 py-3 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          
          {/* Logo & Platform Info */}
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <Compass className="h-6 w-6 text-slate-950 stroke-[2]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg sm:text-xl font-bold font-display tracking-tight text-white">
                  FIFA 2026™ Stadium Operations & Fan Hub
                </h1>
                <span className="bg-emerald-500/10 text-emerald-400 text-[10px] font-semibold tracking-wider px-2 py-0.5 rounded-full border border-emerald-500/20 animate-pulse uppercase">
                  Live Feed
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Tournament Intelligence Portal • Vancouver BC Place Stadium Terminal
              </p>
            </div>
          </div>

          {/* Controls: Role Toggle & Time Indicator */}
          <div className="flex items-center gap-4 justify-between sm:justify-start">
            {/* Live Clock */}
            <div className="flex items-center gap-2 bg-slate-800/40 px-3 py-1.5 rounded-lg border border-slate-700/50">
              <Clock className="h-4 w-4 text-emerald-400" />
              <span className="text-xs font-mono font-medium text-slate-300">
                16:15 PDT
              </span>
            </div>

            {/* Role switcher buttons */}
            <div className="bg-slate-950 p-1 rounded-xl border border-slate-800 flex gap-1 shadow-inner">
              <button
                id="role-btn-fan"
                onClick={() => setUserRole('fan')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all duration-300 ${
                  userRole === 'fan'
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 shadow-md font-semibold'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                }`}
              >
                <Compass className="h-3.5 w-3.5" />
                Fan Experience
              </button>
              <button
                id="role-btn-operator"
                onClick={() => setUserRole('operator')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all duration-300 ${
                  userRole === 'operator'
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 shadow-md font-semibold'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                }`}
              >
                <Shield className="h-3.5 w-3.5" />
                Staff Operations
              </button>
            </div>

          </div>

        </div>
      </header>

      {/* CORE STATS BAR (DASHBOARD HIGHLIGHTS) */}
      <section className="bg-slate-900/40 border-b border-slate-800/60 py-3 px-4">
        <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-slate-900/60 p-3 rounded-xl border border-slate-800/80 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
              <Users className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[10px] text-slate-400 uppercase tracking-wider">Estimated Ingress</p>
              <h4 className="text-sm sm:text-base font-bold text-white font-display">
                54,200 / 60,000
              </h4>
            </div>
          </div>
          <div className="bg-slate-900/60 p-3 rounded-xl border border-slate-800/80 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400">
              <Clock className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[10px] text-slate-400 uppercase tracking-wider">Avg Gate Wait</p>
              <h4 className="text-sm sm:text-base font-bold text-white font-display">
                17 mins
              </h4>
            </div>
          </div>
          <div className="bg-slate-900/60 p-3 rounded-xl border border-slate-800/80 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-teal-500/10 text-teal-400">
              <Bus className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[10px] text-slate-400 uppercase tracking-wider">Transit Capacity</p>
              <h4 className="text-sm sm:text-base font-bold text-white font-display">
                75% Avg Load
              </h4>
            </div>
          </div>
          <div className="bg-slate-900/60 p-3 rounded-xl border border-slate-800/80 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-rose-500/10 text-rose-400">
              <AlertTriangle className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[10px] text-slate-400 uppercase tracking-wider">Active Incidents</p>
              <h4 className="text-sm sm:text-base font-bold text-white font-display">
                {incidents.filter((i) => i.status !== 'resolved').length} Unresolved
              </h4>
            </div>
          </div>
        </div>
      </section>

      {/* MAIN CONTENT WORKSPACE */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        
        {/* FAN VIEW */}
        {userRole === 'fan' && (
          <div className="space-y-6">
            
            {/* INTRO HERO BANNER */}
            <div className="relative overflow-hidden bg-slate-950 rounded-2xl border border-slate-800 shadow-2xl">
              <div 
                className="absolute inset-0 z-0 opacity-20 bg-cover bg-center" 
                style={{ backgroundImage: "url('https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&q=80&w=1200')" }} 
              />
              <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/85 to-transparent z-10" />
              <div className="relative z-20 p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-2 max-w-2xl">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-xs font-semibold text-emerald-400 font-mono uppercase">
                    <Sparkles className="h-3 w-3 animate-pulse" /> FIFA 2026™ GenAI Hub
                  </div>
                  <h2 className="text-xl sm:text-3xl font-extrabold font-display text-white tracking-tight leading-tight">
                    Welcome, FIFA 2026™ Spectator!
                  </h2>
                  <p className="text-slate-300 text-sm leading-relaxed">
                    Optimize your match entry using our predictive crowd analytics, query CopaAssist for translation, transit updates, and sustainability services, or report localized facilities issues directly.
                  </p>
                </div>
                <div className="flex sm:flex-col md:flex-row gap-2 z-20 flex-shrink-0">
                  <button
                    onClick={() => handleSendFanMessage('How can I travel to the stadium eco-friendly?')}
                    className="bg-slate-900/95 hover:bg-slate-850 text-xs text-slate-200 px-3.5 py-2.5 rounded-xl border border-slate-800 transition shadow-lg font-medium"
                  >
                    🍃 Eco travel info
                  </button>
                  <button
                    onClick={() => handleSendFanMessage('Which gate has the shortest waiting times right now?')}
                    className="bg-slate-900/95 hover:bg-slate-850 text-xs text-slate-200 px-3.5 py-2.5 rounded-xl border border-slate-800 transition shadow-lg font-medium"
                  >
                    ⚡ Fastest Gate?
                  </button>
                </div>
              </div>
            </div>

            {/* REAL-TIME WEATHER ADVISORY */}
            {weatherLoading ? (
              <div className="bg-slate-900/60 p-5 rounded-2xl border border-slate-800 animate-pulse flex items-center justify-center gap-2">
                <div className="w-4 h-4 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin" />
                <span className="text-xs text-slate-400 font-mono">Fetching BC Place Weather & GenAI comfort guides...</span>
              </div>
            ) : weather ? (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-slate-900 border border-slate-800/80 rounded-2xl p-5 shadow-xl space-y-4"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b border-slate-800">
                  <div className="flex items-center gap-3">
                    <div className="p-3 rounded-xl bg-gradient-to-br from-emerald-500/10 to-teal-500/10 border border-emerald-500/20 text-emerald-400">
                      {weather.condition.toLowerCase().includes('rain') || weather.condition.toLowerCase().includes('drizzle') ? (
                        <CloudRain className="h-6 w-6 stroke-[1.5]" />
                      ) : weather.condition.toLowerCase().includes('clear') || weather.condition.toLowerCase().includes('sun') ? (
                        <Sun className="h-6 w-6 stroke-[1.5]" />
                      ) : (
                        <Cloud className="h-6 w-6 stroke-[1.5]" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm sm:text-base font-bold font-display text-white">
                          BC Place Dynamic Weather Advisory
                        </h3>
                        <span className="bg-emerald-500/10 text-emerald-400 text-[10px] font-semibold px-2.5 py-0.5 rounded-full border border-emerald-500/20 uppercase font-mono">
                          Live Open-Meteo Feed
                        </span>
                      </div>
                      <p className="text-xs text-slate-400">
                        Weather-correlated entry optimization & comfort guidelines powered by Gemini AI
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {/* Retractable Roof Status */}
                    <div className="text-right">
                      <span className="text-[10px] text-slate-500 uppercase font-mono tracking-wider">Retractable Roof</span>
                      <div className={`text-xs font-semibold px-3 py-1 rounded-lg border flex items-center gap-1.5 mt-0.5 ${
                        weather.aiSuggestions.roofStatus.toLowerCase().includes('closed')
                          ? 'bg-rose-500/10 border-rose-500/20 text-rose-400'
                          : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${weather.aiSuggestions.roofStatus.toLowerCase().includes('closed') ? 'bg-rose-400' : 'bg-emerald-400'}`} />
                        Roof: {weather.aiSuggestions.roofStatus}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {/* Temp */}
                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex items-center gap-2.5">
                    <Thermometer className="h-4 w-4 text-emerald-400 flex-shrink-0" />
                    <div>
                      <span className="text-[10px] text-slate-500 block uppercase font-mono">Temp / Feels</span>
                      <span className="text-sm font-bold text-white font-mono">{weather.currentTemp}°C</span>
                      <span className="text-[10px] text-slate-400 font-mono ml-1">({weather.feelsLike}°C)</span>
                    </div>
                  </div>

                  {/* Condition */}
                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex items-center gap-2.5">
                    <Cloud className="h-4 w-4 text-teal-400 flex-shrink-0" />
                    <div>
                      <span className="text-[10px] text-slate-500 block uppercase font-mono">Sky Condition</span>
                      <span className="text-xs font-semibold text-slate-200 block truncate">{weather.condition}</span>
                    </div>
                  </div>

                  {/* Rain Prob */}
                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex items-center gap-2.5">
                    <CloudRain className="h-4 w-4 text-sky-400 flex-shrink-0" />
                    <div>
                      <span className="text-[10px] text-slate-500 block uppercase font-mono">Rain Probability</span>
                      <span className="text-sm font-bold text-white font-mono">{weather.rainProbability}%</span>
                    </div>
                  </div>

                  {/* Wind / Precipitation */}
                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex items-center gap-2.5">
                    <Wind className="h-4 w-4 text-indigo-400 flex-shrink-0" />
                    <div>
                      <span className="text-[10px] text-slate-500 block uppercase font-mono">Precip / Wind</span>
                      <span className="text-sm font-bold text-white font-mono">{weather.rainAmount}mm</span>
                      <span className="text-[10px] text-slate-400 font-mono ml-1">({weather.windSpeed} km/h)</span>
                    </div>
                  </div>
                </div>

                {/* AI Entry Time Suggestions & Comfort Advice Box */}
                <div className="bg-emerald-500/5 border border-emerald-500/10 rounded-xl p-4 space-y-3.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
                    <Sparkles className="h-4 w-4 animate-pulse" />
                    <span>Gemini AI Predictive Entry Optimization</span>
                  </div>

                  {/* Suggestion Text */}
                  <p className="text-xs text-slate-200 leading-relaxed font-sans">
                    {weather.aiSuggestions.entryTimes}
                  </p>

                  {/* Bullet advice list */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                    {weather.aiSuggestions.comfortAdvice.map((advice, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-xs text-slate-300">
                        <CheckCircle2 className="h-4 w-4 text-emerald-400 mt-0.5 flex-shrink-0" />
                        <span>{advice}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            ) : null}

            {/* STADIUM ACCESSIBILITY & ROUTING */}
            <AccessibilityMap />

            {/* TOURNAMENT SUSTAINABILITY DASHBOARD */}
            <SustainabilityDashboard 
              transitLines={transitLines} 
              onBoostCapacity={handleBoostTransitCapacity} 
            />

            {/* TWO COLUMN GRID FOR FANS */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* LEFT SIDE: PREDICTIVE QUEUES & TRANSIT */}
              <div className="lg:col-span-7 space-y-6">
                
                {/* INTERACTIVE PREDICTIVE ENTRY PLANNER */}
                <div className="bg-slate-900/80 rounded-2xl p-5 sm:p-6 border border-slate-800/90 shadow-xl space-y-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Sliders className="h-5 w-5 text-emerald-400" />
                      <h3 className="text-base sm:text-lg font-bold text-white font-display">
                        Predictive Entry Queue Planner
                      </h3>
                    </div>
                    <span className="bg-slate-800 text-slate-300 text-xs font-mono font-medium px-2.5 py-1 rounded-lg border border-slate-700">
                      Match Kickoff: 18:00
                    </span>
                  </div>

                  <p className="text-xs text-slate-400">
                    Use the timeline slider to view predicted gate crowd levels and wait times based on live transit arrivals and ticket registration flows:
                  </p>

                  {/* Hour Selection Slider */}
                  <div className="space-y-3 bg-slate-950 p-4 rounded-xl border border-slate-800">
                    <div className="flex items-center justify-between text-xs font-medium">
                      <span className="text-slate-400">Timeline Hour:</span>
                      <span className="text-emerald-400 font-mono text-sm font-semibold bg-emerald-500/10 px-2 py-0.5 rounded">
                        {timesArray[selectedHourIndex]} ({selectedHourIndex === 5 ? 'Kickoff' : `T-${4 - selectedHourIndex} hours`})
                      </span>
                    </div>

                    <div className="relative pt-1">
                      <input
                        type="range"
                        min="0"
                        max="5"
                        step="1"
                        value={selectedHourIndex}
                        onChange={(e) => setSelectedHourIndex(parseInt(e.target.value))}
                        className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-400"
                      />
                      <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-2 px-1">
                        <span>14:00</span>
                        <span>15:00</span>
                        <span>16:00</span>
                        <span>17:00</span>
                        <span>17:30</span>
                        <span>18:00</span>
                      </div>
                    </div>
                  </div>

                  {/* GATES READOUT AT SELECTED HOUR */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                      Predicted Gate Wait Times at {timesArray[selectedHourIndex]}:
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      
                      {/* GATE A CARD */}
                      <div className="bg-slate-900 p-3 rounded-xl border border-slate-800 flex items-center justify-between">
                        <div>
                          <p className="text-xs font-semibold text-slate-300">Gate A (North)</p>
                          <p className="text-[10px] text-slate-400">Sections 100-120 • Accessible</p>
                        </div>
                        <div className="text-right">
                          <span className={`text-base font-bold font-mono ${
                            activePredictionPoint.gateALoad > 60 ? 'text-rose-400' : activePredictionPoint.gateALoad > 30 ? 'text-amber-400' : 'text-emerald-400'
                          }`}>
                            {activePredictionPoint.gateALoad}m
                          </span>
                          <p className="text-[9px] text-slate-500">expected wait</p>
                        </div>
                      </div>

                      {/* GATE B CARD */}
                      <div className="bg-slate-900 p-3 rounded-xl border border-slate-800 flex items-center justify-between">
                        <div>
                          <p className="text-xs font-semibold text-slate-300">Gate B (East)</p>
                          <p className="text-[10px] text-slate-400">Sections 121-140 • General Admissions</p>
                        </div>
                        <div className="text-right">
                          <span className={`text-base font-bold font-mono ${
                            activePredictionPoint.gateBLoad > 60 ? 'text-rose-400' : activePredictionPoint.gateBLoad > 30 ? 'text-amber-400' : 'text-emerald-400'
                          }`}>
                            {activePredictionPoint.gateBLoad}m
                          </span>
                          <p className="text-[9px] text-slate-500">expected wait</p>
                        </div>
                      </div>

                      {/* GATE C CARD */}
                      <div className="bg-slate-900 p-3 rounded-xl border border-slate-800 flex items-center justify-between">
                        <div>
                          <p className="text-xs font-semibold text-slate-300">Gate C (South VIP)</p>
                          <p className="text-[10px] text-slate-400">Press • Hospitality • VIP FastTrack</p>
                        </div>
                        <div className="text-right">
                          <span className={`text-base font-bold font-mono ${
                            activePredictionPoint.gateCLoad > 60 ? 'text-rose-400' : activePredictionPoint.gateCLoad > 30 ? 'text-amber-400' : 'text-emerald-400'
                          }`}>
                            {activePredictionPoint.gateCLoad}m
                          </span>
                          <p className="text-[9px] text-slate-500">expected wait</p>
                        </div>
                      </div>

                      {/* GATE D CARD */}
                      <div className="bg-slate-900 p-3 rounded-xl border border-slate-800 flex items-center justify-between">
                        <div>
                          <p className="text-xs font-semibold text-slate-300">Gate D (West)</p>
                          <p className="text-[10px] text-slate-400">Sections 141-160 • Admissions</p>
                        </div>
                        <div className="text-right">
                          <span className={`text-base font-bold font-mono ${
                            activePredictionPoint.gateDLoad > 60 ? 'text-rose-400' : activePredictionPoint.gateDLoad > 30 ? 'text-amber-400' : 'text-emerald-400'
                          }`}>
                            {activePredictionPoint.gateDLoad}m
                          </span>
                          <p className="text-[9px] text-slate-500">expected wait</p>
                        </div>
                      </div>

                    </div>
                  </div>

                  {/* AI INSIGHT FOR FAN */}
                  <div className={`p-4 rounded-xl border text-xs leading-relaxed ${adviceForFan.color}`}>
                    <div className="flex items-center gap-1.5 font-semibold mb-1">
                      <Sparkles className="h-3.5 w-3.5" />
                      Predicted Traffic Recommendation:
                    </div>
                    {adviceForFan.text}
                  </div>

                </div>

                {/* STADIUM TRANSIT MODULE (INTEGRATION WITH CITY INFRASTRUCTURE APIs) */}
                <div className="bg-slate-900/80 rounded-2xl p-5 border border-slate-800/90 shadow-xl space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Train className="h-5 w-5 text-emerald-400" />
                      <h3 className="text-base sm:text-lg font-bold text-white font-display">
                        City Infrastructure Transit Updates
                      </h3>
                    </div>
                    
                    {/* Eco Toggle */}
                    <button
                      onClick={() => setEcoFriendlyMode(!ecoFriendlyMode)}
                      className={`text-[10px] flex items-center gap-1 px-2.5 py-1 rounded-full border transition font-medium ${
                        ecoFriendlyMode
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                          : 'bg-slate-800 border-slate-700 text-slate-400'
                      }`}
                    >
                      🍃 {ecoFriendlyMode ? 'Eco Mode: ON' : 'Show Eco Stats'}
                    </button>
                  </div>

                  <p className="text-xs text-slate-400">
                    Real-time transit network status feeding directly from regional transit systems. Match day travel is free for registered ticket holders.
                  </p>

                  <div className="space-y-3">
                    {transitLines.map((line) => (
                      <div
                        key={line.id}
                        className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 hover:border-slate-700 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex items-start gap-3">
                          <div className={`p-2 rounded-lg ${
                            line.status === 'delayed'
                              ? 'bg-rose-500/10 text-rose-400'
                              : line.status === 'suspended'
                              ? 'bg-slate-800 text-slate-400 line-through'
                              : 'bg-emerald-500/10 text-emerald-400'
                          }`}>
                            {line.type === 'train' || line.type === 'subway' ? (
                              <Train className="h-4 w-4" />
                            ) : (
                              <Bus className="h-4 w-4" />
                            )}
                          </div>
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2">
                              <h4 className="text-xs sm:text-sm font-semibold text-white">{line.name}</h4>
                              <span className={`text-[9px] px-1.5 py-0.5 rounded font-mono ${
                                line.status === 'delayed'
                                  ? 'bg-rose-500/10 text-rose-400'
                                  : line.status === 'suspended'
                                  ? 'bg-slate-800 text-slate-400'
                                  : 'bg-emerald-500/10 text-emerald-400'
                              }`}>
                                {line.status.toUpperCase()}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400">
                              {line.type.toUpperCase()} • Frequency: every {line.frequencyMinutes}m • Next arrival: <span className="font-semibold text-slate-200">{line.nextArrival}</span>
                            </p>
                            {line.incidents.length > 0 && (
                              <p className="text-[10px] text-rose-400 font-medium flex items-center gap-1 mt-1">
                                <AlertTriangle className="h-3 w-3 inline" /> {line.incidents[0]}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Capacity meter */}
                        <div className="flex items-center gap-3 sm:text-right min-w-[120px] justify-between sm:justify-end">
                          <div className="space-y-1 w-full max-w-[100px]">
                            <div className="flex justify-between text-[9px] text-slate-400">
                              <span>Load Factor</span>
                              <span className={line.capacityPercentage > 85 ? 'text-rose-400' : 'text-slate-200'}>
                                {line.capacityPercentage}%
                              </span>
                            </div>
                            <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  line.capacityPercentage > 85
                                    ? 'bg-rose-500'
                                    : line.capacityPercentage > 60
                                    ? 'bg-amber-500'
                                    : 'bg-emerald-400'
                                }`}
                                style={{ width: `${line.capacityPercentage}%` }}
                              />
                            </div>
                          </div>
                        </div>

                      </div>
                    ))}
                  </div>

                  {ecoFriendlyMode && (
                    <div className="p-3 bg-emerald-500/5 rounded-xl border border-emerald-500/10 text-[11px] text-emerald-400 flex items-start gap-2 leading-relaxed">
                      <span className="p-0.5 rounded bg-emerald-400 text-slate-950 font-bold text-[8px] uppercase mt-0.5">CO2</span>
                      <div>
                        <strong>Eco-Impact Tip:</strong> Taking the Gold Line Metrolink or Subway Red Line saves approximately 4.8kg of CO2 emissions per fan compared to stadium parking. Plus, free transit is included on your FIFA 2026 Mobile Pass!
                      </div>
                    </div>
                  )}

                </div>

              </div>

              {/* RIGHT SIDE: GENAI CHAT & REPORT INCIDENT */}
              <div className="lg:col-span-5 space-y-6">
                
                {/* COPAASSIST GENAI MULTILINGUAL BOT */}
                <div className="bg-slate-900/80 rounded-2xl border border-slate-800 shadow-2xl flex flex-col h-[480px]">
                  
                  {/* Bot Header */}
                  <div className="p-4 border-b border-slate-800 bg-slate-900 flex items-center justify-between rounded-t-2xl">
                    <div className="flex items-center gap-2">
                      <div className="h-8 w-8 rounded-lg bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20">
                        <Sparkles className="h-4.5 w-4.5 text-emerald-400" />
                      </div>
                      <div>
                        <h3 className="text-xs sm:text-sm font-bold text-white font-display">
                          CopaAssist AI Stadium Advisor
                        </h3>
                        <p className="text-[10px] text-emerald-400">
                          Multilingual GenAI • Contextual Operations Intel
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Chat Area */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-950/60 custom-scrollbar">
                    {fanChat.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex flex-col max-w-[85%] ${
                          msg.sender === 'user' ? 'ml-auto items-end' : 'mr-auto items-start'
                        }`}
                      >
                        <div
                          className={`p-3 rounded-xl text-xs leading-relaxed ${
                            msg.sender === 'user'
                              ? 'bg-emerald-500 text-slate-950 font-medium rounded-tr-none'
                              : 'bg-slate-900 text-slate-200 border border-slate-800 rounded-tl-none'
                          }`}
                        >
                          {msg.text}
                        </div>
                        <span className="text-[9px] text-slate-500 mt-1 font-mono">{msg.timestamp}</span>
                      </div>
                    ))}
                    {isChatLoading && (
                      <div className="flex items-center gap-2 mr-auto bg-slate-900/40 border border-slate-800/80 p-3 rounded-xl">
                        <div className="flex gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-bounce" style={{ animationDelay: '300ms' }} />
                        </div>
                        <span className="text-[10px] text-slate-400 font-medium">CopaAssist is retrieving Live API feeds...</span>
                      </div>
                    )}
                  </div>

                  {/* Preset quick questions */}
                  <div className="p-2 border-t border-slate-800 bg-slate-900/60 flex gap-2 overflow-x-auto whitespace-nowrap scrollbar-none">
                    <button
                      onClick={() => handleSendFanMessage('Is step-free wheelchair access available?')}
                      className="text-[10px] bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 px-2.5 py-1 rounded-full flex-shrink-0 transition"
                    >
                      ♿ Accessibility routing?
                    </button>
                    <button
                      onClick={() => handleSendFanMessage('Can I get an update on Shuttle North status?')}
                      className="text-[10px] bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 px-2.5 py-1 rounded-full flex-shrink-0 transition"
                    >
                      🚌 Shuttle North delayed?
                    </button>
                    <button
                      onClick={() => handleSendFanMessage('¿Tiene asistencia en español para las puertas de ingreso?')}
                      className="text-[10px] bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 px-2.5 py-1 rounded-full flex-shrink-0 transition"
                    >
                      🇪🇸 ¿Ayuda en Español?
                    </button>
                  </div>

                  {/* Chat Input */}
                  <div className="p-3 border-t border-slate-800 bg-slate-900">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={fanMessage}
                        onChange={(e) => setFanMessage(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSendFanMessage();
                        }}
                        placeholder="Ask CopaAssist about transit, entry, or guides..."
                        className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
                      />
                      <button
                        onClick={() => handleSendFanMessage()}
                        disabled={isChatLoading || !fanMessage.trim()}
                        className="bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 p-2.5 rounded-xl font-bold transition flex items-center justify-center"
                      >
                        <Send className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                </div>

                {/* FAN REAL-TIME INCIDENT REPORTING */}
                <div className="bg-slate-900/80 rounded-2xl p-5 border border-slate-800/90 shadow-xl space-y-4">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-amber-400" />
                    <h3 className="text-base sm:text-lg font-bold text-white font-display">
                      Spectator Incident & Spill Reporter
                    </h3>
                  </div>

                  <p className="text-xs text-slate-400">
                    Help our volunteers keep the stadium safe and clean. Report medical emergencies, facilities, accessibility blocks, or spill concerns directly.
                  </p>

                  <form onSubmit={handleCreateIncident} className="space-y-3 text-xs">
                    
                    {/* Urgencies & Categories */}
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-slate-400 font-medium mb-1">Issue Category</label>
                        <select
                          value={newIncidentForm.category}
                          onChange={(e) => setNewIncidentForm({ ...newIncidentForm, category: e.target.value as Incident['category'] })}
                          className="w-full bg-slate-950 border border-slate-800 text-slate-300 rounded-lg p-2 focus:outline-none focus:border-emerald-500"
                        >
                          <option value="facility">Spill / Cleanliness</option>
                          <option value="medical">Medical Need</option>
                          <option value="security">Security Alert</option>
                          <option value="crowd">Excessive Crowd Jam</option>
                          <option value="transit">Transit Problem</option>
                          <option value="other">Other Concern</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-slate-400 font-medium mb-1">Severity / Urgency</label>
                        <select
                          value={newIncidentForm.severity}
                          onChange={(e) => setNewIncidentForm({ ...newIncidentForm, severity: e.target.value as Incident['severity'] })}
                          className="w-full bg-slate-950 border border-slate-800 text-slate-300 rounded-lg p-2 focus:outline-none focus:border-emerald-500"
                        >
                          <option value="low">Low (Routine cleanup)</option>
                          <option value="medium">Medium (Requires attention)</option>
                          <option value="high">High (Needs immediate dispatch)</option>
                          <option value="critical">Critical (Emergency safety)</option>
                        </select>
                      </div>
                    </div>

                    {/* Reported Location */}
                    <div>
                      <label className="block text-slate-400 font-medium mb-1">Specific Location</label>
                      <input
                        type="text"
                        required
                        value={newIncidentForm.location}
                        onChange={(e) => setNewIncidentForm({ ...newIncidentForm, location: e.target.value })}
                        placeholder="e.g. Staircase Section 104, Gate B turnstiles, East Plaza washroom"
                        className="w-full bg-slate-950 border border-slate-800 text-slate-200 rounded-lg p-2 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    {/* Brief description */}
                    <div>
                      <label className="block text-slate-400 font-medium mb-1">Issue Headline</label>
                      <input
                        type="text"
                        required
                        value={newIncidentForm.title}
                        onChange={(e) => setNewIncidentForm({ ...newIncidentForm, title: e.target.value })}
                        placeholder="Brief summary (e.g. Large soda spill causing slippage)"
                        className="w-full bg-slate-950 border border-slate-800 text-slate-200 rounded-lg p-2 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-400 font-medium mb-1">Full Description</label>
                      <textarea
                        required
                        rows={2}
                        value={newIncidentForm.description}
                        onChange={(e) => setNewIncidentForm({ ...newIncidentForm, description: e.target.value })}
                        placeholder="Provide details so our stadium volunteers can arrive prepared with the right gear..."
                        className="w-full bg-slate-950 border border-slate-800 text-slate-200 rounded-lg p-2 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submittingIncident}
                      className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold py-2 px-4 rounded-xl transition duration-200 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45"
                    >
                      <Plus className="h-4 w-4 stroke-[2.5]" />
                      {submittingIncident ? 'Submitting Dispatch...' : 'Submit Incident Report'}
                    </button>

                    {incidentSuccessMsg && (
                      <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-lg text-xs flex items-center gap-1.5 animate-fadeIn">
                        <CheckCircle2 className="h-4 w-4" />
                        {incidentSuccessMsg}
                      </div>
                    )}

                  </form>

                </div>

              </div>

            </div>

          </div>
        )}

        {/* OPERATIONS COMMAND CENTRAL VIEW */}
        {userRole === 'operator' && (
          <div className="space-y-6">
            
            {/* OPERATOR STATS ALERT BOARD */}
            <div className="relative overflow-hidden bg-slate-950 border border-slate-800 rounded-2xl shadow-2xl">
              <div 
                className="absolute inset-0 z-0 opacity-15 bg-cover bg-center" 
                style={{ backgroundImage: "url('https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&q=80&w=1200')" }} 
              />
              <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/90 to-transparent z-10" />
              <div className="relative z-20 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                    <h2 className="text-xl font-bold text-white font-display tracking-tight sm:text-2xl">
                      Stadium Control Room & Operational Dispatch
                    </h2>
                  </div>
                  <p className="text-xs text-slate-300 max-w-2xl">
                    Real-time crowd load forecasting, safety dispatcher panel, and GenAI decision intelligence consoles. Optimized for command room operators.
                  </p>
                </div>
                
                {/* Reset simulator helper */}
                <button
                  onClick={() => {
                    fetchAllData();
                    setDecisionAdvice(null);
                  }}
                  className="relative z-30 text-xs bg-slate-900/95 hover:bg-slate-850 border border-slate-800 text-slate-200 px-4 py-2.5 rounded-xl flex items-center gap-2 transition shadow-lg font-medium"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-emerald-400" />
                  Refresh Sensor Data
                </button>
              </div>
            </div>

            {/* LIVE GATE CONTROLS & PREDICTIVE ANALYTICS */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* LEFT COLUMN: VISUALIZERS & GATE LANE CONTROLLER */}
              <div className="lg:col-span-8 space-y-6">
                
                {/* RECHARTS CROWD DENSITY PREDICTIVE CHART */}
                <div className="bg-slate-900/80 rounded-2xl p-5 border border-slate-800 shadow-xl space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="h-5 w-5 text-emerald-400" />
                      <div>
                        <h3 className="text-base sm:text-lg font-bold text-white font-display">
                          Match Ingress Queue Load Predictions (T-4h to Kickoff)
                        </h3>
                        <p className="text-[10px] text-slate-400">
                          Predictive model based on transit schedules, vehicle volume, and match ticket scan logs
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded font-mono font-medium">
                      Peak Expected at T-1h (17:00)
                    </span>
                  </div>

                  {/* Recharts Area Chart */}
                  <div className="h-[260px] w-full bg-slate-950 p-3 rounded-xl border border-slate-800">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={predictions} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                        <defs>
                          <linearGradient id="colorGateA" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                            <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                          </linearGradient>
                          <linearGradient id="colorGateB" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.2}/>
                            <stop offset="95%" stopColor="#f43f5e" stopOpacity={0}/>
                          </linearGradient>
                          <linearGradient id="colorGateD" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.2}/>
                            <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                        <XAxis dataKey="time" stroke="#94a3b8" fontSize={11} />
                        <YAxis stroke="#94a3b8" label={{ value: 'Wait mins', angle: -90, position: 'insideLeft', fill: '#94a3b8', fontSize: 10 }} fontSize={11} />
                        <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#fff', fontSize: '11px' }} />
                        <Legend wrapperStyle={{ fontSize: '10px', paddingTop: '5px' }} />
                        <Area type="monotone" name="Gate A (North)" dataKey="gateALoad" stroke="#10b981" fillOpacity={1} fill="url(#colorGateA)" strokeWidth={2} />
                        <Area type="monotone" name="Gate B (East)" dataKey="gateBLoad" stroke="#f43f5e" fillOpacity={1} fill="url(#colorGateB)" strokeWidth={2} />
                        <Area type="monotone" name="Gate D (West)" dataKey="gateDLoad" stroke="#f59e0b" fillOpacity={1} fill="url(#colorGateD)" strokeWidth={2} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>

                </div>

                {/* INTERACTIVE SECURITY LANES ALLOCATION DEVICE (FLOW CONTROL) */}
                <div className="bg-slate-900/80 rounded-2xl p-5 border border-slate-800 shadow-xl space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <SlidersHorizontal className="h-5 w-5 text-emerald-400" />
                      <div>
                        <h3 className="text-base sm:text-lg font-bold text-white font-display">
                          Active Security Lanes & Flow Optimization
                        </h3>
                        <p className="text-[10px] text-slate-400">
                          Adjust open lanes to match passenger throughput and dynamically reduce predicted wait times.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {gates.map((gate) => (
                      <div
                        key={gate.id}
                        className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex flex-col justify-between space-y-3"
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <h4 className="text-xs sm:text-sm font-semibold text-white">{gate.name}</h4>
                            <p className="text-[10px] text-slate-500 font-mono">Sensors: active / total lanes</p>
                          </div>
                          
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                            gate.status === 'congested'
                              ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                              : gate.status === 'moderate'
                              ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                              : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          }`}>
                            {gate.status.toUpperCase()}
                          </span>
                        </div>

                        {/* Interactive lane indicator widgets */}
                        <div className="flex items-center justify-between bg-slate-900/80 p-2.5 rounded-lg border border-slate-800">
                          <div className="space-y-0.5">
                            <p className="text-[9px] text-slate-400 font-medium">Lanes Opened</p>
                            <p className="text-sm font-mono font-bold text-slate-200">
                              {gate.securityLanesActive} <span className="text-xs text-slate-500 font-normal">/ {gate.securityLanesTotal} active</span>
                            </p>
                          </div>

                          {/* Incrementor/Decrementor buttons */}
                          <div className="flex gap-1.5">
                            <button
                              onClick={() => handleAdjustLanes(gate.id, gate.securityLanesActive, -1)}
                              disabled={gate.securityLanesActive <= 1}
                              className="w-7 h-7 rounded bg-slate-950 hover:bg-slate-800 border border-slate-700 disabled:opacity-30 text-xs font-bold text-slate-300 transition flex items-center justify-center cursor-pointer"
                            >
                              -
                            </button>
                            <button
                              onClick={() => handleAdjustLanes(gate.id, gate.securityLanesActive, 1)}
                              disabled={gate.securityLanesActive >= gate.securityLanesTotal}
                              className="w-7 h-7 rounded bg-slate-950 hover:bg-slate-800 border border-slate-700 disabled:opacity-30 text-xs font-bold text-slate-300 transition flex items-center justify-center cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </div>

                        {/* Wait Time readouts */}
                        <div className="grid grid-cols-3 gap-2 text-center text-[10px] pt-1">
                          <div className="bg-slate-900 p-1.5 rounded border border-slate-800/60">
                            <p className="text-slate-500 font-medium">Current</p>
                            <p className="font-mono font-bold text-slate-200 text-xs mt-0.5">{gate.currentWaitTime}m</p>
                          </div>
                          <div className="bg-slate-900 p-1.5 rounded border border-slate-800/60">
                            <p className="text-slate-500 font-medium">In 30m</p>
                            <p className="font-mono font-bold text-slate-300 text-xs mt-0.5">{gate.predictedWaitTime30m}m</p>
                          </div>
                          <div className="bg-slate-900 p-1.5 rounded border border-slate-800/60">
                            <p className="text-slate-500 font-medium">In 60m</p>
                            <p className="font-mono font-bold text-slate-400 text-xs mt-0.5">{gate.predictedWaitTime60m}m</p>
                          </div>
                        </div>

                      </div>
                    ))}
                  </div>

                </div>

                {/* SIMULATE TRANSIT DISRUPTIONS (FOR TESTING REDIRECTION DECISIONS) */}
                <div className="bg-slate-900/80 rounded-2xl p-5 border border-slate-800 shadow-xl space-y-4">
                  <div className="flex items-center gap-2">
                    <SlidersHorizontal className="h-5 w-5 text-emerald-400" />
                    <div>
                      <h3 className="text-base sm:text-lg font-bold text-white font-display">
                        City Infrastructure Simulation Controls
                      </h3>
                      <p className="text-[10px] text-slate-400">
                        Trigger simulated transit disruptions to test the responsiveness and advice accuracy of the GenAI operations advisor.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                    {transitLines.map((line) => (
                      <div
                        key={line.id}
                        className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex flex-col justify-between gap-2.5"
                      >
                        <div>
                          <p className="text-xs font-semibold text-slate-200">{line.name}</p>
                          <p className="text-[10px] text-slate-500">
                            Current delay: <span className="font-semibold text-slate-300 font-mono">{line.delayMinutes} mins</span>
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleSimulateTransitDelay(line.id, line.delayMinutes)}
                            className="flex-1 bg-slate-900 hover:bg-slate-800 text-[10px] text-amber-400 font-semibold py-1.5 px-2 rounded border border-slate-800 transition text-center"
                          >
                            + Delay
                          </button>
                          {line.delayMinutes > 0 && (
                            <button
                              onClick={() => handleResetTransit(line.id)}
                              className="bg-rose-500/15 hover:bg-rose-500/25 text-[10px] text-rose-400 font-semibold p-1.5 rounded border border-rose-500/20 transition"
                              title="Clear Delay"
                            >
                              Reset
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                </div>

              </div>

              {/* RIGHT COLUMN: REAL-TIME INCIDENTS & STRATEGIC ADVISORY */}
              <div className="lg:col-span-4 space-y-6">
                
                {/* DISPATCH TERMINAL: REAL-TIME INCIDENTS MONITOR */}
                <div className="bg-slate-900/80 rounded-2xl border border-slate-800 shadow-2xl flex flex-col min-h-[460px]">
                  
                  {/* Monitor Header */}
                  <div className="p-4 border-b border-slate-800 bg-slate-900 flex items-center justify-between rounded-t-2xl">
                    <div className="flex items-center gap-2">
                      <div className="h-8 w-8 rounded-lg bg-rose-500/10 flex items-center justify-center border border-rose-500/20">
                        <Shield className="h-4.5 w-4.5 text-rose-400" />
                      </div>
                      <div>
                        <h3 className="text-xs sm:text-sm font-bold text-white font-display">
                          Active Incidents Board
                        </h3>
                        <p className="text-[10px] text-rose-400">
                          Fan Reported • Volunteer Dispatch Line
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Incident List Area */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-950/60 custom-scrollbar max-h-[300px]">
                    {incidents.length === 0 ? (
                      <p className="text-slate-500 text-xs text-center py-8">No active incidents reported. Stadium secure.</p>
                    ) : (
                      incidents.map((inc) => (
                        <div
                          key={inc.id}
                          onClick={() => setSelectedIncidentId(inc.id === selectedIncidentId ? null : inc.id)}
                          className={`p-3.5 rounded-xl border transition text-xs space-y-2 cursor-pointer ${
                            inc.id === selectedIncidentId
                              ? 'bg-slate-900 border-emerald-500/40 shadow-md shadow-emerald-500/5'
                              : 'bg-slate-900/50 border-slate-800 hover:border-slate-700'
                          }`}
                        >
                          <div className="flex justify-between items-start gap-2">
                            <span className={`text-[9px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded ${
                              inc.severity === 'critical'
                                ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                                : inc.severity === 'high'
                                ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30'
                                : inc.severity === 'medium'
                                ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                                : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            }`}>
                              {inc.severity.toUpperCase()}
                            </span>
                            
                            <span className={`text-[9px] font-semibold px-2 py-0.5 rounded ${
                              inc.status === 'resolved'
                                ? 'bg-emerald-500/10 text-emerald-400'
                                : inc.status === 'in-progress'
                                ? 'bg-teal-500/10 text-teal-400'
                                : inc.status === 'assigned'
                                ? 'bg-blue-500/10 text-blue-400'
                                : 'bg-rose-500/10 text-rose-400 animate-pulse'
                            }`}>
                              {inc.status}
                            </span>
                          </div>

                          <div className="space-y-0.5">
                            <h4 className="font-bold text-white leading-snug">{inc.title}</h4>
                            <p className="text-[10px] text-slate-400 flex items-center gap-1">
                              <MapPin className="h-3 w-3" /> {inc.location}
                            </p>
                          </div>

                          <p className="text-slate-300 text-[11px] leading-relaxed line-clamp-2">
                            {inc.description}
                          </p>

                          <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1.5 border-t border-slate-800/60 font-mono">
                            <span>{new Date(inc.reportedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                            <span>Assigned: <strong className="text-slate-300 font-sans font-medium">{inc.assignedTo || 'Unassigned'}</strong></span>
                          </div>

                          {/* ACCORDION EXPANSION (Incident Controls & AI SOP Guidelines) */}
                          <AnimatePresence>
                            {inc.id === selectedIncidentId && (
                              <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                className="pt-3 border-t border-slate-800 mt-2 space-y-3 overflow-hidden text-xs"
                                onClick={(e) => e.stopPropagation()}
                              >
                                {/* Quick Assign Action */}
                                <div className="space-y-1 bg-slate-950 p-2.5 rounded-lg border border-slate-800">
                                  <label className="block text-[10px] text-slate-400">Assign Dispatch Responder Team:</label>
                                  <div className="flex gap-2">
                                    <input
                                      type="text"
                                      placeholder="e.g. Clean Team A, Medic Unit 2"
                                      value={assigneeName}
                                      onChange={(e) => setAssigneeName(e.target.value)}
                                      className="flex-1 bg-slate-900 border border-slate-850 rounded px-2 py-1 text-xs text-white"
                                    />
                                    <button
                                      onClick={() => {
                                        if (assigneeName.trim()) {
                                          handleUpdateIncidentStatus(inc.id, 'assigned', assigneeName);
                                          setAssigneeName('');
                                        }
                                      }}
                                      className="bg-slate-800 hover:bg-slate-700 text-white px-2.5 py-1 rounded transition text-[10px]"
                                    >
                                      Assign
                                    </button>
                                  </div>
                                </div>

                                {/* Status progression controls */}
                                <div className="flex justify-between items-center bg-slate-950 p-2.5 rounded-lg border border-slate-800">
                                  <span className="text-[10px] text-slate-400">Update Status:</span>
                                  <div className="flex gap-1">
                                    <button
                                      onClick={() => handleUpdateIncidentStatus(inc.id, 'in-progress')}
                                      className="bg-teal-500/10 text-teal-400 hover:bg-teal-500/20 px-2 py-1 rounded text-[10px] transition font-medium"
                                    >
                                      In Progress
                                    </button>
                                    <button
                                      onClick={() => handleUpdateIncidentStatus(inc.id, 'resolved')}
                                      className="bg-emerald-500 text-slate-950 hover:bg-emerald-400 px-2 py-1 rounded text-[10px] transition font-bold"
                                    >
                                      Resolve
                                    </button>
                                  </div>
                                </div>

                                {/* GENAI STANDARDS GUIDELINES ACTION */}
                                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-2">
                                  <div className="flex justify-between items-center">
                                    <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1">
                                      <Sparkles className="h-3.5 w-3.5" />
                                      GenAI Response Protocol
                                    </span>
                                    {!inc.aiGuideline && (
                                      <button
                                        onClick={() => handleGenerateSop(inc.id)}
                                        disabled={generatingSopId === inc.id}
                                        className="text-[9px] bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold px-2.5 py-1 rounded transition flex items-center gap-1 cursor-pointer"
                                      >
                                        {generatingSopId === inc.id ? 'Generating SOP...' : 'Generate SOP'}
                                      </button>
                                    )}
                                  </div>

                                  {inc.aiGuideline ? (
                                    <div className="text-[10px] text-slate-300 font-mono whitespace-pre-line leading-relaxed bg-slate-900/50 p-2 rounded border border-slate-850 max-h-[140px] overflow-y-auto">
                                      {inc.aiGuideline}
                                    </div>
                                  ) : (
                                    <p className="text-[10px] text-slate-500 leading-normal font-sans">
                                      Use our custom server-side GenAI SOP tool to generate standard safe response protocols tailored specifically to this category, location, and severity level.
                                    </p>
                                  )}
                                </div>

                              </motion.div>
                            )}
                          </AnimatePresence>

                        </div>
                      ))
                    )}
                  </div>

                  {/* strategic help banner */}
                  <div className="p-3 bg-slate-900 border-t border-slate-800 rounded-b-2xl">
                    <p className="text-[10px] text-slate-400 leading-normal flex items-start gap-1.5">
                      <Info className="h-4 w-4 text-emerald-400 flex-shrink-0" />
                      Select any active incident above to assign volunteer teams, transition their lifecycle status, or run the custom GenAI Standard Operating Procedure (SOP) safety planner.
                    </p>
                  </div>

                </div>

                {/* AI DECISION SUPPORT CONSOLE (FOR VENUE DIRECTOR) */}
                <div className="bg-slate-900/80 rounded-2xl p-5 border border-slate-800 shadow-xl space-y-4">
                  <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-lg bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20">
                      <Sparkles className="h-4.5 w-4.5 text-emerald-400" />
                    </div>
                    <div>
                      <h3 className="text-base sm:text-lg font-bold text-white font-display">
                        AI Operational Decision Consultant
                      </h3>
                      <p className="text-[10px] text-emerald-400">
                        Senior Venue Director Tactical Advisor
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-slate-400">
                    Submit complex scenario disruptions (such as extreme transit delays, queue surges, or severe weather) to receive high-level tactical advice factoring in all current stadium metrics:
                  </p>

                  {/* Scenarios Preset Grid */}
                  <div className="grid grid-cols-1 gap-2">
                    <button
                      onClick={() => {
                        setDecisionQuestion('Transit Alert: Shuttle North has a 12m delay and is 95% full. How do we redistribute arriving crowd?');
                        handleGetDecisionSupport('Transit Alert: Shuttle North has a 12m delay and is 95% full. How do we redistribute arriving crowd?');
                      }}
                      className="text-left text-[11px] bg-slate-950 hover:bg-slate-900 border border-slate-850 p-2.5 rounded-lg text-slate-300 transition flex justify-between items-center group cursor-pointer"
                    >
                      <span>🚌 Shuttle North is delayed and crowded. Redistribution advice?</span>
                      <ChevronRight className="h-3.5 w-3.5 text-slate-500 group-hover:text-emerald-400 transition" />
                    </button>
                    <button
                      onClick={() => {
                        setDecisionQuestion('Gate B ticket scanners are breaking down causing high congestion. What are the best redirection actions?');
                        handleGetDecisionSupport('Gate B ticket scanners are breaking down causing high congestion. What are the best redirection actions?');
                      }}
                      className="text-left text-[11px] bg-slate-950 hover:bg-slate-900 border border-slate-850 p-2.5 rounded-lg text-slate-300 transition flex justify-between items-center group cursor-pointer"
                    >
                      <span>⚡ Turnstiles at Gate B offline. Redirection plan?</span>
                      <ChevronRight className="h-3.5 w-3.5 text-slate-500 group-hover:text-emerald-400 transition" />
                    </button>
                  </div>

                  {/* Scenario text input */}
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={decisionQuestion}
                        onChange={(e) => setDecisionQuestion(e.target.value)}
                        placeholder="Describe custom tactical scenario disruption..."
                        className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
                      />
                      <button
                        onClick={() => handleGetDecisionSupport()}
                        disabled={isDecisionLoading || !decisionQuestion.trim()}
                        className="bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                      >
                        Ask Director
                      </button>
                    </div>
                  </div>

                  {/* Advice Readout Area */}
                  {isDecisionLoading && (
                    <div className="flex items-center gap-2.5 bg-slate-950 p-4 rounded-xl border border-slate-800 animate-pulse">
                      <div className="w-4 h-4 rounded-full border-2 border-emerald-400 border-t-transparent animate-spin" />
                      <span className="text-xs text-slate-400 font-medium">GenAI Strategic Consultant is processing metrics & evaluating risks...</span>
                    </div>
                  )}

                  {decisionAdvice && !isDecisionLoading && (
                    <div className="p-4 bg-emerald-500/5 rounded-xl border border-emerald-500/20 text-xs text-emerald-300 leading-relaxed space-y-2 font-display">
                      <div className="flex items-center gap-1.5 font-bold text-emerald-400 text-sm">
                        <Sparkles className="h-4.5 w-4.5" />
                        AI Strategic Consultation Response:
                      </div>
                      <div className="whitespace-pre-line text-slate-200 leading-relaxed font-sans text-xs">
                        {decisionAdvice}
                      </div>
                    </div>
                  )}

                </div>

              </div>

            </div>

          </div>
        )}

        {/* HOST STADIUM SHOWCASE GALLERY */}
        <section className="mt-12 pt-10 border-t border-slate-800/80 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[10px] font-bold text-emerald-400 font-mono uppercase">
                🏟️ FIFA 2026™ Host Cities
              </div>
              <h3 className="text-xl sm:text-2xl font-extrabold font-display text-white tracking-tight">
                FIFA World Cup 2026™ Host Stadiums
              </h3>
              <p className="text-xs text-slate-400 max-w-2xl">
                Explore the tournament's landmark arenas. Each stadium incorporates state-of-the-art transit linkages, advanced climate-controlled covers, and integrated high-fidelity accessible routing.
              </p>
            </div>
            <div className="text-[10px] text-slate-500 font-mono border border-slate-800 px-3 py-1.5 rounded-lg bg-slate-950">
              ⚡ LIVE STADIUM METRICS ACTIVE
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                id: 'bc-place',
                name: 'BC Place Stadium',
                city: 'Vancouver, Canada',
                capacity: '54,500',
                feature: 'Dynamic Cable Net Roof & LED Crown',
                role: 'Host to 7 Matches',
                img: 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&q=80&w=600',
                elevatorCount: 8,
                transitModes: 'SkyTrain (Expo Line), AquaBus',
                adaSeats: '450 Dedicated Wheelchair/Companion Spots'
              },
              {
                id: 'azteca',
                name: 'Estadio Azteca',
                city: 'Mexico City, Mexico',
                capacity: '87,523',
                feature: 'Historic Colosseum Altitude Venue',
                role: 'Opening Match Host Venue',
                img: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&q=80&w=600',
                elevatorCount: 12,
                transitModes: 'Tren Ligero, Metro Line 2',
                adaSeats: '620 Accessible Companion Seating'
              },
              {
                id: 'metlife',
                name: 'MetLife Stadium',
                city: 'New York New Jersey, USA',
                capacity: '82,500',
                feature: 'Full Open-Air Multi-Tier Arena',
                role: 'FIFA World Cup 2026™ Final Venue',
                img: 'https://images.unsplash.com/photo-1564349683136-77e08dba1ef7?auto=format&fit=crop&q=80&w=600',
                elevatorCount: 10,
                transitModes: 'NJ Transit Meadowlands Rail',
                adaSeats: '800 Accessible Seating Locations'
              },
              {
                id: 'mercedes',
                name: 'Mercedes-Benz Stadium',
                city: 'Atlanta, USA',
                capacity: '71,000',
                feature: 'Retractable Pinwheel Roof & 360° Halo Board',
                role: 'Semi-Final Match Host Venue',
                img: 'https://images.unsplash.com/photo-1517649763962-0c623066013b?auto=format&fit=crop&q=80&w=600',
                elevatorCount: 14,
                transitModes: 'MARTA Rail (GWCC/CNN Station)',
                adaSeats: '750 Fully Integrated ADA Seats'
              }
            ].map((stadium) => (
              <motion.div
                key={stadium.id}
                whileHover={{ y: -4 }}
                className="group relative overflow-hidden rounded-2xl bg-slate-900 border border-slate-800/80 shadow-lg flex flex-col justify-between"
              >
                {/* Image header */}
                <div className="relative h-44 overflow-hidden">
                  <img
                    src={stadium.img}
                    alt={stadium.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-transparent" />
                  
                  {/* Category Pill */}
                  <span className="absolute top-3 left-3 bg-slate-950/90 text-emerald-400 text-[9px] font-bold font-mono px-2 py-1 rounded-md border border-emerald-500/20 shadow-md">
                    {stadium.role}
                  </span>
                </div>

                {/* Body Content */}
                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-bold text-white font-display group-hover:text-emerald-400 transition">
                        {stadium.name}
                      </h4>
                      <span className="text-[10px] font-mono font-bold text-slate-500">
                        {stadium.capacity} Cap
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1">
                      <MapPin className="h-3 w-3 text-slate-500" />
                      {stadium.city}
                    </p>
                    <p className="text-[11px] text-slate-300 mt-2 font-sans italic line-clamp-2">
                      "{stadium.feature}"
                    </p>
                  </div>

                  {/* Technical Fast Facts */}
                  <div className="bg-slate-950/60 p-2.5 rounded-lg border border-slate-850 space-y-1 text-[10px] font-mono">
                    <div className="flex justify-between">
                      <span className="text-slate-500">TRANSIT LINK:</span>
                      <span className="text-slate-300 font-medium truncate max-w-[110px]" title={stadium.transitModes}>
                        {stadium.transitModes}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">ELEVATORS:</span>
                      <span className="text-emerald-400 font-bold">{stadium.elevatorCount} active</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">ADA SEATS:</span>
                      <span className="text-yellow-400 font-medium truncate max-w-[110px]" title={stadium.adaSeats}>
                        {stadium.adaSeats}
                      </span>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </section>

      </main>

      {/* FOOTER */}
      <footer className="border-t border-slate-800 bg-slate-900/40 py-6 px-4 text-center text-xs text-slate-500 mt-12">
        <div className="max-w-7xl mx-auto space-y-2">
          <p>
            FIFA World Cup 2026™ Stadium Operations & Fan Assistance Hub • Built with React, Tailwind v4, & Gemini AI
          </p>
          <p className="text-[10px] text-slate-600">
            For visual reference only. Actual matchday operations are governed by official venue protocols.
          </p>
        </div>
      </footer>

    </div>
  );
}
