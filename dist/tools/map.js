import { z } from 'zod';
const getMapStatsInputSchema = {
    profile: z.string().min(1).optional().describe('Optional Screeps profile name.'),
    rooms: z.array(z.string().min(1)).min(1).describe('Room names to inspect.'),
    statName: z.string().min(1).describe('Map stat name, for example owner0 or energyHarvested.'),
    shard: z.string().min(1).optional().describe('Optional shard name.')
};
const getMapStatsOutputSchema = {
    profile: z.string(),
    rooms: z.array(z.string()),
    statName: z.string(),
    shard: z.string().nullable(),
    stats: z.unknown()
};
const getRoomOverviewInputSchema = {
    profile: z.string().min(1).optional().describe('Optional Screeps profile name.'),
    room: z.string().min(1).describe('Room name to inspect.'),
    interval: z.number().int().positive().optional().describe('Overview interval.'),
    shard: z.string().min(1).optional().describe('Optional shard name.')
};
const getRoomOverviewOutputSchema = {
    profile: z.string(),
    room: z.string(),
    interval: z.number(),
    shard: z.string().nullable(),
    overview: z.unknown()
};
const getEncodedRoomImageInputSchema = {
    profile: z.string().min(1).optional().describe('Optional Screeps profile name.'),
    room: z.string().min(1).describe('Room name to encode.'),
    interval: z.number().int().positive().optional().describe('Overview interval.'),
    shard: z.string().min(1).optional().describe('Optional shard name.')
};
const getEncodedRoomImageOutputSchema = {
    profile: z.string(),
    room: z.string(),
    interval: z.number(),
    shard: z.string().nullable(),
    encodedImage: z.string()
};
export function registerMapTools(server, dependencies) {
    server.registerTool('get_map_stats', {
        description: "Return Screeps map stats for one or more rooms. For world-map context see the screeps skill's reference/api-game-globals.md.",
        inputSchema: getMapStatsInputSchema,
        outputSchema: getMapStatsOutputSchema
    }, async (input) => runGetMapStatsTool(dependencies, input));
    server.registerTool('get_room_overview', {
        description: "Return Screeps room overview data. For room interpretation see the screeps skill's reference/api-prototypes.md.",
        inputSchema: getRoomOverviewInputSchema,
        outputSchema: getRoomOverviewOutputSchema
    }, async (input) => runGetRoomOverviewTool(dependencies, input));
    server.registerTool('get_encoded_room_image', {
        description: "Return a base64-encoded room overview snapshot. For visuals context see the screeps skill's reference/api-game-globals.md.",
        inputSchema: getEncodedRoomImageInputSchema,
        outputSchema: getEncodedRoomImageOutputSchema
    }, async (input) => runGetEncodedRoomImageTool(dependencies, input));
}
export async function runGetMapStatsTool(dependencies, input) {
    const profile = input.profile ?? dependencies.config.defaultProfile;
    const client = dependencies.clientPool.getClient(profile);
    const stats = await client.getMapStats(input.rooms, input.statName, input.shard);
    return createResponse({ profile, rooms: input.rooms, statName: input.statName, shard: input.shard ?? null, stats }, `Loaded map stats for ${input.rooms.length} rooms on profile ${profile}.`);
}
export async function runGetRoomOverviewTool(dependencies, input) {
    const profile = input.profile ?? dependencies.config.defaultProfile;
    const interval = input.interval ?? 8;
    const client = dependencies.clientPool.getClient(profile);
    const overview = await client.getRoomOverview(input.room, interval, input.shard);
    return createResponse({ profile, room: input.room, interval, shard: input.shard ?? null, overview }, `Loaded room overview for ${input.room} on profile ${profile}.`);
}
export async function runGetEncodedRoomImageTool(dependencies, input) {
    const profile = input.profile ?? dependencies.config.defaultProfile;
    const interval = input.interval ?? 8;
    const client = dependencies.clientPool.getClient(profile);
    const overview = await client.getRoomOverview(input.room, interval, input.shard);
    const encodedImage = Buffer.from(JSON.stringify(overview), 'utf8').toString('base64');
    return createResponse({ profile, room: input.room, interval, shard: input.shard ?? null, encodedImage }, `Encoded room overview snapshot for ${input.room} on profile ${profile}.`);
}
function createResponse(structuredContent, text) {
    return {
        structuredContent,
        content: [{ type: 'text', text }]
    };
}
