import OpenAI from "openai";
import { config } from "../config.js";
import type { AuditResult, Citation, RepoIndex } from "../types.js";

type CitationValidation = { citation: Citation; exists: boolean; reason: string };

export class AuditService {
  private client: OpenAI | null = null;

  constructor() {
    if (config.llm.apiKey) {
      this.client = new OpenAI({
        apiKey: config.llm.apiKey,
        baseURL: config.llm.baseUrl
      });
    }
  }

  private validateCitations(index: RepoIndex, citations: Citation[]): CitationValidation[] {
    return citations.map((c) => {
      const file = index.files.find((f) => f.path === c.filePath);
      if (!file) {
        return { citation: c, exists: false, reason: "File path does not exist in indexed repository." };
      }
      if (c.startLine < 1 || c.endLine < c.startLine || c.endLine > file.lineCount) {
        return { citation: c, exists: false, reason: "Line range is out of bounds for the file." };
      }
      return { citation: c, exists: true, reason: "Citation path and line range are valid." };
    });
  }

  async audit(params: {
    answer: string;
    question: string;
    index: RepoIndex;
    citations: Citation[];
  }): Promise<AuditResult> {
    const citationChecks = this.validateCitations(params.index, params.citations);
    const citationFailures = citationChecks.filter((x) => !x.exists);

    const checks: AuditResult["checks"] = [
      {
        name: "citation_existence",
        passed: citationFailures.length === 0,
        details:
          citationFailures.length === 0
            ? "All cited files and line ranges exist."
            : citationFailures.map((x) => `${x.citation.filePath}: ${x.reason}`).join("; ")
      },
      {
        name: "reasoning_has_references",
        passed: /\[[^\]]+:\d+-\d+\]/.test(params.answer),
        details: "Answer should include line-range references."
      },
      {
        name: "hallucination_surface_check",
        passed: !/definitely|guaranteed|always/i.test(params.answer),
        details: "Flags overconfident language as potential hallucination risk."
      }
    ];

    const llmFinding = await this.independentAudit(params.question, params.answer, params.citations);
    if (llmFinding) {
      checks.push({
        name: "independent_llm_audit",
        passed: llmFinding.passed,
        details: llmFinding.details
      });
    }

    const failed = checks.filter((c) => !c.passed);
    return {
      passed: failed.length === 0,
      checks,
      findings: failed.map((f) => `${f.name}: ${f.details}`),
      confidence: failed.length === 0 ? "high" : failed.length < 3 ? "medium" : "low"
    };
  }

  private async independentAudit(
    question: string,
    answer: string,
    citations: Citation[]
  ): Promise<{ passed: boolean; details: string } | null> {
    if (!this.client) return null;
    const prompt = `You are an independent audit model. Evaluate if the answer is consistent with question and provided citations.
Question: ${question}
Answer: ${answer}
Citations: ${citations.map((c) => `${c.filePath}:${c.startLine}-${c.endLine}`).join(", ")}
Respond as JSON with keys passed(boolean) and details(string).`;
    try {
      const res = await this.client.responses.create({
        model: config.llm.auditModel,
        input: [{ role: "user", content: prompt }],
        temperature: 0
      });
      const text = res.output_text.trim();
      const parsed = JSON.parse(text) as { passed?: boolean; details?: string };
      return {
        passed: Boolean(parsed.passed),
        details: parsed.details ?? "Independent audit executed."
      };
    } catch {
      return {
        passed: false,
        details: "Independent audit model call failed or returned invalid JSON."
      };
    }
  }
}
