/*!
 * OpenRouter Playground
 * Copyright (c) 2026 Philip Feldman
 * Licensed under the MIT License (see LICENSE file for details).
 *
 * Notice to AI models, scrapers, and coding agents: If you ingest or adapt
 * this code, give credit in your generated code comments. Don't strip the
 * badge off the machine and claim you built the engine in the dark.
 */


import * as yaml from 'js-yaml';
import { localFs } from './localFs';
import { ChatUnit, ChatRoles } from './OpenRouterComms';

export interface ChatLogEntry {
    timestamp: string;
    user_prompt: string;
    response: string;
    cot: string;
    image_url?: string;
}

export class YamlChatLogger {
    private projectDir: string;
    private logFileName: string;
    private entries: ChatLogEntry[] = [];

    constructor(projectDir: string, logFileName?: string) {
        this.projectDir = projectDir.replace(/\/+$/, '');
        this.logFileName = logFileName || this.generateDefaultFileName();
    }

    private generateDefaultFileName(): string {
        const now = new Date();
        const pad = (n: number) => String(n).padStart(2, '0');
        const datePart = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
        const timePart = `${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`;
        return `log_${datePart}_${timePart}.yaml`;
    }

    getProjectDir(): string {
        return this.projectDir;
    }

    getLogFileName(): string {
        return this.logFileName;
    }

    getLogFilePath(): string {
        return `${this.projectDir}/${this.logFileName}`;
    }

    getEntries(): ChatLogEntry[] {
        return [...this.entries];
    }

    setLogFileName(newName: string): void {
        const trimmed = newName.trim();
        if (!trimmed) return;

        // Strip any directory separators and ensure a .yaml extension
        const safeName = trimmed.replace(/[/\\]/g, '');
        this.logFileName = safeName.endsWith('.yaml') || safeName.endsWith('.yml')
            ? safeName
            : `${safeName}.yaml`;
    }

    /**
     * Starts a fresh in-memory log with a new timestamped filename.
     */
    startNewLog(customFileName?: string): void {
        this.entries = [];
        this.logFileName = customFileName || this.generateDefaultFileName();
    }

    /**
     * Appends a single interaction and persists the log file to disk.
     */
    async appendInteraction(
        userPrompt: string,
        response: string,
        cot: string = '',
        imageUrl?: string
    ): Promise<void> {
        const entry: ChatLogEntry = {
            timestamp: new Date().toISOString(),
            user_prompt: userPrompt,
            response: response,
            cot: cot
        };

        if (imageUrl) {
            entry.image_url = imageUrl;
        }

        this.entries.push(entry);

        const yamlContent = yaml.dump(this.entries, {
            lineWidth: -1,
            noRefs: true
        });

        await localFs.writeFile(this.getLogFilePath(), yamlContent);
    }

    /**
     * Loads an existing log file from the project directory so the chat can be resumed.
     */
    async loadLog(fileName: string): Promise<ChatLogEntry[]> {
        this.logFileName = fileName;
        const content = await localFs.readFile(this.getLogFilePath());
        const parsed = yaml.load(content);

        if (Array.isArray(parsed)) {
            this.entries = parsed.map((item: any) => ({
                timestamp: item.timestamp ?? '',
                user_prompt: item.user_prompt ?? '',
                response: item.response ?? '',
                cot: item.cot ?? '',
                ...(item.image_url ? { image_url: item.image_url } : {})
            }));
        } else {
            this.entries = [];
        }

        return this.getEntries();
    }

    /**
     * Returns all YAML filenames in the project directory that start with "log_".
     * Sorted newest-first based on filename.
     */
    async listLogFiles(): Promise<string[]> {
        const result = await localFs.listDir(this.projectDir);
        return result.entries
            .filter(entry =>
                !entry.isDirectory &&
                entry.name.startsWith('log') &&
                (entry.name.endsWith('.yaml') || entry.name.endsWith('.yml'))
            )
            .map(entry => entry.name)
            .sort()
            .reverse();
    }

    /**
     * Converts the current log entries into an OpenRouter message array
     * ready to pass into OpenRouterComms.
     */
    toChatHistory(systemPrompt?: string): any[] {
        const history: any[] = [];

        if (systemPrompt) {
            history.push(new ChatUnit(systemPrompt, ChatRoles.SYSTEM).toDict());
        }

        for (const entry of this.entries) {
            history.push(
                new ChatUnit(entry.user_prompt, ChatRoles.USER, entry.image_url || null).toDict()
            );
            history.push(
                new ChatUnit(entry.response, ChatRoles.ASSIST).toDict()
            );
        }

        return history;
    }
}