import { tool, jsonSchema } from 'ai';

// ---------------------------------------------------------------------------
// findAwardFlights — powered by seats.aero
// Sign up at https://seats.aero/api for a free key, then add to .env:
//   SEATS_AERO_API_KEY=your_key_here
// ---------------------------------------------------------------------------
export const findAwardFlights = tool({
  description: 'Search for award flight availability using loyalty points. Returns available award seats by airline, cabin, and points cost.',
  inputSchema: jsonSchema<{ origin: string; destination: string; date: string; programs?: string[] }>({
    type: 'object',
    properties: {
      origin:      { type: 'string', description: 'Departure IATA airport code, e.g. SEA' },
      destination: { type: 'string', description: 'Arrival IATA airport code, e.g. JFK' },
      date:        { type: 'string', description: 'Travel date in YYYY-MM-DD format' },
      programs:    { type: 'array', items: { type: 'string' }, description: 'Loyalty programs to search' },
    },
    required: ['origin', 'destination', 'date'],
  }),
  execute: async ({ origin, destination, date }) => {
    const key = process.env.SEATS_AERO_API_KEY;
    if (!key) {
      return { error: 'SEATS_AERO_API_KEY not set — add it to .env to enable live award search. Sign up at https://seats.aero/api' };
    }

    const url = new URL('https://seats.aero/partnerapi/search');
    url.searchParams.set('origin_airport', origin);
    url.searchParams.set('destination_airport', destination);
    url.searchParams.set('cabin', 'economy');
    url.searchParams.set('start_date', date);
    url.searchParams.set('end_date', date);

    const res = await fetch(url.toString(), {
      headers: { 'Partner-Authorization': key },
    });
    if (!res.ok) return { error: `seats.aero error: ${res.status} ${res.statusText}` };

    const data = await res.json() as { data?: unknown[] };
    return { results: data.data ?? [], count: (data.data ?? []).length };
  },
});

// ---------------------------------------------------------------------------
// findCashPrices — powered by Amadeus for Developers
// Sign up at https://developers.amadeus.com for a free sandbox key, then add:
//   AMADEUS_API_KEY=your_key_here
//   AMADEUS_API_SECRET=your_secret_here
// ---------------------------------------------------------------------------
async function getAmadeusToken(): Promise<string> {
  const res = await fetch('https://test.api.amadeus.com/v1/security/oauth2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: process.env.AMADEUS_API_KEY ?? '',
      client_secret: process.env.AMADEUS_API_SECRET ?? '',
    }),
  });
  const json = await res.json() as { access_token?: string };
  if (!json.access_token) throw new Error('Failed to get Amadeus token');
  return json.access_token;
}

export const findCashPrices = tool({
  description: 'Search for cash flight prices to compare against award redemptions. Returns cheapest available fares.',
  inputSchema: jsonSchema<{ origin: string; destination: string; date: string }>({
    type: 'object',
    properties: {
      origin:      { type: 'string', description: 'Departure IATA airport code, e.g. SEA' },
      destination: { type: 'string', description: 'Arrival IATA airport code, e.g. JFK' },
      date:        { type: 'string', description: 'Travel date in YYYY-MM-DD format' },
    },
    required: ['origin', 'destination', 'date'],
  }),
  execute: async ({ origin, destination, date }) => {
    if (!process.env.AMADEUS_API_KEY || !process.env.AMADEUS_API_SECRET) {
      return { error: 'AMADEUS_API_KEY / AMADEUS_API_SECRET not set. Sign up at https://developers.amadeus.com' };
    }
    try {
      const token = await getAmadeusToken();
      const url = new URL('https://test.api.amadeus.com/v2/shopping/flight-offers');
      url.searchParams.set('originLocationCode', origin);
      url.searchParams.set('destinationLocationCode', destination);
      url.searchParams.set('departureDate', date);
      url.searchParams.set('adults', '1');
      url.searchParams.set('max', '5');

      const res = await fetch(url.toString(), {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return { error: `Amadeus error: ${res.status} ${res.statusText}` };

      const data = await res.json() as { data?: { price?: { grandTotal?: string }; validatingAirlineCodes?: string[] }[] };
      const offers = (data.data ?? []).map(o => ({
        airline: o.validatingAirlineCodes?.[0],
        price: o.price?.grandTotal,
        currency: 'USD',
      }));
      return { offers, cheapest: offers[0] ?? null };
    } catch (err) {
      return { error: String(err) };
    }
  },
});
