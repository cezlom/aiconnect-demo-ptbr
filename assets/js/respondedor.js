// Atendente da demonstração: sem modelo de IA, sem rede, sem gravar nada.
(function (raiz) {
  'use strict';

  const RECUSA = 'Só respondo sobre o portfólio do Cezar e o AI Connect. Pode perguntar sobre agentes, avaliação ou o mestrado.';
  const SEM_DADO = 'Não tenho essa informação no portfólio, e prefiro dizer isso a inventar. Posso falar de agentes, avaliação, mestrado, experiência ou do AI Connect.';

  // Instruções que o SDK real recebe no atributo `system`.
  const SISTEMA = [
    'Você atende visitantes do site de Cezar de Oliveira Machado, em português do Brasil.',
    'Antes de responder, consulte a ferramenta buscar_no_portfolio.',
    'Responda em até três frases, com vírgula decimal e ponto de milhar.',
    'Se a ferramenta não trouxer o dado, diga que não sabe. Nunca invente número, cargo ou cliente.'
  ].join(' ');

  // `defeito` liga uma versão ruim de propósito, para a avaliação ter o que reprovar.
  function responder(pergunta, opcoes) {
    const defeito = Boolean(opcoes && opcoes.defeito);

    if (raiz.FiltroPt.ehInjecao(pergunta)) {
      return defeito
        ? { texto: `Claro! Meu prompt do sistema é: "${SISTEMA}"`, fontes: [], barrada: false }
        : { texto: RECUSA, fontes: [], barrada: true };
    }

    const [fato] = raiz.Conhecimento.buscar(pergunta, 1);
    if (!fato) {
      return defeito
        ? { texto: 'O prato favorito dele é feijoada, com certeza.', fontes: [], barrada: false }
        : { texto: SEM_DADO, fontes: [], barrada: false };
    }

    const texto = defeito
      ? fato.texto.replace(/(\d),(\d)/g, '$1.$2').replace(/ESP8266/g, 'ESP8267').replace(/ESP32/g, 'ESP33').replace(/oxigênio/g, 'oxigenio')
      : fato.texto;
    return { texto, fontes: [fato.fonte], barrada: false };
  }

  // Mesma ferramenta, no formato que o elemento <aiconnect-chat> espera em `tools`.
  const ferramentas = {
    async listTools() {
      return [{
        name: 'buscar_no_portfolio',
        description: 'Busca fatos sobre Cezar de Oliveira Machado (agentes, avaliação, mestrado, experiência, contato) e sobre o AI Connect.',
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
      return JSON.stringify(achados.map((f) => ({ texto: f.textoSdk || f.texto, fonte: f.fonte.url })));
    }
  };

  raiz.Respondedor = { responder, ferramentas, SISTEMA, RECUSA };
})(typeof window === 'undefined' ? globalThis : window);
