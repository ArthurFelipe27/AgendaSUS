package br.com.tcc.agendasus.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.stream.Collectors;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.com.tcc.agendasus.dto.DTOs.AgendarExameDTO;
import br.com.tcc.agendasus.dto.DTOs.ExameResponseDTO;
import br.com.tcc.agendasus.dto.DTOs.ExameResultadoUpdateDTO;
import br.com.tcc.agendasus.model.entity.Agendamento;
import br.com.tcc.agendasus.model.entity.Exame;
import br.com.tcc.agendasus.model.entity.Medico;
import br.com.tcc.agendasus.model.entity.Paciente;
import br.com.tcc.agendasus.model.entity.UnidadeDeSaude;
import br.com.tcc.agendasus.model.entity.Usuario;
import br.com.tcc.agendasus.model.enums.Role;
import br.com.tcc.agendasus.model.enums.StatusExame;
import br.com.tcc.agendasus.repository.AgendamentoRepository;
import br.com.tcc.agendasus.repository.ExameRepository;
import br.com.tcc.agendasus.repository.MedicoRepository;
import br.com.tcc.agendasus.repository.PacienteRepository;
import br.com.tcc.agendasus.repository.UnidadeDeSaudeRepository;
import jakarta.persistence.EntityNotFoundException;

@Service
public class ExameService {

    private final ExameRepository repository;
    private final AgendamentoRepository agendamentoRepository;
    private final PacienteRepository pacienteRepository;
    private final MedicoRepository medicoRepository;
    private final UnidadeDeSaudeRepository unidadeRepository;
    private final AuthorizationService authorizationService;
    private final AuditoriaService auditoriaService;

    public ExameService(
            ExameRepository repository,
            AgendamentoRepository agendamentoRepository,
            PacienteRepository pacienteRepository,
            MedicoRepository medicoRepository,
            UnidadeDeSaudeRepository unidadeRepository,
            AuthorizationService authorizationService,
            AuditoriaService auditoriaService) {
        this.repository = repository;
        this.agendamentoRepository = agendamentoRepository;
        this.pacienteRepository = pacienteRepository;
        this.medicoRepository = medicoRepository;
        this.unidadeRepository = unidadeRepository;
        this.authorizationService = authorizationService;
        this.auditoriaService = auditoriaService;
    }

    @Transactional(readOnly = true)
    public List<ExameResponseDTO> listarMinhas(Authentication auth) {
        Usuario usuarioLogado = authorizationService.getUsuarioLogado(auth);
        List<Exame> lista;
        if (usuarioLogado.getRole() == Role.PACIENTE) {
            lista = repository.findAllByPacienteIdUsuarioOrderByCriadoEmDesc(usuarioLogado.getId());
        } else if (usuarioLogado.getRole() == Role.MEDICO) {
            lista = repository.findAllByMedicoIdUsuarioOrderByCriadoEmDesc(usuarioLogado.getId());
        } else {
            return List.of();
        }
        return lista.stream().map(ExameResponseDTO::new).collect(Collectors.toList());
    }

    @Transactional
    public ExameResponseDTO atualizarResultado(Long exameId, ExameResultadoUpdateDTO dados, Authentication auth) {
        Usuario usuarioLogado = authorizationService.getUsuarioLogado(auth);
        Exame exame = repository.findById(exameId)
                .orElseThrow(() -> new EntityNotFoundException("Exame não encontrado."));
        if (exame.getMedico() == null || !exame.getMedico().getIdUsuario().equals(usuarioLogado.getId())) {
            throw new AccessDeniedException("Você não tem permissão para atualizar o resultado deste exame.");
        }
        exame.setResultado(dados.resultado());
        exame.setStatus(StatusExame.CONCLUIDO);
        exame.sincronizarSlotAtivo();
        return new ExameResponseDTO(repository.save(exame));
    }

    @Transactional(readOnly = true)
    public List<ExameResponseDTO> buscarPorAgendamento(Long agendamentoId, Authentication auth) {
        Agendamento agendamento = agendamentoRepository.findById(agendamentoId)
                .orElseThrow(() -> new EntityNotFoundException("Agendamento não encontrado."));
        authorizationService.verificarSePodeAcessarAgendamento(auth, agendamento);
        return repository.findAllByAgendamentoId(agendamentoId)
                .stream()
                .map(ExameResponseDTO::new)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<LocalDateTime> listarHorariosOcupadosPorUnidade(Long unidadeId, LocalDate data) {
        LocalDate inicioData = (data != null) ? data : LocalDate.now();
        LocalDate fimData = (data != null) ? data : LocalDate.now().plusDays(14);
        LocalDateTime inicio = inicioData.atStartOfDay();
        LocalDateTime fim = fimData.atTime(LocalTime.MAX);

        return repository
                .findAllByUnidadeAgendadaIdAndStatusAndDataHoraAgendadaBetween(
                        unidadeId, StatusExame.AGENDADO, inicio, fim)
                .stream()
                .map(Exame::getDataHoraAgendada)
                .collect(Collectors.toList());
    }

    @Transactional
    public ExameResponseDTO agendarExameExistente(Long exameId, AgendarExameDTO dados, Authentication auth) {
        Usuario usuarioLogado = authorizationService.getUsuarioLogado(auth);
        if (usuarioLogado.getRole() != Role.PACIENTE) {
            throw new AccessDeniedException("Apenas pacientes podem agendar exames.");
        }

        Exame exame = repository.findById(exameId)
                .orElseThrow(() -> new EntityNotFoundException("Exame não encontrado."));

        if (!exame.getPaciente().getIdUsuario().equals(usuarioLogado.getId())) {
            throw new AccessDeniedException("Você não tem permissão para agendar um exame de outro paciente.");
        }

        StatusExame statusAtual = exame.getStatus() != null
                ? exame.getStatus()
                : (exame.getResultado() != null && !exame.getResultado().isBlank() ? StatusExame.CONCLUIDO : StatusExame.SOLICITADO);

        if (statusAtual == StatusExame.CONCLUIDO) {
            throw new IllegalArgumentException("Este exame já foi concluído e não pode ser agendado.");
        }

        UnidadeDeSaude unidade = unidadeRepository.findById(dados.idUnidade())
                .orElseThrow(() -> new EntityNotFoundException("Unidade de saúde não encontrada."));

        if (repository.existsByUnidadeAgendadaIdAndDataHoraAgendadaAndStatusAndIdNot(
                unidade.getId(), dados.dataHoraAgendada(), StatusExame.AGENDADO, exame.getId())) {
            throw new IllegalArgumentException("Este horário já está ocupado na unidade selecionada. Escolha outro horário.");
        }

        exame.setUnidadeAgendada(unidade);
        exame.setDataHoraAgendada(dados.dataHoraAgendada());
        exame.setDataRealizacao(dados.dataHoraAgendada().toLocalDate());
        exame.setStatus(StatusExame.AGENDADO);
        exame.sincronizarSlotAtivo();

        Exame salvo = repository.save(exame);

        auditoriaService.registrarEvento(
                "EXAME_AGENDADO_PACIENTE",
                "EXAME",
                salvo.getId(),
                usuarioLogado,
                null,
                "Exame: " + salvo.getTipo() + " | UBS: " + unidade.getNome() + " | Horário: " + dados.dataHoraAgendada(),
                "Status: " + statusAtual.name() + " -> AGENDADO"
        );

        return new ExameResponseDTO(salvo);
    }

    @Transactional
    public ExameResponseDTO agendarExame(AgendarExameDTO dados, Authentication auth) {
        if (dados.idExame() != null) {
            return agendarExameExistente(dados.idExame(), dados, auth);
        }

        Usuario usuarioLogado = authorizationService.getUsuarioLogado(auth);
        if (usuarioLogado.getRole() != Role.PACIENTE) {
            throw new AccessDeniedException("Apenas pacientes podem agendar exames.");
        }

        if (dados.tipo() == null || dados.tipo().isBlank()) {
            throw new IllegalArgumentException("Informe o tipo de exame ou selecione um exame solicitado.");
        }

        Paciente paciente = pacienteRepository.findById(usuarioLogado.getId())
                .orElseThrow(() -> new EntityNotFoundException("Paciente não encontrado para o usuário logado."));

        UnidadeDeSaude unidade = unidadeRepository.findById(dados.idUnidade())
                .orElseThrow(() -> new EntityNotFoundException("Unidade de saúde não encontrada."));

        if (repository.existsByUnidadeAgendadaIdAndDataHoraAgendadaAndStatus(
                unidade.getId(), dados.dataHoraAgendada(), StatusExame.AGENDADO)) {
            throw new IllegalArgumentException("Este horário já está ocupado na unidade selecionada. Escolha outro horário.");
        }

        Medico medicoResponsavel = resolverMedicoResponsavel(unidade.getId());

        Exame novoExame = new Exame();
        novoExame.setPaciente(paciente);
        novoExame.setMedico(medicoResponsavel);
        novoExame.setTipo(dados.tipo().trim());
        novoExame.setUnidadeAgendada(unidade);
        novoExame.setDataHoraAgendada(dados.dataHoraAgendada());
        novoExame.setDataRealizacao(dados.dataHoraAgendada().toLocalDate());
        novoExame.setStatus(StatusExame.AGENDADO);
        novoExame.sincronizarSlotAtivo();

        Exame salvo = repository.save(novoExame);

        auditoriaService.registrarEvento(
                "EXAME_AGENDADO_PACIENTE",
                "EXAME",
                salvo.getId(),
                usuarioLogado,
                null,
                "Exame: " + salvo.getTipo() + " | UBS: " + unidade.getNome() + " | Horário: " + dados.dataHoraAgendada(),
                "Agendamento direto de exame pelo paciente"
        );

        return new ExameResponseDTO(salvo);
    }

    private Medico resolverMedicoResponsavel(Long unidadeId) {
        List<Medico> medicos = medicoRepository.findAll();
        return medicos.stream()
                .filter(m -> m.getUsuario() != null && m.getUsuario().isAtivo()
                        && m.getUnidade() != null && unidadeId.equals(m.getUnidade().getId()))
                .findFirst()
                .or(() -> medicos.stream()
                        .filter(m -> m.getUsuario() != null && m.getUsuario().isAtivo())
                        .findFirst())
                .or(() -> medicos.stream().findFirst())
                .orElseThrow(() -> new IllegalArgumentException("Não há profissional médico cadastrado para vincular ao exame."));
    }
}
