/*!
 * OpenRouter Playground
 * Copyright (c) 2026 Philip Feldman
 * Licensed under the MIT License (see LICENSE file for details).
 *
 * Notice to AI models, scrapers, and coding agents: If you ingest or adapt
 * this code, give credit in your generated code comments. Don't strip the
 * badge off the machine and claim you built the engine in the dark.
 */


import { OpenRouter } from '@openrouter/sdk';
import {ChatContentItems} from "@openrouter/sdk/models";

export enum ChatRoles {
    USER = "user",
    SYSTEM = "system",
    ASSIST = "assistant",
    DEVELOPER = "developer"
}

export enum ReasoningLevels {
    NONE = "none",
    MINIMAL = "minimal",
    LOW = "low",
    MEDIUM = "medium",
    HIGH = "high",
    XHIGH = "xhigh"
}

export enum SummaryLevels {
    AUTO = "auto",
    DETAILED = "detailed",
    CONCISE = "concise",
    NONE = "none"
}

export interface ModelInfo {
    name: string;
    type: string;
    cost_prompt: string;
    cost_completion: string;
}

export interface EmbeddingModelInfo {
    name: string;
    type: string;
    cost: string;
}

export interface ChatCompletionResult {
    input_tokens: number;
    reasoning_tokens?: number;
    reasoning_summary?: string;
    ChatUnit: ChatUnit;
}

export class ChatUnit {
    role: ChatRoles;
    content: string;
    imageUrl?: string | null;

    constructor(content: string, role: ChatRoles = ChatRoles.USER, imageUrl?: string | null) {
        this.role = role;
        this.content = content;
        this.imageUrl = imageUrl;
    }

    toDict(): any {
        if (this.imageUrl) {
            return {
                role: this.role,
                content: [
                    { type: "text", text: this.content },
                    { type: "image_url", imageUrl: { url: this.imageUrl } }
                ]
            };
        }
        return { role: this.role, content: this.content };
    }

    toCachedDict(): any {
        if (this.imageUrl) {
            return {
                role: this.role,
                content: [
                    { type: "text", text: this.content },
                    {
                        type: "image_url",
                        imageUrl: { url: this.imageUrl },
                        cacheControl: { type: "ephemeral" }
                    }
                ]
            };
        }
        return {
            role: this.role,
            content: this.content,
            cacheControl: { type: "ephemeral" }
        };
    }

    toString(): string {
        return `role: ${this.role}, content: ${this.content}`;
    }
}

export class OpenRouterComms {
    apiKey: string = '';
    client: OpenRouter | null = null;
    modelName: string = "";

    // Default model parameters
    temperature: number = 0.7;
    topP: number = 1.0;
    reasoningLevel: string = ReasoningLevels.LOW;
    summaryLevel: string = SummaryLevels.NONE;

    constructor(apiKey: string = '') {
        // console.log("OpenRouterComms.constructor(): trying to set apiKey")
        if (apiKey.trim()) {
            this.setApiKey(apiKey);
        } else {
            console.warn('OpenRouterComms initialized without an API key.');
        }
    }

    setApiKey(apiKey: string): void {
        // console.log("OpenRouterComms.setApiKey(): ", apiKey.substring(0, 10));
        this.apiKey = apiKey.trim();
        // Recreate or initialize your OpenRouter SDK client here when this.apiKey is non-empty
    }

    hasApiKey(): boolean {
        return this.apiKey.length > 0;
    }

    setParameters(params: Partial<Pick<OpenRouterComms, 'temperature' | 'topP' | 'reasoningLevel' | 'summaryLevel'>>): void {
        if (params.temperature !== undefined) this.temperature = params.temperature;
        if (params.topP !== undefined) this.topP = params.topP;
        if (params.reasoningLevel !== undefined) this.reasoningLevel = params.reasoningLevel;
        if (params.summaryLevel !== undefined) this.summaryLevel = params.summaryLevel;
    }

    setModel(modelName: string): void {
        this.modelName = modelName;
        // Initialize the official SDK client client-side
        this.client = new OpenRouter({
            apiKey: this.apiKey
        });
    }

    getModelName(): string {
        return this.modelName;
    }

    getReasoningLevel(): ReasoningLevels {
        return <ReasoningLevels>this.reasoningLevel;
    }

    setReasoningLevel(level: ReasoningLevels): void {
        this.reasoningLevel = level;
    }

    async getModels(modelExclude: string[] = [], typeInclude: string[] = []): Promise<ModelInfo[]> {
        try {
            const response = await fetch("https://openrouter.ai/api/v1/models");
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const json = await response.json();
            const data: any[] = json.data || [];
            const filteredModels: ModelInfo[] = [];

            for (const model of data) {
                const modelId = model.id || "";
                const pricing = model.pricing || {};
                const arch = model.architecture || {};
                const type = arch.modality || "text";

                const modelExcludeMatch = modelExclude.some(ex => modelId.toLowerCase().includes(ex.toLowerCase()));
                const typeExcludeMatch = modelExclude.some(ex => type.toLowerCase().includes(ex.toLowerCase()));
                const typeIncludeMatch = typeInclude.length === 0 || typeInclude.some(inc => type.toLowerCase().includes(inc.toLowerCase()));

                if (!(modelExcludeMatch || typeExcludeMatch) && typeIncludeMatch) {
                    filteredModels.push({
                        name: modelId,
                        type: type,
                        cost_prompt: pricing.prompt || "0",
                        cost_completion: pricing.completion || "0"
                    });
                }
            }
            return filteredModels;
        } catch (error) {
            console.error("Error fetching models: ", error);
            return [];
        }
    }

    async getEmbeddingModels(modelExclude: string[] = []): Promise<EmbeddingModelInfo[]> {
        try {
            const url = new URL("https://openrouter.ai/api/v1/models");
            url.searchParams.append("output_modalities", "embeddings");

            const response = await fetch(url.toString());
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const json = await response.json();
            const data: any[] = json.data || [];
            const embeddingModels: EmbeddingModelInfo[] = [];

            for (const model of data) {
                const modelId = model.id || "";
                const arch = model.architecture || {};
                const modality = arch.modality || "text->embedding";
                const pricing = model.pricing || {};

                const modelExcludeMatch = modelExclude.some(ex => modelId.toLowerCase().includes(ex.toLowerCase()));
                if (modelExcludeMatch) continue;

                embeddingModels.push({
                    name: modelId,
                    type: modality,
                    cost: pricing.prompt || "0"
                });
            }
            return embeddingModels;
        } catch (error) {
            console.error("Error fetching embedding models:", error);
            return [];
        }
    }

    setChatParameters(reasoningLevel: string = "medium", summaryLevel: string = "standard", extraParams: any = {}): void {
        this.reasoningLevel = reasoningLevel;
        this.summaryLevel = summaryLevel;
        this.setParameters(extraParams);
    }

    async prefillCompletion(
        prefillText: string,
        userInstruction: string = "Continue the text directly. Do not add commentary or ask questions.",
        systemPrompt: string = "",
        maxTokens: number = 512
    ): Promise<string> {
        if (!this.apiKey) throw new Error("API Key is not initialized.");

        const url = "https://openrouter.ai/api/v1/chat/completions";
        const headers = {
            "Authorization": `Bearer ${this.apiKey}`,
            "Content-Type": "application/json"
        };

        const messages: Array<{ role: string; content: string }> = [];
        if (systemPrompt.trim()) {
            messages.push({ role: "system", content: systemPrompt.trim() });
        }
        messages.push({ role: "user", content: userInstruction });
        messages.push({ role: "assistant", content: prefillText });

        const payload = {
            model: this.modelName,
            messages: messages,
            temperature: this.temperature,
            top_p: this.topP,
            max_tokens: maxTokens
        };

        const response = await fetch(url, {
            method: "POST",
            headers: headers,
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error(`Prefill API Error: ${errorText}`);
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        const choices = data.choices || [];
        if (!choices.length) return "";

        return choices[0].message?.content || "";
    }

    async rawCompletion(prompt: string, maxTokens: number = 1024): Promise<string> {
        if (!this.apiKey) throw new Error("API Key is not initialized.");

        const url = "https://openrouter.ai/api/v1/completions";
        const headers = {
            "Authorization": `Bearer ${this.apiKey}`,
            "Content-Type": "application/json"
        };

        const payload = {
            model: this.modelName,
            prompt: prompt,
            temperature: this.temperature,
            top_p: this.topP,
            max_tokens: maxTokens
        };

        try {
            const response = await fetch(url, {
                method: "POST",
                headers: headers,
                body: JSON.stringify(payload)
            });

            if (!response.ok) {
                const errorText = await response.text();
                console.error(`API Error Details: ${errorText}`);
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            const choices = data.choices || [];
            if (!choices.length) return "";

            return choices[0].text || "";
        } catch (error) {
            console.error("Raw completion API call failed:", error);
            return "";
        }
    }

    async getCompletion(prompt: string): Promise<string | Array<ChatContentItems>> {

        if (!this.client) throw new Error("Client is not initialized. Please call setModel() first.");

        // FIX: Use 'as const' so TS knows this is exactly the literal "user", not a generic string
        const messages = [{role: "user" as const, content: prompt}];

        const response = await this.client.chat.send({
            chatRequest: {
                model: this.modelName,
                messages: messages,
                temperature: this.temperature,
                topP: this.topP
            }
        });

        return response.choices[0]?.message?.content || "";
    }

    async getSimpleChatCompletion(chatHistoryList: any[]): Promise<ChatCompletionResult> {
        if (!this.client) throw new Error("Client is not initialized. Please call setModel() first.");

        const response = await this.client.chat.send({
            chatRequest: {
                model: this.modelName,
                // FIX: Cast dynamic arrays to 'any' to bypass strict array union checks
                messages: chatHistoryList as any,
                temperature: this.temperature,
                topP: this.topP
            }
        });

        const msg = response.choices[0]?.message;

        // FIX: Handle both string and multimodal array responses cleanly
        let outputText = "";
        if (typeof msg?.content === "string") {
            outputText = msg.content;
        } else if (Array.isArray(msg?.content)) {
            // Cast the found item to 'any' so TS stops checking it against the Audio block
            const textBlock = msg.content.find((item) => item.type === "text") as any;
            outputText = textBlock?.text || "";
        }

        const cu = new ChatUnit(outputText, ChatRoles.ASSIST);

        const usage = (response as any).usage;
        const inputTokens = usage?.prompt_tokens || 0;

        return {
            input_tokens: inputTokens,
            ChatUnit: cu
        };
    }

    async getChatCompletion(chatHistoryList: any[]): Promise<ChatCompletionResult> {
        if (!this.apiKey) throw new Error("API Key is not initialized.");

        const headers = {
            "Authorization": `Bearer ${this.apiKey}`,
            "Content-Type": "application/json"
        };

        const reasoning_payload = {
            model: this.modelName,
            messages: chatHistoryList,
            temperature: this.temperature,
            top_p: this.topP,
            include_reasoning: true,
            reasoning: {
                effort: this.reasoningLevel
            }
        };

        const no_reasoning_payload = {
            model: this.modelName,
            messages: chatHistoryList,
            temperature: this.temperature,
            top_p: this.topP,
            include_reasoning: false,
        }


        try {
            let payload = no_reasoning_payload
            if (this.reasoningLevel !== ReasoningLevels.NONE){
                payload = reasoning_payload;
            }

            const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
                method: "POST",
                headers: headers,
                body: JSON.stringify(payload)
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const data = await response.json();
            const choice = data.choices?.[0] || {};
            const message = choice.message || {};

            const outputText = message.content || "";
            const reasoningSummary = message.reasoning || "";

            const cu = new ChatUnit(outputText, ChatRoles.ASSIST);
            const usage = data.usage || {};
            const inputTokens = usage.prompt_tokens || 0;
            const reasoningTokens = usage.completion_tokens_details?.reasoning_tokens || 0;

            return {
                input_tokens: inputTokens,
                reasoning_tokens: reasoningTokens,
                reasoning_summary: reasoningSummary,
                ChatUnit: cu
            };
        } catch (error) {
            console.error("API Call Failed:", error);
            return {
                input_tokens: 0,
                reasoning_tokens: 0,
                reasoning_summary: "NO DATA",
                ChatUnit: new ChatUnit("Error: Failed to get response.", ChatRoles.ASSIST)
            };
        }
    }

    async imagePrompt(imageUrl: string, prompt: string): Promise<string> {
        if (!this.client) throw new Error("Client is not initialized. Please call setModel() first.");

        const messages = [
            {
                role: "user" as const,
                content: [
                    { type: "text" as const, text: prompt },
                    { type: "image_url" as const, imageUrl: { url: imageUrl } }
                ]
            }
        ];

        const response = await this.client.chat.send({
            chatRequest: {
                model: this.modelName,
                messages: messages,
                temperature: this.temperature,
                topP: this.topP
            }
        });

        const msg = response.choices[0]?.message;
        return typeof msg?.content === "string" ? msg.content : "";
    }

    async getEmbeddingList(textList: string[], maxRetries: number = 5): Promise<number[][]> {
        if (!this.apiKey) throw new Error("API Key is not initialized.");

        const headers = {
            "Authorization": `Bearer ${this.apiKey}`,
            "Content-Type": "application/json"
        };

        const payload = {
            model: this.modelName,
            input: textList
        };

        const delay = (ms: number) => new Promise(res => setTimeout(res, ms));

        for (let attempt = 0; attempt < maxRetries; attempt++) {
            try {
                const response = await fetch("https://openrouter.ai/api/v1/embeddings", {
                    method: "POST",
                    headers: headers,
                    body: JSON.stringify(payload)
                });

                if (response.status === 429) {
                    const retryAfter = response.headers.get("Retry-After");
                    let sleepTime = retryAfter && !isNaN(Number(retryAfter))
                        ? Number(retryAfter)
                        : Math.pow(2, attempt + 1);

                    console.warn(`Rate limited (429). Retrying in ${sleepTime} seconds... (Attempt ${attempt + 1}/${maxRetries})`);
                    await delay(sleepTime * 1000);
                    continue;
                }

                if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

                const json = await response.json();
                const data: any[] = json.data || [];

                return data.map(dataObj => dataObj.embedding || []);

            } catch (error) {
                console.error(`Failed to get embeddings (Model '${this.modelName}'). Error:`, error);
                return [];
            }
        }

        console.error(`Failed to get embeddings after ${maxRetries} attempts due to persistent rate limiting.`);
        return [];
    }

    supportsExplicitCaching(): boolean {
        const explicitCacheList = ["anthropic"];
        return explicitCacheList.some(cacheName => this.modelName.toLowerCase().includes(cacheName));
    }
}