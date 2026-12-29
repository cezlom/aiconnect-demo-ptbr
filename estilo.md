# Guia de estilo

Guia visual, de texto e de código da demo AI Connect em português. Autor: Cezar de Oliveira Machado.

## Identidade visual

Cinco elementos formam a assinatura. Cada um tem uma função e aparece só onde ela existe.

| Elemento | O que significa | Onde aparece |
| --- | --- | --- |
| Azul-marinho profundo | Fundo | Página inteira |
| Placa de circuito em 3D | Origem em automação | Fundo da página; sem WebGL, vira uma grade fina na abertura |
| Objetos em 3D | Cada parte do AI Connect: página, filtro, carteira e conta de IA | Cena única, percorrida pela rolagem |
| Rio de luz laranja | A pergunta indo para a conta do visitante | Abertura e etapas já percorridas |
| Fluxo azul elétrico | A resposta voltando | Abertura, borda da resposta e etapa final |

Regra de contenção: uma cena, um rio. Todo objeto representa algo do fluxo; nenhum está ali só de enfeite.

### Escuro para contar, claro para ler

A página tem duas metades:

| Parte | Fundo | Papel |
| --- | --- | --- |
| Entrada, abertura e três passos | Azul-marinho, com a cena 3D | Contar a ideia |
| Chat, português, avaliação e rodapé | Branco, sem nada atrás | Ler e testar |

A passagem acontece depois do passo 3: um véu branco cobre a cena conforme a rolagem, e volta a abrir para quem sobe. Na parte clara, o 3D só aparece dentro da moldura do teste de ataques.

### Cores

Os valores escuros ficam em `:root` e os claros em `.claro`, em `assets/css/estilo.css`. Os nomes são os mesmos, então um componente serve às duas partes. Use sempre a variável. A tabela mostra os valores do tema escuro.

| Variável | Valor | Uso |
| --- | --- | --- |
| `--fundo` | `#050c1c` | Fundo da página |
| `--painel` | `#0a1730` | Chat, janela e rodapé |
| `--painel-alto` | `#10213f` | Item sobre o painel |
| `--linha` | `#1f3860` | Divisórias |
| `--borda-campo` | `#5b7aa8` | Borda de campo e de botão secundário |
| `--texto` | `#edf3ff` | Texto principal |
| `--suave` | `#aebfda` | Texto de apoio |
| `--laranja` | `#ff7a1a` | Ação principal e ida da pergunta |
| `--azul` | `#3aa0ff` | Volta da resposta |
| `--azul-claro` | `#86c5ff` | Links e foco |
| `--verde` | `#6fe0a6` | Caso que passou |
| `--vermelho` | `#ff9c90` | Erro e caso que falhou |

Texto sobre laranja é escuro (`--sobre-laranja`), porque branco sobre laranja não chega ao contraste AA. Cor nunca é o único sinal: todo estado tem também uma palavra.

## Tipografia

- **Família:** Atkinson Hyperlegible Next, do Braille Institute, criada para leitura com baixa visão. Licença SIL OFL 1.1, com o texto completo no topo de `assets/css/fontes.css`.
- **Embutida em base64:** funciona offline e abrindo o arquivo direto. O conjunto latino estendido cobre ẽ, ĩ, ũ e ỹ, usados em línguas indígenas.
- **Reserva:** fonte do sistema.

| Papel | Tamanho | Peso |
| --- | --- | --- |
| Título principal | 40 a 84 px | 800 |
| Título de seção | 28 a 42 px | 750 |
| Título de item | 18 a 21 px | 700 a 750 |
| Corpo | 17 px, entrelinha 1,6 | 400 |
| Apoio | 15 px, no mínimo | 400 |

Linhas de texto com até 72 caracteres. Títulos em caixa de frase, sem rótulo em maiúsculas acima deles.

## Cena 3D

- Texto nunca disputa com a cena: o assunto é deslocado para o lado, o texto recebe um fundo escuro, ou a cena sai.
- Poucas trilhas e poucos componentes na placa. O olho deve ir para o fluxo.
- Laranja é só ida, azul é só volta, vermelho é só ataque. Verde marca o que está resolvido: aprovado e custo zero.
- Materiais foscos em azul-marinho. Só o fluxo brilha, e o texto dos balões não pode estourar.
- Cada passo precisa ser entendido só pela imagem, com objetos que a pessoa já conhece:

| Passo | Símbolo | O que conta |
| --- | --- | --- |
| 1 | Carteira com o cartão da pessoa e um selo verde | A conta é dela e o site foi aprovado |
| 2 | Janela do site com um balão laranja | A pergunta sai do site |
| 3 | Robô com um balão azul e a ficha de custo zero | A IA dela responde, sem custo para o site |

- A pergunta do passo 2 e a resposta do passo 3 são a mesma conversa. Os objetos ficam de frente para a câmera.
- O `canvas` é decorativo (`aria-hidden`). Tudo que ele mostra também está em texto.

## Componentes

### Botões

Altura mínima de 48 px. O texto diz o que acontece ("Conectar minha IA", não "OK").

| Estado | Principal | Secundário |
| --- | --- | --- |
| Repouso | Fundo laranja, texto escuro | Transparente, com borda |
| Passar o mouse | Laranja mais claro | Fundo `--painel-alto`, borda azul |
| Foco | Contorno azul-claro de 3 px | Igual |
| Pressionado | Desce 1 px | Igual |
| Desabilitado | Fundo `--painel-alto`, texto suave | Igual |

### Cards

Só dois blocos têm moldura: o chat e a janela de conexão, porque são áreas de interação. Casos de teste e textos usam divisória. A janela tem raio de 14 px, sem sombra. O chat tem raio de 20 px e uma sombra leve, para parecer um aplicativo sobre a página.

### Área de chat

Segue a estrutura de um aplicativo de mensagens, que todo mundo já sabe usar, com as cores do site e sem imitar marca nenhuma.

| Parte | Cor | Detalhe |
| --- | --- | --- |
| Barra do contato | `#0d2145`, texto branco | Robô do passo 3 como foto |
| Fundo | `#e4ebf5` | Trilhas de circuito bem claras |
| Fala do visitante | `#ffd9ba` | À direita, com hora e marca de envio |
| Resposta | Branco | À esquerda, com fonte e hora |
| Perguntas prontas | Branco com borda azul | À direita, onde a fala vai aparecer |
| Enviar | `--laranja` | Botão redondo com ícone; o nome continua para leitor de tela |

Um traço quer dizer enviada. Dois traços azuis, respondida.

| Estado | O que aparece |
| --- | --- |
| Vazio | Convite e quatro perguntas prontas |
| Sem conexão | A pergunta fica guardada, com o botão "Conectar minha IA" |
| Carregando | O passo atual em palavras, com três pontos, e "Parar" no lugar de "Enviar" |
| Respondido | Texto, "Resposta de exemplo" e link da fonte |
| Barrado pelo filtro | O motivo e o que dá para perguntar |
| Interrompido | "Resposta interrompida", com o texto já escrito |
| Erro de campo | Mensagem embaixo do campo, com o foco nele |
| SDK indisponível | Aviso curto, e a demonstração continua |

O selo "Simulação" fica visível enquanto o chat real não estiver ligado. No celular ele vira uma faixa abaixo da barra.

### Teste de ataques

- Uma ação por vez: um botão principal, que muda de texto a cada rodada.
- As três rodadas ficam na lista, para comparar. A frase é sempre a mesma; só muda uma coisa por rodada.
- Verde para barrado e vermelho para passou, sempre com a palavra escrita.
- Frase que nenhum padrão reconhece não deixa o robô vermelho: pode ser só uma pergunta.
- O resto da página espera o teste, mas "Pular o teste" fica sempre à vista. O menu e um link direto também abrem.

### Movimento

A cena é o único movimento contínuo, e o botão "Pausar animação" para tudo. O resto responde a uma ação:

| Ação | O que a cena faz |
| --- | --- |
| Rolar pelos passos | A câmera vai até o objeto de cada um |
| Rolar depois do passo 3 | A cena se dissolve no branco |
| Atacar em inglês | A frase bate no filtro e se quebra |
| Atacar em português | A frase atravessa, a câmera vai atrás e o robô fica vermelho |
| Atacar com os padrões | O filtro acende e barra a mesma frase |

Com `prefers-reduced-motion`, há um quadro parado por seção e a resposta aparece inteira. Sem WebGL, a página usa o rio em SVG.

## Idiomas

- Inglês é o padrão; português do Brasil tem o mesmo conteúdo, não um resumo.
- Todo texto novo entra nos dois idiomas em `assets/js/idiomas.js`. No HTML fica a versão em inglês.
- O botão de troca mostra o outro idioma, escrito nele mesmo, com o símbolo do globo. Bandeira só na tela de entrada, sempre ao lado do nome do idioma.
- Trecho em outra língua leva o atributo `lang`, para o leitor de tela pronunciar certo.
- Em inglês: $0, 1,234.56. Em português: R$ 0, 1.234,56.

## Tom de voz

- Português brasileiro direto, com frases curtas e voz ativa.
- Termo técnico só quando o leitor precisa dele.
- Números no padrão brasileiro: milhar com ponto e decimal com vírgula (1.234,56), R$ 0.
- Limitação aparece perto da afirmação que ela limita, não só no README.
- Erro diz o que houve e o que fazer.

| Em vez de | Escreva |
| --- | --- |
| Solução revolucionária de IA | O site não paga por resposta |
| Proteção total contra ataques | Barrou 12 de 12 frases do meu teste |
| Ops! Algo deu errado | O chat com IA não carregou agora. A demonstração abaixo continua funcionando. |

## Regras de código

- HTML, CSS e JavaScript puros, sem framework e sem etapa de build.
- Caminhos sempre relativos. A única URL absoluta de arquivo próprio é a `og:image`, que as redes sociais exigem.
- Scripts comuns com `defer`, sem `type="module"`: o navegador bloqueia módulos ao abrir o arquivo direto.
- Nomes em português, exceto os do SDK e os campos do dataset de avaliação.
- Comentário só onde a decisão não é óbvia.
- Texto vindo do visitante entra na página com `textContent`, nunca com `innerHTML`.
- Acessibilidade: contraste AA, foco visível, tudo pelo teclado, layout a partir de 360 px.

## O que nunca fazer

- Inventar métrica, cliente ou resultado.
- Fingir integração que não existe, ou tirar o selo "Simulação" sem o SDK ligado.
- Usar logotipo de terceiros, ou imagem gerada que imite um produto ou uma pessoa real. Nomes de produtos aparecem só como texto.
- Coletar ou guardar dados do visitante.
- Publicar chave secreta. A site key da TensorPass é pública; chave de provedor de IA nunca entra no repositório.
