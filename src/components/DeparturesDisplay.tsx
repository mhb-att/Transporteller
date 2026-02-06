import { useEffect, useState } from 'react';
import { getDepartures, StopPlaceWithDepartures, Departure } from '../api/entur';
import { StopPlace } from '../api/entur';
import { TransportMode } from './TransportFilter';

interface DeparturesDisplayProps {
  station: StopPlace | null;
  transportModes: TransportMode[];
}

function formatTime(timeString: string, isFirst: boolean = false, currentTime: Date = new Date()): string {
  const date = new Date(timeString);
  const diffMs = date.getTime() - currentTime.getTime();
  
  // Format the actual departure time
  const actualTime = date.toLocaleTimeString('no-NO', { 
    hour: '2-digit', 
    minute: '2-digit'
  });
  
  // For first departure, show relative time if less than 5 minutes
  if (isFirst && diffMs > 0) {
    const diffSecs = Math.floor(diffMs / 1000);
    const diffMins = Math.floor(diffSecs / 60);
    
    if (diffMins < 2) {
      // Less than 2 minutes: show minutes and seconds
      const seconds = diffSecs % 60;
      if (diffMins === 0) {
        return `Om ${seconds} sekunder (${actualTime})`;
      } else if (seconds === 0) {
        return `Om ${diffMins} minutt${diffMins === 1 ? '' : 'er'} (${actualTime})`;
      } else {
        return `Om ${diffMins} minutt${diffMins === 1 ? '' : 'er'} og ${seconds} sekund${seconds === 1 ? '' : 'er'} (${actualTime})`;
      }
    } else if (diffMins < 5) {
      // Less than 5 minutes: show only minutes
      return `Om ${diffMins} minutter (${actualTime})`;
    }
  }
  
  // For other departures or if more than 5 minutes away, show exact time
  return date.toLocaleTimeString('no-NO', { 
    hour: '2-digit', 
    minute: '2-digit'
  });
}

function getTransportIcon(mode: string): string {
  switch (mode.toLowerCase()) {
    case 'bus':
      return '🚌';
    case 'tram':
      return '🚊';
    case 'metro':
      return '🚇';
    case 'train':
    case 'rail':
      return '🚆';
    default:
      return '🚏';
  }
}

function DepartureCard({ departure, quayName, isFirst, isSecond, currentTime }: { departure: any; quayName?: string; isFirst?: boolean; isSecond?: boolean; currentTime?: Date }) {
  const line = departure.serviceJourney.journeyPattern.line;
  const icon = getTransportIcon(line.transportMode);
  const lineNumber = line.publicCode || line.name;
  const destination = departure.destinationDisplay.frontText;
  const time = formatTime(departure.expectedDepartureTime, isFirst, currentTime);
  
  // Check if time is in hh:mm format (not relative time)
  const isTimeFormat = /^\d{1,2}:\d{2}$/.test(time);
  
  // Parse time string to extract parentheses content
  const renderTime = () => {
    if (isTimeFormat) {
      // Pure hh:mm format - make it red
      return <span className="text-red-600">{time}</span>;
    } else if (time.includes('(') && time.includes(')')) {
      // Relative time with parentheses - extract and color separately
      const match = time.match(/^(.+?)\s*\((.+?)\)$/);
      if (match) {
        const [, relativePart, timePart] = match;
        return (
          <>
            <span className="text-blue-600">{relativePart} </span>
            <span className="text-blue-600">(</span>
            <span className="text-red-600">{timePart}</span>
            <span className="text-blue-600">)</span>
          </>
        );
      }
    }
    // Fallback - keep blue
    return <span className="text-blue-600">{time}</span>;
  };

  return (
    <div className="flex items-center justify-between p-4 bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow border-l-4 border-blue-500">
      <div className="flex items-center gap-4 flex-1">
        <div className="text-3xl">{icon}</div>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <span className="font-bold text-xl text-gray-900">{lineNumber}</span>
            <span className="text-gray-600">{destination}</span>
          </div>
          {quayName && (
            <div className="text-sm text-gray-500 mt-1">Plattform: {quayName}</div>
          )}
        </div>
      </div>
      <div className="text-right">
        <div className="text-2xl font-bold">
          {isSecond ? (
            <>
              <span className="text-blue-600">Neste: </span>
              {renderTime()}
            </>
          ) : (
            renderTime()
          )}
        </div>
      </div>
    </div>
  );
}

export default function DeparturesDisplay({ station, transportModes }: DeparturesDisplayProps) {
  const [departures, setDepartures] = useState<StopPlaceWithDepartures | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date());

  // Update current time every second for real-time countdown
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!station) {
      setDepartures(null);
      return;
    }

    const fetchDepartures = async () => {
      setIsLoading(true);
      setError(null);
      console.log('Fetching departures for station:', station.name, 'ID:', station.id, 'Modes:', transportModes);
      const data = await getDepartures(station.id, transportModes);
      setDepartures(data);
      setIsLoading(false);
      
      if (!data) {
        setError(`Kunne ikke hente avganger for "${station.name}". Sjekk konsollen for detaljer.`);
      } else {
        console.log('Departures fetched successfully:', data);
      }
    };

    fetchDepartures();
    
    // Refresh every 30 seconds
    const interval = setInterval(fetchDepartures, 30000);
    return () => clearInterval(interval);
  }, [station, transportModes]);

  if (!station) {
    return (
      <div className="text-center text-gray-500 mt-8">
        Velg et stoppested for å se avganger
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex justify-center items-center mt-8">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center text-red-600 mt-8 bg-red-50 p-4 rounded-lg">
        {error}
      </div>
    );
  }

  if (!departures || !departures.stopPlace.quays || departures.stopPlace.quays.length === 0) {
    return (
      <div className="text-center text-gray-500 mt-8">
        Ingen avganger funnet for dette stoppestedet.
      </div>
    );
  }

  // Group quays by direction (simplified - we'll show all quays)
  const quaysWithDepartures = departures.stopPlace.quays.filter(
    (quay) => quay.estimatedCalls && quay.estimatedCalls.length > 0
  );

  if (quaysWithDepartures.length === 0) {
    return (
      <div className="text-center text-gray-500 mt-8">
        Ingen avganger i nærmeste fremtid.
      </div>
    );
  }

  return (
    <div className="mt-8 space-y-6">
      <h2 className="text-2xl font-bold text-gray-900 mb-4">
        Avganger fra {departures.stopPlace.name}
      </h2>
      
      {quaysWithDepartures.map((quay, quayIndex) => {
        const firstDeparture = quay.estimatedCalls && quay.estimatedCalls.length > 0 
          ? quay.estimatedCalls[0] 
          : null;
        const destination = firstDeparture?.destinationDisplay?.frontText || quay.name || quay.publicCode || `Plattform ${quayIndex + 1}`;
        
        return (
          <div key={quay.id} className="space-y-3">
            {quaysWithDepartures.length > 1 && (
              <h3 className="text-lg font-semibold text-gray-700 mb-2">
                Retning {destination}
              </h3>
            )}
            <div className="space-y-3">
              {quay.estimatedCalls.slice(0, 2).map((call: any, index: number) => (
                <DepartureCard key={`${quay.id}-${index}`} departure={call} quayName={quay.name} isFirst={index === 0} isSecond={index === 1} currentTime={currentTime} />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
