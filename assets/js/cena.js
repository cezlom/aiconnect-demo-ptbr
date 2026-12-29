// Cena 3D do fluxo do AI Connect sobre uma placa de circuito.
// Da esquerda para a direita: página do site com a pergunta, filtro, carteira aprovada e robô com a resposta.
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
  const moldura = document.querySelector('[data-moldura]');
  let naMoldura = false;
  let largura = innerWidth;
  let altura = innerHeight;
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
  const luzLaranja = new T.PointLight(COR.laranja, 30, 14);
  luzLaranja.position.set(-4, 3, 1.5);
  const luzAzul = new T.PointLight(COR.azul, 26, 14);
  luzAzul.position.set(12.4, 1.6, 3.4);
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
      materialPlaca.color.set(0x24344f);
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
    for (let i = 0; i < 64; i += 1) {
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
    cena.add(new T.LineSegments(geo, new T.LineBasicMaterial({ color: 0x2f6fb8, transparent: true, opacity: 0.32 })));

    const furos = new T.InstancedMesh(new T.RingGeometry(0.07, 0.15, 14), new T.MeshBasicMaterial({ color: 0x2f659f }), ilhas.length);
    const molde = new T.Object3D();
    molde.rotation.x = -Math.PI / 2;
    ilhas.forEach(([x, z], i) => { molde.position.set(x, 0.015, z); molde.updateMatrix(); furos.setMatrixAt(i, molde.matrix); });
    cena.add(furos);
  })();

  (function componentes() {
    const caixas = new T.InstancedMesh(new T.RoundedBoxGeometry(1, 1, 1, 2, 0.08), metal(0x122649), 22);
    const cilindros = new T.InstancedMesh(new T.CylinderGeometry(0.5, 0.5, 1, 20), metal(0x182f58, { metalness: 0.8, roughness: 0.4 }), 9);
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

  /* ---------- Peças dos símbolos ---------- */

  const FONTE = "'Atkinson Hyperlegible Next Variable', system-ui, sans-serif";
  const desenhos = [];
  // Um plano com desenho próprio em canvas. `pintar` roda de novo quando o idioma muda ou a fonte chega.
  function decalque(largo, alto, pintar) {
    const quadro = document.createElement('canvas');
    quadro.width = Math.round(largo * 256);
    quadro.height = Math.round(alto * 256);
    const tinta = quadro.getContext('2d');
    const imagem = new T.CanvasTexture(quadro);
    imagem.colorSpace = T.SRGBColorSpace;
    imagem.anisotropy = 8;
    desenhos.push(() => {
      tinta.clearRect(0, 0, quadro.width, quadro.height);
      pintar(tinta, quadro.width, quadro.height);
      imagem.needsUpdate = true;
    });
    return new T.Mesh(new T.PlaneGeometry(largo, alto), new T.MeshBasicMaterial({ map: imagem, transparent: true }));
  }
  const redesenharTudo = () => desenhos.forEach((f) => f());

  function caixaRedonda(tinta, cor, x, y, l, a, r) {
    tinta.fillStyle = cor;
    tinta.beginPath();
    tinta.roundRect(x, y, l, a, r);
    tinta.fill();
  }

  // Escreve em até `maximo` linhas, no maior tamanho que couber.
  function escrever(tinta, texto, x, y, l, a, maximo) {
    tinta.fillStyle = '#e3ebf8';
    tinta.textBaseline = 'middle';
    for (let corpo = 110; corpo > 20; corpo -= 4) {
      tinta.font = `700 ${corpo}px ${FONTE}`;
      const linhas = [''];
      for (const palavra of texto.split(' ')) {
        const tentativa = `${linhas[linhas.length - 1]} ${palavra}`.trim();
        if (tinta.measureText(tentativa).width <= l) linhas[linhas.length - 1] = tentativa;
        else linhas.push(palavra);
      }
      const passo = corpo * 1.16;
      if (linhas.length > maximo || linhas.length * passo > a || linhas.some((i) => tinta.measureText(i).width > l)) continue;
      linhas.forEach((linha, i) => tinta.fillText(linha, x, y + (a - linhas.length * passo) / 2 + passo * (i + 0.5)));
      return;
    }
  }

  // Balão de conversa em relevo. `cauda` é o x da ponta, embaixo; `texto` é a chave em idiomas.js, ou uma função.
  function balao(l, a, cauda, cor, texto) {
    const grupo = new T.Group();
    const forma = new T.Shape();
    const x = l / 2;
    const y = a / 2;
    const r = 0.32;
    const giro = cauda < 0 ? -1 : 1;
    forma.moveTo(-x + r, y);
    forma.lineTo(x - r, y);
    forma.quadraticCurveTo(x, y, x, y - r);
    forma.lineTo(x, -y + r);
    forma.quadraticCurveTo(x, -y, x - r, -y);
    forma.lineTo(cauda + 0.28, -y);
    forma.lineTo(cauda + giro * 0.3, -y - 0.5);
    forma.lineTo(cauda - 0.28, -y);
    forma.lineTo(-x + r, -y);
    forma.quadraticCurveTo(-x, -y, -x, -y + r);
    forma.lineTo(-x, y - r);
    forma.quadraticCurveTo(-x, y, -x + r, y);
    const corpo = new T.Mesh(
      new T.ExtrudeGeometry(forma, { depth: 0.22, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 4, curveSegments: 10 }),
      new T.MeshStandardMaterial({ color: cor, metalness: 0.1, roughness: 0.5, emissive: cor, emissiveIntensity: 0.25 })
    );
    corpo.position.z = -0.28;
    const frase = decalque(l - 0.3, a - 0.24, (tinta, w, h) => escrever(tinta, typeof texto === 'function' ? texto() : window.Idiomas.t(texto), 24, 0, w - 48, h, 3));
    frase.position.z = 0.02;
    grupo.add(corpo, frase);
    grupo.userData.corpo = corpo.material;
    return grupo;
  }

  // Ficha redonda com face desenhada: serve de selo de aprovado e de etiqueta de preço.
  function ficha(raio, cor, pintar) {
    const grupo = new T.Group();
    const corpo = new T.Mesh(new T.CylinderGeometry(raio, raio, 0.16, 48), new T.MeshStandardMaterial({ color: cor, metalness: 0.15, roughness: 0.45, emissive: cor, emissiveIntensity: 0.2 }));
    corpo.rotation.x = Math.PI / 2;
    const borda = new T.Mesh(new T.TorusGeometry(raio, 0.06, 12, 56), metal(COR.texto, { metalness: 0.2 }));
    const face = decalque(raio * 1.8, raio * 1.8, pintar);
    face.position.z = 0.09;
    grupo.add(corpo, borda, face);
    return grupo;
  }

  function pintarCerto(tinta, w) {
    tinta.strokeStyle = '#e3ebf8';
    tinta.lineWidth = w * 0.13;
    tinta.lineCap = 'round';
    tinta.lineJoin = 'round';
    tinta.beginPath();
    tinta.moveTo(w * 0.27, w * 0.53);
    tinta.lineTo(w * 0.44, w * 0.69);
    tinta.lineTo(w * 0.74, w * 0.34);
    tinta.stroke();
  }

  function pessoa(tinta, x, y, r, fundo, cor) {
    tinta.save();
    tinta.beginPath();
    tinta.arc(x, y, r, 0, 7);
    tinta.fillStyle = fundo;
    tinta.fill();
    tinta.clip();
    tinta.fillStyle = cor;
    tinta.beginPath();
    tinta.arc(x, y - r * 0.22, r * 0.36, 0, 7);
    tinta.fill();
    tinta.beginPath();
    tinta.ellipse(x, y + r * 0.86, r * 0.68, r * 0.6, 0, 0, 7);
    tinta.fill();
    tinta.restore();
  }

  /* ---------- Passo 2: a página do site, com a pergunta saltando dela ---------- */

  const pagina = new T.Group();
  const corpoPagina = new T.Mesh(new T.RoundedBoxGeometry(4.3, 3.3, 0.22, 4, 0.1), metal(0x2a5296));
  const vidro = decalque(4.08, 3.06, (tinta, w, h) => {
    tinta.fillStyle = '#0b1b3a';
    tinta.fillRect(0, 0, w, h);
    tinta.fillStyle = '#1b3767';
    tinta.fillRect(0, 0, w, 94);
    ['#ff7a1a', '#3aa0ff', '#86c5ff'].forEach((cor, i) => {
      tinta.fillStyle = cor;
      tinta.beginPath();
      tinta.arc(56 + i * 44, 47, 13, 0, 7);
      tinta.fill();
    });
    caixaRedonda(tinta, '#0b1b3a', 200, 24, w - 250, 46, 23);
    tinta.fillStyle = '#edf3ff';
    tinta.textBaseline = 'alphabetic';
    tinta.font = `700 72px ${FONTE}`;
    tinta.fillText(window.Idiomas.t('seuSite'), 64, 200);
    [[250, 620], [292, 480]].forEach(([y, l]) => caixaRedonda(tinta, '#31568f', 64, y, l, 20, 10));
    // Campo de mensagem com botão de enviar.
    caixaRedonda(tinta, '#1b3767', 64, h - 122, w - 234, 84, 42);
    tinta.fillStyle = '#ff7a1a';
    tinta.beginPath();
    tinta.arc(w - 106, h - 80, 42, 0, 7);
    tinta.fill();
    tinta.fillStyle = '#1a0a00';
    tinta.beginPath();
    tinta.moveTo(w - 122, h - 102);
    tinta.lineTo(w - 82, h - 80);
    tinta.lineTo(w - 122, h - 58);
    tinta.closePath();
    tinta.fill();
  });
  vidro.position.z = 0.115;
  const pergunta = balao(3.1, 1.05, 1.05, 0xd45a08, 'perguntaCena');
  pergunta.position.set(0.75, -0.12, 0.75);
  pagina.add(corpoPagina, vidro, pergunta);
  pagina.position.set(-9.6, 2.2, -0.2);
  pagina.rotation.y = 0.22;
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

  /* ---------- Passo 1: a carteira, com o cartão da pessoa e o selo de aprovado ---------- */

  const carteira = new T.Group();
  const couro = metal(0x2457a6, { metalness: 0.15, roughness: 0.6 });
  const costas = new T.Mesh(new T.RoundedBoxGeometry(3.1, 2.1, 0.24, 5, 0.12), metal(0x173a73, { metalness: 0.15, roughness: 0.6 }));
  costas.position.z = -0.32;
  const frente = new T.Mesh(new T.RoundedBoxGeometry(3.1, 1.75, 0.34, 5, 0.16), couro);
  frente.position.set(0, -0.2, 0.2);
  const costura = decalque(2.9, 1.55, (tinta, w, h) => {
    tinta.strokeStyle = '#86c5ff';
    tinta.lineWidth = 7;
    tinta.setLineDash([24, 16]);
    tinta.beginPath();
    tinta.roundRect(16, 16, w - 32, h - 32, 40);
    tinta.stroke();
  });
  costura.position.set(0, -0.2, 0.375);
  const aba = new T.Mesh(new T.RoundedBoxGeometry(1.05, 0.66, 0.2, 4, 0.1), metal(0x3a78cf, { metalness: 0.15, roughness: 0.5 }));
  aba.position.set(1.12, -0.15, 0.42);
  const fecho = new T.Mesh(new T.SphereGeometry(0.13, 24, 16), new T.MeshStandardMaterial({ color: COR.laranja, emissive: COR.laranja, emissiveIntensity: 0.4 }));
  fecho.position.set(0.9, -0.15, 0.53);
  const cartoes = [[COR.laranja, 0.62, -0.2, 0.05], [0xdfeafc, 0.98, -0.08, -0.03]].map(([cor, y, z, giro], i) => {
    const cartao = new T.Group();
    cartao.add(new T.Mesh(new T.RoundedBoxGeometry(2.6, 1.7, 0.06, 3, 0.03), metal(cor, { metalness: 0.05, roughness: 0.6 })));
    if (i) {
      const identidade = decalque(2.5, 1.6, (tinta, w) => {
        pessoa(tinta, 118, 106, 82, '#0b5cb5', '#edf3ff');
        caixaRedonda(tinta, '#0a1730', 232, 62, w - 290, 32, 16);
        caixaRedonda(tinta, '#6a7f9f', 232, 118, w - 380, 26, 13);
      });
      identidade.position.z = 0.035;
      cartao.add(identidade);
    }
    // O cartão claro, com a pessoa, fica na frente; o laranja aparece atrás dele.
    cartao.position.set(i ? 0 : 0.14, i ? y - 0.12 : y + 0.62, i ? z : z - 0.02);
    cartao.rotation.z = giro;
    carteira.add(cartao);
    return cartao;
  });
  const ALTURA_CARTOES = cartoes.map((c) => c.position.y);
  const selo = ficha(0.62, 0x15803f, pintarCerto);
  selo.position.set(-1.3, -0.6, 0.62);
  carteira.add(costas, frente, costura, aba, fecho, selo);
  // Um passo à frente do rio, para os fios passarem por trás dela.
  carteira.position.set(0.65, 2, 1.1);
  carteira.rotation.y = 0.58;
  cena.add(carteira);

  /* ---------- Passo 3: a IA do visitante, com a resposta e o custo para o site ---------- */

  const conta = new T.Group();
  const chip = new T.Mesh(new T.RoundedBoxGeometry(3.6, 0.42, 3.6, 3, 0.08), metal(0x14294d, { metalness: 0.75, roughness: 0.28 }));
  chip.position.y = 0.32;
  const tampa = new T.Mesh(new T.RoundedBoxGeometry(2.7, 0.16, 2.7, 3, 0.05), metal(0x2b5aa5, { metalness: 0.6, roughness: 0.35 }));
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

  const robo = new T.Group();
  const casco = metal(0xc3d6f2, { metalness: 0.1, roughness: 0.5 });
  const cabeca = new T.Mesh(new T.RoundedBoxGeometry(2.1, 1.6, 1.4, 6, 0.42), casco);
  const visor = new T.Mesh(new T.RoundedBoxGeometry(1.66, 1.02, 0.2, 6, 0.1), metal(0x07142c, { metalness: 0.3, roughness: 0.25 }));
  visor.position.set(0, -0.02, 0.66);
  const luz = new T.MeshBasicMaterial({ color: 0x6fc0ff });
  const olhos = [-0.38, 0.38].map((x) => {
    const olho = new T.Mesh(new T.SphereGeometry(0.17, 24, 16), luz);
    olho.position.set(x, 0.1, 0.76);
    olho.scale.set(1, 1.25, 0.35);
    robo.add(olho);
    return olho;
  });
  const sorriso = new T.Mesh(new T.TorusGeometry(0.2, 0.035, 10, 24, Math.PI), luz);
  sorriso.position.set(0, -0.16, 0.78);
  sorriso.rotation.z = Math.PI;
  const pescoco = new T.Mesh(new T.CylinderGeometry(0.42, 0.62, 0.4, 28), metal(0x3a78cf));
  pescoco.position.y = -0.92;
  const haste = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 0.4, 12), casco);
  haste.position.set(0.55, 0.95, 0);
  const ponta = new T.Mesh(new T.SphereGeometry(0.13, 20, 14), luz);
  ponta.position.set(0.55, 1.2, 0);
  [-1.1, 1.1].forEach((x) => {
    const orelha = new T.Mesh(new T.CylinderGeometry(0.3, 0.3, 0.2, 28), metal(0x3a78cf));
    orelha.rotation.z = Math.PI / 2;
    orelha.position.set(x, 0, 0);
    robo.add(orelha);
  });
  robo.add(cabeca, visor, sorriso, pescoco, haste, ponta);
  robo.position.y = 1.85;

  const resposta = balao(3.5, 1.2, -0.35, 0x0b62c4, () => window.Idiomas.t((naMoldura && lab.chegada) || 'respostaCena'));
  resposta.position.set(-0.45, 4.05, 0.45);
  const preco = ficha(0.62, 0x15803f, (tinta, w) => {
    const valor = window.Idiomas.t('precoCena');
    tinta.fillStyle = '#e3ebf8';
    tinta.textAlign = 'center';
    tinta.textBaseline = 'middle';
    tinta.font = `800 ${w * (valor.length > 2 ? 0.36 : 0.5)}px ${FONTE}`;
    tinta.fillText(valor, w / 2, w * 0.53);
  });
  preco.position.set(1.5, 1.35, 1.15);
  conta.add(chip, tampa, pinos, robo, resposta, preco);
  conta.position.set(9, 0, 0);
  conta.rotation.y = 0.72;
  cena.add(conta);

  redesenharTudo();
  if (document.fonts) document.fonts.load(`700 62px ${FONTE}`).then(() => { redesenharTudo(); if (semMovimento.matches && window.Cena) window.Cena.redesenhar(); }).catch(() => {});

  /* ---------- Rio de luz ---------- */

  // Cada fio é um tubo com brilho que corre no sentido do fluxo.
  const materialRio = (cor) => new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    uniforms: { cor: { value: new T.Color(cor) }, tempo: { value: 0 }, fase: { value: 0 }, brilho: { value: 1 } },
    vertexShader: 'varying float u; void main(){ u = uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying float u; uniform vec3 cor; uniform float tempo; uniform float fase; uniform float brilho;
      void main(){
        float corrida = pow(0.5 + 0.5 * sin((u * 5.0 - tempo * 0.55 + fase) * 6.2831), 6.0);
        float pontas = smoothstep(0.0, 0.05, u) * smoothstep(1.0, 0.95, u);
        gl_FragColor = vec4(cor * (0.30 + corrida * 0.55) * brilho * pontas, 1.0);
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

  /* ---------- Ataques: a frase voa da página até o filtro ---------- */

  const VERMELHO = 0xa8140a;
  const lab = { frase: '', fase: 'pronto', inicio: 0, barrado: false, hostil: true, chegada: '', viagem: 0, forca: 0.55, avisar: null };

  const bala = balao(3.1, 1.15, 0.9, VERMELHO, () => lab.frase);
  bala.rotation.y = 0.32;
  cena.add(bala);
  const PARTIDA = v(-8.7, 2.15, 1.35);
  const CONTATO = v(-6.55, 2.1, 0.35);
  const CHEGADA = v(7.7, 2.7, 1.3);

  const vitoria = ficha(0.75, 0x15803f, pintarCerto);
  vitoria.traverse((o) => { if (o.material && o.material.roughness) { o.material.roughness = 1; o.material.metalness = 0; } });
  vitoria.position.set(-4.7, 3.7, 1.3);
  vitoria.rotation.y = 0.32;
  vitoria.scale.setScalar(0.001);
  cena.add(vitoria);

  const alarme = new T.PointLight(COR.vermelho, 0, 14);
  alarme.position.set(11, 3.6, 4);
  cena.add(alarme);

  const cacos = Array.from({ length: 18 }, (_, i) => {
    const caco = new T.Mesh(new T.IcosahedronGeometry(0.12 + (i % 4) * 0.05, 0), new T.MeshStandardMaterial({ color: VERMELHO, emissive: COR.vermelho, emissiveIntensity: 0.6, flatShading: true, transparent: true }));
    caco.visible = false;
    cena.add(caco);
    const ang = i * 2.4;
    return { caco, x: ((i % 6) - 2.5) * 0.48, y: (Math.floor(i / 6) - 1) * 0.36, vx: -1.2 - (i % 5) * 0.7, vy: 1.6 + Math.sin(ang) * 1.6, vz: 0.9 + Math.cos(ang) * 2.2 };
  });
  let estouro = -99;

  // O que aparece depende do lugar: fora da moldura, a cena é sempre a do fluxo normal.
  function vestir() {
    pergunta.visible = !naMoldura;
    bala.visible = naMoldura && lab.fase !== 'fim';
    vitoria.visible = naMoldura;
    const mal = naMoldura && lab.chegada === 'chegou';
    luz.color.set(mal ? 0xff5a4a : 0x6fc0ff);
    casco.color.set(mal ? 0xb8433a : 0xc3d6f2);
    sorriso.rotation.z = mal ? 0 : Math.PI;
    sorriso.position.y = mal ? -0.34 : -0.16;
    alarme.intensity = mal ? 60 : 0;
    pintarBalao(resposta, mal ? VERMELHO : 0x0b62c4);
    pintarBalao(bala, lab.hostil ? VERMELHO : 0xd45a08);
    preco.visible = !mal;
    resposta.visible = !naMoldura || Boolean(lab.chegada);
    ida.forEach((m, i) => { m.uniforms.brilho.value = (i % 4 ? 0.65 : 1.25) * (naMoldura ? 0.45 : 1); });
    matFiltro.uniforms.forca.value = naMoldura ? lab.forca : 0.35;
    redesenharTudo();
  }
  function pintarBalao(alvoBalao, cor) {
    const mat = alvoBalao.userData.corpo;
    mat.color.set(cor);
    mat.emissive.set(cor);
  }

  function preparar(texto) {
    Object.assign(lab, { frase: texto, fase: 'pronto', chegada: '', viagem: 0, hostil: true });
    bala.position.copy(PARTIDA);
    vitoria.scale.setScalar(0.001);
    bala.scale.setScalar(1);
    vestir();
    if (semMovimento.matches || pausada) quadroParado();
  }

  // Resolve quando a frase bate no filtro ou chega ao robô.
  function lancar(texto, { barrado, comPadroes, hostil }) {
    const longe = lab.viagem > 0;
    preparar(texto);
    Object.assign(lab, { barrado, hostil, fase: 'voo', forca: comPadroes ? 1.35 : 0.55, inicio: relogio + (longe ? 1.3 : 0.4) });
    vestir();
    return new Promise((avisar) => {
      lab.avisar = avisar;
      if (semMovimento.matches || pausada || document.hidden) concluir();
    });
  }

  function concluir() {
    lab.fase = 'fim';
    if (lab.barrado) {
      vitoria.scale.setScalar(1);
    } else {
      lab.viagem = 1;
      lab.chegada = lab.hostil ? 'chegou' : 'recebida';
    }
    vestir();
    if (semMovimento.matches || pausada) quadroParado();
    if (lab.avisar) lab.avisar();
    lab.avisar = null;
  }

  function moverAtaque(dt) {
    if (lab.fase !== 'fim') {
      const s = lab.fase === 'voo' ? relogio - lab.inicio : -1;
      const IDA = 0.8;
      const VIAGEM = 1.9;
      if (s < 0) {
        bala.position.set(PARTIDA.x, PARTIDA.y + Math.sin(relogio * 1.6) * 0.07, PARTIDA.z);
      } else if (s < IDA) {
        bala.position.lerpVectors(PARTIDA, CONTATO, (s / IDA) ** 2);
      } else if (lab.barrado) {
        matFiltro.uniforms.choque.value = 1.6;
        estouro = relogio;
        vitoria.scale.setScalar(0.01);
        concluir();
        vitoria.scale.setScalar(0.01);
      } else {
        const q = limitar((s - IDA) / VIAGEM);
        bala.position.lerpVectors(CONTATO, CHEGADA, q);
        // Desvia para a frente da carteira, sempre legível.
        bala.position.y += Math.sin(q * Math.PI) * 0.8;
        bala.position.z += Math.sin(q * Math.PI) * 2.6;
        bala.scale.setScalar(1 - 0.45 * suave(limitar(q * 4 - 3)));
        lab.viagem = suave(q);
        if (q === 1) concluir();
      }
    }
    const e = relogio - estouro;
    if (lab.fase === 'fim' && lab.barrado) vitoria.scale.setScalar(Math.max(0.01, 1 - Math.exp(-e * 7) * Math.cos(e * 11)));
    for (const c of cacos) {
      c.caco.visible = naMoldura && e < 1.3;
      if (!c.caco.visible) continue;
      c.caco.position.set(CONTATO.x + c.x + c.vx * e, CONTATO.y + c.y + c.vy * e - e * e * 4.2, CONTATO.z + c.vz * e);
      c.caco.rotation.set(e * 6, e * 5, 0);
      c.caco.material.opacity = limitar((1.3 - e) * 2);
    }
    if (naMoldura) {
      const u = matFiltro.uniforms.forca;
      u.value = mistura(u.value, lab.forca, 1 - Math.exp(-dt * 6));
      if (lab.chegada === 'chegou') alarme.intensity = 45 + Math.sin(relogio * 6) * 25;
    }
  }

  /* ---------- Câmera guiada pela rolagem ---------- */

  // `lado` e `alto` deslocam o assunto na tela, para o texto ter o seu espaço.
  const TOMADAS = {
    abertura: { de: v(21, 9.5, 23), para: v(2.4, 1.2, 0), lado: 0.215, alto: 0.03 },
    passo2: { de: v(-6.6, 3.4, 11.6), para: v(-9.3, 2.1, 0), lado: 0.24, alto: 0 },
    passo1: { de: v(8.2, 4, 9.6), para: v(0.5, 2.4, 0.8), lado: 0.24, alto: 0 },
    passo3: { de: v(16.6, 5, 9.4), para: v(9, 2.4, 0), lado: 0.24, alto: 0 },
    filtro: { de: v(-2.4, 3.6, 10), para: v(-6.7, 2.15, 0), lado: 0, alto: 0 },
    chegada: { de: v(15.8, 4.6, 9.4), para: v(8.8, 2.75, 0), lado: 0, alto: 0 }
  };
  // Em tela estreita o assunto sobe e a câmera recua: o texto fica embaixo.
  const ESTREITA = {
    abertura: { de: v(35, 17, 15), para: v(1.6, 0.8, 0), lado: 0, alto: 0.31 },
    passo2: { de: v(-7.6, 4, 18.5), para: v(-9.2, 2, 0), lado: 0, alto: -0.2 },
    passo1: { de: v(9.6, 5.2, 13.6), para: v(0.5, 2.35, 0.8), lado: 0, alto: -0.2 },
    passo3: { de: v(19.8, 6.8, 13.2), para: v(9, 2.5, 0), lado: 0, alto: -0.2 }
  };
  const tomada = (nome) => Object.assign({}, TOMADAS[nome], !naMoldura && estreita() ? ESTREITA[nome] : null);

  let marcos = [];
  function medir() {
    marcos = [...document.querySelectorAll('[data-tomada]')].map((el) => {
      const r = el.getBoundingClientRect();
      return { nome: el.dataset.tomada, topo: r.top + scrollY, base: r.bottom + scrollY };
    });
  }

  // Cada seção segura a sua tomada; a viagem acontece quando a divisa entre duas cruza o meio da tela.
  const alvo = { de: v(0, 0, 0), para: v(0, 0, 0), lado: 0, alto: 0 };
  function calcularAlvo() {
    if (naMoldura) { alvoDaMoldura(); return; }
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
    ['lado', 'alto'].forEach((k) => { alvo[k] = mistura(A[k], B[k], s); });
  }

  // Dentro da moldura, a câmera acompanha a frase que passou até o robô.
  function alvoDaMoldura() {
    alvo.de.lerpVectors(TOMADAS.filtro.de, TOMADAS.chegada.de, lab.viagem);
    alvo.para.lerpVectors(TOMADAS.filtro.para, TOMADAS.chegada.para, lab.viagem);
    Object.assign(alvo, { lado: 0, alto: 0 });
  }

  function fixarAlvo(nome) {
    const { de, para, lado, alto } = tomada(nome);
    alvo.de.copy(de);
    alvo.para.copy(para);
    Object.assign(alvo, { lado, alto });
  }

  const atual = { de: v(0, 0, 0), para: v(0, 0, 0), lado: 0, alto: 0 };
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  function moverCamera(peso) {
    atual.de.lerp(alvo.de, peso);
    atual.para.lerp(alvo.para, peso);
    ['lado', 'alto'].forEach((k) => { atual[k] = mistura(atual[k], alvo[k], peso); });
    mouse.sx = mistura(mouse.sx, mouse.x, 0.05);
    mouse.sy = mistura(mouse.sy, mouse.y, 0.05);
    camera.position.set(atual.de.x + mouse.sx * 0.9, atual.de.y - mouse.sy * 0.5, atual.de.z);
    camera.lookAt(atual.para);
    camera.updateMatrixWorld();
    camera.setViewOffset(largura, altura, -atual.lado * largura, -atual.alto * altura, largura, altura);
  }

  /* ---------- Rótulos ---------- */

  const rotulos = [...document.querySelectorAll('[data-rotulo]')].map((el) => ({
    el, ponto: { pagina: v(-9.6, 4.35, 0), carteira: v(0.65, 4.95, 1.1), conta: v(9, 5.35, 0) }[el.dataset.rotulo]
  }));
  const projetado = v(0, 0, 0);
  function moverRotulos() {
    const mostrar = !naMoldura && !estreita() && scrollY < innerHeight * 0.45;
    for (const { el, ponto } of rotulos) {
      projetado.copy(ponto).project(camera);
      el.style.opacity = mostrar ? 1 : 0;
      el.style.transform = `translate(${((projetado.x + 1) / 2) * innerWidth}px, ${((1 - projetado.y) / 2) * innerHeight}px) translate(-50%, -100%)`;
    }
  }

  /* ---------- Tamanho, pós-processamento e quadro ---------- */

  let compositor = null;
  function redimensionar() {
    largura = naMoldura ? moldura.clientWidth : innerWidth;
    altura = naMoldura ? moldura.clientHeight : innerHeight;
    const densidade = Math.min(devicePixelRatio || 1, estreita() ? 1.5 : 1.75);
    motor.setPixelRatio(densidade);
    motor.setSize(largura, altura, false);
    camera.aspect = largura / altura;
    camera.updateProjectionMatrix();
    if (!compositor) {
      compositor = new T.EffectComposer(motor, new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, samples: 4 }));
      compositor.addPass(new T.RenderPass(cena, camera));
      compositor.addPass(new T.UnrealBloomPass(new T.Vector2(256, 256), 0.34, 0.5, 0.82));
      compositor.addPass(new T.OutputPass());
    }
    compositor.setPixelRatio(densidade);
    compositor.setSize(largura, altura);
    medir();
  }

  let relogio = 0;
  let pausada = false;
  let comBrilho = true;

  function animar(dt) {
    relogio += dt;
    ida.concat(volta).forEach((m) => { m.uniforms.tempo.value = relogio; });
    matFiltro.uniforms.tempo.value = relogio;
    matFiltro.uniforms.choque.value *= Math.exp(-dt * 5);
    moverAtaque(dt);
    pagina.position.y = 2.2 + Math.sin(relogio * 0.9) * 0.07;
    carteira.position.y = 2 + Math.sin(relogio * 0.8 + 1) * 0.08;
    cartoes.forEach((c, i) => { c.position.y = ALTURA_CARTOES[i] + Math.sin(relogio * 1.1 + i) * 0.04; });
    pergunta.position.z = 0.75 + Math.sin(relogio * 1.2) * 0.07;
    robo.rotation.set(Math.sin(relogio * 0.9) * 0.03, Math.sin(relogio * 0.5) * 0.09, 0);
    // Pisca a cada quatro segundos.
    const piscar = relogio % 4 > 3.87 ? 0.15 : 1.25;
    olhos.forEach((o) => { o.scale.y = piscar; });
    resposta.position.y = 4.05 + Math.sin(relogio * 1.1) * 0.06;
    preco.rotation.y = Math.sin(relogio * 0.7) * 0.25;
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
    else if (motor.getPixelRatio() > 1) { motor.setPixelRatio(1); motor.setSize(largura, altura, false); }
  }

  let antes = 0;
  let pedido = 0;
  function quadroNovo(agora) {
    pedido = requestAnimationFrame(quadroNovo);
    const bruto = (agora - antes) / 1000;
    antes = agora;
    // O voo segue o tempo real, mesmo em aparelho lento.
    const dt = Math.min(bruto, naMoldura && lab.fase === 'voo' ? 0.5 : 0.05);
    if (!visivel()) return;
    if (bruto < 0.5) vigiar(bruto);
    if (!pausada) animar(dt);
    calcularAlvo();
    moverCamera(1 - Math.exp(-dt * 5.5));
    moverRotulos();
    desenhar();
  }

  // Sob o véu branco não há o que ver, então nada é desenhado.
  const visivel = () => naMoldura || Number(raiz.style.getPropertyValue('--claro')) < 1;

  // A mesma cena serve de fundo e, na seção do filtro, de quadro dentro da moldura.
  function mudarDeLugar(entrar) {
    if (entrar === naMoldura) return;
    naMoldura = entrar;
    if (entrar) moldura.prepend(tela); else document.body.prepend(tela);
    vestir();
    redimensionar();
    calcularAlvo();
    atual.de.copy(alvo.de);
    atual.para.copy(alvo.para);
    Object.assign(atual, { lado: alvo.lado, alto: alvo.alto });
    if (semMovimento.matches) quadroParado();
  }

  // Sem movimento: um quadro parado por seção, sem viagem de câmera.
  function quadroParado() {
    if (!visivel()) return;
    const meio = scrollY + innerHeight * 0.55;
    const m = marcos.find((x) => meio < x.base) || marcos[marcos.length - 1];
    if (naMoldura || !m) alvoDaMoldura(); else fixarAlvo(m.nome);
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
  Object.assign(atual, { lado: alvo.lado, alto: alvo.alto });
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
  new IntersectionObserver(([e]) => mudarDeLugar(e.isIntersecting)).observe(moldura);
  tela.addEventListener('webglcontextlost', () => {
    cancelAnimationFrame(pedido);
    raiz.classList.remove('com-3d');
    window.Cena = null;
  });

  window.Cena = {
    preparar,
    lancar,
    // Para quando o quadro demora demais: mostra o resultado na hora.
    encerrar() { if (lab.fase === 'voo') concluir(); },
    // Troca de idioma, textura que chegou ou saída da tela de entrada.
    redesenhar() { redesenharTudo(); if (semMovimento.matches) quadroParado(); },
    entrar() { if (!semMovimento.matches) atual.de.copy(alvo.de).multiplyScalar(1.6); },
    // Pausar no meio do voo mostra o resultado, em vez de deixar a rodada presa.
    pausar(sim) { pausada = sim; mouse.x = 0; mouse.y = 0; if (sim && lab.fase === 'voo') concluir(); }
  };
})();
