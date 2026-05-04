import { z } from 'zod';
import { confirmActiveBranchAction } from '../elicitation/confirmActiveBranchPush.js';
const profileSchema = z.string().min(1).optional().describe('Optional Screeps profile name.');
const branchSchema = z.string().min(1).describe('Screeps branch name.');
const listBranchesInputSchema = { profile: profileSchema };
const listBranchesOutputSchema = {
    profile: z.string(),
    branches: z.array(z.object({
        branch: z.string(),
        activeWorld: z.boolean().optional(),
        activeSim: z.boolean().optional()
    }))
};
const getCodeInputSchema = { profile: profileSchema, branch: branchSchema };
const getCodeOutputSchema = {
    profile: z.string(),
    branch: z.string(),
    modules: z.record(z.string(), z.string().nullable())
};
const pushCodeInputSchema = {
    profile: profileSchema,
    branch: branchSchema,
    modules: z.record(z.string(), z.string())
};
const pushCodeOutputSchema = {
    profile: z.string(),
    branch: z.string(),
    moduleCount: z.number(),
    pushed: z.literal(true)
};
const setActiveBranchInputSchema = {
    profile: profileSchema,
    branch: branchSchema,
    activeName: z.enum(['activeWorld', 'activeSim']).optional().describe('Active branch slot to update.')
};
const setActiveBranchOutputSchema = {
    profile: z.string(),
    branch: z.string(),
    activeName: z.enum(['activeWorld', 'activeSim']),
    changed: z.literal(true)
};
const cloneBranchInputSchema = {
    profile: profileSchema,
    branch: branchSchema,
    newName: z.string().min(1).describe('Name of the new branch.'),
    defaultModules: z.unknown().optional().describe('Optional default modules payload.')
};
const cloneBranchOutputSchema = {
    profile: z.string(),
    branch: z.string(),
    newName: z.string(),
    cloned: z.literal(true)
};
export function registerCodeTools(server, dependencies) {
    registerReadTools(server, dependencies);
    registerWriteTools(server, dependencies);
}
function registerReadTools(server, dependencies) {
    server.registerTool('list_branches', {
        description: "List available Screeps code branches for a profile. For architecture background see the screeps skill's reference/architecture-patterns.md.",
        inputSchema: listBranchesInputSchema,
        outputSchema: listBranchesOutputSchema
    }, async (input) => runListBranchesTool(dependencies, input));
    server.registerTool('get_code', {
        description: "Read modules from a Screeps code branch. For API background see the screeps skill's reference/api-game-globals.md.",
        inputSchema: getCodeInputSchema,
        outputSchema: getCodeOutputSchema
    }, async (input) => runGetCodeTool(dependencies, input));
}
function registerWriteTools(server, dependencies) {
    server.registerTool('push_code', {
        description: "Push modules to a Screeps branch, prompting before active-branch writes. For workflow guidance see the screeps skill's reference/architecture-patterns.md.",
        inputSchema: pushCodeInputSchema,
        outputSchema: pushCodeOutputSchema
    }, async (input) => runPushCodeTool(dependencies, input));
    server.registerTool('set_active_branch', {
        description: "Set the active Screeps branch, prompting before re-targeting the current active branch. For workflow guidance see the screeps skill's reference/architecture-patterns.md.",
        inputSchema: setActiveBranchInputSchema,
        outputSchema: setActiveBranchOutputSchema
    }, async (input) => runSetActiveBranchTool(dependencies, input));
    server.registerTool('clone_branch', {
        description: "Clone a Screeps branch, prompting before cloning into the active branch name. For workflow guidance see the screeps skill's reference/architecture-patterns.md.",
        inputSchema: cloneBranchInputSchema,
        outputSchema: cloneBranchOutputSchema
    }, async (input) => runCloneBranchTool(dependencies, input));
}
export async function runListBranchesTool(dependencies, input) {
    const profile = input.profile ?? dependencies.config.defaultProfile;
    const client = dependencies.clientPool.getClient(profile);
    const branches = await client.listBranches();
    return createResponse({ profile, branches }, `Loaded ${branches.length} branches for profile ${profile}.`);
}
export async function runGetCodeTool(dependencies, input) {
    const profile = input.profile ?? dependencies.config.defaultProfile;
    const client = dependencies.clientPool.getClient(profile);
    const code = await client.getCode(input.branch);
    return createResponse({ profile, branch: code.branch, modules: code.modules }, `Loaded code for branch ${code.branch} on profile ${profile}.`);
}
export async function runPushCodeTool(dependencies, input) {
    const profile = input.profile ?? dependencies.config.defaultProfile;
    const client = dependencies.clientPool.getClient(profile);
    const activeBranch = await client.getActiveBranch('activeWorld');
    if (activeBranch === input.branch) {
        await confirmActiveBranchAction(dependencies.server, createPushMessage(profile, input.branch));
    }
    await client.pushCode(input.branch, input.modules);
    return createResponse({ profile, branch: input.branch, moduleCount: Object.keys(input.modules).length, pushed: true }, `Pushed code to branch ${input.branch} on profile ${profile}.`);
}
export async function runSetActiveBranchTool(dependencies, input) {
    const profile = input.profile ?? dependencies.config.defaultProfile;
    const activeName = input.activeName ?? 'activeWorld';
    const client = dependencies.clientPool.getClient(profile);
    const activeBranch = await client.getActiveBranch(activeName);
    if (activeBranch === input.branch) {
        await confirmActiveBranchAction(dependencies.server, createSetActiveMessage(profile, input.branch, activeName));
    }
    await client.setActiveBranch(input.branch, activeName);
    return createResponse({ profile, branch: input.branch, activeName, changed: true }, `Set ${activeName} to branch ${input.branch} on profile ${profile}.`);
}
export async function runCloneBranchTool(dependencies, input) {
    const profile = input.profile ?? dependencies.config.defaultProfile;
    const client = dependencies.clientPool.getClient(profile);
    const activeBranch = await client.getActiveBranch('activeWorld');
    if (activeBranch === input.newName) {
        await confirmActiveBranchAction(dependencies.server, createCloneMessage(profile, input.newName));
    }
    await client.cloneBranch(input.branch, input.newName, input.defaultModules);
    return createResponse({ profile, branch: input.branch, newName: input.newName, cloned: true }, `Cloned branch ${input.branch} to ${input.newName} on profile ${profile}.`);
}
function createPushMessage(profile, branch) {
    return `You are about to push code to the active branch "${branch}" on profile "${profile}". Continue?`;
}
function createSetActiveMessage(profile, branch, activeName) {
    return `You are about to write the current ${activeName} branch "${branch}" on profile "${profile}". Continue?`;
}
function createCloneMessage(profile, branch) {
    return `You are about to clone into the active branch name "${branch}" on profile "${profile}". Continue?`;
}
function createResponse(structuredContent, text) {
    return {
        structuredContent,
        content: [{ type: 'text', text }]
    };
}
