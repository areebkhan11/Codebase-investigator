export type Citation = {
  filePath: string;
  startLine: number;
  endLine: number;
  snippet: string;
  relevanceScore: number;
};

export type RepoFile = {
  path: string;
  content: string;
  lineCount: number;
};

export type RepoIndex = {
  repoId: string;
  repoUrl: string;
  localPath: string;
  files: RepoFile[];
  createdAt: number;
};

export type ChatTurn = {
  role: "user" | "assistant";
  content: string;
  citations?: Citation[];
  createdAt: number;
};

export type AuditResult = {
  passed: boolean;
  checks: Array<{ name: string; passed: boolean; details: string }>;
  findings: string[];
  confidence: "low" | "medium" | "high";
};
