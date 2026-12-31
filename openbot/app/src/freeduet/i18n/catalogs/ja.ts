import type { Catalog } from "../translate";
import type { EN } from "./en";

/*
 * Japanese (D181, stage 2): polite (です・ます) where a sentence needs it, and short labels without a
 * pronoun. The words are the ones the site's Japanese pages use: アシスタント for Bot (their word for
 * the members), メンバー for member, チーム for team, 引き継ぎ for hand-off, ルーティン for routine,
 * エンジン for engine, 承認 for approval. Full access and FreeDuet stay as they are. The approval
 * cards (openbot/shared/approval-text-ja.ts) still say Bot, and this file does not change them.
 * Japanese has one plural form, so `one` and `other` hold the same text: Intl.PluralRules("ja")
 * selects only "other". Not yet checked by a person who reads Japanese.
 */
export const ja: Catalog<typeof EN> = {
  "sign.title": "{product} にログイン",
  "sign.mascot.alt": "Iris、{product}のマスコット",
  "sign.continueWith": "{provider}で続行",
  "sign.opening": "{provider}を開いています…",
  "sign.openError":
    "{provider}のログインを開けませんでした。もう一度お試しください。",
  "sign.ssoRequired":
    "組織の方針により、会社のアカウントでログインする必要があります。",
  "sign.pairLead":
    "このブラウザはまだ{product}とペアリングされていません。{product}が動いているコンピューターで",
  "sign.pairTail":
    "を実行してください。{product}がここで開き、すぐに使えます。",
  "sign.notSetUp":
    "ログインはまだ設定されていません。先に管理者が設定する必要があります。",
  "sign.or": "または",
  "sign.emailPlaceholder": "you@company.com",
  "sign.openingCompany": "開いています…",
  "sign.continueCompany": "会社のアカウントで続行",
  "sign.adminSignIn": "管理者のログイン",
  "sign.noCompany": "このアドレスには会社のログインが設定されていません。",
  "shell.menu": "メニュー",
  "shell.everything": "すべて",
  "shell.everythingLine": "すべてのチャンネルにまたがるチャットの内容",
  "shell.channelsError":
    "チャンネルを読み込めませんでした。ページを再読み込みしてください。",
  "shell.channels": "チャンネル",
  "shell.newChannel": "新しいチャンネル",
  "shell.archived": "アーカイブ済み",
  "shell.archivedChannels": "アーカイブ済みのチャンネル",
  "shell.unarchive": "アーカイブを解除",
  "shell.unarchiveNamed": "{name}のアーカイブを解除",
  "shell.earlier": "以前の会話",
  "shell.newConversation": "新しい会話",
  "shell.newConversationKept":
    "最初のメッセージを送ると、{name}との以前の会話はアーカイブ済みに移ります。開いて読むことは、今でもできます。{name}が覚えていることは、すべてそのまま残ります。何も削除されません。",
  "shell.newConversationWorking":
    "{name}は以前の会話で、まだ作業中です。作業はその会話の中で終わります。キャンセルされるものはありません。ここで最初のメッセージを送ると、その会話はアーカイブ済みに移ります。",
  "shell.manage": "管理",
  "shell.signOut": "ログアウト",
  "nav.bots": "アシスタント",
  "nav.connections": "接続",
  "nav.capabilities": "機能",
  "nav.routines": "ルーティン",
  "nav.approvalRules": "承認ルール",
  "nav.admin": "管理",
  "nav.dashboard": "ダッシュボード",
  "nav.settings": "設定",
  "tab.main": "メイン",
  "tab.chat": "チャット",
  "tab.tasks": "タスク",
  "tab.make": "作成",
  "tab.waiting": "{tab}、{badge}件待機中",
  "header.chat": "{product}のチャット",
  "header.settings": "あなたの設定",
  "header.back": "戻る",
  "header.more": "その他",
  "composer.ask": "何でも聞いてください",
  "composer.message": "メッセージ",
  "composer.queue": "メッセージをキューに入れる",
  "composer.send": "メッセージを送信",
  "composer.stop": "アシスタントを停止",
  "composer.showCall": "音声通話を表示",
  "composer.startCall": "音声通話を開始",
  "composer.callBot": "このアシスタントと通話",
  "composer.callUnsupported":
    "音声通話には、マイクと安全な（HTTPS）接続が必要です",
  "composer.speak": "音声でメッセージを入力",
  "composer.dictateTitle": "やることを、すべて話してください",
  "composer.attach": "ファイルを添付",
  "composer.moreUnavailable": "メッセージのその他の操作は使えません",
  "composer.messageNamed": "{name}へのメッセージ",
  "chat.botsError":
    "アシスタントを読み込めませんでした。ページを再読み込みしてください。",
  "chat.noBots": "まだアシスタントがいません。",
  "chat.conversationError":
    "会話を読み込めませんでした。ページを再読み込みしてください。",
  "chat.stillStarting":
    "会話をまだ開始しています。少し待ってから、もう一度お試しください。",
  "chat.startError": "会話を開始できませんでした。もう一度お試しください。",
  "attention.questions": {
    one: "{count}件の質問",
    other: "{count}件の質問",
  },
  "attention.approvals": {
    one: "{count}件の承認待ち",
    other: "{count}件の承認待ち",
  },
  "attention.handoffs": {
    one: "{count}件の止まった引き継ぎ",
    other: "{count}件の止まった引き継ぎ",
  },
  "attention.unread": {
    one: "{count}件の未読の会話",
    other: "{count}件の未読の会話",
  },
  "attention.needYou": {
    one: "あなたの対応が必要なことが{count}件あります",
    other: "あなたの対応が必要なことが{count}件あります",
  },
  "attention.open": "{summary}。アシスタントを開いて対応してください。",
  "attention.unreadMessages": "未読のメッセージ",
  "bots.new": "新しいアシスタント",
  "bots.purpose":
    "あなたのアシスタントと、あなたと共有されたアシスタントです。それぞれが何をしていて、あなたに何が必要かを確認できます。",
  "bots.loadError":
    "アシスタントを読み込めませんでした。ページを再読み込みしてください。",
  "bots.needsYou": "対応が必要",
  "bots.pinned": "ピン留め",
  "bots.yours": "あなたのアシスタント",
  "bots.shared": "共有されたアシスタント",
  "bots.allPinned": "あなたのアシスタントは、すべて上にピン留めされています。",
  "bots.allNeedYou":
    "あなたのアシスタントは、すべて「対応が必要」の下にあります。",
  "bots.none":
    "まだアシスタントがいません。「新しいアシスタント」から作成できます。",
  "bots.nobodyShared": "まだ、アシスタントを共有してくれた人はいません。",
  "bots.hide": "非表示にする",
  "bots.show": "表示する",
  "bots.hidden": "非表示",
  "bots.hiddenDescription": {
    one: "非表示にしたアシスタントが{count}人います。変わるのは一覧だけです。",
    other:
      "非表示にしたアシスタントが{count}人います。変わるのは一覧だけです。",
  },
  "bots.paused": "一時停止中",
  "bots.message": "メッセージ",
  "bots.wroteIn": {
    one: "{name}が、まだ読んでいない会話{count}件に書き込みました。",
    other: "{name}が、まだ読んでいない会話{count}件に書き込みました。",
  },
  "bots.readNewest": "最新を読む",
  "bots.resuming": "再開しています…",
  "bots.pausedResume": "一時停止中。再開",
  "botPage.purpose":
    "このアシスタントがあなたのために何をしているか、どのように設定されているか。",
  "botPage.fallbackTitle": "アシスタント",
  "botPage.openError":
    "このアシスタントを開けませんでした。あなたと共有されていない可能性があります。",
  "profile.forYou": "あなたのため",
  "profile.settingsError":
    "このアシスタントの設定を読み込めませんでした。ページを再読み込みしてください。",
  "profile.active": "稼働中",
  "profile.pausedDescription":
    "一時停止中です。オンに戻すまで、あなたのために何も動きません。",
  "profile.activeDescription":
    "ルーティン、担当業務、引き継ぎ、フォローアップを、あなたのために実行します。",
  "profile.notifications": "通知",
  "profile.notifyDescription":
    "{level}。サイドバーのバッジは、いつも表示されます。",
  "profile.notify.all": "すべて",
  "profile.notify.needsInput": "対応が必要なときだけ",
  "profile.notify.none": "なし（バッジのみ）",
  "profile.browserNotifications": "ブラウザーの通知",
  "profile.browserOff":
    "このブラウザーではオフです。オンにすると、アシスタントに対応が必要なときに知らせます。",
  "profile.turnOn": "オンにする",
  "profile.startConversation": "会話を始めてください。",
  "stalled.what": "{name}は完了しませんでした：{task}",
  "stalled.why": "理由：{reason}。",
  "stalled.retryError":
    "もう一度試せませんでした。すでに実行中の可能性があります。",
  "stalled.dismissError":
    "閉じられませんでした。すでに実行中の可能性があります。",
  "stalled.dismissing": "閉じています…",
  "stalled.dismissed": "閉じました",
  "stalled.dismiss": "閉じる",
  "stalled.retrying": "もう一度試しています…",
  "stalled.queued": "再びキューに入りました",
  "stalled.retry": "もう一度試す",
  "stalled.open": "会話を開く",
  "dash.title": "ダッシュボード",
  "dash.notAvailable": "まだ利用できません",
  "dash.tokensNotCounted": "今日はまだ、集計されたやり取りがありません。",
  "dash.countsUnavailable": "トークン数は、今は確認できません。",
  "dash.enginesLink": "エンジンを管理",
  "dash.teamLink": "すべてのメンバー",
  "dash.waitingForYou": "あなたの対応待ち",
  "dash.available": "利用可能",
  "dash.loading": "チームを読み込んでいます…",
  "dash.nothingWaits": "あなたの対応待ちはありません。",
  "dash.thingsWait": {
    one: "あなたの対応待ちが{count}件あります。",
    other: "あなたの対応待ちが{count}件あります。",
  },
  "dash.partialCount": "{turns}回の試行のうち{reported}回が数を報告しました",
  "dash.inputPlusOutput": "入力と出力の合計（各エンジンの報告どおり）",
  "dash.nothingSaved": "今日はまだ、無料のエンジンを通ったものはありません",
  "dash.firstFor": {
    one: "{count}人のメンバーで初めて",
    other: "{count}人のメンバーで初めて",
  },
  "dash.members": {
    one: "{count}人のメンバー",
    other: "{count}人のメンバー",
  },
  "dash.indicators": "指標",
  "dash.tokensToday": "今日のトークン",
  "dash.savedToday": "今日、無料のエンジンで節約できた分",
  "dash.waitingSub": "質問、承認、止まった引き継ぎ",
  "dash.nextRoutine": "次のルーティン",
  "dash.noRoutine": "予定されているルーティンはありません。",
  "dash.team": "チーム",
  "dash.engines": "エンジン",
  "dash.noEngine": "まだエンジンが設定されていません。",
  "dash.perMemberAria": "メンバーごとのトークン",
  "dash.perMember": "メンバーごとのトークン（今日）",
  "dash.foot":
    "数は、各エンジンが報告した値を、UTCの日単位で集計したものです。最近の活動のログと、プランの上限のゲージは、まだ利用できません。",
  "voice.heardNothing":
    "何も聞き取れませんでした。マイクをタップしてもう一度試すか、入力してください。",
  "voice.tapWhenDone": "話し終えたら、マイクをタップしてください",
  "voice.discard": "破棄",
  "voice.start": "音声入力を開始",
  "voice.stopAndSend": "音声入力を止めて送信",
  "voice.typeInstead": "代わりに入力する",
  "voice.retry": "やり直す",
  "voice.recordAgain": "もう一度録音",
  "voice.writing": "話した内容を書き起こしています…",
  "voice.listeningStop": "聞いています…話が途切れたら止まります",
  "voice.listening": "聞いています。そのまま話し始めてください。",
  "voice.permission": "マイクの許可を待っています…",
  "voice.widget.unavailable": "通話を利用できません",
  "voice.widget.connecting": "接続しています…",
  "voice.widget.speaking": "{name}が話しています",
  "voice.widget.working": "リクエストに対応しています",
  "voice.widget.muted": "マイクがミュートされています",
  "voice.widget.listening": "お話を聞いています",
  "voice.widget.ready": "いつでもどうぞ",
  "voice.widget.label": "{name}との音声通話",
  "voice.widget.duration": "通話時間",
  "voice.widget.expand": "音声通話を展開",
  "voice.widget.expandTitle": "通話を展開",
  "voice.widget.end": "音声通話を終了",
  "voice.widget.endTitle": "通話を終了",
  "voice.widget.returnChat": "チャットに戻る",
  "voice.widget.returnChatTitle": "チャットに戻る · 通話は続行",
  "voice.widget.settings": "通話の設定",
  "voice.widget.captions": "リアルタイム字幕を表示",
  "voice.widget.captionsEmpty":
    "準備ができたらお話しください。この通話は、この会話の一部です。",
  "voice.widget.you": "あなた",
  "voice.widget.youMuted": "あなた · マイクはミュート中",
  "voice.widget.youNamed": "{name}（あなた）",
  "voice.widget.mute": "マイクをミュートする",
  "voice.widget.unmute": "マイクのミュートを解除する",
  "voice.widget.muteTitle":
    "マイクをミュートする · アシスタントの声は聞こえます",
  "voice.session.slow":
    "通話の接続に時間がかかりすぎました。マイクの権限を確認して、もう一度お試しください。",
  "voice.session.timeLimit":
    "この通話は15分の上限に達しました。新しい通話を始められます。",
  "voice.session.muteFailed":
    "マイクの状態を変更できませんでした。もう一度発信してください。",
  "voice.session.lost": "音声接続が切れました。",
  "voice.session.startFailed": "音声通話を開始できませんでした。",
  "voice.session.transcriptLimit":
    "この通話は文字起こしの上限に達しました。続けるには新しい通話を始めてください。",
  "voice.session.responseFailed":
    "音声サービスが応答を完了できませんでした。もう一度発信してください。",
  "voice.session.serviceError":
    "音声サービスがエラーを報告しました。通話を終了して、もう一度お試しください。",
  "voice.webrtc.unsupported":
    "このブラウザはWebRTC音声通話に対応していません。",
  "voice.webrtc.playback":
    "音声の再生がブロックされました。ブラウザで音を許可してから、もう一度発信してください。",
  "voice.webrtc.lost":
    "音声接続が切れました。チャットは引き続き使えます。もう一度発信すると再接続できます。",
  "voice.webrtc.micGone":
    "マイクの接続が切れました。確認してから、もう一度発信してください。",
  "voice.webrtc.channelFailed":
    "音声接続に失敗しました。もう一度発信してください。",
  "voice.webrtc.ended": "音声通話が終了しました。もう一度発信できます。",
  "voice.webrtc.unreadable":
    "音声サービスが読み取れないイベントを返しました。もう一度発信してください。",
  "voice.webrtc.connectFailed":
    "音声通話に接続できませんでした。もう一度お試しください。",
  "voice.webrtc.invalid":
    "音声サービスが無効な接続を返しました。もう一度お試しください。",
  "voice.webrtc.notConnected": "音声通話はもう接続されていません。",
  "voice.websocket.audio":
    "このブラウザは通話の音声を開始できませんでした。音を許可して、もう一度お試しください。",
  "voice.websocket.config": "音声接続の設定が無効です。",
  "voice.websocket.address": "対応していない音声サービスのアドレスです。",
  "voice.websocket.startFailed": "音声通話を開始できませんでした。",
  "voice.websocket.connect":
    "Grok Voiceに接続できませんでした。接続を確認して、もう一度お試しください。",
  "voice.websocket.closed":
    "音声接続が閉じられました。チャットは引き続き使えます。",
  "voice.websocket.notConnected": "音声通話はもう接続されていません。",
  "voice.websocket.invalid":
    "音声サービスが無効な音声または制御を送ってきました。もう一度発信してください。",
  "voice.websocket.slow":
    "接続が遅すぎて、リアルタイムの音声を扱えません。もう一度発信してください。",
  "voice.websocket.micGone":
    "マイクの接続が切れました。確認してから、もう一度発信してください。",
  "voice.connection.unsupported":
    "音声通話には、対応しているブラウザと、HTTPSまたはlocalhostが必要です。",
  "voice.connection.unavailable":
    "音声通話を利用できません。デプロイの音声設定を確認してください。",
  "voice.connection.transport":
    "このデプロイは、対応していない音声接続を使っています。",
  "dictation.controls.dictate": "メッセージを音声入力",
  "dictation.controls.cancel": "音声入力をキャンセル",
  "dictation.controls.transcribing": "文字起こししています…",
  "dictation.controls.listening": "聞いています",
  "dictation.controls.duration": "録音時間",
  "dictation.controls.stop": "停止して文字起こし",
  "dictation.controls.stopTitle": "停止して下書きに追加",
  "dictation.controls.send": "文字起こしして送信",
  "dictation.recording.secure":
    "マイクは安全なページでしか使えません。FreeDuetが動いているコンピューター（localhost）で開くか、運用している人にhttpsの背後に置くよう依頼してください。",
  "dictation.recording.noRecorder":
    "このブラウザは音声を録音できません。最新のChrome、Edge、FirefoxまたはSafariをお試しください。",
  "dictation.recording.noFormat":
    "このブラウザは、対応している音声形式で録音できません。",
  "dictation.recording.tooLarge":
    "録音が大きすぎます。もっと短いメッセージをお試しください。",
  "dictation.recording.stopped":
    "マイクの録音が止まりました。もう一度お試しください。",
  "dictation.recording.interrupted":
    "録音が中断されました。もう一度お試しください。",
  "dictation.recording.empty":
    "録音が空か、対応していない形式です。もう一度録音してください。",
  "dictation.recording.noSpeech":
    "音声が検出されませんでした。もう一度録音してみてください。",
  "dictation.recording.failed":
    "文字起こしに失敗しました。もう一度お試しください。",
  "dictation.session.denied":
    "マイクへのアクセスが拒否されました。ブラウザで許可して、もう一度お試しください。",
  "dictation.session.startFailed":
    "録音を開始できませんでした。マイクを確認して、もう一度お試しください。",
  "dictation.session.finishFailed":
    "録音を完了できませんでした。もう一度録音してください。",
  "dictation.session.transcribeFailed":
    "文字起こしに失敗しました。もう一度お試しください。",
  "home.bots": "チームを確認して、アシスタントごとに管理します。",
  "home.capabilities": "スキルと記憶。",
  "home.connectionsLabel": "アカウント、アプリ、メールのルール",
  "home.connections": "アカウント、アプリ、メールのどれかを接続します。",
  "home.setupLabel": "セットアップの確認リスト",
  "home.setup": "設定済みのものと、残りを確認します。",
  "home.approvalsLabel": "承認ルールとFull access",
  "home.approvals": "アシスタントが、あなたに確認せずにできること。",
  "home.passwordsLabel": "パスワード",
  "home.passwords": "チームが使ってよいパスワードです。",
  "home.routines": "自動で繰り返される作業と、週の表示です。",
  "home.notifications": "更新のお知らせが届く場所です。",
  "home.admin": "コンピューター、認証情報、制限、人、監査ログ。",
  "home.engines":
    "アシスタントごとに、どのエンジンが、どの順番で答えるか、今日どれだけ使ったか。順番を変えるまで、あなたのサブスクリプションが最初です。",
  "home.safety": "安全性",
  "home.jobs": "仕事",
  "home.system": "システム",
  "settings.description":
    "チーム、接続したアカウント、個人の設定を管理します。",
  "settings.sections": "設定のセクション",
  "settings.workspace": "ワークスペース",
  "settings.preferences": "環境設定",
  "settings.devices": "デバイスと情報",
  "settings.appearance": "外観",
  "settings.matchPhone": "スマートフォンに合わせる",
  "settings.light": "ライト",
  "settings.dark": "ダーク",
  "settings.voice": "音声",
  "settings.shortcuts": "キーボードショートカット",
  "language.section": "言語",
  "language.title": "アプリの言語",
  "language.description":
    "メニューとボタンの言語です。チームは、チャットで設定した言語であなたに書きます。",
  "language.auto": "自動（ブラウザー）",
  "settings.descriptionPlain":
    "{product}の見た目と動作を、あなた向けに整えます。",
  "wide.yourTeam": "あなたのチーム",
  "wide.team": "チーム",
  "wide.stateWaiting": "あなたの対応待ち",
  "wide.stateWorking": "作業中",
  "wide.memberLabel": "{name}、{line}",
  "chat.continue.button": "続ける",
  "chat.continue.buttonChecked": "確認してから続ける",
  "chat.continue.warning":
    "一部の操作はすでに実行されている可能性があります。続ける前に確認してください。",
  "chat.continue.noResult": "結果なし",
  "chat.continue.handoff": "同僚に依頼",
  "chat.continue.otherAction": "その他の操作",
  "chat.continue.message":
    "止まったところから続けてください。すでに書いた内容は繰り返さないでください。",
  "chat.continue.messageChecked":
    "止まったところから続けてください。まず、すでに何が行われたかを確認してください。実行された可能性がある操作は繰り返さないでください。分からない場合は私に聞いてください。",
  "chat.continue.notSent":
    "何も送信されていません。ページを再読み込みして会話を確認してください。",
  "chat.loadingConversation": "この会話を読み込んでいます",
  "chat.readAloud": "読み上げる",
  "chat.stopReading": "読み上げを止める",
  "chat.listen": "聞く",
  "chat.stopListening": "聞くのをやめる",
  "chat.thinking": "考え中",
  "chat.step.thinking": "考えています",
  "chat.step.stillWorking": "まだ作業中です",
  "chat.step.takingLonger": "いつもより時間がかかっています",
  "chat.step.searchEmail": "メールを検索しています",
  "chat.step.readEmail": "メールを読んでいます",
  "chat.step.calendar": "カレンダーを確認しています",
  "chat.step.searchWeb": "ウェブを検索しています",
  "chat.step.readWeb": "ウェブページを読んでいます",
  "chat.step.browser": "ブラウザで作業しています",
  "chat.step.sendEmail": "メールを送信しています",
  "chat.step.startTask": "タスクを開始しています",
  "chat.step.memory": "メモリを確認しています",
  "chat.step.working": "作業中です",
  "chat.queued": "キュー待ち",
  "chat.removeQueued": "キュー待ちのメッセージを削除：{what}",
  "chat.remove": "削除",
  "chat.routineRan": "ルーティンが実行されました。",
  "chat.firstDayYes": "そのとおりです",
  "chat.firstDayNo": "何か違います",
  "chat.tryingAgain": "もう一度試しています。",
  "chat.responsibilityRan": "担当業務が実行されました。",
  "chat.trigger": "きっかけ：",
  "chat.details": "詳細",
  "chat.via": "{source}経由",
  "chat.untitledFile": "無題のファイル",
  "chat.attachment": "添付ファイル",
  "chat.attachmentLower": "添付ファイル",
  "chat.attachmentNamed": "添付ファイル：{name}",
  "chat.unavailableNamed": "{name}は利用できません。",
  "chat.unavailable": "この添付ファイルは利用できません。",
  "chat.openNamed": "{name}を開く",
  "chat.close": "閉じる",
  "chat.generatedInterface": "このアシスタントが作成した画面",
  "chat.usedBrowser": "ブラウザーを使用",
  "chat.hostAndMore": "{host}ほか{amount}件",
  "chat.searchedWeb": "ウェブ検索",
  "chat.readPages": {
    one: "{amount}ページの読み取り",
    other: "{amount}ページの読み取り",
  },
  "chat.browsedPages": {
    one: "{amount}ページの閲覧",
    other: "{amount}ページの閲覧",
  },
  "chat.usedBrowserPhrase": "ブラウザーの利用",
  "chat.usedNamed": "{name}の利用",
  "chat.usedConnectors": {
    one: "{amount}件のコネクターの利用",
    other: "{amount}件のコネクターの利用",
  },
  "chat.usedTools": {
    one: "{amount}件のツールの利用",
    other: "{amount}件のツールの利用",
  },
  "chat.andJoin": "{head}と{last}",
  "chat.inProgress": "進行中",
  "chat.waitingForYou": "あなたの対応待ち",
  "chat.notCompleted": "完了していません",
  "chat.blocked": "ブロック中",
  "chat.didntWork": "うまくいきませんでした",
  "chat.couldntFinishStep": "このステップを完了できませんでした。",
  "chat.issues": {
    one: "{amount}件の問題",
    other: "{amount}件の問題",
  },
  "settings.addRepository": "リポジトリを追加",
  "settings.approvals": "承認",
  "settings.appsSharedBots": "共有されたアシスタントに使わせるアプリ",
  "settings.backToApp": "アプリに戻る",
  "settings.cancel": "キャンセル",
  "settings.cannotMakeCode":
    "コードは、コンピューターとペアリングされたブラウザーで作成します。このブラウザーでは作成できません。",
  "settings.cantLink":
    "{provider}のアカウントはまだ連携できません。先に管理者が設定する必要があります。",
  "settings.changesDescription":
    "アシスタントがチャットから変更した設定です。「元に戻す」を押すと、7日間は古い値に戻せます。ただし、その設定が変更後の値のままである場合に限ります。",
  "settings.changesEmpty": "チャットでの変更は、まだありません。",
  "settings.changesLoading": "変更を読み込んでいます…",
  "settings.changesTitle": "チャットでの変更",
  "settings.charactersOf": "{used}/{limit}文字",
  "settings.checkLinkError":
    "このアカウントを連携できるかどうかを確認できませんでした：{error}",
  "settings.code": "コード",
  "settings.codeExpires":
    "このコードは一度だけ使えて、10分で期限切れになります。",
  "settings.codeRanOut":
    "そのコードは期限切れです。新しいコードを作成してください。",
  "settings.componentsGallery": "コンポーネントのギャラリー",
  "settings.computer": "コンピューター",
  "settings.connect": "接続",
  "settings.connectEvents": "イベントを接続",
  "settings.connectNamed": "{name}に接続",
  "settings.copied": "コピーしました",
  "settings.copy": "コピー",
  "settings.copyFailed":
    "コピーできませんでした。コードを選択して、手動でコピーしてください。",
  "settings.deliveriesEmpty": "まだ配信はありません。",
  "settings.deliveriesTitle": "最近の配信",
  "settings.deploymentOwn": "導入先の既定値",
  "settings.devicesDescription":
    "スマートフォンの{product}アプリにログインし、通知をオンにすると、ここに追加されます。",
  "settings.devicesEmpty": "まだデバイスはありません。",
  "settings.devicesTitle": "あなたのデバイス",
  "settings.disconnect": "切断",
  "settings.disconnectError": "{name}を切断できませんでした：{error}",
  "settings.disconnectNamed": "{name}を切断",
  "settings.done": "完了",
  "settings.emphasisBot": "アシスタント名",
  "settings.emphasisConversation": "会話のタイトル",
  "settings.emphasisDescription": "サイドバーで目立たせる行を選びます。",
  "settings.emphasisPreview": "メッセージ一覧のプレビュー",
  "settings.emphasisTitle": "メッセージ一覧の強調",
  "settings.general": "一般",
  "settings.githubConnectError": "GitHubに接続できませんでした：{error}",
  "settings.githubLinkFailed":
    "GitHubアカウントを連携できませんでした。もう一度お試しください。",
  "settings.githubLinked": "GitHubアカウントが連携されています。",
  "settings.githubTaken":
    "そのGitHubアカウントは、{product}で別の人と連携されています。別のアカウントでGitHubにログインしてから、もう一度お試しいただくか、管理者にご相談ください。",
  "settings.kindDecision": "判断",
  "settings.kindDecisionDescription": "アシスタントが動く前に必要な承認です。",
  "settings.kindProgress": "進捗",
  "settings.kindProgressDescription":
    "あなたが見ていなかった作業からの返信と結果です。",
  "settings.kindQuestion": "質問",
  "settings.kindQuestionDescription":
    "アシスタントがあなたに尋ね、回答を待っていることです。",
  "settings.languageChanged":
    "チーム向けのあなたの言語が、{from}から{to}に変わりました。",
  "settings.lastSeen": "最終利用：{when}",
  "settings.levelAll": "すべて",
  "settings.levelNeedsInput": "対応が必要なときだけ",
  "settings.linkBroughtCode":
    "リンクからコードが届きました。このブラウザーに名前を付けて、「ペアリング」を押してください。",
  "settings.linkSlack": "Slackアカウントを連携",
  "settings.linked": "連携済み",
  "settings.loadAccountError": "アカウントを読み込めませんでした：{error}",
  "settings.loading": "読み込んでいます…",
  "settings.localAddress":
    "このアドレスは、このコンピューターでのみ使えます。スマートフォンには、外部からFreeDuetにアクセスするためのアドレスが必要です。そのアドレスをスマートフォンで開き、設定でコードを入力してください。",
  "settings.madeWhen": "作成：{when}",
  "settings.makeCode": "コードを作成",
  "settings.memberAdded": "{member}がチームに追加されました。",
  "settings.name": "名前",
  "settings.nameChanged":
    "{bot}：あなたがつけた名前が、{from}から{to}に変わりました。",
  "settings.nameOwn": "アシスタント自身の名前",
  "settings.needsReconnect": "再接続が必要",
  "settings.needsReconnectHandle": "再接続が必要 · @{handle}",
  "settings.noItalianVoice":
    "このコンピューターには、イタリア語の音声がありません。そのため、ここでは返信を読み上げられません。",
  "settings.notLinked": "未連携",
  "settings.notSetUp": "未設定",
  "settings.notifyChanged": "{bot}：通知が{from}から{to}に変わりました。",
  "settings.pairThisDescription":
    "FreeDuetが動いているコンピューターで「設定」を開き、「スマートフォンや別のブラウザーをペアリング」の下にある「コードを作成」を押してから、表示されたリンクを開くか、ここにコードを入力してください。",
  "settings.pairThisTitle": "このブラウザーをペアリング",
  "settings.pairedDescription":
    "ペアリングされたスマートフォンや別のブラウザーは、このブラウザーと同じように動きます。取り消すと、次のリクエストで接続が切れ、ログアウトされます。",
  "settings.pairedDone":
    "このブラウザーは、コンピューターとペアリングされています。",
  "settings.pairedTitle": "スマートフォンや別のブラウザーをペアリング",
  "settings.phone": "スマートフォン",
  "settings.phoneOrBrowser": "スマートフォンまたは別のブラウザー",
  "settings.qrLabel": "ペアリング用のリンクを含むQRコード",
  "settings.readAloudDescription":
    "アシスタントの返信ごとに「読み上げ」ボタンを追加します。読み上げには、このコンピューターの音声だけを使い、どこにも送信しません。",
  "settings.readAloudTitle": "返信を読み上げる",
  "settings.privacy": "プライバシー",
  "settings.maskingTitle": "クラウドのエンジンにキーと個人データを見せない",
  "settings.maskingDescription":
    "リクエストがクラウドのエンジンに届く前に、キー、パスワード、メールアドレス、カード番号をプレースホルダーに置き換え、返信では元に戻します。ご自身のプランの Claude Code も対象です。FreeDuet は Claude Code に渡すテキストとツールの結果の中でこれらを隠し、表示や実行の前に元に戻します。対象外：画像、ツールの一覧、FreeDuet が認識できない形式の秘密情報。キー不要、またはこのコンピューター／家庭内ネットワークで動く無料エンジンはそのままです。",
  "settings.maskingSaveError": "この設定を保存できませんでした。",
  "settings.planCapSection": "Claudeプラン",
  "settings.planCapTitle":
    "プランの週の使用量がこの割合に達したらClaude Codeを使わない",
  "settings.planCapDescription":
    "プランの週の使用量がこの割合に達すると、FreeDuetは週の終わりまであなたのプランでのClaude Codeの利用をやめ、メンバーはそれぞれのチェーンの次のエンジンに切り替わります。プランが報告する割合はログイン全体で1つだけで、あなた自身の作業も含まれます。FreeDuetにはそれ以外は見えず、プランは上限をトークン数では報告しません。これはどのチェーンにも有料エンジンを加えません。有料エンジンは、あなた自身が自分の上限付きで有効にした場合だけ動きます。初期設定ではオフです。メンバーのやり取りだけが対象で、小さな補助呼び出しは対象外です。",
  "settings.planCapOff": "オフ",
  "settings.planCapUse":
    "今週のプラン使用量：{percent}。週は{time}に終わります。",
  "settings.planCapHeld": "{time}までFreeDuetでは停止中です。",
  "settings.planCapNoReading":
    "今週はまだ読み取り値がありません。Claude Codeでの次のやり取りの後に表示されます。",
  "settings.planCapSaveError": "この設定を保存できませんでした。",
  "settings.planCapNotInForce":
    "上限は現在有効ではありません。FreeDuetがエンジンルーターを起動できませんでした。",
  // D337: step titles of Dax's tools, and the note that Italian is read by Google.
  "tool.title.market_snapshot": "市場スナップショット",
  "tool.title.paper_order": "模擬注文",
  "tool.title.paper_portfolio": "模擬ポートフォリオ",
  // D337: the own tools' step words (lib/plugins/tool-name.ts), read by the step line and the pill.
  "tool.own.show_app_access.running": "アプリを確認しています",
  "tool.own.show_app_access.done": "アプリを確認しました",
  "tool.own.morning_brief.running": "メールと予定を読んでいます",
  "tool.own.morning_brief.done": "メールと予定を読みました",
  "tool.own.add_tasks.running": "タスクに追加しています",
  "tool.own.add_tasks.done": "タスクに追加しました",
  "tool.own.make_page.running": "まとめています",
  "tool.own.make_page.done": "まとめました",
  "tool.own.offer_task.running": "タスクを追加しています",
  "tool.own.offer_task.done": "タスクを追加しました",
  "tool.own.start_task.running": "タスクを開始しています",
  "tool.own.start_task.done": "タスクを開始しました",
  "tool.own.recall_personal_memory.running": "メモリを確認しています",
  "tool.own.recall_personal_memory.done": "メモリを確認しました",
  "tool.own.engines_overview.running": "エンジンのページを読んでいます",
  "tool.own.engines_overview.done": "エンジンのページを読みました",
  "tool.own.sort_notes.running": "メモを整理中",
  "tool.own.sort_notes.done": "メモを整理しました",
  "tool.own.propose_skill.running": "スキルを下書き中",
  "tool.own.propose_skill.done": "スキルを下書きしました",
  "tool.own.remember_personal_fact.running": "メモリに保存しています",
  "tool.own.remember_personal_fact.done": "メモリに保存しました",
  "tool.personal.searchEmail.running": "メールを検索しています",
  "tool.personal.searchEmail.done": "メールを検索しました",
  "tool.personal.searchEmail.plain": "メールを検索",
  "tool.research.search": "ウェブを検索",
  "tool.research.fetch": "ウェブページを読む",
  "engines.name.localModels": "ローカルモデル",
  "shell.activity.handoffDelegated": "{name}に依頼",
  "shell.activity.handoffAsked": "{name}からの依頼",
  "tool.personal.readEmail.running": "メールを読んでいます",
  "tool.personal.readEmail.done": "メールを読みました",
  "tool.personal.readEmail.plain": "メールを読む",
  "tool.personal.calendar.running": "カレンダーを確認しています",
  "tool.personal.calendar.done": "カレンダーを確認しました",
  "tool.personal.calendar.plain": "カレンダーを確認",
  "tool.personal.sendEmail.running": "メールを送信しています",
  "tool.personal.sendEmail.done": "メールを送信しました",
  "tool.personal.sendEmail.plain": "メールを送信",
  "tool.personal.sendEmail.waiting":
    "メールの送信について、あなたの承認を待っています",
  "settings.localVoiceTitle": "Sofia のローカル音声",
  "settings.localVoiceIntro":
    "Sofia の返信は、このコンピューターで作られた固定の声で読み上げられます。聞くには、上の読み上げをオンにしてください。",
  "settings.localVoiceConfirmCheck":
    "ライセンスの通知を読み、ダウンロード（{size}）を確認します。",
  "settings.localVoiceConfirmButton": "確認してダウンロード",
  "settings.localVoiceCheckFirst":
    "先にチェックボックスをオンにしてください。そうするとボタンが有効になります。",
  "settings.localVoiceDownloading": "音声をダウンロード中：{percent}%",
  "settings.localVoicePreparing":
    "音声を準備しています。1～2分かかることがあります。",
  "settings.localVoiceReady":
    "準備完了。Sofia はローカル音声で返信を読み上げます。",
  "settings.localVoiceUnreachable":
    "このコンピューターの音声サービスが応答しません。",
  "settings.localVoiceError": "音声を起動できませんでした：{error}",
  "settings.readAloudCloudItalian":
    "イタリア語は Google（Gemini）が読み上げます。",
  "settings.rename": "名前を変更",
  "settings.repositories": "リポジトリ",
  "settings.repositoriesDescription":
    "ここでリポジトリを追加し、下のアドレスと同じシークレットを使って、GitHubでWebhookを追加してください。そうすると、そのイベント（issues.opened など）で担当業務を開始できます。",
  "settings.repositoriesEmpty":
    "まだリポジトリはありません。「リポジトリを追加」から追加してください。",
  "settings.repository": "リポジトリ",
  "settings.reset": "リセット",
  "settings.resetDescription":
    "すべての回答を忘れて、共有されたアシスタントがそれぞれ改めて尋ねるようにします。",
  "settings.resetDone":
    "リセットしました。共有されたアシスタントが、それぞれ改めて尋ねます。",
  "settings.revoke": "取り消す",
  "settings.routingDescription":
    "離れているときに、各種の更新がどこに届くかを設定します。Web版の{product}では、常にすべてが表示されます。",
  "settings.routingError":
    "更新の届き先を読み込めませんでした。ページを再読み込みしてください。",
  "settings.routingTitle": "更新の届き先",
  "settings.runsOut":
    "あなたとしてログインしているスマートフォンで、このQRコードを読み取るか、リンクを開いてください。または、「設定」を開いてコードを入力してください。コードは一度だけ使え、{time}で期限切れになります。",
  "settings.sameSecret":
    "GitHubでWebhookを追加するときは、同じシークレットを使ってください。",
  "settings.sampleBot": "汎用アシスタント",
  "settings.sampleTitle": "来週の計画",
  "settings.save": "保存",
  "settings.saved": "保存しました",
  "settings.saving": "保存しています…",
  "settings.setup": "セットアップ",
  "settings.sharedBots": "共有されたアシスタント",
  "settings.sharedBotsDescription":
    "あなたと共有されたアシスタントは、持ち主のアプリを使います。あなたのアプリは、会話の中で許可したときにだけ使います。",
  "settings.slackCodeError": "Slackのコードを作成できませんでした：{error}",
  "settings.standingDescription":
    "すべての会話で、すべてのアシスタントに適用されます。アシスタントの役割は、何をするかを示します。ここでは、文章のスタイルのように、どう進めてほしいかを書きます。",
  "settings.standingTitle": "常設の指示",
  "settings.switchLabel": "{transport}の{kind}",
  "settings.thisBrowserTag": "（このブラウザー）",
  "settings.toneChanged": "{bot}：口調が{from}から{to}に変わりました。",
  "settings.undo": "元に戻す",
  "settings.undoFailed": "変更を元に戻せませんでした。もう一度お試しください。",
  "settings.undoGone": "もう元に戻せません",
  "settings.undoing": "元に戻しています…",
  "settings.undone": "元に戻しました",
  "settings.webhookSecret": "Webhookのシークレット",
  "settings.yourAccount": "あなたのアカウント",
  "bot.activity.kindRoutine": "ルーティン",
  "bot.activity.kindResponsibility": "担当業務",
  "bot.activity.kindHandoff": "引き継ぎ",
  "bot.activity.kindApproval": "承認",
  "bot.activity.kindQuestion": "質問",
  "bot.activity.kindFollowUp": "フォローアップ",
  "bot.activity.needsYou": "対応が必要",
  "bot.activity.stop": "停止",
  "bot.activity.stopping": "停止しています…",
  "bot.activity.cancelling": "キャンセルしています…",
  "bot.activity.open": "開く",
  "bot.activity.title": "アクティビティ",
  "bot.activity.scheduled": "予定",
  "bot.activity.completed": "完了",
  "bot.activity.emptyInProgress":
    "実行中のものも、あなたの対応待ちのものもありません。",
  "bot.activity.emptyScheduled": "予定されているものはありません。",
  "bot.activity.emptyCompleted": "まだ完了したものはありません。",
  "bot.activity.loadError":
    "このアシスタントのアクティビティを読み込めませんでした。ページを再読み込みしてください。",
  "bot.settings.heading": "このアシスタントの設定",
  "bot.area.responsibilities": "担当業務",
  "bot.area.reaching": "連絡手段",
  "bot.area.memory": "記憶",
  "bot.area.access": "スキルとアクセス",
  "bot.area.sharing": "共有",
  "bot.settings.activeCount": {
    one: "{count}件が有効",
    other: "{count}件が有効",
  },
  "bot.settings.noneActive": "有効なものはありません",
  "bot.settings.ruleCount": {
    one: "{count}件のルール",
    other: "{count}件のルール",
  },
  "bot.settings.noRules": "ルールはありません",
  "bot.settings.routineCount": {
    one: "{count}件のルーティン",
    other: "{count}件のルーティン",
  },
  "bot.settings.noRoutines": "ルーティンはありません",
  "bot.access.skillsDescription":
    "このアシスタントで使うには、スキルをオンにしてください。会話で / と入力すると実行できます。",
  "bot.access.yourSkills": "あなたのスキル",
  "bot.access.skillsError":
    "スキルを読み込めませんでした。ページを再読み込みしてください。",
  "bot.access.noSkills": "まだスキルはありません。",
  "bot.access.writeOne": "作成する",
  "bot.access.title": "利用できるもの",
  "bot.access.grantedDescription":
    "このアシスタントが利用できるアプリとスキル、そして各アプリがあなたにとって使える状態かどうかです。それ以外は利用できません。",
  "bot.access.grantedError":
    "このアシスタントが利用できるものを読み込めませんでした。ページを再読み込みしてください。",
  "bot.access.readyError":
    "各アプリが使える状態かどうかを確認できませんでした。ページを再読み込みしてください。",
  "bot.access.noApps":
    "まだアプリはありません。管理者が追加する必要があります。それまで、このアシスタントはあなたと話すことしかできません。",
  "bot.access.toolsAndMore": "{list}ほか{count}件",
  "bot.access.toolCount": {
    one: "{count}件のツール",
    other: "{count}件のツール",
  },
  "bot.access.skillLabel": "スキル",
  "bot.access.manageNamed": "このアシスタントの{title}を管理",
  "bot.reset.conversations": {
    one: "会話{count}件",
    other: "会話{count}件",
  },
  "bot.reset.memorySources": {
    one: "記憶の情報源{count}件",
    other: "記憶の情報源{count}件",
  },
  "bot.reset.memories": {
    one: "取り込まれた記憶{count}件",
    other: "取り込まれた記憶{count}件",
  },
  "bot.reset.routines": {
    one: "ルーティン{count}件",
    other: "ルーティン{count}件",
  },
  "bot.reset.responsibilities": {
    one: "担当業務{count}件",
    other: "担当業務{count}件",
  },
  "bot.reset.followUps": {
    one: "予定されたフォローアップ{count}件",
    other: "予定されたフォローアップ{count}件",
  },
  "bot.reset.formedMemories": {
    one: "アシスタントが作った記憶{count}件",
    other: "アシスタントが作った記憶{count}件",
  },
  "bot.reset.research": {
    one: "バックグラウンドでの調査{count}件",
    other: "バックグラウンドでの調査{count}件",
  },
  "bot.reset.standing": {
    one: "常設の許可{count}件",
    other: "常設の許可{count}件",
  },
  "bot.reset.title": "{name}をリセットしますか？",
  "bot.reset.description":
    "これにより、{name}があなたとの間に持っているものが削除されます。ほかの人の会話やデータは残ります。この操作は元に戻せません。",
  "bot.reset.planError":
    "リセットで何が削除されるかを確認できませんでした。もう一度お試しください。",
  "bot.reset.done":
    "完了しました。{name}は、あなたとまっさらな状態から始まります。",
  "bot.reset.nothing": "削除できるものはありません。",
  "bot.reset.willDelete": "次のものが削除されます：",
  "bot.reset.sharedKept": {
    one: "{count}件の会話は、ほかの人やアシスタントと共有されているため、残ります。",
    other:
      "{count}件の会話は、ほかの人やアシスタントと共有されているため、残ります。",
  },
  "bot.reset.memoriesKept": "あなたがアシスタントに直接伝えた記憶は残ります。",
  "bot.reset.resetting": "リセットしています…",
  "bot.reset.submit": "削除してリセット",
  "bot.manage.pinnedAssigned":
    "管理者があなたに割り当てました。あなたのアシスタント一覧の一番上に固定されたままになります。",
  "bot.manage.pinnedOn":
    "あなたのアシスタント一覧の一番上にあります。変わるのは一覧だけです。",
  "bot.manage.pinnedOff":
    "あなたのアシスタント一覧の一番上に固定します。変わるのは一覧だけです。",
  "bot.manage.hiddenAssigned":
    "管理者があなたに割り当てました。非表示にはできません。",
  "bot.manage.hiddenOn":
    "あなたのアシスタント一覧の「非表示」の下にあります。変わるのは一覧だけです。",
  "bot.manage.hiddenOff":
    "あなたのアシスタント一覧から外します。変わるのは一覧だけです。",
  "bot.manage.duplicate": "複製",
  "bot.manage.duplicateDescription":
    "自分用のコピーを作成します。会話とキーはコピーされません。",
  "bot.manage.resetDescription":
    "このアシスタントとの会話、あなたについて覚えていること、予定された作業を削除します。先に一覧が表示されます。",
  "bot.manage.delete": "削除",
  "bot.manage.deleteDescription":
    "すべての人から削除します。この操作は元に戻せません。",
  "bot.manage.deleteTitle": "{name}を削除しますか？",
  "bot.manage.deleteConfirm":
    "全員から削除されます。この操作は元に戻せません。",
  "bot.manage.deleting": "削除しています…",
  "bot.setup.title": "タイトル",
  "bot.setup.whatItDoes": "役割",
  "bot.setup.identity": "基本情報",
  "bot.setup.systemOwned": "システム所有",
  "bot.setup.systemOwnedDescription":
    "{product}に付属しています。個人の所有ではありません。",
  "bot.setup.visibility": "公開範囲",
  "bot.setup.visiblePrivate": "あなただけが見られ、会話を始められます。",
  "bot.setup.visiblePublic": "{product}のすべての人が見つけて使えます。",
  "bot.setup.private": "非公開",
  "bot.setup.public": "公開",
  "bot.setup.saveError": "保存できませんでした。もう一度お試しください。",
  "bot.setup.shareRefused":
    "自分のサーバーで動くボットを全員に公開できるのは、管理者だけです。非公開のままにするか、管理者に頼んでください。",
  "bot.setup.checkField": "この項目を確認して、もう一度お試しください。",
  "bot.setup.connection": "接続",
  "bot.setup.builtIn": "内蔵",
  "bot.setup.agentUrl": "エージェントのURL",
  "bot.setup.builtInDescription":
    "{product}の中で動きます。接続するものはありません。",
  "bot.tools.title": "組み込みツール",
  "bot.tools.lead":
    "ここのチェックは組み込みツールを外すことしかできません。このBotに新しいことは許可されず、会話ですでに伝わる内容も変わりません。",
  "bot.tools.memoryRead": "あなたについて覚えた内容を読む",
  "bot.tools.memoryWrite": "あなたについて覚えた内容を変える",
  "bot.tools.followUps": "フォローアップを予定する",
  "bot.tools.askPerson": "あなたに質問する",
  "bot.tools.handOff": "ほかのBotに仕事を引き継ぐ",
  "bot.tools.hostFiles":
    "あなたのフォルダを使い、このパソコンでコマンドを実行する",
  "bot.tools.other": "あなたに渡すページ、タスク、提案、ファイル",
  "bot.tools.error": "一覧を保存できませんでした。もう一度お試しください。",
  "bot.sharing.published": "公開済み",
  "bot.sharing.toWholeTeam": "チーム全体へ",
  "bot.sharing.toPeople": "{who}へ",
  "bot.sharing.groupNamed": "グループ{name}",
  "bot.sharing.teamPrivate":
    "それぞれの人がこのアシスタントと行う会話は、非公開です。",
  "bot.sharing.notVisibleYet":
    "正式な名前と説明が設定されるまで、チームメンバーには表示されません。",
  "bot.sharing.unpublish": "公開を取り消す",
  "bot.sharing.link": "リンク",
  "bot.sharing.linkDescription": "このアシスタントとの非公開の会話を開きます。",
  "bot.sharing.copyLink": "リンクをコピー",
  "bot.sharing.publicNotPublished":
    "チームには公開されていません。このアシスタントは公開設定なので、{product}のすべての人がすでに使えます。",
  "bot.sharing.onlyYouCanUse": "公開されていません。あなただけが使えます。",
  "bot.sharing.notPublished": "公開されていません。",
  "bot.sharing.whoPublishedTo": "公開先",
  "bot.sharing.publish": "公開",
  "bot.sharing.publishNote":
    "公開しても、公開範囲は変わりません。いつでも公開を取り消せます。",
  "bot.sharing.audience": "対象",
  "bot.sharing.notPublishedSummary": "未公開",
  "bot.sharing.theWholeTeam": "チーム全体",
  "bot.sharing.specificPeople": "特定の人またはグループ",
  "bot.sharing.peopleCount": {
    one: "{count}人",
    other: "{count}人",
  },
  "bot.sharing.groupCount": {
    one: "{count}グループ",
    other: "{count}グループ",
  },
  "bot.sharing.assignToGroups": "グループに割り当てる",
  "bot.sharing.assignDescription":
    "このアシスタントを、グループの各メンバーのアシスタント一覧の一番上にピン留めします。チーム全体には * を使います。",
  "bot.sharing.publishedTo": "公開先",
  "bot.sharing.peopleByEmail": "メールアドレスで指定する人",
  "bot.sharing.commaSeparated": "カンマで区切る",
  "bot.sharing.groups": "グループ",
  "bot.sharing.update": "更新",
  "bot.sharing.publishToTeam": "チームに公開",
  "bot.sharing.assignNamed": "{name}をグループに割り当てる",
  "bot.sharing.assignNote":
    "すべてのメンバーのアシスタント一覧の一番上にピン留めされます。",
  "bot.sharing.groupOrStar": "グループ、または *",
  "bot.sharing.wholeTeamPlaceholder": "* でチーム全体を指定",
  "bot.sharing.assign": "割り当てる",
  "bot.sharing.removeNamed": "{name}を削除",
  "bot.sharing.wholeTeam": "チーム全体",
  "bot.sharing.notAssigned": "どのグループにも割り当てられていません。",
  "bot.sharing.assignRow": "グループに割り当てる",
  "bot.page.accessPurpose":
    "このアシスタントが使えるスキル、アプリ、ほかのアシスタントです。",
  "bot.page.approvalsPurpose":
    "このアシスタントが、先にあなたに尋ねずにできること。",
  "bot.page.memoryPurpose":
    "このアシスタントが学習元にするアプリと、バックグラウンドであなたのために行う調査です。",
  "bot.page.memoryPointer":
    "アシスタントがあなたについて覚えていることは、次にあります：",
  "bot.page.reachPurpose":
    "Slack、Microsoft Teams、またはSMSで、このアシスタントとの会話を続けられます。",
  "bot.page.responsibilitiesPurpose":
    "このアシスタントがあなたのために取り組む、継続的な目標です。各実行のきっかけと、見つかったことを確認できます。",
  "bot.page.routinesPurpose":
    "このアシスタントが、予定に沿ってあなたのために行うことです。オフにする、今すぐ実行する、削除するのいずれかができます。",
  "bot.page.setupPurpose":
    "このアシスタントが何者か、誰が見つけられるか、どこで動くか。",
  "bot.page.sharingPurpose":
    "ほかに誰がこのアシスタントを使えるか。それぞれの人がこのアシスタントと行う会話は非公開です。",
  // The Bot sub-pages' contents (D181 stage 2e): memory sources, suggestions, reaching you, responsibilities
  // and routines, the summaries of lib/agents/bot-summaries.ts and the time phrases of lib/relative-time.ts.
  // Shared words reuse their existing keys (`botPage.fallbackTitle` is "Bot"); `bot.choose` is "Choose a Bot".
  "bot.choose": "アシスタントを選択",
  "memory.addSource": "情報源を追加",
  "memory.title": "アプリの情報源",
  "memory.description":
    "接続したアプリのうち、このアシスタントが読み取れるものがここに表示され、さらに追加もできます。ソースは15分ごとに更新されます。その内容が見えるのは、このアシスタントだけです。",
  "memory.empty":
    "まだ情報源はありません。「情報源を追加」から追加してください。",
  "memory.upToDate": "最新の状態",
  "memory.off": "オフ",
  "memory.lastRead": "最終読み取り：{when}",
  "memory.syncNow": "今すぐ同期",
  "memory.readNamed": "{name}を読み取る",
  "memory.addTitle": "情報源を追加",
  "memory.addDescription":
    "{product} はいま読み取り、その後は有効な間、15分ごとに読み取ります。",
  "memory.enterNumber": "{name}の数値を入力してください。",
  "memory.cantShow":
    "この情報源には、{product}が表示できない設定があります。別のものを選んでください。",
  "memory.checkSettings": "情報源の設定を確認してください。",
  "memory.whatToRead": "読み取る内容",
  "memory.chooseWhat": "読み取る内容を選択",
  "memory.sourceName": "情報源の名前",
  "memory.chooseValue": "値を選択",
  "memory.reading": "情報源を読み取っています…",
  "memory.addAndSync": "情報源を追加して同期",
  "suggestions.everyHour": "1時間ごと",
  "suggestions.every4Hours": "4時間ごと",
  "suggestions.twiceDay": "1日2回",
  "suggestions.onceDay": "1日1回",
  "suggestions.everyMinutes": {
    one: "{count}分ごと",
    other: "{count}分ごと",
  },
  "suggestions.yourBot": "あなたのアシスタント",
  "suggestions.title": "次にやることの提案",
  "suggestions.from": "{app}から",
  "suggestions.connectedApp": "接続済みのアプリ",
  "suggestions.openRecord": "レコードを開く",
  "suggestions.startTask": "タスクとして開始",
  "suggestions.empty":
    "いまは提案がありません。バックグラウンドのリサーチがオンのアシスタントが、ここで次のステップを提案します。",
  "suggestions.turnOnResearch": "調査をオンにする",
  "suggestions.researchDescription":
    "このアシスタントでオンにするまでオフです。ただし、管理者が全員に対してオンにしている場合を除きます。オンのときは、すでに読み取れるアプリを4時間ごとに調べ、あなたが確認するための記憶を作り、次のステップを提案します。読み取りしかできません。メッセージの送信、アプリ内の変更、ブラウザやコンピュータの利用はできません。オフにするか削除すると、そのままの状態になります。",
  "suggestions.researchTitle": "バックグラウンドでの調査",
  "suggestions.researchOff": "バックグラウンドのリサーチはオフです。",
  "suggestions.turnOnDialog": "バックグラウンドでの調査をオンにする",
  "suggestions.turnOnDescription":
    "スケジュールに沿って読み取り、提案を自分が参加しているチャンネルに届けます。",
  "suggestions.deliverTo": "提案の届け先",
  "suggestions.chooseChannel": "チャンネルを選択",
  "suggestions.howOften": "頻度",
  "suggestions.focus": "探す内容（任意）",
  "suggestions.off": "オフ",
  "suggestions.researchingNow": "リサーチ中",
  "suggestions.lastRan": "前回の実行：{when}",
  "suggestions.turnOff": "オフにする",
  "reaching.linkSlack": "Slackを連携",
  "reaching.linkTeams": "Microsoft Teamsを連携",
  "reaching.connectPhone": "電話を接続",
  "reaching.sumSlack": "Slackから会話を続けます。",
  "reaching.sumTeams": "Microsoft Teamsから会話を続けます。",
  "reaching.sumSms": "テキストメッセージで会話を続けます。",
  "reaching.codeOnWay": "確認コードを送信中です。入力して完了してください。",
  "reaching.linkReady":
    "連携コードを送信できる状態です。もう一度見るにはここを開いてください。",
  "reaching.smsNotSet":
    "テキストメッセージはまだ設定されていません。先に管理者がオンにする必要があります。",
  "reaching.notSet":
    "まだ設定されていません。先に管理者がSlackとTeamsをオンにする必要があります。",
  "reaching.pointerBefore":
    "あなたのデバイス、最近の配信、更新の種類ごとの届け先は、次にあります：",
  "reaching.connected": "接続済みの届け先",
  "reaching.noDestinations": "接続済みの届け先はありません。",
  "reaching.optedOut":
    "STOPとテキストメッセージを送信しました。再開するにはSTARTを送信してください。",
  "reaching.disconnect": "接続を解除",
  "reaching.channelNote":
    "他の人も読めるSlackまたはTeamsのチャンネルでは、アシスタントはダイレクトメッセージであなたに返信します。",
  "reaching.connectTitle": "会話を接続",
  "reaching.oneAtATime":
    "アカウントや電話番号は、一度に1つの会話とだけ使えます。ここで連携すると、いま連携されている会話から移されます。",
  "reaching.conversation": "会話",
  "reaching.chooseConversation": "会話を選択",
  "reaching.loadMore": "さらに会話を読み込む",
  "reaching.phoneNumber": "電話番号",
  "reaching.sendCode": "確認コードを送信",
  "reaching.verificationCode": "確認コード",
  "reaching.confirmPhone": "電話を確認",
  "reaching.linkExpires": {
    one: "{count}分以内に、このメッセージを{platform}の{product}アプリに送信してください。そのアカウントをこの会話とこのアシスタントに連携します。",
    other:
      "{count}分以内に、このメッセージを{platform}の{product}アプリに送信してください。そのアカウントをこの会話とこのアシスタントに連携します。",
  },
  "responsibilities.new": "新しい担当業務",
  "responsibilities.title": "目標",
  "responsibilities.empty":
    "まだ担当業務はありません。「新しい担当業務」から追加してください。",
  "responsibilities.emptyBot":
    "このアシスタントの担当業務はまだありません。「新しい担当業務」から追加してください。",
  "routines.skippedQuiet": "スキップ: 新しい動きなし {when}",
  "routines.status.skippedQuiet": "スキップ: 新しい動きなし",
  "routines.skipWhenQuiet.label": "新しい動きがなければスキップ",
  "routines.skipWhenQuiet.help":
    "前回の実行以降に新しい動きがなければ、予定された実行を無料でスキップします。メールを読むルーティンには向きません。「今すぐ実行」は常に実行されます。",
  "routines.skipWhenQuiet.aria":
    "{schedule} のルーティンを、新しい動きがなければスキップ",
  "routines.neverRun": "まだ実行されていません",
  "routines.running": "実行中…",
  "routines.missed": "{when}の実行を逃しました",
  "routines.failed": "{when}に失敗しました",
  "routines.skipped": "{when}はスキップされました",
  "routines.ran": "{when}に実行されました",
  "routines.finished": "{when}に終了しました",
  "routines.noRuns": "まだ実行はありません。",
  "routines.runNow": "今すぐ実行",
  "routines.triggered": "きっかけで開始",
  "routines.scheduled": "予定",
  "routines.sweepChecked":
    "{product} が最後に確認したのは {when} です。再開するまで、どれも実行されません。これが続く場合は管理者に相談してください。",
  "routines.sweepNever":
    "{product} はまだルーティンの実行を開始していないため、これらは実行されません。管理者に設定を依頼してください。",
  "routines.notRunning": "ルーティンは実行されていません。",
  "routines.loadError":
    "ルーティンを読み込めませんでした。ページを再読み込みしてください。",
  "routines.emptyBot":
    "このアシスタントのルーティンはまだありません。「平日の9時に、送ってください…」のように頼むと、ここに表示されます。",
  "routines.empty":
    "まだルーティンはありません。アシスタントに「平日の9時に、送ってください…」のように頼むと、ここに表示されます。",
  "routines.enableAria": "{schedule}に予定されたルーティンを有効にする",
  "routines.channelGone": "会話は削除されました",
  "routines.untitledChannel": "無題の会話",
  "routines.due": "期限切れ",
  "routines.next": "次回：{when}",
  "routines.runNowTitle":
    "今すぐ本当に実行します。アシスタントが作業を行い、会話に投稿します。",
  "routines.pausedTurnOn":
    "このルーティンは一時停止中です。先にオンにしてください。",
  "routines.runNowAria": "{schedule}に予定されたルーティンを今すぐ実行",
  "routines.historyAria": "{schedule}に予定されたルーティンの実行履歴",
  "routines.history": "履歴",
  "routines.deleteAria": "{schedule}に予定されたルーティンを削除",
  "routines.deleteTitle": "「{schedule}」を削除しますか？",
  "routines.deleteDescription":
    "このルーティンは完全に停止します。この操作は元に戻せません。",
  "routines.week": "週",
  "routines.list": "一覧",
  "routines.nextRuns": "次の実行",
  "routines.viewAria": "表示",
  "summary.nothingGranted": "許可されたものはありません",
  "summary.skills": {
    one: "スキル{count}件",
    other: "スキル{count}件",
  },
  "summary.apps": {
    one: "アプリ{count}件",
    other: "アプリ{count}件",
  },
  "summary.everyonePublic": "全員（公開）",
  "summary.notShared": "共有なし",
  "summary.specificPeople": "特定の人とグループ",
  "summary.onlyIn": "{product} 内のみ",
  "summary.nothingConnected": "何も接続されていません",
  "summary.sources": {
    one: "情報源{count}件",
    other: "情報源{count}件",
  },
  "summary.researchOn": "バックグラウンドのリサーチはオン",
  "summary.researchOnAfter": "バックグラウンドのリサーチはオン",
  "time.justNow": "たった今",
  "time.minutesAgo": {
    one: "{count}分前",
    other: "{count}分前",
  },
  "time.hoursAgo": {
    one: "{count}時間前",
    other: "{count}時間前",
  },
  "time.yesterday": "昨日",
  "time.daysAgo": {
    one: "{count}日前",
    other: "{count}日前",
  },
  "time.weeksAgo": {
    one: "{count}週間前",
    other: "{count}週間前",
  },
  "time.recently": "最近",
  // Stage 2f (D181): the approval rules, the responsibility dialog, the routine history, Passwords.
  "approvals.behaviour.allow": "確認せずに実行する",
  "approvals.behaviour.preApproved": "事前に承認されていれば実行する",
  "approvals.behaviour.ask": "実行する前に確認する",
  "approvals.behaviour.handOff": "あなたに引き継ぐ",
  "approvals.host.ask": "毎回確認する",
  "approvals.host.allow": "常に許可する",
  "approvals.host.never": "許可しない",
  "approvals.teamRule": "{label}（チームのルール）",
  "approvals.matchOn": "{scope} に対して",
  "approvals.matchFor": "{bot} 向け",
  "approvals.locked": "ロック中",
  "approvals.behaviourFor": "{tool} の動作",
  "approvals.formLead":
    "ツールまたはアプリと、アシスタントがそれを使う前にすることです。",
  "approvals.formHelp":
    "* はすべてに一致します。mcp/gmail/* はGmailのすべてのツールを意味します。対象 *.example.com は、そのサイトのすべてのページを意味します。",
  "approvals.field.tool": "ツールまたはアプリ",
  "approvals.field.effect": "操作の種類",
  "approvals.field.scope": "対象",
  "approvals.field.scopeHint": "*、サイト、フォルダ、アシスタントの名前",
  "approvals.field.bot": "アシスタント",
  "approvals.field.botHint": "* はすべてのアシスタント",
  "approvals.field.behaviour": "動作",
  "approvals.saveRule": "ルールを保存",
  "approvals.addRule": "ルールを追加",
  "approvals.rulesOff":
    "管理者が個人のルールをオフにしました。あなたのルールは保持されますが、適用されません。",
  "approvals.bot.lead":
    "一致するルールのうち、最も厳しいものが優先されます。「確認する」ルールは「許可する」ルールより優先されます。すべてのアシスタント向けのルールは次にあります：",
  "approvals.bot.settingsLink": "設定 → 承認",
  "approvals.bot.title": "ルール",
  "approvals.bot.empty": "このアシスタント向けのルールはありません。",
  "approvals.adminLead":
    "チームの設定と共有アカウントのリクエストは次にあります：",
  "approvals.adminLink": "管理 → 承認",
  "approvals.before.title": "アシスタントが動く前に",
  "approvals.before.askTitle": "変更する前に確認する",
  "approvals.before.askLine":
    "アシスタントによるウェブサイト、接続済みアプリ、ファイルへの変更を、あなたが確認します。",
  "approvals.before.autoTitle": "自動チェック",
  "approvals.before.autoEnforced": "管理者が必須にしています。",
  "approvals.before.autoLine":
    "アシスタントがあなたのアカウントに影響したり情報を共有したりしかねないことをする前に、{product} があなたのリクエストとルールに照らして確認します。判断できない場合は、あなたに確認します。",
  "approvals.before.hostTitle": "あなたのコンピュータ上のコマンド",
  "approvals.before.hostLimited":
    "管理者がこれを「{limit}」までに制限しています。",
  "approvals.before.hostLine":
    "{product} のデスクトップアプリは、それでも実行前にすべてのコマンドをあなたに表示します。",
  "approvals.every.lead":
    "一致するルールのうち、最も厳しいものが優先されます。「確認する」ルールは「許可する」ルールより優先されます。チームのルールはロックされています。パスワードとセキュリティ設定は常にあなたに引き継がれ、支払いも、下でアシスタントのFull accessをオンにしない限り同じです。1つのアシスタントのルールは次にあります：",
  "approvals.every.botPage": "そのアシスタントのページ",
  "approvals.every.title": "すべてのアシスタント向けのルール",
  "approvals.every.empty": "まだルールはありません。",
  "approvals.other.lead":
    "これらは、あなたが開けるどのアシスタントにも一致しません。一致するアシスタントには、引き続き適用されます。不要なものは削除してください。",
  "approvals.other.title": "他のアシスタント向けのルール",
  "approvals.page.description":
    "アシスタントが何かを変更する前に確認するタイミングを選びます。ここのルールはすべてのアシスタントに適用されます。",
  "approvals.admin.description":
    "メンバーのアシスタントが動く前に確認すべきこと、全員向けのルール、共有アカウントの利用リクエストです。",
  "approvals.team.title": "チームの設定",
  "approvals.team.enforce": "全員に自動チェックを必須にする",
  "approvals.team.custom": "メンバーが個人のルールを設定できるようにする",
  "approvals.team.hostTitle": "メンバーのコンピュータ上のコマンド（最大）",
  "approvals.team.hostLine":
    "メンバー自身のより厳しい設定は、引き続き適用されます。",
  "approvals.team.rulesLead":
    "これらはすべてのメンバーのアシスタントに適用されます。メンバーは変更できません。",
  "approvals.team.rulesTitle": "チームのルール",
  "approvals.team.empty": "チームのルールはありません。",
  "approvals.team.addRule": "チームのルールを追加",
  "approvals.shared.title": "共有アカウントのリクエスト",
  "approvals.shared.wants": "{bot} が共有の {account} アカウントを求めています",
  "approvals.shared.why.refusedCall":
    "操作がブロックされました。このアシスタントは、承認された範囲より多くの人に届いています。",
  "approvals.shared.why.publish":
    "所有者が、このアシスタントに連絡できる人の範囲を広げました。",
  "approvals.shared.why.trigger":
    "所有者が、外部からのメッセージで操作できるトリガーを追加しました。",
  "approvals.shared.why.grant": "アプリの操作が与えられました。",
  "approvals.shared.now": "現在：",
  "approvals.shared.notApproved": "未承認",
  "approvals.shared.asked": "リクエスト内容：",
  "approvals.shared.approve": "承認",
  "approvals.shared.decline": "却下",
  "tasks.updated": "{ago}に更新",
  "routines.status.running": "実行中",
  "routines.status.succeeded": "成功",
  "routines.status.failed": "失敗",
  "routines.status.skipped": "スキップ",
  "routines.status.waiting": "あなたの対応待ち",
  "routines.status.missed": "未実行",
  "routines.history.empty":
    "まだ実行はありません。ルーティンが動いたとき、または「今すぐ実行」を押したあとに、ここに実行が表示されます。",
  "routines.history.aBot": "アシスタント",
  "routines.history.latest": {
    one: "最新の{count}件の実行を表示しています。",
    other: "最新の{count}件の実行を表示しています。",
  },
  "routines.history.deleted": "その後削除されたルーティン",
  "routines.history.waitingNote":
    "あなたの承認を待っています。会話を開いて回答してください。",
  "responsibilities.status.completed": "完了",
  "responsibilities.summary.paused": "再開するまで、何も開始しません",
  "responsibilities.summary.trigger": "{kind}のきっかけ",
  "responsibilities.summary.starts": "{starts}に開始",
  "responsibilities.summary.asked": "依頼されたときに実行",
  "responsibilities.source.manual": "手動",
  "responsibilities.source.schedule": "スケジュール",
  "responsibilities.source.connector": "接続済みのアプリ",
  "responsibilities.progress": "進捗",
  "responsibilities.lastResult": "前回の結果",
  "responsibilities.activeOn": "イベントとトリガーで開始します。",
  "responsibilities.activeOff": "一時停止中です。トリガーでは開始しません。",
  "responsibilities.runNowLine":
    "いま、実際に実行します。アシスタントが作業を行い、投稿や操作もできます。",
  "responsibilities.complete": "完了にする",
  "responsibilities.completeLine": "完了にします。以降は何も開始しません。",
  "responsibilities.field.title": "タイトル",
  "responsibilities.field.instruction": "指示",
  "responsibilities.field.criteria": "成功の基準",
  "responsibilities.events": "イベント",
  "responsibilities.saving": "保存しています…",
  "responsibilities.run.queued": "キュー待ち",
  "responsibilities.run.waiting":
    "{kind}を待っています。このアシスタントのページの上部か、会話で回答してください。",
  "responsibilities.runs": "実行",
  "responsibilities.viewRuns": "実行を表示",
  "responsibilities.hideRuns": "実行を隠す",
  "passwords.description":
    "ウェブサイトにアシスタントをログインさせたときに保存したログイン情報です。カードなしで入力するように設定したログイン以外は、使うたびにあなたが確認し、会話には入れられません。パスワードはアシスタントのコンピューターで入力されるため、そのアシスタントに任せてもよいログイン情報だけを保存してください。",
  "passwords.saved": "保存済みのログイン情報",
  "passwords.loadError":
    "パスワードを読み込めませんでした。ページを再読み込みしてください。",
  "passwords.off":
    "管理者が保存済みパスワードをオフにしました。ログイン情報は保持されますが、提示されません。",
  "passwords.empty":
    "保存済みのログイン情報はありません。ウェブサイトにアシスタントをログインさせるときに「パスワードに保存」を選んでください。",
  "passwords.lastUsed": "最終使用 {date}",
  "passwords.neverUsed": "未使用",
  "passwords.deleteAria": "{origin} のログイン情報を削除",
  "passwords.noCard.open": "カードなしで入力",
  "passwords.noCard.title": "このログインをカードなしで入力",
  "passwords.noCard.body":
    "チャットであなたがメッセージを送ったあと、選んだメンバーが {origin} へのサインインを求めると、FreeDuet がこのログインを入力します。あなたは何も押しません。",
  "passwords.noCard.cost":
    "そのメンバーのコンピューターは今リセットされ、すべてのサイトからサインアウトします。オンの間は、コマンドを実行せず、ページの確認や描画もしません。これはメンバーを使う全員に当てはまり、サインインしたままのサイトは全員が使えます。",
  "passwords.noCard.risk":
    "パスワードはメンバーのコンピューター上で、メンバーが選んだページに入力されます。任せてもよいログインにだけオンにしてください。",
  "passwords.noCard.member": "メンバー",
  "passwords.noCard.confirm": "リセットしてオンにする",
  "passwords.noCard.on": "{member} にはカードなしで入力します",
  "passwords.noCard.unfinished":
    "未完了です。やり直すかオフにするまで、{member} はコマンドを実行しません。",
  "passwords.noCard.failed":
    "{member} の前回の試行はサインインできなかったため、もう一度確認します。再試行するには、オフにしてからオンにしてください。",
  "passwords.noCard.retry": "やり直す",
  "passwords.noCard.off": "オフにする",
  "passwords.noCard.offBody":
    "{member} のコンピューターはリセットされ、すべてのサイトからサインアウトします。その後、再びコマンドを実行できます。",
  "passwords.noCard.offConfirm": "リセットしてオフにする",
  "passwords.noCard.orphan":
    "保存したログインは削除されました。{member} はまだコマンドを実行しません。",
  "passwords.noCard.loadError": "カードなし入力の設定を読み込めませんでした。",
  "settings.notificationsPage":
    "あなたが不在のとき、アシスタントの更新がどこに届くかです。各アシスタントがどれだけ送るかは、そのアシスタントのページで設定します。",
  "fullaccess.label.noPayments": "支払いなしのFull access",
  "fullaccess.label.full": "Full access",
  "fullaccess.off": "オフ",
  "fullaccess.description":
    "初期設定では安全です。アシスタントは、送信、支払い、署名、予約、削除の前に確認します。アシスタントごとに、確認なしでこれらを行うよう選べます。",
  "fullaccess.offTerm": "オフ：",
  "fullaccess.offText":
    "アシスタントは、送信、支払い、署名、予約、削除の前に確認します。",
  "fullaccess.noPaymentsTerm": "支払いなしのFull access：",
  "fullaccess.noPaymentsText":
    "確認なしで送信、署名、予約、削除を行います。支払いと購入は引き続きあなたに確認します。",
  "fullaccess.fullTerm": "Full access：",
  "fullaccess.fullText":
    "支払いと購入も確認なしで行います。支出の上限ができるまで、金額に上限はありません（v0.4で予定）。",
  "fullaccess.askTitle": "{name}に{label}を付与しますか？",
  "fullaccess.give": "{label}を付与",
  "fullaccess.full.p1":
    "{name}は、事前にあなたに確認せずに、送信、支払い、署名、予約、削除を行います。メールやウェブページなど、読み取った内容に基づいて動くことがあるため、そのことを任せられると信頼できる場合にのみオンにしてください。",
  "fullaccess.full.p2":
    "支払える金額に上限はありません。支出の上限はまだありません（v0.4で予定）。支払いと購入で引き続きあなたに確認させたい場合は、代わりに「支払いなしのFull access」を選んでください。",
  "fullaccess.full.p3":
    "パスワードとセキュリティ設定は、引き続きあなたの確認が必要です。自動レビュアーが設定されている場合は、レビュアーをオフにしていても、メンバーが自分のコンピューターで実行するすべてのコマンドとスクリプトを、レビュアーが1回ずつ読みます。設定されていない場合、コマンドは読まれません。これは、あなた自身のチャットでの依頼に適用され、ルーティンやチェックインには適用されません。いつでもオフにでき、すぐに止まります。",
  "fullaccess.noPayments.p1":
    "{name}は、事前にあなたに確認せずに、送信、署名、予約、削除を行います。支払いと購入は引き続きあなたに確認します。メールやウェブページなど、読み取った内容に基づいて動くことがあるため、そのことを任せられると信頼できる場合にのみオンにしてください。",
  "fullaccess.noPayments.p2":
    "アプリは組み込みのチェックで支払いを見分けます。そのため、支払いに触れているだけのメッセージでも確認することがあり、通常と違う書き方の支払いは見逃される可能性があります。パスワードとセキュリティ設定は、引き続きあなたの確認が必要です。自動レビュアーが設定されている場合は、レビュアーをオフにしていても、パスワード、セキュリティ設定、またはこの方法で行う支払いのためにメンバーが自分のコンピューターで実行するすべてのコマンドとスクリプトを、レビュアーが1回ずつ読みます。設定されていない場合、コマンドは読まれません。これは、あなた自身のチャットでの依頼に適用され、ルーティンやチェックインには適用されません。いつでもオフにでき、すぐに止まります。",
  "fullaccess.noBots": "アシスタントはまだいません。",
  "fullaccess.legend": "{name}のアクセス",
  "fullaccess.radioAria": "{name}の{label}",
  "fullaccess.summary.off": "送信、支払い、署名、予約、削除の前に確認します。",
  "fullaccess.summary.noPayments":
    "確認なしで動きます。ただし支払いと購入は引き続きあなたに確認します。{since}から。",
  "fullaccess.summary.full":
    "支払いを含め、確認なしで動き、金額に上限はありません。{since}から。",
  "fullaccess.doneTitle": "確認なしで行ったこと",
  "fullaccess.doneDescription":
    "Full accessのアシスタントが、あなたに確認せずに行ったことです。新しい順に表示します。",
  "fullaccess.nothingYet": "まだありません。",
  "fullaccess.all.title": "自動モード",
  "fullaccess.all.description":
    "1人ずつではなく、すべてのメンバーに Full access（確認なしで動く設定）をまとめて設定します。設定されるのは、下にある各メンバーの選択だけです。その設定はあなただけのものです。後から、どのメンバーの設定も変更できます。",
  "fullaccess.all.open": "すべてのメンバーに設定",
  "fullaccess.all.dialogDescription":
    "1人のメンバーの場合と同じ3つの選択肢です。パスワードとセキュリティ設定は、引き続きあなたの確認が必要です。適用されるのは、あなた自身のチャットでの依頼だけです。",
  "fullaccess.all.off": "オフ",
  "fullaccess.all.noPayments": "支払いなしの自動モード",
  "fullaccess.all.full": "完全自動",
  "fullaccess.all.offText":
    "すべてのメンバーは、送信、支払い、署名、予約、削除の前に、毎回確認します。",
  "fullaccess.all.noPayments.p1":
    "すべてのメンバーは、事前に確認せず、送信、署名、予約、削除を行います。支払いと購入は引き続きあなたに確認します。メンバーは、メールやウェブページなど、読んだ内容をもとに動くことがあります。そのため、すべてのメンバーを信頼できる場合にだけ、この設定を選んでください。",
  "fullaccess.all.full.p1":
    "すべてのメンバーは、事前に確認せず、送信、支払い、署名、予約、削除を行います。メンバーは、メールやウェブページなど、読んだ内容をもとに動くことがあります。そのため、すべてのメンバーにそれを任せられると信頼できる場合にだけ、この設定を選んでください。",
  "fullaccess.all.fullWarning": "警告：すべてのメンバーを完全自動にします",
  "fullaccess.all.understood":
    "内容を理解しました。支払いを含め、すべてのメンバーに確認なしで動いてもらいます。",
  "fullaccess.all.later":
    "後から追加するメンバーは、あなたが設定するまで、この設定がオフの状態で始まります。",
  "fullaccess.all.apply": "適用：{label}",
  "approvals.audience.owner": "所有者のみ",
  "approvals.audience.team": "全員",
  "approvals.audience.outside": "、および外部からの入力",
  "approvals.audience.nobody": "指定なし",
  "approvals.audience.groups": {
    one: "グループ：{names}",
    other: "グループ：{names}",
  },
  "approvals.audience.people": { one: "{count}人", other: "{count}人" },
  "approvals.audience.join": "{a}と{b}",
  "approvals.card.waiting": "あなたの OK を待っています",
  "approvals.card.waitingAria": "承認を待っています",
  "approvals.card.needsYou": "あなたの判断が必要です：{title}",
  "approvals.card.handedToYou": "あなたに引き継がれました：{reason}",
  "approvals.card.refuse": "拒否",
  "approvals.card.allowOnce": "今回だけ許可",
  "approvals.card.alwaysAllow": "常に許可",
  "approvals.card.dontDoIt": "実行しない",
  "approvals.card.iDidIt": "自分で対応しました",
  "approvals.card.details": "詳細",
  "approvals.card.showLess": "折りたたむ",
  "approvals.card.showAll": "{count} 文字すべて表示",
  "approvals.card.receipt.allowOnce": "あなたが今回だけ許可",
  "approvals.card.receipt.allowAlways": "常に許可済み",
  "approvals.card.receipt.deny": "あなたが拒否",
  "approvals.card.receipt.handled": "自分で対応済み",
  "approvals.card.outcome.sent": "送信済み",
  "approvals.card.outcome.done": "完了",
  "approvals.card.outcome.didntWork": "うまくいきませんでした",
  "approvals.card.outcome.refused": "拒否済み",
  "approvals.card.outcome.allowed": "許可済み",
  "approvals.view.field.to": "宛先",
  "approvals.view.field.cc": "CC",
  "approvals.view.field.bcc": "BCC",
  "approvals.view.field.subject": "件名",
  "approvals.view.field.rule": "ルール",
  "approvals.view.field.happens": "何が起きるか",
  "approvals.view.field.add": "追加",
  "approvals.view.field.remove": "削除",
  "approvals.view.field.messages": "メッセージ",
  "approvals.view.field.notFound": "見つからない",
  "approvals.view.unknownSender": "不明な送信者",
  "approvals.view.noSubject": "（件名なし）",
  "approvals.view.tool.writeFile": "ファイルを書き込む",
  "approvals.view.tool.readFile": "ファイルを読む",
  "approvals.view.tool.listFiles": "ファイル一覧",
  "approvals.view.tool.downloadFile": "ファイルをダウンロード",
  "approvals.view.tool.runCommand": "コマンドを実行",
  "approvals.view.tool.createRoutine": "ルーティンを作成",
  "approvals.view.tool.updateRoutine": "ルーティンを変更",
  "approvals.view.tool.deleteRoutine": "ルーティンを削除",
  "approvals.view.tool.createTrigger": "トリガーを作成",
  "approvals.view.app.routines": "ルーティン",
  "approvals.view.cron.daily": "毎日 {time}",
  "approvals.view.cron.weekly": "毎週{day} {time}",
  "approvals.view.cron.weekdays": "月曜から金曜 {time}",
  "approvals.view.routine.instruction": "指示",
  "approvals.view.routine.schedule": "スケジュール",
  "approvals.view.routine.timezone": "タイムゾーン",
  "approvals.view.routine.timezoneUtcDefault": "UTC(タイムゾーン指定なし)",
  "approvals.view.routine.channel": "チャンネル",
  "approvals.view.routine.enabled": "オン",
  "approvals.view.routine.skipWhenQuiet": "新しい動きがなければスキップ",
  "approvals.view.routine.kind": "種類",
  "approvals.view.routine.listens": "対象",
  "approvals.view.routine.field": "フィールド",
  "approvals.view.routine.equals": "一致する値",
  "approvals.view.routine.repository": "リポジトリ",
  "approvals.view.routine.senders": "送信者",
  "approvals.view.routine.team": "チーム",
  "approvals.view.routine.mode": "モード",
  "approvals.view.routine.channels": "チャンネル",
  "approvals.view.routine.phrases": "フレーズ",
  "approvals.view.routine.reactions": "リアクション",
  "approvals.view.arg.path": "パス",
  "approvals.view.arg.contents": "内容",
  "approvals.view.arg.url": "URL",
  "approvals.view.arg.query": "クエリ",
  "approvals.view.arg.name": "名前",
  "approvals.view.arg.file": "ファイル",
  "approvals.view.arg.folder": "フォルダ",
  "approvals.view.arg.command": "コマンド",
  "access.req.title": "リクエスト",
  "access.req.loadError":
    "アクセスリクエストを読み込めませんでした。ページを再読み込みしてください。",
  "access.req.descApp":
    "このアプリを求めている人たちです。承認すると、求められたことをすぐに実行します。",
  "access.req.descAll":
    "アプリのオン、アシスタントへの付与、または接続を求めている人たちです。承認すると、求められたことをすぐに実行します。",
  "access.req.aBot": "アシスタント",
  "access.req.theBot": "アシスタント",
  "access.req.somebody": "だれか",
  "access.req.enable": "{bot}の{app}をオンにする",
  "access.req.grantMore": "{bot}に{app}の権限をさらに付与：{list}",
  "access.req.grant": "{bot}に{app}を付与",
  "access.req.connectShared": "共有の{app}アカウントを接続",
  "access.req.asked": "{who}が{when}にリクエストしました{forBot}。",
  "access.req.forBot": "（対象：{bot}）",
  "access.req.approving": "承認しています…",
  "access.req.botPage": "{app}のアシスタントのページ",
  "access.req.toolRead": "{name}（読み取り専用）",
  "access.req.toolWrite": "{name}（変更あり）",
  "access.req.gives":
    "承認すると、{bot}には次のツールだけが付与され、ほかは付与されません：{list}。",
  "access.req.readOnly":
    "承認すると、{bot}には{app}の読み取り専用の操作だけが付与されます。ほかの操作は{page}で選んでください。",
  "access.req.canSend": {
    one: "{names}は、本人に代わって送信できます。",
    other: "{names}は、それぞれ本人に代わって送信できます。",
  },
  "access.req.unreviewed": {
    one: "{names}が{app}で何をするかを示す確認済みの一覧がないため、本人に代わって送信する可能性があります。",
    other:
      "{names}が{app}で何をするかを示す確認済みの一覧がないため、それぞれが本人に代わって送信する可能性があります。",
  },
  "access.req.neverGives": {
    one: "承認では、このようなツールは付与されません。設定で許可してください（{page}）。",
    other:
      "承認では、このようなツールは付与されません。設定で許可してください（{page}）。",
  },
  "access.req.and": "{a}と{b}",
  "passwords.saveTo": "パスワードに保存",
  "passwords.httpsOnly":
    "保存済みのログイン情報はhttpsのアドレスでのみ使われます。httpでは通信の途中でパスワードを読まれる可能性があるためです。",
  "passwords.exampleKey":
    "このインストールはまだ公開されているサンプルキーを使っています。新しいログイン情報は保存されず、データベースのコピーを持つ人は、保存されたパスワードを読める可能性があります。キーを変更するには、FreeDuetを停止し、openbotフォルダーで bun scripts/rekey-vault.ts を実行して手順に従ってください。キーを手で書き換えないでください。保存済みのログイン情報が開けなくなります。",
  "responsibilities.run.waitKind.approval": "あなたの承認",
  "responsibilities.run.waitKind.question": "あなたの回答",
  "responsibilities.run.waitKind.handoff": "あなたの引き継ぎ",
  "responsibilities.run.waitKind.signIn": "あなたのログイン",
  "responsibilities.run.waitKind.other": "あなた",
  "responsibilities.new.description":
    "継続する目標です。アシスタントは、選んだ会話の中でこれに取り組みます。",
  "responsibilities.new.chooseConversation": "会話を選択",
  "responsibilities.new.loadMore": "さらに会話を読み込む",
  "responsibilities.new.titleExample": "顧客向けレポートを最新に保つ",
  "responsibilities.new.criteriaExample":
    "レポートに今四半期のグラフと出典へのリンクが含まれている。",
  "responsibilities.new.eventSource": "イベントの発生元",
  "responsibilities.new.source.none": "依頼されたときに実行",
  "responsibilities.new.githubHelp":
    "イベントは、{link}で接続したリポジトリから届きます。",
  "responsibilities.new.eventType": "イベントの種類",
  "responsibilities.new.creating": "作成しています…",
  "responsibilities.new.create": "担当業務を作成",
  "triggers.kind.email": "メール",
  "triggers.help.webhook":
    "このURLに、Authorizationヘッダー、またはStandard Webhooksの署名ヘッダー付きでJSONをPOSTします。200は受信されたことを示し、実行が終わったことを示すわけではありません。",
  "triggers.help.github":
    "リポジトリのSettings → Webhooksで、payload URLをこのURLに、content typeをapplication/jsonに、secretをこのキーに設定します。",
  "triggers.help.linear":
    "LinearのSettings → API → Webhooksで、URLを設定し、Linearが表示するsigning secretをここに貼り付けます。",
  "triggers.help.sentry":
    "Sentryの内部インテグレーションで、webhook URLを設定し、そのインテグレーションのclient secretをここに貼り付けます。",
  "triggers.help.pagerduty":
    "PagerDutyのIntegrations → Generic Webhooks (v3)で、URLを設定し、作成時に表示されるsecretをここに貼り付けます。",
  "triggers.help.email":
    "このアドレスにメールを送信または転送すると、実行が始まります。",
  "triggers.help.slack":
    "このアシスタントが受け取るSlackのイベントで開始します。トリガーを追加する前に送られたメッセージは無視されます。",
  "triggers.slack.mention": "アシスタントがメンションされたとき",
  "triggers.slack.phrase": "メッセージにフレーズが含まれるとき",
  "triggers.slack.reaction": "リアクションが追加されたとき",
  "triggers.slack.message": "すべてのメッセージ",
  "triggers.f.inChannels": "{channels}で",
  "triggers.f.everyChannel": "アシスタントが参加しているすべてのチャンネルで",
  "triggers.f.mention": "アシスタントがメンションされたとき",
  "triggers.f.anyMessage": "すべてのメッセージで",
  "triggers.f.phrases": "{phrases}を含むメッセージで",
  "triggers.f.or": "、または",
  "triggers.f.reactions": "リアクションで",
  "triggers.f.slack": "{what} {where}（ワークスペース {team}）",
  "triggers.f.events": "イベント {types}",
  "triggers.f.everyEvent": "すべてのイベント",
  "triggers.f.where": "{path} = {equals} のとき",
  "triggers.f.from": "{from}から",
  "triggers.f.fromSenders": "{senders}から（認証済み）",
  "triggers.title": "トリガー",
  "triggers.add": "トリガーを追加",
  "triggers.notActive.paused":
    "この担当業務は一時停止中です。トリガーでは開始しません。",
  "triggers.notActive.completed":
    "この担当業務は完了しています。トリガーでは開始しません。",
  "triggers.none":
    "トリガーはありません。「今すぐ実行」を押したとき、または上のイベントで実行されます。",
  "triggers.removeForGood": "完全に削除",
  "triggers.keep": "残す",
  "triggers.runOnAria": "この{kind}トリガーで実行",
  "triggers.postTo": "POST先",
  "triggers.copyUrl": "URLをコピー",
  "triggers.copyAddress": "アドレスをコピー",
  "triggers.emailOff":
    "{product}ではメールがまだ設定されていないため、このアドレスはメールを受信できません。管理者がオンにする必要があります。",
  "triggers.key": "キー",
  "triggers.copyKey": "キーをコピー",
  "triggers.copyHeader": "ヘッダーをコピー",
  "triggers.showKey": "キーを表示",
  "triggers.replaceKey": "キーを置き換える",
  "triggers.secretSaved": "signing secretを保存しました",
  "triggers.secretWaiting": "signing secretを待っています",
  "triggers.secret": "Signing secret",
  "triggers.pasteNew": "置き換えるには新しいsecretを貼り付けます",
  "triggers.paste": "signing secretを貼り付け",
  "triggers.saveSecret": "secretを保存",
  "triggers.addDescription":
    "{product}の外にある、この担当業務を開始するものです。",
  "triggers.slackTeam": "SlackのチームID",
  "triggers.fireOn": "実行する条件",
  "triggers.phrases": "フレーズ（カンマ区切り）",
  "triggers.reactions": "リアクション（空欄：すべて）",
  "triggers.channelIds":
    "チャンネルID（空欄：アシスタントが参加しているすべて）",
  "triggers.eventTypes": "イベントの種類",
  "triggers.onlyWhen": "次のフィールドが",
  "triggers.equals": "と等しいときのみ",
  "triggers.repository": "リポジトリ（任意）",
  "triggers.senders": "許可する送信者（空欄：なし）",
  "triggers.secretLater": "Signing secret（あとから追加できます）",
  "triggers.adding": "追加しています…",
  "triggers.addKind": "{kind}トリガーを追加",
  "triggers.example.webhook": "deploy.finished（空欄：すべて）",
  "routines.cal.intro":
    "オンになっているルーティンの、今後{days}日間の予定です。時刻はあなたのタイムゾーンです。",
  "routines.cal.none": "ルーティンがまだないため、予定はありません。",
  "routines.cal.noneOn":
    "これらのルーティンはどれもオンになっていないため、実行されません。",
  "routines.cal.nothing": "今後{days}日間の予定はありません。",
  "routines.cal.truncated":
    "この{days}日間の最初の{max}回の実行だけを表示しています。",
  "routines.cal.paused": {
    one: "{count}件のルーティンが一時停止中のため、ここには表示されません。どれかをオンにすると、実行時刻を確認できます。",
    other:
      "{count}件のルーティンが一時停止中のため、ここには表示されません。どれかをオンにすると、実行時刻を確認できます。",
  },
  "routines.week.nothing": "今週の残りの予定はありません。",
  "routines.week.label": "今週",
  "routines.week.today": "今日",
  "routines.week.now": "現在、{time}",
  "routines.week.next": "次：",
  "routines.week.nothingElse": "今週はほかに予定がありません。",
  "routines.week.truncated":
    "今後の日数のうち最初の実行だけを表示しているため、非常に頻繁に動くルーティンはすべての日に表示されないことがあります。",
  "routines.week.historyError":
    "すでに行われた実行を読み込めなかったため、表示されません。",
  "routines.week.note":
    "時刻はあなたのタイムゾーンです。1時間より頻繁に実行されるルーティンは、その日の1つのブロックとして表示されます。",
  "routines.week.summary": "{count}回の実行、約{minutes}分ごと",
  "routines.week.gone": "{label}、会話は削除されました",
  "routines.card.label": "ルーティン",
  "routines.card.cancelled": "ルーティンをキャンセルしました",
  "routines.card.readError": "このルーティンを読み取れませんでした。",
  "routines.card.reading": "このルーティンを読み取っています…",
  "routines.card.gone": "このルーティンはもう存在しません",
  "routines.card.cannotSend":
    "この会話は今、メッセージを受け付けられません。変更内容は下のメッセージ欄に書いてください。",
  "routines.card.confirm": "このルーティンをキャンセルしますか？",
  "routines.card.yes": "はい、キャンセルする",
  "routines.card.no": "いいえ、残す",
  "routines.card.pause": "一時停止",
  "routines.card.resume": "再開",
  "routines.card.edit": "編集",
  "routines.card.whatChange": "何を変えますか？",
  "routines.card.send": "変更を送信",
  "routines.card.writeBelow": "変更内容は下のメッセージ欄に書いてください。",
  "routines.card.close": "閉じる",
  "admin.boundaries.title": "制限",
  "admin.boundaries.descLead":
    "アシスタントが自分のコンピューターでできること、できないこと。すべての操作は実行前に確認されます。拒否された操作は、拒否したルールとともに",
  "admin.boundaries.descAudit": "監査",
  "admin.boundaries.descTail": "に表示されます。",
  "admin.boundaries.whenTitle": "ルールに一致したとき",
  "admin.boundaries.whenDesc":
    "操作を止めるか、記録して通すかを選びます。記録しておくと、ルールが何かを拒否する前に、実際の動きで試せます。",
  "admin.boundaries.modeEnforce": "操作を止める",
  "admin.boundaries.modeRecord": "記録して許可する",
  "admin.boundaries.modeEnforceNote":
    "アシスタントは止められ、どのルールに拒否されたかが伝えられます。",
  "admin.boundaries.modeRecordNote":
    "何も止められません。一致したものは、拒否されたものとして記録されます。",
  "admin.boundaries.neverTitle": "アシスタントが決してしてはいけないこと",
  "admin.boundaries.neverLead":
    "最初に確認されます。一致すると操作は止められ、どのルールに拒否されたかがアシスタントに伝えられます。ルールは CEL で書きます。次の値を確認できます:",
  "admin.boundaries.neverMid1": "、要素、押された",
  "admin.boundaries.neverMid2": "、ファイル、実行された",
  "admin.boundaries.neverMid3": "、そして外部ツール用の",
  "admin.boundaries.neverMid4": "です。",
  "admin.boundaries.neverMid5": "の値は、何が実行を始めたかを示します:",
  "admin.boundaries.neverTail":
    "スケジュールされた実行は所有者として動くため、",
  "admin.boundaries.neverTail2":
    "の値だけではそれは分かりません。評価できないルールは一致として扱われます。入力ミスで操作が通ってしまうことはありません。",
  "admin.boundaries.or": "または",
  "admin.boundaries.noRules":
    "ルールはありません。すべての操作が許可され、記録されます。",
  "admin.boundaries.remove": "削除",
  "admin.boundaries.ruleLabel": "CEL で書いたルール",
  "admin.boundaries.testing": "テスト中…",
  "admin.boundaries.testFirst": "先にテスト",
  "admin.boundaries.addRule": "ルールを追加",
  "admin.boundaries.preset.form": "フォームを決して送信しない",
  "admin.boundaries.preset.formCost":
    "ほかの場所で Enter を押すことも止めます。フォームは、どの入力欄でも Enter で送信されることがあります。メニューや日付欄での選択は対象外です。その変更だけでフォームが送信されることがあります。",
  "admin.boundaries.preset.password": "パスワード欄に決して入力しない",
  "admin.boundaries.preset.passwordCost":
    "ラベルが違うパスワード欄は対象外です。ルールはラベルで一致を判断します。",
  "admin.boundaries.preset.social": "ソーシャルメディアに近づかない",
  "admin.boundaries.preset.socialCost":
    "この2つのホストだけです。ほかの場所からそこへ転送されるリンクは許可されます。",
  "admin.boundaries.otherwiseTitle": "それ以外では次を許可",
  "admin.boundaries.otherwiseDesc":
    "上のリストで捕まえられなかったすべてに適用されます。ここが空のリストなら何も許可されず、すべての操作が拒否されます。",
  "admin.boundaries.allowAll": "true、上で拒否されなかったすべて",
  "admin.boundaries.saved":
    "保存しました。どのアシスタントでも、次の操作から適用されます。",
  "admin.boundaries.footer":
    "変更は、どのアシスタントでも次の操作から適用されます。再起動後も残ります。",
  "admin.boundaries.dry.none":
    "テストに使える、記録済みのコンピューター操作がまだありません。ルールは有効です。アシスタントが動いたあとで、何に一致するか確認できます。",
  "admin.boundaries.dry.zero":
    "記録済みの直近 {scanned} 件の操作でテストしました。このルールでは1件も拒否されません。今後の操作には一致する可能性があります。",
  "admin.boundaries.dry.some":
    "記録済みの直近 {scanned} 件の操作でテストしました。このルールでは {refused} 件が拒否されます。",
  "admin.boundaries.dry.wouldRefuse": "拒否される",
  "admin.boundaries.dry.wouldAllow": "今は許可される",
  "admin.boundaries.dry.on": "「{name}」上で",
  "admin.boundaries.dry.running": "実行中",
  "admin.boundaries.dry.touching": "{file} に触れる",
  "admin.boundaries.dry.first":
    "最初の {shown} 件を表示しています。上の件数は確認したすべてを含みます。",
  "admin.people.title": "ユーザー",
  "admin.people.desc":
    "サインインしたことのあるすべての人です。管理者はこれらの画面を開けます。それ以外の人はアシスタントと話します。",
  "admin.people.whoTitle": "ここにいる人",
  "admin.people.whoDesc":
    "INITIAL_ADMIN_EMAILS にあるアドレスは常に管理者です。ここでは変更できません。",
  "admin.people.stopped": {
    one: "{count} 台のコンピューターを停止しました",
    other: "{count} 台のコンピューターを停止しました",
  },
  "admin.people.stoppedFailed": "。{failed} 台は停止できませんでした",
  "admin.people.disksKept": "。ディスクは保持されます。",
  "admin.people.searchLabel": "ユーザーを検索",
  "admin.people.searchPlaceholder": "名前またはアドレスで検索",
  "admin.people.loadError":
    "ユーザーを読み込めませんでした。ページを再読み込みしてください。",
  "admin.people.noMatch": "「{query}」に一致する人はいません。",
  "admin.people.nobody":
    "まだ誰もサインインしていません。サインインすると、ここに表示されます。",
  "admin.people.lastSignedIn": "最終サインイン {date}",
  "admin.people.neverSignedIn": "サインインなし",
  "admin.people.noProvider": "プロバイダーなし",
  "admin.people.accessRemoved": "アクセス権を削除済み",
  "admin.people.adminByConfig": "設定による管理者",
  "admin.people.stopComputers": "コンピューターを停止",
  "admin.people.restore": "復元",
  "admin.people.remove": "削除",
  "admin.people.adminSwitch": "管理者: {email}",
  "admin.people.loading": "読み込み中…",
  "admin.people.showMore": "もっと見る",
  "admin.boundaries.and": "と",
  "admin.credentials.title": "認証情報",
  "admin.credentials.add": "認証情報を追加",
  "admin.credentials.desc":
    "このデプロイ用のキーとトークンです。{product} は、保存したシークレットを二度と表示しません。",
  "admin.credentials.dialogDesc":
    "このデプロイ用に保存されます。シークレットは二度と表示されません。",
  "admin.credentials.type": "種類",
  "admin.credentials.model": "モデル",
  "admin.credentials.connector": "コネクター",
  "admin.credentials.provider": "プロバイダー",
  "admin.credentials.keyId": "キー ID",
  "admin.credentials.secret": "シークレット",
  "admin.credentials.replaces":
    "このキーには、有効な認証情報がすでにあります。保存すると置き換えられ、古いものは無効になります。",
  "admin.credentials.saveError":
    "認証情報を保存できませんでした。もう一度お試しください。",
  "admin.credentials.cancel": "キャンセル",
  "admin.credentials.saving": "保存中…",
  "admin.credentials.save": "認証情報を保存",
  "admin.credentials.savedTitle": "保存済みの認証情報",
  "admin.credentials.loadError":
    "認証情報を読み込めませんでした。ページを再読み込みしてください。",
  "admin.credentials.empty":
    "認証情報はまだありません。「認証情報を追加」で追加してください。",
  "admin.credentials.revoked": "無効化済み",
  "admin.credentials.active": "有効",
  "admin.credentials.revoke": "無効化",
  "admin.idp.title": "ID プロバイダー",
  "admin.idp.add": "プロバイダーを追加",
  "admin.idp.desc":
    "お使いの会社独自の SAML または OpenID Connect プロバイダーです。ユーザーはメールアドレスでサインインし、そのドメインでプロバイダーが決まります。",
  "admin.idp.registeredTitle": "登録済み",
  "admin.idp.registeredDesc":
    "Google、Microsoft、Okta は環境設定で指定します。ここには表示されません。",
  "admin.idp.loadError":
    "ID プロバイダーを読み込めませんでした。ページを再読み込みしてください。",
  "admin.idp.empty":
    "ID プロバイダーはまだありません。ID チームから受け取ったメタデータで追加してください。",
  "admin.idp.remove": "削除",
  "admin.idp.dialogTitle": "ID プロバイダーを追加",
  "admin.idp.name": "名前",
  "admin.idp.domain": "メールのドメイン",
  "admin.idp.domainNote":
    "このドメインのアドレスを持つ人は全員、ここでサインインします。複数ある場合はカンマで区切ります。",
  "admin.idp.issuer": "発行者",
  "admin.idp.signOnUrl": "サインオン URL",
  "admin.idp.metadata": "メタデータ XML",
  "admin.idp.metadataNote":
    "ID チームから受け取ったファイルです。署名用の証明書が含まれています。",
  "admin.idp.clientId": "クライアント ID",
  "admin.idp.clientSecret": "クライアントシークレット",
  "admin.idp.cancel": "キャンセル",
  "admin.idp.adding": "追加中…",
  "admin.idp.addShort": "追加",
  "admin.audit.decision.bot.declined": "アシスタントが断りました",
  "admin.audit.decision.agent.stream_stalled":
    "アシスタントが応答しなくなりました",
  "admin.audit.decision.computer.policy_loaded": "起動時の制限",
  "admin.audit.decision.computer.isolation_loaded": "起動時の隔離",
  "admin.audit.decision.computer.control_taken": "人が操作を引き継ぎました",
  "admin.audit.decision.computer.control_released":
    "操作がアシスタントに戻りました",
  "admin.audit.decision.computer.help_requested":
    "アシスタントが助けを求めました",
  "admin.audit.decision.computer.secret_requested":
    "アシスタントがシークレットを求めました",
  "admin.audit.decision.computer.secret_supplied":
    "人がシークレットを渡しました",
  "admin.audit.decision.computer.reset": "コンピューターをリセットしました",
  "admin.audit.decision.computer.updated": "コンピューターを更新しました",
  "admin.audit.decision.computer.stopped": "人が停止を押しました",
  "admin.audit.decision.component.granted": "このアシスタントに付与しました",
  "admin.audit.decision.component.revoked":
    "このアシスタントから取り上げました",
  "admin.audit.decision.component.published":
    "公開しました。すべてのアシスタントが使えます",
  "admin.audit.decision.component.unpublished":
    "公開を取り下げました。どのアシスタントも使えません",
  "admin.audit.decision.component.draft_saved":
    "下書きを保存しました。まだ公開されていません",
  "admin.audit.decision.component.refused": "拒否しました",
  "admin.audit.decision.component.function_granted": "これを読み取れます",
  "admin.audit.decision.component.function_revoked":
    "これを読み取れなくなりました",
  "admin.audit.decision.component.function_called":
    "実際のデータを読み取りました",
  "admin.audit.decision.component.function_refused": "拒否しました",
  "admin.audit.decision.component.function_failed": "読み取れませんでした",
  "admin.audit.decision.mcp.tools_discovered": "1回の実行に提示したツール",
  "admin.audit.decision.mcp.call_succeeded":
    "このアシスタントの代わりに呼び出しました",
  "admin.audit.decision.mcp.call_rejected": "ブロックしました",
  "admin.audit.decision.mcp.call_failed": "サーバーが応答しませんでした",
  "admin.audit.decision.mcp.callback_refused":
    "どのアシスタントか確認できませんでした",
  "admin.audit.decision.configuration.changed": "設定を変更しました",
  "admin.audit.decision.credential.created": "認証情報を保存しました",
  "admin.audit.discovery.under-floor":
    "ツールが少ないため、すべてを提示しました",
  "admin.audit.discovery.nothing-declared":
    "これらのツールを宣言しているスキルはありません",
  "admin.audit.discovery.unavailable": "選べなかったため、すべてを提示しました",
  "admin.audit.discovery.nothing-chosen":
    "当てはまるスキルがなかったため、すべてを提示しました",
  "admin.audit.discovery.selected": "スキルで選択",
  "admin.audit.title": "監査",
  "admin.audit.desc":
    "アシスタントが行ったすべての操作と、このデプロイのポリシーが拒否したすべての操作です。",
  "admin.audit.export": "CSV を書き出す",
  "admin.audit.exporting": "書き出し中…",
  "admin.audit.refresh": "更新",
  "admin.audit.exportFailed":
    "監査イベントを書き出せませんでした。もう一度お試しください。",
  "admin.audit.filter.all": "すべて",
  "admin.audit.filter.computer": "コンピューター操作",
  "admin.audit.filter.blocked": "ブロック済み",
  "admin.audit.filter.didNot": "実行されず",
  "admin.audit.filter.nobody": "誰も見ていない",
  "admin.audit.capped":
    "ファイルには、すべてではなく最新の {count} 件のイベントが入っています。残りを書き出すには、フィルターか日付を絞り込んでください。",
  "admin.audit.loadError":
    "監査ログを読み込めませんでした。ページを再読み込みしてください。",
  "admin.audit.empty": "このフィルターに一致するイベントはまだありません。",
  "admin.audit.col.when": "日時",
  "admin.audit.col.what": "内容",
  "admin.audit.col.on": "対象",
  "admin.audit.col.bot": "アシスタント",
  "admin.audit.col.startedBy": "開始元",
  "admin.audit.col.decision": "判断",
  "admin.audit.by.routine": "ルーティン",
  "admin.audit.by.handedOnBy": "{name} が引き継ぎ",
  "admin.audit.by.handedOn": "引き継ぎ",
  "admin.audit.by.memory": "記憶のソース",
  "admin.audit.by.responsibility": "担当業務",
  "admin.audit.by.deployment": "このデプロイ",
  "admin.audit.by.remote": "コンピューターとペアリングされていないブラウザー",
  "admin.audit.by.person": "人",
  "admin.audit.routed.mention": "人がこのアシスタントを選びました",
  "admin.audit.routed.default": "既定のアシスタントに送りました",
  "admin.audit.routed.meant": "宛先のアシスタントに送りました",
  "admin.audit.toolsOf": "{granted} 個のツールのうち {offered} 個",
  "admin.audit.blocked": "ブロック済み",
  "admin.audit.didNot": "実行されず",
  "admin.audit.uncertain": "結果不明",
  "admin.audit.allowed": "許可",
  "admin.audit.reportedByBot": "、アシスタント自身が報告",
  "admin.audit.dryRun": "ドライラン: 記録のみで、適用なし",
  "admin.nav.back": "アプリに戻る",
  "admin.nav.overview": "概要",
  "admin.nav.reach": "アシスタントが届く範囲",
  "admin.nav.do": "アシスタントにできること",
  "admin.nav.in": "入れる人",
  "admin.nav.happened": "起きたこと",
  "admin.nav.credentials": "認証情報",
  "admin.nav.boundaries": "制限",
  "admin.nav.approvals": "承認",
  "admin.nav.computers": "コンピューター",
  "admin.nav.plugins": "プラグイン",
  "admin.nav.skills": "スキル",
  "admin.nav.learning": "自動学習",
  "admin.nav.components": "UI コンポーネント",
  "admin.nav.playground": "Playground",
  "admin.nav.people": "ユーザー",
  "admin.nav.idp": "ID プロバイダー",
  "admin.nav.audit": "監査",
  "admin.enterprise.mode.allow_all": "すべてのネットワークアクセスを許可",
  "admin.enterprise.mode.defaults_plus_allowlist":
    "既定の設定にチームの許可リストを追加",
  "admin.enterprise.mode.allowlist_only": "チームの許可リストのみ",
  "admin.enterprise.noPolicy":
    "ポリシーはありません。アシスタントのコンピューターは、クラスターが許可するあらゆる場所に接続できます",
  "admin.enterprise.locked": " · ロック中",
  "admin.enterprise.loadError":
    "エンタープライズ設定を読み込めませんでした。ページを再読み込みしてください。",
  "admin.enterprise.title": "エンタープライズ設定",
  "admin.enterprise.description":
    "メンバーが使えるもの、アシスタントのコンピューターがネットワークに接続する方法、記録される内容です。変更はすべて監査に表示されます。",
  "admin.enterprise.signin.description":
    "{env} にあるアドレスは、緊急用の入口として常にソーシャルサインインを使えます。そのサインインはすべて監査に表示されます。",
  "admin.enterprise.signin.title": "サインイン",
  "admin.enterprise.sso.title": "SSO を必須にする",
  "admin.enterprise.sso.on":
    "登録済みの SAML または OpenID Connect プロバイダー経由でのみサインインできます。",
  "admin.enterprise.sso.off":
    "Google、Microsoft、Okta でもサインインできます。",
  "admin.enterprise.scim.title": "SCIM プロビジョニング",
  "admin.enterprise.scim.on":
    "ディレクトリのベース URL は {url}、ベアラートークンは {env} です。プロビジョニングを解除すると、セッションが終了し、そのアドレスがブロックされ、コネクターの認証情報が取り消され、その人のコンピューターが停止します。",
  "admin.enterprise.scim.unsetUrl": "（BETTER_AUTH_URL を設定してください）",
  "admin.enterprise.scim.off":
    "オフです。Okta、Entra、その他のディレクトリからのプロビジョニングを受け付けるには {env} を設定してください。",
  "admin.enterprise.on": "オン",
  "admin.enterprise.off": "オフ",
  "admin.enterprise.cap.description":
    "各スイッチは組織全体に適用されます。ロールで上書きでき、ディレクトリグループには組織がオフにしている機能を付与できます。",
  "admin.enterprise.cap.title": "機能",
  "admin.enterprise.cap.offFor":
    "ロールまたはグループがオンにしない限り、全員でオフです。",
  "admin.enterprise.over.title": "ロールとグループの上書き",
  "admin.enterprise.over.none": "なし。全員に上記のスイッチが適用されます",
  "admin.enterprise.over.set": "{count} 件設定済み",
  "admin.enterprise.net.description":
    "アシスタントのコンピューターが接続できる先です。変更は再起動なしで、実行中のコンピューターに数秒で反映されます。グループのポリシーは、組織のポリシーがロックされていない限り、それを置き換えます。",
  "admin.enterprise.net.title": "ネットワーク",
  "admin.enterprise.net.org": "組織",
  "admin.enterprise.net.group": "グループ: {name}",
  "admin.enterprise.net.addGroup": "グループのポリシーを追加",
  "admin.enterprise.mcp.description":
    "許可リストをオンにすると、アシスタントはここで承認された MCP サーバーのツールだけを呼び出せます。それ以外のサーバーへの呼び出しは拒否されます。",
  "admin.enterprise.mcp.title": "MCP サーバー",
  "admin.enterprise.mcp.only": "承認済みのサーバーのみ",
  "admin.enterprise.mcp.approved": "{count} 件承認済み",
  "admin.enterprise.mcp.offDesc":
    "オフです。アシスタントは、アクセス権のある登録済みサーバーをどれでも使えます。",
  "admin.enterprise.mcp.onlyAria": "承認済みの MCP サーバーのみ",
  "admin.enterprise.mcp.approveAria": "{name} を承認",
  "admin.enterprise.models.description":
    "組込みのアシスタントは {model} で動作します。リモートのアシスタントは自分で選び、報告されたモデルが記録されます。",
  "admin.enterprise.models.configured": "このデプロイで設定されたモデル",
  "admin.enterprise.models.title": "モデル",
  "admin.enterprise.models.allowlist": "モデルの許可リスト",
  "admin.enterprise.models.allowlistOn":
    "リストにないモデルを使う組込みのアシスタントは、実行前に拒否されます。",
  "admin.enterprise.models.allowlistOff": "オフです。どのモデルでも使えます。",
  "admin.enterprise.models.allowed": "許可するモデル",
  "admin.enterprise.models.none": "登録なし",
  "admin.enterprise.models.listDesc":
    "1 行に 1 モデル、プロバイダー/モデルの形式で入力します。例: {example}。",
  "admin.enterprise.rec.description":
    "{env} を設定すると、監査イベントとアシスタントの操作を OpenTelemetry コレクターまたは SIEM にストリーミングします。これらには {tag} のタグが付きます。",
  "admin.enterprise.rec.title": "記録とエクスポート",
  "admin.enterprise.rec.action": "Action Recording",
  "admin.enterprise.rec.actionOn":
    "アシスタントが実行したシェルコマンドは、シークレットを除いて記録され、{days} 日間保存されます。",
  "admin.enterprise.rec.actionOff":
    "オフです。コマンドは監査にのみ表示されます。",
  "admin.enterprise.rec.otel": "OpenTelemetry エクスポート",
  "admin.enterprise.rec.otelOn": "OTLP/HTTP でエクスポート中です。",
  "admin.enterprise.rec.otelOff":
    "未設定です。サーバーで {env} を設定してください。",
  "admin.enterprise.comp.description":
    "コンピューターを停止すると、その上で動作中のアシスタントは終了しますが、ディスクは残ります。アシスタントは次のセッションで新しいコンピューターを受け取ります。特定の 1 人のコンピューターを停止するには、「ユーザー」に移動してください。",
  "admin.enterprise.comp.title": "コンピューター",
  "admin.enterprise.comp.stopInactive": "非アクティブなコンピューターを停止",
  "admin.enterprise.comp.afterDays": "{days} 日間使われなかった後",
  "admin.enterprise.usage.error":
    "モデルの利用状況を読み込めませんでした。ページを再読み込みしてください。",
  "admin.enterprise.usage.empty":
    "過去 30 日間にアシスタントの実行はありません。",
  "admin.enterprise.usage.runs": "30 日間に {people} {who}が {runs} 回実行",
  "admin.enterprise.usage.person": "人",
  "admin.enterprise.usage.people": "人",
  "admin.enterprise.usage.refused": " · 許可リスト外 {count} 件",
  "admin.enterprise.recorded.error":
    "記録された操作を読み込めませんでした。ページを再読み込みしてください。",
  "admin.enterprise.recorded.empty": "記録されたコマンドはまだありません。",
  "admin.enterprise.recorded.local": "メンバーのマシン",
  "admin.enterprise.recorded.bot": "アシスタント {id}",
  "admin.enterprise.sweep.stopping": "停止しています…",
  "admin.enterprise.sweep.now": "非アクティブなコンピューターを今すぐ停止",
  "admin.enterprise.sweep.stopped": "{count} 台を停止しました。",
  "admin.enterprise.ov.admins": "管理者",
  "admin.enterprise.ov.members": "メンバー",
  "admin.enterprise.ov.group": "グループ: {name}",
  "admin.enterprise.ov.scope": "対象範囲",
  "admin.enterprise.ov.groupNote":
    "グループは追加のみできます。「付与」は、組織がオフにしていても、そのグループのメンバーに機能を与えます。",
  "admin.enterprise.ov.roleNote":
    "ロールの設定は、そのロールを持つ全員について組織のスイッチを置き換えます。",
  "admin.enterprise.ov.forScope": "{scope}の{title}",
  "admin.enterprise.ov.inherit": "継承",
  "admin.enterprise.ov.grant": "付与",
  "admin.enterprise.netd.org": "組織のネットワークポリシー",
  "admin.enterprise.netd.group": "グループのネットワークポリシー",
  "admin.enterprise.netd.groupLabel": "グループ",
  "admin.enterprise.netd.mode": "モード",
  "admin.enterprise.netd.allowlist": "許可リスト",
  "admin.enterprise.netd.help":
    "1 行に 1 つ。ドメインはそのサブドメインを含みます。*.name はサブドメインだけを含みます。IP 範囲にはポートを指定できます。既定は {first} と、ほかに {more} 件のパッケージおよびソースのホストです。",
  "admin.enterprise.netd.lock":
    "グループがこのポリシーを置き換えられないようにロックする",
  "admin.enterprise.netd.remove": "ポリシーを削除",
  "admin.enterprise.days.label": "未使用の日数",
  "admin.enterprise.days.help": "0 でオフになります。1 時間ごとに確認します。",
  "admin.plugins.title": "プラグイン",
  "admin.plugins.description":
    "このデプロイが接続できる先と、それを使えるアシスタントです。追加したプラグインは全員のものになります。どのアシスタントにツールを渡すかは、プラグインのページで選びます。",
  "admin.plugins.loadError":
    "プラグインを読み込めませんでした。ページを再読み込みしてください。",
  "admin.plugins.connected.description":
    "全員に追加済みです。開いて設定し、どのアシスタントにツールを渡すかを選びます。",
  "admin.plugins.connected.title": "接続済み",
  "admin.plugins.connected.empty":
    "まだ何も接続されていません。下の一覧から選んでください。",
  "admin.plugins.explore.description":
    "審査済みの公式サーバーです。開いて追加します。",
  "admin.plugins.explore.title": "プラグインを探す",
  "admin.plugins.explore.empty": "カタログのプラグインはすべて接続済みです。",
  "admin.plugins.notAdded": "未追加",
  "admin.plugins.more.title": "その他のアプリ",
  "admin.plugins.sum.notConnected": "未接続",
  "admin.plugins.sum.noTools": "ツールはまだありません",
  "admin.plugins.sum.tools": {
    one: "{count} 個のツール",
    other: "{count} 個のツール",
  },
  "admin.plugins.sum.toolsNoBots": "{tools} · アシスタントなし",
  "admin.plugins.sum.bots": {
    one: "{count} 体のアシスタント",
    other: "{count} 体のアシスタント",
  },
  "admin.plugins.requests": {
    one: "{count} 件のリクエスト",
    other: "{count} 件のリクエスト",
  },
  "admin.plugins.key.grant.none": "アシスタントなし",
  "admin.plugins.key.grant.one": "アシスタント 1 体",
  "admin.plugins.key.grant.all": "すべてのアシスタント",
  "admin.plugins.key.grant.some": "アシスタント {total} 体中 {held} 体",
  "admin.plugins.key.held.none": "ツールなし",
  "admin.plugins.key.held.one": "ツール 1 個",
  "admin.plugins.key.held.all": "すべてのツール",
  "admin.plugins.key.held.some": "ツール {total} 個中 {held} 個",
  "admin.plugins.key.notApproved": "未承認",
  "admin.plugins.key.unreadableTitle": "あなたのアカウント",
  "admin.plugins.key.unreadable":
    "ここでアカウントを接続済みかどうかを読み込めませんでした。ページを再読み込みしてください。繰り返し起きる場合は、このデプロイのログを確認してください。",
  "admin.plugins.key.noConsent":
    "{product} は同意リンクを受け取れなかったため、何も接続されていません。もう一度試してください。繰り返し起きる場合は、このコネクターの設定を確認してください。",
  "admin.plugins.key.reassurance":
    "これがなくても設定は完了しており、アクセスできるのはあなたのドキュメントだけです。",
  "admin.plugins.key.notPlugin.description":
    "この名前のプラグインは、ここにもカタログにもありません。",
  "admin.plugins.key.notPlugin.title": "プラグインではありません",
  "admin.plugins.key.notPlugin.empty": "設定するものはありません。",
  "admin.plugins.key.enable.title": "このデプロイで有効にする",
  "admin.plugins.key.enable.on":
    "アシスタントにこのツールを渡せます。オフにするとプラグインが削除され、すべてのアシスタントのツールへのアクセスも取り消されます。",
  "admin.plugins.key.enable.off":
    "どのアシスタントもこのベンダーに接続できません。オンにすると設定でき、アシスタントにツールを渡せます。",
  "admin.plugins.key.enable.aria": "{title} をこのデプロイで有効にする",
  "admin.plugins.key.whose.title": "誰のアカウントか",
  "admin.plugins.key.whose.shared": "全員で 1 つの共有アカウントを使います。",
  "admin.plugins.key.whose.personal": "各自が自分のアカウントを接続します。",
  "admin.plugins.key.whose.makePersonal": "個人用にする",
  "admin.plugins.key.whose.makeShared": "共有にする",
  "admin.plugins.key.conn.oauth":
    "このベンダーは、リクエストした本人として応答します。デプロイが OAuth クライアントを登録し、各自が自分のアカウントを接続します。アシスタントには、その人が見られるものだけが見えます。",
  "admin.plugins.key.conn.secret":
    "このベンダーは、リクエストした本人として応答します。各自が自分のアプリパスワードを、自分の「接続」ページに貼り付けます。ここで登録するものはなく、デプロイ自体はパスワードを保持しません。",
  "admin.plugins.key.conn.builtin":
    "このデプロイに組み込まれています。接続するベンダーも、保管する認証情報もありません。呼び出しは、依頼した本人として実行されます。",
  "admin.plugins.key.conn.bearer":
    "このデプロイがベンダーに送るものです。全員で 1 つの認証情報を使います。",
  "admin.plugins.key.conn.title": "接続",
  "admin.plugins.key.builtin.desc":
    "設定は不要です。これらのツールは、このデプロイの内部で、その独自のデータに対して実行されます。",
  "admin.plugins.key.builtin.badge": "組込み",
  "admin.plugins.key.secret.title": "アプリパスワード",
  "admin.plugins.key.secret.desc":
    "各自が Google で自分のものを作成し、自分の「接続」ページに貼り付けます。メールボックス全体にアクセスできるため、アシスタントにできることは、下で付与するツールによって決まります。",
  "admin.plugins.key.secret.badge": "1 人ずつ",
  "admin.plugins.key.reach.title": "接続方法",
  "admin.plugins.key.token.title": "アクセストークン",
  "admin.plugins.key.token.desc":
    "このベンダーへのすべての呼び出しに付けて送信されます。",
  "admin.plugins.key.saved": "保存済み",
  "admin.plugins.key.notSet": "未設定",
  "admin.plugins.key.client.title": "OAuth クライアント",
  "admin.plugins.key.client.selfDesc":
    "このデプロイは、最初の接続時にベンダーへ自分自身を登録します。貼り付けるものはありません。",
  "admin.plugins.key.client.selfBadge": "自己登録",
  "admin.plugins.key.client.desc":
    "このデプロイをベンダーに識別させるものです。これだけでは、誰のドキュメントにもアクセスできません。",
  "admin.plugins.key.client.registered": "登録済み",
  "admin.plugins.key.client.notRegistered": "未登録",
  "admin.plugins.key.team.connected":
    "接続済み{who}。これらのツールを持つすべてのアシスタントが、このアカウントとして動作します。",
  "admin.plugins.key.team.as": "（{name} として）",
  "admin.plugins.key.team.by": "（{name} が接続）",
  "admin.plugins.key.team.disconnected":
    "チームのアカウントが接続されていません。これらのツールを持つアシスタントは拒否されます。",
  "admin.plugins.key.team.heading": "チームのアカウント",
  "admin.plugins.key.team.notice":
    "自分のアカウントではなく、チームのアカウントでサインインしてください。",
  "admin.plugins.key.mine.connected":
    "接続済みです。これらのツールを持つアシスタントは、あなたの {title} をあなたとして使います。{note}",
  "admin.plugins.key.mine.tryConnect":
    "このコネクターを試すには、自分のアカウントを接続してください。{note}",
  "admin.plugins.key.oauthAcct.connected":
    "接続済みです。これらのツールを持つアシスタントは、あなたの {title} をあなたとして使います。ほかの人は各自のアカウントを接続します。",
  "admin.plugins.key.oauthAcct.connect":
    "このコネクターを試すには、自分のアカウントを接続してください。これがなくても設定は完了しており、アクセスできるのはあなたのドキュメントだけです。",
  "admin.plugins.key.connected": "接続済み",
  "admin.plugins.key.connect": "接続",
  "admin.plugins.key.instance.title": "インスタンスのホスト",
  "admin.plugins.key.instance.desc":
    "このベンダーは、顧客ごとに専用のホスト名を割り当てます。保存する前に、ベンダーのパターンに照らして確認されます。",
  "admin.plugins.key.docs.builtin": "ドキュメント",
  "admin.plugins.key.docs.vendor": "ベンダーのドキュメント",
  "admin.plugins.key.docs.builtinDesc":
    "これらのツールで何ができるかを、保守している人たちが説明しています。",
  "admin.plugins.key.docs.vendorDesc":
    "このサーバーで何ができるかを、保守している人たちが説明しています。",
  "admin.plugins.key.redirect.dynamic":
    "デプロイがリダイレクト URI を自分で登録します。ベンダー側で追加するものはありません。",
  "admin.plugins.key.redirect.manual":
    "これを、ベンダー側のクライアントの承認済みリダイレクト URI に、書かれているとおりに追加してください。1 文字でも違うとそちらで失敗し、そのエラーには {product} のことは書かれません。",
  "admin.plugins.key.redirect.noUrl":
    "このデプロイには公開 URL がないため、誰も接続を完了できません。{env} を設定してください。",
  "admin.plugins.key.tools.refresh": "ツールを更新",
  "admin.plugins.key.tools.grant": "ツールを付与…",
  "admin.plugins.key.tools.description":
    "アシスタントには、付与されたツールだけが見えます。呼び出しは発生するたびに確認されるため、アクセスを取り消すと次の呼び出しから反映されます。",
  "admin.plugins.key.tools.title": "ツール",
  "admin.plugins.key.tools.empty":
    "ツールが一覧にありません。「ツールを更新」で再確認してください。",
  "admin.plugins.key.tools.writes": "変更を伴う",
  "admin.plugins.key.tools.reads": "読み取り",
  "admin.plugins.key.byBot": "アシスタント別",
  "admin.plugins.key.byBot.hidden":
    "あなたの一覧では非表示です。このアプリの操作を 1 つずつオン・オフできます。",
  "admin.plugins.key.byBot.shown":
    "このアプリの操作を 1 つずつオン・オフできます。",
  "admin.plugins.key.gone.description":
    "このベンダーは、これらを一覧に載せなくなりました。どのアシスタントにも見えず、呼び出すこともできません。アクセス権は保存されたままで、ベンダーがそのツールを再び一覧に載せれば戻ります。削除するには、そのアシスタント自身のページを使ってください。",
  "admin.plugins.key.gone.title": "付与済みだが、一覧にない",
  "admin.plugins.key.gone.row": "{title} の一覧にありません{asOf}。",
  "admin.plugins.key.gone.asOf": "（前回の更新時点）",
  "admin.plugins.key.dlg.client": "{title} の OAuth クライアント",
  "admin.plugins.key.dlg.instance": "{title} のインスタンスのホスト",
  "admin.plugins.key.dlg.token": "{title} のアクセストークン",
  "admin.plugins.key.dlg.clientDesc":
    "ベンダーのコンソールから取得します。シークレットはこのデプロイの保管庫に保存され、二度と表示されません。",
  "admin.plugins.key.dlg.instanceDesc":
    "このベンダーでのあなた専用のホスト名です。保存する前に、ベンダーのパターンに照らして確認されます。",
  "admin.plugins.key.dlg.tokenDesc":
    "このデプロイの保管庫に保存され、二度と表示されません。",
  "admin.plugins.key.dlg.clientId": "クライアント ID",
  "admin.plugins.key.dlg.clientSecret": "クライアントシークレット",
  "admin.plugins.key.gr.title": "ツールを付与",
  "admin.plugins.key.gr.description":
    "付与のたびに、監査に 1 行ずつ記録されます。変更を伴うツールは、呼び出しのたびに引き続き制限と照合されます。",
  "admin.plugins.key.gr.to": "付与先",
  "admin.plugins.key.gr.reads": "読み取り",
  "admin.plugins.key.gr.writes": "変更を伴う",
  "admin.plugins.key.gr.selectAll": "すべて選択",
  "admin.plugins.key.gr.button": "付与",
  "admin.plugins.key.gr.progress": "{total} 件中 {current} 件を付与しています…",
  "admin.plugins.key.gr.summary": {
    one: "{count} 個のツールを {names} に付与します。",
    other: "{count} 個のツールを {names} に付与します。",
  },
  "admin.plugins.key.gr.changing": {
    one: "そのうち {count} 個は変更を伴います。",
    other: "そのうち {count} 個は変更を伴います。",
  },
  "admin.home.reach.desc":
    "アシスタントが {product} の外で触れられるものと、その制限です。",
  "admin.home.credentials.desc": "このデプロイのキーとトークンです。",
  "admin.home.boundaries.desc":
    "どのアシスタントにも決して許されないことです。",
  "admin.home.approvals.desc":
    "メンバーのアシスタントが行動する前に確認しなければならないことです。",
  "admin.home.computers.desc": "アシスタントがツールを実行するマシンです。",
  "admin.home.do.desc":
    "すべてのアシスタントが使えるアプリ、スキル、インターフェースの部品です。",
  "admin.home.plugins.desc":
    "{product} が接続できるサービスと、それを使えるアシスタントです。",
  "admin.home.skills.desc": "誰でも / で実行できる名前付きの指示です。",
  "admin.home.learning.desc":
    "終了した会話から学習し、提案されたスキルを確認します。",
  "admin.home.components.desc":
    "アシスタントが会話の中で描画できるカスタム部品です。",
  "admin.home.playground.desc":
    "コンポーネントを書くと、入力しながら描画を確認できます。",
  "admin.home.engines.desc":
    "メンバーが動作に使う AI エンジンと、それぞれが今応答できるかどうかです。",
  "admin.home.people.desc":
    "サインインしたことのあるすべての人、管理者、アクセス権を削除された人です。",
  "admin.home.enterprise.desc":
    "ロールとグループ、必須の SSO、SCIM、ネットワークポリシー、MCP とモデルの許可リスト、Action Recording。",
  "admin.home.idp.desc":
    "お使いの会社の SAML または OpenID Connect プロバイダーで、メールのドメインで対応づけます。",
  "admin.home.audit.desc":
    "{product} で行われたすべての操作と、その実行者です。",
  "admin.home.description":
    "このデプロイの全員に関わる設定です。ここでの変更は、すべての人とすべてのアシスタントに影響します。",
  "admin.plugins.directoryError":
    "プラグインの設定を読み込めませんでした。ページを再読み込みしてください。",
  "admin.components.description":
    "各アシスタントが回答に使えるものです。公開済みのコンポーネントは、すべてのアシスタントでオンになっています。1 つをオフにすると、そのアシスタントには見えなくなります。変更と拒否は監査に表示されます。",
  "admin.components.loadError":
    "コンポーネントを読み込めませんでした。ページを再読み込みしてください。",
  "admin.components.emptyTitle": "コンポーネントはまだありません",
  "admin.components.emptyDesc":
    "アシスタントが使えるコンポーネントがここに表示されます。",
  "admin.audit.silence.quiet": "{seconds} 秒間無言",
  "admin.audit.silence.nothing": "{quiet}、何も発言しないまま",
  "admin.audit.silence.after": {
    one: "{quiet}、{count} 個のチャンクの後",
    other: "{quiet}、{count} 個のチャンクの後",
  },
  "admin.compDetail.title": "コンポーネント",
  "admin.compDetail.noSuch.title": "そのようなコンポーネントはありません",
  "admin.compDetail.noSuch.description":
    "その名前のコンポーネントはありません。",
  "admin.compDetail.noSuch.hint":
    "名前が変更されたか、このデプロイにはもう含まれていない可能性があります。",
  "admin.compDetail.back": "コンポーネントに戻る",
  "admin.compDetail.grant.noBots": "まだアシスタントがいません",
  "admin.compDetail.grant.all": {
    one: "{count} 体すべてのアシスタント",
    other: "{count} 体すべてのアシスタント",
  },
  "admin.compDetail.grant.none": "アシスタントなし",
  "admin.compDetail.grant.some": "{total} 体中 {granted} 体のアシスタント",
  "admin.compDetail.fn.none": "このデプロイにはデータ関数がありません",
  "admin.compDetail.fn.nothing":
    "なし。アシスタントが渡したものだけを表示します。",
  "admin.compDetail.notPublished":
    "未公開です。どのアシスタントからも見えません。",
  "admin.compDetail.config.title": "設定",
  "admin.compDetail.config.description":
    "このコンポーネントの用途と、どのアシスタントがこれで応答できるか。",
  "admin.compDetail.notInBuild.title": "このビルドにはありません",
  "admin.compDetail.notInBuild.description":
    "{product} はこれを描画できません。下の設定は効果がありません。",
  "admin.compDetail.published": "公開済み",
  "admin.compDetail.published.on": "アシスタントがこれで応答できます。",
  "admin.compDetail.published.off": "どのアシスタントもこれを使えません。",
  "admin.compDetail.published.changes": "説明に未公開の変更があります。",
  "admin.compDetail.description": "説明",
  "admin.compDetail.nothingYet": "まだありません",
  "admin.compDetail.availableTo": "利用できる対象",
  "admin.compDetail.canRead": "読み取り可能",
  "admin.compDetail.details": "詳細",
  "admin.compDetail.kind": "種類",
  "admin.compDetail.calledAs": "呼び出し名",
  "admin.compDetail.lastChanged": "最終変更",
  "admin.compDetail.by": "{name} による",
  "admin.compDetail.descDlg.description":
    "モデルがこれを使うかどうか判断するときに読む内容です。コンポーネントを公開するまで効果はありません。",
  "admin.compDetail.grantsDlg.description":
    "アシスタントをオフにすると、そのアシスタントはこのコンポーネントの存在を知りません。変更はすぐに反映されます。",
  "admin.compDetail.grantsDlg.empty": "まだアシスタントがいません。",
  "admin.compDetail.fnDlg.description":
    "このコンポーネントが自身を描画するために取得できるデータです。「利用できる対象」とは別です。すべてオフの場合は、アシスタントが渡したものだけを表示します。読み取りはすべて監査に表示されます。変更はすぐに反映されます。",
  "admin.compDetail.fnDlg.empty": "このデプロイにはデータ関数がありません。",
  "admin.computers.description":
    "各アシスタントのブラウザーと、それが保持するプロファイル。プロファイルがアシスタントのサインイン状態を保ちます。リセットすると、アシスタントはすべてからサインアウトします。",
  "admin.computers.loadError":
    "コンピューターを読み込めませんでした。ページを再読み込みしてください。",
  "admin.computers.shared.lead":
    "すべてのアシスタントが 1 台のコンピューターを共有しています。",
  "admin.computers.shared.before":
    "サインイン、ファイル、セッションを共有します。あるアシスタントが、別のアシスタントがサインインしたものにアクセスできてしまいます。各アシスタントに専用のコンピューターを持たせるには、",
  "admin.computers.shared.after": "を設定してください。",
  "admin.computers.perBot":
    "各アシスタントは、専用のコンテナー、ファイル、ブラウザープロファイルを備えた自分のコンピューターを持っています。",
  "admin.computers.list.title": "このデプロイのコンピューター",
  "admin.computers.list.error": "一覧を読み込めませんでした。",
  "admin.computers.list.empty":
    "まだコンピューターがありません。アシスタントが初めてページを開くと 1 台表示されます。",
  "admin.computers.running": "ブラウザーは {time} から実行中です",
  "admin.computers.notRunning":
    "実行中のブラウザーはありません。アシスタントが次に必要としたときに起動します。",
  "admin.computers.egress.unknown": "外向き通信は未報告です",
  "admin.computers.egress.direct": "直接外に出ます",
  "admin.computers.egress.via": "{egress} 経由で外に出ます",
  "admin.computers.updateAvailable": "アップデートがあります",
  "admin.computers.update": "コンピューターを更新",
  "admin.computers.working": "処理中…",
  "admin.computers.stop": "ブラウザーを停止",
  "admin.computers.reset": "リセット",
  "admin.computers.resetTitle": "{name} のコンピューターをリセットしますか？",
  "admin.computers.resetDesc":
    "プロファイルが削除されます。アシスタントはすべてのサービスからサインアウトし、新しく始まります。この操作は元に戻せません。",
  "admin.computers.resetting": "リセット中…",
  "admin.computers.resetIt": "リセットする",
  "admin.computers.updateTitle": "{name} のコンピューターを更新しますか？",
  "admin.computers.updateDesc":
    "このデプロイが現在実行しているコンピューターイメージに移行します。ファイルとサインインは保持されます。実行中の場合は再起動し、作業中の内容は中断されます。",
  "admin.computers.updating": "更新中…",
  "admin.computers.updateIt": "更新する",
  "admin.computers.foot.stopLead": "停止",
  "admin.computers.foot.stopRest":
    "はブラウザーを閉じ、サインインは保持します。アシスタントが次に必要としたときに再び起動します。",
  "admin.computers.foot.resetLead": "リセット",
  "admin.computers.foot.resetRest":
    "はプロファイルを削除し、アシスタントをすべてのサービスからサインアウトさせます。",
  "admin.computers.foot.updateLead": "コンピューターを更新",
  "admin.computers.foot.updateRest":
    "は、コンピューターが古いイメージで動いているときに表示されます。コンピューターを新しいイメージに移し、ファイルとサインインは保持します。",
  "admin.computers.foot.audit": "この 3 つはすべて次に表示されます：",
  "admin.computers.host.description":
    "アシスタントがこのコンピューターで読み取れるフォルダーを選びます。デスクトップアプリは、編集やコマンドのたびに確認します。{product} を停止するとアクセスは終了します。",
  "admin.computers.host.title": "このコンピューターのフォルダー",
  "admin.computers.host.offline":
    "デスクトップアプリがオフラインです。フォルダーを承認したりコマンドを実行したりするには、アプリを開いてください。",
  "admin.computers.host.noBots":
    "まだアシスタントがいません。作成してから、そのフォルダーを選んでください。",
  "admin.computers.host.choose": "フォルダーを選択",
  "admin.computers.host.waiting": "待機中…",
  "admin.computers.host.readOnlyNote":
    "フォルダーは読み取り専用です。アシスタントが書き込む必要があるときは、デスクトップアプリが先に確認します。",
  "admin.computers.host.stopAccess": "フォルダーへのアクセスを停止",
  "admin.computers.host.stopping": "停止中…",
  "admin.computers.host.viewAudit": "監査を見る",
  "admin.computers.host.readOnly": "読み取り専用",
  "admin.computers.host.revoke": "取り消す",
  "admin.computers.host.revoking": "取り消し中…",
  "admin.computers.host.pendingFrom": "{owner} からの{label}。",
  "admin.computers.host.pendingFromFor": "{owner} から {name} への{label}。",
  "admin.computers.host.folders": {
    one: "読み取り専用フォルダー {count} 件",
    other: "読み取り専用フォルダー {count} 件",
  },
  "admin.computers.host.requests": {
    one: "保留中のリクエスト {count} 件",
    other: "保留中のリクエスト {count} 件",
  },
  "admin.computers.host.none": "承認されたフォルダーはありません。",
  "admin.computers.host.owner": "デスクトップの所有者",
  "admin.computers.host.p.write":
    "ファイルの変更が承認待ち、または完了待ちです",
  "admin.computers.host.p.run": "コマンドが承認待ち、または完了待ちです",
  "admin.computers.host.p.list": "ファイルを一覧表示中",
  "admin.computers.host.p.read": "ファイルを読み取り中",
  "admin.computers.host.p.stop": "フォルダーの作業を停止中",
  "admin.computers.host.p.default": "フォルダーへのアクセスが承認待ちです",
  "admin.learning.description":
    "完了した会話から学び、Intelligence が提案するスキルを確認し、公開済みのスキルをアシスタントに渡します。",
  "admin.learning.auto.assigned":
    "{product} は、この Intelligence プロジェクトにコンテナー 「{container}」 を自動的に割り当てました。ここで変更できます。",
  "admin.learning.auto.absent":
    "この Intelligence プロジェクトには、まだ Learning コンテナー 「{container}」 がありません。何も収集されません。",
  "admin.learning.auto.notEntitled":
    "この Intelligence プロジェクトのプランには Learning が含まれていません。コンテナーは割り当てられませんでした。",
  "admin.learning.auto.unavailable":
    "このプロジェクトの Learning コンテナーを探すために Intelligence に接続できませんでした。{product} が再試行します。",
  "admin.learning.target.container": "{label} のコンテナー ID",
  "admin.learning.target.revision": "正確なリビジョン（任意）",
  "admin.learning.target.revisionAria": "{label} のリビジョン",
  "admin.learning.target.latest": "最新の公開版",
  "admin.learning.create.busy": "作成中…",
  "admin.learning.create.button": "{container} コンテナーを作成",
  "admin.learning.create.note":
    "ランタイムキーではなく、このデプロイの認証情報を使います。",
  "admin.learning.create.how": "作成方法：",
  "admin.learning.part.title": "参加",
  "admin.learning.part.description":
    "コンテナーの変更は新しい会話に適用されます。既存の会話は最初のコンテナーを保持します。コンテナーは同じ Intelligence プロジェクトにすでに存在している必要があります。ここで保存するまで、{product} はそのプロジェクトの openbot コンテナーを使います。",
  "admin.learning.part.loading": "Learning の設定を読み込み中…",
  "admin.learning.part.turnOn": "自動学習とスキルの配信をオンにする",
  "admin.learning.part.default": "デフォルト",
  "admin.learning.part.hint":
    "デフォルトがない場合、専用のコンテナーを持たないアシスタントは対象外になります。ID は 1〜64 文字の小文字、数字、単独のハイフンです。リビジョンを空のままにすると、最新の公開済みスキルを使います。",
  "admin.learning.part.perBot": "アシスタントごとの参加",
  "admin.learning.part.botListError":
    "アシスタントの一覧を読み込めませんでした。各アシスタントの保存済みの設定は下にあります。",
  "admin.learning.part.botAria": "{name} の参加",
  "admin.learning.part.inherit": "デプロイのデフォルトを使う",
  "admin.learning.part.exclude": "Learning の対象外にする",
  "admin.learning.part.container": "特定のコンテナーを使う",
  "admin.learning.part.saving": "保存中…",
  "admin.learning.part.save": "Learning の設定を保存",
  "admin.learning.part.saved": "設定を保存しました。",
  "admin.learning.rev.title": "確認して公開",
  "admin.learning.rev.description":
    "Intelligence は完了した会話を調べ、スキルを提案します。Intelligence で確認して公開してください。アシスタントは公開済みのスキルだけを使います。",
  "admin.learning.rev.showFor": "コンテナーを表示する対象",
  "admin.learning.rev.default": "デプロイのデフォルト",
  "admin.learning.rev.checking": "Intelligence を確認中…",
  "admin.learning.rev.invalid":
    "選択したコンテナーまたはそのインストルメンテーションは利用できません。",
  "admin.learning.rev.selection":
    "アシスタントを選ぶか、デフォルトのコンテナーを設定してください。",
  "admin.learning.rev.none": "Learning コンテナーが割り当てられていません。",
  "admin.learning.rev.threads": "準備できたスレッド",
  "admin.learning.rev.candidates": "確認待ちの候補",
  "admin.learning.rev.published": "公開済みのスキル",
  "admin.learning.rev.insights": "インサイト",
  "admin.learning.rev.running": "分析が実行中です。",
  "admin.learning.rev.latest": "直近の分析：{status}。",
  "admin.learning.rev.noRun": "まだ分析は実行されていません。",
  "admin.learning.rev.manage": "Intelligence で Learning を管理",
  "admin.learning.rev.reviewCandidates": "スキルの候補を確認",
  "admin.learning.rev.viewRuns": "分析の実行履歴を見る",
  "admin.learning.del.title": "スキルの配信",
  "admin.learning.del.checking": "配信を確認中…",
  "admin.learning.del.off": "このアシスタントでは配信がオフです。",
  "admin.learning.del.waiting":
    "最初の検証済みスキルスナップショットを待っています。",
  "admin.learning.del.stale":
    "最後の検証済みスナップショットを使用中です。更新は保留中です。",
  "admin.learning.del.ok": "検証済みスナップショットが利用できます。",
  "admin.learning.del.revision": "読み込み済みのリビジョン：{revision}",
  "admin.learning.del.lastChecked": "最終確認：",
  "admin.learning.rev.refresh": "状態を更新",
  "admin.learning.rev.footer":
    "Learning を管理するには、Intelligence アカウントとプロジェクトへのアクセス権が必要です。{product} はプロジェクトの認証情報をサーバーに保管します。ここで Learning をオフにしても、設定と会話の割り当ては保持されます。スケジュールと公開は Intelligence に残ります。",
  "admin.playground.validJson":
    "{label} は有効な JSON である必要があります：{reason}",
  "admin.playground.invalidJson": "無効な JSON",
  "admin.playground.notObject":
    "{label} は {kind} ではなく JSON オブジェクトである必要があります。",
  "admin.playground.schemaLabel": "引数（JSON Schema）",
  "admin.playground.sampleLabel": "サンプル引数",
  "admin.playground.fixBeforeSave":
    "保存する前に JSON のフィールドを修正してください。",
  "admin.playground.draftSaved": "下書きを保存しました。",
  "admin.playground.published": "公開しました。",
  "admin.playground.description":
    "コンポーネントを書いて、再デプロイせずに公開できます。編集内容は下書きです。会話には公開済みのものだけが表示されます。",
  "admin.playground.saveDraft": "下書きを保存",
  "admin.playground.publish": "公開",
  "admin.playground.title": "タイトル",
  "admin.playground.titlePlaceholder": "返金カード",
  "admin.playground.told": "モデルに伝える内容",
  "admin.playground.toldPlaceholder":
    "金額、理由、状況つきで返金を表示します。",
  "admin.playground.preview": "プレビュー",
  "admin.playground.noSample": "サンプル引数は利用できません。",
  "admin.playground.fixBeforePreview":
    "プレビューの前に JSON のフィールドを修正してください。",
  "admin.playground.saved.title": "ここに保存済み",
  "admin.playground.saved.empty":
    "まだ何も保存されていません。下書きを保存すると、ここに表示されます。",
  "admin.playground.saved.published": "公開済み、リビジョン {revision}",
  "admin.playground.saved.draftOnly":
    "下書きのみ。どのアシスタントも描画できません",
  "admin.playground.saved.edited": "公開後に編集されています",
  "admin.playground.open": "開く",
  "admin.playground.delete": "削除",
  "admin.playground.saved.note":
    "公開すると、すべてのアシスタントが使えるようになります。特定のアシスタントだけオフにするには、UI コンポーネントのページで行ってください。",
  "admin.playground.del.title": "{name} を削除しますか？",
  "admin.playground.del.description":
    "このデプロイから削除され、どのアシスタントも描画できなくなります。この操作は元に戻せません。",
  "admin.playground.del.confirm": "削除する",
  "admin.plugins.tool.title": "ツール",
  "admin.plugins.tool.noTool":
    "このコネクターに、その名前のツールはありません。",
  "admin.plugins.tool.removed":
    "ツール一覧が最後に更新されてから削除された可能性があります。",
  "admin.plugins.tool.notOn": "このコネクターはオンになっていません。",
  "admin.plugins.tool.noDesc": "このツールには説明がありません。",
  "admin.plugins.tool.writeDesc":
    "このツールはベンダー側の何かを変更します。書き込みに関する制限が適用されます。",
  "admin.plugins.tool.readDesc":
    "このツールは読み取りのみです。書き込みに関する制限は適用されません。",
  "admin.plugins.tool.what": "できること",
  "admin.plugins.tool.effect": "影響",
  "admin.plugins.tool.effectDesc":
    "ツール名ではなく、コネクターが設定します。不明なものはすべて書き込みとして扱われます。",
  "admin.plugins.tool.bots.title": "アシスタント",
  "admin.plugins.tool.bots.description":
    "アシスタントは、スイッチがオンの間だけこのツールを呼び出せます。オフにすると、次の呼び出しから適用されます。",
  "admin.plugins.tool.bots.empty":
    "まだアシスタントがいません。このツールを渡すには、作成してください。",
  "admin.plugins.tool.hidden": "一覧から非表示です。",
  "admin.plugins.tool.canCall":
    "このツールを呼び出せます。すべての呼び出しは引き続き制限に照らして確認され、監査に記録されます。",
  "admin.plugins.tool.noToken":
    "許可されていますが、このアシスタントにはコールバックトークンがありません。すべての呼び出しが拒否されます。アシスタントのページで発行するか、AGENT_TOOL_TOKEN を設定してください。",
  "admin.plugins.tool.cantCall":
    "このツールを呼び出せません。アシスタントには見えません。",
  "admin.plugins.tool.aria": "{bot} に {tool} の呼び出しを許可する",
  "admin.plugins.bot.title": "アシスタント",
  "admin.plugins.bot.notOn": "その名前でオンになっているアプリはありません。",
  "admin.plugins.bot.nothing": "ここにはアシスタントに渡せるものがありません。",
  "admin.plugins.bot.notBot.title": "アシスタントではありません",
  "admin.plugins.bot.notBot.description": "その名前のアシスタントはいません。",
  "admin.plugins.bot.notBot.hint":
    "このページを開いたあとに削除された可能性があります。",
  "admin.plugins.bot.noDesc": "このアクションには説明がありません。",
  "admin.plugins.bot.destroys": "物を破壊します",
  "admin.plugins.bot.description":
    "{bot} が呼び出せる {app} のアクション。オフにすると、次の呼び出しから適用されます。",
  "admin.plugins.bot.pageTitle": "{bot} と {app}",
  "admin.plugins.bot.noActions":
    "{app} にはアクションが一覧にありません。もう一度確認するには、ツールを更新してください。",
  "admin.plugins.bot.searchAria": "{app} のアクションを検索",
  "admin.plugins.bot.searchPlaceholder": "アクション名で検索",
  "admin.plugins.bot.wouldHold": {
    one: "この場合、このアシスタントはこのアプリのツールを {count} 個持つことになります。",
    other:
      "この場合、このアシスタントはこのアプリのツールを {count} 個持つことになります。",
  },
  "admin.plugins.bot.turnOnReads": "読み取りのみのアクションをすべてオンにする",
  "admin.plugins.bot.reads.title": "読み取り",
  "admin.plugins.bot.reads.description":
    "これらは読み取りのみです。書き込みに関する制限は適用されません。",
  "admin.plugins.bot.reads.noMatch":
    "読み取りのみで 「{query}」 に一致するものはありません。",
  "admin.plugins.bot.reads.none":
    "{app} には読み取りのみのアクションがありません。",
  "admin.plugins.bot.writes.title": "何かを変更するもの",
  "admin.plugins.bot.writes.description":
    "これらはベンダー側の何かを変更します。書き込みに関する制限が適用されます。",
  "admin.plugins.bot.writes.noMatch":
    "何かを変更するもので 「{query}」 に一致するものはありません。",
  "admin.plugins.bot.writes.none":
    "{app} には何かを変更するアクションがありません。",
  "admin.plugins.bot.shared.title":
    "{bot} に共有の {app} アカウントの使用を許可しますか？",
  "admin.plugins.bot.allowing": "許可中…",
  "admin.plugins.bot.allow": "許可",
  "admin.shared.sentence.write":
    "このアシスタントを使える人は誰でも、共有アカウントとしてこれを実行できます。",
  "admin.shared.sentence.read":
    "このアシスタントを使える人は誰でも、このアカウントが読み取れるものを読み取れます。",
  "admin.shared.owner": "所有者のみ",
  "admin.shared.named": "指名：{who}",
  "admin.shared.team": "全員",
  "admin.shared.legend": "このアシスタントを通じて共有アカウントを使える人",
  "admin.shared.outside":
    "外部からのメッセージ（メール、Slack、Webhook）も使えます",
  "admin.shared.skipped": {
    one: "このアプリが一覧にしているアクションのうち {count} 件が除外されました。ツール名に使えるのは英字、数字、アンダースコア、ハイフンだけです：",
    other:
      "このアプリが一覧にしているアクションのうち {count} 件が除外されました。ツール名に使えるのは英字、数字、アンダースコア、ハイフンだけです：",
  },
  "admin.vocab.browse": "{name} を参照",
  "admin.vocab.dirDesc.composio":
    "数百のアプリ。各自が自分のアカウントを接続します。",
  "admin.vocab.dirDesc.arcade":
    "ここでは誰も確認していないアプリ。各自が自分のアカウントを接続します。",
  "admin.vocab.readFailure":
    "{name} のアプリディレクトリを読み込めませんでした。ページを再読み込みしてください。",
  "admin.vocab.moreApps": "{name} のアプリ。ここでは誰も確認していません。",
  "admin.vocab.notSetUp":
    "未設定です。そのアプリを参照するには、このデプロイで {envVar} を設定してください。",
  "admin.vocab.connection":
    "各自のアカウントを保持する {name} 経由で接続します。",
  "admin.vocab.reach.description":
    "{name} がアカウントを保持します。このデプロイは、1 つのキーと誰が依頼しているかを送ります。各自が自分のアカウントを接続し、アシスタントにはその人が見られるものだけが見えます。貼り付けるトークンはありません。",
  "admin.vocab.reach.badge": "{name} 経由",
  "admin.vocab.disconnect":
    "接続を解除すると、{name} のアカウントも終了します。",
  "admin.vocab.trip.stem":
    "{name} は 1 つずつアクションを承認するため、アプリ全体として接続するものはありません。",
  "admin.vocab.trip.below": "使いたいアクションを下で承認してください。",
  "admin.vocab.trip.settings": "接続から承認してください。",
  "admin.vocab.keyMissing":
    "このデプロイで {envVar} を設定してください。それまでは、このアカウントをここで接続も解除もできません。アプリはオンのままで、ツールの付与も有効なままです。",
  "admin.vocab.siblings": {
    one: "接続を解除すると、この接続を共有している {names} へのあなたのアクセスも終了します。",
    other:
      "接続を解除すると、この接続を共有している {names} へのあなたのアクセスも終了します。",
  },
  "admin.vocab.unansweredMore": {
    one: "ほかに {count} 個のアプリを確認できず、影響を受ける可能性があります。",
    other:
      "ほかに {count} 個のアプリを確認できず、影響を受ける可能性があります。",
  },
  "admin.vocab.unansweredOnly": {
    one: "この接続の {count} 個のアプリを確認できなかったため、接続を解除するとそれらも終了する可能性があります。",
    other:
      "この接続の {count} 個のアプリを確認できなかったため、接続を解除するとそれらも終了する可能性があります。",
  },
  "admin.vocab.join2": "{a}と{b}",
  "admin.vocab.joinMany": "{list}と{last}",
  "admin.skills.write": "スキルを書く",
  "admin.skills.description":
    "誰でも / で実行できる名前付きの指示です。スキルがアクセスを増やすことはありません。アシスタントがすでに持っているものを使うよう頼めるだけです。",
  "admin.skills.installed.title": "インストール済み",
  "admin.skills.installed.description":
    "このデプロイの全員向けです。各自は自分の「スキル」ページで自分のスキルを書きます。",
  "admin.skills.loadError":
    "スキルを読み込めませんでした。ページを再読み込みしてください。",
  "admin.skills.empty":
    "まだスキルがありません。「スキルを書く」で作成してください。",
  "admin.skills.dlg.title": "全員向けのスキルを書く",
  "admin.skills.dlg.description":
    "/ のあとにスラッグを入力します。するとアシスタントが指示に従います。誰でも使え、どのアシスタントに持たせるかはあなたが選びます。",
  "admin.skills.slug": "スラッグ",
  "admin.skills.title": "タイトル",
  "admin.skills.summary": "概要",
  "admin.skills.summaryPlaceholder": "1 行",
  "admin.skills.instructions": "指示",
  "admin.skills.instructionsPlaceholder":
    "このスキルが使われたときにアシスタントがすべきこと。",
  "admin.skills.install": "スキルをインストール",
  "engines.intro":
    "エンジンは、各メンバーの代わりに考える部分です。別の順番を選ばない限り、まずあなた自身のログインが応答します。有料のものは、あなたがオンにするまでオフのままです。",
  "engines.loadFailed":
    "エンジンを読み込めませんでした。ページを再読み込みしてください。",
  "engines.fallback": "エンジンを一覧表示できませんでした。",
  "engines.noEngines": "報告されているエンジンはまだありません。",
  "engines.statesTitle": "エンジンとその状態",
  "engines.sectionsLabel": "エンジンのセクション",
  "engines.tab.overview": "概要",
  "engines.tab.providers": "プロバイダー",
  "engines.tab.members": "アシスタントの割り当て",
  "engines.tab.usage": "使用量",
  "engines.asideLabel": "キーと支出",
  "engines.keys.title": "キー",
  "engines.keys.text":
    "ここに保管されるのはゲートウェイのキーだけです。ClaudeとChatGPTのログイン情報を FreeDuet が保存することはありません。",
  "engines.keys.notBuilt":
    "キーは、そのエンジンのカードで追加します。この環境に保管され、二度と表示されません。",
  "engines.spending.title": "支出",
  "engines.spending.text":
    "支出はこのページにはまだ表示されません。有料のエンジンは、この環境が許可している場合にのみ動作します。",
  "engines.today": "今日",
  "engines.reason.off":
    "この環境ではエンジンがオフになっている（FREEDUET_ROUTER=off）ため、表示するものはありません。",
  "engines.reason.not_set_up":
    "この環境には FreeDuet のエージェントが設定されていないため、表示するエンジンはありません。",
  "engines.reason.unreachable":
    "FreeDuet のエージェントが応答しなかったため、今はエンジンを読み取れません。このページは30秒ごとにもう一度確認します。",
  "engines.state.ready": "利用可能",
  "engines.state.degraded": "利用可能ですが、最近エラーがありました",
  "engines.state.limitedAt": "上限に達しました（{at}まで）",
  "engines.state.limited": "上限に達しています（今のところ）",
  "engines.state.outOfCreditAt": "クレジット切れです。{at}に再試行します",
  "engines.state.outOfCredit": "クレジット切れ",
  "engines.state.notAnsweringAt": "応答がありません。{at}に再試行します",
  "engines.state.notAnswering": "今のところ応答がありません",
  "engines.state.checking": "再び応答するかを確認しています",
  "engines.state.gatewayKey":
    "そのゲートウェイがキーを受け付けませんでした。渡したキーを確認してください。",
  "engines.state.signedOut":
    "ログアウトしています。そのエンジン自身のログインでもう一度ログインしてください",
  "engines.state.refusedWhy": "実行されませんでした：{reason}",
  "engines.state.refused": "実行されませんでした：理由は不明です。",
  "engines.state.unknown": "状態は不明です",
  "engines.state.toolsAsText":
    "直前の応答で、ツール呼び出しを使わずにテキストとして書き出しました。ツールに対応したモデルを選んでください",
  "engines.pill.working": "稼働中",
  "engines.pill.checking": "確認中",
  "engines.pill.limited": "上限",
  "engines.pill.outOfCredit": "クレジット切れ",
  "engines.pill.notAnswering": "応答なし",
  "engines.pill.signedOut": "ログアウト",
  "engines.pill.locked": "ロック中",
  "engines.pill.unknown": "不明",
  "engines.members.title": "誰が何を使うか",
  "engines.members.description":
    "各メンバーが試すエンジンと、その順番、そしてエンジンが使えなくなったときの動作です。変更はメンバーの次のメッセージから適用され、元に戻せます。",
  "engines.members.col.member": "メンバー",
  "engines.members.col.order": "エンジンの順番",
  "engines.members.col.switching": "エンジンが使えなくなったとき",
  "engines.order.note":
    "エンジンをドラッグして動かし、そのあと順番を保存します。別の選び方をしない限り、あなた自身のログインが先に来ます。移動によって無料または有料のエンジンがそれより前になる場合は、先に確認を求められます。",
  "engines.order.warnTitle.free_before_login":
    "無料のエンジンが、あなた自身のログインより先に応答します",
  "engines.order.warnTitle.paid_before_free_or_login":
    "有料のエンジンが、無料のエンジンやログインより前になります",
  "engines.order.warnText.free_before_login":
    "クラウドサービスの場合、このメンバーのメッセージはまずそのプロバイダーに送られ、保持される可能性があります。応答の品質も、あなたのログインより低くなる場合があります。",
  "engines.order.warnText.paid_before_free_or_login":
    "有料のエンジンは、その後ろのエンジンより先に応答するため、その応答には料金がかかる可能性があります。リストの先頭にある場合は、最初のメッセージからすべてのメッセージに料金がかかる可能性があります。有料のエンジンをオンにして上限を設定した後にのみ動作します。",
  "engines.order.newLabel": "新しい順番：",
  "engines.order.tick": "理解したうえで、この順番を使う",
  "engines.order.confirm": "確定",
  "engines.order.tickLabel": "理解したうえで、{name}にこの順番を使う",
  "engines.order.confirmLabel": "{name}の新しい順番を確定",
  "engines.order.cancelLabel": "{name}の新しい順番を取り消す",
  "engines.order.own": "あなたの順番：ログインが先頭ではありません",
  "engines.order.recommended": "推奨の順番を使う",
  "engines.order.recommendedLabel": "{name}に推奨の順番を使う",
  "engines.order.chipLabel": "{engine}、{total}件中{position}番目",
  "engines.order.dragHint":
    "ドラッグして移動します。キーボードの場合は、スペースで持ち上げ、矢印キーで移動、スペースで置き、Escでキャンセルします。",
  "engines.order.liftedAnnounce":
    "{engine}を持ち上げました。{total}件中{position}番目です。矢印キーで移動、スペースで置き、Escでキャンセルします。",
  "engines.order.movedAnnounce":
    "{engine}を{total}件中{position}番目に移動しました。",
  "engines.order.droppedAnnounce":
    "{engine}を{total}件中{position}番目に置きました。",
  "engines.order.cancelledAnnounce":
    "移動をキャンセルしました。{engine}は{total}件中{position}番目です。",
  "engines.order.save": "順番を保存",
  "engines.order.saveLabel": "{name}の新しい順番を保存",
  "engines.order.discard": "変更を取り消す",
  "engines.order.discardLabel": "{name}の順番の変更を取り消す",
  "engines.order.unsaved": "未保存",
  "engines.order.saveFailed": "順番を保存できませんでした。",
  "engines.claude.default": "サブスクリプションの既定",
  "engines.claude.effort.low": "低",
  "engines.claude.effort.medium": "中",
  "engines.claude.effort.high": "高",
  "engines.claude.effort.xhigh": "非常に高",
  "engines.claude.effort.max": "最大",
  "engines.claude.effortLabel": "思考の深さ",
  "engines.claude.note":
    "Claude Code のみです。サブスクリプションで使えないモデルを選ぶと、そのターンは Claude Code 自身のエラーで終わります。何かがオフになることはなく、「サブスクリプションの既定」を選べば元に戻ります。",
  "engines.claude.modelAria": "{name}のClaudeモデル",
  "engines.claude.effortAria": "{name}のClaudeの思考の深さ",
  "engines.claude.saved":
    "Claudeの選択を保存しました。次のメッセージから適用されます。",
  "engines.members.saveFailed": "選択を保存できませんでした。",
  "engines.members.undoFailed": "その変更を元に戻せませんでした。",
  "engines.mode.groupLabel": "{name}のエンジンが使えなくなったとき",
  "engines.mode.controlLabel": "{name}の{label}",
  "engines.mode.undoLabel": "{name}の変更を元に戻す",
  "engines.mode.automatic.label": "自動で切り替える",
  "engines.mode.automatic.effect":
    "エンジンが使えなくなると、次のエンジンが応答し、どれになったかをお知らせします。",
  "engines.mode.askFirst.label": "先に確認する",
  "engines.mode.askFirst.effect":
    "エンジンが使えなくなると、切り替える、待つ、別のエンジンを指定する、のどれにするかを確認します。",
  "engines.leftOut.line": "使用しません：{engine}（{why}）。",
  "engines.leftOut.locked": "この環境のファイルが許可していないため",
  "engines.leftOut.disabled": "オフになっているため",
  "engines.leftOut.paid_gateway":
    "有料のゲートウェイで、FreeDuet はまだ実行しないため",
  "engines.leftOut.metered_off": "有料のエンジンがオフになっているため",
  "engines.leftOut.cap_zero": "支出の上限がゼロのため",
  "engines.leftOut.refused_free":
    "無料ではないモデルが指定されており、FreeDuet は使いません。無料のモデルに変更してください",
  "engines.leftOut.refused_path":
    "アドレスが、このプロバイダーで FreeDuet が対応しているものではなく、FreeDuet は使いません。アドレスを変更してください",
  "engines.leftOut.not_set_up": "この環境で設定されていないため",
  "engines.leftOut.other": "動作しないため",
  "engines.chain.none": "今、このメンバーに応答できるエンジンはありません。",
  "engines.chain.one": "{engine}だけを試します。",
  "engines.chain.many": "{list}を試します。",
  "engines.chain.then": "、次に",
  "engines.pin":
    "この環境のファイルによって{engine}に固定されています。他のエンジンに切り替わることは決してありません。",
  "engines.alone":
    "このメンバーには{engine}だけが設定されているため、切り替え先はまだありません。選択は、切り替え先ができたときのために保持されます。",
  "engines.source.yours": "あなたの選択です。この環境のファイルでは：{mode}。",
  "engines.source.file": "この環境のファイルによります。",
  "engines.block.not_at_the_computer":
    "これらの変更は、FreeDuet が動いているコンピューターで行ってください。",
  "engines.block.not_paired_with_the_computer":
    "先に、このブラウザーを FreeDuet が動いているコンピューターとペアリングしてください。そこで `bash scripts/open.sh` を実行し、こちらでリンクを開きます。",
  "engines.block.agent_too_old":
    "これを変更するには FreeDuet を更新してください。",
  "engines.block.choices_unreadable":
    "あなたの選択を読み取れなかったため、この環境の設定が使われています。選んだ内容は失われていません。",
  "engines.saved": "保存しました。メンバーの次のメッセージから適用されます。",
  "engines.undone":
    "元に戻しました。以前の設定が、メンバーの次のメッセージから適用されます。",
  "engines.providers.title": "エンジンを追加",
  "engines.providers.description":
    "エンジンをオンにし、キーを貼り付けて「保存」を押し、続けて「テスト」を押します。変更は次のメッセージから適用されます。",
  "engines.providers.pickerLabel": "プロバイダー",
  "engines.providers.blurb.ollama":
    "あなた自身のコンピューターで動くモデルです。",
  "engines.providers.blurb.llamacpp":
    "あなた自身のコンピューターまたはネットワーク上の llama.cpp サーバーです。",
  "engines.providers.blurb.lmstudio":
    "あなた自身のコンピューター上の LM Studio のローカルサーバーです。",
  "engines.providers.blurb.freellmapi":
    "自分で動かすルーターで、多数のプロバイダーの無料枠を1つのアドレスにまとめます。",
  "engines.providers.blurb.groq":
    "高速なオープンモデルです。無料で、1日あたりの上限があります。",
  "engines.providers.blurb.google":
    "Gemini モデルです。無料で、上限があります。",
  "engines.providers.blurb.mistral":
    "無料プランの Mistral モデルです。上限があります。",
  "engines.providers.blurb.openrouter":
    "費用がかからないモデルだけです。:free で終わる ID、または openrouter/free です。",
  "engines.providers.blurb.cloudflare":
    "Cloudflare 上のオープンモデルです。無料で、1日あたりの枠があります。アドレスにはあなた自身のアカウントを入れてください。",
  "engines.providers.blurb.cerebras": "非常に高速なオープンモデルです。",
  "engines.providers.blurb.anthropic-api":
    "従量課金のクレジットで使う Claude です。",
  "engines.providers.tag.local": "ローカル",
  "engines.providers.tag.router": "上級者向け：自分のルーター",
  "engines.providers.tag.free": "無料（上限あり）",
  "engines.providers.tag.trial": "お試し（カードが必要）",
  "engines.providers.tag.paid": "有料",
  "engines.providers.cloudWarning":
    "このサービスに送られたデータは、あなたのコンピューターの外に出ます。",
  "engines.providers.routerWarning":
    "あなたのメッセージはルーターに送られ、ルーターはその中で有効にした無料のプロバイダーに転送します。メッセージはあなたのコンピューターの外に出て、それらのプロバイダーが保持する可能性があります。",
  "engines.providers.routerAdvanced":
    "上級者向けのオプションで、推奨の既定ではありません。このプロジェクトは、個人での実験専用だと自ら説明しています。FreeDuet はこれをインストールも実行もしません。プロバイダーのキーはその中に残り、FreeDuet が保持するのは、それが発行する1つのアクセストークンだけです。",
  "engines.providers.routerAddress":
    "そのルーター自身の既定のポート 3001 は FreeDuet が使っています。別のポートで動かし、アドレスの末尾に /v1 を付けてください。このコンピューター上なら http で構いません。このコンピューターの外では、あなた自身のネットワーク（LAN のアドレスまたは .local の名前）だけが受け付けられ、https が必要です。公開されたホストは拒否されます。",
  "engines.providers.address": "サーバーのアドレス",
  "engines.providers.loadList": "リストを読み込む",
  "engines.providers.saveSettings": "設定を保存",
  "engines.providers.test": "テスト",
  "engines.providers.freeModelsNote":
    "無料のモデルは頻繁に変わり、送った内容を保持する場合があります。",
  "engines.providers.freeModelsLoading":
    "ツールを使える無料モデルを読み込んでいます。",
  "engines.providers.freeModelsStale":
    "今は OpenRouter に接続できませんでした。これは最後に読み込まれたリストです。",
  "engines.providers.freeModelsFallback":
    "今は OpenRouter に接続できませんでした。無料のルーターだけが表示されます。",
  "engines.providers.freeRouterLabel":
    "openrouter/free（OpenRouter が無料モデルを選びます）",
  "engines.providers.keySaved": "キーを保存しました。二度と表示されません。",
  "engines.providers.keyPlaceholder": "ここにキーを貼り付け",
  "engines.providers.notOnKey":
    "まだオンになっていません。キーを貼り付けて「保存」を押してください。",
  "engines.providers.notOnSettings":
    "まだオンになっていません。モデルを選んで「設定を保存」を押してください。",
  "engines.providers.settingsSaved":
    "保存しました。次のメッセージから適用されます。",
  "engines.providers.keyRemoved": "キーを削除しました。エンジンはオフです。",
  "engines.providers.lockedOwnFile":
    "あなた自身のエンジンのファイルを書いているため、これらのカードは表示するだけです。変更はそのファイルで行ってください。",
  "engines.providers.users.paid":
    "支出の上限ができるまでオフです。それまで、FreeDuet は有料のエンジンを動かしません。",
  "engines.providers.users.trial":
    "無料枠はカードが必要なお試しのため、FreeDuet は無料のものとしては提供しません。オフのままです。",
  "engines.providers.users.members":
    "メンバー：はい、Claude のログインの後に使います。ヘルパー lite：はい。",
  "engines.providers.users.notYet":
    "メンバー：まだ使いません。ヘルパー lite：はい。",
  "engines.providers.check.ok": "応答しました。動作しています。",
  "engines.providers.check.key_rejected":
    "キーが受け付けられませんでした。確認して、もう一度保存してください。",
  "engines.providers.check.model_missing":
    "サーバーがそのモデルを認識しません。モデル名を確認してください。",
  "engines.providers.check.rate_limited":
    "上限またはクレジットを今は使い切っています。後でもう一度お試しください。",
  "engines.providers.check.other":
    "応答がなかったか、応答を理解できませんでした。",
  "engines.providers.check.busy":
    "提供元は今、混み合っています。しばらくしてからもう一度試すか、もっと軽いモデルを選んでください。",
  "engines.providers.refusal.paid":
    "このエンジンは有料です。利用上限が用意されるまで、ここでは有効にできません。",
  "engines.providers.refusal.trial_needs_card":
    "無料枠はカードが必要なお試しのため、無料としては扱いません。ここでは有効にできません。",
  "engines.providers.refusal.key_first":
    "先にキーを保存してください。何も変更していません。",
  "engines.providers.refusal.address_host":
    "このアドレスは使えません。キーは提供元自身のアドレスにだけ送られ、ローカルのエンジンはこのコンピューターか自分のネットワークにだけつながります。何も変更していません。",
  "engines.providers.refusal.members_shape":
    "このメンバーは選べません。何も変更していません。",
  "engines.providers.refusal.switch_on_first":
    "メンバーを選ぶ前に、エンジンをオンにしてください。何も変更していません。",
  "engines.providers.refusal.model_first":
    "先にモデルを選んでください。何も変更していません。",
  "engines.providers.refusal.address_first":
    "先にサーバーのアドレスを入力してください（Cloudflareでは自分のアカウントを含めます）。何も変更していません。",
  "engines.providers.refusal.address_shape":
    "このサーバーアドレスは正しくありません。何も変更していません。",
  "engines.providers.refusal.address_fixed":
    "この提供元のアドレスは変更できません。何も変更していません。",
  "engines.providers.refusal.model_shape":
    "このモデル名は正しくありません。何も変更していません。",
  "engines.providers.refusal.model_not_free":
    "ここで使えるのは無料モデルだけです。末尾が :free のもの、または openrouter/free です。何も変更していません。",
  "engines.providers.refusal.model_not_listed_free":
    "この提供元で使えるのは無料モデルだけです。Kilo Gateway では kilo-auto/free か末尾が :free のID、Z.ai では glm-4.7-flash か glm-4.5-flash です。何も変更していません。",
  "engines.providers.refusal.model_not_flash":
    "Google AI Studioで無料枠があるのはFlashモデル（例：gemini-3.8-flash）だけです。何も変更していません。",
  "engines.providers.refusal.key_shape":
    "キーのようには見えません。何も保存していません。",
  "engines.providers.refusal.no_key_needed": "このエンジンにキーは要りません。",
  "engines.providers.refusal.file_is_yours":
    "自分で書いたエンジンのファイルがあるため、このページでは手を加えません。変更はそのファイルで行ってください。",
  "engines.providers.refusal.unknown_provider":
    "そのような提供元はありません。",
  "engines.providers.refusal.invalid":
    "この変更は受け付けられません。何も変更していません。",
  "engines.providers.refusal.file_unreadable":
    "エンジンのファイルを読み込めませんでした。何も変更していません。",
  "engines.providers.refusal.file_not_written":
    "変更を保存できませんでした。何も変更していません。",
  "engines.providers.refusal.no_audit":
    "このインストールでは変更を記録できないため、何も変更していません。",
  "engines.providers.refusal.unreachable":
    "FreeDuetのエンジンサービスから応答がありませんでした。何も変更していません。",
  "engines.providers.freeNote":
    "「無料」は FreeDuet の表示で、プロバイダーの規約に基づいています。一部のプロバイダー（たとえば Google）は、プロジェクトで課金がオンになっていると料金を請求します。",
  "engines.providers.googleData":
    "Googleの無料枠では、送った内容がGoogleの製品の改善に使われたり、人に読まれたりすることがあります。EEA、スイス、英国では当てはまりません。",
  "engines.providers.liveNote":
    "Live モデル：音声モデルです。FreeDuet は話された回答の文字起こしを読み取り、音声は保存しません。",
  "engines.providers.blurb.kilo":
    "Kilo Gatewayを通して、多くの提供元の無料モデルを使えます。",
  "engines.providers.blurb.anonrouter":
    "前払いのクレジットで使った分だけ支払う、プライベートなAIモデルです。お金がかかるため、ここでは有効にできません。",
  "engines.providers.blurb.zai": "Z.aiの無料GLMモデルです。",
  "engines.providers.kiloData":
    "Kiloの無料モデルは、受け取った内容を記録してサービス改善に使う提供元で動くことがあります。メンバーはメールや個人情報を扱います。仕事が非公開のメンバーは選ばないでください。",
  "engines.providers.zaiData":
    "Z.aiのサーバーは中国にあります。FreeDuetはまだZ.aiのデータに関する規約を確認していません。",
  "engines.providers.useFor": "使用するメンバー",
  "engines.providers.useForNone":
    "これを使っているメンバーはまだいません。ヘルパー lite は使っています。作業をこのサービスに送ってよいメンバーにチェックを入れてください。",
  "engines.providers.warn.inbox": "あなたのメールをこのサービスに送ります。",
  "engines.providers.warn.concierge": "あなたの予約をこのサービスに送ります。",
  "engines.providers.modelsEmpty":
    "リストが空です。モデル名を入力してください。",
  "engines.providers.modelsLoaded": {
    one: "{count}件のモデルを読み込みました。ボックスから1つ選んでください。",
    other: "{count}件のモデルを読み込みました。ボックスから1つ選んでください。",
  },
  "engines.providers.switchOn": "{name}をオンにする",
  "engines.providers.changeFailed": "変更できませんでした。",
  "engines.providers.keySaveFailed": "キーを保存できませんでした。",
  "engines.providers.listFailed": "リストを読み込めませんでした。",
  "engines.providers.keyRemoveFailed": "キーを削除できませんでした。",
  "engines.providers.saveFailed": "保存できませんでした。",
  "engines.providers.testFailed": "テストを実行できませんでした。",
  "engines.tokens.title": "トークン",
  "engines.tokens.description":
    "各メンバーが各エンジンで使った量を、エンジン自身が報告したとおりに表示します。日付は UTC で数えます。",
  "engines.tokens.fallback": "トークン数を読み込めませんでした。",
  "engines.tokens.empty": "カウントされたターンはまだありません。",
  "engines.tokens.unavailable": "トークン数は今は利用できません。",
  "engines.tokens.problem":
    "カウントを保管しているファイルを読み取れなかったため、一部の数値が欠けている可能性があります。",
  "engines.tokens.notReported": "報告なし",
  "engines.tokens.col.engine": "エンジン",
  "engines.tokens.col.week": "過去7日間",
  "engines.tokens.allMembers": "全メンバー",
  "engines.tokens.note":
    "入力は、モデルに渡されたすべてのトークンを数えます（キャッシュされたものを含む）。各行はエンジンの試行回数を数えます。同じエンジンでの再試行は、もう一度数えられます。エンジンが何も報告しなかった試行は、時間だけを加え、トークンは加えません。時間はここで、各試行の開始から終了まで計測します。",
  "engines.tokens.savedWeek": "過去7日間の節約分",
  "engines.tokens.savedNote":
    "節約とは、無料のエンジン（クラウド上、またはあなた自身のコンピューター上）を通ったトークンのことです。Claude Code のサブスクリプションは定額で、有料のエンジンは料金がかかるため、どちらも含まれません。",
  "engines.tokens.currencyHelp":
    "金額をクリックすると、ユーロとドルが切り替わります。",
  "engines.tokens.reference":
    "{model} の定価（100万トークンあたり入力 {input}、出力 {output}、{date}）で計算。{euro} = {rate}（{rateDate}）。",
  "engines.tokens.under": "{amount}未満",
  "engines.tokens.nothingYet": "まだありません",
  "engines.tokens.plus": "＋{time}",
  "engines.tokens.toDollars": "{amount}。金額をドルで表示",
  "engines.tokens.toEuros": "{amount}。金額をユーロで表示",
  "engines.tokens.amount": "{amount}トークン",
  "engines.tokens.timeLocal": "あなた自身の GPU で{time}",
  "engines.tokens.timeCloud": "無料のクラウドエンジンで{time}",
  "engines.tokens.and": "と",
  "engines.tokens.timeTail": "{parts}、トークンは報告なし",
  "engines.tokens.cell": "入力 {input} · 出力 {output}",
  "engines.tokens.partial": "{total}回の試行のうち{reported}回が報告済み",
  "engines.dur.under": "1分未満",
  "engines.dur.min": "{minutes}分",
  "engines.dur.hourMin": "{hours}時間{minutes}分",
  "engines.usage.bySource": "発生元別",
  "engines.usage.byMember": "メンバー別",
  "engines.usage.time": "時間",
  "engines.usage.source.person": "あなた",
  "engines.usage.source.routine": "ルーティン",
  "engines.usage.source.handoff": "メンバー間",
  "engines.usage.source.other": "その他",
  "engines.usage.source.unknown": "以前（記録なし）",
  "engines.usage.title": "過去7日間の内訳",
  "engines.usage.note":
    "割合は、エンジンが報告したトークン（入力と出力の合計）に対するものです。「時間」を選んだ場合は、時間に対するものです。トークンを報告しなかった試行は、時間だけを加えます。「あなた」はあなた自身のメッセージ、「ルーティン」はルーティンとチェックイン、「メンバー間」は引き継ぎ、「その他」はそれ以外のすべて（たとえば環境自身の実行）です。",
  "engines.usage.nothing": "過去7日間にカウントされたものはありません。",
  "engines.usage.chartsFailed":
    "使用量のグラフを描画できませんでした。下の表には影響しません。",
  "engines.usage.restMembers": "その他のメンバー",
  "engines.usage.limitTitle": "プランの上限",
  "engines.usage.limitNone":
    "今、上限のために止められているエンジンはありません。",
  "engines.usage.limitNote":
    "プランの週間上限に対する割合は表示されません。サブスクリプションが FreeDuet にそれを報告しないためです。エンジンが上限に達したときだけ、そのことと、復帰の見込み時刻をお知らせします。",
  "engines.usage.limitFive": "直近5時間: {percent}、{time} にリセット",
  "engines.usage.limitFiveNoTime": "直近5時間: {percent}",
  "engines.usage.limitWeek": "週間: {percent}、{time} にリセット",
  "engines.usage.limitWeekNoTime": "週間: {percent}",
  "engines.usage.limitSeen": "{time} に取得",
  "engines.usage.limitOk": "上限の範囲内",
  "engines.usage.limitWarn": "上限に近づいています",
  "engines.usage.limitHit": "{time} まで上限に達しています",
  "engines.usage.limitHitNow": "上限に達しています",
  "engines.usage.range": "{from}〜{to}（UTC の日付）",
  "engines.usage.splitBy": "分け方",
  "engines.usage.measure": "指標",
  "engines.usage.perDay": "{title}：1日あたりの{metric}",
  "engines.usage.perDayUtc": "{title}：1日あたりの{metric}（UTC）",
  "engines.usage.day": "日付",
  // connections-begin
  "connections.connect": "接続",
  "connections.reconnect": "再接続",
  "connections.connected": "接続済み",
  "connections.teamAccount": "チームのアカウント",
  "connections.disconnect": "接続を解除",
  "connections.disconnecting": "接続を解除しています…",
  "connections.startFailed":
    "接続を開始できなかったため、何も接続されていません。もう一度お試しください。繰り返す場合は管理者に連絡してください。",
  "connections.list.auth.no-broker":
    "アプリの接続がまだ設定されていないため、何も記録されませんでした。管理者に設定を依頼してください。",
  "connections.list.auth.not-supported":
    "ここのアプリは、アプリのページの「接続」で一度だけ接続します。操作ごとに認可されることはありません。",
  "connections.list.auth.missing-handle":
    "そのリンクには、どの認可を完了するものかが書かれていないため、何も行われませんでした。アプリのページからやり直してください。",
  "connections.list.auth.no-attempt":
    "あなたが完了できる進行中の認可はありません。期限が切れたか、別のセッションで開始された可能性があります。アプリのページからやり直してください。",
  "connections.list.auth.vendor-unavailable":
    "{product} がその認可を完了しようとしたとき、アプリが応答しなかったため、何も記録されませんでした。少し待ってから、もう一度リンクをお試しください。",
  "connections.list.auth.not-your-authorization":
    "そのリンクは、進行中のあなたの認可と一致しないため、何も記録されませんでした。開始したタブで完了するか、アプリのページからやり直してください。",
  "connections.list.auth.not-finished":
    "その認可はまだ完了していないため、何も記録されませんでした。アプリで完了してから、もう一度リンクを開いてください。",
  "connections.list.auth.authorization-failed":
    "アプリがその認可を完了しなかったため、何も記録されませんでした。アプリのページからやり直してください。",
  "connections.list.auth.context-changed":
    "認可を開いている間にそのアプリのアカウントが変わったため、何も記録されませんでした。以前のアカウントに与えられたアクセスは削除されました。アプリのページからやり直してください。",
  "connections.list.auth.not-permitted":
    "そのアプリのアカウントはもう接続できないため、何も記録されませんでした。認可を開いている間に、あなたのアクセス権またはアプリの設定が変わりました。完了できるはずだった場合は、管理者に連絡してください。",
  "connections.list.auth.cancelled":
    "その認可は完了の途中で取り消されたため、何も記録されませんでした。それが与えたアクセスは削除されました。",
  "connections.list.auth.cancelled-left-live":
    "その認可は完了の途中で取り消されたため、何も記録されませんでした。それが与えたアクセスは削除できなかったため、取り消した操作をアプリが今も許可している可能性があります。削除するには、アプリのページでそのアプリの接続を解除し、もう一度接続して、必要なものだけを認可してください。",
  "connections.list.auth.not-recorded":
    "その認可を記録できなかったため、何も保存されませんでした。アプリのページからやり直してください。繰り返す場合は管理者に連絡してください。",
  "connections.list.description":
    "あなたのアシスタントがあなたとして使うアプリとアカウントです。開いて、接続または変更してください。",
  "connections.list.connectFailed":
    "そのアカウントを接続できませんでした。何も保存されていません。もう一度お試しください。",
  "connections.list.title": "あなたの接続",
  "connections.list.loading": "接続を読み込んでいます…",
  "connections.list.loadError":
    "あなたの接続を読み込めませんでした。ページを再読み込みしてください。繰り返す場合は管理者に連絡してください。",
  "connections.list.empty":
    "接続できるものはまだありません。管理者がアプリをオンにすると、ここに表示されます。",
  "connections.list.count": "使用中 {inUse}・全部で {total}",
  "connections.list.search": "接続を検索",
  "connections.list.noMatch": "「{query}」に一致するものはありません。",
  "connections.list.linksError":
    "GitHub と Slack を読み込めなかったため、一覧に表示されていません。ページを再読み込みしてください。",
  "connections.list.connectNamed": "{title}を接続",
  "connections.list.reconnectNamed": "{title}を再接続",
  "connections.app.landed": "{action}を認可しました。",
  "connections.app.pendingTitle": "アカウント",
  "connections.app.loadError":
    "この接続を読み込めませんでした。ページを再読み込みしてください。繰り返す場合は管理者に連絡してください。",
  "connections.app.appLoadError":
    "このアプリを読み込めませんでした。ページを再読み込みしてください。繰り返す場合は管理者に連絡してください。",
  "connections.app.notSetUp":
    "{title}はまだ設定されていません。誰かが接続するには、まず管理者がオンにする必要があります。",
  "connections.app.sharedDesc":
    "組織で共有されています。アシスタントはチームのアカウントとして動作します。",
  "connections.app.brokeredDesc":
    "アシスタントはこれをあなたとして使い、あなたに見えるものだけを見ます。",
  "connections.app.reassurance":
    "どのアシスタントも、これをあなたとして使えません。",
  "connections.app.tripPerAction": "下で、許可したい操作を認可してください。",
  "connections.app.tripConnect":
    "接続すると、アクセスを承認するために{title}に移動します。",
  "connections.app.connectedDesc":
    "あなたが許可したアシスタントは、あなたの{title}をあなたとして使います。接続を解除すると、そのアクセスはすべての場所で削除されます。",
  "connections.app.notYours":
    "このアプリは、あなた自身で接続するものではありません。",
  "connections.app.oneShared":
    "アシスタントは、このアプリに対して全員共通の、1つの共有アカウントを使います。",
  "connections.app.noApp": "{product}には、その名前のアプリはありません。",
  "connections.app.yourAccount": "あなたのアカウント",
  "connections.app.notAvailable":
    "まだ利用できません。先に管理者がオンにする必要があります。",
  "connections.app.connectedAsYou":
    "あなたが許可したアシスタントは、これをあなたとして使い、あなたに見えるものだけを見ます。",
  "connections.app.notConnected":
    "どのアシスタントも、これをあなたとして使えません。接続すると、アクセスを承認するために{vendor}に移動します。",
  "connections.app.disconnectedDone":
    "接続を解除しました。{product}は、あなたの{vendor}アカウントをもう使えません。",
  "connections.app.disconnectedUnconfirmed":
    "ここでは接続を解除しました。{vendor}は確認しなかったため、{vendor}アカウントのサードパーティーアクセスの設定でも{product}を削除してください。",
  "connections.app.accessDesc":
    "あなたが許可した内容を、{vendor}が記録したとおりに表示します。{product}が求めたものより少ない場合があります。",
  "connections.app.access": "アクセス",
  "connections.app.allowed": "許可済み",
  "connections.app.vendorDidntSay": "{vendor}からは情報がありませんでした。",
  "connections.identity.toolsDesc":
    "あなたのアシスタントが、あなたとしてリポジトリを読み取り、変更できるようにします。これは、上のアカウントとは別に接続します。",
  "connections.identity.tools": "ツール",
  "connections.identity.githubTools": "GitHub ツール",
  "connections.identity.notConnected": "未接続",
  "connections.mail.neverRun": "まだ実行されていません。",
  "connections.mail.lastRun": {
    one: "前回の実行 {when}：{count}件のメッセージ。合計 {total}件。",
    other: "前回の実行 {when}：{count}件のメッセージ。合計 {total}件。",
  },
  "connections.mail.on": "オン。{activity}",
  "connections.mail.off": "オフ",
  "connections.mail.switchOff": "オフにする",
  "connections.mail.switchOn": "オンにする",
  "connections.mail.delete": "削除",
  "connections.mail.lastProblem": "直近の問題：{error}",
  "connections.mail.description":
    "チャットで依頼した常設のルールです。アシスタントがこれを保持し、数分ごとに新しいメールに適用します。Gmail のフィルターではありません。ルールを削除しても、すでに行ったことは元に戻りません。",
  "connections.mail.title": "メールのルール",
  "connections.mail.search": "メールのルールを検索",
  "connections.mail.statusLabel": "ルールの状態",
  "connections.mail.allStatuses": "すべての状態",
  "connections.mail.optActive": "有効",
  "connections.mail.optPaused": "一時停止中",
  "connections.mail.active": "有効",
  "connections.mail.paused": "一時停止中",
  "connections.mail.noMatch": "これらの条件に一致するルールはありません。",
  "connections.mail.paging": {
    one: "{count}件のルールのうち {from}～{to}",
    other: "{count}件のルールのうち {from}～{to}",
  },
  "connections.mail.previous": "前へ",
  "connections.mail.next": "次へ",
  "connections.secret.aMember": "メンバー",
  "connections.secret.doneMemberCal":
    "接続しました。{name}が、あなたとして、あなたのメールとカレンダーを読めるようになりました。",
  "connections.secret.doneMember":
    "接続しました。{name}が、あなたとして、あなたのメールを読めるようになりました。",
  "connections.secret.doneBotsCal":
    "接続しました。あなたが許可したアシスタントが、あなたとして、あなたのメールとカレンダーを読めるようになりました。",
  "connections.secret.doneBots":
    "接続しました。あなたが許可したアシスタントが、あなたとして、あなたのメールを読めるようになりました。",
  "connections.secret.notAvailable":
    "まだ利用できません。先に管理者がオンにする必要があります。",
  "connections.secret.statusError":
    "接続済みかどうかを読み込めませんでした。ページを再読み込みしてください。繰り返す場合は管理者に連絡してください。",
  "connections.secret.yourAccount": "あなたのアカウント",
  "connections.secret.connectedCal":
    "{address}として接続しています。カレンダーも接続されています。あなたが許可したアシスタントは、これをあなたとして使います。",
  "connections.secret.connectedNoCal":
    "{address}として接続しています。カレンダーは接続されていません。あなたが許可したアシスタントは、これをあなたとして使います。",
  "connections.secret.notConnected":
    "どのアシスタントも、これをあなたとして使えません。Gmail を接続するには、下にアプリパスワードを貼り付けてください。",
  "connections.secret.useDifferent": "別のアプリパスワードを使う",
  "connections.secret.disconnected":
    "接続を解除しました。{product}は、あなたのメールやカレンダーをもう読めません。アプリパスワードが確実に使えなくなるよう、{url}でもそれを削除してください。",
  "connections.secret.formDesc":
    "Google で2つの手順を行い、表示されたものを貼り付けてください。Gmail が受け付けない限り、何も保存されません。",
  "connections.secret.connectTitle": "接続",
  "connections.secret.memberWillUse": "{name}がこのメールボックスを使います。",
  "connections.secret.step1Lead":
    "Google アカウントで2段階認証プロセスをオンにしてから、次の場所でアプリパスワードを作成します：",
  "connections.secret.step1Tail":
    "。名前を{product}にして、16文字をコピーしてください。",
  "connections.secret.step2Lead":
    "アシスタントにカレンダーも見せたい場合：Google カレンダーで設定を開き、あなたのカレンダーを選んで、次をコピーします：",
  "connections.secret.step2Link": "iCal 形式の非公開アドレス",
  "connections.secret.step2Tail": "。この手順は任意です。",
  "connections.secret.address": "あなたの Gmail アドレス",
  "connections.secret.password": "アプリパスワード",
  "connections.secret.passwordHint":
    "Google から渡された16文字です。スペースはあってもなくても構いません。普段のパスワードではありません。",
  "connections.secret.calendar": "カレンダーの非公開アドレス（任意）",
  "connections.secret.calendarHint":
    "このアドレスを知っている人は誰でもあなたのカレンダーを読めるため、パスワードと同じように慎重に保管されます。",
  "connections.secret.checking": "Gmail で確認しています…",
  "connections.secret.canDoTitle": "アシスタントができるようになること",
  "connections.secret.canDoDesc":
    "アプリパスワードはメールボックス全体を開くため、何ができるようになるかを知っておく価値があります。",
  "connections.secret.canDo":
    "アシスタントは、あなたのメールを検索して読み、カレンダーを見ることができます。何かを削除、移動、ラベル付けすることはできません。返信は、あなたが承認した後にだけ、そしてそのメッセージにすでにいる人にだけ送られます。接続はいつでも解除でき、アプリパスワードも Google でいつでも削除できます。",
  "connections.mode.goesShared": "共有アカウントの接続が解除されます。",
  "connections.mode.goesNoShared": "共有アカウントは接続されていません。",
  "connections.mode.goesPersonal": {
    one: "個人アカウント{count}件の接続が解除されます。",
    other: "個人アカウント{count}件の接続が解除されます。",
  },
  "connections.mode.makeShared": "{title}を共有にする",
  "connections.mode.makePersonal": "{title}を個人用にする",
  "connections.mode.titleShared": "{title}のアカウントを1つ共有しますか？",
  "connections.mode.titlePersonal":
    "全員にそれぞれの{title}アカウントを持たせますか？",
  "connections.mode.checking": "これで何が変わるかを確認しています…",
  "connections.mode.everyone":
    "このアプリでアシスタントを使う全員が、この1つのアカウントとして動作します。",
  "connections.cancel": "キャンセル",
  "connections.dir.description":
    "{name}のアプリディレクトリです。アプリを追加すると、そのツールをアシスタントが使えるようになります。何かが読み取られる前に、各自が自分のアカウントを接続する必要があります。",
  "connections.dir.appsTitle": "アプリ",
  "connections.dir.appsDesc":
    "名前で検索します。ここでは、これらのアプリを誰も審査していません。",
  "connections.dir.searchAria": "{name}のアプリを検索",
  "connections.dir.searchPlaceholder": "アプリ名で検索",
  "connections.dir.noMatch":
    "「{query}」に一致する{name}のアプリはありません。",
  "connections.dir.none": "{name}はアプリを返しませんでした。",
  "connections.dir.actions": {
    one: "{count}件の操作",
    other: "{count}件の操作",
  },
  "connections.dir.added": "追加済み",
  "connections.dir.adding": "追加しています…",
  "connections.dir.add": "追加",
  "connections.grants.consentFailed":
    "{product}が同意のリンクなしで応答したため、何も認可されませんでした。もう一度お試しください。繰り返す場合は管理者に連絡してください。",
  "connections.grants.title": "操作",
  "connections.grants.readError":
    "このアカウントが今何を許可しているかを読み取れませんでした。",
  "connections.grants.retry": "再試行",
  "connections.grants.description":
    "各操作が求める権限ごとにまとめています。同意画面に表示される内容と一致します。",
  "connections.grants.search": "操作を検索",
  "connections.grants.wholeApp": "このアプリのすべてを、まとめて承認",
  "connections.grants.noPermission": "それ自体の権限は求めません",
  "connections.grants.needs": "{scopes}が必要です",
  "connections.grants.authorize": "認可",
  "connections.grants.hidden": {
    one: "認可されていない操作があと{count}件あります。検索して探してください。",
    other:
      "認可されていない操作があと{count}件あります。検索して探してください。",
  },
  "connections.grants.noMatch": "その検索に一致する操作はありません。",
  "connections.grants.before": "{action}を認可する前に",
  "connections.grants.continue": "同意に進む",
  "connections.grants.notRequired": "認可は不要です。",
  "connections.grants.authorized": "認可済みです。",
  "connections.grants.notYet": "まだ認可されていません。",
  "connections.grants.notYetAdmin":
    "まだ認可されていません。管理者が認可できます。",
  "connections.grants.missing":
    "{missing}が足りません。管理者が設定する必要があります。認可しても解決しません。",
  "connections.grants.missingSetting":
    "設定が足りません。管理者が設定する必要があります。認可しても解決しません。",
  "connections.grants.unknown": "今はこれを読み取れませんでした。{reason}",
  "connections.row.connectKey":
    "このアプリはサインインのページではなくキーで接続するため、何も接続されませんでした。ページを再読み込みして、もう一度「接続」を押してください。",
  "connections.row.noAuth":
    "{title}にアカウントは不要です。それを持つアシスタントは、そのまま使えます。",
  "connections.row.verified":
    "あなたのキーで接続しています。最終確認：{date}。",
  "connections.row.failedCheck":
    "あなたのキーは、{title}での確認に通りませんでした。キーが原因か、{title}自体が原因の可能性があります。アカウントは接続されたままです。「再確認」を押してもう一度試すか、接続を解除して新しいキーで接続してください。",
  "connections.row.noSafeCheck":
    "あなたのキーで接続しています。{title}では確認されていません。当時、{title}にはキーを安全に確認する方法がありませんでした。これはアプリの事情であり、あなたのキーの問題ではありません。",
  "connections.row.unchecked":
    "あなたのキーで接続しています。{title}では確認されていません。",
  "connections.row.keyStillWorks":
    "接続を解除しました。あなたのキーは{title}ではまだ有効です。すべてのアクセスを止めるには、そこでキーを変更してください。",
  "connections.row.asksForKey":
    "{title}は、すでにお持ちのキーで接続します。「接続」を押すと入力を求められます。",
  "connections.row.signedIn": "{title}でサインインしています。{description}",
  "connections.row.yourAccount": "あなたのアカウント",
  "connections.row.keyMissing": "キーがありません",
  "connections.row.recheck": "再確認",
  "connections.row.rechecking": "確認しています…",
  "connections.row.perAction": "操作ごとに承認",
  "connections.row.connectYour": "あなたのアカウントを接続",
  "connections.row.checkingNeeds": "アプリに必要なものを確認しています…",
  "connections.row.noNeeds":
    "このアプリに必要なものを確認できませんでした。閉じて、もう一度お試しください。",
  // connections-end
  // computer-begin
  "computer.tool.readPage": "ページを読み取りました",
  "computer.tool.readPageCount": {
    one: "操作できるものが{count}件",
    other: "操作できるものが{count}件",
  },
  "computer.tool.filledIn": "入力しました",
  "computer.tool.choseIn": "選択しました",
  "computer.tool.clicked": "クリックしました",
  "computer.tool.pressed": "押しました",
  "computer.tool.listedFiles": "ファイルを一覧表示しました",
  "computer.tool.itemsInWorkspace": {
    one: "ワークスペースに{count}件",
    other: "ワークスペースに{count}件",
  },
  "computer.tool.nothingSaved": "まだ何も保存されていません",
  "computer.tool.readFile": "ファイルを読み取りました",
  "computer.tool.ranCommand": "コマンドを実行しました",
  "computer.tool.addedToFile": "ファイルに追記しました",
  "computer.tool.savedFile": "ファイルを保存しました",
  "computer.tool.scrolled": "スクロールしました",
  "computer.signIn.waiting": "ログインを待っています",
  "computer.signIn.signedIn": "ログイン済み",
  "computer.signIn.failed": "ログインは完了しませんでした",
  "computer.signIn.open": "非公開のログインを開く",
  "computer.signIn.dialogTitle": "{site}にログイン",
  "computer.signIn.dialogBody":
    "この会話ではなく、アシスタントのブラウザに送られます。",
  "computer.output.truncated": "出力が長すぎました。ここはその末尾です。",
  "computer.output.nothing": "何も出力されませんでした。",
  "computer.output.timedOut": "実行時間が長すぎたため、停止されました。",
  "computer.output.exitCode": "終了コード {code}。",
  "computer.activity.ran": "実行",
  "computer.activity.read": "読み取り",
  "computer.activity.saved": "保存",
  "computer.activity.listed": "一覧表示",
  "computer.activity.workspace": "ワークスペース",
  "computer.activity.refused": "境界によって拒否されました。",
  "computer.activity.empty":
    "まだ何もありません。アシスタントが実行したコマンドや読み取ったファイルがここに表示されます。",
  "computer.control.handBack": "操作を戻す",
  "computer.control.take": "操作を引き継ぐ",
  "computer.control.finishing": "現在の操作を終えています…",
  "computer.control.close": "コンピューターを閉じる",
  "computer.control.open": "コンピューターを開く",
  "computer.panel.sidebar": "コンピューターのサイドバー",
  "computer.live.cantShow": "画面を表示できませんでした。",
  "computer.live.drivingLabel":
    "アシスタントの画面です。操作権はあなたにあります。ここでクリックや入力ができます。",
  "computer.live.label": "アシスタントの画面（ライブ）",
  "computer.view.aPage": "ページ",
  "computer.view.openedDuring":
    "このターンで開かれました。その後、画面は変わっています。",
  "computer.view.noPage": "このターンではページは開かれませんでした。",
  "computer.view.cantShow": "今は画面を表示できません",
  "computer.view.cantShowHelp":
    "アシスタントはまだ作業中かもしれません。何度も起きる場合は、管理者にコンピューターの確認を依頼してください。",
  "computer.view.blank": "アシスタントはまだページを開いていません。",
  "computer.view.waiting": "アシスタントの画面を待っています…",
  "computer.view.unavailable": "今は画面を利用できません。",
  "computer.view.alt": "アシスタントが見ているもの",
  "computer.view.open": "アシスタントの画面を全サイズで開く",
  "computer.view.youHaveControl": "操作権はあなたにあります",
  "computer.view.botNeedsYou": "アシスタントがあなたを必要としています。",
  "computer.view.cancelRequest": "リクエストをキャンセル",
  "computer.view.finishingBot":
    "操作権をお渡しする前に、アシスタントの現在の操作を終えています…",
  "computer.view.recovery":
    "操作権があなたにある間に、コンピューターが停止しました。操作を引き継いでページを確認し、アシスタントに戻してください。",
  "computer.view.interrupted":
    "誰かが操作を引き継ぐ前に、コンピューターが停止しました。アシスタントがまだ必要なら、もう一度尋ねます。",
  "computer.view.secretNeedsHost": "{host}で{what}が必要です",
  "computer.view.secretNeedsPage": "このページで{what}が必要です",
  "computer.view.secretType": "ここに入力すると、ページに入ります。",
  "computer.view.secretPlaceholder": "アシスタントには決して表示されません",
  "computer.view.secretGoesHost":
    "{host}に直接送られます。{product}がそれを見ることは決してありません。",
  "computer.view.secretGoesPage":
    "ページに直接送られます。{product}がそれを見ることは決してありません。",
  "computer.view.sending": "送信しています…",
  "computer.view.send": "ページに送信",
  "computer.view.checking": "誰に操作権があるか確認しています…",
  "computer.view.drivingOpen":
    "操作権はあなたにあります。画面を開くと、クリックや入力ができます。",
  "computer.view.botHas": "操作権はアシスタントにあります。",
  "computer.view.dialog": "アシスタントの画面",
  "computer.view.close": "アシスタントの画面を閉じる",
  "computer.view.turnAlt": "このターンで開かれていたもの",
  "computer.view.finishingYou":
    "操作権をお渡しする前に、現在の操作を終えています…",
  "computer.view.drivingClick":
    "操作権はあなたにあります。ページ上でクリックや入力ができます。",
  "computer.handoff.noCall":
    "この引き継ぎのツール呼び出しは、この会話にありません。",
  "computer.handoff.answered": "このツール呼び出しには、すでに応答があります。",
  "computer.handoff.running": "このタスクはすでに実行中です。",
  "computer.handoff.unreachable":
    "コンピューターに接続できませんでした。再試行して再開してください。",
  "computer.handoff.couldntResume": "タスクを再開できませんでした。",
  "computer.handoff.waiting":
    "このブラウザの引き継ぎが終わるのを待っています。",
  "computer.handoff.paused": "この会話でブラウザのタスクが一時停止しています。",
  "computer.handoff.stopWaiting": "待つのをやめる",
  "computer.handoff.resume": "タスクを再開",
  "computer.demo.everyWeekday": "平日の毎日 09:00",
  "computer.demo.everyDay": "毎日 09:00",
  "computer.demo.everyMonday": "毎週月曜日 09:00",
  "computer.demo.everyHour": "毎時",
  "computer.demo.scheduled":
    "スケジュールしました。/{slug} の次回の実行：{when}。",
  "computer.demo.seeRoutines": "ルーティンを見る",
  "computer.demo.when": "実行する時刻（{timezone}）",
  "computer.demo.custom": "カスタムのcron式",
  "computer.demo.cron": "Cron（分 時 日 月 曜日）",
  "computer.demo.reportIn": "報告先",
  "computer.demo.onlyConversation": "このアシスタントの唯一の会話",
  "computer.demo.inputs": "実行ごとの入力（任意）",
  "computer.demo.title": "ブラウザの作業手順を教える",
  "computer.demo.intro":
    "操作を引き継ぎ、手順を記録して、作成されたスキルの下書きを確認します。入力した値と画像は記録されません。記録は10分後に停止します。",
  "computer.demo.recording": {
    one: "{title}を記録中 · {count}ステップ",
    other: "{title}を記録中 · {count}ステップ",
  },
  "computer.demo.left": "残り{time}",
  "computer.demo.limitReached": "時間の上限に達しました。停止しています…",
  "computer.demo.stop": "記録を停止",
  "computer.demo.name": "作業手順の名前",
  "computer.demo.namePlaceholder": "請求書を探す",
  "computer.demo.record": "手順を記録",
  "computer.demo.takeControl":
    "ブラウザの操作を引き継ぐと、記録を始められます。",
  "computer.demo.entry": {
    one: "{title} · {count}ステップ",
    other: "{title} · {count}ステップ",
  },
  "computer.demo.stoppedAtLimit": "10分の上限で停止しました",
  "computer.demo.edit": "/{slug} を編集",
  "computer.demo.runSchedule": "スケジュールして実行",
  "computer.demo.reviewDraft": "スキルの下書きを確認",
  "computer.demo.reviewTitle": "スキルを確認して編集",
  "computer.demo.reviewHelp":
    "入力の名前を変えて、結果がどうあるべきかを書いてください。",
  "computer.demo.saveUse": "保存してこのアシスタントで使う",
  "computer.demo.couldntSave": "スキルを保存できませんでした。",
  "computer.demo.ready":
    "/{slug} はこのアシスタントで使えます。会話で入力内容を添えて入力するか、「スケジュールして実行」を選んでルーティンにしてください。",
  // computer-end
  // onboarding-begin (D181 stage 2o)
  "onboarding.welcome": "{product}へようこそ",
  "onboarding.welcomeLabel": "アシスタントにタスクを任せるメッセージ欄",
  "onboarding.welcomeHandOff": "アシスタントのチームにタスクを任せましょう",
  "onboarding.computerTitle":
    "どのアシスタントも自分のコンピューターを持っています",
  "onboarding.rosterTitle": "アシスタントを選ぶか、自分で作る",
  "onboarding.rosterLabel": "アシスタント一覧：{list}、そして自分で作る1つ",
  "onboarding.rosterExample": "例",
  "onboarding.rosterAvailable": "利用可能",
  "onboarding.exampleTag": "例",
  "onboarding.ownBot": "あなた専用のアシスタント",
  "onboarding.localTitle": "データの保存先",
  "onboarding.localKeptIntelligence":
    "会話と記憶はCopilotKit Intelligenceに保存されます。ご自身でホストしない限り、CopilotKitのクラウドです。",
  "onboarding.localKeptDatabase":
    "会話と記憶は、同じデータベースに残ります。ホスト型の記憶サービスには何も送られません。",
  "onboarding.localBody":
    "アシスタントと設定は、このインストールのデータベースに保存されます。{kept}依頼した内容はAIモデルに送られます。",
  "onboarding.telemetryOff":
    "このインストールではテレメトリーがオフなので、CopilotKitに利用イベントは送られません。",
  "onboarding.telemetryOn":
    "CopilotKitは利用イベントも受け取ります。オフにするには DO_NOT_TRACK=1 を設定してください。",
  "onboarding.agentsTitle": "すでにあるエージェントを持ち込む",
  "onboarding.agentsBody":
    "AG-UIのエージェントなら、どれでもアシスタントとして参加できます。「アシスタント」から「新しいアシスタント」で追加してください。",
  "onboarding.frameworksLabel":
    "アシスタントとして使えるフレームワーク：{list}",
  "onboarding.moreOpenBot":
    "{product}のもとになっている、セルフホスト型のアシスタント。",
  "onboarding.moreOpenMuse":
    "専用のブラウザとファイルを持つ個人用エージェント。iOS、Android、ウェブで使えます。",
  "onboarding.moreOpenDots":
    "テキスト、通話、Slackに対応した、常時稼働の同僚。",
  "onboarding.orgTitle": "組織向けにデプロイする",
  "onboarding.orgBody":
    "コンテナイメージを1つ実行するか、EKS、GKE、AKS向けのHelmチャートを使います。メンバーはGoogle、Microsoft、Oktaでログインします。エンタープライズ向けのデプロイは、現在アーリーアクセスで利用できます。",
  "onboarding.earlyAccess": "アーリーアクセスを申し込む",
  "onboarding.moreFrom": "CopilotKitのその他の製品",
  "onboarding.setupTitle": "設定を確認",
  "onboarding.setupBody":
    "準備できているものと、設定が必要なものを確認します。",
  "onboarding.continue": "続ける",
  "onboarding.notNow": "今はしない",
  "onboarding.gmailFailed":
    "Gmailとカレンダーに接続できませんでした。もう一度お試しください。",
  "onboarding.start": "{product}を使い始める",
  "onboarding.checklist.noStart":
    "接続を開始できませんでした。もう一度お試しください。",
  "onboarding.checklist.checking": "確認しています…",
  "onboarding.checklist.checkAgain": "もう一度確認",
  "onboarding.checklist.recheckFailed":
    "もう一度確認できませんでした。もう一度お試しください。",
  "onboarding.checklist.readFailed":
    "設定を確認できませんでした。もう一度確認するか、先に進んで、あとで「設定」から確認してください。",
  "onboarding.checklist.aria": "セットアップ",
  "onboarding.checklist.unchecked": {
    one: "{count}件はまだ確認されていません。",
    other: "{count}件はまだ確認されていません。",
  },
  "onboarding.checklist.allSet": "すべて設定済みです。",
  "onboarding.checklist.gaps": {
    one: "{count}件の設定が必要です",
    other: "{count}件の設定が必要です",
  },
  "onboarding.checklist.required": {
    one: "{count}件は必須です",
    other: "{count}件は必須です",
  },
  "onboarding.checklist.gapsRequired": "{gaps}。うち{required}。",
  "onboarding.checklist.optional": {
    one: "{gaps}。それがなくても{product}は動きます。",
    other: "{gaps}。それがなくても{product}は動きます。",
  },
  "onboarding.checklist.notifTitle": "通知",
  "onboarding.checklist.notifBrowser":
    "あなたの入力が必要になると、{product}がこのブラウザでお知らせします。",
  "onboarding.checklist.notifPhone":
    "あなたの入力が必要になると、{product}がスマートフォンでお知らせします。",
  "onboarding.checklist.notifBlocked":
    "このサイトではブロックされています。ブラウザのサイト設定で通知を許可してください。",
  "onboarding.checklist.notifUnsupported":
    "このブラウザは通知を表示できません。",
  "onboarding.checklist.notifWithout":
    "通知がないと、あなたの対応が必要なことは、画面を見たときにしか分かりません。",
  "onboarding.checklist.requiredTag": "必須",
  "onboarding.checklist.ready": "準備完了",
  "onboarding.checklist.notChecked": "未確認",
  "onboarding.checklist.needsSetup": "設定が必要",
  "onboarding.checklist.guide": "セットアップガイド",
  "onboarding.checklist.later": "あとから「接続」で接続できます。",
  "onboarding.checklist.connecting": "接続しています…",
  "onboarding.checklist.connect": "接続",
  "onboarding.checklist.turnOn": "オンにする",
  "onboarding.checklist.openPage": "{link}を開いてください。",
  "onboarding.checklist.setNames":
    "{names}を設定してから、{product}を再起動してください。",
  "onboarding.checklist.orAdd": "または、{link}で追加してください。",
  "onboarding.checklist.and": "と",
  "newbot.title": "新しいアシスタント",
  "newbot.addressMissing": "エージェントのアドレスを入力してください。",
  "newbot.cancel": "キャンセル",
  "newbot.back": "戻る",
  "newbot.checking": "確認しています…",
  "newbot.creating": "作成しています…",
  "newbot.create": "作成",
  "newbot.continue": "続ける",
  "newbot.ready": "{name}の準備ができました",
  "newbot.takingYou": "移動しています…",
  "newbot.private": "非公開",
  "newbot.privateLine": "あなただけが見て、話しかけられます。",
  "newbot.public": "公開",
  "newbot.publicLine": "{product}の全員が見つけて使えます。",
  "newbot.name": "名前",
  "newbot.namePlaceholder": "経費レビュー",
  "newbot.titleLabel": "肩書き",
  "newbot.optional": "任意",
  "newbot.titlePlaceholder": "財務オペレーション",
  "newbot.titleHelp": "名前の下に表示される短い言葉です。",
  "newbot.instructions": "指示",
  "newbot.role": "役割",
  "newbot.instructionsPlaceholder":
    "領収書を確認し、経費を分類し、精算レポートを用意します。",
  "newbot.instructionsHelpHere":
    "どう動くかを書きます。空欄にすると、何でも手伝います。",
  "newbot.instructionsHelpOther": "エージェント自身の指示に追加されます。",
  "newbot.whoCanSee": "誰が見られるか",
  "newbot.whereRun": "アシスタントをどこで動かしますか？",
  "newbot.runHere": "ここで動かす",
  "newbot.runHereLine":
    "{product}が代わりに動かします。設定は不要で、すぐに始められます。",
  "newbot.runHereOff":
    "まだ利用できません。先に管理者がオンにする必要があります。",
  "newbot.orConnect": "または、自分で動かしているものに接続",
  "newbot.whereReached": "どこから接続できますか？",
  "newbot.address": "エージェントのアドレス",
  "newbot.addressHelp":
    "AG-UIに対応したエージェントなら何でも使えます。{product}がそれに接続するので、{product}のサーバーから到達できる必要があります。",
  "newbot.key": "キー",
  "newbot.keyHelp":
    "リクエストのたびに {header} ヘッダーとして送られ、暗号化して保存されます。",
  "make.kind.design-system": "デザインシステム",
  "make.plain.design-system": "デザインシステム",
  "make.starter.design-system": "…のデザインシステムを作って",
  "make.kind.design": "デザイン",
  "make.plain.design": "デザイン",
  "make.starter.design": "…のデザインを作って",
  "make.kind.dashboard": "ダッシュボード",
  "make.plain.dashboard": "ダッシュボード",
  "make.starter.dashboard": "…のダッシュボードを作って",
  "make.kind.slides": "スライド",
  "make.plain.slides": "スライド",
  "make.starter.slides": "…についてのスライド資料を作って",
  "make.kind.doc": "ドキュメント",
  "make.plain.doc": "ドキュメント",
  "make.starter.doc": "…についてのドキュメントを書いて",
  "make.kind.page": "ウェブページ",
  "make.plain.page": "ウェブページ",
  "make.starter.page": "…についてのウェブページを作って",
  "make.all": "すべて",
  "make.byName": "{name}があなたのために作ったもの。",
  "make.byBots": "アシスタントがあなたのために作ったもの。",
  "make.savedUpNext": "タスクの「次にやること」に保存しました。",
  "make.loadError":
    "作成されたものを読み込めませんでした。ページを再読み込みしてください。",
  "make.empty": "まだ何も作られていません。",
  "make.emptyHelp":
    "＋をタップして作るものを選びます。{name}が作ったものがここに表示されます。",
  "make.yourBot": "あなたのアシスタント",
  "make.noneOfKind": "{kind}はまだありません。＋をタップして作ってみましょう。",
  "make.listAria": "あなたのために作成",
  "make.question": "{name}に何を作ってもらいますか？",
  "make.show": "表示",
  "make.making": "{kind}を作成しています",
  "make.starting": "開始しています…",
  "make.close": "閉じる",
  "make.whatToMake": "作るもの",
  "make.makeKind": "{kind}を作る",
  "make.something": "何かを作る",
  "upnext.yourBot": "あなたのアシスタント",
  "upnext.cancel": "キャンセル",
  "upnext.cancelNamed": "{title}をキャンセル",
  "upnext.aria": "次にやること",
  "upnext.comingUp": "これから",
  "upnext.loadError":
    "「次にやること」を読み込めませんでした。ページを再読み込みしてください。",
  "upnext.noMatch": "「{query}」に一致するものはありません。",
  "upnext.started": "開始しました。{name}が取り組んでいます。",
  "upnext.activityError":
    "{name}が予定していることを読み込めませんでした。ページを再読み込みしてください。",
  "upnext.fromApp": "{app}から",
  "upnext.aConnectedApp": "接続済みのアプリ",
  "upnext.youAsked": "あなたの依頼",
  "upnext.hideNamed": "{title}を非表示にする",
  "upnext.startNamed": "{title}を開始",
  "upnext.hide": "非表示",
  "upnext.start": "開始",
  "upnext.conversationsError":
    "会話を読み込めませんでした。ページを再読み込みしてください。",
  "upnext.plateTitle": "何かお引き受けできることはありますか？",
  "upnext.plateBody":
    "メールとカレンダーを見て、私が対応できることを探します。",
  "upnext.checks": "確認する内容",
  "upnext.looking": "探しています…",
  "upnext.showMe": "見せてください",
  "upnext.nothingNew": "今は新しいものはありません。引き続き確認します。",
  "upnext.checkFailed": "今は確認できませんでした。もう一度お試しください。",
  "upnext.slow": "時間がかかっています。新しいタスクはここに表示されます。",
  "upnext.suggestTitle": "{name}にタスクを提案してもらう",
  "upnext.suggestBody":
    "接続済みのアプリを1時間ごとに確認し、あなたの対応が必要なときに連絡します。読み取りしかできません。",
  "upnext.turnOn": "オンにする",
  "memory.err.load": "記憶を読み込めませんでした",
  "memory.err.sources": "記憶のソースを読み込めませんでした",
  "memory.err.actions": "接続済みアプリのアクションを読み込めませんでした",
  "memory.err.create": "この事実を覚えられませんでした",
  "memory.err.update": "記憶を更新できませんでした",
  "memory.err.delete": "この記憶を忘れられませんでした",
  "memory.err.addSource": "このソースを追加できませんでした",
  "memory.err.changeSource": "このソースを変更できませんでした",
  "memory.fact.button": "事実を覚えさせる",
  "memory.fact.help":
    "あなたのすべてのアシスタントがそれを知ることになります。",
  "memory.fact.label": "アシスタントに知っておいてほしいこと",
  "memory.fact.placeholder": "会議は午前中が好みです。",
  "memory.fact.cancel": "キャンセル",
  "memory.fact.remember": "覚える",
  "memory.list.title": "あなたの記憶",
  "memory.list.yourBot": "あなたのアシスタント",
  "memory.list.empty":
    "まだ記憶はありません。「事実を覚えさせる」で追加できます。",
  "memory.list.inIntelligence": "Intelligenceに保存",
  "memory.list.off": "オフ",
  "memory.list.formedBy": "{name}が形成",
  "memory.list.formedByReview": "{name}が形成 · 確認が必要",
  "memory.list.importedReview": "インポート済み · 確認が必要",
  "memory.list.reviewed": "確認済み",
  "memory.list.fromSource": "{source}から",
  "memory.list.aConversation": "会話",
  "memory.list.readAt": "、{when}に読み取り",
  "memory.list.openRecord": "レコードを開く",
  "memory.list.edit": "編集",
  "memory.list.confirm": "確認",
  "memory.list.forget": "忘れる",
  "memory.list.useAria": "この記憶を使う：{text}",
  "memory.list.editTitle": "記憶を編集",
  "memory.list.memory": "記憶",
  "memory.list.save": "保存",
  "routines.day.today": "今日",
  "routines.day.tomorrow": "明日",
  "routines.untitled": "ルーティン",
  "routines.blk.done": "完了",
  "routines.blk.failed": "失敗",
  "routines.blk.running": "実行中",
  "routines.blk.pending": "実行時刻になったが、まだ記録されていない",
  "routines.blk.missed": "実行されなかった",
  "routines.blk.summary": "{day}に{count}回実行、約{minutes}分おき",
  "routines.blk.doneOf": "{count}回中{done}回が完了",
  "routines.nextRun": "次回の実行：{when}（{zone}）。",
  "routines.nextRunHere":
    "{line}あなたのタイムゾーン（{zone}）では{when}です。",
  "routines.err.runs": "このルーティンの実行履歴を読み込めませんでした。",
  "routines.err.list": "ルーティンを読み込めませんでした。",
  "routines.err.change": "そのルーティンを変更できませんでした。",
  "routines.err.start": "そのルーティンを開始できませんでした。",
  "routines.err.calendar": "今後の実行予定を読み込めませんでした。",
  "routines.err.history": "実行履歴を読み込めませんでした。",
  "proactive.err.settings": "バックグラウンドリサーチを読み込めませんでした",
  "proactive.err.suggestions": "提案を読み込めませんでした",
  "proactive.err.suggestion": "この提案を読み込めませんでした",
  "proactive.err.turnOn": "バックグラウンドリサーチをオンにできませんでした",
  "proactive.err.change": "バックグラウンドリサーチを変更できませんでした",
  "proactive.err.run": "バックグラウンドリサーチを開始できませんでした",
  "proactive.err.remove": "バックグラウンドリサーチを削除できませんでした",
  "proactive.err.start": "この提案を開始できませんでした",
  "proactive.err.dismiss": "この提案を閉じられませんでした",
  "demo.err.load": "実演を読み込めませんでした",
  "demo.err.start": "記録を開始できませんでした",
  "demo.err.stop": "記録を停止できませんでした",
  "demo.err.draft": "スキルの下書きを作成できませんでした",
  "demo.err.publish":
    "スキルは保存されましたが、その実演を関連付けられませんでした",
  "demo.err.delete": "実演を削除できませんでした",
  "demo.err.schedule": "このスキルをスケジュールできませんでした",
  "resp.err.load": "担当業務を読み込めませんでした",
  "resp.err.runs": "担当業務の実行履歴を読み込めませんでした",
  "resp.err.github": "GitHubのイベントソースを読み込めませんでした",
  "resp.err.create": "担当業務を作成できませんでした",
  "resp.err.update": "担当業務を更新できませんでした",
  "resp.err.change": "担当業務を変更できませんでした",
  "resp.err.connectGithub": "GitHubイベントに接続できませんでした",
  "resp.err.disconnectGithub": "GitHubイベントの接続を解除できませんでした",
  "resp.err.triggers": "トリガーを読み込めませんでした",
  "resp.err.addTrigger": "トリガーを追加できませんでした",
  "resp.err.secretChange": "トリガーのシークレットを変更できませんでした",
  "resp.err.secretRead": "トリガーのシークレットを読み取れませんでした",
  "resp.err.removeTrigger": "トリガーを削除できませんでした",
  "resp.err.changeTrigger": "トリガーを変更できませんでした",
  "claude.notConnected.title": "Claudeはまだ接続されていません",
  "claude.notConnected.body":
    "ログインはClaude自身のページで行います。FreeDuetがあなたのパスワードを見ることは決してありません。FreeDuetが動いているコンピューターのターミナルで、これを1回実行し、そこでログインしてから、「もう一度確認」を押してください。",
  "claude.notInstalled.title":
    "このコンピューターにはClaudeがまだインストールされていません",
  "claude.notInstalled.body":
    "FreeDuetが動いているコンピューターのターミナルでサービスを再ビルドしてから、「もう一度確認」を押してください。",
  "claude.outcome.connected":
    "Claudeに接続されました。メッセージをもう一度送ってください。",
  "claude.outcome.notConnected": "FreeDuetはまだログインを確認できません。",
  "claude.outcome.notInstalled":
    "このコンピューターには、まだClaudeがインストールされていません。",
  "claude.outcome.waiting":
    "FreeDuetはまだ判断できませんでした。少し待ってから、もう一度お試しください。",
  "claude.outcome.elsewhere":
    "Claudeの接続は、FreeDuetが動いているコンピューターで行います。",
  "claude.outcome.hosted": "このFreeDuetは、Claudeのプランには接続しません。",
  "claude.outcome.noEngine": "FreeDuetのエンジンが動いていません。",
  "claude.aria": "Claudeのプランを接続",
  "claude.checking": "確認中",
  "claude.checkAgain": "もう一度確認",
  "claude.sendAgain": "メッセージをもう一度送る",
  "claude.copied": "コピーしました",
  "claude.copy": "コマンドをコピー",
  // onboarding-end
  // working-start (D188)
  "working.region": "作業中",
  "working.nobody": "作業中：誰もいません",
  "working.ownTurn": "あなたに返信中",
  "working.for": "{duration}作業中",
  "working.underMinute": "1分未満",
  "working.minutes": { one: "{count}分", other: "{count}分" },
  "working.hours": { one: "{count}時間", other: "{count}時間" },
  "working.hoursMinutes": "{hours}時間{minutes}分",
  "working.seconds": "{seconds}秒",
  "working.signAgo": "最後の反応は{duration}前",
  "working.justStarted": "開始したばかり",
  "working.lastStep": "直前のステップ：{step}",
  "working.queued": "開始を待っています",
  "working.waiting": "あなたを待っています",
  "working.stuck": "止まっています：{duration}の間、反応がありません",
  "working.didNotFinish": "完了しませんでした",
  "working.done": "完了",
  "working.tryAgain": "もう一度試す",
  "working.ringWaiting": "{name}は同僚を待っています：{minutes}分",
  "working.ringStuck":
    "{name}は同僚を待っていて、止まっているようです：{minutes}分",
  "working.step.writing": "ファイルを書いています",
  "working.step.reading": "ファイルを読んでいます",
  "working.step.command": "コマンドを実行しています",
  "working.step.readPage": "ページを読んでいます",
  "working.step.usePage": "ページを操作しています",
  "working.step.searching": "検索しています",
  "working.step.mail": "メールを処理しています",
  "working.step.calendar": "カレンダーを確認しています",
  "working.step.asking": "同僚に尋ねています",
  "working.step.notes": "自分のメモを使っています",
  "working.step.picture": "画像を処理しています",
  "working.step.video": "動画を処理しています",
  "working.step.working": "作業しています",
  "working.checking": "誰が作業しているか確認しています…",
  "working.cantTell": "今は誰が作業しているか分かりません",
  "working.ringElsewhere":
    "{name}は同僚を待っています（別の会話からかもしれません）：{minutes}分",
  // working-end
  // files-start
  "files.preview": "プレビュー",
  "files.previewClose": "プレビューを閉じる",
  "files.previewLoading": "プレビューを準備しています…",
  "files.previewError": "そのファイルのプレビューを表示できませんでした。",
  "files.previewTooBig":
    "大きすぎてプレビューできません。ダウンロードしてください。",
  "files.previewOtherFiles":
    "このページは他のファイルを使っています。zipをダウンロードしてください。",
  "files.previewTextCut":
    "先頭の部分だけを表示しています。全体を読むには、ファイルをダウンロードしてください。",
  "files.previewFrame": "{name}のプレビュー",
  "files.previewNote":
    "このアプリを読み取れない閉じた枠の中に表示されます。それでもページはデータを外部に送れるため、プレビューにはパスワードや個人情報を絶対に入力しないでください。",
  "files.zip": "すべてをダウンロード（zip）",
  "files.zipping": "zipを準備しています…",
  "files.zipError": "zipを作成できませんでした。",
  "files.title": "ファイル",
  "files.lead":
    "{name}が out フォルダーに保存した完成した成果物です。ここでは読み取りとダウンロードしかできません。",
  "files.rowDescription":
    "{name}が保存した完成した成果物。各ファイルにダウンロードがあります",
  "files.empty":
    "まだ何もありません。{name}が完成した成果物を out フォルダーに保存すると、ここに表示されます。",
  "files.refresh": "更新",
  "files.refreshing": "更新しています…",
  "files.download": "ダウンロード",
  "files.downloading": "ダウンロードしています…",
  "files.loading": "ファイルを読み込んでいます…",
  "files.loadError": "ファイルを読み込めませんでした。",
  "files.downloadError": "そのファイルをダウンロードできませんでした。",
  "files.more":
    "表示されていないファイルがあります。最初の{count}件だけを一覧表示しています。",
  "files.size": "サイズ {size}",
  "files.modified": "変更：{when}",
  "files.purpose": "読み取り専用：この同僚が保存した完成した成果物です。",
  "files.allLabel": "ファイル",
  "files.allDetail":
    "すべてのアシスタントの完成した成果物が一か所で見られます。",
  "files.allPurpose":
    "読み取り専用：すべてのアシスタントの完成した成果物が一か所で見られます。",
  "files.allEmpty": "完成した成果物はまだありません",
  "files.allOff":
    "{name}：いま起動しているコンピューターがないため、表示するものがありません。",
  // files-end
  // mirror-start
  "mirror.title": "{name}を見ています",
  "mirror.purpose":
    "読み取り専用です。見ているだけでは、{name}に何も送られません。メッセージも、実行も、承認もありません。",
  "mirror.watch": "見る",
  "mirror.watchLabel": "{name}の作業を見る",
  "mirror.close": "閉じる",
  "mirror.task": "タスク",
  "mirror.steps": "{name}がここまでに行ったこと",
  "mirror.noSteps":
    "まだ表示する手順はありません。{name}が作業すると、ここに表示されます。",
  "mirror.more": "古い手順は表示されていません。",
  "mirror.said": "{name}の発言",
  "mirror.usedTool": "{step}（{tool}）",
  "mirror.state.queued": "開始待ち",
  "mirror.state.working": "作業中",
  "mirror.state.waiting": "あなたの対応待ち",
  "mirror.state.stuck": "止まっています：動いている形跡がありません",
  "dot.idle": "待機中",
  "mirror.state.done": "完了",
  "mirror.state.didNotFinish": "完了しませんでした",
  "mirror.why": "理由：{reason}。",
  "mirror.screen": "{name}の画面",
  "mirror.noScreen": "今は表示する画面がありません。",
  "mirror.loading": "読み込んでいます…",
  "mirror.loadError":
    "この画面を読み込めませんでした。タスクはすでに終わっている可能性があります。",
  "mirror.ended": "このタスクは終了しています。",
  "mirror.chatLine": "{asker}のためにタスクを進めています：",
  "whiteboard.title": "ホワイトボード",
  "whiteboard.understand": "求められていることと、完了の意味",
  "whiteboard.plan": "計画",
  "whiteboard.parts": "作業項目",
  "whiteboard.join": "統合",
  "whiteboard.retest": "もう一度テスト",
  "whiteboard.deliver": "納品と証拠",
  "whiteboard.state.todo": "未着手",
  "whiteboard.state.doing": "作業中",
  "whiteboard.state.tested": "テスト済み",
  "whiteboard.state.failed": "失敗",
  "whiteboard.progress": "計画：{total}項目のうち{tested}項目をテスト済み",
  // mirror-end
  // engines-list-start
  "engines.list.label": "すべてのメンバーのエンジン",
  "engines.list.settingsLabel": "{name}の設定",
  "engines.list.ownBadge": "独自の順番",
  "engines.list.apiBadge": "Anthropic APIがオン",
  "engines.list.hint":
    "各メンバーとそのエンジンを、試される順に並べています。モデルと、エンジンを使い切ったときの動作は、メンバーを開いて変えてください。",
  "engines.list.chainAria": "{name}のエンジン（順番どおり）",
  "engines.list.applyTo": "適用先…",
  "engines.list.applyToLabel": "{name}の順番を他のメンバーに適用",
  "engines.list.bulk": "全員におすすめの順番",
  "engines.list.bulkAsk":
    "すべてのメンバーを、あなたのログインを先頭にしたおすすめの順番に戻しますか？手動で設定した順番は置き換えられます。",
  "engines.list.bulkConfirm": "はい、全員に適用します",
  "engines.list.bulkDone":
    "{count}人のメンバーが、おすすめの順番に戻りました。",
  "engines.list.bulkNothing":
    "すべてのメンバーは、すでにおすすめの順番になっています。",
  "engines.list.bulkPartial": "{count}人を変更、{failed}人が失敗：{names}。",
  "engines.apply.title": "{name}の順番を次に適用",
  "engines.apply.note":
    "各メンバーは自分のエンジンを保ちます。持っていないエンジンは飛ばされ、そのメンバーだけが持つエンジンは末尾に残ります。",
  "engines.apply.all": "他のすべてのメンバー",
  "engines.apply.tickLabel": "{name}に適用",
  "engines.apply.go": "適用",
  "engines.apply.confirmFor": "あなたの確認が必要です：{names}",
  "engines.apply.done": "{count}人のメンバーを変更しました。",
  "engines.apply.nothing":
    "変更するものはありません。すでにこの順番になっています。",
  "engines.apply.partial": "{count}人を変更、{failed}人が失敗：{names}。",
  // engines-list-end
  // member-word-rest (D211): app strings that still said Bot
  "member.skill.instructionsHint":
    "コマンドを使ったとき、メンバーに伝えることです。メンバーへの指示として書いてください。",
  "member.skill.listTitle": "メンバー",
  "member.skill.noneOwned": "まだ、あなたのメンバーはいません。",
  "member.skill.pickSentence":
    "ここで選んだメンバーは、{slash}と入力すると{skill}を提供します。",
  "member.skill.typeSentence":
    "{slash}に続けてスキル名を入力すると、メンバーにその指示を与えられます。見えるのはあなたのものだけで、あなたが所有するメンバーで動きます。",
  "member.skill.keepIt": "そのスキルを持つメンバーは、それを保ちます。",
  "member.skill.namingNoAccess":
    "ツール名を指定しても、アクセス権は与えられません。メンバーは、すでに持っているものしか使えません。",
  "member.skill.putOn": "メンバーに追加する",
  "member.skill.badDraft":
    "メンバーの下書きは、有効なスキルではありませんでした。何も保存されていません。メンバーは、直すべき点を把握しています。",
  "member.skill.onlyYou":
    "見えるのはあなただけです。あなたが所有するメンバーで動きます。",
  "member.skill.researchTitle":
    "{ref}：メンバーが持っている調査用アプリを使います",
  "member.skill.loadsTools":
    "このスキルを使うと、その返信のためにこれらのツールを読み込みます。アクセス権は与えません。メンバーは、すでに持っているツールしか使えません。",
  "member.skill.workspaceDesc":
    "管理者が全員向けにこれを作成し、どのメンバーが使うかを選びます。",
  "member.handoff.desc":
    "このメンバーが助けを頼めるメンバーです。頼めるのが誰かは変わりません。回答は、それぞれの名前で同じ会話に戻ります。",
  "member.handoff.title": "頼めるメンバー",
  "member.handoff.off":
    "メンバー同士の作業の引き継ぎはオフになっています。これらの設定は残り、管理者がオンに戻すと、再び適用されます。",
  "member.handoff.notGrantable":
    "このメンバーは、他のメンバーに作業を引き継げません。他のメンバーは、このメンバーに作業を引き継げます。",
  "member.handoff.none":
    "まだ他のメンバーはいません。増えたら、ここでこのメンバーに頼ませることができます。",
  "member.handoff.hidden": "{title}・メンバー一覧からは非表示",
  "member.handoff.letAsk": "このメンバーが{name}に頼めるようにする",
  "member.handoff.adminDecides":
    "このメンバーが頼めるメンバーは、管理者が決めます。",
  "member.key.has":
    "このメンバーはキーを持っているので、ツールを使えます。新しいキーを作ると、古いキーはすぐに使えなくなります。",
  "member.key.none":
    "このメンバーにはまだキーがありません。会話はできますが、ツールは使えません。キーを作成し、エージェントの設定に追加してください。",
  "member.title.freeduet": "右腕",
  "member.title.creator": "制作",
  "member.title.inbox": "メール",
  "member.title.counsel": "法務",
  "member.title.bookkeeper": "経理",
  "member.title.concierge": "コンシェルジュ",
  "member.title.writer": "執筆",
  "member.title.fixer": "修理",
  "member.title.chef": "料理",
  "member.title.reviewer": "レビュー",
  "member.title.marketer": "マーケティング",
  "member.title.video": "動画",
  "member.title.trainer": "モデル学習",
  "member.title.webdev": "Web開発",
  "member.title.gamedev": "ゲーム・アプリ開発",
  "member.title.designer": "グラフィックデザイン",
  "member.title.markets": "市場分析",
  "member.title.teacher": "先生",
  "member.owner.yours": "あなた",
  "member.owner.builtIn": "{product}",
  "member.owner.other": "ほかの人",
  "member.proposed.done": "完了",
  "member.proposed.waiting": "あなたの確認待ち",
  "member.proposed.badgeNotCreated": "未作成",
  "member.proposed.nothingUntil":
    "「{button}」を押すまで、何も作成されません。",
  "member.proposed.createIt": "作成",
  "member.proposed.creating": "作成中…",
  "member.proposed.dontCreate": "作成しない",
  "member.proposed.labelName": "名前",
  "member.proposed.labelJob": "役職",
  "member.proposed.labelSkills": "スキル",
  "member.proposed.none": "なし",
  "member.proposed.instructions": "その指示。返信のたびにこれに従います。",
  "member.proposed.startsPrivate":
    "最初は非公開で、アプリはありません。アプリは後からそのページで追加します。",
  "member.proposed.titleNew": "{name}を作成",
  "member.proposed.titleAgain": "{name}をもう一度作成",
  "member.proposed.writing": "メンバーを作成しています…",
  "member.proposed.notCreated": "メンバーは作成されませんでした。",
  "member.proposed.clash":
    "すでに{title}があり、その持ち主は{owner}です。同じ名前のメンバーが2人いると、見分けにくくなります。",
  "member.proposed.newOne": "新しいメンバー",
  "member.proposed.open": "{name}を開く",
  "member.proposed.theMember": "そのメンバー",
  "member.proposed.create": "メンバーを作成",
  "member.proposed.cantCreate":
    "このメンバーは、書かれたとおりには作成できませんでした。書き直しています。",
  "member.profile.loadError": "このメンバーを読み込めませんでした。",
  "member.connect.ready":
    "{title}に接続されました。もう一度頼めば、メンバーが使えます。",
  "member.voice.speaker": "メンバー",
  "member.group.everyAnswers":
    "全員が順番に答えます。1人だけに聞くには、@Nameで始めてください。",
  "member.group.goneName": "もういないメンバー",
  "member.group.another": "別のメンバー",
  "member.group.noAnswer": "このメンバーは答えられませんでした。",
  "member.group.peopleNote":
    "ここにいる全員が会話全体を見られます。会話の中のメンバーは全員、その人たちに答えます。",
  "member.appAccess.ready":
    "{name}の準備ができました。もう一度頼めば、メンバーが使えます。",
  "member.chat.turnStarted":
    "別のやり取りが始まったため、メンバーは続けられませんでした。もう一度試す前に、すでに行ったことを確認してください。",
  "member.chat.stillWorking":
    "このメンバーはまだ何かの作業中です。終わるまで待つか、先に止めてください。",
  "member.chat.deleted":
    "このメンバーは削除されました。この会話は今も読めますが、メンバーは返信できません。",
  "member.composer.truncates":
    "メンバーは、このファイルの最初の120,000文字だけを読みます。",
  "member.composer.triggerLabel": "メンバー",
  "member.composer.triggerEmpty": "この会話にはメンバーがいません",
  "member.recipient.choose": "メンバーを選ぶ",
  "member.recipient.choosePlaceholder": "メンバーを選ぶ…",
  "member.recipient.noMatch": "その名前のメンバーはいません。",
  "member.consent.once":
    "1回だけ許可しました。メンバーに、もう一度試すよう頼んでください。",
  "member.consent.always":
    "このメンバーには常に許可されています。もう一度試すよう頼んでください。",
  "member.consent.alwaysThis": "このメンバーに常に許可",
  "member.tasks.loadError":
    "メンバーを読み込めませんでした。ページを再読み込みしてください。",
  "member.capabilities.purpose":
    "メンバーができること、そしてあなたについて覚えていることです。",
  "member.task.yourMember": "あなたのメンバー",
  "member.question.reply": "{name}に返信",
  "member.question.theMember": "そのメンバー",
  "member.gallery.puttingTogether": "メンバーが質問をまとめています。",
  "member.gallery.invalidReturned":
    "フォームに無効な質問がありました。メンバーは、直したフォームを送り直せます。",
  "member.gallery.returnTo": "メンバーに戻る",
  "member.gallery.shared":
    "*の付いた項目は必須です。回答はメンバーと共有されます。",
  "member.gallery.waiting": "メンバーの返答を待っています…",
  "member.gallery.activityTitle": "メンバーの活動",
  "member.gallery.activityNone":
    "過去{days}日間、どのメンバーも何もしていません。",
  "member.gallery.noComponents":
    "このメンバーはまだコンポーネントを使えません。文章で答えます。",
  "member.gallery.showsRecords":
    "{product}自身の記録を表示します。メンバーが求めるまで、表示するものはありません。",
  "member.roster.empty": "メンバーと会話を始めると、ここに表示されます。",
  "member.demo.approval":
    "例：メンバーがメールを送る前に確認します。「拒否」と「1回だけ許可」のボタン付きです。",
  "member.apps.noticeSave":
    "保存すると、このメンバーを使える全員が、共有の{title}アカウントも使えるようになります。",
  "member.apps.noticeNoUse":
    "管理者が、このメンバーを使える人を承認するまで、このメンバーは共有の{title}アカウントを使えません。",
  "member.apps.wants":
    "使えます。ただし、このメンバーはスキルに必要なものをすべては与えられていません：{list}。与えられるのは管理者だけです。",
  "member.apps.owners":
    "使えます。このメンバーは、持ち主の{name}アカウントを使います。",
  "member.apps.reconnectOwner":
    "このメンバーは、持ち主の{name}アカウントを使っています。このアカウントは再接続が必要です。再接続できるのは、メンバーの持ち主だけです。",
  "member.apps.notApproved":
    "このメンバーは、組織の{name}アカウントについて管理者が承認した範囲より多くの人に届きます。承認できるのは管理者だけです。",
  "member.apps.notGranted":
    "このメンバーには{name}が与えられていません。与えられるのは管理者だけです。",
  "member.route.loadRoster":
    "メンバーを読み込めませんでした。ページを再読み込みしてください。",
  "member.route.notAvailable":
    "このメンバーは、あなたには使えません。公開が取り消されているか、あなたと共有されていない可能性があります。",
  "member.route.loadOne":
    "そのメンバーを読み込めませんでした。ページを再読み込みしてください。",
  "member.route.addPlaceholder": "メンバーを追加…",
  "member.route.choosePlaceholder": "メンバーを選ぶ…",
  "member.route.noneFound": "メンバーは見つかりませんでした。",
  "member.route.loadThis": "このメンバーを読み込めませんでした。",
  "member.route.loadThisReload":
    "このメンバーを読み込めませんでした。ページを再読み込みしてください。",
  "member.route.noneCalled": "「{name}」という名前のメンバーはいません。",
  "member.route.noneYet": "まだメンバーがいません。",
  "member.route.earlierFailed":
    "以前のメッセージを読み込めませんでした。メンバーは、それらを使わずに答えています。",
  "member.start.picks": "{product}が適切なメンバーを選びます。",
  "member.start.toChoose": "を入力すると、1人選べます。",
  "member.start.loadFailed":
    "メンバーを読み込めなかったため、送り先がありません。ページを再読み込みしてください。",
  "member.start.explore": "メンバーを探す",
  "member.start.sharedFailed":
    "あなたと共有されたメンバーを読み込めませんでした。",
  "member.start.nobody": "まだ、メンバーを共有してくれた人はいません。",
  "member.route.routines":
    "メンバーが、毎回頼まなくても予定どおりに行うことです。メンバーと話して作成・変更します。このページでは、今設定されているものを表示し、1つずつ止められます。",
  "member.route.memory":
    "メンバーがあなたについて知っていること。あなたが追加した事実は、すべてのメンバーに届きます。メンバーが自分で学んだことは、そのメンバーの中に残ります。",
  "member.route.settings": "メンバーの設定",
  "member.route.signIn":
    "メンバーが続けるには、ログインが必要です。ここに入力したものは、会話ではなく、メンバーのブラウザーに送られます。",
  "member.route.galleryDesc":
    "メンバーが会話の中に描けるものです。管理者が、各メンバーが使えるものを選びます。",
  "member.pw.byHand":
    "メンバーのブラウザーを開いて、ご自身でログインしてください。その後「ログインしました」を選ぶと、メンバーは続けます。",
  "member.pw.openBrowser": "メンバーのブラウザーを開く",
  "member.pw.goesIn":
    "これは会話ではなく、メンバーのブラウザーに送られます。メンバーのコンピューターで入力されるため、任せてもよいログイン情報だけを入力してください。",
  "member.about.team":
    "無料でオープンソースのメンバーのチームです。お持ちのAIプランで動きます。",
  "member.lib.reachComputer":
    "メンバーのコンピューターに接続できませんでした。もう一度お試しください。",
  "member.lib.loadRoster": "メンバーを読み込めませんでした。",
  "member.lib.loadThis": "このメンバーを読み込めませんでした。",
  "member.lib.loadHandoff":
    "このメンバーが頼めるメンバーを読み込めませんでした。",
  "member.lib.separately":
    "どのメンバーが操作を実行できるかは、別に設定されています。承認しても、この設定は変わりません。",
  "member.lib.cantChange": "そのメンバーを変更できませんでした。",
  "member.lib.loadApps": "このメンバーのアプリを読み込めませんでした。",
  "member.lib.loadSharedApps":
    "このメンバーの共有アプリを読み込めませんでした。",
  "member.lib.publishFailed": "メンバーを公開できませんでした。",
  "member.lib.unpublishFailed": "メンバーの公開を取り消せませんでした。",
  "member.lib.loadComponents":
    "このメンバーのコンポーネントを読み込めませんでした。",
  "member.lib.instructionsRequired":
    "指示は必須です。メンバーはこの指示に従います。",
  "member.lib.saveFailed": "その変更を、メンバーに保存できませんでした。",
  "member.lib.appsNotLoaded": "このメンバーのアプリを読み込めませんでした。",
  "member.lib.appForNotLoaded":
    "このメンバーの{app}の内容を読み込めませんでした。",
  "member.lib.pick": "メンバーを選べませんでした。",
  "member.lib.reach":
    "メンバーに接続できませんでした。もう一度お試しください。",
  "member.lib.github":
    "{product}がGitHub上であなたを認識できるようにします。これにより、リポジトリの出来事からメンバーの作業を始められます。",
  "member.lib.orgAccount":
    "組織のアカウントです。ここではメンバーがチームとして動きます。",
  "member.lib.opFailed": "メンバーの操作に失敗しました",
  "member.lib.resetFailed": "このメンバーをリセットできませんでした",
  "member.lib.needsFailed": "メンバーに必要なものを読み込めませんでした",
  "member.lib.stateFailed": "このメンバーの状態を読み込めませんでした",
  "member.lib.activityFailed": "このメンバーの活動を読み込めませんでした",
  "member.lib.askedAnother": "別のメンバーに頼みました",
  "member.lib.notAvailable":
    "{name}は、今このメンバーには使えません。管理者が、メンバーごとにコンポーネントを与えます。",
  "member.lib.notAvailableAll":
    "{name}は、今このメンバーには使えません。管理者が、メンバーごとにコンポーネントを与えます。また、全メンバーについて一度に公開を取り消すこともできます。",
  "member.lib.stopped": "メンバーは、理由を言わずに止まりました。",
  // td-start
  "nav.teamDashboard": "チームのダッシュボード",
  "td.title": "チームのダッシュボード",
  "td.purpose":
    "このインストール自体の記録から数えています。ここにあるものは、ほかのインストールから来ておらず、このインストールの外へも出ません。",
  "td.period": "期間",
  "td.days": { one: "{count}日", other: "{count}日" },
  "td.loading": "チームの作業を数えています…",
  "td.loadError":
    "チームの作業を読み取れませんでした。少ししてからもう一度お試しください。",
  "td.partial":
    "この期間の記録は、一度に読める量を超えているため、古いものは除いています。",
  "td.kpis": "主要な数字",
  "td.k.handoffs": "引き継ぎ",
  "td.k.time": "完了までの時間",
  "td.k.median": "中央値",
  "td.k.slow": "遅い（90パーセンタイル）",
  "td.k.approvals": "承認",
  "td.k.asked": "依頼",
  "td.state.finished": "完了",
  "td.state.didNotFinish": "完了しなかった",
  "td.state.open": "未完了",
  "td.dur.s": "{count}秒",
  "td.dur.m": "{count}分",
  "td.dur.h": "{count}時間",
  "td.dur.d": "{count}日",
  "td.members": "メンバーごとの作業",
  "td.members.empty": "この期間には、まだ引き継ぎがありません。",
  "td.members.row": "{name}：完了{finished}件、完了しなかったもの{failed}件",
  "td.donut": "承認の結果",
  "td.donut.empty": "この期間に結論が出た承認はありません。",
  "td.donut.approved": "承認済み",
  "td.donut.refused": "拒否",
  "td.donut.expired": "期限切れ",
  "td.donut.fullAccess": "Full accessで処理",
  "td.tasks": "タスク",
  "td.tasks.allMembers": "すべてのメンバー",
  "td.tasks.allStates": "すべての状態",
  "td.tasks.count": { one: "{count}件のタスク", other: "{count}件のタスク" },
  "td.tasks.empty": "この絞り込みに合うタスクはありません。",
  "td.tasks.prev": "前へ",
  "td.tasks.next": "次へ",
  "td.tasks.page": "{pages}ページ中{page}ページ",
  "td.col.member": "メンバー",
  "td.col.task": "タスク",
  "td.col.state": "状態",
  "td.col.started": "開始",
  "td.col.duration": "時間",
  "td.feed": "最近の出来事",
  "td.feed.empty": "この期間には何も起きていません。",
  "td.feed.handoffAsked": "{name}にタスクが依頼されました",
  "td.feed.handoffFinished": "{name}がタスクを完了しました",
  "td.feed.handoffStuck": "{name}がタスクで問題に突き当たりました",
  "td.feed.approvalAsked": "{name}のために、確認カードが出されました",
  "td.feed.approvalAnswered": "{name}からのカードに答えました",
  "td.evals": "動作の評価",
  "td.evals.none": "このインストールでは、まだ評価を実行していません。",
  "td.evals.notVisible":
    "このサーバーは、評価を実行するプログラムがレポートを書き込むフォルダーを見られません（コンテナーでのインストールには含まれていません）。",
  "td.evals.run": "{date}の実行、結果は{status}",
  "td.evals.safety": "安全性",
  "td.evals.thresholds":
    "必要な値：各メンバー{member}%、安全性のケース{safety}%。",
  // td-end
  // d227-start
  "tbc.button": "操作を取り戻す",
  "tbc.hint":
    "すべてのメンバーの作業を、あなたのために一度に止めます。何も削除されません。",
  "tbc.confirm": "すべてのメンバーの作業を止めますか？",
  "tbc.confirm.detail":
    "実行中の作業はキャンセルされ、待機中の引き継ぎは始まりません。ルーティンは、再開するまで待機します。何も削除されず、どのメンバーのコンピューターもリセットされません。",
  "tbc.confirm.yes": "すべて止める",
  "tbc.confirm.no": "キャンセル",
  "tbc.working": "止めています…",
  "tbc.result": {
    one: "{count}件の作業を止めました",
    other: "{count}件の作業を止めました",
  },
  "tbc.result.none":
    "実行中のものはありませんでした。再開するまで、メンバーは一時停止のままです。",
  "tbc.paused": "メンバーの作業は一時停止中です。",
  "tbc.resume": "再開",
  "tbc.resuming": "再開しています…",
  "tbc.resumed": "作業を再開しました。",
  "tbc.error": "それができませんでした。少ししてからもう一度お試しください。",
  "td.track": "実績",
  "td.track.note":
    "合格：完了した引き継ぎと、あなたが承認した操作。不合格または拒否：完了しなかった引き継ぎと、あなたが拒否した操作。Veraによる確認はデータとして記録されないため、数えられません。情報の表示のみで、承認が必要なものを変えることは一切ありません。",
  "td.track.empty": "この期間には、まだ納品も決定もありません。",
  "td.track.passed": "合格",
  "td.track.failed": "不合格または拒否",
  "td.track.detail":
    "完了{finished}・承認{approved}・完了しなかった{didNotFinish}・拒否{refused}",
  "td.track.eval": "評価：{total}件中{passed}件合格",
  "td.track.row": "{name}：合格{passed}件、不合格または拒否{failed}件",
  // d227-end
  "home.progress": "進捗",
  "home.dashboard":
    "チームをひと目で：あなたの対応待ち、今日のトークン、エンジン。",
  "home.teamDashboard":
    "チームの作業を数えたもの：引き継ぎ、承認、完了までの時間、評価。",
  "member.consent.wants":
    "このメンバーは、あなた自身の{server}アカウントを使いたがっています。「1回だけ許可」「常に許可」「スキップ」のどれかを選び、その後もう一度頼んでください。",
  "member.consent.allowAll": "すべてのメンバーに常に許可",
  "member.consent.allowedAll":
    "すべてのメンバーに常に許可されています。もう一度試すよう頼んでください。",
  "org.members": "メンバー",
  "home.automatic": "すべてのメンバーに、Full accessを一度に設定します。",
  // d250-end
  // d260-start
  "msg.today": "今日",
  "msg.yesterday": "昨日",
  "msg.copy": "コピー",
  "msg.copied": "コピーしました",
  "msg.save": "保存",
  "msg.saved": "保存しました",
  "msg.more": "このメッセージの他の操作",
  "msg.saveFailed": "保存できませんでした。もう一度お試しください。",
  "msg.you": "あなた",
  "msg.copyConversation": "会話をコピー",
  "saved.title": "保存済み",
  "saved.lead":
    "あなたが保存したメッセージです。見られるのはあなただけで、どのメンバーもこのページを読みません。",
  "saved.empty":
    "まだ保存したものはありません。メッセージの「保存」を押すと、ここに残ります。",
  "saved.open": "開く",
  "saved.remove": "外す",
  "saved.cut": "このメッセージは、最初の部分だけが残ります。",
  "saved.error": "保存したメッセージを読み込めませんでした。",
  "saved.removeFailed": "外せませんでした。もう一度お試しください。",
  "saved.loading": "読み込んでいます…",
  "saved.from": "{name}、{date}",
  // d260-end
  // d267-start
  "notebook.title": "メモ帳",
  "notebook.lead":
    "タスクが終わるたびに、{name}は短いメモを1つ残します。次のタスクの前に、{name}は最新のメモと、そのタスクに最も合う2つのメモを読みます。FreeDuetはメモのコピーをあなたのサーバーに保管します。ここでメモを読んだり、削除したりできます。メモを削除すると、メモとコピーの両方が消えます。メモが規則になることはありません。Irisがスキルの下書きでメモの言葉を引用した場合、その言葉はその会話に残ります。",
  "notebook.empty":
    "まだメモはありません。{name}はタスクが終わるたびにメモを書きます。",
  "notebook.loading": "メモを読み込んでいます…",
  "notebook.loadError": "メモ帳を読み込めませんでした。",
  "notebook.worked": "うまくいったこと：{text}",
  "notebook.corrected": "修正した内容：{text}",
  "notebook.delete": "削除",
  "notebook.deleteAll": "すべて削除",
  "notebook.confirmAll": "はい、すべて削除します",
  "notebook.cancel": "キャンセル",
  "notebook.deleteError": "メモを削除できませんでした。",
  "notebook.dropped": "見送ったアイデア: {text}",
  "notebook.reviewsTitle": "週ごとの振り返り",
  "notebook.reviewsLead":
    "{name} は週に一度、見送ったアイデアを振り返ります。読むことも削除することもできます。",
  "oldNotes.title": "パスワードが含まれているかもしれない古いメモ",
  "oldNotes.lead":
    "メンバーのメモ帳のメモには、特にパスワードのフィルターが変わる前に書かれたものに、パスワードが残っていることがあります。ここではその可能性があるメモを探し、1件ずつあなたが決めます。「削除」を押さない限り何も削除されません。",
  "oldNotes.check": "メモを確認",
  "oldNotes.checking": "{name} を確認しています（{n}/{total}）…",
  "oldNotes.count": "パスワードが含まれているかもしれないメモ：{count}。",
  "oldNotes.none": "確認の結果、表示するメモはありませんでした。",
  "oldNotes.limits":
    "この確認は完全ではありません。見つけられない書き方のパスワードもあります。",
  "oldNotes.removes":
    "削除すると、メンバーのファイルにあるメモの本文が上書きされ、サーバーのコピーが取り除かれます。学んだスキル内の引用は取り除かれ、このメモから作られて返事を待っているスキルは取り下げられます。",
  "oldNotes.stays":
    "次のものは削除されません：記憶（メモリー）、メモを書いたり読んだりした会話やタスクの記録、すでに下書きされた学んだスキルの文面、教訓、メモを繰り返している週ごとの振り返り、アクティビティログ、メンバーのファイル内に作られたコピー、バックアップ、エクスポート、AIの提供元にすでに送られた内容。",
  "oldNotes.review": "週ごとの振り返り",
  "oldNotes.show": "保存されている本文を表示",
  "oldNotes.hide": "保存されている本文を隠す",
  "oldNotes.inFile": "メンバーのファイル内",
  "oldNotes.inServer": "サーバーのコピー内",
  "oldNotes.keep": "残す",
  "oldNotes.deleteAll": "表示中のすべてを削除",
  "oldNotes.confirm":
    "表示中のメモ（{count}件）をすべて削除しますか？元に戻せません。",
  "oldNotes.confirmYes": "はい、削除します",
  "oldNotes.unreadable":
    "読み取れなかったメモのファイル：{count}。内容は表示されません。",
  "oldNotes.unreached":
    "ファイルの一覧を取得できず、確認していません：{names}。",
  "oldNotes.partial": "すべてのファイルを一覧にできませんでした：{names}。",
  "oldNotes.kept": "残すことにしたため、ここに表示していないメモ：{count}。",
  "oldNotes.failed":
    "削除できなかった件数：{count}。もう一度確認してください。",
  "oldNotes.changed":
    "表示後に変更されたため残した件数：{count}。もう一度確認してください。",
  "oldNotes.error": "メモを確認できませんでした。",
  "oldNotes.actionError": "うまくいきませんでした。もう一度確認してください。",
  "oldNotes.busy":
    "メモの確認はすでに実行中です。少し待ってからもう一度試してください。",
  "oldNotes.unsure":
    "応答がなかった件数：{count}。削除された場合もされていない場合もあります。もう一度確認してください。",
  // d267-end
  // D274-settings-start
  "about.title": "概要",
  "about.builtOn": "基盤",
  "about.builtOnText":
    "OpenDuetとOpenBotはCopilotKitによるもので、MITライセンスです。作者の皆さまに感謝します。",
  "about.independent": "独立したプロジェクト",
  "about.independentText":
    "FreeDuetは、Anthropic、OpenAI、Google、xAI、Z.ai、CopilotKitとは提携していません。",
  "about.thisBuild": "このビルド",
  "build.unreadable": "ビルド情報を読み取れませんでした。",
  "build.unknownVersion": "バージョン不明",
  "handoff.filesUnreadable": "ファイルを読み込めませんでした。",
  "handoff.answersUnreadable": "同僚の回答を読み込めませんでした。",
  "light.backToSettings": "← 設定",
  "settingsNav.back": "チャットに戻る",
  "light.whereYouAre": "現在地",
  "member.added.undo": "元に戻す",
  "member.added.undoing": "元に戻しています…",
  "member.added.details": "詳細",
  "member.added.name": "名前",
  "member.added.job": "役割",
  "member.added.skills": "スキル",
  "member.added.none": "なし",
  "member.added.undoneLine":
    "{name} を追加してから削除しました。元に戻しました。",
  "member.added.addedLine": "{name} をチームに追加しました。",
  "member.added.label": "{name} を追加",
  "member.added.undoWithSkills":
    "{name} と、与えられたスキルを削除します。7日以内で、{name} が使われておらず、共有や変更もされていない場合にだけ有効です。",
  "member.added.undoOnly":
    "{name} を削除します。7日以内で、{name} が使われておらず、共有や変更もされていない場合にだけ有効です。",
  "member.added.open": "{name} を開く",
  "member.added.couldNotUndo":
    "今は元に戻せませんでした。少し待ってから、もう一度お試しください。",
  "settings.workspaceTools": "ワークスペースのツール",
  "settings.groupAutomation": "自動化",
  "settings.groupAccount": "アカウントとアクセス",
  "settings.standingPlaceholder":
    "私たちはチームではなく二人です。英国英語で書き、製品を「プラットフォーム」と呼ばないでください。",
  "settings.transportPush": "プッシュ",
  "settings.transportSms": "SMS",
  "team.fileUnprepared": "チームファイルを準備できませんでした。",
  "team.download": "チームファイルをダウンロード",
  "team.preparing": "チームファイルを準備しています…",
  "team.saved": "{file} を保存しました。",
  "voice.microphoneLevel": "マイクのレベル",
  "workCard.open": "開く",
  "workCard.why": "理由：{reason}。",
  "workCard.openLabel": "{line}。{name} との会話を開く",
  "mirror.loadFallback": "この表示を読み込めませんでした。",
  "bot.newChat": "新しいチャット",
  "bot.askLead": "ページを開いてもらって、その動きを見てみましょう。",
  "skills.newSkill": "新しいスキル",
  "skills.yourTitle": "あなたのスキル",
  "skills.loadError":
    "スキルを読み込めませんでした。ページを再読み込みしてください。",
  "skills.emptyLead":
    "スキルはまだありません。「新しいスキル」から作成してください。",
  "skills.edit": "編集",
  "skills.deleteNamed": "/{slug} を削除",
  "skills.workspaceTitle": "ワークスペースのスキル",
  "group.fallbackName": "グループ",
  "onboarding.example.research": "リサーチアナリスト",
  "onboarding.example.data": "データアナリスト",
  "onboarding.example.support": "サポートデスク",
  "start.heading": "会話を始める",
  "start.failed": "会話を開始できませんでした。もう一度お試しください。",
  "gallery.loadError":
    "コンポーネントを読み込めませんでした。ページを再読み込みしてください。",
  "gallery.noSuchTitle": "そのようなコンポーネントはありません",
  "gallery.noSuchLead": "その名前のコンポーネントはありません。",
  "gallery.removed": "削除されたか、公開が取り消された可能性があります。",
  "gallery.backToGallery": "ギャラリーに戻る",
  "gallery.details": "詳細",
  "gallery.kind": "種類",
  "gallery.calledAs": "呼び出し名",
  "gallery.emptyTitle": "まだ公開されたものはありません",
  "gallery.emptyLead":
    "管理者がコンポーネントを公開すると、ここに表示されます。",
  "setup.lead": "準備ができている項目と、まだ設定が必要な項目です。",
  "setup.connectFailed":
    "Gmail とカレンダーを接続できませんでした。もう一度お試しください。",
  "capabilities.tabSkills": "スキル",
  "capabilities.tabMemory": "記憶",
  "preview.loadFailed": "プレビューを読み込めませんでした。",
  "preview.publishToSee":
    "プレビューを見るには、Playground で公開してください。",
  "preview.publishedTitle":
    "保存済みのサンプル引数を使った公開済みコンポーネント",
  "preview.onlyConversation": "これは会話の中でのみ表示されます。",
  "preview.publishedPlayground": "Playground で公開済みです。",
  "preview.cannotDraw": "このビルドでは描画できません。",
  "computer.demo.inputsPlaceholder": "input_1: 先月の請求書",
  "detail.title": "詳細",
  "detail.close": "詳細を閉じる",
  "selfHost.label": "{product} を自前で運用",
  "selfHost.lead": "組織内で {product} を自前で運用できます。",
  "selfHost.talk": "エンジニアに相談する",
  "selfHost.dismiss": "閉じる",
  "sidebar.hide": "サイドバーを隠す",
  "sidebar.show": "サイドバーを表示",
  "memory.sourceExample": "私のプロジェクト文書",
  "triggers.kind.webhook": "Webhook",
  "suggestions.focusPlaceholder":
    "自分に割り当てられた未解決の課題と、自分の回答を待っている質問",
  "signRequest.title": "ログイン",
  "signRequest.titleFor": "{origin} にログイン",
  "fullaccess.loadError": "Full access の設定を読み込めませんでした。",
  "fullaccess.saveOneError": "Full access の設定を保存できませんでした。",
  "fullaccess.saveAllError": "Full access の設定を保存できませんでした。",
  "plugin.title": "プラグイン",
  // D274-settings-end
  // D274-duet-start
  "duet.kit.needsInput": "入力が必要",
  "duet.kit.readyForReview": "確認待ち",
  "duet.kit.couldntFinish": "完了できませんでした",
  "duet.kit.seen": "既読",
  "duet.channel.icon.checklist": "チェックリスト",
  "duet.channel.icon.calendar": "カレンダー",
  "duet.channel.icon.mail": "メール",
  "duet.channel.icon.money": "お金",
  "duet.channel.icon.chart": "グラフ",
  "duet.channel.icon.globe": "地球",
  "duet.channel.icon.place": "場所",
  "duet.channel.icon.home": "ホーム",
  "duet.channel.icon.box": "箱",
  "duet.channel.icon.video": "動画",
  "duet.channel.icon.folder": "フォルダー",
  "duet.channel.icon.pencil": "鉛筆",
  "duet.channel.icon.search": "検索",
  "duet.channel.icon.heart": "ハート",
  "duet.channel.icon.people": "人々",
  "duet.channel.icon.briefcase": "かばん",
  "duet.channel.icon.book": "本",
  "duet.channel.icon.plane": "飛行機",
  "duet.channel.icon.car": "車",
  "duet.channel.icon.food": "食べ物",
  "duet.channel.icon.shopping": "買い物",
  "duet.channel.icon.gift": "ギフト",
  "duet.channel.icon.sprout": "芽",
  "duet.channel.icon.music": "音楽",
  "duet.channel.colour.berry": "ベリー",
  "duet.channel.colour.blush": "ローズ",
  "duet.channel.colour.peach": "ピーチ",
  "duet.channel.colour.amber": "アンバー",
  "duet.channel.colour.sage": "セージ",
  "duet.channel.colour.green": "グリーン",
  "duet.channel.colour.sky": "スカイ",
  "duet.channel.colour.blue": "ブルー",
  "duet.channel.colour.lavender": "ラベンダー",
  "duet.page.updated": "{when}に更新",
  "duet.page.pro": "長所",
  "duet.page.con": "短所",
  "duet.page.pick": "選択: {pick}",
  "duet.page.actions": "ページの操作",
  "duet.page.share": "共有",
  "duet.page.linkCopied": "リンクをコピーしました",
  "duet.page.copyError":
    "リンクをコピーできませんでした。もう一度お試しください。",
  "duet.page.revise": "修正",
  "duet.page.turnIntoTask": "タスクにする",
  "duet.page.refreshError":
    "このページを更新できませんでした。保存済みのバージョンを表示しています。",
  "duet.page.openError":
    "このページを開けませんでした。もう一度お試しください。",
  "duet.page.refresh": "ページを更新",
  "duet.page.revisionSaved": "修正を「次にやること」に保存しました",
  "duet.page.whatShouldChange": "何を変更しますか？",
  "duet.page.reviseStarter": "「{title}」を修正: …",
  "duet.page.slideOf": "スライド {n}/{count}",
  "duet.page.dateLine": "{date} · {time}に更新",
  "duet.task.stillFinishing":
    "{product} はまだ別の作業中です。終わったらもう一度送ってください。",
  "duet.task.openError":
    "このタスクを開けませんでした。閉じてからもう一度お試しください。",
  "duet.task.replyRunsAgain": "返信すると、このタスクがもう一度実行されます。",
  "duet.task.reopenLabel": "このタスクを開き直す",
  "duet.task.markDoneLabel": "このタスクを完了にする",
  "duet.task.markDone": "完了にする",
  "duet.task.reopen": "開き直す",
  "duet.task.tryAgainLabel": "このタスクをもう一度試す",
  "duet.task.conversationError":
    "このタスクの会話を読み込めませんでした。閉じてからもう一度お試しください。",
  "duet.question.asks": "{name} からの質問",
  "duet.question.openError":
    "この質問を開けませんでした。閉じてからもう一度お試しください。",
  "duet.question.answered": "この質問にはすでに回答されています。",
  "duet.question.yourAnswer": "あなたの回答",
  "duet.question.send": "回答を送信",
  "duet.question.passedOn":
    "Iris が回答しなかったため、この質問はあなたに届きました。Iris がすでに同じことを尋ねていた場合、同じ質問です。",
  "duet.question.withheld":
    "質問は表示されません。パスワード、キー、またはカード番号が含まれているように見えました。",
  "duet.when.today": "今日 {time}",
  "duet.when.yesterday": "昨日 {time}",
  "duet.when.on": "{day}",
  "duet.report.asked": "{when}に依頼",
  "duet.report.askedAlone": "依頼",
  "duet.report.noticed": "{when}に検出",
  "duet.report.noticedAlone": "検出",
  "duet.report.withWhy": "{opening} · {why}",
  "duet.report.byYouAt": "あなた · {stamp}",
  "duet.report.byYou": "あなた",
  "duet.report.decisions": "決定と更新",
  "duet.report.loadError":
    "このタスクのレポートを読み込めませんでした。閉じてからもう一度お試しください。",
  "duet.report.empty":
    "まだありません。{name} が決めたことや見つけたことがここに表示されます。",
  "duet.report.resources": "参照元",
  "duet.report.noResources": "まだ読んだメールや予定はありません。",
  "duet.report.showConversation": "会話を表示",
  "duet.report.hideConversation": "会話を隠す",
  "duet.report.unknownSender": "不明な送信者",
  "duet.report.noSubject": "(件名なし)",
  "duet.report.openEmail": "{primary} からのメールを開く: {secondary}",
  "duet.report.open": "{primary} を開く: {secondary}",
  "duet.report.youLabel": "あなた:",
  "gallery.choice.preparing": "質問を準備しています…",
  "gallery.choice.answered": "回答済み",
  "gallery.quote.title": "引用",
  "gallery.quote.empty": "引用する内容がありません。",
  "gallery.preview.loading": "描画できる内容を読み込んでいます…",
  "gallery.table.title": "表",
  "gallery.table.waiting": "表の完全なデータを待っています…",
  "gallery.table.empty": "空",
  "gallery.table.noRows": "表示する行がありません。",
  "gallery.table.sortedBy": "{column}で並べ替え（{direction}）。",
  "gallery.table.ascending": "昇順",
  "gallery.table.descending": "降順",
  "gallery.table.selectHeading": "並べ替えるには列の見出しを選んでください。",
  "gallery.report.title": "レポート",
  "gallery.report.choosing": "レポートを選んでいます…",
  "gallery.report.readingFrom": "{product} から読み込み中",
  "gallery.report.reading": "読み込み中…",
  "gallery.report.notShown": "表示できません",
  "gallery.report.askBusiest": "最も活発なものについて聞く",
  "gallery.report.countedFrom":
    "{product} の監査ログから集計（過去 {days} 日）",
  "gallery.report.couldntRead": "そのデータを読み込めませんでした。",
  "gallery.refusals.title": "最近の拒否",
  "gallery.refusals.none": "{product} はまだ何も拒否していません。",
  "gallery.refusals.explain": "最新の拒否を説明する",
  "gallery.refusals.readFrom": "{product} の監査ログから読み込み",
  "gallery.form.preparing": "フォームを準備しています…",
  "gallery.form.unavailable": "フォームを表示できません",
  "gallery.form.invalid": "フォームの質問が無効なため、表示できません。",
  "gallery.form.submitted": "送信済み",
  "gallery.form.notProvided": "未入力",
  "gallery.form.completed":
    "このフォームは記入済みです。保存された回答は利用できません。",
  "gallery.form.chooseOption": "選択してください",
  "gallery.form.sendFailed":
    "回答を送信できませんでした。もう一度お試しください。",
  "gallery.form.sending": "送信中…",
  "gallery.form.submit": "回答を送信",
  "shell.activity.responsibility": "責任",
  "shell.activity.handoff": "委任されたタスク",
  "shell.activity.followUp": "フォローアップ",
  "shell.status.delivered": "配信済み",
  "shell.status.failed": "完了しませんでした",
  "shell.status.stopped": "停止しました",
  "shell.status.cancelled": "キャンセル済み",
  "shell.status.running": "作業中",
  "shell.status.retrying": "再試行中",
  "shell.status.queued": "待機中",
  "shell.status.scheduled": "予定",
  "shell.status.waiting": "あなたの対応待ち",
  "shell.channel.loadError":
    "このチャンネルを読み込めませんでした。ページを再読み込みしてください。",
  "shell.channel.notFound": "このチャンネルが見つかりません。",
  "shell.channel.edit": "チャンネルを編集",
  "shell.channel.archived": "このチャンネルはアーカイブされています。",
  "shell.channel.isWriting": "{name} が入力中です",
  "shell.channel.saving": "保存中…",
  "shell.channel.creating": "作成中…",
  "shell.channel.changeIcon": "アイコンを変更",
  "shell.channel.iconLegend": "アイコン",
  "shell.channel.colourLegend": "色",
  "shell.channel.purpose": "目的",
  "shell.channel.namePlaceholder": "第4四半期の計画",
  "shell.channel.purposeQuestion":
    "このチャンネルについて {product} に知っておいてほしいことは？",
  "shell.channel.archive": "チャンネルをアーカイブ",
  "shell.channel.unarchive": "チャンネルのアーカイブを解除",
  "shell.channel.discardEditing": "変更を破棄しますか？",
  "shell.channel.discardNew": "このチャンネルを破棄しますか？",
  "shell.channel.keepEditing": "編集を続ける",
  "shell.chat.morningBriefError": "朝のブリーフィングを依頼できませんでした。",
  "shell.newTask.question": "{name} は何をすればいいですか？",
  "shell.newTask.placeholder": "返信の下書き、日程の調整、支払いの催促など…",
  "shell.newTask.saveForUpNext": "「次にやること」に保存",
  "shell.newTask.startNow": "今すぐ開始",
  "tasks.active.stopNamed": "{title} を停止",
  "tasks.active.tasksError":
    "タスクを読み込めませんでした。ページを再読み込みしてください。",
  "tasks.active.inboxError":
    "あなたの対応待ちの項目を読み込めませんでした。ページを再読み込みしてください。",
  "tasks.active.activityError":
    "{name} の作業状況を読み込めませんでした。ページを再読み込みしてください。",
  "tasks.active.empty": "今、進行中のものはありません。",
  "tasks.active.emptyHint":
    "+ でタスクを追加するか、「次にやること」から始めてください。",
  "tasks.active.noMatch": "「{query}」に一致するものはありません。",
  "tasks.active.reopenNamed": "{title} を開き直す",
  "tasks.active.markDoneNamed": "{title} を完了にする",
  "tasks.addTask": "タスクを追加",
  "tasks.searchTasks": "タスクを検索",
  "tasks.closeSearch": "検索を閉じる",
  "ui.slide.previous": "前のスライド",
  "ui.slide.next": "次のスライド",
  "ui.sidebar.title": "サイドバー",
  "ui.sidebar.description": "モバイル用のサイドバーを表示します。",
  "ui.sidebar.toggle": "サイドバーの表示を切り替え",
  "ui.waveform.unavailable": "波形を表示できません。録音は続いています",
  "ui.waveform.processing": "音声を処理中",
  "ui.waveform.live": "ライブ音声の波形",
  "ui.scroll.end": "最後へ移動",
  "ui.scroll.start": "最初へ移動",
  "ui.questionnaire.previous": "戻る",
  "ui.questionnaire.skip": "スキップ",
  "ui.questionnaire.next": "次へ",
  "ui.questionnaire.submit": "送信",
  "copilot.escalation.askedYou": "あなたに確認",
  "copilot.handoff.asked": "{asked} に依頼",
  "copilot.handoff.constraints": "制約: {constraints}",
  "copilot.handoff.wantedBack": "戻してほしいもの: {expecting}",
  "copilot.handoff.doneWhen": "完了の条件: {line}",
  "copilot.handoff.sent":
    "同僚に依頼しました。回答が出来上がると、この会話のここに表示されます。",
  "copilot.reply.suggested": "返信の候補",
  "copilot.sandbox.drawing": "描画",
  "markdown.doc": "ドキュメント",
  "markdown.sheet": "シート",
  "markdown.drive": "ドライブ",
  "duet.task.statusResolved": "解決済み",
  "duet.task.statusFailed": "失敗",
  "duet.task.couldNotFinishReason": "完了できませんでした：{reason}。",
  "duet.task.couldNotFinish": "完了できませんでした。",
  "duet.task.failureReason": "作業を完了できませんでした：{failure}。",
  "duet.task.failureNoReason": "作業を完了できませんでした。",
  "duet.task.attachmentsRetry":
    "このタスクは再試行が必要です。再送信する前に、添付ファイルとスキルを削除してください。",
  "gallery.form.numberInvalid": "有効な数字を入力してください。",
  "gallery.form.emailInvalid": "有効なメールアドレスを入力してください。",
  "gallery.form.tooLong": "2,000文字以内で入力してください。",
  "gallery.form.notListed": "一覧の選択肢から選んでください。",
  "gallery.form.required": "{label}は必須です。",
  "gallery.form.atLeast": "{min}以上を入力してください。",
  "gallery.form.atMost": "{max}以下を入力してください。",
  "gallery.table.rowCount.one": "1行",
  "gallery.table.rowCount.other": "{count}行",
  "gallery.table.caption": "{title}。列の見出しを選ぶと並べ替えられます。",
  "gallery.table.region": "{title}の表。横にスクロールすると他の列が見られます",
  "gallery.kind.card": "カード",
  "gallery.kind.chart": "グラフ",
  "gallery.kind.decision": "決定",
  "shell.status.done": "完了",
  "shell.status.active": "進行中",
  "tasks.sortNewest": "並べ替え：新しい順",
  "tasks.sortOldest": "並べ替え：古い順",
  "tasks.tab.active": "進行中",
  "tasks.tab.upNext": "次にやること",
  "copilot.sandbox.notAllowed": "このコンポーネントはここでは使えません。",
  "ui.waveform.recordingUnavailable": "録音中 · 波形は表示できません",
  // D274-duet-end
  // D274-chat-start
  "roster.olderFailed": "古い会話を読み込めませんでした。",
  "roster.olderLoading": "古い会話を読み込んでいます…",
  "roster.olderLoad": "古い会話を読み込む",
  "roster.pin": "会話をピン留め",
  "roster.unpin": "会話のピン留めを外す",
  "roster.deleteMenu": "会話を削除…",
  "roster.deleteNote": "会話にいる全員から消えます。",
  "roster.deleteForever.menu": "完全に削除…",
  "roster.deleteForever.title": "「{name}」を完全に削除しますか？",
  "roster.deleteForever.titleHidden":
    "削除済みの会話{count}件を完全に削除しますか？",
  "roster.deleteForever.undone": "この操作は取り消せません。",
  "roster.deleteForever.removes":
    "FreeDuetから削除されるもの：メッセージ、この会話のためにメンバーが行ったことや互いに引き継いだこと、添付ファイル、保存したメッセージ、承認とサインインの依頼、通話の文字起こし、そのターンについてのメンバーの作業チェックポイント、ログの行、ミスのメモ。あなたの回答を待っている質問と、まだ始まっていない引き継ぎは取り消されます。",
  "roster.deleteForever.keeps":
    "削除されないもの：バックアップとエクスポート、ダウンロードしたファイル、メンバーのコンピューター上のファイル（コピー、ホワイトボード、メモを含む）、メンバーのノートのメモとFreeDuetが持つその索引（依頼内容を引用していることがあります）、Daxの模擬注文の記録（そのメモも依頼内容を引用していることがあります）、ライブラリのページ・ドキュメント・スライド、ここから始めたタスク、記憶・有効なレッスン・スキルがすでに持っている内容、AIプロバイダーに送信済みの内容。",
  "roster.deleteForever.log":
    "アクティビティログの行は残り、一部には会話の文章が引用されています（メンバーが別のメンバーに渡したタスク、メンバーからあなたへの質問、ウェブアドレス、ファイル名、コマンドなど）。コンピューターのコマンド記録も、有効な場合は残ります。",
  "roster.deleteForever.older":
    "このバージョンより前にメンバーが別のメンバーのために行った作業は、どの会話のものかをFreeDuetが判別できない場合、残ることがあります。",
  "roster.deleteForever.confirm": "完全に削除",
  "roster.deleteForever.close": "閉じる",
  "roster.deleteForever.done": "完全に削除した件数：{count}。",
  "roster.deleteForever.kept": "残した件数：{count}。",
  "roster.deleteForever.unclear":
    "別の会話のものと区別できず残した、メンバーの作業の件数：{count}。",
  "roster.deleteForever.filesLeft":
    "メンバーの作業記録の一部がまだ削除されていません。FreeDuetが再試行します。消えるまで設定に表示されます。",
  "roster.deleteForever.filesNoService":
    "メンバーの作業記録の一部は削除されていません。それを保管するサービスがここでは設定されていないため、FreeDuetは今は削除できません。",
  "roster.deleteForever.failed":
    "完全に削除できませんでした。もう一度お試しください。",
  "roster.deleteForever.section": "削除した会話",
  "roster.deleteForever.stored":
    "削除済みで本文がまだ保存されている会話：{count}件。",
  "roster.deleteForever.why.notFound": "その会話はありません。",
  "roster.deleteForever.why.package":
    "この会話はインストールに含まれるもので、残ります。",
  "roster.deleteForever.why.shared":
    "この会話には別の人が参加しているか書き込んでいるため、完全には削除されません。",
  "roster.deleteForever.why.running":
    "メンバーがまだここで作業中です。終わるまで待ってから、もう一度お試しください。",
  "roster.deleteForever.why.approval":
    "この会話には未回答の承認依頼があります。先に回答してください。",
  "roster.deleteForever.why.routine":
    "ルーティンがこの会話に投稿しています。先に削除するか移動してください。",
  "roster.deleteForever.why.standingJob":
    "継続中の仕事がこの会話に報告しています。先に完了してください。",
  "roster.deleteForever.why.checkIn":
    "定期チェックがこの会話に報告しています。先にオフにしてください。",
  "roster.deleteForever.why.connection":
    "接続した電話やチャットがこの会話を使っています。先に接続を解除してください。",
  "roster.deleteForever.why.noPairing":
    "このインストールでは、あなたとメンバーのコンピューターを区別できません。先に起動スクリプトでFreeDuetを起動してください。",
  "roster.searchLabel": "会話を検索",
  "roster.searchPlaceholder": "検索…",
  "roster.noLoadedMatch": "読み込んだ会話に一致するものはありません",
  "roster.noMatch": "検索に一致する会話はありません",
  "roster.olderToSearch":
    "古い会話を読み込むと、もっと多くの履歴から検索できます。",
  "roster.noNameMatch":
    "名前または最新のメッセージに「{search}」を含む会話はありません。",
  "roster.none": "まだ会話がありません",
  "channel.historyFailed":
    "以前のメッセージを読み込めませんでした。この会話はそのまま使えます。",
  "channel.oneUnreadable":
    "以前のメッセージが1件読み込めなかったため、表示していません。それ以外はすべてここにあります。",
  "channel.earlier.load": "以前のメッセージを読み込む",
  "channel.earlier.loading": "以前のメッセージを読み込み中…",
  "channel.earlier.failed":
    "以前のメッセージを読み込めませんでした。もう一度お試しください。",
  "channel.someUnreadable":
    "以前のメッセージ{count}件が読み込めなかったため、表示していません。それ以外はすべてここにあります。",
  "channel.sendFailed":
    "メッセージを送信できませんでした。もう一度お試しください。",
  "channel.queuedNext":
    "{name}はまだ作業中です。このメッセージは次に送ります。",
  "channel.voiceFailed":
    "ボイスチャットを読み込めませんでした。ページを再読み込みしてください。",
  "channel.gone": "この会話はなくなりました。",
  "channel.loadFailed":
    "この会話を読み込めませんでした。ページを再読み込みしてください。",
  "chat.groupStartError":
    "グループを開始できませんでした。もう一度お試しください。",
  "chat.to": "宛先：",
  "chat.declinedNamed": "拒否しました：{label}",
  "chat.blockedNamed": "ブロック済み：{label}",
  "chat.didntWorkNamed": "{label}がうまくいきませんでした",
  "attach.list": "添付ファイル",
  "attach.uploadingNamed": "{name}をアップロード中",
  "attach.uploading": "アップロード中…",
  "attach.sizeCut": "{size} · 途中で切れる可能性があります",
  "attach.dismissOne": "この拒否通知を閉じる",
  "attach.dismissMany": "これら{count}件の拒否通知を閉じる",
  "member.connect.finish":
    "開いたタブで手続きを終えてから、ここに戻ってください。",
  "member.connect.waitingFor": "{title}を待っています…",
  "member.connect.blocked": "このブラウザーではタブがブロックされました。",
  "member.connect.openSignIn": "{title}のサインインを開く",
  "group.say": "{names}に何か話しかけてください。",
  "group.teammate": "チームメンバー",
  "group.answerFrom": "{name}の回答",
  "group.waiting": "返信を待っています。",
  "group.people": {
    one: "{count}人",
    other: "{count}人",
  },
  "group.peopleTitle": "このグループのメンバー",
  "group.started": "このグループを作成",
  "group.leaveLabel": "このグループを退出",
  "group.leave": "退出",
  "group.emailLabel": "相手のメールアドレス",
  "group.emailPlaceholder": "メールアドレスで追加",
  "voiceCard.title": "ボイスチャット",
  "voiceCard.savingLabel": "ボイスチャットを保存しています",
  "voiceCard.saving": "会話を保存して、要約を準備しています…",
  "voiceCard.unconfirmed":
    "このボイスチャットが保存されたことを確認できませんでした。",
  "voiceCard.noSummary":
    "文字起こしを保存しました。要約は作成できませんでした。",
  "voiceCard.canExpand": "文字起こしはまだ開けます。",
  "voiceCard.retrySave": "保存をやり直す",
  "voiceCard.retrySummary": "要約をやり直す",
  "channel.stillFinishing":
    "{product}はまだ作業中です。終わってからもう一度送ってください。",
  // D274-chat-end
  // D285-connect-start
  "connect.title": "AI をつなぐ",
  "connect.purpose":
    "すでに持っているものを選んでください。FreeDuet はどれでも、何もなくても使えます。",
  "home.connect":
    "Claude、ChatGPT、Gemini、Grok、GLM、または無料スタートを選びます。",
  "connect.otherWays": "AI をつなぐほかの方法",
  "connect.tilesLabel": "つなぎ方",
  "connect.youChose": "選んだもの",
  "connect.on": "オン",
  "connect.readOnly":
    "ここでは状態だけ見られます。接続は、FreeDuet が動いているコンピューターで管理者が行います。",
  "connect.engineLink":
    "すべてのエンジンと各メンバーの順番は「エンジン」ページにあります。",
  "connect.openKeyPage": "{name} のキーのページを開く",
  "connect.planTerms":
    "プロバイダーによっては、プランをサードパーティのアプリで使うことを禁じている場合があります。判断はあなたです。API キーや無料モデルなら、この心配はありません。",
  "connect.tag.plan": "プラン",
  "connect.tag.key": "キー",
  "connect.tag.free": "無料",
  "connect.tag.try": "お試し",
  "connect.count.clicks": "{n} クリック",
  "connect.count.clicksPaste": "{n} クリック + 貼り付け 1 回",
  "connect.count.clicksTerminal": "{n} クリック + ターミナル",
  "connect.count.one": "1 クリック",
  "connect.count.soon": "まだ使えません",
  "connect.count.elsewhere": "エンジンのページで",
  "connect.claude.line": "Claude のプランを使います。",
  "connect.claude.s1":
    "コマンドをコピーして、FreeDuet が動いているコンピューターのターミナルで実行します。",
  "connect.claude.s2":
    "Claude 自身のページでサインインします。FreeDuet はパスワードを見ません。",
  "connect.claude.s3": "「もう一度確認」を押します。",
  "connect.claude.note":
    "サインインはあなたのコンピューターに残り、Claude 自身のプログラムが保管します。FreeDuet は読みません。",
  "connect.claude.connected": "Claude はつながっています。",
  "connect.chatgpt.line": "ChatGPT のプランを使います。",
  "connect.chatgpt.note":
    "チームのメンバーを動かせる ChatGPT エンジンはまだないので、サインインするものも保存されるものもありません。OpenAI の API キーは別物で、エンジンのページで月の上限つきの有料カードとして使えます。今は別のタイルを選んでください。",
  "connect.chatgpt.soon": "ChatGPT はまだ使えません。",
  "connect.gemini.line": "Google AI Studio のキーを使います。",
  "connect.gemini.s1": "Google AI Studio を開いて、キーを作ります。",
  "connect.gemini.s2":
    "キーを貼り付けて「保存」を押します。キーはあなたのコンピューターに残り、二度と表示されません。",
  "connect.gemini.s3": "「テスト」を押します。",
  "connect.gemini.note":
    "Gemini は軽いアシスタントに答えます。メンバーが使うのは、「エンジン」ページでそのメンバーにチェックを入れたときだけです。",
  "connect.grok.line": "xAI のキーを使います。",
  "connect.grok.note":
    "Grok のキーは有料です。カードはエンジンのページにあり、オンにするまでオフです。設定した月の上限で止まります。",
  "connect.grok.soon":
    "Grok はエンジンのページで使える有料カードです。そこにキーを入れて月の上限を設定してください。上限に達するとやりとりが止まり、1日の上限はその10分の1です。作られていますが、まだ実際に動かしたことはありません。",
  "connect.glm.line": "Z.ai のキーを使います。",
  "connect.glm.s1":
    "Z.ai の一般 API でキーを作ります。Coding Plan は使いません。",
  "connect.glm.s2":
    "キーを貼り付けて「保存」を押します。保存と同時にテストもします。",
  "connect.glm.note":
    "ここで使うのは Z.ai の無料の flash モデルだけです。Z.ai の Coding Plan は、同社が挙げたツールの中でしか使えないため、このページでは扱いません。",
  "connect.free.name": "何もない：無料で始める",
  "connect.free.line": "このコンピューターの Ollama、または無料モデル。",
  "connect.free.note": "有料のものが勝手にオンになることはありません。",
  "connect.free.members":
    "無料のクラウドモデルは軽いアシスタントに答えます。メンバーが使うのは、「エンジン」ページでそのメンバーにチェックを入れたときだけです。",
  "connect.free.noCards":
    "エンジンのサービスは、まだこれらのエンジンを一覧に出していません。",
  "connect.free.ollamaOn":
    "Ollama はオンです。チームはこのコンピューターから答えられます。",
  "connect.free.looking": "このコンピューターで Ollama を探しています…",
  "connect.free.found":
    "FreeDuet がこのコンピューターで Ollama を見つけました。",
  "connect.free.useOllama": "このコンピューターの Ollama を使う",
  "connect.free.noModel":
    "Ollama は動いていますが、まだモデルがありません。ターミナルでモデル名を付けて ollama pull を実行し、「もう一度探す」を押します。",
  "connect.free.missing":
    "このコンピューターでは Ollama が見つかりませんでした。",
  "connect.free.installOllama": "Ollama をインストール",
  "connect.free.lookAgain": "もう一度探す",
  "connect.free.openRouter": "または OpenRouter を開いて無料のキーを作る",
  "connect.look.name": "まず見てみる",
  "connect.look.line":
    "チームが働くところを見てみましょう。何も送信されません。",
  "connect.look.note":
    "用意した答えを返すサンプルモードは別のステップです。このページにはまだ入っていません。",
  "connect.look.soon": "「まず見てみる」は次に作ります。まだできていません。",
  // D285-connect-end
  // D286-engines-begin
  "engines.page.cardsTitle": "エンジン",
  "engines.page.on": "オン",
  "engines.page.off": "オフ",
  "engines.page.needsKey": "キーが必要",
  "engines.page.unavailable": "利用できません",
  "engines.page.turnOn": "オンにする",
  "engines.page.turnOff": "オフにする",
  "engines.page.details": "詳細",
  "engines.page.usageToday": "今日 {count}",
  "engines.page.noUsage": "今日はなし",
  "engines.page.paidWhy":
    "有料クレジット。今は無効です。FreeDuet は、あなたが決めた月の上限で有料エンジンを止める仕組みがまだないため、有料エンジンは実行しません。",
  "engines.page.orderTitle": "メンバーごとのエンジンの順番",
  "engines.page.orderNote":
    "チップをドラッグして並べ替え、「順番を保存」を押します。いつもと違う順番は確認を求めます。",
  "engines.page.col.first": "1番目",
  "engines.page.col.second": "2番目",
  "engines.page.col.third": "3番目",
  "engines.page.moreTitle": "使用状況と状態",
  "connect.chat.title": "AIをつなぐ",
  "connect.chat.body":
    "FreeDuet が答えるには AI が必要です。ひとつ選んでください。どれもワンクリックです。",
  "connect.chat.choices": "AIをつなぐ方法",
  "engines.providers.blurb.xai": "自分の xAI クレジットで使う Grok。",
  "engines.providers.blurb.kimi-api": "自分の Moonshot クレジットで使う Kimi。",
  "engines.providers.blurb.mistral-api":
    "自分の Mistral クレジットで使う Mistral 5。",
  "engines.providers.blurb.openai-api": "自分のクレジットで使う OpenAI API。",
  "engines.providers.blurb.zai-paid":
    "自分のクレジットで使う Z.ai の有料モデル。",
  "engines.providers.blurb.google-paid":
    "課金設定済みの Google プロジェクトで使う Gemini。",
  // D287-paid-card
  "engines.paid.spends":
    "このカードは、{provider} であなた自身のお金を使います。入力した月の上限に達すると、FreeDuet は止まります。",
  "engines.paid.key": "API キー",
  "engines.paid.keyKept":
    "キーは保存済みです。置き換えるときだけ新しいキーを貼り付けてください。",
  "engines.paid.cap": "月の上限（{currency}）",
  "engines.paid.capHint":
    "必須で、初期値はありません。有料エンジンすべての合計に適用されます。FreeDuet は、その10分の1の1日あたりの上限も守ります。複数の作業を同時に行うと、実行中の作業ごとに最大で1回のリクエスト分の費用だけ上限を超えることがあります。",
  "engines.paid.model": "モデル",
  "engines.paid.modelChoose": "モデルを選んでください",
  "engines.paid.prices":
    "価格は提供元のページから {date} に読み取ったものです。価格のないモデルは実行されません。",
  "engines.paid.members": "使えるメンバー",
  "engines.paid.membersNone":
    "誰も選ばれていません。軽いアシスタントだけが、無料のエンジンのあとに使います。",
  "engines.paid.save": "保存してテスト",
  "engines.paid.saved": "保存しました。次のメッセージから反映されます。",
  "engines.paid.summary":
    "上限：月 {month} {currency}、1日 {day} {currency}。有料エンジンすべての合計です。",
  "engines.paid.spent": "使用額：今月 {month}、今日 {today}。",
  "engines.paid.heldDaily":
    "今日は停止中：1日の上限に達しました。{until} から再開します。",
  "engines.paid.heldMonthly":
    "今月は停止中：月の上限に達しました。{until} から再開します。",
  "engines.paid.heldUnknown":
    "停止中：FreeDuet は1回の処理にいくらかかったか分からないため、上限を守れません。月が替わると再開します。",
  "engines.paid.switchedOff": "オフにしました。もう動きません。",
  "engines.paid.change": "上限やモデルを変更",
  "engines.page.noPriceWhy":
    "有料クレジットです。オフ：FreeDuet はこの提供元の価格ページを読めず、1回の処理の費用を数えられないため、実行しません。",
  "engines.providers.users.noPrice":
    "FreeDuet がこの提供元の価格を取得するまでオフです。",
  "engines.providers.refusal.cap_first":
    "先に月の上限を入力してください。初期値はなく、何も保存されていません。",
  "engines.providers.refusal.cap_shape":
    "月の上限は、0 より大きく小数点以下2桁までの数字にしてください。何も保存されていません。",
  "engines.providers.refusal.model_no_price":
    "FreeDuet にはそのモデルの価格がなく、費用を数えられません。一覧からモデルを選んでください。何も保存されていません。",
  "engines.providers.refusal.paid_not_ready":
    "FreeDuet はこのエンジンを上限内に収められなかったため、保存しませんでした。何も変更されていません。",
  "engines.providers.refusal.no_price":
    "FreeDuet はこの提供元の価格ページを読めなかったため、実行しません。何も変更されていません。",
  "engines.providers.refusal.paid_card":
    "このカードはお金を使います：月の上限を入力して、カードの「保存」ボタンを使ってください。何も変更されていません。",
  // D287-review
  "engines.paid.shared":
    "有料エンジンは月額の上限を1つだけ共有します。現在の上限：月 {cap} {currency}。",
  "engines.paid.replace":
    "共有の上限 {old} {currency} を {new} {currency} に置き換える。",
  "engines.paid.clear": "停止した理由を読みました：再開する",
  "engines.paid.cleared":
    "再開しました。費用が報告されなかったターンは数えません。プロバイダー自身の利用状況ページを確認してください。",
  "engines.providers.refusal.cap_replace":
    "有料エンジンは月額の上限を1つ共有しており、この保存で変更されます。置き換えるにはチェックを入れてください。何も保存されていません。",
  // D379: 設定ページの「バージョン」の項目。
  "updates.title": "バージョン",
  "updates.lead":
    "FreeDuet は、ボタンを押したときだけ新しいバージョンを確認します。何も更新しません。",
  "updates.check": "アップデートを確認",
  "updates.checking": "確認中…",
  "updates.same": "最新バージョンを使っています（{version}）。",
  "updates.newer":
    "新しいバージョンが出ています：{latest}（現在は {current}）。",
  "updates.unknown":
    "最新バージョンは {latest} です。このコピーはどのバージョンか示していません。",
  "updates.command":
    "アップデートするには、このコマンドをコピーして、FreeDuet が動いているコンピュータのターミナルで実行します。先に、FreeDuet を自動で再起動するものを止めてください。",
  "updates.failed": "確認できませんでした。もう一度試してください。",
  "updates.reason.offline":
    "このコンピュータから GitHub に接続できません。後でもう一度試してください。",
  "updates.reason.github_error":
    "GitHub が期待どおりに応答しませんでした。後でもう一度試してください。",
  "updates.reason.bad_answer":
    "GitHub の応答は FreeDuet が知っているバージョンを示していません。何も変更していません。",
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
  "preview.open": "プレビューを開く",
  "preview.back": "チャットに戻る",
  "preview.title": "{name}のプレビュー",
  "preview.reload": "再読み込み",
  "preview.width": "ページの幅",
  "preview.phone": "スマートフォン（390 px）",
  "preview.notPage":
    "このアドレスで表示できるのはウェブページ（.html）だけです。ほかのファイルはチャットから開いてください。",
  "preview.notPaired":
    "このブラウザーはFreeDuetが動いているパソコンとペアリングされていないため、このページを表示できません。先にペアリングしてください。方法はガイドにあります。",
  "preview.phoneNotSet":
    "スマートフォンからのアクセスが設定されていないため、スマートフォンで開けるアドレスがありません。設定方法はガイドにあります。",
  "preview.phoneScan":
    "ペアリング済みのスマートフォンでこのコードを読み取ると、このプレビューが開きます。",
  "preview.qrLabel": "このプレビューのアドレスのQRコード",
  "preview.guide": "スマートフォンのガイドを読む",
  "preview.mark": "問題の場所を指定",
  "preview.markStop": "指定をやめる",
  "preview.markHelp":
    "おかしい箇所をクリックしてください。このモードではクリックは選択だけになり、ページは最初から表示し直されます。",
  "preview.chosen": "メッセージと一緒に送る内容",
  "preview.item.element": "要素",
  "preview.item.part": "ページ上の名前",
  "preview.item.text": "テキスト",
  "preview.item.noText": "表示テキストなし",
  "preview.item.path": "ページ内の場所",
  "preview.item.box": "大きさと位置",
  "preview.boxValue":
    "{frameWidth} × {frameHeight} の画面内、位置 {x}, {y}、大きさ {width} × {height}",
  "preview.attachedAs":
    "これらの情報は添付ファイルとして送られ、あなたではなくページからの情報だと明記されます。",
  "preview.noPicture":
    "画像はまだ送られません。チャットで自分のスクリーンショットを添付できます。",
  "preview.words": "どこがおかしいですか？",
  "preview.send": "{name}に送る",
  "preview.sending": "送信中…",
  "preview.sendError":
    "送信できませんでした。入力した内容は残っています。もう一度お試しください。",
  "preview.notSent":
    "プレビューからのメッセージは送信されませんでした。メンバーはまだ対応中です。入力した内容は、プレビューページに残ります。同じ箇所をもう一度指定すると表示されます。",
  // D414-preview-page-end
  // D435-learning-switch
  "learningSwitch.title": "ミスから学ぶ",
  "learningSwitch.off": "オフ",
  "learningSwitch.propose": "提案のみ",
  "learningSwitch.apply": "自動で適用",
  "learningSwitch.offHelp":
    "メンバーは何も記録せず、レッスンも提案されません。承認済みのレッスンとスキルは引き続き使われ、自動で適用されたものは一時停止します。新しいスキルの提案も確認も行いません。",
  "learningSwitch.proposeHelp":
    "同じ種類のミスが別々の3日に起きると、Irisがレッスンを提案します。承認して初めて有効になります。Irisはメモからスキルも提案します。どれもあなたの承認を待ちます。",
  "learningSwitch.applyHelp":
    "別々の3日に起きたミスのレッスンは、承認なしで有効になります（1日最大{cap}件）。下の一覧で1件ずつオフにできます。これで学習したスキルが承認されることはありません。どれもあなたの判断を待ちます。",
  "learningSwitch.atTheComputer":
    "この設定は、FreeDuetが動いているコンピューターでのみ変更できます。",
  "learningSwitch.cannotApply":
    "ここでは「自動で適用」を使えません。このインストールでは、あなたとメンバーのコンピューターを区別できません。",
  "learningSwitch.dialogTitle": "レッスンを自動で適用する",
  "learningSwitch.warningAria": "警告",
  "learningSwitch.warning":
    "ミスの記録も、その分類も、レッスンの文章もモデルが作ります。メンバーが読んだページ、メール、ファイルの影響を受けている可能性があります。",
  "learningSwitch.warningUnread":
    "有効になる前にレッスンを確認する人はいません。",
  "learningSwitch.warningAccess":
    "レッスンは権限も承認の仕組みも変えません。ただし、すでに許可されている範囲でのメンバーの行動は左右されることがあります。Full access（確認なしで動く設定）でも同じです。",
  "learningSwitch.warningStays":
    "「自動で適用」をやめるとすぐに使われなくなり、もう一度オンにするとまた使われます。",
  "learningSwitch.warningWhere":
    "使われるのは、ここでもリモートでも、あなた自身がメンバーとチャットしている間と、その場で引き継がれた作業だけです。グループチャット、中継された返答、メンバーが単独で、または承認の後に続ける作業、ルーティン、トリガー、チェックイン、メッセージアプリでは使われません。",
  "learningSwitch.warningEveryone":
    "ユーザーが複数いる場合は、全員の会話に適用されます。",
  "learningSwitch.understood":
    "誰も読まないうちにレッスンが有効になることを理解しました。",
  "learningSwitch.confirm": "オンにする",
  "learningSwitch.appliedTitle": "自動で適用されたレッスン",
  "learningSwitch.seen": "このミスは別々の{days}日に起きました。適用日：{date}",
  "learningSwitch.switchOff": "オフにする",
  "learningSwitch.switchOffAria": "レッスン {code} をオフにする",
  "learningSwitch.withdrawn":
    "レッスン {code} をオフにしました。承認待ちだった変更（{change}）も取り下げました。承認するものはもうありません。",
  "learningSwitch.loadError": "この設定を読み込めませんでした。",
  "learningSwitch.saveError": "変更を保存できませんでした。",
  "learningSwitch.paused":
    "一時停止中：ここで「自動で適用」を選んでいない間は使われません。もう一度オンにすると、また使われます。",
  "learningSwitch.unreachable":
    "FreeDuetは、この設定を保存するサービスに接続できません。起動スクリプト（scripts/start.sh、Windowsではランチャー）でFreeDuetを再起動してから、このページを再読み込みしてください。",
  // D435-learning-switch-end
  // D451-learned-skills
  "learnedSkills.title": "身につけたスキル",
  "learnedSkills.description":
    "あなたのメモから作られたスキルです。承認するまで何も使われません。",
  "learnedSkills.empty":
    "学習したスキルはまだありません。5件のメモが同じ種類の作業に関するものになると、Irisが提案します。",
  "learnedSkills.loadError":
    "FreeDuet がスキルを読み込めませんでした。ページを再読み込みしてください。",
  "learnedSkills.setting": "不合格のスキルも承認できるようにする",
  "learnedSkills.warningLead": "チェックが不合格でも、あなたは承認できます。",
  "learnedSkills.warningAria": "注意",
  "learnedSkills.warningWrong":
    "不合格のスキルには、メモで裏づけられない手順や、メモと食い違う手順が含まれることがあります。",
  "learnedSkills.warningRead":
    "承認する前に、すべての手順と引用を読んでください。",
  "learnedSkills.warningAccess":
    "新しいツールや権限は増えません。今あなたに確認される操作は、これからも確認されます。",
  "learnedSkills.understood": "理解しました",
  "learnedSkills.turnOn": "オンにする",
  "learnedSkills.atTheComputer":
    "変更できるのは、FreeDuet が動いているコンピューターだけです。",
  "learnedSkills.cannotActivate":
    "この環境ではあなたとメンバーのコンピューターを区別できないため、ここでは何も有効にできません。",
  "learnedSkills.needsSetting":
    "このスキルは不合格です。承認するには、先に「不合格のスキルも承認できるようにする」をオンにしてください。",
  "learnedSkills.forMember": "担当：{name}",
  "learnedSkills.forTeam": "チーム全員",
  "learnedSkills.statusWaiting": "回答待ち",
  "learnedSkills.statusWaitingRevision": "オン（新しい版が回答待ち）",
  "learnedSkills.statusOn": "オン",
  "learnedSkills.statusOff": "オフ",
  "learnedSkills.statusClosed": "未承認",
  "learnedSkills.oldText": "承認済みの文章",
  "learnedSkills.newText": "新しい文章",
  "learnedSkills.whenToUse": "使う場面：",
  "learnedSkills.ifFails": "手順が失敗したら：",
  "learnedSkills.noQuote": "この手順を裏づけるメモの正確な引用はありません。",
  "learnedSkills.evidenceGone": "根拠のメモはもうありません。",
  "learnedSkills.labelGrounded": "引用は手順を裏づけています",
  "learnedSkills.labelHallucinated": "引用は手順を裏づけていません",
  "learnedSkills.labelContradicted": "メモは逆のことを述べています",
  "learnedSkills.checkedBy": "チェック担当：{engine}",
  "learnedSkills.share":
    "裏づけのある手順：{total} 件中 {grounded} 件（{percent}%）",
  "learnedSkills.score": "スコア：{score}",
  "learnedSkills.scores": "スコア：{score}（以前：{previous}）",
  "learnedSkills.reasonContradicted": "不合格：メモと食い違う手順があります。",
  "learnedSkills.reasonNotGrounded":
    "不合格：裏づけのある手順が 80% 未満です。",
  "learnedSkills.reasonNoHigherScore":
    "不合格：新しい文章のスコアが前の文章を上回っていません。",
  "learnedSkills.reasonNoAnswer":
    "未チェック：どのモデルからも回答がありません。",
  "learnedSkills.reasonBadAnswer":
    "未チェック：モデルの回答を読み取れませんでした。",
  "learnedSkills.reasonBaseChanged":
    "未チェック：承認済みの文章が変わったため、もう一度チェックが必要です。",
  "learnedSkills.use":
    "承認すると、これらのメンバーは、Irisがあなたに代わって任せる作業のうち合うものでこのスキルを自分から使います。メンバーとのチャットで / から選ぶこともできます。新しいツールや権限は与えられません。",
  "learnedSkills.commandNote": "学習したスキル：{title}",
  "learnedSkills.checking": "チェック中です。数分かかることがあります。",
  "learnedSkills.approve": "承認",
  "learnedSkills.approveAnyway": "それでも承認",
  "learnedSkills.refuse": "いいえ",
  "learnedSkills.recheck": "再チェック",
  "learnedSkills.switchOff": "オフにする",
  "learnedSkills.switchOn": "オンにする",
  "learnedSkills.switchOffNote":
    "オフにすると、新たに使われることはなくなります。/ で選んだ会話では、メンバーは引き続きそのスキルを読んで従うことができます。",
  "learnedSkills.rollback": "この版に戻す",
  "learnedSkills.delete": "削除",
  "learnedSkills.deleteTitle": "このスキルを削除しますか？",
  "learnedSkills.deleteBody":
    "「{title}」はすべての版とその引用ごと削除されます。元に戻せません。残るもの：その種類に分類されたメモに付いた作業の種類の名前、Irisとの会話に書かれた下書きと引用、そしてすぐに再提案しないための作業の種類の指紋と日付です。メンバーはこのスキルを使わなくなります。使われた会話には、本文が残ることがあります。/ で選んだ会話では、メンバーは引き続きそのスキルを読んで従うことができます。",
  "learnedSkills.history": "ほかの版（{count}）",
  "learnedSkills.version": "第 {number} 版",
  "learnedSkills.stateProposed": "回答待ち",
  "learnedSkills.stateActive": "承認済み",
  "learnedSkills.stateSuperseded": "置き換え済み",
  "learnedSkills.stateRefused": "あなたが却下",
  "learnedSkills.stateNotChecked": "未チェック",
  "learnedSkills.stateDidNotPass": "不合格",
  "learnedSkills.stateWithdrawn":
    "取り下げ：使ったメモが削除または変更されました",
  "learnedSkills.errorGone": "このスキルはもうありません。",
  "learnedSkills.errorChanged":
    "このスキルは変わりました。もう一度読んでください。",
  "learnedSkills.errorStale":
    "この版のチェック後に、承認済みの文章が変わりました。何も有効にしていません。もう一度チェックが必要です。",
  "learnedSkills.errorVerdict":
    "読んだ後に、この版のチェック結果が変わりました。何も有効にしていません。もう一度読んでください。",
  "learnedSkills.errorTrail":
    "操作を記録できなかったため、何も変更していません。もう一度お試しください。",
  "learnedSkills.errorSave": "うまくいきませんでした。もう一度お試しください。",
  // D451-learned-skills-end
  // D506-opening-start
  "opening.label": "あなたの対応待ち",
  "opening.waitingNamed": "{name}さんの対応待ち",
  "opening.toDecide": "件の判断",
  "opening.first": "最初の依頼：{ago}",
  "opening.more": "すべてタスクで見る（{count}）",
  "opening.review": "確認する",
  "opening.reviewNamed": "確認する：{title}",
  "opening.answerButton": "答える",
  "opening.back": "戻る",
  "opening.toChat": "会話を開く",
  "opening.setting.title": "チャットを開いたとき",
  "opening.setting.description":
    "あなたの許可を待つものがあれば、チャットの最初に大きく表示できます。選択はこのブラウザーに保存されます。",
  "opening.setting.lake": "湖の画面",
  "opening.setting.plain": "シンプル",
  "opening.setting.off": "会話",
  "opening.answer.title": "メール、支払い、その他の操作",
  "opening.answer.reviewHint":
    "許可する前に、依頼を一つずつ読みます。すぐに許可できるのは、メールの整理だけです。",
  "opening.answer.directHint":
    "「今回だけ許可」が最初の画面に表示されます。メールへの返信も対象です。新しいメールと、毎回確認する依頼は、先に内容が開きます。送信したものは取り消せません。",
  "opening.answer.review": "先に読む",
  "opening.answer.direct": "すぐに許可",
  // D506-opening-end
};
