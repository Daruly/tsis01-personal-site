// Minimal Chrome DevTools Protocol driver for the browser tests (design 2.3: no Puppeteer).
// Launches headless Edge or Chrome with a throw-away profile under .tmp/, talks CDP over
// Node's built-in WebSocket and offers a small Page API (navigate, evaluate, keyboard, mouse).

import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { PROJECT_DIR } from './paths.mjs';

export const BROWSERS = {
  edge: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  chrome: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
};

const DEFAULT_TIMEOUT = 15_000;

/** Rejects after `ms` with a readable message unless `promise` settles first. */
export function withTimeout(promise, ms, what) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Timed out after ${ms} ms: ${what}`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

/** One WebSocket connection to the browser endpoint; page sessions are multiplexed (flatten). */
export class CdpConnection {
  constructor(ws) {
    this.ws = ws;
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Set();
    this.closed = false;
    ws.addEventListener('message', (event) => this.#onMessage(event));
    ws.addEventListener('close', () => {
      this.closed = true;
      for (const { reject, method } of this.pending.values()) reject(new Error(`CDP connection closed during ${method}`));
      this.pending.clear();
    });
  }

  static async connect(url) {
    const ws = new WebSocket(url);
    await withTimeout(
      new Promise((resolve, reject) => {
        ws.addEventListener('open', resolve, { once: true });
        ws.addEventListener('error', () => reject(new Error(`Cannot open CDP WebSocket ${url}`)), { once: true });
      }),
      DEFAULT_TIMEOUT,
      'CDP WebSocket open',
    );
    return new CdpConnection(ws);
  }

  #onMessage(event) {
    const message = JSON.parse(typeof event.data === 'string' ? event.data : Buffer.from(event.data).toString('utf8'));
    if (message.id !== undefined) {
      const entry = this.pending.get(message.id);
      if (!entry) return;
      this.pending.delete(message.id);
      if (message.error) entry.reject(new Error(`${entry.method}: ${message.error.message} ${message.error.data ?? ''}`.trim()));
      else entry.resolve(message.result);
      return;
    }
    for (const listener of [...this.listeners]) listener(message);
  }

  send(method, params = {}, sessionId = undefined) {
    if (this.closed) return Promise.reject(new Error(`CDP connection closed (${method})`));
    const id = this.nextId++;
    const payload = { id, method, params };
    if (sessionId) payload.sessionId = sessionId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject, method });
      this.ws.send(JSON.stringify(payload));
    });
  }

  /** Subscribes to an event; returns an unsubscribe function. */
  on(method, handler, sessionId = undefined) {
    const listener = (message) => {
      if (message.method !== method) return;
      if (sessionId !== undefined && message.sessionId !== sessionId) return;
      handler(message.params ?? {});
    };
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  close() {
    try {
      this.ws.close();
    } catch {
      // Already closed.
    }
  }
}

/**
 * Starts headless Edge or Chrome (BROWSER=edge|chrome, default edge) with a temporary
 * profile in .tmp/ and returns { name, connection, close() }. close() sends Browser.close,
 * waits for the process to exit and deletes the profile.
 */
export async function launchBrowser(name = process.env.BROWSER || 'edge') {
  const executable = BROWSERS[name];
  if (!executable) throw new Error(`Unknown BROWSER "${name}". Use edge or chrome.`);
  if (!existsSync(executable)) throw new Error(`Browser not found: ${executable}`);

  const tmpRoot = path.join(PROJECT_DIR, '.tmp');
  mkdirSync(tmpRoot, { recursive: true });
  const profileDir = mkdtempSync(path.join(tmpRoot, `browser-${name}-`));
  const args = [
    '--headless=new',
    '--remote-debugging-port=0',
    `--user-data-dir=${profileDir}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    '--disable-component-extensions-with-background-pages',
    '--disable-background-networking',
    '--disable-sync',
    '--disable-default-apps',
    '--disable-component-update',
    '--disable-features=Translate,MediaRouter,OptimizationHints,AutofillServerCommunication',
    '--mute-audio',
    '--lang=en-US',
    'about:blank',
  ];
  const child = spawn(executable, args, { stdio: ['ignore', 'ignore', 'pipe'] });
  let stderr = '';
  child.stderr.on('data', (chunk) => {
    stderr += chunk.toString();
  });
  const exited = new Promise((resolve) => child.once('exit', resolve));

  // The browser writes the chosen port and the browser target path to DevToolsActivePort.
  const portFile = path.join(profileDir, 'DevToolsActivePort');
  const started = Date.now();
  let wsUrl = null;
  while (!wsUrl) {
    if (child.exitCode !== null) throw new Error(`${name} exited early (code ${child.exitCode}): ${stderr}`);
    if (Date.now() - started > 30_000) {
      child.kill();
      throw new Error(`${name} did not open a DevTools port within 30 s: ${stderr}`);
    }
    if (existsSync(portFile)) {
      const [port, wsPath] = readFileSync(portFile, 'utf8').split(/\r?\n/);
      if (port && wsPath) wsUrl = `ws://127.0.0.1:${port}${wsPath}`;
    }
    if (!wsUrl) await delay(100);
  }

  const connection = await CdpConnection.connect(wsUrl);
  const version = await connection.send('Browser.getVersion');

  async function close() {
    try {
      await withTimeout(connection.send('Browser.close'), 5_000, 'Browser.close');
    } catch {
      // Fall through to kill below.
    }
    connection.close();
    const exitedInTime = await withTimeout(exited, 10_000, 'browser exit').then(() => true, () => false);
    if (!exitedInTime) child.kill();
    // Windows releases profile file locks shortly after the process exits.
    for (let attempt = 0; attempt < 10; attempt += 1) {
      try {
        rmSync(profileDir, { recursive: true, force: true });
        if (!existsSync(profileDir)) return;
      } catch {
        // Retry below.
      }
      await delay(300);
    }
    console.warn(`Could not delete browser profile ${profileDir}`);
  }

  return { name, product: version.product, connection, close };
}

const KEYS = {
  Tab: { key: 'Tab', code: 'Tab', keyCode: 9 },
  Enter: { key: 'Enter', code: 'Enter', keyCode: 13, text: '\r' },
  Escape: { key: 'Escape', code: 'Escape', keyCode: 27 },
  Space: { key: ' ', code: 'Space', keyCode: 32, text: ' ' },
};

/** A page in its own browser context (fresh storage and cookies, like a new profile). */
export class Page {
  constructor(connection, { sessionId, targetId, browserContextId }) {
    this.connection = connection;
    this.sessionId = sessionId;
    this.targetId = targetId;
    this.browserContextId = browserContextId;
    /** Every request the page made: { url, type, method }. */
    this.requests = [];
    /** Every Set-Cookie header seen on a response: { url, value }. */
    this.setCookies = [];
    /** Console messages and uncaught exceptions. */
    this.consoleErrors = [];
  }

  static async open(browser, { javascript = true } = {}) {
    const { connection } = browser;
    const { browserContextId } = await connection.send('Target.createBrowserContext', { disposeOnDetach: true });
    const { targetId } = await connection.send('Target.createTarget', { url: 'about:blank', browserContextId });
    const { sessionId } = await connection.send('Target.attachToTarget', { targetId, flatten: true });
    const page = new Page(connection, { sessionId, targetId, browserContextId });
    page.on('Network.requestWillBeSent', (p) => {
      page.requests.push({ url: p.request.url, type: p.type, method: p.request.method });
    });
    page.on('Network.responseReceivedExtraInfo', (p) => {
      for (const [header, value] of Object.entries(p.headers ?? {})) {
        if (header.toLowerCase() === 'set-cookie') page.setCookies.push({ requestId: p.requestId, value });
      }
    });
    page.on('Runtime.exceptionThrown', (p) => {
      page.consoleErrors.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text ?? 'exception');
    });
    await page.send('Page.enable');
    await page.send('Runtime.enable');
    await page.send('Network.enable');
    await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
    if (!javascript) await page.send('Emulation.setScriptExecutionDisabled', { value: true });
    await page.setViewport(1280, 800);
    return page;
  }

  send(method, params = {}) {
    return this.connection.send(method, params, this.sessionId);
  }

  on(method, handler) {
    return this.connection.on(method, handler, this.sessionId);
  }

  /** Resolves with the next event `method` whose params satisfy `predicate`. */
  waitForEvent(method, predicate = () => true, timeout = DEFAULT_TIMEOUT) {
    let off;
    const promise = new Promise((resolve) => {
      off = this.on(method, (params) => {
        if (predicate(params)) resolve(params);
      });
    });
    return withTimeout(promise, timeout, `event ${method}`).finally(() => off());
  }

  async setViewport(width, height, { mobile = false } = {}) {
    await this.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
    this.viewport = { width, height, mobile };
  }

  /**
   * Navigates and waits for the load event. Returns the HTTP status and URL of the
   * main document response (the last one, if a script forwarded the page).
   */
  async goto(url, { timeout = 30_000 } = {}) {
    const documents = [];
    const off = this.on('Network.responseReceived', (p) => {
      if (p.type === 'Document') documents.push({ requestId: p.requestId, status: p.response.status, url: p.response.url });
    });
    try {
      const loaded = this.waitForEvent('Page.loadEventFired', () => true, timeout);
      const result = await this.send('Page.navigate', { url });
      if (result.errorText) throw new Error(`Navigation to ${url} failed: ${result.errorText}`);
      await loaded;
      await this.waitForFunction(() => document.readyState === 'complete', [], timeout);
      const main = documents.find((d) => d.requestId === result.loaderId) ?? documents.at(-1);
      return { status: main?.status ?? null, url: await this.evaluate(() => location.href), documents };
    } finally {
      off();
    }
  }

  /** Runs `fn(...args)` in the page and returns its JSON value. Strings are evaluated as-is. */
  async evaluate(fn, args = [], { userGesture = false } = {}) {
    const expression = typeof fn === 'function' ? `(${fn})(...${JSON.stringify(args)})` : fn;
    const response = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
      userGesture,
    });
    if (response.exceptionDetails) {
      const detail = response.exceptionDetails.exception?.description ?? response.exceptionDetails.text;
      throw new Error(`Page evaluation failed: ${detail}`);
    }
    return response.result.value;
  }

  /** Polls `fn(...args)` until it returns a truthy value. */
  async waitForFunction(fn, args = [], timeout = DEFAULT_TIMEOUT) {
    const started = Date.now();
    let last;
    while (Date.now() - started < timeout) {
      try {
        last = await this.evaluate(fn, args);
        if (last) return last;
      } catch (error) {
        // The document may be between navigations; keep polling.
        last = error.message;
      }
      await delay(50);
    }
    throw new Error(`Timed out after ${timeout} ms waiting for ${String(fn).slice(0, 120)} (last: ${JSON.stringify(last)})`);
  }

  /** Waits until two animation frames have passed and no CSS animation is running. */
  async settle() {
    await this.evaluate(
      () =>
        new Promise((resolve) => {
          requestAnimationFrame(() =>
            requestAnimationFrame(async () => {
              await Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {})));
              resolve(true);
            }),
          );
        }),
    );
  }

  async press(name) {
    const key = KEYS[name];
    if (!key) throw new Error(`Unknown key ${name}`);
    const base = { key: key.key, code: key.code, windowsVirtualKeyCode: key.keyCode, nativeVirtualKeyCode: key.keyCode };
    await this.send('Input.dispatchKeyEvent', {
      type: key.text ? 'keyDown' : 'rawKeyDown',
      ...base,
      ...(key.text ? { text: key.text, unmodifiedText: key.text } : {}),
    });
    await this.send('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
  }

  async type(text) {
    await this.send('Input.insertText', { text });
  }

  /** Scrolls the element into view and returns its centre and size, or null. */
  async box(selector) {
    return this.evaluate((sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, width: r.width, height: r.height };
    }, [selector]);
  }

  /** Real mouse click (trusted event, counts as user activation) on the element's centre. */
  async click(selector) {
    // The site uses `scroll-behavior: smooth`, so a focus change (e.g. the form moving focus to
    // the first invalid field) can still be scrolling the page when the next click is computed.
    // Wait until two measurements agree, so the pointer lands on the element and not beside it.
    let box = await this.box(selector);
    for (let i = 0; i < 20 && box; i++) {
      await delay(50);
      const next = await this.box(selector);
      if (next && next.x === box.x && next.y === box.y) break;
      box = next;
    }
    if (!box) throw new Error(`No element matches ${selector}`);
    if (box.width === 0 || box.height === 0) throw new Error(`Element ${selector} is not visible`);
    const at = { x: box.x, y: box.y };
    await this.send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...at });
    await this.send('Input.dispatchMouseEvent', { type: 'mousePressed', ...at, button: 'left', clickCount: 1 });
    await this.send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...at, button: 'left', clickCount: 1 });
  }

  /** Clicks a link and waits until the new document has loaded. */
  async clickAndWaitForLoad(selector, timeout = 30_000) {
    const loaded = this.waitForEvent('Page.loadEventFired', () => true, timeout);
    await this.click(selector);
    await loaded;
    await this.waitForFunction(() => document.readyState === 'complete', [], timeout);
    return this.evaluate(() => location.href);
  }

  /**
   * The accessibility-tree node of the first element matching `selector`, as the browser
   * exposes it to assistive technology (CDP Accessibility.getPartialAXTree):
   * { ignored, ignoredReasons, role, live }, or null when no element matches.
   */
  async axNode(selector) {
    const { result } = await this.send('Runtime.evaluate', { expression: `document.querySelector(${JSON.stringify(selector)})` });
    if (!result.objectId) return null;
    try {
      const { nodes } = await this.send('Accessibility.getPartialAXTree', { objectId: result.objectId, fetchRelatives: false });
      const node = nodes[0];
      if (!node) return null;
      return {
        ignored: node.ignored,
        ignoredReasons: (node.ignoredReasons ?? []).map((r) => r.name),
        role: node.role?.value ?? null,
        live: node.properties?.find((p) => p.name === 'live')?.value?.value ?? null,
      };
    } finally {
      await this.send('Runtime.releaseObject', { objectId: result.objectId });
    }
  }

  async cookies() {
    const { cookies } = await this.connection.send('Storage.getCookies', { browserContextId: this.browserContextId });
    return cookies;
  }

  async close() {
    try {
      await this.connection.send('Target.closeTarget', { targetId: this.targetId });
    } catch {
      // Already closed.
    }
    try {
      await this.connection.send('Target.disposeBrowserContext', { browserContextId: this.browserContextId });
    } catch {
      // Disposed with the target.
    }
  }
}
