import { useState, useEffect, useRef } from 'react';
import { searchStopPlaces, StopPlace } from '../api/entur';

interface StationSearchProps {
  onSelectStation: (station: StopPlace) => void;
  selectedStation: StopPlace | null;
}

export default function StationSearch({ onSelectStation, selectedStation }: StationSearchProps) {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<StopPlace[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (selectedStation) {
      setQuery(selectedStation.name);
    }
  }, [selectedStation]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const searchStations = async () => {
      if (query.length < 2) {
        setSuggestions([]);
        setIsOpen(false);
        return;
      }

      setIsLoading(true);
      const results = await searchStopPlaces(query);
      setSuggestions(results);
      // Only open dropdown if query doesn't exactly match selected station name
      if (!selectedStation || query !== selectedStation.name) {
        setIsOpen(results.length > 0);
      }
      setIsLoading(false);
    };

    const debounceTimer = setTimeout(searchStations, 300);
    return () => clearTimeout(debounceTimer);
  }, [query, selectedStation]);

  const handleSelect = (station: StopPlace) => {
    setQuery(station.name);
    setIsOpen(false);
    setSuggestions([]); // Clear suggestions to prevent dropdown from reopening
    onSelectStation(station);
  };

  // Check for duplicate names and get location info
  const getDisplayName = (station: StopPlace) => {
    const duplicates = suggestions.filter(s => s.name === station.name);
    
    if (duplicates.length > 1) {
      // Build location string from available info
      const locationParts: string[] = [];
      
      if (station.locality) {
        locationParts.push(station.locality);
      }
      if (station.municipality && station.municipality !== station.locality) {
        locationParts.push(station.municipality);
      }
      
      const location = locationParts.length > 0 ? locationParts.join(', ') : null;
      
      if (location) {
        return `${station.name} (${location})`;
      }
    }
    
    return station.name;
  };

  return (
    <div ref={searchRef} className="relative w-full max-w-2xl mx-auto">
      <div className="relative">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => {
            if (suggestions.length > 0) setIsOpen(true);
          }}
          placeholder="Søk etter stoppested i Norge..."
          className="w-full px-4 py-3 pl-12 text-lg border-2 border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all"
        />
        <svg
          className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>
        {isLoading && (
          <div className="absolute right-4 top-1/2 transform -translate-y-1/2">
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-500"></div>
          </div>
        )}
      </div>

      {isOpen && suggestions.length > 0 && (
        <div className="absolute z-50 w-full mt-2 bg-white border-2 border-gray-200 rounded-lg shadow-lg max-h-96 overflow-y-auto">
          {suggestions.map((station) => (
            <button
              key={station.id}
              onClick={() => handleSelect(station)}
              className="w-full px-4 py-3 text-left hover:bg-blue-50 focus:bg-blue-50 focus:outline-none transition-colors border-b border-gray-100 last:border-b-0"
            >
              <div className="font-medium text-gray-900">{getDisplayName(station)}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
