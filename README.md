# FinFlow — Sistema de Controle de Despesas e Proventos Mensais

Aplicação web full-stack desenvolvida para registrar, filtrar e acompanhar despesas e proventos mensais, com autenticação via JSON Web Token (JWT), criptografia de senhas com bcrypt e isolamento completo de dados por usuário.

## Funcionalidades

- **Autenticação Segura:** Cadastro de usuários com hash de senha (`bcryptjs`) e login gerando token JWT com expiração (`2h`).
- **Isolamento de Dados:** Middleware de autenticação que extrai o proprietário pelo token, impedindo que um usuário visualize, edite ou exclua registros de outro usuário.
- **Gestão de Lançamentos (CRUD):** Criação, listagem, edição e exclusão de proventos e despesas com validação de campos obrigatórios e valores numéricos positivos.
- **Filtros e Resumo Mensal:** Filtragem por mês, tipo (`provento` ou `despesa`) e categoria, além do cálculo automático de entradas, saídas e saldo líquido (permitindo saldo negativo).
- **Interface Web:** Painel completo com feedback visual de erros/sucesso, abas de login/cadastro e confirmação antes de excluir lançamentos.

## Tecnologias Utilizadas

- **Backend:** Node.js, Express, `jsonwebtoken`, `bcryptjs`, `dotenv`, `cors`
- **Frontend:** HTML5, CSS3, JavaScript (Fetch API)
- **Persistência:** Vetores em memória (os dados são reiniciados ao desligar o servidor)

## Estrutura do Projeto

```text
├── public/
│   ├── index.html      # Estrutura das telas de autenticação e dashboard
│   ├── styles.css      # Estilização da interface
│   └── app.js          # Consumo da API e manipulação do DOM
├── src/
│   ├── data/
│   │   └── store.js    # Armazenamento em memória (usuários e lançamentos)
│   ├── middlewares/
│   │   └── auth.js     # Middleware de validação do token JWT
│   ├── routes/
│   │   ├── authRoutes.js        # Rotas de cadastro e login
│   │   └── lancamentosRoutes.js # Rotas CRUD e resumo mensal
│   └── index.js        # Configuração e inicialização do servidor Express
├── .env
├── .gitignore
└── package.json
