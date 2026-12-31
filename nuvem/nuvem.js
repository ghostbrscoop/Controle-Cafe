import { initializeApp } from 'firebase/app';
import { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, onAuthStateChanged, signInWithEmailAndPassword, sendPasswordResetEmail, signOut } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, collection, doc, query, where, onSnapshot, writeBatch, serverTimestamp, increment, deleteField, Timestamp, waitForPendingWrites, terminate, clearIndexedDbPersistence } from 'firebase/firestore';
import { diferencas, aplicar } from './sincronia.js';
import { guarda } from './guarda.js';
import { login, carregando, primeiraVez, tirarCapa } from './telas.js';

/* Estes dados identificam o projeto e podem ser públicos: quem protege o banco são as regras (regras.txt). */
const PROJETO = {
  apiKey: 'AIzaSyDzvQnK-5fFF7Id-iT77drgEnAu9ZVq7Eg',
  authDomain: 'controle-cafe.firebaseapp.com',
  projectId: 'controle-cafe',
  appId: '1:777726497983:web:40b67a199443793e53a20a',
};
const LOTE = 400;
/* relê os últimos minutos a cada abertura, por folga entre os relógios do servidor */
const FOLGA_MS = 120000;

const ERROS = {
  'auth/invalid-credential': 'E-mail ou senha não conferem.',
  'auth/user-disabled': 'Este acesso foi desativado.',
  'auth/too-many-requests': 'Muitas tentativas. Espere alguns minutos.',
  'auth/network-request-failed': 'Sem internet. O primeiro acesso precisa de conexão.',
};
const explica = e => ERROS[e.code] || 'Não deu certo agora. Tente de novo.';

/* ponte: { pegar, adotar, vazio, mudou, sinal, avisar, dadosLocais } */
function iniciar(ponte, loja) {
  const app = initializeApp(PROJETO, loja);
  const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
  const db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
  const dados = collection(db, 'lojas', loja, 'dados');
  const copia = guarda('cafe-' + loja);
  let base = new Map(), ultimo = 0, aberto = false, parar = null, pendentes = 0, relogio = 0, avisoLogin = '';

  const gravarCopia = () => { clearTimeout(relogio); relogio = 0; return copia.gravar({ S: ponte.pegar(), base: [...base], ultimo }).catch(() => ponte.avisar('Memória do aparelho cheia')) };
  /* espera um instante: a fila de envio do banco grava primeiro */
  const agendarCopia = () => { clearTimeout(relogio); relogio = setTimeout(gravarCopia, 300) };
  addEventListener('pagehide', () => { if (relogio) gravarCopia() });

  async function recomecar(msg) {
    aberto = false; parar?.(); clearTimeout(relogio);
    await copia.limpar(); alert(msg); location.reload();
  }

  function enviar() {
    if (!aberto) return;
    const ops = diferencas(ponte.pegar(), base);
    for (let i = 0; i < ops.length; i += LOTE) {
      const lote = writeBatch(db);
      for (const op of ops.slice(i, i + LOTE)) {
        const ref = doc(dados, op.chave), mod = serverTimestamp();
        if (op.tipo === 'cria') lote.set(ref, { d: op.d, mod });
        else if (op.tipo === 'apaga') lote.set(ref, { apagado: true, mod });
        else {
          const d = { ...op.campos };
          for (const k in op.somas) d[k] = increment(op.somas[k]);
          for (const k of op.apaga) d[k] = deleteField();
          lote.set(ref, { d, mod }, { merge: true });
        }
      }
      pendentes++;
      lote.commit().then(() => { pendentes--; ponte.sinal() }, () => recomecar('Uma alteração não foi aceita pelo banco. O app vai recarregar os dados salvos.'));
    }
    if (ops.length) { agendarCopia(); ponte.sinal() }
  }

  function abrir() { aberto = true; tirarCapa(); ponte.mudou() }

  function ouvir() {
    const q = query(dados, where('mod', '>', Timestamp.fromMillis(Math.max(0, ultimo - FOLGA_MS))));
    parar = onSnapshot(q, { includeMetadataChanges: true }, async snap => {
      let mudou = false;
      for (const c of snap.docChanges({ includeMetadataChanges: true })) {
        /* o que ainda está subindo já está na tela; volta aqui completo quando o banco confirmar */
        if (c.type === 'removed' || c.doc.metadata.hasPendingWrites) continue;
        const reg = c.doc.data();
        ultimo = Math.max(ultimo, reg.mod.toMillis());
        if (aplicar(ponte.pegar(), base, c.doc.id, reg)) mudou = true;
      }
      if (mudou) agendarCopia();
      if (aberto) { if (mudou) ponte.mudou(); return }
      if (snap.metadata.fromCache) return;
      if (base.has('cfg_loja')) return abrir();
      parar();
      const local = ponte.dadosLocais();
      ponte.adotar(await primeiraVez(!!local) === 'local' ? local : ponte.vazio());
      abrir(); enviar(); ouvir();
    }, e => {
      if (e.code !== 'permission-denied') { ponte.avisar('Sem contato com o banco'); return }
      avisoLogin = 'Este e-mail não tem acesso à loja.';
      sair(true);
    });
  }

  async function sair(forcado = false) {
    if (!forcado && pendentes) {
      const subiu = await Promise.race([waitForPendingWrites(db).then(() => true), new Promise(ok => setTimeout(ok, 3000))]);
      if (!subiu) { ponte.avisar('Ainda há dados para enviar. Conecte à internet antes de sair.'); return }
    }
    aberto = false; parar?.(); clearTimeout(relogio);
    if (avisoLogin) sessionStorage.setItem('aviso-login', avisoLogin);
    await copia.limpar(); await signOut(auth);
    /* tira os clientes deste aparelho */
    await terminate(db); await clearIndexedDbPersistence(db).catch(() => {});
    location.reload();
  }

  onAuthStateChanged(auth, async u => {
    if (!u) {
      const aviso = sessionStorage.getItem('aviso-login') || ''; sessionStorage.removeItem('aviso-login');
      return login({
        aviso,
        entrar: (email, senha) => signInWithEmailAndPassword(auth, email, senha).then(() => '', explica),
        esqueci: email => sendPasswordResetEmail(auth, email).then(() => 'Se o e-mail tiver acesso, chegou uma mensagem para criar outra senha.', explica),
      });
    }
    carregando();
    const g = await copia.ler().catch(() => null);
    if (g) { ponte.adotar(g.S); base = new Map(g.base); ultimo = g.ultimo; abrir() }
    else ponte.adotar(ponte.vazio(true));
    ouvir();
  });

  return { enviar, sair: () => sair(), email: () => auth.currentUser?.email || '', pendentes: () => pendentes };
}

window.Nuvem = { iniciar };
