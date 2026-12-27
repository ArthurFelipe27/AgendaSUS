package br.com.tcc.agendasus.controller;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDateTime;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import br.com.tcc.agendasus.model.entity.Conteudo;
import br.com.tcc.agendasus.model.entity.Usuario;
import br.com.tcc.agendasus.model.enums.StatusConteudo;
import br.com.tcc.agendasus.model.enums.TipoConteudo;
import br.com.tcc.agendasus.repository.ConteudoRepository;
import br.com.tcc.agendasus.service.UsuarioService;

class PublicControllerTest {

    @Test
    void deveConsultarApenasPublicadosNoBancoSemChamarFindAll() throws Exception {
        ConteudoRepository conteudoRepository = mock(ConteudoRepository.class);
        UsuarioService usuarioService = mock(UsuarioService.class);

        Usuario autor = new Usuario();
        autor.setNome("Diretor Geral");

        Conteudo publicado = new Conteudo();
        publicado.setId(1L);
        publicado.setTitulo("Campanha de Vacinação");
        publicado.setCorpo("Texto oficial");
        publicado.setTipo(TipoConteudo.ARTIGO);
        publicado.setStatus(StatusConteudo.PUBLICADO);
        publicado.setPublicadoEm(LocalDateTime.of(2026, 4, 20, 10, 0));
        publicado.setAutor(autor);

        when(conteudoRepository.findAllByStatusOrderByPublicadoEmDesc(StatusConteudo.PUBLICADO))
                .thenReturn(List.of(publicado));

        MockMvc mockMvc = MockMvcBuilders
                .standaloneSetup(new PublicController(conteudoRepository, usuarioService))
                .build();

        mockMvc.perform(get("/api/public/conteudos"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(1))
                .andExpect(jsonPath("$[0].titulo").value("Campanha de Vacinação"))
                .andExpect(jsonPath("$[0].tipo").value("ARTIGO"))
                .andExpect(jsonPath("$[0].autor").value("Diretor Geral"));

        verify(conteudoRepository).findAllByStatusOrderByPublicadoEmDesc(StatusConteudo.PUBLICADO);
        verify(conteudoRepository, never()).findAll();
    }
}
