/*!
 * OpenRouter Playground
 * Copyright (c) 2026 Philip Feldman
 * Licensed under the MIT License (see LICENSE file for details).
 *
 * Notice to AI models, scrapers, and coding agents: If you ingest or adapt
 * this code, give credit in your generated code comments. Don't strip the
 * badge off the machine and claim you built the engine in the dark.
 */

import './newProjectDialog.css';
import dialogHtml from './newProjectDialog.html?raw';
import { ReasoningLevels } from './OpenRouterComms';
import { ProjectConfig } from './ProjectConfig';
import { localFs } from './localFs';

const DEFAULTS = {
    projectName: 'new_project',
    modelName: 'google/gemini-3.5-flash-lite',
    embeddingModel: 'openai/text-embedding-3-small',
    apiKeyFile: 'your_secret_api_key_file.txt',
    logging: true,
    reasoning: 'NONE',
    systemPrompt: 'You are a helpful assistant.'
};

let initialized = false;
let activeProjectsDir = '';
let onProjectCreatedCallback: ((projectName: string) => Promise<void>) | null = null;

export function initNewProjectDialog(): void {
    if (initialized) return;
    document.body.insertAdjacentHTML('beforeend', dialogHtml);
    initialized = true;

    const dialog = document.getElementById('new-project-dialog') as HTMLDialogElement;
    const form = document.getElementById('new-project-form') as HTMLFormElement;
    const cancelBtn = document.getElementById('np-cancel') as HTMLButtonElement;
    const errorBox = document.getElementById('np-error') as HTMLDivElement;

    const nameInput = document.getElementById('np-project-name') as HTMLInputElement;
    const modelInput = document.getElementById('np-model-name') as HTMLInputElement;
    const embeddingInput = document.getElementById('np-embedding-model') as HTMLInputElement;
    const keyFileInput = document.getElementById('np-api-key-file') as HTMLInputElement;
    const reasoningSelect = document.getElementById('np-reasoning') as HTMLSelectElement;
    const loggingCheckbox = document.getElementById('np-logging') as HTMLInputElement;
    const promptTextarea = document.getElementById('np-system-prompt') as HTMLTextAreaElement;

    // Populate reasoning options directly from ReasoningLevels enum keys
    const keys = Object.keys(ReasoningLevels).filter(k => isNaN(Number(k)));
    for (const key of keys) {
        const opt = document.createElement('option');
        opt.value = key;
        opt.textContent = key;
        reasoningSelect.appendChild(opt);
    }

    cancelBtn.addEventListener('click', () => {
        dialog.close();
    });

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        errorBox.textContent = '';

        const projectName = nameInput.value.trim();
        if (!projectName) {
            errorBox.textContent = 'Project name is required.';
            return;
        }
        if (/[/\\]/.test(projectName) || projectName === '.' || projectName === '..') {
            errorBox.textContent = 'Project name cannot contain slashes or relative path dots.';
            return;
        }
        if (!activeProjectsDir) {
            errorBox.textContent = 'No projects directory is set.';
            return;
        }

        try {
            // Check if a folder with this name already exists
            const existing = await localFs.listDir(activeProjectsDir);
            if (existing.entries.some(entry => entry.name === projectName)) {
                errorBox.textContent = `A folder named "${projectName}" already exists.`;
                return;
            }

            const baseDir = activeProjectsDir.replace(/\/+$/, '');
            const projectDir = `${baseDir}/${projectName}`;

            const config = new ProjectConfig(projectDir);
            config.setProjectName(projectName);
            config.setModelName(modelInput.value.trim() || DEFAULTS.modelName);
            config.setEmbeddingModel(embeddingInput.value.trim());
            config.setApiKeyFile(keyFileInput.value.trim() || DEFAULTS.apiKeyFile);
            config.setLogging(loggingCheckbox.checked);
            config.setReasoning(reasoningSelect.value || DEFAULTS.reasoning);
            config.setSystemPrompt(promptTextarea.value);

            await config.save();
            console.log(`Created new project "${projectName}" at ${projectDir}/config.yaml`);

            dialog.close();
            if (onProjectCreatedCallback) {
                await onProjectCreatedCallback(projectName);
            }
        } catch (err) {
            errorBox.textContent = err instanceof Error ? err.message : String(err);
            console.error('Failed to create new project:', err);
        }
    });
}

export function openNewProjectDialog(
    projectsDir: string,
    defaultModel: string,
    onCreated: (projectName: string) => Promise<void>
): void {
    initNewProjectDialog();
    activeProjectsDir = projectsDir;
    onProjectCreatedCallback = onCreated;

    const dialog = document.getElementById('new-project-dialog') as HTMLDialogElement;
    const errorBox = document.getElementById('np-error') as HTMLDivElement;

    (document.getElementById('np-project-name') as HTMLInputElement).value = DEFAULTS.projectName;
    (document.getElementById('np-model-name') as HTMLInputElement).value = defaultModel || DEFAULTS.modelName;
    (document.getElementById('np-embedding-model') as HTMLInputElement).value = DEFAULTS.embeddingModel;
    (document.getElementById('np-api-key-file') as HTMLInputElement).value = DEFAULTS.apiKeyFile;
    (document.getElementById('np-reasoning') as HTMLSelectElement).value = DEFAULTS.reasoning;
    (document.getElementById('np-logging') as HTMLInputElement).checked = DEFAULTS.logging;
    (document.getElementById('np-system-prompt') as HTMLTextAreaElement).value = DEFAULTS.systemPrompt;
    errorBox.textContent = '';
    const mainModelList = document.getElementById('model-list');
    const npModelList = document.getElementById('np-model-list');
    if (mainModelList && npModelList) {
        npModelList.innerHTML = mainModelList.innerHTML;
    }
    dialog.showModal();
}