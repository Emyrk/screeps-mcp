import { ZodError } from 'zod';
export class ScreepsMcpError extends Error {
    code;
    retriable;
    constructor(code, message, retriable) {
        super(message);
        this.name = 'ScreepsMcpError';
        this.code = code;
        this.retriable = retriable;
    }
}
export function normalizeScreepsError(error) {
    if (error instanceof ScreepsMcpError) {
        return error;
    }
    if (error instanceof ZodError) {
        return new ScreepsMcpError('validation_error', error.issues[0]?.message ?? 'Validation failed.', false);
    }
    const message = error instanceof Error ? error.message : 'Unknown Screeps MCP error.';
    return classifyErrorMessage(message);
}
function classifyErrorMessage(message) {
    if (message.includes('Not Authorized')) {
        return new ScreepsMcpError('auth_error', 'Authentication with the Screeps server failed.', false);
    }
    if (isNetworkMessage(message)) {
        return new ScreepsMcpError('network_error', message, true);
    }
    return new ScreepsMcpError('api_error', message, false);
}
function isNetworkMessage(message) {
    return (message.includes('ECONNREFUSED') ||
        message.includes('ENOTFOUND') ||
        message.includes('ETIMEDOUT') ||
        message.includes('socket hang up'));
}
