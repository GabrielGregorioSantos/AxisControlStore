# AxisControl

Sistema completo de gestão para lojas — controle de estoque, vendas, financeiro, clientes e administração.
*by GregEstoque*

## Stack

- **Backend**: Node.js + Express + TypeScript + Prisma + PostgreSQL
- **Frontend**: React + Vite + TypeScript + TailwindCSS + Shadcn/UI
- **Auth**: JWT + bcrypt
- **Multi-tenant**: Cada empresa tem dados isolados por `tenantId`

## Pré-requisitos

- Node.js 20+
- Docker + Docker Compose
- npm

## Quick start

```bash
# 1. Subir Postgres
docker compose up -d

# 2. Backend
cd backend
cp .env.example .env
npm install
npm run prisma:generate
npm run prisma:migrate
npm run dev   # http://localhost:3333

# 3. Frontend (em outro terminal)
cd frontend
cp .env.example .env
npm install
npm run dev   # http://localhost:5173
```

Acesse http://localhost:5173 e crie sua empresa no formulário de registro.

pgAdmin disponível em http://localhost:5050 (admin@axiscontrol.local / admin).

## Estrutura

```
.
├── docker-compose.yml
├── backend/      # API REST
│   ├── prisma/
│   └── src/
│       ├── config/
│       ├── middlewares/
│       ├── modules/
│       │   ├── auth/
│       │   ├── tenant/
│       │   └── inventory/
│       ├── shared/
│       └── routes/
└── frontend/     # SPA React
    └── src/
        ├── components/
        ├── features/
        ├── pages/
        ├── routes/
        └── store/
```

## Módulos

### ✅ Implementados

**Iteração 1**
- Autenticação multi-tenant (registro de empresa + login)
- Tema claro/escuro com toggle sol/lua
- Layout responsivo (sidebar + topbar)
- Estoque: Produtos, Categorias, Marcas, Movimentações, Alertas
- Upload de imagens
- Dashboard

**Iteração 2**
- Fornecedores (PF/PJ, endereço completo, contato)
- Clientes (PF/PJ com razão social, IE, nome fantasia)
- Vendas com PDV completo
  - Busca de produtos por nome/SKU/código de barras
  - Carrinho com edição de quantidade, preço unitário e desconto por item
  - Múltiplas formas de pagamento (Dinheiro, PIX, Cartão, Boleto, Crediário…)
  - Parcelamento + recebíveis gerados automaticamente
  - Baixa de estoque atômica (transação)
  - Cancelamento com devolução de estoque
  - Comprovante imprimível (`window.print()`)
- Dashboard com KPIs de vendas (faturamento, lucro, vendas, clientes)
- Cálculo automático de lucro por item e por venda

**Iteração 3 — Módulo Financeiro completo**
- Painel financeiro com KPIs (entradas, saídas, saldo, vencidas)
- Fluxo de caixa com gráfico de área (30 dias + saldo acumulado)
- Comparativo mensal (últimos 6 meses) — entradas, saídas e lucro
- Despesas por categoria (gráfico de pizza)
- Contas a pagar com baixa de pagamento (gera entrada OUT no caixa)
- Contas a receber com baixa de recebimento (gera entrada IN no caixa)
- Detecção automática de contas vencidas/inadimplentes
- Categorias financeiras organizadas por tipo: custos fixos, variáveis, operacional, salários, impostos, investimento, receita
- Integração automática com vendas (vendas pagas geram FinancialEntry IN)

**Iteração 4 — Funcionários, Usuários e RBAC**
- 7 papéis predefinidos: OWNER, ADMIN, MANAGER, SELLER, STOCK, FINANCE, VIEWER
- Matriz de permissões granulares (`modulo:acao`) — ex: `sales:create`, `finance:pay`, `users:manage`
- Middleware `requirePermission` aplicado em todas as rotas sensíveis
- Frontend filtra Sidebar dinamicamente conforme permissões do papel
- Hook `usePermission()` para esconder/mostrar botões e ações
- Endpoint `/users/me/permissions` retorna lista de permissões do usuário logado
- Cadastro de funcionários com salário, comissão %, cargo, admissão
- Funcionários podem ser vinculados a usuários do sistema (acesso ao app)
- Gestão completa de usuários: criar/editar/desativar/trocar senha
- Proteção: impede rebaixar/remover o único OWNER ou a si mesmo
- Página de Comissões com ranking de vendedores
- Cálculo automático de comissão por período (faturamento × taxa do Employee)
- Gráficos comparativos (faturamento, lucro, comissão por vendedor)
- Ícones de Crown/Medal para os 3 primeiros do ranking
- Filtros rápidos: este mês, mês passado, últimos 30 dias, customizado
- Badge de papel no Topbar

**Iteração 5 — Relatórios avançados**
- Central de relatórios (`/reports`) com 5 análises completas
- **Vendas por período** com agrupamento diário/semanal/mensal + gráfico combinado (barras de faturamento/lucro + linha de quantidade)
- **Curva ABC de produtos**: classifica produtos em A (80% da receita), B (15%) e C (5%)
  - Gráfico de Pareto com Top 20
  - Cards clicáveis por classe para filtrar a tabela
  - Barra de progresso de % acumulada por linha
- **DRE simplificado** (Demonstrativo de Resultado):
  - Receita bruta → Descontos → Receita líquida
  - CMV → Lucro bruto + margem
  - Despesas operacionais agrupadas por tipo (FIXED, VARIABLE, OPERATIONAL, SALARY, TAX, INVESTMENT)
  - Resultado líquido + margem com card destacado verde/vermelho
- **Lucratividade por categoria** com gráfico horizontal + margem % por categoria
- **Análise de estoque**:
  - Giro de produtos (alto/médio/baixo/sem giro) calculado sobre N dias
  - Valor parado em estoque (custo + venda potencial)
  - Filtros: dias, busca, giro
  - Destaque para produtos sem movimentação
- **Exportação CSV e PDF** em todos os relatórios:
  - CSV com BOM UTF-8 (abre direto no Excel)
  - PDF profissional em A4 paisagem (PDFKit) com header, tabela, summary e numeração de páginas
- Filtros rápidos de período: este mês, mês passado, 30d, 90d, 1 ano + customizado

### 🚧 Roadmap (próximas iterações)

- Emissão de NF-e (estrutura fiscal já preparada)
- Auditoria de ações (log de quem fez o quê)
