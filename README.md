<div align="center">

# Motrix

**Gestão de estoque de autopeças com assistente inteligente**

Cadastre, organize e encontre peças automotivas.
Nosso agente de IA pesquisa preços e verifica compatibilidade para você: é só perguntar do seu jeito ou enviar uma foto da peça.

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Auth_%7C_DB_%7C_Storage-3FCF8E?logo=supabase&logoColor=white)

</div>

---

## Sumário

- [Sobre o projeto](#sobre-o-projeto)
- [Funcionalidades](#funcionalidades)
- [Tecnologias](#tecnologias)
- [Arquitetura](#arquitetura)
- [Modelo de dados](#modelo-de-dados)
- [Como executar](#como-executar)
- [Variáveis de ambiente](#variáveis-de-ambiente)
- [Scripts disponíveis](#scripts-disponíveis)
- [Estrutura de pastas](#estrutura-de-pastas)
- [Segurança](#segurança)

## Sobre o projeto

O **Motrix** é uma aplicação web para quem trabalha com autopeças (novas, usadas ou para recuperação) e precisa de um catálogo organizado. Cada peça guarda dados de compatibilidade (marca, modelo, versão, faixa de anos, carroceria, eixo e lado), estado de conservação, custo, preço de venda, quantidade em estoque, status e fotos.

Além do painel de gestão, o Motrix traz o **Assistente Motrix**, um agente conversacional integrado via webhook que aceita texto e imagens e responde em Markdown.

## Funcionalidades

- **Autenticação** por e-mail e senha com Supabase Auth, com validação de formulário e feedback acessível.
- **Catálogo de peças** com criação, visualização, edição e exclusão (CRUD completo).
- **Compatibilidade detalhada**: marca, modelo, versão, ano inicial/final, tipo de carroceria (2 portas, 4 portas, hatch, sedã), eixo (dianteiro/traseiro) e lado (esquerdo/direito).
- **Controle comercial**: custo, preço de venda (formatado em BRL), quantidade e status (`disponível`, `reservada`, `vendida`, `uso próprio`).
- **Estado da peça**: nova, usada em bom estado, usada com avaria (com descrição do dano) ou para recuperar.
- **Galeria de fotos** por peça: upload múltiplo (PNG, JPG ou WEBP, até 5 MB cada), pré-visualização, ordenação e remoção.
- **Categorias** dinâmicas, criadas direto pelo formulário.
- **Busca e filtros** por nome ou categoria, sem diferenciar maiúsculas nem acentos, com paginação.
- **Tags** no formato `tipo:valor` (ex.: `posicao:lado-esquerdo`).
- **Assistente de IA** em gaveta lateral: envio de mensagens e fotos, respostas renderizadas em Markdown (GFM).
- **Interface moderna**: tema escuro, transições animadas entre páginas, skeletons de carregamento e alertas de ação.

## Tecnologias

| Camada | Ferramentas |
| --- | --- |
| Interface | [React 19](https://react.dev), [React Router 8](https://reactrouter.com), [Tailwind CSS 4](https://tailwindcss.com), [Flowbite](https://flowbite.com) |
| Linguagem | [TypeScript](https://www.typescriptlang.org) |
| Build | [Vite 8](https://vite.dev) |
| Backend (BaaS) | [Supabase](https://supabase.com): Auth, PostgreSQL com RLS e Storage |
| Assistente | Webhook [n8n](https://n8n.io) |
| Markdown | [react-markdown](https://github.com/remarkjs/react-markdown) + [remark-gfm](https://github.com/remarkjs/remark-gfm) |
| Qualidade | [Oxlint](https://oxc.rs) |

## Arquitetura

```text
┌──────────────────────────┐        ┌───────────────────────────────┐
│   Navegador (React SPA)  │        │           Supabase            │
│                          │  SDK   │  • Auth (e-mail/senha)        │
│  pages/ ─► services/ ────┼───────►│  • PostgreSQL + RLS           │
│                          │        │  • Storage (bucket privado)   │
│  ChatDrawer ─► agent.ts ─┼──┐     └───────────────────────────────┘
└──────────────────────────┘  │
                              │ multipart (texto + foto)
                              │ header: sessionid
                              ▼
                     ┌──────────────────┐
                     │  Webhook n8n     │
                     │  (agente de IA)  │
                     └──────────────────┘
```

- A camada `services/` isola o acesso a dados: converte linhas do banco (snake_case) para o modelo da aplicação (camelCase) e traduz erros do Postgres/PostgREST em mensagens amigáveis, sem expor nomes de tabelas na tela.
- As fotos ficam em um bucket privado e são exibidas por **URLs assinadas** com validade de 1 hora.
- Operações com fotos são tratadas como uma unidade: se o upload falhar, os arquivos já enviados (e a peça recém-criada) são removidos, evitando cadastros pela metade.
- O painel (`/dashboard`) é carregado sob demanda (`React.lazy`) para deixar a página inicial mais leve.

## Modelo de dados

O projeto espera a seguinte estrutura no Supabase:

| Recurso | Descrição |
| --- | --- |
| `public.categorias` | Categorias de peças (`id`, `name`). |
| `public.pecas` | Peças, com dados de compatibilidade, estado, valores, quantidade, status, `tags` e `user_id`. |
| `public.peca_fotos` | Metadados das fotos (`peca_id`, `storage_path`, `file_name`, `mime_type`, `size_bytes`, `position`), com `ON DELETE CASCADE`. |
| Storage `pecas-fotos` | Bucket privado com os arquivos, no caminho `<user_id>/<peca_id>/<uuid>.<ext>`. |

Regras esperadas no banco:

- **RLS** ativo, para que cada usuário acesse apenas as próprias peças e fotos.
- Constraints de tipo MIME e tamanho em `peca_fotos` (`peca_fotos_mime_valid`, `peca_fotos_size_valid`).
- Trigger `validar_propriedade_e_caminho_foto`, que garante que o caminho da foto pertence ao usuário e à peça.

## Como executar

### Pré-requisitos

- [Node.js](https://nodejs.org) 20 ou superior (ou [Bun](https://bun.sh))
- Um projeto no [Supabase](https://supabase.com) com o [modelo de dados](#modelo-de-dados) configurado

### Passo a passo

```bash
# 1. Clone o repositório
git clone https://github.com/ThainaLuzia/motrix.git
cd motrix/motrix

# 2. Instale as dependências
npm install        # ou: bun install

# 3. Configure as variáveis de ambiente
cp .env.example .env
# edite o .env com os dados do seu projeto Supabase

# 4. Inicie o servidor de desenvolvimento
npm run dev
```

A aplicação ficará disponível em `http://localhost:5173`.

## Variáveis de ambiente

Crie um arquivo `.env` dentro de `motrix/` a partir do `.env.example`:

| Variável | Descrição |
| --- | --- |
| `VITE_SUPABASE_URL` | URL do projeto Supabase (`https://<seu-projeto>.supabase.co`). |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Chave *publishable* do Supabase (segura para uso no navegador). |

> O arquivo `.env` está no `.gitignore` e **não deve ser versionado**.

## Scripts disponíveis

Execute dentro da pasta `motrix/`:

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia o servidor de desenvolvimento com HMR. |
| `npm run build` | Verifica os tipos (`tsc -b`) e gera o build de produção em `dist/`. |
| `npm run preview` | Serve localmente o build de produção. |
| `npm run lint` | Analisa o código com o Oxlint. |

## Estrutura de pastas

```text
motrix/
├── public/                 # Favicon e ícones estáticos
├── src/
│   ├── assets/             # Imagens usadas na interface
│   ├── components/         # Componentes reutilizáveis (cards, modais, chat, navbar...)
│   ├── hooks/              # Hooks customizados (ex.: useScrollFade)
│   ├── lib/                # Cliente Supabase, helpers de formulário, rótulos e fotos
│   ├── pages/              # Landing, Login e Dashboard
│   ├── routes/             # Definição das rotas da aplicação
│   ├── services/           # Acesso a dados (peças, categorias, fotos) e ao agente
│   ├── types/              # Tipos de domínio (Part, Category...)
│   ├── App.tsx
│   └── main.tsx
├── .env.example            # Modelo das variáveis de ambiente
├── index.html
├── package.json
└── vite.config.ts
```

### Rotas

| Rota | Página |
| --- | --- |
| `/` | Página inicial (landing) |
| `/login` | Login, com transição animada a partir da landing |
| `/dashboard` | Painel de gestão de peças e assistente |

## Segurança

- Apenas a chave **publishable** do Supabase é usada no front-end; a proteção dos dados depende das políticas de **RLS** no banco.
- Mensagens de erro técnicas vão apenas para o console; o usuário vê mensagens amigáveis.
- Uploads são validados no cliente (tipo e tamanho) e novamente no banco, por constraints e trigger.
- Fotos ficam em bucket privado e só são acessadas por URLs assinadas e temporárias.

---

<div align="center">

Desenvolvido por [@ThainaLuzia](https://github.com/ThainaLuzia)

</div>
