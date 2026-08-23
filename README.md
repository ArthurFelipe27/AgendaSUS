# AgendaSUS – Sistema de Agendamento de Consultas

![GitHub repo size](https://img.shields.io/github/repo-size/ArthurFelipe27/AgendaSUS?style=for-the-badge)
![GitHub language count](https://img.shields.io/github/languages/count/ArthurFelipe27/AgendaSUS?style=for-the-badge)
![GitHub last commit](https://img.shields.io/github/last-commit/ArthurFelipe27/AgendaSUS?style=for-the-badge)
![License](https://img.shields.io/github/license/ArthurFelipe27/AgendaSUS?style=for-the-badge)


> O **AgendaSUS** é uma plataforma digital inovadora projetada para modernizar e otimizar o fluxo de atendimento e a comunicação no Sistema Único de Saúde (SUS). O sistema reduz filas de espera, centraliza históricos médicos e facilita a gestão administrativa, conectando pacientes, médicos e diretores de unidades de saúde em um ambiente seguro e integrado.

**Acesso para Testes:** [https://agendasus.arthurfelipe.dev.br](https://agendasus.arthurfelipe.dev.br)

---

## Funcionalidades Principais

* **Portal Público de Comunicação:** Página inicial dinâmica onde cidadãos podem visualizar notícias, campanhas de vacinação e artigos de saúde publicados e validados pelas unidades de saúde, sem necessidade de login.
* **Prontuário Eletrônico Centralizado:** Médicos podem registrar e consultar o histórico completo do paciente, incluindo fichas médicas, exames, prescrições e atestados.
* **Gestão de Agendamentos:** Fluxo completo de solicitação, confirmação e cancelamento de consultas, com visualização segmentada por perfil.
* **Painel Administrativo (Diretores):** Cadastro e gestão de unidades de saúde, alocação de profissionais e moderação do conteúdo que será exibido no portal público.
* **Autenticação Segura:** Sistema de login com segregação de perfis (Paciente, Médico, Diretor) e proteção de rotas via tokens JWT.

---

## Melhorias Implementadas na Nova Versão

Esta versão representa uma evolução significativa em relação à arquitetura original do projeto, trazendo maturidade técnica e recursos voltados para produção:

1. **Criação do Portal Público:** Implementação de uma interface aberta (Landing Page) integrada a um novo fluxo de API (`PublicController`) que consome e exibe conteúdos validados pelo painel administrativo.
2. **Refatoração do Banco de Dados:** Evolução da modelagem de dados para maior consistência. Informações sensíveis de identificação, como `CPF` e `CRM`, foram centralizadas na tabela principal de `usuario`, reforçando as restrições de integridade (`NOT NULL` e `UNIQUE`).
3. **Infraestrutura em Contêineres:** Migração do ambiente de desenvolvimento local para uma arquitetura orquestrada via Docker e Docker Compose, garantindo padronização e facilidade de deploy.
4. **Nginx como Reverse Proxy:** Inserção de uma camada de servidor web (Nginx) para servir a interface com alta performance e rotear as requisições da API de forma segura para o backend em Spring Boot.
5. **Integração com Cloudflare Tunnels:** Configuração de túneis seguros para exposição da aplicação na internet com criptografia SSL, sem a necessidade de abertura de portas físicas no servidor de hospedagem.

---

## Arquitetura e Integrações

O sistema utiliza uma arquitetura **Monolítica** moderna, operando com uma API RESTful central que gerencia tanto as requisições autenticadas do sistema interno quanto as chamadas abertas do portal de notícias. 

### Fluxo de Dados e Integração
* **Frontend ↔ API:** A interface (HTML/CSS/Vanilla JS) utiliza a *Fetch API* para se comunicar com o backend de forma assíncrona.
* **Nginx ↔ Spring Boot:** O tráfego entra pelo servidor Nginx, que entrega os arquivos estáticos e atua como *Reverse Proxy*, redirecionando chamadas para `/api/*` e `/auth/*` para o contêiner Java.
* **API ↔ Banco de Dados:** A persistência é gerenciada pelo Hibernate (Spring Data JPA), comunicando-se com um banco de dados MySQL de forma transacional e segura.

### Regras de Negócio e Moderação (Página Pública)
O fluxo de conteúdos demonstra a separação de responsabilidades na API:
1. **Criação:** Um Diretor autenticado cadastra uma notícia através do painel. A requisição vai para o `ConteudoController` com o token JWT, sendo salva no banco de dados.
2. **Status:** O conteúdo utiliza um `StatusConteudo` (`RASCUNHO`, `PUBLICADO`, `DESATIVADO`).
3. **Consumo Público:** O visitante acessa a página inicial. O script `index.js` faz uma requisição para o `PublicController` (rota liberada no Spring Security), que filtra e retorna exclusivamente os conteúdos com status `PUBLICADO`.

---

## Tecnologias Utilizadas

**Backend:**
* Java (JDK 17+)
* Spring Boot 3.x (Web, Data JPA, Security)
* JWT (JSON Web Tokens) & BCrypt para segurança
* Maven

**Frontend:**
* HTML5 & CSS3
* JavaScript (Vanilla)

**Infraestrutura & Banco de Dados:**
* MySQL 8.0
* Docker & Docker Compose
* Nginx (Reverse Proxy)
* Cloudflare Tunnels

---

## Estrutura do Projeto

A organização dos arquivos reflete a segregação de responsabilidades entre infraestrutura, interface e lógica de negócios:

```text
AgendaSUS/
├── docker-compose.yml       # Orquestração dos contêineres (DB, Backend, Nginx)
├── Dockerfile               # Instruções de build da imagem do Spring Boot
├── nginx.conf               # Configurações de roteamento e proxy reverso
├── .env.example             # Modelo de variáveis de ambiente do sistema
├── pom.xml                  # Dependências do Maven
└── src/
    └── main/
        ├── java/br/com/tcc/agendasus/
        │   ├── config/      # Configurações globais (Segurança, Exceções)
        │   ├── controller/  # Endpoints REST (Agendamento, Conteúdo, Public, etc.)
        │   ├── dto/         # Objetos de transferência de dados
        │   ├── model/       # Entidades JPA e Enums
        │   ├── repository/  # Interfaces de acesso ao banco (Spring Data)
        │   ├── security/    # Filtros JWT e autenticação
        │   └── service/     # Regras de negócios
        └── resources/
            ├── application.properties  # Configurações do Spring
            └── static/                 # Arquivos do Frontend
                ├── css/
                ├── js/
                ├── index.html          # Portal Público
                └── *dashboard.html     # Painéis Administrativos

````

## Como Executar o Projeto Localmente  
Requisitos Necessários:  
- Docker e Docker Compose instalados.
- Git.

Passo a Passo
Clone o repositório:  
``git clone [https://github.com/ArthurFelipe27/AgendaSUS.git](https://github.com/ArthurFelipe27/AgendaSUS.git)``  
``cd AgendaSUS``  

Configure as Variáveis de Ambiente:  
Copie o arquivo de exemplo e crie o seu **.env** oficial. Preencha as senhas e chaves com dados seguros.


``cp .env.example .env``

Inicie os Contêineres:  
Execute o comando abaixo para realizar o build do backend e subir a infraestrutura completa (Banco de Dados, API e Nginx).


``docker-compose up -d --build``  

Acesse a Aplicação:

Portal Público: http://localhost:8080

Tela de Login: http://localhost:8080/login.html

>(Nota: Para desenvolvimento sem Docker, certifique-se de ter o MySQL e o JDK 17 configurados, instale as dependências via **./mvnw clean install** e execute a classe **AgendasusApiApplication.java**).

## Status Atual e Próximos Passos  
O sistema encontra-se com sua arquitetura base e fluxos críticos estáveis e funcionais.

Próximos passos planejados:

- Implementação de documentação viva da API utilizando Swagger/OpenAPI.

- Padronização do tratamento de validações de formulários no frontend.

- Melhorias na responsividade dos dashboards administrativos.

## 📸 Demonstração do Sistema

Portal Público (Notícias e Campanhas)

<img width="1902" height="1079" alt="Tela_Publica_1" src="https://github.com/user-attachments/assets/6fbd5fb3-e316-4572-bcdd-7915d26c013a" />


<img width="1905" height="1079" alt="Tela_Publica_2" src="https://github.com/user-attachments/assets/f8024092-ca80-487d-83b1-7317e8a1d56e" />


<img width="1904" height="1079" alt="Tela_Publica_3" src="https://github.com/user-attachments/assets/f8ac5e1e-1d7d-45c2-a21b-ee3c58de4063" />

Dashboard Médico 

<img width="1918" height="1079" alt="Tela_Medico" src="https://github.com/user-attachments/assets/7a741911-3f0a-4fe5-851d-bb24de846507" />

Dashboard Paciente 

<img width="1904" height="1079" alt="Tela_Paciente" src="https://github.com/user-attachments/assets/8feaea62-6e7e-4f89-9615-9d08eb946de9" />

Visão Administrativa do Diretor

<img width="1919" height="1079" alt="Tela_Admin" src="https://github.com/user-attachments/assets/b9fb4e92-c022-446b-9e5e-2b799716cfa0" />

## Autor
Arthur Felipe da Silva Matos

Desenvolvedor de Software | Análise e Desenvolvimento de Sistemas

LinkedIn: https://www.linkedin.com/in/arthurfelipe-dev | Portfólio https://arthurfelipe.dev.br/

## Licença
Este projeto é de código aberto e está licenciado sob os termos da licença MIT.

*"A tecnologia só alcança seu verdadeiro propósito quando é utilizada para facilitar a vida das pessoas."*
