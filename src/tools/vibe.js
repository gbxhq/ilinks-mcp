import path from 'node:path';
import { z } from 'zod';
import { createVibeArchive } from '../vibe-archive.js';

const vibeCategories = ['tools', 'games', 'creative', 'learning', 'lifestyle', 'other'];

const slugSchema = z.string().trim().min(1).max(64).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  .describe('URL slug / 自定义路径，1–64 个小写字母、数字或分组短横线，例如 timer-demo');
const validPublicText = (value, max) => !value.includes('\0') && [...value].length <= max;

export function registerVibeTools(server, client) {
  const copy = (zh, en) => /^https?:\/\/navly\.me(?::\d+)?(?:\/|$)/i.test(client.apiBase) ? en : zh;
  const reply = (text, isError = false) => ({
    ...(isError ? { isError: true } : {}),
    content: [{ type: 'text', text }]
  });

  server.tool(
    'ilinks_publish_vibe',
    '发布到 iLinks / Publish to Navly. Publish a standalone HTML file or a static output directory with a root index.html. For projects with local assets, pass the directory. Choose a category and provide a real website screenshot with thumbnail_path for its Vibe Plaza card. Reusing the same slug updates the existing project. Only call this tool when the user requests public publishing. Use the MCP connection for the requested edition.',
    {
      project_path: z.string().min(1).refine(path.isAbsolute, 'Use an absolute local file or directory path.')
        .describe('Absolute path to a self-contained HTML file or a static output directory, such as /path/to/project/dist. Do not pass a source repository containing server code or secrets.'),
      thumbnail_path: z.string().trim().min(1).refine(path.isAbsolute, 'Use an absolute local screenshot path.').optional()
        .describe('Absolute path to a real website screenshot in PNG, JPEG, or WebP format. Prefer a 1200×900 first-screen capture. It is included in the public archive as ilinks-preview.png, .jpg, or .webp. If screenshot capture is unavailable, omit this field to publish with a placeholder card.'),
      slug: slugSchema,
      title: z.string().trim().min(1).refine(value => validPublicText(value, 120), 'Maximum 120 characters, without NUL.')
        .describe('Public project title / 公开显示的作品名称'),
      description: z.string().trim().refine(value => validPublicText(value, 500), 'Maximum 500 characters, without NUL.')
        .default('').describe('Optional public description / 可选的作品简介'),
      category: z.enum(vibeCategories).default('other')
        .describe('Choose one: tools, games, creative, learning, lifestyle, other / 选择分类：工具、游戏、创意、学习、生活、其他'),
    },
    async ({ project_path, slug, title, description, category, thumbnail_path }) => {
      try {
        if (!client.hasAuth()) {
          return reply(copy('请先在 iLinks 控制台的 AI 接入页配置 Token。', 'Configure your access token from the Navly console first.'), true);
        }
        const archive = await createVibeArchive(project_path, thumbnail_path);
        const project = await client.publishVibe({ slug, title, description, category, archive });
        if (!project?.url) {
          return reply(copy('发布请求已成功。请从「我的 Vibe 作品」查看链接。', 'The publish request succeeded. Find the link by listing your Vibe projects.'));
        }
        return reply(copy(
          `已发布「${project.title || title}」。\n${project.url}`,
          `Published “${project.title || title}”.\n${project.url}`
        ));
      } catch (error) {
        return reply(copy('Vibe 发布失败。', 'Vibe publishing failed.') + ' ' + error.message, true);
      }
    }
  );

  server.tool(
    'ilinks_list_vibes',
    '列出我的 Vibe 作品 / List my Vibe projects, including published and unpublished projects.',
    {
      limit: z.number().int().min(1).max(50).default(20).describe('Page size / 每页作品数'),
      offset: z.number().int().nonnegative().default(0).describe('Pagination offset / 分页偏移量')
    },
    async ({ limit, offset }) => {
      try {
        const page = await client.listVibes({ limit, offset });
        if (page.items.length === 0) return reply(copy('当前页没有 Vibe 作品。', 'No Vibe projects on this page.'));
        const lines = page.items.map(project => {
          const published = project.status === 'published';
          let status = published ? copy('已发布', 'Published') : copy('已撤下', 'Unpublished');
          if (project.status === 'moderated') status = copy('已被管理员下架', 'Removed by moderation');
          const url = published && project.url ? ` · ${project.url}` : '';
          return `- ${project.title} · ${project.username}/${project.slug} · ${status}${url}`;
        });
        if (page.has_more) {
          const next = page.next_offset ?? offset + page.items.length;
          lines.push(copy(`还有更多作品。下一页 offset 为 ${next}。`, `More projects are available. Use offset ${next} for the next page.`));
        }
        return reply(lines.join('\n'));
      } catch (error) {
        return reply(copy('读取 Vibe 作品失败。', 'Could not list Vibe projects.') + ' ' + error.message, true);
      }
    }
  );

  server.tool(
    'ilinks_unpublish_vibe',
    '撤下我的 Vibe 作品 / Unpublish my Vibe project. The public page becomes unavailable and the project stays in your list.',
    {
      username: z.string().trim().min(1).refine(
        value => value !== '.' && value !== '..' && !/[\/\\\u0000-\u001f\u007f]/u.test(value),
        'Use the account username from the project list.'
      ).describe('Project owner username / 发布者用户名'),
      slug: slugSchema
    },
    async ({ username, slug }) => {
      try {
        await client.unpublishVibe({ username, slug });
        return reply(copy(`已撤下「${slug}」。`, `Unpublished “${slug}”.`));
      } catch (error) {
        return reply(copy('Vibe 撤下失败。', 'Could not unpublish the Vibe project.') + ' ' + error.message, true);
      }
    }
  );
}
