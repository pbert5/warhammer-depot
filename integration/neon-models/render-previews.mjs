import { createReadStream, existsSync } from 'node:fs';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url));
const three = resolve(process.argv[2] ?? '/tmp/node_modules/three');
const source = join(root, 'runtime/live/neon-models');
const destination = join(root, 'integration/neon-art/previews/models');
const catalogue = JSON.parse(await readFile(join(root, 'integration/configuration/neon/neon-models.json')));
const models = new Set(catalogue.map(({ path }) => path.replace(/^\/neon-models\//, '')));
const work = [...models].filter((name) => !existsSync(join(destination, name + '.webp')));

const page = `<!doctype html>
<html lang="en"><meta charset="utf-8"><title>Nyan model previews</title>
<script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script>
<style>body{background:#28213d;color:#fff;font:16px system-ui} canvas{width:160px;height:160px}</style>
<p id="status" role="status">Preparing previews</p><script type="module" src="/render.js"></script></html>`;

function send(response, file, type) {
  if (!existsSync(file)) {
    response.writeHead(404).end();
    return;
  }
  response.writeHead(200, { 'Content-Type': type });
  createReadStream(file).pipe(response);
}

createServer(async (request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname;
  if (request.method === 'GET') {
    if (path === '/') return response.writeHead(200, { 'Content-Type': 'text/html' }).end(page);
    if (path === '/work.json') {
      return response.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(work));
    }
    if (path === '/render.js') {
      return send(response, new URL('./render-previews.js', import.meta.url), 'text/javascript');
    }
    if (/^\/three\/(?:build|examples\/jsm)\/[\w/-]+(?:\.[\w-]+)*\.js$/.test(path)) {
      return send(response, join(three, path.slice(7)), 'text/javascript');
    }
    const model = path.replace(/^\/models\//, '');
    if (path.startsWith('/models/') && models.has(model)) {
      return send(response, join(source, model), 'model/gltf-binary');
    }
  }
  if (request.method === 'PUT' && path.startsWith('/previews/')) {
    const model = path.slice('/previews/'.length);
    if (models.has(model)) {
      const chunks = [];
      let length = 0;
      for await (const chunk of request) {
        length += chunk.length;
        if (length > 160 * 160 * 4) return response.writeHead(413).end();
        chunks.push(chunk);
      }
      const image = Buffer.concat(chunks);
      if (image.toString('ascii', 0, 4) !== 'RIFF' || image.toString('ascii', 8, 12) !== 'WEBP') {
        return response.writeHead(415).end();
      }
      const target = join(destination, model + '.webp');
      try {
        await mkdir(dirname(target), { recursive: true });
        const temporary = target + '.tmp';
        await writeFile(temporary, image);
        await rename(temporary, target);
        return response.writeHead(204).end();
      } catch (error) {
        console.error(error);
        return response.writeHead(500).end();
      }
    }
  }
  response.writeHead(404).end();
}).listen(8080, () => console.log(`Rendering ${work.length} missing model previews`));
