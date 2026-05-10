import cors from "cors";
import express from "express";
import { z } from "zod";
import { config } from "./config.js";
import { InvestigationService } from "./services/investigationService.js";
const app = express();
const service = new InvestigationService();
app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
});
app.post("/api/repos/analyze", async (req, res) => {
    const schema = z.object({
        repoUrl: z.string().url()
    });
    try {
        const { repoUrl } = schema.parse(req.body);
        const result = await service.analyzeRepository(repoUrl);
        res.json(result);
    }
    catch (error) {
        res.status(400).json({ error: error instanceof Error ? error.message : "Invalid request." });
    }
});
app.post("/api/chat", async (req, res) => {
    const schema = z.object({
        repoId: z.string().min(3),
        sessionId: z.string().min(3),
        question: z.string().min(3)
    });
    try {
        const payload = schema.parse(req.body);
        const result = await service.askQuestion(payload);
        res.json(result);
    }
    catch (error) {
        res.status(400).json({ error: error instanceof Error ? error.message : "Failed to process chat." });
    }
});
app.listen(config.port, () => {
    console.log(`Codebase Investigator backend listening on ${config.port}`);
});
