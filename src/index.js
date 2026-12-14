require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const authRoutes = require('./routes/authRoutes');
const lancamentosRoutes = require('./routes/lancamentosRoutes');

if (!process.env.JWT_SECRET) {
  console.error('ERRO FATAL: Variável JWT_SECRET não definida no arquivo .env.');
  process.exit(1);
}

const app = express();
const PORT = process.env.PORT || 3333;

app.use(cors());
app.use(express.json());

// Servir arquivos estáticos do frontend
app.use(express.static(path.join(__dirname, '..', 'public')));

// Rotas da API
app.use('/api', authRoutes);
app.use('/api/lancamentos', lancamentosRoutes);

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});