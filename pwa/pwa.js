(() => {
  const panel = document.getElementById('pwaPanel');
  if (!panel || !('serviceWorker' in navigator) || !isSecureContext || !/^https?:$/.test(location.protocol)) return;

  const offline = document.getElementById('pwaOffline');
  const status = document.getElementById('pwaStatus');
  const progress = document.getElementById('pwaProgress');
  const install = document.getElementById('pwaInstall');
  const update = document.getElementById('pwaUpdate');
  const worker = navigator.serviceWorker;
  let promptEvent;
  let registration;
  let saving = false;

  function ask(active, type, offset) {
    return new Promise((resolve, reject) => {
      const {port1,port2} = new MessageChannel();
      const timer = setTimeout(() => {
        port1.close();
        reject(Error('保存処理が中断されました。「再試行」で続けられます。'));
      }, 105000);
      port1.onmessage = ({data}) => {
        clearTimeout(timer);
        port1.close();
        if (data.error) reject(Error(data.error));
        else resolve(data);
      };
      active.postMessage({type,offset}, [port2]);
    });
  }

  function showReady() {
    status.textContent = 'オフラインで遊べます。';
    progress.hidden = true;
    offline.hidden = true;
  }

  async function refreshStatus() {
    if (!worker.controller || saving) return;
    try {
      const info = await ask(worker.controller,'offline-status');
      if (saving) return;
      if (info.ready) showReady();
      else {
        status.textContent = 'オフラインで遊ぶには、ゲームデータ約'+Math.ceil(info.bytes/1024/1024)+' MBを保存してください。';
        offline.hidden = false;
      }
    } catch(error) {
      status.textContent = error.message;
    }
  }

  offline.onclick = async () => {
    const active = worker.controller;
    if (!active || saving) return;
    saving = true;
    progress.value = 0;
    progress.hidden = false;
    offline.disabled = true;
    status.textContent = '保存済みのデータを確認中…';
    try {
      let offset = 0;
      while (true) {
        const result = await ask(active,'offline-batch',offset);
        if (result.ready) {
          showReady();
          break;
        }
        if (result.next >= result.total) throw Error('保存を確認できませんでした。再試行してください。');
        offset = result.next;
        progress.max = result.total;
        progress.value = offset;
        status.textContent = 'オフライン用データを保存中 '+offset.toLocaleString()+' / '+result.total.toLocaleString();
      }
    } catch(error) {
      status.textContent = error.message;
      progress.hidden = true;
      offline.textContent = '再試行';
    } finally {
      offline.disabled = false;
      saving = false;
    }
  };

  function checkWaiting() {
    update.hidden = !registration?.waiting || !worker.controller;
  }

  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    promptEvent = event;
    install.hidden = false;
  });
  window.addEventListener('appinstalled', () => { install.hidden = true; });
  install.onclick = async () => {
    if (!promptEvent) return;
    const event = promptEvent;
    promptEvent = undefined;
    install.hidden = true;
    await event.prompt();
  };

  panel.hidden = false;
  worker.addEventListener('controllerchange', () => { checkWaiting(); refreshStatus(); });
  worker.register('./sw.js',{scope:'./',updateViaCache:'none'}).then(result => {
    registration = result;
    checkWaiting();
    const watch = installing => installing?.addEventListener('statechange', () => {
      checkWaiting();
      if (installing.state === 'redundant' && !worker.controller) {
        status.textContent = 'オフライン機能を準備できませんでした。通信できるときにページを開き直してください。';
      }
    });
    watch(result.installing);
    result.addEventListener('updatefound', () => watch(result.installing));
    refreshStatus();
  }).catch(() => {
    status.textContent = 'オフライン機能を準備できませんでした。通信できるときにページを開き直してください。';
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') registration?.update().catch(() => {});
  });
  window.addEventListener('online', () => registration?.update().catch(() => {}));
})();
