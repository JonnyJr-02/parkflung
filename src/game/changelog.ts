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
    version: '3.18',
    title: '2000 domande',
    changes: [
      'Ora ci sono più di 2000 domande: 400 nuove su musica, film e serie, sport, viaggi, cucina, storia, parole, cartoni, videogiochi e tanto altro.',
      'Le domande si mescolano meglio: in una partita gli argomenti si alternano e non ne esce mai uno due volte di fila.',
    ],
  },
  {
    version: '3.17',
    title: 'Un menu più chiaro',
    changes: [
      'Il menu principale sta tutto nello schermo, senza scorrere: per ogni mondo solo l\'immagine, il nome, i numeri e il pulsante per giocare.',
      'In fondo la barra dei mondi si vede meglio: «scorri per cambiare mondo», frecce colorate e i cinque mondi uniti da un sentierino.',
      'Il simbolo delle Impostazioni ora è di un solo colore.',
    ],
  },
  {
    version: '3.16',
    title: 'Un nuovo simbolo',
    changes: ['Il pulsante delle Impostazioni nel menu ha un nuovo simbolo: tre cursori colorati, come un mixer.'],
  },
  {
    version: '3.15',
    title: 'Il grafico della partita',
    changes: [
      'Nel riepilogo, sotto i pulsanti, c\'è il grafico dei punti domanda dopo domanda: quando ci arrivi scorrendo si disegna piano piano.',
      'Linee tratteggiate oro o diamante segnano dove hai trovato la Carta Rivincita o la Carta Diamante.',
    ],
  },
  {
    version: '3.14',
    title: 'Il contatore',
    changes: [
      'In fondo alle Impostazioni c\'è un contatore in tempo reale: quante persone diverse hanno aperto ParkFlung e quante domande sono state giocate questa settimana, da tutti i telefoni insieme.',
      'È anonimo: nessun dato personale, ogni telefono si conta una volta sola.',
    ],
  },
  {
    version: '3.13',
    title: 'Arriva Halloween',
    changes: [
      'Anche Halloween è una festa del gioco: dal 28 ottobre al 3 novembre pipistrelli e un fantasma nel cielo, zucche nello sfondo, foglie e caramelle che cadono, colori arancio e viola e una musica da brivido.',
      'Un nuovo trofeo: «Decanter a Halloween» 🎃.',
    ],
  },
  {
    version: '3.12',
    title: 'Le feste',
    changes: [
      'A Capodanno, all\'Epifania, a Carnevale, a Pasqua, a Ferragosto e a Natale (da 3 giorni prima a 3 giorni dopo) tutto il gioco si veste a festa: colori, decorazioni che cadono, una sorpresa nel cielo di ogni mondo e una musica tutta sua.',
      'Anche lo sfondo cambia: ogni festa ha i suoi colori e i suoi disegni (alberelli e fiocchi, stelline d\'oro, stelle e lune, coriandoli, ovetti e fiori, onde).',
      'La prima volta che apri il gioco in quei giorni, un messaggio ti avvisa che la festa è arrivata.',
      'Sei nuovi trofei, uno per festa: finisci il Decanter nei giorni della festa.',
    ],
  },
  {
    version: '3.11',
    title: 'Riepilogo più comodo',
    changes: ['Nel riepilogo di fine partita i pulsanti «Nuova partita» e «Torna all\'inizio» sono in alto, prima dell\'elenco delle risposte.'],
  },
  {
    version: '3.10',
    title: 'Ora ci sono 1600 domande',
    changes: [
      'Ora ci sono 1600 domande: 84 nuove.',
      'Musica: Måneskin, Mengoni, Ultimo, Sfera Ebbasta, Pinguini Tattici Nucleari, Sanremo 2024-2025, Coldplay, Taylor Swift, Eminem e altri.',
      'Serie e cartoni: Breaking Bad, The Office, Mare Fuori, Gomorra, Boris, Squid Game, Naruto, One Piece, Sailor Moon, Winx e altri.',
      'La serata: amari, giochi alcolici, shot, bibite, giochi da bar e catene di supermercati.',
      'Bandiere e confini: mezzaluna, sole o armi sulla bandiera, Stati con un solo vicino, attraversati dall\'Equatore o dal Danubio, che hanno cambiato nome.',
      'E poi i campioni del mondo 2006 e d\'Europa 2021, la Riviera di Ponente, i laghi, le discoteche, il Monopoly e altro.',
    ],
  },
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
