import { z } from 'zod';
const executeConsoleInputSchema = {
    profile: z.string().min(1).optional().describe('Optional Screeps profile name.'),
    expression: z.string().min(1).describe('Console expression to execute.'),
    shard: z.string().min(1).optional().describe('Optional shard name.')
};
const executeConsoleOutputSchema = {
    profile: z.string(),
    shard: z.string().nullable(),
    expression: z.string(),
    queued: z.literal(true)
};
const getConsoleOutputInputSchema = {
    profile: z.string().min(1).optional().describe('Optional Screeps profile name.'),
    limit: z.number().int().positive().max(500).optional().describe('Maximum entries to return.'),
    since: z.number().int().nonnegative().optional().describe('Only return entries at or after this timestamp.')
};
const getConsoleOutputSchema = {
    profile: z.string(),
    droppedEntries: z.number(),
    entries: z.array(z.object({
        timestamp: z.number(),
        profile: z.string(),
        kind: z.enum(['log', 'result']),
        text: z.string()
    }))
};
const clearConsoleBufferInputSchema = {
    profile: z.string().min(1).optional().describe('Optional Screeps profile name.')
};
const clearConsoleBufferOutputSchema = {
    profile: z.string(),
    clearedCount: z.number()
};
export function registerConsoleTools(server, dependencies) {
    server.registerTool('execute_console', {
        description: "Queue a Screeps console expression and return immediately. For console semantics see the screeps skill's reference/api-game-globals.md.",
        inputSchema: executeConsoleInputSchema,
        outputSchema: executeConsoleOutputSchema
    }, (input) => runExecuteConsoleTool(dependencies, input));
    server.registerTool('get_console_output', {
        description: "Read buffered Screeps console output for a profile. For debugging workflows see the screeps skill's reference/architecture-patterns.md.",
        inputSchema: getConsoleOutputInputSchema,
        outputSchema: getConsoleOutputSchema
    }, (input) => runGetConsoleOutputTool(dependencies, input));
    server.registerTool('clear_console_buffer', {
        description: "Clear the buffered Screeps console output for a profile. For debugging workflows see the screeps skill's reference/architecture-patterns.md.",
        inputSchema: clearConsoleBufferInputSchema,
        outputSchema: clearConsoleBufferOutputSchema
    }, (input) => runClearConsoleBufferTool(dependencies, input));
}
export async function runExecuteConsoleTool(dependencies, input) {
    const profile = input.profile ?? dependencies.config.defaultProfile;
    const client = dependencies.clientPool.getClient(profile);
    await client.ensureConsoleSubscription();
    await client.executeConsole(input.expression, input.shard);
    return createResponse({ profile, shard: input.shard ?? null, expression: input.expression, queued: true }, `Queued console command for profile ${profile}.`);
}
export async function runGetConsoleOutputTool(dependencies, input) {
    const profile = input.profile ?? dependencies.config.defaultProfile;
    const client = dependencies.clientPool.getClient(profile);
    const buffer = dependencies.clientPool.getConsoleBuffer(profile);
    await client.ensureConsoleSubscription();
    const entries = buffer.listEntries(createListEntriesOptions(input));
    return createResponse({ profile, droppedEntries: buffer.droppedEntries, entries }, `Loaded ${entries.length} console entries for profile ${profile}.`);
}
export function runClearConsoleBufferTool(dependencies, input) {
    const profile = input.profile ?? dependencies.config.defaultProfile;
    const buffer = dependencies.clientPool.getConsoleBuffer(profile);
    const clearedCount = buffer.size;
    buffer.clear();
    return createResponse({ profile, clearedCount }, `Cleared console buffer for profile ${profile}.`);
}
function createResponse(structuredContent, text) {
    return {
        structuredContent,
        content: [{ type: 'text', text }]
    };
}
function createListEntriesOptions(input) {
    if (input.since === undefined) {
        return { limit: input.limit ?? 100 };
    }
    return { limit: input.limit ?? 100, since: input.since };
}
