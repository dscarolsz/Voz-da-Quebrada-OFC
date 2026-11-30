document.addEventListener("DOMContentLoaded", () => {
  if (window.__vozQuebradaChatbotInicializado) {
    return;
  }
  window.__vozQuebradaChatbotInicializado = true;

  const estaEmSubpastaPages = window.location.pathname.includes("/pages/");
  const prefixoPages = estaEmSubpastaPages ? "" : "pages/";
  const prefixoRaiz = estaEmSubpastaPages ? "../" : "./";

  const PAGINAS = {
    inicio: {
      url: `${prefixoRaiz}index.html`,
      nome: "Início"
    },
    mural: {
      url: `${prefixoPages}mural.html`,
      nome: "Mural"
    },
    registrar: {
      url: `${prefixoPages}registrar.html`,
      nome: "Registrar Ocorrência"
    },
    eventos: {
      url: `${prefixoPages}eventos.html`,
      nome: "Eventos & Divulgações"
    },
    acompanhamento: {
      url: `${prefixoPages}perfil.html`,
      nome: "Acompanhamento"
    },
    equipe: {
      url: `${prefixoPages}equipe.html`,
      nome: "Sobre Nós"
    },
    apoio: {
      url: `${prefixoPages}patrocinadores.html`,
      nome: "Apoio"
    },
    login: {
      url: `${prefixoPages}login.html`,
      nome: "Entrar"
    },
    cadastro: {
      url: `${prefixoPages}cadastro.html`,
      nome: "Criar Cadastro"
    }
  };

  function garantirEstruturaWidget() {
    if (document.getElementById("chatbot-toggle") && document.getElementById("chatbot-window")) {
      return;
    }

    const container = document.createElement("div");
    container.className = "chatbot-container";
    container.innerHTML = `
      <button id="chatbot-toggle" class="chatbot-toggle" aria-label="Abrir chat">
        💬
      </button>
      <div id="chatbot-window" class="chatbot-window">
        <div class="chatbot-header">
          <div class="chatbot-info">
            <span class="status-dot"></span>
            <h4>Assistente Virtual</h4>
          </div>
          <button id="chatbot-close" class="chatbot-close" aria-label="Fechar chat">
            &times;
          </button>
        </div>
        <div id="chatbot-messages" class="chatbot-messages">
          <div class="msg bot">
            Olá! 👋 Como posso ajudar você hoje? Escolha uma opção abaixo ou digite sua dúvida:
          </div>
        </div>
        <div id="chatbot-options" class="chatbot-options">
          <button type="button" class="option-btn" data-question="inicio">Voltar ao início</button>
          <button type="button" class="option-btn" data-question="registrar">Como registrar?</button>
          <button type="button" class="option-btn" data-question="mural">Ver o mural</button>
          <button type="button" class="option-btn" data-question="emergencia">Emergência 190</button>
          <button type="button" class="option-btn" data-question="ir equipe">Contato e apoio</button>
        </div>
        <form id="chatbot-form" class="chatbot-form">
          <input
            type="text"
            id="chatbot-input"
            placeholder="Digite sua mensagem..."
            autocomplete="off"
            required
          />
          <button type="submit" aria-label="Enviar">➤</button>
        </form>
      </div>
    `;
    document.body.appendChild(container);
  }

  function garantirBotaoInicioNasOpcoes() {
    const optionsBox = document.getElementById("chatbot-options");
    if (!optionsBox) return;

    const jaExiste = Array.from(optionsBox.querySelectorAll(".option-btn")).some(
      (btn) => btn.dataset.question === "inicio"
    );
    if (jaExiste) return;

    const btnInicio = document.createElement("button");
    btnInicio.type = "button";
    btnInicio.className = "option-btn";
    btnInicio.dataset.question = "inicio";
    btnInicio.textContent = "Voltar ao início";
    optionsBox.prepend(btnInicio);
  }

  garantirEstruturaWidget();
  garantirBotaoInicioNasOpcoes();

  const toggleBtn = document.getElementById("chatbot-toggle");
  const closeBtn = document.getElementById("chatbot-close");
  const chatWindow = document.getElementById("chatbot-window");
  const messagesBox = document.getElementById("chatbot-messages");
  const chatForm = document.getElementById("chatbot-form");
  const chatInput = document.getElementById("chatbot-input");
  const optionBtns = document.querySelectorAll(".option-btn");

  if (!toggleBtn || !closeBtn || !chatWindow || !messagesBox || !chatForm || !chatInput) {
    return;
  }

  let ultimoTopico = null;
  let processandoEnvio = false;

  function normalizarTexto(texto) {
    return String(texto || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^\w\s-]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  const BASE_CONHECIMENTO = [
    {
      topico: null,
      chaves: ["oi", "ola", "bom dia", "boa tarde", "boa noite", "e ai", "eai", "opa", "menu", "ajuda", "comandos", "o que voce faz"],
      resposta:
        "Posso te levar para qualquer seção do Voz da Quebrada! Escolha 'Voltar ao início' ou diga 'ir para o mural', 'registrar ocorrência', 'eventos', 'acompanhamento', 'sobre nós' ou 'apoio'.",
      acoes: ["inicio", "mural", "registrar", "eventos", "acompanhamento", "equipe"]
    },
    {
      topico: null,
      chaves: ["emergencia", "190", "policia", "perigo", "urgente", "socorro", "assalto", "violencia"],
      resposta:
        "Em caso de emergência imediata ou perigo real, ligue diretamente para o 190. O Voz da Quebrada serve para registrar e acompanhar ocorrências da comunidade.",
      acoes: ["registrar", "mural", "inicio"]
    },
    {
      topico: "inicio",
      chaves: ["inicio", "voltar ao inicio", "home", "pagina inicial", "comeco", "tela inicial", "topo"],
      resposta:
        "Voltando para a página inicial do Voz da Quebrada...",
      acoes: ["inicio"]
    },
    {
      topico: "acompanhamento",
      chaves: ["codigo", "vb-", "vb 1042", "acompanhar sem conta", "atualizar codigo", "perdi o codigo", "onde coloco o codigo"],
      resposta:
        "Se você registrou uma ocorrência sem cadastro, guarde o código gerado (ex.: VB-1042) e cole na área de Acompanhamento para ver o histórico e atualizar o andamento.",
      acoes: ["acompanhamento", "registrar", "inicio"]
    },
    {
      topico: "registrar",
      chaves: ["registrar", "ocorrencia", "denuncia", "relatar", "problema", "nova ocorrencia", "como registrar", "publicar", "codigo vb"],
      resposta:
        "Para publicar uma ocorrência (com ou sem cadastro, e até de forma anônima), vá em Registrar Ocorrência. Ao final você recebe um código (ex.: VB-1042) para acompanhar depois. Quer que eu te leve até lá?",
      acoes: ["registrar", "acompanhamento", "inicio"]
    },
    {
      topico: "mural",
      chaves: ["mural", "noticias", "comunidade", "bairro", "indicadores", "estatisticas", "resolvidas", "ver o mural", "filtrar", "buscar rua"],
      resposta:
        "No Mural você vê as ocorrências registradas pela comunidade, filtra por categoria ou situação, busca por rua e acompanha atualizações. Quer ir para o Mural?",
      acoes: ["mural", "registrar", "inicio"]
    },
    {
      topico: "eventos",
      chaves: ["eventos", "divulgacoes", "agenda", "encontro", "atividade", "mutirao", "samba", "comercio", "lojas", "fim de semana"],
      resposta:
        "Em Eventos & Divulgações você encontra a agenda de rodas de samba do fim de semana e os comércios locais da comunidade. Quer que eu abra essa página?",
      acoes: ["eventos", "apoio", "inicio"]
    },
    {
      topico: "acompanhamento",
      chaves: ["acompanhamento", "perfil", "minhas ocorrencias", "andamento", "status", "atualizar", "excluir"],
      resposta:
        "Em Acompanhamento você pode consultar e atualizar ocorrências usando seu código (ex.: VB-1042) ou entrar na sua conta para gerenciar seus registros. Quer ir até lá?",
      acoes: ["acompanhamento", "login", "inicio"]
    },
    {
      topico: "login",
      chaves: ["entrar", "login", "conta", "acessar conta", "minha conta"],
      resposta:
        "Na tela Entrar você acessa sua conta de morador para gerenciar suas ocorrências. Se ainda não tiver conta, também pode criar uma. Quer que eu te leve para Entrar?",
      acoes: ["login", "cadastro", "inicio"]
    },
    {
      topico: "cadastro",
      chaves: ["cadastro", "cadastrar", "criar conta", "novo morador", "registrar conta"],
      resposta:
        "Em Criar Cadastro você faz seu cadastro de morador com nome, bairro, e-mail e senha para acompanhar suas ocorrências. Quer ir para a página de cadastro?",
      acoes: ["cadastro", "login", "inicio"]
    },
    {
      topico: "equipe",
      chaves: ["equipe", "sobre nos", "quem somos", "proa", "instituto proa", "projeto", "grupo", "integrantes", "proposito", "cuidados", "contato", "contato e apoio", "email", "e-mail", "instagram", "falar", "suporte", "redes sociais"],
      resposta:
        "Na página Sobre Nós você conhece a equipe (Grupo Voz da Quebrada — Instituto PROA), nosso propósito, cuidados do site e canais de contato (contato@vozdaquebrada.com e @voz.daquebrada_). Quer que eu te leve até lá?",
      acoes: ["equipe", "apoio", "inicio"]
    },
    {
      topico: "apoio",
      chaves: ["patrocinadores", "patrocinio", "apoiar", "parceiros", "doacao", "quero apoiar", "divulgar loja"],
      resposta:
        "Em Apoio você vê quem ajuda a manter o site e pode enviar o contato do seu comércio ou iniciativa para apoiar o projeto. Quer que eu te leve para lá?",
      acoes: ["apoio", "equipe", "inicio"]
    },
    {
      topico: null,
      chaves: ["acessibilidade", "vlibras", "libras", "contraste", "fonte", "cursor", "zoom", "tamanho do texto", "espacamento"],
      resposta:
        "O site conta com o VLibras para tradução em Libras e com o menu de acessibilidade para ajustar tamanho do texto, alto contraste, espaçamento, fonte e cursor.",
      acoes: ["equipe", "inicio"]
    },
    {
      topico: null,
      chaves: ["horario", "funcionamento", "quando funciona", "disponivel", "gratuito", "gratis", "preco", "valor", "custa"],
      resposta:
        "O acesso ao portal Voz da Quebrada é gratuito e fica disponível 24 horas. Em emergências imediatas, ligue 190.",
      acoes: ["mural", "registrar", "inicio"]
    }
  ];

  const GATILHOS_NAVEGACAO = [
    "me leve ate la",
    "leva la",
    "levar la",
    "ir para la",
    "ir la",
    "abre la",
    "abrir la",
    "vai la",
    "va la",
    "levar ate la",
    "ir para",
    "ir ao",
    "ir para o",
    "ir para a",
    "ir ",
    "abrir",
    "acessar",
    "navegar para",
    "levar para",
    "leva para",
    "me leva para",
    "ir ate",
    "voltar para",
    "voltar ao"
  ];

  const CONFIRMACOES = ["sim", "bora", "pode ir", "quero", "claro", "vamos", "ok", "isso", "manda"];

  function redirecionarPara(chavePagina) {
    const destino = PAGINAS[chavePagina];
    if (!destino) return;

    adicionarMensagem(`Indo para ${destino.nome}...`, "bot");
    setTimeout(() => {
      window.location.href = destino.url;
    }, 750);
  }

  function detectarTopico(textoLimpo) {
    const ordemBusca = [
      "inicio",
      "cadastro",
      "login",
      "registrar",
      "mural",
      "eventos",
      "acompanhamento",
      "equipe",
      "apoio"
    ];

    for (const chaveTopico of ordemBusca) {
      const item = BASE_CONHECIMENTO.find((entry) => entry.topico === chaveTopico);
      if (!item) continue;
      const encontrou = item.chaves.some((chave) => {
        const c = normalizarTexto(chave);
        return textoLimpo === c || textoLimpo.includes(` ${c}`) || textoLimpo.startsWith(`${c} `) || textoLimpo.includes(c);
      });
      if (encontrou) {
        return chaveTopico;
      }
    }
    return null;
  }

  function resolverNavegacao(textoLimpo) {
    const querIr = GATILHOS_NAVEGACAO.some((g) => textoLimpo.includes(g));
    const ehConfirmacao = CONFIRMACOES.some(
      (c) => textoLimpo === c || textoLimpo.startsWith(`${c} `)
    );
    const topicoDireto = detectarTopico(textoLimpo);

    if (topicoDireto && (querIr || ehConfirmacao || textoLimpo.split(" ").length <= 3)) {
      return topicoDireto;
    }

    if ((querIr || ehConfirmacao) && ultimoTopico && PAGINAS[ultimoTopico]) {
      return ultimoTopico;
    }

    return null;
  }

  function adicionarMensagem(texto, remetente, acoesChaves = []) {
    const div = document.createElement("div");
    div.classList.add("msg", remetente);

    const textoSpan = document.createElement("div");
    textoSpan.textContent = texto;
    div.appendChild(textoSpan);

    if (remetente === "bot" && Array.isArray(acoesChaves) && acoesChaves.length > 0) {
      const acoesWrap = document.createElement("div");
      acoesWrap.style.display = "flex";
      acoesWrap.style.flexWrap = "wrap";
      acoesWrap.style.gap = "6px";
      acoesWrap.style.marginTop = "8px";

      acoesChaves.forEach((chave) => {
        const pagina = PAGINAS[chave];
        if (!pagina) return;

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "option-btn";
        btn.style.fontSize = "11.5px";
        btn.style.padding = "4px 9px";
        btn.textContent = `Ir: ${pagina.nome}`;
        btn.addEventListener("click", () => {
          ultimoTopico = chave;
          redirecionarPara(chave);
        });
        acoesWrap.appendChild(btn);
      });

      div.appendChild(acoesWrap);
    }

    messagesBox.appendChild(div);
    messagesBox.scrollTop = messagesBox.scrollHeight;
  }

  function mostrarDigitando() {
    if (document.getElementById("typing-indicator")) return;

    const div = document.createElement("div");
    div.id = "typing-indicator";
    div.classList.add("msg", "bot", "typing");
    div.setAttribute("aria-label", "O assistente está digitando");

    for (let i = 0; i < 3; i++) {
      const dot = document.createElement("span");
      dot.classList.add("typing-dot");
      div.appendChild(dot);
    }

    messagesBox.appendChild(div);
    messagesBox.scrollTop = messagesBox.scrollHeight;
  }

  function removerDigitando() {
    const typingEl = document.getElementById("typing-indicator");
    if (typingEl) {
      typingEl.remove();
    }
  }

  function obterResultado(consulta) {
    const textoLimpo = normalizarTexto(consulta);

    if (textoLimpo === "inicio" || textoLimpo === "voltar ao inicio") {
      ultimoTopico = "inicio";
      return {
        texto: "Indo para Início...",
        redirecionarChave: "inicio",
        acoes: []
      };
    }

    if (textoLimpo === "contato e apoio" || textoLimpo === "ir equipe") {
      ultimoTopico = "equipe";
      return {
        texto: "Indo para Sobre Nós...",
        redirecionarChave: "equipe",
        acoes: []
      };
    }

    const destinoChave = resolverNavegacao(textoLimpo);
    if (destinoChave && PAGINAS[destinoChave]) {
      ultimoTopico = destinoChave;
      return {
        texto: `Indo para ${PAGINAS[destinoChave].nome}...`,
        redirecionarChave: destinoChave,
        acoes: []
      };
    }

    for (const item of BASE_CONHECIMENTO) {
      const encontrou = item.chaves.some((chave) =>
        textoLimpo.includes(normalizarTexto(chave))
      );
      if (encontrou) {
        if (item.topico) {
          ultimoTopico = item.topico;
        }
        return {
          texto: item.resposta,
          redirecionarChave: null,
          acoes: item.acoes || []
        };
      }
    }

    return {
      texto:
        "Não encontrei exatamente o que você pediu. Escolha uma página abaixo ou pergunte sobre início, mural, ocorrências, eventos, acompanhamento, equipe, apoio, contato ou 190:",
      redirecionarChave: null,
      acoes: ["inicio", "mural", "registrar", "eventos", "acompanhamento", "equipe", "apoio"]
    };
  }

  function processarInteracao(textoExibido, termoBusca = textoExibido) {
    if (processandoEnvio) return;
    processandoEnvio = true;

    adicionarMensagem(textoExibido, "user");
    mostrarDigitando();

    const resultado = obterResultado(termoBusca);
    const tempoDigitando = Math.min(1100, Math.max(450, resultado.texto.length * 14));

    setTimeout(() => {
      removerDigitando();
      adicionarMensagem(resultado.texto, "bot", resultado.acoes);
      processandoEnvio = false;

      if (resultado.redirecionarChave) {
        setTimeout(() => {
          window.location.href = PAGINAS[resultado.redirecionarChave].url;
        }, 750);
      }
    }, tempoDigitando);
  }

  toggleBtn.addEventListener("click", () => {
    chatWindow.classList.toggle("ativo");
    if (chatWindow.classList.contains("ativo")) {
      chatInput.focus();
    }
  });

  closeBtn.addEventListener("click", () => {
    chatWindow.classList.remove("ativo");
  });

  chatForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const texto = chatInput.value.trim();
    if (!texto) return;

    processarInteracao(texto, texto);
    chatInput.value = "";
  });

  optionBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const textoBotao = btn.textContent.trim();
      const chaveData = btn.dataset.question || textoBotao;
      processarInteracao(textoBotao, chaveData);
    });
  });
});