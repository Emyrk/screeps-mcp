import { ScreepsMcpError } from '../screeps/errors.js';
export async function confirmActiveBranchAction(server, message) {
    const capabilities = server.server.getClientCapabilities();
    if (capabilities?.elicitation?.form === undefined) {
        throw new ScreepsMcpError('elicitation_required', 'This client does not support active-branch confirmation. Ask the user to push manually.', false);
    }
    const result = await server.server.elicitInput({
        mode: 'form',
        message,
        requestedSchema: {
            type: 'object',
            properties: {
                confirm: {
                    type: 'boolean',
                    title: 'Confirm active branch write',
                    description: 'Select true to continue writing to the active branch.'
                }
            },
            required: ['confirm']
        }
    });
    assertAccepted(result.content, result.action);
}
function assertAccepted(content, action) {
    if (action === 'accept' && content?.confirm === true) {
        return;
    }
    throw new ScreepsMcpError('api_error', 'User declined the active-branch operation.', false);
}
