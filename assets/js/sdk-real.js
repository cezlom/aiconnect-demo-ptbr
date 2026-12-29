// Liga o SDK oficial do AI Connect quando há site key. Sem chave, ou se algo falhar,
// a demonstração continua no lugar e o visitante nunca vê erro cru.
(function () {
  'use strict';

  // Chaves da TensorPass começam com "tpk_". O texto de exemplo não passa aqui.
  const temChave = () => /^tpk_[\w-]+$/.test(window.CONFIG.SITE_KEY);

  // Reaplicada quando o visitante troca o idioma da página.
  function configurar(chat, sugestoes) {
    const { t, atual } = window.Idiomas;
    const atributos = {
      'site-key': window.CONFIG.SITE_KEY,
      variant: 'inline',
      heading: t('sdkTitulo'),
      intro: t('sdkIntro'),
      placeholder: t('campo'),
      system: window.Respondedor.SISTEMA,
      suggestions: JSON.stringify(sugestoes),
      'tool-labels': JSON.stringify({ buscar_no_portfolio: t('consultando') }),
      guards: JSON.stringify({
        questionPatterns: window.FiltroPt.PADROES,
        safeAnswer: window.Respondedor.RECUSA[atual()],
        allowedLinkHosts: ['cezlom.github.io', 'github.com', 'olimach.com.br']
      }),
      credit: ''
    };
    for (const [nome, valor] of Object.entries(atributos)) chat.setAttribute(nome, valor);
  }

  function criarChat(sugestoes) {
    const chat = document.createElement('aiconnect-chat');
    configurar(chat, sugestoes);
    chat.tools = window.Respondedor.ferramentas;
    return chat;
  }

  function carregarScript() {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      const prazo = setTimeout(() => reject(new Error('tempo esgotado')), window.CONFIG.SDK_ESPERA_MS);
      script.src = window.CONFIG.SDK_URL;
      script.integrity = window.CONFIG.SDK_HASH;
      script.crossOrigin = 'anonymous';
      script.onload = () => { clearTimeout(prazo); resolve(); };
      script.onerror = () => { clearTimeout(prazo); reject(new Error('script não carregou')); };
      document.head.append(script);
    });
  }

  // Devolve o elemento pronto. Quem chama trata a falha e mantém a demonstração.
  async function ligar(sugestoes) {
    await carregarScript();
    if (!customElements.get('aiconnect-chat')) throw new Error('elemento não registrado');
    return criarChat(sugestoes);
  }

  window.SdkReal = { temChave, ligar, configurar };
})();
