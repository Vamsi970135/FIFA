import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';
import { Incident, TransitLine, GateStatus, CrowdPredictionPoint } from './src/types';

dotenv.config();

// Initialize Gemini API client on the server side
// Always use GEMINI_API_KEY from environment variables and set telemetry header.
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || '',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const app = express();
const PORT = 3000;

app.use(express.json());

// IN-MEMORY DATA STORAGE (Holds operations state)
let transitLines: TransitLine[] = [
  {
    id: 'tr-1',
    name: 'Metrolink Gold Line Train',
    type: 'train',
    status: 'on-time',
    delayMinutes: 0,
    capacityPercentage: 45,
    frequencyMinutes: 10,
    nextArrival: '4 min',
    incidents: [],
  },
  {
    id: 'tr-2',
    name: 'FIFA Express Shuttle North',
    type: 'shuttle',
    status: 'delayed',
    delayMinutes: 12,
    capacityPercentage: 95,
    frequencyMinutes: 5,
    nextArrival: '15 min',
    incidents: ['Heavy pre-match vehicle congestion on North expressway artery.'],
  },
  {
    id: 'tr-3',
    name: 'Metro Transit Subway Red Line',
    type: 'subway',
    status: 'on-time',
    delayMinutes: 0,
    capacityPercentage: 72,
    frequencyMinutes: 6,
    nextArrival: '2 min',
    incidents: [],
  },
  {
    id: 'tr-4',
    name: 'Downtown Rapid Link Bus 102',
    type: 'bus',
    status: 'crowded',
    delayMinutes: 3,
    capacityPercentage: 88,
    frequencyMinutes: 8,
    nextArrival: '5 min',
    incidents: [],
  },
  {
    id: 'tr-5',
    name: 'Stadium East Link Bus 200',
    type: 'bus',
    status: 'suspended',
    delayMinutes: 0,
    capacityPercentage: 0,
    frequencyMinutes: 15,
    nextArrival: 'N/A',
    incidents: ['Temporary route suspension due to security sweep near Eastern Plaza.'],
  },
];

let gateStatuses: GateStatus[] = [
  {
    id: 'gate-a',
    name: 'Gate A - North (Family & General)',
    currentWaitTime: 8,
    predictedWaitTime30m: 12,
    predictedWaitTime60m: 25,
    status: 'smooth',
    securityLanesActive: 8,
    securityLanesTotal: 10,
  },
  {
    id: 'gate-b',
    name: 'Gate B - East (General Admissions)',
    currentWaitTime: 38,
    predictedWaitTime30m: 45,
    predictedWaitTime60m: 20,
    status: 'congested',
    securityLanesActive: 6,
    securityLanesTotal: 12,
  },
  {
    id: 'gate-c',
    name: 'Gate C - South (VIP & Press)',
    currentWaitTime: 4,
    predictedWaitTime30m: 5,
    predictedWaitTime60m: 8,
    status: 'smooth',
    securityLanesActive: 4,
    securityLanesTotal: 4,
  },
  {
    id: 'gate-d',
    name: 'Gate D - West (General Admissions)',
    currentWaitTime: 18,
    predictedWaitTime30m: 25,
    predictedWaitTime60m: 35,
    status: 'moderate',
    securityLanesActive: 7,
    securityLanesTotal: 10,
  },
];

const crowdPredictions: CrowdPredictionPoint[] = [
  { time: '14:00', gateALoad: 10, gateBLoad: 15, gateCLoad: 5, gateDLoad: 12, totalIncoming: 420 },
  { time: '15:00', gateALoad: 25, gateBLoad: 40, gateCLoad: 12, gateDLoad: 22, totalIncoming: 990 },
  { time: '16:00', gateALoad: 55, gateBLoad: 85, gateCLoad: 18, gateDLoad: 48, totalIncoming: 2060 },
  { time: '17:00', gateALoad: 82, gateBLoad: 95, gateCLoad: 22, gateDLoad: 78, totalIncoming: 2770 }, // Peak Match Entry
  { time: '17:30', gateALoad: 65, gateBLoad: 70, gateCLoad: 15, gateDLoad: 55, totalIncoming: 2050 },
  { time: '18:00', gateALoad: 20, gateBLoad: 25, gateCLoad: 8, gateDLoad: 15, totalIncoming: 680 },
];

let incidents: Incident[] = [
  {
    id: 'inc-1',
    title: 'Beverage spill near Section 104 staircase entrance',
    description: 'Large soda spill near the main stairs of Section 104 causing slipping hazard. Needs immediate cleanup.',
    category: 'facility',
    severity: 'medium',
    location: 'Section 104 Entrance',
    status: 'assigned',
    reportedAt: new Date(Date.now() - 30 * 60000).toISOString(),
    assignedTo: 'Volunteer Cleanup Team Blue',
    aiGuideline: `1. Cordon off the Section 104 staircase spill area with caution cones immediately.
2. Apply high-absorbency mop compounds to soak up syrup residue.
3. Clean and dry-buff the concrete floor to eliminate slipperiness.
4. Log completion with Team Blue supervisor.`,
  },
  {
    id: 'inc-2',
    title: 'Congestion spike at Gate B turnstiles',
    description: 'Gate B ticket scanning device #3 is currently offline. Crowd density is building and fans are becoming anxious.',
    category: 'crowd',
    severity: 'high',
    location: 'Gate B North Side',
    status: 'reported',
    reportedAt: new Date(Date.now() - 15 * 60000).toISOString(),
    assignedTo: null,
    aiGuideline: null,
  },
  {
    id: 'inc-3',
    title: 'Lost child in yellow Brazil jersey near VIP lift',
    description: 'A 7-year-old boy in a yellow Brazil jersey separated from family near VIP Lift Level 2. Speaks Spanish and basic English.',
    category: 'security',
    severity: 'high',
    location: 'VIP Elevator Lobby - Level 2',
    status: 'in-progress',
    reportedAt: new Date(Date.now() - 10 * 60000).toISOString(),
    assignedTo: 'Plaza Security Team 4',
    aiGuideline: `1. Maintain two-officer contact with the child in a quiet space; do not leave child alone.
2. Provide water and comfort. Do not broadcast the child's full name over main public intercom.
3. Coordinate with Stadium Command Center to match registrations and check ticketing IDs.
4. Hand off to confirmed legal parent/guardian and document ID details.`,
  },
];

// --- API ENDPOINTS ---

// 1. Get Transit Feeds
app.get('/api/transit', (req, res) => {
  res.json(transitLines);
});

// 2. Modify Transit Line (Operators can update/delay transit status to simulate real situations)
app.patch('/api/transit/:id', (req, res) => {
  const { id } = req.params;
  const updates = req.body;
  transitLines = transitLines.map((line) => {
    if (line.id === id) {
      return { ...line, ...updates };
    }
    return line;
  });
  res.json({ success: true, transitLines });
});

// 3. Get Gate Queue and Predictions
app.get('/api/gates', (req, res) => {
  res.json({
    gates: gateStatuses,
    predictions: crowdPredictions,
  });
});

// 4. Update Gate Configuration (Simulate lane activation to optimize flow)
app.patch('/api/gates/:id', (req, res) => {
  const { id } = req.params;
  const { securityLanesActive } = req.body;

  gateStatuses = gateStatuses.map((gate) => {
    if (gate.id === id) {
      const active = Math.min(Math.max(1, securityLanesActive), gate.securityLanesTotal);
      // Recalculate wait times based on lanes active (simple simulation: more lanes = less wait time)
      const baseWait = gate.currentWaitTime;
      const originalActive = gate.securityLanesActive;
      const ratio = originalActive / active;
      const newWaitTime = Math.max(1, Math.round(baseWait * ratio));
      const newStatus = newWaitTime > 30 ? 'congested' : newWaitTime > 15 ? 'moderate' : 'smooth';
      return {
        ...gate,
        securityLanesActive: active,
        currentWaitTime: newWaitTime,
        predictedWaitTime30m: Math.max(1, Math.round(gate.predictedWaitTime30m * ratio)),
        predictedWaitTime60m: Math.max(1, Math.round(gate.predictedWaitTime60m * ratio)),
        status: newStatus,
      };
    }
    return gate;
  });

  res.json({ success: true, gates: gateStatuses });
});

// 5. Incidents endpoints
app.get('/api/incidents', (req, res) => {
  res.json(incidents);
});

// Create new Incident (fans or staff reporting)
app.post('/api/incidents', (req, res) => {
  const { title, description, category, severity, location } = req.body;
  if (!title || !description || !category || !severity || !location) {
    res.status(400).json({ error: 'Missing required incident fields.' });
    return;
  }

  const newIncident: Incident = {
    id: `inc-${Date.now()}`,
    title,
    description,
    category,
    severity,
    location,
    status: 'reported',
    reportedAt: new Date().toISOString(),
    assignedTo: null,
    aiGuideline: null,
  };

  incidents.unshift(newIncident);
  res.status(201).json(newIncident);
});

// Update Incident Status/Assignment
app.patch('/api/incidents/:id', (req, res) => {
  const { id } = req.params;
  const updates = req.body;

  incidents = incidents.map((inc) => {
    if (inc.id === id) {
      return { ...inc, ...updates };
    }
    return inc;
  });

  const updatedIncident = incidents.find((inc) => inc.id === id);
  res.json(updatedIncident);
});

// --- GEMINI POWERED ENDPOINTS (SERVER-SIDE) ---

// 6. Multilingual Transit & Stadium GenAI Chat
app.post('/api/gemini/chat', async (req, res) => {
  const { message, chatHistory, userRole } = req.body;

  if (!message) {
    res.status(400).json({ error: 'Message content is required.' });
    return;
  }

  try {
    // Inject contextual stadium intelligence so Gemini can answer correctly with real facts
    const systemPrompt = `You are "FIFA CopaAssist 2026", a friendly, official multilingual GenAI assistant for the FIFA World Cup 2026 Stadium Operations and Tournament Experience.
The user is a ${userRole === 'operator' ? 'Stadium Staff/Volunteer/Organizer' : 'Tournament Spectator/Fan'}.

STADIUM CURRENT DATA:
- Transit System: ${JSON.stringify(transitLines.map(t => `${t.name} (${t.type}): status is ${t.status}, delay is ${t.delayMinutes}m, capacity is ${t.capacityPercentage}%, next arrival ${t.nextArrival}`))}.
- Stadium Gate Waiting Times: ${JSON.stringify(gateStatuses.map(g => `${g.name}: current wait is ${g.currentWaitTime} minutes, predicted in 30m is ${g.predictedWaitTime30m}m, predicted in 60m is ${g.predictedWaitTime60m}m, security lanes active ${g.securityLanesActive}/${g.securityLanesTotal}`))}.
- Total Active Incidents: ${incidents.filter(i => i.status !== 'resolved').length} active issues currently being handled.

DIRECTIONS & SERVICES GUIDELINES:
- Sustainability: Fan transport is 100% optimized via public transport. Fans showing a match ticket ride Gold Line Metrolink & Subway free! Commend eco-friendly choices. Zero-single-use plastic inside stadium. Reusable cups available at stations.
- Accessibility: All gates support step-free wheelchair access, but Gate C (South VIP) and Gate A (North) have dedicated low-stress sensory entry lanes and elevator assists. Audio descriptive headsets are available at Guest Services at Gate A.
- Transportation: Fans are advised to enter via the gate corresponding to their match ticket section (Gate A: Sections 100-120; Gate B: Sections 121-140; Gate C: VIP/Press; Gate D: Sections 141-160).
- Translation: Speak in the language the user speaks to you (English, Spanish, French, Portuguese, Arabic, etc.). Be extremely helpful, succinct, and professional. Avoid markdown list clutter. Keep responses under 150 words. Do not make up information not in the data, if unsure, advise consulting guest services at Gate A.`;

    const chat = ai.chats.create({
      model: 'gemini-3.5-flash',
      config: {
        systemInstruction: systemPrompt,
      },
    });

    // Populate history if available
    if (chatHistory && chatHistory.length > 0) {
      // The API format for chats history is to set history directly or let SDK handle.
      // We can also just send the latest message with a prompt concatenating the context
    }

    const response = await chat.sendMessage({ message });
    res.json({ reply: response.text });
  } catch (error: any) {
    console.log('Operations chat fallback engaged.');
    res.json({ reply: 'Apologies, I encountered an issue retrieving real-time operations data. Please consult Guest Services at Gate A.' });
  }
});

// 7. GenAI Incident SOP Generator (Generates step-by-step SOP for a staff incident)
app.post('/api/gemini/resolve-incident', async (req, res) => {
  const { incidentId } = req.body;
  if (!incidentId) {
    res.status(400).json({ error: 'Incident ID is required.' });
    return;
  }

  const incident = incidents.find((i) => i.id === incidentId);
  if (!incident) {
    res.status(404).json({ error: 'Incident not found.' });
    return;
  }

  try {
    const prompt = `Generate a standard operating procedure (SOP) with step-by-step resolution actions for our stadium volunteers and staff to handle this incident safely and quickly during the FIFA World Cup match:

INCIDENT REPORT DETAILS:
- Title: ${incident.title}
- Description: ${incident.description}
- Category: ${incident.category}
- Severity: ${incident.severity}
- Reported Location: ${incident.location}

Provide exactly 4 clear, action-oriented, numbered steps. Keep it professional, localized, safe, and actionable for match-day volunteers. Format it as plain text with line breaks (no markdown formatting like asterisks or hashtags, just numbers).`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
    });

    const stepsText = response.text || '1. Coordinate with stadium operations.\n2. Secure the reported area.\n3. Assist any affected spectators.\n4. Log resolution with dispatch.';

    // Store the generated guideline in-memory
    incidents = incidents.map((inc) => {
      if (inc.id === incidentId) {
        return { ...inc, aiGuideline: stepsText };
      }
      return inc;
    });

    res.json({ aiGuideline: stepsText });
  } catch (error: any) {
    console.log('Incident SOP fallback engaged.');
    const stepsText = '1. Coordinate with stadium operations.\n2. Secure the reported area.\n3. Assist any affected spectators.\n4. Log resolution with dispatch.';
    // Store the generated guideline in-memory
    incidents = incidents.map((inc) => {
      if (inc.id === incidentId) {
        return { ...inc, aiGuideline: stepsText };
      }
      return inc;
    });
    res.json({ aiGuideline: stepsText });
  }
});

// 8. GenAI Decision Support Analyst (Provides high-level strategic redirection advice based on current state)
app.post('/api/gemini/decision-support', async (req, res) => {
  const { question } = req.body;
  if (!question) {
    res.status(400).json({ error: 'A question or scenario description is required.' });
    return;
  }

  try {
    const contextPrompt = `You are the "FIFA 2026 Senior Operations Consultant". Provide expert, high-priority strategic decision support to the venue director based on current stadium and city infrastructure status:

CURRENT FEEDS & ANOMALIES:
1. Transit Status: ${JSON.stringify(transitLines.map(t => `${t.name}: status is ${t.status}, delay ${t.delayMinutes}m, capacity ${t.capacityPercentage}%, arrival ${t.nextArrival}`))}
2. Gate Queues: ${JSON.stringify(gateStatuses.map(g => `${g.name}: wait time ${g.currentWaitTime} minutes, lanes active ${g.securityLanesActive}/${g.securityLanesTotal}`))}
3. Unresolved Incidents: ${JSON.stringify(incidents.filter(i => i.status !== 'resolved').map(i => `${i.title} (${i.severity} severity) at ${i.location}`))}

QUESTION/SCENARIO FROM STADIUM DIRECTOR:
"${question}"

Analyze the scenario incorporating predictive analytics (gate entry trends, transit delays, capacity loads). Generate a professional tactical response advising on:
- Immediate crowd redistribution strategies.
- Specific transit redeployment recommendations (such as dispatching backup shuttles, or advising route alterations).
- Safety precautions or communication advisories to broadcast to spectators.

Keep the advice concise, realistic, and framed for peak tournament crowd scenarios. Limit to 3 short bullet points, each starting with a clear directive name (e.g. "CROWD ROUTING: ...").`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: contextPrompt,
    });

    res.json({ advice: response.text });
  } catch (error: any) {
    console.log('Decision support advisor fallback engaged.');
    res.json({ advice: 'CROWD ROUTING: Monitor gate capacity and direct incoming fans to Gate C or VIP entrances if general lanes are congested.\nTRANSIT REDEPLOYMENT: Coordinate with Metrolink operators to increase Gold Line train frequency as peak crowd hours approach.\nCOMMUNICATION: Broadcast regular public service announcements regarding step-free access routes and local shuttle availability.' });
  }
});

// Helper for weather codes
function getWeatherDescription(code: number): string {
  if (code === 0) return 'Clear sky';
  if (code === 1 || code === 2 || code === 3) return 'Mainly clear, partly cloudy, or overcast';
  if (code >= 45 && code <= 48) return 'Foggy';
  if (code >= 51 && code <= 55) return 'Drizzle';
  if (code >= 61 && code <= 65) return 'Rainy';
  if (code >= 71 && code <= 77) return 'Snowy';
  if (code >= 80 && code <= 82) return 'Rain showers';
  if (code >= 95 && code <= 99) return 'Thunderstorm';
  return 'Overcast';
}

// Cache variable for weather API and Gemini suggestions to prevent rate limit issues
let weatherCache: { timestamp: number; data: any } | null = null;

// 9. Weather Forecast & Comfort Advisor (Open-Meteo API + GenAI suggestions)
app.get('/api/weather', async (req, res) => {
  // Check if cache exists and is younger than 30 minutes
  if (weatherCache && (Date.now() - weatherCache.timestamp < 30 * 60 * 1000)) {
    return res.json(weatherCache.data);
  }

  let weatherData = {
    currentTemp: 16.5,
    feelsLike: 15.8,
    condition: 'Light Drizzle',
    rainProbability: 75,
    rainAmount: 1.2,
    windSpeed: 14,
  };

  try {
    const apiRes = await fetch('https://api.open-meteo.com/v1/forecast?latitude=49.2768&longitude=-123.1120&current=temperature_2m,apparent_temperature,precipitation,rain,weather_code,wind_speed_10m&hourly=precipitation_probability&forecast_days=1');
    if (apiRes.ok) {
      const data = await apiRes.json();
      const current = data.current || {};
      const hourly = data.hourly || {};
      
      const nextPrecipProbs = hourly.precipitation_probability ? hourly.precipitation_probability.slice(0, 3) : [75];
      const avgPrecipProb = Math.round(nextPrecipProbs.reduce((a: number, b: number) => a + b, 0) / nextPrecipProbs.length);

      weatherData = {
        currentTemp: current.temperature_2m ?? 16.5,
        feelsLike: current.apparent_temperature ?? 15.8,
        condition: getWeatherDescription(current.weather_code ?? 51),
        rainProbability: avgPrecipProb,
        rainAmount: current.rain ?? 1.2,
        windSpeed: current.wind_speed_10m ?? 14,
      };
    }
  } catch (error) {
    console.warn('Weather fetch failed, using realistic Vancouver BC Place fallback:', error);
  }

  try {
    const prompt = `You are the FIFA 2026 Stadium Weather & Crowd Coordinator for Vancouver BC Place Stadium.
The retractable roof state is dynamically adjusted based on weather:
- If current temperature < 10°C or rain > 0.5mm or rain probability > 60%, the retractable roof is CLOSED.
- Otherwise, the retractable roof is OPEN.

CURRENT LIVE WEATHER DATA:
- Temperature: ${weatherData.currentTemp}°C
- Apparent Temp (Feels Like): ${weatherData.feelsLike}°C
- Condition: ${weatherData.condition}
- Rain Probability (Next 3h): ${weatherData.rainProbability}%
- Rain Volume: ${weatherData.rainAmount}mm
- Wind Speed: ${weatherData.windSpeed} km/h

Generate stadium entry recommendations and comfort advice based on this weather. Use the requested JSON response schema.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            entryTimes: {
              type: Type.STRING,
              description: 'A 1-sentence recommendation on specific stadium entry windows to stay comfortable (e.g. "We recommend arriving early between 15:00 and 16:00 to avoid cold and wet queues before gates get crowded.")',
            },
            comfortAdvice: {
              type: Type.ARRAY,
              items: {
                type: Type.STRING,
              },
              description: 'List of 2 specific clothing/comfort or stadium amenity recommendations based on current weather.',
            },
            roofStatus: {
              type: Type.STRING,
              description: 'Must be one of: "CLOSED (Retractable roof is secured due to wet conditions)", "OPEN (Retractable roof is open for optimal open-air match play)", or "CLOSING (Roof is closing shortly due to incoming precipitation)".',
            },
          },
          required: ['entryTimes', 'comfortAdvice', 'roofStatus'],
        },
      }
    });

    let aiText = response.text || '';
    if (aiText.includes('```')) {
      aiText = aiText.replace(/```json/g, '').replace(/```/g, '').trim();
    }
    const aiParsed = JSON.parse(aiText);

    const result = {
      ...weatherData,
      aiSuggestions: {
        entryTimes: aiParsed.entryTimes || `Arrive early between 15:30 and 16:30.`,
        comfortAdvice: aiParsed.comfortAdvice || ['Dress warmly', 'Prepare for drizzle outside'],
        roofStatus: aiParsed.roofStatus || 'CLOSED',
      }
    };

    weatherCache = {
      timestamp: Date.now(),
      data: result
    };

    res.json(result);
  } catch (err: any) {
    console.log('Weather advisor fallback engaged.');
    const calculatedRoof = (weatherData.rainProbability > 60 || weatherData.rainAmount > 0.5 || weatherData.currentTemp < 10) ? 'CLOSED' : 'OPEN';
    const fallbackResult = {
      ...weatherData,
      aiSuggestions: {
        entryTimes: `We recommend entering early between 15:00 and 16:15 to stay warm and dry under the closed roof, avoiding the outdoor security wait times as match kickoff approaches.`,
        comfortAdvice: [
          `Bring a windproof jacket or layers as temperatures will drop slightly during outdoor security queues.`,
          `Warm coffee and tea stations are available on the Level 2 Concourse behind Gate B and D.`
        ],
        roofStatus: calculatedRoof,
      }
    };

    // Cache the fallback with current timestamp so it's cached for the full 30 minutes, preventing repeated rate-limit attempts
    weatherCache = {
      timestamp: Date.now(),
      data: fallbackResult
    };

    res.json(fallbackResult);
  }
});

// --- VITE MIDDLEWARE CONFIGURATION ---

async function startServer() {
  // Vite middleware for development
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
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
