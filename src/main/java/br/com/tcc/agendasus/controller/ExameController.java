package br.com.tcc.agendasus.controller;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import br.com.tcc.agendasus.dto.DTOs.AgendarExameDTO;
import br.com.tcc.agendasus.dto.DTOs.ExameResponseDTO;
import br.com.tcc.agendasus.dto.DTOs.ExameResultadoUpdateDTO;
import br.com.tcc.agendasus.service.ExameService;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/exames")
public class ExameController {

    private final ExameService service;

    public ExameController(ExameService service) {
        this.service = service;
    }

    @GetMapping("/meus")
    public ResponseEntity<List<ExameResponseDTO>> listarMinhas(Authentication auth) {
        return ResponseEntity.ok(service.listarMinhas(auth));
    }

    @PostMapping("/agendar")
    public ResponseEntity<ExameResponseDTO> agendarExame(
            @RequestBody @Valid AgendarExameDTO dados,
            Authentication auth) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.agendarExame(dados, auth));
    }

    @PutMapping("/{id}/agendar")
    public ResponseEntity<ExameResponseDTO> agendarExameExistente(
            @PathVariable Long id,
            @RequestBody @Valid AgendarExameDTO dados,
            Authentication auth) {
        return ResponseEntity.ok(service.agendarExameExistente(id, dados, auth));
    }

    @GetMapping("/unidades/{unidadeId}/horarios-ocupados")
    public ResponseEntity<List<LocalDateTime>> listarHorariosOcupados(
            @PathVariable Long unidadeId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate data) {
        return ResponseEntity.ok(service.listarHorariosOcupadosPorUnidade(unidadeId, data));
    }

    @PutMapping("/{id}/resultado")
    public ResponseEntity<ExameResponseDTO> atualizarResultado(
            @PathVariable Long id,
            @RequestBody @Valid ExameResultadoUpdateDTO dados,
            Authentication auth) {
        return ResponseEntity.ok(service.atualizarResultado(id, dados, auth));
    }

    @GetMapping("/agendamento/{id}")
    public ResponseEntity<List<ExameResponseDTO>> buscarPorAgendamento(
            @PathVariable Long id,
            Authentication auth) {
        return ResponseEntity.ok(service.buscarPorAgendamento(id, auth));
    }
}
