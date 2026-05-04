import { ConsoleBuffer } from './consoleBuffer.js';
import { ScreepsMcpError } from './errors.js';
import { ScreepsClient } from './client.js';
export class ScreepsClientPool {
    config;
    dependencies;
    clients = new Map();
    consoleBuffers = new Map();
    constructor(config, dependencies = {}) {
        this.config = config;
        this.dependencies = dependencies;
    }
    getClient(profileName) {
        const resolvedName = profileName ?? this.config.defaultProfile;
        const existingClient = this.clients.get(resolvedName);
        if (existingClient !== undefined) {
            return existingClient;
        }
        const profile = this.config.profiles[resolvedName];
        if (profile === undefined) {
            throw new ScreepsMcpError('config_error', `Unknown Screeps profile "${resolvedName}".`, false);
        }
        const client = this.createClient(resolvedName, profile);
        this.clients.set(resolvedName, client);
        return client;
    }
    getConsoleBuffer(profileName) {
        const resolvedName = profileName ?? this.config.defaultProfile;
        const existingBuffer = this.consoleBuffers.get(resolvedName);
        if (existingBuffer !== undefined) {
            return existingBuffer;
        }
        const buffer = new ConsoleBuffer(this.dependencies.consoleCapacity ?? 500);
        this.consoleBuffers.set(resolvedName, buffer);
        return buffer;
    }
    createClient(profileName, profile) {
        return (this.dependencies.clientFactory?.(profileName, profile) ??
            new ScreepsClient(profileName, profile, {
                consoleListener: (event) => this.captureConsoleEvent(profileName, event)
            }));
    }
    captureConsoleEvent(profileName, event) {
        try {
            const timestamp = this.dependencies.now?.() ?? Date.now();
            const messages = event?.data?.messages;
            if (!messages) return;
            appendConsoleLines(this.getConsoleBuffer(profileName), profileName, 'log', messages.log, timestamp);
            appendConsoleLines(this.getConsoleBuffer(profileName), profileName, 'result', messages.results, timestamp);
        } catch (err) {
            console.error('[screeps-mcp] captureConsoleEvent error:', err?.message ?? err);
        }
    }
}
function appendConsoleLines(buffer, profileName, kind, lines, timestamp) {
    if (!Array.isArray(lines)) return;
    for (const line of lines) {
        buffer.append({ timestamp, profile: profileName, kind, text: line });
    }
}
