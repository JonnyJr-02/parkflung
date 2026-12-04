# ParkFlung

Una domanda dopo l'altra: più la tua risposta è rara, più strada fa l'omino lungo il sentiero, fino
al traguardo del mondo. App per telefono (PWA), in italiano.

- **Cinque mondi**, uno dopo l'altro: nella Home si scorrono a destra e a sinistra. All'inizio è aperto
  solo il primo; arrivando al traguardo di un mondo si sblocca il successivo, e quelli già sbloccati
  restano sempre giocabili. «Azzera i progressi» li richiude. Ogni mondo ha la sua partita salvata,
  il suo paesaggio, il suo omino, il suo traguardo e la sua musica.
  1. **Parcheggio** (500 punti): di notte; step Sobri, Un po' fatti (luna), Decisamente fatti
     (stelle), Fattissimi (draghi), Jo sta male (paese delle meraviglie). L'omino fuma; il traguardo
     è la macchina col bagagliaio aperto. Un imprevisto a 250.
  2. **Tigros** (750): dal temporale al sole, poi la notte. L'omino va sul carrello con la bottiglia
     verde; il traguardo è il supermercato. Un imprevisto a 375.
  3. **Casa di Ale** (1000): dal temporale al sole di mezzogiorno. Costume e gonfiabile; il traguardo
     è la casa gialla con le persiane verdi, la piscina davanti e il cane bianco sul tappetino, tra colline
     e alberi di limoni. Imprevisti a 250 e a 750 (obbligatorio).
  4. **Varigotti** (1250): il gioco originale, dal temporale al tramonto, fino alla casa di Ale a
     Varigotti. Imprevisti a 250 e a 750 (obbligatorio).
  5. **Decanter** (1500): di notte; step Sobri, Sbrillo, Birillo, Ubriachi, 💀. Boccale in mano; il
     traguardo è il pub: facciata scura, insegna bordeaux con «decanter» in bianco, vetrine calde con le bottiglie e le tende rosse. Imprevisti obbligatori a 500 e a 1000.
- **Step:** ogni mondo ne ha 5, uno ogni quinto di sentiero, con il cielo che cambia. Entrando in uno
  step nuovo parte un'animazione a schermo intero con un suono. Negli step «fatti» la scena ondeggia.
- **Domande:** una ogni 25 punti (20, 30, 40, 50, 60 dal Parcheggio al Decanter), il 25% in meno senza
  hardcore. 5 «cambia domanda» a partita in ogni mondo. Se finiscono le domande prima del traguardo,
  un'animazione mostra dove si è fermato l'omino, poi il riepilogo con tutte le risposte.
- **Imprevisti «?»:** ruota della fortuna con spicchi della stessa probabilità. Classica (si può
  saltare): +100 punti al traguardo e −3 domande (malus), +3 domande e −100 punti (bonus), Carta
  Rivincita. Obbligatoria: 4 malus (+100, +200 al traguardo, −3, −5 domande); al Decanter con la
  Carta Rivincita o con la Carta Diamante (punti doppi per il resto della partita).
- **Modalità hardcore (spenta di default):** in Impostazioni. Senza hardcore non esiste «morto di
  CACCA ADDOSSO !»: una risposta che non è tra quelle valide fa riprovare, se si passa o finisce il tempo
  la domanda vale 0 punti e la Carta Rivincita fa riprovare dopo «bada che storia».
- **Suoni:** generati dal codice (Web Audio). Una musica diversa per ogni mondo, in tutto il gioco; nella
  Home cambia mentre si scorrono i mondi. Effetti solo per il termometro e per lo sblocco di step e
  mondi. In Impostazioni si spengono «Musica» ed «Effetti sonori».
- **In sviluppo:** `?sblocca` apre tutti i mondi, `?step=parcheggio-4` mostra l'animazione di uno step,
  `?ruota=malus-diamond` una ruota, `?finale=decanter` l'arrivo e `?finale=tigros-230` le domande finite.

- **Fasce di rarità:** morto di CACCA ADDOSSO ! (0), bada che storia (10), parata col petto (25),
  Shave like a Bomber! (50), Jonny 🍆 (75), Marco B. (100).
- **Rivelazione:** il termometro si ferma, il gradino vicino lampeggia e poi la barra sale o ricade,
  metà e metà, per ogni fascia (anche per «morto di CACCA ADDOSSO !»). Prima della sosta vera la barra
  può fermarsi indecisa anche su uno o due gradini più in basso (con il gradino sopra che lampeggia) e poi
  ripartire più in alto. Con Marco B. la barra riempie il termometro fino in cima. Il termometro si
  allunga fino a riempire lo schermo del telefono; le rarità restano della loro misura, più distanziate.
- **Domande:** 2004, di ogni genere, in ordine casuale diverso per ogni telefono. Escono prima
  quelle mai giocate, mai una ripetuta nella stessa partita e mai due della stessa famiglia vicine
  (per esempio due «Una città del…»); in Impostazioni si può scegliere se, finite quelle, devono ricapitare.
  Ogni domanda ha un argomento (musica, film e TV, sport, geografia, cibo, storia e cultura, animali,
  giochi, parole, marche e tecnologia, lettere, altro: `topic` in src/game/bank.ts): si estrae prima
  l'argomento, pesato con la radice quadrata delle sue domande e meno ogni volta che è già uscito nella
  partita, poi una domanda a caso; mai lo stesso argomento due volte di fila. Quando ricapitano, si
  pesca dal quarto più vecchio, così non escono sempre le prime dei file.
  Le domande troppo aperte («Una cosa rossa», «Una cosa che fa rumore»…) sono state tolte o rese più
  precise; 93 domande chiuse (film di un regista o con un attore, calciatori di una squadra, canzoni di
  un cantante, libri, quadri, premi Nobel…) vengono da Wikidata, con le risposte in ordine di fama.
  Geografia (`pack-72-geografia.txt`): confini (Francia, Austria, Cina, Russia, Brasile), mari e oceani
  (Baltico, Nero o Caspio, Indiano, Pacifico, Atlantico), bandiere (stelle, tre strisce verticali,
  croce, animale) e «Uno Stato che inizia con la …».
- **Risposte riconosciute:** contano anche senza le parole tra parentesi («Argo» per «Argo (cane di
  Ulisse)»), senza le parole piccole e in un altro ordine («frutto passione», «Pisa torre») e quando
  sono il nome dentro una risposta più lunga («Montalbano» per «Il commissario Montalbano»). Se il
  pezzo scritto va bene per più risposte, o ha parole in più, il gioco chiede «Forse intendevi…?».
- **Fasce di rarità:** le risposte di ogni domanda, dalla più comune alla più rara, sono divise in tre
  parti: circa metà per bada che storia e parata col petto, metà per Shave like a Bomber! e Jonny 🍆,
  poche per Marco B. Dentro ogni coppia le due fasce hanno lo stesso numero di risposte: le più facili
  vanno nella prima (bada che storia, Shave like a Bomber!), le meno ovvie nella seconda.
  Le risposte aggiunte da un secondo file per la stessa domanda finiscono una fascia più in alto.
- **Timer (facoltativo):** in Impostazioni si accende un timer per ogni domanda, da 15, 30, 45 o 60 secondi.
  Sta nell'angolo in alto a destra, passa da verde a giallo, arancione e rosso; se finisce, quella
  domanda vale «morto di CACCA ADDOSSO !».
- **Arrivo:** alla casa di Ale parte l'animazione più bella, a schermo intero (fuochi d'artificio, coriandoli,
  palloncini, la casa con le finestre accese), poi il riepilogo con tutte le risposte della partita.
  In sviluppo `?finale` la mostra subito.
- **Fine del gioco:** arrivando al Decanter, l'ultimo mondo, dopo l'arrivo con le sue animazioni e
  dopo il riepilogo (che ha un solo pulsante, «Continua») compare a tutto schermo «Il gioco è finito!»
  con i fuochi d'artificio, poi scorrono i titoli di coda con una canzoncina tutta loro (Creato
  da, Ideato da, Graphic design, Music design: Claude; Assolutamente nessun merito: Jo, Chri, Ale,
  Tina, Sara, Roma, Colo, Vale, Nico, ognuno con la sua foto a polaroid sotto il nome). Non si possono saltare: il pulsante per tornare all'inizio
  arriva solo alla fine, dopo «Fine»: i titoli scorrono lenti (39 pixel al secondo: con le foto circa un minuto e mezzo). In sviluppo
  `?titoli` li mostra subito, `?titoli&ferma` fermi e tutti insieme.
- **Telefoni alti:** nel cammino a tutto schermo la scena si allunga invece di tagliarsi ai lati: il
  cielo resta alto come sempre e sale, la terra e il sentiero si allungano fino in fondo allo schermo
  (le curve diventano più alte), alberi, lampioni, partenza e traguardo restano della loro misura e si
  spostano con il terreno.
- **Home:** sta tutta nello schermo, senza scorrere in su e in giù: per ogni mondo l'immagine (alta quanto
  lo spazio che resta), il numero e il nome, i numeri (punti, domande, imprevisti, cambi) e il pulsante
  («Gioca», oppure «Continua la partita» con sotto «Nuova partita», che chiede un secondo tocco). In fondo
  la barra dei mondi: «scorri per cambiare mondo», le frecce e i cinque mondi uniti da un sentierino.
- **Carte:** con la Carta Rivincita il percorso (la linea in alto e il sentiero del cammino) diventa
  d'oro, con luccichii che lo percorrono; con la Carta Diamante diventa color diamante.
- **Correttore:** corregge gli errori di battitura e accetta una risposta senza le parole poco importanti,
  ma non aggiunge mai un nome che non hai scritto. Le parole della domanda e quelle che compaiono in più
  risposte non bastano da sole: «aeroporto» o «Roma» non valgono «aeroporto di Roma Fiumicino», il nome
  («Fiumicino») sì. Una risposta troppo generica non costa niente: il gioco lo dice e si riprova.
- **Note dell'aggiornamento:** dopo ogni aggiornamento un pop-up elenca le novità delle ultime 5 versioni,
  dalla più recente (src/game/changelog.ts, senza niente sulla fine del gioco per non rovinarla).
- **Feste:** a Capodanno, Epifania, Carnevale (martedì grasso), Pasqua, Ferragosto, Halloween e Natale, da 3 giorni
  prima a 3 giorni dopo, ogni anno da solo (Pasqua e Carnevale calcolati per l'anno): colori, decorazioni che
  cadono, un elemento nel cielo di ogni scena (slitta, fuochi, Befana, maschera, uovo-mongolfiera, aereo con
  lo striscione, pipistrelli e un fantasma), uno sfondo con sfumatura e disegni propri, neve a Natale e una musica per festa. La prima volta in quei giorni un pop-up lo dice.
  Trofei: finire il Decanter nei giorni di ogni festa (src/game/holidays.ts). In sviluppo `?festa=natale`.
- **Grafico:** nel riepilogo, sotto i pulsanti, la curva dei punti domanda dopo domanda, con la linea del
  traguardo; si disegna piano quando entra nello schermo. Linee tratteggiate oro e diamante dove sono state
  trovate la Carta Rivincita e la Carta Diamante (src/components/ScoreChart.tsx; in sviluppo
  `?finale=casa&carte`).
- **Contatore:** in fondo alle Impostazioni, in tempo reale (ogni 10 secondi), le persone diverse che hanno
  aperto il gioco e le domande giocate questa settimana e la scorsa, da tutti i telefoni. Anonimo, su Abacus
  (abacus.jasoncameron.dev, senza account): ogni telefono si conta una volta, ogni domanda giocata aggiunge 1
  alla sua settimana; offline le domande aspettano sul telefono (src/game/counter.ts). In sviluppo usa i
  contatori di prova.
- **Tema:** chiaro, anche quando il telefono è in modalità scura; con la modalità hardcore attiva tutto
  il gioco passa al tema rosso scuro.
- **Impostazioni:** in Home, il pulsante con i tre cursori (un solo colore) di fianco alla coppa dei trofei.
- **Trofei:** pulsante con la coppa di fianco alle Impostazioni, 34 trofei. Ogni mondo ha il suo trofeo appena
  se ne raggiunge il traguardo, con o senza timer (quelli già raggiunti lo ricevono subito). «Gioco finito» e «Gioco finito
  hardcore» chiedono il traguardo di tutti e 5 i mondi nella stessa modalità; per ogni mondo anche un trofeo per
  ogni timer (15 s diamante, 30 s oro, 45 s argento, 60 s bronzo), in facile o hardcore. Conta il timer
  con cui è iniziata la partita. I trofei appena vinti compaiono a tutto schermo, uno alla volta con la sua animazione, subito dopo
  l'arrivo e prima del riepilogo. I mondi finiti prima della 3.3.0 (quando la modalità non si salvava)
  contano in hardcore se hanno un «morto di CACCA ADDOSSO !», altrimenti in facile. La prima volta dopo l'aggiornamento la Home si oscura e una freccia indica
  il pulsante: si continua solo toccandolo.
- **Nuove domande:** Impostazioni → «Carica domande da file» (JSON o testo, c'è un file di esempio).

## Formato delle domande

`src/data/*.txt`, una domanda per riga:

```
domanda :: comuni :: non comuni :: rare :: esclusive :: top
```

Risposte separate da virgole, dalla più comune alla più rara; modi diversi di scrivere la stessa
risposta separati da `/`. La divisione in fasce la rifà il gioco con queste percentuali, quindi conta
soprattutto l'ordine. Se una domanda compare in più file, le risposte si sommano (`pack-50-extra.txt`,
`pack-90-extra.txt`). Le domande da Wikidata sono in `pack-70-wikidata.txt`: in cima le risposte con la
voce di Wikipedia presente in più lingue e più lunga in italiano (per le città conta anche quanti abitanti hanno).
Una sola domanda «… che inizia con la X» per argomento è generata da quelle scritte (`src/game/bank.ts`).

## Comandi

```bash
npm install
npm run dev      # anteprima su http://localhost:5173/parkflung/
npm test         # controlla logica e domande
npm run build
```

Ogni push su `main` pubblica l'app su GitHub Pages (`.github/workflows/deploy.yml`).
