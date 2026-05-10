import { AIService } from "./aiService.js";
import { AuditService } from "./auditService.js";
import { IndexService } from "./indexService.js";
import { MemoryService } from "./memoryService.js";
import { RepositoryService } from "./repositoryService.js";
import { RetrievalService } from "./retrievalService.js";
export class InvestigationService {
    repositoryService = new RepositoryService();
    indexService = new IndexService();
    retrievalService = new RetrievalService();
    aiService = new AIService();
    memoryService = new MemoryService();
    auditService = new AuditService();
    async analyzeRepository(repoUrl) {
        const { repoId, localPath } = await this.repositoryService.ensureRepo(repoUrl);
        const index = await this.indexService.buildIndex(repoId, repoUrl, localPath);
        return { repoId, fileCount: index.files.length, indexedAt: index.createdAt };
    }
    async askQuestion(params) {
        const { repoId, sessionId, question } = params;
        const index = this.indexService.get(repoId);
        if (!index) {
            throw new Error("Repository is not indexed yet. Analyze repository first.");
        }
        const session = await this.memoryService.getSession(sessionId, repoId);
        const citations = this.retrievalService.retrieve(index, question, 7);
        const answer = await this.aiService.answer({
            question,
            repo: index,
            citations,
            history: session.turns
        });
        const audit = await this.auditService.audit({
            answer,
            question,
            index,
            citations
        });
        await this.memoryService.appendTurn(sessionId, repoId, {
            role: "user",
            content: question,
            createdAt: Date.now()
        });
        await this.memoryService.appendTurn(sessionId, repoId, {
            role: "assistant",
            content: answer,
            citations,
            createdAt: Date.now()
        });
        return {
            answer,
            citations,
            audit,
            timeline: [
                "Parsed question and loaded session memory",
                "Retrieved relevant code snippets",
                "Generated investigation answer",
                "Executed independent audit checks"
            ]
        };
    }
}
