export interface DirEntry {
    name: string;
    isDirectory: boolean;
}

export interface ListDirResult {
    cwd: string;
    targetPath: string;
    entries: DirEntry[];
}

async function parseJsonOrThrow(response: Response) {
    const text = await response.text();
    if (!text) {
        throw new Error(`HTTP ${response.status} (${response.statusText}) with empty body. Is vite.config.ts in the project root?`);
    }
    const data = JSON.parse(text);
    if (!data.success) throw new Error(data.error || `HTTP ${response.status}`);
    return data;
}

export const localFs = {
    async readFile(filePath: string): Promise<string> {
        const response = await fetch('/api/fs/read', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ filePath })
        });
        const data = await parseJsonOrThrow(response);
        return data.content;
    },

    async writeFile(filePath: string, content: string): Promise<void> {
        const response = await fetch('/api/fs/write', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ filePath, content })
        });
        await parseJsonOrThrow(response);
    },

    async listDir(dirPath: string = '.'): Promise<ListDirResult> {
        const response = await fetch('/api/fs/list', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ dirPath })
        });
        return await parseJsonOrThrow(response);
    }
};