'use strict';
/**
 * JAVA VISION server
 *  - serves the static front end
 *  - /api/run     compile + run Java with stdin
 *  - /api/trace   real step-by-step trace through the JDI tracer (java/Tracer.java)
 *  - /api/problems, /api/judge   problem library + submission evaluation
 * Every job runs in a fresh temp dir, with a timeout, memory flags, output cap and a bounded queue.
 */
const express = require('express');
const compression = require('compression');
const { spawn } = require('child_process');
const fs = require('fs');
const fsp = require('fs/promises');
const os = require('os');
const path = require('path');
const problems = require('./data/problems');

const PORT = process.env.PORT || 3000;
const MAX_JOBS = parseInt(process.env.MAX_CONCURRENT_JOBS || '2', 10);
const MAX_QUEUE = parseInt(process.env.MAX_QUEUE || '20', 10);
const RUN_TIMEOUT = parseInt(process.env.RUN_TIMEOUT_MS || '5000', 10);
const MAX_OUTPUT = 64 * 1024;
const MAX_SOURCE = 64 * 1024;
const TRACER_DIR = path.join(os.tmpdir(), 'jv-tracer');

const app = express();
app.disable('x-powered-by');
app.use(compression());
app.use(express.json({ limit: '300kb' }));

// ---------- tiny job queue ----------
let active = 0;
const waiting = [];
function schedule(fn) {
  return new Promise((resolve, reject) => {
    const start = () => {
      active++;
      fn().then(resolve, reject).finally(() => {
        active--;
        const next = waiting.shift();
        if (next) next();
      });
    };
    if (active < MAX_JOBS) return start();
    if (waiting.length >= MAX_QUEUE) return reject(Object.assign(new Error('Server is busy. Try again in a few seconds.'), { status: 503 }));
    waiting.push(start);
  });
}

// ---------- tiny per-IP rate limit ----------
const hits = new Map();
function rateLimit(req, res, next) {
  const ip = req.ip || 'x';
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter(t => now - t < 60_000);
  arr.push(now);
  hits.set(ip, arr);
  if (arr.length > parseInt(process.env.RATE_PER_MIN || '40', 10)) return res.status(429).json({ error: 'Too many requests. Please wait a minute.' });
  next();
}
setInterval(() => { const now = Date.now(); for (const [k, v] of hits) if (!v.some(t => now - t < 60_000)) hits.delete(k); }, 60_000).unref();

// ---------- process helper ----------
function exec(cmd, args, { cwd, timeout = 10000, input = '', maxOut = MAX_OUTPUT } = {}) {
  return new Promise(resolve => {
    const t0 = Date.now();
    const p = spawn(cmd, args, { cwd, stdio: ['pipe', 'pipe', 'pipe'] });
    let stdout = '', stderr = '', timedOut = false, truncated = false;
    const kill = () => { try { p.kill('SIGKILL'); } catch (_) {} };
    const timer = setTimeout(() => { timedOut = true; kill(); }, timeout);
    const add = (which) => (d) => {
      if (which === 'o') { if (stdout.length < maxOut) stdout += d.toString(); else if (!truncated) { truncated = true; kill(); } }
      else if (stderr.length < maxOut) stderr += d.toString();
    };
    p.stdout.on('data', add('o'));
    p.stderr.on('data', add('e'));
    p.stdin.on('error', () => {});
    p.stdin.end(input);
    p.on('error', e => { clearTimeout(timer); resolve({ code: -1, stdout, stderr: String(e), timedOut, truncated, ms: Date.now() - t0 }); });
    p.on('close', code => { clearTimeout(timer); resolve({ code, stdout, stderr, timedOut, truncated, ms: Date.now() - t0 }); });
  });
}

// run a JVM under shell limits (file size, cpu seconds)
function runJava(args, opts) {
  return exec('sh', ['-c', 'ulimit -f 2048 2>/dev/null; ulimit -t 15 2>/dev/null; exec "$0" "$@"', 'java', ...args], opts);
}

// ---------- workspace helpers ----------
async function workspace(files) {
  const dir = await fsp.mkdtemp(path.join(os.tmpdir(), 'jv-'));
  const src = path.join(dir, 'src');
  const out = path.join(dir, 'out');
  await fsp.mkdir(src); await fsp.mkdir(out);
  const names = [];
  for (const f of files) {
    const name = path.basename(String(f.name || 'Main.java'));
    if (!/^[A-Za-z_][A-Za-z0-9_]*\.java$/.test(name)) throw Object.assign(new Error(`Invalid file name: ${name}`), { status: 400 });
    await fsp.writeFile(path.join(src, name), String(f.content || ''));
    names.push(name);
  }
  return { dir, src, out, names, cleanup: () => fsp.rm(dir, { recursive: true, force: true }).catch(() => {}) };
}

function validate(body) {
  let files = Array.isArray(body.files) ? body.files : [{ name: 'Main.java', content: body.code }];
  if (!files.length || files.length > 8) throw Object.assign(new Error('Provide between 1 and 8 Java files.'), { status: 400 });
  const total = files.reduce((n, f) => n + String(f.content || '').length, 0);
  if (total > MAX_SOURCE) throw Object.assign(new Error('Source is too large (64 KB max).'), { status: 413 });
  const stdin = String(body.stdin || '').slice(0, 32 * 1024);
  return { files, stdin };
}

function findMainClass(files) {
  for (const f of files) {
    if (/public\s+static\s+void\s+main\s*\(/.test(f.content || '')) {
      const m = /public\s+(?:final\s+|abstract\s+)*(?:class|record|enum)\s+(\w+)/.exec(f.content) || /\bclass\s+(\w+)/.exec(f.content);
      if (m) return m[1];
      return path.basename(f.name, '.java');
    }
  }
  return null;
}

async function compile(ws, debug) {
  const args = ['-J-Xmx192m', '-encoding', 'UTF-8', ...(debug ? ['-g'] : []), '-d', ws.out, ...ws.names.map(n => path.join(ws.src, n))];
  const r = await exec('javac', args, { cwd: ws.dir, timeout: 20000 });
  const text = (r.stderr || r.stdout).replaceAll(ws.src + path.sep, '');
  return { ok: r.code === 0, text, ms: r.ms };
}

const JVM_FLAGS = ['-Xmx96m', '-Xss512k', '-XX:+UseSerialGC', '-XX:TieredStopAtLevel=1', '-XX:-UsePerfData', '-Xshare:auto'];

async function compileAndRun(files, stdin) {
  const ws = await workspace(files);
  try {
    const mainClass = findMainClass(files);
    const c = await compile(ws, false);
    if (!c.ok) return { phase: 'compile', ok: false, compileOutput: c.text, compileMs: c.ms };
    if (!mainClass) return { phase: 'compile', ok: false, compileOutput: 'No class with public static void main(String[] args) was found.' };
    const r = await runJava([...JVM_FLAGS, '-cp', ws.out, mainClass], { cwd: ws.dir, timeout: RUN_TIMEOUT, input: stdin });
    return {
      phase: 'run', ok: r.code === 0 && !r.timedOut, exitCode: r.code, stdout: r.stdout, stderr: r.stderr,
      timedOut: r.timedOut, truncated: r.truncated, ms: r.ms, compileMs: c.ms
    };
  } finally { ws.cleanup(); }
}

// ---------- tracer (compiled once at start) ----------
let tracerReady = null;
function prepareTracer() {
  if (!tracerReady) {
    tracerReady = (async () => {
      await fsp.mkdir(TRACER_DIR, { recursive: true });
      const r = await exec('javac', ['-J-Xmx192m', '-d', TRACER_DIR, path.join(__dirname, 'java', 'Tracer.java')], { timeout: 30000 });
      if (r.code !== 0) { console.error('Tracer compile failed:', r.stderr); throw new Error('Visualizer engine failed to build.'); }
    })();
    tracerReady.catch(() => { tracerReady = null; });
  }
  return tracerReady;
}

async function traceProgram(files, stdin) {
  await prepareTracer();
  const ws = await workspace(files);
  try {
    const mainClass = findMainClass(files);
    const c = await compile(ws, true);
    if (!c.ok) return { phase: 'compile', ok: false, compileOutput: c.text };
    if (!mainClass) return { phase: 'compile', ok: false, compileOutput: 'No class with public static void main(String[] args) was found.' };
    const stdinFile = path.join(ws.dir, 'stdin.txt');
    await fsp.writeFile(stdinFile, stdin);
    const r = await runJava(['-Xmx128m', '-XX:+UseSerialGC', '-cp', TRACER_DIR, 'Tracer', ws.out, mainClass, stdinFile],
      { cwd: ws.dir, timeout: 30000, maxOut: 24 * 1024 * 1024 });
    if (r.code !== 0 || !r.stdout) return { phase: 'trace', ok: false, compileOutput: (r.stderr || 'The tracer produced no output.').slice(0, 2000) };
    try {
      const data = JSON.parse(r.stdout);
      return { phase: 'trace', ok: true, ...data, source: files, ms: r.ms };
    } catch (e) { return { phase: 'trace', ok: false, compileOutput: 'The trace was too large to read. Try a smaller input or fewer loop iterations.' }; }
  } finally { ws.cleanup(); }
}

// ---------- routes ----------
const wrap = fn => (req, res) => fn(req, res).catch(e => res.status(e.status || 500).json({ error: e.message || 'Server error' }));

app.get('/healthz', (_req, res) => res.json({ ok: true, active, queued: waiting.length }));

app.get('/api/status', wrap(async (_req, res) => {
  const v = await exec('java', ['-version'], { timeout: 5000 });
  const j = await exec('javac', ['-version'], { timeout: 5000 });
  res.json({ java: (v.stderr || v.stdout).split('\n')[0], javac: (j.stdout || j.stderr).trim(), limits: { runTimeoutMs: RUN_TIMEOUT, maxSteps: 1200 } });
}));

app.post('/api/run', rateLimit, wrap(async (req, res) => {
  const { files, stdin } = validate(req.body || {});
  res.json(await schedule(() => compileAndRun(files, stdin)));
}));

app.post('/api/trace', rateLimit, wrap(async (req, res) => {
  const { files, stdin } = validate(req.body || {});
  res.json(await schedule(() => traceProgram(files, stdin)));
}));

app.get('/api/problems', (_req, res) => res.json(problems.list()));
app.get('/api/problems/:id', (req, res) => {
  const p = problems.get(req.params.id);
  if (!p) return res.status(404).json({ error: 'Problem not found' });
  res.json(p);
});

app.post('/api/judge', rateLimit, wrap(async (req, res) => {
  const p = problems.full(req.body && req.body.problemId);
  if (!p) throw Object.assign(new Error('Unknown problem'), { status: 404 });
  const mode = req.body.mode === 'samples' ? 'samples' : 'all';
  const { files } = validate({ code: req.body.code });
  const tests = mode === 'samples' ? p.tests.slice(0, p.samples) : p.tests;
  const result = await schedule(async () => {
    const ws = await workspace(files);
    try {
      const mainClass = findMainClass(files);
      const c = await compile(ws, false);
      if (!c.ok) return { verdict: 'Compilation Error', compileOutput: c.text, results: [] };
      if (!mainClass) return { verdict: 'Compilation Error', compileOutput: 'No main method found.', results: [] };
      const results = [];
      let maxMs = 0;
      for (let i = 0; i < tests.length; i++) {
        const t = tests[i];
        const r = await runJava([...JVM_FLAGS, '-cp', ws.out, mainClass], { cwd: ws.dir, timeout: 4000, input: t.input });
        maxMs = Math.max(maxMs, r.ms);
        const norm = s => s.replace(/\r/g, '').trim().split('\n').map(l => l.trimEnd()).join('\n');
        let status = 'Passed';
        if (r.timedOut) status = 'Time Limit Exceeded';
        else if (r.code !== 0) status = 'Runtime Error';
        else if (norm(r.stdout) !== norm(t.expected)) status = 'Wrong Answer';
        const visible = i < p.samples;
        results.push({ n: i + 1, status, ms: r.ms, sample: visible,
          ...(visible || status === 'Runtime Error' ? { input: t.input, expected: t.expected, actual: r.stdout.slice(0, 500), stderr: r.stderr.slice(0, 600) } : {}) });
        if (status !== 'Passed' && !visible) break;
      }
      const failed = results.find(r => r.status !== 'Passed');
      return { verdict: failed ? failed.status : 'Accepted', results, total: tests.length, passed: results.filter(r => r.status === 'Passed').length, maxMs, mode };
    } finally { ws.cleanup(); }
  });
  res.json(result);
}));

app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'], maxAge: '1h' }));
app.get('*', (req, res, next) => (req.path.startsWith('/api/') ? next() : res.sendFile(path.join(__dirname, 'public', 'index.html'))));

app.listen(PORT, () => {
  console.log(`JAVA VISION listening on :${PORT}`);
  prepareTracer().then(() => console.log('Visualizer engine ready')).catch(e => console.error(e.message));
});
