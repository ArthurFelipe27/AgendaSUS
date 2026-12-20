// Endpoint relativo da API Pública (roteado pelo Nginx para o backend)
const API_URL = '/api/public/conteudos';

// Fallback local alinhado ao enum real TipoConteudo (ARTIGO, NOTICIA, OUTRO)
const mockConteudos = [
    {
        id: 1,
        titulo: 'Campanha Nacional de Vacinação contra a Influenza',
        descricao: 'Todas as Unidades Básicas de Saúde estão aplicando a vacina contra a gripe. O foco inicial são idosos, gestantes, crianças e profissionais da saúde.',
        tipo: 'ARTIGO',
        dataPublicacao: '2026-04-18T10:00:00',
        autor: 'Ministério da Saúde'
    },
    {
        id: 2,
        titulo: 'Prevenção contra a Dengue no período de chuvas',
        descricao: 'A Vigilância Sanitária reforça o mutirão de orientação nos bairros. Receba os agentes de endemias e elimine recipientes com água parada.',
        tipo: 'ARTIGO',
        dataPublicacao: '2026-04-15T08:00:00',
        autor: 'Vigilância Sanitária'
    },
    {
        id: 3,
        titulo: 'Multivacinação para Crianças e Adolescentes',
        descricao: 'Atualize a caderneta de vacinação. Vacinas contra Pólio, Sarampo e HPV estão disponíveis nas UBS com atendimento em horário estendido.',
        tipo: 'ARTIGO',
        dataPublicacao: '2026-04-10T14:00:00',
        autor: 'Secretaria de Saúde'
    },
    {
        id: 4,
        titulo: 'Agendamento digital integrado nas Unidades Básicas',
        descricao: 'O AgendaSUS permite acompanhar horários disponíveis e solicitar consultas diretamente pelo portal do paciente com confirmação online.',
        tipo: 'NOTICIA',
        dataPublicacao: '2026-04-19T14:30:00',
        autor: 'Gestão AgendaSUS'
    },
    {
        id: 5,
        titulo: 'Farmácia Popular amplia lista de medicamentos gratuitos',
        descricao: 'Novos medicamentos de uso contínuo passam a integrar o rol gratuito. Apresente receita médica válida e documento com foto em unidade credenciada.',
        tipo: 'NOTICIA',
        dataPublicacao: '2026-04-17T09:00:00',
        autor: 'Ministério da Saúde'
    },
    {
        id: 6,
        titulo: 'UBS Central passa a atender em horário estendido até 21h',
        descricao: 'Para ampliar o acesso de trabalhadores, a UBS Central oferece novo turno para consultas agendadas, acolhimento e vacinação.',
        tipo: 'NOTICIA',
        dataPublicacao: '2026-04-16T11:00:00',
        autor: 'Diretoria Regional'
    },
    {
        id: 7,
        titulo: 'Manutenção programada do sistema no final de semana',
        descricao: 'O portal AgendaSUS passará por atualização técnica das 00h às 04h. Durante esse período, novos agendamentos ficarão temporariamente indisponíveis.',
        tipo: 'OUTRO',
        dataPublicacao: '2026-04-19T09:00:00',
        autor: 'Suporte Técnico'
    },
    {
        id: 8,
        titulo: 'Atualização de estoque de vacina BCG na região Norte',
        descricao: 'Enquanto ocorre o reabastecimento logístico na UBS Norte, a aplicação da vacina BCG está direcionada para a UBS Leste.',
        tipo: 'OUTRO',
        dataPublicacao: '2026-04-20T07:00:00',
        autor: 'Diretoria UBS Norte'
    }
];

function escapeHtml(texto) {
    return String(texto ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// Remove marcação HTML salva pelo editor TinyMCE para exibição limpa em cards
function extrairTextoResumo(htmlOuTexto) {
    if (!htmlOuTexto) return '';
    const temp = document.createElement('div');
    temp.innerHTML = String(htmlOuTexto);
    return (temp.textContent || temp.innerText || '').replace(/\s+/g, ' ').trim();
}

function formatarData(dataString) {
    if (!dataString) return 'Publicação recente';
    const data = new Date(dataString);
    if (Number.isNaN(data.getTime())) return 'Publicação recente';
    return data
        .toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })
        .replace(/\. de /g, ' ');
}

function normalizarTipo(tipo) {
    return String(tipo || 'OUTRO').trim().toUpperCase();
}

function rotuloTipo(tipo) {
    switch (normalizarTipo(tipo)) {
        case 'ARTIGO':
            return 'Artigo de Saúde';
        case 'CAMPANHA':
            return 'Campanha Oficial';
        case 'NOTICIA':
            return 'Notícia';
        case 'AVISO':
            return 'Aviso';
        default:
            return 'Comunicado';
    }
}

function ordenarPorDataRecente(lista) {
    return [...lista].sort((a, b) => {
        const ta = a.dataPublicacao ? new Date(a.dataPublicacao).getTime() : 0;
        const tb = b.dataPublicacao ? new Date(b.dataPublicacao).getTime() : 0;
        return (Number.isNaN(tb) ? 0 : tb) - (Number.isNaN(ta) ? 0 : ta);
    });
}

function renderizarDestaqueHero(destaque) {
    const heroContainer = document.getElementById('hero-destaque-container');
    if (!heroContainer) return;

    if (!destaque) {
        heroContainer.innerHTML = `
            <article class="portal-destaque-card">
                <div class="portal-destaque-meta">
                    <span class="portal-tag portal-tag-primary">Atendimento Digital</span>
                    <span class="portal-date">SUS</span>
                </div>
                <h2 class="portal-destaque-title">Agende sua consulta na UBS sem filas</h2>
                <p class="portal-destaque-desc">
                    Acesse sua conta de paciente para consultar especialidades disponíveis, acompanhar exames e gerenciar seus agendamentos.
                </p>
                <a href="/login.html" class="portal-btn portal-btn-primary portal-btn-full">
                    Acessar Meu Painel
                </a>
            </article>
        `;
        return;
    }

    const titulo = escapeHtml(destaque.titulo);
    const resumo = escapeHtml(extrairTextoResumo(destaque.descricao));
    const autor = escapeHtml(destaque.autor || 'AgendaSUS');
    const data = escapeHtml(formatarData(destaque.dataPublicacao));
    const rotulo = escapeHtml(rotuloTipo(destaque.tipo));

    heroContainer.innerHTML = `
        <article class="portal-destaque-card">
            <div class="portal-destaque-meta">
                <span class="portal-tag portal-tag-primary">Destaque • ${rotulo}</span>
                <span class="portal-date">${data}</span>
            </div>
            <h2 class="portal-destaque-title">${titulo}</h2>
            <p class="portal-destaque-desc">${resumo}</p>
            <p class="portal-destaque-author">Publicado por <strong>${autor}</strong></p>
            <a href="/login.html" class="portal-btn portal-btn-primary portal-btn-full">
                Agendar Consulta no Portal
            </a>
        </article>
    `;
}

function renderizarConteudos(conteudos) {
    const ordenados = ordenarPorDataRecente(Array.isArray(conteudos) ? conteudos : []);

    // Mapeia o enum real do backend (ARTIGO, NOTICIA, OUTRO) mantendo compatibilidade com CAMPANHA/AVISO
    const campanhas = ordenados.filter(c => {
        const t = normalizarTipo(c.tipo);
        return t === 'ARTIGO' || t === 'CAMPANHA';
    });
    const noticias = ordenados.filter(c => normalizarTipo(c.tipo) === 'NOTICIA');
    const avisos = ordenados.filter(c => {
        const t = normalizarTipo(c.tipo);
        return t === 'OUTRO' || t === 'AVISO';
    });

    // 1. Destaque Hero: nunca fica preso no skeleton quando há qualquer conteúdo publicado
    const destaqueHero = campanhas[0] || noticias[0] || avisos[0] || null;
    renderizarDestaqueHero(destaqueHero);

    // 2. Grid de Campanhas e Artigos
    const campanhasGrid = document.getElementById('campanhas-grid');
    if (campanhasGrid) {
        if (campanhas.length === 0) {
            campanhasGrid.innerHTML = `
                <div class="portal-empty-state">
                    Nenhum artigo ou campanha publicada no momento. Confira as últimas notícias abaixo.
                </div>
            `;
        } else {
            campanhasGrid.innerHTML = campanhas.map(c => `
                <article class="portal-card">
                    <div class="portal-card-top">
                        <span class="portal-tag portal-tag-primary">${escapeHtml(rotuloTipo(c.tipo))}</span>
                        <span class="portal-date">${escapeHtml(formatarData(c.dataPublicacao))}</span>
                    </div>
                    <h3 class="portal-card-title">${escapeHtml(c.titulo)}</h3>
                    <p class="portal-card-desc">${escapeHtml(extrairTextoResumo(c.descricao))}</p>
                    <div class="portal-card-footer">
                        <span>Por <strong>${escapeHtml(c.autor || 'AgendaSUS')}</strong></span>
                        <a href="/login.html">Agendar &rarr;</a>
                    </div>
                </article>
            `).join('');
        }
    }

    // 3. Mural de Avisos e Comunicados (OUTRO / AVISO)
    const avisosSection = document.getElementById('avisos');
    const avisosGrid = document.getElementById('avisos-grid');
    if (avisosSection && avisosGrid) {
        if (avisos.length > 0) {
            avisosSection.classList.remove('is-hidden');
            avisosGrid.innerHTML = avisos.map(a => `
                <article class="portal-aviso-card">
                    <span class="portal-aviso-icon" aria-hidden="true">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                            stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                            <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
                        </svg>
                    </span>
                    <div>
                        <h3 class="portal-aviso-title">${escapeHtml(a.titulo)}</h3>
                        <p class="portal-aviso-desc">${escapeHtml(extrairTextoResumo(a.descricao))}</p>
                        <div class="portal-aviso-meta">
                            <span class="portal-aviso-date">${escapeHtml(formatarData(a.dataPublicacao))}</span>
                            <span>Por: ${escapeHtml(a.autor || 'AgendaSUS')}</span>
                        </div>
                    </div>
                </article>
            `).join('');
        } else {
            avisosSection.classList.add('is-hidden');
            avisosGrid.innerHTML = '';
        }
    }

    // 4. Grid de Notícias
    const noticiasGrid = document.getElementById('noticias-grid');
    if (noticiasGrid) {
        if (noticias.length === 0) {
            noticiasGrid.innerHTML = `
                <div class="portal-empty-state">
                    Nenhuma notícia publicada no momento.
                </div>
            `;
        } else {
            noticiasGrid.innerHTML = noticias.map(n => `
                <article class="portal-card portal-card-noticia">
                    <div class="portal-card-top">
                        <span class="portal-tag portal-tag-success">${escapeHtml(rotuloTipo(n.tipo))}</span>
                        <span class="portal-date">${escapeHtml(formatarData(n.dataPublicacao))}</span>
                    </div>
                    <h3 class="portal-card-title">${escapeHtml(n.titulo)}</h3>
                    <p class="portal-card-desc">${escapeHtml(extrairTextoResumo(n.descricao))}</p>
                    <div class="portal-card-footer">
                        <span>Por <strong>${escapeHtml(n.autor || 'AgendaSUS')}</strong></span>
                        <span>Publicado em ${escapeHtml(formatarData(n.dataPublicacao))}</span>
                    </div>
                </article>
            `).join('');
        }
    }
}

async function carregarPortal() {
    const loadingState = document.getElementById('loading-state');
    const conteudoPrincipal = document.getElementById('conteudo-principal');

    try {
        const response = await fetch(API_URL);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();

        if (Array.isArray(data) && data.length > 0) {
            renderizarConteudos(data);
        } else {
            renderizarConteudos(mockConteudos);
        }
    } catch (error) {
        console.warn('API pública indisponível ou sem resposta. Exibindo conteúdos de fallback.', error);
        renderizarConteudos(mockConteudos);
    } finally {
        if (loadingState) loadingState.classList.add('is-hidden');
        if (conteudoPrincipal) conteudoPrincipal.classList.remove('is-hidden');
    }
}

function inicializarMenuMobile() {
    const toggleBtn = document.getElementById('portal-menu-toggle');
    const mobileNav = document.getElementById('portal-mobile-nav');
    if (!toggleBtn || !mobileNav) return;

    function fecharMenu() {
        mobileNav.classList.remove('is-open');
        toggleBtn.setAttribute('aria-expanded', 'false');
        toggleBtn.setAttribute('aria-label', 'Abrir menu de navegação');
    }

    toggleBtn.addEventListener('click', () => {
        const aberto = mobileNav.classList.toggle('is-open');
        toggleBtn.setAttribute('aria-expanded', String(aberto));
        toggleBtn.setAttribute('aria-label', aberto ? 'Fechar menu de navegação' : 'Abrir menu de navegação');
    });

    mobileNav.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', fecharMenu);
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && mobileNav.classList.contains('is-open')) {
            fecharMenu();
            toggleBtn.focus();
        }
    });
}

document.addEventListener('DOMContentLoaded', () => {
    inicializarMenuMobile();
    carregarPortal();
});
