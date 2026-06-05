'use client';

import { useState } from 'react';
import { airlineAlliance, allianceMembers, type Alliance } from '../src/alliances';

interface Membership {
  airline: string;
  points: number;
  expirationDate: string;
}

const defaults: Membership[] = [
  { airline: 'United', points: 45000, expirationDate: '2025-12-01' },
  { airline: 'Delta', points: 12000, expirationDate: '2026-03-15' },
  { airline: 'Alaska', points: 8500, expirationDate: '2026-09-01' },
];

const badges: Record<Alliance, [string, string]> = {
  'Star Alliance': ['star', 'Star Alliance'],
  'SkyTeam':       ['sky',  'SkyTeam'],
  'oneworld':      ['one',  'oneworld'],
  'Independent':   ['ind',  'Independent'],
};

const aliasMap: Record<string, string> = {
  'united airlines': 'United', 'delta air lines': 'Delta',
  'delta airlines': 'Delta', 'alaska airlines': 'Alaska',
  'american airlines': 'American', 'ana': 'ANA',
};
function normalize(name: string) {
  return aliasMap[name.toLowerCase()] ?? name;
}

export default function Page() {
  const [memberships, setMemberships] = useState<Membership[]>(defaults);
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [travelDate, setTravelDate] = useState('');
  const [output, setOutput] = useState('');
  const [loading, setLoading] = useState(false);

  function update(i: number, field: keyof Membership, val: string) {
    setMemberships(prev => prev.map((m, idx) =>
      idx !== i ? m : { ...m, [field]: field === 'points' ? (parseInt(val) || 0) : val }
    ));
  }

  function addRow() {
    setMemberships(prev => [...prev, { airline: '', points: 0, expirationDate: '' }]);
  }

  function removeRow(i: number) {
    setMemberships(prev => prev.filter((_, idx) => idx !== i));
  }

  async function getRecommendation() {
    const valid = memberships.filter(m => m.airline.trim());
    if (!valid.length) { setOutput('Add at least one airline first.'); return; }

    setLoading(true);
    setOutput('');

    const res = await fetch('/api/stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        memberships: valid,
        origin: origin.toUpperCase(),
        destination: destination.toUpperCase(),
        travelDate,
      }),
    });

    const reader = res.body!.getReader();
    const decoder = new TextDecoder();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      setOutput(prev => prev + decoder.decode(value, { stream: true }));
    }
    setLoading(false);
  }

  const allianceRows = memberships
    .filter(m => m.airline.trim())
    .map(m => {
      const canonical = normalize(m.airline);
      const alliance = (airlineAlliance[canonical] ?? 'Independent') as Alliance;
      const partners = (allianceMembers[alliance] ?? []).filter(a => a !== canonical);
      const [cls, label] = badges[alliance];
      const partnerText = partners.length
        ? partners.slice(0, 8).join(', ') + (partners.length > 8 ? ` +${partners.length - 8} more` : '')
        : 'No alliance partners';
      return { airline: m.airline, cls, label, partnerText };
    });

  return (
    <main>
      <h1>✈️ Airline Points Tracker</h1>

      <h2>My Memberships</h2>
      <table>
        <thead>
          <tr><th>Airline</th><th>Points</th><th>Expiration</th><th /></tr>
        </thead>
        <tbody>
          {memberships.map((m, i) => (
            <tr key={i}>
              <td>
                <input type="text" placeholder="e.g. United" value={m.airline}
                  onChange={e => update(i, 'airline', e.target.value)} />
              </td>
              <td>
                <input type="number" placeholder="0" min={0} value={m.points || ''}
                  onChange={e => update(i, 'points', e.target.value)} />
              </td>
              <td>
                <input type="date" value={m.expirationDate}
                  onChange={e => update(i, 'expirationDate', e.target.value)} />
              </td>
              <td>
                <button className="btn-remove" onClick={() => removeRow(i)}>✕</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="row-actions">
        <button className="btn btn-secondary" onClick={addRow}>+ Add Airline</button>
      </div>

      <h2>Alliance Access</h2>
      <div className="alliance-panel">
        {allianceRows.length === 0
          ? <em style={{ color: '#9ca3af', fontSize: '0.9rem' }}>Add memberships above to see your partner airlines.</em>
          : allianceRows.map(({ airline, cls, label, partnerText }) => (
            <div key={airline} className="alliance-row">
              <strong>{airline}</strong>
              <span className={`alliance-badge ${cls}`}>{label}</span>
              <div className="partners">Partners: {partnerText}</div>
            </div>
          ))
        }
      </div>

      <hr />

      <h2>Find a Flight</h2>
      <div className="search-form">
        <div>
          <label>From (IATA)</label>
          <input type="text" placeholder="e.g. SEA" maxLength={3} value={origin}
            onChange={e => setOrigin(e.target.value.toUpperCase())} />
        </div>
        <div>
          <label>To (IATA)</label>
          <input type="text" placeholder="e.g. JFK" maxLength={3} value={destination}
            onChange={e => setDestination(e.target.value.toUpperCase())} />
        </div>
        <div>
          <label>Travel Date</label>
          <input type="date" value={travelDate} onChange={e => setTravelDate(e.target.value)} />
        </div>
      </div>

      <div className="row-actions">
        <button className="btn" disabled={loading} onClick={getRecommendation}>
          {loading ? 'Thinking…' : 'Get Recommendation'}
        </button>
      </div>

      {output && <div className="output">{output}</div>}
    </main>
  );
}
