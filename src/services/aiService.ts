import OpenAI from "openai";
import { config } from "../config.js";
import type { Citation, ChatTurn, RepoIndex } from "../types.js";

const SYSTEM_PROMPT = `You are a senior software investigator. Answer only using supplied code context.
Rules:
1) Provide technical reasoning.
2) Cite files and line ranges in markdown like [path:start-end].
3) If unsure, state uncertainty.
4) Do not invent files or symbols.`;

export class AIService {
  private client: OpenAI | null = null;

  constructor() {
    if (config.llm.apiKey) {
      this.client = new OpenAI({
        apiKey: config.llm.apiKey,
        baseURL: config.llm.baseUrl
      });
    }
  }

  private buildContext(citations: Citation[]): string {
    return citations
      .map(
        (c) =>
          `FILE: ${c.filePath}\nLINES: ${c.startLine}-${c.endLine}\n\`\`\`\n${c.snippet}\n\`\`\``
      )
      .join("\n\n");
  }

  async answer(params: {
    question: string;
    repo: RepoIndex;
    citations: Citation[];
    history: ChatTurn[];
  }): Promise<string> {
    const { question, citations, history } = params;
    if (!this.client) {
      return this.fallbackAnswer(question, citations);
    }

    const historyBlock = history
      .slice(-10)
      .map((turn) => `${turn.role.toUpperCase()}: ${turn.content}`)
      .join("\n");

    const prompt = `Conversation history:\n${historyBlock}\n\nCode context:\n${this.buildContext(
      citations
    )}\n\nQuestion: ${question}`;

    const response = await this.client.responses.create({
      model: config.llm.model,
      input: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: prompt }
      ],
      temperature: 0.2
    });

    return response.output_text?.trim() || this.fallbackAnswer(question, citations);
  }

  private fallbackAnswer(question: string, citations: Citation[]): string {
    const refs = citations
      .slice(0, 3)
      .map((c) => `- [${c.filePath}:${c.startLine}-${c.endLine}]`)
      .join("\n");
    return `I analyzed the repository context for: "${question}".\n\nTop references:\n${refs}\n\nConfigure LLM credentials in backend .env for deeper reasoning and richer multi-file synthesis.`;
  }
}
