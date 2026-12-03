// Perguntas para os eixos que não aparecem nos scrobbles. Cada opção vale de 0 a 4.
// Três por eixo, cada uma olhando por um ângulo diferente, para uma resposta só não decidir a nota.
export const QUESTIONS = [
  {
    id: 'f1', axis: 'filtro',
    q: 'Pense nos últimos cinco artistas que você começou a ouvir. Como a maioria chegou até você?',
    options: [
      'Tocou em algum lugar: festa, rua, novela, vídeo, loja',
      'O app recomendou: Descobertas da Semana, autoplay, rádio do artista',
      'Alguém indicou: amigo, perfil que eu sigo, resenha',
      'Fui atrás a partir de outro artista: um feat, uma entrevista, uma lista de crítico',
      'Cavei sozinho: selo, créditos, Discogs, Bandcamp, rádios como a NTS',
    ],
  },
  {
    id: 'f2', axis: 'filtro',
    q: 'Você abre o app sem saber o que ouvir. O que costuma acontecer?',
    options: [
      'Deixo tocar o que aparecer primeiro',
      'Coloco uma playlist pronta de humor ou gênero',
      'Volto para os meus favoritos de sempre',
      'Puxo um disco da minha lista de pendências',
      'Saio procurando de propósito: um ano, um país, um selo, uma cena',
    ],
  },
  {
    id: 'f3', axis: 'filtro',
    q: 'Um disco te pegou de jeito. Até onde você puxa o fio?',
    options: [
      'Fico nas músicas que gostei',
      'Escuto o disco inteiro',
      'Escuto o resto da discografia',
      'Vou atrás de quem produziu, tocou junto ou influenciou',
      'Sigo o selo e os créditos e chego em artistas que eu nunca tinha ouvido falar',
    ],
  },
  {
    id: 'e1', axis: 'engajamento',
    q: 'Na maior parte do tempo, música para você é…',
    options: [
      'Trilha de fundo enquanto faço outra coisa',
      'Companhia; presto atenção quando alguma música me pega',
      'Tenho momentos só de ouvir, disco inteiro, sem fazer mais nada',
      'Além de ouvir, leio, vejo entrevistas, análises e documentários',
      'Também faço: produzo, toco, discoteco ou escrevo sobre música',
    ],
  },
  {
    id: 'e2', axis: 'engajamento',
    q: 'Pense num disco que você ama. Sem pesquisar, você conseguiria…',
    options: [
      'Cantar umas partes',
      'Dizer de quem é, o nome e algumas faixas',
      'Situar: o ano, a cena, de onde veio aquele som',
      'Explicar o que ele fez de diferente e por que importa',
      'Comparar com o resto da obra e com o que veio antes e depois dele',
    ],
  },
  {
    id: 'e3', axis: 'engajamento',
    q: 'Com que frequência você lê, assiste ou ouve alguém falando sobre música?',
    options: [
      'Quase nunca',
      'Quando alguma coisa viraliza',
      'De vez em quando, sobre artistas de que gosto',
      'Toda semana: resenhas, entrevistas, vídeos de análise',
      'Todo dia, e às vezes eu mesmo escrevo, gravo ou falo sobre isso',
    ],
  },
];

export const IDENTITY_LABELS = [
  'Só prazer: ouço e pronto',
  'Gosto de falar disso de vez em quando',
  'Diz bastante sobre quem eu sou',
  'É parte grande da minha identidade',
  'Central, quase performático',
];
