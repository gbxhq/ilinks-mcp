# Navly

Find saved links and Markdown notes, organize bookmarks into folders, check storage, and publish a static Vibe site with a screenshot. This plugin connects a local AI assistant to a Navly account through the Model Context Protocol (MCP).

## Connect in Antigravity

1. Install a supported Node.js LTS release with npm and npx. Sign in to [Navly AI Connect](https://navly.me/Me?tab=aiConnect).
2. Inspect this folder. To install the plugin from its source, run the command below.
3. Open `/plugin`, choose Navly, enable it and supply the token in the credential prompt. The plugin starts disabled until you configure it. The account-switching tool is disabled. To use another account, change the plugin credential.

```sh
agy plugin install https://github.com/gbxhq/ilinks-mcp/tree/main/plugins/navly-antigravity
```

## Try it

- “How much room do I have left in Navly?” performs a read-only quota check.
- “Find my Navly bookmarks and notes about color contrast. Include links to the originals.”
- “Propose a folder for this reference. Wait for approval before saving.”

## Permissions

The account token authorizes reads, changes and deletions. Owner access can include folders hidden from visitors. Leave client approvals enabled. Check each destination before creating or moving content. Publishing a Vibe site uploads local files and a current screenshot for public access. Inspect the files first and confirm the site path, especially when updating an existing publication. Never include a token in chat, a URL or shared settings. Rotate it in Navly if exposed.

## How the connection works

The client launches a local stdio server using npx with install scripts disabled. It runs the [pinned Navly 1.0.0 archive](https://github.com/gbxhq/ilinks-mcp/tree/51b815ac3af67d0c0ce65e3072735093f74decef/distributions/navly/1.0.0) and sends account requests to https://navly.me. Downloading dependencies also needs GitHub and npm. The first start can take longer on a slow connection. npm resolves transitive dependencies. A connection alone does not verify an account.

[Setup guide](https://github.com/gbxhq/ilinks-mcp/blob/main/NAVLY.md) · [Privacy](https://navly.me/privacy) · [Terms](https://navly.me/terms) · [Support](mailto:support@navly.me)
