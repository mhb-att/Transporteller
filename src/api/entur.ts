import { GraphQLClient, gql } from 'graphql-request';

const JOURNEY_PLANNER_ENDPOINT = 'https://api.entur.io/journey-planner/v3/graphql';
const GEOCODER_ENDPOINT = 'https://api.entur.io/geocoder/v1/autocomplete';

const client = new GraphQLClient(JOURNEY_PLANNER_ENDPOINT, {
  headers: {
    'ET-Client-Name': 'transporteller-app',
  },
});

export interface StopPlace {
  id: string;
  name: string;
  latitude?: number;
  longitude?: number;
  locality?: string;
  municipality?: string;
  county?: string;
}

export interface Departure {
  expectedDepartureTime: string;
  aimedDepartureTime: string;
  realtime: boolean;
  destinationDisplay: {
    frontText: string;
  };
  serviceJourney: {
    journeyPattern: {
      line: {
        id: string;
        name: string;
        transportMode: string;
        publicCode?: string;
      };
    };
  };
  quay?: {
    id: string;
    name?: string;
  };
}

export interface StopPlaceWithDepartures {
  stopPlace: {
    id: string;
    name: string;
    quays: Array<{
      id: string;
      name?: string;
      publicCode?: string;
      estimatedCalls: Array<{
        expectedDepartureTime: string;
        aimedDepartureTime: string;
        realtime: boolean;
        destinationDisplay: {
          frontText: string;
        };
        serviceJourney: {
          journeyPattern: {
            line: {
              id: string;
              name: string;
              transportMode: string;
              publicCode?: string;
            };
          };
        };
      }>;
    }>;
  };
}

// Search for stop places using Geocoder API
export async function searchStopPlaces(query: string): Promise<StopPlace[]> {
  if (!query || query.length < 2) {
    return [];
  }

  try {
    // First try searching specifically for stop places
    const response = await fetch(
      `${GEOCODER_ENDPOINT}?text=${encodeURIComponent(query)}&lang=no&size=20&layers=venue`,
      {
        headers: {
          'ET-Client-Name': 'transporteller-app',
        },
      }
    );
    
    if (!response.ok) {
      throw new Error(`Failed to search stop places: ${response.status}`);
    }

    const data = await response.json();
    
    if (!data.features || !Array.isArray(data.features)) {
      console.error('Unexpected geocoder response format:', data);
      return [];
    }
    
    const results = data.features
      .filter((feature: any) => {
        const id = feature.properties?.id || feature.id;
        const layer = feature.properties?.layer;
        
        // Accept stop places and quays
        return (layer === 'venue' || layer === 'stopPlace') && 
               (id?.startsWith('NSR:StopPlace') || id?.startsWith('NSR:Quay'));
      })
      .map((feature: any) => {
        const id = feature.properties?.id || feature.id;
        const name = feature.properties?.name || feature.properties?.label || 'Unknown';
        
        return {
          id: id,
          name: name,
          latitude: feature.geometry?.coordinates?.[1],
          longitude: feature.geometry?.coordinates?.[0],
          locality: feature.properties?.locality,
          municipality: feature.properties?.municipality,
          county: feature.properties?.county,
        };
      });

    // If we got results, return them
    if (results.length > 0) {
      return results;
    }

    // Fallback: try searching without layer filter to get more results
    const fallbackResponse = await fetch(
      `${GEOCODER_ENDPOINT}?text=${encodeURIComponent(query)}&lang=no&size=30`,
      {
        headers: {
          'ET-Client-Name': 'transporteller-app',
        },
      }
    );

    if (!fallbackResponse.ok) {
      return [];
    }

    const fallbackData = await fallbackResponse.json();
    
    if (!fallbackData.features || !Array.isArray(fallbackData.features)) {
      return [];
    }

    return fallbackData.features
      .filter((feature: any) => {
        const id = feature.properties?.id || feature.id;
        return id?.startsWith('NSR:StopPlace') || id?.startsWith('NSR:Quay');
      })
      .map((feature: any) => ({
        id: feature.properties?.id || feature.id,
        name: feature.properties?.name || feature.properties?.label || 'Unknown',
        latitude: feature.geometry?.coordinates?.[1],
        longitude: feature.geometry?.coordinates?.[0],
        locality: feature.properties?.locality,
        municipality: feature.properties?.municipality,
        county: feature.properties?.county,
      }));
  } catch (error) {
    console.error('Error searching stop places:', error);
    return [];
  }
}

// Get departures for a stop place
export async function getDepartures(stopPlaceId: string, transportModes: string[] = ['bus', 'tram', 'metro', 'rail']): Promise<StopPlaceWithDepartures | null> {
  // Handle both StopPlace and Quay IDs
  const isQuayId = stopPlaceId.startsWith('NSR:Quay:');
  
  const query = isQuayId ? gql`
    query GetQuayDepartures($id: String!) {
      quay(id: $id) {
        id
        name
        publicCode
        stopPlace {
          id
          name
        }
        estimatedCalls(
          numberOfDepartures: 10
          timeRange: 3600
          whiteListedModes: [bus, tram, metro, rail]
        ) {
          expectedDepartureTime
          aimedDepartureTime
          realtime
          destinationDisplay {
            frontText
          }
          serviceJourney {
            journeyPattern {
              line {
                id
                name
                transportMode
                publicCode
              }
            }
          }
        }
      }
    }
  ` : gql`
    query GetStopPlaceDepartures($id: String!) {
      stopPlace(id: $id) {
        id
        name
        quays {
          id
          name
          publicCode
          estimatedCalls(
            numberOfDepartures: 10
            timeRange: 3600
            whiteListedModes: [bus, tram, metro, rail]
          ) {
            expectedDepartureTime
            aimedDepartureTime
            realtime
            destinationDisplay {
              frontText
            }
            serviceJourney {
              journeyPattern {
                line {
                  id
                  name
                  transportMode
                  publicCode
                }
              }
            }
          }
        }
      }
    }
  `;

  try {
    if (isQuayId) {
      const data = await client.request<{ quay: any }>(query, {
        id: stopPlaceId,
      });

      if (!data.quay) {
        console.error('No quay found for ID:', stopPlaceId);
        return null;
      }

      // Filter by transport modes and transform quay response
      const filteredCalls = (data.quay.estimatedCalls || []).filter((call: any) => {
        let mode = call.serviceJourney?.journeyPattern?.line?.transportMode?.toLowerCase();
        // Map 'train' to 'rail' if needed
        if (mode === 'train') mode = 'rail';
        return transportModes.includes(mode);
      });

      return {
        stopPlace: {
          id: data.quay.stopPlace?.id || stopPlaceId,
          name: data.quay.stopPlace?.name || 'Unknown',
          quays: [{
            id: data.quay.id,
            name: data.quay.name,
            publicCode: data.quay.publicCode,
            estimatedCalls: filteredCalls.slice(0, 2),
          }],
        },
      };
    } else {
      // Ensure ID is in correct format
      let formattedId = stopPlaceId;
      if (!formattedId.startsWith('NSR:StopPlace:')) {
        // Try to format it correctly
        if (formattedId.includes('StopPlace')) {
          formattedId = formattedId.replace(/.*(NSR:StopPlace:\d+).*/, '$1');
        } else {
          // If it's just a number, prepend the prefix
          formattedId = `NSR:StopPlace:${formattedId}`;
        }
      }

      const data = await client.request<{ stopPlace: StopPlaceWithDepartures['stopPlace'] | null }>(query, {
        id: formattedId,
      });

      if (!data.stopPlace) {
        console.error('No stop place found for ID:', formattedId);
        // Try the original ID as fallback
        if (formattedId !== stopPlaceId) {
          const fallbackData = await client.request<{ stopPlace: StopPlaceWithDepartures['stopPlace'] | null }>(query, {
            id: stopPlaceId,
          });
          if (fallbackData.stopPlace) {
            // Filter by transport modes
            const filteredStopPlace = {
              ...fallbackData.stopPlace,
              quays: fallbackData.stopPlace.quays.map((quay: any) => ({
                ...quay,
                estimatedCalls: (quay.estimatedCalls || []).filter((call: any) => {
                  let mode = call.serviceJourney?.journeyPattern?.line?.transportMode?.toLowerCase();
                  // Map 'train' to 'rail' if needed
                  if (mode === 'train') mode = 'rail';
                  return transportModes.includes(mode);
                }).slice(0, 2),
              })),
            };
            return { stopPlace: filteredStopPlace };
          }
        }
        return null;
      }

      // Filter by transport modes
      const filteredStopPlace = {
        ...data.stopPlace,
        quays: data.stopPlace.quays.map((quay: any) => ({
          ...quay,
          estimatedCalls: (quay.estimatedCalls || []).filter((call: any) => {
            let mode = call.serviceJourney?.journeyPattern?.line?.transportMode?.toLowerCase();
            // Map 'train' to 'rail' if needed
            if (mode === 'train') mode = 'rail';
            return transportModes.includes(mode);
          }).slice(0, 3),
        })),
      };

      return { stopPlace: filteredStopPlace };
    }
  } catch (error: any) {
    console.error('Error fetching departures:', error);
    if (error.response) {
      console.error('GraphQL errors:', JSON.stringify(error.response.errors || error.response, null, 2));
    }
    if (error.message) {
      console.error('Error message:', error.message);
    }
    console.error('Query variables:', { id: stopPlaceId });
    return null;
  }
}
