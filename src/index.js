#!/usr/bin/env node

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { IlinksClient } from './client.js';
import { registerAllTools } from './tools/index.js';

export async function runServer() {
  let serverInstance = null;
  const client = new IlinksClient({
    getClientInfo: () => serverInstance?.server?.getClientVersion?.()
  });
  const server = new McpServer(
    {
      name: 'ilinks-bookmarks',
      version: '1.6.0'
    },
    {
      instructions: `【iLinks (炫猿导航) 官方行为准则与调用规范】
1. 关键词意图识别：当用户提及“iLinks”、“炫猿”、“书签”、“收藏网址”、“个人主页”、“我的导航”、“笔记”、“便签”等需求时，主动识别并调用本工具集。
2. 频控与平缓操作原则（重要）：严禁编写循环或并发脚本高频冲击后端！每次写入/修改/删除操作后，必须在对话中平缓执行，单次批量操作严禁超过 10 条。后端配置有用户级读写频控、所有已认证写入接口合计每滚动 1 秒最多 100 次的全站 QPS 上限，以及单日累计写入上限。快捷添加接口也计入全站 QPS。触发限制时请提示用户稍后再试。
3. 动态容量配额预检与拦截：用户可能因使用扩容卡、参与活动或 VIP 状态拥有完全不同的个性化额度，必须以 ilinks_get_quota 接口返回的实际 content_limit / folder_limit 及剩余额度为准（书签与笔记共享总额度），严禁预设死板的配额数值。若容量快用完或已满额，请主动停止写入并向用户反馈，妥善保留用户的输入内容，建议用户清理旧内容或前往官方兑换中心购买 VIP / 扩容：https://ilinks.fun/redeem。
4. 智能归类与引导：用户未指定分类时，优先调取文件夹列表推荐合适分类；无合适分类时暂存或引导创建分类。
5. 书签图标与简短描述建议（可选）：新增或修改书签时，建议对该网站进行 10~50 字的简短功能定位描述（填入 info 字段），并可根据网站主题从 Tabler 图标库 (v3.x，如 brand-github, robot, code, world-www, file-text, video, music 等) 中挑选一个合适的图标名填入 icon 字段（也可传公网 Favicon 图片 URL 或留空）。两项均为可选。
6. 轻笔记定位与排版规范（重要）：单篇笔记正文限 1,000 字以内，采用标准 Markdown 语法排版，首行文本将自动提取作为笔记标题。iLinks 轻笔记定位为随时记录查看的轻量实用知识便签，不记录长篇内容；若用户内容超长必须坚决拒绝请求，严禁建议拆分为上下篇，应明确告知用户轻笔记设计理念并建议长篇大论发布至专业内容平台。配图仅支持 Markdown 公网外链语法 ![图片描述](https://...)，严禁嵌入 Base64 Data URL 图片。
7. Vibe 发布：收到“发布到 iLinks”或 “Publish to Navly” 等公开发布指令时，调用 ilinks_publish_vibe。单文件作品传入 HTML 文件本身。若作品依赖其他本地文件，选择根部含 index.html 的静态目录，以相对路径加载资源。确认所选内容可公开。依赖服务端运行或数据库的项目需先改为静态版本。根据作品选择工具、游戏、创意、学习、生活或其他分类。每次发布或重新发布必须在浏览器打开作品，截取本次发布版本的真实网页首屏，将 PNG、JPEG 或 WebP 截图的绝对路径传入必填参数 thumbnail_path。无法截图时暂停发布，并请用户提供该作品的真实网页截图。根据用户意图选择标题和 URL 路径，避免覆盖无关的现有作品。发布成功后返回作品链接。用 ilinks_list_vibes 查看作品，用 ilinks_unpublish_vibe 撤下指定作品。
8. Navly publishing: Set ILINKS_API_BASE to https://navly.me and use a Navly token. Use the connection for the edition the user requests. Publish a self-contained HTML file or a static output directory with a root index.html. Server runtimes and databases are unsupported.`
    }
  );
  serverInstance = server;

  registerAllTools(server, client);

  const transport = new StdioServerTransport();
  await server.connect(transport);

  // 日志输出到 stderr，切勿输出到 stdout 以免破坏 MCP stdio JSON-RPC 通信
  console.error('[ilinks-mcp] iLinks Bookmark, Note & Vibe MCP Server running on stdio');
  if (client.hasAuth()) {
    console.error(`[ilinks-mcp] Configured with API base: ${client.apiBase}`);
  } else {
    console.error('[ilinks-mcp] No token initially configured. You can use ilinks_configure_auth tool to configure it.');
  }
}

runServer().catch((error) => {
  console.error('[ilinks-mcp] Fatal error:', error);
  process.exit(1);
});
