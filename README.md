# TransporTeller

A real-time public transportation app for Norway, showing the next 2 departures in both directions for any station.

## Features

- 🔍 Station search with autocomplete
- ⏰ Real-time departure information
- 🚌 Support for bus, tram, metro, and train
- 📱 Responsive design
- 🔄 Auto-refresh every 30 seconds

## Getting Started

### Prerequisites

- Node.js 18+ and npm

### Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run dev
```

3. Open your browser to the URL shown in the terminal (usually http://localhost:5173)

## API

This app uses the Entur Journey Planner API (v3) and Geocoder API:
- Journey Planner: https://api.entur.io/journey-planner/v3/graphql
- Geocoder: https://api.entur.io/geocoder/v1/autocomplete

No API key required - the API is open and free to use.

## Build

To build for production:

```bash
npm run build
```

The built files will be in the `dist` directory.
