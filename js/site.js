const API_BASE = 'http://localhost:5000/api';
let _dbCache = null;
let _token = null;

async function apiGet(path) {
  const resp = await fetch(API_BASE + path, {
    headers: _token ? { 'Authorization': 'Bearer ' + _token } : {}
  });
  if (!resp.ok) throw new Error('Erro na API: ' + resp.status);
  return resp.json();
}

async function apiPost(path, body) {
  const resp = await fetch(API_BASE + path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(_token ? { 'Authorization': 'Bearer ' + _token } : {})
    },
    body: JSON.stringify(body || {})
  });
  if (!resp.ok) {
    const err = await resp.json().catch(() => ({}));
    throw new Error(err.erro || 'Erro na API: ' + resp.status);
  }
  return resp.json();
}

async function apiPut(path, body) {
  const resp = await fetch(API_BASE + path, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...(_token ? { 'Authorization': 'Bearer ' + _token } : {})
    },
    body: JSON.stringify(body || {})
  });
  if (!resp.ok) {
    const err = await resp.json().catch(() => ({}));
    throw new Error(err.erro || 'Erro na API: ' + resp.status);
  }
  return resp.json();
}

async function apiDelete(path, body) {
  const resp = await fetch(API_BASE + path, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      ...(_token ? { 'Authorization': 'Bearer ' + _token } : {})
    },
    body: JSON.stringify(body || {})
  });
  if (!resp.ok) {
    const err = await resp.json().catch(() => ({}));
    throw new Error(err.erro || 'Erro na API: ' + resp.status);
  }
  return resp.json();
}

function setToken(token) {
  _token = token;
  if (token) localStorage.setItem('vq_token', token);
  else localStorage.removeItem('vq_token');
}

function getToken() {
  if (_token) return _token;
  _token = localStorage.getItem('vq_token') || null;
  return _token;
}

async function carregarBanco() {
  if (_dbCache) return _dbCache;
  const [ocorrencias, patrocinadores, comercios, eventos, equipe] = await Promise.all([
    apiGet('/ocorrencias'),
    apiGet('/patrocinadores'),
    apiGet('/comercios'),
    apiGet('/eventos'),
    apiGet('/equipe')
  ]);
  _dbCache = {
    sessaoUsuarioId: null,
    usuarios: [],
    ocorrencias: ocorrencias || [],
    patrocinadores: patrocinadores || [],
    comercios: comercios || [],
    eventosSamba: eventos || [],
    equipe: equipe || [],
    acessibilidade: { fontScale: 1, highContrast: false, underlineLinks: false, reduceMotion: false }
  };
  return _dbCache;
}

function getBanco() {
  return _dbCache || carregarBanco();
}

function setBanco(banco) {
  _dbCache = banco;
}

async function getUsuarioLogado() {
  const token = getToken();
  if (!token) return null;
  try {
    const data = await apiGet('/usuario');
    return data.usuario || null;
  } catch {
    return null;
  }
}

async function cadastrarUsuario(nome, bairro, email, senha) {
  const data = await apiPost('/cadastro', { nome, bairro, email, senha });
  setToken(data.token);
  _dbCache = null;
  return data.usuario;
}

async function fazerLogin(email, senha) {
  const data = await apiPost('/login', { email, senha });
  setToken(data.token);
  _dbCache = null;
  return data.usuario;
}

async function sairConta(redirecionarPara = 'login.html') {
  try { await apiPost('/logout', {}); } catch {}
  setToken(null);
  _dbCache = null;
  window.location.href = redirecionarPara;
}

function toggleAccessibilityDropdown(event) {
  event?.stopPropagation();
  const menu = document.getElementById('dropdown-acessibilidade');
  const btn = document.getElementById('btn-acessibilidade-nav');
  if (!menu) return;
  const aberto = !menu.classList.contains('hidden');
  menu.classList.toggle('hidden', aberto);
  btn?.setAttribute('aria-expanded', String(!aberto));
}

document.addEventListener('click', (e) => {
  const wrap = document.getElementById('nav-accessibility-wrap');
  const menu = document.getElementById('dropdown-acessibilidade');
  const btn = document.getElementById('btn-acessibilidade-nav');
  if (wrap && menu && !wrap.contains(e.target)) {
    menu.classList.add('hidden');
    btn?.setAttribute('aria-expanded', 'false');
  }
});

function aplicarAcessibilidade() {
  const db = getBanco();
  const a11y = db.acessibilidade || {};
  const fontScale = Number(a11y.fontScale) || 1;
  const highContrast = Boolean(a11y.highContrast);
  const underlineLinks = Boolean(a11y.underlineLinks);
  const reduceMotion = Boolean(a11y.reduceMotion);

  document.documentElement.style.setProperty('--site-font-scale', String(fontScale));
  document.body?.classList.toggle('high-contrast', highContrast);
  document.body?.classList.toggle('underline-links', underlineLinks);
  document.body?.classList.toggle('reduce-motion', reduceMotion);

  const sync = (btnId, lblId, ativo) => {
    const btn = document.getElementById(btnId);
    const lbl = document.getElementById(lblId);
    btn?.classList.toggle('bg-red-600', ativo);
    btn?.classList.toggle('text-white', ativo);
    btn?.classList.toggle('ativo', ativo);
    if (lbl) lbl.textContent = ativo ? 'ON' : 'OFF';
  };

  sync('toggle-contrast', 'label-contrast', highContrast);
  sync('toggle-underline', 'label-underline', underlineLinks);
  sync('toggle-motion', 'label-motion', reduceMotion);
}

function changeFontScale(delta) {
  const db = getBanco();
  const atual = Number(db.acessibilidade.fontScale) || 1;
  db.acessibilidade.fontScale = Math.min(1.4, Math.max(0.9, Number((atual + delta).toFixed(2))));
  setBanco(db);
  aplicarAcessibilidade();
}

function resetFontScale() {
  const db = getBanco();
  db.acessibilidade.fontScale = 1;
  setBanco(db);
  aplicarAcessibilidade();
}

function toggleA11y(chave) {
  const db = getBanco();
  db.acessibilidade[chave] = !Boolean(db.acessibilidade[chave]);
  setBanco(db);
  aplicarAcessibilidade();
}

function iconeCategoria(cat) {
  const mapa = {
    'Segurança': 'shield-alert',
    'Infraestrutura': 'construction',
    'Iluminação': 'lightbulb',
    'Limpeza': 'trash-2',
    'Enchentes': 'cloud-rain',
    'Animais': 'paw-print',
    'Outro': 'tag'
  };
  return mapa[cat] || 'tag';
}

function badgeSituacao(situacao) {
  if (situacao === 'Resolvida') return 'selo-preto';
  if (situacao === 'Em andamento') return 'selo';
  return 'selo-vermelho';
}

function usuarioPodeExcluirSemCodigo(ocorrencia, logado) {
  if (!logado) return false;

  const mesmoId =
    ocorrencia.usuarioId &&
    logado.id &&
    String(ocorrencia.usuarioId) === String(logado.id);

  const mesmoEmail =
    ocorrencia.autorEmail &&
    logado.email &&
    String(ocorrencia.autorEmail).toLowerCase() ===
      String(logado.email).toLowerCase();

  return Boolean(mesmoId || mesmoEmail);
}

async function excluirOcorrencia(idOcorrencia, onAfterDelete) {
  const db = await getBanco();
  const index = db.ocorrencias.findIndex(
    (o) => String(o.id) === String(idOcorrencia),
  );
  if (index === -1) return false;

  const ocorrencia = db.ocorrencias[index];
  const logado = await getUsuarioLogado();

  if (usuarioPodeExcluirSemCodigo(ocorrencia, logado)) {
    const ok = confirm(
      `Deseja excluir a ocorrência "${ocorrencia.titulo}"?`,
    );
    if (!ok) return false;
  } else {
    const codigoEsperado = String(
      ocorrencia.codigoExclusao || ocorrencia.codigo || "",
    )
      .trim()
      .toUpperCase();

    if (!codigoEsperado) {
      alert(
        "Esta ocorrência não possui código de exclusão. Faça login na conta autora para tentar excluir.",
      );
      return false;
    }

    const codigoDigitado = prompt(
      "Para excluir esta ocorrência, digite o código (ex.: VB-1234):",
    );
    if (codigoDigitado === null) return false;

    if (codigoDigitado.trim().toUpperCase() !== codigoEsperado) {
      alert("Código incorreto. A ocorrência não foi excluída.");
      return false;
    }
  }

  try {
    await apiDelete('/ocorrencias/' + idOcorrencia, { codigo: ocorrencia.codigoExclusao || ocorrencia.codigo });
  } catch (e) {
    alert('Não foi possível excluir: ' + e.message);
    return false;
  }

  _dbCache = null;
  fecharModalOcorrencia();

  if (typeof onAfterDelete === "function") {
    onAfterDelete();
  } else if (typeof renderMural === "function") {
    renderMural();
  } else if (typeof callbackAtualizarModal === "function") {
    callbackAtualizarModal();
  }

  return true;
}

let callbackAtualizarModal = null;

function escFecharModal(event) {
  if (event.key === 'Escape') {
    fecharModalOcorrencia();
  }
}

function fecharModalSeClicarFora(event) {
  if (event.target && event.target.id === 'modal-ocorrencia') {
    fecharModalOcorrencia();
  }
}

async function abrirModalOcorrencia(id, onAfterSave) {
  callbackAtualizarModal = typeof onAfterSave === 'function' ? onAfterSave : null;
  const oc = await apiGet('/ocorrencias/' + id);
  if (!oc) return;

  const modal = document.getElementById('modal-ocorrencia');
  const box = document.getElementById('modal-ocorrencia-box');
  if (!modal || !box) return;

  box.style.position = 'relative';

  const atualizacoes = Array.isArray(oc.atualizacoes) ? oc.atualizacoes : [];

  box.innerHTML = `
    <button
      type="button"
      onclick="fecharModalOcorrencia()"
      aria-label="Fechar ocorrência"
      style="position:absolute; top:12px; right:12px; width:34px; height:34px; display:inline-flex; align-items:center; justify-content:center; font-size:22px; font-weight:800; line-height:1; color:#09090b; background:#ffffff; border:1px solid #09090b; border-radius:3px; cursor:pointer;"
      onmouseover="this.style.background='#dc2626'; this.style.borderColor='#dc2626'; this.style.color='#ffffff';"
      onmouseout="this.style.background='#ffffff'; this.style.borderColor='#09090b'; this.style.color='#09090b';"
    >&times;</button>

    <div style="display:flex; flex-wrap:wrap; gap:8px; margin-bottom:12px; padding-right:42px;">
      ${oc.codigo && oc.anonimo ? `<span class="selo selo-preto">${esc(oc.codigo)}</span>` : ''}
      <span class="selo">${esc(oc.categoria)}</span>
      <span class="selo ${badgeSituacao(oc.situacao)}">${esc(oc.situacao)}</span>
      ${oc.conta_verificada && !oc.anonimo ? `<span class="selo selo-vermelho selo-verificado">Conta verificada</span>` : ''}
    </div>

    <h2 class="titulo" style="font-size:24px;">${esc(oc.titulo)}</h2>
    <p class="subtitulo" style="font-size:12px; font-weight:700;">${esc(oc.local)} · ${oc.anonimo ? 'Anônimo' : 'Por ' + esc(oc.autor)}</p>
    ${oc.imagem ? `<img src="${escAttr(oc.imagem)}" alt="${escAttr(oc.titulo)}" style="margin-top:16px; width:100%; max-height:260px; object-fit:cover; border:1px solid #d4d4d8;" />` : ''}
    <p class="subtitulo" style="font-size:14px; color:#27272a; margin-top:14px;">${esc(oc.descricao)}</p>

    <div style="margin-top:16px; display:flex; justify-content:flex-end;">
      <button
        type="button"
        onclick="excluirOcorrencia('${escAttr(oc.id)}', callbackAtualizarModal)"
        class="btn-excluir-card"
      >
        Excluir ocorrência
      </button>
    </div>

    <div style="margin-top:20px; padding-top:16px; border-top:1px solid #e4e4e7;">
      <h3 class="titulo" style="font-size:16px; text-transform:uppercase; margin-bottom:12px;">Atualizações (${atualizacoes.length})</h3>
      <div style="display:grid; gap:8px; max-height:190px; overflow-y:auto; margin-bottom:16px;">
        ${atualizacoes.length === 0
          ? `<p class="subtitulo" style="font-size:12px;">Ainda não há atualizações neste registro.</p>`
          : atualizacoes.map(a => `
            <div style="background:#fafafa; border:1px solid #e4e4e7; padding:12px; font-size:13px;">
              <div style="display:flex; justify-content:space-between; font-size:12px; font-weight:700; color:#52525b; margin-bottom:4px;">
                <span>${esc(a.autor)}</span>
                <span>${esc(a.data)}</span>
              </div>
              <p style="margin:0; color:#18181b;">${esc(a.texto)}</p>
            </div>
          `).join('')}
      </div>

      <form onsubmit="salvarAtualizacaoModal(event, '${escAttr(oc.id)}')" class="form-box" style="margin-top:0; background:#fafafa;">
        <p class="kicker" style="color:#09090b;">Atualizar andamento ou situação</p>
        <div class="linha-2" style="margin-bottom:12px;">
          <input name="autor" placeholder="Seu nome (opcional)" />
          <select name="situacao">
            ${SITUACOES.map(s => `<option value="${escAttr(s)}" ${oc.situacao === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}
          </select>
        </div>
        <div class="campo-grupo">
          <textarea name="texto" rows="2" required placeholder="O que aconteceu ou mudou nesse caso?"></textarea>
        </div>
        <button type="submit" class="btn btn-vermelho">Salvar atualização</button>
      </form>
    </div>

    <div style="margin-top:20px; padding-top:16px; border-top:1px solid #e4e4e7;">
      <h3 class="titulo" style="font-size:16px; text-transform:uppercase; margin-bottom:12px;">Comentários</h3>
      <div id="comentarios-${oc.id}" style="display:grid; gap:8px; margin-bottom:12px;">
        ${renderComentarios(oc.comentarios)}
      </div>
      <form onsubmit="adicionarComentarioModal(event, '${escAttr(oc.id)}')" class="form-box" style="margin-top:0; background:#fafafa;">
        <p class="kicker" style="color:#09090b;">Deixe um comentário</p>
        <div class="campo-grupo">
          <input name="autor" placeholder="Seu nome (opcional)" />
        </div>
        <div class="campo-grupo">
          <textarea name="texto" rows="2" required placeholder="Escreva seu comentário..."></textarea>
        </div>
        <button type="submit" class="btn btn-vermelho">Enviar comentário</button>
      </form>
    </div>
  `;

  modal.onclick = fecharModalSeClicarFora;
  modal.classList.remove('hidden');
  modal.style.display = 'flex';
  document.addEventListener('keydown', escFecharModal);
  if (window.lucide) lucide.createIcons();
}

function fecharModalOcorrencia() {
  const modal = document.getElementById('modal-ocorrencia');
  if (!modal) return;
  modal.classList.add('hidden');
  modal.style.display = 'none';
  document.removeEventListener('keydown', escFecharModal);
}

async function salvarAtualizacaoModal(e, id) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const texto = (fd.get('texto') || '').toString().trim();
  if (!texto) return;

  const situacao = fd.get('situacao').toString();
  const autor = (fd.get('autor') || '').toString().trim();

  try {
    await apiPut('/ocorrencias/' + id, { situacao, texto, autor });
  } catch (err) {
    alert('Não foi possível atualizar: ' + err.message);
    return;
  }

  _dbCache = null;
  abrirModalOcorrencia(id, callbackAtualizarModal);
  if (typeof callbackAtualizarModal === 'function') callbackAtualizarModal();
}

function renderComentarios(comentarios) {
  const lista = Array.isArray(comentarios) ? comentarios : [];
  if (lista.length === 0) {
    return `<p class="subtitulo" style="font-size:12px; color:#52525b;">Nenhum comentário ainda. Seja o primeiro a comentar.</p>`;
  }
  return lista
    .map(
      (c) => `
      <div style="background:#fafafa; border:1px solid #e4e4e7; padding:10px 12px; font-size:13px;">
        <div style="display:flex; justify-content:space-between; font-size:12px; font-weight:700; color:#52525b; margin-bottom:4px;">
          <span>${esc(c.autor)}</span>
          <span>${esc(c.data)}</span>
        </div>
        <p style="margin:0; color:#18181b;">${esc(c.texto)}</p>
      </div>
    `,
    )
    .join('');
}

async function adicionarComentarioModal(e, id) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const texto = (fd.get('texto') || '').toString().trim();
  if (!texto) return;
  const autor = (fd.get('autor') || '').toString().trim() || 'Morador(a)';

  try {
    await apiPost('/ocorrencias/' + id + '/comentarios', { autor, texto });
  } catch (err) {
    alert('Não foi possível comentar: ' + err.message);
    return;
  }

  _dbCache = null;
  abrirModalOcorrencia(id, callbackAtualizarModal);
  e.target.reset();
}

function esc(v) {
  return String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escAttr(v) {
  return esc(v).replace(/'/g, '&#39;');
}

aplicarAcessibilidade();
if (window.lucide) lucide.createIcons();