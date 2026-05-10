import fs from "node:fs/promises";
import path from "node:path";
import { config } from "../config.js";
import type { ChatTurn } from "../types.js";

type SessionMemory = {
  sessionId: string;
  repoId: string;
  turns: ChatTurn[];
  updatedAt: number;
};

export class MemoryService {
  private cache = new Map<string, SessionMemory>();

  private filePath(sessionId: string): string {
    return path.join(config.memoryRoot, `${sessionId}.json`);
  }

  async getSession(sessionId: string, repoId: string): Promise<SessionMemory> {
    if (this.cache.has(sessionId)) {
      return this.cache.get(sessionId)!;
    }
    await fs.mkdir(config.memoryRoot, { recursive: true });
    const fp = this.filePath(sessionId);
    try {
      const raw = await fs.readFile(fp, "utf8");
      const parsed = JSON.parse(raw) as SessionMemory;
      this.cache.set(sessionId, parsed);
      return parsed;
    } catch {
      const created: SessionMemory = {
        sessionId,
        repoId,
        turns: [],
        updatedAt: Date.now()
      };
      this.cache.set(sessionId, created);
      return created;
    }
  }

  async appendTurn(sessionId: string, repoId: string, turn: ChatTurn): Promise<void> {
    const session = await this.getSession(sessionId, repoId);
    session.turns.push(turn);
    session.updatedAt = Date.now();
    await fs.writeFile(this.filePath(sessionId), JSON.stringify(session, null, 2), "utf8");
  }
}
