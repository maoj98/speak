export interface ParsedSSEEvent {
  event: string;
  data: string;
  id?: string;
}

export function parseSSEChunk(chunk: string): ParsedSSEEvent[] {
  const events: ParsedSSEEvent[] = [];
  const lines = chunk.split('\n');
  let currentEvent: Partial<ParsedSSEEvent> = {};

  for (const line of lines) {
    if (line === '') {
      if (currentEvent.data !== undefined) {
        events.push({
          event: currentEvent.event || 'message',
          data: currentEvent.data,
          id: currentEvent.id,
        });
        currentEvent = {};
      }
      continue;
    }

    if (line.startsWith(':')) {
      continue;
    }

    const colonIndex = line.indexOf(':');
    if (colonIndex === -1) {
      continue;
    }

    const field = line.slice(0, colonIndex);
    const value = line.slice(colonIndex + 1).replace(/^ /, '');

    switch (field) {
      case 'event':
        currentEvent.event = value;
        break;
      case 'data':
        currentEvent.data = currentEvent.data ? currentEvent.data + '\n' + value : value;
        break;
      case 'id':
        currentEvent.id = value;
        break;
    }
  }

  return events;
}

export function createMockSSEStream(
  onMessage: (delta: string, done: boolean) => void,
  generateContent: () => string,
  options?: { minDelay?: number; maxDelay?: number }
): () => void {
  const minDelay = options?.minDelay ?? 10;
  const maxDelay = options?.maxDelay ?? 30;
  const content = generateContent();
  let index = 0;
  let aborted = false;

  async function stream() {
    while (index < content.length && !aborted) {
      const chunkSize = Math.random() > 0.7 ? Math.floor(Math.random() * 3) + 1 : 1;
      const delta = content.slice(index, index + chunkSize);
      index += chunkSize;

      onMessage(delta, false);

      let delay = Math.random() * (maxDelay - minDelay) + minDelay;
      if (Math.random() < 0.05) {
        delay = Math.random() * 400 + 100;
      }

      await new Promise(resolve => setTimeout(resolve, delay));
    }

    if (!aborted) {
      onMessage('', true);
    }
  }

  stream();

  return () => {
    aborted = true;
  };
}
