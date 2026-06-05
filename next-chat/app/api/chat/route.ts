import { streamText, convertToModelMessages, tool, jsonSchema, stepCountIs,type UIMessage } from 'ai';

// Allow streaming responses up to 30 seconds.
export const maxDuration = 30;

const tools ={ 
  getCurrentTime: tool ({
    description: "get the current date and time", 
    inputSchema: jsonSchema<{timeZone?: string } > ( { 
      type: "object",
      properties: {
        timeZone: {
          type: "string", 
          description: "PST: e.g. Seattle"
        }
      },
    }),
      execute: async ({timeZone}) => { 
        return {
          now: new Date().toLocaleString("en-us", {
            timeZone
          })
        };
      }
    })
  };

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();

  const result = streamText({
    // Swap this string to change models, routes through the AI Gateway.
    model: 'anthropic/claude-sonnet-4.6',
    system: 'You are a friendly, concise assistant for a CascadiaJS workshop.',
    messages: await convertToModelMessages(messages),
    tools,
    stopWhen: stepCountIs(5)
  });

  return result.toUIMessageStreamResponse();
}
