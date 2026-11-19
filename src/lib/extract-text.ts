import mammoth from "mammoth";
import { extractText, getDocumentProxy } from "unpdf";
import {
  ACCEPTED_EXTENSIONS,
  MAX_FILE_BYTES,
  MAX_TEXT_CHARS,
  MIN_TEXT_CHARS,
  formatBytes,
} from "./constants";
import { ApiError } from "./errors";

export type ExtractedSource = {
  title: string;
  text: string;
  characters: number;
  truncated: boolean;
};

type SupportedExtension = (typeof ACCEPTED_EXTENSIONS)[number];

function getExtension(filename: string): string {
  const parts = filename.toLowerCase().split(".");
  return parts.length > 1 ? (parts.pop() ?? "") : "";
}

function isSupported(extension: string): extension is SupportedExtension {
  return (ACCEPTED_EXTENSIONS as readonly string[]).includes(extension);
}

function titleFromFilename(filename: string): string {
  const withoutExtension = filename.replace(/\.[^.]+$/, "");
  const cleaned = withoutExtension.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  if (!cleaned) return "Untitled document";
  return cleaned.replace(/\b\w/g, (character) => character.toUpperCase()).slice(0, 90);
}

function normalizeText(value: string): string {
  return value
    .replace(/^\uFEFF/, "")
    .replace(/\u0000/g, "")
    .replace(/\r\n?/g, "\n")
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function condenseText(text: string, maxChars: number): { text: string; truncated: boolean } {
  if (text.length <= maxChars) return { text, truncated: false };

  const marker = "\n\n[...]\n\n";
  const budget = maxChars - marker.length * 2;
  const headLength = Math.floor(budget * 0.45);
  const middleLength = Math.floor(budget * 0.3);
  const tailLength = budget - headLength - middleLength;
  const middleStart = Math.max(headLength, Math.floor((text.length - middleLength) / 2));

  return {
    text: [
      text.slice(0, headLength),
      text.slice(middleStart, middleStart + middleLength),
      text.slice(-tailLength),
    ].join(marker),
    truncated: true,
  };
}

function finalize(raw: string, title: string): ExtractedSource {
  const text = normalizeText(raw);

  if (text.length < MIN_TEXT_CHARS) {
    throw new ApiError(
      "NO_TEXT",
      "We couldn't find enough text in there. If it's a scanned PDF, try a text-based version or paste the notes instead.",
      422,
    );
  }

  const condensed = condenseText(text, MAX_TEXT_CHARS);

  return {
    title,
    text: condensed.text,
    characters: text.length,
    truncated: condensed.truncated,
  };
}

export async function extractFromFile(file: File): Promise<ExtractedSource> {
  const filename = file.name || "Untitled document";
  const extension = getExtension(filename);

  if (extension === "doc") {
    throw new ApiError(
      "UNSUPPORTED_FILE",
      "Older .doc files aren't supported. Save the file as .docx and try again.",
      415,
    );
  }

  if (!isSupported(extension)) {
    throw new ApiError(
      "UNSUPPORTED_FILE",
      "That file type isn't supported yet. Try a PDF, DOCX, TXT, or Markdown file.",
      415,
    );
  }

  if (file.size === 0) {
    throw new ApiError("EMPTY_FILE", "That file is empty. Try another one.", 400);
  }

  if (file.size > MAX_FILE_BYTES) {
    throw new ApiError(
      "FILE_TOO_LARGE",
      `That file is ${formatBytes(file.size)}. The limit is ${formatBytes(MAX_FILE_BYTES)}.`,
      413,
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  let raw = "";

  try {
    if (extension === "pdf") {
      const pdf = await getDocumentProxy(new Uint8Array(buffer));
      const result = await extractText(pdf, { mergePages: true });
      raw = result.text;
    } else if (extension === "docx") {
      const result = await mammoth.extractRawText({ buffer });
      raw = result.value;
    } else {
      raw = buffer.toString("utf8");
    }
  } catch (error) {
    console.error("Text extraction failed:", error instanceof Error ? error.message : "Unknown error");
    throw new ApiError(
      "PARSE_FAILED",
      extension === "pdf"
        ? "We couldn't read that PDF. It may be scanned or password-protected. Try a text-based PDF, or paste the notes instead."
        : "We couldn't read that file. Try another copy, or paste the text instead.",
      422,
    );
  }

  return finalize(raw, titleFromFilename(filename));
}

export function extractFromPastedText(text: string, title = "Pasted notes"): ExtractedSource {
  if (text.trim().length < MIN_TEXT_CHARS) {
    throw new ApiError(
      "TEXT_TOO_SHORT",
      `Paste at least ${MIN_TEXT_CHARS} characters so there's enough material to work with.`,
      400,
    );
  }

  return finalize(text, title.slice(0, 90));
}
