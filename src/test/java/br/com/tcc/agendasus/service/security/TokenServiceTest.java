package br.com.tcc.agendasus.service.security;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.time.Instant;
import java.util.TimeZone;

import org.junit.jupiter.api.Test;

import com.auth0.jwt.JWT;
import com.auth0.jwt.algorithms.Algorithm;
import com.auth0.jwt.interfaces.DecodedJWT;

import br.com.tcc.agendasus.model.entity.Usuario;
import br.com.tcc.agendasus.model.enums.Role;

class TokenServiceTest {

    private static final String SECRET = "segredo-teste-agendasus-junit";

    @Test
    void deveGerarTokenComExpiracaoExataDeDuasHorasIndependenteDoFusoUtc() {
        TimeZone originalTz = TimeZone.getDefault();
        try {
            TimeZone.setDefault(TimeZone.getTimeZone("UTC"));

            TokenService tokenService = new TokenService(SECRET, 2);
            Usuario usuario = new Usuario();
            usuario.setEmail("paciente@agendasus.local");
            usuario.setRole(Role.PACIENTE);

            Instant antes = Instant.now();
            String token = tokenService.gerarToken(usuario);
            Instant depois = Instant.now();

            assertThat(tokenService.getSubject(token)).isEqualTo("paciente@agendasus.local");

            DecodedJWT decoded = JWT.decode(token);
            Instant expiresAt = decoded.getExpiresAtAsInstant();
            long segundosAteExpirar = Duration.between(antes, expiresAt).getSeconds();

            // Deve expirar em ~7200s (2h), sem o desvio antigo de +3h (18000s) em UTC
            assertThat(segundosAteExpirar).isBetween(7195L, 7205L);
            assertThat(expiresAt).isBeforeOrEqualTo(depois.plus(Duration.ofHours(2)).plusSeconds(2));
        } finally {
            TimeZone.setDefault(originalTz);
        }
    }

    @Test
    void deveRetornarNullParaTokenExpiradoOuAssinaturaInvalida() {
        TokenService tokenService = new TokenService(SECRET, 2);

        String tokenExpirado = JWT.create()
                .withIssuer("API AgendaSUS")
                .withSubject("paciente@agendasus.local")
                .withExpiresAt(Instant.now().minusSeconds(60))
                .sign(Algorithm.HMAC256(SECRET));

        String tokenAssinaturaErrada = JWT.create()
                .withIssuer("API AgendaSUS")
                .withSubject("paciente@agendasus.local")
                .withExpiresAt(Instant.now().plusSeconds(3600))
                .sign(Algorithm.HMAC256("outro-segredo"));

        assertThat(tokenService.getSubject(tokenExpirado)).isNull();
        assertThat(tokenService.getSubject(tokenAssinaturaErrada)).isNull();
    }
}
