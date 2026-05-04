import { ScreepsClientPool } from '../screeps/clientPool.js';
import { registerCodeTools } from './code.js';
import { registerConsoleTools } from './console.js';
import { registerMapTools } from './map.js';
import { registerMemoryTools } from './memory.js';
import { registerProfileTools } from './profiles.js';
import { registerWorldTools } from './world.js';
export function registerTools(server, dependencies) {
    registerWorldTools(server, dependencies);
    registerCodeTools(server, dependencies);
    registerConsoleTools(server, dependencies);
    registerMapTools(server, dependencies);
    registerMemoryTools(server, dependencies);
    registerProfileTools(server, dependencies);
}
