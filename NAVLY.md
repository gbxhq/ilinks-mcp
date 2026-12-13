# Navly MCP for bookmarks, notes and Vibe sites

[Navly](https://navly.me/) is a personal startpage for saving links and Markdown notes. Its [MCP server](https://navly.me/agent/navly-mcp.tgz) connects local AI assistants to your Navly account. The server runs over standard input and output (stdio) and uses the HTTPS API at `https://navly.me`. This repository contains the shared client library and the Gemini CLI extension manifest. Navly distributes its own package and [agent instructions](https://navly.me/agent/SKILL.md).

## What you can do

| Task | Example request |
| --- | --- |
| Find bookmarks | Find links in my Navly account about accessible color palettes. Show their titles and URLs. |
| Organize bookmarks | List my folders and suggest a destination for this link. Wait for my choice before saving it. |
| Search notes | Find notes about my launch checklist and open the most recent one. |
| Write notes | Save the approved text as a short Markdown note in my project folder. |
| Check limits | How much space do I have left for bookmarks, notes and folders? |
| Publish a Vibe site | Preview the static project locally, capture a screenshot and ask for my approval to publish. |

Navly MCP 1.0.0 exposes 21 tools with the `navly_` prefix. It can create, edit and delete data, move bookmarks to the temporary inbox, and publish or unpublish sites. Each batch accepts up to 10 bookmarks. Each note holds up to 1,000 characters. A connection has the permissions of its account token. Keep tool confirmations on. A folder password protects visitors' access and does not limit the owner's authenticated tools.

## Connect a local MCP client

1. Install a supported Node.js LTS release with npm and npx. Sign in to [Navly AI Connect](https://navly.me/Me?tab=aiConnect) and get a token for your own Navly account.
2. Create a connection named `navly-bookmarks`. Choose a local command or stdio transport. Use the fields below in the client's private settings. Clients that use a top-level `servers` object, such as VS Code, need the inner entry under that key.
3. Use a secret input or the client's private environment to provide `NAVLY_TOKEN`. Keep the API base at `https://navly.me`. Never use a token from another product. Never share a token in chat or commit it to a repository.
4. Restart the connection. Check the server's tool list and call `navly_get_quota` for a read-only account check before making any changes.

These settings pin the Navly 1.0.0 archive to a specific Git commit. The [archive and inspection instructions](https://github.com/gbxhq/ilinks-mcp/tree/51b815ac3af67d0c0ce65e3072735093f74decef/distributions/navly/1.0.0) include the SHA-256 checksum `afb4b28bce20243644eac3d6a74a7f58fa273775a8c031a190a4e5f890110959`. This covers the original archive. npm resolves transitive dependencies at install time.

Set the token in the client's secret store, or replace the marker only in private settings. Do not put the token in a shared project file.

```json
{
  "mcpServers": {
    "navly-bookmarks": {
      "command": "npx",
      "args": [
        "-y",
        "--ignore-scripts",
        "https://raw.githubusercontent.com/gbxhq/ilinks-mcp/51b815ac3af67d0c0ce65e3072735093f74decef/distributions/navly/1.0.0/navly-mcp-1.0.0.tgz"
      ],
      "env": {
        "NAVLY_API_BASE": "https://navly.me",
        "NAVLY_TOKEN": "<your private Navly token>"
      }
    }
  }
}
```

### Antigravity

Use the [Antigravity plugin](https://github.com/gbxhq/ilinks-mcp/tree/main/plugins/navly-antigravity) with a local Node.js installation. The plugin prompts for the token when you enable it and disables the session-switching tool. For an initial check, ask how much storage is available.

### Cursor and Grok Build

The [plugin folder](https://github.com/gbxhq/ilinks-mcp/tree/main/plugins/navly-cursor) contains configuration for the local server. Use a private plugin credential. If you have access only to a shared credential setting, configure the server in a personal MCP client instead.

### Gemini CLI

For versions with extension support, run `gemini extensions install https://github.com/gbxhq/ilinks-mcp`. Review the [manifest](./gemini-extension.json) and enter the Navly token only in the secure extension setting. The extension excludes the session-switching tool and leaves tool approvals enabled. Run `gemini mcp list` to inspect the connection.

The first connection downloads the server and dependencies from GitHub and the npm registry. Allow up to two minutes. If you see a network timeout, check access to these hosts and run `gemini mcp list` again. A connected server still needs a valid token for account operations.

### Kiro

Supply `NAVLY_TOKEN` to Kiro in a private environment, then use [Add Navly to Kiro](./README.md) at the top of the README. The link carries an environment variable reference and keeps automatic approvals off. Check the command before confirming. Run `navly_get_quota` to verify the account.

### Other local clients

In Claude Desktop or Cursor, use the stdio settings above in your personal MCP configuration. In VS Code, use an `inputs` entry with `"type": "promptString"` and `"password": true` for the token. In Codex, use the following user configuration with `NAVLY_TOKEN` supplied by your private environment.

```toml
[mcp_servers.navly-bookmarks]
command = "npx"
args = ["-y", "--ignore-scripts", "https://raw.githubusercontent.com/gbxhq/ilinks-mcp/51b815ac3af67d0c0ce65e3072735093f74decef/distributions/navly/1.0.0/navly-mcp-1.0.0.tgz"]
env_vars = ["NAVLY_TOKEN"]
disabled_tools = ["navly_configure_auth"]
startup_timeout_sec = 90

[mcp_servers.navly-bookmarks.env]
NAVLY_API_BASE = "https://navly.me"
```

### Clients that require a remote endpoint

The package uses stdio. The Navly homepage, the API base and the download URL are not MCP endpoints. Do not paste them into a remote server field or put tokens in a URL.

### Existing shared-server connections

Some directories describe the earlier `ilinks-mcp` adapter. That adapter uses `ILINKS_API_BASE=https://navly.me` and a Navly token in `ILINKS_TOKEN` for a Navly connection. It exposes `ilinks_*` tools. For a new connection, use the dedicated Navly package above. Keep each product's credentials in separate client entries.

## Publishing and privacy

For Vibe publishing, select a standalone HTML file or a static build directory with a root `index.html`. Provide a real screenshot of the current build for every publication, including updates. Inspect files for private data before uploading. Updating an existing slug replaces the published version. Share the returned project URL. [Explore Vibe Plaza](https://navly.me/vibe).

Revoke or rotate a token in your account if exposed. Consult the [privacy policy](https://navly.me/privacy) and [terms](https://navly.me/terms) before connecting an assistant.

[Navly support](mailto:support@navly.me) · [Shared library](https://github.com/gbxhq/ilinks-mcp) · [Report an issue without credentials](https://github.com/gbxhq/ilinks-mcp/issues)
