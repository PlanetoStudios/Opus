// Service worker do Opus Gênese: faz o jogo abrir sem internet.
// Mudou algum arquivo do jogo? Aumente o número da versão abaixo.
const VERSAO = 'opus-genese-v2';
const ARQUIVOS = [
  './',
  './index.html',
  './manifest.json',
  './lilita-one.woff2',
  './nunito.woff2',
  './favicon-32.png',
  './apple-touch-icon.png',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-192.png',
  './icon-maskable-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(VERSAO)
      // Um arquivo que falte não impede os outros de serem guardados.
      .then(c => Promise.all(ARQUIVOS.map(a =>
        c.add(new Request(a, { cache: 'reload' })).catch(() => console.warn('Não encontrado:', a)))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k.startsWith('opus-genese-') && k !== VERSAO).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;

  // Página: tenta a internet primeiro, para pegar atualizações. Sem rede, usa a cópia salva.
  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request)
        .then(r => {
          if (!r.ok) throw new Error(r.status);
          const copia = r.clone();
          e.waitUntil(caches.open(VERSAO).then(c => c.put('./index.html', copia)));
          return r;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Ícones, fontes e manifest: usa a cópia salva primeiro.
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
