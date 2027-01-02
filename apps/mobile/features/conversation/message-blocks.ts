export type MessageBlock =
  { type: 'paragraph'; text: string } | { type: 'bullets'; items: readonly string[] };

const BULLET = /^\s*[•*-]\s+/;

/**
 * Splits a reply into paragraphs and bulleted lists. This is all the formatting replies
 * have. Anything else, including an unfinished line, is shown as it was written.
 */
export function splitIntoBlocks(text: string): readonly MessageBlock[] {
  const blocks: MessageBlock[] = [];
  let lines: string[] = [];
  let bullets: string[] = [];

  const endParagraph = () => {
    if (lines.length > 0) {
      blocks.push({ type: 'paragraph', text: lines.join('\n') });
      lines = [];
    }
  };
  const endBullets = () => {
    if (bullets.length > 0) {
      blocks.push({ type: 'bullets', items: bullets });
      bullets = [];
    }
  };

  for (const line of text.trimEnd().split('\n')) {
    if (BULLET.test(line)) {
      endParagraph();
      bullets.push(line.replace(BULLET, ''));
    } else {
      endBullets();
      if (line.trim()) {
        lines.push(line);
      } else {
        endParagraph();
      }
    }
  }
  endParagraph();
  endBullets();
  return blocks;
}
