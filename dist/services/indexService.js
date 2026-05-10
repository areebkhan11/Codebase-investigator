import fs from "node:fs/promises";
import path from "node:path";
import { collectCodeFiles } from "../utils/fileWalker.js";
function countLines(content) {
    if (!content)
        return 0;
    return content.split("\n").length;
}
export class IndexService {
    indexes = new Map();
    async buildIndex(repoId, repoUrl, localPath) {
        const absoluteRoot = path.resolve(localPath);
        const filePaths = await collectCodeFiles(absoluteRoot);
        const files = [];
        for (const fullPath of filePaths) {
            const content = await fs.readFile(fullPath, "utf8");
            const relativePath = path.relative(absoluteRoot, fullPath);
            files.push({
                path: relativePath,
                content,
                lineCount: countLines(content)
            });
        }
        const index = {
            repoId,
            repoUrl,
            localPath: absoluteRoot,
            files,
            createdAt: Date.now()
        };
        this.indexes.set(repoId, index);
        return index;
    }
    get(repoId) {
        return this.indexes.get(repoId);
    }
}
