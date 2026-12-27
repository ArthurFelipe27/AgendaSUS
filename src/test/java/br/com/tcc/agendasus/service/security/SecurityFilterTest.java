package br.com.tcc.agendasus.service.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.context.SecurityContextHolder;

import br.com.tcc.agendasus.model.entity.Usuario;
import br.com.tcc.agendasus.model.enums.Role;
import br.com.tcc.agendasus.repository.UsuarioRepository;
import jakarta.servlet.FilterChain;

class SecurityFilterTest {

    private TokenService tokenService;
    private UsuarioRepository usuarioRepository;
    private SecurityFilter securityFilter;

    @BeforeEach
    void setUp() {
        SecurityContextHolder.clearContext();
        tokenService = mock(TokenService.class);
        usuarioRepository = mock(UsuarioRepository.class);
        securityFilter = new SecurityFilter(tokenService, usuarioRepository);
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void deveAutenticarUsuarioAtivoComTokenValido() throws Exception {
        Usuario ativo = new Usuario();
        ativo.setId(1L);
        ativo.setEmail("ativo@agendasus.local");
        ativo.setRole(Role.PACIENTE);
        ativo.setAtivo(true);

        when(tokenService.getSubject("jwt-valido")).thenReturn("ativo@agendasus.local");
        when(usuarioRepository.findByEmail("ativo@agendasus.local")).thenReturn(Optional.of(ativo));

        MockHttpServletRequest req = new MockHttpServletRequest();
        req.addHeader("Authorization", "Bearer jwt-valido");
        MockHttpServletResponse resp = new MockHttpServletResponse();
        FilterChain chain = mock(FilterChain.class);

        securityFilter.doFilterInternal(req, resp, chain);

        assertThat(SecurityContextHolder.getContext().getAuthentication()).isNotNull();
        assertThat(SecurityContextHolder.getContext().getAuthentication().getName()).isEqualTo("ativo@agendasus.local");
        verify(chain).doFilter(req, resp);
    }

    @Test
    void naoDeveAutenticarUsuarioInativoMesmoComTokenValido() throws Exception {
        Usuario inativo = new Usuario();
        inativo.setId(2L);
        inativo.setEmail("inativo@agendasus.local");
        inativo.setRole(Role.PACIENTE);
        inativo.setAtivo(false);

        when(tokenService.getSubject("jwt-inativo")).thenReturn("inativo@agendasus.local");
        when(usuarioRepository.findByEmail("inativo@agendasus.local")).thenReturn(Optional.of(inativo));

        MockHttpServletRequest req = new MockHttpServletRequest();
        req.addHeader("Authorization", "Bearer jwt-inativo");
        MockHttpServletResponse resp = new MockHttpServletResponse();
        FilterChain chain = mock(FilterChain.class);

        securityFilter.doFilterInternal(req, resp, chain);

        assertThat(SecurityContextHolder.getContext().getAuthentication()).isNull();
        verify(chain).doFilter(req, resp);
    }
}
