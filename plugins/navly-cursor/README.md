# Navly

Find saved links and Markdown notes, organize bookmarks into folders, check storage, and publish a static Vibe site with a screenshot. This plugin connects a local AI assistant to a Navly account through the Model Context Protocol (MCP).

## Connect in Cursor or Grok Build

1. Install a supported Node.js LTS release with npm and npx. Get your personal token from [Navly AI Connect](https://navly.me/Me?tab=aiConnect).
2. In a client that supports a Git-based plugin marketplace, add [this repository](https://github.com/gbxhq/ilinks-mcp). Select Navly. Review the command in `mcp.json`.
3. In the plugin configuration, set `NAVLY_TOKEN` privately. Never paste it into a chat or commit it. Do not share your personal token with a team. If your client only offers shared credentials, use the [local user setup](https://github.com/gbxhq/ilinks-mcp/blob/main/NAVLY.md) instead.
4. Restart the server and request a quota check. Do not use the session-switching tool to enter credentials through the conversation.

## Try it

- “How much room do I have left in Navly?” performs a read-only quota check.
- “Find my Navly bookmarks and notes about color contrast. Include links to the originals.”
- “Propose a folder for this reference. Wait for approval before saving.”

## Permissions

The account token authorizes reads, changes and deletions. Owner access can include folders hidden from visitors. Leave client approvals enabled. Check each destination before creating or moving content. Publishing a Vibe site uploads local files and a current screenshot for public access. Inspect the files first and confirm the site path, especially when updating an existing publication. Never include a token in chat, a URL or shared settings. Rotate it in Navly if exposed.

## How the connection works

The client launches a local stdio server using npx with install scripts disabled. It runs the [pinned Navly 1.0.0 archive](https://github.com/gbxhq/ilinks-mcp/tree/51b815ac3af67d0c0ce65e3072735093f74decef/distributions/navly/1.0.0) and sends account requests to https://navly.me. Downloading dependencies also needs GitHub and npm. The first start can take longer on a slow connection. npm resolves transitive dependencies. A connection alone does not verify an account.

[Setup guide](https://github.com/gbxhq/ilinks-mcp/blob/main/NAVLY.md) · [Privacy](https://navly.me/privacy) · [Terms](https://navly.me/terms) · [Support](mailto:support@navly.me)
