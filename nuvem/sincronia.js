/* Traduz o estado do app em registros soltos e de volta.
   Cada registro sobe sozinho, só com os campos que mudaram: duas pessoas lançando juntas não se sobrescrevem. */
export const LISTAS = ['clientes', 'pedidos', 'embalagens', 'mov', 'compras', 'materias', 'torras', 'lotes'];

const ordenado = v => Array.isArray(v) ? v.map(ordenado)
  : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, ordenado(v[k])]))
  : v;
/* o banco devolve os campos em outra ordem; aqui o mesmo conteúdo dá sempre o mesmo texto */
const texto = v => JSON.stringify(ordenado(JSON.parse(JSON.stringify(v))));

function registros(S) {
  const m = new Map([['cfg_loja', S.loja], ['cfg_avisos', S.avisos]]);
  for (const l of LISTAS) for (const x of S[l]) m.set(l + '_' + x.id, x);
  return m;
}

/* base: chave -> texto do registro como o banco o conhece */
export function diferencas(S, base) {
  const ops = [], atual = registros(S);
  for (const [chave, x] of atual) {
    const novo = texto(x), velho = base.get(chave);
    if (novo === velho) continue;
    base.set(chave, novo);
    const d = JSON.parse(novo);
    if (velho === undefined) { ops.push({ tipo: 'cria', chave, d }); continue }
    const v = JSON.parse(velho), campos = {}, somas = {}, apaga = [];
    for (const k in d) {
      if (texto(d[k]) === texto(v[k] ?? null) && k in v) continue;
      /* o estoque sobe como soma, para duas baixas ao mesmo tempo contarem as duas */
      if (chave.startsWith('torras_') && k === 'estoque') somas[k] = d[k] - (v[k] || 0);
      else campos[k] = d[k];
    }
    for (const k in v) if (!(k in d)) apaga.push(k);
    ops.push({ tipo: 'muda', chave, campos, somas, apaga });
  }
  for (const chave of [...base.keys()]) if (!atual.has(chave)) { base.delete(chave); ops.push({ tipo: 'apaga', chave }) }
  return ops;
}

/* Troca o conteúdo sem trocar o objeto: uma confirmação aberta na tela continua apontando para o pedido certo. */
function preencher(alvo, d) {
  for (const k in alvo) if (!(k in d)) delete alvo[k];
  Object.assign(alvo, d);
}

/* Aplica um registro vindo do banco. Devolve se algo mudou. */
export function aplicar(S, base, chave, reg) {
  const corte = chave.indexOf('_'), lista = chave.slice(0, corte), id = chave.slice(corte + 1);
  if (lista !== 'cfg' && !LISTAS.includes(lista)) return false;
  if (reg.apagado) {
    if (lista === 'cfg' || !base.delete(chave)) return false;
    const i = S[lista].findIndex(x => x.id === id);
    if (i >= 0) S[lista].splice(i, 1);
    return true;
  }
  if (!reg.d) return false;
  const novo = texto(reg.d);
  if (base.get(chave) === novo) return false;
  base.set(chave, novo);
  const d = JSON.parse(novo);
  if (lista === 'cfg') { preencher(S[id], d); return true }
  const x = S[lista].find(x => x.id === id);
  if (x) preencher(x, d);
  else {
    S[lista].push(d);
    /* os ids começam pela hora de criação: ordenar por eles mantém a ordem de lançamento */
    S[lista].sort((a, b) => a.id < b.id ? -1 : 1);
  }
  return true;
}
