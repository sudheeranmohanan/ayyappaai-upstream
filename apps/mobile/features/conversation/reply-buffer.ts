/** How often streamed text may update the screen, however fast pieces arrive. */
export const FLUSH_INTERVAL_MS = 100;

interface ReplyBuffer {
  push: (text: string) => void;
  /** Releases everything held back. */
  flush: () => void;
  /** Drops everything held back. */
  discard: () => void;
}

/**
 * Groups streamed pieces into steady screen updates. With reduced motion, text is
 * released a paragraph at a time instead of appearing to be typed.
 */
export function createReplyBuffer(
  onText: (text: string) => void,
  isMotionReduced: () => boolean,
): ReplyBuffer {
  let held = '';
  let timer: ReturnType<typeof setTimeout> | null = null;

  const release = (length: number) => {
    const text = held.slice(0, length);
    held = held.slice(length);
    if (text) {
      onText(text);
    }
  };

  const stopTimer = () => {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
  };

  return {
    push(text) {
      held += text;
      timer ??= setTimeout(() => {
        timer = null;
        release(isMotionReduced() ? held.lastIndexOf('\n\n') + 1 : held.length);
      }, FLUSH_INTERVAL_MS);
    },
    flush() {
      stopTimer();
      release(held.length);
    },
    discard() {
      stopTimer();
      held = '';
    },
  };
}
