const usuarios = [];
const lancamentos = [];

let proximoUsuarioId = 1;
let proximoLancamentoId = 1;

function gerarUsuarioId() {
  return proximoUsuarioId++;
}

function gerarLancamentoId() {
  return proximoLancamentoId++;
}

module.exports = {
  usuarios,
  lancamentos,
  gerarUsuarioId,
  gerarLancamentoId
};