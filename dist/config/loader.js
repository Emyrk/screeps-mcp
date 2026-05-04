import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { resolve } from 'node:path';
import { ZodError } from 'zod';
import { configSchema } from './schema.js';
const ENV_PATTERN = /\$\{([A-Z0-9_]+)\}/g;
export const DEFAULT_CONFIG_PATH = '~/.screeps-mcp/config.json';
export async function loadConfig(configPath) {
    const resolvedPath = resolveConfigPath(configPath);
    const fileContents = await readFile(resolvedPath, 'utf8');
    const rawConfig = JSON.parse(interpolateEnvironment(fileContents));
    return parseConfig(rawConfig);
}
function resolveConfigPath(configPath) {
    const envPath = process.env['SCREEPS_MCP_CONFIG'];
    const candidatePath = configPath ?? envPath ?? DEFAULT_CONFIG_PATH;
    return candidatePath.startsWith('~/')
        ? resolve(homedir(), candidatePath.slice(2))
        : resolve(candidatePath);
}
function interpolateEnvironment(input) {
    return input.replaceAll(ENV_PATTERN, (_match, variableName) => {
        const value = process.env[variableName];
        if (value === undefined) {
            throw new Error(`Missing environment variable "${variableName}" while loading Screeps MCP config.`);
        }
        return value;
    });
}
function parseConfig(rawConfig) {
    try {
        return configSchema.parse(rawConfig);
    }
    catch (error) {
        if (error instanceof ZodError) {
            throw new Error(`Config validation failed: ${error.issues[0]?.message ?? 'unknown error'}`);
        }
        throw error;
    }
}
