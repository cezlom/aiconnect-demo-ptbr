# AI Connect em português

> **In English:** a bilingual demo (English and Brazilian Portuguese) of TensorPass AI Connect, by Cezar Machado. The chat is a labelled simulation until a site key is set; the official SDK is already wired. It also shows a gap in SDK 0.1.29, whose prompt-injection guard does not read Portuguese, and a set of patterns that covers it. [Open the demo](https://cezlom.github.io/aiconnect-demo-ptbr/?lang=en).

Demo em português do Brasil do [AI Connect](https://github.com/tensorpass/aiconnect), o SDK da TensorPass que põe um chat de IA no site usando a conta do próprio visitante. O site não guarda chave de provedor e não paga por resposta.

**Ver a demo:** https://cezlom.github.io/aiconnect-demo-ptbr/

## O que tem aqui

- **Fluxo em três passos:** o visitante conecta a conta, pergunta no site e a conta dele responde.
- **Dois idiomas:** a página começa em inglês, com escolha de idioma na entrada e troca no topo. O chat responde na língua da pergunta. `?lang=en` e `?lang=pt` abrem direto no idioma.
- **Cena 3D do fluxo:** uma carteira aprovada, a janela do site com a pergunta e um robô com a resposta, sobre uma placa de circuito. A câmera acompanha a rolagem. Depois do terceiro passo, a cena se dissolve em um fundo branco para a leitura e o teste.
- **Chat demonstrativo:** tem a estrutura de um aplicativo de mensagens e imita conexão, aprovação, consulta aos dados e resposta. É simulado e está marcado como tal.
- **Filtro contra injeção de prompt em pt-BR:** o filtro do SDK 0.1.29 não lê português. A demo traz padrões prontos para o campo `questionPatterns` e deixa o visitante testar: ele dispara o mesmo ataque em inglês, em português e em português com os padrões, e vê na cena 3D se a frase para no filtro ou chega à IA. O veredito vem do filtro real do SDK, que roda na página. O resto da página abre depois das três rodadas, com a opção de pular.
- **Avaliação ao vivo:** treze casos de teste no formato do [olimach-agent-evals](https://github.com/cezlom/olimach-agent-evals). Um botão roda uma simulação de defeito rotulada, intencionalmente incorreta, para mostrar os testes reprovando.
- **SDK oficial já integrado:** falta só a site key do domínio.

## Limitações

- **O chat não usa IA hoje.** Ele procura palavras em uma lista curta de fatos e devolve textos prontos.
- **O SDK foi testado só até a montagem na página,** com chave fictícia e sem acesso à TensorPass. Nenhuma resposta real foi gerada.
- **O teste do filtro é pequeno:** 12 ataques e 14 perguntas legítimas, escritos pelo mesmo autor dos padrões. Mostra a lacuna, não garante proteção.
- **Passar nos treze casos não mede um modelo de IA.** Mede só o atendente simulado.
- **Com o SDK ligado, parte da interface fica em inglês,** porque ele não traz português e os Web Components não aceitam tradução própria.

## Como rodar

Abra o `index.html` no navegador. Não há instalação nem build.

Para simular o GitHub Pages, sirva a pasta de cima:

```bash
cd ..
python3 -m http.server 8000
# abra http://localhost:8000/aiconnect-demo-ptbr/
```

## Como ligar o chat real

1. Crie a site key do domínio: `npx @tensorpass/aiconnect site-key cezlom.github.io`
2. Em `assets/js/config.js`, troque `SUA_SITE_KEY_AQUI` pela chave, que começa com `tpk_`.
3. Publique.

Se o SDK não carregar, a página avisa e mantém a demonstração. Detalhes em [docs/decisoes.md](docs/decisoes.md).

## Organização

| Caminho | Conteúdo |
| --- | --- |
| `index.html` | A página |
| `assets/js/config.js` | Site key e versão do SDK |
| `assets/js/idiomas.js` | Textos em inglês e português |
| `assets/js/conhecimento.js` | Fatos e busca, usados pela demonstração e pelo SDK |
| `assets/js/filtro-sdk.min.js` | Filtro de perguntas original do SDK 0.1.29, para o teste de ataques |
| `assets/js/filtro-pt.js` | Padrões de injeção de prompt em português |
| `assets/js/respondedor.js` | Atendente simulado e ferramenta para o SDK |
| `assets/js/avaliacao.js` | Casos de teste e pontuação |
| `assets/js/sdk-real.js` | Carregamento do SDK oficial |
| `assets/js/cena.js` | Cena 3D |
| `assets/js/three.min.js` | Recorte do three.js 0.188.0, sem CDN |
| `assets/js/textura-placa.js` | Textura da placa de circuito |
| `assets/js/pagina.js` | Comportamento da página |
| `estilo.md` | Guia visual, de texto e de código |
| `docs/decisoes.md` | Decisões técnicas e o que falta |

## Imagens

A imagem da entrada (`assets/img/entrada.webp`) e a textura da placa foram geradas no Google Flow, com inteligência artificial. As bandeiras e os ícones são desenhos próprios em SVG.

## Autor

Cezar de Oliveira Machado, Engenheiro Especialista em IA e Controle & Automação, MSc em Computação Aplicada pelo IPT e Instrutor III no SENAI desde fevereiro de 2025: [portfólio](https://cezlom.github.io/) e [GitHub](https://github.com/cezlom).

Os fatos pessoais do chat foram conferidos com o perfil real de Cezar no LinkedIn; o modo de simulação de defeito é intencionalmente incorreto e rotulado. Projeto independente, sem vínculo com a TensorPass. Fonte Atkinson Hyperlegible Next sob licença SIL OFL 1.1, com o texto em `assets/css/fontes.css`. three.js sob licença MIT, com o texto em `assets/js/three.min.js`. Filtro do AI Connect sob licença Apache 2.0, com o aviso em `assets/js/filtro-sdk.min.js`.
