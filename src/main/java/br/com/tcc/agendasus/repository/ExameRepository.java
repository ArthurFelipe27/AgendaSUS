package br.com.tcc.agendasus.repository;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import br.com.tcc.agendasus.model.entity.Exame;
import br.com.tcc.agendasus.model.enums.StatusExame;

@Repository
public interface ExameRepository extends JpaRepository<Exame, Long> {

    List<Exame> findAllByPacienteIdUsuario(Long pacienteId);

    List<Exame> findAllByPacienteIdUsuarioOrderByCriadoEmDesc(Long pacienteId);

    List<Exame> findAllByMedicoIdUsuario(Long medicoId);

    List<Exame> findAllByMedicoIdUsuarioOrderByCriadoEmDesc(Long medicoId);

    boolean existsByPacienteIdUsuario(Long pacienteId);

    List<Exame> findAllByAgendamentoId(Long agendamentoId);

    boolean existsByUnidadeAgendadaIdAndDataHoraAgendadaAndStatusAndIdNot(
            Long unidadeId, LocalDateTime dataHoraAgendada, StatusExame status, Long id);

    boolean existsByUnidadeAgendadaIdAndDataHoraAgendadaAndStatus(
            Long unidadeId, LocalDateTime dataHoraAgendada, StatusExame status);

    List<Exame> findAllByUnidadeAgendadaIdAndStatusAndDataHoraAgendadaBetween(
            Long unidadeId, StatusExame status, LocalDateTime inicio, LocalDateTime fim);
}
