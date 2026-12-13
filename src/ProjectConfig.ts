import * as yaml from 'js-yaml';
import { localFs } from './localFs';

interface RawProjectConfig {
    project_name?: string;
    model_name?: string;
    embedding_model?: string;
    logging?: boolean;
    system_prompt?: string;
}

export class ProjectConfig {
    private projectDir: string;
    private projectName: string = '';
    private modelName: string = '';
    private embeddingModel: string = '';
    private logging: boolean = false;
    private systemPrompt: string = '';

    constructor(projectDir: string) {
        // Strip any trailing slash so path joining is consistent
        this.projectDir = projectDir.replace(/\/+$/, '');
    }

    async load(): Promise<void> {
        const configPath = `${this.projectDir}/config.yaml`;
        const fileContent = await localFs.readFile(configPath);
        const parsed = (yaml.load(fileContent) as RawProjectConfig) || {};

        this.projectName = parsed.project_name ?? '';
        this.modelName = parsed.model_name ?? '';
        this.embeddingModel = parsed.embedding_model ?? '';
        this.logging = Boolean(parsed.logging);
        this.systemPrompt = parsed.system_prompt ?? '';
    }

    async save(): Promise<void> {
        const configPath = `${this.projectDir}/config.yaml`;
        const data: RawProjectConfig = {
            project_name: this.projectName,
            model_name: this.modelName,
            embedding_model: this.embeddingModel,
            logging: this.logging,
            system_prompt: this.systemPrompt
        };
        const yamlContent = yaml.dump(data, { lineWidth: -1, noRefs: true });
        await localFs.writeFile(configPath, yamlContent);
    }

    setModelName(modelName: string): void {
        this.modelName = modelName;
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

    getEmbeddingModel(): string {
        return this.embeddingModel;
    }

    isLogging(): boolean {
        return this.logging;
    }

    getSystemPrompt(): string {
        return this.systemPrompt;
    }
}