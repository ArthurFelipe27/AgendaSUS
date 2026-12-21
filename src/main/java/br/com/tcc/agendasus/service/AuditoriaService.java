package br.com.tcc.agendasus.service;

import java.util.List;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.com.tcc.agendasus.dto.DTOs.AuditoriaEventoResponseDTO;
import br.com.tcc.agendasus.model.entity.AuditoriaEvento;
import br.com.tcc.agendasus.model.entity.Usuario;
import br.com.tcc.agendasus.repository.AuditoriaEventoRepository;

@Service
public class AuditoriaService {

    private final AuditoriaEventoRepository auditoriaEventoRepository;

    public AuditoriaService(AuditoriaEventoRepository auditoriaEventoRepository) {
        this.auditoriaEventoRepository = auditoriaEventoRepository;
    }

    @Transactional
    public void registrarEvento(
            String tipoEvento,
            String entidade,
            Long entidadeId,
            Usuario solicitante,
            Usuario decisor,
            String camposAlterados,
            String justificativa) {
        AuditoriaEvento evento = new AuditoriaEvento();
        evento.setTipoEvento(tipoEvento);
        evento.setEntidade(entidade);
        evento.setEntidadeId(entidadeId);
        if (solicitante != null) {
            evento.setSolicitanteNome(solicitante.getNome());
            evento.setSolicitanteEmail(solicitante.getEmail());
        }
        if (decisor != null) {
            evento.setDecisorNome(decisor.getNome());
            evento.setDecisorEmail(decisor.getEmail());
        }
        evento.setCamposAlterados(camposAlterados);
        evento.setJustificativa(justificativa);
        auditoriaEventoRepository.save(evento);
    }

    @Transactional(readOnly = true)
    public List<AuditoriaEventoResponseDTO> listarEventosRecentes() {
        return auditoriaEventoRepository.findTop100ByOrderByCriadoEmDesc().stream()
                .map(AuditoriaEventoResponseDTO::new)
                .collect(Collectors.toList());
    }
}
