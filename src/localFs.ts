export interface DirEntry {
    name: string;
    isDirectory: boolean;
}

export interface ListDirResult {
    cwd: string;
    targetPath: string;
    entries: DirEntry[];
}

declare global {
    interface Window {
        electronFs?: {
            readFile: (filePath: string) => Promise<string>;
            writeFile: (filePath: string, content: string) => Promise<void>;
            listDir: (dirPath?: string) => Promise<ListDirResult>;
        };
    }
}

async function parseJsonOrThrow(response: Response) {
    const text = await response.text();
    if (!text) {
        throw new Error(`HTTP ${response.status} (${response.statusText}) with empty body.`);
    }
    const data = JSON.parse(text);
    if (!data.success) throw new Error(data.error || `HTTP ${response.status}`);
    return data;
}

export const localFs = {
    async readFile(filePath: string): Promise<string> {
        if (window.electronFs) {
            return await window.electronFs.readFile(filePath);
        }
        const response = await fetch('/api/fs/read', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ filePath })
        });
        const data = await parseJsonOrThrow(response);
        return data.content;
    },

    async writeFile(filePath: string, content: string): Promise<void> {
        if (window.electronFs) {
            await window.electronFs.writeFile(filePath, content);
            return;
        }
        const response = await fetch('/api/fs/write', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ filePath, content })
        });
        await parseJsonOrThrow(response);
    },

    async listDir(dirPath: string = '.'): Promise<ListDirResult> {
        if (window.electronFs) {
            return await window.electronFs.listDir(dirPath);
        }
        const response = await fetch('/api/fs/list', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ dirPath })
        });
        return await parseJsonOrThrow(response);
    }
};