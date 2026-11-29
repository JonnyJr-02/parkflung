import type { Tier } from './tiers'

export interface AnswerKey {
  /** Normalised tokens joined without spaces: "Spider-Man" → "spiderman". */
  squashed: string
  /** Same, with each token reduced to its stem, so singular and plural meet. */
  stemmed: string
  stems: string[]
  /** The stems without the little words ("di", "della", "e"…), in order: "frutto della passione" → frutt, passion. */
  words: string[]
  /** The same words sorted, so that "Pisa torre" and "Torre di Pisa" meet. */
  loose: string
}

export interface Answer {
  /** How the answer is shown to the player. */
  label: string
  tier: Tier
  /** One key for the label and one for each accepted alternative spelling. */
  keys: AnswerKey[]
}

const ARTICLES = new Set(['il', 'lo', 'la', 'i', 'gli', 'le', 'l', 'un', 'uno', 'una'])

/** Lower case, no accents, no punctuation, no articles. */
export function tokenize(text: string): string[] {
  const plain = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' e ')
    // "C++" and "C#" must not collapse into "C".
    .replace(/[+]/g, ' plus ')
    .replace(/#/g, ' sharp ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
  const all = plain ? plain.split(' ') : []
  const kept = all.filter((token) => !ARTICLES.has(token))
  return kept.length > 0 ? kept : all
}

/** Italian light stemming: drops the final vowels so "banana"/"banane" and "oca"/"oche" share a stem. */
export function stem(token: string): string {
  let out = token
  for (let i = 0; i < 2 && out.length > 2 && /[aeio]$/.test(out); i++) out = out.slice(0, -1)
  if (out.length > 2 && /[cg]h$/.test(out)) out = out.slice(0, -1)
  return out
}

/** Little words that do not change an answer: "frutto passione" is "frutto della passione". */
const FILLERS = new Set([
  'di', 'del', 'dello', 'della', 'dell', 'dei', 'degli', 'delle', 'd',
  'da', 'dal', 'dallo', 'dalla', 'dall', 'dai', 'dagli', 'dalle',
  'a', 'ad', 'al', 'allo', 'alla', 'all', 'ai', 'agli', 'alle',
  'in', 'nel', 'nello', 'nella', 'nell', 'nei', 'negli', 'nelle',
  'con', 'col', 'coi', 'su', 'sul', 'sullo', 'sulla', 'sull', 'sui', 'sugli', 'sulle',
  'per', 'tra', 'fra', 'e', 'ed', 'o', 'the', 'of', 'and',
])

export function makeKey(text: string): AnswerKey {
  const tokens = tokenize(text)
  const stems = tokens.map(stem)
  const content = stems.filter((_, index) => !FILLERS.has(tokens[index]!))
  const words = content.length > 0 ? content : stems
  return { squashed: tokens.join(''), stemmed: stems.join(''), stems, words, loose: [...words].sort().join(' ') }
}

/** The same answer without the words in brackets, which only explain it: "Ade (Hercules)" → "Ade". */
export function withoutBrackets(text: string): string {
  return text.replace(/\s*\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim()
}

/** Optimal string alignment distance: insertions, deletions, substitutions and swapped neighbours. */
export function editDistance(a: string, b: string): number {
  if (a === b) return 0
  const rows = a.length + 1
  const cols = b.length + 1
  const d: number[][] = Array.from({ length: rows }, (_, i) => {
    const row = new Array<number>(cols).fill(0)
    row[0] = i
    return row
  })
  for (let j = 0; j < cols; j++) d[0]![j] = j
  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      let best = Math.min(d[i - 1]![j]! + 1, d[i]![j - 1]! + 1, d[i - 1]![j - 1]! + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        best = Math.min(best, d[i - 2]![j - 2]! + 1)
      }
      d[i]![j] = best
    }
  }
  return d[rows - 1]![cols - 1]!
}

/** How many typos we forgive, by word length. Three letters or fewer must be exact. */
function allowedTypos(length: number): number {
  if (length <= 3) return 0
  if (length <= 5) return 1
  if (length <= 9) return 2
  return 3
}

export type MatchResult =
  /** Same answer, give or take accents, articles, spaces and singular/plural: accept at once. */
  | { kind: 'exact'; answer: Answer }
  /** Close enough to ask "did you mean…?" before sending: a typo, or the answer plus extra words. */
  | { kind: 'suggest'; answer: Answer }
  /**
   * Too vague: only words of the question or words many answers share ("aeroporto"), or a part of
   * an answer without its name ("Roma" for "aeroporto di Roma Fiumicino"). Nothing is shown or
   * scored: the player is asked to say which one.
   */
  | { kind: 'vague' }
  | { kind: 'miss' }

function isSubset(small: string[], big: string[]): boolean {
  return small.length > 0 && small.length < big.length && small.every((token) => big.includes(token))
}

/**
 * The words that say nothing on their own in this question: the words of the question itself
 * ("aeroporto" in «Un aeroporto italiano») and the words two or more answers share ("Roma" in
 * «aeroporto di Roma Fiumicino» and «Roma Ciampino»). As stems, like the answers' words.
 */
export function genericWords(prompt: string, answers: readonly Answer[]): Set<string> {
  const generic = new Set(makeKey(prompt).words)
  const seen = new Map<string, number>()
  for (const answer of answers) {
    const words = new Set(answer.keys.flatMap((key) => key.words))
    for (const word of words) seen.set(word, (seen.get(word) ?? 0) + 1)
  }
  for (const [word, count] of seen) if (count >= 2) generic.add(word)
  return generic
}

/**
 * Whether the typed words are enough for this answer, without adding a word the player did not
 * write: they must hold a word of the answer that is not generic, and either its name (the last
 * word: "Fiumicino", "Montalbano") or everything else but generic words. "Roma" is not enough for
 * «aeroporto di Roma Fiumicino»; "Fiumicino" is.
 */
function enough(key: AnswerKey, covered: readonly string[], generic: Set<string>): boolean {
  const own = covered.filter((word) => key.words.includes(word))
  if (!own.some((word) => !generic.has(word))) return false
  const name = key.words[key.words.length - 1]!
  if (own.includes(name)) return true
  return key.words.every((word) => own.includes(word) || generic.has(word))
}

export function matchAnswer(input: string, answers: readonly Answer[], prompt = ''): MatchResult {
  const typed = makeKey(input)
  if (!typed.squashed) return { kind: 'miss' }

  for (const answer of answers) {
    if (answer.keys.some((key) => key.squashed === typed.squashed)) return { kind: 'exact', answer }
  }

  const sameStem = answers.filter((answer) => answer.keys.some((key) => key.stemmed === typed.stemmed))
  if (sameStem.length === 1) return { kind: 'exact', answer: sameStem[0]! }
  if (sameStem.length > 1) return { kind: 'suggest', answer: sameStem[0]! }

  // The same words, give or take the little ones and the order: "frutto passione", "Pisa torre".
  const sameWords = answers.filter((answer) => answer.keys.some((key) => key.loose === typed.loose))
  if (sameWords.length === 1) return { kind: 'exact', answer: sameWords[0]! }
  if (sameWords.length > 1) return { kind: 'suggest', answer: sameWords[0]! }

  const generic = genericWords(prompt, answers)
  // Only words of the question or words many answers share: say which one, give nothing away.
  if (typed.words.every((word) => generic.has(word))) return { kind: 'vague' }
  let vague = false

  // A part of the answer ("Vinci" for "Leonardo da Vinci") counts only when it is enough on its own
  // (see `enough`), and only for one answer: never a word the player did not write. The answer plus
  // extra words ("torta della nonna" for "torta") is asked. Whole words come before typos: "torre"
  // is a part of "Torre Eiffel" more than a typo of "torta".
  const parts = new Set<Answer>()
  let extra: { answer: Answer; gap: number } | undefined
  for (const answer of answers) {
    for (const key of answer.keys) {
      const typedInside = isSubset(typed.stems, key.stems) && typed.stemmed.length >= 4
      const keyInside = isSubset(key.stems, typed.stems) && key.stemmed.length >= 4
      if (typedInside) {
        if (enough(key, typed.stems, generic)) parts.add(answer)
        else vague = true
      } else if (keyInside) {
        const gap = Math.abs(key.squashed.length - typed.squashed.length)
        if (!extra || gap < extra.gap) extra = { answer, gap }
      }
    }
  }
  if (parts.size === 1) return { kind: 'exact', answer: [...parts][0]! }
  if (parts.size > 1) return { kind: 'vague' }
  if (extra) return { kind: 'suggest', answer: extra.answer }

  let best: { answer: Answer; distance: number } | undefined
  for (const answer of answers) {
    for (const key of answer.keys) {
      const limit = allowedTypos(Math.max(key.squashed.length, typed.squashed.length))
      if (limit === 0 || Math.abs(key.squashed.length - typed.squashed.length) > limit) continue
      const distance = Math.min(
        editDistance(typed.squashed, key.squashed),
        editDistance(typed.stemmed, key.stemmed),
      )
      if (distance <= limit && (!best || distance < best.distance)) best = { answer, distance }
    }
  }
  if (best) return { kind: 'suggest', answer: best.answer }

  // The words of the answer with a typo: "montalbamo" for "Il commissario Montalbano". The same
  // rule as above: the typed words, once corrected, must be enough for the answer on their own.
  const typedWords = typed.words.filter((word) => word.length >= 4)
  let close: { answer: Answer; typos: number } | undefined
  if (typedWords.length > 0) {
    for (const answer of answers) {
      for (const key of answer.keys) {
        let typos = 0
        const covered: string[] = []
        const all = typedWords.every((word) => {
          const best = Math.min(...key.words.map((other) => editDistance(word, other)))
          const other = key.words.find((candidate) => editDistance(word, candidate) === best) ?? ''
          if (best > allowedTypos(Math.max(word.length, other.length))) return false
          typos += best
          covered.push(other)
          return true
        })
        if (!all) continue
        if (!enough(key, covered, generic)) {
          vague = true
          continue
        }
        if (!close || typos < close.typos) close = { answer, typos }
      }
    }
  }
  if (close) return { kind: 'suggest', answer: close.answer }

  return vague ? { kind: 'vague' } : { kind: 'miss' }
}
