// Mapeia tags do Last.fm para macrogêneros e regiões.
// A ordem importa: regras mais específicas vêm antes ("dream pop" antes de "pop").

export const GENRES = [
  ['Shoegaze e dream pop', /shoegaze|dream ?pop|ethereal|slowcore|sadcore/],
  ['Indie e alternativo', /post-?punk|new wave|no wave|coldwave|darkwave/],
  ['Punk, emo e hardcore', /post-?hardcore|\bemo\b|screamo|hardcore punk|punk|math ?rock|midwest/],
  ['Metal', /metal|doom|sludge|djent|grindcore/],
  ['Hip-hop e rap', /hip-?hop|\brap\b|rapper|trap|drill|grime|boom ?bap|abstract hip|cloud rap|plugg|horrorcore/],
  ['R&B e soul', /r&b|rnb|\bsoul\b|neo-?soul|quiet storm|motown|new jack/],
  ['Funk, disco e groove', /\bfunk\b|disco|boogie|groove|funk carioca|baile funk|funk mtg|brega funk/],
  ['Jazz', /jazz|bebop|bop\b|fusion|big band|swing|spiritual jazz/],
  ['Ambient e experimental', /ambient|drone|experimental|noise|avant|minimal(ism)?\b|new age|field recording|musique concr|sound art|modern classical|neoclassical|kankyo/],
  ['Pista: house, techno e garage', /house|techno|garage|2-?step|jungle|drum (and|n|&) bass|dnb|dubstep|bass music|breakbeat|uk funky|footwork|juke|trance|rave|hardcore continuum/],
  ['Eletrônica', /electronic|electronica|idm|synth|chillwave|vaporwave|hyperpop|glitch|downtempo|trip-?hop|chillout|edm|electro|witch house|future/],
  ['Reggae e dub', /reggae|\bdub\b|dancehall|ska|rocksteady/],
  ['MPB e música brasileira', /mpb|samba|bossa|tropicalia|tropicália|forr[oó]|sertanejo|pagode|ax[eé]|choro|bai[aã]o|clube da esquina|brega|manguebeat|nova mpb|pisadinha/],
  ['Latina', /latin|reggaeton|cumbia|salsa|bolero|bachata|corridos|perreo|urbano latino|tango/],
  ['Folk e cantautor', /folk|singer-?songwriter|acoustic|cantautor|americana|bluegrass|freak folk/],
  ['Country e blues', /country|blues|delta|outlaw/],
  ['Clássica', /classical|baroque|romantic era|opera|contemporary classical|orchestra|piano solo|composer/],
  ['Indie e alternativo', /indie|alternative|lo-?fi|bedroom|post-?punk|new wave|art rock|noise pop|jangle|britpop|krautrock|no wave|psych/],
  ['Rock', /rock|grunge|garage rock|prog|progressive|stoner|classic rock|hard rock/],
  ['Pop', /pop|k-?pop|j-?pop|dance-?pop|synthpop|electropop|city pop|teen/],
  ['Gospel e música sacra', /gospel|christian|worship|sacred|devotional/],
  ['Afro e global', /afrobeat|afrobeats|afropop|amapiano|highlife|ethio|world|mbalax|gnawa|soukous|kuduro|semba|zouk/],
];

export const REGIONS = [
  ['Brasil', /brazil|brasil|mpb|samba|bossa|tropicalia|tropicália|forr[oó]|sertanejo|pagode|ax[eé]|funk carioca|baile funk|brega|manguebeat|choro|pisadinha|funk mtg|trap br|rap nacional|brazilian/],
  ['Japão', /japan|japanese|j-?pop|j-?rock|city pop|shibuya|visual kei|kankyo|anime/],
  ['Coreia', /korea|korean|k-?pop|k-?indie|k-?hip|k-?r&b/],
  ['América Latina', /latin|reggaeton|cumbia|salsa|mexican|argentin|colombian|chilean|peruvian|cuban|puerto ric|bolero|tango|bachata|corridos/],
  ['África', /africa|afrobeat|afropop|amapiano|nigerian|ghana|highlife|ethio|congo|senegal|mali|kenyan|angola|kuduro|semba|cape verde/],
  ['França', /french|chanson|france/],
  ['Alemanha', /german|krautrock|deutsch/],
  ['Caribe', /jamaica|reggae|dancehall|calypso|soca|haitian|kompa/],
];

export const DEFAULT_REGION = 'Anglo e global';

export function genreOf(tag) {
  const t = String(tag).toLowerCase();
  for (const [name, re] of GENRES) if (re.test(t)) return name;
  return null;
}

export function regionOf(tag) {
  const t = String(tag).toLowerCase();
  for (const [name, re] of REGIONS) if (re.test(t)) return name;
  return null;
}

// Vetor de gênero de um artista: os dois primeiros macrogêneros distintos nas tags.
export function artistGenres(tags) {
  const out = [];
  for (const tag of tags || []) {
    const g = genreOf(tag);
    if (g && !out.includes(g)) out.push(g);
    if (out.length === 2) break;
  }
  if (out.length === 0) return [];
  if (out.length === 1) return [[out[0], 1]];
  return [[out[0], 0.65], [out[1], 0.35]];
}

export function artistRegion(tags) {
  for (const tag of tags || []) {
    const r = regionOf(tag);
    if (r) return r;
  }
  return DEFAULT_REGION;
}
