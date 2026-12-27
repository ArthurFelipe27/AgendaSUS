package br.com.tcc.agendasus.config.exception;

import java.util.List;
import java.util.Locale;
import java.util.stream.Collectors;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import jakarta.persistence.EntityNotFoundException;

@RestControllerAdvice
public class GlobalExceptionHandler {

    private record ErrorResponse(String message) {

    }

    private record ValidationErrorResponse(String field, String message) {

    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<List<ValidationErrorResponse>> handleValidationExceptions(MethodArgumentNotValidException ex) {
        List<ValidationErrorResponse> errors = ex.getBindingResult().getFieldErrors().stream()
                .map(error -> new ValidationErrorResponse(error.getField(), error.getDefaultMessage()))
                .collect(Collectors.toList());
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(errors);
    }

    @ExceptionHandler(EntityNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleEntityNotFound(EntityNotFoundException ex) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new ErrorResponse(ex.getMessage()));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ErrorResponse> handleIllegalArgument(IllegalArgumentException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(new ErrorResponse(ex.getMessage()));
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ErrorResponse> handleDataIntegrityViolation(DataIntegrityViolationException ex) {
        Throwable root = ex.getMostSpecificCause();
        String rawMsg = (root != null && root.getMessage() != null)
                ? root.getMessage().toLowerCase(Locale.ROOT)
                : (ex.getMessage() != null ? ex.getMessage().toLowerCase(Locale.ROOT) : "");

        String mensagem;
        if (rawMsg.contains("uq_medico_slot")) {
            mensagem = "Horário indisponível. Este horário já foi agendado por outro paciente.";
        } else if (rawMsg.contains("uq_exame_unidade_slot")) {
            mensagem = "Este horário de exame já foi reservado nesta unidade. Escolha outro horário.";
        } else if (rawMsg.contains("cpf")) {
            mensagem = "CPF já cadastrado no sistema.";
        } else if (rawMsg.contains("email")) {
            mensagem = "E-mail já cadastrado no sistema.";
        } else {
            mensagem = "Conflito de dados: o registro ou horário informado já está em uso.";
        }
        return ResponseEntity.status(HttpStatus.CONFLICT).body(new ErrorResponse(mensagem));
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ErrorResponse> handleAccessDenied(AccessDeniedException ex) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(new ErrorResponse("Acesso negado. Você não tem permissão para executar esta ação."));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> handleGenericException(Exception ex) {
        ex.printStackTrace();
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(new ErrorResponse("Ocorreu um erro interno no servidor."));
    }
}
