// Mostra ATUALIZAR quando há versão nova no GitHub. BUILD e REPO são preenchidos na montagem.
(async () => {
  const cap = window.Capacitor;
  if (!cap?.isNativePlatform()) return;
  const { CapacitorUpdater: up, CapacitorHttp: http } = cap.Plugins;
  await up.notifyAppReady(); // sem isso o plugin volta para a versão anterior
  try {
    // A API do GitHub informa o número da versão e o SHA-256 de cada arquivo (o plugin exige).
    const res = await http.get({ url: 'https://api.github.com/repos/__REPO__/releases/latest', headers: { Accept: 'application/vnd.github+json' } });
    const rel = typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
    const build = Number(String(rel.tag_name).slice(1));
    const zip = (rel.assets || []).find(x => x.name === 'web.zip');
    if (!(build > __BUILD__) || !zip?.digest) return;
    const b = document.createElement('button');
    b.textContent = '⬇ ATUALIZAR';
    b.style.cssText = 'position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:90;padding:10px 22px;font-weight:bold;background:#5bbf3a;color:#fff;border:3px solid #1b1612;border-radius:10px';
    b.onclick = async () => {
      b.disabled = true; b.textContent = 'BAIXANDO...';
      try {
        const bundle = await up.download({ url: zip.browser_download_url, version: `1.0.${build}`, checksum: zip.digest.replace('sha256:', '') });
        await up.set(bundle); // troca e reinicia sozinho
      } catch (e) { b.disabled = false; b.textContent = 'FALHOU, TOQUE DE NOVO'; alert('Erro ao atualizar: ' + (e?.message || e)); }
    };
    document.body.append(b);
  } catch (e) { /* sem internet ou sem versão publicada */ }
})();
