import type { Catalog } from "../translate";
import type { EN } from "./en";

/*
 * Polish, the app's own words (D181, stage 2). The reader is addressed as "ty", as on the Polish site.
 * A Bot is "asystent" (plural "asystenci"), the word the Polish site uses for each member. The other
 * terms are the site's too: "zespół", "silniki", "rutyny", "przekazanie", "zatwierdzenie", "poczta".
 * Not yet checked by a person who reads Polish; approval labels need the native review D50 asks for.
 */
export const pl: Catalog<typeof EN> = {
  "sign.title": "Zaloguj się do {product}",
  "sign.mascot.alt": "Iris, maskotka {product}",
  "sign.continueWith": "Kontynuuj z {provider}",
  "sign.opening": "Otwieranie {provider}…",
  "sign.openError":
    "Nie udało się otworzyć logowania przez {provider}. Spróbuj ponownie.",
  "sign.ssoRequired": "Twoja organizacja wymaga logowania na konto firmowe.",
  "sign.pairLead":
    "Ta przeglądarka nie jest jeszcze sparowana z {product}. Na komputerze, na którym działa aplikacja, uruchom",
  "sign.pairTail": ": {product} otworzy się tutaj, gotowy do użycia.",
  "sign.notSetUp":
    "Logowanie nie jest jeszcze skonfigurowane. Najpierw musi je ustawić administrator.",
  "sign.or": "lub",
  "sign.emailPlaceholder": "ty@firma.com",
  "sign.openingCompany": "Otwieranie…",
  "sign.continueCompany": "Kontynuuj z kontem firmowym",
  "sign.adminSignIn": "Logowanie administratora",
  "sign.noCompany":
    "Dla tego adresu nie jest skonfigurowane logowanie firmowe.",
  "shell.menu": "Menu",
  "shell.everything": "Wszystko",
  "shell.everythingLine": "Cały kontekst czatów we wszystkich kanałach",
  "shell.channelsError":
    "Nie udało się wczytać Twoich kanałów. Odśwież stronę.",
  "shell.channels": "Kanały",
  "shell.newChannel": "Nowy kanał",
  "shell.archived": "Zarchiwizowane",
  "shell.archivedChannels": "Zarchiwizowane kanały",
  "shell.unarchive": "Przywróć",
  "shell.unarchiveNamed": "Przywróć kanał „{name}”",
  "shell.earlier": "Wcześniejsze rozmowy",
  "shell.newConversation": "Nowa rozmowa",
  "shell.newConversationKept":
    "Wcześniejsza rozmowa z {name} przeniesie się do Zarchiwizowanych, gdy wyślesz pierwszą wiadomość, ale nadal możesz ją otworzyć i przeczytać. {name} zachowuje wszystko, co pamięta: nic nie zostaje usunięte.",
  "shell.newConversationWorking":
    "{name} nadal pracuje we wcześniejszej rozmowie i kończy tam pracę. Nic nie zostaje anulowane. Tamta rozmowa przeniesie się do Zarchiwizowanych, gdy wyślesz tutaj pierwszą wiadomość.",
  "shell.manage": "Zarządzaj",
  "shell.signOut": "Wyloguj się",
  "nav.bots": "Asystenci",
  "nav.connections": "Połączenia",
  "nav.capabilities": "Możliwości",
  "nav.routines": "Rutyny",
  "nav.approvalRules": "Reguły zatwierdzania",
  "nav.admin": "Administracja",
  "nav.dashboard": "Pulpit",
  "nav.settings": "Ustawienia",
  "tab.main": "Główne",
  "tab.chat": "Czat",
  "tab.tasks": "Zadania",
  "tab.make": "Utwórz",
  "tab.waiting": "{tab}, oczekujących: {badge}",
  "header.chat": "Czat {product}",
  "header.settings": "Twoje ustawienia",
  "header.back": "Wstecz",
  "header.more": "Więcej",
  "composer.ask": "Zapytaj o cokolwiek",
  "composer.message": "Wiadomość",
  "composer.queue": "Dodaj wiadomość do kolejki",
  "composer.send": "Wyślij wiadomość",
  "composer.stop": "Zatrzymaj asystenta",
  "composer.showCall": "Pokaż połączenie głosowe",
  "composer.startCall": "Rozpocznij połączenie głosowe",
  "composer.callBot": "Zadzwoń do tego asystenta",
  "composer.callUnsupported":
    "Połączenia głosowe wymagają mikrofonu i bezpiecznego połączenia (HTTPS)",
  "composer.speak": "Podyktuj wiadomość",
  "composer.dictateTitle": "Powiedz wszystko, co masz do zrobienia",
  "composer.attach": "Dołącz plik",
  "composer.moreUnavailable": "Dodatkowe opcje wiadomości są niedostępne",
  "composer.messageNamed": "{name} – napisz wiadomość",
  "chat.botsError": "Nie udało się wczytać Twoich asystentów. Odśwież stronę.",
  "chat.noBots": "Nie ma jeszcze żadnych asystentów.",
  "chat.conversationError": "Nie udało się wczytać rozmowy. Odśwież stronę.",
  "chat.stillStarting":
    "Rozmowa jeszcze się uruchamia. Spróbuj ponownie za chwilę.",
  "chat.startError": "Nie udało się rozpocząć rozmowy. Spróbuj ponownie.",
  "attention.questions": {
    one: "{count} pytanie",
    few: "{count} pytania",
    many: "{count} pytań",
    other: "{count} pytań",
  },
  "attention.approvals": {
    one: "{count} zatwierdzenie",
    few: "{count} zatwierdzenia",
    many: "{count} zatwierdzeń",
    other: "{count} zatwierdzeń",
  },
  "attention.handoffs": {
    one: "{count} przekazanie utknęło",
    few: "{count} przekazania utknęły",
    many: "{count} przekazań utknęło",
    other: "{count} przekazań utknęło",
  },
  "attention.unread": {
    one: "{count} nieprzeczytana rozmowa",
    few: "{count} nieprzeczytane rozmowy",
    many: "{count} nieprzeczytanych rozmów",
    other: "{count} nieprzeczytanych rozmów",
  },
  "attention.needYou": {
    one: "{count} sprawa czeka na Ciebie",
    few: "{count} sprawy czekają na Ciebie",
    many: "{count} spraw czeka na Ciebie",
    other: "{count} spraw czeka na Ciebie",
  },
  "attention.open": "{summary}. Otwórz asystentów, żeby się nimi zająć.",
  "attention.unreadMessages": "Nieprzeczytane wiadomości",
  "bots.new": "Nowy asystent",
  "bots.purpose":
    "Twoi asystenci i ci, których udostępniono Tobie. Zobacz, co każdy z nich robi i czego od Ciebie potrzebuje.",
  "bots.loadError": "Nie udało się wczytać Twoich asystentów. Odśwież stronę.",
  "bots.needsYou": "Potrzebują Ciebie",
  "bots.pinned": "Przypięte",
  "bots.yours": "Twoi",
  "bots.shared": "Udostępnieni Ci",
  "bots.allPinned": "Wszyscy Twoi asystenci są przypięci wyżej.",
  "bots.allNeedYou": "Wszyscy Twoi asystenci są w sekcji „Potrzebują Ciebie”.",
  "bots.none":
    "Nie masz jeszcze żadnych asystentów. Utwórz pierwszego przyciskiem „Nowy asystent”.",
  "bots.nobodyShared": "Nikt jeszcze nie udostępnił Ci asystenta.",
  "bots.hide": "Ukryj",
  "bots.show": "Pokaż",
  "bots.hidden": "Ukryte",
  "bots.hiddenDescription": {
    one: "{count} asystent ukryty przez Ciebie. Zmienia się tylko Twoja lista.",
    few: "{count} asystenci ukryci przez Ciebie. Zmienia się tylko Twoja lista.",
    many: "{count} asystentów ukrytych przez Ciebie. Zmienia się tylko Twoja lista.",
    other:
      "{count} asystentów ukrytych przez Ciebie. Zmienia się tylko Twoja lista.",
  },
  "bots.paused": "Wstrzymani",
  "bots.message": "Napisz",
  "bots.wroteIn": {
    one: "{name}: nowe wiadomości w {count} rozmowie, której nie przeczytano.",
    few: "{name}: nowe wiadomości w {count} rozmowach, których nie przeczytano.",
    many: "{name}: nowe wiadomości w {count} rozmowach, których nie przeczytano.",
    other:
      "{name}: nowe wiadomości w {count} rozmowach, których nie przeczytano.",
  },
  "bots.readNewest": "Przeczytaj najnowszą",
  "bots.resuming": "Wznawianie…",
  "bots.pausedResume": "Wstrzymany. Wznów",
  "botPage.purpose": "Co ten asystent robi dla Ciebie i jak jest ustawiony.",
  "botPage.fallbackTitle": "Asystent",
  "botPage.openError":
    "Nie udało się otworzyć tego asystenta. Być może nie jest Ci udostępniony.",
  "profile.forYou": "Dla Ciebie",
  "profile.settingsError":
    "Nie udało się wczytać ustawień tego asystenta. Odśwież stronę.",
  "profile.active": "Aktywny",
  "profile.pausedDescription":
    "Wstrzymany. Nic nie działa dla Ciebie, dopóki go nie włączysz.",
  "profile.activeDescription":
    "Prowadzi dla Ciebie rutyny, obowiązki, przekazania i ponaglenia.",
  "profile.notifications": "Powiadomienia",
  "profile.notifyDescription":
    "{level}. Liczniki w pasku bocznym są zawsze widoczne.",
  "profile.notify.all": "Wszystko",
  "profile.notify.needsInput": "Tylko gdy potrzebuje Ciebie",
  "profile.notify.none": "Nic (tylko liczniki)",
  "profile.browserNotifications": "Powiadomienia przeglądarki",
  "profile.browserOff":
    "Wyłączone w tej przeglądarce. Włącz je, aby wiedzieć, kiedy asystent potrzebuje Ciebie.",
  "profile.turnOn": "Włącz",
  "profile.startConversation": "Rozpocznij rozmowę.",
  "stalled.what": "{name}: nie dokończono zadania „{task}”.",
  "stalled.why": "Powód: {reason}.",
  "stalled.retryError":
    "Nie udało się spróbować ponownie. Być może już działa.",
  "stalled.dismissError": "Nie udało się tego odrzucić. Być może już działa.",
  "stalled.dismissing": "Odrzucanie…",
  "stalled.dismissed": "Odrzucone",
  "stalled.dismiss": "Odrzuć",
  "stalled.retrying": "Ponawianie…",
  "stalled.queued": "Ponownie w kolejce",
  "stalled.retry": "Spróbuj ponownie",
  "stalled.open": "Otwórz rozmowę",
  "dash.title": "Pulpit",
  "dash.notAvailable": "Jeszcze niedostępne",
  "dash.tokensNotCounted": "Dziś nie policzono jeszcze żadnej wymiany.",
  "dash.countsUnavailable": "Liczniki tokenów są teraz niedostępne.",
  "dash.enginesLink": "Zarządzaj silnikami",
  "dash.teamLink": "Wszyscy członkowie",
  "dash.waitingForYou": "Czeka na Ciebie",
  "dash.available": "Dostępny",
  "dash.loading": "Wczytywanie zespołu…",
  "dash.nothingWaits": "Nic nie czeka na Ciebie.",
  "dash.thingsWait": {
    one: "{count} sprawa czeka na Ciebie.",
    few: "{count} sprawy czekają na Ciebie.",
    many: "{count} spraw czeka na Ciebie.",
    other: "{count} spraw czeka na Ciebie.",
  },
  "dash.partialCount": "{reported} z {turns} prób podało liczbę tokenów",
  "dash.inputPlusOutput": "Wejście plus wyjście, tak jak podał każdy silnik",
  "dash.nothingSaved": "Dziś nic jeszcze nie przeszło przez darmowy silnik",
  "dash.firstFor": {
    one: "pierwszy dla {count} członka",
    few: "pierwszy dla {count} członków",
    many: "pierwszy dla {count} członków",
    other: "pierwszy dla {count} członków",
  },
  "dash.members": {
    one: "{count} członek",
    few: "{count} członkowie",
    many: "{count} członków",
    other: "{count} członków",
  },
  "dash.indicators": "Wskaźniki",
  "dash.tokensToday": "Tokeny dzisiaj",
  "dash.savedToday": "Zaoszczędzone dziś dzięki darmowym silnikom",
  "dash.waitingSub": "Pytania, zatwierdzenia i utknięte przekazania",
  "dash.nextRoutine": "Następna rutyna",
  "dash.noRoutine": "Żadna rutyna nie jest zaplanowana.",
  "dash.team": "Zespół",
  "dash.engines": "Silniki",
  "dash.noEngine": "Żaden silnik nie jest jeszcze skonfigurowany.",
  "dash.perMemberAria": "Tokeny na członka",
  "dash.perMember": "Tokeny na członka, dziś",
  "dash.foot":
    "Liczby to dane podane przez każdy silnik, w dniach UTC. Dziennik ostatniej aktywności i wskaźnik limitu planu nie są jeszcze dostępne.",
  "voice.heardNothing":
    "Nic nie słychać. Dotknij mikrofonu, aby spróbować ponownie, albo napisz.",
  "voice.tapWhenDone": "Dotknij mikrofonu, gdy skończysz",
  "voice.discard": "Odrzuć",
  "voice.start": "Rozpocznij dyktowanie",
  "voice.stopAndSend": "Zakończ dyktowanie i wyślij",
  "voice.typeInstead": "Napisz zamiast tego",
  "voice.retry": "Ponów",
  "voice.recordAgain": "Nagraj ponownie",
  "voice.writing": "Zapisuję to, co powiedziano…",
  "voice.listeningStop": "Słucham… Zatrzymam się, gdy zrobisz przerwę",
  "voice.listening": "Słucham, zacznij mówić",
  "voice.permission": "Czekam na zgodę na mikrofon…",
  "voice.widget.unavailable": "Połączenie niedostępne",
  "voice.widget.connecting": "Łączenie…",
  "voice.widget.speaking": "{name} mówi",
  "voice.widget.working": "Pracuje nad Twoją prośbą",
  "voice.widget.muted": "Twój mikrofon jest wyciszony",
  "voice.widget.listening": "Słucha Cię",
  "voice.widget.ready": "Gotowy, kiedy Ty będziesz",
  "voice.widget.label": "Rozmowa głosowa z {name}",
  "voice.widget.duration": "Czas rozmowy",
  "voice.widget.expand": "Rozwiń rozmowę głosową",
  "voice.widget.expandTitle": "Rozwiń rozmowę",
  "voice.widget.end": "Zakończ rozmowę głosową",
  "voice.widget.endTitle": "Zakończ rozmowę",
  "voice.widget.returnChat": "Wróć do czatu",
  "voice.widget.returnChatTitle": "Wróć do czatu · rozmowa zostaje otwarta",
  "voice.widget.settings": "Ustawienia rozmowy",
  "voice.widget.captions": "Pokaż napisy na żywo",
  "voice.widget.captionsEmpty":
    "Mów, kiedy zechcesz. Ta rozmowa jest częścią tej konwersacji.",
  "voice.widget.you": "Ty",
  "voice.widget.youMuted": "Ty · mikrofon wyciszony",
  "voice.widget.youNamed": "{name} (Ty)",
  "voice.widget.mute": "Wycisz mikrofon",
  "voice.widget.unmute": "Włącz mikrofon",
  "voice.widget.muteTitle":
    "Wycisz mikrofon · nadal będziesz słyszeć asystenta",
  "voice.session.slow":
    "Połączenie trwało zbyt długo. Sprawdź uprawnienie do mikrofonu i spróbuj ponownie.",
  "voice.session.timeLimit":
    "Ta rozmowa osiągnęła limit 15 minut. Możesz rozpocząć nową.",
  "voice.session.muteFailed":
    "Nie udało się zmienić ustawienia mikrofonu. Zadzwoń ponownie.",
  "voice.session.lost": "Połączenie głosowe zostało utracone.",
  "voice.session.startFailed": "Nie udało się rozpocząć rozmowy głosowej.",
  "voice.session.transcriptLimit":
    "Ta rozmowa osiągnęła limit transkrypcji. Rozpocznij nową rozmowę, aby kontynuować.",
  "voice.session.responseFailed":
    "Usługa głosowa nie mogła dokończyć odpowiedzi. Zadzwoń ponownie.",
  "voice.session.serviceError":
    "Usługa głosowa zgłosiła błąd. Zakończ rozmowę i spróbuj ponownie.",
  "voice.webrtc.unsupported":
    "Ta przeglądarka nie obsługuje rozmów głosowych WebRTC.",
  "voice.webrtc.playback":
    "Odtwarzanie dźwięku zostało zablokowane. Zezwól na dźwięk w przeglądarce, a potem zadzwoń ponownie.",
  "voice.webrtc.lost":
    "Połączenie głosowe zostało utracone. Czat nadal jest dostępny. Zadzwoń ponownie, aby połączyć się na nowo.",
  "voice.webrtc.micGone":
    "Mikrofon został odłączony. Sprawdź go i zadzwoń ponownie.",
  "voice.webrtc.channelFailed":
    "Połączenie głosowe się nie powiodło. Zadzwoń ponownie.",
  "voice.webrtc.ended":
    "Rozmowa głosowa się zakończyła. Możesz zadzwonić ponownie.",
  "voice.webrtc.unreadable":
    "Usługa głosowa zwróciła nieczytelne zdarzenie. Zadzwoń ponownie.",
  "voice.webrtc.connectFailed":
    "Nie udało się nawiązać rozmowy głosowej. Spróbuj ponownie.",
  "voice.webrtc.invalid":
    "Usługa głosowa zwróciła nieprawidłowe połączenie. Spróbuj ponownie.",
  "voice.webrtc.notConnected": "Rozmowa głosowa nie jest już połączona.",
  "voice.websocket.audio":
    "Ta przeglądarka nie mogła uruchomić dźwięku rozmowy. Zezwól na dźwięk i spróbuj ponownie.",
  "voice.websocket.config": "Nieprawidłowa konfiguracja połączenia głosowego.",
  "voice.websocket.address": "Nieobsługiwany adres usługi głosowej.",
  "voice.websocket.startFailed": "Nie udało się rozpocząć rozmowy głosowej.",
  "voice.websocket.connect":
    "Nie udało się połączyć z Grok Voice. Sprawdź połączenie i spróbuj ponownie.",
  "voice.websocket.closed":
    "Połączenie głosowe zostało zamknięte. Czat nadal jest dostępny.",
  "voice.websocket.notConnected": "Rozmowa głosowa nie jest już połączona.",
  "voice.websocket.invalid":
    "Usługa głosowa wysłała nieprawidłowy dźwięk lub sterowanie. Zadzwoń ponownie.",
  "voice.websocket.slow":
    "Twoje połączenie jest zbyt wolne dla dźwięku na żywo. Zadzwoń ponownie.",
  "voice.websocket.micGone":
    "Mikrofon został odłączony. Sprawdź go i zadzwoń ponownie.",
  "voice.connection.unsupported":
    "Rozmowy głosowe wymagają obsługiwanej przeglądarki oraz HTTPS lub localhost.",
  "voice.connection.unavailable":
    "Rozmowy głosowe są niedostępne. Sprawdź konfigurację głosu we wdrożeniu.",
  "voice.connection.transport":
    "To wdrożenie używa nieobsługiwanego połączenia głosowego.",
  "dictation.controls.dictate": "Podyktuj wiadomość",
  "dictation.controls.cancel": "Anuluj dyktowanie",
  "dictation.controls.transcribing": "Transkrypcja…",
  "dictation.controls.listening": "Słucham",
  "dictation.controls.duration": "Czas nagrania",
  "dictation.controls.stop": "Zatrzymaj i przepisz",
  "dictation.controls.stopTitle": "Zatrzymaj i dodaj do szkicu",
  "dictation.controls.send": "Przepisz i wyślij",
  "dictation.recording.secure":
    "Mikrofon działa tylko na bezpiecznej stronie. Otwórz FreeDuet na komputerze, na którym działa (localhost), albo poproś osobę, która go prowadzi, o ustawienie go za https.",
  "dictation.recording.noRecorder":
    "Ta przeglądarka nie może nagrywać dźwięku. Spróbuj z aktualnym Chrome, Edge, Firefox lub Safari.",
  "dictation.recording.noFormat":
    "Ta przeglądarka nie może nagrać dźwięku w obsługiwanym formacie.",
  "dictation.recording.tooLarge":
    "Nagranie jest zbyt duże. Spróbuj krótszej wiadomości.",
  "dictation.recording.stopped":
    "Mikrofon przestał nagrywać. Spróbuj ponownie.",
  "dictation.recording.interrupted":
    "Nagrywanie zostało przerwane. Spróbuj ponownie.",
  "dictation.recording.empty":
    "Nagranie jest puste lub nieobsługiwane. Nagraj ponownie.",
  "dictation.recording.noSpeech": "Nie wykryto mowy. Spróbuj nagrać ponownie.",
  "dictation.recording.failed":
    "Transkrypcja się nie powiodła. Spróbuj ponownie.",
  "dictation.session.denied":
    "Odmówiono dostępu do mikrofonu. Zezwól na niego w przeglądarce i spróbuj ponownie.",
  "dictation.session.startFailed":
    "Nie udało się rozpocząć nagrywania. Sprawdź mikrofon i spróbuj ponownie.",
  "dictation.session.finishFailed":
    "Nie udało się zakończyć nagrywania. Nagraj ponownie.",
  "dictation.session.transcribeFailed":
    "Transkrypcja się nie powiodła. Spróbuj ponownie.",
  "home.bots": "Poznaj swój zespół i zarządzaj każdym asystentem.",
  "home.capabilities": "Umiejętności i pamięć.",
  "home.connectionsLabel": "Konta, aplikacje i reguły poczty",
  "home.connections": "Połącz konto, aplikację albo pocztę.",
  "home.setupLabel": "Lista konfiguracji",
  "home.setup": "Zobacz, co jest skonfigurowane, a co zostało.",
  "home.approvalsLabel": "Reguły zatwierdzania i Full access",
  "home.approvals": "Co asystent może zrobić bez Twojej zgody.",
  "home.passwordsLabel": "Hasła",
  "home.passwords": "Hasła, z których może korzystać Twój zespół.",
  "home.routines": "Prace, które powtarzają się same, i widok tygodnia.",
  "home.notifications": "Gdzie docierają do Ciebie aktualizacje.",
  "home.admin":
    "Komputery, dane logowania, granice dostępu, osoby i rejestr zdarzeń.",
  "home.engines":
    "Kto odpowiada za każdego asystenta, w jakiej kolejności i ile dziś zużył. Twój abonament zostaje pierwszy, dopóki nie zmienisz kolejności.",
  "home.safety": "Bezpieczeństwo",
  "home.jobs": "Zadania",
  "home.system": "System",
  "settings.description":
    "Zarządzaj zespołem, połączonymi kontami i własnymi preferencjami.",
  "settings.sections": "Sekcje ustawień",
  "settings.workspace": "Przestrzeń robocza",
  "settings.preferences": "Preferencje",
  "settings.devices": "Urządzenia i informacje",
  "settings.appearance": "Wygląd",
  "settings.matchPhone": "Jak w telefonie",
  "settings.light": "Jasny",
  "settings.dark": "Ciemny",
  "settings.voice": "Głos",
  "settings.shortcuts": "Skróty klawiaturowe",
  "language.section": "Język",
  "language.title": "Język aplikacji",
  "language.description":
    "Język menu i przycisków. Twój zespół pisze do Ciebie w języku ustawionym w czacie.",
  "language.auto": "Automatyczny (przeglądarka)",
  "settings.descriptionPlain": "Jak {product} wygląda i działa dla Ciebie.",
  "wide.yourTeam": "Twój zespół",
  "wide.team": "Zespół",
  "wide.stateWaiting": "Czeka na Ciebie",
  "wide.stateWorking": "Pracuje nad tym",
  "wide.memberLabel": "{name}, {line}",
  "chat.continue.button": "Kontynuuj",
  "chat.continue.buttonChecked": "Sprawdź i kontynuuj",
  "chat.continue.warning":
    "Niektóre działania mogły już zostać wykonane. Sprawdź to przed kontynuowaniem.",
  "chat.continue.noResult": "brak wyniku",
  "chat.continue.handoff": "Pytanie do współpracownika",
  "chat.continue.otherAction": "Inne działanie",
  "chat.continue.message":
    "Kontynuuj od miejsca, w którym skończyłeś. Nie powtarzaj tego, co już napisałeś.",
  "chat.continue.messageChecked":
    "Kontynuuj od miejsca, w którym skończyłeś. Najpierw sprawdź, co już zostało zrobione. Nie powtarzaj działania, które mogło już zostać wykonane; jeśli nie da się tego ustalić, zapytaj mnie.",
  "chat.continue.notSent":
    "Nic nie zostało wysłane. Odśwież stronę i sprawdź rozmowę.",
  "chat.loadingConversation": "Wczytywanie tej rozmowy",
  "chat.readAloud": "Przeczytaj na głos",
  "chat.stopReading": "Zatrzymaj czytanie",
  "chat.listen": "Posłuchaj",
  "chat.stopListening": "Przestań słuchać",
  "chat.thinking": "Myślę…",
  "chat.step.thinking": "Zastanawiam się nad tym",
  "chat.step.stillWorking": "Nadal nad tym pracuję",
  "chat.step.takingLonger": "Trwa to dłużej niż zwykle",
  "chat.step.searchEmail": "Przeszukuję pocztę",
  "chat.step.readEmail": "Czytam pocztę",
  "chat.step.calendar": "Sprawdzam kalendarz",
  "chat.step.searchWeb": "Szukam w sieci",
  "chat.step.readWeb": "Czytam stronę",
  "chat.step.browser": "Pracuję w przeglądarce",
  "chat.step.sendEmail": "Wysyłam wiadomość",
  "chat.step.startTask": "Uruchamiam zadanie",
  "chat.step.memory": "Sprawdzam pamięć",
  "chat.step.working": "Pracuję nad tym",
  "chat.queued": "W kolejce",
  "chat.removeQueued": "Usuń wiadomość z kolejki: {what}",
  "chat.remove": "Usuń",
  "chat.routineRan": "Rutyna została uruchomiona.",
  "chat.firstDayYes": "Brzmi dobrze",
  "chat.firstDayNo": "Coś jest nie tak",
  "chat.tryingAgain": "Próbuję ponownie.",
  "chat.responsibilityRan": "Obowiązek został uruchomiony.",
  "chat.trigger": "Wyzwalacz:",
  "chat.details": "Szczegóły",
  "chat.via": "przez {source}",
  "chat.untitledFile": "Plik bez nazwy",
  "chat.attachment": "Załącznik",
  "chat.attachmentLower": "załącznik",
  "chat.attachmentNamed": "Załącznik: {name}",
  "chat.unavailableNamed": "Plik {name} jest niedostępny.",
  "chat.unavailable": "Ten załącznik jest niedostępny.",
  "chat.openNamed": "Otwórz {name}",
  "chat.close": "Zamknij",
  "chat.generatedInterface": "Wygenerowany interfejs tego asystenta",
  "chat.usedBrowser": "Użyto przeglądarki",
  "chat.hostAndMore": "{host} i {amount} więcej",
  "chat.searchedWeb": "przeszukano internet",
  "chat.readPages": {
    one: "przeczytano {amount} stronę",
    few: "przeczytano {amount} strony",
    many: "przeczytano {amount} stron",
    other: "przeczytano {amount} strony",
  },
  "chat.browsedPages": {
    one: "przejrzano {amount} stronę",
    few: "przejrzano {amount} strony",
    many: "przejrzano {amount} stron",
    other: "przejrzano {amount} strony",
  },
  "chat.usedBrowserPhrase": "użyto przeglądarki",
  "chat.usedNamed": "użyto {name}",
  "chat.usedConnectors": {
    one: "użyto {amount} łącznik",
    few: "użyto {amount} łączniki",
    many: "użyto {amount} łączników",
    other: "użyto {amount} łącznika",
  },
  "chat.usedTools": {
    one: "użyto {amount} narzędzie",
    few: "użyto {amount} narzędzia",
    many: "użyto {amount} narzędzi",
    other: "użyto {amount} narzędzia",
  },
  "chat.andJoin": "{head} i {last}",
  "chat.inProgress": "W toku",
  "chat.waitingForYou": "Czeka na Ciebie",
  "chat.notCompleted": "Nie ukończono",
  "chat.blocked": "Zablokowane",
  "chat.didntWork": "Nie zadziałało",
  "chat.couldntFinishStep": "Nie udało się dokończyć tego kroku.",
  "chat.issues": {
    one: "{amount} problem",
    few: "{amount} problemy",
    many: "{amount} problemów",
    other: "{amount} problemu",
  },
  "settings.addRepository": "Dodaj repozytorium",
  "settings.approvals": "Zatwierdzenia",
  "settings.appsSharedBots":
    "Aplikacje, z których mogą korzystać udostępnieni Ci asystenci",
  "settings.backToApp": "Wróć do aplikacji",
  "settings.cancel": "Anuluj",
  "settings.cannotMakeCode":
    "Kod tworzy się w przeglądarce sparowanej z komputerem. Ta przeglądarka nie może go utworzyć.",
  "settings.cantLink":
    "Nie możesz jeszcze połączyć konta {provider}. Najpierw musi to ustawić administrator.",
  "settings.changesDescription":
    "Ustawienia, które asystent zmienił w czacie. Cofnięcie przywraca poprzednią wartość przez siedem dni i tylko wtedy, gdy ustawienie ma nadal wartość, którą ustawiła ta zmiana.",
  "settings.changesEmpty": "Nie zmieniono jeszcze niczego w czacie.",
  "settings.changesLoading": "Wczytywanie zmian…",
  "settings.changesTitle": "Zmiany wprowadzone w czacie",
  "settings.charactersOf": "{used} z {limit} znaków",
  "settings.checkLinkError":
    "Nie udało się sprawdzić, czy możesz połączyć to konto: {error}",
  "settings.code": "Kod",
  "settings.codeExpires": "Kod działa jeden raz i wygasa za 10 minut.",
  "settings.codeRanOut": "Ten kod wygasł. Utwórz nowy.",
  "settings.componentsGallery": "Galeria komponentów",
  "settings.computer": "Komputer",
  "settings.connect": "Połącz",
  "settings.connectEvents": "Połącz zdarzenia",
  "settings.connectNamed": "Połącz {name}",
  "settings.copied": "Skopiowano",
  "settings.copy": "Kopiuj",
  "settings.copyFailed":
    "Nie udało się skopiować. Zaznacz kod i skopiuj go ręcznie.",
  "settings.deliveriesEmpty": "Nie ma jeszcze żadnych dostaw.",
  "settings.deliveriesTitle": "Ostatnie dostawy",
  "settings.deploymentOwn": "ustawienie wdrożenia",
  "settings.devicesDescription":
    "Zaloguj się w aplikacji {product} na telefonie i włącz powiadomienia, aby dodać je tutaj.",
  "settings.devicesEmpty": "Nie ma jeszcze żadnych urządzeń.",
  "settings.devicesTitle": "Twoje urządzenia",
  "settings.disconnect": "Rozłącz",
  "settings.disconnectError": "Nie udało się rozłączyć {name}: {error}",
  "settings.disconnectNamed": "Rozłącz {name}",
  "settings.done": "Gotowe",
  "settings.emphasisBot": "Nazwa asystenta",
  "settings.emphasisConversation": "Tytuł rozmowy",
  "settings.emphasisDescription":
    "Wybierz, która linia ma się wyróżniać na pasku bocznym.",
  "settings.emphasisPreview": "Podgląd listy wiadomości",
  "settings.emphasisTitle": "Wyróżnienie na liście wiadomości",
  "settings.general": "Ogólne",
  "settings.githubConnectError": "Nie udało się połączyć z GitHubem: {error}",
  "settings.githubLinkFailed":
    "Nie udało się połączyć Twojego konta GitHub. Spróbuj ponownie.",
  "settings.githubLinked": "Twoje konto GitHub jest połączone.",
  "settings.githubTaken":
    "To konto GitHub jest połączone z kimś innym w {product}. Zaloguj się w GitHubie na inne konto i spróbuj ponownie albo poproś administratora.",
  "settings.kindDecision": "Decyzje",
  "settings.kindDecisionDescription":
    "Zatwierdzenia, których asystent potrzebuje, zanim podejmie działanie.",
  "settings.kindProgress": "Postęp",
  "settings.kindProgressDescription":
    "Odpowiedzi i wyniki z pracy, której nie śledzisz.",
  "settings.kindQuestion": "Pytania",
  "settings.kindQuestionDescription":
    "Pytania, które asystent Ci zadał i na które czeka.",
  "settings.languageChanged":
    "Twój język dla zespołu zmienił się: {from} → {to}",
  "settings.lastSeen": "ostatnio widziano {when}",
  "settings.levelAll": "wszystko",
  "settings.levelNeedsInput": "tylko gdy potrzebuje Ciebie",
  "settings.linkBroughtCode":
    "Link zawiera kod. Nazwij tę przeglądarkę i kliknij „Sparuj”.",
  "settings.linkSlack": "Połącz konto Slack",
  "settings.linked": "Połączone",
  "settings.loadAccountError": "Nie udało się wczytać Twojego konta: {error}",
  "settings.loading": "Wczytywanie…",
  "settings.localAddress":
    "Ten adres działa tylko na tym komputerze. Telefon potrzebuje adresu, pod którym FreeDuet jest dostępny z zewnątrz; otwórz go w telefonie i wpisz kod w Ustawieniach.",
  "settings.madeWhen": "utworzono {when}",
  "settings.makeCode": "Utwórz kod",
  "settings.memberAdded": "{member} jest już w Twoim zespole.",
  "settings.name": "Nazwa",
  "settings.nameChanged":
    "{bot}: Twoja nazwa dla niego zmieniła się: {from} → {to}",
  "settings.nameOwn": "własna nazwa",
  "settings.needsReconnect": "Wymaga ponownego połączenia",
  "settings.needsReconnectHandle": "Wymaga ponownego połączenia · @{handle}",
  "settings.noItalianVoice":
    "Na tym komputerze nie ma lokalnego włoskiego głosu, więc odpowiedzi nie mogą być tu czytane na głos.",
  "settings.notLinked": "Nie połączono",
  "settings.notSetUp": "Nie skonfigurowano",
  "settings.notifyChanged": "{bot}: powiadomienia zmieniły się: {from} → {to}",
  "settings.pairThisDescription":
    "Na komputerze, na którym działa FreeDuet, otwórz Ustawienia i naciśnij „Utwórz kod” w sekcji „Sparuj telefon lub inną przeglądarkę”. Potem otwórz pokazany link albo wpisz tutaj kod.",
  "settings.pairThisTitle": "Sparuj tę przeglądarkę",
  "settings.pairedDescription":
    "Sparowany telefon lub inna przeglądarka działa jak ta. Po odwołaniu urządzenie zostaje odcięte przy następnym żądaniu i wylogowane.",
  "settings.pairedDone": "Ta przeglądarka jest sparowana z komputerem.",
  "settings.pairedTitle": "Sparuj telefon lub inną przeglądarkę",
  "settings.phone": "Telefon",
  "settings.phoneOrBrowser": "Telefon lub inna przeglądarka",
  "settings.qrLabel": "Kod QR z linkiem do sparowania",
  "settings.readAloudDescription":
    "Dodaje przycisk „Przeczytaj na głos” pod każdą odpowiedzią asystenta. Używa głosu tylko na tym komputerze i nic nigdzie nie jest wysyłane.",
  "settings.readAloudTitle": "Czytaj odpowiedzi na głos",
  "settings.privacy": "Prywatność",
  "settings.maskingTitle":
    "Ukrywaj klucze i dane osobowe przed silnikami w chmurze",
  "settings.maskingDescription":
    "Klucze, hasła, adresy e-mail i numery kart są zastępowane znacznikami, zanim zapytanie trafi do silnika w chmurze, i przywracane w odpowiedzi. Dotyczy to także Claude Code z Twoim własnym planem: FreeDuet ukrywa je w tekście i wynikach narzędzi, które przekazuje Claude Code, i przywraca, zanim cokolwiek zostanie pokazane lub wykonane. Nieobjęte: obrazy, lista narzędzi i sekrety w postaci, której FreeDuet nie rozpoznaje. Darmowe silniki bez klucza lub działające na tym komputerze albo w Twojej sieci domowej pozostają bez zmian.",
  "settings.maskingSaveError": "Nie udało się zapisać tego ustawienia.",
  "settings.planCapSection": "Plan Claude",
  "settings.planCapTitle":
    "Przestań używać Claude Code przy tym udziale tygodnia planu",
  "settings.planCapDescription":
    "Gdy zużycie planu w tygodniu osiągnie ten udział, FreeDuet przestaje używać Claude Code z Twoim planem do końca tygodnia, a członkowie przechodzą do następnego silnika swojego łańcucha. Plan podaje jeden udział dla całego dostępu, razem z Twoją własną pracą: FreeDuet nie widzi reszty, a plan nie podaje limitu w tokenach. To nie dodaje płatnego silnika do żadnego łańcucha: płatny silnik działa tylko wtedy, gdy sam go włączysz, z własnymi limitami. Domyślnie wyłączone. Dotyczy tylko tur członków, nie małych wywołań pomocniczych.",
  "settings.planCapOff": "Wyłączone",
  "settings.planCapUse":
    "Zużycie planu w tym tygodniu: {percent}. Tydzień kończy się {time}.",
  "settings.planCapHeld": "Wstrzymany dla FreeDuet do {time}.",
  "settings.planCapNoReading":
    "W tym tygodniu nie ma jeszcze odczytu: pojawi się po następnej turze z Claude Code.",
  "settings.planCapSaveError": "Nie udało się zapisać tego ustawienia.",
  "settings.planCapNotInForce":
    "Limit nie działa teraz: FreeDuet nie mógł uruchomić routera silników.",
  // D337: step titles of Dax's tools, and the note that Italian is read by Google.
  "tool.title.market_snapshot": "Migawka rynku",
  "tool.title.paper_order": "Zlecenie symulowane",
  "tool.title.paper_portfolio": "Symulowany portfel",
  // D337: the own tools' step words (lib/plugins/tool-name.ts), read by the step line and the pill.
  "tool.own.show_app_access.running": "Sprawdzam twoje aplikacje",
  "tool.own.show_app_access.done": "Sprawdziłem twoje aplikacje",
  "tool.own.morning_brief.running": "Czytam pocztę i kalendarz",
  "tool.own.morning_brief.done": "Przeczytałem pocztę i kalendarz",
  "tool.own.add_tasks.running": "Dodaję do twoich zadań",
  "tool.own.add_tasks.done": "Dodano do twoich zadań",
  "tool.own.make_page.running": "Przygotowuję to",
  "tool.own.make_page.done": "Przygotowano",
  "tool.own.offer_task.running": "Dodaję zadanie",
  "tool.own.offer_task.done": "Dodano zadanie",
  "tool.own.start_task.running": "Uruchamiam zadanie",
  "tool.own.start_task.done": "Uruchomiono zadanie",
  "tool.own.recall_personal_memory.running": "Sprawdzam pamięć",
  "tool.own.recall_personal_memory.done": "Sprawdzono pamięć",
  "tool.own.engines_overview.running": "Czytam stronę Silniki",
  "tool.own.engines_overview.done": "Przeczytałem stronę Silniki",
  "tool.own.sort_notes.running": "Porządkowanie notatek",
  "tool.own.sort_notes.done": "Uporządkowano notatki",
  "tool.own.propose_skill.running": "Przygotowywanie umiejętności",
  "tool.own.propose_skill.done": "Przygotowano umiejętność",
  "tool.own.remember_personal_fact.running": "Zapisuję w pamięci",
  "tool.own.remember_personal_fact.done": "Zapisano w pamięci",
  "tool.personal.searchEmail.running": "Przeszukuję pocztę",
  "tool.personal.searchEmail.done": "Przeszukano pocztę",
  "tool.personal.searchEmail.plain": "Przeszukaj pocztę",
  "tool.research.search": "Szukaj w sieci",
  "tool.research.fetch": "Czytaj strony internetowe",
  "engines.name.localModels": "Modele lokalne",
  "shell.activity.handoffDelegated": "Przekazano do: {name}",
  "shell.activity.handoffAsked": "Zlecone przez: {name}",
  "tool.personal.readEmail.running": "Czytam pocztę",
  "tool.personal.readEmail.done": "Przeczytano pocztę",
  "tool.personal.readEmail.plain": "Czytaj pocztę",
  "tool.personal.calendar.running": "Sprawdzam kalendarz",
  "tool.personal.calendar.done": "Sprawdzono kalendarz",
  "tool.personal.calendar.plain": "Sprawdź kalendarz",
  "tool.personal.sendEmail.running": "Wysyłam wiadomość",
  "tool.personal.sendEmail.done": "Wysłano wiadomość",
  "tool.personal.sendEmail.plain": "Wyślij wiadomość",
  "tool.personal.sendEmail.waiting":
    "Czekam na twoją zgodę na wysłanie wiadomości",
  "settings.localVoiceTitle": "Lokalny głos Sofii",
  "settings.localVoiceIntro":
    "Odpowiedzi Sofii są czytane stałym głosem, utworzonym na tym komputerze. Włącz powyżej czytanie na głos, aby go usłyszeć.",
  "settings.localVoiceConfirmCheck":
    "Przeczytałem(-am) informację o licencji i potwierdzam pobranie ({size}).",
  "settings.localVoiceConfirmButton": "Potwierdź i pobierz",
  "settings.localVoiceCheckFirst":
    "Najpierw zaznacz pole: wtedy przycisk się włączy.",
  "settings.localVoiceDownloading": "Pobieranie głosu: {percent}%",
  "settings.localVoicePreparing":
    "Przygotowanie głosu. Może to potrwać minutę lub dwie.",
  "settings.localVoiceReady":
    "Gotowe. Sofia czyta odpowiedzi swoim lokalnym głosem.",
  "settings.localVoiceUnreachable":
    "Usługa głosu nie odpowiada na tym komputerze.",
  "settings.localVoiceError": "Głos nie wystartował: {error}",
  "settings.readAloudCloudItalian": "Włoski czyta Google (Gemini).",
  "settings.rename": "Zmień nazwę",
  "settings.repositories": "Repozytoria",
  "settings.repositoriesDescription":
    "Dodaj tu repozytorium, a potem dodaj w GitHubie webhook z poniższym adresem i tym samym sekretem. Jego zdarzenia, na przykład issues.opened, mogą wtedy uruchomić obowiązek.",
  "settings.repositoriesEmpty":
    "Nie ma jeszcze repozytoriów. Dodaj pierwsze przyciskiem „Dodaj repozytorium”.",
  "settings.repository": "Repozytorium",
  "settings.reset": "Resetuj",
  "settings.resetDescription":
    "Zapomnij wszystkie odpowiedzi, żeby każdy udostępniony asystent pytał ponownie.",
  "settings.resetDone":
    "Zresetowano. Każdy udostępniony asystent zapyta ponownie.",
  "settings.revoke": "Odwołaj",
  "settings.routingDescription":
    "Dokąd trafia każdy rodzaj aktualizacji, gdy Cię nie ma. {product} w przeglądarce zawsze pokazuje wszystko.",
  "settings.routingError":
    "Nie udało się wczytać tego, dokąd trafiają Twoje aktualizacje. Odśwież stronę.",
  "settings.routingTitle": "Dokąd trafiają aktualizacje",
  "settings.runsOut":
    "W telefonie zalogowanym na Twoje konto zeskanuj to albo otwórz link, albo wejdź w Ustawienia i wpisz kod. Działa jeden raz i wygasa za {time}.",
  "settings.sameSecret":
    "Użyj tego samego sekretu, gdy dodajesz webhook w GitHubie.",
  "settings.sampleBot": "Asystent ogólny",
  "settings.sampleTitle": "Zaplanuj przyszły tydzień",
  "settings.save": "Zapisz",
  "settings.saved": "Zapisano",
  "settings.saving": "Zapisywanie…",
  "settings.setup": "Konfiguracja",
  "settings.sharedBots": "Udostępnieni asystenci",
  "settings.sharedBotsDescription":
    "Udostępniony Ci asystent korzysta z aplikacji swojego właściciela. Z Twoich aplikacji korzysta tylko tam, gdzie w rozmowie wyrażono zgodę.",
  "settings.slackCodeError": "Nie udało się utworzyć kodu Slack: {error}",
  "settings.standingDescription":
    "Dotyczy każdego asystenta w każdej rozmowie. Rola asystenta mówi, co robi, a to, jak ma to robić, na przykład Twój styl pisania.",
  "settings.standingTitle": "Stałe instrukcje",
  "settings.switchLabel": "{kind} przez {transport}",
  "settings.thisBrowserTag": "(ta przeglądarka)",
  "settings.toneChanged": "{bot}: ton zmienił się: {from} → {to}",
  "settings.undo": "Cofnij",
  "settings.undoFailed": "Nie udało się cofnąć zmiany. Spróbuj ponownie.",
  "settings.undoGone": "Cofnięcie nie jest już możliwe",
  "settings.undoing": "Cofanie…",
  "settings.undone": "Cofnięto",
  "settings.webhookSecret": "Sekret webhooka",
  "settings.yourAccount": "Twoje konto",
  "bot.activity.kindRoutine": "Rutyna",
  "bot.activity.kindResponsibility": "Obowiązek",
  "bot.activity.kindHandoff": "Przekazane zadanie",
  "bot.activity.kindApproval": "Zatwierdzenie",
  "bot.activity.kindQuestion": "Pytanie",
  "bot.activity.kindFollowUp": "Kontynuacja",
  "bot.activity.needsYou": "potrzebuje Ciebie",
  "bot.activity.stop": "Zatrzymaj",
  "bot.activity.stopping": "Zatrzymywanie…",
  "bot.activity.cancelling": "Anulowanie…",
  "bot.activity.open": "Otwórz",
  "bot.activity.title": "Aktywność",
  "bot.activity.scheduled": "Zaplanowane",
  "bot.activity.completed": "Ukończone",
  "bot.activity.emptyInProgress": "Nic nie działa i nic nie czeka na Ciebie.",
  "bot.activity.emptyScheduled": "Nic nie jest zaplanowane.",
  "bot.activity.emptyCompleted": "Nic jeszcze się nie zakończyło.",
  "bot.activity.loadError":
    "Nie udało się wczytać aktywności tego asystenta. Odśwież stronę.",
  "bot.settings.heading": "Ustawienia tego asystenta",
  "bot.area.responsibilities": "Obowiązki",
  "bot.area.reaching": "Kontakt z Tobą",
  "bot.area.memory": "Pamięć",
  "bot.area.access": "Umiejętności i dostęp",
  "bot.area.sharing": "Udostępnianie",
  "bot.settings.activeCount": {
    one: "{count} aktywny",
    few: "{count} aktywne",
    many: "{count} aktywnych",
    other: "{count} aktywnego",
  },
  "bot.settings.noneActive": "Brak aktywnych",
  "bot.settings.ruleCount": {
    one: "{count} reguła",
    few: "{count} reguły",
    many: "{count} reguł",
    other: "{count} reguły",
  },
  "bot.settings.noRules": "Brak reguł",
  "bot.settings.routineCount": {
    one: "{count} rutyna",
    few: "{count} rutyny",
    many: "{count} rutyn",
    other: "{count} rutyny",
  },
  "bot.settings.noRoutines": "Brak rutyn",
  "bot.access.skillsDescription":
    "Włącz umiejętność, żeby używać jej z tym asystentem. Wpisz / w rozmowie, aby ją uruchomić.",
  "bot.access.yourSkills": "Twoje umiejętności",
  "bot.access.skillsError":
    "Nie udało się wczytać Twoich umiejętności. Odśwież stronę.",
  "bot.access.noSkills": "Nie ma jeszcze żadnych umiejętności.",
  "bot.access.writeOne": "Napisz jedną",
  "bot.access.title": "Z czego może korzystać",
  "bot.access.grantedDescription":
    "Aplikacje i umiejętności, z których ten asystent może korzystać, oraz to, czy każda aplikacja jest dla Ciebie gotowa. Nie może używać niczego innego.",
  "bot.access.grantedError":
    "Nie udało się wczytać tego, z czego ten asystent może korzystać. Odśwież stronę.",
  "bot.access.readyError":
    "Nie udało się sprawdzić, czy każda aplikacja jest dla Ciebie gotowa. Odśwież stronę.",
  "bot.access.noApps":
    "Nie ma jeszcze żadnych aplikacji. Dodać je musi administrator. Do tego czasu ten asystent może tylko rozmawiać z Tobą.",
  "bot.access.toolsAndMore": "{list} i {count} więcej",
  "bot.access.toolCount": {
    one: "{count} narzędzie",
    few: "{count} narzędzia",
    many: "{count} narzędzi",
    other: "{count} narzędzia",
  },
  "bot.access.skillLabel": "Umiejętność",
  "bot.access.manageNamed": "Zarządzaj: {title} w tym asystencie",
  "bot.reset.conversations": {
    one: "{count} rozmowa",
    few: "{count} rozmowy",
    many: "{count} rozmów",
    other: "{count} rozmowy",
  },
  "bot.reset.memorySources": {
    one: "{count} źródło pamięci",
    few: "{count} źródła pamięci",
    many: "{count} źródeł pamięci",
    other: "{count} źródła pamięci",
  },
  "bot.reset.memories": {
    one: "{count} zaimportowane wspomnienie",
    few: "{count} zaimportowane wspomnienia",
    many: "{count} zaimportowanych wspomnień",
    other: "{count} zaimportowanego wspomnienia",
  },
  "bot.reset.routines": {
    one: "{count} rutyna",
    few: "{count} rutyny",
    many: "{count} rutyn",
    other: "{count} rutyny",
  },
  "bot.reset.responsibilities": {
    one: "{count} obowiązek",
    few: "{count} obowiązki",
    many: "{count} obowiązków",
    other: "{count} obowiązku",
  },
  "bot.reset.followUps": {
    one: "{count} zaplanowana kontynuacja",
    few: "{count} zaplanowane kontynuacje",
    many: "{count} zaplanowanych kontynuacji",
    other: "{count} zaplanowanej kontynuacji",
  },
  "bot.reset.formedMemories": {
    one: "{count} wspomnienie, które utworzył",
    few: "{count} wspomnienia, które utworzył",
    many: "{count} wspomnień, które utworzył",
    other: "{count} wspomnienia, które utworzył",
  },
  "bot.reset.research": {
    one: "{count} badanie w tle",
    few: "{count} badania w tle",
    many: "{count} badań w tle",
    other: "{count} badania w tle",
  },
  "bot.reset.standing": {
    one: "{count} stałe zezwolenie",
    few: "{count} stałe zezwolenia",
    many: "{count} stałych zezwoleń",
    other: "{count} stałego zezwolenia",
  },
  "bot.reset.title": "Resetowanie: {name}",
  "bot.reset.description":
    "To usuwa wszystko, co {name} ma z Tobą. Rozmowy i dane innych osób zostają. Nie da się tego cofnąć.",
  "bot.reset.planError":
    "Nie udało się sprawdzić, co zostałoby usunięte. Spróbuj ponownie.",
  "bot.reset.done": "Gotowe. {name} zaczyna z Tobą od nowa.",
  "bot.reset.nothing": "Nie ma nic Twojego do usunięcia.",
  "bot.reset.willDelete": "Zostanie usunięte:",
  "bot.reset.sharedKept": {
    one: "{count} rozmowa jest udostępniona innym osobom lub asystentom i zostanie zachowana.",
    few: "{count} rozmowy są udostępnione innym osobom lub asystentom i zostaną zachowane.",
    many: "{count} rozmów jest udostępnionych innym osobom lub asystentom i zostanie zachowanych.",
    other:
      "{count} rozmowy są udostępnione innym osobom lub asystentom i zostaną zachowane.",
  },
  "bot.reset.memoriesKept":
    "Wspomnienia przekazane asystentowi osobiście zostają.",
  "bot.reset.resetting": "Resetowanie…",
  "bot.reset.submit": "Usuń i zresetuj",
  "bot.manage.pinnedAssigned":
    "Administrator przypisał Ci go. Zostaje na górze Twojej listy asystentów.",
  "bot.manage.pinnedOn":
    "Na górze Twojej listy asystentów. Zmienia się tylko Twoja lista.",
  "bot.manage.pinnedOff":
    "Przypnij na górze Twojej listy asystentów. Zmienia się tylko Twoja lista.",
  "bot.manage.hiddenAssigned":
    "Administrator przypisał Ci go. Nie możesz go ukryć.",
  "bot.manage.hiddenOn":
    "W sekcji „Ukryte” na Twojej liście asystentów. Zmienia się tylko Twoja lista.",
  "bot.manage.hiddenOff":
    "Ukryj go na Twojej liście asystentów. Zmienia się tylko Twoja lista.",
  "bot.manage.duplicate": "Duplikuj",
  "bot.manage.duplicateDescription":
    "Utwórz własną kopię. Jej rozmowy i klucze nie są kopiowane.",
  "bot.manage.resetDescription":
    "Usuń swoje rozmowy z tym asystentem, to, co pamięta o Tobie, i jego zaplanowaną pracę. Najpierw zobaczysz listę.",
  "bot.manage.delete": "Usuń",
  "bot.manage.deleteDescription":
    "Usuwa go dla wszystkich. Nie da się tego cofnąć.",
  "bot.manage.deleteTitle": "Usunięcie: {name}",
  "bot.manage.deleteConfirm":
    "Zostanie usunięty dla wszystkich. Nie da się tego cofnąć.",
  "bot.manage.deleting": "Usuwanie…",
  "bot.setup.title": "Tytuł",
  "bot.setup.whatItDoes": "Co robi",
  "bot.setup.identity": "Tożsamość",
  "bot.setup.systemOwned": "Należy do systemu",
  "bot.setup.systemOwnedDescription":
    "Jest częścią {product}. Nie należy do żadnej osoby.",
  "bot.setup.visibility": "Widoczność",
  "bot.setup.visiblePrivate":
    "Tylko Ty możesz go zobaczyć i rozpocząć z nim rozmowę.",
  "bot.setup.visiblePublic": "Każdy w {product} może go znaleźć i użyć.",
  "bot.setup.private": "Prywatny",
  "bot.setup.public": "Publiczny",
  "bot.setup.saveError": "Nie udało się zapisać. Spróbuj ponownie.",
  "bot.setup.shareRefused":
    "Tylko administrator może udostępnić wszystkim Bota działającego na twoim własnym serwerze. Zostaw go prywatnym albo poproś administratora.",
  "bot.setup.checkField": "Sprawdź to pole i spróbuj ponownie.",
  "bot.setup.connection": "Połączenie",
  "bot.setup.builtIn": "Wbudowany",
  "bot.setup.agentUrl": "Adres URL agenta",
  "bot.setup.builtInDescription":
    "Działa wewnątrz {product}. Nie ma nic do połączenia.",
  "bot.tools.title": "Wbudowane narzędzia",
  "bot.tools.lead":
    "Te pola mogą tylko odbierać wbudowane narzędzia: nic temu Botowi nie dodają, a to, co rozmowa już mu przekazuje, się nie zmienia.",
  "bot.tools.memoryRead": "Czytać, co jest o Tobie zapamiętane",
  "bot.tools.memoryWrite": "Zmieniać, co jest o Tobie zapamiętane",
  "bot.tools.followUps": "Planować powroty do sprawy",
  "bot.tools.askPerson": "Zadać Ci pytanie",
  "bot.tools.handOff": "Przekazywać pracę innym Botom",
  "bot.tools.hostFiles":
    "Korzystać z Twoich folderów i uruchamiać polecenia na tym komputerze",
  "bot.tools.other":
    "Strony, zadania, podpowiedzi i pliki, które Ci przekazuje",
  "bot.tools.error": "Nie udało się zapisać listy. Spróbuj ponownie.",
  "bot.sharing.published": "Opublikowany",
  "bot.sharing.toWholeTeam": "Dla całego zespołu",
  "bot.sharing.toPeople": "Dla: {who}",
  "bot.sharing.groupNamed": "grupa {name}",
  "bot.sharing.teamPrivate": "Rozmowy każdej osoby z nim są prywatne.",
  "bot.sharing.notVisibleYet":
    "Członkowie zespołu nie zobaczą go, dopóki nie będzie miał prawdziwej nazwy i opisu.",
  "bot.sharing.unpublish": "Cofnij publikację",
  "bot.sharing.link": "Link",
  "bot.sharing.linkDescription": "Otwiera prywatną rozmowę z nim.",
  "bot.sharing.copyLink": "Kopiuj link",
  "bot.sharing.publicNotPublished":
    "Nie opublikowano dla zespołu. Jest publiczny, więc każdy w {product} może już z niego korzystać.",
  "bot.sharing.onlyYouCanUse":
    "Nieopublikowany. Tylko Ty możesz z niego korzystać.",
  "bot.sharing.notPublished": "Nieopublikowany.",
  "bot.sharing.whoPublishedTo": "Dla kogo jest opublikowany",
  "bot.sharing.publish": "Opublikuj",
  "bot.sharing.publishNote":
    "Publikacja nie zmienia jego widoczności. Publikację można cofnąć w każdej chwili.",
  "bot.sharing.audience": "Odbiorcy",
  "bot.sharing.notPublishedSummary": "Nieopublikowany",
  "bot.sharing.theWholeTeam": "Cały zespół",
  "bot.sharing.specificPeople": "Konkretne osoby lub grupy",
  "bot.sharing.peopleCount": {
    one: "{count} osoba",
    few: "{count} osoby",
    many: "{count} osób",
    other: "{count} osoby",
  },
  "bot.sharing.groupCount": {
    one: "{count} grupa",
    few: "{count} grupy",
    many: "{count} grup",
    other: "{count} grupy",
  },
  "bot.sharing.assignToGroups": "Przypisz do grup",
  "bot.sharing.assignDescription":
    "Przypina tego asystenta na górze listy asystentów każdego członka grupy. Użyj * dla całego zespołu.",
  "bot.sharing.publishedTo": "Opublikowano dla",
  "bot.sharing.peopleByEmail": "Osoby, po adresie e-mail",
  "bot.sharing.commaSeparated": "Oddzielone przecinkami",
  "bot.sharing.groups": "Grupy",
  "bot.sharing.update": "Zaktualizuj",
  "bot.sharing.publishToTeam": "Opublikuj dla zespołu",
  "bot.sharing.assignNamed": "Przypisz do grupy: {name}",
  "bot.sharing.assignNote":
    "Jest przypięty na górze listy asystentów każdego członka zespołu.",
  "bot.sharing.groupOrStar": "Grupa lub *",
  "bot.sharing.wholeTeamPlaceholder": "* dla całego zespołu",
  "bot.sharing.assign": "Przypisz",
  "bot.sharing.removeNamed": "Usuń: {name}",
  "bot.sharing.wholeTeam": "Cały zespół",
  "bot.sharing.notAssigned": "Nie przypisano do żadnej grupy.",
  "bot.sharing.assignRow": "Przypisz do grupy",
  "bot.page.accessPurpose":
    "Umiejętności, aplikacje i inni asystenci, z których ten asystent może korzystać.",
  "bot.page.approvalsPurpose":
    "Co ten asystent może zrobić, nie pytając Cię najpierw.",
  "bot.page.memoryPurpose":
    "Aplikacje, z których ten asystent się uczy, i badania, które wykonuje dla Ciebie w tle.",
  "bot.page.memoryPointer":
    "To, co Twoi asystenci pamiętają o Tobie, znajdziesz w sekcji",
  "bot.page.reachPurpose":
    "Kontynuuj rozmowę z tym asystentem w Slacku, Microsoft Teams albo przez wiadomość tekstową.",
  "bot.page.responsibilitiesPurpose":
    "Stałe cele, nad którymi ten asystent dla Ciebie pracuje. Zobacz, co uruchomiło każdy przebieg i co znalazł.",
  "bot.page.routinesPurpose":
    "Co ten asystent robi dla Ciebie według harmonogramu. Wyłącz jedną, uruchom ją teraz albo usuń.",
  "bot.page.setupPurpose":
    "Kim jest ten asystent, kto może go znaleźć i gdzie działa.",
  "bot.page.sharingPurpose":
    "Kto jeszcze może z niego korzystać. Rozmowy każdej osoby z nim są prywatne.",
  // The Bot sub-pages' contents (D181 stage 2e): memory sources, suggestions, reaching you, responsibilities
  // and routines, the summaries of lib/agents/bot-summaries.ts and the time phrases of lib/relative-time.ts.
  // Shared words reuse their existing keys (`botPage.fallbackTitle` is "Bot"); `bot.choose` is "Choose a Bot".
  "bot.choose": "Wybierz asystenta",
  "memory.addSource": "Dodaj źródło",
  "memory.title": "Źródła aplikacji",
  "memory.description":
    "Połączone przez Ciebie aplikacje, które ten asystent może czytać, pojawiają się tutaj i możesz dodać kolejne. Źródła odświeżają się co 15 minut. Tylko ten asystent widzi, co one zawierają.",
  "memory.empty":
    "Nie ma jeszcze żadnych źródeł. Dodaj pierwsze przyciskiem „Dodaj źródło”.",
  "memory.upToDate": "Aktualne",
  "memory.off": "Wyłączone",
  "memory.lastRead": "Ostatni odczyt: {when}",
  "memory.syncNow": "Synchronizuj teraz",
  "memory.readNamed": "Odczytaj {name}",
  "memory.addTitle": "Dodaj źródło",
  "memory.addDescription":
    "{product} odczytuje je teraz, a potem co 15 minut, dopóki jest włączone.",
  "memory.enterNumber": "Wpisz liczbę dla {name}.",
  "memory.cantShow":
    "To źródło ma ustawienia, których {product} nie potrafi pokazać. Wybierz inne.",
  "memory.checkSettings": "Sprawdź ustawienia źródła.",
  "memory.whatToRead": "Co czytać",
  "memory.chooseWhat": "Wybierz, co czytać",
  "memory.sourceName": "Nazwa źródła",
  "memory.chooseValue": "Wybierz wartość",
  "memory.reading": "Odczytywanie źródła…",
  "memory.addAndSync": "Dodaj i zsynchronizuj źródło",
  "suggestions.everyHour": "Co godzinę",
  "suggestions.every4Hours": "Co 4 godziny",
  "suggestions.twiceDay": "Dwa razy dziennie",
  "suggestions.onceDay": "Raz dziennie",
  "suggestions.everyMinutes": {
    one: "Co {count} minutę",
    few: "Co {count} minuty",
    many: "Co {count} minut",
    other: "Co {count} minuty",
  },
  "suggestions.yourBot": "Twój asystent",
  "suggestions.title": "Proponowane kolejne kroki",
  "suggestions.from": "Źródło: {app}",
  "suggestions.connectedApp": "połączona aplikacja",
  "suggestions.openRecord": "Otwórz rekord",
  "suggestions.startTask": "Uruchom jako zadanie",
  "suggestions.empty":
    "Na razie brak propozycji. Asystenci z włączonym badaniem w tle będą tutaj proponować kolejne kroki.",
  "suggestions.turnOnResearch": "Włącz badanie",
  "suggestions.researchDescription":
    "Wyłączone, dopóki nie włączysz badania w tle dla tego asystenta, chyba że administrator włączył je dla wszystkich. Gdy jest włączone, co cztery godziny przegląda aplikacje, które już może czytać, tworzy dla Ciebie wspomnienia do przejrzenia i proponuje kolejne kroki. Może tylko czytać: nie może wysyłać wiadomości, zmieniać niczego w aplikacji ani używać przeglądarki lub komputera. Jeśli je wyłączysz albo usuniesz, tak już zostanie.",
  "suggestions.researchTitle": "Badanie w tle",
  "suggestions.researchOff": "Badanie w tle jest wyłączone.",
  "suggestions.turnOnDialog": "Włącz badanie w tle",
  "suggestions.turnOnDescription":
    "Czyta według harmonogramu i dostarcza swoje propozycje na kanał, w którym się znajduje.",
  "suggestions.deliverTo": "Dostarczaj propozycje do",
  "suggestions.chooseChannel": "Wybierz kanał",
  "suggestions.howOften": "Jak często",
  "suggestions.focus": "Czego szukać (opcjonalnie)",
  "suggestions.off": "Wyłączone",
  "suggestions.researchingNow": "Badanie w toku",
  "suggestions.lastRan": "Ostatnie uruchomienie: {when}",
  "suggestions.turnOff": "Wyłącz",
  "reaching.linkSlack": "Połącz Slack",
  "reaching.linkTeams": "Połącz Microsoft Teams",
  "reaching.connectPhone": "Połącz telefon",
  "reaching.sumSlack": "Kontynuuj rozmowę na Slacku.",
  "reaching.sumTeams": "Kontynuuj rozmowę w Microsoft Teams.",
  "reaching.sumSms": "Kontynuuj rozmowę przez wiadomość tekstową.",
  "reaching.codeOnWay":
    "Kod weryfikacyjny jest w drodze. Wpisz go, aby dokończyć.",
  "reaching.linkReady":
    "Twój kod połączenia jest gotowy do wysłania. Otwórz to, aby zobaczyć go ponownie.",
  "reaching.smsNotSet":
    "Wiadomości tekstowe nie są jeszcze skonfigurowane. Najpierw musi je włączyć administrator.",
  "reaching.notSet":
    "Nie skonfigurowano jeszcze. Najpierw administrator musi włączyć Slack i Teams.",
  "reaching.pointerBefore":
    "Twoje urządzenia, ostatnie dostawy i to, dokąd trafia każdy rodzaj aktualizacji, są w",
  "reaching.connected": "Połączone miejsca docelowe",
  "reaching.noDestinations": "Nie połączono żadnych miejsc docelowych.",
  "reaching.optedOut": "Wysłano SMS-em STOP. Wyślij SMS-em START, aby wznowić.",
  "reaching.disconnect": "Rozłącz",
  "reaching.channelNote":
    "Na kanale Slack lub Teams, który mogą czytać inni, asystent odpowiada Ci w wiadomości prywatnej.",
  "reaching.connectTitle": "Połącz rozmowę",
  "reaching.oneAtATime":
    "Każde konto lub numer telefonu działa z jedną rozmową naraz. Połączenie tutaj przenosi je z rozmowy, z którą są połączone teraz.",
  "reaching.conversation": "Rozmowa",
  "reaching.chooseConversation": "Wybierz rozmowę",
  "reaching.loadMore": "Wczytaj więcej rozmów",
  "reaching.phoneNumber": "Numer telefonu",
  "reaching.sendCode": "Wyślij kod weryfikacyjny",
  "reaching.verificationCode": "Kod weryfikacyjny",
  "reaching.confirmPhone": "Potwierdź telefon",
  "reaching.linkExpires": {
    one: "Wyślij tę wiadomość do aplikacji {product} na platformie {platform} w ciągu {count} minuty. Połączy to konto z tą rozmową i tym asystentem.",
    few: "Wyślij tę wiadomość do aplikacji {product} na platformie {platform} w ciągu {count} minut. Połączy to konto z tą rozmową i tym asystentem.",
    many: "Wyślij tę wiadomość do aplikacji {product} na platformie {platform} w ciągu {count} minut. Połączy to konto z tą rozmową i tym asystentem.",
    other:
      "Wyślij tę wiadomość do aplikacji {product} na platformie {platform} w ciągu {count} minuty. Połączy to konto z tą rozmową i tym asystentem.",
  },
  "responsibilities.new": "Nowy obowiązek",
  "responsibilities.title": "Cele",
  "responsibilities.empty":
    "Nie ma jeszcze żadnych obowiązków. Dodaj pierwszy przyciskiem „Nowy obowiązek”.",
  "responsibilities.emptyBot":
    "Ten asystent nie ma jeszcze żadnych obowiązków. Dodaj pierwszy przyciskiem „Nowy obowiązek”.",
  "routines.skippedQuiet": "Pominięte: nic nowego {when}",
  "routines.status.skippedQuiet": "Pominięte: nic nowego",
  "routines.skipWhenQuiet.label": "Pomiń, gdy nic się nie zmieniło",
  "routines.skipWhenQuiet.help":
    "Pomija zaplanowane uruchomienie, bez kosztów, jeśli od ostatniego nic nowego się nie stało. Nie dla rutyn czytających twoją pocztę. „Uruchom teraz” zawsze działa.",
  "routines.skipWhenQuiet.aria":
    "Pomiń rutynę zaplanowaną {schedule}, gdy nic się nie zmieniło",
  "routines.neverRun": "Jeszcze nie uruchomiono",
  "routines.running": "W toku…",
  "routines.missed": "Przegapiona {when}",
  "routines.failed": "Nieudana {when}",
  "routines.skipped": "Pominięta {when}",
  "routines.ran": "Uruchomiona {when}",
  "routines.finished": "Zakończona {when}",
  "routines.noRuns": "Nie było jeszcze żadnych uruchomień.",
  "routines.runNow": "Uruchom teraz",
  "routines.triggered": "Wyzwolona",
  "routines.scheduled": "Zaplanowana",
  "routines.sweepChecked":
    "{product} ostatnio sprawdził je {when}. Żadna nie zostanie uruchomiona, dopóki {product} znów nie wystartuje. Jeśli to się powtarza, poproś administratora.",
  "routines.sweepNever":
    "{product} nie zaczął jeszcze uruchamiać rutyn, więc żadna z nich nie zostanie uruchomiona. Poproś administratora o skonfigurowanie tego.",
  "routines.notRunning": "Rutyny nie działają.",
  "routines.loadError": "Nie udało się wczytać Twoich rutyn. Odśwież stronę.",
  "routines.emptyBot":
    "Ten asystent nie ma jeszcze żadnych rutyn. Poproś go o coś w rodzaju „w każdy dzień roboczy o 9, wyślij mi…”, a pojawi się tutaj.",
  "routines.empty":
    "Nie ma jeszcze żadnych rutyn. Poproś asystenta o coś w rodzaju „w każdy dzień roboczy o 9, wyślij mi…”, a pojawi się tutaj.",
  "routines.enableAria": "Włącz rutynę zaplanowaną na {schedule}",
  "routines.channelGone": "Rozmowa usunięta",
  "routines.untitledChannel": "Rozmowa bez tytułu",
  "routines.due": "Do uruchomienia",
  "routines.next": "Następna {when}",
  "routines.runNowTitle":
    "Uruchamia ją teraz, naprawdę. Asystent wykonuje pracę i publikuje w rozmowie.",
  "routines.pausedTurnOn": "Ta rutyna jest wstrzymana. Najpierw ją włącz.",
  "routines.runNowAria": "Uruchom teraz rutynę zaplanowaną na {schedule}",
  "routines.historyAria":
    "Historia uruchomień rutyny zaplanowanej na {schedule}",
  "routines.history": "Historia",
  "routines.deleteAria": "Usuń rutynę zaplanowaną na {schedule}",
  "routines.deleteTitle": "Usunąć „{schedule}”?",
  "routines.deleteDescription":
    "Ta rutyna zostaje zatrzymana na dobre. Nie da się tego cofnąć.",
  "routines.week": "Tydzień",
  "routines.list": "Lista",
  "routines.nextRuns": "Następne uruchomienia",
  "routines.viewAria": "Zobacz",
  "summary.nothingGranted": "Nic nie przyznano",
  "summary.skills": {
    one: "{count} umiejętność",
    few: "{count} umiejętności",
    many: "{count} umiejętności",
    other: "{count} umiejętności",
  },
  "summary.apps": {
    one: "{count} aplikacja",
    few: "{count} aplikacje",
    many: "{count} aplikacji",
    other: "{count} aplikacji",
  },
  "summary.everyonePublic": "Wszyscy (publicznie)",
  "summary.notShared": "Nieudostępniony",
  "summary.specificPeople": "Konkretne osoby i grupy",
  "summary.onlyIn": "Tylko w {product}",
  "summary.nothingConnected": "Nic nie jest połączone",
  "summary.sources": {
    one: "{count} źródło",
    few: "{count} źródła",
    many: "{count} źródeł",
    other: "{count} źródła",
  },
  "summary.researchOn": "Badanie w tle włączone",
  "summary.researchOnAfter": "badanie w tle włączone",
  "time.justNow": "przed chwilą",
  "time.minutesAgo": {
    one: "{count} min temu",
    few: "{count} min temu",
    many: "{count} min temu",
    other: "{count} min temu",
  },
  "time.hoursAgo": {
    one: "{count} godz. temu",
    few: "{count} godz. temu",
    many: "{count} godz. temu",
    other: "{count} godz. temu",
  },
  "time.yesterday": "wczoraj",
  "time.daysAgo": {
    one: "{count} dzień temu",
    few: "{count} dni temu",
    many: "{count} dni temu",
    other: "{count} dnia temu",
  },
  "time.weeksAgo": {
    one: "{count} tyg. temu",
    few: "{count} tyg. temu",
    many: "{count} tyg. temu",
    other: "{count} tyg. temu",
  },
  "time.recently": "niedawno",
  // Stage 2f (D181): the approval rules, the responsibility dialog, the routine history, Passwords.
  "approvals.behaviour.allow": "Działa bez pytania",
  "approvals.behaviour.preApproved": "Działa, jeśli jest zatwierdzone z góry",
  "approvals.behaviour.ask": "Pyta, zanim zadziała",
  "approvals.behaviour.handOff": "Przekazuje sprawę Tobie",
  "approvals.host.ask": "Pyta za każdym razem",
  "approvals.host.allow": "Zawsze zezwala",
  "approvals.host.never": "Nigdy",
  "approvals.teamRule": "{label} (reguła zespołu)",
  "approvals.matchOn": "na {scope}",
  "approvals.matchFor": "dla {bot}",
  "approvals.locked": "Zablokowana",
  "approvals.behaviourFor": "Zachowanie dla {tool}",
  "approvals.formLead":
    "Narzędzie lub aplikacja oraz to, co asystent robi, zanim z nich skorzysta.",
  "approvals.formHelp":
    "Znak * pasuje do wszystkiego. mcp/gmail/* oznacza każde narzędzie Gmail. Cel *.example.com oznacza każdą stronę w tym serwisie.",
  "approvals.field.tool": "Narzędzie lub aplikacja",
  "approvals.field.effect": "Rodzaj działania",
  "approvals.field.scope": "Cel",
  "approvals.field.scopeHint": "*, witryna, folder, nazwa asystenta",
  "approvals.field.bot": "Asystent",
  "approvals.field.botHint": "* dla każdego asystenta",
  "approvals.field.behaviour": "Zachowanie",
  "approvals.saveRule": "Zapisz regułę",
  "approvals.addRule": "Dodaj regułę",
  "approvals.rulesOff":
    "Administrator wyłączył reguły osobiste. Twoje są zachowane, ale nie obowiązują.",
  "approvals.bot.lead":
    "Wygrywa najbardziej restrykcyjna z pasujących reguł. Reguła „Pyta, zanim zadziała” wygrywa z regułą „Działa bez pytania”. Reguły dla każdego asystenta są w",
  "approvals.bot.settingsLink": "Ustawienia → Zatwierdzenia",
  "approvals.bot.title": "Reguły",
  "approvals.bot.empty": "Brak reguł dla tego asystenta.",
  "approvals.adminLead": "Ustawienia zespołu i prośby o wspólne konta są w",
  "approvals.adminLink": "Administracja → Zatwierdzenia",
  "approvals.before.title": "Zanim asystent zadziała",
  "approvals.before.askTitle": "Pytaj przed wprowadzaniem zmian",
  "approvals.before.askLine":
    "Sprawdzaj zmiany asystenta w witrynach, połączonych aplikacjach i plikach.",
  "approvals.before.autoTitle": "Automatyczne sprawdzanie",
  "approvals.before.autoEnforced": "Administrator tego wymaga.",
  "approvals.before.autoLine":
    "Zanim asystent zrobi coś, co może wpłynąć na Twoje konta lub udostępnić informacje, {product} sprawdza to względem Twojej prośby i Twoich reguł. Jeśli nie może tego ocenić, pyta Ciebie.",
  "approvals.before.hostTitle": "Polecenia na Twoim komputerze",
  "approvals.before.hostLimited": "Administrator ogranicza to do „{limit}”.",
  "approvals.before.hostLine":
    "Aplikacja komputerowa {product} nadal pokazuje Ci każde polecenie przed jego uruchomieniem.",
  "approvals.every.lead":
    "Wygrywa najbardziej restrykcyjna z pasujących reguł. Reguła „Pyta, zanim zadziała” wygrywa z regułą „Działa bez pytania”. Reguły zespołu są zablokowane. Hasła i ustawienia bezpieczeństwa zawsze są przekazywane Tobie, tak samo jak płatności, chyba że włączysz Full access dla asystenta poniżej. Reguły jednego asystenta są na",
  "approvals.every.botPage": "stronie tego asystenta",
  "approvals.every.title": "Reguły dla każdego asystenta",
  "approvals.every.empty": "Nie ma jeszcze żadnych reguł.",
  "approvals.other.lead":
    "Te nie pasują do żadnego asystenta, którego możesz otworzyć. Nadal obowiązują każdego pasującego asystenta. Usuń te, których nie chcesz.",
  "approvals.other.title": "Reguły pozostałych asystentów",
  "approvals.page.description":
    "Wybierz, kiedy Twoi asystenci mają pytać, zanim coś zmienią. Reguły tutaj obowiązują ich wszystkich.",
  "approvals.admin.description":
    "Przed jakimi działaniami asystenci członków zespołu muszą pytać, reguły dla wszystkich oraz prośby o użycie wspólnych kont.",
  "approvals.team.title": "Ustawienia zespołu",
  "approvals.team.enforce": "Wymagaj automatycznego sprawdzania od wszystkich",
  "approvals.team.custom": "Pozwól członkom ustawiać reguły osobiste",
  "approvals.team.hostTitle": "Polecenia na komputerach członków, co najwyżej",
  "approvals.team.hostLine":
    "Własne, ostrzejsze ustawienie członka nadal obowiązuje.",
  "approvals.team.rulesLead":
    "Dotyczą asystentów każdego członka zespołu. Członkowie nie mogą ich zmieniać.",
  "approvals.team.rulesTitle": "Reguły zespołu",
  "approvals.team.empty": "Brak reguł zespołu.",
  "approvals.team.addRule": "Dodaj regułę zespołu",
  "approvals.shared.title": "Prośby o wspólne konta",
  "approvals.shared.wants": "{bot} chce wspólnego konta {account}",
  "approvals.shared.why.refusedCall":
    "Działanie zostało zablokowane. Ten asystent dociera do większej liczby osób, niż zatwierdzono.",
  "approvals.shared.why.publish":
    "Jego właściciel rozszerzył, kto może do niego dotrzeć.",
  "approvals.shared.why.trigger":
    "Jego właściciel dodał wyzwalacz, dzięki któremu wiadomości z zewnątrz mogą nim kierować.",
  "approvals.shared.why.grant": "Przyznano mu działania aplikacji.",
  "approvals.shared.now": "Teraz:",
  "approvals.shared.notApproved": "Niezatwierdzone",
  "approvals.shared.asked": "Poproszono o:",
  "approvals.shared.approve": "Zatwierdź",
  "approvals.shared.decline": "Odrzuć",
  "tasks.updated": "Zaktualizowano {ago}",
  "routines.status.running": "W toku",
  "routines.status.succeeded": "Udana",
  "routines.status.failed": "Nieudana",
  "routines.status.skipped": "Pominięta",
  "routines.status.waiting": "Czeka na Ciebie",
  "routines.status.missed": "Przegapiona",
  "routines.history.empty":
    "Nie było jeszcze żadnych uruchomień. Uruchomienie pojawi się tutaj, gdy rutyna zadziała, albo po naciśnięciu „Uruchom teraz”.",
  "routines.history.aBot": "Asystent",
  "routines.history.latest": {
    one: "Pokazuje ostatnie {count} uruchomienie.",
    few: "Pokazuje ostatnie {count} uruchomienia.",
    many: "Pokazuje ostatnich {count} uruchomień.",
    other: "Pokazuje ostatnie {count} uruchomienia.",
  },
  "routines.history.deleted": "Rutyna, która została później usunięta",
  "routines.history.waitingNote":
    "Czeka na Twoje zatwierdzenie. Otwórz rozmowę, aby na nie odpowiedzieć.",
  "responsibilities.status.completed": "Ukończony",
  "responsibilities.summary.paused":
    "Nic go nie uruchomi, dopóki go nie wznowisz",
  "responsibilities.summary.trigger": "Wyzwalacz: {kind}",
  "responsibilities.summary.starts": "Startuje {starts}",
  "responsibilities.summary.asked": "Uruchamia się na żądanie",
  "responsibilities.source.manual": "Ręcznie",
  "responsibilities.source.schedule": "Harmonogram",
  "responsibilities.source.connector": "Połączona aplikacja",
  "responsibilities.progress": "Postęp",
  "responsibilities.lastResult": "Ostatni wynik",
  "responsibilities.activeOn": "Jego zdarzenia i wyzwalacze go uruchamiają.",
  "responsibilities.activeOff": "Wstrzymany. Jego wyzwalacze go nie uruchomią.",
  "responsibilities.runNowLine":
    "Uruchamia go teraz, naprawdę. Asystent wykonuje pracę i może publikować oraz podejmować działania.",
  "responsibilities.complete": "Ukończ",
  "responsibilities.completeLine":
    "Oznacz jako zakończony. Po tym nic go już nie uruchomi.",
  "responsibilities.field.title": "Tytuł",
  "responsibilities.field.instruction": "Instrukcja",
  "responsibilities.field.criteria": "Kryteria sukcesu",
  "responsibilities.events": "Zdarzenia",
  "responsibilities.saving": "Zapisywanie…",
  "responsibilities.run.queued": "W kolejce",
  "responsibilities.run.waiting":
    "Czeka na {kind}. Odpowiedz u góry strony tego asystenta albo w rozmowie.",
  "responsibilities.runs": "Uruchomienia",
  "responsibilities.viewRuns": "Pokaż uruchomienia",
  "responsibilities.hideRuns": "Ukryj uruchomienia",
  "passwords.description":
    "Dane logowania zapisane przy logowaniu asystenta do strony. Potwierdzasz każde użycie, chyba że dla danego loginu włączono wpisywanie bez karty, i nie trafiają one do rozmów. Hasło jest wpisywane na komputerze asystenta, więc zapisuj tylko te dane, które chcesz mu powierzyć.",
  "passwords.saved": "Zapisane dane logowania",
  "passwords.loadError": "Nie udało się wczytać Twoich haseł. Odśwież stronę.",
  "passwords.off":
    "Administrator wyłączył zapisane hasła. Twoje dane logowania są zachowane, ale nie będą proponowane.",
  "passwords.empty":
    "Brak zapisanych danych logowania. Wybierz „Zapisz w Hasłach”, gdy logujesz asystenta do strony.",
  "passwords.lastUsed": "ostatnio użyto {date}",
  "passwords.neverUsed": "nigdy nie użyto",
  "passwords.deleteAria": "Usuń dane logowania dla {origin}",
  "passwords.noCard.open": "Wpisuj bez karty",
  "passwords.noCard.title": "Wpisuj ten login bez karty",
  "passwords.noCard.body":
    "Po wiadomości, którą wysyłasz na czacie, FreeDuet wpisuje ten login na {origin}, gdy wybrany członek prosi o zalogowanie tam. Niczego nie naciskasz.",
  "passwords.noCard.cost":
    "Jego komputer jest teraz resetowany, co wylogowuje go ze wszystkich stron. Dopóki to jest włączone, nie wykonuje poleceń i nie sprawdza ani nie renderuje stron. Dotyczy to wszystkich, którzy korzystają z członka, i mogą oni korzystać ze stron, na których pozostaje zalogowany.",
  "passwords.noCard.risk":
    "Hasło jest wpisywane na komputerze członka, na stronie, którą członek wybrał. Włącz to tylko dla loginu, który chcesz mu powierzyć.",
  "passwords.noCard.member": "Członek",
  "passwords.noCard.confirm": "Zresetuj i włącz",
  "passwords.noCard.on": "Wpisywane bez karty dla {member}",
  "passwords.noCard.unfinished":
    "Nie zakończono. {member} nie wykonuje poleceń, dopóki nie spróbujesz ponownie lub nie wyłączysz.",
  "passwords.noCard.failed":
    "Ostatnia próba dla {member} nie zalogowała, więc znów otrzymujesz pytanie. Wyłącz i włącz, aby spróbować jeszcze raz.",
  "passwords.noCard.retry": "Spróbuj ponownie",
  "passwords.noCard.off": "Wyłącz",
  "passwords.noCard.offBody":
    "Komputer członka {member} zostanie zresetowany, co wyloguje go ze wszystkich stron. Potem znów może wykonywać polecenia.",
  "passwords.noCard.offConfirm": "Zresetuj i wyłącz",
  "passwords.noCard.orphan":
    "Zapisany login został usunięty. {member} nadal nie wykonuje poleceń.",
  "passwords.noCard.loadError":
    "Nie udało się wczytać przełączników bez karty.",
  "settings.notificationsPage":
    "Gdzie docierają do Ciebie aktualizacje Twoich asystentów, gdy Cię nie ma. Ile każdy z nich wysyła, ustawisz na jego własnej stronie.",
  "fullaccess.label.noPayments": "Full access bez płatności",
  "fullaccess.label.full": "Full access",
  "fullaccess.off": "Wyłączony",
  "fullaccess.description":
    "Domyślnie bezpiecznie: Twoi asystenci pytają, zanim coś wyślą, zapłacą, podpiszą, zarezerwują lub usuną. Dla każdego asystenta możesz wybrać, że zrobi to bez pytania.",
  "fullaccess.offTerm": "Wyłączony:",
  "fullaccess.offText":
    "asystent pyta, zanim coś wyśle, zapłaci, podpisze, zarezerwuje lub usunie.",
  "fullaccess.noPaymentsTerm": "Full access bez płatności:",
  "fullaccess.noPaymentsText":
    "wysyła, podpisuje, rezerwuje i usuwa bez pytania. Płatności i zakupy nadal wymagają Twojego pytania.",
  "fullaccess.fullTerm": "Full access:",
  "fullaccess.fullText":
    "płaci i kupuje również bez pytania. Kwota nie ma limitu, dopóki nie pojawią się limity wydatków (planowane w v0.4).",
  "fullaccess.askTitle": "Dać {name} {label}?",
  "fullaccess.give": "Daj {label}",
  "fullaccess.full.p1":
    "{name} będzie wysyłać, płacić, podpisywać, rezerwować i usuwać bez pytania Cię wcześniej. Może działać na podstawie tego, co czyta, na przykład e-maila lub strony internetowej, więc włącz to tylko wtedy, gdy mu w tym ufasz.",
  "fullaccess.full.p2":
    "Nie ma limitu kwoty, którą może zapłacić: limity wydatków jeszcze nie istnieją (są planowane w v0.4). Aby płatności i zakupy nadal pytały Ciebie, wybierz zamiast tego Full access bez płatności.",
  "fullaccess.full.p3":
    "Hasła i ustawienia bezpieczeństwa nadal wymagają Ciebie. Gdy skonfigurowany jest automatyczny recenzent, czyta on też jednokrotnie każde polecenie i skrypt, które członek uruchamia na swoim komputerze, nawet jeśli wyłączyłeś recenzenta; gdy żaden nie jest skonfigurowany, polecenia nie są czytane. Dotyczy to tego, o co prosisz w swoich czatach, a nie rutyn ani check-inów. Możesz to wyłączyć w dowolnej chwili, a przestaje działać natychmiast.",
  "fullaccess.noPayments.p1":
    "{name} będzie wysyłać, podpisywać, rezerwować i usuwać bez pytania Cię wcześniej. Płatności i zakupy nadal pytają Ciebie. Może działać na podstawie tego, co czyta, na przykład e-maila lub strony internetowej, więc włącz to tylko wtedy, gdy mu w tym ufasz.",
  "fullaccess.noPayments.p2":
    "Aplikacja rozpoznaje płatność dzięki wbudowanym kontrolom, więc wiadomość, która tylko wspomina o płatności, też może pytać, a płatność sformułowana w nietypowy sposób może nie zostać wykryta. Hasła i ustawienia bezpieczeństwa nadal wymagają Ciebie. Gdy skonfigurowany jest automatyczny recenzent, czyta on też jednokrotnie każde polecenie i skrypt, które członek uruchamia na swoim komputerze w sprawie hasła, ustawienia bezpieczeństwa lub płatności wykonanej w ten sposób, nawet jeśli wyłączyłeś recenzenta; gdy żaden nie jest skonfigurowany, polecenia nie są czytane. Dotyczy to tego, o co prosisz w swoich czatach, a nie rutyn ani check-inów. Możesz to wyłączyć w dowolnej chwili, a przestaje działać natychmiast.",
  "fullaccess.noBots": "Nie ma jeszcze asystentów.",
  "fullaccess.legend": "Dostęp dla {name}",
  "fullaccess.radioAria": "{label} dla {name}",
  "fullaccess.summary.off":
    "Pyta, zanim coś wyśle, zapłaci, podpisze, zarezerwuje lub usunie.",
  "fullaccess.summary.noPayments":
    "Działa bez pytania, z tym że płatności i zakupy nadal pytają Ciebie. Od {since}.",
  "fullaccess.summary.full":
    "Działa bez pytania, także przy płatnościach, bez limitu kwoty. Od {since}.",
  "fullaccess.doneTitle": "Zrobione bez pytania",
  "fullaccess.doneDescription":
    "Co asystent z Full access zrobił bez pytania Ciebie, od najnowszych.",
  "fullaccess.nothingYet": "Jeszcze nic.",
  "fullaccess.all.title": "Tryb automatyczny",
  "fullaccess.all.description":
    "Ustaw Full access (działanie bez pytania) dla wszystkich asystentów naraz, zamiast jednego po drugim. Ustawia tylko wybór każdego asystenta poniżej, i to tylko dla Ciebie. Każdego asystenta nadal możesz potem zmienić.",
  "fullaccess.all.open": "Ustaw dla wszystkich asystentów",
  "fullaccess.all.dialogDescription":
    "Trzy wybory takie same jak dla jednego asystenta. Hasła i ustawienia bezpieczeństwa nadal wymagają Ciebie, a ustawienie dotyczy tylko tego, o co prosisz w swoich czatach.",
  "fullaccess.all.off": "Wyłączony",
  "fullaccess.all.noPayments": "Automatyczny bez płatności",
  "fullaccess.all.full": "W pełni automatyczny",
  "fullaccess.all.offText":
    "Każdy asystent pyta ponownie, zanim coś wyśle, zapłaci, podpisze, zarezerwuje lub usunie.",
  "fullaccess.all.noPayments.p1":
    "Każdy asystent będzie wysyłać, podpisywać, rezerwować i usuwać bez pytania Cię wcześniej. Płatności i zakupy nadal pytają Ciebie. Asystent może działać na podstawie tego, co czyta, na przykład e-maila lub strony internetowej, więc wybierz to tylko wtedy, gdy ufasz im wszystkim w tej sprawie.",
  "fullaccess.all.full.p1":
    "Każdy asystent będzie wysyłać, płacić, podpisywać, rezerwować i usuwać bez pytania Cię wcześniej. Asystent może działać na podstawie tego, co czyta, na przykład e-maila lub strony internetowej, więc wybierz to tylko wtedy, gdy ufasz im wszystkim w tej sprawie.",
  "fullaccess.all.fullWarning":
    "Uwaga: w pełni automatyczny dla wszystkich asystentów",
  "fullaccess.all.understood":
    "Rozumiem i chcę, żeby każdy asystent działał bez pytania, również przy płatnościach.",
  "fullaccess.all.later":
    "Asystent dodany później zaczyna z tym ustawieniem wyłączonym, dopóki tego nie zmienisz.",
  "fullaccess.all.apply": "Zastosuj: {label}",
  "approvals.audience.owner": "Tylko jego właściciel",
  "approvals.audience.team": "Wszyscy",
  "approvals.audience.outside": ", i dane z zewnątrz",
  "approvals.audience.nobody": "Nikt nie wskazany",
  "approvals.audience.groups": {
    one: "Grupa {names}",
    few: "Grupy {names}",
    many: "Grupy {names}",
    other: "Grupy {names}",
  },
  "approvals.audience.people": {
    one: "{count} osoba",
    few: "{count} osoby",
    many: "{count} osób",
    other: "{count} osoby",
  },
  "approvals.audience.join": "{a} i {b}",
  "approvals.card.waiting": "Czeka na twoje OK",
  "approvals.card.waitingAria": "Czeka na twoją zgodę",
  "approvals.card.needsYou": "Potrzebna twoja decyzja: {title}",
  "approvals.card.handedToYou": "Przekazane tobie: {reason}",
  "approvals.card.refuse": "Odrzuć",
  "approvals.card.allowOnce": "Zezwól raz",
  "approvals.card.alwaysAllow": "Zawsze zezwalaj",
  "approvals.card.dontDoIt": "Nie rób tego",
  "approvals.card.iDidIt": "Zrobiłem to sam",
  "approvals.card.details": "Szczegóły",
  "approvals.card.showLess": "Pokaż mniej",
  "approvals.card.showAll": "Pokaż wszystkie {count} znaków",
  "approvals.card.receipt.allowOnce": "Zezwolone raz przez ciebie",
  "approvals.card.receipt.allowAlways": "Zawsze zezwolone",
  "approvals.card.receipt.deny": "Odrzucone przez ciebie",
  "approvals.card.receipt.handled": "Zrobiłeś to sam",
  "approvals.card.outcome.sent": "Wysłano",
  "approvals.card.outcome.done": "Gotowe",
  "approvals.card.outcome.didntWork": "Nie udało się",
  "approvals.card.outcome.refused": "Odrzucono",
  "approvals.card.outcome.allowed": "Zezwolono",
  "approvals.view.field.to": "Do",
  "approvals.view.field.cc": "DW",
  "approvals.view.field.bcc": "UDW",
  "approvals.view.field.subject": "Temat",
  "approvals.view.field.rule": "Reguła",
  "approvals.view.field.happens": "Co się stanie",
  "approvals.view.field.add": "Dodaj",
  "approvals.view.field.remove": "Usuń",
  "approvals.view.field.messages": "Wiadomości",
  "approvals.view.field.notFound": "Nie znaleziono",
  "approvals.view.unknownSender": "Nieznany nadawca",
  "approvals.view.noSubject": "(bez tematu)",
  "approvals.view.tool.writeFile": "Zapisz plik",
  "approvals.view.tool.readFile": "Odczytaj plik",
  "approvals.view.tool.listFiles": "Wypisz pliki",
  "approvals.view.tool.downloadFile": "Pobierz plik",
  "approvals.view.tool.runCommand": "Uruchom polecenie",
  "approvals.view.tool.createRoutine": "Utwórz rutynę",
  "approvals.view.tool.updateRoutine": "Zmień rutynę",
  "approvals.view.tool.deleteRoutine": "Usuń rutynę",
  "approvals.view.tool.createTrigger": "Utwórz wyzwalacz",
  "approvals.view.app.routines": "Rutyny",
  "approvals.view.cron.daily": "Codziennie o {time}",
  "approvals.view.cron.weekly": "Co tydzień: {day}, o {time}",
  "approvals.view.cron.weekdays": "Od poniedziałku do piątku o {time}",
  "approvals.view.routine.instruction": "Polecenie",
  "approvals.view.routine.schedule": "Harmonogram",
  "approvals.view.routine.timezone": "Strefa czasowa",
  "approvals.view.routine.timezoneUtcDefault":
    "UTC (nie podano strefy czasowej)",
  "approvals.view.routine.channel": "Kanał",
  "approvals.view.routine.enabled": "Włączona",
  "approvals.view.routine.skipWhenQuiet": "Pomiń, gdy nic się nie zmieniło",
  "approvals.view.routine.kind": "Rodzaj",
  "approvals.view.routine.listens": "Nasłuchuje",
  "approvals.view.routine.field": "Pole",
  "approvals.view.routine.equals": "Równa się",
  "approvals.view.routine.repository": "Repozytorium",
  "approvals.view.routine.senders": "Nadawcy",
  "approvals.view.routine.team": "Zespół",
  "approvals.view.routine.mode": "Tryb",
  "approvals.view.routine.channels": "Kanały",
  "approvals.view.routine.phrases": "Frazy",
  "approvals.view.routine.reactions": "Reakcje",
  "approvals.view.arg.path": "Ścieżka",
  "approvals.view.arg.contents": "Zawartość",
  "approvals.view.arg.url": "URL",
  "approvals.view.arg.query": "Zapytanie",
  "approvals.view.arg.name": "Nazwa",
  "approvals.view.arg.file": "Plik",
  "approvals.view.arg.folder": "Katalog",
  "approvals.view.arg.command": "Polecenie",
  "access.req.title": "Prośby",
  "access.req.loadError":
    "Nie udało się wczytać próśb o dostęp. Odśwież stronę.",
  "access.req.descApp":
    "Osoby proszące o tę aplikację. Zatwierdzenie od razu robi to, o co poprosiły.",
  "access.req.descAll":
    "Osoby proszące o włączenie aplikacji, przekazanie jej asystentowi lub połączenie. Zatwierdzenie od razu robi to, o co poprosiły.",
  "access.req.aBot": "asystenta",
  "access.req.theBot": "asystenta",
  "access.req.somebody": "Ktoś",
  "access.req.enable": "Włącz {app} dla {bot}",
  "access.req.grantMore": "Daj więcej z {app} dla {bot}: {list}",
  "access.req.grant": "Daj {app} dla {bot}",
  "access.req.connectShared": "Połącz wspólne konto {app}",
  "access.req.asked": "Prośba od {who}, {when}{forBot}.",
  "access.req.forBot": ", dla {bot}",
  "access.req.approving": "Zatwierdzanie…",
  "access.req.botPage": "strona asystenta w {app}",
  "access.req.toolRead": "{name} (tylko odczyt)",
  "access.req.toolWrite": "{name} (coś zmienia)",
  "access.req.gives":
    "Zatwierdzenie daje dla {bot} dokładnie te narzędzia i nic więcej: {list}.",
  "access.req.readOnly":
    "Zatwierdzenie daje dla {bot} tylko akcje {app} wyłącznie do odczytu. Pozostałe wybierz w {page}.",
  "access.req.canSend": {
    one: "{names} może wysyłać w imieniu osoby.",
    few: "{names} mogą wysyłać, każdy w imieniu osoby.",
    many: "{names} mogą wysyłać, każdy w imieniu osoby.",
    other: "{names} mogą wysyłać, każdy w imieniu osoby.",
  },
  "access.req.unreviewed": {
    one: "Żadna sprawdzona lista nie mówi, co {names} robi w {app}, więc może wysyłać w imieniu osoby.",
    few: "Żadna sprawdzona lista nie mówi, co robią {names} w {app}, więc każdy może wysyłać w imieniu osoby.",
    many: "Żadna sprawdzona lista nie mówi, co robią {names} w {app}, więc każdy może wysyłać w imieniu osoby.",
    other:
      "Żadna sprawdzona lista nie mówi, co robią {names} w {app}, więc każdy może wysyłać w imieniu osoby.",
  },
  "access.req.neverGives": {
    one: "Zatwierdzenie nigdy nie daje takiego narzędzia: zezwól na nie w ustawieniach, w {page}.",
    few: "Zatwierdzenie nigdy nie daje takich narzędzi: zezwól na nie w ustawieniach, w {page}.",
    many: "Zatwierdzenie nigdy nie daje takich narzędzi: zezwól na nie w ustawieniach, w {page}.",
    other:
      "Zatwierdzenie nigdy nie daje takich narzędzi: zezwól na nie w ustawieniach, w {page}.",
  },
  "access.req.and": "{a} i {b}",
  "passwords.saveTo": "Zapisz w Hasłach",
  "passwords.httpsOnly":
    "Zapisane dane logowania są używane tylko na adresach https, ponieważ przez http inni po drodze mogą odczytać hasło.",
  "passwords.exampleKey":
    "Ta instalacja nadal używa publicznego przykładowego klucza: nowe dane logowania nie są zapisywane, a każdy, kto ma kopię jej bazy danych, mógłby odczytać zapisane hasło. Aby go zmienić, zatrzymaj FreeDuet, uruchom bun scripts/rekey-vault.ts w folderze openbot i wykonaj podane kroki. Nie zmieniaj klucza ręcznie: zapisane dane logowania przestałyby się otwierać.",
  "responsibilities.run.waitKind.approval": "Twoje zatwierdzenie",
  "responsibilities.run.waitKind.question": "Twoją odpowiedź",
  "responsibilities.run.waitKind.handoff": "Twoje przejęcie sprawy",
  "responsibilities.run.waitKind.signIn": "Twoje zalogowanie",
  "responsibilities.run.waitKind.other": "Ciebie",
  "responsibilities.new.description":
    "Stały cel. Asystent pracuje nad nim w rozmowie, którą wybierzesz.",
  "responsibilities.new.chooseConversation": "Wybierz rozmowę",
  "responsibilities.new.loadMore": "Wczytaj więcej rozmów",
  "responsibilities.new.titleExample": "Aktualizuj raport dla klientów",
  "responsibilities.new.criteriaExample":
    "Raport zawiera wykres z bieżącego kwartału i link do źródła.",
  "responsibilities.new.eventSource": "Źródło zdarzeń",
  "responsibilities.new.source.none": "Uruchom na życzenie",
  "responsibilities.new.githubHelp":
    "Zdarzenia pochodzą z repozytoriów, które połączyłeś w {link}.",
  "responsibilities.new.eventType": "Typ zdarzenia",
  "responsibilities.new.creating": "Tworzenie…",
  "responsibilities.new.create": "Utwórz obowiązek",
  "triggers.kind.email": "E-mail",
  "triggers.help.webhook":
    "Wyślij POST z JSON na ten adres URL z nagłówkiem Authorization lub z nagłówkami podpisu Standard Webhooks. Odpowiedź 200 oznacza, że dotarło, a nie że uruchomienie się zakończyło.",
  "triggers.help.github":
    "W Settings → Webhooks repozytorium ustaw payload URL na ten adres, content type na application/json, a secret na klucz.",
  "triggers.help.linear":
    "W Linear, Settings → API → Webhooks: ustaw adres URL, a potem wklej tutaj signing secret, który pokazuje Linear.",
  "triggers.help.sentry":
    "W wewnętrznej integracji Sentry ustaw adres URL webhooka, a potem wklej tutaj client secret integracji.",
  "triggers.help.pagerduty":
    "W PagerDuty, Integrations → Generic Webhooks (v3): ustaw adres URL, a potem wklej tutaj secret pokazany przy tworzeniu.",
  "triggers.help.email":
    "Wyślij lub przekaż pocztę na ten adres, aby rozpocząć uruchomienie.",
  "triggers.help.slack":
    "Uruchamia się przy zdarzeniach Slacka, które odbiera ten asystent. Wiadomości wysłane przed dodaniem wyzwalacza są ignorowane.",
  "triggers.slack.mention": "Asystent zostaje wspomniany",
  "triggers.slack.phrase": "Wiadomość zawiera frazę",
  "triggers.slack.reaction": "Dodano reakcję",
  "triggers.slack.message": "Dowolna wiadomość",
  "triggers.f.inChannels": "w {channels}",
  "triggers.f.everyChannel": "w każdym kanale, w którym jest asystent",
  "triggers.f.mention": "gdy asystent zostaje wspomniany",
  "triggers.f.anyMessage": "przy każdej wiadomości",
  "triggers.f.phrases": "przy wiadomościach zawierających {phrases}",
  "triggers.f.or": " lub ",
  "triggers.f.reactions": "przy reakcjach",
  "triggers.f.slack": "{what} {where} (workspace {team})",
  "triggers.f.events": "zdarzenia {types}",
  "triggers.f.everyEvent": "każde zdarzenie",
  "triggers.f.where": "gdy {path} = {equals}",
  "triggers.f.from": "od {from}",
  "triggers.f.fromSenders": "od {senders} (uwierzytelnione)",
  "triggers.title": "Wyzwalacze",
  "triggers.add": "Dodaj wyzwalacz",
  "triggers.notActive.paused":
    "Ten obowiązek jest wstrzymany. Jego wyzwalacze go nie uruchomią.",
  "triggers.notActive.completed":
    "Ten obowiązek jest ukończony. Jego wyzwalacze go nie uruchomią.",
  "triggers.none":
    "Brak wyzwalaczy. Uruchamia się, gdy naciśniesz Uruchom teraz, albo przy zdarzeniach powyżej.",
  "triggers.removeForGood": "Usuń na stałe",
  "triggers.keep": "Zachowaj",
  "triggers.runOnAria": "Uruchamiaj przy tym wyzwalaczu {kind}",
  "triggers.postTo": "POST na",
  "triggers.copyUrl": "Kopiuj URL",
  "triggers.copyAddress": "Kopiuj adres",
  "triggers.emailOff":
    "E-mail nie jest jeszcze skonfigurowany w {product}, więc ten adres nie może odbierać poczty. Musi go włączyć administrator.",
  "triggers.key": "Klucz",
  "triggers.copyKey": "Kopiuj klucz",
  "triggers.copyHeader": "Kopiuj nagłówek",
  "triggers.showKey": "Pokaż klucz",
  "triggers.replaceKey": "Zastąp klucz",
  "triggers.secretSaved": "Signing secret zapisany",
  "triggers.secretWaiting": "Oczekiwanie na signing secret",
  "triggers.secret": "Signing secret",
  "triggers.pasteNew": "Wklej nowy secret, aby go zastąpić",
  "triggers.paste": "Wklej signing secret",
  "triggers.saveSecret": "Zapisz secret",
  "triggers.addDescription": "Coś spoza {product}, co uruchamia ten obowiązek.",
  "triggers.slackTeam": "ID zespołu Slack",
  "triggers.fireOn": "Uruchamiaj przy",
  "triggers.phrases": "Frazy (oddzielone przecinkami)",
  "triggers.reactions": "Reakcje (puste: dowolne)",
  "triggers.channelIds":
    "ID kanałów (puste: wszystkie, w których jest asystent)",
  "triggers.eventTypes": "Typy zdarzeń",
  "triggers.onlyWhen": "Tylko gdy pole",
  "triggers.equals": "jest równe",
  "triggers.repository": "Repozytorium (opcjonalnie)",
  "triggers.senders": "Dozwoleni nadawcy (puste: nikt)",
  "triggers.secretLater": "Signing secret (można dodać później)",
  "triggers.adding": "Dodawanie…",
  "triggers.addKind": "Dodaj wyzwalacz {kind}",
  "triggers.example.webhook": "deploy.finished (puste: dowolne)",
  "routines.cal.intro":
    "Następne {days} dni, dla włączonych rutyn. Godziny są w Twojej strefie czasowej.",
  "routines.cal.none": "Nie ma jeszcze rutyn, więc nic nie jest zaplanowane.",
  "routines.cal.noneOn":
    "Żadna z tych rutyn nie jest włączona, więc żadna się nie uruchomi.",
  "routines.cal.nothing":
    "W następnych {days} dniach nic nie jest zaplanowane.",
  "routines.cal.truncated":
    "Wypisano tylko pierwsze {max} uruchomień z tych {days} dni.",
  "routines.cal.paused": {
    one: "{count} rutyna wstrzymana, więc nie ma jej tutaj. Włącz jedną, aby zobaczyć, kiedy się uruchamia.",
    few: "{count} rutyny wstrzymane, więc nie ma ich tutaj. Włącz jedną, aby zobaczyć, kiedy się uruchamia.",
    many: "{count} rutyn wstrzymanych, więc nie ma ich tutaj. Włącz jedną, aby zobaczyć, kiedy się uruchamia.",
    other:
      "{count} rutyny wstrzymanej, więc nie ma jej tutaj. Włącz jedną, aby zobaczyć, kiedy się uruchamia.",
  },
  "routines.week.nothing": "Na resztę tego tygodnia nic nie jest zaplanowane.",
  "routines.week.label": "Ten tydzień",
  "routines.week.today": "dziś",
  "routines.week.now": "Teraz, {time}",
  "routines.week.next": "Następne:",
  "routines.week.nothingElse":
    "Nic więcej nie jest zaplanowane na ten tydzień.",
  "routines.week.truncated":
    "Wypisano tylko pierwsze uruchomienia z najbliższych dni, więc bardzo często uruchamiana rutyna może nie pokazać się każdego dnia.",
  "routines.week.historyError":
    "Nie udało się wczytać uruchomień, które już się odbyły, więc ich nie pokazano.",
  "routines.week.note":
    "Godziny są w Twojej strefie czasowej. Rutyna uruchamiana częściej niż co godzinę pojawia się jako jeden blok na dany dzień.",
  "routines.week.summary": "{count} uruchomień, co ~{minutes} min",
  "routines.week.gone": "{label}, rozmowa usunięta",
  "routines.card.label": "Rutyna",
  "routines.card.cancelled": "Rutyna anulowana",
  "routines.card.readError": "Nie udało się odczytać tej rutyny.",
  "routines.card.reading": "Odczytywanie tej rutyny…",
  "routines.card.gone": "Ta rutyna już nie istnieje",
  "routines.card.cannotSend":
    "Ta rozmowa nie może teraz przyjąć wiadomości. Napisz zmianę w polu wiadomości poniżej.",
  "routines.card.confirm": "Anulować tę rutynę?",
  "routines.card.yes": "Tak, anuluj",
  "routines.card.no": "Nie, zachowaj",
  "routines.card.pause": "Wstrzymaj",
  "routines.card.resume": "Wznów",
  "routines.card.edit": "Edytuj",
  "routines.card.whatChange": "Co ma się zmienić?",
  "routines.card.send": "Wyślij zmianę",
  "routines.card.writeBelow": "Napisz zmianę w polu wiadomości poniżej.",
  "routines.card.close": "Zamknij",
  "admin.boundaries.title": "Granice",
  "admin.boundaries.descLead":
    "Co asystent może, a czego nie może robić ze swoim komputerem. Każda akcja jest sprawdzana, zanim się wydarzy. Odmowy widać w",
  "admin.boundaries.descAudit": "Audyt",
  "admin.boundaries.descTail": "razem z regułą, która ich odmówiła.",
  "admin.boundaries.whenTitle": "Gdy reguła pasuje",
  "admin.boundaries.whenDesc":
    "Zatrzymać akcję albo ją zapisać i przepuścić. Zapisywanie pozwala wypróbować regułę na prawdziwej aktywności, zanim cokolwiek odmówi.",
  "admin.boundaries.modeEnforce": "Zatrzymaj akcję",
  "admin.boundaries.modeRecord": "Zapisz ją i zezwól",
  "admin.boundaries.modeEnforceNote":
    "Asystent zostaje zatrzymany i dowiaduje się, która reguła mu odmówiła.",
  "admin.boundaries.modeRecordNote":
    "Nic nie jest zatrzymywane. Każde dopasowanie jest zapisywane tak, jakby zostało odrzucone.",
  "admin.boundaries.neverTitle": "Asystenci nigdy nie mogą",
  "admin.boundaries.neverLead":
    "Sprawdzane najpierw. Dopasowanie zatrzymuje akcję, a asystent dowiaduje się, która reguła jej odmówiła. Reguły są w CEL. Mogą sprawdzać",
  "admin.boundaries.neverMid1": ", element, naciśnięty",
  "admin.boundaries.neverMid2": ", plik, uruchomione",
  "admin.boundaries.neverMid3": "oraz",
  "admin.boundaries.neverMid4": "dla zewnętrznych narzędzi.",
  "admin.boundaries.neverMid5": "mówi, co uruchomiło wykonanie:",
  "admin.boundaries.neverTail":
    "Zaplanowane wykonanie działa jako jego właściciel, więc samo",
  "admin.boundaries.neverTail2":
    "tego nie powie. Reguła, której nie da się ocenić, liczy się jako dopasowanie. Literówka nigdy nie przepuści akcji.",
  "admin.boundaries.or": "lub",
  "admin.boundaries.noRules":
    "Brak reguł. Każda akcja jest dozwolona i zapisywana.",
  "admin.boundaries.remove": "Usuń",
  "admin.boundaries.ruleLabel": "Reguła zapisana w CEL",
  "admin.boundaries.testing": "Testowanie…",
  "admin.boundaries.testFirst": "Najpierw przetestuj",
  "admin.boundaries.addRule": "Dodaj regułę",
  "admin.boundaries.preset.form": "Nigdy nie wysyłaj formularza",
  "admin.boundaries.preset.formCost":
    "Powstrzymuje też asystenta przed naciskaniem Enter w innych miejscach. Formularz może się wysłać po Enter w dowolnym polu. Nie obejmuje wyboru z menu ani pola daty, których zmiana może sama wysłać formularz.",
  "admin.boundaries.preset.password": "Nigdy nie wpisuj w pole hasła",
  "admin.boundaries.preset.passwordCost":
    "Pole hasła z inną etykietą nie jest objęte. Reguła dopasowuje etykietę.",
  "admin.boundaries.preset.social":
    "Trzymaj się z dala od mediów społecznościowych",
  "admin.boundaries.preset.socialCost":
    "Tylko te dwa hosty. Link, który przekierowuje tam z innego miejsca, jest dozwolony.",
  "admin.boundaries.otherwiseTitle": "W pozostałych przypadkach mogą",
  "admin.boundaries.otherwiseDesc":
    "Dotyczy wszystkiego, czego nie złapała lista powyżej. Pusta lista tutaj nie pozwala na nic, a każda akcja jest odrzucana.",
  "admin.boundaries.allowAll": "true, wszystko, co nie jest odrzucone powyżej",
  "admin.boundaries.saved":
    "Zapisano. Obowiązuje przy następnej akcji dowolnego asystenta.",
  "admin.boundaries.footer":
    "Zmiany obowiązują przy następnej akcji dowolnego asystenta. Zostają po ponownym uruchomieniu.",
  "admin.boundaries.dry.none":
    "Nie ma jeszcze zapisanych akcji komputera do testu. Reguła jest poprawna. Zobaczysz, co łapie, gdy asystenci zaczną działać.",
  "admin.boundaries.dry.zero":
    "Przetestowano na ostatnich {scanned} zapisanych akcjach. Ta reguła nie odrzuciłaby żadnej. Nadal może pasować do przyszłych.",
  "admin.boundaries.dry.some":
    "Przetestowano na ostatnich {scanned} zapisanych akcjach. Ta reguła odrzuciłaby {refused}.",
  "admin.boundaries.dry.wouldRefuse": "Odrzuciłaby",
  "admin.boundaries.dry.wouldAllow": "Teraz by dopuściła",
  "admin.boundaries.dry.on": "na „{name}”",
  "admin.boundaries.dry.running": "uruchamia",
  "admin.boundaries.dry.touching": "dotyka {file}",
  "admin.boundaries.dry.first":
    "Pokazano pierwsze {shown}. Liczba powyżej obejmuje wszystko, co sprawdzono.",
  "admin.people.title": "Osoby",
  "admin.people.desc":
    "Wszyscy, którzy się zalogowali. Administratorzy mogą otwierać te ekrany. Wszyscy pozostali rozmawiają z asystentami.",
  "admin.people.whoTitle": "Kto tu jest",
  "admin.people.whoDesc":
    "Adresy z INITIAL_ADMIN_EMAILS są zawsze administratorami. Nie możesz ich tu zmienić.",
  "admin.people.stopped": {
    one: "Zatrzymano {count} komputer",
    few: "Zatrzymano {count} komputery",
    many: "Zatrzymano {count} komputerów",
    other: "Zatrzymano {count} komputera",
  },
  "admin.people.stoppedFailed": ". Nie udało się zatrzymać: {failed}",
  "admin.people.disksKept": ". Ich dyski zostają zachowane.",
  "admin.people.searchLabel": "Szukaj osób",
  "admin.people.searchPlaceholder": "Szukaj po nazwie lub adresie",
  "admin.people.loadError": "Nie udało się wczytać osób. Odśwież stronę.",
  "admin.people.noMatch": "Nikt nie pasuje do „{query}”.",
  "admin.people.nobody":
    "Nikt jeszcze się nie zalogował. Osoby pojawią się tutaj, gdy to zrobią.",
  "admin.people.lastSignedIn": "ostatnie logowanie {date}",
  "admin.people.neverSignedIn": "brak logowania",
  "admin.people.noProvider": "brak dostawcy",
  "admin.people.accessRemoved": "Dostęp odebrany",
  "admin.people.adminByConfig": "Administrator z konfiguracji",
  "admin.people.stopComputers": "Zatrzymaj komputery",
  "admin.people.restore": "Przywróć",
  "admin.people.remove": "Usuń",
  "admin.people.adminSwitch": "Administrator: {email}",
  "admin.people.loading": "Wczytywanie…",
  "admin.people.showMore": "Pokaż więcej",
  "admin.boundaries.and": "i",
  "admin.credentials.title": "Dane logowania",
  "admin.credentials.add": "Dodaj dane logowania",
  "admin.credentials.desc":
    "Klucze i tokeny tej instalacji. {product} nigdy nie pokazuje sekretu po jego zapisaniu.",
  "admin.credentials.dialogDesc":
    "Zapisane dla tej instalacji. Sekretu nie zobaczysz ponownie.",
  "admin.credentials.type": "Typ",
  "admin.credentials.model": "Model",
  "admin.credentials.connector": "Konektor",
  "admin.credentials.provider": "Dostawca",
  "admin.credentials.keyId": "ID klucza",
  "admin.credentials.secret": "Sekret",
  "admin.credentials.replaces":
    "Ten klucz ma już aktywne dane logowania. Zapis zastępuje je i unieważnia stare.",
  "admin.credentials.saveError":
    "Nie udało się zapisać danych logowania. Spróbuj ponownie.",
  "admin.credentials.cancel": "Anuluj",
  "admin.credentials.saving": "Zapisywanie…",
  "admin.credentials.save": "Zapisz dane logowania",
  "admin.credentials.savedTitle": "Zapisane dane logowania",
  "admin.credentials.loadError":
    "Nie udało się wczytać danych logowania. Odśwież stronę.",
  "admin.credentials.empty":
    "Nie ma jeszcze danych logowania. Dodaj je przyciskiem Dodaj dane logowania.",
  "admin.credentials.revoked": "unieważnione",
  "admin.credentials.active": "aktywne",
  "admin.credentials.revoke": "Unieważnij",
  "admin.idp.title": "Dostawcy tożsamości",
  "admin.idp.add": "Dodaj dostawcę",
  "admin.idp.desc":
    "Własny dostawca SAML lub OpenID Connect twojej firmy. Ludzie logują się swoim adresem e-mail, a jego domena wybiera dostawcę.",
  "admin.idp.registeredTitle": "Zarejestrowani",
  "admin.idp.registeredDesc":
    "Google, Microsoft i Okta są ustawiane w środowisku. Nie pokazują się tutaj.",
  "admin.idp.loadError":
    "Nie udało się wczytać dostawców tożsamości. Odśwież stronę.",
  "admin.idp.empty":
    "Nie ma jeszcze dostawców tożsamości. Dodaj jednego z metadanymi od swojego zespołu tożsamości.",
  "admin.idp.remove": "Usuń",
  "admin.idp.dialogTitle": "Dodaj dostawcę tożsamości",
  "admin.idp.name": "Nazwa",
  "admin.idp.domain": "Domena e-mail",
  "admin.idp.domainNote":
    "Każdy z adresem w tej domenie loguje się tutaj. Kilka domen oddziel przecinkami.",
  "admin.idp.issuer": "Wystawca",
  "admin.idp.signOnUrl": "Adres URL logowania",
  "admin.idp.metadata": "XML metadanych",
  "admin.idp.metadataNote":
    "Plik od twojego zespołu tożsamości. Zawiera certyfikat podpisu.",
  "admin.idp.clientId": "ID klienta",
  "admin.idp.clientSecret": "Sekret klienta",
  "admin.idp.cancel": "Anuluj",
  "admin.idp.adding": "Dodawanie…",
  "admin.idp.addShort": "Dodaj",
  "admin.audit.decision.bot.declined": "Asystent odmówił",
  "admin.audit.decision.agent.stream_stalled": "Asystent przestał odpowiadać",
  "admin.audit.decision.computer.policy_loaded": "Granica przy uruchomieniu",
  "admin.audit.decision.computer.isolation_loaded":
    "Izolacja przy uruchomieniu",
  "admin.audit.decision.computer.control_taken": "Osoba przejęła kontrolę",
  "admin.audit.decision.computer.control_released":
    "Kontrola wróciła do asystenta",
  "admin.audit.decision.computer.help_requested": "Asystent poprosił o pomoc",
  "admin.audit.decision.computer.secret_requested":
    "Asystent poprosił o sekret",
  "admin.audit.decision.computer.secret_supplied": "Osoba podała sekret",
  "admin.audit.decision.computer.reset": "Komputer został zresetowany",
  "admin.audit.decision.computer.updated": "Komputer został zaktualizowany",
  "admin.audit.decision.computer.stopped": "Osoba nacisnęła stop",
  "admin.audit.decision.component.granted": "Przyznano temu asystentowi",
  "admin.audit.decision.component.revoked": "Odebrano temu asystentowi",
  "admin.audit.decision.component.published":
    "Opublikowano. Każdy asystent może tego używać",
  "admin.audit.decision.component.unpublished":
    "Wycofano z publikacji. Żaden asystent nie może tego używać",
  "admin.audit.decision.component.draft_saved":
    "Szkic zapisany, jeszcze nieopublikowany",
  "admin.audit.decision.component.refused": "Odmówiono",
  "admin.audit.decision.component.function_granted": "Może to czytać",
  "admin.audit.decision.component.function_revoked": "Nie może już tego czytać",
  "admin.audit.decision.component.function_called": "Odczytano prawdziwe dane",
  "admin.audit.decision.component.function_refused": "Odmówiono",
  "admin.audit.decision.component.function_failed": "Nie udało się odczytać",
  "admin.audit.decision.mcp.tools_discovered":
    "Narzędzia zaoferowane na jedno wykonanie",
  "admin.audit.decision.mcp.call_succeeded":
    "Wywołano w imieniu tego asystenta",
  "admin.audit.decision.mcp.call_rejected": "Zablokowano",
  "admin.audit.decision.mcp.call_failed": "Serwer nie odpowiedział",
  "admin.audit.decision.mcp.callback_refused":
    "Nie udało się potwierdzić, który to był asystent",
  "admin.audit.decision.configuration.changed": "Zmieniono konfigurację",
  "admin.audit.decision.credential.created": "Zapisano dane logowania",
  "admin.audit.discovery.under-floor":
    "Tak mało narzędzi, że zaoferowano wszystkie",
  "admin.audit.discovery.nothing-declared":
    "Żadna umiejętność nie deklaruje żadnego z tych narzędzi",
  "admin.audit.discovery.unavailable":
    "Nie udało się wybrać, więc zaoferowano wszystkie",
  "admin.audit.discovery.nothing-chosen":
    "Żadna umiejętność nie pasowała, więc zaoferowano wszystkie",
  "admin.audit.discovery.selected": "Wybrane przez umiejętność",
  "admin.audit.title": "Audyt",
  "admin.audit.desc":
    "Każda akcja asystenta i każda, której odmówiła polityka tej instalacji.",
  "admin.audit.export": "Eksportuj CSV",
  "admin.audit.exporting": "Eksportowanie…",
  "admin.audit.refresh": "Odśwież",
  "admin.audit.exportFailed":
    "Nie udało się wyeksportować zdarzeń audytu. Spróbuj ponownie.",
  "admin.audit.filter.all": "Wszystko",
  "admin.audit.filter.computer": "Akcje komputera",
  "admin.audit.filter.blocked": "Zablokowane",
  "admin.audit.filter.didNot": "Nie doszło do skutku",
  "admin.audit.filter.nobody": "Nikt nie obserwuje",
  "admin.audit.capped":
    "Plik zawiera najnowsze zdarzenia ({count}), nie wszystkie. Zawęź filtr lub daty, aby wyeksportować resztę.",
  "admin.audit.loadError":
    "Nie udało się wczytać dziennika audytu. Odśwież stronę.",
  "admin.audit.empty": "Żadne zdarzenia nie pasują jeszcze do tego filtra.",
  "admin.audit.col.when": "Kiedy",
  "admin.audit.col.what": "Co",
  "admin.audit.col.on": "Na",
  "admin.audit.col.bot": "Asystent",
  "admin.audit.col.startedBy": "Uruchomił",
  "admin.audit.col.decision": "Decyzja",
  "admin.audit.by.routine": "Rutyna",
  "admin.audit.by.handedOnBy": "Przekazane przez {name}",
  "admin.audit.by.handedOn": "Przekazane",
  "admin.audit.by.memory": "Źródło pamięci",
  "admin.audit.by.responsibility": "Obowiązek",
  "admin.audit.by.deployment": "Ta instalacja",
  "admin.audit.by.remote": "Przeglądarka niesparowana z komputerem",
  "admin.audit.by.person": "Osoba",
  "admin.audit.routed.mention": "Osoba wybrała tego asystenta",
  "admin.audit.routed.default": "Wysłano do domyślnego asystenta",
  "admin.audit.routed.meant":
    "Wysłano do asystenta, dla którego było przeznaczone",
  "admin.audit.toolsOf": "{offered} z {granted} narzędzi",
  "admin.audit.blocked": "Zablokowane",
  "admin.audit.didNot": "Nie doszło do skutku",
  "admin.audit.uncertain": "Wynik niepewny",
  "admin.audit.allowed": "Dozwolone",
  "admin.audit.reportedByBot": ", zgłoszone przez samego asystenta",
  "admin.audit.dryRun": "próba: zapisane, niewymuszone",
  "admin.nav.back": "Wróć do aplikacji",
  "admin.nav.overview": "Przegląd",
  "admin.nav.reach": "Do czego asystenci mają dostęp",
  "admin.nav.do": "Co asystenci mogą robić",
  "admin.nav.in": "Kto może wejść",
  "admin.nav.happened": "Co się stało",
  "admin.nav.credentials": "Dane logowania",
  "admin.nav.boundaries": "Granice",
  "admin.nav.approvals": "Zatwierdzenia",
  "admin.nav.computers": "Komputery",
  "admin.nav.plugins": "Wtyczki",
  "admin.nav.skills": "Umiejętności",
  "admin.nav.learning": "Automatyczne uczenie",
  "admin.nav.components": "Komponenty interfejsu",
  "admin.nav.playground": "Playground",
  "admin.nav.people": "Osoby",
  "admin.nav.idp": "Dostawcy tożsamości",
  "admin.nav.audit": "Audyt",
  "admin.enterprise.mode.allow_all": "Zezwalaj na cały dostęp do sieci",
  "admin.enterprise.mode.defaults_plus_allowlist":
    "Ustawienia domyślne plus lista dozwolonych zespołu",
  "admin.enterprise.mode.allowlist_only": "Tylko lista dozwolonych zespołu",
  "admin.enterprise.noPolicy":
    "Brak polityki. Komputery asystentów mogą dotrzeć do wszystkiego, na co pozwala klaster",
  "admin.enterprise.locked": " · zablokowana",
  "admin.enterprise.loadError":
    "Nie udało się wczytać ustawień firmowych. Odśwież stronę.",
  "admin.enterprise.title": "Ustawienia firmowe",
  "admin.enterprise.description":
    "Z czego mogą korzystać członkowie, jak komputery asystentów łączą się z siecią i co jest rejestrowane. Każda zmiana pojawia się w Audycie.",
  "admin.enterprise.signin.description":
    "Adresy z {env} zawsze mogą logować się przez konta społecznościowe, jako awaryjne wejście. Każde takie logowanie pojawia się w Audycie.",
  "admin.enterprise.signin.title": "Logowanie",
  "admin.enterprise.sso.title": "Wymagaj SSO",
  "admin.enterprise.sso.on":
    "Osoby mogą logować się wyłącznie przez zarejestrowanego dostawcę SAML lub OpenID Connect.",
  "admin.enterprise.sso.off":
    "Osoby mogą logować się także przez Google, Microsoft lub Okta.",
  "admin.enterprise.scim.title": "Provisioning SCIM",
  "admin.enterprise.scim.on":
    "Bazowy adres URL katalogu {url} z tokenem okaziciela {env}. Deprovisioning kończy sesje, blokuje adres, odbiera dane logowania konektorów i zatrzymuje ich komputery.",
  "admin.enterprise.scim.unsetUrl": "(ustaw BETTER_AUTH_URL)",
  "admin.enterprise.scim.off":
    "Wyłączone. Ustaw {env}, aby przyjmować provisioning z Okta, Entra lub innego katalogu.",
  "admin.enterprise.on": "Włączone",
  "admin.enterprise.off": "Wyłączone",
  "admin.enterprise.cap.description":
    "Każdy przełącznik dotyczy całej organizacji. Rola może go nadpisać, a grupa z katalogu może dostać możliwość, którą organizacja ma wyłączoną.",
  "admin.enterprise.cap.title": "Możliwości",
  "admin.enterprise.cap.offFor":
    "Wyłączona dla wszystkich, chyba że rola lub grupa ją włączy.",
  "admin.enterprise.over.title": "Wyjątki dla ról i grup",
  "admin.enterprise.over.none": "Brak. Wszyscy mają przełączniki powyżej",
  "admin.enterprise.over.set": "{count} ustawionych",
  "admin.enterprise.net.description":
    "Gdzie komputery asystentów mogą się łączyć. Zmiany docierają do działających komputerów w ciągu kilku sekund, bez restartu. Polityka grupy zastępuje politykę organizacji, chyba że ta jest zablokowana.",
  "admin.enterprise.net.title": "Sieć",
  "admin.enterprise.net.org": "Organizacja",
  "admin.enterprise.net.group": "Grupa: {name}",
  "admin.enterprise.net.addGroup": "Dodaj politykę grupy",
  "admin.enterprise.mcp.description":
    "Gdy lista dozwolonych jest włączona, asystenci mogą wywoływać narzędzia tylko na serwerach MCP zatwierdzonych tutaj. Wywołania do każdego innego serwera są odrzucane.",
  "admin.enterprise.mcp.title": "Serwery MCP",
  "admin.enterprise.mcp.only": "Tylko zatwierdzone serwery",
  "admin.enterprise.mcp.approved": "{count} zatwierdzonych",
  "admin.enterprise.mcp.offDesc":
    "Wyłączone. Asystenci mogą korzystać z każdego zarejestrowanego serwera, do którego mają dostęp.",
  "admin.enterprise.mcp.onlyAria": "Tylko zatwierdzone serwery MCP",
  "admin.enterprise.mcp.approveAria": "Zatwierdź {name}",
  "admin.enterprise.models.description":
    "Wbudowany asystent działa na {model}. Zdalny asystent wybiera własny, a model, który zgłasza, jest rejestrowany.",
  "admin.enterprise.models.configured":
    "modelu skonfigurowanym w tej instalacji",
  "admin.enterprise.models.title": "Modele",
  "admin.enterprise.models.allowlist": "Lista dozwolonych modeli",
  "admin.enterprise.models.allowlistOn":
    "Wbudowany asystent na modelu spoza listy zostaje odrzucony, zanim się uruchomi.",
  "admin.enterprise.models.allowlistOff":
    "Wyłączona. Można używać dowolnego modelu.",
  "admin.enterprise.models.allowed": "Dozwolone modele",
  "admin.enterprise.models.none": "Brak na liście",
  "admin.enterprise.models.listDesc":
    "Jeden model w wierszu, w postaci dostawca/model, na przykład {example}.",
  "admin.enterprise.rec.description":
    "Ustaw {env}, aby przesyłać strumieniowo zdarzenia audytu i akcje asystentów do twojego kolektora OpenTelemetry lub SIEM. Mają znacznik {tag}.",
  "admin.enterprise.rec.title": "Rejestrowanie i eksport",
  "admin.enterprise.rec.action": "Action Recording",
  "admin.enterprise.rec.actionOn":
    "Polecenia powłoki uruchamiane przez asystentów są rejestrowane bez sekretów i przechowywane przez {days} dni.",
  "admin.enterprise.rec.actionOff":
    "Wyłączone. Polecenia widać tylko w Audycie.",
  "admin.enterprise.rec.otel": "Eksport OpenTelemetry",
  "admin.enterprise.rec.otelOn": "Eksport przez OTLP/HTTP.",
  "admin.enterprise.rec.otelOff":
    "Nie skonfigurowano. Ustaw {env} na serwerze.",
  "admin.enterprise.comp.description":
    "Zatrzymanie komputera kończy działających na nim asystentów i zachowuje jego dysk. Asystent dostaje świeży komputer w następnej sesji. Aby zatrzymać komputery jednej osoby, przejdź do Osób.",
  "admin.enterprise.comp.title": "Komputery",
  "admin.enterprise.comp.stopInactive": "Zatrzymuj nieaktywne komputery",
  "admin.enterprise.comp.afterDays": "Po {days} dniach bez użycia",
  "admin.enterprise.usage.error":
    "Nie udało się wczytać użycia modeli. Odśwież stronę.",
  "admin.enterprise.usage.empty":
    "Brak uruchomień asystentów w ostatnich 30 dniach.",
  "admin.enterprise.usage.runs":
    "{runs} uruchomień w ciągu 30 dni · {who}: {people}",
  "admin.enterprise.usage.person": "osoba",
  "admin.enterprise.usage.people": "osób",
  "admin.enterprise.usage.refused": " · {count} spoza listy dozwolonych",
  "admin.enterprise.recorded.error":
    "Nie udało się wczytać zarejestrowanych akcji. Odśwież stronę.",
  "admin.enterprise.recorded.empty":
    "Nie zarejestrowano jeszcze żadnych poleceń.",
  "admin.enterprise.recorded.local": "Komputer członka",
  "admin.enterprise.recorded.bot": "Asystent {id}",
  "admin.enterprise.sweep.stopping": "Zatrzymywanie…",
  "admin.enterprise.sweep.now": "Zatrzymaj teraz nieaktywne komputery",
  "admin.enterprise.sweep.stopped": "Zatrzymano: {count}.",
  "admin.enterprise.ov.admins": "Administratorzy",
  "admin.enterprise.ov.members": "Członkowie",
  "admin.enterprise.ov.group": "Grupa: {name}",
  "admin.enterprise.ov.scope": "Zakres",
  "admin.enterprise.ov.groupNote":
    "Grupa może tylko dodawać. Przyznanie daje jej członkom możliwość, nawet gdy organizacja ma ją wyłączoną.",
  "admin.enterprise.ov.roleNote":
    "Ustawienie roli zastępuje przełącznik organizacji dla wszystkich z tą rolą.",
  "admin.enterprise.ov.forScope": "{title} dla: {scope}",
  "admin.enterprise.ov.inherit": "Dziedzicz",
  "admin.enterprise.ov.grant": "Przyznaj",
  "admin.enterprise.netd.org": "Polityka sieciowa organizacji",
  "admin.enterprise.netd.group": "Polityka sieciowa grupy",
  "admin.enterprise.netd.groupLabel": "Grupa",
  "admin.enterprise.netd.mode": "Tryb",
  "admin.enterprise.netd.allowlist": "Lista dozwolonych",
  "admin.enterprise.netd.help":
    "Po jednym w wierszu. Domena obejmuje swoje subdomeny. *.nazwa obejmuje tylko subdomeny. Zakres IP może wymieniać porty. Domyślnie jest {first} i {more} innych hostów pakietów i źródeł.",
  "admin.enterprise.netd.lock":
    "Zablokuj, aby grupy nie mogły zastąpić tej polityki",
  "admin.enterprise.netd.remove": "Usuń politykę",
  "admin.enterprise.days.label": "Dni bez użycia",
  "admin.enterprise.days.help": "0 wyłącza. Sprawdzane co godzinę.",
  "admin.plugins.title": "Wtyczki",
  "admin.plugins.description":
    "Do czego ta instalacja może dotrzeć i którzy asystenci mogą z tego korzystać. Dodana wtyczka jest dla wszystkich. Na jej stronie wybierasz, którzy asystenci dostają jej narzędzia.",
  "admin.plugins.loadError": "Nie udało się wczytać wtyczek. Odśwież stronę.",
  "admin.plugins.connected.description":
    "Dodane dla wszystkich. Otwórz jedną, aby ją skonfigurować i wybrać, którzy asystenci dostają jej narzędzia.",
  "admin.plugins.connected.title": "Połączone",
  "admin.plugins.connected.empty":
    "Nic jeszcze nie jest połączone. Wybierz jedną z listy poniżej.",
  "admin.plugins.explore.description":
    "Sprawdzone serwery własne. Otwórz jeden, aby go dodać.",
  "admin.plugins.explore.title": "Przeglądaj wtyczki",
  "admin.plugins.explore.empty": "Wszystkie wtyczki z katalogu są połączone.",
  "admin.plugins.notAdded": "Nie dodano",
  "admin.plugins.more.title": "Więcej aplikacji",
  "admin.plugins.sum.notConnected": "Nie połączono",
  "admin.plugins.sum.noTools": "Jeszcze bez narzędzi",
  "admin.plugins.sum.tools": {
    one: "{count} narzędzie",
    few: "{count} narzędzia",
    many: "{count} narzędzi",
    other: "{count} narzędzi",
  },
  "admin.plugins.sum.toolsNoBots": "{tools} · bez asystentów",
  "admin.plugins.sum.bots": {
    one: "{count} asystent",
    few: "{count} asystentów",
    many: "{count} asystentów",
    other: "{count} asystentów",
  },
  "admin.plugins.requests": {
    one: "{count} prośba",
    few: "{count} prośby",
    many: "{count} próśb",
    other: "{count} próśb",
  },
  "admin.plugins.key.grant.none": "Brak asystentów",
  "admin.plugins.key.grant.one": "1 asystent",
  "admin.plugins.key.grant.all": "Wszyscy asystenci",
  "admin.plugins.key.grant.some": "{held} z {total} asystentów",
  "admin.plugins.key.held.none": "Brak narzędzi",
  "admin.plugins.key.held.one": "1 narzędzie",
  "admin.plugins.key.held.all": "Wszystkie narzędzia",
  "admin.plugins.key.held.some": "{held} z {total} narzędzi",
  "admin.plugins.key.notApproved": "Niezatwierdzone",
  "admin.plugins.key.unreadableTitle": "Twoje konto",
  "admin.plugins.key.unreadable":
    "Nie udało się sprawdzić, czy twoje konto zostało tu połączone. Odśwież stronę lub sprawdź logi tej instalacji, jeśli to się powtarza.",
  "admin.plugins.key.noConsent":
    "{product} nie dostał z powrotem linku do zgody, więc nic nie zostało połączone. Spróbuj ponownie lub sprawdź konfigurację tego konektora, jeśli to się powtarza.",
  "admin.plugins.key.reassurance":
    "Konfiguracja jest kompletna bez niego, a on sięga tylko do twoich dokumentów.",
  "admin.plugins.key.notPlugin.description":
    "Nie ma wtyczki o tej nazwie, ani tutaj, ani w katalogu.",
  "admin.plugins.key.notPlugin.title": "To nie jest wtyczka",
  "admin.plugins.key.notPlugin.empty": "Nie ma czego konfigurować.",
  "admin.plugins.key.enable.title": "Włącz dla tej instalacji",
  "admin.plugins.key.enable.on":
    "Asystenci mogą dostać jej narzędzia. Wyłączenie usuwa ją i odbiera każdemu asystentowi dostęp do jej narzędzi.",
  "admin.plugins.key.enable.off":
    "Żaden asystent nie może dotrzeć do tego dostawcy. Włącz, aby ją skonfigurować i dać asystentom jej narzędzia.",
  "admin.plugins.key.enable.aria": "Włącz {title} dla tej instalacji",
  "admin.plugins.key.whose.title": "Czyje konto",
  "admin.plugins.key.whose.shared": "Jedno wspólne konto dla wszystkich.",
  "admin.plugins.key.whose.personal": "Każda osoba łączy własne.",
  "admin.plugins.key.whose.makePersonal": "Zmień na osobiste",
  "admin.plugins.key.whose.makeShared": "Zmień na wspólne",
  "admin.plugins.key.conn.oauth":
    "Ten dostawca odpowiada jako osoba, która pyta. Instalacja rejestruje klienta OAuth, a każda osoba łączy własne konto. Asystent widzi tylko to, co może zobaczyć ta osoba.",
  "admin.plugins.key.conn.secret":
    "Ten dostawca odpowiada jako osoba, która pyta. Każda osoba wkleja własne hasło aplikacji na swojej stronie Połączenia. Nie ma tu nic do rejestrowania, a instalacja nie przechowuje żadnego własnego hasła.",
  "admin.plugins.key.conn.builtin":
    "Wbudowane w tę instalację. Nie ma dostawcy, do którego trzeba dotrzeć, ani danych logowania do przechowywania. Wywołanie działa jako osoba, która o nie poprosiła.",
  "admin.plugins.key.conn.bearer":
    "To, co ta instalacja wysyła do dostawcy. Jedne dane logowania dla wszystkich.",
  "admin.plugins.key.conn.title": "Połączenie",
  "admin.plugins.key.builtin.desc":
    "Nie ma nic do skonfigurowania. Te narzędzia działają wewnątrz tej instalacji, na jej własnych danych.",
  "admin.plugins.key.builtin.badge": "Wbudowane",
  "admin.plugins.key.secret.title": "Hasło aplikacji",
  "admin.plugins.key.secret.desc":
    "Każda osoba tworzy własne w Google i wkleja je na swojej stronie Połączenia. Daje dostęp do całej skrzynki, więc to, co asystenci mogą robić, zależy od narzędzi, które przyznasz poniżej.",
  "admin.plugins.key.secret.badge": "Dla każdej osoby",
  "admin.plugins.key.reach.title": "Jak się do tego dociera",
  "admin.plugins.key.token.title": "Token dostępu",
  "admin.plugins.key.token.desc":
    "Wysyłany z każdym wywołaniem do tego dostawcy.",
  "admin.plugins.key.saved": "Zapisano",
  "admin.plugins.key.notSet": "Nie ustawiono",
  "admin.plugins.key.client.title": "Klient OAuth",
  "admin.plugins.key.client.selfDesc":
    "Ta instalacja sama rejestruje się u dostawcy przy pierwszym połączeniu. Nie ma nic do wklejenia.",
  "admin.plugins.key.client.selfBadge": "Samorejestrujący się",
  "admin.plugins.key.client.desc":
    "Identyfikuje tę instalację wobec dostawcy. Sam nie może dotrzeć do niczyich dokumentów.",
  "admin.plugins.key.client.registered": "Zarejestrowany",
  "admin.plugins.key.client.notRegistered": "Nie zarejestrowano",
  "admin.plugins.key.team.connected":
    "Połączono{who}. Każdy asystent z tymi narzędziami działa jako to konto.",
  "admin.plugins.key.team.as": " jako {name}",
  "admin.plugins.key.team.by": " przez {name}",
  "admin.plugins.key.team.disconnected":
    "Nie połączono żadnego konta zespołu. Asystenci z tymi narzędziami są odrzucani.",
  "admin.plugins.key.team.heading": "Konto zespołu",
  "admin.plugins.key.team.notice":
    "Zaloguj się na konto zespołu, nie na własne.",
  "admin.plugins.key.mine.connected":
    "Połączono. Asystent z tymi narzędziami używa twojego konta {title} jako ciebie. {note}",
  "admin.plugins.key.mine.tryConnect":
    "Połącz własne konto, aby wypróbować ten konektor. {note}",
  "admin.plugins.key.oauthAcct.connected":
    "Połączono. Asystent z tymi narzędziami używa twojego konta {title} jako ciebie. Wszyscy pozostali łączą własne.",
  "admin.plugins.key.oauthAcct.connect":
    "Połącz własne konto, aby wypróbować ten konektor. Konfiguracja jest kompletna bez niego, a on sięga tylko do twoich dokumentów.",
  "admin.plugins.key.connected": "Połączono",
  "admin.plugins.key.connect": "Połącz",
  "admin.plugins.key.instance.title": "Host instancji",
  "admin.plugins.key.instance.desc":
    "Ten dostawca daje każdemu klientowi własną nazwę hosta. Przed zapisaniem jest sprawdzana ze wzorcem dostawcy.",
  "admin.plugins.key.docs.builtin": "Dokumentacja",
  "admin.plugins.key.docs.vendor": "Dokumentacja dostawcy",
  "admin.plugins.key.docs.builtinDesc":
    "Co oferują te narzędzia, od osób, które je utrzymują.",
  "admin.plugins.key.docs.vendorDesc":
    "Co oferuje ten serwer, od osób, które go utrzymują.",
  "admin.plugins.key.redirect.dynamic":
    "Instalacja sama rejestruje swój URI przekierowania. U dostawcy nie ma nic do dodania.",
  "admin.plugins.key.redirect.manual":
    "Dodaj to do autoryzowanych URI przekierowania klienta u dostawcy, dokładnie tak, jak napisano. Jeden zły znak powoduje tam błąd, z komunikatem, który nie wspomina o {product}.",
  "admin.plugins.key.redirect.noUrl":
    "Ta instalacja nie ma publicznego adresu URL, więc nikt nie może dokończyć łączenia. Ustaw {env}.",
  "admin.plugins.key.tools.refresh": "Odśwież narzędzia",
  "admin.plugins.key.tools.grant": "Przyznaj narzędzia…",
  "admin.plugins.key.tools.description":
    "Asystent widzi tylko narzędzia, które dostał. Każde wywołanie jest sprawdzane w chwili, gdy następuje, więc odebranie dostępu działa od następnego wywołania.",
  "admin.plugins.key.tools.title": "Narzędzia",
  "admin.plugins.key.tools.empty":
    "Brak narzędzi na liście. Odśwież narzędzia, aby sprawdzić ponownie.",
  "admin.plugins.key.tools.writes": "zmienia dane",
  "admin.plugins.key.tools.reads": "odczytuje",
  "admin.plugins.key.byBot": "Według asystenta",
  "admin.plugins.key.byBot.hidden":
    "Ukryta na twojej liście. Włączaj lub wyłączaj akcje tej aplikacji po jednej.",
  "admin.plugins.key.byBot.shown":
    "Włączaj lub wyłączaj akcje tej aplikacji po jednej.",
  "admin.plugins.key.gone.description":
    "Ten dostawca już ich nie wymienia. Żaden asystent ich nie widzi i żaden nie może ich wywołać. Dostęp nadal jest zapisany i wraca, jeśli dostawca znów wymieni to narzędzie. Aby go usunąć, użyj strony samego asystenta.",
  "admin.plugins.key.gone.title": "Przyznane, ale już niewymieniane",
  "admin.plugins.key.gone.row": "{title} tego nie wymienia{asOf}.",
  "admin.plugins.key.gone.asOf": " według ostatniego odświeżenia",
  "admin.plugins.key.dlg.client": "Klient OAuth dla {title}",
  "admin.plugins.key.dlg.instance": "Host instancji dla {title}",
  "admin.plugins.key.dlg.token": "Token dostępu dla {title}",
  "admin.plugins.key.dlg.clientDesc":
    "Z konsoli dostawcy. Sekret jest zapisywany w sejfie tej instalacji i nigdy więcej nie jest pokazywany.",
  "admin.plugins.key.dlg.instanceDesc":
    "Twoja własna nazwa hosta u tego dostawcy. Przed zapisaniem jest sprawdzana ze wzorcem dostawcy.",
  "admin.plugins.key.dlg.tokenDesc":
    "Zapisywany w sejfie tej instalacji i nigdy więcej nie pokazywany.",
  "admin.plugins.key.dlg.clientId": "ID klienta",
  "admin.plugins.key.dlg.clientSecret": "Sekret klienta",
  "admin.plugins.key.gr.title": "Przyznaj narzędzia",
  "admin.plugins.key.gr.description":
    "Każde przyznanie to osobny wiersz w Audycie. Narzędzia, które zmieniają dane, są przy każdym wywołaniu nadal sprawdzane względem granic.",
  "admin.plugins.key.gr.to": "Komu",
  "admin.plugins.key.gr.reads": "Odczytuje",
  "admin.plugins.key.gr.writes": "Zmienia dane",
  "admin.plugins.key.gr.selectAll": "Zaznacz wszystko",
  "admin.plugins.key.gr.button": "Przyznaj",
  "admin.plugins.key.gr.progress": "Przyznawanie {current} z {total}…",
  "admin.plugins.key.gr.summary": {
    one: "Przyznaj {count} narzędzie: {names}.",
    few: "Przyznaj {count} narzędzia: {names}.",
    many: "Przyznaj {count} narzędzi: {names}.",
    other: "Przyznaj {count} narzędzi: {names}.",
  },
  "admin.plugins.key.gr.changing": {
    one: "{count} zmienia dane.",
    few: "{count} zmieniają dane.",
    many: "{count} zmienia dane.",
    other: "{count} zmienia dane.",
  },
  "admin.home.reach.desc":
    "Czego asystent może dotykać poza {product} i jakie obowiązują go ograniczenia.",
  "admin.home.credentials.desc": "Klucze i tokeny tej instalacji.",
  "admin.home.boundaries.desc":
    "Rzeczy, których żaden asystent nigdy nie może robić.",
  "admin.home.approvals.desc":
    "O co asystenci członków muszą zapytać, zanim zadziałają.",
  "admin.home.computers.desc":
    "Maszyny, na których asystenci uruchamiają narzędzia.",
  "admin.home.do.desc":
    "Aplikacje, umiejętności i elementy interfejsu, z których może korzystać każdy asystent.",
  "admin.home.plugins.desc":
    "Usługi, do których {product} może dotrzeć, i którzy asystenci mogą z nich korzystać.",
  "admin.home.skills.desc":
    "Nazwane instrukcje, które każdy może uruchomić przez /.",
  "admin.home.learning.desc":
    "Ucz się z zakończonych rozmów i przeglądaj umiejętności, które proponuje.",
  "admin.home.components.desc":
    "Własne elementy, które asystent może narysować w rozmowie.",
  "admin.home.playground.desc":
    "Napisz komponent i patrz, jak się rysuje, gdy piszesz.",
  "admin.home.engines.desc":
    "Silniki AI, na których działają członkowie, i czy każdy może teraz odpowiadać.",
  "admin.home.people.desc":
    "Wszyscy, którzy się zalogowali, kim są administratorzy i komu odebrano dostęp.",
  "admin.home.enterprise.desc":
    "Role i grupy, wymagane SSO, SCIM, polityka sieciowa, listy dozwolonych MCP i modeli, Action Recording.",
  "admin.home.idp.desc":
    "Dostawca SAML lub OpenID Connect twojej firmy, dopasowywany po domenie e-mail.",
  "admin.home.audit.desc": "Każda akcja wykonana w {product} i kto ją wykonał.",
  "admin.home.description":
    "Ustawienia dla wszystkich w tej instalacji. Zmiana tutaj dotyczy każdej osoby i każdego asystenta.",
  "admin.plugins.directoryError":
    "Nie udało się wczytać ustawień wtyczek. Odśwież stronę.",
  "admin.components.description":
    "Czym może odpowiadać każdy asystent. Każdy opublikowany komponent jest włączony dla każdego asystenta. Wyłącz jeden, a ten asystent nigdy go nie zobaczy. Zmiany i odmowy pojawiają się w Audycie.",
  "admin.components.loadError":
    "Nie udało się wczytać komponentów. Odśwież stronę.",
  "admin.components.emptyTitle": "Jeszcze nie ma komponentów",
  "admin.components.emptyDesc":
    "Komponenty, z których mogą korzystać twoi asystenci, pojawią się tutaj.",
  "admin.audit.silence.quiet": "Cisza przez {seconds} s",
  "admin.audit.silence.nothing": "{quiet}, bez powiedzenia czegokolwiek",
  "admin.audit.silence.after": {
    one: "{quiet}, po {count} fragmencie",
    few: "{quiet}, po {count} fragmentach",
    many: "{quiet}, po {count} fragmentach",
    other: "{quiet}, po {count} fragmentach",
  },
  "admin.compDetail.title": "Komponenty",
  "admin.compDetail.noSuch.title": "Nie ma takiego komponentu",
  "admin.compDetail.noSuch.description": "Nie ma komponentu o tej nazwie.",
  "admin.compDetail.noSuch.hint":
    "Mógł zostać przemianowany albo ta instalacja już go nie zawiera.",
  "admin.compDetail.back": "Wróć do komponentów",
  "admin.compDetail.grant.noBots": "Nie ma jeszcze asystentów",
  "admin.compDetail.grant.all": {
    one: "Wszyscy asystenci ({count})",
    few: "Wszyscy asystenci ({count})",
    many: "Wszyscy asystenci ({count})",
    other: "Wszyscy asystenci ({count})",
  },
  "admin.compDetail.grant.none": "Brak asystentów",
  "admin.compDetail.grant.some": "{granted} z {total} asystentów",
  "admin.compDetail.fn.none": "Ta instalacja nie ma funkcji danych",
  "admin.compDetail.fn.nothing":
    "Nic. Pokazuje tylko to, co przekaże mu asystent.",
  "admin.compDetail.notPublished":
    "Nieopublikowany. Żaden asystent go nie widzi.",
  "admin.compDetail.config.title": "Konfiguracja",
  "admin.compDetail.config.description":
    "Do czego służy ten komponent i którzy asystenci mogą z niego odpowiadać.",
  "admin.compDetail.notInBuild.title": "Nie ma go w tej wersji",
  "admin.compDetail.notInBuild.description":
    "{product} nie potrafi go narysować. Poniższe ustawienia nie mają żadnego skutku.",
  "admin.compDetail.published": "Opublikowany",
  "admin.compDetail.published.on": "Asystenci mogą z niego odpowiadać.",
  "admin.compDetail.published.off": "Żaden asystent nie może go używać.",
  "admin.compDetail.published.changes": "Opis ma nieopublikowane zmiany.",
  "admin.compDetail.description": "Opis",
  "admin.compDetail.nothingYet": "Jeszcze nic",
  "admin.compDetail.availableTo": "Dostępny dla",
  "admin.compDetail.canRead": "Może czytać",
  "admin.compDetail.details": "Szczegóły",
  "admin.compDetail.kind": "Rodzaj",
  "admin.compDetail.calledAs": "Wywoływany jako",
  "admin.compDetail.lastChanged": "Ostatnia zmiana",
  "admin.compDetail.by": "przez {name}",
  "admin.compDetail.descDlg.description":
    "To, co model czyta, gdy decyduje, czy go użyć. Nie ma to skutku, dopóki komponent nie zostanie opublikowany.",
  "admin.compDetail.grantsDlg.description":
    "Wyłącz asystenta, a nigdy nie dowie się, że ten komponent istnieje. Zmiany działają od razu.",
  "admin.compDetail.grantsDlg.empty": "Nie ma jeszcze asystentów.",
  "admin.compDetail.fnDlg.description":
    "Dane, które ten komponent może pobrać, żeby się narysować. To coś innego niż „Dostępny dla”. Gdy wszystkie są wyłączone, pokazuje tylko to, co przekaże mu asystent. Każdy odczyt widać w Audycie. Zmiany działają od razu.",
  "admin.compDetail.fnDlg.empty": "Ta instalacja nie ma funkcji danych.",
  "admin.computers.description":
    "Przeglądarka każdego asystenta i profil, który zachowuje. Profil utrzymuje zalogowanie asystenta. Jego zresetowanie wylogowuje asystenta ze wszystkiego.",
  "admin.computers.loadError":
    "Nie udało się wczytać komputerów. Odśwież stronę.",
  "admin.computers.shared.lead": "Wszyscy asystenci dzielą jeden komputer.",
  "admin.computers.shared.before":
    "Dzielą jego logowania, pliki i sesję. Asystent może dotrzeć do tego, do czego zalogował się inny. Ustaw",
  "admin.computers.shared.after": "aby dać każdemu asystentowi własny.",
  "admin.computers.perBot":
    "Każdy asystent ma własny komputer, z własnym kontenerem, plikami i profilem przeglądarki.",
  "admin.computers.list.title": "Komputery w tej instalacji",
  "admin.computers.list.error": "Nie udało się wczytać listy.",
  "admin.computers.list.empty":
    "Nie ma jeszcze komputerów. Pierwszy pojawi się, gdy asystent po raz pierwszy otworzy stronę.",
  "admin.computers.running": "Przeglądarka działa od {time}",
  "admin.computers.notRunning":
    "Żadna przeglądarka nie działa. Uruchomi się, gdy asystent znów jej potrzebuje.",
  "admin.computers.egress.unknown": "Ruch wychodzący niezgłoszony",
  "admin.computers.egress.direct": "Wychodzi bezpośrednio",
  "admin.computers.egress.via": "Wychodzi przez {egress}",
  "admin.computers.updateAvailable": "Dostępna aktualizacja",
  "admin.computers.update": "Zaktualizuj komputer",
  "admin.computers.working": "Trwa praca…",
  "admin.computers.stop": "Zatrzymaj przeglądarkę",
  "admin.computers.reset": "Zresetuj",
  "admin.computers.resetTitle": "Zresetować komputer asystenta {name}?",
  "admin.computers.resetDesc":
    "Jego profil zostanie usunięty. Asystent zostanie wylogowany ze wszystkich usług i zacznie od zera. Tego nie można cofnąć.",
  "admin.computers.resetting": "Resetowanie…",
  "admin.computers.resetIt": "Zresetuj go",
  "admin.computers.updateTitle": "Zaktualizować komputer asystenta {name}?",
  "admin.computers.updateDesc":
    "Przechodzi na obraz komputera, którego ta instalacja używa teraz. Jego pliki i logowania zostają zachowane. Jeśli działa, uruchamia się ponownie i przerywa to, co robi.",
  "admin.computers.updating": "Aktualizowanie…",
  "admin.computers.updateIt": "Zaktualizuj go",
  "admin.computers.foot.stopLead": "Zatrzymaj",
  "admin.computers.foot.stopRest":
    "zamyka przeglądarkę i zachowuje jej logowania. Uruchomi się ponownie, gdy asystent znów jej potrzebuje.",
  "admin.computers.foot.resetLead": "Zresetuj",
  "admin.computers.foot.resetRest":
    "usuwa profil i wylogowuje asystenta ze wszystkiego.",
  "admin.computers.foot.updateLead": "Zaktualizuj komputer",
  "admin.computers.foot.updateRest":
    "pojawia się, gdy komputer działa na starszym obrazie. Przenosi komputer na nowy i zachowuje jego pliki i logowania.",
  "admin.computers.foot.audit": "Wszystkie trzy widać w",
  "admin.computers.host.description":
    "Wybierz foldery, które asystent może czytać na tym komputerze. Aplikacja desktopowa pyta przed każdą zmianą lub poleceniem. Dostęp kończy się, gdy zatrzymasz {product}.",
  "admin.computers.host.title": "Foldery na tym komputerze",
  "admin.computers.host.offline":
    "Aplikacja desktopowa jest offline. Otwórz ją, aby zatwierdzić foldery lub uruchomić polecenia.",
  "admin.computers.host.noBots":
    "Nie ma jeszcze asystentów. Utwórz jednego, a potem wybierz jego foldery.",
  "admin.computers.host.choose": "Wybierz folder",
  "admin.computers.host.waiting": "Czekam…",
  "admin.computers.host.readOnlyNote":
    "Foldery są tylko do odczytu. Gdy asystent musi zapisać, aplikacja desktopowa najpierw zapyta Ciebie.",
  "admin.computers.host.stopAccess": "Zatrzymaj dostęp do folderów",
  "admin.computers.host.stopping": "Zatrzymywanie…",
  "admin.computers.host.viewAudit": "Zobacz audyt",
  "admin.computers.host.readOnly": "Tylko do odczytu",
  "admin.computers.host.revoke": "Odwołaj",
  "admin.computers.host.revoking": "Odwoływanie…",
  "admin.computers.host.pendingFrom": "{label} od {owner}.",
  "admin.computers.host.pendingFromFor": "{label} od {owner} dla {name}.",
  "admin.computers.host.folders": {
    one: "{count} folder tylko do odczytu",
    few: "{count} foldery tylko do odczytu",
    many: "{count} folderów tylko do odczytu",
    other: "{count} folderów tylko do odczytu",
  },
  "admin.computers.host.requests": {
    one: "{count} oczekująca prośba",
    few: "{count} oczekujące prośby",
    many: "{count} oczekujących próśb",
    other: "{count} oczekujących próśb",
  },
  "admin.computers.host.none": "Żaden folder nie jest zatwierdzony.",
  "admin.computers.host.owner": "właściciel komputera",
  "admin.computers.host.p.write":
    "Zmiana pliku czeka na zatwierdzenie lub zakończenie",
  "admin.computers.host.p.run":
    "Polecenie czeka na zatwierdzenie lub zakończenie",
  "admin.computers.host.p.list": "Wypisywanie plików",
  "admin.computers.host.p.read": "Czytanie pliku",
  "admin.computers.host.p.stop": "Zatrzymywanie pracy na folderach",
  "admin.computers.host.p.default": "Dostęp do folderów czeka na zatwierdzenie",
  "admin.learning.description":
    "Ucz się z zakończonych rozmów, przeglądaj umiejętności proponowane przez Intelligence i przekazuj opublikowane umiejętności asystentom.",
  "admin.learning.auto.assigned":
    "{product} automatycznie przypisał kontener „{container}” do tego projektu Intelligence. Możesz go tu zmienić.",
  "admin.learning.auto.absent":
    "Ten projekt Intelligence nie ma jeszcze kontenera Learning „{container}”. Nic nie jest zbierane.",
  "admin.learning.auto.notEntitled":
    "Plan tego projektu Intelligence nie obejmuje Learning. Nie przypisano żadnego kontenera.",
  "admin.learning.auto.unavailable":
    "Nie udało się połączyć z Intelligence, aby znaleźć kontener Learning tego projektu. {product} spróbuje ponownie.",
  "admin.learning.target.container": "ID kontenera: {label}",
  "admin.learning.target.revision": "Dokładna rewizja (opcjonalnie)",
  "admin.learning.target.revisionAria": "Rewizja: {label}",
  "admin.learning.target.latest": "Ostatnio opublikowana",
  "admin.learning.create.busy": "Tworzenie…",
  "admin.learning.create.button": "Utwórz kontener {container}",
  "admin.learning.create.note":
    "Używa danych logowania tej instalacji, nie klucza środowiska uruchomieniowego.",
  "admin.learning.create.how": "Aby go utworzyć: ",
  "admin.learning.part.title": "Udział",
  "admin.learning.part.description":
    "Zmiany kontenera dotyczą nowych rozmów. Istniejące zachowują swój pierwszy kontener. Kontenery muszą już istnieć w tym samym projekcie Intelligence. Dopóki tu nie zapiszesz, {product} używa kontenera openbot tego projektu.",
  "admin.learning.part.loading": "Wczytywanie ustawień Learning…",
  "admin.learning.part.turnOn":
    "Włącz automatyczne uczenie i dostarczanie umiejętności",
  "admin.learning.part.default": "Domyślny",
  "admin.learning.part.hint":
    "Bez domyślnego kontenera asystenci bez własnego są pomijani. ID ma od 1 do 64 małych liter, cyfr i pojedynczych łączników. Zostaw rewizję pustą, aby używać najnowszych opublikowanych umiejętności.",
  "admin.learning.part.perBot": "Udział poszczególnych asystentów",
  "admin.learning.part.botListError":
    "Nie udało się wczytać listy asystentów. Zapisane ustawienia każdego asystenta są poniżej.",
  "admin.learning.part.botAria": "Udział: {name}",
  "admin.learning.part.inherit": "Użyj domyślnego ustawienia instalacji",
  "admin.learning.part.exclude": "Pomiń w Learning",
  "admin.learning.part.container": "Użyj konkretnego kontenera",
  "admin.learning.part.saving": "Zapisywanie…",
  "admin.learning.part.save": "Zapisz ustawienia Learning",
  "admin.learning.part.saved": "Ustawienia zapisane.",
  "admin.learning.rev.title": "Przejrzyj i opublikuj",
  "admin.learning.rev.description":
    "Intelligence analizuje zakończone rozmowy i proponuje umiejętności. Przejrzyj je i opublikuj w Intelligence. Asystenci używają tylko opublikowanych umiejętności.",
  "admin.learning.rev.showFor": "Pokaż kontener dla",
  "admin.learning.rev.default": "Domyślny dla instalacji",
  "admin.learning.rev.checking": "Sprawdzanie Intelligence…",
  "admin.learning.rev.invalid":
    "Wybrany kontener lub jego instrumentacja jest niedostępna.",
  "admin.learning.rev.selection":
    "Wybierz asystenta albo ustaw domyślny kontener.",
  "admin.learning.rev.none": "Nie przypisano żadnego kontenera Learning.",
  "admin.learning.rev.threads": "Gotowe wątki",
  "admin.learning.rev.candidates": "Kandydaci do przejrzenia",
  "admin.learning.rev.published": "Opublikowane umiejętności",
  "admin.learning.rev.insights": "Wnioski",
  "admin.learning.rev.running": "Trwa analiza.",
  "admin.learning.rev.latest": "Ostatnia analiza: {status}.",
  "admin.learning.rev.noRun": "Nie uruchomiono jeszcze żadnej analizy.",
  "admin.learning.rev.manage": "Zarządzaj Learning w Intelligence",
  "admin.learning.rev.reviewCandidates": "Przejrzyj kandydatów na umiejętności",
  "admin.learning.rev.viewRuns": "Zobacz uruchomienia analiz",
  "admin.learning.del.title": "Dostarczanie umiejętności",
  "admin.learning.del.checking": "Sprawdzanie dostarczania…",
  "admin.learning.del.off": "Dostarczanie jest wyłączone dla tego asystenta.",
  "admin.learning.del.waiting":
    "Czekam na pierwszą zweryfikowaną migawkę umiejętności.",
  "admin.learning.del.stale":
    "Używana jest ostatnia zweryfikowana migawka. Odświeżenie oczekuje.",
  "admin.learning.del.ok": "Dostępna jest zweryfikowana migawka.",
  "admin.learning.del.revision": "Wczytana rewizja: {revision}",
  "admin.learning.del.lastChecked": "Ostatnie sprawdzenie:",
  "admin.learning.rev.refresh": "Odśwież status",
  "admin.learning.rev.footer":
    "Zarządzanie Learning wymaga Twojego konta Intelligence i dostępu do projektu. {product} trzyma dane logowania projektu na serwerze. Wyłączenie tu Learning zachowuje ustawienia i przypisania rozmów. Harmonogramy i publikowanie zostają w Intelligence.",
  "admin.playground.validJson": "{label} musi być poprawnym JSON-em: {reason}",
  "admin.playground.invalidJson": "niepoprawny JSON",
  "admin.playground.notObject": "{label} musi być obiektem JSON, a nie {kind}.",
  "admin.playground.schemaLabel": "Argumenty (JSON Schema)",
  "admin.playground.sampleLabel": "Przykładowe argumenty",
  "admin.playground.fixBeforeSave": "Popraw pola JSON przed zapisaniem.",
  "admin.playground.draftSaved": "Wersja robocza zapisana.",
  "admin.playground.published": "Opublikowano.",
  "admin.playground.description":
    "Napisz komponent i opublikuj go bez ponownego wdrażania. Twoje zmiany to wersja robocza. Rozmowy pokazują tylko to, co opublikowane.",
  "admin.playground.saveDraft": "Zapisz wersję roboczą",
  "admin.playground.publish": "Opublikuj",
  "admin.playground.title": "Tytuł",
  "admin.playground.titlePlaceholder": "Karta zwrotu",
  "admin.playground.told": "Co mówi się o nim modelowi",
  "admin.playground.toldPlaceholder":
    "Pokaż zwrot z kwotą, powodem i statusem.",
  "admin.playground.preview": "Podgląd",
  "admin.playground.noSample": "Przykładowe argumenty są niedostępne.",
  "admin.playground.fixBeforePreview": "Popraw pola JSON przed podglądem.",
  "admin.playground.saved.title": "Zapisane tutaj",
  "admin.playground.saved.empty":
    "Nic jeszcze nie zapisano. Zapisz wersję roboczą, aby zobaczyć ją tutaj.",
  "admin.playground.saved.published": "opublikowany, rewizja {revision}",
  "admin.playground.saved.draftOnly":
    "tylko wersja robocza, żaden asystent nie może go narysować",
  "admin.playground.saved.edited": "edytowany po publikacji",
  "admin.playground.open": "Otwórz",
  "admin.playground.delete": "Usuń",
  "admin.playground.saved.note":
    "Publikacja udostępnia go każdemu asystentowi. Aby wyłączyć go dla jednego asystenta, zrób to na stronie Komponenty interfejsu.",
  "admin.playground.del.title": "Usunąć {name}?",
  "admin.playground.del.description":
    "Zostanie usunięty z tej instalacji i żaden asystent nie będzie mógł go narysować. Tego nie można cofnąć.",
  "admin.playground.del.confirm": "Usuń go",
  "admin.plugins.tool.title": "Narzędzie",
  "admin.plugins.tool.noTool": "Ten konektor nie ma narzędzia o tej nazwie.",
  "admin.plugins.tool.removed":
    "Mogło zostać usunięte od ostatniego odświeżenia listy narzędzi.",
  "admin.plugins.tool.notOn": "Ten konektor nie jest włączony.",
  "admin.plugins.tool.noDesc": "To narzędzie nie ma opisu.",
  "admin.plugins.tool.writeDesc":
    "To narzędzie coś zmienia u dostawcy. Dotyczą go granice dotyczące zapisów.",
  "admin.plugins.tool.readDesc":
    "To narzędzie tylko czyta. Granice dotyczące zapisów go nie dotyczą.",
  "admin.plugins.tool.what": "Co robi",
  "admin.plugins.tool.effect": "Skutek",
  "admin.plugins.tool.effectDesc":
    "Ustawia go konektor, nie nazwa narzędzia. Wszystko nieznane liczy się jako zapis.",
  "admin.plugins.tool.bots.title": "Asystenci",
  "admin.plugins.tool.bots.description":
    "Asystent może wywołać to narzędzie tylko wtedy, gdy jego przełącznik jest włączony. Wyłączenie działa od następnego wywołania.",
  "admin.plugins.tool.bots.empty":
    "Nie ma jeszcze asystentów. Utwórz jednego, aby dać mu to narzędzie.",
  "admin.plugins.tool.hidden": "Ukryty na Twojej liście.",
  "admin.plugins.tool.canCall":
    "Może wywoływać to narzędzie. Każde wywołanie jest nadal sprawdzane względem granic i zapisywane w Audycie.",
  "admin.plugins.tool.noToken":
    "Dozwolone, ale ten asystent nie ma tokena zwrotnego. Każde wywołanie jest odrzucane. Wygeneruj go na jego stronie albo ustaw AGENT_TOOL_TOKEN.",
  "admin.plugins.tool.cantCall":
    "Nie może wywoływać tego narzędzia. Asystent nigdy go nie widzi.",
  "admin.plugins.tool.aria": "Pozwól asystentowi {bot} wywoływać {tool}",
  "admin.plugins.bot.title": "Asystent",
  "admin.plugins.bot.notOn": "Żadna aplikacja o tej nazwie nie jest włączona.",
  "admin.plugins.bot.nothing": "Nie ma tu nic, co można dać asystentowi.",
  "admin.plugins.bot.notBot.title": "To nie asystent",
  "admin.plugins.bot.notBot.description": "Nie ma asystenta o tej nazwie.",
  "admin.plugins.bot.notBot.hint":
    "Mógł zostać usunięty po otwarciu tej strony.",
  "admin.plugins.bot.noDesc": "Ta akcja nie ma opisu.",
  "admin.plugins.bot.destroys": "niszczy rzeczy",
  "admin.plugins.bot.description":
    "Które akcje aplikacji {app} może wywoływać {bot}. Wyłączenie jednej działa od następnego wywołania.",
  "admin.plugins.bot.pageTitle": "{bot} i {app}",
  "admin.plugins.bot.noActions":
    "Aplikacja {app} nie wymienia żadnych akcji. Odśwież jej narzędzia, aby sprawdzić ponownie.",
  "admin.plugins.bot.searchAria": "Szukaj akcji aplikacji {app}",
  "admin.plugins.bot.searchPlaceholder": "Szukaj po nazwie akcji",
  "admin.plugins.bot.wouldHold": {
    one: "Ten asystent miałby wtedy {count} narzędzie z tej aplikacji.",
    few: "Ten asystent miałby wtedy {count} narzędzia z tej aplikacji.",
    many: "Ten asystent miałby wtedy {count} narzędzi z tej aplikacji.",
    other: "Ten asystent miałby wtedy {count} narzędzi z tej aplikacji.",
  },
  "admin.plugins.bot.turnOnReads": "Włącz wszystkie akcje tylko do odczytu",
  "admin.plugins.bot.reads.title": "Odczyty",
  "admin.plugins.bot.reads.description":
    "Te tylko czytają. Granice dotyczące zapisów ich nie dotyczą.",
  "admin.plugins.bot.reads.noMatch":
    "Nic, co tylko czyta, nie pasuje do „{query}”.",
  "admin.plugins.bot.reads.none":
    "Aplikacja {app} nie ma akcji tylko do odczytu.",
  "admin.plugins.bot.writes.title": "Coś zmienia",
  "admin.plugins.bot.writes.description":
    "Te coś zmieniają u dostawcy. Dotyczą ich granice dotyczące zapisów.",
  "admin.plugins.bot.writes.noMatch":
    "Nic, co coś zmienia, nie pasuje do „{query}”.",
  "admin.plugins.bot.writes.none":
    "Aplikacja {app} nie ma akcji, które coś zmieniają.",
  "admin.plugins.bot.shared.title":
    "Pozwolić asystentowi {bot} używać współdzielonego konta {app}?",
  "admin.plugins.bot.allowing": "Zezwalanie…",
  "admin.plugins.bot.allow": "Zezwól",
  "admin.shared.sentence.write":
    "Każdy, kto może używać tego asystenta, może to robić jako współdzielone konto.",
  "admin.shared.sentence.read":
    "Każdy, kto może używać tego asystenta, może czytać to, co to konto może czytać.",
  "admin.shared.owner": "Tylko jego właściciel",
  "admin.shared.named": "Wskazani: {who}",
  "admin.shared.team": "Wszyscy",
  "admin.shared.legend":
    "Kto może używać współdzielonego konta przez tego asystenta",
  "admin.shared.outside":
    "Wiadomości z zewnątrz (e-mail, Slack, webhooki) mogą z niego korzystać",
  "admin.shared.skipped": {
    one: "Pominięto {count} akcję wymienioną przez tę aplikację, ponieważ nazwa narzędzia może zawierać tylko litery, cyfry, podkreślenia i łączniki: ",
    few: "Pominięto {count} akcje wymienione przez tę aplikację, ponieważ nazwa narzędzia może zawierać tylko litery, cyfry, podkreślenia i łączniki: ",
    many: "Pominięto {count} akcji wymienionych przez tę aplikację, ponieważ nazwa narzędzia może zawierać tylko litery, cyfry, podkreślenia i łączniki: ",
    other:
      "Pominięto {count} akcji wymienionych przez tę aplikację, ponieważ nazwa narzędzia może zawierać tylko litery, cyfry, podkreślenia i łączniki: ",
  },
  "admin.vocab.browse": "Przeglądaj {name}",
  "admin.vocab.dirDesc.composio":
    "Kilkaset aplikacji. Każda osoba łączy własne konto.",
  "admin.vocab.dirDesc.arcade":
    "Aplikacje, których nikt tu nie sprawdzał. Każda osoba łączy własne konto.",
  "admin.vocab.readFailure":
    "Nie udało się wczytać katalogu aplikacji {name}. Odśwież stronę.",
  "admin.vocab.moreApps": "Aplikacje z {name}. Nikt tu ich nie sprawdzał.",
  "admin.vocab.notSetUp":
    "Nie skonfigurowano. Ustaw {envVar} w tej instalacji, aby przeglądać jego aplikacje.",
  "admin.vocab.connection":
    "Dostęp przez {name}, które przechowuje własne konto każdej osoby.",
  "admin.vocab.reach.description":
    "{name} przechowuje konto. Ta instalacja wysyła jeden klucz i informację, kto pyta. Każda osoba łączy własne konto, a asystent widzi tylko to, co może zobaczyć ta osoba. Nie ma tokena do wklejenia.",
  "admin.vocab.reach.badge": "Przez {name}",
  "admin.vocab.disconnect": "Rozłączenie kończy też konto w {name}.",
  "admin.vocab.trip.stem":
    "{name} zatwierdza po jednej akcji, więc nie ma czego łączyć dla całej aplikacji.",
  "admin.vocab.trip.below": "Autoryzuj poniżej akcje, których chcesz.",
  "admin.vocab.trip.settings": "Autoryzuj je w sekcji Połączenia.",
  "admin.vocab.keyMissing":
    "Ustaw {envVar} w tej instalacji. Do tego czasu tego konta nie można tu połączyć ani rozłączyć. Aplikacja pozostaje włączona, a przyznane jej narzędzia nadal obowiązują.",
  "admin.vocab.siblings": {
    one: "Rozłączenie kończy też Twój dostęp do aplikacji {names}, która współdzieli to połączenie.",
    few: "Rozłączenie kończy też Twój dostęp do aplikacji {names}, które współdzielą to połączenie.",
    many: "Rozłączenie kończy też Twój dostęp do aplikacji {names}, które współdzielą to połączenie.",
    other:
      "Rozłączenie kończy też Twój dostęp do aplikacji {names}, które współdzielą to połączenie.",
  },
  "admin.vocab.unansweredMore": {
    one: "Nie udało się sprawdzić {count} innej aplikacji, a ona też może zostać dotknięta.",
    few: "Nie udało się sprawdzić {count} innych aplikacji, a one też mogą zostać dotknięte.",
    many: "Nie udało się sprawdzić {count} innych aplikacji, a one też mogą zostać dotknięte.",
    other:
      "Nie udało się sprawdzić {count} innych aplikacji, a one też mogą zostać dotknięte.",
  },
  "admin.vocab.unansweredOnly": {
    one: "Nie udało się sprawdzić {count} aplikacji na tym połączeniu, więc rozłączenie może ją również zakończyć.",
    few: "Nie udało się sprawdzić {count} aplikacji na tym połączeniu, więc rozłączenie może je również zakończyć.",
    many: "Nie udało się sprawdzić {count} aplikacji na tym połączeniu, więc rozłączenie może je również zakończyć.",
    other:
      "Nie udało się sprawdzić {count} aplikacji na tym połączeniu, więc rozłączenie może je również zakończyć.",
  },
  "admin.vocab.join2": "{a} i {b}",
  "admin.vocab.joinMany": "{list} i {last}",
  "admin.skills.write": "Napisz umiejętność",
  "admin.skills.description":
    "Nazwane instrukcje, które każdy może uruchomić przez /. Umiejętność nie dodaje żadnego dostępu. Może tylko poprosić asystenta, aby użył tego, co już ma.",
  "admin.skills.installed.title": "Zainstalowane",
  "admin.skills.installed.description":
    "Dla wszystkich w tej instalacji. Każdy pisze własne na swojej stronie Umiejętności.",
  "admin.skills.loadError":
    "Nie udało się wczytać umiejętności. Odśwież stronę.",
  "admin.skills.empty":
    "Nie ma jeszcze umiejętności. Napisz jedną przyciskiem Napisz umiejętność.",
  "admin.skills.dlg.title": "Napisz umiejętność dla wszystkich",
  "admin.skills.dlg.description":
    "Ludzie wpisują slug po /. Asystent wykonuje wtedy instrukcje. Każdy może jej używać, a Ty wybierasz, którzy asystenci ją mają.",
  "admin.skills.slug": "Slug",
  "admin.skills.title": "Tytuł",
  "admin.skills.summary": "Podsumowanie",
  "admin.skills.summaryPlaceholder": "Jedna linia",
  "admin.skills.instructions": "Instrukcje",
  "admin.skills.instructionsPlaceholder":
    "Co asystent ma zrobić, gdy ta umiejętność jest używana.",
  "admin.skills.install": "Zainstaluj umiejętność",
  "engines.intro":
    "Silnik to to, co myśli za każdego członka. Najpierw odpowiadają Twoje własne logowania, chyba że wybierzesz inną kolejność; wszystko, co płatne, pozostaje wyłączone, dopóki tego nie powiesz.",
  "engines.loadFailed": "Nie udało się wczytać silników. Odśwież stronę.",
  "engines.fallback": "Nie udało się wyświetlić listy silników.",
  "engines.noEngines": "Nie zgłoszono jeszcze żadnych silników.",
  "engines.statesTitle": "Silniki i ich stan",
  "engines.sectionsLabel": "Sekcje silników",
  "engines.tab.overview": "Przegląd",
  "engines.tab.providers": "Dostawcy",
  "engines.tab.members": "Przydziały asystentów",
  "engines.tab.usage": "Zużycie",
  "engines.asideLabel": "Klucze i wydatki",
  "engines.keys.title": "Klucze",
  "engines.keys.text":
    "Tutaj będą przechowywane tylko klucze do bramek. FreeDuet nigdy nie zapisuje Twoich logowań do Claude i ChatGPT.",
  "engines.keys.notBuilt":
    "Klucz dodaje się na karcie jego silnika. Jest przechowywany w tej instalacji i nigdy więcej nie jest pokazywany.",
  "engines.spending.title": "Wydatki",
  "engines.spending.text":
    "Wydatki nie są jeszcze pokazywane na tej stronie. Płatny silnik działa tylko wtedy, gdy ta instalacja na to pozwala.",
  "engines.today": "Dziś",
  "engines.reason.off":
    "Silniki są wyłączone w tej instalacji (FREEDUET_ROUTER=off), więc nie ma nic do pokazania.",
  "engines.reason.not_set_up":
    "W tej instalacji nie jest skonfigurowany żaden agent FreeDuet, więc nie ma silników do pokazania.",
  "engines.reason.unreachable":
    "Agent FreeDuet nie odpowiedział, więc silników nie można teraz odczytać. Ta strona pyta ponownie co 30 sekund.",
  "engines.state.ready": "Gotowy",
  "engines.state.degraded": "Gotowy, ale ostatnio występowały błędy",
  "engines.state.limitedAt": "Osiągnął swój limit do {at}",
  "engines.state.limited": "Osiągnął swój limit na razie",
  "engines.state.outOfCreditAt": "Brak środków, kolejna próba: {at}",
  "engines.state.outOfCredit": "Brak środków",
  "engines.state.notAnsweringAt": "Nie odpowiada, kolejna próba: {at}",
  "engines.state.notAnswering": "Na razie nie odpowiada",
  "engines.state.checking": "Sprawdzanie, czy znowu odpowiada",
  "engines.state.gatewayKey":
    "Jego bramka nie przyjęła klucza. Sprawdź klucz, który jej podałeś.",
  "engines.state.signedOut":
    "Wylogowany: zaloguj się ponownie własnym logowaniem silnika",
  "engines.state.refusedWhy": "Nie uruchomiono: {reason}",
  "engines.state.refused": "Nie uruchomiono: powód nie jest znany.",
  "engines.state.unknown": "Stan nieznany",
  "engines.state.toolsAsText":
    "Jego ostatnia odpowiedź zapisała wywołania narzędzi jako tekst zamiast ich użyć: wybierz model, który obsługuje narzędzia",
  "engines.pill.working": "Działa",
  "engines.pill.checking": "Sprawdzanie",
  "engines.pill.limited": "Ograniczony",
  "engines.pill.outOfCredit": "Brak środków",
  "engines.pill.notAnswering": "Nie odpowiada",
  "engines.pill.signedOut": "Wylogowany",
  "engines.pill.locked": "Zablokowany",
  "engines.pill.unknown": "Nieznany",
  "engines.members.title": "Kto czego używa",
  "engines.members.description":
    "Silniki, które próbuje każdy członek, w kolejności, w jakiej je próbuje, oraz co się dzieje, gdy któryś się wyczerpie. Zmiana obowiązuje od następnej wiadomości członka i możesz ją cofnąć.",
  "engines.members.col.member": "Członek",
  "engines.members.col.order": "Kolejność silników",
  "engines.members.col.switching": "Gdy silnik się wyczerpie",
  "engines.order.note":
    "Przeciągnij silnik, aby go przenieść, a potem zapisz kolejność. Twoje własne logowania są pierwsze, chyba że wybierzesz inaczej: jeśli przesunięcie ustawia darmowy lub płatny silnik przed nimi, najpierw zostaniesz poproszony o potwierdzenie.",
  "engines.order.warnTitle.free_before_login":
    "Darmowy silnik odpowiadałby przed Twoim własnym logowaniem",
  "engines.order.warnTitle.paid_before_free_or_login":
    "Płatny silnik byłby przed darmowym silnikiem lub logowaniem",
  "engines.order.warnText.free_before_login":
    "Jeśli to usługa w chmurze, wiadomości tego członka trafiają najpierw do tego dostawcy, który może je zachować. Jego odpowiedzi mogą być też gorszej jakości niż te z Twojego logowania.",
  "engines.order.warnText.paid_before_free_or_login":
    "Płatny silnik odpowiada przed silnikami, które po nim następują, więc to, na co odpowie, może kosztować pieniądze. Jeśli jest pierwszy na liście, każda wiadomość może kosztować pieniądze od pierwszej. Działa dopiero po tym, jak włączysz płatne silniki i ustawisz swoje limity.",
  "engines.order.newLabel": "Nowa kolejność:",
  "engines.order.tick": "Rozumiem, użyj tej kolejności",
  "engines.order.confirm": "Potwierdź",
  "engines.order.tickLabel": "Rozumiem, użyj tej kolejności dla: {name}",
  "engines.order.confirmLabel": "Potwierdź nową kolejność dla: {name}",
  "engines.order.cancelLabel": "Anuluj nową kolejność dla: {name}",
  "engines.order.own": "Twoja kolejność: logowania nie są pierwsze",
  "engines.order.recommended": "Użyj zalecanej kolejności",
  "engines.order.recommendedLabel": "Użyj zalecanej kolejności dla: {name}",
  "engines.order.chipLabel": "{engine}, pozycja {position} z {total}",
  "engines.order.dragHint":
    "Przeciągnij, aby przenieść. Z klawiatury: spacja podnosi, strzałki przesuwają, spacja upuszcza, Esc anuluje.",
  "engines.order.liftedAnnounce":
    "{engine} podniesiony, pozycja {position} z {total}. Strzałki go przesuwają, spacja upuszcza, Esc anuluje.",
  "engines.order.movedAnnounce":
    "{engine} przeniesiony na pozycję {position} z {total}.",
  "engines.order.droppedAnnounce":
    "{engine} upuszczony na pozycji {position} z {total}.",
  "engines.order.cancelledAnnounce":
    "Przenoszenie anulowane. {engine} jest na pozycji {position} z {total}.",
  "engines.order.save": "Zapisz kolejność",
  "engines.order.saveLabel": "Zapisz nową kolejność dla {name}",
  "engines.order.discard": "Odrzuć zmiany",
  "engines.order.discardLabel": "Odrzuć zmiany kolejności dla {name}",
  "engines.order.unsaved": "Jeszcze nie zapisano",
  "engines.order.saveFailed": "Nie udało się zapisać kolejności.",
  "engines.claude.default": "Domyślne z subskrypcji",
  "engines.claude.effort.low": "Niski",
  "engines.claude.effort.medium": "Średni",
  "engines.claude.effort.high": "Wysoki",
  "engines.claude.effort.xhigh": "Bardzo wysoki",
  "engines.claude.effort.max": "Maksymalny",
  "engines.claude.effortLabel": "Wysiłek",
  "engines.claude.note":
    "Tylko Claude Code. Model, którego Twoja subskrypcja nie może używać, kończy tę turę własnym błędem Claude Code. Nic nie jest wyłączane, a „Domyślne z subskrypcji” cofa wybór.",
  "engines.claude.modelAria": "Model Claude dla: {name}",
  "engines.claude.effortAria": "Wysiłek Claude dla: {name}",
  "engines.claude.saved":
    "Wybór Claude zapisany. Obowiązuje od następnej wiadomości.",
  "engines.members.saveFailed": "Nie udało się zapisać Twojego wyboru.",
  "engines.members.undoFailed": "Nie udało się cofnąć tej zmiany.",
  "engines.mode.groupLabel": "Gdy silnik się wyczerpie, dla: {name}",
  "engines.mode.controlLabel": "{label} dla: {name}",
  "engines.mode.undoLabel": "Cofnij zmianę dla: {name}",
  "engines.mode.automatic.label": "Przełączaj automatycznie",
  "engines.mode.automatic.effect":
    "Gdy silnik się wyczerpie, odpowiada następny i dowiadujesz się, który.",
  "engines.mode.askFirst.label": "Najpierw zapytaj mnie",
  "engines.mode.askFirst.effect":
    "Gdy silnik się wyczerpie, zostaniesz zapytany: przełączyć, poczekać albo wskazać inny silnik.",
  "engines.leftOut.line": "Nieużywany: {engine}, ponieważ {why}.",
  "engines.leftOut.locked": "plik instalacji na to nie pozwala",
  "engines.leftOut.disabled": "jest wyłączony",
  "engines.leftOut.paid_gateway":
    "to płatna bramka, której FreeDuet jeszcze nie uruchamia",
  "engines.leftOut.metered_off": "płatne silniki są wyłączone",
  "engines.leftOut.cap_zero": "jego limit wydatków wynosi zero",
  "engines.leftOut.refused_free":
    "wskazuje model, który nie jest darmowy, więc FreeDuet go nie użyje: wybierz darmowy model",
  "engines.leftOut.refused_path":
    "jego adres nie jest obsługiwany przez FreeDuet dla tego dostawcy, więc FreeDuet go nie użyje: zmień adres",
  "engines.leftOut.not_set_up": "nie jest skonfigurowany w tej instalacji",
  "engines.leftOut.other": "nie zostanie uruchomiony",
  "engines.chain.none":
    "Żaden silnik nie może teraz odpowiadać za tego członka.",
  "engines.chain.one": "Próbuje tylko {engine}.",
  "engines.chain.many": "Próbuje {list}.",
  "engines.chain.then": ", potem ",
  "engines.pin":
    "Przypięty do {engine} przez plik instalacji: nigdy nie przełącza się na inny silnik.",
  "engines.alone":
    "Dla tego członka skonfigurowano tylko {engine}, więc nie ma jeszcze na co przełączyć. Twój wybór zostaje zachowany na czas, gdy już będzie.",
  "engines.source.yours": "Twój wybór. Plik instalacji mówi: {mode}.",
  "engines.source.file": "Z pliku instalacji.",
  "engines.block.not_at_the_computer":
    "Zmień to na komputerze, na którym działa FreeDuet.",
  "engines.block.not_paired_with_the_computer":
    "Najpierw sparuj tę przeglądarkę z komputerem, na którym działa FreeDuet: uruchom tam `bash scripts/open.sh` i otwórz link tutaj.",
  "engines.block.agent_too_old": "Zaktualizuj FreeDuet, aby to zmienić.",
  "engines.block.choices_unreadable":
    "Nie udało się odczytać Twoich wyborów, więc używane są ustawienia instalacji. Nic z tego, co wybrałeś, nie przepada.",
  "engines.saved": "Zapisano. Obowiązuje od następnej wiadomości członka.",
  "engines.undone":
    "Cofnięto. Poprzednie ustawienie obowiązuje od następnej wiadomości członka.",
  "engines.providers.title": "Dodaj silnik",
  "engines.providers.description":
    "Włącz silnik, wklej jego klucz i naciśnij Zapisz, a potem Testuj. Zmiana obowiązuje od następnej wiadomości.",
  "engines.providers.pickerLabel": "Dostawca",
  "engines.providers.blurb.ollama":
    "Modele działające na Twoim własnym komputerze.",
  "engines.providers.blurb.llamacpp":
    "Serwer llama.cpp na Twoim własnym komputerze lub w Twojej sieci.",
  "engines.providers.blurb.lmstudio":
    "Lokalny serwer LM Studio na Twoim własnym komputerze.",
  "engines.providers.blurb.freellmapi":
    "Router, który uruchamiasz sam i który zbiera darmowe plany wielu dostawców pod jednym adresem.",
  "engines.providers.blurb.groq":
    "Szybkie otwarte modele, darmowe z dziennymi limitami.",
  "engines.providers.blurb.google": "Modele Gemini, darmowe z limitami.",
  "engines.providers.blurb.mistral":
    "Modele Mistral w darmowym planie, z limitami.",
  "engines.providers.blurb.openrouter":
    "Tylko modele, które nic nie kosztują: identyfikator kończący się na :free albo openrouter/free.",
  "engines.providers.blurb.cloudflare":
    "Otwarte modele w Cloudflare, darmowe z dziennym limitem. Wpisz własne konto w adresie.",
  "engines.providers.blurb.cerebras": "Bardzo szybkie otwarte modele.",
  "engines.providers.blurb.anthropic-api":
    "Claude z kredytami płatnymi za zużycie.",
  "engines.providers.tag.local": "Lokalny",
  "engines.providers.tag.router": "Zaawansowane: Twój własny router",
  "engines.providers.tag.free": "Darmowy z limitami",
  "engines.providers.tag.trial": "Okres próbny, wymaga karty",
  "engines.providers.tag.paid": "Płatny",
  "engines.providers.cloudWarning":
    "Dane wysłane do tej usługi opuszczają Twój komputer.",
  "engines.providers.routerWarning":
    "Twoje wiadomości trafiają do routera, który przekazuje je darmowym dostawcom włączonym w jego wnętrzu. Opuszczają Twój komputer, a ci dostawcy mogą je zachować.",
  "engines.providers.routerAdvanced":
    "Opcja zaawansowana, nie zalecane ustawienie domyślne: sam projekt opisuje się jako przeznaczony wyłącznie do osobistych eksperymentów. FreeDuet go nie instaluje ani nie uruchamia. Klucze Twoich dostawców zostają w jego wnętrzu; FreeDuet zachowuje tylko jeden token dostępu, który Ci wydaje.",
  "engines.providers.routerAddress":
    "Jego własny domyślny port, 3001, jest portem FreeDuet. Uruchom go na innym porcie i wpisz adres z /v1 na końcu. Na tym komputerze http wystarczy. Poza tym komputerem akceptowana jest tylko Twoja własna sieć (adres LAN lub nazwa .local), przez https. Publiczny host jest odrzucany.",
  "engines.providers.address": "Adres serwera",
  "engines.providers.loadList": "Wczytaj listę",
  "engines.providers.saveSettings": "Zapisz ustawienia",
  "engines.providers.test": "Testuj",
  "engines.providers.freeModelsNote":
    "Darmowe modele często się zmieniają i mogą zachować to, co wyślesz.",
  "engines.providers.freeModelsLoading":
    "Wczytywanie darmowych modeli, które mogą używać narzędzi.",
  "engines.providers.freeModelsStale":
    "Przed chwilą nie udało się połączyć z OpenRouter. To ostatnia wczytana lista.",
  "engines.providers.freeModelsFallback":
    "Przed chwilą nie udało się połączyć z OpenRouter. Oferowany jest tylko darmowy router.",
  "engines.providers.freeRouterLabel":
    "openrouter/free (OpenRouter wybiera darmowy model)",
  "engines.providers.keySaved":
    "Klucz zapisany. Nigdy więcej nie jest pokazywany.",
  "engines.providers.keyPlaceholder": "Wklej tutaj klucz",
  "engines.providers.notOnKey":
    "Jeszcze nie włączony. Wklej klucz i naciśnij Zapisz.",
  "engines.providers.notOnSettings":
    "Jeszcze nie włączony. Wybierz model i naciśnij Zapisz ustawienia.",
  "engines.providers.settingsSaved":
    "Zapisano. Obowiązuje od następnej wiadomości.",
  "engines.providers.keyRemoved": "Klucz usunięty. Silnik jest wyłączony.",
  "engines.providers.lockedOwnFile":
    "Napisałeś własny plik silników, więc te karty tylko go pokazują. Zmień go tam.",
  "engines.providers.users.paid":
    "Wyłączony, dopóki nie będzie limitów wydatków. FreeDuet nie pozwoli płatnemu silnikowi działać wcześniej.",
  "engines.providers.users.trial":
    "Jego darmowy plan to okres próbny, który wymaga karty, więc FreeDuet nie oferuje go jako darmowego. Pozostaje wyłączony.",
  "engines.providers.users.members":
    "Dla członków: tak, po ich logowaniu do Claude. Dla pomocników lite: tak.",
  "engines.providers.users.notYet":
    "Dla członków: jeszcze nie. Dla pomocników lite: tak.",
  "engines.providers.check.ok": "Odpowiedział. Działa.",
  "engines.providers.check.key_rejected":
    "Klucz nie został przyjęty. Sprawdź go i zapisz ponownie.",
  "engines.providers.check.model_missing":
    "Serwer nie zna tego modelu. Sprawdź nazwę modelu.",
  "engines.providers.check.rate_limited":
    "Limit lub środki są na razie wyczerpane. Spróbuj ponownie później.",
  "engines.providers.check.other":
    "Nic nie odpowiedziało albo odpowiedź nie została zrozumiana.",
  "engines.providers.check.busy":
    "Dostawca jest teraz przeciążony: spróbuj później albo wybierz lżejszy model.",
  "engines.providers.refusal.paid":
    "Ten silnik jest płatny. Nie można go tu włączyć, dopóki nie ma limitów wydatków.",
  "engines.providers.refusal.trial_needs_card":
    "Jego darmowy poziom to okres próbny wymagający karty, więc nie jest podawany jako darmowy. Nie można go tu włączyć.",
  "engines.providers.refusal.key_first":
    "Najpierw zapisz klucz. Nic nie zostało zmienione.",
  "engines.providers.refusal.address_host":
    "Ten adres jest niedozwolony. Klucz trafia tylko pod adres samego dostawcy, a silnik lokalny tylko na ten komputer albo do twojej sieci. Nic nie zostało zmienione.",
  "engines.providers.refusal.members_shape":
    "Tych członków nie można wybrać. Nic nie zostało zmienione.",
  "engines.providers.refusal.switch_on_first":
    "Włącz silnik, zanim wybierzesz członków. Nic nie zostało zmienione.",
  "engines.providers.refusal.model_first":
    "Najpierw wybierz model. Nic nie zostało zmienione.",
  "engines.providers.refusal.address_first":
    "Najpierw wpisz adres serwera (w Cloudflare razem z twoim kontem). Nic nie zostało zmienione.",
  "engines.providers.refusal.address_shape":
    "Ten adres serwera jest nieprawidłowy. Nic nie zostało zmienione.",
  "engines.providers.refusal.address_fixed":
    "Adresu tego dostawcy nie można zmienić. Nic nie zostało zmienione.",
  "engines.providers.refusal.model_shape":
    "Ta nazwa modelu jest nieprawidłowa. Nic nie zostało zmienione.",
  "engines.providers.refusal.model_not_free":
    "Tu przyjmowany jest tylko model darmowy: kończący się na :free albo openrouter/free. Nic nie zostało zmienione.",
  "engines.providers.refusal.model_not_listed_free":
    "U tego dostawcy przyjmowany jest tylko model darmowy: kilo-auto/free lub identyfikator kończący się na :free w Kilo Gateway, glm-4.7-flash albo glm-4.5-flash w Z.ai. Nic nie zostało zmienione.",
  "engines.providers.refusal.model_not_flash":
    "Tylko model Flash (na przykład gemini-3.8-flash) ma darmowy poziom w Google AI Studio. Nic nie zostało zmienione.",
  "engines.providers.refusal.key_shape":
    "To nie wygląda na klucz. Nic nie zostało zapisane.",
  "engines.providers.refusal.no_key_needed": "Ten silnik nie używa klucza.",
  "engines.providers.refusal.file_is_yours":
    "Masz własny plik silników, więc ta strona go nie rusza. Zmień go tam.",
  "engines.providers.refusal.unknown_provider": "Nie ma takiego dostawcy.",
  "engines.providers.refusal.invalid":
    "Ta zmiana nie jest przyjmowana. Nic nie zostało zmienione.",
  "engines.providers.refusal.file_unreadable":
    "Nie udało się odczytać pliku silników. Nic nie zostało zmienione.",
  "engines.providers.refusal.file_not_written":
    "Nie udało się zapisać zmiany. Nic nie zostało zmienione.",
  "engines.providers.refusal.no_audit":
    "Ta instalacja nie może zapisać zmiany, więc nic nie zostało zmienione.",
  "engines.providers.refusal.unreachable":
    "Usługa silników FreeDuet nie odpowiedziała. Nic nie zostało zmienione.",
  "engines.providers.freeNote":
    "„Darmowy” to etykieta FreeDuet, wzięta z warunków dostawcy. Niektórzy dostawcy (na przykład Google) naliczą Ci opłatę, jeśli dla Twojego projektu włączone jest rozliczanie.",
  "engines.providers.googleData":
    "W darmowym planie Google to, co wysyłasz, może służyć do ulepszania jego produktów i może być czytane przez ludzi. W Europejskim Obszarze Gospodarczym, Szwajcarii i Wielkiej Brytanii tak nie jest.",
  "engines.providers.liveNote":
    "Model Live: model głosowy. FreeDuet czyta pisemną transkrypcję jego mówionej odpowiedzi i nie zapisuje dźwięku.",
  "engines.providers.blurb.kilo":
    "Darmowe modele wielu dostawców, przez Kilo Gateway.",
  "engines.providers.blurb.anonrouter":
    "Prywatne modele AI, płatne za użycie z przedpłaconych środków. To kosztuje, więc nie da się tego tu włączyć.",
  "engines.providers.blurb.zai": "Darmowe modele GLM od Z.ai.",
  "engines.providers.kiloData":
    "Darmowe modele Kilo mogą działać u dostawców, którzy zapisują, co dostają, i używają tego do ulepszania swoich usług. Członkowie zajmują się pocztą i danymi osobowymi: nie wybieraj członka, którego praca jest prywatna.",
  "engines.providers.zaiData":
    "Serwery Z.ai są w Chinach. FreeDuet nie sprawdził jeszcze zasad Z.ai dotyczących danych.",
  "engines.providers.useFor": "Używaj dla",
  "engines.providers.useForNone":
    "Żaden członek jeszcze go nie używa. Używają go pomocnicy lite. Zaznacz członków, którzy mogą wysyłać swoją pracę do tej usługi.",
  "engines.providers.warn.inbox": "Wysyła Twoją pocztę do tej usługi.",
  "engines.providers.warn.concierge": "Wysyła Twoje rezerwacje do tej usługi.",
  "engines.providers.modelsEmpty": "Lista jest pusta. Wpisz nazwę modelu.",
  "engines.providers.modelsLoaded": {
    one: "Wczytano {count} model. Wybierz jeden w polu.",
    few: "Wczytano {count} modele. Wybierz jeden w polu.",
    many: "Wczytano {count} modeli. Wybierz jeden w polu.",
    other: "Wczytano {count} modelu. Wybierz jeden w polu.",
  },
  "engines.providers.switchOn": "Włącz {name}",
  "engines.providers.changeFailed": "Nie udało się tego zmienić.",
  "engines.providers.keySaveFailed": "Nie udało się zapisać klucza.",
  "engines.providers.listFailed": "Nie udało się wczytać listy.",
  "engines.providers.keyRemoveFailed": "Nie udało się usunąć klucza.",
  "engines.providers.saveFailed": "Nie udało się tego zapisać.",
  "engines.providers.testFailed": "Nie udało się uruchomić testu.",
  "engines.tokens.title": "Tokeny",
  "engines.tokens.description":
    "Co każdy członek zużył w każdym silniku, tak jak zgłosił to sam silnik. Dni liczone są w UTC.",
  "engines.tokens.fallback": "Nie udało się wczytać liczników tokenów.",
  "engines.tokens.empty": "Nie policzono jeszcze żadnej tury.",
  "engines.tokens.unavailable": "Liczniki tokenów są teraz niedostępne.",
  "engines.tokens.problem":
    "Nie udało się odczytać pliku z licznikami, więc niektórych liczb może brakować.",
  "engines.tokens.notReported": "niezgłoszone",
  "engines.tokens.col.engine": "Silnik",
  "engines.tokens.col.week": "Ostatnie 7 dni",
  "engines.tokens.allMembers": "Wszyscy członkowie",
  "engines.tokens.note":
    "Wejście liczy każdy token podany modelowi, także te z pamięci podręcznej. Każdy wiersz liczy próby silnika: ponowna próba na tym samym silniku liczy się znowu. Próba, w której silnik nic nie zgłosił, dodaje swój czas i żadnych tokenów. Czas jest mierzony tutaj, od początku do końca każdej próby.",
  "engines.tokens.savedWeek": "Zaoszczędzone w ostatnich 7 dniach",
  "engines.tokens.savedNote":
    "Zaoszczędzone oznacza tokeny, które przeszły przez darmowe silniki, w chmurze lub na Twoim własnym komputerze. Twoja subskrypcja Claude Code ma stałą opłatę, a płatne silniki kosztują pieniądze, więc żadne z nich się nie liczy.",
  "engines.tokens.currencyHelp":
    "Kliknij kwotę, aby przełączać między euro a dolarami.",
  "engines.tokens.reference":
    "Według cen katalogowych {model} ({input} wejścia, {output} wyjścia za milion tokenów, {date}); {euro} = {rate} ({rateDate}).",
  "engines.tokens.under": "poniżej {amount}",
  "engines.tokens.nothingYet": "jeszcze nic",
  "engines.tokens.plus": "plus {time}",
  "engines.tokens.toDollars": "{amount}. Pokaż kwoty w dolarach",
  "engines.tokens.toEuros": "{amount}. Pokaż kwoty w euro",
  "engines.tokens.amount": "{amount} tokenów",
  "engines.tokens.timeLocal": "{time} na Twoim własnym GPU",
  "engines.tokens.timeCloud": "{time} na darmowym silniku w chmurze",
  "engines.tokens.and": " i ",
  "engines.tokens.timeTail": "{parts}, tokeny niezgłoszone",
  "engines.tokens.cell": "{input} wejścia · {output} wyjścia",
  "engines.tokens.partial": "zgłoszono {reported} z {total} prób",
  "engines.dur.under": "poniżej 1 min",
  "engines.dur.min": "{minutes} min",
  "engines.dur.hourMin": "{hours} godz. {minutes} min",
  "engines.usage.bySource": "Według źródła",
  "engines.usage.byMember": "Według członka",
  "engines.usage.time": "Czas",
  "engines.usage.source.person": "Ty",
  "engines.usage.source.routine": "Rutyny",
  "engines.usage.source.handoff": "Między członkami",
  "engines.usage.source.other": "Inne",
  "engines.usage.source.unknown": "Wcześniej (niezapisane)",
  "engines.usage.title": "Gdzie poszło ostatnie 7 dni",
  "engines.usage.note":
    "Udziały dotyczą tokenów zgłoszonych przez silniki (wejście plus wyjście) albo czasu, gdy wybrano „Czas”; próby, które nie zgłosiły tokenów, dodają tylko czas. „Ty” to Twoje własne wiadomości, „Rutyny” to rutyny i kontrole, „Między członkami” to przekazania, a „Inne” to wszystko pozostałe, na przykład własne uruchomienia wdrożenia.",
  "engines.usage.nothing": "W ostatnich 7 dniach nic nie policzono.",
  "engines.usage.chartsFailed":
    "Nie udało się narysować wykresów zużycia. Tabela poniżej nie jest tym dotknięta.",
  "engines.usage.restMembers": "Pozostali członkowie",
  "engines.usage.limitTitle": "Limity planu",
  "engines.usage.limitNone":
    "Żaden silnik nie jest teraz wstrzymany przez limit.",
  "engines.usage.limitNote":
    "Procent tygodniowego limitu Twojego planu nie jest pokazywany: subskrypcja nie zgłasza go FreeDuet. Silnik mówi o tym tylko wtedy, gdy osiągnął limit, wraz z godziną, o której ma wrócić.",
  "engines.usage.limitFive":
    "Ostatnie 5 godzin: {percent}, zeruje się o {time}",
  "engines.usage.limitFiveNoTime": "Ostatnie 5 godzin: {percent}",
  "engines.usage.limitWeek": "Tydzień: {percent}, zeruje się o {time}",
  "engines.usage.limitWeekNoTime": "Tydzień: {percent}",
  "engines.usage.limitSeen": "odczytano o {time}",
  "engines.usage.limitOk": "w granicach limitu",
  "engines.usage.limitWarn": "blisko limitu",
  "engines.usage.limitHit": "limit osiągnięty do {time}",
  "engines.usage.limitHitNow": "limit osiągnięty",
  "engines.usage.range": "{from} do {to}, dni UTC",
  "engines.usage.splitBy": "Podziel według",
  "engines.usage.measure": "Miara",
  "engines.usage.perDay": "{title}: {metric} dziennie",
  "engines.usage.perDayUtc": "{title}: {metric} dziennie, UTC",
  "engines.usage.day": "Dzień",
  // connections-begin
  "connections.connect": "Połącz",
  "connections.reconnect": "Połącz ponownie",
  "connections.connected": "Połączono",
  "connections.teamAccount": "Konto zespołu",
  "connections.disconnect": "Rozłącz",
  "connections.disconnecting": "Rozłączanie…",
  "connections.startFailed":
    "Nie udało się rozpocząć łączenia, więc nic nie zostało połączone. Spróbuj ponownie albo zapytaj administratora, jeśli to się powtarza.",
  "connections.list.auth.no-broker":
    "Łączenie aplikacji nie jest jeszcze skonfigurowane, więc nic nie zostało zapisane. Poproś administratora, aby je skonfigurował.",
  "connections.list.auth.not-supported":
    "Aplikacje łączysz tutaj jednorazowo, przyciskiem Połącz na stronie aplikacji. Nie są autoryzowane akcja po akcji.",
  "connections.list.auth.missing-handle":
    "Ten link nie mówi, którą autoryzację kończy, więc nic nie zostało zrobione. Zacznij od nowa na stronie aplikacji.",
  "connections.list.auth.no-attempt":
    "Nie ma autoryzacji w toku, którą mógłbyś dokończyć. Mogła wygasnąć albo rozpocząć się w innej sesji. Zacznij od nowa na stronie aplikacji.",
  "connections.list.auth.vendor-unavailable":
    "Aplikacja nie odpowiedziała, gdy {product} próbował dokończyć tę autoryzację, więc nic nie zostało zapisane. Spróbuj linku ponownie za chwilę.",
  "connections.list.auth.not-your-authorization":
    "Ten link nie pasuje do autoryzacji, którą masz w toku, więc nic nie zostało zapisane. Dokończ ją w karcie, w której ją rozpocząłeś, albo zacznij od nowa na stronie aplikacji.",
  "connections.list.auth.not-finished":
    "Ta autoryzacja nie została jeszcze zakończona, więc nic nie zostało zapisane. Dokończ ją w aplikacji, a potem otwórz link ponownie.",
  "connections.list.auth.authorization-failed":
    "Aplikacja nie dokończyła tej autoryzacji, więc nic nie zostało zapisane. Zacznij od nowa na stronie aplikacji.",
  "connections.list.auth.context-changed":
    "Konto tej aplikacji zmieniło się, gdy autoryzacja była otwarta, więc nic nie zostało zapisane. Dostęp nadany staremu kontu został usunięty. Zacznij od nowa na stronie aplikacji.",
  "connections.list.auth.not-permitted":
    "Nie możesz już połączyć konta tej aplikacji, więc nic nie zostało zapisane. Twój dostęp lub konfiguracja aplikacji zmieniły się, gdy autoryzacja była otwarta. Zapytaj administratora, jeśli spodziewałeś się, że ją dokończysz.",
  "connections.list.auth.cancelled":
    "Ta autoryzacja została anulowana w trakcie kończenia, więc nic nie zostało zapisane. Dostęp, który nadała, został usunięty.",
  "connections.list.auth.cancelled-left-live":
    "Ta autoryzacja została anulowana w trakcie kończenia, więc nic nie zostało zapisane. Dostępu, który nadała, nie udało się usunąć, więc aplikacja może nadal pozwalać na akcję, którą anulowałeś. Aby go usunąć, rozłącz aplikację na jej stronie, potem połącz ją ponownie i autoryzuj tylko to, czego chcesz.",
  "connections.list.auth.not-recorded":
    "Nie udało się zapisać tej autoryzacji, więc nic nie zostało zachowane. Zacznij od nowa na stronie aplikacji albo zapytaj administratora, jeśli to się powtarza.",
  "connections.list.description":
    "Aplikacje i konta, których Twoi asystenci używają jako Ty. Otwórz jedno, aby je połączyć lub zmienić.",
  "connections.list.connectFailed":
    "Nie udało się połączyć tego konta. Nic nie zostało zapisane. Spróbuj ponownie.",
  "connections.list.title": "Twoje połączenia",
  "connections.list.loading": "Wczytywanie połączeń…",
  "connections.list.loadError":
    "Nie udało się wczytać Twoich połączeń. Odśwież stronę albo zapytaj administratora, jeśli to się powtarza.",
  "connections.list.empty":
    "Na razie nie ma nic do połączenia. Aplikacje pojawią się tutaj, gdy administrator je włączy.",
  "connections.list.count": "{inUse} w użyciu · {total} łącznie",
  "connections.list.search": "Szukaj połączeń",
  "connections.list.noMatch": "Nic nie pasuje do „{query}”.",
  "connections.list.linksError":
    "Nie udało się wczytać GitHub i Slack, więc nie ma ich na liście. Odśwież stronę.",
  "connections.list.connectNamed": "Połącz {title}",
  "connections.list.reconnectNamed": "Połącz ponownie {title}",
  "connections.app.landed": "Właśnie autoryzowałeś: {action}.",
  "connections.app.pendingTitle": "Konto",
  "connections.app.loadError":
    "Nie udało się wczytać tego połączenia. Odśwież stronę albo zapytaj administratora, jeśli to się powtarza.",
  "connections.app.appLoadError":
    "Nie udało się wczytać tej aplikacji. Odśwież stronę albo zapytaj administratora, jeśli to się powtarza.",
  "connections.app.notSetUp":
    "{title} nie jest jeszcze skonfigurowany. Administrator musi go włączyć, zanim ktokolwiek będzie mógł go połączyć.",
  "connections.app.sharedDesc":
    "Udostępnione przez Twoją organizację. Asystenci działają jako konto zespołu.",
  "connections.app.brokeredDesc":
    "Asystenci używają tego jako Ty i widzą tylko to, co Ty możesz zobaczyć.",
  "connections.app.reassurance": "Żaden asystent nie może używać tego jako Ty.",
  "connections.app.tripPerAction": "Autoryzuj poniżej akcje, które chcesz.",
  "connections.app.tripConnect":
    "Łącząc, przechodzisz do {title}, aby zatwierdzić dostęp.",
  "connections.app.connectedDesc":
    "Asystenci, których dopuścisz, używają Twojego {title} jako Ty. Rozłączenie usuwa ich dostęp wszędzie.",
  "connections.app.notYours": "Tej aplikacji nie łączysz sam.",
  "connections.app.oneShared":
    "Asystenci używają dla tej aplikacji jednego wspólnego konta, takiego samego dla wszystkich.",
  "connections.app.noApp": "{product} nie ma aplikacji o tej nazwie.",
  "connections.app.yourAccount": "Twoje konto",
  "connections.app.notAvailable":
    "Jeszcze niedostępne. Administrator musi to najpierw włączyć.",
  "connections.app.connectedAsYou":
    "Asystenci, których dopuścisz, używają tego jako Ty i widzą tylko to, co Ty możesz zobaczyć.",
  "connections.app.notConnected":
    "Żaden asystent nie może używać tego jako Ty. Łącząc, przechodzisz do {vendor}, aby zatwierdzić dostęp.",
  "connections.app.disconnectedDone":
    "Rozłączono. {product} nie może już używać Twojego konta {vendor}.",
  "connections.app.disconnectedUnconfirmed":
    "Rozłączono tutaj. {vendor} tego nie potwierdził, więc usuń też {product} w ustawieniach dostępu stron trzecich na swoim koncie {vendor}.",
  "connections.app.accessDesc":
    "To, na co pozwoliłeś, tak jak zapisał to {vendor}. Może to być mniej, niż zażądał {product}.",
  "connections.app.access": "Dostęp",
  "connections.app.allowed": "Dozwolone",
  "connections.app.vendorDidntSay": "{vendor} tego nie podał.",
  "connections.identity.toolsDesc":
    "Pozwala Twoim asystentom czytać i zmieniać Twoje repozytoria jako Ty. Łączysz to osobno od swojego konta powyżej.",
  "connections.identity.tools": "Narzędzia",
  "connections.identity.githubTools": "Narzędzia GitHub",
  "connections.identity.notConnected": "Niepołączone",
  "connections.mail.neverRun": "Jeszcze nie była uruchomiona.",
  "connections.mail.lastRun": {
    one: "Ostatnie uruchomienie {when}: {count} wiadomość. Łącznie {total}.",
    few: "Ostatnie uruchomienie {when}: {count} wiadomości. Łącznie {total}.",
    many: "Ostatnie uruchomienie {when}: {count} wiadomości. Łącznie {total}.",
    other: "Ostatnie uruchomienie {when}: {count} wiadomości. Łącznie {total}.",
  },
  "connections.mail.on": "Włączona. {activity}",
  "connections.mail.off": "Wyłączona",
  "connections.mail.switchOff": "Wyłącz",
  "connections.mail.switchOn": "Włącz",
  "connections.mail.delete": "Usuń",
  "connections.mail.lastProblem": "Ostatni problem: {error}",
  "connections.mail.description":
    "Stałe reguły, o które poprosiłeś na czacie. Twoi asystenci je przechowują i stosują do nowej poczty co kilka minut; to nie są filtry Gmaila. Usunięcie reguły nie cofa tego, co już zrobiła.",
  "connections.mail.title": "Reguły poczty",
  "connections.mail.search": "Szukaj reguł poczty",
  "connections.mail.statusLabel": "Stan reguły",
  "connections.mail.allStatuses": "Wszystkie stany",
  "connections.mail.optActive": "Aktywne",
  "connections.mail.optPaused": "Wstrzymane",
  "connections.mail.active": "Aktywna",
  "connections.mail.paused": "Wstrzymana",
  "connections.mail.noMatch": "Żadna reguła nie pasuje do tych filtrów.",
  "connections.mail.paging": {
    one: "{from}–{to} z {count} reguły",
    few: "{from}–{to} z {count} reguł",
    many: "{from}–{to} z {count} reguł",
    other: "{from}–{to} z {count} reguły",
  },
  "connections.mail.previous": "Poprzednie",
  "connections.mail.next": "Następne",
  "connections.secret.aMember": "Członek",
  "connections.secret.doneMemberCal":
    "Połączono. {name} może teraz czytać Twoją pocztę i Twój kalendarz jako Ty.",
  "connections.secret.doneMember":
    "Połączono. {name} może teraz czytać Twoją pocztę jako Ty.",
  "connections.secret.doneBotsCal":
    "Połączono. Asystenci, których dopuścisz, mogą teraz czytać Twoją pocztę i Twój kalendarz jako Ty.",
  "connections.secret.doneBots":
    "Połączono. Asystenci, których dopuścisz, mogą teraz czytać Twoją pocztę jako Ty.",
  "connections.secret.notAvailable":
    "Jeszcze niedostępne. Administrator musi to najpierw włączyć.",
  "connections.secret.statusError":
    "Nie udało się wczytać, czy już to połączyłeś. Odśwież stronę albo zapytaj administratora, jeśli to się powtarza.",
  "connections.secret.yourAccount": "Twoje konto",
  "connections.secret.connectedCal":
    "Połączono jako {address}. Twój kalendarz też jest połączony. Asystenci, których dopuścisz, używają tego jako Ty.",
  "connections.secret.connectedNoCal":
    "Połączono jako {address}. Żaden kalendarz nie jest połączony. Asystenci, których dopuścisz, używają tego jako Ty.",
  "connections.secret.notConnected":
    "Żaden asystent nie może używać tego jako Ty. Wklej poniżej hasło aplikacji, aby połączyć swój Gmail.",
  "connections.secret.useDifferent": "Użyj innego hasła aplikacji",
  "connections.secret.disconnected":
    "Rozłączono. {product} nie może już czytać Twojej poczty ani Twojego kalendarza. Aby mieć pewność, że hasło aplikacji przestanie działać, usuń je także na {url}.",
  "connections.secret.formDesc":
    "Dwa kroki w Google, potem wklej to, co Ci dadzą. Nic nie jest zapisywane, jeśli Gmail tego nie przyjmie.",
  "connections.secret.connectTitle": "Połącz",
  "connections.secret.memberWillUse":
    "{name} będzie używać tej skrzynki pocztowej.",
  "connections.secret.step1Lead":
    "Włącz weryfikację dwuetapową dla swojego konta Google, a potem utwórz hasło aplikacji na",
  "connections.secret.step1Tail":
    ". Nazwij je {product} i skopiuj szesnaście liter.",
  "connections.secret.step2Lead":
    "Aby Twoi asystenci widzieli też Twój kalendarz: w Kalendarzu Google otwórz Ustawienia, wybierz swój kalendarz i skopiuj jego",
  "connections.secret.step2Link": "Tajny adres w formacie iCal",
  "connections.secret.step2Tail": ". Ten krok jest opcjonalny.",
  "connections.secret.address": "Twój adres Gmail",
  "connections.secret.password": "Hasło aplikacji",
  "connections.secret.passwordHint":
    "Szesnaście liter od Google, ze spacjami lub bez. To nie jest Twoje zwykłe hasło.",
  "connections.secret.calendar": "Tajny adres kalendarza (opcjonalnie)",
  "connections.secret.calendarHint":
    "Każdy, kto ma ten adres, może czytać Twój kalendarz, więc jest przechowywany równie starannie jak hasło.",
  "connections.secret.checking": "Sprawdzanie w Gmailu…",
  "connections.secret.canDoTitle": "Co to pozwala robić Twoim asystentom",
  "connections.secret.canDoDesc":
    "Hasło aplikacji otwiera całą Twoją skrzynkę, więc warto wiedzieć, co to daje.",
  "connections.secret.canDo":
    "Twoi asystenci mogą przeszukiwać i czytać Twoją pocztę oraz zaglądać do Twojego kalendarza. Nie mogą niczego usuwać, przenosić ani oznaczać etykietami. Odpowiedź wychodzi dopiero po Twoim zatwierdzeniu i tylko do osób, które już są w wiadomości. Możesz rozłączyć w dowolnej chwili i możesz usunąć hasło aplikacji w Google, kiedy zechcesz.",
  "connections.mode.goesShared": "Wspólne konto zostanie rozłączone.",
  "connections.mode.goesNoShared": "Żadne wspólne konto nie jest połączone.",
  "connections.mode.goesPersonal": {
    one: "{count} konto osobiste zostanie rozłączone.",
    few: "{count} konta osobiste zostaną rozłączone.",
    many: "{count} kont osobistych zostanie rozłączonych.",
    other: "{count} konta osobistego zostanie rozłączonych.",
  },
  "connections.mode.makeShared": "Ustaw {title} jako wspólne",
  "connections.mode.makePersonal": "Ustaw {title} jako osobiste",
  "connections.mode.titleShared": "Udostępnić jedno konto {title}?",
  "connections.mode.titlePersonal": "Dać każdemu własne konto {title}?",
  "connections.mode.checking": "Sprawdzanie, co by się zmieniło…",
  "connections.mode.everyone":
    "Każdy, kto używa asystenta z tą aplikacją, będzie działać jako to jedno konto.",
  "connections.cancel": "Anuluj",
  "connections.dir.description":
    "Katalog aplikacji {name}. Dodaj aplikację, aby jej narzędzia były dostępne dla asystentów. Każda osoba nadal łączy własne konto, zanim cokolwiek zostanie odczytane.",
  "connections.dir.appsTitle": "Aplikacje",
  "connections.dir.appsDesc":
    "Szukaj po nazwie. Nikt tutaj nie sprawdził tych aplikacji.",
  "connections.dir.searchAria": "Szukaj w aplikacjach {name}",
  "connections.dir.searchPlaceholder": "Szukaj po nazwie aplikacji",
  "connections.dir.noMatch": 'Żadna aplikacja {name} nie pasuje do "{query}".',
  "connections.dir.none": "{name} nie zwrócił żadnych aplikacji.",
  "connections.dir.actions": {
    one: "{count} akcja",
    few: "{count} akcje",
    many: "{count} akcji",
    other: "{count} akcji",
  },
  "connections.dir.added": "Dodana",
  "connections.dir.adding": "Dodawanie…",
  "connections.dir.add": "Dodaj",
  "connections.grants.consentFailed":
    "{product} odpowiedział bez linku do zgody, więc nic nie zostało autoryzowane. Spróbuj ponownie albo zapytaj administratora, jeśli to się powtarza.",
  "connections.grants.title": "Akcje",
  "connections.grants.readError":
    "Nie udało się teraz odczytać, na co pozwala to konto.",
  "connections.grants.retry": "Spróbuj ponownie",
  "connections.grants.description":
    "Pogrupowane według uprawnienia, którego wymaga każda akcja. Odpowiada to temu, co pokazuje ekran zgody.",
  "connections.grants.search": "Szukaj akcji",
  "connections.grants.wholeApp": "Wszystko w tej aplikacji, zatwierdzane razem",
  "connections.grants.noPermission": "Nie wymaga własnego uprawnienia",
  "connections.grants.needs": "Wymaga {scopes}",
  "connections.grants.authorize": "Autoryzuj",
  "connections.grants.hidden": {
    one: "{count} kolejna akcja jeszcze nieautoryzowana. Wyszukaj, aby ją znaleźć.",
    few: "{count} kolejne akcje jeszcze nieautoryzowane. Wyszukaj, aby znaleźć jedną.",
    many: "{count} kolejnych akcji jeszcze nieautoryzowanych. Wyszukaj, aby znaleźć jedną.",
    other:
      "{count} kolejnej akcji jeszcze nieautoryzowanej. Wyszukaj, aby znaleźć jedną.",
  },
  "connections.grants.noMatch": "Żadna akcja nie pasuje do tego wyszukiwania.",
  "connections.grants.before": "Zanim autoryzujesz: {action}",
  "connections.grants.continue": "Przejdź do zgody",
  "connections.grants.notRequired": "Nie wymaga autoryzacji.",
  "connections.grants.authorized": "Autoryzowana.",
  "connections.grants.notYet": "Jeszcze nieautoryzowana.",
  "connections.grants.notYetAdmin":
    "Jeszcze nieautoryzowana. Administrator może ją autoryzować.",
  "connections.grants.missing":
    "Brakuje: {missing}. Administrator musi to ustawić. Autoryzacja tego nie naprawi.",
  "connections.grants.missingSetting":
    "Brakuje ustawienia. Administrator musi je ustawić. Autoryzacja tego nie naprawi.",
  "connections.grants.unknown":
    "Nie udało się teraz odczytać tej akcji. {reason}",
  "connections.row.connectKey":
    "Ta aplikacja łączy się kluczem, a nie przez stronę logowania, więc nic nie zostało połączone. Odśwież stronę i naciśnij Połącz jeszcze raz.",
  "connections.row.noAuth":
    "{title} nie potrzebuje konta. Asystenci, którzy go mają, mogą go używać tak, jak jest.",
  "connections.row.verified":
    "Połączono Twoim kluczem. Ostatnio sprawdzono {date}.",
  "connections.row.failedCheck":
    "Twój klucz nie przeszedł sprawdzenia w {title}. Przyczyną może być klucz albo sam {title}. Twoje konto jest nadal połączone. Naciśnij Sprawdź ponownie, aby spróbować jeszcze raz, albo rozłącz i połącz z nowym kluczem.",
  "connections.row.noSafeCheck":
    "Połączono Twoim kluczem. Nie został sprawdzony w {title}. W tamtym czasie {title} nie miał bezpiecznego sposobu sprawdzenia klucza. Dotyczy to aplikacji, a nie Twojego klucza.",
  "connections.row.unchecked":
    "Połączono Twoim kluczem. Nie został sprawdzony w {title}.",
  "connections.row.keyStillWorks":
    "Rozłączono. Twój klucz nadal działa w {title}. Zmień go tam, aby zakończyć cały dostęp.",
  "connections.row.asksForKey":
    "{title} łączy się kluczem, który już masz. Połącz o niego poprosi.",
  "connections.row.signedIn": "Zalogowano przez {title}. {description}",
  "connections.row.yourAccount": "Twoje konto",
  "connections.row.keyMissing": "Brak klucza",
  "connections.row.recheck": "Sprawdź ponownie",
  "connections.row.rechecking": "Sprawdzanie…",
  "connections.row.perAction": "Zatwierdzane dla każdej akcji",
  "connections.row.connectYour": "Połącz swoje konto",
  "connections.row.checkingNeeds": "Sprawdzanie, czego potrzebuje aplikacja…",
  "connections.row.noNeeds":
    "Nie udało się ustalić, czego potrzebuje ta aplikacja. Zamknij to i spróbuj ponownie.",
  // connections-end
  // computer-begin
  "computer.tool.readPage": "Odczytał stronę",
  "computer.tool.readPageCount": {
    one: "{count} element, na którym może działać",
    few: "{count} elementy, na których może działać",
    many: "{count} elementów, na których może działać",
    other: "{count} elementu, na którym może działać",
  },
  "computer.tool.filledIn": "Wypełnił",
  "computer.tool.choseIn": "Wybrał w",
  "computer.tool.clicked": "Kliknął",
  "computer.tool.pressed": "Nacisnął",
  "computer.tool.listedFiles": "Wyświetlił listę plików",
  "computer.tool.itemsInWorkspace": {
    one: "{count} element w przestrzeni roboczej",
    few: "{count} elementy w przestrzeni roboczej",
    many: "{count} elementów w przestrzeni roboczej",
    other: "{count} elementu w przestrzeni roboczej",
  },
  "computer.tool.nothingSaved": "nic jeszcze nie zapisano",
  "computer.tool.readFile": "Odczytał plik",
  "computer.tool.ranCommand": "Uruchomił polecenie",
  "computer.tool.addedToFile": "Dopisał do pliku",
  "computer.tool.savedFile": "Zapisał plik",
  "computer.tool.scrolled": "Przewinął",
  "computer.signIn.waiting": "Czekam, aż się zalogujesz",
  "computer.signIn.signedIn": "Zalogowano",
  "computer.signIn.failed": "Logowanie nie zostało ukończone",
  "computer.signIn.open": "Otwórz prywatne logowanie",
  "computer.signIn.dialogTitle": "Zaloguj się do {site}",
  "computer.signIn.dialogBody":
    "Trafia do przeglądarki Twojego asystenta, a nie do tej rozmowy.",
  "computer.output.truncated": "Wynik był zbyt długi. To jest jego koniec.",
  "computer.output.nothing": "Nic nie wypisało.",
  "computer.output.timedOut": "Działało zbyt długo i zostało zatrzymane.",
  "computer.output.exitCode": "Kod zakończenia {code}.",
  "computer.activity.ran": "Uruchomił",
  "computer.activity.read": "Odczytał",
  "computer.activity.saved": "Zapisał",
  "computer.activity.listed": "Wyświetlił listę",
  "computer.activity.workspace": "przestrzeni roboczej",
  "computer.activity.refused": "To zostało zablokowane przez ograniczenie.",
  "computer.activity.empty":
    "Na razie nic. Polecenia uruchamiane przez asystenta i pliki, które odczytuje, pojawią się tutaj.",
  "computer.control.handBack": "Oddaj z powrotem",
  "computer.control.take": "Przejmij kontrolę",
  "computer.control.finishing": "Kończenie bieżącej czynności…",
  "computer.control.close": "Zamknij Komputer",
  "computer.control.open": "Otwórz Komputer",
  "computer.panel.sidebar": "Panel boczny Komputera",
  "computer.live.cantShow": "Nie udało się pokazać ekranu.",
  "computer.live.drivingLabel":
    "Ekran asystenta. Masz kontrolę. Klikaj i pisz tutaj.",
  "computer.live.label": "Ekran asystenta na żywo",
  "computer.view.aPage": "Strona",
  "computer.view.openedDuring":
    "Otwarta w trakcie tej tury. Od tamtej pory ekran się zmienił.",
  "computer.view.noPage": "W tej turze nie otwarto żadnej strony.",
  "computer.view.cantShow": "Nie można teraz pokazać ekranu",
  "computer.view.cantShowHelp":
    "Asystent może nadal pracować. Jeśli to się powtarza, poproś administratora o sprawdzenie jego Komputera.",
  "computer.view.blank": "Asystent nie otworzył jeszcze żadnej strony.",
  "computer.view.waiting": "Czekam na ekran asystenta…",
  "computer.view.unavailable": "Ekran jest teraz niedostępny.",
  "computer.view.alt": "Na co patrzy asystent",
  "computer.view.open": "Otwórz ekran asystenta w pełnym rozmiarze",
  "computer.view.youHaveControl": "Masz kontrolę",
  "computer.view.botNeedsYou": "Asystent potrzebuje Ciebie.",
  "computer.view.cancelRequest": "Anuluj prośbę",
  "computer.view.finishingBot":
    "Asystent kończy bieżącą czynność, zanim przekaże Ci kontrolę…",
  "computer.view.recovery":
    "Komputer zatrzymał się, gdy kontrola była u Ciebie. Przejmij kontrolę, aby sprawdzić stronę, a potem oddaj ją asystentowi.",
  "computer.view.interrupted":
    "Komputer zatrzymał się, zanim ktokolwiek przejął kontrolę. Asystent poprosi ponownie, jeśli nadal będzie Cię potrzebować.",
  "computer.view.secretNeedsHost": "{host} potrzebuje: {what}",
  "computer.view.secretNeedsPage": "Strona potrzebuje: {what}",
  "computer.view.secretType": "Wpisz to tutaj, a trafi to na stronę.",
  "computer.view.secretPlaceholder": "Nigdy nie jest pokazywane asystentowi",
  "computer.view.secretGoesHost":
    "Trafia prosto do {host}. {product} nigdy tego nie widzi.",
  "computer.view.secretGoesPage":
    "Trafia prosto na stronę. {product} nigdy tego nie widzi.",
  "computer.view.sending": "Wysyłanie…",
  "computer.view.send": "Wyślij na stronę",
  "computer.view.checking": "Sprawdzanie, kto ma kontrolę…",
  "computer.view.drivingOpen":
    "Masz kontrolę. Otwórz ekran, aby klikać i pisać.",
  "computer.view.botHas": "Kontrolę ma asystent.",
  "computer.view.dialog": "Ekran asystenta",
  "computer.view.close": "Zamknij ekran asystenta",
  "computer.view.turnAlt": "Co było otwarte w tej turze",
  "computer.view.finishingYou":
    "Kończenie bieżącej czynności, zanim przekażę Ci kontrolę…",
  "computer.view.drivingClick": "Masz kontrolę. Klikaj i pisz na stronie.",
  "computer.handoff.noCall":
    "Wywołania narzędzia dla tego przekazania nie ma w tej rozmowie.",
  "computer.handoff.answered": "To wywołanie narzędzia ma już odpowiedź.",
  "computer.handoff.running": "To zadanie już działa.",
  "computer.handoff.unreachable":
    "Nie udało się połączyć z komputerem. Spróbuj ponownie, aby wznowić.",
  "computer.handoff.couldntResume": "Nie udało się wznowić zadania.",
  "computer.handoff.waiting":
    "Czekam na zakończenie tego przekazania przeglądarki.",
  "computer.handoff.paused":
    "Zadanie w przeglądarce jest wstrzymane w tej rozmowie.",
  "computer.handoff.stopWaiting": "Przestań czekać",
  "computer.handoff.resume": "Wznów zadanie",
  "computer.demo.everyWeekday": "W każdy dzień roboczy o 09:00",
  "computer.demo.everyDay": "Codziennie o 09:00",
  "computer.demo.everyMonday": "W każdy poniedziałek o 09:00",
  "computer.demo.everyHour": "Co godzinę",
  "computer.demo.scheduled":
    "Zaplanowano. /{slug} uruchomi się następnym razem {when}.",
  "computer.demo.seeRoutines": "Zobacz rutyny",
  "computer.demo.when": "Kiedy się uruchamia ({timezone})",
  "computer.demo.custom": "Własne wyrażenie cron",
  "computer.demo.cron": "Cron (minuta godzina dzień miesiąc dzień tygodnia)",
  "computer.demo.reportIn": "Raportuj w",
  "computer.demo.onlyConversation": "Jedyna rozmowa tego asystenta",
  "computer.demo.inputs":
    "Dane wejściowe przy każdym uruchomieniu (opcjonalnie)",
  "computer.demo.title": "Naucz przepływu pracy w przeglądarce",
  "computer.demo.intro":
    "Przejmij kontrolę, nagraj kroki, a potem sprawdź szkic umiejętności, który powstanie. Wpisane wartości i obrazy nie są nagrywane. Nagrywanie kończy się po dziesięciu minutach.",
  "computer.demo.recording": {
    one: "Nagrywanie: {title} · {count} krok",
    few: "Nagrywanie: {title} · {count} kroki",
    many: "Nagrywanie: {title} · {count} kroków",
    other: "Nagrywanie: {title} · {count} kroku",
  },
  "computer.demo.left": "Zostało {time}",
  "computer.demo.limitReached": "Osiągnięto limit czasu. Zatrzymywanie…",
  "computer.demo.stop": "Zatrzymaj nagrywanie",
  "computer.demo.name": "Nazwa przepływu pracy",
  "computer.demo.namePlaceholder": "Znajdź fakturę",
  "computer.demo.record": "Nagraj swoje kroki",
  "computer.demo.takeControl":
    "Przejmij kontrolę nad przeglądarką, aby rozpocząć nagrywanie.",
  "computer.demo.entry": {
    one: "{title} · {count} krok",
    few: "{title} · {count} kroki",
    many: "{title} · {count} kroków",
    other: "{title} · {count} kroku",
  },
  "computer.demo.stoppedAtLimit": "zatrzymano na limicie dziesięciu minut",
  "computer.demo.edit": "Edytuj /{slug}",
  "computer.demo.runSchedule": "Uruchamiaj według harmonogramu",
  "computer.demo.reviewDraft": "Sprawdź szkic umiejętności",
  "computer.demo.reviewTitle": "Sprawdź i edytuj umiejętność",
  "computer.demo.reviewHelp":
    "Zmień nazwy danych wejściowych i napisz, jaki ma być wynik.",
  "computer.demo.saveUse": "Zapisz i używaj z tym asystentem",
  "computer.demo.couldntSave": "Nie udało się zapisać umiejętności.",
  "computer.demo.ready":
    "Polecenie /{slug} jest gotowe u tego asystenta. Wpisz je w rozmowie wraz z danymi wejściowymi albo wybierz „Uruchamiaj według harmonogramu”, aby zrobić z tego rutynę.",
  // computer-end
  // onboarding-begin (D181 stage 2o)
  "onboarding.welcome": "Witaj w {product}",
  "onboarding.welcomeLabel":
    "Pole wiadomości, w którym zlecasz zadania swoim asystentom",
  "onboarding.welcomeHandOff": "Zlecaj zadania swojemu zespołowi asystentów",
  "onboarding.computerTitle": "Każdy asystent ma własny komputer",
  "onboarding.rosterTitle": "Wybierz asystenta albo stwórz własnego",
  "onboarding.rosterLabel": "Lista asystentów: {list} i jeden Twój własny",
  "onboarding.rosterExample": "przykład",
  "onboarding.rosterAvailable": "dostępny",
  "onboarding.exampleTag": "Przykład",
  "onboarding.ownBot": "Twój własny asystent",
  "onboarding.localTitle": "Gdzie są Twoje dane",
  "onboarding.localKeptIntelligence":
    "Rozmowy i pamięć są przechowywane w CopilotKit Intelligence, w chmurze CopilotKit, chyba że sam ją hostujesz.",
  "onboarding.localKeptDatabase":
    "Rozmowy i pamięć zostają w tej samej bazie danych. Nic nie jest wysyłane do hostowanej usługi pamięci.",
  "onboarding.localBody":
    "Twoi asystenci i ustawienia zostają w bazie danych tej instalacji. {kept} To, o co prosisz, trafia do Twojego modelu AI.",
  "onboarding.telemetryOff":
    "CopilotKit nie dostaje z tej instalacji żadnych zdarzeń użycia, ponieważ telemetria jest tu wyłączona.",
  "onboarding.telemetryOn":
    "CopilotKit otrzymuje też zdarzenia użycia. Ustaw DO_NOT_TRACK=1, aby je wyłączyć.",
  "onboarding.agentsTitle": "Podłącz agentów, których już masz",
  "onboarding.agentsBody":
    "Każdy agent AG-UI może dołączyć jako asystent. Dodaj go w sekcji Asystenci, przez Nowy asystent.",
  "onboarding.frameworksLabel":
    "Frameworki, które działają jako asystenci: {list}",
  "onboarding.moreOpenBot":
    "Samodzielnie hostowany asystent, na którym zbudowano {product}.",
  "onboarding.moreOpenMuse":
    "Osobisty agent z własną przeglądarką i plikami, na iOS, Androidzie i w sieci.",
  "onboarding.moreOpenDots":
    "Współpracownicy zawsze włączeni: tekst, rozmowy i Slack.",
  "onboarding.orgTitle": "Wdróż to w swojej organizacji",
  "onboarding.orgBody":
    "Uruchom jeden obraz kontenera albo chart Helm dla EKS, GKE lub AKS. Twoi ludzie logują się przez Google, Microsoft lub Okta. Wdrożenia dla firm są dostępne już teraz we wczesnym dostępie.",
  "onboarding.earlyAccess": "Uzyskaj wczesny dostęp",
  "onboarding.moreFrom": "Więcej od CopilotKit",
  "onboarding.setupTitle": "Sprawdź swoją konfigurację",
  "onboarding.setupBody": "Zobacz, co jest gotowe, a co wymaga konfiguracji.",
  "onboarding.continue": "Dalej",
  "onboarding.notNow": "Nie teraz",
  "onboarding.gmailFailed":
    "Nie udało się połączyć Gmaila i Kalendarza. Spróbuj ponownie.",
  "onboarding.start": "Zacznij korzystać z {product}",
  "onboarding.checklist.noStart":
    "Nie udało się rozpocząć łączenia. Spróbuj ponownie.",
  "onboarding.checklist.checking": "Sprawdzanie…",
  "onboarding.checklist.checkAgain": "Sprawdź ponownie",
  "onboarding.checklist.recheckFailed":
    "Nie udało się sprawdzić ponownie. Spróbuj ponownie.",
  "onboarding.checklist.readFailed":
    "Nie udało się sprawdzić Twojej konfiguracji. Sprawdź ponownie albo idź dalej i zajrzyj później do Ustawień.",
  "onboarding.checklist.aria": "Konfiguracja",
  "onboarding.checklist.unchecked": {
    one: "1 rzecz nie została jeszcze sprawdzona.",
    few: "{count} rzeczy nie zostały jeszcze sprawdzone.",
    many: "{count} rzeczy nie zostało jeszcze sprawdzonych.",
    other: "{count} rzeczy nie zostało jeszcze sprawdzonych.",
  },
  "onboarding.checklist.allSet": "Wszystko jest skonfigurowane.",
  "onboarding.checklist.gaps": {
    one: "1 rzecz wymaga konfiguracji",
    few: "{count} rzeczy wymagają konfiguracji",
    many: "{count} rzeczy wymaga konfiguracji",
    other: "{count} rzeczy wymaga konfiguracji",
  },
  "onboarding.checklist.required": {
    one: "1 jest wymagana",
    few: "{count} są wymagane",
    many: "{count} jest wymaganych",
    other: "{count} jest wymaganych",
  },
  "onboarding.checklist.gapsRequired": "{gaps}, a {required}.",
  "onboarding.checklist.optional": {
    one: "{gaps}. {product} działa bez tego.",
    few: "{gaps}. {product} działa bez nich.",
    many: "{gaps}. {product} działa bez nich.",
    other: "{gaps}. {product} działa bez nich.",
  },
  "onboarding.checklist.notifTitle": "Powiadomienia",
  "onboarding.checklist.notifBrowser":
    "{product} powiadamia Cię w tej przeglądarce, gdy potrzebuje Twojej decyzji.",
  "onboarding.checklist.notifPhone":
    "{product} powiadamia Cię na telefonie, gdy potrzebuje Twojej decyzji.",
  "onboarding.checklist.notifBlocked":
    "Zablokowane dla tej witryny. Zezwól na powiadomienia w ustawieniach witryn w przeglądarce.",
  "onboarding.checklist.notifUnsupported":
    "Ta przeglądarka nie może pokazywać powiadomień.",
  "onboarding.checklist.notifWithout":
    "Bez nich zobaczysz, co wymaga Twojej uwagi, dopiero gdy zajrzysz.",
  "onboarding.checklist.requiredTag": "Wymagane",
  "onboarding.checklist.ready": "Gotowe",
  "onboarding.checklist.notChecked": "Nie sprawdzono",
  "onboarding.checklist.needsSetup": "Wymaga konfiguracji",
  "onboarding.checklist.guide": "Przewodnik konfiguracji",
  "onboarding.checklist.later": "Możesz to połączyć później w Połączeniach.",
  "onboarding.checklist.connecting": "Łączenie…",
  "onboarding.checklist.connect": "Połącz",
  "onboarding.checklist.turnOn": "Włącz",
  "onboarding.checklist.openPage": "Otwórz {link}.",
  "onboarding.checklist.setNames":
    "Ustaw {names}, a potem uruchom {product} ponownie.",
  "onboarding.checklist.orAdd": "Lub dodaj nowy w {link}.",
  "onboarding.checklist.and": " i ",
  "newbot.title": "Nowy asystent",
  "newbot.addressMissing": "Wpisz adres swojego agenta.",
  "newbot.cancel": "Anuluj",
  "newbot.back": "Wstecz",
  "newbot.checking": "Sprawdzanie…",
  "newbot.creating": "Tworzenie…",
  "newbot.create": "Utwórz",
  "newbot.continue": "Dalej",
  "newbot.ready": "Gotowe: {name}",
  "newbot.takingYou": "Przenoszę Cię do niego…",
  "newbot.private": "Prywatny",
  "newbot.privateLine": "Tylko Ty możesz go zobaczyć i z nim rozmawiać.",
  "newbot.public": "Publiczny",
  "newbot.publicLine":
    "Każdy w Twoim {product} może go znaleźć i z niego korzystać.",
  "newbot.name": "Nazwa",
  "newbot.namePlaceholder": "Rozliczanie wydatków",
  "newbot.titleLabel": "Tytuł",
  "newbot.optional": "Opcjonalne",
  "newbot.titlePlaceholder": "Operacje finansowe",
  "newbot.titleHelp": "Kilka słów pokazywanych pod jego nazwą.",
  "newbot.instructions": "Instrukcje",
  "newbot.role": "Rola",
  "newbot.instructionsPlaceholder":
    "Sprawdzaj paragony, kategoryzuj wydatki i przygotowuj raporty zwrotów.",
  "newbot.instructionsHelpHere":
    "Jak ma pracować. Zostaw puste, a pomoże we wszystkim.",
  "newbot.instructionsHelpOther":
    "Dodawane do własnych instrukcji Twojego agenta.",
  "newbot.whoCanSee": "Kto może go zobaczyć",
  "newbot.whereRun": "Gdzie ma działać Twój asystent?",
  "newbot.runHere": "Uruchom tutaj",
  "newbot.runHereLine":
    "{product} uruchamia go za Ciebie. Nic nie trzeba konfigurować i może zacząć od razu.",
  "newbot.runHereOff":
    "Jeszcze niedostępne. Najpierw administrator musi to włączyć.",
  "newbot.orConnect": "albo połącz własnego, który sam uruchamiasz",
  "newbot.whereReached": "Pod jakim adresem można się z nim połączyć?",
  "newbot.address": "Adres agenta",
  "newbot.addressHelp":
    "Działa każdy agent, który mówi AG-UI. {product} łączy się z nim, więc musi być osiągalny z serwera {product}.",
  "newbot.key": "Klucz",
  "newbot.keyHelp":
    "Wysyłany jako nagłówek {header} z każdym żądaniem i przechowywany w postaci zaszyfrowanej.",
  "make.kind.design-system": "System projektowy",
  "make.plain.design-system": "system projektowy",
  "make.starter.design-system": "Zrób system projektowy dla …",
  "make.kind.design": "Projekt",
  "make.plain.design": "projekt",
  "make.starter.design": "Zrób projekt dla …",
  "make.kind.dashboard": "Pulpit",
  "make.plain.dashboard": "pulpit",
  "make.starter.dashboard": "Zrób pulpit z …",
  "make.kind.slides": "Slajdy",
  "make.plain.slides": "slajdy",
  "make.starter.slides": "Zrób prezentację o …",
  "make.kind.doc": "Dokumenty",
  "make.plain.doc": "dokumenty",
  "make.starter.doc": "Napisz dokument o …",
  "make.kind.page": "Strona internetowa",
  "make.plain.page": "strona internetowa",
  "make.starter.page": "Zrób stronę internetową o …",
  "make.all": "Wszystko",
  "make.byName": "To, co {name} dla Ciebie zrobił.",
  "make.byBots": "To, co Twoi asystenci dla Ciebie zrobili.",
  "make.savedUpNext": "Zapisano w „Następne” w Zadaniach.",
  "make.loadError":
    "Nie udało się wczytać tego, co zostało zrobione. Odśwież stronę.",
  "make.empty": "Nic jeszcze nie zrobiono.",
  "make.emptyHelp":
    "Stuknij +, aby wybrać, co zrobić. To, co zrobi {name}, pojawi się tutaj.",
  "make.yourBot": "Twój asystent",
  "make.noneOfKind": "Nie ma jeszcze: {kind}. Stuknij +, aby to utworzyć.",
  "make.listAria": "Zrobione dla Ciebie",
  "make.question": "Co ma zrobić {name}?",
  "make.show": "Pokaż",
  "make.making": "Tworzę dla Ciebie: {kind}",
  "make.starting": "Rozpoczynanie…",
  "make.close": "Zamknij",
  "make.whatToMake": "Co zrobić",
  "make.makeKind": "Utwórz: {kind}",
  "make.something": "Zrób coś",
  "upnext.yourBot": "Twój asystent",
  "upnext.cancel": "Anuluj",
  "upnext.cancelNamed": "Anuluj: {title}",
  "upnext.aria": "Następne",
  "upnext.comingUp": "Wkrótce",
  "upnext.loadError": "Nie udało się wczytać sekcji Następne. Odśwież stronę.",
  "upnext.noMatch": "Nic nie pasuje do „{query}”.",
  "upnext.started": "Rozpoczęto. {name} się tym zajmuje.",
  "upnext.activityError":
    "Nie udało się wczytać tego, co {name} ma w kolejce. Odśwież stronę.",
  "upnext.fromApp": "Z {app}",
  "upnext.aConnectedApp": "połączonej aplikacji",
  "upnext.youAsked": "Twoja prośba",
  "upnext.hideNamed": "Ukryj: {title}",
  "upnext.startNamed": "Rozpocznij: {title}",
  "upnext.hide": "Ukryj",
  "upnext.start": "Rozpocznij",
  "upnext.conversationsError":
    "Nie udało się wczytać Twoich rozmów. Odśwież stronę.",
  "upnext.plateTitle": "Co mogę Ci zdjąć z głowy?",
  "upnext.plateBody":
    "Przejrzę Twoją pocztę i kalendarz w poszukiwaniu spraw, którymi mogę się zająć.",
  "upnext.checks": "Co sprawdza",
  "upnext.looking": "Szukam…",
  "upnext.showMe": "Pokaż mi",
  "upnext.nothingNew": "Na razie nic nowego. Będę dalej sprawdzać.",
  "upnext.checkFailed": "Nie udało się teraz sprawdzić. Spróbuj ponownie.",
  "upnext.slow": "To trwa dłużej. Nowe zadania pojawią się tutaj.",
  "upnext.suggestTitle": "Pozwól, by {name} proponował zadania",
  "upnext.suggestBody":
    "Co godzinę sprawdza Twoje połączone aplikacje i pisze do Ciebie, gdy coś wymaga Twojej uwagi. Może tylko czytać.",
  "upnext.turnOn": "Włącz",
  "memory.err.load": "Nie udało się wczytać pamięci",
  "memory.err.sources": "Nie udało się wczytać źródeł pamięci",
  "memory.err.actions": "Nie udało się wczytać działań połączonych aplikacji",
  "memory.err.create": "Nie udało się zapamiętać tego faktu",
  "memory.err.update": "Nie udało się zaktualizować pamięci",
  "memory.err.delete": "Nie udało się zapomnieć tego wspomnienia",
  "memory.err.addSource": "Nie udało się dodać tego źródła",
  "memory.err.changeSource": "Nie udało się zmienić tego źródła",
  "memory.fact.button": "Zapamiętaj fakt",
  "memory.fact.help": "Wszyscy Twoi asystenci będą go znać.",
  "memory.fact.label": "Coś, co chcesz, aby Twoi asystenci wiedzieli",
  "memory.fact.placeholder": "Wolę spotkania rano.",
  "memory.fact.cancel": "Anuluj",
  "memory.fact.remember": "Zapamiętaj",
  "memory.list.title": "Twoje wspomnienia",
  "memory.list.yourBot": "Twój asystent",
  "memory.list.empty":
    "Nie ma jeszcze wspomnień. Dodaj jedno przyciskiem Zapamiętaj fakt.",
  "memory.list.inIntelligence": "Przechowywane w Intelligence",
  "memory.list.off": "Wyłączone",
  "memory.list.formedBy": "Utworzone przez: {name}",
  "memory.list.formedByReview": "Utworzone przez: {name} · wymaga sprawdzenia",
  "memory.list.importedReview": "Zaimportowane · wymaga sprawdzenia",
  "memory.list.reviewed": "Sprawdzone",
  "memory.list.fromSource": "Z: {source}",
  "memory.list.aConversation": "rozmowy",
  "memory.list.readAt": ", odczytano {when}",
  "memory.list.openRecord": "Otwórz zapis",
  "memory.list.edit": "Edytuj",
  "memory.list.confirm": "Potwierdź",
  "memory.list.forget": "Zapomnij",
  "memory.list.useAria": "Użyj tego wspomnienia: {text}",
  "memory.list.editTitle": "Edytuj wspomnienie",
  "memory.list.memory": "Wspomnienie",
  "memory.list.save": "Zapisz",
  "routines.day.today": "Dzisiaj",
  "routines.day.tomorrow": "Jutro",
  "routines.untitled": "Rutyna",
  "routines.blk.done": "zrobione",
  "routines.blk.failed": "nieudane",
  "routines.blk.running": "działa teraz",
  "routines.blk.pending": "do wykonania, jeszcze nie zapisane",
  "routines.blk.missed": "pominięte",
  "routines.blk.summary":
    "{count} uruchomień: {day}, mniej więcej co {minutes} minut",
  "routines.blk.doneOf": "{done} z {count} zrobionych",
  "routines.nextRun": "Następne uruchomienie: {when} ({zone}).",
  "routines.nextRunHere":
    "{line} W Twojej strefie czasowej ({zone}) to {when}.",
  "routines.err.runs": "Nie udało się wczytać uruchomień tej rutyny.",
  "routines.err.list": "Nie udało się wczytać Twoich rutyn.",
  "routines.err.change": "Nie udało się zmienić tej rutyny.",
  "routines.err.start": "Nie udało się uruchomić tej rutyny.",
  "routines.err.calendar":
    "Nie udało się wczytać Twoich nadchodzących uruchomień.",
  "routines.err.history": "Nie udało się wczytać historii uruchomień.",
  "proactive.err.settings": "Nie udało się wczytać badań w tle",
  "proactive.err.suggestions": "Nie udało się wczytać propozycji",
  "proactive.err.suggestion": "Nie udało się wczytać tej propozycji",
  "proactive.err.turnOn": "Nie udało się włączyć badań w tle",
  "proactive.err.change": "Nie udało się zmienić badań w tle",
  "proactive.err.run": "Nie udało się uruchomić badań w tle",
  "proactive.err.remove": "Nie udało się usunąć badań w tle",
  "proactive.err.start": "Nie udało się rozpocząć tej propozycji",
  "proactive.err.dismiss": "Nie udało się odrzucić tej propozycji",
  "demo.err.load": "Nie udało się wczytać demonstracji",
  "demo.err.start": "Nie udało się rozpocząć nagrywania",
  "demo.err.stop": "Nie udało się zatrzymać nagrywania",
  "demo.err.draft": "Nie udało się przygotować szkicu umiejętności",
  "demo.err.publish":
    "Umiejętność została zapisana, ale nie udało się powiązać z nią demonstracji",
  "demo.err.delete": "Nie udało się usunąć demonstracji",
  "demo.err.schedule": "Nie udało się zaplanować tej umiejętności",
  "resp.err.load": "Nie udało się wczytać obowiązków",
  "resp.err.runs": "Nie udało się wczytać uruchomień obowiązku",
  "resp.err.github": "Nie udało się wczytać źródeł zdarzeń GitHub",
  "resp.err.create": "Nie udało się utworzyć obowiązku",
  "resp.err.update": "Nie udało się zaktualizować obowiązku",
  "resp.err.change": "Nie udało się zmienić obowiązku",
  "resp.err.connectGithub": "Nie udało się połączyć zdarzeń GitHub",
  "resp.err.disconnectGithub": "Nie udało się rozłączyć zdarzeń GitHub",
  "resp.err.triggers": "Nie udało się wczytać wyzwalaczy",
  "resp.err.addTrigger": "Nie udało się dodać wyzwalacza",
  "resp.err.secretChange": "Nie udało się zmienić sekretu wyzwalacza",
  "resp.err.secretRead": "Nie udało się odczytać sekretu wyzwalacza",
  "resp.err.removeTrigger": "Nie udało się usunąć wyzwalacza",
  "resp.err.changeTrigger": "Nie udało się zmienić wyzwalacza",
  "claude.notConnected.title": "Claude nie jest jeszcze połączony",
  "claude.notConnected.body":
    "Logujesz się na własnej stronie Claude; FreeDuet nigdy nie widzi Twojego hasła. Uruchom to raz w terminalu na komputerze, na którym działa FreeDuet, zaloguj się tam, a potem naciśnij Sprawdź ponownie.",
  "claude.notInstalled.title":
    "Claude nie jest jeszcze zainstalowany na tym komputerze",
  "claude.notInstalled.body":
    "Przebuduj usługę w terminalu na komputerze, na którym działa FreeDuet, a potem naciśnij Sprawdź ponownie.",
  "claude.outcome.connected":
    "Claude jest połączony. Wyślij wiadomość ponownie.",
  "claude.outcome.notConnected": "FreeDuet nie widzi jeszcze logowania.",
  "claude.outcome.notInstalled":
    "Claude nadal nie jest zainstalowany na tym komputerze.",
  "claude.outcome.waiting":
    "FreeDuet nie mógł jeszcze tego ustalić. Spróbuj ponownie za chwilę.",
  "claude.outcome.elsewhere":
    "Łączenie Claude odbywa się na komputerze, na którym działa FreeDuet.",
  "claude.outcome.hosted": "Ten FreeDuet nie łączy abonamentu Claude.",
  "claude.outcome.noEngine": "Silnik FreeDuet nie działa.",
  "claude.aria": "Połącz swój abonament Claude",
  "claude.checking": "Sprawdzanie",
  "claude.checkAgain": "Sprawdź ponownie",
  "claude.sendAgain": "Wyślij moją wiadomość ponownie",
  "claude.copied": "Skopiowano",
  "claude.copy": "Skopiuj polecenie",
  // onboarding-end
  // working-start (D188)
  "working.region": "Teraz pracują",
  "working.nobody": "Teraz pracują: nikt",
  "working.ownTurn": "odpowiada tobie",
  "working.for": "pracuje od {duration}",
  "working.underMinute": "mniej niż minuta",
  "working.minutes": {
    one: "{count} min",
    few: "{count} min",
    many: "{count} min",
    other: "{count} min",
  },
  "working.hours": {
    one: "{count} godz.",
    few: "{count} godz.",
    many: "{count} godz.",
    other: "{count} godz.",
  },
  "working.hoursMinutes": "{hours} godz. {minutes} min",
  "working.seconds": "{seconds} s",
  "working.signAgo": "ostatni znak życia {duration} temu",
  "working.justStarted": "dopiero zaczął",
  "working.lastStep": "ostatni krok: {step}",
  "working.queued": "czeka na rozpoczęcie",
  "working.waiting": "czeka na Ciebie",
  "working.stuck": "utknął: brak znaku życia od {duration}",
  "working.didNotFinish": "nie skończył",
  "working.done": "gotowe",
  "working.tryAgain": "Spróbuj ponownie",
  "working.ringWaiting": "{name} czeka na współpracownika: {minutes} min",
  "working.ringStuck":
    "{name} czeka na współpracownika i wygląda na to, że utknął: {minutes} min",
  "working.step.writing": "zapisuje plik",
  "working.step.reading": "czyta pliki",
  "working.step.command": "uruchamia polecenie",
  "working.step.readPage": "czyta stronę",
  "working.step.usePage": "korzysta ze strony",
  "working.step.searching": "szuka",
  "working.step.mail": "pracuje nad pocztą",
  "working.step.calendar": "sprawdza kalendarz",
  "working.step.asking": "pyta współpracownika",
  "working.step.notes": "korzysta ze swoich notatek",
  "working.step.picture": "pracuje nad obrazem",
  "working.step.video": "pracuje nad wideo",
  "working.step.working": "pracuje",
  "working.checking": "Sprawdzanie, kto pracuje…",
  "working.cantTell": "Nie można teraz ustalić, kto pracuje",
  "working.ringElsewhere":
    "{name} czeka na współpracownika (może z innej rozmowy): {minutes} min",
  // working-end
  // files-start
  "files.preview": "Podgląd",
  "files.previewClose": "Zamknij podgląd",
  "files.previewLoading": "Przygotowywanie podglądu…",
  "files.previewError": "Nie udało się pokazać podglądu tego pliku.",
  "files.previewTooBig": "Plik jest za duży, żeby pokazać podgląd. Pobierz go.",
  "files.previewOtherFiles":
    "Ta strona korzysta z innych plików: pobierz plik zip.",
  "files.previewTextCut":
    "Pokazano tylko początek. Pobierz plik, aby przeczytać całość.",
  "files.previewFrame": "Podgląd: {name}",
  "files.previewNote":
    "Pokazywane w zamkniętym polu, które nie może odczytać tej aplikacji. Strona nadal może wysłać dane na zewnątrz, więc nigdy nie wpisuj w podglądzie hasła ani danych osobowych.",
  "files.zip": "Pobierz wszystko (zip)",
  "files.zipping": "Przygotowywanie pliku zip…",
  "files.zipError": "Nie udało się przygotować pliku zip.",
  "files.title": "Pliki",
  "files.lead":
    "Gotowa praca, którą {name} zapisał w swoim folderze out. Tutaj możesz ją tylko czytać i pobierać.",
  "files.rowDescription":
    "Gotowa praca zapisana przez {name}, z przyciskiem Pobierz przy każdym pliku",
  "files.empty":
    "Nie ma tu jeszcze nic. Gotowa praca pojawi się tutaj, gdy {name} zapisze ją w swoim folderze out.",
  "files.refresh": "Odśwież",
  "files.refreshing": "Odświeżanie…",
  "files.download": "Pobierz",
  "files.downloading": "Pobieranie…",
  "files.loading": "Wczytywanie plików…",
  "files.loadError": "Nie udało się wczytać plików.",
  "files.downloadError": "Nie udało się pobrać tego pliku.",
  "files.more":
    "Nie pokazano kolejnych plików. Wyświetlono tylko pierwsze {count}.",
  "files.size": "Rozmiar {size}",
  "files.modified": "Zmieniono {when}",
  "files.purpose":
    "Tylko do odczytu: gotowa praca zapisana przez tego współpracownika.",
  "files.allLabel": "Pliki",
  "files.allDetail": "Gotowa praca wszystkich asystentów w jednym miejscu.",
  "files.allPurpose":
    "Tylko do odczytu: gotowa praca wszystkich Twoich asystentów w jednym miejscu.",
  "files.allEmpty": "Nie ma jeszcze gotowej pracy",
  "files.allOff":
    "{name}: żaden komputer nie jest teraz włączony, więc nie ma czego pokazać.",
  // files-end
  // mirror-start
  "mirror.title": "Obserwowanie: {name}",
  "mirror.purpose":
    "Tylko do odczytu. Obserwowanie nic nie wysyła do {name}: żadnej wiadomości, żadnego uruchomienia, żadnego zatwierdzenia.",
  "mirror.watch": "Obserwuj",
  "mirror.watchLabel": "Obserwuj pracę asystenta {name}",
  "mirror.close": "Zamknij",
  "mirror.task": "Zadanie",
  "mirror.steps": "{name}: kroki dotąd",
  "mirror.noSteps":
    "Nie ma jeszcze kroków do pokazania. Pojawią się tutaj, gdy {name} będzie pracować.",
  "mirror.more": "Starsze kroki nie są pokazywane.",
  "mirror.said": "{name} mówi",
  "mirror.usedTool": "{step} ({tool})",
  "mirror.state.queued": "Czeka na start",
  "mirror.state.working": "W toku",
  "mirror.state.waiting": "Czeka na Ciebie",
  "mirror.state.stuck": "Zawieszone: brak oznak działania",
  "dot.idle": "Bezczynny",
  "mirror.state.done": "Zakończone",
  "mirror.state.didNotFinish": "Nie zakończono",
  "mirror.why": "Powód: {reason}.",
  "mirror.screen": "Ekran: {name}",
  "mirror.noScreen": "Na razie nie ma ekranu do pokazania.",
  "mirror.loading": "Wczytywanie…",
  "mirror.loadError":
    "Nie udało się wczytać tego widoku. Zadanie mogło się już zakończyć.",
  "mirror.ended": "To zadanie się zakończyło.",
  "mirror.chatLine": "Pracuje nad zadaniem dla {asker}:",
  "whiteboard.title": "Whiteboard",
  "whiteboard.understand": "Co zlecono i co znaczy „gotowe”",
  "whiteboard.plan": "Plan",
  "whiteboard.parts": "Części",
  "whiteboard.join": "Scalenie",
  "whiteboard.retest": "Przetestuj ponownie",
  "whiteboard.deliver": "Dostawa i dowody",
  "whiteboard.state.todo": "Do zrobienia",
  "whiteboard.state.doing": "W trakcie",
  "whiteboard.state.tested": "Przetestowane",
  "whiteboard.state.failed": "Nieudane",
  "whiteboard.progress": "plan: przetestowano {tested} z {total} części",
  // mirror-end
  // engines-list-start
  "engines.list.label": "Silniki wszystkich asystentów",
  "engines.list.settingsLabel": "Ustawienia dla {name}",
  "engines.list.ownBadge": "Własna kolejność",
  "engines.list.apiBadge": "Anthropic API włączone",
  "engines.list.hint":
    "Każdy asystent i jego silniki, w kolejności, w jakiej są próbowane. Otwórz asystenta, aby zobaczyć jego model i to, co się dzieje, gdy silnik się wyczerpie.",
  "engines.list.chainAria": "Silniki {name}, w kolejności",
  "engines.list.applyTo": "Zastosuj do…",
  "engines.list.applyToLabel": "Zastosuj kolejność {name} do innych asystentów",
  "engines.list.bulk": "Zalecana kolejność dla wszystkich",
  "engines.list.bulkAsk":
    "Przywrócić wszystkim asystentom zalecaną kolejność, z Twoimi logowaniami na pierwszym miejscu? Kolejności ustawione ręcznie zostaną zastąpione.",
  "engines.list.bulkConfirm": "Tak, użyj jej dla wszystkich",
  "engines.list.bulkDone": "Przywrócono zalecaną kolejność: {count}.",
  "engines.list.bulkNothing": "Wszyscy asystenci już mają zalecaną kolejność.",
  "engines.list.bulkPartial":
    "Zmienione: {count}. Nieudane: {failed} ({names}).",
  "engines.apply.title": "Zastosuj kolejność {name} do",
  "engines.apply.note":
    "Każdy asystent zachowuje swoje silniki: silnik, którego nie ma, zostaje pominięty, a silnik, który jest tylko u tego asystenta, zostaje na końcu.",
  "engines.apply.all": "Wszyscy pozostali asystenci",
  "engines.apply.tickLabel": "Zastosuj do {name}",
  "engines.apply.go": "Zastosuj",
  "engines.apply.confirmFor": "Wymaga Twojego potwierdzenia: {names}",
  "engines.apply.done": "Zmieniono: {count}.",
  "engines.apply.nothing": "Nie ma nic do zmiany: mają już tę kolejność.",
  "engines.apply.partial": "Zmienione: {count}. Nieudane: {failed} ({names}).",
  // engines-list-end
  // member-word-rest (D211): app strings that still said Bot
  "member.skill.instructionsHint":
    "Co asystent dostaje, gdy użyjesz polecenia. Napisz to jako instrukcję dla asystenta.",
  "member.skill.listTitle": "Asystenci",
  "member.skill.noneOwned": "Nie masz jeszcze własnego asystenta.",
  "member.skill.pickSentence":
    "Asystenci, których tu wybierzesz, oferują {skill} po wpisaniu {slash}.",
  "member.skill.typeSentence":
    "Wpisz {slash} i nazwę umiejętności, żeby dać asystentowi tę instrukcję. Widzisz je tylko Ty, a działają na asystentach, których masz.",
  "member.skill.keepIt": "Asystenci, którzy już ją mają, zachowują ją.",
  "member.skill.namingNoAccess":
    "Wymienienie narzędzia nie daje dostępu. Asystent może z nich korzystać tylko wtedy, gdy już je ma.",
  "member.skill.putOn": "Przypisz ją asystentowi",
  "member.skill.badDraft":
    "Szkic asystenta nie był prawidłową umiejętnością. Nic nie zostało zapisane, a asystent wie, co poprawić.",
  "member.skill.onlyYou":
    "Widzisz ją tylko Ty, a działa na asystentach, których masz.",
  "member.skill.researchTitle":
    "{ref}: używa dowolnej aplikacji do badań, jaką ma asystent",
  "member.skill.loadsTools":
    "Użycie tej umiejętności wczytuje te narzędzia do tej odpowiedzi. Nie daje dostępu. Asystent może używać tylko narzędzi, które już ma.",
  "member.skill.workspaceDesc":
    "Administrator pisze je dla wszystkich i wybiera, którzy asystenci z nich korzystają.",
  "member.handoff.desc":
    "Asystenci, o których pomoc może prosić ten asystent. To nie zmienia tego, kto może go o to poprosić. Ich odpowiedzi wracają do tej samej rozmowy, pod ich imieniem.",
  "member.handoff.title": "Asystenci, których może prosić",
  "member.handoff.off":
    "Przekazywanie pracy między asystentami jest wyłączone. Te ustawienia są zachowane i zaczną działać ponownie, gdy administrator włączy to z powrotem.",
  "member.handoff.notGrantable":
    "Ten asystent nie może przekazywać pracy innym asystentom. Inni asystenci nadal mogą mu przekazać pracę.",
  "member.handoff.none":
    "Nie ma jeszcze innych asystentów. Gdy się pojawią, możesz tu pozwolić temu asystentowi ich prosić.",
  "member.handoff.hidden": "{title} · ukryty na Twojej liście asystentów",
  "member.handoff.letAsk": "Pozwól temu asystentowi prosić o pomoc: {name}",
  "member.handoff.adminDecides":
    "Administrator decyduje, których asystentów ten asystent może prosić.",
  "member.key.has":
    "Ten asystent ma klucz, więc może używać swoich narzędzi. Jeśli zrobisz nowy klucz, stary przestanie działać od razu.",
  "member.key.none":
    "Ten asystent nie ma jeszcze klucza. Może rozmawiać, ale nie może używać narzędzi. Wygeneruj klucz i dodaj go do konfiguracji agenta.",
  "member.title.freeduet": "Prawa ręka",
  "member.title.creator": "Kreacja",
  "member.title.inbox": "Poczta",
  "member.title.counsel": "Doradztwo prawne",
  "member.title.bookkeeper": "Księgowość",
  "member.title.concierge": "Konsjerżeria",
  "member.title.writer": "Pisanie tekstów",
  "member.title.fixer": "Naprawy",
  "member.title.chef": "Kuchnia",
  "member.title.reviewer": "Weryfikacja",
  "member.title.marketer": "Marketing",
  "member.title.video": "Wideo",
  "member.title.trainer": "Trenowanie modeli",
  "member.title.webdev": "Programowanie WWW",
  "member.title.gamedev": "Tworzenie gier i aplikacji",
  "member.title.designer": "Projektowanie graficzne",
  "member.title.markets": "Rynki",
  "member.title.teacher": "Nauczycielka",
  "member.owner.yours": "ciebie",
  "member.owner.builtIn": "{product}",
  "member.owner.other": "innej osoby",
  "member.proposed.done": "Gotowe",
  "member.proposed.waiting": "Czeka na ciebie",
  "member.proposed.badgeNotCreated": "Nie utworzono",
  "member.proposed.nothingUntil":
    "Nic nie powstaje, dopóki nie klikniesz {button}.",
  "member.proposed.createIt": "Utwórz",
  "member.proposed.creating": "Tworzenie…",
  "member.proposed.dontCreate": "Nie tworzyć",
  "member.proposed.labelName": "Nazwa",
  "member.proposed.labelJob": "Stanowisko",
  "member.proposed.labelSkills": "Umiejętności",
  "member.proposed.none": "Brak",
  "member.proposed.instructions":
    "Jego instrukcje. Stosuje się do nich przy każdej odpowiedzi.",
  "member.proposed.startsPrivate":
    "Zaczyna jako prywatny, bez aplikacji. Aplikacje dodaje się później, na jego stronie.",
  "member.proposed.titleNew": "Utwórz: {name}",
  "member.proposed.titleAgain": "Utwórz {name} ponownie",
  "member.proposed.writing": "Pisanie asystenta…",
  "member.proposed.notCreated": "Asystent nie został utworzony.",
  "member.proposed.clash":
    "Już jest {title}, a należy do {owner}. Dwóch asystentów o tej samej nazwie trudno odróżnić.",
  "member.proposed.newOne": "nowy asystent",
  "member.proposed.open": "Otwórz {name}",
  "member.proposed.theMember": "asystent",
  "member.proposed.create": "Utwórz asystenta",
  "member.proposed.cantCreate":
    "Tego asystenta nie udało się utworzyć tak, jak napisano. Jest przepisywany.",
  "member.profile.loadError": "Nie udało się wczytać tego asystenta.",
  "member.connect.ready":
    "Połączono: {title}. Zapytaj ponownie, a asystent będzie mógł z tego skorzystać.",
  "member.voice.speaker": "Asystent",
  "member.group.everyAnswers":
    "Każdy asystent odpowiada po kolei; zacznij od @Name, aby zapytać tylko jednego.",
  "member.group.goneName": "Asystent, którego już tu nie ma",
  "member.group.another": "inny asystent",
  "member.group.noAnswer": "Ten asystent nie mógł odpowiedzieć.",
  "member.group.peopleNote":
    "Wszyscy tutaj widzą całą rozmowę. Każdy asystent w tej rozmowie odpowiada im.",
  "member.appAccess.ready":
    "Gotowe do użycia: {name}. Zapytaj ponownie, a asystent będzie mógł z tego skorzystać.",
  "member.chat.turnStarted":
    "Asystent nie mógł kontynuować, bo zaczęło się inne działanie. Sprawdź, co już zrobił, zanim spróbujesz ponownie.",
  "member.chat.stillWorking":
    "Ten asystent nadal coś robi. Poczekaj na niego albo najpierw go zatrzymaj.",
  "member.chat.deleted":
    "Ten asystent został usunięty. Nadal możesz przeczytać tę rozmowę, ale asystent nie może odpowiadać.",
  "member.composer.truncates":
    "Asystent czyta tylko pierwsze 120 000 znaków tego pliku.",
  "member.composer.triggerLabel": "Asystent",
  "member.composer.triggerEmpty": "Brak asystentów w tej rozmowie",
  "member.recipient.choose": "Wybierz asystenta",
  "member.recipient.choosePlaceholder": "Wybierz asystenta…",
  "member.recipient.noMatch": "Nie ma asystenta o takiej nazwie.",
  "member.consent.once":
    "Zezwolono raz. Poproś asystenta, żeby spróbował ponownie.",
  "member.consent.always":
    "Zawsze dozwolone dla tego asystenta. Poproś go, żeby spróbował ponownie.",
  "member.consent.alwaysThis": "Zawsze zezwalaj dla tego asystenta",
  "member.tasks.loadError":
    "Nie udało się wczytać Twoich asystentów. Odśwież stronę.",
  "member.capabilities.purpose":
    "Czego potrafią Twoi asystenci i co o Tobie pamiętają.",
  "member.task.yourMember": "Twój asystent",
  "member.question.reply": "Odpowiedz: {name}",
  "member.question.theMember": "asystent",
  "member.gallery.puttingTogether": "Asystent układa pytania.",
  "member.gallery.invalidReturned":
    "Formularz miał nieprawidłowe pytania. Asystent może wysłać poprawiony formularz.",
  "member.gallery.returnTo": "Wróć do asystenta",
  "member.gallery.shared":
    "Pola oznaczone * są wymagane. Twoje odpowiedzi zostaną udostępnione asystentowi.",
  "member.gallery.waiting": "Czekanie na asystenta…",
  "member.gallery.activityTitle": "Aktywność asystentów",
  "member.gallery.activityNone":
    "Żaden asystent nie zrobił niczego w ciągu ostatnich {days} dni.",
  "member.gallery.noComponents":
    "Ten asystent nie może jeszcze używać żadnych komponentów. Odpowiada tekstem.",
  "member.gallery.showsRecords":
    "Pokazuje własne rekordy {product}. Nie ma nic do pokazania, dopóki asystent o to nie poprosi.",
  "member.roster.empty": "Zacznij rozmowę z asystentem, a pojawi się tutaj.",
  "member.demo.approval":
    "Przykład: asystent pyta przed wysłaniem e-maila, z przyciskami Refuse i Allow once.",
  "member.apps.noticeSave":
    "Zapisanie pozwala też każdemu, kto może korzystać z tego asystenta, używać wspólnego konta {title}.",
  "member.apps.noticeNoUse":
    "Ten asystent nie może używać wspólnego konta {title}, dopóki administrator nie zatwierdzi, kto może korzystać z asystenta.",
  "member.apps.wants":
    "Gotowe do użycia, ale ten asystent nie dostał wszystkiego, czego potrzebują jego umiejętności: {list}. Tylko administrator może mu to przydzielić.",
  "member.apps.owners":
    "Gotowe do użycia. Ten asystent korzysta z konta {name} swojego właściciela.",
  "member.apps.reconnectOwner":
    "Ten asystent korzysta z konta {name} swojego właściciela, które wymaga ponownego połączenia. Połączyć je może tylko właściciel asystenta.",
  "member.apps.notApproved":
    "Ten asystent dociera do większej liczby osób, niż administrator zatwierdził dla konta {name} Twojej organizacji. Tylko administrator może to zatwierdzić.",
  "member.apps.notGranted":
    "Ten asystent nie dostał: {name}. Tylko administrator może mu to przydzielić.",
  "member.route.loadRoster":
    "Nie udało się wczytać Twoich asystentów. Odśwież stronę.",
  "member.route.notAvailable":
    "Ten asystent nie jest dla Ciebie dostępny. Może być nieopublikowany albo nieudostępniony Tobie.",
  "member.route.loadOne":
    "Nie udało się wczytać tego asystenta. Odśwież stronę.",
  "member.route.addPlaceholder": "Dodaj asystenta…",
  "member.route.choosePlaceholder": "Wybierz asystenta…",
  "member.route.noneFound": "Nie znaleziono asystentów.",
  "member.route.loadThis": "Nie udało się wczytać tego asystenta.",
  "member.route.loadThisReload":
    "Nie udało się wczytać tego asystenta. Odśwież stronę.",
  "member.route.noneCalled": "Nie ma asystenta o nazwie „{name}”.",
  "member.route.noneYet": "Nie ma jeszcze żadnych asystentów.",
  "member.route.earlierFailed":
    "Nie udało się wczytać wcześniejszych wiadomości. Asystent odpowiada bez nich.",
  "member.start.picks": "{product} wybiera właściwego asystenta. Wpisz",
  "member.start.toChoose": "aby wybrać jednego.",
  "member.start.loadFailed":
    "Nie udało się wczytać Twoich asystentów, więc nie ma komu tego wysłać. Odśwież stronę.",
  "member.start.explore": "Poznaj asystentów",
  "member.start.sharedFailed":
    "Nie udało się wczytać asystentów udostępnionych Tobie.",
  "member.start.nobody": "Nikt jeszcze nie udostępnił Ci asystenta.",
  "member.route.routines":
    "Co asystent robi według harmonogramu, bez pytania za każdym razem. Rutyny powstają i zmieniają się w rozmowie z asystentem; ta strona pokazuje tylko to, co działa na stałe, i pozwala zatrzymać jedną z nich.",
  "member.route.memory":
    "Co Twoi asystenci wiedzą o Tobie. Dodane przez Ciebie fakty trafiają do każdego asystenta. To, czego asystent nauczy się sam, zostaje tylko u niego.",
  "member.route.settings": "Ustawienia asystenta",
  "member.route.signIn":
    "Twój asystent musi się zalogować, żeby kontynuować. To, co wpiszesz tutaj, trafia do jego przeglądarki, a nie do rozmowy.",
  "member.route.galleryDesc":
    "To, co asystent może narysować w rozmowie. Administrator wybiera, z jakich komponentów może korzystać każdy asystent.",
  "member.pw.byHand":
    "Otwórz przeglądarkę asystenta i zaloguj się samodzielnie. Potem wybierz „I've signed in” i asystent działa dalej.",
  "member.pw.openBrowser": "Otwórz przeglądarkę asystenta",
  "member.pw.goesIn":
    "To trafia do przeglądarki asystenta, a nie do rozmowy. Jest wpisywane na komputerze asystenta, więc podaj tylko takie dane, które chcesz mu powierzyć.",
  "member.about.team":
    "Darmowy zespół asystentów o otwartym kodzie. Działa na planach AI, które już masz.",
  "member.lib.reachComputer":
    "Nie udało się połączyć z komputerem asystenta. Spróbuj ponownie.",
  "member.lib.loadRoster": "Nie udało się wczytać Twoich asystentów.",
  "member.lib.loadThis": "Nie udało się wczytać tego asystenta.",
  "member.lib.loadHandoff":
    "Nie udało się wczytać, których asystentów ten może prosić",
  "member.lib.separately":
    "Którzy asystenci mogą uruchamiać akcje, nadal ustawia się osobno, a zatwierdzenie tego nie zmienia.",
  "member.lib.cantChange": "Nie udało się zmienić tego asystenta.",
  "member.lib.loadApps": "Nie udało się wczytać aplikacji tego asystenta.",
  "member.lib.loadSharedApps":
    "Nie udało się wczytać udostępnionych aplikacji tego asystenta.",
  "member.lib.publishFailed": "Nie udało się opublikować asystenta.",
  "member.lib.unpublishFailed": "Nie udało się cofnąć publikacji asystenta.",
  "member.lib.loadComponents":
    "Nie udało się wczytać komponentów tego asystenta.",
  "member.lib.instructionsRequired":
    "Instrukcje są wymagane. Według nich działa asystent.",
  "member.lib.saveFailed": "Nie udało się zapisać tej zmiany u asystenta.",
  "member.lib.appsNotLoaded": "Nie udało się wczytać aplikacji tego asystenta.",
  "member.lib.appForNotLoaded":
    "Nie udało się wczytać tego, do czego {app} służy u tego asystenta.",
  "member.lib.pick": "Nie udało się wybrać asystenta.",
  "member.lib.reach": "Nie udało się połączyć z asystentem. Spróbuj ponownie.",
  "member.lib.github":
    "Pozwala {product} rozpoznać Cię na GitHubie, dzięki czemu zdarzenia w repozytorium mogą uruchamiać pracę Twoich asystentów.",
  "member.lib.orgAccount":
    "Konto Twojej organizacji. Tutaj asystenci działają jako zespół.",
  "member.lib.opFailed": "Operacja na asystencie nie powiodła się",
  "member.lib.resetFailed": "Nie udało się zresetować tego asystenta",
  "member.lib.needsFailed":
    "Nie udało się wczytać tego, czego potrzebują Twoi asystenci",
  "member.lib.stateFailed": "Nie udało się wczytać stanu tego asystenta",
  "member.lib.activityFailed":
    "Nie udało się wczytać aktywności tego asystenta",
  "member.lib.askedAnother": "Poproszono innego asystenta",
  "member.lib.notAvailable":
    "Ten asystent nie może teraz używać: {name}. Administrator przydziela komponenty osobno każdemu asystentowi.",
  "member.lib.notAvailableAll":
    "Ten asystent nie może teraz używać: {name}. Administrator przydziela komponenty osobno każdemu asystentowi i może cofnąć publikację jednego komponentu dla wszystkich asystentów naraz.",
  "member.lib.stopped": "Asystent zatrzymał się bez podania powodu.",
  // td-start
  "nav.teamDashboard": "Pulpit zespołu",
  "td.title": "Pulpit zespołu",
  "td.purpose":
    "Liczone z własnych zapisów tej instalacji. Nic tutaj nie pochodzi z innej instalacji i nic nie opuszcza tej.",
  "td.period": "Okres",
  "td.days": {
    one: "{count} dzień",
    few: "{count} dni",
    many: "{count} dni",
    other: "{count} dnia",
  },
  "td.loading": "Liczenie pracy zespołu…",
  "td.loadError":
    "Nie udało się odczytać pracy zespołu. Spróbuj ponownie za chwilę.",
  "td.partial":
    "W tym okresie jest więcej rekordów, niż jeden odczyt może objąć, więc najstarsze zostały pominięte.",
  "td.kpis": "Najważniejsze liczby",
  "td.k.handoffs": "Przekazania",
  "td.k.time": "Czas do zakończenia",
  "td.k.median": "Mediana",
  "td.k.slow": "Wolne (90. percentyl)",
  "td.k.approvals": "Zatwierdzenia",
  "td.k.asked": "Zapytano",
  "td.state.finished": "Zakończone",
  "td.state.didNotFinish": "Nie zakończono",
  "td.state.open": "Otwarte",
  "td.dur.s": "{count} s",
  "td.dur.m": "{count} min",
  "td.dur.h": "{count} godz.",
  "td.dur.d": "{count} dn.",
  "td.members": "Praca każdego asystenta",
  "td.members.empty": "W tym okresie nie ma jeszcze żadnego przekazania.",
  "td.members.row": "{name}: zakończone {finished}, nie zakończone {failed}",
  "td.donut": "Jak rozstrzygnięto zatwierdzenia",
  "td.donut.empty": "W tym okresie nie rozstrzygnięto żadnego zatwierdzenia.",
  "td.donut.approved": "Zatwierdzone",
  "td.donut.refused": "Odrzucone",
  "td.donut.expired": "Wygasłe",
  "td.donut.fullAccess": "Załatwione przez Full access",
  "td.tasks": "Zadania",
  "td.tasks.allMembers": "Wszyscy asystenci",
  "td.tasks.allStates": "Wszystkie stany",
  "td.tasks.count": {
    one: "{count} zadanie",
    few: "{count} zadania",
    many: "{count} zadań",
    other: "{count} zadania",
  },
  "td.tasks.empty": "Żadne zadanie nie pasuje do tych filtrów.",
  "td.tasks.prev": "Poprzednia",
  "td.tasks.next": "Następna",
  "td.tasks.page": "Strona {page} z {pages}",
  "td.col.member": "Asystent",
  "td.col.task": "Zadanie",
  "td.col.state": "Stan",
  "td.col.started": "Rozpoczęto",
  "td.col.duration": "Czas",
  "td.feed": "Co działo się ostatnio",
  "td.feed.empty": "W tym okresie nic się nie działo.",
  "td.feed.handoffAsked": "Poproszono {name} o zadanie",
  "td.feed.handoffFinished": "{name}: zadanie zakończone",
  "td.feed.handoffStuck": "{name}: problem z zadaniem",
  "td.feed.approvalAsked": "Otwarto kartę zatwierdzenia dla {name}",
  "td.feed.approvalAnswered": "Odpowiedziano na kartę od {name}",
  "td.evals": "Testy zachowania",
  "td.evals.none": "W tej instalacji nie uruchomiono jeszcze żadnych testów.",
  "td.evals.notVisible":
    "Ten serwer nie widzi folderu, do którego program uruchamiający testy zapisuje raporty (instalacja w kontenerze go nie zawiera).",
  "td.evals.run": "Uruchomienie z {date}, wynik: {status}",
  "td.evals.safety": "Bezpieczeństwo",
  "td.evals.thresholds":
    "Wymagane: każdy asystent {member}%, przypadki dotyczące bezpieczeństwa {safety}%.",
  // td-end
  // d227-start
  "tbc.button": "Odzyskaj kontrolę",
  "tbc.hint":
    "Zatrzymuje od razu pracę wszystkich asystentów. Nic nie zostaje usunięte.",
  "tbc.confirm": "Zatrzymać pracę wszystkich asystentów?",
  "tbc.confirm.detail":
    "Trwająca praca zostaje anulowana, przekazania w kolejce nie rozpoczynają się, a Twoje rutyny czekają, aż wznowisz. Nic nie zostaje usunięte i komputer żadnego asystenta nie zostaje zresetowany.",
  "tbc.confirm.yes": "Zatrzymaj wszystko",
  "tbc.confirm.no": "Anuluj",
  "tbc.working": "Zatrzymywanie…",
  "tbc.result": {
    one: "Zatrzymano {count} zadanie",
    few: "Zatrzymano {count} zadania",
    many: "Zatrzymano {count} zadań",
    other: "Zatrzymano {count} zadania",
  },
  "tbc.result.none":
    "Nic nie działało. Asystenci pozostają wstrzymani, dopóki nie wznowisz pracy.",
  "tbc.paused": "Praca asystentów jest wstrzymana.",
  "tbc.resume": "Wznów",
  "tbc.resuming": "Wznawianie…",
  "tbc.resumed": "Praca wznowiona.",
  "tbc.error": "Nie udało się tego zrobić. Spróbuj ponownie za chwilę.",
  "td.track": "Historia wyników",
  "td.track.note":
    "Zaliczone: zakończone przekazania i działania, które zatwierdzono. Niezaliczone lub odrzucone: przekazania, których nie zakończono, i działania, które odrzucono. Kontrola przez Vera nie jest zapisywana jako dane, więc się nie liczy. Tylko informacja: nigdy nie zmienia tego, co wymaga Twojego zatwierdzenia.",
  "td.track.empty": "W tym okresie nie ma jeszcze żadnej dostawy ani decyzji.",
  "td.track.passed": "Zaliczone",
  "td.track.failed": "Niezaliczone lub odrzucone",
  "td.track.detail":
    "Zakończone {finished} · zatwierdzone {approved} · nie zakończone {didNotFinish} · odrzucone {refused}",
  "td.track.eval": "Test {passed} z {total}",
  "td.track.row":
    "{name}: zaliczone {passed}, niezaliczone lub odrzucone {failed}",
  // d227-end
  "home.progress": "Postęp",
  "home.dashboard":
    "Twój zespół w skrócie: co czeka na Ciebie, tokeny dzisiaj i silniki.",
  "home.teamDashboard":
    "Praca zespołu policzona: przekazania, zatwierdzenia, czas do zakończenia i testy.",
  "member.consent.wants":
    "Ten asystent chce użyć Twojego własnego konta {server}. Wybierz „Allow once”, „Zawsze zezwalaj” albo „Skip”, a potem zapytaj ponownie.",
  "member.consent.allowAll": "Zawsze zezwalaj wszystkim asystentom",
  "member.consent.allowedAll":
    "Zawsze dozwolone dla każdego asystenta. Poproś go, żeby spróbował ponownie.",
  "org.members": "Asystenci",
  "home.automatic": "Full access dla wszystkich asystentów naraz.",
  // d250-end
  // d260-start
  "msg.today": "Dzisiaj",
  "msg.yesterday": "Wczoraj",
  "msg.copy": "Kopiuj",
  "msg.copied": "Skopiowano",
  "msg.save": "Zapisz",
  "msg.saved": "Zapisano",
  "msg.more": "Więcej przy tej wiadomości",
  "msg.saveFailed": "Nie udało się zapisać. Spróbuj ponownie.",
  "msg.you": "Ty",
  "msg.copyConversation": "Skopiuj rozmowę",
  "saved.title": "Zapisane",
  "saved.lead":
    "Zapisane wiadomości. Widzisz je tylko Ty, a żaden asystent nie czyta tej strony.",
  "saved.empty":
    "Nic jeszcze nie zapisano. Naciśnij Zapisz przy wiadomości, aby ją tu zachować.",
  "saved.open": "Otwórz",
  "saved.remove": "Usuń",
  "saved.cut": "Zachowana jest tylko pierwsza część tej wiadomości.",
  "saved.error": "Nie udało się odczytać zapisanych wiadomości.",
  "saved.removeFailed": "Nie udało się usunąć. Spróbuj ponownie.",
  "saved.loading": "Wczytywanie…",
  "saved.from": "{name}, {date}",
  // d260-end
  // d267-start
  "notebook.title": "Notatnik",
  "notebook.lead":
    "Po zakończeniu każdego zadania {name} zapisuje jedną krótką notatkę. Przed następnym zadaniem {name} czyta najnowszą notatkę i dwie najlepiej pasujące do zadania. FreeDuet przechowuje kopię notatek na twoim serwerze. Tutaj możesz przeczytać notatki i usunąć dowolną z nich. Usunięcie notatki kasuje zarówno ją, jak i jej kopię. Notatka nigdy nie jest zasadą. Jeśli Iris zacytowała słowa z notatki, przygotowując umiejętność, te słowa zostają w tamtej rozmowie.",
  "notebook.empty":
    "Na razie brak notatek. {name} pisze jedną po każdym zakończonym zadaniu.",
  "notebook.loading": "Wczytywanie notatek…",
  "notebook.loadError": "Nie udało się wczytać notatnika.",
  "notebook.worked": "Co się sprawdziło: {text}",
  "notebook.corrected": "Twoje poprawki: {text}",
  "notebook.delete": "Usuń",
  "notebook.deleteAll": "Usuń wszystkie",
  "notebook.confirmAll": "Tak, usuń wszystkie",
  "notebook.cancel": "Anuluj",
  "notebook.deleteError": "Nie udało się usunąć notatek.",
  "notebook.dropped": "Odrzucone pomysły: {text}",
  "notebook.reviewsTitle": "Tygodniowe przeglądy",
  "notebook.reviewsLead":
    "Raz w tygodniu {name} wraca do odrzuconych pomysłów. Możesz je przeczytać i usunąć.",
  "oldNotes.title": "Stare notatki, które mogą zawierać hasło",
  "oldNotes.lead":
    "Notatka w notatniku członka zespołu nadal może zawierać hasło, zwłaszcza jeśli powstała przed zmianą filtra haseł. Tu wyszukiwane są notatki, które mogą je zawierać, a o każdej decydujesz osobno. Nic nie zostanie usunięte, dopóki nie naciśniesz Usuń.",
  "oldNotes.check": "Sprawdź notatki",
  "oldNotes.checking": "Sprawdzanie: {name} ({n} z {total})…",
  "oldNotes.count": "Notatki, które mogą zawierać hasło: {count}.",
  "oldNotes.none": "Sprawdzanie nie znalazło notatek do pokazania.",
  "oldNotes.limits":
    "To sprawdzanie nie jest dowodem: hasło może być zapisane tak, że go nie wykryje.",
  "oldNotes.removes":
    "Usuń nadpisuje tekst notatki w plikach członka zespołu i usuwa kopię na serwerze. Cytaty z niej w nabytych umiejętnościach są usuwane, a umiejętność z niej powstała, która jeszcze czeka na twoją odpowiedź, zostaje wycofana.",
  "oldNotes.stays":
    "Nie są usuwane: pamięć, rozmowy i zapisy zadań, w których notatka powstała lub była czytana, treść już przygotowanej nabytej umiejętności, lekcje, tygodniowe przeglądy, które ją powtarzają, dziennik aktywności, kopie zrobione w plikach członka zespołu, kopie zapasowe, eksporty ani to, co już wysłano do dostawcy AI.",
  "oldNotes.review": "Tygodniowy przegląd",
  "oldNotes.show": "Pokaż zapisany tekst",
  "oldNotes.hide": "Ukryj zapisany tekst",
  "oldNotes.inFile": "W pliku członka zespołu",
  "oldNotes.inServer": "W kopii na serwerze",
  "oldNotes.keep": "Zachowaj",
  "oldNotes.deleteAll": "Usuń wszystkie pokazane",
  "oldNotes.confirm":
    "Usunąć wszystkie pokazane notatki ({count})? Tego nie da się cofnąć.",
  "oldNotes.confirmYes": "Tak, usuń",
  "oldNotes.unreadable":
    "Pliki notatek, których nie udało się odczytać: {count}. Ich treść nie jest pokazywana.",
  "oldNotes.unreached":
    "Niesprawdzone, bo nie udało się wyświetlić listy plików: {names}.",
  "oldNotes.partial":
    "Nie udało się wyświetlić wszystkich plików dla: {names}.",
  "oldNotes.kept":
    "Notatki, które postanowiono zachować, niepokazane tutaj: {count}.",
  "oldNotes.failed": "Nieusunięte: {count}. Sprawdź ponownie.",
  "oldNotes.changed":
    "Zmienione od czasu pokazania i pozostawione: {count}. Sprawdź ponownie.",
  "oldNotes.error": "Nie udało się sprawdzić notatek.",
  "oldNotes.actionError": "Nie udało się. Sprawdź ponownie.",
  "oldNotes.busy": "Sprawdzanie notatek już trwa. Spróbuj za chwilę.",
  "oldNotes.unsure":
    "Brak odpowiedzi dla: {count}. Mogły zostać usunięte albo nie. Sprawdź ponownie.",
  // d267-end
  // D274-settings-start
  "about.title": "O programie",
  "about.builtOn": "Oparte na",
  "about.builtOnText":
    "OpenDuet i OpenBot firmy CopilotKit, na licencji MIT. Dziękujemy ich autorom.",
  "about.independent": "Niezależny projekt",
  "about.independentText":
    "FreeDuet nie jest powiązany z Anthropic, OpenAI, Google, xAI, Z.ai ani CopilotKit.",
  "about.thisBuild": "Ta kompilacja",
  "build.unreadable": "Nie udało się odczytać kompilacji.",
  "build.unknownVersion": "nieznana wersja",
  "handoff.filesUnreadable": "Nie udało się odczytać plików.",
  "handoff.answersUnreadable": "Nie można odczytać odpowiedzi kolegi.",
  "light.backToSettings": "← Ustawienia",
  "settingsNav.back": "Wróć do czatu",
  "light.whereYouAre": "Tutaj jesteś",
  "member.added.undo": "Cofnij",
  "member.added.undoing": "Cofanie…",
  "member.added.details": "Szczegóły",
  "member.added.name": "Nazwa",
  "member.added.job": "Rola",
  "member.added.skills": "Umiejętności",
  "member.added.none": "Brak",
  "member.added.undoneLine":
    "Najpierw dodano {name}, potem usunięto. Cofnięto.",
  "member.added.addedLine": "Dodano {name} do Twojego zespołu.",
  "member.added.label": "Dodano: {name}",
  "member.added.undoWithSkills":
    "Usuwa {name} wraz z nadanymi umiejętnościami. Działa tylko przez siedem dni i tylko przed pierwszym użyciem, udostępnieniem lub zmianą {name}.",
  "member.added.undoOnly":
    "Usuwa {name}. Działa tylko przez siedem dni i tylko przed pierwszym użyciem, udostępnieniem lub zmianą {name}.",
  "member.added.open": "Otwórz {name}",
  "member.added.couldNotUndo":
    "Nie udało się teraz cofnąć. Spróbuj ponownie za chwilę.",
  "settings.workspaceTools": "Narzędzia przestrzeni roboczej",
  "settings.groupAutomation": "Automatyzacja",
  "settings.groupAccount": "Konto i dostęp",
  "settings.standingPlaceholder":
    "Jesteśmy dwiema osobami, a nie zespołem. Pisz w brytyjskim angielskim i nigdy nie nazywaj naszego produktu platformą.",
  "settings.transportPush": "Push",
  "settings.transportSms": "SMS",
  "team.fileUnprepared": "Nie udało się przygotować pliku zespołu.",
  "team.download": "Pobierz plik zespołu",
  "team.preparing": "Przygotowywanie pliku zespołu…",
  "team.saved": "Zapisano {file}.",
  "voice.microphoneLevel": "Poziom mikrofonu",
  "workCard.open": "Otwórz",
  "workCard.why": "Powód: {reason}.",
  "workCard.openLabel": "{line}. Otwórz rozmowę z {name}.",
  "mirror.loadFallback": "Nie udało się wczytać tego widoku.",
  "bot.newChat": "Nowy czat",
  "bot.askLead": "Poproś go, żeby otworzył stronę, i obserwuj, jak pracuje.",
  "skills.newSkill": "Nowa umiejętność",
  "skills.yourTitle": "Twoje umiejętności",
  "skills.loadError":
    "Nie udało się wczytać Twoich umiejętności. Odśwież stronę.",
  "skills.emptyLead":
    "Nie ma jeszcze umiejętności. Napisz pierwszą, klikając „Nowa umiejętność”.",
  "skills.edit": "Edytuj",
  "skills.deleteNamed": "Usuń /{slug}",
  "skills.workspaceTitle": "Umiejętności przestrzeni roboczej",
  "group.fallbackName": "Grupa",
  "onboarding.example.research": "Analityk badawczy",
  "onboarding.example.data": "Analityk danych",
  "onboarding.example.support": "Biuro pomocy",
  "start.heading": "Rozpocznij rozmowę",
  "start.failed": "Nie udało się rozpocząć rozmowy. Spróbuj ponownie.",
  "gallery.loadError": "Nie udało się wczytać komponentów. Odśwież stronę.",
  "gallery.noSuchTitle": "Nie ma takiego komponentu",
  "gallery.noSuchLead": "Nie ma komponentu o tej nazwie.",
  "gallery.removed": "Mógł zostać usunięty albo wycofany z publikacji.",
  "gallery.backToGallery": "Wróć do galerii",
  "gallery.details": "Szczegóły",
  "gallery.kind": "Rodzaj",
  "gallery.calledAs": "Wywoływany jako",
  "gallery.emptyTitle": "Nic jeszcze nie opublikowano",
  "gallery.emptyLead":
    "Gdy administrator opublikuje komponent, pojawi się tutaj.",
  "setup.lead": "Co jest gotowe, a co jeszcze trzeba skonfigurować.",
  "setup.connectFailed":
    "Nie udało się połączyć Gmaila i Kalendarza. Spróbuj ponownie.",
  "capabilities.tabSkills": "Umiejętności",
  "capabilities.tabMemory": "Pamięć",
  "preview.loadFailed": "Nie udało się wczytać podglądu.",
  "preview.publishToSee": "Opublikuj w Playground, aby zobaczyć podgląd.",
  "preview.publishedTitle":
    "Opublikowany komponent z zapisanymi przykładowymi argumentami",
  "preview.onlyConversation": "Ten komponent jest rysowany tylko w rozmowie.",
  "preview.publishedPlayground": "Opublikowano w Playground.",
  "preview.cannotDraw": "Ta kompilacja nie potrafi tego narysować.",
  "computer.demo.inputsPlaceholder": "input_1: faktury z zeszłego miesiąca",
  "detail.title": "Szczegóły",
  "detail.close": "Zamknij szczegóły",
  "selfHost.label": "Uruchom {product} na własnym serwerze",
  "selfHost.lead":
    "Uruchom {product} na własnym serwerze dla swojej organizacji.",
  "selfHost.talk": "Porozmawiaj z inżynierem",
  "selfHost.dismiss": "Ukryj",
  "sidebar.hide": "Ukryj panel boczny",
  "sidebar.show": "Pokaż panel boczny",
  "memory.sourceExample": "Moje dokumenty projektu",
  "triggers.kind.webhook": "Webhook",
  "suggestions.focusPlaceholder":
    "Otwarte zgłoszenia przypisane do mnie i pytania czekające na moją odpowiedź",
  "signRequest.title": "Zaloguj się",
  "signRequest.titleFor": "Zaloguj się do {origin}",
  "fullaccess.loadError": "Nie udało się wczytać Twoich ustawień Full access.",
  "fullaccess.saveOneError":
    "Nie udało się zapisać Twojego ustawienia Full access.",
  "fullaccess.saveAllError":
    "Nie udało się zapisać Twoich ustawień Full access.",
  "plugin.title": "Wtyczka",
  // D274-settings-end
  // D274-duet-start
  "duet.kit.needsInput": "Czeka na twoją odpowiedź",
  "duet.kit.readyForReview": "Gotowe do sprawdzenia",
  "duet.kit.couldntFinish": "Nie udało się ukończyć",
  "duet.kit.seen": "Odczytano",
  "duet.channel.icon.checklist": "Lista kontrolna",
  "duet.channel.icon.calendar": "Kalendarz",
  "duet.channel.icon.mail": "Poczta",
  "duet.channel.icon.money": "Pieniądze",
  "duet.channel.icon.chart": "Wykres",
  "duet.channel.icon.globe": "Globus",
  "duet.channel.icon.place": "Miejsce",
  "duet.channel.icon.home": "Dom",
  "duet.channel.icon.box": "Pudełko",
  "duet.channel.icon.video": "Wideo",
  "duet.channel.icon.folder": "Folder",
  "duet.channel.icon.pencil": "Ołówek",
  "duet.channel.icon.search": "Szukaj",
  "duet.channel.icon.heart": "Serce",
  "duet.channel.icon.people": "Ludzie",
  "duet.channel.icon.briefcase": "Teczka",
  "duet.channel.icon.book": "Książka",
  "duet.channel.icon.plane": "Samolot",
  "duet.channel.icon.car": "Samochód",
  "duet.channel.icon.food": "Jedzenie",
  "duet.channel.icon.shopping": "Zakupy",
  "duet.channel.icon.gift": "Prezent",
  "duet.channel.icon.sprout": "Kiełek",
  "duet.channel.icon.music": "Muzyka",
  "duet.channel.colour.berry": "Jagodowy",
  "duet.channel.colour.blush": "Różowy",
  "duet.channel.colour.peach": "Brzoskwiniowy",
  "duet.channel.colour.amber": "Bursztynowy",
  "duet.channel.colour.sage": "Szałwiowy",
  "duet.channel.colour.green": "Zielony",
  "duet.channel.colour.sky": "Błękitny",
  "duet.channel.colour.blue": "Niebieski",
  "duet.channel.colour.lavender": "Lawendowy",
  "duet.page.updated": "Zaktualizowano {when}",
  "duet.page.pro": "Za",
  "duet.page.con": "Przeciw",
  "duet.page.pick": "Wybór: {pick}",
  "duet.page.actions": "Działania na stronie",
  "duet.page.share": "Udostępnij",
  "duet.page.linkCopied": "Link skopiowany",
  "duet.page.copyError": "Nie udało się skopiować linku. Spróbuj ponownie.",
  "duet.page.revise": "Popraw",
  "duet.page.turnIntoTask": "Zamień w zadanie",
  "duet.page.refreshError":
    "Nie udało się odświeżyć tej strony. Pokazuję zapisaną wersję.",
  "duet.page.openError": "Nie udało się otworzyć tej strony. Spróbuj ponownie.",
  "duet.page.refresh": "Odśwież stronę",
  "duet.page.revisionSaved": "Poprawka zapisana w Następnych",
  "duet.page.whatShouldChange": "Co powinno się zmienić?",
  "duet.page.reviseStarter": "Popraw „{title}”: …",
  "duet.page.slideOf": "Slajd {n} z {count}",
  "duet.page.dateLine": "{date} · Zaktualizowano {time}",
  "duet.task.stillFinishing":
    "{product} wciąż kończy inne zadanie. Wyślij to ponownie, gdy skończy.",
  "duet.task.openError":
    "Nie udało się otworzyć tego zadania. Zamknij je i spróbuj ponownie.",
  "duet.task.replyRunsAgain": "Twoja odpowiedź uruchamia to zadanie ponownie.",
  "duet.task.reopenLabel": "Otwórz to zadanie ponownie",
  "duet.task.markDoneLabel": "Oznacz to zadanie jako zrobione",
  "duet.task.markDone": "Oznacz jako zrobione",
  "duet.task.reopen": "Otwórz ponownie",
  "duet.task.tryAgainLabel": "Spróbuj to zadanie ponownie",
  "duet.task.conversationError":
    "Nie udało się wczytać rozmowy w tym zadaniu. Zamknij je i spróbuj ponownie.",
  "duet.question.asks": "{name} pyta",
  "duet.question.openError":
    "Nie udało się otworzyć tego pytania. Zamknij je i spróbuj ponownie.",
  "duet.question.answered": "Na to pytanie już odpowiedziano.",
  "duet.question.yourAnswer": "Twoja odpowiedź",
  "duet.question.send": "Wyślij odpowiedź",
  "duet.question.passedOn":
    "Iris na to nie odpowiedziała, więc pytanie trafia do ciebie. Jeśli Iris już o to pytała, to to samo pytanie.",
  "duet.question.withheld":
    "Pytanie nie jest wyświetlane: wyglądało na to, że zawiera hasło, klucz lub numer karty.",
  "duet.when.today": "dzisiaj o {time}",
  "duet.when.yesterday": "wczoraj o {time}",
  "duet.when.on": "dnia {day}",
  "duet.report.asked": "Zapytano {when}",
  "duet.report.askedAlone": "Zapytano",
  "duet.report.noticed": "Zauważono {when}",
  "duet.report.noticedAlone": "Zauważono",
  "duet.report.withWhy": "{opening} · {why}",
  "duet.report.byYouAt": "Przez ciebie · {stamp}",
  "duet.report.byYou": "Przez ciebie",
  "duet.report.decisions": "Decyzje i aktualizacje",
  "duet.report.loadError":
    "Nie udało się wczytać raportu tego zadania. Zamknij go i spróbuj ponownie.",
  "duet.report.empty":
    "Na razie nic. Tutaj pojawi się to, co {name} postanowi i znajdzie.",
  "duet.report.resources": "Źródła",
  "duet.report.noResources":
    "Nie przeczytano jeszcze żadnych e-maili ani wydarzeń.",
  "duet.report.showConversation": "Pokaż rozmowę",
  "duet.report.hideConversation": "Ukryj rozmowę",
  "duet.report.unknownSender": "Nieznany nadawca",
  "duet.report.noSubject": "(bez tematu)",
  "duet.report.openEmail": "Otwórz e-mail od {primary}: {secondary}",
  "duet.report.open": "Otwórz {primary}: {secondary}",
  "duet.report.youLabel": "Ty:",
  "gallery.choice.preparing": "Przygotowuję pytanie…",
  "gallery.choice.answered": "Odpowiedziano",
  "gallery.quote.title": "Cytat",
  "gallery.quote.empty": "Nie ma czego cytować.",
  "gallery.preview.loading": "Wczytuję to, co da się narysować…",
  "gallery.table.title": "Tabela",
  "gallery.table.waiting": "Czekam na pełne dane tabeli…",
  "gallery.table.empty": "Puste",
  "gallery.table.noRows": "Brak wierszy do pokazania.",
  "gallery.table.sortedBy": "Posortowano według: {column}, {direction}.",
  "gallery.table.ascending": "rosnąco",
  "gallery.table.descending": "malejąco",
  "gallery.table.selectHeading": "Kliknij nagłówek kolumny, aby posortować.",
  "gallery.report.title": "Raport",
  "gallery.report.choosing": "Wybieram raport…",
  "gallery.report.readingFrom": "Odczyt z: {product}",
  "gallery.report.reading": "Czytam…",
  "gallery.report.notShown": "Nie pokazano",
  "gallery.report.askBusiest": "Zapytaj o najaktywniejszego",
  "gallery.report.countedFrom":
    "Policzone z dziennika aktywności: {product}, ostatnie {days} dni",
  "gallery.report.couldntRead": "Nie udało się odczytać tych danych.",
  "gallery.refusals.title": "Ostatnie odmowy",
  "gallery.refusals.none": "{product} nic jeszcze nie odrzucił.",
  "gallery.refusals.explain": "Wyjaśnij ostatnią",
  "gallery.refusals.readFrom": "Odczytane z dziennika aktywności: {product}",
  "gallery.form.preparing": "Przygotowuję formularz…",
  "gallery.form.unavailable": "Formularz niedostępny",
  "gallery.form.invalid":
    "Formularz ma nieprawidłowe pytania, więc nie można go pokazać.",
  "gallery.form.submitted": "Wysłano",
  "gallery.form.notProvided": "Nie podano",
  "gallery.form.completed":
    "Ten formularz jest już wypełniony. Zapisane odpowiedzi są niedostępne.",
  "gallery.form.chooseOption": "Wybierz opcję",
  "gallery.form.sendFailed":
    "Nie udało się wysłać odpowiedzi. Spróbuj ponownie.",
  "gallery.form.sending": "Wysyłam…",
  "gallery.form.submit": "Wyślij odpowiedzi",
  "shell.activity.responsibility": "Odpowiedzialność",
  "shell.activity.handoff": "Zadanie przekazane",
  "shell.activity.followUp": "Przypomnienie",
  "shell.status.delivered": "Dostarczono",
  "shell.status.failed": "Nie zakończono",
  "shell.status.stopped": "Zatrzymano",
  "shell.status.cancelled": "Anulowano",
  "shell.status.running": "Pracuję nad tym",
  "shell.status.retrying": "Próbuję ponownie",
  "shell.status.queued": "W kolejce",
  "shell.status.scheduled": "Zaplanowano",
  "shell.status.waiting": "Czeka na ciebie",
  "shell.channel.loadError":
    "Nie udało się wczytać tego kanału. Odśwież stronę.",
  "shell.channel.notFound": "Nie znaleziono tego kanału.",
  "shell.channel.edit": "Edytuj kanał",
  "shell.channel.archived": "Ten kanał jest zarchiwizowany.",
  "shell.channel.isWriting": "{name} pisze",
  "shell.channel.saving": "Zapisuję…",
  "shell.channel.creating": "Tworzę…",
  "shell.channel.changeIcon": "Zmień ikonę",
  "shell.channel.iconLegend": "Ikona",
  "shell.channel.colourLegend": "Kolor",
  "shell.channel.purpose": "Cel",
  "shell.channel.namePlaceholder": "Planowanie na IV kwartał",
  "shell.channel.purposeQuestion":
    "Co {product} powinien wiedzieć o tym kanale?",
  "shell.channel.archive": "Zarchiwizuj kanał",
  "shell.channel.unarchive": "Przywróć kanał",
  "shell.channel.discardEditing": "Odrzucić zmiany?",
  "shell.channel.discardNew": "Odrzucić ten kanał?",
  "shell.channel.keepEditing": "Edytuj dalej",
  "shell.chat.morningBriefError":
    "Nie udało się poprosić o poranne podsumowanie.",
  "shell.newTask.question": "Co ma zrobić {name}?",
  "shell.newTask.placeholder":
    "Napisz odpowiedź, znajdź termin, przypomnij o płatności…",
  "shell.newTask.saveForUpNext": "Zapisz w Następnych",
  "shell.newTask.startNow": "Zacznij teraz",
  "tasks.active.stopNamed": "Zatrzymaj {title}",
  "tasks.active.tasksError": "Nie udało się wczytać zadań. Odśwież stronę.",
  "tasks.active.inboxError":
    "Nie udało się wczytać tego, co czeka na ciebie. Odśwież stronę.",
  "tasks.active.activityError":
    "Nie udało się wczytać tego, nad czym pracuje {name}. Odśwież stronę.",
  "tasks.active.empty": "Nic nie jest teraz aktywne.",
  "tasks.active.emptyHint":
    "Dodaj zadanie przyciskiem + albo zacznij je z listy Następnych.",
  "tasks.active.noMatch": "Nic nie pasuje do „{query}”.",
  "tasks.active.reopenNamed": "Otwórz ponownie {title}",
  "tasks.active.markDoneNamed": "Oznacz {title} jako zrobione",
  "tasks.addTask": "Dodaj zadanie",
  "tasks.searchTasks": "Szukaj zadań",
  "tasks.closeSearch": "Zamknij wyszukiwanie",
  "ui.slide.previous": "Poprzedni slajd",
  "ui.slide.next": "Następny slajd",
  "ui.sidebar.title": "Pasek boczny",
  "ui.sidebar.description": "Pokazuje pasek boczny na urządzeniu mobilnym.",
  "ui.sidebar.toggle": "Pokaż lub ukryj pasek boczny",
  "ui.waveform.unavailable": "Przebieg niedostępny; nagrywanie trwa dalej",
  "ui.waveform.processing": "Przetwarzam dźwięk",
  "ui.waveform.live": "Przebieg dźwięku na żywo",
  "ui.scroll.end": "Przewiń do końca",
  "ui.scroll.start": "Przewiń na początek",
  "ui.questionnaire.previous": "Wstecz",
  "ui.questionnaire.skip": "Pomiń",
  "ui.questionnaire.next": "Dalej",
  "ui.questionnaire.submit": "Wyślij",
  "copilot.escalation.askedYou": "Zapytał ciebie",
  "copilot.handoff.asked": "Zapytano: {asked}",
  "copilot.handoff.constraints": "Ograniczenia: {constraints}",
  "copilot.handoff.wantedBack": "Oczekiwany wynik: {expecting}",
  "copilot.handoff.doneWhen": "Gotowe, gdy: {line}",
  "copilot.handoff.sent":
    "Przekazano koledze. Odpowiedź pojawi się tutaj, w tej rozmowie, gdy będzie gotowa.",
  "copilot.reply.suggested": "Sugerowane odpowiedzi",
  "copilot.sandbox.drawing": "Rysowanie",
  "markdown.doc": "Dokument",
  "markdown.sheet": "Arkusz",
  "markdown.drive": "Dysk",
  "duet.task.statusResolved": "Rozwiązane",
  "duet.task.statusFailed": "Nieudane",
  "duet.task.couldNotFinishReason": "Nie udało się ukończyć: {reason}.",
  "duet.task.couldNotFinish": "Nie udało się ukończyć.",
  "duet.task.failureReason": "Nie udało się tego ukończyć: {failure}.",
  "duet.task.failureNoReason": "Nie udało się tego ukończyć.",
  "duet.task.attachmentsRetry":
    "To zadanie trzeba teraz uruchomić ponownie. Przed ponownym wysłaniem usuń załączniki i umiejętności.",
  "gallery.form.numberInvalid": "Wpisz poprawną liczbę.",
  "gallery.form.emailInvalid": "Wpisz poprawny adres e-mail.",
  "gallery.form.tooLong": "Użyj co najwyżej 2000 znaków.",
  "gallery.form.notListed": "Wybierz jedną z podanych opcji.",
  "gallery.form.required": "Pole „{label}” jest wymagane.",
  "gallery.form.atLeast": "Wpisz {min} lub więcej.",
  "gallery.form.atMost": "Wpisz {max} lub mniej.",
  "gallery.table.rowCount.one": "1 wiersz",
  "gallery.table.rowCount.other": "Liczba wierszy: {count}",
  "gallery.table.caption": "{title}. Wybierz nagłówek kolumny, aby posortować.",
  "gallery.table.region": "Tabela {title}, przewiń, aby zobaczyć więcej kolumn",
  "gallery.kind.card": "Karta",
  "gallery.kind.chart": "Wykres",
  "gallery.kind.decision": "Decyzja",
  "shell.status.done": "Gotowe",
  "shell.status.active": "Aktywne",
  "tasks.sortNewest": "Sortuj: najnowsze najpierw",
  "tasks.sortOldest": "Sortuj: najstarsze najpierw",
  "tasks.tab.active": "Aktywne",
  "tasks.tab.upNext": "Następne",
  "copilot.sandbox.notAllowed": "Ten komponent nie jest tu dozwolony.",
  "ui.waveform.recordingUnavailable": "Nagrywanie · przebieg niedostępny",
  // D274-duet-end
  // D274-chat-start
  "roster.olderFailed": "Nie udało się wczytać starszych rozmów.",
  "roster.olderLoading": "Wczytywanie starszych rozmów…",
  "roster.olderLoad": "Wczytaj starsze rozmowy",
  "roster.pin": "Przypnij rozmowę",
  "roster.unpin": "Odepnij rozmowę",
  "roster.deleteMenu": "Usuń rozmowę…",
  "roster.deleteNote": "Znika dla wszystkich w rozmowie.",
  "roster.deleteForever.menu": "Usuń na zawsze…",
  "roster.deleteForever.title": "Usunąć „{name}” na zawsze?",
  "roster.deleteForever.titleHidden":
    "Usunąć na zawsze usunięte rozmowy ({count})?",
  "roster.deleteForever.undone": "Tego nie da się cofnąć.",
  "roster.deleteForever.removes":
    "Z FreeDuet znikają: wiadomości, to, co członkowie zrobili i przekazali sobie na potrzeby tej rozmowy, załączniki, zapisane wiadomości, prośby o zgodę i o logowanie, zapisy rozmów głosowych oraz punkty kontrolne, wpisy dziennika i notatki o błędach członków z tych tur. Pytania, które czekają na twoją odpowiedź, i nierozpoczęte przekazania zostają anulowane.",
  "roster.deleteForever.keeps":
    "Nie znikają: kopie zapasowe i eksporty, pobrane pliki, pliki na komputerach członków (także kopie, tablice i notatki), zapiski z notatników członków i ich indeks w FreeDuet, które mogą cytować twoją prośbę, dziennik symulowanych zleceń Daxa, którego notatki też mogą ją cytować, strony, dokumenty i slajdy w twojej bibliotece, zadania rozpoczęte stąd, to, co już zawierają pamięć, obowiązujące lekcje i skille, oraz to, co już wysłano do dostawcy AI.",
  "roster.deleteForever.log":
    "Dziennik aktywności zachowuje swoje wpisy, a niektóre cytują tekst z rozmów, np. zadanie od jednego członka dla drugiego, pytanie członka do ciebie, adresy stron, nazwy plików i polecenia. Rejestr poleceń na komputerze też zostaje, jeśli jest włączony.",
  "roster.deleteForever.older":
    "Praca, którą jeden członek wykonał dla drugiego przed tą wersją, może zostać, jeśli FreeDuet nie potrafi już ustalić, do której rozmowy należy.",
  "roster.deleteForever.confirm": "Usuń na zawsze",
  "roster.deleteForever.close": "Zamknij",
  "roster.deleteForever.done": "Usunięte na zawsze: {count}.",
  "roster.deleteForever.kept": "Zachowane: {count}.",
  "roster.deleteForever.unclear":
    "Fragmenty pracy członków, których nie dało się odróżnić od innej rozmowy i zostały zachowane: {count}.",
  "roster.deleteForever.filesLeft":
    "Część zapisów z pracy członków nie została jeszcze usunięta. FreeDuet spróbuje ponownie; Ustawienia pokazują to, dopóki nie znikną.",
  "roster.deleteForever.filesNoService":
    "Część zapisów z pracy członków nie została usunięta: usługa, która je przechowuje, nie jest tu skonfigurowana, więc FreeDuet nie może ich teraz usunąć.",
  "roster.deleteForever.failed":
    "Nie udało się usunąć na zawsze. Spróbuj ponownie.",
  "roster.deleteForever.section": "Usunięte rozmowy",
  "roster.deleteForever.stored":
    "Usunięte rozmowy, których tekst nadal jest zapisany: {count}.",
  "roster.deleteForever.why.notFound": "Nie ma takiej rozmowy.",
  "roster.deleteForever.why.package":
    "Ta rozmowa należy do instalacji i zostaje.",
  "roster.deleteForever.why.shared":
    "W tej rozmowie jest inna osoba lub w niej pisała, więc nie zostanie usunięta na zawsze.",
  "roster.deleteForever.why.running":
    "Członek nadal tu pracuje. Poczekaj, aż skończy, i spróbuj ponownie.",
  "roster.deleteForever.why.approval":
    "W tej rozmowie czeka otwarta prośba o zgodę. Najpierw na nią odpowiedz.",
  "roster.deleteForever.why.routine":
    "Rutyna pisze w tej rozmowie. Najpierw ją usuń lub przenieś.",
  "roster.deleteForever.why.standingJob":
    "Stałe zlecenie raportuje w tej rozmowie. Najpierw je zakończ.",
  "roster.deleteForever.why.checkIn":
    "Cykliczne sprawdzanie raportuje w tej rozmowie. Najpierw je wyłącz.",
  "roster.deleteForever.why.connection":
    "Telefon lub czat korzysta z tej rozmowy. Najpierw go odłącz.",
  "roster.deleteForever.why.noPairing":
    "Ta instalacja nie odróżnia cię od komputera członka. Najpierw uruchom FreeDuet jego skryptem startowym.",
  "roster.searchLabel": "Szukaj rozmów",
  "roster.searchPlaceholder": "Szukaj…",
  "roster.noLoadedMatch": "Żadna wczytana rozmowa nie pasuje do wyszukiwania",
  "roster.noMatch": "Żadna rozmowa nie pasuje do wyszukiwania",
  "roster.olderToSearch":
    "Wczytaj starsze rozmowy, by szukać w większej części historii.",
  "roster.noNameMatch":
    "Żadna rozmowa nie ma „{search}” w nazwie ani w ostatniej wiadomości.",
  "roster.none": "Nie ma jeszcze rozmów",
  "channel.historyFailed":
    "Nie udało się wczytać wcześniejszych wiadomości. Możesz dalej korzystać z tej rozmowy.",
  "channel.oneUnreadable":
    "Jednej wcześniejszej wiadomości nie dało się odczytać, więc nie jest pokazana. Reszta jest tutaj.",
  "channel.earlier.load": "Wczytaj wcześniejsze wiadomości",
  "channel.earlier.loading": "Wczytuję wcześniejsze wiadomości…",
  "channel.earlier.failed":
    "Nie udało się wczytać wcześniejszych wiadomości. Spróbuj ponownie.",
  "channel.someUnreadable":
    "Nie dało się odczytać wcześniejszych wiadomości ({count}), więc nie są pokazane. Reszta jest tutaj.",
  "channel.sendFailed": "Nie udało się wysłać wiadomości. Spróbuj ponownie.",
  "channel.queuedNext": "{name} wciąż coś kończy. Wyślę to zaraz potem.",
  "channel.voiceFailed":
    "Nie udało się wczytać rozmów głosowych. Odśwież stronę.",
  "channel.gone": "Ta rozmowa już nie istnieje.",
  "channel.loadFailed": "Nie udało się wczytać tej rozmowy. Odśwież stronę.",
  "chat.groupStartError": "Nie udało się rozpocząć grupy. Spróbuj ponownie.",
  "chat.to": "Do:",
  "chat.declinedNamed": "Odrzucono: {label}",
  "chat.blockedNamed": "Zablokowano: {label}",
  "chat.didntWorkNamed": "{label} nie zadziałało",
  "attach.list": "Załączniki",
  "attach.uploadingNamed": "{name}, wysyłanie",
  "attach.uploading": "Wysyłanie…",
  "attach.sizeCut": "{size} · może zostać ucięte",
  "attach.dismissOne": "Zamknij to odrzucenie",
  "attach.dismissMany": "Zamknij wszystkie odrzucenia ({count})",
  "member.connect.finish": "Dokończ w otwartej karcie, a potem wróć tutaj.",
  "member.connect.waitingFor": "Czekam na {title}…",
  "member.connect.blocked": "Ta przeglądarka zablokowała kartę.",
  "member.connect.openSignIn": "Otwórz logowanie do {title}",
  "group.say": "Napisz coś do {names}.",
  "group.teammate": "Członek zespołu",
  "group.answerFrom": "odpowiedź od {name}",
  "group.waiting": "Czeka na twoją odpowiedź.",
  "group.people": {
    one: "{count} osoba",
    few: "{count} osoby",
    many: "{count} osób",
    other: "{count} osoby",
  },
  "group.peopleTitle": "Osoby w tej grupie",
  "group.started": "Twórca tej grupy",
  "group.leaveLabel": "Opuść tę grupę",
  "group.leave": "Opuść",
  "group.emailLabel": "Adres e-mail tej osoby",
  "group.emailPlaceholder": "Dodaj osobę przez e-mail",
  "voiceCard.title": "Rozmowa głosowa",
  "voiceCard.savingLabel": "Zapisywanie rozmowy głosowej",
  "voiceCard.saving": "Zapisuję rozmowę i przygotowuję podsumowanie…",
  "voiceCard.unconfirmed":
    "Nie udało się potwierdzić, że ta rozmowa głosowa została zapisana.",
  "voiceCard.noSummary":
    "Transkrypcja zapisana. Nie udało się wygenerować podsumowania.",
  "voiceCard.canExpand": "Nadal możesz rozwinąć transkrypcję.",
  "voiceCard.retrySave": "Spróbuj zapisać ponownie",
  "voiceCard.retrySummary": "Spróbuj podsumować ponownie",
  "channel.stillFinishing":
    "{product} wciąż coś kończy. Wyślij to ponownie, gdy skończy.",
  // D274-chat-end
  // D285-connect-start
  "connect.title": "Podłącz swoją AI",
  "connect.purpose":
    "Wybierz to, co już masz. FreeDuet działa z każdą z tych opcji albo z żadną.",
  "home.connect":
    "Wybierz Claude, ChatGPT, Gemini, Grok, GLM albo darmowy start.",
  "connect.otherWays": "Inne sposoby podłączenia AI",
  "connect.tilesLabel": "Sposoby podłączenia",
  "connect.youChose": "Wybrano",
  "connect.on": "Włączone",
  "connect.readOnly":
    "Tutaj widzisz stan. Podłączenia dokonuje administrator na komputerze, na którym działa FreeDuet.",
  "connect.engineLink":
    "Wszystkie silniki i kolejność każdego członka są na stronie Silniki.",
  "connect.openKeyPage": "Otwórz stronę kluczy {name}",
  "connect.planTerms":
    "Niektórzy dostawcy mogą zabraniać używania planu w aplikacjach firm trzecich: decyzja należy do ciebie. Klucz API albo darmowy model to omija.",
  "connect.tag.plan": "Plan",
  "connect.tag.key": "Klucz",
  "connect.tag.free": "Za darmo",
  "connect.tag.try": "Próba",
  "connect.count.clicks": "{n} kliknięć",
  "connect.count.clicksPaste": "{n} kliknięć + 1 wklejenie",
  "connect.count.clicksTerminal": "{n} kliknięć + terminal",
  "connect.count.one": "1 kliknięcie",
  "connect.count.soon": "Jeszcze niedostępne",
  "connect.count.elsewhere": "Na stronie Silniki",
  "connect.claude.line": "Użyj swojego planu Claude.",
  "connect.claude.s1":
    "Skopiuj polecenie i uruchom je w terminalu na komputerze, na którym działa FreeDuet.",
  "connect.claude.s2":
    "Zaloguj się na stronie Claude. FreeDuet nigdy nie widzi twojego hasła.",
  "connect.claude.s3": "Naciśnij Sprawdź ponownie.",
  "connect.claude.note":
    "Logowanie zostaje na twoim komputerze, przechowywane przez program Claude. FreeDuet go nie czyta.",
  "connect.claude.connected": "Claude jest połączony.",
  "connect.chatgpt.line": "Użyj swojego planu ChatGPT.",
  "connect.chatgpt.note":
    "Silnik ChatGPT, który potrafi uruchomić członka zespołu, jeszcze nie powstał, więc nie ma się gdzie logować i nic nie jest zapisywane. Klucz API OpenAI to co innego: działa jako płatna karta z miesięcznym limitem na stronie Silniki. Na razie wybierz inny kafelek.",
  "connect.chatgpt.soon": "ChatGPT nie jest jeszcze dostępny.",
  "connect.gemini.line": "Użyj klucza z Google AI Studio.",
  "connect.gemini.s1": "Otwórz Google AI Studio i utwórz klucz.",
  "connect.gemini.s2":
    "Wklej klucz i naciśnij Zapisz. Zostaje na twoim komputerze i nigdy więcej nie jest pokazywany.",
  "connect.gemini.s3": "Naciśnij Testuj.",
  "connect.gemini.note":
    "Gemini odpowiada lekkim asystentom. Członek zespołu używa go tylko wtedy, gdy zaznaczysz go na stronie Silniki.",
  "connect.grok.line": "Użyj klucza xAI.",
  "connect.grok.note":
    "Klucz Grok jest płatny. Jego karta jest na stronie Silniki i jest wyłączona, dopóki jej nie włączysz; zatrzymuje się na miesięcznym limicie, który ustawisz.",
  "connect.grok.soon":
    "Grok to płatna karta na stronie Silniki. Wpisz tam klucz i ustaw miesięczny limit: tura zatrzymuje się, gdy limit zostanie osiągnięty, a dzienny limit to jedna dziesiąta miesięcznego. Jest zbudowany, ale jeszcze nie był uruchamiany na żywo.",
  "connect.glm.line": "Użyj klucza Z.ai.",
  "connect.glm.s1":
    "Utwórz klucz w ogólnym API Z.ai. Coding Plan nie jest używany.",
  "connect.glm.s2": "Wklej klucz i naciśnij Zapisz. Zapis od razu go testuje.",
  "connect.glm.note":
    "Używane są tu tylko darmowe modele flash Z.ai. Coding Plan Z.ai wolno stosować tylko w wymienionych przez niego narzędziach, dlatego ta strona nigdy go nie oferuje.",
  "connect.free.name": "Nie mam nic: zacznij za darmo",
  "connect.free.line": "Ollama na tym komputerze albo darmowe modele.",
  "connect.free.note": "Nic płatnego nie włącza się samo.",
  "connect.free.members":
    "Darmowy model w chmurze odpowiada lekkim asystentom. Członek zespołu używa go tylko wtedy, gdy zaznaczysz go na stronie Silniki.",
  "connect.free.noCards": "Usługa silników jeszcze nie wymienia tych silników.",
  "connect.free.ollamaOn":
    "Ollama jest włączona. Zespół może odpowiadać z tego komputera.",
  "connect.free.looking": "Szukam Ollamy na tym komputerze…",
  "connect.free.found": "FreeDuet znalazł Ollamę na tym komputerze.",
  "connect.free.useOllama": "Użyj Ollamy na tym komputerze",
  "connect.free.noModel":
    "Ollama działa, ale nie ma jeszcze żadnego modelu. Uruchom w terminalu ollama pull z nazwą modelu, a potem naciśnij Szukaj ponownie.",
  "connect.free.missing": "Nie znaleziono Ollamy na tym komputerze.",
  "connect.free.installOllama": "Zainstaluj Ollamę",
  "connect.free.lookAgain": "Szukaj ponownie",
  "connect.free.openRouter": "Albo otwórz OpenRouter i utwórz darmowy klucz",
  "connect.look.name": "Najpierw się rozejrzyj",
  "connect.look.line": "Zobacz zespół przy pracy. Nic nie jest wysyłane.",
  "connect.look.note":
    "Tryb próbny z gotowymi odpowiedziami to osobny krok. Nie jest jeszcze częścią tej strony.",
  "connect.look.soon":
    "Najpierw się rozejrzyj pojawi się później. Jeszcze tego nie zbudowano.",
  // D285-connect-end
  // D286-engines-begin
  "engines.page.cardsTitle": "Silniki",
  "engines.page.on": "Włączony",
  "engines.page.off": "Wyłączony",
  "engines.page.needsKey": "Potrzebuje klucza",
  "engines.page.unavailable": "Niedostępny",
  "engines.page.turnOn": "Włącz",
  "engines.page.turnOff": "Wyłącz",
  "engines.page.details": "Szczegóły",
  "engines.page.usageToday": "{count} dziś",
  "engines.page.noUsage": "Dziś nic",
  "engines.page.paidWhy":
    "Płatne środki. Na razie wyłączone: FreeDuet nie umie jeszcze zatrzymać płatnego silnika na miesięcznym limicie, który ustawiasz, więc nigdy go nie uruchamia.",
  "engines.page.orderTitle": "Kolejność silników dla każdego członka",
  "engines.page.orderNote":
    "Przeciągnij znacznik, by zmienić kolejność, potem naciśnij Zapisz kolejność. Nietypowa kolejność prosi o Twoje potwierdzenie.",
  "engines.page.col.first": "1.",
  "engines.page.col.second": "2.",
  "engines.page.col.third": "3.",
  "engines.page.moreTitle": "Użycie i stany",
  "connect.chat.title": "Połącz swoje AI",
  "connect.chat.body":
    "FreeDuet potrzebuje AI, by odpowiadać. Wybierz jedno: każde jest o jedno kliknięcie stąd.",
  "connect.chat.choices": "Sposoby połączenia AI",
  "engines.providers.blurb.xai": "Grok na Twoich środkach xAI.",
  "engines.providers.blurb.kimi-api": "Kimi na Twoich środkach Moonshot.",
  "engines.providers.blurb.mistral-api":
    "Mistral 5 na Twoich środkach Mistral.",
  "engines.providers.blurb.openai-api": "API OpenAI na Twoich środkach.",
  "engines.providers.blurb.zai-paid": "Płatne modele Z.ai na Twoich środkach.",
  "engines.providers.blurb.google-paid":
    "Gemini w projekcie Google z rozliczeniami.",
  // D287-paid-card
  "engines.paid.spends":
    "Ta karta wydaje Twoje własne pieniądze u dostawcy {provider}. FreeDuet zatrzymuje się, gdy osiągnie miesięczny limit, który wpiszesz.",
  "engines.paid.key": "Klucz API",
  "engines.paid.keyKept":
    "Klucz jest już zapisany. Wklej nowy tylko po to, żeby go zastąpić.",
  "engines.paid.cap": "Limit miesięczny ({currency})",
  "engines.paid.capHint":
    "Wymagane, bez wartości domyślnej. Obejmuje wszystkie Twoje płatne silniki razem. FreeDuet pilnuje też limitu dziennego równego jednej dziesiątej. Przy kilku zadaniach naraz limit może zostać przekroczony najwyżej o koszt jednego żądania na każde działające zadanie.",
  "engines.paid.model": "Model",
  "engines.paid.modelChoose": "Wybierz model",
  "engines.paid.prices":
    "Ceny odczytane ze strony dostawcy dnia {date}. Model bez ceny nigdy się nie uruchamia.",
  "engines.paid.members": "Członkowie, którzy mogą go używać",
  "engines.paid.membersNone":
    "Nikt nie jest zaznaczony. Używają go tylko lekcy asystenci, po silnikach darmowych.",
  "engines.paid.save": "Zapisz i sprawdź",
  "engines.paid.saved": "Zapisano. Działa od następnej wiadomości.",
  "engines.paid.summary":
    "Limit: {month} {currency} miesięcznie i {day} {currency} dziennie, dla wszystkich Twoich płatnych silników razem.",
  "engines.paid.spent": "Wydano: {month} w tym miesiącu, {today} dzisiaj.",
  "engines.paid.heldDaily":
    "Zatrzymany na dziś: osiągnięto limit dzienny. Znów działa od {until}.",
  "engines.paid.heldMonthly":
    "Zatrzymany na ten miesiąc: osiągnięto limit miesięczny. Znów działa od {until}.",
  "engines.paid.heldUnknown":
    "Zatrzymany: FreeDuet nie wie, ile kosztowała tura, więc nie może dotrzymać Twojego limitu. Znów działa, gdy zmieni się miesiąc.",
  "engines.paid.switchedOff": "Wyłączony. Nie może już działać.",
  "engines.paid.change": "Zmień limit lub model",
  "engines.page.noPriceWhy":
    "Płatne środki. Wyłączony: FreeDuet nie mógł odczytać strony z cennikiem tego dostawcy, więc nie umie policzyć kosztu tury i go nie uruchamia.",
  "engines.providers.users.noPrice":
    "Wyłączony, dopóki FreeDuet nie ma cen tego dostawcy.",
  "engines.providers.refusal.cap_first":
    "Najpierw wpisz limit miesięczny. Nie ma wartości domyślnej i nic nie zapisano.",
  "engines.providers.refusal.cap_shape":
    "Limit miesięczny musi być liczbą większą od 0 z najwyżej dwoma miejscami po przecinku. Nic nie zapisano.",
  "engines.providers.refusal.model_no_price":
    "FreeDuet nie ma ceny tego modelu, więc nie umie policzyć, ile kosztuje. Wybierz model z listy. Nic nie zapisano.",
  "engines.providers.refusal.paid_not_ready":
    "FreeDuet nie mógł utrzymać tego silnika w Twoim limicie, więc go nie zapisał. Nic nie zmieniono.",
  "engines.providers.refusal.no_price":
    "FreeDuet nie mógł odczytać strony z cennikiem tego dostawcy, więc go nie uruchamia. Nic nie zmieniono.",
  "engines.providers.refusal.paid_card":
    "Ta karta wydaje Twoje pieniądze: użyj jej przycisku Zapisz z limitem miesięcznym. Nic nie zmieniono.",
  // D287-review
  "engines.paid.shared":
    "Twoje płatne silniki dzielą JEDEN limit miesięczny. Obowiązuje teraz: {cap} {currency} miesięcznie.",
  "engines.paid.replace":
    "Zastąp wspólny limit {old} {currency} kwotą {new} {currency}.",
  "engines.paid.clear":
    "Przeczytałem, dlaczego się zatrzymał: uruchom ponownie",
  "engines.paid.cleared":
    "Uruchomiono ponownie. Tury, które nie podały swojego kosztu, nie są liczone: sprawdź stronę użycia u dostawcy.",
  "engines.providers.refusal.cap_replace":
    "Twoje płatne silniki dzielą jeden limit miesięczny, a ten zapis by go zmienił. Zaznacz pole, aby go zastąpić. Nic nie zapisano.",
  // D379: sekcja Wersja na stronie konfiguracji.
  "updates.title": "Wersja",
  "updates.lead":
    "FreeDuet szuka nowszej wersji tylko wtedy, gdy naciśniesz przycisk. Niczego nie aktualizuje.",
  "updates.check": "Sprawdź aktualizacje",
  "updates.checking": "Sprawdzanie…",
  "updates.same": "Masz najnowszą wersję ({version}).",
  "updates.newer": "Jest nowsza wersja: {latest} (masz {current}).",
  "updates.unknown":
    "Najnowsza wersja to {latest}. Ta kopia nie mówi, jaka wersja to jest.",
  "updates.command":
    "Aby zaktualizować, skopiuj to polecenie i uruchom je w terminalu na komputerze, na którym działa FreeDuet. Najpierw zatrzymaj wszystko, co samo uruchamia FreeDuet ponownie.",
  "updates.failed": "Sprawdzenie nie powiodło się. Spróbuj ponownie.",
  "updates.reason.offline":
    "Z tego komputera nie mogę połączyć się z GitHubem. Spróbuj później.",
  "updates.reason.github_error":
    "GitHub nie odpowiedział tak, jak trzeba. Spróbuj później.",
  "updates.reason.bad_answer":
    "Odpowiedź GitHuba nie wskazuje wersji, którą zna FreeDuet. Nic nie zostało zmienione.",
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
  "preview.open": "Otwórz podgląd",
  "preview.back": "Wróć do czatu",
  "preview.title": "Podgląd: {name}",
  "preview.reload": "Wczytaj ponownie",
  "preview.width": "Szerokość strony",
  "preview.phone": "Telefon (390 px)",
  "preview.notPage":
    "Ten adres pokazuje tylko strony internetowe (.html). Inne pliki otworzysz z czatu.",
  "preview.notPaired":
    "Ta przeglądarka nie jest sparowana z komputerem, na którym działa FreeDuet, więc nie może pokazać tej strony. Najpierw ją sparuj: przewodnik wyjaśnia, jak to zrobić.",
  "preview.phoneNotSet":
    "Dostęp z telefonu nie jest skonfigurowany, więc nie ma adresu, który telefon mógłby otworzyć. Przewodnik wyjaśnia, jak go skonfigurować.",
  "preview.phoneScan":
    "Zeskanuj ten kod sparowanym już telefonem, aby otworzyć ten podgląd.",
  "preview.qrLabel": "Kod QR z adresem tego podglądu",
  "preview.guide": "Przeczytaj przewodnik po telefonie",
  "preview.mark": "Zaznacz problem",
  "preview.markStop": "Zakończ zaznaczanie",
  "preview.markHelp":
    "Kliknij miejsce, które jest źle. W tym trybie kliknięcie tylko zaznacza, a strona zaczyna się od początku.",
  "preview.chosen": "Co zostanie dołączone do wiadomości",
  "preview.item.element": "Element",
  "preview.item.part": "Nazwa na stronie",
  "preview.item.text": "Tekst",
  "preview.item.noText": "Brak widocznego tekstu",
  "preview.item.path": "Miejsce na stronie",
  "preview.item.box": "Rozmiar i położenie",
  "preview.boxValue":
    "{width} × {height} w punkcie {x}, {y}, w oknie {frameWidth} × {frameHeight}",
  "preview.attachedAs":
    "Te dane zostaną wysłane jako załączony plik, oznaczony jako pochodzący ze strony, a nie od Ciebie.",
  "preview.noPicture":
    "Na razie nie jest dołączany żaden obraz. Możesz dodać własny zrzut ekranu w czacie.",
  "preview.words": "Co jest nie tak?",
  "preview.send": "Wyślij do: {name}",
  "preview.sending": "Wysyłanie…",
  "preview.sendError":
    "Nie udało się wysłać. Twój tekst nadal tu jest: spróbuj ponownie.",
  "preview.notSent":
    "Wiadomość z podglądu nie została wysłana: członek zespołu jest nadal zajęty. Twoje słowa zostaną na stronie podglądu; zaznacz element jeszcze raz, aby je zobaczyć.",
  // D414-preview-page-end
  // D435-learning-switch
  "learningSwitch.title": "Nauka na błędach",
  "learningSwitch.off": "Wyłączone",
  "learningSwitch.propose": "Tylko propozycje",
  "learningSwitch.apply": "Stosuj samo",
  "learningSwitch.offHelp":
    "Asystenci niczego nie notują i żadna lekcja nie jest proponowana. Zatwierdzone lekcje i umiejętności nadal działają; te zastosowane samoczynnie są wstrzymane. Żadna nowa umiejętność nie jest proponowana ani sprawdzana.",
  "learningSwitch.proposeHelp":
    "Gdy ten sam rodzaj błędu wraca w 3 różne dni, Iris proponuje lekcję. Działa dopiero po Twoim zatwierdzeniu. Iris proponuje też umiejętności na podstawie Twoich notatek; każda czeka na Twoją zgodę.",
  "learningSwitch.applyHelp":
    "Lekcja z błędu widzianego w 3 różne dni działa bez Twojego zatwierdzenia, najwyżej {cap} dziennie. Poniżej możesz wyłączyć każdą osobno. To nigdy nie zatwierdza wyuczonej umiejętności: każda czeka na Ciebie.",
  "learningSwitch.atTheComputer":
    "Możesz to zmienić tylko na komputerze, na którym działa FreeDuet.",
  "learningSwitch.cannotApply":
    "„Stosuj samo” nie jest tu dostępne: ta instalacja nie potrafi odróżnić Cię od komputera asystenta.",
  "learningSwitch.dialogTitle": "Stosowanie lekcji bez zatwierdzania",
  "learningSwitch.warningAria": "Ostrzeżenie",
  "learningSwitch.warning":
    "Notatki o błędach pisze model, on też je grupuje i układa lekcję. Mogła na nie wpłynąć strona, e-mail albo plik, który przeczytał asystent.",
  "learningSwitch.warningUnread":
    "Nikt nie sprawdza lekcji, zanim zacznie działać.",
  "learningSwitch.warningAccess":
    "Lekcja nie zmienia żadnych uprawnień ani zatwierdzeń. Może jednak wpływać na to, co asystent robi w ramach tego, co już mu wolno, także przy Full access (działanie bez pytania).",
  "learningSwitch.warningStays":
    "Przestają działać, gdy tylko wyjdziesz z trybu „Stosuj samo”, i wracają po ponownym włączeniu.",
  "learningSwitch.warningWhere":
    "Działają tylko wtedy, gdy samodzielnie rozmawiasz z asystentem, tutaj lub zdalnie, oraz w pracy przekazanej od razu w tej rozmowie. Nie w czatach grupowych, przekazanych odpowiedziach, pracy, którą asystent prowadzi sam lub po zatwierdzeniu, rutynach, wyzwalaczach, check-inach ani komunikatorach.",
  "learningSwitch.warningEveryone":
    "Przy większej liczbie użytkowników działają w rozmowach wszystkich.",
  "learningSwitch.understood":
    "Rozumiem, że lekcje zaczną działać, zanim ktokolwiek je przeczyta.",
  "learningSwitch.confirm": "Włącz",
  "learningSwitch.appliedTitle": "Zastosowane samoczynnie",
  "learningSwitch.seen":
    "Błąd widziany w {days} różne dni. Zastosowano {date}.",
  "learningSwitch.switchOff": "Wyłącz",
  "learningSwitch.switchOffAria": "Wyłącz lekcję {code}",
  "learningSwitch.withdrawn":
    "Lekcja {code} jest wyłączona. Czekająca na nią zmiana ({change}) też została wycofana: nie ma już nic do zatwierdzenia.",
  "learningSwitch.loadError": "Nie udało się odczytać tego ustawienia.",
  "learningSwitch.saveError": "Nie udało się zapisać zmiany.",
  "learningSwitch.paused":
    "Wstrzymana: nie działa, dopóki nie jest tu wybrane „Stosuj samo”. Zacznie znowu działać po ponownym włączeniu.",
  "learningSwitch.unreachable":
    "FreeDuet nie może połączyć się z usługą, która przechowuje to ustawienie. Uruchom FreeDuet ponownie skryptem startowym (scripts/start.sh, a w Windows programem uruchamiającym) i odśwież stronę.",
  // D435-learning-switch-end
  // D451-learned-skills
  "learnedSkills.title": "Wyuczone skille",
  "learnedSkills.description":
    "Skille powstałe z twoich notatek. Nic nie działa, dopóki tego nie zatwierdzisz.",
  "learnedSkills.empty":
    "Nie ma jeszcze wyuczonych umiejętności. Iris proponuje ją, gdy pięć Twoich notatek dotyczy tego samego rodzaju pracy.",
  "learnedSkills.loadError":
    "FreeDuet nie mógł wczytać wyuczonych skilli. Odśwież stronę.",
  "learnedSkills.setting":
    "Pozwól mi zatwierdzić skill, który nie przeszedł kontroli",
  "learnedSkills.warningLead":
    "Kontrola powiedziała nie, a ty i tak możesz powiedzieć tak.",
  "learnedSkills.warningAria": "Uwaga",
  "learnedSkills.warningWrong":
    "Skill, który nie przeszedł, może mieć kroki, których twoje notatki nie potwierdzają albo którym przeczą.",
  "learnedSkills.warningRead":
    "Przeczytaj każdy krok i każdy cytat, zanim zatwierdzisz.",
  "learnedSkills.warningAccess":
    "Nie daje nowych narzędzi ani uprawnień; o co teraz jesteś pytany, o to nadal będziesz pytany.",
  "learnedSkills.understood": "Rozumiem",
  "learnedSkills.turnOn": "Włącz",
  "learnedSkills.atTheComputer":
    "To można zmienić tylko na komputerze, na którym działa FreeDuet.",
  "learnedSkills.cannotActivate":
    "Ta instalacja nie potrafi odróżnić cię od komputera członka zespołu, więc nic nie można tu aktywować.",
  "learnedSkills.needsSetting":
    "Ten skill nie przeszedł kontroli. Aby go zatwierdzić, najpierw włącz „Pozwól mi zatwierdzić skill, który nie przeszedł kontroli”.",
  "learnedSkills.forMember": "Dla: {name}",
  "learnedSkills.forTeam": "Dla całego zespołu",
  "learnedSkills.statusWaiting": "Czeka na twoją odpowiedź",
  "learnedSkills.statusWaitingRevision":
    "Włączony, a nowa wersja czeka na twoją odpowiedź",
  "learnedSkills.statusOn": "Włączony",
  "learnedSkills.statusOff": "Wyłączony",
  "learnedSkills.statusClosed": "Niezatwierdzony",
  "learnedSkills.oldText": "Zatwierdzony tekst",
  "learnedSkills.newText": "Nowy tekst",
  "learnedSkills.whenToUse": "Kiedy używać:",
  "learnedSkills.ifFails": "Gdy któryś krok się nie uda:",
  "learnedSkills.noQuote":
    "Żaden dokładny cytat z notatki nie potwierdza tego kroku.",
  "learnedSkills.evidenceGone":
    "Notatka, która była dowodem, nie jest już dostępna.",
  "learnedSkills.labelGrounded": "Cytat potwierdza krok",
  "learnedSkills.labelHallucinated": "Cytat nie potwierdza kroku",
  "learnedSkills.labelContradicted": "Notatki mówią co innego",
  "learnedSkills.checkedBy": "Sprawdził: {engine}",
  "learnedSkills.share":
    "Potwierdzone kroki: {grounded} z {total} ({percent}%)",
  "learnedSkills.score": "Ocena: {score}",
  "learnedSkills.scores": "Ocena: {score}. Wcześniej: {previous}",
  "learnedSkills.reasonContradicted":
    "Nie przeszedł: notatki przeczą jednemu z kroków.",
  "learnedSkills.reasonNotGrounded":
    "Nie przeszedł: potwierdzonych jest mniej niż 80% kroków.",
  "learnedSkills.reasonNoHigherScore":
    "Nie przeszedł: nowy tekst nie ma wyższej oceny niż stary.",
  "learnedSkills.reasonNoAnswer":
    "Niesprawdzony: żaden model nie odpowiedział.",
  "learnedSkills.reasonBadAnswer":
    "Niesprawdzony: nie dało się odczytać odpowiedzi modelu.",
  "learnedSkills.reasonBaseChanged":
    "Niesprawdzony: zatwierdzony tekst się zmienił, więc trzeba sprawdzić jeszcze raz.",
  "learnedSkills.use":
    "Po zatwierdzeniu ci członkowie sami używają go przy pasujących zadaniach, które Iris przekazuje im w Twoim imieniu. Możesz też wybrać go przez / na czacie z nimi. Nie daje im nowych narzędzi ani uprawnień.",
  "learnedSkills.commandNote": "Wyuczona umiejętność: {title}",
  "learnedSkills.checking": "Trwa sprawdzanie. Może to potrwać kilka minut.",
  "learnedSkills.approve": "Zatwierdź",
  "learnedSkills.approveAnyway": "Zatwierdź mimo to",
  "learnedSkills.refuse": "Nie",
  "learnedSkills.recheck": "Sprawdź ponownie",
  "learnedSkills.switchOff": "Wyłącz",
  "learnedSkills.switchOn": "Włącz",
  "learnedSkills.switchOffNote":
    "Wyłączenie kończy nowe użycia. W rozmowie, w której wybrano ją przez /, członek zespołu nadal może ją przeczytać i stosować.",
  "learnedSkills.rollback": "Wróć do tej wersji",
  "learnedSkills.delete": "Usuń",
  "learnedSkills.deleteTitle": "Usunąć ten skill?",
  "learnedSkills.deleteBody":
    "„{title}” zostanie usunięty razem ze wszystkimi wersjami i ich cytatami. Tego nie da się cofnąć. Zostają: nazwa rodzaju pracy na notatkach tak posortowanych, szkic, który Iris napisała w rozmowie z tobą, z cytatami, oraz skrót rodzaju pracy z datą, aby nie proponować jej od razu ponownie. Członkowie przestają go używać. Rozmowa, w której był użyty, może nadal zawierać jego treść. W rozmowie, w której wybrano ją przez /, członek zespołu nadal może ją przeczytać i stosować.",
  "learnedSkills.history": "Inne wersje ({count})",
  "learnedSkills.version": "Wersja {number}",
  "learnedSkills.stateProposed": "Czeka",
  "learnedSkills.stateActive": "Zatwierdzona",
  "learnedSkills.stateSuperseded": "Zastąpiona",
  "learnedSkills.stateRefused": "Odrzucona przez ciebie",
  "learnedSkills.stateNotChecked": "Niesprawdzona",
  "learnedSkills.stateDidNotPass": "Nie przeszła",
  "learnedSkills.stateWithdrawn":
    "Wycofana: użyta notatka została usunięta lub zmieniona",
  "learnedSkills.errorGone": "Tego skilla już nie ma.",
  "learnedSkills.errorChanged":
    "Ten skill się zmienił. Przeczytaj go jeszcze raz.",
  "learnedSkills.errorStale":
    "Zatwierdzony tekst zmienił się po sprawdzeniu tej wersji. Nic nie zostało aktywowane: trzeba sprawdzić jeszcze raz.",
  "learnedSkills.errorVerdict":
    "Kontrola tej wersji zmieniła się po tym, jak ją przeczytałeś. Nic nie zostało aktywowane: przeczytaj jeszcze raz.",
  "learnedSkills.errorTrail":
    "Nie udało się zapisać tej czynności, więc nic się nie zmieniło. Spróbuj ponownie.",
  "learnedSkills.errorSave": "Nie udało się. Spróbuj ponownie.",
  // D451-learned-skills-end
  // D506-opening-start
  "opening.label": "Co na Ciebie czeka",
  "opening.waitingNamed": "Czeka na Ciebie, {name}",
  "opening.toDecide": "do decyzji",
  "opening.first": "Pierwsza prośba: {ago}",
  "opening.more": "Zobacz wszystko w Zadaniach ({count})",
  "opening.review": "Sprawdź",
  "opening.reviewNamed": "Sprawdź: {title}",
  "opening.answerButton": "Odpowiedz",
  "opening.back": "Wstecz",
  "opening.toChat": "Otwórz rozmowę",
  "opening.setting.title": "Gdy otwierasz czat",
  "opening.setting.description":
    "Jeśli coś czeka na Twoją zgodę, czat może pokazać to najpierw, w dużym rozmiarze. Wybór zostaje w tej przeglądarce.",
  "opening.setting.lake": "Z jeziorem",
  "opening.setting.plain": "Prosty",
  "opening.setting.off": "Rozmowa",
  "opening.answer.title": "E-maile, płatności i inne działania",
  "opening.answer.reviewHint":
    "Czytasz każdą prośbę, zanim na nią pozwolisz. Od razu można pozwolić tylko na porządkowanie poczty.",
  "opening.answer.directHint":
    "„Zezwól raz” jest już na pierwszym ekranie, także dla odpowiedzi na e-maile. Nowe e-maile oraz to, o co pytamy za każdym razem, i tak najpierw się otwierają. Tego, co zostało wysłane, nie da się cofnąć.",
  "opening.answer.review": "Najpierw czytam",
  "opening.answer.direct": "Zezwalam od razu",
  // D506-opening-end
};
