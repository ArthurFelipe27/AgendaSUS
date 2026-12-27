package br.com.tcc.agendasus.model.entity;

import java.time.LocalDate;
import java.time.LocalDateTime;

import br.com.tcc.agendasus.model.enums.StatusExame;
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
import jakarta.persistence.UniqueConstraint;
import lombok.AllArgsConstructor;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "exame", uniqueConstraints = {
    @UniqueConstraint(name = "uq_exame_unidade_slot_ativo", columnNames = {"id_unidade_agendada", "data_hora_agendada", "slot_ativo"})
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(of = "id")
public class Exame {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_medico", nullable = false)
    private Medico medico;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_paciente", nullable = false)
    private Paciente paciente;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_agendamento")
    private Agendamento agendamento;

    @Column(nullable = false, length = 120)
    private String tipo;

    @Column(columnDefinition = "TEXT")
    private String resultado;

    @Column(name = "data_realizacao", nullable = false)
    private LocalDate dataRealizacao;

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private StatusExame status = StatusExame.SOLICITADO;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_unidade_agendada")
    private UnidadeDeSaude unidadeAgendada;

    @Column(name = "data_hora_agendada")
    private LocalDateTime dataHoraAgendada;

    @Column(name = "slot_ativo")
    private Boolean slotAtivo;

    @Column(name = "criado_em", nullable = false, updatable = false)
    private LocalDateTime criadoEm;

    @PrePersist
    protected void onCreate() {
        criadoEm = LocalDateTime.now();
        if (status == null) {
            status = StatusExame.SOLICITADO;
        }
        sincronizarSlotAtivo();
    }

    @PreUpdate
    protected void onUpdate() {
        sincronizarSlotAtivo();
    }

    public void sincronizarSlotAtivo() {
        this.slotAtivo = (this.status == StatusExame.AGENDADO
                && this.unidadeAgendada != null
                && this.dataHoraAgendada != null)
                ? Boolean.TRUE
                : null;
    }
}
