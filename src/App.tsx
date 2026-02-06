import { useState, useEffect } from 'react';
import StationSearch from './components/StationSearch';
import DeparturesDisplay from './components/DeparturesDisplay';
import CurrentTime from './components/CurrentTime';
import TransportFilter, { TransportMode } from './components/TransportFilter';
import { StopPlace } from './api/entur';

const STORAGE_KEY = 'transporteller-last-station';
const STORAGE_KEY_FILTERS = 'transporteller-transport-filters';

function App() {
  const [selectedStation, setSelectedStation] = useState<StopPlace | null>(null);
  const [selectedModes, setSelectedModes] = useState<TransportMode[]>(['bus', 'tram', 'metro', 'rail']);

  // Load saved station and filters from localStorage on mount
  useEffect(() => {
    const savedStation = localStorage.getItem(STORAGE_KEY);
    if (savedStation) {
      try {
        const station = JSON.parse(savedStation) as StopPlace;
        setSelectedStation(station);
      } catch (error) {
        console.error('Failed to load saved station:', error);
        localStorage.removeItem(STORAGE_KEY);
      }
    }

    const savedFilters = localStorage.getItem(STORAGE_KEY_FILTERS);
    if (savedFilters) {
      try {
        const filters = JSON.parse(savedFilters) as TransportMode[];
        if (filters.length > 0) {
          setSelectedModes(filters);
        }
      } catch (error) {
        console.error('Failed to load saved filters:', error);
      }
    }
  }, []);

  // Save station to localStorage whenever it changes
  useEffect(() => {
    if (selectedStation) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(selectedStation));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, [selectedStation]);

  // Save filters to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_FILTERS, JSON.stringify(selectedModes));
  }, [selectedModes]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-4">
        <header className="text-center mb-4">
          <h1 className="text-5xl font-bold text-gray-900 mb-1">
            TransporTeller
          </h1>
          <p className="text-xl text-gray-600">
            Sanntidsavganger for kollektivtransport i Norge
          </p>
        </header>

        <CurrentTime />

        <div className="mb-6">
          <StationSearch
            onSelectStation={setSelectedStation}
            selectedStation={selectedStation}
          />
          <TransportFilter
            selectedModes={selectedModes}
            onModeChange={setSelectedModes}
          />
        </div>

        <DeparturesDisplay station={selectedStation} transportModes={selectedModes} />
      </div>
    </div>
  );
}

export default App;
