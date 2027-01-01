import type { ConversationAdapter } from '../conversation-adapter';
import { findMockReply } from './mock-replies';

/** Development assumptions, not expected production timings. */
export const mockConversationConfig = {
  firstChunkMs: 900,
  chunkMs: 70,
  wordsPerChunk: 2,
  /** Sending exactly this text makes the first attempt fail before any text arrives. */
  failCommand: '/fail',
  /** Sending exactly this text makes the first attempt stop partway. */
  interruptCommand: '/interrupt',
} as const;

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

/** DEVELOPMENT ONLY. Streams predefined sample replies. Calls no AI and no network. */
export function createMockConversationAdapter(): ConversationAdapter {
  if (!__DEV__) {
    throw new Error('Mock conversation cannot run in a release build.');
  }

  const failedOnce = new Set<string>();

  return {
    isMock: true,

    async reply(request, onEvent, signal) {
      const { failCommand, interruptCommand, firstChunkMs, chunkMs } = mockConversationConfig;
      const command = request.text.trim();
      const isFirstAttempt = !failedOnce.has(request.replyId);
      const shouldFail = command === failCommand && isFirstAttempt;
      const shouldInterrupt = command === interruptCommand && isFirstAttempt;
      if (shouldFail || shouldInterrupt) {
        failedOnce.add(request.replyId);
      }

      const { text, card } = findMockReply(request);
      const chunks = splitIntoChunks(text);

      await wait(firstChunkMs, signal);
      if (shouldFail) {
        return { ok: false, reason: 'interrupted' };
      }
      for (const [index, chunk] of chunks.entries()) {
        if (signal.aborted || (shouldInterrupt && index >= 4)) {
          return { ok: false, reason: 'interrupted' };
        }
        onEvent({ type: 'text', text: chunk });
        await wait(chunkMs, signal);
      }
      if (card && !signal.aborted) {
        onEvent({ type: 'card', card });
      }
      return { ok: true };
    },
  };
}
