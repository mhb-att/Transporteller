import { useState } from 'react';

export type TransportMode = 'bus' | 'tram' | 'metro' | 'rail';

interface TransportFilterProps {
  selectedModes: TransportMode[];
  onModeChange: (modes: TransportMode[]) => void;
}

const transportModes: { mode: TransportMode; label: string; icon: string }[] = [
  { mode: 'bus', label: 'Buss', icon: '🚌' },
  { mode: 'tram', label: 'Trikk', icon: '🚊' },
  { mode: 'metro', label: 'T-bane', icon: '🚇' },
  { mode: 'rail', label: 'Tog', icon: '🚆' },
];

export default function TransportFilter({ selectedModes, onModeChange }: TransportFilterProps) {
  const handleToggle = (mode: TransportMode) => {
    if (selectedModes.includes(mode)) {
      // If all modes are selected, don't allow deselecting the last one
      if (selectedModes.length === 1) return;
      onModeChange(selectedModes.filter(m => m !== mode));
    } else {
      onModeChange([...selectedModes, mode]);
    }
  };

  return (
    <div className="flex flex-wrap justify-center gap-3 mt-4">
      {transportModes.map(({ mode, label, icon }) => {
        const isSelected = selectedModes.includes(mode);
        return (
          <button
            key={mode}
            onClick={() => handleToggle(mode)}
            className={`
              flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all
              ${isSelected 
                ? 'bg-blue-500 text-white shadow-md hover:bg-blue-600' 
                : 'bg-white text-gray-700 border-2 border-gray-300 hover:border-blue-400 hover:bg-blue-50'
              }
            `}
          >
            <span className="text-xl">{icon}</span>
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
}
