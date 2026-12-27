package br.com.tcc.agendasus.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.temporal.TemporalAdjusters;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.fasterxml.jackson.databind.ObjectMapper;

import br.com.tcc.agendasus.config.exception.GlobalExceptionHandler;
import br.com.tcc.agendasus.controller.AgendamentoController;
import br.com.tcc.agendasus.controller.ExameController;
import br.com.tcc.agendasus.dto.DTOs.AgendamentoCadastroDTO;
import br.com.tcc.agendasus.model.entity.Agendamento;
import br.com.tcc.agendasus.model.entity.Medico;
import br.com.tcc.agendasus.model.entity.Paciente;
import br.com.tcc.agendasus.model.entity.Usuario;
import br.com.tcc.agendasus.model.enums.Role;
import br.com.tcc.agendasus.model.enums.StatusAgendamento;
import br.com.tcc.agendasus.repository.AgendamentoRepository;
import br.com.tcc.agendasus.repository.AtestadoRepository;
import br.com.tcc.agendasus.repository.ExameRepository;
import br.com.tcc.agendasus.repository.FichaMedicaRepository;
import br.com.tcc.agendasus.repository.MedicoRepository;
import br.com.tcc.agendasus.repository.PacienteRepository;
import br.com.tcc.agendasus.repository.PrescricaoRepository;

class AgendamentoConflitoTest {

    @Test
    void deveBloquearSlotOcupadoEPermitirReagendamentoQuandoAnteriorFoiCancelado() {
        AgendamentoRepository agendamentoRepo = mock(AgendamentoRepository.class);
        PacienteRepository pacienteRepo = mock(PacienteRepository.class);
        MedicoRepository medicoRepo = mock(MedicoRepository.class);
        AuthorizationService authService = mock(AuthorizationService.class);
        AuditoriaService auditoriaService = mock(AuditoriaService.class);

        AgendamentoService service = new AgendamentoService(
                agendamentoRepo,
                mock(FichaMedicaRepository.class),
                pacienteRepo,
                medicoRepo,
                new ObjectMapper(),
                mock(ExameRepository.class),
                mock(PrescricaoRepository.class),
                mock(AtestadoRepository.class),
                authService,
                auditoriaService);

        Usuario uPaciente = new Usuario();
        uPaciente.setId(10L);
        uPaciente.setNome("Paciente Teste");
        uPaciente.setRole(Role.PACIENTE);

        Paciente paciente = new Paciente();
        paciente.setIdUsuario(10L);
        paciente.setUsuario(uPaciente);

        Usuario uMedico = new Usuario();
        uMedico.setId(20L);
        uMedico.setNome("Carlos Silva");
        uMedico.setRole(Role.MEDICO);

        Medico medico = new Medico();
        medico.setIdUsuario(20L);
        medico.setUsuario(uMedico);
        medico.setEspecialidade("Clínico Geral");
        medico.setHorariosDisponiveis("{\"dias\":[{\"dia\":\"SEGUNDA\",\"horarios\":[\"09:00\"]}]}");

        LocalDateTime proximaSegunda9h = LocalDate.now()
                .with(TemporalAdjusters.next(DayOfWeek.MONDAY))
                .atTime(LocalTime.of(9, 0));

        Authentication auth = mock(Authentication.class);
        when(authService.getUsuarioLogado(auth)).thenReturn(uPaciente);
        when(pacienteRepo.findById(10L)).thenReturn(Optional.of(paciente));
        when(medicoRepo.findById(20L)).thenReturn(Optional.of(medico));
        when(agendamentoRepo.countByPacienteIdUsuarioAndMedicoIdUsuarioAndStatusIn(
                eq(10L), eq(20L), any())).thenReturn(0L);

        AgendamentoCadastroDTO dto = new AgendamentoCadastroDTO(20L, proximaSegunda9h, "Dor de cabeça", 2, null, null);

        // 1. Slot ativo já ocupado -> lança IllegalArgumentException (mapeado para 409)
        when(agendamentoRepo.existsByMedicoIdUsuarioAndDataHoraAndStatusNot(20L, proximaSegunda9h, StatusAgendamento.CANCELADO))
                .thenReturn(true);

        assertThatThrownBy(() -> service.criarAgendamento(dto, auth))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Horário indisponível");

        // 2. Slot anterior estava CANCELADO -> existsBy...StatusNot(CANCELADO) retorna false -> permite novo agendamento
        when(agendamentoRepo.existsByMedicoIdUsuarioAndDataHoraAndStatusNot(20L, proximaSegunda9h, StatusAgendamento.CANCELADO))
                .thenReturn(false);
        when(agendamentoRepo.save(any(Agendamento.class))).thenAnswer(inv -> {
            Agendamento a = inv.getArgument(0);
            a.setId(99L);
            return a;
        });

        var resp = service.criarAgendamento(dto, auth);
        assertThat(resp.id()).isEqualTo(99L);
        assertThat(resp.status()).isEqualTo(StatusAgendamento.PENDENTE);

        // 3. Cancelamento limpa slotAtivo para liberar a constraint única uq_medico_slot_ativo
        Agendamento entidade = new Agendamento();
        entidade.setStatus(StatusAgendamento.PENDENTE);
        entidade.sincronizarSlotAtivo();
        assertThat(entidade.getSlotAtivo()).isTrue();

        entidade.setStatus(StatusAgendamento.CANCELADO);
        entidade.sincronizarSlotAtivo();
        assertThat(entidade.getSlotAtivo()).isNull();
    }

    @Test
    void deveRetornar409ConflictQuandoCorridaNoBancoViolarUniqueConstraintDeAgendamento() throws Exception {
        AgendamentoService agendamentoService = mock(AgendamentoService.class);
        when(agendamentoService.criarAgendamento(any(), any()))
                .thenThrow(new DataIntegrityViolationException(
                        "Duplicate entry '20-2026-12-28 09:00:00-1' for key 'agendamento.uq_medico_slot_ativo'"));

        MockMvc mockMvc = MockMvcBuilders.standaloneSetup(new AgendamentoController(agendamentoService))
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();

        String payload = """
                {
                  "idMedico": 20,
                  "dataHora": "2099-01-05T09:00:00",
                  "sintomas": "Febre"
                }
                """;

        mockMvc.perform(post("/api/agendamentos")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Horário indisponível. Este horário já foi agendado por outro paciente."));
    }

    @Test
    void deveRetornar409ConflictQuandoCorridaNoBancoViolarUniqueConstraintDeExame() throws Exception {
        ExameService exameService = mock(ExameService.class);
        when(exameService.agendarExame(any(), any()))
                .thenThrow(new DataIntegrityViolationException(
                        "Duplicate entry '1-2099-01-05 08:00:00-1' for key 'exame.uq_exame_unidade_slot_ativo'"));

        MockMvc mockMvc = MockMvcBuilders.standaloneSetup(new ExameController(exameService))
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();

        String payload = """
                {
                  "tipo": "Hemograma Completo",
                  "idUnidade": 1,
                  "dataHoraAgendada": "2099-01-05T08:00:00"
                }
                """;

        mockMvc.perform(post("/api/exames/agendar")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Este horário de exame já foi reservado nesta unidade. Escolha outro horário."));
    }
}
