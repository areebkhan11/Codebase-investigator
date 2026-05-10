import dotenv from "dotenv";
import path from "node:path";
dotenv.config();
export const config = {
    port: Number(process.env.PORT ?? 8080),
    reposRoot: process.env.REPOS_ROOT ?? path.resolve(process.cwd(), "../data/repos"),
    memoryRoot: process.env.MEMORY_ROOT ?? path.resolve(process.cwd(), "../data/memory"),
    llm: {
        apiKey: process.env.LLM_API_KEY ?? "",
        model: process.env.LLM_MODEL ?? "gpt-4o-mini",
        baseUrl: process.env.LLM_BASE_URL || undefined,
        auditModel: process.env.AUDIT_MODEL ?? "gpt-4o-mini"
    }
};
