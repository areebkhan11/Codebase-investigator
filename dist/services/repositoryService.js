import fs from "node:fs/promises";
import path from "node:path";
import { simpleGit } from "simple-git";
import { config } from "../config.js";
function toRepoId(repoUrl) {
    const safe = repoUrl
        .trim()
        .replace(/^https?:\/\//, "")
        .replace(/[^\w.-]+/g, "_")
        .replace(/_git$/, "");
    return safe.toLowerCase();
}
export class RepositoryService {
    async ensureRepo(repoUrl) {
        const repoId = toRepoId(repoUrl);
        const localPath = path.join(config.reposRoot, repoId);
        await fs.mkdir(config.reposRoot, { recursive: true });
        const git = simpleGit();
        try {
            await fs.access(localPath);
            await simpleGit(localPath).fetch(["--all", "--prune"]);
            await simpleGit(localPath).pull();
        }
        catch {
            await git.clone(repoUrl, localPath, ["--depth", "1"]);
        }
        return { repoId, localPath };
    }
}
