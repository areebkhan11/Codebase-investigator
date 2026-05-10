import fs from "node:fs/promises";
import path from "node:path";
import { config } from "../config.js";
export class MemoryService {
    cache = new Map();
    filePath(sessionId) {
        return path.join(config.memoryRoot, `${sessionId}.json`);
    }
    async getSession(sessionId, repoId) {
        if (this.cache.has(sessionId)) {
            return this.cache.get(sessionId);
        }
        await fs.mkdir(config.memoryRoot, { recursive: true });
        const fp = this.filePath(sessionId);
        try {
            const raw = await fs.readFile(fp, "utf8");
            const parsed = JSON.parse(raw);
            this.cache.set(sessionId, parsed);
            return parsed;
        }
        catch {
            const created = {
                sessionId,
                repoId,
                turns: [],
                updatedAt: Date.now()
            };
            this.cache.set(sessionId, created);
            return created;
        }
    }
    async appendTurn(sessionId, repoId, turn) {
        const session = await this.getSession(sessionId, repoId);
        session.turns.push(turn);
        session.updatedAt = Date.now();
        await fs.writeFile(this.filePath(sessionId), JSON.stringify(session, null, 2), "utf8");
    }
}
