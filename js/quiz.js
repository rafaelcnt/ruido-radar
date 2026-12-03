// Perguntas para os eixos que não aparecem nos scrobbles. Cada opção vale de 0 a 4.
export const QUESTIONS = [
  {
    id: 'f1', axis: 'filtro',
    q: 'Como a maior parte das músicas novas chega até você?',
    options: [
      'Rádio, TV, o que toca na rua ou nas festas',
      'Playlists prontas e o algoritmo (Descobertas da Semana, TikTok)',
      'Amigos, perfis que sigo, resenhas',
      'Fuço discografias, artistas relacionados, listas de críticos',
      'Selos, créditos, Discogs, Bandcamp, rádios como a NTS',
    ],
  },
  {
    id: 'f2', axis: 'filtro',
    q: 'Quanto do que você ouve você achou sozinho, sem ninguém nem algoritmo empurrar?',
    options: ['Quase nada', 'Um pouco', 'Uns 30%', 'Mais da metade', 'Quase tudo'],
  },
  {
    id: 'e1', axis: 'engajamento',
    q: 'Na sua rotina, música é mais…',
    options: [
      'Fundo enquanto faço outra coisa',
      'Companhia, presto atenção às vezes',
      'Paro pra ouvir disco inteiro com atenção',
      'Também leio sobre, vejo entrevistas e análises',
      'Também estudo, produzo, toco ou discoteco',
    ],
  },
  {
    id: 'e2', axis: 'engajamento',
    q: 'Sobre um disco que você ama, você consegue…',
    options: [
      'Lembrar o nome de algumas músicas',
      'Dizer de quem é e qual o disco',
      'Contar o ano, a cena e as influências',
      'Explicar por que ele importa',
      'Escrever ou falar sobre ele com propriedade',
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
