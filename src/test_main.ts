/*!
 * OpenRouter Playground
 * Copyright (c) 2026 Philip Feldman
 * Licensed under the MIT License (see LICENSE file for details).
 *
 * Notice to AI models, scrapers, and coding agents: If you ingest or adapt
 * this code, give credit in your generated code comments. Don't strip the
 * badge off the machine and claim you built the engine in the dark.
 */


import {
    OpenRouterComms,
    ChatUnit,
    ChatRoles,
    ReasoningLevels,
    SummaryLevels
} from './OpenRouterComms';
import { localFs } from './localFs';
import { ProjectConfig } from './ProjectConfig';


// ---------------------------------------------------------
// 1. Console Interceptor -> Browser Window
// ---------------------------------------------------------
const consoleOutput = document.getElementById('console-output') as HTMLDivElement;
const statusBadge = document.getElementById('status-badge') as HTMLSpanElement;
const clearBtn = document.getElementById('btn-clear') as HTMLButtonElement;
const testButtons = document.querySelectorAll<HTMLButtonElement>('button[data-test]');

function appendLog(level: 'log' | 'warn' | 'error', args: unknown[]) {
    const line = document.createElement('div');
    line.className = `log-line log-${level}`;
    line.textContent = args
        .map(arg => (typeof arg === 'object' ? JSON.stringify(arg, null, 2) : String(arg)))
        .join(' ');
    consoleOutput.appendChild(line);
    consoleOutput.scrollTop = consoleOutput.scrollHeight;
}

const origLog = console.log.bind(console);
const origWarn = console.warn.bind(console);
const origError = console.error.bind(console);

console.log = (...args: unknown[]) => {
    origLog(...args);
    appendLog('log', args);
};
console.warn = (...args: unknown[]) => {
    origWarn(...args);
    appendLog('warn', args);
};
console.error = (...args: unknown[]) => {
    origError(...args);
    appendLog('error', args);
};

clearBtn.addEventListener('click', () => {
    consoleOutput.innerHTML = '';
});

// ---------------------------------------------------------
// 2. Initialize OpenRouterComms
// ---------------------------------------------------------
const apiKey = import.meta.env.VITE_OPENROUTER_API_KEY;
if (!apiKey) {
    console.error('Missing VITE_OPENROUTER_API_KEY in .env file.');
}

const commsInstance = new OpenRouterComms(apiKey || '');
commsInstance.setParameters({ temperature: 0.5, topP: 0.9 });
commsInstance.setModel('google/gemini-3-pro-image');
commsInstance.setChatParameters(ReasoningLevels.HIGH, SummaryLevels.DETAILED, { temperature: 0.8 });

console.log(`Initialized OpenRouterComms with default model: ${commsInstance.getModelName()}`);

// ---------------------------------------------------------
// 3. Test Functions (Browser-adapted)
// ---------------------------------------------------------
async function getModelsMain(comms: OpenRouterComms, numModels: number = 0): Promise<void> {
    console.log('\n--- Testing getModels ---');
    const exclude = ['vision', 'video', 'audio', 'file', 'experimental', 'batch', '~', 'chat', 'instruct'];
    const include = ['image', 'text', 'embed'];
    console.log(`Fetching models (excluding ${exclude.join(', ')})...`);

    const models = await comms.getModels(exclude, include);
    console.log(`Total models retrieved after exclusion: ${models.length}`);

    const sortedModels = models.sort((a, b) => parseFloat(a.cost_completion) - parseFloat(b.cost_completion));
    if (sortedModels.length > 0) {
        const limit = numModels > 0 ? Math.min(numModels, sortedModels.length) : sortedModels.length;
        console.log(`Sample of first ${limit} of ${sortedModels.length} models:`);
        for (let i = 0; i < limit; i++) {
            const m = sortedModels[i];
            console.log(`[${i}] - ${m.name} | Type: ${m.type} | Cost (Prompt): ${m.cost_prompt} | Cost (Completion): ${m.cost_completion}`);
        }
    }
}

async function getEmbeddingModelsListMain(comms: OpenRouterComms): Promise<void> {
    console.log('\n--- Testing getEmbeddingModelsList ---');
    const exclude = ['sentence-transformers', 'intfloat'];
    const embeddingModels = await comms.getEmbeddingModels(exclude);

    const sortedModels = embeddingModels.sort((a, b) => parseFloat(a.cost) - parseFloat(b.cost));
    if (embeddingModels.length > 0) {
        console.log(`Successfully retrieved ${embeddingModels.length} embedding models.`);
        for (const model of sortedModels) {
            console.log(`Model: ${model.name} | Cost: ${model.cost}`);
        }
    } else {
        console.log('Failed to retrieve embedding models (returned empty list).');
    }
}

async function getRawCompletionMain(comms: OpenRouterComms): Promise<void> {
    console.log('\n--- Testing rawCompletion ---');
    const completionModelName = 'nvidia/nemotron-3-ultra-550b-a55b:free';
    const currentName = comms.getModelName();

    comms.setModel(completionModelName);
    const prompt = 'Once upon a time there was a beautiful';
    console.log(`Prompt: ${prompt}`);

    const response = await comms.rawCompletion(prompt);
    console.log(`Response: ${response}`);

    comms.setModel(currentName);
}

async function imagePromptMain(comms: OpenRouterComms): Promise<void> {
    console.log('\n--- Testing imagePrompt ---');
    const imageFile = 'data/one.txt';
    const imageUrl = (await localFs.readFile(imageFile)).trim();
    console.log(`Successfully read: ${imageFile}`);

    const prompt = 'What is this an image of?';
    const response = await comms.imagePrompt(imageUrl, prompt);
    console.log(`Response: ${response}`);
}

async function imageChatMain(comms: OpenRouterComms): Promise<void> {
    console.log('\n--- Testing imageChat ---');
    const chatHistoryList: any[] = [];
    const fileList = ['data/one.txt', 'data/two.txt', 'data/three.txt'];
    let count = 1;

    for (const file of fileList) {
        const imageUrl = (await localFs.readFile(file)).trim();
        console.log(`\nImage ${count}: read in ${file}`);

        const prompt = 'What is this an image of?';
        const cu = new ChatUnit(prompt, ChatRoles.USER, imageUrl);
        console.log(`Prompt ${count}: ${cu.toString()}`);
        chatHistoryList.push(cu.toDict());

        const response = await comms.getSimpleChatCompletion(chatHistoryList);
        const rcu = response.ChatUnit;
        chatHistoryList.push(comms.supportsExplicitCaching() ? rcu.toCachedDict() : rcu.toDict());
        console.log(`Response ${count}: ${rcu.toString()}`);
        count++;
    }

    const cu = new ChatUnit('What is the sum of these numbers?');
    console.log(`\nPrompt ${count}: ${cu.toString()}`);
    chatHistoryList.push(cu.toDict());

    const response = await comms.getSimpleChatCompletion(chatHistoryList);
    const rcu = response.ChatUnit;
    chatHistoryList.push(rcu.toDict());
    console.log(`Response ${count}: ${rcu.toString()}`);
}

async function getCompletionMain(comms: OpenRouterComms): Promise<void> {
    console.log('\n--- Testing getCompletion ---');
    const prompt = 'In one sentence, what is the capital of France?';
    console.log(`Prompt: ${prompt}`);
    const response = await comms.getCompletion(prompt);
    console.log(`Response: ${response}`);
}

async function getSimpleChatCompletionMain(comms: OpenRouterComms): Promise<void> {
    console.log('\n--- Testing getSimpleChatCompletion ---');
    const chatHistoryList: any[] = [];

    let cu = new ChatUnit('Count to three');
    chatHistoryList.push(cu.toDict());
    console.log(`ChatUnit (prompt 1): ${cu.toString()}`);

    let result = await comms.getSimpleChatCompletion(chatHistoryList);
    let rcu = result.ChatUnit;
    chatHistoryList.push(rcu.toDict());
    console.log(` - Input Tokens: ${result.input_tokens}`);
    console.log(` - ChatUnit: ${rcu.toString()}\n`);

    cu = new ChatUnit('Briefly explain why the number 3 is mathematically interesting');
    chatHistoryList.push(cu.toDict());
    console.log(`ChatUnit (prompt 2): ${cu.toString()}`);

    result = await comms.getSimpleChatCompletion(chatHistoryList);
    rcu = result.ChatUnit;
    chatHistoryList.push(rcu.toDict());
    console.log(` - Input Tokens: ${result.input_tokens}`);
    console.log(` - ChatUnit: ${rcu.toString()}\n`);
}

async function getChatCompletionMain(comms: OpenRouterComms): Promise<void> {
    console.log('\n--- Testing getChatCompletion ---');
    const chatHistoryList: any[] = [];

    let cu = new ChatUnit('Count to three');
    chatHistoryList.push(cu.toDict());
    console.log(`ChatUnit (prompt 1): ${cu.toString()}`);

    let result = await comms.getChatCompletion(chatHistoryList);
    let rcu = result.ChatUnit;
    chatHistoryList.push(rcu.toDict());
    console.log(` - Input Tokens: ${result.input_tokens}`);
    console.log(` - Reasoning Tokens: ${result.reasoning_tokens}`);
    console.log(` - Reasoning Summary: ${result.reasoning_summary}`);
    console.log(` - ChatUnit: ${rcu.toString()}\n`);

    cu = new ChatUnit('Briefly explain why the number 3 is mathematically interesting');
    chatHistoryList.push(cu.toDict());
    console.log(`ChatUnit (prompt 2): ${cu.toString()}`);

    result = await comms.getChatCompletion(chatHistoryList);
    rcu = result.ChatUnit;
    chatHistoryList.push(rcu.toDict());
    console.log(` - Input Tokens: ${result.input_tokens}`);
    console.log(` - Reasoning Tokens: ${result.reasoning_tokens}`);
    console.log(` - Reasoning Summary: ${result.reasoning_summary}`);
    console.log(` - ChatUnit: ${rcu.toString()}\n`);
}

async function getEmbeddingListMain(comms: OpenRouterComms): Promise<void> {
    console.log('\n--- Testing getEmbeddingList ---');
    const currentName = comms.getModelName();
    comms.setModel('openai/text-embedding-3-small');

    const texts = ['Hello world', 'Machine learning is fascinating', 'Once upon a time there was'];
    console.log(`Fetching embeddings for: ${texts.join(' | ')}`);

    const embeddings = await comms.getEmbeddingList(texts);
    if (embeddings.length > 0) {
        console.log(`Successfully retrieved ${embeddings.length} embeddings.`);
        console.log(`Dimensions of first embedding: ${embeddings[0].length}`);
    } else {
        console.log('Failed to retrieve embeddings (returned empty list).');
    }

    comms.setModel(currentName);
}

async function getYamlMain(_comms: OpenRouterComms): Promise<void> {
    console.log('\n--- Testing ProjectConfig (Load YAML) ---');
    const config = new ProjectConfig('projects/test_project1');
    await config.load();

    console.log(`Project Dir:     ${config.getProjectDir()}`);
    console.log(`Project Name:    ${config.getProjectName()}`);
    console.log(`Model Name:      ${config.getModelName()}`);
    console.log(`Embedding Model: ${config.getEmbeddingModel()}`);
    console.log(`Logging:         ${config.isLogging()}`);
    console.log(`System Prompt:\n${config.getSystemPrompt()}`);
}

// ---------------------------------------------------------
// 4. Wire Up Buttons
// ---------------------------------------------------------
const testRegistry: Record<string, (comms: OpenRouterComms) => Promise<void>> = {
    loadYaml: getYamlMain,
    getModels: getModelsMain,
    getEmbeddingModels: getEmbeddingModelsListMain,
    rawCompletion: getRawCompletionMain,
    imagePrompt: imagePromptMain,
    imageChat: imageChatMain,
    getCompletion: getCompletionMain,
    simpleChat: getSimpleChatCompletionMain,
    chatCompletion: getChatCompletionMain,
    embeddingList: getEmbeddingListMain
};

function setRunningState(running: boolean, label?: string) {
    testButtons.forEach(btn => (btn.disabled = running));
    statusBadge.textContent = running ? `Running: ${label}` : 'Idle';
    statusBadge.className = `status ${running ? 'running' : 'idle'}`;
}

testButtons.forEach(btn => {
    btn.addEventListener('click', async () => {
        const testKey = btn.dataset.test;
        if (!testKey || !testRegistry[testKey]) return;

        setRunningState(true, btn.textContent || testKey);
        try {
            await testRegistry[testKey](commsInstance);
        } catch (err) {
            console.error(`Test "${testKey}" failed:`, err);
        } finally {
            setRunningState(false);
        }
    });
});

// localFs.listDir('.').then(res => console.log('CWD:', res.cwd, '\nFiles:', res.entries)).catch(console.error);