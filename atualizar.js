// Mostra ATUALIZAR quando há versão nova no GitHub. BUILD e REPO são preenchidos na montagem.
(async () => {
  const cap = window.Capacitor;
  if (!cap?.isNativePlatform()) return;
  const { CapacitorUpdater: up, CapacitorHttp: http } = cap.Plugins || {};
  if (!up?.notifyAppReady || !up?.download || !up?.set || !http?.get) return;

  const REPO = '__REPO__';
  const BUILD = __BUILD__;
  const bootPronto = () => {
    const boot = document.getElementById('boot');
    return !!boot && (boot.classList.contains('hidden') || getComputedStyle(boot).display === 'none');
  };

  // Só confirma o bundle depois do boot real. Se o jogo travar, o plugin faz rollback (~10s).
  (async () => {
    if (!bootPronto()) {
      await new Promise((resolve) => {
        const boot = document.getElementById('boot');
        if (!boot) return;
        const concluir = () => {
          if (!bootPronto()) return false;
          obs.disconnect();
          clearInterval(tick);
          resolve();
          return true;
        };
        const obs = new MutationObserver(concluir);
        obs.observe(boot, { attributes: true, attributeFilter: ['class', 'style'] });
        const tick = setInterval(concluir, 50);
        concluir();
      });
    }
    if (bootPronto()) await up.notifyAppReady();
  })().catch(() => {});

  try {
    // A API do GitHub informa o número da versão e o SHA-256 de cada arquivo (o plugin exige).
    const res = await http.get({
      url: `https://api.github.com/repos/${REPO}/releases/latest`,
      headers: { Accept: 'application/vnd.github+json' }
    });
    if (res.status && (res.status < 200 || res.status >= 300)) return;
    const rel = typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
    if (!rel || typeof rel !== 'object' || rel.draft || rel.prerelease) return;
    if (typeof rel.tag_name !== 'string' || !/^v\d+$/.test(rel.tag_name)) return;
    const build = Number(rel.tag_name.slice(1));
    if (!Number.isSafeInteger(build) || !(build > BUILD)) return;
    const zip = (Array.isArray(rel.assets) ? rel.assets : []).find(x => x && x.name === 'web.zip');
    if (!zip) return;
    const url = zip.browser_download_url;
    const prefixo = `https://github.com/${REPO}/releases/download/${rel.tag_name}/`;
    if (typeof url !== 'string' || url !== `${prefixo}web.zip`) return;
    if (typeof zip.digest !== 'string' || !/^sha256:[a-f0-9]{64}$/i.test(zip.digest)) return;
    const checksum = zip.digest.slice(7).toLowerCase();
    if (document.getElementById('otaUpdateBtn')) return;

    const b = document.createElement('button');
    b.id = 'otaUpdateBtn';
    b.textContent = '⬇ ATUALIZAR';
    b.style.cssText = 'position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:999;padding:10px 22px;font-weight:bold;background:#5bbf3a;color:#fff;border:3px solid #1b1612;border-radius:10px';
    let ocupado = false;
    b.onclick = async () => {
      if (ocupado || b.disabled) return;
      ocupado = true;
      b.disabled = true;
      b.textContent = 'BAIXANDO...';
      try {
        const bundle = await up.download({ url, version: `1.0.${build}`, checksum });
        await up.set(bundle); // troca e reinicia sozinho
      } catch (e) {
        ocupado = false;
        b.disabled = false;
        b.textContent = 'FALHOU, TOQUE DE NOVO';
        alert('Erro ao atualizar: ' + (e?.message || e));
      }
    };
    document.body.append(b);
  } catch (e) { /* sem internet ou sem versão publicada */ }
})();
