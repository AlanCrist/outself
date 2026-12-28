# Outself: o protótipo

Em Three.js com TypeScript, no navegador (D-37). O que ele testa está na [proposta](../docs/proposta-de-prototipo.md).

## Jogar

```bash
./jogar.sh
```

O navegador abre sozinho. **WASD** anda, o **mouse** olha, **E** interage, **segurar o botão do mouse** (ou Shift) observa, **Espaço** flutua e, mais tarde, voa (depois de aprender), **Esc** pausa e **F3** mostra a velocidade. Cada noite leva poucos minutos. O progresso fica gravado no navegador a cada escolha e ao acordar. A história só segue em frente (D-81): a capa oferece continuar ou começar uma nova.

## Etapas

| Etapa | O que entra | Situação |
|---|---|---|
| 1. Quarto e primeira noite | Chegar, dormir, despertar no sonho, ver o próprio corpo, susto, acordar e desenhar | Jogada pelo autor |
| 2. Rua e seres simples | Medo, observação e cor. Decide se a ideia funciona | Aprovada (D-54) |
| 3. Dia, ser importante e flutuar | O trabalho às 18h02, um gesto no quarto, o cachorro-macaco, flutuar e um obstinado | Jogada pelo autor |
| 4. A casa inteira | Sala e cozinha, acordado e no astral, o ouriço de louça, a tartaruga e o sono que fica leve | Jogada pelo autor |
| 5. Noites 5 a 9 | Dois sábados, o escritório, a cidade, os vizinhos, voar e o que não existe acordado | Jogada pelo autor |
| 6. Noite 10 | Sair por vontade própria, todos os lugares, a cena final e a história contínua | Jogada pelo autor |
| 7. Personagens e ambientes | O acabamento esculpido (D-82) em todas as pessoas, seres e lugares | Em avaliação |

## Como o código se divide

- `src/regras/`: o jogo em si. Não conhece Three.js nem o navegador, e por isso se testa sozinho.
  - `noite.ts`: as fases da noite, o medo, as interações e os textos.
  - `lugares.ts`: a única descrição do quarto e do sonho. A colisão e o desenho saem dela.
  - `rua.ts`: a segunda noite. Os quatro seres, o medo, a observação e o limite do cordão. **Os números que regulam a dificuldade estão aqui.**
  - `terceira.ts`: a terceira noite. O cachorro-macaco, as lembranças e o obstinado.
  - `casa.ts`: a quarta noite. O ouriço, a tartaruga e o sono.
  - `plano.ts`: o que as noites 5 a 9 têm em comum: seres simples, seres importantes, passagens e medo.
  - `noites.ts`: o conteúdo de cada uma dessas noites.
  - `fim.ts`: a noite 10.
- `src/visual/`: desenha o estado das regras. Em `formas.ts`, a **tinta** vai de 0 (cinza) a 1 (cor plena): é a base da D-38. Na rua, a cor vem de **manchas** que crescem a partir de cada ser entendido.
- `src/visual/pecas.ts`: as peças que se repetem, como casa, árvore, poste, mesa e cama.
- `ferramentas/esculturas/`: esculpe tudo, e o jogo só carrega o resultado, em `src/dados/`.
  - As pessoas (`corpo.ts`) e o quarto (`quarto.ts`) têm escultura própria, em `esculturas.bin`.
  - Os seres e os lugares são descritos no próprio jogo, com `Formas`. A ferramenta monta cada um, esculpe as peças (`lugares.ts`) e grava em `lugares.bin`.
  - **É preciso rodar `npm run esculturas` depois de mudar o desenho de um ser ou de um lugar.** Sem isso, o que mudou aparece com formas simples.
- `src/visual/escultura.ts` carrega esses arquivos, e `src/visual/materia.ts` dá a cada matéria o seu desenho e o seu brilho.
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

**Contém tudo o que há para descobrir.** O conteúdo é proposta da construção (S-21).

| No dia | Efeito na noite |
|---|---|
| Ficar no trabalho | O obstinado segura o cordão a noite toda: o fim da rua sai do alcance |
| Ajudar o colega | Ele solta depois de cerca de um minuto |
| Ir embora | Ele solta logo |
| Retornar a ligação | O medo cresce menos, e a conversa do fim muda |
| Esvaziar a bolsa | Anda-se mais depressa |
| Abrir o trabalho em casa | Névoa, e o obstinado não solta |

O cachorro-macaco dá pistas a quem o observa sem chegar perto demais: primeiro um enigma, depois o lugar, que passa a brilhar. Ele se entende levando a ele três lembranças: a do portão do vizinho, a do adesivo no computador do quarto e a do banco do ponto de ônibus. Depois, ele ensina a flutuar, o que só funciona com calma. As ilhas levam a um telefone que toca, e ao fim do protótipo.

## A quarta noite

**Contém tudo o que há para descobrir.** O que a construção definiu está na S-24.

Do trabalho, ele entra pela sala. Acordado, dá para olhar tudo, apagar o abajur e fazer um gesto: regar a planta ou um dos três do quarto.

| No dia | Efeito na noite |
|---|---|
| Regar a planta | O casco da tartaruga floresce. Sem isso, ela não fica |
| Apagar o abajur | A cabeça dela descansa, e o sono dura mais. Sem isso, ela não fica |
| Olhar a pia | O ouriço se entende mais depressa |
| Ficar no trabalho, ou abrir o trabalho em casa | O obstinado vem, e o sono dura menos |

- **Ouriço de louça**, na cozinha: observar e soltar o botão quando ele treme.
- **Tartaruga**: anda devagar entre o vaso, o abajur e a geladeira. É preciso olhar o objeto e depois observá-la parada diante dele. Quem corre para perto a faz se recolher.
- **Reconhecida e bem cuidada**, ela vai para o quarto. Lá, parado e com o botão seguro, respira-se com ela até o sono voltar.

O que foi reconhecido e cuidado fica para a noite seguinte. Se faltou cuidar de algo, ela espera diante do que falta, e o jogo diz que isso se faz acordado.

## As noites 5 a 9

**Contém tudo o que há para descobrir.** O que a construção definiu está nas S-25 a S-30.

### Quinta: o primeiro sábado

O que se escolhe de dia, em casa, decide a noite.

| No dia | Lugar | Ser | O que pede |
|---|---|---|---|
| Descansar | Campo de cobertas | Urso com corpo de travesseiro | Ficar parado |
| Sair | Lago | Pato com corpo de barco de papel | Acompanhar de perto |
| Ver alguém | Mesa comprida no campo | Raposa com corpo de chaleira | Só companhia |
| Adiantar trabalho | Gavetas na névoa | Corvo com asas de planilha | Não dar as costas |

Entendido, o ser vai até o fundo do lugar, onde a noite termina.

### Sexta: o escritório

1. As três lembranças do polvo estão no aquário da recepção, no relógio de ponto e embaixo da mesa dos cabos. Levam-se até ele com o botão seguro.
2. Inteiro, ele pede companhia: parado por perto, ele larga oito coisas, uma por vez. Mexer-se só interrompe.
3. Ele passa pela parede e a deixa brilhando. Atravessa-se para o arquivo.
4. No arquivo, a girafa pede passos lentos. Atrás dela, outra parede brilha.
5. Na última sala, apagar a luz da mesa termina a noite.

O cardume de crachás é opcional e pede que se fique parado.

### Sétima: a cidade

Sai-se do quarto pela parede ao lado do armário. A coruja só se deixa observar com os olhos verdes. A baleia passa entre os telhados e precisa ser acompanhada. Entender as duas alonga o cordão até o telhado mais alto, onde se olham as janelas acesas, e a noite termina.

Três paredes da rua brilham: são as casas dos vizinhos, opcionais. Repara-se no gesto, procura-se o que ficou de lado e põe-se no caminho das mãos.

| Gesto | O que ficou de lado | Muda? |
|---|---|---|
| Lavar o mesmo prato | O violão | Sim |
| Digitar sem teclado | Os tênis de corrida | Sim |
| Passar a mesma camisa | A fotografia virada | Não. Ele olha e continua |

### Oitava: a andorinha

A mala e o mapa podem ser achados no sábado, acordado. Quem não os achou encontra a mala no ponto de ônibus e o mapa no quarto telhado. O ninho está no segundo. Com as três lembranças, ela abre as asas no telhado mais alto. Aponta-se o mar, a montanha ou a festa, e voa-se com ela.

### Nona: o que não existe acordado

1. Flutuar até a parede solta do quarto, e atravessar.
2. Na rua sem rua, parado e com o botão seguro, a respiração faz uma ponte.
3. Da sala, voar até o último pedaço.
4. Lá, **não** segurar o botão: ele se esconde de quem o encara. Parado, a menos de nove metros, ele olha quatro vezes. O que vê muda com as atitudes do jogo inteiro.
5. Atrás dele está a cama da primeira noite.

## A décima noite

**Contém o final.** O que a construção definiu está na S-31, à espera da avaliação do autor.

1. De dia, ir embora do trabalho e não abrir o computador em casa. Quem chega cansado tem uma noite comum e tenta de novo.
2. Na cama, parado, segurar o botão e respirar até a luz sair do corpo.
3. Reparar em quem está de pé ao lado da cama.
4. Voar até os quatro pedaços e olhar cada hora daquela quinta-feira.
5. Pegar uma das quatro coisas, o casaco, a mala, o telefone ou o vaso, e pô-la no caminho das mãos dele. Só se leva uma.
6. Quando todos vierem, voltar à cama.

Na última manhã, o quarto mostra as atitudes mais frequentes e a coisa escolhida. A história termina ao sair pela porta.

## Conferir

```bash
npm run build                    # tipos e versão publicável
npm test                         # regras
npm run test:navegador           # joga a noite no Chrome, com fotos em testes/saida/
npm run test:navegador rua       # só uma parte: noite, astral, manha, rua, seres, cor, medo, dia, bicho, mira, alto, obstinado, casa, ourico, tartaruga, repouso, sabado, sabados, escritorio, arquivo, cidade, vizinhos, andorinha, voo, sem, induzir, ultima, manhas ou historia
npm run test:vozes               # mede volume e timbre das vozes dos seres
npm run medir                    # quadros por segundo, com a placa de vídeo livre
node testes/desenho.mjs 1        # a cena de desenhar em metade das noites (a outra metade: 2)
node testes/quarto.mjs           # fotos do personagem e do quarto, de ângulos fixos
node testes/estudio.mjs          # fotos de cada ser e de cada lugar, e o que falta esculpir. Aceita nomes: garca,ruaPraca,cidade
node testes/entradas.mjs         # quanto a imagem para ao entrar em cada lugar
```

Para esculpir:

```bash
npm run esculturas               # só o que mudou nos seres e nos lugares
npm run esculturas corpos        # também as pessoas e o quarto
npm run esculturas novo          # tudo de novo, em cerca de dois minutos
```

É preciso o Node 24 (`nvm use`).

Para rever uma noite sem mexer no progresso gravado, abra o endereço com `?noite=10` no fim (ou outro número). Só funciona na versão de desenvolvimento.
