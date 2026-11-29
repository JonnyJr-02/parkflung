/**
 * What changed, for the players: shown in a popup after an update, the last five versions, newest
 * first. Add the new version at the top with every release. Nothing about the end of the game (the
 * credits): it would spoil it.
 */
export interface Release {
  version: string
  title: string
  changes: string[]
}

export const CHANGELOG: readonly Release[] = [
  {
    version: '3.9',
    title: 'Un correttore più giusto',
    changes: [
      'Il correttore non ti suggerisce più parole che non hai scritto: «aeroporto» o «Roma» da soli non valgono «aeroporto di Roma Fiumicino», il nome («Fiumicino») sì.',
      'Se scrivi solo parole della domanda o parole che hanno più risposte, ti dice che è troppo generico e riprovi, senza perdere punti, anche in hardcore.',
      'Restano corretti gli errori di battitura («Fiumicno» → Fiumicino) e le parole poco importanti che mancano.',
      'Dopo ogni aggiornamento, queste note con le novità.',
    ],
  },
  {
    version: '3.7',
    title: 'Il percorso d\'oro',
    changes: [
      'Con la Carta Rivincita il percorso diventa d\'oro, con la Carta Diamante color diamante, con dei luccichii che lo percorrono.',
      'Se sblocchi più trofei insieme, arrivano uno alla volta, ognuno con la sua animazione.',
      'Corretto il trofeo «Gioco finito» per chi aveva finito i primi mondi prima dei trofei.',
    ],
  },
  {
    version: '3.6',
    title: 'Un trofeo per ogni mondo',
    changes: ['Un trofeo per ogni mondo completato, con o senza timer: 27 trofei in tutto. I mondi già finiti lo hanno ricevuto subito.'],
  },
  {
    version: '3.5',
    title: 'Il termometro indeciso',
    changes: [
      'Il termometro può fermarsi indeciso anche più in basso e poi ripartire più in alto, prima della decisione finale.',
      'Il termometro è grande quanto lo schermo, con le rarità ben distanziate.',
    ],
  },
  {
    version: '3.4',
    title: 'I trofei in grande',
    changes: [
      "Quando vinci un trofeo compare a tutto schermo, subito dopo l'arrivo e prima del riepilogo.",
      'Con Marco B. il termometro si riempie fino in cima.',
    ],
  },
]
