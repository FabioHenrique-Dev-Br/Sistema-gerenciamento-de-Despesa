const express = require('express');
const { lancamentos, gerarLancamentoId } = require('../data/store');
const autenticarToken = require('../middlewares/auth');

const router = express.Router();

// Protege todas as rotas deste arquivo com JWT
router.use(autenticarToken);

const TIPOS_VALIDOS = ['despesa', 'provento'];

function validarDadosLancamento({ descricao, tipo, valor, categoria, data }) {
  if (!descricao || !tipo || valor === undefined || valor === null || !categoria || !data) {
    return 'Todos os campos (descrição, tipo, valor, categoria e data) são obrigatórios.';
  }

  const tipoNormalizado = String(tipo).trim().toLowerCase();
  if (!TIPOS_VALIDOS.includes(tipoNormalizado)) {
    return 'O tipo deve ser "despesa" ou "provento".';
  }

  const valorNumerico = Number(valor);
  if (Number.isNaN(valorNumerico) || valorNumerico <= 0) {
    return 'O valor deve ser um número positivo maior que zero.';
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(data))) {
    return 'A data deve estar no formato YYYY-MM-DD.';
  }

  return null;
}

// POST /api/lancamentos - Cria um novo lançamento (provento ou despesa) para o usuário logado
router.post('/', (req, res) => {
  const erroValidacao = validarDadosLancamento(req.body);
  if (erroValidacao) {
    return res.status(400).json({ erro: erroValidacao });
  }

  const { descricao, tipo, valor, categoria, data } = req.body;

  const novoLancamento = {
    id: gerarLancamentoId(),
    usuarioId: req.usuario.id,
    descricao: String(descricao).trim(),
    tipo: String(tipo).trim().toLowerCase(),
    valor: Number(Number(valor).toFixed(2)),
    categoria: String(categoria).trim(),
    data: String(data).trim()
  };

  lancamentos.push(novoLancamento);

  return res.status(201).json({
    mensagem: 'Lançamento registrado com sucesso.',
    lancamento: novoLancamento
  });
});

// GET /api/lancamentos - Lista os lançamentos do usuário logado (com filtros opcionais)
router.get('/', (req, res) => {
  const { mes, tipo, categoria } = req.query;

  let resultados = lancamentos.filter((item) => item.usuarioId === req.usuario.id);

  if (mes) {
    resultados = resultados.filter((item) => item.data.startsWith(String(mes)));
  }

  if (tipo) {
    resultados = resultados.filter((item) => item.tipo === String(tipo).toLowerCase());
  }

  if (categoria) {
    resultados = resultados.filter((item) =>
      item.categoria.toLowerCase().includes(String(categoria).toLowerCase())
    );
  }

  resultados.sort((a, b) => b.data.localeCompare(a.data) || b.id - a.id);

  return res.json(resultados);
});

// GET /api/lancamentos/resumo - Calcula o total de proventos, despesas e saldo mensal
router.get('/resumo', (req, res) => {
  const { mes } = req.query;

  let itensUsuario = lancamentos.filter((item) => item.usuarioId === req.usuario.id);

  if (mes) {
    itensUsuario = itensUsuario.filter((item) => item.data.startsWith(String(mes)));
  }

  const totalProventos = itensUsuario
    .filter((item) => item.tipo === 'provento')
    .reduce((acc, item) => acc + item.valor, 0);

  const totalDespesas = itensUsuario
    .filter((item) => item.tipo === 'despesa')
    .reduce((acc, item) => acc + item.valor, 0);

  const saldo = totalProventos - totalDespesas;

  return res.json({
    mes: mes || 'todos',
    totalProventos: Number(totalProventos.toFixed(2)),
    totalDespesas: Number(totalDespesas.toFixed(2)),
    saldo: Number(saldo.toFixed(2)),
    quantidadeRegistros: itensUsuario.length
  });
});

// GET /api/lancamentos/:id - Busca um lançamento específico do usuário pelo ID
router.get('/:id', (req, res) => {
  const id = Number(req.params.id);
  const registro = lancamentos.find((item) => item.id === id);

  if (!registro || registro.usuarioId !== req.usuario.id) {
    return res.status(404).json({ erro: 'Lançamento não encontrado.' });
  }

  return res.json(registro);
});

// PUT /api/lancamentos/:id - Atualiza os dados de um lançamento específico do usuário
router.put('/:id', (req, res) => {
  const id = Number(req.params.id);
  const index = lancamentos.findIndex((item) => item.id === id);

  if (index === -1 || lancamentos[index].usuarioId !== req.usuario.id) {
    return res.status(404).json({ erro: 'Lançamento não encontrado.' });
  }

  const erroValidacao = validarDadosLancamento(req.body);
  if (erroValidacao) {
    return res.status(400).json({ erro: erroValidacao });
  }

  const { descricao, tipo, valor, categoria, data } = req.body;

  lancamentos[index] = {
    ...lancamentos[index],
    descricao: String(descricao).trim(),
    tipo: String(tipo).trim().toLowerCase(),
    valor: Number(Number(valor).toFixed(2)),
    categoria: String(categoria).trim(),
    data: String(data).trim()
  };

  return res.json({
    mensagem: 'Lançamento atualizado com sucesso.',
    lancamento: lancamentos[index]
  });
});

// DELETE /api/lancamentos/:id - Remove um lançamento específico do usuário
router.delete('/:id', (req, res) => {
  const id = Number(req.params.id);
  const index = lancamentos.findIndex((item) => item.id === id);

  if (index === -1 || lancamentos[index].usuarioId !== req.usuario.id) {
    return res.status(404).json({ erro: 'Lançamento não encontrado.' });
  }

  const [removido] = lancamentos.splice(index, 1);

  return res.json({
    mensagem: 'Lançamento excluído com sucesso.',
    lancamento: removido
  });
});

module.exports = router;