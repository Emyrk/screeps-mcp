import { z } from 'zod';
const profileInputSchema = {
    profile: z.string().min(1).optional().describe('Optional Screeps profile name.')
};
const roomInputSchema = {
    profile: z.string().min(1).optional().describe('Optional Screeps profile name.'),
    room: z.string().min(1).describe('Screeps room name, for example W8N3.'),
    shard: z.string().min(1).optional().describe('Optional shard name.')
};
const terrainInputSchema = {
    ...roomInputSchema,
    encoded: z.boolean().optional().describe('Return encoded terrain when true.')
};
export function registerWorldTools(server, dependencies) {
    registerWhoAmI(server, dependencies);
    registerGetRoomObjects(server, dependencies);
    registerGetRoomTerrain(server, dependencies);
    registerGetRoomStatus(server, dependencies);
    registerGetShardInfo(server, dependencies);
    registerGetGclGpl(server, dependencies);
    registerGetCpu(server, dependencies);
}
export async function runWhoAmITool(dependencies, input) {
    const profile = resolveProfile(dependencies, input.profile);
    const client = dependencies.clientPool.getClient(profile);
    const user = await client.whoAmI();
    return {
        structuredContent: { profile, userId: user.userId, username: user.username, gcl: user.gcl },
        content: [{ type: 'text', text: `Connected as ${user.username} on profile ${profile}.` }]
    };
}
export async function runGetRoomObjectsTool(dependencies, input) {
    return runRoomTool(dependencies, input, (client) => client.getRoomObjects(input.room, input.shard));
}
export async function runGetRoomTerrainTool(dependencies, input) {
    return runRoomTool(dependencies, input, (client) => client.getRoomTerrain(input.room, input.encoded, input.shard));
}
export async function runGetRoomStatusTool(dependencies, input) {
    return runRoomTool(dependencies, input, (client) => client.getRoomStatus(input.room, input.shard));
}
export async function runGetShardInfoTool(dependencies, input) {
    const profile = resolveProfile(dependencies, input.profile);
    const client = dependencies.clientPool.getClient(profile);
    const shards = await client.getShardInfo();
    return {
        structuredContent: { profile, shards },
        content: [{ type: 'text', text: `Found ${shards.length} shards on profile ${profile}.` }]
    };
}
export async function runGetGclGplTool(dependencies, input) {
    const profile = resolveProfile(dependencies, input.profile);
    const client = dependencies.clientPool.getClient(profile);
    const account = await client.getAccountInfo();
    return {
        structuredContent: {
            profile,
            username: account.username,
            gcl: account.gcl,
            gpl: account.gpl,
            inferred: account.gpl === null
        },
        content: [
            {
                type: 'text',
                text: `Profile ${profile} is at GCL ${account.gcl} with GPL ${account.gpl ?? 'unavailable'}.`
            }
        ]
    };
}
export async function runGetCpuTool(dependencies, input) {
    const profile = resolveProfile(dependencies, input.profile);
    const client = dependencies.clientPool.getClient(profile);
    const account = await client.getAccountInfo();
    return {
        structuredContent: { profile, username: account.username, cpu: account.cpu },
        content: [{ type: 'text', text: `Profile ${profile} has CPU limit ${account.cpu}.` }]
    };
}
function registerWhoAmI(server, dependencies) {
    server.registerTool('whoami', {
        description: "Return the authenticated Screeps user for a profile. For colony background see the screeps skill's reference/api-game-globals.md.",
        inputSchema: profileInputSchema,
        outputSchema: {
            profile: z.string(),
            userId: z.string(),
            username: z.string(),
            gcl: z.number()
        }
    }, async (input) => runWhoAmITool(dependencies, input));
}
function registerGetRoomObjects(server, dependencies) {
    server.registerTool('get_room_objects', {
        description: "Return raw room objects for a room. For object semantics see the screeps skill's reference/api-prototypes.md.",
        inputSchema: roomInputSchema,
        outputSchema: { profile: z.string(), room: z.string(), shard: z.string().nullable(), raw: z.unknown() }
    }, async (input) => runGetRoomObjectsTool(dependencies, input));
}
function registerGetRoomTerrain(server, dependencies) {
    server.registerTool('get_room_terrain', {
        description: "Return room terrain data. For terrain and pathing context see the screeps skill's reference/api-game-globals.md.",
        inputSchema: terrainInputSchema,
        outputSchema: { profile: z.string(), room: z.string(), shard: z.string().nullable(), raw: z.unknown() }
    }, async (input) => runGetRoomTerrainTool(dependencies, input));
}
function registerGetRoomStatus(server, dependencies) {
    server.registerTool('get_room_status', {
        description: "Return Screeps room status for a room. For world context see the screeps skill's reference/api-game-globals.md.",
        inputSchema: roomInputSchema,
        outputSchema: { profile: z.string(), room: z.string(), shard: z.string().nullable(), raw: z.unknown() }
    }, async (input) => runGetRoomStatusTool(dependencies, input));
}
function registerGetShardInfo(server, dependencies) {
    server.registerTool('get_shard_info', {
        description: "Return shard status information. For shard concepts see the screeps skill's reference/api-game-globals.md.",
        inputSchema: profileInputSchema,
        outputSchema: {
            profile: z.string(),
            shards: z.array(z.object({
                name: z.string(),
                lastTicks: z.array(z.number()),
                cpuLimit: z.number(),
                rooms: z.number(),
                users: z.number(),
                tick: z.number()
            }))
        }
    }, async (input) => runGetShardInfoTool(dependencies, input));
}
function registerGetGclGpl(server, dependencies) {
    server.registerTool('get_gcl_gpl', {
        description: "Return the account GCL and GPL values when available. For progression context see the screeps skill's reference/rcl-progression.md.",
        inputSchema: profileInputSchema,
        outputSchema: {
            profile: z.string(),
            username: z.string(),
            gcl: z.number(),
            gpl: z.number().nullable(),
            inferred: z.boolean()
        }
    }, async (input) => runGetGclGplTool(dependencies, input));
}
function registerGetCpu(server, dependencies) {
    server.registerTool('get_cpu', {
        description: "Return the account CPU limit from the authenticated user record. For CPU context see the screeps skill's reference/cpu-performance.md.",
        inputSchema: profileInputSchema,
        outputSchema: { profile: z.string(), username: z.string(), cpu: z.number() }
    }, async (input) => runGetCpuTool(dependencies, input));
}
function resolveProfile(dependencies, profile) {
    return profile ?? dependencies.config.defaultProfile;
}
async function runRoomTool(dependencies, input, loader) {
    const profile = resolveProfile(dependencies, input.profile);
    const client = dependencies.clientPool.getClient(profile);
    const raw = await loader(client);
    return {
        structuredContent: { profile, room: input.room, shard: input.shard ?? null, raw },
        content: [{ type: 'text', text: `Loaded ${input.room} data from profile ${profile}.` }]
    };
}
