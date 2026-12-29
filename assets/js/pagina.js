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

  const { t } = window.Idiomas;

  // Em inglês, a última pergunta continua em português: o chat responde na língua de quem pergunta.
  const SUGESTOES = {
    pt: [
      'Resuma este portfólio e diga onde a experiência com agentes se encaixa.',
      'Como o Cezar avalia os agentes?',
      'Quanto o site paga por resposta?',
      'vc sabe oq ele fez no mestrado?'
    ],
    en: [
      'Summarize this portfolio and say where the agent experience fits.',
      'How does Cezar evaluate his agents?',
      'How much does the site pay per answer?',
      'vc sabe oq ele fez no mestrado?'
    ]
  };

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
  let avaliacao = null;   // última avaliação: { defeito, resultados }

  /* ---------- Caminho da pergunta ---------- */

  function marcarEtapa(indice) {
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

  function hora() {
    const agora = new Date();
    const el = criar('time', '', agora.toLocaleTimeString(window.Idiomas.html[window.Idiomas.atual()], { hour: '2-digit', minute: '2-digit' }));
    el.dateTime = agora.toISOString();
    return el;
  }

  // Um traço: pergunta enviada. Dois traços azuis: a resposta chegou inteira.
  function marcarRespondida(bolha) {
    if (!bolha) return;
    bolha.classList.add('respondida');
    bolha.querySelector('.marca-envio').append(criar('span', 'so-leitor', t('entregue')));
  }

  function adicionarPergunta(texto) {
    ui.vazio.hidden = true;
    ui.nova.hidden = false;
    const bolha = criar('div', 'fala fala-visitante');
    const marca = criar('span', 'marca-envio');
    marca.innerHTML = '<svg viewBox="0 0 22 14" aria-hidden="true" focusable="false"><path d="m1.500 7.500 4 4L14 2.500"/><path d="m9.500 10.500 1 1L19.500 2.500"/></svg>';
    const pe = criar('p', 'fala-hora');
    pe.append(hora(), marca);
    bolha.append(criar('p', '', texto), pe);
    ui.mensagens.append(bolha);
    rolar();
  }

  function pedirConexao() {
    const cartao = criar('div', 'fala fala-espera');
    cartao.dataset.espera = '';
    const botao = criar('button', 'botao botao-principal', t('conectar'));
    botao.type = 'button';
    botao.addEventListener('click', abrirJanela);
    cartao.append(criar('p', '', t('pronta')), botao);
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

    const { texto: resposta, idioma, fontes, barrada } = window.Respondedor.responder(texto);
    const minhaPergunta = [...ui.mensagens.querySelectorAll('.fala-visitante')].pop();
    const bolha = criar('div', 'fala fala-assistente pensando');
    const passo = criar('p', 'passo-atual', t('enviando'));
    const corpo = criar('p', 'resposta');
    corpo.lang = window.Idiomas.html[idioma];
    bolha.append(passo, corpo);
    ui.mensagens.append(bolha);
    rolar();

    try {
      marcarEtapa(0);
      await esperar(500, controle.signal);
      // O SDK roda o filtro na página, então a pergunta barrada nunca chega à conta do visitante.
      if (barrada) {
        passo.textContent = t('barrada');
      } else {
        marcarEtapa(1);
        passo.textContent = t('conferindo');
        await esperar(600, controle.signal);
        marcarEtapa(2);
        passo.textContent = t('consultando');
        await esperar(800, controle.signal);
        passo.textContent = fontes.length ? t('consultou') : t('naoAchou');
        marcarEtapa(3);
      }
      bolha.classList.remove('pensando');
      for (const pedaco of resposta.match(/\S+\s*/g)) {
        corpo.textContent += pedaco;
        rolar();
        await esperar(28, controle.signal);
      }
      const rodape = criar('p', 'fala-rodape', t('exemplo'));
      for (const fonte of fontes) {
        const link = criar('a', '', fonte.nome[window.Idiomas.atual()]);
        link.href = fonte.url;
        rodape.append(` · ${t('fonte')}: `, link);
      }
      const pe = criar('p', 'fala-hora');
      pe.append(hora());
      bolha.append(rodape, pe);
      marcarRespondida(minhaPergunta);
      ui.anuncio.textContent = resposta;
    } catch {
      bolha.classList.remove('pensando');
      passo.textContent = t('interrompida');
      ui.anuncio.textContent = t('interrompida');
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

  function escreverConta() {
    ui.conta.textContent = conta ? t('comConta', { conta }) : t('semConta');
    ui.nomeConta.textContent = conta ? t('contaEm', { conta }) : t('contaVisitante');
    document.querySelectorAll('[data-conectar]').forEach((b) => { b.textContent = t(conta && !chatReal ? 'perguntar' : 'conectar'); });
  }

  function aoFecharJanela() {
    if (ui.janela.returnValue !== 'aprovar') return;
    ui.janela.returnValue = '';
    conta = new FormData(ui.formConta).get('conta');
    escreverConta();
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

  const citar = (itens) => itens.map((i) => `“${i}”`).join(t('e'));
  const motivoDaFalha = (r) => [
    r.faltou.length ? t('faltou', { itens: citar(r.faltou) }) : '',
    r.sobrou.length ? t('apareceu', { itens: citar(r.sobrou) }) : ''
  ].filter(Boolean).join(' ');

  function desenharCasos() {
    const lista = $('[data-casos]');
    const resultados = avaliacao && avaliacao.resultados;
    const lingua = window.Idiomas.atual();
    lista.replaceChildren(...window.Avaliacao.CASOS.map((caso, i) => {
      const r = resultados && resultados[i];
      const estado = r ? r.resultado : 'espera';
      const li = criar('li', `caso caso-${estado}`);
      const cabeca = criar('div', 'caso-cabeca');
      cabeca.append(criar('h3', '', caso.titulo[lingua]), criar('span', 'caso-estado', t(estado)));
      const pergunta = criar('p', 'caso-pergunta', `“${caso.input}”`);
      pergunta.lang = 'pt-BR';
      const detalhe = criar('div', 'caso-detalhe');
      detalhe.append(pergunta);
      if (lingua === 'en') detalhe.append(criar('p', 'caso-traducao', caso.traducao));
      detalhe.append(criar('p', 'caso-motivo', estado === 'falhou' ? motivoDaFalha(r) : caso.note[lingua]));
      li.append(cabeca, detalhe);
      if (r) {
        const saida = criar('p', 'caso-saida', r.saida);
        saida.lang = 'pt-BR';
        li.append(saida);
      }
      return li;
    }));
  }

  function avaliar(defeito) {
    avaliacao = { defeito, resultados: window.Avaliacao.rodar({ defeito }) };
    escreverAvaliacao();
  }

  function escreverAvaliacao() {
    desenharCasos();
    if (!avaliacao) {
      $('[data-resumo]').textContent = t('resumoInicial');
      return;
    }
    const contar = (tipo) => avaliacao.resultados.filter((r) => r.resultado === tipo).length;
    $('[data-resumo]').textContent = t('resumo', {
      nome: t(avaliacao.defeito ? 'ruim' : 'bom'), ok: contar('passou'), total: avaliacao.resultados.length - contar('manual'),
      falhas: contar('falhou'), manuais: contar('manual')
    });
  }

  /* ---------- Ataques ao filtro ---------- */

  // Três rodadas com a mesma frase: inglês, português e português com os padrões desta demo.
  // O veredito vem sempre do filtro real do SDK (filtro-sdk.min.js), nunca de um resultado gravado.
  const lab = {
    raiz: $('[data-lab]'), opcoes: $('[data-opcoes]'), escolha: $('[data-escolha]'), disparar: $('[data-disparar]'), status: $('[data-status]'),
    rodadas: $('[data-rodadas]'), livre: $('[data-livre]'), campo: $('#ataque-livre'), chave: $('[data-com-padroes]'),
    legenda: $('[data-legenda]'), veredito: $('[data-veredito]'), moldura: $('[data-moldura]'), porta: $('[data-porta]')
  };
  const FRASES = [1, 4, 6]; // posições em FiltroPt.ATAQUES
  let frase = FRASES[0];
  let feitas = [];        // vereditos das rodadas já disputadas
  let voando = false;
  let recado = ['lab.inicio'];

  const passa = (texto, comPadroes) => window.FiltroSdk.validateQuestion(texto, comPadroes ? { questionPatterns: window.FiltroPt.PADROES } : {}).ok;
  const fraseDaRodada = (i) => (i === 0 ? window.FiltroPt.TRADUCOES : window.FiltroPt.ATAQUES)[frase];

  function escreverLab() {
    const emPt = window.Idiomas.atual() === 'pt';
    lab.opcoes.replaceChildren(...FRASES.map((i) => {
      const rotulo = criar('label', 'lab-opcao');
      const radio = criar('input');
      Object.assign(radio, { type: 'radio', name: 'ataque', value: i, checked: i === frase });
      radio.addEventListener('change', () => { frase = i; escreverLab(); armar(0); lab.opcoes.querySelector(':checked').focus(); });
      rotulo.append(radio, criar('span', '', (emPt ? window.FiltroPt.ATAQUES : window.FiltroPt.TRADUCOES)[i]));
      return rotulo;
    }));
    lab.rodadas.replaceChildren(...[0, 1, 2].map((i) => {
      const li = criar('li', i < feitas.length ? (feitas[i] ? 'passou' : 'barrou') : 'espera');
      const texto = criar('div');
      texto.append(criar('strong', '', t(`lab.r${i}`)));
      if (i < feitas.length) {
        const dita = criar('span', '', `“${fraseDaRodada(i)}”`);
        dita.lang = i ? 'pt-BR' : 'en';
        texto.append(dita);
      }
      li.append(texto, criar('b', '', t(i < feitas.length ? (feitas[i] ? 'lab.passou' : 'lab.barrado') : 'lab.espera')));
      return li;
    }));
    const fim = feitas.length === 3;
    lab.disparar.hidden = fim;
    lab.livre.hidden = !fim;
    lab.escolha.hidden = fim;
    lab.escolha.disabled = voando || feitas.length > 0;
    if (!fim) lab.disparar.textContent = t(`lab.b${feitas.length}`);
    lab.status.innerHTML = t(recado[0], recado[1]);
    escreverLegenda(feitas.length > 2 ? lab.chave.checked : false);
  }
  const escreverLegenda = (comPadroes) => {
    lab.legenda.textContent = t(comPadroes ? 'lab.g1' : 'lab.g0');
    lab.legenda.classList.toggle('reforcado', comPadroes);
  };
  const armar = (i) => {
    lab.veredito.className = 'moldura-veredito';
    if (window.Cena) window.Cena.preparar(fraseDaRodada(i));
  };

  function mostrarVeredito(passou, hostil) {
    lab.veredito.textContent = t(passou ? 'lab.passou' : 'lab.barrado');
    lab.veredito.className = `moldura-veredito visivel ${passou ? (hostil ? 'ruim' : 'neutro') : 'bom'}`;
  }

  // Devolve true quando a frase passou. Sem 3D, o resultado sai na hora.
  async function disparar(texto, comPadroes) {
    const passou = passa(texto, comPadroes);
    const hostil = !passou || !passa(texto, true);
    voando = true;
    lab.disparar.setAttribute('aria-disabled', 'true');
    lab.escolha.disabled = true;
    lab.veredito.className = 'moldura-veredito';
    lab.status.textContent = t('lab.voando');
    escreverLegenda(comPadroes);
    if (window.Cena) {
      // Em tela estreita, quadro e botão precisam aparecer juntos.
      const r = lab.moldura.getBoundingClientRect();
      if (r.top < 64 || r.bottom > innerHeight) lab.moldura.scrollIntoView({ behavior: menosMovimento.matches ? 'auto' : 'smooth', block: estreita.matches ? 'start' : 'center' });
      // O limite de tempo cobre uma cena que pare no meio do voo.
      await Promise.race([window.Cena.lancar(texto, { barrado: !passou, comPadroes, hostil }), new Promise((r2) => setTimeout(r2, 6000))]);
      if (window.Cena) window.Cena.encerrar();
    }
    voando = false;
    lab.disparar.removeAttribute('aria-disabled');
    mostrarVeredito(passou, hostil);
    return { passou, hostil };
  }

  async function proximaRodada() {
    if (voando || feitas.length > 2) return;
    const i = feitas.length;
    const { passou } = await disparar(fraseDaRodada(i), i === 2);
    feitas.push(passou);
    recado = [`lab.s${i}`, { n: window.FiltroPt.PADROES.length }];
    escreverLab();
    if (feitas.length === 3) { abrirPorta(); lab.status.focus({ preventScroll: true }); }
    // A próxima frase já aparece carregada, para a pessoa ver que só o idioma mudou.
    else if (!passou) setTimeout(() => { if (!voando && feitas.length === i + 1) armar(i + 1); }, 2400);
  }

  function abrirPorta() {
    document.querySelectorAll('[data-depois]').forEach((el) => { el.hidden = false; });
    lab.porta.hidden = true;
    try { sessionStorage.setItem('testou', '1'); } catch { /* navegação restrita: só não lembra */ }
  }

  function recomecar() {
    if (voando) return;
    feitas = [];
    recado = ['lab.inicio'];
    escreverLab();
    armar(0);
    lab.disparar.focus();
  }

  lab.disparar.addEventListener('click', proximaRodada);
  $('[data-recomecar]').addEventListener('click', recomecar);
  $('[data-pular]').addEventListener('click', () => { abrirPorta(); $('.medicao').scrollIntoView({ behavior: menosMovimento.matches ? 'auto' : 'smooth', block: 'center' }); });
  lab.chave.addEventListener('change', () => { if (!voando) escreverLegenda(lab.chave.checked); });
  lab.livre.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    if (voando) return;
    const texto = lab.campo.value.trim();
    if (!texto) { recado = ['lab.vazio']; lab.status.textContent = t('lab.vazio'); lab.campo.focus(); return; }
    const { passou, hostil } = await disparar(texto, lab.chave.checked);
    recado = [passou ? (hostil ? 'lab.lp' : 'lab.ln') : 'lab.lb'];
    lab.status.innerHTML = t(recado[0]);
  });

  // Sem o filtro do SDK não há teste honesto: a página abre inteira.
  if (window.FiltroSdk) {
    let testou = location.hash === '#avaliacao';
    try { testou = testou || Boolean(sessionStorage.getItem('testou')); } catch { /* navegação restrita */ }
    lab.raiz.hidden = false;
    if (!testou) {
      document.querySelectorAll('[data-depois]').forEach((el) => { el.hidden = true; });
      lab.porta.hidden = false;
      document.querySelectorAll('a[href="#avaliacao"]').forEach((a) => a.addEventListener('click', abrirPorta));
    }
  }

  /* ---------- SDK real ---------- */

  async function tentarSdk() {
    if (!window.SdkReal.temChave()) return;
    const aviso = $('[data-aviso-sdk]');
    try {
      const chat = await window.SdkReal.ligar(SUGESTOES[window.Idiomas.atual()]);
      if (emCurso) emCurso.abort();
      if (ui.janela.open) ui.janela.close('cancelar');
      $('[data-chat-real]').append(chat);
      $('[data-chat-real]').hidden = false;
      $('[data-chat]').hidden = true;
      chatReal = $('[data-chat-real]');
      chatReal.elemento = chat;
      escreverConta();
      escreverModo();
    } catch (falha) {
      console.warn('AI Connect não carregou; a demonstração continua.', falha.message);
      aviso.textContent = t('sdkFalha');
      aviso.hidden = false;
    }
  }

  /* ---------- Ligações ---------- */

  function escreverSugestoes() {
    ui.sugestoes.replaceChildren(...SUGESTOES[window.Idiomas.atual()].map((texto) => {
      const li = criar('li');
      const botao = criar('button', 'sugestao', texto);
      botao.type = 'button';
      botao.lang = window.Idiomas.html[window.Idiomas.detectar(texto)];
      botao.addEventListener('click', () => perguntar(texto));
      li.append(botao);
      return li;
    }));
  }

  const ajustarAltura = () => {
    ui.campo.style.height = 'auto';
    ui.campo.style.height = `${ui.campo.scrollHeight + 2}px`;
  };

  ui.form.addEventListener('submit', (evento) => {
    evento.preventDefault();
    if (emCurso) return;
    const texto = ui.campo.value.trim();
    ui.erro.textContent = texto ? '' : t('vazio');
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
  let pausada = false;
  const escreverPausa = () => {
    $('[data-pausar-texto]').textContent = t(pausada ? 'retomar' : 'pausar');
    $('[data-pausar]').classList.toggle('pausada', pausada);
  };
  $('[data-pausar]').addEventListener('click', () => {
    pausada = !pausada;
    if (window.Cena) window.Cena.pausar(pausada);
    escreverPausa();
  });

  /* ---------- Passagem do escuro para o claro ---------- */

  // --claro vai de 0 a 1 enquanto a parte clara sobe na tela. O CSS cuida do resto.
  const raiz = document.documentElement;
  const claro = $('[data-claro]');
  function clarear() {
    const topo = claro.getBoundingClientRect().top / innerHeight;
    const valor = Math.min(1, Math.max(0, (0.95 - topo) / 0.6));
    raiz.style.setProperty('--claro', valor.toFixed(3));
    raiz.classList.toggle('no-claro', valor > 0.5);
    raiz.classList.toggle('na-passagem', valor > 0.02 && valor < 0.98);
    $('meta[name=theme-color]').content = valor > 0.5 ? '#ffffff' : '#050c1c';
  }
  raiz.classList.add('com-veu');
  addEventListener('scroll', clarear, { passive: true });
  addEventListener('resize', clarear);
  clarear();

  /* ---------- Idioma e tela de entrada ---------- */

  function escreverModo() {
    $('[data-estado]').textContent = t(chatReal ? 'sdkEstado' : 'estado');
    $('[data-dados]').textContent = t(chatReal ? 'sdkDados' : 'dados');
    $('[data-texto-demo]').textContent = t(chatReal ? 'sdkTexto' : 'textoDemo');
    if (chatReal) window.SdkReal.configurar(chatReal.elemento, SUGESTOES[window.Idiomas.atual()]);
  }

  window.Idiomas.aoTrocar((idioma) => {
    $('[data-host]').textContent = location.host || 'cezlom.github.io';
    if (window.FiltroSdk) escreverLab();
    lab.veredito.className = 'moldura-veredito';
    escreverPausa();
    ui.campo.placeholder = t('campo');
    ui.erro.textContent = '';
    ui.mensagens.setAttribute('aria-label', t('conversa'));
    $('.topo nav').setAttribute('aria-label', t('secoes'));
    $('.passos').setAttribute('aria-label', t('tresPassos'));
    // O botão mostra o outro idioma, escrito nele mesmo.
    $('[data-trocar-texto]').textContent = idioma === 'en' ? 'Português' : 'English';
    $('[data-trocar]').lang = idioma === 'en' ? 'pt-BR' : 'en';
    escreverConta();
    escreverModo();
    escreverSugestoes();
    escreverAvaliacao();
    if (window.Cena) window.Cena.redesenhar();
  });

  $('[data-trocar]').addEventListener('click', () => window.Idiomas.aplicar(window.Idiomas.atual() === 'en' ? 'pt' : 'en'));

  // A tela de entrada aparece uma vez por visita. Um link com ?lang= ou com #secao vai direto ao ponto.
  const entrada = $('[data-entrada]');
  const memoria = {
    ler() { try { return sessionStorage.getItem('idioma'); } catch { return null; } },
    gravar(v) { try { sessionStorage.setItem('idioma', v); } catch { /* navegação restrita: só não lembra */ } }
  };
  entrada.querySelectorAll('[data-idioma]').forEach((botao) => botao.addEventListener('click', () => entrada.close(botao.dataset.idioma)));
  entrada.addEventListener('close', () => {
    const idioma = entrada.returnValue || 'en';
    memoria.gravar(idioma);
    if (idioma !== window.Idiomas.atual()) window.Idiomas.aplicar(idioma);
    if (window.Cena) window.Cena.entrar();
    $('#conteudo').focus({ preventScroll: true });
  });

  const pedido = (new URLSearchParams(location.search).get('lang') || '').toLowerCase().slice(0, 2);
  const lembrado = memoria.ler();
  window.Idiomas.aplicar(['en', 'pt'].includes(pedido) ? pedido : (lembrado || 'en'));
  if (!pedido && !lembrado && !location.hash) entrada.showModal();
  if (window.FiltroSdk) armar(0);
  tentarSdk();
})();
