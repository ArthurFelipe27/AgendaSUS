package br.com.tcc.agendasus.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import br.com.tcc.agendasus.model.entity.SolicitacaoAlteracaoDados;
import br.com.tcc.agendasus.model.enums.StatusSolicitacaoAlteracao;

public interface SolicitacaoAlteracaoDadosRepository extends JpaRepository<SolicitacaoAlteracaoDados, Long> {

    List<SolicitacaoAlteracaoDados> findAllByPacienteIdUsuarioOrderByCriadoEmDesc(Long pacienteId);

    List<SolicitacaoAlteracaoDados> findAllByOrderByCriadoEmDesc();

    List<SolicitacaoAlteracaoDados> findAllByStatusOrderByCriadoEmDesc(StatusSolicitacaoAlteracao status);
}
