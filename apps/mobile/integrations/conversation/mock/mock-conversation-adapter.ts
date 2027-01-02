import type { ConversationAdapter, ReplyFailure } from '../conversation-adapter';
import { createMockLocalHistory } from './mock-local-history';
import { findMockReply } from './mock-replies';

/** Development assumptions, not expected production timings. */
export const mockConversationConfig = {
  firstChunkMs: 900,
  slowFirstChunkMs: 6000,
  timeoutMs: 8000,
  chunkMs: 70,
  wordsPerChunk: 2,
  /** How much of a reply arrives before `/interrupt` cuts it off. */
  chunksBeforeInterruption: 4,
} as const;

interface Scenario {
  firstChunkMs?: number;
  failure?: { reason: ReplyFailure; afterChunks: number; everyAttempt?: boolean };
}

/**
 * Sending one of these as the whole message gives the same result every time. Unless
 * noted, only the first attempt fails, so trying again succeeds.
 */
export const mockScenarios: Readonly<Record<string, Scenario>> = {
  '/slow': { firstChunkMs: mockConversationConfig.slowFirstChunkMs },
  '/interrupt': {
    failure: {
      reason: 'interrupted',
      afterChunks: mockConversationConfig.chunksBeforeInterruption,
    },
  },
  '/timeout': {
    firstChunkMs: mockConversationConfig.timeoutMs,
    failure: { reason: 'timeout', afterChunks: 0 },
  },
  '/fail': { failure: { reason: 'failed', afterChunks: 0 } },
  /** Fails on every attempt. */
  '/reject': { failure: { reason: 'rejected', afterChunks: 0, everyAttempt: true } },
};

/** Resolves after the delay, or at once when the signal aborts. */
function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal.aborted) {
      resolve();
      return;
    }
    const finish = () => {
      clearTimeout(timer);
      signal.removeEventListener('abort', finish);
      resolve();
    };
    const timer = setTimeout(finish, ms);
    signal.addEventListener('abort', finish);
  });
}

function splitIntoChunks(text: string): string[] {
  const words = text.match(/\S+\s*/g) ?? [];
  const chunks: string[] = [];
  for (let i = 0; i < words.length; i += mockConversationConfig.wordsPerChunk) {
    chunks.push(words.slice(i, i + mockConversationConfig.wordsPerChunk).join(''));
  }
  return chunks;
}

/**
 * DEVELOPMENT ONLY. Streams predefined sample replies. Calls no AI and no network, and
 * remembers nothing between replies: the same request always gets the same reply.
 */
export function createMockConversationAdapter(): ConversationAdapter {
  if (!__DEV__ && process.env.EXPO_PUBLIC_INTERNAL_TEST !== 'true') {
    throw new Error('Mock conversation cannot run in a release build.');
  }

  return {
    isMock: true,
    localHistory: createMockLocalHistory(),

    async reply(request, onEvent, signal) {
      const scenario = mockScenarios[request.text.trim()] ?? {};
      const failure =
        request.attempt === 1 || scenario.failure?.everyAttempt ? scenario.failure : undefined;
      const { text, cards = [] } = findMockReply(request);
      const chunks = splitIntoChunks(text).slice(0, failure?.afterChunks);

      await wait(scenario.firstChunkMs ?? mockConversationConfig.firstChunkMs, signal);
      for (const chunk of chunks) {
        if (signal.aborted) {
          break;
        }
        onEvent({ type: 'text', text: chunk });
        await wait(mockConversationConfig.chunkMs, signal);
      }
      if (signal.aborted) {
        return { ok: false, reason: 'interrupted' };
      }
      if (failure) {
        return { ok: false, reason: failure.reason };
      }
      cards.forEach((card) => onEvent({ type: 'card', card }));
      return { ok: true };
    },
  };
}
