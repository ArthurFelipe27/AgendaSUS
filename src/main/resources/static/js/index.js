// Inicializar ícones do Lucide
lucide.createIcons();

// Endpoint da API Pública
const API_URL = 'http://localhost:8080/api/public/conteudos';

// 📰 Mock Enriquecido (Utilizado automaticamente se API estiver vazia ou offline)
const mockConteudos = [
    // --- CAMPANHAS ---
    {
        id: 1,
        titulo: "Campanha Nacional de Vacinação contra a Influenza",
        descricao: "A partir desta segunda-feira, todas as UBS estarão aplicando a vacina contra a gripe. O foco inicial são idosos, gestantes e profissionais da saúde.",
        tipo: "CAMPANHA",
        dataPublicacao: "2026-04-18T10:00:00",
        autor: "Ministério da Saúde"
    },
    {
        id: 2,
        titulo: "Dengue: O perigo aumentou com as chuvas",
        descricao: "A Vigilância Sanitária inicia o Mutirão de Limpeza nos bairros da zona sul. Receba os agentes de endemias e verifique seu quintal contra água parada.",
        tipo: "CAMPANHA",
        dataPublicacao: "2026-04-15T08:00:00",
        autor: "Vigilância Sanitária"
    },
    {
        id: 3,
        titulo: "Campanha Multivacinação para Crianças e Adolescentes",
        descricao: "Atualize a caderneta de vacinação dos seus filhos. Pólio, Sarampo e HPV estão disponíveis em horário estendido durante este final de semana.",
        tipo: "CAMPANHA",
        dataPublicacao: "2026-04-10T14:00:00",
        autor: "Secretaria de Saúde"
    },
    // --- NOTÍCIAS ---
    {
        id: 4,
        titulo: "Nova funcionalidade: Agendamento Odontológico Integrado",
        descricao: "Agora o AgendaSUS permite marcação de triagem odontológica diretamente pelo portal. Acesse seu painel e verifique a disponibilidade.",
        tipo: "NOTICIA",
        dataPublicacao: "2026-04-19T14:30:00",
        autor: "Gestão AgendaSUS"
    },
    {
        id: 5,
        titulo: "Programa Farmácia Popular amplia lista de medicamentos gratuitos",
        descricao: "Medicamentos para osteoporose e anticoncepcionais agora fazem parte do rol gratuito. Apresente sua receita médica em qualquer unidade credenciada.",
        tipo: "NOTICIA",
        dataPublicacao: "2026-04-17T09:00:00",
        autor: "Ministério da Saúde"
    },
    {
        id: 6,
        titulo: "UBS Central terá horário estendido até 21h",
        descricao: "Buscando atender trabalhadores do comércio, a UBS Central passa a funcionar em novo horário para consultas e aplicação de vacinas.",
        tipo: "NOTICIA",
        dataPublicacao: "2026-04-16T11:00:00",
        autor: "Diretoria Regional"
    },
    {
        id: 7,
        titulo: "Mutirão de Exames Laboratoriais",
        descricao: "No próximo sábado, ocorrerá um mutirão para coleta de sangue e exames de rotina. Agendamento prévio obrigatório via sistema.",
        tipo: "NOTICIA",
        dataPublicacao: "2026-04-14T16:00:00",
        autor: "Coordenação de Exames"
    },
    {
        id: 8,
        titulo: "Aprovada contratação de mais 50 médicos para a região",
        descricao: "Edital publicado nesta manhã prevê a alocação de clínicos gerais e pediatras para suprir a alta demanda de atendimentos de inverno.",
        tipo: "NOTICIA",
        dataPublicacao: "2026-04-12T10:30:00",
        autor: "Secretaria de Administração"
    },
    {
        id: 9,
        titulo: "Programa Saúde da Mulher lança nova cartilha",
        descricao: "Guia completo sobre prevenção, direitos reprodutivos e exames de rastreio já está disponível para download no portal institucional.",
        tipo: "NOTICIA",
        dataPublicacao: "2026-04-09T08:45:00",
        autor: "Ministério da Mulher e Saúde"
    },
    // --- AVISOS ---
    {
        id: 10,
        titulo: "Aviso: Manutenção Programada no Sistema (Sábado)",
        descricao: "Neste final de semana (25/04), o sistema AgendaSUS passará por atualizações das 00h às 04h. Agendamentos estarão indisponíveis.",
        tipo: "AVISO",
        dataPublicacao: "2026-04-19T09:00:00",
        autor: "Suporte TI"
    },
    {
        id: 11,
        titulo: "Falta de Vacina BCG na UBS Norte",
        descricao: "Devido a atrasos logísticos, a UBS Norte está sem estoque da vacina BCG hoje. Favor direcionar-se à UBS Leste.",
        tipo: "AVISO",
        dataPublicacao: "2026-04-20T07:00:00",
        autor: "Diretoria UBS Norte"
    }
];

// Carregar Dados e Iniciar Portal
async function carregarPortal() {
    try {
        const response = await fetch(API_URL);
        if (!response.ok) throw new Error('Falha HTTP da API');
        const data = await response.json();

        if (data.length === 0) {
            renderizarConteudos(mockConteudos);
        } else {
            renderizarConteudos(data);
        }
    } catch (error) {
        console.warn('Backend sem dados ou offline. Carregando mock.', error);
        renderizarConteudos(mockConteudos);
    } finally {
        document.getElementById('loading-state').style.display = 'none';
        document.getElementById('conteudo-principal').classList.remove('hidden');
        lucide.createIcons();
    }
}

// Formatador de Datas Humanizado
function formatarData(dataString) {
    const opcoes = { day: '2-digit', month: 'short', year: 'numeric' };
    return new Date(dataString).toLocaleDateString('pt-BR', opcoes).replace('. de ', ' ');
}

// Motor de Renderização
function renderizarConteudos(conteudos) {
    const noticias = conteudos.filter(c => c.tipo === 'NOTICIA');
    const campanhas = conteudos.filter(c => c.tipo === 'CAMPANHA');
    const avisos = conteudos.filter(c => c.tipo === 'AVISO');

    // 1. Destaque Hero (Renderiza a campanha mais recente no topo)
    if (campanhas.length > 0) {
        const destaque = campanhas[0];
        document.getElementById('hero-destaque-container').innerHTML = `
            <div class="bg-white rounded-2xl p-8 shadow-xl card-hover border-t-4 border-primary text-textmain relative overflow-hidden">
                <i data-lucide="shield-plus" class="absolute -bottom-6 -right-6 w-32 h-32 text-blue-50 opacity-60"></i>
                <div class="relative z-10">
                    <div class="flex justify-between items-start mb-4">
                        <span class="bg-blue-100 text-primary text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wide">Destaque</span>
                        <span class="text-sm text-textsec font-medium"><i data-lucide="calendar" class="w-4 h-4 inline mr-1"></i> ${formatarData(destaque.dataPublicacao)}</span>
                    </div>
                    <h3 class="text-2xl font-bold mb-3 text-gray-900">${destaque.titulo}</h3>
                    <p class="text-gray-600 mb-6 line-clamp-3">${destaque.descricao}</p>
                    <!-- CORREÇÃO DE CONTRASTE: Botão com texto branco (#FFFFFF) -->
                    <a href="/login.html" class="w-full flex items-center justify-center gap-2 bg-primary text-[#FFFFFF] px-4 py-3.5 rounded-lg font-bold hover:bg-primaryHover transition shadow-md">
                        Agendar Participação <i data-lucide="arrow-right" class="w-4 h-4"></i>
                    </a>
                </div>
            </div>
        `;
    }

    // 2. Grid de Campanhas
    // Adicionado um header visual simulando capa/imagem de campanha
    document.getElementById('campanhas-grid').innerHTML = campanhas.map((c, index) => {
        // Alterna ícones de fundo para não ficar repetitivo visualmente
        const bgIcon = index % 2 === 0 ? 'syringe' : 'users';
        return `
        <div class="bg-white rounded-xl shadow-md border border-gray-100 overflow-hidden card-hover flex flex-col h-full">
            <div class="h-32 bg-gradient-to-r from-blue-50 to-blue-100 w-full relative flex items-center justify-center border-b border-blue-200">
                 <i data-lucide="${bgIcon}" class="w-16 h-16 text-primary opacity-20"></i>
                 <span class="absolute top-3 left-3 bg-primary text-[#FFFFFF] text-[10px] font-bold px-2 py-1 rounded uppercase shadow-sm">Campanha Oficial</span>
            </div>
            <div class="p-6 flex-grow flex flex-col">
                <h4 class="text-xl font-bold text-gray-900 mb-3 line-clamp-2">${c.titulo}</h4>
                <p class="text-textsec text-sm mb-4 line-clamp-3 flex-grow">${c.descricao}</p>
                <div class="pt-4 border-t border-gray-100 flex justify-between items-center text-xs text-textsec font-medium">
                    <span class="flex items-center gap-1"><i data-lucide="building-2" class="w-3 h-3"></i> ${c.autor || 'SUS'}</span>
                    <span>${formatarData(c.dataPublicacao)}</span>
                </div>
            </div>
        </div>
        `
    }).join('');

    // 3. Grid de Notícias (Aumentado e Refinado)
    document.getElementById('noticias-grid').innerHTML = noticias.map(n => `
        <div class="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden card-hover flex flex-col h-full group">
            <div class="p-6 flex-grow flex flex-col">
                <span class="text-xs font-bold text-success uppercase tracking-wider mb-2 block">Informativo</span>
                <h4 class="text-lg font-bold text-gray-900 mb-3 line-clamp-2 group-hover:text-primary transition">${n.titulo}</h4>
                <p class="text-gray-600 text-sm mb-4 line-clamp-3 flex-grow">${n.descricao}</p>
                <div class="flex items-center text-xs text-gray-500 gap-2 mt-auto pt-3 border-t border-gray-50">
                    <i data-lucide="clock" class="w-4 h-4"></i> Publicado em ${formatarData(n.dataPublicacao)}
                </div>
            </div>
        </div>
    `).join('');

    // 4. Grid de Avisos Críticos
    const avisosSection = document.getElementById('avisos');
    if (avisos.length > 0) {
        avisosSection.classList.remove('hidden');
        document.getElementById('avisos-grid').innerHTML = avisos.map(a => `
            <div class="bg-white rounded-lg p-5 border-l-[5px] border-warning shadow-sm flex items-start gap-4 hover:shadow-md transition">
                <div class="mt-1 bg-orange-100 p-2.5 rounded-full text-warning shrink-0">
                    <i data-lucide="bell-ring" class="w-5 h-5"></i>
                </div>
                <div>
                    <h4 class="font-bold text-gray-900 text-base mb-1">${a.titulo}</h4>
                    <p class="text-sm text-gray-700 leading-relaxed">${a.descricao}</p>
                    <div class="flex gap-4 mt-2">
                        <span class="text-xs text-warning font-bold uppercase tracking-wider">${formatarData(a.dataPublicacao)}</span>
                        <span class="text-xs text-gray-500 font-medium">Por: ${a.autor}</span>
                    </div>
                </div>
            </div>
        `).join('');
    }
}

// Iniciar a aplicação
document.addEventListener('DOMContentLoaded', carregarPortal);