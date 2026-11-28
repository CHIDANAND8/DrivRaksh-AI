# DrivRaksh AI — React Fleet Safety Operations Dashboard

Modern, high-performance React (Vite) frontend for the **DrivRaksh AI** Road Safety Platform.

## Features
- **Real-time KPI Monitoring**: Monitored fleet size, fleet safety score, high-risk driver counters, and critical safety interventions.
- **Glassmorphic Dark-Navy Theme**: Tailored commercial road-safety theme matching enterprise telematics cockpits.
- **Interactive Hackathon Scenario Injector**: 1-click simulation for Overspeeding, Harsh Braking, Sharp Turn, and Normal driving directly into the Condense pipeline.
- **Live Safety Alerts & Driver Risk Profiling**: Instant risk badge classifications and personalized AI coaching recommendations.

## Quick Start

### 1. Install Dependencies
```bash
cd frontend
npm install
```

### 2. Start Vite Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

The frontend is pre-configured with a reverse proxy in `vite.config.js` forwarding `/api/*` requests to your FastAPI backend at `http://localhost:8000`.
