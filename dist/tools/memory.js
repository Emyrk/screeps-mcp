import { z } from 'zod';
import { confirmActiveBranchAction } from '../elicitation/confirmActiveBranchPush.js';
const getMemoryInputSchema = {
    profile: z.string().min(1).optional().describe('Optional Screeps profile name.'),
    path: z.string().optional().describe('Optional Memory path. Empty means full Memory.'),
    shard: z.string().min(1).optional().describe('Optional shard name.')
};
const getMemoryOutputSchema = {
    profile: z.string(),
    path: z.string(),
    shard: z.string().nullable(),
    memory: z.unknown()
};
const setMemoryInputSchema = {
    profile: z.string().min(1).optional().describe('Optional Screeps profile name.'),
    path: z.string().describe('Memory path to update.'),
    value: z.unknown().describe('Value to store at the memory path.'),
    shard: z.string().min(1).optional().describe('Optional shard name.')
};
const setMemoryOutputSchema = {
    profile: z.string(),
    path: z.string(),
    shard: z.string().nullable(),
    updated: z.literal(true)
};
export function registerMemoryTools(server, dependencies) {
    server.registerTool('get_memory', {
        description: "Read Screeps Memory or a Memory path. For persistence background see the screeps skill's reference/api-game-globals.md.",
        inputSchema: getMemoryInputSchema,
        outputSchema: getMemoryOutputSchema
    }, async (input) => runGetMemoryTool(dependencies, input));
    server.registerTool('set_memory', {
        description: "Write Screeps Memory after explicit confirmation. For persistence background see the screeps skill's reference/api-game-globals.md.",
        inputSchema: setMemoryInputSchema,
        outputSchema: setMemoryOutputSchema
    }, async (input) => runSetMemoryTool(dependencies, input));
}
export async function runGetMemoryTool(dependencies, input) {
    const profile = input.profile ?? dependencies.config.defaultProfile;
    const path = input.path ?? '';
    const client = dependencies.clientPool.getClient(profile);
    const memory = await client.getMemory(path, input.shard);
    return createResponse({ profile, path, shard: input.shard ?? null, memory }, `Loaded Memory for path "${path}" on profile ${profile}.`);
}
export async function runSetMemoryTool(dependencies, input) {
    const profile = input.profile ?? dependencies.config.defaultProfile;
    const client = dependencies.clientPool.getClient(profile);
    await confirmActiveBranchAction(dependencies.server, `You are about to update live Memory at path "${input.path}" on profile "${profile}". Continue?`);
    await client.setMemory(input.path, input.value, input.shard);
    return createResponse({ profile, path: input.path, shard: input.shard ?? null, updated: true }, `Updated Memory path "${input.path}" on profile ${profile}.`);
}
function createResponse(structuredContent, text) {
    return {
        structuredContent,
        content: [{ type: 'text', text }]
    };
}
