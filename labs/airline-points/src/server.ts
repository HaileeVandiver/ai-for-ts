import { createServer, IncomingMessage } from 'http';
import { streamText, stepCountIs } from 'ai';
import './config.js';
import { MODEL } from './config.js';
import { allianceMembers, airlineAlliance, getReachableAirlines } from './alliances.js';
import { findAwardFlights, findCashPrices } from './tools.js';

const defaultMemberships = [
  { airline: 'United', points: 45000, expirationDate: '2025-12-01' },
  { airline: 'Delta', points: 12000, expirationDate: '2026-03-15' },
  { airline: 'Alaska', points: 8500, expirationDate: '2026-09-01' },
];

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', chunk => (data += chunk));
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Airline Points Tracker</title>
  <style>
    body { font-family: system-ui, sans-serif; max-width: 700px; margin: 60px auto; padding: 0 20px; color: #111; }
    h1 { font-size: 1.5rem; margin-bottom: 4px; }
    h2 { font-size: 1rem; color: #374151; margin: 24px 0 8px; }
    table { width: 100%; border-collapse: collapse; margin: 12px 0; }
    th { background: #f9fafb; font-size: 0.8rem; color: #6b7280; text-align: left; padding: 8px 12px; border-bottom: 1px solid #e5e7eb; }
    td { padding: 6px 8px; border-bottom: 1px solid #f3f4f6; }
    td input { width: 100%; border: 1px solid #d1d5db; border-radius: 4px; padding: 5px 8px; font-size: 0.9rem; box-sizing: border-box; }
    td input:focus { outline: 2px solid #2563eb; outline-offset: 1px; border-color: transparent; }
    .btn-remove { background: none; border: none; color: #ef4444; cursor: pointer; font-size: 1rem; padding: 2px 6px; border-radius: 4px; }
    .btn-remove:hover { background: #fef2f2; }
    .row-actions { display: flex; gap: 8px; margin: 4px 0 20px; }
    .btn { background: #111; color: #fff; border: none; padding: 9px 18px; border-radius: 6px; cursor: pointer; font-size: 0.95rem; }
    .btn-secondary { background: #fff; color: #111; border: 1px solid #d1d5db; }
    .btn:disabled { opacity: 0.45; cursor: not-allowed; }
    .search-form { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px; margin: 8px 0 16px; }
    .search-form label { font-size: 0.8rem; color: #6b7280; display: block; margin-bottom: 4px; }
    .search-form input { width: 100%; border: 1px solid #d1d5db; border-radius: 4px; padding: 7px 10px; font-size: 0.9rem; box-sizing: border-box; }
    .search-form input:focus { outline: 2px solid #2563eb; outline-offset: 1px; border-color: transparent; }
    #alliance-panel { background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 14px 16px; margin: 4px 0 20px; }
    .alliance-row { margin-bottom: 10px; }
    .alliance-row:last-child { margin-bottom: 0; }
    .alliance-name { display: inline-block; font-size: 0.7rem; font-weight: 600; padding: 2px 7px; border-radius: 99px; margin-left: 6px; }
    .star { background: #dbeafe; color: #1e40af; }
    .sky { background: #d1fae5; color: #065f46; }
    .one { background: #fce7f3; color: #9d174d; }
    .independent { background: #f3f4f6; color: #6b7280; }
    .partners { font-size: 0.82rem; color: #6b7280; margin-top: 3px; }
    #output { margin-top: 24px; white-space: pre-wrap; line-height: 1.7; min-height: 40px; }
    hr { border: none; border-top: 1px solid #e5e7eb; margin: 24px 0; }
  </style>
</head>
<body>
  <h1>✈️ Airline Points Tracker</h1>

  <h2>My Memberships</h2>
  <table>
    <thead>
      <tr><th>Airline</th><th>Points</th><th>Expiration</th><th></th></tr>
    </thead>
    <tbody id="tbody"></tbody>
  </table>

  <div class="row-actions">
    <button class="btn btn-secondary" onclick="addRow()">+ Add Airline</button>
  </div>

  <h2>Alliance Access</h2>
  <div id="alliance-panel"><em style="color:#9ca3af;font-size:0.9rem">Add memberships above to see your partner airlines.</em></div>

  <hr />

  <h2>Find a Flight</h2>
  <div class="search-form">
    <div>
      <label>From (IATA code)</label>
      <input id="origin" type="text" placeholder="e.g. SEA" maxlength="3" style="text-transform:uppercase" />
    </div>
    <div>
      <label>To (IATA code)</label>
      <input id="destination" type="text" placeholder="e.g. JFK" maxlength="3" style="text-transform:uppercase" />
    </div>
    <div>
      <label>Travel Date</label>
      <input id="travelDate" type="date" />
    </div>
  </div>

  <div class="row-actions">
    <button class="btn" id="btn" onclick="getRecommendation()">Get Recommendation</button>
  </div>
  <div id="output"></div>

  <script>
    const defaults = ${JSON.stringify(defaultMemberships)};
    const allianceMembers = ${JSON.stringify(allianceMembers)};
    const airlineAlliance = ${JSON.stringify(airlineAlliance)};

    const allianceBadge = {
      'Star Alliance': ['star', 'Star Alliance'],
      'SkyTeam':       ['sky',  'SkyTeam'],
      'oneworld':      ['one',  'oneworld'],
      'Independent':   ['independent', 'Independent'],
    };

    function addRow(airline = '', points = '', expirationDate = '') {
      const tbody = document.getElementById('tbody');
      const tr = document.createElement('tr');
      tr.innerHTML = \`
        <td><input type="text" placeholder="e.g. United" value="\${airline}" oninput="updateAlliances()" /></td>
        <td><input type="number" placeholder="0" min="0" value="\${points}" /></td>
        <td><input type="date" value="\${expirationDate}" /></td>
        <td><button class="btn-remove" title="Remove" onclick="this.closest('tr').remove(); updateAlliances()">✕</button></td>
      \`;
      tbody.appendChild(tr);
      updateAlliances();
    }

    function getMemberships() {
      return [...document.querySelectorAll('#tbody tr')].map(tr => {
        const [airline, points, expirationDate] = tr.querySelectorAll('input');
        return {
          airline: airline.value.trim(),
          points: parseInt(points.value) || 0,
          expirationDate: expirationDate.value,
        };
      }).filter(m => m.airline);
    }

    function normalize(name) {
      const aliases = { 'united airlines': 'United', 'delta air lines': 'Delta',
        'delta airlines': 'Delta', 'alaska airlines': 'Alaska',
        'american airlines': 'American', 'ana': 'ANA' };
      return aliases[name.toLowerCase()] ?? name;
    }

    function updateAlliances() {
      const memberships = getMemberships();
      const panel = document.getElementById('alliance-panel');
      if (!memberships.length) {
        panel.innerHTML = '<em style="color:#9ca3af;font-size:0.9rem">Add memberships above to see your partner airlines.</em>';
        return;
      }
      panel.innerHTML = memberships.map(m => {
        const canonical = normalize(m.airline);
        const alliance = airlineAlliance[canonical] ?? 'Independent';
        const [cls, label] = allianceBadge[alliance];
        const partners = (allianceMembers[alliance] ?? []).filter(a => a !== canonical);
        const partnerText = partners.length
          ? partners.slice(0, 8).join(', ') + (partners.length > 8 ? \` +\${partners.length - 8} more\` : '')
          : 'No alliance partners';
        return \`
          <div class="alliance-row">
            <strong>\${m.airline}</strong>
            <span class="alliance-name \${cls}">\${label}</span>
            <div class="partners">Partners: \${partnerText}</div>
          </div>
        \`;
      }).join('');
    }

    async function getRecommendation() {
      const btn = document.getElementById('btn');
      const output = document.getElementById('output');
      btn.disabled = true;
      output.textContent = '';

      const memberships = getMemberships();
      const origin = document.getElementById('origin').value.trim().toUpperCase();
      const destination = document.getElementById('destination').value.trim().toUpperCase();
      const travelDate = document.getElementById('travelDate').value;

      if (!memberships.length) {
        output.textContent = 'Add at least one airline first.';
        btn.disabled = false;
        return;
      }

      const res = await fetch('/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ memberships, origin, destination, travelDate }),
      });

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        output.textContent += decoder.decode(value, { stream: true });
      }
      btn.disabled = false;
    }

    defaults.forEach(m => addRow(m.airline, m.points, m.expirationDate));
  </script>
</body>
</html>`;

const server = createServer(async (req, res) => {
  if (req.method === 'POST' && req.url === '/stream') {
    const body = await readBody(req);
    const { memberships, origin, destination, travelDate } = JSON.parse(body);

    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });

    const userAirlines = memberships.map((m: { airline: string }) => m.airline);
    const reachable = getReachableAirlines(userAirlines);

    const membershipSummary = memberships
      .map((m: { airline: string; points: number; expirationDate: string }) =>
        `${m.airline}: ${m.points} points (expires ${m.expirationDate})`
      )
      .join('\n');

    const allianceSummary = reachable
      .map(r => `${r.airline} (${r.alliance}) — partners: ${r.partners.slice(0, 6).join(', ')}${r.partners.length > 6 ? ' and more' : ''}`)
      .join('\n');

    const routeContext = origin && destination
      ? `\nThe user wants to fly from ${origin} to ${destination}${travelDate ? ` on ${travelDate}` : ''}.`
      : '';

    const result = streamText({
      model: MODEL,
      tools: { findAwardFlights, findCashPrices },
      stopWhen: stepCountIs(5),
      system: 'You help users maximize loyalty points. Given their memberships and alliance partners, use findAwardFlights to check award availability across all reachable partner airlines, use findCashPrices to compare cash prices, then calculate cents-per-point and recommend the best redemption. Flag any programs with points expiring soon. If no route is specified, give general advice.',
      prompt: `My loyalty memberships:\n${membershipSummary}\n\nMy alliance access (including partner airlines I can book on):\n${allianceSummary}${routeContext}\n\nWhat should I do with my points? Be specific and concise.`,
    });

    for await (const chunk of result.textStream) {
      res.write(chunk);
    }
    res.end();
  } else {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(html);
  }
});

server.listen(3001, () => {
  console.log('Server running at http://localhost:3001');
});
