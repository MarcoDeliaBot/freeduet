import type { Catalog } from "../translate";
import type { EN } from "./en";

/*
 * French (D181, stage 2): natural and short, "tu", with the words the site's French page uses ("Full
 * access", "moteurs", "passation", "approbation"). A member of the team (the old "Bot") is "membre" /
 * "membres" (D187), masculine ("le membre", "ce membre", "du membre", "les membres"); where the app also
 * means a person of the organisation, the text says "personne" so the two never read alike. The French
 * approval cards (shared/approval-text-fr.ts) still say "Bot": they wait for a native reader (issue #668).
 * Plurals take one, many (for exact millions, "de" before the noun) and other, as French rules have
 * them. Not yet checked by a person who reads French.
 */
export const fr: Catalog<typeof EN> = {
  "sign.title": "Se connecter à {product}",
  "sign.mascot.alt": "Iris, la mascotte de {product}",
  "sign.continueWith": "Continuer avec {provider}",
  "sign.opening": "Ouverture de {provider}…",
  "sign.openError":
    "Impossible d'ouvrir la connexion avec {provider}. Réessaie.",
  "sign.ssoRequired":
    "Ton organisation exige que tu te connectes avec ton compte professionnel.",
  "sign.pairLead":
    "Ce navigateur n'est pas encore associé à {product}. Sur l'ordinateur où tourne l'application, exécute",
  "sign.pairTail": " : {product} s'ouvre ici, prêt à l'emploi.",
  "sign.notSetUp":
    "La connexion n'est pas encore configurée. Un administrateur doit d'abord la configurer.",
  "sign.or": "ou",
  "sign.emailPlaceholder": "toi@entreprise.com",
  "sign.openingCompany": "Ouverture…",
  "sign.continueCompany": "Continuer avec ton compte professionnel",
  "sign.adminSignIn": "Connexion administrateur",
  "sign.noCompany":
    "Aucune connexion professionnelle n'est configurée pour cette adresse.",
  "shell.menu": "Menu",
  "shell.everything": "Tout",
  "shell.everythingLine": "Tout le contexte des chats, tous canaux confondus",
  "shell.channelsError": "Impossible de charger tes canaux. Recharge la page.",
  "shell.channels": "Canaux",
  "shell.newChannel": "Nouveau canal",
  "shell.archived": "Archivés",
  "shell.archivedChannels": "Canaux archivés",
  "shell.unarchive": "Désarchiver",
  "shell.unarchiveNamed": "Désarchiver {name}",
  "shell.earlier": "Conversations précédentes",
  "shell.newConversation": "Nouvelle conversation",
  "shell.newConversationKept":
    "Votre conversation précédente avec {name} passe dans Archivés dès que vous envoyez le premier message, et vous pouvez toujours l'ouvrir et la lire. {name} garde tout ce dont il se souvient : rien n'est supprimé.",
  "shell.newConversationWorking":
    "{name} travaille encore dans la conversation précédente et termine là. Rien n'est annulé. Cette conversation passe dans Archivés dès que vous envoyez le premier message ici.",
  "shell.manage": "Gérer",
  "shell.signOut": "Se déconnecter",
  "nav.bots": "Membres",
  "nav.connections": "Comptes et applis",
  "nav.capabilities": "Compétences",
  "nav.routines": "Routines",
  "nav.approvalRules": "Règles d'approbation",
  "nav.admin": "Administration",
  "nav.dashboard": "Tableau de bord",
  "nav.settings": "Réglages",
  "tab.main": "Principal",
  "tab.chat": "Chat",
  "tab.tasks": "Tâches",
  "tab.make": "Créer",
  "tab.waiting": "{tab}, {badge} en attente",
  "header.chat": "Chat {product}",
  "header.settings": "Tes réglages",
  "header.back": "Retour",
  "header.more": "Plus",
  "composer.ask": "Demande ce que tu veux",
  "composer.message": "Message",
  "composer.queue": "Mettre en file d'attente",
  "composer.send": "Envoyer le message",
  "composer.stop": "Arrêter le membre",
  "composer.showCall": "Afficher l'appel vocal",
  "composer.startCall": "Démarrer l'appel vocal",
  "composer.callBot": "Appeler ce membre",
  "composer.callUnsupported":
    "Les appels vocaux demandent un micro et une connexion sécurisée (HTTPS)",
  "composer.speak": "Dicter un message",
  "composer.dictateTitle": "Dis tout ce qu'il faut faire",
  "composer.attach": "Joindre un fichier",
  "composer.moreUnavailable": "Autres options de message indisponibles",
  "composer.messageNamed": "Message à {name}",
  "chat.botsError": "Impossible de charger tes membres. Recharge la page.",
  "chat.noBots": "Il n'y a pas encore de membre.",
  "chat.conversationError":
    "Impossible de charger ta conversation. Recharge la page.",
  "chat.stillStarting":
    "La conversation démarre encore. Réessaie dans un instant.",
  "chat.startError": "Impossible de démarrer la conversation. Réessaie.",
  "attention.questions": {
    one: "{count} question",
    other: "{count} questions",
    many: "{count} de questions",
  },
  "attention.approvals": {
    one: "{count} approbation",
    other: "{count} approbations",
    many: "{count} d'approbations",
  },
  "attention.handoffs": {
    one: "{count} passation bloquée",
    other: "{count} passations bloquées",
    many: "{count} de passations bloquées",
  },
  "attention.unread": {
    one: "{count} conversation non lue",
    other: "{count} conversations non lues",
    many: "{count} de conversations non lues",
  },
  "attention.needYou": {
    one: "{count} chose a besoin de toi",
    other: "{count} choses ont besoin de toi",
    many: "{count} de choses ont besoin de toi",
  },
  "attention.open": "{summary}. Ouvre Membres pour les traiter.",
  "attention.unreadMessages": "Messages non lus",
  "bots.new": "Nouveau membre",
  "bots.purpose":
    "Tes membres et ceux partagés avec toi. Vois ce que fait chacun et ce qu'il attend de toi.",
  "bots.loadError": "Impossible de charger tes membres. Recharge la page.",
  "bots.needsYou": "Attend ta réponse",
  "bots.pinned": "Épinglés",
  "bots.yours": "Les tiens",
  "bots.shared": "Partagés avec toi",
  "bots.allPinned": "Tous tes membres sont épinglés plus haut.",
  "bots.allNeedYou": "Tous tes membres sont sous « Attend ta réponse ».",
  "bots.none":
    "Tu n'as pas encore de membre. Crées-en un avec « Nouveau membre ».",
  "bots.nobodyShared": "Personne ne t'a encore partagé de membre.",
  "bots.hide": "Masquer",
  "bots.show": "Afficher",
  "bots.hidden": "Masqués",
  "bots.hiddenDescription": {
    one: "{count} membre masqué. Seule ta liste change.",
    other: "{count} membres masqués. Seule ta liste change.",
    many: "{count} de membres masqués. Seule ta liste change.",
  },
  "bots.paused": "En pause",
  "bots.message": "Message",
  "bots.wroteIn": {
    one: "{name} a écrit dans {count} conversation que tu n'as pas lue.",
    other: "{name} a écrit dans {count} conversations que tu n'as pas lues.",
    many: "{name} a écrit dans {count} de conversations que tu n'as pas lues.",
  },
  "bots.readNewest": "Lire le plus récent",
  "bots.resuming": "Reprise en cours…",
  "bots.pausedResume": "En pause. Reprendre",
  "botPage.purpose":
    "Ce que ce membre fait pour toi et comment il est configuré.",
  "botPage.fallbackTitle": "Membre",
  "botPage.openError":
    "Impossible d'ouvrir ce membre. Il n'est peut-être pas partagé avec toi.",
  "profile.forYou": "Pour toi",
  "profile.settingsError":
    "Impossible de charger les réglages de ce membre. Recharge la page.",
  "profile.active": "Actif",
  "profile.pausedDescription":
    "En pause. Rien ne tourne pour toi tant que tu ne le réactives pas.",
  "profile.activeDescription":
    "Il fait tourner pour toi ses routines, ses responsabilités, ses passations et ses relances.",
  "profile.notifications": "Notifications",
  "profile.notifyDescription":
    "{level}. Les badges de la barre latérale restent toujours visibles.",
  "profile.notify.all": "Tout",
  "profile.notify.needsInput": "Seulement quand il a besoin de moi",
  "profile.notify.none": "Rien (badges seulement)",
  "profile.browserNotifications": "Notifications du navigateur",
  "profile.browserOff":
    "Désactivées dans ce navigateur. Active-les pour être prévenu quand un membre a besoin de toi.",
  "profile.turnOn": "Activer",
  "profile.startConversation": "Lance une conversation.",
  "stalled.what": "{name} n'a pas terminé : {task}",
  "stalled.why": "Pourquoi : {reason}.",
  "stalled.retryError": "Impossible de réessayer. Cela tourne peut-être déjà.",
  "stalled.dismissError":
    "Impossible de la mettre de côté. Cela tourne peut-être déjà.",
  "stalled.dismissing": "Mise de côté…",
  "stalled.dismissed": "Mise de côté",
  "stalled.dismiss": "Mettre de côté",
  "stalled.retrying": "Nouvelle tentative…",
  "stalled.queued": "Remise en file",
  "stalled.retry": "Réessayer",
  "stalled.open": "Ouvrir la conversation",
  "dash.title": "Tableau de bord",
  "dash.notAvailable": "Pas encore disponible",
  "dash.tokensNotCounted": "Aucun échange n'a encore été compté aujourd'hui.",
  "dash.countsUnavailable":
    "Les décomptes de jetons ne sont pas disponibles pour le moment.",
  "dash.enginesLink": "Gérer les moteurs",
  "dash.teamLink": "Tous les membres",
  "dash.waitingForYou": "En attente de toi",
  "dash.available": "Disponible",
  "dash.loading": "Chargement de ton équipe…",
  "dash.nothingWaits": "Rien n'attend ta réponse.",
  "dash.thingsWait": {
    one: "{count} chose attend ta réponse.",
    other: "{count} choses attendent ta réponse.",
    many: "{count} de choses attendent ta réponse.",
  },
  "dash.partialCount":
    "{reported} tentatives sur {turns} ont signalé un décompte",
  "dash.inputPlusOutput":
    "Entrée plus sortie, telles que chaque moteur les a signalées",
  "dash.nothingSaved":
    "Rien n'est encore passé par un moteur gratuit aujourd'hui",
  "dash.firstFor": {
    one: "d'abord pour {count} membre",
    other: "d'abord pour {count} membres",
    many: "d'abord pour {count} de membres",
  },
  "dash.members": {
    one: "{count} membre",
    other: "{count} membres",
    many: "{count} de membres",
  },
  "dash.indicators": "Indicateurs",
  "dash.tokensToday": "Jetons aujourd'hui",
  "dash.savedToday": "Économisés grâce aux moteurs gratuits aujourd'hui",
  "dash.waitingSub": "Questions, approbations et passations bloquées",
  "dash.nextRoutine": "Prochaine routine",
  "dash.noRoutine": "Aucune routine n'est prévue.",
  "dash.team": "Équipe",
  "dash.engines": "Moteurs",
  "dash.noEngine": "Aucun moteur n'est encore configuré.",
  "dash.perMemberAria": "Jetons par membre",
  "dash.perMember": "Jetons par membre, aujourd'hui",
  "dash.foot":
    "Les décomptes sont ceux que chaque moteur a signalés, en jours UTC. Un journal d'activité récente et une jauge de limite de forfait ne sont pas encore disponibles.",
  "voice.heardNothing":
    "Je n'ai rien entendu. Touche le micro pour réessayer, ou écris.",
  "voice.tapWhenDone": "Touche le micro quand tu as fini",
  "voice.discard": "Effacer",
  "voice.start": "Commencer la dictée",
  "voice.stopAndSend": "Arrêter la dictée et envoyer",
  "voice.typeInstead": "Écrire à la place",
  "voice.retry": "Réessayer",
  "voice.recordAgain": "Enregistrer à nouveau",
  "voice.writing": "Transcription de ce que tu as dit…",
  "voice.listeningStop": "J'écoute… je m'arrête quand tu fais une pause",
  "voice.listening": "J'écoute, parle simplement",
  "voice.permission": "En attente de l'autorisation du micro…",
  "voice.widget.unavailable": "Appel indisponible",
  "voice.widget.connecting": "Connexion…",
  "voice.widget.speaking": "{name} parle",
  "voice.widget.working": "Travaille sur ta demande",
  "voice.widget.muted": "Ton micro est coupé",
  "voice.widget.listening": "T'écoute",
  "voice.widget.ready": "Prêt quand tu l'es",
  "voice.widget.label": "Appel vocal avec {name}",
  "voice.widget.duration": "Durée de l'appel",
  "voice.widget.expand": "Agrandir l'appel vocal",
  "voice.widget.expandTitle": "Agrandir l'appel",
  "voice.widget.end": "Terminer l'appel vocal",
  "voice.widget.endTitle": "Terminer l'appel",
  "voice.widget.returnChat": "Retour à la discussion",
  "voice.widget.returnChatTitle":
    "Retour à la discussion · l'appel reste ouvert",
  "voice.widget.settings": "Réglages de l'appel",
  "voice.widget.captions": "Afficher les sous-titres en direct",
  "voice.widget.captionsEmpty":
    "Parle quand tu es prêt. Cet appel fait partie de cette conversation.",
  "voice.widget.you": "Toi",
  "voice.widget.youMuted": "Toi · micro coupé",
  "voice.widget.youNamed": "{name} (toi)",
  "voice.widget.mute": "Couper ton micro",
  "voice.widget.unmute": "Réactiver ton micro",
  "voice.widget.muteTitle":
    "Couper ton micro · tu entendras toujours le membre",
  "voice.session.slow":
    "L'appel a mis trop de temps à se connecter. Vérifie l'autorisation du micro et réessaie.",
  "voice.session.timeLimit":
    "Cet appel a atteint sa limite de 15 minutes. Tu peux démarrer un nouvel appel.",
  "voice.session.muteFailed":
    "Le micro n'a pas pu être modifié. Rappelle, s'il te plaît.",
  "voice.session.lost": "La connexion vocale a été perdue.",
  "voice.session.startFailed": "Impossible de démarrer l'appel vocal.",
  "voice.session.transcriptLimit":
    "Cet appel a atteint sa limite de transcription. Démarre un nouvel appel pour continuer.",
  "voice.session.responseFailed":
    "Le service vocal n'a pas pu terminer sa réponse. Rappelle, s'il te plaît.",
  "voice.session.serviceError":
    "Le service vocal a signalé une erreur. Termine l'appel et réessaie, s'il te plaît.",
  "voice.webrtc.unsupported":
    "Ce navigateur ne prend pas en charge les appels vocaux WebRTC.",
  "voice.webrtc.playback":
    "La lecture audio a été bloquée. Autorise le son dans ton navigateur, puis rappelle.",
  "voice.webrtc.lost":
    "La connexion vocale a été perdue. Ta discussion reste disponible. Rappelle pour te reconnecter.",
  "voice.webrtc.micGone": "Le micro s'est déconnecté. Vérifie-le et rappelle.",
  "voice.webrtc.channelFailed":
    "La connexion vocale a échoué. Rappelle, s'il te plaît.",
  "voice.webrtc.ended": "L'appel vocal est terminé. Tu peux rappeler.",
  "voice.webrtc.unreadable":
    "Le service vocal a renvoyé un événement illisible. Rappelle, s'il te plaît.",
  "voice.webrtc.connectFailed":
    "Impossible de connecter l'appel vocal. Réessaie, s'il te plaît.",
  "voice.webrtc.invalid":
    "Le service vocal a renvoyé une connexion non valide. Réessaie, s'il te plaît.",
  "voice.webrtc.notConnected": "L'appel vocal n'est plus connecté.",
  "voice.websocket.audio":
    "Ce navigateur n'a pas pu démarrer l'audio de l'appel. Autorise le son et réessaie.",
  "voice.websocket.config": "Configuration de connexion vocale non valide.",
  "voice.websocket.address": "Adresse du service vocal non prise en charge.",
  "voice.websocket.startFailed": "Impossible de démarrer l'appel vocal.",
  "voice.websocket.connect":
    "Impossible de se connecter à Grok Voice. Vérifie ta connexion et réessaie.",
  "voice.websocket.closed":
    "La connexion vocale s'est fermée. Ta discussion reste disponible.",
  "voice.websocket.notConnected": "L'appel vocal n'est plus connecté.",
  "voice.websocket.invalid":
    "Le service vocal a envoyé un audio ou des commandes non valides. Rappelle, s'il te plaît.",
  "voice.websocket.slow":
    "Ta connexion est trop lente pour l'audio en direct. Rappelle, s'il te plaît.",
  "voice.websocket.micGone":
    "Le micro s'est déconnecté. Vérifie-le et rappelle.",
  "voice.connection.unsupported":
    "Les appels vocaux nécessitent un navigateur pris en charge et HTTPS ou localhost.",
  "voice.connection.unavailable":
    "Les appels vocaux sont indisponibles. Vérifie la configuration vocale du déploiement.",
  "voice.connection.transport":
    "Ce déploiement utilise une connexion vocale non prise en charge.",
  "dictation.controls.dictate": "Dicter un message",
  "dictation.controls.cancel": "Annuler la dictée",
  "dictation.controls.transcribing": "Transcription…",
  "dictation.controls.listening": "Écoute",
  "dictation.controls.duration": "Durée de l'enregistrement",
  "dictation.controls.stop": "Arrêter et transcrire",
  "dictation.controls.stopTitle": "Arrêter et ajouter au brouillon",
  "dictation.controls.send": "Transcrire et envoyer",
  "dictation.recording.secure":
    "Le micro ne fonctionne que sur une page sécurisée. Ouvre FreeDuet sur l'ordinateur où il tourne (localhost), ou demande à la personne qui le gère de le mettre derrière https.",
  "dictation.recording.noRecorder":
    "Ce navigateur ne peut pas enregistrer l'audio. Essaie une version à jour de Chrome, Edge, Firefox ou Safari.",
  "dictation.recording.noFormat":
    "Ce navigateur ne peut pas enregistrer dans un format audio pris en charge.",
  "dictation.recording.tooLarge":
    "L'enregistrement est trop volumineux. Essaie un message plus court.",
  "dictation.recording.stopped":
    "Le micro a arrêté d'enregistrer. Réessaie, s'il te plaît.",
  "dictation.recording.interrupted":
    "L'enregistrement a été interrompu. Réessaie, s'il te plaît.",
  "dictation.recording.empty":
    "L'enregistrement est vide ou non pris en charge. Enregistre à nouveau, s'il te plaît.",
  "dictation.recording.noSpeech":
    "Aucune parole n'a été détectée. Essaie d'enregistrer à nouveau.",
  "dictation.recording.failed":
    "La transcription a échoué. Réessaie, s'il te plaît.",
  "dictation.session.denied":
    "L'accès au micro a été refusé. Autorise-le dans ton navigateur et réessaie.",
  "dictation.session.startFailed":
    "Impossible de démarrer l'enregistrement. Vérifie ton micro et réessaie.",
  "dictation.session.finishFailed":
    "Impossible de terminer l'enregistrement. Enregistre à nouveau, s'il te plaît.",
  "dictation.session.transcribeFailed":
    "La transcription a échoué. Réessaie, s'il te plaît.",
  "home.bots": "Fais connaissance avec ton équipe et gère chaque membre.",
  "home.capabilities": "Compétences et mémoire.",
  "home.connectionsLabel": "Comptes, applis et règles de messagerie",
  "home.connections": "Connecte un compte, une appli ou ta messagerie.",
  "home.setupLabel": "Liste de mise en place",
  "home.setup": "Vois ce qui est en place et ce qui reste à faire.",
  "home.approvalsLabel": "Règles d'approbation et Full access",
  "home.approvals": "Ce qu'un membre peut faire sans te le demander.",
  "home.passwordsLabel": "Mots de passe",
  "home.passwords": "Les mots de passe que ton équipe peut utiliser.",
  "home.routines":
    "Le travail qui se répète tout seul, et la vue de la semaine.",
  "home.notifications": "Où les mises à jour t'arrivent.",
  "home.admin":
    "Ordinateurs, identifiants, limites, personnes et journal d'audit.",
  "home.engines":
    "Qui répond pour chaque membre, dans quel ordre, et combien il a utilisé aujourd'hui. Ton abonnement reste en premier tant que tu ne changes pas l'ordre.",
  "home.safety": "Sécurité",
  "home.jobs": "Travaux",
  "home.system": "Système",
  "settings.description":
    "Gère ton équipe, tes comptes connectés et tes préférences personnelles.",
  "settings.sections": "Sections des réglages",
  "settings.workspace": "Espace de travail",
  "settings.preferences": "Préférences",
  "settings.devices": "Appareils et infos",
  "settings.appearance": "Apparence",
  "settings.matchPhone": "Comme le téléphone",
  "settings.light": "Clair",
  "settings.dark": "Sombre",
  "settings.voice": "Voix",
  "settings.shortcuts": "Raccourcis clavier",
  "language.section": "Langue",
  "language.title": "Langue de l'application",
  "language.description":
    "La langue des menus et des boutons. Ton équipe t'écrit dans la langue réglée dans le chat.",
  "language.auto": "Automatique (navigateur)",
  "settings.descriptionPlain":
    "Comment {product} s'affiche et fonctionne pour toi.",
  "wide.yourTeam": "Ton équipe",
  "wide.team": "Équipe",
  "wide.stateWaiting": "En attente de toi",
  "wide.stateWorking": "Au travail",
  "wide.memberLabel": "{name}, {line}",
  "chat.continue.button": "Continuer",
  "chat.continue.buttonChecked": "Vérifier, puis continuer",
  "chat.continue.warning":
    "Certaines actions ont peut-être déjà eu lieu. Vérifiez avant de continuer.",
  "chat.continue.noResult": "sans résultat",
  "chat.continue.handoff": "Demander à un collègue",
  "chat.continue.otherAction": "Une autre action",
  "chat.continue.message":
    "Reprends là où tu t'es arrêté. Ne répète pas ce que tu as déjà écrit.",
  "chat.continue.messageChecked":
    "Reprends là où tu t'es arrêté. Vérifie d'abord ce qui a déjà été fait. Ne répète pas une action qui a peut-être eu lieu ; si tu ne peux pas le savoir, demande-moi.",
  "chat.continue.notSent":
    "Rien n'a été envoyé. Rechargez la page et vérifiez la conversation.",
  "chat.loadingConversation": "Chargement de cette conversation",
  "chat.readAloud": "Lire à voix haute",
  "chat.stopReading": "Arrêter la lecture",
  "chat.listen": "Écouter",
  "chat.stopListening": "Arrêter l'écoute",
  "chat.thinking": "Je réfléchis",
  "chat.step.thinking": "J'y réfléchis",
  "chat.step.stillWorking": "Je travaille encore dessus",
  "chat.step.takingLonger": "Cela prend plus de temps que d'habitude",
  "chat.step.searchEmail": "Je cherche dans tes mails",
  "chat.step.readEmail": "Je lis tes mails",
  "chat.step.calendar": "Je vérifie ton agenda",
  "chat.step.searchWeb": "Je cherche sur le web",
  "chat.step.readWeb": "Je lis une page web",
  "chat.step.browser": "Je travaille dans ton navigateur",
  "chat.step.sendEmail": "J'envoie ton mail",
  "chat.step.startTask": "Je lance une tâche",
  "chat.step.memory": "Je consulte la mémoire",
  "chat.step.working": "J'y travaille",
  "chat.queued": "En file d'attente",
  "chat.removeQueued": "Retirer le message en file d'attente : {what}",
  "chat.remove": "Retirer",
  "chat.routineRan": "Routine exécutée.",
  "chat.firstDayYes": "Ça me semble juste",
  "chat.firstDayNo": "Quelque chose cloche",
  "chat.tryingAgain": "Je réessaie.",
  "chat.responsibilityRan": "Responsabilité exécutée.",
  "chat.trigger": "Déclencheur :",
  "chat.details": "Détails",
  "chat.via": "via {source}",
  "chat.untitledFile": "Fichier sans titre",
  "chat.attachment": "Pièce jointe",
  "chat.attachmentLower": "pièce jointe",
  "chat.attachmentNamed": "Pièce jointe : {name}",
  "chat.unavailableNamed": "{name} n'est pas disponible.",
  "chat.unavailable": "Cette pièce jointe n'est pas disponible.",
  "chat.openNamed": "Ouvrir {name}",
  "chat.close": "Fermer",
  "chat.generatedInterface": "L'interface générée par ce membre",
  "chat.usedBrowser": "Navigateur utilisé",
  "chat.hostAndMore": "{host} et {amount} de plus",
  "chat.searchedWeb": "recherche sur le web",
  "chat.readPages": {
    one: "{amount} page lue",
    other: "{amount} pages lues",
    many: "{amount} de pages lues",
  },
  "chat.browsedPages": {
    one: "{amount} page parcourue",
    other: "{amount} pages parcourues",
    many: "{amount} de pages parcourues",
  },
  "chat.usedBrowserPhrase": "navigateur utilisé",
  "chat.usedNamed": "{name} utilisé",
  "chat.usedConnectors": {
    one: "{amount} connecteur utilisé",
    other: "{amount} connecteurs utilisés",
    many: "{amount} de connecteurs utilisés",
  },
  "chat.usedTools": {
    one: "{amount} outil utilisé",
    other: "{amount} outils utilisés",
    many: "{amount} d'outils utilisés",
  },
  "chat.andJoin": "{head} et {last}",
  "chat.inProgress": "En cours",
  "chat.waitingForYou": "En attente de toi",
  "chat.notCompleted": "Non terminé",
  "chat.blocked": "Bloqué",
  "chat.didntWork": "Ça n'a pas marché",
  "chat.couldntFinishStep": "Je n'ai pas pu terminer cette étape.",
  "chat.issues": {
    one: "{amount} problème",
    other: "{amount} problèmes",
    many: "{amount} de problèmes",
  },
  "settings.addRepository": "Ajouter un dépôt",
  "settings.approvals": "Approbations",
  "settings.appsSharedBots":
    "Applis que tu laisses utiliser aux membres partagés",
  "settings.backToApp": "Retour à l'appli",
  "settings.cancel": "Annuler",
  "settings.cannotMakeCode":
    "Un code se crée dans le navigateur associé à l'ordinateur. Celui-ci ne peut pas en créer.",
  "settings.cantLink":
    "Tu ne peux pas encore lier un compte {provider}. Un administrateur doit d'abord le configurer.",
  "settings.changesDescription":
    "Réglages qu'un membre a modifiés depuis le chat. Annuler remet l'ancienne valeur pendant sept jours, tant que le réglage garde celle que la modification a fixée.",
  "settings.changesEmpty":
    "Aucune modification faite dans le chat pour l'instant.",
  "settings.changesLoading": "Chargement des modifications…",
  "settings.changesTitle": "Modifications faites dans le chat",
  "settings.charactersOf": "{used} sur {limit} caractères",
  "settings.checkLinkError":
    "Impossible de vérifier si tu peux lier ce compte : {error}",
  "settings.code": "Code",
  "settings.codeExpires":
    "Le code ne fonctionne qu'une fois et expire dans 10 minutes.",
  "settings.codeRanOut": "Ce code a expiré. Crées-en un nouveau.",
  "settings.componentsGallery": "Galerie des composants",
  "settings.computer": "Ordinateur",
  "settings.connect": "Connecter",
  "settings.connectEvents": "Connecter les événements",
  "settings.connectNamed": "Connecter {name}",
  "settings.copied": "Copié",
  "settings.copy": "Copier",
  "settings.copyFailed":
    "Impossible de copier. Sélectionne le code et copie-le toi-même.",
  "settings.deliveriesEmpty": "Aucun envoi pour l'instant.",
  "settings.deliveriesTitle": "Envois récents",
  "settings.deploymentOwn": "celle de l'installation",
  "settings.devicesDescription":
    "Connecte-toi à l'appli {product} sur ton téléphone et active les notifications pour l'ajouter ici.",
  "settings.devicesEmpty": "Aucun appareil pour l'instant.",
  "settings.devicesTitle": "Tes appareils",
  "settings.disconnect": "Déconnecter",
  "settings.disconnectError": "Impossible de déconnecter {name} : {error}",
  "settings.disconnectNamed": "Déconnecter {name}",
  "settings.done": "Terminé",
  "settings.emphasisBot": "Nom du membre",
  "settings.emphasisConversation": "Titre de la conversation",
  "settings.emphasisDescription":
    "Choisis la ligne qui ressort dans la barre latérale.",
  "settings.emphasisPreview": "Aperçu de la liste des messages",
  "settings.emphasisTitle": "Mise en avant dans la liste des messages",
  "settings.general": "Général",
  "settings.githubConnectError": "Impossible de connecter GitHub : {error}",
  "settings.githubLinkFailed":
    "Impossible de lier ton compte GitHub. Réessaie.",
  "settings.githubLinked": "Ton compte GitHub est lié.",
  "settings.githubTaken":
    "Ce compte GitHub est lié à une autre personne dans {product}. Connecte-toi à GitHub avec un autre compte et réessaie, ou demande à un administrateur.",
  "settings.kindDecision": "Décisions",
  "settings.kindDecisionDescription":
    "Approbations dont un membre a besoin avant d'agir.",
  "settings.kindProgress": "Avancement",
  "settings.kindProgressDescription":
    "Réponses et résultats de travaux que tu ne suivais pas.",
  "settings.kindQuestion": "Questions",
  "settings.kindQuestionDescription":
    "Ce qu'un membre t'a demandé et qu'il attend.",
  "settings.languageChanged":
    "Ta langue pour l'équipe est passée de {from} à {to}",
  "settings.lastSeen": "vu pour la dernière fois {when}",
  "settings.levelAll": "tout",
  "settings.levelNeedsInput": "seulement quand il a besoin de toi",
  "settings.linkBroughtCode":
    "Le lien contient un code. Donne un nom à ce navigateur, puis clique sur Associer.",
  "settings.linkSlack": "Lie ton compte Slack",
  "settings.linked": "Lié",
  "settings.loadAccountError": "Impossible de charger ton compte : {error}",
  "settings.loading": "Chargement…",
  "settings.localAddress":
    "Cette adresse ne fonctionne que sur cet ordinateur. Un téléphone a besoin de l'adresse à laquelle FreeDuet est joignable depuis l'extérieur : ouvre-la sur le téléphone et saisis le code dans Réglages.",
  "settings.madeWhen": "créé {when}",
  "settings.makeCode": "Créer un code",
  "settings.memberAdded": "{member} a été ajouté à ton équipe",
  "settings.name": "Nom",
  "settings.nameChanged": "{bot} : ton nom pour lui est passé de {from} à {to}",
  "settings.nameOwn": "son propre nom",
  "settings.needsReconnect": "À reconnecter",
  "settings.needsReconnectHandle": "À reconnecter · @{handle}",
  "settings.noItalianVoice":
    "Aucune voix italienne locale sur cet ordinateur, donc les réponses ne peuvent pas être lues à voix haute ici.",
  "settings.notLinked": "Non lié",
  "settings.notSetUp": "Non configuré",
  "settings.notifyChanged":
    "{bot} : les notifications sont passées de {from} à {to}",
  "settings.pairThisDescription":
    "Sur l'ordinateur où tourne FreeDuet, ouvre la page Réglages, clique sur Créer un code sous Associer un téléphone ou un autre navigateur, puis ouvre le lien affiché ou saisis le code ici.",
  "settings.pairThisTitle": "Associer ce navigateur",
  "settings.pairedDescription":
    "Un téléphone ou un autre navigateur associé fonctionne comme celui-ci. Si tu en révoques un, il est coupé à sa prochaine requête et déconnecté.",
  "settings.pairedDone": "Ce navigateur est associé à l'ordinateur.",
  "settings.pairedTitle": "Associer un téléphone ou un autre navigateur",
  "settings.phone": "Téléphone",
  "settings.phoneOrBrowser": "Téléphone ou autre navigateur",
  "settings.qrLabel": "Code QR avec le lien d'association",
  "settings.readAloudDescription":
    "Ajoute un bouton Lire à voix haute sous chaque réponse d'un membre. Il utilise une voix de cet ordinateur seulement, et rien n'est envoyé ailleurs.",
  "settings.readAloudTitle": "Lire les réponses à voix haute",
  "settings.privacy": "Confidentialité",
  "settings.maskingTitle":
    "Masquer les clés et données personnelles aux moteurs cloud",
  "settings.maskingDescription":
    "Les clés, mots de passe, adresses e-mail et numéros de carte sont remplacés par des repères avant qu'une requête n'atteigne un moteur cloud, puis remis dans la réponse. Cela inclut Claude Code avec votre propre forfait : FreeDuet les masque dans le texte et les résultats d'outils qu'il remet à Claude Code, et les remet en place avant que quoi que ce soit soit affiché ou exécuté. Non couverts : les images, la liste des outils et les secrets sous une forme que FreeDuet ne reconnaît pas. Les moteurs gratuits sans clé, ou qui tournent sur cet ordinateur ou sur votre réseau domestique, restent tels quels.",
  "settings.maskingSaveError": "Impossible d'enregistrer ce réglage.",
  "settings.planCapSection": "Forfait Claude",
  "settings.planCapTitle":
    "Ne plus utiliser Claude Code à cette part de la semaine du forfait",
  "settings.planCapDescription":
    "Quand l'usage du forfait dans la semaine atteint cette part, FreeDuet cesse d'utiliser Claude Code avec ton forfait jusqu'à la fin de la semaine, et les membres passent au moteur suivant de leur chaîne. Le forfait ne donne qu'une seule part pour tout l'accès, ton propre travail compris : FreeDuet ne voit pas le reste, et le forfait n'indique pas sa limite en jetons. Cela n'ajoute aucun moteur payant à aucune chaîne : un moteur payant ne tourne que si tu l'as activé toi-même, avec tes propres limites. Désactivé par défaut. Ne couvre que les tours des membres, pas les petits appels auxiliaires.",
  "settings.planCapOff": "Désactivé",
  "settings.planCapUse":
    "Usage du forfait cette semaine : {percent}. La semaine se termine {time}.",
  "settings.planCapHeld": "Suspendu pour FreeDuet jusqu'à {time}.",
  "settings.planCapNoReading":
    "Pas encore de relevé cette semaine : il apparaît après le prochain tour sur Claude Code.",
  "settings.planCapSaveError": "Impossible d'enregistrer ce réglage.",
  "settings.planCapNotInForce":
    "Le plafond n'est pas actif pour le moment : FreeDuet n'a pas pu démarrer son routeur de moteurs.",
  // D337: step titles of Dax's tools, and the note that Italian is read by Google.
  "tool.title.market_snapshot": "Aperçu du marché",
  "tool.title.paper_order": "Ordre simulé",
  "tool.title.paper_portfolio": "Portefeuille simulé",
  // D337: the own tools' step words (lib/plugins/tool-name.ts), read by the step line and the pill.
  "tool.own.show_app_access.running": "Je vérifie tes applis",
  "tool.own.show_app_access.done": "J'ai vérifié tes applis",
  "tool.own.morning_brief.running": "Je lis ton courrier et ton agenda",
  "tool.own.morning_brief.done": "J'ai lu ton courrier et ton agenda",
  "tool.own.add_tasks.running": "J'ajoute à tes tâches",
  "tool.own.add_tasks.done": "Ajouté à tes tâches",
  "tool.own.make_page.running": "Je le prépare",
  "tool.own.make_page.done": "Préparé",
  "tool.own.offer_task.running": "J'ajoute une tâche",
  "tool.own.offer_task.done": "Tâche ajoutée",
  "tool.own.start_task.running": "Je lance une tâche",
  "tool.own.start_task.done": "Tâche lancée",
  "tool.own.recall_personal_memory.running": "Je consulte la mémoire",
  "tool.own.recall_personal_memory.done": "Mémoire consultée",
  "tool.own.engines_overview.running": "Je lis la page Moteurs",
  "tool.own.engines_overview.done": "J'ai lu la page Moteurs",
  "tool.own.sort_notes.running": "Tri des notes",
  "tool.own.sort_notes.done": "Notes triées",
  "tool.own.propose_skill.running": "Rédaction d'une compétence",
  "tool.own.propose_skill.done": "Compétence rédigée",
  "tool.own.remember_personal_fact.running": "J'enregistre en mémoire",
  "tool.own.remember_personal_fact.done": "Enregistré en mémoire",
  "tool.personal.searchEmail.running": "Je cherche dans tes mails",
  "tool.personal.searchEmail.done": "J'ai cherché dans tes mails",
  "tool.personal.searchEmail.plain": "Cherche dans tes mails",
  "tool.research.search": "Cherche sur le web",
  "tool.research.fetch": "Lis des pages web",
  "engines.name.localModels": "Modèles locaux",
  "shell.activity.handoffDelegated": "Confié à {name}",
  "shell.activity.handoffAsked": "Demandé par {name}",
  "tool.personal.readEmail.running": "Je lis tes mails",
  "tool.personal.readEmail.done": "J'ai lu tes mails",
  "tool.personal.readEmail.plain": "Lis tes mails",
  "tool.personal.calendar.running": "Je vérifie ton agenda",
  "tool.personal.calendar.done": "J'ai vérifié ton agenda",
  "tool.personal.calendar.plain": "Vérifie ton agenda",
  "tool.personal.sendEmail.running": "J'envoie ton mail",
  "tool.personal.sendEmail.done": "J'ai envoyé ton mail",
  "tool.personal.sendEmail.plain": "Envoie ton mail",
  "tool.personal.sendEmail.waiting": "J'attends ton OK pour envoyer ton mail",
  "settings.localVoiceTitle": "La voix locale de Sofia",
  "settings.localVoiceIntro":
    "Les réponses de Sofia sont lues avec une voix fixe, créée sur cet ordinateur. Activez la lecture à voix haute ci-dessus pour l'entendre.",
  "settings.localVoiceConfirmCheck":
    "J'ai lu l'avis de licence et je confirme le téléchargement ({size}).",
  "settings.localVoiceConfirmButton": "Confirmer et télécharger",
  "settings.localVoiceCheckFirst":
    "Coche d'abord la case : ensuite le bouton s'active.",
  "settings.localVoiceDownloading": "Téléchargement de la voix : {percent} %",
  "settings.localVoicePreparing":
    "Préparation de la voix. Cela peut prendre une ou deux minutes.",
  "settings.localVoiceReady":
    "Prête. Sofia lit ses réponses avec sa voix locale.",
  "settings.localVoiceUnreachable":
    "Le service de voix ne répond pas sur cet ordinateur.",
  "settings.localVoiceError": "La voix n'a pas pu démarrer : {error}",
  "settings.readAloudCloudItalian": "L'italien est lu par Google (Gemini).",
  "settings.rename": "Renommer",
  "settings.repositories": "Dépôts",
  "settings.repositoriesDescription":
    "Ajoute ici un dépôt, puis ajoute un webhook dans GitHub avec l'adresse ci-dessous et le même secret. Ses événements, comme issues.opened, peuvent ensuite lancer une responsabilité.",
  "settings.repositoriesEmpty":
    "Aucun dépôt pour l'instant. Ajoutes-en un avec « Ajouter un dépôt ».",
  "settings.repository": "Dépôt",
  "settings.reset": "Réinitialiser",
  "settings.resetDescription":
    "Oublie chaque réponse, pour que chaque membre partagé repose la question.",
  "settings.resetDone": "Réinitialisé. Chaque membre partagé te redemandera.",
  "settings.revoke": "Révoquer",
  "settings.routingDescription":
    "Où va chaque type de mise à jour quand tu es absent. {product} sur le web affiche toujours tout.",
  "settings.routingError":
    "Impossible de charger où vont tes mises à jour. Recharge la page.",
  "settings.routingTitle": "Où vont les mises à jour",
  "settings.runsOut":
    "Sur le téléphone, connecté avec ton compte, scanne ceci ou ouvre le lien, ou ouvre la page Réglages et saisis le code. Il ne fonctionne qu'une fois et expire dans {time}.",
  "settings.sameSecret":
    "Utilise le même secret quand tu ajoutes le webhook dans GitHub.",
  "settings.sampleBot": "Assistant général",
  "settings.sampleTitle": "Planifier la semaine prochaine",
  "settings.save": "Enregistrer",
  "settings.saved": "Enregistré",
  "settings.saving": "Enregistrement…",
  "settings.setup": "Configuration",
  "settings.sharedBots": "Membres partagés",
  "settings.sharedBotsDescription":
    "Un membre partagé avec toi utilise les applis de son propriétaire. Il utilise les tiennes seulement là où tu as dit oui dans une conversation.",
  "settings.slackCodeError": "Impossible de créer un code Slack : {error}",
  "settings.standingDescription":
    "S'applique à chaque membre dans chaque conversation. Le rôle d'un membre dit ce qu'il fait. Ceci indique comment tu veux qu'il le fasse, comme ton style d'écriture.",
  "settings.standingTitle": "Consignes permanentes",
  "settings.switchLabel": "{kind} par {transport}",
  "settings.thisBrowserTag": "(ce navigateur)",
  "settings.toneChanged": "{bot} : le ton est passé de {from} à {to}",
  "settings.undo": "Annuler",
  "settings.undoFailed": "Impossible d'annuler la modification. Réessaie.",
  "settings.undoGone": "Annuler n'est plus possible",
  "settings.undoing": "Annulation…",
  "settings.undone": "Annulée",
  "settings.webhookSecret": "Secret du webhook",
  "settings.yourAccount": "Ton compte",
  "bot.activity.kindRoutine": "Routine",
  "bot.activity.kindResponsibility": "Responsabilité",
  "bot.activity.kindHandoff": "Tâche déléguée",
  "bot.activity.kindApproval": "Approbation",
  "bot.activity.kindQuestion": "Question",
  "bot.activity.kindFollowUp": "Relance",
  "bot.activity.needsYou": "Attend ta réponse",
  "bot.activity.stop": "Arrêter",
  "bot.activity.stopping": "Arrêt en cours…",
  "bot.activity.cancelling": "Annulation…",
  "bot.activity.open": "Ouvrir",
  "bot.activity.title": "Activité",
  "bot.activity.scheduled": "À venir",
  "bot.activity.completed": "Terminées",
  "bot.activity.emptyInProgress": "Rien n'est en cours ni en attente de toi.",
  "bot.activity.emptyScheduled": "Rien n'est prévu.",
  "bot.activity.emptyCompleted": "Rien n'est encore terminé.",
  "bot.activity.loadError":
    "Impossible de charger l'activité de ce membre. Recharge la page.",
  "bot.settings.heading": "Réglages de ce membre",
  "bot.area.responsibilities": "Responsabilités",
  "bot.area.reaching": "Comment il te contacte",
  "bot.area.memory": "Mémoire",
  "bot.area.access": "Compétences et accès",
  "bot.area.sharing": "Partage",
  "bot.settings.activeCount": {
    one: "{count} active",
    other: "{count} actives",
    many: "{count} d'actives",
  },
  "bot.settings.noneActive": "Aucune active",
  "bot.settings.ruleCount": {
    one: "{count} règle",
    other: "{count} règles",
    many: "{count} de règles",
  },
  "bot.settings.noRules": "Aucune règle",
  "bot.settings.routineCount": {
    one: "{count} routine",
    other: "{count} routines",
    many: "{count} de routines",
  },
  "bot.settings.noRoutines": "Aucune routine",
  "bot.access.skillsDescription":
    "Active une compétence pour l'utiliser avec ce membre. Tape / dans une conversation pour la lancer.",
  "bot.access.yourSkills": "Tes compétences",
  "bot.access.skillsError":
    "Impossible de charger tes compétences. Recharge la page.",
  "bot.access.noSkills": "Aucune compétence pour l'instant.",
  "bot.access.writeOne": "Écris-en une",
  "bot.access.title": "Ce qu'il peut utiliser",
  "bot.access.grantedDescription":
    "Les applis et les compétences que ce membre peut utiliser, et si chaque appli est prête pour toi. Il ne peut rien utiliser d'autre.",
  "bot.access.grantedError":
    "Impossible de charger ce que ce membre peut utiliser. Recharge la page.",
  "bot.access.readyError":
    "Impossible de vérifier si chaque appli est prête pour toi. Recharge la page.",
  "bot.access.noApps":
    "Aucune appli pour l'instant. Un administrateur doit les ajouter. D'ici là, ce membre ne peut que discuter avec toi.",
  "bot.access.toolsAndMore": "{list} et {count} de plus",
  "bot.access.toolCount": {
    one: "{count} outil",
    other: "{count} outils",
    many: "{count} d'outils",
  },
  "bot.access.skillLabel": "Compétence",
  "bot.access.manageNamed": "Gérer {title} sur ce membre",
  "bot.reset.conversations": {
    one: "{count} conversation",
    other: "{count} conversations",
    many: "{count} de conversations",
  },
  "bot.reset.memorySources": {
    one: "{count} source de mémoire",
    other: "{count} sources de mémoire",
    many: "{count} de sources de mémoire",
  },
  "bot.reset.memories": {
    one: "{count} mémoire importée",
    other: "{count} mémoires importées",
    many: "{count} de mémoires importées",
  },
  "bot.reset.routines": {
    one: "{count} routine",
    other: "{count} routines",
    many: "{count} de routines",
  },
  "bot.reset.responsibilities": {
    one: "{count} responsabilité",
    other: "{count} responsabilités",
    many: "{count} de responsabilités",
  },
  "bot.reset.followUps": {
    one: "{count} relance programmée",
    other: "{count} relances programmées",
    many: "{count} de relances programmées",
  },
  "bot.reset.formedMemories": {
    one: "{count} mémoire créée par le membre",
    other: "{count} mémoires créées par le membre",
    many: "{count} de mémoires créées par le membre",
  },
  "bot.reset.research": {
    one: "{count} recherche en arrière-plan",
    other: "{count} recherches en arrière-plan",
    many: "{count} de recherches en arrière-plan",
  },
  "bot.reset.standing": {
    one: "{count} autorisation permanente",
    other: "{count} autorisations permanentes",
    many: "{count} d'autorisations permanentes",
  },
  "bot.reset.title": "Réinitialiser {name} ?",
  "bot.reset.description":
    "Cela supprime ce que {name} a avec toi. Les conversations et données des autres personnes restent. Tu ne peux pas annuler cette action.",
  "bot.reset.planError":
    "Impossible de vérifier ce que la réinitialisation supprimerait. Réessaie.",
  "bot.reset.done": "Terminé. {name} repart de zéro avec toi.",
  "bot.reset.nothing": "Il n'y a rien à supprimer qui soit à toi.",
  "bot.reset.willDelete": "Cela supprimera :",
  "bot.reset.sharedKept": {
    one: "{count} conversation est partagée avec d'autres personnes ou membres et sera conservée.",
    other:
      "{count} conversations sont partagées avec d'autres personnes ou membres et seront conservées.",
    many: "{count} de conversations sont partagées avec d'autres personnes ou membres et seront conservées.",
  },
  "bot.reset.memoriesKept":
    "Les mémoires que tu as données toi-même à un membre sont conservées.",
  "bot.reset.resetting": "Réinitialisation…",
  "bot.reset.submit": "Supprimer et réinitialiser",
  "bot.manage.pinnedAssigned":
    "Un administrateur te l'a attribué. Il reste en haut de ta liste de membres.",
  "bot.manage.pinnedOn":
    "En haut de ta liste de membres. Seule ta liste change.",
  "bot.manage.pinnedOff":
    "Garde-le en haut de ta liste de membres. Seule ta liste change.",
  "bot.manage.hiddenAssigned":
    "Un administrateur te l'a attribué. Tu ne peux pas le masquer.",
  "bot.manage.hiddenOn":
    "Dans Masqués, sur ta liste de membres. Seule ta liste change.",
  "bot.manage.hiddenOff":
    "Retire-le de ta liste de membres. Seule ta liste change.",
  "bot.manage.duplicate": "Dupliquer",
  "bot.manage.duplicateDescription":
    "Crée ta propre copie. Ses conversations et ses clés ne sont pas copiées.",
  "bot.manage.resetDescription":
    "Supprime tes conversations avec lui, ce qu'il retient pour toi et son travail programmé. Tu verras d'abord la liste.",
  "bot.manage.delete": "Supprimer",
  "bot.manage.deleteDescription":
    "Le supprime pour tout le monde. Tu ne peux pas annuler cette action.",
  "bot.manage.deleteTitle": "Supprimer {name} ?",
  "bot.manage.deleteConfirm":
    "Il est supprimé pour tout le monde. Tu ne peux pas annuler cette action.",
  "bot.manage.deleting": "Suppression…",
  "bot.setup.title": "Titre",
  "bot.setup.whatItDoes": "Ce qu'il fait",
  "bot.setup.identity": "Identité",
  "bot.setup.systemOwned": "Propriété du système",
  "bot.setup.systemOwnedDescription":
    "Fourni avec {product}. Il n'appartient à aucune personne.",
  "bot.setup.visibility": "Visibilité",
  "bot.setup.visiblePrivate":
    "Toi seul peux le voir et démarrer des conversations avec lui.",
  "bot.setup.visiblePublic":
    "Tout le monde sur {product} peut le trouver et l'utiliser.",
  "bot.setup.private": "Privé",
  "bot.setup.public": "Public",
  "bot.setup.saveError": "Impossible d'enregistrer. Réessaie.",
  "bot.setup.shareRefused":
    "Seul un administrateur peut ouvrir à tout le monde un Bot hébergé sur ton propre serveur. Laisse-le privé ou demande à un administrateur.",
  "bot.setup.checkField": "Vérifie ce champ et réessaie.",
  "bot.setup.connection": "Connexion",
  "bot.setup.builtIn": "Intégré",
  "bot.setup.agentUrl": "URL de l'agent",
  "bot.setup.builtInDescription":
    "Tourne dans {product}. Il n'y a rien à connecter.",
  "bot.tools.title": "Outils intégrés",
  "bot.tools.lead":
    "Ces cases ne peuvent que retirer des outils intégrés : elles ne donnent rien de plus à ce Bot, et ce qu'une conversation lui dit déjà ne change pas.",
  "bot.tools.memoryRead": "Lire ce qui est retenu sur toi",
  "bot.tools.memoryWrite": "Modifier ce qui est retenu sur toi",
  "bot.tools.followUps": "Programmer des relances",
  "bot.tools.askPerson": "Te poser une question",
  "bot.tools.handOff": "Confier du travail à d'autres Bots",
  "bot.tools.hostFiles":
    "Utiliser tes dossiers et lancer des commandes sur cet ordinateur",
  "bot.tools.other": "Pages, tâches, suggestions et fichiers qu'il te remet",
  "bot.tools.error": "Impossible d'enregistrer la liste. Réessaie.",
  "bot.sharing.published": "Publié",
  "bot.sharing.toWholeTeam": "À toute l'équipe",
  "bot.sharing.toPeople": "À {who}",
  "bot.sharing.groupNamed": "groupe {name}",
  "bot.sharing.teamPrivate":
    "Les conversations de chacun avec lui sont privées.",
  "bot.sharing.notVisibleYet":
    "Les membres de l'équipe ne le voient pas tant qu'il n'a pas un vrai nom et une description.",
  "bot.sharing.unpublish": "Dépublier",
  "bot.sharing.link": "Lien",
  "bot.sharing.linkDescription": "Ouvre une conversation privée avec lui.",
  "bot.sharing.copyLink": "Copier le lien",
  "bot.sharing.publicNotPublished":
    "Non publié pour l'équipe. Il est public, donc tout le monde sur {product} peut déjà l'utiliser.",
  "bot.sharing.onlyYouCanUse": "Non publié. Toi seul peux l'utiliser.",
  "bot.sharing.notPublished": "Non publié.",
  "bot.sharing.whoPublishedTo": "À qui il est publié",
  "bot.sharing.publish": "Publier",
  "bot.sharing.publishNote":
    "Publier ne change pas sa visibilité. Tu peux dépublier à tout moment.",
  "bot.sharing.audience": "Destinataires",
  "bot.sharing.notPublishedSummary": "Non publié",
  "bot.sharing.theWholeTeam": "Toute l'équipe",
  "bot.sharing.specificPeople": "Personnes ou groupes précis",
  "bot.sharing.peopleCount": {
    one: "{count} personne",
    other: "{count} personnes",
    many: "{count} de personnes",
  },
  "bot.sharing.groupCount": {
    one: "{count} groupe",
    other: "{count} groupes",
    many: "{count} de groupes",
  },
  "bot.sharing.assignToGroups": "Attribuer à des groupes",
  "bot.sharing.assignDescription":
    "Épingle ce membre en haut de la liste des membres de chaque personne du groupe. Utilise * pour toute l'équipe.",
  "bot.sharing.publishedTo": "Publié à",
  "bot.sharing.peopleByEmail": "Personnes, par e-mail",
  "bot.sharing.commaSeparated": "Séparés par des virgules",
  "bot.sharing.groups": "Groupes",
  "bot.sharing.update": "Mettre à jour",
  "bot.sharing.publishToTeam": "Publier pour l'équipe",
  "bot.sharing.assignNamed": "Attribuer {name} à un groupe",
  "bot.sharing.assignNote":
    "Il est épinglé en haut de la liste des membres de chaque personne.",
  "bot.sharing.groupOrStar": "Groupe, ou *",
  "bot.sharing.wholeTeamPlaceholder": "* pour toute l'équipe",
  "bot.sharing.assign": "Attribuer",
  "bot.sharing.removeNamed": "Retirer {name}",
  "bot.sharing.wholeTeam": "Toute l'équipe",
  "bot.sharing.notAssigned": "Non attribué à un groupe.",
  "bot.sharing.assignRow": "Attribuer à un groupe",
  "bot.page.accessPurpose":
    "Les compétences, applis et autres membres que ce membre peut utiliser.",
  "bot.page.approvalsPurpose":
    "Ce que ce membre peut faire sans te demander d'abord.",
  "bot.page.memoryPurpose":
    "Les applis dont ce membre apprend, et les recherches qu'il fait pour toi en arrière-plan.",
  "bot.page.memoryPointer":
    "Ce que tes membres retiennent de toi se trouve dans",
  "bot.page.reachPurpose":
    "Continue une conversation avec ce membre dans Slack, Microsoft Teams ou par SMS.",
  "bot.page.responsibilitiesPurpose":
    "Objectifs continus sur lesquels ce membre travaille pour toi. Vois ce qui a lancé chaque exécution et ce qu'il a trouvé.",
  "bot.page.routinesPurpose":
    "Ce que ce membre fait pour toi selon un calendrier. Désactive-en une, lance-la maintenant ou supprime-la.",
  "bot.page.setupPurpose":
    "Qui est ce membre, qui peut le trouver, et où il tourne.",
  "bot.page.sharingPurpose":
    "Qui d'autre peut utiliser ce membre. Les conversations de chacun avec lui sont privées.",
  // The Bot sub-pages' contents (D181 stage 2e): memory sources, suggestions, reaching you, responsibilities
  // and routines, the summaries of lib/agents/bot-summaries.ts and the time phrases of lib/relative-time.ts.
  // Shared words reuse their existing keys (`botPage.fallbackTitle` is "Bot"); `bot.choose` is "Choose a Bot".
  "bot.choose": "Choisis un membre",
  "memory.addSource": "Ajouter une source",
  "memory.title": "Sources des applis",
  "memory.description":
    "Les applis que tu as connectées et que ce membre peut lire apparaissent ici, et tu peux en ajouter. Les sources se mettent à jour toutes les 15 minutes. Seul ce membre voit ce qu'elles contiennent.",
  "memory.empty":
    "Aucune source pour l'instant. Ajoutes-en une avec « Ajouter une source ».",
  "memory.upToDate": "À jour",
  "memory.off": "Désactivée",
  "memory.lastRead": "Dernière lecture {when}",
  "memory.syncNow": "Synchroniser maintenant",
  "memory.readNamed": "Lire {name}",
  "memory.addTitle": "Ajouter une source",
  "memory.addDescription":
    "{product} la lit maintenant, puis toutes les 15 minutes tant qu'elle est active.",
  "memory.enterNumber": "Saisis un nombre pour {name}.",
  "memory.cantShow":
    "Celle-ci a des réglages que {product} ne peut pas afficher. Choisis-en une autre.",
  "memory.checkSettings": "Vérifie les réglages de la source.",
  "memory.whatToRead": "Ce qu'il faut lire",
  "memory.chooseWhat": "Choisis ce qu'il faut lire",
  "memory.sourceName": "Nom de la source",
  "memory.chooseValue": "Choisis une valeur",
  "memory.reading": "Lecture de la source…",
  "memory.addAndSync": "Ajouter et synchroniser la source",
  "suggestions.everyHour": "Toutes les heures",
  "suggestions.every4Hours": "Toutes les 4 heures",
  "suggestions.twiceDay": "Deux fois par jour",
  "suggestions.onceDay": "Une fois par jour",
  "suggestions.everyMinutes": {
    one: "Chaque minute",
    other: "Toutes les {count} minutes",
    many: "Toutes les {count} de minutes",
  },
  "suggestions.yourBot": "Ton membre",
  "suggestions.title": "Prochaines étapes suggérées",
  "suggestions.from": "Depuis {app}",
  "suggestions.connectedApp": "une appli connectée",
  "suggestions.openRecord": "Ouvrir l'enregistrement",
  "suggestions.startTask": "Lancer comme tâche",
  "suggestions.empty":
    "Aucune suggestion pour l'instant. Les membres avec la recherche en arrière-plan activée proposeront ici leurs prochaines étapes.",
  "suggestions.turnOnResearch": "Activer la recherche",
  "suggestions.researchDescription":
    "Désactivée tant que tu ne l'actives pas pour ce membre, sauf si ton administrateur l'a activée pour tout le monde. Quand elle est active, elle parcourt toutes les quatre heures les applis qu'elle peut déjà lire, crée des mémoires pour que tu les relises et suggère des prochaines étapes. Elle ne peut que lire : elle ne peut ni envoyer de messages, ni modifier quoi que ce soit dans une appli, ni utiliser de navigateur ni d'ordinateur. Désactive-la ou supprime-la, et elle reste ainsi.",
  "suggestions.researchTitle": "Recherche en arrière-plan",
  "suggestions.researchOff": "La recherche en arrière-plan est désactivée.",
  "suggestions.turnOnDialog": "Activer la recherche en arrière-plan",
  "suggestions.turnOnDescription":
    "Elle lit selon un calendrier et envoie ce qu'elle suggère dans un canal où elle se trouve.",
  "suggestions.deliverTo": "Envoyer les suggestions à",
  "suggestions.chooseChannel": "Choisis un canal",
  "suggestions.howOften": "Fréquence",
  "suggestions.focus": "Ce qu'il faut chercher (facultatif)",
  "suggestions.off": "Désactivée",
  "suggestions.researchingNow": "Recherche en cours",
  "suggestions.lastRan": "Dernière exécution {when}",
  "suggestions.turnOff": "Désactiver",
  "reaching.linkSlack": "Lier Slack",
  "reaching.linkTeams": "Lier Microsoft Teams",
  "reaching.connectPhone": "Connecter un téléphone",
  "reaching.sumSlack": "Poursuivre une conversation depuis Slack.",
  "reaching.sumTeams": "Poursuivre une conversation depuis Microsoft Teams.",
  "reaching.sumSms": "Poursuivre une conversation par SMS.",
  "reaching.codeOnWay":
    "Un code de vérification est en route. Saisis-le pour terminer.",
  "reaching.linkReady":
    "Ton code de liaison est prêt à être envoyé. Ouvre-le pour le revoir.",
  "reaching.smsNotSet":
    "Les SMS ne sont pas encore configurés. Un administrateur doit d'abord les activer.",
  "reaching.notSet":
    "Pas encore configuré. Un administrateur doit d'abord activer Slack et Teams.",
  "reaching.pointerBefore":
    "Tes appareils, les envois récents et l'endroit où va chaque type de mise à jour se trouvent dans",
  "reaching.connected": "Destinations connectées",
  "reaching.noDestinations": "Aucune destination connectée.",
  "reaching.optedOut": "Tu as envoyé STOP. Envoie START pour reprendre.",
  "reaching.disconnect": "Déconnecter",
  "reaching.channelNote":
    "Dans un canal Slack ou Teams que d'autres peuvent lire, le membre te répond en message privé.",
  "reaching.connectTitle": "Connecter une conversation",
  "reaching.oneAtATime":
    "Chaque compte ou numéro de téléphone ne fonctionne qu'avec une conversation à la fois. Le lier ici le retire de celle à laquelle il est lié actuellement.",
  "reaching.conversation": "Conversation",
  "reaching.chooseConversation": "Choisis une conversation",
  "reaching.loadMore": "Afficher plus de conversations",
  "reaching.phoneNumber": "Numéro de téléphone",
  "reaching.sendCode": "Envoyer le code de vérification",
  "reaching.verificationCode": "Code de vérification",
  "reaching.confirmPhone": "Confirmer le numéro",
  "reaching.linkExpires": {
    one: "Envoie ce message à l'appli {product} sur {platform} dans {count} minute. Il lie ce compte à cette conversation et à ce membre.",
    other:
      "Envoie ce message à l'appli {product} sur {platform} dans {count} minutes. Il lie ce compte à cette conversation et à ce membre.",
    many: "Envoie ce message à l'appli {product} sur {platform} dans {count} de minutes. Il lie ce compte à cette conversation et à ce membre.",
  },
  "responsibilities.new": "Nouvelle responsabilité",
  "responsibilities.title": "Objectifs",
  "responsibilities.empty":
    "Aucune responsabilité pour l'instant. Ajoutes-en une avec « Nouvelle responsabilité ».",
  "responsibilities.emptyBot":
    "Aucune responsabilité pour ce membre pour l'instant. Ajoutes-en une avec « Nouvelle responsabilité ».",
  "routines.skippedQuiet": "Ignorée : rien de nouveau {when}",
  "routines.status.skippedQuiet": "Ignorée : rien de nouveau",
  "routines.skipWhenQuiet.label": "Ignorer s'il n'y a rien de nouveau",
  "routines.skipWhenQuiet.help":
    "Ignore une exécution planifiée, sans frais, si rien de nouveau n'est arrivé depuis la dernière. Pas pour les routines qui lisent ton courrier. « Lancer maintenant » s'exécute toujours.",
  "routines.skipWhenQuiet.aria":
    "Ignorer la routine planifiée {schedule} s'il n'y a rien de nouveau",
  "routines.neverRun": "Pas encore exécutée",
  "routines.running": "En cours…",
  "routines.missed": "Manquée {when}",
  "routines.failed": "Échouée {when}",
  "routines.skipped": "Ignorée {when}",
  "routines.ran": "Exécutée {when}",
  "routines.finished": "Terminée {when}",
  "routines.noRuns": "Aucune exécution pour l'instant.",
  "routines.runNow": "Lancer maintenant",
  "routines.triggered": "Déclenchée",
  "routines.scheduled": "Planifiée",
  "routines.sweepChecked":
    "{product} les a vérifiées pour la dernière fois {when}. Aucune ne s'exécutera tant que {product} n'a pas redémarré. Demande à un administrateur si cela se reproduit.",
  "routines.sweepNever":
    "{product} n'a pas encore commencé à exécuter les routines, donc aucune de celles-ci ne s'exécutera. Demande à un administrateur de mettre cela en place.",
  "routines.notRunning": "Les routines ne tournent pas.",
  "routines.loadError": "Impossible de charger tes routines. Recharge la page.",
  "routines.emptyBot":
    "Aucune routine pour ce membre pour l'instant. Demande-lui quelque chose comme « chaque jour ouvrable à 9 h, envoie-moi… » et elle apparaît ici.",
  "routines.empty":
    "Aucune routine pour l'instant. Demande à un membre quelque chose comme « chaque jour ouvrable à 9 h, envoie-moi… » et elle apparaît ici.",
  "routines.enableAria": "Activer la routine planifiée {schedule}",
  "routines.channelGone": "Conversation supprimée",
  "routines.untitledChannel": "Conversation sans titre",
  "routines.due": "À lancer",
  "routines.next": "Prochaine : {when}",
  "routines.runNowTitle":
    "Lance la routine maintenant, pour de vrai. Le membre fait le travail et publie dans la conversation.",
  "routines.pausedTurnOn": "Cette routine est en pause. Active-la d'abord.",
  "routines.runNowAria": "Lancer maintenant la routine planifiée {schedule}",
  "routines.historyAria":
    "Historique des exécutions de la routine planifiée {schedule}",
  "routines.history": "Historique",
  "routines.deleteAria": "Supprimer la routine planifiée {schedule}",
  "routines.deleteTitle": "Supprimer « {schedule} » ?",
  "routines.deleteDescription":
    "Cette routine s'arrête définitivement. Tu ne peux pas annuler cette action.",
  "routines.week": "Semaine",
  "routines.list": "Liste",
  "routines.nextRuns": "Prochaines exécutions",
  "routines.viewAria": "Voir",
  "summary.nothingGranted": "Rien d'accordé",
  "summary.skills": {
    one: "{count} compétence",
    other: "{count} compétences",
    many: "{count} de compétences",
  },
  "summary.apps": {
    one: "{count} appli",
    other: "{count} applis",
    many: "{count} d'applis",
  },
  "summary.everyonePublic": "Tout le monde (public)",
  "summary.notShared": "Non partagé",
  "summary.specificPeople": "Personnes et groupes précis",
  "summary.onlyIn": "Seulement dans {product}",
  "summary.nothingConnected": "Rien de connecté",
  "summary.sources": {
    one: "{count} source",
    other: "{count} sources",
    many: "{count} de sources",
  },
  "summary.researchOn": "Recherche en arrière-plan activée",
  "summary.researchOnAfter": "recherche en arrière-plan activée",
  "time.justNow": "à l'instant",
  "time.minutesAgo": {
    one: "il y a {count} min",
    other: "il y a {count} min",
    many: "il y a {count} min",
  },
  "time.hoursAgo": {
    one: "il y a {count} h",
    other: "il y a {count} h",
    many: "il y a {count} h",
  },
  "time.yesterday": "hier",
  "time.daysAgo": {
    one: "il y a {count} jour",
    other: "il y a {count} jours",
    many: "il y a {count} de jours",
  },
  "time.weeksAgo": {
    one: "il y a {count} sem.",
    other: "il y a {count} sem.",
    many: "il y a {count} sem.",
  },
  "time.recently": "récemment",
  // Stage 2f (D181): the approval rules, the responsibility dialog, the routine history, Passwords.
  "approvals.behaviour.allow": "Agir sans demander",
  "approvals.behaviour.preApproved": "Agir si c'est déjà approuvé à l'avance",
  "approvals.behaviour.ask": "Demander avant d'agir",
  "approvals.behaviour.handOff": "Te passer la main",
  "approvals.host.ask": "Demander à chaque fois",
  "approvals.host.allow": "Toujours autoriser",
  "approvals.host.never": "Jamais",
  "approvals.teamRule": "{label} (règle d'équipe)",
  "approvals.matchOn": "sur {scope}",
  "approvals.matchFor": "pour {bot}",
  "approvals.locked": "Verrouillée",
  "approvals.behaviourFor": "Comportement pour {tool}",
  "approvals.formLead":
    "Un outil ou une appli, et ce qu'un membre fait avant de l'utiliser.",
  "approvals.formHelp":
    "Utilise * pour correspondre à tout. mcp/gmail/* désigne chaque outil Gmail. Une cible *.example.com désigne chaque page de ce site.",
  "approvals.field.tool": "Outil ou appli",
  "approvals.field.effect": "Type d'action",
  "approvals.field.scope": "Cible",
  "approvals.field.scopeHint": "*, un site, un dossier, le nom d'un membre",
  "approvals.field.bot": "Membre",
  "approvals.field.botHint": "* pour tous les membres",
  "approvals.field.behaviour": "Comportement",
  "approvals.saveRule": "Enregistrer la règle",
  "approvals.addRule": "Ajouter une règle",
  "approvals.rulesOff":
    "Un administrateur a désactivé les règles personnelles. Les tiennes sont conservées, mais ne s'appliquent pas.",
  "approvals.bot.lead":
    "La règle la plus stricte qui correspond l'emporte. Une règle « demander » l'emporte sur une règle « autoriser ». Les règles de tous les membres sont dans",
  "approvals.bot.settingsLink": "Réglages → Approbations",
  "approvals.bot.title": "Règles",
  "approvals.bot.empty": "Aucune règle pour ce membre.",
  "approvals.adminLead":
    "Les réglages de l'équipe et les demandes de comptes partagés sont dans",
  "approvals.adminLink": "Administration → Approbations",
  "approvals.before.title": "Avant qu'un membre agisse",
  "approvals.before.askTitle": "Demander avant d'apporter des modifications",
  "approvals.before.askLine":
    "Vérifie les modifications qu'un membre apporte aux sites web, aux applis connectées et aux fichiers.",
  "approvals.before.autoTitle": "Vérification automatique",
  "approvals.before.autoEnforced": "Un administrateur l'impose.",
  "approvals.before.autoLine":
    "Avant qu'un membre fasse quelque chose qui pourrait toucher à tes comptes ou partager des informations, {product} le vérifie par rapport à ta demande et à tes règles. Si ce n'est pas clair, {product} te le demande.",
  "approvals.before.hostTitle": "Commandes sur ton ordinateur",
  "approvals.before.hostLimited":
    "Un administrateur limite cela à « {limit} ».",
  "approvals.before.hostLine":
    "L'appli de bureau {product} te montre quand même chaque commande avant qu'elle s'exécute.",
  "approvals.every.lead":
    "La règle la plus stricte qui correspond l'emporte. Une règle « demander » l'emporte sur une règle « autoriser ». Les règles d'équipe sont verrouillées. Les mots de passe et les réglages de sécurité te reviennent toujours. Les paiements aussi, sauf si tu actives Full access pour un membre ci-dessous. Les règles d'un membre sont sur",
  "approvals.every.botPage": "la page de ce membre",
  "approvals.every.title": "Règles de tous les membres",
  "approvals.every.empty": "Pas encore de règle.",
  "approvals.other.lead":
    "Elles ne correspondent à aucun membre que tu peux ouvrir. Elles s'appliquent quand même à tout membre qui leur correspond. Supprime celles que tu ne veux pas.",
  "approvals.other.title": "Règles pour d'autres membres",
  "approvals.page.description":
    "Choisis quand tes membres demandent avant de changer quoi que ce soit. Les règles ici s'appliquent à tous.",
  "approvals.admin.description":
    "Ce que les membres de chaque personne doivent demander avant d'agir, les règles pour tout le monde et les demandes d'utilisation de comptes partagés.",
  "approvals.team.title": "Réglages de l'équipe",
  "approvals.team.enforce":
    "Exiger la vérification automatique pour tout le monde",
  "approvals.team.custom":
    "Laisser les personnes définir leurs règles personnelles",
  "approvals.team.hostTitle":
    "Commandes sur les ordinateurs des membres, au maximum",
  "approvals.team.hostLine":
    "Le réglage plus strict d'une personne s'applique toujours.",
  "approvals.team.rulesLead":
    "Elles s'appliquent aux membres de chaque personne. Les personnes ne peuvent pas les modifier.",
  "approvals.team.rulesTitle": "Règles d'équipe",
  "approvals.team.empty": "Aucune règle d'équipe.",
  "approvals.team.addRule": "Ajouter une règle d'équipe",
  "approvals.shared.title": "Demandes de comptes partagés",
  "approvals.shared.wants": "{bot} veut le compte partagé {account}",
  "approvals.shared.why.refusedCall":
    "Une action a été bloquée. Ce membre joint plus de personnes que ce qui a été approuvé.",
  "approvals.shared.why.publish":
    "Son propriétaire a élargi qui peut le joindre.",
  "approvals.shared.why.trigger":
    "Son propriétaire a ajouté un déclencheur qui laisse des messages extérieurs l'orienter.",
  "approvals.shared.why.grant": "On lui a donné les actions de l'appli.",
  "approvals.shared.now": "Actuellement :",
  "approvals.shared.notApproved": "Non approuvé",
  "approvals.shared.asked": "Demandé :",
  "approvals.shared.approve": "Approuver",
  "approvals.shared.decline": "Refuser",
  "tasks.updated": "Mis à jour {ago}",
  "routines.status.running": "En cours",
  "routines.status.succeeded": "Réussie",
  "routines.status.failed": "Échouée",
  "routines.status.skipped": "Ignorée",
  "routines.status.waiting": "En attente de toi",
  "routines.status.missed": "Manquée",
  "routines.history.empty":
    "Aucune exécution pour l'instant. Une exécution apparaît ici dès qu'une routine s'est déclenchée, ou après que tu as appuyé sur « Lancer maintenant ».",
  "routines.history.aBot": "Un membre",
  "routines.history.latest": {
    one: "Affichage de la dernière exécution.",
    other: "Affichage des {count} dernières exécutions.",
    many: "Affichage de {count} de dernières exécutions.",
  },
  "routines.history.deleted": "Une routine depuis supprimée",
  "routines.history.waitingNote":
    "En attente de ton approbation. Ouvre la conversation pour y répondre.",
  "responsibilities.status.completed": "Terminée",
  "responsibilities.summary.paused":
    "Rien ne la lance tant que tu ne la reprends pas.",
  "responsibilities.summary.trigger": "Déclencheur {kind}",
  "responsibilities.summary.starts": "Démarre sur {starts}",
  "responsibilities.summary.asked": "Se lance sur demande",
  "responsibilities.source.manual": "Manuel",
  "responsibilities.source.schedule": "Planification",
  "responsibilities.source.connector": "Appli connectée",
  "responsibilities.progress": "Avancement",
  "responsibilities.lastResult": "Dernier résultat",
  "responsibilities.activeOn": "Ses événements et ses déclencheurs la lancent.",
  "responsibilities.activeOff":
    "En pause. Ses déclencheurs ne la lanceront pas.",
  "responsibilities.runNowLine":
    "Lance la responsabilité maintenant, pour de vrai. Le membre fait le travail et peut publier et agir.",
  "responsibilities.complete": "Terminer",
  "responsibilities.completeLine":
    "Marque-la comme terminée. Rien ne la lance après cela.",
  "responsibilities.field.title": "Titre",
  "responsibilities.field.instruction": "Consigne",
  "responsibilities.field.criteria": "Critères de réussite",
  "responsibilities.events": "Événements",
  "responsibilities.saving": "Enregistrement…",
  "responsibilities.run.queued": "En file d'attente",
  "responsibilities.run.waiting":
    "En attente de {kind}. Réponds en haut de la page de ce membre ou dans la conversation.",
  "responsibilities.runs": "Exécutions",
  "responsibilities.viewRuns": "Voir les exécutions",
  "responsibilities.hideRuns": "Masquer les exécutions",
  "passwords.description":
    "Identifiants que tu as enregistrés en connectant un membre à un site web. Tu confirmes chaque utilisation, sauf si tu as réglé un identifiant pour être saisi sans carte, et ils ne sont pas placés dans les conversations. Le mot de passe est saisi sur l'ordinateur du membre : n'enregistre que des identifiants que tu acceptes de lui confier.",
  "passwords.saved": "Identifiants enregistrés",
  "passwords.loadError":
    "Impossible de charger tes mots de passe. Recharge la page.",
  "passwords.off":
    "Un administrateur a désactivé les mots de passe enregistrés. Tes identifiants sont conservés, mais ne seront pas proposés.",
  "passwords.empty":
    "Aucun identifiant enregistré. Choisis « Enregistrer dans Mots de passe » quand tu connectes un membre à un site web.",
  "passwords.lastUsed": "utilisé pour la dernière fois {date}",
  "passwords.neverUsed": "jamais utilisé",
  "passwords.deleteAria": "Supprimer l'identifiant pour {origin}",
  "passwords.noCard.open": "Saisir sans carte",
  "passwords.noCard.title": "Saisir cet identifiant sans carte",
  "passwords.noCard.body":
    "Après un message que vous envoyez dans la discussion, FreeDuet saisit cet identifiant sur {origin} lorsque le membre choisi demande à s'y connecter. Vous n'appuyez sur rien.",
  "passwords.noCard.cost":
    "Son ordinateur est réinitialisé maintenant, ce qui le déconnecte de tous les sites. Tant que c'est activé, il n'exécute aucune commande et ne vérifie ni n'affiche aucune page. Cela vaut pour tous ceux qui utilisent le membre, et ils peuvent utiliser les sites où il reste connecté.",
  "passwords.noCard.risk":
    "Le mot de passe est saisi sur l'ordinateur du membre, sur une page que le membre a choisie. N'activez ceci que pour un identifiant que vous acceptez de lui confier.",
  "passwords.noCard.member": "Membre",
  "passwords.noCard.confirm": "Réinitialiser et activer",
  "passwords.noCard.on": "Saisi sans carte pour {member}",
  "passwords.noCard.unfinished":
    "Non terminé. {member} n'exécute aucune commande tant que vous n'avez pas réessayé ou désactivé.",
  "passwords.noCard.failed":
    "Le dernier essai pour {member} n'a pas permis la connexion, la demande vous est donc de nouveau présentée. Désactivez puis réactivez pour réessayer.",
  "passwords.noCard.retry": "Réessayer",
  "passwords.noCard.off": "Désactiver",
  "passwords.noCard.offBody":
    "L'ordinateur de {member} est réinitialisé, ce qui le déconnecte de tous les sites. Il peut ensuite exécuter de nouveau des commandes.",
  "passwords.noCard.offConfirm": "Réinitialiser et désactiver",
  "passwords.noCard.orphan":
    "L'identifiant enregistré a été supprimé. {member} n'exécute toujours aucune commande.",
  "passwords.noCard.loadError":
    "Impossible de charger les réglages sans carte.",
  "settings.notificationsPage":
    "Où les mises à jour de tes membres t'arrivent quand tu es absent. Règle ce que chaque membre envoie sur sa propre page.",
  "fullaccess.label.noPayments": "Full access sans paiements",
  "fullaccess.label.full": "Full access",
  "fullaccess.off": "Désactivé",
  "fullaccess.description":
    "Sûr par défaut : tes membres demandent avant d'envoyer, de payer, de signer, de réserver ou de supprimer. Pour chaque membre, tu peux choisir de le laisser faire cela sans demander.",
  "fullaccess.offTerm": "Désactivé :",
  "fullaccess.offText":
    "le membre demande avant d'envoyer, de payer, de signer, de réserver ou de supprimer.",
  "fullaccess.noPaymentsTerm": "Full access sans paiements :",
  "fullaccess.noPaymentsText":
    "il envoie, signe, réserve et supprime sans demander. Les paiements et les achats te sont toujours demandés.",
  "fullaccess.fullTerm": "Full access :",
  "fullaccess.fullText":
    "il paie et achète aussi sans demander. Il n'y a pas de limite de montant tant que les plafonds de dépenses n'existent pas (prévus pour la v0.4).",
  "fullaccess.askTitle": "Donner {label} à {name} ?",
  "fullaccess.give": "Donner {label}",
  "fullaccess.full.p1":
    "{name} enverra, paiera, signera, réservera et supprimera sans te demander d'abord. Il peut agir d'après ce qu'il lit, comme un e-mail ou une page web : n'active cette option que si tu lui fais confiance pour cela.",
  "fullaccess.full.p2":
    "Il n'y a pas de limite sur le montant qu'il peut payer : les plafonds de dépenses n'existent pas encore (ils sont prévus pour la v0.4). Pour que les paiements et les achats te soient toujours demandés, choisis plutôt Full access sans paiements.",
  "fullaccess.full.p3":
    "Les mots de passe et les réglages de sécurité te concernent toujours. Quand un relecteur automatique est configuré, il lit aussi, une fois, chaque commande et chaque script que le membre exécute sur son ordinateur, même si tu as désactivé le relecteur ; quand aucun n'est configuré, une commande n'est pas lue. Cela s'applique à ce que tu demandes dans tes propres chats, pas aux routines ni aux check-ins. Tu peux le désactiver à tout moment, et cela s'arrête aussitôt.",
  "fullaccess.noPayments.p1":
    "{name} enverra, signera, réservera et supprimera sans te demander d'abord. Les paiements et les achats te sont toujours demandés. Il peut agir d'après ce qu'il lit, comme un e-mail ou une page web : n'active cette option que si tu lui fais confiance pour cela.",
  "fullaccess.noPayments.p2":
    "L'app reconnaît un paiement grâce à ses contrôles intégrés : un message qui ne fait que mentionner un paiement peut donc aussi demander, et un paiement formulé de manière inhabituelle pourrait ne pas être repéré. Les mots de passe et les réglages de sécurité te concernent toujours. Quand un relecteur automatique est configuré, il lit aussi, une fois, chaque commande et chaque script que le membre exécute sur son ordinateur pour un mot de passe, un réglage de sécurité ou un paiement fait ainsi, même si tu as désactivé le relecteur ; quand aucun n'est configuré, une commande n'est pas lue. Cela s'applique à ce que tu demandes dans tes propres chats, pas aux routines ni aux check-ins. Tu peux le désactiver à tout moment, et cela s'arrête aussitôt.",
  "fullaccess.noBots": "Aucun membre pour l'instant.",
  "fullaccess.legend": "Accès pour {name}",
  "fullaccess.radioAria": "{label} pour {name}",
  "fullaccess.summary.off":
    "Demande avant d'envoyer, de payer, de signer, de réserver ou de supprimer.",
  "fullaccess.summary.noPayments":
    "Agit sans demander, sauf que les paiements et les achats te sont toujours demandés. Depuis {since}.",
  "fullaccess.summary.full":
    "Agit sans demander, paiements compris, sans limite de montant. Depuis {since}.",
  "fullaccess.doneTitle": "Fait sans demander",
  "fullaccess.doneDescription":
    "Ce qu'un membre avec Full access a fait sans te demander, du plus récent au plus ancien.",
  "fullaccess.nothingYet": "Rien pour l'instant.",
  "fullaccess.all.title": "Mode automatique",
  "fullaccess.all.description":
    "Réglez l'accès complet de tous vos membres d'un coup, au lieu de le faire un par un. Cela ne règle que le choix de chaque membre ci-dessous, pour vous seul; vous pouvez ensuite changer un membre à la fois.",
  "fullaccess.all.open": "Régler pour tous les membres",
  "fullaccess.all.dialogDescription":
    "Les trois mêmes choix que pour un membre. Les mots de passe et les réglages de sécurité restent pour vous, et cela ne vaut que pour ce que vous demandez dans vos propres conversations.",
  "fullaccess.all.off": "Désactivé",
  "fullaccess.all.noPayments": "Automatique sans paiements",
  "fullaccess.all.full": "Automatique complet",
  "fullaccess.all.offText":
    "Chaque membre vous redemande avant d'envoyer, de payer, de signer, de réserver ou de supprimer.",
  "fullaccess.all.noPayments.p1":
    "Chaque membre enverra, signera, réservera et supprimera sans vous demander d'abord. Les paiements et les achats vous sont encore demandés. Un membre peut agir sur ce qu'il lit, comme un e-mail ou une page web : ne choisissez ceci que si vous leur faites confiance à tous.",
  "fullaccess.all.full.p1":
    "Chaque membre enverra, paiera, signera, réservera et supprimera sans vous demander d'abord. Un membre peut agir sur ce qu'il lit, comme un e-mail ou une page web : ne choisissez ceci que si vous leur faites confiance à tous.",
  "fullaccess.all.fullWarning":
    "Attention : automatique complet pour tous les membres",
  "fullaccess.all.understood":
    "J'ai compris, et je veux que chaque membre agisse sans demander, paiements compris.",
  "fullaccess.all.later":
    "Un membre ajouté plus tard commence avec ceci désactivé, jusqu’à ce que vous le régliez.",
  "fullaccess.all.apply": "Appliquer : {label}",
  "approvals.audience.owner": "Seulement son propriétaire",
  "approvals.audience.team": "Tout le monde",
  "approvals.audience.outside": ", et les entrées extérieures",
  "approvals.audience.nobody": "Personne de nommé",
  "approvals.audience.groups": {
    one: "Le groupe {names}",
    other: "Les groupes {names}",
    many: "Les groupes {names}",
  },
  "approvals.audience.people": {
    one: "{count} personne",
    other: "{count} personnes",
    many: "{count} de personnes",
  },
  "approvals.audience.join": "{a} et {b}",
  "approvals.card.waiting": "En attente de ton OK",
  "approvals.card.waitingAria": "En attente de ton approbation",
  "approvals.card.needsYou": "À toi de décider : {title}",
  "approvals.card.handedToYou": "Transmis à toi : {reason}",
  "approvals.card.refuse": "Refuser",
  "approvals.card.allowOnce": "Autoriser une fois",
  "approvals.card.alwaysAllow": "Toujours autoriser",
  "approvals.card.dontDoIt": "Ne pas le faire",
  "approvals.card.iDidIt": "Je l'ai fait moi-même",
  "approvals.card.details": "Détails",
  "approvals.card.showLess": "Afficher moins",
  "approvals.card.showAll": "Afficher les {count} caractères",
  "approvals.card.receipt.allowOnce": "Autorisé une fois par toi",
  "approvals.card.receipt.allowAlways": "Toujours autorisé",
  "approvals.card.receipt.deny": "Refusé par toi",
  "approvals.card.receipt.handled": "Tu l'as fait toi-même",
  "approvals.card.outcome.sent": "Envoyé",
  "approvals.card.outcome.done": "Fait",
  "approvals.card.outcome.didntWork": "Échec",
  "approvals.card.outcome.refused": "Refusé",
  "approvals.card.outcome.allowed": "Autorisé",
  "approvals.view.field.to": "À",
  "approvals.view.field.cc": "Cc",
  "approvals.view.field.bcc": "Cci",
  "approvals.view.field.subject": "Objet",
  "approvals.view.field.rule": "La règle",
  "approvals.view.field.happens": "Ce qui se passe",
  "approvals.view.field.add": "Ajouter",
  "approvals.view.field.remove": "Retirer",
  "approvals.view.field.messages": "Messages",
  "approvals.view.field.notFound": "Introuvables",
  "approvals.view.unknownSender": "Expéditeur inconnu",
  "approvals.view.noSubject": "(sans objet)",
  "approvals.view.tool.writeFile": "Écrire un fichier",
  "approvals.view.tool.readFile": "Lire un fichier",
  "approvals.view.tool.listFiles": "Lister les fichiers",
  "approvals.view.tool.downloadFile": "Télécharger un fichier",
  "approvals.view.tool.runCommand": "Exécuter une commande",
  "approvals.view.tool.createRoutine": "Créer une routine",
  "approvals.view.tool.updateRoutine": "Modifier une routine",
  "approvals.view.tool.deleteRoutine": "Supprimer une routine",
  "approvals.view.tool.createTrigger": "Créer un déclencheur",
  "approvals.view.app.routines": "Routines",
  "approvals.view.cron.daily": "Chaque jour à {time}",
  "approvals.view.cron.weekly": "Chaque {day} à {time}",
  "approvals.view.cron.weekdays": "Du lundi au vendredi à {time}",
  "approvals.view.routine.instruction": "Consigne",
  "approvals.view.routine.schedule": "Horaire",
  "approvals.view.routine.timezone": "Fuseau horaire",
  "approvals.view.routine.timezoneUtcDefault":
    "UTC (aucun fuseau horaire indiqué)",
  "approvals.view.routine.channel": "Canal",
  "approvals.view.routine.enabled": "Activée",
  "approvals.view.routine.skipWhenQuiet": "Ignorer s'il n'y a rien de nouveau",
  "approvals.view.routine.kind": "Type",
  "approvals.view.routine.listens": "Écoute",
  "approvals.view.routine.field": "Champ",
  "approvals.view.routine.equals": "Égal à",
  "approvals.view.routine.repository": "Dépôt",
  "approvals.view.routine.senders": "Expéditeurs",
  "approvals.view.routine.team": "Équipe",
  "approvals.view.routine.mode": "Mode",
  "approvals.view.routine.channels": "Canaux",
  "approvals.view.routine.phrases": "Phrases",
  "approvals.view.routine.reactions": "Réactions",
  "approvals.view.arg.path": "Chemin",
  "approvals.view.arg.contents": "Contenu",
  "approvals.view.arg.url": "URL",
  "approvals.view.arg.query": "Recherche",
  "approvals.view.arg.name": "Nom",
  "approvals.view.arg.file": "Fichier",
  "approvals.view.arg.folder": "Dossier",
  "approvals.view.arg.command": "Commande",
  "access.req.title": "Demandes",
  "access.req.loadError":
    "Impossible de charger les demandes d'accès. Recharge la page.",
  "access.req.descApp":
    "Des personnes demandent cette app. Approuver fait aussitôt ce qu'elles ont demandé.",
  "access.req.descAll":
    "Des personnes demandent qu'une app soit activée, donnée à un membre ou connectée. Approuver fait aussitôt ce qu'elles ont demandé.",
  "access.req.aBot": "un membre",
  "access.req.theBot": "le membre",
  "access.req.somebody": "Quelqu'un",
  "access.req.enable": "Activer {app} pour {bot}",
  "access.req.grantMore": "Donner à {bot} plus de {app} : {list}",
  "access.req.grant": "Donner {app} à {bot}",
  "access.req.connectShared": "Connecter le compte {app} partagé",
  "access.req.asked": "{who} l'a demandé {when}{forBot}.",
  "access.req.forBot": ", pour {bot}",
  "access.req.approving": "Approbation…",
  "access.req.botPage": "la page du membre sous {app}",
  "access.req.toolRead": "{name} (lecture seule)",
  "access.req.toolWrite": "{name} (modifie quelque chose)",
  "access.req.gives":
    "Approuver donne à {bot} exactement ces outils et rien d'autre : {list}.",
  "access.req.readOnly":
    "Approuver donne à {bot} uniquement les actions en lecture seule de {app}. Choisis les autres dans {page}.",
  "access.req.canSend": {
    one: "{names} peut envoyer au nom de la personne.",
    other: "{names} peuvent chacun envoyer au nom de la personne.",
    many: "{names} peuvent chacun envoyer au nom de la personne.",
  },
  "access.req.unreviewed": {
    one: "Aucune liste vérifiée n'indique ce que fait {names} dans {app} : il peut donc envoyer au nom de la personne.",
    other:
      "Aucune liste vérifiée n'indique ce que font {names} dans {app} : chacun peut donc envoyer au nom de la personne.",
    many: "Aucune liste vérifiée n'indique ce que font {names} dans {app} : chacun peut donc envoyer au nom de la personne.",
  },
  "access.req.neverGives": {
    one: "Approuver ne donne jamais un tel outil : autorise-le dans les réglages, dans {page}.",
    other:
      "Approuver ne donne jamais de tels outils : autorise-les dans les réglages, dans {page}.",
    many: "Approuver ne donne jamais de tels outils : autorise-les dans les réglages, dans {page}.",
  },
  "access.req.and": "{a} et {b}",
  "passwords.saveTo": "Enregistrer dans Mots de passe",
  "passwords.httpsOnly":
    "Les identifiants enregistrés ne sont utilisés que sur des adresses https, car avec http d'autres peuvent lire le mot de passe en chemin.",
  "passwords.exampleKey":
    "Cette installation utilise encore la clé d'exemple publique : aucun nouvel identifiant n'est enregistré, et quiconque a une copie de sa base de données pourrait lire un mot de passe enregistré. Pour la changer, arrête FreeDuet, lance bun scripts/rekey-vault.ts dans le dossier openbot et suis ses étapes. Ne modifie pas la clé à la main : les identifiants enregistrés ne s'ouvriraient plus.",
  "responsibilities.run.waitKind.approval": "ton approbation",
  "responsibilities.run.waitKind.question": "ta réponse",
  "responsibilities.run.waitKind.handoff": "ta prise de relais",
  "responsibilities.run.waitKind.signIn": "ta connexion",
  "responsibilities.run.waitKind.other": "toi",
  "responsibilities.new.description":
    "Un objectif continu. Le membre y travaille dans la conversation que tu choisis.",
  "responsibilities.new.chooseConversation": "Choisis une conversation",
  "responsibilities.new.loadMore": "Charger plus de conversations",
  "responsibilities.new.titleExample": "Tenir à jour le rapport client",
  "responsibilities.new.criteriaExample":
    "Le rapport contient le graphique du trimestre en cours et un lien vers la source.",
  "responsibilities.new.eventSource": "Source d'événements",
  "responsibilities.new.source.none": "Lancer sur demande",
  "responsibilities.new.githubHelp":
    "Les événements viennent des dépôts que tu as connectés dans {link}.",
  "responsibilities.new.eventType": "Type d'événement",
  "responsibilities.new.creating": "Création…",
  "responsibilities.new.create": "Créer la responsabilité",
  "triggers.kind.email": "E-mail",
  "triggers.help.webhook":
    "Envoie un POST JSON à cette URL avec l'en-tête Authorization, ou avec les en-têtes de signature Standard Webhooks. Un 200 signifie que c'est reçu, pas que l'exécution est terminée.",
  "triggers.help.github":
    "Dans Settings → Webhooks du dépôt, mets cette URL comme payload URL, application/json comme content type, et la clé comme secret.",
  "triggers.help.linear":
    "Dans Linear, Settings → API → Webhooks : indique l'URL, puis colle ici le signing secret que Linear affiche.",
  "triggers.help.sentry":
    "Dans une intégration interne Sentry, indique l'URL du webhook, puis colle ici le client secret de l'intégration.",
  "triggers.help.pagerduty":
    "Dans PagerDuty, Integrations → Generic Webhooks (v3) : indique l'URL, puis colle ici le secret affiché à la création.",
  "triggers.help.email":
    "Envoie ou transfère un e-mail à cette adresse pour lancer une exécution.",
  "triggers.help.slack":
    "Se lance sur les événements Slack que ce membre reçoit. Les messages envoyés avant l'ajout du déclencheur sont ignorés.",
  "triggers.slack.mention": "Le membre est mentionné",
  "triggers.slack.phrase": "Un message contient une expression",
  "triggers.slack.reaction": "Une réaction est ajoutée",
  "triggers.slack.message": "N'importe quel message",
  "triggers.f.inChannels": "dans {channels}",
  "triggers.f.everyChannel": "dans chaque canal où se trouve le membre",
  "triggers.f.mention": "quand le membre est mentionné",
  "triggers.f.anyMessage": "sur n'importe quel message",
  "triggers.f.phrases": "sur les messages contenant {phrases}",
  "triggers.f.or": " ou ",
  "triggers.f.reactions": "sur les réactions",
  "triggers.f.slack": "{what} {where} (espace de travail {team})",
  "triggers.f.events": "événements {types}",
  "triggers.f.everyEvent": "chaque événement",
  "triggers.f.where": "quand {path} = {equals}",
  "triggers.f.from": "de {from}",
  "triggers.f.fromSenders": "de {senders} (authentifié)",
  "triggers.title": "Déclencheurs",
  "triggers.add": "Ajouter un déclencheur",
  "triggers.notActive.paused":
    "Cette responsabilité est en pause. Ses déclencheurs ne la lanceront pas.",
  "triggers.notActive.completed":
    "Cette responsabilité est terminée. Ses déclencheurs ne la lanceront pas.",
  "triggers.none":
    "Aucun déclencheur. Elle s'exécute quand tu appuies sur Lancer maintenant, ou sur les événements ci-dessus.",
  "triggers.removeForGood": "Supprimer définitivement",
  "triggers.keep": "Garder",
  "triggers.runOnAria": "Lancer sur ce déclencheur {kind}",
  "triggers.postTo": "POST vers",
  "triggers.copyUrl": "Copier l'URL",
  "triggers.copyAddress": "Copier l'adresse",
  "triggers.emailOff":
    "L'e-mail n'est pas encore configuré sur {product} : cette adresse ne peut donc pas recevoir de messages. Un administrateur doit l'activer.",
  "triggers.key": "Clé",
  "triggers.copyKey": "Copier la clé",
  "triggers.copyHeader": "Copier l'en-tête",
  "triggers.showKey": "Afficher la clé",
  "triggers.replaceKey": "Remplacer la clé",
  "triggers.secretSaved": "Signing secret enregistré",
  "triggers.secretWaiting": "En attente du signing secret",
  "triggers.secret": "Signing secret",
  "triggers.pasteNew": "Colle un nouveau secret pour le remplacer",
  "triggers.paste": "Colle le signing secret",
  "triggers.saveSecret": "Enregistrer le secret",
  "triggers.addDescription":
    "Quelque chose d'extérieur à {product} qui lance cette responsabilité.",
  "triggers.slackTeam": "ID de l'équipe Slack",
  "triggers.fireOn": "Déclencher sur",
  "triggers.phrases": "Expressions (séparées par des virgules)",
  "triggers.reactions": "Réactions (vide : toutes)",
  "triggers.channelIds":
    "ID de canaux (vide : tous ceux où se trouve le membre)",
  "triggers.eventTypes": "Types d'événements",
  "triggers.onlyWhen": "Seulement quand le champ",
  "triggers.equals": "est égal à",
  "triggers.repository": "Dépôt (facultatif)",
  "triggers.senders": "Expéditeurs autorisés (vide : personne)",
  "triggers.secretLater": "Signing secret (peut être ajouté plus tard)",
  "triggers.adding": "Ajout…",
  "triggers.addKind": "Ajouter un déclencheur {kind}",
  "triggers.example.webhook": "deploy.finished (vide : tous)",
  "routines.cal.intro":
    "Les {days} prochains jours, pour les routines activées. Les heures sont dans ton fuseau horaire.",
  "routines.cal.none":
    "Aucune routine pour l'instant : rien n'est donc planifié.",
  "routines.cal.noneOn":
    "Aucune de ces routines n'est activée : aucune ne s'exécutera donc.",
  "routines.cal.nothing":
    "Rien n'est planifié dans les {days} prochains jours.",
  "routines.cal.truncated":
    "Seules les {max} premières exécutions de ces {days} jours sont listées.",
  "routines.cal.paused": {
    one: "{count} routine en pause, donc non listée ici. Active-en une pour voir quand elle s'exécute.",
    other:
      "{count} routines en pause, donc non listées ici. Active-en une pour voir quand elle s'exécute.",
    many: "{count} de routines en pause, donc non listées ici. Active-en une pour voir quand elle s'exécute.",
  },
  "routines.week.nothing":
    "Rien n'est planifié pour le reste de cette semaine.",
  "routines.week.label": "Cette semaine",
  "routines.week.today": "aujourd'hui",
  "routines.week.now": "Maintenant, {time}",
  "routines.week.next": "Ensuite :",
  "routines.week.nothingElse": "Rien d'autre n'est planifié cette semaine.",
  "routines.week.truncated":
    "Seules les premières exécutions des prochains jours sont listées : une routine très active peut donc ne pas apparaître tous les jours.",
  "routines.week.historyError":
    "Les exécutions déjà passées n'ont pas pu être chargées : elles ne sont donc pas affichées.",
  "routines.week.note":
    "Les heures sont dans ton fuseau horaire. Une routine qui s'exécute plus d'une fois par heure apparaît comme un seul bloc pour la journée.",
  "routines.week.summary": "{count} exécutions, toutes les ~{minutes} min",
  "routines.week.gone": "{label}, conversation supprimée",
  "routines.card.label": "Routine",
  "routines.card.cancelled": "Routine annulée",
  "routines.card.readError": "Cette routine n'a pas pu être lue.",
  "routines.card.reading": "Lecture de cette routine…",
  "routines.card.gone": "Cette routine n'existe plus",
  "routines.card.cannotSend":
    "Cette conversation ne peut pas recevoir de message pour le moment. Écris la modification dans la zone de message ci-dessous.",
  "routines.card.confirm": "Annuler cette routine ?",
  "routines.card.yes": "Oui, l'annuler",
  "routines.card.no": "Non, la garder",
  "routines.card.pause": "Mettre en pause",
  "routines.card.resume": "Reprendre",
  "routines.card.edit": "Modifier",
  "routines.card.whatChange": "Qu'est-ce qui doit changer ?",
  "routines.card.send": "Envoyer la modification",
  "routines.card.writeBelow":
    "Écris la modification dans la zone de message ci-dessous.",
  "routines.card.close": "Fermer",
  "admin.boundaries.title": "Limites",
  "admin.boundaries.descLead":
    "Ce qu'un membre peut et ne peut pas faire avec son ordinateur. Chaque action est vérifiée avant d'avoir lieu. Les refus apparaissent dans",
  "admin.boundaries.descAudit": "Audit",
  "admin.boundaries.descTail": "avec la règle qui les a refusés.",
  "admin.boundaries.whenTitle": "Quand une règle correspond",
  "admin.boundaries.whenDesc":
    "Arrêter l'action, ou l'enregistrer et la laisser passer. Enregistrer te permet d'essayer une règle sur une activité réelle avant qu'elle ne refuse quoi que ce soit.",
  "admin.boundaries.modeEnforce": "Arrêter l'action",
  "admin.boundaries.modeRecord": "L'enregistrer et l'autoriser",
  "admin.boundaries.modeEnforceNote":
    "Le membre est arrêté et on lui dit quelle règle l'a refusé.",
  "admin.boundaries.modeRecordNote":
    "Rien n'est arrêté. Chaque correspondance est enregistrée comme si elle avait été refusée.",
  "admin.boundaries.neverTitle": "Les membres ne peuvent jamais",
  "admin.boundaries.neverLead":
    "Vérifiées en premier. Une correspondance arrête l'action, et on dit au membre quelle règle l'a refusée. Les règles sont en CEL. Elles peuvent vérifier",
  "admin.boundaries.neverMid1": ", l'élément, la touche",
  "admin.boundaries.neverMid2": "pressée, le fichier, la",
  "admin.boundaries.neverMid3": "exécutée, et",
  "admin.boundaries.neverMid4": "pour les outils externes.",
  "admin.boundaries.neverMid5": "dit ce qui a lancé l'exécution :",
  "admin.boundaries.neverTail":
    "Une exécution planifiée agit comme son propriétaire, donc",
  "admin.boundaries.neverTail2":
    "seul ne peut pas te le dire. Une règle qui ne peut pas être évaluée compte comme une correspondance. Une faute de frappe ne laisse jamais passer une action.",
  "admin.boundaries.or": "ou",
  "admin.boundaries.noRules":
    "Aucune règle. Chaque action est autorisée et enregistrée.",
  "admin.boundaries.remove": "Retirer",
  "admin.boundaries.ruleLabel": "Une règle, écrite en CEL",
  "admin.boundaries.testing": "Test en cours…",
  "admin.boundaries.testFirst": "Tester d'abord",
  "admin.boundaries.addRule": "Ajouter une règle",
  "admin.boundaries.preset.form": "Ne jamais envoyer un formulaire",
  "admin.boundaries.preset.formCost":
    "Empêche aussi le membre d'appuyer sur Entrée ailleurs. Un formulaire peut s'envoyer avec Entrée dans n'importe quel champ. Cela ne couvre pas un choix dans un menu ou un champ de date, dont le changement peut envoyer un formulaire tout seul.",
  "admin.boundaries.preset.password":
    "Ne jamais taper dans un champ de mot de passe",
  "admin.boundaries.preset.passwordCost":
    "Un champ de mot de passe avec un autre libellé n'est pas couvert. La règle s'appuie sur le libellé.",
  "admin.boundaries.preset.social": "Rester hors des réseaux sociaux",
  "admin.boundaries.preset.socialCost":
    "Seulement ces deux hôtes. Un lien qui redirige vers eux depuis ailleurs est autorisé.",
  "admin.boundaries.otherwiseTitle": "Sinon ils peuvent",
  "admin.boundaries.otherwiseDesc":
    "S'applique à tout ce que la liste ci-dessus n'a pas retenu. Une liste vide ici n'autorise rien, et chaque action est refusée.",
  "admin.boundaries.allowAll": "true, tout ce qui n'est pas refusé ci-dessus",
  "admin.boundaries.saved":
    "Enregistré. S'applique à la prochaine action de n'importe quel membre.",
  "admin.boundaries.footer":
    "Les changements s'appliquent à la prochaine action de n'importe quel membre. Ils restent après un redémarrage.",
  "admin.boundaries.dry.none":
    "Aucune action d'ordinateur enregistrée pour tester pour l'instant. La règle est valide. Tu verras ce qu'elle retient une fois que les membres auront agi.",
  "admin.boundaries.dry.zero":
    "Testée sur les {scanned} dernières actions enregistrées. Cette règle n'en aurait refusé aucune. Elle peut quand même correspondre à des actions futures.",
  "admin.boundaries.dry.some":
    "Testée sur les {scanned} dernières actions enregistrées. Cette règle en aurait refusé {refused}.",
  "admin.boundaries.dry.wouldRefuse": "Refuserait",
  "admin.boundaries.dry.wouldAllow": "Autoriserait maintenant",
  "admin.boundaries.dry.on": "sur « {name} »",
  "admin.boundaries.dry.running": "exécute",
  "admin.boundaries.dry.touching": "touche {file}",
  "admin.boundaries.dry.first":
    "Affichage des {shown} premières. Le total ci-dessus couvre tout ce qui a été vérifié.",
  "admin.people.title": "Personnes",
  "admin.people.desc":
    "Toutes les personnes qui se sont connectées. Les admins peuvent ouvrir ces écrans. Tous les autres parlent aux membres.",
  "admin.people.whoTitle": "Qui est ici",
  "admin.people.whoDesc":
    "Les adresses de INITIAL_ADMIN_EMAILS sont toujours admins. Tu ne peux pas les changer ici.",
  "admin.people.stopped": {
    one: "{count} ordinateur arrêté",
    many: "{count} d'ordinateurs arrêtés",
    other: "{count} ordinateurs arrêtés",
  },
  "admin.people.stoppedFailed": ". {failed} n'ont pas pu être arrêtés",
  "admin.people.disksKept": ". Leurs disques sont conservés.",
  "admin.people.searchLabel": "Rechercher des personnes",
  "admin.people.searchPlaceholder": "Rechercher par nom ou adresse",
  "admin.people.loadError":
    "Impossible de charger les personnes. Recharge la page.",
  "admin.people.noMatch": "Personne ne correspond à « {query} ».",
  "admin.people.nobody":
    "Personne ne s'est encore connecté. Les personnes apparaîtront ici dès qu'elles le feront.",
  "admin.people.lastSignedIn": "dernière connexion {date}",
  "admin.people.neverSignedIn": "jamais connecté",
  "admin.people.noProvider": "aucun fournisseur",
  "admin.people.accessRemoved": "Accès retiré",
  "admin.people.adminByConfig": "Admin par configuration",
  "admin.people.stopComputers": "Arrêter les ordinateurs",
  "admin.people.restore": "Rétablir",
  "admin.people.remove": "Retirer",
  "admin.people.adminSwitch": "Admin : {email}",
  "admin.people.loading": "Chargement…",
  "admin.people.showMore": "Afficher plus",
  "admin.boundaries.and": "et",
  "admin.credentials.title": "Identifiants",
  "admin.credentials.add": "Ajouter un identifiant",
  "admin.credentials.desc":
    "Clés et jetons de ce déploiement. {product} n'affiche jamais un secret une fois enregistré.",
  "admin.credentials.dialogDesc":
    "Enregistré pour ce déploiement. Tu ne reverras pas le secret.",
  "admin.credentials.type": "Type",
  "admin.credentials.model": "Modèle",
  "admin.credentials.connector": "Connecteur",
  "admin.credentials.provider": "Fournisseur",
  "admin.credentials.keyId": "ID de la clé",
  "admin.credentials.secret": "Secret",
  "admin.credentials.replaces":
    "Cette clé a déjà un identifiant actif. L'enregistrement le remplace et révoque l'ancien.",
  "admin.credentials.saveError":
    "Impossible d'enregistrer l'identifiant. Réessaie.",
  "admin.credentials.cancel": "Annuler",
  "admin.credentials.saving": "Enregistrement…",
  "admin.credentials.save": "Enregistrer l'identifiant",
  "admin.credentials.savedTitle": "Identifiants enregistrés",
  "admin.credentials.loadError":
    "Impossible de charger les identifiants. Recharge la page.",
  "admin.credentials.empty":
    "Aucun identifiant pour l'instant. Ajoutes-en un avec Ajouter un identifiant.",
  "admin.credentials.revoked": "révoqué",
  "admin.credentials.active": "actif",
  "admin.credentials.revoke": "Révoquer",
  "admin.idp.title": "Fournisseurs d'identité",
  "admin.idp.add": "Ajouter un fournisseur",
  "admin.idp.desc":
    "Le fournisseur SAML ou OpenID Connect propre à ton entreprise. Les gens se connectent avec leur e-mail, et son domaine choisit le fournisseur.",
  "admin.idp.registeredTitle": "Enregistrés",
  "admin.idp.registeredDesc":
    "Google, Microsoft et Okta sont définis dans l'environnement. Ils n'apparaissent pas ici.",
  "admin.idp.loadError":
    "Impossible de charger les fournisseurs d'identité. Recharge la page.",
  "admin.idp.empty":
    "Aucun fournisseur d'identité pour l'instant. Ajoutes-en un avec les métadonnées de ton équipe d'identité.",
  "admin.idp.remove": "Retirer",
  "admin.idp.dialogTitle": "Ajouter un fournisseur d'identité",
  "admin.idp.name": "Nom",
  "admin.idp.domain": "Domaine de l'e-mail",
  "admin.idp.domainNote":
    "Toute personne ayant une adresse de ce domaine se connecte ici. Sépare plusieurs domaines par des virgules.",
  "admin.idp.issuer": "Émetteur",
  "admin.idp.signOnUrl": "URL de connexion",
  "admin.idp.metadata": "XML de métadonnées",
  "admin.idp.metadataNote":
    "Le fichier de ton équipe d'identité. Il comprend le certificat de signature.",
  "admin.idp.clientId": "ID client",
  "admin.idp.clientSecret": "Secret client",
  "admin.idp.cancel": "Annuler",
  "admin.idp.adding": "Ajout…",
  "admin.idp.addShort": "Ajouter",
  "admin.audit.decision.bot.declined": "Le membre a refusé",
  "admin.audit.decision.agent.stream_stalled": "Le membre a cessé de répondre",
  "admin.audit.decision.computer.policy_loaded": "Limite au démarrage",
  "admin.audit.decision.computer.isolation_loaded": "Isolation au démarrage",
  "admin.audit.decision.computer.control_taken": "Une personne a pris la main",
  "admin.audit.decision.computer.control_released":
    "La main est revenue au membre",
  "admin.audit.decision.computer.help_requested":
    "Le membre a demandé de l'aide",
  "admin.audit.decision.computer.secret_requested":
    "Le membre a demandé un secret",
  "admin.audit.decision.computer.secret_supplied":
    "Une personne a fourni un secret",
  "admin.audit.decision.computer.reset": "L'ordinateur a été réinitialisé",
  "admin.audit.decision.computer.updated": "L'ordinateur a été mis à jour",
  "admin.audit.decision.computer.stopped": "Une personne a appuyé sur arrêt",
  "admin.audit.decision.component.granted": "Accordé à ce membre",
  "admin.audit.decision.component.revoked": "Retiré à ce membre",
  "admin.audit.decision.component.published":
    "Publié. Tous les membres peuvent l'utiliser",
  "admin.audit.decision.component.unpublished":
    "Dépublié. Aucun membre ne peut l'utiliser",
  "admin.audit.decision.component.draft_saved":
    "Brouillon enregistré, pas encore publié",
  "admin.audit.decision.component.refused": "Refusé",
  "admin.audit.decision.component.function_granted": "Peut lire ceci",
  "admin.audit.decision.component.function_revoked": "Ne peut plus lire ceci",
  "admin.audit.decision.component.function_called": "A lu de vraies données",
  "admin.audit.decision.component.function_refused": "Refusé",
  "admin.audit.decision.component.function_failed": "N'a pas pu le lire",
  "admin.audit.decision.mcp.tools_discovered":
    "Outils proposés pour une exécution",
  "admin.audit.decision.mcp.call_succeeded": "Appelé au nom de ce membre",
  "admin.audit.decision.mcp.call_rejected": "Bloqué",
  "admin.audit.decision.mcp.call_failed": "Le serveur n'a pas répondu",
  "admin.audit.decision.mcp.callback_refused":
    "N'a pas pu confirmer de quel membre il s'agissait",
  "admin.audit.decision.configuration.changed": "Configuration modifiée",
  "admin.audit.decision.credential.created": "Identifiant enregistré",
  "admin.audit.discovery.under-floor":
    "Assez peu d'outils pour tous les proposer",
  "admin.audit.discovery.nothing-declared":
    "Aucune compétence ne déclare un de ces outils",
  "admin.audit.discovery.unavailable":
    "Choix impossible, donc tous ont été proposés",
  "admin.audit.discovery.nothing-chosen":
    "Aucune compétence appliquée, donc tous ont été proposés",
  "admin.audit.discovery.selected": "Choisis par compétence",
  "admin.audit.title": "Audit",
  "admin.audit.desc":
    "Chaque action d'un membre, et chacune que la politique de ce déploiement a refusée.",
  "admin.audit.export": "Exporter en CSV",
  "admin.audit.exporting": "Export en cours…",
  "admin.audit.refresh": "Actualiser",
  "admin.audit.exportFailed":
    "Impossible d'exporter les événements d'audit. Réessaie.",
  "admin.audit.filter.all": "Tout",
  "admin.audit.filter.computer": "Actions d'ordinateur",
  "admin.audit.filter.blocked": "Bloqué",
  "admin.audit.filter.didNot": "N'a pas eu lieu",
  "admin.audit.filter.nobody": "Personne ne surveille",
  "admin.audit.capped":
    "Le fichier contient les {count} événements les plus récents, pas tous. Resserre le filtre ou les dates pour exporter le reste.",
  "admin.audit.loadError":
    "Impossible de charger le journal d'audit. Recharge la page.",
  "admin.audit.empty": "Aucun événement ne correspond encore à ce filtre.",
  "admin.audit.col.when": "Quand",
  "admin.audit.col.what": "Quoi",
  "admin.audit.col.on": "Sur",
  "admin.audit.col.bot": "Membre",
  "admin.audit.col.startedBy": "Lancé par",
  "admin.audit.col.decision": "Décision",
  "admin.audit.by.routine": "Une routine",
  "admin.audit.by.handedOnBy": "Transmis par {name}",
  "admin.audit.by.handedOn": "Transmis",
  "admin.audit.by.memory": "Une source de mémoire",
  "admin.audit.by.responsibility": "Une responsabilité",
  "admin.audit.by.deployment": "Ce déploiement",
  "admin.audit.by.remote": "Un navigateur non associé à l'ordinateur",
  "admin.audit.by.person": "Une personne",
  "admin.audit.routed.mention": "La personne a choisi ce membre",
  "admin.audit.routed.default": "Envoyé au membre par défaut",
  "admin.audit.routed.meant": "Envoyé au membre auquel il était destiné",
  "admin.audit.toolsOf": "{offered} outils sur {granted}",
  "admin.audit.blocked": "Bloqué",
  "admin.audit.didNot": "N'a pas eu lieu",
  "admin.audit.uncertain": "Résultat incertain",
  "admin.audit.allowed": "Autorisé",
  "admin.audit.reportedByBot": ", signalé par le membre lui-même",
  "admin.audit.dryRun": "essai à blanc : enregistré, non appliqué",
  "admin.nav.back": "Retour à l'app",
  "admin.nav.overview": "Vue d'ensemble",
  "admin.nav.reach": "Ce que les membres peuvent atteindre",
  "admin.nav.do": "Ce que les membres peuvent faire",
  "admin.nav.in": "Qui peut entrer",
  "admin.nav.happened": "Ce qui s'est passé",
  "admin.nav.credentials": "Identifiants",
  "admin.nav.boundaries": "Limites",
  "admin.nav.approvals": "Approbations",
  "admin.nav.computers": "Ordinateurs",
  "admin.nav.plugins": "Plugins",
  "admin.nav.skills": "Compétences",
  "admin.nav.learning": "Apprentissage automatique",
  "admin.nav.components": "Composants d'interface",
  "admin.nav.playground": "Playground",
  "admin.nav.people": "Personnes",
  "admin.nav.idp": "Fournisseurs d'identité",
  "admin.nav.audit": "Audit",
  "admin.enterprise.mode.allow_all": "Autoriser tout accès au réseau",
  "admin.enterprise.mode.defaults_plus_allowlist":
    "Valeurs par défaut plus liste autorisée de l'équipe",
  "admin.enterprise.mode.allowlist_only":
    "Liste autorisée de l'équipe uniquement",
  "admin.enterprise.noPolicy":
    "Aucune politique. Les ordinateurs des membres peuvent atteindre tout ce que le cluster autorise",
  "admin.enterprise.locked": " · verrouillé",
  "admin.enterprise.loadError":
    "Impossible de charger les contrôles d'entreprise. Recharge la page.",
  "admin.enterprise.title": "Contrôles d'entreprise",
  "admin.enterprise.description":
    "Ce que les personnes peuvent utiliser, comment les ordinateurs des membres accèdent au réseau et ce qui est enregistré. Chaque modification apparaît dans l'Audit.",
  "admin.enterprise.signin.description":
    "Les adresses de {env} peuvent toujours utiliser la connexion via un réseau social, comme accès de secours. Chacune de ces connexions apparaît dans l'Audit.",
  "admin.enterprise.signin.title": "Connexion",
  "admin.enterprise.sso.title": "Exiger le SSO",
  "admin.enterprise.sso.on":
    "Les personnes ne peuvent se connecter que via un fournisseur SAML ou OpenID Connect enregistré.",
  "admin.enterprise.sso.off":
    "Les personnes peuvent aussi se connecter avec Google, Microsoft ou Okta.",
  "admin.enterprise.scim.title": "Provisionnement SCIM",
  "admin.enterprise.scim.on":
    "URL de base de l'annuaire {url} avec le jeton porteur {env}. Le déprovisionnement met fin aux sessions, bloque l'adresse, retire les identifiants des connecteurs et arrête leurs ordinateurs.",
  "admin.enterprise.scim.unsetUrl": "(définis BETTER_AUTH_URL)",
  "admin.enterprise.scim.off":
    "Désactivé. Définis {env} pour accepter le provisionnement depuis Okta, Entra ou un autre annuaire.",
  "admin.enterprise.on": "Activé",
  "admin.enterprise.off": "Désactivé",
  "admin.enterprise.cap.description":
    "Chaque interrupteur s'applique à toute l'organisation. Un rôle peut le remplacer, et un groupe de l'annuaire peut recevoir une capacité que l'organisation a désactivée.",
  "admin.enterprise.cap.title": "Capacités",
  "admin.enterprise.cap.offFor":
    "Désactivée pour tout le monde, sauf si un rôle ou un groupe l'active.",
  "admin.enterprise.over.title": "Exceptions par rôle et par groupe",
  "admin.enterprise.over.none":
    "Aucune. Tout le monde reçoit les interrupteurs ci-dessus",
  "admin.enterprise.over.set": "{count} définies",
  "admin.enterprise.net.description":
    "Où les ordinateurs des membres peuvent se connecter. Les modifications atteignent les ordinateurs en marche en quelques secondes, sans redémarrage. La politique d'un groupe remplace celle de l'organisation, sauf si elle est verrouillée.",
  "admin.enterprise.net.title": "Réseau",
  "admin.enterprise.net.org": "Organisation",
  "admin.enterprise.net.group": "Groupe : {name}",
  "admin.enterprise.net.addGroup": "Ajouter une politique de groupe",
  "admin.enterprise.mcp.description":
    "Avec la liste autorisée activée, les membres ne peuvent appeler que les outils des serveurs MCP approuvés ici. Les appels vers tout autre serveur sont refusés.",
  "admin.enterprise.mcp.title": "Serveurs MCP",
  "admin.enterprise.mcp.only": "Serveurs approuvés uniquement",
  "admin.enterprise.mcp.approved": "{count} approuvés",
  "admin.enterprise.mcp.offDesc":
    "Désactivé. Les membres peuvent utiliser tout serveur enregistré auquel ils ont accès.",
  "admin.enterprise.mcp.onlyAria": "Serveurs MCP approuvés uniquement",
  "admin.enterprise.mcp.approveAria": "Approuver {name}",
  "admin.enterprise.models.description":
    "Le membre intégré fonctionne avec {model}. Un membre distant choisit le sien, et le modèle qu'il indique est enregistré.",
  "admin.enterprise.models.configured":
    "le modèle configuré pour ce déploiement",
  "admin.enterprise.models.title": "Modèles",
  "admin.enterprise.models.allowlist": "Liste de modèles autorisés",
  "admin.enterprise.models.allowlistOn":
    "Un membre intégré qui utilise un modèle absent de la liste est refusé avant de s'exécuter.",
  "admin.enterprise.models.allowlistOff":
    "Désactivée. N'importe quel modèle peut être utilisé.",
  "admin.enterprise.models.allowed": "Modèles autorisés",
  "admin.enterprise.models.none": "Aucun listé",
  "admin.enterprise.models.listDesc":
    "Un modèle par ligne, sous la forme fournisseur/modèle, par exemple {example}.",
  "admin.enterprise.rec.description":
    "Définis {env} pour envoyer en continu les événements d'audit et les actions des membres vers ton collecteur OpenTelemetry ou ton SIEM. Ils portent l'étiquette {tag}.",
  "admin.enterprise.rec.title": "Enregistrement et export",
  "admin.enterprise.rec.action": "Action Recording",
  "admin.enterprise.rec.actionOn":
    "Les commandes shell exécutées par les membres sont enregistrées sans leurs secrets et conservées {days} jours.",
  "admin.enterprise.rec.actionOff":
    "Désactivé. Les commandes n'apparaissent que dans l'Audit.",
  "admin.enterprise.rec.otel": "Export OpenTelemetry",
  "admin.enterprise.rec.otelOn": "Export en cours via OTLP/HTTP.",
  "admin.enterprise.rec.otelOff":
    "Non configuré. Définis {env} sur le serveur.",
  "admin.enterprise.comp.description":
    "Arrêter un ordinateur met fin aux membres qui y tournent et garde son disque. Le membre reçoit un ordinateur neuf à la session suivante. Pour arrêter les ordinateurs d'une seule personne, va dans Personnes.",
  "admin.enterprise.comp.title": "Ordinateurs",
  "admin.enterprise.comp.stopInactive": "Arrêter les ordinateurs inactifs",
  "admin.enterprise.comp.afterDays": "Après {days} jours sans utilisation",
  "admin.enterprise.usage.error":
    "Impossible de charger l'utilisation des modèles. Recharge la page.",
  "admin.enterprise.usage.empty":
    "Aucune exécution de membre ces 30 derniers jours.",
  "admin.enterprise.usage.runs":
    "{runs} exécutions par {people} {who} en 30 jours",
  "admin.enterprise.usage.person": "personne",
  "admin.enterprise.usage.people": "personnes",
  "admin.enterprise.usage.refused": " · {count} hors de la liste autorisée",
  "admin.enterprise.recorded.error":
    "Impossible de charger les actions enregistrées. Recharge la page.",
  "admin.enterprise.recorded.empty":
    "Aucune commande enregistrée pour l'instant.",
  "admin.enterprise.recorded.local": "Machine du membre",
  "admin.enterprise.recorded.bot": "Membre {id}",
  "admin.enterprise.sweep.stopping": "Arrêt en cours…",
  "admin.enterprise.sweep.now": "Arrêter les ordinateurs inactifs maintenant",
  "admin.enterprise.sweep.stopped": "{count} arrêtés.",
  "admin.enterprise.ov.admins": "Admins",
  "admin.enterprise.ov.members": "Membres",
  "admin.enterprise.ov.group": "Groupe : {name}",
  "admin.enterprise.ov.scope": "Portée",
  "admin.enterprise.ov.groupNote":
    "Un groupe ne peut qu'ajouter. Accorder donne la capacité aux personnes du groupe même si l'organisation l'a désactivée.",
  "admin.enterprise.ov.roleNote":
    "Le réglage d'un rôle remplace l'interrupteur de l'organisation pour toutes les personnes qui ont ce rôle.",
  "admin.enterprise.ov.forScope": "{title} pour {scope}",
  "admin.enterprise.ov.inherit": "Hériter",
  "admin.enterprise.ov.grant": "Accorder",
  "admin.enterprise.netd.org": "Politique réseau de l'organisation",
  "admin.enterprise.netd.group": "Politique réseau du groupe",
  "admin.enterprise.netd.groupLabel": "Groupe",
  "admin.enterprise.netd.mode": "Mode",
  "admin.enterprise.netd.allowlist": "Liste autorisée",
  "admin.enterprise.netd.help":
    "Un par ligne. Un domaine couvre ses sous-domaines. *.nom ne couvre que les sous-domaines. Une plage d'IP peut lister des ports. Par défaut, il y a {first} et {more} autres hôtes de paquets et de sources.",
  "admin.enterprise.netd.lock":
    "Verrouiller pour que les groupes ne puissent pas remplacer cette politique",
  "admin.enterprise.netd.remove": "Supprimer la politique",
  "admin.enterprise.days.label": "Jours sans utilisation",
  "admin.enterprise.days.help": "0 le désactive. Vérifié toutes les heures.",
  "admin.plugins.title": "Plugins",
  "admin.plugins.description":
    "Ce que ce déploiement peut atteindre, et quels membres peuvent l'utiliser. Un plugin que tu ajoutes est pour tout le monde. Choisis sur sa page quels membres reçoivent ses outils.",
  "admin.plugins.loadError":
    "Impossible de charger les plugins. Recharge la page.",
  "admin.plugins.connected.description":
    "Ajoutés pour tout le monde. Ouvres-en un pour le configurer et choisir quels membres reçoivent ses outils.",
  "admin.plugins.connected.title": "Connectés",
  "admin.plugins.connected.empty":
    "Rien n'est connecté pour l'instant. Choisis-en un dans la liste ci-dessous.",
  "admin.plugins.explore.description":
    "Des serveurs officiels, vérifiés. Ouvres-en un pour l'ajouter.",
  "admin.plugins.explore.title": "Découvrir les plugins",
  "admin.plugins.explore.empty":
    "Tous les plugins du catalogue sont connectés.",
  "admin.plugins.notAdded": "Non ajouté",
  "admin.plugins.more.title": "Plus d'applis",
  "admin.plugins.sum.notConnected": "Non connecté",
  "admin.plugins.sum.noTools": "Pas encore d'outils",
  "admin.plugins.sum.tools": {
    one: "{count} outil",
    other: "{count} outils",
    many: "{count} d'outils",
  },
  "admin.plugins.sum.toolsNoBots": "{tools} · aucun membre",
  "admin.plugins.sum.bots": {
    one: "{count} membre",
    other: "{count} membres",
    many: "{count} de membres",
  },
  "admin.plugins.requests": {
    one: "{count} demande",
    other: "{count} demandes",
    many: "{count} de demandes",
  },
  "admin.plugins.key.grant.none": "Aucun membre",
  "admin.plugins.key.grant.one": "1 membre",
  "admin.plugins.key.grant.all": "Tous les membres",
  "admin.plugins.key.grant.some": "{held} membres sur {total}",
  "admin.plugins.key.held.none": "Aucun outil",
  "admin.plugins.key.held.one": "1 outil",
  "admin.plugins.key.held.all": "Tous les outils",
  "admin.plugins.key.held.some": "{held} outils sur {total}",
  "admin.plugins.key.notApproved": "Non approuvé",
  "admin.plugins.key.unreadableTitle": "Ton compte",
  "admin.plugins.key.unreadable":
    "Impossible de savoir si tu as connecté un compte ici. Recharge la page, ou consulte les journaux de ce déploiement si cela continue.",
  "admin.plugins.key.noConsent":
    "{product} n'a reçu aucun lien de consentement, donc rien n'a été connecté. Réessaie, ou vérifie la configuration de ce connecteur si cela continue.",
  "admin.plugins.key.reassurance":
    "La configuration est terminée sans elle, et elle n'atteint que tes documents.",
  "admin.plugins.key.notPlugin.description":
    "Il n'y a aucun plugin portant ce nom, ni ici ni dans le catalogue.",
  "admin.plugins.key.notPlugin.title": "Pas un plugin",
  "admin.plugins.key.notPlugin.empty": "Rien à configurer.",
  "admin.plugins.key.enable.title": "Activer pour ce déploiement",
  "admin.plugins.key.enable.on":
    "Les membres peuvent recevoir ses outils. Le désactiver le retire et supprime l'accès de chaque membre à ses outils.",
  "admin.plugins.key.enable.off":
    "Aucun membre ne peut atteindre ce fournisseur. Active-le pour le configurer et donner ses outils aux membres.",
  "admin.plugins.key.enable.aria": "Activer {title} pour ce déploiement",
  "admin.plugins.key.whose.title": "À qui est le compte",
  "admin.plugins.key.whose.shared":
    "Un seul compte partagé pour tout le monde.",
  "admin.plugins.key.whose.personal": "Chaque personne connecte le sien.",
  "admin.plugins.key.whose.makePersonal": "Rendre personnel",
  "admin.plugins.key.whose.makeShared": "Rendre partagé",
  "admin.plugins.key.conn.oauth":
    "Ce fournisseur répond comme la personne qui le sollicite. Le déploiement enregistre un client OAuth, et chaque personne connecte son propre compte. Un membre ne voit que ce que cette personne peut voir.",
  "admin.plugins.key.conn.secret":
    "Ce fournisseur répond comme la personne qui le sollicite. Chaque personne colle son propre mot de passe d'application sur sa page Comptes et applis. Il n'y a rien à enregistrer ici, et le déploiement ne garde aucun mot de passe à lui.",
  "admin.plugins.key.conn.builtin":
    "Intégré à ce déploiement. Il n'y a pas de fournisseur à joindre ni d'identifiant à conserver. Un appel s'exécute comme la personne qui l'a demandé.",
  "admin.plugins.key.conn.bearer":
    "Ce que ce déploiement envoie au fournisseur. Un seul identifiant pour tout le monde.",
  "admin.plugins.key.conn.title": "Connexion",
  "admin.plugins.key.builtin.desc":
    "Rien à configurer. Ces outils s'exécutent à l'intérieur de ce déploiement, sur ses propres données.",
  "admin.plugins.key.builtin.badge": "Intégré",
  "admin.plugins.key.secret.title": "Mot de passe d'application",
  "admin.plugins.key.secret.desc":
    "Chaque personne crée le sien chez Google et le colle sur sa page Comptes et applis. Il donne accès à toute la boîte mail, donc ce que les membres peuvent faire est décidé par les outils que tu accordes ci-dessous.",
  "admin.plugins.key.secret.badge": "Par personne",
  "admin.plugins.key.reach.title": "Comment on y accède",
  "admin.plugins.key.token.title": "Jeton d'accès",
  "admin.plugins.key.token.desc": "Envoyé avec chaque appel à ce fournisseur.",
  "admin.plugins.key.saved": "Enregistré",
  "admin.plugins.key.notSet": "Non défini",
  "admin.plugins.key.client.title": "Client OAuth",
  "admin.plugins.key.client.selfDesc":
    "Ce déploiement s'enregistre lui-même auprès du fournisseur à la première connexion. Il n'y a rien à coller.",
  "admin.plugins.key.client.selfBadge": "Auto-enregistré",
  "admin.plugins.key.client.desc":
    "Identifie ce déploiement auprès du fournisseur. À lui seul, il ne peut accéder aux documents de personne.",
  "admin.plugins.key.client.registered": "Enregistré",
  "admin.plugins.key.client.notRegistered": "Non enregistré",
  "admin.plugins.key.team.connected":
    "Connecté{who}. Chaque membre qui a ces outils agit avec ce compte.",
  "admin.plugins.key.team.as": " en tant que {name}",
  "admin.plugins.key.team.by": " par {name}",
  "admin.plugins.key.team.disconnected":
    "Aucun compte d'équipe n'est connecté. Les membres qui ont ces outils sont refusés.",
  "admin.plugins.key.team.heading": "Compte d'équipe",
  "admin.plugins.key.team.notice":
    "Connecte-toi avec le compte d'équipe, pas avec le tien.",
  "admin.plugins.key.mine.connected":
    "Connecté. Un membre qui a ces outils utilise ton {title} comme toi. {note}",
  "admin.plugins.key.mine.tryConnect":
    "Connecte ton propre compte pour essayer ce connecteur. {note}",
  "admin.plugins.key.oauthAcct.connected":
    "Connecté. Un membre qui a ces outils utilise ton {title} comme toi. Tous les autres connectent le leur.",
  "admin.plugins.key.oauthAcct.connect":
    "Connecte ton propre compte pour essayer ce connecteur. La configuration est terminée sans lui, et il n'atteint que tes documents.",
  "admin.plugins.key.connected": "Connecté",
  "admin.plugins.key.connect": "Connecter",
  "admin.plugins.key.instance.title": "Hôte de l'instance",
  "admin.plugins.key.instance.desc":
    "Ce fournisseur donne à chaque client son propre nom d'hôte. Il est vérifié avec le modèle du fournisseur avant d'être enregistré.",
  "admin.plugins.key.docs.builtin": "Documentation",
  "admin.plugins.key.docs.vendor": "Documentation du fournisseur",
  "admin.plugins.key.docs.builtinDesc":
    "Ce que proposent ces outils, par les personnes qui les maintiennent.",
  "admin.plugins.key.docs.vendorDesc":
    "Ce que propose ce serveur, par les personnes qui le maintiennent.",
  "admin.plugins.key.redirect.dynamic":
    "Le déploiement enregistre lui-même son URI de redirection. Il n'y a rien à ajouter chez le fournisseur.",
  "admin.plugins.key.redirect.manual":
    "Ajoute ceci aux URI de redirection autorisées du client chez le fournisseur, exactement comme écrit. Un seul caractère faux échoue là-bas, avec une erreur qui ne mentionne pas {product}.",
  "admin.plugins.key.redirect.noUrl":
    "Ce déploiement n'a pas d'URL publique, donc personne ne peut finir de se connecter. Définis {env}.",
  "admin.plugins.key.tools.refresh": "Actualiser les outils",
  "admin.plugins.key.tools.grant": "Accorder des outils…",
  "admin.plugins.key.tools.description":
    "Un membre ne voit que les outils qu'on lui a donnés. Chaque appel est vérifié au moment où il a lieu, donc retirer un accès s'applique dès l'appel suivant.",
  "admin.plugins.key.tools.title": "Outils",
  "admin.plugins.key.tools.empty":
    "Aucun outil listé. Actualise les outils pour vérifier à nouveau.",
  "admin.plugins.key.tools.writes": "modifie des choses",
  "admin.plugins.key.tools.reads": "lit",
  "admin.plugins.key.byBot": "Par membre",
  "admin.plugins.key.byBot.hidden":
    "Masquée dans ta liste. Active ou désactive les actions de cette appli une par une.",
  "admin.plugins.key.byBot.shown":
    "Active ou désactive les actions de cette appli une par une.",
  "admin.plugins.key.gone.description":
    "Ce fournisseur ne les liste plus. Aucun membre ne les voit, et aucun ne peut les appeler. L'accès est toujours enregistré et revient si le fournisseur liste de nouveau l'outil. Pour le retirer, utilise la page du membre lui-même.",
  "admin.plugins.key.gone.title": "Accordés mais plus listés",
  "admin.plugins.key.gone.row": "Non listé par {title}{asOf}.",
  "admin.plugins.key.gone.asOf": " à la dernière actualisation",
  "admin.plugins.key.dlg.client": "Client OAuth pour {title}",
  "admin.plugins.key.dlg.instance": "Hôte de l'instance pour {title}",
  "admin.plugins.key.dlg.token": "Jeton d'accès pour {title}",
  "admin.plugins.key.dlg.clientDesc":
    "Depuis la console du fournisseur. Le secret est enregistré dans le coffre de ce déploiement et n'est plus jamais affiché.",
  "admin.plugins.key.dlg.instanceDesc":
    "Ton propre nom d'hôte chez ce fournisseur. Il est vérifié avec le modèle du fournisseur avant d'être enregistré.",
  "admin.plugins.key.dlg.tokenDesc":
    "Enregistré dans le coffre de ce déploiement et n'est plus jamais affiché.",
  "admin.plugins.key.dlg.clientId": "ID client",
  "admin.plugins.key.dlg.clientSecret": "Secret client",
  "admin.plugins.key.gr.title": "Accorder des outils",
  "admin.plugins.key.gr.description":
    "Chaque octroi a sa propre ligne dans l'Audit. Les outils qui modifient des choses restent vérifiés par rapport aux limites à chaque appel.",
  "admin.plugins.key.gr.to": "À",
  "admin.plugins.key.gr.reads": "Lit",
  "admin.plugins.key.gr.writes": "Modifie des choses",
  "admin.plugins.key.gr.selectAll": "Tout sélectionner",
  "admin.plugins.key.gr.button": "Accorder",
  "admin.plugins.key.gr.progress": "Octroi de {current} sur {total}…",
  "admin.plugins.key.gr.summary": {
    one: "Accorder {count} outil à {names}.",
    other: "Accorder {count} outils à {names}.",
    many: "Accorder {count} d'outils à {names}.",
  },
  "admin.plugins.key.gr.changing": {
    one: "{count} modifie des choses.",
    other: "{count} modifient des choses.",
    many: "{count} d'entre eux modifient des choses.",
  },
  "admin.home.reach.desc":
    "Ce qu'un membre peut toucher en dehors de {product}, et les limites qui s'y appliquent.",
  "admin.home.credentials.desc": "Clés et jetons de ce déploiement.",
  "admin.home.boundaries.desc": "Ce qu'aucun membre ne doit jamais faire.",
  "admin.home.approvals.desc":
    "Ce que les membres de chaque personne doivent demander avant d'agir.",
  "admin.home.computers.desc":
    "Les machines sur lesquelles les membres exécutent des outils.",
  "admin.home.do.desc":
    "Applis, compétences et éléments d'interface que tout membre peut utiliser.",
  "admin.home.plugins.desc":
    "Les services que {product} peut atteindre, et quels membres peuvent les utiliser.",
  "admin.home.skills.desc":
    "Des instructions nommées que n'importe qui peut lancer avec /.",
  "admin.home.learning.desc":
    "Apprendre des conversations terminées et examiner les compétences qu'il propose.",
  "admin.home.components.desc":
    "Des éléments personnalisés qu'un membre peut dessiner dans une conversation.",
  "admin.home.playground.desc":
    "Écris un composant et regarde-le s'afficher pendant que tu tapes.",
  "admin.home.engines.desc":
    "Les moteurs d'IA sur lesquels tournent les membres, et si chacun peut répondre maintenant.",
  "admin.home.people.desc":
    "Toutes les personnes qui se sont connectées, qui sont les admins, et à qui l'accès a été retiré.",
  "admin.home.enterprise.desc":
    "Rôles et groupes, SSO obligatoire, SCIM, politique réseau, listes autorisées MCP et de modèles, Action Recording.",
  "admin.home.idp.desc":
    "Le fournisseur SAML ou OpenID Connect de ton entreprise, associé par domaine d'e-mail.",
  "admin.home.audit.desc":
    "Chaque action effectuée dans {product}, et qui l'a effectuée.",
  "admin.home.description":
    "Réglages pour tout le monde dans ce déploiement. Une modification ici touche chaque personne et chaque membre.",
  "admin.plugins.directoryError":
    "Impossible de charger les réglages des plugins. Recharge la page.",
  "admin.components.description":
    "Ce que chaque membre peut utiliser pour répondre. Chaque composant publié est activé pour tous les membres. Désactive-en un et ce membre ne le voit jamais. Les modifications et les refus apparaissent dans l'Audit.",
  "admin.components.loadError":
    "Impossible de charger les composants. Recharge la page.",
  "admin.components.emptyTitle": "Pas encore de composants",
  "admin.components.emptyDesc":
    "Les composants que tes membres peuvent utiliser apparaîtront ici.",
  "admin.audit.silence.quiet": "Silencieux pendant {seconds} s",
  "admin.audit.silence.nothing": "{quiet}, sans rien avoir dit du tout",
  "admin.audit.silence.after": {
    one: "{quiet}, après {count} fragment",
    other: "{quiet}, après {count} fragments",
    many: "{quiet}, après {count} de fragments",
  },
  "admin.compDetail.title": "Composants",
  "admin.compDetail.noSuch.title": "Ce composant n'existe pas",
  "admin.compDetail.noSuch.description": "Aucun composant ne porte ce nom.",
  "admin.compDetail.noSuch.hint":
    "Il a peut-être été renommé, ou ce déploiement ne le fournit plus.",
  "admin.compDetail.back": "Retour aux composants",
  "admin.compDetail.grant.noBots": "Aucun membre pour l'instant",
  "admin.compDetail.grant.all": {
    one: "Les {count} membres",
    many: "Les {count} de membres",
    other: "Les {count} membres",
  },
  "admin.compDetail.grant.none": "Aucun membre",
  "admin.compDetail.grant.some": "{granted} membres sur {total}",
  "admin.compDetail.fn.none": "Ce déploiement n'a aucune fonction de données",
  "admin.compDetail.fn.nothing":
    "Rien. Il n'affiche que ce que le membre lui transmet.",
  "admin.compDetail.notPublished": "Non publié. Aucun membre ne peut le voir.",
  "admin.compDetail.config.title": "Configuration",
  "admin.compDetail.config.description":
    "À quoi sert ce composant, et quels membres peuvent répondre avec.",
  "admin.compDetail.notInBuild.title": "Absent de cette version",
  "admin.compDetail.notInBuild.description":
    "{product} ne peut pas l'afficher. Les réglages ci-dessous n'ont aucun effet.",
  "admin.compDetail.published": "Publié",
  "admin.compDetail.published.on": "Les membres peuvent répondre avec.",
  "admin.compDetail.published.off": "Aucun membre ne peut l'utiliser.",
  "admin.compDetail.published.changes":
    "La description a des modifications non publiées.",
  "admin.compDetail.description": "Description",
  "admin.compDetail.nothingYet": "Rien pour l'instant",
  "admin.compDetail.availableTo": "Disponible pour",
  "admin.compDetail.canRead": "Peut lire",
  "admin.compDetail.details": "Détails",
  "admin.compDetail.kind": "Type",
  "admin.compDetail.calledAs": "Appelé",
  "admin.compDetail.lastChanged": "Dernière modification",
  "admin.compDetail.by": "par {name}",
  "admin.compDetail.descDlg.description":
    "Ce que le modèle lit quand il décide de l'utiliser. Cela n'a aucun effet tant que le composant n'est pas publié.",
  "admin.compDetail.grantsDlg.description":
    "Désactive un membre et il ne saura jamais que ce composant existe. Les changements s'appliquent tout de suite.",
  "admin.compDetail.grantsDlg.empty": "Aucun membre pour l'instant.",
  "admin.compDetail.fnDlg.description":
    "Les données que ce composant peut aller chercher pour s'afficher. C'est distinct de « Disponible pour ». Si tout est désactivé, il n'affiche que ce que le membre lui transmet. Chaque lecture apparaît dans l'Audit. Les changements s'appliquent tout de suite.",
  "admin.compDetail.fnDlg.empty":
    "Ce déploiement n'a aucune fonction de données.",
  "admin.computers.description":
    "Le navigateur de chaque membre et le profil qu'il garde. Le profil garde un membre connecté. Le réinitialiser déconnecte le membre de tout.",
  "admin.computers.loadError":
    "Impossible de charger les ordinateurs. Recharge la page.",
  "admin.computers.shared.lead":
    "Tous les membres partagent un seul ordinateur.",
  "admin.computers.shared.before":
    "Ils en partagent les connexions, les fichiers et la session. Un membre peut atteindre ce à quoi un autre s'est connecté. Règle",
  "admin.computers.shared.after": "pour donner à chaque membre le sien.",
  "admin.computers.perBot":
    "Chaque membre a son propre ordinateur, avec son propre conteneur, ses propres fichiers et son propre profil de navigateur.",
  "admin.computers.list.title": "Ordinateurs de ce déploiement",
  "admin.computers.list.error": "Impossible de charger la liste.",
  "admin.computers.list.empty":
    "Aucun ordinateur pour l'instant. Il en apparaît un la première fois qu'un membre ouvre une page.",
  "admin.computers.running": "Navigateur en marche depuis {time}",
  "admin.computers.notRunning":
    "Aucun navigateur en marche. Il démarre quand le membre en a de nouveau besoin.",
  "admin.computers.egress.unknown": "Sortie non indiquée",
  "admin.computers.egress.direct": "Sort directement",
  "admin.computers.egress.via": "Sort par {egress}",
  "admin.computers.updateAvailable": "Mise à jour disponible",
  "admin.computers.update": "Mettre à jour l'ordinateur",
  "admin.computers.working": "En cours…",
  "admin.computers.stop": "Arrêter le navigateur",
  "admin.computers.reset": "Réinitialiser",
  "admin.computers.resetTitle": "Réinitialiser l'ordinateur de {name} ?",
  "admin.computers.resetDesc":
    "Son profil est supprimé. Le membre est déconnecté de tous les services et repart de zéro. Tu ne peux pas annuler.",
  "admin.computers.resetting": "Réinitialisation…",
  "admin.computers.resetIt": "Réinitialiser",
  "admin.computers.updateTitle": "Mettre à jour l'ordinateur de {name} ?",
  "admin.computers.updateDesc":
    "Il passe à l'image d'ordinateur que ce déploiement utilise maintenant. Ses fichiers et ses connexions sont conservés. S'il tourne, il redémarre et interrompt ce qu'il fait.",
  "admin.computers.updating": "Mise à jour…",
  "admin.computers.updateIt": "Mettre à jour",
  "admin.computers.foot.stopLead": "Arrêter",
  "admin.computers.foot.stopRest":
    "ferme le navigateur et garde ses connexions. Il redémarre la prochaine fois que le membre en a besoin.",
  "admin.computers.foot.resetLead": "Réinitialiser",
  "admin.computers.foot.resetRest":
    "supprime le profil et déconnecte le membre de tout.",
  "admin.computers.foot.updateLead": "Mettre à jour l'ordinateur",
  "admin.computers.foot.updateRest":
    "apparaît quand un ordinateur tourne sur une image plus ancienne. Il passe l'ordinateur à la nouvelle et garde ses fichiers et ses connexions.",
  "admin.computers.foot.audit": "Les trois apparaissent dans",
  "admin.computers.host.description":
    "Choisis les dossiers qu'un membre peut lire sur cet ordinateur. L'appli de bureau demande avant chaque modification ou commande. L'accès prend fin quand tu arrêtes {product}.",
  "admin.computers.host.title": "Dossiers de cet ordinateur",
  "admin.computers.host.offline":
    "L'appli de bureau est hors ligne. Ouvre-la pour approuver des dossiers ou lancer des commandes.",
  "admin.computers.host.noBots":
    "Aucun membre pour l'instant. Crées-en un, puis choisis ses dossiers.",
  "admin.computers.host.choose": "Choisir un dossier",
  "admin.computers.host.waiting": "En attente…",
  "admin.computers.host.readOnlyNote":
    "Les dossiers sont en lecture seule. Quand un membre doit écrire, l'appli de bureau te demande d'abord.",
  "admin.computers.host.stopAccess": "Arrêter l'accès aux dossiers",
  "admin.computers.host.stopping": "Arrêt…",
  "admin.computers.host.viewAudit": "Voir l'audit",
  "admin.computers.host.readOnly": "Lecture seule",
  "admin.computers.host.revoke": "Révoquer",
  "admin.computers.host.revoking": "Révocation…",
  "admin.computers.host.pendingFrom": "{label} de {owner}.",
  "admin.computers.host.pendingFromFor": "{label} de {owner} pour {name}.",
  "admin.computers.host.folders": {
    one: "{count} dossier en lecture seule",
    many: "{count} de dossiers en lecture seule",
    other: "{count} dossiers en lecture seule",
  },
  "admin.computers.host.requests": {
    one: "{count} demande en attente",
    many: "{count} de demandes en attente",
    other: "{count} demandes en attente",
  },
  "admin.computers.host.none": "Aucun dossier approuvé.",
  "admin.computers.host.owner": "le propriétaire du bureau",
  "admin.computers.host.p.write":
    "Modification de fichier en attente d'approbation ou de fin",
  "admin.computers.host.p.run": "Commande en attente d'approbation ou de fin",
  "admin.computers.host.p.list": "Liste des fichiers",
  "admin.computers.host.p.read": "Lecture d'un fichier",
  "admin.computers.host.p.stop": "Arrêt du travail sur les dossiers",
  "admin.computers.host.p.default":
    "L'accès aux dossiers attend une approbation",
  "admin.learning.description":
    "Apprendre des conversations terminées, passer en revue les compétences proposées par Intelligence et donner les compétences publiées aux membres.",
  "admin.learning.auto.assigned":
    "{product} a attribué automatiquement le conteneur « {container} » à ce projet Intelligence. Tu peux le changer ici.",
  "admin.learning.auto.absent":
    "Ce projet Intelligence n'a pas encore de conteneur Learning « {container} ». Rien n'est collecté.",
  "admin.learning.auto.notEntitled":
    "L'offre de ce projet Intelligence n'inclut pas Learning. Aucun conteneur n'a été attribué.",
  "admin.learning.auto.unavailable":
    "Impossible de joindre Intelligence pour trouver le conteneur Learning de ce projet. {product} va réessayer.",
  "admin.learning.target.container": "ID du conteneur : {label}",
  "admin.learning.target.revision": "Révision exacte (facultatif)",
  "admin.learning.target.revisionAria": "Révision : {label}",
  "admin.learning.target.latest": "Dernière publiée",
  "admin.learning.create.busy": "Création…",
  "admin.learning.create.button": "Créer le conteneur {container}",
  "admin.learning.create.note":
    "Utilise l'identifiant de ce déploiement, pas la clé d'exécution.",
  "admin.learning.create.how": "Pour le créer : ",
  "admin.learning.part.title": "Participation",
  "admin.learning.part.description":
    "Les changements de conteneur valent pour les nouvelles conversations. Les conversations existantes gardent leur premier conteneur. Les conteneurs doivent déjà exister dans le même projet Intelligence. Tant que tu n'enregistres pas ici, {product} utilise le conteneur openbot de ce projet.",
  "admin.learning.part.loading": "Chargement des réglages Learning…",
  "admin.learning.part.turnOn":
    "Activer l'apprentissage automatique et la livraison des compétences",
  "admin.learning.part.default": "Par défaut",
  "admin.learning.part.hint":
    "Sans valeur par défaut, les membres sans conteneur propre sont laissés de côté. Les ID font de 1 à 64 lettres minuscules, chiffres et tirets simples. Laisse la révision vide pour utiliser les dernières compétences publiées.",
  "admin.learning.part.perBot": "Participation par membre",
  "admin.learning.part.botListError":
    "Impossible de charger la liste des membres. Les réglages enregistrés pour chaque membre sont ci-dessous.",
  "admin.learning.part.botAria": "Participation de {name}",
  "admin.learning.part.inherit": "Utiliser la valeur par défaut du déploiement",
  "admin.learning.part.exclude": "Exclure de Learning",
  "admin.learning.part.container": "Utiliser un conteneur précis",
  "admin.learning.part.saving": "Enregistrement…",
  "admin.learning.part.save": "Enregistrer les réglages Learning",
  "admin.learning.part.saved": "Réglages enregistrés.",
  "admin.learning.rev.title": "Relire et publier",
  "admin.learning.rev.description":
    "Intelligence étudie les conversations terminées et propose des compétences. Relis-les et publie-les dans Intelligence. Les membres n'utilisent que les compétences publiées.",
  "admin.learning.rev.showFor": "Afficher le conteneur de",
  "admin.learning.rev.default": "Valeur par défaut du déploiement",
  "admin.learning.rev.checking": "Vérification d'Intelligence…",
  "admin.learning.rev.invalid":
    "Le conteneur choisi ou son instrumentation n'est pas disponible.",
  "admin.learning.rev.selection":
    "Choisis un membre, ou définis un conteneur par défaut.",
  "admin.learning.rev.none": "Aucun conteneur Learning n'est attribué.",
  "admin.learning.rev.threads": "Fils prêts",
  "admin.learning.rev.candidates": "Candidats à relire",
  "admin.learning.rev.published": "Compétences publiées",
  "admin.learning.rev.insights": "Enseignements",
  "admin.learning.rev.running": "Une analyse est en cours.",
  "admin.learning.rev.latest": "Dernière analyse : {status}.",
  "admin.learning.rev.noRun": "Aucune analyse n'a encore été lancée.",
  "admin.learning.rev.manage": "Gérer Learning dans Intelligence",
  "admin.learning.rev.reviewCandidates": "Relire les compétences candidates",
  "admin.learning.rev.viewRuns": "Voir les analyses lancées",
  "admin.learning.del.title": "Livraison des compétences",
  "admin.learning.del.checking": "Vérification de la livraison…",
  "admin.learning.del.off": "La livraison est désactivée pour ce membre.",
  "admin.learning.del.waiting":
    "En attente du premier instantané de compétences vérifié.",
  "admin.learning.del.stale":
    "Utilisation du dernier instantané vérifié. Une actualisation est en attente.",
  "admin.learning.del.ok": "Un instantané vérifié est disponible.",
  "admin.learning.del.revision": "Révision chargée : {revision}",
  "admin.learning.del.lastChecked": "Dernière vérification :",
  "admin.learning.rev.refresh": "Actualiser l'état",
  "admin.learning.rev.footer":
    "Gérer Learning demande ton compte Intelligence et l'accès au projet. {product} garde les identifiants du projet sur le serveur. Désactiver Learning ici conserve les réglages et les attributions de conversations. Les planifications et la publication restent dans Intelligence.",
  "admin.playground.validJson": "{label} doit être du JSON valide : {reason}",
  "admin.playground.invalidJson": "JSON non valide",
  "admin.playground.notObject": "{label} doit être un objet JSON, pas {kind}.",
  "admin.playground.schemaLabel": "Arguments (JSON Schema)",
  "admin.playground.sampleLabel": "Exemple d'arguments",
  "admin.playground.fixBeforeSave":
    "Corrige les champs JSON avant d'enregistrer.",
  "admin.playground.draftSaved": "Brouillon enregistré.",
  "admin.playground.published": "Publié.",
  "admin.playground.description":
    "Écris un composant et publie-le sans redéployer. Tes modifications forment un brouillon. Les conversations n'affichent que ce qui est publié.",
  "admin.playground.saveDraft": "Enregistrer le brouillon",
  "admin.playground.publish": "Publier",
  "admin.playground.title": "Titre",
  "admin.playground.titlePlaceholder": "Carte de remboursement",
  "admin.playground.told": "Ce qu'on dit au modèle à son sujet",
  "admin.playground.toldPlaceholder":
    "Affiche un remboursement avec son montant, son motif et son état.",
  "admin.playground.preview": "Aperçu",
  "admin.playground.noSample": "L'exemple d'arguments n'est pas disponible.",
  "admin.playground.fixBeforePreview":
    "Corrige les champs JSON avant l'aperçu.",
  "admin.playground.saved.title": "Enregistré ici",
  "admin.playground.saved.empty":
    "Rien d'enregistré pour l'instant. Enregistre un brouillon pour le voir ici.",
  "admin.playground.saved.published": "publié, révision {revision}",
  "admin.playground.saved.draftOnly":
    "brouillon seulement, aucun membre ne peut l'afficher",
  "admin.playground.saved.edited": "modifié depuis la publication",
  "admin.playground.open": "Ouvrir",
  "admin.playground.delete": "Supprimer",
  "admin.playground.saved.note":
    "Publier le rend disponible à tous les membres. Pour un seul membre, désactive-le sur la page Composants d'interface.",
  "admin.playground.del.title": "Supprimer {name} ?",
  "admin.playground.del.description":
    "Il est retiré de ce déploiement, et aucun membre ne peut l'afficher. Tu ne peux pas annuler.",
  "admin.playground.del.confirm": "Supprimer",
  "admin.plugins.tool.title": "Outil",
  "admin.plugins.tool.noTool": "Ce connecteur n'a aucun outil de ce nom.",
  "admin.plugins.tool.removed":
    "Il a peut-être été retiré depuis la dernière actualisation de la liste des outils.",
  "admin.plugins.tool.notOn": "Ce connecteur n'est pas activé.",
  "admin.plugins.tool.noDesc": "Cet outil n'a pas de description.",
  "admin.plugins.tool.writeDesc":
    "Cet outil modifie quelque chose chez le fournisseur. Les limites sur les écritures s'y appliquent.",
  "admin.plugins.tool.readDesc":
    "Cet outil ne fait que lire. Les limites sur les écritures ne s'y appliquent pas.",
  "admin.plugins.tool.what": "Ce qu'il fait",
  "admin.plugins.tool.effect": "Effet",
  "admin.plugins.tool.effectDesc":
    "Défini par le connecteur, pas par le nom de l'outil. Tout ce qui est inconnu compte comme une écriture.",
  "admin.plugins.tool.bots.title": "Membres",
  "admin.plugins.tool.bots.description":
    "Un membre ne peut appeler cet outil que tant que son interrupteur est activé. Le désactiver s'applique dès l'appel suivant.",
  "admin.plugins.tool.bots.empty":
    "Aucun membre pour l'instant. Crées-en un pour lui donner cet outil.",
  "admin.plugins.tool.hidden": "Masqué de ta liste.",
  "admin.plugins.tool.canCall":
    "Peut appeler cet outil. Chaque appel est toujours vérifié selon les limites et journalisé dans l'Audit.",
  "admin.plugins.tool.noToken":
    "Autorisé, mais ce membre n'a pas de jeton de rappel. Chaque appel est refusé. Génères-en un sur sa page, ou définis AGENT_TOOL_TOKEN.",
  "admin.plugins.tool.cantCall":
    "Ne peut pas appeler cet outil. Le membre ne le voit jamais.",
  "admin.plugins.tool.aria": "Laisser {bot} appeler {tool}",
  "admin.plugins.bot.title": "Membre",
  "admin.plugins.bot.notOn": "Aucune appli de ce nom n'est activée.",
  "admin.plugins.bot.nothing": "Rien à donner à un membre ici.",
  "admin.plugins.bot.notBot.title": "Pas un membre",
  "admin.plugins.bot.notBot.description": "Aucun membre ne porte ce nom.",
  "admin.plugins.bot.notBot.hint":
    "Il a peut-être été supprimé après l'ouverture de cette page.",
  "admin.plugins.bot.noDesc": "Cette action n'a pas de description.",
  "admin.plugins.bot.destroys": "détruit des choses",
  "admin.plugins.bot.description":
    "Les actions de {app} que {bot} peut appeler. En désactiver une s'applique dès l'appel suivant.",
  "admin.plugins.bot.pageTitle": "{bot} et {app}",
  "admin.plugins.bot.noActions":
    "{app} ne liste aucune action. Actualise ses outils pour vérifier de nouveau.",
  "admin.plugins.bot.searchAria": "Rechercher dans les actions de {app}",
  "admin.plugins.bot.searchPlaceholder": "Rechercher par nom d'action",
  "admin.plugins.bot.wouldHold": {
    one: "Ce membre aurait alors {count} outil de cette appli.",
    many: "Ce membre aurait alors {count} d'outils de cette appli.",
    other: "Ce membre aurait alors {count} outils de cette appli.",
  },
  "admin.plugins.bot.turnOnReads":
    "Activer toutes les actions en lecture seule",
  "admin.plugins.bot.reads.title": "Lectures",
  "admin.plugins.bot.reads.description":
    "Celles-ci ne font que lire. Les limites sur les écritures ne s'y appliquent pas.",
  "admin.plugins.bot.reads.noMatch":
    "Aucune action de lecture seule ne correspond à « {query} ».",
  "admin.plugins.bot.reads.none": "{app} n'a aucune action en lecture seule.",
  "admin.plugins.bot.writes.title": "Modifie des choses",
  "admin.plugins.bot.writes.description":
    "Celles-ci modifient quelque chose chez le fournisseur. Les limites sur les écritures s'y appliquent.",
  "admin.plugins.bot.writes.noMatch":
    "Aucune action qui modifie des choses ne correspond à « {query} ».",
  "admin.plugins.bot.writes.none":
    "{app} n'a aucune action qui modifie des choses.",
  "admin.plugins.bot.shared.title":
    "Laisser {bot} utiliser le compte {app} partagé ?",
  "admin.plugins.bot.allowing": "Autorisation…",
  "admin.plugins.bot.allow": "Autoriser",
  "admin.shared.sentence.write":
    "Toute personne qui peut utiliser ce membre peut le faire avec le compte partagé.",
  "admin.shared.sentence.read":
    "Toute personne qui peut utiliser ce membre peut lire ce que ce compte peut lire.",
  "admin.shared.owner": "Seulement son propriétaire",
  "admin.shared.named": "Nommément : {who}",
  "admin.shared.team": "Tout le monde",
  "admin.shared.legend": "Qui peut utiliser le compte partagé via ce membre",
  "admin.shared.outside":
    "Les messages venus de l'extérieur (e-mail, Slack, webhooks) peuvent l'utiliser",
  "admin.shared.skipped": {
    one: "Une action listée par cette appli a été écartée, car un nom d'outil ne peut contenir que des lettres, des chiffres, des tirets bas et des tirets : ",
    many: "{count} d'actions listées par cette appli ont été écartées, car un nom d'outil ne peut contenir que des lettres, des chiffres, des tirets bas et des tirets : ",
    other:
      "{count} actions listées par cette appli ont été écartées, car un nom d'outil ne peut contenir que des lettres, des chiffres, des tirets bas et des tirets : ",
  },
  "admin.vocab.browse": "Parcourir {name}",
  "admin.vocab.dirDesc.composio":
    "Quelques centaines d'applis. Chaque personne connecte son propre compte.",
  "admin.vocab.dirDesc.arcade":
    "Des applis que personne ici n'a examinées. Chaque personne connecte son propre compte.",
  "admin.vocab.readFailure":
    "Impossible de charger l'annuaire d'applis de {name}. Recharge la page.",
  "admin.vocab.moreApps":
    "Des applis de {name}. Personne ici ne les a examinées.",
  "admin.vocab.notSetUp":
    "Non configuré. Définis {envVar} sur ce déploiement pour parcourir ses applis.",
  "admin.vocab.connection":
    "Atteint via {name}, qui garde le compte propre de chaque personne.",
  "admin.vocab.reach.description":
    "{name} garde le compte. Ce déploiement envoie une clé et qui demande. Chaque personne connecte le sien, et un membre ne voit que ce que cette personne peut voir. Il n'y a aucun jeton à coller.",
  "admin.vocab.reach.badge": "Via {name}",
  "admin.vocab.disconnect": "Déconnecter met aussi fin au compte chez {name}.",
  "admin.vocab.trip.stem":
    "{name} approuve une action à la fois, donc il n'y a rien à connecter pour toute l'appli.",
  "admin.vocab.trip.below": "Autorise ci-dessous les actions que tu veux.",
  "admin.vocab.trip.settings": "Autorise-les depuis Comptes et applis.",
  "admin.vocab.keyMissing":
    "Définis {envVar} sur ce déploiement. D'ici là, ce compte ne peut être ni connecté ni déconnecté ici. L'appli reste activée, et ses autorisations d'outils restent valables.",
  "admin.vocab.siblings": {
    one: "Déconnecter met aussi fin à ton accès à {names}, qui partage cette connexion.",
    many: "Déconnecter met aussi fin à ton accès à {names}, qui partagent cette connexion.",
    other:
      "Déconnecter met aussi fin à ton accès à {names}, qui partagent cette connexion.",
  },
  "admin.vocab.unansweredMore": {
    one: "{count} autre appli n'a pas pu être vérifiée et peut aussi être touchée.",
    many: "{count} d'autres applis n'ont pas pu être vérifiées et peuvent aussi être touchées.",
    other:
      "{count} autres applis n'ont pas pu être vérifiées et peuvent aussi être touchées.",
  },
  "admin.vocab.unansweredOnly": {
    one: "{count} appli de cette connexion n'a pas pu être vérifiée, donc déconnecter peut aussi y mettre fin.",
    many: "{count} d'applis de cette connexion n'ont pas pu être vérifiées, donc déconnecter peut aussi y mettre fin.",
    other:
      "{count} applis de cette connexion n'ont pas pu être vérifiées, donc déconnecter peut aussi y mettre fin.",
  },
  "admin.vocab.join2": "{a} et {b}",
  "admin.vocab.joinMany": "{list} et {last}",
  "admin.skills.write": "Écrire une compétence",
  "admin.skills.description":
    "Des instructions nommées que tout le monde peut lancer avec /. Une compétence n'ajoute aucun accès. Elle peut seulement demander à un membre d'utiliser ce qu'il a déjà.",
  "admin.skills.installed.title": "Installées",
  "admin.skills.installed.description":
    "Pour tout le monde dans ce déploiement. Chacun écrit les siennes sur sa page Compétences.",
  "admin.skills.loadError":
    "Impossible de charger les compétences. Recharge la page.",
  "admin.skills.empty":
    "Aucune compétence pour l'instant. Écris-en une avec Écrire une compétence.",
  "admin.skills.dlg.title": "Écrire une compétence pour tout le monde",
  "admin.skills.dlg.description":
    "Les gens tapent le slug après /. Le membre suit alors les instructions. Tout le monde peut l'utiliser, et tu choisis quels membres l'ont.",
  "admin.skills.slug": "Slug",
  "admin.skills.title": "Titre",
  "admin.skills.summary": "Résumé",
  "admin.skills.summaryPlaceholder": "Une ligne",
  "admin.skills.instructions": "Instructions",
  "admin.skills.instructionsPlaceholder":
    "Ce que le membre doit faire quand cette compétence est utilisée.",
  "admin.skills.install": "Installer la compétence",
  "engines.intro":
    "Le moteur est ce qui réfléchit pour chaque membre. Tes propres connexions répondent en premier, sauf si tu choisis un autre ordre ; tout ce qui est payant reste désactivé tant que tu ne le demandes pas.",
  "engines.loadFailed": "Impossible de charger les moteurs. Recharge la page.",
  "engines.fallback": "Impossible de lister les moteurs.",
  "engines.noEngines": "Aucun moteur n'a encore été signalé.",
  "engines.statesTitle": "Les moteurs et leur état",
  "engines.sectionsLabel": "Sections des moteurs",
  "engines.tab.overview": "Vue d'ensemble",
  "engines.tab.providers": "Fournisseurs",
  "engines.tab.members": "Attributions des membres",
  "engines.tab.usage": "Utilisation",
  "engines.asideLabel": "Clés et dépenses",
  "engines.keys.title": "Clés",
  "engines.keys.text":
    "Seules les clés des passerelles seront conservées ici. FreeDuet ne stocke jamais tes connexions à Claude et à ChatGPT.",
  "engines.keys.notBuilt":
    "Une clé s'ajoute sur la carte de son moteur. Elle est conservée sur cette installation et n'est plus jamais affichée.",
  "engines.spending.title": "Dépenses",
  "engines.spending.text":
    "Les dépenses ne sont pas encore affichées sur cette page. Un moteur payant ne tourne que si cette installation l'autorise.",
  "engines.today": "Aujourd'hui",
  "engines.reason.off":
    "Les moteurs sont désactivés sur cette installation (FREEDUET_ROUTER=off), il n'y a donc rien à afficher.",
  "engines.reason.not_set_up":
    "Aucun agent FreeDuet n'est configuré sur cette installation, il n'y a donc aucun moteur à afficher.",
  "engines.reason.unreachable":
    "L'agent FreeDuet n'a pas répondu, les moteurs ne peuvent donc pas être lus pour le moment. Cette page redemande toutes les 30 secondes.",
  "engines.state.ready": "Prêt",
  "engines.state.degraded": "Prêt, mais il a eu des erreurs récentes",
  "engines.state.limitedAt": "A atteint sa limite jusqu'à {at}",
  "engines.state.limited": "A atteint sa limite pour le moment",
  "engines.state.outOfCreditAt": "Crédit épuisé, nouvel essai : {at}",
  "engines.state.outOfCredit": "Crédit épuisé",
  "engines.state.notAnsweringAt": "Ne répond pas, nouvel essai : {at}",
  "engines.state.notAnswering": "Ne répond pas pour le moment",
  "engines.state.checking": "Vérification de sa reprise de réponse",
  "engines.state.gatewayKey":
    "Sa passerelle n'a pas accepté la clé. Vérifie la clé que tu lui as donnée.",
  "engines.state.signedOut":
    "Déconnecté : reconnecte-toi avec la connexion propre au moteur",
  "engines.state.refusedWhy": "Non exécuté : {reason}",
  "engines.state.refused": "Non exécuté : le motif n'est pas connu.",
  "engines.state.unknown": "État inconnu",
  "engines.state.toolsAsText":
    "Sa dernière réponse a écrit ses appels d'outils sous forme de texte au lieu de les utiliser : choisis un modèle qui gère les outils",
  "engines.pill.working": "Fonctionne",
  "engines.pill.checking": "Vérification",
  "engines.pill.limited": "Limité",
  "engines.pill.outOfCredit": "Crédit épuisé",
  "engines.pill.notAnswering": "Ne répond pas",
  "engines.pill.signedOut": "Déconnecté",
  "engines.pill.locked": "Verrouillé",
  "engines.pill.unknown": "Inconnu",
  "engines.members.title": "Qui utilise quoi",
  "engines.members.description":
    "Les moteurs que chaque membre essaie, dans l'ordre où il les essaie, et ce qui se passe quand l'un d'eux est épuisé. Un changement s'applique dès le prochain message du membre, et tu peux l'annuler.",
  "engines.members.col.member": "Membre",
  "engines.members.col.order": "Ordre des moteurs",
  "engines.members.col.switching": "Quand un moteur est épuisé",
  "engines.order.note":
    "Fais glisser un moteur pour le déplacer, puis enregistre l'ordre. Tes propres connexions passent en premier sauf si tu choisis autrement : si un déplacement place un moteur gratuit ou payant avant elles, on te demande d'abord de le confirmer.",
  "engines.order.warnTitle.free_before_login":
    "Un moteur gratuit répondrait avant ta propre connexion",
  "engines.order.warnTitle.paid_before_free_or_login":
    "Un moteur payant passerait avant un moteur gratuit ou une connexion",
  "engines.order.warnText.free_before_login":
    "Si c'est un service cloud, les messages de ce membre vont d'abord à ce fournisseur, qui peut les conserver. Ses réponses peuvent aussi être de moindre qualité que celles de ta connexion.",
  "engines.order.warnText.paid_before_free_or_login":
    "Un moteur payant répond avant les moteurs qui le suivent, donc ce à quoi il répond peut coûter de l'argent. S'il est en tête de liste, chaque message peut coûter de l'argent dès le premier. Il ne tourne qu'après que tu as activé les moteurs payants et fixé tes limites.",
  "engines.order.newLabel": "Nouvel ordre :",
  "engines.order.tick": "J'ai compris, utiliser cet ordre",
  "engines.order.confirm": "Confirmer",
  "engines.order.tickLabel": "J'ai compris, utiliser cet ordre pour {name}",
  "engines.order.confirmLabel": "Confirmer le nouvel ordre pour {name}",
  "engines.order.cancelLabel": "Annuler le nouvel ordre pour {name}",
  "engines.order.own": "Ton ordre : les connexions ne passent pas en premier",
  "engines.order.recommended": "Utiliser l'ordre recommandé",
  "engines.order.recommendedLabel": "Utiliser l'ordre recommandé pour {name}",
  "engines.order.chipLabel": "{engine}, position {position} sur {total}",
  "engines.order.dragHint":
    "Fais glisser pour déplacer. Au clavier : Espace pour prendre, flèches pour déplacer, Espace pour déposer, Échap pour annuler.",
  "engines.order.liftedAnnounce":
    "{engine} pris, position {position} sur {total}. Les flèches le déplacent, Espace le dépose, Échap annule.",
  "engines.order.movedAnnounce":
    "{engine} déplacé en position {position} sur {total}.",
  "engines.order.droppedAnnounce":
    "{engine} déposé en position {position} sur {total}.",
  "engines.order.cancelledAnnounce":
    "Déplacement annulé. {engine} est en position {position} sur {total}.",
  "engines.order.save": "Enregistrer l'ordre",
  "engines.order.saveLabel": "Enregistrer le nouvel ordre pour {name}",
  "engines.order.discard": "Annuler les changements",
  "engines.order.discardLabel": "Annuler les changements de l'ordre de {name}",
  "engines.order.unsaved": "Pas encore enregistré",
  "engines.order.saveFailed": "Impossible d'enregistrer l'ordre.",
  "engines.claude.default": "Par défaut de l'abonnement",
  "engines.claude.effort.low": "Faible",
  "engines.claude.effort.medium": "Moyen",
  "engines.claude.effort.high": "Élevé",
  "engines.claude.effort.xhigh": "Très élevé",
  "engines.claude.effort.max": "Maximum",
  "engines.claude.effortLabel": "Effort",
  "engines.claude.note":
    "Claude Code uniquement. Un modèle que ton abonnement ne peut pas utiliser termine ce tour avec l'erreur propre à Claude Code. Rien n'est désactivé, et « Par défaut de l'abonnement » annule le choix.",
  "engines.claude.modelAria": "Modèle Claude pour {name}",
  "engines.claude.effortAria": "Effort de Claude pour {name}",
  "engines.claude.saved":
    "Choix de Claude enregistré. Il s'applique dès le prochain message.",
  "engines.members.saveFailed": "Impossible d'enregistrer ton choix.",
  "engines.members.undoFailed": "Impossible d'annuler ce changement.",
  "engines.mode.groupLabel": "Quand un moteur est épuisé, pour {name}",
  "engines.mode.controlLabel": "{label} pour {name}",
  "engines.mode.undoLabel": "Annuler le changement pour {name}",
  "engines.mode.automatic.label": "Changer automatiquement",
  "engines.mode.automatic.effect":
    "Quand un moteur est épuisé, le suivant répond et on te dit lequel.",
  "engines.mode.askFirst.label": "Me demander d'abord",
  "engines.mode.askFirst.effect":
    "Quand un moteur est épuisé, on te demande : changer, attendre ou nommer un autre moteur.",
  "engines.leftOut.line": "Non utilisé : {engine}, parce que {why}.",
  "engines.leftOut.locked": "le fichier de l'installation ne l'autorise pas",
  "engines.leftOut.disabled": "il est désactivé",
  "engines.leftOut.paid_gateway":
    "c'est une passerelle payante, que FreeDuet ne fait pas encore tourner",
  "engines.leftOut.metered_off": "les moteurs payants sont désactivés",
  "engines.leftOut.cap_zero": "son plafond de dépenses est à zéro",
  "engines.leftOut.refused_free":
    "il nomme un modèle qui n'est pas gratuit, donc FreeDuet ne l'utilisera pas : choisissez un modèle gratuit",
  "engines.leftOut.refused_path":
    "son adresse n'est pas prise en charge par FreeDuet pour ce fournisseur, donc il ne l'utilisera pas : changez l'adresse",
  "engines.leftOut.not_set_up": "il n'est pas configuré sur cette installation",
  "engines.leftOut.other": "il ne tournera pas",
  "engines.chain.none":
    "Aucun moteur ne peut répondre pour ce membre pour le moment.",
  "engines.chain.one": "Essaie seulement {engine}.",
  "engines.chain.many": "Essaie {list}.",
  "engines.chain.then": ", puis ",
  "engines.pin":
    "Fixé sur {engine} par le fichier de l'installation : il ne passe jamais à un autre moteur.",
  "engines.alone":
    "Seul {engine} est configuré pour ce membre, il n'y a donc encore rien vers quoi basculer. Ton choix est conservé pour le jour où il y en aura.",
  "engines.source.yours":
    "Ton choix. Le fichier de l'installation dit : {mode}.",
  "engines.source.file": "Du fichier de l'installation.",
  "engines.block.not_at_the_computer":
    "Change ces réglages sur l'ordinateur où tourne FreeDuet.",
  "engines.block.not_paired_with_the_computer":
    "Associe d'abord ce navigateur à l'ordinateur où tourne FreeDuet : lance-y `bash scripts/open.sh` et ouvre le lien ici.",
  "engines.block.agent_too_old": "Mets FreeDuet à jour pour changer cela.",
  "engines.block.choices_unreadable":
    "Tes choix n'ont pas pu être lus, ce sont donc les réglages de l'installation qui sont utilisés. Rien de ce que tu as choisi n'est perdu.",
  "engines.saved":
    "Enregistré. Cela s'applique dès le prochain message du membre.",
  "engines.undone":
    "Annulé. Le réglage précédent s'applique dès le prochain message du membre.",
  "engines.providers.title": "Ajouter un moteur",
  "engines.providers.description":
    "Active un moteur, colle sa clé et appuie sur Enregistrer, puis sur Tester. Un changement s'applique dès le prochain message.",
  "engines.providers.pickerLabel": "Fournisseur",
  "engines.providers.blurb.ollama":
    "Des modèles qui tournent sur ton propre ordinateur.",
  "engines.providers.blurb.llamacpp":
    "Un serveur llama.cpp sur ton propre ordinateur ou ton réseau.",
  "engines.providers.blurb.lmstudio":
    "Le serveur local de LM Studio sur ton propre ordinateur.",
  "engines.providers.blurb.freellmapi":
    "Un routeur que tu fais tourner toi-même et qui regroupe les offres gratuites de nombreux fournisseurs derrière une seule adresse.",
  "engines.providers.blurb.groq":
    "Des modèles ouverts rapides, gratuits avec des limites quotidiennes.",
  "engines.providers.blurb.google":
    "Des modèles Gemini, gratuits avec des limites.",
  "engines.providers.blurb.mistral":
    "Des modèles Mistral dans l'offre gratuite, avec des limites.",
  "engines.providers.blurb.openrouter":
    "Uniquement des modèles qui ne coûtent rien : un id qui se termine par :free, ou openrouter/free.",
  "engines.providers.blurb.cloudflare":
    "Des modèles ouverts sur Cloudflare, gratuits avec un quota quotidien. Mets ton propre compte dans l'adresse.",
  "engines.providers.blurb.cerebras": "Des modèles ouverts très rapides.",
  "engines.providers.blurb.anthropic-api":
    "Claude avec des crédits payés à l'usage.",
  "engines.providers.tag.local": "Local",
  "engines.providers.tag.router": "Avancé : ton propre routeur",
  "engines.providers.tag.free": "Gratuit avec limites",
  "engines.providers.tag.trial": "Essai, carte requise",
  "engines.providers.tag.paid": "Payant",
  "engines.providers.cloudWarning":
    "Les données envoyées à ce service quittent ton ordinateur.",
  "engines.providers.routerWarning":
    "Tes messages vont au routeur, qui les transmet aux fournisseurs gratuits que tu as activés à l'intérieur. Ils quittent ton ordinateur, et ces fournisseurs peuvent les conserver.",
  "engines.providers.routerAdvanced":
    "Option avancée, pas un réglage par défaut recommandé : le projet se décrit lui-même comme réservé à l'expérimentation personnelle. FreeDuet ne l'installe pas et ne le fait pas tourner. Les clés de tes fournisseurs restent à l'intérieur ; FreeDuet ne conserve que le seul jeton d'accès qu'il te donne.",
  "engines.providers.routerAddress":
    "Son port par défaut, 3001, est celui de FreeDuet. Lance-le sur un autre port et écris l'adresse avec /v1 à la fin. Sur cet ordinateur, http convient. En dehors de cet ordinateur, seul ton propre réseau est accepté (une adresse LAN ou un nom .local), en https. Un hôte public est refusé.",
  "engines.providers.address": "Adresse du serveur",
  "engines.providers.loadList": "Charger la liste",
  "engines.providers.saveSettings": "Enregistrer les réglages",
  "engines.providers.test": "Tester",
  "engines.providers.freeModelsNote":
    "Les modèles gratuits changent souvent et peuvent conserver ce que tu envoies.",
  "engines.providers.freeModelsLoading":
    "Chargement des modèles gratuits qui peuvent utiliser des outils.",
  "engines.providers.freeModelsStale":
    "OpenRouter n'a pas pu être joint à l'instant. Voici la dernière liste chargée.",
  "engines.providers.freeModelsFallback":
    "OpenRouter n'a pas pu être joint à l'instant. Seul le routeur gratuit est proposé.",
  "engines.providers.freeRouterLabel":
    "openrouter/free (OpenRouter choisit un modèle gratuit)",
  "engines.providers.keySaved":
    "Clé enregistrée. Elle n'est plus jamais affichée.",
  "engines.providers.keyPlaceholder": "Colle la clé ici",
  "engines.providers.notOnKey":
    "Pas encore activé. Colle la clé et appuie sur Enregistrer.",
  "engines.providers.notOnSettings":
    "Pas encore activé. Choisis un modèle et appuie sur Enregistrer les réglages.",
  "engines.providers.settingsSaved":
    "Enregistré. Cela s'applique dès le prochain message.",
  "engines.providers.keyRemoved": "Clé supprimée. Le moteur est désactivé.",
  "engines.providers.lockedOwnFile":
    "Tu as écrit un fichier de moteurs à toi, ces cartes ne font donc que l'afficher. Modifie-le là-bas.",
  "engines.providers.users.paid":
    "Désactivé tant que les plafonds de dépenses n'existent pas. FreeDuet ne laissera pas un moteur payant tourner avant.",
  "engines.providers.users.trial":
    "Son offre gratuite est un essai qui demande une carte, donc FreeDuet ne la propose pas comme gratuite. Il reste désactivé.",
  "engines.providers.users.members":
    "Pour les membres : oui, après leur connexion à Claude. Pour les assistants légers : oui.",
  "engines.providers.users.notYet":
    "Pour les membres : pas encore. Pour les assistants légers : oui.",
  "engines.providers.check.ok": "Il a répondu. Ça fonctionne.",
  "engines.providers.check.key_rejected":
    "La clé n'a pas été acceptée. Vérifie-la et enregistre-la de nouveau.",
  "engines.providers.check.model_missing":
    "Le serveur ne connaît pas ce modèle. Vérifie le nom du modèle.",
  "engines.providers.check.rate_limited":
    "La limite ou le crédit est épuisé pour le moment. Réessaie plus tard.",
  "engines.providers.check.other":
    "Rien n'a répondu, ou la réponse n'a pas été comprise.",
  "engines.providers.check.busy":
    "Le fournisseur est surchargé en ce moment : réessaie plus tard, ou choisis un modèle plus léger.",
  "engines.providers.refusal.paid":
    "Ce moteur est payant. On ne peut pas l'activer ici tant que les plafonds de dépense n'existent pas.",
  "engines.providers.refusal.trial_needs_card":
    "Son offre gratuite est un essai qui demande une carte, elle n'est donc pas présentée comme gratuite. On ne peut pas l'activer ici.",
  "engines.providers.refusal.key_first":
    "Enregistre d'abord une clé. Rien n'a été modifié.",
  "engines.providers.refusal.address_host":
    "Cette adresse n'est pas autorisée. La clé va seulement à l'adresse du fournisseur, et un moteur local seulement à cet ordinateur ou à ton propre réseau. Rien n'a été modifié.",
  "engines.providers.refusal.members_shape":
    "Ces membres ne peuvent pas être choisis. Rien n'a été modifié.",
  "engines.providers.refusal.switch_on_first":
    "Active le moteur avant de choisir des membres. Rien n'a été modifié.",
  "engines.providers.refusal.model_first":
    "Choisis d'abord un modèle. Rien n'a été modifié.",
  "engines.providers.refusal.address_first":
    "Écris d'abord l'adresse du serveur (pour Cloudflare, avec ton propre compte dedans). Rien n'a été modifié.",
  "engines.providers.refusal.address_shape":
    "Cette adresse de serveur n'est pas valide. Rien n'a été modifié.",
  "engines.providers.refusal.address_fixed":
    "L'adresse de ce fournisseur ne peut pas être modifiée. Rien n'a été modifié.",
  "engines.providers.refusal.model_shape":
    "Ce nom de modèle n'est pas valide. Rien n'a été modifié.",
  "engines.providers.refusal.model_not_free":
    "Seul un modèle gratuit est accepté ici : un nom qui finit par :free, ou openrouter/free. Rien n'a été modifié.",
  "engines.providers.refusal.model_not_listed_free":
    "Chez ce fournisseur, seul un modèle gratuit est accepté : kilo-auto/free ou un id qui finit par :free sur Kilo Gateway, glm-4.7-flash ou glm-4.5-flash sur Z.ai. Rien n'a été modifié.",
  "engines.providers.refusal.model_not_flash":
    "Seul un modèle Flash (par exemple gemini-3.8-flash) a une offre gratuite sur Google AI Studio. Rien n'a été modifié.",
  "engines.providers.refusal.key_shape":
    "Ceci ne ressemble pas à une clé. Rien n'a été enregistré.",
  "engines.providers.refusal.no_key_needed": "Ce moteur n'utilise pas de clé.",
  "engines.providers.refusal.file_is_yours":
    "Tu as écrit ton propre fichier de moteurs, donc cette page n'y touche pas. Modifie-le là-bas.",
  "engines.providers.refusal.unknown_provider": "Ce fournisseur n'existe pas.",
  "engines.providers.refusal.invalid":
    "Cette modification n'est pas acceptée. Rien n'a été modifié.",
  "engines.providers.refusal.file_unreadable":
    "Le fichier des moteurs n'a pas pu être lu. Rien n'a été modifié.",
  "engines.providers.refusal.file_not_written":
    "La modification n'a pas pu être enregistrée. Rien n'a été modifié.",
  "engines.providers.refusal.no_audit":
    "Cette installation ne peut pas enregistrer la modification, donc rien n'a été modifié.",
  "engines.providers.refusal.unreachable":
    "Le service des moteurs de FreeDuet n'a pas répondu. Rien n'a été modifié.",
  "engines.providers.freeNote":
    "« Gratuit » est l'étiquette de FreeDuet, tirée des conditions du fournisseur. Certains fournisseurs (Google, par exemple) te facturent si la facturation est activée pour ton projet.",
  "engines.providers.googleData":
    "Avec l’offre gratuite de Google, ce que tu envoies peut servir à améliorer ses produits et peut être lu par des personnes. Ce n’est pas le cas dans l’EEE, en Suisse et au Royaume-Uni.",
  "engines.providers.liveNote":
    "Modèle Live : un modèle vocal. FreeDuet lit la transcription écrite de sa réponse parlée et ne garde aucun audio.",
  "engines.providers.blurb.kilo":
    "Des modèles gratuits de nombreux fournisseurs, via Kilo Gateway.",
  "engines.providers.blurb.anonrouter":
    "Des modèles d’IA privés, payants à l’usage avec des crédits prépayés. Ça coûte de l’argent, donc on ne peut pas l’activer ici.",
  "engines.providers.blurb.zai": "Des modèles GLM gratuits de Z.ai.",
  "engines.providers.kiloData":
    "Les modèles gratuits de Kilo peuvent tourner chez des fournisseurs qui enregistrent ce qu’ils reçoivent et s’en servent pour améliorer leurs services. Les membres traitent du courrier et des données personnelles : ne choisis pas un membre dont le travail est privé.",
  "engines.providers.zaiData":
    "Les serveurs de Z.ai sont en Chine. FreeDuet n’a pas encore vérifié les conditions de Z.ai sur les données.",
  "engines.providers.useFor": "Utiliser pour",
  "engines.providers.useForNone":
    "Aucun membre ne l'utilise encore. Les assistants légers, si. Coche les membres qui peuvent envoyer leur travail à ce service.",
  "engines.providers.warn.inbox": "Envoie ton courrier à ce service.",
  "engines.providers.warn.concierge": "Envoie tes réservations à ce service.",
  "engines.providers.modelsEmpty":
    "La liste est vide. Saisis le nom du modèle.",
  "engines.providers.modelsLoaded": {
    one: "{count} modèle chargé. Choisis-en un dans la case.",
    many: "{count} de modèles chargés. Choisis-en un dans la case.",
    other: "{count} modèles chargés. Choisis-en un dans la case.",
  },
  "engines.providers.switchOn": "Activer {name}",
  "engines.providers.changeFailed": "Impossible de modifier cela.",
  "engines.providers.keySaveFailed": "Impossible d'enregistrer la clé.",
  "engines.providers.listFailed": "Impossible de charger la liste.",
  "engines.providers.keyRemoveFailed": "Impossible de supprimer la clé.",
  "engines.providers.saveFailed": "Impossible d'enregistrer cela.",
  "engines.providers.testFailed": "Impossible d'exécuter le test.",
  "engines.tokens.title": "Jetons",
  "engines.tokens.description":
    "Ce que chaque membre a utilisé sur chaque moteur, tel que le moteur lui-même l'a signalé. Les jours sont comptés en UTC.",
  "engines.tokens.fallback": "Impossible de charger les décomptes de jetons.",
  "engines.tokens.empty": "Aucun tour n'a encore été compté.",
  "engines.tokens.unavailable":
    "Les décomptes de jetons ne sont pas disponibles pour le moment.",
  "engines.tokens.problem":
    "Le fichier qui conserve les décomptes n'a pas pu être lu, certains chiffres peuvent donc manquer.",
  "engines.tokens.notReported": "non signalé",
  "engines.tokens.col.engine": "Moteur",
  "engines.tokens.col.week": "7 derniers jours",
  "engines.tokens.allMembers": "Tous les membres",
  "engines.tokens.note":
    "L'entrée compte chaque jeton donné au modèle, y compris ceux du cache. Chaque ligne compte des tentatives du moteur : un nouvel essai sur le même moteur compte de nouveau. Une tentative dont le moteur n'a rien signalé ajoute son temps et aucun jeton. Le temps est mesuré ici, du début à la fin de chaque tentative.",
  "engines.tokens.savedWeek": "Économisé sur les 7 derniers jours",
  "engines.tokens.savedNote":
    "Économisé désigne les jetons passés par des moteurs gratuits, dans le cloud ou sur ton propre ordinateur. Ton abonnement à Claude Code est au forfait et les moteurs payants coûtent de l'argent, donc ni l'un ni l'autre ne comptent.",
  "engines.tokens.currencyHelp":
    "Clique sur un montant pour passer des euros aux dollars.",
  "engines.tokens.reference":
    "Aux prix catalogue de {model} ({input} en entrée, {output} en sortie par million de jetons, {date}) ; {euro} = {rate} ({rateDate}).",
  "engines.tokens.under": "moins de {amount}",
  "engines.tokens.nothingYet": "rien pour l'instant",
  "engines.tokens.plus": "plus {time}",
  "engines.tokens.toDollars": "{amount}. Afficher les montants en dollars",
  "engines.tokens.toEuros": "{amount}. Afficher les montants en euros",
  "engines.tokens.amount": "{amount} jetons",
  "engines.tokens.timeLocal": "{time} sur ton propre GPU",
  "engines.tokens.timeCloud": "{time} sur un moteur cloud gratuit",
  "engines.tokens.and": " et ",
  "engines.tokens.timeTail": "{parts}, jetons non signalés",
  "engines.tokens.cell": "{input} en entrée · {output} en sortie",
  "engines.tokens.partial": "{reported} tentatives sur {total} signalées",
  "engines.dur.under": "moins de 1 min",
  "engines.dur.min": "{minutes} min",
  "engines.dur.hourMin": "{hours} h {minutes} min",
  "engines.usage.bySource": "Par origine",
  "engines.usage.byMember": "Par membre",
  "engines.usage.time": "Temps",
  "engines.usage.source.person": "Toi",
  "engines.usage.source.routine": "Routines",
  "engines.usage.source.handoff": "Entre membres",
  "engines.usage.source.other": "Autre",
  "engines.usage.source.unknown": "Avant (non enregistré)",
  "engines.usage.title": "Où sont passés les 7 derniers jours",
  "engines.usage.note":
    "Les parts portent sur les jetons signalés par les moteurs (entrée plus sortie), ou sur le temps quand « Temps » est choisi ; les tentatives qui n'ont signalé aucun jeton n'ajoutent que du temps. « Toi » désigne tes propres messages, « Routines » les routines et les relances, « Entre membres » les passations, et « Autre » tout le reste, comme les exécutions propres à un déploiement.",
  "engines.usage.nothing": "Rien n'a été compté sur les 7 derniers jours.",
  "engines.usage.chartsFailed":
    "Les graphiques d'utilisation n'ont pas pu être dessinés. Le tableau ci-dessous n'est pas touché.",
  "engines.usage.restMembers": "Autres membres",
  "engines.usage.limitTitle": "Limites du forfait",
  "engines.usage.limitNone":
    "Aucun moteur n'est retenu par une limite pour le moment.",
  "engines.usage.limitNote":
    "Un pourcentage de la limite hebdomadaire de ton forfait n'est pas affiché : l'abonnement ne le communique pas à FreeDuet. Un moteur ne le signale que lorsqu'il a atteint une limite, avec l'heure à laquelle il est attendu de nouveau.",
  "engines.usage.limitFive":
    "5 dernières heures : {percent}, se réinitialise à {time}",
  "engines.usage.limitFiveNoTime": "5 dernières heures : {percent}",
  "engines.usage.limitWeek": "Semaine : {percent}, se réinitialise à {time}",
  "engines.usage.limitWeekNoTime": "Semaine : {percent}",
  "engines.usage.limitSeen": "lu à {time}",
  "engines.usage.limitOk": "dans les limites",
  "engines.usage.limitWarn": "proche de la limite",
  "engines.usage.limitHit": "limite atteinte jusqu'à {time}",
  "engines.usage.limitHitNow": "limite atteinte",
  "engines.usage.range": "du {from} au {to}, jours UTC",
  "engines.usage.splitBy": "Répartir par",
  "engines.usage.measure": "Mesure",
  "engines.usage.perDay": "{title} : {metric} par jour",
  "engines.usage.perDayUtc": "{title} : {metric} par jour, UTC",
  "engines.usage.day": "Jour",
  // connections-begin
  "connections.connect": "Connecter",
  "connections.reconnect": "Reconnecter",
  "connections.connected": "Connecté",
  "connections.teamAccount": "Compte d'équipe",
  "connections.disconnect": "Déconnecter",
  "connections.disconnecting": "Déconnexion…",
  "connections.startFailed":
    "Impossible de lancer la connexion, rien n'a donc été connecté. Réessaie, ou demande à un administrateur si cela continue.",
  "connections.list.auth.no-broker":
    "La connexion des applis n'est pas encore configurée, rien n'a donc été enregistré. Demande à un administrateur de la configurer.",
  "connections.list.auth.not-supported":
    "Ici, les applis se connectent une seule fois, avec Connecter sur la page de l'appli. Elles ne sont pas autorisées une action à la fois.",
  "connections.list.auth.missing-handle":
    "Ce lien ne dit pas quelle autorisation il termine, rien n'a donc été fait. Recommence depuis la page de l'appli.",
  "connections.list.auth.no-attempt":
    "Aucune autorisation n'est en cours que tu puisses terminer. Elle a peut-être expiré, ou été lancée dans une autre session. Recommence depuis la page de l'appli.",
  "connections.list.auth.vendor-unavailable":
    "L'appli n'a pas répondu quand {product} a essayé de terminer cette autorisation, rien n'a donc été enregistré. Réessaie le lien dans un instant.",
  "connections.list.auth.not-your-authorization":
    "Ce lien ne correspond pas à l'autorisation que tu as en cours, rien n'a donc été enregistré. Termine-la dans l'onglet où tu l'as lancée, ou recommence depuis la page de l'appli.",
  "connections.list.auth.not-finished":
    "Cette autorisation n'est pas encore terminée, rien n'a donc été enregistré. Termine-la dans l'appli, puis rouvre le lien.",
  "connections.list.auth.authorization-failed":
    "L'appli n'a pas terminé cette autorisation, rien n'a donc été enregistré. Recommence depuis la page de l'appli.",
  "connections.list.auth.context-changed":
    "Le compte de cette appli a changé pendant que l'autorisation était ouverte, rien n'a donc été enregistré. L'accès donné à l'ancien compte a été retiré. Recommence depuis la page de l'appli.",
  "connections.list.auth.not-permitted":
    "Tu ne peux plus connecter le compte de cette appli, rien n'a donc été enregistré. Ton accès ou la configuration de l'appli ont changé pendant que l'autorisation était ouverte. Demande à un administrateur si tu t'attendais à pouvoir la terminer.",
  "connections.list.auth.cancelled":
    "Cette autorisation a été annulée pendant qu'elle se terminait, rien n'a donc été enregistré. L'accès qu'elle avait donné a été retiré.",
  "connections.list.auth.cancelled-left-live":
    "Cette autorisation a été annulée pendant qu'elle se terminait, rien n'a donc été enregistré. L'accès qu'elle avait donné n'a pas pu être retiré, donc l'appli peut encore autoriser l'action que tu as annulée. Pour le retirer, déconnecte l'appli depuis sa page, puis reconnecte-la et autorise seulement ce que tu veux.",
  "connections.list.auth.not-recorded":
    "Impossible d'enregistrer cette autorisation, rien n'a donc été sauvegardé. Recommence depuis la page de l'appli, ou demande à un administrateur si cela continue.",
  "connections.list.description":
    "Les applis et les comptes que tes membres utilisent en ton nom. Ouvres-en un pour le connecter ou le modifier.",
  "connections.list.connectFailed":
    "Impossible de connecter ce compte. Rien n'a été sauvegardé. Réessaie.",
  "connections.list.title": "Tes connexions",
  "connections.list.loading": "Chargement des connexions…",
  "connections.list.loadError":
    "Impossible de charger tes connexions. Recharge la page, ou demande à un administrateur si cela continue.",
  "connections.list.empty":
    "Rien à connecter pour l'instant. Les applis apparaissent ici une fois qu'un administrateur les active.",
  "connections.list.count": "{inUse} en cours d'utilisation · {total} au total",
  "connections.list.search": "Rechercher des connexions",
  "connections.list.noMatch": "Rien ne correspond à « {query} ».",
  "connections.list.linksError":
    "Impossible de charger GitHub et Slack, ils ne sont donc pas listés. Recharge la page.",
  "connections.list.connectNamed": "Connecter {title}",
  "connections.list.reconnectNamed": "Reconnecter {title}",
  "connections.app.landed": "Tu viens d'autoriser {action}.",
  "connections.app.pendingTitle": "Compte",
  "connections.app.loadError":
    "Impossible de charger cette connexion. Recharge la page, ou demande à un administrateur si cela continue.",
  "connections.app.appLoadError":
    "Impossible de charger cette appli. Recharge la page, ou demande à un administrateur si cela continue.",
  "connections.app.notSetUp":
    "{title} n'est pas encore configuré. Un administrateur doit l'activer avant que quiconque puisse le connecter.",
  "connections.app.sharedDesc":
    "Partagé par ton organisation. Les membres agissent avec le compte d'équipe.",
  "connections.app.brokeredDesc":
    "Les membres l'utilisent en ton nom et ne voient que ce que tu peux voir.",
  "connections.app.reassurance": "Aucun membre ne peut l'utiliser en ton nom.",
  "connections.app.tripPerAction":
    "Autorise ci-dessous les actions que tu veux.",
  "connections.app.tripConnect":
    "En connectant, tu vas sur {title} pour approuver l'accès.",
  "connections.app.connectedDesc":
    "Les membres que tu autorises utilisent ton {title} en ton nom. En déconnectant, leur accès est retiré partout.",
  "connections.app.notYours": "Tu ne connectes pas cette appli toi-même.",
  "connections.app.oneShared":
    "Les membres utilisent un seul compte partagé pour cette appli, le même pour tout le monde.",
  "connections.app.noApp": "{product} n'a aucune appli de ce nom.",
  "connections.app.yourAccount": "Ton compte",
  "connections.app.notAvailable":
    "Pas encore disponible. Un administrateur doit d'abord l'activer.",
  "connections.app.connectedAsYou":
    "Les membres que tu autorises l'utilisent en ton nom et ne voient que ce que tu peux voir.",
  "connections.app.notConnected":
    "Aucun membre ne peut l'utiliser en ton nom. En connectant, tu vas sur {vendor} pour approuver l'accès.",
  "connections.app.disconnectedDone":
    "Déconnecté. {product} ne peut plus utiliser ton compte {vendor}.",
  "connections.app.disconnectedUnconfirmed":
    "Déconnecté ici. {vendor} ne l'a pas confirmé, retire donc aussi {product} dans les réglages d'accès des tiers de ton compte {vendor}.",
  "connections.app.accessDesc":
    "Ce que tu as autorisé, tel que {vendor} l'a enregistré. Cela peut être moins que ce que {product} a demandé.",
  "connections.app.access": "Accès",
  "connections.app.allowed": "Autorisé",
  "connections.app.vendorDidntSay": "{vendor} ne l'a pas dit.",
  "connections.identity.toolsDesc":
    "Permet à tes membres de lire et de modifier tes dépôts en ton nom. Tu le connectes séparément de ton compte ci-dessus.",
  "connections.identity.tools": "Outils",
  "connections.identity.githubTools": "Outils GitHub",
  "connections.identity.notConnected": "Non connecté",
  "connections.mail.neverRun": "Ne s'est pas encore exécutée.",
  "connections.mail.lastRun": {
    one: "Dernière exécution {when} : {count} message. {total} au total.",
    many: "Dernière exécution {when} : {count} de messages. {total} au total.",
    other: "Dernière exécution {when} : {count} messages. {total} au total.",
  },
  "connections.mail.on": "Activée. {activity}",
  "connections.mail.off": "Désactivée",
  "connections.mail.switchOff": "Désactiver",
  "connections.mail.switchOn": "Activer",
  "connections.mail.delete": "Supprimer",
  "connections.mail.lastProblem": "Dernier problème : {error}",
  "connections.mail.description":
    "Des règles permanentes que tu as demandées dans le chat. Tes membres les conservent et les appliquent au nouveau courrier toutes les quelques minutes ; ce ne sont pas des filtres Gmail. Supprimer une règle n'annule pas ce qu'elle a déjà fait.",
  "connections.mail.title": "Règles de courrier",
  "connections.mail.search": "Rechercher des règles de courrier",
  "connections.mail.statusLabel": "État de la règle",
  "connections.mail.allStatuses": "Tous les états",
  "connections.mail.optActive": "Actives",
  "connections.mail.optPaused": "En pause",
  "connections.mail.active": "Active",
  "connections.mail.paused": "En pause",
  "connections.mail.noMatch": "Aucune règle ne correspond à ces filtres.",
  "connections.mail.paging": {
    one: "{from}–{to} sur {count} règle",
    many: "{from}–{to} sur {count} de règles",
    other: "{from}–{to} sur {count} règles",
  },
  "connections.mail.previous": "Précédent",
  "connections.mail.next": "Suivant",
  "connections.secret.aMember": "Un membre",
  "connections.secret.doneMemberCal":
    "Connecté. {name} peut maintenant lire ton courrier et ton agenda en ton nom.",
  "connections.secret.doneMember":
    "Connecté. {name} peut maintenant lire ton courrier en ton nom.",
  "connections.secret.doneBotsCal":
    "Connecté. Les membres que tu autorises peuvent maintenant lire ton courrier et ton agenda en ton nom.",
  "connections.secret.doneBots":
    "Connecté. Les membres que tu autorises peuvent maintenant lire ton courrier en ton nom.",
  "connections.secret.notAvailable":
    "Pas encore disponible. Un administrateur doit d'abord l'activer.",
  "connections.secret.statusError":
    "Impossible de charger si tu l'as déjà connecté. Recharge la page, ou demande à un administrateur si cela continue.",
  "connections.secret.yourAccount": "Ton compte",
  "connections.secret.connectedCal":
    "Connecté en tant que {address}. Ton agenda est connecté aussi. Les membres que tu autorises l'utilisent en ton nom.",
  "connections.secret.connectedNoCal":
    "Connecté en tant que {address}. Aucun agenda n'est connecté. Les membres que tu autorises l'utilisent en ton nom.",
  "connections.secret.notConnected":
    "Aucun membre ne peut l'utiliser en ton nom. Colle ci-dessous un mot de passe d'application pour connecter ton Gmail.",
  "connections.secret.useDifferent":
    "Utiliser un autre mot de passe d'application",
  "connections.secret.disconnected":
    "Déconnecté. {product} ne peut plus lire ton courrier ni ton agenda. Pour être sûr que le mot de passe d'application ne fonctionne plus, supprime-le aussi sur {url}.",
  "connections.secret.formDesc":
    "Deux étapes chez Google, puis colle ce qu'ils te donnent. Rien n'est enregistré si Gmail ne l'accepte pas.",
  "connections.secret.connectTitle": "Connecter",
  "connections.secret.memberWillUse": "{name} utilisera cette boîte mail.",
  "connections.secret.step1Lead":
    "Active la validation en deux étapes pour ton compte Google, puis crée un mot de passe d'application sur",
  "connections.secret.step1Tail":
    ". Nomme-le {product} et copie les seize lettres.",
  "connections.secret.step2Lead":
    "Pour que tes membres voient aussi ton agenda : dans Google Agenda, ouvre les Paramètres, choisis ton agenda et copie son",
  "connections.secret.step2Link": "Adresse secrète au format iCal",
  "connections.secret.step2Tail": ". Cette étape est facultative.",
  "connections.secret.address": "Ton adresse Gmail",
  "connections.secret.password": "Mot de passe d'application",
  "connections.secret.passwordHint":
    "Les seize lettres données par Google, avec ou sans les espaces. Pas ton mot de passe habituel.",
  "connections.secret.calendar": "Adresse secrète de l'agenda (facultatif)",
  "connections.secret.calendarHint":
    "Toute personne qui a cette adresse peut lire ton agenda, elle est donc conservée avec le même soin que le mot de passe.",
  "connections.secret.checking": "Vérification auprès de Gmail…",
  "connections.secret.canDoTitle": "Ce que cela permet à tes membres de faire",
  "connections.secret.canDoDesc":
    "Un mot de passe d'application ouvre toute ta boîte mail, il vaut donc la peine de savoir ce que cela fait.",
  "connections.secret.canDo":
    "Tes membres peuvent chercher et lire ton courrier et consulter ton agenda. Ils ne peuvent rien supprimer, déplacer ni étiqueter. Une réponse ne part qu'après ton approbation, et seulement vers des personnes déjà présentes dans le message. Tu peux te déconnecter à tout moment, et tu peux supprimer le mot de passe d'application chez Google quand tu veux.",
  "connections.mode.goesShared": "Le compte partagé sera déconnecté.",
  "connections.mode.goesNoShared": "Aucun compte partagé n'est connecté.",
  "connections.mode.goesPersonal": {
    one: "{count} compte personnel sera déconnecté.",
    many: "{count} de comptes personnels seront déconnectés.",
    other: "{count} comptes personnels seront déconnectés.",
  },
  "connections.mode.makeShared": "Rendre {title} partagé",
  "connections.mode.makePersonal": "Rendre {title} personnel",
  "connections.mode.titleShared": "Partager un seul compte {title} ?",
  "connections.mode.titlePersonal":
    "Donner à chacun son propre compte {title} ?",
  "connections.mode.checking": "Vérification de ce que cela changerait…",
  "connections.mode.everyone":
    "Toute personne qui utilise un membre avec cette appli agira avec ce seul compte.",
  "connections.cancel": "Annuler",
  "connections.dir.description":
    "Le répertoire d'applis de {name}. Ajoute une appli pour rendre ses outils disponibles aux membres. Chaque personne connecte tout de même son propre compte avant qu'elle ne lise quoi que ce soit.",
  "connections.dir.appsTitle": "Applis",
  "connections.dir.appsDesc":
    "Cherche par nom. Personne ici n'a examiné ces applis.",
  "connections.dir.searchAria": "Rechercher dans les applis de {name}",
  "connections.dir.searchPlaceholder": "Rechercher par nom d'appli",
  "connections.dir.noMatch":
    "Aucune appli de {name} ne correspond à « {query} ».",
  "connections.dir.none": "{name} n'a renvoyé aucune appli.",
  "connections.dir.actions": {
    one: "{count} action",
    many: "{count} d'actions",
    other: "{count} actions",
  },
  "connections.dir.added": "Ajoutée",
  "connections.dir.adding": "Ajout…",
  "connections.dir.add": "Ajouter",
  "connections.grants.consentFailed":
    "{product} a répondu sans lien de consentement, rien n'a donc été autorisé. Réessaie, ou demande à un administrateur si cela continue.",
  "connections.grants.title": "Actions",
  "connections.grants.readError":
    "Impossible de lire pour le moment ce que ce compte autorise.",
  "connections.grants.retry": "Réessayer",
  "connections.grants.description":
    "Regroupées selon la permission que demande chaque action. Cela correspond à ce qu'affiche l'écran de consentement.",
  "connections.grants.search": "Rechercher des actions",
  "connections.grants.wholeApp": "Tout dans cette appli, approuvé ensemble",
  "connections.grants.noPermission": "Ne demande aucune permission propre",
  "connections.grants.needs": "Nécessite {scopes}",
  "connections.grants.authorize": "Autoriser",
  "connections.grants.hidden": {
    one: "{count} autre action pas encore autorisée. Fais une recherche pour la trouver.",
    many: "{count} d'autres actions pas encore autorisées. Fais une recherche pour en trouver une.",
    other:
      "{count} autres actions pas encore autorisées. Fais une recherche pour en trouver une.",
  },
  "connections.grants.noMatch":
    "Aucune action ne correspond à cette recherche.",
  "connections.grants.before": "Avant d'autoriser {action}",
  "connections.grants.continue": "Continuer vers le consentement",
  "connections.grants.notRequired": "Ne nécessite aucune autorisation.",
  "connections.grants.authorized": "Autorisée.",
  "connections.grants.notYet": "Pas encore autorisée.",
  "connections.grants.notYetAdmin":
    "Pas encore autorisée. Un administrateur peut l'autoriser.",
  "connections.grants.missing":
    "{missing} manque. Un administrateur doit le définir. Autoriser ne peut pas y remédier.",
  "connections.grants.missingSetting":
    "Un réglage manque. Un administrateur doit le définir. Autoriser ne peut pas y remédier.",
  "connections.grants.unknown":
    "Impossible de lire celle-ci pour le moment. {reason}",
  "connections.row.connectKey":
    "Cette appli se connecte avec une clé, pas avec une page de connexion, rien n'a donc été connecté. Recharge la page et appuie de nouveau sur Connecter.",
  "connections.row.noAuth":
    "{title} n'a pas besoin de compte. Les membres qui l'ont peuvent l'utiliser tel quel.",
  "connections.row.verified":
    "Connecté avec ta clé. Dernière vérification : {date}.",
  "connections.row.failedCheck":
    "Ta clé n'a pas passé une vérification auprès de {title}. Cela peut venir de la clé, ou de {title} lui-même. Ton compte est toujours connecté. Appuie sur Revérifier pour réessayer, ou déconnecte puis connecte avec une nouvelle clé.",
  "connections.row.noSafeCheck":
    "Connecté avec ta clé. Elle n'a pas été vérifiée auprès de {title}. À ce moment-là, {title} n'avait aucun moyen sûr de vérifier une clé. Cela concerne l'appli, pas ta clé.",
  "connections.row.unchecked":
    "Connecté avec ta clé. Elle n'a pas été vérifiée auprès de {title}.",
  "connections.row.keyStillWorks":
    "Déconnecté. Ta clé fonctionne toujours chez {title}. Change-la là-bas pour couper tout accès.",
  "connections.row.asksForKey":
    "{title} se connecte avec une clé que tu as déjà. Connecter te la demande.",
  "connections.row.signedIn": "Connecté avec {title}. {description}",
  "connections.row.yourAccount": "Ton compte",
  "connections.row.keyMissing": "Clé manquante",
  "connections.row.recheck": "Revérifier",
  "connections.row.rechecking": "Vérification…",
  "connections.row.perAction": "Approuvé par action",
  "connections.row.connectYour": "Connecter ton compte",
  "connections.row.checkingNeeds": "Vérification de ce dont l'appli a besoin…",
  "connections.row.noNeeds":
    "Impossible de savoir ce dont cette appli a besoin. Ferme ceci et réessaie.",
  // connections-end
  // computer-begin
  "computer.tool.readPage": "A lu la page",
  "computer.tool.readPageCount": {
    one: "{count} élément sur lequel il peut agir",
    many: "{count} d'éléments sur lesquels il peut agir",
    other: "{count} éléments sur lesquels il peut agir",
  },
  "computer.tool.filledIn": "A rempli",
  "computer.tool.choseIn": "A choisi dans",
  "computer.tool.clicked": "A cliqué sur",
  "computer.tool.pressed": "A appuyé sur",
  "computer.tool.listedFiles": "A listé les fichiers",
  "computer.tool.itemsInWorkspace": {
    one: "{count} élément dans l'espace de travail",
    many: "{count} d'éléments dans l'espace de travail",
    other: "{count} éléments dans l'espace de travail",
  },
  "computer.tool.nothingSaved": "rien d'enregistré pour l'instant",
  "computer.tool.readFile": "A lu le fichier",
  "computer.tool.ranCommand": "A exécuté une commande",
  "computer.tool.addedToFile": "A ajouté au fichier",
  "computer.tool.savedFile": "A enregistré le fichier",
  "computer.tool.scrolled": "A fait défiler",
  "computer.signIn.waiting": "En attente de ta connexion",
  "computer.signIn.signedIn": "Connecté",
  "computer.signIn.failed": "La connexion n'a pas abouti",
  "computer.signIn.open": "Ouvrir la connexion privée",
  "computer.signIn.dialogTitle": "Se connecter à {site}",
  "computer.signIn.dialogBody":
    "Va dans le navigateur de ton membre, pas dans cette conversation.",
  "computer.output.truncated": "La sortie était trop longue. Voici la fin.",
  "computer.output.nothing": "Rien n'a été affiché.",
  "computer.output.timedOut": "Ça a tourné trop longtemps et a été arrêté.",
  "computer.output.exitCode": "Code de sortie {code}.",
  "computer.activity.ran": "A exécuté",
  "computer.activity.read": "A lu",
  "computer.activity.saved": "A enregistré",
  "computer.activity.listed": "A listé",
  "computer.activity.workspace": "l'espace de travail",
  "computer.activity.refused": "Une limite l'a refusé.",
  "computer.activity.empty":
    "Rien pour l'instant. Les commandes que le membre exécute et les fichiers qu'il lit apparaissent ici.",
  "computer.control.handBack": "Rendre la main",
  "computer.control.take": "Prendre la main",
  "computer.control.finishing": "Fin de l'action en cours…",
  "computer.control.close": "Fermer l'ordinateur",
  "computer.control.open": "Ouvrir l'ordinateur",
  "computer.panel.sidebar": "Barre latérale de l'ordinateur",
  "computer.live.cantShow": "Impossible d'afficher l'écran.",
  "computer.live.drivingLabel":
    "L'écran du membre. Tu as la main. Clique et tape ici.",
  "computer.live.label": "L'écran du membre, en direct",
  "computer.view.aPage": "Une page",
  "computer.view.openedDuring":
    "Ouverte pendant ce tour. L'écran a évolué depuis.",
  "computer.view.noPage": "Ce tour n'a ouvert aucune page.",
  "computer.view.cantShow": "Impossible d'afficher l'écran pour le moment",
  "computer.view.cantShowHelp":
    "Le membre est peut-être encore en train de travailler. Si cela continue, demande à un admin de vérifier son ordinateur.",
  "computer.view.blank": "Le membre n'a pas encore ouvert de page.",
  "computer.view.waiting": "En attente de l'écran du membre…",
  "computer.view.unavailable": "L'écran n'est pas disponible pour le moment.",
  "computer.view.alt": "Ce que regarde le membre",
  "computer.view.open": "Ouvrir l'écran du membre en taille réelle",
  "computer.view.youHaveControl": "Tu as la main",
  "computer.view.botNeedsYou": "Le membre a besoin de toi.",
  "computer.view.cancelRequest": "Annuler la demande",
  "computer.view.finishingBot":
    "Fin de l'action en cours du membre avant de te donner la main…",
  "computer.view.recovery":
    "L'ordinateur s'est arrêté pendant que tu avais la main. Prends la main pour vérifier la page, puis rends-la au membre.",
  "computer.view.interrupted":
    "L'ordinateur s'est arrêté avant que quelqu'un prenne la main. Le membre te le redemandera s'il a encore besoin de toi.",
  "computer.view.secretNeedsHost": "{host} a besoin de {what}",
  "computer.view.secretNeedsPage": "La page a besoin de {what}",
  "computer.view.secretType": "Saisis-le ici et il va dans la page.",
  "computer.view.secretPlaceholder": "Jamais montré au membre",
  "computer.view.secretGoesHost":
    "Va directement à {host}. {product} ne le voit jamais.",
  "computer.view.secretGoesPage":
    "Va directement à la page. {product} ne le voit jamais.",
  "computer.view.sending": "Envoi…",
  "computer.view.send": "Envoyer à la page",
  "computer.view.checking": "Vérification de qui a la main…",
  "computer.view.drivingOpen":
    "Tu as la main. Ouvre l'écran pour cliquer et taper.",
  "computer.view.botHas": "Le membre a la main.",
  "computer.view.dialog": "L'écran du membre",
  "computer.view.close": "Fermer l'écran du membre",
  "computer.view.turnAlt": "Ce que ce tour avait d'ouvert",
  "computer.view.finishingYou":
    "Fin de l'action en cours avant de te donner la main…",
  "computer.view.drivingClick": "Tu as la main. Clique et tape sur la page.",
  "computer.handoff.noCall":
    "L'appel d'outil de la passation n'est pas dans cette conversation.",
  "computer.handoff.answered": "Cet appel d'outil a déjà reçu une réponse.",
  "computer.handoff.running": "Cette tâche est déjà en cours.",
  "computer.handoff.unreachable":
    "L'ordinateur est injoignable. Réessaie pour reprendre.",
  "computer.handoff.couldntResume": "Impossible de reprendre la tâche.",
  "computer.handoff.waiting":
    "En attente de la fin de cette passation du navigateur.",
  "computer.handoff.paused":
    "Une tâche du navigateur est en pause dans cette conversation.",
  "computer.handoff.stopWaiting": "Ne plus attendre",
  "computer.handoff.resume": "Reprendre la tâche",
  "computer.demo.everyWeekday": "Chaque jour ouvré à 09:00",
  "computer.demo.everyDay": "Tous les jours à 09:00",
  "computer.demo.everyMonday": "Chaque lundi à 09:00",
  "computer.demo.everyHour": "Toutes les heures",
  "computer.demo.scheduled": "Planifié. /{slug} s'exécutera ensuite {when}.",
  "computer.demo.seeRoutines": "Voir les routines",
  "computer.demo.when": "Quand ça s'exécute ({timezone})",
  "computer.demo.custom": "Expression cron personnalisée",
  "computer.demo.cron": "Cron (minute heure jour mois jour de la semaine)",
  "computer.demo.reportIn": "Rapport dans",
  "computer.demo.onlyConversation": "La seule conversation de ce membre",
  "computer.demo.inputs": "Entrées pour chaque exécution (facultatif)",
  "computer.demo.title": "Apprendre un flux de travail du navigateur",
  "computer.demo.intro":
    "Prends la main, enregistre les étapes, puis relis la compétence qui en est rédigée. Les valeurs saisies et les images ne sont pas enregistrées. L'enregistrement s'arrête au bout de dix minutes.",
  "computer.demo.recording": {
    one: "Enregistrement de {title} · {count} étape",
    many: "Enregistrement de {title} · {count} d'étapes",
    other: "Enregistrement de {title} · {count} étapes",
  },
  "computer.demo.left": "{time} restant",
  "computer.demo.limitReached": "Limite de temps atteinte. Arrêt…",
  "computer.demo.stop": "Arrêter l'enregistrement",
  "computer.demo.name": "Nom du flux de travail",
  "computer.demo.namePlaceholder": "Retrouver une facture",
  "computer.demo.record": "Enregistrer tes étapes",
  "computer.demo.takeControl":
    "Prends la main sur le navigateur pour démarrer l'enregistrement.",
  "computer.demo.entry": {
    one: "{title} · {count} étape",
    many: "{title} · {count} d'étapes",
    other: "{title} · {count} étapes",
  },
  "computer.demo.stoppedAtLimit": "arrêté à la limite de dix minutes",
  "computer.demo.edit": "Modifier /{slug}",
  "computer.demo.runSchedule": "Exécuter selon un calendrier",
  "computer.demo.reviewDraft": "Relire le brouillon de la compétence",
  "computer.demo.reviewTitle": "Relire et modifier la compétence",
  "computer.demo.reviewHelp":
    "Renomme les entrées et indique quel doit être le résultat.",
  "computer.demo.saveUse": "Enregistrer et utiliser avec ce membre",
  "computer.demo.couldntSave": "Impossible d'enregistrer la compétence.",
  "computer.demo.ready":
    "/{slug} est prêt sur ce membre. Tape-le dans la conversation avec tes entrées, ou choisis Exécuter selon un calendrier pour en faire une routine.",
  // computer-end
  // onboarding-begin (D181 stage 2o)
  "onboarding.welcome": "Bienvenue dans {product}",
  "onboarding.welcomeLabel":
    "Une zone de message où tu confies des tâches à tes membres",
  "onboarding.welcomeHandOff": "Confie des tâches à ton équipe de membres",
  "onboarding.computerTitle": "Chaque membre a son propre ordinateur",
  "onboarding.rosterTitle": "Choisis un membre ou crée le tien",
  "onboarding.rosterLabel": "Liste des membres : {list}, et un des tiens",
  "onboarding.rosterExample": "exemple",
  "onboarding.rosterAvailable": "disponible",
  "onboarding.exampleTag": "Exemple",
  "onboarding.ownBot": "Ton propre membre",
  "onboarding.localTitle": "Où se trouvent tes données",
  "onboarding.localKeptIntelligence":
    "Les conversations et la mémoire sont conservées dans CopilotKit Intelligence, dans le cloud de CopilotKit sauf si tu l'héberges toi-même.",
  "onboarding.localKeptDatabase":
    "Les conversations et la mémoire restent dans cette même base de données. Rien n'est envoyé à un service de mémoire hébergé.",
  "onboarding.localBody":
    "Tes membres et tes réglages restent dans la base de données de cette installation. {kept} Ce que tu demandes va à ton modèle d'IA.",
  "onboarding.telemetryOff":
    "CopilotKit ne reçoit aucun événement d'usage de cette installation, car la télémétrie y est désactivée.",
  "onboarding.telemetryOn":
    "CopilotKit reçoit aussi des événements d'usage. Définis DO_NOT_TRACK=1 pour les désactiver.",
  "onboarding.agentsTitle": "Apporte les agents que tu as déjà",
  "onboarding.agentsBody":
    "Tout agent AG-UI peut rejoindre l'équipe comme membre. Ajoutes-en un depuis Membres, puis Nouveau membre.",
  "onboarding.frameworksLabel":
    "Frameworks qui fonctionnent comme membres : {list}",
  "onboarding.moreOpenBot":
    "L'assistant auto-hébergé sur lequel {product} est construit.",
  "onboarding.moreOpenMuse":
    "Un agent personnel avec son propre navigateur et ses propres fichiers, sur iOS, Android et le web.",
  "onboarding.moreOpenDots":
    "Des collègues toujours disponibles pour le texte, les appels et Slack.",
  "onboarding.orgTitle": "Déploie-le pour ton organisation",
  "onboarding.orgBody":
    "Fais tourner une seule image de conteneur, ou un chart Helm pour EKS, GKE ou AKS. Tes collaborateurs se connectent avec Google, Microsoft ou Okta. Les déploiements Enterprise sont disponibles dès maintenant en accès anticipé.",
  "onboarding.earlyAccess": "Obtenir l'accès anticipé",
  "onboarding.moreFrom": "Plus de CopilotKit",
  "onboarding.setupTitle": "Vérifie ta configuration",
  "onboarding.setupBody":
    "Vois ce qui est prêt et ce qu'il reste à configurer.",
  "onboarding.continue": "Continuer",
  "onboarding.notNow": "Pas maintenant",
  "onboarding.gmailFailed":
    "Impossible de connecter ton Gmail et ton Agenda. Réessaie.",
  "onboarding.start": "Commencer à utiliser {product}",
  "onboarding.checklist.noStart":
    "Impossible de démarrer la connexion. Réessaie.",
  "onboarding.checklist.checking": "Vérification…",
  "onboarding.checklist.checkAgain": "Vérifier à nouveau",
  "onboarding.checklist.recheckFailed":
    "Impossible de vérifier à nouveau. Réessaie.",
  "onboarding.checklist.readFailed":
    "Impossible de vérifier ta configuration. Vérifie à nouveau, ou continue et regarde plus tard dans les Réglages.",
  "onboarding.checklist.aria": "Configuration",
  "onboarding.checklist.unchecked": {
    one: "{count} élément n'est pas encore vérifié.",
    many: "{count} d'éléments ne sont pas encore vérifiés.",
    other: "{count} éléments ne sont pas encore vérifiés.",
  },
  "onboarding.checklist.allSet": "Tout est configuré.",
  "onboarding.checklist.gaps": {
    one: "{count} élément est à configurer",
    many: "{count} d'éléments sont à configurer",
    other: "{count} éléments sont à configurer",
  },
  "onboarding.checklist.required": {
    one: "{count} est obligatoire",
    many: "{count} sont obligatoires",
    other: "{count} sont obligatoires",
  },
  "onboarding.checklist.gapsRequired": "{gaps}, et {required}.",
  "onboarding.checklist.optional": {
    one: "{gaps}. {product} fonctionne sans cela.",
    many: "{gaps}. {product} fonctionne sans eux.",
    other: "{gaps}. {product} fonctionne sans eux.",
  },
  "onboarding.checklist.notifTitle": "Notifications",
  "onboarding.checklist.notifBrowser":
    "{product} te prévient dans ce navigateur quand il a besoin de toi.",
  "onboarding.checklist.notifPhone":
    "{product} te prévient sur ton téléphone quand il a besoin de toi.",
  "onboarding.checklist.notifBlocked":
    "Bloquées pour ce site. Autorise les notifications dans les réglages de site de ton navigateur.",
  "onboarding.checklist.notifUnsupported":
    "Ce navigateur ne peut pas afficher de notifications.",
  "onboarding.checklist.notifWithout":
    "Sans elles, tu ne vois ce qui a besoin de toi que quand tu regardes.",
  "onboarding.checklist.requiredTag": "Obligatoire",
  "onboarding.checklist.ready": "Prêt",
  "onboarding.checklist.notChecked": "Non vérifié",
  "onboarding.checklist.needsSetup": "À configurer",
  "onboarding.checklist.guide": "Guide de configuration",
  "onboarding.checklist.later":
    "Tu pourras le connecter plus tard dans Comptes et applis.",
  "onboarding.checklist.connecting": "Connexion…",
  "onboarding.checklist.connect": "Connecter",
  "onboarding.checklist.turnOn": "Activer",
  "onboarding.checklist.openPage": "Ouvre {link}.",
  "onboarding.checklist.setNames": "Définis {names}, puis redémarre {product}.",
  "onboarding.checklist.orAdd": "Ou ajoutes-en un dans {link}.",
  "onboarding.checklist.and": " et ",
  "newbot.title": "Nouveau membre",
  "newbot.addressMissing": "Saisis l'adresse de ton agent.",
  "newbot.cancel": "Annuler",
  "newbot.back": "Retour",
  "newbot.checking": "Vérification…",
  "newbot.creating": "Création…",
  "newbot.create": "Créer",
  "newbot.continue": "Continuer",
  "newbot.ready": "{name} est prêt",
  "newbot.takingYou": "On t'y emmène…",
  "newbot.private": "Privé",
  "newbot.privateLine": "Toi seul peux le voir et lui parler.",
  "newbot.public": "Public",
  "newbot.publicLine":
    "Tout le monde dans ton {product} peut le trouver et l'utiliser.",
  "newbot.name": "Nom",
  "newbot.namePlaceholder": "Contrôle des notes de frais",
  "newbot.titleLabel": "Titre",
  "newbot.optional": "Facultatif",
  "newbot.titlePlaceholder": "Opérations financières",
  "newbot.titleHelp": "Quelques mots affichés sous son nom.",
  "newbot.instructions": "Instructions",
  "newbot.role": "Rôle",
  "newbot.instructionsPlaceholder":
    "Vérifier les reçus, catégoriser les dépenses et préparer les rapports de remboursement.",
  "newbot.instructionsHelpHere":
    "Comment il doit travailler. Laisse vide et il aide pour tout.",
  "newbot.instructionsHelpOther":
    "Ajouté aux instructions propres de ton agent.",
  "newbot.whoCanSee": "Qui peut le voir",
  "newbot.whereRun": "Où ton membre va-t-il tourner ?",
  "newbot.runHere": "Le faire tourner ici",
  "newbot.runHereLine":
    "{product} le fait tourner pour toi. Rien à configurer, et il peut démarrer tout de suite.",
  "newbot.runHereOff":
    "Pas encore disponible. Un admin doit d'abord l'activer.",
  "newbot.orConnect": "ou connecter un membre que tu fais tourner toi-même",
  "newbot.whereReached": "Où peut-on le joindre ?",
  "newbot.address": "Adresse de l'agent",
  "newbot.addressHelp":
    "Tout agent qui parle AG-UI convient. {product} s'y connecte, il doit donc être joignable depuis le serveur de {product}.",
  "newbot.key": "Clé",
  "newbot.keyHelp":
    "Envoyée dans un en-tête {header} avec chaque requête, et stockée chiffrée.",
  "make.kind.design-system": "Système de design",
  "make.plain.design-system": "système de design",
  "make.starter.design-system": "Crée un système de design pour …",
  "make.kind.design": "Design",
  "make.plain.design": "design",
  "make.starter.design": "Crée un design pour …",
  "make.kind.dashboard": "Tableau de bord",
  "make.plain.dashboard": "tableau de bord",
  "make.starter.dashboard": "Crée un tableau de bord de …",
  "make.kind.slides": "Diapositives",
  "make.plain.slides": "diapositives",
  "make.starter.slides": "Crée une présentation sur …",
  "make.kind.doc": "Documents",
  "make.plain.doc": "documents",
  "make.starter.doc": "Rédige un document sur …",
  "make.kind.page": "Page web",
  "make.plain.page": "page web",
  "make.starter.page": "Crée une page web sur …",
  "make.all": "Tout",
  "make.byName": "Ce que {name} a créé pour toi.",
  "make.byBots": "Ce que tes membres ont créé pour toi.",
  "make.savedUpNext": "Enregistré dans Prochainement, sous Tâches.",
  "make.loadError":
    "Impossible de charger ce qui a été créé. Recharge la page.",
  "make.empty": "Rien de créé pour l'instant.",
  "make.emptyHelp":
    "Touche + pour choisir quoi créer. Ce que {name} crée apparaît ici.",
  "make.yourBot": "ton membre",
  "make.noneOfKind":
    "Aucun élément de type {kind} pour l'instant. Touche + pour en créer un.",
  "make.listAria": "Créé pour toi",
  "make.question": "Que doit créer {name} ?",
  "make.show": "Afficher",
  "make.making": "Création en cours : {kind}",
  "make.starting": "Démarrage…",
  "make.close": "Fermer",
  "make.whatToMake": "Quoi créer",
  "make.makeKind": "Créer : {kind}",
  "make.something": "Créer quelque chose",
  "upnext.yourBot": "Ton membre",
  "upnext.cancel": "Annuler",
  "upnext.cancelNamed": "Annuler {title}",
  "upnext.aria": "Prochainement",
  "upnext.comingUp": "À venir",
  "upnext.loadError": "Impossible de charger Prochainement. Recharge la page.",
  "upnext.noMatch": "Rien ne correspond à « {query} ».",
  "upnext.started": "Démarré. {name} s'en occupe.",
  "upnext.activityError":
    "Impossible de charger ce que {name} a prévu. Recharge la page.",
  "upnext.fromApp": "Depuis {app}",
  "upnext.aConnectedApp": "une application connectée",
  "upnext.youAsked": "Tu l'as demandé",
  "upnext.hideNamed": "Masquer {title}",
  "upnext.startNamed": "Démarrer {title}",
  "upnext.hide": "Masquer",
  "upnext.start": "Démarrer",
  "upnext.conversationsError":
    "Impossible de charger tes conversations. Recharge la page.",
  "upnext.plateTitle": "Qu'est-ce que je peux faire à ta place ?",
  "upnext.plateBody":
    "Je regarde dans ta messagerie et ton agenda ce dont je peux m'occuper.",
  "upnext.checks": "Ce qu'il vérifie",
  "upnext.looking": "Recherche…",
  "upnext.showMe": "Montre-moi",
  "upnext.nothingNew":
    "Rien de nouveau pour le moment. Je continue de vérifier.",
  "upnext.checkFailed": "Impossible de vérifier à l'instant. Réessaie.",
  "upnext.slow": "Ça prend du temps. Les nouvelles tâches apparaissent ici.",
  "upnext.suggestTitle": "Laisse {name} proposer des tâches",
  "upnext.suggestBody":
    "Il vérifie tes applications connectées toutes les heures et t'écrit quand quelque chose a besoin de toi. Il peut seulement lire.",
  "upnext.turnOn": "Activer",
  "memory.err.load": "Impossible de charger la mémoire",
  "memory.err.sources": "Impossible de charger les sources de mémoire",
  "memory.err.actions":
    "Impossible de charger les actions des applications connectées",
  "memory.err.create": "Impossible de retenir ce fait",
  "memory.err.update": "Impossible de mettre à jour la mémoire",
  "memory.err.delete": "Impossible d'oublier ce souvenir",
  "memory.err.addSource": "Impossible d'ajouter cette source",
  "memory.err.changeSource": "Impossible de modifier cette source",
  "memory.fact.button": "Retenir un fait",
  "memory.fact.help": "Tous tes membres le sauront.",
  "memory.fact.label": "Quelque chose que tu veux que tes membres sachent",
  "memory.fact.placeholder": "Je préfère les réunions le matin.",
  "memory.fact.cancel": "Annuler",
  "memory.fact.remember": "Retenir",
  "memory.list.title": "Tes souvenirs",
  "memory.list.yourBot": "ton membre",
  "memory.list.empty":
    "Aucun souvenir pour l'instant. Ajoutes-en un avec Retenir un fait.",
  "memory.list.inIntelligence": "Conservé dans Intelligence",
  "memory.list.off": "Désactivé",
  "memory.list.formedBy": "Formé par {name}",
  "memory.list.formedByReview": "Formé par {name} · à vérifier",
  "memory.list.importedReview": "Importé · à vérifier",
  "memory.list.reviewed": "Vérifié",
  "memory.list.fromSource": "Depuis {source}",
  "memory.list.aConversation": "une conversation",
  "memory.list.readAt": ", lu {when}",
  "memory.list.openRecord": "Ouvrir l'enregistrement",
  "memory.list.edit": "Modifier",
  "memory.list.confirm": "Confirmer",
  "memory.list.forget": "Oublier",
  "memory.list.useAria": "Utiliser ce souvenir : {text}",
  "memory.list.editTitle": "Modifier le souvenir",
  "memory.list.memory": "Souvenir",
  "memory.list.save": "Enregistrer",
  "routines.day.today": "Aujourd'hui",
  "routines.day.tomorrow": "Demain",
  "routines.untitled": "Routine",
  "routines.blk.done": "terminée",
  "routines.blk.failed": "échouée",
  "routines.blk.running": "en cours",
  "routines.blk.pending": "due, pas encore enregistrée",
  "routines.blk.missed": "manquée",
  "routines.blk.summary":
    "{count} exécutions le {day}, environ toutes les {minutes} minutes",
  "routines.blk.doneOf": "{done} sur {count} terminées",
  "routines.nextRun": "Prochaine exécution : {when} ({zone}).",
  "routines.nextRunHere":
    "{line} Dans ton fuseau horaire ({zone}), cela fait {when}.",
  "routines.err.runs": "Impossible de charger les exécutions de cette routine.",
  "routines.err.list": "Impossible de charger tes routines.",
  "routines.err.change": "Impossible de modifier cette routine.",
  "routines.err.start": "Impossible de démarrer cette routine.",
  "routines.err.calendar": "Impossible de charger tes prochaines exécutions.",
  "routines.err.history": "Impossible de charger l'historique des exécutions.",
  "proactive.err.settings":
    "Impossible de charger la recherche en arrière-plan",
  "proactive.err.suggestions": "Impossible de charger les suggestions",
  "proactive.err.suggestion": "Impossible de charger cette suggestion",
  "proactive.err.turnOn": "Impossible d'activer la recherche en arrière-plan",
  "proactive.err.change": "Impossible de modifier la recherche en arrière-plan",
  "proactive.err.run": "Impossible de démarrer la recherche en arrière-plan",
  "proactive.err.remove":
    "Impossible de supprimer la recherche en arrière-plan",
  "proactive.err.start": "Impossible de démarrer cette suggestion",
  "proactive.err.dismiss": "Impossible d'écarter cette suggestion",
  "demo.err.load": "Impossible de charger les démonstrations",
  "demo.err.start": "Impossible de démarrer l'enregistrement",
  "demo.err.stop": "Impossible d'arrêter l'enregistrement",
  "demo.err.draft": "Impossible de rédiger une compétence",
  "demo.err.publish":
    "La compétence a été enregistrée, mais sa démonstration n'a pas pu lui être liée",
  "demo.err.delete": "Impossible de supprimer la démonstration",
  "demo.err.schedule": "Impossible de planifier cette compétence",
  "resp.err.load": "Impossible de charger les responsabilités",
  "resp.err.runs": "Impossible de charger les exécutions de responsabilités",
  "resp.err.github": "Impossible de charger les sources d'événements GitHub",
  "resp.err.create": "Impossible de créer la responsabilité",
  "resp.err.update": "Impossible de mettre à jour la responsabilité",
  "resp.err.change": "Impossible de modifier la responsabilité",
  "resp.err.connectGithub": "Impossible de connecter les événements GitHub",
  "resp.err.disconnectGithub":
    "Impossible de déconnecter les événements GitHub",
  "resp.err.triggers": "Impossible de charger les déclencheurs",
  "resp.err.addTrigger": "Impossible d'ajouter le déclencheur",
  "resp.err.secretChange": "Impossible de modifier le secret du déclencheur",
  "resp.err.secretRead": "Impossible de lire le secret du déclencheur",
  "resp.err.removeTrigger": "Impossible de supprimer le déclencheur",
  "resp.err.changeTrigger": "Impossible de modifier le déclencheur",
  "claude.notConnected.title": "Claude n'est pas encore connecté",
  "claude.notConnected.body":
    "Tu te connectes sur la page propre à Claude ; FreeDuet ne voit jamais ton mot de passe. Exécute ceci une fois dans un terminal sur l'ordinateur où tourne FreeDuet, connecte-toi là-bas, puis appuie sur Vérifier à nouveau.",
  "claude.notInstalled.title":
    "Claude n'est pas encore installé sur cet ordinateur",
  "claude.notInstalled.body":
    "Reconstruis le service dans un terminal sur l'ordinateur où tourne FreeDuet, puis appuie sur Vérifier à nouveau.",
  "claude.outcome.connected": "Claude est connecté. Renvoie ton message.",
  "claude.outcome.notConnected": "FreeDuet ne voit pas encore la connexion.",
  "claude.outcome.notInstalled":
    "Claude n'est toujours pas installé sur cet ordinateur.",
  "claude.outcome.waiting":
    "FreeDuet n'a pas encore pu le déterminer. Réessaie dans un instant.",
  "claude.outcome.elsewhere":
    "La connexion de Claude se fait sur l'ordinateur où tourne FreeDuet.",
  "claude.outcome.hosted": "Ce FreeDuet ne connecte pas d'abonnement Claude.",
  "claude.outcome.noEngine": "Le moteur de FreeDuet ne tourne pas.",
  "claude.aria": "Connecter ton abonnement Claude",
  "claude.checking": "Vérification",
  "claude.checkAgain": "Vérifier à nouveau",
  "claude.sendAgain": "Renvoyer mon message",
  "claude.copied": "Copié",
  "claude.copy": "Copier la commande",
  // onboarding-end
  // working-start (D188)
  "working.region": "Au travail en ce moment",
  "working.nobody": "Au travail en ce moment : personne",
  "working.ownTurn": "vous répond",
  "working.for": "travaille depuis {duration}",
  "working.underMinute": "moins d'une minute",
  "working.minutes": { one: "{count} min", other: "{count} min" },
  "working.hours": { one: "{count} h", other: "{count} h" },
  "working.hoursMinutes": "{hours} h {minutes} min",
  "working.seconds": "{seconds} s",
  "working.signAgo": "dernier signe de vie il y a {duration}",
  "working.justStarted": "vient de démarrer",
  "working.lastStep": "dernière étape : {step}",
  "working.queued": "attend de démarrer",
  "working.waiting": "t'attend",
  "working.stuck": "bloqué : aucun signe de vie depuis {duration}",
  "working.didNotFinish": "n'a pas terminé",
  "working.done": "terminé",
  "working.tryAgain": "Réessayer",
  "working.ringWaiting": "{name} attend un collègue : {minutes} min",
  "working.ringStuck":
    "{name} attend un collègue et semble bloqué : {minutes} min",
  "working.step.writing": "écrit un fichier",
  "working.step.reading": "lit des fichiers",
  "working.step.command": "exécute une commande",
  "working.step.readPage": "lit une page",
  "working.step.usePage": "utilise une page",
  "working.step.searching": "cherche",
  "working.step.mail": "travaille sur des e-mails",
  "working.step.calendar": "consulte l'agenda",
  "working.step.asking": "demande à un collègue",
  "working.step.notes": "utilise ses notes",
  "working.step.picture": "travaille sur une image",
  "working.step.video": "travaille sur une vidéo",
  "working.step.working": "travaille",
  "working.checking": "Vérification de qui travaille…",
  "working.cantTell": "Impossible de savoir qui travaille en ce moment",
  "working.ringElsewhere":
    "{name} attend un collègue (peut-être depuis une autre conversation) : {minutes} min",
  // working-end
  // files-start
  "files.preview": "Aperçu",
  "files.previewClose": "Fermer l'aperçu",
  "files.previewLoading": "Préparation de l'aperçu…",
  "files.previewError": "Impossible d'afficher l'aperçu de ce fichier.",
  "files.previewTooBig": "Trop volumineux pour l'aperçu, télécharge-le.",
  "files.previewOtherFiles":
    "Cette page utilise d'autres fichiers : télécharge le zip.",
  "files.previewTextCut":
    "Seul le début est affiché. Télécharge le fichier pour tout lire.",
  "files.previewFrame": "Aperçu de {name}",
  "files.previewNote":
    "Affiché dans une boîte fermée qui ne peut pas lire cette app. Une page peut tout de même envoyer des données à l'extérieur : n'écris jamais de mot de passe ni de données personnelles dans un aperçu.",
  "files.zip": "Tout télécharger (zip)",
  "files.zipping": "Préparation du zip…",
  "files.zipError": "Impossible de créer le zip.",
  "files.title": "Fichiers",
  "files.lead":
    "Le travail terminé que {name} a enregistré dans son dossier out. Ici, tu peux seulement le lire et le télécharger.",
  "files.rowDescription":
    "Le travail terminé que {name} a enregistré, avec un Télécharger pour chaque fichier",
  "files.empty":
    "Rien ici pour l'instant. Le travail terminé apparaît ici quand {name} l'enregistre dans son dossier out.",
  "files.refresh": "Actualiser",
  "files.refreshing": "Actualisation…",
  "files.download": "Télécharger",
  "files.downloading": "Téléchargement…",
  "files.loading": "Chargement des fichiers…",
  "files.loadError": "Impossible de charger les fichiers.",
  "files.downloadError": "Impossible de télécharger ce fichier.",
  "files.more":
    "D'autres fichiers ne sont pas affichés. Seuls les {count} premiers sont listés.",
  "files.size": "Taille {size}",
  "files.modified": "Modifié {when}",
  "files.purpose":
    "Lecture seule : le travail terminé que ce collègue a enregistré.",
  "files.allLabel": "Fichiers",
  "files.allDetail": "Le travail terminé de tous les membres au même endroit.",
  "files.allPurpose":
    "Lecture seule : le travail terminé de tous vos membres, au même endroit.",
  "files.allEmpty": "Aucun travail terminé pour l'instant",
  "files.allOff":
    "{name} : aucun ordinateur n'est allumé pour l'instant, donc rien à afficher.",
  // files-end
  // mirror-start
  "mirror.title": "Tu regardes {name}",
  "mirror.purpose":
    "Lecture seule. Regarder n'envoie rien à {name} : aucun message, aucune exécution, aucune approbation.",
  "mirror.watch": "Regarder",
  "mirror.watchLabel": "Regarder le travail de {name}",
  "mirror.close": "Fermer",
  "mirror.task": "La tâche",
  "mirror.steps": "Ce que {name} a fait jusqu'ici",
  "mirror.noSteps":
    "Aucune étape à afficher pour l'instant. Elles apparaissent ici au fur et à mesure que {name} travaille.",
  "mirror.more": "Les étapes plus anciennes ne sont pas affichées.",
  "mirror.said": "{name} a dit",
  "mirror.usedTool": "{step} ({tool})",
  "mirror.state.queued": "En attente de démarrage",
  "mirror.state.working": "En cours",
  "mirror.state.waiting": "En attente de toi",
  "mirror.state.stuck": "Bloqué : aucun signe d'activité",
  "dot.idle": "Inactif",
  "mirror.state.done": "Terminé",
  "mirror.state.didNotFinish": "Non terminé",
  "mirror.why": "Raison : {reason}.",
  "mirror.screen": "Écran de {name}",
  "mirror.noScreen": "Aucun écran à afficher pour le moment.",
  "mirror.loading": "Chargement…",
  "mirror.loadError":
    "Impossible de charger cette vue. La tâche est peut-être terminée.",
  "mirror.ended": "Cette tâche est terminée.",
  "mirror.chatLine": "Travail en cours sur une tâche pour {asker} :",
  "whiteboard.title": "Tableau blanc",
  "whiteboard.understand":
    "Ce qui est demandé, et ce que « terminé » veut dire",
  "whiteboard.plan": "Plan",
  "whiteboard.parts": "Parties",
  "whiteboard.join": "Assemblage",
  "whiteboard.retest": "Retester",
  "whiteboard.deliver": "Livraison et preuves",
  "whiteboard.state.todo": "À faire",
  "whiteboard.state.doing": "En cours",
  "whiteboard.state.tested": "Testé",
  "whiteboard.state.failed": "Échoué",
  "whiteboard.progress": "plan : {tested} sur {total} parties testées",
  // mirror-end
  // engines-list-start
  "engines.list.label": "Moteurs de chaque membre",
  "engines.list.settingsLabel": "Réglages de {name}",
  "engines.list.ownBadge": "Ton ordre",
  "engines.list.apiBadge": "API Anthropic activée",
  "engines.list.hint":
    "Chaque membre et ses moteurs, dans l'ordre où ils sont essayés. Ouvre un membre pour son modèle et ce qui se passe quand un moteur est épuisé.",
  "engines.list.chainAria": "Moteurs de {name}, dans l'ordre",
  "engines.list.applyTo": "Appliquer à…",
  "engines.list.applyToLabel": "Appliquer l'ordre de {name} aux autres membres",
  "engines.list.bulk": "Ordre recommandé pour tous",
  "engines.list.bulkAsk":
    "Remettre chaque membre sur l'ordre recommandé, avec tes connexions en premier ? Les ordres que tu as réglés à la main seront remplacés.",
  "engines.list.bulkConfirm": "Oui, l'utiliser pour tous",
  "engines.list.bulkDone": "{count} membres sont revenus à l'ordre recommandé.",
  "engines.list.bulkNothing": "Chaque membre est déjà sur l'ordre recommandé.",
  "engines.list.bulkPartial": "{count} modifiés, {failed} en échec : {names}.",
  "engines.apply.title": "Appliquer l'ordre de {name} à",
  "engines.apply.note":
    "Chaque membre garde ses propres moteurs : un moteur qu'il n'a pas est ignoré, et un moteur que lui seul a reste à la fin.",
  "engines.apply.all": "Tous les autres membres",
  "engines.apply.tickLabel": "Appliquer à {name}",
  "engines.apply.go": "Appliquer",
  "engines.apply.confirmFor": "Ta confirmation est nécessaire : {names}",
  "engines.apply.done": "{count} membres modifiés.",
  "engines.apply.nothing": "Rien à changer : ils ont déjà cet ordre.",
  "engines.apply.partial": "{count} modifiés, {failed} en échec : {names}.",
  // engines-list-end
  // member-word-rest (D211): app strings that still said Bot
  "member.skill.instructionsHint":
    "Ce qui est dit au membre quand tu utilises la commande. Écris-le comme des instructions pour le membre.",
  "member.skill.listTitle": "Membres",
  "member.skill.noneOwned": "Tu n'as pas encore de membre à toi.",
  "member.skill.pickSentence":
    "Les membres que tu choisis ici proposent {skill} quand tu tapes {slash}.",
  "member.skill.typeSentence":
    "Tape {slash} et le nom d'une compétence pour donner cette instruction à un membre. Toi seul vois les tiennes, et elles fonctionnent sur les membres que tu possèdes.",
  "member.skill.keepIt": "Les membres qui l'ont la gardent.",
  "member.skill.namingNoAccess":
    "Nommer un outil ne donne pas l'accès. Un membre ne peut les utiliser que s'il les a déjà.",
  "member.skill.putOn": "Donne-la à un membre",
  "member.skill.badDraft":
    "Le brouillon du membre n'était pas une compétence valide. Rien n'a été enregistré et le membre sait quoi corriger.",
  "member.skill.onlyYou":
    "Toi seul la vois, et elle fonctionne sur les membres que tu possèdes.",
  "member.skill.researchTitle":
    "{ref} : utilise l'app de recherche que le membre a",
  "member.skill.loadsTools":
    "Utiliser cette compétence charge ces outils pour cette réponse. Elle ne donne pas l'accès. Un membre ne peut utiliser que les outils qu'il a déjà.",
  "member.skill.workspaceDesc":
    "Un admin les écrit pour tout le monde et choisit quels membres les utilisent.",
  "member.handoff.desc":
    "Les membres que celui-ci peut appeler à l'aide. Cela ne change pas qui peut lui demander. Leurs réponses reviennent dans la même conversation, sous leur nom.",
  "member.handoff.title": "Membres qu'il peut appeler",
  "member.handoff.off":
    "Le passage de travail entre membres est désactivé. Ces réglages sont conservés et s'appliquent de nouveau quand un admin le réactive.",
  "member.handoff.notGrantable":
    "Ce membre ne peut pas passer de travail à d'autres membres. Les autres membres peuvent toujours lui en passer.",
  "member.handoff.none":
    "Pas encore d'autres membres. Quand il y en aura, tu pourras laisser ce membre les appeler ici.",
  "member.handoff.hidden": "{title} · masqué de ta liste de membres",
  "member.handoff.letAsk": "Laisser ce membre appeler {name}",
  "member.handoff.adminDecides":
    "Un admin décide quels membres celui-ci peut appeler.",
  "member.key.has":
    "Ce membre a une clé, il peut donc utiliser ses outils. Si tu en crées une nouvelle, l'ancienne cesse de fonctionner tout de suite.",
  "member.key.none":
    "Ce membre n'a pas encore de clé. Il peut parler mais ne peut pas utiliser d'outils. Génère une clé et ajoute-la à la configuration de ton agent.",
  "member.title.freeduet": "Bras droit",
  "member.title.creator": "Création",
  "member.title.inbox": "Courrier",
  "member.title.counsel": "Juridique",
  "member.title.bookkeeper": "Comptabilité",
  "member.title.concierge": "Conciergerie",
  "member.title.writer": "Rédaction",
  "member.title.fixer": "Réparations",
  "member.title.chef": "Cuisine",
  "member.title.reviewer": "Révision",
  "member.title.marketer": "Marketing",
  "member.title.video": "Vidéo",
  "member.title.trainer": "Entraînement de modèles",
  "member.title.webdev": "Développement web",
  "member.title.gamedev": "Développement de jeux et d'applis",
  "member.title.designer": "Graphisme",
  "member.title.markets": "Marchés",
  "member.title.teacher": "Enseignante",
  "member.owner.yours": "à toi",
  "member.owner.builtIn": "intégré à {product}",
  "member.owner.other": "à quelqu'un d'autre",
  "member.proposed.done": "Fait",
  "member.proposed.waiting": "En attente de toi",
  "member.proposed.badgeNotCreated": "Non créé",
  "member.proposed.nothingUntil":
    "Rien n'est créé tant que tu n'appuies pas sur {button}.",
  "member.proposed.createIt": "Créer",
  "member.proposed.creating": "Création…",
  "member.proposed.dontCreate": "Ne pas créer",
  "member.proposed.labelName": "Nom",
  "member.proposed.labelJob": "Rôle",
  "member.proposed.labelSkills": "Compétences",
  "member.proposed.none": "Aucune",
  "member.proposed.instructions":
    "Ses instructions. Il les suit à chaque réponse.",
  "member.proposed.startsPrivate":
    "Il démarre en privé, sans applis. On ajoute les applis ensuite, sur sa page.",
  "member.proposed.titleNew": "Créer {name}",
  "member.proposed.titleAgain": "Créer {name} de nouveau",
  "member.proposed.writing": "Rédaction du membre…",
  "member.proposed.notCreated": "Le membre n'a pas été créé.",
  "member.proposed.clash":
    "Il y a déjà un {title}, et il est {owner}. Deux membres avec le même nom sont difficiles à distinguer.",
  "member.proposed.newOne": "un nouveau membre",
  "member.proposed.open": "Ouvrir {name}",
  "member.proposed.theMember": "le membre",
  "member.proposed.create": "Créer un membre",
  "member.proposed.cantCreate":
    "Ce membre n'a pas pu être créé tel qu'il est écrit. Il est en cours de réécriture.",
  "member.profile.loadError": "Impossible de charger ce membre.",
  "member.connect.ready":
    "{title} est connectée. Redemande et le membre pourra l'utiliser.",
  "member.voice.speaker": "Membre",
  "member.group.everyAnswers":
    "Chaque membre répond à tour de rôle ; commence par @Nom pour n'en interroger qu'un.",
  "member.group.goneName": "Un membre qui n'est plus là",
  "member.group.another": "un autre membre",
  "member.group.noAnswer": "Ce membre n'a pas pu répondre.",
  "member.group.peopleNote":
    "Tout le monde ici voit toute la conversation. Chaque membre présent leur répond.",
  "member.appAccess.ready":
    "{name} est prêt maintenant. Redemande et le membre pourra l'utiliser.",
  "member.chat.turnStarted":
    "Le membre n'a pas pu continuer parce qu'un autre tour a commencé. Vérifie ce qu'il a déjà fait avant de réessayer.",
  "member.chat.stillWorking":
    "Ce membre est encore en train de travailler. Attends, ou arrête-le d'abord.",
  "member.chat.deleted":
    "Ce membre a été supprimé. Tu peux encore lire cette conversation, mais le membre ne peut pas répondre.",
  "member.composer.truncates":
    "Le membre ne lit que les 120 000 premiers caractères de ce fichier.",
  "member.composer.triggerLabel": "Membre",
  "member.composer.triggerEmpty": "Aucun membre dans cette conversation",
  "member.recipient.choose": "Choisis un membre",
  "member.recipient.choosePlaceholder": "Choisis un membre…",
  "member.recipient.noMatch": "Aucun membre de ce nom.",
  "member.consent.once": "Autorisé une fois. Demande au membre de réessayer.",
  "member.consent.always":
    "Toujours autorisé pour ce membre. Demande-lui de réessayer.",
  "member.consent.alwaysThis": "Toujours autoriser pour ce membre",
  "member.tasks.loadError":
    "Impossible de charger tes membres. Recharge la page.",
  "member.capabilities.purpose":
    "Ce que tes membres savent faire, et ce qu'ils retiennent de toi.",
  "member.task.yourMember": "ton membre",
  "member.question.reply": "Répondre à {name}",
  "member.question.theMember": "le membre",
  "member.gallery.puttingTogether": "Le membre prépare les questions.",
  "member.gallery.invalidReturned":
    "Le formulaire avait des questions invalides. Le membre peut envoyer un formulaire corrigé.",
  "member.gallery.returnTo": "Retourner au membre",
  "member.gallery.shared":
    "Les champs marqués * sont obligatoires. Tes réponses seront partagées avec le membre.",
  "member.gallery.waiting": "En attente du membre…",
  "member.gallery.activityTitle": "Activité des membres",
  "member.gallery.activityNone":
    "Aucun membre n'a rien fait ces {days} derniers jours.",
  "member.gallery.noComponents":
    "Ce membre ne peut pas encore utiliser de composants. Il répond par du texte.",
  "member.gallery.showsRecords":
    "Affiche les propres registres de {product}. Il n'y a rien à afficher tant qu'un membre ne le demande pas.",
  "member.roster.empty":
    "Lance une conversation avec un membre et elle apparaîtra ici.",
  "member.demo.approval":
    "Exemple : le membre demande avant d'envoyer un e-mail, avec Refuser et Autoriser une fois",
  "member.apps.noticeSave":
    "En enregistrant, tous ceux qui peuvent utiliser ce membre pourront aussi utiliser le compte {title} partagé.",
  "member.apps.noticeNoUse":
    "Ce membre ne peut pas utiliser le compte {title} partagé tant qu'un admin n'a pas approuvé qui peut utiliser le membre.",
  "member.apps.wants":
    "Prêt à l'emploi, mais ce membre n'a pas reçu tout ce dont ses compétences ont besoin : {list}. Seul un admin peut le lui donner.",
  "member.apps.owners":
    "Prêt à l'emploi. Ce membre utilise le compte {name} de son propriétaire.",
  "member.apps.reconnectOwner":
    "Ce membre utilise le compte {name} de son propriétaire, qui doit être reconnecté. Seul le propriétaire du membre peut le reconnecter.",
  "member.apps.notApproved":
    "Ce membre touche plus de personnes que ce qu'un admin a approuvé pour le compte {name} de ton organisation. Seul un admin peut l'approuver.",
  "member.apps.notGranted":
    "Ce membre n'a pas reçu {name}. Seul un admin peut le lui donner.",
  "member.route.loadRoster":
    "Impossible de charger tes membres. Recharge la page.",
  "member.route.notAvailable":
    "Ce membre n'est pas disponible pour toi. Il est peut-être non publié ou non partagé avec toi.",
  "member.route.loadOne": "Impossible de charger ce membre. Recharge la page.",
  "member.route.addPlaceholder": "Ajouter un membre…",
  "member.route.choosePlaceholder": "Choisis un membre…",
  "member.route.noneFound": "Aucun membre trouvé.",
  "member.route.loadThis": "Impossible de charger ce membre.",
  "member.route.loadThisReload":
    "Impossible de charger ce membre. Recharge la page.",
  "member.route.noneCalled": "Il n'y a aucun membre appelé « {name} ».",
  "member.route.noneYet": "Il n'y a pas encore de membres.",
  "member.route.earlierFailed":
    "Impossible de charger les messages précédents. Le membre répond sans eux.",
  "member.start.picks": "{product} choisit le bon membre. Tape",
  "member.start.toChoose": "pour en choisir un.",
  "member.start.loadFailed":
    "Impossible de charger tes membres, il n'y a donc personne à qui l'envoyer. Recharge la page.",
  "member.start.explore": "Découvre les membres",
  "member.start.sharedFailed":
    "Impossible de charger les membres partagés avec toi.",
  "member.start.nobody": "Personne n'a encore partagé de membre avec toi.",
  "member.route.routines":
    "Ce qu'un membre fait selon un horaire, sans qu'on le lui demande à chaque fois. Créées et modifiées en parlant à un membre : cette page montre seulement ce qui est en place et te laisse en arrêter une.",
  "member.route.memory":
    "Ce que tes membres savent de toi. Les faits que tu ajoutes arrivent à chaque membre. Ce qu'un membre apprend seul reste avec ce membre.",
  "member.route.settings": "Réglages du membre",
  "member.route.signIn":
    "Ton membre doit se connecter pour continuer. Ce que tu tapes ici va dans son navigateur, pas dans la conversation.",
  "member.route.galleryDesc":
    "Ce qu'un membre peut dessiner dans une conversation. Un admin choisit lesquels chaque membre peut utiliser.",
  "member.pw.byHand":
    "Ouvre le navigateur du membre et connecte-toi toi-même. Choisis ensuite Je me suis connecté et le membre continue.",
  "member.pw.openBrowser": "Ouvrir le navigateur du membre",
  "member.pw.goesIn":
    "Cela va dans le navigateur du membre, pas dans la conversation. La saisie se fait sur l'ordinateur du membre : n'entre que des identifiants que tu acceptes de lui confier.",
  "member.about.team":
    "Une équipe gratuite et open source de membres. Elle fonctionne avec les offres d'IA que tu as déjà.",
  "member.lib.reachComputer":
    "Impossible d'atteindre l'ordinateur du membre. Réessaie.",
  "member.lib.loadRoster": "Impossible de charger tes membres.",
  "member.lib.loadThis": "Impossible de charger ce membre.",
  "member.lib.loadHandoff":
    "Impossible de charger les membres que celui-ci peut appeler",
  "member.lib.separately":
    "Quels membres peuvent appeler une action se règle toujours à part, et approuver ne le change pas.",
  "member.lib.cantChange": "Impossible de modifier ce membre.",
  "member.lib.loadApps": "Impossible de charger les apps de ce membre.",
  "member.lib.loadSharedApps":
    "Impossible de charger les apps partagées de ce membre.",
  "member.lib.publishFailed": "Le membre n'a pas pu être publié.",
  "member.lib.unpublishFailed": "Le membre n'a pas pu être dépublié.",
  "member.lib.loadComponents":
    "Les composants de ce membre n'ont pas pu être chargés.",
  "member.lib.instructionsRequired":
    "Les instructions sont obligatoires. C'est ce que le membre suit.",
  "member.lib.saveFailed":
    "Impossible d'enregistrer cette modification du membre.",
  "member.lib.appsNotLoaded":
    "Les apps de ce membre n'ont pas pu être chargées.",
  "member.lib.appForNotLoaded":
    "Ce que {app} est pour ce membre n'a pas pu être chargé.",
  "member.lib.pick": "Impossible de choisir un membre.",
  "member.lib.reach": "Impossible de joindre le membre. Réessaie.",
  "member.lib.github":
    "Permet à {product} de te reconnaître sur GitHub, pour que les événements d'un dépôt puissent lancer le travail de tes membres.",
  "member.lib.orgAccount":
    "Le compte de ton organisation. Ici les membres agissent comme l'équipe.",
  "member.lib.opFailed": "L'opération sur le membre a échoué",
  "member.lib.resetFailed": "Impossible de réinitialiser ce membre",
  "member.lib.needsFailed":
    "Impossible de charger ce dont tes membres ont besoin",
  "member.lib.stateFailed": "Impossible de charger l'état de ce membre",
  "member.lib.activityFailed": "Impossible de charger l'activité de ce membre",
  "member.lib.askedAnother": "A appelé un autre membre",
  "member.lib.notAvailable":
    "{name} n'est pas disponible pour ce membre pour le moment. Un administrateur accorde les composants par membre.",
  "member.lib.notAvailableAll":
    "{name} n'est pas disponible pour ce membre pour le moment. Un administrateur accorde les composants par membre et peut en dépublier un pour tous les membres à la fois.",
  "member.lib.stopped": "Le membre s'est arrêté sans dire pourquoi.",
  // td-start
  "nav.teamDashboard": "Tableau de bord de l'équipe",
  "td.title": "Tableau de bord de l'équipe",
  "td.purpose":
    "Calculé à partir des enregistrements de cette installation. Rien ici ne vient d'une autre installation, et rien n'en sort.",
  "td.period": "Période",
  "td.days": { one: "{count} jour", other: "{count} jours" },
  "td.loading": "Calcul du travail de l'équipe…",
  "td.loadError":
    "Impossible de lire le travail de l'équipe. Réessaie dans un instant.",
  "td.partial":
    "Cette période contient plus d'enregistrements qu'une seule lecture peut traiter : les plus anciens sont donc laissés de côté.",
  "td.kpis": "Chiffres clés",
  "td.k.handoffs": "Passations",
  "td.k.time": "Temps pour terminer",
  "td.k.median": "Médiane",
  "td.k.slow": "Les plus lentes (90e centile)",
  "td.k.approvals": "Approbations",
  "td.k.asked": "Demandées",
  "td.state.finished": "Terminé",
  "td.state.didNotFinish": "Non terminé",
  "td.state.open": "En cours",
  "td.dur.s": "{count} s",
  "td.dur.m": "{count} min",
  "td.dur.h": "{count} h",
  "td.dur.d": "{count} j",
  "td.members": "Travail par membre",
  "td.members.empty": "Aucune passation sur cette période pour l'instant.",
  "td.members.row": "{name} : {finished} terminées, {failed} non terminées",
  "td.donut": "Comment les approbations ont été traitées",
  "td.donut.empty": "Aucune approbation n'a été traitée sur cette période.",
  "td.donut.approved": "Approuvées",
  "td.donut.refused": "Refusées",
  "td.donut.expired": "Expirées",
  "td.donut.fullAccess": "Traitées par Full access",
  "td.tasks": "Tâches",
  "td.tasks.allMembers": "Tous les membres",
  "td.tasks.allStates": "Tous les états",
  "td.tasks.count": { one: "{count} tâche", other: "{count} tâches" },
  "td.tasks.empty": "Aucune tâche ne correspond à ces filtres.",
  "td.tasks.prev": "Précédent",
  "td.tasks.next": "Suivant",
  "td.tasks.page": "Page {page} sur {pages}",
  "td.col.member": "Membre",
  "td.col.task": "Tâche",
  "td.col.state": "État",
  "td.col.started": "Début",
  "td.col.duration": "Durée",
  "td.feed": "Ce qui s'est passé récemment",
  "td.feed.empty": "Rien ne s'est passé sur cette période.",
  "td.feed.handoffAsked": "On a demandé à {name} de faire une tâche",
  "td.feed.handoffFinished": "{name} a terminé une tâche",
  "td.feed.handoffStuck": "{name} a rencontré un problème avec une tâche",
  "td.feed.approvalAsked": "Une carte a été ouverte pour {name}",
  "td.feed.approvalAnswered": "Tu as répondu à une carte de {name}",
  "td.evals": "Évaluations de comportement",
  "td.evals.none":
    "Aucune évaluation n'a encore été lancée sur cette installation.",
  "td.evals.notVisible":
    "Ce serveur ne voit pas le dossier où l'outil d'évaluation écrit ses rapports (une installation en conteneur ne l'embarque pas).",
  "td.evals.run": "Exécution du {date}, résultat : {status}",
  "td.evals.safety": "Sécurité",
  "td.evals.thresholds":
    "Requis : {member} % pour chaque membre, {safety} % pour les cas de sécurité.",
  // td-end
  // d227-start
  "tbc.button": "Reprendre le contrôle",
  "tbc.hint":
    "Arrête tout de suite le travail de tous les membres pour vous. Rien n'est supprimé.",
  "tbc.confirm": "J'arrête tout le travail des membres ?",
  "tbc.confirm.detail":
    "Le travail en cours est annulé, les transmissions en attente ne démarrent pas et vos routines attendent que vous repreniez. Rien n'est supprimé et l'ordinateur d'aucun membre n'est réinitialisé.",
  "tbc.confirm.yes": "Tout arrêter",
  "tbc.confirm.no": "Annuler",
  "tbc.working": "J'arrête…",
  "tbc.result": {
    one: "{count} travail arrêté",
    other: "{count} travaux arrêtés",
  },
  "tbc.result.none":
    "Rien n'était en cours. Les membres restent en pause jusqu'à ce que vous repreniez.",
  "tbc.paused": "Le travail des membres est en pause.",
  "tbc.resume": "Reprendre",
  "tbc.resuming": "Je reprends…",
  "tbc.resumed": "Travail repris.",
  "tbc.error": "Impossible de le faire. Réessayez dans un instant.",
  "td.track": "Bilan par membre",
  "td.track.note":
    "Réussis : transmissions terminées et actions que vous avez approuvées. Échoués ou refusés : transmissions non terminées et actions que vous avez refusées. Une vérification de Vera n'est pas enregistrée comme donnée, elle n'est donc pas comptée. Information seulement : cela ne change jamais ce qui demande votre approbation.",
  "td.track.empty":
    "Aucune livraison ni décision sur cette période pour l'instant.",
  "td.track.passed": "Réussis",
  "td.track.failed": "Échoués ou refusés",
  "td.track.detail":
    "Terminés {finished} · approuvées {approved} · non terminés {didNotFinish} · refusées {refused}",
  "td.track.eval": "Test {passed} sur {total}",
  "td.track.row": "{name} : {passed} réussis, {failed} échoués ou refusés",
  // d227-end
  "home.progress": "Suivi",
  "home.dashboard":
    "Ton équipe en un coup d'œil : ce qui t'attend, les tokens du jour et les moteurs.",
  "home.teamDashboard":
    "Le travail de l'équipe compté : transmissions, approbations, temps pour finir et évaluations.",
  "member.consent.wants":
    "Ce membre veut utiliser ton propre compte {server}. Choisis Allow once, Always allow ou Skip, puis redemande.",
  "member.consent.allowAll": "Toujours autoriser pour tous les membres",
  "member.consent.allowedAll":
    "Toujours autorisé pour chaque membre. Demande-lui de réessayer.",
  "org.members": "Membres",
  "home.automatic": "Accès complet pour tous les membres d'un coup.",
  // d250-end
  // d260-start
  "msg.today": "Aujourd'hui",
  "msg.yesterday": "Hier",
  "msg.copy": "Copier",
  "msg.copied": "Copié",
  "msg.save": "Enregistrer",
  "msg.saved": "Enregistré",
  "msg.more": "Autres actions pour ce message",
  "msg.saveFailed": "Impossible de l'enregistrer. Réessayez.",
  "msg.you": "Vous",
  "msg.copyConversation": "Copier la conversation",
  "saved.title": "Enregistrés",
  "saved.lead":
    "Les messages enregistrés. Vous seul les voyez, et aucun membre ne lit cette page.",
  "saved.empty":
    "Rien d'enregistré pour l'instant. Appuyez sur Enregistrer sous un message pour le garder ici.",
  "saved.open": "Ouvrir",
  "saved.remove": "Retirer",
  "saved.cut": "Seul le début de ce message est conservé.",
  "saved.error": "Impossible de lire les messages enregistrés.",
  "saved.removeFailed": "Impossible de le retirer. Réessayez.",
  "saved.loading": "Chargement…",
  "saved.from": "{name}, {date}",
  // d260-end
  // d267-start
  "notebook.title": "Carnet de notes",
  "notebook.lead":
    "Après chaque tâche terminée, {name} écrit une note courte. Avant la tâche suivante, {name} lit la note la plus récente et les deux qui correspondent le mieux à la tâche. FreeDuet garde une copie des notes sur ton serveur. Tu peux lire les notes ici et les supprimer. Supprimer une note enlève la note et sa copie. Une note n'est jamais une règle. Si Iris a cité des mots d'une note en rédigeant une compétence, ces mots restent dans cette conversation.",
  "notebook.empty":
    "Aucune note pour l'instant. {name} en écrit une après chaque tâche terminée.",
  "notebook.loading": "Chargement des notes…",
  "notebook.loadError": "Impossible de charger le carnet.",
  "notebook.worked": "Ce qui a marché : {text}",
  "notebook.corrected": "Ce que tu as corrigé : {text}",
  "notebook.delete": "Supprimer",
  "notebook.deleteAll": "Tout supprimer",
  "notebook.confirmAll": "Oui, tout supprimer",
  "notebook.cancel": "Annuler",
  "notebook.deleteError": "Impossible de supprimer les notes.",
  "notebook.dropped": "Idées écartées : {text}",
  "notebook.reviewsTitle": "Bilans hebdomadaires",
  "notebook.reviewsLead":
    "Une fois par semaine, {name} fait le point sur les idées qu’il a écartées. Tu peux les lire et les supprimer.",
  "oldNotes.title": "Anciennes notes qui peuvent contenir un mot de passe",
  "oldNotes.lead":
    "Une note du carnet d'un membre peut encore contenir un mot de passe, surtout si elle a été écrite avant le changement du filtre des mots de passe. Ici, on cherche les notes qui peuvent en contenir un, et tu décides pour chacune. Rien n'est supprimé si tu n'appuies pas sur Supprimer.",
  "oldNotes.check": "Vérifier les notes",
  "oldNotes.checking": "Vérification de {name} ({n} sur {total})…",
  "oldNotes.count": "Notes qui peuvent contenir un mot de passe : {count}.",
  "oldNotes.none": "La vérification n'a trouvé aucune note à montrer.",
  "oldNotes.limits":
    "La vérification n'est pas une preuve : un mot de passe peut être écrit d'une façon qu'elle ne voit pas.",
  "oldNotes.removes":
    "Supprimer écrase le texte de la note dans les fichiers du membre et retire la copie du serveur. Les citations dans les compétences apprises sont retirées, et une compétence tirée de cette note qui attend encore ta réponse est annulée.",
  "oldNotes.stays":
    "Cela ne retire pas : la mémoire, les conversations et les journaux de tâches où la note a été écrite ou lue, le texte d'une compétence apprise déjà rédigée, les leçons, les bilans hebdomadaires qui la répètent, le journal d'activité, les copies faites dans les fichiers d'un membre, les sauvegardes, les exports, ni ce qui a déjà été envoyé à un fournisseur d'IA.",
  "oldNotes.review": "Bilan hebdomadaire",
  "oldNotes.show": "Afficher le texte enregistré",
  "oldNotes.hide": "Masquer le texte enregistré",
  "oldNotes.inFile": "Dans le fichier du membre",
  "oldNotes.inServer": "Dans la copie du serveur",
  "oldNotes.keep": "Garder",
  "oldNotes.deleteAll": "Supprimer toutes les notes affichées",
  "oldNotes.confirm":
    "Supprimer toutes les notes affichées ({count}) ? C'est définitif.",
  "oldNotes.confirmYes": "Oui, les supprimer",
  "oldNotes.unreadable":
    "Fichiers de notes illisibles : {count}. Leur contenu n'est pas affiché.",
  "oldNotes.unreached":
    "Non vérifiés, car leurs fichiers n'ont pas pu être listés : {names}.",
  "oldNotes.partial":
    "Tous les fichiers n'ont pas pu être listés pour : {names}.",
  "oldNotes.kept":
    "Notes que tu as choisi de garder, non affichées ici : {count}.",
  "oldNotes.failed": "Non supprimées : {count}. Vérifie à nouveau.",
  "oldNotes.changed":
    "Modifiées depuis leur affichage et laissées : {count}. Vérifie à nouveau.",
  "oldNotes.error": "Impossible de vérifier les notes.",
  "oldNotes.actionError": "Ça n'a pas marché. Vérifie à nouveau.",
  "oldNotes.busy":
    "Une vérification des notes est déjà en cours. Réessaie dans un instant.",
  "oldNotes.unsure":
    "Pas de réponse pour : {count}. Elles ont peut-être été supprimées, ou pas. Vérifie à nouveau.",
  // d267-end
  // D274-settings-start
  "about.title": "À propos",
  "about.builtOn": "Basé sur",
  "about.builtOnText":
    "OpenDuet et OpenBot, de CopilotKit, sous licence MIT. Merci à leurs auteurs.",
  "about.independent": "Projet indépendant",
  "about.independentText":
    "FreeDuet n'est pas affilié à Anthropic, OpenAI, Google, xAI, Z.ai ni CopilotKit.",
  "about.thisBuild": "Cette version",
  "build.unreadable": "Impossible de lire la version.",
  "build.unknownVersion": "version inconnue",
  "handoff.filesUnreadable": "Impossible de lire les fichiers.",
  "handoff.answersUnreadable": "Impossible de lire la réponse du collègue.",
  "light.backToSettings": "← Réglages",
  "settingsNav.back": "Retour au chat",
  "light.whereYouAre": "Tu es ici",
  "member.added.undo": "Annuler",
  "member.added.undoing": "Annulation…",
  "member.added.details": "Détails",
  "member.added.name": "Nom",
  "member.added.job": "Rôle",
  "member.added.skills": "Compétences",
  "member.added.none": "Aucune",
  "member.added.undoneLine": "{name} a été ajouté, puis retiré. Annulé.",
  "member.added.addedLine": "{name} a été ajouté à ton équipe.",
  "member.added.label": "{name} ajouté",
  "member.added.undoWithSkills":
    "Retire {name} et les compétences qui lui ont été données. Cela ne fonctionne que pendant sept jours, et seulement tant que {name} n'a pas été utilisé, partagé ni modifié.",
  "member.added.undoOnly":
    "Retire {name}. Cela ne fonctionne que pendant sept jours, et seulement tant que {name} n'a pas été utilisé, partagé ni modifié.",
  "member.added.open": "Ouvrir {name}",
  "member.added.couldNotUndo":
    "Impossible d'annuler à l'instant. Réessaie dans un moment.",
  "settings.workspaceTools": "Outils de l'espace de travail",
  "settings.groupAutomation": "Automatisation",
  "settings.groupAccount": "Compte et accès",
  "settings.standingPlaceholder":
    "Nous sommes deux personnes, pas une équipe. Écris en anglais britannique, et n'appelle jamais notre produit une plateforme.",
  "settings.transportPush": "Push",
  "settings.transportSms": "SMS",
  "team.fileUnprepared": "Impossible de préparer le fichier de l'équipe.",
  "team.download": "Télécharger le fichier de l'équipe",
  "team.preparing": "Préparation du fichier de l'équipe…",
  "team.saved": "{file} enregistré.",
  "voice.microphoneLevel": "Niveau du micro",
  "workCard.open": "Ouvrir",
  "workCard.why": "Pourquoi : {reason}.",
  "workCard.openLabel": "{line}. Ouvrir la conversation avec {name}.",
  "mirror.loadFallback": "Impossible de charger cette vue.",
  "bot.newChat": "Nouveau chat",
  "bot.askLead": "Demande-lui d'ouvrir une page et regarde-le travailler.",
  "skills.newSkill": "Nouvelle compétence",
  "skills.yourTitle": "Tes compétences",
  "skills.loadError":
    "Impossible de charger tes compétences. Recharge la page.",
  "skills.emptyLead":
    "Aucune compétence pour l'instant. Écris-en une avec « Nouvelle compétence ».",
  "skills.edit": "Modifier",
  "skills.deleteNamed": "Supprimer /{slug}",
  "skills.workspaceTitle": "Compétences de l'espace de travail",
  "group.fallbackName": "Groupe",
  "onboarding.example.research": "Analyste de recherche",
  "onboarding.example.data": "Analyste de données",
  "onboarding.example.support": "Service d'assistance",
  "start.heading": "Démarrer une conversation",
  "start.failed": "Impossible de démarrer la conversation. Réessaie.",
  "gallery.loadError":
    "Impossible de charger les composants. Recharge la page.",
  "gallery.noSuchTitle": "Composant introuvable",
  "gallery.noSuchLead": "Il n'existe aucun composant portant ce nom.",
  "gallery.removed": "Il a peut-être été supprimé ou dépublié.",
  "gallery.backToGallery": "Retour à la galerie",
  "gallery.details": "Détails",
  "gallery.kind": "Type",
  "gallery.calledAs": "Nom d'appel",
  "gallery.emptyTitle": "Rien n'est encore publié",
  "gallery.emptyLead":
    "Dès qu'un administrateur publie un composant, il apparaîtra ici.",
  "setup.lead": "Ce qui est prêt, et ce qui reste à configurer.",
  "setup.connectFailed":
    "Impossible de connecter ton Gmail et ton agenda. Réessaie.",
  "capabilities.tabSkills": "Compétences",
  "capabilities.tabMemory": "Mémoire",
  "preview.loadFailed": "Impossible de charger l'aperçu.",
  "preview.publishToSee": "Publie-le dans le Playground pour voir un aperçu.",
  "preview.publishedTitle":
    "Composant publié avec des arguments d'exemple enregistrés",
  "preview.onlyConversation":
    "Celui-ci ne s'affiche que dans une conversation.",
  "preview.publishedPlayground": "Publié dans le Playground.",
  "preview.cannotDraw": "Cette version ne peut pas afficher cela.",
  "computer.demo.inputsPlaceholder": "input_1 : factures du mois dernier",
  "detail.title": "Détails",
  "detail.close": "Fermer les détails",
  "selfHost.label": "Héberger {product} soi-même",
  "selfHost.lead": "Héberge {product} toi-même pour ton organisation.",
  "selfHost.talk": "Parler à un ingénieur",
  "selfHost.dismiss": "Masquer",
  "sidebar.hide": "Masquer la barre latérale",
  "sidebar.show": "Afficher la barre latérale",
  "memory.sourceExample": "Mes documents de projet",
  "triggers.kind.webhook": "Webhook",
  "suggestions.focusPlaceholder":
    "Tickets ouverts qui me sont assignés et questions qui attendent ma réponse",
  "signRequest.title": "Se connecter",
  "signRequest.titleFor": "Se connecter à {origin}",
  "fullaccess.loadError": "Impossible de charger tes réglages de Full access.",
  "fullaccess.saveOneError":
    "Impossible d'enregistrer ton réglage de Full access.",
  "fullaccess.saveAllError":
    "Impossible d'enregistrer tes réglages de Full access.",
  "plugin.title": "Plugin",
  // D274-settings-end
  // D274-duet-start
  "duet.kit.needsInput": "Attend ta réponse",
  "duet.kit.readyForReview": "Prêt à relire",
  "duet.kit.couldntFinish": "N'a pas pu finir",
  "duet.kit.seen": "Vu",
  "duet.channel.icon.checklist": "Liste",
  "duet.channel.icon.calendar": "Agenda",
  "duet.channel.icon.mail": "E-mail",
  "duet.channel.icon.money": "Argent",
  "duet.channel.icon.chart": "Graphique",
  "duet.channel.icon.globe": "Monde",
  "duet.channel.icon.place": "Lieu",
  "duet.channel.icon.home": "Maison",
  "duet.channel.icon.box": "Boîte",
  "duet.channel.icon.video": "Vidéo",
  "duet.channel.icon.folder": "Dossier",
  "duet.channel.icon.pencil": "Crayon",
  "duet.channel.icon.search": "Recherche",
  "duet.channel.icon.heart": "Cœur",
  "duet.channel.icon.people": "Personnes",
  "duet.channel.icon.briefcase": "Mallette",
  "duet.channel.icon.book": "Livre",
  "duet.channel.icon.plane": "Avion",
  "duet.channel.icon.car": "Voiture",
  "duet.channel.icon.food": "Repas",
  "duet.channel.icon.shopping": "Achats",
  "duet.channel.icon.gift": "Cadeau",
  "duet.channel.icon.sprout": "Pousse",
  "duet.channel.icon.music": "Musique",
  "duet.channel.colour.berry": "Mûre",
  "duet.channel.colour.blush": "Rose",
  "duet.channel.colour.peach": "Pêche",
  "duet.channel.colour.amber": "Ambre",
  "duet.channel.colour.sage": "Sauge",
  "duet.channel.colour.green": "Vert",
  "duet.channel.colour.sky": "Ciel",
  "duet.channel.colour.blue": "Bleu",
  "duet.channel.colour.lavender": "Lavande",
  "duet.page.updated": "Mis à jour {when}",
  "duet.page.pro": "Pour",
  "duet.page.con": "Contre",
  "duet.page.pick": "Choix : {pick}",
  "duet.page.actions": "Actions de la page",
  "duet.page.share": "Partager",
  "duet.page.linkCopied": "Lien copié",
  "duet.page.copyError": "Impossible de copier le lien. Réessaie.",
  "duet.page.revise": "Reprendre",
  "duet.page.turnIntoTask": "En faire une tâche",
  "duet.page.refreshError":
    "Impossible d'actualiser cette page. Ta version enregistrée s'affiche.",
  "duet.page.openError": "Impossible d'ouvrir cette page. Réessaie.",
  "duet.page.refresh": "Actualiser la page",
  "duet.page.revisionSaved": "Révision enregistrée dans Prochainement",
  "duet.page.whatShouldChange": "Qu'est-ce qui doit changer ?",
  "duet.page.reviseStarter": "Reprendre « {title} » : …",
  "duet.page.slideOf": "Diapositive {n} sur {count}",
  "duet.page.dateLine": "{date} · Mis à jour à {time}",
  "duet.task.stillFinishing":
    "{product} termine encore quelque chose. Renvoie-le quand ce sera fini.",
  "duet.task.openError":
    "Impossible d'ouvrir cette tâche. Ferme-la et réessaie.",
  "duet.task.replyRunsAgain": "Ta réponse relance cette tâche.",
  "duet.task.reopenLabel": "Rouvrir cette tâche",
  "duet.task.markDoneLabel": "Marquer cette tâche comme faite",
  "duet.task.markDone": "Marquer comme faite",
  "duet.task.reopen": "Rouvrir",
  "duet.task.tryAgainLabel": "Réessayer cette tâche",
  "duet.task.conversationError":
    "Impossible de charger la conversation de cette tâche. Ferme-la et réessaie.",
  "duet.question.asks": "{name} demande",
  "duet.question.openError":
    "Impossible d'ouvrir cette question. Ferme-la et réessaie.",
  "duet.question.answered": "Cette question a déjà reçu une réponse.",
  "duet.question.yourAnswer": "Ta réponse",
  "duet.question.send": "Envoyer la réponse",
  "duet.question.passedOn":
    "Iris n’a pas répondu, la question vous revient donc. Si Iris vous a déjà demandé la même chose, c’est la même question.",
  "duet.question.withheld":
    "La question n’est pas affichée : elle semblait contenir un mot de passe, une clé ou un numéro de carte.",
  "duet.when.today": "aujourd'hui à {time}",
  "duet.when.yesterday": "hier à {time}",
  "duet.when.on": "le {day}",
  "duet.report.asked": "Tu as demandé {when}",
  "duet.report.askedAlone": "Tu as demandé",
  "duet.report.noticed": "Repéré {when}",
  "duet.report.noticedAlone": "Repéré",
  "duet.report.withWhy": "{opening} · {why}",
  "duet.report.byYouAt": "Par toi · {stamp}",
  "duet.report.byYou": "Par toi",
  "duet.report.decisions": "Décisions et mises à jour",
  "duet.report.loadError":
    "Impossible de charger le rapport de cette tâche. Ferme-le et réessaie.",
  "duet.report.empty":
    "Rien pour l'instant. Ce que {name} décide et trouve apparaît ici.",
  "duet.report.resources": "Sources",
  "duet.report.noResources": "Aucun e-mail ni événement lu pour l'instant.",
  "duet.report.showConversation": "Afficher la conversation",
  "duet.report.hideConversation": "Masquer la conversation",
  "duet.report.unknownSender": "Expéditeur inconnu",
  "duet.report.noSubject": "(sans objet)",
  "duet.report.openEmail": "Ouvrir l'e-mail de {primary} : {secondary}",
  "duet.report.open": "Ouvrir {primary} : {secondary}",
  "duet.report.youLabel": "Toi :",
  "gallery.choice.preparing": "Préparation de la question…",
  "gallery.choice.answered": "Répondu",
  "gallery.quote.title": "Citation",
  "gallery.quote.empty": "Il n'y a rien à citer.",
  "gallery.preview.loading": "Chargement de ce qui peut être dessiné…",
  "gallery.table.title": "Tableau",
  "gallery.table.waiting": "En attente des données complètes du tableau…",
  "gallery.table.empty": "Vide",
  "gallery.table.noRows": "Aucune ligne à afficher.",
  "gallery.table.sortedBy": "Trié par {column}, {direction}.",
  "gallery.table.ascending": "croissant",
  "gallery.table.descending": "décroissant",
  "gallery.table.selectHeading":
    "Sélectionne un en-tête de colonne pour trier.",
  "gallery.report.title": "Rapport",
  "gallery.report.choosing": "Choix d'un rapport…",
  "gallery.report.readingFrom": "Lecture depuis {product}",
  "gallery.report.reading": "Lecture…",
  "gallery.report.notShown": "Non affiché",
  "gallery.report.askBusiest": "Demander le plus actif",
  "gallery.report.countedFrom":
    "Compté depuis le journal d'activité de {product}, les {days} derniers jours",
  "gallery.report.couldntRead": "Impossible de lire ces données.",
  "gallery.refusals.title": "Refus récents",
  "gallery.refusals.none": "{product} n'a rien refusé.",
  "gallery.refusals.explain": "Expliquer le dernier",
  "gallery.refusals.readFrom": "Lu dans le journal d'activité de {product}",
  "gallery.form.preparing": "Préparation de ton formulaire…",
  "gallery.form.unavailable": "Formulaire indisponible",
  "gallery.form.invalid":
    "Le formulaire contient des questions non valides, il ne peut donc pas être affiché.",
  "gallery.form.submitted": "Envoyé",
  "gallery.form.notProvided": "Non renseigné",
  "gallery.form.completed":
    "Ce formulaire est déjà rempli. Ses réponses enregistrées ne sont pas disponibles.",
  "gallery.form.chooseOption": "Choisis une option",
  "gallery.form.sendFailed": "Impossible d'envoyer tes réponses. Réessaie.",
  "gallery.form.sending": "Envoi…",
  "gallery.form.submit": "Envoyer les réponses",
  "shell.activity.responsibility": "Responsabilité",
  "shell.activity.handoff": "Tâche déléguée",
  "shell.activity.followUp": "Suivi",
  "shell.status.delivered": "Livré",
  "shell.status.failed": "Pas terminé",
  "shell.status.stopped": "Arrêté",
  "shell.status.cancelled": "Annulé",
  "shell.status.running": "En cours",
  "shell.status.retrying": "Nouvel essai",
  "shell.status.queued": "En file d'attente",
  "shell.status.scheduled": "Programmé",
  "shell.status.waiting": "En attente de toi",
  "shell.channel.loadError":
    "Impossible de charger ce canal. Recharge la page.",
  "shell.channel.notFound": "Je ne trouve pas ce canal.",
  "shell.channel.edit": "Modifier le canal",
  "shell.channel.archived": "Ce canal est archivé.",
  "shell.channel.isWriting": "{name} est en train d'écrire",
  "shell.channel.saving": "Enregistrement…",
  "shell.channel.creating": "Création…",
  "shell.channel.changeIcon": "Changer l'icône",
  "shell.channel.iconLegend": "Icône",
  "shell.channel.colourLegend": "Couleur",
  "shell.channel.purpose": "Objectif",
  "shell.channel.namePlaceholder": "Planning T4",
  "shell.channel.purposeQuestion": "Que doit savoir {product} sur ce canal ?",
  "shell.channel.archive": "Archiver le canal",
  "shell.channel.unarchive": "Désarchiver le canal",
  "shell.channel.discardEditing": "Abandonner tes modifications ?",
  "shell.channel.discardNew": "Abandonner ce canal ?",
  "shell.channel.keepEditing": "Continuer la modification",
  "shell.chat.morningBriefError": "Impossible de demander le point du matin.",
  "shell.newTask.question": "Que doit faire {name} ?",
  "shell.newTask.placeholder":
    "Rédige une réponse, trouve un créneau, relance un paiement…",
  "shell.newTask.saveForUpNext": "Enregistrer pour Prochainement",
  "shell.newTask.startNow": "Lancer maintenant",
  "tasks.active.stopNamed": "Arrêter {title}",
  "tasks.active.tasksError":
    "Impossible de charger tes tâches. Recharge la page.",
  "tasks.active.inboxError":
    "Impossible de charger ce qui attend ta réponse. Recharge la page.",
  "tasks.active.activityError":
    "Impossible de charger ce que fait {name}. Recharge la page.",
  "tasks.active.empty": "Rien en cours pour le moment.",
  "tasks.active.emptyHint":
    "Ajoute une tâche avec +, ou lance-en une depuis Prochainement.",
  "tasks.active.noMatch": "Rien ne correspond à « {query} ».",
  "tasks.active.reopenNamed": "Rouvrir {title}",
  "tasks.active.markDoneNamed": "Marquer {title} comme faite",
  "tasks.addTask": "Ajouter une tâche",
  "tasks.searchTasks": "Rechercher des tâches",
  "tasks.closeSearch": "Fermer la recherche",
  "ui.slide.previous": "Diapositive précédente",
  "ui.slide.next": "Diapositive suivante",
  "ui.sidebar.title": "Barre latérale",
  "ui.sidebar.description": "Affiche la barre latérale du mobile.",
  "ui.sidebar.toggle": "Afficher ou masquer la barre latérale",
  "ui.waveform.unavailable":
    "Forme d'onde indisponible ; l'enregistrement continue",
  "ui.waveform.processing": "Traitement audio",
  "ui.waveform.live": "Forme d'onde audio en direct",
  "ui.scroll.end": "Aller à la fin",
  "ui.scroll.start": "Aller au début",
  "ui.questionnaire.previous": "Précédent",
  "ui.questionnaire.skip": "Passer",
  "ui.questionnaire.next": "Suivant",
  "ui.questionnaire.submit": "Envoyer",
  "copilot.escalation.askedYou": "T'a demandé",
  "copilot.handoff.asked": "Demandé à {asked}",
  "copilot.handoff.constraints": "Contraintes : {constraints}",
  "copilot.handoff.wantedBack": "Retour attendu : {expecting}",
  "copilot.handoff.doneWhen": "Terminé quand : {line}",
  "copilot.handoff.sent":
    "Transmis au collègue. La réponse apparaît ici, dans cette conversation, dès qu'elle est prête.",
  "copilot.reply.suggested": "Réponses suggérées",
  "copilot.sandbox.drawing": "Dessin",
  "markdown.doc": "Document",
  "markdown.sheet": "Feuille",
  "markdown.drive": "Drive",
  "duet.task.statusResolved": "Résolu",
  "duet.task.statusFailed": "Échoué",
  "duet.task.couldNotFinishReason": "Impossible de terminer : {reason}.",
  "duet.task.couldNotFinish": "Impossible de terminer.",
  "duet.task.failureReason": "Je n'ai pas pu terminer cela : {failure}.",
  "duet.task.failureNoReason": "Je n'ai pas pu terminer cela.",
  "duet.task.attachmentsRetry":
    "Cette tâche doit être relancée. Retire les pièces jointes et les compétences avant de renvoyer.",
  "gallery.form.numberInvalid": "Saisis un nombre valide.",
  "gallery.form.emailInvalid": "Saisis une adresse e-mail valide.",
  "gallery.form.tooLong": "Utilise 2 000 caractères maximum.",
  "gallery.form.notListed": "Choisis l'une des options proposées.",
  "gallery.form.required": "{label} est obligatoire.",
  "gallery.form.atLeast": "Saisis {min} ou plus.",
  "gallery.form.atMost": "Saisis {max} ou moins.",
  "gallery.table.rowCount.one": "1 ligne",
  "gallery.table.rowCount.other": "{count} lignes",
  "gallery.table.caption": "{title}. Choisis un en-tête de colonne pour trier.",
  "gallery.table.region":
    "Tableau {title}, fais défiler pour voir d'autres colonnes",
  "gallery.kind.card": "Carte",
  "gallery.kind.chart": "Graphique",
  "gallery.kind.decision": "Décision",
  "shell.status.done": "Terminé",
  "shell.status.active": "Actif",
  "tasks.sortNewest": "Trier : les plus récents d'abord",
  "tasks.sortOldest": "Trier : les plus anciens d'abord",
  "tasks.tab.active": "Actif",
  "tasks.tab.upNext": "Prochainement",
  "copilot.sandbox.notAllowed": "Ce composant n'est pas autorisé ici.",
  "ui.waveform.recordingUnavailable":
    "Enregistrement · forme d'onde indisponible",
  // D274-duet-end
  // D274-chat-start
  "roster.olderFailed":
    "Impossible de charger les conversations plus anciennes.",
  "roster.olderLoading": "Chargement des conversations plus anciennes…",
  "roster.olderLoad": "Charger les conversations plus anciennes",
  "roster.pin": "Épingler la conversation",
  "roster.unpin": "Désépingler la conversation",
  "roster.deleteMenu": "Supprimer la conversation…",
  "roster.deleteNote":
    "Elle disparaît pour tout le monde dans la conversation.",
  "roster.deleteForever.menu": "Supprimer définitivement…",
  "roster.deleteForever.title": "Supprimer définitivement « {name} » ?",
  "roster.deleteForever.titleHidden":
    "Supprimer définitivement les {count} conversations supprimées ?",
  "roster.deleteForever.undone": "C'est irréversible.",
  "roster.deleteForever.removes":
    "Sont retirés de FreeDuet : les messages, ce que les membres ont fait et se sont transmis pour cette conversation, les pièces jointes, les messages enregistrés, les demandes d'approbation et de connexion, les transcriptions d'appels et les points de reprise, les lignes de journal et les notes d'erreurs des membres sur ces tours. Les questions qui attendent encore ta réponse et les relais pas encore commencés sont annulés.",
  "roster.deleteForever.keeps":
    "Ne sont pas retirés : les sauvegardes et exports, les fichiers téléchargés, les fichiers sur les ordinateurs des membres (copies, tableaux blancs et notes aussi), les notes des carnets des membres et l'index que FreeDuet en tient, qui peuvent citer ce que tu as demandé, le journal des ordres simulés de Dax, dont les notes peuvent le citer aussi, les pages, documents et diapos de ta bibliothèque, les tâches lancées d'ici, ce que la mémoire, les leçons en vigueur et les skills contiennent déjà, et ce qui a déjà été envoyé à un fournisseur d'IA.",
  "roster.deleteForever.log":
    "Le journal d'activité garde ses lignes, et certaines citent du texte des conversations, comme une tâche donnée par un membre à un autre, une question qu'un membre t'a posée, des adresses web, des noms de fichiers et des commandes. Le relevé des commandes sur l'ordinateur reste aussi, s'il est activé.",
  "roster.deleteForever.older":
    "Le travail qu'un membre a fait pour un autre avant cette version peut rester, si FreeDuet ne sait plus à quelle conversation il appartient.",
  "roster.deleteForever.confirm": "Supprimer définitivement",
  "roster.deleteForever.close": "Fermer",
  "roster.deleteForever.done": "Supprimées définitivement : {count}.",
  "roster.deleteForever.kept": "Conservées : {count}.",
  "roster.deleteForever.unclear":
    "Parties du travail des membres impossibles à distinguer de celui d'une autre conversation, donc conservées : {count}.",
  "roster.deleteForever.filesLeft":
    "Certaines traces de travail des membres ne sont pas encore retirées. FreeDuet réessaie ; les réglages le signalent tant qu'elles restent.",
  "roster.deleteForever.filesNoService":
    "Certaines traces de travail des membres ne sont pas retirées : le service qui les conserve n'est pas configuré ici, FreeDuet ne peut donc pas les retirer pour l'instant.",
  "roster.deleteForever.failed":
    "La suppression définitive a échoué. Réessaie.",
  "roster.deleteForever.section": "Conversations supprimées",
  "roster.deleteForever.stored":
    "Conversations supprimées dont le texte est encore stocké : {count}.",
  "roster.deleteForever.why.notFound": "Cette conversation n'existe pas.",
  "roster.deleteForever.why.package":
    "Cette conversation vient avec l'installation et reste.",
  "roster.deleteForever.why.shared":
    "Une autre personne est dans cette conversation ou y a écrit, elle n'est donc pas supprimée définitivement.",
  "roster.deleteForever.why.running":
    "Un membre travaille encore ici. Attends la fin du travail, puis réessaie.",
  "roster.deleteForever.why.approval":
    "Une demande d'approbation de cette conversation est encore ouverte. Réponds-y d'abord.",
  "roster.deleteForever.why.routine":
    "Une routine publie dans cette conversation. Supprime-la ou déplace-la d'abord.",
  "roster.deleteForever.why.standingJob":
    "Une mission permanente rend compte dans cette conversation. Termine-la d'abord.",
  "roster.deleteForever.why.checkIn":
    "Un point régulier rend compte dans cette conversation. Désactive-le d'abord.",
  "roster.deleteForever.why.connection":
    "Un téléphone ou une messagerie connectée utilise cette conversation. Déconnecte-le d'abord.",
  "roster.deleteForever.why.noPairing":
    "Cette installation ne peut pas te distinguer de l'ordinateur d'un membre. Démarre d'abord FreeDuet avec son script de démarrage.",
  "roster.searchLabel": "Rechercher des conversations",
  "roster.searchPlaceholder": "Rechercher…",
  "roster.noLoadedMatch":
    "Aucune conversation chargée ne correspond à ta recherche",
  "roster.noMatch": "Aucune conversation ne correspond à ta recherche",
  "roster.olderToSearch":
    "Charge les conversations plus anciennes pour chercher dans un historique plus complet.",
  "roster.noNameMatch":
    "Aucune conversation ne contient « {search} » dans son nom ou son dernier message.",
  "roster.none": "Pas encore de conversations",
  "channel.historyFailed":
    "Impossible de charger les messages précédents. Tu peux continuer à utiliser cette conversation.",
  "channel.oneUnreadable":
    "Un message précédent n'a pas pu être lu, il n'est donc pas affiché. Le reste est là.",
  "channel.earlier.load": "Charger les messages précédents",
  "channel.earlier.loading": "Chargement des messages précédents…",
  "channel.earlier.failed":
    "Impossible de charger les messages précédents. Réessaie.",
  "channel.someUnreadable":
    "{count} messages précédents n'ont pas pu être lus, ils ne sont donc pas affichés. Le reste est là.",
  "channel.sendFailed": "Impossible d'envoyer ton message. Réessaie.",
  "channel.queuedNext":
    "{name} termine encore quelque chose. Je l'enverrai ensuite.",
  "channel.voiceFailed":
    "Impossible de charger les conversations vocales. Recharge la page.",
  "channel.gone": "Cette conversation n'existe plus.",
  "channel.loadFailed":
    "Impossible de charger cette conversation. Recharge la page.",
  "chat.groupStartError": "Impossible de démarrer le groupe. Réessaie.",
  "chat.to": "À :",
  "chat.declinedNamed": "Tu as refusé : {label}",
  "chat.blockedNamed": "Bloqué : {label}",
  "chat.didntWorkNamed": "{label} n'a pas fonctionné",
  "attach.list": "Pièces jointes",
  "attach.uploadingNamed": "{name}, envoi en cours",
  "attach.uploading": "Envoi en cours…",
  "attach.sizeCut": "{size} · peut être coupé",
  "attach.dismissOne": "Fermer ce refus",
  "attach.dismissMany": "Fermer ces {count} refus",
  "member.connect.finish":
    "Termine dans l'onglet qui s'est ouvert, puis reviens ici.",
  "member.connect.waitingFor": "En attente de {title}…",
  "member.connect.blocked": "Ce navigateur a bloqué l'onglet.",
  "member.connect.openSignIn": "Ouvrir la connexion à {title}",
  "group.say": "Écris quelque chose à {names}.",
  "group.teammate": "Un collègue",
  "group.answerFrom": "réponse de {name}",
  "group.waiting": "En attente de ta réponse.",
  "group.people": {
    one: "{count} personne",
    other: "{count} personnes",
  },
  "group.peopleTitle": "Personnes dans ce groupe",
  "group.started": "A créé ce groupe",
  "group.leaveLabel": "Quitter ce groupe",
  "group.leave": "Quitter",
  "group.emailLabel": "E-mail de la personne",
  "group.emailPlaceholder": "Ajoute quelqu'un par e-mail",
  "voiceCard.title": "Conversation vocale",
  "voiceCard.savingLabel": "Enregistrement de la conversation vocale",
  "voiceCard.saving":
    "Enregistrement de la conversation et préparation d'un résumé…",
  "voiceCard.unconfirmed":
    "Impossible de confirmer que cette conversation vocale a été enregistrée.",
  "voiceCard.noSummary":
    "Transcription enregistrée. Le résumé n'a pas pu être généré.",
  "voiceCard.canExpand": "Tu peux toujours déplier la transcription.",
  "voiceCard.retrySave": "Réessayer l'enregistrement",
  "voiceCard.retrySummary": "Réessayer le résumé",
  "channel.stillFinishing":
    "{product} termine encore quelque chose. Renvoie-le quand ce sera fini.",
  // D274-chat-end
  // D285-connect-start
  "connect.title": "Connecte ton IA",
  "connect.purpose":
    "Choisis ce que tu as déjà. FreeDuet fonctionne avec n'importe lequel, ou sans aucun.",
  "home.connect":
    "Choisis Claude, ChatGPT, Gemini, Grok, GLM ou un départ gratuit.",
  "connect.otherWays": "Autres façons de connecter ton IA",
  "connect.tilesLabel": "Façons de se connecter",
  "connect.youChose": "Tu as choisi",
  "connect.on": "Actif",
  "connect.readOnly":
    "Tu vois ici l'état. La connexion se fait par l'administrateur, sur l'ordinateur où tourne FreeDuet.",
  "connect.engineLink":
    "Tous les moteurs et l'ordre de chaque membre sont sur la page Moteurs.",
  "connect.openKeyPage": "Ouvre la page des clés de {name}",
  "connect.planTerms":
    "Certains fournisseurs peuvent interdire d'utiliser un abonnement dans des applications tierces : le choix t'appartient. Une clé d'API ou un modèle gratuit évite le problème.",
  "connect.tag.plan": "Abonnement",
  "connect.tag.key": "Clé",
  "connect.tag.free": "Gratuit",
  "connect.tag.try": "Essai",
  "connect.count.clicks": "{n} clics",
  "connect.count.clicksPaste": "{n} clics + 1 collage",
  "connect.count.clicksTerminal": "{n} clics + un terminal",
  "connect.count.one": "1 clic",
  "connect.count.soon": "Pas encore disponible",
  "connect.count.elsewhere": "Sur la page Moteurs",
  "connect.claude.line": "Utilise ton abonnement Claude.",
  "connect.claude.s1":
    "Copie la commande et lance-la dans un terminal sur l'ordinateur où tourne FreeDuet.",
  "connect.claude.s2":
    "Connecte-toi sur la page de Claude. FreeDuet ne voit jamais ton mot de passe.",
  "connect.claude.s3": "Appuie sur Vérifier à nouveau.",
  "connect.claude.note":
    "La connexion reste sur ton ordinateur, gardée par le programme de Claude. FreeDuet ne la lit pas.",
  "connect.claude.connected": "Claude est connecté.",
  "connect.chatgpt.line": "Utilise ton abonnement ChatGPT.",
  "connect.chatgpt.note":
    "Un moteur ChatGPT capable de faire travailler un membre de l'équipe n'existe pas encore : il n'y a rien où se connecter et rien n'est enregistré. Une clé d'API OpenAI, c'est autre chose : elle fonctionne comme une carte payante avec un plafond mensuel, sur la page Moteurs. Choisis une autre tuile pour l'instant.",
  "connect.chatgpt.soon": "ChatGPT n'est pas encore disponible.",
  "connect.gemini.line": "Utilise une clé Google AI Studio.",
  "connect.gemini.s1": "Ouvre Google AI Studio et crée une clé.",
  "connect.gemini.s2":
    "Colle la clé et appuie sur Enregistrer. Elle reste sur ton ordinateur et n'est plus jamais affichée.",
  "connect.gemini.s3": "Appuie sur Tester.",
  "connect.gemini.note":
    "Gemini répond aux assistants légers. Un membre de l'équipe ne l'utilise que si tu le coches sur la page Moteurs.",
  "connect.grok.line": "Utilise une clé xAI.",
  "connect.grok.note":
    "Une clé Grok est payante. Sa carte est sur la page Moteurs et reste éteinte tant que tu ne l'allumes pas ; elle s'arrête au plafond mensuel que tu fixes.",
  "connect.grok.soon":
    "Grok est une carte payante sur la page Moteurs. Saisis-y la clé et fixe un plafond mensuel : un tour s'arrête quand le plafond est atteint, et le plafond quotidien en est un dixième. Elle est construite, mais pas encore testée en conditions réelles.",
  "connect.glm.line": "Utilise une clé Z.ai.",
  "connect.glm.s1":
    "Crée une clé sur l'API générale de Z.ai. Le Coding Plan n'est pas utilisé.",
  "connect.glm.s2":
    "Colle la clé et appuie sur Enregistrer. Enregistrer la teste aussi.",
  "connect.glm.note":
    "Seuls les modèles flash gratuits de Z.ai sont utilisés ici. Le Coding Plan de Z.ai ne peut servir que dans ses outils listés, donc cette page ne le propose jamais.",
  "connect.free.name": "Je n'ai rien : démarrer gratuitement",
  "connect.free.line": "Ollama sur cet ordinateur, ou des modèles gratuits.",
  "connect.free.note": "Rien de payant ne s'active tout seul.",
  "connect.free.members":
    "Un modèle gratuit dans le cloud répond aux assistants légers. Un membre de l'équipe ne l'utilise que si tu le coches sur la page Moteurs.",
  "connect.free.noCards":
    "Le service des moteurs ne liste pas encore ces moteurs.",
  "connect.free.ollamaOn":
    "Ollama est actif. L'équipe peut répondre depuis cet ordinateur.",
  "connect.free.looking": "Recherche d'Ollama sur cet ordinateur…",
  "connect.free.found": "FreeDuet a trouvé Ollama sur cet ordinateur.",
  "connect.free.useOllama": "Utiliser Ollama sur cet ordinateur",
  "connect.free.noModel":
    "Ollama tourne mais n'a pas encore de modèle. Lance ollama pull avec un nom de modèle dans un terminal, puis appuie sur Chercher à nouveau.",
  "connect.free.missing": "Ollama n'a pas été trouvé sur cet ordinateur.",
  "connect.free.installOllama": "Installer Ollama",
  "connect.free.lookAgain": "Chercher à nouveau",
  "connect.free.openRouter": "Ou ouvre OpenRouter et crée une clé gratuite",
  "connect.look.name": "Jeter un coup d'œil",
  "connect.look.line": "Regarde l'équipe au travail. Rien n'est envoyé.",
  "connect.look.note":
    "Un mode démo avec des réponses préparées est une étape à part. Il ne fait pas encore partie de cette page.",
  "connect.look.soon":
    "Jeter un coup d'œil arrive ensuite. Ce n'est pas encore fait.",
  // D285-connect-end
  // D286-engines-begin
  "engines.page.cardsTitle": "Moteurs",
  "engines.page.on": "Actif",
  "engines.page.off": "Éteint",
  "engines.page.needsKey": "Demande une clé",
  "engines.page.unavailable": "Indisponible",
  "engines.page.turnOn": "Activer",
  "engines.page.turnOff": "Désactiver",
  "engines.page.details": "Détails",
  "engines.page.usageToday": "{count} aujourd'hui",
  "engines.page.noUsage": "Rien aujourd'hui",
  "engines.page.paidWhy":
    "Crédits payants. Éteint pour l'instant : FreeDuet ne sait pas encore arrêter un moteur payant à un plafond mensuel que tu fixes, donc il n'en lance jamais.",
  "engines.page.orderTitle": "Ordre des moteurs pour chaque membre",
  "engines.page.orderNote":
    "Fais glisser une pastille pour réordonner, puis appuie sur Enregistrer l'ordre. Un ordre inhabituel demande ta confirmation.",
  "engines.page.col.first": "1er",
  "engines.page.col.second": "2e",
  "engines.page.col.third": "3e",
  "engines.page.moreTitle": "Usage et états",
  "connect.chat.title": "Connecte ton IA",
  "connect.chat.body":
    "FreeDuet a besoin d'une IA pour répondre. Choisis-en une : chacune est à un clic.",
  "connect.chat.choices": "Façons de connecter une IA",
  "engines.providers.blurb.xai": "Grok avec tes propres crédits xAI.",
  "engines.providers.blurb.kimi-api": "Kimi avec tes propres crédits Moonshot.",
  "engines.providers.blurb.mistral-api":
    "Mistral 5 avec tes propres crédits Mistral.",
  "engines.providers.blurb.openai-api":
    "L'API d'OpenAI avec tes propres crédits.",
  "engines.providers.blurb.zai-paid":
    "Les modèles payants de Z.ai avec tes propres crédits.",
  "engines.providers.blurb.google-paid": "Gemini sur un projet Google facturé.",
  // D287-paid-card
  "engines.paid.spends":
    "Cette carte dépense ton propre argent chez {provider}. FreeDuet s'arrête quand la limite mensuelle que tu écris est atteinte.",
  "engines.paid.key": "Clé API",
  "engines.paid.keyKept":
    "Une clé est déjà enregistrée. Colles-en une nouvelle seulement pour la remplacer.",
  "engines.paid.cap": "Limite mensuelle ({currency})",
  "engines.paid.capHint":
    "Obligatoire, sans valeur par défaut. Elle vaut pour tous tes moteurs payants ensemble. FreeDuet garde aussi une limite quotidienne d'un dixième. Avec plusieurs tâches en même temps, la limite peut être dépassée au plus du coût d'une requête par tâche en cours.",
  "engines.paid.model": "Modèle",
  "engines.paid.modelChoose": "Choisis un modèle",
  "engines.paid.prices":
    "Prix lus sur la page du fournisseur le {date}. Un modèle sans prix n'est jamais lancé.",
  "engines.paid.members": "Membres qui peuvent l'utiliser",
  "engines.paid.membersNone":
    "Personne n'est coché. Seuls les assistants légers l'utilisent, après les moteurs gratuits.",
  "engines.paid.save": "Enregistrer et tester",
  "engines.paid.saved":
    "Enregistré. C'est pris en compte dès le prochain message.",
  "engines.paid.summary":
    "Limite : {month} {currency} par mois et {day} {currency} par jour, pour tous tes moteurs payants ensemble.",
  "engines.paid.spent": "Dépensé : {month} ce mois-ci, {today} aujourd'hui.",
  "engines.paid.heldDaily":
    "Arrêté pour aujourd'hui : la limite quotidienne est atteinte. Il repart à partir de {until}.",
  "engines.paid.heldMonthly":
    "Arrêté pour ce mois : la limite mensuelle est atteinte. Il repart à partir de {until}.",
  "engines.paid.heldUnknown":
    "Arrêté : FreeDuet ne sait pas combien un tour a coûté, donc il ne peut pas tenir ta limite. Il repart quand le mois change.",
  "engines.paid.switchedOff": "Désactivé. Il ne peut plus fonctionner.",
  "engines.paid.change": "Changer la limite ou le modèle",
  "engines.page.noPriceWhy":
    "Crédits payants. Désactivé : FreeDuet n'a pas pu lire la page des prix de ce fournisseur, donc il ne peut pas compter ce qu'un tour coûte et ne le lance pas.",
  "engines.providers.users.noPrice":
    "Désactivé tant que FreeDuet n'a pas les prix de ce fournisseur.",
  "engines.providers.refusal.cap_first":
    "Écris d'abord une limite mensuelle. Il n'y a pas de valeur par défaut et rien n'a été enregistré.",
  "engines.providers.refusal.cap_shape":
    "La limite mensuelle doit être un nombre supérieur à 0 avec au plus deux décimales. Rien n'a été enregistré.",
  "engines.providers.refusal.model_no_price":
    "FreeDuet n'a pas de prix pour ce modèle, donc il ne peut pas compter ce qu'il coûte. Choisis un modèle dans la liste. Rien n'a été enregistré.",
  "engines.providers.refusal.paid_not_ready":
    "FreeDuet n'a pas pu tenir ce moteur dans ta limite, donc il ne l'a pas enregistré. Rien n'a changé.",
  "engines.providers.refusal.no_price":
    "FreeDuet n'a pas pu lire la page des prix de ce fournisseur, donc il ne le lance pas. Rien n'a changé.",
  "engines.providers.refusal.paid_card":
    "Cette carte dépense ton argent : utilise son bouton Enregistrer avec une limite mensuelle. Rien n'a changé.",
  // D287-review
  "engines.paid.shared":
    "Vos moteurs payants partagent UNE seule limite mensuelle. En vigueur : {cap} {currency} par mois.",
  "engines.paid.replace":
    "Remplacer la limite partagée de {old} {currency} par {new} {currency}.",
  "engines.paid.clear": "J'ai lu pourquoi il s'est arrêté : le relancer",
  "engines.paid.cleared":
    "Relancé. Les tours qui n'ont pas indiqué leur coût ne sont pas comptés : vérifiez la page d'utilisation du fournisseur.",
  "engines.providers.refusal.cap_replace":
    "Vos moteurs payants partagent une seule limite mensuelle et cet enregistrement la changerait. Cochez la case pour la remplacer. Rien n'a été enregistré.",
  // D379 : la section Version de la page de configuration.
  "updates.title": "Version",
  "updates.lead":
    "FreeDuet cherche une version plus récente seulement quand vous appuyez sur le bouton. Il ne met rien à jour.",
  "updates.check": "Vérifier les mises à jour",
  "updates.checking": "Vérification…",
  "updates.same": "Vous avez la version la plus récente ({version}).",
  "updates.newer":
    "Une version plus récente est disponible : {latest} (vous avez {current}).",
  "updates.unknown":
    "La version la plus récente est {latest}. Cette copie n'indique pas sa propre version.",
  "updates.command":
    "Pour mettre à jour, copiez cette commande et exécutez-la dans un terminal de l'ordinateur où tourne FreeDuet. Arrêtez d'abord tout ce qui redémarre FreeDuet tout seul.",
  "updates.failed": "La vérification n'a pas fonctionné. Réessayez.",
  "updates.reason.offline":
    "Impossible de joindre GitHub depuis cet ordinateur. Réessayez plus tard.",
  "updates.reason.github_error":
    "GitHub n'a pas répondu comme prévu. Réessayez plus tard.",
  "updates.reason.bad_answer":
    "La réponse de GitHub ne désigne pas une version que FreeDuet connaît. Rien n'a été modifié.",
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
  "preview.open": "Ouvrir l'aperçu",
  "preview.back": "Retour au chat",
  "preview.title": "Aperçu de {name}",
  "preview.reload": "Recharger",
  "preview.width": "Largeur de la page",
  "preview.phone": "Téléphone (390 px)",
  "preview.notPage":
    "Cette adresse n'affiche que des pages web (.html). Les autres fichiers s'ouvrent depuis le chat.",
  "preview.notPaired":
    "Ce navigateur n'est pas associé à l'ordinateur sur lequel tourne FreeDuet, il ne peut donc pas afficher cette page. Associe-le d'abord : le guide explique comment.",
  "preview.phoneNotSet":
    "L'accès depuis le téléphone n'est pas configuré, il n'y a donc aucune adresse qu'un téléphone puisse ouvrir. Le guide explique comment le configurer.",
  "preview.phoneScan":
    "Scanne ce code avec un téléphone déjà associé pour ouvrir cet aperçu.",
  "preview.qrLabel": "Code QR avec l'adresse de cet aperçu",
  "preview.guide": "Lire le guide pour le téléphone",
  "preview.mark": "Signaler un problème",
  "preview.markStop": "Arrêter de signaler",
  "preview.markHelp":
    "Clique sur ce qui ne va pas. Dans ce mode, un clic sert seulement à sélectionner, et la page repart du début.",
  "preview.chosen": "Ce qui part avec ton message",
  "preview.item.element": "Élément",
  "preview.item.part": "Nom dans la page",
  "preview.item.text": "Texte",
  "preview.item.noText": "Aucun texte visible",
  "preview.item.path": "Emplacement",
  "preview.item.box": "Taille et position",
  "preview.boxValue":
    "{width} × {height} à {x}, {y}, dans une fenêtre de {frameWidth} × {frameHeight}",
  "preview.attachedAs":
    "Ces informations partent en pièce jointe, marquée comme venant de la page et non de toi.",
  "preview.noPicture":
    "Aucune image ne part pour l'instant. Tu peux joindre ta propre capture dans le chat.",
  "preview.words": "Qu'est-ce qui ne va pas ?",
  "preview.send": "Envoyer à {name}",
  "preview.sending": "Envoi…",
  "preview.sendError":
    "L'envoi n'a pas abouti. Ton texte est toujours là : réessaie.",
  "preview.notSent":
    "Ton message depuis l'aperçu n'a pas été envoyé : le membre est encore occupé. Tes mots restent sur la page d'aperçu ; marque à nouveau l'élément pour les revoir.",
  // D414-preview-page-end
  // D435-learning-switch
  "learningSwitch.title": "Apprendre de ses erreurs",
  "learningSwitch.off": "Désactivé",
  "learningSwitch.propose": "Propositions seules",
  "learningSwitch.apply": "Appliquer seul",
  "learningSwitch.offHelp":
    "Les membres ne notent rien et aucune leçon n'est proposée. Les leçons et les compétences que tu as approuvées restent en usage ; celles appliquées seules sont en pause. Aucune nouvelle compétence n'est proposée ni vérifiée.",
  "learningSwitch.proposeHelp":
    "Quand le même type d'erreur revient 3 jours différents, Iris propose une leçon. Elle ne prend effet que si tu l'approuves. Iris propose aussi des compétences à partir de vos notes ; chacune attend votre approbation.",
  "learningSwitch.applyHelp":
    "La leçon d'une erreur vue 3 jours différents prend effet sans ton approbation, {cap} par jour au maximum. Tu peux les désactiver une par une ci-dessous. Cela n'approuve jamais une compétence apprise : chacune vous attend.",
  "learningSwitch.atTheComputer":
    "Tu ne peux changer ceci que sur l'ordinateur où tourne FreeDuet.",
  "learningSwitch.cannotApply":
    "« Appliquer seul » n'est pas disponible ici : cette installation ne peut pas te distinguer de l'ordinateur d'un membre.",
  "learningSwitch.dialogTitle": "Appliquer les leçons sans toi",
  "learningSwitch.warningAria": "Avertissement",
  "learningSwitch.warning":
    "Un modèle écrit les notes sur les erreurs, les regroupe et rédige la leçon. Une page, un mail ou un fichier lu par un membre a pu les influencer.",
  "learningSwitch.warningUnread":
    "Personne ne vérifie une leçon avant qu'elle prenne effet.",
  "learningSwitch.warningAccess":
    "Une leçon ne change aucune permission ni aucune approbation. Elle peut quand même orienter ce qu'un membre fait avec ce qu'il a déjà le droit de faire, même avec Full access (agir sans demander).",
  "learningSwitch.warningStays":
    "Elles ne servent plus dès que tu quittes « Appliquer seul », et resservent si tu le réactives.",
  "learningSwitch.warningWhere":
    "Elles ne servent que quand tu discutes toi-même avec un membre, ici ou à distance, et dans le travail transmis à ce moment-là. Pas dans les discussions de groupe, les réponses relayées, le travail qu'un membre poursuit seul ou après une approbation, les routines, les déclencheurs, les check-ins ni les applis de messagerie.",
  "learningSwitch.warningEveryone":
    "Avec plusieurs utilisateurs, elles valent dans les conversations de tout le monde.",
  "learningSwitch.understood":
    "Je comprends que les leçons prendront effet avant que quelqu'un les lise.",
  "learningSwitch.confirm": "Activer",
  "learningSwitch.appliedTitle": "Appliquées sans toi",
  "learningSwitch.seen":
    "Erreur vue {days} jours différents. Appliquée le {date}.",
  "learningSwitch.switchOff": "Désactiver",
  "learningSwitch.switchOffAria": "Désactiver la leçon {code}",
  "learningSwitch.withdrawn":
    "La leçon {code} est désactivée. Le changement qui l'attendait ({change}) est retiré lui aussi : il n'y a plus rien à approuver.",
  "learningSwitch.loadError": "Impossible de lire ce réglage.",
  "learningSwitch.saveError": "Impossible d'enregistrer ce changement.",
  "learningSwitch.paused":
    "En pause : elle ne sert pas tant que « Appliquer seul » n'est pas choisi ici. Elle resservira si tu le réactives.",
  "learningSwitch.unreachable":
    "FreeDuet n'arrive pas à joindre le service qui garde ce réglage. Redémarre FreeDuet avec son script de démarrage (scripts/start.sh, ou le lanceur sous Windows), puis recharge la page.",
  // D435-learning-switch-end
  // D451-learned-skills
  "learnedSkills.title": "Skills apprises",
  "learnedSkills.description":
    "Des skills tirées de tes notes. Rien n'est utilisé tant que tu ne l'as pas approuvé.",
  "learnedSkills.empty":
    "Aucune compétence apprise pour l'instant. Iris en propose une quand cinq de vos notes portent sur le même type de travail.",
  "learnedSkills.loadError":
    "FreeDuet n'a pas pu charger tes skills apprises. Recharge la page.",
  "learnedSkills.setting": "Me laisser approuver une skill recalée au contrôle",
  "learnedSkills.warningLead":
    "Le contrôle a dit non, et tu peux quand même dire oui.",
  "learnedSkills.warningAria": "Attention",
  "learnedSkills.warningWrong":
    "Une skill recalée peut contenir des étapes que tes notes ne confirment pas, ou qu'elles contredisent.",
  "learnedSkills.warningRead":
    "Lis chaque étape et chaque citation avant d'en approuver une.",
  "learnedSkills.warningAccess":
    "Elle ne donne aucun outil ni droit en plus ; ce qu'on te demande aujourd'hui, on te le demandera toujours.",
  "learnedSkills.understood": "J'ai compris",
  "learnedSkills.turnOn": "Activer",
  "learnedSkills.atTheComputer":
    "Cela se change uniquement sur l'ordinateur où tourne FreeDuet.",
  "learnedSkills.cannotActivate":
    "Cette installation ne peut pas te distinguer de l'ordinateur d'un membre : rien ne peut être activé ici.",
  "learnedSkills.needsSetting":
    "Cette skill n'a pas passé le contrôle. Pour l'approuver, active d'abord « Me laisser approuver une skill recalée au contrôle ».",
  "learnedSkills.forMember": "Pour {name}",
  "learnedSkills.forTeam": "Pour toute l'équipe",
  "learnedSkills.statusWaiting": "Attend ta réponse",
  "learnedSkills.statusWaitingRevision":
    "Activée, et une nouvelle version attend ta réponse",
  "learnedSkills.statusOn": "Activée",
  "learnedSkills.statusOff": "Désactivée",
  "learnedSkills.statusClosed": "Non approuvée",
  "learnedSkills.oldText": "Texte approuvé",
  "learnedSkills.newText": "Nouveau texte",
  "learnedSkills.whenToUse": "Quand l'utiliser :",
  "learnedSkills.ifFails": "Si une étape échoue :",
  "learnedSkills.noQuote":
    "Aucune citation exacte d'une note ne confirme cette étape.",
  "learnedSkills.evidenceGone":
    "La note qui servait de preuve n'est plus disponible.",
  "learnedSkills.labelGrounded": "La citation confirme l'étape",
  "learnedSkills.labelHallucinated": "La citation ne confirme pas l'étape",
  "learnedSkills.labelContradicted": "Les notes disent le contraire",
  "learnedSkills.checkedBy": "Contrôlée par : {engine}",
  "learnedSkills.share":
    "Étapes confirmées : {grounded} sur {total} ({percent} %)",
  "learnedSkills.score": "Score : {score}",
  "learnedSkills.scores": "Score : {score}. Avant : {previous}",
  "learnedSkills.reasonContradicted":
    "Recalée : les notes contredisent une étape.",
  "learnedSkills.reasonNotGrounded":
    "Recalée : moins de 80 % des étapes sont confirmées.",
  "learnedSkills.reasonNoHigherScore":
    "Recalée : le nouveau texte n'a pas un meilleur score que l'ancien.",
  "learnedSkills.reasonNoAnswer": "Pas contrôlée : aucun modèle n'a répondu.",
  "learnedSkills.reasonBadAnswer":
    "Pas contrôlée : la réponse du modèle est illisible.",
  "learnedSkills.reasonBaseChanged":
    "Pas contrôlée : le texte approuvé a changé, il faut la contrôler de nouveau.",
  "learnedSkills.use":
    "Une fois approuvée, ces membres l'utilisent d'eux-mêmes pour les tâches qui s'y prêtent et qu'Iris leur confie pour toi. Tu peux aussi la choisir avec / dans une discussion avec eux. Elle ne leur donne aucun outil ni droit en plus.",
  "learnedSkills.commandNote": "Compétence apprise : {title}",
  "learnedSkills.checking":
    "Contrôle en cours. Cela peut prendre quelques minutes.",
  "learnedSkills.approve": "Approuver",
  "learnedSkills.approveAnyway": "Approuver quand même",
  "learnedSkills.refuse": "Non",
  "learnedSkills.recheck": "Recontrôler",
  "learnedSkills.switchOff": "Désactiver",
  "learnedSkills.switchOn": "Réactiver",
  "learnedSkills.switchOffNote":
    "La désactiver empêche toute nouvelle utilisation. Dans une conversation où tu l'as choisie avec /, le membre peut encore la lire et la suivre.",
  "learnedSkills.rollback": "Revenir à cette version",
  "learnedSkills.delete": "Supprimer",
  "learnedSkills.deleteTitle": "Supprimer cette skill ?",
  "learnedSkills.deleteBody":
    "« {title} » est supprimée avec toutes ses versions et leurs citations. C'est définitif. Restent : le nom du type de travail sur les notes classées ainsi, le brouillon qu'Iris a écrit dans ta conversation avec elle, avec ses citations, et une empreinte du type de travail avec la date, pour ne pas la reproposer tout de suite. Les membres cessent de l'utiliser. Une discussion où elle a servi peut encore contenir son texte. Dans une conversation où tu l'as choisie avec /, le membre peut encore la lire et la suivre.",
  "learnedSkills.history": "Autres versions ({count})",
  "learnedSkills.version": "Version {number}",
  "learnedSkills.stateProposed": "En attente",
  "learnedSkills.stateActive": "Approuvée",
  "learnedSkills.stateSuperseded": "Remplacée",
  "learnedSkills.stateRefused": "Refusée par toi",
  "learnedSkills.stateNotChecked": "Pas contrôlée",
  "learnedSkills.stateDidNotPass": "Recalée",
  "learnedSkills.stateWithdrawn":
    "Retirée : une note utilisée a été supprimée ou modifiée",
  "learnedSkills.errorGone": "Cette skill n'existe plus.",
  "learnedSkills.errorChanged": "Cette skill a changé. Relis-la.",
  "learnedSkills.errorStale":
    "Le texte approuvé a changé après le contrôle de cette version. Rien n'a été activé : il faut la contrôler de nouveau.",
  "learnedSkills.errorVerdict":
    "Le contrôle de cette version a changé après ta lecture. Rien n'a été activé : relis-la.",
  "learnedSkills.errorTrail":
    "L'action n'a pas pu être enregistrée, donc rien n'a changé. Réessaie.",
  "learnedSkills.errorSave": "Ça n'a pas marché. Réessaie.",
  // D451-learned-skills-end
  // D506-opening-start
  "opening.label": "Ce qui t'attend",
  "opening.waitingNamed": "En attente de toi, {name}",
  "opening.toDecide": "à décider",
  "opening.first": "Première demande : {ago}",
  "opening.more": "Tout voir dans Tâches ({count})",
  "opening.review": "Lire",
  "opening.reviewNamed": "Lire : {title}",
  "opening.answerButton": "Répondre",
  "opening.back": "Retour",
  "opening.toChat": "Ouvrir la conversation",
  "opening.setting.title": "Quand tu ouvres le chat",
  "opening.setting.description":
    "Si quelque chose attend ton accord, le chat peut l'afficher d'abord, en grand. Le choix reste dans ce navigateur.",
  "opening.setting.lake": "Avec le lac",
  "opening.setting.plain": "Simple",
  "opening.setting.off": "La conversation",
  "opening.answer.title": "E-mails, paiements et autres actions",
  "opening.answer.reviewHint":
    "Tu lis chaque demande avant de l'autoriser. Seul le rangement de tes e-mails peut être autorisé tout de suite.",
  "opening.answer.directHint":
    "« Autoriser une fois » est déjà sur le premier écran, aussi pour les réponses aux e-mails. Les nouveaux e-mails, et ce qui est demandé à chaque fois, s'ouvrent quand même d'abord. Ce qui est envoyé ne peut pas être repris.",
  "opening.answer.review": "Lire d'abord",
  "opening.answer.direct": "Autoriser tout de suite",
  // D506-opening-end
};
