// Cena 3D do fluxo do AI Connect sobre uma placa de circuito.
// Da esquerda para a direita: página do site, filtro de perguntas, carteira e conta de IA.
// Laranja é a pergunta indo; azul é a resposta voltando.
// Se o WebGL falhar, window.Cena fica nulo e a página usa o desenho em SVG.
(function () {
  'use strict';

  window.Cena = null;
  const tela = document.querySelector('[data-cena]');
  const raiz = document.documentElement;
  if (!tela || !window.THREE) return;

  const T = window.THREE;
  const COR = { fundo: 0x050c1c, painel: 0x10213f, laranja: 0xff7a1a, azul: 0x3aa0ff, claro: 0x86c5ff, texto: 0xedf3ff, vermelho: 0xff4a3d };
  const semMovimento = window.matchMedia('(prefers-reduced-motion: reduce)');
  const estreita = () => innerWidth < 900;
  const v = (x, y, z) => new T.Vector3(x, y, z);
  const mistura = (a, b, t) => a + (b - a) * t;
  const suave = (t) => t * t * (3 - 2 * t);
  const limitar = (n) => Math.min(1, Math.max(0, n));

  let motor;
  try {
    motor = new T.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: 'high-performance' });
  } catch {
    return;
  }
  motor.toneMapping = T.NeutralToneMapping;
  motor.toneMappingExposure = 1.05;

  const cena = new T.Scene();
  cena.background = new T.Color(COR.fundo);
  cena.fog = new T.FogExp2(COR.fundo, 0.026);
  const camera = new T.PerspectiveCamera(38, 1, 0.1, 120);

  /* ---------- Luz ---------- */

  cena.add(new T.AmbientLight(0x6f8fc8, 1.1));
  const sol = new T.DirectionalLight(0xbfd8ff, 2.2);
  sol.position.set(-6, 12, 9);
  cena.add(sol);
  const luzLaranja = new T.PointLight(COR.laranja, 90, 18);
  luzLaranja.position.set(-4, 3, 1.5);
  const luzAzul = new T.PointLight(COR.azul, 130, 20);
  luzAzul.position.set(9, 4, 2);
  cena.add(luzLaranja, luzAzul);

  /* ---------- Placa de circuito ---------- */

  // Sorteio com semente fixa: a placa é igual em toda visita.
  let semente = 11;
  const sorte = () => { semente = (semente * 16807) % 2147483647; return semente / 2147483647; };

  const metal = (cor, extra) => new T.MeshStandardMaterial(Object.assign({ color: cor, metalness: 0.55, roughness: 0.38 }, extra));
  const materialPlaca = new T.MeshStandardMaterial({ color: 0x07132a, metalness: 0.3, roughness: 0.75 });
  if (window.TEXTURA_PLACA) {
    const foto = new Image();
    foto.onload = () => {
      const textura = new T.Texture(foto);
      textura.colorSpace = T.SRGBColorSpace;
      textura.wrapS = T.RepeatWrapping;
      textura.wrapT = T.RepeatWrapping;
      textura.repeat.set(14, 9);
      textura.anisotropy = Math.min(8, motor.capabilities.getMaxAnisotropy());
      textura.needsUpdate = true;
      materialPlaca.map = textura;
      materialPlaca.color.set(0x5d7cb0);
      materialPlaca.needsUpdate = true;
      if (semMovimento.matches && window.Cena) window.Cena.redesenhar();
    };
    foto.src = window.TEXTURA_PLACA;
  }
  const chao = new T.Mesh(new T.PlaneGeometry(140, 90), materialPlaca);
  chao.rotation.x = -Math.PI / 2;
  chao.position.y = -0.02;
  cena.add(chao);

  (function trilhas() {
    const pontos = [];
    const ilhas = [];
    const direcoes = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
    for (let i = 0; i < 210; i += 1) {
      let x = Math.round((sorte() - 0.5) * 64);
      let z = Math.round((sorte() - 0.5) * 38) - 2;
      let d = Math.floor(sorte() * 4);
      ilhas.push([x, z]);
      const trechos = 2 + Math.floor(sorte() * 3);
      for (let k = 0; k < trechos; k += 1) {
        const passo = 1 + Math.floor(sorte() * 4);
        const [dx, dz] = direcoes[d];
        pontos.push(x, 0.01, z, x + dx * passo, 0.01, z + dz * passo);
        x += dx * passo;
        z += dz * passo;
        d = d < 4 ? 4 + Math.floor(sorte() * 4) : Math.floor(sorte() * 4);
      }
      ilhas.push([x, z]);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(new Float32Array(pontos), 3));
    cena.add(new T.LineSegments(geo, new T.LineBasicMaterial({ color: 0x2f6fb8, transparent: true, opacity: 0.5 })));

    const furos = new T.InstancedMesh(new T.RingGeometry(0.07, 0.15, 14), new T.MeshBasicMaterial({ color: 0x4d95e0 }), ilhas.length);
    const molde = new T.Object3D();
    molde.rotation.x = -Math.PI / 2;
    ilhas.forEach(([x, z], i) => { molde.position.set(x, 0.015, z); molde.updateMatrix(); furos.setMatrixAt(i, molde.matrix); });
    cena.add(furos);
  })();

  (function componentes() {
    const caixas = new T.InstancedMesh(new T.RoundedBoxGeometry(1, 1, 1, 2, 0.08), metal(0x17305c), 90);
    const cilindros = new T.InstancedMesh(new T.CylinderGeometry(0.5, 0.5, 1, 20), metal(0x24467f, { metalness: 0.8, roughness: 0.25 }), 50);
    const molde = new T.Object3D();
    // O corredor central fica livre para o rio e para os objetos principais.
    const lugar = () => {
      const lado = sorte() < 0.62 ? -1 : 1;
      return [(sorte() - 0.5) * 50, lado < 0 ? -4.2 - sorte() * 15 : 5.5 + sorte() * 7];
    };
    for (let i = 0; i < caixas.count; i += 1) {
      const [x, z] = lugar();
      const alt = 0.18 + sorte() * (z < 0 ? 0.9 : 0.25);
      molde.position.set(x, alt / 2, z);
      molde.scale.set(0.5 + sorte() * 1.8, alt, 0.5 + sorte() * 1.2);
      molde.updateMatrix();
      caixas.setMatrixAt(i, molde.matrix);
    }
    for (let i = 0; i < cilindros.count; i += 1) {
      const [x, z] = lugar();
      const alt = 0.4 + sorte() * (z < 0 ? 1.3 : 0.3);
      const raio = 0.3 + sorte() * 0.6;
      molde.position.set(x, alt / 2, z);
      molde.scale.set(raio, alt, raio);
      molde.updateMatrix();
      cilindros.setMatrixAt(i, molde.matrix);
    }
    cena.add(caixas, cilindros);
  })();

  /* ---------- Página do site ---------- */

  const pagina = new T.Group();
  const quadro = document.createElement('canvas');
  quadro.width = 1024;
  quadro.height = 768;
  const tinta = quadro.getContext('2d');
  const imagem = new T.CanvasTexture(quadro);
  imagem.colorSpace = T.SRGBColorSpace;
  imagem.anisotropy = 8;

  function linhas(texto, largura, maximo) {
    const saida = [''];
    for (const palavra of texto.split(/\s+/)) {
      const tentativa = `${saida[saida.length - 1]} ${palavra}`.trim();
      if (tinta.measureText(tentativa).width <= largura) saida[saida.length - 1] = tentativa;
      else if (saida.length === maximo) { saida[saida.length - 1] += '…'; break; } else saida.push(palavra);
    }
    return saida;
  }

  // Desenha a "tela" da página, com a última pergunta feita no chat.
  let ultimaPergunta = null;
  function desenharPagina(pergunta) {
    if (pergunta) ultimaPergunta = pergunta;
    const frase = ultimaPergunta || window.Idiomas.t('perguntaCena');
    const fonte = "'Atkinson Hyperlegible Next Variable', system-ui, sans-serif";
    tinta.fillStyle = '#0b1b3a';
    tinta.fillRect(0, 0, 1024, 768);
    tinta.fillStyle = '#1b3767';
    tinta.fillRect(0, 0, 1024, 92);
    ['#ff7a1a', '#3aa0ff', '#86c5ff'].forEach((cor, i) => {
      tinta.fillStyle = cor;
      tinta.beginPath();
      tinta.arc(56 + i * 44, 46, 13, 0, 7);
      tinta.fill();
    });
    tinta.fillStyle = '#edf3ff';
    tinta.font = `700 62px ${fonte}`;
    tinta.fillText(window.Idiomas.t('seuSite'), 64, 196);
    tinta.fillStyle = '#31568f';
    [[64, 236, 620], [64, 276, 500]].forEach(([x, y, l]) => { tinta.beginPath(); tinta.roundRect(x, y, l, 20, 10); tinta.fill(); });

    tinta.font = `500 46px ${fonte}`;
    const texto = linhas(frase, 660, 3);
    const alto = texto.length * 58 + 44;
    tinta.fillStyle = '#c2560a';
    tinta.beginPath();
    tinta.roundRect(210, 360, 750, alto, 28);
    tinta.fill();
    tinta.fillStyle = '#ffffff';
    texto.forEach((l, i) => tinta.fillText(l, 250, 424 + i * 58));

    tinta.strokeStyle = '#5b7aa8';
    tinta.lineWidth = 4;
    tinta.beginPath();
    tinta.roundRect(64, 650, 896, 78, 20);
    tinta.stroke();
    imagem.needsUpdate = true;
  }
  desenharPagina();
  if (document.fonts) document.fonts.load("700 62px 'Atkinson Hyperlegible Next Variable'").then(() => desenharPagina()).catch(() => {});

  const corpoPagina = new T.Mesh(new T.RoundedBoxGeometry(4.3, 3.3, 0.22, 4, 0.1), metal(0x2a5296));
  const vidro = new T.Mesh(new T.PlaneGeometry(4.08, 3.06), new T.MeshBasicMaterial({ map: imagem, toneMapped: false }));
  vidro.position.z = 0.115;
  pagina.add(corpoPagina, vidro);
  pagina.position.set(-9.6, 2.2, -0.2);
  pagina.rotation.y = 0.12;
  cena.add(pagina);

  /* ---------- Filtro de perguntas ---------- */

  const filtro = new T.Group();
  const matFiltro = new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
    uniforms: { tempo: { value: 0 }, forca: { value: 0.35 }, choque: { value: 0 } },
    vertexShader: 'varying vec2 p; void main(){ p = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 p; uniform float tempo; uniform float forca; uniform float choque;
      float hexa(vec2 q){ q = abs(q); return max(dot(q, normalize(vec2(1.0, 1.7320508))), q.x); }
      void main(){
        vec2 q = (p - 0.5) * 11.0; vec2 r = vec2(1.0, 1.7320508); vec2 h = r * 0.5;
        vec2 a = mod(q, r) - h; vec2 b = mod(q - h, r) - h; vec2 g = dot(a, a) < dot(b, b) ? a : b;
        float borda = smoothstep(0.40, 0.49, hexa(g));
        float dist = length(p - 0.5) * 2.0;
        float disco = 1.0 - smoothstep(0.94, 1.0, dist);
        float aro = smoothstep(0.88, 0.97, dist) * disco;
        float onda = 0.55 + 0.45 * sin(dist * 9.0 - tempo * 1.6);
        vec3 cor = mix(vec3(0.23, 0.63, 1.0), vec3(0.75, 0.9, 1.0), choque);
        float luz = (borda * onda * 0.55 + 0.05 + aro * 1.3) * forca + choque * borda * 0.7;
        gl_FragColor = vec4(cor * luz * disco, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const escudo = new T.Mesh(new T.PlaneGeometry(3.9, 3.9), matFiltro);
  escudo.rotation.y = Math.PI / 2;
  filtro.add(escudo);
  filtro.position.set(-5, 2.1, 0);
  cena.add(filtro);

  /* ---------- Carteira ---------- */

  const carteira = new T.Group();
  const couro = new T.Mesh(new T.RoundedBoxGeometry(2.5, 1.7, 0.62, 5, 0.2), metal(0x1d4380, { metalness: 0.35, roughness: 0.45 }));
  const aba = new T.Mesh(new T.RoundedBoxGeometry(0.95, 0.62, 0.2, 4, 0.1), metal(0x2d61b0));
  aba.position.set(0.82, 0, 0.3);
  const fecho = new T.Mesh(new T.SphereGeometry(0.13, 24, 16), new T.MeshBasicMaterial({ color: COR.laranja }));
  fecho.position.set(0.68, 0, 0.42);
  const cartoes = [COR.claro, COR.laranja, COR.texto].map((cor, i) => {
    const cartao = new T.Mesh(new T.RoundedBoxGeometry(1.9 - i * 0.12, 1.1, 0.06, 3, 0.03), metal(cor, { metalness: 0.2, roughness: 0.35 }));
    cartao.position.set(-0.1 + i * 0.07, 0.72 + i * 0.2, 0.17 - i * 0.15);
    carteira.add(cartao);
    return cartao;
  });
  carteira.add(couro, aba, fecho);
  carteira.position.set(0, 2, 0);
  carteira.rotation.y = -0.28;
  const aneis = new T.Group();
  [2.05, 2.3].forEach((raio, i) => {
    const anel = new T.Mesh(new T.TorusGeometry(raio, i ? 0.018 : 0.045, 10, 90), new T.MeshBasicMaterial({ color: i ? COR.claro : COR.laranja }));
    anel.rotation.y = Math.PI / 2;
    aneis.add(anel);
  });
  aneis.position.copy(carteira.position);
  cena.add(carteira, aneis);

  /* ---------- Conta de IA ---------- */

  const conta = new T.Group();
  const chip = new T.Mesh(new T.RoundedBoxGeometry(3.6, 0.42, 3.6, 3, 0.08), metal(0x14294d, { metalness: 0.75, roughness: 0.28 }));
  chip.position.y = 0.32;
  const tampa = new T.Mesh(new T.RoundedBoxGeometry(2.5, 0.16, 2.5, 3, 0.05), metal(0x2b5aa5, { metalness: 0.9, roughness: 0.2 }));
  tampa.position.y = 0.6;
  const pinos = new T.InstancedMesh(new T.BoxGeometry(0.12, 0.07, 0.46), metal(0xbcd3f5, { metalness: 0.95, roughness: 0.2 }), 48);
  const molde = new T.Object3D();
  for (let i = 0; i < 48; i += 1) {
    const lado = Math.floor(i / 12);
    const ao = -1.54 + (i % 12) * 0.28;
    molde.position.set(lado < 2 ? ao : (lado === 2 ? -1.98 : 1.98), 0.12, lado < 2 ? (lado ? 1.98 : -1.98) : ao);
    molde.rotation.y = lado < 2 ? 0 : Math.PI / 2;
    molde.updateMatrix();
    pinos.setMatrixAt(i, molde.matrix);
  }
  const nucleo = new T.Mesh(new T.IcosahedronGeometry(0.66, 1), new T.MeshStandardMaterial({ color: 0x0d3f86, emissive: COR.azul, emissiveIntensity: 1.1, flatShading: true, metalness: 0.4, roughness: 0.25 }));
  const casca = new T.Mesh(new T.IcosahedronGeometry(1.12, 1), new T.MeshBasicMaterial({ color: COR.claro, wireframe: true, transparent: true, opacity: 0.45 }));
  const orbita = new T.Mesh(new T.TorusGeometry(1.5, 0.02, 8, 90), new T.MeshBasicMaterial({ color: COR.azul }));
  [nucleo, casca, orbita].forEach((m) => { m.position.y = 2.2; });
  conta.add(chip, tampa, pinos, nucleo, casca, orbita);
  conta.position.set(9, 0, 0);
  cena.add(conta);

  /* ---------- Rio de luz ---------- */

  // Cada fio é um tubo com brilho que corre no sentido do fluxo. `pulso` acende um trecho, de 0 a 1.
  const materialRio = (cor) => new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    uniforms: { cor: { value: new T.Color(cor) }, tempo: { value: 0 }, fase: { value: 0 }, brilho: { value: 1 }, pulso: { value: -1 } },
    vertexShader: 'varying float u; void main(){ u = uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying float u; uniform vec3 cor; uniform float tempo; uniform float fase; uniform float brilho; uniform float pulso;
      void main(){
        float corrida = pow(0.5 + 0.5 * sin((u * 5.0 - tempo * 0.55 + fase) * 6.2831), 6.0);
        float trecho = pulso < 0.0 ? 0.0 : exp(-pow((u - pulso) * 13.0, 2.0));
        float pontas = smoothstep(0.0, 0.05, u) * smoothstep(1.0, 0.95, u);
        gl_FragColor = vec4(cor * (0.30 + corrida * 0.55 + trecho * 1.8) * brilho * pontas, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });

  const ida = [];
  const volta = [];
  const PASSAGENS = [-7.5, -5, 0, 7.9];
  function fioIda(i, total) {
    const volta1 = (i / total) * Math.PI * 2;
    const raio = 0.25 + 0.95 * ((i * 7) % total) / total;
    const pontos = [];
    for (let k = 0; k <= 34; k += 1) {
      const x = -7.5 + (15.5 * k) / 34;
      const perto = Math.min(...PASSAGENS.map((p) => Math.abs(x - p)));
      const abre = 0.16 + 0.84 * suave(limitar(perto / 2.3));
      const giro = volta1 + x * 0.22;
      pontos.push(v(x, 2.05 + Math.sin(giro) * raio * abre * 0.85 + Math.sin(x * 0.7) * 0.12, Math.cos(giro) * raio * abre * 1.25));
    }
    return new T.CatmullRomCurve3(pontos);
  }
  function fioVolta(i) {
    const d = (i - 1.5) * 0.22;
    return new T.CatmullRomCurve3([v(8.6, 1.9, 0.6), v(7, 1.1 + d * 0.4, 3.1 + d), v(2, 0.6 + d * 0.3, 4.1 + d), v(-4, 0.6 + d * 0.3, 3.9 + d), v(-7.4, 0.8 + d * 0.3, 2.2 + d), v(-8.1, 1.05, 0.2)]);
  }
  const FIOS = estreita() ? 13 : 20;
  for (let i = 0; i < FIOS; i += 1) {
    const mat = materialRio(COR.laranja);
    mat.uniforms.fase.value = (i * 0.37) % 1;
    mat.uniforms.brilho.value = i % 4 ? 0.65 : 1.25;
    const fio = new T.Mesh(new T.TubeGeometry(fioIda(i, FIOS), 130, i % 4 ? 0.02 : 0.045, 6), mat);
    ida.push(mat);
    cena.add(fio);
  }
  for (let i = 0; i < 4; i += 1) {
    const mat = materialRio(COR.azul);
    mat.uniforms.fase.value = i * 0.21;
    mat.uniforms.brilho.value = i === 1 ? 1.5 : 0.8;
    cena.add(new T.Mesh(new T.TubeGeometry(fioVolta(i), 130, i === 1 ? 0.05 : 0.022, 6), mat));
    volta.push(mat);
  }

  /* ---------- Ataques ---------- */

  const ataques = Array.from({ length: 12 }, (_, i) => {
    const mat = new T.MeshStandardMaterial({ color: 0xa01208, emissive: COR.vermelho, emissiveIntensity: 0.75, flatShading: true, transparent: true });
    const cubo = new T.Mesh(new T.IcosahedronGeometry(0.21, 0), mat);
    cubo.visible = false;
    cena.add(cubo);
    const ang = i * 2.4;
    return { cubo, y: 2.1 + Math.sin(ang) * (0.3 + (i % 4) * 0.24), z: Math.cos(ang) * (0.3 + (i % 3) * 0.36), inicio: -99, barrado: false, avisou: true };
  });

  // `barrados[i]` diz se o filtro reconheceu a frase i. `aoChegar(i)` é chamado quando ela alcança o filtro.
  function lancar(barrados, aoChegar) {
    ataques.forEach((a, i) => Object.assign(a, { inicio: relogio + i * 0.42, barrado: barrados[i], avisou: false, aoChegar: () => aoChegar(i) }));
  }

  function moverAtaques() {
    const VOO = 1.1;
    for (const a of ataques) {
      const t = relogio - a.inicio;
      const fim = a.barrado ? VOO + 1 : VOO * 2.6;
      if (a.avisou && t > fim) { a.cubo.visible = false; continue; }
      a.cubo.visible = t >= 0 && t <= fim;
      if (t < 0) continue;
      if (t >= VOO && !a.avisou) {
        a.avisou = true;
        if (a.barrado) matFiltro.uniforms.choque.value = 1;
        a.aoChegar();
      }
      const q = t - VOO;
      if (a.barrado && q > 0) {
        a.cubo.position.set(-5.2 - q * 2.2, a.y + q * 1.6 - q * q * 3.6, a.z * (1 + q * 1.4));
        a.cubo.material.opacity = limitar(1 - q);
      } else {
        a.cubo.position.set(-8.6 + (3.6 * t) / VOO, a.y, a.z);
        a.cubo.material.opacity = limitar((fim - t) * 3);
      }
      a.cubo.rotation.set(t * 5, t * 4, 0);
    }
  }

  let etapa = -1;       // etapa do chat, de 0 a 3; -1 é parado
  let desdeEtapa = 0;

  /* ---------- Câmera guiada pela rolagem ---------- */

  // `lado` e `alto` deslocam o assunto na tela, para o texto ter o seu espaço. `luz` escurece a cena sob textos longos.
  const TOMADAS = {
    abertura: { de: v(21, 9.5, 23), para: v(2.4, 1.2, 0), lado: 0.215, alto: 0.03, luz: 1 },
    passo2: { de: v(-8.2, 3.4, 12.6), para: v(-8.6, 2, 0), lado: 0.24, alto: 0, luz: 1 },
    passo1: { de: v(8.4, 4.3, 7.4), para: v(0, 2.1, 0), lado: 0.24, alto: 0, luz: 1 },
    passo3: { de: v(17.4, 5.4, 8), para: v(9, 1.6, 0), lado: 0.24, alto: 0, luz: 1 },
    demonstracao: { de: v(0, 0, 0), para: v(0, 0, 0), lado: 0, alto: 0, luz: 1 },
    filtro: { de: v(1.6, 4.6, 13.6), para: v(-5.6, 2, 0), lado: 0.27, alto: 0, luz: 1 },
    avaliacao: { de: v(16, 10, 20), para: v(2, 0, -2), lado: 0, alto: 0, luz: 0.2 }
  };
  // Em tela estreita o assunto sobe e a câmera recua: o texto fica embaixo.
  const ESTREITA = {
    abertura: { de: v(35, 17, 15), para: v(1.6, 0.8, 0), lado: 0, alto: 0.31 },
    passo2: { de: v(-7.6, 4, 18.5), para: v(-9.2, 2, 0), lado: 0, alto: -0.2 },
    passo1: { de: v(9.5, 5.4, 12), para: v(0, 2.2, 0), lado: 0, alto: -0.2 },
    passo3: { de: v(17, 6.4, 13), para: v(9, 1.7, 0), lado: 0, alto: -0.2 },
    filtro: { de: v(3.5, 5.6, 15), para: v(-6, 2, 0), lado: 0, alto: 0.17 }
  };
  // No chat, a cena aparece em uma janela ao lado, e a câmera acompanha a pergunta de objeto em objeto.
  const janela = document.querySelector('[data-janela-3d]');
  const PARADAS = [v(-9.2, 2, 0), v(0, 2.2, 0), v(9, 1.7, 0), v(-9.2, 2, 0)];
  function tomadaDoChat() {
    const r = janela.getBoundingClientRect();
    const centro = PARADAS[etapa] || v(-2.6, 2, 0);
    const recuo = Math.max(11, (6.2 * innerWidth) / Math.max(r.width, 1) / camera.aspect / 0.69);
    return {
      de: centro.clone().add(v(recuo * 0.16, recuo * 0.17, recuo)), para: centro,
      lado: (r.left + r.width / 2) / innerWidth - 0.5, alto: (r.top + r.height / 2) / innerHeight - 0.5, luz: 1
    };
  }
  const tomada = (nome) => (nome === 'demonstracao'
    ? tomadaDoChat()
    : Object.assign({}, TOMADAS[nome], estreita() ? ESTREITA[nome] : null));

  let marcos = [];
  function medir() {
    marcos = [...document.querySelectorAll('[data-tomada]')].map((el) => {
      const r = el.getBoundingClientRect();
      return { nome: el.dataset.tomada, topo: r.top + scrollY, base: r.bottom + scrollY };
    });
  }

  // Cada seção segura a sua tomada; a viagem acontece quando a divisa entre duas cruza o meio da tela.
  const alvo = { de: v(0, 0, 0), para: v(0, 0, 0), lado: 0, alto: 0, luz: 1 };
  function calcularAlvo() {
    if (!marcos.length) return;
    const meio = scrollY + innerHeight * 0.55;
    let i = marcos.findIndex((m) => meio < m.base);
    if (i < 0) i = marcos.length - 1;
    const faixa = innerHeight * 0.32;
    let a = i;
    let b = i;
    let t = 0;
    if (i + 1 < marcos.length && marcos[i].base - meio < faixa) { b = i + 1; t = 0.5 - (marcos[i].base - meio) / (2 * faixa); }
    else if (i > 0 && meio - marcos[i].topo < faixa) { a = i - 1; t = 0.5 + (meio - marcos[i].topo) / (2 * faixa); }
    const A = tomada(marcos[a].nome);
    const B = tomada(marcos[b].nome);
    const s = suave(limitar(t));
    alvo.de.lerpVectors(A.de, B.de, s);
    alvo.para.lerpVectors(A.para, B.para, s);
    ['lado', 'alto', 'luz'].forEach((k) => { alvo[k] = mistura(A[k], B[k], s); });
  }

  const atual = { de: v(0, 0, 0), para: v(0, 0, 0), lado: 0, alto: 0, luz: 1 };
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  function moverCamera(peso) {
    atual.de.lerp(alvo.de, peso);
    atual.para.lerp(alvo.para, peso);
    ['lado', 'alto', 'luz'].forEach((k) => { atual[k] = mistura(atual[k], alvo[k], peso); });
    mouse.sx = mistura(mouse.sx, mouse.x, 0.05);
    mouse.sy = mistura(mouse.sy, mouse.y, 0.05);
    camera.position.set(atual.de.x + mouse.sx * 0.9, atual.de.y - mouse.sy * 0.5, atual.de.z);
    camera.lookAt(atual.para);
    camera.updateMatrixWorld();
    camera.setViewOffset(innerWidth, innerHeight, -atual.lado * innerWidth, -atual.alto * innerHeight, innerWidth, innerHeight);
    tela.style.opacity = atual.luz.toFixed(3);
  }

  /* ---------- Rótulos ---------- */

  const rotulos = [...document.querySelectorAll('[data-rotulo]')].map((el) => ({
    el, ponto: { pagina: v(-9.6, 4.35, 0), carteira: v(0, 4.75, 0), conta: v(9, 4.2, 0) }[el.dataset.rotulo]
  }));
  const projetado = v(0, 0, 0);
  function moverRotulos() {
    const mostrar = !estreita() && scrollY < innerHeight * 0.45;
    for (const { el, ponto } of rotulos) {
      projetado.copy(ponto).project(camera);
      el.style.opacity = mostrar ? 1 : 0;
      el.style.transform = `translate(${((projetado.x + 1) / 2) * innerWidth}px, ${((1 - projetado.y) / 2) * innerHeight}px) translate(-50%, -100%)`;
    }
  }

  /* ---------- Tamanho, pós-processamento e quadro ---------- */

  let compositor = null;
  function redimensionar() {
    const densidade = Math.min(devicePixelRatio || 1, estreita() ? 1.5 : 1.75);
    motor.setPixelRatio(densidade);
    motor.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    if (!compositor) {
      compositor = new T.EffectComposer(motor, new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, samples: 4 }));
      compositor.addPass(new T.RenderPass(cena, camera));
      compositor.addPass(new T.UnrealBloomPass(new T.Vector2(256, 256), 0.55, 0.65, 0.72));
      compositor.addPass(new T.OutputPass());
    }
    compositor.setPixelRatio(densidade);
    compositor.setSize(innerWidth, innerHeight);
    medir();
  }

  let relogio = 0;
  let pausada = false;
  let comBrilho = true;

  // Onde o pulso para em cada etapa do chat: página, carteira, conta (ida) e página (volta).
  function moverPulso(dt) {
    desdeEtapa += dt;
    const passo = limitar(desdeEtapa / 0.45);
    const idaEm = [mistura(0, 0.06, passo), mistura(0.06, 0.48, suave(passo)), mistura(0.48, 0.97, suave(passo))][etapa];
    ida.forEach((m) => { m.uniforms.pulso.value = idaEm === undefined ? -1 : idaEm; });
    volta.forEach((m) => { m.uniforms.pulso.value = etapa === 3 ? (desdeEtapa % 1.6) / 1.4 : -1; });
    fecho.scale.setScalar(etapa === 1 ? 1.7 : 1);
    nucleo.material.emissiveIntensity = mistura(nucleo.material.emissiveIntensity, etapa === 2 ? 2.4 : 0.8, 0.12);
  }

  function animar(dt) {
    relogio += dt;
    ida.concat(volta).forEach((m) => { m.uniforms.tempo.value = relogio; });
    matFiltro.uniforms.tempo.value = relogio;
    matFiltro.uniforms.choque.value *= Math.exp(-dt * 5);
    moverPulso(dt);
    moverAtaques();
    pagina.position.y = 2.2 + Math.sin(relogio * 0.9) * 0.07;
    carteira.position.y = 2 + Math.sin(relogio * 0.8 + 1) * 0.08;
    cartoes.forEach((c, i) => { c.position.y = 0.72 + i * 0.2 + Math.sin(relogio * 1.1 + i) * 0.05; });
    aneis.rotation.x = relogio * 0.2;
    nucleo.rotation.y = relogio * 0.35;
    casca.rotation.set(relogio * 0.12, -relogio * 0.2, 0);
    orbita.rotation.set(1.2 + Math.sin(relogio * 0.4) * 0.25, relogio * 0.3, 0);
  }

  function desenhar() {
    if (comBrilho) compositor.render(); else motor.render(cena, camera);
  }

  // Aparelho lento perde primeiro o brilho, depois a resolução. A cena continua.
  let quadros = 0;
  let soma = 0;
  function vigiar(dt) {
    quadros += 1;
    soma += dt;
    if (quadros < 50) return;
    const media = soma / quadros;
    quadros = 0;
    soma = 0;
    if (media < 0.034) return;
    if (comBrilho) comBrilho = false;
    else if (motor.getPixelRatio() > 1) { motor.setPixelRatio(1); motor.setSize(innerWidth, innerHeight, false); }
  }

  let antes = 0;
  let pedido = 0;
  function quadroNovo(agora) {
    pedido = requestAnimationFrame(quadroNovo);
    const bruto = (agora - antes) / 1000;
    antes = agora;
    const dt = Math.min(bruto, 0.05);
    if (bruto < 0.5) vigiar(bruto);
    if (!pausada) animar(dt);
    calcularAlvo();
    moverCamera(1 - Math.exp(-dt * 5.5));
    moverRotulos();
    desenhar();
  }

  // Sem movimento: um quadro parado por seção, sem viagem de câmera.
  function quadroParado() {
    const meio = scrollY + innerHeight * 0.55;
    const m = marcos.find((x) => meio < x.base) || marcos[marcos.length - 1];
    if (!m) return;
    const t = tomada(m.nome);
    alvo.de.copy(t.de);
    alvo.para.copy(t.para);
    Object.assign(alvo, { lado: t.lado, alto: t.alto, luz: t.luz });
    moverCamera(1);
    moverRotulos();
    desenhar();
  }

  function ligar() {
    cancelAnimationFrame(pedido);
    pedido = 0;
    if (semMovimento.matches) return quadroParado();
    antes = performance.now();
    if (!document.hidden) pedido = requestAnimationFrame(quadroNovo);
  }

  raiz.classList.add('com-3d');
  redimensionar();
  calcularAlvo();
  // A abertura começa um pouco mais longe e assenta: é a única entrada animada da página.
  atual.de.copy(alvo.de).multiplyScalar(semMovimento.matches ? 1 : 1.35);
  atual.para.copy(alvo.para);
  Object.assign(atual, { lado: alvo.lado, alto: alvo.alto, luz: alvo.luz });
  animar(0);
  ligar();

  addEventListener('resize', () => { redimensionar(); if (semMovimento.matches) quadroParado(); });
  addEventListener('scroll', () => { if (semMovimento.matches) quadroParado(); }, { passive: true });
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || semMovimento.matches || pausada) return;
    mouse.x = (e.clientX / innerWidth) * 2 - 1;
    mouse.y = (e.clientY / innerHeight) * 2 - 1;
  }, { passive: true });
  document.addEventListener('visibilitychange', ligar);
  semMovimento.addEventListener('change', ligar);
  new ResizeObserver(medir).observe(document.body);
  tela.addEventListener('webglcontextlost', () => {
    cancelAnimationFrame(pedido);
    raiz.classList.remove('com-3d');
    window.Cena = null;
  });

  window.Cena = {
    etapa(i) { etapa = i; desdeEtapa = 0; },
    pergunta(texto) { desenharPagina(texto); if (semMovimento.matches) quadroParado(); },
    filtro(ligado) { matFiltro.uniforms.forca.value = ligado ? 1.25 : 0.12; if (semMovimento.matches) quadroParado(); },
    lancar,
    // Troca de idioma, textura que chegou ou saída da tela de entrada.
    redesenhar() { desenharPagina(); if (semMovimento.matches) quadroParado(); },
    entrar() { if (!semMovimento.matches) atual.de.copy(alvo.de).multiplyScalar(1.6); },
    podeAnimar: () => !semMovimento.matches && !pausada && !document.hidden,
    pausar(sim) { pausada = sim; mouse.x = 0; mouse.y = 0; }
  };
})();
