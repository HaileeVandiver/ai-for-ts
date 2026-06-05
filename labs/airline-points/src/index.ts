import { streamText } from 'ai';
import './config.js';
import { MODEL } from './config.js';

const memberships = [
  { airline: 'United', points: 45000, expirationDate: '2025-12-01' },
  { airline: 'Delta', points: 12000, expirationDate: '2026-03-15' },
  { airline: 'Alaska', points: 8500, expirationDate: '2026-09-01' },
];

async function main() {
  console.log('Airline Points Tracker\n');

  const summary = memberships
    .map(m => `${m.airline}: ${m.points} points (expires ${m.expirationDate})`)
    .join('\n');

  const result = streamText({
    model: MODEL,
    prompt: `Here are my airline loyalty memberships:\n${summary}\n\nWhich program should I prioritize using first and why? Keep it brief.`,
  });

  for await (const chunk of result.textStream) {
    process.stdout.write(chunk);
  }
  process.stdout.write('\n');
}

main();
