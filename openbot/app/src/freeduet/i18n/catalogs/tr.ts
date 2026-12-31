import type { Catalog } from "../translate";
import type { EN } from "./en";

/*
 * Turkish (D181, stage 2): natural and short, with "sen" (informal), the address the site's Turkish page and the
 * Turkish approval cards use. The words are the ones those already use: "onay" (approval), "devir" (hand-off),
 * "rutin" (routine), "motor" (engine), "posta" (mail), "üye" (member), and "Full access" kept as it is. A Bot is
 * "asistan", the site's word for the assistants. A password is "parola", the cards' word (the site says "şifre").
 * The approval cards (openbot/shared/approval-text-tr.ts) still say "Bot", so "Bot" and "asistan" should be made
 * to agree. A Turkish noun after a number stays singular, so the `one` and `other` forms of a plural are the same
 * text. Not yet checked by a person who reads Turkish.
 */
export const tr: Catalog<typeof EN> = {
  "sign.title": "Giriş yap: {product}",
  "sign.mascot.alt": "Iris, {product} maskotu",
  "sign.continueWith": "{provider} ile devam et",
  "sign.opening": "{provider} açılıyor…",
  "sign.openError": "{provider} girişi açılamadı. Tekrar dene.",
  "sign.ssoRequired": "Kuruluşun, şirket hesabınla giriş yapmanı istiyor.",
  "sign.pairLead":
    "Bu tarayıcı henüz {product} ile eşleştirilmedi. Uygulamanın çalıştığı bilgisayarda",
  "sign.pairTail":
    " komutunu çalıştır: {product} burada açılır, hemen kullanıma hazır olur.",
  "sign.notSetUp": "Giriş henüz ayarlanmadı. Önce bir yönetici ayarlamalı.",
  "sign.or": "veya",
  "sign.emailPlaceholder": "sen@sirket.com",
  "sign.openingCompany": "Açılıyor…",
  "sign.continueCompany": "Şirket hesabınla devam et",
  "sign.adminSignIn": "Yönetici girişi",
  "sign.noCompany": "Bu adres için şirket girişi ayarlanmamış.",
  "shell.menu": "Menü",
  "shell.everything": "Her şey",
  "shell.everythingLine": "Her kanaldaki tüm sohbet bağlamı",
  "shell.channelsError": "Kanalların yüklenemedi. Sayfayı yenile.",
  "shell.channels": "Kanallar",
  "shell.newChannel": "Yeni kanal",
  "shell.archived": "Arşivlenmiş",
  "shell.archivedChannels": "Arşivlenmiş kanallar",
  "shell.unarchive": "Arşivden çıkar",
  "shell.unarchiveNamed": "{name} arşivden çıkar",
  "shell.earlier": "Daha önceki konuşmalar",
  "shell.newConversation": "Yeni konuşma",
  "shell.newConversationKept":
    "{name} ile önceki konuşman, ilk mesajını gönderdiğinde Arşivlenmiş bölümüne geçer; hâlâ açıp okuyabilirsin. {name} hatırladığı her şeyi saklar: hiçbir şey silinmez.",
  "shell.newConversationWorking":
    "{name} önceki konuşmada hâlâ çalışıyor ve işini orada bitirir. Hiçbir şey iptal edilmez. Burada ilk mesajını gönderdiğinde o konuşma Arşivlenmiş bölümüne geçer.",
  "shell.manage": "Yönet",
  "shell.signOut": "Çıkış yap",
  "nav.bots": "Asistanlar",
  "nav.connections": "Bağlantılar",
  "nav.capabilities": "Yetenekler",
  "nav.routines": "Rutinler",
  "nav.approvalRules": "Onay kuralları",
  "nav.admin": "Yönetici",
  "nav.dashboard": "Gösterge paneli",
  "nav.settings": "Ayarlar",
  "tab.main": "Ana",
  "tab.chat": "Sohbet",
  "tab.tasks": "Görevler",
  "tab.make": "Oluştur",
  "tab.waiting": "{tab}, {badge} bekliyor",
  "header.chat": "{product} sohbeti",
  "header.settings": "Ayarların",
  "header.back": "Geri",
  "header.more": "Daha fazla",
  "composer.ask": "Her şeyi sor",
  "composer.message": "Mesaj",
  "composer.queue": "Mesajı sıraya al",
  "composer.send": "Mesajı gönder",
  "composer.stop": "Asistanı durdur",
  "composer.showCall": "Sesli aramayı göster",
  "composer.startCall": "Sesli aramayı başlat",
  "composer.callBot": "Bu asistanı ara",
  "composer.callUnsupported":
    "Sesli aramalar için mikrofon ve güvenli (HTTPS) bir bağlantı gerekir",
  "composer.speak": "Sesle mesaj yaz",
  "composer.dictateTitle": "Yapman gereken her şeyi söyle",
  "composer.attach": "Dosya ekle",
  "composer.moreUnavailable": "Diğer mesaj seçenekleri kullanılamıyor",
  "composer.messageNamed": "{name} için mesaj",
  "chat.botsError": "Asistanların yüklenemedi. Sayfayı yenile.",
  "chat.noBots": "Henüz asistan yok.",
  "chat.conversationError": "Konuşman yüklenemedi. Sayfayı yenile.",
  "chat.stillStarting": "Konuşma hâlâ başlıyor. Birazdan tekrar dene.",
  "chat.startError": "Konuşma başlatılamadı. Tekrar dene.",
  "attention.questions": { one: "{count} soru", other: "{count} soru" },
  "attention.approvals": { one: "{count} onay", other: "{count} onay" },
  "attention.handoffs": {
    one: "{count} takılı kalmış devir",
    other: "{count} takılı kalmış devir",
  },
  "attention.unread": {
    one: "{count} okunmamış konuşma",
    other: "{count} okunmamış konuşma",
  },
  "attention.needYou": {
    one: "{count} şey senin ilgini bekliyor",
    other: "{count} şey senin ilgini bekliyor",
  },
  "attention.open": "{summary}. Bunlarla ilgilenmek için Asistanlar'ı aç.",
  "attention.unreadMessages": "Okunmamış mesajlar",
  "bots.new": "Yeni asistan",
  "bots.purpose":
    "Senin asistanların ve seninle paylaşılanlar. Her birinin ne yaptığına ve senden ne istediğine bak.",
  "bots.loadError": "Asistanların yüklenemedi. Sayfayı yenile.",
  "bots.needsYou": "Senin ilgini bekliyor",
  "bots.pinned": "Sabitlenmiş",
  "bots.yours": "Sana ait",
  "bots.shared": "Seninle paylaşılan",
  "bots.allPinned": "Tüm asistanların yukarıda sabitli.",
  "bots.allNeedYou": "Tüm asistanların “Senin ilgini bekliyor” bölümünde.",
  "bots.none":
    "Henüz hiç asistanın yok. “Yeni asistan” düğmesiyle bir tane oluştur.",
  "bots.nobodyShared": "Henüz kimse seninle bir asistan paylaşmadı.",
  "bots.hide": "Gizle",
  "bots.show": "Göster",
  "bots.hidden": "Gizli",
  "bots.hiddenDescription": {
    one: "Gizlediğin {count} asistan. Yalnızca listen değişir.",
    other: "Gizlediğin {count} asistan. Yalnızca listen değişir.",
  },
  "bots.paused": "Duraklatıldı",
  "bots.message": "Yaz",
  "bots.wroteIn": {
    one: "{name}, okumadığın {count} konuşmada yazdı.",
    other: "{name}, okumadığın {count} konuşmada yazdı.",
  },
  "bots.readNewest": "En yenisini oku",
  "bots.resuming": "Devam ettiriliyor…",
  "bots.pausedResume": "Duraklatıldı. Devam ettir",
  "botPage.purpose": "Bu asistanın senin için ne yaptığı ve nasıl kurulduğu.",
  "botPage.fallbackTitle": "Asistan",
  "botPage.openError": "Bu asistan açılamadı. Seninle paylaşılmamış olabilir.",
  "profile.forYou": "Senin için",
  "profile.settingsError": "Bu asistanın ayarları yüklenemedi. Sayfayı yenile.",
  "profile.active": "Etkin",
  "profile.pausedDescription":
    "Duraklatıldı. Yeniden açana kadar senin için hiçbir şey çalışmaz.",
  "profile.activeDescription":
    "Senin için rutinlerini, sorumluluklarını, devirlerini ve takiplerini yürütür.",
  "profile.notifications": "Bildirimler",
  "profile.notifyDescription":
    "{level}. Kenar çubuğundaki rozetler her zaman görünür.",
  "profile.notify.all": "Her şey",
  "profile.notify.needsInput": "Yalnızca bana ihtiyacı olduğunda",
  "profile.notify.none": "Hiçbiri (yalnızca rozetler)",
  "profile.browserNotifications": "Tarayıcı bildirimleri",
  "profile.browserOff":
    "Bu tarayıcıda kapalı. Bir asistan senden bir şey istediğinde haber almak için aç.",
  "profile.turnOn": "Aç",
  "profile.startConversation": "Bir konuşma başlat.",
  "stalled.what": "{name} bitirmedi: {task}",
  "stalled.why": "Neden: {reason}.",
  "stalled.retryError": "Tekrar denenemedi. Zaten çalışıyor olabilir.",
  "stalled.dismissError": "Kapatılamadı. Zaten çalışıyor olabilir.",
  "stalled.dismissing": "Kapatılıyor…",
  "stalled.dismissed": "Kapatıldı",
  "stalled.dismiss": "Kapat",
  "stalled.retrying": "Tekrar deneniyor…",
  "stalled.queued": "Yeniden sıraya alındı",
  "stalled.retry": "Tekrar dene",
  "stalled.open": "Konuşmayı aç",
  "dash.title": "Gösterge paneli",
  "dash.notAvailable": "Henüz kullanılamıyor",
  "dash.tokensNotCounted": "Bugün henüz sayılan bir tur yok.",
  "dash.countsUnavailable": "Token sayıları şu an kullanılamıyor.",
  "dash.enginesLink": "Motorları yönet",
  "dash.teamLink": "Tüm üyeler",
  "dash.waitingForYou": "Seni bekliyor",
  "dash.available": "Kullanılabilir",
  "dash.loading": "Ekibin yükleniyor…",
  "dash.nothingWaits": "Seni bekleyen bir şey yok.",
  "dash.thingsWait": {
    one: "{count} şey seni bekliyor.",
    other: "{count} şey seni bekliyor.",
  },
  "dash.partialCount": "{turns} denemenin {reported} tanesi bir sayı bildirdi",
  "dash.inputPlusOutput": "Giriş ve çıkış, her motorun bildirdiği gibi",
  "dash.nothingSaved": "Bugün henüz hiçbir şey ücretsiz bir motordan geçmedi",
  "dash.firstFor": {
    one: "{count} üye için ilk",
    other: "{count} üye için ilk",
  },
  "dash.members": { one: "{count} üye", other: "{count} üye" },
  "dash.indicators": "Göstergeler",
  "dash.tokensToday": "Bugünkü token sayısı",
  "dash.savedToday": "Bugün ücretsiz motorlarla tasarruf edilen",
  "dash.waitingSub": "Sorular, onaylar ve takılı kalmış devirler",
  "dash.nextRoutine": "Sonraki rutin",
  "dash.noRoutine": "Planlanmış bir rutin yok.",
  "dash.team": "Ekip",
  "dash.engines": "Motorlar",
  "dash.noEngine": "Henüz kurulu bir motor yok.",
  "dash.perMemberAria": "Üye başına token",
  "dash.perMember": "Üye başına token, bugün",
  "dash.foot":
    "Sayılar her motorun bildirdiği değerlerdir ve UTC günlerine göre hesaplanır. Son etkinlik günlüğü ve plan limiti göstergesi henüz kullanılamıyor.",
  "voice.heardNothing":
    "Hiçbir şey duymadım. Tekrar denemek için mikrofona dokun ya da yaz.",
  "voice.tapWhenDone": "Bittiğinde mikrofona dokun",
  "voice.discard": "Vazgeç",
  "voice.start": "Dikteyi başlat",
  "voice.stopAndSend": "Dikteyi durdur ve gönder",
  "voice.typeInstead": "Bunun yerine yaz",
  "voice.retry": "Tekrar dene",
  "voice.recordAgain": "Yeniden kaydet",
  "voice.writing": "Söylediklerini yazıyorum…",
  "voice.listeningStop": "Dinliyorum… duraksadığında duracağım",
  "voice.listening": "Dinliyorum, konuşmaya başlayabilirsin",
  "voice.permission": "Mikrofon izni bekleniyor…",
  "voice.widget.unavailable": "Arama kullanılamıyor",
  "voice.widget.connecting": "Bağlanıyor…",
  "voice.widget.speaking": "{name} konuşuyor",
  "voice.widget.working": "İsteğin üzerinde çalışıyor",
  "voice.widget.muted": "Mikrofonun sessize alındı",
  "voice.widget.listening": "Seni dinliyor",
  "voice.widget.ready": "Sen hazır olunca ben de hazırım",
  "voice.widget.label": "{name} ile sesli arama",
  "voice.widget.duration": "Arama süresi",
  "voice.widget.expand": "Sesli aramayı genişlet",
  "voice.widget.expandTitle": "Aramayı genişlet",
  "voice.widget.end": "Sesli aramayı bitir",
  "voice.widget.endTitle": "Aramayı bitir",
  "voice.widget.returnChat": "Konuşmaya dön",
  "voice.widget.returnChatTitle": "Konuşmaya dön · arama açık kalsın",
  "voice.widget.settings": "Arama ayarları",
  "voice.widget.captions": "Canlı altyazıları göster",
  "voice.widget.captionsEmpty":
    "Hazır olduğunda konuş. Bu arama bu konuşmanın bir parçasıdır.",
  "voice.widget.you": "Sen",
  "voice.widget.youMuted": "Sen · mikrofon sessizde",
  "voice.widget.youNamed": "{name} (sen)",
  "voice.widget.mute": "Mikrofonunu sessize al",
  "voice.widget.unmute": "Mikrofonunu aç",
  "voice.widget.muteTitle": "Mikrofonunu sessize al · asistanı yine duyarsın",
  "voice.session.slow":
    "Aramanın bağlanması çok uzun sürdü. Mikrofon iznini kontrol et ve tekrar dene.",
  "voice.session.timeLimit":
    "Bu arama 15 dakikalık sınırına ulaştı. Yeni bir arama başlatabilirsin.",
  "voice.session.muteFailed": "Mikrofon değiştirilemedi. Lütfen tekrar ara.",
  "voice.session.lost": "Ses bağlantısı koptu.",
  "voice.session.startFailed": "Sesli arama başlatılamadı.",
  "voice.session.transcriptLimit":
    "Bu arama döküm sınırına ulaştı. Devam etmek için yeni bir arama başlat.",
  "voice.session.responseFailed":
    "Ses hizmeti yanıtını tamamlayamadı. Lütfen tekrar ara.",
  "voice.session.serviceError":
    "Ses hizmeti bir hata bildirdi. Lütfen aramayı bitir ve tekrar dene.",
  "voice.webrtc.unsupported":
    "Bu tarayıcı WebRTC sesli aramaları desteklemiyor.",
  "voice.webrtc.playback":
    "Ses oynatma engellendi. Tarayıcında sese izin ver, sonra tekrar ara.",
  "voice.webrtc.lost":
    "Ses bağlantısı koptu. Konuşman hâlâ erişilebilir. Yeniden bağlanmak için tekrar ara.",
  "voice.webrtc.micGone":
    "Mikrofon bağlantısı kesildi. Kontrol et ve tekrar ara.",
  "voice.webrtc.channelFailed":
    "Ses bağlantısı başarısız oldu. Lütfen tekrar ara.",
  "voice.webrtc.ended": "Sesli arama bitti. Tekrar arayabilirsin.",
  "voice.webrtc.unreadable":
    "Ses hizmeti okunamayan bir olay döndürdü. Lütfen tekrar ara.",
  "voice.webrtc.connectFailed": "Sesli arama bağlanamadı. Lütfen tekrar dene.",
  "voice.webrtc.invalid":
    "Ses hizmeti geçersiz bir bağlantı döndürdü. Lütfen tekrar dene.",
  "voice.webrtc.notConnected": "Sesli arama artık bağlı değil.",
  "voice.websocket.audio":
    "Bu tarayıcı arama sesini başlatamadı. Sese izin ver ve tekrar dene.",
  "voice.websocket.config": "Geçersiz ses bağlantısı yapılandırması.",
  "voice.websocket.address": "Desteklenmeyen ses hizmeti adresi.",
  "voice.websocket.startFailed": "Sesli arama başlatılamadı.",
  "voice.websocket.connect":
    "Grok Voice'a bağlanılamadı. Bağlantını kontrol et ve tekrar dene.",
  "voice.websocket.closed":
    "Ses bağlantısı kapandı. Konuşman hâlâ erişilebilir.",
  "voice.websocket.notConnected": "Sesli arama artık bağlı değil.",
  "voice.websocket.invalid":
    "Ses hizmeti geçersiz ses veya kontroller gönderdi. Lütfen tekrar ara.",
  "voice.websocket.slow":
    "Bağlantın canlı ses için çok yavaş. Lütfen tekrar ara.",
  "voice.websocket.micGone":
    "Mikrofon bağlantısı kesildi. Kontrol et ve tekrar ara.",
  "voice.connection.unsupported":
    "Sesli aramalar için desteklenen bir tarayıcı ve HTTPS ya da localhost gerekir.",
  "voice.connection.unavailable":
    "Sesli aramalar kullanılamıyor. Kurulumun ses yapılandırmasını kontrol et.",
  "voice.connection.transport":
    "Bu kurulum desteklenmeyen bir ses bağlantısı kullanıyor.",
  "dictation.controls.dictate": "Mesajı dikte et",
  "dictation.controls.cancel": "Dikteyi iptal et",
  "dictation.controls.transcribing": "Yazıya dökülüyor…",
  "dictation.controls.listening": "Dinliyor",
  "dictation.controls.duration": "Kayıt süresi",
  "dictation.controls.stop": "Durdur ve yazıya dök",
  "dictation.controls.stopTitle": "Durdur ve taslağa ekle",
  "dictation.controls.send": "Yazıya dök ve gönder",
  "dictation.recording.secure":
    "Mikrofon yalnızca güvenli bir sayfada çalışır. FreeDuet'i çalıştığı bilgisayarda (localhost) aç ya da onu çalıştıran kişiden https arkasına almasını iste.",
  "dictation.recording.noRecorder":
    "Bu tarayıcı ses kaydedemiyor. Güncel bir Chrome, Edge, Firefox veya Safari dene.",
  "dictation.recording.noFormat":
    "Bu tarayıcı desteklenen bir ses biçiminde kayıt yapamıyor.",
  "dictation.recording.tooLarge": "Kayıt çok büyük. Daha kısa bir mesaj dene.",
  "dictation.recording.stopped": "Mikrofon kaydı durdurdu. Lütfen tekrar dene.",
  "dictation.recording.interrupted": "Kayıt kesildi. Lütfen tekrar dene.",
  "dictation.recording.empty":
    "Kayıt boş ya da desteklenmiyor. Lütfen yeniden kaydet.",
  "dictation.recording.noSpeech":
    "Konuşma algılanmadı. Yeniden kaydetmeyi dene.",
  "dictation.recording.failed":
    "Yazıya dökme başarısız oldu. Lütfen tekrar dene.",
  "dictation.session.denied":
    "Mikrofon erişimi reddedildi. Tarayıcında izin ver ve tekrar dene.",
  "dictation.session.startFailed":
    "Kayıt başlatılamadı. Mikrofonunu kontrol et ve tekrar dene.",
  "dictation.session.finishFailed":
    "Kayıt tamamlanamadı. Lütfen yeniden kaydet.",
  "dictation.session.transcribeFailed":
    "Yazıya dökme başarısız oldu. Lütfen tekrar dene.",
  "home.bots": "Ekibini tanı ve her asistanı yönet.",
  "home.capabilities": "Beceriler ve bellek.",
  "home.connectionsLabel": "Hesaplar, uygulamalar ve posta kuralları",
  "home.connections": "Bir hesap, bir uygulama ya da postanı bağla.",
  "home.setupLabel": "Kurulum listesi",
  "home.setup": "Neyin kurulu, neyin eksik olduğuna bak.",
  "home.approvalsLabel": "Onay kuralları ve Full access",
  "home.approvals": "Bir asistanın sana sormadan neler yapabileceği.",
  "home.passwordsLabel": "Parolalar",
  "home.passwords": "Ekibinin kullanabileceği parolalar.",
  "home.routines": "Kendiliğinden tekrar eden işler ve haftalık görünüm.",
  "home.notifications": "Güncellemelerin sana ulaştığı yerler.",
  "home.admin":
    "Bilgisayarlar, kimlik bilgileri, sınırlar, kişiler ve denetim kaydı.",
  "home.engines":
    "Her asistana hangi motorun, hangi sırayla yanıt verdiği ve bugün ne kadar kullanıldığı. Sırayı sen değiştirene kadar aboneliğin ilk sırada kalır.",
  "home.safety": "Güvenlik",
  "home.jobs": "İşler",
  "home.system": "Sistem",
  "settings.description":
    "Ekibini, bağlı hesaplarını ve kişisel tercihlerini yönet.",
  "settings.sections": "Ayar bölümleri",
  "settings.workspace": "Çalışma alanı",
  "settings.preferences": "Tercihler",
  "settings.devices": "Cihazlar ve bilgi",
  "settings.appearance": "Görünüm",
  "settings.matchPhone": "Telefonla aynı",
  "settings.light": "Açık",
  "settings.dark": "Koyu",
  "settings.voice": "Ses",
  "settings.shortcuts": "Klavye kısayolları",
  "language.section": "Dil",
  "language.title": "Uygulama dili",
  "language.description":
    "Menülerin ve düğmelerin dili. Ekibin sana, sohbette ayarlanan dilde yazar.",
  "language.auto": "Otomatik (tarayıcı)",
  "settings.descriptionPlain":
    "{product} senin için nasıl görünür ve nasıl çalışır.",
  "wide.yourTeam": "Ekibin",
  "wide.team": "Ekip",
  "wide.stateWaiting": "Seni bekliyor",
  "wide.stateWorking": "Üzerinde çalışıyor",
  "wide.memberLabel": "{name}, {line}",
  "chat.continue.button": "Devam et",
  "chat.continue.buttonChecked": "Kontrol et, sonra devam et",
  "chat.continue.warning":
    "Bazı işlemler zaten yapılmış olabilir. Devam etmeden önce kontrol edin.",
  "chat.continue.noResult": "sonuç yok",
  "chat.continue.handoff": "Bir iş arkadaşına sormak",
  "chat.continue.otherAction": "Başka bir işlem",
  "chat.continue.message":
    "Kaldığın yerden devam et. Daha önce yazdıklarını tekrarlama.",
  "chat.continue.messageChecked":
    "Kaldığın yerden devam et. Önce nelerin yapıldığını kontrol et. Yapılmış olabilecek bir işlemi tekrarlama; emin olamıyorsan bana sor.",
  "chat.continue.notSent":
    "Hiçbir şey gönderilmedi. Sayfayı yenileyip konuşmayı kontrol edin.",
  "chat.loadingConversation": "Bu konuşma yükleniyor",
  "chat.readAloud": "Sesli oku",
  "chat.stopReading": "Okumayı durdur",
  "chat.listen": "Dinle",
  "chat.stopListening": "Dinlemeyi durdur",
  "chat.thinking": "Düşünüyor",
  "chat.step.thinking": "Üzerine düşünüyorum",
  "chat.step.stillWorking": "Hâlâ üzerinde çalışıyorum",
  "chat.step.takingLonger": "Normalden daha uzun sürüyor",
  "chat.step.searchEmail": "E-postanda arıyor",
  "chat.step.readEmail": "E-postanı okuyor",
  "chat.step.calendar": "Takvimini kontrol ediyor",
  "chat.step.searchWeb": "Webde arıyor",
  "chat.step.readWeb": "Bir web sayfasını okuyor",
  "chat.step.browser": "Tarayıcında çalışıyor",
  "chat.step.sendEmail": "E-postanı gönderiyor",
  "chat.step.startTask": "Bir görev başlatıyor",
  "chat.step.memory": "Hafızayı kontrol ediyor",
  "chat.step.working": "Üzerinde çalışıyor",
  "chat.queued": "Sırada",
  "chat.removeQueued": "Sıradaki mesajı kaldır: {what}",
  "chat.remove": "Kaldır",
  "chat.routineRan": "Rutin çalıştı.",
  "chat.firstDayYes": "Doğru gibi",
  "chat.firstDayNo": "Bir terslik var",
  "chat.tryingAgain": "Tekrar deniyor.",
  "chat.responsibilityRan": "Sorumluluk çalıştı.",
  "chat.trigger": "Tetikleyici:",
  "chat.details": "Ayrıntılar",
  "chat.via": "{source} üzerinden",
  "chat.untitledFile": "Adsız dosya",
  "chat.attachment": "Ek",
  "chat.attachmentLower": "ek",
  "chat.attachmentNamed": "Ek: {name}",
  "chat.unavailableNamed": "{name} kullanılamıyor.",
  "chat.unavailable": "Bu ek kullanılamıyor.",
  "chat.openNamed": "{name} aç",
  "chat.close": "Kapat",
  "chat.generatedInterface": "Bu asistanın oluşturduğu arayüz",
  "chat.usedBrowser": "Tarayıcıyı kullandı",
  "chat.hostAndMore": "{host} ve {amount} daha",
  "chat.searchedWeb": "web'de arama yaptı",
  "chat.readPages": {
    one: "{amount} sayfa okudu",
    other: "{amount} sayfa okudu",
  },
  "chat.browsedPages": {
    one: "{amount} sayfada gezindi",
    other: "{amount} sayfada gezindi",
  },
  "chat.usedBrowserPhrase": "tarayıcıyı kullandı",
  "chat.usedNamed": "{name} kullandı",
  "chat.usedConnectors": {
    one: "{amount} bağlayıcı kullandı",
    other: "{amount} bağlayıcı kullandı",
  },
  "chat.usedTools": {
    one: "{amount} araç kullandı",
    other: "{amount} araç kullandı",
  },
  "chat.andJoin": "{head} ve {last}",
  "chat.inProgress": "Devam ediyor",
  "chat.waitingForYou": "Seni bekliyor",
  "chat.notCompleted": "Tamamlanmadı",
  "chat.blocked": "Engellendi",
  "chat.didntWork": "Çalışmadı",
  "chat.couldntFinishStep": "Bu adımı tamamlayamadım.",
  "chat.issues": {
    one: "{amount} sorun",
    other: "{amount} sorun",
  },
  "settings.addRepository": "Depo ekle",
  "settings.approvals": "Onaylar",
  "settings.appsSharedBots":
    "Paylaşılan asistanların kullanmasına izin verdiğin uygulamalar",
  "settings.backToApp": "Uygulamaya dön",
  "settings.cancel": "İptal",
  "settings.cannotMakeCode":
    "Kod, bilgisayara eşleştirilmiş tarayıcıda oluşturulur. Bu tarayıcı kod oluşturamaz.",
  "settings.cantLink":
    "Henüz {provider} hesabını bağlayamazsın. Önce bir yönetici bunu ayarlamalı.",
  "settings.changesDescription":
    "Bir asistanın sohbetten değiştirdiği ayarlar. Geri al, eski değeri yedi gün boyunca geri koyar; bunu yalnızca ayar hâlâ değişikliğin belirlediği değeri tutuyorsa yapar.",
  "settings.changesEmpty": "Sohbetten yapılmış henüz bir değişiklik yok.",
  "settings.changesLoading": "Değişiklikler yükleniyor…",
  "settings.changesTitle": "Sohbette yapılan değişiklikler",
  "settings.charactersOf": "{used} / {limit} karakter",
  "settings.checkLinkError":
    "Bu hesabı bağlayıp bağlayamayacağın kontrol edilemedi: {error}",
  "settings.code": "Kod",
  "settings.codeExpires":
    "Kod bir kez çalışır ve 10 dakika içinde geçersiz olur.",
  "settings.codeRanOut": "Bu kodun süresi doldu. Yeni bir kod oluştur.",
  "settings.componentsGallery": "Bileşen galerisi",
  "settings.computer": "Bilgisayar",
  "settings.connect": "Bağla",
  "settings.connectEvents": "Olayları bağla",
  "settings.connectNamed": "{name} bağla",
  "settings.copied": "Kopyalandı",
  "settings.copy": "Kopyala",
  "settings.copyFailed": "Kopyalanamadı. Kodu seçip kendin kopyala.",
  "settings.deliveriesEmpty": "Henüz teslimat yok.",
  "settings.deliveriesTitle": "Son teslimatlar",
  "settings.deploymentOwn": "kurulumun kendi dili",
  "settings.devicesDescription":
    "Telefonundaki {product} uygulamasına giriş yap ve buraya eklemek için bildirimleri aç.",
  "settings.devicesEmpty": "Henüz cihaz yok.",
  "settings.devicesTitle": "Cihazların",
  "settings.disconnect": "Bağlantıyı kes",
  "settings.disconnectError": "{name} bağlantısı kesilemedi: {error}",
  "settings.disconnectNamed": "{name} bağlantısını kes",
  "settings.done": "Tamam",
  "settings.emphasisBot": "Asistan adı",
  "settings.emphasisConversation": "Konuşma başlığı",
  "settings.emphasisDescription":
    "Kenar çubuğunda hangi satırın öne çıkacağını seç.",
  "settings.emphasisPreview": "Mesaj listesi önizlemesi",
  "settings.emphasisTitle": "Mesaj listesinde vurgu",
  "settings.general": "Genel",
  "settings.githubConnectError": "GitHub bağlanamadı: {error}",
  "settings.githubLinkFailed": "GitHub hesabın bağlanamadı. Tekrar dene.",
  "settings.githubLinked": "GitHub hesabın bağlı.",
  "settings.githubTaken":
    "Bu GitHub hesabı {product} içinde başka birine bağlı. GitHub'a başka bir hesapla giriş yapıp tekrar dene ya da bir yöneticiye sor.",
  "settings.kindDecision": "Kararlar",
  "settings.kindDecisionDescription":
    "Bir asistanın harekete geçmeden önce ihtiyaç duyduğu onaylar.",
  "settings.kindProgress": "İlerleme",
  "settings.kindProgressDescription":
    "Takip etmediğin işlerden gelen yanıtlar ve sonuçlar.",
  "settings.kindQuestion": "Sorular",
  "settings.kindQuestionDescription":
    "Bir asistanın sana sorduğu ve yanıtını beklediği şeyler.",
  "settings.languageChanged": "Ekip için dil: eskiden {from}, şimdi {to}.",
  "settings.lastSeen": "son görülme: {when}",
  "settings.levelAll": "her şey",
  "settings.levelNeedsInput": "yalnızca sana ihtiyacı olduğunda",
  "settings.linkBroughtCode":
    "Bağlantı bir kod getirdi. Bu tarayıcıya bir ad ver ve Eşleştir düğmesine bas.",
  "settings.linkSlack": "Slack hesabını bağla",
  "settings.linked": "Bağlı",
  "settings.loadAccountError": "Hesabın yüklenemedi: {error}",
  "settings.loading": "Yükleniyor…",
  "settings.localAddress":
    "Bu adres yalnızca bu bilgisayarda çalışır. Telefonun, FreeDuet'in dışarıdan erişildiği adresi kullanması gerekir; bunu telefonda aç ve kodu Ayarlar'a yaz.",
  "settings.madeWhen": "oluşturuldu: {when}",
  "settings.makeCode": "Kod oluştur",
  "settings.memberAdded": "{member} senin ekibine eklendi.",
  "settings.name": "Ad",
  "settings.nameChanged": "{bot}: ona verdiğin ad eskiden {from}, şimdi {to}.",
  "settings.nameOwn": "kendi adı",
  "settings.needsReconnect": "Yeniden bağlanmalı",
  "settings.needsReconnectHandle": "Yeniden bağlanmalı · @{handle}",
  "settings.noItalianVoice":
    "Bu bilgisayarda yerel bir İtalyanca ses yok, bu yüzden yanıtlar burada sesli okunamaz.",
  "settings.notLinked": "Bağlı değil",
  "settings.notSetUp": "Ayarlanmadı",
  "settings.notifyChanged": "{bot}: bildirimler eskiden {from}, şimdi {to}.",
  "settings.pairThisDescription":
    "FreeDuet'in çalıştığı bilgisayarda Ayarlar'ı aç, “Bir telefon veya başka bir tarayıcı eşleştir” bölümünde Kod oluştur düğmesine bas, sonra gösterdiği bağlantıyı aç ya da kodu buraya yaz.",
  "settings.pairThisTitle": "Bu tarayıcıyı eşleştir",
  "settings.pairedDescription":
    "Eşleştirilmiş bir telefon veya başka bir tarayıcı bu tarayıcı gibi çalışır. Birini iptal edersen, bir sonraki isteğinde erişimi kesilir ve oturumu kapatılır.",
  "settings.pairedDone": "Bu tarayıcı bilgisayarla eşleştirildi.",
  "settings.pairedTitle": "Bir telefon veya başka bir tarayıcı eşleştir",
  "settings.phone": "Telefon",
  "settings.phoneOrBrowser": "Telefon veya başka tarayıcı",
  "settings.qrLabel": "Eşleştirme bağlantılı QR kodu",
  "settings.readAloudDescription":
    "Her asistan yanıtının altına bir Sesli oku düğmesi ekler. Yalnızca bu bilgisayardaki bir sesi kullanır; hiçbir şey başka yere gönderilmez.",
  "settings.readAloudTitle": "Yanıtları sesli oku",
  "settings.privacy": "Gizlilik",
  "settings.maskingTitle":
    "Anahtarları ve kişisel verileri bulut motorlarından gizle",
  "settings.maskingDescription":
    "Anahtarlar, parolalar, e-posta adresleri ve kart numaraları, bir istek bulut motoruna ulaşmadan önce yer tutucularla değiştirilir ve yanıtta geri konur. Kendi planınızla Claude Code da buna dahildir: FreeDuet bunları Claude Code'a verdiği metinde ve araç sonuçlarında gizler, bir şey gösterilmeden veya çalıştırılmadan önce geri koyar. Kapsanmayanlar: resimler, araç listesi ve FreeDuet'in tanımadığı biçimdeki sırlar. Anahtar istemeyen ya da bu bilgisayarda veya ev ağınızda çalışan ücretsiz motorlar olduğu gibi bırakılır.",
  "settings.maskingSaveError": "Bu ayar kaydedilemedi.",
  "settings.planCapSection": "Claude planı",
  "settings.planCapTitle":
    "Planın haftalık kullanımı bu paya ulaşınca Claude Code'u kullanma",
  "settings.planCapDescription":
    "Planın o haftaki kullanımı bu paya ulaşınca FreeDuet, hafta bitene kadar planınla Claude Code'u kullanmayı bırakır ve üyeler zincirlerindeki sonraki motora geçer. Plan, tüm oturum için tek bir pay bildirir ve kendi işin de buna dahildir: FreeDuet gerisini göremez, plan da sınırını token olarak bildirmez. Bu, hiçbir zincire ücretli motor eklemez: ücretli motor yalnızca onu kendin, kendi sınırlarınla açtıysan çalışır. Varsayılan olarak kapalı. Yalnızca üyelerin turlarını kapsar, küçük yardımcı çağrıları kapsamaz.",
  "settings.planCapOff": "Kapalı",
  "settings.planCapUse":
    "Bu haftaki plan kullanımı: {percent}. Hafta {time} biter.",
  "settings.planCapHeld": "{time} tarihine kadar FreeDuet için durduruldu.",
  "settings.planCapNoReading":
    "Bu hafta henüz okuma yok: Claude Code ile bir sonraki turdan sonra görünür.",
  "settings.planCapSaveError": "Bu ayar kaydedilemedi.",
  "settings.planCapNotInForce":
    "Sınır şu an etkin değil: FreeDuet motor yönlendiricisini başlatamadı.",
  // D337: step titles of Dax's tools, and the note that Italian is read by Google.
  "tool.title.market_snapshot": "Piyasa özeti",
  "tool.title.paper_order": "Simüle emir",
  "tool.title.paper_portfolio": "Simüle portföy",
  // D337: the own tools' step words (lib/plugins/tool-name.ts), read by the step line and the pill.
  "tool.own.show_app_access.running": "Uygulamalarını kontrol ediyorum",
  "tool.own.show_app_access.done": "Uygulamalarını kontrol ettim",
  "tool.own.morning_brief.running": "Postanı ve takvimini okuyorum",
  "tool.own.morning_brief.done": "Postanı ve takvimini okudum",
  "tool.own.add_tasks.running": "Görevlerine ekliyorum",
  "tool.own.add_tasks.done": "Görevlerine eklendi",
  "tool.own.make_page.running": "Hazırlıyorum",
  "tool.own.make_page.done": "Hazırlandı",
  "tool.own.offer_task.running": "Bir görev ekliyorum",
  "tool.own.offer_task.done": "Bir görev eklendi",
  "tool.own.start_task.running": "Bir görev başlatıyorum",
  "tool.own.start_task.done": "Bir görev başlatıldı",
  "tool.own.recall_personal_memory.running": "Hafızayı kontrol ediyorum",
  "tool.own.recall_personal_memory.done": "Hafıza kontrol edildi",
  "tool.own.engines_overview.running": "Motorlar sayfasını okuyorum",
  "tool.own.engines_overview.done": "Motorlar sayfasını okudum",
  "tool.own.sort_notes.running": "Notlar düzenleniyor",
  "tool.own.sort_notes.done": "Notlar düzenlendi",
  "tool.own.propose_skill.running": "Beceri taslağı hazırlanıyor",
  "tool.own.propose_skill.done": "Beceri taslağı hazırlandı",
  "tool.own.remember_personal_fact.running": "Hafızaya kaydediyorum",
  "tool.own.remember_personal_fact.done": "Hafızaya kaydedildi",
  "tool.personal.searchEmail.running": "E-postanda arıyor",
  "tool.personal.searchEmail.done": "E-postanda arandı",
  "tool.personal.searchEmail.plain": "E-postanda ara",
  "tool.research.search": "Web'de ara",
  "tool.research.fetch": "Web sayfalarını oku",
  "engines.name.localModels": "Yerel modeller",
  "shell.activity.handoffDelegated": "{name} kişisine devredildi",
  "shell.activity.handoffAsked": "{name} istedi",
  "tool.personal.readEmail.running": "E-postanı okuyor",
  "tool.personal.readEmail.done": "E-postan okundu",
  "tool.personal.readEmail.plain": "E-postanı oku",
  "tool.personal.calendar.running": "Takvimini kontrol ediyor",
  "tool.personal.calendar.done": "Takvimin kontrol edildi",
  "tool.personal.calendar.plain": "Takvimini kontrol et",
  "tool.personal.sendEmail.running": "E-postanı gönderiyor",
  "tool.personal.sendEmail.done": "E-postan gönderildi",
  "tool.personal.sendEmail.plain": "E-postanı gönder",
  "tool.personal.sendEmail.waiting":
    "E-postanı göndermek için onayını bekliyor",
  "settings.localVoiceTitle": "Sofia'nın yerel sesi",
  "settings.localVoiceIntro":
    "Sofia'nın yanıtları, bu bilgisayarda üretilen sabit bir sesle okunur. Duymak için yukarıdan sesli okumayı aç.",
  "settings.localVoiceConfirmCheck":
    "Lisans bildirimini okudum ve indirmeyi ({size}) onaylıyorum.",
  "settings.localVoiceConfirmButton": "Onayla ve indir",
  "settings.localVoiceCheckFirst":
    "Önce kutuyu işaretleyin: sonra düğme etkinleşir.",
  "settings.localVoiceDownloading": "Ses indiriliyor: %{percent}",
  "settings.localVoicePreparing": "Ses hazırlanıyor. Bir iki dakika sürebilir.",
  "settings.localVoiceReady": "Hazır. Sofia yanıtlarını yerel sesiyle okuyor.",
  "settings.localVoiceUnreachable":
    "Ses hizmeti bu bilgisayarda yanıt vermiyor.",
  "settings.localVoiceError": "Ses başlatılamadı: {error}",
  "settings.readAloudCloudItalian": "İtalyancayı Google (Gemini) okur.",
  "settings.rename": "Yeniden adlandır",
  "settings.repositories": "Depolar",
  "settings.repositoriesDescription":
    "Buraya bir depo ekle, sonra GitHub'da aşağıdaki adresle ve aynı gizli anahtarla bir webhook ekle. Deponun olayları, örneğin issues.opened, bundan sonra bir sorumluluğu başlatabilir.",
  "settings.repositoriesEmpty":
    "Henüz depo yok. “Depo ekle” ile bir tane ekle.",
  "settings.repository": "Depo",
  "settings.reset": "Sıfırla",
  "settings.resetDescription":
    "Her yanıtı unut; böylece paylaşılan her asistan yeniden sorar.",
  "settings.resetDone": "Sıfırlandı. Paylaşılan her asistan yeniden soracak.",
  "settings.revoke": "İptal et",
  "settings.routingDescription":
    "Uzaktayken her güncelleme türünün nereye gideceği. Web'deki {product} her zaman her şeyi gösterir.",
  "settings.routingError":
    "Güncellemelerinin nereye gittiği yüklenemedi. Sayfayı yenile.",
  "settings.routingTitle": "Güncellemeler nereye gider",
  "settings.runsOut":
    "Telefonda, senin hesabınla oturum açıp bunu tara ya da bağlantıyı aç; ya da Ayarlar'ı aç ve kodu yaz. Bir kez çalışır ve {time} içinde süresi dolar.",
  "settings.sameSecret":
    "GitHub'da webhook eklerken aynı gizli anahtarı kullan.",
  "settings.sampleBot": "Genel Asistan",
  "settings.sampleTitle": "Gelecek haftayı planla",
  "settings.save": "Kaydet",
  "settings.saved": "Kaydedildi",
  "settings.saving": "Kaydediliyor…",
  "settings.setup": "Kurulum",
  "settings.sharedBots": "Paylaşılan asistanlar",
  "settings.sharedBotsDescription":
    "Seninle paylaşılan bir asistan, sahibinin uygulamalarını kullanır. Senin uygulamalarını yalnızca bir konuşmada evet dediğin yerde kullanır.",
  "settings.slackCodeError": "Slack kodu oluşturulamadı: {error}",
  "settings.standingDescription":
    "Her konuşmadaki her asistan için geçerlidir. Bir asistanın rolü ne yaptığını söyler. Bu ise, yazım tarzın gibi, bunun nasıl yapılmasını istediğini söyler.",
  "settings.standingTitle": "Kalıcı talimatlar",
  "settings.switchLabel": "{kind}, {transport} üzerinden",
  "settings.thisBrowserTag": "(bu tarayıcı)",
  "settings.toneChanged": "{bot}: ton eskiden {from}, şimdi {to}.",
  "settings.undo": "Geri al",
  "settings.undoFailed": "Değişiklik geri alınamadı. Tekrar dene.",
  "settings.undoGone": "Geri alma artık mümkün değil",
  "settings.undoing": "Geri alınıyor…",
  "settings.undone": "Geri alındı",
  "settings.webhookSecret": "Webhook gizli anahtarı",
  "settings.yourAccount": "Hesabın",
  "bot.activity.kindRoutine": "Rutin",
  "bot.activity.kindResponsibility": "Sorumluluk",
  "bot.activity.kindHandoff": "Devredilen görev",
  "bot.activity.kindApproval": "Onay",
  "bot.activity.kindQuestion": "Soru",
  "bot.activity.kindFollowUp": "Takip",
  "bot.activity.needsYou": "senin ilgini bekliyor",
  "bot.activity.stop": "Durdur",
  "bot.activity.stopping": "Durduruluyor…",
  "bot.activity.cancelling": "İptal ediliyor…",
  "bot.activity.open": "Aç",
  "bot.activity.title": "Etkinlik",
  "bot.activity.scheduled": "Planlandı",
  "bot.activity.completed": "Tamamlandı",
  "bot.activity.emptyInProgress":
    "Çalışan ya da senin için bekleyen bir şey yok.",
  "bot.activity.emptyScheduled": "Planlanmış bir şey yok.",
  "bot.activity.emptyCompleted": "Henüz tamamlanan bir şey yok.",
  "bot.activity.loadError":
    "Bu asistanın etkinliği yüklenemedi. Sayfayı yenile.",
  "bot.settings.heading": "Bu asistanın ayarları",
  "bot.area.responsibilities": "Sorumluluklar",
  "bot.area.reaching": "Seninle iletişim",
  "bot.area.memory": "Bellek",
  "bot.area.access": "Beceriler ve erişim",
  "bot.area.sharing": "Paylaşım",
  "bot.settings.activeCount": {
    one: "{count} etkin",
    other: "{count} etkin",
  },
  "bot.settings.noneActive": "Hiçbiri etkin değil",
  "bot.settings.ruleCount": {
    one: "{count} kural",
    other: "{count} kural",
  },
  "bot.settings.noRules": "Kural yok",
  "bot.settings.routineCount": {
    one: "{count} rutin",
    other: "{count} rutin",
  },
  "bot.settings.noRoutines": "Rutin yok",
  "bot.access.skillsDescription":
    "Bu asistanla kullanmak için bir beceriyi aç. Bir konuşmada çalıştırmak için / yaz.",
  "bot.access.yourSkills": "Becerilerin",
  "bot.access.skillsError": "Becerilerin yüklenemedi. Sayfayı yenile.",
  "bot.access.noSkills": "Henüz beceri yok.",
  "bot.access.writeOne": "Bir tane yaz",
  "bot.access.title": "Neleri kullanabilir",
  "bot.access.grantedDescription":
    "Bu asistanın kullanabileceği uygulamalar ve beceriler ile her uygulamanın senin için hazır olup olmadığı. Başka hiçbir şeyi kullanamaz.",
  "bot.access.grantedError":
    "Bu asistanın neleri kullanabileceği yüklenemedi. Sayfayı yenile.",
  "bot.access.readyError":
    "Her uygulamanın senin için hazır olup olmadığı kontrol edilemedi. Sayfayı yenile.",
  "bot.access.noApps":
    "Henüz uygulama yok. Bunları bir yöneticinin eklemesi gerekiyor. O zamana kadar bu asistan yalnızca seninle konuşabilir.",
  "bot.access.toolsAndMore": "{list} ve {count} daha",
  "bot.access.toolCount": {
    one: "{count} araç",
    other: "{count} araç",
  },
  "bot.access.skillLabel": "Beceri",
  "bot.access.manageNamed": "Bu asistandaki {title} öğesini yönet",
  "bot.reset.conversations": {
    one: "{count} konuşma",
    other: "{count} konuşma",
  },
  "bot.reset.memorySources": {
    one: "{count} bellek kaynağı",
    other: "{count} bellek kaynağı",
  },
  "bot.reset.memories": {
    one: "{count} içe aktarılmış bellek",
    other: "{count} içe aktarılmış bellek",
  },
  "bot.reset.routines": {
    one: "{count} rutin",
    other: "{count} rutin",
  },
  "bot.reset.responsibilities": {
    one: "{count} sorumluluk",
    other: "{count} sorumluluk",
  },
  "bot.reset.followUps": {
    one: "{count} planlanmış takip",
    other: "{count} planlanmış takip",
  },
  "bot.reset.formedMemories": {
    one: "{count} asistanın oluşturduğu bellek",
    other: "{count} asistanın oluşturduğu bellek",
  },
  "bot.reset.research": {
    one: "{count} arka plan araştırması",
    other: "{count} arka plan araştırması",
  },
  "bot.reset.standing": {
    one: "{count} kalıcı izin",
    other: "{count} kalıcı izin",
  },
  "bot.reset.title": "{name} sıfırlansın mı?",
  "bot.reset.description":
    "Bu işlem, {name} adlı asistanın seninle olan her şeyini siler. Başkalarının konuşmaları ve verileri kalır. Bunu geri alamazsın.",
  "bot.reset.planError":
    "Sıfırlamanın neyi sileceği kontrol edilemedi. Tekrar dene.",
  "bot.reset.done": "Tamam. {name} seninle sıfırdan başlıyor.",
  "bot.reset.nothing": "Senin silebileceğin bir şey yok.",
  "bot.reset.willDelete": "Bu şunları silecek:",
  "bot.reset.sharedKept": {
    one: "{count} konuşma başka kişilerle ya da asistanlarla paylaşılıyor ve korunacak.",
    other:
      "{count} konuşma başka kişilerle ya da asistanlarla paylaşılıyor ve korunacak.",
  },
  "bot.reset.memoriesKept":
    "Kendin bir asistana anlattığın bellek kayıtları korunur.",
  "bot.reset.resetting": "Sıfırlanıyor…",
  "bot.reset.submit": "Sil ve sıfırla",
  "bot.manage.pinnedAssigned":
    "Bir yönetici bu asistanı sana atadı. Asistan listenin en üstünde kalır.",
  "bot.manage.pinnedOn":
    "Asistan listenin en üstünde. Yalnızca senin listen değişir.",
  "bot.manage.pinnedOff":
    "Asistanı listenin en üstünde tut. Yalnızca senin listen değişir.",
  "bot.manage.hiddenAssigned":
    "Bir yönetici bu asistanı sana atadı. Gizleyemezsin.",
  "bot.manage.hiddenOn":
    "Asistan, listendeki “Gizli” bölümünde. Yalnızca senin listen değişir.",
  "bot.manage.hiddenOff":
    "Asistanı listenden gizle. Yalnızca senin listen değişir.",
  "bot.manage.duplicate": "Kopyasını oluştur",
  "bot.manage.duplicateDescription":
    "Kendi kopyanı oluştur. Konuşmaları ve anahtarları kopyalanmaz.",
  "bot.manage.resetDescription":
    "Onunla olan konuşmalarını, senin için hatırladıklarını ve planlanmış işlerini sil. Önce listeyi göreceksin.",
  "bot.manage.delete": "Sil",
  "bot.manage.deleteDescription": "Herkes için siler. Bunu geri alamazsın.",
  "bot.manage.deleteTitle": "{name} silinsin mi?",
  "bot.manage.deleteConfirm": "Herkes için silinir. Bunu geri alamazsın.",
  "bot.manage.deleting": "Siliniyor…",
  "bot.setup.title": "Başlık",
  "bot.setup.whatItDoes": "Ne yapar",
  "bot.setup.identity": "Kimlik",
  "bot.setup.systemOwned": "Sistem sahipli",
  "bot.setup.systemOwnedDescription":
    "{product} ile birlikte gelir. Bir kişiye ait değildir.",
  "bot.setup.visibility": "Görünürlük",
  "bot.setup.visiblePrivate":
    "Yalnızca sen görebilirsin ve onunla konuşma başlatabilirsin.",
  "bot.setup.visiblePublic":
    "{product} üzerindeki herkes onu bulabilir ve kullanabilir.",
  "bot.setup.private": "Özel",
  "bot.setup.public": "Herkese açık",
  "bot.setup.saveError": "Kaydedilemedi. Tekrar dene.",
  "bot.setup.shareRefused":
    "Kendi sunucunda çalışan bir Bot'u herkese yalnızca bir yönetici açabilir. Özel bırak ya da bir yöneticiden iste.",
  "bot.setup.checkField": "Bu alanı kontrol et ve tekrar dene.",
  "bot.setup.connection": "Bağlantı",
  "bot.setup.builtIn": "Yerleşik",
  "bot.setup.agentUrl": "Ajan URL'si",
  "bot.setup.builtInDescription":
    "{product} içinde çalışır. Bağlanacak bir şey yok.",
  "bot.tools.title": "Yerleşik araçlar",
  "bot.tools.lead":
    "Bu kutular yalnızca yerleşik araçları geri alabilir: bu Bot'a yeni bir şey vermez ve bir konuşmanın ona zaten söylediği şeyler aynı kalır.",
  "bot.tools.memoryRead": "Senin hakkında hatırlananları okumak",
  "bot.tools.memoryWrite": "Senin hakkında hatırlananları değiştirmek",
  "bot.tools.followUps": "Takip planlamak",
  "bot.tools.askPerson": "Sana soru sormak",
  "bot.tools.handOff": "İşi başka Bot'lara devretmek",
  "bot.tools.hostFiles":
    "Klasörlerini kullanmak ve bu bilgisayarda komut çalıştırmak",
  "bot.tools.other": "Sana verdiği sayfalar, görevler, öneriler ve dosyalar",
  "bot.tools.error": "Liste kaydedilemedi. Tekrar dene.",
  "bot.sharing.published": "Yayımlandı",
  "bot.sharing.toWholeTeam": "Tüm ekibe",
  "bot.sharing.toPeople": "Şu kişilere: {who}",
  "bot.sharing.groupNamed": "{name} grubu",
  "bot.sharing.teamPrivate": "Herkesin bu asistanla olan konuşmaları özeldir.",
  "bot.sharing.notVisibleYet":
    "Ekip arkadaşların, gerçek bir adı ve açıklaması olana kadar onu göremez.",
  "bot.sharing.unpublish": "Yayımdan kaldır",
  "bot.sharing.link": "Bağlantı",
  "bot.sharing.linkDescription": "Onunla özel bir konuşma açar.",
  "bot.sharing.copyLink": "Bağlantıyı kopyala",
  "bot.sharing.publicNotPublished":
    "Ekibe yayımlanmadı. Herkese açık olduğu için {product} üzerindeki herkes onu zaten kullanabilir.",
  "bot.sharing.onlyYouCanUse": "Yayımlanmadı. Yalnızca sen kullanabilirsin.",
  "bot.sharing.notPublished": "Yayımlanmadı.",
  "bot.sharing.whoPublishedTo": "Kime yayımlandığı",
  "bot.sharing.publish": "Yayımla",
  "bot.sharing.publishNote":
    "Yayımlamak görünürlüğünü değiştirmez. Yayımı istediğin zaman kaldırabilirsin.",
  "bot.sharing.audience": "Hedef kitle",
  "bot.sharing.notPublishedSummary": "Yayımlanmadı",
  "bot.sharing.theWholeTeam": "Tüm ekip",
  "bot.sharing.specificPeople": "Belirli kişiler veya gruplar",
  "bot.sharing.peopleCount": {
    one: "{count} kişi",
    other: "{count} kişi",
  },
  "bot.sharing.groupCount": {
    one: "{count} grup",
    other: "{count} grup",
  },
  "bot.sharing.assignToGroups": "Gruplara ata",
  "bot.sharing.assignDescription":
    "Bu asistanı, her grup üyesinin asistan listesinin en üstüne sabitler. Tüm ekip için * kullan.",
  "bot.sharing.publishedTo": "Yayımlandığı yer",
  "bot.sharing.peopleByEmail": "E-postayla kişiler",
  "bot.sharing.commaSeparated": "Virgülle ayrılmış",
  "bot.sharing.groups": "Gruplar",
  "bot.sharing.update": "Güncelle",
  "bot.sharing.publishToTeam": "Ekibe yayımla",
  "bot.sharing.assignNamed": "{name} öğesini bir gruba ata",
  "bot.sharing.assignNote":
    "Her üyenin asistan listesinin en üstüne sabitlenir.",
  "bot.sharing.groupOrStar": "Grup veya *",
  "bot.sharing.wholeTeamPlaceholder": "Tüm ekip için *",
  "bot.sharing.assign": "Ata",
  "bot.sharing.removeNamed": "{name} kaldır",
  "bot.sharing.wholeTeam": "Tüm ekip",
  "bot.sharing.notAssigned": "Hiçbir gruba atanmadı.",
  "bot.sharing.assignRow": "Bir gruba ata",
  "bot.page.accessPurpose":
    "Bu asistanın kullanabileceği beceriler, uygulamalar ve diğer asistanlar.",
  "bot.page.approvalsPurpose":
    "Bu asistanın sana önce sormadan neler yapabileceği.",
  "bot.page.memoryPurpose":
    "Bu asistanın öğrendiği uygulamalar ve senin için arka planda yaptığı araştırmalar.",
  "bot.page.memoryPointer":
    "Asistanlarının senin hakkında hatırladıkları şurada yer alır",
  "bot.page.reachPurpose":
    "Bu asistanla olan konuşmana Slack, Microsoft Teams ya da kısa mesajla devam et.",
  "bot.page.responsibilitiesPurpose":
    "Bu asistanın senin için üzerinde çalıştığı süregelen hedefler. Her çalıştırmayı neyin başlattığını ve neyi bulduğunu gör.",
  "bot.page.routinesPurpose":
    "Bu asistanın senin için bir takvime göre yaptığı işler. Birini kapat, hemen çalıştır ya da sil.",
  "bot.page.setupPurpose":
    "Bu asistanın kim olduğu, onu kimin bulabileceği ve nerede çalıştığı.",
  "bot.page.sharingPurpose":
    "Bu asistanı başka kimler kullanabilir. Herkesin bu asistanla olan konuşmaları özeldir.",
  // The Bot sub-pages' contents (D181 stage 2e): memory sources, suggestions, reaching you, responsibilities
  // and routines, the summaries of lib/agents/bot-summaries.ts and the time phrases of lib/relative-time.ts.
  // Shared words reuse their existing keys (`botPage.fallbackTitle` is "Bot"); `bot.choose` is "Choose a Bot".
  "bot.choose": "Bir asistan seç",
  "memory.addSource": "Kaynak ekle",
  "memory.title": "Uygulama kaynakları",
  "memory.description":
    "Bağladığın ve bu asistanın okuyabildiği uygulamalar burada görünür; daha fazlasını ekleyebilirsin. Kaynaklar 15 dakikada bir yenilenir. İçeriklerini yalnızca bu asistan görür.",
  "memory.empty": "Henüz kaynak yok. “Kaynak ekle” ile bir tane ekle.",
  "memory.upToDate": "Güncel",
  "memory.off": "Kapalı",
  "memory.lastRead": "Son okuma: {when}",
  "memory.syncNow": "Şimdi eşitle",
  "memory.readNamed": "{name} kaynağını oku",
  "memory.addTitle": "Kaynak ekle",
  "memory.addDescription":
    "{product} onu şimdi okur, açık kaldığı sürece de 15 dakikada bir okur.",
  "memory.enterNumber": "{name} için bir sayı gir.",
  "memory.cantShow":
    "Bunun, {product} tarafından gösterilemeyen ayarları var. Başka birini seç.",
  "memory.checkSettings": "Kaynak ayarlarını kontrol et.",
  "memory.whatToRead": "Okunacaklar",
  "memory.chooseWhat": "Neyin okunacağını seç",
  "memory.sourceName": "Kaynak adı",
  "memory.chooseValue": "Bir değer seç",
  "memory.reading": "Kaynak okunuyor…",
  "memory.addAndSync": "Kaynağı ekle ve eşitle",
  "suggestions.everyHour": "Saatte bir",
  "suggestions.every4Hours": "4 saatte bir",
  "suggestions.twiceDay": "Günde iki kez",
  "suggestions.onceDay": "Günde bir kez",
  "suggestions.everyMinutes": {
    one: "Her {count} dakikada bir",
    other: "Her {count} dakikada bir",
  },
  "suggestions.yourBot": "Senin asistanın",
  "suggestions.title": "Önerilen sonraki adımlar",
  "suggestions.from": "Kaynak: {app}",
  "suggestions.connectedApp": "bağlı bir uygulama",
  "suggestions.openRecord": "Kaydı aç",
  "suggestions.startTask": "Görev olarak başlat",
  "suggestions.empty":
    "Şu an öneri yok. Arka plan araştırması açık asistanlar sonraki adımları burada önerir.",
  "suggestions.turnOnResearch": "Araştırmayı aç",
  "suggestions.researchDescription":
    "Bu asistan için sen açana kadar kapalıdır, yöneticin onu herkes için açmış olmadıkça. Açıkken dört saatte bir zaten okuyabildiği uygulamalara göz atar, gözden geçirmen için anılar oluşturur ve sonraki adımları önerir. Yalnızca okuyabilir: mesaj gönderemez, bir uygulamada hiçbir şeyi değiştiremez, tarayıcı ya da bilgisayar kullanamaz. Kapatırsan veya kaldırırsan öyle kalır.",
  "suggestions.researchTitle": "Arka plan araştırması",
  "suggestions.researchOff": "Arka plan araştırması kapalı.",
  "suggestions.turnOnDialog": "Arka plan araştırmasını aç",
  "suggestions.turnOnDescription":
    "Bir zamanlamaya göre okur ve önerilerini içinde bulunduğu bir kanala iletir.",
  "suggestions.deliverTo": "Önerilerin teslim edileceği yer",
  "suggestions.chooseChannel": "Bir kanal seç",
  "suggestions.howOften": "Ne sıklıkla",
  "suggestions.focus": "Neye bakılsın (isteğe bağlı)",
  "suggestions.off": "Kapalı",
  "suggestions.researchingNow": "Şu an araştırıyor",
  "suggestions.lastRan": "Son çalışma: {when}",
  "suggestions.turnOff": "Kapat",
  "reaching.linkSlack": "Slack'i bağla",
  "reaching.linkTeams": "Microsoft Teams'i bağla",
  "reaching.connectPhone": "Bir telefon bağla",
  "reaching.sumSlack": "Bir konuşmayı Slack'ten sürdür.",
  "reaching.sumTeams": "Bir konuşmayı Microsoft Teams'ten sürdür.",
  "reaching.sumSms": "Bir konuşmayı kısa mesajla sürdür.",
  "reaching.codeOnWay": "Bir doğrulama kodu yolda. Bitirmek için kodu gir.",
  "reaching.linkReady":
    "Bağlantı kodun gönderilmeye hazır. Tekrar görmek için bunu aç.",
  "reaching.smsNotSet":
    "Kısa mesajlar henüz kurulmadı. Önce bir yöneticinin bunları açması gerekiyor.",
  "reaching.notSet":
    "Henüz kurulmadı. Önce bir yöneticinin Slack ve Teams'i açması gerekiyor.",
  "reaching.pointerBefore":
    "Cihazların, son teslimatlar ve her tür güncellemenin nereye gittiği şurada:",
  "reaching.connected": "Bağlı hedefler",
  "reaching.noDestinations": "Bağlı hedef yok.",
  "reaching.optedOut":
    "STOP yazan bir mesaj gönderdin. Devam etmek için START yaz ve gönder.",
  "reaching.disconnect": "Bağlantıyı kes",
  "reaching.channelNote":
    "Başkalarının okuyabildiği bir Slack veya Teams kanalında asistan sana doğrudan mesajla yanıt verir.",
  "reaching.connectTitle": "Bir konuşma bağla",
  "reaching.oneAtATime":
    "Her hesap veya telefon numarası aynı anda tek bir konuşmayla çalışır. Burada bağlarsan, şu an bağlı olduğu konuşmadan alınıp buraya taşınır.",
  "reaching.conversation": "Konuşma",
  "reaching.chooseConversation": "Bir konuşma seç",
  "reaching.loadMore": "Daha fazla konuşma yükle",
  "reaching.phoneNumber": "Telefon numarası",
  "reaching.sendCode": "Doğrulama kodu gönder",
  "reaching.verificationCode": "Doğrulama kodu",
  "reaching.confirmPhone": "Telefonu onayla",
  "reaching.linkExpires": {
    one: "Bu mesajı {count} dakika içinde {platform} üzerindeki {product} uygulamasına gönder. Bu mesaj, o hesabı bu konuşmaya ve bu asistana bağlar.",
    other:
      "Bu mesajı {count} dakika içinde {platform} üzerindeki {product} uygulamasına gönder. Bu mesaj, o hesabı bu konuşmaya ve bu asistana bağlar.",
  },
  "responsibilities.new": "Yeni sorumluluk",
  "responsibilities.title": "Hedefler",
  "responsibilities.empty":
    "Henüz sorumluluk yok. “Yeni sorumluluk” ile bir tane ekle.",
  "responsibilities.emptyBot":
    "Bu asistanın henüz sorumluluğu yok. “Yeni sorumluluk” ile bir tane ekle.",
  "routines.skippedQuiet": "Atlandı: yeni bir şey yok {when}",
  "routines.status.skippedQuiet": "Atlandı: yeni bir şey yok",
  "routines.skipWhenQuiet.label": "Yeni bir şey yoksa atla",
  "routines.skipWhenQuiet.help":
    "Son çalışmadan beri yeni bir şey olmadıysa zamanlanmış çalışmayı ücretsiz atlar. E-postanı okuyan rutinler için değildir. «Şimdi çalıştır» her zaman çalışır.",
  "routines.skipWhenQuiet.aria":
    "{schedule} zamanlanmış rutini yeni bir şey yoksa atla",
  "routines.neverRun": "Henüz çalışmadı",
  "routines.running": "Çalışıyor…",
  "routines.missed": "Kaçırıldı: {when}",
  "routines.failed": "Başarısız: {when}",
  "routines.skipped": "Atlandı: {when}",
  "routines.ran": "Çalıştı: {when}",
  "routines.finished": "Bitti: {when}",
  "routines.noRuns": "Henüz çalıştırma yok.",
  "routines.runNow": "Şimdi çalıştır",
  "routines.triggered": "Tetiklendi",
  "routines.scheduled": "Planlandı",
  "routines.sweepChecked":
    "{product} bunları en son {when} kontrol etti. O yeniden başlayana kadar hiçbiri çalışmayacak. Bu devam ederse bir yöneticiye sor.",
  "routines.sweepNever":
    "{product} henüz rutinleri çalıştırmaya başlamadı, bu yüzden bunların hiçbiri çalışmayacak. Bir yöneticiden bunu kurmasını iste.",
  "routines.notRunning": "Rutinler çalışmıyor.",
  "routines.loadError": "Rutinlerin yüklenemedi. Sayfayı yenile.",
  "routines.emptyBot":
    "Bu asistanın henüz rutini yok. Ona “her hafta içi saat 9'da, bana gönder…” gibi bir şey sorarsan burada görünür.",
  "routines.empty":
    "Henüz rutin yok. Bir asistana “her hafta içi saat 9'da, bana gönder…” gibi bir şey sorarsan burada görünür.",
  "routines.enableAria": "{schedule} zamanlanmış rutini etkinleştir",
  "routines.channelGone": "Konuşma silindi",
  "routines.untitledChannel": "Adsız konuşma",
  "routines.due": "Zamanı geldi",
  "routines.next": "Sonraki: {when}",
  "routines.runNowTitle":
    "Şimdi, gerçekten çalıştırır. Asistan işi yapar ve konuşmada paylaşır.",
  "routines.pausedTurnOn": "Bu rutin duraklatıldı. Önce onu aç.",
  "routines.runNowAria": "{schedule} zamanlanmış rutini şimdi çalıştır",
  "routines.historyAria": "{schedule} zamanlanmış rutinin çalıştırma geçmişi",
  "routines.history": "Geçmiş",
  "routines.deleteAria": "{schedule} zamanlanmış rutini sil",
  "routines.deleteTitle": "“{schedule}” silinsin mi?",
  "routines.deleteDescription":
    "Bu rutin kalıcı olarak durur. Bunu geri alamazsın.",
  "routines.week": "Hafta",
  "routines.list": "Liste",
  "routines.nextRuns": "Sonraki çalıştırmalar",
  "routines.viewAria": "Görüntüle",
  "summary.nothingGranted": "Hiçbir şey verilmedi",
  "summary.skills": {
    one: "{count} beceri",
    other: "{count} beceri",
  },
  "summary.apps": {
    one: "{count} uygulama",
    other: "{count} uygulama",
  },
  "summary.everyonePublic": "Herkes (herkese açık)",
  "summary.notShared": "Paylaşılmıyor",
  "summary.specificPeople": "Belirli kişiler ve gruplar",
  "summary.onlyIn": "Yalnızca {product} içinde",
  "summary.nothingConnected": "Hiçbir şey bağlı değil",
  "summary.sources": {
    one: "{count} kaynak",
    other: "{count} kaynak",
  },
  "summary.researchOn": "Arka plan araştırması açık",
  "summary.researchOnAfter": "arka plan araştırması açık",
  "time.justNow": "az önce",
  "time.minutesAgo": {
    one: "{count} dk önce",
    other: "{count} dk önce",
  },
  "time.hoursAgo": {
    one: "{count} sa önce",
    other: "{count} sa önce",
  },
  "time.yesterday": "dün",
  "time.daysAgo": {
    one: "{count} gün önce",
    other: "{count} gün önce",
  },
  "time.weeksAgo": {
    one: "{count} hafta önce",
    other: "{count} hafta önce",
  },
  "time.recently": "yakın zamanda",
  // Stage 2f (D181): the approval rules, the responsibility dialog, the routine history, Passwords.
  "approvals.behaviour.allow": "Sormadan harekete geç",
  "approvals.behaviour.preApproved": "Önceden onaylıysa harekete geç",
  "approvals.behaviour.ask": "Harekete geçmeden önce sor",
  "approvals.behaviour.handOff": "Sana devret",
  "approvals.host.ask": "Her seferinde sor",
  "approvals.host.allow": "Her zaman izin ver",
  "approvals.host.never": "Asla",
  "approvals.teamRule": "{label} (ekip kuralı)",
  "approvals.matchOn": "{scope} üzerinde",
  "approvals.matchFor": "{bot} için",
  "approvals.locked": "Kilitli",
  "approvals.behaviourFor": "{tool} için davranış",
  "approvals.formLead":
    "Bir araç veya uygulama ve bir asistanın onu kullanmadan önce ne yaptığı.",
  "approvals.formHelp":
    "Her şeyle eşleşmek için * kullan. mcp/gmail/* her Gmail aracı anlamına gelir. *.example.com hedefi, o sitedeki her sayfa anlamına gelir.",
  "approvals.field.tool": "Araç veya uygulama",
  "approvals.field.effect": "Eylem türü",
  "approvals.field.scope": "Hedef",
  "approvals.field.scopeHint": "*, bir site, bir klasör, bir asistanın adı",
  "approvals.field.bot": "Asistan",
  "approvals.field.botHint": "* her asistan için",
  "approvals.field.behaviour": "Davranış",
  "approvals.saveRule": "Kuralı kaydet",
  "approvals.addRule": "Kural ekle",
  "approvals.rulesOff":
    "Bir yönetici kişisel kuralları kapattı. Seninkiler saklanır ama uygulanmaz.",
  "approvals.bot.lead":
    "Eşleşen kurallardan en kısıtlayıcı olan geçerlidir. “Sor” kuralı, “izin ver” kuralına üstün gelir. Her asistan için olan kurallar şurada:",
  "approvals.bot.settingsLink": "Ayarlar → Onaylar",
  "approvals.bot.title": "Kurallar",
  "approvals.bot.empty": "Bu asistan için kural yok.",
  "approvals.adminLead": "Ekip ayarları ve paylaşılan hesap istekleri şurada:",
  "approvals.adminLink": "Yönetici → Onaylar",
  "approvals.before.title": "Bir asistan harekete geçmeden önce",
  "approvals.before.askTitle": "Değişiklik yapmadan önce sor",
  "approvals.before.askLine":
    "Bir asistanın web sitelerinde, bağlı uygulamalarda ve dosyalarda yaptığı değişiklikleri sen incelersin.",
  "approvals.before.autoTitle": "Otomatik inceleme",
  "approvals.before.autoEnforced": "Bir yönetici bunu zorunlu kılıyor.",
  "approvals.before.autoLine":
    "Bir asistan hesaplarını etkileyebilecek veya bilgi paylaşabilecek bir şey yapmadan önce {product} bunu isteğinle ve kurallarınla karşılaştırır. Karar veremezse sana sorar.",
  "approvals.before.hostTitle": "Bilgisayarındaki komutlar",
  "approvals.before.hostLimited": "Bir yönetici bunu “{limit}” ile sınırlıyor.",
  "approvals.before.hostLine":
    "{product} masaüstü uygulaması yine de her komutu çalışmadan önce sana gösterir.",
  "approvals.every.lead":
    "Eşleşen kurallardan en kısıtlayıcı olan geçerlidir. “Sor” kuralı, “izin ver” kuralına üstün gelir. Ekip kuralları kilitlidir. Parolalar ve güvenlik ayarları her zaman sana devredilir; aşağıdan bir asistan için Full access'i açmadıkça ödemeler de öyle. Tek bir asistanın kuralları şurada:",
  "approvals.every.botPage": "o asistanın sayfası",
  "approvals.every.title": "Her asistan için kurallar",
  "approvals.every.empty": "Henüz kural yok.",
  "approvals.other.lead":
    "Bunlar açabildiğin hiçbir asistanla eşleşmiyor. Yine de eşleştikleri her asistan için geçerlidir. İstemediklerini kaldır.",
  "approvals.other.title": "Diğer asistanlar için kurallar",
  "approvals.page.description":
    "Asistanların bir şeyi değiştirmeden önce ne zaman soracağını seç. Buradaki kurallar hepsi için geçerlidir.",
  "approvals.admin.description":
    "Üyelerin asistanlarının harekete geçmeden önce neyi sorması gerektiği, herkes için kurallar ve paylaşılan hesapları kullanma istekleri.",
  "approvals.team.title": "Ekip ayarları",
  "approvals.team.enforce": "Herkes için otomatik incelemeyi zorunlu kıl",
  "approvals.team.custom": "Üyelerin kişisel kural belirlemesine izin ver",
  "approvals.team.hostTitle": "Üyelerin bilgisayarlarındaki komutlar, en fazla",
  "approvals.team.hostLine":
    "Bir üyenin kendi daha kısıtlayıcı ayarı yine geçerlidir.",
  "approvals.team.rulesLead":
    "Bunlar her üyenin asistanları için geçerlidir. Üyeler bunları değiştiremez.",
  "approvals.team.rulesTitle": "Ekip kuralları",
  "approvals.team.empty": "Ekip kuralı yok.",
  "approvals.team.addRule": "Ekip kuralı ekle",
  "approvals.shared.title": "Paylaşılan hesap istekleri",
  "approvals.shared.wants": "{bot}, paylaşılan {account} hesabını istiyor",
  "approvals.shared.why.refusedCall":
    "Bir eylem engellendi. Bu asistan onaylanandan daha fazla kişiye ulaşıyor.",
  "approvals.shared.why.publish":
    "Sahibi, ona kimlerin ulaşabileceğini genişletti.",
  "approvals.shared.why.trigger":
    "Sahibi, dışarıdan gelen mesajların onu yönlendirmesine izin veren bir tetikleyici ekledi.",
  "approvals.shared.why.grant": "Ona uygulamanın eylemleri verildi.",
  "approvals.shared.now": "Şimdi:",
  "approvals.shared.notApproved": "Onaylanmadı",
  "approvals.shared.asked": "İstenen:",
  "approvals.shared.approve": "Onayla",
  "approvals.shared.decline": "Reddet",
  "tasks.updated": "{ago} güncellendi",
  "routines.status.running": "Çalışıyor",
  "routines.status.succeeded": "Başarılı",
  "routines.status.failed": "Başarısız",
  "routines.status.skipped": "Atlandı",
  "routines.status.waiting": "Seni bekliyor",
  "routines.status.missed": "Kaçırıldı",
  "routines.history.empty":
    "Henüz çalışma yok. Bir rutin tetiklendiğinde veya sen Şimdi çalıştır'a bastıktan sonra burada bir çalışma görünür.",
  "routines.history.aBot": "Bir asistan",
  "routines.history.latest": {
    one: "En son {count} çalıştırma gösteriliyor.",
    other: "En son {count} çalıştırma gösteriliyor.",
  },
  "routines.history.deleted": "Sonradan silinmiş bir rutin",
  "routines.history.waitingNote":
    "Onayını bekliyor. Yanıtlamak için konuşmayı aç.",
  "responsibilities.status.completed": "Tamamlandı",
  "responsibilities.summary.paused":
    "Sen devam ettirene kadar hiçbir şey onu başlatmaz",
  "responsibilities.summary.trigger": "{kind} tetikleyici",
  "responsibilities.summary.starts": "{starts} ile başlar",
  "responsibilities.summary.asked": "İstendiğinde çalışır",
  "responsibilities.source.manual": "Elle",
  "responsibilities.source.schedule": "Zamanlama",
  "responsibilities.source.connector": "Bağlı uygulama",
  "responsibilities.progress": "İlerleme",
  "responsibilities.lastResult": "Son sonuç",
  "responsibilities.activeOn": "Olayları ve tetikleyicileri onu başlatır.",
  "responsibilities.activeOff": "Duraklatıldı. Tetikleyicileri onu başlatmaz.",
  "responsibilities.runNowLine":
    "Şimdi, gerçekten çalıştırır. Asistan işi yapar, paylaşım yapabilir ve eylemlerde bulunabilir.",
  "responsibilities.complete": "Tamamla",
  "responsibilities.completeLine":
    "Bitti olarak işaretle. Bundan sonra hiçbir şey onu başlatmaz.",
  "responsibilities.field.title": "Başlık",
  "responsibilities.field.instruction": "Talimat",
  "responsibilities.field.criteria": "Başarı ölçütleri",
  "responsibilities.events": "Olaylar",
  "responsibilities.saving": "Kaydediliyor…",
  "responsibilities.run.queued": "Sırada",
  "responsibilities.run.waiting":
    "{kind} bekliyor. Bu asistanın sayfasının üstünde veya konuşmada yanıtla.",
  "responsibilities.runs": "Çalıştırmalar",
  "responsibilities.viewRuns": "Çalıştırmaları gör",
  "responsibilities.hideRuns": "Çalıştırmaları gizle",
  "passwords.description":
    "Bir asistanı bir web sitesinde oturum açtırırken kaydettiğin girişler. Bir girişi kartsız yazılacak şekilde ayarlamadıysan her kullanımı sen onaylarsın ve bunlar konuşmalara eklenmez. Parola asistanın bilgisayarında yazılır; yalnızca ona emanet etmeye razı olduğun girişleri kaydet.",
  "passwords.saved": "Kayıtlı girişler",
  "passwords.loadError": "Parolaların yüklenemedi. Sayfayı yenile.",
  "passwords.off":
    "Bir yönetici kayıtlı parolaları kapattı. Girişlerin saklanır ama sunulmaz.",
  "passwords.empty":
    "Kayıtlı giriş yok. Bir asistanı bir web sitesinde oturum açtırırken Parolalara Kaydet'i seç.",
  "passwords.lastUsed": "son kullanım {date}",
  "passwords.neverUsed": "hiç kullanılmadı",
  "passwords.deleteAria": "{origin} için girişi sil",
  "passwords.noCard.open": "Kartsız yaz",
  "passwords.noCard.title": "Bu girişi kartsız yaz",
  "passwords.noCard.body":
    "Sohbette gönderdiğiniz bir mesajdan sonra, seçtiğiniz üye {origin} sitesine giriş yapmak istediğinde bu girişi FreeDuet yazar. Siz hiçbir şeye basmazsınız.",
  "passwords.noCard.cost":
    "Bilgisayarı şimdi sıfırlanır ve tüm sitelerden çıkış yapar. Bu açıkken komut çalıştırmaz, sayfa denetlemez ve sayfa oluşturmaz. Bu, üyeyi kullanan herkes için geçerlidir ve onlar da üyenin açık kalan oturumlarını kullanabilir.",
  "passwords.noCard.risk":
    "Parola üyenin bilgisayarında, üyenin seçtiği bir sayfaya yazılır. Bunu yalnızca ona emanet etmeye hazır olduğunuz bir giriş için açın.",
  "passwords.noCard.member": "Üye",
  "passwords.noCard.confirm": "Sıfırla ve aç",
  "passwords.noCard.on": "{member} için kartsız yazılıyor",
  "passwords.noCard.unfinished":
    "Tamamlanmadı. Yeniden deneyene ya da kapatana kadar {member} komut çalıştırmaz.",
  "passwords.noCard.failed":
    "{member} için son deneme giriş yapamadı, bu yüzden size yeniden soruluyor. Bir kez daha denemek için kapatıp açın.",
  "passwords.noCard.retry": "Yeniden dene",
  "passwords.noCard.off": "Kapat",
  "passwords.noCard.offBody":
    "{member} adlı üyenin bilgisayarı sıfırlanır ve tüm sitelerden çıkış yapar. Sonra yeniden komut çalıştırabilir.",
  "passwords.noCard.offConfirm": "Sıfırla ve kapat",
  "passwords.noCard.orphan":
    "Kayıtlı giriş silindi. {member} hâlâ komut çalıştırmıyor.",
  "passwords.noCard.loadError": "Kartsız yazma ayarları yüklenemedi.",
  "settings.notificationsPage":
    "Yanında olmadığında asistanlarının güncellemelerinin sana nereden ulaştığı. Her asistanın ne kadar gönderdiğini kendi sayfasında ayarlarsın.",
  "fullaccess.label.noPayments": "Ödemesiz Full access",
  "fullaccess.label.full": "Full access",
  "fullaccess.off": "Kapalı",
  "fullaccess.description":
    "Varsayılan olarak güvenli: asistanların göndermeden, ödeme yapmadan, imzalamadan, rezervasyon yapmadan veya silmeden önce sana sorar. Her asistan için bunları sormadan yapmasına izin vermeyi seçebilirsin.",
  "fullaccess.offTerm": "Kapalı:",
  "fullaccess.offText":
    "asistan göndermeden, ödeme yapmadan, imzalamadan, rezervasyon yapmadan veya silmeden önce sorar.",
  "fullaccess.noPaymentsTerm": "Ödemesiz Full access:",
  "fullaccess.noPaymentsText":
    "sormadan gönderir, imzalar, rezervasyon yapar ve siler. Ödemeler ve satın almalar yine sana sorulur.",
  "fullaccess.fullTerm": "Full access:",
  "fullaccess.fullText":
    "ayrıca sormadan ödeme yapar ve satın alır. Harcama sınırları gelene kadar tutar için bir sınır yoktur (v0.4 için planlandı).",
  "fullaccess.askTitle": "{name} için {label} verilsin mi?",
  "fullaccess.give": "{label} ver",
  "fullaccess.full.p1":
    "{name} önce sana sormadan gönderecek, ödeme yapacak, imzalayacak, rezervasyon yapacak ve silecek. Bir e-posta ya da web sayfası gibi okuduklarına göre hareket edebilir; bu yüzden bunu yalnızca bu konuda ona güveniyorsan aç.",
  "fullaccess.full.p2":
    "Ödeyebileceği tutarın bir sınırı yok: harcama sınırları henüz yok (v0.4 için planlandı). Ödemelerin ve satın almaların sana sormaya devam etmesi için bunun yerine Ödemesiz Full access'i seç.",
  "fullaccess.full.p3":
    "Parolalar ve güvenlik ayarları yine senin onayını gerektirir. Otomatik bir gözden geçirici kuruluysa, gözden geçiriciyi kapatmış olsan bile üyenin kendi bilgisayarında çalıştırdığı her komutu ve betiği bir kez de o okur; hiçbiri kurulu değilse komutlar okunmaz. Bu, kendi sohbetlerinde istediklerin için geçerlidir; rutinler ve check-in'ler için geçerli değildir. İstediğin zaman kapatabilirsin ve hemen durur.",
  "fullaccess.noPayments.p1":
    "{name} önce sana sormadan gönderecek, imzalayacak, rezervasyon yapacak ve silecek. Ödemeler ve satın almalar yine sana sorulur. Bir e-posta ya da web sayfası gibi okuduklarına göre hareket edebilir; bu yüzden bunu yalnızca bu konuda ona güveniyorsan aç.",
  "fullaccess.noPayments.p2":
    "Uygulama bir ödemeyi yerleşik kontrolleriyle tanır; bu yüzden yalnızca bir ödemeden söz eden bir mesaj da sorabilir, olağandışı yazılmış bir ödeme ise yakalanmayabilir. Parolalar ve güvenlik ayarları yine senin onayını gerektirir. Otomatik bir gözden geçirici kuruluysa, gözden geçiriciyi kapatmış olsan bile üyenin kendi bilgisayarında bir parola, bir güvenlik ayarı ya da bu yolla yapılan bir ödeme için çalıştırdığı her komutu ve betiği bir kez de o okur; hiçbiri kurulu değilse komutlar okunmaz. Bu, kendi sohbetlerinde istediklerin için geçerlidir; rutinler ve check-in'ler için geçerli değildir. İstediğin zaman kapatabilirsin ve hemen durur.",
  "fullaccess.noBots": "Henüz asistan yok.",
  "fullaccess.legend": "{name} için erişim",
  "fullaccess.radioAria": "{name} için {label}",
  "fullaccess.summary.off":
    "Göndermeden, ödeme yapmadan, imzalamadan, rezervasyon yapmadan veya silmeden önce sorar.",
  "fullaccess.summary.noPayments":
    "Sormadan hareket eder; yalnızca ödemeler ve satın almalar yine sana sorulur. {since} tarihinden beri.",
  "fullaccess.summary.full":
    "Ödemeler dahil sormadan hareket eder, tutar için sınır yoktur. {since} tarihinden beri.",
  "fullaccess.doneTitle": "Sormadan yapılanlar",
  "fullaccess.doneDescription":
    "Full access'i olan bir asistanın sana sormadan yaptıkları, en yeniden başlayarak.",
  "fullaccess.nothingYet": "Henüz yok.",
  "fullaccess.all.title": "Otomatik mod",
  "fullaccess.all.description":
    "Full access'i (sormadan hareket etme izni) tüm asistanlar için tek seferde ayarla, tek tek değil. Bu, aşağıdaki her asistanın kendi seçimini yalnızca senin için ayarlar. Sonra istediğin asistanı yine değiştirebilirsin.",
  "fullaccess.all.open": "Tüm asistanlar için ayarla",
  "fullaccess.all.dialogDescription":
    "Tek bir asistan için olanla aynı üç seçenek. Parolalar ve güvenlik ayarları yine senin onayını gerektirir; bu yalnızca kendi sohbetlerinde istediklerin için geçerlidir.",
  "fullaccess.all.off": "Kapalı",
  "fullaccess.all.noPayments": "Ödemesiz otomatik",
  "fullaccess.all.full": "Tamamen otomatik",
  "fullaccess.all.offText":
    "Her asistan göndermeden, ödeme yapmadan, imzalamadan, rezervasyon yapmadan veya silmeden önce yeniden sorar.",
  "fullaccess.all.noPayments.p1":
    "Her asistan, sana önce sormadan gönderecek, imzalayacak, rezervasyon yapacak ve silecek. Ödemeler ve satın almalar yine sana sorulur. Bir asistan, okuduğu e-posta ya da web sayfası gibi şeylere göre hareket edebilir. Bu yüzden bunu yalnızca hepsine bu konuda güveniyorsan seç.",
  "fullaccess.all.full.p1":
    "Her asistan, sana önce sormadan gönderecek, ödeme yapacak, imzalayacak, rezervasyon yapacak ve silecek. Bir asistan, okuduğu e-posta ya da web sayfası gibi şeylere göre hareket edebilir. Bu yüzden bunu yalnızca hepsine bu konuda güveniyorsan seç.",
  "fullaccess.all.fullWarning": "Uyarı: tüm asistanlar için tamamen otomatik",
  "fullaccess.all.understood":
    "Anladım; her asistanın, ödemeler dahil, sormadan hareket etmesini istiyorum.",
  "fullaccess.all.later":
    "Sonradan eklediğin bir asistan, ayarlanana kadar bu seçenek kapalı başlar.",
  "fullaccess.all.apply": "Uygula: {label}",
  "approvals.audience.owner": "Yalnızca sahibi",
  "approvals.audience.team": "Herkes",
  "approvals.audience.outside": ", ve dışarıdan gelen girdi",
  "approvals.audience.nobody": "Kimse belirtilmemiş",
  "approvals.audience.groups": {
    one: "{names} grubu",
    other: "{names} grupları",
  },
  "approvals.audience.people": { one: "{count} kişi", other: "{count} kişi" },
  "approvals.audience.join": "{a} ve {b}",
  "approvals.card.waiting": "Senin OK'ini bekliyor",
  "approvals.card.waitingAria": "Onayını bekliyor",
  "approvals.card.needsYou": "Senin kararını bekliyor: {title}",
  "approvals.card.handedToYou": "Sana devredildi: {reason}",
  "approvals.card.refuse": "Reddet",
  "approvals.card.allowOnce": "Bir kez izin ver",
  "approvals.card.alwaysAllow": "Her zaman izin ver",
  "approvals.card.dontDoIt": "Yapma",
  "approvals.card.iDidIt": "Bunu kendim yaptım",
  "approvals.card.details": "Ayrıntılar",
  "approvals.card.showLess": "Daha az göster",
  "approvals.card.showAll": "{count} karakterin tümünü göster",
  "approvals.card.receipt.allowOnce": "Senin tarafından bir kez izin verildi",
  "approvals.card.receipt.allowAlways": "Her zaman izin verildi",
  "approvals.card.receipt.deny": "Senin tarafından reddedildi",
  "approvals.card.receipt.handled": "Bunu kendin yaptın",
  "approvals.card.outcome.sent": "Gönderildi",
  "approvals.card.outcome.done": "Tamamlandı",
  "approvals.card.outcome.didntWork": "Çalışmadı",
  "approvals.card.outcome.refused": "Reddedildi",
  "approvals.card.outcome.allowed": "İzin verildi",
  "approvals.view.field.to": "Kime",
  "approvals.view.field.cc": "Bilgi",
  "approvals.view.field.bcc": "Gizli kopya",
  "approvals.view.field.subject": "Konu",
  "approvals.view.field.rule": "Kural",
  "approvals.view.field.happens": "Ne olacak",
  "approvals.view.field.add": "Ekle",
  "approvals.view.field.remove": "Kaldır",
  "approvals.view.field.messages": "Mesajlar",
  "approvals.view.field.notFound": "Bulunamadı",
  "approvals.view.unknownSender": "Bilinmeyen gönderen",
  "approvals.view.noSubject": "(konu yok)",
  "approvals.view.tool.writeFile": "Dosya yaz",
  "approvals.view.tool.readFile": "Dosya oku",
  "approvals.view.tool.listFiles": "Dosyaları listele",
  "approvals.view.tool.downloadFile": "Dosya indir",
  "approvals.view.tool.runCommand": "Komut çalıştır",
  "approvals.view.tool.createRoutine": "Rutin oluştur",
  "approvals.view.tool.updateRoutine": "Rutini değiştir",
  "approvals.view.tool.deleteRoutine": "Rutini sil",
  "approvals.view.tool.createTrigger": "Tetikleyici oluştur",
  "approvals.view.app.routines": "Rutinler",
  "approvals.view.cron.daily": "Her gün saat {time}",
  "approvals.view.cron.weekly": "Her hafta {day}, saat {time}",
  "approvals.view.cron.weekdays": "Pazartesiden cumaya, saat {time}",
  "approvals.view.routine.instruction": "Talimat",
  "approvals.view.routine.schedule": "Zamanlama",
  "approvals.view.routine.timezone": "Saat dilimi",
  "approvals.view.routine.timezoneUtcDefault": "UTC (saat dilimi belirtilmedi)",
  "approvals.view.routine.channel": "Kanal",
  "approvals.view.routine.enabled": "Açık",
  "approvals.view.routine.skipWhenQuiet": "Yeni bir şey yoksa atla",
  "approvals.view.routine.kind": "Tür",
  "approvals.view.routine.listens": "Dinlediği",
  "approvals.view.routine.field": "Alan",
  "approvals.view.routine.equals": "Eşittir",
  "approvals.view.routine.repository": "Depo",
  "approvals.view.routine.senders": "Gönderenler",
  "approvals.view.routine.team": "Takım",
  "approvals.view.routine.mode": "Mod",
  "approvals.view.routine.channels": "Kanallar",
  "approvals.view.routine.phrases": "İfadeler",
  "approvals.view.routine.reactions": "Tepkiler",
  "approvals.view.arg.path": "Yol",
  "approvals.view.arg.contents": "İçerik",
  "approvals.view.arg.url": "URL",
  "approvals.view.arg.query": "Sorgu",
  "approvals.view.arg.name": "Ad",
  "approvals.view.arg.file": "Dosya",
  "approvals.view.arg.folder": "Klasör",
  "approvals.view.arg.command": "Komut",
  "access.req.title": "İstekler",
  "access.req.loadError": "Erişim istekleri yüklenemedi. Sayfayı yenile.",
  "access.req.descApp":
    "Bu uygulamayı isteyen kişiler. Onayla, istediklerini hemen yapar.",
  "access.req.descAll":
    "Bir uygulamanın açılmasını, bir asistana verilmesini veya bağlanmasını isteyen kişiler. Onayla, istediklerini hemen yapar.",
  "access.req.aBot": "bir asistan",
  "access.req.theBot": "asistan",
  "access.req.somebody": "Birisi",
  "access.req.enable": "{bot} için {app} uygulamasını aç",
  "access.req.grantMore":
    "{bot} için {app} uygulamasından daha fazlasını ver: {list}",
  "access.req.grant": "{bot} için {app} uygulamasını ver",
  "access.req.connectShared": "Paylaşılan {app} hesabını bağla",
  "access.req.asked": "{who} {when} istedi{forBot}.",
  "access.req.forBot": ", {bot} için",
  "access.req.approving": "Onaylanıyor…",
  "access.req.botPage": "{app} altındaki asistan sayfası",
  "access.req.toolRead": "{name} (salt okunur)",
  "access.req.toolWrite": "{name} (bir şeyi değiştirir)",
  "access.req.gives":
    "Onaylamak, {bot} için tam olarak şu araçları verir, başka hiçbir şey vermez: {list}.",
  "access.req.readOnly":
    "Onaylamak, {bot} için yalnızca {app} uygulamasının salt okunur eylemlerini verir. Diğerlerini {page} sayfasında seç.",
  "access.req.canSend": {
    one: "{names} kişinin adına gönderebilir.",
    other: "{names} her biri kişinin adına gönderebilir.",
  },
  "access.req.unreviewed": {
    one: "Gözden geçirilmiş hiçbir liste {names} aracının {app} içinde ne yaptığını söylemiyor; bu yüzden kişinin adına gönderebilir.",
    other:
      "Gözden geçirilmiş hiçbir liste {names} araçlarının {app} içinde ne yaptığını söylemiyor; bu yüzden her biri kişinin adına gönderebilir.",
  },
  "access.req.neverGives": {
    one: "Onaylamak asla böyle bir araç vermez: ayarlarda, {page} sayfasında izin ver.",
    other:
      "Onaylamak asla böyle araçlar vermez: ayarlarda, {page} sayfasında izin ver.",
  },
  "access.req.and": "{a} ve {b}",
  "passwords.saveTo": "Parolalara Kaydet",
  "passwords.httpsOnly":
    "Kayıtlı girişler yalnızca https adreslerinde kullanılır, çünkü http ile parolayı yol üzerindeki başkaları okuyabilir.",
  "passwords.exampleKey":
    "Bu kurulum hâlâ herkese açık örnek anahtarı kullanıyor: yeni giriş kaydedilmez ve veritabanının bir kopyasına sahip olan herkes kayıtlı bir parolayı okuyabilir. Anahtarı değiştirmek için FreeDuet'i durdur, openbot klasöründe bun scripts/rekey-vault.ts komutunu çalıştır ve adımlarını izle. Anahtarı elle değiştirme: kayıtlı girişler artık açılmaz.",
  "responsibilities.run.waitKind.approval": "Onayını",
  "responsibilities.run.waitKind.question": "Yanıtını",
  "responsibilities.run.waitKind.handoff": "Devralmanı",
  "responsibilities.run.waitKind.signIn": "Oturum açmanı",
  "responsibilities.run.waitKind.other": "Seni",
  "responsibilities.new.description":
    "Süren bir hedef. Asistan, seçtiğin konuşmada bunun üzerinde çalışır.",
  "responsibilities.new.chooseConversation": "Bir konuşma seç",
  "responsibilities.new.loadMore": "Daha fazla konuşma yükle",
  "responsibilities.new.titleExample": "Müşteri raporunu güncel tut",
  "responsibilities.new.criteriaExample":
    "Rapor, mevcut çeyreğin grafiğini ve bir kaynak bağlantısını içerir.",
  "responsibilities.new.eventSource": "Olay kaynağı",
  "responsibilities.new.source.none": "İstendiğinde çalıştır",
  "responsibilities.new.githubHelp":
    "Olaylar, {link} içinde bağladığın depolardan gelir.",
  "responsibilities.new.eventType": "Olay türü",
  "responsibilities.new.creating": "Oluşturuluyor…",
  "responsibilities.new.create": "Sorumluluk oluştur",
  "triggers.kind.email": "E-posta",
  "triggers.help.webhook":
    "Bu URL'ye Authorization başlığıyla ya da Standard Webhooks imza başlıklarıyla JSON olarak POST gönder. 200, alındığı anlamına gelir; çalıştırmanın bittiği anlamına gelmez.",
  "triggers.help.github":
    "Deponun Settings → Webhooks bölümünde payload URL'yi bu URL, content type'ı application/json ve secret'ı anahtar olarak ayarla.",
  "triggers.help.linear":
    "Linear'da Settings → API → Webhooks: URL'yi ayarla, sonra Linear'ın gösterdiği signing secret'ı buraya yapıştır.",
  "triggers.help.sentry":
    "Bir Sentry iç entegrasyonunda webhook URL'sini ayarla, sonra entegrasyonun client secret'ını buraya yapıştır.",
  "triggers.help.pagerduty":
    "PagerDuty'de Integrations → Generic Webhooks (v3): URL'yi ayarla, sonra oluşturulurken gösterilen secret'ı buraya yapıştır.",
  "triggers.help.email":
    "Bir çalıştırmayı başlatmak için bu adrese posta gönder ya da ilet.",
  "triggers.help.slack":
    "Bu asistanın aldığı Slack olaylarında başlar. Tetikleyiciyi eklemeden önce gönderilen mesajlar yok sayılır.",
  "triggers.slack.mention": "Asistandan söz edilir",
  "triggers.slack.phrase": "Bir mesaj bir ifade içerir",
  "triggers.slack.reaction": "Bir tepki eklenir",
  "triggers.slack.message": "Herhangi bir mesaj",
  "triggers.f.inChannels": "{channels} içinde",
  "triggers.f.everyChannel": "asistanın bulunduğu her kanalda",
  "triggers.f.mention": "asistandan söz edildiğinde",
  "triggers.f.anyMessage": "herhangi bir mesajda",
  "triggers.f.phrases": "{phrases} içeren mesajlarda",
  "triggers.f.or": " veya ",
  "triggers.f.reactions": "tepkilerde",
  "triggers.f.slack": "{what} {where} (çalışma alanı {team})",
  "triggers.f.events": "olaylar {types}",
  "triggers.f.everyEvent": "her olay",
  "triggers.f.where": "{path} = {equals} olduğunda",
  "triggers.f.from": "{from} tarafından",
  "triggers.f.fromSenders": "{senders} tarafından (doğrulanmış)",
  "triggers.title": "Tetikleyiciler",
  "triggers.add": "Tetikleyici ekle",
  "triggers.notActive.paused":
    "Bu sorumluluk duraklatıldı. Tetikleyicileri onu başlatmaz.",
  "triggers.notActive.completed":
    "Bu sorumluluk tamamlandı. Tetikleyicileri onu başlatmaz.",
  "triggers.none":
    "Tetikleyici yok. Şimdi çalıştır'a bastığında ya da yukarıdaki olaylarda çalışır.",
  "triggers.removeForGood": "Kalıcı olarak kaldır",
  "triggers.keep": "Tut",
  "triggers.runOnAria": "Bu {kind} tetikleyicisinde çalıştır",
  "triggers.postTo": "POST gönderilecek adres",
  "triggers.copyUrl": "URL'yi kopyala",
  "triggers.copyAddress": "Adresi kopyala",
  "triggers.emailOff":
    "E-posta {product} içinde henüz kurulmadı; bu yüzden bu adres posta alamaz. Bir yöneticinin bunu açması gerekir.",
  "triggers.key": "Anahtar",
  "triggers.copyKey": "Anahtarı kopyala",
  "triggers.copyHeader": "Başlığı kopyala",
  "triggers.showKey": "Anahtarı göster",
  "triggers.replaceKey": "Anahtarı değiştir",
  "triggers.secretSaved": "Signing secret kaydedildi",
  "triggers.secretWaiting": "Signing secret bekleniyor",
  "triggers.secret": "Signing secret",
  "triggers.pasteNew": "Değiştirmek için yeni bir secret yapıştır",
  "triggers.paste": "Signing secret'ı yapıştır",
  "triggers.saveSecret": "Secret'ı kaydet",
  "triggers.addDescription":
    "{product} dışında, bu sorumluluğu başlatan bir şey.",
  "triggers.slackTeam": "Slack takım kimliği",
  "triggers.fireOn": "Tetikleme koşulu",
  "triggers.phrases": "İfadeler (virgülle ayrılmış)",
  "triggers.reactions": "Tepkiler (boş: hepsi)",
  "triggers.channelIds":
    "Kanal kimlikleri (boş: asistanın bulunduğu tüm kanallar)",
  "triggers.eventTypes": "Olay türleri",
  "triggers.onlyWhen": "Yalnızca şu alan",
  "triggers.equals": "şuna eşitse",
  "triggers.repository": "Depo (isteğe bağlı)",
  "triggers.senders": "İzin verilen göndericiler (boş: hiç kimse)",
  "triggers.secretLater": "Signing secret (sonra eklenebilir)",
  "triggers.adding": "Ekleniyor…",
  "triggers.addKind": "{kind} tetikleyicisi ekle",
  "triggers.example.webhook": "deploy.finished (boş: hepsi)",
  "routines.cal.intro":
    "Açık olan rutinler için önümüzdeki {days} gün. Saatler senin saat diliminde.",
  "routines.cal.none": "Henüz rutin yok, bu yüzden planlanmış bir şey yok.",
  "routines.cal.noneOn":
    "Bu rutinlerin hiçbiri açık değil, bu yüzden hiçbiri çalışmayacak.",
  "routines.cal.nothing": "Önümüzdeki {days} günde planlanmış bir şey yok.",
  "routines.cal.truncated":
    "Bu {days} günün yalnızca ilk {max} çalıştırması listelendi.",
  "routines.cal.paused": {
    one: "{count} rutin duraklatıldı, bu yüzden burada listelenmedi. Ne zaman çalıştığını görmek için birini aç.",
    other:
      "{count} rutin duraklatıldı, bu yüzden burada listelenmedi. Ne zaman çalıştığını görmek için birini aç.",
  },
  "routines.week.nothing":
    "Bu haftanın geri kalanı için planlanmış bir şey yok.",
  "routines.week.label": "Bu hafta",
  "routines.week.today": "bugün",
  "routines.week.now": "Şimdi, {time}",
  "routines.week.next": "Sıradaki:",
  "routines.week.nothingElse": "Bu hafta başka planlanmış bir şey yok.",
  "routines.week.truncated":
    "Önümüzdeki günlerin yalnızca ilk çalıştırmaları listelendi; bu yüzden çok sık çalışan bir rutin her gün görünmeyebilir.",
  "routines.week.historyError":
    "Daha önce gerçekleşen çalıştırmalar yüklenemedi, bu yüzden gösterilmiyor.",
  "routines.week.note":
    "Saatler senin saat diliminde. Saatte birden sık çalışan bir rutin, gün için tek bir blok olarak görünür.",
  "routines.week.summary": "{count} çalıştırma, her ~{minutes} dk",
  "routines.week.gone": "{label}, konuşma silindi",
  "routines.card.label": "Rutin",
  "routines.card.cancelled": "Rutin iptal edildi",
  "routines.card.readError": "Bu rutin okunamadı.",
  "routines.card.reading": "Bu rutin okunuyor…",
  "routines.card.gone": "Bu rutin artık yok",
  "routines.card.cannotSend":
    "Bu konuşma şu anda mesaj kabul edemiyor. Değişikliği aşağıdaki mesaj kutusuna yaz.",
  "routines.card.confirm": "Bu rutin iptal edilsin mi?",
  "routines.card.yes": "Evet, iptal et",
  "routines.card.no": "Hayır, tut",
  "routines.card.pause": "Duraklat",
  "routines.card.resume": "Sürdür",
  "routines.card.edit": "Düzenle",
  "routines.card.whatChange": "Ne değişmeli?",
  "routines.card.send": "Değişikliği gönder",
  "routines.card.writeBelow": "Değişikliği aşağıdaki mesaj kutusuna yaz.",
  "routines.card.close": "Kapat",
  "admin.boundaries.title": "Sınırlar",
  "admin.boundaries.descLead":
    "Bir asistanın bilgisayarıyla neler yapabileceği ve neler yapamayacağı. Her eylem gerçekleşmeden önce kontrol edilir. Reddedilenler,",
  "admin.boundaries.descAudit": "Denetim",
  "admin.boundaries.descTail":
    "bölümünde, onları reddeden kuralla birlikte görünür.",
  "admin.boundaries.whenTitle": "Bir kural eşleştiğinde",
  "admin.boundaries.whenDesc":
    "Eylemi durdur, ya da kaydet ve geçmesine izin ver. Kaydetmek, bir kuralı hiçbir şeyi reddetmeden önce gerçek etkinlik üzerinde denemeni sağlar.",
  "admin.boundaries.modeEnforce": "Eylemi durdur",
  "admin.boundaries.modeRecord": "Kaydet ve izin ver",
  "admin.boundaries.modeEnforceNote":
    "Asistan durdurulur ve hangi kuralın onu reddettiği söylenir.",
  "admin.boundaries.modeRecordNote":
    "Hiçbir şey durdurulmaz. Her eşleşme, reddedilmiş gibi kaydedilir.",
  "admin.boundaries.neverTitle": "Asistanlar asla yapamaz",
  "admin.boundaries.neverLead":
    "Önce kontrol edilir. Bir eşleşme eylemi durdurur ve asistana hangi kuralın onu reddettiği söylenir. Kurallar CEL ile yazılır. Şunları kontrol edebilirler:",
  "admin.boundaries.neverMid1": ", öğe, basılan",
  "admin.boundaries.neverMid2": ", dosya, çalıştırılan",
  "admin.boundaries.neverMid3": "ve harici araçlar için",
  "admin.boundaries.neverMid4": "değerleri.",
  "admin.boundaries.neverMid5": "çalıştırmayı neyin başlattığını söyler:",
  "admin.boundaries.neverTail":
    "Zamanlanmış bir çalıştırma sahibi olarak davranır, bu yüzden",
  "admin.boundaries.neverTail2":
    "tek başına bunu söyleyemez. Değerlendirilemeyen bir kural eşleşme sayılır. Bir yazım hatası asla bir eylemin geçmesine izin vermez.",
  "admin.boundaries.or": "veya",
  "admin.boundaries.noRules":
    "Kural yok. Her eyleme izin verilir ve kaydedilir.",
  "admin.boundaries.remove": "Kaldır",
  "admin.boundaries.ruleLabel": "CEL ile yazılmış bir kural",
  "admin.boundaries.testing": "Test ediliyor…",
  "admin.boundaries.testFirst": "Önce test et",
  "admin.boundaries.addRule": "Kural ekle",
  "admin.boundaries.preset.form": "Asla form gönderme",
  "admin.boundaries.preset.formCost":
    "Asistanın başka yerlerde Enter'a basmasını da engeller. Bir form, herhangi bir alanda Enter ile gönderilebilir. Bir menüden ya da tarih alanından seçim yapmayı kapsamaz; bunların değişikliği bir formu kendiliğinden gönderebilir.",
  "admin.boundaries.preset.password": "Asla parola alanına yazma",
  "admin.boundaries.preset.passwordCost":
    "Etiketi farklı olan bir parola kutusu kapsanmaz. Kural etiketle eşleşir.",
  "admin.boundaries.preset.social": "Sosyal medyadan uzak dur",
  "admin.boundaries.preset.socialCost":
    "Yalnızca bu iki ana makine. Başka yerden oraya yönlendiren bir bağlantıya izin verilir.",
  "admin.boundaries.otherwiseTitle": "Aksi halde yapabilirler",
  "admin.boundaries.otherwiseDesc":
    "Yukarıdaki listenin yakalamadığı her şey için geçerlidir. Burada boş bir liste hiçbir şeye izin vermez ve her eylem reddedilir.",
  "admin.boundaries.allowAll": "true, yukarıda reddedilmeyen her şey",
  "admin.boundaries.saved":
    "Kaydedildi. Herhangi bir asistanın bir sonraki eylemi için geçerli olur.",
  "admin.boundaries.footer":
    "Değişiklikler herhangi bir asistanın bir sonraki eylemi için geçerli olur. Yeniden başlatmadan sonra da kalır.",
  "admin.boundaries.dry.none":
    "Test edilecek kayıtlı bilgisayar eylemi henüz yok. Kural geçerli. Asistanlar harekete geçtikten sonra neyi yakaladığını göreceksin.",
  "admin.boundaries.dry.zero":
    "Kaydedilen son {scanned} eylemde test edildi. Bu kural hiçbirini reddetmezdi. Yine de gelecekteki eylemlerle eşleşebilir.",
  "admin.boundaries.dry.some":
    "Kaydedilen son {scanned} eylemde test edildi. Bu kural {refused} tanesini reddederdi.",
  "admin.boundaries.dry.wouldRefuse": "Reddederdi",
  "admin.boundaries.dry.wouldAllow": "Şimdi izin verirdi",
  "admin.boundaries.dry.on": "“{name}” üzerinde",
  "admin.boundaries.dry.running": "çalıştırıyor",
  "admin.boundaries.dry.touching": "{file} dosyasına dokunuyor",
  "admin.boundaries.dry.first":
    "İlk {shown} gösteriliyor. Yukarıdaki sayı kontrol edilen her şeyi kapsar.",
  "admin.people.title": "Kişiler",
  "admin.people.desc":
    "Giriş yapmış herkes. Yöneticiler bu ekranları açabilir. Diğer herkes asistanlarla konuşur.",
  "admin.people.whoTitle": "Kimler burada",
  "admin.people.whoDesc":
    "INITIAL_ADMIN_EMAILS içindeki adresler her zaman yöneticidir. Bunları buradan değiştiremezsin.",
  "admin.people.stopped": {
    one: "{count} bilgisayar durduruldu",
    other: "{count} bilgisayar durduruldu",
  },
  "admin.people.stoppedFailed": ". {failed} tanesi durdurulamadı",
  "admin.people.disksKept": ". Diskleri korunur.",
  "admin.people.searchLabel": "Kişi ara",
  "admin.people.searchPlaceholder": "Ada veya adrese göre ara",
  "admin.people.loadError": "Kişiler yüklenemedi. Sayfayı yenile.",
  "admin.people.noMatch": "“{query}” ile eşleşen kimse yok.",
  "admin.people.nobody":
    "Henüz kimse giriş yapmadı. Kişiler giriş yapınca burada görünür.",
  "admin.people.lastSignedIn": "son giriş {date}",
  "admin.people.neverSignedIn": "hiç giriş yapmadı",
  "admin.people.noProvider": "sağlayıcı yok",
  "admin.people.accessRemoved": "Erişim kaldırıldı",
  "admin.people.adminByConfig": "Yapılandırmadan yönetici",
  "admin.people.stopComputers": "Bilgisayarları durdur",
  "admin.people.restore": "Geri yükle",
  "admin.people.remove": "Kaldır",
  "admin.people.adminSwitch": "Yönetici: {email}",
  "admin.people.loading": "Yükleniyor…",
  "admin.people.showMore": "Daha fazla göster",
  "admin.boundaries.and": "ve",
  "admin.credentials.title": "Kimlik bilgileri",
  "admin.credentials.add": "Kimlik bilgisi ekle",
  "admin.credentials.desc":
    "Bu kurulumun anahtarları ve belirteçleri. {product}, kaydedilen bir sırrı bir daha asla göstermez.",
  "admin.credentials.dialogDesc":
    "Bu kurulum için kaydedilir. Sırrı bir daha göremezsin.",
  "admin.credentials.type": "Tür",
  "admin.credentials.model": "Model",
  "admin.credentials.connector": "Bağlayıcı",
  "admin.credentials.provider": "Sağlayıcı",
  "admin.credentials.keyId": "Anahtar kimliği",
  "admin.credentials.secret": "Sır",
  "admin.credentials.replaces":
    "Bu anahtarın zaten etkin bir kimlik bilgisi var. Kaydetmek onu değiştirir ve eskisini iptal eder.",
  "admin.credentials.saveError": "Kimlik bilgisi kaydedilemedi. Tekrar dene.",
  "admin.credentials.cancel": "Vazgeç",
  "admin.credentials.saving": "Kaydediliyor…",
  "admin.credentials.save": "Kimlik bilgisini kaydet",
  "admin.credentials.savedTitle": "Kayıtlı kimlik bilgileri",
  "admin.credentials.loadError":
    "Kimlik bilgileri yüklenemedi. Sayfayı yenile.",
  "admin.credentials.empty":
    "Henüz kimlik bilgisi yok. Kimlik bilgisi ekle ile bir tane ekle.",
  "admin.credentials.revoked": "iptal edildi",
  "admin.credentials.active": "etkin",
  "admin.credentials.revoke": "İptal et",
  "admin.idp.title": "Kimlik sağlayıcılar",
  "admin.idp.add": "Sağlayıcı ekle",
  "admin.idp.desc":
    "Şirketinin kendi SAML veya OpenID Connect sağlayıcısı. Kişiler e-postalarıyla giriş yapar, sağlayıcıyı e-postanın alan adı belirler.",
  "admin.idp.registeredTitle": "Kayıtlı",
  "admin.idp.registeredDesc":
    "Google, Microsoft ve Okta ortamda ayarlanır. Burada görünmezler.",
  "admin.idp.loadError": "Kimlik sağlayıcılar yüklenemedi. Sayfayı yenile.",
  "admin.idp.empty":
    "Henüz kimlik sağlayıcı yok. Kimlik ekibinden aldığın metaverilerle bir tane ekle.",
  "admin.idp.remove": "Kaldır",
  "admin.idp.dialogTitle": "Kimlik sağlayıcı ekle",
  "admin.idp.name": "Ad",
  "admin.idp.domain": "E-posta alan adı",
  "admin.idp.domainNote":
    "Bu alan adında adresi olan herkes buradan giriş yapar. Birden fazlasını virgülle ayır.",
  "admin.idp.issuer": "Veren",
  "admin.idp.signOnUrl": "Oturum açma URL'si",
  "admin.idp.metadata": "Metaveri XML",
  "admin.idp.metadataNote":
    "Kimlik ekibinden gelen dosya. İmza sertifikasını içerir.",
  "admin.idp.clientId": "İstemci kimliği",
  "admin.idp.clientSecret": "İstemci sırrı",
  "admin.idp.cancel": "Vazgeç",
  "admin.idp.adding": "Ekleniyor…",
  "admin.idp.addShort": "Ekle",
  "admin.audit.decision.bot.declined": "Asistan reddetti",
  "admin.audit.decision.agent.stream_stalled": "Asistan yanıt vermeyi bıraktı",
  "admin.audit.decision.computer.policy_loaded": "Başlangıçta sınır",
  "admin.audit.decision.computer.isolation_loaded": "Başlangıçta yalıtım",
  "admin.audit.decision.computer.control_taken": "Bir kişi kontrolü aldı",
  "admin.audit.decision.computer.control_released":
    "Kontrol asistana geri döndü",
  "admin.audit.decision.computer.help_requested": "Asistan yardım istedi",
  "admin.audit.decision.computer.secret_requested": "Asistan bir sır istedi",
  "admin.audit.decision.computer.secret_supplied": "Bir kişi bir sır verdi",
  "admin.audit.decision.computer.reset": "Bilgisayar sıfırlandı",
  "admin.audit.decision.computer.updated": "Bilgisayar güncellendi",
  "admin.audit.decision.computer.stopped": "Bir kişi durdura bastı",
  "admin.audit.decision.component.granted": "Bu asistana verildi",
  "admin.audit.decision.component.revoked": "Bu asistandan alındı",
  "admin.audit.decision.component.published":
    "Yayımlandı. Her asistan kullanabilir",
  "admin.audit.decision.component.unpublished":
    "Yayından kaldırıldı. Hiçbir asistan kullanamaz",
  "admin.audit.decision.component.draft_saved":
    "Taslak kaydedildi, henüz yayımlanmadı",
  "admin.audit.decision.component.refused": "Reddedildi",
  "admin.audit.decision.component.function_granted": "Bunu okuyabilir",
  "admin.audit.decision.component.function_revoked": "Artık bunu okuyamaz",
  "admin.audit.decision.component.function_called": "Gerçek veri okundu",
  "admin.audit.decision.component.function_refused": "Reddedildi",
  "admin.audit.decision.component.function_failed": "Okunamadı",
  "admin.audit.decision.mcp.tools_discovered":
    "Bir çalıştırma için sunulan araçlar",
  "admin.audit.decision.mcp.call_succeeded": "Bu asistan adına çağrıldı",
  "admin.audit.decision.mcp.call_rejected": "Engellendi",
  "admin.audit.decision.mcp.call_failed": "Sunucu yanıt vermedi",
  "admin.audit.decision.mcp.callback_refused":
    "Hangi asistan olduğu doğrulanamadı",
  "admin.audit.decision.configuration.changed": "Yapılandırma değişti",
  "admin.audit.decision.credential.created": "Kimlik bilgisi kaydedildi",
  "admin.audit.discovery.under-floor":
    "Araç sayısı az olduğu için hepsi sunuldu",
  "admin.audit.discovery.nothing-declared":
    "Hiçbir beceri bu araçlardan hiçbirini bildirmiyor",
  "admin.audit.discovery.unavailable": "Seçilemedi, bu yüzden hepsi sunuldu",
  "admin.audit.discovery.nothing-chosen":
    "Hiçbir beceri uygulanmadı, bu yüzden hepsi sunuldu",
  "admin.audit.discovery.selected": "Beceriye göre seçildi",
  "admin.audit.title": "Denetim",
  "admin.audit.desc":
    "Bir asistanın yaptığı her eylem ve bu kurulumun politikasının reddettiği her eylem.",
  "admin.audit.export": "CSV dışa aktar",
  "admin.audit.exporting": "Dışa aktarılıyor…",
  "admin.audit.refresh": "Yenile",
  "admin.audit.exportFailed":
    "Denetim olayları dışa aktarılamadı. Tekrar dene.",
  "admin.audit.filter.all": "Hepsi",
  "admin.audit.filter.computer": "Bilgisayar eylemleri",
  "admin.audit.filter.blocked": "Engellenenler",
  "admin.audit.filter.didNot": "Gerçekleşmeyenler",
  "admin.audit.filter.nobody": "Kimse izlemiyor",
  "admin.audit.capped":
    "Dosyada en yeni {count} olay var, hepsi değil. Kalanını dışa aktarmak için filtreyi veya tarihleri daralt.",
  "admin.audit.loadError": "Denetim kaydı yüklenemedi. Sayfayı yenile.",
  "admin.audit.empty": "Bu filtreyle eşleşen olay henüz yok.",
  "admin.audit.col.when": "Ne zaman",
  "admin.audit.col.what": "Ne",
  "admin.audit.col.on": "Üzerinde",
  "admin.audit.col.bot": "Asistan",
  "admin.audit.col.startedBy": "Başlatan",
  "admin.audit.col.decision": "Karar",
  "admin.audit.by.routine": "Bir rutin",
  "admin.audit.by.handedOnBy": "{name} devretti",
  "admin.audit.by.handedOn": "Devredildi",
  "admin.audit.by.memory": "Bir bellek kaynağı",
  "admin.audit.by.responsibility": "Bir sorumluluk",
  "admin.audit.by.deployment": "Bu kurulum",
  "admin.audit.by.remote": "Bilgisayarla eşleştirilmemiş bir tarayıcı",
  "admin.audit.by.person": "Bir kişi",
  "admin.audit.routed.mention": "Kişi bu asistanı seçti",
  "admin.audit.routed.default": "Varsayılan asistana gönderildi",
  "admin.audit.routed.meant": "Amaçlanan asistana gönderildi",
  "admin.audit.toolsOf": "{granted} araçtan {offered} tanesi",
  "admin.audit.blocked": "Engellendi",
  "admin.audit.didNot": "Gerçekleşmedi",
  "admin.audit.uncertain": "Sonuç belirsiz",
  "admin.audit.allowed": "İzin verildi",
  "admin.audit.reportedByBot": ", asistanın kendisi bildirdi",
  "admin.audit.dryRun": "deneme: kaydedildi, uygulanmadı",
  "admin.nav.back": "Uygulamaya dön",
  "admin.nav.overview": "Genel bakış",
  "admin.nav.reach": "Asistanların erişebildikleri",
  "admin.nav.do": "Asistanların yapabildikleri",
  "admin.nav.in": "Kimler girebilir",
  "admin.nav.happened": "Neler oldu",
  "admin.nav.credentials": "Kimlik bilgileri",
  "admin.nav.boundaries": "Sınırlar",
  "admin.nav.approvals": "Onaylar",
  "admin.nav.computers": "Bilgisayarlar",
  "admin.nav.plugins": "Eklentiler",
  "admin.nav.skills": "Beceriler",
  "admin.nav.learning": "Otomatik öğrenme",
  "admin.nav.components": "Arayüz bileşenleri",
  "admin.nav.playground": "Playground",
  "admin.nav.people": "Kişiler",
  "admin.nav.idp": "Kimlik sağlayıcılar",
  "admin.nav.audit": "Denetim",
  "admin.enterprise.mode.allow_all": "Tüm ağ erişimine izin ver",
  "admin.enterprise.mode.defaults_plus_allowlist":
    "Varsayılanlar artı ekip izin listesi",
  "admin.enterprise.mode.allowlist_only": "Yalnızca ekip izin listesi",
  "admin.enterprise.noPolicy":
    "Politika yok. Asistanların bilgisayarları kümenin izin verdiği her yere ulaşabilir",
  "admin.enterprise.locked": " · kilitli",
  "admin.enterprise.loadError":
    "Kurumsal denetimler yüklenemedi. Sayfayı yenile.",
  "admin.enterprise.title": "Kurumsal denetimler",
  "admin.enterprise.description":
    "Üyelerin neleri kullanabileceği, asistanların bilgisayarlarının ağa nasıl eriştiği ve nelerin kaydedildiği. Her değişiklik Denetim'de görünür.",
  "admin.enterprise.signin.description":
    "{env} içindeki adresler, acil giriş yolu olarak her zaman sosyal girişi kullanabilir. Bu girişlerin her biri Denetim'de görünür.",
  "admin.enterprise.signin.title": "Giriş",
  "admin.enterprise.sso.title": "SSO zorunlu olsun",
  "admin.enterprise.sso.on":
    "Kişiler yalnızca kayıtlı bir SAML veya OpenID Connect sağlayıcısı üzerinden giriş yapabilir.",
  "admin.enterprise.sso.off":
    "Kişiler Google, Microsoft veya Okta ile de giriş yapabilir.",
  "admin.enterprise.scim.title": "SCIM sağlama",
  "admin.enterprise.scim.on":
    "Dizin temel URL'si {url}, taşıyıcı belirteci {env}. Sağlamanın kaldırılması oturumları sonlandırır, adresi engeller, bağlayıcıların kimlik bilgilerini geri alır ve bilgisayarlarını durdurur.",
  "admin.enterprise.scim.unsetUrl": "(BETTER_AUTH_URL ayarla)",
  "admin.enterprise.scim.off":
    "Kapalı. Okta, Entra veya başka bir dizinden sağlamayı kabul etmek için {env} ayarla.",
  "admin.enterprise.on": "Açık",
  "admin.enterprise.off": "Kapalı",
  "admin.enterprise.cap.description":
    "Her anahtar tüm kuruluş için geçerlidir. Bir rol bunu geçersiz kılabilir ve bir dizin grubu, kuruluşun kapalı tuttuğu bir yetenek alabilir.",
  "admin.enterprise.cap.title": "Yetenekler",
  "admin.enterprise.cap.offFor":
    "Bir rol veya grup açmadıkça herkes için kapalı.",
  "admin.enterprise.over.title": "Rol ve grup istisnaları",
  "admin.enterprise.over.none": "Yok. Herkes yukarıdaki anahtarları alır",
  "admin.enterprise.over.set": "{count} ayarlı",
  "admin.enterprise.net.description":
    "Asistanların bilgisayarlarının nereye bağlanabileceği. Değişiklikler çalışan bilgisayarlara yeniden başlatma olmadan saniyeler içinde ulaşır. Bir grup politikası, kilitli değilse kuruluşunkinin yerini alır.",
  "admin.enterprise.net.title": "Ağ",
  "admin.enterprise.net.org": "Kuruluş",
  "admin.enterprise.net.group": "Grup: {name}",
  "admin.enterprise.net.addGroup": "Grup politikası ekle",
  "admin.enterprise.mcp.description":
    "İzin listesi açıkken asistanlar yalnızca burada onaylanan MCP sunucularındaki araçları çağırabilir. Başka herhangi bir sunucuya yapılan çağrılar reddedilir.",
  "admin.enterprise.mcp.title": "MCP sunucuları",
  "admin.enterprise.mcp.only": "Yalnızca onaylı sunucular",
  "admin.enterprise.mcp.approved": "{count} onaylı",
  "admin.enterprise.mcp.offDesc":
    "Kapalı. Asistanlar erişimleri olan her kayıtlı sunucuyu kullanabilir.",
  "admin.enterprise.mcp.onlyAria": "Yalnızca onaylı MCP sunucuları",
  "admin.enterprise.mcp.approveAria": "{name} için onay ver",
  "admin.enterprise.models.description":
    "Yerleşik asistan {model} ile çalışır. Uzak bir asistan kendi modelini seçer ve bildirdiği model kaydedilir.",
  "admin.enterprise.models.configured": "bu kurulumda yapılandırılmış model",
  "admin.enterprise.models.title": "Modeller",
  "admin.enterprise.models.allowlist": "Model izin listesi",
  "admin.enterprise.models.allowlistOn":
    "Listede olmayan bir modelle çalışan yerleşik asistan, çalışmadan önce reddedilir.",
  "admin.enterprise.models.allowlistOff": "Kapalı. Her model kullanılabilir.",
  "admin.enterprise.models.allowed": "İzin verilen modeller",
  "admin.enterprise.models.none": "Listelenen yok",
  "admin.enterprise.models.listDesc":
    "Satır başına bir model, sağlayıcı/model biçiminde, örneğin {example}.",
  "admin.enterprise.rec.description":
    "Denetim olaylarını ve asistan eylemlerini OpenTelemetry toplayıcına veya SIEM'ine akıtmak için {env} ayarla. Bunlar {tag} etiketiyle işaretlenir.",
  "admin.enterprise.rec.title": "Kayıt ve dışa aktarma",
  "admin.enterprise.rec.action": "Action Recording",
  "admin.enterprise.rec.actionOn":
    "Asistanların çalıştırdığı kabuk komutları sırlar çıkarılarak kaydedilir ve {days} gün saklanır.",
  "admin.enterprise.rec.actionOff":
    "Kapalı. Komutlar yalnızca Denetim'de görünür.",
  "admin.enterprise.rec.otel": "OpenTelemetry dışa aktarma",
  "admin.enterprise.rec.otelOn": "OTLP/HTTP üzerinden dışa aktarılıyor.",
  "admin.enterprise.rec.otelOff": "Kurulmadı. Sunucuda {env} ayarla.",
  "admin.enterprise.comp.description":
    "Bir bilgisayarı durdurmak üzerinde çalışan asistanları sonlandırır ve diskini korur. Asistan bir sonraki oturumda yepyeni bir bilgisayar alır. Tek bir kişinin bilgisayarlarını durdurmak için Kişiler'e git.",
  "admin.enterprise.comp.title": "Bilgisayarlar",
  "admin.enterprise.comp.stopInactive": "Etkin olmayan bilgisayarları durdur",
  "admin.enterprise.comp.afterDays": "{days} gün kullanılmadıktan sonra",
  "admin.enterprise.usage.error":
    "Model kullanımı yüklenemedi. Sayfayı yenile.",
  "admin.enterprise.usage.empty": "Son 30 günde asistan çalıştırması yok.",
  "admin.enterprise.usage.runs":
    "30 günde {people} {who} tarafından {runs} çalıştırma",
  "admin.enterprise.usage.person": "kişi",
  "admin.enterprise.usage.people": "kişi",
  "admin.enterprise.usage.refused": " · izin listesi dışında {count}",
  "admin.enterprise.recorded.error":
    "Kaydedilen eylemler yüklenemedi. Sayfayı yenile.",
  "admin.enterprise.recorded.empty": "Henüz kaydedilmiş komut yok.",
  "admin.enterprise.recorded.local": "Üyenin makinesi",
  "admin.enterprise.recorded.bot": "Asistan {id}",
  "admin.enterprise.sweep.stopping": "Durduruluyor…",
  "admin.enterprise.sweep.now": "Etkin olmayan bilgisayarları şimdi durdur",
  "admin.enterprise.sweep.stopped": "{count} durduruldu.",
  "admin.enterprise.ov.admins": "Yöneticiler",
  "admin.enterprise.ov.members": "Üyeler",
  "admin.enterprise.ov.group": "Grup: {name}",
  "admin.enterprise.ov.scope": "Kapsam",
  "admin.enterprise.ov.groupNote":
    "Bir grup yalnızca ekleyebilir. Ver, kuruluş yeteneği kapalı tutsa bile üyelerine onu verir.",
  "admin.enterprise.ov.roleNote":
    "Bir rolün ayarı, o role sahip herkes için kuruluş anahtarının yerini alır.",
  "admin.enterprise.ov.forScope": "{scope} için {title}",
  "admin.enterprise.ov.inherit": "Devral",
  "admin.enterprise.ov.grant": "Ver",
  "admin.enterprise.netd.org": "Kuruluş ağ politikası",
  "admin.enterprise.netd.group": "Grup ağ politikası",
  "admin.enterprise.netd.groupLabel": "Grup",
  "admin.enterprise.netd.mode": "Mod",
  "admin.enterprise.netd.allowlist": "İzin listesi",
  "admin.enterprise.netd.help":
    "Satır başına bir tane. Bir alan adı alt alan adlarını da kapsar. *.ad yalnızca alt alan adlarını kapsar. Bir IP aralığı portları listeleyebilir. Varsayılanlar {first} ve {more} diğer paket ve kaynak ana bilgisayarıdır.",
  "admin.enterprise.netd.lock":
    "Grupların bu politikanın yerini alamaması için kilitle",
  "admin.enterprise.netd.remove": "Politikayı kaldır",
  "admin.enterprise.days.label": "Kullanılmayan gün sayısı",
  "admin.enterprise.days.help": "0 kapatır. Saatlik denetlenir.",
  "admin.plugins.title": "Eklentiler",
  "admin.plugins.description":
    "Bu kurulumun nelere ulaşabildiği ve hangi asistanların bunları kullanabildiği. Eklediğin bir eklenti herkes içindir. Hangi asistanların araçlarını alacağını eklentinin sayfasında seçersin.",
  "admin.plugins.loadError": "Eklentiler yüklenemedi. Sayfayı yenile.",
  "admin.plugins.connected.description":
    "Herkes için eklendi. Kurmak ve hangi asistanların araçlarını alacağını seçmek için birini aç.",
  "admin.plugins.connected.title": "Bağlı",
  "admin.plugins.connected.empty":
    "Henüz bağlı bir şey yok. Aşağıdaki listeden birini seç.",
  "admin.plugins.explore.description":
    "İncelenmiş, birinci taraf sunucular. Eklemek için birini aç.",
  "admin.plugins.explore.title": "Eklentileri keşfet",
  "admin.plugins.explore.empty": "Katalogdaki her eklenti bağlı.",
  "admin.plugins.notAdded": "Eklenmedi",
  "admin.plugins.more.title": "Daha fazla uygulama",
  "admin.plugins.sum.notConnected": "Bağlı değil",
  "admin.plugins.sum.noTools": "Henüz araç yok",
  "admin.plugins.sum.tools": { one: "{count} araç", other: "{count} araç" },
  "admin.plugins.sum.toolsNoBots": "{tools} · asistan yok",
  "admin.plugins.sum.bots": {
    one: "{count} asistan",
    other: "{count} asistan",
  },
  "admin.plugins.requests": { one: "{count} istek", other: "{count} istek" },
  "admin.plugins.key.grant.none": "Asistan yok",
  "admin.plugins.key.grant.one": "1 asistan",
  "admin.plugins.key.grant.all": "Tüm asistanlar",
  "admin.plugins.key.grant.some": "{total} asistandan {held}",
  "admin.plugins.key.held.none": "Araç yok",
  "admin.plugins.key.held.one": "1 araç",
  "admin.plugins.key.held.all": "Tüm araçlar",
  "admin.plugins.key.held.some": "{total} araçtan {held}",
  "admin.plugins.key.notApproved": "Onaylanmadı",
  "admin.plugins.key.unreadableTitle": "Hesabın",
  "admin.plugins.key.unreadable":
    "Burada bir hesap bağlayıp bağlamadığın yüklenemedi. Sayfayı yenile; sorun sürerse bu kurulumun günlüklerini kontrol et.",
  "admin.plugins.key.noConsent":
    "{product} için geri bir onay bağlantısı gelmedi, bu yüzden hiçbir şey bağlanmadı. Tekrar dene; sorun sürerse bu bağlayıcının kurulumunu kontrol et.",
  "admin.plugins.key.reassurance":
    "Kurulum onsuz da tamamdır ve yalnızca belgelerine ulaşır.",
  "admin.plugins.key.notPlugin.description":
    "Bu adda ne burada ne de katalogda bir eklenti yok.",
  "admin.plugins.key.notPlugin.title": "Bir eklenti değil",
  "admin.plugins.key.notPlugin.empty": "Yapılandırılacak bir şey yok.",
  "admin.plugins.key.enable.title": "Bu kurulum için etkinleştir",
  "admin.plugins.key.enable.on":
    "Asistanlara araçları verilebilir. Bunu kapatmak eklentiyi kaldırır ve her asistanın araçlarına erişimini siler.",
  "admin.plugins.key.enable.off":
    "Hiçbir asistan bu sağlayıcıya ulaşamaz. Kurmak ve asistanlara araçlarını vermek için aç.",
  "admin.plugins.key.enable.aria":
    "{title} eklentisini bu kurulum için etkinleştir",
  "admin.plugins.key.whose.title": "Kimin hesabı",
  "admin.plugins.key.whose.shared": "Herkes için tek ortak hesap.",
  "admin.plugins.key.whose.personal": "Herkes kendi hesabını bağlar.",
  "admin.plugins.key.whose.makePersonal": "Kişisel yap",
  "admin.plugins.key.whose.makeShared": "Ortak yap",
  "admin.plugins.key.conn.oauth":
    "Bu sağlayıcı, soran kişi olarak yanıt verir. Kurulum bir OAuth istemcisi kaydeder ve herkes kendi hesabını bağlar. Bir asistan yalnızca o kişinin görebildiğini görür.",
  "admin.plugins.key.conn.secret":
    "Bu sağlayıcı, soran kişi olarak yanıt verir. Herkes kendi uygulama parolasını Bağlantılar sayfasına yapıştırır. Burada kaydedilecek bir şey yok ve kurulum kendine ait bir parola tutmaz.",
  "admin.plugins.key.conn.builtin":
    "Bu kuruluma yerleşik. Ulaşılacak bir sağlayıcı ve saklanacak bir kimlik bilgisi yok. Bir çağrı, onu isteyen kişi olarak çalışır.",
  "admin.plugins.key.conn.bearer":
    "Bu kurulumun sağlayıcıya gönderdiği. Herkes için tek bir kimlik bilgisi.",
  "admin.plugins.key.conn.title": "Bağlantı",
  "admin.plugins.key.builtin.desc":
    "Kurulacak bir şey yok. Bu araçlar bu kurulumun içinde, kendi verileri üzerinde çalışır.",
  "admin.plugins.key.builtin.badge": "Yerleşik",
  "admin.plugins.key.secret.title": "Uygulama parolası",
  "admin.plugins.key.secret.desc":
    "Herkes kendisininkini Google'da oluşturur ve Bağlantılar sayfasına yapıştırır. Posta kutusunun tamamına ulaşır, bu yüzden asistanların neler yapabileceğini aşağıda verdiğin araçlar belirler.",
  "admin.plugins.key.secret.badge": "Kişi başına",
  "admin.plugins.key.reach.title": "Buna nasıl ulaşılır",
  "admin.plugins.key.token.title": "Erişim belirteci",
  "admin.plugins.key.token.desc":
    "Bu sağlayıcıya yapılan her çağrıyla birlikte gönderilir.",
  "admin.plugins.key.saved": "Kaydedildi",
  "admin.plugins.key.notSet": "Ayarlanmadı",
  "admin.plugins.key.client.title": "OAuth istemcisi",
  "admin.plugins.key.client.selfDesc":
    "Bu kurulum, ilk bağlantıda kendini sağlayıcıya kaydeder. Yapıştırılacak bir şey yok.",
  "admin.plugins.key.client.selfBadge": "Kendini kaydeder",
  "admin.plugins.key.client.desc":
    "Bu kurulumu sağlayıcıya tanıtır. Tek başına kimsenin belgelerine ulaşamaz.",
  "admin.plugins.key.client.registered": "Kayıtlı",
  "admin.plugins.key.client.notRegistered": "Kayıtlı değil",
  "admin.plugins.key.team.connected":
    "Bağlı{who}. Bu araçlara sahip her asistan bu hesap olarak davranır.",
  "admin.plugins.key.team.as": " ({name} olarak)",
  "admin.plugins.key.team.by": " ({name} tarafından)",
  "admin.plugins.key.team.disconnected":
    "Bağlı bir ekip hesabı yok. Bu araçlara sahip asistanlar reddedilir.",
  "admin.plugins.key.team.heading": "Ekip hesabı",
  "admin.plugins.key.team.notice":
    "Kendi hesabınla değil, ekip hesabıyla giriş yap.",
  "admin.plugins.key.mine.connected":
    "Bağlı. Bu araçlara sahip bir asistan {title} hesabını sen olarak kullanır. {note}",
  "admin.plugins.key.mine.tryConnect":
    "Bu bağlayıcıyı denemek için kendi hesabını bağla. {note}",
  "admin.plugins.key.oauthAcct.connected":
    "Bağlı. Bu araçlara sahip bir asistan {title} hesabını sen olarak kullanır. Diğer herkes kendi hesabını bağlar.",
  "admin.plugins.key.oauthAcct.connect":
    "Bu bağlayıcıyı denemek için kendi hesabını bağla. Kurulum onsuz da tamamdır ve yalnızca belgelerine ulaşır.",
  "admin.plugins.key.connected": "Bağlı",
  "admin.plugins.key.connect": "Bağla",
  "admin.plugins.key.instance.title": "Örnek ana bilgisayarı",
  "admin.plugins.key.instance.desc":
    "Bu sağlayıcı her müşteriye kendi ana bilgisayar adını verir. Kaydedilmeden önce sağlayıcının desenine göre denetlenir.",
  "admin.plugins.key.docs.builtin": "Belgeler",
  "admin.plugins.key.docs.vendor": "Sağlayıcının belgeleri",
  "admin.plugins.key.docs.builtinDesc":
    "Bu araçların neler sunduğu, onları sürdürenlerden.",
  "admin.plugins.key.docs.vendorDesc":
    "Bu sunucunun neler sunduğu, onu sürdürenlerden.",
  "admin.plugins.key.redirect.dynamic":
    "Kurulum yönlendirme URI'sini kendisi kaydeder. Sağlayıcıda eklenecek bir şey yok.",
  "admin.plugins.key.redirect.manual":
    "Bunu sağlayıcıda istemcinin yetkili yönlendirme URI'lerine, tam olarak yazıldığı gibi ekle. Tek bir yanlış karakter orada hata verir ve hata {product} adını anmaz.",
  "admin.plugins.key.redirect.noUrl":
    "Bu kurulumun herkese açık bir URL'si yok, bu yüzden kimse bağlantıyı tamamlayamaz. {env} ayarla.",
  "admin.plugins.key.tools.refresh": "Araçları yenile",
  "admin.plugins.key.tools.grant": "Araç ver…",
  "admin.plugins.key.tools.description":
    "Bir asistan yalnızca kendisine verilen araçları görür. Her çağrı gerçekleştiği anda denetlenir, bu yüzden bir erişimi kaldırmak bir sonraki çağrıdan itibaren geçerli olur.",
  "admin.plugins.key.tools.title": "Araçlar",
  "admin.plugins.key.tools.empty":
    "Listelenen araç yok. Tekrar denetlemek için araçları yenile.",
  "admin.plugins.key.tools.writes": "değişiklik yapar",
  "admin.plugins.key.tools.reads": "okur",
  "admin.plugins.key.byBot": "Asistana göre",
  "admin.plugins.key.byBot.hidden":
    "Listenden gizlendi. Bu uygulamanın eylemlerini tek tek aç veya kapat.",
  "admin.plugins.key.byBot.shown":
    "Bu uygulamanın eylemlerini tek tek aç veya kapat.",
  "admin.plugins.key.gone.description":
    "Bu sağlayıcı artık bunları listelemiyor. Hiçbir asistan bunları görmez ve hiçbiri çağıramaz. Erişim hâlâ kayıtlıdır ve sağlayıcı aracı yeniden listelerse geri gelir. Kaldırmak için asistanın kendi sayfasını kullan.",
  "admin.plugins.key.gone.title": "Verilmiş ama artık listelenmiyor",
  "admin.plugins.key.gone.row": "{title} listelemiyor{asOf}.",
  "admin.plugins.key.gone.asOf": " (son yenilemeye göre)",
  "admin.plugins.key.dlg.client": "{title} için OAuth istemcisi",
  "admin.plugins.key.dlg.instance": "{title} için örnek ana bilgisayarı",
  "admin.plugins.key.dlg.token": "{title} için erişim belirteci",
  "admin.plugins.key.dlg.clientDesc":
    "Sağlayıcının konsolundan. Sır, bu kurulumun kasasına kaydedilir ve bir daha asla gösterilmez.",
  "admin.plugins.key.dlg.instanceDesc":
    "Bu sağlayıcıdaki kendi ana bilgisayar adın. Kaydedilmeden önce sağlayıcının desenine göre denetlenir.",
  "admin.plugins.key.dlg.tokenDesc":
    "Bu kurulumun kasasına kaydedilir ve bir daha asla gösterilmez.",
  "admin.plugins.key.dlg.clientId": "İstemci kimliği",
  "admin.plugins.key.dlg.clientSecret": "İstemci sırrı",
  "admin.plugins.key.gr.title": "Araç ver",
  "admin.plugins.key.gr.description":
    "Her verme işlemi Denetim'de ayrı bir satırdır. Değişiklik yapan araçlar her çağrıda yine sınırlara göre denetlenir.",
  "admin.plugins.key.gr.to": "Kime",
  "admin.plugins.key.gr.reads": "Okur",
  "admin.plugins.key.gr.writes": "Değişiklik yapar",
  "admin.plugins.key.gr.selectAll": "Tümünü seç",
  "admin.plugins.key.gr.button": "Ver",
  "admin.plugins.key.gr.progress": "{total} araçtan {current} veriliyor…",
  "admin.plugins.key.gr.summary": {
    one: "{names} için {count} araç ver.",
    other: "{names} için {count} araç ver.",
  },
  "admin.plugins.key.gr.changing": {
    one: "{count} tanesi değişiklik yapar.",
    other: "{count} tanesi değişiklik yapar.",
  },
  "admin.home.reach.desc":
    "Bir asistanın {product} dışında nelere dokunabileceği ve bunun sınırları.",
  "admin.home.credentials.desc": "Bu kurulumun anahtarları ve belirteçleri.",
  "admin.home.boundaries.desc": "Hiçbir asistanın asla yapamayacağı şeyler.",
  "admin.home.approvals.desc":
    "Üyelerin asistanlarının harekete geçmeden önce neyi sorması gerektiği.",
  "admin.home.computers.desc": "Asistanların araçları çalıştırdığı makineler.",
  "admin.home.do.desc":
    "Her asistanın kullanabileceği uygulamalar, beceriler ve arayüz parçaları.",
  "admin.home.plugins.desc":
    "{product} ürününün ulaşabildiği hizmetler ve hangi asistanların bunları kullanabildiği.",
  "admin.home.skills.desc":
    "Herkesin / ile çalıştırabileceği adlandırılmış yönergeler.",
  "admin.home.learning.desc":
    "Biten konuşmalardan öğren ve önerdiği becerileri incele.",
  "admin.home.components.desc":
    "Bir asistanın konuşmada çizebileceği özel parçalar.",
  "admin.home.playground.desc":
    "Bir bileşen yaz ve yazarken nasıl çizildiğini izle.",
  "admin.home.engines.desc":
    "Üyelerin üzerinde çalıştığı yapay zekâ motorları ve her birinin şu an yanıt verip veremediği.",
  "admin.home.people.desc":
    "Giriş yapmış herkes, yöneticilerin kimler olduğu ve erişimi kaldırılanlar.",
  "admin.home.enterprise.desc":
    "Roller ve gruplar, zorunlu SSO, SCIM, ağ politikası, MCP ve model izin listeleri, Action Recording.",
  "admin.home.idp.desc":
    "Şirketinin SAML veya OpenID Connect sağlayıcısı, e-posta alan adına göre eşleştirilir.",
  "admin.home.audit.desc":
    "{product} içinde yapılan her eylem ve onu kimin yaptığı.",
  "admin.home.description":
    "Bu kurulumdaki herkes için ayarlar. Burada yapılan bir değişiklik her kişiyi ve her asistanı etkiler.",
  "admin.plugins.directoryError":
    "Eklenti ayarları yüklenemedi. Sayfayı yenile.",
  "admin.components.description":
    "Her asistanın neyle yanıt verebileceği. Yayımlanan her bileşen her asistan için açıktır. Birini kapatırsan o asistan onu hiç görmez. Değişiklikler ve reddedilenler Denetim'de görünür.",
  "admin.components.loadError": "Bileşenler yüklenemedi. Sayfayı yenile.",
  "admin.components.emptyTitle": "Henüz bileşen yok",
  "admin.components.emptyDesc":
    "Asistanlarının kullanabileceği bileşenler burada görünür.",
  "admin.audit.silence.quiet": "{seconds} sn sessiz",
  "admin.audit.silence.nothing": "{quiet}, hiçbir şey söylemeden",
  "admin.audit.silence.after": {
    one: "{quiet}, {count} parçadan sonra",
    other: "{quiet}, {count} parçadan sonra",
  },
  "admin.compDetail.title": "Bileşenler",
  "admin.compDetail.noSuch.title": "Böyle bir bileşen yok",
  "admin.compDetail.noSuch.description": "Bu adda bir bileşen yok.",
  "admin.compDetail.noSuch.hint":
    "Yeniden adlandırılmış olabilir ya da bu kurulum artık onu içermiyor.",
  "admin.compDetail.back": "Bileşenlere dön",
  "admin.compDetail.grant.noBots": "Henüz asistan yok",
  "admin.compDetail.grant.all": {
    one: "{count} asistanın hepsi",
    other: "{count} asistanın hepsi",
  },
  "admin.compDetail.grant.none": "Asistan yok",
  "admin.compDetail.grant.some": "{total} asistandan {granted} tanesi",
  "admin.compDetail.fn.none": "Bu kurulumda veri işlevi yok",
  "admin.compDetail.fn.nothing":
    "Hiçbiri. Yalnızca asistanın ona ilettiğini gösterir.",
  "admin.compDetail.notPublished": "Yayımlanmadı. Hiçbir asistan onu göremez.",
  "admin.compDetail.config.title": "Yapılandırma",
  "admin.compDetail.config.description":
    "Bu bileşenin ne işe yaradığı ve hangi asistanların onunla yanıt verebileceği.",
  "admin.compDetail.notInBuild.title": "Bu sürümde yok",
  "admin.compDetail.notInBuild.description":
    "{product} onu çizemiyor. Aşağıdaki ayarların hiçbir etkisi yok.",
  "admin.compDetail.published": "Yayımlandı",
  "admin.compDetail.published.on": "Asistanlar onunla yanıt verebilir.",
  "admin.compDetail.published.off": "Hiçbir asistan onu kullanamaz.",
  "admin.compDetail.published.changes":
    "Açıklamada yayımlanmamış değişiklikler var.",
  "admin.compDetail.description": "Açıklama",
  "admin.compDetail.nothingYet": "Henüz hiçbir şey yok",
  "admin.compDetail.availableTo": "Kullanabilecekler",
  "admin.compDetail.canRead": "Okuyabilir",
  "admin.compDetail.details": "Ayrıntılar",
  "admin.compDetail.kind": "Tür",
  "admin.compDetail.calledAs": "Çağrılma adı",
  "admin.compDetail.lastChanged": "Son değişiklik",
  "admin.compDetail.by": "{name} tarafından",
  "admin.compDetail.descDlg.description":
    "Modelin bunu kullanmaya karar verirken okuduğu metin. Bileşen yayımlanana kadar hiçbir etkisi olmaz.",
  "admin.compDetail.grantsDlg.description":
    "Bir asistanı kapatırsan bu bileşenin var olduğunu hiç öğrenmez. Değişiklikler hemen geçerli olur.",
  "admin.compDetail.grantsDlg.empty": "Henüz asistan yok.",
  "admin.compDetail.fnDlg.description":
    "Bu bileşenin kendini çizmek için çekebileceği veriler. Bu, “Kullanabilecekler”den ayrıdır. Hepsi kapalıyken yalnızca asistanın ona ilettiğini gösterir. Her okuma Denetim’de görünür. Değişiklikler hemen geçerli olur.",
  "admin.compDetail.fnDlg.empty": "Bu kurulumda veri işlevi yok.",
  "admin.computers.description":
    "Her asistanın tarayıcısı ve tuttuğu profil. Profil, asistanı oturum açık tutar. Sıfırlamak asistanın her yerdeki oturumunu kapatır.",
  "admin.computers.loadError": "Bilgisayarlar yüklenemedi. Sayfayı yenile.",
  "admin.computers.shared.lead":
    "Tüm asistanlar tek bir bilgisayarı paylaşıyor.",
  "admin.computers.shared.before":
    "Girişlerini, dosyalarını ve oturumunu paylaşıyorlar. Bir asistan, başkasının oturum açtığı şeylere ulaşabilir. Her asistana kendi bilgisayarını vermek için",
  "admin.computers.shared.after": "ayarla.",
  "admin.computers.perBot":
    "Her asistanın kendi bilgisayarı var; kendi konteyneri, dosyaları ve tarayıcı profili de ona ait.",
  "admin.computers.list.title": "Bu kurulumdaki bilgisayarlar",
  "admin.computers.list.error": "Liste yüklenemedi.",
  "admin.computers.list.empty":
    "Henüz bilgisayar yok. Bir asistan ilk kez bir sayfa açtığında bir tane görünür.",
  "admin.computers.running": "Tarayıcı {time} tarihinden beri çalışıyor",
  "admin.computers.notRunning":
    "Çalışan tarayıcı yok. Asistanın ona yeniden ihtiyacı olduğunda başlar.",
  "admin.computers.egress.unknown": "Çıkış bildirilmedi",
  "admin.computers.egress.direct": "Doğrudan çıkıyor",
  "admin.computers.egress.via": "{egress} üzerinden çıkıyor",
  "admin.computers.updateAvailable": "Güncelleme var",
  "admin.computers.update": "Bilgisayarı güncelle",
  "admin.computers.working": "Çalışıyor…",
  "admin.computers.stop": "Tarayıcıyı durdur",
  "admin.computers.reset": "Sıfırla",
  "admin.computers.resetTitle":
    "{name} asistanının bilgisayarı sıfırlansın mı?",
  "admin.computers.resetDesc":
    "Profili silinir. Asistanın tüm hizmetlerdeki oturumu kapanır ve sıfırdan başlar. Bunu geri alamazsın.",
  "admin.computers.resetting": "Sıfırlanıyor…",
  "admin.computers.resetIt": "Sıfırla",
  "admin.computers.updateTitle":
    "{name} asistanının bilgisayarı güncellensin mi?",
  "admin.computers.updateDesc":
    "Bu kurulumun şimdi çalıştırdığı bilgisayar imajına geçer. Dosyaları ve girişleri korunur. Çalışıyorsa yeniden başlar ve yaptığı işi durdurur.",
  "admin.computers.updating": "Güncelleniyor…",
  "admin.computers.updateIt": "Güncelle",
  "admin.computers.foot.stopLead": "Durdur",
  "admin.computers.foot.stopRest":
    "tarayıcıyı kapatır ve girişlerini korur. Asistanın ona yeniden ihtiyacı olduğunda tekrar başlar.",
  "admin.computers.foot.resetLead": "Sıfırla",
  "admin.computers.foot.resetRest":
    "profili siler ve asistanın her yerdeki oturumunu kapatır.",
  "admin.computers.foot.updateLead": "Bilgisayarı güncelle",
  "admin.computers.foot.updateRest":
    "bir bilgisayar daha eski bir imaj çalıştırdığında görünür. Bilgisayarı yenisine geçirir ve dosyalarını ve girişlerini korur.",
  "admin.computers.foot.audit": "Üçü de şurada görünür:",
  "admin.computers.host.description":
    "Bir asistanın bu bilgisayarda okuyabileceği klasörleri seç. Masaüstü uygulaması her düzenlemeden veya komuttan önce sorar. Erişim, {product} uygulamasını durdurduğunda biter.",
  "admin.computers.host.title": "Bu bilgisayardaki klasörler",
  "admin.computers.host.offline":
    "Masaüstü uygulaması çevrimdışı. Klasörleri onaylamak veya komut çalıştırmak için onu aç.",
  "admin.computers.host.noBots":
    "Henüz asistan yok. Bir tane oluştur, sonra klasörlerini seç.",
  "admin.computers.host.choose": "Klasör seç",
  "admin.computers.host.waiting": "Bekleniyor…",
  "admin.computers.host.readOnlyNote":
    "Klasörler salt okunurdur. Bir asistanın yazması gerektiğinde masaüstü uygulaması önce sana sorar.",
  "admin.computers.host.stopAccess": "Klasör erişimini durdur",
  "admin.computers.host.stopping": "Durduruluyor…",
  "admin.computers.host.viewAudit": "Denetimi gör",
  "admin.computers.host.readOnly": "Salt okunur",
  "admin.computers.host.revoke": "İptal et",
  "admin.computers.host.revoking": "İptal ediliyor…",
  "admin.computers.host.pendingFrom": "{owner} tarafından {label}.",
  "admin.computers.host.pendingFromFor":
    "{owner} tarafından {name} için {label}.",
  "admin.computers.host.folders": {
    one: "{count} salt okunur klasör",
    other: "{count} salt okunur klasör",
  },
  "admin.computers.host.requests": {
    one: "{count} bekleyen istek",
    other: "{count} bekleyen istek",
  },
  "admin.computers.host.none": "Onaylanmış klasör yok.",
  "admin.computers.host.owner": "masaüstünün sahibi",
  "admin.computers.host.p.write":
    "Dosya değişikliği onayı veya tamamlanmayı bekliyor",
  "admin.computers.host.p.run": "Komut onayı veya tamamlanmayı bekliyor",
  "admin.computers.host.p.list": "Dosyalar listeleniyor",
  "admin.computers.host.p.read": "Bir dosya okunuyor",
  "admin.computers.host.p.stop": "Klasör işi durduruluyor",
  "admin.computers.host.p.default": "Klasör erişimi onay bekliyor",
  "admin.learning.description":
    "Biten konuşmalardan öğren, Intelligence’ın önerdiği becerileri gözden geçir ve yayımlanmış becerileri asistanlara ver.",
  "admin.learning.auto.assigned":
    "{product}, bu Intelligence projesine “{container}” konteynerini otomatik olarak atadı. Bunu buradan değiştirebilirsin.",
  "admin.learning.auto.absent":
    "Bu Intelligence projesinde henüz “{container}” Learning konteyneri yok. Hiçbir şey toplanmıyor.",
  "admin.learning.auto.notEntitled":
    "Bu Intelligence projesinin planı Learning’i içermiyor. Hiçbir konteyner atanmadı.",
  "admin.learning.auto.unavailable":
    "Bu projenin Learning konteynerini bulmak için Intelligence’a ulaşılamadı. {product} yeniden deneyecek.",
  "admin.learning.target.container": "{label} konteyner kimliği",
  "admin.learning.target.revision": "Tam revizyon (isteğe bağlı)",
  "admin.learning.target.revisionAria": "{label} revizyonu",
  "admin.learning.target.latest": "Son yayımlanan",
  "admin.learning.create.busy": "Oluşturuluyor…",
  "admin.learning.create.button": "{container} konteynerini oluştur",
  "admin.learning.create.note":
    "Çalışma zamanı anahtarını değil, bu kurulumun kimlik bilgisini kullanır.",
  "admin.learning.create.how": "Oluşturmak için: ",
  "admin.learning.part.title": "Katılım",
  "admin.learning.part.description":
    "Konteyner değişiklikleri yeni konuşmalara uygulanır. Mevcut olanlar ilk konteynerlerini korur. Konteynerler aynı Intelligence projesinde zaten var olmalıdır. Burada kaydedene kadar {product}, o projenin openbot konteynerini kullanır.",
  "admin.learning.part.loading": "Learning ayarları yükleniyor…",
  "admin.learning.part.turnOn": "Otomatik öğrenmeyi ve beceri teslimini aç",
  "admin.learning.part.default": "Varsayılan",
  "admin.learning.part.hint":
    "Varsayılan yoksa kendi konteyneri olmayan asistanlar dışarıda kalır. Kimlikler 1 ila 64 küçük harf, rakam ve tek tire içerir. En son yayımlanan becerileri kullanmak için revizyonu boş bırak.",
  "admin.learning.part.perBot": "Asistan başına katılım",
  "admin.learning.part.botListError":
    "Asistan listesi yüklenemedi. Her asistan için kayıtlı ayarlar aşağıda.",
  "admin.learning.part.botAria": "{name} katılımı",
  "admin.learning.part.inherit": "Kurulumun varsayılanını kullan",
  "admin.learning.part.exclude": "Learning dışında tut",
  "admin.learning.part.container": "Belirli bir konteyner kullan",
  "admin.learning.part.saving": "Kaydediliyor…",
  "admin.learning.part.save": "Learning ayarlarını kaydet",
  "admin.learning.part.saved": "Ayarlar kaydedildi.",
  "admin.learning.rev.title": "Gözden geçir ve yayımla",
  "admin.learning.rev.description":
    "Intelligence biten konuşmaları inceler ve beceriler önerir. Bunları Intelligence’ta gözden geçir ve yayımla. Asistanlar yalnızca yayımlanmış becerileri kullanır.",
  "admin.learning.rev.showFor": "Konteyneri şunun için göster",
  "admin.learning.rev.default": "Kurulumun varsayılanı",
  "admin.learning.rev.checking": "Intelligence denetleniyor…",
  "admin.learning.rev.invalid":
    "Seçilen konteyner veya enstrümantasyonu kullanılamıyor.",
  "admin.learning.rev.selection":
    "Bir asistan seç veya varsayılan bir konteyner belirle.",
  "admin.learning.rev.none": "Atanmış bir Learning konteyneri yok.",
  "admin.learning.rev.threads": "Hazır iş parçacıkları",
  "admin.learning.rev.candidates": "İncelenecek adaylar",
  "admin.learning.rev.published": "Yayımlanmış beceriler",
  "admin.learning.rev.insights": "İçgörüler",
  "admin.learning.rev.running": "Bir analiz çalışıyor.",
  "admin.learning.rev.latest": "Son analiz: {status}.",
  "admin.learning.rev.noRun": "Henüz hiç analiz çalışmadı.",
  "admin.learning.rev.manage": "Learning’i Intelligence’ta yönet",
  "admin.learning.rev.reviewCandidates": "Beceri adaylarını gözden geçir",
  "admin.learning.rev.viewRuns": "Analiz çalıştırmalarını gör",
  "admin.learning.del.title": "Beceri teslimi",
  "admin.learning.del.checking": "Teslim denetleniyor…",
  "admin.learning.del.off": "Bu asistan için teslim kapalı.",
  "admin.learning.del.waiting":
    "İlk doğrulanmış beceri anlık görüntüsü bekleniyor.",
  "admin.learning.del.stale":
    "Son doğrulanmış anlık görüntü kullanılıyor. Bir yenileme bekliyor.",
  "admin.learning.del.ok": "Doğrulanmış bir anlık görüntü var.",
  "admin.learning.del.revision": "Yüklenen revizyon: {revision}",
  "admin.learning.del.lastChecked": "Son denetim:",
  "admin.learning.rev.refresh": "Durumu yenile",
  "admin.learning.rev.footer":
    "Learning’i yönetmek için Intelligence hesabın ve proje erişimin gerekir. {product} proje kimlik bilgilerini sunucuda tutar. Learning’i buradan kapatmak ayarları ve konuşma atamalarını korur. Zamanlamalar ve yayımlama Intelligence’ta kalır.",
  "admin.playground.validJson": "{label} geçerli bir JSON olmalı: {reason}",
  "admin.playground.invalidJson": "geçersiz JSON",
  "admin.playground.notObject":
    "{label} bir JSON nesnesi olmalı, {kind} olamaz.",
  "admin.playground.schemaLabel": "Argümanlar (JSON Schema)",
  "admin.playground.sampleLabel": "Örnek argümanlar",
  "admin.playground.fixBeforeSave": "Kaydetmeden önce JSON alanlarını düzelt.",
  "admin.playground.draftSaved": "Taslak kaydedildi.",
  "admin.playground.published": "Yayımlandı.",
  "admin.playground.description":
    "Bir bileşen yaz ve yeniden dağıtmadan yayımla. Düzenlemelerin bir taslaktır. Konuşmalar yalnızca yayımlananı gösterir.",
  "admin.playground.saveDraft": "Taslağı kaydet",
  "admin.playground.publish": "Yayımla",
  "admin.playground.title": "Başlık",
  "admin.playground.titlePlaceholder": "İade kartı",
  "admin.playground.told": "Modele bunun hakkında söylenenler",
  "admin.playground.toldPlaceholder":
    "Bir iadeyi tutarı, nedeni ve durumuyla göster.",
  "admin.playground.preview": "Önizleme",
  "admin.playground.noSample": "Örnek argümanlar kullanılamıyor.",
  "admin.playground.fixBeforePreview":
    "Önizlemeden önce JSON alanlarını düzelt.",
  "admin.playground.saved.title": "Burada kayıtlı",
  "admin.playground.saved.empty":
    "Henüz kayıtlı bir şey yok. Burada görmek için bir taslak kaydet.",
  "admin.playground.saved.published": "yayımlandı, revizyon {revision}",
  "admin.playground.saved.draftOnly": "yalnızca taslak, hiçbir asistan çizemez",
  "admin.playground.saved.edited": "yayımlandıktan sonra düzenlendi",
  "admin.playground.open": "Aç",
  "admin.playground.delete": "Sil",
  "admin.playground.saved.note":
    "Yayımlamak onu her asistana sunar. Tek bir asistan için kapatmak için Arayüz bileşenleri sayfasını kullan.",
  "admin.playground.del.title": "{name} silinsin mi?",
  "admin.playground.del.description":
    "Bu kurulumdan kaldırılır ve hiçbir asistan onu çizemez. Bunu geri alamazsın.",
  "admin.playground.del.confirm": "Sil",
  "admin.plugins.tool.title": "Araç",
  "admin.plugins.tool.noTool": "Bu bağlayıcıda bu adda bir araç yok.",
  "admin.plugins.tool.removed":
    "Araç listesi en son yenilendiğinden beri kaldırılmış olabilir.",
  "admin.plugins.tool.notOn": "Bu bağlayıcı açık değil.",
  "admin.plugins.tool.noDesc": "Bu aracın açıklaması yok.",
  "admin.plugins.tool.writeDesc":
    "Bu araç sağlayıcıda bir şeyi değiştirir. Yazmalarla ilgili sınırlar ona uygulanır.",
  "admin.plugins.tool.readDesc":
    "Bu araç yalnızca okur. Yazmalarla ilgili sınırlar ona uygulanmaz.",
  "admin.plugins.tool.what": "Ne yapar",
  "admin.plugins.tool.effect": "Etki",
  "admin.plugins.tool.effectDesc":
    "Aracın adı değil, bağlayıcı belirler. Bilinmeyen her şey yazma sayılır.",
  "admin.plugins.tool.bots.title": "Asistanlar",
  "admin.plugins.tool.bots.description":
    "Bir asistan bu aracı yalnızca anahtarı açıkken çağırabilir. Kapatmak bir sonraki çağrıdan itibaren geçerli olur.",
  "admin.plugins.tool.bots.empty":
    "Henüz asistan yok. Bu aracı vermek için bir tane oluştur.",
  "admin.plugins.tool.hidden": "Listenden gizlendi.",
  "admin.plugins.tool.canCall":
    "Bu aracı çağırabilir. Her çağrı yine sınırlara karşı denetlenir ve Denetim’e kaydedilir.",
  "admin.plugins.tool.noToken":
    "İzin verildi, ancak bu asistanın geri çağrı belirteci yok. Her çağrı reddedilir. Sayfasından bir tane oluştur veya AGENT_TOOL_TOKEN ayarla.",
  "admin.plugins.tool.cantCall": "Bu aracı çağıramaz. Asistan onu hiç görmez.",
  "admin.plugins.tool.aria":
    "{bot} asistanının {tool} aracını çağırmasına izin ver",
  "admin.plugins.bot.title": "Asistan",
  "admin.plugins.bot.notOn": "Bu adda açık bir uygulama yok.",
  "admin.plugins.bot.nothing": "Burada bir asistana verilecek bir şey yok.",
  "admin.plugins.bot.notBot.title": "Asistan değil",
  "admin.plugins.bot.notBot.description": "Bu adda bir asistan yok.",
  "admin.plugins.bot.notBot.hint":
    "Bu sayfayı açtıktan sonra silinmiş olabilir.",
  "admin.plugins.bot.noDesc": "Bu eylemin açıklaması yok.",
  "admin.plugins.bot.destroys": "bir şeyleri yok eder",
  "admin.plugins.bot.description":
    "{bot} asistanının çağırabileceği {app} eylemleri. Birini kapatmak bir sonraki çağrıdan itibaren geçerli olur.",
  "admin.plugins.bot.pageTitle": "{bot} ve {app}",
  "admin.plugins.bot.noActions":
    "{app} hiç eylem listelemiyor. Yeniden denetlemek için araçlarını yenile.",
  "admin.plugins.bot.searchAria": "{app} eylemlerinde ara",
  "admin.plugins.bot.searchPlaceholder": "Eylem adına göre ara",
  "admin.plugins.bot.wouldHold": {
    one: "Bu asistanın bu uygulamadan {count} aracı olurdu.",
    other: "Bu asistanın bu uygulamadan {count} aracı olurdu.",
  },
  "admin.plugins.bot.turnOnReads": "Yalnızca okuyan tüm eylemleri aç",
  "admin.plugins.bot.reads.title": "Okumalar",
  "admin.plugins.bot.reads.description":
    "Bunlar yalnızca okur. Yazmalarla ilgili sınırlar onlara uygulanmaz.",
  "admin.plugins.bot.reads.noMatch":
    "Yalnızca okuyan hiçbir şey “{query}” ile eşleşmiyor.",
  "admin.plugins.bot.reads.none":
    "{app} uygulamasında yalnızca okuyan eylem yok.",
  "admin.plugins.bot.writes.title": "Bir şeyleri değiştirir",
  "admin.plugins.bot.writes.description":
    "Bunlar sağlayıcıda bir şeyi değiştirir. Yazmalarla ilgili sınırlar onlara uygulanır.",
  "admin.plugins.bot.writes.noMatch":
    "Bir şeyleri değiştiren hiçbir şey “{query}” ile eşleşmiyor.",
  "admin.plugins.bot.writes.none":
    "{app} uygulamasında bir şeyleri değiştiren eylem yok.",
  "admin.plugins.bot.shared.title":
    "{bot} asistanı paylaşılan {app} hesabını kullansın mı?",
  "admin.plugins.bot.allowing": "İzin veriliyor…",
  "admin.plugins.bot.allow": "İzin ver",
  "admin.shared.sentence.write":
    "Bu asistanı kullanabilen herkes bunu paylaşılan hesap olarak yapabilir.",
  "admin.shared.sentence.read":
    "Bu asistanı kullanabilen herkes bu hesabın okuyabildiğini okuyabilir.",
  "admin.shared.owner": "Yalnızca sahibi",
  "admin.shared.named": "Adı verilenler: {who}",
  "admin.shared.team": "Herkes",
  "admin.shared.legend":
    "Paylaşılan hesabı bu asistan üzerinden kimler kullanabilir",
  "admin.shared.outside":
    "Dışarıdan gelen mesajlar (e-posta, Slack, webhook’lar) onu kullanabilir",
  "admin.shared.skipped": {
    one: "Bu uygulamanın listelediği bir eylem dışarıda bırakıldı, çünkü bir aracın adı yalnızca harf, rakam, alt çizgi ve tire kullanabilir: ",
    other:
      "Bu uygulamanın listelediği {count} eylem dışarıda bırakıldı, çünkü bir aracın adı yalnızca harf, rakam, alt çizgi ve tire kullanabilir: ",
  },
  "admin.vocab.browse": "{name} uygulamalarına göz at",
  "admin.vocab.dirDesc.composio":
    "Birkaç yüz uygulama. Herkes kendi hesabını bağlar.",
  "admin.vocab.dirDesc.arcade":
    "Burada kimsenin incelemediği uygulamalar. Herkes kendi hesabını bağlar.",
  "admin.vocab.readFailure":
    "{name} uygulama dizini yüklenemedi. Sayfayı yenile.",
  "admin.vocab.moreApps":
    "{name} uygulamaları. Burada kimse onları incelemedi.",
  "admin.vocab.notSetUp":
    "Kurulmadı. Uygulamalarına göz atmak için bu kurulumda {envVar} ayarla.",
  "admin.vocab.connection":
    "Herkesin kendi hesabını tutan {name} üzerinden ulaşılır.",
  "admin.vocab.reach.description":
    "Hesabı {name} tutar. Bu kurulum bir anahtar ve kimin istediğini gönderir. Herkes kendi hesabını bağlar ve bir asistan yalnızca o kişinin görebildiğini görür. Yapıştıracak belirteç yok.",
  "admin.vocab.reach.badge": "{name} üzerinden",
  "admin.vocab.disconnect":
    "Bağlantıyı kesmek {name} üzerindeki hesabı da sonlandırır.",
  "admin.vocab.trip.stem":
    "{name} her seferinde bir eylemi onaylar, bu yüzden tüm uygulama için bağlanacak bir şey yok.",
  "admin.vocab.trip.below": "İstediğin eylemleri aşağıda yetkilendir.",
  "admin.vocab.trip.settings": "Bunları Bağlantılar’dan yetkilendir.",
  "admin.vocab.keyMissing":
    "Bu kurulumda {envVar} ayarla. O zamana kadar bu hesap burada bağlanamaz veya bağlantısı kesilemez. Uygulama açık kalır ve araç izinleri geçerliliğini korur.",
  "admin.vocab.siblings": {
    one: "Bağlantıyı kesmek, bu bağlantıyı paylaşan {names} için erişimini de sonlandırır.",
    other:
      "Bağlantıyı kesmek, bu bağlantıyı paylaşan {names} için erişimini de sonlandırır.",
  },
  "admin.vocab.unansweredMore": {
    one: "Başka {count} uygulama denetlenemedi ve o da etkilenebilir.",
    other: "Başka {count} uygulama denetlenemedi ve onlar da etkilenebilir.",
  },
  "admin.vocab.unansweredOnly": {
    one: "Bu bağlantıdaki {count} uygulama denetlenemedi, bu yüzden bağlantıyı kesmek onu da sonlandırabilir.",
    other:
      "Bu bağlantıdaki {count} uygulama denetlenemedi, bu yüzden bağlantıyı kesmek onları da sonlandırabilir.",
  },
  "admin.vocab.join2": "{a} ve {b}",
  "admin.vocab.joinMany": "{list} ve {last}",
  "admin.skills.write": "Beceri yaz",
  "admin.skills.description":
    "Herkesin / ile çalıştırabileceği adlandırılmış talimatlar. Bir beceri erişim eklemez. Yalnızca bir asistandan zaten sahip olduğunu kullanmasını isteyebilir.",
  "admin.skills.installed.title": "Kurulu",
  "admin.skills.installed.description":
    "Bu kurulumdaki herkes için. Herkes kendininkini Beceriler sayfasında yazar.",
  "admin.skills.loadError": "Beceriler yüklenemedi. Sayfayı yenile.",
  "admin.skills.empty": "Henüz beceri yok. Beceri yaz ile bir tane yaz.",
  "admin.skills.dlg.title": "Herkes için bir beceri yaz",
  "admin.skills.dlg.description":
    "Kişiler / işaretinden sonra slug’ı yazar. Asistan da talimatları izler. Herkes kullanabilir ve hangi asistanlarda olacağını sen seçersin.",
  "admin.skills.slug": "Slug",
  "admin.skills.title": "Başlık",
  "admin.skills.summary": "Özet",
  "admin.skills.summaryPlaceholder": "Tek satır",
  "admin.skills.instructions": "Talimatlar",
  "admin.skills.instructionsPlaceholder":
    "Bu beceri kullanıldığında asistanın ne yapması gerektiği.",
  "admin.skills.install": "Beceriyi kur",
  "engines.intro":
    "Motor, her üye için düşünme işini yapan şeydir. Başka bir sıra seçmediğin sürece önce kendi girişlerin yanıt verir; ücretli olan her şey sen açana kadar kapalı kalır.",
  "engines.loadFailed": "Motorlar yüklenemedi. Sayfayı yenile.",
  "engines.fallback": "Motorlar listelenemedi.",
  "engines.noEngines": "Henüz bildirilen bir motor yok.",
  "engines.statesTitle": "Motorlar ve durumları",
  "engines.sectionsLabel": "Motor bölümleri",
  "engines.tab.overview": "Genel bakış",
  "engines.tab.providers": "Sağlayıcılar",
  "engines.tab.members": "Asistan atamaları",
  "engines.tab.usage": "Kullanım",
  "engines.asideLabel": "Anahtarlar ve harcama",
  "engines.keys.title": "Anahtarlar",
  "engines.keys.text":
    "Burada yalnızca ağ geçitlerinin anahtarları tutulacak. Claude ve ChatGPT girişlerini FreeDuet asla saklamaz.",
  "engines.keys.notBuilt":
    "Anahtar, motorun kendi kartından eklenir. Bu kurulumda saklanır ve bir daha gösterilmez.",
  "engines.spending.title": "Harcama",
  "engines.spending.text":
    "Harcama bu sayfada henüz gösterilmiyor. Ücretli bir motor, yalnızca bu kurulum izin veriyorsa çalışır.",
  "engines.today": "Bugün",
  "engines.reason.off":
    "Motorlar bu kurulumda kapalı (FREEDUET_ROUTER=off), bu yüzden gösterilecek bir şey yok.",
  "engines.reason.not_set_up":
    "Bu kurulumda hiçbir FreeDuet ajanı ayarlanmamış, bu yüzden gösterilecek motor yok.",
  "engines.reason.unreachable":
    "FreeDuet ajanı yanıt vermedi, bu yüzden motorlar şu an okunamıyor. Bu sayfa her 30 saniyede bir yeniden sorar.",
  "engines.state.ready": "Hazır",
  "engines.state.degraded": "Hazır, ama yakın zamanda hata verdi",
  "engines.state.limitedAt": "Sınırına ulaştı, şu zamana kadar: {at}",
  "engines.state.limited": "Şimdilik sınırına ulaştı",
  "engines.state.outOfCreditAt": "Kredisi bitti, yeniden deneme zamanı: {at}",
  "engines.state.outOfCredit": "Kredisi bitti",
  "engines.state.notAnsweringAt": "Yanıt vermiyor, yeniden deneme zamanı: {at}",
  "engines.state.notAnswering": "Şimdilik yanıt vermiyor",
  "engines.state.checking": "Yeniden yanıt verip vermediği kontrol ediliyor",
  "engines.state.gatewayKey":
    "Ağ geçidi anahtarı kabul etmedi. Verdiğin anahtarı kontrol et.",
  "engines.state.signedOut":
    "Oturum kapalı: motorun kendi girişiyle yeniden giriş yap",
  "engines.state.refusedWhy": "Çalıştırılmadı: {reason}",
  "engines.state.refused": "Çalıştırılmadı: neden bilinmiyor.",
  "engines.state.unknown": "Durum bilinmiyor",
  "engines.state.toolsAsText":
    "Son yanıtında araç çağrılarını kullanmak yerine metin olarak yazdı: araçları destekleyen bir model seç",
  "engines.pill.working": "Çalışıyor",
  "engines.pill.checking": "Kontrol ediliyor",
  "engines.pill.limited": "Sınırda",
  "engines.pill.outOfCredit": "Kredi bitti",
  "engines.pill.notAnswering": "Yanıt vermiyor",
  "engines.pill.signedOut": "Oturum kapalı",
  "engines.pill.locked": "Kilitli",
  "engines.pill.unknown": "Bilinmiyor",
  "engines.members.title": "Kim neyi kullanıyor",
  "engines.members.description":
    "Her üyenin denediği motorlar, denediği sırayla ve bir motor bittiğinde ne olacağı. Değişiklik üyenin sonraki mesajından itibaren geçerli olur ve geri alabilirsin.",
  "engines.members.col.member": "Üye",
  "engines.members.col.order": "Motor sırası",
  "engines.members.col.switching": "Bir motor bittiğinde",
  "engines.order.note":
    "Bir motoru taşımak için sürükle, sonra sırayı kaydet. Başka türlü seçmedikçe kendi girişlerin önce gelir: bir taşıma ücretsiz ya da ücretli bir motoru onların önüne koyuyorsa, önce onaylaman istenir.",
  "engines.order.warnTitle.free_before_login":
    "Ücretsiz bir motor, kendi girişinden önce yanıt verir",
  "engines.order.warnTitle.paid_before_free_or_login":
    "Ücretli bir motor, ücretsiz bir motorun ya da bir girişin önüne geçer",
  "engines.order.warnText.free_before_login":
    "Bu bir bulut hizmetiyse, bu üyenin mesajları önce o sağlayıcıya gider ve sağlayıcı bunları saklayabilir. Yanıtları da girişinin yanıtlarından daha düşük kalitede olabilir.",
  "engines.order.warnText.paid_before_free_or_login":
    "Ücretli bir motor, kendisinden sonraki motorlardan önce yanıt verir; bu yüzden verdiği yanıtlar para tutabilir. Listede ilk sıradaysa, her mesaj ilkinden itibaren para tutabilir. Yalnızca ücretli motorları açıp sınırlarını belirledikten sonra çalışır.",
  "engines.order.newLabel": "Yeni sıra:",
  "engines.order.tick": "Anladım, bu sırayı kullan",
  "engines.order.confirm": "Onayla",
  "engines.order.tickLabel": "Anladım, {name} için bu sırayı kullan",
  "engines.order.confirmLabel": "{name} için yeni sırayı onayla",
  "engines.order.cancelLabel": "{name} için yeni sırayı iptal et",
  "engines.order.own": "Senin sıran: girişler ilk sırada değil",
  "engines.order.recommended": "Önerilen sırayı kullan",
  "engines.order.recommendedLabel": "{name} için önerilen sırayı kullan",
  "engines.order.chipLabel": "{engine}, {total} içinde {position}. sıra",
  "engines.order.dragHint":
    "Taşımak için sürükle. Klavyeyle: Boşluk tuşu alır, ok tuşları taşır, Boşluk tuşu bırakır, Esc iptal eder.",
  "engines.order.liftedAnnounce":
    "{engine} alındı, {total} içinde {position}. sırada. Ok tuşları taşır, Boşluk bırakır, Esc iptal eder.",
  "engines.order.movedAnnounce":
    "{engine}, {total} içinde {position}. sıraya taşındı.",
  "engines.order.droppedAnnounce":
    "{engine}, {total} içinde {position}. sıraya bırakıldı.",
  "engines.order.cancelledAnnounce":
    "Taşıma iptal edildi. {engine}, {total} içinde {position}. sırada.",
  "engines.order.save": "Sırayı kaydet",
  "engines.order.saveLabel": "{name} için yeni sırayı kaydet",
  "engines.order.discard": "Değişiklikleri at",
  "engines.order.discardLabel": "{name} sırasındaki değişiklikleri at",
  "engines.order.unsaved": "Henüz kaydedilmedi",
  "engines.order.saveFailed": "Sıra kaydedilemedi.",
  "engines.claude.default": "Aboneliğin varsayılanı",
  "engines.claude.effort.low": "Düşük",
  "engines.claude.effort.medium": "Orta",
  "engines.claude.effort.high": "Yüksek",
  "engines.claude.effort.xhigh": "Çok yüksek",
  "engines.claude.effort.max": "En yüksek",
  "engines.claude.effortLabel": "Çaba",
  "engines.claude.note":
    "Yalnızca Claude Code için. Aboneliğinin kullanamadığı bir model, o turu Claude Code'un kendi hatasıyla bitirir. Hiçbir şey kapatılmaz ve “Aboneliğin varsayılanı” seçimi geri alır.",
  "engines.claude.modelAria": "{name} için Claude modeli",
  "engines.claude.effortAria": "{name} için Claude çabası",
  "engines.claude.saved":
    "Claude seçimi kaydedildi. Sonraki mesajdan itibaren geçerli olur.",
  "engines.members.saveFailed": "Seçimin kaydedilemedi.",
  "engines.members.undoFailed": "Bu değişiklik geri alınamadı.",
  "engines.mode.groupLabel": "{name} için, bir motor bittiğinde",
  "engines.mode.controlLabel": "{name} için {label}",
  "engines.mode.undoLabel": "{name} için değişikliği geri al",
  "engines.mode.automatic.label": "Otomatik geçiş yap",
  "engines.mode.automatic.effect":
    "Bir motor bittiğinde sıradaki yanıt verir ve hangisi olduğu sana söylenir.",
  "engines.mode.askFirst.label": "Önce bana sor",
  "engines.mode.askFirst.effect":
    "Bir motor bittiğinde sana sorulur: geçilsin mi, beklensin mi, yoksa başka bir motor mu söylersin.",
  "engines.leftOut.line": "Kullanılmıyor: {engine}, çünkü {why}.",
  "engines.leftOut.locked": "kurulumun dosyası buna izin vermiyor",
  "engines.leftOut.disabled": "kapalı",
  "engines.leftOut.paid_gateway":
    "ücretli bir ağ geçidi; FreeDuet bunları henüz çalıştırmıyor",
  "engines.leftOut.metered_off": "ücretli motorlar kapalı",
  "engines.leftOut.cap_zero": "harcama sınırı sıfır",
  "engines.leftOut.refused_free":
    "ücretsiz olmayan bir model adı veriyor, bu yüzden FreeDuet onu kullanmaz: ücretsiz bir model seçin",
  "engines.leftOut.refused_path":
    "adresi, FreeDuet'in bu sağlayıcı için desteklediği bir adres değil, bu yüzden FreeDuet onu kullanmaz: adresi değiştirin",
  "engines.leftOut.not_set_up": "bu kurulumda ayarlanmamış",
  "engines.leftOut.other": "çalışmayacak",
  "engines.chain.none": "Şu an bu üye için yanıt verebilecek motor yok.",
  "engines.chain.one": "Yalnızca {engine} denenir.",
  "engines.chain.many": "{list} denenir.",
  "engines.chain.then": ", sonra ",
  "engines.pin":
    "Kurulumun dosyası tarafından {engine} motoruna sabitlendi: asla başka bir motora geçmez.",
  "engines.alone":
    "Bu üye için yalnızca {engine} ayarlı, bu yüzden henüz geçilecek bir şey yok. Seçimin, geçilecek bir şey olunca kullanılmak üzere saklanır.",
  "engines.source.yours":
    "Senin seçimin. Kurulumun dosyası şunu söylüyor: {mode}.",
  "engines.source.file": "Kurulumun dosyasından.",
  "engines.block.not_at_the_computer":
    "Bunları FreeDuet'in çalıştığı bilgisayarda değiştir.",
  "engines.block.not_paired_with_the_computer":
    "Önce bu tarayıcıyı FreeDuet'in çalıştığı bilgisayarla eşleştir: orada `bash scripts/open.sh` komutunu çalıştır ve bağlantıyı burada aç.",
  "engines.block.agent_too_old": "Bunu değiştirmek için FreeDuet'i güncelle.",
  "engines.block.choices_unreadable":
    "Seçimlerin okunamadı, bu yüzden kurulumun ayarları kullanılıyor. Seçtiğin hiçbir şey kaybolmadı.",
  "engines.saved":
    "Kaydedildi. Üyenin sonraki mesajından itibaren geçerli olur.",
  "engines.undone":
    "Geri alındı. Önceki ayar, üyenin sonraki mesajından itibaren geçerli olur.",
  "engines.providers.title": "Motor ekle",
  "engines.providers.description":
    "Bir motoru aç, anahtarını yapıştır ve Kaydet'e bas, sonra Test'e bas. Değişiklik sonraki mesajdan itibaren geçerli olur.",
  "engines.providers.pickerLabel": "Sağlayıcı",
  "engines.providers.blurb.ollama": "Kendi bilgisayarında çalışan modeller.",
  "engines.providers.blurb.llamacpp":
    "Kendi bilgisayarında ya da ağında çalışan bir llama.cpp sunucusu.",
  "engines.providers.blurb.lmstudio":
    "Kendi bilgisayarındaki LM Studio'nun yerel sunucusu.",
  "engines.providers.blurb.freellmapi":
    "Kendi çalıştırdığın, birçok sağlayıcının ücretsiz katmanlarını tek bir adresin arkasında toplayan bir yönlendirici.",
  "engines.providers.blurb.groq":
    "Hızlı açık modeller, günlük sınırlarla ücretsiz.",
  "engines.providers.blurb.google": "Gemini modelleri, sınırlarla ücretsiz.",
  "engines.providers.blurb.mistral":
    "Ücretsiz planda Mistral modelleri, sınırlarla.",
  "engines.providers.blurb.openrouter":
    "Yalnızca hiçbir şeye mal olmayan modeller: :free ile biten bir kimlik ya da openrouter/free.",
  "engines.providers.blurb.cloudflare":
    "Cloudflare üzerindeki açık modeller, günlük bir kotayla ücretsiz. Adrese kendi hesabını yaz.",
  "engines.providers.blurb.cerebras": "Çok hızlı açık modeller.",
  "engines.providers.blurb.anthropic-api":
    "Kullandıkça öde kredileriyle Claude.",
  "engines.providers.tag.local": "Yerel",
  "engines.providers.tag.router": "Gelişmiş: kendi yönlendiricin",
  "engines.providers.tag.free": "Sınırlarla ücretsiz",
  "engines.providers.tag.trial": "Deneme, kart gerekir",
  "engines.providers.tag.paid": "Ücretli",
  "engines.providers.cloudWarning":
    "Bu hizmete gönderilen veriler bilgisayarından çıkar.",
  "engines.providers.routerWarning":
    "Mesajların yönlendiriciye gider; yönlendirici bunları içinde açtığın ücretsiz sağlayıcılara iletir. Mesajlar bilgisayarından çıkar ve bu sağlayıcılar onları saklayabilir.",
  "engines.providers.routerAdvanced":
    "Gelişmiş seçenek, önerilen bir varsayılan değil: proje kendini yalnızca kişisel deneme amaçlı olarak tanımlıyor. FreeDuet onu kurmaz ya da çalıştırmaz. Sağlayıcı anahtarların onun içinde kalır; FreeDuet yalnızca onun sana verdiği tek erişim belirtecini saklar.",
  "engines.providers.routerAddress":
    "Kendi varsayılan portu olan 3001, FreeDuet'in portudur. Onu başka bir portta çalıştır ve adresi sonunda /v1 olacak şekilde yaz. Bu bilgisayarda http yeterlidir. Bu bilgisayarın dışında yalnızca kendi ağın kabul edilir (bir LAN adresi ya da bir .local adı) ve https ile. Herkese açık bir ana makine reddedilir.",
  "engines.providers.address": "Sunucu adresi",
  "engines.providers.loadList": "Listeyi yükle",
  "engines.providers.saveSettings": "Ayarları kaydet",
  "engines.providers.test": "Test",
  "engines.providers.freeModelsNote":
    "Ücretsiz modeller sık değişir ve gönderdiklerini saklayabilir.",
  "engines.providers.freeModelsLoading":
    "Araç kullanabilen ücretsiz modeller yükleniyor.",
  "engines.providers.freeModelsStale":
    "OpenRouter'a şu an ulaşılamadı. Bu, en son yüklenen listedir.",
  "engines.providers.freeModelsFallback":
    "OpenRouter'a şu an ulaşılamadı. Yalnızca ücretsiz yönlendirici sunuluyor.",
  "engines.providers.freeRouterLabel":
    "openrouter/free (OpenRouter ücretsiz bir model seçer)",
  "engines.providers.keySaved": "Anahtar kaydedildi. Bir daha gösterilmez.",
  "engines.providers.keyPlaceholder": "Anahtarı buraya yapıştır",
  "engines.providers.notOnKey":
    "Henüz açık değil. Anahtarı yapıştır ve Kaydet'e bas.",
  "engines.providers.notOnSettings":
    "Henüz açık değil. Bir model seç ve Ayarları kaydet'e bas.",
  "engines.providers.settingsSaved":
    "Kaydedildi. Sonraki mesajdan itibaren geçerli olur.",
  "engines.providers.keyRemoved": "Anahtar kaldırıldı. Motor kapalı.",
  "engines.providers.lockedOwnFile":
    "Kendi motor dosyanı yazdın, bu yüzden bu kartlar onu yalnızca gösterir. Değişikliği orada yap.",
  "engines.providers.users.paid":
    "Harcama sınırları gelene kadar kapalı. FreeDuet, o zamana kadar ücretli bir motorun çalışmasına izin vermez.",
  "engines.providers.users.trial":
    "Ücretsiz katmanı kart gerektiren bir deneme olduğu için FreeDuet onu ücretsiz olarak sunmaz. Kapalı kalır.",
  "engines.providers.users.members":
    "Üyeler için: evet, Claude girişlerinden sonra. Lite yardımcılar için: evet.",
  "engines.providers.users.notYet":
    "Üyeler için: henüz değil. Lite yardımcılar için: evet.",
  "engines.providers.check.ok": "Yanıt verdi. Çalışıyor.",
  "engines.providers.check.key_rejected":
    "Anahtar kabul edilmedi. Kontrol et ve yeniden kaydet.",
  "engines.providers.check.model_missing":
    "Sunucu bu modeli tanımıyor. Model adını kontrol et.",
  "engines.providers.check.rate_limited":
    "Sınır ya da kredi şimdilik tükendi. Daha sonra yeniden dene.",
  "engines.providers.check.other":
    "Hiçbir şey yanıt vermedi ya da yanıt anlaşılamadı.",
  "engines.providers.check.busy":
    "Sağlayıcı şu anda aşırı yüklü: daha sonra tekrar dene ya da daha hafif bir model seç.",
  "engines.providers.refusal.paid":
    "Bu motor ücretli. Harcama sınırları gelene kadar burada açılamaz.",
  "engines.providers.refusal.trial_needs_card":
    "Ücretsiz katmanı kart isteyen bir deneme olduğu için ücretsiz olarak sunulmuyor. Burada açılamaz.",
  "engines.providers.refusal.key_first":
    "Önce bir anahtar kaydet. Hiçbir şey değişmedi.",
  "engines.providers.refusal.address_host":
    "Bu adrese izin verilmiyor. Anahtar yalnızca sağlayıcının kendi adresine gider, yerel bir motor da yalnızca bu bilgisayara ya da kendi ağına. Hiçbir şey değişmedi.",
  "engines.providers.refusal.members_shape":
    "Bu üyeler seçilemez. Hiçbir şey değişmedi.",
  "engines.providers.refusal.switch_on_first":
    "Üye seçmeden önce motoru aç. Hiçbir şey değişmedi.",
  "engines.providers.refusal.model_first":
    "Önce bir model seç. Hiçbir şey değişmedi.",
  "engines.providers.refusal.address_first":
    "Önce sunucu adresini yaz (Cloudflare için kendi hesabını içeren adres). Hiçbir şey değişmedi.",
  "engines.providers.refusal.address_shape":
    "Bu sunucu adresi geçerli değil. Hiçbir şey değişmedi.",
  "engines.providers.refusal.address_fixed":
    "Bu sağlayıcının adresi değiştirilemez. Hiçbir şey değişmedi.",
  "engines.providers.refusal.model_shape":
    "Bu model adı geçerli değil. Hiçbir şey değişmedi.",
  "engines.providers.refusal.model_not_free":
    "Burada yalnızca ücretsiz bir model kabul edilir: :free ile biten ya da openrouter/free. Hiçbir şey değişmedi.",
  "engines.providers.refusal.model_not_listed_free":
    "Bu sağlayıcıda yalnızca ücretsiz bir model kabul edilir: Kilo Gateway'de kilo-auto/free ya da :free ile biten bir kimlik, Z.ai'de glm-4.7-flash veya glm-4.5-flash. Hiçbir şey değişmedi.",
  "engines.providers.refusal.model_not_flash":
    "Google AI Studio'da yalnızca Flash modellerinin (örneğin gemini-3.8-flash) ücretsiz katmanı var. Hiçbir şey değişmedi.",
  "engines.providers.refusal.key_shape":
    "Bu bir anahtara benzemiyor. Hiçbir şey kaydedilmedi.",
  "engines.providers.refusal.no_key_needed": "Bu motor anahtar istemez.",
  "engines.providers.refusal.file_is_yours":
    "Kendi motor dosyanı yazmışsın, bu yüzden bu sayfa ona dokunmaz. Değişikliği orada yap.",
  "engines.providers.refusal.unknown_provider": "Böyle bir sağlayıcı yok.",
  "engines.providers.refusal.invalid":
    "Bu değişiklik kabul edilmiyor. Hiçbir şey değişmedi.",
  "engines.providers.refusal.file_unreadable":
    "Motor dosyası okunamadı. Hiçbir şey değişmedi.",
  "engines.providers.refusal.file_not_written":
    "Değişiklik kaydedilemedi. Hiçbir şey değişmedi.",
  "engines.providers.refusal.no_audit":
    "Bu kurulum değişikliği kaydedemiyor, bu yüzden hiçbir şey değişmedi.",
  "engines.providers.refusal.unreachable":
    "FreeDuet'in motor hizmeti yanıt vermedi. Hiçbir şey değişmedi.",
  "engines.providers.freeNote":
    "“Ücretsiz”, FreeDuet'in sağlayıcının koşullarından aldığı etikettir. Bazı sağlayıcılar (örneğin Google), projen için faturalandırma açıksa sana fatura keser.",
  "engines.providers.googleData":
    "Google’ın ücretsiz katmanında gönderdiklerin ürünlerini geliştirmek için kullanılabilir ve insanlar tarafından okunabilir. AEA, İsviçre ve Birleşik Krallık’ta bu geçerli değil.",
  "engines.providers.liveNote":
    "Live modeli: bir ses modeli. FreeDuet, sesli yanıtının yazıya dökümünü okur ve ses kaydı tutmaz.",
  "engines.providers.blurb.kilo":
    "Kilo Gateway üzerinden birçok sağlayıcının ücretsiz modelleri.",
  "engines.providers.blurb.anonrouter":
    "Önceden yüklenen krediyle kullanım başına ödenen özel yapay zekâ modelleri. Para tutar, bu yüzden burada açılamaz.",
  "engines.providers.blurb.zai": "Z.ai’nin ücretsiz GLM modelleri.",
  "engines.providers.kiloData":
    "Kilo’nun ücretsiz modelleri, aldıklarını kaydedip hizmetlerini geliştirmek için kullanan sağlayıcılarda çalışabilir. Üyeler e-posta ve kişisel verilerle ilgilenir: işi özel olan bir üyeyi seçme.",
  "engines.providers.zaiData":
    "Z.ai’nin sunucuları Çin’de. FreeDuet, Z.ai’nin veri koşullarını henüz denetlemedi.",
  "engines.providers.useFor": "Kullanım alanı",
  "engines.providers.useForNone":
    "Henüz hiçbir üye kullanmıyor. Lite yardımcılar kullanıyor. Çalışmalarını bu hizmete göndermesine izin vereceğin üyeleri işaretle.",
  "engines.providers.warn.inbox": "Postanı bu hizmete gönderir.",
  "engines.providers.warn.concierge": "Rezervasyonlarını bu hizmete gönderir.",
  "engines.providers.modelsEmpty": "Liste boş. Model adını yaz.",
  "engines.providers.modelsLoaded": {
    one: "{count} model yüklendi. Kutudan birini seç.",
    other: "{count} model yüklendi. Kutudan birini seç.",
  },
  "engines.providers.switchOn": "{name} motorunu aç",
  "engines.providers.changeFailed": "Bu değiştirilemedi.",
  "engines.providers.keySaveFailed": "Anahtar kaydedilemedi.",
  "engines.providers.listFailed": "Liste yüklenemedi.",
  "engines.providers.keyRemoveFailed": "Anahtar kaldırılamadı.",
  "engines.providers.saveFailed": "Bu kaydedilemedi.",
  "engines.providers.testFailed": "Test çalıştırılamadı.",
  "engines.tokens.title": "Tokenlar",
  "engines.tokens.description":
    "Her üyenin her motorda kullandığı miktar, motorun kendi bildirdiği şekilde. Günler UTC'ye göre sayılır.",
  "engines.tokens.fallback": "Token sayıları yüklenemedi.",
  "engines.tokens.empty": "Henüz sayılan bir tur yok.",
  "engines.tokens.unavailable": "Token sayıları şu an kullanılamıyor.",
  "engines.tokens.problem":
    "Sayıları tutan dosya okunamadı, bu yüzden bazı sayılar eksik olabilir.",
  "engines.tokens.notReported": "bildirilmedi",
  "engines.tokens.col.engine": "Motor",
  "engines.tokens.col.week": "Son 7 gün",
  "engines.tokens.allMembers": "Tüm üyeler",
  "engines.tokens.note":
    "Giriş, modele verilen her tokeni sayar, önbellektekiler dahil. Her satır motor denemelerini sayar: aynı motorda yeniden deneme yeniden sayılır. Motorun hiçbir şey bildirmediği bir deneme süre ekler, token eklemez. Süre burada, her denemenin başından sonuna kadar ölçülür.",
  "engines.tokens.savedWeek": "Son 7 günde tasarruf edilen",
  "engines.tokens.savedNote":
    "Tasarruf, bulutta ya da kendi bilgisayarında ücretsiz motorlardan geçen tokenlar demektir. Claude Code aboneliğin sabit ücretlidir ve ücretli motorlar para tutar, bu yüzden ikisi de sayılmaz.",
  "engines.tokens.currencyHelp":
    "Avro ile dolar arasında geçmek için bir tutara tıkla.",
  "engines.tokens.reference":
    "{model} liste fiyatlarıyla (milyon tokenda {input} giriş, {output} çıkış, {date}); {euro} = {rate} ({rateDate}).",
  "engines.tokens.under": "{amount} altında",
  "engines.tokens.nothingYet": "henüz yok",
  "engines.tokens.plus": "artı {time}",
  "engines.tokens.toDollars": "{amount}. Tutarları dolar olarak göster",
  "engines.tokens.toEuros": "{amount}. Tutarları avro olarak göster",
  "engines.tokens.amount": "{amount} token",
  "engines.tokens.timeLocal": "kendi GPU'nda {time}",
  "engines.tokens.timeCloud": "ücretsiz bir bulut motorunda {time}",
  "engines.tokens.and": " ve ",
  "engines.tokens.timeTail": "{parts}, token bildirilmedi",
  "engines.tokens.cell": "{input} giriş · {output} çıkış",
  "engines.tokens.partial": "{total} denemenin {reported} tanesi bildirildi",
  "engines.dur.under": "1 dk altında",
  "engines.dur.min": "{minutes} dk",
  "engines.dur.hourMin": "{hours} sa {minutes} dk",
  "engines.usage.bySource": "Kaynağa göre",
  "engines.usage.byMember": "Üyeye göre",
  "engines.usage.time": "Süre",
  "engines.usage.source.person": "Sen",
  "engines.usage.source.routine": "Rutinler",
  "engines.usage.source.handoff": "Üyeler arası",
  "engines.usage.source.other": "Diğer",
  "engines.usage.source.unknown": "Daha önce (kaydedilmedi)",
  "engines.usage.title": "Son 7 günün dağılımı",
  "engines.usage.note":
    "Paylar, motorların bildirdiği tokenlara (giriş artı çıkış) göredir; Süre seçiliyse süreye göredir. Token bildirmeyen denemeler yalnızca süre ekler. “Sen” kendi mesajların, “Rutinler” rutinler ve check-in'ler, “Üyeler arası” devirler, “Diğer” ise bir dağıtımın kendi çalıştırmaları gibi geri kalan her şeydir.",
  "engines.usage.nothing": "Son 7 günde hiçbir şey sayılmadı.",
  "engines.usage.chartsFailed":
    "Kullanım grafikleri çizilemedi. Aşağıdaki tablo etkilenmedi.",
  "engines.usage.restMembers": "Diğer üyeler",
  "engines.usage.limitTitle": "Plan sınırları",
  "engines.usage.limitNone":
    "Şu an hiçbir motor bir sınır yüzünden bekletilmiyor.",
  "engines.usage.limitNote":
    "Planının haftalık sınırının yüzdesi gösterilmez: abonelik bunu FreeDuet'e bildirmez. Bir motor bunu yalnızca bir sınıra ulaştığında, geri dönmesi beklenen saatle birlikte söyler.",
  "engines.usage.limitFive":
    "Son 5 saat: {percent}, {time} saatinde sıfırlanır",
  "engines.usage.limitFiveNoTime": "Son 5 saat: {percent}",
  "engines.usage.limitWeek": "Hafta: {percent}, {time} saatinde sıfırlanır",
  "engines.usage.limitWeekNoTime": "Hafta: {percent}",
  "engines.usage.limitSeen": "{time} saatinde okundu",
  "engines.usage.limitOk": "sınırlar içinde",
  "engines.usage.limitWarn": "sınıra yakın",
  "engines.usage.limitHit": "sınıra ulaşıldı, {time} saatine kadar",
  "engines.usage.limitHitNow": "sınıra ulaşıldı",
  "engines.usage.range": "{from} – {to}, UTC günleri",
  "engines.usage.splitBy": "Ayır",
  "engines.usage.measure": "Ölçü",
  "engines.usage.perDay": "{title}: günlük {metric}",
  "engines.usage.perDayUtc": "{title}: günlük {metric}, UTC",
  "engines.usage.day": "Gün",
  // connections-begin
  "connections.connect": "Bağlan",
  "connections.reconnect": "Yeniden bağlan",
  "connections.connected": "Bağlı",
  "connections.teamAccount": "Ekip hesabı",
  "connections.disconnect": "Bağlantıyı kes",
  "connections.disconnecting": "Bağlantı kesiliyor…",
  "connections.startFailed":
    "Bağlanma başlatılamadı, bu yüzden hiçbir şey bağlanmadı. Yeniden dene; sürerse bir yöneticiye sor.",
  "connections.list.auth.no-broker":
    "Uygulama bağlama henüz ayarlanmamış, bu yüzden hiçbir şey kaydedilmedi. Bir yöneticiden ayarlamasını iste.",
  "connections.list.auth.not-supported":
    "Buradaki uygulamalar, uygulamanın sayfasındaki Bağlan ile bir kez bağlanır. Eylem eylem yetkilendirilmezler.",
  "connections.list.auth.missing-handle":
    "Bu bağlantı hangi yetkilendirmeyi tamamladığını söylemiyor, bu yüzden hiçbir şey yapılmadı. Uygulamanın sayfasından yeniden başla.",
  "connections.list.auth.no-attempt":
    "Tamamlayabileceğin devam eden bir yetkilendirme yok. Süresi dolmuş ya da başka bir oturumda başlamış olabilir. Uygulamanın sayfasından yeniden başla.",
  "connections.list.auth.vendor-unavailable":
    "{product} o yetkilendirmeyi tamamlamaya çalışırken uygulama yanıt vermedi, bu yüzden hiçbir şey kaydedilmedi. Birazdan bağlantıyı yeniden dene.",
  "connections.list.auth.not-your-authorization":
    "Bu bağlantı, devam eden yetkilendirmenle eşleşmiyor, bu yüzden hiçbir şey kaydedilmedi. Onu başlattığın sekmede tamamla ya da uygulamanın sayfasından yeniden başla.",
  "connections.list.auth.not-finished":
    "O yetkilendirme henüz tamamlanmadı, bu yüzden hiçbir şey kaydedilmedi. Uygulamada tamamla, sonra bağlantıyı yeniden aç.",
  "connections.list.auth.authorization-failed":
    "Uygulama o yetkilendirmeyi tamamlamadı, bu yüzden hiçbir şey kaydedilmedi. Uygulamanın sayfasından yeniden başla.",
  "connections.list.auth.context-changed":
    "Yetkilendirme açıkken uygulamanın hesabı değişti, bu yüzden hiçbir şey kaydedilmedi. Eski hesaba verilen erişim kaldırıldı. Uygulamanın sayfasından yeniden başla.",
  "connections.list.auth.not-permitted":
    "Artık o uygulamanın hesabını bağlayamazsın, bu yüzden hiçbir şey kaydedilmedi. Yetkilendirme açıkken erişimin ya da uygulamanın kurulumu değişti. Tamamlamayı bekliyorsan bir yöneticiye sor.",
  "connections.list.auth.cancelled":
    "O yetkilendirme tamamlanırken iptal edildi, bu yüzden hiçbir şey kaydedilmedi. Verdiği erişim kaldırıldı.",
  "connections.list.auth.cancelled-left-live":
    "O yetkilendirme tamamlanırken iptal edildi, bu yüzden hiçbir şey kaydedilmedi. Verdiği erişim kaldırılamadı, bu yüzden uygulama iptal ettiğin eyleme hâlâ izin veriyor olabilir. Kaldırmak için uygulamanın sayfasından bağlantıyı kes, sonra yeniden bağlan ve yalnızca istediğini yetkilendir.",
  "connections.list.auth.not-recorded":
    "O yetkilendirme kaydedilemedi, bu yüzden hiçbir şey kaydedilmedi. Uygulamanın sayfasından yeniden başla; sürerse bir yöneticiye sor.",
  "connections.list.description":
    "Asistanlarının senin adına kullandığı uygulamalar ve hesaplar. Bağlamak ya da değiştirmek için birini aç.",
  "connections.list.connectFailed":
    "O hesap bağlanamadı. Hiçbir şey kaydedilmedi. Yeniden dene.",
  "connections.list.title": "Bağlantıların",
  "connections.list.loading": "Bağlantılar yükleniyor…",
  "connections.list.loadError":
    "Bağlantıların yüklenemedi. Sayfayı yenile; sürerse bir yöneticiye sor.",
  "connections.list.empty":
    "Henüz bağlanacak bir şey yok. Uygulamalar, bir yönetici onları açtıktan sonra burada görünür.",
  "connections.list.count": "{inUse} kullanımda · toplam {total}",
  "connections.list.search": "Bağlantılarda ara",
  "connections.list.noMatch": "“{query}” ile eşleşen bir şey yok.",
  "connections.list.linksError":
    "GitHub ve Slack yüklenemedi, bu yüzden listelenmediler. Sayfayı yenile.",
  "connections.list.connectNamed": "{title} uygulamasına bağlan",
  "connections.list.reconnectNamed": "{title} uygulamasına yeniden bağlan",
  "connections.app.landed": "Az önce {action} eylemini yetkilendirdin.",
  "connections.app.pendingTitle": "Hesap",
  "connections.app.loadError":
    "Bu bağlantı yüklenemedi. Sayfayı yenile; sürerse bir yöneticiye sor.",
  "connections.app.appLoadError":
    "Bu uygulama yüklenemedi. Sayfayı yenile; sürerse bir yöneticiye sor.",
  "connections.app.notSetUp":
    "{title} henüz ayarlanmamış. Kimse bağlayamadan önce bir yönetici onu açmalı.",
  "connections.app.sharedDesc":
    "Kuruluşun tarafından paylaşılıyor. Asistanlar ekip hesabı olarak davranır.",
  "connections.app.brokeredDesc":
    "Asistanlar bunu senin adına kullanır ve yalnızca senin görebildiğini görür.",
  "connections.app.reassurance": "Hiçbir asistan bunu senin adına kullanamaz.",
  "connections.app.tripPerAction": "Aşağıdan istediğin eylemleri yetkilendir.",
  "connections.app.tripConnect":
    "Bağlanmak, erişimi onaylaman için seni {title} uygulamasına götürür.",
  "connections.app.connectedDesc":
    "İzin verdiğin asistanlar {title} hesabını senin adına kullanır. Bağlantıyı kesmek, onların erişimini her yerde kaldırır.",
  "connections.app.notYours": "Bu uygulamayı kendin bağlamazsın.",
  "connections.app.oneShared":
    "Asistanlar bu uygulama için herkes için aynı olan tek bir paylaşılan hesap kullanır.",
  "connections.app.noApp": "{product} içinde bu adda bir uygulama yok.",
  "connections.app.yourAccount": "Hesabın",
  "connections.app.notAvailable":
    "Henüz kullanılamıyor. Önce bir yönetici bunu açmalı.",
  "connections.app.connectedAsYou":
    "İzin verdiğin asistanlar bunu senin adına kullanır ve yalnızca senin görebildiğini görür.",
  "connections.app.notConnected":
    "Hiçbir asistan bunu senin adına kullanamaz. Bağlanmak, erişimi onaylaman için seni {vendor} uygulamasına götürür.",
  "connections.app.disconnectedDone":
    "Bağlantı kesildi. {product} artık {vendor} hesabını kullanamaz.",
  "connections.app.disconnectedUnconfirmed":
    "Burada bağlantı kesildi. {vendor} bunu onaylamadı, bu yüzden {product} uygulamasını {vendor} hesabının üçüncü taraf erişim ayarlarından da kaldır.",
  "connections.app.accessDesc":
    "İzin verdiklerin, {vendor} tarafından kaydedildiği şekilde. Bu, {product} uygulamasının istediğinden az olabilir.",
  "connections.app.access": "Erişim",
  "connections.app.allowed": "İzin verildi",
  "connections.app.vendorDidntSay": "{vendor} söylemedi.",
  "connections.identity.toolsDesc":
    "Asistanlarının, senin depolarını senin adına okumasına ve değiştirmesine izin verir. Bunu yukarıdaki hesabından ayrı olarak bağlarsın.",
  "connections.identity.tools": "Araçlar",
  "connections.identity.githubTools": "GitHub araçları",
  "connections.identity.notConnected": "Bağlı değil",
  "connections.mail.neverRun": "Henüz çalışmadı.",
  "connections.mail.lastRun": {
    one: "Son çalışma {when}: {count} mesaj. Toplam {total}.",
    other: "Son çalışma {when}: {count} mesaj. Toplam {total}.",
  },
  "connections.mail.on": "Açık. {activity}",
  "connections.mail.off": "Kapalı",
  "connections.mail.switchOff": "Kapat",
  "connections.mail.switchOn": "Aç",
  "connections.mail.delete": "Sil",
  "connections.mail.lastProblem": "Son sorun: {error}",
  "connections.mail.description":
    "Sohbette istediğin kalıcı kurallar. Asistanların bunları tutar ve birkaç dakikada bir yeni postaya uygular; bunlar Gmail filtreleri değildir. Bir kuralı silmek, onun daha önce yaptıklarını geri almaz.",
  "connections.mail.title": "Posta kuralları",
  "connections.mail.search": "Posta kurallarında ara",
  "connections.mail.statusLabel": "Kural durumu",
  "connections.mail.allStatuses": "Tüm durumlar",
  "connections.mail.optActive": "Etkin",
  "connections.mail.optPaused": "Duraklatıldı",
  "connections.mail.active": "Etkin",
  "connections.mail.paused": "Duraklatıldı",
  "connections.mail.noMatch": "Bu filtrelerle eşleşen kural yok.",
  "connections.mail.paging": {
    one: "{count} kuraldan {from}–{to}",
    other: "{count} kuraldan {from}–{to}",
  },
  "connections.mail.previous": "Önceki",
  "connections.mail.next": "Sonraki",
  "connections.secret.aMember": "Bir üye",
  "connections.secret.doneMemberCal":
    "Bağlandı. {name} artık postanı ve takvimini senin adına okuyabilir.",
  "connections.secret.doneMember":
    "Bağlandı. {name} artık postanı senin adına okuyabilir.",
  "connections.secret.doneBotsCal":
    "Bağlandı. İzin verdiğin asistanlar artık postanı ve takvimini senin adına okuyabilir.",
  "connections.secret.doneBots":
    "Bağlandı. İzin verdiğin asistanlar artık postanı senin adına okuyabilir.",
  "connections.secret.notAvailable":
    "Henüz kullanılamıyor. Önce bir yönetici bunu açmalı.",
  "connections.secret.statusError":
    "Bunu bağlayıp bağlamadığın yüklenemedi. Sayfayı yenile; sürerse bir yöneticiye sor.",
  "connections.secret.yourAccount": "Hesabın",
  "connections.secret.connectedCal":
    "{address} olarak bağlandı. Takvimin de bağlı. İzin verdiğin asistanlar bunu senin adına kullanır.",
  "connections.secret.connectedNoCal":
    "{address} olarak bağlandı. Hiçbir takvim bağlı değil. İzin verdiğin asistanlar bunu senin adına kullanır.",
  "connections.secret.notConnected":
    "Hiçbir asistan bunu senin adına kullanamaz. Gmail'ini bağlamak için aşağıya bir uygulama parolası yapıştır.",
  "connections.secret.useDifferent": "Farklı bir uygulama parolası kullan",
  "connections.secret.disconnected":
    "Bağlantı kesildi. {product} artık postanı ya da takvimini okuyamaz. Uygulama parolasının çalışmayı kesmesinden emin olmak için onu {url} adresinde de sil.",
  "connections.secret.formDesc":
    "Google'da iki adım, sonra verdiklerini yapıştır. Gmail kabul etmedikçe hiçbir şey kaydedilmez.",
  "connections.secret.connectTitle": "Bağlan",
  "connections.secret.memberWillUse": "{name} bu posta kutusunu kullanacak.",
  "connections.secret.step1Lead":
    "Google hesabın için 2 Adımlı Doğrulamayı aç, sonra şu adreste bir uygulama parolası oluştur:",
  "connections.secret.step1Tail":
    ". Adını {product} koy ve on altı harfi kopyala.",
  "connections.secret.step2Lead":
    "Asistanlarının takvimini de görmesine izin vermek için: Google Takvim'de Ayarlar'ı aç, takvimini seç ve şunu kopyala:",
  "connections.secret.step2Link": "iCal biçiminde gizli adres",
  "connections.secret.step2Tail": ". Bu isteğe bağlıdır.",
  "connections.secret.address": "Gmail adresin",
  "connections.secret.password": "Uygulama parolası",
  "connections.secret.passwordHint":
    "Google'dan gelen on altı harf, boşluklu ya da boşluksuz. Her zamanki parolan değil.",
  "connections.secret.calendar": "Takvimin gizli adresi (isteğe bağlı)",
  "connections.secret.calendarHint":
    "Bu adrese sahip olan herkes takvimini okuyabilir, bu yüzden parola kadar dikkatle saklanır.",
  "connections.secret.checking": "Gmail ile kontrol ediliyor…",
  "connections.secret.canDoTitle":
    "Bu, asistanlarının neler yapmasına izin verir",
  "connections.secret.canDoDesc":
    "Bir uygulama parolası tüm posta kutunu açar, bu yüzden bunun ne yaptığını bilmekte fayda var.",
  "connections.secret.canDo":
    "Asistanların postanı arayıp okuyabilir ve takvimine bakabilir. Hiçbir şeyi silemez, taşıyamaz ya da etiketleyemez. Bir yanıt, ancak sen onayladıktan sonra ve yalnızca iletide zaten bulunan kişilere gönderilir. İstediğin zaman bağlantıyı kesebilirsin ve uygulama parolasını Google'da dilediğin zaman silebilirsin.",
  "connections.mode.goesShared": "Paylaşılan hesabın bağlantısı kesilecek.",
  "connections.mode.goesNoShared": "Bağlı bir paylaşılan hesap yok.",
  "connections.mode.goesPersonal": {
    one: "{count} kişisel hesabın bağlantısı kesilecek.",
    other: "{count} kişisel hesabın bağlantısı kesilecek.",
  },
  "connections.mode.makeShared": "{title} uygulamasını paylaşılan yap",
  "connections.mode.makePersonal": "{title} uygulamasını kişisel yap",
  "connections.mode.titleShared": "Tek bir {title} hesabı paylaşılsın mı?",
  "connections.mode.titlePersonal": "Herkese kendi {title} hesabı verilsin mi?",
  "connections.mode.checking": "Bunun neyi değiştireceği kontrol ediliyor…",
  "connections.mode.everyone":
    "Bu uygulamayla bir asistan kullanan herkes bu tek hesap olarak davranacak.",
  "connections.cancel": "İptal",
  "connections.dir.description":
    "{name} uygulama dizini. Araçlarını asistanların kullanımına açmak için bir uygulama ekle. Her kişi, uygulama bir şey okumadan önce yine de kendi hesabını bağlar.",
  "connections.dir.appsTitle": "Uygulamalar",
  "connections.dir.appsDesc":
    "Ada göre ara. Burada kimse bu uygulamaları incelemedi.",
  "connections.dir.searchAria": "{name} uygulamalarında ara",
  "connections.dir.searchPlaceholder": "Uygulama adına göre ara",
  "connections.dir.noMatch": "“{query}” ile eşleşen bir {name} uygulaması yok.",
  "connections.dir.none": "{name} hiçbir uygulama döndürmedi.",
  "connections.dir.actions": { one: "{count} eylem", other: "{count} eylem" },
  "connections.dir.added": "Eklendi",
  "connections.dir.adding": "Ekleniyor…",
  "connections.dir.add": "Ekle",
  "connections.grants.consentFailed":
    "{product} bir onay bağlantısı olmadan yanıt verdi, bu yüzden hiçbir şey yetkilendirilmedi. Yeniden dene; sürerse bir yöneticiye sor.",
  "connections.grants.title": "Eylemler",
  "connections.grants.readError":
    "Bu hesabın şu an nelere izin verdiği okunamadı.",
  "connections.grants.retry": "Yeniden dene",
  "connections.grants.description":
    "Her eylemin istediği izne göre gruplandı. Bu, onay ekranının gösterdiğiyle eşleşir.",
  "connections.grants.search": "Eylemlerde ara",
  "connections.grants.wholeApp": "Bu uygulamadaki her şey, birlikte onaylanır",
  "connections.grants.noPermission": "Kendine ait bir izin istemez",
  "connections.grants.needs": "{scopes} gerekir",
  "connections.grants.authorize": "Yetkilendir",
  "connections.grants.hidden": {
    one: "Henüz yetkilendirilmemiş {count} eylem daha var. Bulmak için ara.",
    other:
      "Henüz yetkilendirilmemiş {count} eylem daha var. Birini bulmak için ara.",
  },
  "connections.grants.noMatch": "Bu aramayla eşleşen eylem yok.",
  "connections.grants.before": "{action} eylemini yetkilendirmeden önce",
  "connections.grants.continue": "Onaya devam et",
  "connections.grants.notRequired": "Yetkilendirme gerekmez.",
  "connections.grants.authorized": "Yetkilendirildi.",
  "connections.grants.notYet": "Henüz yetkilendirilmedi.",
  "connections.grants.notYetAdmin":
    "Henüz yetkilendirilmedi. Bir yönetici yetkilendirebilir.",
  "connections.grants.missing":
    "{missing} eksik. Bir yönetici bunu ayarlamalı. Yetkilendirmek bunu düzeltemez.",
  "connections.grants.missingSetting":
    "Bir ayar eksik. Bir yönetici bunu ayarlamalı. Yetkilendirmek bunu düzeltemez.",
  "connections.grants.unknown": "Bu şu an okunamadı. {reason}",
  "connections.row.connectKey":
    "Bu uygulama bir giriş sayfasıyla değil, bir anahtarla bağlanır, bu yüzden hiçbir şey bağlanmadı. Sayfayı yenile ve Bağlan'a yeniden bas.",
  "connections.row.noAuth":
    "{title} için bir hesap gerekmez. Ona sahip olan asistanlar onu olduğu gibi kullanabilir.",
  "connections.row.verified": "Anahtarınla bağlandı. Son kontrol: {date}.",
  "connections.row.failedCheck":
    "Anahtarın {title} ile yapılan bir kontrolü geçemedi. Sorun anahtar ya da {title} olabilir. Hesabın hâlâ bağlı. Yeniden denemek için Yeniden kontrol et'e bas ya da bağlantıyı kes ve yeni bir anahtarla bağlan.",
  "connections.row.noSafeCheck":
    "Anahtarınla bağlandı. {title} ile kontrol edilmedi. O sırada {title} bir anahtarı kontrol etmenin güvenli bir yoluna sahip değildi. Bu, anahtarınla değil, uygulamayla ilgili.",
  "connections.row.unchecked":
    "Anahtarınla bağlandı. {title} ile kontrol edilmedi.",
  "connections.row.keyStillWorks":
    "Bağlantı kesildi. Anahtarın {title} üzerinde hâlâ çalışıyor. Tüm erişimi durdurmak için onu orada değiştir.",
  "connections.row.asksForKey":
    "{title}, zaten sahip olduğun bir anahtarla bağlanır. Bağlan onu ister.",
  "connections.row.signedIn": "{title} ile giriş yapıldı. {description}",
  "connections.row.yourAccount": "Hesabın",
  "connections.row.keyMissing": "Anahtar yok",
  "connections.row.recheck": "Yeniden kontrol et",
  "connections.row.rechecking": "Kontrol ediliyor…",
  "connections.row.perAction": "Eylem eylem onaylanır",
  "connections.row.connectYour": "Hesabını bağla",
  "connections.row.checkingNeeds":
    "Uygulamanın neye ihtiyaç duyduğu kontrol ediliyor…",
  "connections.row.noNeeds":
    "Bu uygulamanın neye ihtiyaç duyduğu öğrenilemedi. Bunu kapat ve yeniden dene.",
  // connections-end
  // computer-begin
  "computer.tool.readPage": "Sayfayı okudu",
  "computer.tool.readPageCount": {
    one: "üzerinde işlem yapabileceği {count} öğe",
    other: "üzerinde işlem yapabileceği {count} öğe",
  },
  "computer.tool.filledIn": "Doldurdu",
  "computer.tool.choseIn": "Seçim yaptı",
  "computer.tool.clicked": "Tıkladı",
  "computer.tool.pressed": "Bastı",
  "computer.tool.listedFiles": "Dosyaları listeledi",
  "computer.tool.itemsInWorkspace": {
    one: "çalışma alanında {count} öğe",
    other: "çalışma alanında {count} öğe",
  },
  "computer.tool.nothingSaved": "henüz hiçbir şey kaydedilmedi",
  "computer.tool.readFile": "Dosyayı okudu",
  "computer.tool.ranCommand": "Bir komut çalıştırdı",
  "computer.tool.addedToFile": "Dosyaya ekledi",
  "computer.tool.savedFile": "Dosyayı kaydetti",
  "computer.tool.scrolled": "Kaydırdı",
  "computer.signIn.waiting": "Senin giriş yapmanı bekliyor",
  "computer.signIn.signedIn": "Giriş yapıldı",
  "computer.signIn.failed": "Giriş tamamlanmadı",
  "computer.signIn.open": "Özel girişi aç",
  "computer.signIn.dialogTitle": "{site} sitesine giriş yap",
  "computer.signIn.dialogBody":
    "Asistanının tarayıcısına gider, bu konuşmaya değil.",
  "computer.output.truncated": "Çıktı çok uzundu. Bu, çıktının sonu.",
  "computer.output.nothing": "Hiçbir şey yazdırmadı.",
  "computer.output.timedOut": "Çok uzun çalıştı ve durduruldu.",
  "computer.output.exitCode": "Çıkış kodu {code}.",
  "computer.activity.ran": "Çalıştırdı",
  "computer.activity.read": "Okudu",
  "computer.activity.saved": "Kaydetti",
  "computer.activity.listed": "Listeledi",
  "computer.activity.workspace": "çalışma alanını",
  "computer.activity.refused": "Bir sınır buna izin vermedi.",
  "computer.activity.empty":
    "Henüz bir şey yok. Asistanın çalıştırdığı komutlar ve okuduğu dosyalar burada görünür.",
  "computer.control.handBack": "Geri ver",
  "computer.control.take": "Kontrolü al",
  "computer.control.finishing": "Geçerli işlem bitiriliyor…",
  "computer.control.close": "Bilgisayarı kapat",
  "computer.control.open": "Bilgisayarı aç",
  "computer.panel.sidebar": "Bilgisayar kenar çubuğu",
  "computer.live.cantShow": "Ekran gösterilemedi.",
  "computer.live.drivingLabel":
    "Asistanın ekranı. Kontrol sende. Burada tıkla ve yaz.",
  "computer.live.label": "Asistanın ekranı, canlı",
  "computer.view.aPage": "Bir sayfa",
  "computer.view.openedDuring":
    "Bu turda açıldı. Ekran o zamandan beri ilerledi.",
  "computer.view.noPage": "Bu turda bir sayfa açılmadı.",
  "computer.view.cantShow": "Ekran şu anda gösterilemiyor",
  "computer.view.cantShowHelp":
    "Asistan hâlâ çalışıyor olabilir. Bu sürerse bir yöneticiden Bilgisayarını kontrol etmesini iste.",
  "computer.view.blank": "Asistan henüz bir sayfa açmadı.",
  "computer.view.waiting": "Asistanın ekranı bekleniyor…",
  "computer.view.unavailable": "Ekran şu anda kullanılamıyor.",
  "computer.view.alt": "Asistanın baktığı şey",
  "computer.view.open": "Asistanın ekranını tam boyutta aç",
  "computer.view.youHaveControl": "Kontrol sende",
  "computer.view.botNeedsYou": "Asistanın sana ihtiyacı var.",
  "computer.view.cancelRequest": "İsteği iptal et",
  "computer.view.finishingBot":
    "Kontrolü sana vermeden önce asistanın geçerli işlemi bitiriliyor…",
  "computer.view.recovery":
    "Kontrol sendeyken Bilgisayar durdu. Sayfayı kontrol etmek için kontrolü al, sonra asistana geri ver.",
  "computer.view.interrupted":
    "Bilgisayar, kimse kontrolü almadan durdu. Asistan hâlâ sana ihtiyaç duyarsa yeniden soracak.",
  "computer.view.secretNeedsHost": "{host} için {what} gerekiyor",
  "computer.view.secretNeedsPage": "Sayfa için {what} gerekiyor",
  "computer.view.secretType": "Buraya yaz, doğrudan sayfaya gider.",
  "computer.view.secretPlaceholder": "Asistana asla gösterilmez",
  "computer.view.secretGoesHost":
    "Doğrudan {host} sitesine gider. {product} bunu asla görmez.",
  "computer.view.secretGoesPage":
    "Doğrudan sayfaya gider. {product} bunu asla görmez.",
  "computer.view.sending": "Gönderiliyor…",
  "computer.view.send": "Sayfaya gönder",
  "computer.view.checking": "Kontrolün kimde olduğu denetleniyor…",
  "computer.view.drivingOpen":
    "Kontrol sende. Tıklamak ve yazmak için ekranı aç.",
  "computer.view.botHas": "Kontrol asistanda.",
  "computer.view.dialog": "Asistanın ekranı",
  "computer.view.close": "Asistanın ekranını kapat",
  "computer.view.turnAlt": "Bu turda açık olan şey",
  "computer.view.finishingYou":
    "Kontrolü sana vermeden önce geçerli işlem bitiriliyor…",
  "computer.view.drivingClick": "Kontrol sende. Sayfada tıkla ve yaz.",
  "computer.handoff.noCall": "Devrin araç çağrısı bu konuşmada yok.",
  "computer.handoff.answered": "Bu araç çağrısı zaten yanıtlandı.",
  "computer.handoff.running": "Bu görev zaten çalışıyor.",
  "computer.handoff.unreachable":
    "Bilgisayara ulaşılamadı. Devam etmek için tekrar dene.",
  "computer.handoff.couldntResume": "Görev devam ettirilemedi.",
  "computer.handoff.waiting": "Bu tarayıcı devrinin bitmesi bekleniyor.",
  "computer.handoff.paused": "Bu konuşmada bir tarayıcı görevi duraklatıldı.",
  "computer.handoff.stopWaiting": "Beklemeyi bırak",
  "computer.handoff.resume": "Göreve devam et",
  "computer.demo.everyWeekday": "Her hafta içi saat 09:00",
  "computer.demo.everyDay": "Her gün saat 09:00",
  "computer.demo.everyMonday": "Her pazartesi saat 09:00",
  "computer.demo.everyHour": "Her saat",
  "computer.demo.scheduled": "Planlandı. /{slug} bir sonraki çalışma: {when}.",
  "computer.demo.seeRoutines": "Rutinleri gör",
  "computer.demo.when": "Ne zaman çalışır ({timezone})",
  "computer.demo.custom": "Özel cron ifadesi",
  "computer.demo.cron": "Cron (dakika saat gün ay haftanın günü)",
  "computer.demo.reportIn": "Raporun gideceği yer",
  "computer.demo.onlyConversation": "Bu asistanın tek konuşması",
  "computer.demo.inputs": "Her çalıştırma için girdiler (isteğe bağlı)",
  "computer.demo.title": "Bir tarayıcı iş akışı öğret",
  "computer.demo.intro":
    "Kontrolü al, adımları kaydet, sonra taslağını hazırladığı beceriyi gözden geçir. Yazılan değerler ve görseller kaydedilmez. Kayıt on dakika sonra durur.",
  "computer.demo.recording": {
    one: "{title} kaydediliyor · {count} adım",
    other: "{title} kaydediliyor · {count} adım",
  },
  "computer.demo.left": "{time} kaldı",
  "computer.demo.limitReached": "Süre sınırına ulaşıldı. Durduruluyor…",
  "computer.demo.stop": "Kaydı durdur",
  "computer.demo.name": "İş akışı adı",
  "computer.demo.namePlaceholder": "Bir fatura bul",
  "computer.demo.record": "Adımlarını kaydet",
  "computer.demo.takeControl": "Kayda başlamak için tarayıcının kontrolünü al.",
  "computer.demo.entry": {
    one: "{title} · {count} adım",
    other: "{title} · {count} adım",
  },
  "computer.demo.stoppedAtLimit": "on dakikalık sınırda durdu",
  "computer.demo.edit": "/{slug} düzenle",
  "computer.demo.runSchedule": "Zamanlanmış çalıştır",
  "computer.demo.reviewDraft": "Beceri taslağını gözden geçir",
  "computer.demo.reviewTitle": "Beceriyi gözden geçir ve düzenle",
  "computer.demo.reviewHelp":
    "Girdileri yeniden adlandır ve sonucun ne olması gerektiğini yaz.",
  "computer.demo.saveUse": "Kaydet ve bu asistanla kullan",
  "computer.demo.couldntSave": "Beceri kaydedilemedi.",
  "computer.demo.ready":
    "/{slug} bu asistanda hazır. Girdilerinle birlikte konuşmaya yaz ya da rutine çevirmek için Zamanlanmış çalıştır'ı seç.",
  // computer-end
  // onboarding-begin (D181 stage 2o)
  "onboarding.welcome": "{product} uygulamasına hoş geldin",
  "onboarding.welcomeLabel":
    "Görevleri asistanlarına devrettiğin bir mesaj kutusu",
  "onboarding.welcomeHandOff": "Görevleri asistan ekibine devret",
  "onboarding.computerTitle": "Her asistanın kendi bilgisayarı var",
  "onboarding.rosterTitle": "Bir asistan seç ya da kendininkini yap",
  "onboarding.rosterLabel": "Asistan listesi: {list} ve kendi yaptığın biri",
  "onboarding.rosterExample": "örnek",
  "onboarding.rosterAvailable": "kullanılabilir",
  "onboarding.exampleTag": "Örnek",
  "onboarding.ownBot": "Kendi asistanın",
  "onboarding.localTitle": "Verilerin nerede duruyor",
  "onboarding.localKeptIntelligence":
    "Konuşmalar ve bellek, kendin barındırmadıkça CopilotKit'in bulutunda, CopilotKit Intelligence içinde tutulur.",
  "onboarding.localKeptDatabase":
    "Konuşmalar ve bellek aynı veritabanında kalır. Barındırılan bir bellek hizmetine hiçbir şey gönderilmez.",
  "onboarding.localBody":
    "Asistanların ve ayarların bu kurulumun veritabanında kalır. {kept} Sorduğun şeyler yapay zekâ modeline gider.",
  "onboarding.telemetryOff":
    "Telemetri burada kapalı olduğu için CopilotKit bu kurulumdan hiçbir kullanım olayı almaz.",
  "onboarding.telemetryOn":
    "CopilotKit ayrıca kullanım olayları alır. Kapatmak için DO_NOT_TRACK=1 ayarla.",
  "onboarding.agentsTitle": "Zaten sahip olduğun ajanları getir",
  "onboarding.agentsBody":
    "Herhangi bir AG-UI ajanı asistan olarak katılabilir. Asistanlar bölümünden Yeni asistan ile bir tane ekle.",
  "onboarding.frameworksLabel": "Asistan olarak çalışan çerçeveler: {list}",
  "onboarding.moreOpenBot":
    "{product} uygulamasının üzerine kurulduğu, kendi sunucunda çalışan asistan.",
  "onboarding.moreOpenMuse":
    "iOS, Android ve web'de kendi tarayıcısı ve dosyaları olan kişisel bir ajan.",
  "onboarding.moreOpenDots":
    "Metin, aramalar ve Slack için her an açık iş arkadaşları.",
  "onboarding.orgTitle": "Kuruluşun için kur",
  "onboarding.orgBody":
    "Tek bir kapsayıcı imajı ya da EKS, GKE veya AKS için bir Helm chart çalıştır. Çalışanların Google, Microsoft veya Okta ile giriş yapar. Kurumsal kurulumlar şu anda erken erişimle sunuluyor.",
  "onboarding.earlyAccess": "Erken erişim al",
  "onboarding.moreFrom": "CopilotKit'ten daha fazlası",
  "onboarding.setupTitle": "Kurulumunu kontrol et",
  "onboarding.setupBody":
    "Nelerin hazır olduğunu ve nelerin kurulması gerektiğini gör.",
  "onboarding.continue": "Devam",
  "onboarding.notNow": "Şimdi değil",
  "onboarding.gmailFailed": "Gmail ve Takvim'ine bağlanılamadı. Tekrar dene.",
  "onboarding.start": "{product} kullanmaya başla",
  "onboarding.checklist.noStart": "Bağlanma başlatılamadı. Tekrar dene.",
  "onboarding.checklist.checking": "Kontrol ediliyor…",
  "onboarding.checklist.checkAgain": "Tekrar kontrol et",
  "onboarding.checklist.recheckFailed":
    "Tekrar kontrol edilemedi. Tekrar dene.",
  "onboarding.checklist.readFailed":
    "Kurulumun kontrol edilemedi. Tekrar kontrol et ya da devam et ve sonra Ayarlar'a bak.",
  "onboarding.checklist.aria": "Kurulum",
  "onboarding.checklist.unchecked": {
    one: "1 şey henüz kontrol edilmedi.",
    other: "{count} şey henüz kontrol edilmedi.",
  },
  "onboarding.checklist.allSet": "Her şey kurulu.",
  "onboarding.checklist.gaps": {
    one: "1 şeyin kurulması gerekiyor",
    other: "{count} şeyin kurulması gerekiyor",
  },
  "onboarding.checklist.required": {
    one: "1 tanesi zorunlu",
    other: "{count} tanesi zorunlu",
  },
  "onboarding.checklist.gapsRequired": "{gaps} ve {required}.",
  "onboarding.checklist.optional": {
    one: "{gaps}. {product} bu olmadan da çalışır.",
    other: "{gaps}. {product} bunlar olmadan da çalışır.",
  },
  "onboarding.checklist.notifTitle": "Bildirimler",
  "onboarding.checklist.notifBrowser":
    "{product}, senin girdine ihtiyaç duyduğunda bunu bu tarayıcıda söyler.",
  "onboarding.checklist.notifPhone":
    "{product}, senin girdine ihtiyaç duyduğunda bunu telefonunda söyler.",
  "onboarding.checklist.notifBlocked":
    "Bu site için engellendi. Tarayıcının site ayarlarında bildirimlere izin ver.",
  "onboarding.checklist.notifUnsupported": "Bu tarayıcı bildirim gösteremiyor.",
  "onboarding.checklist.notifWithout":
    "Bildirimler olmadan, seni neyin beklediğini yalnızca baktığında görürsün.",
  "onboarding.checklist.requiredTag": "Zorunlu",
  "onboarding.checklist.ready": "Hazır",
  "onboarding.checklist.notChecked": "Kontrol edilmedi",
  "onboarding.checklist.needsSetup": "Kurulum gerekiyor",
  "onboarding.checklist.guide": "Kurulum rehberi",
  "onboarding.checklist.later": "Bağlantılar bölümünden sonra bağlayabilirsin.",
  "onboarding.checklist.connecting": "Bağlanıyor…",
  "onboarding.checklist.connect": "Bağla",
  "onboarding.checklist.turnOn": "Aç",
  "onboarding.checklist.openPage": "{link} sayfasını aç.",
  "onboarding.checklist.setNames":
    "{names} ayarla, sonra {product} uygulamasını yeniden başlat.",
  "onboarding.checklist.orAdd": "Ya da {link} bölümünden bir tane ekle.",
  "onboarding.checklist.and": " ve ",
  "newbot.title": "Yeni asistan",
  "newbot.addressMissing": "Ajanının adresini gir.",
  "newbot.cancel": "İptal",
  "newbot.back": "Geri",
  "newbot.checking": "Kontrol ediliyor…",
  "newbot.creating": "Oluşturuluyor…",
  "newbot.create": "Oluştur",
  "newbot.continue": "Devam",
  "newbot.ready": "{name} hazır",
  "newbot.takingYou": "Seni oraya götürüyorum…",
  "newbot.private": "Özel",
  "newbot.privateLine": "Yalnızca sen görebilir ve onunla konuşabilirsin.",
  "newbot.public": "Herkese açık",
  "newbot.publicLine":
    "{product} içindeki herkes onu bulabilir ve kullanabilir.",
  "newbot.name": "Ad",
  "newbot.namePlaceholder": "Masraf İnceleme",
  "newbot.titleLabel": "Unvan",
  "newbot.optional": "İsteğe bağlı",
  "newbot.titlePlaceholder": "Finans Operasyonları",
  "newbot.titleHelp": "Adının altında gösterilen birkaç kelime.",
  "newbot.instructions": "Talimatlar",
  "newbot.role": "Rol",
  "newbot.instructionsPlaceholder":
    "Fişleri incele, masrafları sınıflandır ve geri ödeme raporlarını hazırla.",
  "newbot.instructionsHelpHere":
    "Nasıl çalışması gerektiği. Boş bırakırsan her konuda yardımcı olur.",
  "newbot.instructionsHelpOther": "Ajanının kendi talimatlarına eklenir.",
  "newbot.whoCanSee": "Kimler görebilir",
  "newbot.whereRun": "Asistanın nerede çalışacak?",
  "newbot.runHere": "Burada çalıştır",
  "newbot.runHereLine":
    "{product} onu senin için çalıştırır. Kurulacak bir şey yok, hemen başlayabilir.",
  "newbot.runHereOff": "Henüz kullanılamıyor. Önce bir yönetici bunu açmalı.",
  "newbot.orConnect": "ya da senin çalıştırdığın birini bağla",
  "newbot.whereReached": "Ona nereden ulaşılabilir?",
  "newbot.address": "Ajan adresi",
  "newbot.addressHelp":
    "AG-UI protokolünü destekleyen her ajan çalışır. {product} ona bağlanır, bu yüzden {product} sunucusundan erişilebilir olmalı.",
  "newbot.key": "Anahtar",
  "newbot.keyHelp":
    "Her istekle birlikte bir {header} başlığı olarak gönderilir ve şifrelenmiş olarak saklanır.",
  "make.kind.design-system": "Tasarım sistemi",
  "make.plain.design-system": "tasarım sistemi",
  "make.starter.design-system": "Şunun için bir tasarım sistemi yap: …",
  "make.kind.design": "Tasarım",
  "make.plain.design": "tasarım",
  "make.starter.design": "Şunun için bir tasarım yap: …",
  "make.kind.dashboard": "Gösterge paneli",
  "make.plain.dashboard": "gösterge paneli",
  "make.starter.dashboard": "Şunun bir gösterge panelini yap: …",
  "make.kind.slides": "Slaytlar",
  "make.plain.slides": "slaytlar",
  "make.starter.slides": "Şu konuda bir sunum yap: …",
  "make.kind.doc": "Belgeler",
  "make.plain.doc": "belgeler",
  "make.starter.doc": "Şu konuda bir belge yaz: …",
  "make.kind.page": "Web sayfası",
  "make.plain.page": "web sayfası",
  "make.starter.page": "Şu konuda bir web sayfası yap: …",
  "make.all": "Tümü",
  "make.byName": "{name} senin için neler yaptı.",
  "make.byBots": "Asistanlarının senin için yaptıkları.",
  "make.savedUpNext": "Görevler'deki Sıradaki için kaydedildi.",
  "make.loadError": "Yapılanlar yüklenemedi. Sayfayı yenile.",
  "make.empty": "Henüz bir şey yapılmadı.",
  "make.emptyHelp":
    "Ne yapılacağını seçmek için + düğmesine dokun. {name} ne yaparsa burada görünür.",
  "make.yourBot": "asistanın",
  "make.noneOfKind":
    "Henüz {kind} yok. Bir tane yapmak için + düğmesine dokun.",
  "make.listAria": "Senin için yapılanlar",
  "make.question": "{name} ne yapsın?",
  "make.show": "Göster",
  "make.making": "{kind} yapılıyor",
  "make.starting": "Başlıyor…",
  "make.close": "Kapat",
  "make.whatToMake": "Ne yapılsın",
  "make.makeKind": "{kind} yap",
  "make.something": "Bir şey yap",
  "upnext.yourBot": "Asistanın",
  "upnext.cancel": "İptal",
  "upnext.cancelNamed": "{title} işini iptal et",
  "upnext.aria": "Sıradaki",
  "upnext.comingUp": "Yaklaşanlar",
  "upnext.loadError": "Sıradaki yüklenemedi. Sayfayı yenile.",
  "upnext.noMatch": "“{query}” ile eşleşen bir şey yok.",
  "upnext.started": "Başladı. {name} üzerinde çalışıyor.",
  "upnext.activityError":
    "{name} için sıraya alınanlar yüklenemedi. Sayfayı yenile.",
  "upnext.fromApp": "{app} uygulamasından",
  "upnext.aConnectedApp": "bağlı bir uygulama",
  "upnext.youAsked": "Sen istedin",
  "upnext.hideNamed": "{title} işini gizle",
  "upnext.startNamed": "{title} işini başlat",
  "upnext.hide": "Gizle",
  "upnext.start": "Başlat",
  "upnext.conversationsError": "Konuşmaların yüklenemedi. Sayfayı yenile.",
  "upnext.plateTitle": "Senden hangi işi alabilirim?",
  "upnext.plateBody":
    "Halledebileceğim işler için postana ve takvimine bakacağım.",
  "upnext.checks": "Neleri kontrol ediyor",
  "upnext.looking": "Bakıyor…",
  "upnext.showMe": "Göster",
  "upnext.nothingNew": "Şu anda yeni bir şey yok. Bakmaya devam edeceğim.",
  "upnext.checkFailed": "Şu anda kontrol edilemedi. Tekrar dene.",
  "upnext.slow": "Bu biraz uzun sürüyor. Yeni görevler burada görünür.",
  "upnext.suggestTitle": "{name} görev önersin",
  "upnext.suggestBody":
    "Bağlı uygulamalarını her saat kontrol eder ve sana ihtiyaç duyan bir şey olduğunda yazar. Yalnızca okuyabilir.",
  "upnext.turnOn": "Aç",
  "memory.err.load": "Bellek yüklenemedi",
  "memory.err.sources": "Bellek kaynakları yüklenemedi",
  "memory.err.actions": "Bağlı uygulama eylemleri yüklenemedi",
  "memory.err.create": "Bu bilgi hatırlanamadı",
  "memory.err.update": "Bellek güncellenemedi",
  "memory.err.delete": "Bu bellek kaydı unutulamadı",
  "memory.err.addSource": "Bu kaynak eklenemedi",
  "memory.err.changeSource": "Bu kaynak değiştirilemedi",
  "memory.fact.button": "Bir bilgiyi hatırla",
  "memory.fact.help": "Tüm asistanların bunu bilecek.",
  "memory.fact.label": "Asistanlarının bilmesini istediğin bir şey",
  "memory.fact.placeholder": "Toplantıları sabah yapmayı tercih ederim.",
  "memory.fact.cancel": "İptal",
  "memory.fact.remember": "Hatırla",
  "memory.list.title": "Bellek kayıtların",
  "memory.list.yourBot": "asistanın",
  "memory.list.empty":
    "Henüz bellek kaydı yok. Bir tane eklemek için Bir bilgiyi hatırla'yı kullan.",
  "memory.list.inIntelligence": "Intelligence'ta tutuluyor",
  "memory.list.off": "Kapalı",
  "memory.list.formedBy": "{name} oluşturdu",
  "memory.list.formedByReview": "{name} oluşturdu · gözden geçirilmeli",
  "memory.list.importedReview": "İçe aktarıldı · gözden geçirilmeli",
  "memory.list.reviewed": "Gözden geçirildi",
  "memory.list.fromSource": "Kaynak: {source}",
  "memory.list.aConversation": "bir konuşma",
  "memory.list.readAt": ", okunma: {when}",
  "memory.list.openRecord": "Kaydı aç",
  "memory.list.edit": "Düzenle",
  "memory.list.confirm": "Onayla",
  "memory.list.forget": "Unut",
  "memory.list.useAria": "Bu bellek kaydını kullan: {text}",
  "memory.list.editTitle": "Bellek kaydını düzenle",
  "memory.list.memory": "Bellek kaydı",
  "memory.list.save": "Kaydet",
  "routines.day.today": "Bugün",
  "routines.day.tomorrow": "Yarın",
  "routines.untitled": "Rutin",
  "routines.blk.done": "bitti",
  "routines.blk.failed": "başarısız",
  "routines.blk.running": "şu anda çalışıyor",
  "routines.blk.pending": "zamanı geldi, henüz kaydedilmedi",
  "routines.blk.missed": "kaçırıldı",
  "routines.blk.summary":
    "{day} günü {count} çalıştırma, yaklaşık her {minutes} dakikada bir",
  "routines.blk.doneOf": "{count} işten {done} tanesi bitti",
  "routines.nextRun": "Sonraki çalışma: {when} ({zone}).",
  "routines.nextRunHere":
    "{line} Senin saat diliminde ({zone}) bu {when} olur.",
  "routines.err.runs": "Bu rutinin çalıştırmaları yüklenemedi.",
  "routines.err.list": "Rutinlerin yüklenemedi.",
  "routines.err.change": "Bu rutin değiştirilemedi.",
  "routines.err.start": "Bu rutin başlatılamadı.",
  "routines.err.calendar": "Yaklaşan çalıştırmaların yüklenemedi.",
  "routines.err.history": "Çalıştırma geçmişi yüklenemedi.",
  "proactive.err.settings": "Arka plan araştırması yüklenemedi",
  "proactive.err.suggestions": "Öneriler yüklenemedi",
  "proactive.err.suggestion": "Bu öneri yüklenemedi",
  "proactive.err.turnOn": "Arka plan araştırması açılamadı",
  "proactive.err.change": "Arka plan araştırması değiştirilemedi",
  "proactive.err.run": "Arka plan araştırması başlatılamadı",
  "proactive.err.remove": "Arka plan araştırması kaldırılamadı",
  "proactive.err.start": "Bu öneri başlatılamadı",
  "proactive.err.dismiss": "Bu öneri kapatılamadı",
  "demo.err.load": "Gösterimler yüklenemedi",
  "demo.err.start": "Kayıt başlatılamadı",
  "demo.err.stop": "Kayıt durdurulamadı",
  "demo.err.draft": "Beceri taslağı hazırlanamadı",
  "demo.err.publish": "Beceri kaydedildi, ancak gösterimi bağlanamadı",
  "demo.err.delete": "Gösterim silinemedi",
  "demo.err.schedule": "Bu beceri zamanlanamadı",
  "resp.err.load": "Sorumluluklar yüklenemedi",
  "resp.err.runs": "Sorumluluk çalıştırmaları yüklenemedi",
  "resp.err.github": "GitHub olay kaynakları yüklenemedi",
  "resp.err.create": "Sorumluluk oluşturulamadı",
  "resp.err.update": "Sorumluluk güncellenemedi",
  "resp.err.change": "Sorumluluk değiştirilemedi",
  "resp.err.connectGithub": "GitHub olayları bağlanamadı",
  "resp.err.disconnectGithub": "GitHub olaylarının bağlantısı kesilemedi",
  "resp.err.triggers": "Tetikleyiciler yüklenemedi",
  "resp.err.addTrigger": "Tetikleyici eklenemedi",
  "resp.err.secretChange": "Tetikleyici sırrı değiştirilemedi",
  "resp.err.secretRead": "Tetikleyici sırrı okunamadı",
  "resp.err.removeTrigger": "Tetikleyici kaldırılamadı",
  "resp.err.changeTrigger": "Tetikleyici değiştirilemedi",
  "claude.notConnected.title": "Claude henüz bağlı değil",
  "claude.notConnected.body":
    "Girişi Claude'un kendi sayfasında yaparsın; FreeDuet parolanı asla görmez. Bunu FreeDuet'in çalıştığı bilgisayardaki bir terminalde bir kez çalıştır, orada giriş yap, sonra Tekrar kontrol et'e bas.",
  "claude.notInstalled.title": "Claude bu bilgisayarda henüz kurulu değil",
  "claude.notInstalled.body":
    "Hizmeti, FreeDuet'in çalıştığı bilgisayardaki bir terminalde yeniden derle, sonra Tekrar kontrol et'e bas.",
  "claude.outcome.connected": "Claude bağlandı. Mesajını tekrar gönder.",
  "claude.outcome.notConnected": "FreeDuet girişi henüz göremiyor.",
  "claude.outcome.notInstalled": "Claude bu bilgisayarda hâlâ kurulu değil.",
  "claude.outcome.waiting":
    "FreeDuet henüz anlayamadı. Biraz sonra tekrar dene.",
  "claude.outcome.elsewhere":
    "Claude'u bağlama işi FreeDuet'in çalıştığı bilgisayarda yapılır.",
  "claude.outcome.hosted": "Bu FreeDuet bir Claude planı bağlamıyor.",
  "claude.outcome.noEngine": "FreeDuet'in motoru çalışmıyor.",
  "claude.aria": "Claude planını bağla",
  "claude.checking": "Kontrol ediliyor",
  "claude.checkAgain": "Tekrar kontrol et",
  "claude.sendAgain": "Mesajımı yeniden gönder",
  "claude.copied": "Kopyalandı",
  "claude.copy": "Komutu kopyala",
  // onboarding-end
  // working-start (D188)
  "working.region": "Şu anda çalışanlar",
  "working.nobody": "Şu anda çalışan: kimse yok",
  "working.ownTurn": "sana yanıt veriyor",
  "working.for": "{duration} süredir çalışıyor",
  "working.underMinute": "bir dakikadan az",
  "working.minutes": { one: "{count} dk", other: "{count} dk" },
  "working.hours": { one: "{count} sa", other: "{count} sa" },
  "working.hoursMinutes": "{hours} sa {minutes} dk",
  "working.seconds": "{seconds} sn",
  "working.signAgo": "son hayat belirtisi {duration} önce",
  "working.justStarted": "yeni başladı",
  "working.lastStep": "son adım: {step}",
  "working.queued": "başlamayı bekliyor",
  "working.waiting": "seni bekliyor",
  "working.stuck": "takıldı: {duration} süredir hayat belirtisi yok",
  "working.didNotFinish": "bitmedi",
  "working.done": "bitti",
  "working.tryAgain": "Tekrar dene",
  "working.ringWaiting": "{name} bir iş arkadaşını bekliyor: {minutes} dk",
  "working.ringStuck":
    "{name} bir iş arkadaşını bekliyor ve takılmış görünüyor: {minutes} dk",
  "working.step.writing": "bir dosya yazıyor",
  "working.step.reading": "dosyaları okuyor",
  "working.step.command": "bir komut çalıştırıyor",
  "working.step.readPage": "bir sayfa okuyor",
  "working.step.usePage": "bir sayfa kullanıyor",
  "working.step.searching": "arama yapıyor",
  "working.step.mail": "posta üzerinde çalışıyor",
  "working.step.calendar": "takvime bakıyor",
  "working.step.asking": "bir iş arkadaşına soruyor",
  "working.step.notes": "notlarını kullanıyor",
  "working.step.picture": "bir görsel üzerinde çalışıyor",
  "working.step.video": "bir video üzerinde çalışıyor",
  "working.step.working": "çalışıyor",
  "working.checking": "Kimin çalıştığı denetleniyor…",
  "working.cantTell": "Şu anda kimin çalıştığı anlaşılamıyor",
  "working.ringElsewhere":
    "{name} bir iş arkadaşını bekliyor (belki başka bir konuşmadan): {minutes} dk",
  // working-end
  // files-start
  "files.preview": "Önizleme",
  "files.previewClose": "Önizlemeyi kapat",
  "files.previewLoading": "Önizleme hazırlanıyor…",
  "files.previewError": "Bu dosyanın önizlemesi gösterilemedi.",
  "files.previewTooBig": "Önizleme için çok büyük; indir.",
  "files.previewOtherFiles":
    "Bu sayfa başka dosyalar kullanıyor: zip dosyasını indir.",
  "files.previewTextCut":
    "Yalnızca başı gösteriliyor. Tamamını okumak için dosyayı indir.",
  "files.previewFrame": "{name} önizlemesi",
  "files.previewNote":
    "Bu uygulamayı okuyamayan kapalı bir kutuda gösterilir. Yine de bir sayfa dışarıya veri gönderebilir; önizlemeye asla parola veya kişisel veri yazma.",
  "files.zip": "Tümünü indir (zip)",
  "files.zipping": "Zip hazırlanıyor…",
  "files.zipError": "Zip hazırlanamadı.",
  "files.title": "Dosyalar",
  "files.lead":
    "{name} çıktı klasörüne kaydettiği tamamlanmış iş. Burada yalnızca okuyabilir ve indirebilirsin.",
  "files.rowDescription":
    "{name} tarafından kaydedilen tamamlanmış iş, her dosya için bir İndir düğmesiyle",
  "files.empty":
    "Burada henüz bir şey yok. {name} tamamlanmış işi çıktı klasörüne kaydedince burada görünür.",
  "files.refresh": "Yenile",
  "files.refreshing": "Yenileniyor…",
  "files.download": "İndir",
  "files.downloading": "İndiriliyor…",
  "files.loading": "Dosyalar yükleniyor…",
  "files.loadError": "Dosyalar yüklenemedi.",
  "files.downloadError": "Bu dosya indirilemedi.",
  "files.more":
    "Diğer dosyalar gösterilmiyor. Yalnızca ilk {count} dosya listeleniyor.",
  "files.size": "Boyut {size}",
  "files.modified": "Değiştirilme: {when}",
  "files.purpose":
    "Yalnızca okunur: bu iş arkadaşının kaydettiği tamamlanmış iş.",
  "files.allLabel": "Dosyalar",
  "files.allDetail": "Tüm asistanların tamamlanmış işleri tek bir yerde.",
  "files.allPurpose":
    "Yalnızca okunur: tüm asistanlarının tamamlanmış işleri tek bir yerde.",
  "files.allEmpty": "Henüz tamamlanmış iş yok",
  "files.allOff":
    "{name}: şu anda çalışan bir bilgisayar yok, bu yüzden gösterecek bir şey yok.",
  // files-end
  // mirror-start
  "mirror.title": "{name} izleniyor",
  "mirror.purpose":
    "Yalnızca okuma. İzlemek {name} tarafına hiçbir şey göndermez: ne mesaj, ne çalıştırma, ne onay.",
  "mirror.watch": "İzle",
  "mirror.watchLabel": "{name} işini izle",
  "mirror.close": "Kapat",
  "mirror.task": "Görev",
  "mirror.steps": "{name} şimdiye kadar ne yaptı",
  "mirror.noSteps":
    "Henüz gösterilecek adım yok. {name} çalıştıkça adımlar burada görünür.",
  "mirror.more": "Daha eski adımlar gösterilmiyor.",
  "mirror.said": "{name} dedi",
  "mirror.usedTool": "{step} ({tool})",
  "mirror.state.queued": "Başlamayı bekliyor",
  "mirror.state.working": "Çalışıyor",
  "mirror.state.waiting": "Senden bekliyor",
  "mirror.state.stuck": "Takıldı: hareket belirtisi yok",
  "dot.idle": "Boşta",
  "mirror.state.done": "Bitti",
  "mirror.state.didNotFinish": "Bitmedi",
  "mirror.why": "Neden: {reason}.",
  "mirror.screen": "{name} ekranı",
  "mirror.noScreen": "Şu an gösterilecek bir ekran yok.",
  "mirror.loading": "Yükleniyor…",
  "mirror.loadError": "Bu görünüm yüklenemedi. Görev bitmiş olabilir.",
  "mirror.ended": "Bu görev bitti.",
  "mirror.chatLine": "{asker} için bir görev üzerinde çalışıyor:",
  "whiteboard.title": "Beyaz tahta",
  "whiteboard.understand": "Ne istendiği ve “bitti”nin ne anlama geldiği",
  "whiteboard.plan": "Plan",
  "whiteboard.parts": "Parçalar",
  "whiteboard.join": "Birleştirme",
  "whiteboard.retest": "Yeniden test",
  "whiteboard.deliver": "Teslim ve kanıtlar",
  "whiteboard.state.todo": "Yapılacak",
  "whiteboard.state.doing": "Yapılıyor",
  "whiteboard.state.tested": "Test edildi",
  "whiteboard.state.failed": "Başarısız",
  "whiteboard.progress": "plan: {total} parçadan {tested} tanesi test edildi",
  // mirror-end
  // engines-list-start
  "engines.list.label": "Her asistanın motorları",
  "engines.list.settingsLabel": "{name} ayarları",
  "engines.list.ownBadge": "Kendi sırası",
  "engines.list.apiBadge": "Anthropic API açık",
  "engines.list.hint":
    "Her asistan ve onun motorları, denenme sırasına göre. Modeli ve bir motor tükendiğinde ne olacağını görmek için bir asistanı aç.",
  "engines.list.chainAria": "{name} motorları, sıraya göre",
  "engines.list.applyTo": "Diğer asistanlara uygula…",
  "engines.list.applyToLabel": "{name} sırasını diğer asistanlara uygula",
  "engines.list.bulk": "Herkes için önerilen sıra",
  "engines.list.bulkAsk":
    "Her asistan, senin girişlerin önce gelecek şekilde önerilen sıraya geri alınsın mı? Elle ayarladığın sıralar değiştirilir.",
  "engines.list.bulkConfirm": "Evet, herkes için kullan",
  "engines.list.bulkDone": "{count} asistan yeniden önerilen sıraya döndü.",
  "engines.list.bulkNothing": "Her asistan zaten önerilen sırada.",
  "engines.list.bulkPartial":
    "{count} değişti, {failed} başarısız oldu: {names}.",
  "engines.apply.title": "{name} sırasını şunlara uygula:",
  "engines.apply.note":
    "Her asistan kendi motorlarını korur: sahip olmadığı bir motor atlanır, yalnızca kendisinde bulunan bir motor ise sonda kalır.",
  "engines.apply.all": "Diğer tüm asistanlar",
  "engines.apply.tickLabel": "{name} için uygula",
  "engines.apply.go": "Uygula",
  "engines.apply.confirmFor": "Senin onayın gerekiyor: {names}",
  "engines.apply.done": "{count} asistan değişti.",
  "engines.apply.nothing": "Değişecek bir şey yok: bu sıra zaten onlarda.",
  "engines.apply.partial": "{count} değişti, {failed} başarısız oldu: {names}.",
  // engines-list-end
  // member-word-rest (D211): app strings that still said Bot
  "member.skill.instructionsHint":
    "Komutu kullandığında asistana ne söylenir. Bunu asistana talimat olarak yaz.",
  "member.skill.listTitle": "Asistanlar",
  "member.skill.noneOwned": "Henüz kendi asistanın yok.",
  "member.skill.pickSentence":
    "Burada seçtiğin asistanlar, {slash} yazdığında {skill} önerir.",
  "member.skill.typeSentence":
    "{slash} yazıp bir becerinin adını ekle; böylece o talimatı bir asistana vermiş olursun. Bunları yalnızca sen görürsün; sahip olduğun asistanlarda çalışırlar.",
  "member.skill.keepIt": "Buna sahip olan asistanlar onu korur.",
  "member.skill.namingNoAccess":
    "Bir aracın adını yazmak erişim vermez. Asistan, bunlara zaten sahipse yalnızca bunları kullanabilir.",
  "member.skill.putOn": "Bir asistana ata",
  "member.skill.badDraft":
    "Asistanın taslağı geçerli bir beceri değildi. Hiçbir şey kaydedilmedi ve asistan neyi düzeltmesi gerektiğini biliyor.",
  "member.skill.onlyYou":
    "Yalnızca sen görürsün; sahip olduğun asistanlarda çalışır.",
  "member.skill.researchTitle":
    "{ref}: asistanın sahip olduğu araştırma uygulamasını kullanır",
  "member.skill.loadsTools":
    "Bu beceriyi kullanmak, o yanıt için bu araçları yükler. Erişim vermez. Asistan yalnızca zaten sahip olduğu araçları kullanabilir.",
  "member.skill.workspaceDesc":
    "Bir yönetici bunları herkes için yazar ve hangi asistanların bunları kullanacağını seçer.",
  "member.handoff.desc":
    "Bu asistanın yardım isteyebileceği asistanlar. Bu, ona kimin yardım isteyebileceğini değiştirmez. Yanıtları aynı konuşmaya, kendi adlarıyla geri döner.",
  "member.handoff.title": "Yardım isteyebileceği asistanlar",
  "member.handoff.off":
    "Asistanlar arasında iş devri kapalı. Bu ayarlar saklanır ve bir yönetici yeniden açtığında yine geçerli olur.",
  "member.handoff.notGrantable":
    "Bu asistan diğer asistanlara iş devredemez. Diğer asistanlar yine ona iş devredebilir.",
  "member.handoff.none":
    "Henüz başka asistan yok. Daha fazlası olduğunda, bu asistanın onlardan burada yardım istemesine izin verebilirsin.",
  "member.handoff.hidden": "{title} · asistan listenden gizli",
  "member.handoff.letAsk":
    "Bu asistanın {name} tarafına yardım istemesine izin ver",
  "member.handoff.adminDecides":
    "Bir yönetici, bu asistanın hangi asistanlara yardım isteyebileceğine karar verir.",
  "member.key.has":
    "Bu asistanın bir anahtarı var, bu yüzden araçlarını kullanabilir. Yeni bir anahtar oluşturursan eski anahtar hemen çalışmayı bırakır.",
  "member.key.none":
    "Bu asistanın henüz anahtarı yok. Konuşabilir ama araçları kullanamaz. Bir anahtar üret ve bunu ajanının ayarlarına ekle.",
  "member.title.freeduet": "Sağ kol",
  "member.title.creator": "Yaratım",
  "member.title.inbox": "Posta",
  "member.title.counsel": "Hukuki danışmanlık",
  "member.title.bookkeeper": "Muhasebe",
  "member.title.concierge": "Konsiyerj hizmeti",
  "member.title.writer": "Metin yazımı",
  "member.title.fixer": "Tamir",
  "member.title.chef": "Mutfak",
  "member.title.reviewer": "Gözden geçirme",
  "member.title.marketer": "Pazarlama",
  "member.title.video": "Video",
  "member.title.trainer": "Model eğitimi",
  "member.title.webdev": "Web geliştirme",
  "member.title.gamedev": "Oyun ve uygulama geliştirme",
  "member.title.designer": "Grafik tasarım",
  "member.title.markets": "Piyasalar",
  "member.title.teacher": "Öğretmen",
  "member.owner.yours": "sen",
  "member.owner.builtIn": "{product}",
  "member.owner.other": "başka biri",
  "member.proposed.done": "Tamamlandı",
  "member.proposed.waiting": "Senin onayını bekliyor",
  "member.proposed.badgeNotCreated": "Oluşturulmadı",
  "member.proposed.nothingUntil":
    "{button} düğmesine basana kadar hiçbir şey oluşturulmaz.",
  "member.proposed.createIt": "Oluştur",
  "member.proposed.creating": "Oluşturuluyor…",
  "member.proposed.dontCreate": "Oluşturma",
  "member.proposed.labelName": "Ad",
  "member.proposed.labelJob": "Unvan",
  "member.proposed.labelSkills": "Beceriler",
  "member.proposed.none": "Yok",
  "member.proposed.instructions": "Talimatları. Her yanıtında bunlara uyar.",
  "member.proposed.startsPrivate":
    "Özel olarak başlar, uygulamasız. Uygulamalar sonra sayfasından eklenir.",
  "member.proposed.titleNew": "{name} oluştur",
  "member.proposed.titleAgain": "{name} yeniden oluştur",
  "member.proposed.writing": "Asistan yazılıyor…",
  "member.proposed.notCreated": "Asistan oluşturulmadı.",
  "member.proposed.clash":
    "Zaten bir {title} var ve sahibi {owner}. Aynı adı taşıyan iki asistanı ayırt etmek zor.",
  "member.proposed.newOne": "yeni bir asistan",
  "member.proposed.open": "{name} aç",
  "member.proposed.theMember": "asistan",
  "member.proposed.create": "Bir asistan oluştur",
  "member.proposed.cantCreate":
    "Bu asistan yazıldığı gibi oluşturulamadı. Yeniden yazılıyor.",
  "member.profile.loadError": "Bu asistan yüklenemedi.",
  "member.connect.ready":
    "{title} bağlandı. Yeniden iste, asistan kullanabilir.",
  "member.voice.speaker": "Asistan",
  "member.group.everyAnswers":
    "Her asistan sırayla yanıt verir; yalnızca birine sormak için @Ad ile başla.",
  "member.group.goneName": "Artık burada olmayan bir asistan",
  "member.group.another": "başka bir asistan",
  "member.group.noAnswer": "Bu asistan yanıt veremedi.",
  "member.group.peopleNote":
    "Buradaki herkes konuşmanın tamamını görür. Konuşmadaki her asistan onlara yanıt verir.",
  "member.appAccess.ready":
    "{name} artık hazır. Yeniden iste, asistan kullanabilir.",
  "member.chat.turnStarted":
    "Asistan, başka bir tur başladığı için devam edemedi. Yeniden denemeden önce zaten yaptıklarını gözden geçir.",
  "member.chat.stillWorking":
    "Bu asistan hâlâ bir şey üzerinde çalışıyor. Bekle ya da önce durdur.",
  "member.chat.deleted":
    "Bu asistan silindi. Bu konuşmayı yine okuyabilirsin, ama asistan yanıt veremez.",
  "member.composer.truncates":
    "Asistan bu dosyanın yalnızca ilk 120.000 karakterini okur.",
  "member.composer.triggerLabel": "Asistan",
  "member.composer.triggerEmpty": "Bu konuşmada asistan yok",
  "member.recipient.choose": "Bir asistan seç",
  "member.recipient.choosePlaceholder": "Bir asistan seç…",
  "member.recipient.noMatch": "Bu adla bir asistan yok.",
  "member.consent.once":
    "Bir kez izin verildi. Asistandan tekrar denemesini iste.",
  "member.consent.always":
    "Bu asistan için her zaman izin verildi. Ona tekrar denemesini iste.",
  "member.consent.alwaysThis": "Bu asistan için her zaman izin ver",
  "member.tasks.loadError": "Asistanların yüklenemedi. Sayfayı yenile.",
  "member.capabilities.purpose":
    "Asistanlarının neler yapabildiği ve senin hakkında neleri hatırladıkları.",
  "member.task.yourMember": "asistanın",
  "member.question.reply": "{name} yanıtla",
  "member.question.theMember": "asistan",
  "member.gallery.puttingTogether": "Asistan soruları hazırlıyor.",
  "member.gallery.invalidReturned":
    "Formda geçersiz sorular vardı. Asistan düzeltilmiş bir formu gönderebilir.",
  "member.gallery.returnTo": "Asistana dön",
  "member.gallery.shared":
    "* işaretli alanlar zorunlu. Yanıtların asistanla paylaşılır.",
  "member.gallery.waiting": "Asistanın yanıtı bekleniyor…",
  "member.gallery.activityTitle": "Asistan etkinliği",
  "member.gallery.activityNone":
    "Son {days} günde hiçbir asistan bir şey yapmadı.",
  "member.gallery.noComponents":
    "Bu asistan henüz hiçbir bileşeni kullanamaz. Metinle yanıt verir.",
  "member.gallery.showsRecords":
    "{product} kendi kayıtlarını gösterir. Bir asistan istemedikçe gösterilecek bir şey yok.",
  "member.roster.empty": "Bir asistanla konuşma başlat; burada görünür.",
  "member.demo.approval":
    "Örnek: asistan bir e-posta göndermeden önce sorar; Reddet ve Bir kez izin ver düğmeleriyle.",
  "member.apps.noticeSave":
    "Kaydetmek, bu asistanı kullanabilen herkesin paylaşılan {title} hesabını da kullanmasına izin verir.",
  "member.apps.noticeNoUse":
    "Bu asistan, bir yönetici asistanı kimin kullanabileceğini onaylayana kadar paylaşılan {title} hesabını kullanamaz.",
  "member.apps.wants":
    "Kullanıma hazır, ama bu asistana becerilerinin ihtiyaç duyduğu her şey verilmedi: {list}. Bunu yalnızca bir yönetici verebilir.",
  "member.apps.owners":
    "Kullanıma hazır. Bu asistan sahibinin {name} hesabını kullanır.",
  "member.apps.reconnectOwner":
    "Bu asistan, yeniden bağlanması gereken sahibinin {name} hesabını kullanır. Bunu yalnızca asistanın sahibi yeniden bağlayabilir.",
  "member.apps.notApproved":
    "Bu asistan, kuruluşunun {name} hesabı için bir yöneticinin onayladığından daha fazla kişiye ulaşıyor. Bunu yalnızca bir yönetici onaylayabilir.",
  "member.apps.notGranted":
    "Bu asistana {name} verilmedi. Bunu yalnızca bir yönetici verebilir.",
  "member.route.loadRoster": "Asistanların yüklenemedi. Sayfayı yenile.",
  "member.route.notAvailable":
    "Bu asistan senin için kullanılabilir değil. Yayından kaldırılmış ya da seninle paylaşılmamış olabilir.",
  "member.route.loadOne": "O asistan yüklenemedi. Sayfayı yenile.",
  "member.route.addPlaceholder": "Bir asistan ekle…",
  "member.route.choosePlaceholder": "Bir asistan seç…",
  "member.route.noneFound": "Asistan bulunamadı.",
  "member.route.loadThis": "Bu asistan yüklenemedi.",
  "member.route.loadThisReload": "Bu asistan yüklenemedi. Sayfayı yenile.",
  "member.route.noneCalled": "“{name}” adında bir asistan yok.",
  "member.route.noneYet": "Henüz asistan yok.",
  "member.route.earlierFailed":
    "Önceki mesajlar yüklenemedi. Asistan onlar olmadan yanıt veriyor.",
  "member.start.picks": "{product} doğru asistanı seçer. Birini seçmek için",
  "member.start.toChoose": "yaz.",
  "member.start.loadFailed":
    "Asistanların yüklenemedi, bu yüzden bunu gönderecek kimse yok. Sayfayı yenile.",
  "member.start.explore": "Asistanları keşfet",
  "member.start.sharedFailed": "Seninle paylaşılan asistanlar yüklenemedi.",
  "member.start.nobody": "Henüz kimse seninle bir asistan paylaşmadı.",
  "member.route.routines":
    "Bir asistanın bir takvime göre, her seferinde istenmeden yaptıkları. Asistanla konuşarak oluşturulur ve değiştirilir. Bu sayfa yalnızca çalışan olanları gösterir ve birini durdurmana izin verir.",
  "member.route.memory":
    "Asistanlarının senin hakkında bildikleri. Eklediğin bilgiler her asistana ulaşır. Bir asistanın kendi kendine öğrendikleri yalnızca o asistanda kalır.",
  "member.route.settings": "Asistan ayarları",
  "member.route.signIn":
    "Devam etmek için asistanın giriş yapması gerekiyor. Buraya yazdığın şey asistanın tarayıcısına gider, konuşmaya değil.",
  "member.route.galleryDesc":
    "Bir asistanın bir konuşmada gösterebildikleri. Bir yönetici, her asistanın hangilerini kullanabileceğini seçer.",
  "member.pw.byHand":
    "Asistanın tarayıcısını aç ve kendin giriş yap. Sonra “Giriş yaptım” seç; asistan devam eder.",
  "member.pw.openBrowser": "Asistanın tarayıcısını aç",
  "member.pw.goesIn":
    "Bu, konuşmaya değil asistanın tarayıcısına gider. Asistanın bilgisayarında yazılır; yalnızca ona emanet etmeye razı olduğun bir girişi gir.",
  "member.about.team":
    "Ücretsiz, açık kaynaklı bir asistan ekibi. Zaten sahip olduğun yapay zekâ planlarıyla çalışır.",
  "member.lib.reachComputer":
    "Asistanın bilgisayarına ulaşılamadı. Tekrar dene.",
  "member.lib.loadRoster": "Asistanların yüklenemedi.",
  "member.lib.loadThis": "Bu asistan yüklenemedi.",
  "member.lib.loadHandoff":
    "Bu asistanın kimlerden yardım isteyebileceği yüklenemedi.",
  "member.lib.separately":
    "Hangi asistanların bir eylemi çağırabileceği hâlâ ayrı ayarlanır; onaylamak bunu değiştirmez.",
  "member.lib.cantChange": "O asistan değiştirilemedi.",
  "member.lib.loadApps": "Bu asistanın uygulamaları yüklenemedi.",
  "member.lib.loadSharedApps":
    "Bu asistanın paylaşılan uygulamaları yüklenemedi.",
  "member.lib.publishFailed": "Asistan yayımlanamadı.",
  "member.lib.unpublishFailed": "Asistan yayından kaldırılamadı.",
  "member.lib.loadComponents": "Bu asistanın bileşenleri yüklenemedi.",
  "member.lib.instructionsRequired":
    "Talimatlar zorunlu. Asistanın izlediği şey bunlar.",
  "member.lib.saveFailed": "Bu değişiklik asistana kaydedilemedi.",
  "member.lib.appsNotLoaded": "Bu asistanın uygulamaları yüklenemedi.",
  "member.lib.appForNotLoaded":
    "Bu asistan için {app} ne işe yarar bilgisi yüklenemedi.",
  "member.lib.pick": "Bir asistan seçilemedi.",
  "member.lib.reach": "Asistana ulaşılamadı. Tekrar dene.",
  "member.lib.github":
    "Bu ayar sayesinde {product} GitHub'da seni tanıyabilir; böylece bir deponun olayları asistanlarının işini başlatabilir.",
  "member.lib.orgAccount":
    "Kuruluşunun hesabı. Burada asistanlar ekip olarak hareket eder.",
  "member.lib.opFailed": "Asistan işlemi başarısız oldu",
  "member.lib.resetFailed": "Bu asistan sıfırlanamadı",
  "member.lib.needsFailed": "Asistanlarının ihtiyaç duyduğu şeyler yüklenemedi",
  "member.lib.stateFailed": "Bu asistanın durumu yüklenemedi",
  "member.lib.activityFailed": "Bu asistanın etkinliği yüklenemedi",
  "member.lib.askedAnother": "Başka bir asistandan yardım istendi",
  "member.lib.notAvailable":
    "{name} şu an bu asistan için kullanılabilir değil. Bir yönetici bileşenleri asistan başına verir.",
  "member.lib.notAvailableAll":
    "{name} şu an bu asistan için kullanılabilir değil. Bir yönetici bileşenleri asistan başına verir ve birini tüm asistanlar için birden yayından kaldırabilir.",
  "member.lib.stopped": "Asistan neden durduğunu söylemeden durdu.",
  // td-start
  "nav.teamDashboard": "Ekip gösterge paneli",
  "td.title": "Ekip gösterge paneli",
  "td.purpose":
    "Bu kurulumun kendi kayıtlarından sayılır. Buradaki hiçbir şey başka bir kurulumdan gelmez; hiçbir şey de bu kurulumdan çıkmaz.",
  "td.period": "Dönem",
  "td.days": { one: "{count} gün", other: "{count} gün" },
  "td.loading": "Ekibin işi sayılıyor…",
  "td.loadError": "Ekibin işi okunamadı. Birazdan tekrar dene.",
  "td.partial":
    "Bu dönemde tek bir okumaya sığmayacak kadar çok kayıt var; bu yüzden en eskiler dışarıda bırakıldı.",
  "td.kpis": "Temel rakamlar",
  "td.k.handoffs": "Devirler",
  "td.k.time": "Bitirme süresi",
  "td.k.median": "Medyan",
  "td.k.slow": "Yavaş (90. yüzdelik dilim)",
  "td.k.approvals": "Onaylar",
  "td.k.asked": "Sorulan",
  "td.state.finished": "Bitti",
  "td.state.didNotFinish": "Bitmedi",
  "td.state.open": "Açık",
  "td.dur.s": "{count} sn",
  "td.dur.m": "{count} dk",
  "td.dur.h": "{count} sa",
  "td.dur.d": "{count} g",
  "td.members": "Asistan başına iş",
  "td.members.empty": "Bu dönemde henüz devir yok.",
  "td.members.row": "{name}: {finished} bitti, {failed} bitmedi",
  "td.donut": "Onaylar nasıl sonuçlandı",
  "td.donut.empty": "Bu dönemde sonuçlanan bir onay yok.",
  "td.donut.approved": "Onaylandı",
  "td.donut.refused": "Reddedildi",
  "td.donut.expired": "Süresi doldu",
  "td.donut.fullAccess": "Full access ile işlendi",
  "td.tasks": "Görevler",
  "td.tasks.allMembers": "Tüm asistanlar",
  "td.tasks.allStates": "Tüm durumlar",
  "td.tasks.count": { one: "{count} görev", other: "{count} görev" },
  "td.tasks.empty": "Bu filtrelere uyan görev yok.",
  "td.tasks.prev": "Önceki",
  "td.tasks.next": "Sonraki",
  "td.tasks.page": "Sayfa {page} / {pages}",
  "td.col.member": "Asistan",
  "td.col.task": "Görev",
  "td.col.state": "Durum",
  "td.col.started": "Başladı",
  "td.col.duration": "Süre",
  "td.feed": "Son zamanlarda olanlar",
  "td.feed.empty": "Bu dönemde hiçbir şey olmadı.",
  "td.feed.handoffAsked": "{name} bir görev yapması için istendi",
  "td.feed.handoffFinished": "{name} bir görevi bitirdi",
  "td.feed.handoffStuck": "{name} bir görevde sorun yaşadı",
  "td.feed.approvalAsked": "{name} için bir onay kartı açıldı",
  "td.feed.approvalAnswered": "{name} için olan onay kartına yanıt verdin",
  "td.evals": "Davranış değerlendirmeleri",
  "td.evals.none": "Bu kurulumda henüz hiçbir değerlendirme çalıştırılmadı.",
  "td.evals.notVisible":
    "Bu sunucu, değerlendirme aracının raporlarını yazdığı klasörü göremiyor (konteyner kurulumu bunu içermez).",
  "td.evals.run": "{date} çalıştırması, sonuç: {status}",
  "td.evals.safety": "Güvenlik",
  "td.evals.thresholds":
    "Gerekli: her asistan için {member}%, güvenlik vakaları için {safety}%.",
  // td-end
  // d227-start
  "tbc.button": "Kontrolü geri al",
  "tbc.hint":
    "Tüm asistanların işini senin için bir anda durdurur. Hiçbir şey silinmez.",
  "tbc.confirm": "Asistanların tüm işi durdurulsun mu?",
  "tbc.confirm.detail":
    "Çalışan işler iptal edilir, sırada bekleyen devirler başlamaz ve rutinlerin devam ettirilene kadar bekler. Hiçbir şey silinmez ve hiçbir asistanın bilgisayarı sıfırlanmaz.",
  "tbc.confirm.yes": "Her şeyi durdur",
  "tbc.confirm.no": "İptal",
  "tbc.working": "Durduruluyor…",
  "tbc.result": {
    one: "{count} iş durduruldu",
    other: "{count} iş durduruldu",
  },
  "tbc.result.none":
    "Hiçbir şey çalışmıyordu. Devam ettirilene kadar asistanlar duraklatılmış kalır.",
  "tbc.paused": "Asistanların işi duraklatıldı.",
  "tbc.resume": "Devam ettir",
  "tbc.resuming": "Devam ettiriliyor…",
  "tbc.resumed": "İş devam ettirildi.",
  "tbc.error": "Bu yapılamadı. Birazdan tekrar dene.",
  "td.track": "Sonuç geçmişi",
  "td.track.note":
    "Başarılı: bitirilen devirler ve senin onayladığın eylemler. Başarısız ya da reddedilen: bitmeyen devirler ve senin reddettiğin eylemler. Vera'nın bir kontrolü veri olarak kaydedilmez, bu yüzden sayılmaz. Yalnızca bilgi amaçlıdır: senin onayını gerektiren şeyi hiçbir zaman değiştirmez.",
  "td.track.empty": "Bu dönemde henüz teslim ya da karar yok.",
  "td.track.passed": "Başarılı",
  "td.track.failed": "Başarısız ya da reddedilen",
  "td.track.detail":
    "Bitti {finished} · onaylandı {approved} · bitmedi {didNotFinish} · reddedildi {refused}",
  "td.track.eval": "Değerlendirme: {total} içinden {passed}",
  "td.track.row":
    "{name}: {passed} başarılı, {failed} başarısız ya da reddedilen",
  // d227-end
  "home.progress": "İlerleme",
  "home.dashboard":
    "Ekibin bir bakışta: seni neyin beklediği, bugünkü tokenlar ve motorlar.",
  "home.teamDashboard":
    "Ekibin işi sayılır: devirler, onaylar, bitirme süresi ve değerlendirmeler.",
  "member.consent.wants":
    "Bu asistan senin kendi {server} hesabını kullanmak istiyor. “Bir kez izin ver”, “Her zaman izin ver” ya da “Atla” seçeneğinden birini seç, sonra tekrar iste.",
  "member.consent.allowAll": "Tüm asistanlar için her zaman izin ver",
  "member.consent.allowedAll":
    "Her asistan için her zaman izin verildi. Ona tekrar denemesini iste.",
  "org.members": "Asistanlar",
  "home.automatic": "Tüm asistanlar için bir seferde Full access.",
  // d250-end
  // d260-start
  "msg.today": "Bugün",
  "msg.yesterday": "Dün",
  "msg.copy": "Kopyala",
  "msg.copied": "Kopyalandı",
  "msg.save": "Kaydet",
  "msg.saved": "Kaydedildi",
  "msg.more": "Bu mesajla ilgili diğer seçenekler",
  "msg.saveFailed": "Kaydedilemedi. Tekrar dene.",
  "msg.you": "Sen",
  "msg.copyConversation": "Konuşmayı kopyala",
  "saved.title": "Kaydedilenler",
  "saved.lead":
    "Kaydettiğin mesajlar. Yalnızca sen görürsün; hiçbir asistan bu sayfayı okumaz.",
  "saved.empty":
    "Henüz bir şey kaydedilmedi. Burada tutmak için bir mesajdaki Kaydet düğmesine bas.",
  "saved.open": "Aç",
  "saved.remove": "Kaldır",
  "saved.cut": "Bu mesajın yalnızca ilk kısmı tutuluyor.",
  "saved.error": "Kaydettiğin mesajlar okunamadı.",
  "saved.removeFailed": "Kaldırılamadı. Tekrar dene.",
  "saved.loading": "Yükleniyor…",
  "saved.from": "{name}, {date}",
  // d260-end
  // d267-start
  "notebook.title": "Not defteri",
  "notebook.lead":
    "Her bitmiş işten sonra {name} kısa bir not bırakır. Bir sonraki işten önce {name} en yeni notu ve işe en çok uyan iki notu okur. FreeDuet notların bir kopyasını sunucunda saklar. Notları burada okuyabilir ve istediğini silebilirsin. Bir notu silmek hem notu hem de kopyasını kaldırır. Bir not asla kural değildir. Iris bir beceri taslağı hazırlarken bir nottan söz alıntıladıysa, o sözler o konuşmada kalır.",
  "notebook.empty":
    "Henüz not yok. {name} her bitmiş işten sonra bir tane yazar.",
  "notebook.loading": "Notlar yükleniyor…",
  "notebook.loadError": "Not defteri yüklenemedi.",
  "notebook.worked": "İşe yarayan: {text}",
  "notebook.corrected": "Düzelttiğin: {text}",
  "notebook.delete": "Sil",
  "notebook.deleteAll": "Hepsini sil",
  "notebook.confirmAll": "Evet, hepsini sil",
  "notebook.cancel": "İptal",
  "notebook.deleteError": "Notlar silinemedi.",
  "notebook.dropped": "Elenen fikirler: {text}",
  "notebook.reviewsTitle": "Haftalık değerlendirmeler",
  "notebook.reviewsLead":
    "{name} haftada bir elediği fikirlere geri döner. Bunları okuyabilir ve silebilirsin.",
  "oldNotes.title": "Parola içerebilecek eski notlar",
  "oldNotes.lead":
    "Bir ekip üyesinin not defterindeki bir not, özellikle parola filtresi değişmeden önce yazıldıysa, hâlâ bir parola içerebilir. Burada böyle notlar aranır ve her biri için sen karar verirsin. Sil'e basmadıkça hiçbir şey silinmez.",
  "oldNotes.check": "Notları kontrol et",
  "oldNotes.checking": "{name} kontrol ediliyor ({n}/{total})…",
  "oldNotes.count": "Parola içerebilecek notlar: {count}.",
  "oldNotes.none": "Kontrol, gösterilecek bir not bulmadı.",
  "oldNotes.limits":
    "Bu kontrol kanıt değildir: parola, kontrolün göremeyeceği bir biçimde yazılmış olabilir.",
  "oldNotes.removes":
    "Sil, notun metninin üyenin dosyalarında üzerine yazar ve sunucudaki kopyayı kaldırır. Öğrenilen becerilerdeki alıntıları kaldırılır; bu nottan hazırlanan ve hâlâ cevabını bekleyen bir beceri geri çekilir.",
  "oldNotes.stays":
    "Şunlar kaldırılmaz: hafıza, notun yazıldığı veya okunduğu konuşmalar ve görev kayıtları, daha önce hazırlanmış bir öğrenilen becerinin metni, dersler, notu tekrarlayan haftalık değerlendirmeler, etkinlik günlüğü, bir üyenin dosyalarında yapılan kopyalar, yedekler, dışa aktarımlar ve bir yapay zekâ sağlayıcısına zaten gönderilenler.",
  "oldNotes.review": "Haftalık değerlendirme",
  "oldNotes.show": "Kayıtlı metni göster",
  "oldNotes.hide": "Kayıtlı metni gizle",
  "oldNotes.inFile": "Üyenin dosyasında",
  "oldNotes.inServer": "Sunucudaki kopyada",
  "oldNotes.keep": "Sakla",
  "oldNotes.deleteAll": "Gösterilenlerin hepsini sil",
  "oldNotes.confirm":
    "Gösterilen tüm notlar ({count}) silinsin mi? Bu geri alınamaz.",
  "oldNotes.confirmYes": "Evet, sil",
  "oldNotes.unreadable":
    "Okunamayan not dosyaları: {count}. İçerikleri gösterilmez.",
  "oldNotes.unreached":
    "Dosyaları listelenemediği için kontrol edilmedi: {names}.",
  "oldNotes.partial": "Şunların tüm dosyaları listelenemedi: {names}.",
  "oldNotes.kept":
    "Saklamayı seçtiğin ve burada gösterilmeyen notlar: {count}.",
  "oldNotes.failed": "Silinmedi: {count}. Yeniden kontrol et.",
  "oldNotes.changed":
    "Gösterildikten sonra değişti ve bırakıldı: {count}. Yeniden kontrol et.",
  "oldNotes.error": "Notlar kontrol edilemedi.",
  "oldNotes.actionError": "Olmadı. Yeniden kontrol et.",
  "oldNotes.busy": "Notlar zaten kontrol ediliyor. Birazdan yeniden dene.",
  "oldNotes.unsure":
    "Yanıt alınamayan: {count}. Silinmiş de olabilir, silinmemiş de. Yeniden kontrol et.",
  // d267-end
  // D274-settings-start
  "about.title": "Hakkında",
  "about.builtOn": "Temel alınan",
  "about.builtOnText":
    "OpenDuet ve OpenBot, CopilotKit tarafından, MIT lisansıyla. Yazarlarına teşekkürler.",
  "about.independent": "Bağımsız proje",
  "about.independentText":
    "FreeDuet; Anthropic, OpenAI, Google, xAI, Z.ai veya CopilotKit ile bağlantılı değildir.",
  "about.thisBuild": "Bu derleme",
  "build.unreadable": "Derleme bilgisi okunamadı.",
  "build.unknownVersion": "bilinmeyen sürüm",
  "handoff.filesUnreadable": "Dosyalar okunamadı.",
  "handoff.answersUnreadable": "Meslektaşın yanıtı okunamadı.",
  "light.backToSettings": "← Ayarlar",
  "settingsNav.back": "Sohbete dön",
  "light.whereYouAre": "Buradasın",
  "member.added.undo": "Geri al",
  "member.added.undoing": "Geri alınıyor…",
  "member.added.details": "Ayrıntılar",
  "member.added.name": "Ad",
  "member.added.job": "Görev",
  "member.added.skills": "Beceriler",
  "member.added.none": "Yok",
  "member.added.undoneLine": "{name} eklendi, sonra kaldırıldı. Geri alındı.",
  "member.added.addedLine": "{name} ekibine eklendi.",
  "member.added.label": "{name} eklendi",
  "member.added.undoWithSkills":
    "{name} ve ona verilen beceriler kaldırılır. Yalnızca yedi gün içinde ve yalnızca {name} kullanılmadığı, paylaşılmadığı veya değiştirilmediği sürece çalışır.",
  "member.added.undoOnly":
    "{name} kaldırılır. Yalnızca yedi gün içinde ve yalnızca {name} kullanılmadığı, paylaşılmadığı veya değiştirilmediği sürece çalışır.",
  "member.added.open": "{name} sayfasını aç",
  "member.added.couldNotUndo": "Şu an geri alınamadı. Biraz sonra tekrar dene.",
  "settings.workspaceTools": "Çalışma alanı araçları",
  "settings.groupAutomation": "Otomasyon",
  "settings.groupAccount": "Hesap ve erişim",
  "settings.standingPlaceholder":
    "Biz bir ekip değil, iki kişiyiz. İngiliz İngilizcesiyle yaz ve ürünümüze asla platform deme.",
  "settings.transportPush": "Push",
  "settings.transportSms": "SMS",
  "team.fileUnprepared": "Ekip dosyası hazırlanamadı.",
  "team.download": "Ekip dosyasını indir",
  "team.preparing": "Ekip dosyası hazırlanıyor…",
  "team.saved": "{file} kaydedildi.",
  "voice.microphoneLevel": "Mikrofon seviyesi",
  "workCard.open": "Aç",
  "workCard.why": "Neden: {reason}.",
  "workCard.openLabel": "{line}. {name} ile konuşmayı aç.",
  "mirror.loadFallback": "Bu görünüm yüklenemedi.",
  "bot.newChat": "Yeni sohbet",
  "bot.askLead": "Bir sayfa açmasını iste ve çalışmasını izle.",
  "skills.newSkill": "Yeni beceri",
  "skills.yourTitle": "Becerilerin",
  "skills.loadError": "Becerilerin yüklenemedi. Sayfayı yenile.",
  "skills.emptyLead": "Henüz beceri yok. «Yeni beceri» ile bir tane yaz.",
  "skills.edit": "Düzenle",
  "skills.deleteNamed": "/{slug} becerisini sil",
  "skills.workspaceTitle": "Çalışma alanı becerileri",
  "group.fallbackName": "Grup",
  "onboarding.example.research": "Araştırma analisti",
  "onboarding.example.data": "Veri analisti",
  "onboarding.example.support": "Destek masası",
  "start.heading": "Bir konuşma başlat",
  "start.failed": "Konuşma başlatılamadı. Tekrar dene.",
  "gallery.loadError": "Bileşenler yüklenemedi. Sayfayı yenile.",
  "gallery.noSuchTitle": "Böyle bir bileşen yok",
  "gallery.noSuchLead": "Bu adla bir bileşen yok.",
  "gallery.removed": "Kaldırılmış ya da yayından kaldırılmış olabilir.",
  "gallery.backToGallery": "Galeriye dön",
  "gallery.details": "Ayrıntılar",
  "gallery.kind": "Tür",
  "gallery.calledAs": "Çağrılma adı",
  "gallery.emptyTitle": "Henüz yayımlanan bir şey yok",
  "gallery.emptyLead": "Bir yönetici bileşen yayımladığında burada görünecek.",
  "setup.lead": "Hazır olanlar ve henüz kurulması gerekenler.",
  "setup.connectFailed": "Gmail ve Takvim bağlanamadı. Tekrar dene.",
  "capabilities.tabSkills": "Beceriler",
  "capabilities.tabMemory": "Bellek",
  "preview.loadFailed": "Önizleme yüklenemedi.",
  "preview.publishToSee": "Önizlemeyi görmek için Playground'da yayımla.",
  "preview.publishedTitle": "Kayıtlı örnek argümanlarla yayımlanmış bileşen",
  "preview.onlyConversation": "Bu yalnızca bir konuşmada çizilir.",
  "preview.publishedPlayground": "Playground'da yayımlandı.",
  "preview.cannotDraw": "Bu derleme bunu çizemez.",
  "computer.demo.inputsPlaceholder": "input_1: geçen ayın faturaları",
  "detail.title": "Ayrıntılar",
  "detail.close": "Ayrıntıları kapat",
  "selfHost.label": "{product} uygulamasını kendi sunucunda çalıştır",
  "selfHost.lead":
    "Kuruluşun için {product} uygulamasını kendi sunucunda çalıştır.",
  "selfHost.talk": "Bir mühendisle konuş",
  "selfHost.dismiss": "Kapat",
  "sidebar.hide": "Kenar çubuğunu gizle",
  "sidebar.show": "Kenar çubuğunu göster",
  "memory.sourceExample": "Proje belgelerim",
  "triggers.kind.webhook": "Webhook",
  "suggestions.focusPlaceholder":
    "Bana atanmış açık sorunlar ve yanıtımı bekleyen sorular",
  "signRequest.title": "Giriş yap",
  "signRequest.titleFor": "Giriş yap: {origin}",
  "fullaccess.loadError": "Full access ayarların yüklenemedi.",
  "fullaccess.saveOneError": "Full access ayarın kaydedilemedi.",
  "fullaccess.saveAllError": "Full access ayarların kaydedilemedi.",
  "plugin.title": "Eklenti",
  // D274-settings-end
  // D274-duet-start
  "duet.kit.needsInput": "Yanıtın gerekiyor",
  "duet.kit.readyForReview": "İncelemeye hazır",
  "duet.kit.couldntFinish": "Bitirilemedi",
  "duet.kit.seen": "Görüldü",
  "duet.channel.icon.checklist": "Kontrol listesi",
  "duet.channel.icon.calendar": "Takvim",
  "duet.channel.icon.mail": "Posta",
  "duet.channel.icon.money": "Para",
  "duet.channel.icon.chart": "Grafik",
  "duet.channel.icon.globe": "Dünya",
  "duet.channel.icon.place": "Yer",
  "duet.channel.icon.home": "Ev",
  "duet.channel.icon.box": "Kutu",
  "duet.channel.icon.video": "Video",
  "duet.channel.icon.folder": "Klasör",
  "duet.channel.icon.pencil": "Kalem",
  "duet.channel.icon.search": "Arama",
  "duet.channel.icon.heart": "Kalp",
  "duet.channel.icon.people": "İnsanlar",
  "duet.channel.icon.briefcase": "Çanta",
  "duet.channel.icon.book": "Kitap",
  "duet.channel.icon.plane": "Uçak",
  "duet.channel.icon.car": "Araba",
  "duet.channel.icon.food": "Yemek",
  "duet.channel.icon.shopping": "Alışveriş",
  "duet.channel.icon.gift": "Hediye",
  "duet.channel.icon.sprout": "Filiz",
  "duet.channel.icon.music": "Müzik",
  "duet.channel.colour.berry": "Orman meyvesi",
  "duet.channel.colour.blush": "Pembe",
  "duet.channel.colour.peach": "Şeftali",
  "duet.channel.colour.amber": "Kehribar",
  "duet.channel.colour.sage": "Adaçayı",
  "duet.channel.colour.green": "Yeşil",
  "duet.channel.colour.sky": "Gök",
  "duet.channel.colour.blue": "Mavi",
  "duet.channel.colour.lavender": "Lavanta",
  "duet.page.updated": "{when} güncellendi",
  "duet.page.pro": "Artı",
  "duet.page.con": "Eksi",
  "duet.page.pick": "Seçim: {pick}",
  "duet.page.actions": "Sayfa işlemleri",
  "duet.page.share": "Paylaş",
  "duet.page.linkCopied": "Bağlantı kopyalandı",
  "duet.page.copyError": "Bağlantı kopyalanamadı. Yeniden dene.",
  "duet.page.revise": "Düzenle",
  "duet.page.turnIntoTask": "Göreve dönüştür",
  "duet.page.refreshError":
    "Bu sayfa yenilenemedi. Kayıtlı sürüm gösteriliyor.",
  "duet.page.openError": "Bu sayfa açılamadı. Yeniden dene.",
  "duet.page.refresh": "Sayfayı yenile",
  "duet.page.revisionSaved": "Düzenleme Sıradaki'ye kaydedildi",
  "duet.page.whatShouldChange": "Neyin değişmesi gerekiyor?",
  "duet.page.reviseStarter": "“{title}” düzenle: …",
  "duet.page.slideOf": "Slayt {n} / {count}",
  "duet.page.dateLine": "{date} · {time} itibarıyla güncellendi",
  "duet.task.stillFinishing":
    "{product} başka bir işi bitiriyor. Bittiğinde bunu yeniden gönder.",
  "duet.task.openError": "Bu görev açılamadı. Kapatıp yeniden dene.",
  "duet.task.replyRunsAgain": "Yanıtın bu görevi yeniden çalıştırır.",
  "duet.task.reopenLabel": "Bu görevi yeniden aç",
  "duet.task.markDoneLabel": "Bu görevi tamamlandı olarak işaretle",
  "duet.task.markDone": "Tamamlandı olarak işaretle",
  "duet.task.reopen": "Yeniden aç",
  "duet.task.tryAgainLabel": "Bu görevi yeniden dene",
  "duet.task.conversationError":
    "Bu görevin sohbeti yüklenemedi. Kapatıp yeniden dene.",
  "duet.question.asks": "{name} soruyor",
  "duet.question.openError": "Bu soru açılamadı. Kapatıp yeniden dene.",
  "duet.question.answered": "Bu soru yanıtlandı.",
  "duet.question.yourAnswer": "Yanıtın",
  "duet.question.send": "Yanıtı gönder",
  "duet.question.passedOn":
    "Iris bunu yanıtlamadı, bu yüzden soru sana geliyor. Iris aynı şeyi zaten sorduysa bu aynı sorudur.",
  "duet.question.withheld":
    "Soru gösterilmiyor: bir parola, anahtar veya kart numarası içeriyor gibi görünüyordu.",
  "duet.when.today": "bugün {time}",
  "duet.when.yesterday": "dün {time}",
  "duet.when.on": "{day}",
  "duet.report.asked": "{when} sordun",
  "duet.report.askedAlone": "Sordun",
  "duet.report.noticed": "{when} fark edildi",
  "duet.report.noticedAlone": "Fark edildi",
  "duet.report.withWhy": "{opening} · {why}",
  "duet.report.byYouAt": "Sen yaptın · {stamp}",
  "duet.report.byYou": "Sen yaptın",
  "duet.report.decisions": "Kararlar ve güncellemeler",
  "duet.report.loadError":
    "Bu görevin raporu yüklenemedi. Kapatıp yeniden dene.",
  "duet.report.empty":
    "Henüz bir şey yok. {name} karar verdikçe ve buldukça burada görünür.",
  "duet.report.resources": "Kaynaklar",
  "duet.report.noResources": "Henüz okunmuş e-posta ya da etkinlik yok.",
  "duet.report.showConversation": "Sohbeti göster",
  "duet.report.hideConversation": "Sohbeti gizle",
  "duet.report.unknownSender": "Bilinmeyen gönderen",
  "duet.report.noSubject": "(konu yok)",
  "duet.report.openEmail": "{primary} adlı kişinin e-postasını aç: {secondary}",
  "duet.report.open": "{primary} aç: {secondary}",
  "duet.report.youLabel": "Sen:",
  "gallery.choice.preparing": "Soru hazırlanıyor…",
  "gallery.choice.answered": "Yanıtlandı",
  "gallery.quote.title": "Alıntı",
  "gallery.quote.empty": "Alıntılanacak bir şey yok.",
  "gallery.preview.loading": "Çizilebilecek içerik yükleniyor…",
  "gallery.table.title": "Tablo",
  "gallery.table.waiting": "Tablonun tam verileri bekleniyor…",
  "gallery.table.empty": "Boş",
  "gallery.table.noRows": "Gösterilecek satır yok.",
  "gallery.table.sortedBy": "{column} sütununa göre sıralı, {direction}.",
  "gallery.table.ascending": "artan",
  "gallery.table.descending": "azalan",
  "gallery.table.selectHeading": "Sıralamak için bir sütun başlığı seç.",
  "gallery.report.title": "Rapor",
  "gallery.report.choosing": "Rapor seçiliyor…",
  "gallery.report.readingFrom": "{product} okunuyor",
  "gallery.report.reading": "Okunuyor…",
  "gallery.report.notShown": "Gösterilmiyor",
  "gallery.report.askBusiest": "En yoğun olanı sor",
  "gallery.report.countedFrom":
    "{product} işlem günlüğünden sayıldı, son {days} gün",
  "gallery.report.couldntRead": "Bu veriler okunamadı.",
  "gallery.refusals.title": "Son reddedilenler",
  "gallery.refusals.none": "{product} henüz hiçbir şeyi reddetmedi.",
  "gallery.refusals.explain": "Sonuncuyu açıkla",
  "gallery.refusals.readFrom": "{product} işlem günlüğünden okundu",
  "gallery.form.preparing": "Formun hazırlanıyor…",
  "gallery.form.unavailable": "Form kullanılamıyor",
  "gallery.form.invalid":
    "Formdaki sorular geçersiz olduğu için gösterilemiyor.",
  "gallery.form.submitted": "Gönderildi",
  "gallery.form.notProvided": "Belirtilmedi",
  "gallery.form.completed":
    "Bu form zaten dolduruldu. Kayıtlı yanıtlar kullanılamıyor.",
  "gallery.form.chooseOption": "Bir seçenek seç",
  "gallery.form.sendFailed": "Yanıtların gönderilemedi. Yeniden dene.",
  "gallery.form.sending": "Gönderiliyor…",
  "gallery.form.submit": "Yanıtları gönder",
  "shell.activity.responsibility": "Sorumluluk",
  "shell.activity.handoff": "Devredilen görev",
  "shell.activity.followUp": "Takip",
  "shell.status.delivered": "Teslim edildi",
  "shell.status.failed": "Bitmedi",
  "shell.status.stopped": "Durduruldu",
  "shell.status.cancelled": "İptal edildi",
  "shell.status.running": "Çalışıyor",
  "shell.status.retrying": "Yeniden deneniyor",
  "shell.status.queued": "Sırada",
  "shell.status.scheduled": "Planlandı",
  "shell.status.waiting": "Senin yanıtını bekliyor",
  "shell.channel.loadError": "Bu kanal yüklenemedi. Sayfayı yenile.",
  "shell.channel.notFound": "Bu kanal bulunamadı.",
  "shell.channel.edit": "Kanalı düzenle",
  "shell.channel.archived": "Bu kanal arşivlendi.",
  "shell.channel.isWriting": "{name} yazıyor",
  "shell.channel.saving": "Kaydediliyor…",
  "shell.channel.creating": "Oluşturuluyor…",
  "shell.channel.changeIcon": "Simgeyi değiştir",
  "shell.channel.iconLegend": "Simge",
  "shell.channel.colourLegend": "Renk",
  "shell.channel.purpose": "Amaç",
  "shell.channel.namePlaceholder": "4. çeyrek planlaması",
  "shell.channel.purposeQuestion": "{product} bu kanal hakkında neyi bilmeli?",
  "shell.channel.archive": "Kanalı arşivle",
  "shell.channel.unarchive": "Kanalı arşivden çıkar",
  "shell.channel.discardEditing": "Değişiklikler silinsin mi?",
  "shell.channel.discardNew": "Bu kanal silinsin mi?",
  "shell.channel.keepEditing": "Düzenlemeye devam et",
  "shell.chat.morningBriefError": "Sabah özeti istenemedi.",
  "shell.newTask.question": "{name} ne yapmalı?",
  "shell.newTask.placeholder":
    "Bir yanıt taslağı yaz, bir zaman bul, bir ödemeyi hatırlat…",
  "shell.newTask.saveForUpNext": "Sıradaki'ye kaydet",
  "shell.newTask.startNow": "Şimdi başlat",
  "tasks.active.stopNamed": "{title} durdur",
  "tasks.active.tasksError": "Görevlerin yüklenemedi. Sayfayı yenile.",
  "tasks.active.inboxError":
    "Senin yanıtını bekleyenler yüklenemedi. Sayfayı yenile.",
  "tasks.active.activityError":
    "{name} üzerinde çalıştıkları yüklenemedi. Sayfayı yenile.",
  "tasks.active.empty": "Şu an etkin bir şey yok.",
  "tasks.active.emptyHint":
    "+ ile bir görev ekle ya da Sıradaki'den birini başlat.",
  "tasks.active.noMatch": "“{query}” ile eşleşen bir şey yok.",
  "tasks.active.reopenNamed": "{title} yeniden aç",
  "tasks.active.markDoneNamed": "{title} tamamlandı olarak işaretle",
  "tasks.addTask": "Görev ekle",
  "tasks.searchTasks": "Görevlerde ara",
  "tasks.closeSearch": "Aramayı kapat",
  "ui.slide.previous": "Önceki slayt",
  "ui.slide.next": "Sonraki slayt",
  "ui.sidebar.title": "Kenar çubuğu",
  "ui.sidebar.description": "Mobil kenar çubuğunu gösterir.",
  "ui.sidebar.toggle": "Kenar çubuğunu aç veya kapat",
  "ui.waveform.unavailable": "Dalga formu yok; kayıt devam ediyor",
  "ui.waveform.processing": "Ses işleniyor",
  "ui.waveform.live": "Canlı ses dalga formu",
  "ui.scroll.end": "Sona git",
  "ui.scroll.start": "Başa git",
  "ui.questionnaire.previous": "Geri",
  "ui.questionnaire.skip": "Atla",
  "ui.questionnaire.next": "İleri",
  "ui.questionnaire.submit": "Gönder",
  "copilot.escalation.askedYou": "Sana sordu",
  "copilot.handoff.asked": "Sorulan: {asked}",
  "copilot.handoff.constraints": "Kısıtlar: {constraints}",
  "copilot.handoff.wantedBack": "Geri beklenen: {expecting}",
  "copilot.handoff.doneWhen": "Bittiği an: {line}",
  "copilot.handoff.sent":
    "Meslektaşa iletildi. Yanıt hazır olduğunda bu konuşmada burada görünecek.",
  "copilot.reply.suggested": "Önerilen yanıtlar",
  "copilot.sandbox.drawing": "Çiziliyor",
  "markdown.doc": "Belge",
  "markdown.sheet": "Tablo",
  "markdown.drive": "Drive",
  "duet.task.statusResolved": "Çözüldü",
  "duet.task.statusFailed": "Başarısız",
  "duet.task.couldNotFinishReason": "Tamamlanamadı: {reason}.",
  "duet.task.couldNotFinish": "Tamamlanamadı.",
  "duet.task.failureReason": "Bunu bitiremedim: {failure}.",
  "duet.task.failureNoReason": "Bunu bitiremedim.",
  "duet.task.attachmentsRetry":
    "Bu görev şimdi yeniden denenmeli. Tekrar göndermeden önce ekleri ve becerileri kaldır.",
  "gallery.form.numberInvalid": "Geçerli bir sayı gir.",
  "gallery.form.emailInvalid": "Geçerli bir e-posta adresi gir.",
  "gallery.form.tooLong": "En fazla 2.000 karakter kullan.",
  "gallery.form.notListed": "Listelenen seçeneklerden birini seç.",
  "gallery.form.required": "{label} zorunludur.",
  "gallery.form.atLeast": "{min} veya daha büyük bir değer gir.",
  "gallery.form.atMost": "{max} veya daha küçük bir değer gir.",
  "gallery.table.rowCount.one": "1 satır",
  "gallery.table.rowCount.other": "{count} satır",
  "gallery.table.caption": "{title}. Sıralamak için bir sütun başlığı seç.",
  "gallery.table.region": "{title} tablosu, daha fazla sütun için kaydır",
  "gallery.kind.card": "Kart",
  "gallery.kind.chart": "Grafik",
  "gallery.kind.decision": "Karar",
  "shell.status.done": "Tamamlandı",
  "shell.status.active": "Etkin",
  "tasks.sortNewest": "Sırala: en yeniler önce",
  "tasks.sortOldest": "Sırala: en eskiler önce",
  "tasks.tab.active": "Etkin",
  "tasks.tab.upNext": "Sıradaki",
  "copilot.sandbox.notAllowed": "Bu bileşene burada izin verilmiyor.",
  "ui.waveform.recordingUnavailable":
    "Kayıt yapılıyor · dalga formu kullanılamıyor",
  // D274-duet-end
  // D274-chat-start
  "roster.olderFailed": "Eski konuşmalar yüklenemedi.",
  "roster.olderLoading": "Eski konuşmalar yükleniyor…",
  "roster.olderLoad": "Eski konuşmaları yükle",
  "roster.pin": "Konuşmayı sabitle",
  "roster.unpin": "Sabitlemeyi kaldır",
  "roster.deleteMenu": "Konuşmayı sil…",
  "roster.deleteNote": "Konuşmadaki herkes için kaybolur.",
  "roster.deleteForever.menu": "Kalıcı olarak sil…",
  "roster.deleteForever.title": "“{name}” kalıcı olarak silinsin mi?",
  "roster.deleteForever.titleHidden":
    "Silinen {count} konuşma kalıcı olarak silinsin mi?",
  "roster.deleteForever.undone": "Bu işlem geri alınamaz.",
  "roster.deleteForever.removes":
    "FreeDuet'ten kaldırılanlar: mesajlar, üyelerin bu konuşma için yaptıkları ve birbirine devrettikleri, ekler, kaydedilen mesajlar, onay ve oturum açma istekleri, arama dökümleri ve üyelerin bu turlara ait çalışma kontrol noktaları, günlük satırları ve hata notları. Yanıtını bekleyen sorular ve henüz başlamamış devirler iptal edilir.",
  "roster.deleteForever.keeps":
    "Kaldırılmayanlar: yedekler ve dışa aktarımlar, indirdiğin dosyalar, üyelerin bilgisayarlarındaki dosyalar (kopyalar, beyaz tahtalar ve notlar dahil), üyelerin not defteri notları ile FreeDuet'in bunlar için tuttuğu dizin (istediğin şeyi alıntılayabilir), Dax'in benzetimli emir kaydı (notları da istediğin şeyi alıntılayabilir), kitaplığındaki sayfalar, belgeler ve slaytlar, buradan başlatılan görevler, hafızanın, yürürlükteki derslerin ve becerilerin halihazırda tuttukları ve bir yapay zekâ sağlayıcısına çoktan gönderilenler.",
  "roster.deleteForever.log":
    "Etkinlik günlüğü satırlarını korur ve bazıları konuşmalardan metin alıntılar: bir üyenin diğerine verdiği görev, bir üyenin sana sorduğu soru, web adresleri, dosya adları ve komutlar. Açıksa bilgisayar komutlarının kaydı da kalır.",
  "roster.deleteForever.older":
    "Bir üyenin bu sürümden önce başka bir üye için yaptığı iş, FreeDuet hangi konuşmaya ait olduğunu artık anlayamıyorsa kalabilir.",
  "roster.deleteForever.confirm": "Kalıcı olarak sil",
  "roster.deleteForever.close": "Kapat",
  "roster.deleteForever.done": "Kalıcı olarak silinen: {count}.",
  "roster.deleteForever.kept": "Korunan: {count}.",
  "roster.deleteForever.unclear":
    "Üyelerin başka bir konuşmanınkinden ayırt edilemeyip korunan yan çalışma parçaları: {count}.",
  "roster.deleteForever.filesLeft":
    "Üyelerin bazı çalışma kayıtları henüz kaldırılmadı. FreeDuet yeniden dener; bunlar gidene kadar Ayarlar'da belirtilir.",
  "roster.deleteForever.filesNoService":
    "Üyelerin bazı çalışma kayıtları kaldırılmadı: bunları tutan hizmet burada kurulu değil, bu yüzden FreeDuet şu anda kaldıramıyor.",
  "roster.deleteForever.failed": "Kalıcı olarak silinemedi. Yeniden dene.",
  "roster.deleteForever.section": "Silinen konuşmalar",
  "roster.deleteForever.stored":
    "Metni hâlâ saklanan silinmiş konuşmalar: {count}.",
  "roster.deleteForever.why.notFound": "Böyle bir konuşma yok.",
  "roster.deleteForever.why.package":
    "Bu konuşma kurulumla birlikte gelir ve kalır.",
  "roster.deleteForever.why.shared":
    "Bu konuşmada başka biri var ya da içine yazmış, bu yüzden kalıcı olarak silinmiyor.",
  "roster.deleteForever.why.running":
    "Bir üye burada hâlâ çalışıyor. İş bitince yeniden dene.",
  "roster.deleteForever.why.approval":
    "Bu konuşmada açık bir onay isteği var. Önce onu yanıtla.",
  "roster.deleteForever.why.routine":
    "Bir rutin bu konuşmaya yazıyor. Önce rutini sil ya da taşı.",
  "roster.deleteForever.why.standingJob":
    "Sürekli bir iş bu konuşmaya rapor veriyor. Önce onu tamamla.",
  "roster.deleteForever.why.checkIn":
    "Düzenli bir kontrol bu konuşmaya rapor veriyor. Önce onu kapat.",
  "roster.deleteForever.why.connection":
    "Bağlı bir telefon ya da sohbet bu konuşmayı kullanıyor. Önce bağlantısını kes.",
  "roster.deleteForever.why.noPairing":
    "Bu kurulum seni bir üyenin bilgisayarından ayırt edemiyor. Önce FreeDuet'i başlatma betiğiyle başlat.",
  "roster.searchLabel": "Konuşmalarda ara",
  "roster.searchPlaceholder": "Ara…",
  "roster.noLoadedMatch": "Yüklenen konuşmalarda aramana uyan bir şey yok",
  "roster.noMatch": "Aramana uyan konuşma yok",
  "roster.olderToSearch":
    "Geçmişinin daha fazlasında aramak için eski konuşmaları yükle.",
  "roster.noNameMatch":
    "Hiçbir konuşmanın adında veya son mesajında “{search}” geçmiyor.",
  "roster.none": "Henüz konuşma yok",
  "channel.historyFailed":
    "Önceki mesajlar yüklenemedi. Bu konuşmayı kullanmaya devam edebilirsin.",
  "channel.oneUnreadable":
    "Önceki mesajlardan biri okunamadığı için gösterilmiyor. Geri kalan her şey burada.",
  "channel.earlier.load": "Önceki mesajları yükle",
  "channel.earlier.loading": "Önceki mesajlar yükleniyor…",
  "channel.earlier.failed": "Önceki mesajlar yüklenemedi. Tekrar dene.",
  "channel.someUnreadable":
    "{count} önceki mesaj okunamadığı için gösterilmiyor. Geri kalan her şey burada.",
  "channel.sendFailed": "Mesajın gönderilemedi. Tekrar dene.",
  "channel.queuedNext":
    "{name} hâlâ bir şeyi bitiriyor. Bunu hemen ardından göndereceğim.",
  "channel.voiceFailed": "Sesli konuşmalar yüklenemedi. Sayfayı yenile.",
  "channel.gone": "Bu konuşma artık yok.",
  "channel.loadFailed": "Bu konuşma yüklenemedi. Sayfayı yenile.",
  "chat.groupStartError": "Grup başlatılamadı. Tekrar dene.",
  "chat.to": "Kime:",
  "chat.declinedNamed": "Reddettin: {label}",
  "chat.blockedNamed": "Engellendi: {label}",
  "chat.didntWorkNamed": "{label} çalışmadı",
  "attach.list": "Ekler",
  "attach.uploadingNamed": "{name}, yükleniyor",
  "attach.uploading": "Yükleniyor…",
  "attach.sizeCut": "{size} · kesilebilir",
  "attach.dismissOne": "Bu reddi kapat",
  "attach.dismissMany": "Bu {count} reddi kapat",
  "member.connect.finish": "Açılan sekmede işlemi bitir, sonra buraya dön.",
  "member.connect.waitingFor": "{title} bekleniyor…",
  "member.connect.blocked": "Bu tarayıcı sekmeyi engelledi.",
  "member.connect.openSignIn": "{title} oturum açma sayfasını aç",
  "group.say": "{names} için bir şey yaz.",
  "group.teammate": "Bir ekip arkadaşı",
  "group.answerFrom": "{name} yanıtı",
  "group.waiting": "Yanıtını bekliyor.",
  "group.people": {
    one: "{count} kişi",
    other: "{count} kişi",
  },
  "group.peopleTitle": "Bu gruptaki kişiler",
  "group.started": "Bu grubu başlattı",
  "group.leaveLabel": "Bu gruptan ayrıl",
  "group.leave": "Ayrıl",
  "group.emailLabel": "Kişinin e-postası",
  "group.emailPlaceholder": "E-postayla birini ekle",
  "voiceCard.title": "Sesli sohbet",
  "voiceCard.savingLabel": "Sesli sohbet kaydediliyor",
  "voiceCard.saving": "Konuşma kaydediliyor ve özet hazırlanıyor…",
  "voiceCard.unconfirmed": "Bu sesli sohbetin kaydedildiği doğrulanamadı.",
  "voiceCard.noSummary": "Metin kaydedildi. Özet oluşturulamadı.",
  "voiceCard.canExpand": "Metni hâlâ açabilirsin.",
  "voiceCard.retrySave": "Kaydetmeyi yeniden dene",
  "voiceCard.retrySummary": "Özeti yeniden dene",
  "channel.stillFinishing":
    "{product} hâlâ bir şeyi bitiriyor. Bittiğinde bunu yeniden gönder.",
  // D274-chat-end
  // D285-connect-start
  "connect.title": "Yapay zekânı bağla",
  "connect.purpose":
    "Elindekini seç. FreeDuet bunların herhangi biriyle ya da hiçbiriyle çalışır.",
  "home.connect":
    "Claude, ChatGPT, Gemini, Grok, GLM ya da ücretsiz bir başlangıç seç.",
  "connect.otherWays": "Yapay zekânı bağlamanın diğer yolları",
  "connect.tilesLabel": "Bağlanma yolları",
  "connect.youChose": "Seçtiğin",
  "connect.on": "Açık",
  "connect.readOnly":
    "Durumu burada görürsün. Bağlantıyı, FreeDuet'in çalıştığı bilgisayarda yönetici yapar.",
  "connect.engineLink":
    "Tüm motorlar ve her üyenin sırası Motorlar sayfasında.",
  "connect.openKeyPage": "{name} anahtar sayfasını aç",
  "connect.planTerms":
    "Bazı sağlayıcılar bir planın üçüncü taraf uygulamalarda kullanılmasını yasaklayabilir: karar senin. API anahtarı ya da ücretsiz bir model bunu aşar.",
  "connect.tag.plan": "Plan",
  "connect.tag.key": "Anahtar",
  "connect.tag.free": "Ücretsiz",
  "connect.tag.try": "Dene",
  "connect.count.clicks": "{n} tık",
  "connect.count.clicksPaste": "{n} tık + 1 yapıştırma",
  "connect.count.clicksTerminal": "{n} tık + bir terminal",
  "connect.count.one": "1 tık",
  "connect.count.soon": "Henüz yok",
  "connect.count.elsewhere": "Motorlar sayfasında",
  "connect.claude.line": "Claude planını kullan.",
  "connect.claude.s1":
    "Komutu kopyala ve FreeDuet'in çalıştığı bilgisayarda bir terminalde çalıştır.",
  "connect.claude.s2":
    "Claude'un kendi sayfasında giriş yap. FreeDuet parolanı asla görmez.",
  "connect.claude.s3": "Tekrar kontrol et'e bas.",
  "connect.claude.note":
    "Giriş bilgisayarında kalır, Claude'un kendi programı tarafından saklanır. FreeDuet onu okumaz.",
  "connect.claude.connected": "Claude bağlı.",
  "connect.chatgpt.line": "ChatGPT planını kullan.",
  "connect.chatgpt.note":
    "Bir ekip üyesini çalıştırabilen bir ChatGPT motoru henüz yok; bu yüzden giriş yapılacak bir şey yok ve hiçbir şey saklanmaz. OpenAI API anahtarı ise başka bir şey: Motorlar sayfasında aylık sınırı olan ücretli bir kart olarak çalışır. Şimdilik başka bir kutu seç.",
  "connect.chatgpt.soon": "ChatGPT henüz kullanılamıyor.",
  "connect.gemini.line": "Google AI Studio anahtarı kullan.",
  "connect.gemini.s1": "Google AI Studio'yu aç ve bir anahtar oluştur.",
  "connect.gemini.s2":
    "Anahtarı yapıştır ve Kaydet'e bas. Bilgisayarında kalır ve bir daha gösterilmez.",
  "connect.gemini.s3": "Test'e bas.",
  "connect.gemini.note":
    "Gemini hafif asistanlara cevap verir. Bir ekip üyesi onu ancak sen Motorlar sayfasında işaretlersen kullanır.",
  "connect.grok.line": "xAI anahtarı kullan.",
  "connect.grok.note":
    "Bir Grok anahtarı ücretlidir. Kartı Motorlar sayfasındadır ve sen açana kadar kapalıdır; belirlediğin aylık sınırda durur.",
  "connect.grok.soon":
    "Grok, Motorlar sayfasında ücretli bir karttır. Anahtarı oraya gir ve aylık bir sınır belirle: sınıra ulaşılınca bir tur durur, günlük sınır ise bunun onda biridir. Hazır, ama henüz canlı olarak çalıştırılmadı.",
  "connect.glm.line": "Z.ai anahtarı kullan.",
  "connect.glm.s1":
    "Z.ai'nin genel API'sinde bir anahtar oluştur. Coding Plan kullanılmaz.",
  "connect.glm.s2":
    "Anahtarı yapıştır ve Kaydet'e bas. Kaydet aynı zamanda test eder.",
  "connect.glm.note":
    "Burada yalnızca Z.ai'nin ücretsiz flash modelleri kullanılır. Z.ai'nin Coding Plan'ı yalnızca kendi listelediği araçların içinde kullanılabilir; bu yüzden bu sayfa onu hiç sunmaz.",
  "connect.free.name": "Hiçbirim yok: ücretsiz başla",
  "connect.free.line": "Bu bilgisayarda Ollama ya da ücretsiz modeller.",
  "connect.free.note": "Ücretli hiçbir şey kendiliğinden açılmaz.",
  "connect.free.members":
    "Ücretsiz bir bulut modeli hafif asistanlara cevap verir. Bir ekip üyesi onu ancak sen Motorlar sayfasında işaretlersen kullanır.",
  "connect.free.noCards": "Motor hizmeti bu motorları henüz listelemiyor.",
  "connect.free.ollamaOn":
    "Ollama açık. Ekip bu bilgisayardan cevap verebilir.",
  "connect.free.looking": "Bu bilgisayarda Ollama aranıyor…",
  "connect.free.found": "FreeDuet bu bilgisayarda Ollama'yı buldu.",
  "connect.free.useOllama": "Bu bilgisayardaki Ollama'yı kullan",
  "connect.free.noModel":
    "Ollama çalışıyor ama henüz hiç modeli yok. Bir terminalde bir model adıyla ollama pull çalıştır, sonra Tekrar ara'ya bas.",
  "connect.free.missing": "Bu bilgisayarda Ollama bulunamadı.",
  "connect.free.installOllama": "Ollama'yı kur",
  "connect.free.lookAgain": "Tekrar ara",
  "connect.free.openRouter":
    "Ya da OpenRouter'ı aç ve ücretsiz bir anahtar oluştur",
  "connect.look.name": "Önce bir göz at",
  "connect.look.line": "Ekibi iş başında gör. Hiçbir şey gönderilmez.",
  "connect.look.note":
    "Hazır cevaplı bir örnek kipi ayrı bir adım. Henüz bu sayfanın parçası değil.",
  "connect.look.soon": "Önce bir göz at sonra gelecek. Henüz yapılmadı.",
  // D285-connect-end
  // D286-engines-begin
  "engines.page.cardsTitle": "Motorlar",
  "engines.page.on": "Açık",
  "engines.page.off": "Kapalı",
  "engines.page.needsKey": "Anahtar gerekir",
  "engines.page.unavailable": "Kullanılamıyor",
  "engines.page.turnOn": "Aç",
  "engines.page.turnOff": "Kapat",
  "engines.page.details": "Ayrıntılar",
  "engines.page.usageToday": "Bugün {count}",
  "engines.page.noUsage": "Bugün hiçbir şey",
  "engines.page.paidWhy":
    "Ücretli krediler. Şimdilik kapalı: FreeDuet ücretli bir motoru senin belirlediğin aylık sınırda henüz durduramaz, bu yüzden hiçbirini çalıştırmaz.",
  "engines.page.orderTitle": "Her üye için motor sırası",
  "engines.page.orderNote":
    "Sırayı değiştirmek için bir etiketi sürükle, sonra Sırayı kaydet'e bas. Alışılmışın dışındaki bir sıra onayını ister.",
  "engines.page.col.first": "1.",
  "engines.page.col.second": "2.",
  "engines.page.col.third": "3.",
  "engines.page.moreTitle": "Kullanım ve durumlar",
  "connect.chat.title": "Yapay zekânı bağla",
  "connect.chat.body":
    "FreeDuet'in yanıt vermesi için bir yapay zekâya ihtiyacı var. Birini seç: hepsi bir tık uzakta.",
  "connect.chat.choices": "Bir yapay zekâyı bağlama yolları",
  "engines.providers.blurb.xai": "Kendi xAI kredilerinle Grok.",
  "engines.providers.blurb.kimi-api": "Kendi Moonshot kredilerinle Kimi.",
  "engines.providers.blurb.mistral-api":
    "Kendi Mistral kredilerinle Mistral 5.",
  "engines.providers.blurb.openai-api": "Kendi kredilerinle OpenAI API'si.",
  "engines.providers.blurb.zai-paid":
    "Kendi kredilerinle Z.ai'nin ücretli modelleri.",
  "engines.providers.blurb.google-paid":
    "Faturalandırılan bir Google projesinde Gemini.",
  // D287-paid-card
  "engines.paid.spends":
    "Bu kart, {provider} üzerinde kendi paranı harcar. FreeDuet, yazdığın aylık sınıra ulaşınca durur.",
  "engines.paid.key": "API anahtarı",
  "engines.paid.keyKept":
    "Bir anahtar kayıtlı. Yalnızca değiştirmek istersen yenisini yapıştır.",
  "engines.paid.cap": "Aylık sınır ({currency})",
  "engines.paid.capHint":
    "Zorunlu, varsayılan değer yok. Tüm ücretli motorlarını birlikte kapsar. FreeDuet ayrıca bunun onda biri kadar günlük bir sınır da tutar. Aynı anda birden çok iş çalışırken limit, çalışan iş başına en fazla bir isteğin maliyeti kadar aşılabilir.",
  "engines.paid.model": "Model",
  "engines.paid.modelChoose": "Bir model seç",
  "engines.paid.prices":
    "Fiyatlar, sağlayıcının kendi sayfasından {date} tarihinde okundu. Fiyatı olmayan model hiç çalıştırılmaz.",
  "engines.paid.members": "Kullanabilecek üyeler",
  "engines.paid.membersNone":
    "Kimse işaretli değil. Yalnızca hafif asistanlar kullanır, ücretsiz motorlardan sonra.",
  "engines.paid.save": "Kaydet ve dene",
  "engines.paid.saved": "Kaydedildi. Bir sonraki mesajdan itibaren geçerli.",
  "engines.paid.summary":
    "Sınır: ayda {month} {currency} ve günde {day} {currency}, tüm ücretli motorların birlikte.",
  "engines.paid.spent": "Harcanan: bu ay {month}, bugün {today}.",
  "engines.paid.heldDaily":
    "Bugünlük durdu: günlük sınıra ulaşıldı. {until} tarihinden itibaren yeniden çalışır.",
  "engines.paid.heldMonthly":
    "Bu aylık durdu: aylık sınıra ulaşıldı. {until} tarihinden itibaren yeniden çalışır.",
  "engines.paid.heldUnknown":
    "Durdu: FreeDuet bir turun neye mal olduğunu bilemiyor, bu yüzden sınırını koruyamaz. Ay değişince yeniden çalışır.",
  "engines.paid.switchedOff": "Kapatıldı. Artık çalışamaz.",
  "engines.paid.change": "Sınırı veya modeli değiştir",
  "engines.page.noPriceWhy":
    "Ücretli krediler. Kapalı: FreeDuet bu sağlayıcının fiyat sayfasını okuyamadı, bu yüzden bir turun maliyetini sayamaz ve çalıştırmaz.",
  "engines.providers.users.noPrice":
    "FreeDuet bu sağlayıcının fiyatlarını bulana kadar kapalı.",
  "engines.providers.refusal.cap_first":
    "Önce aylık bir sınır yaz. Varsayılan değer yok ve hiçbir şey kaydedilmedi.",
  "engines.providers.refusal.cap_shape":
    "Aylık sınır, en çok iki ondalık basamaklı ve 0'dan büyük bir sayı olmalı. Hiçbir şey kaydedilmedi.",
  "engines.providers.refusal.model_no_price":
    "FreeDuet'in bu model için bir fiyatı yok, bu yüzden maliyetini sayamaz. Listeden bir model seç. Hiçbir şey kaydedilmedi.",
  "engines.providers.refusal.paid_not_ready":
    "FreeDuet bu motoru sınırın içinde tutamadı, bu yüzden kaydetmedi. Hiçbir şey değişmedi.",
  "engines.providers.refusal.no_price":
    "FreeDuet bu sağlayıcının fiyat sayfasını okuyamadı, bu yüzden çalıştırmıyor. Hiçbir şey değişmedi.",
  "engines.providers.refusal.paid_card":
    "Bu kart paranı harcar: Kaydet düğmesini aylık bir sınırla kullan. Hiçbir şey değişmedi.",
  // D287-review
  "engines.paid.shared":
    "Ücretli motorlarınız TEK bir aylık limiti paylaşır. Şu an geçerli: ayda {cap} {currency}.",
  "engines.paid.replace":
    "{old} {currency} olan ortak limiti {new} {currency} ile değiştir.",
  "engines.paid.clear": "Neden durduğunu okudum: yeniden başlat",
  "engines.paid.cleared":
    "Yeniden başlatıldı. Maliyetini bildirmeyen turlar sayılmaz: sağlayıcının kendi kullanım sayfasına bakın.",
  "engines.providers.refusal.cap_replace":
    "Ücretli motorlarınız tek bir aylık limiti paylaşır ve bu kayıt onu değiştirir. Değiştirmek için kutuyu işaretleyin. Hiçbir şey kaydedilmedi.",
  // D379: ayarlar sayfasındaki Sürüm bölümü.
  "updates.title": "Sürüm",
  "updates.lead":
    "FreeDuet yeni bir sürümü yalnızca düğmeye bastığınızda arar. Hiçbir şeyi güncellemez.",
  "updates.check": "Güncellemeleri denetle",
  "updates.checking": "Denetleniyor…",
  "updates.same": "En yeni sürümü kullanıyorsunuz ({version}).",
  "updates.newer": "Daha yeni bir sürüm çıktı: {latest} (sizde {current} var).",
  "updates.unknown":
    "En yeni sürüm {latest}. Bu kopya hangi sürüm olduğunu söylemiyor.",
  "updates.command":
    "Güncellemek için bu komutu kopyalayın ve FreeDuet'in çalıştığı bilgisayarda bir terminalde çalıştırın. Önce FreeDuet'i kendiliğinden yeniden başlatan her şeyi durdurun.",
  "updates.failed": "Denetleme çalışmadı. Yeniden deneyin.",
  "updates.reason.offline":
    "Bu bilgisayardan GitHub'a ulaşılamıyor. Daha sonra yeniden deneyin.",
  "updates.reason.github_error":
    "GitHub beklendiği gibi yanıt vermedi. Daha sonra yeniden deneyin.",
  "updates.reason.bad_answer":
    "GitHub'ın yanıtı FreeDuet'in tanıdığı bir sürümü göstermiyor. Hiçbir şey değiştirilmedi.",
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
  "preview.open": "Önizlemeyi aç",
  "preview.back": "Sohbete dön",
  "preview.title": "Önizleme: {name}",
  "preview.reload": "Yeniden yükle",
  "preview.width": "Sayfa genişliği",
  "preview.phone": "Telefon (390 px)",
  "preview.notPage":
    "Bu adres yalnızca web sayfalarını (.html) gösterir. Diğer dosyaları sohbetten aç.",
  "preview.notPaired":
    "Bu tarayıcı, FreeDuet'in çalıştığı bilgisayarla eşleştirilmemiş, bu yüzden bu sayfayı gösteremez. Önce eşleştir: nasıl yapılacağı kılavuzda yazıyor.",
  "preview.phoneNotSet":
    "Telefondan erişim ayarlanmamış, bu yüzden telefonun açabileceği bir adres yok. Nasıl ayarlanacağı kılavuzda yazıyor.",
  "preview.phoneScan":
    "Bu önizlemeyi açmak için kodu daha önce eşleştirilmiş bir telefonla okut.",
  "preview.qrLabel": "Bu önizlemenin adresini içeren QR kodu",
  "preview.guide": "Telefon kılavuzunu oku",
  "preview.mark": "Sorun işaretle",
  "preview.markStop": "İşaretlemeyi bitir",
  "preview.markHelp":
    "Yanlış olan yere tıkla. Bu modda tıklama yalnızca seçer ve sayfa baştan başlar.",
  "preview.chosen": "Mesajınla birlikte gidecekler",
  "preview.item.element": "Öğe",
  "preview.item.part": "Sayfadaki adı",
  "preview.item.text": "Metin",
  "preview.item.noText": "Görünür metin yok",
  "preview.item.path": "Sayfadaki yeri",
  "preview.item.box": "Boyut ve konum",
  "preview.boxValue":
    "{frameWidth} × {frameHeight} boyutundaki pencerede {x}, {y} noktasında {width} × {height}",
  "preview.attachedAs":
    "Bu bilgiler ek dosya olarak gider; senden değil, sayfadan geldiği belirtilir.",
  "preview.noPicture":
    "Henüz resim gönderilmiyor. Kendi ekran görüntünü sohbette ekleyebilirsin.",
  "preview.words": "Yanlış olan ne?",
  "preview.send": "{name} adlı üyeye gönder",
  "preview.sending": "Gönderiliyor…",
  "preview.sendError":
    "Gönderilemedi. Yazdıkların burada duruyor: tekrar dene.",
  "preview.notSent":
    "Önizlemeden gönderdiğin mesaj iletilmedi: üye hâlâ meşgul. Yazdıkların, önizleme sayfasında kalır; görmek için bölümü yeniden işaretle.",
  // D414-preview-page-end
  // D435-learning-switch
  "learningSwitch.title": "Hatalardan öğrenme",
  "learningSwitch.off": "Kapalı",
  "learningSwitch.propose": "Yalnızca öneri",
  "learningSwitch.apply": "Kendiliğinden uygula",
  "learningSwitch.offHelp":
    "Üyeler hiçbir şey not etmez ve ders önerilmez. Onayladığın dersler ve beceriler kullanılmaya devam eder; kendiliğinden uygulananlar duraklatılır. Hiçbir yeni beceri önerilmez veya denetlenmez.",
  "learningSwitch.proposeHelp":
    "Aynı tür hata 3 farklı günde yinelenince Iris bir ders önerir. Ders yalnızca sen onaylayınca geçerli olur. Iris notlarınızdan beceriler de önerir; her biri onayınızı bekler.",
  "learningSwitch.applyHelp":
    "3 farklı günde görülen bir hatanın dersi, onayın olmadan geçerli olur; günde en fazla {cap}. Aşağıdan her birini kapatabilirsin. Bu, öğrenilmiş bir beceriyi asla onaylamaz: her biri sizi bekler.",
  "learningSwitch.atTheComputer":
    "Bunu yalnızca FreeDuet'in çalıştığı bilgisayardan değiştirebilirsin.",
  "learningSwitch.cannotApply":
    "“Kendiliğinden uygula” burada kullanılamıyor: bu kurulum seni bir üyenin bilgisayarından ayırt edemiyor.",
  "learningSwitch.dialogTitle": "Dersleri kendiliğinden uygula",
  "learningSwitch.warningAria": "Uyarı",
  "learningSwitch.warning":
    "Hata notlarını bir model yazar, gruplar ve dersi kaleme alır. Bir üyenin okuduğu sayfa, e-posta ya da dosya bunları etkilemiş olabilir.",
  "learningSwitch.warningUnread":
    "Bir ders geçerli olmadan önce onu kimse denetlemez.",
  "learningSwitch.warningAccess":
    "Ders hiçbir izni ve onayı değiştirmez. Yine de üyenin zaten yapabildiği şeylerle ne yaptığını yönlendirebilir; Full access (sormadan hareket etme) açıkken de.",
  "learningSwitch.warningStays":
    "“Kendiliğinden uygula” seçeneğinden çıkar çıkmaz kullanılmaz olurlar; yeniden açarsan tekrar kullanılırlar.",
  "learningSwitch.warningWhere":
    "Yalnızca sen bir üyeyle burada ya da uzaktan sohbet ederken ve o anda devredilen işte kullanılırlar. Grup sohbetlerinde, aktarılan yanıtlarda, üyenin tek başına ya da bir onaydan sonra sürdürdüğü işlerde, rutinlerde, tetikleyicilerde, check-in'lerde ve mesajlaşma uygulamalarında kullanılmazlar.",
  "learningSwitch.warningEveryone":
    "Birden çok kullanıcı varsa herkesin konuşmalarında geçerlidir.",
  "learningSwitch.understood":
    "Derslerin, kimse okumadan geçerli olacağını anlıyorum.",
  "learningSwitch.confirm": "Aç",
  "learningSwitch.appliedTitle": "Kendiliğinden uygulananlar",
  "learningSwitch.seen":
    "Hata {days} farklı günde görüldü. Uygulanma tarihi: {date}.",
  "learningSwitch.switchOff": "Kapat",
  "learningSwitch.switchOffAria": "{code} dersini kapat",
  "learningSwitch.withdrawn":
    "{code} dersi kapatıldı. Onu bekleyen değişiklik ({change}) de geri çekildi: onaylanacak bir şey kalmadı.",
  "learningSwitch.loadError": "Bu ayar okunamadı.",
  "learningSwitch.saveError": "Değişiklik kaydedilemedi.",
  "learningSwitch.paused":
    "Duraklatıldı: burada “Kendiliğinden uygula” seçili değilken kullanılmaz. Yeniden açarsan tekrar kullanılır.",
  "learningSwitch.unreachable":
    "FreeDuet bu ayarı saklayan hizmete ulaşamıyor. FreeDuet'i başlatma betiğiyle (scripts/start.sh, Windows'ta başlatıcı) yeniden başlat, sonra sayfayı yenile.",
  // D435-learning-switch-end
  // D451-learned-skills
  "learnedSkills.title": "Öğrenilen beceriler",
  "learnedSkills.description":
    "Notlarından çıkan beceriler. Sen onaylamadan hiçbiri kullanılmaz.",
  "learnedSkills.empty":
    "Henüz öğrenilmiş beceri yok. Notlarınızdan beşi aynı tür işle ilgili olduğunda Iris bir tane önerir.",
  "learnedSkills.loadError":
    "FreeDuet öğrenilen becerileri yükleyemedi. Sayfayı yenile.",
  "learnedSkills.setting": "Kontrolden geçmeyen bir beceriyi onaylayabileyim",
  "learnedSkills.warningLead":
    "Kontrol hayır dedi, sen yine de evet diyebilirsin.",
  "learnedSkills.warningAria": "Uyarı",
  "learnedSkills.warningWrong":
    "Kontrolden geçmeyen bir beceride notlarının doğrulamadığı ya da tersini söylediği adımlar olabilir.",
  "learnedSkills.warningRead":
    "Onaylamadan önce her adımı ve her alıntıyı oku.",
  "learnedSkills.warningAccess":
    "Yeni araç ya da izin vermez; şu anda sana sorulan şeyler yine sorulur.",
  "learnedSkills.understood": "Anladım",
  "learnedSkills.turnOn": "Aç",
  "learnedSkills.atTheComputer":
    "Bunu yalnızca FreeDuet'in çalıştığı bilgisayardan değiştirebilirsin.",
  "learnedSkills.cannotActivate":
    "Bu kurulum seni bir üyenin bilgisayarından ayıramıyor, bu yüzden burada hiçbir şey etkinleştirilemez.",
  "learnedSkills.needsSetting":
    "Bu beceri kontrolden geçmedi. Onaylamak için önce “Kontrolden geçmeyen bir beceriyi onaylayabileyim” ayarını aç.",
  "learnedSkills.forMember": "{name} için",
  "learnedSkills.forTeam": "Tüm ekip için",
  "learnedSkills.statusWaiting": "Yanıtını bekliyor",
  "learnedSkills.statusWaitingRevision":
    "Açık, yeni bir sürüm de yanıtını bekliyor",
  "learnedSkills.statusOn": "Açık",
  "learnedSkills.statusOff": "Kapalı",
  "learnedSkills.statusClosed": "Onaylanmadı",
  "learnedSkills.oldText": "Onaylı metin",
  "learnedSkills.newText": "Yeni metin",
  "learnedSkills.whenToUse": "Ne zaman kullanılır:",
  "learnedSkills.ifFails": "Bir adım başarısız olursa:",
  "learnedSkills.noQuote":
    "Hiçbir nottan birebir alıntı bu adımı doğrulamıyor.",
  "learnedSkills.evidenceGone": "Kanıt olan not artık yok.",
  "learnedSkills.labelGrounded": "Alıntı adımı doğruluyor",
  "learnedSkills.labelHallucinated": "Alıntı adımı doğrulamıyor",
  "learnedSkills.labelContradicted": "Notlar tersini söylüyor",
  "learnedSkills.checkedBy": "Kontrol eden: {engine}",
  "learnedSkills.share": "Doğrulanan adımlar: {grounded}/{total} (%{percent})",
  "learnedSkills.score": "Puan: {score}",
  "learnedSkills.scores": "Puan: {score}. Önceki: {previous}",
  "learnedSkills.reasonContradicted":
    "Geçmedi: notlar bir adımın tersini söylüyor.",
  "learnedSkills.reasonNotGrounded":
    "Geçmedi: adımların %80'inden azı doğrulandı.",
  "learnedSkills.reasonNoHigherScore":
    "Geçmedi: yeni metnin puanı eskisinden yüksek değil.",
  "learnedSkills.reasonNoAnswer":
    "Kontrol edilmedi: hiçbir model yanıt vermedi.",
  "learnedSkills.reasonBadAnswer":
    "Kontrol edilmedi: modelin yanıtı okunamadı.",
  "learnedSkills.reasonBaseChanged":
    "Kontrol edilmedi: onaylı metin değişti, yeniden kontrol edilmesi gerekiyor.",
  "learnedSkills.use":
    "Onaylanınca bu üyeler, Iris'in senin için onlara verdiği uygun işlerde onu kendileri kullanır. Onlarla bir sohbette / ile de seçebilirsin. Onlara yeni araç ya da izin vermez.",
  "learnedSkills.commandNote": "Öğrenilen beceri: {title}",
  "learnedSkills.checking": "Kontrol ediliyor. Birkaç dakika sürebilir.",
  "learnedSkills.approve": "Onayla",
  "learnedSkills.approveAnyway": "Yine de onayla",
  "learnedSkills.refuse": "Hayır",
  "learnedSkills.recheck": "Yeniden kontrol et",
  "learnedSkills.switchOff": "Kapat",
  "learnedSkills.switchOn": "Aç",
  "learnedSkills.switchOffNote":
    "Kapatmak yeni kullanımı durdurur. / ile seçtiğin bir sohbette üye onu hâlâ okuyup izleyebilir.",
  "learnedSkills.rollback": "Bu sürüme dön",
  "learnedSkills.delete": "Sil",
  "learnedSkills.deleteTitle": "Bu beceri silinsin mi?",
  "learnedSkills.deleteBody":
    "“{title}” tüm sürümleri ve alıntılarıyla silinir. Geri alınamaz. Geriye kalanlar: bu türe ayrılan notlardaki iş türünün adı, Iris'in seninle konuşmasında yazdığı taslak ve alıntıları ile hemen yeniden önermemek için iş türünün bir parmak izi ve tarih. Üyeler onu kullanmayı bırakır. Kullanıldığı bir konuşmada metni yine de bulunabilir. / ile seçtiğin bir sohbette üye onu hâlâ okuyup izleyebilir.",
  "learnedSkills.history": "Diğer sürümler ({count})",
  "learnedSkills.version": "Sürüm {number}",
  "learnedSkills.stateProposed": "Bekliyor",
  "learnedSkills.stateActive": "Onaylandı",
  "learnedSkills.stateSuperseded": "Yerine yenisi geldi",
  "learnedSkills.stateRefused": "Sen reddettin",
  "learnedSkills.stateNotChecked": "Kontrol edilmedi",
  "learnedSkills.stateDidNotPass": "Geçmedi",
  "learnedSkills.stateWithdrawn":
    "Geri çekildi: kullandığı bir not silindi ya da değişti",
  "learnedSkills.errorGone": "Bu beceri artık yok.",
  "learnedSkills.errorChanged": "Bu beceri değişti. Yeniden oku.",
  "learnedSkills.errorStale":
    "Bu sürüm kontrol edildikten sonra onaylı metin değişti. Hiçbir şey etkinleştirilmedi: yeniden kontrol edilmeli.",
  "learnedSkills.errorVerdict":
    "Sen okuduktan sonra bu sürümün kontrolü değişti. Hiçbir şey etkinleştirilmedi: yeniden oku.",
  "learnedSkills.errorTrail":
    "İşlem kaydedilemedi, bu yüzden hiçbir şey değişmedi. Yeniden dene.",
  "learnedSkills.errorSave": "Olmadı. Yeniden dene.",
  // D451-learned-skills-end
  // D506-opening-start
  "opening.label": "Seni bekleyenler",
  "opening.waitingNamed": "Seni bekliyor, {name}",
  "opening.toDecide": "karar bekliyor",
  "opening.first": "İlk istek: {ago}",
  "opening.more": "Tümünü Görevler'de gör ({count})",
  "opening.review": "İncele",
  "opening.reviewNamed": "İncele: {title}",
  "opening.answerButton": "Yanıtla",
  "opening.back": "Geri",
  "opening.toChat": "Konuşmayı aç",
  "opening.setting.title": "Sohbeti açtığında",
  "opening.setting.description":
    "Onayını bekleyen bir şey varsa sohbet onu önce, büyük olarak gösterebilir. Seçim bu tarayıcıda kalır.",
  "opening.setting.lake": "Göl ile",
  "opening.setting.plain": "Sade",
  "opening.setting.off": "Konuşma",
  "opening.answer.title": "E-postalar, ödemeler ve diğer işlemler",
  "opening.answer.reviewHint":
    "Her isteği izin vermeden önce okursun. Yalnızca postanı düzenlemeye hemen izin verilebilir.",
  "opening.answer.directHint":
    "“Bir kez izin ver” ilk ekranda hazırdır, e-posta yanıtları için de. Yeni e-postalar ve her seferinde sorulanlar yine önce açılır. Gönderilen geri alınamaz.",
  "opening.answer.review": "Önce oku",
  "opening.answer.direct": "Hemen izin ver",
  // D506-opening-end
};
