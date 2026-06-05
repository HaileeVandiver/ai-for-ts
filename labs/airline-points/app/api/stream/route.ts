import { streamText, stepCountIs } from 'ai';
import { MODEL } from '../../../src/config';
import { getReachableAirlines } from '../../../src/alliances';
import { findAwardFlights, findCashPrices } from '../../../src/tools';

export const maxDuration = 30;

export async function POST(req: Request) {
  const { memberships, origin, destination, travelDate } = await req.json();

  const userAirlines = memberships.map((m: { airline: string }) => m.airline);
  const reachable = getReachableAirlines(userAirlines);

  const membershipSummary = memberships
    .map((m: { airline: string; points: number; expirationDate: string }) =>
      `${m.airline}: ${m.points} points (expires ${m.expirationDate})`
    )
    .join('\n');

  const allianceSummary = reachable
    .map(r =>
      `${r.airline} (${r.alliance}) — partners: ${r.partners.slice(0, 6).join(', ')}${r.partners.length > 6 ? ' and more' : ''}`
    )
    .join('\n');

  const routeContext = origin && destination
    ? `\nThe user wants to fly from ${origin} to ${destination}${travelDate ? ` on ${travelDate}` : ''}.`
    : '';

  const result = streamText({
    model: MODEL,
    tools: { findAwardFlights, findCashPrices },
    stopWhen: stepCountIs(5),
    system:
      'You help users maximize loyalty points. Given their memberships and alliance partners, use findAwardFlights to check award availability across all reachable airlines, use findCashPrices to compare cash prices, then calculate cents-per-point and recommend the best redemption. Flag any programs with points expiring soon. If no route is specified, give general advice.',
    prompt: `My loyalty memberships:\n${membershipSummary}\n\nMy alliance access (including partners I can book on):\n${allianceSummary}${routeContext}\n\nWhat should I do with my points? Be specific and concise.`,
  });

  return result.toTextStreamResponse();
}
