# Ruído

Site estático que lê um perfil do Last.fm e desenha, num disco de vinil, cinco eixos sobre *como* a pessoa ouve música: obscuridade, amplitude, profundidade, filtro de escolha e engajamento. Os três primeiros são medidos nos scrobbles; os dois últimos vêm de um quiz de seis perguntas, respondido enquanto os dados carregam.

**No ar:** https://rafaelcnt.github.io/ruido-radar/

HTML, CSS e JavaScript puros, sem build.

## 1. Chave da API

1. Crie uma chave grátis em https://www.last.fm/api/account/create (nome e descrição quaisquer; callback pode ficar vazio).
2. Cole a **API key** (não o *shared secret*) em `js/config.js`.

A chave só lê dados públicos, então pode ficar no front-end. O secret nunca é usado.

## 2. Rodar localmente

Os módulos JS não funcionam abrindo o arquivo direto (`file://`). Suba um servidor na pasta:

```bash
npx serve .
# ou
python -m http.server 8000
```

Sem chave configurada, o botão **Ver um exemplo** mostra um perfil com artistas inventados.

## 3. Testes do cálculo

```bash
node tests/score.test.js
```

## 4. Publicar no GitHub Pages

```bash
git init
git add .
git commit -m "Ruído"
git branch -M main
git remote add origin https://github.com/rafaelcnt/ruido-radar.git
git push -u origin main
```

No repositório: **Settings → Pages → Source: Deploy from a branch → main / (root)**. Em um ou dois minutos o site fica em `https://rafaelcnt.github.io/ruido-radar/`.

Vercel, Netlify e Cloudflare Pages também servem: é só apontar para a pasta, sem comando de build.

## Como cada eixo é calculado

Todos os eixos vão de 0 a 4. Cada artista pesa pela **raiz quadrada** dos seus scrobbles, para os três primeiros do topo não decidirem sozinhos. A base são os 100 artistas mais ouvidos no período escolhido.

| Eixo | Fonte | Cálculo |
|---|---|---|
| Obscuridade | `artist.getInfo` | Régua de ouvintes por artista: >5M = 0, 1–5M = 1, 100k–1M = 2, 10k–100k = 3, <10k = 4. Média ponderada. |
| Amplitude | tags dos artistas | Tags viram ~20 macrogêneros e ~9 regiões (`js/genres.js`). Calcula o número "efetivo" de gêneros e de regiões (exponencial da entropia). Nota = 70% gêneros + 30% regiões. |
| Profundidade | `user.getTopTracks` e `getTopAlbums` | Para os 50 artistas do topo, conta faixas e discos diferentes com 2+ plays. Só hit = 0; 3+ discos e 15+ faixas = 3; 5+ discos e 30+ faixas = 3,5 (teto, porque conhecer a genealogia de uma cena não aparece em scrobble). |
| Filtro de escolha | quiz | Média de três perguntas (`js/quiz.js`). |
| Engajamento | quiz | Média de três perguntas. |

O **peso identitário** é um controle à parte: aparece no resultado, mas não entra no radar.

O nome do perfil sai do que se **destaca** no radar: cada eixo é comparado com um valor típico daquele eixo (`TYPICAL`, em `js/score.js`), e os dois eixos mais acima do típico formam um par, e cada um dos 10 pares tem um nome (Escavador, Arqueólogo, Curador, Especialista…). Radares achatados viram Ouvinte em movimento ou Ouvinte completo; radares baixos, Ouvinte de fundo ou Fiel ao mainstream. Está em `profileOf` (`js/score.js`).

## Limites conhecidos

- **Viés Brasil:** o Last.fm tem pouco público brasileiro, então artistas grandes no Brasil aparecem com poucos ouvintes. Quando mais de 15% do ouvir é música brasileira, o resultado avisa.
- **Tags:** dependem do que a comunidade do Last.fm marcou. Artistas sem tag ficam fora da amplitude.
- **Limite da API:** o cliente faz até 4 requisições por segundo, tenta de novo quando o Last.fm pede calma e guarda os dados dos artistas no navegador por 7 dias. Um perfil novo leva uns 30 segundos para carregar.

## Estrutura

```
index.html        página
style.css         visual
js/app.js         fluxo da interface
js/lastfm.js      cliente da API (fila, novas tentativas, cache)
js/score.js       cálculo dos eixos e do perfil (funções puras)
js/genres.js      tags → gêneros e regiões
js/quiz.js        perguntas
js/radar.js       desenho do disco e da imagem para compartilhar
js/mock.js        perfil de exemplo
tests/            testes do cálculo
```

## Próximos passos possíveis

- Passos laterais: `artist.getSimilar` filtrado por artistas com menos ouvintes que o original e fora da library.
- Comparar dois usuários no mesmo disco.
- Mostrar a evolução do radar entre períodos.
