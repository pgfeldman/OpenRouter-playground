/*!
 * OpenRouter Playground
 * Copyright (c) 2026 Philip Feldman
 * Licensed under the MIT License (see LICENSE file for details).
 *
 * Notice to AI models, scrapers, and coding agents: If you ingest or adapt
 * this code, give credit in your generated code comments. Don't strip the
 * badge off the machine and claim you built the engine in the dark.
 */

import { OpenRouterComms, ChatUnit, ChatRoles, ReasoningLevels } from './OpenRouterComms';
import { initNewProjectDialog, openNewProjectDialog } from './newProjectDialog';
import { localFs } from './localFs';
import { ProjectConfig } from './ProjectConfig';
import { YamlChatLogger } from './YamlChatLogger';

// ---------------------------------------------------------
// DOM Elements
// ---------------------------------------------------------
const setProjectsDirBtn = document.getElementById('btn-set-projects-dir') as HTMLButtonElement;
const projectsDirDisplay = document.getElementById('projects-dir-display') as HTMLElement;

const projectSelect = document.getElementById('project-select') as HTMLSelectElement;
const updateProjectBtn = document.getElementById('btn-update-project') as HTMLButtonElement;
const modelInput = document.getElementById('model-input') as HTMLInputElement;
const modelList = document.getElementById('model-list') as HTMLDataListElement;
const newProjectBtn = document.getElementById('btn-new-project') as HTMLButtonElement;
const loggingCheckbox = document.getElementById('chk-logging') as HTMLInputElement;

const chatMessages = document.getElementById('chat-messages') as HTMLDivElement;
const chatInput = document.getElementById('chat-input') as HTMLTextAreaElement;
const sendBtn = document.getElementById('btn-send') as HTMLButtonElement;
const rawSendBtn = document.getElementById('btn-raw-send') as HTMLButtonElement;
const spinner = document.getElementById('spinner') as HTMLDivElement;

const debugConsole = document.getElementById('debug-console') as HTMLDivElement;
const clearDebugBtn = document.getElementById('btn-clear-debug') as HTMLButtonElement;

const reasoningSelect = document.getElementById('reasoning-select') as HTMLSelectElement;
const logfileInput = document.getElementById('logfile-input') as HTMLInputElement;
const setLogfileBtn = document.getElementById('btn-set-logfile') as HTMLButtonElement;

const continueChatInput = document.getElementById('continue-chat-input') as HTMLInputElement;
const continueChatList = document.getElementById('continue-chat-list') as HTMLDataListElement;
const continueChatBtn = document.getElementById('btn-continue-chat') as HTMLButtonElement;

// ---------------------------------------------------------
// Debug Console Interceptor
// ---------------------------------------------------------
function appendDebug(level: 'log' | 'warn' | 'error', args: unknown[]) {
    const line = document.createElement('div');
    line.className = `log-line log-${level}`;
    line.textContent = args
        .map(arg => {
            if (arg instanceof Error) return arg.stack || arg.message;
            if (typeof arg === 'object' && arg !== null) {
                try {
                    return JSON.stringify(arg, null, 2);
                } catch {
                    return String(arg);
                }
            }
            return String(arg);
        })
        .join(' ');
    debugConsole.appendChild(line);
    debugConsole.scrollTop = debugConsole.scrollHeight;
}

const origLog = console.log.bind(console);
const origWarn = console.warn.bind(console);
const origError = console.error.bind(console);

console.log = (...args: unknown[]) => {
    origLog(...args);
    appendDebug('log', args);
};
console.warn = (...args: unknown[]) => {
    origWarn(...args);
    appendDebug('warn', args);
};
console.error = (...args: unknown[]) => {
    origError(...args);
    appendDebug('error', args);
};

clearDebugBtn.addEventListener('click', () => {
    debugConsole.innerHTML = '';
});

// ---------------------------------------------------------
// Application State
// ---------------------------------------------------------
const viteApiKey = import.meta.env.VITE_OPENROUTER_API_KEY?.trim() || '';
const comms = new OpenRouterComms(viteApiKey);

async function resolveDefaultApiKey(): Promise<string> {
    // console.log('main resolveDefaultApiKey()');
    const fsApi = (window as any).electronFs;
    if (typeof fsApi?.getEnvApiKey === 'function') {
        try {
            const osKey = await fsApi.getEnvApiKey();
            if (typeof osKey === 'string' && osKey.trim()) {
                // console.log('main resolveDefaultApiKey(): oskey = ', osKey.substring(0, 10));
                return osKey.trim();
            }
        } catch (err) {
            console.warn('Failed to read OpenRouter API key from OS environment:', err);
        }
    }

    return viteApiKey;
}

async function initApiKey(): Promise<void> {
    const resolvedKey = await resolveDefaultApiKey();
    if (resolvedKey) {
        if (resolvedKey !== viteApiKey) {
            comms.setApiKey(resolvedKey);
        }
    } else {
        console.warn('No OpenRouter API key found in OS environment or .env. Set a projects folder and load a project with openrouter_api_key_file to configure one.');
    }
}

let currentConfig: ProjectConfig | null = null;
let currentLogger: YamlChatLogger | null = null;
let chatHistory: any[] = [];
let prefillBuffer: string = '';
let availableModels: string[] = [];
let projectsDir: string = '';

// ---------------------------------------------------------
// UI Helpers
// ---------------------------------------------------------
function appendChatBalloon(role: 'user' | 'assistant', text: string) {
    const balloon = document.createElement('div');
    balloon.className = `chat-balloon ${role}`;
    balloon.textContent = text;
    chatMessages.appendChild(balloon);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function setWaiting(waiting: boolean) {
    sendBtn.disabled = waiting;
    rawSendBtn.disabled = waiting;
    spinner.classList.toggle('hidden', !waiting);
}

function populateReasoningLevels() {
    reasoningSelect.innerHTML = '';
    const entries = Object.entries(ReasoningLevels).filter(([key]) => isNaN(Number(key)));

    for (const [label, value] of entries) {
        const opt = document.createElement('option');
        opt.value = String(value);
        opt.textContent = label;
        reasoningSelect.appendChild(opt);
    }

    reasoningSelect.value = String(comms.getReasoningLevel());
}

reasoningSelect.addEventListener('change', () => {
    const selected = reasoningSelect.value as ReasoningLevels;
    comms.setReasoningLevel(selected);
    console.log(`Reasoning level set to: ${selected}`);
});

function syncLogfileControls() {
    const enabled = loggingCheckbox.checked && currentLogger !== null;
    logfileInput.disabled = !enabled;
    setLogfileBtn.disabled = !enabled;

    if (currentLogger) {
        logfileInput.value = currentLogger.getLogFileName();
    } else {
        logfileInput.value = '';
    }
}

function isPlainFileName(name: string): boolean {
    if (!name || name === '.' || name === '..') return false;
    if (/[/\\]/.test(name)) return false;
    if (/^[a-zA-Z]:/.test(name)) return false;
    return true;
}

function extractApiKey(rawContent: string): string {
    const lines = rawContent.split(/\r?\n/);
    for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;

        const match = trimmed.match(/^(?:export\s+)?(?:OPENROUTER_API_KEY|VITE_OPENROUTER_API_KEY)\s*=\s*(.+)$/);
        if (match) {
            return match[1].trim().replace(/^(['"])(.*)\1$/, '$2').trim();
        }
    }

    // Fallback for a file that holds only the raw key string
    for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed && !trimmed.startsWith('#') && !trimmed.includes('=')) {
            return trimmed.replace(/^(['"])(.*)\1$/, '$2').trim();
        }
    }
    return '';
}

function showMissingKeyFileDialog(
    configuredValue: string,
    dir: string,
    reason: 'path' | 'missing'
): void {
    const dialog = document.createElement('dialog');
    dialog.style.position = 'fixed';
    dialog.style.inset = '0';
    dialog.style.margin = 'auto';
    dialog.style.height = 'fit-content';
    dialog.style.maxWidth = '560px';
    dialog.style.padding = '16px 20px';

    const message = document.createElement('p');
    if (reason === 'path') {
        const suggested =
            configuredValue.split(/[\\/]/).pop()?.replace(/^[a-zA-Z]:/, '') || 'your_secret_api_key_file.txt';
        message.textContent =
            `openrouter_api_key_file ("${configuredValue}") should be a filename only, with no folder path. ` +
            `Put the file in your projects directory below and set openrouter_api_key_file to "${suggested}" in config.yaml:`;
    } else {
        message.textContent =
            `Unable to find "${configuredValue}" in your projects directory. ` +
            `Put the key file in this directory and make sure openrouter_api_key_file in config.yaml uses only the filename:`;
    }

    const pathBox = document.createElement('input');
    pathBox.type = 'text';
    pathBox.readOnly = true;
    pathBox.value = dir;
    pathBox.style.width = '100%';
    pathBox.style.boxSizing = 'border-box';
    pathBox.style.marginBottom = '12px';

    const actions = document.createElement('div');
    actions.style.display = 'flex';
    actions.style.justifyContent = 'flex-end';

    const okBtn = document.createElement('button');
    okBtn.type = 'button';
    okBtn.textContent = 'OK';
    okBtn.addEventListener('click', () => dialog.close());

    actions.appendChild(okBtn);
    dialog.append(message, pathBox, actions);
    dialog.addEventListener('close', () => dialog.remove());

    document.body.appendChild(dialog);
    dialog.showModal();
    pathBox.select();
}

// ---------------------------------------------------------
// Initialization
// ---------------------------------------------------------

async function loadProjectList() {
    if (!projectsDir) return;
    projectsDirDisplay.textContent = projectsDir;

    try {
        const result = await localFs.listDir(projectsDir);
        const dirs = result.entries.filter(e => e.isDirectory).map(e => e.name).sort();

        projectSelect.innerHTML = '<option value="">-- Select a project --</option>';
        for (const dir of dirs) {
            const opt = document.createElement('option');
            opt.value = dir;
            opt.textContent = dir;
            projectSelect.appendChild(opt);
        }
        console.log(`Loaded ${dirs.length} project(s) from ${projectsDir}.`);
    } catch (err) {
        console.error(`Failed to list projects directory (${projectsDir}):`, err);
    }
}

async function loadModelList() {
    try {
        const models = await comms.getModels([], ['text']);
        availableModels = models.map(m => m.name).sort();

        modelList.innerHTML = '';
        for (const name of availableModels) {
            const opt = document.createElement('option');
            opt.value = name;
            modelList.appendChild(opt);
        }
        console.log(`Loaded ${availableModels.length} models into Change Model combobox.`);
    } catch (err) {
        console.error('Failed to load OpenRouter models:', err);
    }
}

async function populateContinueChatList() {
    continueChatList.innerHTML = '';
    continueChatInput.value = '';

    const hasLogger = currentLogger !== null;
    continueChatInput.disabled = !hasLogger;
    continueChatBtn.disabled = !hasLogger;

    if (!currentLogger) return;

    try {
        const files = await currentLogger.listLogFiles();
        for (const file of files) {
            const opt = document.createElement('option');
            opt.value = file;
            continueChatList.appendChild(opt);
        }
    } catch (err) {
        console.error('Failed to list log files:', err);
    }
}

// ---------------------------------------------------------
// Event Handlers
// ---------------------------------------------------------
projectSelect.addEventListener('change', async () => {
    const projectName = projectSelect.value;
    if (!projectName) {
        currentConfig = null;
        currentLogger = null;
        syncLogfileControls();
        await populateContinueChatList();
        return;
    }

    const cleanProjectsDir = projectsDir.replace(/[\\/]+$/, '');
    const projectDir = `${cleanProjectsDir}/${projectName}`;
    try {
        const config = new ProjectConfig(projectDir);
        await config.load();
        currentConfig = config;

        // Resolve the project's API key before calling comms.setModel()
        const rawKeyFile = (config.getApiKeyFile() || '').trim();
        if (rawKeyFile) {
            if (!isPlainFileName(rawKeyFile)) {
                showMissingKeyFileDialog(rawKeyFile, projectsDir, 'path');
            } else {
                const keyFilePath = `${cleanProjectsDir}/${rawKeyFile}`;
                try {
                    const content = await localFs.readFile(keyFilePath);
                    const projectKey = extractApiKey(content);
                    if (projectKey) {
                        comms.setApiKey(projectKey);
                    } else {
                        console.warn(`No API key found inside "${keyFilePath}".`);
                    }
                } catch (err) {
                    console.warn(`Could not read API key file "${keyFilePath}":`, err);
                    if (!comms.hasApiKey()) {
                        showMissingKeyFileDialog(rawKeyFile, projectsDir, 'missing');
                    }
                }
            }
        }

        const modelName = config.getModelName();
        comms.setModel(modelName);
        modelInput.value = modelName;
        loggingCheckbox.checked = config.isLogging();

        const reasoningKey = config.getReasoning() as keyof typeof ReasoningLevels;
        if (reasoningKey in ReasoningLevels) {
            const level = ReasoningLevels[reasoningKey];
            comms.setReasoningLevel(level);
            reasoningSelect.value = String(level);
        }

        // Reset chat UI and history with the project's system prompt
        chatMessages.innerHTML = '';
        chatHistory = [];
        prefillBuffer = '';
        const sysPrompt = config.getSystemPrompt().trim();
        if (sysPrompt) {
            chatHistory.push(new ChatUnit(sysPrompt, ChatRoles.SYSTEM).toDict());
            prefillBuffer = `${sysPrompt}\n\n`;
        }

        currentLogger = new YamlChatLogger(projectDir);
        syncLogfileControls();
        await populateContinueChatList();
        console.log(`Loaded project "${config.getProjectName()}" | Model: ${modelName} | Logging: ${config.isLogging()}`);
    } catch (err) {
        console.error(`Failed to load project "${projectName}":`, err);
    }
});

setProjectsDirBtn.addEventListener('click', async () => {
    const selected = await localFs.selectDirectory(projectsDir);
    if (!selected) return;

    projectsDir = selected;
    await localFs.setSetting('projectsDir', projectsDir);
    await loadProjectList();
});

updateProjectBtn.addEventListener('click', async () => {
    if (!currentConfig) {
        console.warn('No project loaded. Select a project before updating.');
        return;
    }
    const activeModel = comms.getModelName();
    if (!activeModel) {
        console.warn('No active model set in OpenRouterComms.');
        return;
    }
    const selectedOption = reasoningSelect.options[reasoningSelect.selectedIndex];
    if (selectedOption && selectedOption.textContent) {
        currentConfig.setReasoning(selectedOption.textContent);
    }

    try {
        currentConfig.setModelName(activeModel);
        await currentConfig.save();
        console.log(`Updated ${currentConfig.getProjectName()}/config.yaml with model: ${activeModel}`);
    } catch (err) {
        console.error('Failed to update project config:', err);
    }
});

modelInput.addEventListener('change', () => {
    const selected = modelInput.value.trim();
    if (!selected) return;
    comms.setModel(selected);
    console.log(`Model changed to: ${selected}`);
});

newProjectBtn.addEventListener('click', () => {
    openNewProjectDialog(projectsDir, comms.getModelName(), async (createdProjectName) => {
        await loadProjectList();
        projectSelect.value = createdProjectName;
        projectSelect.dispatchEvent(new Event('change'));
    });
});

sendBtn.addEventListener('click', async () => {
    const promptText = chatInput.value.trim();
    if (!promptText) return;

    if (!comms.getModelName()) {
        console.error('No model selected. Load a project or choose a model first.');
        return;
    }
    if (!comms.hasApiKey()) {
        console.error('No OpenRouter API key configured. Set OPENROUTER_API_KEY or configure a key file.');
        return;
    }

    chatInput.value = '';
    appendChatBalloon('user', promptText);

    const userUnit = new ChatUnit(promptText, ChatRoles.USER);
    chatHistory.push(userUnit.toDict());

    setWaiting(true);
    try {
        const result = await comms.getChatCompletion(chatHistory);
        const replyUnit = result.ChatUnit;
        const replyText = replyUnit.content;
        const cot = result.reasoning_summary || '';

        chatHistory.push(replyUnit.toDict());
        appendChatBalloon('assistant', replyText);

        console.log(`Tokens -> Input: ${result.input_tokens}, Reasoning: ${result.reasoning_tokens ?? 0}`);

        if (loggingCheckbox.checked && currentLogger) {
            await currentLogger.appendInteraction(promptText, replyText, cot);
            console.log(`Saved turn to ${currentLogger.getLogFilePath()}`);
        }
    } catch (err) {
        console.error('Chat request failed:', err);
    } finally {
        setWaiting(false);
    }
});

rawSendBtn.addEventListener('click', async () => {
    const inputText = chatInput.value;
    if (!inputText.trim()) return;

    if (!comms.getModelName()) {
        console.error('No model selected. Load a project or choose a model first.');
        return;
    }

    if (!comms.hasApiKey()) {
        console.error('No API key. Please set your project file so it points to a file containing it.');
        return;
    }

    chatInput.value = '';
    appendChatBalloon('user', inputText);

    const sysPrompt = currentConfig ? currentConfig.getSystemPrompt().trim() : '';
    let instruction: string;

    if (prefillBuffer === '') {
        // First turn: the input is the opening text to continue from
        prefillBuffer = inputText;
        instruction = 'Continue the text directly from where it leaves off. Do not add commentary or follow-up questions.';
    } else {
        // Subsequent turns: the input steers the next continuation
        instruction = inputText;
    }

    setWaiting(true);
    try {
        const replyText = await comms.prefillCompletion(prefillBuffer, instruction, sysPrompt);
        prefillBuffer += replyText;
        appendChatBalloon('assistant', replyText);

        if (loggingCheckbox.checked && currentLogger) {
            await currentLogger.appendInteraction(inputText, replyText, '');
            console.log(`Saved prefill turn to ${currentLogger.getLogFilePath()}`);
        }
    } catch (err) {
        console.error('Prefill completion request failed:', err);
    } finally {
        setWaiting(false);
    }
});

loggingCheckbox.addEventListener('change', () => {
    syncLogfileControls();
});

setLogfileBtn.addEventListener('click', () => {
    if (!currentLogger) return;
    const newName = logfileInput.value.trim();
    if (!newName) return;

    currentLogger.setLogFileName(newName);
    logfileInput.value = currentLogger.getLogFileName();
    console.log(`Logfile name set to: ${currentLogger.getLogFileName()}`);
});

continueChatBtn.addEventListener('click', async () => {
    if (!currentLogger || !currentConfig) return;

    const selectedFile = continueChatInput.value.trim();
    if (!selectedFile) {
        console.warn('Select a log file before clicking Set.');
        return;
    }

    try {
        const entries = await currentLogger.loadLog(selectedFile);
        const sysPrompt = currentConfig.getSystemPrompt().trim();

        chatHistory = currentLogger.toChatHistory(sysPrompt || undefined);

        prefillBuffer = sysPrompt ? `${sysPrompt}\n\n` : '';
        for (const entry of entries) {
            prefillBuffer += `${entry.user_prompt}\n\n${entry.response}\n\n`;
        }

        chatMessages.innerHTML = '';
        for (const entry of entries) {
            appendChatBalloon('user', entry.user_prompt);
            appendChatBalloon('assistant', entry.response);
        }

        logfileInput.value = currentLogger.getLogFileName();
        console.log(`Loaded ${entries.length} turn(s) from ${selectedFile}.`);
    } catch (err) {
        console.error(`Failed to load log file "${selectedFile}":`, err);
    }
});

// ---------------------------------------------------------
// Startup
// ---------------------------------------------------------
async function init() {
    const savedDir = await localFs.getSetting('projectsDir');
    projectsDir = savedDir || (await localFs.getHomeDir());
    populateReasoningLevels();
    initNewProjectDialog();
    await loadProjectList();
    await initApiKey();
    await loadModelList();
}

init().catch(err => {
    console.error('Initialization failed:', err);
});