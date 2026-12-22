# AgendaSUS – Sistema de Agendamento de Consultas

![GitHub repo size](https://img.shields.io/github/repo-size/ArthurFelipe27/AgendaSUS?style=for-the-badge)
![GitHub language count](https://img.shields.io/github/languages/count/ArthurFelipe27/AgendaSUS?style=for-the-badge)
![GitHub last commit](https://img.shields.io/github/last-commit/ArthurFelipe27/AgendaSUS?style=for-the-badge)
![License](https://img.shields.io/github/license/ArthurFelipe27/AgendaSUS?style=for-the-badge)

> O **AgendaSUS** é uma plataforma digital desenvolvida para fins de **portfólio e execução local**, projetada para modernizar e otimizar o fluxo de atendimento e a comunicação no Sistema Único de Saúde (SUS). O sistema reduz filas de espera, centraliza históricos médicos e facilita a gestão administrativa, conectando pacientes, médicos e diretores de unidades de saúde em um ambiente integrado.

**Execução:** Ambiente local na máquina do desenvolvedor (`http://localhost:8080`).

---

## Funcionalidades Principais

* **Portal Público de Comunicação:** Página inicial institucional dinâmica onde cidadãos visualizam notícias, artigos e comunicados publicados pelas unidades de saúde (`GET /api/public/conteudos`), com modal de leitura expandida, banner de cookies e acessibilidade (VLibras), sem necessidade de login.
* **Cadastro Guiado em 3 Etapas (LGPD):** Formulário em formato *wizard/stepper* (Dados Pessoais, Endereço opcional e Dados de Acesso) com leitura obrigatória e aceite dos Termos de Uso e Política de Privacidade (LGPD/ANPD).
* **Prontuário Eletrônico Centralizado:** Médicos podem registrar e consultar o histórico completo do paciente, incluindo fichas médicas, exames, prescrições e atestados.
* **Gestão de Agendamentos, Exames e Documentos (Paciente):** Fluxo completo de agendamento e cancelamento de consultas com motivo obrigatório (e justificativa para "Outro"), **Meus Exames** com agendamento por UBS entre as 5 unidades do DF, **Carteira de Documentos** somente leitura (receitas, atestados e solicitações de exames) com impressão limpa (`@media print`).
* **Painel Administrativo e Auditoria (Diretores):** Gestão de unidades de saúde, médicos, usuários e conteúdos, além de fila de aprovação de **Solicitações de Alteração de Dados Sensíveis** e visão de **Auditoria** de eventos críticos.
* **Autenticação Segura:** Login com segregação de perfis (`PACIENTE`, `MEDICO`, `DIRETOR`), senhas em BCrypt e proteção de rotas via tokens JWT.

---

## Melhorias Implementadas na Nova Versão

Esta versão representa uma evolução significativa em relação à arquitetura original do projeto:

1. **Portal Público Institucional sem Mocks:** Interface reestruturada no design system do AgendaSUS (`css/portal.css`), consumindo exclusivamente dados reais do MySQL via `PublicController`, com modal de leitura expandida e banner de cookies.
2. **Fluxos LGPD e Governança de Dados:** Wizard de cadastro em 3 etapas com termo LGPD/ANPD, fluxo de solicitação de alteração de dados sensíveis com aprovação da diretoria e registro de auditoria leve (`auditoria_evento`).
3. **Exames por UBS e Carteira de Documentos:** Acompanhamento de status de exames (`SOLICITADO`, `AGENDADO`, `CONCLUIDO`), agendamento por unidade/horário e visualização/impressão individual de receitas, atestados e solicitações de exames.
4. **Infraestrutura Local em Contêineres:** Orquestração local via Docker Compose (`db`, `backend` e `frontend`), com *healthcheck* no MySQL 8.0 e persistência em volume nomeado (`db_data`).
5. **Nginx como Reverse Proxy e Controle de Cache:** Servidor web local servindo arquivos estáticos com cabeçalhos `Cache-Control` adequados para desenvolvimento/atualização local e proxy reverso para `/api/*`.

---

## Arquitetura e Integrações

O sistema utiliza uma arquitetura **Monolítica**, operando com uma API RESTful central que gerencia tanto as requisições autenticadas do sistema interno quanto as chamadas abertas do portal de notícias.

### Fluxo de Dados e Integração
* **Frontend ↔ API:** A interface (HTML/CSS/Vanilla JS) utiliza a *Fetch API* para se comunicar com o backend de forma assíncrona usando caminhos relativos (`/api/...`).
* **Nginx ↔ Spring Boot:** O tráfego entra pelo servidor Nginx na porta local `8080`, que entrega os arquivos estáticos (com políticas de revalidação para HTML/CSS/JS) e atua como *Reverse Proxy*, encaminhando chamadas de API para o contêiner `backend:8080`.
* **API ↔ Banco de Dados:** A persistência é gerenciada pelo Hibernate (Spring Data JPA), comunicando-se com o MySQL 8.0 de forma transacional.

### Regras de Negócio e Moderação (Página Pública)
O fluxo de conteúdos demonstra a separação de responsabilidades na API:
1. **Criação:** Um Diretor ou Médico autenticado cadastra um conteúdo através do painel. A requisição vai para o `ConteudoController` com o token JWT, sendo salva no banco de dados.
2. **Status e Tipos:** O conteúdo utiliza `StatusConteudo` (`RASCUNHO`, `PUBLICADO`, `DESATIVADO`) e `TipoConteudo` (`ARTIGO`, `NOTICIA`, `OUTRO`).
3. **Consumo Público:** O visitante acessa a página inicial. O script `index.js` faz uma requisição para `GET /api/public/conteudos` no `PublicController` (rota liberada no Spring Security), que retorna exclusivamente os conteúdos com status `PUBLICADO`.

---

## Tecnologias Utilizadas

**Backend:**
* Java 17
* Spring Boot 3.4.9 (Web, Data JPA, Security, Validation, Actuator)
* JWT (`java-jwt` 4.4.0) & BCrypt para segurança
* Maven

**Frontend:**
* HTML5 & CSS3 (incluindo estilos de impressão `@media print`)
* JavaScript (Vanilla)

**Infraestrutura & Banco de Dados (Local):**
* MySQL 8.0
* Docker & Docker Compose
* Nginx (`nginx:alpine` como Reverse Proxy local)

---

## Estrutura do Projeto

A organização dos arquivos reflete a segregação de responsabilidades entre infraestrutura, interface, scripts e lógica de negócios:

```text
AgendaSUS/
├── docker-compose.yml       # Orquestração local dos contêineres (db, backend, frontend)
├── Dockerfile               # Build multi-stage da imagem do Spring Boot
├── nginx.conf               # Roteamento estático, Cache-Control e proxy reverso
├── .env.example             # Modelo de variáveis de ambiente
├── pom.xml                  # Dependências do Maven
├── scripts/
│   ├── seed_inicial.sql     # Seed idempotente (UBSs, usuários, horários e conteúdos)
│   └── reset_dados_teste.sql # Limpeza total de registros (apenas para testes)
└── src/
    └── main/
        ├── java/br/com/tcc/agendasus/
        │   ├── config/      # Configurações globais (Segurança, Exceções)
        │   ├── controller/  # Endpoints REST (Agendamento, Exame, Conteudo, Public, etc.)
        │   ├── dto/         # Objetos de transferência de dados
        │   ├── model/       # Entidades JPA e Enums
        │   ├── repository/  # Interfaces de acesso ao banco (Spring Data)
        │   └── service/     # Regras de negócios e segurança JWT
        └── resources/
            ├── application.properties  # Configurações locais do Spring
            └── static/                 # Arquivos do Frontend
                ├── css/                # style.css, portal.css, cadastro.css, paciente-exames.css
                ├── js/                 # Scripts das telas e painéis
                ├── index.html          # Portal Público
                ├── login.html          # Login
                ├── cadastro.html       # Cadastro em 3 etapas + LGPD
                └── *_dashboard.html    # Painéis (Paciente, Médico, Diretor)
```

---

## Como Executar o Projeto Localmente

### Opção 1: Com Docker Compose (Recomendado)

**Requisitos:**
* Docker e Docker Compose instalados.
* Git.

**Passo a passo:**

1. Clone o repositório e acesse a pasta:
   ```bash
   git clone https://github.com/ArthurFelipe27/AgendaSUS.git
   cd AgendaSUS
   ```

2. Crie o arquivo `.env` a partir do modelo e ajuste as senhas e o segredo JWT:
   ```bash
   cp .env.example .env
   ```

3. Realize o build do backend e suba os 3 serviços locais (`db`, `backend` e `frontend`):
   ```bash
   docker compose up -d --build
   ```
   * **`db` (MySQL 8.0):** exposto na porta `3307` do host (`3307:3306`), com *healthcheck* e dados persistidos no volume local **`db_data`**.
   * **`backend` (Java 17 / Spring Boot 3.4.9):** aguarda o MySQL ficar `healthy` e sobe internamente na porta `8080`.
   * **`frontend` (Nginx):** exposto na porta `8080` do host (`8080:80`), servindo os arquivos estáticos e encaminhando `/api/*` para o backend.

4. Acesse no navegador:
   * Portal Público: `http://localhost:8080`
   * Login: `http://localhost:8080/login.html`
   * Cadastro de Paciente: `http://localhost:8080/cadastro.html`

> *Dica:* após atualizar apenas arquivos HTML/CSS/JS ou o `nginx.conf`, use `docker compose up -d --no-deps frontend` (ou `docker compose restart frontend`).

---

### Opção 2: Sem Docker (Desenvolvimento Local)

**Requisitos:**
* **Java 17** (`JDK 17`)
* **Maven** (ou o wrapper incluído `./mvnw` / `mvnw.cmd`)
* **MySQL 8.0** em execução localmente na porta `3306`

**Passo a passo:**

1. Crie o banco de dados no MySQL local:
   ```sql
   CREATE DATABASE agendasus CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```

2. Ajuste as credenciais/datasource locais em `src/main/resources/application.properties` (ou defina via variáveis de ambiente):
   * `SPRING_DATASOURCE_URL` (padrão: `jdbc:mysql://localhost:3306/agendasus?useSSL=false&serverTimezone=UTC&allowPublicKeyRetrieval=true`)
   * `SPRING_DATASOURCE_USERNAME` (padrão: `root`)
   * `SPRING_DATASOURCE_PASSWORD` (padrão: `root`)
   * `JWT_SECRET` (chave usada em `api.security.token.secret`)

3. Execute a API Spring Boot (que também serve o frontend estático de `src/main/resources/static/`):
   ```bash
   ./mvnw spring-boot:run
   ```
   *(No Windows PowerShell, use `.\mvnw.cmd spring-boot:run`.)*

4. Acesse em `http://localhost:8080`.

---

## Scripts SQL e Dados de Teste

Os scripts ficam isolados em `scripts/` (não são executados automaticamente no startup do Spring Boot).

### 1. Carga Inicial Idempotente (`scripts/seed_inicial.sql`)
Seguro para reexecução sem duplicar registros. Popula:
* **5 UBSs do DF:** Sobradinho, Gama, Asa Norte, Asa Sul e Taguatinga.
* **1 Diretor Geral (`ROLE_DIRETOR`):** `diretor.geral@agendasus.local`.
* **3 Médicos (`ROLE_MEDICO`):** nomes padronizados **sem** prefixo `Dr.`/`Dra.` (`Carlos Eduardo Silva`, `Mariana Costa Mendes` e `Rafael Oliveira Santos`) e com grades de horários disponíveis em JSON (`horarios_disponiveis`).
* **8 Conteúdos Públicos (`PUBLICADO`):** cobrindo todos os tipos de `TipoConteudo` (`ARTIGO`, `NOTICIA` e `OUTRO`).

> **Senha de homologação dos usuários do seed:** `AgendaSUS@2026` *(troque imediatamente antes de qualquer uso fora de testes locais).*

**Execução com Docker Compose (PowerShell / Windows):**
```powershell
Get-Content -Encoding UTF8 "scripts\seed_inicial.sql" -Raw | docker compose exec -T db mysql --default-character-set=utf8mb4 -u root -p<SUA_DB_PASSWORD> agendasus
```

**Execução com Docker Compose (Bash / Linux / macOS):**
```bash
docker compose exec -T db mysql --default-character-set=utf8mb4 -u root -p<SUA_DB_PASSWORD> agendasus < scripts/seed_inicial.sql
```

### 2. Reset Total de Dados (`scripts/reset_dados_teste.sql`)
> **Atenção:** script destrutivo para **uso exclusivo em ambiente de testes**. Ele remove todos os registros respeitando a ordem das chaves estrangeiras e reinicia os contadores `AUTO_INCREMENT`, mantendo a estrutura das tabelas intacta.

* Se executar por uma interface gráfica como o **MySQL Workbench** com modo seguro ativo, rode antes (apenas em ambiente de teste):
  ```sql
  SET SQL_SAFE_UPDATES = 0;
  ```
* **Ordem recomendada ao resetar:**
  1. Execute `scripts/reset_dados_teste.sql`.
  2. Reaplique `scripts/seed_inicial.sql` para repopular as 5 UBSs, usuários, horários e conteúdos iniciais.

---

## Status Atual e Próximos Passos

O sistema encontra-se com seus fluxos locais completos e funcionais.

Próximos passos planejados:

- Implementação de documentação viva da API utilizando Swagger/OpenAPI.
- Ampliação da suíte de testes automatizados (unitários e de integração).
- Melhorias adicionais de responsividade nos painéis administrativos.

---

## 📸 Demonstração do Sistema

### Portal Público (`index.html`)
Página inicial institucional com conteúdos reais do MySQL (artigos, notícias e comunicados), modal de leitura expandida, banner de cookies e acessibilidade (VLibras).

![Portal Público do AgendaSUS](docs/screenshots/01-portal-publico.svg)

### Portal do Paciente
Visão centralizada para agendamento de consultas e exames nas 5 UBSs do DF, cancelamento com motivo, Carteira de Documentos imprimível e solicitação de alteração de dados sensíveis (LGPD).

![Portal do Paciente do AgendaSUS](docs/screenshots/02-dashboard-paciente.svg)

### Portal do Médico
Fluxo de agenda e atendimento clínico com histórico do paciente, evolução, prescrição, atestado, solicitação de exames e gestão de conteúdos.

![Portal do Médico do AgendaSUS](docs/screenshots/03-dashboard-medico.svg)

### Painel Administrativo (Diretor Geral)
Gestão de unidades, médicos, usuários e conteúdos públicos, além da fila de aprovação de solicitações sensíveis e trilha de auditoria.

![Painel Administrativo do Diretor Geral no AgendaSUS](docs/screenshots/04-dashboard-diretor.svg)

---

## Autor

Arthur Felipe da Silva Matos

Desenvolvedor de Software | Análise e Desenvolvimento de Sistemas

LinkedIn: https://www.linkedin.com/in/arthurfelipe-dev | Portfólio: https://arthurfelipe.dev.br/

## Licença

Este projeto é de código aberto e está licenciado sob os termos da licença MIT.

*"A tecnologia só alcança seu verdadeiro propósito quando é utilizada para facilitar a vida das pessoas."*
