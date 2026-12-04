import { makeKey, tokenize } from './match'
import { compile, parseText, questionId, type Question, type RawQuestion } from './parse'
import { TIERS, type Tier } from './tiers'

const packs = import.meta.glob<string>('../data/*.txt', { query: '?raw', import: 'default', eager: true })

/**
 * First cut of a question's answers along the curve, commonest first. It decides how many answers
 * go to the easy pair (comune + non comune), to the rare pair (raro + esclusivo) and to Marco B.;
 * gaussianSizes then splits each pair in two equal halves.
 */
export const GAUSSIAN_SHARE = [0.2, 0.3, 0.27, 0.15, 0.08] as const

/** "Comune" never holds more than this many answers, however long the list: the rest climb. */
export const MAX_COMMON = 10

/** First cut along the curve: at least one each, largest remainders first, comune capped. */
function curveSizes(n: number): number[] {
  const exact = GAUSSIAN_SHARE.map((share) => share * n)
  const sizes = exact.map((x) => Math.max(1, Math.floor(x)))
  let total = sizes.reduce((sum, size) => sum + size, 0)
  // A tier already raised to one answer gets nothing more from the remainders.
  const remainder = exact.map((x) => (x < 1 ? -1 : x - Math.floor(x)))
  const byRemainder = [0, 1, 2, 3, 4].sort((a, b) => remainder[b]! - remainder[a]!)
  for (let k = 0; total < n; k++, total++) sizes[byRemainder[k % 5]!]! += 1
  while (total > n) {
    sizes[sizes.indexOf(Math.max(...sizes))]! -= 1
    total--
  }
  // Long lists: only the ten most obvious answers are "comune", the others go to non comune and raro.
  const extra = sizes[0]! - MAX_COMMON
  if (extra > 0) {
    sizes[0] = MAX_COMMON
    sizes[1]! += Math.ceil(extra / 2)
    sizes[2]! += Math.floor(extra / 2)
  }
  return sizes
}

/**
 * How many answers go in each tier for a question with `n` answers. Comune and non comune get the
 * same number (the easier half is comune), and so do raro and esclusivo (the easier half is raro):
 * each pair keeps the answers the curve gives it, split in two. When a pair is odd, its rarest
 * answer moves up one tier: from non comune to raro, or from esclusivo to Marco B. (or the other way
 * for the second pair, when Marco B. already has more than its share).
 */
export function gaussianSizes(n: number): number[] {
  const [c, nc, r, e, t] = curveSizes(n) as [number, number, number, number, number]
  let common = c + nc
  let rare = r + e
  let top = t
  if (common % 2 === 1) {
    common -= 1
    rare += 1
  }
  if (rare % 2 === 1) {
    if (top > 1 && top > GAUSSIAN_SHARE[4] * n) {
      rare += 1
      top -= 1
    } else {
      rare -= 1
      top += 1
    }
  }
  return [common / 2, common / 2, rare / 2, rare / 2, top]
}

/**
 * Re-cuts a question's tiers by GAUSSIAN_SHARE. The answers keep their order, from the one
 * most people would say to the rarest, so the rarity of each answer decides its tier.
 */
export function gaussianTiers(raw: RawQuestion): RawQuestion {
  const ranked = TIERS.flatMap((tier) => raw[tier])
  if (ranked.length < TIERS.length) return raw
  const out: RawQuestion = { q: raw.q, c: [], n: [], r: [], e: [], t: [] }
  let start = 0
  gaussianSizes(ranked.length).forEach((size, index) => {
    out[TIERS[index]!] = ranked.slice(start, start + size)
    start += size
  })
  return out
}

/**
 * The questions written in src/data, parsed once. A prompt written again in a later file (the
 * extra-*.txt packs) adds its answers to the same question, tier by tier; then every question is
 * cut into tiers along the normal curve.
 */
export const builtIn: { questions: RawQuestion[]; problems: string[] } = (() => {
  const byId = new Map<string, RawQuestion>()
  const problems: string[] = []
  for (const [file, text] of Object.entries(packs).sort(([a], [b]) => a.localeCompare(b))) {
    const parsed = parseText(text)
    for (const raw of parsed.questions) {
      const id = questionId(raw.q)
      const known = byId.get(id)
      // Extra answers for a question already written go one tier rarer than their own label: the
      // first list was ranked with care, the additions are mostly variants and less obvious answers.
      if (known) TIERS.forEach((tier, index) => known[TIERS[Math.min(index + 1, TIERS.length - 1)]!].push(...raw[tier]))
      else byId.set(id, { q: raw.q, c: [...raw.c], n: [...raw.n], r: [...raw.r], e: [...raw.e], t: [...raw.t] })
    }
    problems.push(...parsed.problems.map((problem) => `${file}: ${problem}`))
  }
  return { questions: [...byId.values()].map(gaussianTiers), problems }
})()

/**
 * "Starts with the letter…" questions built from the written ones: each group pools the answers of
 * some questions, keeps those starting with one letter and ranks them again into the five tiers,
 * so the commonest answers of the pool stay the commonest ones for that letter.
 */
export const LETTER_GROUPS: ReadonlyArray<{ subject: string; sources: string[] }> = [
  {
    subject: 'Un animale',
    sources: [
      'Un animale della fattoria',
      'Un animale africano',
      'Un animale del bosco',
      'Un animale che vive in mare',
      'Un uccello',
      'Un insetto o un piccolo animaletto',
      'Un rettile o un anfibio',
      'Un felino',
      'Un primate',
      'Un animale domestico',
      'Un animale australiano',
      'Un animale che vive al Polo Nord o al Polo Sud',
      'Un animale del Sud America',
      'Un animale asiatico',
      'Un animale notturno',
      'Un animale che va in letargo',
      'Un animale con le strisce o con le macchie',
      'Un animale velocissimo o lentissimo',
      'Un animale selvatico che vive in Italia',
      'Un animale velenoso',
      'Un animale con le corna',
      'Un uccello rapace',
      "Un pesce d'acqua dolce",
    ],
  },
  {
    subject: 'Una cosa da mangiare',
    sources: [
      'Un frutto',
      'Una verdura o un ortaggio',
      'Un formato di pasta',
      'Un formaggio italiano',
      'Un dolce tipico italiano',
      'Un salume',
      'Un pesce che si mangia',
      'Un tipo di pane o un prodotto da forno',
      'Un primo piatto della cucina italiana',
      'Un secondo piatto della cucina italiana',
      'Un antipasto',
      'Un cibo da street food italiano',
    ],
  },
  { subject: 'Un frutto o una verdura', sources: ['Un frutto', 'Una verdura o un ortaggio', 'Un tipo di frutta secca'] },
  {
    subject: 'Uno Stato del mondo',
    sources: [
      "Uno Stato dell'Unione Europea",
      "Uno Stato dell'Africa",
      "Uno Stato dell'Asia",
      'Uno Stato del Sud America',
      "Uno Stato dell'Oceania",
      "Un Paese dell'America centrale o dei Caraibi",
      "Un Paese dell'ex Unione Sovietica",
      'Uno Stato europeo che non fa parte dell\'Unione Europea',
    ],
  },
  {
    subject: 'Una città del mondo',
    sources: [
      'Una capitale europea',
      'Una capitale asiatica',
      'Una capitale africana',
      'Una capitale delle Americhe',
      'Una città degli Stati Uniti',
      'Una città della Francia',
      'Una città della Spagna',
      'Una città della Germania',
      'Una città del Regno Unito',
      'Una città del Giappone',
      'Una città italiana',
    ],
  },
  { subject: 'Una città italiana', sources: ['Una città italiana', 'Un capoluogo di regione italiano'] },
  {
    subject: 'Un oggetto di casa',
    sources: [
      'Un oggetto che trovi in cucina',
      'Una cosa che trovi in bagno',
      'Un mobile o un arredo di casa',
      'Un elettrodomestico',
      'Un oggetto che trovi in camera da letto',
    ],
  },
  { subject: 'Un capo di abbigliamento o un accessorio', sources: ['Un capo di abbigliamento', 'Un tipo di calzatura', 'Un tipo di cappello o copricapo', 'Un accessorio di moda'] },
  { subject: 'Un mestiere', sources: ['Un mestiere'] },
  { subject: 'Un colore', sources: ['Un colore'] },
  {
    subject: 'Uno sport',
    sources: ['Uno sport olimpico', 'Un gioco o uno sport con la palla', 'Uno sport di squadra', 'Uno sport invernale', "Un'arte marziale o uno sport da combattimento"],
  },
  {
    subject: 'Una marca',
    sources: [
      'Una marca di automobili',
      'Un marchio di moda italiano',
      'Una marca di moto o scooter',
      'Una marca di telefoni o di elettronica',
      'Una marca di birra',
      'Una marca di abbigliamento sportivo',
      'Una marca di biscotti, merendine o snack',
      'Una catena di negozi o di fast food',
      'Una marca di pasta',
      'Una marca di caffè',
      'Una marca di giocattoli',
      'Una marca di elettrodomestici',
      'Una marca di orologi',
      'Una marca di profumi o di cosmetici',
      'Una compagnia aerea',
    ],
  },
  { subject: 'Un fiore o una pianta', sources: ['Un fiore', 'Un albero', 'Una pianta da appartamento'] },
  { subject: 'Una parte del corpo umano', sources: ['Una parte del corpo umano', 'Un organo interno del corpo umano', 'Un osso del corpo umano'] },
  {
    subject: 'Un personaggio di fantasia',
    sources: [
      'Un personaggio Disney classico',
      'Un personaggio di Harry Potter',
      "Un personaggio de Il Signore degli Anelli o de Lo Hobbit",
      'Un personaggio dei Simpson',
      'Un personaggio di Super Mario',
      'Un personaggio di Star Wars',
      'Un personaggio di Dragon Ball',
      'Un supereroe',
      'Un cartone animato o un anime',
      'Un personaggio dei fumetti italiani',
      'Un personaggio di Friends',
      'Un personaggio della Casa di carta',
      'Un personaggio di Stranger Things',
      'Un personaggio de Il Trono di Spade',
      'Un personaggio dei Griffin',
      'Un personaggio di Pinocchio',
      'Un personaggio di Shrek',
      'Un personaggio di Toy Story',
      'Un personaggio dei Looney Tunes',
      'Un personaggio dei videogiochi',
    ],
  },
  { subject: 'Un nome di persona', sources: ['Un nome maschile', 'Un nome femminile'] },
  { subject: 'Uno strumento musicale', sources: ['Uno strumento musicale', 'Uno strumento a fiato', 'Uno strumento a percussione', 'Uno strumento a corda'] },
  {
    subject: 'Un luogo famoso di una città',
    sources: [
      'Un monumento o un luogo famoso di Roma',
      'Un luogo famoso di Milano',
      'Un luogo famoso di Firenze',
      'Un luogo famoso di Venezia',
      'Un luogo famoso di Napoli',
      'Un monumento o un luogo famoso di Torino',
      'Un luogo famoso di Parigi',
      'Un luogo famoso di Londra',
      'Un luogo famoso di New York',
    ],
  },
  { subject: 'Un mezzo di trasporto o un\'imbarcazione', sources: ['Un mezzo di trasporto', 'Un tipo di imbarcazione'] },
  {
    // The letter is the one the player types: "Messi" counts for M, "Lionel Messi" for L.
    subject: 'Un personaggio famoso (nome o cognome)',
    sources: [
      'Uno scienziato o un inventore famoso',
      'Un pittore famoso',
      'Un compositore di musica classica',
      'Uno scrittore o un poeta italiano',
      'Un regista famoso',
      'Un attore italiano',
      "Un'attrice italiana",
      'Un attore di Hollywood',
      "Un'attrice di Hollywood",
      'Un cantante o un gruppo italiano',
      'Un cantante o un gruppo pop straniero',
      'Un calciatore italiano',
      'Un calciatore straniero famoso',
      'Un tennista famoso',
      'Un filosofo',
      'Un personaggio storico italiano',
    ],
  },
  {
    subject: 'Un film, una serie TV o un libro',
    sources: [
      'Un film italiano famoso',
      'Un film horror',
      'Un film di fantascienza',
      'Un film vincitore dell\'Oscar al miglior film',
      'Una serie TV',
      'Un romanzo famoso',
      'Un libro per bambini o ragazzi',
      'Un film d\'animazione Disney o Pixar',
    ],
  },
  {
    subject: 'Uno Stato',
    sources: [
      "Uno Stato dell'Unione Europea",
      "Uno Stato europeo che non fa parte dell'Unione Europea",
      "Uno Stato dell'Africa",
      "Uno Stato dell'Asia",
      'Uno Stato del Sud America',
      "Uno Stato dell'Oceania",
      "Un Paese dell'America centrale o dei Caraibi",
    ],
  },
  {
    subject: 'Una cosa da bere',
    sources: [
      'Una bevanda analcolica',
      'Un cocktail',
      'Un vino italiano',
      'Un liquore o un superalcolico',
      'Un tipo di caffè',
      'Un tipo di tè o di tisana',
      'Una marca di birra',
    ],
  },
]

/** A letter question needs at least this many answers to be fun. */
export const MIN_LETTER_ANSWERS = 12

function initial(form: string): string {
  return tokenize(form).join(' ').charAt(0)
}

export function deriveLetterQuestions(written: readonly RawQuestion[]): RawQuestion[] {
  const byPrompt = new Map(written.map((raw) => [raw.q, raw]))
  const out: RawQuestion[] = []
  for (const group of LETTER_GROUPS) {
    // Every answer of the pool once, ranked by its tier in its own question, then by its place there.
    const pool: { forms: string[]; tier: Tier; order: number }[] = []
    const taken = new Set<string>()
    for (const source of group.sources) {
      const raw = byPrompt.get(source)
      if (!raw) continue
      TIERS.forEach((tier) =>
        raw[tier].forEach((entry, order) => {
          const forms = entry
            .split('/')
            .map((form) => form.trim())
            .filter((form) => form && !taken.has(makeKey(form).squashed))
          if (forms.length === 0) return
          forms.forEach((form) => taken.add(makeKey(form).squashed))
          pool.push({ forms, tier, order })
        }),
      )
    }
    pool.sort((a, b) => TIERS.indexOf(a.tier) - TIERS.indexOf(b.tier) || a.order - b.order)

    // Only the richest letter of each subject: many "… che inizia con la X" would feel all the same.
    let best: { letter: string; entries: string[] } | null = null
    for (const letter of 'abcdefghijklmnopqrstuvwxyz') {
      const entries = pool
        .map((answer) => answer.forms.filter((form) => initial(form) === letter))
        .filter((forms) => forms.length > 0)
        .map((forms) => forms.join('/'))
      if (entries.length >= MIN_LETTER_ANSWERS && entries.length > (best?.entries.length ?? 0)) best = { letter, entries }
    }
    if (best) out.push(gaussianTiers({ q: `${group.subject} che inizia con la ${best.letter.toUpperCase()}`, c: best.entries, n: [], r: [], e: [], t: [] }))
  }
  return out
}

export const derived: RawQuestion[] = deriveLetterQuestions(builtIn.questions)

/** Every question in the app: written, derived, then uploaded (which replaces one with the same text). */
export function mergeBank(custom: readonly RawQuestion[]): Question[] {
  const byId = new Map<string, Question>()
  for (const raw of [...builtIn.questions, ...derived, ...custom]) {
    const question = compile(raw)
    if (question.answers.length > 0) byId.set(question.id, question)
  }
  return [...byId.values()]
}

/** Adds uploaded questions to the stored ones, replacing those with the same text. */
export function mergeCustom(
  current: readonly RawQuestion[],
  incoming: readonly RawQuestion[],
): { custom: RawQuestion[]; added: number; replaced: number } {
  const byId = new Map(current.map((raw) => [questionId(raw.q), raw]))
  let added = 0
  let replaced = 0
  for (const raw of incoming) {
    const id = questionId(raw.q)
    if (byId.has(id)) replaced++
    else added++
    byId.set(id, raw)
  }
  return { custom: [...byId.values()], added, replaced }
}

/**
 * Questions of one family look alike ("Una città del Giappone", "Una città della Spagna"):
 * the family is the first word that is not an article, and every letter question is one family.
 */
const familyCache = new Map<string, string>()

export function family(prompt: string): string {
  let found = familyCache.get(prompt)
  if (found === undefined) {
    found = / che inizia con la \S+$/i.test(prompt) ? 'lettera' : (tokenize(prompt)[0] ?? prompt)
    familyCache.set(prompt, found)
  }
  return found
}

/**
 * The broad subject of a question, read from words in its text: the first rule that matches wins,
 * and what matches none is 'altro'. Topics are wider than families, so a game can move from
 * music to food to geography instead of drawing the subjects that simply have more questions.
 */
const TOPIC_RULES: ReadonlyArray<readonly [string, RegExp]> = [
  ['lettera', / che inizia con la \S+$/i],
  ['parole', /\bparol|\brima\b|in tutti i sensi|modo (per|di) dire|soprannom|abbreviazion|diminutiv|in un'altra lingua|\bnome inglese|proverbi|\bverbo|aggettiv|insulto|parolacc/i],
  ['giochi', /videogioc|\bgioc[ho]|giocattol|\bcarte\b|carta (da gioco|o un seme)|pokémon|minecraft|nintendo|playstation|lego|monopoly|super ?mario|picchiaduro|sparatutto|scacchi|cartone|cartoni|anime\b|manga|fumett|supereroe|x-men|disney|pixar/i],
  ['sport', /\bsport|calci|squadr|tennis|formula 1|\bf1\b|pilot|olimpi|ciclis|basket|\bnba\b|palestr|stadio|allenator|pugil|boxe|golf|\bvela\b|rugby|pallavolo|\bsci\b|sciator|campion|mondiali|champions|serie a|nuot|atlet|maratona|moto ?gp|ciclist|tour de|giro d'italia|padel|surf|skate|arti marziali|lotta|scherma|ippic|equitazion|portier|yoga|sciistic/i],
  ['musica', /canzon|cantant|\bband\b|music|strument|rapper|\brap\b|album|sanremo|lirica|\bopera\b|orchestr|chitarr|\bdisco\b|discotec|festival|\bdj\b|balli?\b|danza|ballerin/i],
  ['cibo', /piatt|cucin|\bcibo|frutt|verdur|\bdolc|\bpasta\b|formagg|\bvin[oi]\b|birr|cocktail|bevand|fatt[ao] con|gelat|\bpane\b|salum|spezi|ingredient|colazion|pizz|caffè|\btè\b|tisan|marmellat|antipast|\bcibi\b|liquor|aperitiv|merend|biscott|cioccolat|caramell|torta|ricett|sugo|condiment|\bolio\b|\bsalsa|zuppa|minestr|panino|panin|fast food|ristorant|pasticc|forno|mangia|\bpesce da|carne|uova|patat|pomodor|agrum|mela\b|mele\b|uva\b|peperoncin|legum|zucc|funghi|melanzan/i],
  ['animali', /animal|uccell|\bpesc[ei]\b|insett|\bcane\b|\bcani\b|gatt|razz|alber|fior[ei]|piant|squal|serpent|dinosaur|mammifer|rettil|cavall|farfall|ragn|\bape\b|pappagall|gallin|conigli|primat|felin|balen|delfin|bosco|foresta|natura/i],
  ['storia e cultura', /\bre\b|regin|imperator|storia|storic|guerr|antic|faraon|\bpapa\b|\bsant[oai]\b|filosof|scrittor|\blibr[oi]\b|romanz|poesi|poet|pittor|quadr[oi]|artist|scultur|scienzia|invenzion|inventat|mitolog|\bdi[oe]\b|\bdea\b|divinit|monument|muse[oi]|bibbi|promessi|divina commedia|rinasciment|risorgiment|medieval|dittator|president|politic|partit|costituzion|repubblic|ministero|elemento chimic|pianet|costellazion|scienz|-logia|\bosso\b|organo|ormon|malatti|teatr|commedia|shakespeare|fiab|favol|leggend|mitic|cavalier|faraon|egitt|romani|grec|battagli/i],
  ['film e tv', /\bfilm|serie|attor|attric|regist|programm|condutt|\btv\b|televis|cinema|saga|personaggio|reality|talent|netflix|sitcom|telefilm|soap|comic|youtub|influencer|famos[oa] (italian|nel mondo)/i],
  ['geografia', /città|\bstat[oi]\b|paes[ei]|capital|region|provinc|fium|\blag[oh]|\bmar[ei]\b|isol|montagn|\bmont[ei]\b|vulcan|confin|continent|nazion|quartier|luogo|luoghi|desert|ocean|spiagg|cascat|valle|golfo|penisol|contrad|sestier|riviera|costiera|lingua parlata|bandier|aeroport|stazion[ei] (ferroviaria )?famos|ponte famos|castello italian|chiesa o una cattedrale|catena montuosa|località|unione (europea|sovietica)/i],
  ['geografia', /tipic[oa] d(i|el|ella|ell'|egli|ei) [A-ZÀ-Ú]|famos[oa] di [A-ZÀ-Ú]/],
  ['marche e tecnologia', /\bmarc[ah]e?\b|marchi|\bapp\b|telefon|computer|social|internet|\bsito|tecnolog|console|\bauto\b|automobil|modell[oi] di|aziend|smartphone|\bia\b|intelligenza artificiale|cripto|instagram|tiktok|whatsapp|google|apple|amazon|logo|slogan|pubblicit|catena di|compagnia aerea|banca|radio|giornal/i],
]

const topicCache = new Map<string, string>()

export function topic(prompt: string): string {
  let found = topicCache.get(prompt)
  if (found === undefined) {
    found = TOPIC_RULES.find(([, rule]) => rule.test(prompt))?.[0] ?? 'altro'
    topicCache.set(prompt, found)
  }
  return found
}

/** How many of the last questions of a game keep their family away from the next one. */
const FAMILY_MEMORY = 4
/** How many of the last questions of a game keep their topic away from the next one. */
const TOPIC_MEMORY = 2
/** When questions come back, they are drawn from at least this share of the oldest ones. */
const OLD_SHARE = 0.25
const OLD_MIN = 40

/**
 * The next question of a game, which goes on until the house. Never one already asked in this
 * game; never-played questions first. A topic is drawn first and then a question inside it, so
 * every subject has its turn: a topic weighs the square root of its questions, and less each time
 * the game has already had it. None of the same family as the last few questions, and none of
 * the same topic as the last two, as long as something else is left. When the new ones are over
 * and `repeat` is on, the ones played longest ago come back; with `repeat` off the result is null.
 */
export function pickNext(
  bank: readonly Question[],
  seen: Readonly<Record<string, number>>,
  asked: readonly Question[],
  repeat = true,
  random: () => number = Math.random,
): Question | null {
  const askedIds = new Set(asked.map((question) => question.id))
  const recentFamilies = new Set(asked.slice(-FAMILY_MEMORY).map((question) => family(question.prompt)))
  const recentTopics = new Set(asked.slice(-TOPIC_MEMORY).map((question) => topic(question.prompt)))
  const topicsSoFar = new Map<string, number>()
  for (const question of asked) {
    const name = topic(question.prompt)
    topicsSoFar.set(name, (topicsSoFar.get(name) ?? 0) + 1)
  }

  const choose = (from: readonly Question[]): Question | null => {
    const otherFamily = from.filter((question) => !recentFamilies.has(family(question.prompt)))
    const otherTopic = otherFamily.filter((question) => !recentTopics.has(topic(question.prompt)))
    const pool = otherTopic.length > 0 ? otherTopic : otherFamily.length > 0 ? otherFamily : from
    if (pool.length === 0) return null
    const groups = new Map<string, Question[]>()
    for (const question of pool) {
      const name = topic(question.prompt)
      const group = groups.get(name)
      if (group) group.push(question)
      else groups.set(name, [question])
    }
    const entries = [...groups.values()]
    const weights = entries.map(
      (group) => Math.sqrt(group.length) / (1 + (topicsSoFar.get(topic(group[0]!.prompt)) ?? 0)),
    )
    let left = random() * weights.reduce((sum, weight) => sum + weight, 0)
    let chosen = entries[entries.length - 1]!
    for (let i = 0; i < entries.length; i++) {
      left -= weights[i]!
      if (left < 0) {
        chosen = entries[i]!
        break
      }
    }
    return chosen[Math.floor(random() * chosen.length)] ?? null
  }

  const fresh = bank.filter((question) => seen[question.id] === undefined && !askedIds.has(question.id))
  if (fresh.length > 0) return choose(fresh)
  if (!repeat) return null
  // The oldest quarter (ties included: a whole game is saved at once), so the order still feels
  // random and the questions that come first in the files are not favoured.
  const old = bank
    .filter((question) => !askedIds.has(question.id))
    .sort((a, b) => (seen[a.id] ?? 0) - (seen[b.id] ?? 0))
  if (old.length === 0) return null
  const size = Math.min(old.length, Math.max(OLD_MIN, Math.ceil(old.length * OLD_SHARE)))
  const cutoff = seen[old[size - 1]!.id] ?? 0
  return choose(old.filter((question) => (seen[question.id] ?? 0) <= cutoff))
}

export function countFresh(bank: readonly Question[], seen: Readonly<Record<string, number>>): number {
  return bank.filter((question) => seen[question.id] === undefined).length
}
