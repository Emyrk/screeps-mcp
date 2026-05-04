import { z } from 'zod';
const listProfilesOutputSchema = {
    defaultProfile: z.string(),
    profiles: z.array(z.object({
        name: z.string(),
        host: z.string(),
        secure: z.boolean(),
        port: z.number().nullable(),
        shardDefault: z.string().nullable()
    }))
};
const getActiveProfileOutputSchema = {
    defaultProfile: z.string(),
    profile: z.object({
        name: z.string(),
        host: z.string(),
        secure: z.boolean(),
        port: z.number().nullable(),
        shardDefault: z.string().nullable()
    })
};
export function registerProfileTools(server, dependencies) {
    server.registerTool('list_profiles', {
        description: "List configured Screeps profiles. For local setup context see the screeps skill's reference/api-game-globals.md.",
        inputSchema: {},
        outputSchema: listProfilesOutputSchema
    }, () => runListProfilesTool(dependencies));
    server.registerTool('get_active_profile', {
        description: "Return the default Screeps profile from config. For local setup context see the screeps skill's reference/api-game-globals.md.",
        inputSchema: {},
        outputSchema: getActiveProfileOutputSchema
    }, () => runGetActiveProfileTool(dependencies));
}
export function runListProfilesTool(dependencies) {
    const profiles = Object.entries(dependencies.config.profiles).map(([name, profile]) => ({
        name,
        host: profile.host,
        secure: profile.secure,
        port: profile.port ?? null,
        shardDefault: profile.shardDefault ?? null
    }));
    return createResponse({ defaultProfile: dependencies.config.defaultProfile, profiles }, `Loaded ${profiles.length} configured Screeps profiles.`);
}
export function runGetActiveProfileTool(dependencies) {
    const name = dependencies.config.defaultProfile;
    const profile = getProfile(dependencies, name);
    return createResponse({
        defaultProfile: name,
        profile: {
            name,
            host: profile.host,
            secure: profile.secure,
            port: profile.port ?? null,
            shardDefault: profile.shardDefault ?? null
        }
    }, `Loaded active Screeps profile ${name}.`);
}
function getProfile(dependencies, name) {
    const profile = dependencies.config.profiles[name];
    if (profile !== undefined) {
        return profile;
    }
    throw new Error(`Configured default profile "${name}" was not found.`);
}
function createResponse(structuredContent, text) {
    return {
        structuredContent,
        content: [{ type: 'text', text }]
    };
}
