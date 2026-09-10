'use strict';

const SAMPLE_INTERVAL_MS = 1000;
const REQUEST_TIMEOUT_MS = 3500;

let running = false;
let timer = null;
let nextTickAt = 0;
let sequence = 0;
const activeRequests = new Map();

function abortActiveRequests() {
  activeRequests.forEach(({ controller, timeout }) => {
    clearTimeout(timeout);
    controller.abort();
  });
  activeRequests.clear();
}

async function probeCloudflare(currentSequence) {
  const controller = new AbortController();
  const started = performance.now();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const requestId = `cloudflare:${currentSequence}`;
  activeRequests.set(requestId, { controller, timeout });

  try {
    const response = await fetch('https://cp.cloudflare.com/cdn-cgi/trace', {
      method: 'GET',
      cache: 'no-store',
      mode: 'cors',
      referrerPolicy: 'no-referrer',
      signal: controller.signal
    });
    const trace = await response.text();
    const ip = trace.match(/(?:^|\n)ip=([^\r\n]+)/)?.[1]?.trim() || '';
    postMessage({
      type: 'sample',
      channel: 'cloudflare',
      sequence: currentSequence,
      latency: Math.max(1, Math.round(performance.now() - started)),
      measuredAt: Date.now(),
      ip
    });
  } catch {
    postMessage({ type: 'failure', channel: 'cloudflare', sequence: currentSequence, measuredAt: Date.now() });
  } finally {
    clearTimeout(timeout);
    activeRequests.delete(requestId);
  }
}

async function probeMainland(currentSequence) {
  const controller = new AbortController();
  const started = performance.now();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const requestId = `mainland:${currentSequence}`;
  activeRequests.set(requestId, { controller, timeout });

  try {
    await fetch('https://connectivitycheck.platform.hicloud.com/generate_204', {
      method: 'HEAD',
      cache: 'no-store',
      mode: 'no-cors',
      referrerPolicy: 'no-referrer',
      signal: controller.signal
    });
    postMessage({
      type: 'sample',
      channel: 'mainland',
      sequence: currentSequence,
      latency: Math.max(1, Math.round(performance.now() - started)),
      measuredAt: Date.now()
    });
  } catch {
    postMessage({ type: 'failure', channel: 'mainland', sequence: currentSequence, measuredAt: Date.now() });
  } finally {
    clearTimeout(timeout);
    activeRequests.delete(requestId);
  }
}

async function probeVisitorIdentity() {
  try {
    const response = await fetch(`visitor-network.php?t=${Date.now()}`, {
      cache: 'no-store',
      credentials: 'same-origin',
      referrerPolicy: 'no-referrer'
    });
    if (!response.ok) return;
    const data = await response.json();
    if (data?.ok && data.ip) postMessage({ type: 'identity', ip: String(data.ip), measuredAt: Date.now() });
  } catch { /* Cloudflare trace still provides a second IP-change path. */ }
}

function probeAll(includeIdentity = false) {
  const currentSequence = ++sequence;
  probeCloudflare(currentSequence);
  probeMainland(currentSequence);
  if (includeIdentity || currentSequence === 1 || currentSequence % 2 === 0) {
    probeVisitorIdentity();
  }
}

function scheduleNextTick() {
  if (!running) return;
  const now = performance.now();
  do { nextTickAt += SAMPLE_INTERVAL_MS; }
  while (nextTickAt <= now);
  timer = setTimeout(tick, Math.max(0, nextTickAt - now));
}

function tick() {
  if (!running) return;
  probeAll();
  scheduleNextTick();
}

function start() {
  if (running) return;
  running = true;
  nextTickAt = performance.now();
  tick();
}

function stop() {
  running = false;
  clearTimeout(timer);
  timer = null;
  abortActiveRequests();
}

self.addEventListener('message', (event) => {
  const message = event.data || {};
  if (message.type === 'probe') {
    probeAll(true);
    return;
  }
  if (message.type === 'start') {
    start();
    return;
  }
  if (message.type === 'stop') stop();
});
