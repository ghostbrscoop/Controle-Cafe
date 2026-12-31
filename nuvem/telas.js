const capa = html => {
  let el = document.getElementById('capa');
  if (!el) { el = document.createElement('div'); el.id = 'capa'; el.className = 'capa'; document.body.appendChild(el) }
  el.innerHTML = `<div class="capa-cx">${html}</div>`;
  return el;
};
export const tirarCapa = () => document.getElementById('capa')?.remove();
export const carregando = (msg = 'Carregando os dados da loja…') => capa(`<h2>${msg}</h2>`);

export function login({ entrar, esqueci, aviso = '' }) {
  const el = capa(`<h2>Entrar</h2><p>Use o e-mail e a senha que você recebeu.</p>
  <form><label>E-mail<input name="email" type="email" autocomplete="username" required></label>
  <label>Senha<input name="senha" type="password" autocomplete="current-password" required></label>
  <div class="capa-erro" role="alert"></div>
  <button class="btn green" style="width:100%">Entrar</button></form>
  <button type="button" class="capa-link">Esqueci a senha</button>`);
  const f = el.querySelector('form'), erro = el.querySelector('.capa-erro'), botao = f.querySelector('button');
  erro.textContent = aviso;
  f.addEventListener('submit', async e => {
    e.preventDefault(); e.stopPropagation();
    botao.disabled = true; erro.textContent = '';
    const falha = await entrar(f.email.value.trim(), f.senha.value);
    if (falha) { erro.textContent = falha; botao.disabled = false }
  });
  el.querySelector('.capa-link').onclick = async () => {
    if (!f.email.reportValidity()) return;
    erro.textContent = await esqueci(f.email.value.trim());
  };
}

export const primeiraVez = local => new Promise(ok => {
  const el = capa(`<h2>Primeiro acesso da loja</h2><p>O banco online ainda está vazio.${local ? ' Este aparelho já tem dados salvos: quer enviá-los para todos verem?' : ''}</p>
  ${local ? '<button class="btn green" data-r="local" style="width:100%;margin-bottom:8px">Enviar os dados deste aparelho</button>' : ''}
  <button class="btn ${local ? 'ghost' : 'green'}" data-r="zero" style="width:100%">Começar do zero</button>`);
  el.querySelectorAll('[data-r]').forEach(b => b.onclick = () => ok(b.dataset.r));
});
