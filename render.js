import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const __filename = fileURLToPath(import.meta.url);
const ROOT_DIR = path.dirname(__filename);

const WIDTH = 1080;
const HEIGHT = 1920;
const FPS = 30;
const DURATION_SECONDS = 58;
const TOTAL_FRAMES = FPS * DURATION_SECONDS; // 1740 frames

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.mp3': 'audio/mpeg',
};

function parseArgs(argv) {
  const opts = {
    out: path.join(ROOT_DIR, 'output.mp4'),
    startFrame: 0,
    frameCount: TOTAL_FRAMES,
    workers: Math.min(4, Math.max(1, os.cpus().length)),
    keyframes: null,
    keyframesDir: path.join(ROOT_DIR, 'preview_frames'),
  };
  for (let i = 2; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--out' && argv[i + 1]) opts.out = path.resolve(argv[++i]);
    else if (arg === '--start' && argv[i + 1]) opts.startFrame = Number(argv[++i]);
    else if (arg === '--frames' && argv[i + 1]) opts.frameCount = Number(argv[++i]);
    else if (arg === '--workers' && argv[i + 1]) opts.workers = Math.max(1, Number(argv[++i]));
    else if (arg === '--keyframes' && argv[i + 1]) {
      opts.keyframes = argv[++i].split(',').map((s) => Number(s.trim()));
    }
  }
  return opts;
}

function startStaticServer(rootDir) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const reqUrl = new URL(req.url, 'http://127.0.0.1');
      let relPath = decodeURIComponent(reqUrl.pathname);
      if (relPath === '/favicon.ico') {
        res.writeHead(204);
        res.end();
        return;
      }
      if (relPath === '/') relPath = '/index.html';

      const safePath = path.normalize(path.join(rootDir, relPath));
      if (!safePath.startsWith(rootDir)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }

      fs.readFile(safePath, (err, data) => {
        if (err) {
          res.writeHead(404);
          res.end(`Not found: ${relPath}`);
          return;
        }
        const ext = path.extname(safePath).toLowerCase();
        res.writeHead(200, {
          'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
          'Cache-Control': 'no-cache',
        });
        res.end(data);
      });
    });

    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      resolve({ server, url: `http://127.0.0.1:${server.address().port}/index.html` });
    });
  });
}

async function launchBrowser() {
  const args = [
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--disable-dev-shm-usage',
    '--no-sandbox',
    '--hide-scrollbars',
  ];
  try {
    return await chromium.launch({ headless: true, args });
  } catch (err) {
    if (process.platform === 'win32' || process.platform === 'darwin') {
      return await chromium.launch({ headless: true, channel: 'chrome', args });
    }
    throw err;
  }
}

async function createIsolatedWorker(url) {
  const browser = await launchBrowser();
  const context = await browser.newContext({ viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  page.on('pageerror', (err) => console.error('[PageError]', err));
  page.on('console', (msg) => {
    if (msg.type() === 'error') console.error('[BrowserConsoleError]', msg.text());
  });
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForFunction(() => window.__READY__ === true, null, { timeout: 90000 });
  return { browser, context, page };
}

function spawnFfmpeg({ outPath, audioPath, startTimeSec }) {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const args = ['-y', '-f', 'image2pipe', '-vcodec', 'png', '-r', String(FPS), '-i', '-'];
  const hasAudio = fs.existsSync(audioPath);
  if (hasAudio) {
    if (startTimeSec > 0) args.push('-ss', startTimeSec.toFixed(4));
    args.push('-i', audioPath);
  }
  args.push('-c:v', 'libx264', '-crf', '16', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-movflags', '+faststart');
  if (hasAudio) args.push('-c:a', 'aac', '-b:a', '192k', '-shortest');
  args.push(outPath);

  const proc = spawn('ffmpeg', args, { stdio: ['pipe', 'ignore', 'pipe'] });
  let stderrTail = '';
  proc.stderr.on('data', (chunk) => {
    stderrTail += chunk.toString();
    if (stderrTail.length > 16000) stderrTail = stderrTail.slice(-16000);
  });
  return { proc, getStderr: () => stderrTail };
}

async function main() {
  const opts = parseArgs(process.argv);
  const { server, url } = await startStaticServer(ROOT_DIR);

  try {
    if (opts.keyframes) {
      fs.mkdirSync(opts.keyframesDir, { recursive: true });
      const worker = await createIsolatedWorker(url);
      try {
        for (const t of opts.keyframes) {
          await worker.page.evaluate((sec) => window.setTime(sec), t);
          const outPath = path.join(opts.keyframesDir, `frame_${t.toFixed(1).replace('.', '_')}s.png`);
          await worker.page.screenshot({ path: outPath, type: 'png', clip: { x: 0, y: 0, width: WIDTH, height: HEIGHT } });
          console.log(`Saved preview t=${t.toFixed(1)}s -> ${outPath}`);
        }
      } finally {
        await worker.browser.close();
      }
      return;
    }

    const audioPath = path.join(ROOT_DIR, 'audio', 'voiceover.mp3');
    const startFrame = Math.max(0, opts.startFrame);
    const endFrame = Math.min(TOTAL_FRAMES, startFrame + opts.frameCount);
    const totalToRender = endFrame - startFrame;
    const workerCount = Math.min(opts.workers, totalToRender);

    console.log(`Rendering ${totalToRender} frames (${WIDTH}x${HEIGHT} @ ${FPS}fps, 58s) using ${workerCount} isolated worker(s)...`);
    const workers = [];
    for (let i = 0; i < workerCount; i++) workers.push(await createIsolatedWorker(url));

    const { proc: ffmpeg, getStderr } = spawnFfmpeg({ outPath: opts.out, audioPath, startTimeSec: startFrame / FPS });
    let ffmpegError = null;
    ffmpeg.on('error', (err) => { ffmpegError = err; });
    const tStart = Date.now();

    try {
      for (let batchStart = startFrame; batchStart < endFrame; batchStart += workerCount) {
        const batchSize = Math.min(workerCount, endFrame - batchStart);
        const pngBuffers = await Promise.all(
          Array.from({ length: batchSize }, async (_, idx) => {
            const t = (batchStart + idx) / FPS;
            await workers[idx].page.evaluate((sec) => window.setTime(sec), t);
            return await workers[idx].page.screenshot({ type: 'png', clip: { x: 0, y: 0, width: WIDTH, height: HEIGHT } });
          })
        );
        for (const buf of pngBuffers) {
          if (ffmpegError) throw ffmpegError;
          if (!ffmpeg.stdin.write(buf)) await once(ffmpeg.stdin, 'drain');
        }
        const done = batchStart + batchSize - startFrame;
        if (done % 90 === 0 || done === totalToRender || done <= workerCount) {
          const rate = done / Math.max(0.001, (Date.now() - tStart) / 1000);
          console.log(`  Rendered ${done}/${totalToRender} frames (${rate.toFixed(2)} fps)`);
        }
      }
      ffmpeg.stdin.end();
      const [code] = await once(ffmpeg, 'close');
      if (code !== 0) throw new Error(`FFmpeg exited with code ${code}:\n${getStderr()}`);
      console.log(`Successfully rendered ${opts.out} in ${((Date.now() - tStart) / 1000).toFixed(1)}s.`);
    } finally {
      await Promise.all(workers.map((w) => w.browser.close().catch(() => {})));
    }
  } finally {
    server.close();
  }
}

main().catch((err) => {
  console.error('Render failed:', err);
  process.exit(1);
});
