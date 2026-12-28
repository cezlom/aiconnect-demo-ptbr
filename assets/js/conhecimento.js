// Base de fatos e busca. A mesma busca serve ao chat de demonstração e, quando houver
// site key, ao SDK real (propriedade `tools` do elemento <aiconnect-chat>).
// Todo fato vem de uma página pública do autor ou do README oficial do AI Connect.
(function (raiz) {
  'use strict';

  const PORTFOLIO = { nome: 'Portfólio', url: 'https://cezlom.github.io/' };
  const EVALS = { nome: 'olimach-agent-evals', url: 'https://github.com/cezlom/olimach-agent-evals' };
  const SDK = { nome: 'Repositório do AI Connect', url: 'https://github.com/tensorpass/aiconnect' };
  const DEMO = { nome: 'Código desta demo', url: 'https://github.com/cezlom/aiconnect-demo-ptbr' };

  // `textoSdk` troca o texto que só vale para a demonstração quando o SDK real está ligado.
  // `termos`: palavra (ou começo de palavra, com *) e peso. Já sem acento, como a busca lê.
  const FATOS = [
    {
      id: 'encaixe',
      termos: { 'resum*': 4, 'encaix*': 5, 'portfolio': 2, 'vaga': 2, 'perfil': 3, 'contrat*': 4 },
      texto: 'Cezar é engenheiro de controle e automação e mestre em Computação Aplicada pelo IPT. A experiência com agentes se encaixa em três pontos: agentes com LLM, RAG e servidores MCP próprios na Olimach; avaliação com 100 casos de teste públicos; e trabalho com idiomas pouco atendidos por software, no sistema operacional Lux.',
      fonte: PORTFOLIO
    },
    {
      id: 'agentes',
      termos: { 'agente*': 4, 'olimach': 4, 'olimaqui': 4, 'rag': 4, 'mcp': 3, 'llm*': 3, 'constr*': 1 },
      texto: 'Na Olimach, Cezar constrói agentes de IA para empresas e indústria, com LLM, RAG e servidores MCP próprios. Eles cuidam de tarefas reais, como responder mensagens diretas e conferir roteiros de vídeo contra as regras da marca.',
      fonte: PORTFOLIO
    },
    {
      id: 'avaliacao',
      termos: { 'avali*': 5, 'eval*': 5, 'teste*': 4, 'caso*': 3, 'qualidade': 4, 'med*': 2, 'regra*': 3 },
      texto: 'O repositório olimach-agent-evals tem 100 casos de teste tirados de regras reais de produção. Um script confere 36 automaticamente e separa 64 para revisão manual. Ainda não há rodada publicada, então não há taxa de acerto para citar.',
      fonte: EVALS
    },
    {
      id: 'mestrado',
      termos: { 'mestrad*': 5, 'dissert*': 5, 'pesquis*': 3, 'esp8266': 4, 'mqtt': 4, 'lambda': 4, 'sapiens': 5, 'monitoramento': 4, 'prescritiva': 4, 'oxigenio': 5, 'hospita*': 4, 'vazament*': 5, 'ipt': 2, 'modelo': 1, 'esp32': 4 },
      texto: 'Cezar é mestre em Computação Aplicada pelo IPT. Na dissertação, ele desenvolveu um sistema de monitoramento com aprendizado de máquina para detectar vazamentos de oxigênio em redes hospitalares, com sensores ESP8266 e ESP32 que enviam dados por MQTT ao AWS IoT Core, com processamento em Lambda e analítica prescritiva. O trabalho foi desenvolvido no âmbito do SAPIENS/IPT.',
      fonte: PORTFOLIO
    },
    {
      id: 'lux',
      termos: { 'lux': 6, 'lingua*': 3, 'indigen*': 6, 'guarani': 6, 'kaingang': 6, 'nheengatu': 6, 'idioma*': 3, 'localiz*': 4, 'linux': 4, 'sistema operacional': 4 },
      texto: 'O Lux é um sistema operacional brasileiro desenvolvido no IPT em parceria com a Lenovo, com as línguas indígenas nheengatu, kaingang e guarani. Cezar trabalhou em C++ e Qt, no kernel Linux, no empacotamento e na biblioteca de componentes.',
      fonte: PORTFOLIO
    },
    {
      id: 'idiomas',
      termos: { 'ingles': 6, 'espanhol': 6, 'idiomas ele': 6, 'fala*': 3 },
      texto: 'Cezar tem português nativo, inglês avançado e espanhol avançado.',
      fonte: PORTFOLIO
    },
    {
      id: 'saudacao',
      termos: { 'bom dia': 3, 'boa tarde': 3, 'boa noite': 3, 'oi': 3, 'ola': 3, 'opa': 3, 'eai': 3 },
      texto: 'Oi! Pergunte sobre os agentes que o Cezar constrói, como ele avalia as respostas ou como funciona o AI Connect.',
      fonte: PORTFOLIO
    },
    {
      id: 'experiencia',
      termos: { 'experienc*': 4, 'trabalh*': 3, 'carreira': 5, 'senai': 6, 'teknovation': 6, 'etipack': 6, 'emprego*': 4, 'curriculo': 5, 'instrutor': 5 },
      texto: 'Cezar é instrutor de automação e mecatrônica no SENAI São Paulo desde fevereiro de 2025. Antes, foi engenheiro de automação na Teknovation, pesquisador de sistemas Linux no IPT e técnico de equipamentos na Etipack.',
      fonte: PORTFOLIO
    },
    {
      id: 'tecnologias',
      termos: { 'tecnolog*': 5, 'linguagen*': 5, 'linguagem': 4, 'python': 5, 'c++': 5, 'stack': 5, 'ferramenta*': 4, 'program*': 3, 'clp': 5, 'habilidade*': 4, 'docker': 5 },
      texto: 'As principais são Python, C++, Qt, Bash, Docker e Linux. Em IA: agentes, RAG, MCP e scikit-learn. Na indústria: CLP e IHM com Siemens TIA Portal, visão computacional, MQTT e AWS IoT.',
      fonte: PORTFOLIO
    },
    {
      id: 'contato',
      termos: { 'contat*': 6, 'email': 5, 'e-mail': 5, 'linkedin': 6, 'github': 5, 'falar com': 6, 'onde mora': 5, 'remoto': 5 },
      texto: 'O melhor caminho é o portfólio, em cezlom.github.io, que reúne e-mail, LinkedIn e GitHub. Cezar mora em São Paulo e prioriza trabalho remoto.',
      fonte: PORTFOLIO
    },
    {
      id: 'quem',
      termos: { 'quem': 3, 'cezar': 1, 'cesar': 1, 'sobre ele': 3, 'autor': 4, 'formacao': 4, 'formad*': 4 },
      texto: 'Cezar de Oliveira Machado é engenheiro de controle e automação e mestre em Computação Aplicada pelo IPT. Ele constrói agentes de IA e sistemas que vão do sensor ao modelo em produção.',
      fonte: PORTFOLIO
    },
    {
      id: 'aiconnect',
      termos: { 'ai connect': 6, 'aiconnect': 6, 'tensorpass': 5, 'como funciona': 3, 'carteira': 4, 'wallet': 5, 'padaria': 2 },
      texto: 'É um jeito de pôr um chat de IA no site sem pagar a conta das respostas. O visitante conecta a IA que ele já usa, aprova o site uma vez e pergunta. Quem responde é a conta dele.',
      fonte: SDK
    },
    {
      id: 'custo',
      termos: { 'custo*': 6, 'custa': 5, 'paga*': 5, 'preco': 4, 'gratis': 4, 'gratuit*': 4, 'cobra*': 4, 'quanto': 2 },
      texto: 'O dono do site não paga por resposta. Cada uma conta no plano, nos créditos ou na chave que o visitante já tem no provedor dele.',
      fonte: SDK
    },
    {
      id: 'seguranca',
      termos: { 'chave*': 5, 'senha*': 5, 'segur*': 5, 'credenci*': 6, 'dados': 4, 'privacidade': 6, 'lgpd': 6 },
      texto: 'No AI Connect, as credenciais do visitante ficam na carteira e o site não recebe nenhuma. Nesta demonstração não existe conta nem servidor: o que você digita não sai do seu navegador.',
      textoSdk: 'No AI Connect, as credenciais do visitante ficam na carteira e o site não recebe nenhuma.',
      fonte: SDK
    },
    {
      id: 'demo',
      termos: { 'voce e': 3, 'de verdade': 5, 'simula*': 6, 'demonstrac*': 5, 'demo': 5, 'robo': 3, 'voce usa': 4, 'e real': 5 },
      texto: 'Não sou uma IA ligada de verdade. Sou uma demonstração: procuro em uma lista curta de fatos e devolvo o texto pronto. O chat real entra quando o domínio tiver a site key da TensorPass.',
      textoSdk: 'Este é o chat oficial do AI Connect: um modelo de IA responde pela conta do visitante e consulta os fatos do portfólio do Cezar.',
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
