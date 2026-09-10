'use strict';

let activeRun = null;

function delay(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function flushBytes(run) {
  if (!run || run.pendingBytes <= 0) return;
  const bytes = run.pendingBytes;
  run.pendingBytes = 0;
  self.postMessage({ type: 'bytes', generation: run.generation, nodeId: run.nodeId, bytes });
}

function stopActiveRun() {
  const run = activeRun;
  if (!run) return;
  run.active = false;
  run.controllers.forEach((controller) => controller.abort());
  run.controllers.clear();
  clearInterval(run.flushTimer);
  flushBytes(run);
  activeRun = null;
}

async function downloadStream(run, localIndex) {
  const globalIndex = run.streamOffset + localIndex;
  let retry = 0;
  let cycle = 0;
  await delay((globalIndex % 16) * 18);

  while (run.active && activeRun === run) {
    const url = run.urls[(globalIndex + cycle) % run.urls.length];
    cycle += 1;
    const controller = new AbortController();
    run.controllers.set(globalIndex, controller);
    let reader = null;
    try {
      const startedAt = performance.now();
      const response = await fetch(url, {
        method: 'GET',
        mode: 'cors',
        cache: 'no-store',
        redirect: 'follow',
        referrerPolicy: 'no-referrer',
        signal: controller.signal
      });
      if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}`);
      reader = response.body.getReader();
      let firstChunk = true;
      let received = 0;
      const throttleStarted = performance.now();
      while (run.active && activeRun === run && !controller.signal.aborted) {
        const chunk = await reader.read();
        if (chunk.done) break;
        if (firstChunk) {
          firstChunk = false;
          self.postMessage({
            type: 'firstByte', generation: run.generation, nodeId: run.nodeId,
            latency: Math.max(1, Math.round(performance.now() - startedAt))
          });
        }
        const bytes = chunk.value && chunk.value.byteLength ? chunk.value.byteLength : 0;
        if (bytes > 0) {
          run.pendingBytes += bytes;
          received += bytes;
          if (run.speedLimit > 0) {
            const streamBytesPerSecond = (run.speedLimit * 1e6 / 8) / Math.max(1, run.totalThreads);
            const expectedMs = received / streamBytesPerSecond * 1000;
            const actualMs = performance.now() - throttleStarted;
            if (expectedMs > actualMs + 10) await delay(Math.min(250, expectedMs - actualMs));
          }
        }
      }
      if (reader) await reader.cancel().catch(() => {});
      retry = 0;
      await delay((globalIndex * 13 + cycle * 17) % 37);
    } catch (error) {
      if (!run.active || activeRun !== run || controller.signal.aborted) return;
      retry += 1;
      self.postMessage({
        type: 'failure', generation: run.generation, nodeId: run.nodeId,
        error: error && error.message ? error.message : '下载失败'
      });
      if (!run.autoRetry && retry >= 3) return;
      await delay(Math.min(4000, 450 * (2 ** Math.min(retry, 3))));
    } finally {
      run.controllers.delete(globalIndex);
    }
  }
}

self.addEventListener('message', (event) => {
  const message = event.data || {};
  if (message.type === 'stop') {
    stopActiveRun();
    return;
  }
  if (message.type !== 'start') return;

  stopActiveRun();
  const urls = Array.isArray(message.urls) ? message.urls.filter((url) => typeof url === 'string' && /^https?:\/\//i.test(url)) : [];
  const streamCount = Math.max(1, Math.min(64, Math.floor(Number(message.streamCount) || 1)));
  if (!urls.length) {
    self.postMessage({ type: 'failure', generation: message.generation, nodeId: message.nodeId, error: '节点地址无效' });
    return;
  }

  const run = {
    active: true,
    generation: Number(message.generation) || 0,
    nodeId: String(message.nodeId || ''),
    urls,
    streamCount,
    streamOffset: Math.max(0, Math.floor(Number(message.streamOffset) || 0)),
    totalThreads: Math.max(1, Math.min(64, Math.floor(Number(message.totalThreads) || streamCount))),
    speedLimit: Math.max(0, Number(message.speedLimit) || 0),
    autoRetry: message.autoRetry !== false,
    pendingBytes: 0,
    controllers: new Map(),
    flushTimer: null
  };
  activeRun = run;
  run.flushTimer = setInterval(() => flushBytes(run), 50);
  for (let index = 0; index < run.streamCount; index += 1) {
    downloadStream(run, index).catch((error) => {
      if (!run.active || activeRun !== run) return;
      self.postMessage({
        type: 'failure', generation: run.generation, nodeId: run.nodeId,
        error: error && error.message ? error.message : '下载引擎异常'
      });
    });
  }
});
