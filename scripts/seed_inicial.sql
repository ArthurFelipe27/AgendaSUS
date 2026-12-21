-- =============================================================================
-- AgendaSUS - Script SQL Idempotente de Seed Inicial (Homologação / Testes)
-- =============================================================================
-- Popula e padroniza de forma segura para reexecução:
--   - 5 Unidades Básicas de Saúde (Sobradinho, Gama, Asa Norte, Asa Sul, Taguatinga)
--   - 1 Diretor Geral (ROLE_DIRETOR -> usuario + diretor)
--   - 3 Médicos (ROLE_MEDICO -> usuario + medico, nomes SEM prefixo Dr./Dra.)
--   - Horários disponíveis (JSON compatível com HorarioDisponivelDTO)
--
-- Senha em texto plano de homologação para todos os usuários abaixo:
--   AgendaSUS@2026
-- IMPORTANTE: Troque as senhas imediatamente em ambiente de produção.
-- =============================================================================

SET NAMES utf8mb4;

START TRANSACTION;

SET @SENHA_HASH_PADRAO = '$2a$10$oV1fE/RtJNDNlKS2j0KFfOfY4JNMEtvfSqQxYwsXV.CRa2b.0PsPm';

-- -----------------------------------------------------------------------------
-- 1. Unidades Básicas de Saúde (5 UBSs do DF - idempotente por nome)
-- -----------------------------------------------------------------------------
INSERT INTO unidade_saude (nome, endereco, regiao_administrativa, cep, telefone, criado_em, atualizado_em)
SELECT 'UBS Sobradinho', 'Quadra 14, Área Especial 22/23 - Sobradinho', 'Sobradinho', '73015132', '(61) 3387-1100', NOW(6), NOW(6)
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM unidade_saude WHERE nome = 'UBS Sobradinho');

INSERT INTO unidade_saude (nome, endereco, regiao_administrativa, cep, telefone, criado_em, atualizado_em)
SELECT 'UBS Gama', 'Setor Central, Área Especial 01 - Gama', 'Gama', '72405610', '(61) 3384-2200', NOW(6), NOW(6)
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM unidade_saude WHERE nome = 'UBS Gama');

INSERT INTO unidade_saude (nome, endereco, regiao_administrativa, cep, telefone, criado_em, atualizado_em)
SELECT 'UBS Asa Norte', 'SGAN 905, Módulo D - Asa Norte', 'Plano Piloto', '70790050', '(61) 3326-3300', NOW(6), NOW(6)
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM unidade_saude WHERE nome = 'UBS Asa Norte');

INSERT INTO unidade_saude (nome, endereco, regiao_administrativa, cep, telefone, criado_em, atualizado_em)
SELECT 'UBS Asa Sul', 'SGAS 612, Lote 38/39 - Asa Sul', 'Plano Piloto', '70200720', '(61) 3345-4400', NOW(6), NOW(6)
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM unidade_saude WHERE nome = 'UBS Asa Sul');

INSERT INTO unidade_saude (nome, endereco, regiao_administrativa, cep, telefone, criado_em, atualizado_em)
SELECT 'UBS Taguatinga', 'QNA 02, Área Especial - Taguatinga Norte', 'Taguatinga', '72110020', '(61) 3352-5500', NOW(6), NOW(6)
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM unidade_saude WHERE nome = 'UBS Taguatinga');

SELECT id INTO @id_ubs_asa_sul FROM unidade_saude WHERE nome = 'UBS Asa Sul' LIMIT 1;
SELECT id INTO @id_ubs_asa_norte FROM unidade_saude WHERE nome = 'UBS Asa Norte' LIMIT 1;
SELECT id INTO @id_ubs_taguatinga FROM unidade_saude WHERE nome = 'UBS Taguatinga' LIMIT 1;

-- -----------------------------------------------------------------------------
-- 2. Diretor Geral (ROLE_DIRETOR)
-- -----------------------------------------------------------------------------
INSERT INTO usuario (nome, email, senha_hash, cpf, crm, role, ativo, criado_em, atualizado_em)
SELECT
    'Diretor Geral AgendaSUS',
    'diretor.geral@agendasus.local',
    @SENHA_HASH_PADRAO,
    '11122233300',
    NULL,
    'DIRETOR',
    b'1',
    NOW(6),
    NOW(6)
FROM DUAL
WHERE NOT EXISTS (
    SELECT 1 FROM usuario
    WHERE email = 'diretor.geral@agendasus.local'
       OR cpf = '11122233300'
);

SELECT id INTO @id_diretor_geral
FROM usuario
WHERE email = 'diretor.geral@agendasus.local'
LIMIT 1;

INSERT INTO diretor (id_usuario, cargo, criado_em, atualizado_em)
SELECT @id_diretor_geral, 'Diretor Geral', NOW(6), NOW(6)
FROM DUAL
WHERE @id_diretor_geral IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM diretor WHERE id_usuario = @id_diretor_geral);

-- -----------------------------------------------------------------------------
-- 3. Médico 1 - Clínico Geral (nome padronizado SEM Dr./Dra.)
-- -----------------------------------------------------------------------------
SET @HORARIOS_MEDICO_1 = '{"dias":[{"dia":"SEGUNDA","horarios":["08:00","09:00","10:00","14:00","15:00"]},{"dia":"QUARTA","horarios":["08:00","09:00","10:00","14:00","15:00"]},{"dia":"SEXTA","horarios":["08:00","09:00","10:00"]}]}';

INSERT INTO usuario (nome, email, senha_hash, cpf, crm, role, ativo, criado_em, atualizado_em)
SELECT
    'Carlos Eduardo Silva',
    'dr.carlos.silva@agendasus.local',
    @SENHA_HASH_PADRAO,
    '22233344401',
    'CRM-DF 10001',
    'MEDICO',
    b'1',
    NOW(6),
    NOW(6)
FROM DUAL
WHERE NOT EXISTS (
    SELECT 1 FROM usuario
    WHERE email = 'dr.carlos.silva@agendasus.local'
       OR cpf = '22233344401'
       OR crm = 'CRM-DF 10001'
);

SELECT id INTO @id_medico_1
FROM usuario
WHERE email = 'dr.carlos.silva@agendasus.local'
LIMIT 1;

-- Higieniza nome se já existia com prefixo Dr./Dra. de carga anterior
UPDATE usuario
SET nome = 'Carlos Eduardo Silva', atualizado_em = NOW(6)
WHERE id = @id_medico_1 AND nome <> 'Carlos Eduardo Silva';

INSERT INTO medico (id_usuario, especialidade, id_unidade, horarios_disponiveis, criado_em, atualizado_em)
SELECT @id_medico_1, 'Clínico Geral', @id_ubs_asa_sul, @HORARIOS_MEDICO_1, NOW(6), NOW(6)
FROM DUAL
WHERE @id_medico_1 IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM medico WHERE id_usuario = @id_medico_1);

UPDATE medico
SET horarios_disponiveis = @HORARIOS_MEDICO_1,
    id_unidade = COALESCE(id_unidade, @id_ubs_asa_sul),
    atualizado_em = NOW(6)
WHERE id_usuario = @id_medico_1
  AND (horarios_disponiveis IS NULL OR JSON_LENGTH(horarios_disponiveis, '$.dias') = 0);

-- -----------------------------------------------------------------------------
-- 4. Médico 2 - Pediatria (nome padronizado SEM Dr./Dra.)
-- -----------------------------------------------------------------------------
SET @HORARIOS_MEDICO_2 = '{"dias":[{"dia":"TERCA","horarios":["08:30","09:30","10:30","14:00","15:00","16:00"]},{"dia":"QUINTA","horarios":["08:30","09:30","10:30","14:00","15:00","16:00"]}]}';

INSERT INTO usuario (nome, email, senha_hash, cpf, crm, role, ativo, criado_em, atualizado_em)
SELECT
    'Mariana Costa Mendes',
    'dra.mariana.costa@agendasus.local',
    @SENHA_HASH_PADRAO,
    '22233344402',
    'CRM-DF 10002',
    'MEDICO',
    b'1',
    NOW(6),
    NOW(6)
FROM DUAL
WHERE NOT EXISTS (
    SELECT 1 FROM usuario
    WHERE email = 'dra.mariana.costa@agendasus.local'
       OR cpf = '22233344402'
       OR crm = 'CRM-DF 10002'
);

SELECT id INTO @id_medico_2
FROM usuario
WHERE email = 'dra.mariana.costa@agendasus.local'
LIMIT 1;

UPDATE usuario
SET nome = 'Mariana Costa Mendes', atualizado_em = NOW(6)
WHERE id = @id_medico_2 AND nome <> 'Mariana Costa Mendes';

INSERT INTO medico (id_usuario, especialidade, id_unidade, horarios_disponiveis, criado_em, atualizado_em)
SELECT @id_medico_2, 'Pediatria', @id_ubs_asa_norte, @HORARIOS_MEDICO_2, NOW(6), NOW(6)
FROM DUAL
WHERE @id_medico_2 IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM medico WHERE id_usuario = @id_medico_2);

UPDATE medico
SET horarios_disponiveis = @HORARIOS_MEDICO_2,
    id_unidade = COALESCE(id_unidade, @id_ubs_asa_norte),
    atualizado_em = NOW(6)
WHERE id_usuario = @id_medico_2
  AND (horarios_disponiveis IS NULL OR JSON_LENGTH(horarios_disponiveis, '$.dias') = 0);

-- -----------------------------------------------------------------------------
-- 5. Médico 3 - Cardiologia (nome padronizado SEM Dr./Dra.)
-- -----------------------------------------------------------------------------
SET @HORARIOS_MEDICO_3 = '{"dias":[{"dia":"SEGUNDA","horarios":["09:00","10:00","11:00","15:00","16:00"]},{"dia":"TERCA","horarios":["09:00","10:00","11:00"]},{"dia":"QUINTA","horarios":["09:00","10:00","11:00","15:00","16:00"]}]}';

INSERT INTO usuario (nome, email, senha_hash, cpf, crm, role, ativo, criado_em, atualizado_em)
SELECT
    'Rafael Oliveira Santos',
    'dr.rafael.oliveira@agendasus.local',
    @SENHA_HASH_PADRAO,
    '22233344403',
    'CRM-DF 10003',
    'MEDICO',
    b'1',
    NOW(6),
    NOW(6)
FROM DUAL
WHERE NOT EXISTS (
    SELECT 1 FROM usuario
    WHERE email = 'dr.rafael.oliveira@agendasus.local'
       OR cpf = '22233344403'
       OR crm = 'CRM-DF 10003'
);

SELECT id INTO @id_medico_3
FROM usuario
WHERE email = 'dr.rafael.oliveira@agendasus.local'
LIMIT 1;

UPDATE usuario
SET nome = 'Rafael Oliveira Santos', atualizado_em = NOW(6)
WHERE id = @id_medico_3 AND nome <> 'Rafael Oliveira Santos';

INSERT INTO medico (id_usuario, especialidade, id_unidade, horarios_disponiveis, criado_em, atualizado_em)
SELECT @id_medico_3, 'Cardiologia', @id_ubs_taguatinga, @HORARIOS_MEDICO_3, NOW(6), NOW(6)
FROM DUAL
WHERE @id_medico_3 IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM medico WHERE id_usuario = @id_medico_3);

UPDATE medico
SET horarios_disponiveis = @HORARIOS_MEDICO_3,
    id_unidade = COALESCE(id_unidade, @id_ubs_taguatinga),
    atualizado_em = NOW(6)
WHERE id_usuario = @id_medico_3
  AND (horarios_disponiveis IS NULL OR JSON_LENGTH(horarios_disponiveis, '$.dias') = 0);

-- -----------------------------------------------------------------------------
-- 6. Conteúdos Públicos Iniciais (status PUBLICADO, tipos ARTIGO / NOTICIA / OUTRO)
-- -----------------------------------------------------------------------------
INSERT INTO conteudo (id_usuario, tipo, titulo, corpo, publicado_em, status, criado_em)
SELECT
    @id_diretor_geral,
    'ARTIGO',
    'Campanha Nacional de Vacinação contra a Influenza',
    'Todas as Unidades Básicas de Saúde do Distrito Federal estão aplicando a vacina contra a gripe.\n\nO atendimento prioritário contempla idosos, gestantes, crianças, puérperas e profissionais da saúde. Para se vacinar, apresente documento oficial com foto e, se possível, a caderneta de vacinação.',
    DATE_SUB(NOW(6), INTERVAL 2 DAY),
    'PUBLICADO',
    NOW(6)
FROM DUAL
WHERE @id_diretor_geral IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM conteudo WHERE titulo = 'Campanha Nacional de Vacinação contra a Influenza');

INSERT INTO conteudo (id_usuario, tipo, titulo, corpo, publicado_em, status, criado_em)
SELECT
    @id_medico_1,
    'ARTIGO',
    'Prevenção contra a Dengue no período de chuvas',
    'Com o aumento das chuvas, redobre os cuidados contra o mosquito Aedes aegypti.\n\nElimine água parada em vasos, calhas, pneus e recipientes descobertos. Em caso de febre alta, dor no corpo ou atrás dos olhos, procure a UBS mais próxima para avaliação clínica.',
    DATE_SUB(NOW(6), INTERVAL 4 DAY),
    'PUBLICADO',
    NOW(6)
FROM DUAL
WHERE @id_medico_1 IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM conteudo WHERE titulo = 'Prevenção contra a Dengue no período de chuvas');

INSERT INTO conteudo (id_usuario, tipo, titulo, corpo, publicado_em, status, criado_em)
SELECT
    @id_medico_2,
    'ARTIGO',
    'Multivacinação para Crianças e Adolescentes',
    'Manter a caderneta de vacinação atualizada protege contra doenças graves como poliomielite, sarampo, meningite e HPV.\n\nAs salas de vacina das UBSs de Sobradinho, Gama, Asa Norte, Asa Sul e Taguatinga estão abertas de segunda a sexta-feira.',
    DATE_SUB(NOW(6), INTERVAL 6 DAY),
    'PUBLICADO',
    NOW(6)
FROM DUAL
WHERE @id_medico_2 IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM conteudo WHERE titulo = 'Multivacinação para Crianças e Adolescentes');

INSERT INTO conteudo (id_usuario, tipo, titulo, corpo, publicado_em, status, criado_em)
SELECT
    @id_diretor_geral,
    'NOTICIA',
    'Agendamento digital integrado disponível nas UBSs do DF',
    'O portal AgendaSUS já permite que cidadãos cadastrados consultem a disponibilidade de médicos por especialidade e unidade de saúde, realizando a marcação de consultas de forma online.\n\nO acompanhamento de histórico clínico, prescrições, exames e atestados também fica centralizado no painel do paciente.',
    DATE_SUB(NOW(6), INTERVAL 1 DAY),
    'PUBLICADO',
    NOW(6)
FROM DUAL
WHERE @id_diretor_geral IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM conteudo WHERE titulo = 'Agendamento digital integrado disponível nas UBSs do DF');

INSERT INTO conteudo (id_usuario, tipo, titulo, corpo, publicado_em, status, criado_em)
SELECT
    @id_medico_3,
    'NOTICIA',
    'Programa Farmácia Popular amplia lista de medicamentos gratuitos',
    'Medicamentos essenciais para hipertensão, diabetes, asma e uso contínuo seguem disponíveis gratuitamente pelo Programa Farmácia Popular.\n\nBasta apresentar receita médica dentro do prazo de validade, CPF e documento oficial com foto em uma farmácia credenciada.',
    DATE_SUB(NOW(6), INTERVAL 3 DAY),
    'PUBLICADO',
    NOW(6)
FROM DUAL
WHERE @id_medico_3 IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM conteudo WHERE titulo = 'Programa Farmácia Popular amplia lista de medicamentos gratuitos');

INSERT INTO conteudo (id_usuario, tipo, titulo, corpo, publicado_em, status, criado_em)
SELECT
    @id_diretor_geral,
    'NOTICIA',
    'UBS Asa Sul e UBS Taguatinga ampliam oferta de consultas clínicas',
    'Para reduzir o tempo de espera na atenção primária, novas grades semanais de atendimento foram disponibilizadas para Clínica Geral, Pediatria e Cardiologia.\n\nAcesse seu painel de paciente para verificar os horários livres.',
    DATE_SUB(NOW(6), INTERVAL 5 DAY),
    'PUBLICADO',
    NOW(6)
FROM DUAL
WHERE @id_diretor_geral IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM conteudo WHERE titulo = 'UBS Asa Sul e UBS Taguatinga ampliam oferta de consultas clínicas');

INSERT INTO conteudo (id_usuario, tipo, titulo, corpo, publicado_em, status, criado_em)
SELECT
    @id_diretor_geral,
    'OUTRO',
    'Comunicado: Manutenção programada no portal neste domingo',
    'Informamos que o sistema AgendaSUS passará por manutenção preventiva das 00h às 03h deste domingo.\n\nDurante essa janela, o agendamento online poderá ficar temporariamente indisponível. Consultas já confirmadas permanecem válidas.',
    DATE_SUB(NOW(6), INTERVAL 12 HOUR),
    'PUBLICADO',
    NOW(6)
FROM DUAL
WHERE @id_diretor_geral IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM conteudo WHERE titulo = 'Comunicado: Manutenção programada no portal neste domingo');

INSERT INTO conteudo (id_usuario, tipo, titulo, corpo, publicado_em, status, criado_em)
SELECT
    @id_diretor_geral,
    'OUTRO',
    'Aviso: Atualização de dados sensíveis agora com validação da Diretoria',
    'Em conformidade com a LGPD, solicitações de alteração de CPF, data de nascimento, nome completo, nome social e gênero devem ser enviadas pelo menu Meu Perfil com justificativa para análise da diretoria.',
    DATE_SUB(NOW(6), INTERVAL 6 HOUR),
    'PUBLICADO',
    NOW(6)
FROM DUAL
WHERE @id_diretor_geral IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM conteudo WHERE titulo = 'Aviso: Atualização de dados sensíveis agora com validação da Diretoria');

COMMIT;
