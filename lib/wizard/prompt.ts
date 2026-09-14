/**
 * Turns the finished prompt text into the block shapes the result card renders.
 *
 * The prompt comes from a model (or the local composer), so this has to cope
 * with plain paragraphs, bullet lists, numbered lists, and headings that
 * introduce a list — all without imposing a format of its own.
 */

export type PromptBlock =
  | { type: "paragraph"; text: string }
  | { type: "list"; items: string[] };

export interface GeneratedPrompt {
  blocks: PromptBlock[];
  /** Flattened text, copied verbatim by the copy button. */
  plainText: string;
}

const BULLET = /^\s*(?:[-*•‣]|\d+[.)])\s+(.*)$/;

function isBullet(line: string): boolean {
  return BULLET.test(line);
}

function bulletText(line: string): string {
  const match = line.match(BULLET);
  return (match?.[1] ?? line).trim();
}

/** Splits text into blocks, keeping consecutive bullets together as one list. */
export function toPromptBlocks(text: string): PromptBlock[] {
  const blocks: PromptBlock[] = [];
  const chunks = text
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((chunk) => chunk.trim())
    .filter(Boolean);

  for (const chunk of chunks) {
    const lines = chunk.split("\n").map((line) => line.trimEnd());
    let paragraph: string[] = [];
    let list: string[] = [];

    const flushParagraph = () => {
      if (paragraph.length === 0) return;
      const joined = paragraph.join(" ").trim();
      if (joined) blocks.push({ type: "paragraph", text: joined });
      paragraph = [];
    };

    const flushList = () => {
      if (list.length === 0) return;
      blocks.push({ type: "list", items: list });
      list = [];
    };

    for (const line of lines) {
      if (isBullet(line)) {
        flushParagraph();
        list.push(bulletText(line));
        continue;
      }
      flushList();
      if (line.trim()) paragraph.push(line.trim());
    }

    flushList();
    flushParagraph();
  }

  if (blocks.length === 0 && text.trim()) {
    blocks.push({ type: "paragraph", text: text.trim() });
  }

  return blocks;
}

export function buildGeneratedPrompt(plainText: string): GeneratedPrompt {
  const normalised = plainText.replace(/\r\n/g, "\n").trim();
  return {
    plainText: normalised,
    blocks: toPromptBlocks(normalised),
  };
}
