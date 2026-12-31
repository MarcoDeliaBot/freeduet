import type { Catalog } from "../translate";
import type { EN } from "./en";

/*
 * Italian: natural and short, "tu", the same tone as the cards (person-language/cards.ts). A member of the
 * team (the old "Bot") is "membro" / "membri" (D187): masculine, with its articles (il membro, i membri,
 * del membro, dei membri). The member speaks in the first person with verbs that need no gender ("Non sono
 * riuscito" for the member is masculine, as "membro" is). Where the app also means a person of the
 * organisation, the text says "persona" / "persone" so the two never read alike.
 */
export const it: Catalog<typeof EN> = {
  "sign.title": "Accedi a {product}",
  "sign.mascot.alt": "Iris, la mascotte di {product}",
  "sign.continueWith": "Continua con {provider}",
  "sign.opening": "Apro {provider}…",
  "sign.openError":
    "Non è stato possibile aprire l'accesso con {provider}. Riprova.",
  "sign.ssoRequired":
    "La tua organizzazione richiede di accedere con l'account aziendale.",
  "sign.pairLead":
    "Questo browser non è ancora abbinato a {product}. Sul computer su cui gira, esegui",
  "sign.pairTail": ": si apre {product} qui, pronto all'uso.",
  "sign.notSetUp":
    "L'accesso non è ancora configurato. Un amministratore deve configurarlo prima.",
  "sign.or": "oppure",
  "sign.emailPlaceholder": "tu@azienda.com",
  "sign.openingCompany": "Apro…",
  "sign.continueCompany": "Continua con l'account aziendale",
  "sign.adminSignIn": "Accesso amministratore",
  "sign.noCompany":
    "Per quell'indirizzo non è configurato un accesso aziendale.",
  "shell.menu": "Menu",
  "shell.everything": "Tutto",
  "shell.everythingLine": "Tutto il contesto delle chat, in ogni canale",
  "shell.channelsError":
    "Non sono riuscito a caricare i tuoi canali. Ricarica la pagina.",
  "shell.channels": "Canali",
  "shell.newChannel": "Nuovo canale",
  "shell.archived": "Archiviati",
  "shell.archivedChannels": "Canali archiviati",
  "shell.unarchive": "Ripristina",
  "shell.unarchiveNamed": "Ripristina {name}",
  "shell.earlier": "Conversazioni precedenti",
  "shell.newConversation": "Nuova conversazione",
  "shell.newConversationKept":
    "La conversazione precedente con {name} passa in Archiviati appena invii il primo messaggio, e puoi ancora aprirla e leggerla. {name} conserva tutto ciò che ricorda: non viene eliminato nulla.",
  "shell.newConversationWorking":
    "{name} sta ancora lavorando nella conversazione precedente e finisce lì. Non viene annullato nulla. Quella conversazione passa in Archiviati appena invii il primo messaggio qui.",
  "shell.manage": "Gestisci",
  "shell.signOut": "Esci",
  "nav.bots": "Membri",
  "nav.connections": "Connessioni",
  "nav.capabilities": "Capacità",
  "nav.routines": "Routine",
  "nav.approvalRules": "Regole di approvazione",
  "nav.admin": "Amministrazione",
  "nav.dashboard": "Dashboard",
  "nav.settings": "Impostazioni",
  "tab.main": "Principale",
  "tab.chat": "Chat",
  "tab.tasks": "Attività",
  "tab.make": "Crea",
  "tab.waiting": "{tab}, {badge} in attesa",
  "header.chat": "Chat di {product}",
  "header.settings": "Le tue impostazioni",
  "header.back": "Indietro",
  "header.more": "Altro",
  "composer.ask": "Chiedi qualsiasi cosa",
  "composer.message": "Messaggio",
  "composer.queue": "Metti il messaggio in coda",
  "composer.send": "Invia messaggio",
  "composer.stop": "Ferma il membro",
  "composer.showCall": "Mostra la chiamata vocale",
  "composer.startCall": "Avvia una chiamata vocale",
  "composer.callBot": "Chiama questo membro",
  "composer.callUnsupported":
    "Le chiamate vocali richiedono un microfono e una connessione sicura (HTTPS)",
  "composer.speak": "Parla per scrivere un messaggio",
  "composer.dictateTitle": "Di' tutto quello che devi fare",
  "composer.attach": "Allega un file",
  "composer.moreUnavailable": "Altre opzioni del messaggio non disponibili",
  "composer.messageNamed": "Scrivi a {name}",
  "chat.botsError":
    "Non sono riuscito a caricare i tuoi membri. Ricarica la pagina.",
  "chat.noBots": "Non ci sono ancora membri.",
  "chat.conversationError":
    "Non sono riuscito a caricare la conversazione. Ricarica la pagina.",
  "chat.stillStarting":
    "La conversazione sta ancora partendo. Riprova tra un attimo.",
  "chat.startError": "Non sono riuscito ad avviare la conversazione. Riprova.",
  "attention.questions": { one: "{count} domanda", other: "{count} domande" },
  "attention.approvals": {
    one: "{count} approvazione",
    other: "{count} approvazioni",
  },
  "attention.handoffs": {
    one: "{count} passaggio di consegne bloccato",
    other: "{count} passaggi di consegne bloccati",
  },
  "attention.unread": {
    one: "{count} conversazione non letta",
    other: "{count} conversazioni non lette",
  },
  "attention.needYou": {
    one: "{count} cosa ha bisogno di te",
    other: "{count} cose hanno bisogno di te",
  },
  "attention.open": "{summary}. Apri Membri per occupartene.",
  "attention.unreadMessages": "Messaggi non letti",
  "bots.new": "Nuovo membro",
  "bots.purpose":
    "I tuoi membri e quelli condivisi con te. Guarda cosa sta facendo ognuno e di cosa ha bisogno da te.",
  "bots.loadError":
    "Non sono riuscito a caricare i tuoi membri. Ricarica la pagina.",
  "bots.needsYou": "Hanno bisogno di te",
  "bots.pinned": "Fissati",
  "bots.yours": "I tuoi",
  "bots.shared": "Condivisi con te",
  "bots.allPinned": "I tuoi membri sono tutti fissati qui sopra.",
  "bots.allNeedYou": "I tuoi membri sono tutti sotto «Hanno bisogno di te».",
  "bots.none": "Non hai ancora nessun membro. Creane uno con Nuovo membro.",
  "bots.nobodyShared": "Nessuno ha ancora condiviso un membro con te.",
  "bots.hide": "Nascondi",
  "bots.show": "Mostra",
  "bots.hidden": "Nascosti",
  "bots.hiddenDescription": {
    one: "{count} membro che hai nascosto. Cambia solo il tuo elenco.",
    other: "{count} membri che hai nascosto. Cambia solo il tuo elenco.",
  },
  "bots.paused": "In pausa",
  "bots.message": "Scrivi",
  "bots.wroteIn": {
    one: "{name} ha scritto in {count} conversazione che non hai letto.",
    other: "{name} ha scritto in {count} conversazioni che non hai letto.",
  },
  "bots.readNewest": "Leggi la più recente",
  "bots.resuming": "Riattivo…",
  "bots.pausedResume": "In pausa. Riattiva",
  "botPage.purpose":
    "Cosa sta facendo questo membro per te e come è configurato.",
  "botPage.fallbackTitle": "Membro",
  "botPage.openError":
    "Non sono riuscito ad aprire questo membro. Forse non è condiviso con te.",
  "profile.forYou": "Per te",
  "profile.settingsError":
    "Non sono riuscito a caricare le impostazioni di questo membro. Ricarica la pagina.",
  "profile.active": "Attivo",
  "profile.pausedDescription":
    "In pausa. Niente parte per te finché non lo riattivi.",
  "profile.activeDescription":
    "Esegue per te routine, responsabilità, passaggi di consegne e solleciti.",
  "profile.notifications": "Notifiche",
  "profile.notifyDescription":
    "{level}. I contatori nella barra laterale si vedono sempre.",
  "profile.notify.all": "Tutto",
  "profile.notify.needsInput": "Solo quando ha bisogno di me",
  "profile.notify.none": "Niente (solo i contatori)",
  "profile.browserNotifications": "Notifiche del browser",
  "profile.browserOff":
    "Disattivate in questo browser. Attivale per sapere quando un membro ha bisogno di te.",
  "profile.turnOn": "Attiva",
  "profile.startConversation": "Avvia una conversazione.",
  "stalled.what": "{name} non ha finito: {task}",
  "stalled.why": "Motivo: {reason}.",
  "stalled.retryError":
    "Non è stato possibile riprovare. Forse è già in corso.",
  "stalled.dismissError":
    "Non è stato possibile scartarlo. Forse è già in corso.",
  "stalled.dismissing": "Scarto…",
  "stalled.dismissed": "Scartato",
  "stalled.dismiss": "Scarta",
  "stalled.retrying": "Riprovo…",
  "stalled.queued": "Rimesso in coda",
  "stalled.retry": "Riprova",
  "stalled.open": "Apri la conversazione",
  "dash.title": "Dashboard",
  "dash.notAvailable": "Non ancora disponibile",
  "dash.tokensNotCounted": "Oggi non è ancora stato contato nessun turno.",
  "dash.countsUnavailable":
    "I conteggi dei token non sono disponibili in questo momento.",
  "dash.enginesLink": "Gestisci i motori",
  "dash.teamLink": "Tutti i membri",
  "dash.waitingForYou": "In attesa di te",
  "dash.available": "Disponibile",
  "dash.loading": "Carico il tuo team…",
  "dash.nothingWaits": "Non c'è nulla che ti aspetta.",
  "dash.thingsWait": {
    one: "{count} cosa ti aspetta.",
    other: "{count} cose ti aspettano.",
  },
  "dash.partialCount":
    "{reported} tentativi su {turns} hanno riportato un conteggio",
  "dash.inputPlusOutput": "Input più output, come l'ha riportato ogni motore",
  "dash.nothingSaved": "Oggi nulla è ancora passato da un motore gratuito",
  "dash.firstFor": {
    one: "primo per {count} membro",
    other: "primo per {count} membri",
  },
  "dash.members": { one: "{count} membro", other: "{count} membri" },
  "dash.indicators": "Indicatori",
  "dash.tokensToday": "Token di oggi",
  "dash.savedToday": "Risparmiato oggi con i motori gratuiti",
  "dash.waitingSub": "Domande, approvazioni e passaggi di consegne bloccati",
  "dash.nextRoutine": "Prossima routine",
  "dash.noRoutine": "Nessuna routine in programma.",
  "dash.team": "Team",
  "dash.engines": "Motori",
  "dash.noEngine": "Nessun motore è ancora configurato.",
  "dash.perMemberAria": "Token per membro",
  "dash.perMember": "Token per membro, oggi",
  "dash.foot":
    "I conteggi sono quelli riportati da ogni motore, per giorni UTC. Un registro delle attività recenti e un indicatore del limite del piano non sono ancora disponibili.",
  "voice.heardNothing":
    "Non ho sentito niente. Tocca il microfono per riprovare, oppure scrivi.",
  "voice.tapWhenDone": "Tocca il microfono quando hai finito",
  "voice.discard": "Scarta",
  "voice.start": "Avvia la dettatura",
  "voice.stopAndSend": "Ferma la dettatura e invia",
  "voice.typeInstead": "Scrivi invece",
  "voice.retry": "Riprova",
  "voice.recordAgain": "Registra di nuovo",
  "voice.writing": "Scrivo quello che hai detto…",
  "voice.listeningStop": "Ascolto… mi fermo quando fai una pausa",
  "voice.listening": "Ti ascolto, inizia pure a parlare",
  "voice.permission": "In attesa del permesso per il microfono…",
  "voice.widget.unavailable": "Chiamata non disponibile",
  "voice.widget.connecting": "Connessione in corso…",
  "voice.widget.speaking": "{name} sta parlando",
  "voice.widget.working": "Sto lavorando alla tua richiesta",
  "voice.widget.muted": "Il tuo microfono è disattivato",
  "voice.widget.listening": "Ti sto ascoltando",
  "voice.widget.ready": "Pronto quando vuoi",
  "voice.widget.label": "Chiamata vocale con {name}",
  "voice.widget.duration": "Durata della chiamata",
  "voice.widget.expand": "Espandi la chiamata vocale",
  "voice.widget.expandTitle": "Espandi la chiamata",
  "voice.widget.end": "Termina la chiamata vocale",
  "voice.widget.endTitle": "Termina la chiamata",
  "voice.widget.returnChat": "Torna alla chat",
  "voice.widget.returnChatTitle": "Torna alla chat · la chiamata resta aperta",
  "voice.widget.settings": "Impostazioni della chiamata",
  "voice.widget.captions": "Mostra i sottotitoli in tempo reale",
  "voice.widget.captionsEmpty":
    "Parla quando vuoi. Questa chiamata fa parte di questa conversazione.",
  "voice.widget.you": "Tu",
  "voice.widget.youMuted": "Tu · microfono disattivato",
  "voice.widget.youNamed": "{name} (tu)",
  "voice.widget.mute": "Disattiva il tuo microfono",
  "voice.widget.unmute": "Riattiva il tuo microfono",
  "voice.widget.muteTitle":
    "Disattiva il tuo microfono · sentirai comunque il membro",
  "voice.session.slow":
    "La chiamata ha impiegato troppo tempo a connettersi. Controlla il permesso del microfono e riprova.",
  "voice.session.timeLimit":
    "Questa chiamata ha raggiunto il limite di 15 minuti. Puoi avviarne una nuova.",
  "voice.session.muteFailed":
    "Non è stato possibile cambiare lo stato del microfono. Chiama di nuovo.",
  "voice.session.lost": "La connessione vocale si è interrotta.",
  "voice.session.startFailed":
    "Non è stato possibile avviare la chiamata vocale.",
  "voice.session.transcriptLimit":
    "Questa chiamata ha raggiunto il limite della trascrizione. Avvia una nuova chiamata per continuare.",
  "voice.session.responseFailed":
    "Il servizio vocale non è riuscito a completare la sua risposta. Chiama di nuovo.",
  "voice.session.serviceError":
    "Il servizio vocale ha segnalato un errore. Termina la chiamata e riprova.",
  "voice.webrtc.unsupported":
    "Questo browser non supporta le chiamate vocali WebRTC.",
  "voice.webrtc.playback":
    "La riproduzione audio è stata bloccata. Consenti l'audio nel browser, poi chiama di nuovo.",
  "voice.webrtc.lost":
    "La connessione vocale si è interrotta. La tua chat resta disponibile. Chiama di nuovo per riconnetterti.",
  "voice.webrtc.micGone":
    "Il microfono si è disconnesso. Controllalo e chiama di nuovo.",
  "voice.webrtc.channelFailed":
    "La connessione vocale non è riuscita. Chiama di nuovo.",
  "voice.webrtc.ended":
    "La chiamata vocale è terminata. Puoi chiamare di nuovo.",
  "voice.webrtc.unreadable":
    "Il servizio vocale ha inviato un evento illeggibile. Chiama di nuovo.",
  "voice.webrtc.connectFailed":
    "Non è stato possibile collegare la chiamata vocale. Riprova.",
  "voice.webrtc.invalid":
    "Il servizio vocale ha restituito una connessione non valida. Riprova.",
  "voice.webrtc.notConnected": "La chiamata vocale non è più connessa.",
  "voice.websocket.audio":
    "Questo browser non è riuscito ad avviare l'audio della chiamata. Consenti l'audio e riprova.",
  "voice.websocket.config":
    "Configurazione della connessione vocale non valida.",
  "voice.websocket.address": "Indirizzo del servizio vocale non supportato.",
  "voice.websocket.startFailed":
    "Non è stato possibile avviare la chiamata vocale.",
  "voice.websocket.connect":
    "Non è stato possibile collegarsi a Grok Voice. Controlla la connessione e riprova.",
  "voice.websocket.closed":
    "La connessione vocale si è chiusa. La tua chat resta disponibile.",
  "voice.websocket.notConnected": "La chiamata vocale non è più connessa.",
  "voice.websocket.invalid":
    "Il servizio vocale ha inviato audio o comandi non validi. Chiama di nuovo.",
  "voice.websocket.slow":
    "La tua connessione è troppo lenta per l'audio in tempo reale. Chiama di nuovo.",
  "voice.websocket.micGone":
    "Il microfono si è disconnesso. Controllalo e chiama di nuovo.",
  "voice.connection.unsupported":
    "Le chiamate vocali richiedono un browser supportato e HTTPS o localhost.",
  "voice.connection.unavailable":
    "Le chiamate vocali non sono disponibili. Controlla la configurazione vocale dell'installazione.",
  "voice.connection.transport":
    "Questa installazione usa una connessione vocale non supportata.",
  "dictation.controls.dictate": "Detta un messaggio",
  "dictation.controls.cancel": "Annulla la dettatura",
  "dictation.controls.transcribing": "Trascrizione in corso…",
  "dictation.controls.listening": "In ascolto",
  "dictation.controls.duration": "Durata della registrazione",
  "dictation.controls.stop": "Ferma e trascrivi",
  "dictation.controls.stopTitle": "Ferma e aggiungi alla bozza",
  "dictation.controls.send": "Trascrivi e invia",
  "dictation.recording.secure":
    "Il microfono funziona solo su una pagina sicura. Apri FreeDuet sul computer dove gira (localhost), oppure chiedi a chi lo gestisce di metterlo dietro https.",
  "dictation.recording.noRecorder":
    "Questo browser non sa registrare l'audio. Prova con una versione aggiornata di Chrome, Edge, Firefox o Safari.",
  "dictation.recording.noFormat":
    "Questo browser non sa registrare un formato audio supportato.",
  "dictation.recording.tooLarge":
    "La registrazione è troppo grande. Prova con un messaggio più breve.",
  "dictation.recording.stopped":
    "Il microfono ha smesso di registrare. Riprova.",
  "dictation.recording.interrupted":
    "La registrazione è stata interrotta. Riprova.",
  "dictation.recording.empty":
    "La registrazione è vuota o non supportata. Registra di nuovo.",
  "dictation.recording.noSpeech":
    "Non è stato rilevato nessun parlato. Prova a registrare di nuovo.",
  "dictation.recording.failed": "La trascrizione non è riuscita. Riprova.",
  "dictation.session.denied":
    "L'accesso al microfono è stato negato. Consentilo nel browser e riprova.",
  "dictation.session.startFailed":
    "Non è stato possibile avviare la registrazione. Controlla il microfono e riprova.",
  "dictation.session.finishFailed":
    "Non è stato possibile terminare la registrazione. Registra di nuovo.",
  "dictation.session.transcribeFailed":
    "La trascrizione non è riuscita. Riprova.",
  "home.bots": "Conosci il tuo team e gestisci ogni membro.",
  "home.capabilities": "Competenze e memoria.",
  "home.connectionsLabel": "Account, app e regole per la posta",
  "home.connections": "Collega un account, un'app o la tua posta.",
  "home.setupLabel": "Elenco di configurazione",
  "home.setup": "Guarda cosa è configurato e cosa manca.",
  "home.approvalsLabel": "Regole di approvazione e Accesso completo",
  "home.approvals": "Cosa può fare un membro senza chiederti il permesso.",
  "home.passwordsLabel": "Password",
  "home.passwords": "Le password che il tuo team può usare.",
  "home.routines":
    "Lavori che si ripetono da soli, e la vista della settimana.",
  "home.notifications": "Dove ti arrivano gli aggiornamenti.",
  "home.admin": "Computer, credenziali, limiti, persone e registro.",
  "home.engines":
    "Chi risponde per ogni membro, in che ordine, e quanto hanno usato oggi. Il tuo abbonamento resta il primo finché non cambi l'ordine.",
  "home.safety": "Sicurezza",
  "home.jobs": "Lavori",
  "home.system": "Sistema",
  "settings.description":
    "Gestisci il tuo team, gli account collegati e le tue preferenze.",
  "settings.sections": "Sezioni delle impostazioni",
  "settings.workspace": "Area di lavoro",
  "settings.preferences": "Preferenze",
  "settings.devices": "Dispositivi e info",
  "settings.appearance": "Aspetto",
  "settings.matchPhone": "Come il telefono",
  "settings.light": "Chiaro",
  "settings.dark": "Scuro",
  "settings.voice": "Voce",
  "settings.shortcuts": "Scorciatoie da tastiera",
  "language.section": "Lingua",
  "language.title": "Lingua dell'app",
  "language.description":
    "La lingua di menu e pulsanti. Il tuo team ti scrive nella lingua impostata in chat.",
  "language.auto": "Automatica (browser)",
  "settings.descriptionPlain": "Come {product} appare e funziona per te.",
  "wide.yourTeam": "Il tuo team",
  "wide.team": "Team",
  "wide.stateWaiting": "In attesa di te",
  "wide.stateWorking": "Ci sta lavorando",
  "wide.memberLabel": "{name}, {line}",
  "chat.continue.button": "Continua",
  "chat.continue.buttonChecked": "Controlla, poi continua",
  "chat.continue.warning":
    "Alcune azioni potrebbero essere già avvenute. Controlla prima di continuare.",
  "chat.continue.noResult": "senza risultato",
  "chat.continue.handoff": "Chiedere a un collega",
  "chat.continue.otherAction": "Un'altra azione",
  "chat.continue.message":
    "Continua da dove ti sei fermato. Non ripetere quello che hai già scritto.",
  "chat.continue.messageChecked":
    "Continua da dove ti sei fermato. Prima controlla che cosa è già stato fatto. Non ripetere un'azione che potrebbe essere già avvenuta; se non riesci a saperlo, chiedimelo.",
  "chat.continue.notSent":
    "Non è stato inviato niente. Ricarica la pagina e controlla la conversazione.",
  "chat.loadingConversation": "Carico questa conversazione",
  "chat.readAloud": "Leggi ad alta voce",
  "chat.stopReading": "Smetti di leggere",
  "chat.listen": "Ascolta",
  "chat.stopListening": "Interrompi l'ascolto",
  "chat.thinking": "Sto pensando",
  "chat.step.thinking": "Ci sto ragionando",
  "chat.step.stillWorking": "Sto ancora lavorando",
  "chat.step.takingLonger": "Ci sta mettendo più tempo del solito",
  "chat.step.searchEmail": "Cerco nella tua posta",
  "chat.step.readEmail": "Leggo la tua posta",
  "chat.step.calendar": "Controllo il tuo calendario",
  "chat.step.searchWeb": "Cerco sul web",
  "chat.step.readWeb": "Leggo una pagina web",
  "chat.step.browser": "Lavoro nel tuo browser",
  "chat.step.sendEmail": "Invio la tua mail",
  "chat.step.startTask": "Avvio un'attività",
  "chat.step.memory": "Controllo la memoria",
  "chat.step.working": "Ci sto lavorando",
  "chat.queued": "In coda",
  "chat.removeQueued": "Rimuovi il messaggio in coda: {what}",
  "chat.remove": "Rimuovi",
  "chat.routineRan": "Routine eseguita.",
  "chat.firstDayYes": "Mi sembra giusto",
  "chat.firstDayNo": "Qualcosa non va",
  "chat.tryingAgain": "Riprovo.",
  "chat.responsibilityRan": "Responsabilità eseguita.",
  "chat.trigger": "Attivazione:",
  "chat.details": "Dettagli",
  "chat.via": "tramite {source}",
  "chat.untitledFile": "File senza nome",
  "chat.attachment": "Allegato",
  "chat.attachmentLower": "allegato",
  "chat.attachmentNamed": "Allegato: {name}",
  "chat.unavailableNamed": "{name} non è disponibile.",
  "chat.unavailable": "Questo allegato non è disponibile.",
  "chat.openNamed": "Apri {name}",
  "chat.close": "Chiudi",
  "chat.generatedInterface": "L'interfaccia generata da questo membro",
  "chat.usedBrowser": "Usato il browser",
  "chat.hostAndMore": "{host} e altri {amount}",
  "chat.searchedWeb": "cercato sul web",
  "chat.readPages": {
    one: "letto {amount} pagina",
    other: "letto {amount} pagine",
  },
  "chat.browsedPages": {
    one: "navigato {amount} pagina",
    other: "navigato {amount} pagine",
  },
  "chat.usedBrowserPhrase": "usato il browser",
  "chat.usedNamed": "usato {name}",
  "chat.usedConnectors": {
    one: "usato {amount} connettore",
    other: "usato {amount} connettori",
  },
  "chat.usedTools": {
    one: "usato {amount} strumento",
    other: "usato {amount} strumenti",
  },
  "chat.andJoin": "{head} e {last}",
  "chat.inProgress": "In corso",
  "chat.waitingForYou": "In attesa di te",
  "chat.notCompleted": "Non completato",
  "chat.blocked": "Bloccato",
  "chat.didntWork": "Non ha funzionato",
  "chat.couldntFinishStep": "Non sono riuscito a completare questo passaggio.",
  "chat.issues": {
    one: "{amount} problema",
    other: "{amount} problemi",
  },
  "settings.changesTitle": "Modifiche fatte in chat",
  "settings.changesDescription":
    "Impostazioni che un membro ha cambiato dalla chat. Annulla rimette il valore precedente per sette giorni, e solo finché l'impostazione mantiene il valore impostato dalla modifica.",
  "settings.changesLoading": "Carico le modifiche…",
  "settings.changesEmpty": "Nessuna modifica fatta in chat finora.",
  "settings.undoFailed": "Non sono riuscito ad annullare la modifica. Riprova.",
  "settings.levelAll": "tutto",
  "settings.levelNeedsInput": "solo quando ha bisogno di te",
  "settings.memberAdded": "{member} è stato aggiunto al tuo team",
  "settings.nameChanged":
    "{bot}: il tuo nome per lui è passato da {from} a {to}",
  "settings.nameOwn": "il suo nome",
  "settings.languageChanged":
    "La tua lingua per il team è passata da {from} a {to}",
  "settings.deploymentOwn": "quella dell'installazione",
  "settings.toneChanged": "{bot}: il tono è passato da {from} a {to}",
  "settings.notifyChanged": "{bot}: le notifiche sono passate da {from} a {to}",
  "settings.undone": "Annullata",
  "settings.undoGone": "Annullare non è più possibile",
  "settings.undoing": "Annullo…",
  "settings.undo": "Annulla",
  "settings.devicesTitle": "I tuoi dispositivi",
  "settings.devicesDescription":
    "Accedi all'app {product} sul telefono e attiva le notifiche per aggiungerlo qui.",
  "settings.devicesEmpty": "Nessun dispositivo ancora.",
  "settings.deliveriesTitle": "Invii recenti",
  "settings.deliveriesEmpty": "Nessun invio ancora.",
  "settings.repositories": "Repository",
  "settings.repositoriesDescription":
    "Aggiungi qui un repository, poi aggiungi in GitHub un webhook con l'indirizzo qui sotto e lo stesso segreto. I suoi eventi, come issues.opened, possono poi avviare una responsabilità.",
  "settings.addRepository": "Aggiungi un repository",
  "settings.repositoriesEmpty":
    "Nessun repository ancora. Aggiungine uno con «Aggiungi un repository».",
  "settings.repository": "Repository",
  "settings.webhookSecret": "Segreto del webhook",
  "settings.disconnect": "Disconnetti",
  "settings.sameSecret":
    "Usa lo stesso segreto quando aggiungi il webhook in GitHub.",
  "settings.cancel": "Annulla",
  "settings.connectEvents": "Collega gli eventi",
  "settings.needsReconnect": "Da ricollegare",
  "settings.needsReconnectHandle": "Da ricollegare · @{handle}",
  "settings.linked": "Collegato",
  "settings.yourAccount": "Il tuo account",
  "settings.cantLink":
    "Non puoi ancora collegare un account {provider}. Prima un amministratore deve configurarlo.",
  "settings.loadAccountError":
    "Non sono riuscito a caricare il tuo account: {error}",
  "settings.checkLinkError":
    "Non sono riuscito a verificare se puoi collegare questo account: {error}",
  "settings.slackCodeError":
    "Non sono riuscito a creare un codice Slack: {error}",
  "settings.githubConnectError":
    "Non sono riuscito a collegare GitHub: {error}",
  "settings.linkSlack": "Collega il tuo account Slack",
  "settings.copied": "Copiato",
  "settings.copy": "Copia",
  "settings.copyFailed":
    "Non sono riuscito a copiare. Seleziona il codice e copialo tu.",
  "settings.codeExpires":
    "Il codice funziona una sola volta e scade tra 10 minuti.",
  "settings.done": "Fatto",
  "settings.notLinked": "Non collegato",
  "settings.connect": "Collega",
  "settings.connectNamed": "Collega {name}",
  "settings.disconnectNamed": "Disconnetti {name}",
  "settings.disconnectError":
    "Non sono riuscito a disconnettere {name}: {error}",
  "settings.githubLinked": "Il tuo account GitHub è collegato.",
  "settings.githubLinkFailed":
    "Non sono riuscito a collegare il tuo account GitHub. Riprova.",
  "settings.githubTaken":
    "Quell'account GitHub è collegato a un'altra persona in {product}. Accedi a GitHub con un altro account e riprova, oppure chiedi a un amministratore.",
  "settings.emphasisTitle": "Evidenza nell'elenco dei messaggi",
  "settings.emphasisDescription":
    "Scegli quale riga risalta nella barra laterale.",
  "settings.emphasisBot": "Nome del membro",
  "settings.emphasisConversation": "Titolo della conversazione",
  "settings.loading": "Carico…",
  "settings.saving": "Salvo…",
  "settings.emphasisPreview": "Anteprima dell'elenco dei messaggi",
  "settings.sampleBot": "Assistente generale",
  "settings.sampleTitle": "Pianifica la settimana prossima",
  "settings.readAloudTitle": "Leggi le risposte ad alta voce",
  "settings.privacy": "Riservatezza",
  "settings.maskingTitle": "Nascondi chiavi e dati personali ai motori cloud",
  "settings.maskingDescription":
    "Chiavi, password, indirizzi email e numeri di carta sono sostituiti da segnaposto prima che una richiesta arrivi a un motore cloud, e rimessi nella risposta. Vale anche per Claude Code con il tuo piano: FreeDuet li nasconde nel testo e nei risultati degli strumenti che dà a Claude Code, e li rimette prima che qualcosa sia mostrato o eseguito. Non coperti: le immagini, l'elenco degli strumenti e i segreti in una forma che FreeDuet non riconosce. I motori gratuiti senza chiave, o che girano su questo computer o sulla rete di casa, restano come sono.",
  "settings.maskingSaveError":
    "Non è stato possibile salvare questa impostazione.",
  "settings.planCapSection": "Piano Claude",
  "settings.planCapTitle":
    "Smetti di usare Claude Code a questa quota della settimana del piano",
  "settings.planCapDescription":
    "Quando l'uso del piano nella settimana raggiunge questa quota, FreeDuet smette di usare Claude Code con il tuo piano fino alla fine della settimana, e i membri passano al motore successivo della loro catena. Il piano comunica una sola quota per tutto l'accesso, il tuo lavoro compreso: FreeDuet non vede il resto, e il piano non comunica il limite in token. Non aggiunge nessun motore a pagamento a nessuna catena: un motore a pagamento gira solo se lo hai attivato tu, con i tuoi limiti. Spento di default. Vale solo per i turni dei membri, non per le piccole chiamate di servizio.",
  "settings.planCapOff": "Spento",
  "settings.planCapUse":
    "Uso del piano questa settimana: {percent}. La settimana finisce {time}.",
  "settings.planCapHeld": "Fermo per FreeDuet fino a {time}.",
  "settings.planCapNoReading":
    "Nessuna lettura questa settimana: compare dopo il prossimo turno su Claude Code.",
  "settings.planCapSaveError":
    "Non è stato possibile salvare questa impostazione.",
  "settings.planCapNotInForce":
    "Il limite ora non è attivo: FreeDuet non ha potuto avviare il suo router dei motori.",
  // D337: step titles of Dax's tools, and the note that Italian is read by Google.
  "tool.title.market_snapshot": "Istantanea del mercato",
  "tool.title.paper_order": "Ordine simulato",
  "tool.title.paper_portfolio": "Portafoglio simulato",
  // D337: the own tools' step words (lib/plugins/tool-name.ts), read by the step line and the pill.
  "tool.own.show_app_access.running": "Controllo le tue app",
  "tool.own.show_app_access.done": "Ho controllato le tue app",
  "tool.own.morning_brief.running": "Leggo la tua posta e il calendario",
  "tool.own.morning_brief.done": "Ho letto la tua posta e il calendario",
  "tool.own.add_tasks.running": "Aggiungo alle tue Attività",
  "tool.own.add_tasks.done": "Aggiunto alle tue Attività",
  "tool.own.make_page.running": "Sto preparando",
  "tool.own.make_page.done": "Ho preparato",
  "tool.own.offer_task.running": "Aggiungo un'attività",
  "tool.own.offer_task.done": "Ho aggiunto un'attività",
  "tool.own.start_task.running": "Avvio un'attività",
  "tool.own.start_task.done": "Ho avviato un'attività",
  "tool.own.recall_personal_memory.running": "Controllo la memoria",
  "tool.own.recall_personal_memory.done": "Ho controllato la memoria",
  "tool.own.engines_overview.running": "Leggo la pagina Motori",
  "tool.own.engines_overview.done": "Ho letto la pagina Motori",
  "tool.own.sort_notes.running": "Riordino gli appunti",
  "tool.own.sort_notes.done": "Ho riordinato gli appunti",
  "tool.own.propose_skill.running": "Preparo una competenza",
  "tool.own.propose_skill.done": "Ho preparato una competenza",
  "tool.own.remember_personal_fact.running": "Salvo in memoria",
  "tool.own.remember_personal_fact.done": "Ho salvato in memoria",
  "tool.personal.searchEmail.running": "Cerco nella tua posta",
  "tool.personal.searchEmail.done": "Ho cercato nella tua posta",
  "tool.personal.searchEmail.plain": "Cerca nella tua posta",
  "tool.research.search": "Cerca sul web",
  "tool.research.fetch": "Leggi pagine web",
  "engines.name.localModels": "Modelli locali",
  "shell.activity.handoffDelegated": "Affidato a {name}",
  "shell.activity.handoffAsked": "Chiesto da {name}",
  "tool.personal.readEmail.running": "Leggo la tua posta",
  "tool.personal.readEmail.done": "Ho letto la tua posta",
  "tool.personal.readEmail.plain": "Leggi la tua posta",
  "tool.personal.calendar.running": "Controllo il tuo calendario",
  "tool.personal.calendar.done": "Ho controllato il tuo calendario",
  "tool.personal.calendar.plain": "Controlla il tuo calendario",
  "tool.personal.sendEmail.running": "Invio la tua mail",
  "tool.personal.sendEmail.done": "Ho inviato la tua mail",
  "tool.personal.sendEmail.plain": "Invia la tua mail",
  "tool.personal.sendEmail.waiting":
    "In attesa del tuo ok per inviare la tua mail",
  "settings.localVoiceTitle": "La voce locale di Sofia",
  "settings.localVoiceIntro":
    "Le risposte di Sofia sono lette con una voce fissa, creata su questo computer. Attiva la lettura ad alta voce qui sopra per ascoltarla.",
  "settings.localVoiceConfirmCheck":
    "Ho letto l'avviso sulla licenza e confermo il download ({size}).",
  "settings.localVoiceConfirmButton": "Conferma e scarica",
  "settings.localVoiceCheckFirst":
    "Prima spunta la casella: poi il pulsante si attiva.",
  "settings.localVoiceDownloading": "Download della voce: {percent}%",
  "settings.localVoicePreparing":
    "Preparazione della voce. Può richiedere uno o due minuti.",
  "settings.localVoiceReady":
    "Pronta. Sofia legge le sue risposte con la sua voce locale.",
  "settings.localVoiceUnreachable":
    "Il servizio della voce non risponde su questo computer.",
  "settings.localVoiceError": "La voce non è partita: {error}",
  "settings.readAloudCloudItalian": "L'italiano è letto da Google (Gemini).",
  "settings.readAloudDescription":
    "Aggiunge un pulsante Leggi ad alta voce sotto ogni risposta di un membro. Usa una voce di questo computer soltanto, e non viene inviato nulla altrove.",
  "settings.noItalianVoice":
    "Su questo computer non c'è una voce italiana locale, quindi qui le risposte non possono essere lette ad alta voce.",
  "settings.general": "Generali",
  "settings.setup": "Configurazione",
  "settings.approvals": "Approvazioni",
  "settings.componentsGallery": "Galleria dei componenti",
  "settings.backToApp": "Torna all'app",
  "settings.standingTitle": "Istruzioni permanenti",
  "settings.standingDescription":
    "Vale per ogni membro in ogni conversazione. Il ruolo di un membro dice cosa fa. Questo dice come vuoi che lo faccia, come il tuo stile di scrittura.",
  "settings.charactersOf": "{used} caratteri su {limit}",
  "settings.saved": "Salvato",
  "settings.save": "Salva",
  "settings.sharedBots": "Membri condivisi",
  "settings.sharedBotsDescription":
    "Un membro condiviso con te usa le app del suo proprietario. Usa le tue solo dove hai detto di sì in una conversazione.",
  "settings.appsSharedBots": "App che lasci usare ai membri condivisi",
  "settings.resetDone": "Reimpostato. Ogni membro condiviso chiederà di nuovo.",
  "settings.resetDescription":
    "Dimentica ogni risposta, così ogni membro condiviso chiede di nuovo.",
  "settings.reset": "Reimposta",
  "settings.kindProgress": "Avanzamento",
  "settings.kindProgressDescription":
    "Risposte e risultati di lavori che non stavi seguendo.",
  "settings.kindDecision": "Decisioni",
  "settings.kindDecisionDescription":
    "Approvazioni di cui un membro ha bisogno prima di agire.",
  "settings.kindQuestion": "Domande",
  "settings.kindQuestionDescription":
    "Cose che un membro ti ha chiesto e per cui sta aspettando.",
  "settings.switchLabel": "{kind} tramite {transport}",
  "settings.notSetUp": "Non configurato",
  "settings.routingDescription":
    "Dove va ogni tipo di aggiornamento quando sei via. {product} sul web mostra sempre tutto.",
  "settings.routingTitle": "Dove arrivano gli aggiornamenti",
  "settings.routingError":
    "Non sono riuscito a caricare dove arrivano i tuoi aggiornamenti. Ricarica la pagina.",
  "settings.qrLabel": "Codice QR con il link di abbinamento",
  "settings.pairThisTitle": "Abbina questo browser",
  "settings.pairThisDescription":
    "Sul computer su cui gira FreeDuet apri Impostazioni, premi Crea un codice sotto Abbina un telefono o un altro browser, poi apri il link che mostra oppure scrivi qui il codice.",
  "settings.pairedDone": "Questo browser è abbinato al computer.",
  "settings.linkBroughtCode":
    "Il link ha portato un codice. Dai un nome a questo browser e premi Abbina.",
  "settings.code": "Codice",
  "settings.name": "Nome",
  "settings.phone": "Telefono",
  "settings.pairedDescription":
    "Un telefono o un altro browser abbinato funziona come questo. Revocane uno e alla sua prossima richiesta viene escluso e disconnesso.",
  "settings.pairedTitle": "Abbina un telefono o un altro browser",
  "settings.makeCode": "Crea un codice",
  "settings.cannotMakeCode":
    "Il codice si crea nel browser abbinato al computer. Questo non può crearne uno.",
  "settings.runsOut":
    "Sul telefono, con il tuo accesso, inquadra questo codice o apri il link, oppure apri Impostazioni e scrivi il codice. Funziona una sola volta e scade tra {time}.",
  "settings.codeRanOut": "Quel codice è scaduto. Creane uno nuovo.",
  "settings.localAddress":
    "Questo indirizzo funziona solo su questo computer. Un telefono ha bisogno dell'indirizzo con cui FreeDuet è raggiungibile dall'esterno: aprilo sul telefono e scrivi il codice in Impostazioni.",
  "settings.thisBrowserTag": "(questo browser)",
  "settings.computer": "Computer",
  "settings.phoneOrBrowser": "Telefono o altro browser",
  "settings.madeWhen": "creato {when}",
  "settings.lastSeen": "visto l'ultima volta {when}",
  "settings.rename": "Rinomina",
  "settings.revoke": "Revoca",
  // The Bot pages (D181 stage 2d): a Bot's activity, settings, access, Manage, Setup and Sharing,
  // and the descriptions of its sub-pages (`bot.page.*`). Shared words reuse their existing keys.
  "bot.activity.kindRoutine": "Routine",
  "bot.activity.kindResponsibility": "Responsabilità",
  "bot.activity.kindHandoff": "Attività delegata",
  "bot.activity.kindApproval": "Approvazione",
  "bot.activity.kindQuestion": "Domanda",
  "bot.activity.kindFollowUp": "Sollecito",
  "bot.activity.needsYou": "ha bisogno di te",
  "bot.activity.stop": "Ferma",
  "bot.activity.stopping": "Fermo…",
  "bot.activity.cancelling": "Annullo…",
  "bot.activity.open": "Apri",
  "bot.activity.title": "Attività",
  "bot.activity.scheduled": "In programma",
  "bot.activity.completed": "Completati",
  "bot.activity.emptyInProgress": "Non c'è nulla in corso né in attesa di te.",
  "bot.activity.emptyScheduled": "Non c'è nulla in programma.",
  "bot.activity.emptyCompleted": "Non è ancora finito nulla.",
  "bot.activity.loadError":
    "Non sono riuscito a caricare l'attività di questo membro. Ricarica la pagina.",
  "bot.settings.heading": "Impostazioni di questo membro",
  "bot.area.responsibilities": "Responsabilità",
  "bot.area.reaching": "Come ti raggiunge",
  "bot.area.memory": "Memoria",
  "bot.area.access": "Competenze e accessi",
  "bot.area.sharing": "Condivisione",
  "bot.settings.activeCount": {
    one: "{count} attiva",
    other: "{count} attive",
  },
  "bot.settings.noneActive": "Nessuna attiva",
  "bot.settings.ruleCount": { one: "{count} regola", other: "{count} regole" },
  "bot.settings.noRules": "Nessuna regola",
  "bot.settings.routineCount": {
    one: "{count} routine",
    other: "{count} routine",
  },
  "bot.settings.noRoutines": "Nessuna routine",
  "bot.access.skillsDescription":
    "Attiva una competenza per usarla con questo membro. Scrivi / in una conversazione per eseguirla.",
  "bot.access.yourSkills": "Le tue competenze",
  "bot.access.skillsError":
    "Non sono riuscito a caricare le tue competenze. Ricarica la pagina.",
  "bot.access.noSkills": "Ancora nessuna competenza.",
  "bot.access.writeOne": "Scrivine una",
  "bot.access.title": "Cosa può usare",
  "bot.access.grantedDescription":
    "Le app e le competenze che questo membro può usare, e se ogni app è pronta per te. Non può usare altro.",
  "bot.access.grantedError":
    "Non sono riuscito a caricare ciò che questo membro può usare. Ricarica la pagina.",
  "bot.access.readyError":
    "Non sono riuscito a verificare se ogni app è pronta per te. Ricarica la pagina.",
  "bot.access.noApps":
    "Ancora nessuna app. Un amministratore deve aggiungerle. Fino ad allora questo membro può solo parlare con te.",
  "bot.access.toolsAndMore": "{list} e altri {count}",
  "bot.access.toolCount": {
    one: "{count} strumento",
    other: "{count} strumenti",
  },
  "bot.access.skillLabel": "Competenza",
  "bot.access.manageNamed": "Gestisci {title} su questo membro",
  "bot.reset.conversations": {
    one: "{count} conversazione",
    other: "{count} conversazioni",
  },
  "bot.reset.memorySources": {
    one: "{count} fonte di memoria",
    other: "{count} fonti di memoria",
  },
  "bot.reset.memories": {
    one: "{count} memoria importata",
    other: "{count} memorie importate",
  },
  "bot.reset.routines": { one: "{count} routine", other: "{count} routine" },
  "bot.reset.responsibilities": {
    one: "{count} responsabilità",
    other: "{count} responsabilità",
  },
  "bot.reset.followUps": {
    one: "{count} sollecito programmato",
    other: "{count} solleciti programmati",
  },
  "bot.reset.formedMemories": {
    one: "{count} memoria creata dal membro",
    other: "{count} memorie create dal membro",
  },
  "bot.reset.research": {
    one: "{count} ricerca in background",
    other: "{count} ricerche in background",
  },
  "bot.reset.standing": {
    one: "{count} permesso permanente",
    other: "{count} permessi permanenti",
  },
  "bot.reset.title": "Reimpostare {name}?",
  "bot.reset.description":
    "Elimina ciò che {name} ha con te. Le conversazioni e i dati di altre persone restano. Non si può annullare.",
  "bot.reset.planError":
    "Non sono riuscito a verificare cosa eliminerebbe la reimpostazione. Riprova.",
  "bot.reset.done": "Fatto. {name} ricomincia da zero con te.",
  "bot.reset.nothing": "Non c'è niente di tuo da eliminare.",
  "bot.reset.willDelete": "Verrà eliminato:",
  "bot.reset.sharedKept": {
    one: "{count} conversazione è condivisa con altre persone o altri membri e verrà mantenuta.",
    other:
      "{count} conversazioni sono condivise con altre persone o altri membri e verranno mantenute.",
  },
  "bot.reset.memoriesKept":
    "Restano le memorie che hai raccontato tu stesso a un membro.",
  "bot.reset.resetting": "Reimposto…",
  "bot.reset.submit": "Elimina e reimposta",
  "bot.manage.pinnedAssigned":
    "Un amministratore te l'ha assegnato. Resta in cima al tuo elenco dei membri.",
  "bot.manage.pinnedOn":
    "In cima al tuo elenco dei membri. Cambia solo il tuo elenco.",
  "bot.manage.pinnedOff":
    "Tienilo in cima al tuo elenco dei membri. Cambia solo il tuo elenco.",
  "bot.manage.hiddenAssigned":
    "Un amministratore te l'ha assegnato. Non puoi nasconderlo.",
  "bot.manage.hiddenOn":
    "Sotto «Nascosti» nel tuo elenco dei membri. Cambia solo il tuo elenco.",
  "bot.manage.hiddenOff":
    "Toglilo dal tuo elenco dei membri. Cambia solo il tuo elenco.",
  "bot.manage.duplicate": "Duplica",
  "bot.manage.duplicateDescription":
    "Crea una copia tua. Le sue conversazioni e le sue chiavi non vengono copiate.",
  "bot.manage.resetDescription":
    "Elimina le tue conversazioni con questo membro, ciò che ricorda per te e il suo lavoro programmato. Prima vedrai l'elenco.",
  "bot.manage.delete": "Elimina",
  "bot.manage.deleteDescription": "Lo elimina per tutti. Non si può annullare.",
  "bot.manage.deleteTitle": "Eliminare {name}?",
  "bot.manage.deleteConfirm":
    "Viene eliminato per tutti. Non si può annullare.",
  "bot.manage.deleting": "Elimino…",
  "bot.setup.title": "Titolo",
  "bot.setup.whatItDoes": "Cosa fa",
  "bot.setup.identity": "Identità",
  "bot.setup.systemOwned": "Di sistema",
  "bot.setup.systemOwnedDescription":
    "Arriva con {product}. Non appartiene a nessuna persona.",
  "bot.setup.visibility": "Visibilità",
  "bot.setup.visiblePrivate":
    "Solo tu puoi vederlo e avviare conversazioni con lui.",
  "bot.setup.visiblePublic": "Chiunque su {product} può trovarlo e usarlo.",
  "bot.setup.private": "Privato",
  "bot.setup.public": "Pubblico",
  "bot.setup.saveError": "Non sono riuscito a salvare. Riprova.",
  "bot.setup.shareRefused":
    "Solo un amministratore può aprire a tutti un Bot che gira sul tuo server. Lascialo privato, oppure chiedi a un amministratore.",
  "bot.setup.checkField": "Controlla questo campo e riprova.",
  "bot.setup.connection": "Connessione",
  "bot.setup.builtIn": "Integrato",
  "bot.setup.agentUrl": "URL dell'agente",
  "bot.setup.builtInDescription":
    "Gira dentro {product}. Non c'è niente da collegare.",
  "bot.tools.title": "Strumenti integrati",
  "bot.tools.lead":
    "Queste caselle possono solo togliere strumenti integrati: non danno niente di nuovo a questo Bot, e quello che una conversazione già gli dice resta uguale.",
  "bot.tools.memoryRead": "Leggere ciò che si ricorda di te",
  "bot.tools.memoryWrite": "Cambiare ciò che si ricorda di te",
  "bot.tools.followUps": "Programmare promemoria per sé",
  "bot.tools.askPerson": "Farti una domanda",
  "bot.tools.handOff": "Passare lavoro ad altri Bot",
  "bot.tools.hostFiles":
    "Usare le tue cartelle ed eseguire comandi su questo computer",
  "bot.tools.other": "Pagine, attività, suggerimenti e file che ti consegna",
  "bot.tools.error": "Non sono riuscito a salvare l'elenco. Riprova.",
  "bot.sharing.published": "Pubblicato",
  "bot.sharing.toWholeTeam": "A tutto il team",
  "bot.sharing.toPeople": "A {who}",
  "bot.sharing.groupNamed": "gruppo {name}",
  "bot.sharing.teamPrivate":
    "Le conversazioni di ogni persona con lui sono private.",
  "bot.sharing.notVisibleYet":
    "I membri del team non lo vedono finché non ha un nome e una descrizione veri.",
  "bot.sharing.unpublish": "Annulla la pubblicazione",
  "bot.sharing.link": "Collegamento",
  "bot.sharing.linkDescription": "Apre una conversazione privata con lui.",
  "bot.sharing.copyLink": "Copia il collegamento",
  "bot.sharing.publicNotPublished":
    "Non pubblicato al team. È pubblico, quindi chiunque su {product} può già usarlo.",
  "bot.sharing.onlyYouCanUse": "Non pubblicato. Solo tu puoi usarlo.",
  "bot.sharing.notPublished": "Non pubblicato.",
  "bot.sharing.whoPublishedTo": "A chi è pubblicato",
  "bot.sharing.publish": "Pubblica",
  "bot.sharing.publishNote":
    "Pubblicarlo non cambia la sua visibilità. Puoi annullarne la pubblicazione in qualsiasi momento.",
  "bot.sharing.audience": "Destinatari",
  "bot.sharing.notPublishedSummary": "Non pubblicato",
  "bot.sharing.theWholeTeam": "Tutto il team",
  "bot.sharing.specificPeople": "Persone o gruppi specifici",
  "bot.sharing.peopleCount": {
    one: "{count} persona",
    other: "{count} persone",
  },
  "bot.sharing.groupCount": { one: "{count} gruppo", other: "{count} gruppi" },
  "bot.sharing.assignToGroups": "Assegna a gruppi",
  "bot.sharing.assignDescription":
    "Fissa questo membro in cima all'elenco dei membri di ogni persona del gruppo. Usa * per tutto il team.",
  "bot.sharing.publishedTo": "Pubblicato a",
  "bot.sharing.peopleByEmail": "Persone, per email",
  "bot.sharing.commaSeparated": "Separati da virgole",
  "bot.sharing.groups": "Gruppi",
  "bot.sharing.update": "Aggiorna",
  "bot.sharing.publishToTeam": "Pubblica al team",
  "bot.sharing.assignNamed": "Assegna {name} a un gruppo",
  "bot.sharing.assignNote":
    "Viene fissato in cima all'elenco dei membri di ogni persona.",
  "bot.sharing.groupOrStar": "Gruppo, o *",
  "bot.sharing.wholeTeamPlaceholder": "* per tutto il team",
  "bot.sharing.assign": "Assegna",
  "bot.sharing.removeNamed": "Rimuovi {name}",
  "bot.sharing.wholeTeam": "Tutto il team",
  "bot.sharing.notAssigned": "Non assegnato a nessun gruppo.",
  "bot.sharing.assignRow": "Assegna a un gruppo",
  "bot.page.accessPurpose":
    "Le competenze, le app e gli altri membri che questo membro può usare.",
  "bot.page.approvalsPurpose":
    "Cosa può fare questo membro senza chiederti prima.",
  "bot.page.memoryPurpose":
    "Le app da cui questo membro impara e le ricerche che fa per te in background.",
  "bot.page.memoryPointer": "Quello che i tuoi membri ricordano di te è in",
  "bot.page.reachPurpose":
    "Continua una conversazione con questo membro su Slack, Microsoft Teams o via SMS.",
  "bot.page.responsibilitiesPurpose":
    "Obiettivi continui su cui questo membro lavora per te. Vedi cosa ha avviato ogni esecuzione e cosa ha trovato.",
  "bot.page.routinesPurpose":
    "Cosa fa questo membro per te secondo un programma. Disattivane una, eseguila ora o eliminala.",
  "bot.page.setupPurpose": "Chi è questo membro, chi può trovarlo e dove gira.",
  "bot.page.sharingPurpose":
    "Chi altro può usare questo membro. Le conversazioni di ogni persona con lui sono private.",
  // Stage 2e (D181): the Bot sub-pages' contents, the summaries and the time phrases.
  "bot.choose": "Scegli un membro",
  "memory.addSource": "Aggiungi fonte",
  "memory.title": "Fonti delle app",
  "memory.description":
    "Qui compaiono le app collegate che questo membro può leggere, e puoi aggiungerne altre. Le fonti si aggiornano ogni 15 minuti. Solo questo membro vede ciò che contengono.",
  "memory.empty":
    "Non c'è ancora nessuna fonte. Aggiungine una con Aggiungi fonte.",
  "memory.upToDate": "Aggiornata",
  "memory.off": "Disattivata",
  "memory.lastRead": "Ultima lettura {when}",
  "memory.syncNow": "Sincronizza ora",
  "memory.readNamed": "Leggi {name}",
  "memory.addTitle": "Aggiungi una fonte",
  "memory.addDescription":
    "{product} la legge subito, poi ogni 15 minuti finché è attiva.",
  "memory.enterNumber": "Inserisci un numero per {name}.",
  "memory.cantShow":
    "Questa ha impostazioni che {product} non sa mostrare. Scegline un'altra.",
  "memory.checkSettings": "Controlla le impostazioni della fonte.",
  "memory.whatToRead": "Cosa leggere",
  "memory.chooseWhat": "Scegli cosa leggere",
  "memory.sourceName": "Nome della fonte",
  "memory.chooseValue": "Scegli un valore",
  "memory.reading": "Leggo la fonte…",
  "memory.addAndSync": "Aggiungi e sincronizza la fonte",
  "suggestions.everyHour": "Ogni ora",
  "suggestions.every4Hours": "Ogni 4 ore",
  "suggestions.twiceDay": "Due volte al giorno",
  "suggestions.onceDay": "Una volta al giorno",
  "suggestions.everyMinutes": {
    one: "Ogni {count} minuto",
    other: "Ogni {count} minuti",
  },
  "suggestions.yourBot": "Il tuo membro",
  "suggestions.title": "Passi successivi suggeriti",
  "suggestions.from": "Da {app}",
  "suggestions.connectedApp": "un'app collegata",
  "suggestions.openRecord": "Apri la scheda",
  "suggestions.startTask": "Avvia come attività",
  "suggestions.empty":
    "Nessun suggerimento per ora. I membri con la ricerca in secondo piano attiva suggeriranno qui i passi successivi.",
  "suggestions.turnOnResearch": "Attiva la ricerca",
  "suggestions.researchDescription":
    "Spenta finché non la attivi per questo membro, a meno che il tuo amministratore non l'abbia attivata per tutti. Quando è attiva, ogni quattro ore guarda nelle app che può già leggere, prepara ricordi da rivedere con te e suggerisce i passi successivi. Può solo leggere: non può inviare messaggi, cambiare nulla in un'app, né usare un browser o un computer. Se la disattivi o la rimuovi, resta così.",
  "suggestions.researchTitle": "Ricerca in secondo piano",
  "suggestions.researchOff": "La ricerca in secondo piano è spenta.",
  "suggestions.turnOnDialog": "Attiva la ricerca in secondo piano",
  "suggestions.turnOnDescription":
    "Legge a orari prestabiliti e consegna i suggerimenti in un canale in cui si trova.",
  "suggestions.deliverTo": "Consegna i suggerimenti a",
  "suggestions.chooseChannel": "Scegli un canale",
  "suggestions.howOften": "Con che frequenza",
  "suggestions.focus": "Cosa cercare (facoltativo)",
  "suggestions.off": "Spenta",
  "suggestions.researchingNow": "Ricerca in corso",
  "suggestions.lastRan": "Ultima esecuzione {when}",
  "suggestions.turnOff": "Disattiva",
  "reaching.linkSlack": "Collega Slack",
  "reaching.linkTeams": "Collega Microsoft Teams",
  "reaching.connectPhone": "Collega un telefono",
  "reaching.sumSlack": "Continua una conversazione da Slack.",
  "reaching.sumTeams": "Continua una conversazione da Microsoft Teams.",
  "reaching.sumSms": "Continua una conversazione con un messaggio di testo.",
  "reaching.codeOnWay":
    "Un codice di verifica è in arrivo. Inseriscilo per finire.",
  "reaching.linkReady":
    "Il tuo codice di collegamento è pronto da inviare. Aprilo per rivederlo.",
  "reaching.smsNotSet":
    "I messaggi di testo non sono ancora configurati. Un amministratore deve attivarli prima.",
  "reaching.notSet":
    "Non ancora configurato. Un amministratore deve attivare prima Slack e Teams.",
  "reaching.pointerBefore":
    "I tuoi dispositivi, le consegne recenti e dove arriva ogni tipo di aggiornamento sono in",
  "reaching.connected": "Destinazioni collegate",
  "reaching.noDestinations": "Nessuna destinazione collegata.",
  "reaching.optedOut": "Hai inviato STOP. Invia START per riprendere.",
  "reaching.disconnect": "Scollega",
  "reaching.channelNote":
    "In un canale Slack o Teams che altri possono leggere, il membro ti risponde in un messaggio diretto.",
  "reaching.connectTitle": "Collega una conversazione",
  "reaching.oneAtATime":
    "Ogni account o numero di telefono funziona con una conversazione alla volta. Collegarlo qui lo sposta da quella a cui è collegato ora.",
  "reaching.conversation": "Conversazione",
  "reaching.chooseConversation": "Scegli una conversazione",
  "reaching.loadMore": "Carica altre conversazioni",
  "reaching.phoneNumber": "Numero di telefono",
  "reaching.sendCode": "Invia il codice di verifica",
  "reaching.verificationCode": "Codice di verifica",
  "reaching.confirmPhone": "Conferma il telefono",
  "reaching.linkExpires": {
    one: "Invia questo messaggio all'app {product} su {platform} entro {count} minuto. Collega quell'account a questa conversazione e a questo membro.",
    other:
      "Invia questo messaggio all'app {product} su {platform} entro {count} minuti. Collega quell'account a questa conversazione e a questo membro.",
  },
  "responsibilities.new": "Nuova responsabilità",
  "responsibilities.title": "Obiettivi",
  "responsibilities.empty":
    "Non hai ancora responsabilità. Aggiungine una con Nuova responsabilità.",
  "responsibilities.emptyBot":
    "Questo membro non ha ancora responsabilità. Aggiungine una con Nuova responsabilità.",
  "routines.skippedQuiet": "Saltata: niente di nuovo {when}",
  "routines.status.skippedQuiet": "Saltata: niente di nuovo",
  "routines.skipWhenQuiet.label": "Salta se non c'è niente di nuovo",
  "routines.skipWhenQuiet.help":
    "Salta un'esecuzione pianificata, senza costi, se dopo l'ultima non è successo niente di nuovo. Non per routine che leggono la tua posta. «Esegui ora» parte sempre.",
  "routines.skipWhenQuiet.aria":
    "Salta la routine pianificata {schedule} se non c'è niente di nuovo",
  "routines.neverRun": "Non ancora eseguita",
  "routines.running": "In esecuzione…",
  "routines.missed": "Mancata {when}",
  "routines.failed": "Fallita {when}",
  "routines.skipped": "Saltata {when}",
  "routines.ran": "Eseguita {when}",
  "routines.finished": "Terminata {when}",
  "routines.noRuns": "Nessuna esecuzione ancora.",
  "routines.runNow": "Esegui ora",
  "routines.triggered": "Attivata",
  "routines.scheduled": "Pianificata",
  "routines.sweepChecked":
    "{product} le ha controllate l'ultima volta {when}. Nessuna partirà finché il servizio non riprende. Chiedi a un amministratore se succede ancora.",
  "routines.sweepNever":
    "{product} non ha ancora avviato le routine, quindi nessuna di queste partirà. Chiedi a un amministratore di configurarlo.",
  "routines.notRunning": "Le routine non sono in esecuzione.",
  "routines.loadError":
    "Impossibile caricare le tue routine. Ricarica la pagina.",
  "routines.emptyBot":
    'Questo membro non ha ancora routine. Chiedigli qualcosa come "ogni giorno feriale alle 9, mandami…" e comparirà qui.',
  "routines.empty":
    'Non hai ancora routine. Chiedi a un membro qualcosa come "ogni giorno feriale alle 9, mandami…" e comparirà qui.',
  "routines.enableAria": "Attiva la routine pianificata {schedule}",
  "routines.channelGone": "Conversazione eliminata",
  "routines.untitledChannel": "Conversazione senza titolo",
  "routines.due": "In ritardo",
  "routines.next": "Prossima: {when}",
  "routines.runNowTitle":
    "La esegue adesso, davvero. Il membro fa il lavoro e pubblica nella conversazione.",
  "routines.pausedTurnOn": "Questa routine è in pausa. Attivala prima.",
  "routines.runNowAria": "Esegui adesso la routine pianificata {schedule}",
  "routines.historyAria":
    "Cronologia delle esecuzioni della routine pianificata {schedule}",
  "routines.history": "Cronologia",
  "routines.deleteAria": "Elimina la routine pianificata {schedule}",
  "routines.deleteTitle": 'Eliminare "{schedule}"?',
  "routines.deleteDescription":
    "Questa routine si ferma per sempre. Non puoi annullare l'operazione.",
  "routines.week": "Settimana",
  "routines.list": "Elenco",
  "routines.nextRuns": "Prossime esecuzioni",
  "routines.viewAria": "Vista",
  "summary.nothingGranted": "Niente concesso",
  "summary.skills": {
    one: "{count} competenza",
    other: "{count} competenze",
  },
  "summary.apps": {
    one: "{count} app",
    other: "{count} app",
  },
  "summary.everyonePublic": "Tutti (pubblico)",
  "summary.notShared": "Non condiviso",
  "summary.specificPeople": "Persone e gruppi specifici",
  "summary.onlyIn": "Solo in {product}",
  "summary.nothingConnected": "Niente collegato",
  "summary.sources": {
    one: "{count} fonte",
    other: "{count} fonti",
  },
  "summary.researchOn": "Ricerca in secondo piano attiva",
  "summary.researchOnAfter": "ricerca in secondo piano attiva",
  "time.justNow": "poco fa",
  "time.minutesAgo": {
    one: "{count} min fa",
    other: "{count} min fa",
  },
  "time.hoursAgo": {
    one: "{count} h fa",
    other: "{count} h fa",
  },
  "time.yesterday": "ieri",
  "time.daysAgo": {
    one: "{count} giorno fa",
    other: "{count} giorni fa",
  },
  "time.weeksAgo": {
    one: "{count} sett. fa",
    other: "{count} sett. fa",
  },
  "time.recently": "di recente",
  // Stage 2f (D181): the approval rules, the responsibility dialog, the routine history, Passwords.
  "approvals.behaviour.allow": "Agisci senza chiedere",
  "approvals.behaviour.preApproved": "Agisci se è già approvato in anticipo",
  "approvals.behaviour.ask": "Chiedi prima di agire",
  "approvals.behaviour.handOff": "Lascia fare a te",
  "approvals.host.ask": "Chiedi ogni volta",
  "approvals.host.allow": "Consenti sempre",
  "approvals.host.never": "Mai",
  "approvals.teamRule": "{label} (regola del team)",
  "approvals.matchOn": "su {scope}",
  "approvals.matchFor": "per {bot}",
  "approvals.locked": "Bloccata",
  "approvals.behaviourFor": "Comportamento per {tool}",
  "approvals.formLead":
    "Uno strumento o un'app, e che cosa fa un membro prima di usarli.",
  "approvals.formHelp":
    "Usa * per indicare qualsiasi valore. mcp/gmail/* indica ogni strumento di Gmail. Una destinazione *.example.com indica ogni pagina di quel sito.",
  "approvals.field.tool": "Strumento o app",
  "approvals.field.effect": "Tipo di azione",
  "approvals.field.scope": "Destinazione",
  "approvals.field.scopeHint": "*, un sito, una cartella, il nome di un membro",
  "approvals.field.bot": "Membro a cui si applica",
  "approvals.field.botHint": "* per ogni membro",
  "approvals.field.behaviour": "Comportamento",
  "approvals.saveRule": "Salva la regola",
  "approvals.addRule": "Aggiungi una regola",
  "approvals.rulesOff":
    "Un amministratore ha disattivato le regole personali. Le tue restano salvate ma non si applicano.",
  "approvals.bot.lead":
    "Vince la regola più restrittiva tra quelle che corrispondono. Una regola «chiedi» prevale su una regola «consenti». Le regole per tutti i membri sono in",
  "approvals.bot.settingsLink": "Impostazioni → Approvazioni",
  "approvals.bot.title": "Regole",
  "approvals.bot.empty": "Nessuna regola per questo membro.",
  "approvals.adminLead":
    "Le impostazioni del team e le richieste di account condivisi sono in",
  "approvals.adminLink": "Amministrazione → Approvazioni",
  "approvals.before.title": "Prima che un membro agisca",
  "approvals.before.askTitle": "Chiedi prima di fare modifiche",
  "approvals.before.askLine":
    "Controlli tu le modifiche di un membro a siti web, app collegate e file.",
  "approvals.before.autoTitle": "Revisione automatica",
  "approvals.before.autoEnforced": "Un amministratore lo richiede.",
  "approvals.before.autoLine":
    "Prima che un membro faccia qualcosa che potrebbe toccare i tuoi account o condividere informazioni, {product} la confronta con la tua richiesta e le tue regole. Se non riesce a stabilirlo, lo chiede a te.",
  "approvals.before.hostTitle": "Comandi sul tuo computer",
  "approvals.before.hostLimited":
    "Un amministratore limita questa opzione a «{limit}».",
  "approvals.before.hostLine":
    "L'app desktop di {product} ti mostra comunque ogni comando prima che venga eseguito.",
  "approvals.every.lead":
    "Vince la regola più restrittiva tra quelle che corrispondono. Una regola «chiedi» prevale su una regola «consenti». Le regole del team sono bloccate. Password e impostazioni di sicurezza passano sempre a te, e così i pagamenti, a meno che tu non attivi l'Accesso completo per un membro qui sotto. Le regole per un solo membro sono su",
  "approvals.every.botPage": "la pagina di quel membro",
  "approvals.every.title": "Regole per ogni membro",
  "approvals.every.empty": "Ancora nessuna regola.",
  "approvals.other.lead":
    "Queste non corrispondono a nessun membro che puoi aprire. Valgono comunque per ogni membro a cui corrispondono. Rimuovi quelle che non vuoi.",
  "approvals.other.title": "Regole per altri membri",
  "approvals.page.description":
    "Scegli quando i tuoi membri chiedono prima di cambiare qualcosa. Le regole qui valgono per tutti.",
  "approvals.admin.description":
    "Che cosa devono chiedere i membri di ciascuna persona prima di agire, le regole per tutti e le richieste di usare account condivisi.",
  "approvals.team.title": "Impostazioni del team",
  "approvals.team.enforce": "Richiedi la revisione automatica per tutti",
  "approvals.team.custom": "Lascia che le persone impostino regole personali",
  "approvals.team.hostTitle": "Comandi sui computer dei membri, al massimo",
  "approvals.team.hostLine":
    "L'impostazione più restrittiva di una persona vale comunque.",
  "approvals.team.rulesLead":
    "Valgono per i membri di ogni persona. Le persone non possono cambiarle.",
  "approvals.team.rulesTitle": "Regole del team",
  "approvals.team.empty": "Nessuna regola del team.",
  "approvals.team.addRule": "Aggiungi una regola del team",
  "approvals.shared.title": "Richieste di account condivisi",
  "approvals.shared.wants": "{bot} vuole l'account condiviso {account}",
  "approvals.shared.why.refusedCall":
    "Un'azione è stata bloccata. Questo membro raggiunge più persone di quelle approvate.",
  "approvals.shared.why.publish":
    "Il suo proprietario ha esteso chi può raggiungerlo.",
  "approvals.shared.why.trigger":
    "Il suo proprietario ha aggiunto un trigger che permette a messaggi esterni di guidarlo.",
  "approvals.shared.why.grant": "Gli sono state date le azioni dell'app.",
  "approvals.shared.now": "Ora:",
  "approvals.shared.notApproved": "Non approvato",
  "approvals.shared.asked": "Richiesto:",
  "approvals.shared.approve": "Approva",
  "approvals.shared.decline": "Rifiuta",
  "tasks.updated": "Aggiornato {ago}",
  "routines.status.running": "In corso",
  "routines.status.succeeded": "Riuscita",
  "routines.status.failed": "Non riuscita",
  "routines.status.skipped": "Saltata",
  "routines.status.waiting": "In attesa di te",
  "routines.status.missed": "Persa",
  "routines.history.empty":
    "Ancora nessuna esecuzione. Una esecuzione compare qui quando una routine è partita, o dopo che premi Esegui ora.",
  "routines.history.aBot": "Un membro",
  "routines.history.latest": {
    one: "Mostro l'ultima esecuzione.",
    other: "Mostro le ultime {count} esecuzioni.",
  },
  "routines.history.deleted": "Una routine che nel frattempo è stata eliminata",
  "routines.history.waitingNote":
    "In attesa della tua approvazione. Apri la conversazione per rispondere.",
  "responsibilities.status.completed": "Completato",
  "responsibilities.summary.paused": "Niente la avvia finché non la riprendi",
  "responsibilities.summary.trigger": "trigger {kind}",
  "responsibilities.summary.starts": "Parte con {starts}",
  "responsibilities.summary.asked": "Parte quando glielo chiedi",
  "responsibilities.source.manual": "Manuale",
  "responsibilities.source.schedule": "Pianificazione",
  "responsibilities.source.connector": "App collegata",
  "responsibilities.progress": "Avanzamento",
  "responsibilities.lastResult": "Ultimo risultato",
  "responsibilities.activeOn": "I suoi eventi e trigger la avviano.",
  "responsibilities.activeOff": "In pausa. I suoi trigger non la avviano.",
  "responsibilities.runNowLine":
    "La esegue ora, per davvero. Il membro fa il lavoro e può pubblicare e compiere azioni.",
  "responsibilities.complete": "Completa",
  "responsibilities.completeLine":
    "Segnala come fatta. Dopo, niente la avvia più.",
  "responsibilities.field.title": "Titolo",
  "responsibilities.field.instruction": "Istruzione",
  "responsibilities.field.criteria": "Criteri di riuscita",
  "responsibilities.events": "Eventi",
  "responsibilities.saving": "Salvataggio…",
  "responsibilities.run.queued": "In coda",
  "responsibilities.run.waiting":
    "In attesa {kind}. Rispondi in cima alla pagina di questo membro o nella conversazione.",
  "responsibilities.runs": "Esecuzioni",
  "responsibilities.viewRuns": "Mostra le esecuzioni",
  "responsibilities.hideRuns": "Nascondi le esecuzioni",
  "passwords.description":
    "Gli accessi che hai salvato quando hai fatto entrare un membro in un sito. Confermi tu ogni uso, a meno che tu non abbia impostato un accesso da digitare senza scheda, e non vengono inseriti nelle conversazioni. La password viene digitata sul computer del membro: salva solo accessi che sei disposto ad affidargli.",
  "passwords.saved": "Accessi salvati",
  "passwords.loadError":
    "Non sono riuscito a caricare le tue password. Ricarica la pagina.",
  "passwords.off":
    "Un amministratore ha disattivato le password salvate. I tuoi accessi restano salvati ma non verranno proposti.",
  "passwords.empty":
    "Nessun accesso salvato. Scegli Salva in Password quando fai entrare un membro in un sito.",
  "passwords.lastUsed": "ultimo uso {date}",
  "passwords.neverUsed": "mai usato",
  "passwords.deleteAria": "Elimina l'accesso per {origin}",
  "passwords.noCard.open": "Digita senza scheda",
  "passwords.noCard.title": "Digita questo accesso senza scheda",
  "passwords.noCard.body":
    "Dopo un messaggio che invii in chat, FreeDuet digita questo accesso su {origin} quando il membro che scegli chiede di accedere lì. Tu non premi nulla.",
  "passwords.noCard.cost":
    "Il suo computer viene reimpostato ora, e così esce da tutti i siti. Finché è attivo non esegue comandi e non controlla né disegna pagine. Vale per tutti quelli che usano il membro, che possono usare i siti in cui resta collegato.",
  "passwords.noCard.risk":
    "La password viene digitata sul computer del membro, in una pagina scelta dal membro. Attivalo solo per un accesso che sei disposto ad affidargli.",
  "passwords.noCard.member": "Membro",
  "passwords.noCard.confirm": "Reimposta e attiva",
  "passwords.noCard.on": "Digitato senza scheda per {member}",
  "passwords.noCard.unfinished":
    "Non completato. {member} non esegue comandi finché non riprovi o lo disattivi.",
  "passwords.noCard.failed":
    "L'ultimo tentativo per {member} non è riuscito, quindi ti viene chiesto di nuovo. Disattivalo e riattivalo per riprovare.",
  "passwords.noCard.retry": "Riprova",
  "passwords.noCard.off": "Disattiva",
  "passwords.noCard.offBody":
    "Il computer di {member} viene reimpostato, e così esce da tutti i siti. Poi può di nuovo eseguire comandi.",
  "passwords.noCard.offConfirm": "Reimposta e disattiva",
  "passwords.noCard.orphan":
    "L'accesso salvato è stato eliminato. {member} non esegue ancora comandi.",
  "passwords.noCard.loadError":
    "Impossibile caricare gli interruttori senza scheda.",
  "settings.notificationsPage":
    "Dove ti raggiungono gli aggiornamenti dei tuoi membri quando non ci sei. Quanto invia ogni membro lo imposti nella sua pagina.",
  "fullaccess.label.noPayments": "Accesso completo senza pagamenti",
  "fullaccess.label.full": "Accesso completo",
  "fullaccess.off": "Disattivato",
  "fullaccess.description":
    "Sicuro per impostazione predefinita: i tuoi membri chiedono prima di inviare, pagare, firmare, prenotare o eliminare. Per ogni membro puoi scegliere di lasciargli fare queste cose senza chiedere.",
  "fullaccess.offTerm": "Disattivato:",
  "fullaccess.offText":
    "il membro chiede prima di inviare, pagare, firmare, prenotare o eliminare.",
  "fullaccess.noPaymentsTerm": "Accesso completo senza pagamenti:",
  "fullaccess.noPaymentsText":
    "invia, firma, prenota ed elimina senza chiedere. Pagamenti e acquisti chiedono comunque a te.",
  "fullaccess.fullTerm": "Accesso completo:",
  "fullaccess.fullText":
    "paga e acquista anche senza chiedere. Non c'è alcun limite all'importo finché non esistono i limiti di spesa (previsti per la v0.4).",
  "fullaccess.askTitle": "Dare a {name} «{label}»?",
  "fullaccess.give": "Dai «{label}»",
  "fullaccess.full.p1":
    "{name} invierà, pagherà, firmerà, prenoterà ed eliminerà senza chiederti prima. Può agire su ciò che legge, come un'email o una pagina web, quindi attivalo solo se ti fidi di lui in questo.",
  "fullaccess.full.p2":
    "Non c'è alcun limite all'importo che può pagare: i limiti di spesa non esistono ancora (sono previsti per la v0.4). Per far chiedere sempre a te pagamenti e acquisti, scegli invece Accesso completo senza pagamenti.",
  "fullaccess.full.p3":
    "Password e impostazioni di sicurezza richiedono comunque te. Quando è configurato un revisore automatico, legge anche una volta ogni comando e script che il membro esegue sul suo computer, anche se hai disattivato il revisore; quando non ce n'è nessuno, i comandi non vengono letti. Vale per ciò che chiedi nelle tue chat, non per routine o check-in. Puoi disattivarlo in qualsiasi momento e si ferma subito.",
  "fullaccess.noPayments.p1":
    "{name} invierà, firmerà, prenoterà ed eliminerà senza chiederti prima. Pagamenti e acquisti chiedono comunque a te. Può agire su ciò che legge, come un'email o una pagina web, quindi attivalo solo se ti fidi di lui in questo.",
  "fullaccess.noPayments.p2":
    "L'app riconosce un pagamento con i suoi controlli integrati, quindi anche un messaggio che si limita a nominare un pagamento può chiedere, e un pagamento scritto in modo insolito potrebbe non essere riconosciuto. Password e impostazioni di sicurezza richiedono comunque te. Quando è configurato un revisore automatico, legge anche una volta ogni comando e script che il membro esegue sul suo computer per una password, un'impostazione di sicurezza o un pagamento fatto così, anche se hai disattivato il revisore; quando non ce n'è nessuno, i comandi non vengono letti. Vale per ciò che chiedi nelle tue chat, non per routine o check-in. Puoi disattivarlo in qualsiasi momento e si ferma subito.",
  "fullaccess.noBots": "Ancora nessun membro.",
  "fullaccess.legend": "Accesso per {name}",
  "fullaccess.radioAria": "{label} per {name}",
  "fullaccess.summary.off":
    "Chiede prima di inviare, pagare, firmare, prenotare o eliminare.",
  "fullaccess.summary.noPayments":
    "Agisce senza chiedere, tranne che pagamenti e acquisti chiedono comunque a te. Dal {since}.",
  "fullaccess.summary.full":
    "Agisce senza chiedere, pagamenti compresi, senza alcun limite all'importo. Dal {since}.",
  "fullaccess.doneTitle": "Fatto senza chiedere",
  "fullaccess.doneDescription":
    "Che cosa ha fatto senza chiederti un membro con Accesso completo, dal più recente.",
  "fullaccess.nothingYet": "Ancora niente.",
  "fullaccess.all.title": "Modalità automatica",
  "fullaccess.all.description":
    "Imposta l'accesso completo per tutti i tuoi membri in una volta, invece di uno per uno. Imposta solo la scelta di ogni membro qui sotto, per te soltanto; dopo puoi comunque cambiare un membro alla volta.",
  "fullaccess.all.open": "Imposta per tutti i membri",
  "fullaccess.all.dialogDescription":
    "Le stesse tre scelte del singolo membro. Password e impostazioni di sicurezza restano a te, e vale solo per quello che chiedi nelle tue chat.",
  "fullaccess.all.off": "Disattivata",
  "fullaccess.all.noPayments": "Automatica senza pagamenti",
  "fullaccess.all.full": "Automatica completa",
  "fullaccess.all.offText":
    "Ogni membro torna a chiederti prima di inviare, pagare, firmare, prenotare o eliminare.",
  "fullaccess.all.noPayments.p1":
    "Ogni membro invierà, firmerà, prenoterà ed eliminerà senza chiederti prima. Pagamenti e acquisti te li chiedono ancora. Un membro può agire su ciò che legge, come un'email o una pagina web: scegli questa opzione solo se ti fidi di tutti.",
  "fullaccess.all.full.p1":
    "Ogni membro invierà, pagherà, firmerà, prenoterà ed eliminerà senza chiederti prima. Un membro può agire su ciò che legge, come un'email o una pagina web: scegli questa opzione solo se ti fidi di tutti.",
  "fullaccess.all.fullWarning":
    "Attenzione: automatica completa per tutti i membri",
  "fullaccess.all.understood":
    "Ho capito e voglio che ogni membro agisca senza chiedere, pagamenti compresi.",
  "fullaccess.all.later":
    "Un membro che aggiungi dopo parte con questa opzione disattivata, finché non la imposti.",
  "fullaccess.all.apply": "Applica: {label}",
  "approvals.audience.owner": "Solo il suo proprietario",
  "approvals.audience.team": "Tutti",
  "approvals.audience.outside": ", e input dall'esterno",
  "approvals.audience.nobody": "Nessuno indicato",
  "approvals.audience.groups": {
    one: "Il gruppo {names}",
    other: "I gruppi {names}",
  },
  "approvals.audience.people": {
    one: "{count} persona",
    other: "{count} persone",
  },
  "approvals.audience.join": "{a} e {b}",
  "approvals.card.waiting": "In attesa del tuo ok",
  "approvals.card.waitingAria": "In attesa della tua approvazione",
  "approvals.card.needsYou": "Serve una tua decisione: {title}",
  "approvals.card.handedToYou": "Passato a te: {reason}",
  "approvals.card.refuse": "Rifiuta",
  "approvals.card.allowOnce": "Consenti una volta",
  "approvals.card.alwaysAllow": "Consenti sempre",
  "approvals.card.dontDoIt": "Non farlo",
  "approvals.card.iDidIt": "L'ho fatto io",
  "approvals.card.details": "Dettagli",
  "approvals.card.showLess": "Mostra meno",
  "approvals.card.showAll": "Mostra tutti i {count} caratteri",
  "approvals.card.receipt.allowOnce": "Consentito una volta da te",
  "approvals.card.receipt.allowAlways": "Sempre consentito",
  "approvals.card.receipt.deny": "Rifiutato da te",
  "approvals.card.receipt.handled": "L'hai fatto tu",
  "approvals.card.outcome.sent": "Inviata",
  "approvals.card.outcome.done": "Completata",
  "approvals.card.outcome.didntWork": "Non è riuscita",
  "approvals.card.outcome.refused": "Rifiutata",
  "approvals.card.outcome.allowed": "Consentita",
  "approvals.view.field.to": "A",
  "approvals.view.field.cc": "Cc",
  "approvals.view.field.bcc": "Ccn",
  "approvals.view.field.subject": "Oggetto",
  "approvals.view.field.rule": "La regola",
  "approvals.view.field.happens": "Cosa succede",
  "approvals.view.field.add": "Aggiungi",
  "approvals.view.field.remove": "Rimuovi",
  "approvals.view.field.messages": "Messaggi",
  "approvals.view.field.notFound": "Non trovati",
  "approvals.view.unknownSender": "Mittente sconosciuto",
  "approvals.view.noSubject": "(nessun oggetto)",
  "approvals.view.tool.writeFile": "Scrivi un file",
  "approvals.view.tool.readFile": "Leggi un file",
  "approvals.view.tool.listFiles": "Elenca i file",
  "approvals.view.tool.downloadFile": "Scarica un file",
  "approvals.view.tool.runCommand": "Esegui un comando",
  "approvals.view.tool.createRoutine": "Crea una routine",
  "approvals.view.tool.updateRoutine": "Modifica una routine",
  "approvals.view.tool.deleteRoutine": "Elimina una routine",
  "approvals.view.tool.createTrigger": "Crea un'attivazione",
  "approvals.view.app.routines": "Routine",
  "approvals.view.cron.daily": "Ogni giorno, ore {time}",
  "approvals.view.cron.weekly": "Ogni {day}, ore {time}",
  "approvals.view.cron.weekdays": "Dal lunedì al venerdì, ore {time}",
  "approvals.view.routine.instruction": "Istruzione",
  "approvals.view.routine.schedule": "Orario",
  "approvals.view.routine.timezone": "Fuso orario",
  "approvals.view.routine.timezoneUtcDefault": "UTC (nessun fuso indicato)",
  "approvals.view.routine.channel": "Canale",
  "approvals.view.routine.enabled": "Attiva",
  "approvals.view.routine.skipWhenQuiet": "Salta se non c'è niente di nuovo",
  "approvals.view.routine.kind": "Tipo",
  "approvals.view.routine.listens": "Ascolta",
  "approvals.view.routine.field": "Campo",
  "approvals.view.routine.equals": "Uguale a",
  "approvals.view.routine.repository": "Archivio del codice",
  "approvals.view.routine.senders": "Mittenti",
  "approvals.view.routine.team": "Squadra",
  "approvals.view.routine.mode": "Modalità",
  "approvals.view.routine.channels": "Canali",
  "approvals.view.routine.phrases": "Frasi",
  "approvals.view.routine.reactions": "Reazioni",
  "approvals.view.arg.path": "Percorso",
  "approvals.view.arg.contents": "Contenuto",
  "approvals.view.arg.url": "URL",
  "approvals.view.arg.query": "Ricerca",
  "approvals.view.arg.name": "Nome",
  "approvals.view.arg.file": "File",
  "approvals.view.arg.folder": "Cartella",
  "approvals.view.arg.command": "Comando",
  "access.req.title": "Richieste",
  "access.req.loadError":
    "Impossibile caricare le richieste di accesso. Ricarica la pagina.",
  "access.req.descApp":
    "Persone che chiedono questa app. Approva fa subito ciò che hanno chiesto.",
  "access.req.descAll":
    "Persone che chiedono di attivare un'app, darla a un membro o collegarla. Approva fa subito ciò che hanno chiesto.",
  "access.req.aBot": "un membro",
  "access.req.theBot": "il membro",
  "access.req.somebody": "Qualcuno",
  "access.req.enable": "Attivare {app} per {bot}",
  "access.req.grantMore": "Dare a {bot} altro di {app}: {list}",
  "access.req.grant": "Dare {app} a {bot}",
  "access.req.connectShared": "Collegare l'account condiviso di {app}",
  "access.req.asked": "{who} ha chiesto {when}{forBot}.",
  "access.req.forBot": ", per {bot}",
  "access.req.approving": "Approvo…",
  "access.req.botPage": "la pagina del membro sotto {app}",
  "access.req.toolRead": "{name} (sola lettura)",
  "access.req.toolWrite": "{name} (modifica qualcosa)",
  "access.req.gives":
    "Approvando dai a {bot} esattamente questi strumenti e nient'altro: {list}.",
  "access.req.readOnly":
    "Approvando dai a {bot} solo le azioni di sola lettura di {app}. Scegli le altre in {page}.",
  "access.req.canSend": {
    one: "{names} può inviare per conto della persona.",
    other: "{names} possono inviare ciascuno per conto della persona.",
  },
  "access.req.unreviewed": {
    one: "Nessun elenco verificato dice che cosa fa {names} in {app}, quindi potrebbe inviare per conto della persona.",
    other:
      "Nessun elenco verificato dice che cosa fanno {names} in {app}, quindi ciascuno potrebbe inviare per conto della persona.",
  },
  "access.req.neverGives": {
    one: "Approvando non si dà mai uno strumento di questo tipo: consentilo nelle impostazioni, in {page}.",
    other:
      "Approvando non si danno mai strumenti di questo tipo: consentili nelle impostazioni, in {page}.",
  },
  "access.req.and": "{a} e {b}",
  "passwords.saveTo": "Salva in Password",
  "passwords.httpsOnly":
    "Gli accessi salvati si usano solo su indirizzi https, perché con http la password può essere letta lungo il percorso.",
  "passwords.exampleKey":
    "Questa installazione usa ancora la chiave di esempio pubblica: non vengono salvati nuovi accessi, e chi ha una copia del suo database potrebbe leggere una password già salvata. Per cambiarla, ferma FreeDuet, esegui bun scripts/rekey-vault.ts nella cartella openbot e segui i passaggi. Non modificare la chiave a mano: gli accessi salvati non si aprirebbero più.",
  "responsibilities.run.waitKind.approval": "della tua approvazione",
  "responsibilities.run.waitKind.question": "della tua risposta",
  "responsibilities.run.waitKind.handoff": "del tuo intervento",
  "responsibilities.run.waitKind.signIn": "del tuo accesso",
  "responsibilities.run.waitKind.other": "di te",
  "responsibilities.new.description":
    "Un obiettivo continuo. Il membro ci lavora nella conversazione che scegli.",
  "responsibilities.new.chooseConversation": "Scegli una conversazione",
  "responsibilities.new.loadMore": "Carica altre conversazioni",
  "responsibilities.new.titleExample": "Tieni aggiornato il report clienti",
  "responsibilities.new.criteriaExample":
    "Il report contiene il grafico del trimestre in corso e un link alla fonte.",
  "responsibilities.new.eventSource": "Origine degli eventi",
  "responsibilities.new.source.none": "Esegui su richiesta",
  "responsibilities.new.githubHelp":
    "Gli eventi arrivano dai repository che hai collegato in {link}.",
  "responsibilities.new.eventType": "Tipo di evento",
  "responsibilities.new.creating": "Creo…",
  "responsibilities.new.create": "Crea responsabilità",
  "triggers.kind.email": "E-mail",
  "triggers.help.webhook":
    "Invia un POST con JSON a questo URL con l'header Authorization, oppure con gli header di firma Standard Webhooks. Un 200 significa che è stato ricevuto, non che l'esecuzione è finita.",
  "triggers.help.github":
    "In Settings → Webhooks del repository imposta come payload URL questo URL, come content type application/json e come secret la chiave.",
  "triggers.help.linear":
    "In Linear, Settings → API → Webhooks: imposta l'URL, poi incolla qui il segreto di firma che Linear mostra.",
  "triggers.help.sentry":
    "In un'integrazione interna di Sentry imposta l'URL del webhook, poi incolla qui il client secret dell'integrazione.",
  "triggers.help.pagerduty":
    "In PagerDuty, Integrations → Generic Webhooks (v3): imposta l'URL, poi incolla qui il segreto mostrato alla creazione.",
  "triggers.help.email":
    "Invia o inoltra un'email a questo indirizzo per avviare un'esecuzione.",
  "triggers.help.slack":
    "Parte con gli eventi Slack che questo membro riceve. I messaggi inviati prima di aggiungere il trigger vengono ignorati.",
  "triggers.slack.mention": "Il membro viene menzionato",
  "triggers.slack.phrase": "Un messaggio contiene una frase",
  "triggers.slack.reaction": "Viene aggiunta una reazione",
  "triggers.slack.message": "Qualsiasi messaggio",
  "triggers.f.inChannels": "nei canali {channels}",
  "triggers.f.everyChannel": "in ogni canale in cui c'è il membro",
  "triggers.f.mention": "quando il membro viene menzionato",
  "triggers.f.anyMessage": "a qualsiasi messaggio",
  "triggers.f.phrases": "sui messaggi che contengono {phrases}",
  "triggers.f.or": " o ",
  "triggers.f.reactions": "sulle reazioni",
  "triggers.f.slack": "{what} {where} (spazio di lavoro {team})",
  "triggers.f.events": "eventi {types}",
  "triggers.f.everyEvent": "ogni evento",
  "triggers.f.where": "dove {path} = {equals}",
  "triggers.f.from": "da {from}",
  "triggers.f.fromSenders": "da {senders} (autenticati)",
  "triggers.title": "Trigger",
  "triggers.add": "Aggiungi trigger",
  "triggers.notActive.paused":
    "Questa responsabilità è in pausa. I suoi trigger non la avviano.",
  "triggers.notActive.completed":
    "Questa responsabilità è completata. I suoi trigger non la avviano.",
  "triggers.none":
    "Nessun trigger. Parte quando premi Esegui ora, o con gli eventi qui sopra.",
  "triggers.removeForGood": "Rimuovi per sempre",
  "triggers.keep": "Tieni",
  "triggers.runOnAria": "Esegui con questo trigger {kind}",
  "triggers.postTo": "POST a",
  "triggers.copyUrl": "Copia URL",
  "triggers.copyAddress": "Copia indirizzo",
  "triggers.emailOff":
    "L'email non è ancora configurata su {product}, quindi questo indirizzo non può ricevere posta. Deve attivarla un amministratore.",
  "triggers.key": "Chiave",
  "triggers.copyKey": "Copia chiave",
  "triggers.copyHeader": "Copia header",
  "triggers.showKey": "Mostra chiave",
  "triggers.replaceKey": "Sostituisci chiave",
  "triggers.secretSaved": "Segreto di firma salvato",
  "triggers.secretWaiting": "In attesa del segreto di firma",
  "triggers.secret": "Segreto di firma",
  "triggers.pasteNew": "Incolla un nuovo segreto per sostituirlo",
  "triggers.paste": "Incolla il segreto di firma",
  "triggers.saveSecret": "Salva segreto",
  "triggers.addDescription":
    "Qualcosa fuori da {product} che avvia questa responsabilità.",
  "triggers.slackTeam": "ID del team Slack",
  "triggers.fireOn": "Scatta quando",
  "triggers.phrases": "Frasi (separate da virgole)",
  "triggers.reactions": "Reazioni (vuoto: qualsiasi)",
  "triggers.channelIds": "ID dei canali (vuoto: tutti quelli del membro)",
  "triggers.eventTypes": "Tipi di evento",
  "triggers.onlyWhen": "Solo quando il campo",
  "triggers.equals": "è uguale a",
  "triggers.repository": "Repository (facoltativo)",
  "triggers.senders": "Mittenti consentiti (vuoto: nessuno)",
  "triggers.secretLater": "Segreto di firma (si può aggiungere dopo)",
  "triggers.adding": "Aggiungo…",
  "triggers.addKind": "Aggiungi trigger {kind}",
  "triggers.example.webhook": "deploy.finished (vuoto: qualsiasi)",
  "routines.cal.intro":
    "I prossimi {days} giorni, per le routine attive. Gli orari sono nel tuo fuso orario.",
  "routines.cal.none":
    "Ancora nessuna routine, quindi non c'è nulla in programma.",
  "routines.cal.noneOn":
    "Nessuna di queste routine è attiva, quindi nessuna verrà eseguita.",
  "routines.cal.nothing":
    "Non c'è nulla in programma nei prossimi {days} giorni.",
  "routines.cal.truncated":
    "Sono elencate solo le prime {max} esecuzioni di questi {days} giorni.",
  "routines.cal.paused": {
    one: "{count} routine in pausa, quindi non è elencata qui. Attivala per vedere quando viene eseguita.",
    other:
      "{count} routine in pausa, quindi non sono elencate qui. Attivane una per vedere quando viene eseguita.",
  },
  "routines.week.nothing":
    "Non c'è nulla in programma per il resto di questa settimana.",
  "routines.week.label": "Questa settimana",
  "routines.week.today": "oggi",
  "routines.week.now": "Adesso, {time}",
  "routines.week.next": "Prossima:",
  "routines.week.nothingElse": "Nient'altro in programma questa settimana.",
  "routines.week.truncated":
    "Sono elencate solo le prime esecuzioni dei prossimi giorni, quindi una routine molto frequente potrebbe non comparire ogni giorno.",
  "routines.week.historyError":
    "Non è stato possibile caricare le esecuzioni già avvenute, quindi non sono mostrate.",
  "routines.week.note":
    "Gli orari sono nel tuo fuso orario. Una routine che parte più spesso di una volta all'ora compare come un unico blocco per il giorno.",
  "routines.week.summary": "{count} esecuzioni, ogni ~{minutes} min",
  "routines.week.gone": "{label}, conversazione eliminata",
  "routines.card.label": "Scheda della routine",
  "routines.card.cancelled": "Routine annullata",
  "routines.card.readError": "Non è stato possibile leggere questa routine.",
  "routines.card.reading": "Leggo questa routine…",
  "routines.card.gone": "Questa routine non esiste più",
  "routines.card.cannotSend":
    "Questa conversazione non può ricevere un messaggio adesso. Scrivi la modifica nella casella dei messaggi qui sotto.",
  "routines.card.confirm": "Annullare questa routine?",
  "routines.card.yes": "Sì, annullala",
  "routines.card.no": "No, tienila",
  "routines.card.pause": "Metti in pausa",
  "routines.card.resume": "Riprendi",
  "routines.card.edit": "Modifica",
  "routines.card.whatChange": "Che cosa vuoi cambiare?",
  "routines.card.send": "Invia la modifica",
  "routines.card.writeBelow":
    "Scrivi la modifica nella casella dei messaggi qui sotto.",
  "routines.card.close": "Chiudi",
  "admin.boundaries.title": "Limiti",
  "admin.boundaries.descLead":
    "Che cosa può e non può fare un membro con il suo computer. Ogni azione viene controllata prima che avvenga. I rifiuti compaiono in",
  "admin.boundaries.descAudit": "Registro",
  "admin.boundaries.descTail": "con la regola che li ha rifiutati.",
  "admin.boundaries.whenTitle": "Quando una regola corrisponde",
  "admin.boundaries.whenDesc":
    "Blocca l'azione, oppure registrala e lasciala passare. Registrare ti permette di provare una regola sull'attività reale prima che rifiuti qualcosa.",
  "admin.boundaries.modeEnforce": "Blocca l'azione",
  "admin.boundaries.modeRecord": "Registrala e permettila",
  "admin.boundaries.modeEnforceNote":
    "Il membro viene fermato e gli viene detto quale regola l'ha rifiutato.",
  "admin.boundaries.modeRecordNote":
    "Niente viene fermato. Ogni corrispondenza viene registrata come se fosse stata rifiutata.",
  "admin.boundaries.neverTitle": "I membri non possono mai",
  "admin.boundaries.neverLead":
    "Controllate per prime. Una corrispondenza ferma l'azione e al membro viene detto quale regola l'ha rifiutata. Le regole sono in CEL. Possono controllare",
  "admin.boundaries.neverMid1": ", l'elemento, il tasto",
  "admin.boundaries.neverMid2": "premuto, il file, il",
  "admin.boundaries.neverMid3": "eseguito, e",
  "admin.boundaries.neverMid4": "per gli strumenti esterni.",
  "admin.boundaries.neverMid5": "dice che cosa ha avviato l'esecuzione:",
  "admin.boundaries.neverTail":
    "Un'esecuzione programmata agisce come il suo proprietario, quindi",
  "admin.boundaries.neverTail2":
    "da solo non te lo dice. Una regola che non si può valutare conta come una corrispondenza. Un errore di battitura non lascia mai passare un'azione.",
  "admin.boundaries.or": "oppure",
  "admin.boundaries.noRules":
    "Nessuna regola. Ogni azione è permessa e registrata.",
  "admin.boundaries.remove": "Rimuovi",
  "admin.boundaries.ruleLabel": "Una regola, scritta in CEL",
  "admin.boundaries.testing": "Prova in corso…",
  "admin.boundaries.testFirst": "Prova prima",
  "admin.boundaries.addRule": "Aggiungi regola",
  "admin.boundaries.preset.form": "Non inviare mai un modulo",
  "admin.boundaries.preset.formCost":
    "Impedisce al membro di premere Invio anche altrove. Un modulo può partire da Invio in qualsiasi campo. Non copre la scelta in un menu o in un campo data, la cui modifica può inviare un modulo da sola.",
  "admin.boundaries.preset.password": "Non scrivere mai in un campo password",
  "admin.boundaries.preset.passwordCost":
    "Un campo password con un'etichetta diversa non è coperto. La regola guarda l'etichetta.",
  "admin.boundaries.preset.social": "Stai lontano dai social network",
  "admin.boundaries.preset.socialCost":
    "Solo questi due host. Un link che ci porta da un altro sito è permesso.",
  "admin.boundaries.otherwiseTitle": "Altrimenti possono",
  "admin.boundaries.otherwiseDesc":
    "Vale per tutto ciò che l'elenco qui sopra non ha preso. Un elenco vuoto qui non permette nulla, e ogni azione viene rifiutata.",
  "admin.boundaries.allowAll": "true, tutto ciò che non è rifiutato sopra",
  "admin.boundaries.saved":
    "Salvato. Vale dalla prossima azione di qualsiasi membro.",
  "admin.boundaries.footer":
    "Le modifiche valgono dalla prossima azione di qualsiasi membro. Restano dopo un riavvio.",
  "admin.boundaries.dry.none":
    "Non ci sono ancora azioni del computer registrate su cui provare. La regola è valida. Vedrai che cosa corrisponde quando i membri avranno agito.",
  "admin.boundaries.dry.zero":
    "Provata sulle ultime {scanned} azioni registrate. Questa regola non ne avrebbe rifiutata nessuna. Potrebbe comunque corrispondere a quelle future.",
  "admin.boundaries.dry.some":
    "Provata sulle ultime {scanned} azioni registrate. Questa regola ne avrebbe rifiutate {refused}.",
  "admin.boundaries.dry.wouldRefuse": "Rifiuterebbe",
  "admin.boundaries.dry.wouldAllow": "Ora permetterebbe",
  "admin.boundaries.dry.on": "su «{name}»",
  "admin.boundaries.dry.running": "eseguendo",
  "admin.boundaries.dry.touching": "toccando {file}",
  "admin.boundaries.dry.first":
    "Mostro i primi {shown}. Il conteggio qui sopra riguarda tutto ciò che è stato controllato.",
  "admin.people.title": "Persone",
  "admin.people.desc":
    "Tutti quelli che hanno effettuato l'accesso. Gli amministratori possono aprire queste schermate. Tutti gli altri parlano con i membri.",
  "admin.people.whoTitle": "Chi c'è",
  "admin.people.whoDesc":
    "Gli indirizzi in INITIAL_ADMIN_EMAILS sono sempre amministratori. Qui non puoi modificarli.",
  "admin.people.stopped": {
    one: "Fermato {count} computer",
    other: "Fermati {count} computer",
  },
  "admin.people.stoppedFailed": ". {failed} non si sono potuti fermare",
  "admin.people.disksKept": ". I loro dischi vengono conservati.",
  "admin.people.searchLabel": "Cerca persone",
  "admin.people.searchPlaceholder": "Cerca per nome o indirizzo",
  "admin.people.loadError":
    "Non è stato possibile caricare le persone. Ricarica la pagina.",
  "admin.people.noMatch": 'Nessuno corrisponde a "{query}".',
  "admin.people.nobody":
    "Nessuno ha ancora effettuato l'accesso. Le persone compariranno qui quando lo faranno.",
  "admin.people.lastSignedIn": "ultimo accesso {date}",
  "admin.people.neverSignedIn": "mai effettuato l'accesso",
  "admin.people.noProvider": "nessun provider",
  "admin.people.accessRemoved": "Accesso rimosso",
  "admin.people.adminByConfig": "Amministratore per configurazione",
  "admin.people.stopComputers": "Ferma i computer",
  "admin.people.restore": "Ripristina",
  "admin.people.remove": "Rimuovi",
  "admin.people.adminSwitch": "Amministratore: {email}",
  "admin.people.loading": "Caricamento…",
  "admin.people.showMore": "Mostra altro",
  "admin.boundaries.and": "e",
  "admin.credentials.title": "Credenziali",
  "admin.credentials.add": "Aggiungi credenziale",
  "admin.credentials.desc":
    "Chiavi e token di questa installazione. {product} non mostra mai un segreto dopo che è stato salvato.",
  "admin.credentials.dialogDesc":
    "Salvata per questa installazione. Non vedrai più il segreto.",
  "admin.credentials.type": "Tipo",
  "admin.credentials.model": "Modello",
  "admin.credentials.connector": "Connettore",
  "admin.credentials.provider": "Fornitore",
  "admin.credentials.keyId": "ID della chiave",
  "admin.credentials.secret": "Segreto",
  "admin.credentials.replaces":
    "Questa chiave ha già una credenziale attiva. Salvando la sostituisci e quella vecchia viene revocata.",
  "admin.credentials.saveError":
    "Non è stato possibile salvare la credenziale. Riprova.",
  "admin.credentials.cancel": "Annulla",
  "admin.credentials.saving": "Salvataggio…",
  "admin.credentials.save": "Salva la credenziale",
  "admin.credentials.savedTitle": "Credenziali salvate",
  "admin.credentials.loadError":
    "Non è stato possibile caricare le credenziali. Ricarica la pagina.",
  "admin.credentials.empty":
    "Ancora nessuna credenziale. Aggiungine una con «Aggiungi credenziale».",
  "admin.credentials.revoked": "revocata",
  "admin.credentials.active": "attiva",
  "admin.credentials.revoke": "Revoca",
  "admin.idp.title": "Provider di identità",
  "admin.idp.add": "Aggiungi un provider",
  "admin.idp.desc":
    "Il provider SAML o OpenID Connect della tua azienda. Le persone accedono con la loro email, e il dominio dell'email sceglie il provider.",
  "admin.idp.registeredTitle": "Registrati",
  "admin.idp.registeredDesc":
    "Google, Microsoft e Okta si impostano nell'ambiente. Qui non compaiono.",
  "admin.idp.loadError":
    "Non è stato possibile caricare i provider di identità. Ricarica la pagina.",
  "admin.idp.empty":
    "Ancora nessun provider di identità. Aggiungine uno con i metadati che ti dà il tuo team di identità.",
  "admin.idp.remove": "Rimuovi",
  "admin.idp.dialogTitle": "Aggiungi un provider di identità",
  "admin.idp.name": "Nome",
  "admin.idp.domain": "Dominio email",
  "admin.idp.domainNote":
    "Chiunque abbia un indirizzo su questo dominio accede da qui. Separa più domini con delle virgole.",
  "admin.idp.issuer": "Emittente",
  "admin.idp.signOnUrl": "URL di accesso",
  "admin.idp.metadata": "Metadati XML",
  "admin.idp.metadataNote":
    "Il file che ti dà il tuo team di identità. Include il certificato di firma.",
  "admin.idp.clientId": "ID client",
  "admin.idp.clientSecret": "Segreto del client",
  "admin.idp.cancel": "Annulla",
  "admin.idp.adding": "Aggiunta in corso…",
  "admin.idp.addShort": "Aggiungi",
  "admin.audit.decision.bot.declined": "Il membro ha rifiutato",
  "admin.audit.decision.agent.stream_stalled":
    "Il membro ha smesso di rispondere",
  "admin.audit.decision.computer.policy_loaded": "Limiti all'avvio",
  "admin.audit.decision.computer.isolation_loaded": "Isolamento all'avvio",
  "admin.audit.decision.computer.control_taken":
    "Una persona ha preso il controllo",
  "admin.audit.decision.computer.control_released":
    "Il controllo è tornato al membro",
  "admin.audit.decision.computer.help_requested": "Il membro ha chiesto aiuto",
  "admin.audit.decision.computer.secret_requested":
    "Il membro ha chiesto un segreto",
  "admin.audit.decision.computer.secret_supplied":
    "Una persona ha fornito un segreto",
  "admin.audit.decision.computer.reset": "Il computer è stato reimpostato",
  "admin.audit.decision.computer.updated": "Il computer è stato aggiornato",
  "admin.audit.decision.computer.stopped": "Una persona ha premuto stop",
  "admin.audit.decision.component.granted": "Concesso a questo membro",
  "admin.audit.decision.component.revoked": "Tolto a questo membro",
  "admin.audit.decision.component.published":
    "Pubblicato. Ogni membro può usarlo",
  "admin.audit.decision.component.unpublished":
    "Ritirato. Nessun membro può usarlo",
  "admin.audit.decision.component.draft_saved":
    "Bozza salvata, non ancora pubblicata",
  "admin.audit.decision.component.refused": "Rifiutato",
  "admin.audit.decision.component.function_granted": "Può leggerlo",
  "admin.audit.decision.component.function_revoked": "Non può più leggerlo",
  "admin.audit.decision.component.function_called": "Ha letto dati reali",
  "admin.audit.decision.component.function_refused": "Rifiutato",
  "admin.audit.decision.component.function_failed": "Non è riuscito a leggerlo",
  "admin.audit.decision.mcp.tools_discovered":
    "Strumenti offerti per un'esecuzione",
  "admin.audit.decision.mcp.call_succeeded":
    "Chiamato per conto di questo membro",
  "admin.audit.decision.mcp.call_rejected": "Bloccato",
  "admin.audit.decision.mcp.call_failed": "Il server non ha risposto",
  "admin.audit.decision.mcp.callback_refused":
    "Non è stato possibile confermare quale membro fosse",
  "admin.audit.decision.configuration.changed": "Configurazione modificata",
  "admin.audit.decision.credential.created": "Credenziale salvata",
  "admin.audit.discovery.under-floor":
    "Pochi strumenti, quindi sono stati offerti tutti",
  "admin.audit.discovery.nothing-declared":
    "Nessuna skill dichiara uno di questi strumenti",
  "admin.audit.discovery.unavailable":
    "Non è stato possibile scegliere, quindi sono stati offerti tutti",
  "admin.audit.discovery.nothing-chosen":
    "Nessuna skill applicata, quindi sono stati offerti tutti",
  "admin.audit.discovery.selected": "Scelti in base alla skill",
  "admin.audit.title": "Registro",
  "admin.audit.desc":
    "Ogni azione compiuta da un membro e ogni azione che la policy di questa installazione ha rifiutato.",
  "admin.audit.export": "Esporta CSV",
  "admin.audit.exporting": "Esportazione…",
  "admin.audit.refresh": "Aggiorna",
  "admin.audit.exportFailed":
    "Non è stato possibile esportare gli eventi. Riprova.",
  "admin.audit.filter.all": "Tutto",
  "admin.audit.filter.computer": "Azioni del computer",
  "admin.audit.filter.blocked": "Bloccate",
  "admin.audit.filter.didNot": "Non avvenute",
  "admin.audit.filter.nobody": "Senza nessuno a guardare",
  "admin.audit.capped":
    "Il file contiene i {count} eventi più recenti, non tutti. Restringi il filtro o le date per esportare il resto.",
  "admin.audit.loadError":
    "Non è stato possibile caricare il registro. Ricarica la pagina.",
  "admin.audit.empty": "Ancora nessun evento corrisponde a questo filtro.",
  "admin.audit.col.when": "Quando",
  "admin.audit.col.what": "Che cosa",
  "admin.audit.col.on": "Su",
  "admin.audit.col.bot": "Membro",
  "admin.audit.col.startedBy": "Avviata da",
  "admin.audit.col.decision": "Decisione",
  "admin.audit.by.routine": "Una routine",
  "admin.audit.by.handedOnBy": "Passata da {name}",
  "admin.audit.by.handedOn": "Passata",
  "admin.audit.by.memory": "Una fonte di memoria",
  "admin.audit.by.responsibility": "Una responsabilità",
  "admin.audit.by.deployment": "Questa installazione",
  "admin.audit.by.remote": "Un browser non abbinato al computer",
  "admin.audit.by.person": "Una persona",
  "admin.audit.routed.mention": "La persona ha scelto questo membro",
  "admin.audit.routed.default": "Inviata al membro predefinito",
  "admin.audit.routed.meant": "Inviata al membro a cui era destinata",
  "admin.audit.toolsOf": "{offered} strumenti su {granted}",
  "admin.audit.blocked": "Bloccata",
  "admin.audit.didNot": "Non avvenuta",
  "admin.audit.uncertain": "Esito incerto",
  "admin.audit.allowed": "Permessa",
  "admin.audit.reportedByBot": ", segnalato dal membro stesso",
  "admin.audit.dryRun": "prova: registrata, non applicata",
  "admin.nav.back": "Torna all'app",
  "admin.nav.overview": "Panoramica",
  "admin.nav.reach": "A che cosa possono accedere i membri",
  "admin.nav.do": "Che cosa possono fare i membri",
  "admin.nav.in": "Chi può entrare",
  "admin.nav.happened": "Che cosa è successo",
  "admin.nav.credentials": "Credenziali",
  "admin.nav.boundaries": "Limiti",
  "admin.nav.approvals": "Approvazioni",
  "admin.nav.computers": "Computer",
  "admin.nav.plugins": "Plugin",
  "admin.nav.skills": "Skill",
  "admin.nav.learning": "Apprendimento automatico",
  "admin.nav.components": "Componenti dell'interfaccia",
  "admin.nav.playground": "Area di prova",
  "admin.nav.people": "Persone",
  "admin.nav.idp": "Provider di identità",
  "admin.nav.audit": "Registro",
  "admin.enterprise.mode.allow_all": "Consenti tutto l'accesso alla rete",
  "admin.enterprise.mode.defaults_plus_allowlist":
    "Predefiniti più lista consentiti del team",
  "admin.enterprise.mode.allowlist_only": "Solo lista consentiti del team",
  "admin.enterprise.noPolicy":
    "Nessuna policy. I computer degli assistenti raggiungono tutto ciò che il cluster consente",
  "admin.enterprise.locked": " · bloccata",
  "admin.enterprise.loadError":
    "Non sono riuscito a caricare i controlli aziendali. Ricarica la pagina.",
  "admin.enterprise.title": "Controlli aziendali",
  "admin.enterprise.description":
    "Cosa possono usare le persone, come i computer dei membri raggiungono la rete e cosa viene registrato. Ogni modifica compare in Audit.",
  "admin.enterprise.signin.description":
    "Gli indirizzi in {env} possono sempre accedere con l'accesso social come via d'emergenza. Ognuno di questi accessi compare in Audit.",
  "admin.enterprise.signin.title": "Accesso",
  "admin.enterprise.sso.title": "Richiedi SSO",
  "admin.enterprise.sso.on":
    "Le persone possono accedere solo tramite un provider SAML o OpenID Connect registrato.",
  "admin.enterprise.sso.off":
    "Le persone possono accedere anche con Google, Microsoft o Okta.",
  "admin.enterprise.scim.title": "Provisioning SCIM",
  "admin.enterprise.scim.on":
    "URL base della directory {url} con il bearer token {env}. La rimozione dell'utente termina le sessioni, blocca l'indirizzo, ritira le credenziali dei connettori e ferma i suoi computer.",
  "admin.enterprise.scim.unsetUrl": "(imposta BETTER_AUTH_URL)",
  "admin.enterprise.scim.off":
    "Disattivato. Imposta {env} per accettare il provisioning da Okta, Entra o un'altra directory.",
  "admin.enterprise.on": "Attivo",
  "admin.enterprise.off": "Disattivato",
  "admin.enterprise.cap.description":
    "Ogni interruttore vale per tutta l'organizzazione. Un ruolo può sostituirlo e un gruppo della directory può ottenere una funzione che l'organizzazione ha disattivata.",
  "admin.enterprise.cap.title": "Funzioni",
  "admin.enterprise.cap.offFor":
    "Disattivata per tutti, a meno che un ruolo o un gruppo la attivi.",
  "admin.enterprise.over.title": "Eccezioni per ruolo e gruppo",
  "admin.enterprise.over.none":
    "Nessuna. Tutti ricevono gli interruttori qui sopra",
  "admin.enterprise.over.set": "{count} impostate",
  "admin.enterprise.net.description":
    "Dove possono connettersi i computer degli assistenti. Le modifiche raggiungono i computer in esecuzione in pochi secondi, senza riavvio. La policy di un gruppo sostituisce quella dell'organizzazione, a meno che sia bloccata.",
  "admin.enterprise.net.title": "Rete",
  "admin.enterprise.net.org": "Organizzazione",
  "admin.enterprise.net.group": "Gruppo: {name}",
  "admin.enterprise.net.addGroup": "Aggiungi una policy di gruppo",
  "admin.enterprise.mcp.description":
    "Con la lista consentiti attiva, gli assistenti possono chiamare strumenti solo sui server MCP approvati qui. Le chiamate a qualsiasi altro server vengono rifiutate.",
  "admin.enterprise.mcp.title": "Server MCP",
  "admin.enterprise.mcp.only": "Solo server approvati",
  "admin.enterprise.mcp.approved": "{count} approvati",
  "admin.enterprise.mcp.offDesc":
    "Disattivato. Gli assistenti possono usare qualsiasi server registrato a cui hanno accesso.",
  "admin.enterprise.mcp.onlyAria": "Solo server MCP approvati",
  "admin.enterprise.mcp.approveAria": "Approva {name}",
  "admin.enterprise.models.description":
    "L'assistente integrato usa {model}. Un assistente remoto sceglie il proprio, e il modello che dichiara viene registrato.",
  "admin.enterprise.models.configured":
    "il modello configurato nell'installazione",
  "admin.enterprise.models.title": "Modelli",
  "admin.enterprise.models.allowlist": "Lista dei modelli consentiti",
  "admin.enterprise.models.allowlistOn":
    "Un assistente integrato con un modello non in elenco viene rifiutato prima di partire.",
  "admin.enterprise.models.allowlistOff":
    "Disattivata. Si può usare qualsiasi modello.",
  "admin.enterprise.models.allowed": "Modelli consentiti",
  "admin.enterprise.models.none": "Nessuno in elenco",
  "admin.enterprise.models.listDesc":
    "Un modello per riga, come provider/modello, per esempio {example}.",
  "admin.enterprise.rec.description":
    "Imposta {env} per inviare gli eventi di audit e le azioni degli assistenti al tuo collector OpenTelemetry o SIEM. Sono etichettati {tag}.",
  "admin.enterprise.rec.title": "Registrazione ed esportazione",
  "admin.enterprise.rec.action": "Registrazione delle azioni",
  "admin.enterprise.rec.actionOn":
    "I comandi di shell eseguiti dagli assistenti vengono registrati senza i segreti e conservati {days} giorni.",
  "admin.enterprise.rec.actionOff":
    "Disattivata. I comandi compaiono solo in Audit.",
  "admin.enterprise.rec.otel": "Esportazione OpenTelemetry",
  "admin.enterprise.rec.otelOn": "Esportazione via OTLP/HTTP.",
  "admin.enterprise.rec.otelOff": "Non configurata. Imposta {env} sul server.",
  "admin.enterprise.comp.description":
    "Fermare un computer termina gli assistenti in esecuzione e ne conserva il disco. La sessione successiva l'assistente riceve un computer nuovo. Per fermare i computer di una sola persona, vai su Persone.",
  "admin.enterprise.comp.title": "Computer",
  "admin.enterprise.comp.stopInactive": "Ferma i computer inattivi",
  "admin.enterprise.comp.afterDays": "Dopo {days} giorni senza uso",
  "admin.enterprise.usage.error":
    "Non sono riuscito a caricare l'uso dei modelli. Ricarica la pagina.",
  "admin.enterprise.usage.empty":
    "Nessuna esecuzione di assistenti negli ultimi 30 giorni.",
  "admin.enterprise.usage.runs":
    "{runs} esecuzioni di {people} {who} in 30 giorni",
  "admin.enterprise.usage.person": "persona",
  "admin.enterprise.usage.people": "persone",
  "admin.enterprise.usage.refused": " · {count} fuori dalla lista",
  "admin.enterprise.recorded.error":
    "Non sono riuscito a caricare le azioni registrate. Ricarica la pagina.",
  "admin.enterprise.recorded.empty": "Ancora nessun comando registrato.",
  "admin.enterprise.recorded.local": "Computer del membro",
  "admin.enterprise.recorded.bot": "Assistente {id}",
  "admin.enterprise.sweep.stopping": "Fermo in corso…",
  "admin.enterprise.sweep.now": "Ferma ora i computer inattivi",
  "admin.enterprise.sweep.stopped": "Fermati: {count}.",
  "admin.enterprise.ov.admins": "Amministratori",
  "admin.enterprise.ov.members": "Membri",
  "admin.enterprise.ov.group": "Gruppo: {name}",
  "admin.enterprise.ov.scope": "Ambito",
  "admin.enterprise.ov.groupNote":
    "Un gruppo può solo aggiungere. «Concedi» dà alle persone del gruppo la funzione anche quando l'organizzazione l'ha disattivata.",
  "admin.enterprise.ov.roleNote":
    "L'impostazione di un ruolo sostituisce l'interruttore dell'organizzazione per tutti quelli con quel ruolo.",
  "admin.enterprise.ov.forScope": "{title} per {scope}",
  "admin.enterprise.ov.inherit": "Eredita",
  "admin.enterprise.ov.grant": "Concedi",
  "admin.enterprise.netd.org": "Policy di rete dell'organizzazione",
  "admin.enterprise.netd.group": "Policy di rete del gruppo",
  "admin.enterprise.netd.groupLabel": "Gruppo",
  "admin.enterprise.netd.mode": "Modalità",
  "admin.enterprise.netd.allowlist": "Lista consentiti",
  "admin.enterprise.netd.help":
    "Uno per riga. Un dominio copre i suoi sottodomini. *.nome copre solo i sottodomini. Un intervallo IP può indicare le porte. I predefiniti sono {first} e altri {more} host di pacchetti e sorgenti.",
  "admin.enterprise.netd.lock":
    "Blocca così i gruppi non possono sostituire questa policy",
  "admin.enterprise.netd.remove": "Rimuovi la policy",
  "admin.enterprise.days.label": "Giorni senza uso",
  "admin.enterprise.days.help": "0 la disattiva. Controllo ogni ora.",
  "admin.plugins.title": "Plugin",
  "admin.plugins.description":
    "Cosa può raggiungere questa installazione e quali assistenti possono usarlo. Un plugin che aggiungi è per tutti. Scegli quali assistenti ricevono i suoi strumenti nella sua pagina.",
  "admin.plugins.loadError":
    "Non sono riuscito a caricare i plugin. Ricarica la pagina.",
  "admin.plugins.connected.description":
    "Aggiunti per tutti. Aprine uno per configurarlo e scegliere quali assistenti ricevono i suoi strumenti.",
  "admin.plugins.connected.title": "Collegati",
  "admin.plugins.connected.empty":
    "Ancora niente di collegato. Scegline uno dall'elenco qui sotto.",
  "admin.plugins.explore.description":
    "Server ufficiali e verificati. Aprine uno per aggiungerlo.",
  "admin.plugins.explore.title": "Scopri i plugin",
  "admin.plugins.explore.empty": "Ogni plugin del catalogo è collegato.",
  "admin.plugins.notAdded": "Non aggiunto",
  "admin.plugins.more.title": "Altre app",
  "admin.plugins.sum.notConnected": "Non collegato",
  "admin.plugins.sum.noTools": "Ancora nessuno strumento",
  "admin.plugins.sum.tools": {
    one: "{count} strumento",
    other: "{count} strumenti",
  },
  "admin.plugins.sum.toolsNoBots": "{tools} · nessun assistente",
  "admin.plugins.sum.bots": {
    one: "{count} assistente",
    other: "{count} assistenti",
  },
  "admin.plugins.requests": {
    one: "{count} richiesta",
    other: "{count} richieste",
  },
  "admin.plugins.key.grant.none": "Nessun assistente",
  "admin.plugins.key.grant.one": "1 assistente",
  "admin.plugins.key.grant.all": "Tutti gli assistenti",
  "admin.plugins.key.grant.some": "{held} di {total} assistenti",
  "admin.plugins.key.held.none": "Nessuno strumento",
  "admin.plugins.key.held.one": "1 strumento",
  "admin.plugins.key.held.all": "Ogni strumento",
  "admin.plugins.key.held.some": "{held} di {total} strumenti",
  "admin.plugins.key.notApproved": "Non approvato",
  "admin.plugins.key.unreadableTitle": "Il tuo account",
  "admin.plugins.key.unreadable":
    "Non sono riuscito a caricare se hai collegato un account qui. Ricarica la pagina o controlla i log di questa installazione se continua.",
  "admin.plugins.key.noConsent":
    "{product} non ha ricevuto nessun link di consenso, quindi non è stato collegato nulla. Riprova o controlla la configurazione di questo connettore se continua.",
  "admin.plugins.key.reassurance":
    "La configurazione è completa anche senza, e raggiunge solo i tuoi documenti.",
  "admin.plugins.key.notPlugin.description":
    "Non esiste nessun plugin con quel nome, né qui né nel catalogo.",
  "admin.plugins.key.notPlugin.title": "Non è un plugin",
  "admin.plugins.key.notPlugin.empty": "Niente da configurare.",
  "admin.plugins.key.enable.title": "Attiva per questa installazione",
  "admin.plugins.key.enable.on":
    "Gli assistenti possono ricevere i suoi strumenti. Disattivandolo lo rimuovi, insieme all'accesso di ogni assistente ai suoi strumenti.",
  "admin.plugins.key.enable.off":
    "Nessun assistente può raggiungere questo fornitore. Attivalo per configurarlo e dare agli assistenti i suoi strumenti.",
  "admin.plugins.key.enable.aria": "Attiva {title} per questa installazione",
  "admin.plugins.key.whose.title": "Di chi è l'account",
  "admin.plugins.key.whose.shared": "Un solo account condiviso per tutti.",
  "admin.plugins.key.whose.personal": "Ognuno collega il proprio.",
  "admin.plugins.key.whose.makePersonal": "Rendilo personale",
  "admin.plugins.key.whose.makeShared": "Rendilo condiviso",
  "admin.plugins.key.conn.oauth":
    "Questo fornitore risponde come chi chiede. L'installazione registra un client OAuth e ogni persona collega il proprio account. Un assistente vede solo ciò che vede quella persona.",
  "admin.plugins.key.conn.secret":
    "Questo fornitore risponde come chi chiede. Ogni persona incolla la propria password per le app nella propria pagina Connessioni. Qui non c'è nulla da registrare e l'installazione non conserva nessuna password propria.",
  "admin.plugins.key.conn.builtin":
    "Integrato in questa installazione. Non c'è nessun fornitore da raggiungere e nessuna credenziale da conservare. Una chiamata viene eseguita come chi l'ha richiesta.",
  "admin.plugins.key.conn.bearer":
    "Ciò che questa installazione invia al fornitore. Una sola credenziale per tutti.",
  "admin.plugins.key.conn.title": "Connessione",
  "admin.plugins.key.builtin.desc":
    "Niente da configurare. Questi strumenti girano dentro questa installazione, sui suoi dati.",
  "admin.plugins.key.builtin.badge": "Integrato",
  "admin.plugins.key.secret.title": "Password per le app",
  "admin.plugins.key.secret.desc":
    "Ognuno crea la propria su Google e la incolla nella propria pagina Connessioni. Raggiunge tutta la sua casella di posta, quindi ciò che gli assistenti possono fare lo decidono gli strumenti che concedi qui sotto.",
  "admin.plugins.key.secret.badge": "Per persona",
  "admin.plugins.key.reach.title": "Come viene raggiunto",
  "admin.plugins.key.token.title": "Token di accesso",
  "admin.plugins.key.token.desc": "Inviato a ogni chiamata a questo fornitore.",
  "admin.plugins.key.saved": "Salvato",
  "admin.plugins.key.notSet": "Non impostato",
  "admin.plugins.key.client.title": "Client OAuth",
  "admin.plugins.key.client.selfDesc":
    "Questa installazione si registra da sola presso il fornitore al primo collegamento. Non c'è nulla da incollare.",
  "admin.plugins.key.client.selfBadge": "Autoregistrato",
  "admin.plugins.key.client.desc":
    "Identifica questa installazione presso il fornitore. Da solo non può raggiungere i documenti di nessuno.",
  "admin.plugins.key.client.registered": "Registrato",
  "admin.plugins.key.client.notRegistered": "Non registrato",
  "admin.plugins.key.team.connected":
    "Collegato{who}. Ogni assistente con questi strumenti agisce come questo account.",
  "admin.plugins.key.team.as": " come {name}",
  "admin.plugins.key.team.by": " da {name}",
  "admin.plugins.key.team.disconnected":
    "Nessun account del team è collegato. Gli assistenti con questi strumenti vengono rifiutati.",
  "admin.plugins.key.team.heading": "Account del team",
  "admin.plugins.key.team.notice":
    "Accedi come account del team, non con il tuo.",
  "admin.plugins.key.mine.connected":
    "Collegato. Un assistente con questi strumenti usa il tuo {title} come te. {note}",
  "admin.plugins.key.mine.tryConnect":
    "Collega il tuo account per provare questo connettore. {note}",
  "admin.plugins.key.oauthAcct.connected":
    "Collegato. Un assistente con questi strumenti usa il tuo {title} come te. Tutti gli altri collegano il proprio.",
  "admin.plugins.key.oauthAcct.connect":
    "Collega il tuo account per provare questo connettore. La configurazione è completa anche senza, e raggiunge solo i tuoi documenti.",
  "admin.plugins.key.connected": "Collegato",
  "admin.plugins.key.connect": "Collega",
  "admin.plugins.key.instance.title": "Host dell'istanza",
  "admin.plugins.key.instance.desc":
    "Questo fornitore dà a ogni cliente un proprio nome host. Viene controllato rispetto al modello del fornitore prima di essere salvato.",
  "admin.plugins.key.docs.builtin": "Documentazione",
  "admin.plugins.key.docs.vendor": "Documentazione del fornitore",
  "admin.plugins.key.docs.builtinDesc":
    "Cosa offrono questi strumenti, da chi li mantiene.",
  "admin.plugins.key.docs.vendorDesc":
    "Cosa offre questo server, da chi lo mantiene.",
  "admin.plugins.key.redirect.dynamic":
    "L'installazione registra da sola il proprio URI di reindirizzamento. Non c'è nulla da aggiungere presso il fornitore.",
  "admin.plugins.key.redirect.manual":
    "Aggiungilo agli URI di reindirizzamento autorizzati del client presso il fornitore, esattamente come scritto. Un carattere sbagliato fa fallire lì, con un errore che non nomina {product}.",
  "admin.plugins.key.redirect.noUrl":
    "Questa installazione non ha un URL pubblico, quindi nessuno può completare il collegamento. Imposta {env}.",
  "admin.plugins.key.tools.refresh": "Aggiorna gli strumenti",
  "admin.plugins.key.tools.grant": "Concedi strumenti…",
  "admin.plugins.key.tools.description":
    "Un assistente vede solo gli strumenti che gli sono stati concessi. Ogni chiamata viene controllata quando avviene, quindi togliere l'accesso vale dalla chiamata successiva.",
  "admin.plugins.key.tools.title": "Strumenti",
  "admin.plugins.key.tools.empty":
    "Nessuno strumento in elenco. Aggiorna gli strumenti per ricontrollare.",
  "admin.plugins.key.tools.writes": "apporta modifiche",
  "admin.plugins.key.tools.reads": "legge",
  "admin.plugins.key.byBot": "Per assistente",
  "admin.plugins.key.byBot.hidden":
    "Nascosto dal tuo elenco. Attiva o disattiva una per una le azioni di questa app.",
  "admin.plugins.key.byBot.shown":
    "Attiva o disattiva una per una le azioni di questa app.",
  "admin.plugins.key.gone.description":
    "Questo fornitore non li elenca più. Nessun assistente li vede e nessuno può chiamarli. L'accesso è ancora salvato e torna se il fornitore elenca di nuovo lo strumento. Per rimuoverlo, usa la pagina dell'assistente.",
  "admin.plugins.key.gone.title": "Concessi ma non più elencati",
  "admin.plugins.key.gone.row": "Non elencato da {title}{asOf}.",
  "admin.plugins.key.gone.asOf": " all'ultimo aggiornamento",
  "admin.plugins.key.dlg.client": "Client OAuth per {title}",
  "admin.plugins.key.dlg.instance": "Host dell'istanza per {title}",
  "admin.plugins.key.dlg.token": "Token di accesso per {title}",
  "admin.plugins.key.dlg.clientDesc":
    "Dalla console del fornitore. Il segreto viene salvato nel vault di questa installazione e non viene mostrato più.",
  "admin.plugins.key.dlg.instanceDesc":
    "Il tuo nome host presso questo fornitore. Viene controllato rispetto al modello del fornitore prima di essere salvato.",
  "admin.plugins.key.dlg.tokenDesc":
    "Salvato nel vault di questa installazione e non mostrato più.",
  "admin.plugins.key.dlg.clientId": "ID client",
  "admin.plugins.key.dlg.clientSecret": "Segreto del client",
  "admin.plugins.key.gr.title": "Concedi strumenti",
  "admin.plugins.key.gr.description":
    "Ogni concessione è una riga a sé in Audit. Gli strumenti che apportano modifiche vengono comunque controllati rispetto ai limiti a ogni chiamata.",
  "admin.plugins.key.gr.to": "A",
  "admin.plugins.key.gr.reads": "Legge",
  "admin.plugins.key.gr.writes": "Apporta modifiche",
  "admin.plugins.key.gr.selectAll": "Seleziona tutti",
  "admin.plugins.key.gr.button": "Concedi",
  "admin.plugins.key.gr.progress": "Concessione {current} di {total}…",
  "admin.plugins.key.gr.summary": {
    one: "Concedi {count} strumento a {names}.",
    other: "Concedi {count} strumenti a {names}.",
  },
  "admin.plugins.key.gr.changing": {
    one: "{count} apporta modifiche.",
    other: "{count} apportano modifiche.",
  },
  "admin.home.reach.desc":
    "Cosa può toccare un assistente fuori da {product}, e i limiti che ha.",
  "admin.home.credentials.desc": "Chiavi e token di questa installazione.",
  "admin.home.boundaries.desc": "Cose che nessun assistente può mai fare.",
  "admin.home.approvals.desc":
    "Cosa devono chiedere i membri di ciascuna persona prima di agire.",
  "admin.home.computers.desc":
    "Le macchine su cui gli assistenti eseguono gli strumenti.",
  "admin.home.do.desc":
    "App, skill e pezzi di interfaccia che ogni assistente può usare.",
  "admin.home.plugins.desc":
    "I servizi che {product} può raggiungere e quali assistenti possono usarli.",
  "admin.home.skills.desc":
    "Istruzioni con un nome che chiunque può eseguire con /.",
  "admin.home.learning.desc":
    "Impara dalle conversazioni concluse e rivedi le skill che propone.",
  "admin.home.components.desc":
    "Pezzi personalizzati che un assistente può disegnare in una conversazione.",
  "admin.home.playground.desc":
    "Scrivi un componente e guardalo comparire mentre digiti.",
  "admin.home.engines.desc":
    "I motori AI su cui girano i membri e se ognuno può rispondere adesso.",
  "admin.home.people.desc":
    "Tutti quelli che hanno effettuato l'accesso, chi sono gli amministratori e a chi è stato tolto l'accesso.",
  "admin.home.enterprise.desc":
    "Ruoli e gruppi, SSO obbligatorio, SCIM, policy di rete, liste consentiti per MCP e modelli, registrazione delle azioni.",
  "admin.home.idp.desc":
    "Il provider SAML o OpenID Connect della tua azienda, abbinato per dominio email.",
  "admin.home.audit.desc": "Ogni azione compiuta in {product} e da chi.",
  "admin.home.description":
    "Impostazioni per tutti in questa installazione. Una modifica qui riguarda ogni persona e ogni assistente.",
  "admin.plugins.directoryError":
    "Non sono riuscito a caricare le impostazioni dei plugin. Ricarica la pagina.",
  "admin.components.description":
    "Con cosa può rispondere ogni assistente. Ogni componente pubblicato è attivo per ogni assistente. Disattivane uno e quell'assistente non lo vede mai. Modifiche e rifiuti compaiono in Audit.",
  "admin.components.loadError":
    "Non sono riuscito a caricare i componenti. Ricarica la pagina.",
  "admin.components.emptyTitle": "Ancora nessun componente",
  "admin.components.emptyDesc":
    "I componenti che i tuoi assistenti possono usare compariranno qui.",
  "admin.audit.silence.quiet": "Silenzioso per {seconds}s",
  "admin.audit.silence.nothing": "{quiet}, senza aver detto nulla",
  "admin.audit.silence.after": {
    one: "{quiet}, dopo {count} frammento",
    other: "{quiet}, dopo {count} frammenti",
  },
  "admin.compDetail.title": "Componenti",
  "admin.compDetail.noSuch.title": "Componente non trovato",
  "admin.compDetail.noSuch.description":
    "Non esiste alcun componente con quel nome.",
  "admin.compDetail.noSuch.hint":
    "Potrebbe essere stato rinominato, oppure questa installazione non lo include più.",
  "admin.compDetail.back": "Torna ai componenti",
  "admin.compDetail.grant.noBots": "Ancora nessun membro",
  "admin.compDetail.grant.all": {
    one: "Tutti i membri ({count})",
    other: "Tutti i {count} membri",
  },
  "admin.compDetail.grant.none": "Nessun membro",
  "admin.compDetail.grant.some": "{granted} membri su {total}",
  "admin.compDetail.fn.none": "Questa installazione non ha funzioni dati",
  "admin.compDetail.fn.nothing":
    "Niente. Mostra solo ciò che il membro gli passa.",
  "admin.compDetail.notPublished": "Non pubblicato. Nessun membro può vederlo.",
  "admin.compDetail.config.title": "Configurazione",
  "admin.compDetail.config.description":
    "A che cosa serve questo componente e quali membri possono rispondere con esso.",
  "admin.compDetail.notInBuild.title": "Non presente in questa versione",
  "admin.compDetail.notInBuild.description":
    "{product} non riesce a mostrarlo. Le impostazioni qui sotto non hanno effetto.",
  "admin.compDetail.published": "Pubblicato",
  "admin.compDetail.published.on": "I membri possono rispondere con esso.",
  "admin.compDetail.published.off": "Nessun membro può usarlo.",
  "admin.compDetail.published.changes":
    "La descrizione ha modifiche non pubblicate.",
  "admin.compDetail.description": "Descrizione",
  "admin.compDetail.nothingYet": "Ancora niente",
  "admin.compDetail.availableTo": "Disponibile per",
  "admin.compDetail.canRead": "Può leggere",
  "admin.compDetail.details": "Dettagli",
  "admin.compDetail.kind": "Tipo",
  "admin.compDetail.calledAs": "Richiamato come",
  "admin.compDetail.lastChanged": "Ultima modifica",
  "admin.compDetail.by": "da {name}",
  "admin.compDetail.descDlg.description":
    "Ciò che il modello legge quando decide di usarlo. Non ha effetto finché il componente non è pubblicato.",
  "admin.compDetail.grantsDlg.description":
    "Disattiva un membro e non verrà mai a sapere che questo componente esiste. Le modifiche valgono subito.",
  "admin.compDetail.grantsDlg.empty": "Ancora nessun membro.",
  "admin.compDetail.fnDlg.description":
    "I dati che questo componente può recuperare per mostrarsi. È separato da Disponibile per. Con tutti disattivati, mostra solo ciò che il membro gli passa. Ogni lettura compare nel Registro. Le modifiche valgono subito.",
  "admin.compDetail.fnDlg.empty": "Questa installazione non ha funzioni dati.",
  "admin.computers.description":
    "Il browser di ogni membro e il profilo che conserva. Il profilo tiene il membro connesso. Reimpostarlo disconnette il membro da tutto.",
  "admin.computers.loadError":
    "Non è stato possibile caricare i computer. Ricarica la pagina.",
  "admin.computers.shared.lead": "Tutti i membri condividono un solo computer.",
  "admin.computers.shared.before":
    "Ne condividono accessi, file e sessione. Un membro può raggiungere ciò a cui ne ha effettuato l'accesso un altro. Imposta",
  "admin.computers.shared.after": "per dare a ogni membro il proprio.",
  "admin.computers.perBot":
    "Ogni membro ha il proprio computer, con il proprio container, i propri file e il proprio profilo del browser.",
  "admin.computers.list.title": "Computer in questa installazione",
  "admin.computers.list.error": "Non è stato possibile caricare l'elenco.",
  "admin.computers.list.empty":
    "Ancora nessun computer. Ne compare uno la prima volta che un membro apre una pagina.",
  "admin.computers.running": "Browser in esecuzione dalle {time}",
  "admin.computers.notRunning":
    "Nessun browser in esecuzione. Parte quando serve di nuovo al membro.",
  "admin.computers.egress.unknown": "Uscita non indicata",
  "admin.computers.egress.direct": "Esce direttamente",
  "admin.computers.egress.via": "Esce tramite {egress}",
  "admin.computers.updateAvailable": "Aggiornamento disponibile",
  "admin.computers.update": "Aggiorna il computer",
  "admin.computers.working": "Un attimo…",
  "admin.computers.stop": "Ferma il browser",
  "admin.computers.reset": "Reimposta",
  "admin.computers.resetTitle": "Reimpostare il computer di {name}?",
  "admin.computers.resetDesc":
    "Il suo profilo viene eliminato. Il membro viene disconnesso da ogni servizio e riparte da zero. Non puoi annullare questa azione.",
  "admin.computers.resetting": "Reimposto…",
  "admin.computers.resetIt": "Reimposta",
  "admin.computers.updateTitle": "Aggiornare il computer di {name}?",
  "admin.computers.updateDesc":
    "Passa all'immagine del computer che questa installazione usa ora. I suoi file e i suoi accessi restano. Se è in esecuzione, si riavvia e interrompe ciò che sta facendo.",
  "admin.computers.updating": "Aggiorno…",
  "admin.computers.updateIt": "Aggiorna",
  "admin.computers.foot.stopLead": "Ferma",
  "admin.computers.foot.stopRest":
    "chiude il browser e ne conserva gli accessi. Riparte la prossima volta che serve al membro.",
  "admin.computers.foot.resetLead": "Reimposta",
  "admin.computers.foot.resetRest":
    "elimina il profilo e disconnette il membro da tutto.",
  "admin.computers.foot.updateLead": "Aggiorna il computer",
  "admin.computers.foot.updateRest":
    "compare quando un computer usa un'immagine più vecchia. Porta il computer a quella nuova e ne conserva file e accessi.",
  "admin.computers.foot.audit": "Tutte e tre compaiono in",
  "admin.computers.host.description":
    "Scegli le cartelle che un membro può leggere su questo computer. L'app desktop chiede prima di ogni modifica o comando. L'accesso finisce quando fermi {product}.",
  "admin.computers.host.title": "Cartelle su questo computer",
  "admin.computers.host.offline":
    "L'app desktop non è in linea. Aprila per approvare cartelle o eseguire comandi.",
  "admin.computers.host.noBots":
    "Ancora nessun membro. Creane uno, poi scegli le sue cartelle.",
  "admin.computers.host.choose": "Scegli una cartella",
  "admin.computers.host.waiting": "In attesa…",
  "admin.computers.host.readOnlyNote":
    "Le cartelle sono di sola lettura. Quando un membro deve scrivere, l'app desktop te lo chiede prima.",
  "admin.computers.host.stopAccess": "Interrompi l'accesso alle cartelle",
  "admin.computers.host.stopping": "Interrompo…",
  "admin.computers.host.viewAudit": "Apri il registro",
  "admin.computers.host.readOnly": "Sola lettura",
  "admin.computers.host.revoke": "Revoca",
  "admin.computers.host.revoking": "Revoco…",
  "admin.computers.host.pendingFrom": "{label} da {owner}.",
  "admin.computers.host.pendingFromFor": "{label} da {owner} per {name}.",
  "admin.computers.host.folders": {
    one: "{count} cartella di sola lettura",
    other: "{count} cartelle di sola lettura",
  },
  "admin.computers.host.requests": {
    one: "{count} richiesta in attesa",
    other: "{count} richieste in attesa",
  },
  "admin.computers.host.none": "Nessuna cartella approvata.",
  "admin.computers.host.owner": "il proprietario del desktop",
  "admin.computers.host.p.write":
    "Modifica di file in attesa di approvazione o di essere completata",
  "admin.computers.host.p.run":
    "Comando in attesa di approvazione o di essere completato",
  "admin.computers.host.p.list": "Elenco dei file",
  "admin.computers.host.p.read": "Lettura di un file",
  "admin.computers.host.p.stop": "Interruzione del lavoro sulle cartelle",
  "admin.computers.host.p.default":
    "Accesso alle cartelle in attesa di approvazione",
  "admin.learning.description":
    "Impara dalle conversazioni concluse, rivedi le skill che Intelligence propone e dai ai membri le skill pubblicate.",
  "admin.learning.auto.assigned":
    '{product} ha assegnato automaticamente il container "{container}" di questo progetto Intelligence. Puoi cambiarlo qui.',
  "admin.learning.auto.absent":
    'Questo progetto Intelligence non ha ancora un container Learning "{container}". Non viene raccolto nulla.',
  "admin.learning.auto.notEntitled":
    "Il piano di questo progetto Intelligence non include Learning. Non è stato assegnato alcun container.",
  "admin.learning.auto.unavailable":
    "Non è stato possibile raggiungere Intelligence per trovare il container Learning di questo progetto. {product} riproverà.",
  "admin.learning.target.container": "ID del container: {label}",
  "admin.learning.target.revision": "Revisione esatta (facoltativa)",
  "admin.learning.target.revisionAria": "Revisione: {label}",
  "admin.learning.target.latest": "Ultima pubblicata",
  "admin.learning.create.busy": "Creo…",
  "admin.learning.create.button": "Crea il container {container}",
  "admin.learning.create.note":
    "Usa la credenziale di questa installazione, non la chiave di esecuzione.",
  "admin.learning.create.how": "Per crearlo: ",
  "admin.learning.part.title": "Partecipazione",
  "admin.learning.part.description":
    "Le modifiche ai container valgono per le nuove conversazioni. Quelle esistenti tengono il primo container. I container devono esistere già nello stesso progetto Intelligence. Finché non salvi qui, {product} usa il container openbot di quel progetto.",
  "admin.learning.part.loading": "Carico le impostazioni di Learning…",
  "admin.learning.part.turnOn":
    "Attiva l'apprendimento automatico e la consegna delle skill",
  "admin.learning.part.default": "Predefinito",
  "admin.learning.part.hint":
    "Senza un predefinito, i membri senza un container proprio restano esclusi. Gli ID sono da 1 a 64 lettere minuscole, numeri e trattini singoli. Lascia vuota la revisione per usare le ultime skill pubblicate.",
  "admin.learning.part.perBot": "Partecipazione per membro",
  "admin.learning.part.botListError":
    "Non è stato possibile caricare l'elenco dei membri. Qui sotto trovi le impostazioni salvate per ogni membro.",
  "admin.learning.part.botAria": "Partecipazione di {name}",
  "admin.learning.part.inherit": "Usa il predefinito dell'installazione",
  "admin.learning.part.exclude": "Escludi da Learning",
  "admin.learning.part.container": "Usa un container specifico",
  "admin.learning.part.saving": "Salvo…",
  "admin.learning.part.save": "Salva le impostazioni di Learning",
  "admin.learning.part.saved": "Impostazioni salvate.",
  "admin.learning.rev.title": "Rivedi e pubblica",
  "admin.learning.rev.description":
    "Intelligence studia le conversazioni concluse e propone skill. Rivedile e pubblicale in Intelligence. I membri usano solo le skill pubblicate.",
  "admin.learning.rev.showFor": "Mostra il container di",
  "admin.learning.rev.default": "Predefinito dell'installazione",
  "admin.learning.rev.checking": "Controllo Intelligence…",
  "admin.learning.rev.invalid":
    "Il container selezionato o la sua strumentazione non è disponibile.",
  "admin.learning.rev.selection":
    "Scegli un membro oppure imposta un container predefinito.",
  "admin.learning.rev.none": "Nessun container Learning assegnato.",
  "admin.learning.rev.threads": "Conversazioni pronte",
  "admin.learning.rev.candidates": "Candidate da rivedere",
  "admin.learning.rev.published": "Skill pubblicate",
  "admin.learning.rev.insights": "Approfondimenti",
  "admin.learning.rev.running": "Un'analisi è in corso.",
  "admin.learning.rev.latest": "Ultima analisi: {status}.",
  "admin.learning.rev.noRun": "Nessuna analisi è ancora stata eseguita.",
  "admin.learning.rev.manage": "Gestisci Learning in Intelligence",
  "admin.learning.rev.reviewCandidates": "Rivedi le skill candidate",
  "admin.learning.rev.viewRuns": "Vedi le analisi eseguite",
  "admin.learning.del.title": "Consegna delle skill",
  "admin.learning.del.checking": "Controllo la consegna…",
  "admin.learning.del.off": "La consegna è disattivata per questo membro.",
  "admin.learning.del.waiting":
    "In attesa del primo snapshot verificato delle skill.",
  "admin.learning.del.stale":
    "Uso l'ultimo snapshot verificato. Un aggiornamento è in attesa.",
  "admin.learning.del.ok": "È disponibile uno snapshot verificato.",
  "admin.learning.del.revision": "Revisione caricata: {revision}",
  "admin.learning.del.lastChecked": "Ultimo controllo:",
  "admin.learning.rev.refresh": "Aggiorna lo stato",
  "admin.learning.rev.footer":
    "Gestire Learning richiede il tuo account Intelligence e l'accesso al progetto. {product} tiene le credenziali del progetto sul server. Disattivare Learning qui conserva le impostazioni e le assegnazioni delle conversazioni. Pianificazioni e pubblicazione restano in Intelligence.",
  "admin.playground.validJson": "{label} deve essere un JSON valido: {reason}",
  "admin.playground.invalidJson": "JSON non valido",
  "admin.playground.notObject":
    "{label} deve essere un oggetto JSON, non {kind}.",
  "admin.playground.schemaLabel": "Argomenti (JSON Schema)",
  "admin.playground.sampleLabel": "Argomenti di esempio",
  "admin.playground.fixBeforeSave": "Correggi i campi JSON prima di salvare.",
  "admin.playground.draftSaved": "Bozza salvata.",
  "admin.playground.published": "Pubblicato.",
  "admin.playground.description":
    "Scrivi un componente e pubblicalo senza rifare il deploy. Le tue modifiche sono una bozza. Le conversazioni mostrano solo ciò che è pubblicato.",
  "admin.playground.saveDraft": "Salva la bozza",
  "admin.playground.publish": "Pubblica",
  "admin.playground.title": "Titolo",
  "admin.playground.titlePlaceholder": "Scheda rimborso",
  "admin.playground.told": "Che cosa viene detto al modello",
  "admin.playground.toldPlaceholder":
    "Mostra un rimborso con importo, motivo e stato.",
  "admin.playground.preview": "Anteprima",
  "admin.playground.noSample": "Gli argomenti di esempio non sono disponibili.",
  "admin.playground.fixBeforePreview":
    "Correggi i campi JSON prima dell'anteprima.",
  "admin.playground.saved.title": "Salvati qui",
  "admin.playground.saved.empty":
    "Ancora niente di salvato. Salva una bozza per vederla qui.",
  "admin.playground.saved.published": "pubblicato, revisione {revision}",
  "admin.playground.saved.draftOnly": "solo bozza, nessun membro può mostrarlo",
  "admin.playground.saved.edited": "modificato dopo la pubblicazione",
  "admin.playground.open": "Apri",
  "admin.playground.delete": "Elimina",
  "admin.playground.saved.note":
    "Pubblicare lo rende disponibile a ogni membro. Puoi disattivarlo per un solo membro nella pagina Componenti dell'interfaccia.",
  "admin.playground.del.title": "Eliminare {name}?",
  "admin.playground.del.description":
    "Viene rimosso da questa installazione e nessun membro può più mostrarlo. Non puoi annullare questa azione.",
  "admin.playground.del.confirm": "Elimina",
  "admin.plugins.tool.title": "Strumento",
  "admin.plugins.tool.noTool":
    "Questo connettore non ha alcuno strumento con quel nome.",
  "admin.plugins.tool.removed":
    "Potrebbe essere stato rimosso dall'ultimo aggiornamento dell'elenco degli strumenti.",
  "admin.plugins.tool.notOn": "Questo connettore non è attivo.",
  "admin.plugins.tool.noDesc": "Questo strumento non ha una descrizione.",
  "admin.plugins.tool.writeDesc":
    "Questo strumento modifica qualcosa presso il fornitore. I limiti sulle scritture valgono per lui.",
  "admin.plugins.tool.readDesc":
    "Questo strumento si limita a leggere. I limiti sulle scritture non valgono per lui.",
  "admin.plugins.tool.what": "Che cosa fa",
  "admin.plugins.tool.effect": "Effetto",
  "admin.plugins.tool.effectDesc":
    "Lo stabilisce il connettore, non il nome dello strumento. Ciò che non è noto conta come una scrittura.",
  "admin.plugins.tool.bots.title": "Assistenti",
  "admin.plugins.tool.bots.description":
    "Un assistente può chiamare questo strumento solo finché il suo interruttore è attivo. Disattivarlo vale dalla chiamata successiva.",
  "admin.plugins.tool.bots.empty":
    "Ancora nessun assistente. Creane uno per dargli questo strumento.",
  "admin.plugins.tool.hidden": "Nascosto dal tuo elenco.",
  "admin.plugins.tool.canCall":
    "Può chiamare questo strumento. Ogni chiamata viene comunque controllata rispetto ai limiti e registrata in Audit.",
  "admin.plugins.tool.noToken":
    "Consentito, ma questo assistente non ha un token di richiamo. Ogni chiamata viene rifiutata. Emettine uno nella sua pagina oppure imposta AGENT_TOOL_TOKEN.",
  "admin.plugins.tool.cantCall":
    "Non può chiamare questo strumento. L'assistente non lo vede mai.",
  "admin.plugins.tool.aria": "Lascia che {bot} chiami {tool}",
  "admin.plugins.bot.title": "Assistente",
  "admin.plugins.bot.notOn": "Nessuna app con quel nome è attiva.",
  "admin.plugins.bot.nothing": "Qui non c'è nulla da dare a un assistente.",
  "admin.plugins.bot.notBot.title": "Non è un assistente",
  "admin.plugins.bot.notBot.description":
    "Non esiste alcun assistente con quel nome.",
  "admin.plugins.bot.notBot.hint":
    "Potrebbe essere stato eliminato dopo che hai aperto questa pagina.",
  "admin.plugins.bot.noDesc": "Questa azione non ha una descrizione.",
  "admin.plugins.bot.destroys": "distrugge cose",
  "admin.plugins.bot.description":
    "Quali azioni di {app} può chiamare {bot}. Disattivarne una vale dalla chiamata successiva.",
  "admin.plugins.bot.pageTitle": "{bot} e {app}",
  "admin.plugins.bot.noActions":
    "{app} non elenca alcuna azione. Aggiorna i suoi strumenti per ricontrollare.",
  "admin.plugins.bot.searchAria": "Cerca tra le azioni di {app}",
  "admin.plugins.bot.searchPlaceholder": "Cerca per nome dell'azione",
  "admin.plugins.bot.wouldHold": {
    one: "Questo assistente avrebbe allora {count} strumento di questa app.",
    other: "Questo assistente avrebbe allora {count} strumenti di questa app.",
  },
  "admin.plugins.bot.turnOnReads": "Attiva ogni azione di sola lettura",
  "admin.plugins.bot.reads.title": "Letture",
  "admin.plugins.bot.reads.description":
    "Queste azioni si limitano a leggere. I limiti sulle scritture non valgono per loro.",
  "admin.plugins.bot.reads.noMatch":
    'Nessuna azione di sola lettura corrisponde a "{query}".',
  "admin.plugins.bot.reads.none": "{app} non ha azioni di sola lettura.",
  "admin.plugins.bot.writes.title": "Apporta modifiche",
  "admin.plugins.bot.writes.description":
    "Queste azioni modificano qualcosa presso il fornitore. I limiti sulle scritture valgono per loro.",
  "admin.plugins.bot.writes.noMatch":
    'Nessuna azione che apporta modifiche corrisponde a "{query}".',
  "admin.plugins.bot.writes.none":
    "{app} non ha azioni che apportano modifiche.",
  "admin.plugins.bot.shared.title":
    "Consentire a {bot} di usare l'account {app} condiviso?",
  "admin.plugins.bot.allowing": "Consento…",
  "admin.plugins.bot.allow": "Consenti",
  "admin.shared.sentence.write":
    "Chiunque possa usare questo assistente può farlo con l'account condiviso.",
  "admin.shared.sentence.read":
    "Chiunque possa usare questo assistente può leggere ciò che questo account può leggere.",
  "admin.shared.owner": "Solo il suo proprietario",
  "admin.shared.named": "Persone indicate: {who}",
  "admin.shared.team": "Tutti",
  "admin.shared.legend":
    "Chi può usare l'account condiviso tramite questo assistente",
  "admin.shared.outside":
    "I messaggi dall'esterno (email, Slack, webhook) possono usarlo",
  "admin.shared.skipped": {
    one: "Un'azione elencata da questa app è stata esclusa, perché il nome di uno strumento può usare solo lettere, cifre, trattini bassi e trattini: ",
    other:
      "{count} azioni elencate da questa app sono state escluse, perché il nome di uno strumento può usare solo lettere, cifre, trattini bassi e trattini: ",
  },
  "admin.vocab.browse": "Sfoglia {name}",
  "admin.vocab.dirDesc.composio":
    "Qualche centinaio di app. Ogni persona collega il proprio account.",
  "admin.vocab.dirDesc.arcade":
    "App che nessuno qui ha verificato. Ogni persona collega il proprio account.",
  "admin.vocab.readFailure":
    "Non è stato possibile caricare l'elenco delle app di {name}. Ricarica la pagina.",
  "admin.vocab.moreApps": "App di {name}. Nessuno qui le ha verificate.",
  "admin.vocab.notSetUp":
    "Non configurato. Imposta {envVar} su questa installazione per sfogliarne le app.",
  "admin.vocab.connection":
    "Raggiunta tramite {name}, che conserva l'account di ogni persona.",
  "admin.vocab.reach.description":
    "L'account è conservato da {name}. Questa installazione invia una chiave e chi sta chiedendo. Ogni persona collega il proprio e un assistente vede solo ciò che vede quella persona. Non c'è alcun token da incollare.",
  "admin.vocab.reach.badge": "Tramite {name}",
  "admin.vocab.disconnect": "Scollegare termina anche l'account presso {name}.",
  "admin.vocab.trip.stem":
    "{name} approva un'azione alla volta, quindi non c'è nulla da collegare per l'intera app.",
  "admin.vocab.trip.below": "Autorizza qui sotto le azioni che vuoi.",
  "admin.vocab.trip.settings": "Autorizzale da Connessioni.",
  "admin.vocab.keyMissing":
    "Imposta {envVar} su questa installazione. Finché non lo fai, questo account non può essere collegato né scollegato da qui. L'app resta attiva e le concessioni dei suoi strumenti restano valide.",
  "admin.vocab.siblings": {
    one: "Scollegare termina anche il tuo accesso a {names}, che condivide questa connessione.",
    other:
      "Scollegare termina anche il tuo accesso a {names}, che condividono questa connessione.",
  },
  "admin.vocab.unansweredMore": {
    one: "{count} altra app non ha potuto essere controllata e potrebbe essere interessata anch'essa.",
    other:
      "{count} altre app non hanno potuto essere controllate e potrebbero essere interessate anch'esse.",
  },
  "admin.vocab.unansweredOnly": {
    one: "{count} app su questa connessione non ha potuto essere controllata, quindi scollegare potrebbe terminare anche quella.",
    other:
      "{count} app su questa connessione non hanno potuto essere controllate, quindi scollegare potrebbe terminare anche quelle.",
  },
  "admin.vocab.join2": "{a} e {b}",
  "admin.vocab.joinMany": "{list} e {last}",
  "admin.skills.write": "Scrivi una skill",
  "admin.skills.description":
    "Istruzioni con un nome che chiunque può avviare con /. Una skill non aggiunge alcun accesso. Può solo chiedere a un membro di usare ciò che ha già.",
  "admin.skills.installed.title": "Installate",
  "admin.skills.installed.description":
    "Per tutti in questa installazione. Ognuno scrive le proprie nella sua pagina Skill.",
  "admin.skills.loadError":
    "Non è stato possibile caricare le skill. Ricarica la pagina.",
  "admin.skills.empty":
    "Ancora nessuna skill. Scrivine una con Scrivi una skill.",
  "admin.skills.dlg.title": "Scrivi una skill per tutti",
  "admin.skills.dlg.description":
    "Le persone scrivono lo slug dopo /. Il membro poi segue le istruzioni. Tutti possono usarla e tu scegli quali membri ce l'hanno.",
  "admin.skills.slug": "Identificativo (slug)",
  "admin.skills.title": "Titolo",
  "admin.skills.summary": "Riepilogo",
  "admin.skills.summaryPlaceholder": "Una riga",
  "admin.skills.instructions": "Istruzioni",
  "admin.skills.instructionsPlaceholder":
    "Che cosa deve fare il membro quando questa skill viene usata.",
  "admin.skills.install": "Installa la skill",
  "engines.intro":
    "Il motore è ciò che pensa per ogni membro. I tuoi accessi rispondono per primi, a meno che tu non scelga un altro ordine; tutto ciò che è a pagamento resta spento finché non lo dici tu.",
  "engines.loadFailed":
    "Non è stato possibile caricare i motori. Ricarica la pagina.",
  "engines.fallback": "Non è stato possibile elencare i motori.",
  "engines.noEngines": "Nessun motore è stato ancora segnalato.",
  "engines.statesTitle": "I motori e il loro stato",
  "engines.sectionsLabel": "Sezioni dei motori",
  "engines.tab.overview": "Panoramica",
  "engines.tab.providers": "Fornitori",
  "engines.tab.members": "Assegnazioni dei membri",
  "engines.tab.usage": "Utilizzo",
  "engines.asideLabel": "Chiavi e spesa",
  "engines.keys.title": "Chiavi",
  "engines.keys.text":
    "Qui verranno conservate solo le chiavi dei gateway. I tuoi accessi a Claude e ChatGPT non vengono mai memorizzati da FreeDuet.",
  "engines.keys.notBuilt":
    "Una chiave si aggiunge sulla scheda del suo motore. Viene conservata su questa installazione e non viene mai più mostrata.",
  "engines.spending.title": "Spesa",
  "engines.spending.text":
    "La spesa non è ancora mostrata in questa pagina. Un motore a pagamento viene eseguito solo se questa installazione lo consente.",
  "engines.today": "Oggi",
  "engines.reason.off":
    "I motori sono disattivati su questa installazione (FREEDUET_ROUTER=off), quindi non c'è nulla da mostrare.",
  "engines.reason.not_set_up":
    "Su questa installazione non è configurato alcun agente FreeDuet, quindi non ci sono motori da mostrare.",
  "engines.reason.unreachable":
    "L'agente FreeDuet non ha risposto, quindi al momento non è possibile leggere i motori. Questa pagina riprova ogni 30 secondi.",
  "engines.state.ready": "Pronto",
  "engines.state.degraded": "Pronto, ma ha avuto errori recenti",
  "engines.state.limitedAt": "Ha raggiunto il limite fino a {at}",
  "engines.state.limited": "Ha raggiunto il limite per ora",
  "engines.state.outOfCreditAt": "Credito esaurito, nuovo tentativo: {at}",
  "engines.state.outOfCredit": "Credito esaurito",
  "engines.state.notAnsweringAt": "Non risponde, nuovo tentativo: {at}",
  "engines.state.notAnswering": "Non risponde per ora",
  "engines.state.checking": "Verifica se risponde di nuovo",
  "engines.state.gatewayKey":
    "Il suo gateway non ha accettato la chiave. Controlla la chiave che gli hai dato.",
  "engines.state.signedOut":
    "Disconnesso: accedi di nuovo con l'accesso del motore stesso",
  "engines.state.refusedWhy": "Non eseguito: {reason}",
  "engines.state.refused": "Non eseguito: il motivo non è noto.",
  "engines.state.unknown": "Stato non noto",
  "engines.state.toolsAsText":
    "La sua ultima risposta ha scritto le chiamate agli strumenti come testo invece di usarle: scegli un modello che supporti gli strumenti",
  "engines.pill.working": "Funziona",
  "engines.pill.checking": "Verifica",
  "engines.pill.limited": "Limitato",
  "engines.pill.outOfCredit": "Credito esaurito",
  "engines.pill.notAnswering": "Non risponde",
  "engines.pill.signedOut": "Disconnesso",
  "engines.pill.locked": "Bloccato",
  "engines.pill.unknown": "Non noto",
  "engines.members.title": "Chi usa cosa",
  "engines.members.description":
    "I motori che ogni membro prova, nell'ordine in cui li prova, e che cosa succede quando uno si esaurisce. Una modifica vale dal prossimo messaggio del membro e puoi annullarla.",
  "engines.members.col.member": "Membro",
  "engines.members.col.order": "Ordine dei motori",
  "engines.members.col.switching": "Quando un motore si esaurisce",
  "engines.order.note":
    "Trascina un motore per spostarlo, poi salva l'ordine. I tuoi accessi vengono per primi a meno che tu non scelga diversamente: se uno spostamento mette un motore gratuito o a pagamento prima di loro, ti viene chiesto di confermarlo prima.",
  "engines.order.warnTitle.free_before_login":
    "Un motore gratuito risponderebbe prima del tuo accesso",
  "engines.order.warnTitle.paid_before_free_or_login":
    "Un motore a pagamento verrebbe prima di un motore gratuito o di un accesso",
  "engines.order.warnText.free_before_login":
    "Se è un servizio cloud, i messaggi di questo membro vanno prima a quel provider, che potrebbe conservarli. Le sue risposte potrebbero anche essere di qualità inferiore a quelle del tuo accesso.",
  "engines.order.warnText.paid_before_free_or_login":
    "Un motore a pagamento risponde prima dei motori che lo seguono, quindi ciò a cui risponde può costare denaro. Se è il primo dell'elenco, ogni messaggio può costare denaro fin dal primo. Viene eseguito solo dopo che hai attivato i motori a pagamento e impostato i tuoi limiti.",
  "engines.order.newLabel": "Nuovo ordine:",
  "engines.order.tick": "Ho capito, usa questo ordine",
  "engines.order.confirm": "Conferma",
  "engines.order.tickLabel": "Ho capito, usa questo ordine per {name}",
  "engines.order.confirmLabel": "Conferma il nuovo ordine per {name}",
  "engines.order.cancelLabel": "Annulla il nuovo ordine per {name}",
  "engines.order.own": "Il tuo ordine: gli accessi non sono i primi",
  "engines.order.recommended": "Usa l'ordine consigliato",
  "engines.order.recommendedLabel": "Usa l'ordine consigliato per {name}",
  "engines.order.chipLabel": "{engine}, posizione {position} di {total}",
  "engines.order.dragHint":
    "Trascina per spostare. Con la tastiera: Spazio per prendere, frecce per spostare, Spazio per lasciare, Esc per annullare.",
  "engines.order.liftedAnnounce":
    "{engine} preso, posizione {position} di {total}. Le frecce lo spostano, Spazio lo lascia, Esc annulla.",
  "engines.order.movedAnnounce":
    "{engine} spostato in posizione {position} di {total}.",
  "engines.order.droppedAnnounce":
    "{engine} lasciato in posizione {position} di {total}.",
  "engines.order.cancelledAnnounce":
    "Spostamento annullato. {engine} è in posizione {position} di {total}.",
  "engines.order.save": "Salva l'ordine",
  "engines.order.saveLabel": "Salva il nuovo ordine per {name}",
  "engines.order.discard": "Annulla le modifiche",
  "engines.order.discardLabel": "Annulla le modifiche all'ordine di {name}",
  "engines.order.unsaved": "Non ancora salvato",
  "engines.order.saveFailed": "Non è stato possibile salvare l'ordine.",
  "engines.claude.default": "Predefinito dell'abbonamento",
  "engines.claude.effort.low": "Basso",
  "engines.claude.effort.medium": "Medio",
  "engines.claude.effort.high": "Alto",
  "engines.claude.effort.xhigh": "Molto alto",
  "engines.claude.effort.max": "Massimo",
  "engines.claude.effortLabel": "Impegno",
  "engines.claude.note":
    "Solo Claude Code. Un modello che il tuo abbonamento non può usare fa terminare quel turno con l'errore di Claude Code. Nulla viene disattivato e «Predefinito dell'abbonamento» annulla la scelta.",
  "engines.claude.modelAria": "Modello Claude per {name}",
  "engines.claude.effortAria": "Impegno di Claude per {name}",
  "engines.claude.saved":
    "Scelta di Claude salvata. Vale dal prossimo messaggio.",
  "engines.members.saveFailed": "Non è stato possibile salvare la tua scelta.",
  "engines.members.undoFailed":
    "Non è stato possibile annullare quella modifica.",
  "engines.list.label": "Motori di ogni membro",
  "engines.list.settingsLabel": "Impostazioni di {name}",
  "engines.list.ownBadge": "Ordine tuo",
  "engines.list.apiBadge": "Anthropic API attiva",
  "engines.list.hint":
    "Ogni membro e i suoi motori, nell'ordine in cui vengono provati. Apri un membro per il modello e per cosa succede quando un motore si esaurisce.",
  "engines.list.chainAria": "Motori di {name}, in ordine",
  "engines.list.applyTo": "Applica a…",
  "engines.list.applyToLabel": "Applica l'ordine di {name} ad altri membri",
  "engines.list.bulk": "Ordine consigliato per tutti",
  "engines.list.bulkAsk":
    "Rimettere tutti i membri sull'ordine consigliato, con i tuoi accessi per primi? Gli ordini che hai scelto a mano vengono sostituiti.",
  "engines.list.bulkConfirm": "Sì, usalo per tutti",
  "engines.list.bulkDone":
    "{count} membri sono tornati all'ordine consigliato.",
  "engines.list.bulkNothing": "Tutti i membri hanno già l'ordine consigliato.",
  "engines.list.bulkPartial":
    "{count} cambiati, {failed} non riusciti: {names}.",
  "engines.apply.title": "Applica l'ordine di {name} a",
  "engines.apply.note":
    "Ogni membro tiene i suoi motori: uno che non ha viene saltato, e uno che ha solo lui resta in fondo.",
  "engines.apply.all": "Tutti gli altri membri",
  "engines.apply.tickLabel": "Applica a {name}",
  "engines.apply.go": "Applica",
  "engines.apply.confirmFor": "Serve la tua conferma: {names}",
  "engines.apply.done": "{count} membri cambiati.",
  "engines.apply.nothing": "Niente da cambiare: hanno già questo ordine.",
  "engines.apply.partial": "{count} cambiati, {failed} non riusciti: {names}.",
  "engines.mode.groupLabel": "Quando un motore si esaurisce, per {name}",
  "engines.mode.controlLabel": "{label} per {name}",
  "engines.mode.undoLabel": "Annulla la modifica per {name}",
  "engines.mode.automatic.label": "Passa in automatico",
  "engines.mode.automatic.effect":
    "Quando un motore si esaurisce, risponde il successivo e ti viene detto quale.",
  "engines.mode.askFirst.label": "Chiedimi prima",
  "engines.mode.askFirst.effect":
    "Quando un motore si esaurisce, ti viene chiesto: passare al successivo, aspettare o indicare un altro motore.",
  "engines.leftOut.line": "Non usato: {engine}, perché {why}.",
  "engines.leftOut.locked": "il file dell'installazione non lo consente",
  "engines.leftOut.disabled": "è disattivato",
  "engines.leftOut.paid_gateway":
    "è un gateway a pagamento, che FreeDuet non esegue ancora",
  "engines.leftOut.metered_off": "i motori a pagamento sono disattivati",
  "engines.leftOut.cap_zero": "il suo tetto di spesa è zero",
  "engines.leftOut.refused_free":
    "nomina un modello che non è gratuito e FreeDuet non lo usa: scegli un modello gratuito",
  "engines.leftOut.refused_path":
    "il suo indirizzo non è tra quelli che FreeDuet supporta per questo fornitore e FreeDuet non lo usa: cambia l'indirizzo",
  "engines.leftOut.not_set_up": "non è configurato su questa installazione",
  "engines.leftOut.other": "non verrà eseguito",
  "engines.chain.none":
    "Nessun motore può rispondere per questo membro in questo momento.",
  "engines.chain.one": "Prova solo {engine}.",
  "engines.chain.many": "Prova {list}.",
  "engines.chain.then": ", poi ",
  "engines.pin":
    "Fissato su {engine} dal file dell'installazione: non passa mai a un altro motore.",
  "engines.alone":
    "Per questo membro è configurato solo {engine}, quindi non c'è ancora nulla a cui passare. La tua scelta resta salvata per quando ci sarà.",
  "engines.source.yours":
    "Scelta tua. Il file dell'installazione dice: {mode}.",
  "engines.source.file": "Dal file dell'installazione.",
  "engines.block.not_at_the_computer":
    "Modifica queste impostazioni sul computer su cui gira FreeDuet.",
  "engines.block.not_paired_with_the_computer":
    "Prima abbina questo browser al computer su cui gira FreeDuet: lì esegui `bash scripts/open.sh` e apri qui il link.",
  "engines.block.agent_too_old": "Aggiorna FreeDuet per modificarlo.",
  "engines.block.choices_unreadable":
    "Non è stato possibile leggere le tue scelte, quindi sono in uso le impostazioni dell'installazione. Nulla di ciò che hai scelto va perso.",
  "engines.saved": "Salvato. Vale dal prossimo messaggio del membro.",
  "engines.undone":
    "Annullato. L'impostazione precedente vale dal prossimo messaggio del membro.",
  "engines.providers.title": "Aggiungi un motore",
  "engines.providers.description":
    "Attiva un motore, incolla la sua chiave e premi Salva, poi premi Prova. Una modifica vale dal prossimo messaggio.",
  "engines.providers.pickerLabel": "Fornitore",
  "engines.providers.blurb.ollama": "Modelli che girano sul tuo computer.",
  "engines.providers.blurb.llamacpp":
    "Un server llama.cpp sul tuo computer o sulla tua rete.",
  "engines.providers.blurb.lmstudio":
    "Il server locale di LM Studio sul tuo computer.",
  "engines.providers.blurb.freellmapi":
    "Un router che gestisci tu e che raccoglie i piani gratuiti di molti provider dietro un solo indirizzo.",
  "engines.providers.blurb.groq":
    "Modelli aperti veloci, gratuiti con limiti giornalieri.",
  "engines.providers.blurb.google": "Modelli Gemini, gratuiti con limiti.",
  "engines.providers.blurb.mistral":
    "Modelli Mistral nel piano gratuito, con limiti.",
  "engines.providers.blurb.openrouter":
    "Solo modelli che non costano nulla: un id che termina con :free, oppure openrouter/free.",
  "engines.providers.blurb.cloudflare":
    "Modelli aperti su Cloudflare, gratuiti con una quota giornaliera. Metti il tuo account nell'indirizzo.",
  "engines.providers.blurb.cerebras": "Modelli aperti velocissimi.",
  "engines.providers.blurb.anthropic-api": "Claude con crediti a consumo.",
  "engines.providers.tag.local": "Locale",
  "engines.providers.tag.router": "Avanzato: il tuo router",
  "engines.providers.tag.free": "Gratuito con limiti",
  "engines.providers.tag.trial": "Periodo di prova, richiede una carta",
  "engines.providers.tag.paid": "A pagamento",
  "engines.providers.cloudWarning":
    "I dati inviati a questo servizio lasciano il tuo computer.",
  "engines.providers.routerWarning":
    "I tuoi messaggi vanno al router, che li inoltra ai provider gratuiti che hai abilitato al suo interno. Lasciano il tuo computer e quei provider potrebbero conservarli.",
  "engines.providers.routerAdvanced":
    "Opzione avanzata, non un'impostazione predefinita consigliata: il progetto stesso si descrive come destinato solo alla sperimentazione personale. FreeDuet non lo installa né lo esegue. Le chiavi dei tuoi provider restano al suo interno; FreeDuet conserva solo l'unico token di accesso che ti fornisce.",
  "engines.providers.routerAddress":
    "La sua porta predefinita, la 3001, è quella di FreeDuet. Avvialo su un'altra porta e scrivi l'indirizzo con /v1 alla fine. Su questo computer va bene http. Fuori da questo computer è accettata solo la tua rete (un indirizzo LAN o un nome .local), tramite https. Un host pubblico viene rifiutato.",
  "engines.providers.address": "Indirizzo del server",
  "engines.providers.loadList": "Carica l'elenco",
  "engines.providers.saveSettings": "Salva le impostazioni",
  "engines.providers.test": "Prova",
  "engines.providers.freeModelsNote":
    "I modelli gratuiti cambiano spesso e potrebbero conservare ciò che invii.",
  "engines.providers.freeModelsLoading":
    "Caricamento dei modelli gratuiti che possono usare strumenti.",
  "engines.providers.freeModelsStale":
    "Non è stato possibile raggiungere OpenRouter in questo momento. Questo è l'ultimo elenco caricato.",
  "engines.providers.freeModelsFallback":
    "Non è stato possibile raggiungere OpenRouter in questo momento. Viene offerto solo il router gratuito.",
  "engines.providers.freeRouterLabel":
    "openrouter/free (OpenRouter sceglie un modello gratuito)",
  "engines.providers.keySaved": "Chiave salvata. Non viene mai più mostrata.",
  "engines.providers.keyPlaceholder": "Incolla qui la chiave",
  "engines.providers.notOnKey":
    "Non ancora attivo. Incolla la chiave e premi Salva.",
  "engines.providers.notOnSettings":
    "Non ancora attivo. Scegli un modello e premi Salva le impostazioni.",
  "engines.providers.settingsSaved": "Salvato. Vale dal prossimo messaggio.",
  "engines.providers.keyRemoved": "Chiave rimossa. Il motore è spento.",
  "engines.providers.lockedOwnFile":
    "Hai scritto un tuo file dei motori, quindi queste schede lo mostrano soltanto. Modificalo lì.",
  "engines.providers.users.paid":
    "Spento finché non esistono i tetti di spesa. FreeDuet non permetterà a un motore a pagamento di funzionare prima di allora.",
  "engines.providers.users.trial":
    "Il suo piano gratuito è una prova che richiede una carta, quindi FreeDuet non lo offre come gratuito. Resta spento.",
  "engines.providers.users.members":
    "Per i membri: sì, dopo il loro accesso a Claude. Per gli assistenti leggeri: sì.",
  "engines.providers.users.notYet":
    "Per i membri: non ancora. Per gli assistenti leggeri: sì.",
  "engines.providers.check.ok": "Ha risposto. Funziona.",
  "engines.providers.check.key_rejected":
    "La chiave non è stata accettata. Controllala e salvala di nuovo.",
  "engines.providers.check.model_missing":
    "Il server non conosce quel modello. Controlla il nome del modello.",
  "engines.providers.check.rate_limited":
    "Il limite o il credito è esaurito per ora. Riprova più tardi.",
  "engines.providers.check.other":
    "Nessuno ha risposto, oppure la risposta non è stata capita.",
  "engines.providers.check.busy":
    "Il provider è sovraccarico in questo momento: riprova più tardi, oppure scegli un modello più leggero.",
  "engines.providers.refusal.paid":
    "Questo motore è a pagamento. Non si può attivare qui finché non esistono i limiti di spesa.",
  "engines.providers.refusal.trial_needs_card":
    "Il livello gratuito è una prova che richiede una carta, quindi non viene proposto come gratuito. Non si può attivare qui.",
  "engines.providers.refusal.key_first":
    "Salva prima una chiave. Non è cambiato nulla.",
  "engines.providers.refusal.address_host":
    "Questo indirizzo non è consentito. La chiave va solo all'indirizzo del provider, e un motore locale solo a questo computer o alla tua rete. Non è cambiato nulla.",
  "engines.providers.refusal.members_shape":
    "Questi membri non si possono scegliere. Non è cambiato nulla.",
  "engines.providers.refusal.switch_on_first":
    "Attiva il motore prima di scegliere i membri. Non è cambiato nulla.",
  "engines.providers.refusal.model_first":
    "Scegli prima un modello. Non è cambiato nulla.",
  "engines.providers.refusal.address_first":
    "Scrivi prima l'indirizzo del server (per Cloudflare, con il tuo account dentro). Non è cambiato nulla.",
  "engines.providers.refusal.address_shape":
    "Questo indirizzo del server non è valido. Non è cambiato nulla.",
  "engines.providers.refusal.address_fixed":
    "L'indirizzo di questo provider non si può cambiare. Non è cambiato nulla.",
  "engines.providers.refusal.model_shape":
    "Questo nome di modello non è valido. Non è cambiato nulla.",
  "engines.providers.refusal.model_not_free":
    "Qui si accetta solo un modello gratuito: uno che finisce con :free, oppure openrouter/free. Non è cambiato nulla.",
  "engines.providers.refusal.model_not_listed_free":
    "Presso questo provider si accetta solo un modello gratuito: kilo-auto/free o un id che finisce con :free su Kilo Gateway, glm-4.7-flash o glm-4.5-flash su Z.ai. Non è cambiato nulla.",
  "engines.providers.refusal.model_not_flash":
    "Solo un modello Flash (per esempio gemini-3.8-flash) ha un livello gratuito su Google AI Studio. Non è cambiato nulla.",
  "engines.providers.refusal.key_shape":
    "Questa non sembra una chiave. Non è stato salvato nulla.",
  "engines.providers.refusal.no_key_needed":
    "Questo motore non usa nessuna chiave.",
  "engines.providers.refusal.file_is_yours":
    "Hai scritto un file dei motori tutto tuo, quindi questa pagina non lo tocca. Modificalo lì.",
  "engines.providers.refusal.unknown_provider": "Questo provider non esiste.",
  "engines.providers.refusal.invalid":
    "Questa modifica non è accettata. Non è cambiato nulla.",
  "engines.providers.refusal.file_unreadable":
    "Il file dei motori non si è potuto leggere. Non è cambiato nulla.",
  "engines.providers.refusal.file_not_written":
    "La modifica non si è potuta salvare. Non è cambiato nulla.",
  "engines.providers.refusal.no_audit":
    "Questa installazione non può registrare la modifica, quindi non è cambiato nulla.",
  "engines.providers.refusal.unreachable":
    "Il servizio dei motori di FreeDuet non ha risposto. Non è cambiato nulla.",
  "engines.providers.freeNote":
    "\u201cGratuito\u201d è l'etichetta di FreeDuet, presa dai termini del provider. Alcuni provider (Google, per esempio) ti fatturano se la fatturazione è attiva per il tuo progetto.",
  "engines.providers.googleData":
    "Nel livello gratuito di Google, ciò che invii può essere usato per migliorare i suoi prodotti e può essere letto da persone. Non vale nello Spazio economico europeo, in Svizzera e nel Regno Unito.",
  "engines.providers.liveNote":
    "Modello Live: un modello vocale. FreeDuet legge la trascrizione scritta della sua risposta parlata e non conserva l’audio.",
  "engines.providers.blurb.kilo":
    "Modelli gratuiti di molti fornitori, tramite Kilo Gateway.",
  "engines.providers.blurb.anonrouter":
    "Modelli AI privati, a pagamento per uso con crediti prepagati. Costa denaro, quindi qui non si può attivare.",
  "engines.providers.blurb.zai": "Modelli GLM gratuiti di Z.ai.",
  "engines.providers.kiloData":
    "I modelli gratuiti di Kilo possono girare su fornitori che registrano ciò che ricevono e lo usano per migliorare i loro servizi. I membri trattano posta e dati personali: non scegliere un membro il cui lavoro è privato.",
  "engines.providers.zaiData":
    "I server di Z.ai sono in Cina. FreeDuet non ha ancora controllato i termini di Z.ai sui dati.",
  "engines.providers.useFor": "Usa per",
  "engines.providers.useForNone":
    "Nessun membro lo usa ancora. Lo usano gli assistenti leggeri. Seleziona i membri che possono inviare il proprio lavoro a questo servizio.",
  "engines.providers.warn.inbox": "Invia la tua posta a questo servizio.",
  "engines.providers.warn.concierge":
    "Invia le tue prenotazioni a questo servizio.",
  "engines.providers.modelsEmpty":
    "L'elenco è vuoto. Scrivi il nome del modello.",
  "engines.providers.modelsLoaded": {
    one: "{count} modello caricato. Sceglilo nella casella.",
    other: "{count} modelli caricati. Scegline uno nella casella.",
  },
  "engines.providers.switchOn": "Attiva {name}",
  "engines.providers.changeFailed": "Non è stato possibile modificarlo.",
  "engines.providers.keySaveFailed": "Non è stato possibile salvare la chiave.",
  "engines.providers.listFailed": "Non è stato possibile caricare l'elenco.",
  "engines.providers.keyRemoveFailed":
    "Non è stato possibile rimuovere la chiave.",
  "engines.providers.saveFailed": "Non è stato possibile salvarlo.",
  "engines.providers.testFailed": "Non è stato possibile eseguire la prova.",
  "engines.tokens.title": "Token",
  "engines.tokens.description":
    "Che cosa ha usato ogni membro su ogni motore, come l'ha riportato il motore stesso. I giorni sono contati in UTC.",
  "engines.tokens.fallback":
    "Non è stato possibile caricare i conteggi dei token.",
  "engines.tokens.empty": "Nessun turno è stato ancora contato.",
  "engines.tokens.unavailable":
    "I conteggi dei token non sono disponibili in questo momento.",
  "engines.tokens.problem":
    "Non è stato possibile leggere il file che conserva i conteggi, quindi alcuni numeri potrebbero mancare.",
  "engines.tokens.notReported": "non riportato",
  "engines.tokens.col.engine": "Motore",
  "engines.tokens.col.week": "Ultimi 7 giorni",
  "engines.tokens.allMembers": "Tutti i membri",
  "engines.tokens.note":
    "L'input conta ogni token dato al modello, compresi quelli in cache. Ogni riga conta i tentativi del motore: un nuovo tentativo sullo stesso motore conta di nuovo. Un tentativo il cui motore non ha riportato nulla aggiunge il suo tempo e nessun token. Il tempo è misurato qui, dall'inizio alla fine di ogni tentativo.",
  "engines.tokens.savedWeek": "Risparmiato negli ultimi 7 giorni",
  "engines.tokens.savedNote":
    "«Risparmiato» indica i token passati da motori gratuiti, nel cloud o sul tuo computer. Il tuo abbonamento a Claude Code è a tariffa fissa e i motori a pagamento costano denaro, quindi nessuno dei due conta.",
  "engines.tokens.currencyHelp":
    "Clicca su un importo per passare da euro a dollari.",
  "engines.tokens.reference":
    "Ai prezzi di listino di {model} ({input} in ingresso, {output} in uscita per milione di token, {date}); {euro} = {rate} ({rateDate}).",
  "engines.tokens.under": "meno di {amount}",
  "engines.tokens.nothingYet": "ancora nulla",
  "engines.tokens.plus": "più {time}",
  "engines.tokens.toDollars": "{amount}. Mostra gli importi in dollari",
  "engines.tokens.toEuros": "{amount}. Mostra gli importi in euro",
  "engines.tokens.amount": "{amount} token",
  "engines.tokens.timeLocal": "{time} sulla tua GPU",
  "engines.tokens.timeCloud": "{time} su un motore cloud gratuito",
  "engines.tokens.and": " e ",
  "engines.tokens.timeTail": "{parts}, token non riportati",
  "engines.tokens.cell":
    "{input}\u00a0ingresso\u00a0·\u00a0{output}\u00a0uscita",
  "engines.tokens.partial": "{reported} tentativi su {total} riportati",
  "engines.dur.under": "meno di 1 min",
  "engines.dur.min": "{minutes}\u00a0min",
  "engines.dur.hourMin": "{hours}\u00a0h {minutes}\u00a0min",
  "engines.usage.bySource": "Per origine",
  "engines.usage.byMember": "Per membro",
  "engines.usage.time": "Tempo",
  "engines.usage.source.person": "Tu",
  "engines.usage.source.routine": "Routine",
  "engines.usage.source.handoff": "Tra membri",
  "engines.usage.source.other": "Altro",
  "engines.usage.source.unknown": "Prima (non registrato)",
  "engines.usage.title": "Dove sono andati gli ultimi 7 giorni",
  "engines.usage.note":
    "Le quote riguardano i token riportati dai motori (input più output) oppure il tempo quando è scelto «Tempo»; i tentativi che non hanno riportato token aggiungono solo tempo. «Tu» sono i tuoi messaggi, «Routine» sono le routine e i check-in, «Tra membri» sono i passaggi di consegne e «Altro» è tutto il resto, come le esecuzioni proprie di un'installazione.",
  "engines.usage.nothing": "Negli ultimi 7 giorni non è stato contato nulla.",
  "engines.usage.chartsFailed":
    "Non è stato possibile disegnare i grafici di utilizzo. La tabella qui sotto non è interessata.",
  "engines.usage.restMembers": "Altri membri",
  "engines.usage.limitTitle": "Limiti del piano",
  "engines.usage.limitNone":
    "Nessun motore è trattenuto da un limite in questo momento.",
  "engines.usage.limitNote":
    "Non viene mostrata una percentuale del limite settimanale del tuo piano: l'abbonamento non la comunica a FreeDuet. Un motore lo segnala solo quando ha raggiunto un limite, con l'ora in cui è atteso di nuovo.",
  "engines.usage.limitFive": "Ultime 5 ore: {percent}, si azzera alle {time}",
  "engines.usage.limitFiveNoTime": "Ultime 5 ore: {percent}",
  "engines.usage.limitWeek": "Settimana: {percent}, si azzera {time}",
  "engines.usage.limitWeekNoTime": "Settimana: {percent}",
  "engines.usage.limitSeen": "letto alle {time}",
  "engines.usage.limitOk": "nei limiti",
  "engines.usage.limitWarn": "vicino al limite",
  "engines.usage.limitHit": "limite raggiunto fino alle {time}",
  "engines.usage.limitHitNow": "limite raggiunto",
  "engines.usage.range": "da {from} a {to}, giorni UTC",
  "engines.usage.splitBy": "Dividi per",
  "engines.usage.measure": "Misura",
  "engines.usage.perDay": "{title}: {metric} al giorno",
  "engines.usage.perDayUtc": "{title}: {metric} al giorno, UTC",
  "engines.usage.day": "Giorno",
  // connections-begin
  "connections.connect": "Collega",
  "connections.reconnect": "Ricollega",
  "connections.connected": "Collegato",
  "connections.teamAccount": "Account del team",
  "connections.disconnect": "Scollega",
  "connections.disconnecting": "Scollego…",
  "connections.startFailed":
    "Non sono riuscito ad avviare il collegamento, quindi non è stato collegato nulla. Riprova, oppure chiedi a un amministratore se continua a succedere.",
  "connections.list.auth.no-broker":
    "Il collegamento delle app non è ancora configurato, quindi non è stato registrato nulla. Chiedi a un amministratore di configurarlo.",
  "connections.list.auth.not-supported":
    "Qui le app si collegano una volta sola, con Collega nella pagina dell'app. Non vengono autorizzate un'azione alla volta.",
  "connections.list.auth.missing-handle":
    "Quel link non dice quale autorizzazione completa, quindi non è stato fatto nulla. Ricomincia dalla pagina dell'app.",
  "connections.list.auth.no-attempt":
    "Non c'è nessuna autorizzazione in corso da completare. Potrebbe essere scaduta o iniziata in un'altra sessione. Ricomincia dalla pagina dell'app.",
  "connections.list.auth.vendor-unavailable":
    "L'app non ha risposto quando {product} ha provato a completare quell'autorizzazione, quindi non è stato registrato nulla. Riprova il link tra un attimo.",
  "connections.list.auth.not-your-authorization":
    "Quel link non corrisponde all'autorizzazione che hai in corso, quindi non è stato registrato nulla. Completala nella scheda in cui l'hai avviata, oppure ricomincia dalla pagina dell'app.",
  "connections.list.auth.not-finished":
    "Quell'autorizzazione non è ancora terminata, quindi non è stato registrato nulla. Completala nell'app, poi apri di nuovo il link.",
  "connections.list.auth.authorization-failed":
    "L'app non ha completato quell'autorizzazione, quindi non è stato registrato nulla. Ricomincia dalla pagina dell'app.",
  "connections.list.auth.context-changed":
    "L'account di quell'app è cambiato mentre l'autorizzazione era aperta, quindi non è stato registrato nulla. L'accesso dato al vecchio account è stato rimosso. Ricomincia dalla pagina dell'app.",
  "connections.list.auth.not-permitted":
    "Non puoi più collegare l'account di quell'app, quindi non è stato registrato nulla. Il tuo accesso o la configurazione dell'app sono cambiati mentre l'autorizzazione era aperta. Chiedi a un amministratore se ti aspettavi di completarla.",
  "connections.list.auth.cancelled":
    "Quell'autorizzazione è stata annullata mentre veniva completata, quindi non è stato registrato nulla. L'accesso che aveva dato è stato rimosso.",
  "connections.list.auth.cancelled-left-live":
    "Quell'autorizzazione è stata annullata mentre veniva completata, quindi non è stato registrato nulla. L'accesso che aveva dato non si è potuto rimuovere, quindi l'app potrebbe ancora consentire l'azione che hai annullato. Per rimuoverlo, scollega l'app dalla sua pagina, poi collegala di nuovo e autorizza solo ciò che vuoi.",
  "connections.list.auth.not-recorded":
    "Non sono riuscito a registrare quell'autorizzazione, quindi non è stato salvato nulla. Ricomincia dalla pagina dell'app, oppure chiedi a un amministratore se continua a succedere.",
  "connections.list.description":
    "Le app e gli account che i tuoi membri usano come te. Aprine uno per collegarlo o cambiarlo.",
  "connections.list.connectFailed":
    "Non sono riuscito a collegare quell'account. Non è stato salvato nulla. Riprova.",
  "connections.list.title": "Le tue connessioni",
  "connections.list.loading": "Caricamento delle connessioni…",
  "connections.list.loadError":
    "Non sono riuscito a caricare le tue connessioni. Ricarica la pagina, oppure chiedi a un amministratore se continua a succedere.",
  "connections.list.empty":
    "Ancora niente da collegare. Le app compaiono qui quando un amministratore le attiva.",
  "connections.list.count": "{inUse} in uso · {total} in tutto",
  "connections.list.search": "Cerca connessioni",
  "connections.list.noMatch": "Nessun risultato per “{query}”.",
  "connections.list.linksError":
    "Non sono riuscito a caricare GitHub e Slack, quindi non sono nell'elenco. Ricarica la pagina.",
  "connections.list.connectNamed": "Collega {title}",
  "connections.list.reconnectNamed": "Ricollega {title}",
  "connections.app.landed": "Hai appena autorizzato {action}.",
  "connections.app.pendingTitle": "L'account",
  "connections.app.loadError":
    "Non sono riuscito a caricare questa connessione. Ricarica la pagina, oppure chiedi a un amministratore se continua a succedere.",
  "connections.app.appLoadError":
    "Non sono riuscito a caricare questa app. Ricarica la pagina, oppure chiedi a un amministratore se continua a succedere.",
  "connections.app.notSetUp":
    "{title} non è ancora configurato. Un amministratore deve attivarlo prima che qualcuno possa collegarlo.",
  "connections.app.sharedDesc":
    "Condiviso dalla tua organizzazione. I membri agiscono come l'account del team.",
  "connections.app.brokeredDesc":
    "I membri lo usano come te e vedono solo ciò che vedi tu.",
  "connections.app.reassurance": "Nessun membro può usarlo come te.",
  "connections.app.tripPerAction": "Autorizza qui sotto le azioni che vuoi.",
  "connections.app.tripConnect":
    "Collegando, vai su {title} per approvare l'accesso.",
  "connections.app.connectedDesc":
    "I membri che autorizzi usano il tuo {title} come te. Scollegando, il loro accesso viene rimosso ovunque.",
  "connections.app.notYours": "Questa app non la colleghi tu.",
  "connections.app.oneShared":
    "I membri usano un solo account condiviso per questa app, lo stesso per tutti.",
  "connections.app.noApp": "{product} non ha nessuna app con questo nome.",
  "connections.app.yourAccount": "Il tuo account",
  "connections.app.notAvailable":
    "Non ancora disponibile. Prima un amministratore deve attivarla.",
  "connections.app.connectedAsYou":
    "I membri che autorizzi lo usano come te e vedono solo ciò che vedi tu.",
  "connections.app.notConnected":
    "Nessun membro può usarlo come te. Collegando, vai su {vendor} per approvare l'accesso.",
  "connections.app.disconnectedDone":
    "Scollegato. {product} non può più usare il tuo account {vendor}.",
  "connections.app.disconnectedUnconfirmed":
    "Scollegato qui. {vendor} non l'ha confermato, quindi rimuovi anche {product} nelle impostazioni di accesso di terze parti del tuo account {vendor}.",
  "connections.app.accessDesc":
    "Ciò che hai consentito, come l'ha registrato {vendor}. Può essere meno di quanto {product} ha chiesto.",
  "connections.app.access": "Accesso",
  "connections.app.allowed": "Consentito",
  "connections.app.vendorDidntSay": "{vendor} non l'ha detto.",
  "connections.identity.toolsDesc":
    "Permette ai tuoi membri di leggere e modificare i tuoi repository come te. Lo colleghi separatamente dal tuo account qui sopra.",
  "connections.identity.tools": "Strumenti",
  "connections.identity.githubTools": "Strumenti GitHub",
  "connections.identity.notConnected": "Non collegato",
  "connections.mail.neverRun": "Non è ancora stata eseguita.",
  "connections.mail.lastRun": {
    one: "Ultima esecuzione {when}: {count} messaggio. {total} in tutto.",
    other: "Ultima esecuzione {when}: {count} messaggi. {total} in tutto.",
  },
  "connections.mail.on": "Attiva. {activity}",
  "connections.mail.off": "Disattivata",
  "connections.mail.switchOff": "Disattiva",
  "connections.mail.switchOn": "Attiva",
  "connections.mail.delete": "Elimina",
  "connections.mail.lastProblem": "Ultimo problema: {error}",
  "connections.mail.description":
    "Regole permanenti che hai chiesto in chat. I tuoi membri le tengono e le applicano alla posta nuova ogni pochi minuti; non sono filtri di Gmail. Eliminare una regola non annulla ciò che ha già fatto.",
  "connections.mail.title": "Regole della posta",
  "connections.mail.search": "Cerca nelle regole della posta",
  "connections.mail.statusLabel": "Stato della regola",
  "connections.mail.allStatuses": "Tutti gli stati",
  "connections.mail.optActive": "Attive",
  "connections.mail.optPaused": "In pausa",
  "connections.mail.active": "Attiva",
  "connections.mail.paused": "In pausa",
  "connections.mail.noMatch": "Nessuna regola corrisponde a questi filtri.",
  "connections.mail.paging": {
    one: "{from}–{to} di {count} regola",
    other: "{from}–{to} di {count} regole",
  },
  "connections.mail.previous": "Precedente",
  "connections.mail.next": "Successiva",
  "connections.secret.aMember": "Un membro",
  "connections.secret.doneMemberCal":
    "Collegato. {name} ora può leggere la tua posta e il tuo calendario come te.",
  "connections.secret.doneMember":
    "Collegato. {name} ora può leggere la tua posta come te.",
  "connections.secret.doneBotsCal":
    "Collegato. I membri che autorizzi ora possono leggere la tua posta e il tuo calendario come te.",
  "connections.secret.doneBots":
    "Collegato. I membri che autorizzi ora possono leggere la tua posta come te.",
  "connections.secret.notAvailable":
    "Non ancora disponibile. Prima un amministratore deve attivarla.",
  "connections.secret.statusError":
    "Non sono riuscito a caricare se l'hai già collegata. Ricarica la pagina, oppure chiedi a un amministratore se continua a succedere.",
  "connections.secret.yourAccount": "Il tuo account",
  "connections.secret.connectedCal":
    "Collegato come {address}. Anche il tuo calendario è collegato. I membri che autorizzi la usano come te.",
  "connections.secret.connectedNoCal":
    "Collegato come {address}. Nessun calendario è collegato. I membri che autorizzi la usano come te.",
  "connections.secret.notConnected":
    "Nessun membro può usarla come te. Incolla qui sotto una password per le app per collegare il tuo Gmail.",
  "connections.secret.useDifferent": "Usa un'altra password per le app",
  "connections.secret.disconnected":
    "Scollegato. {product} non può più leggere la tua posta né il tuo calendario. Per essere sicuro che la password per le app smetta di funzionare, eliminala anche su {url}.",
  "connections.secret.formDesc":
    "Due passaggi su Google, poi incolla ciò che ti danno. Non viene salvato nulla se Gmail non lo accetta.",
  "connections.secret.connectTitle": "Collega",
  "connections.secret.memberWillUse": "{name} userà questa casella di posta.",
  "connections.secret.step1Lead":
    "Attiva la verifica in due passaggi per il tuo account Google, poi crea una password per le app su",
  "connections.secret.step1Tail":
    ". Chiamala {product} e copia le sedici lettere.",
  "connections.secret.step2Lead":
    "Per far vedere anche il calendario ai tuoi membri: in Google Calendar apri le Impostazioni, scegli il tuo calendario e copia il suo",
  "connections.secret.step2Link": "Indirizzo segreto in formato iCal",
  "connections.secret.step2Tail": ". Questo passaggio è facoltativo.",
  "connections.secret.address": "Il tuo indirizzo Gmail",
  "connections.secret.password": "Password per le app",
  "connections.secret.passwordHint":
    "Le sedici lettere di Google, con o senza gli spazi. Non è la tua password abituale.",
  "connections.secret.calendar":
    "Indirizzo segreto del calendario (facoltativo)",
  "connections.secret.calendarHint":
    "Chiunque abbia questo indirizzo può leggere il tuo calendario, quindi viene custodito con la stessa cura della password.",
  "connections.secret.checking": "Controllo con Gmail…",
  "connections.secret.canDoTitle": "Cosa permette ai tuoi membri di fare",
  "connections.secret.canDoDesc":
    "Una password per le app apre tutta la tua casella di posta, quindi vale la pena sapere cosa comporta.",
  "connections.secret.canDo":
    "I tuoi membri possono cercare e leggere la tua posta e guardare il tuo calendario. Non possono eliminare, spostare o etichettare nulla. Una risposta parte solo dopo la tua approvazione, e solo verso persone già presenti nel messaggio. Puoi scollegare in qualsiasi momento ed eliminare la password per le app su Google quando vuoi.",
  "connections.mode.goesShared": "L'account condiviso verrà scollegato.",
  "connections.mode.goesNoShared": "Nessun account condiviso è collegato.",
  "connections.mode.goesPersonal": {
    one: "{count} account personale verrà scollegato.",
    other: "{count} account personali verranno scollegati.",
  },
  "connections.mode.makeShared": "Rendi {title} condiviso",
  "connections.mode.makePersonal": "Rendi {title} personale",
  "connections.mode.titleShared": "Condividere un solo account {title}?",
  "connections.mode.titlePersonal":
    "Dare a ciascuno il proprio account {title}?",
  "connections.mode.checking": "Controllo cosa cambierebbe…",
  "connections.mode.everyone":
    "Chiunque usi un membro con questa app agirà come questo unico account.",
  "connections.cancel": "Annulla",
  "connections.dir.description":
    "La directory di app di {name}. Aggiungi un'app per rendere i suoi strumenti disponibili ai membri. Ogni persona collega comunque il proprio account prima che legga qualsiasi cosa.",
  "connections.dir.appsTitle": "App",
  "connections.dir.appsDesc":
    "Cerca per nome. Nessuno qui ha controllato queste app.",
  "connections.dir.searchAria": "Cerca nelle app di {name}",
  "connections.dir.searchPlaceholder": "Cerca per nome dell'app",
  "connections.dir.noMatch": 'Nessuna app di {name} corrisponde a "{query}".',
  "connections.dir.none": "{name} non ha restituito nessuna app.",
  "connections.dir.actions": {
    one: "{count} azione",
    other: "{count} azioni",
  },
  "connections.dir.added": "Aggiunta",
  "connections.dir.adding": "Aggiungo…",
  "connections.dir.add": "Aggiungi",
  "connections.grants.consentFailed":
    "{product} ha risposto senza un link di consenso, quindi non è stato autorizzato nulla. Riprova, oppure chiedi a un amministratore se continua a succedere.",
  "connections.grants.title": "Azioni",
  "connections.grants.readError":
    "Non riesco a leggere cosa consente questo account in questo momento.",
  "connections.grants.retry": "Riprova",
  "connections.grants.description":
    "Raggruppate per il permesso che ogni azione richiede. Corrisponde a ciò che mostra la schermata di consenso.",
  "connections.grants.search": "Cerca azioni",
  "connections.grants.wholeApp": "Tutto in questa app, approvato insieme",
  "connections.grants.noPermission": "Non chiede nessun permesso proprio",
  "connections.grants.needs": "Richiede {scopes}",
  "connections.grants.authorize": "Autorizza",
  "connections.grants.hidden": {
    one: "{count} altra azione non ancora autorizzata. Cerca per trovarla.",
    other:
      "{count} altre azioni non ancora autorizzate. Cerca per trovarne una.",
  },
  "connections.grants.noMatch": "Nessuna azione corrisponde a questa ricerca.",
  "connections.grants.before": "Prima di autorizzare {action}",
  "connections.grants.continue": "Continua al consenso",
  "connections.grants.notRequired": "Non richiede autorizzazione.",
  "connections.grants.authorized": "Autorizzata.",
  "connections.grants.notYet": "Non ancora autorizzata.",
  "connections.grants.notYetAdmin":
    "Non ancora autorizzata. Un amministratore può autorizzarla.",
  "connections.grants.missing":
    "Manca {missing}. Un amministratore deve impostarlo. Autorizzare non lo risolve.",
  "connections.grants.missingSetting":
    "Manca un'impostazione. Un amministratore deve impostarla. Autorizzare non la risolve.",
  "connections.grants.unknown":
    "Non sono riuscito a leggere questa azione in questo momento. {reason}",
  "connections.row.connectKey":
    "Questa app si collega con una chiave, non con una pagina di accesso, quindi non è stato collegato nulla. Ricarica la pagina e premi di nuovo Collega.",
  "connections.row.noAuth":
    "{title} non ha bisogno di un account. I membri che ce l'hanno possono usarla così com'è.",
  "connections.row.verified":
    "Collegato con la tua chiave. Ultimo controllo: {date}.",
  "connections.row.failedCheck":
    "La tua chiave non ha superato un controllo con {title}. Potrebbe essere la chiave, oppure {title} stesso. Il tuo account è ancora collegato. Premi Ricontrolla per riprovare, oppure scollega e collega con una nuova chiave.",
  "connections.row.noSafeCheck":
    "Collegato con la tua chiave. Non è stata controllata con {title}. In quel momento {title} non aveva un modo sicuro per controllare una chiave. Riguarda l'app, non la tua chiave.",
  "connections.row.unchecked":
    "Collegato con la tua chiave. Non è stata controllata con {title}.",
  "connections.row.keyStillWorks":
    "Scollegato. La tua chiave funziona ancora su {title}. Cambiala lì per interrompere ogni accesso.",
  "connections.row.asksForKey":
    "{title} si collega con una chiave che hai già. Il pulsante Collega te la chiede.",
  "connections.row.signedIn": "Accesso eseguito con {title}. {description}",
  "connections.row.yourAccount": "Il tuo account",
  "connections.row.keyMissing": "Chiave mancante",
  "connections.row.recheck": "Ricontrolla",
  "connections.row.rechecking": "Controllo…",
  "connections.row.perAction": "Approvato per azione",
  "connections.row.connectYour": "Collega il tuo account",
  "connections.row.checkingNeeds": "Controllo di cosa ha bisogno l'app…",
  "connections.row.noNeeds":
    "Non sono riuscito a scoprire di cosa ha bisogno questa app. Chiudi e riprova.",
  // connections-end
  // computer-begin
  "computer.tool.readPage": "Ha letto la pagina",
  "computer.tool.readPageCount": {
    one: "{count} elemento su cui può agire",
    other: "{count} elementi su cui può agire",
  },
  "computer.tool.filledIn": "Ha compilato",
  "computer.tool.choseIn": "Ha scelto in",
  "computer.tool.clicked": "Ha cliccato",
  "computer.tool.pressed": "Ha premuto",
  "computer.tool.listedFiles": "Ha elencato i file",
  "computer.tool.itemsInWorkspace": {
    one: "{count} elemento nello spazio di lavoro",
    other: "{count} elementi nello spazio di lavoro",
  },
  "computer.tool.nothingSaved": "ancora nulla di salvato",
  "computer.tool.readFile": "Ha letto il file",
  "computer.tool.ranCommand": "Ha eseguito un comando",
  "computer.tool.addedToFile": "Ha aggiunto al file",
  "computer.tool.savedFile": "Ha salvato il file",
  "computer.tool.scrolled": "Ha fatto scorrere la pagina",
  "computer.signIn.waiting": "In attesa che tu acceda",
  "computer.signIn.signedIn": "Accesso eseguito",
  "computer.signIn.failed": "L'accesso non è andato a buon fine",
  "computer.signIn.open": "Apri l'accesso privato",
  "computer.signIn.dialogTitle": "Accedi a {site}",
  "computer.signIn.dialogBody":
    "Va al browser del tuo membro, non in questa conversazione.",
  "computer.output.truncated":
    "L'output era troppo lungo. Questa è la parte finale.",
  "computer.output.nothing": "Non ha stampato nulla.",
  "computer.output.timedOut": "È durato troppo ed è stato fermato.",
  "computer.output.exitCode": "Codice di uscita {code}.",
  "computer.activity.ran": "Eseguito",
  "computer.activity.read": "Letto",
  "computer.activity.saved": "Salvato",
  "computer.activity.listed": "Elencato",
  "computer.activity.workspace": "lo spazio di lavoro",
  "computer.activity.refused": "Un limite l'ha rifiutato.",
  "computer.activity.empty":
    "Ancora niente. Qui compaiono i comandi che il membro esegue e i file che legge.",
  "computer.control.handBack": "Restituisci al membro",
  "computer.control.take": "Prendi il controllo",
  "computer.control.finishing": "Sto finendo l'azione in corso…",
  "computer.control.close": "Chiudi il Computer",
  "computer.control.open": "Apri il Computer",
  "computer.panel.sidebar": "Barra laterale del Computer",
  "computer.live.cantShow": "Non sono riuscito a mostrare lo schermo.",
  "computer.live.drivingLabel":
    "Lo schermo del membro. Hai il controllo. Clicca e scrivi qui.",
  "computer.live.label": "Lo schermo del membro, in diretta",
  "computer.view.aPage": "Una pagina",
  "computer.view.openedDuring":
    "Aperta durante questo turno. Da allora lo schermo è cambiato.",
  "computer.view.noPage": "In questo turno non è stata aperta nessuna pagina.",
  "computer.view.cantShow": "Al momento non posso mostrare lo schermo",
  "computer.view.cantShowHelp":
    "Il membro potrebbe star ancora lavorando. Se continua a succedere, chiedi a un amministratore di controllare il suo Computer.",
  "computer.view.blank": "Il membro non ha ancora aperto nessuna pagina.",
  "computer.view.waiting": "In attesa dello schermo del membro…",
  "computer.view.unavailable": "Lo schermo non è disponibile al momento.",
  "computer.view.alt": "Quello che il membro sta guardando",
  "computer.view.open": "Apri lo schermo del membro a schermo intero",
  "computer.view.youHaveControl": "Hai il controllo",
  "computer.view.botNeedsYou": "Il membro ha bisogno di te.",
  "computer.view.cancelRequest": "Annulla la richiesta",
  "computer.view.finishingBot":
    "Il membro sta finendo l'azione in corso prima di darti il controllo…",
  "computer.view.recovery":
    "Il Computer si è fermato mentre avevi il controllo. Prendi il controllo per controllare la pagina, poi restituiscilo al membro.",
  "computer.view.interrupted":
    "Il Computer si è fermato prima che qualcuno prendesse il controllo. Il membro lo chiederà di nuovo se ha ancora bisogno di te.",
  "computer.view.secretNeedsHost": "{host} richiede: {what}",
  "computer.view.secretNeedsPage": "La pagina richiede: {what}",
  "computer.view.secretType": "Scrivilo qui e va dentro la pagina.",
  "computer.view.secretPlaceholder": "Non viene mai mostrato al membro",
  "computer.view.secretGoesHost":
    "Va direttamente a {host}. {product} non lo vede mai.",
  "computer.view.secretGoesPage":
    "Va direttamente alla pagina. {product} non lo vede mai.",
  "computer.view.sending": "Invio…",
  "computer.view.send": "Invia alla pagina",
  "computer.view.checking": "Controllo chi ha il controllo…",
  "computer.view.drivingOpen":
    "Hai il controllo. Apri lo schermo per cliccare e scrivere.",
  "computer.view.botHas": "Il controllo è del membro.",
  "computer.view.dialog": "Lo schermo del membro",
  "computer.view.close": "Chiudi lo schermo del membro",
  "computer.view.turnAlt": "Quello che questo turno aveva aperto",
  "computer.view.finishingYou":
    "Sto finendo l'azione in corso prima di darti il controllo…",
  "computer.view.drivingClick":
    "Hai il controllo. Clicca e scrivi sulla pagina.",
  "computer.handoff.noCall":
    "La chiamata dello strumento di questo passaggio di mano non è in questa conversazione.",
  "computer.handoff.answered":
    "A questa chiamata dello strumento è già stata data risposta.",
  "computer.handoff.running": "Questa attività è già in corso.",
  "computer.handoff.unreachable":
    "Non è stato possibile raggiungere il computer. Riprova per riprendere.",
  "computer.handoff.couldntResume":
    "Non sono riuscito a riprendere l'attività.",
  "computer.handoff.waiting":
    "In attesa che finisca il passaggio di mano del browser.",
  "computer.handoff.paused":
    "In questa conversazione c'è un'attività del browser in pausa.",
  "computer.handoff.stopWaiting": "Smetti di aspettare",
  "computer.handoff.resume": "Riprendi l'attività",
  "computer.demo.everyWeekday": "Ogni giorno feriale alle 09:00",
  "computer.demo.everyDay": "Ogni giorno alle 09:00",
  "computer.demo.everyMonday": "Ogni lunedì alle 09:00",
  "computer.demo.everyHour": "Ogni ora",
  "computer.demo.scheduled":
    "Pianificato. /{slug} verrà eseguita la prossima volta {when}.",
  "computer.demo.seeRoutines": "Vedi le routine",
  "computer.demo.when": "Quando viene eseguita ({timezone})",
  "computer.demo.custom": "Espressione cron personalizzata",
  "computer.demo.cron": "Cron (minuto ora giorno mese giorno della settimana)",
  "computer.demo.reportIn": "Riferisci in",
  "computer.demo.onlyConversation": "L'unica conversazione di questo membro",
  "computer.demo.inputs": "Input per ogni esecuzione (facoltativo)",
  "computer.demo.title": "Insegna un flusso di lavoro nel browser",
  "computer.demo.intro":
    "Prendi il controllo, registra i passaggi, poi controlla la skill che ne viene fuori. I valori digitati e le immagini non vengono registrati. La registrazione si ferma dopo dieci minuti.",
  "computer.demo.recording": {
    one: "Registrazione di {title} · {count} passaggio",
    other: "Registrazione di {title} · {count} passaggi",
  },
  "computer.demo.left": "{time} rimasti",
  "computer.demo.limitReached": "Limite di tempo raggiunto. Mi fermo…",
  "computer.demo.stop": "Ferma la registrazione",
  "computer.demo.name": "Nome del flusso di lavoro",
  "computer.demo.namePlaceholder": "Trovare una fattura",
  "computer.demo.record": "Registra i tuoi passaggi",
  "computer.demo.takeControl":
    "Prendi il controllo del browser per iniziare a registrare.",
  "computer.demo.entry": {
    one: "{title} · {count} passaggio",
    other: "{title} · {count} passaggi",
  },
  "computer.demo.stoppedAtLimit": "fermata al limite di dieci minuti",
  "computer.demo.edit": "Modifica /{slug}",
  "computer.demo.runSchedule": "Esegui con una pianificazione",
  "computer.demo.reviewDraft": "Controlla la bozza della skill",
  "computer.demo.reviewTitle": "Controlla e modifica la skill",
  "computer.demo.reviewHelp":
    "Rinomina gli input e di' quale deve essere il risultato.",
  "computer.demo.saveUse": "Salva e usa con questo membro",
  "computer.demo.couldntSave": "Non sono riuscito a salvare la skill.",
  "computer.demo.ready":
    "/{slug} è pronta su questo membro. Scrivila nella conversazione con i tuoi input, oppure scegli «Esegui con una pianificazione» per farne una routine.",
  // computer-end
  // onboarding-begin (D181 stage 2o)
  "onboarding.welcome": "Ti diamo il benvenuto in {product}",
  "onboarding.welcomeLabel":
    "Una casella di messaggio dove affidi i compiti ai tuoi membri",
  "onboarding.welcomeHandOff": "Affida i compiti alla tua squadra di membri",
  "onboarding.computerTitle": "Ogni membro ha il suo computer",
  "onboarding.rosterTitle": "Scegli un membro o creane uno tuo",
  "onboarding.rosterLabel": "Elenco dei membri: {list} e uno tuo",
  "onboarding.rosterExample": "esempio",
  "onboarding.rosterAvailable": "disponibile",
  "onboarding.exampleTag": "Esempio",
  "onboarding.ownBot": "Un membro tuo",
  "onboarding.localTitle": "Dove sono i tuoi dati",
  "onboarding.localKeptIntelligence":
    "Le conversazioni e la memoria sono conservate in CopilotKit Intelligence, nel cloud di CopilotKit a meno che tu non lo ospiti da te.",
  "onboarding.localKeptDatabase":
    "Le conversazioni e la memoria restano nello stesso database. Non viene inviato nulla a un servizio di memoria esterno.",
  "onboarding.localBody":
    "I tuoi membri e le impostazioni restano nel database di questa installazione. {kept} Quello che chiedi va al tuo modello di IA.",
  "onboarding.telemetryOff":
    "CopilotKit non riceve eventi d'uso da questa installazione, perché qui la telemetria è disattivata.",
  "onboarding.telemetryOn":
    "CopilotKit riceve anche eventi d'uso. Imposta DO_NOT_TRACK=1 per disattivarli.",
  "onboarding.agentsTitle": "Porta gli agenti che hai già",
  "onboarding.agentsBody":
    "Qualsiasi agente AG-UI può entrare come membro. Aggiungine uno da Membri, poi Nuovo membro.",
  "onboarding.frameworksLabel": "Framework che funzionano come membri: {list}",
  "onboarding.moreOpenBot":
    "L'assistente self-hosted su cui è costruito {product}.",
  "onboarding.moreOpenMuse":
    "Un agente personale con il suo browser e i suoi file, su iOS, Android e web.",
  "onboarding.moreOpenDots":
    "Colleghi sempre attivi per messaggi, chiamate e Slack.",
  "onboarding.orgTitle": "Installalo per la tua organizzazione",
  "onboarding.orgBody":
    "Esegui una sola immagine container, oppure un chart Helm per EKS, GKE o AKS. Le tue persone accedono con Google, Microsoft o Okta. Le installazioni per le aziende sono disponibili ora in accesso anticipato.",
  "onboarding.earlyAccess": "Richiedi l'accesso anticipato",
  "onboarding.moreFrom": "Altro da CopilotKit",
  "onboarding.setupTitle": "Controlla la configurazione",
  "onboarding.setupBody": "Guarda cosa è pronto e cosa resta da configurare.",
  "onboarding.continue": "Continua",
  "onboarding.notNow": "Non ora",
  "onboarding.gmailFailed":
    "Non sono riuscito a collegare Gmail e Calendar. Riprova.",
  "onboarding.start": "Inizia a usare {product}",
  "onboarding.checklist.noStart":
    "Non sono riuscito ad avviare il collegamento. Riprova.",
  "onboarding.checklist.checking": "Controllo in corso…",
  "onboarding.checklist.checkAgain": "Controlla di nuovo",
  "onboarding.checklist.recheckFailed":
    "Non sono riuscito a controllare di nuovo. Riprova.",
  "onboarding.checklist.readFailed":
    "Non sono riuscito a controllare la configurazione. Controlla di nuovo, oppure vai avanti e guarda più tardi in Impostazioni.",
  "onboarding.checklist.aria": "Configurazione",
  "onboarding.checklist.unchecked": {
    one: "1 cosa non è ancora stata controllata.",
    other: "{count} cose non sono ancora state controllate.",
  },
  "onboarding.checklist.allSet": "Tutto è configurato.",
  "onboarding.checklist.gaps": {
    one: "1 cosa richiede configurazione",
    other: "{count} cose richiedono configurazione",
  },
  "onboarding.checklist.required": {
    one: "1 è obbligatoria",
    other: "{count} sono obbligatorie",
  },
  "onboarding.checklist.gapsRequired": "{gaps} e {required}.",
  "onboarding.checklist.optional": {
    one: "{gaps}. {product} funziona anche senza.",
    other: "{gaps}. {product} funziona anche senza di esse.",
  },
  "onboarding.checklist.notifTitle": "Notifiche",
  "onboarding.checklist.notifBrowser":
    "{product} ti avvisa in questo browser quando ha bisogno di te.",
  "onboarding.checklist.notifPhone":
    "{product} ti avvisa sul telefono quando ha bisogno di te.",
  "onboarding.checklist.notifBlocked":
    "Bloccate per questo sito. Consenti le notifiche nelle impostazioni del sito del tuo browser.",
  "onboarding.checklist.notifUnsupported":
    "Questo browser non può mostrare le notifiche.",
  "onboarding.checklist.notifWithout":
    "Senza notifiche, vedi cosa ha bisogno di te solo quando guardi.",
  "onboarding.checklist.requiredTag": "Obbligatorio",
  "onboarding.checklist.ready": "Pronto",
  "onboarding.checklist.notChecked": "Non controllato",
  "onboarding.checklist.needsSetup": "Da configurare",
  "onboarding.checklist.guide": "Guida alla configurazione",
  "onboarding.checklist.later": "Puoi collegarlo più tardi in Connessioni.",
  "onboarding.checklist.connecting": "Collegamento in corso…",
  "onboarding.checklist.connect": "Collega",
  "onboarding.checklist.turnOn": "Attiva",
  "onboarding.checklist.openPage": "Apri {link}.",
  "onboarding.checklist.setNames": "Imposta {names}, poi riavvia {product}.",
  "onboarding.checklist.orAdd": "Oppure aggiungine una in {link}.",
  "onboarding.checklist.and": " e ",
  "newbot.title": "Nuovo membro",
  "newbot.addressMissing": "Inserisci l'indirizzo del tuo agente.",
  "newbot.cancel": "Annulla",
  "newbot.back": "Indietro",
  "newbot.checking": "Controllo in corso…",
  "newbot.creating": "Creazione in corso…",
  "newbot.create": "Crea",
  "newbot.continue": "Continua",
  "newbot.ready": "{name} è pronto",
  "newbot.takingYou": "Ti ci porto subito…",
  "newbot.private": "Privato",
  "newbot.privateLine": "Solo tu puoi vederlo e parlarci.",
  "newbot.public": "Pubblico",
  "newbot.publicLine": "Tutti in {product} possono trovarlo e usarlo.",
  "newbot.name": "Nome",
  "newbot.namePlaceholder": "Revisione spese",
  "newbot.titleLabel": "Titolo",
  "newbot.optional": "Facoltativo",
  "newbot.titlePlaceholder": "Operazioni finanziarie",
  "newbot.titleHelp": "Poche parole mostrate sotto il suo nome.",
  "newbot.instructions": "Istruzioni",
  "newbot.role": "Ruolo",
  "newbot.instructionsPlaceholder":
    "Controlla le ricevute, classifica le spese e prepara i resoconti dei rimborsi.",
  "newbot.instructionsHelpHere":
    "Come deve lavorare. Se lo lasci vuoto, aiuta con qualsiasi cosa.",
  "newbot.instructionsHelpOther":
    "Aggiunto alle istruzioni dell'agente stesso.",
  "newbot.whoCanSee": "Chi può vederlo",
  "newbot.whereRun": "Dove girerà il tuo membro?",
  "newbot.runHere": "Fallo girare qui",
  "newbot.runHereLine":
    "{product} lo fa girare per te. Non c'è nulla da configurare e può partire subito.",
  "newbot.runHereOff":
    "Non ancora disponibile. Prima un amministratore deve attivarlo.",
  "newbot.orConnect": "oppure collegane uno che gestisci tu",
  "newbot.whereReached": "Dove si può raggiungere?",
  "newbot.address": "Indirizzo dell'agente",
  "newbot.addressHelp":
    "Funziona qualsiasi agente che parla AG-UI. {product} si collega all'agente, quindi deve essere raggiungibile dal server di {product}.",
  "newbot.key": "Chiave",
  "newbot.keyHelp":
    "Inviata come intestazione {header} a ogni richiesta e conservata cifrata.",
  "make.kind.design-system": "Sistema di design",
  "make.plain.design-system": "sistema di design",
  "make.starter.design-system": "Crea un design system per …",
  "make.kind.design": "Progetto grafico",
  "make.plain.design": "progetto grafico",
  "make.starter.design": "Crea un design per …",
  "make.kind.dashboard": "Pannello",
  "make.plain.dashboard": "pannello",
  "make.starter.dashboard": "Crea una dashboard di …",
  "make.kind.slides": "Presentazioni",
  "make.plain.slides": "presentazioni",
  "make.starter.slides": "Crea una presentazione su …",
  "make.kind.doc": "Documenti",
  "make.plain.doc": "documenti",
  "make.starter.doc": "Scrivi un documento su …",
  "make.kind.page": "Pagina web",
  "make.plain.page": "pagina web",
  "make.starter.page": "Crea una pagina web su …",
  "make.all": "Tutto",
  "make.byName": "Quello che {name} ha creato per te.",
  "make.byBots": "Quello che i tuoi membri hanno creato per te.",
  "make.savedUpNext": "Salvato in «Prossime» nelle Attività.",
  "make.loadError":
    "Non sono riuscito a caricare quello che è stato creato. Ricarica la pagina.",
  "make.empty": "Ancora niente di creato.",
  "make.emptyHelp":
    "Tocca + per scegliere cosa creare. Quello che crea {name} compare qui.",
  "make.yourBot": "il tuo membro",
  "make.noneOfKind":
    "Per ora non c'è niente in «{kind}». Tocca + per crearne uno.",
  "make.listAria": "Creato per te",
  "make.question": "Cosa deve creare {name}?",
  "make.show": "Mostra",
  "make.making": "Sto creando: {kind}",
  "make.starting": "Avvio in corso…",
  "make.close": "Chiudi",
  "make.whatToMake": "Cosa creare",
  "make.makeKind": "Crea: {kind}",
  "make.something": "Crea qualcosa",
  "upnext.yourBot": "Il tuo membro",
  "upnext.cancel": "Annulla",
  "upnext.cancelNamed": "Annulla {title}",
  "upnext.aria": "Prossime",
  "upnext.comingUp": "In arrivo",
  "upnext.loadError":
    "Non sono riuscito a caricare «Prossime». Ricarica la pagina.",
  "upnext.noMatch": "Nessun risultato per «{query}».",
  "upnext.started": "Avviato. {name} se ne sta occupando.",
  "upnext.activityError":
    "Non sono riuscito a caricare quello che {name} ha in programma. Ricarica la pagina.",
  "upnext.fromApp": "Da {app}",
  "upnext.aConnectedApp": "un'app collegata",
  "upnext.youAsked": "Me l'hai chiesto tu",
  "upnext.hideNamed": "Nascondi {title}",
  "upnext.startNamed": "Avvia {title}",
  "upnext.hide": "Nascondi",
  "upnext.start": "Avvia",
  "upnext.conversationsError":
    "Non sono riuscito a caricare le tue conversazioni. Ricarica la pagina.",
  "upnext.plateTitle": "Cosa posso toglierti dalle mani?",
  "upnext.plateBody":
    "Do un'occhiata alla tua posta e al tuo calendario per cercare cose che posso gestire.",
  "upnext.checks": "Cosa controlla",
  "upnext.looking": "Sto guardando…",
  "upnext.showMe": "Fammi vedere",
  "upnext.nothingNew": "Per ora niente di nuovo. Continuo a controllare.",
  "upnext.checkFailed": "Non sono riuscito a controllare adesso. Riprova.",
  "upnext.slow": "Ci sta mettendo un po'. Le nuove attività compaiono qui.",
  "upnext.suggestTitle": "Lascia che {name} ti suggerisca delle attività",
  "upnext.suggestBody":
    "Controlla le tue app collegate ogni ora e ti scrive quando qualcosa ha bisogno di te. Può solo leggere.",
  "upnext.turnOn": "Attiva",
  "memory.err.load": "Non sono riuscito a caricare la memoria",
  "memory.err.sources": "Non sono riuscito a caricare le fonti della memoria",
  "memory.err.actions":
    "Non sono riuscito a caricare le azioni delle app collegate",
  "memory.err.create": "Non sono riuscito a ricordare questo fatto",
  "memory.err.update": "Non sono riuscito ad aggiornare la memoria",
  "memory.err.delete": "Non sono riuscito a dimenticare questo ricordo",
  "memory.err.addSource": "Non sono riuscito ad aggiungere questa fonte",
  "memory.err.changeSource": "Non sono riuscito a modificare questa fonte",
  "memory.fact.button": "Ricorda un fatto",
  "memory.fact.help": "Tutti i tuoi membri lo sapranno.",
  "memory.fact.label": "Qualcosa che vuoi che i tuoi membri sappiano",
  "memory.fact.placeholder": "Preferisco le riunioni al mattino.",
  "memory.fact.cancel": "Annulla",
  "memory.fact.remember": "Ricorda",
  "memory.list.title": "I tuoi ricordi",
  "memory.list.yourBot": "il tuo membro",
  "memory.list.empty":
    "Ancora nessun ricordo. Aggiungine uno con «Ricorda un fatto».",
  "memory.list.inIntelligence": "Conservato in Intelligence",
  "memory.list.off": "Disattivato",
  "memory.list.formedBy": "Formato da {name}",
  "memory.list.formedByReview": "Formato da {name} · da rivedere",
  "memory.list.importedReview": "Importato · da rivedere",
  "memory.list.reviewed": "Rivisto",
  "memory.list.fromSource": "Da {source}",
  "memory.list.aConversation": "una conversazione",
  "memory.list.readAt": ", letto il {when}",
  "memory.list.openRecord": "Apri il record",
  "memory.list.edit": "Modifica",
  "memory.list.confirm": "Conferma",
  "memory.list.forget": "Dimentica",
  "memory.list.useAria": "Usa questo ricordo: {text}",
  "memory.list.editTitle": "Modifica ricordo",
  "memory.list.memory": "Ricordo",
  "memory.list.save": "Salva",
  "routines.day.today": "Oggi",
  "routines.day.tomorrow": "Domani",
  "routines.untitled": "Routine senza titolo",
  "routines.blk.done": "completata",
  "routines.blk.failed": "non riuscita",
  "routines.blk.running": "in esecuzione ora",
  "routines.blk.pending": "scaduta, non ancora registrata",
  "routines.blk.missed": "persa",
  "routines.blk.summary":
    "{count} esecuzioni: {day}, circa ogni {minutes} minuti",
  "routines.blk.doneOf": "{done} di {count} completate",
  "routines.nextRun": "Prossima esecuzione: {when} ({zone}).",
  "routines.nextRunHere":
    "{line} Nel tuo fuso orario ({zone}) corrisponde a {when}.",
  "routines.err.runs":
    "Non è stato possibile caricare le esecuzioni di questa routine.",
  "routines.err.list": "Non è stato possibile caricare le tue routine.",
  "routines.err.change": "Non è stato possibile modificare questa routine.",
  "routines.err.start": "Non è stato possibile avviare questa routine.",
  "routines.err.calendar":
    "Non è stato possibile caricare le tue prossime esecuzioni.",
  "routines.err.history":
    "Non è stato possibile caricare la cronologia delle esecuzioni.",
  "proactive.err.settings":
    "Non sono riuscito a caricare la ricerca in background",
  "proactive.err.suggestions": "Non sono riuscito a caricare i suggerimenti",
  "proactive.err.suggestion":
    "Non sono riuscito a caricare questo suggerimento",
  "proactive.err.turnOn":
    "Non sono riuscito ad attivare la ricerca in background",
  "proactive.err.change":
    "Non sono riuscito a modificare la ricerca in background",
  "proactive.err.run": "Non sono riuscito ad avviare la ricerca in background",
  "proactive.err.remove":
    "Non sono riuscito a rimuovere la ricerca in background",
  "proactive.err.start": "Non sono riuscito ad avviare questo suggerimento",
  "proactive.err.dismiss": "Non sono riuscito a scartare questo suggerimento",
  "demo.err.load": "Non sono riuscito a caricare le dimostrazioni",
  "demo.err.start": "Non sono riuscito ad avviare la registrazione",
  "demo.err.stop": "Non sono riuscito a fermare la registrazione",
  "demo.err.draft": "Non sono riuscito a preparare una bozza di skill",
  "demo.err.publish":
    "La skill è stata salvata, ma non è stato possibile collegarla alla sua dimostrazione",
  "demo.err.delete": "Non sono riuscito a eliminare la dimostrazione",
  "demo.err.schedule": "Non sono riuscito a pianificare questa skill",
  "resp.err.load": "Non sono riuscito a caricare le responsabilità",
  "resp.err.runs":
    "Non sono riuscito a caricare le esecuzioni della responsabilità",
  "resp.err.github": "Non sono riuscito a caricare le fonti di eventi GitHub",
  "resp.err.create": "Non sono riuscito a creare la responsabilità",
  "resp.err.update": "Non sono riuscito ad aggiornare la responsabilità",
  "resp.err.change": "Non sono riuscito a modificare la responsabilità",
  "resp.err.connectGithub": "Non sono riuscito a collegare gli eventi GitHub",
  "resp.err.disconnectGithub":
    "Non sono riuscito a scollegare gli eventi GitHub",
  "resp.err.triggers": "Non sono riuscito a caricare i trigger",
  "resp.err.addTrigger": "Non sono riuscito ad aggiungere il trigger",
  "resp.err.secretChange":
    "Non sono riuscito a cambiare il segreto del trigger",
  "resp.err.secretRead": "Non sono riuscito a leggere il segreto del trigger",
  "resp.err.removeTrigger": "Non sono riuscito a rimuovere il trigger",
  "resp.err.changeTrigger": "Non sono riuscito a modificare il trigger",
  "claude.notConnected.title": "Claude non è ancora collegato",
  "claude.notConnected.body":
    "Accedi sulla pagina di Claude; FreeDuet non vede mai la tua password. Esegui questo comando una volta in un terminale sul computer su cui gira FreeDuet, accedi lì, poi premi «Controlla di nuovo».",
  "claude.notInstalled.title":
    "Claude non è ancora installato su questo computer",
  "claude.notInstalled.body":
    "Ricostruisci il servizio in un terminale sul computer su cui gira FreeDuet, poi premi «Controlla di nuovo».",
  "claude.outcome.connected":
    "Claude è collegato. Invia di nuovo il tuo messaggio.",
  "claude.outcome.notConnected": "FreeDuet non vede ancora l'accesso.",
  "claude.outcome.notInstalled":
    "Claude non è ancora installato su questo computer.",
  "claude.outcome.waiting":
    "FreeDuet non ha ancora potuto capirlo. Riprova tra un momento.",
  "claude.outcome.elsewhere":
    "Il collegamento di Claude si fa dal computer su cui gira FreeDuet.",
  "claude.outcome.hosted": "Questo FreeDuet non collega un piano Claude.",
  "claude.outcome.noEngine": "Il motore di FreeDuet non è in esecuzione.",
  "claude.aria": "Collega il tuo piano Claude",
  "claude.checking": "Controllo",
  "claude.checkAgain": "Controlla di nuovo",
  "claude.sendAgain": "Invia di nuovo il mio messaggio",
  "claude.copied": "Copiato",
  "claude.copy": "Copia il comando",
  // onboarding-end
  // working-start (D188)
  "working.region": "Al lavoro ora",
  "working.nobody": "Al lavoro ora: nessuno",
  "working.ownTurn": "sta rispondendo a te",
  "working.for": "lavora da {duration}",
  "working.underMinute": "meno di un minuto",
  "working.minutes": { one: "{count} minuto", other: "{count} minuti" },
  "working.hours": { one: "{count} ora", other: "{count} ore" },
  "working.hoursMinutes": "{hours} h e {minutes} min",
  "working.seconds": "{seconds} sec",
  "working.signAgo": "ultimo segno di vita {duration} fa",
  "working.justStarted": "appena iniziato",
  "working.lastStep": "ultimo passo: {step}",
  "working.queued": "in attesa di partire",
  "working.waiting": "aspetta una tua risposta",
  "working.stuck": "bloccato: nessun segno di vita da {duration}",
  "working.didNotFinish": "non ha finito",
  "working.done": "finito",
  "working.tryAgain": "Riprova",
  "working.ringWaiting": "{name} aspetta un collega: {minutes} min",
  "working.ringStuck":
    "{name} aspetta un collega e sembra bloccato: {minutes} min",
  "working.step.writing": "scrivendo un file",
  "working.step.reading": "leggendo dei file",
  "working.step.command": "eseguendo un comando",
  "working.step.readPage": "leggendo una pagina",
  "working.step.usePage": "usando una pagina",
  "working.step.searching": "cercando",
  "working.step.mail": "lavorando sulla posta",
  "working.step.calendar": "controllando il calendario",
  "working.step.asking": "chiedendo a un collega",
  "working.step.notes": "usando i suoi appunti",
  "working.step.picture": "lavorando su un'immagine",
  "working.step.video": "lavorando su un video",
  "working.step.working": "al lavoro",
  "working.checking": "Controllo chi sta lavorando…",
  "working.cantTell": "Al momento non riesco a dire chi sta lavorando",
  "working.ringElsewhere":
    "{name} aspetta un collega (forse da un'altra conversazione): {minutes} min",
  // working-end
  // files-start
  "files.preview": "Anteprima",
  "files.previewClose": "Chiudi anteprima",
  "files.previewLoading": "Preparo l'anteprima…",
  "files.previewError": "Non riesco a mostrare l'anteprima di questo file.",
  "files.previewTooBig": "Troppo grande per l'anteprima, scaricalo.",
  "files.previewOtherFiles": "Questa pagina usa altri file: scarica lo zip.",
  "files.previewTextCut":
    "Si vede solo l'inizio. Scarica il file per leggerlo tutto.",
  "files.previewFrame": "Anteprima di {name}",
  "files.previewNote":
    "Mostrata in una scatola chiusa che non può leggere questa app. Una pagina può comunque mandare dati fuori: non scrivere mai una password o dati personali in un'anteprima.",
  "files.zip": "Scarica tutto (zip)",
  "files.zipping": "Preparo lo zip…",
  "files.zipError": "Non riesco a preparare lo zip.",
  "files.title": "File",
  "files.lead":
    "Il lavoro finito che {name} ha salvato nella sua cartella out. Qui puoi solo leggerlo e scaricarlo.",
  "files.rowDescription":
    "Il lavoro finito che {name} ha salvato, con Scarica per ogni file",
  "files.empty":
    "Ancora niente. Il lavoro finito compare qui quando {name} lo salva nella sua cartella out.",
  "files.refresh": "Aggiorna",
  "files.refreshing": "Aggiorno…",
  "files.download": "Scarica",
  "files.downloading": "Scarico…",
  "files.loading": "Carico i file…",
  "files.loadError": "Non sono riuscito a caricare i file.",
  "files.downloadError": "Non sono riuscito a scaricare quel file.",
  "files.more":
    "Altri file non sono mostrati. Sono elencati solo i primi {count}.",
  "files.size": "Dimensione {size}",
  "files.modified": "Modificato {when}",
  "files.purpose":
    "Sola lettura: il lavoro finito che questo collega ha salvato.",
  "files.allLabel": "File",
  "files.allDetail": "Il lavoro finito di tutti i membri in un posto solo.",
  "files.allPurpose":
    "Sola lettura: il lavoro finito di tutti i tuoi membri, in un posto solo.",
  "files.allEmpty": "Nessun lavoro finito ancora",
  "files.allOff":
    "{name}: nessun computer acceso in questo momento, quindi non c'è nulla da mostrare.",
  // files-end
  // mirror-start
  "mirror.title": "Stai guardando {name}",
  "mirror.purpose":
    "Sola lettura. Guardare non invia nulla a {name}: nessun messaggio, nessuna esecuzione, nessuna approvazione.",
  "mirror.watch": "Guarda",
  "mirror.watchLabel": "Guarda {name} al lavoro",
  "mirror.close": "Chiudi",
  "mirror.task": "Il compito",
  "mirror.steps": "Cosa ha fatto {name} finora",
  "mirror.noSteps":
    "Ancora nessun passaggio da mostrare. Compaiono qui mentre {name} lavora.",
  "mirror.more": "I passaggi più vecchi non sono mostrati.",
  "mirror.said": "{name} ha detto",
  "mirror.usedTool": "{step} · {tool}",
  "mirror.state.queued": "In attesa di iniziare",
  "mirror.state.working": "Al lavoro",
  "mirror.state.waiting": "Aspetta te",
  "mirror.state.stuck": "Bloccato: nessun segno di vita",
  "dot.idle": "Libero",
  "mirror.state.done": "Finito",
  "mirror.state.didNotFinish": "Non ha finito",
  "mirror.why": "Perché: {reason}.",
  "mirror.screen": "Lo schermo di {name}",
  "mirror.noScreen": "Nessuno schermo da mostrare in questo momento.",
  "mirror.loading": "Caricamento…",
  "mirror.loadError":
    "Non riesco a caricare questa vista. Il compito potrebbe essere finito.",
  "mirror.ended": "Questo compito è finito.",
  "mirror.chatLine": "Al lavoro su un compito per {asker}:",
  "whiteboard.title": "Lavagna",
  "whiteboard.understand": "Cosa è richiesto e cosa vuol dire finito",
  "whiteboard.plan": "Piano",
  "whiteboard.parts": "Parti",
  "whiteboard.join": "Unione",
  "whiteboard.retest": "Nuovo collaudo",
  "whiteboard.deliver": "Consegna e prove",
  "whiteboard.state.todo": "Da fare",
  "whiteboard.state.doing": "In corso",
  "whiteboard.state.tested": "Provato",
  "whiteboard.state.failed": "Fallito",
  "whiteboard.progress": "piano: {tested} parti su {total} provate",
  // mirror-end
  // member-word-rest (D211): app strings that still said Bot
  "member.skill.instructionsHint":
    "Cosa viene detto al membro quando usi il comando. Scrivilo come istruzioni per il membro.",
  "member.skill.listTitle": "Membri",
  "member.skill.noneOwned": "Non hai ancora un membro tuo.",
  "member.skill.pickSentence":
    "I membri che scegli qui propongono {skill} quando scrivi {slash}.",
  "member.skill.typeSentence":
    "Scrivi {slash} e il nome di una competenza per dare quell'istruzione a un membro. Solo tu vedi le tue, e funzionano sui membri che possiedi.",
  "member.skill.keepIt": "I membri che ce l'hanno la mantengono.",
  "member.skill.namingNoAccess":
    "Nominare uno strumento non dà accesso. Un membro può usarli solo se li ha già.",
  "member.skill.putOn": "Assegnala a un membro",
  "member.skill.badDraft":
    "La bozza del membro non era una competenza valida. Non è stato salvato nulla e il membro sa cosa correggere.",
  "member.skill.onlyYou": "Solo tu la vedi e funziona sui membri che possiedi.",
  "member.skill.researchTitle": "{ref}: usa l'app di ricerca che ha il membro",
  "member.skill.loadsTools":
    "Usare questa competenza carica questi strumenti per quella risposta. Non dà accesso. Un membro può usare solo gli strumenti che ha già.",
  "member.skill.workspaceDesc":
    "Un amministratore le scrive per tutti e sceglie quali membri le usano.",
  "member.handoff.desc":
    "I membri a cui questo può chiedere aiuto. Questo non cambia chi può chiedere a lui. Le loro risposte tornano nella stessa conversazione, con il loro nome.",
  "member.handoff.title": "Membri a cui può chiedere",
  "member.handoff.off":
    "Il passaggio di lavoro tra membri è disattivato. Queste impostazioni restano salvate e valgono di nuovo quando un amministratore lo riattiva.",
  "member.handoff.notGrantable":
    "Questo membro non può passare lavoro ad altri membri. Gli altri membri possono comunque passargliene.",
  "member.handoff.none":
    "Non ci sono ancora altri membri. Quando ce ne saranno, potrai far chiedere a questo membro di loro qui.",
  "member.handoff.hidden": "{title} · nascosto dall'elenco dei tuoi membri",
  "member.handoff.letAsk": "Lascia che questo membro chieda a {name}",
  "member.handoff.adminDecides":
    "Un amministratore decide a quali membri questo può chiedere.",
  "member.key.has":
    "Questo membro ha una chiave, quindi può usare i suoi strumenti. Se ne crei una nuova, quella vecchia smette subito di funzionare.",
  "member.key.none":
    "Questo membro non ha ancora una chiave. Può parlare ma non può usare strumenti. Genera una chiave e aggiungila alla configurazione del tuo agente.",
  "member.title.freeduet": "Braccio destro",
  "member.title.creator": "Creazione",
  "member.title.inbox": "Posta",
  "member.title.counsel": "Legale",
  "member.title.bookkeeper": "Contabilità",
  "member.title.concierge": "Concierge",
  "member.title.writer": "Scrittura",
  "member.title.fixer": "Riparazioni",
  "member.title.chef": "Cucina",
  "member.title.reviewer": "Revisione",
  "member.title.marketer": "Marketing",
  "member.title.video": "Video",
  "member.title.trainer": "Addestramento modelli",
  "member.title.webdev": "Sviluppo web",
  "member.title.gamedev": "Sviluppo giochi e app",
  "member.title.designer": "Grafica",
  "member.title.markets": "Mercati",
  "member.title.teacher": "Insegnante",
  "member.owner.yours": "tuo",
  "member.owner.builtIn": "integrato in {product}",
  "member.owner.other": "di qualcun altro",
  "member.proposed.done": "Fatto",
  "member.proposed.waiting": "In attesa di te",
  "member.proposed.badgeNotCreated": "Non creato",
  "member.proposed.nothingUntil":
    "Non si crea nulla finché non premi {button}.",
  "member.proposed.createIt": "Crea",
  "member.proposed.creating": "Creazione…",
  "member.proposed.dontCreate": "Non creare",
  "member.proposed.labelName": "Nome",
  "member.proposed.labelJob": "Ruolo",
  "member.proposed.labelSkills": "Skill",
  "member.proposed.none": "Nessuna",
  "member.proposed.instructions":
    "Le sue istruzioni. Le segue ogni volta che risponde.",
  "member.proposed.startsPrivate":
    "Parte privato, senza app. Le app si aggiungono dopo, nella sua pagina.",
  "member.proposed.titleNew": "Crea {name}",
  "member.proposed.titleAgain": "Crea di nuovo {name}",
  "member.proposed.writing": "Sto scrivendo il membro…",
  "member.proposed.notCreated": "Il membro non è stato creato.",
  "member.proposed.clash":
    "C'è già un {title}, ed è {owner}. Due membri con lo stesso nome sono difficili da distinguere.",
  "member.proposed.newOne": "un nuovo membro",
  "member.proposed.open": "Apri {name}",
  "member.proposed.theMember": "il membro",
  "member.proposed.create": "Crea un membro",
  "member.proposed.cantCreate":
    "Questo membro non si è potuto creare come scritto. Viene riscritto.",
  "member.profile.loadError": "Non è stato possibile caricare questo membro.",
  "member.connect.ready":
    "{title} è collegata. Chiedi di nuovo e il membro potrà usarla.",
  "member.voice.speaker": "Membro",
  "member.group.everyAnswers":
    "Ogni membro risponde a turno; inizia con @Nome per chiedere a uno solo.",
  "member.group.goneName": "Un membro che non c'è più",
  "member.group.another": "un altro membro",
  "member.group.noAnswer": "Questo membro non ha potuto rispondere.",
  "member.group.peopleNote":
    "Tutti qui vedono l'intera conversazione. Ogni membro presente risponde loro.",
  "member.appAccess.ready":
    "{name} è pronta ora. Chiedi di nuovo e il membro potrà usarla.",
  "member.chat.turnStarted":
    "Il membro non ha potuto continuare perché è iniziato un altro turno. Controlla cosa ha già fatto prima di riprovare.",
  "member.chat.stillWorking":
    "Questo membro sta ancora lavorando a qualcosa. Aspetta, oppure fermalo prima.",
  "member.chat.deleted":
    "Questo membro è stato eliminato. Puoi ancora leggere questa conversazione, ma il membro non può rispondere.",
  "member.composer.truncates":
    "Il membro legge solo i primi 120.000 caratteri di questo file.",
  "member.composer.triggerLabel": "Membro",
  "member.composer.triggerEmpty": "Nessun membro in questa conversazione",
  "member.recipient.choose": "Scegli un membro",
  "member.recipient.choosePlaceholder": "Scegli un membro…",
  "member.recipient.noMatch": "Nessun membro con quel nome.",
  "member.consent.once": "Consentito una volta. Chiedi al membro di riprovare.",
  "member.consent.always":
    "Sempre consentito per questo membro. Chiedigli di riprovare.",
  "member.consent.alwaysThis": "Consenti sempre per questo membro",
  "member.tasks.loadError":
    "Non è stato possibile caricare i tuoi membri. Ricarica la pagina.",
  "member.capabilities.purpose":
    "Cosa sanno fare i tuoi membri e cosa ricordano di te.",
  "member.task.yourMember": "il tuo membro",
  "member.question.reply": "Rispondi a {name}",
  "member.question.theMember": "il membro",
  "member.gallery.puttingTogether": "Il membro sta preparando le domande.",
  "member.gallery.invalidReturned":
    "Il modulo aveva domande non valide. Il membro può inviare un modulo corretto.",
  "member.gallery.returnTo": "Torna al membro",
  "member.gallery.shared":
    "I campi contrassegnati con * sono obbligatori. Le tue risposte saranno condivise con il membro.",
  "member.gallery.waiting": "In attesa del membro…",
  "member.gallery.activityTitle": "Attività dei membri",
  "member.gallery.activityNone":
    "Nessun membro ha fatto nulla negli ultimi {days} giorni.",
  "member.gallery.noComponents":
    "Questo membro non può ancora usare componenti. Risponde con il testo.",
  "member.gallery.showsRecords":
    "Mostra i registri di {product}. Non c'è nulla da mostrare finché un membro non lo chiede.",
  "member.roster.empty":
    "Avvia una conversazione con un membro e comparirà qui.",
  "member.demo.approval":
    "Esempio: il membro chiede prima di inviare un'email, con Rifiuta e Consenti una volta",
  "member.apps.noticeSave":
    "Salvando, chiunque possa usare questo membro potrà usare anche l'account {title} condiviso.",
  "member.apps.noticeNoUse":
    "Questo membro non può usare l'account {title} condiviso finché un amministratore non approva chi può usare il membro.",
  "member.apps.wants":
    "Pronto da usare, ma a questo membro non è stato dato tutto ciò che servono alle sue competenze: {list}. Solo un amministratore può darglielo.",
  "member.apps.owners":
    "Pronto da usare. Questo membro usa l'account {name} del suo proprietario.",
  "member.apps.reconnectOwner":
    "Questo membro usa l'account {name} del suo proprietario, che va ricollegato. Solo il proprietario del membro può ricollegarlo.",
  "member.apps.notApproved":
    "Questo membro raggiunge più persone di quante un amministratore abbia approvato per l'account {name} della tua organizzazione. Solo un amministratore può approvarlo.",
  "member.apps.notGranted":
    "A questo membro non è stato dato {name}. Solo un amministratore può darglielo.",
  "member.route.loadRoster":
    "Non è stato possibile caricare i tuoi membri. Ricarica la pagina.",
  "member.route.notAvailable":
    "Questo membro non è disponibile per te. Potrebbe essere non pubblicato o non condiviso con te.",
  "member.route.loadOne":
    "Non è stato possibile caricare quel membro. Ricarica la pagina.",
  "member.route.addPlaceholder": "Aggiungi un membro…",
  "member.route.choosePlaceholder": "Scegli un membro…",
  "member.route.noneFound": "Nessun membro trovato.",
  "member.route.loadThis": "Non è stato possibile caricare questo membro.",
  "member.route.loadThisReload":
    "Non è stato possibile caricare questo membro. Ricarica la pagina.",
  "member.route.noneCalled": 'Non c\'è nessun membro di nome "{name}".',
  "member.route.noneYet": "Non ci sono ancora membri.",
  "member.route.earlierFailed":
    "Non è stato possibile caricare i messaggi precedenti. Il membro risponde senza.",
  "member.start.picks": "{product} sceglie il membro giusto. Scrivi",
  "member.start.toChoose": "per sceglierne uno.",
  "member.start.loadFailed":
    "Non è stato possibile caricare i tuoi membri, quindi non c'è nessuno a cui inviarlo. Ricarica la pagina.",
  "member.start.explore": "Scopri i membri",
  "member.start.sharedFailed":
    "Non è stato possibile caricare i membri condivisi con te.",
  "member.start.nobody": "Nessuno ha ancora condiviso un membro con te.",
  "member.route.routines":
    "Cosa fa un membro con una pianificazione, senza che glielo chiedi ogni volta. Si creano e si cambiano parlando con un membro: questa pagina mostra solo quelle attive e ti lascia fermarne una.",
  "member.route.memory":
    "Cosa sanno di te i tuoi membri. I fatti che aggiungi arrivano a ogni membro. Ciò che un membro impara da solo resta con quel membro.",
  "member.route.settings": "Impostazioni del membro",
  "member.route.signIn":
    "Il tuo membro deve accedere per continuare. Quello che scrivi qui va al suo browser, non alla conversazione.",
  "member.route.galleryDesc":
    "Cosa può disegnare un membro in una conversazione. Un amministratore sceglie quali può usare ogni membro.",
  "member.pw.byHand":
    "Apri il browser del membro e accedi tu. Poi scegli Ho effettuato l'accesso e il membro prosegue.",
  "member.pw.openBrowser": "Apri il browser del membro",
  "member.pw.goesIn":
    "Questo va nel browser del membro, non nella conversazione. Viene digitato sul computer del membro: inserisci solo un accesso che sei disposto ad affidargli.",
  "member.about.team":
    "Un team gratuito e open source di membri. Funziona con i piani di IA che hai già.",
  "member.lib.reachComputer":
    "Non è stato possibile raggiungere il computer del membro. Riprova.",
  "member.lib.loadRoster": "Non è stato possibile caricare i tuoi membri.",
  "member.lib.loadThis": "Non è stato possibile caricare questo membro.",
  "member.lib.loadHandoff":
    "Non è stato possibile caricare a quali membri questo può chiedere",
  "member.lib.separately":
    "Quali membri possono chiamare un'azione si imposta ancora a parte, e approvare non lo cambia.",
  "member.lib.cantChange": "Non è stato possibile modificare quel membro.",
  "member.lib.loadApps":
    "Non è stato possibile caricare le app di questo membro.",
  "member.lib.loadSharedApps":
    "Non è stato possibile caricare le app condivise di questo membro.",
  "member.lib.publishFailed": "Non è stato possibile pubblicare il membro.",
  "member.lib.unpublishFailed":
    "Non è stato possibile ritirare il membro dalla pubblicazione.",
  "member.lib.loadComponents":
    "Non è stato possibile caricare i componenti di questo membro.",
  "member.lib.instructionsRequired":
    "Le istruzioni sono obbligatorie. Sono ciò che il membro segue.",
  "member.lib.saveFailed":
    "Non è stato possibile salvare quella modifica al membro.",
  "member.lib.appsNotLoaded":
    "Non è stato possibile caricare le app di questo membro.",
  "member.lib.appForNotLoaded":
    "Non è stato possibile caricare a cosa serve {app} per questo membro.",
  "member.lib.pick": "Non è stato possibile scegliere un membro.",
  "member.lib.reach": "Non è stato possibile raggiungere il membro. Riprova.",
  "member.lib.github":
    "Permette a {product} di riconoscerti su GitHub, così gli eventi di un repository possono avviare il lavoro dei tuoi membri.",
  "member.lib.orgAccount":
    "L'account della tua organizzazione. Qui i membri agiscono come il team.",
  "member.lib.opFailed": "Operazione sul membro non riuscita",
  "member.lib.resetFailed": "Non è stato possibile reimpostare questo membro",
  "member.lib.needsFailed":
    "Non è stato possibile caricare di cosa hanno bisogno i tuoi membri",
  "member.lib.stateFailed":
    "Non è stato possibile caricare lo stato di questo membro",
  "member.lib.activityFailed":
    "Non è stato possibile caricare l'attività di questo membro",
  "member.lib.askedAnother": "Ha chiesto a un altro membro",
  "member.lib.notAvailable":
    "{name} non è disponibile per questo membro al momento. Un amministratore concede i componenti per membro.",
  "member.lib.notAvailableAll":
    "{name} non è disponibile per questo membro al momento. Un amministratore concede i componenti per membro e può ritirarne uno per tutti i membri insieme.",
  "member.lib.stopped": "Il membro si è fermato senza dire perché.",
  // td-start
  "nav.teamDashboard": "Cruscotto",
  "td.title": "Cruscotto del team",
  "td.purpose":
    "Contato dai dati di questa installazione. Niente arriva da altre installazioni e niente esce da questa.",
  "td.period": "Periodo",
  "td.days": { one: "{count} giorno", other: "{count} giorni" },
  "td.loading": "Conto il lavoro del team…",
  "td.loadError": "Non riesco a leggere il lavoro del team. Riprova tra poco.",
  "td.partial":
    "In questo periodo ci sono più registrazioni di quante se ne leggano in una volta: le più vecchie sono escluse.",
  "td.kpis": "Numeri principali",
  "td.k.handoffs": "Passaggi di consegne",
  "td.k.time": "Tempo per finire",
  "td.k.median": "Mediana",
  "td.k.slow": "Lento (90° percentile)",
  "td.k.approvals": "Approvazioni",
  "td.k.asked": "Richieste",
  "td.state.finished": "Finiti",
  "td.state.didNotFinish": "Non finiti",
  "td.state.open": "Aperti",
  "td.dur.s": "{count} sec",
  "td.dur.m": "{count} minuti",
  "td.dur.h": "{count} ore",
  "td.dur.d": "{count} g",
  "td.members": "Lavoro per membro",
  "td.members.empty": "Nessun passaggio di consegne in questo periodo.",
  "td.members.row": "{name}: {finished} finiti, {failed} non finiti",
  "td.donut": "Come sono state risolte le approvazioni",
  "td.donut.empty": "Nessuna approvazione risolta in questo periodo.",
  "td.donut.approved": "Approvate",
  "td.donut.refused": "Rifiutate",
  "td.donut.expired": "Scadute",
  "td.donut.fullAccess": "Gestite dall'Accesso completo",
  "td.tasks": "Compiti",
  "td.tasks.allMembers": "Tutti i membri",
  "td.tasks.allStates": "Tutti gli stati",
  "td.tasks.count": { one: "{count} compito", other: "{count} compiti" },
  "td.tasks.empty": "Nessun compito corrisponde ai filtri.",
  "td.tasks.prev": "Indietro",
  "td.tasks.next": "Avanti",
  "td.tasks.page": "Pagina {page} di {pages}",
  "td.col.member": "Membro",
  "td.col.task": "Compito",
  "td.col.state": "Stato",
  "td.col.started": "Iniziato",
  "td.col.duration": "Durata",
  "td.feed": "Cosa è successo di recente",
  "td.feed.empty": "Non è successo nulla in questo periodo.",
  "td.feed.handoffAsked": "A {name} è stato chiesto un compito",
  "td.feed.handoffFinished": "{name} ha finito un compito",
  "td.feed.handoffStuck": "{name} ha avuto un problema con un compito",
  "td.feed.approvalAsked": "È comparsa una scheda per {name}",
  "td.feed.approvalAnswered": "Hai risposto a una scheda di {name}",
  "td.evals": "Prove di comportamento",
  "td.evals.none":
    "Su questa installazione non è ancora stata fatta nessuna prova.",
  "td.evals.notVisible":
    "Questo server non vede la cartella dove il programma di prova scrive i rapporti (un'installazione in contenitore non la contiene).",
  "td.evals.run": "Prova del {date}, esito {status}",
  "td.evals.safety": "Sicurezza",
  "td.evals.thresholds":
    "Soglie: ogni membro {member}%, casi di sicurezza {safety}%.",
  // td-end
  // d227-start
  "tbc.button": "Riprendi il controllo",
  "tbc.hint":
    "Ferma subito il lavoro di tutti i membri per te. Non si cancella nulla.",
  "tbc.confirm": "Fermo tutto il lavoro dei membri?",
  "tbc.confirm.detail":
    "Il lavoro in corso viene annullato, i passaggi di consegne in coda non partono e le tue routine aspettano finché non riprendi. Non si cancella nulla e nessun computer di un membro viene azzerato.",
  "tbc.confirm.yes": "Ferma tutto",
  "tbc.confirm.no": "Annulla",
  "tbc.working": "Fermo…",
  "tbc.result": {
    one: "Fermato {count} lavoro",
    other: "Fermati {count} lavori",
  },
  "tbc.result.none":
    "Niente era in corso. I membri restano fermi finché non riprendi.",
  "tbc.paused": "Il lavoro dei membri è in pausa.",
  "tbc.resume": "Riprendi",
  "tbc.resuming": "Riprendo…",
  "tbc.resumed": "Lavoro ripreso.",
  "tbc.error": "Non ci sono riuscito. Riprova tra poco.",
  "td.track": "Storico per membro",
  "td.track.note":
    "Superati: passaggi di consegne finiti e azioni che hai approvato. Falliti o rifiutati: passaggi di consegne non finiti e azioni che hai rifiutato. Un controllo di Vera non è registrato come dato, quindi non è contato. Solo informazione: non cambia mai ciò che chiede la tua approvazione.",
  "td.track.empty":
    "In questo periodo non c'è ancora nessuna consegna o decisione.",
  "td.track.passed": "Superati",
  "td.track.failed": "Falliti o rifiutati",
  "td.track.detail":
    "Finiti {finished} · approvati {approved} · non finiti {didNotFinish} · rifiutati {refused}",
  "td.track.eval": "Prova {passed} su {total}",
  "td.track.row": "{name}: {passed} superati, {failed} falliti o rifiutati",
  // d227-end
  "home.progress": "Andamento",
  "home.dashboard":
    "La tua squadra a colpo d'occhio: cosa aspetta te, i token di oggi e i motori.",
  "home.teamDashboard":
    "Il lavoro della squadra contato: passaggi, approvazioni, tempo per finire e prove.",
  "member.consent.wants":
    "Questo membro vuole usare il tuo account {server}. Scegli Allow once, Always allow o Skip, poi chiedi di nuovo.",
  "member.consent.allowAll": "Consenti sempre per tutti i membri",
  "member.consent.allowedAll":
    "Sempre consentito per ogni membro. Chiedigli di riprovare.",
  "org.members": "Membri",
  "home.automatic": "Accesso completo per tutti i membri in una volta.",
  // d250-end
  // d260-start
  "msg.today": "Oggi",
  "msg.yesterday": "Ieri",
  "msg.copy": "Copia",
  "msg.copied": "Copiato",
  "msg.save": "Salva",
  "msg.saved": "Salvato",
  "msg.more": "Altro per questo messaggio",
  "msg.saveFailed": "Non sono riuscito a salvarlo. Riprova.",
  "msg.you": "Tu",
  "msg.copyConversation": "Copia conversazione",
  "saved.title": "Salvati",
  "saved.lead":
    "I messaggi che hai salvato. Li vedi solo tu e nessun membro legge questa pagina.",
  "saved.empty":
    "Ancora niente di salvato. Premi Salva su un messaggio per tenerlo qui.",
  "saved.open": "Apri",
  "saved.remove": "Rimuovi",
  "saved.cut": "Di questo messaggio è tenuta solo la prima parte.",
  "saved.error": "Non riesco a leggere i messaggi salvati.",
  "saved.removeFailed": "Non sono riuscito a rimuoverlo. Riprova.",
  "saved.loading": "Caricamento…",
  "saved.from": "{name}, {date}",
  // d260-end
  // d267-start
  "notebook.title": "Taccuino",
  "notebook.lead":
    "Dopo ogni lavoro finito {name} scrive una nota breve. Prima del lavoro dopo, {name} legge la nota più recente e le due più adatte al lavoro. FreeDuet conserva una copia delle note sul tuo server. Qui puoi leggere le note e cancellarle. Cancellando una nota si tolgono sia la nota sia la copia. Una nota non è mai una regola. Se Iris ha citato le parole di una nota preparando una skill, quelle parole restano in quella conversazione.",
  "notebook.empty":
    "Ancora nessuna nota. {name} ne scrive una dopo ogni lavoro finito.",
  "notebook.loading": "Carico le note…",
  "notebook.loadError": "Non riesco a caricare il taccuino.",
  "notebook.worked": "Cosa ha funzionato: {text}",
  "notebook.corrected": "Cosa hai corretto: {text}",
  "notebook.delete": "Cancella",
  "notebook.deleteAll": "Cancella tutte",
  "notebook.confirmAll": "Sì, cancella tutte",
  "notebook.cancel": "Annulla",
  "notebook.deleteError": "Non riesco a cancellare le note.",
  "notebook.dropped": "Idee scartate: {text}",
  "notebook.reviewsTitle": "Riesami settimanali",
  "notebook.reviewsLead":
    "Una volta a settimana {name} riesamina le idee che ha scartato. Puoi leggerli e cancellarli.",
  "oldNotes.title": "Vecchi appunti che possono contenere una password",
  "oldNotes.lead":
    "Un appunto nel taccuino di un membro può ancora contenere una password, soprattutto se scritto prima che cambiasse il filtro delle password. Qui si cercano gli appunti che possono contenerne una, e per ognuno decidi tu. Non si cancella niente se non premi Cancella.",
  "oldNotes.check": "Controlla gli appunti",
  "oldNotes.checking": "Controllo di {name} ({n} di {total})…",
  "oldNotes.count": "Appunti che possono contenere una password: {count}.",
  "oldNotes.none": "Il controllo non ha trovato appunti da mostrare.",
  "oldNotes.limits":
    "Il controllo non è una prova: una password può essere scritta in un modo che non riconosce.",
  "oldNotes.removes":
    "Cancella sovrascrive il testo dell'appunto nei file del membro e toglie la copia del server. Le citazioni nelle abilità imparate vengono tolte, e un'abilità nata da quell'appunto che aspetta ancora la tua risposta viene ritirata.",
  "oldNotes.stays":
    "Non toglie: la memoria, le conversazioni e i registri dei compiti dove l'appunto è stato scritto o letto, le parole di un'abilità imparata già preparata, le lezioni, i riesami settimanali che lo ripetono, il registro delle attività, le copie fatte nei file di un membro, i backup, le esportazioni e ciò che è già stato inviato a un fornitore di IA.",
  "oldNotes.review": "Riesame settimanale",
  "oldNotes.show": "Mostra il testo salvato",
  "oldNotes.hide": "Nascondi il testo salvato",
  "oldNotes.inFile": "Nel file del membro",
  "oldNotes.inServer": "Nella copia del server",
  "oldNotes.keep": "Tieni",
  "oldNotes.deleteAll": "Cancella tutti quelli mostrati",
  "oldNotes.confirm":
    "Cancellare tutti gli appunti mostrati ({count})? Non si può annullare.",
  "oldNotes.confirmYes": "Sì, cancellali",
  "oldNotes.unreadable":
    "File di appunti che non è stato possibile leggere: {count}. Il loro contenuto non viene mostrato.",
  "oldNotes.unreached":
    "Non controllati, perché non è stato possibile elencarne i file: {names}.",
  "oldNotes.partial":
    "Non è stato possibile elencare tutti i file di: {names}.",
  "oldNotes.kept":
    "Appunti che hai scelto di tenere, non mostrati qui: {count}.",
  "oldNotes.failed": "Non cancellati: {count}. Ripeti il controllo.",
  "oldNotes.changed":
    "Cambiati da quando sono stati mostrati, e lasciati: {count}. Ripeti il controllo.",
  "oldNotes.error": "Non è stato possibile controllare gli appunti.",
  "oldNotes.actionError": "Non ha funzionato. Ripeti il controllo.",
  "oldNotes.busy":
    "Un controllo degli appunti è già in corso. Riprova tra poco.",
  "oldNotes.unsure":
    "Nessuna risposta per: {count}. Potrebbero essere stati cancellati o no. Ripeti il controllo.",
  // d267-end
  // D274-settings-start
  "about.title": "Informazioni",
  "about.builtOn": "Basato su",
  "about.builtOnText":
    "OpenDuet e OpenBot, di CopilotKit, con licenza MIT. Grazie ai loro autori.",
  "about.independent": "Progetto indipendente",
  "about.independentText":
    "FreeDuet non è affiliato ad Anthropic, OpenAI, Google, xAI, Z.ai o CopilotKit.",
  "about.thisBuild": "Questa build",
  "build.unreadable": "Non riesco a leggere la build.",
  "build.unknownVersion": "versione sconosciuta",
  "handoff.filesUnreadable": "Non riesco a leggere i file.",
  "handoff.answersUnreadable": "Non riesco a leggere la risposta del collega.",
  "light.backToSettings": "← Impostazioni",
  "settingsNav.back": "Torna alla chat",
  "light.whereYouAre": "Dove ti trovi",
  "member.added.undo": "Annulla",
  "member.added.undoing": "Annullamento…",
  "member.added.details": "Dettagli",
  "member.added.name": "Nome",
  "member.added.job": "Ruolo",
  "member.added.skills": "Competenze",
  "member.added.none": "Nessuna",
  "member.added.undoneLine":
    "{name} è stato aggiunto e poi rimosso. Annullato.",
  "member.added.addedLine": "{name} è stato aggiunto al tuo team.",
  "member.added.label": "{name} aggiunto",
  "member.added.undoWithSkills":
    "Rimuove {name} e le competenze che ha ricevuto. Funziona solo entro sette giorni, e solo finché {name} non è stato usato, condiviso o modificato.",
  "member.added.undoOnly":
    "Rimuove {name}. Funziona solo entro sette giorni, e solo finché {name} non è stato usato, condiviso o modificato.",
  "member.added.open": "Apri {name}",
  "member.added.couldNotUndo":
    "Non riesco ad annullarlo adesso. Riprova tra poco.",
  "settings.workspaceTools": "Strumenti dell'area di lavoro",
  "settings.groupAutomation": "Automazione",
  "settings.groupAccount": "Account e accessi",
  "settings.standingPlaceholder":
    "Siamo in due, non un team. Scrivi in inglese britannico e non chiamare mai il nostro prodotto una piattaforma.",
  "settings.transportPush": "Notifica push",
  "settings.transportSms": "Messaggi SMS",
  "team.fileUnprepared": "Non riesco a preparare il file del team.",
  "team.download": "Scarica il file del team",
  "team.preparing": "Preparazione del file del team…",
  "team.saved": "Salvato {file}.",
  "voice.microphoneLevel": "Livello del microfono",
  "workCard.open": "Apri",
  "workCard.why": "Perché: {reason}.",
  "workCard.openLabel": "{line}. Apri la conversazione con {name}.",
  "mirror.loadFallback": "Non riesco a caricare questa vista.",
  "bot.newChat": "Nuova chat",
  "bot.askLead": "Chiedigli di aprire una pagina e guardalo lavorare.",
  "skills.newSkill": "Nuova skill",
  "skills.yourTitle": "Le tue skill",
  "skills.loadError": "Non riesco a caricare le tue skill. Ricarica la pagina.",
  "skills.emptyLead": "Ancora nessuna skill. Scrivine una con «Nuova skill».",
  "skills.edit": "Modifica",
  "skills.deleteNamed": "Elimina /{slug}",
  "skills.workspaceTitle": "Skill dell'area di lavoro",
  "group.fallbackName": "Gruppo",
  "onboarding.example.research": "Analista di ricerca",
  "onboarding.example.data": "Analista dei dati",
  "onboarding.example.support": "Servizio di assistenza",
  "start.heading": "Inizia una conversazione",
  "start.failed": "Non riesco ad avviare la conversazione. Riprova.",
  "gallery.loadError":
    "Non riesco a caricare i componenti. Ricarica la pagina.",
  "gallery.noSuchTitle": "Componente non trovato",
  "gallery.noSuchLead": "Non esiste nessun componente con questo nome.",
  "gallery.removed": "Potrebbe essere stato rimosso o non pubblicato.",
  "gallery.backToGallery": "Torna alla galleria",
  "gallery.details": "Dettagli",
  "gallery.kind": "Tipo",
  "gallery.calledAs": "Richiamato come",
  "gallery.emptyTitle": "Ancora nulla di pubblicato",
  "gallery.emptyLead":
    "Quando un amministratore pubblica un componente, comparirà qui.",
  "setup.lead": "Ciò che è pronto e ciò che resta da configurare.",
  "setup.connectFailed": "Non riesco a collegare Gmail e Calendar. Riprova.",
  "capabilities.tabSkills": "Skill",
  "capabilities.tabMemory": "Memoria",
  "preview.loadFailed": "Non riesco a caricare l'anteprima.",
  "preview.publishToSee":
    "Pubblicalo nell'area di prova per vedere l'anteprima.",
  "preview.publishedTitle":
    "Componente pubblicato con gli argomenti di esempio salvati",
  "preview.onlyConversation": "Questo si disegna solo in una conversazione.",
  "preview.publishedPlayground": "Pubblicato nell'area di prova.",
  "preview.cannotDraw": "Questa build non riesce a disegnarlo.",
  "computer.demo.inputsPlaceholder": "input_1: fatture del mese scorso",
  "detail.title": "Dettagli",
  "detail.close": "Chiudi dettagli",
  "selfHost.label": "Installa {product} sul tuo server",
  "selfHost.lead":
    "Installa {product} sul tuo server per la tua organizzazione.",
  "selfHost.talk": "Parla con un ingegnere",
  "selfHost.dismiss": "Nascondi",
  "sidebar.hide": "Nascondi la barra laterale",
  "sidebar.show": "Mostra la barra laterale",
  "memory.sourceExample": "I miei documenti di progetto",
  "triggers.kind.webhook": "Webhook",
  "suggestions.focusPlaceholder":
    "Problemi aperti assegnati a me e domande in attesa di una mia risposta",
  "signRequest.title": "Accedi",
  "signRequest.titleFor": "Accedi a {origin}",
  "fullaccess.loadError":
    "Non riesco a caricare le impostazioni di Accesso completo.",
  "fullaccess.saveOneError":
    "Non riesco a salvare l'impostazione di Accesso completo.",
  "fullaccess.saveAllError":
    "Non riesco a salvare le impostazioni di Accesso completo.",
  "plugin.title": "Plugin",
  // D274-settings-end
  // D274-duet-start
  "duet.kit.needsInput": "Serve una risposta",
  "duet.kit.readyForReview": "Pronto da controllare",
  "duet.kit.couldntFinish": "Non sono riuscito a finire",
  "duet.kit.seen": "Visto",
  "duet.channel.icon.checklist": "Elenco",
  "duet.channel.icon.calendar": "Calendario",
  "duet.channel.icon.mail": "Email",
  "duet.channel.icon.money": "Denaro",
  "duet.channel.icon.chart": "Grafico",
  "duet.channel.icon.globe": "Mondo",
  "duet.channel.icon.place": "Luogo",
  "duet.channel.icon.home": "Casa",
  "duet.channel.icon.box": "Scatola",
  "duet.channel.icon.video": "Filmato",
  "duet.channel.icon.folder": "Cartella",
  "duet.channel.icon.pencil": "Matita",
  "duet.channel.icon.search": "Ricerca",
  "duet.channel.icon.heart": "Cuore",
  "duet.channel.icon.people": "Persone",
  "duet.channel.icon.briefcase": "Valigetta",
  "duet.channel.icon.book": "Libro",
  "duet.channel.icon.plane": "Aereo",
  "duet.channel.icon.car": "Auto",
  "duet.channel.icon.food": "Cibo",
  "duet.channel.icon.shopping": "Acquisti",
  "duet.channel.icon.gift": "Regalo",
  "duet.channel.icon.sprout": "Germoglio",
  "duet.channel.icon.music": "Musica",
  "duet.channel.colour.berry": "Bacca",
  "duet.channel.colour.blush": "Rosato",
  "duet.channel.colour.peach": "Pesca",
  "duet.channel.colour.amber": "Ambra",
  "duet.channel.colour.sage": "Salvia",
  "duet.channel.colour.green": "Verde",
  "duet.channel.colour.sky": "Cielo",
  "duet.channel.colour.blue": "Blu",
  "duet.channel.colour.lavender": "Lavanda",
  "duet.page.updated": "Aggiornato {when}",
  "duet.page.pro": "Vantaggio",
  "duet.page.con": "Svantaggio",
  "duet.page.pick": "Scelta: {pick}",
  "duet.page.actions": "Azioni della pagina",
  "duet.page.share": "Condividi",
  "duet.page.linkCopied": "Link copiato",
  "duet.page.copyError": "Non riesco a copiare il link. Riprova.",
  "duet.page.revise": "Modifica",
  "duet.page.turnIntoTask": "Trasforma in un'attività",
  "duet.page.refreshError":
    "Non riesco ad aggiornare questa pagina. Mostro la versione salvata.",
  "duet.page.openError": "Non riesco ad aprire questa pagina. Riprova.",
  "duet.page.refresh": "Aggiorna la pagina",
  "duet.page.revisionSaved": "Revisione salvata tra le Prossime",
  "duet.page.whatShouldChange": "Che cosa dovrebbe cambiare?",
  "duet.page.reviseStarter": "Modifica “{title}”: …",
  "duet.page.slideOf": "Diapositiva {n} di {count}",
  "duet.page.dateLine": "{date} · Aggiornato alle {time}",
  "duet.task.stillFinishing":
    "{product} sta ancora finendo un'altra cosa. Riprova quando ha finito.",
  "duet.task.openError":
    "Non riesco ad aprire questa attività. Chiudila e riprova.",
  "duet.task.replyRunsAgain": "La tua risposta fa ripartire questa attività.",
  "duet.task.reopenLabel": "Riapri questa attività",
  "duet.task.markDoneLabel": "Segna questa attività come fatta",
  "duet.task.markDone": "Segna come fatta",
  "duet.task.reopen": "Riapri",
  "duet.task.tryAgainLabel": "Riprova questa attività",
  "duet.task.conversationError":
    "Non riesco a caricare la conversazione di questa attività. Chiudila e riprova.",
  "duet.question.asks": "{name} chiede",
  "duet.question.openError":
    "Non riesco ad aprire questa domanda. Chiudila e riprova.",
  "duet.question.answered": "Questa domanda ha già una risposta.",
  "duet.question.yourAnswer": "La tua risposta",
  "duet.question.send": "Invia la risposta",
  "duet.question.passedOn":
    "Iris non ha risposto, quindi la domanda arriva a te. Se Iris te l’ha già chiesta, è la stessa domanda.",
  "duet.question.withheld":
    "La domanda non è mostrata: sembrava contenere una password, una chiave o un numero di carta.",
  "duet.when.today": "oggi alle {time}",
  "duet.when.yesterday": "ieri alle {time}",
  "duet.when.on": "il {day}",
  "duet.report.asked": "Hai chiesto {when}",
  "duet.report.askedAlone": "Hai chiesto",
  "duet.report.noticed": "Notato {when}",
  "duet.report.noticedAlone": "Notato",
  "duet.report.withWhy": "{opening}: {why}",
  "duet.report.byYouAt": "Da te · {stamp}",
  "duet.report.byYou": "Da te",
  "duet.report.decisions": "Decisioni e aggiornamenti",
  "duet.report.loadError":
    "Non riesco a caricare il resoconto di questa attività. Chiudilo e riprova.",
  "duet.report.empty":
    "Ancora niente. Qui compare ciò che {name} decide e trova.",
  "duet.report.resources": "Risorse",
  "duet.report.noResources": "Non ho ancora letto email o eventi.",
  "duet.report.showConversation": "Mostra la conversazione",
  "duet.report.hideConversation": "Nascondi la conversazione",
  "duet.report.unknownSender": "Mittente sconosciuto",
  "duet.report.noSubject": "(nessun oggetto)",
  "duet.report.openEmail": "Apri l'email di {primary}: {secondary}",
  "duet.report.open": "Apri {primary}: {secondary}",
  "duet.report.youLabel": "Tu:",
  "gallery.choice.preparing": "Preparo la domanda…",
  "gallery.choice.answered": "Risposto",
  "gallery.quote.title": "Citazione",
  "gallery.quote.empty": "Non c'è niente da citare.",
  "gallery.preview.loading": "Carico ciò che posso disegnare…",
  "gallery.table.title": "Tabella",
  "gallery.table.waiting": "In attesa dei dati completi della tabella…",
  "gallery.table.empty": "Vuoto",
  "gallery.table.noRows": "Nessuna riga da mostrare.",
  "gallery.table.sortedBy": "Ordinata per {column}, {direction}.",
  "gallery.table.ascending": "crescente",
  "gallery.table.descending": "decrescente",
  "gallery.table.selectHeading":
    "Seleziona un'intestazione di colonna per ordinare.",
  "gallery.report.title": "Resoconto",
  "gallery.report.choosing": "Scelgo un resoconto…",
  "gallery.report.readingFrom": "Leggo da {product}",
  "gallery.report.reading": "Leggo…",
  "gallery.report.notShown": "Non mostrato",
  "gallery.report.askBusiest": "Chiedi del più attivo",
  "gallery.report.countedFrom":
    "Conteggiato dal registro delle attività di {product}, ultimi {days} giorni",
  "gallery.report.couldntRead": "Non riesco a leggere questi dati.",
  "gallery.refusals.title": "Rifiuti recenti",
  "gallery.refusals.none": "{product} non ha rifiutato niente.",
  "gallery.refusals.explain": "Spiega l'ultimo",
  "gallery.refusals.readFrom": "Letto dal registro delle attività di {product}",
  "gallery.form.preparing": "Preparo il modulo…",
  "gallery.form.unavailable": "Modulo non disponibile",
  "gallery.form.invalid":
    "Il modulo ha domande non valide, quindi non posso mostrarlo.",
  "gallery.form.submitted": "Inviato",
  "gallery.form.notProvided": "Non indicato",
  "gallery.form.completed":
    "Questo modulo è già compilato. Le risposte salvate non sono disponibili.",
  "gallery.form.chooseOption": "Scegli un'opzione",
  "gallery.form.sendFailed": "Non riesco a inviare le tue risposte. Riprova.",
  "gallery.form.sending": "Invio…",
  "gallery.form.submit": "Invia le risposte",
  "shell.activity.responsibility": "Responsabilità",
  "shell.activity.handoff": "Attività delegata",
  "shell.activity.followUp": "Seguito",
  "shell.status.delivered": "Consegnato",
  "shell.status.failed": "Non finito",
  "shell.status.stopped": "Fermato",
  "shell.status.cancelled": "Annullato",
  "shell.status.running": "In corso",
  "shell.status.retrying": "Riprovo",
  "shell.status.queued": "In coda",
  "shell.status.scheduled": "Programmato",
  "shell.status.waiting": "In attesa di te",
  "shell.channel.loadError":
    "Non riesco a caricare questo canale. Ricarica la pagina.",
  "shell.channel.notFound": "Non trovo questo canale.",
  "shell.channel.edit": "Modifica canale",
  "shell.channel.archived": "Questo canale è archiviato.",
  "shell.channel.isWriting": "{name} sta scrivendo",
  "shell.channel.saving": "Salvo…",
  "shell.channel.creating": "Creo…",
  "shell.channel.changeIcon": "Cambia icona",
  "shell.channel.iconLegend": "Icona",
  "shell.channel.colourLegend": "Colore",
  "shell.channel.purpose": "Scopo",
  "shell.channel.namePlaceholder": "Pianificazione Q4",
  "shell.channel.purposeQuestion":
    "Cosa deve sapere {product} di questo canale?",
  "shell.channel.archive": "Archivia canale",
  "shell.channel.unarchive": "Ripristina canale",
  "shell.channel.discardEditing": "Scartare le modifiche?",
  "shell.channel.discardNew": "Scartare questo canale?",
  "shell.channel.keepEditing": "Continua a modificare",
  "shell.chat.morningBriefError":
    "Non riesco a chiedere il briefing del mattino.",
  "shell.newTask.question": "Cosa deve fare {name}?",
  "shell.newTask.placeholder":
    "Scrivi una risposta, trova un orario, sollecita un pagamento…",
  "shell.newTask.saveForUpNext": "Salva tra le Prossime",
  "shell.newTask.startNow": "Avvia ora",
  "tasks.active.stopNamed": "Ferma {title}",
  "tasks.active.tasksError":
    "Non riesco a caricare le tue attività. Ricarica la pagina.",
  "tasks.active.inboxError":
    "Non riesco a caricare ciò che aspetta te. Ricarica la pagina.",
  "tasks.active.activityError":
    "Non riesco a caricare ciò che {name} sta facendo. Ricarica la pagina.",
  "tasks.active.empty": "Non c'è niente in corso.",
  "tasks.active.emptyHint":
    "Aggiungi un'attività con +, oppure avviane una da Prossime.",
  "tasks.active.noMatch": "Nessun risultato per “{query}”.",
  "tasks.active.reopenNamed": "Riapri {title}",
  "tasks.active.markDoneNamed": "Segna {title} come fatta",
  "tasks.addTask": "Aggiungi un'attività",
  "tasks.searchTasks": "Cerca attività",
  "tasks.closeSearch": "Chiudi la ricerca",
  "ui.slide.previous": "Diapositiva precedente",
  "ui.slide.next": "Diapositiva successiva",
  "ui.sidebar.title": "Barra laterale",
  "ui.sidebar.description": "Mostra la barra laterale su mobile.",
  "ui.sidebar.toggle": "Mostra o nascondi la barra laterale",
  "ui.waveform.unavailable":
    "Forma d'onda non disponibile; la registrazione continua",
  "ui.waveform.processing": "Elaborazione audio",
  "ui.waveform.live": "Forma d'onda audio in diretta",
  "ui.scroll.end": "Vai alla fine",
  "ui.scroll.start": "Vai all'inizio",
  "ui.questionnaire.previous": "Indietro",
  "ui.questionnaire.skip": "Salta",
  "ui.questionnaire.next": "Avanti",
  "ui.questionnaire.submit": "Invia",
  "copilot.escalation.askedYou": "Ha chiesto a te",
  "copilot.handoff.asked": "Chiesto a {asked}",
  "copilot.handoff.constraints": "Vincoli: {constraints}",
  "copilot.handoff.wantedBack": "Risposta attesa: {expecting}",
  "copilot.handoff.doneWhen": "È finito quando: {line}",
  "copilot.handoff.sent":
    "Passato al collega. La risposta compare qui, in questa conversazione, quando è pronta.",
  "copilot.reply.suggested": "Risposte suggerite",
  "copilot.sandbox.drawing": "Disegno",
  "markdown.doc": "Documento",
  "markdown.sheet": "Foglio",
  "markdown.drive": "Google Drive",
  "duet.task.statusResolved": "Risolto",
  "duet.task.statusFailed": "Fallito",
  "duet.task.couldNotFinishReason": "Impossibile completare: {reason}.",
  "duet.task.couldNotFinish": "Impossibile completare.",
  "duet.task.failureReason": "Non sono riuscito a completarlo: {failure}.",
  "duet.task.failureNoReason": "Non sono riuscito a completarlo.",
  "duet.task.attachmentsRetry":
    "Questa attività va ripetuta. Rimuovi allegati e competenze prima di inviare di nuovo.",
  "gallery.form.numberInvalid": "Inserisci un numero valido.",
  "gallery.form.emailInvalid": "Inserisci un indirizzo email valido.",
  "gallery.form.tooLong": "Usa al massimo 2.000 caratteri.",
  "gallery.form.notListed": "Scegli una delle opzioni elencate.",
  "gallery.form.required": "{label} è obbligatorio.",
  "gallery.form.atLeast": "Inserisci {min} o più.",
  "gallery.form.atMost": "Inserisci {max} o meno.",
  "gallery.table.rowCount.one": "1 riga",
  "gallery.table.rowCount.other": "{count} righe",
  "gallery.table.caption":
    "{title}. Seleziona un'intestazione di colonna per ordinare.",
  "gallery.table.region": "Tabella {title}, scorri per vedere altre colonne",
  "gallery.kind.card": "Scheda",
  "gallery.kind.chart": "Grafico",
  "gallery.kind.decision": "Decisione",
  "shell.status.done": "Fatto",
  "shell.status.active": "Attivo",
  "tasks.sortNewest": "Ordina: prima le più recenti",
  "tasks.sortOldest": "Ordina: prima le più vecchie",
  "tasks.tab.active": "Attivo",
  "tasks.tab.upNext": "Prossime",
  "copilot.sandbox.notAllowed": "Questo componente non è consentito qui.",
  "ui.waveform.recordingUnavailable":
    "Registrazione · forma d'onda non disponibile",
  // D274-duet-end
  // D274-chat-start
  "roster.olderFailed": "Non riesco a caricare le conversazioni più vecchie.",
  "roster.olderLoading": "Carico le conversazioni più vecchie…",
  "roster.olderLoad": "Carica le conversazioni più vecchie",
  "roster.pin": "Fissa la conversazione",
  "roster.unpin": "Non fissare più la conversazione",
  "roster.deleteMenu": "Elimina conversazione…",
  "roster.deleteNote": "Scompare per tutti nella conversazione.",
  "roster.deleteForever.menu": "Elimina per sempre…",
  "roster.deleteForever.title": "Eliminare per sempre «{name}»?",
  "roster.deleteForever.titleHidden":
    "Eliminare per sempre le {count} conversazioni eliminate?",
  "roster.deleteForever.undone": "Non si può annullare.",
  "roster.deleteForever.removes":
    "Vengono rimossi da FreeDuet: i messaggi, ciò che i membri hanno fatto e si sono passati per questa conversazione, gli allegati, i messaggi salvati, le richieste di approvazione e di accesso, le trascrizioni delle chiamate e i punti di ripresa, le righe di log e le note sugli errori dei membri per quei turni. Le domande ancora in attesa e i passaggi non ancora iniziati vengono annullati.",
  "roster.deleteForever.keeps":
    "Non vengono rimossi: backup ed esportazioni, i file che hai scaricato, i file nei computer dei membri (anche copie, lavagne e appunti), le note dei taccuini dei membri e l'indice che FreeDuet ne tiene, che possono citare ciò che hai chiesto, il registro degli ordini simulati di Dax, le cui note possono citarlo a loro volta, pagine, documenti e slide nella tua raccolta, le attività avviate da qui, ciò che la memoria, le lezioni attive e le skill contengono già, e ciò che è già stato inviato a un fornitore di AI.",
  "roster.deleteForever.log":
    "Il registro attività conserva le sue righe, e alcune citano testo delle conversazioni, per esempio un compito che un membro ha dato a un altro, una domanda che un membro ti ha fatto, indirizzi web, nomi di file e comandi. Resta anche il registro dei comandi sul computer, se è attivo.",
  "roster.deleteForever.older":
    "Il lavoro che un membro ha fatto per un altro prima di questa versione può restare, se FreeDuet non riesce più a capire a quale conversazione appartiene.",
  "roster.deleteForever.confirm": "Elimina per sempre",
  "roster.deleteForever.close": "Chiudi",
  "roster.deleteForever.done": "Eliminate per sempre: {count}.",
  "roster.deleteForever.kept": "Conservate: {count}.",
  "roster.deleteForever.unclear":
    "Parti di lavoro dei membri che non si distinguono da quelle di un'altra conversazione, e sono state conservate: {count}.",
  "roster.deleteForever.filesLeft":
    "Alcune registrazioni di lavoro dei membri non sono ancora state rimosse. FreeDuet riprova; le Impostazioni lo segnalano finché non spariscono.",
  "roster.deleteForever.filesNoService":
    "Alcune registrazioni di lavoro dei membri non sono state rimosse: il servizio che le conserva qui non è configurato, quindi ora FreeDuet non può rimuoverle.",
  "roster.deleteForever.failed":
    "Eliminazione definitiva non riuscita. Riprova.",
  "roster.deleteForever.section": "Conversazioni eliminate",
  "roster.deleteForever.stored":
    "Conversazioni eliminate il cui testo è ancora salvato: {count}.",
  "roster.deleteForever.why.notFound": "Questa conversazione non c'è.",
  "roster.deleteForever.why.package":
    "Questa conversazione fa parte dell'installazione e resta.",
  "roster.deleteForever.why.shared":
    "In questa conversazione c'è o ha scritto un'altra persona, quindi non viene eliminata per sempre.",
  "roster.deleteForever.why.running":
    "Un membro sta ancora lavorando qui. Aspetta che finisca e riprova.",
  "roster.deleteForever.why.approval":
    "C'è ancora una richiesta di approvazione aperta in questa conversazione. Rispondi prima a quella.",
  "roster.deleteForever.why.routine":
    "Una routine scrive in questa conversazione. Prima eliminala o spostala.",
  "roster.deleteForever.why.standingJob":
    "Un incarico permanente riferisce in questa conversazione. Prima completalo.",
  "roster.deleteForever.why.checkIn":
    "Un controllo periodico riferisce in questa conversazione. Prima spegnilo.",
  "roster.deleteForever.why.connection":
    "Un telefono o una chat collegata usa questa conversazione. Prima scollegali.",
  "roster.deleteForever.why.noPairing":
    "Questa installazione non riesce a distinguerti dal computer di un membro. Prima avvia FreeDuet con il suo script di avvio.",
  "roster.searchLabel": "Cerca conversazioni",
  "roster.searchPlaceholder": "Cerca…",
  "roster.noLoadedMatch":
    "Nessuna conversazione caricata corrisponde alla ricerca",
  "roster.noMatch": "Nessuna conversazione corrisponde alla ricerca",
  "roster.olderToSearch":
    "Carica le conversazioni più vecchie per cercare in una cronologia più ampia.",
  "roster.noNameMatch":
    "Nessuna conversazione ha “{search}” nel nome o nell’ultimo messaggio.",
  "roster.none": "Nessuna conversazione per ora",
  "channel.historyFailed":
    "Non riesco a caricare i messaggi precedenti. Puoi continuare a usare questa conversazione.",
  "channel.oneUnreadable":
    "Un messaggio precedente non si è potuto leggere, quindi non viene mostrato. Il resto è qui.",
  "channel.earlier.load": "Carica i messaggi precedenti",
  "channel.earlier.loading": "Carico i messaggi precedenti…",
  "channel.earlier.failed":
    "Non riesco a caricare i messaggi precedenti. Riprova.",
  "channel.someUnreadable":
    "{count} messaggi precedenti non si sono potuti leggere, quindi non vengono mostrati. Il resto è qui.",
  "channel.sendFailed": "Non riesco a inviare il messaggio. Riprova.",
  "channel.queuedNext":
    "{name} sta ancora finendo una cosa. Lo mando subito dopo.",
  "channel.voiceFailed":
    "Non riesco a caricare le chat vocali. Ricarica la pagina.",
  "channel.gone": "Questa conversazione non c'è più.",
  "channel.loadFailed":
    "Non riesco a caricare questa conversazione. Ricarica la pagina.",
  "chat.groupStartError": "Non riesco ad avviare il gruppo. Riprova.",
  "chat.to": "A:",
  "chat.declinedNamed": "Hai rifiutato: {label}",
  "chat.blockedNamed": "Bloccato: {label}",
  "chat.didntWorkNamed": "{label} non ha funzionato",
  "attach.list": "Allegati",
  "attach.uploadingNamed": "{name}, caricamento in corso",
  "attach.uploading": "Caricamento in corso…",
  "attach.sizeCut": "{size} · potrebbe essere troncato",
  "attach.dismissOne": "Chiudi questo rifiuto",
  "attach.dismissMany": "Chiudi questi {count} rifiuti",
  "member.connect.finish":
    "Completa nella scheda che si è aperta, poi torna qui.",
  "member.connect.waitingFor": "In attesa di {title}…",
  "member.connect.blocked": "Questo browser ha bloccato la scheda.",
  "member.connect.openSignIn": "Apri l'accesso a {title}",
  "group.say": "Scrivi qualcosa a {names}.",
  "group.teammate": "Un collega",
  "group.answerFrom": "risposta di {name}",
  "group.waiting": "In attesa della tua risposta.",
  "group.people": {
    one: "{count} persona",
    other: "{count} persone",
  },
  "group.peopleTitle": "Persone in questo gruppo",
  "group.started": "Ha creato questo gruppo",
  "group.leaveLabel": "Esci da questo gruppo",
  "group.leave": "Esci",
  "group.emailLabel": "Email della persona",
  "group.emailPlaceholder": "Aggiungi qualcuno con l'email",
  "voiceCard.title": "Chat vocale",
  "voiceCard.savingLabel": "Salvataggio della chat vocale",
  "voiceCard.saving":
    "Salvataggio della conversazione e preparazione del riepilogo…",
  "voiceCard.unconfirmed":
    "Non riesco a confermare che questa chat vocale sia stata salvata.",
  "voiceCard.noSummary":
    "Trascrizione salvata. Non è stato possibile generare il riepilogo.",
  "voiceCard.canExpand": "Puoi comunque aprire la trascrizione.",
  "voiceCard.retrySave": "Riprova il salvataggio",
  "voiceCard.retrySummary": "Riprova il riepilogo",
  "channel.stillFinishing":
    "{product} sta ancora finendo una cosa. Rimandalo quando ha finito.",
  // D274-chat-end
  // D285-connect-start
  "connect.title": "Collega la tua AI",
  "connect.purpose":
    "Scegli quello che hai già. FreeDuet funziona con uno qualsiasi, oppure con nessuno.",
  "home.connect":
    "Scegli Claude, ChatGPT, Gemini, Grok, GLM oppure un inizio gratuito.",
  "connect.otherWays": "Altri modi per collegare la tua AI",
  "connect.tilesLabel": "Modi per collegarsi",
  "connect.youChose": "Hai scelto",
  "connect.on": "Attivo",
  "connect.readOnly":
    "Qui vedi lo stato. Il collegamento lo fa l'amministratore al computer su cui gira FreeDuet.",
  "connect.engineLink":
    "Tutti i motori e l'ordine di ogni membro sono nella pagina Motori.",
  "connect.openKeyPage": "Apri la pagina delle chiavi di {name}",
  "connect.planTerms":
    "Alcuni provider possono vietare l'uso di un piano in app di terzi: la scelta è tua. Una chiave API o un modello gratuito evita il problema.",
  "connect.tag.plan": "Piano",
  "connect.tag.key": "Chiave",
  "connect.tag.free": "Gratis",
  "connect.tag.try": "Prova",
  "connect.count.clicks": "{n} clic",
  "connect.count.clicksPaste": "{n} clic + 1 incolla",
  "connect.count.clicksTerminal": "{n} clic + un terminale",
  "connect.count.one": "1 clic",
  "connect.count.soon": "Non ancora disponibile",
  "connect.count.elsewhere": "Nella pagina Motori",
  "connect.claude.line": "Usa il tuo piano Claude.",
  "connect.claude.s1":
    "Copia il comando ed eseguilo in un terminale sul computer su cui gira FreeDuet.",
  "connect.claude.s2":
    "Accedi sulla pagina di Claude. FreeDuet non vede mai la tua password.",
  "connect.claude.s3": "Premi Controlla di nuovo.",
  "connect.claude.note":
    "L'accesso resta sul tuo computer, custodito dal programma di Claude. FreeDuet non lo legge.",
  "connect.claude.connected": "Claude è collegato.",
  "connect.chatgpt.line": "Usa il tuo piano ChatGPT.",
  "connect.chatgpt.note":
    "Un motore ChatGPT in grado di far lavorare un membro del team non è ancora pronto: non c'è nessun accesso da fare e non viene salvato nulla. Una chiave API di OpenAI è un'altra cosa: funziona come scheda a pagamento con un tetto mensile nella pagina Motori. Per ora scegli un'altra scheda.",
  "connect.chatgpt.soon": "ChatGPT non è ancora disponibile.",
  "connect.gemini.line": "Usa una chiave di Google AI Studio.",
  "connect.gemini.s1": "Apri Google AI Studio e crea una chiave.",
  "connect.gemini.s2":
    "Incolla la chiave e premi Salva. Resta sul tuo computer e non viene mai mostrata di nuovo.",
  "connect.gemini.s3": "Premi Prova.",
  "connect.gemini.note":
    "Gemini risponde agli assistenti leggeri. Un membro del team lo usa solo se lo selezioni nella pagina Motori.",
  "connect.grok.line": "Usa una chiave xAI.",
  "connect.grok.note":
    "Una chiave Grok è a pagamento. La sua scheda è nella pagina Motori ed è spenta finché non la accendi; si ferma al tetto mensile che imposti.",
  "connect.grok.soon":
    "Grok è una scheda a pagamento nella pagina Motori. Inserisci lì la chiave e imposta un tetto mensile: un turno si ferma quando il tetto è raggiunto, e il tetto giornaliero è un decimo di quello mensile. È costruita, ma non ancora provata dal vivo.",
  "connect.glm.line": "Usa una chiave Z.ai.",
  "connect.glm.s1":
    "Crea una chiave sull'API generale di Z.ai. Il Coding Plan non viene usato.",
  "connect.glm.s2":
    "Incolla la chiave e premi Salva: la chiave viene anche provata.",
  "connect.glm.note":
    "Qui si usano solo i modelli flash gratuiti di Z.ai. Il Coding Plan di Z.ai si può usare solo negli strumenti da lui elencati, quindi questa pagina non lo offre mai.",
  "connect.free.name": "Non ho niente: parto gratis",
  "connect.free.line": "Ollama su questo computer, oppure modelli gratuiti.",
  "connect.free.note": "Niente a pagamento si attiva da solo.",
  "connect.free.members":
    "Un modello cloud gratuito risponde agli assistenti leggeri. Un membro del team lo usa solo se lo selezioni nella pagina Motori.",
  "connect.free.noCards":
    "Il servizio dei motori non elenca ancora questi motori.",
  "connect.free.ollamaOn":
    "Ollama è attivo. Il team può rispondere da questo computer.",
  "connect.free.looking": "Cerco Ollama su questo computer…",
  "connect.free.found": "FreeDuet ha trovato Ollama su questo computer.",
  "connect.free.useOllama": "Usa Ollama su questo computer",
  "connect.free.noModel":
    "Ollama è in funzione ma non ha ancora nessun modello. Esegui ollama pull con il nome di un modello in un terminale, poi premi Cerca di nuovo.",
  "connect.free.missing": "Ollama non è stato trovato su questo computer.",
  "connect.free.installOllama": "Installa Ollama",
  "connect.free.lookAgain": "Cerca di nuovo",
  "connect.free.openRouter":
    "Oppure apri OpenRouter e crea una chiave gratuita",
  "connect.look.name": "Dai un'occhiata",
  "connect.look.line": "Guarda il team al lavoro. Non viene inviato nulla.",
  "connect.look.note":
    "Una modalità di prova con risposte preparate è un passo a parte. Per ora non fa parte di questa pagina.",
  "connect.look.soon": "Dai un'occhiata arriva dopo. Non è ancora pronto.",
  // D285-connect-end
  // D286-engines-begin
  "engines.page.cardsTitle": "Motori",
  "engines.page.on": "Acceso",
  "engines.page.off": "Spento",
  "engines.page.needsKey": "Serve una chiave",
  "engines.page.unavailable": "Non disponibile",
  "engines.page.turnOn": "Accendi",
  "engines.page.turnOff": "Spegni",
  "engines.page.details": "Dettagli",
  "engines.page.usageToday": "{count} oggi",
  "engines.page.noUsage": "Niente oggi",
  "engines.page.paidWhy":
    "Crediti a pagamento. Spento per ora: FreeDuet non sa ancora fermare un motore a pagamento a un tetto mensile che scegli tu, quindi non ne usa mai uno.",
  "engines.page.orderTitle": "Ordine dei motori per membro",
  "engines.page.orderNote":
    "Trascina una scheda per riordinare, poi premi Salva l'ordine. Un ordine diverso dal solito chiede la tua conferma.",
  "engines.page.col.first": "1°",
  "engines.page.col.second": "2°",
  "engines.page.col.third": "3°",
  "engines.page.moreTitle": "Uso e stati",
  "connect.chat.title": "Collega la tua AI",
  "connect.chat.body":
    "FreeDuet ha bisogno di un'AI per rispondere. Scegline una: ognuna è a un clic.",
  "connect.chat.choices": "Modi per collegare un'AI",
  "engines.providers.blurb.xai": "Grok con i tuoi crediti xAI.",
  "engines.providers.blurb.kimi-api": "Kimi con i tuoi crediti Moonshot.",
  "engines.providers.blurb.mistral-api":
    "Mistral 5 con i tuoi crediti Mistral.",
  "engines.providers.blurb.openai-api": "L'API di OpenAI con i tuoi crediti.",
  "engines.providers.blurb.zai-paid":
    "I modelli a pagamento di Z.ai con i tuoi crediti.",
  "engines.providers.blurb.google-paid":
    "Gemini su un progetto Google con fatturazione.",
  // D287-paid-card
  "engines.paid.spends":
    "Questa scheda spende i tuoi soldi presso {provider}. FreeDuet si ferma quando raggiunge il limite mensile che scrivi.",
  "engines.paid.key": "Chiave API",
  "engines.paid.keyKept":
    "Una chiave è già salvata. Incollane una nuova solo per sostituirla.",
  "engines.paid.cap": "Limite mensile ({currency})",
  "engines.paid.capHint":
    "Obbligatorio, senza valore predefinito. Vale per tutti i tuoi motori a pagamento insieme. FreeDuet tiene anche un limite giornaliero pari a un decimo. Con più lavori insieme, il limite può essere superato al massimo del costo di una richiesta per lavoro in corso.",
  "engines.paid.model": "Modello",
  "engines.paid.modelChoose": "Scegli un modello",
  "engines.paid.prices":
    "Prezzi letti dalla pagina del fornitore il {date}. Un modello senza prezzo non viene mai eseguito.",
  "engines.paid.members": "Membri che possono usarlo",
  "engines.paid.membersNone":
    "Nessuno è selezionato. Lo usano solo gli assistenti leggeri, dopo i motori gratuiti.",
  "engines.paid.save": "Salva e prova",
  "engines.paid.saved": "Salvato. Vale dal prossimo messaggio.",
  "engines.paid.summary":
    "Limite: {month} {currency} al mese e {day} {currency} al giorno, per tutti i tuoi motori a pagamento insieme.",
  "engines.paid.spent": "Speso: {month} questo mese, {today} oggi.",
  "engines.paid.heldDaily":
    "Fermo per oggi: il limite giornaliero è stato raggiunto. Riparte da {until}.",
  "engines.paid.heldMonthly":
    "Fermo per questo mese: il limite mensile è stato raggiunto. Riparte da {until}.",
  "engines.paid.heldUnknown":
    "Fermo: FreeDuet non sa quanto è costato un turno, quindi non può rispettare il tuo limite. Riparte quando cambia il mese.",
  "engines.paid.switchedOff": "Spento. Non può più funzionare.",
  "engines.paid.change": "Cambia il limite o il modello",
  "engines.page.noPriceWhy":
    "Crediti a pagamento. Spento: FreeDuet non ha potuto leggere la pagina dei prezzi di questo fornitore, quindi non può contare quanto costa un turno e non lo esegue.",
  "engines.providers.users.noPrice":
    "Spento finché FreeDuet non ha i prezzi di questo fornitore.",
  "engines.providers.refusal.cap_first":
    "Scrivi prima un limite mensile. Non c'è un valore predefinito e non è stato salvato nulla.",
  "engines.providers.refusal.cap_shape":
    "Il limite mensile deve essere un numero maggiore di 0 con al massimo due decimali. Non è stato salvato nulla.",
  "engines.providers.refusal.model_no_price":
    "FreeDuet non ha un prezzo per quel modello, quindi non può contare quanto costa. Scegli un modello dall'elenco. Non è stato salvato nulla.",
  "engines.providers.refusal.paid_not_ready":
    "FreeDuet non è riuscito a tenere questo motore entro il tuo limite, quindi non l'ha salvato. Non è cambiato nulla.",
  "engines.providers.refusal.no_price":
    "FreeDuet non ha potuto leggere la pagina dei prezzi di questo fornitore, quindi non lo esegue. Non è cambiato nulla.",
  "engines.providers.refusal.paid_card":
    "Questa scheda spende i tuoi soldi: usa il suo pulsante Salva con un limite mensile. Non è cambiato nulla.",
  // D287-review
  "engines.paid.shared":
    "I tuoi motori a pagamento condividono UN solo limite mensile. In vigore ora: {cap} {currency} al mese.",
  "engines.paid.replace":
    "Sostituisci il limite condiviso di {old} {currency} con {new} {currency}.",
  "engines.paid.clear": "Ho letto perché si è fermato: fallo ripartire",
  "engines.paid.cleared":
    "Ripartito. I turni che non hanno dichiarato il costo non sono contati: controlla la pagina di utilizzo del fornitore.",
  "engines.providers.refusal.cap_replace":
    "I tuoi motori a pagamento condividono un solo limite mensile e questo salvataggio lo cambierebbe. Spunta la casella per sostituirlo. Non è stato salvato nulla.",
  // D379: la sezione Versione della pagina di configurazione.
  "updates.title": "Versione",
  "updates.lead":
    "FreeDuet cerca una versione più recente solo quando premi il pulsante. Non aggiorna nulla.",
  "updates.check": "Controlla aggiornamenti",
  "updates.checking": "Controllo in corso…",
  "updates.same": "Hai la versione più recente ({version}).",
  "updates.newer":
    "È uscita una versione più recente: {latest} (tu hai {current}).",
  "updates.unknown":
    "La versione più recente è {latest}. Questa copia non dice quale versione è.",
  "updates.command":
    "Per aggiornare, copia questo comando ed eseguilo in un terminale sul computer dove gira FreeDuet. Prima ferma tutto ciò che riavvia FreeDuet da solo.",
  "updates.failed": "Il controllo non è riuscito. Riprova.",
  "updates.reason.offline":
    "Da questo computer non riesco a raggiungere GitHub. Riprova più tardi.",
  "updates.reason.github_error":
    "GitHub non ha risposto come previsto. Riprova più tardi.",
  "updates.reason.bad_answer":
    "La risposta di GitHub non indica una versione che FreeDuet conosce. Non è cambiato nulla.",
  // D387-setup-start
  "setup.s.notChecked": "Configurato, non ancora verificato.",
  "setup.s.adminSets": "Lo configura il tuo amministratore.",
  "setup.s.intelReady":
    "Conserva le tue conversazioni e ciò che {product} ricorda.",
  "setup.s.off": "Disattivato.",
  "setup.s.intelOff":
    "{product} conserva le tue conversazioni e ciò che ricorda sul proprio server.",
  "setup.s.intelUnreachable":
    "{product} non ha raggiunto Intelligence, quindi conversazioni e memoria potrebbero non funzionare.",
  "setup.s.intelRetry":
    "Riprova tra un attimo oppure controlla il suo indirizzo e la sua chiave.",
  "setup.s.modelReady": "Permette a {product} di risponderti.",
  "setup.s.modelNoKey":
    "Senza una chiave del modello, {product} non può rispondere.",
  "setup.s.modelRefusedKey":
    "{provider} ha rifiutato la chiave del modello, quindi {product} non può rispondere.",
  "setup.s.modelRefusedModel":
    "La chiave del modello non può usare {model}, quindi {product} non può rispondere.",
  "setup.s.keySet": "Chiave impostata.",
  "setup.s.customEndpoint":
    "Usa un indirizzo personalizzato, che {product} non può verificare.",
  "setup.s.keySetNotChecked": "Chiave impostata, non ancora verificata.",
  "setup.s.checkToAsk": "Controlla di nuovo per chiederlo a {provider}.",
  "setup.s.googleReady":
    "Le persone possono collegare Gmail e Google Calendar.",
  "setup.s.googleGap":
    "Senza questo, nessuno può collegare Gmail o Google Calendar.",
  "setup.s.gmailReady":
    "{product} può leggere la tua posta e il tuo calendario.",
  "setup.s.gmailReconnect": "Il tuo collegamento va rifatto.",
  "setup.s.gmailUntil":
    "Fino ad allora non può leggere la tua posta o il tuo calendario.",
  "setup.s.gmailWithout":
    "Senza questo, {product} non può leggere la tua posta o il tuo calendario.",
  "setup.s.googleFirstAdmin": "Configura prima le app Google.",
  "setup.s.googleFirstMember":
    "Prima il tuo amministratore deve configurare Google.",
  "setup.s.gmailNotGranted":
    "A {product} non sono ancora stati dati Gmail e Calendar.",
  "setup.s.adminHasToGive": "Deve darglieli il tuo amministratore.",
  "setup.s.sharedNeedsAdmin":
    "Il suo account condiviso richiede un amministratore.",
  "setup.s.adminHasToSet": "Deve configurarlo il tuo amministratore.",
  "setup.s.compBrowserOnlyReady":
    "I membri hanno computer solo con browser: possono navigare sul web e lavorare con i file, senza una shell su questo PC.",
  "setup.s.compReady": "I bot possono navigare sul web e lavorare con i file.",
  "setup.s.compStarts":
    "Il computer di ogni bot parte la prima volta che serve.",
  "setup.s.compNone":
    "Questa versione di FreeDuet non ha ancora un computer per il team, quindi i membri non possono navigare sul web né lavorare con i file.",
  "setup.s.compGap":
    "Senza questo, i bot non possono navigare sul web né lavorare con i file.",
  "setup.s.compBrowserOnly":
    "I membri hanno computer solo con browser, senza una shell su questo PC.",
  "setup.s.compNoAnswer":
    "Configurato, ma il servizio del computer non ha risposto.",
  "setup.s.compCauses":
    "Potrebbe non essere in esecuzione, la rete tra i container potrebbe non funzionare, oppure il suo indirizzo o il suo token potrebbero essere sbagliati.",
  "setup.s.appsReady":
    "Le persone possono collegare app oltre a Gmail e Calendar.",
  "setup.s.appsGap":
    "Senza questo, le persone possono collegare solo le app aggiunte da un amministratore.",
  "setup.s.chatReady":
    "Le persone possono parlare con {product} in Slack e Microsoft Teams.",
  "setup.s.chatGap":
    "Senza questo, le persone possono parlare con {product} solo qui.",
  "setup.title.model": "Modello IA",
  "setup.title.google": "App Google",
  "setup.title.gmail": "Il tuo Gmail e Calendar",
  "setup.title.computer": "Computer dei bot",
  "setup.title.apps": "Altre app",
  "setup.title.chat": "Slack e Teams",
  "setup.label.google": "Gmail e Google Calendar",
  "setup.label.credentials": "Credenziali",
  "setup.label.gmailTools": "Gli strumenti Gmail e Calendar di {product}",
  // D387-setup-end
  // D408-routine-autonomy
  "routineAutonomy.label": "Agisci senza chiedere",
  "routineAutonomy.help":
    "Spento: ogni scrittura chiede prima a te. Acceso: scrive senza scheda con gli strumenti che scegli. Pagamenti, acquisti, credenziali, impostazioni di sicurezza, cancellazioni e creare o cambiare una routine o un trigger chiedono sempre. Anche un collega a cui passa il lavoro continua a chiedere, in questa prima versione.",
  "routineAutonomy.aria": "Agisci senza chiedere, per {name}",
  "routineAutonomy.summary":
    "Strumenti: {count}. Scritture al massimo per esecuzione: {limit}.",
  "routineAutonomy.edit": "Cambia",
  "routineAutonomy.dialog.title": "Agisci senza chiedere",
  "routineAutonomy.warning.aria": "Avviso",
  "routineAutonomy.warning":
    "Nessuno guarda una routine. Agirà senza scheda con gli strumenti che scegli. Un testo che legge (una mail, una pagina) può provare a guidarla. Puoi spegnere tutto in qualsiasi momento.",
  "routineAutonomy.tools.legend": "Strumenti che può usare senza scheda",
  "routineAutonomy.tools.loading": "Carico gli strumenti…",
  "routineAutonomy.tools.empty":
    "Questo membro non ha ancora strumenti da scegliere.",
  "routineAutonomy.limit.label": "Scritture al massimo per esecuzione",
  "routineAutonomy.limit.help":
    "Oltre questo numero, o fuori dall'elenco, una scrittura chiede a te come sempre.",
  "routineAutonomy.understood":
    "Ho capito: può agire senza chiedere con questi strumenti",
  "routineAutonomy.save": "Salva",
  "routineAutonomy.err.load":
    "Non è stato possibile caricare questa impostazione.",
  "routineAutonomy.err.save":
    "Non è stato possibile salvare questa impostazione.",
  // D408-routine-autonomy-end
  // D286-engines-end
  // D414-preview-page
  "preview.open": "Apri anteprima",
  "preview.back": "Torna alla chat",
  "preview.title": "Anteprima di {name}",
  "preview.reload": "Ricarica",
  "preview.width": "Larghezza della pagina",
  "preview.phone": "Telefono (390 px)",
  "preview.notPage":
    "Questo indirizzo mostra solo pagine web (.html). Gli altri file si aprono dalla chat.",
  "preview.notPaired":
    "Questo browser non è abbinato al computer su cui gira FreeDuet, quindi non può mostrare questa pagina. Prima abbinalo: la guida spiega come.",
  "preview.phoneNotSet":
    "L'accesso dal telefono non è configurato, quindi non c'è un indirizzo che un telefono possa aprire. La guida spiega come configurarlo.",
  "preview.phoneScan":
    "Inquadra questo codice con un telefono già abbinato per aprire questa anteprima.",
  "preview.qrLabel": "Codice QR con l'indirizzo di questa anteprima",
  "preview.guide": "Leggi la guida per il telefono",
  "preview.mark": "Segnala un problema",
  "preview.markStop": "Smetti di segnalare",
  "preview.markHelp":
    "Clicca il punto sbagliato. In questa modalità un clic seleziona soltanto, e la pagina riparte dall'inizio.",
  "preview.chosen": "Cosa parte con il tuo messaggio",
  "preview.item.element": "Elemento",
  "preview.item.part": "Nome nella pagina",
  "preview.item.text": "Testo",
  "preview.item.noText": "Nessun testo visibile",
  "preview.item.path": "Dove si trova",
  "preview.item.box": "Dimensioni e posizione",
  "preview.boxValue":
    "{width} × {height} in {x}, {y}, in una finestra di {frameWidth} × {frameHeight}",
  "preview.attachedAs":
    "Questi dati partono come file allegato, segnato come proveniente dalla pagina e non da te.",
  "preview.noPicture":
    "Per ora non parte nessuna immagine. Puoi allegare una tua schermata nella chat.",
  "preview.words": "Cosa non va?",
  "preview.send": "Invia a {name}",
  "preview.sending": "Invio in corso…",
  "preview.sendError":
    "Invio non riuscito. Quello che hai scritto è ancora qui: riprova.",
  "preview.notSent":
    "Il messaggio dall'anteprima non è stato inviato: il membro è ancora occupato. Le tue parole restano nella pagina di anteprima; segna di nuovo la parte per rivederle.",
  // D414-preview-page-end
  // D435-learning-switch
  "learningSwitch.title": "Imparare dagli errori",
  "learningSwitch.off": "Spento",
  "learningSwitch.propose": "Solo proposte",
  "learningSwitch.apply": "Applica da solo",
  "learningSwitch.offHelp":
    "I membri non annotano nulla e non viene proposta nessuna lezione. Le lezioni e le competenze che hai approvato restano in uso; quelle applicate da sole sono in pausa. Nessuna competenza nuova viene proposta o controllata.",
  "learningSwitch.proposeHelp":
    "Quando lo stesso tipo di errore torna in 3 giorni diversi, Iris propone una lezione. Ha effetto solo quando la approvi tu. Iris propone anche competenze dai tuoi appunti; ognuna aspetta la tua approvazione.",
  "learningSwitch.applyHelp":
    "La lezione per un errore visto in 3 giorni diversi ha effetto senza la tua approvazione, al massimo {cap} al giorno. Puoi spegnerle una per una qui sotto. Questo non approva mai una competenza appresa: ognuna aspetta te.",
  "learningSwitch.atTheComputer":
    "Puoi cambiarlo solo dal computer su cui gira FreeDuet.",
  "learningSwitch.cannotApply":
    "Applica da solo non è disponibile qui: questa installazione non riesce a distinguerti dal computer di un membro.",
  "learningSwitch.dialogTitle": "Applicare le lezioni da solo",
  "learningSwitch.warningAria": "Avviso",
  "learningSwitch.warning":
    "È un modello a scrivere le note sugli errori, a raggrupparle e a scrivere la lezione. Una pagina, una mail o un file letto da un membro può averle influenzate.",
  "learningSwitch.warningUnread":
    "Nessuno controlla la lezione prima che abbia effetto.",
  "learningSwitch.warningAccess":
    "Una lezione non cambia permessi né approvazioni. Può però orientare che cosa fa un membro con ciò che già può fare, anche con Accesso completo.",
  "learningSwitch.warningStays":
    "Smettono di valere appena lasci «Applica da solo», e tornano se lo riattivi.",
  "learningSwitch.warningWhere":
    "Valgono solo mentre parli tu con un membro, qui o da remoto, e nel lavoro che passa subito a un altro. Non nelle chat di gruppo, nelle risposte riportate, nel lavoro che un membro continua da solo o dopo un'approvazione, nelle routine, nei trigger, nei check-in né nelle app di messaggistica.",
  "learningSwitch.warningEveryone":
    "Con più utenti, valgono nelle conversazioni di tutti.",
  "learningSwitch.understood":
    "Ho capito che le lezioni avranno effetto prima che qualcuno le legga.",
  "learningSwitch.confirm": "Accendi",
  "learningSwitch.appliedTitle": "Applicate da sole",
  "learningSwitch.seen":
    "Errore visto in {days} giorni diversi. Applicata il {date}.",
  "learningSwitch.switchOff": "Spegni",
  "learningSwitch.switchOffAria": "Spegni la lezione {code}",
  "learningSwitch.withdrawn":
    "La lezione {code} è spenta. È stata ritirata anche la modifica che aspettava ({change}): non c'è più niente da approvare.",
  "learningSwitch.loadError": "Impossibile leggere questa impostazione.",
  "learningSwitch.saveError": "Impossibile salvare la modifica.",
  "learningSwitch.paused":
    "In pausa: non vale finché qui non è scelto «Applica da solo». Torna a valere se lo riattivi.",
  "learningSwitch.unreachable":
    "FreeDuet non riesce a raggiungere il servizio che conserva questa impostazione. Riavvia FreeDuet con il suo script di avvio (scripts/start.sh, o il programma di avvio su Windows), poi ricarica la pagina.",
  // D435-learning-switch-end
  // D451-learned-skills
  "learnedSkills.title": "Skill imparate",
  "learnedSkills.description":
    "Skill ricavate dalle tue note. Niente viene usato finché non lo approvi.",
  "learnedSkills.empty":
    "Ancora nessuna competenza appresa. Iris ne propone una quando cinque tuoi appunti riguardano lo stesso tipo di lavoro.",
  "learnedSkills.loadError":
    "FreeDuet non riesce a caricare le skill imparate. Ricarica la pagina.",
  "learnedSkills.setting":
    "Fammi approvare una skill che non ha superato il controllo",
  "learnedSkills.warningLead":
    "Il controllo ha detto no, e tu puoi dire sì lo stesso.",
  "learnedSkills.warningAria": "Avviso",
  "learnedSkills.warningWrong":
    "Una skill che non ha superato il controllo può contenere passi che le tue note non confermano, o che smentiscono.",
  "learnedSkills.warningRead":
    "Leggi ogni passo e ogni citazione prima di approvarne una.",
  "learnedSkills.warningAccess":
    "Non dà nessuno strumento né permesso nuovo; ciò che ora ti viene chiesto continuerà a esserti chiesto.",
  "learnedSkills.understood": "Ho capito",
  "learnedSkills.turnOn": "Attiva",
  "learnedSkills.atTheComputer":
    "Puoi cambiarlo solo dal computer su cui gira FreeDuet.",
  "learnedSkills.cannotActivate":
    "Questa installazione non riesce a distinguerti dal computer di un membro, quindi qui non si può attivare niente.",
  "learnedSkills.needsSetting":
    "Questa skill non ha superato il controllo. Per approvarla, attiva prima «Fammi approvare una skill che non ha superato il controllo».",
  "learnedSkills.forMember": "Per {name}",
  "learnedSkills.forTeam": "Per tutta la squadra",
  "learnedSkills.statusWaiting": "Aspetta la tua risposta",
  "learnedSkills.statusWaitingRevision":
    "Attiva, e una nuova versione aspetta la tua risposta",
  "learnedSkills.statusOn": "Attiva",
  "learnedSkills.statusOff": "Spenta",
  "learnedSkills.statusClosed": "Non approvata",
  "learnedSkills.oldText": "Testo approvato",
  "learnedSkills.newText": "Testo nuovo",
  "learnedSkills.whenToUse": "Quando usarla:",
  "learnedSkills.ifFails": "Se un passo fallisce:",
  "learnedSkills.noQuote":
    "Nessuna citazione esatta di una nota conferma questo passo.",
  "learnedSkills.evidenceGone":
    "La nota che faceva da prova non è più disponibile.",
  "learnedSkills.labelGrounded": "La citazione conferma il passo",
  "learnedSkills.labelHallucinated": "La citazione non conferma il passo",
  "learnedSkills.labelContradicted": "Le note dicono il contrario",
  "learnedSkills.checkedBy": "Controllata da: {engine}",
  "learnedSkills.share": "Passi confermati: {grounded} su {total} ({percent}%)",
  "learnedSkills.score": "Punteggio: {score}",
  "learnedSkills.scores": "Punteggio: {score}. Prima: {previous}",
  "learnedSkills.reasonContradicted":
    "Non superata: le note smentiscono un passo.",
  "learnedSkills.reasonNotGrounded":
    "Non superata: meno dell'80% dei passi è confermato.",
  "learnedSkills.reasonNoHigherScore":
    "Non superata: il testo nuovo non ha un punteggio più alto di quello vecchio.",
  "learnedSkills.reasonNoAnswer":
    "Non controllata: nessun modello ha risposto.",
  "learnedSkills.reasonBadAnswer":
    "Non controllata: la risposta del modello non si è potuta leggere.",
  "learnedSkills.reasonBaseChanged":
    "Non controllata: il testo approvato è cambiato, quindi va controllata di nuovo.",
  "learnedSkills.use":
    "Una volta approvata, questi membri la usano da soli nei lavori adatti che Iris affida loro per te. Puoi anche sceglierla con / in una chat con loro. Non dà loro nessuno strumento né permesso nuovo.",
  "learnedSkills.commandNote": "Competenza appresa: {title}",
  "learnedSkills.checking": "Controllo in corso. Può volerci qualche minuto.",
  "learnedSkills.approve": "Approva",
  "learnedSkills.approveAnyway": "Approva lo stesso",
  "learnedSkills.refuse": "No, grazie",
  "learnedSkills.recheck": "Controlla di nuovo",
  "learnedSkills.switchOff": "Spegni",
  "learnedSkills.switchOn": "Accendi",
  "learnedSkills.switchOffNote":
    "Spegnerla ferma ogni nuovo uso. In una conversazione in cui l'hai scelta con /, il membro può ancora leggerla e seguirla.",
  "learnedSkills.rollback": "Torna a questa versione",
  "learnedSkills.delete": "Elimina",
  "learnedSkills.deleteTitle": "Eliminare questa skill?",
  "learnedSkills.deleteBody":
    "«{title}» viene eliminata con tutte le sue versioni e le loro citazioni. Non si può annullare. Restano: il nome del tipo di lavoro sulle note che erano state ordinate così, la bozza che Iris ha scritto nella vostra conversazione, con le citazioni, e un'impronta del tipo di lavoro con la data, per non riproporla subito. I membri smettono di usarla. Una conversazione in cui è stata usata può ancora contenerne il testo. In una conversazione in cui l'hai scelta con /, il membro può ancora leggerla e seguirla.",
  "learnedSkills.history": "Altre versioni ({count})",
  "learnedSkills.version": "Versione {number}",
  "learnedSkills.stateProposed": "In attesa",
  "learnedSkills.stateActive": "Approvata",
  "learnedSkills.stateSuperseded": "Sostituita",
  "learnedSkills.stateRefused": "Rifiutata da te",
  "learnedSkills.stateNotChecked": "Non controllata",
  "learnedSkills.stateDidNotPass": "Non superata",
  "learnedSkills.stateWithdrawn":
    "Ritirata: una nota usata è stata eliminata o modificata",
  "learnedSkills.errorGone": "Questa skill non c'è più.",
  "learnedSkills.errorChanged": "Questa skill è cambiata. Rileggila.",
  "learnedSkills.errorStale":
    "Il testo approvato è cambiato dopo il controllo di questa versione. Non è stato attivato niente: va controllata di nuovo.",
  "learnedSkills.errorVerdict":
    "Il controllo di questa versione è cambiato dopo che l'hai letto. Non è stato attivato niente: rileggila.",
  "learnedSkills.errorTrail":
    "Non è stato possibile registrare l'azione, quindi non è cambiato niente. Riprova.",
  "learnedSkills.errorSave": "Non ha funzionato. Riprova.",
  // D451-learned-skills-end
  // D506-opening-start
  "opening.label": "Che cosa aspetta te",
  "opening.waitingNamed": "In attesa di te, {name}",
  "opening.toDecide": "da decidere",
  "opening.first": "Prima richiesta: {ago}",
  "opening.more": "Vedi tutto in Attività ({count})",
  "opening.review": "Leggi",
  "opening.reviewNamed": "Leggi: {title}",
  "opening.answerButton": "Rispondi",
  "opening.back": "Indietro",
  "opening.toChat": "Apri la conversazione",
  "opening.setting.title": "Quando apri la chat",
  "opening.setting.description":
    "Se qualcosa aspetta il tuo OK, la chat può mostrartelo subito, in grande. La scelta resta in questo browser.",
  "opening.setting.lake": "Con il lago",
  "opening.setting.plain": "Semplice",
  "opening.setting.off": "La conversazione",
  "opening.answer.title": "Email, pagamenti e altre azioni",
  "opening.answer.reviewHint":
    "Leggi ogni richiesta prima di consentirla. Si può consentire subito solo il riordino della posta.",
  "opening.answer.directHint":
    "«Consenti una volta» è già nella prima schermata, anche per le risposte alle email. Le email nuove, e ciò che viene chiesto ogni volta, si aprono comunque prima. Ciò che parte non si può riprendere.",
  "opening.answer.review": "Prima leggo",
  "opening.answer.direct": "Consento subito",
  // D506-opening-end
};
