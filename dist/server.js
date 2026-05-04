import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { ScreepsClientPool } from './screeps/clientPool.js';
import { registerTools } from './tools/register.js';
export function createMcpServer(config) {
    const server = new McpServer({
        name: 'screeps-mcp',
        version: '0.1.0'
    });
    const clientPool = new ScreepsClientPool(config);
    registerTools(server, { config, clientPool, server });
    return server;
}
