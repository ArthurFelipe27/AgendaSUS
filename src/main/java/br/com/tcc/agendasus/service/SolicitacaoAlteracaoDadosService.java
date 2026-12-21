package br.com.tcc.agendasus.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.com.tcc.agendasus.dto.DTOs.DecisaoSolicitacaoDTO;
import br.com.tcc.agendasus.dto.DTOs.SolicitacaoAlteracaoCadastroDTO;
import br.com.tcc.agendasus.dto.DTOs.SolicitacaoAlteracaoResponseDTO;
import br.com.tcc.agendasus.model.entity.Paciente;
import br.com.tcc.agendasus.model.entity.SolicitacaoAlteracaoDados;
import br.com.tcc.agendasus.model.entity.Usuario;
import br.com.tcc.agendasus.model.enums.Role;
import br.com.tcc.agendasus.model.enums.StatusSolicitacaoAlteracao;
import br.com.tcc.agendasus.repository.PacienteRepository;
import br.com.tcc.agendasus.repository.SolicitacaoAlteracaoDadosRepository;
import br.com.tcc.agendasus.repository.UsuarioRepository;
import jakarta.persistence.EntityNotFoundException;

@Service
public class SolicitacaoAlteracaoDadosService {

    private final SolicitacaoAlteracaoDadosRepository solicitacaoRepository;
    private final PacienteRepository pacienteRepository;
    private final UsuarioRepository usuarioRepository;
    private final AuthorizationService authorizationService;
    private final AuditoriaService auditoriaService;

    public SolicitacaoAlteracaoDadosService(
            SolicitacaoAlteracaoDadosRepository solicitacaoRepository,
            PacienteRepository pacienteRepository,
            UsuarioRepository usuarioRepository,
            AuthorizationService authorizationService,
            AuditoriaService auditoriaService) {
        this.solicitacaoRepository = solicitacaoRepository;
        this.pacienteRepository = pacienteRepository;
        this.usuarioRepository = usuarioRepository;
        this.authorizationService = authorizationService;
        this.auditoriaService = auditoriaService;
    }

    @Transactional
    public SolicitacaoAlteracaoResponseDTO criarSolicitacao(SolicitacaoAlteracaoCadastroDTO dados, Authentication auth) {
        Usuario usuarioLogado = authorizationService.getUsuarioLogado(auth);
        if (usuarioLogado.getRole() != Role.PACIENTE) {
            throw new AccessDeniedException("Apenas pacientes podem solicitar alteração de dados sensíveis.");
        }

        Paciente paciente = pacienteRepository.findById(usuarioLogado.getId())
                .orElseThrow(() -> new EntityNotFoundException("Dados do paciente não encontrados."));

        String nome = normalizarOpcional(dados.nomeSolicitado());
        String nomeSocial = normalizarOpcional(dados.nomeSocialSolicitado());
        String cpf = normalizarOpcional(dados.cpfSolicitado());
        if (cpf != null) {
            cpf = cpf.replaceAll("\\D", "");
            if (!isCpfValido(cpf)) {
                throw new IllegalArgumentException("CPF informado na solicitação é inválido.");
            }
            if (!cpf.equals(usuarioLogado.getCpf()) && usuarioRepository.existsByCpf(cpf)) {
                throw new IllegalArgumentException("O CPF solicitado já está cadastrado em outra conta.");
            }
        }
        if (nome != null && nome.length() < 3) {
            throw new IllegalArgumentException("O nome completo deve ter pelo menos 3 caracteres.");
        }
        if (dados.dataNascimentoSolicitada() != null && dados.dataNascimentoSolicitada().isAfter(LocalDate.now())) {
            throw new IllegalArgumentException("A data de nascimento não pode ser futura.");
        }

        boolean possuiAlgumCampo = nome != null
                || nomeSocial != null
                || cpf != null
                || dados.dataNascimentoSolicitada() != null
                || dados.sexoSolicitado() != null;

        if (!possuiAlgumCampo) {
            throw new IllegalArgumentException("Informe pelo menos um campo sensível para solicitar alteração.");
        }

        SolicitacaoAlteracaoDados solicitacao = new SolicitacaoAlteracaoDados();
        solicitacao.setPaciente(paciente);
        solicitacao.setNomeSolicitado(nome);
        solicitacao.setNomeSocialSolicitado(nomeSocial);
        solicitacao.setCpfSolicitado(cpf);
        solicitacao.setDataNascimentoSolicitada(dados.dataNascimentoSolicitada());
        solicitacao.setSexoSolicitado(dados.sexoSolicitado());
        solicitacao.setMotivo(dados.motivo().trim());
        solicitacao.setJustificativa(dados.justificativa().trim());
        solicitacao.setStatus(StatusSolicitacaoAlteracao.PENDENTE);

        SolicitacaoAlteracaoDados salva = solicitacaoRepository.save(solicitacao);

        List<String> camposSolicitados = new ArrayList<>();
        if (nome != null) camposSolicitados.add("Nome");
        if (nomeSocial != null) camposSolicitados.add("Nome Social");
        if (cpf != null) camposSolicitados.add("CPF");
        if (dados.dataNascimentoSolicitada() != null) camposSolicitados.add("Data de Nascimento");
        if (dados.sexoSolicitado() != null) camposSolicitados.add("Gênero/Sexo");

        auditoriaService.registrarEvento(
                "SOLICITACAO_DADOS_CRIADA",
                "SOLICITACAO_ALTERACAO_DADOS",
                salva.getId(),
                usuarioLogado,
                null,
                "Campos solicitados: " + String.join(", ", camposSolicitados),
                salva.getMotivo() + " — " + salva.getJustificativa()
        );

        return new SolicitacaoAlteracaoResponseDTO(salva);
    }

    @Transactional(readOnly = true)
    public List<SolicitacaoAlteracaoResponseDTO> listarMinhasSolicitacoes(Authentication auth) {
        Usuario usuarioLogado = authorizationService.getUsuarioLogado(auth);
        return solicitacaoRepository.findAllByPacienteIdUsuarioOrderByCriadoEmDesc(usuarioLogado.getId())
                .stream()
                .map(SolicitacaoAlteracaoResponseDTO::new)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<SolicitacaoAlteracaoResponseDTO> listarTodas(StatusSolicitacaoAlteracao status) {
        List<SolicitacaoAlteracaoDados> lista = (status != null)
                ? solicitacaoRepository.findAllByStatusOrderByCriadoEmDesc(status)
                : solicitacaoRepository.findAllByOrderByCriadoEmDesc();
        return lista.stream()
                .map(SolicitacaoAlteracaoResponseDTO::new)
                .collect(Collectors.toList());
    }

    @Transactional
    public SolicitacaoAlteracaoResponseDTO decidirSolicitacao(Long id, DecisaoSolicitacaoDTO decisao, Authentication auth) {
        Usuario diretor = authorizationService.getUsuarioLogado(auth);
        if (diretor.getRole() != Role.DIRETOR) {
            throw new AccessDeniedException("Apenas diretores podem decidir solicitações de alteração sensível.");
        }

        SolicitacaoAlteracaoDados solicitacao = solicitacaoRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Solicitação não encontrada com o ID: " + id));

        if (solicitacao.getStatus() != StatusSolicitacaoAlteracao.PENDENTE) {
            throw new IllegalArgumentException("Esta solicitação já foi decidida (Status: " + solicitacao.getStatus() + ").");
        }

        Paciente paciente = solicitacao.getPaciente();
        Usuario usuarioPaciente = paciente.getUsuario();
        String observacao = normalizarOpcional(decisao.observacao());

        solicitacao.setDecididoPor(diretor);
        solicitacao.setDecididoEm(LocalDateTime.now());
        solicitacao.setObservacaoDiretor(observacao);

        if (Boolean.TRUE.equals(decisao.aprovar())) {
            List<String> alteracoes = new ArrayList<>();

            if (solicitacao.getCpfSolicitado() != null
                    && !solicitacao.getCpfSolicitado().equals(usuarioPaciente.getCpf())) {
                if (usuarioRepository.existsByCpf(solicitacao.getCpfSolicitado())) {
                    throw new IllegalArgumentException("Não é possível aprovar: o CPF solicitado já está em uso.");
                }
                alteracoes.add("CPF: " + usuarioPaciente.getCpf() + " -> " + solicitacao.getCpfSolicitado());
                usuarioPaciente.setCpf(solicitacao.getCpfSolicitado());
            }

            if (solicitacao.getNomeSolicitado() != null) {
                alteracoes.add("Nome: " + usuarioPaciente.getNome() + " -> " + solicitacao.getNomeSolicitado());
                usuarioPaciente.setNome(solicitacao.getNomeSolicitado());
            }

            if (solicitacao.getNomeSocialSolicitado() != null) {
                String anterior = paciente.getNomeSocial() != null ? paciente.getNomeSocial() : "(vazio)";
                alteracoes.add("Nome Social: " + anterior + " -> " + solicitacao.getNomeSocialSolicitado());
                paciente.setNomeSocial(solicitacao.getNomeSocialSolicitado());
            }

            if (solicitacao.getDataNascimentoSolicitada() != null) {
                String anterior = paciente.getDataNascimento() != null ? paciente.getDataNascimento().toString() : "(vazio)";
                alteracoes.add("Data Nascimento: " + anterior + " -> " + solicitacao.getDataNascimentoSolicitada());
                paciente.setDataNascimento(solicitacao.getDataNascimentoSolicitada());
            }

            if (solicitacao.getSexoSolicitado() != null) {
                String anterior = paciente.getSexo() != null ? paciente.getSexo().name() : "(vazio)";
                alteracoes.add("Gênero/Sexo: " + anterior + " -> " + solicitacao.getSexoSolicitado().name());
                paciente.setSexo(solicitacao.getSexoSolicitado());
            }

            usuarioRepository.save(usuarioPaciente);
            pacienteRepository.save(paciente);
            solicitacao.setStatus(StatusSolicitacaoAlteracao.APROVADA);
            SolicitacaoAlteracaoDados salva = solicitacaoRepository.save(solicitacao);

            String resumoJustificativa = solicitacao.getMotivo() + " — " + solicitacao.getJustificativa()
                    + (observacao != null ? " | Obs. Diretor: " + observacao : "");

            auditoriaService.registrarEvento(
                    "SOLICITACAO_DADOS_APROVADA",
                    "SOLICITACAO_ALTERACAO_DADOS",
                    salva.getId(),
                    usuarioPaciente,
                    diretor,
                    alteracoes.isEmpty() ? "Sem alteração efetiva" : String.join("; ", alteracoes),
                    resumoJustificativa
            );

            return new SolicitacaoAlteracaoResponseDTO(salva);
        } else {
            solicitacao.setStatus(StatusSolicitacaoAlteracao.REJEITADA);
            SolicitacaoAlteracaoDados salva = solicitacaoRepository.save(solicitacao);

            String resumoJustificativa = solicitacao.getMotivo() + " — " + solicitacao.getJustificativa()
                    + (observacao != null ? " | Motivo rejeição: " + observacao : "");

            auditoriaService.registrarEvento(
                    "SOLICITACAO_DADOS_REJEITADA",
                    "SOLICITACAO_ALTERACAO_DADOS",
                    salva.getId(),
                    usuarioPaciente,
                    diretor,
                    "Solicitação rejeitada (nenhum dado alterado)",
                    resumoJustificativa
            );

            return new SolicitacaoAlteracaoResponseDTO(salva);
        }
    }

    private String normalizarOpcional(String valor) {
        if (valor == null) return null;
        String trimmed = valor.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private boolean isCpfValido(String cpf) {
        if (cpf == null || cpf.length() != 11 || cpf.matches("(\\d)\\1{10}")) {
            return false;
        }
        int soma = 0;
        for (int i = 0; i < 9; i++) {
            soma += Character.getNumericValue(cpf.charAt(i)) * (10 - i);
        }
        int dig1 = 11 - (soma % 11);
        if (dig1 >= 10) dig1 = 0;
        if (dig1 != Character.getNumericValue(cpf.charAt(9))) return false;

        soma = 0;
        for (int i = 0; i < 10; i++) {
            soma += Character.getNumericValue(cpf.charAt(i)) * (11 - i);
        }
        int dig2 = 11 - (soma % 11);
        if (dig2 >= 10) dig2 = 0;
        return dig2 == Character.getNumericValue(cpf.charAt(10));
    }
}
