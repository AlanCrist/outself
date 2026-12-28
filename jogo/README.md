# Outself: o protótipo

Em Three.js com TypeScript, no navegador (D-37). O que ele testa está na [proposta](../docs/proposta-de-prototipo.md).

## Jogar

```bash
./jogar.sh
```

O navegador abre sozinho. **WASD** anda, o **mouse** olha, **E** interage, **segurar o botão do mouse** (ou Shift) observa, **Espaço** flutua (depois de aprender), **Esc** pausa e **F3** mostra a velocidade. Cada noite leva poucos minutos. O progresso fica gravado no navegador ao fim de cada noite, e a capa permite ir direto a qualquer noite.

## Etapas

| Etapa | O que entra | Situação |
|---|---|---|
| 1. Quarto e primeira noite | Chegar, dormir, despertar no sonho, ver o próprio corpo, susto, acordar e desenhar | Jogada pelo autor |
| 2. Rua e seres simples | Medo, observação e cor. Decide se a ideia funciona | Aprovada (D-54) |
| 3. Dia, ser importante e flutuar | O trabalho às 18h02, um gesto no quarto, o cachorro-macaco, flutuar e um obstinado | Em avaliação |

## Como o código se divide

- `src/regras/`: o jogo em si. Não conhece Three.js nem o navegador, e por isso se testa sozinho.
  - `noite.ts`: as fases da noite, o medo, as interações e os textos.
  - `lugares.ts`: a única descrição do quarto e do sonho. A colisão e o desenho saem dela.
  - `rua.ts`: a segunda noite. Os quatro seres, o medo, a observação e o limite do cordão. **Os números que regulam a dificuldade estão aqui.**
  - `terceira.ts`: a terceira noite. O cachorro-macaco, as lembranças e o obstinado.
- `src/visual/`: desenha o estado das regras. Em `formas.ts`, a **tinta** vai de 0 (cinza) a 1 (cor plena): é a base da D-38. Na rua, a cor vem de **manchas** que crescem a partir de cada ser entendido.
- `src/entrada.ts` e `src/som.ts`: teclado, mouse e sons sintéticos.
- `src/jogo.ts`: liga as partes e conduz as cenas de câmera.
- `src/main.ts`: página, pausa e resolução.

Não há brilho em tela cheia: em vídeo integrado ele custava cerca de um terço dos quadros. Os halos em volta das luzes fazem esse papel.

## Os seres da rua

Todos se entendem observando de perto, e cada um pede um tipo de calma. As três partes ganham cor uma por vez; as duas últimas só se revelam a quem se aproxima.

| Ser | Origem, vista no quarto | O que pede |
|---|---|---|
| Garça com corpo de relógio e pernas de cancela | A mensagem das 18h02 | Aguentar: ela avança uma vez |
| Caracol com a bolsa de concha | A bolsa cheia de trabalho | Ir devagar: ele se fecha com passos rápidos |
| Gato com corpo de bule | O gato do muro e a água fervendo | Ficar parado: ele foge de quem o segue |
| Mariposa com corpo de telefone | As chamadas não atendidas | Não dar as costas: ela persegue quem não olha |

Aprovados pelo autor (D-54). Cada um tem duas vozes, em `src/vozes.ts`: uma de vulto e outra de entendido (D-55).

## A terceira noite

**Contém tudo o que há para descobrir.** O conteúdo é proposta da construção (S-21), à espera da avaliação do autor.

| No dia | Efeito na noite |
|---|---|
| Ficar no trabalho | O obstinado segura o cordão a noite toda: o fim da rua sai do alcance |
| Ajudar o colega | Ele solta depois de cerca de um minuto |
| Ir embora | Ele solta logo |
| Retornar a ligação | O medo cresce menos, e a conversa do fim muda |
| Esvaziar a bolsa | Anda-se mais depressa |
| Abrir o trabalho em casa | Névoa, e o obstinado não solta |

O cachorro-macaco dá pistas a quem o observa sem chegar perto demais: primeiro um enigma, depois o lugar, que passa a brilhar. Ele se entende levando a ele três lembranças: a do portão do vizinho, a do adesivo no computador do quarto e a do banco do ponto de ônibus. Depois, ele ensina a flutuar, o que só funciona com calma. As ilhas levam a um telefone que toca, e ao fim do protótipo.

## Conferir

```bash
npm run build                    # tipos e versão publicável
npm test                         # regras
npm run test:navegador           # joga a noite no Chrome, com fotos em testes/saida/
npm run test:navegador rua       # só uma parte: noite, astral, manha, rua, seres, cor, medo, dia, bicho, mira, alto ou obstinado
npm run test:vozes               # mede volume e timbre das vozes dos seres
npm run medir                    # quadros por segundo, com a placa de vídeo livre
```

É preciso o Node 24 (`nvm use`).
