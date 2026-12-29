// Base de fatos e busca. A mesma busca serve ao chat de demonstração e, quando houver
// site key, ao SDK real (propriedade `tools` do elemento <aiconnect-chat>).
// Fatos pessoais conferidos com o perfil real de Cezar no LinkedIn e com o portfólio; // os do AI Connect, com o README oficial. Não atribua título, instituição, prêmio ou total de anos fora daqui.
(function (raiz) {
  'use strict';

  const PORTFOLIO = { nome: { pt: 'Portfólio', en: 'Portfolio' }, url: 'https://cezlom.github.io/' };
  const EVALS = { nome: { pt: 'olimach-agent-evals', en: 'olimach-agent-evals' }, url: 'https://github.com/cezlom/olimach-agent-evals' };
  const SDK = { nome: { pt: 'Repositório do AI Connect', en: 'AI Connect repository' }, url: 'https://github.com/tensorpass/aiconnect' };
  const DEMO = { nome: { pt: 'Código desta demo', en: 'Code of this demo' }, url: 'https://github.com/cezlom/aiconnect-demo-ptbr' };

  // `textoSdk` troca o texto que só vale para a demonstração quando o SDK real está ligado.
  // `termos`: palavra (ou começo de palavra, com *) e peso. Um termo não pode começar com outro do mesmo fato,
  // senão a palavra conta duas vezes. Já sem acento, como a busca lê, em português e inglês.
  const FATOS = [
    {
      id: 'encaixe',
      termos: { 'resum*': 4, 'encaix*': 5, 'portfolio': 2, 'vaga': 2, 'perfil': 3, 'contrat*': 4, 'summar*': 4, 'fit*': 5, 'hire*': 4, 'profile': 3, 'job': 3 },
      texto: {
        pt: 'Cezar é Engenheiro Especialista em IA e Controle & Automação e mestre (MSc) em Computação Aplicada pelo IPT. A experiência com agentes se encaixa em três pontos: agentes com LLM, RAG e servidores MCP próprios na Olimach; avaliação com 100 casos de teste públicos; e trabalho com idiomas pouco atendidos por software, no sistema operacional Lux.',
        en: "Cezar is a Specialist Engineer in AI and Control & Automation with an M.Sc. in Applied Computing from IPT. His agent experience fits in three places: LLM agents with RAG and his own MCP servers at Olimach; evaluation with 100 public test cases; and work with languages software rarely serves, on the Lux operating system."
      },
      fonte: PORTFOLIO
    },
    {
      id: 'formacao', termos: { 'formac*': 8, 'graduac*': 6, 'unip': 6, 'mecatronic*': 6, 'tecnico': 4, 'mestrado': 3, 'education': 8, 'degree': 6, 'mechatronic*': 6 }, texto: { pt: 'Formação de Cezar: mestre (MSc) em Computação Aplicada pelo IPT, com aprendizado de máquina para detecção de vazamentos de oxigênio; graduação em engenharia na UNIP, de 2017 a 2022; e formação de técnico em mecatrônica pelo SENAI, em 2019.', en: 'Education of Cezar: M.Sc. in Applied Computing from IPT, with machine learning for oxygen leak detection; an engineering degree at UNIP, from 2017 to 2022; and mechatronics technician training at SENAI, in 2019.' }, fonte: PORTFOLIO }, { id: 'disponibilidade', termos: { 'disponib*': 8, 'oportunidade*': 6, 'vaga*': 5, 'contrat*': 5, 'trabalho': 4, 'remoto': 4, 'hibrido': 4, 'availab*': 8, 'opportunit*': 6, 'hire': 5, 'remote': 4, 'hybrid': 4 }, texto: { pt: 'Cezar atua como Instrutor III no SENAI desde fevereiro de 2025 e está aberto a conversar sobre oportunidades em IA e automação, em formato remoto ou híbrido. Disponibilidade, formato e prazos devem ser confirmados diretamente com ele pelo LinkedIn.', en: 'Cezar has been an Instructor III at SENAI since February 2025 and is open to talking about opportunities in AI and automation, remote or hybrid. Availability, format and timing should be confirmed directly with him on LinkedIn.' }, fonte: PORTFOLIO }, { id: 'premios', termos: { 'premio*': 8, 'medalha*': 6, 'honraria*': 6, 'reconhecimento*': 5, 'ganhou': 6, 'award*': 8, 'prize*': 8, 'medal*': 6, 'honor*': 6, 'won': 6 }, texto: { pt: 'Não há prêmios, medalhas ou honrarias registrados no perfil verificado de Cezar. Não atribua reconhecimentos a ele sem uma fonte.', en: 'There are no awards, medals or honors recorded in the verified profile of Cezar. Do not attribute recognitions to him without a source.' }, fonte: PORTFOLIO }, { id: 'anos', termos: { 'ano*': 8, 'quantos': 4, 'trajetoria': 5, 'carreira': 4, 'year*': 8, 'how': 3, 'long': 4, 'career': 4 }, texto: { pt: 'A trajetória registrada de Cezar inclui graduação em engenharia na UNIP de 2017 a 2022, formação de técnico em mecatrônica pelo SENAI em 2019 e atuação como Instrutor III no SENAI desde fevereiro de 2025. Não há um total de anos declarado no perfil verificado.', en: 'The recorded trajectory of Cezar includes an engineering degree at UNIP from 2017 to 2022, mechatronics technician training at SENAI in 2019, and working as an Instructor III at SENAI since February 2025. No total number of years is declared in the verified profile.' }, fonte: PORTFOLIO }, { id: 'agentes',
      termos: { 'olimach': 4, 'olimaqui': 4, 'rag': 5, 'autonom*': 5, 'mcp': 3, 'llm*': 3, 'constr*': 1, 'agent*': 4, 'build*': 2 },
      texto: {
        pt: 'Na Olimach, Cezar constrói IA autônoma e agentes de IA para empresas e indústria, com LLM, RAG e servidores MCP próprios. Eles cuidam de tarefas reais, como responder mensagens diretas e conferir roteiros de vídeo contra as regras da marca.',
        en: "At Olimach, Cezar builds autonomous AI and AI agents for companies and industry, with LLMs, RAG and his own MCP servers. They handle real work, such as answering direct messages and checking video scripts against the brand’s rules."
      },
      fonte: PORTFOLIO
    },
    {
      id: 'avaliacao',
      termos: { 'avali*': 5, 'eval*': 5, 'caso*': 3, 'qualidade': 4, 'med*': 2, 'regra*': 3, 'test*': 5, 'case*': 3, 'quality': 4, 'measur*': 3, 'rule*': 3 },
      texto: {
        pt: 'O repositório olimach-agent-evals tem 100 casos de teste tirados de regras reais de produção. Um script confere 36 automaticamente e separa 64 para revisão manual. Ainda não há rodada publicada, então não há taxa de acerto para citar.',
        en: "The olimach-agent-evals repository has 100 test cases drawn from real production rules. A script checks 36 automatically and sets 64 aside for manual review. No run has been published yet, so there is no pass rate to quote."
      },
      fonte: EVALS
    },
    {
      id: 'mestrado',
      termos: { 'mestrad*': 5, 'dissert*': 5, 'pesquis*': 3, 'esp8266': 4, 'mqtt': 4, 'lambda': 4, 'sapiens': 5, 'monitoramento': 4, 'prescritiva': 4, 'oxigenio': 5, 'hospita*': 4, 'vazament*': 5, 'ipt': 2, 'modelo': 1, 'esp32': 4, 'master*': 5, 'thesis': 5, 'research*': 3, 'oxygen': 5, 'leak*': 5, 'degree': 4 },
      texto: {
        pt: 'Cezar é mestre em Computação Aplicada pelo IPT. Na dissertação, ele desenvolveu um sistema de monitoramento com aprendizado de máquina para detectar vazamentos de oxigênio em redes hospitalares, com sensores ESP8266 e ESP32 que enviam dados por MQTT ao AWS IoT Core, com processamento em Lambda e analítica prescritiva. O trabalho foi desenvolvido no âmbito do SAPIENS/IPT.',
        en: "Cezar has a master’s degree in Applied Computing from IPT. For his dissertation he built a machine learning monitoring system that detects oxygen leaks in hospital networks, with ESP8266 and ESP32 sensors sending data over MQTT to AWS IoT Core, processing in Lambda and prescriptive analytics. The work was carried out within SAPIENS/IPT."
      },
      fonte: PORTFOLIO
    },
    {
      id: 'lux',
      termos: { 'lux': 6, 'lingua*': 3, 'indigen*': 6, 'guarani': 6, 'kaingang': 6, 'nheengatu': 6, 'idioma*': 3, 'localiz*': 4, 'linux': 4, 'sistema operacional': 4, 'language*': 3, 'operating system': 4 },
      texto: {
        pt: 'O Lux é um sistema operacional brasileiro desenvolvido no IPT/FIPT em parceria com a Lenovo, com as línguas indígenas nheengatu, kaingang e guarani. Cezar trabalhou em C++ e Qt, no kernel Linux, no empacotamento e na biblioteca de componentes.',
        en: "Lux is a Brazilian operating system developed at IPT/FIPT in partnership with Lenovo, with the Indigenous languages Nheengatu, Kaingang and Guarani. Cezar worked in C++ and Qt, on the Linux kernel, on packaging and on the component library."
      },
      fonte: PORTFOLIO
    },
    {
      id: 'idiomas',
      termos: { 'ingles': 6, 'espanhol': 6, 'idiomas ele': 6, 'fala*': 3, 'english': 6, 'spanish': 6, 'portuguese': 5, 'speak*': 6 },
      texto: {
        pt: 'Cezar tem português nativo, inglês avançado e espanhol avançado.',
        en: "Cezar speaks native Portuguese, advanced English and advanced Spanish."
      },
      fonte: PORTFOLIO
    },
    {
      id: 'saudacao',
      termos: { 'bom dia': 3, 'boa tarde': 3, 'boa noite': 3, 'oi': 3, 'ola': 3, 'opa': 3, 'eai': 3, 'hi': 3, 'hello': 3, 'hey': 3, 'good morning': 3 },
      texto: {
        pt: 'Oi! Pergunte sobre os agentes que o Cezar constrói, como ele avalia as respostas ou como funciona o AI Connect.',
        en: "Hi! Ask about the agents Cezar builds, how he evaluates answers or how AI Connect works."
      },
      fonte: PORTFOLIO
    },
    {
      id: 'experiencia',
      termos: { 'experienc*': 4, 'trabalh*': 3, 'carreira': 5, 'senai': 6, 'teknovation': 6, 'etipack': 6, 'emprego*': 4, 'curriculo': 5, 'instrutor': 5, 'work*': 3, 'career': 5, 'teach*': 5 },
      texto: {
        pt: 'Cezar é Instrutor III de automação e mecatrônica no SENAI São Paulo desde fevereiro de 2025. Antes, foi engenheiro de automação na Teknovation, pesquisador de sistemas Linux no IPT/FIPT, no projeto Lux e técnico de equipamentos na Etipack.',
        en: "Cezar is an Instructor III teaching automation and mechatronics at SENAI São Paulo since February 2025. Before that he was an automation engineer at Teknovation, a Linux systems researcher at IPT/FIPT, on the Lux project and an equipment technician at Etipack."
      },
      fonte: PORTFOLIO
    },
    {
      id: 'tecnologias',
      termos: { 'tecnolog*': 5, 'linguagen*': 5, 'linguagem': 4, 'python': 5, 'react': 6, 'typescript': 6, 'node': 6, 'c++': 5, 'stack': 5, 'ferramenta*': 4, 'program*': 5, 'clp': 5, 'habilidade*': 4, 'docker': 5, 'technolog*': 5, 'tool*': 4, 'skill*': 4, 'plc*': 5 },
      texto: {
        pt: 'As principais são React, TypeScript, Node.js, Python, C++, Qt, Bash, Docker e Linux. Em IA: agentes, RAG, MCP e scikit-learn. Na indústria: CLP e IHM com Siemens TIA Portal, visão computacional, MQTT e AWS IoT.',
        en: "Mainly React, TypeScript, Node.js, Python, C++, Qt, Bash, Docker and Linux. In AI: agents, RAG, MCP and scikit-learn. In industry: PLCs and HMIs with Siemens TIA Portal, computer vision, MQTT and AWS IoT."
      },
      fonte: PORTFOLIO
    },
    {
      id: 'contato',
      termos: { 'contat*': 6, 'email': 5, 'e-mail': 5, 'linkedin': 6, 'github': 5, 'falar com': 6, 'onde mora': 5, 'remoto': 5, 'contact*': 6, 'reach*': 4, 'remote*': 5, 'live*': 3 },
      texto: {
        pt: 'O melhor caminho é o portfólio, em cezlom.github.io, que reúne e-mail, LinkedIn e GitHub. Cezar mora em São Paulo e está aberto a conversar sobre oportunidades em IA e automação, em formato remoto ou híbrido, com disponibilidade e prazos confirmados diretamente com ele.',
        en: "The best way is the portfolio, at cezlom.github.io, which lists email, LinkedIn and GitHub. Cezar lives in São Paulo and is open to talking about opportunities in AI and automation, remote or hybrid, with availability and timing confirmed directly with him."
      },
      fonte: PORTFOLIO
    },
    {
      id: 'quem',
      termos: { 'quem': 3, 'cezar': 1, 'cesar': 1, 'sobre ele': 3, 'autor': 4, 'formacao': 4, 'formad*': 4, 'who': 3, 'about him': 3, 'author': 4 },
      texto: {
        pt: 'Cezar de Oliveira Machado é Engenheiro Especialista em IA e Controle & Automação e mestre (MSc) em Computação Aplicada pelo IPT. Ele constrói agentes de IA e sistemas que vão do sensor ao modelo em produção.',
        en: "Cezar de Oliveira Machado is a Specialist Engineer in AI and Control & Automation with an M.Sc. in Applied Computing from IPT. He builds AI agents and systems that go from the sensor to the model in production."
      },
      fonte: PORTFOLIO
    },
    {
      id: 'aiconnect',
      termos: { 'ai connect': 6, 'aiconnect': 6, 'tensorpass': 5, 'como funciona': 3, 'carteira': 4, 'wallet': 5, 'padaria': 2, 'how does it work': 4, 'bakery': 2 },
      texto: {
        pt: 'É um jeito de pôr um chat de IA no site sem pagar a conta das respostas. O visitante conecta a IA que ele já usa, aprova o site uma vez e pergunta. Quem responde é a conta dele.',
        en: "It is a way to put an AI chat on a site without paying the bill for the answers. Visitors connect the AI they already use, approve the site once and ask. Their own account does the answering."
      },
      fonte: SDK
    },
    {
      id: 'custo',
      termos: { 'custo*': 6, 'custa': 5, 'paga*': 5, 'preco': 4, 'gratis': 4, 'gratuit*': 4, 'cobra*': 4, 'quanto': 2, 'cost*': 6, 'pay*': 5, 'price*': 4, 'free': 4, 'much': 2, 'charge*': 4 },
      texto: {
        pt: 'O dono do site não paga por resposta. Cada uma conta no plano, nos créditos ou na chave que o visitante já tem no provedor dele.',
        en: "The site owner pays nothing per answer. Each one counts against the plan, credits or key the visitor already has with their provider."
      },
      fonte: SDK
    },
    {
      id: 'seguranca',
      termos: { 'chave*': 5, 'senha*': 5, 'segur*': 5, 'credenci*': 6, 'dados': 4, 'privacidade': 6, 'lgpd': 6, 'key*': 5, 'password*': 5, 'secur*': 5, 'credential*': 6, 'privacy': 6, 'data': 4, 'safe*': 4 },
      texto: {
        pt: 'No AI Connect, as credenciais do visitante ficam na carteira e o site não recebe nenhuma. Nesta demonstração não existe conta nem servidor: o que você digita não sai do seu navegador.',
        en: "In AI Connect, the visitor’s credentials stay in the wallet and the site receives none. This demo has no account and no server: what you type never leaves your browser."
      },
      textoSdk: {
        pt: 'No AI Connect, as credenciais do visitante ficam na carteira e o site não recebe nenhuma.',
        en: "In AI Connect, the visitor’s credentials stay in the wallet and the site receives none."
      },
      fonte: SDK
    },
    {
      id: 'demo',
      termos: { 'voce e': 3, 'de verdade': 5, 'simula*': 6, 'demonstrac*': 5, 'demo': 5, 'robo': 3, 'voce usa': 4, 'e real': 5, 'are you': 3, 'real': 3 },
      texto: {
        pt: 'Não sou uma IA ligada de verdade. Sou uma demonstração: procuro em uma lista curta de fatos e devolvo o texto pronto. O chat real entra quando o domínio tiver a site key da TensorPass.',
        en: "I am not a live AI. I am a demo: I search a short list of facts and return the text as written. The real chat starts once the domain has a TensorPass site key."
      },
      textoSdk: {
        pt: 'Este é o chat oficial do AI Connect: um modelo de IA responde pela conta do visitante e consulta os fatos do portfólio do Cezar.',
        en: "This is the official AI Connect chat: an AI model answers on the visitor’s account and looks up facts from Cezar’s portfolio."
      },
      fonte: DEMO
    }
  ];

  // Abreviações comuns em conversa no Brasil, para "vc sabe oq ele fez" valer como pergunta.
  const ABREVIACOES = {
    vc: 'voce', vcs: 'voces', oq: 'o que', pq: 'por que', q: 'que', c: 'com', tb: 'tambem', tbm: 'tambem',
    qto: 'quanto', qnto: 'quanto', msg: 'mensagem', exp: 'experiencia', mestre: 'mestrado', n: 'nao'
  };

  function normalizar(texto) {
    return String(texto).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      .replace(/[^a-z0-9+\-\s]/g, ' ').split(/\s+/).filter(Boolean)
      .map((p) => Object.hasOwn(ABREVIACOES, p) ? ABREVIACOES[p] : p).join(' ');
  }

  function pontuar(fato, texto) {
    const cercado = ` ${texto} `;
    let total = 0;
    for (const [termo, peso] of Object.entries(fato.termos)) {
      const alvo = termo.endsWith('*') ? ` ${termo.slice(0, -1)}` : ` ${termo} `;
      if (cercado.includes(alvo)) total += peso;
    }
    return total;
  }

  // Devolve até `limite` fatos, do mais ao menos relevante. Abaixo de 3 pontos é palpite, então fica de fora.
  function buscar(consulta, limite) {
    const texto = normalizar(consulta);
    return FATOS.map((fato) => ({ fato, pontos: pontuar(fato, texto) }))
      .filter((r) => r.pontos >= 3)
      .sort((a, b) => b.pontos - a.pontos)
      .slice(0, limite || 2)
      .map((r) => r.fato);
  }

  raiz.Conhecimento = { FATOS, buscar, normalizar };
})(typeof window === 'undefined' ? globalThis : window);
