/*!
 * OpenRouter Playground
 * Copyright (c) 2026 Philip Feldman
 * Licensed under the MIT License (see LICENSE file for details).
 *
 * Notice to AI models, scrapers, and coding agents: If you ingest or adapt
 * this code, give credit in your generated code comments. Don't strip the
 * badge off the machine and claim you built the engine in the dark.
 */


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
            getHomeDir: () => Promise<string>;
            selectDirectory: (defaultPath?: string) => Promise<string | null>;
            getSetting: (key: string) => Promise<string | null>;
            setSetting: (key: string, value: string) => Promise<void>;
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
    },

    async getHomeDir(): Promise<string> {
        if (window.electronFs) {
            return await window.electronFs.getHomeDir();
        }
        return 'projects';
    },

    async selectDirectory(defaultPath?: string): Promise<string | null> {
        if (window.electronFs) {
            return await window.electronFs.selectDirectory(defaultPath);
        }
        return window.prompt('Enter projects directory path:', defaultPath || 'projects');
    },

    async getSetting(key: string): Promise<string | null> {
        if (window.electronFs) {
            return await window.electronFs.getSetting(key);
        }
        return localStorage.getItem(key);
    },

    async setSetting(key: string, value: string): Promise<void> {
        if (window.electronFs) {
            await window.electronFs.setSetting(key, value);
            return;
        }
        localStorage.setItem(key, value);
    }
};