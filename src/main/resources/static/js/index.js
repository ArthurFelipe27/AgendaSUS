// Endpoint relativo da API Pública (roteado pelo Nginx para o backend)
const API_URL = '/api/public/conteudos';
const COOKIE_CONSENT_KEY = 'agendasus_cookie_consent';

// Cache local dos conteúdos carregados para abertura no modal de leitura
const conteudosPorId = new Map();
let ultimoElementoFocadoModal = null;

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

// Renderiza o corpo completo com segurança preservando quebras de linha e formatação básica
function formatarCorpoSeguroParaModal(htmlOuTexto) {
    const bruto = String(htmlOuTexto ?? '').trim();
    if (!bruto) {
        return '<p>Conteúdo sem descrição detalhada.</p>';
    }

    const contemTagsHtml = /<\/?(p|br|div|ul|ol|li|strong|b|em|i|h[1-6]|blockquote)\b/i.test(bruto);
    if (!contemTagsHtml) {
        const paragrafos = bruto
            .replace(/\r\n/g, '\n')
            .split(/\n{2,}/)
            .map(bloco => `<p>${escapeHtml(bloco).replace(/\n/g, '<br>')}</p>`);
        return paragrafos.join('');
    }

    const parser = new DOMParser();
    const doc = parser.parseFromString(bruto, 'text/html');
    const tagsPermitidas = new Set(['P', 'BR', 'STRONG', 'B', 'EM', 'I', 'U', 'UL', 'OL', 'LI', 'H2', 'H3', 'H4', 'BLOCKQUOTE']);

    function sanitizarNo(node) {
        if (node.nodeType === Node.TEXT_NODE) {
            return escapeHtml(node.textContent || '');
        }
        if (node.nodeType !== Node.ELEMENT_NODE) {
            return '';
        }

        const tag = node.tagName.toUpperCase();
        if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'IFRAME' || tag === 'OBJECT') {
            return '';
        }

        const filhos = Array.from(node.childNodes).map(sanitizarNo).join('');
        if (tag === 'BR') return '<br>';
        if (tag === 'DIV') return filhos ? `<p>${filhos}</p>` : '';
        if (tagsPermitidas.has(tag)) {
            const lower = tag.toLowerCase();
            return `<${lower}>${filhos}</${lower}>`;
        }
        return filhos;
    }

    const htmlLimpo = Array.from(doc.body.childNodes).map(sanitizarNo).join('').trim();
    return htmlLimpo || `<p>${escapeHtml(extrairTextoResumo(bruto))}</p>`;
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

function classeTagTipo(tipo) {
    const t = normalizarTipo(tipo);
    if (t === 'NOTICIA') return 'portal-tag-success';
    if (t === 'OUTRO' || t === 'AVISO') return 'portal-tag-warning';
    return 'portal-tag-primary';
}

function ordenarPorDataRecente(lista) {
    return [...lista].sort((a, b) => {
        const ta = a.dataPublicacao ? new Date(a.dataPublicacao).getTime() : 0;
        const tb = b.dataPublicacao ? new Date(b.dataPublicacao).getTime() : 0;
        return (Number.isNaN(tb) ? 0 : tb) - (Number.isNaN(ta) ? 0 : ta);
    });
}

function obterChaveConteudo(item, idx) {
    return item && item.id !== undefined && item.id !== null ? String(item.id) : `item-${idx}`;
}

function abrirModalConteudo(chaveConteudo, triggerElement) {
    const modal = document.getElementById('conteudo-modal');
    const item = conteudosPorId.get(String(chaveConteudo));
    if (!modal || !item) return;

    const tipoEl = document.getElementById('conteudo-modal-tipo');
    const dataEl = document.getElementById('conteudo-modal-data');
    const tituloEl = document.getElementById('conteudo-modal-titulo');
    const autorEl = document.getElementById('conteudo-modal-autor');
    const corpoEl = document.getElementById('conteudo-modal-corpo');
    const closeBtn = document.getElementById('conteudo-modal-close');

    if (tipoEl) {
        tipoEl.textContent = rotuloTipo(item.tipo);
        tipoEl.className = `portal-tag ${classeTagTipo(item.tipo)}`;
    }
    if (dataEl) dataEl.textContent = formatarData(item.dataPublicacao);
    if (tituloEl) tituloEl.textContent = item.titulo || 'Conteúdo Institucional';
    if (autorEl) autorEl.textContent = `Publicado por ${item.autor || 'AgendaSUS'}`;
    if (corpoEl) corpoEl.innerHTML = formatarCorpoSeguroParaModal(item.descricao);

    ultimoElementoFocadoModal = triggerElement || document.activeElement;
    modal.hidden = false;
    modal.classList.remove('is-hidden');
    document.body.style.overflow = 'hidden';

    if (closeBtn) closeBtn.focus();
}

function fecharModalConteudo() {
    const modal = document.getElementById('conteudo-modal');
    if (!modal || modal.hidden) return;

    modal.classList.add('is-hidden');
    modal.hidden = true;
    document.body.style.overflow = '';

    if (ultimoElementoFocadoModal && typeof ultimoElementoFocadoModal.focus === 'function') {
        ultimoElementoFocadoModal.focus();
    }
    ultimoElementoFocadoModal = null;
}

function inicializarModalLeitura() {
    const modal = document.getElementById('conteudo-modal');
    const closeBtn = document.getElementById('conteudo-modal-close');
    const closeFooterBtn = document.getElementById('conteudo-modal-close-footer');
    if (!modal) return;

    if (closeBtn) closeBtn.addEventListener('click', fecharModalConteudo);
    if (closeFooterBtn) closeFooterBtn.addEventListener('click', fecharModalConteudo);

    modal.addEventListener('click', (event) => {
        if (event.target === modal) {
            fecharModalConteudo();
        }
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && !modal.hidden) {
            fecharModalConteudo();
        }
    });

    document.addEventListener('click', (event) => {
        const trigger = event.target.closest('[data-open-conteudo]');
        if (!trigger) return;
        abrirModalConteudo(trigger.dataset.openConteudo, trigger);
    });
}

function inicializarBannerCookies() {
    const banner = document.getElementById('cookie-banner');
    const btnAceitar = document.getElementById('cookie-btn-aceitar');
    const btnRecusar = document.getElementById('cookie-btn-recusar');
    if (!banner || !btnAceitar || !btnRecusar) return;

    const escolhaSalva = localStorage.getItem(COOKIE_CONSENT_KEY);
    if (!escolhaSalva) {
        banner.hidden = false;
        banner.classList.remove('is-hidden');
    }

    function salvarEscolha(status) {
        localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify({
            status,
            updatedAt: new Date().toISOString()
        }));
        banner.classList.add('is-hidden');
        banner.hidden = true;
    }

    btnAceitar.addEventListener('click', () => salvarEscolha('accepted'));
    btnRecusar.addEventListener('click', () => salvarEscolha('rejected'));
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
    const chave = escapeHtml(destaque._chaveModal);

    heroContainer.innerHTML = `
        <article class="portal-destaque-card">
            <div class="portal-destaque-meta">
                <span class="portal-tag portal-tag-primary">Destaque • ${rotulo}</span>
                <span class="portal-date">${data}</span>
            </div>
            <h2 class="portal-destaque-title">${titulo}</h2>
            <p class="portal-destaque-desc">${resumo}</p>
            <p class="portal-destaque-author">Publicado por <strong>${autor}</strong></p>
            <div class="portal-destaque-actions">
                <button type="button" class="portal-btn portal-btn-outline" data-open-conteudo="${chave}">
                    Ler completo
                </button>
                <a href="/login.html" class="portal-btn portal-btn-primary">
                    Agendar Consulta
                </a>
            </div>
        </article>
    `;
}

function renderizarConteudos(conteudos, { erroCarregamento = false } = {}) {
    conteudosPorId.clear();
    const ordenados = ordenarPorDataRecente(Array.isArray(conteudos) ? conteudos : []).map((item, idx) => {
        const chave = obterChaveConteudo(item, idx);
        const enriquecido = { ...item, _chaveModal: chave };
        conteudosPorId.set(chave, enriquecido);
        return enriquecido;
    });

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

    const mensagemVaziaCampanhas = erroCarregamento
        ? 'Não foi possível carregar as campanhas e artigos oficiais no momento. Tente novamente em instantes.'
        : 'Nenhuma campanha ou artigo publicado no momento.';
    const mensagemVaziaNoticias = erroCarregamento
        ? 'Não foi possível carregar as notícias oficiais no momento. Tente novamente em instantes.'
        : 'Nenhuma notícia publicada no momento.';

    // 1. Destaque Hero: nunca fica preso no skeleton quando há qualquer conteúdo publicado ou estado vazio
    const destaqueHero = campanhas[0] || noticias[0] || avisos[0] || null;
    renderizarDestaqueHero(destaqueHero);

    // 2. Grid de Campanhas e Artigos
    const campanhasGrid = document.getElementById('campanhas-grid');
    if (campanhasGrid) {
        if (campanhas.length === 0) {
            campanhasGrid.innerHTML = `
                <div class="portal-empty-state">
                    ${mensagemVaziaCampanhas}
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
                        <button type="button" class="portal-read-more-btn" data-open-conteudo="${escapeHtml(c._chaveModal)}">
                            Ler completo &rarr;
                        </button>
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
                    <div style="flex: 1;">
                        <h3 class="portal-aviso-title">${escapeHtml(a.titulo)}</h3>
                        <p class="portal-aviso-desc">${escapeHtml(extrairTextoResumo(a.descricao))}</p>
                        <div class="portal-aviso-footer">
                            <div class="portal-aviso-meta">
                                <span class="portal-aviso-date">${escapeHtml(formatarData(a.dataPublicacao))}</span>
                                <span>Por: ${escapeHtml(a.autor || 'AgendaSUS')}</span>
                            </div>
                            <button type="button" class="portal-read-more-btn" data-open-conteudo="${escapeHtml(a._chaveModal)}">
                                Ler comunicado &rarr;
                            </button>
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
                    ${mensagemVaziaNoticias}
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
                        <button type="button" class="portal-read-more-btn" data-open-conteudo="${escapeHtml(n._chaveModal)}">
                            Ler notícia &rarr;
                        </button>
                    </div>
                </article>
            `).join('');
        }
    }
}

async function carregarPortal() {
    const loadingState = document.getElementById('loading-state');
    const conteudoPrincipal = document.getElementById('conteudo-principal');
    const abortController = new AbortController();
    const timeoutId = setTimeout(() => abortController.abort(), 10000);

    try {
        const response = await fetch(API_URL, { signal: abortController.signal });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        renderizarConteudos(Array.isArray(data) ? data : []);
    } catch (error) {
        console.error('Erro ao carregar conteúdos públicos da API:', error);
        try {
            renderizarConteudos([], { erroCarregamento: true });
        } catch (renderError) {
            console.error('Erro ao renderizar estado vazio do portal:', renderError);
        }
    } finally {
        clearTimeout(timeoutId);
        if (loadingState) {
            loadingState.classList.add('is-hidden');
            loadingState.hidden = true;
            loadingState.style.display = 'none';
        }
        if (conteudoPrincipal) {
            conteudoPrincipal.classList.remove('is-hidden');
            conteudoPrincipal.hidden = false;
        }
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
    inicializarModalLeitura();
    inicializarBannerCookies();
    carregarPortal();
});
