import { describe, expect, it } from 'vitest'
import { builtIn, derived, family, LETTER_GROUPS, MIN_LETTER_ANSWERS, mergeBank, mergeCustom, pickNext, topic } from './bank'
import { editDistance, matchAnswer, stem, tokenize } from './match'
import { compile, parseJson, parseText, parseUpload, type Question, type RawQuestion } from './parse'
import { maxQuestions, stepOf, stopsFor, SWAPS, TIERS } from './tiers'
import { isUnlocked, nextWorld, WORLDS } from './worlds'

const fruit: RawQuestion = {
  q: 'Un frutto',
  c: ['mela', 'banana'],
  n: ['anguria/cocomero', 'kiwi'],
  r: ['melograno/melagrana'],
  e: ['frutto della passione/maracuja'],
  t: ["fico d'India", 'Spider-Man'],
}
const answers = compile(fruit).answers

function label(input: string): string {
  const result = matchAnswer(input, answers, fruit.q)
  return result.kind === 'miss' || result.kind === 'vague' ? result.kind : `${result.kind}:${result.answer.label}`
}

describe('normalising', () => {
  it('drops case, accents, punctuation and articles', () => {
    expect(tokenize("  L'Árancia  ")).toEqual(['arancia'])
    expect(tokenize('Il Signore degli Anelli')).toEqual(['signore', 'degli', 'anelli'])
    expect(tokenize('La')).toEqual(['la'])
  })

  it('stems singular and plural to the same thing', () => {
    expect(stem('banane')).toBe(stem('banana'))
    expect(stem('oche')).toBe(stem('oca'))
    expect(stem('arance')).toBe(stem('arancia'))
    expect(stem('amici')).toBe(stem('amico'))
  })

  it('counts a swap as one typo', () => {
    expect(editDistance('banana', 'banaan')).toBe(1)
    expect(editDistance('kiwi', 'kiwi')).toBe(0)
  })
})

describe('matching an answer', () => {
  it('accepts the same answer written differently', () => {
    expect(label('MELA')).toBe('exact:mela')
    expect(label('le banane')).toBe('exact:banana')
    expect(label('cocomero')).toBe('exact:anguria')
    expect(label('spiderman')).toBe('exact:Spider-Man')
    expect(label('fico d india')).toBe("exact:fico d'India")
    expect(label('fichi d’India')).toBe("exact:fico d'India")
    expect(label('frutto passione')).toBe('exact:frutto della passione')
  })

  it('asks before accepting a near miss', () => {
    expect(label('bannana')).toBe('suggest:banana')
    expect(label('melogrno')).toBe('suggest:melograno')
    expect(label('maracuia')).toBe('suggest:frutto della passione')
  })

  it('accepts an answer without its brackets or with words more or less', () => {
    const famous = compile({
      q: 'Un personaggio famoso',
      c: ['Il commissario Montalbano', 'Ade (Hercules)'],
      n: ['Argo (cane di Ulisse)', 'Lago di Garda'],
      r: ['Pizza margherita'],
      e: ['torta'],
      t: ['Torre di Pisa', 'Torre Eiffel'],
    }).answers
    const said = (input: string) => {
      const result = matchAnswer(input, famous)
      return result.kind === 'miss' || result.kind === 'vague' ? result.kind : `${result.kind}:${result.answer.label}`
    }
    expect(said('Ade')).toBe('exact:Ade (Hercules)')
    expect(said('argo')).toBe('exact:Argo (cane di Ulisse)')
    expect(said('Montalbano')).toBe('exact:Il commissario Montalbano')
    expect(said('garda')).toBe('exact:Lago di Garda')
    expect(said('Pisa torre')).toBe('exact:Torre di Pisa')
    expect(said('torta della nonna')).toBe('suggest:torta')
    expect(said('margherita')).toBe('exact:Pizza margherita')
    // A part without the name is too vague: no word is added for the player.
    expect(said('pizza')).toBe('vague')
    expect(said('torre')).toBe('vague')
    expect(said('montalbamo')).toBe('suggest:Il commissario Montalbano')
  })

  it('never adds a word the player did not write', () => {
    const airports = compile({
      q: 'Un aeroporto italiano',
      c: ['aeroporto di Roma Fiumicino', 'aeroporto di Milano Malpensa'],
      n: ['Roma Ciampino', 'Bergamo Orio al Serio'],
      r: ['Palermo Punta Raisi/Punta Raisi'],
      e: ['Il commissario Montalbano'],
      t: ['Leonardo da Vinci'],
    })
    const said = (input: string) => {
      const result = matchAnswer(input, airports.answers, airports.prompt)
      return result.kind === 'miss' || result.kind === 'vague' ? result.kind : `${result.kind}:${result.answer.label}`
    }
    // Only words of the question, or shared by many answers: say which one.
    expect(said('aeroporto')).toBe('vague')
    expect(said('aeroporti italiani')).toBe('vague')
    expect(said('Roma')).toBe('vague')
    expect(said('aereoporto')).toBe('vague')
    // The name is enough, the generic words can be left out.
    expect(said('Fiumicino')).toBe('exact:aeroporto di Roma Fiumicino')
    expect(said('roma fiumicino')).toBe('exact:aeroporto di Roma Fiumicino')
    expect(said('Malpensa')).toBe('exact:aeroporto di Milano Malpensa')
    expect(said('Ciampino')).toBe('exact:Roma Ciampino')
    expect(said('Orio al Serio')).toBe('exact:Bergamo Orio al Serio')
    expect(said('Montalbano')).toBe('exact:Il commissario Montalbano')
    expect(said('da Vinci')).toBe('exact:Leonardo da Vinci')
    // A typo is corrected: only what was written.
    expect(said('Fiumicno')).toBe('suggest:aeroporto di Roma Fiumicino')
    expect(said('malpenza')).toBe('suggest:aeroporto di Milano Malpensa')
    expect(said('aeroporto di Roma Fiumicno')).toBe('suggest:aeroporto di Roma Fiumicino')
    // A part without the name is too vague.
    expect(said('Leonardo')).toBe('vague')
    expect(said('Bergamo')).toBe('vague')
    expect(said('commissario')).toBe('vague')
    // Nothing to do with any answer.
    expect(said('Heathrow')).toBe('miss')
  })

  it('misses what is not in the list', () => {
    expect(label('sedia')).toBe('miss')
    expect(label('   ')).toBe('miss')
    expect(label('me')).toBe('miss')
  })
})

describe('reading question files', () => {
  it('reads the text format and reports bad lines', () => {
    const { questions, problems } = parseText(
      ['# commento', 'Un colore :: rosso, blu :: verde :: viola :: indaco :: ocra', 'riga rotta :: a'].join('\n'),
    )
    expect(questions).toHaveLength(1)
    expect(questions[0]).toMatchObject({ q: 'Un colore', c: ['rosso', 'blu'], t: ['ocra'] })
    expect(problems).toHaveLength(1)
  })

  it('reads JSON with short or long names', () => {
    const long = parseJson({
      domande: [{ domanda: 'Un colore', risposte: { comune: ['rosso'], nonComune: ['verde'], top: ['ocra'] } }],
    })
    expect(long.questions[0]).toMatchObject({ q: 'Un colore', c: ['rosso'], n: ['verde'], r: [], t: ['ocra'] })
    const short = parseUpload('[{"q":"Un colore","c":["rosso"]},{"q":"","c":["x"]},{"q":"Vuota"}]')
    expect(short.questions).toHaveLength(1)
    expect(short.problems).toHaveLength(2)
    expect(parseUpload('{ non json').questions).toHaveLength(0)
  })

  it('keeps the commonest tier of a repeated answer', () => {
    const question = compile({ q: 'x', c: ['mela'], n: ['Mela', 'pera'], r: [], e: [], t: [] })
    expect(question.answers.map((answer) => `${answer.tier}:${answer.label}`)).toEqual(['c:mela', 'n:pera'])
  })
})

describe('choosing questions', () => {
  const bank = Array.from({ length: 8 }, (_, i) => compile({ ...fruit, q: `Domanda ${i}` }))

  it('prefers questions never played, and never repeats one in the same game', () => {
    const seen = Object.fromEntries(bank.slice(0, 3).map((question, i) => [question.id, i + 1]))
    const asked = [bank[3]!, bank[4]!]
    for (let run = 0; run < 30; run++) {
      const next = pickNext(bank, seen, asked)!
      expect(seen[next.id]).toBeUndefined()
      expect(asked.map((question) => question.id)).not.toContain(next.id)
    }
  })

  it('brings back the ones played longest ago when the new ones are over', () => {
    const seen = Object.fromEntries(bank.map((question, i) => [question.id, i + 1]))
    const next = pickNext(bank, seen, [bank[0]!])!
    expect(next.id).not.toBe(bank[0]!.id)
  })

  it('stops when repeating is off and no new question is left', () => {
    const seen = Object.fromEntries(bank.map((question, i) => [question.id, i + 1]))
    expect(pickNext(bank, seen, [], false)).toBeNull()
  })

  it('keeps look-alike questions apart', () => {
    expect(family('Una città del Giappone')).toBe(family("Una città dell'Austria"))
    expect(family('Un piatto della cucina cinese')).toBe(family('Un piatto tipico della cucina romana'))
    expect(family('Un animale che inizia con la C')).toBe(family('Una marca che inizia con la B'))
    expect(family('Un frutto')).not.toBe(family('Un fiore'))
    const prompts = ['Una città del Giappone', 'Una città della Spagna', 'Una città del Brasile', 'Un frutto', 'Un fiore', 'Un colore', 'Un mestiere']
    const mixed = prompts.map((q) => compile({ ...fruit, q }))
    for (let run = 0; run < 30; run++) {
      const next = pickNext(mixed, {}, [mixed[0]!])!
      expect(family(next.prompt)).not.toBe(family(mixed[0]!.prompt))
    }
  })

  it('sorts questions into broad topics', () => {
    expect(topic('Una canzone di Vasco Rossi')).toBe('musica')
    expect(topic('Una città del Giappone')).toBe('geografia')
    expect(topic('Uno Stato dove si parla spagnolo')).toBe('geografia')
    expect(topic('Un piatto tipico della cucina romana')).toBe('cibo')
    expect(topic('Un animale che inizia con la C')).toBe('lettera')
    expect(topic('Un elettrodomestico')).toBe('altro')
  })

  it('moves from topic to topic and gives each its turn', () => {
    const real = mergeBank([])
    let state = 7
    const random = () => {
      state = (state * 1103515245 + 12345) % 2147483648
      return state / 2147483648
    }
    const shares: Record<string, number> = {}
    let total = 0
    for (let game = 0; game < 40; game++) {
      const asked: Question[] = []
      for (let turn = 0; turn < 20; turn++) {
        const next = pickNext(real, {}, asked, true, random)!
        if (asked.length > 0) expect(topic(next.prompt)).not.toBe(topic(asked[asked.length - 1]!.prompt))
        asked.push(next)
        shares[topic(next.prompt)] = (shares[topic(next.prompt)] ?? 0) + 1
        total++
      }
    }
    const topics = new Set(real.map((question) => topic(question.prompt)))
    for (const name of topics) expect(shares[name] ?? 0).toBeGreaterThan(0)
    for (const name of topics) expect((shares[name] ?? 0) / total).toBeLessThan(0.25)
  })

  it('brings old questions back from anywhere in the bank, not only the first ones', () => {
    const real = mergeBank([])
    const seen = Object.fromEntries(real.map((question) => [question.id, 1]))
    const index = new Map(real.map((question, i) => [question.id, i]))
    const picked = Array.from({ length: 100 }, () => index.get(pickNext(real, seen, [])!.id)!)
    expect(picked.some((i) => i > real.length / 2)).toBe(true)
  })

  it('replaces an uploaded question with the same text', () => {
    const merged = mergeCustom([fruit], [{ ...fruit, c: ['pera'] }, { ...fruit, q: 'Altro' }])
    expect(merged).toMatchObject({ added: 1, replaced: 1 })
    expect(merged.custom).toHaveLength(2)
  })
})

describe('built-in questions', () => {
  const bank = mergeBank([])

  it('parse without problems and have unique texts', () => {
    expect(builtIn.problems).toEqual([])
    expect(bank.length).toBe(builtIn.questions.length + derived.length)
  })

  it('have answers in every tier, none listed twice', () => {
    const issues: string[] = []
    for (const raw of [...builtIn.questions, ...derived]) {
      const question = compile(raw)
      for (const tier of TIERS) if (raw[tier].length === 0) issues.push(`${raw.q}: nessuna risposta ${tier}`)
      const written = TIERS.reduce((sum, tier) => sum + raw[tier].length, 0)
      if (written !== question.answers.length) issues.push(`${raw.q}: una risposta è ripetuta`)
    }
    expect(issues).toEqual([])
  })

  it('name only questions that exist as letter sources', () => {
    const prompts = new Set(builtIn.questions.map((raw) => raw.q))
    const missing = LETTER_GROUPS.flatMap((group) => group.sources.filter((source) => !prompts.has(source)))
    expect(missing).toEqual([])
  })

  it('build letter questions that keep the letter and the order of rarity', () => {
    const subjects = derived.map((raw) => raw.q.replace(/ che inizia con la \S+$/, ''))
    expect(new Set(subjects).size).toBe(subjects.length)
    expect(derived.length).toBeLessThanOrEqual(LETTER_GROUPS.length)
    for (const raw of derived) {
      const letter = raw.q.slice(-1).toLowerCase()
      const answers = TIERS.flatMap((tier) => raw[tier])
      expect(answers.length).toBeGreaterThanOrEqual(MIN_LETTER_ANSWERS)
      for (const answer of answers) for (const form of answer.split('/')) expect(tokenize(form).join(' ')[0]).toBe(letter)
    }
  })

  it('have as many comune as non comune answers, and as many raro as esclusivo', () => {
    for (const raw of [...builtIn.questions, ...derived]) {
      expect([raw.q, raw.n.length]).toEqual([raw.q, raw.c.length])
      expect([raw.q, raw.e.length]).toEqual([raw.q, raw.r.length])
    }
  })

  it('reach the target size', () => {
    expect(bank.length).toBeGreaterThanOrEqual(1500)
  })
})

describe('suspense', () => {
  it('lasts longer the rarer the answer', async () => {
    const { revealMs } = await import('../components/RarityMeter')
    const times = (['miss', 'c', 'n', 'r', 'e', 't'] as const).map(revealMs)
    for (let i = 1; i < times.length; i++) expect(times[i]).toBeGreaterThan(times[i - 1]!)
    expect(times[0]).toBeGreaterThan(5000)
    expect(times[5]).toBeGreaterThan(9000)
  })

  it('goes up as often as it falls back, a miss included', async () => {
    const { pushesOn } = await import('../components/RarityMeter')
    for (const outcome of ['miss', 'c', 'n', 'r', 'e'] as const) {
      expect(pushesOn(outcome, () => 0.2)).toBe(true)
      expect(pushesOn(outcome, () => 0.7)).toBe(false)
    }
    expect(pushesOn('t', () => 0.99)).toBe(true)
    let seed = 7
    const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    const ups = Array.from({ length: 2000 }, () => pushesOn('miss', random)).filter(Boolean).length
    expect(ups / 2000).toBeGreaterThan(0.45)
    expect(ups / 2000).toBeLessThan(0.55)
  })
})

describe('sound', () => {
  it('tunes notes and slows the wheel clicks down to a stop', async () => {
    const { midi, wheelTickTimes } = await import('./sound')
    expect(midi(69)).toBe(440)
    expect(Math.round(midi(60))).toBe(262)
    const ticks = wheelTickTimes(2500, 5.2)
    expect(ticks.length).toBe(Math.floor(2500 / 72))
    for (let i = 1; i < ticks.length; i++) expect(ticks[i]!).toBeGreaterThan(ticks[i - 1]!)
    // Fast at first, slow at the end.
    expect(ticks[1]! - ticks[0]!).toBeLessThan(ticks[ticks.length - 1]! - ticks[ticks.length - 2]!)
    expect(ticks[ticks.length - 1]!).toBeLessThanOrEqual(5.2)
  })
})

describe('gaussian tiers', () => {
  it('gives comune and non comune the same number of answers, and raro and esclusivo too', async () => {
    const { gaussianSizes } = await import('./bank')
    expect(gaussianSizes(40)).toEqual([10, 10, 8, 8, 4])
    expect(gaussianSizes(100)).toEqual([22, 22, 24, 24, 8])
    expect(gaussianSizes(8)).toEqual([2, 2, 1, 1, 2])
    for (let n = 5; n <= 400; n++) {
      const [c, nc, r, e, t] = gaussianSizes(n) as [number, number, number, number, number]
      expect(c + nc + r + e + t).toBe(n)
      expect(Math.min(c, nc, r, e, t)).toBeGreaterThanOrEqual(1)
      expect(nc).toBe(c)
      expect(e).toBe(r)
      if (n >= 20) expect(t).toBeLessThanOrEqual(r)
    }
  })

  it('keeps the order of the answers', async () => {
    const { gaussianTiers } = await import('./bank')
    const answers = Array.from({ length: 20 }, (_, i) => `a${i}`)
    const cut = gaussianTiers({ q: 'x', c: answers.slice(0, 2), n: answers.slice(2, 5), r: answers.slice(5, 9), e: answers.slice(9, 14), t: answers.slice(14) })
    expect([...cut.c, ...cut.n, ...cut.r, ...cut.e, ...cut.t]).toEqual(answers)
    expect(cut.c).toEqual(answers.slice(0, 5))
    expect(cut.n).toEqual(answers.slice(5, 10))
    expect(cut.r).toEqual(answers.slice(10, 14))
    expect(cut.e).toEqual(answers.slice(14, 18))
    expect(cut.t).toEqual(['a18', 'a19'])
  })
})

describe('timer', () => {
  it('turns from green to yellow, orange and red as time runs out', async () => {
    const { timerLevel } = await import('./timer')
    expect([60, 31, 30, 19, 18, 10, 9, 0].map((s) => timerLevel(s * 1000, 60_000))).toEqual([
      'green',
      'green',
      'yellow',
      'yellow',
      'orange',
      'orange',
      'red',
      'red',
    ])
  })

  it('shows minutes and seconds, rounded up', async () => {
    const { formatClock, timerLabel, TIMER_CHOICES } = await import('./timer')
    expect(formatClock(300_000)).toBe('5:00')
    expect(formatClock(59_001)).toBe('1:00')
    expect(formatClock(4_200)).toBe('0:05')
    expect(formatClock(0)).toBe('0:00')
    expect(TIMER_CHOICES.map(timerLabel)).toEqual(['15 s', '30 s', '45 s', '60 s'])
  })
})

describe('the five worlds', () => {
  it('go from the Parcheggio to the Decanter, longer and longer, five steps each', () => {
    expect(WORLDS.map((world) => world.id)).toEqual(['parcheggio', 'tigros', 'casa', 'varigotti', 'decanter'])
    expect(WORLDS.map((world) => world.target)).toEqual([500, 750, 1000, 1250, 1500])
    for (const world of WORLDS) {
      expect(world.steps).toHaveLength(5)
      expect(world.arrival.title.length).toBeGreaterThan(0)
    }
    expect(WORLDS[0]!.steps.map((step) => step.name)).toEqual(['Sobri', "Un po' fatti", 'Decisamente fatti', 'Fattissimi', 'Jo sta male'])
    expect(WORLDS[4]!.steps.map((step) => step.name)).toEqual(['Sobri', 'Sbrillo', 'Birillo', 'Ubriachi', '💀'])
    expect(WORLDS.find((world) => world.id === 'varigotti')!.arrival.title).toContain('casa di Ale a Varigotti')
  })

  it('change step every fifth of the trail', () => {
    expect(stopsFor(500)).toEqual([100, 200, 300, 400])
    expect(stopsFor(1500)).toEqual([300, 600, 900, 1200])
    expect([0, 99, 100, 299, 300, 1199, 1200, 1500].map((score) => stepOf(score, 1500))).toEqual([0, 0, 0, 0, 1, 3, 4, 4])
  })

  it('have one question every 25 points, a quarter fewer without hardcore, and 5 swaps', () => {
    expect(WORLDS.map((world) => maxQuestions(world.target))).toEqual([20, 30, 40, 50, 60])
    expect(WORLDS.map((world) => maxQuestions(world.target, false))).toEqual([15, 23, 30, 38, 45])
    expect(SWAPS).toBe(5)
  })

  it('open one after the other', () => {
    expect(WORLDS.map((world) => isUnlocked(world.id, []))).toEqual([true, false, false, false, false])
    expect(isUnlocked('tigros', ['parcheggio'])).toBe(true)
    expect(isUnlocked('casa', ['parcheggio'])).toBe(false)
    expect(nextWorld('parcheggio')?.id).toBe('tigros')
    expect(nextWorld('decanter')).toBeUndefined()
  })

  it('put their "?" squares where asked, the later ones not to be skipped', () => {
    const spots = Object.fromEntries(WORLDS.map((world) => [world.id, world.spots.map((spot) => `${spot.at}:${spot.wheel}:${spot.forced}`)]))
    expect(spots).toEqual({
      parcheggio: ['250:classic:false'],
      tigros: ['375:classic:false'],
      casa: ['250:classic:false', '750:malus:true'],
      varigotti: ['250:classic:false', '750:malus:true'],
      decanter: ['500:malus-gold:true', '1000:malus-diamond:true'],
    })
  })

  it('spin wheels that move the arrival, change the questions or give a card', async () => {
    const { PRIZE_INFO, rulesFor, spinPrize, WHEELS } = await import('./surprise')
    const kinds = (wheel: keyof typeof WHEELS) => WHEELS[wheel].map((prize) => PRIZE_INFO[prize].kind).sort()
    expect(kinds('classic')).toEqual(['bonus', 'bonus', 'gold', 'malus', 'malus'])
    expect(kinds('malus')).toEqual(['malus', 'malus', 'malus', 'malus'])
    expect(kinds('malus-gold')).toEqual(['gold', 'malus', 'malus', 'malus', 'malus'])
    expect(kinds('malus-diamond')).toEqual(['diamond', 'malus', 'malus', 'malus', 'malus'])
    expect(rulesFor(500)).toEqual({ goal: 500, limit: 20, card: false, diamond: false })
    expect(rulesFor(500, { 0: null })).toEqual({ goal: 500, limit: 20, card: false, diamond: false })
    expect(rulesFor(1000, { 0: 'goal-down', 1: 'goal-up-200' }).goal).toBe(1100)
    expect(rulesFor(1500, { 0: 'questions-down-5', 1: 'questions-down' }, false).limit).toBe(37)
    expect(rulesFor(1500, { 0: 'card', 1: 'diamond' })).toMatchObject({ card: true, diamond: true })
    // Each slice is as likely as the others.
    const counts = new Map<string, number>()
    for (let i = 0; i < 1000; i++) {
      const prize = spinPrize('malus', () => i / 1000)
      counts.set(prize, (counts.get(prize) ?? 0) + 1)
    }
    expect([...counts.values()]).toEqual([250, 250, 250, 250])
  })

  it('count double points with the Carta Diamante', async () => {
    const { pointsOf, scoreOf } = await import('../components/Game')
    expect(pointsOf({ outcome: 'r' })).toBe(50)
    expect(pointsOf({ outcome: 'r', double: true })).toBe(100)
    expect(scoreOf([{ outcome: 't' }, { outcome: 'c', double: true }, { outcome: 'miss', double: true }])).toBe(120)
  })

  it('have a tune each', async () => {
    const { TUNES } = await import('./sound')
    for (const world of WORLDS) {
      const tune = TUNES[world.id]
      const beats = tune.melody.reduce((sum, [, length]) => sum + length, 0)
      expect(beats).toBe(tune.roots.length * tune.beatsPerBar)
      const song = TUNES.credits
      expect(song.melody.reduce((sum, [, length]) => sum + length, 0)).toBe(song.roots.length * song.beatsPerBar)
    }
  })
})

describe('tall screens', () => {
  it('stretch the land under the horizon and keep the bottom', async () => {
    const { stretchMap, mapPath, HORIZON } = await import('../components/stretch')
    const map = stretchMap(200)
    expect(map(500)).toBe(500)
    expect(map(100)).toBe(-100)
    expect(map(HORIZON)).toBe(HORIZON - 200)
    expect(map(375)).toBeCloseTo((HORIZON - 200 + 500) / 2)
    expect(mapPath('M0 238 C 70 214, 150 246, 230 228 L375 500 L0 500 Z', map)).toBe('M 0 38 C 70 14 150 46 230 28 L 375 500 L 0 500 Z')
    expect(mapPath('M10 300 V500 H20', stretchMap(0))).toBe('M 10 300 V 500 H 20')
    const { movePieces } = await import('../components/stretch')
    // Two rows of stripes move apart with the ground; a fence of close pieces stays whole.
    expect(movePieces('M150 300 l-6 18 M110 420 l-8 22', map)).toBe('M150 154.4 l-6 18 M110 373.6 l-8 22')
    expect(movePieces('M120 304 h60 M124 306 v-12', map)).toBeNull()
  })
})

describe('trophies', () => {
  it('are two for the end of the game and four for each world, with different icons', async () => {
    const { TROPHIES } = await import('./trophies')
    expect(TROPHIES).toHaveLength(2 + 7 + 5 * 5)
    expect(new Set(TROPHIES.map((trophy) => trophy.icon)).size).toBe(TROPHIES.length)
    expect(new Set(TROPHIES.map((trophy) => trophy.id)).size).toBe(TROPHIES.length)
  })

  it('are won by the arrival with its mode and timer', async () => {
    const { trophiesFor } = await import('./trophies')
    const four = ['parcheggio', 'tigros', 'casa', 'varigotti'] as const
    // Every arrival wins its world; the end of the game in a mode only with every world in that mode.
    expect(trophiesFor({ world: 'decanter', hardcore: false, timer: 0, cleared: { easy: [...four], hardcore: [] } })).toEqual([
      'decanter-completato',
      'fine-facile',
    ])
    expect(trophiesFor({ world: 'decanter', hardcore: true, timer: 0, cleared: { easy: [...four], hardcore: [] } })).toEqual(['decanter-completato'])
    expect(trophiesFor({ world: 'decanter', hardcore: true, timer: 45, cleared: { easy: [], hardcore: [...four] } })).toEqual([
      'decanter-completato',
      'decanter-45',
      'fine-hardcore',
    ])
    expect(trophiesFor({ world: 'tigros', hardcore: true, timer: 15, cleared: { easy: [], hardcore: [] } })).toEqual(['tigros-completato', 'tigros-15'])
    expect(trophiesFor({ world: 'casa', hardcore: false, timer: 120, cleared: { easy: [], hardcore: [] } })).toEqual(['casa-completato'])
  })
})

describe('the thermometer', () => {
  it('can stop as if undecided on lower rungs, then climb on to the real stop', async () => {
    const { planClimb } = await import('../components/RarityMeter')
    const ladder = ['c', 'n', 'r', 'e', 't'] as const
    // Never a false stop: one stop, on the answer (falls back) or the rung below (pushes on).
    expect(planClimb(ladder, 3, false, () => 0.99).stops.map((stop) => stop.pause)).toEqual([3.5])
    expect(planClimb(ladder, 3, true, () => 0.99).stops.map((stop) => stop.pause)).toEqual([2.5])
    // Always: at most two false stops, the highest rungs below the real one, then the real one.
    const { stops, goal } = planClimb(ladder, 4, true, () => 0)
    expect(stops.map((stop) => [stop.pause, stop.fake])).toEqual([
      [1.5, true],
      [2.5, true],
      [3.5, false],
    ])
    // Marco B. fills the thermometer to the top.
    expect(goal).toBe(5)
    // Each stop is higher than the one before, and the rung above it flickers.
    for (let i = 1; i < stops.length; i++) expect(stops[i]!.far).toBeGreaterThan(stops[i - 1]!.far)
    expect(stops.map((stop) => stop.tease)).toEqual([2, 3, 4])
    // A miss going up waits in the bulb: no rung below for a false stop.
    expect(planClimb(['miss', ...ladder], 0, true, () => 0).stops).toHaveLength(1)
  })
})

describe('worlds finished before the modes were saved', () => {
  it('count for the end of the game, in the mode their arrivals show', async () => {
    const { backfillCleared } = await import('./store')
    const arrival = (world: 'parcheggio' | 'tigros', outcomes: Array<'c' | 'miss'>) => ({ at: 1, score: 500, outcomes, world, arrived: true })
    const cleared = backfillCleared(
      { easy: ['casa', 'varigotti', 'decanter'], hardcore: [] },
      ['parcheggio', 'tigros', 'casa', 'varigotti', 'decanter'],
      [arrival('parcheggio', ['c', 'c']), arrival('tigros', ['c', 'c'])],
    )
    expect(cleared.easy).toEqual(['casa', 'varigotti', 'decanter', 'parcheggio', 'tigros'])
    // A miss only exists in hardcore.
    const mixed = backfillCleared({ easy: [], hardcore: [] }, ['parcheggio', 'tigros'], [arrival('parcheggio', ['miss', 'c']), arrival('tigros', ['c'])])
    expect(mixed).toEqual({ easy: ['tigros'], hardcore: ['parcheggio'] })
    // Worlds already known keep their mode.
    expect(backfillCleared({ easy: [], hardcore: ['parcheggio'] }, ['parcheggio'], [arrival('parcheggio', ['c'])])).toEqual({ easy: [], hardcore: ['parcheggio'] })
  })
})


describe('every answer in the bank', () => {
  it('is accepted when written in full, and its name alone is never too vague', async () => {
    const all = mergeBank([])
    const problems: string[] = []
    for (const question of all) {
      for (const answer of question.answers) {
        const full = matchAnswer(answer.label, question.answers, question.prompt)
        if (full.kind !== 'exact' || full.answer !== answer) problems.push(`${question.prompt} → «${answer.label}»: ${full.kind}`)
      }
    }
    expect(problems.slice(0, 20)).toEqual([])
  })
})

describe('the notes after an update', () => {
  it('start with this version and have five releases, newest first', async () => {
    const { CHANGELOG } = await import('./changelog')
    const pkg = await import('../../package.json')
    expect(pkg.version.startsWith(`${CHANGELOG[0]!.version}.`) || pkg.version === CHANGELOG[0]!.version).toBe(true)
    expect(CHANGELOG.length).toBeGreaterThanOrEqual(5)
    for (const release of CHANGELOG) expect(release.changes.length).toBeGreaterThan(0)
  })
})

describe('the feasts', () => {
  it('fall on their days, Easter and Carnival moving every year', async () => {
    const { easterSunday, holidayOn } = await import('./holidays')
    const day = (y: number, m: number, d: number) => new Date(y, m - 1, d)
    expect(easterSunday(2025)).toEqual(day(2025, 4, 20))
    expect(easterSunday(2026)).toEqual(day(2026, 4, 5))
    expect(easterSunday(2027)).toEqual(day(2027, 3, 28))
    const on = (y: number, m: number, d: number) => holidayOn(day(y, m, d))?.id ?? null
    // Three days before and three after.
    expect(on(2026, 12, 21)).toBeNull()
    expect(on(2026, 12, 22)).toBe('natale')
    expect(on(2026, 12, 28)).toBe('natale')
    expect(on(2026, 12, 29)).toBe('capodanno')
    expect(holidayOn(day(2026, 12, 30))?.key).toBe('capodanno-2027')
    // New Year ends when the Befana, nearer, takes over.
    expect(holidayOn(day(2026, 12, 30))?.until).toEqual(day(2027, 1, 3))
    expect(holidayOn(day(2026, 12, 24))?.until).toEqual(day(2026, 12, 28))
    // New Year and the Befana are close: the nearer one wins.
    expect(on(2027, 1, 3)).toBe('capodanno')
    expect(on(2027, 1, 4)).toBe('epifania')
    expect(on(2027, 1, 9)).toBe('epifania')
    expect(on(2027, 1, 10)).toBeNull()
    // Carnival: martedì grasso, 47 days before Easter (17 February 2026).
    expect(on(2026, 2, 13)).toBeNull()
    expect(on(2026, 2, 14)).toBe('carnevale')
    expect(on(2026, 2, 20)).toBe('carnevale')
    expect(on(2026, 4, 2)).toBe('pasqua')
    expect(on(2026, 4, 8)).toBe('pasqua')
    expect(on(2026, 4, 9)).toBeNull()
    expect(on(2026, 8, 12)).toBe('ferragosto')
    expect(on(2026, 8, 18)).toBe('ferragosto')
    expect(on(2026, 8, 19)).toBeNull()
    expect(on(2026, 10, 27)).toBeNull()
    expect(on(2026, 10, 28)).toBe('halloween')
    expect(on(2026, 11, 3)).toBe('halloween')
    expect(on(2026, 11, 4)).toBeNull()
    expect(on(2026, 6, 1)).toBeNull()
  })

  it('give a trophy for the Decanter only', async () => {
    const { trophiesFor } = await import('./trophies')
    const none = { easy: [], hardcore: [] }
    expect(trophiesFor({ world: 'decanter', hardcore: false, timer: 0, cleared: none, holiday: 'natale' })).toContain('festa-natale')
    expect(trophiesFor({ world: 'casa', hardcore: false, timer: 0, cleared: none, holiday: 'natale' })).not.toContain('festa-natale')
  })

  it('each have a tune', async () => {
    const { TUNES } = await import('./sound')
    for (const id of ['capodanno', 'epifania', 'carnevale', 'pasqua', 'ferragosto', 'halloween', 'natale'] as const) {
      const tune = TUNES[id]
      expect(tune.melody.reduce((sum, [, length]) => sum + length, 0)).toBe(tune.roots.length * tune.beatsPerBar)
    }
  })
})

describe('the counter', () => {
  it('counts the questions by ISO week, Monday to Sunday', async () => {
    const { weekKey } = await import('./counter')
    expect(weekKey(new Date(2026, 11, 2))).toBe('2026-w49')
    expect(weekKey(new Date(2026, 10, 30))).toBe('2026-w49')
    expect(weekKey(new Date(2026, 10, 29))).toBe('2026-w48')
    expect(weekKey(new Date(2027, 0, 1))).toBe('2026-w53')
    expect(weekKey(new Date(2027, 0, 4))).toBe('2027-w01')
  })
})

describe('the points chart', () => {
  it('adds up the points and finds where the cards were met', async () => {
    const { runningScore, cardMarks, smoothPath } = await import('../components/ScoreChart')
    const results = [{ outcome: 'c' }, { outcome: 'r' }, { outcome: 't', double: true }, { outcome: 'n' }] as const
    const running = runningScore(results)
    expect(running).toEqual([0, 10, 60, 260, 285])
    const casa = WORLDS.find((world) => world.id === 'casa')!
    // The first square of the Casa di Ale is at 250 points: met after the third question.
    expect(cardMarks(running, casa, { 0: 'card' })).toEqual([{ at: 3, kind: 'gold' }])
    expect(cardMarks(running, casa, { 0: 'goal-up' })).toEqual([])
    expect(smoothPath([[0, 10], [5, 5], [10, 0]]).startsWith('M0.0 10.0 C')).toBe(true)
  })
})

