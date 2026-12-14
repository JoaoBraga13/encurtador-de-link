# Encurtador de links

Aplicação web para criar links curtos, redirecionar visitantes para as URLs originais e contar os acessos.

## Tecnologias

- Frontend: React, TypeScript e Vite
- Backend: Node.js, TypeScript e Express
- Banco de dados: PostgreSQL
- Ambiente local: Docker Compose
- Observabilidade: OpenTelemetry com Grafana Cloud via OTLP; logs do Render como apoio operacional

## Estado atual

A aplicação permite cadastrar URLs HTTP/HTTPS, listar links curtos, redirecionar para os destinos e contar cliques. A API oferece `POST /api/links`, `GET /api/links` e `GET /:code`, além das rotas de saúde `/health` e `/health/db`.

Os testes do backend cobrem os fluxos da API com PostgreSQL; os testes do frontend verificam a tela com respostas simuladas da API. A aplicação está publicada no Render com PostgreSQL no Neon. A API está instrumentada com OpenTelemetry e envia traces e métricas ao Grafana Cloud; o recebimento foi confirmado no Grafana, e os logs continuam disponíveis no Render.

## Pré-requisitos

- Docker Desktop com Docker Compose
- Node.js 24 LTS e npm para executar comandos do projeto diretamente no computador

## Preparar o ambiente

Execute os comandos a partir da raiz do repositório.

Na primeira configuração, crie o arquivo `.env` a partir do exemplo. O comando abaixo preserva um `.env` que já exista:

    if (-not (Test-Path .env)) {
        Copy-Item .env.example .env
    }

O arquivo `.env` contém as configurações locais do PostgreSQL e é ignorado pelo Git. Não o adicione ao repositório.

## Iniciar os serviços

Na raiz do repositório, execute:

    docker compose up --build

O comando constrói as imagens e inicia o banco, o backend e o frontend. Abra `http://localhost:5173/` no navegador.

Para verificar a API e a conexão com o banco, use outro terminal:

    Invoke-RestMethod http://localhost:3000/health
    Invoke-RestMethod http://localhost:3000/health/db

A rota do banco também pode ser acessada pelo proxy do frontend:

    Invoke-RestMethod http://localhost:5173/health/db

## Testes e builds

Os testes de integração do backend usam PostgreSQL. Em um banco local novo, aplique a migração uma vez antes dos testes. Se a tabela `short_links` já existir no volume local, pule os dois primeiros comandos:

    docker compose up -d db
    Get-Content .\backend\migrations\001_create_short_links.sql | docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'

Execute os testes e builds a partir da raiz do repositório:

    docker compose run --build --rm backend npm test
    npm --prefix frontend test
    npm --prefix backend run build
    npm --prefix frontend run build

Os testes do frontend simulam as respostas da API e não precisam do backend em execução.

## Integração contínua (CI)

O workflow do GitHub Actions em `.github/workflows/ci.yml` executa verificações automaticamente em pushes para `main` e em pull requests destinados a `main`. Ele usa Node.js 24 e inicia um PostgreSQL temporário para os testes de integração do backend.

A esteira aplica a migração do banco e executa os testes e builds do backend e do frontend, além do lint do frontend.

## Deploy e operação

A aplicação publicada usa um Render Static Site para o frontend, um Render Web Service para a API e PostgreSQL no Neon. O Render acompanha a branch `main` e inicia o deploy após a aprovação da CI.

A API é iniciada no Render com `npm run start:otel` e envia traces e métricas diretamente ao endpoint OTLP do Grafana Cloud. Essa configuração não usa Grafana Alloy. As credenciais ficam nas variáveis de ambiente do Render e não devem ser versionadas. Os logs da aplicação continuam disponíveis no painel do Render.

Configure as variáveis nos serviços do Render. Não coloque credenciais ou valores de produção no repositório:

- API: `DATABASE_URL` com a connection string pooled do Neon e `CORS_ORIGIN` com a origem exata do Static Site, sem barra no final.
- Frontend: `VITE_API_BASE_URL` com a URL base da API e `VITE_SHORT_LINK_BASE_URL` com a URL pública usada nos links curtos.

No ambiente local, mantenha a configuração do `.env.example`: o Docker Compose usa o PostgreSQL local. Não copie a connection string de produção para um arquivo versionado.

A migração `backend/migrations/001_create_short_links.sql` já foi aplicada ao banco de produção atual. Em uma nova base, execute-a uma vez antes de iniciar a API; não a reaplique na base já criada.

Para verificar os serviços, consulte `https://<URL-DA-API>/health` e `https://<URL-DA-API>/health/db`. A segunda rota valida a conexão com o banco e pode acordar o compute do Neon.

Nas camadas gratuitas, o serviço web do Render pode suspender-se após inatividade e a primeira requisição pode demorar 50 segundos ou mais. O Neon também tem quotas gratuitas e pode suspender o compute quando ocioso. Confira os limites atuais nos painéis dos provedores. A operação pode ser acompanhada pelas métricas e traces no Grafana Cloud, pelos logs do Render e pelas rotas de saúde.

Se o frontend não conseguir chamar a API, confirme que `CORS_ORIGIN` contém exatamente a origem pública do Static Site e que as duas variáveis `VITE_*` apontam para a API e o domínio público corretos. Alterações em variáveis `VITE_*` exigem novo build do frontend.

## Encerrar os serviços

Pressione `Ctrl+C` no terminal em que `docker compose up` está rodando. Para remover os containers e a rede do Compose, execute:

    docker compose down

Esse comando preserva os dados no volume `postgres_data`.
