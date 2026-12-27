package br.com.tcc.agendasus.controller;

import java.util.List; // <-- IMPORTAÇÃO ADICIONADA AQUI
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import br.com.tcc.agendasus.dto.DTOs.ConteudoPublicoDTO;
import br.com.tcc.agendasus.dto.DTOs.ForgotPasswordRequestDTO;
import br.com.tcc.agendasus.dto.DTOs.ResetPasswordRequestDTO;
import br.com.tcc.agendasus.model.entity.Conteudo;
import br.com.tcc.agendasus.model.enums.StatusConteudo;
import br.com.tcc.agendasus.repository.ConteudoRepository;
import br.com.tcc.agendasus.service.UsuarioService;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/public")
public class PublicController {

    private final ConteudoRepository conteudoRepository;
    private final UsuarioService usuarioService;

    // Injeção de dependências via construtor (Boa prática)
    public PublicController(ConteudoRepository conteudoRepository, UsuarioService usuarioService) {
        this.conteudoRepository = conteudoRepository;
        this.usuarioService = usuarioService;
    }

    /**
     * Endpoint aberto (sem necessidade de JWT) para alimentar o Portal de Curadoria.
     * Retorna apenas conteúdos marcados como PUBLICADO e mapeia para um DTO seguro.
     */
    @GetMapping("/conteudos")
    public ResponseEntity<List<ConteudoPublicoDTO>> listarConteudosPublicos() {
        List<Conteudo> conteudos = conteudoRepository.findAllByStatusOrderByPublicadoEmDesc(StatusConteudo.PUBLICADO);

        List<ConteudoPublicoDTO> conteudosDto = conteudos.stream()
                .map(c -> new ConteudoPublicoDTO(
                        c.getId(),
                        c.getTitulo(),
                        c.getCorpo(),
                        c.getTipo() != null ? c.getTipo().name() : "OUTRO",
                        c.getPublicadoEm(),
                        c.getAutor() != null ? c.getAutor().getNome() : "AgendaSUS"
                ))
                .collect(Collectors.toList());

        return ResponseEntity.ok(conteudosDto);
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<Map<String, String>> forgotPassword(@RequestBody @Valid ForgotPasswordRequestDTO dados) {
        String token = usuarioService.gerarTokenResetSenha(dados);
        Map<String, String> response = Map.of(
            "message", "Token de redefinição gerado. Em um sistema real, ele seria enviado para seu e-mail.",
            "resetToken", token
        );
        return ResponseEntity.ok(response);
    }

    @PostMapping("/reset-password")
    public ResponseEntity<Map<String, String>> resetPassword(@RequestBody @Valid ResetPasswordRequestDTO dados) {
        usuarioService.redefinirSenha(dados);
        return ResponseEntity.ok(Map.of("message", "Senha redefinida com sucesso!"));
    }
}