import * as yaml from 'js-yaml';
import { localFs } from './localFs';

interface RawProjectConfig {
    project_name?: string;
    model_name?: string;
    embedding_model?: string;
    openrouter_api_key_file?: string;
    logging?: boolean;
    system_prompt?: string;
}

export class ProjectConfig {
    private projectDir: string;
    private projectName: string = '';
    private modelName: string = '';
    private embeddingModel: string = '';
    private apiKeyFile: string = '.env';
    private apiKey: string = '';
    private logging: boolean = false;
    private systemPrompt: string = '';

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
        this.logging = Boolean(parsed.logging);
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

        // Fallback: if the file is not key=value format, treat the first non-comment line as the raw key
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

    getModelName(): string {
        return this.modelName;
    }

    setModelName(modelName: string): void {
        this.modelName = modelName;
    }

    getEmbeddingModel(): string {
        return this.embeddingModel;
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

    getSystemPrompt(): string {
        return this.systemPrompt;
    }

    async save(): Promise<void> {
        const configPath = `${this.projectDir}/config.yaml`;
        const data: RawProjectConfig = {
            project_name: this.projectName,
            model_name: this.modelName,
            embedding_model: this.embeddingModel,
            openrouter_api_key_file: this.apiKeyFile,
            logging: this.logging,
            system_prompt: this.systemPrompt
        };
        const yamlContent = yaml.dump(data, { lineWidth: -1, noRefs: true });
        await localFs.writeFile(configPath, yamlContent);
    }
}