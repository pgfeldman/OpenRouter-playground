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

interface RawProjectConfig {
    project_name?: string;
    model_name?: string;
    embedding_model?: string;
    openrouter_api_key_file?: string;
    logging?: boolean;
    reasoning?: string;
    system_prompt?: string;
}

export class ProjectConfig {
    private projectDir: string;
    private projectName: string = '';
    private modelName: string = 'google/gemini-2.5-flash';
    private embeddingModel: string = 'openai/text-embedding-3-small';
    private apiKeyFile: string = '.env';
    private apiKey: string = '';
    private logging: boolean = true;
    private reasoning: string = 'NONE';
    private systemPrompt: string = 'You are a helpful assistant.';

    constructor(projectDir: string) {
        this.projectDir = projectDir.replace(/\/+$/, '');
    }

    async load(): Promise<void> {
        const configPath = `${this.projectDir}/config.yaml`;
        const fileContent = await localFs.readFile(configPath);
        const parsed = (yaml.load(fileContent) as RawProjectConfig) || {};

        this.projectName = parsed.project_name ?? '';
        this.modelName = parsed.model_name ?? '';
        this.embeddingModel = parsed.embedding_model ?? '';
        this.apiKeyFile = parsed.openrouter_api_key_file ?? '.env';
        this.logging = parsed.logging !== undefined ? Boolean(parsed.logging) : true;
        this.reasoning = (parsed.reasoning ?? 'NONE').toUpperCase();
        this.systemPrompt = parsed.system_prompt ?? '';

        this.apiKey = await this.loadApiKeyFromFile(this.apiKeyFile);
    }

    private async loadApiKeyFromFile(filePath: string): Promise<string> {
        if (!filePath) return '';
        try {
            const content = await localFs.readFile(filePath);
            return this.parseApiKey(content);
        } catch (err) {
            console.warn(`Could not read API key file "${filePath}":`, err);
            return '';
        }
    }

    private parseApiKey(content: string): string {
        const lines = content
            .split(/\r?\n/)
            .map(line => line.trim())
            .filter(line => line.length > 0 && !line.startsWith('#'));

        for (const line of lines) {
            const match = line.match(/^(?:VITE_)?OPENROUTER_API_KEY\s*=\s*(.+)$/);
            if (match) {
                return match[1].trim().replace(/^["']|["']$/g, '');
            }
        }

        if (lines.length > 0 && !lines[0].includes('=')) {
            return lines[0];
        }

        return '';
    }

    getProjectDir(): string {
        return this.projectDir;
    }

    getProjectName(): string {
        return this.projectName;
    }

    setProjectName(projectName: string): void {
        this.projectName = projectName;
    }

    getModelName(): string {
        return this.modelName;
    }

    setModelName(modelName: string): void {
        this.modelName = modelName;
    }

    getEmbeddingModel(): string {
        return this.embeddingModel;
    }

    setEmbeddingModel(embeddingModel: string): void {
        this.embeddingModel = embeddingModel;
    }

    getApiKeyFile(): string {
        return this.apiKeyFile;
    }

    setApiKeyFile(apiKeyFile: string): void {
        this.apiKeyFile = apiKeyFile;
    }

    getApiKey(): string {
        return this.apiKey;
    }

    isLogging(): boolean {
        return this.logging;
    }

    setLogging(logging: boolean): void {
        this.logging = logging;
    }

    getReasoning(): string {
        return this.reasoning;
    }

    setReasoning(reasoning: string): void {
        this.reasoning = reasoning.toUpperCase();
    }

    getSystemPrompt(): string {
        return this.systemPrompt;
    }

    setSystemPrompt(systemPrompt: string): void {
        this.systemPrompt = systemPrompt;
    }

    async save(): Promise<void> {
        const configPath = `${this.projectDir}/config.yaml`;
        const data: RawProjectConfig = {
            project_name: this.projectName,
            model_name: this.modelName,
            embedding_model: this.embeddingModel,
            openrouter_api_key_file: this.apiKeyFile,
            logging: this.logging,
            reasoning: this.reasoning,
            system_prompt: this.systemPrompt
        };
        const yamlContent = yaml.dump(data, {
            lineWidth: -1,
            noRefs: true,
            forceQuotes: true,
            quoteStyle: 'double'
        });
        await localFs.writeFile(configPath, yamlContent);
    }
}