/* Cópia do estado neste aparelho, para abrir na hora e sem internet. */
const abrir = nome => new Promise((ok, erro) => {
  const r = indexedDB.open(nome, 1);
  r.onupgradeneeded = () => r.result.createObjectStore('g');
  r.onsuccess = () => ok(r.result);
  r.onerror = () => erro(r.error);
});
export function guarda(nome) {
  const banco = abrir(nome);
  const fazer = (modo, f) => banco.then(b => new Promise((ok, erro) => {
    const t = b.transaction('g', modo), r = f(t.objectStore('g'));
    t.oncomplete = () => ok(r.result);
    t.onerror = t.onabort = () => erro(t.error);
  }));
  return {
    ler: () => fazer('readonly', g => g.get('estado')),
    gravar: v => fazer('readwrite', g => g.put(v, 'estado')),
    limpar: () => fazer('readwrite', g => g.clear()),
  };
}
