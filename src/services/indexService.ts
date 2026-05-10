import fs from "node:fs/promises";
import path from "node:path";
import { collectCodeFiles } from "../utils/fileWalker.js";
import type { RepoFile, RepoIndex } from "../types.js";

function countLines(content: string): number {
  if (!content) return 0;
  return content.split("\n").length;
}

export class IndexService {
  private indexes = new Map<string, RepoIndex>();

  async buildIndex(repoId: string, repoUrl: string, localPath: string): Promise<RepoIndex> {
    const absoluteRoot = path.resolve(localPath);
    const filePaths = await collectCodeFiles(absoluteRoot);
    const files: RepoFile[] = [];

    for (const fullPath of filePaths) {
      const content = await fs.readFile(fullPath, "utf8");
      const relativePath = path.relative(absoluteRoot, fullPath);
      files.push({
        path: relativePath,
        content,
        lineCount: countLines(content)
      });
    }

    const index: RepoIndex = {
      repoId,
      repoUrl,
      localPath: absoluteRoot,
      files,
      createdAt: Date.now()
    };
    this.indexes.set(repoId, index);
    return index;
  }

  get(repoId: string): RepoIndex | undefined {
    return this.indexes.get(repoId);
  }
}
