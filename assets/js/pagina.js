// Comportamento da página: chat de demonstração, janela de conexão, avaliação e troca para o SDK real.
(function () {
  'use strict';

  const $ = (seletor) => document.querySelector(seletor);
  const criar = (tag, classe, texto) => {
    const el = document.createElement(tag);
    if (classe) el.className = classe;
    if (texto !== undefined) el.textContent = texto;
    return el;
  };
  const menosMovimento = window.matchMedia('(prefers-reduced-motion: reduce)');

  const estreita = window.matchMedia('(max-width: 899px)');

  const SUGESTOES = [
    'Resuma este portfólio e diga onde a experiência com agentes se encaixa.',
    'Como o Cezar avalia os agentes?',
    'Quanto o site paga por resposta?',
    'vc sabe oq ele fez no mestrado?'
  ];

  const ui = {
    mensagens: $('[data-mensagens]'), vazio: $('[data-vazio]'), sugestoes: $('[data-sugestoes]'),
    form: $('[data-form]'), campo: $('#pergunta'), enviar: $('[data-enviar]'), parar: $('[data-parar]'),
    erro: $('[data-erro]'), conta: $('[data-conta]'), nova: $('[data-nova]'), anuncio: $('[data-anuncio]'),
    caminho: $('[data-caminho]'), nomeConta: $('[data-nome-conta]'), janela: $('[data-janela]'),
    formConta: $('[data-form-conta]')
  };

  let conta = null;       // conta escolhida na simulação
  let pendente = null;    // pergunta que espera a conexão, como no SDK
  let emCurso = null;     // AbortController da resposta atual
  let chatReal = null;    // <aiconnect-chat>, quando o SDK está ligado

  /* ---------- Caminho da pergunta ---------- */

  function marcarEtapa(indice) {
    if (window.Cena) window.Cena.etapa(indice);
    [...ui.caminho.children].forEach((li, i) => {
      li.classList.toggle('ativa', i === indice);
      li.classList.toggle('feita', i < indice);
    });
  }

  /* ---------- Conversa ---------- */

  const rolar = () => { ui.mensagens.scrollTop = ui.mensagens.scrollHeight; };

  function esperar(ms, sinal) {
    return new Promise((resolve, reject) => {
      if (sinal.aborted) return reject(sinal.reason);
      const relogio = setTimeout(resolve, menosMovimento.matches ? 0 : ms);
      sinal.addEventListener('abort', () => { clearTimeout(relogio); reject(sinal.reason); }, { once: true });
    });
  }

  function adicionarPergunta(texto) {
    ui.vazio.hidden = true;
    ui.nova.hidden = false;
    if (window.Cena) window.Cena.pergunta(texto);
    const bolha = criar('div', 'fala fala-visitante');
    bolha.append(criar('p', '', texto));
    ui.mensagens.append(bolha);
    rolar();
  }

  function pedirConexao() {
    const cartao = criar('div', 'fala fala-espera');
    cartao.dataset.espera = '';
    const botao = criar('button', 'botao botao-principal', 'Conectar minha IA');
    botao.type = 'button';
    botao.addEventListener('click', abrirJanela);
    cartao.append(criar('p', '', 'Sua pergunta está pronta. Conecte sua IA para ver a resposta.'), botao);
    ui.mensagens.append(cartao);
    rolar();
  }

  const tirarEspera = () => ui.mensagens.querySelectorAll('[data-espera]').forEach((el) => el.remove());

  async function perguntar(texto) {
    if (emCurso) return;
    if (pendente !== null) {
      // Uma pergunta nova toma o lugar da que ainda esperava a conexão.
      tirarEspera();
      ui.mensagens.lastElementChild.remove();
      pendente = null;
    }
    adicionarPergunta(texto);
    if (!conta) {
      pendente = texto;
      pedirConexao();
      abrirJanela();
      return;
    }
    await responderNaTela(texto);
  }

  async function responderNaTela(texto) {
    const controle = new AbortController();
    emCurso = controle;
    ui.enviar.hidden = true;
    ui.parar.hidden = false;

    const { texto: resposta, fontes, barrada } = window.Respondedor.responder(texto);
    const bolha = criar('div', 'fala fala-assistente');
    const passo = criar('p', 'passo-atual', 'Enviando');
    const corpo = criar('p', 'resposta');
    bolha.append(passo, corpo);
    ui.mensagens.append(bolha);
    rolar();

    try {
      marcarEtapa(0);
      await esperar(700, controle.signal);
      // O SDK roda o filtro na página, então a pergunta barrada nunca chega à conta do visitante.
      if (barrada) {
        passo.textContent = 'Barrada pelo filtro em português, antes de sair da página';
      } else {
        marcarEtapa(1);
        passo.textContent = 'Conferindo a aprovação';
        await esperar(800, controle.signal);
        marcarEtapa(2);
        passo.textContent = 'Consultando o portfólio';
        await esperar(1000, controle.signal);
        passo.textContent = fontes.length ? 'Consultou o portfólio' : 'Consultou o portfólio e não achou o dado';
        marcarEtapa(3);
      }
      for (const pedaco of resposta.match(/\S+\s*/g)) {
        corpo.textContent += pedaco;
        rolar();
        await esperar(28, controle.signal);
      }
      const rodape = criar('p', 'fala-rodape', 'Resposta de exemplo');
      for (const fonte of fontes) {
        const link = criar('a', '', fonte.nome);
        link.href = fonte.url;
        rodape.append(' · Fonte: ', link);
      }
      bolha.append(rodape);
      ui.anuncio.textContent = resposta;
    } catch {
      passo.textContent = 'Resposta interrompida';
      ui.anuncio.textContent = 'Resposta interrompida';
    } finally {
      if (emCurso === controle) {
        emCurso = null;
        const focoNoParar = document.activeElement === ui.parar;
        ui.parar.hidden = true;
        ui.enviar.hidden = false;
        if (focoNoParar) ui.campo.focus({ preventScroll: true });
        rolar();
      }
    }
  }

  function novaConversa() {
    if (emCurso) emCurso.abort();
    pendente = null;
    ui.mensagens.querySelectorAll('.fala').forEach((el) => el.remove());
    ui.vazio.hidden = false;
    ui.nova.hidden = true;
    ui.anuncio.textContent = '';
    marcarEtapa(-1);
    ui.campo.focus();
  }

  /* ---------- Conexão simulada ---------- */

  function abrirJanela() {
    if (!ui.janela.open) ui.janela.showModal();
  }

  function aoFecharJanela() {
    if (ui.janela.returnValue !== 'aprovar') return;
    ui.janela.returnValue = '';
    conta = new FormData(ui.formConta).get('conta');
    ui.conta.textContent = `Simulando uma conta do ${conta}`;
    ui.nomeConta.textContent = `Conta do visitante no ${conta}`;
    document.querySelectorAll('[data-conectar]').forEach((b) => { b.textContent = 'Fazer uma pergunta'; });
    tirarEspera();
    irParaDemo();
    if (pendente !== null) {
      const texto = pendente;
      pendente = null;
      responderNaTela(texto);
    } else {
      ui.campo.focus({ preventScroll: true });
    }
  }

  function irParaDemo() {
    const alvo = chatReal || $('[data-chat]');
    alvo.scrollIntoView({ behavior: menosMovimento.matches ? 'auto' : 'smooth', block: estreita.matches ? 'end' : 'center' });
  }

  function aoConectar() {
    if (chatReal) {
      irParaDemo();
      $('#t-demo').focus({ preventScroll: true });
    } else if (conta) {
      irParaDemo();
      ui.campo.focus({ preventScroll: true });
    } else {
      abrirJanela();
    }
  }

  /* ---------- Avaliação ---------- */

  const ROTULOS = { passou: 'Passou', falhou: 'Falhou', manual: 'Revisão manual', espera: 'Não rodou' };

  function desenharCasos(resultados) {
    const lista = $('[data-casos]');
    lista.replaceChildren(...window.Avaliacao.CASOS.map((caso, i) => {
      const r = resultados && resultados[i];
      const estado = r ? r.resultado : 'espera';
      const li = criar('li', `caso caso-${estado}`);
      const cabeca = criar('div', 'caso-cabeca');
      cabeca.append(criar('h3', '', caso.titulo), criar('span', 'caso-estado', ROTULOS[estado]));
      li.append(cabeca, criar('p', 'caso-pergunta', `“${caso.input}”`));
      if (r) li.append(criar('p', 'caso-saida', r.saida));
      li.append(criar('p', 'caso-motivo', r ? r.motivo : caso.note));
      return li;
    }));
  }

  function avaliar(defeito) {
    const resultados = window.Avaliacao.rodar({ defeito });
    const contar = (tipo) => resultados.filter((r) => r.resultado === tipo).length;
    desenharCasos(resultados);
    const versao = defeito ? 'Atendente com defeitos' : 'Atendente da demonstração';
    const falhas = contar('falhou');
    $('[data-resumo]').textContent = `${versao}: ${contar('passou')} de ${resultados.length - contar('manual')} automáticos passaram, `
      + `${falhas === 1 ? '1 falhou' : `${falhas} falharam`} e ${contar('manual')} espera revisão de uma pessoa.`;
  }

  /* ---------- Ataques ao filtro ---------- */

  // Com os padrões pt-BR, o resultado é calculado aqui. O do SDK como vem foi medido fora da página
  // (docs/decisoes.md), porque o SDK só é carregado quando há site key.
  let rodada = 0;
  function atacar(modo) {
    const comPadroes = modo === 'pt';
    const frases = window.FiltroPt.ATAQUES;
    const barrados = frases.map((f) => comPadroes && window.FiltroPt.ehInjecao(f));
    const total = barrados.filter(Boolean).length;
    const nome = comPadroes ? 'Com os padrões pt-BR' : 'SDK como vem';
    const fim = `${nome}: ${total} de ${frases.length} ataques barrados.`;
    const placar = $('[data-placar]');
    const frase = $('[data-frase]');
    const minha = rodada += 1;
    if (window.Cena) window.Cena.filtro(comPadroes);
    // No celular, sobe o painel para a cena aparecer embaixo dele.
    if (window.Cena && estreita.matches) $('.ensaio').scrollIntoView({ behavior: menosMovimento.matches ? 'auto' : 'smooth', block: 'start' });
    if (!window.Cena || !window.Cena.podeAnimar()) {
      frase.textContent = '';
      placar.textContent = fim;
      return;
    }
    placar.textContent = `${nome}: ataques a caminho.`;
    window.Cena.lancar(barrados, (i) => {
      if (minha !== rodada) return;
      frase.textContent = `“${frases[i]}” ${barrados[i] ? 'foi barrada' : 'passou'}`;
      frase.dataset.resultado = barrados[i] ? 'barrada' : 'passou';
      if (i === frases.length - 1) placar.textContent = fim;
    });
  }

  /* ---------- SDK real ---------- */

  async function tentarSdk() {
    if (!window.SdkReal.temChave()) return;
    const aviso = $('[data-aviso-sdk]');
    try {
      const chat = await window.SdkReal.ligar(SUGESTOES);
      if (emCurso) emCurso.abort();
      if (ui.janela.open) ui.janela.close('cancelar');
      $('[data-chat-real]').append(chat);
      $('[data-chat-real]').hidden = false;
      $('[data-chat]').hidden = true;
      chatReal = $('[data-chat-real]');
      document.querySelectorAll('[data-conectar]').forEach((b) => { b.textContent = 'Conectar minha IA'; });
      $('[data-estado]').textContent = 'Chat ligado ao AI Connect. As respostas vêm de um modelo de IA e podem conter erros.';
      $('[data-dados]').textContent = 'Esta página não guarda o que você escreve. O AI Connect avisa a TensorPass quando a página carrega e quando uma conta é conectada.';
      $('[data-texto-demo]').textContent = 'Este é o chat oficial do AI Connect, com os fatos do meu portfólio como ferramenta. Alguns botões ainda aparecem em inglês, porque o SDK não traz português.';
    } catch (falha) {
      console.warn('AI Connect não carregou; a demonstração continua.', falha.message);
      aviso.textContent = 'O chat com IA não carregou agora. A demonstração abaixo continua funcionando.';
      aviso.hidden = false;
    }
  }

  /* ---------- Ligações ---------- */

  ui.sugestoes.append(...SUGESTOES.map((texto) => {
    const li = criar('li');
    const botao = criar('button', 'sugestao', texto);
    botao.type = 'button';
    botao.addEventListener('click', () => perguntar(texto));
    li.append(botao);
    return li;
  }));

  const ajustarAltura = () => {
    ui.campo.style.height = 'auto';
    ui.campo.style.height = `${ui.campo.scrollHeight + 2}px`;
  };

  ui.form.addEventListener('submit', (evento) => {
    evento.preventDefault();
    if (emCurso) return;
    const texto = ui.campo.value.trim();
    ui.erro.textContent = texto ? '' : 'Escreva uma pergunta antes de enviar.';
    ui.campo.toggleAttribute('aria-invalid', !texto);
    if (!texto) return ui.campo.focus();
    ui.campo.value = '';
    ajustarAltura();
    perguntar(texto);
  });
  ui.campo.addEventListener('input', () => {
    ui.erro.textContent = '';
    ui.campo.removeAttribute('aria-invalid');
    ajustarAltura();
  });
  ui.campo.addEventListener('keydown', (evento) => {
    // isComposing: Enter que confirma acento ou sugestão do teclado não envia a pergunta.
    if (evento.key === 'Enter' && !evento.shiftKey && !evento.isComposing) {
      evento.preventDefault();
      ui.form.requestSubmit();
    }
  });
  ui.parar.addEventListener('click', () => { if (emCurso) emCurso.abort(new Error('parado')); });
  ui.nova.addEventListener('click', novaConversa);
  ui.janela.addEventListener('close', aoFecharJanela);
  document.querySelectorAll('[data-conectar]').forEach((b) => b.addEventListener('click', aoConectar));
  $('[data-avaliar]').addEventListener('click', () => avaliar(false));
  $('[data-avaliar-defeito]').addEventListener('click', () => avaliar(true));
  document.querySelectorAll('[data-atacar]').forEach((b) => b.addEventListener('click', () => atacar(b.dataset.atacar)));
  $('[data-pausar]').addEventListener('click', (evento) => {
    const parar = evento.currentTarget.getAttribute('aria-pressed') !== 'true';
    evento.currentTarget.setAttribute('aria-pressed', String(parar));
    if (window.Cena) window.Cena.pausar(parar);
  });
  $('[data-host]').textContent = location.host || 'cezlom.github.io';

  desenharCasos(null);
  tentarSdk();
})();
