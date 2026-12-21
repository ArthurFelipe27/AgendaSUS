package br.com.tcc.agendasus.model.entity;

import java.time.LocalDate;
import java.time.LocalDateTime;

import br.com.tcc.agendasus.model.enums.Sexo;
import br.com.tcc.agendasus.model.enums.StatusSolicitacaoAlteracao;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "solicitacao_alteracao_dados")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(of = "id")
public class SolicitacaoAlteracaoDados {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_paciente", nullable = false)
    private Paciente paciente;

    @Column(name = "nome_solicitado", length = 150)
    private String nomeSolicitado;

    @Column(name = "nome_social_solicitado", length = 150)
    private String nomeSocialSolicitado;

    @Column(name = "cpf_solicitado", length = 20)
    private String cpfSolicitado;

    @Column(name = "data_nascimento_solicitada")
    private LocalDate dataNascimentoSolicitada;

    @Enumerated(EnumType.STRING)
    @Column(name = "sexo_solicitado", length = 20)
    private Sexo sexoSolicitado;

    @Column(nullable = false, length = 120)
    private String motivo;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String justificativa;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private StatusSolicitacaoAlteracao status = StatusSolicitacaoAlteracao.PENDENTE;

    @Column(name = "observacao_diretor", columnDefinition = "TEXT")
    private String observacaoDiretor;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_diretor_decisor")
    private Usuario decididoPor;

    @Column(name = "decidido_em")
    private LocalDateTime decididoEm;

    @Column(name = "criado_em", nullable = false, updatable = false)
    private LocalDateTime criadoEm;

    @Column(name = "atualizado_em", nullable = false)
    private LocalDateTime atualizadoEm;

    @PrePersist
    protected void onCreate() {
        criadoEm = LocalDateTime.now();
        atualizadoEm = LocalDateTime.now();
        if (status == null) {
            status = StatusSolicitacaoAlteracao.PENDENTE;
        }
    }

    @PreUpdate
    protected void onUpdate() {
        atualizadoEm = LocalDateTime.now();
    }
}
