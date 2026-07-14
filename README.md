# FIFA World Cup 2026™ Stadium Operations & Fan Hub

A full-stack, state-of-the-art Generative AI decision intelligence console and interactive Fan Companion application designed specifically for the FIFA World Cup 2026™ at Vancouver BC Place Stadium. 

The system leverages **Gemini 3.5 Flash** on the server side to provide real-time crowd-flow optimization, automated Incident standard operating procedures (SOP), strategic operations consultation, multilingual support, and dynamic comfort/weather recommendations powered by live **Open-Meteo API** feeds.

---

## 🌟 Key Capabilities

### 1. 🚶‍♂️ Predictive Entry Flow & Queue Planner
- **Interactive Ingress Simulator:** Enables users to select a specific timeline hour (T-4h down to Kickoff) to view predicted gate load levels and wait times.
- **Dynamic Optimization:** Simulates real-time security lane reallocations. Staff can toggle active lanes to optimize crowd distribution, showing immediate wait-time reductions.
- **Recharts Ingress Load Chart:** Renders high-fidelity area charts detailing expected incoming spectator flows.

### 2. 🌦️ Dynamic Weather Advisory & Comfort Hub
- **Live Infrastructure Integration:** Fetches real-time weather from Open-Meteo for Vancouver BC Place coordinates.
- **Structured JSON Gemini Inference:** Utilizes Gemini 3.5 Flash with strict `responseSchema` validation to suggest optimal stadium arrival windows, wardrobe recommendations, and stadium amenities based on precipitation forecasts.
- **Automated Roof Control:** Intelligently simulates retractable roof state adjustments (`OPEN` vs. `CLOSED`) correlated with rain probability and temperature drops.

### 3. 💬 CopaAssist AI Stadium Advisor
- **Multilingual Support:** Converses fluently with spectators in any language (English, Spanish, French, Portuguese, Arabic, etc.).
- **Live Operations Context:** Automatically injects the latest transit schedules, crowd delays, and active incidents into the LLM system prompt to ensure completely grounded, hallucination-free guidance.

### 4. 🚨 Spectator Incident & Dispatch Console
- **Real-Time Reporting:** Fans can instantly flag hazards, medical needs, or facility issues (such as spills).
- **Volunteer Command Panel:** Operators can view unresolved incidents, assign teams, and dynamically generate **GenAI Standard Operating Procedures (SOP)** tailored exactly to the reported issue context.
- **Strategic Advisor Console:** Staff can submit complex tactical queries to the **Senior Operations Consultant AI** for immediate crowd-redirection strategies and transit redeployment tips.

---

## 🛠️ Tech Stack & Architecture

- **Frontend:** React 19, TypeScript, Tailwind CSS, Recharts (for analytics), Motion (for smooth layouts/transitions).
- **Backend:** Express, Node.js, `tsx` (for development execution), `esbuild` (for production CJS bundling).
- **AI Engine:** `@google/genai` TypeScript SDK utilizing `gemini-3.5-flash` model.
- **APIs:** Live integration with the Open-Meteo Forecast API.

---

## 🚀 How to Run locally

### 1. Set environment variables
Create a `.env` file in the root directory and add your keys:
```env
GEMINI_API_KEY="your-api-key-here"
```

### 2. Install dependencies
```bash
npm install
```

### 3. Start development mode
```bash
npm run dev
```
The server will start on port `3000` under `http://localhost:3000`.

---

## 📦 Production Bundling & Deployment

The build process is configured for optimized containers using `esbuild`:
```bash
npm run build
```
This builds the client application and bundles `server.ts` into a self-contained, high-performance CommonJS file at `dist/server.cjs` while safely preserving external node_modules.

To start the production bundle:
```bash
npm start
```
