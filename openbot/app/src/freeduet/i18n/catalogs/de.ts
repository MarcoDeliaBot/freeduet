import type { Catalog } from "../translate";
import type { EN } from "./en";

/*
 * German: "du", the form the site's German pages use for the reader. The site's German words are
 * "Assistent" for a Bot and "Mitglied" for a member, and "Engine" and "Full access" stay in English there.
 * Not yet checked by a person who reads German.
 */
export const de: Catalog<typeof EN> = {
  "sign.title": "Bei {product} anmelden",
  "sign.mascot.alt": "Iris, das Maskottchen von {product}",
  "sign.continueWith": "Weiter mit {provider}",
  "sign.opening": "{provider} wird geöffnet…",
  "sign.openError":
    "Die Anmeldung mit {provider} konnte nicht geöffnet werden. Versuch es erneut.",
  "sign.ssoRequired":
    "Deine Organisation verlangt, dass du dich mit deinem Firmenkonto anmeldest.",
  "sign.pairLead":
    "Dieser Browser ist noch nicht mit {product} gekoppelt. Führe auf dem Computer, auf dem die App läuft,",
  "sign.pairTail": " aus: {product} öffnet sich hier, einsatzbereit.",
  "sign.notSetUp":
    "Die Anmeldung ist noch nicht eingerichtet. Ein Administrator muss sie zuerst einrichten.",
  "sign.or": "oder",
  "sign.emailPlaceholder": "du@firma.com",
  "sign.openingCompany": "Wird geöffnet…",
  "sign.continueCompany": "Weiter mit deinem Firmenkonto",
  "sign.adminSignIn": "Administrator-Anmeldung",
  "sign.noCompany": "Für diese Adresse ist keine Firmenanmeldung eingerichtet.",
  "shell.menu": "Menü",
  "shell.everything": "Alles",
  "shell.everythingLine": "Der gesamte Chat-Kontext aus allen Kanälen",
  "shell.channelsError":
    "Deine Kanäle konnten nicht geladen werden. Lade die Seite neu.",
  "shell.channels": "Kanäle",
  "shell.newChannel": "Neuer Kanal",
  "shell.archived": "Archiviert",
  "shell.archivedChannels": "Archivierte Kanäle",
  "shell.unarchive": "Wiederherstellen",
  "shell.unarchiveNamed": "{name} wiederherstellen",
  "shell.earlier": "Frühere Unterhaltungen",
  "shell.newConversation": "Neue Unterhaltung",
  "shell.newConversationKept":
    "Deine frühere Unterhaltung mit {name} wird nach „Archiviert“ verschoben, sobald du die erste Nachricht schickst. Du kannst sie weiterhin öffnen und lesen. {name} behält alles, was es sich gemerkt hat: Nichts wird gelöscht.",
  "shell.newConversationWorking":
    "{name} arbeitet in der früheren Unterhaltung noch weiter und beendet die Arbeit dort. Nichts wird abgebrochen. Diese Unterhaltung wird nach „Archiviert“ verschoben, sobald du hier die erste Nachricht schickst.",
  "shell.manage": "Verwalten",
  "shell.signOut": "Abmelden",
  "nav.bots": "Assistenten",
  "nav.connections": "Verbindungen",
  "nav.capabilities": "Fähigkeiten",
  "nav.routines": "Routinen",
  "nav.approvalRules": "Genehmigungsregeln",
  "nav.admin": "Verwaltung",
  "nav.dashboard": "Dashboard",
  "nav.settings": "Einstellungen",
  "tab.main": "Start",
  "tab.chat": "Chat",
  "tab.tasks": "Aufgaben",
  "tab.make": "Erstellen",
  "tab.waiting": "{tab}, {badge} ausstehend",
  "header.chat": "{product}-Chat",
  "header.settings": "Deine Einstellungen",
  "header.back": "Zurück",
  "header.more": "Mehr",
  "composer.ask": "Frag, was du brauchst",
  "composer.message": "Nachricht",
  "composer.queue": "Nachricht einreihen",
  "composer.send": "Nachricht senden",
  "composer.stop": "Den Assistenten stoppen",
  "composer.showCall": "Sprachanruf anzeigen",
  "composer.startCall": "Sprachanruf starten",
  "composer.callBot": "Diesen Assistenten anrufen",
  "composer.callUnsupported":
    "Sprachanrufe brauchen ein Mikrofon und eine sichere Verbindung (HTTPS)",
  "composer.speak": "Per Sprache diktieren",
  "composer.dictateTitle": "Sag alles, was du erledigen musst",
  "composer.attach": "Datei anhängen",
  "composer.moreUnavailable":
    "Weitere Nachrichtenoptionen sind nicht verfügbar",
  "composer.messageNamed": "Nachricht an {name}",
  "chat.botsError":
    "Deine Assistenten konnten nicht geladen werden. Lade die Seite neu.",
  "chat.noBots": "Es gibt noch keine Assistenten.",
  "chat.conversationError":
    "Deine Unterhaltung konnte nicht geladen werden. Lade die Seite neu.",
  "chat.stillStarting":
    "Die Unterhaltung startet noch. Versuch es gleich noch einmal.",
  "chat.startError":
    "Die Unterhaltung konnte nicht gestartet werden. Versuch es noch einmal.",
  "attention.questions": { one: "{count} Frage", other: "{count} Fragen" },
  "attention.approvals": {
    one: "{count} Genehmigung",
    other: "{count} Genehmigungen",
  },
  "attention.handoffs": {
    one: "{count} steckengebliebene Übergabe",
    other: "{count} steckengebliebene Übergaben",
  },
  "attention.unread": {
    one: "{count} ungelesene Unterhaltung",
    other: "{count} ungelesene Unterhaltungen",
  },
  "attention.needYou": {
    one: "{count} Sache braucht dich",
    other: "{count} Sachen brauchen dich",
  },
  "attention.open":
    "{summary}. Öffne die Assistenten, um dich darum zu kümmern.",
  "attention.unreadMessages": "Ungelesene Nachrichten",
  "bots.new": "Neuer Assistent",
  "bots.purpose":
    "Deine Assistenten und die, die mit dir geteilt wurden. Sieh, was jeder gerade tut und was er von dir braucht.",
  "bots.loadError":
    "Deine Assistenten konnten nicht geladen werden. Lade die Seite neu.",
  "bots.needsYou": "Braucht dich",
  "bots.pinned": "Angeheftet",
  "bots.yours": "Deine",
  "bots.shared": "Mit dir geteilt",
  "bots.allPinned": "Alle deine Assistenten sind oben angeheftet.",
  "bots.allNeedYou": "Alle deine Assistenten stehen unter „Braucht dich“.",
  "bots.none":
    "Du hast noch keine Assistenten. Lege mit „Neuer Assistent“ einen an.",
  "bots.nobodyShared": "Noch hat niemand einen Assistenten mit dir geteilt.",
  "bots.hide": "Ausblenden",
  "bots.show": "Einblenden",
  "bots.hidden": "Ausgeblendet",
  "bots.hiddenDescription": {
    one: "{count} Assistent, den du ausgeblendet hast. Nur deine Liste ändert sich.",
    other:
      "{count} Assistenten, die du ausgeblendet hast. Nur deine Liste ändert sich.",
  },
  "bots.paused": "Pausiert",
  "bots.message": "Schreiben",
  "bots.wroteIn": {
    one: "{name} hat in {count} Unterhaltung geschrieben, die du nicht gelesen hast.",
    other:
      "{name} hat in {count} Unterhaltungen geschrieben, die du nicht gelesen hast.",
  },
  "bots.readNewest": "Neueste lesen",
  "bots.resuming": "Wird fortgesetzt…",
  "bots.pausedResume": "Pausiert. Fortsetzen",
  "botPage.purpose":
    "Was dieser Assistent für dich tut und wie er eingerichtet ist.",
  "botPage.fallbackTitle": "Assistent",
  "botPage.openError":
    "Dieser Assistent konnte nicht geöffnet werden. Vielleicht ist er nicht mit dir geteilt.",
  "profile.forYou": "Für dich",
  "profile.settingsError":
    "Die Einstellungen dieses Assistenten konnten nicht geladen werden. Lade die Seite neu.",
  "profile.active": "Aktiv",
  "profile.pausedDescription":
    "Pausiert. Für dich läuft nichts, bis du ihn wieder einschaltest.",
  "profile.activeDescription":
    "Führt für dich Routinen, Zuständigkeiten, Übergaben und Nachfassen aus.",
  "profile.notifications": "Benachrichtigungen",
  "profile.notifyDescription":
    "{level}. Die Zähler in der Seitenleiste bleiben immer sichtbar.",
  "profile.notify.all": "Alles",
  "profile.notify.needsInput": "Nur, wenn er dich braucht",
  "profile.notify.none": "Nichts (nur Zähler)",
  "profile.browserNotifications": "Browser-Benachrichtigungen",
  "profile.browserOff":
    "In diesem Browser aus. Schalte sie ein, um zu hören, wann ein Assistent dich braucht.",
  "profile.turnOn": "Einschalten",
  "profile.startConversation": "Starte eine Unterhaltung.",
  "stalled.what": "{name} ist nicht fertig geworden: {task}",
  "stalled.why": "Grund: {reason}.",
  "stalled.retryError":
    "Der neue Versuch hat nicht geklappt. Vielleicht läuft es schon.",
  "stalled.dismissError":
    "Es konnte nicht verworfen werden. Vielleicht läuft es schon.",
  "stalled.dismissing": "Wird verworfen…",
  "stalled.dismissed": "Verworfen",
  "stalled.dismiss": "Verwerfen",
  "stalled.retrying": "Wird erneut versucht…",
  "stalled.queued": "Erneut eingereiht",
  "stalled.retry": "Erneut versuchen",
  "stalled.open": "Unterhaltung öffnen",
  "dash.title": "Dashboard",
  "dash.notAvailable": "Noch nicht verfügbar",
  "dash.tokensNotCounted": "Heute wurde noch kein Durchgang gezählt.",
  "dash.countsUnavailable": "Die Token-Zählungen sind gerade nicht verfügbar.",
  "dash.enginesLink": "Engines verwalten",
  "dash.teamLink": "Alle Mitglieder",
  "dash.waitingForYou": "Wartet auf dich",
  "dash.available": "Verfügbar",
  "dash.loading": "Dein Team wird geladen…",
  "dash.nothingWaits": "Nichts wartet auf dich.",
  "dash.thingsWait": {
    one: "{count} Sache wartet auf dich.",
    other: "{count} Sachen warten auf dich.",
  },
  "dash.partialCount":
    "{reported} von {turns} Versuchen haben eine Zahl gemeldet",
  "dash.inputPlusOutput":
    "Eingabe plus Ausgabe, so wie jede Engine sie gemeldet hat",
  "dash.nothingSaved": "Heute lief noch nichts über eine kostenlose Engine",
  "dash.firstFor": {
    one: "zuerst für {count} Mitglied",
    other: "zuerst für {count} Mitglieder",
  },
  "dash.members": { one: "{count} Mitglied", other: "{count} Mitglieder" },
  "dash.indicators": "Kennzahlen",
  "dash.tokensToday": "Token heute",
  "dash.savedToday": "Heute mit kostenlosen Engines gespart",
  "dash.waitingSub": "Fragen, Genehmigungen und steckengebliebene Übergaben",
  "dash.nextRoutine": "Nächste Routine",
  "dash.noRoutine": "Keine Routine ist geplant.",
  "dash.team": "Team",
  "dash.engines": "Engines",
  "dash.noEngine": "Noch ist keine Engine eingerichtet.",
  "dash.perMemberAria": "Token pro Mitglied",
  "dash.perMember": "Token pro Mitglied, heute",
  "dash.foot":
    "Die Zahlen sind das, was jede Engine gemeldet hat, nach UTC-Tagen. Ein Protokoll der letzten Aktivitäten und eine Anzeige für das Limit deines Tarifs gibt es noch nicht.",
  "voice.heardNothing":
    "Ich habe nichts gehört. Tippe aufs Mikrofon, um es noch einmal zu versuchen, oder schreibe.",
  "voice.tapWhenDone": "Tippe aufs Mikrofon, wenn du fertig bist",
  "voice.discard": "Verwerfen",
  "voice.start": "Diktat starten",
  "voice.stopAndSend": "Diktat beenden und senden",
  "voice.typeInstead": "Stattdessen tippen",
  "voice.retry": "Erneut versuchen",
  "voice.recordAgain": "Noch einmal aufnehmen",
  "voice.writing": "Ich schreibe auf, was du gesagt hast…",
  "voice.listeningStop": "Ich höre zu… Ich höre auf, wenn du eine Pause machst",
  "voice.listening": "Ich höre zu, sprich einfach los",
  "voice.permission": "Warte auf die Erlaubnis für das Mikrofon…",
  "voice.widget.unavailable": "Anruf nicht verfügbar",
  "voice.widget.connecting": "Verbindung wird hergestellt…",
  "voice.widget.speaking": "{name} spricht",
  "voice.widget.working": "Arbeitet an deiner Anfrage",
  "voice.widget.muted": "Dein Mikrofon ist stummgeschaltet",
  "voice.widget.listening": "Hört dir zu",
  "voice.widget.ready": "Bereit, wenn du es bist",
  "voice.widget.label": "Sprachanruf mit {name}",
  "voice.widget.duration": "Dauer des Anrufs",
  "voice.widget.expand": "Sprachanruf vergrößern",
  "voice.widget.expandTitle": "Anruf vergrößern",
  "voice.widget.end": "Sprachanruf beenden",
  "voice.widget.endTitle": "Anruf beenden",
  "voice.widget.returnChat": "Zurück zum Chat",
  "voice.widget.returnChatTitle": "Zurück zum Chat · Anruf bleibt offen",
  "voice.widget.settings": "Anrufeinstellungen",
  "voice.widget.captions": "Live-Untertitel anzeigen",
  "voice.widget.captionsEmpty":
    "Sprich, wenn du bereit bist. Dieser Anruf gehört zu dieser Unterhaltung.",
  "voice.widget.you": "Du",
  "voice.widget.youMuted": "Du · Mikrofon stummgeschaltet",
  "voice.widget.youNamed": "{name} (du)",
  "voice.widget.mute": "Dein Mikrofon stummschalten",
  "voice.widget.unmute": "Stummschaltung deines Mikrofons aufheben",
  "voice.widget.muteTitle":
    "Dein Mikrofon stummschalten · du hörst den Assistenten weiterhin",
  "voice.session.slow":
    "Der Anruf hat zu lange gebraucht, um sich zu verbinden. Prüfe die Mikrofonberechtigung und versuch es erneut.",
  "voice.session.timeLimit":
    "Dieser Anruf hat sein Limit von 15 Minuten erreicht. Du kannst einen neuen Anruf starten.",
  "voice.session.muteFailed":
    "Das Mikrofon konnte nicht geändert werden. Bitte ruf noch einmal an.",
  "voice.session.lost": "Die Sprachverbindung ist abgebrochen.",
  "voice.session.startFailed": "Der Sprachanruf konnte nicht gestartet werden.",
  "voice.session.transcriptLimit":
    "Dieser Anruf hat sein Transkript-Limit erreicht. Starte einen neuen Anruf, um fortzufahren.",
  "voice.session.responseFailed":
    "Der Sprachdienst konnte seine Antwort nicht abschließen. Bitte ruf noch einmal an.",
  "voice.session.serviceError":
    "Der Sprachdienst hat einen Fehler gemeldet. Bitte beende den Anruf und versuch es erneut.",
  "voice.webrtc.unsupported":
    "Dieser Browser unterstützt keine WebRTC-Sprachanrufe.",
  "voice.webrtc.playback":
    "Die Audiowiedergabe wurde blockiert. Erlaube Ton in deinem Browser und ruf dann noch einmal an.",
  "voice.webrtc.lost":
    "Die Sprachverbindung ist abgebrochen. Dein Chat ist weiterhin verfügbar. Ruf noch einmal an, um dich wieder zu verbinden.",
  "voice.webrtc.micGone":
    "Das Mikrofon wurde getrennt. Prüfe es und ruf noch einmal an.",
  "voice.webrtc.channelFailed":
    "Die Sprachverbindung ist fehlgeschlagen. Bitte ruf noch einmal an.",
  "voice.webrtc.ended":
    "Der Sprachanruf ist beendet. Du kannst noch einmal anrufen.",
  "voice.webrtc.unreadable":
    "Der Sprachdienst hat ein unlesbares Ereignis zurückgegeben. Bitte ruf noch einmal an.",
  "voice.webrtc.connectFailed":
    "Der Sprachanruf konnte nicht verbunden werden. Bitte versuch es erneut.",
  "voice.webrtc.invalid":
    "Der Sprachdienst hat eine ungültige Verbindung zurückgegeben. Bitte versuch es erneut.",
  "voice.webrtc.notConnected": "Der Sprachanruf ist nicht mehr verbunden.",
  "voice.websocket.audio":
    "Dieser Browser konnte das Anruf-Audio nicht starten. Erlaube Ton und versuch es erneut.",
  "voice.websocket.config": "Ungültige Konfiguration der Sprachverbindung.",
  "voice.websocket.address": "Nicht unterstützte Adresse des Sprachdienstes.",
  "voice.websocket.startFailed":
    "Der Sprachanruf konnte nicht gestartet werden.",
  "voice.websocket.connect":
    "Die Verbindung zu Grok Voice konnte nicht hergestellt werden. Prüfe deine Verbindung und versuch es erneut.",
  "voice.websocket.closed":
    "Die Sprachverbindung wurde geschlossen. Dein Chat ist weiterhin verfügbar.",
  "voice.websocket.notConnected": "Der Sprachanruf ist nicht mehr verbunden.",
  "voice.websocket.invalid":
    "Der Sprachdienst hat ungültiges Audio oder ungültige Steuerbefehle gesendet. Bitte ruf noch einmal an.",
  "voice.websocket.slow":
    "Deine Verbindung ist für Live-Audio zu langsam. Bitte ruf noch einmal an.",
  "voice.websocket.micGone":
    "Das Mikrofon wurde getrennt. Prüfe es und ruf noch einmal an.",
  "voice.connection.unsupported":
    "Sprachanrufe brauchen einen unterstützten Browser und HTTPS oder localhost.",
  "voice.connection.unavailable":
    "Sprachanrufe sind nicht verfügbar. Prüfe die Sprachkonfiguration der Installation.",
  "voice.connection.transport":
    "Diese Installation verwendet eine nicht unterstützte Sprachverbindung.",
  "dictation.controls.dictate": "Eine Nachricht diktieren",
  "dictation.controls.cancel": "Diktat abbrechen",
  "dictation.controls.transcribing": "Wird transkribiert…",
  "dictation.controls.listening": "Hört zu",
  "dictation.controls.duration": "Aufnahmedauer",
  "dictation.controls.stop": "Stoppen und transkribieren",
  "dictation.controls.stopTitle": "Stoppen und zum Entwurf hinzufügen",
  "dictation.controls.send": "Transkribieren und senden",
  "dictation.recording.secure":
    "Das Mikrofon funktioniert nur auf einer sicheren Seite. Öffne FreeDuet auf dem Computer, auf dem es läuft (localhost), oder bitte die Person, die es betreibt, es hinter https zu stellen.",
  "dictation.recording.noRecorder":
    "Dieser Browser kann kein Audio aufnehmen. Probiere ein aktuelles Chrome, Edge, Firefox oder Safari.",
  "dictation.recording.noFormat":
    "Dieser Browser kann kein unterstütztes Audioformat aufnehmen.",
  "dictation.recording.tooLarge":
    "Die Aufnahme ist zu groß. Probiere eine kürzere Nachricht.",
  "dictation.recording.stopped":
    "Das Mikrofon hat die Aufnahme beendet. Bitte versuch es erneut.",
  "dictation.recording.interrupted":
    "Die Aufnahme wurde unterbrochen. Bitte versuch es erneut.",
  "dictation.recording.empty":
    "Die Aufnahme ist leer oder wird nicht unterstützt. Bitte nimm noch einmal auf.",
  "dictation.recording.noSpeech":
    "Es wurde keine Sprache erkannt. Versuch, noch einmal aufzunehmen.",
  "dictation.recording.failed":
    "Die Transkription ist fehlgeschlagen. Bitte versuch es noch einmal.",
  "dictation.session.denied":
    "Der Zugriff auf das Mikrofon wurde verweigert. Erlaube ihn in deinem Browser und versuch es erneut.",
  "dictation.session.startFailed":
    "Die Aufnahme konnte nicht gestartet werden. Prüfe dein Mikrofon und versuch es erneut.",
  "dictation.session.finishFailed":
    "Die Aufnahme konnte nicht beendet werden. Bitte nimm noch einmal auf.",
  "dictation.session.transcribeFailed":
    "Die Transkription ist fehlgeschlagen. Bitte versuch es noch einmal.",
  "home.bots": "Lerne dein Team kennen und verwalte jeden Assistenten.",
  "home.capabilities": "Fähigkeiten und Gedächtnis.",
  "home.connectionsLabel": "Konten, Apps und Postfachregeln",
  "home.connections": "Verbinde ein Konto, eine App oder dein Postfach.",
  "home.setupLabel": "Einrichtungs-Checkliste",
  "home.setup": "Sieh, was eingerichtet ist und was noch fehlt.",
  "home.approvalsLabel": "Genehmigungsregeln und Full access",
  "home.approvals": "Was ein Assistent tun darf, ohne dich zu fragen.",
  "home.passwordsLabel": "Passwörter",
  "home.passwords": "Passwörter, die dein Team verwenden darf.",
  "home.routines":
    "Arbeit, die sich von selbst wiederholt, und die Wochenansicht.",
  "home.notifications": "Wo Neuigkeiten dich erreichen.",
  "home.admin": "Computer, Zugangsdaten, Grenzen, Personen und Protokoll.",
  "home.engines":
    "Wer für jeden Assistenten antwortet, in welcher Reihenfolge und wie viel heute verbraucht wurde. Dein Abo bleibt an erster Stelle, bis du die Reihenfolge änderst.",
  "home.safety": "Sicherheit",
  "home.jobs": "Jobs",
  "home.system": "System",
  "settings.description":
    "Verwalte dein Team, deine verbundenen Konten und deine persönlichen Vorlieben.",
  "settings.sections": "Abschnitte der Einstellungen",
  "settings.workspace": "Arbeitsbereich",
  "settings.preferences": "Vorlieben",
  "settings.devices": "Geräte & Infos",
  "settings.appearance": "Darstellung",
  "settings.matchPhone": "Wie auf dem Handy",
  "settings.light": "Hell",
  "settings.dark": "Dunkel",
  "settings.voice": "Stimme",
  "settings.shortcuts": "Tastenkürzel",
  "language.section": "Sprache",
  "language.title": "Sprache der App",
  "language.description":
    "Die Sprache der Menüs und Schaltflächen. Dein Team schreibt dir in der Sprache, die im Chat eingestellt ist.",
  "language.auto": "Automatisch (Browser)",
  "settings.descriptionPlain":
    "Wie {product} für dich aussieht und funktioniert.",
  "wide.yourTeam": "Dein Team",
  "wide.team": "Team",
  "wide.stateWaiting": "Wartet auf dich",
  "wide.stateWorking": "Arbeitet daran",
  "wide.memberLabel": "{name}, {line}",
  "chat.continue.button": "Weitermachen",
  "chat.continue.buttonChecked": "Prüfen, dann weitermachen",
  "chat.continue.warning":
    "Manche Aktionen sind vielleicht schon ausgeführt. Prüfe das, bevor du weitermachst.",
  "chat.continue.noResult": "ohne Ergebnis",
  "chat.continue.handoff": "Einen Kollegen fragen",
  "chat.continue.otherAction": "Eine andere Aktion",
  "chat.continue.message":
    "Mach dort weiter, wo du aufgehört hast. Wiederhole nicht, was du schon geschrieben hast.",
  "chat.continue.messageChecked":
    "Mach dort weiter, wo du aufgehört hast. Prüfe zuerst, was schon erledigt ist. Wiederhole keine Aktion, die vielleicht schon ausgeführt wurde; wenn du es nicht feststellen kannst, frag mich.",
  "chat.continue.notSent":
    "Es wurde nichts gesendet. Lade die Seite neu und prüfe die Unterhaltung.",
  "chat.loadingConversation": "Diese Unterhaltung wird geladen",
  "chat.readAloud": "Vorlesen",
  "chat.stopReading": "Vorlesen beenden",
  "chat.listen": "Anhören",
  "chat.stopListening": "Anhören beenden",
  "chat.thinking": "Denkt nach",
  "chat.step.thinking": "Ich denke nach",
  "chat.step.stillWorking": "Ich arbeite noch daran",
  "chat.step.takingLonger": "Das dauert länger als üblich",
  "chat.step.searchEmail": "Durchsuche deine Mails",
  "chat.step.readEmail": "Lese deine Mails",
  "chat.step.calendar": "Prüfe deinen Kalender",
  "chat.step.searchWeb": "Suche im Web",
  "chat.step.readWeb": "Lese eine Webseite",
  "chat.step.browser": "Arbeite im Browser",
  "chat.step.sendEmail": "Sende deine Mail",
  "chat.step.startTask": "Starte eine Aufgabe",
  "chat.step.memory": "Prüfe das Gedächtnis",
  "chat.step.working": "Ich arbeite daran",
  "chat.queued": "Eingereiht",
  "chat.removeQueued": "Eingereihte Nachricht entfernen: {what}",
  "chat.remove": "Entfernen",
  "chat.routineRan": "Routine ausgeführt.",
  "chat.firstDayYes": "Klingt richtig",
  "chat.firstDayNo": "Da stimmt etwas nicht",
  "chat.tryingAgain": "Versucht es erneut.",
  "chat.responsibilityRan": "Zuständigkeit ausgeführt.",
  "chat.trigger": "Auslöser:",
  "chat.details": "Details",
  "chat.via": "über {source}",
  "chat.untitledFile": "Datei ohne Namen",
  "chat.attachment": "Anhang",
  "chat.attachmentLower": "Anhang",
  "chat.attachmentNamed": "Anhang: {name}",
  "chat.unavailableNamed": "{name} ist nicht verfügbar.",
  "chat.unavailable": "Dieser Anhang ist nicht verfügbar.",
  "chat.openNamed": "{name} öffnen",
  "chat.close": "Schließen",
  "chat.generatedInterface": "Die von diesem Assistenten erstellte Oberfläche",
  "chat.usedBrowser": "Browser verwendet",
  "chat.hostAndMore": "{host} und {amount} weitere",
  "chat.searchedWeb": "im Web gesucht",
  "chat.readPages": {
    one: "{amount} Seite gelesen",
    other: "{amount} Seiten gelesen",
  },
  "chat.browsedPages": {
    one: "{amount} Seite besucht",
    other: "{amount} Seiten besucht",
  },
  "chat.usedBrowserPhrase": "den Browser verwendet",
  "chat.usedNamed": "{name} verwendet",
  "chat.usedConnectors": {
    one: "{amount} Verbindung verwendet",
    other: "{amount} Verbindungen verwendet",
  },
  "chat.usedTools": {
    one: "{amount} Werkzeug verwendet",
    other: "{amount} Werkzeuge verwendet",
  },
  "chat.andJoin": "{head} und {last}",
  "chat.inProgress": "In Arbeit",
  "chat.waitingForYou": "Wartet auf dich",
  "chat.notCompleted": "Nicht abgeschlossen",
  "chat.blocked": "Blockiert",
  "chat.didntWork": "Hat nicht funktioniert",
  "chat.couldntFinishStep": "Dieser Schritt konnte nicht abgeschlossen werden.",
  "chat.issues": {
    one: "{amount} Problem",
    other: "{amount} Probleme",
  },
  "settings.addRepository": "Repository hinzufügen",
  "settings.approvals": "Genehmigungen",
  "settings.appsSharedBots": "Apps, die geteilte Assistenten nutzen dürfen",
  "settings.backToApp": "Zurück zur App",
  "settings.cancel": "Abbrechen",
  "settings.cannotMakeCode":
    "Einen Code erstellt der Browser, der am Computer gekoppelt ist. Dieser hier kann keinen erstellen.",
  "settings.cantLink":
    "Du kannst noch kein {provider}-Konto verknüpfen. Ein Administrator muss das zuerst einrichten.",
  "settings.changesDescription":
    "Einstellungen, die ein Assistent im Chat geändert hat. „Rückgängig machen“ setzt den alten Wert sieben Tage lang zurück, und nur, solange die Einstellung noch den Wert hat, den die Änderung gesetzt hat.",
  "settings.changesEmpty": "Im Chat wurde noch nichts geändert.",
  "settings.changesLoading": "Änderungen werden geladen…",
  "settings.changesTitle": "Änderungen aus dem Chat",
  "settings.charactersOf": "{used} von {limit} Zeichen",
  "settings.checkLinkError":
    "Es konnte nicht geprüft werden, ob du dieses Konto verknüpfen kannst: {error}",
  "settings.code": "Code",
  "settings.codeExpires":
    "Der Code funktioniert nur einmal und läuft in 10 Minuten ab.",
  "settings.codeRanOut": "Dieser Code ist abgelaufen. Erstelle einen neuen.",
  "settings.componentsGallery": "Komponentengalerie",
  "settings.computer": "Computer",
  "settings.connect": "Verbinden",
  "settings.connectEvents": "Ereignisse verbinden",
  "settings.connectNamed": "{name} verbinden",
  "settings.copied": "Kopiert",
  "settings.copy": "Kopieren",
  "settings.copyFailed":
    "Konnte nicht kopieren. Markiere den Code und kopiere ihn selbst.",
  "settings.deliveriesEmpty": "Noch keine Zustellungen.",
  "settings.deliveriesTitle": "Letzte Zustellungen",
  "settings.deploymentOwn": "die Vorgabe der Installation",
  "settings.devicesDescription":
    "Melde dich in der App {product} auf deinem Handy an und schalte Benachrichtigungen ein, um es hier hinzuzufügen.",
  "settings.devicesEmpty": "Noch keine Geräte.",
  "settings.devicesTitle": "Deine Geräte",
  "settings.disconnect": "Trennen",
  "settings.disconnectError": "{name} konnte nicht getrennt werden: {error}",
  "settings.disconnectNamed": "{name} trennen",
  "settings.done": "Fertig",
  "settings.emphasisBot": "Name des Assistenten",
  "settings.emphasisConversation": "Titel der Unterhaltung",
  "settings.emphasisDescription":
    "Wähle, welche Zeile in der Seitenleiste hervorsticht.",
  "settings.emphasisPreview": "Vorschau der Nachrichtenliste",
  "settings.emphasisTitle": "Hervorhebung in der Nachrichtenliste",
  "settings.general": "Allgemein",
  "settings.githubConnectError":
    "GitHub konnte nicht verbunden werden: {error}",
  "settings.githubLinkFailed":
    "Dein GitHub-Konto konnte nicht verknüpft werden. Versuch es erneut.",
  "settings.githubLinked": "Dein GitHub-Konto ist verknüpft.",
  "settings.githubTaken":
    "Dieses GitHub-Konto ist in {product} mit einer anderen Person verknüpft. Melde dich bei GitHub mit einem anderen Konto an und versuch es erneut, oder frag einen Administrator.",
  "settings.kindDecision": "Entscheidungen",
  "settings.kindDecisionDescription":
    "Genehmigungen, die ein Assistent braucht, bevor er handelt.",
  "settings.kindProgress": "Fortschritt",
  "settings.kindProgressDescription":
    "Antworten und Ergebnisse aus Arbeit, die du nicht verfolgt hast.",
  "settings.kindQuestion": "Fragen",
  "settings.kindQuestionDescription":
    "Dinge, zu denen dich ein Assistent gefragt hat und auf die er wartet.",
  "settings.languageChanged":
    "Deine Sprache für das Team: vorher {from}, jetzt {to}.",
  "settings.lastSeen": "zuletzt gesehen {when}",
  "settings.levelAll": "alles",
  "settings.levelNeedsInput": "nur, wenn er dich braucht",
  "settings.linkBroughtCode":
    "Der Link hat einen Code mitgebracht. Gib diesem Browser einen Namen und tippe auf „Koppeln“.",
  "settings.linkSlack": "Dein Slack-Konto verknüpfen",
  "settings.linked": "Verknüpft",
  "settings.loadAccountError":
    "Dein Konto konnte nicht geladen werden: {error}",
  "settings.loading": "Wird geladen…",
  "settings.localAddress":
    "Diese Adresse funktioniert nur auf diesem Computer. Ein Handy braucht die Adresse, unter der FreeDuet von außen erreichbar ist; öffne sie auf dem Handy und gib den Code in den Einstellungen ein.",
  "settings.madeWhen": "erstellt {when}",
  "settings.makeCode": "Code erstellen",
  "settings.memberAdded": "{member} wurde deinem Team hinzugefügt.",
  "settings.name": "Name",
  "settings.nameChanged": "{bot}: dein Name für ihn vorher {from}, jetzt {to}.",
  "settings.nameOwn": "sein eigener Name",
  "settings.needsReconnect": "Muss neu verbunden werden",
  "settings.needsReconnectHandle": "Muss neu verbunden werden · @{handle}",
  "settings.noItalianVoice":
    "Auf diesem Computer gibt es keine lokale italienische Stimme, daher können Antworten hier nicht vorgelesen werden.",
  "settings.notLinked": "Nicht verknüpft",
  "settings.notSetUp": "Nicht eingerichtet",
  "settings.notifyChanged":
    "{bot}: Benachrichtigungen vorher {from}, jetzt {to}.",
  "settings.pairThisDescription":
    "Öffne auf dem Computer, auf dem FreeDuet läuft, die Einstellungen, tippe unter „Ein Handy oder einen anderen Browser koppeln“ auf „Code erstellen“ und öffne dann den Link, den er zeigt, oder gib hier den Code ein.",
  "settings.pairThisTitle": "Diesen Browser koppeln",
  "settings.pairedDescription":
    "Ein gekoppeltes Handy oder ein anderer Browser funktioniert wie dieser. Widerrufst du einen, wird er bei seiner nächsten Anfrage getrennt und abgemeldet.",
  "settings.pairedDone": "Dieser Browser ist mit dem Computer gekoppelt.",
  "settings.pairedTitle": "Ein Handy oder einen anderen Browser koppeln",
  "settings.phone": "Handy",
  "settings.phoneOrBrowser": "Handy oder anderer Browser",
  "settings.qrLabel": "QR-Code mit dem Kopplungslink",
  "settings.readAloudDescription":
    "Fügt unter jeder Antwort eines Assistenten eine Schaltfläche „Vorlesen“ hinzu. Dafür wird nur eine Stimme auf diesem Computer genutzt, und nichts wird anderswohin gesendet.",
  "settings.readAloudTitle": "Antworten vorlesen",
  "settings.privacy": "Datenschutz",
  "settings.maskingTitle":
    "Schlüssel und persönliche Daten vor Cloud-Engines verbergen",
  "settings.maskingDescription":
    "Schlüssel, Passwörter, E-Mail-Adressen und Kartennummern werden durch Platzhalter ersetzt, bevor eine Anfrage eine Cloud-Engine erreicht, und in der Antwort wieder eingesetzt. Das gilt auch für Claude Code mit Ihrem eigenen Tarif: FreeDuet verbirgt sie im Text und in den Werkzeugergebnissen, die es an Claude Code gibt, und setzt sie wieder ein, bevor etwas angezeigt oder ausgeführt wird. Nicht abgedeckt: Bilder, die Werkzeugliste und Geheimnisse in einer Form, die FreeDuet nicht erkennt. Kostenlose Engines ohne Schlüssel oder auf diesem Computer oder in Ihrem Heimnetz bleiben unverändert.",
  "settings.maskingSaveError":
    "Diese Einstellung konnte nicht gespeichert werden.",
  "settings.planCapSection": "Claude-Tarif",
  "settings.planCapTitle":
    "Claude Code bei diesem Anteil der Wochennutzung des Tarifs nicht mehr nutzen",
  "settings.planCapDescription":
    "Erreicht die Nutzung des Tarifs in dieser Woche diesen Anteil, nutzt FreeDuet Claude Code mit deinem Tarif bis zum Ende der Woche nicht mehr, und die Mitglieder wechseln zur nächsten Engine ihrer Kette. Der Tarif meldet einen einzigen Anteil für den ganzen Zugang, deine eigene Arbeit eingeschlossen: FreeDuet sieht den Rest nicht, und der Tarif meldet sein Limit nicht in Token. Das fügt keiner Kette eine kostenpflichtige Engine hinzu: Eine kostenpflichtige Engine läuft nur, wenn du sie selbst mit eigenen Limits eingeschaltet hast. Standardmäßig aus. Gilt nur für die Durchgänge der Mitglieder, nicht für kleine Hilfsaufrufe.",
  "settings.planCapOff": "Aus",
  "settings.planCapUse":
    "Tarifnutzung diese Woche: {percent}. Die Woche endet {time}.",
  "settings.planCapHeld": "Für FreeDuet gesperrt bis {time}.",
  "settings.planCapNoReading":
    "Diese Woche noch kein Messwert: er erscheint nach dem nächsten Durchgang mit Claude Code.",
  "settings.planCapSaveError":
    "Diese Einstellung konnte nicht gespeichert werden.",
  "settings.planCapNotInForce":
    "Das Limit ist gerade nicht aktiv: FreeDuet konnte seinen Engine-Router nicht starten.",
  // D337: step titles of Dax's tools, and the note that Italian is read by Google.
  "tool.title.market_snapshot": "Marktübersicht",
  "tool.title.paper_order": "Simulierte Order",
  "tool.title.paper_portfolio": "Simuliertes Portfolio",
  // D337: the own tools' step words (lib/plugins/tool-name.ts), read by the step line and the pill.
  "tool.own.show_app_access.running": "Ich prüfe deine Apps",
  "tool.own.show_app_access.done": "Ich habe deine Apps geprüft",
  "tool.own.morning_brief.running": "Ich lese deine Post und den Kalender",
  "tool.own.morning_brief.done": "Ich habe deine Post und den Kalender gelesen",
  "tool.own.add_tasks.running": "Ich füge etwas zu deinen Aufgaben hinzu",
  "tool.own.add_tasks.done": "Zu deinen Aufgaben hinzugefügt",
  "tool.own.make_page.running": "Ich stelle es zusammen",
  "tool.own.make_page.done": "Zusammengestellt",
  "tool.own.offer_task.running": "Ich füge eine Aufgabe hinzu",
  "tool.own.offer_task.done": "Eine Aufgabe hinzugefügt",
  "tool.own.start_task.running": "Ich starte eine Aufgabe",
  "tool.own.start_task.done": "Eine Aufgabe gestartet",
  "tool.own.recall_personal_memory.running": "Ich prüfe das Gedächtnis",
  "tool.own.recall_personal_memory.done": "Gedächtnis geprüft",
  "tool.own.engines_overview.running": "Ich lese die Seite Engines",
  "tool.own.engines_overview.done": "Ich habe die Seite Engines gelesen",
  "tool.own.sort_notes.running": "Notizen werden sortiert",
  "tool.own.sort_notes.done": "Notizen sortiert",
  "tool.own.propose_skill.running": "Fähigkeit wird entworfen",
  "tool.own.propose_skill.done": "Fähigkeit entworfen",
  "tool.own.remember_personal_fact.running": "Ich speichere im Gedächtnis",
  "tool.own.remember_personal_fact.done": "Im Gedächtnis gespeichert",
  "tool.personal.searchEmail.running": "Durchsuche deine Mails",
  "tool.personal.searchEmail.done": "Habe deine Mails durchsucht",
  "tool.personal.searchEmail.plain": "Mails durchsuchen",
  "tool.research.search": "Im Web suchen",
  "tool.research.fetch": "Webseiten lesen",
  "engines.name.localModels": "Lokale Modelle",
  "shell.activity.handoffDelegated": "Übergeben an {name}",
  "shell.activity.handoffAsked": "Angefragt von {name}",
  "tool.personal.readEmail.running": "Lese deine Mails",
  "tool.personal.readEmail.done": "Habe deine Mails gelesen",
  "tool.personal.readEmail.plain": "Mails lesen",
  "tool.personal.calendar.running": "Prüfe deinen Kalender",
  "tool.personal.calendar.done": "Habe deinen Kalender geprüft",
  "tool.personal.calendar.plain": "Kalender prüfen",
  "tool.personal.sendEmail.running": "Sende deine Mail",
  "tool.personal.sendEmail.done": "Habe deine Mail gesendet",
  "tool.personal.sendEmail.plain": "Mail senden",
  "tool.personal.sendEmail.waiting":
    "Warte auf dein OK, um deine Mail zu senden",
  "settings.localVoiceTitle": "Sofias lokale Stimme",
  "settings.localVoiceIntro":
    "Sofias Antworten werden mit einer festen Stimme vorgelesen, die auf diesem Computer erzeugt wird. Schalte oben das Vorlesen ein, um sie zu hören.",
  "settings.localVoiceConfirmCheck":
    "Ich habe den Lizenzhinweis gelesen und bestätige den Download ({size}).",
  "settings.localVoiceConfirmButton": "Bestätigen und herunterladen",
  "settings.localVoiceCheckFirst":
    "Setze zuerst den Haken im Kästchen: dann wird der Knopf aktiv.",
  "settings.localVoiceDownloading": "Stimme wird heruntergeladen: {percent} %",
  "settings.localVoicePreparing":
    "Die Stimme wird vorbereitet. Das kann ein bis zwei Minuten dauern.",
  "settings.localVoiceReady":
    "Bereit. Sofia liest ihre Antworten mit ihrer lokalen Stimme.",
  "settings.localVoiceUnreachable":
    "Der Stimmdienst antwortet auf diesem Computer nicht.",
  "settings.localVoiceError": "Die Stimme konnte nicht starten: {error}",
  "settings.readAloudCloudItalian":
    "Italienisch wird von Google (Gemini) vorgelesen.",
  "settings.rename": "Umbenennen",
  "settings.repositories": "Repositorys",
  "settings.repositoriesDescription":
    "Füge hier ein Repository hinzu und dann in GitHub einen Webhook mit der Adresse unten und demselben Geheimnis. Seine Ereignisse, etwa issues.opened, können dann eine Zuständigkeit starten.",
  "settings.repositoriesEmpty":
    "Noch keine Repositorys. Füge eins mit „Repository hinzufügen“ hinzu.",
  "settings.repository": "Repository",
  "settings.reset": "Zurücksetzen",
  "settings.resetDescription":
    "Vergisst jede Antwort, damit jeder geteilte Assistent erneut fragt.",
  "settings.resetDone": "Zurückgesetzt. Jeder geteilte Assistent fragt erneut.",
  "settings.revoke": "Widerrufen",
  "settings.routingDescription":
    "Wohin jede Art von Neuigkeit geht, wenn du weg bist. {product} im Web zeigt immer alles.",
  "settings.routingError":
    "Wohin deine Neuigkeiten gehen, konnte nicht geladen werden. Lade die Seite neu.",
  "settings.routingTitle": "Wohin Neuigkeiten gehen",
  "settings.runsOut":
    "Auf dem Handy, bei dir angemeldet: scanne das hier oder öffne den Link, oder öffne die Einstellungen und gib den Code ein. Er funktioniert nur einmal und läuft in {time} ab.",
  "settings.sameSecret":
    "Verwende dasselbe Geheimnis, wenn du den Webhook in GitHub hinzufügst.",
  "settings.sampleBot": "Allgemeiner Assistent",
  "settings.sampleTitle": "Nächste Woche planen",
  "settings.save": "Speichern",
  "settings.saved": "Gespeichert",
  "settings.saving": "Wird gespeichert…",
  "settings.setup": "Einrichtung",
  "settings.sharedBots": "Geteilte Assistenten",
  "settings.sharedBotsDescription":
    "Ein mit dir geteilter Assistent nutzt die Apps seines Besitzers. Deine Apps nutzt er nur dort, wo du in einer Unterhaltung Ja gesagt hast.",
  "settings.slackCodeError":
    "Der Slack-Code konnte nicht erstellt werden: {error}",
  "settings.standingDescription":
    "Gilt für jeden Assistenten in jeder Unterhaltung. Die Rolle eines Assistenten legt fest, was er tut. Hier steht, wie du es haben möchtest, zum Beispiel dein Schreibstil.",
  "settings.standingTitle": "Dauerhafte Anweisungen",
  "settings.switchLabel": "{kind} über {transport}",
  "settings.thisBrowserTag": "(dieser Browser)",
  "settings.toneChanged": "{bot}: Tonfall vorher {from}, jetzt {to}.",
  "settings.undo": "Rückgängig machen",
  "settings.undoFailed":
    "Die Änderung konnte nicht rückgängig gemacht werden. Versuch es erneut.",
  "settings.undoGone": "Rückgängigmachen ist nicht mehr möglich",
  "settings.undoing": "Wird rückgängig gemacht…",
  "settings.undone": "Rückgängig gemacht",
  "settings.webhookSecret": "Webhook-Geheimnis",
  "settings.yourAccount": "Dein Konto",
  "bot.activity.kindRoutine": "Routine",
  "bot.activity.kindResponsibility": "Zuständigkeit",
  "bot.activity.kindHandoff": "Delegierte Aufgabe",
  "bot.activity.kindApproval": "Genehmigung",
  "bot.activity.kindQuestion": "Frage",
  "bot.activity.kindFollowUp": "Nachfassen",
  "bot.activity.needsYou": "braucht dich",
  "bot.activity.stop": "Stoppen",
  "bot.activity.stopping": "Wird gestoppt…",
  "bot.activity.cancelling": "Wird abgebrochen…",
  "bot.activity.open": "Öffnen",
  "bot.activity.title": "Aktivität",
  "bot.activity.scheduled": "Geplant",
  "bot.activity.completed": "Abgeschlossen",
  "bot.activity.emptyInProgress": "Nichts läuft gerade oder wartet auf dich.",
  "bot.activity.emptyScheduled": "Nichts ist geplant.",
  "bot.activity.emptyCompleted": "Noch ist nichts fertig.",
  "bot.activity.loadError":
    "Die Aktivität dieses Assistenten konnte nicht geladen werden. Lade die Seite neu.",
  "bot.settings.heading": "Einstellungen für diesen Assistenten",
  "bot.area.responsibilities": "Zuständigkeiten",
  "bot.area.reaching": "Wie er dich erreicht",
  "bot.area.memory": "Gedächtnis",
  "bot.area.access": "Fähigkeiten und Zugriff",
  "bot.area.sharing": "Teilen",
  "bot.settings.activeCount": {
    one: "{count} aktiv",
    other: "{count} aktiv",
  },
  "bot.settings.noneActive": "Nichts aktiv",
  "bot.settings.ruleCount": {
    one: "{count} Regel",
    other: "{count} Regeln",
  },
  "bot.settings.noRules": "Keine Regeln",
  "bot.settings.routineCount": {
    one: "{count} Routine",
    other: "{count} Routinen",
  },
  "bot.settings.noRoutines": "Keine Routinen",
  "bot.access.skillsDescription":
    "Schalte eine Fähigkeit ein, um sie mit diesem Assistenten zu nutzen. Tippe / in einer Unterhaltung, um sie auszuführen.",
  "bot.access.yourSkills": "Deine Fähigkeiten",
  "bot.access.skillsError":
    "Deine Fähigkeiten konnten nicht geladen werden. Lade die Seite neu.",
  "bot.access.noSkills": "Noch keine Fähigkeiten.",
  "bot.access.writeOne": "Schreibe eine",
  "bot.access.title": "Was er nutzen kann",
  "bot.access.grantedDescription":
    "Die Apps und Fähigkeiten, die dieser Assistent nutzen kann, und ob jede App für dich bereit ist. Anderes kann er nicht nutzen.",
  "bot.access.grantedError":
    "Was dieser Assistent nutzen kann, konnte nicht geladen werden. Lade die Seite neu.",
  "bot.access.readyError":
    "Es konnte nicht geprüft werden, ob jede App für dich bereit ist. Lade die Seite neu.",
  "bot.access.noApps":
    "Noch keine Apps. Ein Administrator muss sie hinzufügen. Bis dahin kann dieser Assistent nur mit dir sprechen.",
  "bot.access.toolsAndMore": "{list} und {count} weitere",
  "bot.access.toolCount": {
    one: "{count} Werkzeug",
    other: "{count} Werkzeuge",
  },
  "bot.access.skillLabel": "Fähigkeit",
  "bot.access.manageNamed": "{title} für diesen Assistenten verwalten",
  "bot.reset.conversations": {
    one: "{count} Unterhaltung",
    other: "{count} Unterhaltungen",
  },
  "bot.reset.memorySources": {
    one: "{count} Gedächtnisquelle",
    other: "{count} Gedächtnisquellen",
  },
  "bot.reset.memories": {
    one: "{count} importierte Erinnerung",
    other: "{count} importierte Erinnerungen",
  },
  "bot.reset.routines": {
    one: "{count} Routine",
    other: "{count} Routinen",
  },
  "bot.reset.responsibilities": {
    one: "{count} Zuständigkeit",
    other: "{count} Zuständigkeiten",
  },
  "bot.reset.followUps": {
    one: "{count} geplante Nachfassaktion",
    other: "{count} geplante Nachfassaktionen",
  },
  "bot.reset.formedMemories": {
    one: "{count} Erinnerung, die er angelegt hat",
    other: "{count} Erinnerungen, die er angelegt hat",
  },
  "bot.reset.research": {
    one: "{count} Hintergrundrecherche",
    other: "{count} Hintergrundrecherchen",
  },
  "bot.reset.standing": {
    one: "{count} dauerhafte Erlaubnis",
    other: "{count} dauerhafte Erlaubnisse",
  },
  "bot.reset.title": "{name} zurücksetzen?",
  "bot.reset.description":
    "Das löscht, was {name} mit dir hat. Die Unterhaltungen und Daten anderer Leute bleiben. Das lässt sich nicht rückgängig machen.",
  "bot.reset.planError":
    "Es konnte nicht geprüft werden, was ein Zurücksetzen löschen würde. Versuch es erneut.",
  "bot.reset.done": "Fertig. {name} fängt bei dir neu an.",
  "bot.reset.nothing": "Es gibt nichts von dir zu löschen.",
  "bot.reset.willDelete": "Das wird gelöscht:",
  "bot.reset.sharedKept": {
    one: "{count} Unterhaltung ist mit anderen Personen oder Assistenten geteilt und bleibt erhalten.",
    other:
      "{count} Unterhaltungen sind mit anderen Personen oder Assistenten geteilt und bleiben erhalten.",
  },
  "bot.reset.memoriesKept":
    "Erinnerungen, die du einem Assistenten selbst erzählt hast, bleiben erhalten.",
  "bot.reset.resetting": "Wird zurückgesetzt…",
  "bot.reset.submit": "Löschen und zurücksetzen",
  "bot.manage.pinnedAssigned":
    "Ein Administrator hat ihn dir zugewiesen. Er bleibt oben in deiner Assistentenliste.",
  "bot.manage.pinnedOn":
    "Oben in deiner Assistentenliste. Nur deine Liste ändert sich.",
  "bot.manage.pinnedOff":
    "Oben in deiner Assistentenliste halten. Nur deine Liste ändert sich.",
  "bot.manage.hiddenAssigned":
    "Ein Administrator hat ihn dir zugewiesen. Du kannst ihn nicht ausblenden.",
  "bot.manage.hiddenOn":
    "Unter „Ausgeblendet“ in deiner Assistentenliste. Nur deine Liste ändert sich.",
  "bot.manage.hiddenOff":
    "Aus deiner Assistentenliste nehmen. Nur deine Liste ändert sich.",
  "bot.manage.duplicate": "Duplizieren",
  "bot.manage.duplicateDescription":
    "Erstellt deine eigene Kopie. Seine Unterhaltungen und Schlüssel werden nicht kopiert.",
  "bot.manage.resetDescription":
    "Löscht deine Unterhaltungen mit ihm, was er sich für dich merkt und seine geplante Arbeit. Vorher siehst du die Liste.",
  "bot.manage.delete": "Löschen",
  "bot.manage.deleteDescription":
    "Löscht ihn für alle. Das lässt sich nicht rückgängig machen.",
  "bot.manage.deleteTitle": "{name} löschen?",
  "bot.manage.deleteConfirm":
    "Er wird für alle gelöscht. Das lässt sich nicht rückgängig machen.",
  "bot.manage.deleting": "Wird gelöscht…",
  "bot.setup.title": "Titel",
  "bot.setup.whatItDoes": "Was er tut",
  "bot.setup.identity": "Identität",
  "bot.setup.systemOwned": "Vom System",
  "bot.setup.systemOwnedDescription":
    "Kommt mit {product}. Er gehört keiner Person.",
  "bot.setup.visibility": "Sichtbarkeit",
  "bot.setup.visiblePrivate":
    "Nur du kannst ihn sehen und Unterhaltungen mit ihm beginnen.",
  "bot.setup.visiblePublic": "Alle auf {product} können ihn finden und nutzen.",
  "bot.setup.private": "Privat",
  "bot.setup.public": "Öffentlich",
  "bot.setup.saveError": "Konnte nicht speichern. Versuch es erneut.",
  "bot.setup.shareRefused":
    "Nur ein Administrator kann einen Bot auf deinem eigenen Server für alle öffnen. Lass ihn privat oder frag einen Administrator.",
  "bot.setup.checkField": "Prüfe dieses Feld und versuch es erneut.",
  "bot.setup.connection": "Verbindung",
  "bot.setup.builtIn": "Eingebaut",
  "bot.setup.agentUrl": "Agent-URL",
  "bot.setup.builtInDescription":
    "Läuft in {product}. Es gibt nichts zu verbinden.",
  "bot.tools.title": "Eingebaute Werkzeuge",
  "bot.tools.lead":
    "Diese Kästchen können nur eingebaute Werkzeuge wegnehmen: Sie geben diesem Bot nichts Neues, und was ein Gespräch ihm schon mitteilt, bleibt gleich.",
  "bot.tools.memoryRead": "Lesen, was über dich gespeichert ist",
  "bot.tools.memoryWrite": "Ändern, was über dich gespeichert ist",
  "bot.tools.followUps": "Wiedervorlagen planen",
  "bot.tools.askPerson": "Dir eine Frage stellen",
  "bot.tools.handOff": "Arbeit an andere Bots weitergeben",
  "bot.tools.hostFiles":
    "Deine Ordner nutzen und Befehle auf diesem Computer ausführen",
  "bot.tools.other":
    "Seiten, Aufgaben, Vorschläge und Dateien, die er dir übergibt",
  "bot.tools.error":
    "Die Liste konnte nicht gespeichert werden. Versuch es noch einmal.",
  "bot.sharing.published": "Veröffentlicht",
  "bot.sharing.toWholeTeam": "An das ganze Team",
  "bot.sharing.toPeople": "An {who}",
  "bot.sharing.groupNamed": "Gruppe {name}",
  "bot.sharing.teamPrivate":
    "Die Unterhaltungen jeder Person mit ihm sind privat.",
  "bot.sharing.notVisibleYet":
    "Teammitglieder können ihn erst sehen, wenn er einen richtigen Namen und eine Beschreibung hat.",
  "bot.sharing.unpublish": "Veröffentlichung zurückziehen",
  "bot.sharing.link": "Link",
  "bot.sharing.linkDescription": "Öffnet eine private Unterhaltung mit ihm.",
  "bot.sharing.copyLink": "Link kopieren",
  "bot.sharing.publicNotPublished":
    "Nicht an das Team veröffentlicht. Er ist öffentlich, also kann ihn schon jeder auf {product} nutzen.",
  "bot.sharing.onlyYouCanUse":
    "Nicht veröffentlicht. Nur du kannst ihn nutzen.",
  "bot.sharing.notPublished": "Nicht veröffentlicht.",
  "bot.sharing.whoPublishedTo": "Wem er veröffentlicht wird",
  "bot.sharing.publish": "Veröffentlichen",
  "bot.sharing.publishNote":
    "Veröffentlichen ändert seine Sichtbarkeit nicht. Die Veröffentlichung kannst du jederzeit zurückziehen.",
  "bot.sharing.audience": "Zielgruppe",
  "bot.sharing.notPublishedSummary": "Nicht veröffentlicht",
  "bot.sharing.theWholeTeam": "Das ganze Team",
  "bot.sharing.specificPeople": "Bestimmte Personen oder Gruppen",
  "bot.sharing.peopleCount": {
    one: "{count} Person",
    other: "{count} Personen",
  },
  "bot.sharing.groupCount": {
    one: "{count} Gruppe",
    other: "{count} Gruppen",
  },
  "bot.sharing.assignToGroups": "Gruppen zuweisen",
  "bot.sharing.assignDescription":
    "Hält diesen Assistenten oben in der Assistentenliste jedes Mitglieds der Gruppe. Mit * gilt es für das ganze Team.",
  "bot.sharing.publishedTo": "Veröffentlicht für",
  "bot.sharing.peopleByEmail": "Personen, per E-Mail",
  "bot.sharing.commaSeparated": "Durch Kommas getrennt",
  "bot.sharing.groups": "Gruppen",
  "bot.sharing.update": "Aktualisieren",
  "bot.sharing.publishToTeam": "Ans Team veröffentlichen",
  "bot.sharing.assignNamed": "{name} einer Gruppe zuweisen",
  "bot.sharing.assignNote":
    "Er ist oben in der Assistentenliste jedes Mitglieds angeheftet.",
  "bot.sharing.groupOrStar": "Gruppe oder *",
  "bot.sharing.wholeTeamPlaceholder": "* für das ganze Team",
  "bot.sharing.assign": "Zuweisen",
  "bot.sharing.removeNamed": "{name} entfernen",
  "bot.sharing.wholeTeam": "Ganzes Team",
  "bot.sharing.notAssigned": "Keiner Gruppe zugewiesen.",
  "bot.sharing.assignRow": "Einer Gruppe zuweisen",
  "bot.page.accessPurpose":
    "Die Fähigkeiten, Apps und anderen Assistenten, die dieser Assistent nutzen kann.",
  "bot.page.approvalsPurpose":
    "Was dieser Assistent tun darf, ohne dich vorher zu fragen.",
  "bot.page.memoryPurpose":
    "Die Apps, aus denen dieser Assistent lernt, und die Recherche, die er im Hintergrund für dich macht.",
  "bot.page.memoryPointer":
    "Was deine Assistenten sich über dich merken, steht unter",
  "bot.page.reachPurpose":
    "Setze eine Unterhaltung mit diesem Assistenten in Slack, Microsoft Teams oder per SMS fort.",
  "bot.page.responsibilitiesPurpose":
    "Laufende Ziele, an denen dieser Assistent für dich arbeitet. Sieh, was jeden Durchgang angestoßen hat und was er gefunden hat.",
  "bot.page.routinesPurpose":
    "Was dieser Assistent für dich nach einem Zeitplan tut. Schalte eine aus, starte sie jetzt oder lösche sie.",
  "bot.page.setupPurpose":
    "Wer dieser Assistent ist, wer ihn finden kann und wo er läuft.",
  "bot.page.sharingPurpose":
    "Wer sonst diesen Assistenten nutzen kann. Die Unterhaltungen jeder Person mit ihm sind privat.",
  // The Bot sub-pages' contents (D181 stage 2e): memory sources, suggestions, reaching you, responsibilities
  // and routines, the summaries of lib/agents/bot-summaries.ts and the time phrases of lib/relative-time.ts.
  // Shared words reuse their existing keys (`botPage.fallbackTitle` is "Bot"); `bot.choose` is "Choose a Bot".
  "bot.choose": "Wähle einen Assistenten",
  "memory.addSource": "Quelle hinzufügen",
  "memory.title": "App-Quellen",
  "memory.description":
    "Hier erscheinen die Apps, die du verbunden hast und die dieser Assistent lesen kann; du kannst weitere hinzufügen. Quellen werden alle 15 Minuten aktualisiert. Nur dieser Assistent sieht, was sie enthalten.",
  "memory.empty":
    "Noch keine Quellen. Füge eine mit „Quelle hinzufügen“ hinzu.",
  "memory.upToDate": "Auf dem neuesten Stand",
  "memory.off": "Ausgeschaltet",
  "memory.lastRead": "Zuletzt gelesen {when}",
  "memory.syncNow": "Jetzt synchronisieren",
  "memory.readNamed": "{name} lesen",
  "memory.addTitle": "Eine Quelle hinzufügen",
  "memory.addDescription":
    "{product} liest sie jetzt und danach alle 15 Minuten, solange sie aktiv ist.",
  "memory.enterNumber": "Gib eine Zahl für {name} ein.",
  "memory.cantShow":
    "Diese hat Einstellungen, die {product} nicht anzeigen kann. Wähle eine andere.",
  "memory.checkSettings": "Prüfe die Einstellungen der Quelle.",
  "memory.whatToRead": "Was gelesen werden soll",
  "memory.chooseWhat": "Wähle, was gelesen werden soll",
  "memory.sourceName": "Name der Quelle",
  "memory.chooseValue": "Wähle einen Wert",
  "memory.reading": "Quelle wird gelesen…",
  "memory.addAndSync": "Quelle hinzufügen und synchronisieren",
  "suggestions.everyHour": "Jede Stunde",
  "suggestions.every4Hours": "Alle 4 Stunden",
  "suggestions.twiceDay": "Zweimal am Tag",
  "suggestions.onceDay": "Einmal am Tag",
  "suggestions.everyMinutes": {
    one: "Alle {count} Minute",
    other: "Alle {count} Minuten",
  },
  "suggestions.yourBot": "Dein Assistent",
  "suggestions.title": "Vorgeschlagene nächste Schritte",
  "suggestions.from": "Von {app}",
  "suggestions.connectedApp": "eine verbundene App",
  "suggestions.openRecord": "Eintrag öffnen",
  "suggestions.startTask": "Als Aufgabe starten",
  "suggestions.empty":
    "Im Moment gibt es keine Vorschläge. Assistenten mit eingeschalteter Hintergrundrecherche schlagen hier nächste Schritte vor.",
  "suggestions.turnOnResearch": "Recherche einschalten",
  "suggestions.researchDescription":
    "Aus, bis du sie für diesen Assistenten einschaltest, es sei denn, dein Administrator hat sie für alle eingeschaltet. Wenn sie an ist, geht sie alle vier Stunden die Apps durch, die sie schon lesen kann, erstellt Erinnerungen, die du prüfen kannst, und schlägt nächste Schritte vor. Sie kann nur lesen: Sie kann keine Nachrichten senden, nichts in einer App ändern und keinen Browser und keinen Computer benutzen. Schaltest du sie aus oder entfernst sie, bleibt es dabei.",
  "suggestions.researchTitle": "Hintergrundrecherche",
  "suggestions.researchOff": "Die Hintergrundrecherche ist ausgeschaltet.",
  "suggestions.turnOnDialog": "Hintergrundrecherche einschalten",
  "suggestions.turnOnDescription":
    "Sie liest nach einem Zeitplan und liefert ihre Vorschläge in einem Kanal ab, in dem sie ist.",
  "suggestions.deliverTo": "Vorschläge zustellen an",
  "suggestions.chooseChannel": "Wähle einen Kanal",
  "suggestions.howOften": "Wie oft",
  "suggestions.focus": "Wonach suchen (optional)",
  "suggestions.off": "Aus",
  "suggestions.researchingNow": "Recherchiert gerade",
  "suggestions.lastRan": "Zuletzt ausgeführt {when}",
  "suggestions.turnOff": "Ausschalten",
  "reaching.linkSlack": "Slack verknüpfen",
  "reaching.linkTeams": "Microsoft Teams verknüpfen",
  "reaching.connectPhone": "Telefon verbinden",
  "reaching.sumSlack": "Eine Unterhaltung von Slack aus fortsetzen.",
  "reaching.sumTeams": "Eine Unterhaltung von Microsoft Teams aus fortsetzen.",
  "reaching.sumSms": "Eine Unterhaltung per SMS fortsetzen.",
  "reaching.codeOnWay":
    "Ein Bestätigungscode ist unterwegs. Gib ihn ein, um fertig zu werden.",
  "reaching.linkReady":
    "Dein Verknüpfungscode ist bereit zum Senden. Öffne dies, um ihn noch einmal zu sehen.",
  "reaching.smsNotSet":
    "SMS sind noch nicht eingerichtet. Ein Administrator muss sie zuerst einschalten.",
  "reaching.notSet":
    "Noch nicht eingerichtet. Ein Administrator muss zuerst Slack und Teams einschalten.",
  "reaching.pointerBefore":
    "Deine Geräte, die letzten Zustellungen und wohin jede Art von Neuigkeit geht, findest du in",
  "reaching.connected": "Verbundene Ziele",
  "reaching.noDestinations": "Keine Ziele verbunden.",
  "reaching.optedOut":
    "Du hast STOP per SMS gesendet. Sende START, um fortzufahren.",
  "reaching.disconnect": "Trennen",
  "reaching.channelNote":
    "In einem Slack- oder Teams-Kanal, den andere lesen können, antwortet dir der Assistent in einer Direktnachricht.",
  "reaching.connectTitle": "Eine Unterhaltung verbinden",
  "reaching.oneAtATime":
    "Jedes Konto und jede Telefonnummer funktioniert mit jeweils einer Unterhaltung. Wenn du es hier verknüpfst, wird es von der Unterhaltung gelöst, mit der es jetzt verknüpft ist.",
  "reaching.conversation": "Unterhaltung",
  "reaching.chooseConversation": "Wähle eine Unterhaltung",
  "reaching.loadMore": "Weitere Unterhaltungen laden",
  "reaching.phoneNumber": "Telefonnummer",
  "reaching.sendCode": "Bestätigungscode senden",
  "reaching.verificationCode": "Bestätigungscode",
  "reaching.confirmPhone": "Telefon bestätigen",
  "reaching.linkExpires": {
    one: "Sende diese Nachricht innerhalb von {count} Minute an die {product}-App in {platform}. Sie verknüpft dieses Konto mit dieser Unterhaltung und diesem Assistenten.",
    other:
      "Sende diese Nachricht innerhalb von {count} Minuten an die {product}-App in {platform}. Sie verknüpft dieses Konto mit dieser Unterhaltung und diesem Assistenten.",
  },
  "responsibilities.new": "Neue Verantwortung",
  "responsibilities.title": "Ziele",
  "responsibilities.empty":
    "Noch keine Verantwortungen. Füge eine mit „Neue Verantwortung“ hinzu.",
  "responsibilities.emptyBot":
    "Dieser Assistent hat noch keine Verantwortungen. Füge eine mit „Neue Verantwortung“ hinzu.",
  "routines.skippedQuiet": "Übersprungen: nichts Neues {when}",
  "routines.status.skippedQuiet": "Übersprungen: nichts Neues",
  "routines.skipWhenQuiet.label": "Überspringen, wenn nichts Neues ist",
  "routines.skipWhenQuiet.help":
    "Überspringt einen geplanten Lauf ohne Kosten, wenn seit dem letzten nichts Neues passiert ist. Nicht für Routinen, die deine E-Mails lesen. „Jetzt ausführen“ läuft immer.",
  "routines.skipWhenQuiet.aria":
    "Routine mit dem Zeitplan {schedule} überspringen, wenn nichts Neues ist",
  "routines.neverRun": "Noch nicht gelaufen",
  "routines.running": "Läuft…",
  "routines.missed": "Verpasst {when}",
  "routines.failed": "Fehlgeschlagen {when}",
  "routines.skipped": "Übersprungen {when}",
  "routines.ran": "Ausgeführt {when}",
  "routines.finished": "Beendet {when}",
  "routines.noRuns": "Noch keine Läufe.",
  "routines.runNow": "Jetzt ausführen",
  "routines.triggered": "Ausgelöst",
  "routines.scheduled": "Geplant",
  "routines.sweepChecked":
    "{product} hat sie zuletzt {when} geprüft. Keine davon läuft, bis der Dienst wieder anläuft. Frag einen Administrator, wenn das weiter passiert.",
  "routines.sweepNever":
    "{product} hat noch nicht mit dem Ausführen von Routinen begonnen, deshalb läuft keine davon. Frag einen Administrator, das einzurichten.",
  "routines.notRunning": "Routinen laufen nicht.",
  "routines.loadError":
    "Deine Routinen konnten nicht geladen werden. Lade die Seite neu.",
  "routines.emptyBot":
    "Dieser Assistent hat noch keine Routinen. Frag ihn etwas wie „jeden Werktag um 9, schick mir…“, dann erscheint sie hier.",
  "routines.empty":
    "Noch keine Routinen. Frag einen Assistenten etwas wie „jeden Werktag um 9, schick mir…“, dann erscheint sie hier.",
  "routines.enableAria": "Routine mit dem Zeitplan {schedule} aktivieren",
  "routines.channelGone": "Unterhaltung gelöscht",
  "routines.untitledChannel": "Unterhaltung ohne Titel",
  "routines.due": "Fällig",
  "routines.next": "Nächste: {when}",
  "routines.runNowTitle":
    "Führt sie jetzt wirklich aus. Der Assistent erledigt die Arbeit und schreibt in die Unterhaltung.",
  "routines.pausedTurnOn":
    "Diese Routine ist pausiert. Schalte sie zuerst ein.",
  "routines.runNowAria":
    "Die Routine mit dem Zeitplan {schedule} jetzt ausführen",
  "routines.historyAria":
    "Ausführungsverlauf für die Routine mit dem Zeitplan {schedule}",
  "routines.history": "Verlauf",
  "routines.deleteAria": "Routine mit dem Zeitplan {schedule} löschen",
  "routines.deleteTitle": "„{schedule}“ löschen?",
  "routines.deleteDescription":
    "Diese Routine wird endgültig beendet. Das kannst du nicht rückgängig machen.",
  "routines.week": "Woche",
  "routines.list": "Liste",
  "routines.nextRuns": "Nächste Läufe",
  "routines.viewAria": "Ansehen",
  "summary.nothingGranted": "Nichts freigegeben",
  "summary.skills": {
    one: "{count} Fähigkeit",
    other: "{count} Fähigkeiten",
  },
  "summary.apps": {
    one: "{count} App",
    other: "{count} Apps",
  },
  "summary.everyonePublic": "Alle (öffentlich)",
  "summary.notShared": "Nicht geteilt",
  "summary.specificPeople": "Bestimmte Personen und Gruppen",
  "summary.onlyIn": "Nur in {product}",
  "summary.nothingConnected": "Nichts verbunden",
  "summary.sources": {
    one: "{count} Quelle",
    other: "{count} Quellen",
  },
  "summary.researchOn": "Recherche im Hintergrund an",
  "summary.researchOnAfter": "Recherche im Hintergrund an",
  "time.justNow": "gerade eben",
  "time.minutesAgo": {
    one: "vor {count} Minute",
    other: "vor {count} Minuten",
  },
  "time.hoursAgo": {
    one: "vor {count} Stunde",
    other: "vor {count} Stunden",
  },
  "time.yesterday": "gestern",
  "time.daysAgo": {
    one: "vor {count} Tag",
    other: "vor {count} Tagen",
  },
  "time.weeksAgo": {
    one: "vor {count} Woche",
    other: "vor {count} Wochen",
  },
  "time.recently": "kürzlich",
  // Stage 2f (D181): the approval rules, the responsibility dialog, the routine history, Passwords.
  "approvals.behaviour.allow": "Ohne Nachfrage handeln",
  "approvals.behaviour.preApproved": "Handeln, wenn vorab genehmigt",
  "approvals.behaviour.ask": "Vor dem Handeln fragen",
  "approvals.behaviour.handOff": "An dich übergeben",
  "approvals.host.ask": "Jedes Mal fragen",
  "approvals.host.allow": "Immer erlauben",
  "approvals.host.never": "Nie",
  "approvals.teamRule": "{label} (Teamregel)",
  "approvals.matchOn": "bei {scope}",
  "approvals.matchFor": "für {bot}",
  "approvals.locked": "Gesperrt",
  "approvals.behaviourFor": "Verhalten für {tool}",
  "approvals.formLead":
    "Ein Werkzeug oder eine App und was ein Assistent tut, bevor er sie benutzt.",
  "approvals.formHelp":
    "Mit * passt alles. mcp/gmail/* steht für jedes Gmail-Werkzeug. Ein Ziel *.example.com steht für jede Seite dieser Website.",
  "approvals.field.tool": "Werkzeug oder App",
  "approvals.field.effect": "Art der Aktion",
  "approvals.field.scope": "Ziel",
  "approvals.field.scopeHint":
    "*, eine Website, ein Ordner, der Name eines Assistenten",
  "approvals.field.bot": "Assistent",
  "approvals.field.botHint": "* für jeden Assistenten",
  "approvals.field.behaviour": "Verhalten",
  "approvals.saveRule": "Regel speichern",
  "approvals.addRule": "Regel hinzufügen",
  "approvals.rulesOff":
    "Ein Administrator hat persönliche Regeln ausgeschaltet. Deine bleiben gespeichert, gelten aber nicht.",
  "approvals.bot.lead":
    "Es gilt die strengste passende Regel. Eine „Fragen“-Regel schlägt eine „Erlauben“-Regel. Die Regeln für alle Assistenten stehen in",
  "approvals.bot.settingsLink": "Einstellungen → Genehmigungen",
  "approvals.bot.title": "Regeln",
  "approvals.bot.empty": "Keine Regeln für diesen Assistenten.",
  "approvals.adminLead":
    "Die Teameinstellungen und die Anfragen für geteilte Konten findest du in",
  "approvals.adminLink": "Verwaltung → Genehmigungen",
  "approvals.before.title": "Bevor ein Assistent handelt",
  "approvals.before.askTitle": "Vor Änderungen fragen",
  "approvals.before.askLine":
    "Du prüfst die Änderungen eines Assistenten an Websites, verbundenen Apps und Dateien.",
  "approvals.before.autoTitle": "Automatische Prüfung",
  "approvals.before.autoEnforced": "Ein Administrator verlangt das.",
  "approvals.before.autoLine":
    "Bevor ein Assistent etwas tut, das sich auf deine Konten auswirken oder Informationen teilen könnte, gleicht {product} es mit deiner Anfrage und deinen Regeln ab. Wenn es das nicht entscheiden kann, fragt es dich.",
  "approvals.before.hostTitle": "Befehle auf deinem Computer",
  "approvals.before.hostLimited":
    "Ein Administrator beschränkt das auf „{limit}“.",
  "approvals.before.hostLine":
    "Die {product}-Desktop-App zeigt dir trotzdem jeden Befehl, bevor er ausgeführt wird.",
  "approvals.every.lead":
    "Es gilt die strengste passende Regel. Eine „Fragen“-Regel schlägt eine „Erlauben“-Regel. Teamregeln sind gesperrt. Passwörter und Sicherheitseinstellungen gehen immer an dich, ebenso Zahlungen, es sei denn, du schaltest unten Full access für einen Assistenten ein. Die Regeln für einen einzelnen Assistenten stehen auf",
  "approvals.every.botPage": "der Seite dieses Assistenten",
  "approvals.every.title": "Regeln für jeden Assistenten",
  "approvals.every.empty": "Noch keine Regeln.",
  "approvals.other.lead":
    "Diese passen zu keinem Assistenten, den du öffnen kannst. Sie gelten trotzdem für jeden Assistenten, auf den sie passen. Entferne die, die du nicht willst.",
  "approvals.other.title": "Regeln für andere Assistenten",
  "approvals.page.description":
    "Lege fest, wann deine Assistenten fragen, bevor sie etwas ändern. Die Regeln hier gelten für alle.",
  "approvals.admin.description":
    "Was die Assistenten der Mitglieder fragen müssen, bevor sie handeln, Regeln für alle und Anfragen, geteilte Konten zu nutzen.",
  "approvals.team.title": "Teameinstellungen",
  "approvals.team.enforce": "Automatische Prüfung für alle verlangen",
  "approvals.team.custom": "Mitgliedern persönliche Regeln erlauben",
  "approvals.team.hostTitle":
    "Befehle auf den Computern der Mitglieder, höchstens",
  "approvals.team.hostLine":
    "Die strengere eigene Einstellung eines Mitglieds gilt weiterhin.",
  "approvals.team.rulesLead":
    "Diese gelten für die Assistenten jedes Mitglieds. Mitglieder können sie nicht ändern.",
  "approvals.team.rulesTitle": "Teamregeln",
  "approvals.team.empty": "Keine Teamregeln.",
  "approvals.team.addRule": "Teamregel hinzufügen",
  "approvals.shared.title": "Anfragen für geteilte Konten",
  "approvals.shared.wants": "{bot} möchte das geteilte Konto {account}",
  "approvals.shared.why.refusedCall":
    "Eine Aktion wurde blockiert. Dieser Assistent erreicht mehr Personen als genehmigt.",
  "approvals.shared.why.publish":
    "Sein Besitzer hat erweitert, wer ihn erreichen kann.",
  "approvals.shared.why.trigger":
    "Sein Besitzer hat einen Auslöser hinzugefügt, über den Nachrichten von außen ihn steuern können.",
  "approvals.shared.why.grant": "Er hat die Aktionen der App erhalten.",
  "approvals.shared.now": "Jetzt:",
  "approvals.shared.notApproved": "Nicht genehmigt",
  "approvals.shared.asked": "Angefragt:",
  "approvals.shared.approve": "Genehmigen",
  "approvals.shared.decline": "Ablehnen",
  "tasks.updated": "Aktualisiert {ago}",
  "routines.status.running": "Läuft",
  "routines.status.succeeded": "Erfolgreich",
  "routines.status.failed": "Fehlgeschlagen",
  "routines.status.skipped": "Übersprungen",
  "routines.status.waiting": "Wartet auf dich",
  "routines.status.missed": "Verpasst",
  "routines.history.empty":
    "Noch keine Läufe. Ein Lauf erscheint hier, sobald eine Routine ausgelöst wurde oder nachdem du auf „Jetzt ausführen“ gedrückt hast.",
  "routines.history.aBot": "Ein Assistent",
  "routines.history.latest": {
    one: "Es wird {count} Lauf angezeigt.",
    other: "Es werden die letzten {count} Läufe angezeigt.",
  },
  "routines.history.deleted": "Eine Routine, die inzwischen gelöscht wurde",
  "routines.history.waitingNote":
    "Wartet auf deine Genehmigung. Öffne die Unterhaltung, um zu antworten.",
  "responsibilities.status.completed": "Abgeschlossen",
  "responsibilities.summary.paused":
    "Nichts startet sie, bis du sie wieder fortsetzt.",
  "responsibilities.summary.trigger": "{kind}-Auslöser",
  "responsibilities.summary.starts": "Startet am {starts}",
  "responsibilities.summary.asked": "Läuft, wenn du danach fragst",
  "responsibilities.source.manual": "Manuell",
  "responsibilities.source.schedule": "Zeitplan",
  "responsibilities.source.connector": "Verbundene App",
  "responsibilities.progress": "Fortschritt",
  "responsibilities.lastResult": "Letztes Ergebnis",
  "responsibilities.activeOn": "Seine Ereignisse und Auslöser starten sie.",
  "responsibilities.activeOff": "Pausiert. Seine Auslöser starten sie nicht.",
  "responsibilities.runNowLine":
    "Führt sie jetzt aus, wirklich. Der Assistent erledigt die Arbeit und kann Beiträge veröffentlichen und Aktionen ausführen.",
  "responsibilities.complete": "Abschließen",
  "responsibilities.completeLine":
    "Als erledigt markieren. Danach startet sie nichts mehr.",
  "responsibilities.field.title": "Titel",
  "responsibilities.field.instruction": "Anweisung",
  "responsibilities.field.criteria": "Erfolgskriterien",
  "responsibilities.events": "Ereignisse",
  "responsibilities.saving": "Wird gespeichert…",
  "responsibilities.run.queued": "In der Warteschlange",
  "responsibilities.run.waiting":
    "Wartet auf {kind}. Antworte oben auf der Seite dieses Assistenten oder in der Unterhaltung.",
  "responsibilities.runs": "Läufe",
  "responsibilities.viewRuns": "Läufe ansehen",
  "responsibilities.hideRuns": "Läufe ausblenden",
  "passwords.description":
    "Zugangsdaten, die du gespeichert hast, als du einen Assistenten auf einer Website angemeldet hast. Du bestätigst jede Verwendung, außer du hast eingestellt, dass eine Anmeldung ohne Karte eingegeben wird, und sie werden nicht in Unterhaltungen eingefügt. Ein Passwort wird auf dem Computer des Assistenten eingegeben: Speichere nur Zugangsdaten, die du ihm anvertrauen willst.",
  "passwords.saved": "Gespeicherte Zugangsdaten",
  "passwords.loadError":
    "Deine Passwörter konnten nicht geladen werden. Lade die Seite neu.",
  "passwords.off":
    "Ein Administrator hat gespeicherte Passwörter ausgeschaltet. Deine Zugangsdaten bleiben gespeichert, werden aber nicht angeboten.",
  "passwords.empty":
    "Keine gespeicherten Zugangsdaten. Wähle „In Passwörtern speichern“, wenn du einen Assistenten auf einer Website anmeldest.",
  "passwords.lastUsed": "zuletzt verwendet {date}",
  "passwords.neverUsed": "nie verwendet",
  "passwords.deleteAria": "Zugangsdaten für {origin} löschen",
  "passwords.noCard.open": "Ohne Karte eingeben",
  "passwords.noCard.title": "Diese Anmeldung ohne Karte eingeben",
  "passwords.noCard.body":
    "Nach einer Nachricht, die du im Chat sendest, gibt FreeDuet diese Anmeldedaten bei {origin} ein, wenn das gewählte Mitglied dort angemeldet werden will. Du drückst nichts.",
  "passwords.noCard.cost":
    "Sein Computer wird jetzt zurückgesetzt und dabei von allen Websites abgemeldet. Solange dies an ist, führt er keine Befehle aus und prüft oder rendert keine Seiten. Das gilt für alle, die das Mitglied nutzen, und sie können die Websites nutzen, auf denen es angemeldet bleibt.",
  "passwords.noCard.risk":
    "Das Passwort wird auf dem Computer des Mitglieds eingegeben, auf einer Seite, die das Mitglied gewählt hat. Schalte dies nur für eine Anmeldung ein, die du ihm anvertrauen willst.",
  "passwords.noCard.member": "Mitglied",
  "passwords.noCard.confirm": "Zurücksetzen und einschalten",
  "passwords.noCard.on": "Wird ohne Karte für {member} eingegeben",
  "passwords.noCard.unfinished":
    "Nicht abgeschlossen. {member} führt keine Befehle aus, bis du es erneut versuchst oder ausschaltest.",
  "passwords.noCard.failed":
    "Der letzte Versuch für {member} hat nicht angemeldet, daher wirst du wieder gefragt. Schalte es aus und wieder ein, um es noch einmal zu versuchen.",
  "passwords.noCard.retry": "Erneut versuchen",
  "passwords.noCard.off": "Ausschalten",
  "passwords.noCard.offBody":
    "Der Computer von {member} wird zurückgesetzt und dabei von allen Websites abgemeldet. Danach kann er wieder Befehle ausführen.",
  "passwords.noCard.offConfirm": "Zurücksetzen und ausschalten",
  "passwords.noCard.orphan":
    "Die gespeicherte Anmeldung wurde gelöscht. {member} führt weiterhin keine Befehle aus.",
  "passwords.noCard.loadError":
    "Die Schalter ohne Karte konnten nicht geladen werden.",
  "settings.notificationsPage":
    "Wo dich die Neuigkeiten deiner Assistenten erreichen, wenn du nicht da bist. Wie viel jeder Assistent von sich aus sendet, stellst du auf seiner eigenen Seite ein.",
  "fullaccess.label.noPayments": "Full access ohne Zahlungen",
  "fullaccess.label.full": "Full access",
  "fullaccess.off": "Aus",
  "fullaccess.description":
    "Standardmäßig sicher: Deine Assistenten fragen, bevor sie etwas senden, bezahlen, unterschreiben, buchen oder löschen. Für jeden Assistenten kannst du festlegen, dass er das ohne Nachfrage tun darf.",
  "fullaccess.offTerm": "Aus:",
  "fullaccess.offText":
    "Der Assistent fragt, bevor er etwas sendet, bezahlt, unterschreibt, bucht oder löscht.",
  "fullaccess.noPaymentsTerm": "Full access ohne Zahlungen:",
  "fullaccess.noPaymentsText":
    "Er sendet, unterschreibt, bucht und löscht ohne Nachfrage. Zahlungen und Käufe fragen dich weiterhin.",
  "fullaccess.fullTerm": "Full access:",
  "fullaccess.fullText":
    "Er bezahlt und kauft auch ohne Nachfrage. Für den Betrag gibt es keine Grenze, bis es Ausgabenlimits gibt (geplant für v0.4).",
  "fullaccess.askTitle": "{name} {label} geben?",
  "fullaccess.give": "{label} geben",
  "fullaccess.full.p1":
    "{name} sendet, bezahlt, unterschreibt, bucht und löscht, ohne dich vorher zu fragen. Er kann auf das reagieren, was er liest, etwa eine E-Mail oder eine Webseite. Schalte das also nur ein, wenn du ihm das zutraust.",
  "fullaccess.full.p2":
    "Für den Betrag, den er bezahlen darf, gibt es keine Grenze: Ausgabenlimits gibt es noch nicht (sie sind für v0.4 geplant). Damit Zahlungen und Käufe dich weiterhin fragen, wähle stattdessen Full access ohne Zahlungen.",
  "fullaccess.full.p3":
    "Passwörter und Sicherheitseinstellungen brauchen weiterhin dich. Ist ein automatischer Prüfer eingerichtet, liest er außerdem einmal jeden Befehl und jedes Skript, das das Mitglied auf seinem Computer ausführt, auch wenn du den Prüfer ausgeschaltet hast; ist keiner eingerichtet, wird ein Befehl nicht gelesen. Das gilt für das, worum du in deinen eigenen Chats bittest, nicht für Routinen oder Check-ins. Du kannst es jederzeit ausschalten, und es endet sofort.",
  "fullaccess.noPayments.p1":
    "{name} sendet, unterschreibt, bucht und löscht, ohne dich vorher zu fragen. Zahlungen und Käufe fragen dich weiterhin. Er kann auf das reagieren, was er liest, etwa eine E-Mail oder eine Webseite. Schalte das also nur ein, wenn du ihm das zutraust.",
  "fullaccess.noPayments.p2":
    "Die App erkennt eine Zahlung an ihren eingebauten Prüfungen. Deshalb kann auch eine Nachricht nachfragen, die eine Zahlung nur erwähnt, und eine ungewöhnlich formulierte Zahlung wird vielleicht nicht erkannt. Passwörter und Sicherheitseinstellungen brauchen weiterhin dich. Ist ein automatischer Prüfer eingerichtet, liest er außerdem einmal jeden Befehl und jedes Skript, das das Mitglied auf seinem Computer ausführt, wenn es um ein Passwort, eine Sicherheitseinstellung oder eine so ausgeführte Zahlung geht, auch wenn du den Prüfer ausgeschaltet hast; ist keiner eingerichtet, wird ein Befehl nicht gelesen. Das gilt für das, worum du in deinen eigenen Chats bittest, nicht für Routinen oder Check-ins. Du kannst es jederzeit ausschalten, und es endet sofort.",
  "fullaccess.noBots": "Noch keine Assistenten.",
  "fullaccess.legend": "Zugriff für {name}",
  "fullaccess.radioAria": "{label} für {name}",
  "fullaccess.summary.off":
    "Fragt, bevor er etwas sendet, bezahlt, unterschreibt, bucht oder löscht.",
  "fullaccess.summary.noPayments":
    "Handelt ohne Nachfrage, nur Zahlungen und Käufe fragen dich weiterhin. Seit {since}.",
  "fullaccess.summary.full":
    "Handelt ohne Nachfrage, Zahlungen eingeschlossen, ohne Grenze für den Betrag. Seit {since}.",
  "fullaccess.doneTitle": "Ohne Nachfrage erledigt",
  "fullaccess.doneDescription":
    "Was ein Assistent mit Full access ohne Nachfrage bei dir getan hat, das Neueste zuerst.",
  "fullaccess.nothingYet": "Noch nichts.",
  "fullaccess.all.title": "Automatikmodus",
  "fullaccess.all.description":
    "Setze Full access für alle deine Mitglieder auf einmal, statt einzeln. Das setzt nur die eigene Wahl jedes Mitglieds darunter, und zwar nur für dich. Danach kannst du jedes Mitglied noch ändern.",
  "fullaccess.all.open": "Für alle Mitglieder setzen",
  "fullaccess.all.dialogDescription":
    "Dieselben drei Stufen wie bei einem einzelnen Mitglied. Passwörter und Sicherheitseinstellungen brauchen weiterhin dich, und es gilt nur für das, worum du in deinen eigenen Chats bittest.",
  "fullaccess.all.off": "Aus",
  "fullaccess.all.noPayments": "Automatisch ohne Zahlungen",
  "fullaccess.all.full": "Vollautomatisch",
  "fullaccess.all.offText":
    "Jedes Mitglied fragt jedes Mal wieder nach, bevor es sendet, bezahlt, unterschreibt, bucht oder löscht.",
  "fullaccess.all.noPayments.p1":
    "Jedes Mitglied sendet, unterschreibt, bucht und löscht, ohne dich vorher zu fragen. Zahlungen und Käufe fragen dich weiterhin. Ein Mitglied kann auf das reagieren, was es liest, etwa eine E-Mail oder eine Webseite. Wähle das also nur, wenn du allen Mitgliedern das zutraust.",
  "fullaccess.all.full.p1":
    "Jedes Mitglied sendet, bezahlt, unterschreibt, bucht und löscht, ohne dich vorher zu fragen. Ein Mitglied kann auf das reagieren, was es liest, etwa eine E-Mail oder eine Webseite. Wähle das also nur, wenn du allen Mitgliedern das zutraust.",
  "fullaccess.all.fullWarning": "Warnung: vollautomatisch für alle Mitglieder",
  "fullaccess.all.understood":
    "Ich verstehe, und ich möchte, dass jedes Mitglied ohne Nachfrage handelt, Zahlungen eingeschlossen.",
  "fullaccess.all.later":
    "Ein Mitglied, das du später hinzufügst, startet auf Aus, bis du es einstellst.",
  "fullaccess.all.apply": "Übernehmen: {label}",
  "approvals.audience.owner": "Nur der Eigentümer",
  "approvals.audience.team": "Alle",
  "approvals.audience.outside": ", und Eingaben von außen",
  "approvals.audience.nobody": "Niemand genannt",
  "approvals.audience.groups": {
    one: "Die Gruppe {names}",
    other: "Die Gruppen {names}",
  },
  "approvals.audience.people": {
    one: "{count} Person",
    other: "{count} Personen",
  },
  "approvals.audience.join": "{a} und {b}",
  "approvals.card.waiting": "Wartet auf dein OK",
  "approvals.card.waitingAria": "Wartet auf deine Freigabe",
  "approvals.card.needsYou": "Du bist gefragt: {title}",
  "approvals.card.handedToYou": "An dich übergeben: {reason}",
  "approvals.card.refuse": "Ablehnen",
  "approvals.card.allowOnce": "Einmal erlauben",
  "approvals.card.alwaysAllow": "Immer erlauben",
  "approvals.card.dontDoIt": "Nicht ausführen",
  "approvals.card.iDidIt": "Ich habe es selbst erledigt",
  "approvals.card.details": "Details",
  "approvals.card.showLess": "Weniger anzeigen",
  "approvals.card.showAll": "Alle {count} Zeichen anzeigen",
  "approvals.card.receipt.allowOnce": "Von dir einmal erlaubt",
  "approvals.card.receipt.allowAlways": "Immer erlaubt",
  "approvals.card.receipt.deny": "Von dir abgelehnt",
  "approvals.card.receipt.handled": "Du hast es selbst erledigt",
  "approvals.card.outcome.sent": "Gesendet",
  "approvals.card.outcome.done": "Erledigt",
  "approvals.card.outcome.didntWork": "Hat nicht geklappt",
  "approvals.card.outcome.refused": "Abgelehnt",
  "approvals.card.outcome.allowed": "Erlaubt",
  "approvals.view.field.to": "An",
  "approvals.view.field.cc": "Cc",
  "approvals.view.field.bcc": "Bcc",
  "approvals.view.field.subject": "Betreff",
  "approvals.view.field.rule": "Die Regel",
  "approvals.view.field.happens": "Was passiert",
  "approvals.view.field.add": "Hinzufügen",
  "approvals.view.field.remove": "Entfernen",
  "approvals.view.field.messages": "Nachrichten",
  "approvals.view.field.notFound": "Nicht gefunden",
  "approvals.view.unknownSender": "Unbekannter Absender",
  "approvals.view.noSubject": "(kein Betreff)",
  "approvals.view.tool.writeFile": "Datei schreiben",
  "approvals.view.tool.readFile": "Datei lesen",
  "approvals.view.tool.listFiles": "Dateien auflisten",
  "approvals.view.tool.downloadFile": "Datei herunterladen",
  "approvals.view.tool.runCommand": "Befehl ausführen",
  "approvals.view.tool.createRoutine": "Routine anlegen",
  "approvals.view.tool.updateRoutine": "Routine ändern",
  "approvals.view.tool.deleteRoutine": "Routine löschen",
  "approvals.view.tool.createTrigger": "Auslöser anlegen",
  "approvals.view.app.routines": "Routinen",
  "approvals.view.cron.daily": "Jeden Tag um {time}",
  "approvals.view.cron.weekly": "Jeden {day} um {time}",
  "approvals.view.cron.weekdays": "Montag bis Freitag um {time}",
  "approvals.view.routine.instruction": "Anweisung",
  "approvals.view.routine.schedule": "Zeitplan",
  "approvals.view.routine.timezone": "Zeitzone",
  "approvals.view.routine.timezoneUtcDefault": "UTC (keine Zeitzone angegeben)",
  "approvals.view.routine.channel": "Kanal",
  "approvals.view.routine.enabled": "Eingeschaltet",
  "approvals.view.routine.skipWhenQuiet": "Überspringen, wenn nichts Neues ist",
  "approvals.view.routine.kind": "Art",
  "approvals.view.routine.listens": "Reagiert auf",
  "approvals.view.routine.field": "Feld",
  "approvals.view.routine.equals": "Entspricht",
  "approvals.view.routine.repository": "Repository",
  "approvals.view.routine.senders": "Absender",
  "approvals.view.routine.team": "Team",
  "approvals.view.routine.mode": "Modus",
  "approvals.view.routine.channels": "Kanäle",
  "approvals.view.routine.phrases": "Formulierungen",
  "approvals.view.routine.reactions": "Reaktionen",
  "approvals.view.arg.path": "Pfad",
  "approvals.view.arg.contents": "Inhalt",
  "approvals.view.arg.url": "URL",
  "approvals.view.arg.query": "Suche",
  "approvals.view.arg.name": "Name",
  "approvals.view.arg.file": "Datei",
  "approvals.view.arg.folder": "Ordner",
  "approvals.view.arg.command": "Befehl",
  "access.req.title": "Anfragen",
  "access.req.loadError":
    "Die Zugriffsanfragen konnten nicht geladen werden. Lade die Seite neu.",
  "access.req.descApp":
    "Personen, die diese App anfragen. Genehmigen tut sofort, worum sie gebeten haben.",
  "access.req.descAll":
    "Personen, die darum bitten, eine App einzuschalten, einem Assistenten zu geben oder zu verbinden. Genehmigen tut sofort, worum sie gebeten haben.",
  "access.req.aBot": "einen Assistenten",
  "access.req.theBot": "den Assistenten",
  "access.req.somebody": "Jemand",
  "access.req.enable": "{app} für {bot} einschalten",
  "access.req.grantMore": "{bot} mehr von {app} geben: {list}",
  "access.req.grant": "{app} an {bot} geben",
  "access.req.connectShared": "Das gemeinsame {app}-Konto verbinden",
  "access.req.asked": "{who} hat {when}{forBot} gefragt.",
  "access.req.forBot": ", für {bot}",
  "access.req.approving": "Wird genehmigt…",
  "access.req.botPage": "die Seite des Assistenten unter {app}",
  "access.req.toolRead": "{name} (nur lesen)",
  "access.req.toolWrite": "{name} (ändert etwas)",
  "access.req.gives":
    "Genehmigen gibt {bot} genau diese Werkzeuge und sonst nichts: {list}.",
  "access.req.readOnly":
    "Genehmigen gibt {bot} nur die reinen Leseaktionen von {app}. Weitere wählst du unter {page}.",
  "access.req.canSend": {
    one: "{names} kann im Namen der Person senden.",
    other: "{names} können jeweils im Namen der Person senden.",
  },
  "access.req.unreviewed": {
    one: "Keine geprüfte Liste sagt, was {names} in {app} tut, deshalb kann es im Namen der Person senden.",
    other:
      "Keine geprüfte Liste sagt, was {names} in {app} tun, deshalb kann jedes im Namen der Person senden.",
  },
  "access.req.neverGives": {
    one: "Genehmigen gibt nie ein solches Werkzeug: Erlaube es in den Einstellungen unter {page}.",
    other:
      "Genehmigen gibt nie solche Werkzeuge: Erlaube sie in den Einstellungen unter {page}.",
  },
  "access.req.and": "{a} und {b}",
  "passwords.saveTo": "In Passwörtern speichern",
  "passwords.httpsOnly":
    "Gespeicherte Zugangsdaten werden nur auf https-Adressen verwendet, weil bei http andere unterwegs das Passwort lesen können.",
  "passwords.exampleKey":
    "Diese Installation verwendet noch den öffentlichen Beispielschlüssel: Neue Zugangsdaten werden nicht gespeichert, und wer eine Kopie ihrer Datenbank hat, könnte ein gespeichertes Passwort lesen. Um ihn zu ändern, stoppe FreeDuet, führe im Ordner openbot bun scripts/rekey-vault.ts aus und folge den Schritten. Ändere den Schlüssel nicht von Hand: Gespeicherte Zugangsdaten ließen sich dann nicht mehr öffnen.",
  "responsibilities.run.waitKind.approval": "deine Genehmigung",
  "responsibilities.run.waitKind.question": "deine Antwort",
  "responsibilities.run.waitKind.handoff": "deine Übernahme",
  "responsibilities.run.waitKind.signIn": "deine Anmeldung",
  "responsibilities.run.waitKind.other": "dich",
  "responsibilities.new.description":
    "Ein fortlaufendes Ziel. Der Assistent arbeitet in der Unterhaltung daran, die du auswählst.",
  "responsibilities.new.chooseConversation": "Unterhaltung auswählen",
  "responsibilities.new.loadMore": "Weitere Unterhaltungen laden",
  "responsibilities.new.titleExample": "Den Kundenbericht aktuell halten",
  "responsibilities.new.criteriaExample":
    "Der Bericht enthält die Grafik des laufenden Quartals und einen Quellenlink.",
  "responsibilities.new.eventSource": "Ereignisquelle",
  "responsibilities.new.source.none": "Auf Anfrage ausführen",
  "responsibilities.new.githubHelp":
    "Die Ereignisse kommen aus den Repositories, die du in {link} verbunden hast.",
  "responsibilities.new.eventType": "Ereignistyp",
  "responsibilities.new.creating": "Wird erstellt…",
  "responsibilities.new.create": "Verantwortung erstellen",
  "triggers.kind.email": "E-Mail",
  "triggers.help.webhook":
    "Sende per POST JSON an diese URL, mit dem Authorization-Header oder mit Standard-Webhooks-Signatur-Headern. Ein 200 heißt, dass es empfangen wurde, nicht dass der Lauf beendet ist.",
  "triggers.help.github":
    "Setze in den Einstellungen → Webhooks des Repositorys die Payload-URL auf diese URL, den Content-Type auf application/json und das Secret auf den Schlüssel.",
  "triggers.help.linear":
    "In Linear unter Settings → API → Webhooks: Lege die URL fest und füge dann das Signing Secret ein, das Linear hier anzeigt.",
  "triggers.help.sentry":
    "Lege in einer internen Sentry-Integration die Webhook-URL fest und füge dann das Client Secret der Integration hier ein.",
  "triggers.help.pagerduty":
    "In PagerDuty unter Integrations → Generic Webhooks (v3): Lege die URL fest und füge dann das bei der Erstellung angezeigte Secret hier ein.",
  "triggers.help.email":
    "Sende oder leite eine E-Mail an diese Adresse, um einen Lauf zu starten.",
  "triggers.help.slack":
    "Startet bei Slack-Ereignissen, die dieser Assistent empfängt. Nachrichten, die vor dem Hinzufügen des Auslösers gesendet wurden, werden ignoriert.",
  "triggers.slack.mention": "Der Assistent wird erwähnt",
  "triggers.slack.phrase": "Eine Nachricht enthält eine Wendung",
  "triggers.slack.reaction": "Eine Reaktion wird hinzugefügt",
  "triggers.slack.message": "Jede Nachricht",
  "triggers.f.inChannels": "in {channels}",
  "triggers.f.everyChannel": "in jedem Kanal, in dem der Assistent ist",
  "triggers.f.mention": "wenn der Assistent erwähnt wird",
  "triggers.f.anyMessage": "bei jeder Nachricht",
  "triggers.f.phrases": "bei Nachrichten mit {phrases}",
  "triggers.f.or": " oder ",
  "triggers.f.reactions": "bei Reaktionen",
  "triggers.f.slack": "{what} {where} (Workspace {team})",
  "triggers.f.events": "Ereignisse {types}",
  "triggers.f.everyEvent": "jedes Ereignis",
  "triggers.f.where": "wenn {path} = {equals}",
  "triggers.f.from": "von {from}",
  "triggers.f.fromSenders": "von {senders} (authentifiziert)",
  "triggers.title": "Auslöser",
  "triggers.add": "Auslöser hinzufügen",
  "triggers.notActive.paused":
    "Diese Verantwortung ist pausiert. Ihre Auslöser starten sie nicht.",
  "triggers.notActive.completed":
    "Diese Verantwortung ist abgeschlossen. Ihre Auslöser starten sie nicht.",
  "triggers.none":
    "Keine Auslöser. Sie läuft, wenn du auf Jetzt ausführen drückst, oder bei den Ereignissen oben.",
  "triggers.removeForGood": "Endgültig entfernen",
  "triggers.keep": "Behalten",
  "triggers.runOnAria": "Bei diesem {kind}-Auslöser ausführen",
  "triggers.postTo": "POST an",
  "triggers.copyUrl": "URL kopieren",
  "triggers.copyAddress": "Adresse kopieren",
  "triggers.emailOff":
    "E-Mail ist in {product} noch nicht eingerichtet, deshalb kann diese Adresse keine Post empfangen. Ein Administrator muss sie einschalten.",
  "triggers.key": "Schlüssel",
  "triggers.copyKey": "Schlüssel kopieren",
  "triggers.copyHeader": "Header kopieren",
  "triggers.showKey": "Schlüssel anzeigen",
  "triggers.replaceKey": "Schlüssel ersetzen",
  "triggers.secretSaved": "Signing Secret gespeichert",
  "triggers.secretWaiting": "Warten auf das Signing Secret",
  "triggers.secret": "Signing Secret",
  "triggers.pasteNew": "Neues Secret einfügen, um es zu ersetzen",
  "triggers.paste": "Signing Secret einfügen",
  "triggers.saveSecret": "Secret speichern",
  "triggers.addDescription":
    "Etwas außerhalb von {product}, das diese Verantwortung startet.",
  "triggers.slackTeam": "Slack-Team-ID",
  "triggers.fireOn": "Auslösen bei",
  "triggers.phrases": "Wendungen (durch Komma getrennt)",
  "triggers.reactions": "Reaktionen (leer: alle)",
  "triggers.channelIds": "Kanal-IDs (leer: alle, in denen der Assistent ist)",
  "triggers.eventTypes": "Ereignistypen",
  "triggers.onlyWhen": "Nur wenn das Feld",
  "triggers.equals": "gleich",
  "triggers.repository": "Repository (optional)",
  "triggers.senders": "Erlaubte Absender (leer: niemand)",
  "triggers.secretLater": "Signing Secret (kann später hinzugefügt werden)",
  "triggers.adding": "Wird hinzugefügt…",
  "triggers.addKind": "{kind}-Auslöser hinzufügen",
  "triggers.example.webhook": "deploy.finished (leer: alle)",
  "routines.cal.intro":
    "Die nächsten {days} Tage, für die eingeschalteten Routinen. Die Zeiten gelten in deiner Zeitzone.",
  "routines.cal.none": "Noch keine Routinen, also ist nichts geplant.",
  "routines.cal.noneOn":
    "Keine dieser Routinen ist eingeschaltet, deshalb läuft keine.",
  "routines.cal.nothing": "In den nächsten {days} Tagen ist nichts geplant.",
  "routines.cal.truncated":
    "Es sind nur die ersten {max} Läufe dieser {days} Tage aufgeführt.",
  "routines.cal.paused": {
    one: "{count} Routine pausiert, deshalb hier nicht aufgeführt. Schalte eine ein, um zu sehen, wann sie läuft.",
    other:
      "{count} Routinen pausiert, deshalb hier nicht aufgeführt. Schalte eine ein, um zu sehen, wann sie läuft.",
  },
  "routines.week.nothing": "Für den Rest dieser Woche ist nichts geplant.",
  "routines.week.label": "Diese Woche",
  "routines.week.today": "heute",
  "routines.week.now": "Jetzt, {time}",
  "routines.week.next": "Als Nächstes:",
  "routines.week.nothingElse": "Sonst ist diese Woche nichts geplant.",
  "routines.week.truncated":
    "Es sind nur die ersten Läufe der nächsten Tage aufgeführt, deshalb zeigt eine sehr aktive Routine vielleicht nicht jeden Tag.",
  "routines.week.historyError":
    "Läufe, die schon stattgefunden haben, konnten nicht geladen werden und werden deshalb nicht angezeigt.",
  "routines.week.note":
    "Die Zeiten gelten in deiner Zeitzone. Eine Routine, die öfter als stündlich läuft, erscheint als ein Block für den Tag.",
  "routines.week.summary": "{count} Läufe, etwa alle {minutes} Min.",
  "routines.week.gone": "{label}, Unterhaltung gelöscht",
  "routines.card.label": "Routine",
  "routines.card.cancelled": "Routine abgebrochen",
  "routines.card.readError": "Diese Routine konnte nicht gelesen werden.",
  "routines.card.reading": "Diese Routine wird gelesen…",
  "routines.card.gone": "Diese Routine gibt es nicht mehr",
  "routines.card.cannotSend":
    "Diese Unterhaltung kann gerade keine Nachricht annehmen. Schreibe die Änderung unten ins Nachrichtenfeld.",
  "routines.card.confirm": "Diese Routine abbrechen?",
  "routines.card.yes": "Ja, abbrechen",
  "routines.card.no": "Nein, behalten",
  "routines.card.pause": "Pausieren",
  "routines.card.resume": "Fortsetzen",
  "routines.card.edit": "Bearbeiten",
  "routines.card.whatChange": "Was soll sich ändern?",
  "routines.card.send": "Änderung senden",
  "routines.card.writeBelow":
    "Schreibe die Änderung unten ins Nachrichtenfeld.",
  "routines.card.close": "Schließen",
  "admin.boundaries.title": "Grenzen",
  "admin.boundaries.descLead":
    "Was ein Assistent mit seinem Computer tun darf und was nicht. Jede Aktion wird geprüft, bevor sie passiert. Ablehnungen erscheinen im",
  "admin.boundaries.descAudit": "Audit",
  "admin.boundaries.descTail": "zusammen mit der Regel, die sie abgelehnt hat.",
  "admin.boundaries.whenTitle": "Wenn eine Regel zutrifft",
  "admin.boundaries.whenDesc":
    "Die Aktion stoppen, oder sie aufzeichnen und durchlassen. Mit dem Aufzeichnen kannst du eine Regel an echter Aktivität ausprobieren, bevor sie irgendetwas ablehnt.",
  "admin.boundaries.modeEnforce": "Die Aktion stoppen",
  "admin.boundaries.modeRecord": "Aufzeichnen und erlauben",
  "admin.boundaries.modeEnforceNote":
    "Der Assistent wird gestoppt und erfährt, welche Regel ihn abgelehnt hat.",
  "admin.boundaries.modeRecordNote":
    "Nichts wird gestoppt. Jeder Treffer wird aufgezeichnet, als wäre er abgelehnt worden.",
  "admin.boundaries.neverTitle": "Assistenten dürfen nie",
  "admin.boundaries.neverLead":
    "Wird zuerst geprüft. Ein Treffer stoppt die Aktion, und der Assistent erfährt, welche Regel ihn abgelehnt hat. Die Regeln sind in CEL. Sie können prüfen:",
  "admin.boundaries.neverMid1": ", das Element, die gedrückte",
  "admin.boundaries.neverMid2": ", die Datei, den ausgeführten",
  "admin.boundaries.neverMid3": "sowie",
  "admin.boundaries.neverMid4": "für externe Werkzeuge.",
  "admin.boundaries.neverMid5": "sagt, was den Lauf gestartet hat:",
  "admin.boundaries.neverTail":
    "Ein geplanter Lauf handelt als sein Eigentümer, deshalb kann",
  "admin.boundaries.neverTail2":
    "allein das nicht verraten. Eine Regel, die sich nicht auswerten lässt, zählt als Treffer. Ein Tippfehler lässt nie eine Aktion durch.",
  "admin.boundaries.or": "oder",
  "admin.boundaries.noRules":
    "Keine Regeln. Jede Aktion ist erlaubt und wird aufgezeichnet.",
  "admin.boundaries.remove": "Entfernen",
  "admin.boundaries.ruleLabel": "Eine Regel, in CEL geschrieben",
  "admin.boundaries.testing": "Wird getestet…",
  "admin.boundaries.testFirst": "Erst testen",
  "admin.boundaries.addRule": "Regel hinzufügen",
  "admin.boundaries.preset.form": "Nie ein Formular absenden",
  "admin.boundaries.preset.formCost":
    "Hindert den Assistenten auch daran, anderswo die Eingabetaste zu drücken. Ein Formular kann sich mit der Eingabetaste in jedem Feld absenden. Nicht erfasst ist die Auswahl in einem Menü oder Datumsfeld, deren Änderung ein Formular von selbst absenden kann.",
  "admin.boundaries.preset.password": "Nie in ein Passwortfeld tippen",
  "admin.boundaries.preset.passwordCost":
    "Ein Passwortfeld mit anderer Beschriftung ist nicht erfasst. Die Regel greift auf die Beschriftung.",
  "admin.boundaries.preset.social": "Soziale Medien meiden",
  "admin.boundaries.preset.socialCost":
    "Nur diese beiden Hosts. Ein Link, der von anderswo dorthin weiterleitet, ist erlaubt.",
  "admin.boundaries.otherwiseTitle": "Sonst dürfen sie",
  "admin.boundaries.otherwiseDesc":
    "Gilt für alles, was die Liste oben nicht erfasst hat. Eine leere Liste erlaubt hier nichts, und jede Aktion wird abgelehnt.",
  "admin.boundaries.allowAll": "true, alles, was oben nicht abgelehnt wird",
  "admin.boundaries.saved":
    "Gespeichert. Gilt für die nächste Aktion jedes Assistenten.",
  "admin.boundaries.footer":
    "Änderungen gelten für die nächste Aktion jedes Assistenten. Sie bleiben nach einem Neustart erhalten.",
  "admin.boundaries.dry.none":
    "Es gibt noch keine aufgezeichneten Computeraktionen zum Testen. Die Regel ist gültig. Was sie trifft, siehst du, sobald Assistenten gehandelt haben.",
  "admin.boundaries.dry.zero":
    "An den letzten {scanned} aufgezeichneten Aktionen getestet. Diese Regel hätte keine abgelehnt. Sie kann künftige trotzdem treffen.",
  "admin.boundaries.dry.some":
    "An den letzten {scanned} aufgezeichneten Aktionen getestet. Diese Regel hätte {refused} abgelehnt.",
  "admin.boundaries.dry.wouldRefuse": "Würde ablehnen",
  "admin.boundaries.dry.wouldAllow": "Würde jetzt erlauben",
  "admin.boundaries.dry.on": "auf „{name}“",
  "admin.boundaries.dry.running": "führt aus",
  "admin.boundaries.dry.touching": "berührt {file}",
  "admin.boundaries.dry.first":
    "Gezeigt werden die ersten {shown}. Die Zahl oben umfasst alles Geprüfte.",
  "admin.people.title": "Personen",
  "admin.people.desc":
    "Alle, die sich angemeldet haben. Admins können diese Bildschirme öffnen. Alle anderen sprechen mit Assistenten.",
  "admin.people.whoTitle": "Wer hier ist",
  "admin.people.whoDesc":
    "Adressen in INITIAL_ADMIN_EMAILS sind immer Admins. Du kannst sie hier nicht ändern.",
  "admin.people.stopped": {
    one: "{count} Computer gestoppt",
    other: "{count} Computer gestoppt",
  },
  "admin.people.stoppedFailed": ". {failed} konnten nicht gestoppt werden",
  "admin.people.disksKept": ". Ihre Festplatten bleiben erhalten.",
  "admin.people.searchLabel": "Personen suchen",
  "admin.people.searchPlaceholder": "Nach Name oder Adresse suchen",
  "admin.people.loadError":
    "Personen konnten nicht geladen werden. Lade die Seite neu.",
  "admin.people.noMatch": "Niemand passt zu „{query}“.",
  "admin.people.nobody":
    "Noch hat sich niemand angemeldet. Personen erscheinen hier, sobald sie es tun.",
  "admin.people.lastSignedIn": "zuletzt angemeldet {date}",
  "admin.people.neverSignedIn": "nie angemeldet",
  "admin.people.noProvider": "kein Anbieter",
  "admin.people.accessRemoved": "Zugriff entzogen",
  "admin.people.adminByConfig": "Admin laut Konfiguration",
  "admin.people.stopComputers": "Computer stoppen",
  "admin.people.restore": "Wiederherstellen",
  "admin.people.remove": "Entfernen",
  "admin.people.adminSwitch": "Admin: {email}",
  "admin.people.loading": "Wird geladen…",
  "admin.people.showMore": "Mehr anzeigen",
  "admin.boundaries.and": "und",
  "admin.credentials.title": "Zugangsdaten",
  "admin.credentials.add": "Zugangsdaten hinzufügen",
  "admin.credentials.desc":
    "Schlüssel und Tokens für diese Installation. {product} zeigt ein Geheimnis nie wieder an, sobald es gespeichert ist.",
  "admin.credentials.dialogDesc":
    "Für diese Installation gespeichert. Das Geheimnis siehst du nicht noch einmal.",
  "admin.credentials.type": "Typ",
  "admin.credentials.model": "Modell",
  "admin.credentials.connector": "Konnektor",
  "admin.credentials.provider": "Anbieter",
  "admin.credentials.keyId": "Schlüssel-ID",
  "admin.credentials.secret": "Geheimnis",
  "admin.credentials.replaces":
    "Für diesen Schlüssel gibt es schon aktive Zugangsdaten. Beim Speichern werden sie ersetzt und die alten widerrufen.",
  "admin.credentials.saveError":
    "Die Zugangsdaten konnten nicht gespeichert werden. Versuch es erneut.",
  "admin.credentials.cancel": "Abbrechen",
  "admin.credentials.saving": "Wird gespeichert…",
  "admin.credentials.save": "Zugangsdaten speichern",
  "admin.credentials.savedTitle": "Gespeicherte Zugangsdaten",
  "admin.credentials.loadError":
    "Zugangsdaten konnten nicht geladen werden. Lade die Seite neu.",
  "admin.credentials.empty":
    "Noch keine Zugangsdaten. Füge welche mit „Zugangsdaten hinzufügen“ hinzu.",
  "admin.credentials.revoked": "widerrufen",
  "admin.credentials.active": "aktiv",
  "admin.credentials.revoke": "Widerrufen",
  "admin.idp.title": "Identitätsanbieter",
  "admin.idp.add": "Anbieter hinzufügen",
  "admin.idp.desc":
    "Der SAML- oder OpenID-Connect-Anbieter deines Unternehmens. Die Leute melden sich mit ihrer E-Mail-Adresse an, und deren Domain bestimmt den Anbieter.",
  "admin.idp.registeredTitle": "Registriert",
  "admin.idp.registeredDesc":
    "Google, Microsoft und Okta werden in der Umgebung eingestellt. Sie erscheinen hier nicht.",
  "admin.idp.loadError":
    "Identitätsanbieter konnten nicht geladen werden. Lade die Seite neu.",
  "admin.idp.empty":
    "Noch keine Identitätsanbieter. Füge einen mit den Metadaten deines Identitätsteams hinzu.",
  "admin.idp.remove": "Entfernen",
  "admin.idp.dialogTitle": "Identitätsanbieter hinzufügen",
  "admin.idp.name": "Name",
  "admin.idp.domain": "E-Mail-Domain",
  "admin.idp.domainNote":
    "Alle mit einer Adresse in dieser Domain melden sich hier an. Mehrere trennst du mit Kommas.",
  "admin.idp.issuer": "Aussteller",
  "admin.idp.signOnUrl": "Anmelde-URL",
  "admin.idp.metadata": "Metadaten-XML",
  "admin.idp.metadataNote":
    "Die Datei von deinem Identitätsteam. Sie enthält das Signaturzertifikat.",
  "admin.idp.clientId": "Client-ID",
  "admin.idp.clientSecret": "Client-Geheimnis",
  "admin.idp.cancel": "Abbrechen",
  "admin.idp.adding": "Wird hinzugefügt…",
  "admin.idp.addShort": "Hinzufügen",
  "admin.audit.decision.bot.declined": "Der Assistent hat abgelehnt",
  "admin.audit.decision.agent.stream_stalled":
    "Der Assistent hat nicht mehr geantwortet",
  "admin.audit.decision.computer.policy_loaded": "Grenze beim Start",
  "admin.audit.decision.computer.isolation_loaded": "Isolation beim Start",
  "admin.audit.decision.computer.control_taken":
    "Eine Person hat die Steuerung übernommen",
  "admin.audit.decision.computer.control_released":
    "Die Steuerung ging zurück an den Assistenten",
  "admin.audit.decision.computer.help_requested":
    "Der Assistent hat um Hilfe gebeten",
  "admin.audit.decision.computer.secret_requested":
    "Der Assistent hat nach einem Geheimnis gefragt",
  "admin.audit.decision.computer.secret_supplied":
    "Eine Person hat ein Geheimnis geliefert",
  "admin.audit.decision.computer.reset": "Der Computer wurde zurückgesetzt",
  "admin.audit.decision.computer.updated": "Der Computer wurde aktualisiert",
  "admin.audit.decision.computer.stopped": "Eine Person hat auf Stopp gedrückt",
  "admin.audit.decision.component.granted": "Diesem Assistenten gewährt",
  "admin.audit.decision.component.revoked": "Diesem Assistenten entzogen",
  "admin.audit.decision.component.published":
    "Veröffentlicht. Jeder Assistent kann es nutzen",
  "admin.audit.decision.component.unpublished":
    "Zurückgezogen. Kein Assistent kann es nutzen",
  "admin.audit.decision.component.draft_saved":
    "Entwurf gespeichert, noch nicht veröffentlicht",
  "admin.audit.decision.component.refused": "Abgelehnt",
  "admin.audit.decision.component.function_granted": "Darf dies lesen",
  "admin.audit.decision.component.function_revoked":
    "Darf dies nicht mehr lesen",
  "admin.audit.decision.component.function_called": "Echte Daten gelesen",
  "admin.audit.decision.component.function_refused": "Abgelehnt",
  "admin.audit.decision.component.function_failed":
    "Konnte nicht gelesen werden",
  "admin.audit.decision.mcp.tools_discovered":
    "Werkzeuge für einen Lauf angeboten",
  "admin.audit.decision.mcp.call_succeeded":
    "Im Namen dieses Assistenten aufgerufen",
  "admin.audit.decision.mcp.call_rejected": "Blockiert",
  "admin.audit.decision.mcp.call_failed": "Der Server hat nicht geantwortet",
  "admin.audit.decision.mcp.callback_refused":
    "Konnte nicht bestätigen, welcher Assistent es war",
  "admin.audit.decision.configuration.changed": "Konfiguration geändert",
  "admin.audit.decision.credential.created": "Zugangsdaten gespeichert",
  "admin.audit.discovery.under-floor":
    "So wenige Werkzeuge, dass alle angeboten wurden",
  "admin.audit.discovery.nothing-declared":
    "Kein Skill nennt eines dieser Werkzeuge",
  "admin.audit.discovery.unavailable":
    "Auswahl nicht möglich, deshalb wurden alle angeboten",
  "admin.audit.discovery.nothing-chosen":
    "Kein Skill passte, deshalb wurden alle angeboten",
  "admin.audit.discovery.selected": "Vom Skill ausgewählt",
  "admin.audit.title": "Audit",
  "admin.audit.desc":
    "Jede Aktion, die ein Assistent ausgeführt hat, und jede, die die Richtlinie dieser Installation abgelehnt hat.",
  "admin.audit.export": "CSV exportieren",
  "admin.audit.exporting": "Wird exportiert…",
  "admin.audit.refresh": "Aktualisieren",
  "admin.audit.exportFailed":
    "Die Audit-Ereignisse konnten nicht exportiert werden. Versuch es erneut.",
  "admin.audit.filter.all": "Alles",
  "admin.audit.filter.computer": "Computeraktionen",
  "admin.audit.filter.blocked": "Blockiert",
  "admin.audit.filter.didNot": "Nicht geschehen",
  "admin.audit.filter.nobody": "Niemand schaut zu",
  "admin.audit.capped":
    "Die Datei enthält die neuesten {count} Ereignisse, nicht alle. Grenze den Filter oder die Daten ein, um den Rest zu exportieren.",
  "admin.audit.loadError":
    "Das Audit-Protokoll konnte nicht geladen werden. Lade die Seite neu.",
  "admin.audit.empty": "Noch keine Ereignisse passen zu diesem Filter.",
  "admin.audit.col.when": "Wann",
  "admin.audit.col.what": "Was",
  "admin.audit.col.on": "Auf",
  "admin.audit.col.bot": "Assistent",
  "admin.audit.col.startedBy": "Gestartet von",
  "admin.audit.col.decision": "Entscheidung",
  "admin.audit.by.routine": "Eine Routine",
  "admin.audit.by.handedOnBy": "Weitergegeben von {name}",
  "admin.audit.by.handedOn": "Weitergegeben",
  "admin.audit.by.memory": "Eine Gedächtnisquelle",
  "admin.audit.by.responsibility": "Eine Zuständigkeit",
  "admin.audit.by.deployment": "Diese Installation",
  "admin.audit.by.remote":
    "Ein Browser, der nicht mit dem Computer gekoppelt ist",
  "admin.audit.by.person": "Eine Person",
  "admin.audit.routed.mention": "Die Person hat diesen Assistenten gewählt",
  "admin.audit.routed.default": "An den Standard-Assistenten geschickt",
  "admin.audit.routed.meant":
    "An den Assistenten geschickt, für den es gedacht war",
  "admin.audit.toolsOf": "{offered} von {granted} Werkzeugen",
  "admin.audit.blocked": "Blockiert",
  "admin.audit.didNot": "Nicht geschehen",
  "admin.audit.uncertain": "Ergebnis unklar",
  "admin.audit.allowed": "Erlaubt",
  "admin.audit.reportedByBot": ", vom Assistenten selbst gemeldet",
  "admin.audit.dryRun": "Probelauf: aufgezeichnet, nicht durchgesetzt",
  "admin.nav.back": "Zurück zur App",
  "admin.nav.overview": "Übersicht",
  "admin.nav.reach": "Was Assistenten erreichen können",
  "admin.nav.do": "Was Assistenten tun können",
  "admin.nav.in": "Wer hineinkommt",
  "admin.nav.happened": "Was passiert ist",
  "admin.nav.credentials": "Zugangsdaten",
  "admin.nav.boundaries": "Grenzen",
  "admin.nav.approvals": "Genehmigungen",
  "admin.nav.computers": "Computer",
  "admin.nav.plugins": "Plugins",
  "admin.nav.skills": "Skills",
  "admin.nav.learning": "Automatisches Lernen",
  "admin.nav.components": "UI-Komponenten",
  "admin.nav.playground": "Playground",
  "admin.nav.people": "Personen",
  "admin.nav.idp": "Identitätsanbieter",
  "admin.nav.audit": "Audit",
  "admin.enterprise.mode.allow_all": "Gesamten Netzwerkzugriff erlauben",
  "admin.enterprise.mode.defaults_plus_allowlist":
    "Standardliste plus Team-Zulassungsliste",
  "admin.enterprise.mode.allowlist_only": "Nur Team-Zulassungsliste",
  "admin.enterprise.noPolicy":
    "Keine Richtlinie. Die Computer der Assistenten erreichen alles, was der Cluster erlaubt",
  "admin.enterprise.locked": " · gesperrt",
  "admin.enterprise.loadError":
    "Die Unternehmenssteuerung konnte nicht geladen werden. Lade die Seite neu.",
  "admin.enterprise.title": "Unternehmenssteuerung",
  "admin.enterprise.description":
    "Was Mitglieder nutzen können, wie die Computer der Assistenten das Netzwerk erreichen und was aufgezeichnet wird. Jede Änderung erscheint im Audit.",
  "admin.enterprise.signin.description":
    "Adressen in {env} können sich immer per Social-Login anmelden, als Notzugang. Jede dieser Anmeldungen erscheint im Audit.",
  "admin.enterprise.signin.title": "Anmeldung",
  "admin.enterprise.sso.title": "SSO verlangen",
  "admin.enterprise.sso.on":
    "Personen können sich nur über einen registrierten SAML- oder OpenID-Connect-Anbieter anmelden.",
  "admin.enterprise.sso.off":
    "Personen können sich auch mit Google, Microsoft oder Okta anmelden.",
  "admin.enterprise.scim.title": "SCIM-Provisionierung",
  "admin.enterprise.scim.on":
    "Basis-URL des Verzeichnisses {url} mit dem Bearer-Token {env}. Beim Deprovisionieren werden Sitzungen beendet, die Adresse gesperrt, die Zugangsdaten der Konnektoren eingezogen und die Computer der Person gestoppt.",
  "admin.enterprise.scim.unsetUrl": "(BETTER_AUTH_URL setzen)",
  "admin.enterprise.scim.off":
    "Aus. Setze {env}, um die Provisionierung von Okta, Entra oder einem anderen Verzeichnis anzunehmen.",
  "admin.enterprise.on": "An",
  "admin.enterprise.off": "Aus",
  "admin.enterprise.cap.description":
    "Jeder Schalter gilt für die gesamte Organisation. Eine Rolle kann ihn überschreiben, und eine Verzeichnisgruppe kann eine Fähigkeit erhalten, die die Organisation ausgeschaltet hat.",
  "admin.enterprise.cap.title": "Fähigkeiten",
  "admin.enterprise.cap.offFor":
    "Für alle aus, außer eine Rolle oder Gruppe schaltet sie ein.",
  "admin.enterprise.over.title": "Überschreibungen für Rollen und Gruppen",
  "admin.enterprise.over.none": "Keine. Alle bekommen die Schalter oben",
  "admin.enterprise.over.set": "{count} gesetzt",
  "admin.enterprise.net.description":
    "Wohin sich die Computer der Assistenten verbinden dürfen. Änderungen erreichen laufende Computer innerhalb von Sekunden, ohne Neustart. Eine Gruppenrichtlinie ersetzt die der Organisation, außer diese ist gesperrt.",
  "admin.enterprise.net.title": "Netzwerk",
  "admin.enterprise.net.org": "Organisation",
  "admin.enterprise.net.group": "Gruppe: {name}",
  "admin.enterprise.net.addGroup": "Gruppenrichtlinie hinzufügen",
  "admin.enterprise.mcp.description":
    "Bei eingeschalteter Zulassungsliste können Assistenten nur Tools auf den hier genehmigten MCP-Servern aufrufen. Aufrufe an jeden anderen Server werden abgelehnt.",
  "admin.enterprise.mcp.title": "MCP-Server",
  "admin.enterprise.mcp.only": "Nur genehmigte Server",
  "admin.enterprise.mcp.approved": "{count} genehmigt",
  "admin.enterprise.mcp.offDesc":
    "Aus. Assistenten können jeden registrierten Server nutzen, auf den sie Zugriff haben.",
  "admin.enterprise.mcp.onlyAria": "Nur genehmigte MCP-Server",
  "admin.enterprise.mcp.approveAria": "{name} genehmigen",
  "admin.enterprise.models.description":
    "Der integrierte Assistent läuft mit {model}. Ein entfernter Assistent wählt selbst, und das Modell, das er meldet, wird aufgezeichnet.",
  "admin.enterprise.models.configured":
    "dem in dieser Installation konfigurierten Modell",
  "admin.enterprise.models.title": "Modelle",
  "admin.enterprise.models.allowlist": "Modell-Zulassungsliste",
  "admin.enterprise.models.allowlistOn":
    "Ein integrierter Assistent mit einem nicht gelisteten Modell wird abgelehnt, bevor er läuft.",
  "admin.enterprise.models.allowlistOff":
    "Aus. Jedes Modell kann verwendet werden.",
  "admin.enterprise.models.allowed": "Erlaubte Modelle",
  "admin.enterprise.models.none": "Keine aufgeführt",
  "admin.enterprise.models.listDesc":
    "Ein Modell pro Zeile, als Anbieter/Modell, zum Beispiel {example}.",
  "admin.enterprise.rec.description":
    "Setze {env}, um Audit-Ereignisse und Aktionen der Assistenten an deinen OpenTelemetry-Collector oder dein SIEM zu streamen. Sie tragen das Tag {tag}.",
  "admin.enterprise.rec.title": "Aufzeichnung und Export",
  "admin.enterprise.rec.action": "Action Recording",
  "admin.enterprise.rec.actionOn":
    "Shell-Befehle, die Assistenten ausführen, werden ohne Geheimnisse aufgezeichnet und {days} Tage aufbewahrt.",
  "admin.enterprise.rec.actionOff": "Aus. Befehle erscheinen nur im Audit.",
  "admin.enterprise.rec.otel": "OpenTelemetry-Export",
  "admin.enterprise.rec.otelOn": "Export über OTLP/HTTP.",
  "admin.enterprise.rec.otelOff":
    "Nicht eingerichtet. Setze {env} auf dem Server.",
  "admin.enterprise.comp.description":
    "Das Stoppen eines Computers beendet die laufenden Assistenten und behält seine Festplatte. Beim nächsten Einsatz bekommt der Assistent einen frischen Computer. Um die Computer einer einzelnen Person zu stoppen, gehe zu Personen.",
  "admin.enterprise.comp.title": "Computer",
  "admin.enterprise.comp.stopInactive": "Inaktive Computer stoppen",
  "admin.enterprise.comp.afterDays": "Nach {days} Tagen ohne Nutzung",
  "admin.enterprise.usage.error":
    "Die Modellnutzung konnte nicht geladen werden. Lade die Seite neu.",
  "admin.enterprise.usage.empty":
    "Keine Läufe von Assistenten in den letzten 30 Tagen.",
  "admin.enterprise.usage.runs": "{runs} Läufe von {people} {who} in 30 Tagen",
  "admin.enterprise.usage.person": "Person",
  "admin.enterprise.usage.people": "Personen",
  "admin.enterprise.usage.refused": " · {count} nicht auf der Zulassungsliste",
  "admin.enterprise.recorded.error":
    "Die aufgezeichneten Aktionen konnten nicht geladen werden. Lade die Seite neu.",
  "admin.enterprise.recorded.empty": "Noch keine Befehle aufgezeichnet.",
  "admin.enterprise.recorded.local": "Rechner des Mitglieds",
  "admin.enterprise.recorded.bot": "Assistent {id}",
  "admin.enterprise.sweep.stopping": "Wird gestoppt…",
  "admin.enterprise.sweep.now": "Inaktive Computer jetzt stoppen",
  "admin.enterprise.sweep.stopped": "{count} gestoppt.",
  "admin.enterprise.ov.admins": "Admins",
  "admin.enterprise.ov.members": "Mitglieder",
  "admin.enterprise.ov.group": "Gruppe: {name}",
  "admin.enterprise.ov.scope": "Geltungsbereich",
  "admin.enterprise.ov.groupNote":
    "Eine Gruppe kann nur etwas hinzufügen. Erlauben gibt ihren Mitgliedern die Fähigkeit, auch wenn die Organisation sie ausgeschaltet hat.",
  "admin.enterprise.ov.roleNote":
    "Die Einstellung einer Rolle ersetzt den Organisationsschalter für alle mit dieser Rolle.",
  "admin.enterprise.ov.forScope": "{title} für {scope}",
  "admin.enterprise.ov.inherit": "Übernehmen",
  "admin.enterprise.ov.grant": "Erlauben",
  "admin.enterprise.netd.org": "Netzwerkrichtlinie der Organisation",
  "admin.enterprise.netd.group": "Netzwerkrichtlinie der Gruppe",
  "admin.enterprise.netd.groupLabel": "Gruppe",
  "admin.enterprise.netd.mode": "Modus",
  "admin.enterprise.netd.allowlist": "Zulassungsliste",
  "admin.enterprise.netd.help":
    "Eine pro Zeile. Eine Domain umfasst ihre Subdomains. *.name umfasst nur Subdomains. Ein IP-Bereich kann Ports auflisten. Standardmäßig gelten {first} und {more} weitere Paket- und Quell-Hosts.",
  "admin.enterprise.netd.lock":
    "Sperren, damit Gruppen diese Richtlinie nicht ersetzen können",
  "admin.enterprise.netd.remove": "Richtlinie entfernen",
  "admin.enterprise.days.label": "Tage ohne Nutzung",
  "admin.enterprise.days.help": "0 schaltet es aus. Wird stündlich geprüft.",
  "admin.plugins.title": "Plugins",
  "admin.plugins.description":
    "Was diese Installation erreichen kann und welche Assistenten es nutzen dürfen. Ein hinzugefügtes Plugin gilt für alle. Auf seiner Seite wählst du, welche Assistenten seine Tools bekommen.",
  "admin.plugins.loadError":
    "Die Plugins konnten nicht geladen werden. Lade die Seite neu.",
  "admin.plugins.connected.description":
    "Für alle hinzugefügt. Öffne eines, um es einzurichten und zu wählen, welche Assistenten seine Tools bekommen.",
  "admin.plugins.connected.title": "Verbunden",
  "admin.plugins.connected.empty":
    "Noch nichts verbunden. Wähle unten eines aus der Liste.",
  "admin.plugins.explore.description":
    "Geprüfte Server aus erster Hand. Öffne einen, um ihn hinzuzufügen.",
  "admin.plugins.explore.title": "Plugins entdecken",
  "admin.plugins.explore.empty": "Jedes Plugin im Katalog ist verbunden.",
  "admin.plugins.notAdded": "Nicht hinzugefügt",
  "admin.plugins.more.title": "Weitere Apps",
  "admin.plugins.sum.notConnected": "Nicht verbunden",
  "admin.plugins.sum.noTools": "Noch keine Tools",
  "admin.plugins.sum.tools": { one: "{count} Tool", other: "{count} Tools" },
  "admin.plugins.sum.toolsNoBots": "{tools} · keine Assistenten",
  "admin.plugins.sum.bots": {
    one: "{count} Assistent",
    other: "{count} Assistenten",
  },
  "admin.plugins.requests": {
    one: "{count} Anfrage",
    other: "{count} Anfragen",
  },
  "admin.plugins.key.grant.none": "Keine Assistenten",
  "admin.plugins.key.grant.one": "1 Assistent",
  "admin.plugins.key.grant.all": "Alle Assistenten",
  "admin.plugins.key.grant.some": "{held} von {total} Assistenten",
  "admin.plugins.key.held.none": "Keine Tools",
  "admin.plugins.key.held.one": "1 Tool",
  "admin.plugins.key.held.all": "Alle Tools",
  "admin.plugins.key.held.some": "{held} von {total} Tools",
  "admin.plugins.key.notApproved": "Nicht genehmigt",
  "admin.plugins.key.unreadableTitle": "Dein Konto",
  "admin.plugins.key.unreadable":
    "Es konnte nicht geladen werden, ob du hier ein Konto verbunden hast. Lade die Seite neu oder prüfe die Protokolle dieser Installation, falls es weiter auftritt.",
  "admin.plugins.key.noConsent":
    "{product} hat keinen Einwilligungslink zurückbekommen, also wurde nichts verbunden. Versuche es erneut oder prüfe die Einrichtung dieses Konnektors, falls es weiter auftritt.",
  "admin.plugins.key.reassurance":
    "Die Einrichtung ist auch ohne sie abgeschlossen, und sie erreicht nur deine Dokumente.",
  "admin.plugins.key.notPlugin.description":
    "Es gibt kein Plugin mit diesem Namen, weder hier noch im Katalog.",
  "admin.plugins.key.notPlugin.title": "Kein Plugin",
  "admin.plugins.key.notPlugin.empty": "Nichts zu konfigurieren.",
  "admin.plugins.key.enable.title": "Für diese Installation aktivieren",
  "admin.plugins.key.enable.on":
    "Assistenten können seine Tools bekommen. Wenn du das ausschaltest, wird es entfernt, und kein Assistent hat mehr Zugriff auf seine Tools.",
  "admin.plugins.key.enable.off":
    "Kein Assistent kann diesen Anbieter erreichen. Schalte es ein, um es einzurichten und Assistenten seine Tools zu geben.",
  "admin.plugins.key.enable.aria": "{title} für diese Installation aktivieren",
  "admin.plugins.key.whose.title": "Wessen Konto",
  "admin.plugins.key.whose.shared": "Ein gemeinsames Konto für alle.",
  "admin.plugins.key.whose.personal": "Jede Person verbindet ihr eigenes.",
  "admin.plugins.key.whose.makePersonal": "Persönlich machen",
  "admin.plugins.key.whose.makeShared": "Gemeinsam machen",
  "admin.plugins.key.conn.oauth":
    "Dieser Anbieter antwortet als die Person, die fragt. Die Installation registriert einen OAuth-Client, und jede Person verbindet ihr eigenes Konto. Ein Assistent sieht nur, was diese Person sehen kann.",
  "admin.plugins.key.conn.secret":
    "Dieser Anbieter antwortet als die Person, die fragt. Jede Person fügt ihr eigenes App-Passwort auf ihrer Seite Verbindungen ein. Hier gibt es nichts zu registrieren, und die Installation speichert kein eigenes Passwort.",
  "admin.plugins.key.conn.builtin":
    "In diese Installation eingebaut. Es gibt keinen Anbieter, den man erreichen müsste, und keine Zugangsdaten, die man aufbewahrt. Ein Aufruf läuft als die Person, die ihn ausgelöst hat.",
  "admin.plugins.key.conn.bearer":
    "Was diese Installation an den Anbieter sendet. Ein einziger Zugangsdatensatz für alle.",
  "admin.plugins.key.conn.title": "Verbindung",
  "admin.plugins.key.builtin.desc":
    "Nichts einzurichten. Diese Tools laufen innerhalb dieser Installation, mit ihren eigenen Daten.",
  "admin.plugins.key.builtin.badge": "Eingebaut",
  "admin.plugins.key.secret.title": "App-Passwort",
  "admin.plugins.key.secret.desc":
    "Jede Person erstellt ihr eigenes bei Google und fügt es auf ihrer Seite Verbindungen ein. Es erreicht das gesamte Postfach, deshalb legen die Tools, die du unten vergibst, fest, was Assistenten tun dürfen.",
  "admin.plugins.key.secret.badge": "Pro Person",
  "admin.plugins.key.reach.title": "So wird es erreicht",
  "admin.plugins.key.token.title": "Zugriffstoken",
  "admin.plugins.key.token.desc":
    "Wird bei jedem Aufruf an diesen Anbieter mitgesendet.",
  "admin.plugins.key.saved": "Gespeichert",
  "admin.plugins.key.notSet": "Nicht gesetzt",
  "admin.plugins.key.client.title": "OAuth-Client",
  "admin.plugins.key.client.selfDesc":
    "Diese Installation registriert sich beim ersten Verbinden selbst beim Anbieter. Es gibt nichts einzufügen.",
  "admin.plugins.key.client.selfBadge": "Selbst registriert",
  "admin.plugins.key.client.desc":
    "Identifiziert diese Installation gegenüber dem Anbieter. Allein kann er auf niemandes Dokumente zugreifen.",
  "admin.plugins.key.client.registered": "Registriert",
  "admin.plugins.key.client.notRegistered": "Nicht registriert",
  "admin.plugins.key.team.connected":
    "Verbunden{who}. Jeder Assistent mit diesen Tools handelt als dieses Konto.",
  "admin.plugins.key.team.as": " als {name}",
  "admin.plugins.key.team.by": " von {name}",
  "admin.plugins.key.team.disconnected":
    "Es ist kein Team-Konto verbunden. Assistenten mit diesen Tools werden abgelehnt.",
  "admin.plugins.key.team.heading": "Team-Konto",
  "admin.plugins.key.team.notice":
    "Melde dich mit dem Team-Konto an, nicht mit deinem eigenen.",
  "admin.plugins.key.mine.connected":
    "Verbunden. Ein Assistent mit diesen Tools nutzt dein {title} als du. {note}",
  "admin.plugins.key.mine.tryConnect":
    "Verbinde dein eigenes Konto, um diesen Konnektor auszuprobieren. {note}",
  "admin.plugins.key.oauthAcct.connected":
    "Verbunden. Ein Assistent mit diesen Tools nutzt dein {title} als du. Alle anderen verbinden ihr eigenes.",
  "admin.plugins.key.oauthAcct.connect":
    "Verbinde dein eigenes Konto, um diesen Konnektor auszuprobieren. Die Einrichtung ist auch ohne es abgeschlossen, und es erreicht nur deine Dokumente.",
  "admin.plugins.key.connected": "Verbunden",
  "admin.plugins.key.connect": "Verbinden",
  "admin.plugins.key.instance.title": "Instanz-Host",
  "admin.plugins.key.instance.desc":
    "Dieser Anbieter gibt jedem Kunden einen eigenen Hostnamen. Er wird vor dem Speichern gegen das Muster des Anbieters geprüft.",
  "admin.plugins.key.docs.builtin": "Dokumentation",
  "admin.plugins.key.docs.vendor": "Dokumentation des Anbieters",
  "admin.plugins.key.docs.builtinDesc":
    "Was diese Tools bieten, von den Leuten, die sie pflegen.",
  "admin.plugins.key.docs.vendorDesc":
    "Was dieser Server bietet, von den Leuten, die ihn pflegen.",
  "admin.plugins.key.redirect.dynamic":
    "Die Installation registriert ihre Weiterleitungs-URI selbst. Beim Anbieter gibt es nichts hinzuzufügen.",
  "admin.plugins.key.redirect.manual":
    "Füge dies beim Anbieter zu den autorisierten Weiterleitungs-URIs des Clients hinzu, genau so geschrieben. Ein falsches Zeichen scheitert dort, mit einer Fehlermeldung, die {product} nicht erwähnt.",
  "admin.plugins.key.redirect.noUrl":
    "Diese Installation hat keine öffentliche URL, deshalb kann niemand das Verbinden abschließen. Setze {env}.",
  "admin.plugins.key.tools.refresh": "Tools aktualisieren",
  "admin.plugins.key.tools.grant": "Tools vergeben…",
  "admin.plugins.key.tools.description":
    "Ein Assistent sieht nur die Tools, die er bekommen hat. Jeder Aufruf wird geprüft, wenn er stattfindet, deshalb gilt ein Entzug des Zugriffs ab dem nächsten Aufruf.",
  "admin.plugins.key.tools.title": "Tools",
  "admin.plugins.key.tools.empty":
    "Keine Tools aufgeführt. Aktualisiere die Tools, um erneut zu prüfen.",
  "admin.plugins.key.tools.writes": "ändert etwas",
  "admin.plugins.key.tools.reads": "liest",
  "admin.plugins.key.byBot": "Nach Assistent",
  "admin.plugins.key.byBot.hidden":
    "In deiner Liste ausgeblendet. Schalte die Aktionen dieser App einzeln an oder aus.",
  "admin.plugins.key.byBot.shown":
    "Schalte die Aktionen dieser App einzeln an oder aus.",
  "admin.plugins.key.gone.description":
    "Dieser Anbieter listet diese nicht mehr auf. Kein Assistent sieht sie, und keiner kann sie aufrufen. Der Zugriff ist weiterhin gespeichert und kommt zurück, wenn der Anbieter das Tool wieder auflistet. Um ihn zu entfernen, nutze die eigene Seite des Assistenten.",
  "admin.plugins.key.gone.title": "Vergeben, aber nicht mehr aufgelistet",
  "admin.plugins.key.gone.row": "Nicht aufgelistet von {title}{asOf}.",
  "admin.plugins.key.gone.asOf": " seit der letzten Aktualisierung",
  "admin.plugins.key.dlg.client": "OAuth-Client für {title}",
  "admin.plugins.key.dlg.instance": "Instanz-Host für {title}",
  "admin.plugins.key.dlg.token": "Zugriffstoken für {title}",
  "admin.plugins.key.dlg.clientDesc":
    "Aus der Konsole des Anbieters. Das Geheimnis wird im Tresor dieser Installation gespeichert und nie wieder angezeigt.",
  "admin.plugins.key.dlg.instanceDesc":
    "Dein eigener Hostname bei diesem Anbieter. Er wird vor dem Speichern gegen das Muster des Anbieters geprüft.",
  "admin.plugins.key.dlg.tokenDesc":
    "Wird im Tresor dieser Installation gespeichert und nie wieder angezeigt.",
  "admin.plugins.key.dlg.clientId": "Client-ID",
  "admin.plugins.key.dlg.clientSecret": "Client-Geheimnis",
  "admin.plugins.key.gr.title": "Tools vergeben",
  "admin.plugins.key.gr.description":
    "Jede Vergabe ist eine eigene Zeile im Audit. Tools, die etwas ändern, werden bei jedem Aufruf weiterhin gegen die Grenzen geprüft.",
  "admin.plugins.key.gr.to": "An",
  "admin.plugins.key.gr.reads": "Liest",
  "admin.plugins.key.gr.writes": "Ändert etwas",
  "admin.plugins.key.gr.selectAll": "Alle auswählen",
  "admin.plugins.key.gr.button": "Vergeben",
  "admin.plugins.key.gr.progress": "{current} von {total} werden vergeben…",
  "admin.plugins.key.gr.summary": {
    one: "{count} Tool an {names} vergeben.",
    other: "{count} Tools an {names} vergeben.",
  },
  "admin.plugins.key.gr.changing": {
    one: "{count} ändert etwas.",
    other: "{count} ändern etwas.",
  },
  "admin.home.reach.desc":
    "Was ein Assistent außerhalb von {product} berühren darf, und die Grenzen dafür.",
  "admin.home.credentials.desc": "Schlüssel und Tokens für diese Installation.",
  "admin.home.boundaries.desc": "Dinge, die kein Assistent je tun darf.",
  "admin.home.approvals.desc":
    "Wonach die Assistenten der Mitglieder fragen müssen, bevor sie handeln.",
  "admin.home.computers.desc":
    "Die Maschinen, auf denen Assistenten Tools ausführen.",
  "admin.home.do.desc":
    "Apps, Skills und Oberflächenelemente, die jeder Assistent nutzen kann.",
  "admin.home.plugins.desc":
    "Die Dienste, die {product} erreichen kann, und welche Assistenten sie nutzen dürfen.",
  "admin.home.skills.desc":
    "Benannte Anweisungen, die jeder mit / ausführen kann.",
  "admin.home.learning.desc":
    "Aus abgeschlossenen Gesprächen lernen und die Skills prüfen, die dabei vorgeschlagen werden.",
  "admin.home.components.desc":
    "Eigene Elemente, die ein Assistent in einem Gespräch zeichnen kann.",
  "admin.home.playground.desc":
    "Schreibe eine Komponente und sieh zu, wie sie sich beim Tippen darstellt.",
  "admin.home.engines.desc":
    "Die KI-Engines, auf denen Mitglieder laufen, und ob jede gerade antworten kann.",
  "admin.home.people.desc":
    "Alle, die sich angemeldet haben, wer die Admins sind und wem der Zugriff entzogen wurde.",
  "admin.home.enterprise.desc":
    "Rollen und Gruppen, verpflichtendes SSO, SCIM, Netzwerkrichtlinie, MCP- und Modell-Zulassungslisten, Action Recording.",
  "admin.home.idp.desc":
    "Der SAML- oder OpenID-Connect-Anbieter deines Unternehmens, zugeordnet über die E-Mail-Domain.",
  "admin.home.audit.desc":
    "Jede Aktion in {product} und wer sie ausgeführt hat.",
  "admin.home.description":
    "Einstellungen für alle in dieser Installation. Eine Änderung hier betrifft jede Person und jeden Assistenten.",
  "admin.plugins.directoryError":
    "Die Plugin-Einstellungen konnten nicht geladen werden. Lade die Seite neu.",
  "admin.components.description":
    "Womit jeder Assistent antworten kann. Jede veröffentlichte Komponente ist für jeden Assistenten an. Schalte eine aus, und dieser Assistent sieht sie nie. Änderungen und Ablehnungen erscheinen im Audit.",
  "admin.components.loadError":
    "Die Komponenten konnten nicht geladen werden. Lade die Seite neu.",
  "admin.components.emptyTitle": "Noch keine Komponenten",
  "admin.components.emptyDesc":
    "Komponenten, die deine Assistenten nutzen können, erscheinen hier.",
  "admin.audit.silence.quiet": "{seconds} s still",
  "admin.audit.silence.nothing": "{quiet}, ohne überhaupt etwas zu sagen",
  "admin.audit.silence.after": {
    one: "{quiet}, nach {count} Block",
    other: "{quiet}, nach {count} Blöcken",
  },
  "admin.compDetail.title": "Komponenten",
  "admin.compDetail.noSuch.title": "Diese Komponente gibt es nicht",
  "admin.compDetail.noSuch.description":
    "Es gibt keine Komponente mit diesem Namen.",
  "admin.compDetail.noSuch.hint":
    "Sie wurde vielleicht umbenannt, oder diese Installation liefert sie nicht mehr mit.",
  "admin.compDetail.back": "Zurück zu den Komponenten",
  "admin.compDetail.grant.noBots": "Noch keine Assistenten",
  "admin.compDetail.grant.all": {
    one: "Alle {count} Assistenten",
    other: "Alle {count} Assistenten",
  },
  "admin.compDetail.grant.none": "Keine Assistenten",
  "admin.compDetail.grant.some": "{granted} von {total} Assistenten",
  "admin.compDetail.fn.none": "Diese Installation hat keine Datenfunktionen",
  "admin.compDetail.fn.nothing":
    "Nichts. Sie zeigt nur, was der Assistent ihr übergibt.",
  "admin.compDetail.notPublished":
    "Nicht veröffentlicht. Kein Assistent kann sie sehen.",
  "admin.compDetail.config.title": "Konfiguration",
  "admin.compDetail.config.description":
    "Wofür diese Komponente da ist und welche Assistenten damit antworten können.",
  "admin.compDetail.notInBuild.title": "Nicht in diesem Build",
  "admin.compDetail.notInBuild.description":
    "{product} kann sie nicht darstellen. Die Einstellungen unten haben keine Wirkung.",
  "admin.compDetail.published": "Veröffentlicht",
  "admin.compDetail.published.on": "Assistenten können damit antworten.",
  "admin.compDetail.published.off": "Kein Assistent kann sie verwenden.",
  "admin.compDetail.published.changes":
    "Die Beschreibung hat unveröffentlichte Änderungen.",
  "admin.compDetail.description": "Beschreibung",
  "admin.compDetail.nothingYet": "Noch nichts",
  "admin.compDetail.availableTo": "Verfügbar für",
  "admin.compDetail.canRead": "Darf lesen",
  "admin.compDetail.details": "Details",
  "admin.compDetail.kind": "Art",
  "admin.compDetail.calledAs": "Aufgerufen als",
  "admin.compDetail.lastChanged": "Zuletzt geändert",
  "admin.compDetail.by": "von {name}",
  "admin.compDetail.descDlg.description":
    "Was das Modell liest, wenn es entscheidet, ob es diese Komponente verwendet. Ohne Veröffentlichung der Komponente hat das keine Wirkung.",
  "admin.compDetail.grantsDlg.description":
    "Schalte einen Assistenten aus, und er erfährt nie, dass es diese Komponente gibt. Änderungen gelten sofort.",
  "admin.compDetail.grantsDlg.empty": "Noch keine Assistenten.",
  "admin.compDetail.fnDlg.description":
    "Die Daten, die diese Komponente abrufen kann, um sich darzustellen. Das ist getrennt von „Verfügbar für“. Sind alle ausgeschaltet, zeigt sie nur, was der Assistent ihr übergibt. Jeder Lesezugriff erscheint im Audit. Änderungen gelten sofort.",
  "admin.compDetail.fnDlg.empty":
    "Diese Installation hat keine Datenfunktionen.",
  "admin.computers.description":
    "Der Browser jedes Assistenten und das Profil, das er behält. Das Profil hält einen Assistenten angemeldet. Wenn du es zurücksetzt, ist der Assistent überall abgemeldet.",
  "admin.computers.loadError":
    "Die Computer konnten nicht geladen werden. Lade die Seite neu.",
  "admin.computers.shared.lead": "Alle Assistenten teilen sich einen Computer.",
  "admin.computers.shared.before":
    "Sie teilen sich seine Anmeldungen, Dateien und Sitzung. Ein Assistent kann auf das zugreifen, wo sich ein anderer angemeldet hat. Stelle",
  "admin.computers.shared.after":
    "ein, damit jeder Assistent seinen eigenen bekommt.",
  "admin.computers.perBot":
    "Jeder Assistent hat seinen eigenen Computer, mit eigenem Container, eigenen Dateien und eigenem Browser-Profil.",
  "admin.computers.list.title": "Computer in dieser Installation",
  "admin.computers.list.error": "Die Liste konnte nicht geladen werden.",
  "admin.computers.list.empty":
    "Noch keine Computer. Einer erscheint, sobald ein Assistent zum ersten Mal eine Seite öffnet.",
  "admin.computers.running": "Browser läuft seit {time}",
  "admin.computers.notRunning":
    "Kein Browser läuft. Er startet, wenn der Assistent ihn das nächste Mal braucht.",
  "admin.computers.egress.unknown": "Ausgang nicht gemeldet",
  "admin.computers.egress.direct": "Geht direkt hinaus",
  "admin.computers.egress.via": "Geht über {egress} hinaus",
  "admin.computers.updateAvailable": "Update verfügbar",
  "admin.computers.update": "Computer aktualisieren",
  "admin.computers.working": "Wird ausgeführt…",
  "admin.computers.stop": "Browser stoppen",
  "admin.computers.reset": "Zurücksetzen",
  "admin.computers.resetTitle": "Den Computer von {name} zurücksetzen?",
  "admin.computers.resetDesc":
    "Sein Profil wird gelöscht. Der Assistent wird von jedem Dienst abgemeldet und startet neu. Das lässt sich nicht rückgängig machen.",
  "admin.computers.resetting": "Wird zurückgesetzt…",
  "admin.computers.resetIt": "Zurücksetzen",
  "admin.computers.updateTitle": "Den Computer von {name} aktualisieren?",
  "admin.computers.updateDesc":
    "Er wechselt auf das Computer-Image, das diese Installation jetzt verwendet. Seine Dateien und Anmeldungen bleiben erhalten. Läuft er gerade, startet er neu und beendet, was er tut.",
  "admin.computers.updating": "Wird aktualisiert…",
  "admin.computers.updateIt": "Aktualisieren",
  "admin.computers.foot.stopLead": "Stoppen",
  "admin.computers.foot.stopRest":
    "schließt den Browser und behält seine Anmeldungen. Er startet wieder, wenn der Assistent ihn das nächste Mal braucht.",
  "admin.computers.foot.resetLead": "Zurücksetzen",
  "admin.computers.foot.resetRest":
    "löscht das Profil und meldet den Assistenten überall ab.",
  "admin.computers.foot.updateLead": "Computer aktualisieren",
  "admin.computers.foot.updateRest":
    "erscheint, wenn ein Computer ein älteres Image verwendet. Es bringt den Computer auf das neue und behält seine Dateien und Anmeldungen.",
  "admin.computers.foot.audit": "Alle drei erscheinen im",
  "admin.computers.host.description":
    "Wähle Ordner aus, die ein Assistent auf diesem Computer lesen darf. Die Desktop-App fragt vor jeder Änderung und jedem Befehl nach. Der Zugriff endet, wenn du {product} beendest.",
  "admin.computers.host.title": "Ordner auf diesem Computer",
  "admin.computers.host.offline":
    "Die Desktop-App ist offline. Öffne sie, um Ordner zu genehmigen oder Befehle auszuführen.",
  "admin.computers.host.noBots":
    "Noch keine Assistenten. Lege einen an und wähle dann seine Ordner.",
  "admin.computers.host.choose": "Ordner auswählen",
  "admin.computers.host.waiting": "Warten…",
  "admin.computers.host.readOnlyNote":
    "Ordner sind schreibgeschützt. Wenn ein Assistent schreiben muss, fragt dich die Desktop-App zuerst.",
  "admin.computers.host.stopAccess": "Ordnerzugriff beenden",
  "admin.computers.host.stopping": "Wird beendet…",
  "admin.computers.host.viewAudit": "Audit ansehen",
  "admin.computers.host.readOnly": "Schreibgeschützt",
  "admin.computers.host.revoke": "Entziehen",
  "admin.computers.host.revoking": "Wird entzogen…",
  "admin.computers.host.pendingFrom": "{label} von {owner}.",
  "admin.computers.host.pendingFromFor": "{label} von {owner} für {name}.",
  "admin.computers.host.folders": {
    one: "{count} schreibgeschützter Ordner",
    other: "{count} schreibgeschützte Ordner",
  },
  "admin.computers.host.requests": {
    one: "{count} offene Anfrage",
    other: "{count} offene Anfragen",
  },
  "admin.computers.host.none": "Keine Ordner genehmigt.",
  "admin.computers.host.owner": "die Person am Desktop",
  "admin.computers.host.p.write":
    "Dateiänderung wartet auf Genehmigung oder darauf, abgeschlossen zu werden",
  "admin.computers.host.p.run":
    "Befehl wartet auf Genehmigung oder darauf, abgeschlossen zu werden",
  "admin.computers.host.p.list": "Dateien werden aufgelistet",
  "admin.computers.host.p.read": "Eine Datei wird gelesen",
  "admin.computers.host.p.stop": "Ordnerarbeit wird beendet",
  "admin.computers.host.p.default": "Ordnerzugriff wartet auf Genehmigung",
  "admin.learning.description":
    "Aus abgeschlossenen Unterhaltungen lernen, die von Intelligence vorgeschlagenen Skills prüfen und veröffentlichte Skills an Assistenten geben.",
  "admin.learning.auto.assigned":
    "{product} hat dem Intelligence-Projekt den Container „{container}“ automatisch zugewiesen. Du kannst ihn hier ändern.",
  "admin.learning.auto.absent":
    "Dieses Intelligence-Projekt hat noch keinen Learning-Container „{container}“. Es wird nichts gesammelt.",
  "admin.learning.auto.notEntitled":
    "Der Tarif dieses Intelligence-Projekts enthält kein Learning. Es wurde kein Container zugewiesen.",
  "admin.learning.auto.unavailable":
    "Intelligence war nicht erreichbar, um den Learning-Container dieses Projekts zu finden. {product} versucht es erneut.",
  "admin.learning.target.container": "Container-ID: {label}",
  "admin.learning.target.revision": "Genaue Revision (optional)",
  "admin.learning.target.revisionAria": "Revision: {label}",
  "admin.learning.target.latest": "Zuletzt veröffentlicht",
  "admin.learning.create.busy": "Wird erstellt…",
  "admin.learning.create.button": "Container {container} erstellen",
  "admin.learning.create.note":
    "Verwendet die Zugangsdaten dieser Installation, nicht den Laufzeitschlüssel.",
  "admin.learning.create.how": "So erstellst du ihn: ",
  "admin.learning.part.title": "Teilnahme",
  "admin.learning.part.description":
    "Änderungen am Container gelten für neue Unterhaltungen. Bestehende behalten ihren ersten Container. Die Container müssen bereits im selben Intelligence-Projekt existieren. Bis du hier speicherst, verwendet {product} den Container openbot dieses Projekts.",
  "admin.learning.part.loading": "Learning-Einstellungen werden geladen…",
  "admin.learning.part.turnOn":
    "Automatisches Lernen und Skill-Lieferung einschalten",
  "admin.learning.part.default": "Standard",
  "admin.learning.part.hint":
    "Ohne Standard bleiben Assistenten ohne eigenen Container außen vor. IDs bestehen aus 1 bis 64 Kleinbuchstaben, Ziffern und einzelnen Bindestrichen. Lass die Revision leer, um die zuletzt veröffentlichten Skills zu verwenden.",
  "admin.learning.part.perBot": "Teilnahme pro Assistent",
  "admin.learning.part.botListError":
    "Die Liste der Assistenten konnte nicht geladen werden. Die gespeicherten Einstellungen jedes Assistenten stehen unten.",
  "admin.learning.part.botAria": "Teilnahme von {name}",
  "admin.learning.part.inherit": "Standard der Installation verwenden",
  "admin.learning.part.exclude": "Vom Learning ausnehmen",
  "admin.learning.part.container": "Einen bestimmten Container verwenden",
  "admin.learning.part.saving": "Wird gespeichert…",
  "admin.learning.part.save": "Learning-Einstellungen speichern",
  "admin.learning.part.saved": "Einstellungen gespeichert.",
  "admin.learning.rev.title": "Prüfen und veröffentlichen",
  "admin.learning.rev.description":
    "Intelligence untersucht abgeschlossene Unterhaltungen und schlägt Skills vor. Prüfe und veröffentliche sie in Intelligence. Assistenten verwenden nur veröffentlichte Skills.",
  "admin.learning.rev.showFor": "Container anzeigen für",
  "admin.learning.rev.default": "Standard der Installation",
  "admin.learning.rev.checking": "Intelligence wird geprüft…",
  "admin.learning.rev.invalid":
    "Der gewählte Container oder seine Instrumentierung ist nicht verfügbar.",
  "admin.learning.rev.selection":
    "Wähle einen Assistenten oder lege einen Standard-Container fest.",
  "admin.learning.rev.none": "Es ist kein Learning-Container zugewiesen.",
  "admin.learning.rev.threads": "Threads bereit",
  "admin.learning.rev.candidates": "Kandidaten zur Prüfung",
  "admin.learning.rev.published": "Veröffentlichte Skills",
  "admin.learning.rev.insights": "Erkenntnisse",
  "admin.learning.rev.running": "Eine Analyse läuft.",
  "admin.learning.rev.latest": "Letzte Analyse: {status}.",
  "admin.learning.rev.noRun": "Es wurde noch keine Analyse ausgeführt.",
  "admin.learning.rev.manage": "Learning in Intelligence verwalten",
  "admin.learning.rev.reviewCandidates": "Skill-Kandidaten prüfen",
  "admin.learning.rev.viewRuns": "Analyseläufe ansehen",
  "admin.learning.del.title": "Skill-Lieferung",
  "admin.learning.del.checking": "Lieferung wird geprüft…",
  "admin.learning.del.off": "Die Lieferung ist für diesen Assistenten aus.",
  "admin.learning.del.waiting":
    "Warten auf den ersten verifizierten Skill-Snapshot.",
  "admin.learning.del.stale":
    "Der letzte verifizierte Snapshot wird verwendet. Eine Aktualisierung steht aus.",
  "admin.learning.del.ok": "Ein verifizierter Snapshot ist verfügbar.",
  "admin.learning.del.revision": "Geladene Revision: {revision}",
  "admin.learning.del.lastChecked": "Zuletzt geprüft:",
  "admin.learning.rev.refresh": "Status aktualisieren",
  "admin.learning.rev.footer":
    "Das Verwalten von Learning braucht dein Intelligence-Konto und deinen Projektzugriff. {product} hält die Projekt-Zugangsdaten auf dem Server. Wenn du Learning hier ausschaltest, bleiben Einstellungen und Zuordnungen von Unterhaltungen erhalten. Zeitpläne und Veröffentlichung bleiben in Intelligence.",
  "admin.playground.validJson": "{label} muss gültiges JSON sein: {reason}",
  "admin.playground.invalidJson": "ungültiges JSON",
  "admin.playground.notObject":
    "{label} muss ein JSON-Objekt sein, nicht {kind}.",
  "admin.playground.schemaLabel": "Argumente (JSON Schema)",
  "admin.playground.sampleLabel": "Beispielargumente",
  "admin.playground.fixBeforeSave":
    "Korrigiere die JSON-Felder, bevor du speicherst.",
  "admin.playground.draftSaved": "Entwurf gespeichert.",
  "admin.playground.published": "Veröffentlicht.",
  "admin.playground.description":
    "Schreibe eine Komponente und veröffentliche sie, ohne neu zu deployen. Deine Änderungen sind ein Entwurf. Unterhaltungen zeigen nur, was veröffentlicht ist.",
  "admin.playground.saveDraft": "Entwurf speichern",
  "admin.playground.publish": "Veröffentlichen",
  "admin.playground.title": "Titel",
  "admin.playground.titlePlaceholder": "Erstattungskarte",
  "admin.playground.told": "Was dem Modell darüber gesagt wird",
  "admin.playground.toldPlaceholder":
    "Zeige eine Erstattung mit Betrag, Grund und Status.",
  "admin.playground.preview": "Vorschau",
  "admin.playground.noSample": "Die Beispielargumente sind nicht verfügbar.",
  "admin.playground.fixBeforePreview":
    "Korrigiere die JSON-Felder, bevor du die Vorschau ansiehst.",
  "admin.playground.saved.title": "Hier gespeichert",
  "admin.playground.saved.empty":
    "Noch nichts gespeichert. Speichere einen Entwurf, um ihn hier zu sehen.",
  "admin.playground.saved.published": "veröffentlicht, Revision {revision}",
  "admin.playground.saved.draftOnly":
    "nur Entwurf, kein Assistent kann sie darstellen",
  "admin.playground.saved.edited": "seit der Veröffentlichung bearbeitet",
  "admin.playground.open": "Öffnen",
  "admin.playground.delete": "Löschen",
  "admin.playground.saved.note":
    "Durch das Veröffentlichen steht sie jedem Assistenten zur Verfügung. Für einen einzelnen Assistenten schaltest du sie auf der Seite „UI-Komponenten“ aus.",
  "admin.playground.del.title": "{name} löschen?",
  "admin.playground.del.description":
    "Sie wird aus dieser Installation entfernt, und kein Assistent kann sie mehr darstellen. Das lässt sich nicht rückgängig machen.",
  "admin.playground.del.confirm": "Löschen",
  "admin.plugins.tool.title": "Tool",
  "admin.plugins.tool.noTool":
    "Dieser Konnektor hat kein Tool mit diesem Namen.",
  "admin.plugins.tool.removed":
    "Es wurde vielleicht entfernt, seit die Tool-Liste zuletzt aktualisiert wurde.",
  "admin.plugins.tool.notOn": "Dieser Konnektor ist nicht eingeschaltet.",
  "admin.plugins.tool.noDesc": "Dieses Tool hat keine Beschreibung.",
  "admin.plugins.tool.writeDesc":
    "Dieses Tool ändert etwas beim Anbieter. Für es gelten die Grenzen für Schreibzugriffe.",
  "admin.plugins.tool.readDesc":
    "Dieses Tool liest nur. Die Grenzen für Schreibzugriffe gelten für es nicht.",
  "admin.plugins.tool.what": "Was es tut",
  "admin.plugins.tool.effect": "Wirkung",
  "admin.plugins.tool.effectDesc":
    "Vom Konnektor festgelegt, nicht vom Namen des Tools. Alles Unbekannte zählt als Schreibzugriff.",
  "admin.plugins.tool.bots.title": "Assistenten",
  "admin.plugins.tool.bots.description":
    "Ein Assistent kann dieses Tool nur aufrufen, solange sein Schalter an ist. Wenn du ihn ausschaltest, gilt das ab dem nächsten Aufruf.",
  "admin.plugins.tool.bots.empty":
    "Noch keine Assistenten. Lege einen an, um ihm dieses Tool zu geben.",
  "admin.plugins.tool.hidden": "In deiner Liste ausgeblendet.",
  "admin.plugins.tool.canCall":
    "Kann dieses Tool aufrufen. Jeder Aufruf wird weiterhin an den Grenzen geprüft und im Audit protokolliert.",
  "admin.plugins.tool.noToken":
    "Erlaubt, aber dieser Assistent hat kein Callback-Token. Jeder Aufruf wird abgelehnt. Stelle auf seiner Seite eines aus oder setze AGENT_TOOL_TOKEN.",
  "admin.plugins.tool.cantCall":
    "Kann dieses Tool nicht aufrufen. Der Assistent sieht es nie.",
  "admin.plugins.tool.aria": "{bot} {tool} aufrufen lassen",
  "admin.plugins.bot.title": "Assistent",
  "admin.plugins.bot.notOn": "Es ist keine App mit diesem Namen eingeschaltet.",
  "admin.plugins.bot.nothing":
    "Hier gibt es nichts, was man einem Assistenten geben könnte.",
  "admin.plugins.bot.notBot.title": "Kein Assistent",
  "admin.plugins.bot.notBot.description":
    "Es gibt keinen Assistenten mit diesem Namen.",
  "admin.plugins.bot.notBot.hint":
    "Er wurde vielleicht gelöscht, nachdem du diese Seite geöffnet hast.",
  "admin.plugins.bot.noDesc": "Diese Aktion hat keine Beschreibung.",
  "admin.plugins.bot.destroys": "zerstört Dinge",
  "admin.plugins.bot.description":
    "Welche Aktionen von {app} {bot} aufrufen kann. Wenn du eine ausschaltest, gilt das ab dem nächsten Aufruf.",
  "admin.plugins.bot.pageTitle": "{bot} und {app}",
  "admin.plugins.bot.noActions":
    "{app} listet keine Aktionen auf. Aktualisiere die Tools, um erneut zu prüfen.",
  "admin.plugins.bot.searchAria": "Aktionen von {app} durchsuchen",
  "admin.plugins.bot.searchPlaceholder": "Nach Aktionsnamen suchen",
  "admin.plugins.bot.wouldHold": {
    one: "Dieser Assistent hätte dann {count} Tool aus dieser App.",
    other: "Dieser Assistent hätte dann {count} Tools aus dieser App.",
  },
  "admin.plugins.bot.turnOnReads": "Alle rein lesenden Aktionen einschalten",
  "admin.plugins.bot.reads.title": "Lesen",
  "admin.plugins.bot.reads.description":
    "Diese lesen nur. Die Grenzen für Schreibzugriffe gelten für sie nicht.",
  "admin.plugins.bot.reads.noMatch":
    "Nichts, was nur liest, passt zu „{query}“.",
  "admin.plugins.bot.reads.none": "{app} hat keine rein lesenden Aktionen.",
  "admin.plugins.bot.writes.title": "Ändert etwas",
  "admin.plugins.bot.writes.description":
    "Diese ändern etwas beim Anbieter. Für sie gelten die Grenzen für Schreibzugriffe.",
  "admin.plugins.bot.writes.noMatch":
    "Nichts, was etwas ändert, passt zu „{query}“.",
  "admin.plugins.bot.writes.none":
    "{app} hat keine Aktionen, die etwas ändern.",
  "admin.plugins.bot.shared.title":
    "{bot} das gemeinsame Konto von {app} verwenden lassen?",
  "admin.plugins.bot.allowing": "Wird erlaubt…",
  "admin.plugins.bot.allow": "Erlauben",
  "admin.shared.sentence.write":
    "Jede Person, die diesen Assistenten verwenden darf, kann das als gemeinsames Konto tun.",
  "admin.shared.sentence.read":
    "Jede Person, die diesen Assistenten verwenden darf, kann lesen, was dieses Konto lesen kann.",
  "admin.shared.owner": "Nur sein Besitzer",
  "admin.shared.named": "Namentlich: {who}",
  "admin.shared.team": "Alle",
  "admin.shared.legend":
    "Wer das gemeinsame Konto über diesen Assistenten verwenden darf",
  "admin.shared.outside":
    "Nachrichten von außen (E-Mail, Slack, Webhooks) dürfen es verwenden",
  "admin.shared.skipped": {
    one: "Eine Aktion, die diese App auflistet, wurde ausgelassen, weil ein Tool-Name nur Buchstaben, Ziffern, Unterstriche und Bindestriche enthalten darf: ",
    other:
      "{count} Aktionen, die diese App auflistet, wurden ausgelassen, weil ein Tool-Name nur Buchstaben, Ziffern, Unterstriche und Bindestriche enthalten darf: ",
  },
  "admin.vocab.browse": "{name} durchsuchen",
  "admin.vocab.dirDesc.composio":
    "Ein paar hundert Apps. Jede Person verbindet ihr eigenes Konto.",
  "admin.vocab.dirDesc.arcade":
    "Apps, die hier niemand geprüft hat. Jede Person verbindet ihr eigenes Konto.",
  "admin.vocab.readFailure":
    "Das App-Verzeichnis von {name} konnte nicht geladen werden. Lade die Seite neu.",
  "admin.vocab.moreApps": "Apps von {name}. Niemand hier hat sie geprüft.",
  "admin.vocab.notSetUp":
    "Nicht eingerichtet. Setze {envVar} in dieser Installation, um die Apps zu durchsuchen.",
  "admin.vocab.connection":
    "Erreichbar über {name}, das das eigene Konto jeder Person hält.",
  "admin.vocab.reach.description":
    "{name} hält das Konto. Diese Installation sendet einen Schlüssel und wer fragt. Jede Person verbindet ihr eigenes, und ein Assistent sieht nur, was diese Person sehen kann. Es gibt kein Token zum Einfügen.",
  "admin.vocab.reach.badge": "Über {name}",
  "admin.vocab.disconnect": "Beim Trennen endet auch das Konto bei {name}.",
  "admin.vocab.trip.stem":
    "{name} genehmigt jeweils eine Aktion, also gibt es für die ganze App nichts zu verbinden.",
  "admin.vocab.trip.below": "Autorisiere unten die gewünschten Aktionen.",
  "admin.vocab.trip.settings": "Autorisiere sie unter „Verbindungen“.",
  "admin.vocab.keyMissing":
    "Setze {envVar} in dieser Installation. Bis dahin kann dieses Konto hier weder verbunden noch getrennt werden. Die App bleibt eingeschaltet, und ihre Tool-Freigaben bleiben bestehen.",
  "admin.vocab.siblings": {
    one: "Beim Trennen endet auch dein Zugriff auf {names}, das diese Verbindung mitnutzt.",
    other:
      "Beim Trennen endet auch dein Zugriff auf {names}, die diese Verbindung mitnutzen.",
  },
  "admin.vocab.unansweredMore": {
    one: "{count} weitere App konnte nicht geprüft werden und ist vielleicht auch betroffen.",
    other:
      "{count} weitere Apps konnten nicht geprüft werden und sind vielleicht auch betroffen.",
  },
  "admin.vocab.unansweredOnly": {
    one: "{count} App an dieser Verbindung konnte nicht geprüft werden, daher endet vielleicht auch sie beim Trennen.",
    other:
      "{count} Apps an dieser Verbindung konnten nicht geprüft werden, daher enden vielleicht auch sie beim Trennen.",
  },
  "admin.vocab.join2": "{a} und {b}",
  "admin.vocab.joinMany": "{list} und {last}",
  "admin.skills.write": "Skill schreiben",
  "admin.skills.description":
    "Benannte Anweisungen, die jede Person mit / ausführen kann. Ein Skill gibt keinen zusätzlichen Zugriff. Er kann einen Assistenten nur bitten, zu nutzen, was er schon hat.",
  "admin.skills.installed.title": "Installiert",
  "admin.skills.installed.description":
    "Für alle in dieser Installation. Jede Person schreibt eigene auf ihrer Skills-Seite.",
  "admin.skills.loadError":
    "Die Skills konnten nicht geladen werden. Lade die Seite neu.",
  "admin.skills.empty":
    "Noch keine Skills. Schreibe einen mit „Skill schreiben“.",
  "admin.skills.dlg.title": "Einen Skill für alle schreiben",
  "admin.skills.dlg.description":
    "Die Leute tippen den Slug nach /. Der Assistent befolgt dann die Anweisungen. Alle können ihn verwenden, und du legst fest, welche Assistenten ihn haben.",
  "admin.skills.slug": "Slug",
  "admin.skills.title": "Titel",
  "admin.skills.summary": "Zusammenfassung",
  "admin.skills.summaryPlaceholder": "Eine Zeile",
  "admin.skills.instructions": "Anweisungen",
  "admin.skills.instructionsPlaceholder":
    "Was der Assistent tun soll, wenn dieser Skill verwendet wird.",
  "admin.skills.install": "Skill installieren",
  "engines.intro":
    "Die Engine ist das, was für jedes Mitglied denkt. Deine eigenen Anmeldungen antworten zuerst, es sei denn, du wählst eine andere Reihenfolge; alles Kostenpflichtige bleibt aus, bis du es sagst.",
  "engines.loadFailed":
    "Die Engines konnten nicht geladen werden. Lade die Seite neu.",
  "engines.fallback": "Die Engines konnten nicht aufgelistet werden.",
  "engines.noEngines": "Es wurden noch keine Engines gemeldet.",
  "engines.statesTitle": "Engines und ihr Zustand",
  "engines.sectionsLabel": "Bereiche der Engines",
  "engines.tab.overview": "Übersicht",
  "engines.tab.providers": "Anbieter",
  "engines.tab.members": "Zuweisungen der Assistenten",
  "engines.tab.usage": "Nutzung",
  "engines.asideLabel": "Schlüssel und Ausgaben",
  "engines.keys.title": "Schlüssel",
  "engines.keys.text":
    "Hier werden nur Schlüssel für Gateways aufbewahrt. Deine Anmeldungen bei Claude und ChatGPT werden von FreeDuet nie gespeichert.",
  "engines.keys.notBuilt":
    "Ein Schlüssel wird auf der Karte seiner Engine hinzugefügt. Er wird auf dieser Installation aufbewahrt und nie wieder angezeigt.",
  "engines.spending.title": "Ausgaben",
  "engines.spending.text":
    "Die Ausgaben werden auf dieser Seite noch nicht angezeigt. Eine kostenpflichtige Engine läuft nur, wenn diese Installation es erlaubt.",
  "engines.today": "Heute",
  "engines.reason.off":
    "Die Engines sind auf dieser Installation ausgeschaltet (FREEDUET_ROUTER=off), daher gibt es nichts anzuzeigen.",
  "engines.reason.not_set_up":
    "Auf dieser Installation ist kein FreeDuet-Agent eingerichtet, daher gibt es keine Engines anzuzeigen.",
  "engines.reason.unreachable":
    "Der FreeDuet-Agent hat nicht geantwortet, daher können die Engines gerade nicht gelesen werden. Diese Seite fragt alle 30 Sekunden erneut nach.",
  "engines.state.ready": "Bereit",
  "engines.state.degraded": "Bereit, hatte aber zuletzt Fehler",
  "engines.state.limitedAt": "Hat ihr Limit erreicht, bis {at}",
  "engines.state.limited": "Hat ihr Limit vorerst erreicht",
  "engines.state.outOfCreditAt":
    "Guthaben aufgebraucht, nächster Versuch: {at}",
  "engines.state.outOfCredit": "Guthaben aufgebraucht",
  "engines.state.notAnsweringAt": "Antwortet nicht, nächster Versuch: {at}",
  "engines.state.notAnswering": "Antwortet vorerst nicht",
  "engines.state.checking": "Es wird geprüft, ob sie wieder antwortet",
  "engines.state.gatewayKey":
    "Ihr Gateway hat den Schlüssel nicht akzeptiert. Prüfe den Schlüssel, den du angegeben hast.",
  "engines.state.signedOut":
    "Abgemeldet: Melde dich erneut mit der eigenen Anmeldung der Engine an",
  "engines.state.refusedWhy": "Nicht ausgeführt: {reason}",
  "engines.state.refused": "Nicht ausgeführt: Der Grund ist nicht bekannt.",
  "engines.state.unknown": "Zustand nicht bekannt",
  "engines.state.toolsAsText":
    "Ihre letzte Antwort hat die Tool-Aufrufe als Text geschrieben, statt sie zu verwenden: Wähle ein Modell, das Tools unterstützt",
  "engines.pill.working": "Läuft",
  "engines.pill.checking": "Wird geprüft",
  "engines.pill.limited": "Begrenzt",
  "engines.pill.outOfCredit": "Guthaben aufgebraucht",
  "engines.pill.notAnswering": "Antwortet nicht",
  "engines.pill.signedOut": "Abgemeldet",
  "engines.pill.locked": "Gesperrt",
  "engines.pill.unknown": "Nicht bekannt",
  "engines.members.title": "Wer nutzt was",
  "engines.members.description":
    "Die Engines, die jedes Mitglied ausprobiert, in der Reihenfolge, in der es sie ausprobiert, und was passiert, wenn eine aufgebraucht ist. Eine Änderung gilt ab der nächsten Nachricht des Mitglieds, und du kannst sie rückgängig machen.",
  "engines.members.col.member": "Mitglied",
  "engines.members.col.order": "Reihenfolge der Engines",
  "engines.members.col.switching": "Wenn eine Engine aufgebraucht ist",
  "engines.order.note":
    "Ziehe eine Engine an ihren neuen Platz und speichere dann die Reihenfolge. Deine eigenen Anmeldungen kommen zuerst, es sei denn, du wählst es anders: Wenn eine Verschiebung eine kostenlose oder eine kostenpflichtige Engine vor sie setzt, musst du das zuerst bestätigen.",
  "engines.order.warnTitle.free_before_login":
    "Eine kostenlose Engine würde vor deiner eigenen Anmeldung antworten",
  "engines.order.warnTitle.paid_before_free_or_login":
    "Eine kostenpflichtige Engine käme vor einer kostenlosen Engine oder einer Anmeldung",
  "engines.order.warnText.free_before_login":
    "Wenn es ein Cloud-Dienst ist, gehen die Nachrichten dieses Mitglieds zuerst an diesen Anbieter, und er könnte sie behalten. Seine Antworten können außerdem von geringerer Qualität sein als die deiner Anmeldung.",
  "engines.order.warnText.paid_before_free_or_login":
    "Eine kostenpflichtige Engine antwortet vor den Engines, die ihr folgen, daher kann es Geld kosten, was sie beantwortet. Steht sie an erster Stelle der Liste, kann jede Nachricht von der ersten an Geld kosten. Sie läuft erst, nachdem du kostenpflichtige Engines eingeschaltet und deine Limits gesetzt hast.",
  "engines.order.newLabel": "Neue Reihenfolge:",
  "engines.order.tick": "Ich habe verstanden, diese Reihenfolge verwenden",
  "engines.order.confirm": "Bestätigen",
  "engines.order.tickLabel":
    "Ich habe verstanden, diese Reihenfolge für {name} verwenden",
  "engines.order.confirmLabel": "Die neue Reihenfolge für {name} bestätigen",
  "engines.order.cancelLabel": "Die neue Reihenfolge für {name} verwerfen",
  "engines.order.own":
    "Deine Reihenfolge: Anmeldungen stehen nicht an erster Stelle",
  "engines.order.recommended": "Empfohlene Reihenfolge verwenden",
  "engines.order.recommendedLabel":
    "Empfohlene Reihenfolge für {name} verwenden",
  "engines.order.chipLabel": "{engine}, Position {position} von {total}",
  "engines.order.dragHint":
    "Zum Verschieben ziehen. Mit der Tastatur: Leertaste zum Aufnehmen, Pfeiltasten zum Verschieben, Leertaste zum Ablegen, Esc zum Abbrechen.",
  "engines.order.liftedAnnounce":
    "{engine} aufgenommen, Position {position} von {total}. Pfeiltasten verschieben, Leertaste legt ab, Esc bricht ab.",
  "engines.order.movedAnnounce":
    "{engine} auf Position {position} von {total} verschoben.",
  "engines.order.droppedAnnounce":
    "{engine} auf Position {position} von {total} abgelegt.",
  "engines.order.cancelledAnnounce":
    "Verschieben abgebrochen. {engine} steht auf Position {position} von {total}.",
  "engines.order.save": "Reihenfolge speichern",
  "engines.order.saveLabel": "Neue Reihenfolge für {name} speichern",
  "engines.order.discard": "Änderungen verwerfen",
  "engines.order.discardLabel":
    "Änderungen an der Reihenfolge von {name} verwerfen",
  "engines.order.unsaved": "Noch nicht gespeichert",
  "engines.order.saveFailed":
    "Die Reihenfolge konnte nicht gespeichert werden.",
  "engines.claude.default": "Standard des Abonnements",
  "engines.claude.effort.low": "Niedrig",
  "engines.claude.effort.medium": "Mittel",
  "engines.claude.effort.high": "Hoch",
  "engines.claude.effort.xhigh": "Sehr hoch",
  "engines.claude.effort.max": "Maximal",
  "engines.claude.effortLabel": "Aufwand",
  "engines.claude.note":
    "Nur Claude Code. Ein Modell, das dein Abonnement nicht nutzen kann, beendet diesen Durchgang mit dem eigenen Fehler von Claude Code. Es wird nichts ausgeschaltet, und „Standard des Abonnements“ macht die Auswahl rückgängig.",
  "engines.claude.modelAria": "Claude-Modell für {name}",
  "engines.claude.effortAria": "Claude-Aufwand für {name}",
  "engines.claude.saved":
    "Claude-Auswahl gespeichert. Sie gilt ab der nächsten Nachricht.",
  "engines.members.saveFailed":
    "Deine Auswahl konnte nicht gespeichert werden.",
  "engines.members.undoFailed":
    "Diese Änderung konnte nicht rückgängig gemacht werden.",
  "engines.mode.groupLabel": "Wenn eine Engine aufgebraucht ist, für {name}",
  "engines.mode.controlLabel": "{label} für {name}",
  "engines.mode.undoLabel": "Die Änderung für {name} rückgängig machen",
  "engines.mode.automatic.label": "Automatisch wechseln",
  "engines.mode.automatic.effect":
    "Wenn eine Engine aufgebraucht ist, antwortet die nächste, und dir wird gesagt, welche.",
  "engines.mode.askFirst.label": "Zuerst fragen",
  "engines.mode.askFirst.effect":
    "Wenn eine Engine aufgebraucht ist, wirst du gefragt: wechseln, warten oder eine andere Engine nennen.",
  "engines.leftOut.line": "Nicht verwendet: {engine}, weil {why}.",
  "engines.leftOut.locked": "die Datei der Installation es nicht erlaubt",
  "engines.leftOut.disabled": "sie ausgeschaltet ist",
  "engines.leftOut.paid_gateway":
    "es ein kostenpflichtiges Gateway ist, das FreeDuet noch nicht ausführt",
  "engines.leftOut.metered_off": "kostenpflichtige Engines ausgeschaltet sind",
  "engines.leftOut.cap_zero": "ihr Ausgabenlimit null ist",
  "engines.leftOut.refused_free":
    "es nennt ein Modell, das nicht kostenlos ist, daher nutzt FreeDuet es nicht: Wähle ein kostenloses Modell",
  "engines.leftOut.refused_path":
    "seine Adresse ist keine, die FreeDuet für diesen Anbieter unterstützt, daher nutzt FreeDuet sie nicht: Ändere die Adresse",
  "engines.leftOut.not_set_up":
    "sie auf dieser Installation nicht eingerichtet ist",
  "engines.leftOut.other": "sie nicht laufen wird",
  "engines.chain.none":
    "Im Moment kann keine Engine für dieses Mitglied antworten.",
  "engines.chain.one": "Versucht nur {engine}.",
  "engines.chain.many": "Versucht {list}.",
  "engines.chain.then": ", dann ",
  "engines.pin":
    "Durch die Datei der Installation auf {engine} festgelegt: Es wechselt nie zu einer anderen Engine.",
  "engines.alone":
    "Für dieses Mitglied ist nur {engine} eingerichtet, daher gibt es noch nichts, zu dem gewechselt werden könnte. Deine Auswahl bleibt erhalten, falls es später so weit ist.",
  "engines.source.yours":
    "Deine Auswahl. Die Datei der Installation sagt: {mode}.",
  "engines.source.file": "Aus der Datei der Installation.",
  "engines.block.not_at_the_computer":
    "Ändere das auf dem Computer, auf dem FreeDuet läuft.",
  "engines.block.not_paired_with_the_computer":
    "Koppele zuerst diesen Browser mit dem Computer, auf dem FreeDuet läuft: Führe dort `bash scripts/open.sh` aus und öffne den Link hier.",
  "engines.block.agent_too_old": "Aktualisiere FreeDuet, um das zu ändern.",
  "engines.block.choices_unreadable":
    "Deine Auswahl konnte nicht gelesen werden, daher gelten die Einstellungen der Installation. Nichts von dem, was du gewählt hast, geht verloren.",
  "engines.saved":
    "Gespeichert. Es gilt ab der nächsten Nachricht des Mitglieds.",
  "engines.undone":
    "Rückgängig gemacht. Die vorherige Einstellung gilt ab der nächsten Nachricht des Mitglieds.",
  "engines.providers.title": "Eine Engine hinzufügen",
  "engines.providers.description":
    "Schalte eine Engine ein, füge ihren Schlüssel ein und drücke Speichern, dann Testen. Eine Änderung gilt ab der nächsten Nachricht.",
  "engines.providers.pickerLabel": "Anbieter",
  "engines.providers.blurb.ollama":
    "Modelle, die auf deinem eigenen Computer laufen.",
  "engines.providers.blurb.llamacpp":
    "Ein llama.cpp-Server auf deinem eigenen Computer oder in deinem Netzwerk.",
  "engines.providers.blurb.lmstudio":
    "Der lokale Server von LM Studio auf deinem eigenen Computer.",
  "engines.providers.blurb.freellmapi":
    "Ein Router, den du selbst betreibst und der die kostenlosen Angebote vieler Anbieter hinter einer Adresse bündelt.",
  "engines.providers.blurb.groq":
    "Schnelle offene Modelle, kostenlos mit Tageslimits.",
  "engines.providers.blurb.google": "Gemini-Modelle, kostenlos mit Limits.",
  "engines.providers.blurb.mistral":
    "Mistral-Modelle im kostenlosen Tarif, mit Limits.",
  "engines.providers.blurb.openrouter":
    "Nur Modelle, die nichts kosten: eine ID, die auf :free endet, oder openrouter/free.",
  "engines.providers.blurb.cloudflare":
    "Offene Modelle bei Cloudflare, kostenlos mit einem Tageskontingent. Trage dein eigenes Konto in die Adresse ein.",
  "engines.providers.blurb.cerebras": "Sehr schnelle offene Modelle.",
  "engines.providers.blurb.anthropic-api":
    "Claude mit nutzungsabhängig bezahltem Guthaben.",
  "engines.providers.tag.local": "Lokal",
  "engines.providers.tag.router": "Fortgeschritten: dein eigener Router",
  "engines.providers.tag.free": "Kostenlos mit Limits",
  "engines.providers.tag.trial": "Testphase, Karte nötig",
  "engines.providers.tag.paid": "Kostenpflichtig",
  "engines.providers.cloudWarning":
    "Daten, die an diesen Dienst gesendet werden, verlassen deinen Computer.",
  "engines.providers.routerWarning":
    "Deine Nachrichten gehen an den Router, der sie an die kostenlosen Anbieter weitergibt, die du darin aktiviert hast. Sie verlassen deinen Computer, und diese Anbieter könnten sie behalten.",
  "engines.providers.routerAdvanced":
    "Fortgeschrittene Option, keine empfohlene Voreinstellung: Das Projekt beschreibt sich selbst als nur für persönliches Experimentieren gedacht. FreeDuet installiert oder betreibt es nicht. Die Schlüssel deiner Anbieter bleiben darin; FreeDuet behält nur das eine Zugriffstoken, das er dir gibt.",
  "engines.providers.routerAddress":
    "Sein eigener Standardport, 3001, gehört FreeDuet. Starte ihn auf einem anderen Port und schreibe die Adresse mit /v1 am Ende. Auf diesem Computer ist http in Ordnung. Außerhalb dieses Computers wird nur dein eigenes Netzwerk akzeptiert (eine LAN-Adresse oder ein .local-Name), über https. Ein öffentlicher Host wird abgelehnt.",
  "engines.providers.address": "Serveradresse",
  "engines.providers.loadList": "Liste laden",
  "engines.providers.saveSettings": "Einstellungen speichern",
  "engines.providers.test": "Testen",
  "engines.providers.freeModelsNote":
    "Kostenlose Modelle ändern sich oft und dürfen möglicherweise behalten, was du sendest.",
  "engines.providers.freeModelsLoading":
    "Die kostenlosen Modelle, die Tools nutzen können, werden geladen.",
  "engines.providers.freeModelsStale":
    "OpenRouter war gerade nicht erreichbar. Das ist die zuletzt geladene Liste.",
  "engines.providers.freeModelsFallback":
    "OpenRouter war gerade nicht erreichbar. Es wird nur der kostenlose Router angeboten.",
  "engines.providers.freeRouterLabel":
    "openrouter/free (OpenRouter wählt ein kostenloses Modell)",
  "engines.providers.keySaved":
    "Schlüssel gespeichert. Er wird nie wieder angezeigt.",
  "engines.providers.keyPlaceholder": "Schlüssel hier einfügen",
  "engines.providers.notOnKey":
    "Noch nicht eingeschaltet. Füge den Schlüssel ein und drücke Speichern.",
  "engines.providers.notOnSettings":
    "Noch nicht eingeschaltet. Wähle ein Modell und drücke Einstellungen speichern.",
  "engines.providers.settingsSaved":
    "Gespeichert. Es gilt ab der nächsten Nachricht.",
  "engines.providers.keyRemoved": "Schlüssel entfernt. Die Engine ist aus.",
  "engines.providers.lockedOwnFile":
    "Du hast eine eigene Engines-Datei geschrieben, daher zeigen diese Karten sie nur an. Ändere sie dort.",
  "engines.providers.users.paid":
    "Aus, bis es Ausgabenlimits gibt. FreeDuet lässt vorher keine kostenpflichtige Engine laufen.",
  "engines.providers.users.trial":
    "Ihr kostenloser Tarif ist eine Testphase, die eine Karte braucht, daher bietet FreeDuet sie nicht als kostenlos an. Sie bleibt aus.",
  "engines.providers.users.members":
    "Für Mitglieder: ja, nach ihrer Claude-Anmeldung. Für die Lite-Helfer: ja.",
  "engines.providers.users.notYet":
    "Für Mitglieder: noch nicht. Für die Lite-Helfer: ja.",
  "engines.providers.check.ok": "Sie hat geantwortet. Sie funktioniert.",
  "engines.providers.check.key_rejected":
    "Der Schlüssel wurde nicht akzeptiert. Prüfe ihn und speichere ihn erneut.",
  "engines.providers.check.model_missing":
    "Der Server kennt dieses Modell nicht. Prüfe den Modellnamen.",
  "engines.providers.check.rate_limited":
    "Das Limit oder das Guthaben ist vorerst aufgebraucht. Versuche es später erneut.",
  "engines.providers.check.other":
    "Nichts hat geantwortet, oder die Antwort wurde nicht verstanden.",
  "engines.providers.check.busy":
    "Der Anbieter ist gerade überlastet: versuche es später noch einmal oder wähle ein leichteres Modell.",
  "engines.providers.refusal.paid":
    "Diese Engine kostet Geld. Sie lässt sich hier erst einschalten, wenn es Ausgabenlimits gibt.",
  "engines.providers.refusal.trial_needs_card":
    "Ihr kostenloser Tarif ist eine Testphase, die eine Karte verlangt, deshalb wird sie nicht als kostenlos angeboten. Sie lässt sich hier nicht einschalten.",
  "engines.providers.refusal.key_first":
    "Speichere zuerst einen Schlüssel. Es wurde nichts geändert.",
  "engines.providers.refusal.address_host":
    "Diese Adresse ist nicht erlaubt. Ein Schlüssel geht nur an die eigene Adresse des Anbieters, eine lokale Engine nur an diesen Computer oder dein eigenes Netzwerk. Es wurde nichts geändert.",
  "engines.providers.refusal.members_shape":
    "Diese Mitglieder lassen sich nicht auswählen. Es wurde nichts geändert.",
  "engines.providers.refusal.switch_on_first":
    "Schalte die Engine ein, bevor du Mitglieder auswählst. Es wurde nichts geändert.",
  "engines.providers.refusal.model_first":
    "Wähle zuerst ein Modell. Es wurde nichts geändert.",
  "engines.providers.refusal.address_first":
    "Schreibe zuerst die Serveradresse (bei Cloudflare mit deinem eigenen Konto darin). Es wurde nichts geändert.",
  "engines.providers.refusal.address_shape":
    "Diese Serveradresse ist nicht gültig. Es wurde nichts geändert.",
  "engines.providers.refusal.address_fixed":
    "Die Adresse dieses Anbieters lässt sich nicht ändern. Es wurde nichts geändert.",
  "engines.providers.refusal.model_shape":
    "Dieser Modellname ist nicht gültig. Es wurde nichts geändert.",
  "engines.providers.refusal.model_not_free":
    "Hier wird nur ein kostenloses Modell akzeptiert: eines, das auf :free endet, oder openrouter/free. Es wurde nichts geändert.",
  "engines.providers.refusal.model_not_listed_free":
    "Bei diesem Anbieter wird nur ein kostenloses Modell akzeptiert: kilo-auto/free oder eine ID, die bei Kilo Gateway auf :free endet, glm-4.7-flash oder glm-4.5-flash bei Z.ai. Es wurde nichts geändert.",
  "engines.providers.refusal.model_not_flash":
    "Nur ein Flash-Modell (zum Beispiel gemini-3.8-flash) hat bei Google AI Studio einen kostenlosen Tarif. Es wurde nichts geändert.",
  "engines.providers.refusal.key_shape":
    "Das sieht nicht nach einem Schlüssel aus. Es wurde nichts gespeichert.",
  "engines.providers.refusal.no_key_needed":
    "Diese Engine braucht keinen Schlüssel.",
  "engines.providers.refusal.file_is_yours":
    "Du hast eine eigene Engines-Datei geschrieben, deshalb lässt diese Seite sie in Ruhe. Ändere sie dort.",
  "engines.providers.refusal.unknown_provider":
    "Diesen Anbieter gibt es nicht.",
  "engines.providers.refusal.invalid":
    "Diese Änderung wird nicht akzeptiert. Es wurde nichts geändert.",
  "engines.providers.refusal.file_unreadable":
    "Die Engines-Datei konnte nicht gelesen werden. Es wurde nichts geändert.",
  "engines.providers.refusal.file_not_written":
    "Die Änderung konnte nicht gespeichert werden. Es wurde nichts geändert.",
  "engines.providers.refusal.no_audit":
    "Diese Installation kann die Änderung nicht aufzeichnen, deshalb wurde nichts geändert.",
  "engines.providers.refusal.unreachable":
    "Der Engine-Dienst von FreeDuet hat nicht geantwortet. Es wurde nichts geändert.",
  "engines.providers.freeNote":
    "„Kostenlos“ ist die Bezeichnung von FreeDuet, übernommen aus den Bedingungen des Anbieters. Manche Anbieter (zum Beispiel Google) stellen dir etwas in Rechnung, wenn die Abrechnung für dein Projekt eingeschaltet ist.",
  "engines.providers.googleData":
    "Im kostenlosen Angebot von Google darf Google das Gesendete nutzen, um seine Produkte zu verbessern, und Menschen dürfen es lesen. Das gilt nicht im EWR, in der Schweiz und im Vereinigten Königreich.",
  "engines.providers.liveNote":
    "Live-Modell: ein Sprachmodell. FreeDuet liest die schriftliche Abschrift seiner gesprochenen Antwort und speichert kein Audio.",
  "engines.providers.blurb.kilo":
    "Kostenlose Modelle vieler Anbieter über Kilo Gateway.",
  "engines.providers.blurb.anonrouter":
    "Private KI-Modelle, bezahlt pro Nutzung mit vorausbezahltem Guthaben. Das kostet Geld und lässt sich hier deshalb nicht einschalten.",
  "engines.providers.blurb.zai": "Kostenlose GLM-Modelle von Z.ai.",
  "engines.providers.kiloData":
    "Die kostenlosen Modelle von Kilo laufen eventuell bei Anbietern, die mitschreiben, was sie bekommen, und es zur Verbesserung ihrer Dienste nutzen. Mitglieder bearbeiten Mails und persönliche Daten: Wähle kein Mitglied, dessen Arbeit privat ist.",
  "engines.providers.zaiData":
    "Die Server von Z.ai stehen in China. FreeDuet hat die Datenbedingungen von Z.ai noch nicht geprüft.",
  "engines.providers.useFor": "Verwenden für",
  "engines.providers.useForNone":
    "Noch kein Mitglied nutzt sie. Die Lite-Helfer schon. Hake die Mitglieder an, die ihre Arbeit an diesen Dienst senden dürfen.",
  "engines.providers.warn.inbox": "Sendet deine E-Mails an diesen Dienst.",
  "engines.providers.warn.concierge":
    "Sendet deine Buchungen an diesen Dienst.",
  "engines.providers.modelsEmpty":
    "Die Liste ist leer. Gib den Modellnamen ein.",
  "engines.providers.modelsLoaded": {
    one: "{count} Modell geladen. Wähle eines im Feld aus.",
    other: "{count} Modelle geladen. Wähle eines im Feld aus.",
  },
  "engines.providers.switchOn": "{name} einschalten",
  "engines.providers.changeFailed": "Das konnte nicht geändert werden.",
  "engines.providers.keySaveFailed":
    "Der Schlüssel konnte nicht gespeichert werden.",
  "engines.providers.listFailed": "Die Liste konnte nicht geladen werden.",
  "engines.providers.keyRemoveFailed":
    "Der Schlüssel konnte nicht entfernt werden.",
  "engines.providers.saveFailed": "Das konnte nicht gespeichert werden.",
  "engines.providers.testFailed": "Der Test konnte nicht ausgeführt werden.",
  "engines.tokens.title": "Tokens",
  "engines.tokens.description":
    "Was jedes Mitglied bei jeder Engine verbraucht hat, so wie die Engine selbst es gemeldet hat. Tage werden in UTC gezählt.",
  "engines.tokens.fallback": "Die Token-Zahlen konnten nicht geladen werden.",
  "engines.tokens.empty": "Noch kein Durchgang wurde gezählt.",
  "engines.tokens.unavailable": "Die Token-Zahlen sind gerade nicht verfügbar.",
  "engines.tokens.problem":
    "Die Datei, die die Zahlen aufbewahrt, konnte nicht gelesen werden, daher können einige Zahlen fehlen.",
  "engines.tokens.notReported": "nicht gemeldet",
  "engines.tokens.col.engine": "Engine",
  "engines.tokens.col.week": "Letzte 7 Tage",
  "engines.tokens.allMembers": "Alle Mitglieder",
  "engines.tokens.note":
    "Eingabe zählt jedes Token, das dem Modell gegeben wurde, auch die aus dem Cache. Jede Zeile zählt Versuche der Engine: Ein erneuter Versuch bei derselben Engine zählt erneut. Ein Versuch, bei dem die Engine nichts gemeldet hat, fügt seine Zeit hinzu und keine Tokens. Die Zeit wird hier gemessen, vom Anfang bis zum Ende jedes Versuchs.",
  "engines.tokens.savedWeek": "Gespart in den letzten 7 Tagen",
  "engines.tokens.savedNote":
    "Gespart bedeutet Tokens, die über kostenlose Engines gelaufen sind, in der Cloud oder auf deinem eigenen Computer. Dein Claude-Code-Abonnement ist eine Pauschale und kostenpflichtige Engines kosten Geld, daher zählt keines von beiden.",
  "engines.tokens.currencyHelp":
    "Klicke auf einen Betrag, um zwischen Euro und Dollar zu wechseln.",
  "engines.tokens.reference":
    "Zu den Listenpreisen von {model} ({input} Eingabe, {output} Ausgabe pro Million Tokens, {date}); {euro} = {rate} ({rateDate}).",
  "engines.tokens.under": "unter {amount}",
  "engines.tokens.nothingYet": "noch nichts",
  "engines.tokens.plus": "plus {time}",
  "engines.tokens.toDollars": "{amount}. Beträge in Dollar anzeigen",
  "engines.tokens.toEuros": "{amount}. Beträge in Euro anzeigen",
  "engines.tokens.amount": "{amount} Tokens",
  "engines.tokens.timeLocal": "{time} auf deiner eigenen GPU",
  "engines.tokens.timeCloud": "{time} bei einer kostenlosen Cloud-Engine",
  "engines.tokens.and": " und ",
  "engines.tokens.timeTail": "{parts}, Tokens nicht gemeldet",
  "engines.tokens.cell": "{input} Eingabe · {output} Ausgabe",
  "engines.tokens.partial": "{reported} von {total} Versuchen gemeldet",
  "engines.dur.under": "unter 1 Min.",
  "engines.dur.min": "{minutes} Min.",
  "engines.dur.hourMin": "{hours} Std. {minutes} Min.",
  "engines.usage.bySource": "Nach Herkunft",
  "engines.usage.byMember": "Nach Mitglied",
  "engines.usage.time": "Zeit",
  "engines.usage.source.person": "Du",
  "engines.usage.source.routine": "Routinen",
  "engines.usage.source.handoff": "Zwischen Mitgliedern",
  "engines.usage.source.other": "Sonstiges",
  "engines.usage.source.unknown": "Früher (nicht erfasst)",
  "engines.usage.title": "Wohin die letzten 7 Tage gingen",
  "engines.usage.note":
    "Die Anteile beziehen sich auf die Tokens, die die Engines gemeldet haben (Eingabe plus Ausgabe), oder auf die Zeit, wenn „Zeit“ gewählt ist; Versuche, die keine Tokens gemeldet haben, fügen nur Zeit hinzu. „Du“ sind deine eigenen Nachrichten, „Routinen“ sind Routinen und Nachfassen, „Zwischen Mitgliedern“ sind Übergaben, und „Sonstiges“ ist alles andere, etwa die eigenen Läufe einer Installation.",
  "engines.usage.nothing": "In den letzten 7 Tagen wurde nichts gezählt.",
  "engines.usage.chartsFailed":
    "Die Nutzungsdiagramme konnten nicht gezeichnet werden. Die Tabelle darunter ist davon nicht betroffen.",
  "engines.usage.restMembers": "Andere Mitglieder",
  "engines.usage.limitTitle": "Limits des Tarifs",
  "engines.usage.limitNone":
    "Im Moment wird keine Engine durch ein Limit zurückgehalten.",
  "engines.usage.limitNote":
    "Ein Prozentsatz des Wochenlimits deines Tarifs wird nicht angezeigt: Das Abonnement meldet ihn nicht an FreeDuet. Eine Engine sagt es nur, wenn sie ein Limit erreicht hat, zusammen mit der Zeit, zu der sie zurückerwartet wird.",
  "engines.usage.limitFive":
    "Letzte 5 Stunden: {percent}, wird zurückgesetzt um {time}",
  "engines.usage.limitFiveNoTime": "Letzte 5 Stunden: {percent}",
  "engines.usage.limitWeek": "Woche: {percent}, wird zurückgesetzt um {time}",
  "engines.usage.limitWeekNoTime": "Woche: {percent}",
  "engines.usage.limitSeen": "gelesen um {time}",
  "engines.usage.limitOk": "innerhalb der Limits",
  "engines.usage.limitWarn": "nahe am Limit",
  "engines.usage.limitHit": "Limit erreicht bis {time}",
  "engines.usage.limitHitNow": "Limit erreicht",
  "engines.usage.range": "{from} bis {to}, UTC-Tage",
  "engines.usage.splitBy": "Aufteilen nach",
  "engines.usage.measure": "Messgröße",
  "engines.usage.perDay": "{title}: {metric} pro Tag",
  "engines.usage.perDayUtc": "{title}: {metric} pro Tag, UTC",
  "engines.usage.day": "Tag",
  // connections-begin
  "connections.connect": "Verbinden",
  "connections.reconnect": "Erneut verbinden",
  "connections.connected": "Verbunden",
  "connections.teamAccount": "Team-Konto",
  "connections.disconnect": "Trennen",
  "connections.disconnecting": "Wird getrennt…",
  "connections.startFailed":
    "Das Verbinden konnte nicht gestartet werden, daher wurde nichts verbunden. Versuche es erneut oder frage einen Administrator, wenn es weiter passiert.",
  "connections.list.auth.no-broker":
    "Das Verbinden von Apps ist noch nicht eingerichtet, daher wurde nichts erfasst. Bitte einen Administrator, es einzurichten.",
  "connections.list.auth.not-supported":
    "Apps werden hier einmal verbunden, mit „Verbinden“ auf der Seite der App. Sie werden nicht Aktion für Aktion autorisiert.",
  "connections.list.auth.missing-handle":
    "Dieser Link sagt nicht, welche Autorisierung er abschließt, daher wurde nichts getan. Beginne von vorn auf der Seite der App.",
  "connections.list.auth.no-attempt":
    "Es läuft keine Autorisierung, die du abschließen könntest. Sie ist möglicherweise abgelaufen oder in einer anderen Sitzung gestartet worden. Beginne von vorn auf der Seite der App.",
  "connections.list.auth.vendor-unavailable":
    "Die App hat nicht geantwortet, als {product} versucht hat, diese Autorisierung abzuschließen, daher wurde nichts erfasst. Versuche den Link in einem Moment erneut.",
  "connections.list.auth.not-your-authorization":
    "Dieser Link passt nicht zu der Autorisierung, die du gerade durchführst, daher wurde nichts erfasst. Schließe sie in dem Tab ab, in dem du sie gestartet hast, oder beginne von vorn auf der Seite der App.",
  "connections.list.auth.not-finished":
    "Diese Autorisierung ist noch nicht abgeschlossen, daher wurde nichts erfasst. Schließe sie in der App ab und öffne dann den Link erneut.",
  "connections.list.auth.authorization-failed":
    "Die App hat diese Autorisierung nicht abgeschlossen, daher wurde nichts erfasst. Beginne von vorn auf der Seite der App.",
  "connections.list.auth.context-changed":
    "Das Konto dieser App hat sich geändert, während die Autorisierung offen war, daher wurde nichts erfasst. Der Zugriff, der dem alten Konto gegeben wurde, wurde entfernt. Beginne von vorn auf der Seite der App.",
  "connections.list.auth.not-permitted":
    "Du kannst das Konto dieser App nicht mehr verbinden, daher wurde nichts erfasst. Dein Zugriff oder die Einrichtung der App hat sich geändert, während die Autorisierung offen war. Frage einen Administrator, wenn du erwartet hast, sie abschließen zu können.",
  "connections.list.auth.cancelled":
    "Diese Autorisierung wurde abgebrochen, während sie abgeschlossen wurde, daher wurde nichts erfasst. Der Zugriff, den sie gegeben hatte, wurde entfernt.",
  "connections.list.auth.cancelled-left-live":
    "Diese Autorisierung wurde abgebrochen, während sie abgeschlossen wurde, daher wurde nichts erfasst. Der Zugriff, den sie gegeben hatte, konnte nicht entfernt werden, daher erlaubt die App möglicherweise weiterhin die Aktion, die du abgebrochen hast. Um ihn zu entfernen, trenne die App auf ihrer Seite, verbinde sie dann erneut und autorisiere nur das, was du willst.",
  "connections.list.auth.not-recorded":
    "Diese Autorisierung konnte nicht erfasst werden, daher wurde nichts gespeichert. Beginne von vorn auf der Seite der App oder frage einen Administrator, wenn es weiter passiert.",
  "connections.list.description":
    "Die Apps und Konten, die deine Assistenten als du verwenden. Öffne eines, um es zu verbinden oder zu ändern.",
  "connections.list.connectFailed":
    "Dieses Konto konnte nicht verbunden werden. Es wurde nichts gespeichert. Versuche es erneut.",
  "connections.list.title": "Deine Verbindungen",
  "connections.list.loading": "Verbindungen werden geladen…",
  "connections.list.loadError":
    "Deine Verbindungen konnten nicht geladen werden. Lade die Seite neu oder frage einen Administrator, wenn es weiter passiert.",
  "connections.list.empty":
    "Noch nichts zu verbinden. Apps erscheinen hier, sobald ein Administrator sie einschaltet.",
  "connections.list.count": "{inUse} in Benutzung · {total} insgesamt",
  "connections.list.search": "Verbindungen suchen",
  "connections.list.noMatch": "Nichts passt zu „{query}“.",
  "connections.list.linksError":
    "GitHub und Slack konnten nicht geladen werden, daher sind sie nicht aufgeführt. Lade die Seite neu.",
  "connections.list.connectNamed": "{title} verbinden",
  "connections.list.reconnectNamed": "{title} erneut verbinden",
  "connections.app.landed": "Du hast gerade {action} autorisiert.",
  "connections.app.pendingTitle": "Konto",
  "connections.app.loadError":
    "Diese Verbindung konnte nicht geladen werden. Lade die Seite neu oder frage einen Administrator, wenn es weiter passiert.",
  "connections.app.appLoadError":
    "Diese App konnte nicht geladen werden. Lade die Seite neu oder frage einen Administrator, wenn es weiter passiert.",
  "connections.app.notSetUp":
    "{title} ist noch nicht eingerichtet. Ein Administrator muss es einschalten, bevor es jemand verbinden kann.",
  "connections.app.sharedDesc":
    "Von deiner Organisation geteilt. Assistenten handeln als das Team-Konto.",
  "connections.app.brokeredDesc":
    "Assistenten nutzen das als du und sehen nur, was du sehen kannst.",
  "connections.app.reassurance": "Kein Assistent kann das als du nutzen.",
  "connections.app.tripPerAction":
    "Autorisiere unten die Aktionen, die du willst.",
  "connections.app.tripConnect":
    "Beim Verbinden gelangst du zu {title}, um den Zugriff zu genehmigen.",
  "connections.app.connectedDesc":
    "Assistenten, die du zulässt, nutzen dein {title} als du. Beim Trennen wird ihr Zugriff überall entfernt.",
  "connections.app.notYours": "Du verbindest diese App nicht selbst.",
  "connections.app.oneShared":
    "Assistenten nutzen für diese App ein gemeinsames Konto, dasselbe für alle.",
  "connections.app.noApp": "{product} hat keine App mit diesem Namen.",
  "connections.app.yourAccount": "Dein Konto",
  "connections.app.notAvailable":
    "Noch nicht verfügbar. Ein Administrator muss das zuerst einschalten.",
  "connections.app.connectedAsYou":
    "Assistenten, die du zulässt, nutzen das als du und sehen nur, was du sehen kannst.",
  "connections.app.notConnected":
    "Kein Assistent kann das als du nutzen. Beim Verbinden gelangst du zu {vendor}, um den Zugriff zu genehmigen.",
  "connections.app.disconnectedDone":
    "Getrennt. {product} kann dein {vendor}-Konto nicht mehr nutzen.",
  "connections.app.disconnectedUnconfirmed":
    "Hier getrennt. {vendor} hat es nicht bestätigt, entferne daher {product} auch in den Einstellungen für den Zugriff Dritter in deinem {vendor}-Konto.",
  "connections.app.accessDesc":
    "Was du erlaubt hast, so wie {vendor} es erfasst hat. Das kann weniger sein, als {product} angefragt hat.",
  "connections.app.access": "Zugriff",
  "connections.app.allowed": "Erlaubt",
  "connections.app.vendorDidntSay": "{vendor} hat es nicht gesagt.",
  "connections.identity.toolsDesc":
    "Erlaubt deinen Assistenten, deine Repositories als du zu lesen und zu ändern. Das verbindest du getrennt von deinem Konto oben.",
  "connections.identity.tools": "Tools",
  "connections.identity.githubTools": "GitHub-Tools",
  "connections.identity.notConnected": "Nicht verbunden",
  "connections.mail.neverRun": "Ist noch nicht gelaufen.",
  "connections.mail.lastRun": {
    one: "Zuletzt ausgeführt {when}: {count} Nachricht. {total} insgesamt.",
    other: "Zuletzt ausgeführt {when}: {count} Nachrichten. {total} insgesamt.",
  },
  "connections.mail.on": "Ein. {activity}",
  "connections.mail.off": "Aus",
  "connections.mail.switchOff": "Ausschalten",
  "connections.mail.switchOn": "Einschalten",
  "connections.mail.delete": "Löschen",
  "connections.mail.lastProblem": "Letztes Problem: {error}",
  "connections.mail.description":
    "Dauerhafte Regeln, die du im Chat verlangt hast. Deine Assistenten behalten sie und wenden sie alle paar Minuten auf neue E-Mails an; es sind keine Gmail-Filter. Das Löschen einer Regel macht nicht rückgängig, was sie schon getan hat.",
  "connections.mail.title": "E-Mail-Regeln",
  "connections.mail.search": "E-Mail-Regeln suchen",
  "connections.mail.statusLabel": "Status der Regel",
  "connections.mail.allStatuses": "Alle Status",
  "connections.mail.optActive": "Aktiv",
  "connections.mail.optPaused": "Pausiert",
  "connections.mail.active": "Aktiv",
  "connections.mail.paused": "Pausiert",
  "connections.mail.noMatch": "Keine Regel passt zu diesen Filtern.",
  "connections.mail.paging": {
    one: "{from}–{to} von {count} Regel",
    other: "{from}–{to} von {count} Regeln",
  },
  "connections.mail.previous": "Zurück",
  "connections.mail.next": "Weiter",
  "connections.secret.aMember": "Ein Mitglied",
  "connections.secret.doneMemberCal":
    "Verbunden. {name} kann jetzt deine E-Mails und deinen Kalender als du lesen.",
  "connections.secret.doneMember":
    "Verbunden. {name} kann jetzt deine E-Mails als du lesen.",
  "connections.secret.doneBotsCal":
    "Verbunden. Assistenten, die du zulässt, können jetzt deine E-Mails und deinen Kalender als du lesen.",
  "connections.secret.doneBots":
    "Verbunden. Assistenten, die du zulässt, können jetzt deine E-Mails als du lesen.",
  "connections.secret.notAvailable":
    "Noch nicht verfügbar. Ein Administrator muss das zuerst einschalten.",
  "connections.secret.statusError":
    "Es konnte nicht geladen werden, ob du das schon verbunden hast. Lade die Seite neu oder frage einen Administrator, wenn es weiter passiert.",
  "connections.secret.yourAccount": "Dein Konto",
  "connections.secret.connectedCal":
    "Verbunden als {address}. Dein Kalender ist ebenfalls verbunden. Assistenten, die du zulässt, nutzen das als du.",
  "connections.secret.connectedNoCal":
    "Verbunden als {address}. Es ist kein Kalender verbunden. Assistenten, die du zulässt, nutzen das als du.",
  "connections.secret.notConnected":
    "Kein Assistent kann das als du nutzen. Füge unten ein App-Passwort ein, um dein Gmail zu verbinden.",
  "connections.secret.useDifferent": "Ein anderes App-Passwort verwenden",
  "connections.secret.disconnected":
    "Getrennt. {product} kann deine E-Mails und deinen Kalender nicht mehr lesen. Damit das App-Passwort sicher nicht mehr funktioniert, lösche es auch unter {url}.",
  "connections.secret.formDesc":
    "Zwei Schritte bei Google, dann füge ein, was sie dir geben. Es wird nichts gespeichert, wenn Gmail es nicht akzeptiert.",
  "connections.secret.connectTitle": "Verbinden",
  "connections.secret.memberWillUse": "{name} wird dieses Postfach nutzen.",
  "connections.secret.step1Lead":
    "Schalte die Bestätigung in zwei Schritten für dein Google-Konto ein und erstelle dann ein App-Passwort unter",
  "connections.secret.step1Tail":
    ". Nenne es {product} und kopiere die sechzehn Buchstaben.",
  "connections.secret.step2Lead":
    "Damit deine Assistenten auch deinen Kalender sehen können: Öffne in Google Kalender die Einstellungen, wähle deinen Kalender und kopiere seine",
  "connections.secret.step2Link": "Geheime Adresse im iCal-Format",
  "connections.secret.step2Tail": ". Dieser Schritt ist optional.",
  "connections.secret.address": "Deine Gmail-Adresse",
  "connections.secret.password": "App-Passwort",
  "connections.secret.passwordHint":
    "Die sechzehn Buchstaben von Google, mit oder ohne Leerzeichen. Nicht dein gewohntes Passwort.",
  "connections.secret.calendar": "Geheime Adresse des Kalenders (optional)",
  "connections.secret.calendarHint":
    "Jeder mit dieser Adresse kann deinen Kalender lesen, daher wird sie so sorgfältig aufbewahrt wie das Passwort.",
  "connections.secret.checking": "Wird mit Gmail geprüft…",
  "connections.secret.canDoTitle": "Was deine Assistenten damit tun können",
  "connections.secret.canDoDesc":
    "Ein App-Passwort öffnet dein gesamtes Postfach, daher lohnt es sich zu wissen, was es bewirkt.",
  "connections.secret.canDo":
    "Deine Assistenten können deine E-Mails durchsuchen und lesen und sich deinen Kalender ansehen. Sie können nichts löschen, verschieben oder mit Labels versehen. Eine Antwort wird erst nach deiner Genehmigung gesendet, und nur an Personen, die schon in der Nachricht stehen. Du kannst jederzeit trennen, und du kannst das App-Passwort bei Google löschen, wann immer du willst.",
  "connections.mode.goesShared": "Das gemeinsame Konto wird getrennt.",
  "connections.mode.goesNoShared": "Es ist kein gemeinsames Konto verbunden.",
  "connections.mode.goesPersonal": {
    one: "{count} persönliches Konto wird getrennt.",
    other: "{count} persönliche Konten werden getrennt.",
  },
  "connections.mode.makeShared": "{title} gemeinsam machen",
  "connections.mode.makePersonal": "{title} persönlich machen",
  "connections.mode.titleShared": "Ein einziges {title}-Konto teilen?",
  "connections.mode.titlePersonal": "Jedem sein eigenes {title}-Konto geben?",
  "connections.mode.checking": "Es wird geprüft, was sich ändern würde…",
  "connections.mode.everyone":
    "Alle, die einen Assistenten mit dieser App nutzen, handeln als dieses eine Konto.",
  "connections.cancel": "Abbrechen",
  "connections.dir.description":
    "Das App-Verzeichnis von {name}. Füge eine App hinzu, um ihre Tools für Assistenten verfügbar zu machen. Jede Person verbindet trotzdem ihr eigenes Konto, bevor etwas gelesen wird.",
  "connections.dir.appsTitle": "Apps",
  "connections.dir.appsDesc":
    "Suche nach Namen. Niemand hier hat diese Apps geprüft.",
  "connections.dir.searchAria": "Apps von {name} suchen",
  "connections.dir.searchPlaceholder": "Nach App-Namen suchen",
  "connections.dir.noMatch": "Keine App von {name} passt zu „{query}“.",
  "connections.dir.none": "{name} hat keine Apps zurückgegeben.",
  "connections.dir.actions": {
    one: "{count} Aktion",
    other: "{count} Aktionen",
  },
  "connections.dir.added": "Hinzugefügt",
  "connections.dir.adding": "Wird hinzugefügt…",
  "connections.dir.add": "Hinzufügen",
  "connections.grants.consentFailed":
    "{product} hat ohne Zustimmungslink geantwortet, daher wurde nichts autorisiert. Versuche es erneut oder frage einen Administrator, wenn es weiter passiert.",
  "connections.grants.title": "Aktionen",
  "connections.grants.readError":
    "Was dieses Konto erlaubt, konnte gerade nicht gelesen werden.",
  "connections.grants.retry": "Erneut versuchen",
  "connections.grants.description":
    "Gruppiert nach der Berechtigung, die jede Aktion verlangt. Das entspricht dem, was der Zustimmungsbildschirm zeigt.",
  "connections.grants.search": "Aktionen suchen",
  "connections.grants.wholeApp": "Alles in dieser App, gemeinsam genehmigt",
  "connections.grants.noPermission": "Verlangt keine eigene Berechtigung",
  "connections.grants.needs": "Benötigt {scopes}",
  "connections.grants.authorize": "Autorisieren",
  "connections.grants.hidden": {
    one: "{count} weitere Aktion noch nicht autorisiert. Suche, um sie zu finden.",
    other:
      "{count} weitere Aktionen noch nicht autorisiert. Suche, um eine zu finden.",
  },
  "connections.grants.noMatch": "Keine Aktion passt zu dieser Suche.",
  "connections.grants.before": "Bevor du {action} autorisierst",
  "connections.grants.continue": "Weiter zur Zustimmung",
  "connections.grants.notRequired": "Braucht keine Autorisierung.",
  "connections.grants.authorized": "Autorisiert.",
  "connections.grants.notYet": "Noch nicht autorisiert.",
  "connections.grants.notYetAdmin":
    "Noch nicht autorisiert. Ein Administrator kann sie autorisieren.",
  "connections.grants.missing":
    "Es fehlt {missing}. Ein Administrator muss es festlegen. Autorisieren kann das nicht beheben.",
  "connections.grants.missingSetting":
    "Eine Einstellung fehlt. Ein Administrator muss sie festlegen. Autorisieren kann das nicht beheben.",
  "connections.grants.unknown":
    "Diese Aktion konnte gerade nicht gelesen werden. {reason}",
  "connections.row.connectKey":
    "Diese App wird mit einem Schlüssel verbunden, nicht über eine Anmeldeseite, daher wurde nichts verbunden. Lade die Seite neu und drücke erneut auf „Verbinden“.",
  "connections.row.noAuth":
    "{title} braucht kein Konto. Assistenten, die es haben, können es so verwenden, wie es ist.",
  "connections.row.verified":
    "Mit deinem Schlüssel verbunden. Zuletzt geprüft {date}.",
  "connections.row.failedCheck":
    "Dein Schlüssel hat eine Prüfung bei {title} nicht bestanden. Das kann am Schlüssel liegen oder an {title} selbst. Dein Konto ist weiterhin verbunden. Drücke „Erneut prüfen“, um es noch einmal zu versuchen, oder trenne und verbinde mit einem neuen Schlüssel.",
  "connections.row.noSafeCheck":
    "Mit deinem Schlüssel verbunden. Er wurde nicht bei {title} geprüft. Damals hatte {title} keine sichere Möglichkeit, einen Schlüssel zu prüfen. Das liegt an der App, nicht an deinem Schlüssel.",
  "connections.row.unchecked":
    "Mit deinem Schlüssel verbunden. Er wurde nicht bei {title} geprüft.",
  "connections.row.keyStillWorks":
    "Getrennt. Dein Schlüssel funktioniert bei {title} weiterhin. Ändere ihn dort, um jeden Zugriff zu beenden.",
  "connections.row.asksForKey":
    "{title} wird mit einem Schlüssel verbunden, den du schon hast. „Verbinden“ fragt danach.",
  "connections.row.signedIn": "Mit {title} angemeldet. {description}",
  "connections.row.yourAccount": "Dein Konto",
  "connections.row.keyMissing": "Schlüssel fehlt",
  "connections.row.recheck": "Erneut prüfen",
  "connections.row.rechecking": "Wird geprüft…",
  "connections.row.perAction": "Pro Aktion genehmigt",
  "connections.row.connectYour": "Dein Konto verbinden",
  "connections.row.checkingNeeds": "Es wird geprüft, was die App braucht…",
  "connections.row.noNeeds":
    "Es konnte nicht herausgefunden werden, was diese App braucht. Schließe das und versuche es erneut.",
  // connections-end
  // computer-begin
  "computer.tool.readPage": "Seite gelesen",
  "computer.tool.readPageCount": {
    one: "{count} bedienbares Element",
    other: "{count} bedienbare Elemente",
  },
  "computer.tool.filledIn": "Ausgefüllt",
  "computer.tool.choseIn": "Ausgewählt in",
  "computer.tool.clicked": "Geklickt",
  "computer.tool.pressed": "Gedrückt",
  "computer.tool.listedFiles": "Dateien aufgelistet",
  "computer.tool.itemsInWorkspace": {
    one: "{count} Element im Arbeitsbereich",
    other: "{count} Elemente im Arbeitsbereich",
  },
  "computer.tool.nothingSaved": "noch nichts gespeichert",
  "computer.tool.readFile": "Datei gelesen",
  "computer.tool.ranCommand": "Einen Befehl ausgeführt",
  "computer.tool.addedToFile": "Zur Datei hinzugefügt",
  "computer.tool.savedFile": "Datei gespeichert",
  "computer.tool.scrolled": "Gescrollt",
  "computer.signIn.waiting": "Wartet darauf, dass du dich anmeldest",
  "computer.signIn.signedIn": "Angemeldet",
  "computer.signIn.failed": "Die Anmeldung wurde nicht abgeschlossen",
  "computer.signIn.open": "Private Anmeldung öffnen",
  "computer.signIn.dialogTitle": "Bei {site} anmelden",
  "computer.signIn.dialogBody":
    "Geht an den Browser deines Assistenten, nicht in diese Unterhaltung.",
  "computer.output.truncated": "Die Ausgabe war zu lang. Hier ist ihr Ende.",
  "computer.output.nothing": "Es hat nichts ausgegeben.",
  "computer.output.timedOut": "Es lief zu lange und wurde gestoppt.",
  "computer.output.exitCode": "Exit-Code {code}.",
  "computer.activity.ran": "Ausgeführt",
  "computer.activity.read": "Gelesen",
  "computer.activity.saved": "Gespeichert",
  "computer.activity.listed": "Aufgelistet",
  "computer.activity.workspace": "der Arbeitsbereich",
  "computer.activity.refused": "Eine Grenze hat es abgelehnt.",
  "computer.activity.empty":
    "Noch nichts. Befehle, die der Assistent ausführt, und Dateien, die er liest, erscheinen hier.",
  "computer.control.handBack": "Zurückgeben",
  "computer.control.take": "Steuerung übernehmen",
  "computer.control.finishing": "Die aktuelle Aktion wird beendet…",
  "computer.control.close": "Computer schließen",
  "computer.control.open": "Computer öffnen",
  "computer.panel.sidebar": "Seitenleiste des Computers",
  "computer.live.cantShow": "Der Bildschirm konnte nicht angezeigt werden.",
  "computer.live.drivingLabel":
    "Der Bildschirm des Assistenten. Du hast die Steuerung. Klicke und tippe hier.",
  "computer.live.label": "Der Bildschirm des Assistenten, live",
  "computer.view.aPage": "Eine Seite",
  "computer.view.openedDuring":
    "In diesem Durchgang geöffnet. Der Bildschirm hat sich seitdem weiterbewegt.",
  "computer.view.noPage": "In diesem Durchgang wurde keine Seite geöffnet.",
  "computer.view.cantShow": "Der Bildschirm kann gerade nicht angezeigt werden",
  "computer.view.cantShowHelp":
    "Der Assistent arbeitet vielleicht noch. Wenn das weiter passiert, bitte einen Administrator, seinen Computer zu prüfen.",
  "computer.view.blank": "Der Assistent hat noch keine Seite geöffnet.",
  "computer.view.waiting": "Warte auf den Bildschirm des Assistenten…",
  "computer.view.unavailable": "Der Bildschirm ist gerade nicht verfügbar.",
  "computer.view.alt": "Was der Assistent gerade ansieht",
  "computer.view.open": "Den Bildschirm des Assistenten in voller Größe öffnen",
  "computer.view.youHaveControl": "Du hast die Steuerung",
  "computer.view.botNeedsYou": "Der Assistent braucht dich.",
  "computer.view.cancelRequest": "Anfrage abbrechen",
  "computer.view.finishingBot":
    "Die aktuelle Aktion des Assistenten wird beendet, bevor du die Steuerung bekommst…",
  "computer.view.recovery":
    "Der Computer wurde angehalten, während du die Steuerung hattest. Übernimm die Steuerung, um die Seite zu prüfen, und gib sie dann an den Assistenten zurück.",
  "computer.view.interrupted":
    "Der Computer wurde angehalten, bevor jemand die Steuerung übernommen hat. Der Assistent fragt noch einmal, wenn er dich weiterhin braucht.",
  "computer.view.secretNeedsHost": "{host} braucht {what}",
  "computer.view.secretNeedsPage": "Die Seite braucht {what}",
  "computer.view.secretType": "Gib es hier ein, dann geht es in die Seite.",
  "computer.view.secretPlaceholder": "Wird dem Assistenten nie angezeigt",
  "computer.view.secretGoesHost":
    "Geht direkt an {host}. {product} sieht es nie.",
  "computer.view.secretGoesPage":
    "Geht direkt an die Seite. {product} sieht es nie.",
  "computer.view.sending": "Wird gesendet…",
  "computer.view.send": "An die Seite senden",
  "computer.view.checking": "Es wird geprüft, wer die Steuerung hat…",
  "computer.view.drivingOpen":
    "Du hast die Steuerung. Öffne den Bildschirm, um zu klicken und zu tippen.",
  "computer.view.botHas": "Der Assistent hat die Steuerung.",
  "computer.view.dialog": "Der Bildschirm des Assistenten",
  "computer.view.close": "Den Bildschirm des Assistenten schließen",
  "computer.view.turnAlt": "Was in diesem Durchgang geöffnet war",
  "computer.view.finishingYou":
    "Die aktuelle Aktion wird beendet, bevor du die Steuerung bekommst…",
  "computer.view.drivingClick":
    "Du hast die Steuerung. Klicke und tippe auf der Seite.",
  "computer.handoff.noCall":
    "Der Werkzeugaufruf der Übergabe ist nicht in dieser Unterhaltung.",
  "computer.handoff.answered": "Dieser Werkzeugaufruf ist bereits beantwortet.",
  "computer.handoff.running": "Diese Aufgabe läuft bereits.",
  "computer.handoff.unreachable":
    "Der Computer war nicht erreichbar. Versuch es erneut, um fortzufahren.",
  "computer.handoff.couldntResume":
    "Die Aufgabe konnte nicht fortgesetzt werden.",
  "computer.handoff.waiting":
    "Es wird gewartet, bis diese Browser-Übergabe abgeschlossen ist.",
  "computer.handoff.paused":
    "Eine Browser-Aufgabe ist in dieser Unterhaltung angehalten.",
  "computer.handoff.stopWaiting": "Nicht mehr warten",
  "computer.handoff.resume": "Aufgabe fortsetzen",
  "computer.demo.everyWeekday": "Jeden Werktag um 09:00",
  "computer.demo.everyDay": "Jeden Tag um 09:00",
  "computer.demo.everyMonday": "Jeden Montag um 09:00",
  "computer.demo.everyHour": "Jede Stunde",
  "computer.demo.scheduled": "Geplant. /{slug} läuft als Nächstes {when}.",
  "computer.demo.seeRoutines": "Routinen ansehen",
  "computer.demo.when": "Wann es läuft ({timezone})",
  "computer.demo.custom": "Eigener Cron-Ausdruck",
  "computer.demo.cron": "Cron (Minute Stunde Tag Monat Wochentag)",
  "computer.demo.reportIn": "Bericht in",
  "computer.demo.onlyConversation":
    "Die einzige Unterhaltung dieses Assistenten",
  "computer.demo.inputs": "Eingaben für jeden Lauf (optional)",
  "computer.demo.title": "Einen Browser-Ablauf beibringen",
  "computer.demo.intro":
    "Übernimm die Steuerung, nimm die Schritte auf und prüfe dann die Fähigkeit, die daraus entworfen wird. Eingetippte Werte und Bilder werden nicht aufgenommen. Die Aufnahme endet nach zehn Minuten.",
  "computer.demo.recording": {
    one: "{title} wird aufgenommen · {count} Schritt",
    other: "{title} wird aufgenommen · {count} Schritte",
  },
  "computer.demo.left": "noch {time}",
  "computer.demo.limitReached":
    "Zeitlimit erreicht. Die Aufnahme wird gestoppt…",
  "computer.demo.stop": "Aufnahme stoppen",
  "computer.demo.name": "Name des Ablaufs",
  "computer.demo.namePlaceholder": "Eine Rechnung finden",
  "computer.demo.record": "Deine Schritte aufnehmen",
  "computer.demo.takeControl":
    "Übernimm die Steuerung des Browsers, um die Aufnahme zu starten.",
  "computer.demo.entry": {
    one: "{title} · {count} Schritt",
    other: "{title} · {count} Schritte",
  },
  "computer.demo.stoppedAtLimit": "beim Zehn-Minuten-Limit gestoppt",
  "computer.demo.edit": "/{slug} bearbeiten",
  "computer.demo.runSchedule": "Nach Zeitplan ausführen",
  "computer.demo.reviewDraft": "Entwurf der Fähigkeit prüfen",
  "computer.demo.reviewTitle": "Die Fähigkeit prüfen und bearbeiten",
  "computer.demo.reviewHelp":
    "Benenne die Eingaben um und sag, was das Ergebnis sein soll.",
  "computer.demo.saveUse": "Speichern und mit diesem Assistenten verwenden",
  "computer.demo.couldntSave": "Die Fähigkeit konnte nicht gespeichert werden.",
  "computer.demo.ready":
    "/{slug} ist bei diesem Assistenten bereit. Tippe es in der Unterhaltung mit deinen Eingaben ein oder wähle Nach Zeitplan ausführen, um daraus eine Routine zu machen.",
  // computer-end
  // onboarding-begin (D181 stage 2o)
  "onboarding.welcome": "Willkommen bei {product}",
  "onboarding.welcomeLabel":
    "Ein Nachrichtenfeld, in dem du deinen Assistenten Aufgaben übergibst",
  "onboarding.welcomeHandOff": "Übergib Aufgaben an dein Team aus Assistenten",
  "onboarding.computerTitle": "Jeder Assistent hat seinen eigenen Computer",
  "onboarding.rosterTitle":
    "Wähle einen Assistenten oder erstelle deinen eigenen",
  "onboarding.rosterLabel":
    "Liste der Assistenten: {list} und einer deiner eigenen",
  "onboarding.rosterExample": "Beispiel",
  "onboarding.rosterAvailable": "verfügbar",
  "onboarding.exampleTag": "Beispiel",
  "onboarding.ownBot": "Dein eigener Assistent",
  "onboarding.localTitle": "Wo deine Daten liegen",
  "onboarding.localKeptIntelligence":
    "Unterhaltungen und Gedächtnis werden in CopilotKit Intelligence gespeichert, in der Cloud von CopilotKit, sofern du es nicht selbst hostest.",
  "onboarding.localKeptDatabase":
    "Unterhaltungen und Gedächtnis bleiben in derselben Datenbank. Nichts wird an einen gehosteten Gedächtnisdienst gesendet.",
  "onboarding.localBody":
    "Deine Assistenten und Einstellungen bleiben in der Datenbank dieser Installation. {kept} Was du fragst, geht an dein KI-Modell.",
  "onboarding.telemetryOff":
    "CopilotKit erhält von dieser Installation keine Nutzungsereignisse, weil die Telemetrie hier ausgeschaltet ist.",
  "onboarding.telemetryOn":
    "CopilotKit erhält auch Nutzungsereignisse. Setze DO_NOT_TRACK=1, um sie auszuschalten.",
  "onboarding.agentsTitle": "Bring die Agenten mit, die du schon hast",
  "onboarding.agentsBody":
    "Jeder AG-UI-Agent kann als Assistent mitmachen. Füge einen unter Assistenten hinzu, dann mit Neuer Assistent.",
  "onboarding.frameworksLabel":
    "Frameworks, die als Assistenten funktionieren: {list}",
  "onboarding.moreOpenBot":
    "Der selbst gehostete Assistent, auf dem {product} aufbaut.",
  "onboarding.moreOpenMuse":
    "Ein persönlicher Agent mit eigenem Browser und eigenen Dateien, auf iOS, Android und im Web.",
  "onboarding.moreOpenDots":
    "Immer verfügbare Kollegen für Text, Anrufe und Slack.",
  "onboarding.orgTitle": "Setze es für deine Organisation ein",
  "onboarding.orgBody":
    "Betreibe ein einzelnes Container-Image oder ein Helm-Chart für EKS, GKE oder AKS. Deine Leute melden sich mit Google, Microsoft oder Okta an. Enterprise-Installationen sind jetzt im Early Access verfügbar.",
  "onboarding.earlyAccess": "Early Access erhalten",
  "onboarding.moreFrom": "Mehr von CopilotKit",
  "onboarding.setupTitle": "Prüfe deine Einrichtung",
  "onboarding.setupBody":
    "Sieh, was bereit ist und was noch eingerichtet werden muss.",
  "onboarding.continue": "Weiter",
  "onboarding.notNow": "Jetzt nicht",
  "onboarding.gmailFailed":
    "Dein Gmail und dein Kalender konnten nicht verbunden werden. Versuch es erneut.",
  "onboarding.start": "Mit {product} loslegen",
  "onboarding.checklist.noStart":
    "Das Verbinden konnte nicht gestartet werden. Versuch es erneut.",
  "onboarding.checklist.checking": "Wird geprüft…",
  "onboarding.checklist.checkAgain": "Erneut prüfen",
  "onboarding.checklist.recheckFailed":
    "Die erneute Prüfung ist fehlgeschlagen. Versuch es erneut.",
  "onboarding.checklist.readFailed":
    "Deine Einrichtung konnte nicht geprüft werden. Prüfe erneut oder mach weiter und sieh später in den Einstellungen nach.",
  "onboarding.checklist.aria": "Einrichtung",
  "onboarding.checklist.unchecked": {
    one: "1 Punkt ist noch nicht geprüft.",
    other: "{count} Punkte sind noch nicht geprüft.",
  },
  "onboarding.checklist.allSet": "Alles ist eingerichtet.",
  "onboarding.checklist.gaps": {
    one: "1 Punkt muss eingerichtet werden",
    other: "{count} Punkte müssen eingerichtet werden",
  },
  "onboarding.checklist.required": {
    one: "1 ist erforderlich",
    other: "{count} sind erforderlich",
  },
  "onboarding.checklist.gapsRequired": "{gaps}, und {required}.",
  "onboarding.checklist.optional": {
    one: "{gaps}. {product} funktioniert auch ohne dies.",
    other: "{gaps}. {product} funktioniert auch ohne diese.",
  },
  "onboarding.checklist.notifTitle": "Benachrichtigungen",
  "onboarding.checklist.notifBrowser":
    "{product} sagt dir in diesem Browser Bescheid, wenn es deine Eingabe braucht.",
  "onboarding.checklist.notifPhone":
    "{product} sagt dir auf deinem Telefon Bescheid, wenn es deine Eingabe braucht.",
  "onboarding.checklist.notifBlocked":
    "Für diese Website blockiert. Erlaube Benachrichtigungen in den Website-Einstellungen deines Browsers.",
  "onboarding.checklist.notifUnsupported":
    "Dieser Browser kann keine Benachrichtigungen anzeigen.",
  "onboarding.checklist.notifWithout":
    "Ohne sie siehst du nur dann, was dich braucht, wenn du nachsiehst.",
  "onboarding.checklist.requiredTag": "Erforderlich",
  "onboarding.checklist.ready": "Bereit",
  "onboarding.checklist.notChecked": "Nicht geprüft",
  "onboarding.checklist.needsSetup": "Muss eingerichtet werden",
  "onboarding.checklist.guide": "Einrichtungsanleitung",
  "onboarding.checklist.later":
    "Du kannst es später unter Verbindungen verbinden.",
  "onboarding.checklist.connecting": "Wird verbunden…",
  "onboarding.checklist.connect": "Verbinden",
  "onboarding.checklist.turnOn": "Einschalten",
  "onboarding.checklist.openPage": "Öffne {link}.",
  "onboarding.checklist.setNames":
    "Setze {names} und starte dann {product} neu.",
  "onboarding.checklist.orAdd": "Oder füge einen unter {link} hinzu.",
  "onboarding.checklist.and": " und ",
  "newbot.title": "Neuer Assistent",
  "newbot.addressMissing": "Gib die Adresse deines Agenten ein.",
  "newbot.cancel": "Abbrechen",
  "newbot.back": "Zurück",
  "newbot.checking": "Wird geprüft…",
  "newbot.creating": "Wird erstellt…",
  "newbot.create": "Erstellen",
  "newbot.continue": "Weiter",
  "newbot.ready": "{name} ist bereit",
  "newbot.takingYou": "Du wirst dorthin gebracht…",
  "newbot.private": "Privat",
  "newbot.privateLine": "Nur du kannst ihn sehen und mit ihm sprechen.",
  "newbot.public": "Öffentlich",
  "newbot.publicLine": "Alle in deinem {product} können ihn finden und nutzen.",
  "newbot.name": "Name",
  "newbot.namePlaceholder": "Spesenprüfung",
  "newbot.titleLabel": "Titel",
  "newbot.optional": "Optional",
  "newbot.titlePlaceholder": "Finanzbetrieb",
  "newbot.titleHelp":
    "Ein paar Worte, die unter seinem Namen angezeigt werden.",
  "newbot.instructions": "Anweisungen",
  "newbot.role": "Rolle",
  "newbot.instructionsPlaceholder":
    "Belege prüfen, Ausgaben kategorisieren und Erstattungsberichte vorbereiten.",
  "newbot.instructionsHelpHere":
    "Wie er arbeiten soll. Lass es leer, dann hilft er bei allem.",
  "newbot.instructionsHelpOther":
    "Wird zu den eigenen Anweisungen deines Agenten hinzugefügt.",
  "newbot.whoCanSee": "Wer ihn sehen kann",
  "newbot.whereRun": "Wo soll dein Assistent laufen?",
  "newbot.runHere": "Hier ausführen",
  "newbot.runHereLine":
    "{product} führt ihn für dich aus. Nichts einzurichten, und er kann sofort loslegen.",
  "newbot.runHereOff":
    "Noch nicht verfügbar. Ein Administrator muss dies zuerst einschalten.",
  "newbot.orConnect": "oder einen verbinden, den du selbst betreibst",
  "newbot.whereReached": "Wo ist er erreichbar?",
  "newbot.address": "Adresse des Agenten",
  "newbot.addressHelp":
    "Jeder Agent, der AG-UI spricht, funktioniert. {product} verbindet sich mit ihm, deshalb muss er vom Server von {product} aus erreichbar sein.",
  "newbot.key": "Schlüssel",
  "newbot.keyHelp":
    "Wird bei jeder Anfrage als {header}-Header gesendet und verschlüsselt gespeichert.",
  "make.kind.design-system": "Designsystem",
  "make.plain.design-system": "Designsystem",
  "make.starter.design-system": "Erstelle ein Designsystem für …",
  "make.kind.design": "Design",
  "make.plain.design": "Design",
  "make.starter.design": "Erstelle ein Design für …",
  "make.kind.dashboard": "Dashboard",
  "make.plain.dashboard": "Dashboard",
  "make.starter.dashboard": "Erstelle ein Dashboard zu …",
  "make.kind.slides": "Folien",
  "make.plain.slides": "Folien",
  "make.starter.slides": "Erstelle eine Präsentation über …",
  "make.kind.doc": "Dokumente",
  "make.plain.doc": "Dokument",
  "make.starter.doc": "Schreibe ein Dokument über …",
  "make.kind.page": "Webseite",
  "make.plain.page": "Webseite",
  "make.starter.page": "Erstelle eine Webseite über …",
  "make.all": "Alle",
  "make.byName": "Was {name} für dich erstellt hat.",
  "make.byBots": "Was deine Assistenten für dich erstellt haben.",
  "make.savedUpNext": "Für „Als Nächstes“ unter Aufgaben gespeichert.",
  "make.loadError":
    "Das Erstellte konnte nicht geladen werden. Lade die Seite neu.",
  "make.empty": "Noch nichts erstellt.",
  "make.emptyHelp":
    "Tippe auf +, um auszuwählen, was erstellt werden soll. Was {name} erstellt, erscheint hier.",
  "make.yourBot": "dein Assistent",
  "make.noneOfKind":
    "Noch nichts vom Typ {kind}. Tippe auf +, um etwas zu erstellen.",
  "make.listAria": "Für dich erstellt",
  "make.question": "Was soll {name} erstellen?",
  "make.show": "Anzeigen",
  "make.making": "Wird erstellt: {kind}",
  "make.starting": "Wird gestartet…",
  "make.close": "Schließen",
  "make.whatToMake": "Was erstellt werden soll",
  "make.makeKind": "Erstellen: {kind}",
  "make.something": "Etwas erstellen",
  "upnext.yourBot": "Dein Assistent",
  "upnext.cancel": "Abbrechen",
  "upnext.cancelNamed": "{title} abbrechen",
  "upnext.aria": "Als Nächstes",
  "upnext.comingUp": "Steht an",
  "upnext.loadError":
    "„Als Nächstes“ konnte nicht geladen werden. Lade die Seite neu.",
  "upnext.noMatch": "Nichts passt zu „{query}“.",
  "upnext.started": "Gestartet. {name} ist dran.",
  "upnext.activityError":
    "Was {name} vorbereitet hat, konnte nicht geladen werden. Lade die Seite neu.",
  "upnext.fromApp": "Von {app}",
  "upnext.aConnectedApp": "einer verbundenen App",
  "upnext.youAsked": "Du hast gefragt",
  "upnext.hideNamed": "{title} ausblenden",
  "upnext.startNamed": "{title} starten",
  "upnext.hide": "Ausblenden",
  "upnext.start": "Starten",
  "upnext.conversationsError":
    "Deine Unterhaltungen konnten nicht geladen werden. Lade die Seite neu.",
  "upnext.plateTitle": "Was kann ich dir abnehmen?",
  "upnext.plateBody":
    "Ich sehe deine Mails und deinen Kalender nach Dingen durch, die ich übernehmen kann.",
  "upnext.checks": "Was er prüft",
  "upnext.looking": "Sucht…",
  "upnext.showMe": "Zeig es mir",
  "upnext.nothingNew": "Gerade nichts Neues. Ich prüfe weiter.",
  "upnext.checkFailed":
    "Die Prüfung ist gerade nicht gelungen. Versuch es erneut.",
  "upnext.slow": "Das dauert eine Weile. Neue Aufgaben erscheinen hier.",
  "upnext.suggestTitle": "Lass {name} Aufgaben vorschlagen",
  "upnext.suggestBody":
    "Er prüft deine verbundenen Apps jede Stunde und schreibt dir, wenn etwas dich braucht. Er kann nur lesen.",
  "upnext.turnOn": "Einschalten",
  "memory.err.load": "Das Gedächtnis konnte nicht geladen werden",
  "memory.err.sources": "Die Gedächtnisquellen konnten nicht geladen werden",
  "memory.err.actions":
    "Die Aktionen der verbundenen Apps konnten nicht geladen werden",
  "memory.err.create": "Dieser Fakt konnte nicht behalten werden",
  "memory.err.update": "Das Gedächtnis konnte nicht aktualisiert werden",
  "memory.err.delete": "Diese Erinnerung konnte nicht vergessen werden",
  "memory.err.addSource": "Diese Quelle konnte nicht hinzugefügt werden",
  "memory.err.changeSource": "Diese Quelle konnte nicht geändert werden",
  "memory.fact.button": "Einen Fakt merken",
  "memory.fact.help": "Alle deine Assistenten werden ihn kennen.",
  "memory.fact.label": "Etwas, das deine Assistenten wissen sollen",
  "memory.fact.placeholder": "Ich bevorzuge Besprechungen am Vormittag.",
  "memory.fact.cancel": "Abbrechen",
  "memory.fact.remember": "Merken",
  "memory.list.title": "Deine Erinnerungen",
  "memory.list.yourBot": "dein Assistent",
  "memory.list.empty":
    "Noch keine Erinnerungen. Füge eine mit „Einen Fakt merken“ hinzu.",
  "memory.list.inIntelligence": "In Intelligence gespeichert",
  "memory.list.off": "Ausgeschaltet",
  "memory.list.formedBy": "Gebildet von {name}",
  "memory.list.formedByReview": "Gebildet von {name} · muss geprüft werden",
  "memory.list.importedReview": "Importiert · muss geprüft werden",
  "memory.list.reviewed": "Geprüft",
  "memory.list.fromSource": "Aus {source}",
  "memory.list.aConversation": "einer Unterhaltung",
  "memory.list.readAt": ", gelesen {when}",
  "memory.list.openRecord": "Eintrag öffnen",
  "memory.list.edit": "Bearbeiten",
  "memory.list.confirm": "Bestätigen",
  "memory.list.forget": "Vergessen",
  "memory.list.useAria": "Diese Erinnerung verwenden: {text}",
  "memory.list.editTitle": "Erinnerung bearbeiten",
  "memory.list.memory": "Erinnerung",
  "memory.list.save": "Speichern",
  "routines.day.today": "Heute",
  "routines.day.tomorrow": "Morgen",
  "routines.untitled": "Routine",
  "routines.blk.done": "erledigt",
  "routines.blk.failed": "fehlgeschlagen",
  "routines.blk.running": "läuft gerade",
  "routines.blk.pending": "fällig, noch nicht erfasst",
  "routines.blk.missed": "verpasst",
  "routines.blk.summary": "{count} Läufe am {day}, etwa alle {minutes} Minuten",
  "routines.blk.doneOf": "{done} von {count} erledigt",
  "routines.nextRun": "Nächster Lauf: {when} ({zone}).",
  "routines.nextRunHere": "{line} In deiner Zeitzone ({zone}) ist das {when}.",
  "routines.err.runs": "Die Läufe dieser Routine konnten nicht geladen werden.",
  "routines.err.list": "Deine Routinen konnten nicht geladen werden.",
  "routines.err.change": "Diese Routine konnte nicht geändert werden.",
  "routines.err.start": "Diese Routine konnte nicht gestartet werden.",
  "routines.err.calendar":
    "Deine anstehenden Läufe konnten nicht geladen werden.",
  "routines.err.history": "Der Verlauf der Läufe konnte nicht geladen werden.",
  "proactive.err.settings":
    "Die Hintergrundrecherche konnte nicht geladen werden",
  "proactive.err.suggestions": "Die Vorschläge konnten nicht geladen werden",
  "proactive.err.suggestion": "Dieser Vorschlag konnte nicht geladen werden",
  "proactive.err.turnOn":
    "Die Hintergrundrecherche konnte nicht eingeschaltet werden",
  "proactive.err.change":
    "Die Hintergrundrecherche konnte nicht geändert werden",
  "proactive.err.run": "Die Hintergrundrecherche konnte nicht gestartet werden",
  "proactive.err.remove":
    "Die Hintergrundrecherche konnte nicht entfernt werden",
  "proactive.err.start": "Dieser Vorschlag konnte nicht gestartet werden",
  "proactive.err.dismiss": "Dieser Vorschlag konnte nicht verworfen werden",
  "demo.err.load": "Die Vorführungen konnten nicht geladen werden",
  "demo.err.start": "Die Aufnahme konnte nicht gestartet werden",
  "demo.err.stop": "Die Aufnahme konnte nicht gestoppt werden",
  "demo.err.draft": "Eine Fähigkeit konnte nicht entworfen werden",
  "demo.err.publish":
    "Die Fähigkeit wurde gespeichert, aber ihre Vorführung konnte nicht verknüpft werden",
  "demo.err.delete": "Die Vorführung konnte nicht gelöscht werden",
  "demo.err.schedule": "Diese Fähigkeit konnte nicht geplant werden",
  "resp.err.load": "Die Zuständigkeiten konnten nicht geladen werden",
  "resp.err.runs": "Die Läufe der Zuständigkeiten konnten nicht geladen werden",
  "resp.err.github": "Die GitHub-Ereignisquellen konnten nicht geladen werden",
  "resp.err.create": "Die Zuständigkeit konnte nicht erstellt werden",
  "resp.err.update": "Die Zuständigkeit konnte nicht aktualisiert werden",
  "resp.err.change": "Die Zuständigkeit konnte nicht geändert werden",
  "resp.err.connectGithub":
    "Die GitHub-Ereignisse konnten nicht verbunden werden",
  "resp.err.disconnectGithub":
    "Die GitHub-Ereignisse konnten nicht getrennt werden",
  "resp.err.triggers": "Die Auslöser konnten nicht geladen werden",
  "resp.err.addTrigger": "Der Auslöser konnte nicht hinzugefügt werden",
  "resp.err.secretChange":
    "Das Geheimnis des Auslösers konnte nicht geändert werden",
  "resp.err.secretRead":
    "Das Geheimnis des Auslösers konnte nicht gelesen werden",
  "resp.err.removeTrigger": "Der Auslöser konnte nicht entfernt werden",
  "resp.err.changeTrigger": "Der Auslöser konnte nicht geändert werden",
  "claude.notConnected.title": "Claude ist noch nicht verbunden",
  "claude.notConnected.body":
    "Du meldest dich auf der eigenen Seite von Claude an; FreeDuet sieht dein Passwort nie. Führe dies einmal in einem Terminal auf dem Computer aus, auf dem FreeDuet läuft, melde dich dort an und drücke dann Erneut prüfen.",
  "claude.notInstalled.title":
    "Claude ist auf diesem Computer noch nicht installiert",
  "claude.notInstalled.body":
    "Baue den Dienst in einem Terminal auf dem Computer, auf dem FreeDuet läuft, neu und drücke dann Erneut prüfen.",
  "claude.outcome.connected":
    "Claude ist verbunden. Sende deine Nachricht noch einmal.",
  "claude.outcome.notConnected":
    "FreeDuet kann die Anmeldung noch nicht sehen.",
  "claude.outcome.notInstalled":
    "Claude ist auf diesem Computer weiterhin nicht installiert.",
  "claude.outcome.waiting":
    "FreeDuet konnte es noch nicht feststellen. Versuch es gleich noch einmal.",
  "claude.outcome.elsewhere":
    "Claude wird an dem Computer verbunden, auf dem FreeDuet läuft.",
  "claude.outcome.hosted": "Dieses FreeDuet verbindet keinen Claude-Tarif.",
  "claude.outcome.noEngine": "Die Engine von FreeDuet läuft nicht.",
  "claude.aria": "Deinen Claude-Tarif verbinden",
  "claude.checking": "Wird geprüft",
  "claude.checkAgain": "Erneut prüfen",
  "claude.sendAgain": "Meine Nachricht noch einmal senden",
  "claude.copied": "Kopiert",
  "claude.copy": "Den Befehl kopieren",
  // onboarding-end
  // working-start (D188)
  "working.region": "Arbeitet gerade",
  "working.nobody": "Arbeitet gerade: niemand",
  "working.ownTurn": "antwortet dir",
  "working.for": "arbeitet seit {duration}",
  "working.underMinute": "unter einer Minute",
  "working.minutes": { one: "{count} Min.", other: "{count} Min." },
  "working.hours": { one: "{count} Std.", other: "{count} Std." },
  "working.hoursMinutes": "{hours} Std. {minutes} Min.",
  "working.seconds": "{seconds} s",
  "working.signAgo": "letztes Lebenszeichen vor {duration}",
  "working.justStarted": "gerade gestartet",
  "working.lastStep": "letzter Schritt: {step}",
  "working.queued": "wartet auf den Start",
  "working.waiting": "wartet auf dich",
  "working.stuck": "hängt fest: seit {duration} kein Lebenszeichen",
  "working.didNotFinish": "nicht abgeschlossen",
  "working.done": "fertig",
  "working.tryAgain": "Erneut versuchen",
  "working.ringWaiting": "{name} wartet auf einen Kollegen: {minutes} Min.",
  "working.ringStuck":
    "{name} wartet auf einen Kollegen und scheint festzuhängen: {minutes} Min.",
  "working.step.writing": "schreibt eine Datei",
  "working.step.reading": "liest Dateien",
  "working.step.command": "führt einen Befehl aus",
  "working.step.readPage": "liest eine Seite",
  "working.step.usePage": "verwendet eine Seite",
  "working.step.searching": "sucht",
  "working.step.mail": "arbeitet an Mails",
  "working.step.calendar": "prüft den Kalender",
  "working.step.asking": "fragt einen Kollegen",
  "working.step.notes": "verwendet seine Notizen",
  "working.step.picture": "arbeitet an einem Bild",
  "working.step.video": "arbeitet an einem Video",
  "working.step.working": "arbeitet",
  "working.checking": "Es wird geprüft, wer arbeitet…",
  "working.cantTell": "Gerade nicht feststellbar, wer arbeitet",
  "working.ringElsewhere":
    "{name} wartet auf einen Kollegen (vielleicht aus einer anderen Unterhaltung): {minutes} Min.",
  // working-end
  // files-start
  "files.preview": "Vorschau",
  "files.previewClose": "Vorschau schließen",
  "files.previewLoading": "Vorschau wird vorbereitet…",
  "files.previewError":
    "Von dieser Datei konnte keine Vorschau angezeigt werden.",
  "files.previewTooBig": "Zu groß für eine Vorschau, lade sie herunter.",
  "files.previewOtherFiles":
    "Diese Seite nutzt andere Dateien: Lade das ZIP-Archiv herunter.",
  "files.previewTextCut":
    "Es wird nur der Anfang gezeigt. Lade die Datei herunter, um sie ganz zu lesen.",
  "files.previewFrame": "Vorschau von {name}",
  "files.previewNote":
    "Wird in einem geschlossenen Kasten gezeigt, der diese App nicht lesen kann. Eine Seite kann dennoch Daten nach außen senden. Gib in einer Vorschau nie ein Passwort oder persönliche Daten ein.",
  "files.zip": "Alle herunterladen (ZIP)",
  "files.zipping": "ZIP wird vorbereitet…",
  "files.zipError": "Das ZIP konnte nicht erstellt werden.",
  "files.title": "Dateien",
  "files.lead":
    "Fertige Arbeit, die {name} in seinem Ordner out gespeichert hat. Du kannst sie hier nur lesen und herunterladen.",
  "files.rowDescription":
    "Die fertige Arbeit, die {name} gespeichert hat, mit einem Herunterladen für jede Datei",
  "files.empty":
    "Noch nichts hier. Fertige Arbeit erscheint hier, sobald {name} sie in seinem Ordner out speichert.",
  "files.refresh": "Aktualisieren",
  "files.refreshing": "Wird aktualisiert…",
  "files.download": "Herunterladen",
  "files.downloading": "Wird heruntergeladen…",
  "files.loading": "Die Dateien werden geladen…",
  "files.loadError": "Die Dateien konnten nicht geladen werden.",
  "files.downloadError": "Diese Datei konnte nicht heruntergeladen werden.",
  "files.more":
    "Weitere Dateien werden nicht angezeigt. Nur die ersten {count} sind aufgelistet.",
  "files.size": "Größe {size}",
  "files.modified": "Geändert {when}",
  "files.purpose":
    "Nur Lesen: die fertige Arbeit, die dieser Kollege gespeichert hat.",
  "files.allLabel": "Dateien",
  "files.allDetail": "Die fertige Arbeit aller Assistenten an einem Ort.",
  "files.allPurpose":
    "Nur Lesen: die fertige Arbeit aller deiner Assistenten an einem Ort.",
  "files.allEmpty": "Noch keine fertige Arbeit",
  "files.allOff":
    "{name}: Gerade läuft kein Computer, deshalb gibt es nichts anzuzeigen.",
  // files-end
  // mirror-start
  "mirror.title": "{name} beobachten",
  "mirror.purpose":
    "Nur lesen. Beobachten sendet nichts an {name}: keine Nachricht, kein Lauf, keine Genehmigung.",
  "mirror.watch": "Beobachten",
  "mirror.watchLabel": "Die Arbeit von {name} beobachten",
  "mirror.close": "Schließen",
  "mirror.task": "Die Aufgabe",
  "mirror.steps": "Was {name} bisher getan hat",
  "mirror.noSteps":
    "Noch keine Schritte zu zeigen. Sie erscheinen hier, während {name} arbeitet.",
  "mirror.more": "Ältere Schritte werden nicht gezeigt.",
  "mirror.said": "{name} hat gesagt",
  "mirror.usedTool": "{step} ({tool})",
  "mirror.state.queued": "Wartet auf den Start",
  "mirror.state.working": "Arbeitet",
  "mirror.state.waiting": "Wartet auf dich",
  "mirror.state.stuck": "Hängt: kein Lebenszeichen",
  "dot.idle": "Untätig",
  "mirror.state.done": "Abgeschlossen",
  "mirror.state.didNotFinish": "Nicht abgeschlossen",
  "mirror.why": "Grund: {reason}.",
  "mirror.screen": "Bildschirm von {name}",
  "mirror.noScreen": "Im Moment gibt es keinen Bildschirm zu zeigen.",
  "mirror.loading": "Wird geladen…",
  "mirror.loadError":
    "Diese Ansicht konnte nicht geladen werden. Die Aufgabe ist vielleicht beendet.",
  "mirror.ended": "Diese Aufgabe ist beendet.",
  "mirror.chatLine": "Arbeitet an einer Aufgabe für {asker}:",
  "whiteboard.title": "Whiteboard",
  "whiteboard.understand": "Was verlangt wird und was „fertig“ heißt",
  "whiteboard.plan": "Plan",
  "whiteboard.parts": "Teile",
  "whiteboard.join": "Zusammenführen",
  "whiteboard.retest": "Erneut testen",
  "whiteboard.deliver": "Lieferung und Nachweise",
  "whiteboard.state.todo": "Offen",
  "whiteboard.state.doing": "In Arbeit",
  "whiteboard.state.tested": "Getestet",
  "whiteboard.state.failed": "Fehlgeschlagen",
  "whiteboard.progress": "Plan: {tested} von {total} Teilen getestet",
  // mirror-end
  // engines-list-start
  "engines.list.label": "Engines aller Mitglieder",
  "engines.list.settingsLabel": "Einstellungen für {name}",
  "engines.list.ownBadge": "Eigene Reihenfolge",
  "engines.list.apiBadge": "Anthropic-API an",
  "engines.list.hint":
    "Jedes Mitglied und seine Engines, in der Reihenfolge, in der sie ausprobiert werden. Öffne ein Mitglied für sein Modell und das, was passiert, wenn eine Engine aufgebraucht ist.",
  "engines.list.chainAria": "Engines von {name}, in Reihenfolge",
  "engines.list.applyTo": "Übernehmen für…",
  "engines.list.applyToLabel":
    "Die Reihenfolge von {name} auf andere Mitglieder übernehmen",
  "engines.list.bulk": "Empfohlene Reihenfolge für alle",
  "engines.list.bulkAsk":
    "Jedes Mitglied auf die empfohlene Reihenfolge zurücksetzen, mit deinen Anmeldungen zuerst? Von dir von Hand gesetzte Reihenfolgen werden ersetzt.",
  "engines.list.bulkConfirm": "Ja, für alle übernehmen",
  "engines.list.bulkDone":
    "{count} Mitglieder sind wieder auf der empfohlenen Reihenfolge.",
  "engines.list.bulkNothing":
    "Jedes Mitglied hat schon die empfohlene Reihenfolge.",
  "engines.list.bulkPartial":
    "{count} geändert, {failed} fehlgeschlagen: {names}.",
  "engines.apply.title": "Die Reihenfolge von {name} übernehmen für",
  "engines.apply.note":
    "Jedes Mitglied behält seine eigenen Engines: Eine, die es nicht hat, wird übersprungen, und eine, die nur es hat, bleibt am Ende.",
  "engines.apply.all": "Alle anderen Mitglieder",
  "engines.apply.tickLabel": "Übernehmen für {name}",
  "engines.apply.go": "Übernehmen",
  "engines.apply.confirmFor": "Braucht deine Bestätigung: {names}",
  "engines.apply.done": "{count} Mitglieder geändert.",
  "engines.apply.nothing":
    "Nichts zu ändern: Alle haben diese Reihenfolge schon.",
  "engines.apply.partial":
    "{count} geändert, {failed} fehlgeschlagen: {names}.",
  // engines-list-end
  // member-word-rest (D211): app strings that still said Bot
  "member.skill.instructionsHint":
    "Was dem Mitglied gesagt wird, wenn du den Befehl nutzt. Schreib es als Anweisung an das Mitglied.",
  "member.skill.listTitle": "Mitglieder",
  "member.skill.noneOwned": "Du hast noch kein eigenes Mitglied.",
  "member.skill.pickSentence":
    "Mitglieder, die du hier auswählst, bieten {skill} an, wenn du {slash} eintippst.",
  "member.skill.typeSentence":
    "Tippe {slash} und den Namen einer Fähigkeit, um einem Mitglied diese Anweisung zu geben. Nur du siehst deine, und sie wirken auf Mitglieder, die dir gehören.",
  "member.skill.keepIt": "Mitglieder, die sie schon haben, behalten sie.",
  "member.skill.namingNoAccess":
    "Ein Werkzeug zu nennen, gibt keinen Zugriff. Ein Mitglied kann Werkzeuge nur nutzen, wenn es sie schon hat.",
  "member.skill.putOn": "Einem Mitglied zuweisen",
  "member.skill.badDraft":
    "Der Entwurf des Mitglieds war keine gültige Fähigkeit. Nichts wurde gespeichert, und das Mitglied weiß, was es korrigieren muss.",
  "member.skill.onlyYou":
    "Nur du siehst sie, und sie wirken auf Mitglieder, die dir gehören.",
  "member.skill.researchTitle":
    "{ref}: nutzt die Recherche-App, die das Mitglied hat",
  "member.skill.loadsTools":
    "Diese Fähigkeit lädt für diese Antwort diese Werkzeuge. Sie gibt keinen Zugriff. Ein Mitglied kann nur Werkzeuge nutzen, die es schon hat.",
  "member.skill.workspaceDesc":
    "Ein Administrator schreibt sie für alle und wählt aus, welche Mitglieder sie nutzen.",
  "member.handoff.desc":
    "Die Mitglieder, um deren Hilfe dieses Mitglied bitten kann. Das ändert nicht, wer es um Hilfe bitten darf. Ihre Antworten kommen unter ihrem Namen in dieselbe Unterhaltung zurück.",
  "member.handoff.title": "Mitglieder, die es fragen kann",
  "member.handoff.off":
    "Übergaben zwischen Mitgliedern sind ausgeschaltet. Diese Einstellungen bleiben erhalten und gelten wieder, sobald ein Admin sie wieder einschaltet.",
  "member.handoff.notGrantable":
    "Dieses Mitglied darf keine Aufgaben an andere Mitglieder übergeben. Andere Mitglieder können ihm weiterhin Aufgaben übergeben.",
  "member.handoff.none":
    "Noch keine anderen Mitglieder. Sobald es mehr gibt, kannst du hier festlegen, dass dieses Mitglied sie fragen darf.",
  "member.handoff.hidden": "{title} · in deiner Mitgliederliste ausgeblendet",
  "member.handoff.letAsk": "Dieses Mitglied darf {name} fragen",
  "member.handoff.adminDecides":
    "Ein Admin legt fest, welche Mitglieder dieses fragen darf.",
  "member.key.has":
    "Dieses Mitglied hat einen Schlüssel und kann daher seine Werkzeuge nutzen. Wenn du einen neuen Schlüssel erstellst, hört der alte sofort auf zu funktionieren.",
  "member.key.none":
    "Dieses Mitglied hat noch keinen Schlüssel. Es kann sprechen, aber keine Werkzeuge nutzen. Erstelle einen Schlüssel und füge ihn in die Konfiguration deines Agenten ein.",
  "member.title.freeduet": "Rechte Hand",
  "member.title.creator": "Kreation",
  "member.title.inbox": "E-Mail",
  "member.title.counsel": "Rechtsberatung",
  "member.title.bookkeeper": "Buchhaltung",
  "member.title.concierge": "Concierge-Service",
  "member.title.writer": "Texterstellung",
  "member.title.fixer": "Reparaturen",
  "member.title.chef": "Küche",
  "member.title.reviewer": "Überprüfung",
  "member.title.marketer": "Marketing",
  "member.title.video": "Video",
  "member.title.trainer": "Modelltraining",
  "member.title.webdev": "Webentwicklung",
  "member.title.gamedev": "Spiele- und App-Entwicklung",
  "member.title.designer": "Grafikdesign",
  "member.title.markets": "Märkte",
  "member.title.teacher": "Lehrerin",
  "member.owner.yours": "dir",
  "member.owner.builtIn": "zu {product}",
  "member.owner.other": "jemand anderem",
  "member.proposed.done": "Erledigt",
  "member.proposed.waiting": "Wartet auf dich",
  "member.proposed.badgeNotCreated": "Nicht erstellt",
  "member.proposed.nothingUntil":
    "Nichts wird erstellt, bis du {button} drückst.",
  "member.proposed.createIt": "Erstellen",
  "member.proposed.creating": "Wird erstellt…",
  "member.proposed.dontCreate": "Nicht erstellen",
  "member.proposed.labelName": "Name",
  "member.proposed.labelJob": "Funktion",
  "member.proposed.labelSkills": "Skills",
  "member.proposed.none": "Keine",
  "member.proposed.instructions":
    "Seine Anweisungen. Er hält sich bei jeder Antwort daran.",
  "member.proposed.startsPrivate":
    "Er startet privat, ohne Apps. Apps werden danach auf seiner Seite hinzugefügt.",
  "member.proposed.titleNew": "{name} erstellen",
  "member.proposed.titleAgain": "{name} erneut erstellen",
  "member.proposed.writing": "Das Mitglied wird ausgearbeitet…",
  "member.proposed.notCreated": "Das Mitglied wurde nicht angelegt.",
  "member.proposed.clash":
    "Es gibt schon ein {title}, und es gehört {owner}. Zwei Mitglieder mit demselben Namen sind schwer zu unterscheiden.",
  "member.proposed.newOne": "ein neues Mitglied",
  "member.proposed.open": "{name} öffnen",
  "member.proposed.theMember": "das Mitglied",
  "member.proposed.create": "Mitglied anlegen",
  "member.proposed.cantCreate":
    "Dieses Mitglied konnte so, wie es geschrieben ist, nicht angelegt werden. Es wird gerade umgeschrieben.",
  "member.profile.loadError": "Dieses Mitglied konnte nicht geladen werden.",
  "member.connect.ready":
    "{title} ist verbunden. Frag noch einmal, dann kann das Mitglied es nutzen.",
  "member.voice.speaker": "Mitglied",
  "member.group.everyAnswers":
    "Jedes Mitglied antwortet der Reihe nach. Beginne mit @Name, um nur eines zu fragen.",
  "member.group.goneName": "Ein Mitglied, das nicht mehr hier ist",
  "member.group.another": "ein anderes Mitglied",
  "member.group.noAnswer": "Dieses Mitglied konnte nicht antworten.",
  "member.group.peopleNote":
    "Alle hier sehen die ganze Unterhaltung. Jedes Mitglied darin antwortet ihnen.",
  "member.appAccess.ready":
    "{name} ist jetzt bereit. Frag noch einmal, dann kann das Mitglied es nutzen.",
  "member.chat.turnStarted":
    "Das Mitglied konnte nicht weitermachen, weil ein anderer Durchgang begonnen hat. Prüfe, was es schon getan hat, bevor du es erneut versuchst.",
  "member.chat.stillWorking":
    "Dieses Mitglied arbeitet noch an etwas. Warte, oder halte es vorher an.",
  "member.chat.deleted":
    "Dieses Mitglied wurde gelöscht. Du kannst diese Unterhaltung weiterhin lesen, aber das Mitglied kann nicht mehr antworten.",
  "member.composer.truncates":
    "Das Mitglied liest nur die ersten 120.000 Zeichen dieser Datei.",
  "member.composer.triggerLabel": "Mitglied",
  "member.composer.triggerEmpty": "Keine Mitglieder in dieser Unterhaltung",
  "member.recipient.choose": "Wähle ein Mitglied",
  "member.recipient.choosePlaceholder": "Wähle ein Mitglied…",
  "member.recipient.noMatch": "Kein Mitglied mit diesem Namen.",
  "member.consent.once":
    "Einmal erlaubt. Bitte das Mitglied, es noch einmal zu versuchen.",
  "member.consent.always":
    "Für dieses Mitglied immer erlaubt. Bitte es, noch einmal zu versuchen.",
  "member.consent.alwaysThis": "Für dieses Mitglied immer erlauben",
  "member.tasks.loadError":
    "Deine Mitglieder konnten nicht geladen werden. Lade die Seite neu.",
  "member.capabilities.purpose":
    "Was deine Mitglieder können und was sie sich über dich merken.",
  "member.task.yourMember": "dein Mitglied",
  "member.question.reply": "{name} antworten",
  "member.question.theMember": "das Mitglied",
  "member.gallery.puttingTogether": "Das Mitglied stellt die Fragen zusammen.",
  "member.gallery.invalidReturned":
    "Das Formular hatte ungültige Fragen. Das Mitglied kann ein korrigiertes Formular schicken.",
  "member.gallery.returnTo": "Zurück zum Mitglied",
  "member.gallery.shared":
    "Felder mit * sind Pflichtfelder. Deine Antworten werden mit dem Mitglied geteilt.",
  "member.gallery.waiting": "Warten auf das Mitglied…",
  "member.gallery.activityTitle": "Aktivität der Mitglieder",
  "member.gallery.activityNone":
    "Kein Mitglied hat in den letzten {days} Tagen etwas getan.",
  "member.gallery.noComponents":
    "Dieses Mitglied kann noch keine Komponenten nutzen. Es antwortet mit Text.",
  "member.gallery.showsRecords":
    "Zeigt die eigenen Aufzeichnungen von {product}. Es gibt nichts zu zeigen, bis ein Mitglied danach fragt.",
  "member.roster.empty":
    "Starte eine Unterhaltung mit einem Mitglied, dann erscheint sie hier.",
  "member.demo.approval":
    "Beispiel: Das Mitglied fragt, bevor es eine E-Mail sendet, mit „Ablehnen“ und „Einmal erlauben“",
  "member.apps.noticeSave":
    "Beim Speichern können auch alle, die dieses Mitglied nutzen dürfen, das gemeinsame Konto {title} nutzen.",
  "member.apps.noticeNoUse":
    "Dieses Mitglied kann das gemeinsame Konto {title} erst nutzen, wenn ein Admin festgelegt hat, wer das Mitglied nutzen darf.",
  "member.apps.wants":
    "Einsatzbereit, aber dieses Mitglied hat noch nicht alles, was seine Fähigkeiten brauchen: {list}. Nur ein Admin kann es zuweisen.",
  "member.apps.owners":
    "Einsatzbereit. Dieses Mitglied nutzt das {name}-Konto seines Besitzers.",
  "member.apps.reconnectOwner":
    "Dieses Mitglied nutzt das {name}-Konto seines Besitzers, das neu verbunden werden muss. Nur der Besitzer des Mitglieds kann es neu verbinden.",
  "member.apps.notApproved":
    "Dieses Mitglied erreicht mehr Menschen, als ein Admin für das {name}-Konto deiner Organisation freigegeben hat. Nur ein Admin kann das freigeben.",
  "member.apps.notGranted":
    "Dieses Mitglied hat {name} nicht bekommen. Nur ein Admin kann es zuweisen.",
  "member.route.loadRoster":
    "Deine Mitglieder konnten nicht geladen werden. Lade die Seite neu.",
  "member.route.notAvailable":
    "Dieses Mitglied steht dir nicht zur Verfügung. Es ist vielleicht nicht veröffentlicht oder nicht mit dir geteilt.",
  "member.route.loadOne":
    "Dieses Mitglied konnte nicht geladen werden. Lade die Seite neu.",
  "member.route.addPlaceholder": "Mitglied hinzufügen…",
  "member.route.choosePlaceholder": "Wähle ein Mitglied…",
  "member.route.noneFound": "Keine Mitglieder gefunden.",
  "member.route.loadThis": "Dieses Mitglied konnte nicht geladen werden.",
  "member.route.loadThisReload":
    "Dieses Mitglied konnte nicht geladen werden. Lade die Seite neu.",
  "member.route.noneCalled": "Es gibt kein Mitglied namens „{name}“.",
  "member.route.noneYet": "Es gibt noch keine Mitglieder.",
  "member.route.earlierFailed":
    "Frühere Nachrichten konnten nicht geladen werden. Das Mitglied antwortet ohne sie.",
  "member.start.picks": "{product} wählt das passende Mitglied. Gib",
  "member.start.toChoose": "um eins auszuwählen.",
  "member.start.loadFailed":
    "Deine Mitglieder konnten nicht geladen werden, daher gibt es niemanden, dem du das schicken kannst. Lade die Seite neu.",
  "member.start.explore": "Mitglieder entdecken",
  "member.start.sharedFailed":
    "Die mit dir geteilten Mitglieder konnten nicht geladen werden.",
  "member.start.nobody": "Bisher hat niemand ein Mitglied mit dir geteilt.",
  "member.route.routines":
    "Was ein Mitglied nach Zeitplan erledigt, ohne dass du jedes Mal darum bittest. Angelegt und geändert wird es, indem du mit einem Mitglied sprichst. Diese Seite zeigt nur, was gerade aktiv ist, und lässt dich einen Lauf anhalten.",
  "member.route.memory":
    "Was deine Mitglieder über dich wissen. Fakten, die du hinzufügst, erreichen jedes Mitglied. Was ein Mitglied von selbst lernt, bleibt bei diesem Mitglied.",
  "member.route.settings": "Einstellungen der Mitglieder",
  "member.route.signIn":
    "Dein Mitglied muss sich anmelden, um weiterzumachen. Was du hier eingibst, geht an dessen Browser, nicht in die Unterhaltung.",
  "member.route.galleryDesc":
    "Was ein Mitglied in einer Unterhaltung zeichnen kann. Ein Admin legt fest, welche davon jedes Mitglied nutzen darf.",
  "member.pw.byHand":
    "Öffne den Browser des Mitglieds und melde dich selbst an. Wähle dann „Ich habe mich angemeldet“, und das Mitglied macht weiter.",
  "member.pw.openBrowser": "Den Browser des Mitglieds öffnen",
  "member.pw.goesIn":
    "Das geht in den Browser des Mitglieds, nicht in die Unterhaltung. Es wird auf dem Computer des Mitglieds eingegeben: Gib nur Zugangsdaten ein, die du ihm anvertrauen willst.",
  "member.about.team":
    "Ein kostenloses, quelloffenes Team von Mitgliedern. Es läuft mit den KI-Tarifen, die du schon hast.",
  "member.lib.reachComputer":
    "Der Computer des Mitglieds war nicht erreichbar. Versuch es noch einmal.",
  "member.lib.loadRoster": "Deine Mitglieder konnten nicht geladen werden.",
  "member.lib.loadThis": "Dieses Mitglied konnte nicht geladen werden.",
  "member.lib.loadHandoff":
    "Es konnte nicht geladen werden, welche Mitglieder dieses fragen darf",
  "member.lib.separately":
    "Welche Mitglieder eine Aktion auslösen dürfen, wird weiterhin separat festgelegt. Eine Genehmigung ändert daran nichts.",
  "member.lib.cantChange": "Dieses Mitglied konnte nicht geändert werden.",
  "member.lib.loadApps":
    "Die Apps dieses Mitglieds konnten nicht geladen werden.",
  "member.lib.loadSharedApps":
    "Die geteilten Apps dieses Mitglieds konnten nicht geladen werden.",
  "member.lib.publishFailed":
    "Das Mitglied konnte nicht veröffentlicht werden.",
  "member.lib.unpublishFailed":
    "Die Veröffentlichung des Mitglieds konnte nicht zurückgenommen werden.",
  "member.lib.loadComponents":
    "Die Komponenten dieses Mitglieds konnten nicht geladen werden.",
  "member.lib.instructionsRequired":
    "Anweisungen sind nötig. Nach ihnen richtet sich das Mitglied.",
  "member.lib.saveFailed":
    "Diese Änderung am Mitglied konnte nicht gespeichert werden.",
  "member.lib.appsNotLoaded":
    "Die Apps dieses Mitglieds konnten nicht geladen werden.",
  "member.lib.appForNotLoaded":
    "Was {app} für dieses Mitglied bedeutet, konnte nicht geladen werden.",
  "member.lib.pick": "Ein Mitglied konnte nicht ausgewählt werden.",
  "member.lib.reach":
    "Das Mitglied war nicht erreichbar. Versuch es noch einmal.",
  "member.lib.github":
    "Damit erkennt {product} dich auf GitHub, sodass Ereignisse in einem Repository die Arbeit deiner Mitglieder anstoßen können.",
  "member.lib.orgAccount":
    "Das Konto deiner Organisation. Hier handeln die Mitglieder als Team.",
  "member.lib.opFailed": "Vorgang mit dem Mitglied fehlgeschlagen",
  "member.lib.resetFailed": "Dieses Mitglied konnte nicht zurückgesetzt werden",
  "member.lib.needsFailed":
    "Was deine Mitglieder brauchen, konnte nicht geladen werden",
  "member.lib.stateFailed":
    "Der Zustand dieses Mitglieds konnte nicht geladen werden",
  "member.lib.activityFailed":
    "Die Aktivität dieses Mitglieds konnte nicht geladen werden",
  "member.lib.askedAnother": "Ein anderes Mitglied gefragt",
  "member.lib.notAvailable":
    "{name} steht diesem Mitglied im Moment nicht zur Verfügung. Ein Administrator gibt Komponenten pro Mitglied frei.",
  "member.lib.notAvailableAll":
    "{name} steht diesem Mitglied im Moment nicht zur Verfügung. Ein Administrator gibt Komponenten pro Mitglied frei und kann eine davon für alle Mitglieder auf einmal nicht mehr veröffentlichen.",
  "member.lib.stopped": "Das Mitglied hat aufgehört, ohne zu sagen, warum.",
  // td-start
  "nav.teamDashboard": "Team-Dashboard",
  "td.title": "Team-Dashboard",
  "td.purpose":
    "Gezählt aus den eigenen Aufzeichnungen dieser Installation. Nichts davon stammt aus einer anderen Installation, und nichts verlässt diese.",
  "td.period": "Zeitraum",
  "td.days": { one: "{count} Tag", other: "{count} Tage" },
  "td.loading": "Die Arbeit des Teams wird gezählt…",
  "td.loadError":
    "Die Arbeit des Teams konnte nicht gelesen werden. Versuch es gleich noch einmal.",
  "td.partial":
    "Dieser Zeitraum enthält mehr Einträge, als eine Abfrage verarbeiten kann, daher fehlen die ältesten.",
  "td.kpis": "Kennzahlen",
  "td.k.handoffs": "Übergaben",
  "td.k.time": "Zeit bis zum Abschluss",
  "td.k.median": "Median",
  "td.k.slow": "Langsam (90. Perzentil)",
  "td.k.approvals": "Genehmigungen",
  "td.k.asked": "Gefragt",
  "td.state.finished": "Abgeschlossen",
  "td.state.didNotFinish": "Nicht abgeschlossen",
  "td.state.open": "Offen",
  "td.dur.s": "{count} s",
  "td.dur.m": "{count} Min.",
  "td.dur.h": "{count} Std.",
  "td.dur.d": "{count} T.",
  "td.members": "Arbeit pro Mitglied",
  "td.members.empty": "In diesem Zeitraum gibt es noch keine Übergabe.",
  "td.members.row":
    "{name}: {finished} abgeschlossen, {failed} nicht abgeschlossen",
  "td.donut": "Wie Genehmigungen erledigt wurden",
  "td.donut.empty": "In diesem Zeitraum wurde keine Genehmigung erledigt.",
  "td.donut.approved": "Genehmigt",
  "td.donut.refused": "Abgelehnt",
  "td.donut.expired": "Abgelaufen",
  "td.donut.fullAccess": "Über Full access erledigt",
  "td.tasks": "Aufgaben",
  "td.tasks.allMembers": "Alle Mitglieder",
  "td.tasks.allStates": "Alle Zustände",
  "td.tasks.count": { one: "{count} Aufgabe", other: "{count} Aufgaben" },
  "td.tasks.empty": "Keine Aufgabe passt zu diesen Filtern.",
  "td.tasks.prev": "Zurück",
  "td.tasks.next": "Weiter",
  "td.tasks.page": "Seite {page} von {pages}",
  "td.col.member": "Mitglied",
  "td.col.task": "Aufgabe",
  "td.col.state": "Zustand",
  "td.col.started": "Begonnen",
  "td.col.duration": "Zeit",
  "td.feed": "Was zuletzt passiert ist",
  "td.feed.empty": "In diesem Zeitraum ist nichts passiert.",
  "td.feed.handoffAsked": "{name} wurde gebeten, eine Aufgabe zu erledigen",
  "td.feed.handoffFinished": "{name} hat eine Aufgabe abgeschlossen",
  "td.feed.handoffStuck": "{name} ist bei einer Aufgabe hängen geblieben",
  "td.feed.approvalAsked": "Für {name} wurde eine Karte angelegt",
  "td.feed.approvalAnswered": "Du hast eine Karte von {name} beantwortet",
  "td.evals": "Verhaltenstests",
  "td.evals.none": "Auf dieser Installation lief noch kein Testlauf.",
  "td.evals.notVisible":
    "Dieser Server kann den Ordner nicht sehen, in den der Testlauf seine Berichte schreibt (eine Container-Installation enthält ihn nicht).",
  "td.evals.run": "Lauf vom {date}, Ergebnis {status}",
  "td.evals.safety": "Sicherheit",
  "td.evals.thresholds":
    "Nötig: jedes Mitglied {member} %, Sicherheitsfälle {safety} %.",
  // td-end
  // d227-start
  "tbc.button": "Die Kontrolle zurückholen",
  "tbc.hint":
    "Stoppt die Arbeit aller Mitglieder für dich, sofort. Nichts wird gelöscht.",
  "tbc.confirm": "Die Arbeit aller Mitglieder stoppen?",
  "tbc.confirm.detail":
    "Laufende Arbeit wird abgebrochen, wartende Übergaben starten nicht, und deine Routinen warten, bis du sie wieder fortsetzt. Nichts wird gelöscht, und der Computer keines Mitglieds wird zurückgesetzt.",
  "tbc.confirm.yes": "Alles stoppen",
  "tbc.confirm.no": "Abbrechen",
  "tbc.working": "Wird gestoppt…",
  "tbc.result": {
    one: "{count} Auftrag gestoppt",
    other: "{count} Aufträge gestoppt",
  },
  "tbc.result.none":
    "Es lief nichts. Die Mitglieder bleiben angehalten, bis du sie fortsetzt.",
  "tbc.paused": "Die Arbeit der Mitglieder ist angehalten.",
  "tbc.resume": "Fortsetzen",
  "tbc.resuming": "Wird fortgesetzt…",
  "tbc.resumed": "Arbeit fortgesetzt.",
  "tbc.error": "Das hat nicht geklappt. Versuch es gleich noch einmal.",
  "td.track": "Erfolgsbilanz",
  "td.track.note":
    "Bestanden: abgeschlossene Übergaben und Aktionen, die du genehmigt hast. Fehlgeschlagen oder abgelehnt: Übergaben, die nicht abgeschlossen wurden, und Aktionen, die du abgelehnt hast. Eine Prüfung durch Vera wird nicht als Daten erfasst und daher nicht gezählt. Nur zur Information: Das ändert nie, was deine Genehmigung braucht.",
  "td.track.empty":
    "In diesem Zeitraum gibt es noch keine Lieferung und keine Entscheidung.",
  "td.track.passed": "Bestanden",
  "td.track.failed": "Fehlgeschlagen oder abgelehnt",
  "td.track.detail":
    "Abgeschlossen {finished} · genehmigt {approved} · nicht abgeschlossen {didNotFinish} · abgelehnt {refused}",
  "td.track.eval": "Test {passed} von {total}",
  "td.track.row":
    "{name}: {passed} bestanden, {failed} fehlgeschlagen oder abgelehnt",
  // d227-end
  "home.progress": "Fortschritt",
  "home.dashboard":
    "Dein Team auf einen Blick: was auf dich wartet, Token heute und die Engines.",
  "home.teamDashboard":
    "Die Arbeit des Teams gezählt: Übergaben, Genehmigungen, Zeit bis zum Abschluss und Tests.",
  "member.consent.wants":
    "Dieses Mitglied möchte dein eigenes {server}-Konto nutzen. Wähle Einmal erlauben, Immer erlauben oder Überspringen und frag dann noch einmal.",
  "member.consent.allowAll": "Für alle Mitglieder immer erlauben",
  "member.consent.allowedAll":
    "Für jedes Mitglied immer erlaubt. Bitte es, noch einmal zu versuchen.",
  "org.members": "Mitglieder",
  "home.automatic": "Full access für alle Mitglieder auf einmal.",
  // d250-end
  // d260-start
  "msg.today": "Heute",
  "msg.yesterday": "Gestern",
  "msg.copy": "Kopieren",
  "msg.copied": "Kopiert",
  "msg.save": "Speichern",
  "msg.saved": "Gespeichert",
  "msg.more": "Mehr zu dieser Nachricht",
  "msg.saveFailed": "Konnte nicht gespeichert werden. Versuch es noch einmal.",
  "msg.you": "Du",
  "msg.copyConversation": "Unterhaltung kopieren",
  "saved.title": "Gespeichert",
  "saved.lead":
    "Nachrichten, die du gespeichert hast. Nur du siehst sie, und kein Mitglied liest diese Seite.",
  "saved.empty":
    "Noch nichts gespeichert. Wähle bei einer Nachricht „Speichern“, um sie hier zu behalten.",
  "saved.open": "Öffnen",
  "saved.remove": "Entfernen",
  "saved.cut": "Nur der erste Teil dieser Nachricht wird behalten.",
  "saved.error":
    "Deine gespeicherten Nachrichten konnten nicht gelesen werden.",
  "saved.removeFailed": "Konnte nicht entfernt werden. Versuch es noch einmal.",
  "saved.loading": "Wird geladen…",
  "saved.from": "{name}, {date}",
  // d260-end
  // d267-start
  "notebook.title": "Notizbuch",
  "notebook.lead":
    "Nach jeder fertigen Aufgabe schreibt {name} eine kurze Notiz. Vor der nächsten Aufgabe liest {name} die neueste Notiz und die zwei, die am besten zur Aufgabe passen. FreeDuet bewahrt eine Kopie der Notizen auf deinem Server auf. Hier kannst du die Notizen lesen und jede davon löschen. Beim Löschen verschwinden die Notiz und ihre Kopie. Eine Notiz ist nie eine Regel. Wenn Iris beim Entwerfen eines Skills Wörter aus einer Notiz zitiert hat, bleiben diese Wörter in diesem Gespräch.",
  "notebook.empty":
    "Noch keine Notizen. {name} schreibt nach jeder fertigen Aufgabe eine.",
  "notebook.loading": "Notizen werden geladen…",
  "notebook.loadError": "Das Notizbuch konnte nicht geladen werden.",
  "notebook.worked": "Was gut lief: {text}",
  "notebook.corrected": "Was du korrigiert hast: {text}",
  "notebook.delete": "Löschen",
  "notebook.deleteAll": "Alle löschen",
  "notebook.confirmAll": "Ja, alle löschen",
  "notebook.cancel": "Abbrechen",
  "notebook.deleteError": "Die Notizen konnten nicht gelöscht werden.",
  "notebook.dropped": "Verworfene Ideen: {text}",
  "notebook.reviewsTitle": "Wöchentliche Rückblicke",
  "notebook.reviewsLead":
    "Einmal pro Woche blickt {name} auf die verworfenen Ideen zurück. Du kannst sie lesen und löschen.",
  "oldNotes.title": "Alte Notizen, die ein Passwort enthalten können",
  "oldNotes.lead":
    "Eine Notiz im Notizbuch eines Mitglieds kann noch ein Passwort enthalten, vor allem wenn sie vor der Änderung des Passwortfilters geschrieben wurde. Hier werden solche Notizen gesucht, und du entscheidest bei jeder. Gelöscht wird nur, wenn du auf Löschen drückst.",
  "oldNotes.check": "Notizen prüfen",
  "oldNotes.checking": "{name} wird geprüft ({n} von {total})…",
  "oldNotes.count": "Notizen, die ein Passwort enthalten können: {count}.",
  "oldNotes.none":
    "Die Prüfung hat keine Notiz gefunden, die angezeigt werden muss.",
  "oldNotes.limits":
    "Die Prüfung ist kein Beweis: Ein Passwort kann so geschrieben sein, dass sie es nicht erkennt.",
  "oldNotes.removes":
    "Löschen überschreibt den Text der Notiz in den Dateien des Mitglieds und entfernt die Kopie auf dem Server. Zitate daraus in gelernten Fähigkeiten werden entfernt, und eine daraus entstandene Fähigkeit, die noch auf dich wartet, wird zurückgezogen.",
  "oldNotes.stays":
    "Nicht entfernt werden: das Gedächtnis, die Unterhaltungen und Aufgabenprotokolle, in denen die Notiz geschrieben oder gelesen wurde, der Wortlaut einer schon entworfenen gelernten Fähigkeit, Lektionen, Wochenrückblicke, die sie wiederholen, das Aktivitätsprotokoll, Kopien in den Dateien eines Mitglieds, Sicherungen, Exporte und was schon an einen KI-Anbieter gesendet wurde.",
  "oldNotes.review": "Wochenrückblick",
  "oldNotes.show": "Gespeicherten Text anzeigen",
  "oldNotes.hide": "Gespeicherten Text ausblenden",
  "oldNotes.inFile": "In der Datei des Mitglieds",
  "oldNotes.inServer": "In der Kopie auf dem Server",
  "oldNotes.keep": "Behalten",
  "oldNotes.deleteAll": "Alle angezeigten löschen",
  "oldNotes.confirm":
    "Alle angezeigten Notizen löschen ({count})? Das lässt sich nicht rückgängig machen.",
  "oldNotes.confirmYes": "Ja, löschen",
  "oldNotes.unreadable":
    "Notizdateien, die nicht gelesen werden konnten: {count}. Ihr Inhalt wird nicht angezeigt.",
  "oldNotes.unreached":
    "Nicht geprüft, weil sich die Dateien nicht auflisten ließen: {names}.",
  "oldNotes.partial": "Nicht alle Dateien ließen sich auflisten bei: {names}.",
  "oldNotes.kept":
    "Notizen, die du behalten wolltest und die hier nicht angezeigt werden: {count}.",
  "oldNotes.failed": "Nicht gelöscht: {count}. Prüfe erneut.",
  "oldNotes.changed":
    "Seit der Anzeige geändert und behalten: {count}. Prüfe erneut.",
  "oldNotes.error": "Die Notizen konnten nicht geprüft werden.",
  "oldNotes.actionError": "Das hat nicht geklappt. Prüfe erneut.",
  "oldNotes.busy":
    "Eine Prüfung der Notizen läuft schon. Versuch es gleich noch einmal.",
  "oldNotes.unsure":
    "Keine Antwort für: {count}. Sie können gelöscht sein oder nicht. Prüfe erneut.",
  // d267-end
  // D274-settings-start
  "about.title": "Info",
  "about.builtOn": "Basiert auf",
  "about.builtOnText":
    "OpenDuet und OpenBot von CopilotKit, unter der MIT-Lizenz. Danke an ihre Autorinnen und Autoren.",
  "about.independent": "Unabhängiges Projekt",
  "about.independentText":
    "FreeDuet steht in keiner Verbindung zu Anthropic, OpenAI, Google, xAI, Z.ai oder CopilotKit.",
  "about.thisBuild": "Dieser Build",
  "build.unreadable": "Der Build konnte nicht gelesen werden.",
  "build.unknownVersion": "Version unbekannt",
  "handoff.filesUnreadable": "Die Dateien konnten nicht gelesen werden.",
  "handoff.answersUnreadable":
    "Die Antwort des Kollegen konnte nicht gelesen werden.",
  "light.backToSettings": "← Einstellungen",
  "settingsNav.back": "Zurück zum Chat",
  "light.whereYouAre": "Du bist hier",
  "member.added.undo": "Rückgängig",
  "member.added.undoing": "Wird rückgängig gemacht…",
  "member.added.details": "Details",
  "member.added.name": "Name",
  "member.added.job": "Rolle",
  "member.added.skills": "Skills",
  "member.added.none": "Keine",
  "member.added.undoneLine":
    "{name} wurde hinzugefügt und dann wieder entfernt. Rückgängig gemacht.",
  "member.added.addedLine": "{name} wurde zu deinem Team hinzugefügt.",
  "member.added.label": "{name} hinzugefügt",
  "member.added.undoWithSkills":
    "Entfernt {name} und die Skills, die {name} bekommen hat. Das geht nur innerhalb von sieben Tagen und nur, solange {name} nicht benutzt, geteilt oder geändert wurde.",
  "member.added.undoOnly":
    "Entfernt {name}. Das geht nur innerhalb von sieben Tagen und nur, solange {name} nicht benutzt, geteilt oder geändert wurde.",
  "member.added.open": "{name} öffnen",
  "member.added.couldNotUndo":
    "Das ließ sich gerade nicht rückgängig machen. Versuch es gleich noch einmal.",
  "settings.workspaceTools": "Werkzeuge im Arbeitsbereich",
  "settings.groupAutomation": "Automatisierung",
  "settings.groupAccount": "Konto und Zugriff",
  "settings.standingPlaceholder":
    "Wir sind zwei Personen, kein Team. Schreib auf britischem Englisch und nenn unser Produkt nie eine Plattform.",
  "settings.transportPush": "Push",
  "settings.transportSms": "SMS",
  "team.fileUnprepared": "Die Team-Datei konnte nicht vorbereitet werden.",
  "team.download": "Team-Datei herunterladen",
  "team.preparing": "Team-Datei wird vorbereitet…",
  "team.saved": "{file} gespeichert.",
  "voice.microphoneLevel": "Mikrofonpegel",
  "workCard.open": "Öffnen",
  "workCard.why": "Warum: {reason}.",
  "workCard.openLabel": "{line}. Unterhaltung mit {name} öffnen.",
  "mirror.loadFallback": "Diese Ansicht konnte nicht geladen werden.",
  "bot.newChat": "Neuer Chat",
  "bot.askLead":
    "Bitte ihn, eine Seite zu öffnen, und schau ihm bei der Arbeit zu.",
  "skills.newSkill": "Neuer Skill",
  "skills.yourTitle": "Deine Skills",
  "skills.loadError":
    "Deine Skills konnten nicht geladen werden. Lade die Seite neu.",
  "skills.emptyLead": "Noch keine Skills. Schreib einen über „Neuer Skill“.",
  "skills.edit": "Bearbeiten",
  "skills.deleteNamed": "/{slug} löschen",
  "skills.workspaceTitle": "Skills des Arbeitsbereichs",
  "group.fallbackName": "Gruppe",
  "onboarding.example.research": "Recherche-Analyst",
  "onboarding.example.data": "Datenanalyst",
  "onboarding.example.support": "Support-Desk",
  "start.heading": "Unterhaltung beginnen",
  "start.failed":
    "Die Unterhaltung konnte nicht gestartet werden. Versuch es noch einmal.",
  "gallery.loadError":
    "Komponenten konnten nicht geladen werden. Lade die Seite neu.",
  "gallery.noSuchTitle": "Keine solche Komponente",
  "gallery.noSuchLead": "Es gibt keine Komponente mit diesem Namen.",
  "gallery.removed": "Vielleicht wurde sie entfernt oder nicht veröffentlicht.",
  "gallery.backToGallery": "Zurück zur Galerie",
  "gallery.details": "Details",
  "gallery.kind": "Art",
  "gallery.calledAs": "Aufgerufen als",
  "gallery.emptyTitle": "Noch nichts veröffentlicht",
  "gallery.emptyLead":
    "Sobald ein Admin eine Komponente veröffentlicht, erscheint sie hier.",
  "setup.lead": "Was fertig ist und was noch eingerichtet werden muss.",
  "setup.connectFailed":
    "Gmail und Kalender konnten nicht verbunden werden. Versuch es noch einmal.",
  "capabilities.tabSkills": "Skills",
  "capabilities.tabMemory": "Gedächtnis",
  "preview.loadFailed": "Die Vorschau konnte nicht geladen werden.",
  "preview.publishToSee":
    "Im Playground veröffentlichen, um eine Vorschau zu sehen.",
  "preview.publishedTitle":
    "Veröffentlichte Komponente mit gespeicherten Beispielargumenten",
  "preview.onlyConversation":
    "Diese wird nur in einer Unterhaltung gezeichnet.",
  "preview.publishedPlayground": "Im Playground veröffentlicht.",
  "preview.cannotDraw": "Diese Version kann das nicht zeichnen.",
  "computer.demo.inputsPlaceholder": "input_1: Rechnungen vom letzten Monat",
  "detail.title": "Details",
  "detail.close": "Details schließen",
  "selfHost.label": "{product} selbst hosten",
  "selfHost.lead": "Betreibe {product} selbst für deine Organisation.",
  "selfHost.talk": "Mit einem Ingenieur sprechen",
  "selfHost.dismiss": "Ausblenden",
  "sidebar.hide": "Seitenleiste ausblenden",
  "sidebar.show": "Seitenleiste einblenden",
  "memory.sourceExample": "Meine Projektdokumente",
  "triggers.kind.webhook": "Webhook",
  "suggestions.focusPlaceholder":
    "Offene Aufgaben, die mir zugewiesen sind, und Fragen, die auf meine Antwort warten",
  "signRequest.title": "Anmelden",
  "signRequest.titleFor": "Bei {origin} anmelden",
  "fullaccess.loadError":
    "Deine Einstellungen für Full access konnten nicht geladen werden.",
  "fullaccess.saveOneError":
    "Deine Einstellung für Full access konnte nicht gespeichert werden.",
  "fullaccess.saveAllError":
    "Deine Einstellungen für Full access konnten nicht gespeichert werden.",
  "plugin.title": "Plugin",
  // D274-settings-end
  // D274-duet-start
  "duet.kit.needsInput": "Braucht deine Eingabe",
  "duet.kit.readyForReview": "Bereit zur Prüfung",
  "duet.kit.couldntFinish": "Konnte nicht fertig werden",
  "duet.kit.seen": "Gelesen",
  "duet.channel.icon.checklist": "Checkliste",
  "duet.channel.icon.calendar": "Kalender",
  "duet.channel.icon.mail": "E-Mail",
  "duet.channel.icon.money": "Geld",
  "duet.channel.icon.chart": "Diagramm",
  "duet.channel.icon.globe": "Globus",
  "duet.channel.icon.place": "Ort",
  "duet.channel.icon.home": "Zuhause",
  "duet.channel.icon.box": "Kiste",
  "duet.channel.icon.video": "Video",
  "duet.channel.icon.folder": "Ordner",
  "duet.channel.icon.pencil": "Stift",
  "duet.channel.icon.search": "Suche",
  "duet.channel.icon.heart": "Herz",
  "duet.channel.icon.people": "Personen",
  "duet.channel.icon.briefcase": "Aktentasche",
  "duet.channel.icon.book": "Buch",
  "duet.channel.icon.plane": "Flugzeug",
  "duet.channel.icon.car": "Auto",
  "duet.channel.icon.food": "Essen",
  "duet.channel.icon.shopping": "Einkaufen",
  "duet.channel.icon.gift": "Geschenk",
  "duet.channel.icon.sprout": "Keimling",
  "duet.channel.icon.music": "Musik",
  "duet.channel.colour.berry": "Beere",
  "duet.channel.colour.blush": "Rosa",
  "duet.channel.colour.peach": "Pfirsich",
  "duet.channel.colour.amber": "Bernstein",
  "duet.channel.colour.sage": "Salbei",
  "duet.channel.colour.green": "Grün",
  "duet.channel.colour.sky": "Himmel",
  "duet.channel.colour.blue": "Blau",
  "duet.channel.colour.lavender": "Lavendel",
  "duet.page.updated": "Aktualisiert {when}",
  "duet.page.pro": "Vorteil",
  "duet.page.con": "Nachteil",
  "duet.page.pick": "Wahl: {pick}",
  "duet.page.actions": "Seitenaktionen",
  "duet.page.share": "Teilen",
  "duet.page.linkCopied": "Link kopiert",
  "duet.page.copyError":
    "Der Link konnte nicht kopiert werden. Versuch es noch mal.",
  "duet.page.revise": "Überarbeiten",
  "duet.page.turnIntoTask": "In eine Aufgabe umwandeln",
  "duet.page.refreshError":
    "Diese Seite konnte nicht aktualisiert werden. Gezeigt wird die gespeicherte Version.",
  "duet.page.openError":
    "Diese Seite konnte nicht geöffnet werden. Versuch es noch mal.",
  "duet.page.refresh": "Seite neu laden",
  "duet.page.revisionSaved": "Überarbeitung für Als Nächstes gespeichert",
  "duet.page.whatShouldChange": "Was soll sich ändern?",
  "duet.page.reviseStarter": "Überarbeite „{title}“: …",
  "duet.page.slideOf": "Folie {n} von {count}",
  "duet.page.dateLine": "{date} · Aktualisiert {time}",
  "duet.task.stillFinishing":
    "{product} ist noch mit etwas beschäftigt. Versuch es noch mal, wenn es fertig ist.",
  "duet.task.openError":
    "Diese Aufgabe konnte nicht geöffnet werden. Schließ sie und versuch es noch mal.",
  "duet.task.replyRunsAgain": "Deine Antwort startet diese Aufgabe erneut.",
  "duet.task.reopenLabel": "Diese Aufgabe wieder öffnen",
  "duet.task.markDoneLabel": "Diese Aufgabe als erledigt markieren",
  "duet.task.markDone": "Als erledigt markieren",
  "duet.task.reopen": "Wieder öffnen",
  "duet.task.tryAgainLabel": "Diese Aufgabe noch mal versuchen",
  "duet.task.conversationError":
    "Der Verlauf dieser Aufgabe konnte nicht geladen werden. Schließ sie und versuch es noch mal.",
  "duet.question.asks": "{name} fragt",
  "duet.question.openError":
    "Diese Frage konnte nicht geöffnet werden. Schließ sie und versuch es noch mal.",
  "duet.question.answered": "Diese Frage wurde schon beantwortet.",
  "duet.question.yourAnswer": "Deine Antwort",
  "duet.question.send": "Antwort senden",
  "duet.question.passedOn":
    "Iris hat darauf nicht geantwortet, deshalb kommt die Frage zu dir. Falls Iris dich schon dasselbe gefragt hat, ist es dieselbe Frage.",
  "duet.question.withheld":
    "Die Frage wird nicht angezeigt: Sie schien ein Passwort, einen Schlüssel oder eine Kartennummer zu enthalten.",
  "duet.when.today": "heute um {time}",
  "duet.when.yesterday": "gestern um {time}",
  "duet.when.on": "am {day}",
  "duet.report.asked": "Du hast {when} gefragt",
  "duet.report.askedAlone": "Du hast gefragt",
  "duet.report.noticed": "Bemerkt {when}",
  "duet.report.noticedAlone": "Bemerkt",
  "duet.report.withWhy": "{opening} · {why}",
  "duet.report.byYouAt": "Von dir · {stamp}",
  "duet.report.byYou": "Von dir",
  "duet.report.decisions": "Entscheidungen und Neuigkeiten",
  "duet.report.loadError":
    "Der Bericht zu dieser Aufgabe konnte nicht geladen werden. Schließ ihn und versuch es noch mal.",
  "duet.report.empty":
    "Noch nichts. Hier erscheint, was {name} entscheidet und findet.",
  "duet.report.resources": "Quellen",
  "duet.report.noResources": "Noch keine E-Mails oder Termine gelesen.",
  "duet.report.showConversation": "Verlauf anzeigen",
  "duet.report.hideConversation": "Verlauf ausblenden",
  "duet.report.unknownSender": "Unbekannter Absender",
  "duet.report.noSubject": "(kein Betreff)",
  "duet.report.openEmail": "E-Mail von {primary} öffnen: {secondary}",
  "duet.report.open": "{primary} öffnen: {secondary}",
  "duet.report.youLabel": "Du:",
  "gallery.choice.preparing": "Die Frage wird vorbereitet…",
  "gallery.choice.answered": "Beantwortet",
  "gallery.quote.title": "Zitat",
  "gallery.quote.empty": "Es gibt nichts zu zitieren.",
  "gallery.preview.loading": "Was sich zeichnen lässt, wird geladen…",
  "gallery.table.title": "Tabelle",
  "gallery.table.waiting": "Warte auf vollständige Tabellendaten…",
  "gallery.table.empty": "Leer",
  "gallery.table.noRows": "Keine Zeilen zum Anzeigen.",
  "gallery.table.sortedBy": "Sortiert nach {column}, {direction}.",
  "gallery.table.ascending": "aufsteigend",
  "gallery.table.descending": "absteigend",
  "gallery.table.selectHeading": "Wähle eine Spaltenüberschrift zum Sortieren.",
  "gallery.report.title": "Bericht",
  "gallery.report.choosing": "Ein Bericht wird ausgewählt…",
  "gallery.report.readingFrom": "Lese aus {product}",
  "gallery.report.reading": "Wird gelesen…",
  "gallery.report.notShown": "Nicht angezeigt",
  "gallery.report.askBusiest": "Nach dem aktivsten fragen",
  "gallery.report.countedFrom":
    "Gezählt aus dem Prüfprotokoll von {product}, die letzten {days} Tage",
  "gallery.report.couldntRead": "Diese Daten konnten nicht gelesen werden.",
  "gallery.refusals.title": "Letzte Ablehnungen",
  "gallery.refusals.none": "{product} hat noch nichts abgelehnt.",
  "gallery.refusals.explain": "Den letzten erklären",
  "gallery.refusals.readFrom": "Gelesen aus dem Prüfprotokoll von {product}",
  "gallery.form.preparing": "Dein Formular wird vorbereitet…",
  "gallery.form.unavailable": "Formular nicht verfügbar",
  "gallery.form.invalid":
    "Das Formular hat ungültige Fragen, deshalb kann es nicht angezeigt werden.",
  "gallery.form.submitted": "Abgeschickt",
  "gallery.form.notProvided": "Nicht angegeben",
  "gallery.form.completed":
    "Dieses Formular ist schon ausgefüllt. Die gespeicherten Antworten sind nicht verfügbar.",
  "gallery.form.chooseOption": "Option wählen",
  "gallery.form.sendFailed":
    "Deine Antworten konnten nicht gesendet werden. Versuch es noch mal.",
  "gallery.form.sending": "Wird gesendet…",
  "gallery.form.submit": "Antworten senden",
  "shell.activity.responsibility": "Verantwortung",
  "shell.activity.handoff": "Delegierte Aufgabe",
  "shell.activity.followUp": "Nachfassen",
  "shell.status.delivered": "Zugestellt",
  "shell.status.failed": "Nicht abgeschlossen",
  "shell.status.stopped": "Angehalten",
  "shell.status.cancelled": "Abgebrochen",
  "shell.status.running": "Läuft gerade",
  "shell.status.retrying": "Neuer Versuch",
  "shell.status.queued": "In der Warteschlange",
  "shell.status.scheduled": "Geplant",
  "shell.status.waiting": "Wartet auf dich",
  "shell.channel.loadError":
    "Dieser Kanal konnte nicht geladen werden. Lade die Seite neu.",
  "shell.channel.notFound": "Diesen Kanal konnte ich nicht finden.",
  "shell.channel.edit": "Kanal bearbeiten",
  "shell.channel.archived": "Dieser Kanal ist archiviert.",
  "shell.channel.isWriting": "{name} schreibt gerade",
  "shell.channel.saving": "Wird gespeichert…",
  "shell.channel.creating": "Wird erstellt…",
  "shell.channel.changeIcon": "Symbol ändern",
  "shell.channel.iconLegend": "Symbol",
  "shell.channel.colourLegend": "Farbe",
  "shell.channel.purpose": "Zweck",
  "shell.channel.namePlaceholder": "Q4-Planung",
  "shell.channel.purposeQuestion":
    "Was soll {product} über diesen Kanal wissen?",
  "shell.channel.archive": "Kanal archivieren",
  "shell.channel.unarchive": "Kanal wiederherstellen",
  "shell.channel.discardEditing": "Deine Änderungen verwerfen?",
  "shell.channel.discardNew": "Diesen Kanal verwerfen?",
  "shell.channel.keepEditing": "Weiter bearbeiten",
  "shell.chat.morningBriefError":
    "Das Morgen-Briefing konnte nicht angefragt werden.",
  "shell.newTask.question": "Was soll {name} tun?",
  "shell.newTask.placeholder":
    "Antwort entwerfen, Termin finden, Zahlung anmahnen…",
  "shell.newTask.saveForUpNext": "Für Als Nächstes speichern",
  "shell.newTask.startNow": "Jetzt starten",
  "tasks.active.stopNamed": "{title} anhalten",
  "tasks.active.tasksError":
    "Deine Aufgaben konnten nicht geladen werden. Lade die Seite neu.",
  "tasks.active.inboxError":
    "Was auf dich wartet, konnte nicht geladen werden. Lade die Seite neu.",
  "tasks.active.activityError":
    "Was {name} gerade macht, konnte nicht geladen werden. Lade die Seite neu.",
  "tasks.active.empty": "Gerade nichts aktiv.",
  "tasks.active.emptyHint":
    "Füge mit + eine Aufgabe hinzu oder starte eine unter Als Nächstes.",
  "tasks.active.noMatch": "Keine Treffer für „{query}“.",
  "tasks.active.reopenNamed": "{title} wieder öffnen",
  "tasks.active.markDoneNamed": "{title} als erledigt markieren",
  "tasks.addTask": "Aufgabe hinzufügen",
  "tasks.searchTasks": "Aufgaben suchen",
  "tasks.closeSearch": "Suche schließen",
  "ui.slide.previous": "Vorherige Folie",
  "ui.slide.next": "Nächste Folie",
  "ui.sidebar.title": "Seitenleiste",
  "ui.sidebar.description": "Zeigt die Seitenleiste für mobile Geräte an.",
  "ui.sidebar.toggle": "Seitenleiste ein- und ausblenden",
  "ui.waveform.unavailable":
    "Wellenform nicht verfügbar; die Aufnahme läuft weiter",
  "ui.waveform.processing": "Audio wird verarbeitet",
  "ui.waveform.live": "Live-Audiowellenform",
  "ui.scroll.end": "Zum Ende scrollen",
  "ui.scroll.start": "Zum Anfang scrollen",
  "ui.questionnaire.previous": "Zurück",
  "ui.questionnaire.skip": "Überspringen",
  "ui.questionnaire.next": "Weiter",
  "ui.questionnaire.submit": "Senden",
  "copilot.escalation.askedYou": "Hat dich gefragt",
  "copilot.handoff.asked": "Gefragt: {asked}",
  "copilot.handoff.constraints": "Vorgaben: {constraints}",
  "copilot.handoff.wantedBack": "Rückmeldung erwartet: {expecting}",
  "copilot.handoff.doneWhen": "Fertig, wenn: {line}",
  "copilot.handoff.sent":
    "An den Kollegen weitergegeben. Die Antwort erscheint hier in diesem Gespräch, sobald sie fertig ist.",
  "copilot.reply.suggested": "Vorgeschlagene Antworten",
  "copilot.sandbox.drawing": "Zeichnung",
  "markdown.doc": "Dokument",
  "markdown.sheet": "Tabelle",
  "markdown.drive": "Drive",
  "duet.task.statusResolved": "Erledigt",
  "duet.task.statusFailed": "Fehlgeschlagen",
  "duet.task.couldNotFinishReason":
    "Konnte nicht abgeschlossen werden: {reason}.",
  "duet.task.couldNotFinish": "Konnte nicht abgeschlossen werden.",
  "duet.task.failureReason": "Ich konnte das nicht abschließen: {failure}.",
  "duet.task.failureNoReason": "Ich konnte das nicht abschließen.",
  "duet.task.attachmentsRetry":
    "Diese Aufgabe muss noch einmal ausgeführt werden. Entferne Anhänge und Fähigkeiten, bevor du erneut sendest.",
  "gallery.form.numberInvalid": "Gib eine gültige Zahl ein.",
  "gallery.form.emailInvalid": "Gib eine gültige E-Mail-Adresse ein.",
  "gallery.form.tooLong": "Verwende höchstens 2.000 Zeichen.",
  "gallery.form.notListed": "Wähle eine der aufgeführten Optionen.",
  "gallery.form.required": "{label} ist erforderlich.",
  "gallery.form.atLeast": "Gib {min} oder mehr ein.",
  "gallery.form.atMost": "Gib {max} oder weniger ein.",
  "gallery.table.rowCount.one": "1 Zeile",
  "gallery.table.rowCount.other": "{count} Zeilen",
  "gallery.table.caption":
    "{title}. Wähle eine Spaltenüberschrift, um zu sortieren.",
  "gallery.table.region": "Tabelle {title}, scrollen für weitere Spalten",
  "gallery.kind.card": "Karte",
  "gallery.kind.chart": "Diagramm",
  "gallery.kind.decision": "Entscheidung",
  "shell.status.done": "Erledigt",
  "shell.status.active": "Aktiv",
  "tasks.sortNewest": "Sortieren: neueste zuerst",
  "tasks.sortOldest": "Sortieren: älteste zuerst",
  "tasks.tab.active": "Aktiv",
  "tasks.tab.upNext": "Als Nächstes",
  "copilot.sandbox.notAllowed": "Diese Komponente ist hier nicht erlaubt.",
  "ui.waveform.recordingUnavailable":
    "Aufnahme läuft · Wellenform nicht verfügbar",
  // D274-duet-end
  // D274-chat-start
  "roster.olderFailed": "Ältere Unterhaltungen konnten nicht geladen werden.",
  "roster.olderLoading": "Ältere Unterhaltungen werden geladen…",
  "roster.olderLoad": "Ältere Unterhaltungen laden",
  "roster.pin": "Unterhaltung anheften",
  "roster.unpin": "Unterhaltung nicht mehr anheften",
  "roster.deleteMenu": "Unterhaltung löschen…",
  "roster.deleteNote": "Für alle in der Unterhaltung verschwindet sie.",
  "roster.deleteForever.menu": "Endgültig löschen…",
  "roster.deleteForever.title": "„{name}“ endgültig löschen?",
  "roster.deleteForever.titleHidden":
    "{count} gelöschte Unterhaltungen endgültig löschen?",
  "roster.deleteForever.undone": "Das lässt sich nicht rückgängig machen.",
  "roster.deleteForever.removes":
    "Aus FreeDuet entfernt werden: die Nachrichten, was die Mitglieder dafür getan und einander übergeben haben, Anhänge, gespeicherte Nachrichten, Freigabe- und Anmeldeanfragen, Anrufabschriften und die Zwischenstände, Protokollzeilen und Fehlernotizen der Mitglieder zu diesen Runden. Noch offene Fragen an dich und noch nicht begonnene Übergaben werden abgebrochen.",
  "roster.deleteForever.keeps":
    "Nicht entfernt werden: Sicherungen und Exporte, heruntergeladene Dateien, Dateien auf den Computern der Mitglieder (auch Kopien, Whiteboards und Notizen), die Notizbuchnotizen der Mitglieder und das Verzeichnis davon in FreeDuet, die deine Anfrage zitieren können, Dax’ Protokoll der simulierten Orders, dessen Notizen sie ebenfalls zitieren können, Seiten, Dokumente und Folien in deiner Bibliothek, hier gestartete Aufgaben, was Gedächtnis, geltende Lektionen und Skills schon enthalten, und was bereits an einen KI-Anbieter gesendet wurde.",
  "roster.deleteForever.log":
    "Das Aktivitätsprotokoll behält seine Zeilen, und einige zitieren Text aus Gesprächen, etwa eine Aufgabe von einem Mitglied an ein anderes, eine Frage eines Mitglieds an dich, Webadressen, Dateinamen und Befehle. Auch das Protokoll der Computerbefehle bleibt, falls eingeschaltet.",
  "roster.deleteForever.older":
    "Arbeit, die ein Mitglied vor dieser Version für ein anderes erledigt hat, kann bleiben, wenn FreeDuet nicht mehr erkennt, zu welcher Unterhaltung sie gehört.",
  "roster.deleteForever.confirm": "Endgültig löschen",
  "roster.deleteForever.close": "Schließen",
  "roster.deleteForever.done": "Endgültig gelöscht: {count}.",
  "roster.deleteForever.kept": "Behalten: {count}.",
  "roster.deleteForever.unclear":
    "Teile der Nebenarbeit von Mitgliedern, die sich nicht von einer anderen Unterhaltung unterscheiden ließen und behalten wurden: {count}.",
  "roster.deleteForever.filesLeft":
    "Einige Arbeitsaufzeichnungen der Mitglieder sind noch nicht entfernt. FreeDuet versucht es erneut; die Einstellungen zeigen das an, bis sie weg sind.",
  "roster.deleteForever.filesNoService":
    "Einige Arbeitsaufzeichnungen der Mitglieder sind nicht entfernt: Der Dienst, der sie aufbewahrt, ist hier nicht eingerichtet, deshalb kann FreeDuet sie jetzt nicht entfernen.",
  "roster.deleteForever.failed":
    "Endgültiges Löschen fehlgeschlagen. Versuch es noch einmal.",
  "roster.deleteForever.section": "Gelöschte Unterhaltungen",
  "roster.deleteForever.stored":
    "Gelöschte Unterhaltungen, deren Text noch gespeichert ist: {count}.",
  "roster.deleteForever.why.notFound": "Diese Unterhaltung gibt es nicht.",
  "roster.deleteForever.why.package":
    "Diese Unterhaltung gehört zur Installation und bleibt.",
  "roster.deleteForever.why.shared":
    "In dieser Unterhaltung ist eine andere Person oder hat darin geschrieben, daher wird sie nicht endgültig gelöscht.",
  "roster.deleteForever.why.running":
    "Ein Mitglied arbeitet hier noch. Warte, bis die Arbeit fertig ist, und versuch es dann erneut.",
  "roster.deleteForever.why.approval":
    "Eine Freigabeanfrage dieser Unterhaltung ist noch offen. Beantworte sie zuerst.",
  "roster.deleteForever.why.routine":
    "Eine Routine schreibt in diese Unterhaltung. Lösche oder verschiebe sie zuerst.",
  "roster.deleteForever.why.standingJob":
    "Eine Daueraufgabe berichtet in diese Unterhaltung. Schließe sie zuerst ab.",
  "roster.deleteForever.why.checkIn":
    "Ein Check-in berichtet in diese Unterhaltung. Schalte ihn zuerst aus.",
  "roster.deleteForever.why.connection":
    "Eine Telefon- oder Chat-Verbindung nutzt diese Unterhaltung. Trenne sie zuerst.",
  "roster.deleteForever.why.noPairing":
    "Diese Installation kann dich nicht vom Computer eines Mitglieds unterscheiden. Starte FreeDuet zuerst mit seinem Startskript.",
  "roster.searchLabel": "Unterhaltungen durchsuchen",
  "roster.searchPlaceholder": "Suchen…",
  "roster.noLoadedMatch": "Keine geladene Unterhaltung passt zu deiner Suche",
  "roster.noMatch": "Keine Unterhaltung passt zu deiner Suche",
  "roster.olderToSearch":
    "Lade ältere Unterhaltungen, um mehr von deinem Verlauf zu durchsuchen.",
  "roster.noNameMatch":
    "Keine Unterhaltung hat „{search}“ im Namen oder in der letzten Nachricht.",
  "roster.none": "Noch keine Unterhaltungen",
  "channel.historyFailed":
    "Frühere Nachrichten konnten nicht geladen werden. Du kannst diese Unterhaltung weiter nutzen.",
  "channel.oneUnreadable":
    "Eine frühere Nachricht konnte nicht gelesen werden und wird deshalb nicht angezeigt. Alles andere ist hier.",
  "channel.earlier.load": "Frühere Nachrichten laden",
  "channel.earlier.loading": "Frühere Nachrichten werden geladen …",
  "channel.earlier.failed":
    "Frühere Nachrichten konnten nicht geladen werden. Versuche es noch einmal.",
  "channel.someUnreadable":
    "{count} frühere Nachrichten konnten nicht gelesen werden und werden deshalb nicht angezeigt. Alles andere ist hier.",
  "channel.sendFailed":
    "Deine Nachricht konnte nicht gesendet werden. Versuch es noch einmal.",
  "channel.queuedNext":
    "{name} schließt noch etwas ab. Ich schicke das als Nächstes.",
  "channel.voiceFailed":
    "Sprachchats konnten nicht geladen werden. Lade die Seite neu.",
  "channel.gone": "Diese Unterhaltung gibt es nicht mehr.",
  "channel.loadFailed":
    "Diese Unterhaltung konnte nicht geladen werden. Lade die Seite neu.",
  "chat.groupStartError":
    "Die Gruppe konnte nicht gestartet werden. Versuch es noch einmal.",
  "chat.to": "An:",
  "chat.declinedNamed": "Du hast abgelehnt: {label}",
  "chat.blockedNamed": "Blockiert: {label}",
  "chat.didntWorkNamed": "{label} hat nicht funktioniert",
  "attach.list": "Anhänge",
  "attach.uploadingNamed": "{name}, wird hochgeladen",
  "attach.uploading": "Wird hochgeladen…",
  "attach.sizeCut": "{size} · könnte abgeschnitten werden",
  "attach.dismissOne": "Diese Ablehnung schließen",
  "attach.dismissMany": "Diese {count} Ablehnungen schließen",
  "member.connect.finish":
    "Schließe den Vorgang im geöffneten Tab ab und komm dann hierher zurück.",
  "member.connect.waitingFor": "Warte auf {title}…",
  "member.connect.blocked": "Dieser Browser hat den Tab blockiert.",
  "member.connect.openSignIn": "Anmeldung bei {title} öffnen",
  "group.say": "Schreib {names} etwas.",
  "group.teammate": "Ein Teammitglied",
  "group.answerFrom": "Antwort von {name}",
  "group.waiting": "Wartet auf deine Antwort.",
  "group.people": {
    one: "{count} Person",
    other: "{count} Personen",
  },
  "group.peopleTitle": "Personen in dieser Gruppe",
  "group.started": "Hat diese Gruppe gestartet",
  "group.leaveLabel": "Diese Gruppe verlassen",
  "group.leave": "Verlassen",
  "group.emailLabel": "E-Mail-Adresse der Person",
  "group.emailPlaceholder": "Jemanden per E-Mail hinzufügen",
  "voiceCard.title": "Sprachchat",
  "voiceCard.savingLabel": "Sprachchat wird gespeichert",
  "voiceCard.saving":
    "Unterhaltung wird gespeichert und eine Zusammenfassung vorbereitet…",
  "voiceCard.unconfirmed":
    "Konnte nicht bestätigen, dass dieser Sprachchat gespeichert wurde.",
  "voiceCard.noSummary":
    "Transkript gespeichert. Eine Zusammenfassung konnte nicht erstellt werden.",
  "voiceCard.canExpand": "Du kannst das Transkript weiterhin aufklappen.",
  "voiceCard.retrySave": "Speichern erneut versuchen",
  "voiceCard.retrySummary": "Zusammenfassung erneut versuchen",
  "channel.stillFinishing":
    "{product} schließt noch etwas ab. Schick es noch einmal, wenn es fertig ist.",
  // D274-chat-end
  // D285-connect-start
  "connect.title": "Verbinde deine KI",
  "connect.purpose":
    "Wähle, was du schon hast. FreeDuet funktioniert mit jedem davon oder mit keinem.",
  "home.connect":
    "Wähle Claude, ChatGPT, Gemini, Grok, GLM oder einen kostenlosen Start.",
  "connect.otherWays": "Weitere Wege, deine KI zu verbinden",
  "connect.tilesLabel": "Wege zur Verbindung",
  "connect.youChose": "Du hast gewählt",
  "connect.on": "An",
  "connect.readOnly":
    "Hier siehst du den Status. Verbunden wird vom Administrator an dem Computer, auf dem FreeDuet läuft.",
  "connect.engineLink":
    "Alle Engines und die Reihenfolge jedes Mitglieds findest du auf der Seite Engines.",
  "connect.openKeyPage": "Öffne die Schlüsselseite von {name}",
  "connect.planTerms":
    "Manche Anbieter verbieten vielleicht, einen Tarif in Apps von Dritten zu nutzen: Die Entscheidung liegt bei dir. Ein API-Schlüssel oder ein kostenloses Modell umgeht das.",
  "connect.tag.plan": "Tarif",
  "connect.tag.key": "Schlüssel",
  "connect.tag.free": "Gratis",
  "connect.tag.try": "Testen",
  "connect.count.clicks": "{n} Klicks",
  "connect.count.clicksPaste": "{n} Klicks + 1 Einfügen",
  "connect.count.clicksTerminal": "{n} Klicks + ein Terminal",
  "connect.count.one": "1 Klick",
  "connect.count.soon": "Noch nicht verfügbar",
  "connect.count.elsewhere": "Auf der Seite Engines",
  "connect.claude.line": "Nutze deinen Claude-Tarif.",
  "connect.claude.s1":
    "Kopiere den Befehl und führe ihn in einem Terminal auf dem Computer aus, auf dem FreeDuet läuft.",
  "connect.claude.s2":
    "Melde dich auf der Seite von Claude an. FreeDuet sieht nie dein Passwort.",
  "connect.claude.s3": "Drücke Erneut prüfen.",
  "connect.claude.note":
    "Die Anmeldung bleibt auf deinem Computer, verwahrt vom Programm von Claude. FreeDuet liest sie nicht.",
  "connect.claude.connected": "Claude ist verbunden.",
  "connect.chatgpt.line": "Nutze deinen ChatGPT-Tarif.",
  "connect.chatgpt.note":
    "Eine ChatGPT-Engine, die ein Teammitglied antreiben kann, gibt es noch nicht. Darum gibt es nichts anzumelden und nichts wird gespeichert. Ein OpenAI-API-Schlüssel ist etwas anderes: Er funktioniert als kostenpflichtige Karte mit Monatsgrenze auf der Seite Engines. Wähle vorerst eine andere Kachel.",
  "connect.chatgpt.soon": "ChatGPT ist noch nicht verfügbar.",
  "connect.gemini.line": "Nutze einen Schlüssel von Google AI Studio.",
  "connect.gemini.s1": "Öffne Google AI Studio und erstelle einen Schlüssel.",
  "connect.gemini.s2":
    "Füge den Schlüssel ein und drücke Speichern. Er bleibt auf deinem Computer und wird nie wieder angezeigt.",
  "connect.gemini.s3": "Drücke Testen.",
  "connect.gemini.note":
    "Gemini antwortet den leichten Assistenten. Ein Teammitglied nutzt es nur, wenn du es auf der Seite Engines ankreuzt.",
  "connect.grok.line": "Nutze einen xAI-Schlüssel.",
  "connect.grok.note":
    "Ein Grok-Schlüssel ist kostenpflichtig. Seine Karte steht auf der Seite Engines und ist aus, bis du sie einschaltest; sie stoppt an der Monatsgrenze, die du setzt.",
  "connect.grok.soon":
    "Grok ist eine kostenpflichtige Karte auf der Seite Engines. Trage dort den Schlüssel ein und setze eine Monatsgrenze: Ein Durchlauf stoppt, wenn sie erreicht ist, und die Tagesgrenze ist ein Zehntel davon. Sie ist gebaut, aber noch nicht live getestet.",
  "connect.glm.line": "Nutze einen Z.ai-Schlüssel.",
  "connect.glm.s1":
    "Erstelle einen Schlüssel in der allgemeinen API von Z.ai. Der Coding Plan wird nicht genutzt.",
  "connect.glm.s2":
    "Füge den Schlüssel ein und drücke Speichern. Speichern testet ihn auch.",
  "connect.glm.note":
    "Hier werden nur die kostenlosen Flash-Modelle von Z.ai genutzt. Der Coding Plan von Z.ai darf nur in den dort aufgelisteten Werkzeugen verwendet werden, darum bietet diese Seite ihn nie an.",
  "connect.free.name": "Ich habe nichts: kostenlos starten",
  "connect.free.line": "Ollama auf diesem Computer oder kostenlose Modelle.",
  "connect.free.note": "Nichts Kostenpflichtiges schaltet sich von selbst ein.",
  "connect.free.members":
    "Ein kostenloses Cloud-Modell antwortet den leichten Assistenten. Ein Teammitglied nutzt es nur, wenn du es auf der Seite Engines ankreuzt.",
  "connect.free.noCards": "Der Engine-Dienst listet diese Engines noch nicht.",
  "connect.free.ollamaOn":
    "Ollama ist an. Das Team kann von diesem Computer aus antworten.",
  "connect.free.looking": "Suche Ollama auf diesem Computer…",
  "connect.free.found": "FreeDuet hat Ollama auf diesem Computer gefunden.",
  "connect.free.useOllama": "Ollama auf diesem Computer nutzen",
  "connect.free.noModel":
    "Ollama läuft, hat aber noch kein Modell. Führe in einem Terminal ollama pull mit einem Modellnamen aus und drücke dann Erneut suchen.",
  "connect.free.missing": "Ollama wurde auf diesem Computer nicht gefunden.",
  "connect.free.installOllama": "Ollama installieren",
  "connect.free.lookAgain": "Erneut suchen",
  "connect.free.openRouter":
    "Oder öffne OpenRouter und erstelle einen kostenlosen Schlüssel",
  "connect.look.name": "Erst mal umsehen",
  "connect.look.line":
    "Sieh dem Team bei der Arbeit zu. Es wird nichts gesendet.",
  "connect.look.note":
    "Ein Beispielmodus mit vorbereiteten Antworten ist ein eigener Schritt. Er ist noch nicht Teil dieser Seite.",
  "connect.look.soon":
    "Erst mal umsehen kommt als Nächstes. Es ist noch nicht gebaut.",
  // D285-connect-end
  // D286-engines-begin
  "engines.page.cardsTitle": "Engines",
  "engines.page.on": "An",
  "engines.page.off": "Aus",
  "engines.page.needsKey": "Braucht einen Schlüssel",
  "engines.page.unavailable": "Nicht verfügbar",
  "engines.page.turnOn": "Einschalten",
  "engines.page.turnOff": "Ausschalten",
  "engines.page.details": "Details",
  "engines.page.usageToday": "{count} heute",
  "engines.page.noUsage": "Heute nichts",
  "engines.page.paidWhy":
    "Bezahlte Guthaben. Vorerst aus: FreeDuet kann eine bezahlte Engine noch nicht an einer von dir gesetzten Monatsgrenze stoppen und startet deshalb nie eine.",
  "engines.page.orderTitle": "Reihenfolge der Engines je Mitglied",
  "engines.page.orderNote":
    "Ziehe einen Chip, um die Reihenfolge zu ändern, und drücke dann Reihenfolge speichern. Eine ungewöhnliche Reihenfolge fragt nach deiner Bestätigung.",
  "engines.page.col.first": "1.",
  "engines.page.col.second": "2.",
  "engines.page.col.third": "3.",
  "engines.page.moreTitle": "Nutzung und Zustände",
  "connect.chat.title": "Verbinde deine KI",
  "connect.chat.body":
    "FreeDuet braucht eine KI zum Antworten. Wähle eine: jede ist einen Klick entfernt.",
  "connect.chat.choices": "Wege, eine KI zu verbinden",
  "engines.providers.blurb.xai": "Grok mit deinem eigenen xAI-Guthaben.",
  "engines.providers.blurb.kimi-api":
    "Kimi mit deinem eigenen Moonshot-Guthaben.",
  "engines.providers.blurb.mistral-api":
    "Mistral 5 mit deinem eigenen Mistral-Guthaben.",
  "engines.providers.blurb.openai-api":
    "Die OpenAI-API mit deinem eigenen Guthaben.",
  "engines.providers.blurb.zai-paid":
    "Die bezahlten Modelle von Z.ai mit deinem eigenen Guthaben.",
  "engines.providers.blurb.google-paid":
    "Gemini in einem Google-Projekt mit Abrechnung.",
  // D287-paid-card
  "engines.paid.spends":
    "Diese Karte gibt dein eigenes Geld bei {provider} aus. FreeDuet hält an, sobald das monatliche Limit erreicht ist, das du eingibst.",
  "engines.paid.key": "API-Schlüssel",
  "engines.paid.keyKept":
    "Ein Schlüssel ist gespeichert. Füge nur einen neuen ein, wenn du ihn ersetzen willst.",
  "engines.paid.cap": "Monatslimit ({currency})",
  "engines.paid.capHint":
    "Pflichtfeld, ohne Vorgabe. Es gilt für alle deine bezahlten Engines zusammen. FreeDuet führt außerdem ein Tageslimit von einem Zehntel. Bei mehreren gleichzeitigen Aufgaben kann das Limit höchstens um die Kosten einer Anfrage pro laufender Aufgabe überschritten werden.",
  "engines.paid.model": "Modell",
  "engines.paid.modelChoose": "Modell wählen",
  "engines.paid.prices":
    "Preise von der Seite des Anbieters, gelesen am {date}. Ein Modell ohne Preis läuft nie.",
  "engines.paid.members": "Mitglieder, die sie nutzen dürfen",
  "engines.paid.membersNone":
    "Niemand ist angehakt. Nur die leichten Assistenten nutzen sie, nach den kostenlosen Engines.",
  "engines.paid.save": "Speichern und testen",
  "engines.paid.saved": "Gespeichert. Gilt ab der nächsten Nachricht.",
  "engines.paid.summary":
    "Limit: {month} {currency} im Monat und {day} {currency} am Tag, für alle deine bezahlten Engines zusammen.",
  "engines.paid.spent": "Ausgegeben: {month} in diesem Monat, {today} heute.",
  "engines.paid.heldDaily":
    "Für heute gestoppt: Das Tageslimit ist erreicht. Ab {until} läuft sie wieder.",
  "engines.paid.heldMonthly":
    "Für diesen Monat gestoppt: Das Monatslimit ist erreicht. Ab {until} läuft sie wieder.",
  "engines.paid.heldUnknown":
    "Gestoppt: FreeDuet weiß nicht, was ein Durchgang gekostet hat, und kann dein Limit deshalb nicht einhalten. Sie läuft wieder, wenn der Monat wechselt.",
  "engines.paid.switchedOff": "Ausgeschaltet. Sie kann nicht mehr laufen.",
  "engines.paid.change": "Limit oder Modell ändern",
  "engines.page.noPriceWhy":
    "Bezahlte Guthaben. Aus: FreeDuet konnte die Preisseite dieses Anbieters nicht lesen, kann also nicht zählen, was ein Durchgang kostet, und führt sie nicht aus.",
  "engines.providers.users.noPrice":
    "Aus, bis FreeDuet die Preise dieses Anbieters hat.",
  "engines.providers.refusal.cap_first":
    "Gib zuerst ein Monatslimit ein. Es gibt keine Vorgabe, und nichts wurde gespeichert.",
  "engines.providers.refusal.cap_shape":
    "Das Monatslimit muss eine Zahl über 0 mit höchstens zwei Nachkommastellen sein. Nichts wurde gespeichert.",
  "engines.providers.refusal.model_no_price":
    "FreeDuet hat keinen Preis für dieses Modell und kann deshalb nicht zählen, was es kostet. Wähle ein Modell aus der Liste. Nichts wurde gespeichert.",
  "engines.providers.refusal.paid_not_ready":
    "FreeDuet konnte diese Engine nicht an dein Limit binden und hat sie deshalb nicht gespeichert. Nichts wurde geändert.",
  "engines.providers.refusal.no_price":
    "FreeDuet konnte die Preisseite dieses Anbieters nicht lesen und führt sie deshalb nicht aus. Nichts wurde geändert.",
  "engines.providers.refusal.paid_card":
    "Diese Karte gibt dein Geld aus: Nutze ihre Schaltfläche Speichern mit einem Monatslimit. Nichts wurde geändert.",
  // D287-review
  "engines.paid.shared":
    "Deine kostenpflichtigen Engines teilen sich EIN Monatslimit. Aktuell gültig: {cap} {currency} pro Monat.",
  "engines.paid.replace":
    "Das gemeinsame Limit von {old} {currency} durch {new} {currency} ersetzen.",
  "engines.paid.clear":
    "Ich habe gelesen, warum sie angehalten hat: wieder starten",
  "engines.paid.cleared":
    "Wieder gestartet. Durchläufe, die ihre Kosten nicht gemeldet haben, werden nicht gezählt: Prüfe die Nutzungsseite des Anbieters.",
  "engines.providers.refusal.cap_replace":
    "Deine kostenpflichtigen Engines teilen sich ein Monatslimit, und dieses Speichern würde es ändern. Setze den Haken, um es zu ersetzen. Es wurde nichts gespeichert.",
  // D379: der Abschnitt Version auf der Einstellungsseite.
  "updates.title": "Version",
  "updates.lead":
    "FreeDuet sucht nur dann nach einer neueren Version, wenn Sie die Taste drücken. Es aktualisiert nichts.",
  "updates.check": "Nach Updates suchen",
  "updates.checking": "Wird geprüft…",
  "updates.same": "Sie haben die neueste Version ({version}).",
  "updates.newer":
    "Eine neuere Version ist da: {latest} (Sie haben {current}).",
  "updates.unknown":
    "Die neueste Version ist {latest}. Diese Kopie gibt nicht an, welche Version sie ist.",
  "updates.command":
    "Zum Aktualisieren kopieren Sie diesen Befehl und führen ihn in einem Terminal auf dem Computer aus, auf dem FreeDuet läuft. Vorher beenden Sie alles, was FreeDuet selbstständig neu startet.",
  "updates.failed":
    "Die Prüfung hat nicht funktioniert. Versuchen Sie es erneut.",
  "updates.reason.offline":
    "Von diesem Computer aus ist GitHub nicht erreichbar. Versuchen Sie es später erneut.",
  "updates.reason.github_error":
    "GitHub hat nicht wie erwartet geantwortet. Versuchen Sie es später erneut.",
  "updates.reason.bad_answer":
    "Die Antwort von GitHub nennt keine Version, die FreeDuet kennt. Es wurde nichts geändert.",
  // D387-setup-start
  "setup.s.notChecked": "Set up, not checked yet.",
  "setup.s.adminSets": "Your admin sets this up.",
  "setup.s.intelReady":
    "Keeps your conversations and what {product} remembers.",
  "setup.s.off": "Off.",
  "setup.s.intelOff":
    "{product} keeps your conversations and what it remembers on its own server.",
  "setup.s.intelUnreachable":
    "{product} couldn't reach Intelligence, so conversations and memory may fail.",
  "setup.s.intelRetry":
    "Check again in a moment, or check its address and key.",
  "setup.s.modelReady": "Lets {product} answer you.",
  "setup.s.modelNoKey": "Without a model key, {product} can't answer.",
  "setup.s.modelRefusedKey":
    "{provider} refused the model key, so {product} can't answer.",
  "setup.s.modelRefusedModel":
    "The model key can't use {model}, so {product} can't answer.",
  "setup.s.keySet": "Key set.",
  "setup.s.customEndpoint":
    "It uses a custom endpoint, which {product} can't check.",
  "setup.s.keySetNotChecked": "Key set, not checked yet.",
  "setup.s.checkToAsk": "Check again to ask {provider}.",
  "setup.s.googleReady": "People can connect Gmail and Google Calendar.",
  "setup.s.googleGap":
    "Without it, nobody can connect Gmail or Google Calendar.",
  "setup.s.gmailReady": "{product} can read your mail and calendar.",
  "setup.s.gmailReconnect": "Your connection needs reconnecting.",
  "setup.s.gmailUntil": "Until then, it can't read your mail or calendar.",
  "setup.s.gmailWithout":
    "Without it, {product} can't read your mail or calendar.",
  "setup.s.googleFirstAdmin": "Set up Google apps first.",
  "setup.s.googleFirstMember": "Your admin has to set up Google first.",
  "setup.s.gmailNotGranted":
    "{product} hasn't been given Gmail and Calendar yet.",
  "setup.s.adminHasToGive": "Your admin has to give it.",
  "setup.s.sharedNeedsAdmin": "Its shared account needs an admin.",
  "setup.s.adminHasToSet": "Your admin has to set this up.",
  "setup.s.compBrowserOnlyReady":
    "Members have browser-only computers: they can browse the web and work with files, with no shell on this PC.",
  "setup.s.compReady": "Bots can browse the web and work with files.",
  "setup.s.compStarts":
    "Each Bot's computer starts the first time it's needed.",
  "setup.s.compNone":
    "This version of FreeDuet has no computer for the team yet, so members can't browse the web or work with files.",
  "setup.s.compGap":
    "Without it, Bots can't browse the web or work with files.",
  "setup.s.compBrowserOnly":
    "Members have browser-only computers, with no shell on this PC.",
  "setup.s.compNoAnswer": "Set up, but the computer service didn't answer.",
  "setup.s.compCauses":
    "It may not be running, the network between the containers may be down, or its address or token may be wrong.",
  "setup.s.appsReady": "People can connect apps beyond Gmail and Calendar.",
  "setup.s.appsGap":
    "Without it, people can connect only the apps an admin adds.",
  "setup.s.chatReady":
    "People can talk to {product} in Slack and Microsoft Teams.",
  "setup.s.chatGap": "Without it, people can talk to {product} only here.",
  "setup.title.model": "AI model",
  "setup.title.google": "Google apps",
  "setup.title.gmail": "Your Gmail and Calendar",
  "setup.title.computer": "Bot computer",
  "setup.title.apps": "More apps",
  "setup.title.chat": "Slack and Teams",
  "setup.label.google": "Gmail and Google Calendar",
  "setup.label.credentials": "Credentials",
  "setup.label.gmailTools": "{product}'s Gmail and Calendar tools",
  // D387-setup-end
  // D408-routine-autonomy
  "routineAutonomy.label": "Act without asking",
  "routineAutonomy.help":
    "Off: every write this makes asks you first. On: it writes with no card on the tools you pick. Payments, purchases, credentials, security settings, deletions and setting up or changing a routine or a trigger still ask. A colleague it hands work to still asks too, in this first version.",
  "routineAutonomy.aria": "Act without asking, for {name}",
  "routineAutonomy.summary": "Tools: {count}. Most writes per run: {limit}.",
  "routineAutonomy.edit": "Change",
  "routineAutonomy.dialog.title": "Act without asking",
  "routineAutonomy.warning.aria": "Warning",
  "routineAutonomy.warning":
    "Nobody watches a routine. It will act with no card on the tools you pick. A text it reads (a mail, a page) can try to steer it. You can switch this off at any time.",
  "routineAutonomy.tools.legend": "Tools it may use with no card",
  "routineAutonomy.tools.loading": "Loading the tools…",
  "routineAutonomy.tools.empty": "This member has no tools to pick yet.",
  "routineAutonomy.limit.label": "Most writes per run",
  "routineAutonomy.limit.help":
    "Past this number, or outside the list, a write asks you as usual.",
  "routineAutonomy.understood":
    "I understand: let it act without asking on these tools",
  "routineAutonomy.save": "Save",
  "routineAutonomy.err.load": "Could not load this setting.",
  "routineAutonomy.err.save": "Could not save this setting.",
  // D408-routine-autonomy-end
  // D286-engines-end
  // D414-preview-page
  "preview.open": "Vorschau öffnen",
  "preview.back": "Zurück zum Chat",
  "preview.title": "Vorschau von {name}",
  "preview.reload": "Neu laden",
  "preview.width": "Seitenbreite",
  "preview.phone": "Handy (390 px)",
  "preview.notPage":
    "Diese Adresse zeigt nur Webseiten (.html). Andere Dateien öffnest du im Chat.",
  "preview.notPaired":
    "Dieser Browser ist nicht mit dem Computer gekoppelt, auf dem FreeDuet läuft, und kann diese Seite deshalb nicht zeigen. Kopple ihn zuerst: Die Anleitung erklärt, wie.",
  "preview.phoneNotSet":
    "Der Zugriff vom Handy ist nicht eingerichtet, deshalb gibt es keine Adresse, die ein Handy öffnen kann. Die Anleitung erklärt die Einrichtung.",
  "preview.phoneScan":
    "Scanne diesen Code mit einem bereits gekoppelten Handy, um diese Vorschau zu öffnen.",
  "preview.qrLabel": "QR-Code mit der Adresse dieser Vorschau",
  "preview.guide": "Anleitung fürs Handy lesen",
  "preview.mark": "Problem markieren",
  "preview.markStop": "Markieren beenden",
  "preview.markHelp":
    "Klicke auf die fehlerhafte Stelle. In diesem Modus wählt ein Klick nur aus, und die Seite beginnt von vorn.",
  "preview.chosen": "Was mit deiner Nachricht mitgeht",
  "preview.item.element": "Element",
  "preview.item.part": "Name auf der Seite",
  "preview.item.text": "Text",
  "preview.item.noText": "Kein sichtbarer Text",
  "preview.item.path": "Stelle auf der Seite",
  "preview.item.box": "Größe und Position",
  "preview.boxValue":
    "{width} × {height} bei {x}, {y}, in einem Fenster von {frameWidth} × {frameHeight}",
  "preview.attachedAs":
    "Diese Angaben gehen als angehängte Datei mit, gekennzeichnet als von der Seite und nicht von dir.",
  "preview.noPicture":
    "Noch geht kein Bild mit. Du kannst im Chat einen eigenen Screenshot anhängen.",
  "preview.words": "Was stimmt nicht?",
  "preview.send": "An {name} senden",
  "preview.sending": "Wird gesendet…",
  "preview.sendError":
    "Senden fehlgeschlagen. Dein Text ist noch da: Versuch es noch einmal.",
  "preview.notSent":
    "Deine Nachricht aus der Vorschau wurde nicht gesendet: Das Mitglied ist noch beschäftigt. Deine Worte bleiben auf der Vorschauseite; markiere die Stelle erneut, um sie zu sehen.",
  // D414-preview-page-end
  // D435-learning-switch
  "learningSwitch.title": "Aus Fehlern lernen",
  "learningSwitch.off": "Aus",
  "learningSwitch.propose": "Nur Vorschläge",
  "learningSwitch.apply": "Von allein anwenden",
  "learningSwitch.offHelp":
    "Die Mitglieder notieren nichts, und es wird keine Lektion vorgeschlagen. Genehmigte Lektionen und Fähigkeiten gelten weiter; die von allein angewendeten pausieren. Es wird keine neue Fähigkeit vorgeschlagen oder geprüft.",
  "learningSwitch.proposeHelp":
    "Wenn dieselbe Art von Fehler an 3 verschiedenen Tagen wiederkommt, schlägt Iris eine Lektion vor. Sie gilt erst, wenn du sie genehmigst. Iris schlägt auch Fähigkeiten aus deinen Notizen vor; jede wartet auf deine Zustimmung.",
  "learningSwitch.applyHelp":
    "Die Lektion zu einem Fehler, der an 3 verschiedenen Tagen vorkam, gilt ohne deine Genehmigung, höchstens {cap} pro Tag. Unten kannst du jede einzeln ausschalten. Dadurch wird nie eine gelernte Fähigkeit genehmigt: Jede wartet auf dich.",
  "learningSwitch.atTheComputer":
    "Ändern kannst du das nur an dem Computer, auf dem FreeDuet läuft.",
  "learningSwitch.cannotApply":
    "„Von allein anwenden“ gibt es hier nicht: Diese Installation kann dich nicht vom Computer eines Mitglieds unterscheiden.",
  "learningSwitch.dialogTitle": "Lektionen von allein anwenden",
  "learningSwitch.warningAria": "Warnung",
  "learningSwitch.warning":
    "Ein Modell schreibt die Fehlernotizen, fasst sie zusammen und formuliert die Lektion. Eine Seite, eine Mail oder eine Datei, die ein Mitglied gelesen hat, kann sie beeinflusst haben.",
  "learningSwitch.warningUnread": "Niemand prüft eine Lektion, bevor sie gilt.",
  "learningSwitch.warningAccess":
    "Eine Lektion ändert keine Berechtigung und keine Genehmigung. Sie kann aber lenken, was ein Mitglied mit dem tut, was es schon darf, auch bei Full access (Handeln ohne Rückfrage).",
  "learningSwitch.warningStays":
    "Sobald du „Von allein anwenden“ verlässt, gelten sie nicht mehr. Schaltest du es wieder ein, gelten sie wieder.",
  "learningSwitch.warningWhere":
    "Sie gelten nur, während du selbst mit einem Mitglied chattest, hier oder von unterwegs, und bei Arbeit, die dabei direkt weitergegeben wird. Nicht in Gruppenchats, zurückgemeldeten Antworten, Arbeit, die ein Mitglied allein oder nach einer Genehmigung fortsetzt, Routinen, Auslösern, Check-ins oder Messaging-Apps.",
  "learningSwitch.warningEveryone":
    "Bei mehreren Nutzern gelten sie in den Unterhaltungen aller.",
  "learningSwitch.understood":
    "Mir ist klar, dass Lektionen gelten, bevor jemand sie liest.",
  "learningSwitch.confirm": "Einschalten",
  "learningSwitch.appliedTitle": "Von allein angewendet",
  "learningSwitch.seen":
    "Fehler an {days} verschiedenen Tagen gesehen. Angewendet am {date}.",
  "learningSwitch.switchOff": "Ausschalten",
  "learningSwitch.switchOffAria": "Lektion {code} ausschalten",
  "learningSwitch.withdrawn":
    "Die Lektion {code} ist ausgeschaltet. Auch die wartende Änderung dazu ({change}) ist zurückgezogen: Es gibt nichts mehr zu genehmigen.",
  "learningSwitch.loadError": "Diese Einstellung konnte nicht gelesen werden.",
  "learningSwitch.saveError": "Die Änderung konnte nicht gespeichert werden.",
  "learningSwitch.paused":
    "Pausiert: gilt nicht, solange hier nicht „Von allein anwenden“ gewählt ist. Gilt wieder, wenn du es einschaltest.",
  "learningSwitch.unreachable":
    "FreeDuet erreicht den Dienst nicht, der diese Einstellung speichert. Starte FreeDuet mit dem Startskript neu (scripts/start.sh oder unter Windows das Startprogramm) und lade die Seite neu.",
  // D435-learning-switch-end
  // D451-learned-skills
  "learnedSkills.title": "Gelernte Skills",
  "learnedSkills.description":
    "Skills, die aus deinen Notizen entstanden sind. Nichts wird benutzt, bevor du zustimmst.",
  "learnedSkills.empty":
    "Noch keine gelernten Fähigkeiten. Iris schlägt eine vor, wenn fünf deiner Notizen dieselbe Art von Arbeit betreffen.",
  "learnedSkills.loadError":
    "FreeDuet konnte deine gelernten Skills nicht laden. Lade die Seite neu.",
  "learnedSkills.setting":
    "Ich darf auch einen durchgefallenen Skill freigeben",
  "learnedSkills.warningLead":
    "Die Prüfung hat Nein gesagt, und du kannst trotzdem Ja sagen.",
  "learnedSkills.warningAria": "Warnung",
  "learnedSkills.warningWrong":
    "Ein durchgefallener Skill kann Schritte enthalten, die deine Notizen nicht belegen oder denen sie widersprechen.",
  "learnedSkills.warningRead":
    "Lies jeden Schritt und jedes Zitat, bevor du einen freigibst.",
  "learnedSkills.warningAccess":
    "Er bringt kein neues Werkzeug und keine neue Erlaubnis; wo du jetzt gefragt wirst, wirst du weiter gefragt.",
  "learnedSkills.understood": "Verstanden",
  "learnedSkills.turnOn": "Einschalten",
  "learnedSkills.atTheComputer":
    "Ändern kannst du das nur an dem Computer, auf dem FreeDuet läuft.",
  "learnedSkills.cannotActivate":
    "Diese Installation kann dich nicht vom Computer eines Mitglieds unterscheiden, deshalb lässt sich hier nichts aktivieren.",
  "learnedSkills.needsSetting":
    "Dieser Skill ist bei der Prüfung durchgefallen. Um ihn freizugeben, schalte zuerst „Ich darf auch einen durchgefallenen Skill freigeben“ ein.",
  "learnedSkills.forMember": "Für {name}",
  "learnedSkills.forTeam": "Für das ganze Team",
  "learnedSkills.statusWaiting": "Wartet auf deine Antwort",
  "learnedSkills.statusWaitingRevision":
    "An, und eine neue Fassung wartet auf deine Antwort",
  "learnedSkills.statusOn": "An",
  "learnedSkills.statusOff": "Aus",
  "learnedSkills.statusClosed": "Nicht freigegeben",
  "learnedSkills.oldText": "Freigegebener Text",
  "learnedSkills.newText": "Neuer Text",
  "learnedSkills.whenToUse": "Wann benutzen:",
  "learnedSkills.ifFails": "Wenn ein Schritt scheitert:",
  "learnedSkills.noQuote":
    "Kein genaues Zitat aus einer Notiz belegt diesen Schritt.",
  "learnedSkills.evidenceGone":
    "Die Notiz, die als Beleg diente, ist nicht mehr da.",
  "learnedSkills.labelGrounded": "Das Zitat belegt den Schritt",
  "learnedSkills.labelHallucinated": "Das Zitat belegt den Schritt nicht",
  "learnedSkills.labelContradicted": "Die Notizen sagen etwas anderes",
  "learnedSkills.checkedBy": "Geprüft von: {engine}",
  "learnedSkills.share":
    "Belegte Schritte: {grounded} von {total} ({percent} %)",
  "learnedSkills.score": "Punktzahl: {score}",
  "learnedSkills.scores": "Punktzahl: {score}. Vorher: {previous}",
  "learnedSkills.reasonContradicted":
    "Durchgefallen: Die Notizen widersprechen einem Schritt.",
  "learnedSkills.reasonNotGrounded":
    "Durchgefallen: Weniger als 80 % der Schritte sind belegt.",
  "learnedSkills.reasonNoHigherScore":
    "Durchgefallen: Der neue Text hat keine höhere Punktzahl als der alte.",
  "learnedSkills.reasonNoAnswer": "Nicht geprüft: Kein Modell hat geantwortet.",
  "learnedSkills.reasonBadAnswer":
    "Nicht geprüft: Die Antwort des Modells war nicht lesbar.",
  "learnedSkills.reasonBaseChanged":
    "Nicht geprüft: Der freigegebene Text hat sich geändert, also muss neu geprüft werden.",
  "learnedSkills.use":
    "Nach der Freigabe benutzen diese Mitglieder den Skill von selbst bei passenden Aufgaben, die Iris ihnen für dich übergibt. Du kannst ihn auch mit / in einem Chat mit ihnen wählen. Er gibt ihnen kein neues Werkzeug und keine neue Erlaubnis.",
  "learnedSkills.commandNote": "Gelernter Skill: {title}",
  "learnedSkills.checking": "Wird geprüft. Das kann ein paar Minuten dauern.",
  "learnedSkills.approve": "Freigeben",
  "learnedSkills.approveAnyway": "Trotzdem freigeben",
  "learnedSkills.refuse": "Nein",
  "learnedSkills.recheck": "Neu prüfen",
  "learnedSkills.switchOff": "Ausschalten",
  "learnedSkills.switchOn": "Anschalten",
  "learnedSkills.switchOffNote":
    "Ausschalten verhindert jede neue Verwendung. In einem Gespräch, in dem du ihn mit / gewählt hast, kann das Mitglied ihn weiterhin lesen und befolgen.",
  "learnedSkills.rollback": "Zu dieser Fassung zurück",
  "learnedSkills.delete": "Löschen",
  "learnedSkills.deleteTitle": "Diesen Skill löschen?",
  "learnedSkills.deleteBody":
    "„{title}“ wird mit allen Fassungen und deren Zitaten gelöscht. Das lässt sich nicht rückgängig machen. Es bleiben: der Name der Art von Arbeit an den Notizen, die so einsortiert wurden, der Entwurf, den Iris in eurem Gespräch geschrieben hat, mit seinen Zitaten, und ein Fingerabdruck der Art mit dem Datum, damit sie nicht gleich wieder vorgeschlagen wird. Die Mitglieder benutzen ihn dann nicht mehr. Ein Gespräch, in dem er benutzt wurde, kann seinen Text noch enthalten. In einem Gespräch, in dem du ihn mit / gewählt hast, kann das Mitglied ihn weiterhin lesen und befolgen.",
  "learnedSkills.history": "Andere Fassungen ({count})",
  "learnedSkills.version": "Fassung {number}",
  "learnedSkills.stateProposed": "Wartet",
  "learnedSkills.stateActive": "Freigegeben",
  "learnedSkills.stateSuperseded": "Ersetzt",
  "learnedSkills.stateRefused": "Von dir abgelehnt",
  "learnedSkills.stateNotChecked": "Nicht geprüft",
  "learnedSkills.stateDidNotPass": "Durchgefallen",
  "learnedSkills.stateWithdrawn":
    "Zurückgezogen: Eine benutzte Notiz wurde gelöscht oder geändert",
  "learnedSkills.errorGone": "Diesen Skill gibt es nicht mehr.",
  "learnedSkills.errorChanged":
    "Dieser Skill hat sich geändert. Lies ihn noch einmal.",
  "learnedSkills.errorStale":
    "Der freigegebene Text hat sich geändert, nachdem diese Fassung geprüft wurde. Nichts wurde aktiviert: Sie muss neu geprüft werden.",
  "learnedSkills.errorVerdict":
    "Die Prüfung dieser Fassung hat sich geändert, nachdem du sie gelesen hast. Nichts wurde aktiviert: Lies sie noch einmal.",
  "learnedSkills.errorTrail":
    "Die Aktion konnte nicht protokolliert werden, deshalb wurde nichts geändert. Versuch es noch einmal.",
  "learnedSkills.errorSave": "Das hat nicht geklappt. Versuch es noch einmal.",
  // D451-learned-skills-end
  // D506-opening-start
  "opening.label": "Was auf dich wartet",
  "opening.waitingNamed": "Wartet auf dich, {name}",
  "opening.toDecide": "zu entscheiden",
  "opening.first": "Erste Anfrage: {ago}",
  "opening.more": "Alle unter Aufgaben ansehen ({count})",
  "opening.review": "Ansehen",
  "opening.reviewNamed": "Ansehen: {title}",
  "opening.answerButton": "Antworten",
  "opening.back": "Zurück",
  "opening.toChat": "Unterhaltung öffnen",
  "opening.setting.title": "Wenn du den Chat öffnest",
  "opening.setting.description":
    "Wenn etwas auf dein OK wartet, kann der Chat es zuerst groß zeigen. Die Wahl bleibt in diesem Browser.",
  "opening.setting.lake": "Mit dem See",
  "opening.setting.plain": "Schlicht",
  "opening.setting.off": "Die Unterhaltung",
  "opening.answer.title": "E-Mails, Zahlungen und andere Aktionen",
  "opening.answer.reviewHint":
    "Du liest jede Anfrage, bevor du sie erlaubst. Nur das Aufräumen deiner E-Mails lässt sich sofort erlauben.",
  "opening.answer.directHint":
    "„Einmal erlauben“ steht schon auf dem ersten Bildschirm, auch für Antworten auf E-Mails. Neue E-Mails und alles, was jedes Mal gefragt wird, öffnen sich trotzdem zuerst. Was gesendet ist, lässt sich nicht zurückholen.",
  "opening.answer.review": "Erst lesen",
  "opening.answer.direct": "Sofort erlauben",
  // D506-opening-end
};
