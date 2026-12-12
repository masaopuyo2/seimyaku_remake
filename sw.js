/* Cache the published release under this game's scope. */
importScripts('./pwa/offline-assets.js');

const scope = new URL(self.registration.scope);
const prefix = 'seimyaku2:' + scope.pathname + ':';
const cacheName = prefix + OFFLINE_RELEASE;
const readyKey = new URL('pwa/offline-ready', scope).href;
const catalogKey = new URL('pwa/cache-catalog', scope).href;
const resources = new Map(OFFLINE_ASSETS.map(([path, hash]) => [new URL(path, scope).href, hash]));
const entry = new URL('index.html', scope).href;
const isCode = url => /\.(?:html|js|css|webmanifest)$/.test(new URL(url).pathname);
const shell = [...resources.keys()].filter(url=>isCode(url) || /\/pwa\/icon-(192|512)\.png$/.test(url));

async function fetchFile(url) {
  const response = await fetch(url, {cache:'reload', signal:AbortSignal.timeout(15000)});
  if (!response.ok || response.status !== 200 || response.redirected) throw Error('取得できません');
  let bytes = await response.clone().arrayBuffer();
  // Windows Git checkouts may use CRLF, while Pages serves the committed LF text.
  if (/\.(html|js|css|webmanifest|txt)$/.test(new URL(url).pathname)) {
    const text = new TextDecoder('utf-8',{ignoreBOM:true}).decode(bytes);
    bytes = new TextEncoder().encode(text.replace(/\r\n/g,'\n'));
  }
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  const hex = Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
  if (hex !== resources.get(url)) throw Error('公開版のファイルが揃っていません');
  return response;
}

async function loadFile(cache, url, previous) {
  const cached = await cache.match(url);
  if (cached) return cached;
  const candidate = previous?.hashes.get(url) === resources.get(url) ? await previous.cache.match(url) : null;
  const response = candidate ?? await fetchFile(url);
  await cache.put(url, response.clone());
  return response;
}

async function previousOfflineCache() {
  for (const name of await caches.keys()) {
    if (!name.startsWith(prefix) || name === cacheName) continue;
    const cache = await caches.open(name);
    const catalog = await cache.match(catalogKey);
    if (!catalog || !await cache.match(readyKey)) continue;
    const hashes = new Map((await catalog.json()).map(([path,hash])=>[new URL(path,scope).href,hash]));
    return {cache,hashes};
  }
  return null;
}

async function fill(cache, urls, previous) {
  for (let start=0; start<urls.length; start+=6) {
    const batch = await Promise.allSettled(urls.slice(start,start+6).map(url=>loadFile(cache,url,previous)));
    const failed = batch.find(result=>result.status==='rejected');
    if (failed) throw failed.reason;
  }
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    const previous = await previousOfflineCache();
    // Commit a worker only after its entire executable shell matches its release.
    await fill(cache, shell, previous);
    await cache.put(catalogKey,new Response(JSON.stringify(OFFLINE_ASSETS)));
    if (previous) {
      // An offline-ready installation stays offline-ready through updates.
      await fill(cache,[...resources.keys()],previous);
      await cache.put(readyKey,new Response(OFFLINE_RELEASE));
    }
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(prefix) && name !== cacheName) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

async function audioRange(response, range) {
  const request = /^bytes=(\d*)-(\d*)$/i.exec(range);
  if (!request || (!request[1] && !request[2])) return response;
  const bytes = await response.arrayBuffer();
  const length = bytes.byteLength;
  const start = request[1] ? Number(request[1]) : Math.max(0, length - Number(request[2]));
  const end = request[1] && request[2] ? Math.min(length - 1, Number(request[2])) : length - 1;
  const headers = new Headers({
    'Accept-Ranges':'bytes',
    'Content-Type':response.headers.get('Content-Type') || 'audio/ogg',
    'Content-Range':start <= end ? `bytes ${start}-${end}/${length}` : 'bytes */' + length
  });
  if (start > end) return new Response(null, {status:416,headers});
  headers.set('Content-Length', String(end-start+1));
  return new Response(bytes.slice(start,end+1), {status:206,headers});
}

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  url.search = '';
  const key = url.pathname === scope.pathname ? entry : url.href;
  if (!resources.has(key)) return;
  event.respondWith((async () => {
    let response;
    try {
      response = await loadFile(await caches.open(cacheName), key);
    } catch {
      if(isCode(key))return new Response('公開版を確認できません。通信状態を確認し、ゲームを開き直してください。',
        {status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
      // Optional images and audio can still load during cache storage errors.
      return fetch(event.request);
    }
    const range = event.request.headers.get('Range');
    return range && /\.(opus|ogg|mp3|wav)$/.test(url.pathname) ? audioRange(response,range) : response;
  })());
});

// The marker also remembers that this installation opted into offline updates.
// Keep it across a partial eviction, but never treat it as proof of completeness.
async function hasAllResources(cache) {
  const cached = new Set((await cache.keys()).map(request => request.url));
  for (const url of resources.keys()) if (!cached.has(url)) return false;
  return true;
}

async function prepare(cache, offset) {
  const urls = [...resources.keys()];
  if (!Number.isInteger(offset) || offset < 0 || offset >= urls.length) throw Error('保存位置が無効です');
  const end = Math.min(offset + 36, urls.length);
  await fill(cache,urls.slice(offset,end));
  const ready = end === urls.length && await hasAllResources(cache);
  if (ready) await cache.put(readyKey,new Response(OFFLINE_RELEASE));
  return {next:end, total:urls.length, ready};
}

self.addEventListener('message', event => {
  const port = event.ports[0];
  if (!port) return;
  event.waitUntil((async () => {
    try {
      const cache = await caches.open(cacheName);
      if (event.data?.type === 'offline-status') {
        const ready = !!await cache.match(readyKey) && await hasAllResources(cache);
        port.postMessage({ready,total:resources.size,bytes:OFFLINE_BYTES});
      } else if (event.data?.type === 'offline-batch') {
        port.postMessage(await prepare(cache,event.data.offset));
      }
    } catch(error) {
      port.postMessage({
        error:error?.name === 'QuotaExceededError' ? '保存容量が足りません。空き容量を確保してから再試行してください。'
          : '保存が中断されました。通信が安定したら再試行してください。保存済みのデータは使えます。'
      });
    }
  })());
});
