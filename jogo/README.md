# Outself: o protótipo

Em Three.js com TypeScript, no navegador (D-37). O que ele testa está na [proposta](../docs/proposta-de-prototipo.md).

## Jogar

```bash
./jogar.sh
```

O navegador abre sozinho. **WASD** anda, o **mouse** olha, **E** interage, **Esc** pausa e **F3** mostra a velocidade. A primeira noite leva poucos minutos. O progresso ainda não fica gravado.

## Etapas

| Etapa | O que entra | Situação |
|---|---|---|
| 1. Quarto e primeira noite | Chegar, dormir, despertar no sonho, ver o próprio corpo, susto, acordar e desenhar | Em avaliação |
| 2. Rua e seres simples | Medo, observação e cor. Decide se a ideia funciona | A fazer |
| 3. Dia, ser importante e flutuar | O cachorro-macaco e a escolha do dia | Só depois das etapas 1 e 2 (D-49) |

## Como o código se divide

- `src/regras/`: o jogo em si. Não conhece Three.js nem o navegador, e por isso se testa sozinho.
  - `noite.ts`: as fases da noite, o medo, as interações e os textos.
  - `lugares.ts`: a única descrição do quarto e do sonho. A colisão e o desenho saem dela.
- `src/visual/`: desenha o estado das regras. Em `formas.ts`, a **tinta** vai de 0 (cinza) a 1 (cor plena): é a base da D-38.
- `src/entrada.ts` e `src/som.ts`: teclado, mouse e sons sintéticos.
- `src/jogo.ts`: liga as partes e conduz as cenas de câmera.
- `src/main.ts`: página, pausa e resolução.

Não há brilho em tela cheia: em vídeo integrado ele custava cerca de um terço dos quadros. Os halos em volta das luzes fazem esse papel.

## Conferir

```bash
npm run build                    # tipos e versão publicável
npm test                         # regras
npm run test:navegador           # joga a noite no Chrome, com fotos em testes/saida/
npm run test:navegador astral    # só uma parte: noite, astral ou manha
npm run medir                    # quadros por segundo, com a placa de vídeo livre
```

É preciso o Node 24 (`nvm use`).
