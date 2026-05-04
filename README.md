# screeps-mcp (Emyrk fork)

Maintenance fork of [`screeps-mcp`](https://www.npmjs.com/package/screeps-mcp)
by Khochawongwat. Apache-2.0.

The upstream GitHub repository (`Khochawongwat/screeps-mcp`) is no longer
accessible (returns 404 as of 2026-05-04). This fork preserves the
npm-published `2026.4.91656` release and applies bug fixes on top.

See [`PATCHES.md`](./PATCHES.md) for the list of fixes applied vs. the
pristine npm tarball.

The original upstream README is preserved at
[`README.upstream.md`](./README.upstream.md).

## Install from this fork

```bash
npm install github:Emyrk/screeps-mcp
```

Or pin to a tag / commit:

```bash
npm install github:Emyrk/screeps-mcp#v2026.4.91656-fix.1
```

## Run

```bash
npx screeps-mcp
```

Configure via `.screeps-mcp.json` in CWD, or `SCREEPS_MCP_CONFIG=/path/to/config`.
See `README.upstream.md` for the full configuration reference.

## Why a fork?

- Upstream GitHub repo deleted/private — no way to file issues or PRs
- TypeScript sources were never published (only `dist/` JS shipped to npm)
- Patches applied here keep the published functionality working until
  upstream returns or a successor project emerges

If you are the original author and would like this fork removed or
re-merged upstream, please open an issue.
