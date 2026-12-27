package br.com.tcc.agendasus.service.security;

import java.time.Duration;
import java.time.Instant;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.auth0.jwt.JWT;
import com.auth0.jwt.algorithms.Algorithm;
import com.auth0.jwt.exceptions.JWTCreationException;
import com.auth0.jwt.exceptions.JWTVerificationException;

import br.com.tcc.agendasus.model.entity.Usuario;

@Service
public class TokenService {

    private static final String ISSUER = "API AgendaSUS";

    private final String secret;
    private final Duration expirationDuration;

    public TokenService(
            @Value("${api.security.token.secret}") String secret,
            @Value("${api.security.token.expiration-hours:2}") long expirationHours) {
        this.secret = secret;
        this.expirationDuration = Duration.ofHours(expirationHours);
    }

    public String gerarToken(Usuario usuario) {
        try {
            Algorithm algoritmo = Algorithm.HMAC256(secret);
            Instant agora = Instant.now();
            return JWT.create()
                .withIssuer(ISSUER)
                .withSubject(usuario.getEmail())
                .withIssuedAt(agora)
                .withExpiresAt(dataExpiracao(agora))
                .sign(algoritmo);
        } catch (JWTCreationException exception) {
            throw new RuntimeException("Erro ao gerar token JWT", exception);
        }
    }

    public String getSubject(String tokenJWT) {
        try {
            Algorithm algoritmo = Algorithm.HMAC256(secret);
            return JWT.require(algoritmo)
                .withIssuer(ISSUER)
                .build()
                .verify(tokenJWT)
                .getSubject();
        } catch (JWTVerificationException exception) {
            return null;
        }
    }

    private Instant dataExpiracao(Instant referencia) {
        return referencia.plus(expirationDuration);
    }
}
