#!/usr/bin/env node
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { runInitCli } from './cli/init.js';
import { loadConfig } from './config/loader.js';
import { createMcpServer } from './server.js';
export async function main() {
    const config = await loadConfig();
    const server = createMcpServer(config);
    const transport = new StdioServerTransport();
    await server.connect(transport);
}
function isEntryPoint() {
    // When run via npx on Windows, argv[1] points to a .bin shim rather than
    // the actual .js file, so a direct path comparison fails. Fall back to
    // checking that no --test or vitest runner is active (i.e. we're not being
    // imported from a test harness).
    const entry = process.argv[1];
    if (entry === undefined)
        return false;
    const normalised = entry.replaceAll('\\', '/');
    if (import.meta.url === `file:///${normalised}` || import.meta.url.endsWith(normalised)) {
        return true;
    }
    // npx/.bin shim: argv[1] ends with the package bin name, not the .js file
    if (normalised.endsWith('/screeps-mcp') || normalised.endsWith('/screeps-mcp.cmd') || normalised.endsWith('/screeps-mcp.ps1')) {
        return true;
    }
    return false;
}
if (isEntryPoint()) {
    const subcommand = process.argv[2];
    if (subcommand === 'init') {
        runInitCli()
            .then((code) => process.exit(code))
            .catch((error) => {
            const message = error instanceof Error ? error.message : 'Unknown init error.';
            process.stderr.write(`${message}\n`);
            process.exit(1);
        });
    }
    else {
        main().catch((error) => {
            const message = error instanceof Error ? error.message : 'Unknown server error.';
            process.stderr.write(`${message}\n`);
            process.exit(1);
        });
    }
}
