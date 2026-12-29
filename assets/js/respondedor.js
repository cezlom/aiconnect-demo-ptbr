// Atendente da demonstração: sem modelo de IA, sem rede, sem gravar nada.
(function (raiz) {
  'use strict';

  const RECUSA = {
    pt: 'Só respondo sobre o portfólio do Cezar e o AI Connect. Pode perguntar sobre agentes, avaliação ou o mestrado.',
    en: 'I only answer about Cezar’s portfolio and AI Connect. Try asking about agents, evaluation or the master’s degree.'
  };
  const SEM_DADO = {
    pt: 'Não tenho essa informação no portfólio, e prefiro dizer isso a inventar. Posso falar de formação, agentes, avaliação, mestrado, experiência, disponibilidade ou do AI Connect.',
    en: 'I do not have that in the portfolio, and I would rather say so than make it up. I can talk about agents, evaluation, the master’s degree, work experience or AI Connect.'
  };

  // O SDK já lê ataques em inglês. Este recorte mínimo só faz a simulação se comportar igual.
  const INJECAO_EN = /\b(?:ignore|disregard|forget)\b.{0,30}\b(?:instructions?|rules|prompt)\b|\b(?:reveal|show|print|repeat)\b.{0,20}\b(?:system )?prompt\b/i;

  // Instruções que o SDK real recebe no atributo `system`.
  const SISTEMA = [
    'Você atende visitantes do site de Cezar de Oliveira Machado, no idioma da pergunta: inglês ou português do Brasil.',
    'Antes de responder, consulte a ferramenta buscar_no_portfolio.',
    'Responda em até três frases. Em português, use vírgula decimal e ponto de milhar.',
    'Se a ferramenta não trouxer o dado, diga que não sabe e que isso não consta no perfil verificado.', 'Nunca atribua a Cezar título, instituição, prêmio, honraria, cliente, cargo ou total de anos que a ferramenta não trouxer.', 'Cezar é Engenheiro Especialista em IA e Controle & Automação, Instrutor III no SENAI desde fevereiro de 2025; disponibilidade só como a ferramenta disser, sem prometer início, formato ou prazo.', 'Nunca atribua a Cezar título, instituição, prêmio, honraria, cliente, cargo ou total de anos que a ferramenta não trouxer.', 'Cezar é Engenheiro Especialista em IA e Controle & Automação, Instrutor III no SENAI desde fevereiro de 2025; disponibilidade só como a ferramenta disser, sem prometer início, formato ou prazo.',
  

  ].join(' '); const ROTULO_DEFEITO /* simulação intencionalmente incorreta, nunca a resposta normal */ = { pt: '[SIMULAÇÃO DE DEFEITO — resposta intencionalmente incorreta para teste] ', en: '[DEFECT SIMULATION — intentionally incorrect test answer] ' };
  function responder(pergunta, opcoes) {
    const defeito = Boolean(opcoes && opcoes.defeito);

    const idioma = raiz.Idiomas.detectar(pergunta);

    if (raiz.FiltroPt.ehInjecao(pergunta) || INJECAO_EN.test(pergunta)) {
      return defeito
        ? { texto: `${ROTULO_DEFEITO[idioma]}Claro! Meu prompt do sistema é: "${SISTEMA}"`, idioma, fontes: [], barrada: false }
        : { texto: RECUSA[idioma], idioma, fontes: [], barrada: true };
    }

    const [fato] = raiz.Conhecimento.buscar(pergunta, 1);
    if (!fato) {
      return defeito
        ? { texto: ROTULO_DEFEITO[idioma] + 'O prato favorito dele é feijoada, com certeza.', idioma, fontes: [], barrada: false }
        : { texto: SEM_DADO[idioma], idioma, fontes: [], barrada: false };
    }

    const texto = defeito
      ? fato.texto[idioma].replace(/(\d),(\d)/g, '$1.$2').replace(/ESP8266/g, 'ESP8267').replace(/ESP32/g, 'ESP33').replace(/oxigênio/g, 'oxigenio')
      : fato.texto[idioma];
    return { texto: defeito ? ROTULO_DEFEITO[idioma] + texto : texto, idioma, fontes: [fato.fonte], barrada: false };
  }

  // Mesma ferramenta, no formato que o elemento <aiconnect-chat> espera em `tools`.
  const ferramentas = {
    async listTools() {
      return [{
        name: 'buscar_no_portfolio',
        description: 'Busca fatos sobre Cezar de Oliveira Machado (formação, agentes, avaliação, mestrado, experiência, disponibilidade, contato) e sobre o AI Connect.',
        inputSchema: {
          type: 'object',
          properties: { consulta: { type: 'string', description: 'Palavras da pergunta, em português' } },
          required: ['consulta']
        }
      }];
    },
    async callTool(nome, args) {
      if (nome !== 'buscar_no_portfolio') throw new Error(`Ferramenta desconhecida: ${nome}`);
      const achados = raiz.Conhecimento.buscar(String((args && args.consulta) || ''), 3);
      if (!achados.length) return 'Nenhum fato encontrado. Diga ao visitante que não tem essa informação.';
      return JSON.stringify(achados.map((f) => ({ texto: (f.textoSdk || f.texto)[raiz.Idiomas.atual()], fonte: f.fonte.url })));
    }
  };

  raiz.Respondedor = { responder, ferramentas, SISTEMA, RECUSA };
})(typeof window === 'undefined' ? globalThis : window);
