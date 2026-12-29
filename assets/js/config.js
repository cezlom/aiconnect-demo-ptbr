// Único arquivo a editar para ligar o SDK real. Passo a passo em docs/decisoes.md.
window.CONFIG = {
  // A site key é pública por definição (começa com "tpk_") e pode ficar no código da página.
  // Enquanto não for trocada, a página roda só a demonstração e não carrega nada de fora.
  SITE_KEY: 'tpk_5eg4caRi4zKc7b3XWQnZto4P',

  // Versão fixa e com hash conferido: se o arquivo do CDN mudar, o navegador recusa e a demonstração continua.
  SDK_URL: 'https://cdn.jsdelivr.net/npm/@tensorpass/aiconnect-elements@0.1.29/dist/aiconnect-elements.js',
  SDK_HASH: 'sha384-PE+HSVf4if1fJBzr0zc6QFjEZ6itjV1WIcr23w7mshsc+3CZ55JDuIY3YDODtBjC',
  SDK_ESPERA_MS: 12000
};
