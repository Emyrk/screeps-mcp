# Patches applied to upstream `screeps-mcp@2026.4.91656`

This fork preserves the npm-published artifacts of `screeps-mcp` because the
original GitHub repository (`Khochawongwat/screeps-mcp`) is no longer
accessible (returns 404 as of 2026-05-04). TypeScript sources were never
published — modifications are applied directly to the compiled `dist/` JS.

## Fix 1: Null-safe console event handling (`dist/screeps/clientPool.js`)

**Symptom:** The MCP server process crashes with an uncaught
`TypeError: Cannot read properties of undefined (reading 'log')` after
running for some time, taking down all Screeps tooling. The Hermes / Claude
MCP client then enters a `ClosedResourceError` state until the agent
restarts.

**Stack trace:**
```
TypeError: Cannot read properties of undefined (reading 'log')
    at ScreepsClientPool.captureConsoleEvent (dist/screeps/clientPool.js:45)
    at Socket.consoleListener (dist/screeps/clientPool.js:40)
    at Socket.handleMessage (screeps-api/dist/ScreepsAPI.js:172)
```

**Root cause:** `captureConsoleEvent` assumes every websocket event from
the Screeps API has the shape `{ data: { messages: { log: [...], results:
[...] } } }`, but the API occasionally emits events without `messages`
populated (e.g. shard pings or non-console subscription frames the
listener still receives). Dereferencing `event.data.messages.log` on
those events throws synchronously and there is no surrounding handler.

**Fix:** Guard `event?.data?.messages` and `Array.isArray(lines)` before
iterating, wrap the handler body in try/catch so a single bad event can
no longer crash the process. The fix is purely additive — well-formed
events behave identically.

**Verification:** with the fix in place the MCP subprocess survives
malformed events and continues serving tool calls normally.
