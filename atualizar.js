// Mostra ATUALIZAR quando há versão nova no GitHub. BUILD e REPO são preenchidos na montagem.
(async () => {
  const cap = window.Capacitor;
  if (!cap?.isNativePlatform()) return;
  const { CapacitorUpdater: up, CapacitorHttp: http } = cap.Plugins;
  await up.notifyAppReady(); // sem isso o plugin volta para a versão anterior
  const base = 'https://github.com/__REPO__/releases';
  try {
    const res = await http.get({ url: `${base}/latest/download/version.json?t=${Date.now()}` });
    const { build } = typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
    if (!(build > __BUILD__)) return;
    const b = document.createElement('button');
    b.textContent = '⬇ ATUALIZAR';
    b.style.cssText = 'position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:90;padding:10px 22px;font-weight:bold;background:#5bbf3a;color:#fff;border:3px solid #1b1612;border-radius:10px';
    b.onclick = async () => {
      b.disabled = true; b.textContent = 'BAIXANDO...';
      try {
        const bundle = await up.download({ url: `${base}/download/v${build}/web.zip`, version: `1.0.${build}` });
        await up.set(bundle); // troca e reinicia sozinho
      } catch (e) { b.disabled = false; b.textContent = 'FALHOU, TOQUE DE NOVO'; }
    };
    document.body.append(b);
  } catch (e) { /* sem internet ou sem versão publicada */ }
})();
