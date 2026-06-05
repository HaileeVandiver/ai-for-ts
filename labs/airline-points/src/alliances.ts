export type Alliance = 'Star Alliance' | 'SkyTeam' | 'oneworld' | 'Independent';

export const allianceMembers: Record<Alliance, string[]> = {
  'Star Alliance': [
    'United', 'Lufthansa', 'Air Canada', 'ANA', 'Singapore Airlines',
    'Turkish Airlines', 'Swiss', 'Austrian', 'TAP Air Portugal', 'Copa Airlines',
    'Avianca', 'Air China', 'Air New Zealand', 'Asiana Airlines', 'Brussels Airlines',
    'Croatia Airlines', 'EgyptAir', 'Ethiopian Airlines', 'EVA Air', 'LOT Polish Airlines',
    'Scandinavian Airlines', 'Shenzhen Airlines', 'South African Airways', 'Thai Airways',
  ],
  'SkyTeam': [
    'Delta', 'Air France', 'KLM', 'Korean Air', 'Aeromexico',
    'ITA Airways', 'China Eastern', 'Virgin Atlantic', 'Air Europa', 'Air Mauritius',
    'Czech Airlines', 'Kenya Airways', 'TAROM', 'Saudia', 'Xiamen Air',
    'China Airlines', 'Garuda Indonesia', 'Middle East Airlines', 'Vietnam Airlines',
  ],
  'oneworld': [
    'American', 'British Airways', 'Cathay Pacific', 'Japan Airlines', 'Qantas',
    'Finnair', 'Iberia', 'Alaska', 'Royal Jordanian', 'Malaysia Airlines',
    'Qatar Airways', 'Royal Air Maroc', 'SriLankan Airlines', 'Oman Air',
  ],
  'Independent': [],
};

// Normalize common alternate names to the canonical name in our data
const aliases: Record<string, string> = {
  'united airlines': 'United',
  'delta air lines': 'Delta',
  'delta airlines': 'Delta',
  'alaska airlines': 'Alaska',
  'american airlines': 'American',
  'ana': 'ANA',
  'all nippon airways': 'ANA',
  'japan airlines': 'Japan Airlines',
  'jal': 'Japan Airlines',
  'british airways': 'British Airways',
  'air france': 'Air France',
  'klm': 'KLM',
  'lufthansa': 'Lufthansa',
  'qatar': 'Qatar Airways',
  'qantas': 'Qantas',
};

function normalize(name: string): string {
  return aliases[name.toLowerCase()] ?? name;
}

export const airlineAlliance: Record<string, Alliance> = Object.fromEntries(
  (Object.entries(allianceMembers) as [Alliance, string[]][]).flatMap(([alliance, airlines]) =>
    airlines.map(airline => [airline, alliance])
  )
);

export function getAllianceForAirline(airline: string): Alliance {
  const canonical = normalize(airline);
  return airlineAlliance[canonical] ?? 'Independent';
}

export function getPartnersForAirline(airline: string): string[] {
  const alliance = getAllianceForAirline(airline);
  if (alliance === 'Independent') return [];
  return allianceMembers[alliance].filter(a => normalize(a) !== normalize(airline));
}

/** Given a list of user's programs, return every airline they can book award travel on. */
export function getReachableAirlines(userAirlines: string[]): {
  airline: string;
  alliance: Alliance;
  partners: string[];
}[] {
  return userAirlines.map(airline => ({
    airline,
    alliance: getAllianceForAirline(airline),
    partners: getPartnersForAirline(airline),
  }));
}
