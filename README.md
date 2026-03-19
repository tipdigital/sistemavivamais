# Viva+ Santos — Sistema de Gestão Cultural

Sistema de gestão da Secretaria de Cultura de Santos (SECULT), preparado para integração futura com a Secretaria de Turismo (SEECTUR).

## Stack

- **Frontend:** Next.js 14+ (App Router) + TypeScript
- **Banco de dados:** Supabase (PostgreSQL)
- **Auth:** Supabase Auth
- **Storage:** Supabase Storage
- **Estilo:** Tailwind CSS + shadcn/ui

## Pré-requisitos

- Node.js 22+
- npm 10+
- Supabase CLI
- Conta no Supabase

## Setup local

```bash
# 1. Instalar dependências
npm install

# 2. Configurar variáveis de ambiente
cp .env.example .env.local
# Preencher os valores do Supabase em .env.local

# 3. Rodar migrations locais (após instalar Supabase CLI)
npx supabase db push

# 4. Iniciar servidor de desenvolvimento
npm run dev
```

## Estrutura do projeto

```
src/
├── app/              # Next.js App Router (páginas e layouts)
├── components/       # Componentes reutilizáveis
│   ├── ui/           # shadcn/ui components
│   └── layout/       # Header, Sidebar, etc.
├── modules/          # Módulos de domínio
│   ├── auth/
│   ├── cultural-agents/
│   ├── editals/
│   ├── projects/
│   ├── events/
│   ├── agenda/
│   ├── spaces/
│   ├── maintenance/
│   ├── heritage/
│   ├── training/
│   ├── audiovisual/
│   ├── creative-economy/
│   ├── dashboard/
│   ├── communications/
│   ├── notifications/
│   └── integration/
├── lib/              # Clientes (supabase, etc.)
├── types/            # Tipos TypeScript globais
├── hooks/            # React hooks customizados
└── utils/            # Funções utilitárias

supabase/
├── migrations/       # SQL de migrations versionadas
├── seeds/            # Dados iniciais (perfis, departamentos)
└── functions/        # Edge Functions (quando necessário)

docs/
├── Prd Secult - Sistema Da Secretaria De Cultura De Santos.docx
└── Prd Integrações - Cultura E Turismo.docx
```

## Módulos (Épicos)

| # | Módulo | Status |
|---|--------|--------|
| E1 | Fundação (Auth, RBAC, Audit) | 🔲 Pendente |
| E2 | Cadastro Cultural | 🔲 Pendente |
| E3 | Editais | 🔲 Pendente |
| E4 | Projetos | 🔲 Pendente |
| E5 | Eventos | 🔲 Pendente |
| E6 | Agenda Cultural | 🔲 Pendente |
| E7 | Espaços e Equipamentos | 🔲 Pendente |
| E8 | Manutenção e Zeladoria | 🔲 Pendente |
| E9 | Patrimônio Cultural | 🔲 Pendente |
| E10 | Formação Cultural | 🔲 Pendente |
| E11 | Audiovisual | 🔲 Pendente |
| E12 | Economia Criativa | 🔲 Pendente |
| E13 | Dashboard e Relatórios | 🔲 Pendente |
| E14 | Chat / Diligências | 🔲 Pendente |
| E15 | Notificações | 🔲 Pendente |
| E16 | Integração SEECTUR | 🔲 Pendente |

## Documentação

Os PRDs do sistema estão em `/docs`.

## Licença

Propriedade da Prefeitura Municipal de Santos — uso restrito.
