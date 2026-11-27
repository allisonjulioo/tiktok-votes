# Urna

Votação ao vivo para lives do TikTok. A tela (1080 × 1920) mostra dois personagens 3D, cada um com um número e um presente do TikTok. Cada unidade do presente enviada vale 1 voto para o número dele: por padrão, rosa vermelha para o 13 e rosa branca para o 22. A cada voto recebido o personagem comemora e o painel dele recebe confetes.



https://github.com/user-attachments/assets/5cfadf37-54a1-4b40-adb2-5807b5a9a152



## Requisitos

Node.js 20 ou mais novo.

## Instalação

```
npm install
```

## Uso

```
npm start -- usuario_da_live
```

Abra `http://localhost:8000` no navegador ou numa fonte de navegador do OBS. No celular, use o IP do computador na rede local, por exemplo `http://192.168.0.10:8000`.

| Opção | Padrão | Função |
|---|---|---|
| `--porta` | `8000` | porta da página e dos eventos |
| `--pasta` | `conteudo/` | pasta com `urna.json` e os personagens |

| Endereço | Função |
|---|---|
| `?teste` | simula espectadores sem gravar a contagem |
| `?zerar` | começa a contagem do zero |

A contagem fica gravada no navegador que exibe a página. Dois toques no número de baixo alternam a tela cheia. No iPhone, adicione a página à tela de início para abrir sem as barras do navegador.

## Configuração: `conteudo/urna.json`

`candidates`: exatamente dois; o primeiro fica em cima. Campos:

- `number`: número do candidato.
- `color`: fundo do painel e cor do número.
- `gift`: nome do presente no TikTok, em inglês, como aparece no log do servidor (`Presente: fulano enviou 1x Rose`).
- `giftLabel`: texto do presente na legenda.
- `giftIcon`: imagem do presente na legenda (SVG, PNG ou JPG), relativa a `urna.json`.
- `character`: arquivo do personagem.

## Personagens: `conteudo/personagens/*.json`

Medidas na própria malha, com a altura do corpo de -1 a 1. `R` e `L` são o lado direito e o esquerdo do personagem.

- `model`: arquivo `.glb`.
- `face.eyeR`, `eyeL`, `eyeRadius`: centro de cada olho e raio da parte branca.
- `face.irisR`, `irisL`, `irisRadius`: posição e raio da íris.
- `face.oldR`, `oldL`, `oldRadius`: círculo do olho pintado na malha, coberto pelo olho novo.
- `face.browR`, `browL`, `browInnerR`, `browInnerL`, `cornerR`, `cornerL`, `cheekR`, `cheekL`: sobrancelhas, cantos da boca e bochechas.
- `face.jaw`: eixo (`hinge`) e região da mandíbula, abaixo da curva da boca (`top` a `full`, que sobe para os cantos conforme `curve`).
- `face.mouth`: só para malhas com a boca fechada; a abertura é desenhada na faixa que estica quando a mandíbula desce. `null` quando a malha já tem a abertura.
- `face.skin`, `face.sclera`: cor da pele e da parte branca do olho.
- `body.hips`, `head`, `neck`, `legs`: quadril, cabeça, início e fim do pescoço e pernas.
- `body.arms`: `side`, `clavicle`, `shoulder` e `hand`. Opcionais: `forearmRadius` (padrão 0.118) e `handRadius` (padrão `forearmRadius` + 0.022), distância ao eixo do braço que separa antebraço e mão do paletó.

## Estrutura

```
bin/urna.js              linha de comando
src/server/              arquivos da página, conexão com o TikTok e envio dos eventos
src/overlay/
  domain/                regras da votação, sem dependências
  application/           caso de uso que transforma eventos em votos
  infrastructure/        configuração, armazenamento e fontes de eventos
  presentation/          tela, textos, confetes e personagens 3D (three.js)
  main.js                montagem das peças
conteudo/                configuração e personagens
test/                    testes (npm test)
```
