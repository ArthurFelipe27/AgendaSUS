package br.com.tcc.agendasus.controller;

import java.util.List;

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

import br.com.tcc.agendasus.dto.DTOs.DecisaoSolicitacaoDTO;
import br.com.tcc.agendasus.dto.DTOs.SolicitacaoAlteracaoCadastroDTO;
import br.com.tcc.agendasus.dto.DTOs.SolicitacaoAlteracaoResponseDTO;
import br.com.tcc.agendasus.model.enums.StatusSolicitacaoAlteracao;
import br.com.tcc.agendasus.service.SolicitacaoAlteracaoDadosService;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/solicitacoes-alteracao")
public class SolicitacaoAlteracaoDadosController {

    private final SolicitacaoAlteracaoDadosService service;

    public SolicitacaoAlteracaoDadosController(SolicitacaoAlteracaoDadosService service) {
        this.service = service;
    }

    @PostMapping
    public ResponseEntity<SolicitacaoAlteracaoResponseDTO> criar(
            @RequestBody @Valid SolicitacaoAlteracaoCadastroDTO dados,
            Authentication auth) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.criarSolicitacao(dados, auth));
    }

    @GetMapping("/minhas")
    public ResponseEntity<List<SolicitacaoAlteracaoResponseDTO>> listarMinhas(Authentication auth) {
        return ResponseEntity.ok(service.listarMinhasSolicitacoes(auth));
    }

    @GetMapping
    public ResponseEntity<List<SolicitacaoAlteracaoResponseDTO>> listarTodas(
            @RequestParam(required = false) StatusSolicitacaoAlteracao status) {
        return ResponseEntity.ok(service.listarTodas(status));
    }

    @PutMapping("/{id}/decidir")
    public ResponseEntity<SolicitacaoAlteracaoResponseDTO> decidir(
            @PathVariable Long id,
            @RequestBody @Valid DecisaoSolicitacaoDTO decisao,
            Authentication auth) {
        return ResponseEntity.ok(service.decidirSolicitacao(id, decisao, auth));
    }
}
