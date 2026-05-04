import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { ScreepsClient } from '../screeps/client.js';
import { configSchema } from '../config/schema.js';
const TOKEN_URL = 'https://screeps.com/a/#!/account/auth-tokens';
export function buildProfile(token, shard) {
    return {
        host: 'screeps.com',
        secure: true,
        token,
        shardDefault: shard
    };
}
export function mergeIntoConfig(existing, name, profile) {
    if (existing === null) {
        return { defaultProfile: name, profiles: { [name]: profile } };
    }
    return {
        defaultProfile: existing.defaultProfile,
        profiles: { ...existing.profiles, [name]: profile }
    };
}
async function collectInputs(deps) {
    deps.log('Screeps MCP setup');
    deps.log('');
    deps.log(`Create a token at ${TOKEN_URL}`);
    deps.log('Grant full access for code / console / memory writes.');
    deps.log('');
    const token = (await deps.prompt('Paste your Screeps auth token: ')).trim();
    if (token === '') {
        deps.log('No token provided. Aborting.');
        return null;
    }
    const shard = (await deps.prompt('Default shard', { default: 'shard3' })).trim() || 'shard3';
    const profileName = (await deps.prompt('Profile name', { default: 'mmo' })).trim() || 'mmo';
    return { token, shard, profileName };
}
async function readExistingConfig(deps) {
    const raw = await deps.readFile(deps.configPath);
    if (raw === null)
        return null;
    const parsed = configSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
}
async function persistConfig(deps, merged) {
    await deps.mkdir(dirname(deps.configPath));
    await deps.writeFile(deps.configPath, `${JSON.stringify(merged, null, 2)}\n`);
}
export async function runInit(deps) {
    const inputs = await collectInputs(deps);
    if (inputs === null)
        return 1;
    const profile = buildProfile(inputs.token, inputs.shard);
    deps.log('');
    deps.log('Verifying token against screeps.com...');
    let username;
    try {
        const result = await deps.verifyToken(profile);
        username = result.username;
    }
    catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        deps.log(`Verification failed: ${message}`);
        return 2;
    }
    deps.log(`Authenticated as ${username}.`);
    const existing = await readExistingConfig(deps);
    const merged = mergeIntoConfig(existing, inputs.profileName, profile);
    await persistConfig(deps, merged);
    deps.log('');
    deps.log(`Wrote ${deps.configPath}`);
    deps.log('');
    deps.log('Next step: register the server with Claude Code:');
    deps.log('  claude mcp add screeps npx screeps-mcp');
    deps.log('Then restart Claude Code and ask: "who am I on Screeps?"');
    return 0;
}
async function readFileOrNull(path) {
    try {
        return await readFile(path, 'utf8');
    }
    catch (error) {
        if (isEnoent(error))
            return null;
        throw error;
    }
}
function isEnoent(error) {
    return typeof error === 'object' && error !== null && error.code === 'ENOENT';
}
export async function runInitCli() {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    const configPath = resolve(homedir(), '.screeps-mcp', 'config.json');
    try {
        return await runInit({
            prompt: async (question, options) => {
                const label = options?.default ? `${question} [${options.default}]: ` : question;
                return rl.question(label);
            },
            readFile: readFileOrNull,
            writeFile: (path, contents) => writeFile(path, contents, { mode: 0o600 }),
            mkdir: async (path) => {
                await mkdir(path, { recursive: true, mode: 0o700 });
            },
            verifyToken: async (profile) => {
                const client = new ScreepsClient('init', profile);
                const info = await client.whoAmI();
                return { username: info.username };
            },
            log: (message) => process.stdout.write(`${message}\n`),
            configPath
        });
    }
    finally {
        rl.close();
    }
}
