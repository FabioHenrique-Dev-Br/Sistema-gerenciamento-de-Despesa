const API_URL = '/api';

const alertaEl = document.getElementById('alerta');
const authSection = document.getElementById('auth-section');
const dashboardSection = document.getElementById('dashboard-section');
const userGreeting = document.getElementById('user-greeting');
const userAvatar = document.getElementById('user-avatar');

const filtroMes = document.getElementById('filtro-mes');
const filtroTipo = document.getElementById('filtro-tipo');
const filtroCategoria = document.getElementById('filtro-categoria');

const hoje = new Date();
filtroMes.value = hoje.toISOString().slice(0, 7);
document.getElementById('lancamento-data').value = hoje.toISOString().slice(0, 10);

// Alternância de Abas (Entrar / Criar Conta) na tela de Login
const authTabs = document.querySelectorAll('.auth-tab');
const formLogin = document.getElementById('form-login');
const formCadastro = document.getElementById('form-cadastro');

function ativarAbaAuth(targetId) {
  authTabs.forEach((tab) => {
    tab.classList.toggle('active', tab.dataset.target === targetId);
  });
  formLogin.classList.toggle('hidden', targetId !== 'form-login');
  formCadastro.classList.toggle('hidden', targetId !== 'form-cadastro');
}

authTabs.forEach((tab) => {
  tab.addEventListener('click', () => ativarAbaAuth(tab.dataset.target));
});

function mostrarAlerta(mensagem, tipo = 'sucesso') {
  alertaEl.textContent = mensagem;
  alertaEl.className = `toast ${tipo}`;
  setTimeout(() => alertaEl.classList.add('hidden'), 4200);
}

function formatarMoeda(valor) {
  return Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function getToken() {
  return localStorage.getItem('token');
}

function getUsuario() {
  const raw = localStorage.getItem('usuario');
  return raw ? JSON.parse(raw) : null;
}

function sair() {
  localStorage.removeItem('token');
  localStorage.removeItem('usuario');
  atualizarInterface();
}

async function fetchAutenticado(endpoint, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
    ...(options.headers || {})
  };

  const response = await fetch(`${API_URL}${endpoint}`, { ...options, headers });

  if (response.status === 401 || response.status === 403) {
    sair();
    mostrarAlerta('Sessão expirada. Faça login novamente.', 'erro');
    throw new Error('Não autorizado');
  }

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.erro || 'Erro na requisição.');
  }

  return data;
}

function atualizarInterface() {
  const token = getToken();
  const usuario = getUsuario();

  if (token && usuario) {
    authSection.classList.add('hidden');
    dashboardSection.classList.remove('hidden');
    userGreeting.textContent = usuario.nome;
    userAvatar.textContent = usuario.nome.charAt(0).toUpperCase();
    carregarDados();
  } else {
    authSection.classList.remove('hidden');
    dashboardSection.classList.add('hidden');
  }
}

// Cadastro
formCadastro.addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const res = await fetch(`${API_URL}/cadastro`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nome: document.getElementById('cad-nome').value,
        email: document.getElementById('cad-email').value,
        senha: document.getElementById('cad-senha').value
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.erro);

    const emailCadastrado = document.getElementById('cad-email').value;
    e.target.reset();
    ativarAbaAuth('form-login');
    document.getElementById('login-email').value = emailCadastrado;
    mostrarAlerta('Conta criada com sucesso! Entre com sua senha.', 'sucesso');
  } catch (err) {
    mostrarAlerta(err.message, 'erro');
  }
});

// Login
formLogin.addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const res = await fetch(`${API_URL}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: document.getElementById('login-email').value,
        senha: document.getElementById('login-senha').value
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.erro);

    localStorage.setItem('token', data.token);
    localStorage.setItem('usuario', JSON.stringify(data.usuario));
    e.target.reset();
    atualizarInterface();
    mostrarAlerta(`Bem-vindo(a), ${data.usuario.nome}!`, 'sucesso');
  } catch (err) {
    mostrarAlerta(err.message, 'erro');
  }
});

document.getElementById('btn-logout').addEventListener('click', () => {
  sair();
  mostrarAlerta('Sessão encerrada com segurança.', 'sucesso');
});

async function carregarDados() {
  const params = new URLSearchParams();
  if (filtroMes.value) params.append('mes', filtroMes.value);
  if (filtroTipo.value) params.append('tipo', filtroTipo.value);
  if (filtroCategoria.value.trim()) params.append('categoria', filtroCategoria.value.trim());

  const resumoParams = new URLSearchParams();
  if (filtroMes.value) resumoParams.append('mes', filtroMes.value);

  try {
    const [lista, resumo] = await Promise.all([
      fetchAutenticado(`/lancamentos?${params.toString()}`),
      fetchAutenticado(`/lancamentos/resumo?${resumoParams.toString()}`)
    ]);

    renderizarResumo(resumo);
    renderizarTabela(lista);
  } catch (err) {
    if (err.message !== 'Não autorizado') {
      mostrarAlerta(err.message, 'erro');
    }
  }
}

function renderizarResumo(resumo) {
  document.getElementById('resumo-proventos').textContent = formatarMoeda(resumo.totalProventos);
  document.getElementById('resumo-despesas').textContent = formatarMoeda(resumo.totalDespesas);
  document.getElementById('resumo-contador').textContent =
    `${resumo.quantidadeRegistros} ${resumo.quantidadeRegistros === 1 ? 'lançamento' : 'lançamentos'} no período`;

  const saldoEl = document.getElementById('resumo-saldo');
  saldoEl.textContent = formatarMoeda(resumo.saldo);
  saldoEl.className = resumo.saldo < 0 ? 'valor-negativo' : 'valor-positivo';
}

function renderizarTabela(lista) {
  const tbody = document.getElementById('lista-lancamentos');
  tbody.innerHTML = '';

  if (lista.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" style="text-align:center; padding: 32px; color: #64748b;">
          Nenhum lançamento encontrado para os filtros selecionados.
        </td>
      </tr>`;
    return;
  }

  lista.forEach((item) => {
    const tr = document.createElement('tr');
    const dataFormatada = item.data.split('-').reverse().join('/');
    const sinal = item.tipo === 'despesa' ? '- ' : '+ ';
    const classeValor = item.tipo === 'despesa' ? 'valor-negativo' : 'valor-positivo';

    tr.innerHTML = `
      <td>${dataFormatada}</td>
      <td><strong>${item.descricao}</strong></td>
      <td>${item.categoria}</td>
      <td><span class="badge ${item.tipo}">${item.tipo}</span></td>
      <td class="text-right ${classeValor}"><strong>${sinal}${formatarMoeda(item.valor)}</strong></td>
      <td class="text-right">
        <div class="action-group">
          <button class="btn-icon edit" title="Editar">Editar</button>
          <button class="btn-icon delete" title="Excluir">Excluir</button>
        </div>
      </td>
    `;

    tr.querySelector('.edit').addEventListener('click', () => prepararEdicao(item));
    tr.querySelector('.delete').addEventListener('click', () => excluirLancamento(item.id, item.descricao));
    tbody.appendChild(tr);
  });
}

document.getElementById('form-lancamento').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('lancamento-id').value;

  const payload = {
    descricao: document.getElementById('lancamento-descricao').value,
    tipo: document.getElementById('lancamento-tipo').value,
    valor: Number(document.getElementById('lancamento-valor').value),
    categoria: document.getElementById('lancamento-categoria').value,
    data: document.getElementById('lancamento-data').value
  };

  try {
    if (id) {
      await fetchAutenticado(`/lancamentos/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload)
      });
      mostrarAlerta('Lançamento atualizado com sucesso!', 'sucesso');
    } else {
      await fetchAutenticado('/lancamentos', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      mostrarAlerta('Lançamento registrado com sucesso!', 'sucesso');
    }

    cancelarEdicao();
    carregarDados();
  } catch (err) {
    mostrarAlerta(err.message, 'erro');
  }
});

function prepararEdicao(item) {
  document.getElementById('form-titulo').textContent = `Editando #${item.id}`;
  document.getElementById('lancamento-id').value = item.id;
  document.getElementById('lancamento-descricao').value = item.descricao;
  document.getElementById('lancamento-tipo').value = item.tipo;
  document.getElementById('lancamento-valor').value = item.valor;
  document.getElementById('lancamento-categoria').value = item.categoria;
  document.getElementById('lancamento-data').value = item.data;
  document.getElementById('btn-salvar').textContent = 'Atualizar Lançamento';
  document.getElementById('btn-cancelar-edicao').classList.remove('hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function cancelarEdicao() {
  document.getElementById('form-titulo').textContent = 'Novo Lançamento';
  document.getElementById('form-lancamento').reset();
  document.getElementById('lancamento-id').value = '';
  document.getElementById('lancamento-data').value = new Date().toISOString().slice(0, 10);
  document.getElementById('btn-salvar').textContent = 'Salvar Lançamento';
  document.getElementById('btn-cancelar-edicao').classList.add('hidden');
}

document.getElementById('btn-cancelar-edicao').addEventListener('click', cancelarEdicao);

async function excluirLancamento(id, descricao) {
  const confirmado = window.confirm(`Tem certeza que deseja excluir "${descricao}"?`);
  if (!confirmado) return;

  try {
    await fetchAutenticado(`/lancamentos/${id}`, { method: 'DELETE' });
    mostrarAlerta('Lançamento excluído.', 'sucesso');
    carregarDados();
  } catch (err) {
    mostrarAlerta(err.message, 'erro');
  }
}

filtroMes.addEventListener('change', carregarDados);
filtroTipo.addEventListener('change', carregarDados);
filtroCategoria.addEventListener('input', carregarDados);

document.getElementById('btn-limpar-filtros').addEventListener('click', () => {
  filtroMes.value = '';
  filtroTipo.value = '';
  filtroCategoria.value = '';
  carregarDados();
});

atualizarInterface();