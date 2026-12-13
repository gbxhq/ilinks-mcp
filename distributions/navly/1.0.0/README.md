# Navly MCP 1.0.0

This is a byte-for-byte snapshot of the [public Navly installation package](https://navly.me/agent/navly-mcp.tgz) retrieved on 2026-12-13. Catalog entries can use a commit-pinned URL so a later update to the website cannot silently replace this archive. Keep the package and its metadata intact. The upstream package is marked private for npm and is distributed directly.

## Inspect before running

Download this directory and run the following commands in it. They inspect the archive without installing or executing its contents.

```sh
shasum -a 256 -c SHA256SUMS
tar -tzf navly-mcp-1.0.0.tgz
tar -xOf navly-mcp-1.0.0.tgz package/package.json
tar -xOf navly-mcp-1.0.0.tgz package/bin/navly-mcp.js
tar -xOf navly-mcp-1.0.0.tgz package/tools.json
tar -xOf navly-mcp-1.0.0.tgz package/SKILL.md
```

The direct dependencies are MCP SDK 1.32.1, Zod 3.25.76 and the [shared HTTP client and Vibe publisher](https://github.com/gbxhq/ilinks-mcp/tree/a5db04a9ef3c0b3fd94b8f154b31475940208c4c). The checksum covers the archive only. npm resolves transitive dependencies when installing the package.

## Permissions

The server uses local stdio and connects to the API at https://navly.me. Each person supplies a private `NAVLY_TOKEN` from [AI Connect](https://navly.me/Me?tab=aiConnect). An account token permits reading, changing and deleting that user's content. It can also publish local files and screenshots to a public site. The server requires a screenshot path for publication. It relies on the client for human confirmation of writes, deletions and publishing. Leave approvals enabled, inspect the selected files before publishing, and never put credentials in chat or in a repository.

[Navly setup and examples](../../../NAVLY.md) · [Privacy](https://navly.me/privacy) · [Support](mailto:support@navly.me)
