import type { Citation, RepoFile, RepoIndex } from "../types.js";

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9_\s]/g, " ")
    .split(/\s+/)
    .filter((x) => x.length > 2);
}

function scoreContent(questionTerms: string[], content: string): number {
  if (!content) return 0;
  const lower = content.toLowerCase();
  let score = 0;
  for (const t of questionTerms) {
    if (lower.includes(t)) score += 1;
  }
  return score;
}

function bestWindow(file: RepoFile, terms: string[]): Citation {
  const lines = file.content.split("\n");
  const windowSize = 26;
  let bestStart = 0;
  let bestScore = -1;
  for (let i = 0; i < lines.length; i += 8) {
    const end = Math.min(i + windowSize, lines.length);
    const snippet = lines.slice(i, end).join("\n");
    const score = scoreContent(terms, snippet);
    if (score > bestScore) {
      bestScore = score;
      bestStart = i;
    }
  }
  const endLine = Math.min(bestStart + windowSize, lines.length);
  return {
    filePath: file.path,
    startLine: bestStart + 1,
    endLine,
    snippet: lines.slice(bestStart, endLine).join("\n"),
    relevanceScore: Math.max(bestScore, 0)
  };
}

export class RetrievalService {
  retrieve(index: RepoIndex, question: string, limit = 6): Citation[] {
    const terms = tokenize(question);
    const ranked = index.files
      .map((file) => {
        const score = scoreContent(terms, file.content);
        return { file, score };
      })
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((entry) => bestWindow(entry.file, terms));

    if (ranked.length > 0) return ranked;

    return index.files.slice(0, Math.min(limit, index.files.length)).map((file) => ({
      filePath: file.path,
      startLine: 1,
      endLine: Math.min(30, file.lineCount),
      snippet: file.content.split("\n").slice(0, 30).join("\n"),
      relevanceScore: 0
    }));
  }
}
