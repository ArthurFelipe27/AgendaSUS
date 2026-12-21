-- =============================================================================
-- AgendaSUS - SCRIPT DE LIMPEZA TOTAL DE DADOS (RESET DE REGISTROS)
-- =============================================================================
-- !!! AVISO CRÍTICO: USO EXCLUSIVO PARA AMBIENTE DE TESTES / HOMOLOGAÇÃO !!!
--
-- Este script APAGA TODOS OS REGISTROS de todas as tabelas do banco `agendasus`,
-- mantendo a estrutura das tabelas (DDL/constraints/índices) intacta e
-- reiniciando os contadores AUTO_INCREMENT.
--
-- NUNCA execute este script em ambiente de produção.
-- =============================================================================

SET NAMES utf8mb4;

START TRANSACTION;

SET SQL_SAFE_UPDATES = 0;

-- 1. Tabelas filhas de atendimento / pós-consulta / auditoria (respeitando ordem de FKs)
DELETE FROM auditoria_evento;
DELETE FROM solicitacao_alteracao_dados;
DELETE FROM atestado;
DELETE FROM exame;
DELETE FROM prescricao;

-- 2. Agendamentos e fichas médicas
DELETE FROM agendamento;
DELETE FROM ficha_medica;

-- 3. Conteúdos institucionais
DELETE FROM conteudo;

-- 4. Perfis específicos vinculados a usuario e unidade_saude
DELETE FROM paciente;
DELETE FROM medico;
DELETE FROM diretor;

-- 5. Tabelas raiz
DELETE FROM unidade_saude;
DELETE FROM usuario;

COMMIT;

-- Reinicia contadores AUTO_INCREMENT das tabelas com chave gerada
ALTER TABLE auditoria_evento AUTO_INCREMENT = 1;
ALTER TABLE solicitacao_alteracao_dados AUTO_INCREMENT = 1;
ALTER TABLE atestado AUTO_INCREMENT = 1;
ALTER TABLE exame AUTO_INCREMENT = 1;
ALTER TABLE prescricao AUTO_INCREMENT = 1;
ALTER TABLE agendamento AUTO_INCREMENT = 1;
ALTER TABLE ficha_medica AUTO_INCREMENT = 1;
ALTER TABLE conteudo AUTO_INCREMENT = 1;
ALTER TABLE unidade_saude AUTO_INCREMENT = 1;
ALTER TABLE usuario AUTO_INCREMENT = 1;

SET SQL_SAFE_UPDATES = 1;


