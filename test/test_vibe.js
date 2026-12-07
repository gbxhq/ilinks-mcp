import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, symlink, truncate, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { unzipSync } from 'fflate';
import { createVibeArchive } from '../src/vibe-archive.js';

async function fixture(testContext) {
  const directory = await mkdtemp(path.join(tmpdir(), 'ilinks-vibe-'));
  testContext.after(() => rm(directory, { recursive: true, force: true }));
  return directory;
}

test('publishes a static site, lists it and unpublishes it through MCP stdio', async t => {
  const projectPath = await fixture(t);
  const html = '<!doctype html><script type="module" src="./assets/作品.js"></script>';
  const thumbnail = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGMQMgkDAAD4AJ3MaiF4AAAAAElFTkSuQmCC', 'base64');
  const thumbnailPath = path.join(projectPath, 'ilinks-preview.png');
  await mkdir(path.join(projectPath, 'assets'));
  await writeFile(path.join(projectPath, 'index.html'), html);
  await writeFile(thumbnailPath, thumbnail);
  await writeFile(path.join(projectPath, 'assets', '作品.js'), 'document.title = "作品";');
  await writeFile(path.join(projectPath, '.DS_Store'), 'Finder metadata');

  const site = {
    title: '作品',
    description: '静态演示',
    username: '作者',
    slug: 'timer-demo',
    status: 'published',
    url: 'https://ilinks.fun/%E4%BD%9C%E8%80%85/vibe/timer-demo'
  };
  const calls = [];
  const mock = createServer(async (request, response) => {
    calls.push(`${request.method} ${request.url}`);
    try {
      assert.equal(request.headers.authorization, 'Bearer mock-test-token');
      assert.equal(request.headers['x-token'], 'mock-test-token');
      assert.equal(request.headers['x-agent-source'], 'mcp');
      let data;
      if (request.url === '/api/v1/vibes' && request.method === 'POST') {
        assert.match(request.headers['content-type'], /^multipart\/form-data; boundary=/);
        const formRequest = new Request('http://127.0.0.1/api/v1/vibes', {
          method: request.method,
          headers: request.headers,
          body: Readable.toWeb(request),
          duplex: 'half'
        });
        const form = await formRequest.formData();
        assert.equal(form.get('slug'), site.slug);
        assert.equal(form.get('title'), site.title);
        assert.equal(form.get('description'), site.description);
        assert.equal(form.get('archive').type, 'application/zip');
        const files = unzipSync(new Uint8Array(await form.get('archive').arrayBuffer()));
        assert.deepEqual(Object.keys(files).sort(), ['assets/作品.js', 'ilinks-preview.png', 'index.html']);
        assert.equal(Buffer.from(files['index.html']).toString(), html);
        assert.deepEqual(Buffer.from(files['ilinks-preview.png']), thumbnail);
        assert.equal(Buffer.from(files['assets/作品.js']).toString(), 'document.title = "作品";');
        data = site;
      } else if (request.url === '/api/v1/vibes/mine?limit=20&offset=0' && request.method === 'GET') {
        data = { items: [site], has_more: false, offset: 0, limit: 20 };
      } else if (request.url === '/api/v1/vibes/%E4%BD%9C%E8%80%85/timer-demo/unpublish' && request.method === 'POST') {
        site.status = 'unpublished';
      } else {
        assert.fail(`Unexpected API request: ${request.method} ${request.url}`);
      }
      response.writeHead(200, { 'Content-Type': 'application/json' });
      response.end(JSON.stringify({ code: 0, data }));
    } catch (error) {
      response.writeHead(200, { 'Content-Type': 'application/json' });
      response.end(JSON.stringify({ code: 500, msg: error.message }));
    }
  });
  mock.listen(0, '127.0.0.1');
  await once(mock, 'listening');
  const client = new Client({ name: 'vibe-test', version: '1.0.0' });
  t.after(async () => {
    await client.close();
    mock.closeAllConnections();
    await new Promise(resolve => mock.close(resolve));
  });
  await client.connect(new StdioClientTransport({
    command: process.execPath,
    args: [fileURLToPath(new URL('../src/index.js', import.meta.url))],
    env: {
      ILINKS_API_BASE: `http://127.0.0.1:${mock.address().port}`,
      ILINKS_TOKEN: 'mock-test-token'
    },
    stderr: 'pipe'
  }));

  const tools = (await client.listTools()).tools;
  for (const name of ['ilinks_publish_vibe', 'ilinks_list_vibes', 'ilinks_unpublish_vibe']) {
    assert.ok(tools.some(tool => tool.name === name));
  }
  const publishTool = tools.find(tool => tool.name === 'ilinks_publish_vibe');
  assert.ok(publishTool.inputSchema.required.includes('thumbnail_path'));
  const projectArgs = { project_path: projectPath, slug: site.slug, title: site.title, description: site.description };
  const missingThumbnail = await client.callTool({ name: 'ilinks_publish_vibe', arguments: projectArgs });
  assert.equal(missingThumbnail.isError, true);
  assert.match(missingThumbnail.content[0].text, /thumbnail_path/);
  assert.equal(calls.length, 0, 'missing screenshots are rejected before making a request');

  const publishArgs = { ...projectArgs, thumbnail_path: thumbnailPath };
  const publish = await client.callTool({ name: 'ilinks_publish_vibe', arguments: publishArgs });
  assert.ok(!publish.isError, publish.content[0].text);
  assert.ok(publish.content[0].text.includes(site.url));

  const list = await client.callTool({ name: 'ilinks_list_vibes', arguments: {} });
  assert.ok(!list.isError, list.content[0].text);
  assert.ok(list.content[0].text.includes(site.url));

  const unpublish = await client.callTool({
    name: 'ilinks_unpublish_vibe',
    arguments: { username: site.username, slug: site.slug }
  });
  assert.ok(!unpublish.isError, unpublish.content[0].text);
  const after = await client.callTool({ name: 'ilinks_list_vibes', arguments: {} });
  assert.ok(!after.isError, after.content[0].text);
  assert.match(after.content[0].text, /已撤下/);
  assert.ok(!after.content[0].text.includes(site.url));

  await writeFile(path.join(projectPath, '.env'), 'PRIVATE_SETTING=example');
  const blocked = await client.callTool({ name: 'ilinks_publish_vibe', arguments: publishArgs });
  assert.equal(blocked.isError, true);
  assert.match(blocked.content[0].text, /\.env/);
  assert.equal(calls.length, 4, 'the blocked archive made no API request');
});

test('requires index.html at the root and rejects non-static or oversized files', async t => {
  const projectPath = await fixture(t);
  await assert.rejects(createVibeArchive(projectPath), /index\.html/);
  await writeFile(path.join(projectPath, 'index.html'), '<h1>Example</h1>');

  const backendFile = path.join(projectPath, 'server.php');
  await writeFile(backendFile, '<?php');
  await assert.rejects(createVibeArchive(projectPath), /Unsupported file type: server\.php/);
  await rm(backendFile);

  const largeFile = path.join(projectPath, 'huge.png');
  await writeFile(largeFile, '');
  await truncate(largeFile, 10 * 1024 * 1024 + 1);
  await assert.rejects(createVibeArchive(projectPath), /File exceeds 10 MiB/);
});

test('publishes only the chosen standalone HTML file as the entry point', async t => {
  const directory = await fixture(t);
  const html = path.join(directory, 'my timer.HTM');
  const sibling = path.join(directory, 'draft.txt');
  const contents = '<!doctype html><title>My timer</title>';
  await writeFile(html, contents);
  await writeFile(sibling, 'Unpublished draft');
  const files = unzipSync(await createVibeArchive(html));
  assert.deepEqual(Object.keys(files), ['index.html']);
  assert.equal(Buffer.from(files['index.html']).toString(), contents);
  await assert.rejects(createVibeArchive(sibling), /standalone .html/);
  await truncate(html, 10 * 1024 * 1024 + 1);
  await assert.rejects(createVibeArchive(html), /File exceeds 10 MiB/);
});

test('rejects symbolic links to files outside the project', { skip: process.platform === 'win32' }, async t => {
  const directory = await fixture(t);
  const projectPath = path.join(directory, 'build');
  await mkdir(projectPath);
  await writeFile(path.join(projectPath, 'index.html'), '<h1>Example</h1>');
  await writeFile(path.join(directory, 'private.txt'), 'private file');
  await symlink('../private.txt', path.join(projectPath, 'external.txt'));
  await assert.rejects(createVibeArchive(projectPath), /symbolic link/);
});
