import type { Entries } from "../translate";

/**
 * The source of every word of the app's own interface that is translated (docs/M1_PLAN.md D181).
 * English is the source: every other catalogue in this folder has exactly these keys, and a value left
 * empty there reads as English. Plural entries take `{count}`; a placeholder is `{name}`.
 *
 * Generated once from the first extraction; edited by hand since. Group by the screen a key is drawn on
 * (the prefix before the first dot).
 */
export const EN = {
  "sign.title": "Sign in to {product}",
  "sign.mascot.alt": "Iris, the mascot of {product}",
  "sign.continueWith": "Continue with {provider}",
  "sign.opening": "Opening {provider}…",
  "sign.openError": "Couldn't open {provider} sign-in. Try again.",
  "sign.ssoRequired":
    "Your organization requires you to sign in with your company account.",
  "sign.pairLead":
    "This browser is not paired with {product} yet. On the computer it runs on, run",
  "sign.pairTail": ": it opens {product} here, ready to use.",
  "sign.notSetUp": "Sign-in isn't set up yet. An admin has to set it up first.",
  "sign.or": "or",
  "sign.emailPlaceholder": "you@company.com",
  "sign.openingCompany": "Opening…",
  "sign.continueCompany": "Continue with your company account",
  "sign.adminSignIn": "Admin sign-in",
  "sign.noCompany": "No company sign-in is set up for that address.",
  "shell.menu": "Menu",
  "shell.everything": "Everything",
  "shell.everythingLine": "All chat context across every channel",
  "shell.channelsError": "Couldn't load your channels. Reload the page.",
  "shell.channels": "Channels",
  "shell.newChannel": "New channel",
  "shell.archived": "Archived",
  "shell.archivedChannels": "Archived channels",
  "shell.unarchive": "Unarchive",
  "shell.unarchiveNamed": "Unarchive {name}",
  "shell.earlier": "Earlier conversations",
  "shell.newConversation": "New conversation",
  "shell.newConversationKept":
    "Your earlier conversation with {name} moves to Archived once you send the first message, and you can still open and read it. {name} keeps everything remembered: nothing is deleted.",
  "shell.newConversationWorking":
    "{name} is still working in the earlier conversation and finishes there. Nothing is cancelled. That conversation moves to Archived once you send the first message here.",
  "shell.manage": "Manage",
  "shell.signOut": "Sign out",
  "nav.bots": "Members",
  "nav.connections": "Connections",
  "nav.capabilities": "Capabilities",
  "nav.routines": "Routines",
  "nav.approvalRules": "Approval rules",
  "nav.admin": "Admin",
  "nav.dashboard": "Dashboard",
  "nav.settings": "Settings",
  "tab.main": "Main",
  "tab.chat": "Chat",
  "tab.tasks": "Tasks",
  "tab.make": "Make",
  "tab.waiting": "{tab}, {badge} waiting",
  "header.chat": "{product} chat",
  "header.settings": "Your settings",
  "header.back": "Back",
  "header.more": "More",
  "composer.ask": "Ask anything",
  "composer.message": "Message",
  "composer.queue": "Queue message",
  "composer.send": "Send message",
  "composer.stop": "Stop the member",
  "composer.showCall": "Show voice call",
  "composer.startCall": "Start voice call",
  "composer.callBot": "Call this member",
  "composer.callUnsupported":
    "Voice calls need a microphone and a secure (HTTPS) connection",
  "composer.speak": "Speak a message",
  "composer.dictateTitle": "Say everything you need to do",
  "composer.attach": "Attach a file",
  "composer.moreUnavailable": "More message options unavailable",
  "composer.messageNamed": "Message {name}",
  "chat.botsError": "Couldn't load your members. Reload the page.",
  "chat.noBots": "There are no members yet.",
  "chat.conversationError": "Couldn't load your conversation. Reload the page.",
  "chat.stillStarting":
    "The conversation is still starting. Try again in a moment.",
  "chat.startError": "Couldn't start the conversation. Try again.",
  "attention.questions": {
    one: "{count} question",
    other: "{count} questions",
  },
  "attention.approvals": {
    one: "{count} approval",
    other: "{count} approvals",
  },
  "attention.handoffs": {
    one: "{count} stalled hand-off",
    other: "{count} stalled hand-offs",
  },
  "attention.unread": {
    one: "{count} unread conversation",
    other: "{count} unread conversations",
  },
  "attention.needYou": {
    one: "{count} thing needs you",
    other: "{count} things need you",
  },
  "attention.open": "{summary}. Open Members to deal with them.",
  "attention.unreadMessages": "Unread messages",
  "bots.new": "New member",
  "bots.purpose":
    "Your members and the ones shared with you. See what each is doing and what it needs from you.",
  "bots.loadError": "Couldn't load your members. Reload the page.",
  "bots.needsYou": "Needs you",
  "bots.pinned": "Pinned",
  "bots.yours": "Yours",
  "bots.shared": "Shared with you",
  "bots.allPinned": "Your members are all pinned above.",
  "bots.allNeedYou": "Your members are all under Needs you.",
  "bots.none": "You don't have any members yet. Create one with New member.",
  "bots.nobodyShared": "Nobody has shared a member with you yet.",
  "bots.hide": "Hide",
  "bots.show": "Show",
  "bots.hidden": "Hidden",
  "bots.hiddenDescription": {
    one: "{count} member you hid. Only your list changes.",
    other: "{count} members you hid. Only your list changes.",
  },
  "bots.paused": "Paused",
  "bots.message": "Message",
  "bots.wroteIn": {
    one: "{name} wrote in {count} conversation you have not read.",
    other: "{name} wrote in {count} conversations you have not read.",
  },
  "bots.readNewest": "Read newest",
  "bots.resuming": "Resuming…",
  "bots.pausedResume": "Paused. Resume",
  "botPage.purpose": "What this member is doing for you and how it's set up.",
  "botPage.fallbackTitle": "Member",
  "botPage.openError":
    "Couldn't open this member. It may not be shared with you.",
  "profile.forYou": "For you",
  "profile.settingsError":
    "Couldn't load this member's settings. Reload the page.",
  "profile.active": "Active",
  "profile.pausedDescription":
    "Paused. Nothing runs for you until you turn it back on.",
  "profile.activeDescription":
    "Runs its routines, responsibilities, hand-offs and follow-ups for you.",
  "profile.notifications": "Notifications",
  "profile.notifyDescription": "{level}. Sidebar badges always show.",
  "profile.notify.all": "Everything",
  "profile.notify.needsInput": "Only when it needs me",
  "profile.notify.none": "Nothing (badges only)",
  "profile.browserNotifications": "Browser notifications",
  "profile.browserOff":
    "Off in this browser. Turn them on to hear when a member needs you.",
  "profile.turnOn": "Turn on",
  "profile.startConversation": "Start a conversation.",
  "stalled.what": "{name} did not finish: {task}",
  "stalled.why": "Why: {reason}.",
  "stalled.retryError": "Could not try again. It may already be running.",
  "stalled.dismissError": "Could not dismiss it. It may already be running.",
  "stalled.dismissing": "Dismissing…",
  "stalled.dismissed": "Dismissed",
  "stalled.dismiss": "Dismiss",
  "stalled.retrying": "Trying again…",
  "stalled.queued": "Queued again",
  "stalled.retry": "Try again",
  "stalled.open": "Open conversation",
  "dash.title": "Dashboard",
  "dash.notAvailable": "Not available yet",
  "dash.tokensNotCounted": "No turn has been counted yet today.",
  "dash.countsUnavailable": "The token counts are not available now.",
  "dash.enginesLink": "Manage engines",
  "dash.teamLink": "All members",
  "dash.waitingForYou": "Waiting for you",
  "dash.available": "Available",
  "dash.loading": "Loading your team…",
  "dash.nothingWaits": "Nothing waits for you.",
  "dash.thingsWait": {
    one: "{count} thing waits for you.",
    other: "{count} things wait for you.",
  },
  "dash.partialCount": "{reported} of {turns} attempts reported a count",
  "dash.inputPlusOutput": "Input plus output, as each engine reported it",
  "dash.nothingSaved": "Nothing went through a free engine yet today",
  "dash.firstFor": {
    one: "first for {count} member",
    other: "first for {count} members",
  },
  "dash.members": { one: "{count} member", other: "{count} members" },
  "dash.indicators": "Indicators",
  "dash.tokensToday": "Tokens today",
  "dash.savedToday": "Saved with free engines today",
  "dash.waitingSub": "Questions, approvals and stalled hand-offs",
  "dash.nextRoutine": "Next routine",
  "dash.noRoutine": "No routine is scheduled.",
  "dash.team": "Team",
  "dash.engines": "Engines",
  "dash.noEngine": "No engine is set up yet.",
  "dash.perMemberAria": "Tokens per member",
  "dash.perMember": "Tokens per member, today",
  "dash.foot":
    "Counts are what each engine reported, in UTC days. A recent-activity log and a plan-limit gauge are not available yet.",
  "voice.heardNothing":
    "I didn't hear anything. Tap the microphone to try again, or type.",
  "voice.tapWhenDone": "Tap the microphone when you're done",
  "voice.discard": "Discard",
  "voice.start": "Start dictation",
  "voice.stopAndSend": "Stop dictation and send",
  "voice.typeInstead": "Type instead",
  "voice.retry": "Retry",
  "voice.recordAgain": "Record again",
  "voice.writing": "Writing what you said…",
  "voice.listeningStop": "Listening… I'll stop when you pause",
  "voice.listening": "I'm listening, just start talking",
  "voice.permission": "Waiting for microphone permission…",
  "voice.widget.unavailable": "Call unavailable",
  "voice.widget.connecting": "Connecting…",
  "voice.widget.speaking": "{name} is speaking",
  "voice.widget.working": "Working on your request",
  "voice.widget.muted": "Your microphone is muted",
  "voice.widget.listening": "Listening to you",
  "voice.widget.ready": "Ready when you are",
  "voice.widget.label": "Voice call with {name}",
  "voice.widget.duration": "Call duration",
  "voice.widget.expand": "Expand voice call",
  "voice.widget.expandTitle": "Expand call",
  "voice.widget.end": "End voice call",
  "voice.widget.endTitle": "End call",
  "voice.widget.returnChat": "Return to chat",
  "voice.widget.returnChatTitle": "Return to chat · keep call open",
  "voice.widget.settings": "Call settings",
  "voice.widget.captions": "Show live captions",
  "voice.widget.captionsEmpty":
    "Speak when you’re ready. This call is part of this conversation.",
  "voice.widget.you": "You",
  "voice.widget.youMuted": "You · microphone muted",
  "voice.widget.youNamed": "{name} (you)",
  "voice.widget.mute": "Mute your microphone",
  "voice.widget.unmute": "Unmute your microphone",
  "voice.widget.muteTitle":
    "Mute your microphone · you’ll still hear the member",
  "voice.session.slow":
    "The call took too long to connect. Check microphone permission and try again.",
  "voice.session.timeLimit":
    "This call reached its 15-minute limit. You can start a new call.",
  "voice.session.muteFailed":
    "The microphone could not be changed. Please call again.",
  "voice.session.lost": "The voice connection was lost.",
  "voice.session.startFailed": "Could not start the voice call.",
  "voice.session.transcriptLimit":
    "This call reached its transcript limit. Start a new call to continue.",
  "voice.session.responseFailed":
    "The voice service could not complete its response. Please call again.",
  "voice.session.serviceError":
    "The voice service reported an error. Please end the call and try again.",
  "voice.webrtc.unsupported":
    "This browser does not support WebRTC voice calls.",
  "voice.webrtc.playback":
    "Audio playback was blocked. Allow sound in your browser, then call again.",
  "voice.webrtc.lost":
    "The voice connection was lost. Your chat is still available. Call again to reconnect.",
  "voice.webrtc.micGone":
    "The microphone disconnected. Check it and call again.",
  "voice.webrtc.channelFailed":
    "The voice connection failed. Please call again.",
  "voice.webrtc.ended": "The voice call ended. You can call again.",
  "voice.webrtc.unreadable":
    "The voice service returned an unreadable event. Please call again.",
  "voice.webrtc.connectFailed":
    "Could not connect the voice call. Please try again.",
  "voice.webrtc.invalid":
    "The voice service returned an invalid connection. Please try again.",
  "voice.webrtc.notConnected": "The voice call is no longer connected.",
  "voice.websocket.audio":
    "This browser could not start call audio. Allow sound and try again.",
  "voice.websocket.config": "Invalid voice connection configuration.",
  "voice.websocket.address": "Unsupported voice service address.",
  "voice.websocket.startFailed": "Could not start the voice call.",
  "voice.websocket.connect":
    "Could not connect to Grok Voice. Check your connection and try again.",
  "voice.websocket.closed":
    "The voice connection closed. Your chat is still available.",
  "voice.websocket.notConnected": "The voice call is no longer connected.",
  "voice.websocket.invalid":
    "The voice service sent invalid audio or controls. Please call again.",
  "voice.websocket.slow":
    "Your connection is too slow for live audio. Please call again.",
  "voice.websocket.micGone":
    "The microphone disconnected. Check it and call again.",
  "voice.connection.unsupported":
    "Voice calls need a supported browser and HTTPS or localhost.",
  "voice.connection.unavailable":
    "Voice calls are unavailable. Check the deployment's voice configuration.",
  "voice.connection.transport":
    "This deployment uses an unsupported voice connection.",
  "dictation.controls.dictate": "Dictate a message",
  "dictation.controls.cancel": "Cancel dictation",
  "dictation.controls.transcribing": "Transcribing…",
  "dictation.controls.listening": "Listening",
  "dictation.controls.duration": "Recording duration",
  "dictation.controls.stop": "Stop and transcribe",
  "dictation.controls.stopTitle": "Stop and add to draft",
  "dictation.controls.send": "Transcribe and send",
  "dictation.recording.secure":
    "The microphone only works on a secure page. Open FreeDuet on the computer where it runs (localhost), or ask whoever runs it to put it behind https.",
  "dictation.recording.noRecorder":
    "This browser cannot record audio. Try an up-to-date Chrome, Edge, Firefox or Safari.",
  "dictation.recording.noFormat":
    "This browser cannot record a supported audio format.",
  "dictation.recording.tooLarge":
    "Recording is too large. Try a shorter message.",
  "dictation.recording.stopped":
    "The microphone stopped recording. Please try again.",
  "dictation.recording.interrupted":
    "Recording was interrupted. Please try again.",
  "dictation.recording.empty":
    "The recording is empty or unsupported. Please record again.",
  "dictation.recording.noSpeech":
    "No speech was detected. Try recording again.",
  "dictation.recording.failed": "Transcription failed. Please retry.",
  "dictation.session.denied":
    "Microphone access was denied. Allow it in your browser and try again.",
  "dictation.session.startFailed":
    "Could not start recording. Check your microphone and try again.",
  "dictation.session.finishFailed":
    "Could not finish recording. Please record again.",
  "dictation.session.transcribeFailed": "Transcription failed. Please retry.",
  "home.bots": "Meet your team and manage each member.",
  "home.capabilities": "Skills and memory.",
  "home.connectionsLabel": "Accounts, apps and mail rules",
  "home.connections": "Connect an account, an app or your mail.",
  "home.setupLabel": "Setup checklist",
  "home.setup": "See what is set up and what is left.",
  "home.approvalsLabel": "Approval rules and Full access",
  "home.approvals": "What a member may do without asking you.",
  "home.passwordsLabel": "Passwords",
  "home.passwords": "Passwords your team may use.",
  "home.routines": "Work that repeats on its own, and the week view.",
  "home.notifications": "Where updates reach you.",
  "home.admin": "Computers, credentials, boundaries, people and audit.",
  "home.engines":
    "Who answers for each member, in which order, and how much they used today. Your subscription stays first until you change the order.",
  "home.safety": "Safety",
  "home.jobs": "Jobs",
  "home.system": "System",
  "settings.description":
    "Manage your team, connected accounts and personal preferences.",
  "settings.sections": "Settings sections",
  "settings.workspace": "Workspace",
  "settings.preferences": "Preferences",
  "settings.devices": "Devices & info",
  "settings.appearance": "Appearance",
  "settings.matchPhone": "Match phone",
  "settings.light": "Light",
  "settings.dark": "Dark",
  "settings.voice": "Voice",
  "settings.shortcuts": "Keyboard shortcuts",
  "language.section": "Language",
  "language.title": "App language",
  "language.description":
    "The language of menus and buttons. Your team writes to you in the language set in chat.",
  "language.auto": "Automatic (browser)",
  "settings.descriptionPlain": "How {product} looks and works for you.",
  "wide.yourTeam": "Your team",
  "wide.team": "Team",
  "wide.stateWaiting": "Waiting for you",
  "wide.stateWorking": "Working on it",
  "wide.memberLabel": "{name}, {line}",
  "chat.continue.button": "Continue",
  "chat.continue.buttonChecked": "Check, then continue",
  "chat.continue.warning":
    "Some actions may already have happened. Check before you continue.",
  "chat.continue.noResult": "no result",
  "chat.continue.handoff": "Ask a colleague",
  "chat.continue.otherAction": "Another action",
  "chat.continue.message":
    "Continue from where you stopped. Do not repeat what you already wrote.",
  "chat.continue.messageChecked":
    "Continue from where you stopped. First check what was already done. Do not repeat an action that may have happened; if you cannot tell, ask me.",
  "chat.continue.notSent":
    "Nothing was sent. Reload the page and check the conversation.",
  "chat.loadingConversation": "Loading this conversation",
  "chat.readAloud": "Read aloud",
  "chat.stopReading": "Stop reading",
  "chat.listen": "Listen",
  "chat.stopListening": "Stop listening",
  "chat.thinking": "Thinking",
  "chat.step.thinking": "Thinking it through",
  "chat.step.stillWorking": "Still working on it",
  "chat.step.takingLonger": "Taking longer than usual",
  "chat.step.searchEmail": "Searching your email",
  "chat.step.readEmail": "Reading your email",
  "chat.step.calendar": "Checking your calendar",
  "chat.step.searchWeb": "Searching the web",
  "chat.step.readWeb": "Reading a web page",
  "chat.step.browser": "Working in your browser",
  "chat.step.sendEmail": "Sending your email",
  "chat.step.startTask": "Starting a task",
  "chat.step.memory": "Checking memory",
  "chat.step.working": "Working on it",
  "chat.queued": "Queued",
  "chat.removeQueued": "Remove queued message: {what}",
  "chat.remove": "Remove",
  "chat.routineRan": "Routine ran.",
  "chat.firstDayYes": "Sounds right",
  "chat.firstDayNo": "Something's off",
  "chat.tryingAgain": "Trying again.",
  "chat.responsibilityRan": "Responsibility ran.",
  "chat.trigger": "Trigger:",
  "chat.details": "Details",
  "chat.via": "via {source}",
  "chat.untitledFile": "Untitled file",
  "chat.attachment": "Attachment",
  "chat.attachmentLower": "attachment",
  "chat.attachmentNamed": "Attachment: {name}",
  "chat.unavailableNamed": "{name} is unavailable.",
  "chat.unavailable": "This attachment is unavailable.",
  "chat.openNamed": "Open {name}",
  "chat.close": "Close",
  "chat.generatedInterface": "This member's generated interface",
  "chat.usedBrowser": "Used the browser",
  "chat.hostAndMore": "{host} and {amount} more",
  "chat.searchedWeb": "searched the web",
  "chat.readPages": {
    one: "read {amount} page",
    other: "read {amount} pages",
  },
  "chat.browsedPages": {
    one: "browsed {amount} page",
    other: "browsed {amount} pages",
  },
  "chat.usedBrowserPhrase": "used the browser",
  "chat.usedNamed": "used {name}",
  "chat.usedConnectors": {
    one: "used {amount} connector",
    other: "used {amount} connectors",
  },
  "chat.usedTools": {
    one: "used {amount} tool",
    other: "used {amount} tools",
  },
  "chat.andJoin": "{head} and {last}",
  "chat.inProgress": "In progress",
  "chat.waitingForYou": "Waiting for you",
  "chat.notCompleted": "Not completed",
  "chat.blocked": "Blocked",
  "chat.didntWork": "Didn't work",
  "chat.couldntFinishStep": "Couldn't finish this step.",
  "chat.issues": {
    one: "{amount} issue",
    other: "{amount} issues",
  },
  "settings.changesTitle": "Changes made in chat",
  "settings.changesDescription":
    "Settings a member changed from chat. Undo puts the old value back for seven days, and only while the setting still holds the value the change set.",
  "settings.changesLoading": "Loading changes…",
  "settings.changesEmpty": "No changes made in chat yet.",
  "settings.undoFailed": "Couldn't undo the change. Try again.",
  "settings.levelAll": "everything",
  "settings.levelNeedsInput": "only when it needs you",
  "settings.memberAdded": "{member} was added to your team",
  "settings.nameChanged": "{bot}: your name for it went from {from} to {to}",
  "settings.nameOwn": "its own name",
  "settings.languageChanged":
    "Your language for the team went from {from} to {to}",
  "settings.deploymentOwn": "the deployment's own",
  "settings.toneChanged": "{bot}: tone went from {from} to {to}",
  "settings.notifyChanged": "{bot}: notifications went from {from} to {to}",
  "settings.undone": "Undone",
  "settings.undoGone": "Undo is no longer possible",
  "settings.undoing": "Undoing…",
  "settings.undo": "Undo",
  "settings.devicesTitle": "Your devices",
  "settings.devicesDescription":
    "Sign in to the {product} app on your phone and turn on notifications to add it here.",
  "settings.devicesEmpty": "No devices yet.",
  "settings.deliveriesTitle": "Recent deliveries",
  "settings.deliveriesEmpty": "No deliveries yet.",
  "settings.repositories": "Repositories",
  "settings.repositoriesDescription":
    "Add a repository here, then add a webhook in GitHub with the address below and the same secret. Its events, like issues.opened, can then start a responsibility.",
  "settings.addRepository": "Add a repository",
  "settings.repositoriesEmpty":
    "No repositories yet. Add one with Add a repository.",
  "settings.repository": "Repository",
  "settings.webhookSecret": "Webhook secret",
  "settings.disconnect": "Disconnect",
  "settings.sameSecret":
    "Use the same secret when you add the webhook in GitHub.",
  "settings.cancel": "Cancel",
  "settings.connectEvents": "Connect events",
  "settings.needsReconnect": "Needs reconnecting",
  "settings.needsReconnectHandle": "Needs reconnecting · @{handle}",
  "settings.linked": "Linked",
  "settings.yourAccount": "Your account",
  "settings.cantLink":
    "You can't link a {provider} account yet. An admin has to set it up first.",
  "settings.loadAccountError": "Couldn't load your account: {error}",
  "settings.checkLinkError":
    "Couldn't check whether you can link this account: {error}",
  "settings.slackCodeError": "Couldn't create a Slack code: {error}",
  "settings.githubConnectError": "Couldn't connect GitHub: {error}",
  "settings.linkSlack": "Link your Slack account",
  "settings.copied": "Copied",
  "settings.copy": "Copy",
  "settings.copyFailed": "Couldn't copy. Select the code and copy it yourself.",
  "settings.codeExpires": "The code works once and expires in 10 minutes.",
  "settings.done": "Done",
  "settings.notLinked": "Not linked",
  "settings.connect": "Connect",
  "settings.connectNamed": "Connect {name}",
  "settings.disconnectNamed": "Disconnect {name}",
  "settings.disconnectError": "Couldn't disconnect {name}: {error}",
  "settings.githubLinked": "Your GitHub account is linked.",
  "settings.githubLinkFailed": "Couldn't link your GitHub account. Try again.",
  "settings.githubTaken":
    "That GitHub account is linked to someone else in {product}. Sign in to GitHub with another account and try again, or ask an admin.",
  "settings.emphasisTitle": "Message list emphasis",
  "settings.emphasisDescription":
    "Choose which line stands out in the sidebar.",
  "settings.emphasisBot": "Member name",
  "settings.emphasisConversation": "Conversation title",
  "settings.loading": "Loading…",
  "settings.saving": "Saving…",
  "settings.emphasisPreview": "Message list preview",
  "settings.sampleBot": "General Assistant",
  "settings.sampleTitle": "Plan next week",
  "settings.readAloudTitle": "Read replies aloud",
  "settings.privacy": "Privacy",
  "settings.maskingTitle": "Hide keys and personal data from cloud engines",
  "settings.maskingDescription":
    "Keys, passwords, email addresses and card numbers are replaced with placeholders before a prompt reaches a cloud engine, and put back in the reply. This includes Claude Code with your own plan: FreeDuet hides them in the text and the tool results it hands to Claude Code, and puts them back before anything is shown or run. Not covered: pictures, the tool list, and secrets in a form FreeDuet does not recognise. Free engines that take no key, or run on this computer or your home network, are left as they are.",
  "settings.maskingSaveError": "Could not save this setting.",
  "settings.planCapSection": "Claude plan",
  "settings.planCapTitle":
    "Stop using Claude Code at this share of the plan's week",
  "settings.planCapDescription":
    "When the plan's use for the week reaches this share, FreeDuet stops using Claude Code with your plan until the week ends, and members move to the next engine of their chain. The plan reports one share for the whole login, your own work included: FreeDuet cannot see the rest, and the plan does not report its limit in tokens. This adds no paid engine to any chain: a paid engine runs only if you switched it on yourself, with your own limits. Off by default. It covers members' turns only, not small helper calls.",
  "settings.planCapOff": "Off",
  "settings.planCapUse": "Plan use this week: {percent}. The week ends {time}.",
  "settings.planCapHeld": "Held for FreeDuet until {time}.",
  "settings.planCapNoReading":
    "No reading yet this week: it appears after the next turn on Claude Code.",
  "settings.planCapSaveError": "Could not save this setting.",
  "settings.planCapNotInForce":
    "The cap is not in force now: FreeDuet could not start its engine router.",
  // D337: step titles of Dax's tools, and the note that Italian is read by Google.
  "tool.title.market_snapshot": "Market snapshot",
  "tool.title.paper_order": "Paper order",
  "tool.title.paper_portfolio": "Paper portfolio",
  // D337: the own tools' step words (lib/plugins/tool-name.ts), read by the step line and the pill.
  "tool.own.show_app_access.running": "Checking your apps",
  "tool.own.show_app_access.done": "Checked your apps",
  "tool.own.morning_brief.running": "Reading your mail and calendar",
  "tool.own.morning_brief.done": "Read your mail and calendar",
  "tool.own.add_tasks.running": "Adding to your Tasks",
  "tool.own.add_tasks.done": "Added to your Tasks",
  "tool.own.make_page.running": "Putting it together",
  "tool.own.make_page.done": "Put it together",
  "tool.own.offer_task.running": "Adding a task",
  "tool.own.offer_task.done": "Added a task",
  "tool.own.start_task.running": "Starting a task",
  "tool.own.start_task.done": "Started a task",
  "tool.own.recall_personal_memory.running": "Checking memory",
  "tool.own.recall_personal_memory.done": "Checked memory",
  "tool.own.engines_overview.running": "Reading the Engines page",
  "tool.own.engines_overview.done": "Read the Engines page",
  "tool.own.sort_notes.running": "Sorting the notes",
  "tool.own.sort_notes.done": "Sorted the notes",
  "tool.own.propose_skill.running": "Drafting a skill",
  "tool.own.propose_skill.done": "Drafted a skill",
  "tool.own.remember_personal_fact.running": "Saving to memory",
  "tool.own.remember_personal_fact.done": "Saved to memory",
  "tool.personal.searchEmail.running": "Searching your email",
  "tool.personal.searchEmail.done": "Searched your email",
  "tool.personal.searchEmail.plain": "Search your email",
  "tool.research.search": "Search the web",
  "tool.research.fetch": "Read web pages",
  "engines.name.localModels": "Local models",
  "shell.activity.handoffDelegated": "Delegated to {name}",
  "shell.activity.handoffAsked": "Asked by {name}",
  "tool.personal.readEmail.running": "Reading your email",
  "tool.personal.readEmail.done": "Read your email",
  "tool.personal.readEmail.plain": "Read your email",
  "tool.personal.calendar.running": "Checking your calendar",
  "tool.personal.calendar.done": "Checked your calendar",
  "tool.personal.calendar.plain": "Check your calendar",
  "tool.personal.sendEmail.running": "Sending your email",
  "tool.personal.sendEmail.done": "Sent your email",
  "tool.personal.sendEmail.plain": "Send your email",
  "tool.personal.sendEmail.waiting": "Waiting for your OK to send your email",
  "settings.localVoiceTitle": "Sofia's local voice",
  "settings.localVoiceIntro":
    "Sofia's replies are read in one fixed voice made on this computer. Switch on read aloud above to hear it.",
  "settings.localVoiceConfirmCheck":
    "I have read the licence notice and I confirm the download ({size}).",
  "settings.localVoiceConfirmButton": "Confirm and download",
  "settings.localVoiceCheckFirst":
    "Tick the box first: then the button turns on.",
  "settings.localVoiceDownloading": "Downloading the voice: {percent}%",
  "settings.localVoicePreparing":
    "Preparing the voice. This can take a minute or two.",
  "settings.localVoiceReady":
    "Ready. Sofia reads her replies in her local voice.",
  "settings.localVoiceUnreachable":
    "The voice service is not answering on this computer.",
  "settings.localVoiceError": "The voice could not start: {error}",
  "settings.readAloudCloudItalian": "Italian is read by Google (Gemini).",
  "settings.readAloudDescription":
    "Adds a Read aloud button under each member reply. It uses a voice on this computer only, and nothing is sent elsewhere.",
  "settings.noItalianVoice":
    "No local Italian voice on this computer, so replies cannot be read aloud here.",
  "settings.general": "General",
  "settings.setup": "Setup",
  "settings.approvals": "Approvals",
  "settings.componentsGallery": "Components gallery",
  "settings.backToApp": "Back to app",
  "settings.standingTitle": "Standing instructions",
  "settings.standingDescription":
    "Applies to every member in every conversation. A member's role says what it does. This says how you want it done, like your writing style.",
  "settings.charactersOf": "{used} of {limit} characters",
  "settings.saved": "Saved",
  "settings.save": "Save",
  "settings.sharedBots": "Shared members",
  "settings.sharedBotsDescription":
    "A member shared with you uses its owner's apps. It uses yours only where you said yes in a conversation.",
  "settings.appsSharedBots": "Apps you let shared members use",
  "settings.resetDone": "Reset. Each shared member will ask again.",
  "settings.resetDescription":
    "Forget every answer, so each shared member asks again.",
  "settings.reset": "Reset",
  "settings.kindProgress": "Progress",
  "settings.kindProgressDescription":
    "Replies and results from work you weren't watching.",
  "settings.kindDecision": "Decisions",
  "settings.kindDecisionDescription":
    "Approvals a member needs before it acts.",
  "settings.kindQuestion": "Questions",
  "settings.kindQuestionDescription":
    "Things a member asked you and is waiting on.",
  "settings.switchLabel": "{kind} by {transport}",
  "settings.notSetUp": "Not set up",
  "settings.routingDescription":
    "Where each kind of update goes when you're away. {product} on the web always shows everything.",
  "settings.routingTitle": "Where updates go",
  "settings.routingError":
    "Couldn't load where your updates go. Reload the page.",
  "settings.qrLabel": "QR code with the pairing link",
  "settings.pairThisTitle": "Pair this browser",
  "settings.pairThisDescription":
    "On the computer FreeDuet runs on, open Settings, press Make a code under Pair a phone or another browser, then open the link it shows or type the code here.",
  "settings.pairedDone": "This browser is paired with the computer.",
  "settings.linkBroughtCode":
    "The link brought a code. Name this browser and press Pair.",
  "settings.code": "Code",
  "settings.name": "Name",
  "settings.phone": "Phone",
  "settings.pairedDescription":
    "A phone or another browser that is paired works like this one. Revoke one and it is cut off at its next request and signed out.",
  "settings.pairedTitle": "Pair a phone or another browser",
  "settings.makeCode": "Make a code",
  "settings.cannotMakeCode":
    "A code is made in the browser paired at the computer. This one cannot make one.",
  "settings.runsOut":
    "On the phone, signed in as you, scan this or open the link, or open Settings and type the code. It works once and runs out in {time}.",
  "settings.codeRanOut": "That code has run out. Make a new one.",
  "settings.localAddress":
    "This address only works on this computer. A phone needs the address FreeDuet is reached at from outside; open that on the phone and type the code in Settings.",
  "settings.thisBrowserTag": "(this browser)",
  "settings.computer": "Computer",
  "settings.phoneOrBrowser": "Phone or other browser",
  "settings.madeWhen": "made {when}",
  "settings.lastSeen": "last seen {when}",
  "settings.rename": "Rename",
  "settings.revoke": "Revoke",
  // The Bot pages (D181 stage 2d): a Bot's activity, settings, access, Manage, Setup and Sharing,
  // and the descriptions of its sub-pages (`bot.page.*`). Shared words reuse their existing keys.
  "bot.activity.kindRoutine": "Routine",
  "bot.activity.kindResponsibility": "Responsibility",
  "bot.activity.kindHandoff": "Delegated task",
  "bot.activity.kindApproval": "Approval",
  "bot.activity.kindQuestion": "Question",
  "bot.activity.kindFollowUp": "Follow-up",
  "bot.activity.needsYou": "needs you",
  "bot.activity.stop": "Stop",
  "bot.activity.stopping": "Stopping…",
  "bot.activity.cancelling": "Cancelling…",
  "bot.activity.open": "Open",
  "bot.activity.title": "Activity",
  "bot.activity.scheduled": "Scheduled",
  "bot.activity.completed": "Completed",
  "bot.activity.emptyInProgress": "Nothing is running or waiting on you.",
  "bot.activity.emptyScheduled": "Nothing is scheduled.",
  "bot.activity.emptyCompleted": "Nothing has finished yet.",
  "bot.activity.loadError":
    "Couldn't load this member's activity. Reload the page.",
  "bot.settings.heading": "Settings for this member",
  "bot.area.responsibilities": "Responsibilities",
  "bot.area.reaching": "Reaching you",
  "bot.area.memory": "Memory",
  "bot.area.access": "Skills and access",
  "bot.area.sharing": "Sharing",
  "bot.settings.activeCount": {
    one: "{count} active",
    other: "{count} active",
  },
  "bot.settings.noneActive": "None active",
  "bot.settings.ruleCount": { one: "{count} rule", other: "{count} rules" },
  "bot.settings.noRules": "No rules",
  "bot.settings.routineCount": {
    one: "{count} routine",
    other: "{count} routines",
  },
  "bot.settings.noRoutines": "No routines",
  "bot.access.skillsDescription":
    "Turn on a skill to use it with this member. Type / in a conversation to run it.",
  "bot.access.yourSkills": "Your skills",
  "bot.access.skillsError": "Couldn't load your skills. Reload the page.",
  "bot.access.noSkills": "No skills yet.",
  "bot.access.writeOne": "Write one",
  "bot.access.title": "What it can use",
  "bot.access.grantedDescription":
    "The apps and skills this member can use, and whether each app is ready for you. It can't use anything else.",
  "bot.access.grantedError":
    "Couldn't load what this member can use. Reload the page.",
  "bot.access.readyError":
    "Couldn't check whether each app is ready for you. Reload the page.",
  "bot.access.noApps":
    "No apps yet. An admin has to add them. Until then this member can only talk with you.",
  "bot.access.toolsAndMore": "{list} and {count} more",
  "bot.access.toolCount": { one: "{count} tool", other: "{count} tools" },
  "bot.access.skillLabel": "Skill",
  "bot.access.manageNamed": "Manage {title} on this member",
  "bot.reset.conversations": {
    one: "{count} conversation",
    other: "{count} conversations",
  },
  "bot.reset.memorySources": {
    one: "{count} memory source",
    other: "{count} memory sources",
  },
  "bot.reset.memories": {
    one: "{count} imported memory",
    other: "{count} imported memories",
  },
  "bot.reset.routines": { one: "{count} routine", other: "{count} routines" },
  "bot.reset.responsibilities": {
    one: "{count} responsibility",
    other: "{count} responsibilities",
  },
  "bot.reset.followUps": {
    one: "{count} scheduled follow-up",
    other: "{count} scheduled follow-ups",
  },
  "bot.reset.formedMemories": {
    one: "{count} memory it formed",
    other: "{count} memories it formed",
  },
  "bot.reset.research": {
    one: "{count} background research",
    other: "{count} background research",
  },
  "bot.reset.standing": {
    one: "{count} standing permission",
    other: "{count} standing permissions",
  },
  "bot.reset.title": "Reset {name}?",
  "bot.reset.description":
    "This deletes what {name} has with you. Other people's conversations and data stay. You can't undo this.",
  "bot.reset.planError": "Couldn't check what a reset would delete. Try again.",
  "bot.reset.done": "Done. {name} starts fresh with you.",
  "bot.reset.nothing": "There's nothing of yours to delete.",
  "bot.reset.willDelete": "This will delete:",
  "bot.reset.sharedKept": {
    one: "{count} conversation is shared with other people or members and will be kept.",
    other:
      "{count} conversations are shared with other people or members and will be kept.",
  },
  "bot.reset.memoriesKept": "Memories you told a member yourself are kept.",
  "bot.reset.resetting": "Resetting…",
  "bot.reset.submit": "Delete and reset",
  "bot.manage.pinnedAssigned":
    "An admin assigned it to you. It stays at the top of your members list.",
  "bot.manage.pinnedOn":
    "At the top of your members list. Only your list changes.",
  "bot.manage.pinnedOff":
    "Keep it at the top of your members list. Only your list changes.",
  "bot.manage.hiddenAssigned":
    "An admin assigned it to you. You can't hide it.",
  "bot.manage.hiddenOn":
    "Under Hidden on your members list. Only your list changes.",
  "bot.manage.hiddenOff":
    "Take it off your members list. Only your list changes.",
  "bot.manage.duplicate": "Duplicate",
  "bot.manage.duplicateDescription":
    "Make your own copy. Its conversations and keys aren't copied.",
  "bot.manage.resetDescription":
    "Delete your conversations with it, what it remembers for you, and its scheduled work. You'll see the list first.",
  "bot.manage.delete": "Delete",
  "bot.manage.deleteDescription":
    "Deletes it for everyone. You can't undo this.",
  "bot.manage.deleteTitle": "Delete {name}?",
  "bot.manage.deleteConfirm": "It's deleted for everyone. You can't undo this.",
  "bot.manage.deleting": "Deleting…",
  "bot.setup.title": "Title",
  "bot.setup.whatItDoes": "What it does",
  "bot.setup.identity": "Identity",
  "bot.setup.systemOwned": "System owned",
  "bot.setup.systemOwnedDescription":
    "Comes with {product}. It doesn't belong to a person.",
  "bot.setup.visibility": "Visibility",
  "bot.setup.visiblePrivate":
    "Only you can see it and start conversations with it.",
  "bot.setup.visiblePublic": "Everyone on {product} can find and use it.",
  "bot.setup.private": "Private",
  "bot.setup.public": "Public",
  "bot.setup.saveError": "Couldn't save. Try again.",
  "bot.setup.shareRefused":
    "Only an administrator can open a Bot on your own server to everybody. Keep it private, or ask an administrator.",
  "bot.setup.checkField": "Check this field and try again.",
  "bot.setup.connection": "Connection",
  "bot.setup.builtIn": "Built in",
  "bot.setup.agentUrl": "Agent URL",
  "bot.setup.builtInDescription":
    "Runs inside {product}. There's nothing to connect.",
  "bot.tools.title": "Built-in tools",
  "bot.tools.lead":
    "These boxes can only take built-in tools away: they give this Bot nothing new, and what a conversation already tells it stays the same.",
  "bot.tools.memoryRead": "Read what is remembered about you",
  "bot.tools.memoryWrite": "Change what is remembered about you",
  "bot.tools.followUps": "Plan follow-ups",
  "bot.tools.askPerson": "Ask you a question",
  "bot.tools.handOff": "Hand work to other Bots",
  "bot.tools.hostFiles": "Use your folders and run commands on this computer",
  "bot.tools.other": "Pages, tasks, suggestions and files it hands you",
  "bot.tools.error": "Couldn't save the list. Try again.",
  "bot.sharing.published": "Published",
  "bot.sharing.toWholeTeam": "To the whole team",
  "bot.sharing.toPeople": "To {who}",
  "bot.sharing.groupNamed": "group {name}",
  "bot.sharing.teamPrivate": "Each person's conversations with it are private.",
  "bot.sharing.notVisibleYet":
    "Teammates can't see it until it has a real name and a description.",
  "bot.sharing.unpublish": "Unpublish",
  "bot.sharing.link": "Link",
  "bot.sharing.linkDescription": "Opens a private conversation with it.",
  "bot.sharing.copyLink": "Copy link",
  "bot.sharing.publicNotPublished":
    "Not published to the team. It's public, so everyone on {product} can already use it.",
  "bot.sharing.onlyYouCanUse": "Not published. Only you can use it.",
  "bot.sharing.notPublished": "Not published.",
  "bot.sharing.whoPublishedTo": "Who it is published to",
  "bot.sharing.publish": "Publish",
  "bot.sharing.publishNote":
    "Publishing doesn't change its visibility. You can unpublish at any time.",
  "bot.sharing.audience": "Audience",
  "bot.sharing.notPublishedSummary": "Not published",
  "bot.sharing.theWholeTeam": "The whole team",
  "bot.sharing.specificPeople": "Specific people or groups",
  "bot.sharing.peopleCount": { one: "{count} person", other: "{count} people" },
  "bot.sharing.groupCount": { one: "{count} group", other: "{count} groups" },
  "bot.sharing.assignToGroups": "Assign to groups",
  "bot.sharing.assignDescription":
    "Pins this member at the top of the members list of every person in the group. Use * for the whole team.",
  "bot.sharing.publishedTo": "Published to",
  "bot.sharing.peopleByEmail": "People, by email",
  "bot.sharing.commaSeparated": "Comma separated",
  "bot.sharing.groups": "Groups",
  "bot.sharing.update": "Update",
  "bot.sharing.publishToTeam": "Publish to team",
  "bot.sharing.assignNamed": "Assign {name} to a group",
  "bot.sharing.assignNote":
    "It's pinned at the top of every person's members list.",
  "bot.sharing.groupOrStar": "Group, or *",
  "bot.sharing.wholeTeamPlaceholder": "* for the whole team",
  "bot.sharing.assign": "Assign",
  "bot.sharing.removeNamed": "Remove {name}",
  "bot.sharing.wholeTeam": "Whole team",
  "bot.sharing.notAssigned": "Not assigned to any group.",
  "bot.sharing.assignRow": "Assign to a group",
  "bot.page.accessPurpose":
    "The skills, apps and other members this member can use.",
  "bot.page.approvalsPurpose":
    "What this member can do without asking you first.",
  "bot.page.memoryPurpose":
    "The apps this member learns from, and the research it does for you in the background.",
  "bot.page.memoryPointer": "What your members remember about you is in",
  "bot.page.reachPurpose":
    "Continue a conversation with this member in Slack, Microsoft Teams, or by text message.",
  "bot.page.responsibilitiesPurpose":
    "Ongoing goals this member works on for you. See what started each run and what it found.",
  "bot.page.routinesPurpose":
    "What this member does for you on a schedule. Turn one off, run it now, or delete it.",
  "bot.page.setupPurpose":
    "Who this member is, who can find it, and where it runs.",
  "bot.page.sharingPurpose":
    "Who else can use this member. Each person's conversations with it are private.",
  // The Bot sub-pages' contents (D181 stage 2e): memory sources, suggestions, reaching you, responsibilities
  // and routines, the summaries of lib/agents/bot-summaries.ts and the time phrases of lib/relative-time.ts.
  // Shared words reuse their existing keys (`botPage.fallbackTitle` is "Member"); `bot.choose` is "Choose a member".
  "bot.choose": "Choose a member",
  "memory.addSource": "Add source",
  "memory.title": "App sources",
  "memory.description":
    "Apps you connected that this member can read show up here, and you can add more. Sources refresh every 15 minutes. Only this member sees what they hold.",
  "memory.empty": "No sources yet. Add one with Add source.",
  "memory.upToDate": "Up to date",
  "memory.off": "Turned off",
  "memory.lastRead": "Last read {when}",
  "memory.syncNow": "Sync now",
  "memory.readNamed": "Read {name}",
  "memory.addTitle": "Add a source",
  "memory.addDescription":
    "{product} reads it now, then every 15 minutes while it's on.",
  "memory.enterNumber": "Enter a number for {name}.",
  "memory.cantShow":
    "This one has settings {product} can't show. Choose another.",
  "memory.checkSettings": "Check the source settings.",
  "memory.whatToRead": "What to read",
  "memory.chooseWhat": "Choose what to read",
  "memory.sourceName": "Source name",
  "memory.chooseValue": "Choose a value",
  "memory.reading": "Reading source…",
  "memory.addAndSync": "Add and sync source",
  "suggestions.everyHour": "Every hour",
  "suggestions.every4Hours": "Every 4 hours",
  "suggestions.twiceDay": "Twice a day",
  "suggestions.onceDay": "Once a day",
  "suggestions.everyMinutes": {
    one: "Every {count} minute",
    other: "Every {count} minutes",
  },
  "suggestions.yourBot": "Your member",
  "suggestions.title": "Suggested next steps",
  "suggestions.from": "From {app}",
  "suggestions.connectedApp": "a connected app",
  "suggestions.openRecord": "Open record",
  "suggestions.startTask": "Start as task",
  "suggestions.empty":
    "No suggestions right now. Members with background research on will suggest next steps here.",
  "suggestions.turnOnResearch": "Turn on research",
  "suggestions.researchDescription":
    "Off until you turn it on for this member, unless your administrator turned it on for everyone. When it is on, it looks through the apps it can already read every four hours, forms memories for you to review and suggests next steps. It can only read: it cannot send messages, change anything in an app, or use a browser or computer. Turn it off or remove it and it stays that way.",
  "suggestions.researchTitle": "Background research",
  "suggestions.researchOff": "Background research is off.",
  "suggestions.turnOnDialog": "Turn on background research",
  "suggestions.turnOnDescription":
    "It reads on a schedule and delivers what it suggests to a channel it is in.",
  "suggestions.deliverTo": "Deliver suggestions to",
  "suggestions.chooseChannel": "Choose a channel",
  "suggestions.howOften": "How often",
  "suggestions.focus": "What to look for (optional)",
  "suggestions.off": "Off",
  "suggestions.researchingNow": "Researching now",
  "suggestions.lastRan": "Last ran {when}",
  "suggestions.turnOff": "Turn off",
  "reaching.linkSlack": "Link Slack",
  "reaching.linkTeams": "Link Microsoft Teams",
  "reaching.connectPhone": "Connect a phone",
  "reaching.sumSlack": "Continue a conversation from Slack.",
  "reaching.sumTeams": "Continue a conversation from Microsoft Teams.",
  "reaching.sumSms": "Continue a conversation by text message.",
  "reaching.codeOnWay":
    "A verification code is on its way. Enter it to finish.",
  "reaching.linkReady":
    "Your link code is ready to send. Open this to see it again.",
  "reaching.smsNotSet":
    "Text messages aren't set up yet. An admin has to turn them on first.",
  "reaching.notSet":
    "Not set up yet. An admin has to turn on Slack and Teams first.",
  "reaching.pointerBefore":
    "Your devices, recent deliveries, and where each kind of update goes are in",
  "reaching.connected": "Connected destinations",
  "reaching.noDestinations": "No destinations connected.",
  "reaching.optedOut": "You texted STOP. Text START to resume.",
  "reaching.disconnect": "Disconnect",
  "reaching.channelNote":
    "In a Slack or Teams channel that others can read, the member replies to you in a direct message.",
  "reaching.connectTitle": "Connect a conversation",
  "reaching.oneAtATime":
    "Each account or phone number works with one conversation at a time. Linking it here moves it from the one it's linked to now.",
  "reaching.conversation": "Conversation",
  "reaching.chooseConversation": "Choose a conversation",
  "reaching.loadMore": "Load more conversations",
  "reaching.phoneNumber": "Phone number",
  "reaching.sendCode": "Send verification code",
  "reaching.verificationCode": "Verification code",
  "reaching.confirmPhone": "Confirm phone",
  "reaching.linkExpires": {
    one: "Send this message to the {product} app in {platform} within {count} minute. It links that account to this conversation and member.",
    other:
      "Send this message to the {product} app in {platform} within {count} minutes. It links that account to this conversation and member.",
  },
  "responsibilities.new": "New responsibility",
  "responsibilities.title": "Goals",
  "responsibilities.empty":
    "No responsibilities yet. Add one with New responsibility.",
  "responsibilities.emptyBot":
    "No responsibilities for this member yet. Add one with New responsibility.",
  "routines.skippedQuiet": "Skipped: nothing new {when}",
  "routines.status.skippedQuiet": "Skipped: nothing new",
  "routines.skipWhenQuiet.label": "Skip when nothing is new",
  "routines.skipWhenQuiet.help":
    "Skips a scheduled run, at no cost, when nothing new happened since the last run. Not for routines that read your mail. Run now always runs.",
  "routines.skipWhenQuiet.aria":
    "Skip the routine scheduled {schedule} when nothing is new",
  "routines.neverRun": "Hasn't run yet",
  "routines.running": "Running…",
  "routines.missed": "Missed {when}",
  "routines.failed": "Failed {when}",
  "routines.skipped": "Skipped {when}",
  "routines.ran": "Ran {when}",
  "routines.finished": "Finished {when}",
  "routines.noRuns": "No runs yet.",
  "routines.runNow": "Run now",
  "routines.triggered": "Triggered",
  "routines.scheduled": "Scheduled",
  "routines.sweepChecked":
    "{product} last checked them {when}. None will run until it starts again. Ask an admin if this keeps happening.",
  "routines.sweepNever":
    "{product} hasn't started running routines yet, so none of these will run. Ask an admin to set this up.",
  "routines.notRunning": "Routines aren't running.",
  "routines.loadError": "Couldn't load your routines. Reload the page.",
  "routines.emptyBot":
    'No routines for this member yet. Ask it something like "every weekday at 9, send me…" and it shows up here.',
  "routines.empty":
    'No routines yet. Ask a member something like "every weekday at 9, send me…" and it shows up here.',
  "routines.enableAria": "Enable the routine scheduled {schedule}",
  "routines.channelGone": "Conversation deleted",
  "routines.untitledChannel": "Untitled conversation",
  "routines.due": "Due",
  "routines.next": "Next {when}",
  "routines.runNowTitle":
    "Runs it now, for real. The member does the work and posts in the conversation.",
  "routines.pausedTurnOn": "This routine is paused. Turn it on first.",
  "routines.runNowAria": "Run the routine scheduled {schedule} now",
  "routines.historyAria": "Run history for the routine scheduled {schedule}",
  "routines.history": "History",
  "routines.deleteAria": "Delete the routine scheduled {schedule}",
  "routines.deleteTitle": 'Delete "{schedule}"?',
  "routines.deleteDescription":
    "This routine stops for good. You can't undo this.",
  "routines.week": "Week",
  "routines.list": "List",
  "routines.nextRuns": "Next runs",
  "routines.viewAria": "View",
  "summary.nothingGranted": "Nothing granted",
  "summary.skills": {
    one: "{count} skill",
    other: "{count} skills",
  },
  "summary.apps": {
    one: "{count} app",
    other: "{count} apps",
  },
  "summary.everyonePublic": "Everyone (public)",
  "summary.notShared": "Not shared",
  "summary.specificPeople": "Specific people and groups",
  "summary.onlyIn": "Only in {product}",
  "summary.nothingConnected": "Nothing connected",
  "summary.sources": {
    one: "{count} source",
    other: "{count} sources",
  },
  "summary.researchOn": "Background research on",
  "summary.researchOnAfter": "background research on",
  "time.justNow": "just now",
  "time.minutesAgo": {
    one: "{count} min ago",
    other: "{count} min ago",
  },
  "time.hoursAgo": {
    one: "{count} hr ago",
    other: "{count} hr ago",
  },
  "time.yesterday": "yesterday",
  "time.daysAgo": {
    one: "{count} day ago",
    other: "{count} days ago",
  },
  "time.weeksAgo": {
    one: "{count} wk ago",
    other: "{count} wk ago",
  },
  "time.recently": "recently",
  "approvals.behaviour.allow": "Take action without asking",
  "approvals.behaviour.preApproved": "Take action if pre-approved",
  "approvals.behaviour.ask": "Ask before taking action",
  "approvals.behaviour.handOff": "Hand off to you",
  "approvals.host.ask": "Ask every time",
  "approvals.host.allow": "Always allow",
  "approvals.host.never": "Never",
  "approvals.teamRule": "{label} (team rule)",
  "approvals.matchOn": "on {scope}",
  "approvals.matchFor": "for {bot}",
  "approvals.locked": "Locked",
  "approvals.behaviourFor": "Behaviour for {tool}",
  "approvals.formLead":
    "A tool or app, and what a member does before using it.",
  "approvals.formHelp":
    "Use * to match anything. mcp/gmail/* means every Gmail tool. A target of *.example.com means every page on that site.",
  "approvals.field.tool": "Tool or app",
  "approvals.field.effect": "Kind of action",
  "approvals.field.scope": "Target",
  "approvals.field.scopeHint": "*, a site, a folder, a member name",
  "approvals.field.bot": "Member",
  "approvals.field.botHint": "* for every member",
  "approvals.field.behaviour": "Behaviour",
  "approvals.saveRule": "Save rule",
  "approvals.addRule": "Add a rule",
  "approvals.rulesOff":
    "An admin has turned off personal rules. Yours are kept but don't apply.",
  "approvals.bot.lead":
    'The strictest matching rule wins. An "ask" rule beats an "allow" rule. Rules for every member are in',
  "approvals.bot.settingsLink": "Settings → Approvals",
  "approvals.bot.title": "Rules",
  "approvals.bot.empty": "No rules for this member.",
  "approvals.adminLead": "Team settings and shared account requests are in",
  "approvals.adminLink": "Admin → Approvals",
  "approvals.before.title": "Before a member acts",
  "approvals.before.askTitle": "Ask before making changes",
  "approvals.before.askLine":
    "Review a member's changes to websites, connected apps, and files.",
  "approvals.before.autoTitle": "Auto-review",
  "approvals.before.autoEnforced": "An admin requires this.",
  "approvals.before.autoLine":
    "Before a member does something that could affect your accounts or share information, {product} checks it against your request and your rules. If it can't tell, it asks you.",
  "approvals.before.hostTitle": "Commands on your computer",
  "approvals.before.hostLimited": 'An admin limits this to "{limit}".',
  "approvals.before.hostLine":
    "The {product} desktop app still shows you each command before it runs.",
  "approvals.every.lead":
    'The strictest matching rule wins. An "ask" rule beats an "allow" rule. Team rules are locked. Passwords and security settings are always handed to you, and so are payments unless you turn on Full access for a member below. Rules for one member are on',
  "approvals.every.botPage": "that member's page",
  "approvals.every.title": "Rules for every member",
  "approvals.every.empty": "No rules yet.",
  "approvals.other.lead":
    "These don't match a member you can open. They still apply to any member they match. Remove the ones you don't want.",
  "approvals.other.title": "Rules for other members",
  "approvals.page.description":
    "Choose when your members ask before they change things. Rules here apply to all of them.",
  "approvals.admin.description":
    "What each person's members must ask before they act, rules for everyone, and requests to use shared accounts.",
  "approvals.team.title": "Team settings",
  "approvals.team.enforce": "Require auto-review for everyone",
  "approvals.team.custom": "Let people set personal rules",
  "approvals.team.hostTitle": "Commands on members' computers, at most",
  "approvals.team.hostLine": "A person's own stricter setting still applies.",
  "approvals.team.rulesLead":
    "These apply to every person's members. People can't change them.",
  "approvals.team.rulesTitle": "Team rules",
  "approvals.team.empty": "No team rules.",
  "approvals.team.addRule": "Add a team rule",
  "approvals.shared.title": "Shared account requests",
  "approvals.shared.wants": "{bot} wants the shared {account} account",
  "approvals.shared.why.refusedCall":
    "An action was blocked. This member reaches more people than approved.",
  "approvals.shared.why.publish": "Its owner widened who can reach it.",
  "approvals.shared.why.trigger":
    "Its owner added a trigger that lets outside messages steer it.",
  "approvals.shared.why.grant": "It was given the app's actions.",
  "approvals.shared.now": "Now:",
  "approvals.shared.notApproved": "Not approved",
  "approvals.shared.asked": "Asked:",
  "approvals.shared.approve": "Approve",
  "approvals.shared.decline": "Decline",
  "tasks.updated": "Updated {ago}",
  "routines.status.running": "Running",
  "routines.status.succeeded": "Succeeded",
  "routines.status.failed": "Failed",
  "routines.status.skipped": "Skipped",
  "routines.status.waiting": "Waiting for you",
  "routines.status.missed": "Missed",
  "routines.history.empty":
    "No runs yet. A run appears here once a routine has fired, or after you press Run now.",
  "routines.history.aBot": "A member",
  "routines.history.latest": {
    one: "Showing the latest {count} run.",
    other: "Showing the latest {count} runs.",
  },
  "routines.history.deleted": "A routine that has since been deleted",
  "routines.history.waitingNote":
    "Waiting for your approval. Open the conversation to answer it.",
  "responsibilities.status.completed": "Completed",
  "responsibilities.summary.paused": "Nothing starts it until you resume it",
  "responsibilities.summary.trigger": "{kind} trigger",
  "responsibilities.summary.starts": "Starts on {starts}",
  "responsibilities.summary.asked": "Runs when asked",
  "responsibilities.source.manual": "Manual",
  "responsibilities.source.schedule": "Schedule",
  "responsibilities.source.connector": "Connected app",
  "responsibilities.progress": "Progress",
  "responsibilities.lastResult": "Last result",
  "responsibilities.activeOn": "Its events and triggers start it.",
  "responsibilities.activeOff": "Paused. Its triggers won't start it.",
  "responsibilities.runNowLine":
    "Runs it now, for real. The member does the work and can post and take actions.",
  "responsibilities.complete": "Complete",
  "responsibilities.completeLine":
    "Mark it done. Nothing starts it after this.",
  "responsibilities.field.title": "Title",
  "responsibilities.field.instruction": "Instruction",
  "responsibilities.field.criteria": "Success criteria",
  "responsibilities.events": "Events",
  "responsibilities.saving": "Saving…",
  "responsibilities.run.queued": "Queued",
  "responsibilities.run.waiting":
    "Waiting for {kind}. Answer at the top of this member's page or in the conversation.",
  "responsibilities.runs": "Runs",
  "responsibilities.viewRuns": "View runs",
  "responsibilities.hideRuns": "Hide runs",
  "passwords.description":
    "Logins you saved when signing a member in to a website. You confirm each use, unless you switched a login to be typed with no card, and they are not put into conversations. A password is typed on the member's computer, so save only logins you are ready to entrust to it.",
  "passwords.saved": "Saved logins",
  "passwords.loadError": "Couldn't load your passwords. Reload the page.",
  "passwords.off":
    "An admin has turned off saved passwords. Your logins are kept but won't be offered.",
  "passwords.empty":
    "No saved logins. Choose Save to Passwords when you sign a member in to a website.",
  "passwords.lastUsed": "last used {date}",
  "passwords.neverUsed": "never used",
  "passwords.deleteAria": "Delete login for {origin}",
  "passwords.noCard.open": "Type with no card",
  "passwords.noCard.title": "Type this login with no card",
  "passwords.noCard.body":
    "After a message you send in the chat, FreeDuet types this login at {origin} when the member you choose asks to sign in there. You press nothing.",
  "passwords.noCard.cost":
    "Its computer is reset now, which signs it out of every site. While this is on it runs no commands and does not check or render pages. This holds for everyone who uses the member, and they can use the sites it stays signed in to.",
  "passwords.noCard.risk":
    "The password is typed on the member's computer, on a page the member chose. Turn this on only for a login you are ready to entrust to it.",
  "passwords.noCard.member": "Member",
  "passwords.noCard.confirm": "Reset and switch on",
  "passwords.noCard.on": "Typed with no card for {member}",
  "passwords.noCard.unfinished":
    "Not finished. {member} runs no commands until you try again or switch it off.",
  "passwords.noCard.failed":
    "The last try for {member} did not sign in, so you are asked again. Switch it off and on to try once more.",
  "passwords.noCard.retry": "Try again",
  "passwords.noCard.off": "Switch off",
  "passwords.noCard.offBody":
    "The computer of {member} is reset, which signs it out of every site. Then it can run commands again.",
  "passwords.noCard.offConfirm": "Reset and switch off",
  "passwords.noCard.orphan":
    "The saved login was deleted. {member} still runs no commands.",
  "passwords.noCard.loadError": "Could not load the no-card switches.",
  "settings.notificationsPage":
    "Where your members' updates reach you when you're away. Set how much each member sends on its own page.",
  "fullaccess.label.noPayments": "Full access without payments",
  "fullaccess.label.full": "Full access",
  "fullaccess.off": "Off",
  "fullaccess.description":
    "Safe by default: your members ask before they send, pay, sign, book or delete. For each member you can choose to let it do these without asking.",
  "fullaccess.offTerm": "Off:",
  "fullaccess.offText":
    "the member asks before it sends, pays, signs, books or deletes.",
  "fullaccess.noPaymentsTerm": "Full access without payments:",
  "fullaccess.noPaymentsText":
    "it sends, signs, books and deletes without asking. Payments and purchases still ask you.",
  "fullaccess.fullTerm": "Full access:",
  "fullaccess.fullText":
    "it also pays and buys without asking. There is no limit on the amount until spending caps exist (planned for v0.4).",
  "fullaccess.askTitle": "Give {name} {label}?",
  "fullaccess.give": "Give {label}",
  "fullaccess.full.p1":
    "{name} will send, pay, sign, book and delete without asking you first. It can act on what it reads, such as an email or a web page, so only turn this on if you trust it with that.",
  "fullaccess.full.p2":
    "There is no limit on the amount it can pay: spending caps do not exist yet (they are planned for v0.4). To keep payments and purchases asking you, choose Full access without payments instead.",
  "fullaccess.full.p3":
    "Passwords and security settings still need you. When an automatic reviewer is set up, it also reads each command and script the member runs on its computer once for that, even if you switched the reviewer off; when none is set up, a command is not read. This applies to what you ask in your own chats, not to routines or check-ins. You can turn it off at any time, and it stops at once.",
  "fullaccess.noPayments.p1":
    "{name} will send, sign, book and delete without asking you first. Payments and purchases still ask you. It can act on what it reads, such as an email or a web page, so only turn this on if you trust it with that.",
  "fullaccess.noPayments.p2":
    "The app recognises a payment by its built-in checks, so a message that only mentions a payment may ask too, and a payment worded in an unusual way might not be caught. Passwords and security settings still need you. When an automatic reviewer is set up, it also reads each command and script the member runs on its computer once for a password, a security setting or a payment made that way, even if you switched the reviewer off; when none is set up, a command is not read. This applies to what you ask in your own chats, not to routines or check-ins. You can turn it off at any time, and it stops at once.",
  "fullaccess.noBots": "No members yet.",
  "fullaccess.legend": "Access for {name}",
  "fullaccess.radioAria": "{label} for {name}",
  "fullaccess.summary.off":
    "Asks before it sends, pays, signs, books or deletes.",
  "fullaccess.summary.noPayments":
    "Acts without asking, except that payments and purchases still ask you. Since {since}.",
  "fullaccess.summary.full":
    "Acts without asking, payments included, with no limit on the amount. Since {since}.",
  "fullaccess.doneTitle": "Done without asking",
  "fullaccess.doneDescription":
    "What a member with Full access did without asking you, newest first.",
  "fullaccess.nothingYet": "Nothing yet.",
  "fullaccess.all.title": "Automatic mode",
  "fullaccess.all.description":
    "Set Full access for all your members at once, instead of one by one. It only sets each member's own choice below, for you alone; you can still change any member afterwards.",
  "fullaccess.all.open": "Set for all members",
  "fullaccess.all.dialogDescription":
    "The same three choices as for one member. Passwords and security settings still need you, and it applies only to what you ask in your own chats.",
  "fullaccess.all.off": "Off",
  "fullaccess.all.noPayments": "Automatic without payments",
  "fullaccess.all.full": "Fully automatic",
  "fullaccess.all.offText":
    "Every member asks again before it sends, pays, signs, books or deletes.",
  "fullaccess.all.noPayments.p1":
    "Every member will send, sign, book and delete without asking you first. Payments and purchases still ask you. A member can act on what it reads, such as an email or a web page, so only choose this if you trust all of them with that.",
  "fullaccess.all.full.p1":
    "Every member will send, pay, sign, book and delete without asking you first. A member can act on what it reads, such as an email or a web page, so only choose this if you trust all of them with that.",
  "fullaccess.all.fullWarning": "Warning: fully automatic for all members",
  "fullaccess.all.understood":
    "I understand, and I want every member to act without asking, payments included.",
  "fullaccess.all.later":
    "A member you add later starts with this switched off, until you set it.",
  "fullaccess.all.apply": "Apply: {label}",
  "approvals.audience.owner": "Only its owner",
  "approvals.audience.team": "Everyone",
  "approvals.audience.outside": ", and outside input",
  "approvals.audience.nobody": "Nobody named",
  "approvals.audience.groups": {
    one: "The group {names}",
    other: "The groups {names}",
  },
  "approvals.audience.people": {
    one: "{count} person",
    other: "{count} people",
  },
  "approvals.audience.join": "{a} and {b}",
  "approvals.card.waiting": "Waiting for your OK",
  "approvals.card.waitingAria": "Waiting for your approval",
  "approvals.card.needsYou": "This needs you: {title}",
  "approvals.card.handedToYou": "Handed to you: {reason}",
  "approvals.card.refuse": "Refuse",
  "approvals.card.allowOnce": "Allow once",
  "approvals.card.alwaysAllow": "Always allow",
  "approvals.card.dontDoIt": "Don't do it",
  "approvals.card.iDidIt": "I did it myself",
  "approvals.card.details": "Details",
  "approvals.card.showLess": "Show less",
  "approvals.card.showAll": "Show all {count} characters",
  "approvals.card.receipt.allowOnce": "Allowed once by you",
  "approvals.card.receipt.allowAlways": "Always allowed",
  "approvals.card.receipt.deny": "Refused by you",
  "approvals.card.receipt.handled": "You did it yourself",
  "approvals.card.outcome.sent": "Sent",
  "approvals.card.outcome.done": "Done",
  "approvals.card.outcome.didntWork": "Didn't work",
  "approvals.card.outcome.refused": "Refused",
  "approvals.card.outcome.allowed": "Allowed",
  "approvals.view.field.to": "To",
  "approvals.view.field.cc": "Cc",
  "approvals.view.field.bcc": "Bcc",
  "approvals.view.field.subject": "Subject",
  "approvals.view.field.rule": "The rule",
  "approvals.view.field.happens": "What happens",
  "approvals.view.field.add": "Add",
  "approvals.view.field.remove": "Remove",
  "approvals.view.field.messages": "Messages",
  "approvals.view.field.notFound": "Not found",
  "approvals.view.unknownSender": "Unknown sender",
  "approvals.view.noSubject": "(no subject)",
  "approvals.view.tool.writeFile": "Write file",
  "approvals.view.tool.readFile": "Read file",
  "approvals.view.tool.listFiles": "List files",
  "approvals.view.tool.downloadFile": "Download file",
  "approvals.view.tool.runCommand": "Run command",
  "approvals.view.tool.createRoutine": "Create routine",
  "approvals.view.tool.updateRoutine": "Change routine",
  "approvals.view.tool.deleteRoutine": "Delete routine",
  "approvals.view.tool.createTrigger": "Create trigger",
  "approvals.view.app.routines": "Routines",
  "approvals.view.cron.daily": "Every day, at {time}",
  "approvals.view.cron.weekly": "Every {day}, at {time}",
  "approvals.view.cron.weekdays": "Monday to Friday, at {time}",
  "approvals.view.routine.instruction": "Instruction",
  "approvals.view.routine.schedule": "Schedule",
  "approvals.view.routine.timezone": "Time zone",
  "approvals.view.routine.timezoneUtcDefault": "UTC (no time zone given)",
  "approvals.view.routine.channel": "Channel",
  "approvals.view.routine.enabled": "Switched on",
  "approvals.view.routine.skipWhenQuiet": "Skip when nothing is new",
  "approvals.view.routine.kind": "Kind",
  "approvals.view.routine.listens": "Listens for",
  "approvals.view.routine.field": "Field",
  "approvals.view.routine.equals": "Equals",
  "approvals.view.routine.repository": "Repository",
  "approvals.view.routine.senders": "Senders",
  "approvals.view.routine.team": "Team",
  "approvals.view.routine.mode": "Mode",
  "approvals.view.routine.channels": "Channels",
  "approvals.view.routine.phrases": "Phrases",
  "approvals.view.routine.reactions": "Reactions",
  "approvals.view.arg.path": "Path",
  "approvals.view.arg.contents": "Contents",
  "approvals.view.arg.url": "Url",
  "approvals.view.arg.query": "Query",
  "approvals.view.arg.name": "Name",
  "approvals.view.arg.file": "File",
  "approvals.view.arg.folder": "Folder",
  "approvals.view.arg.command": "Command",
  "access.req.title": "Requests",
  "access.req.loadError": "Couldn't load access requests. Reload the page.",
  "access.req.descApp":
    "People asking for this app. Approve does what they asked, right away.",
  "access.req.descAll":
    "People asking for an app to be turned on, given to a member, or connected. Approve does what they asked, right away.",
  "access.req.aBot": "a member",
  "access.req.theBot": "the member",
  "access.req.somebody": "Somebody",
  "access.req.enable": "Turn on {app} for {bot}",
  "access.req.grantMore": "Give {bot} more of {app}: {list}",
  "access.req.grant": "Give {app} to {bot}",
  "access.req.connectShared": "Connect the shared {app} account",
  "access.req.asked": "{who} asked {when}{forBot}.",
  "access.req.forBot": ", for {bot}",
  "access.req.approving": "Approving…",
  "access.req.botPage": "the member's page under {app}",
  "access.req.toolRead": "{name} (read-only)",
  "access.req.toolWrite": "{name} (changes something)",
  "access.req.gives":
    "Approving gives {bot} exactly these tools and nothing else: {list}.",
  "access.req.readOnly":
    "Approving gives {bot} only {app}'s read-only actions. Choose any others on {page}.",
  "access.req.canSend": {
    one: "{names} can send on the person's behalf.",
    other: "{names} can each send on the person's behalf.",
  },
  "access.req.unreviewed": {
    one: "No reviewed list says what {names} does in {app}, so it may send on the person's behalf.",
    other:
      "No reviewed list says what {names} do in {app}, so each may send on the person's behalf.",
  },
  "access.req.neverGives": {
    one: "Approving never gives a tool like that: allow it in settings, on {page}.",
    other:
      "Approving never gives tools like that: allow them in settings, on {page}.",
  },
  "access.req.and": "{a} and {b}",
  "passwords.saveTo": "Save to Passwords",
  "passwords.httpsOnly":
    "Saved logins are used on https addresses only, because http sends a password where others on the way can read it.",
  "passwords.exampleKey":
    "This installation still uses the public example key, so no new login is saved, and anyone with a copy of its database could read a password already saved. To change it, stop FreeDuet, run bun scripts/rekey-vault.ts in the openbot folder and follow its steps. Do not edit the key by hand: saved logins would no longer open.",
  "responsibilities.run.waitKind.approval": "your approval",
  "responsibilities.run.waitKind.question": "your answer",
  "responsibilities.run.waitKind.handoff": "you to take over",
  "responsibilities.run.waitKind.signIn": "you to sign in",
  "responsibilities.run.waitKind.other": "you",
  "responsibilities.new.description":
    "An ongoing goal. The member works on it in the conversation you pick.",
  "responsibilities.new.chooseConversation": "Choose a conversation",
  "responsibilities.new.loadMore": "Load more conversations",
  "responsibilities.new.titleExample": "Keep the customer report up to date",
  "responsibilities.new.criteriaExample":
    "The report contains the current quarter's graph and a source link.",
  "responsibilities.new.eventSource": "Event source",
  "responsibilities.new.source.none": "Run when asked",
  "responsibilities.new.githubHelp":
    "Events come from the repositories you connected in {link}.",
  "responsibilities.new.eventType": "Event type",
  "responsibilities.new.creating": "Creating…",
  "responsibilities.new.create": "Create responsibility",
  "triggers.kind.email": "Email",
  "triggers.help.webhook":
    "POST JSON to this URL with the Authorization header, or with Standard Webhooks signature headers. A 200 means it was received, not that the run finished.",
  "triggers.help.github":
    "In the repository's Settings → Webhooks, set the payload URL to this URL, content type application/json, and the secret to the key.",
  "triggers.help.linear":
    "In Linear, Settings → API → Webhooks: set the URL, then paste the signing secret Linear shows here.",
  "triggers.help.sentry":
    "In a Sentry internal integration, set the webhook URL, then paste the integration's client secret here.",
  "triggers.help.pagerduty":
    "In PagerDuty, Integrations → Generic Webhooks (v3): set the URL, then paste the secret shown on creation here.",
  "triggers.help.email": "Send or forward mail to this address to start a run.",
  "triggers.help.slack":
    "Starts on Slack events this member receives. Messages sent before you added the trigger are ignored.",
  "triggers.slack.mention": "The member is mentioned",
  "triggers.slack.phrase": "A message contains a phrase",
  "triggers.slack.reaction": "A reaction is added",
  "triggers.slack.message": "Any message",
  "triggers.f.inChannels": "in {channels}",
  "triggers.f.everyChannel": "in every channel the member is in",
  "triggers.f.mention": "when the member is mentioned",
  "triggers.f.anyMessage": "on any message",
  "triggers.f.phrases": "on messages containing {phrases}",
  "triggers.f.or": " or ",
  "triggers.f.reactions": "on reactions",
  "triggers.f.slack": "{what} {where} (workspace {team})",
  "triggers.f.events": "events {types}",
  "triggers.f.everyEvent": "every event",
  "triggers.f.where": "where {path} = {equals}",
  "triggers.f.from": "from {from}",
  "triggers.f.fromSenders": "from {senders} (authenticated)",
  "triggers.title": "Triggers",
  "triggers.add": "Add trigger",
  "triggers.notActive.paused":
    "This responsibility is paused. Its triggers won't start it.",
  "triggers.notActive.completed":
    "This responsibility is completed. Its triggers won't start it.",
  "triggers.none":
    "No triggers. It runs when you press Run now, or on the events above.",
  "triggers.removeForGood": "Remove for good",
  "triggers.keep": "Keep",
  "triggers.runOnAria": "Run on this {kind} trigger",
  "triggers.postTo": "POST to",
  "triggers.copyUrl": "Copy URL",
  "triggers.copyAddress": "Copy address",
  "triggers.emailOff":
    "Email isn't set up on {product} yet, so this address can't receive mail. An admin has to turn it on.",
  "triggers.key": "Key",
  "triggers.copyKey": "Copy key",
  "triggers.copyHeader": "Copy header",
  "triggers.showKey": "Show key",
  "triggers.replaceKey": "Replace key",
  "triggers.secretSaved": "Signing secret saved",
  "triggers.secretWaiting": "Waiting for the signing secret",
  "triggers.secret": "Signing secret",
  "triggers.pasteNew": "Paste a new secret to replace it",
  "triggers.paste": "Paste the signing secret",
  "triggers.saveSecret": "Save secret",
  "triggers.addDescription":
    "Something outside {product} that starts this responsibility.",
  "triggers.slackTeam": "Slack team ID",
  "triggers.fireOn": "Fire on",
  "triggers.phrases": "Phrases (comma separated)",
  "triggers.reactions": "Reactions (blank: any)",
  "triggers.channelIds": "Channel IDs (blank: all the member is in)",
  "triggers.eventTypes": "Event types",
  "triggers.onlyWhen": "Only when field",
  "triggers.equals": "equals",
  "triggers.repository": "Repository (optional)",
  "triggers.senders": "Allowed senders (blank: nobody)",
  "triggers.secretLater": "Signing secret (can be added later)",
  "triggers.adding": "Adding…",
  "triggers.addKind": "Add {kind} trigger",
  "triggers.example.webhook": "deploy.finished (blank: any)",
  "routines.cal.intro":
    "The next {days} days, for the routines that are switched on. Times are in your time zone.",
  "routines.cal.none": "No routines yet, so nothing is scheduled.",
  "routines.cal.noneOn":
    "None of these routines is switched on, so none will run.",
  "routines.cal.nothing": "Nothing is scheduled in the next {days} days.",
  "routines.cal.truncated":
    "Only the first {max} runs in these {days} days are listed.",
  "routines.cal.paused": {
    one: "{count} routine paused, so not listed here. Switch one on to see when it runs.",
    other:
      "{count} routines paused, so not listed here. Switch one on to see when it runs.",
  },
  "routines.week.nothing": "Nothing is scheduled for the rest of this week.",
  "routines.week.label": "This week",
  "routines.week.today": "today",
  "routines.week.now": "Now, {time}",
  "routines.week.next": "Next:",
  "routines.week.nothingElse": "Nothing else is scheduled this week.",
  "routines.week.truncated":
    "Only the first runs in the next days are listed, so a very busy routine may not show every day.",
  "routines.week.historyError":
    "Runs that already happened could not be loaded, so they are not shown.",
  "routines.week.note":
    "Times are in your time zone. A routine that runs more often than hourly shows as one block for the day.",
  "routines.week.summary": "{count} runs, every ~{minutes} min",
  "routines.week.gone": "{label}, conversation deleted",
  "routines.card.label": "Routine",
  "routines.card.cancelled": "Routine cancelled",
  "routines.card.readError": "This routine could not be read.",
  "routines.card.reading": "Reading this routine…",
  "routines.card.gone": "This routine no longer exists",
  "routines.card.cannotSend":
    "This conversation cannot take a message right now. Write the change in the message box below.",
  "routines.card.confirm": "Cancel this routine?",
  "routines.card.yes": "Yes, cancel it",
  "routines.card.no": "No, keep it",
  "routines.card.pause": "Pause",
  "routines.card.resume": "Resume",
  "routines.card.edit": "Edit",
  "routines.card.whatChange": "What should change?",
  "routines.card.send": "Send change",
  "routines.card.writeBelow": "Write the change in the message box below.",
  "routines.card.close": "Close",
  "admin.boundaries.title": "Boundaries",
  "admin.boundaries.descLead":
    "What a member can and can't do with its computer. Every action is checked before it happens. Refusals show in",
  "admin.boundaries.descAudit": "Audit",
  "admin.boundaries.descTail": "with the rule that refused them.",
  "admin.boundaries.whenTitle": "When a rule matches",
  "admin.boundaries.whenDesc":
    "Stop the action, or record it and let it through. Recording lets you try a rule on real activity before it refuses anything.",
  "admin.boundaries.modeEnforce": "Stop the action",
  "admin.boundaries.modeRecord": "Record it and allow it",
  "admin.boundaries.modeEnforceNote":
    "The member is stopped and told which rule refused it.",
  "admin.boundaries.modeRecordNote":
    "Nothing is stopped. Each match is recorded as if it had been refused.",
  "admin.boundaries.neverTitle": "Members may never",
  "admin.boundaries.neverLead":
    "Checked first. A match stops the action, and the member is told which rule refused it. Rules are CEL. They can check",
  "admin.boundaries.neverMid1": ", the element, the",
  "admin.boundaries.neverMid2": "pressed, the file, the",
  "admin.boundaries.neverMid3": "run, and",
  "admin.boundaries.neverMid4": "for outside tools.",
  "admin.boundaries.neverMid5": "says what started the run:",
  "admin.boundaries.neverTail": "A scheduled run acts as its owner, so",
  "admin.boundaries.neverTail2":
    "alone can't tell you that. A rule that can't be evaluated counts as a match. A typo never lets an action through.",
  "admin.boundaries.or": "or",
  "admin.boundaries.noRules": "No rules. Every action is allowed and recorded.",
  "admin.boundaries.remove": "Remove",
  "admin.boundaries.ruleLabel": "A rule, written in CEL",
  "admin.boundaries.testing": "Testing…",
  "admin.boundaries.testFirst": "Test first",
  "admin.boundaries.addRule": "Add rule",
  "admin.boundaries.preset.form": "Never submit a form",
  "admin.boundaries.preset.formCost":
    "Also stops the member pressing Enter anywhere else. A form can submit from Enter in any field. It does not cover choosing in a menu or a date field, whose change can submit a form by itself.",
  "admin.boundaries.preset.password": "Never type into a password field",
  "admin.boundaries.preset.passwordCost":
    "A password box with a different label isn't covered. The rule matches the label.",
  "admin.boundaries.preset.social": "Stay off social media",
  "admin.boundaries.preset.socialCost":
    "Only these two hosts. A link that redirects there from elsewhere is allowed.",
  "admin.boundaries.otherwiseTitle": "Otherwise they may",
  "admin.boundaries.otherwiseDesc":
    "Applies to anything the list above didn't catch. An empty list here allows nothing, and every action is refused.",
  "admin.boundaries.allowAll": "true, anything not refused above",
  "admin.boundaries.saved":
    "Saved. It applies to the next action any member takes.",
  "admin.boundaries.footer":
    "Changes apply to the next action any member takes. They stay after a restart.",
  "admin.boundaries.dry.none":
    "No recorded computer actions to test against yet. The rule is valid. You'll see what it matches once members have acted.",
  "admin.boundaries.dry.zero":
    "Tested on the last {scanned} recorded actions. This rule would have refused none. It may still match future ones.",
  "admin.boundaries.dry.some":
    "Tested on the last {scanned} recorded actions. This rule would have refused {refused}.",
  "admin.boundaries.dry.wouldRefuse": "Would refuse",
  "admin.boundaries.dry.wouldAllow": "Would now allow",
  "admin.boundaries.dry.on": "on “{name}”",
  "admin.boundaries.dry.running": "running",
  "admin.boundaries.dry.touching": "touching {file}",
  "admin.boundaries.dry.first":
    "Showing the first {shown}. The count above covers everything checked.",
  "admin.people.title": "People",
  "admin.people.desc":
    "Everybody who has signed in. Admins can open these screens. Everybody else talks to members.",
  "admin.people.whoTitle": "Who is here",
  "admin.people.whoDesc":
    "Addresses in INITIAL_ADMIN_EMAILS are always admins. You can't change them here.",
  "admin.people.stopped": {
    one: "Stopped {count} computer",
    other: "Stopped {count} computers",
  },
  "admin.people.stoppedFailed": ". {failed} couldn't be stopped",
  "admin.people.disksKept": ". Their disks are kept.",
  "admin.people.searchLabel": "Search people",
  "admin.people.searchPlaceholder": "Search by name or address",
  "admin.people.loadError": "Couldn't load people. Reload the page.",
  "admin.people.noMatch": 'Nobody matches "{query}".',
  "admin.people.nobody":
    "Nobody has signed in yet. People show here once they do.",
  "admin.people.lastSignedIn": "last signed in {date}",
  "admin.people.neverSignedIn": "never signed in",
  "admin.people.noProvider": "no provider",
  "admin.people.accessRemoved": "Access removed",
  "admin.people.adminByConfig": "Admin by configuration",
  "admin.people.stopComputers": "Stop computers",
  "admin.people.restore": "Restore",
  "admin.people.remove": "Remove",
  "admin.people.adminSwitch": "Admin: {email}",
  "admin.people.loading": "Loading…",
  "admin.people.showMore": "Show more",
  "admin.boundaries.and": "and",
  "admin.credentials.title": "Credentials",
  "admin.credentials.add": "Add credential",
  "admin.credentials.desc":
    "Keys and tokens for this deployment. {product} never shows a secret after it is saved.",
  "admin.credentials.dialogDesc":
    "Saved for this deployment. You won't see the secret again.",
  "admin.credentials.type": "Type",
  "admin.credentials.model": "Model",
  "admin.credentials.connector": "Connector",
  "admin.credentials.provider": "Provider",
  "admin.credentials.keyId": "Key ID",
  "admin.credentials.secret": "Secret",
  "admin.credentials.replaces":
    "This key already has an active credential. Saving replaces it and revokes the old one.",
  "admin.credentials.saveError": "Couldn't save the credential. Try again.",
  "admin.credentials.cancel": "Cancel",
  "admin.credentials.saving": "Saving…",
  "admin.credentials.save": "Save credential",
  "admin.credentials.savedTitle": "Saved credentials",
  "admin.credentials.loadError": "Couldn't load credentials. Reload the page.",
  "admin.credentials.empty": "No credentials yet. Add one with Add credential.",
  "admin.credentials.revoked": "revoked",
  "admin.credentials.active": "active",
  "admin.credentials.revoke": "Revoke",
  "admin.idp.title": "Identity providers",
  "admin.idp.add": "Add a provider",
  "admin.idp.desc":
    "Your company's own SAML or OpenID Connect provider. People sign in with their email, and its domain picks the provider.",
  "admin.idp.registeredTitle": "Registered",
  "admin.idp.registeredDesc":
    "Google, Microsoft and Okta are set in the environment. They don't show here.",
  "admin.idp.loadError": "Couldn't load identity providers. Reload the page.",
  "admin.idp.empty":
    "No identity providers yet. Add one with the metadata from your identity team.",
  "admin.idp.remove": "Remove",
  "admin.idp.dialogTitle": "Add an identity provider",
  "admin.idp.name": "Name",
  "admin.idp.domain": "Email domain",
  "admin.idp.domainNote":
    "Anybody with an address at this domain signs in here. Separate several with commas.",
  "admin.idp.issuer": "Issuer",
  "admin.idp.signOnUrl": "Sign-on URL",
  "admin.idp.metadata": "Metadata XML",
  "admin.idp.metadataNote":
    "The file from your identity team. It includes the signing certificate.",
  "admin.idp.clientId": "Client ID",
  "admin.idp.clientSecret": "Client secret",
  "admin.idp.cancel": "Cancel",
  "admin.idp.adding": "Adding…",
  "admin.idp.addShort": "Add",
  "admin.audit.decision.bot.declined": "The member declined",
  "admin.audit.decision.agent.stream_stalled": "The member stopped responding",
  "admin.audit.decision.computer.policy_loaded": "Boundary at start-up",
  "admin.audit.decision.computer.isolation_loaded": "Isolation at start-up",
  "admin.audit.decision.computer.control_taken": "A person took control",
  "admin.audit.decision.computer.control_released":
    "Control went back to the member",
  "admin.audit.decision.computer.help_requested": "The member asked for help",
  "admin.audit.decision.computer.secret_requested":
    "The member asked for a secret",
  "admin.audit.decision.computer.secret_supplied": "A person supplied a secret",
  "admin.audit.decision.computer.reset": "The computer was reset",
  "admin.audit.decision.computer.updated": "The computer was updated",
  "admin.audit.decision.computer.stopped": "A person pressed stop",
  "admin.audit.decision.component.granted": "Granted to this member",
  "admin.audit.decision.component.revoked": "Taken away from this member",
  "admin.audit.decision.component.published":
    "Published. Every member can use it",
  "admin.audit.decision.component.unpublished":
    "Unpublished. No member can use it",
  "admin.audit.decision.component.draft_saved":
    "Draft saved, not yet published",
  "admin.audit.decision.component.refused": "Refused",
  "admin.audit.decision.component.function_granted": "Can read this",
  "admin.audit.decision.component.function_revoked": "Can no longer read this",
  "admin.audit.decision.component.function_called": "Read real data",
  "admin.audit.decision.component.function_refused": "Refused",
  "admin.audit.decision.component.function_failed": "Couldn't read it",
  "admin.audit.decision.mcp.tools_discovered": "Tools offered for one run",
  "admin.audit.decision.mcp.call_succeeded": "Called on this member's behalf",
  "admin.audit.decision.mcp.call_rejected": "Blocked",
  "admin.audit.decision.mcp.call_failed": "The server didn't answer",
  "admin.audit.decision.mcp.callback_refused":
    "Couldn't confirm which member it was",
  "admin.audit.decision.configuration.changed": "Configuration changed",
  "admin.audit.decision.credential.created": "Credential saved",
  "admin.audit.discovery.under-floor": "Few enough tools to offer them all",
  "admin.audit.discovery.nothing-declared":
    "No skill declares any of these tools",
  "admin.audit.discovery.unavailable": "Couldn't choose, so all were offered",
  "admin.audit.discovery.nothing-chosen":
    "No skill applied, so all were offered",
  "admin.audit.discovery.selected": "Chosen by skill",
  "admin.audit.title": "Audit",
  "admin.audit.desc":
    "Every action a member took, and every one this deployment's policy refused.",
  "admin.audit.export": "Export CSV",
  "admin.audit.exporting": "Exporting…",
  "admin.audit.refresh": "Refresh",
  "admin.audit.exportFailed": "Couldn't export audit events. Try again.",
  "admin.audit.filter.all": "Everything",
  "admin.audit.filter.computer": "Computer actions",
  "admin.audit.filter.blocked": "Blocked",
  "admin.audit.filter.didNot": "Did not happen",
  "admin.audit.filter.nobody": "Nobody watching",
  "admin.audit.capped":
    "The file has the newest {count} events, not all of them. Narrow the filter or dates to export the rest.",
  "admin.audit.loadError": "Couldn't load the audit log. Reload the page.",
  "admin.audit.empty": "No events match this filter yet.",
  "admin.audit.col.when": "When",
  "admin.audit.col.what": "What",
  "admin.audit.col.on": "On",
  "admin.audit.col.bot": "Member",
  "admin.audit.col.startedBy": "Started by",
  "admin.audit.col.decision": "Decision",
  "admin.audit.by.routine": "A routine",
  "admin.audit.by.handedOnBy": "Handed on by {name}",
  "admin.audit.by.handedOn": "Handed on",
  "admin.audit.by.memory": "A memory source",
  "admin.audit.by.responsibility": "A responsibility",
  "admin.audit.by.deployment": "This deployment",
  "admin.audit.by.remote": "A browser not paired with the computer",
  "admin.audit.by.person": "A person",
  "admin.audit.routed.mention": "The person chose this member",
  "admin.audit.routed.default": "Sent to the default member",
  "admin.audit.routed.meant": "Sent to the member it was meant for",
  "admin.audit.toolsOf": "{offered} of {granted} tools",
  "admin.audit.blocked": "Blocked",
  "admin.audit.didNot": "Did not happen",
  "admin.audit.uncertain": "Outcome unknown",
  "admin.audit.allowed": "Allowed",
  "admin.audit.reportedByBot": ", reported by the member itself",
  "admin.audit.dryRun": "dry-run: recorded, not enforced",
  "admin.nav.back": "Back to app",
  "admin.nav.overview": "Overview",
  "admin.nav.reach": "What members can reach",
  "admin.nav.do": "What members can do",
  "admin.nav.in": "Who can get in",
  "admin.nav.happened": "What happened",
  "admin.nav.credentials": "Credentials",
  "admin.nav.boundaries": "Boundaries",
  "admin.nav.approvals": "Approvals",
  "admin.nav.computers": "Computers",
  "admin.nav.plugins": "Plugins",
  "admin.nav.skills": "Skills",
  "admin.nav.learning": "Automatic learning",
  "admin.nav.components": "UI components",
  "admin.nav.playground": "Playground",
  "admin.nav.people": "People",
  "admin.nav.idp": "Identity providers",
  "admin.nav.audit": "Audit",
  "admin.enterprise.mode.allow_all": "Allow all network access",
  "admin.enterprise.mode.defaults_plus_allowlist":
    "Defaults plus team allowlist",
  "admin.enterprise.mode.allowlist_only": "Team allowlist only",
  "admin.enterprise.noPolicy":
    "No policy. Members' computers can reach anything the cluster allows",
  "admin.enterprise.locked": " · locked",
  "admin.enterprise.loadError":
    "Couldn't load enterprise controls. Reload the page.",
  "admin.enterprise.title": "Enterprise controls",
  "admin.enterprise.description":
    "What people can use, how members' computers reach the network, and what is recorded. Every change shows in Audit.",
  "admin.enterprise.signin.description":
    "Addresses in {env} can always use social sign-in as an emergency way in. Each of those sign-ins shows in Audit.",
  "admin.enterprise.signin.title": "Sign-in",
  "admin.enterprise.sso.title": "Require SSO",
  "admin.enterprise.sso.on":
    "People can only sign in through a registered SAML or OpenID Connect provider.",
  "admin.enterprise.sso.off":
    "People can also sign in with Google, Microsoft or Okta.",
  "admin.enterprise.scim.title": "SCIM provisioning",
  "admin.enterprise.scim.on":
    "Directory base URL {url} with the {env} bearer token. Deprovisioning ends sessions, blocks the address, retires connector credentials and stops their computers.",
  "admin.enterprise.scim.unsetUrl": "(set BETTER_AUTH_URL)",
  "admin.enterprise.scim.off":
    "Off. Set {env} to accept provisioning from Okta, Entra or another directory.",
  "admin.enterprise.on": "On",
  "admin.enterprise.off": "Off",
  "admin.enterprise.cap.description":
    "Each switch applies to the whole organization. A role can override it, and a directory group can get a capability the organization has off.",
  "admin.enterprise.cap.title": "Capabilities",
  "admin.enterprise.cap.offFor":
    "Off for everybody, unless a role or group turns it on.",
  "admin.enterprise.over.title": "Role and group overrides",
  "admin.enterprise.over.none": "None. Everybody gets the switches above",
  "admin.enterprise.over.set": "{count} set",
  "admin.enterprise.net.description":
    "Where members' computers can connect. Changes reach running computers within seconds, without a restart. A group policy replaces the organization's unless it is locked.",
  "admin.enterprise.net.title": "Network",
  "admin.enterprise.net.org": "Organization",
  "admin.enterprise.net.group": "Group: {name}",
  "admin.enterprise.net.addGroup": "Add a group policy",
  "admin.enterprise.mcp.description":
    "With the allowlist on, members can only call tools on the MCP servers approved here. Calls to any other server are refused.",
  "admin.enterprise.mcp.title": "MCP servers",
  "admin.enterprise.mcp.only": "Only approved servers",
  "admin.enterprise.mcp.approved": "{count} approved",
  "admin.enterprise.mcp.offDesc":
    "Off. Members can use any registered server they have access to.",
  "admin.enterprise.mcp.onlyAria": "Only approved MCP servers",
  "admin.enterprise.mcp.approveAria": "Approve {name}",
  "admin.enterprise.models.description":
    "The built-in member runs on {model}. A remote member chooses its own, and the model it reports is recorded.",
  "admin.enterprise.models.configured": "the deployment's configured model",
  "admin.enterprise.models.title": "Models",
  "admin.enterprise.models.allowlist": "Model allowlist",
  "admin.enterprise.models.allowlistOn":
    "A built-in member on an unlisted model is refused before it runs.",
  "admin.enterprise.models.allowlistOff": "Off. Any model can be used.",
  "admin.enterprise.models.allowed": "Allowed models",
  "admin.enterprise.models.none": "None listed",
  "admin.enterprise.models.listDesc":
    "One model per line, as provider/model, for example {example}.",
  "admin.enterprise.rec.description":
    "Set {env} to stream audit events and member actions to your OpenTelemetry collector or SIEM. They are tagged {tag}.",
  "admin.enterprise.rec.title": "Recording and export",
  "admin.enterprise.rec.action": "Action Recording",
  "admin.enterprise.rec.actionOn":
    "Shell commands members run are recorded with secrets removed, and kept {days} days.",
  "admin.enterprise.rec.actionOff": "Off. Commands show in Audit only.",
  "admin.enterprise.rec.otel": "OpenTelemetry export",
  "admin.enterprise.rec.otelOn": "Exporting over OTLP/HTTP.",
  "admin.enterprise.rec.otelOff": "Not set up. Set {env} on the server.",
  "admin.enterprise.comp.description":
    "Stopping a computer ends its running members and keeps its disk. The member gets a fresh computer next session. To stop one person's computers, go to People.",
  "admin.enterprise.comp.title": "Computers",
  "admin.enterprise.comp.stopInactive": "Stop inactive computers",
  "admin.enterprise.comp.afterDays": "After {days} days without use",
  "admin.enterprise.usage.error": "Couldn't load model usage. Reload the page.",
  "admin.enterprise.usage.empty": "No member runs in the last 30 days.",
  "admin.enterprise.usage.runs": "{runs} runs by {people} {who} in 30 days",
  "admin.enterprise.usage.person": "person",
  "admin.enterprise.usage.people": "people",
  "admin.enterprise.usage.refused": " · {count} off the allowlist",
  "admin.enterprise.recorded.error":
    "Couldn't load recorded actions. Reload the page.",
  "admin.enterprise.recorded.empty": "No commands recorded yet.",
  "admin.enterprise.recorded.local": "Member's machine",
  "admin.enterprise.recorded.bot": "Member {id}",
  "admin.enterprise.sweep.stopping": "Stopping…",
  "admin.enterprise.sweep.now": "Stop inactive computers now",
  "admin.enterprise.sweep.stopped": "Stopped {count}.",
  "admin.enterprise.ov.admins": "Admins",
  "admin.enterprise.ov.members": "Members",
  "admin.enterprise.ov.group": "Group: {name}",
  "admin.enterprise.ov.scope": "Scope",
  "admin.enterprise.ov.groupNote":
    "A group can only add. Grant gives the people in it the capability even when the organization has it off.",
  "admin.enterprise.ov.roleNote":
    "A role's setting replaces the organization switch for everybody with that role.",
  "admin.enterprise.ov.forScope": "{title} for {scope}",
  "admin.enterprise.ov.inherit": "Inherit",
  "admin.enterprise.ov.grant": "Grant",
  "admin.enterprise.netd.org": "Organization network policy",
  "admin.enterprise.netd.group": "Group network policy",
  "admin.enterprise.netd.groupLabel": "Group",
  "admin.enterprise.netd.mode": "Mode",
  "admin.enterprise.netd.allowlist": "Allowlist",
  "admin.enterprise.netd.help":
    "One per line. A domain covers its subdomains. *.name covers only subdomains. An IP range can list ports. Defaults are {first} and {more} more package and source hosts.",
  "admin.enterprise.netd.lock": "Lock so groups can't replace this policy",
  "admin.enterprise.netd.remove": "Remove policy",
  "admin.enterprise.days.label": "Days without use",
  "admin.enterprise.days.help": "0 turns it off. Checked hourly.",
  "admin.plugins.title": "Plugins",
  "admin.plugins.description":
    "What this deployment can reach, and which members can use it. A plugin you add is for everybody. Choose which members get its tools on its page.",
  "admin.plugins.loadError": "Couldn't load plugins. Reload the page.",
  "admin.plugins.connected.description":
    "Added for everybody. Open one to set it up and choose which members get its tools.",
  "admin.plugins.connected.title": "Connected",
  "admin.plugins.connected.empty":
    "Nothing connected yet. Pick one from the list below.",
  "admin.plugins.explore.description":
    "Reviewed, first-party servers. Open one to add it.",
  "admin.plugins.explore.title": "Explore plugins",
  "admin.plugins.explore.empty": "Every plugin in the catalogue is connected.",
  "admin.plugins.notAdded": "Not added",
  "admin.plugins.more.title": "More apps",
  "admin.plugins.sum.notConnected": "Not connected",
  "admin.plugins.sum.noTools": "No tools yet",
  "admin.plugins.sum.tools": { one: "{count} tool", other: "{count} tools" },
  "admin.plugins.sum.toolsNoBots": "{tools} · no members",
  "admin.plugins.sum.bots": { one: "{count} member", other: "{count} members" },
  "admin.plugins.requests": {
    one: "{count} request",
    other: "{count} requests",
  },
  "admin.plugins.key.grant.none": "No members",
  "admin.plugins.key.grant.one": "1 member",
  "admin.plugins.key.grant.all": "All members",
  "admin.plugins.key.grant.some": "{held} of {total} members",
  "admin.plugins.key.held.none": "No tools",
  "admin.plugins.key.held.one": "1 tool",
  "admin.plugins.key.held.all": "Every tool",
  "admin.plugins.key.held.some": "{held} of {total} tools",
  "admin.plugins.key.notApproved": "Not approved",
  "admin.plugins.key.unreadableTitle": "Your account",
  "admin.plugins.key.unreadable":
    "Couldn't load whether you've connected an account here. Reload the page, or check this deployment's logs if it keeps happening.",
  "admin.plugins.key.noConsent":
    "{product} got no consent link back, so nothing was connected. Try again, or check this connector's setup if it keeps happening.",
  "admin.plugins.key.reassurance":
    "Setup is complete without it, and it reaches your documents only.",
  "admin.plugins.key.notPlugin.description":
    "There is no plugin with that name, here or in the catalogue.",
  "admin.plugins.key.notPlugin.title": "Not a plugin",
  "admin.plugins.key.notPlugin.empty": "Nothing to configure.",
  "admin.plugins.key.enable.title": "Enable for this deployment",
  "admin.plugins.key.enable.on":
    "Members can be given its tools. Turning this off removes it and every member's access to its tools.",
  "admin.plugins.key.enable.off":
    "No member can reach this vendor. Turn it on to set it up and give members its tools.",
  "admin.plugins.key.enable.aria": "Enable {title} for this deployment",
  "admin.plugins.key.whose.title": "Whose account",
  "admin.plugins.key.whose.shared": "One shared account for everyone.",
  "admin.plugins.key.whose.personal": "Each person connects their own.",
  "admin.plugins.key.whose.makePersonal": "Make personal",
  "admin.plugins.key.whose.makeShared": "Make shared",
  "admin.plugins.key.conn.oauth":
    "This vendor answers as whoever is asking. The deployment registers an OAuth client, and each person connects their own account. A member only sees what that person can see.",
  "admin.plugins.key.conn.secret":
    "This vendor answers as whoever is asking. Each person pastes their own app password on their Connections page. There is nothing to register here, and the deployment keeps no password of its own.",
  "admin.plugins.key.conn.builtin":
    "Built into this deployment. There is no vendor to reach and no credential to keep. A call runs as whoever asked.",
  "admin.plugins.key.conn.bearer":
    "What this deployment sends to the vendor. One credential for everybody.",
  "admin.plugins.key.conn.title": "Connection",
  "admin.plugins.key.builtin.desc":
    "Nothing to set up. These tools run inside this deployment, on its own data.",
  "admin.plugins.key.builtin.badge": "Built in",
  "admin.plugins.key.secret.title": "App password",
  "admin.plugins.key.secret.desc":
    "Each person makes their own at Google and pastes it on their Connections page. It reaches their whole mailbox, so what members may do is decided by the tools you grant below.",
  "admin.plugins.key.secret.badge": "Per person",
  "admin.plugins.key.reach.title": "How this is reached",
  "admin.plugins.key.token.title": "Access token",
  "admin.plugins.key.token.desc": "Sent with every call to this vendor.",
  "admin.plugins.key.saved": "Saved",
  "admin.plugins.key.notSet": "Not set",
  "admin.plugins.key.client.title": "OAuth client",
  "admin.plugins.key.client.selfDesc":
    "This deployment registers itself with the vendor on first connect. There is nothing to paste.",
  "admin.plugins.key.client.selfBadge": "Self-registered",
  "admin.plugins.key.client.desc":
    "Identifies this deployment to the vendor. On its own, it can't reach anyone's documents.",
  "admin.plugins.key.client.registered": "Registered",
  "admin.plugins.key.client.notRegistered": "Not registered",
  "admin.plugins.key.team.connected":
    "Connected{who}. Every member with these tools acts as this account.",
  "admin.plugins.key.team.as": " as {name}",
  "admin.plugins.key.team.by": " by {name}",
  "admin.plugins.key.team.disconnected":
    "No team account is connected. Members with these tools are refused.",
  "admin.plugins.key.team.heading": "Team account",
  "admin.plugins.key.team.notice": "Sign in as the team account, not your own.",
  "admin.plugins.key.mine.connected":
    "Connected. A member with these tools uses your {title} as you. {note}",
  "admin.plugins.key.mine.tryConnect":
    "Connect your own account to try this connector. {note}",
  "admin.plugins.key.oauthAcct.connected":
    "Connected. A member with these tools uses your {title} as you. Everybody else connects their own.",
  "admin.plugins.key.oauthAcct.connect":
    "Connect your own account to try this connector. Setup is complete without it, and it reaches your documents only.",
  "admin.plugins.key.connected": "Connected",
  "admin.plugins.key.connect": "Connect",
  "admin.plugins.key.instance.title": "Instance host",
  "admin.plugins.key.instance.desc":
    "This vendor gives every customer their own hostname. It is checked against the vendor's pattern before it is saved.",
  "admin.plugins.key.docs.builtin": "Documentation",
  "admin.plugins.key.docs.vendor": "Vendor documentation",
  "admin.plugins.key.docs.builtinDesc":
    "What these tools offer, from the people who maintain them.",
  "admin.plugins.key.docs.vendorDesc":
    "What this server offers, from the people who maintain it.",
  "admin.plugins.key.redirect.dynamic":
    "The deployment registers its redirect URI itself. There is nothing to add at the vendor.",
  "admin.plugins.key.redirect.manual":
    "Add this to the client's authorised redirect URIs at the vendor, exactly as written. One wrong character fails there, with an error that doesn't mention {product}.",
  "admin.plugins.key.redirect.noUrl":
    "This deployment has no public URL, so nobody can finish connecting. Set {env}.",
  "admin.plugins.key.tools.refresh": "Refresh tools",
  "admin.plugins.key.tools.grant": "Grant tools…",
  "admin.plugins.key.tools.description":
    "A member only sees the tools it has been given. Each call is checked when it happens, so removing access applies from the next call.",
  "admin.plugins.key.tools.title": "Tools",
  "admin.plugins.key.tools.empty":
    "No tools listed. Refresh tools to check again.",
  "admin.plugins.key.tools.writes": "changes things",
  "admin.plugins.key.tools.reads": "reads",
  "admin.plugins.key.byBot": "By member",
  "admin.plugins.key.byBot.hidden":
    "Hidden from your roster. Turn this app's actions on or off one at a time.",
  "admin.plugins.key.byBot.shown":
    "Turn this app's actions on or off one at a time.",
  "admin.plugins.key.gone.description":
    "This vendor no longer lists these. No member sees them, and none can call them. The access is still saved, and comes back if the vendor lists the tool again. To remove it, use the member's own page.",
  "admin.plugins.key.gone.title": "Given but no longer listed",
  "admin.plugins.key.gone.row": "Not listed by {title}{asOf}.",
  "admin.plugins.key.gone.asOf": " as of the last refresh",
  "admin.plugins.key.dlg.client": "OAuth client for {title}",
  "admin.plugins.key.dlg.instance": "Instance host for {title}",
  "admin.plugins.key.dlg.token": "Access token for {title}",
  "admin.plugins.key.dlg.clientDesc":
    "From the vendor's console. The secret is saved in this deployment's vault and never shown again.",
  "admin.plugins.key.dlg.instanceDesc":
    "Your own hostname with this vendor. It is checked against the vendor's pattern before it is saved.",
  "admin.plugins.key.dlg.tokenDesc":
    "Saved in this deployment's vault and never shown again.",
  "admin.plugins.key.dlg.clientId": "Client ID",
  "admin.plugins.key.dlg.clientSecret": "Client secret",
  "admin.plugins.key.gr.title": "Grant tools",
  "admin.plugins.key.gr.description":
    "Each grant is its own row in Audit. Tools that change things are still checked against the boundaries on every call.",
  "admin.plugins.key.gr.to": "To",
  "admin.plugins.key.gr.reads": "Reads",
  "admin.plugins.key.gr.writes": "Changes things",
  "admin.plugins.key.gr.selectAll": "Select all",
  "admin.plugins.key.gr.button": "Grant",
  "admin.plugins.key.gr.progress": "Granting {current} of {total}…",
  "admin.plugins.key.gr.summary": {
    one: "Grant {count} tool to {names}.",
    other: "Grant {count} tools to {names}.",
  },
  "admin.plugins.key.gr.changing": {
    one: "{count} changes things.",
    other: "{count} change things.",
  },
  "admin.home.reach.desc":
    "What a member can touch outside {product}, and the limits on it.",
  "admin.home.credentials.desc": "Keys and tokens for this deployment.",
  "admin.home.boundaries.desc": "Things no member may ever do.",
  "admin.home.approvals.desc":
    "What each person's members must ask before they act.",
  "admin.home.computers.desc": "The machines members run tools on.",
  "admin.home.do.desc":
    "Apps, skills and interface pieces every member can use.",
  "admin.home.plugins.desc":
    "The services {product} can reach, and which members can use them.",
  "admin.home.skills.desc": "Named instructions anybody can run with /.",
  "admin.home.learning.desc":
    "Learn from finished conversations and review the skills it proposes.",
  "admin.home.components.desc":
    "Custom pieces a member can draw in a conversation.",
  "admin.home.playground.desc":
    "Write a component and watch it render as you type.",
  "admin.home.engines.desc":
    "The AI engines members run on, and whether each one can answer now.",
  "admin.home.people.desc":
    "Everybody who has signed in, who the admins are, and whose access was removed.",
  "admin.home.enterprise.desc":
    "Roles and groups, required SSO, SCIM, network policy, MCP and model allowlists, Action Recording.",
  "admin.home.idp.desc":
    "Your company's SAML or OpenID Connect provider, matched by email domain.",
  "admin.home.audit.desc": "Every action taken in {product}, and who took it.",
  "admin.home.description":
    "Settings for everybody in this deployment. A change here affects every person and every member.",
  "admin.plugins.directoryError":
    "Couldn't load the plugin settings. Reload the page.",
  "admin.components.description":
    "What each member can answer with. Every published component is on for every member. Turn one off and that member never sees it. Changes and refusals show in Audit.",
  "admin.components.loadError": "Couldn't load components. Reload the page.",
  "admin.components.emptyTitle": "No components yet",
  "admin.components.emptyDesc":
    "Components your members can use will show here.",
  "admin.audit.silence.quiet": "Silent for {seconds}s",
  "admin.audit.silence.nothing": "{quiet}, having said nothing at all",
  "admin.audit.silence.after": {
    one: "{quiet}, after {count} chunk",
    other: "{quiet}, after {count} chunks",
  },
  "admin.compDetail.title": "Components",
  "admin.compDetail.noSuch.title": "No such component",
  "admin.compDetail.noSuch.description":
    "There is no component with that name.",
  "admin.compDetail.noSuch.hint":
    "It may have been renamed, or this deployment no longer ships it.",
  "admin.compDetail.back": "Back to components",
  "admin.compDetail.grant.noBots": "No members yet",
  "admin.compDetail.grant.all": {
    one: "All {count} members",
    other: "All {count} members",
  },
  "admin.compDetail.grant.none": "No members",
  "admin.compDetail.grant.some": "{granted} of {total} members",
  "admin.compDetail.fn.none": "This deployment has no data functions",
  "admin.compDetail.fn.nothing":
    "Nothing. It shows only what the member passes it.",
  "admin.compDetail.notPublished": "Not published. No member can see it.",
  "admin.compDetail.config.title": "Configuration",
  "admin.compDetail.config.description":
    "What this component is for, and which members can answer with it.",
  "admin.compDetail.notInBuild.title": "Not in this build",
  "admin.compDetail.notInBuild.description":
    "{product} can't draw it. The settings below have no effect.",
  "admin.compDetail.published": "Published",
  "admin.compDetail.published.on": "Members can answer with it.",
  "admin.compDetail.published.off": "No member can use it.",
  "admin.compDetail.published.changes":
    "The description has unpublished changes.",
  "admin.compDetail.description": "Description",
  "admin.compDetail.nothingYet": "Nothing yet",
  "admin.compDetail.availableTo": "Available to",
  "admin.compDetail.canRead": "Can read",
  "admin.compDetail.details": "Details",
  "admin.compDetail.kind": "Kind",
  "admin.compDetail.calledAs": "Called as",
  "admin.compDetail.lastChanged": "Last changed",
  "admin.compDetail.by": "by {name}",
  "admin.compDetail.descDlg.description":
    "What the model reads when it decides to use this. It has no effect until the component is published.",
  "admin.compDetail.grantsDlg.description":
    "Turn a member off and it never learns this component exists. Changes apply right away.",
  "admin.compDetail.grantsDlg.empty": "No members yet.",
  "admin.compDetail.fnDlg.description":
    "The data this component can fetch to draw itself. This is separate from Available to. With all of these off, it shows only what the member passes it. Every read shows in Audit. Changes apply right away.",
  "admin.compDetail.fnDlg.empty": "This deployment has no data functions.",
  "admin.computers.description":
    "Each member's browser and the profile it keeps. The profile keeps a member signed in. Resetting it signs the member out of everything.",
  "admin.computers.loadError": "Couldn't load the computers. Reload the page.",
  "admin.computers.shared.lead": "Every member is sharing one computer.",
  "admin.computers.shared.before":
    "They share its logins, files and session. A member can reach what another signed into. Set",
  "admin.computers.shared.after": "to give each member its own.",
  "admin.computers.perBot":
    "Each member has its own computer, with its own container, files and browser profile.",
  "admin.computers.list.title": "Computers in this deployment",
  "admin.computers.list.error": "Couldn't load the list.",
  "admin.computers.list.empty":
    "No computers yet. One shows up the first time a member opens a page.",
  "admin.computers.running": "Browser running since {time}",
  "admin.computers.notRunning":
    "No browser running. It starts when the member next needs it.",
  "admin.computers.egress.unknown": "Egress not reported",
  "admin.computers.egress.direct": "Leaves directly",
  "admin.computers.egress.via": "Leaves through {egress}",
  "admin.computers.updateAvailable": "Update available",
  "admin.computers.update": "Update computer",
  "admin.computers.working": "Working…",
  "admin.computers.stop": "Stop browser",
  "admin.computers.reset": "Reset",
  "admin.computers.resetTitle": "Reset {name}'s computer?",
  "admin.computers.resetDesc":
    "Its profile is deleted. The member is signed out of every service and starts clean. You can't undo this.",
  "admin.computers.resetting": "Resetting…",
  "admin.computers.resetIt": "Reset it",
  "admin.computers.updateTitle": "Update {name}'s computer?",
  "admin.computers.updateDesc":
    "It moves to the computer image this deployment now runs. Its files and sign-ins are kept. If it's running, it restarts and stops what it's doing.",
  "admin.computers.updating": "Updating…",
  "admin.computers.updateIt": "Update it",
  "admin.computers.foot.stopLead": "Stop",
  "admin.computers.foot.stopRest":
    "closes the browser and keeps its logins. It starts again the next time the member needs it.",
  "admin.computers.foot.resetLead": "Reset",
  "admin.computers.foot.resetRest":
    "deletes the profile and signs the member out of everything.",
  "admin.computers.foot.updateLead": "Update computer",
  "admin.computers.foot.updateRest":
    "shows when a computer runs an older image. It moves the computer to the new one and keeps its files and sign-ins.",
  "admin.computers.foot.audit": "All three show in",
  "admin.computers.host.description":
    "Choose folders a member can read on this computer. The desktop app asks before each edit or command. Access ends when you stop {product}.",
  "admin.computers.host.title": "Folders on this computer",
  "admin.computers.host.offline":
    "The desktop app is offline. Open it to approve folders or run commands.",
  "admin.computers.host.noBots":
    "No members yet. Create one, then choose its folders.",
  "admin.computers.host.choose": "Choose folder",
  "admin.computers.host.waiting": "Waiting…",
  "admin.computers.host.readOnlyNote":
    "Folders are read-only. When a member needs to write, the desktop app asks you first.",
  "admin.computers.host.stopAccess": "Stop folder access",
  "admin.computers.host.stopping": "Stopping…",
  "admin.computers.host.viewAudit": "View audit",
  "admin.computers.host.readOnly": "Read-only",
  "admin.computers.host.revoke": "Revoke",
  "admin.computers.host.revoking": "Revoking…",
  "admin.computers.host.pendingFrom": "{label} from {owner}.",
  "admin.computers.host.pendingFromFor": "{label} from {owner} for {name}.",
  "admin.computers.host.folders": {
    one: "{count} read-only folder",
    other: "{count} read-only folders",
  },
  "admin.computers.host.requests": {
    one: "{count} pending request",
    other: "{count} pending requests",
  },
  "admin.computers.host.none": "No folders approved.",
  "admin.computers.host.owner": "the desktop owner",
  "admin.computers.host.p.write":
    "File change waiting for approval or to finish",
  "admin.computers.host.p.run": "Command waiting for approval or to finish",
  "admin.computers.host.p.list": "Listing files",
  "admin.computers.host.p.read": "Reading a file",
  "admin.computers.host.p.stop": "Stopping folder work",
  "admin.computers.host.p.default": "Folder access waiting for approval",
  "admin.learning.description":
    "Learn from finished conversations, review the skills Intelligence proposes, and give published skills to members.",
  "admin.learning.auto.assigned":
    '{product} assigned this Intelligence project\'s "{container}" container automatically. You can change it here.',
  "admin.learning.auto.absent":
    'This Intelligence project has no "{container}" Learning container yet. Nothing is collected.',
  "admin.learning.auto.notEntitled":
    "This Intelligence project's plan doesn't include Learning. No container was assigned.",
  "admin.learning.auto.unavailable":
    "Couldn't reach Intelligence to find this project's Learning container. {product} will try again.",
  "admin.learning.target.container": "{label} container ID",
  "admin.learning.target.revision": "Exact revision (optional)",
  "admin.learning.target.revisionAria": "{label} revision",
  "admin.learning.target.latest": "Latest published",
  "admin.learning.create.busy": "Creating…",
  "admin.learning.create.button": "Create the {container} container",
  "admin.learning.create.note":
    "Uses this deployment's credential, not the runtime key.",
  "admin.learning.create.how": "To create it: ",
  "admin.learning.part.title": "Participation",
  "admin.learning.part.description":
    "Container changes apply to new conversations. Existing ones keep their first container. Containers must already exist in the same Intelligence project. Until you save here, {product} uses that project's openbot container.",
  "admin.learning.part.loading": "Loading Learning settings…",
  "admin.learning.part.turnOn": "Turn on automatic learning and skill delivery",
  "admin.learning.part.default": "Default",
  "admin.learning.part.hint":
    "With no default, members without their own container are left out. IDs are 1 to 64 lowercase letters, numbers and single hyphens. Leave revision empty to use the latest published skills.",
  "admin.learning.part.perBot": "Per-member participation",
  "admin.learning.part.botListError":
    "Couldn't load the member list. Saved settings for each member are below.",
  "admin.learning.part.botAria": "{name} participation",
  "admin.learning.part.inherit": "Use deployment default",
  "admin.learning.part.exclude": "Leave out of Learning",
  "admin.learning.part.container": "Use a specific container",
  "admin.learning.part.saving": "Saving…",
  "admin.learning.part.save": "Save Learning settings",
  "admin.learning.part.saved": "Settings saved.",
  "admin.learning.rev.title": "Review and publish",
  "admin.learning.rev.description":
    "Intelligence studies finished conversations and proposes skills. Review and publish them in Intelligence. Members only use published skills.",
  "admin.learning.rev.showFor": "Show the container for",
  "admin.learning.rev.default": "Deployment default",
  "admin.learning.rev.checking": "Checking Intelligence…",
  "admin.learning.rev.invalid":
    "The selected container or its instrumentation isn't available.",
  "admin.learning.rev.selection":
    "Choose a member, or set a default container.",
  "admin.learning.rev.none": "No Learning container is assigned.",
  "admin.learning.rev.threads": "Threads ready",
  "admin.learning.rev.candidates": "Candidates to review",
  "admin.learning.rev.published": "Published skills",
  "admin.learning.rev.insights": "Insights",
  "admin.learning.rev.running": "An analysis is running.",
  "admin.learning.rev.latest": "Latest analysis: {status}.",
  "admin.learning.rev.noRun": "No analysis has run yet.",
  "admin.learning.rev.manage": "Manage Learning in Intelligence",
  "admin.learning.rev.reviewCandidates": "Review skill candidates",
  "admin.learning.rev.viewRuns": "View analysis runs",
  "admin.learning.del.title": "Skill delivery",
  "admin.learning.del.checking": "Checking delivery…",
  "admin.learning.del.off": "Delivery is off for this member.",
  "admin.learning.del.waiting":
    "Waiting for the first verified skill snapshot.",
  "admin.learning.del.stale":
    "Using the last verified snapshot. A refresh is pending.",
  "admin.learning.del.ok": "A verified snapshot is available.",
  "admin.learning.del.revision": "Loaded revision: {revision}",
  "admin.learning.del.lastChecked": "Last checked:",
  "admin.learning.rev.refresh": "Refresh status",
  "admin.learning.rev.footer":
    "Managing Learning needs your Intelligence account and project access. {product} keeps project credentials on the server. Turning Learning off here keeps settings and conversation assignments. Schedules and publishing stay in Intelligence.",
  "admin.playground.validJson": "{label} must be valid JSON: {reason}",
  "admin.playground.invalidJson": "invalid JSON",
  "admin.playground.notObject": "{label} must be a JSON object, not {kind}.",
  "admin.playground.schemaLabel": "Arguments (JSON Schema)",
  "admin.playground.sampleLabel": "Sample arguments",
  "admin.playground.fixBeforeSave": "Fix the JSON fields before saving.",
  "admin.playground.draftSaved": "Draft saved.",
  "admin.playground.published": "Published.",
  "admin.playground.description":
    "Write a component and publish it without redeploying. Your edits are a draft. Conversations only show what is published.",
  "admin.playground.saveDraft": "Save draft",
  "admin.playground.publish": "Publish",
  "admin.playground.title": "Title",
  "admin.playground.titlePlaceholder": "Refund card",
  "admin.playground.told": "What the model is told about it",
  "admin.playground.toldPlaceholder":
    "Show a refund with its amount, reason and status.",
  "admin.playground.preview": "Preview",
  "admin.playground.noSample": "The sample arguments aren't available.",
  "admin.playground.fixBeforePreview": "Fix the JSON fields before previewing.",
  "admin.playground.saved.title": "Saved here",
  "admin.playground.saved.empty":
    "Nothing saved yet. Save a draft to see it here.",
  "admin.playground.saved.published": "published, revision {revision}",
  "admin.playground.saved.draftOnly": "draft only, no member can draw it",
  "admin.playground.saved.edited": "edited since publishing",
  "admin.playground.open": "Open",
  "admin.playground.delete": "Delete",
  "admin.playground.saved.note":
    "Publishing makes it available to every member. Turn it off for one member on the UI components page.",
  "admin.playground.del.title": "Delete {name}?",
  "admin.playground.del.description":
    "It's removed from this deployment, and no member can draw it. You can't undo this.",
  "admin.playground.del.confirm": "Delete it",
  "admin.plugins.tool.title": "Tool",
  "admin.plugins.tool.noTool": "This connector has no tool with that name.",
  "admin.plugins.tool.removed":
    "It may have been removed since the tool list was last refreshed.",
  "admin.plugins.tool.notOn": "This connector isn't turned on.",
  "admin.plugins.tool.noDesc": "This tool has no description.",
  "admin.plugins.tool.writeDesc":
    "This tool changes something at the vendor. Boundaries about writes apply to it.",
  "admin.plugins.tool.readDesc":
    "This tool only reads. Boundaries about writes don't apply to it.",
  "admin.plugins.tool.what": "What it does",
  "admin.plugins.tool.effect": "Effect",
  "admin.plugins.tool.effectDesc":
    "Set by the connector, not the tool's name. Anything unknown counts as a write.",
  "admin.plugins.tool.bots.title": "Members",
  "admin.plugins.tool.bots.description":
    "A member can call this tool only while its switch is on. Turning it off applies from the next call.",
  "admin.plugins.tool.bots.empty":
    "No members yet. Create one to give it this tool.",
  "admin.plugins.tool.hidden": "Hidden from your roster.",
  "admin.plugins.tool.canCall":
    "Can call this tool. Every call is still checked against boundaries and logged in Audit.",
  "admin.plugins.tool.noToken":
    "Allowed, but this member has no callback token. Every call is refused. Issue one on its page, or set AGENT_TOOL_TOKEN.",
  "admin.plugins.tool.cantCall":
    "Can't call this tool. The member never sees it.",
  "admin.plugins.tool.aria": "Let {bot} call {tool}",
  "admin.plugins.bot.title": "Member",
  "admin.plugins.bot.notOn": "No app with that name is turned on.",
  "admin.plugins.bot.nothing": "Nothing to give a member here.",
  "admin.plugins.bot.notBot.title": "Not a member",
  "admin.plugins.bot.notBot.description": "There is no member with that name.",
  "admin.plugins.bot.notBot.hint":
    "It may have been deleted after you opened this page.",
  "admin.plugins.bot.noDesc": "This action has no description.",
  "admin.plugins.bot.destroys": "destroys things",
  "admin.plugins.bot.description":
    "Which {app} actions {bot} can call. Turning one off applies from the next call.",
  "admin.plugins.bot.pageTitle": "{bot} and {app}",
  "admin.plugins.bot.noActions":
    "{app} lists no actions. Refresh its tools to check again.",
  "admin.plugins.bot.searchAria": "Search {app} actions",
  "admin.plugins.bot.searchPlaceholder": "Search by action name",
  "admin.plugins.bot.wouldHold": {
    one: "This member would then have {count} tool from this app.",
    other: "This member would then have {count} tools from this app.",
  },
  "admin.plugins.bot.turnOnReads": "Turn on every read-only action",
  "admin.plugins.bot.reads.title": "Reads",
  "admin.plugins.bot.reads.description":
    "These only read. Boundaries about writes don't apply to them.",
  "admin.plugins.bot.reads.noMatch":
    'Nothing that only reads matches "{query}".',
  "admin.plugins.bot.reads.none": "{app} has no read-only actions.",
  "admin.plugins.bot.writes.title": "Changes things",
  "admin.plugins.bot.writes.description":
    "These change something at the vendor. Boundaries about writes apply to them.",
  "admin.plugins.bot.writes.noMatch":
    'Nothing that changes things matches "{query}".',
  "admin.plugins.bot.writes.none": "{app} has no actions that change things.",
  "admin.plugins.bot.shared.title": "Let {bot} use the shared {app} account?",
  "admin.plugins.bot.allowing": "Allowing…",
  "admin.plugins.bot.allow": "Allow",
  "admin.shared.sentence.write":
    "Anyone who can use this member can do this as the shared account.",
  "admin.shared.sentence.read":
    "Anyone who can use this member can read what this account can read.",
  "admin.shared.owner": "Only its owner",
  "admin.shared.named": "Named: {who}",
  "admin.shared.team": "Everyone",
  "admin.shared.legend": "Who can use the shared account through this member",
  "admin.shared.outside":
    "Messages from outside (email, Slack, webhooks) can use it",
  "admin.shared.skipped": {
    one: "One action this app lists was left out, because a tool name may only use letters, digits, underscores and hyphens: ",
    other:
      "{count} actions this app lists were left out, because a tool name may only use letters, digits, underscores and hyphens: ",
  },
  "admin.vocab.browse": "Browse {name}",
  "admin.vocab.dirDesc.composio":
    "A few hundred apps. Each person connects their own account.",
  "admin.vocab.dirDesc.arcade":
    "Apps nobody here has reviewed. Each person connects their own account.",
  "admin.vocab.readFailure":
    "Couldn't load {name}'s app directory. Reload the page.",
  "admin.vocab.moreApps": "Apps from {name}. Nobody here has reviewed them.",
  "admin.vocab.notSetUp":
    "Not set up. Set {envVar} on this deployment to browse its apps.",
  "admin.vocab.connection":
    "Reached through {name}, which holds each person's own account.",
  "admin.vocab.reach.description":
    "{name} holds the account. This deployment sends one key and who is asking. Each person connects their own, and a member sees only what that person can see. There is no token to paste.",
  "admin.vocab.reach.badge": "Through {name}",
  "admin.vocab.disconnect": "Disconnecting also ends the account at {name}.",
  "admin.vocab.trip.stem":
    "{name} approves one action at a time, so there's nothing to connect for the whole app.",
  "admin.vocab.trip.below": "Authorize the actions you want below.",
  "admin.vocab.trip.settings": "Authorize them from Connections.",
  "admin.vocab.keyMissing":
    "Set {envVar} on this deployment. Until then, this account can't be connected or disconnected here. The app stays turned on, and its tool grants still stand.",
  "admin.vocab.siblings": {
    one: "Disconnecting also ends your access to {names}, which shares this connection.",
    other:
      "Disconnecting also ends your access to {names}, which share this connection.",
  },
  "admin.vocab.unansweredMore": {
    one: "{count} other app couldn't be checked and may be affected too.",
    other: "{count} other apps couldn't be checked and may be affected too.",
  },
  "admin.vocab.unansweredOnly": {
    one: "{count} app on this connection couldn't be checked, so disconnecting may end it too.",
    other:
      "{count} apps on this connection couldn't be checked, so disconnecting may end them too.",
  },
  "admin.vocab.join2": "{a} and {b}",
  "admin.vocab.joinMany": "{list} and {last}",
  "admin.skills.write": "Write a skill",
  "admin.skills.description":
    "Named instructions anybody can run with /. A skill adds no access. It can only ask a member to use what it already has.",
  "admin.skills.installed.title": "Installed",
  "admin.skills.installed.description":
    "For everybody in this deployment. People write their own on their Skills page.",
  "admin.skills.loadError": "Couldn't load skills. Reload the page.",
  "admin.skills.empty": "No skills yet. Write one with Write a skill.",
  "admin.skills.dlg.title": "Write a skill for everybody",
  "admin.skills.dlg.description":
    "People type the slug after /. The member then follows the instructions. Everybody can use it, and you choose which members have it.",
  "admin.skills.slug": "Slug",
  "admin.skills.title": "Title",
  "admin.skills.summary": "Summary",
  "admin.skills.summaryPlaceholder": "One line",
  "admin.skills.instructions": "Instructions",
  "admin.skills.instructionsPlaceholder":
    "What the member should do when this skill is used.",
  "admin.skills.install": "Install skill",
  "engines.intro":
    "The engine is what does the thinking for each member. Your own sign-ins answer first unless you choose another order; anything paid stays off until you say so.",
  "engines.loadFailed": "Couldn't load the engines. Reload the page.",
  "engines.fallback": "The engines could not be listed.",
  "engines.noEngines": "No engines are reported yet.",
  "engines.statesTitle": "Engines and their state",
  "engines.sectionsLabel": "Engine sections",
  "engines.tab.overview": "Overview",
  "engines.tab.providers": "Providers",
  "engines.tab.members": "Member assignments",
  "engines.tab.usage": "Usage",
  "engines.asideLabel": "Keys and spending",
  "engines.keys.title": "Keys",
  "engines.keys.text":
    "Only keys for gateways will be kept here. Your Claude and ChatGPT sign-ins are never stored by FreeDuet.",
  "engines.keys.notBuilt":
    "A key is added on its engine's card. It is kept on this installation and never shown again.",
  "engines.spending.title": "Spending",
  "engines.spending.text":
    "Spending is not shown on this page yet. A paid engine runs only if this installation allows it.",
  "engines.today": "Today",
  "engines.reason.off":
    "The engines are switched off on this installation (FREEDUET_ROUTER=off), so there is nothing to show.",
  "engines.reason.not_set_up":
    "No FreeDuet agent is set up on this installation, so there are no engines to show.",
  "engines.reason.unreachable":
    "The FreeDuet agent did not answer, so the engines cannot be read right now. This page asks again every 30 seconds.",
  "engines.state.ready": "Ready",
  "engines.state.degraded": "Ready, but it has had recent errors",
  "engines.state.limitedAt": "Reached its limit until {at}",
  "engines.state.limited": "Reached its limit for now",
  "engines.state.outOfCreditAt": "Out of credit, trying again at {at}",
  "engines.state.outOfCredit": "Out of credit",
  "engines.state.notAnsweringAt": "Not answering, trying again at {at}",
  "engines.state.notAnswering": "Not answering for now",
  "engines.state.checking": "Checking whether it answers again",
  "engines.state.gatewayKey":
    "Its gateway did not accept the key. Check the key you gave it.",
  "engines.state.signedOut":
    "Signed out: sign in again with the engine's own login",
  "engines.state.refusedWhy": "Not run: {reason}",
  "engines.state.refused": "Not run: the reason is not known.",
  "engines.state.unknown": "State not known",
  "engines.state.toolsAsText":
    "Its last answer wrote its tool calls as text instead of using them: choose a model that supports tools",
  "engines.pill.working": "Working",
  "engines.pill.checking": "Checking",
  "engines.pill.limited": "Limited",
  "engines.pill.outOfCredit": "Out of credit",
  "engines.pill.notAnswering": "Not answering",
  "engines.pill.signedOut": "Signed out",
  "engines.pill.locked": "Locked",
  "engines.pill.unknown": "Not known",
  "engines.members.title": "Who uses what",
  "engines.members.description":
    "The engines each member tries, in the order it tries them, and what happens when one runs out. A change applies from the member's next message, and you can undo it.",
  "engines.members.col.member": "Member",
  "engines.members.col.order": "Order of engines",
  "engines.members.col.switching": "When an engine runs out",
  "engines.order.note":
    "Drag an engine to move it, then save the order. Your own logins come first unless you choose otherwise: if a move puts a free or a paid engine before them, you are asked to confirm it first.",
  "engines.order.warnTitle.free_before_login":
    "A free engine would answer before your own login",
  "engines.order.warnTitle.paid_before_free_or_login":
    "A paid engine would come before a free engine or a login",
  "engines.order.warnText.free_before_login":
    "If it is a cloud service, this member's messages go to that provider first and it may keep them. Its answers may also be of lower quality than your login's.",
  "engines.order.warnText.paid_before_free_or_login":
    "A paid engine answers before the engines after it, so what it answers may cost money. If it is first in the list, every message may cost money from the first one. It runs only after you have switched paid engines on and set your limits.",
  "engines.order.newLabel": "New order:",
  "engines.order.tick": "I understand, use this order",
  "engines.order.confirm": "Confirm",
  "engines.order.tickLabel": "I understand, use this order for {name}",
  "engines.order.confirmLabel": "Confirm the new order for {name}",
  "engines.order.cancelLabel": "Cancel the new order for {name}",
  "engines.order.own": "Your order: logins are not first",
  "engines.order.recommended": "Use the recommended order",
  "engines.order.recommendedLabel": "Use the recommended order for {name}",
  "engines.order.chipLabel": "{engine}, position {position} of {total}",
  "engines.order.dragHint":
    "Drag to move. With the keyboard: Space picks up, arrows move, Space drops, Escape cancels.",
  "engines.order.liftedAnnounce":
    "{engine} picked up, position {position} of {total}. Arrows move it, Space drops it, Escape cancels.",
  "engines.order.movedAnnounce":
    "{engine} moved to position {position} of {total}.",
  "engines.order.droppedAnnounce":
    "{engine} dropped at position {position} of {total}.",
  "engines.order.cancelledAnnounce":
    "Move cancelled. {engine} is at position {position} of {total}.",
  "engines.order.save": "Save the order",
  "engines.order.saveLabel": "Save the new order for {name}",
  "engines.order.discard": "Discard changes",
  "engines.order.discardLabel": "Discard the changes to the order of {name}",
  "engines.order.unsaved": "Not saved yet",
  "engines.order.saveFailed": "The order could not be saved.",
  "engines.claude.default": "Subscription default",
  "engines.claude.effort.low": "Low",
  "engines.claude.effort.medium": "Medium",
  "engines.claude.effort.high": "High",
  "engines.claude.effort.xhigh": "Extra high",
  "engines.claude.effort.max": "Max",
  "engines.claude.effortLabel": "Effort",
  "engines.claude.note":
    "Claude Code only. A model your subscription cannot use ends that turn with Claude Code's own error. Nothing is switched off, and Subscription default undoes the choice.",
  "engines.claude.modelAria": "Claude model for {name}",
  "engines.claude.effortAria": "Claude effort for {name}",
  "engines.claude.saved":
    "Claude choice saved. It applies from the next message.",
  "engines.members.saveFailed": "Your choice could not be saved.",
  "engines.members.undoFailed": "That change could not be undone.",
  "engines.list.label": "Engines of every member",
  "engines.list.settingsLabel": "Settings for {name}",
  "engines.list.ownBadge": "Own order",
  "engines.list.apiBadge": "Anthropic API on",
  "engines.list.hint":
    "Every member and its engines, in the order they are tried. Open a member for its model and what happens when an engine runs out.",
  "engines.list.chainAria": "Engines of {name}, in order",
  "engines.list.applyTo": "Apply to…",
  "engines.list.applyToLabel": "Apply the order of {name} to other members",
  "engines.list.bulk": "Recommended order for everyone",
  "engines.list.bulkAsk":
    "Put every member back to the recommended order, with your logins first? Orders you set by hand are replaced.",
  "engines.list.bulkConfirm": "Yes, use it for everyone",
  "engines.list.bulkDone": "{count} members are back on the recommended order.",
  "engines.list.bulkNothing":
    "Every member is already on the recommended order.",
  "engines.list.bulkPartial": "{count} changed, {failed} failed: {names}.",
  "engines.apply.title": "Apply the order of {name} to",
  "engines.apply.note":
    "Each member keeps its own engines: one it does not have is skipped, and one only it has stays at the end.",
  "engines.apply.all": "All other members",
  "engines.apply.tickLabel": "Apply to {name}",
  "engines.apply.go": "Apply",
  "engines.apply.confirmFor": "Needs your confirmation: {names}",
  "engines.apply.done": "{count} members changed.",
  "engines.apply.nothing": "Nothing to change: they already have this order.",
  "engines.apply.partial": "{count} changed, {failed} failed: {names}.",
  "engines.mode.groupLabel": "When an engine runs out, for {name}",
  "engines.mode.controlLabel": "{label} for {name}",
  "engines.mode.undoLabel": "Undo the change for {name}",
  "engines.mode.automatic.label": "Switch automatically",
  "engines.mode.automatic.effect":
    "When an engine runs out, the next one answers and you are told which.",
  "engines.mode.askFirst.label": "Ask me first",
  "engines.mode.askFirst.effect":
    "When an engine runs out, you are asked: switch, wait, or name another engine.",
  "engines.leftOut.line": "Not used: {engine}, because {why}.",
  "engines.leftOut.locked": "the installation's file does not allow it",
  "engines.leftOut.disabled": "it is switched off",
  "engines.leftOut.paid_gateway":
    "it is a paid gateway, which FreeDuet does not run yet",
  "engines.leftOut.metered_off": "paid engines are switched off",
  "engines.leftOut.cap_zero": "its spending cap is zero",
  "engines.leftOut.refused_free":
    "it names a model that is not free, so FreeDuet will not use it: choose a free model",
  "engines.leftOut.refused_path":
    "its address is not one FreeDuet supports for this provider, so it will not use it: change the address",
  "engines.leftOut.not_set_up": "it is not set up on this installation",
  "engines.leftOut.other": "it will not run",
  "engines.chain.none": "No engine can answer for this member now.",
  "engines.chain.one": "Tries only {engine}.",
  "engines.chain.many": "Tries {list}.",
  "engines.chain.then": ", then ",
  "engines.pin":
    "Pinned to {engine} by the installation's file: it never switches to another engine.",
  "engines.alone":
    "Only {engine} is set up for this member, so there is nothing to switch to yet. Your choice is kept for when there is.",
  "engines.source.yours": "Your choice. The installation's file says: {mode}.",
  "engines.source.file": "From the installation's file.",
  "engines.block.not_at_the_computer":
    "Change these on the computer FreeDuet runs on.",
  "engines.block.not_paired_with_the_computer":
    "Pair this browser with the computer FreeDuet runs on first: run `bash scripts/open.sh` there and open the link here.",
  "engines.block.agent_too_old": "Update FreeDuet to change this.",
  "engines.block.choices_unreadable":
    "Your choices could not be read, so the installation's settings are in use. Nothing you chose is lost.",
  "engines.saved": "Saved. It applies from the member's next message.",
  "engines.undone":
    "Undone. The previous setting applies from the member's next message.",
  "engines.providers.title": "Add an engine",
  "engines.providers.description":
    "Switch an engine on, paste its key and press Save, then press Test. A change applies from the next message.",
  "engines.providers.pickerLabel": "Provider",
  "engines.providers.blurb.ollama": "Models that run on your own computer.",
  "engines.providers.blurb.llamacpp":
    "A llama.cpp server on your own computer or network.",
  "engines.providers.blurb.lmstudio":
    "The local server of LM Studio on your own computer.",
  "engines.providers.blurb.freellmapi":
    "A router you run yourself that pools free tiers from many providers behind one address.",
  "engines.providers.blurb.groq": "Fast open models, free with daily limits.",
  "engines.providers.blurb.google": "Gemini models, free with limits.",
  "engines.providers.blurb.mistral":
    "Mistral models on the free plan, with limits.",
  "engines.providers.blurb.openrouter":
    "Only models that cost nothing: an id ending in :free, or openrouter/free.",
  "engines.providers.blurb.cloudflare":
    "Open models on Cloudflare, free with a daily allowance. Put your own account in the address.",
  "engines.providers.blurb.cerebras": "Very fast open models.",
  "engines.providers.blurb.anthropic-api": "Claude on pay-as-you-go credits.",
  "engines.providers.tag.local": "Local",
  "engines.providers.tag.router": "Advanced: your own router",
  "engines.providers.tag.free": "Free with limits",
  "engines.providers.tag.trial": "Trial, needs a card",
  "engines.providers.tag.paid": "Paid",
  "engines.providers.cloudWarning":
    "Data sent to this service leaves your computer.",
  "engines.providers.routerWarning":
    "Your messages go to the router, which passes them on to the free providers you enabled inside it. They leave your computer, and those providers may keep them.",
  "engines.providers.routerAdvanced":
    "Advanced option, not a recommended default: the project describes itself as for personal experimentation only. FreeDuet does not install or run it. Your provider keys stay inside it; FreeDuet keeps only the one access token it gives you.",
  "engines.providers.routerAddress":
    "Its own default port, 3001, is FreeDuet's. Run it on another port and write the address with /v1 at the end. On this computer http is fine. Off this computer only your own network is accepted (a LAN address or a .local name), over https. A public host is refused.",
  "engines.providers.address": "Server address",
  "engines.providers.loadList": "Load list",
  "engines.providers.saveSettings": "Save settings",
  "engines.providers.test": "Test",
  "engines.providers.freeModelsNote":
    "Free models change often and may keep what you send.",
  "engines.providers.freeModelsLoading":
    "Loading the free models that can use tools.",
  "engines.providers.freeModelsStale":
    "Could not reach OpenRouter just now. This is the last list that was loaded.",
  "engines.providers.freeModelsFallback":
    "Could not reach OpenRouter just now. Only the free router is offered.",
  "engines.providers.freeRouterLabel":
    "openrouter/free (OpenRouter picks a free model)",
  "engines.providers.keySaved": "Key saved. It is never shown again.",
  "engines.providers.keyPlaceholder": "Paste the key here",
  "engines.providers.notOnKey": "Not on yet. Paste the key and press Save.",
  "engines.providers.notOnSettings":
    "Not on yet. Choose a model and press Save settings.",
  "engines.providers.settingsSaved": "Saved. It applies from the next message.",
  "engines.providers.keyRemoved": "Key removed. The engine is off.",
  "engines.providers.lockedOwnFile":
    "You wrote an engines file of your own, so these cards only show it. Change it there.",
  "engines.providers.users.paid":
    "Off until spending caps exist. FreeDuet will not let a paid engine run before then.",
  "engines.providers.users.trial":
    "Its free tier is a trial that needs a card, so FreeDuet does not offer it as free. It stays off.",
  "engines.providers.users.members":
    "For members: yes, after their Claude login. For the light assistants: yes.",
  "engines.providers.users.notYet":
    "For members: not yet. For the light assistants: yes.",
  "engines.providers.check.ok": "It answered. It works.",
  "engines.providers.check.key_rejected":
    "The key was not accepted. Check it and save it again.",
  "engines.providers.check.model_missing":
    "The server does not know that model. Check the model name.",
  "engines.providers.check.rate_limited":
    "The limit or the credit is used up for now. Try again later.",
  "engines.providers.check.other":
    "Nothing answered, or the answer was not understood.",
  "engines.providers.check.busy":
    "The provider is overloaded right now: try again later, or pick a lighter model.",
  "engines.providers.refusal.paid":
    "This engine costs money. It cannot be switched on here until spending caps exist.",
  "engines.providers.refusal.trial_needs_card":
    "Its free tier is a trial that needs a card, so it is not offered as free. It cannot be switched on here.",
  "engines.providers.refusal.key_first":
    "Save a key first. Nothing was changed.",
  "engines.providers.refusal.address_host":
    "That address is not allowed. A key goes only to the provider's own address, and a local engine only to this computer or your own network. Nothing was changed.",
  "engines.providers.refusal.members_shape":
    "Those members cannot be chosen. Nothing was changed.",
  "engines.providers.refusal.switch_on_first":
    "Switch the engine on before choosing members. Nothing was changed.",
  "engines.providers.refusal.model_first":
    "Choose a model first. Nothing was changed.",
  "engines.providers.refusal.address_first":
    "Write the server address first (for Cloudflare, with your own account in it). Nothing was changed.",
  "engines.providers.refusal.address_shape":
    "That server address is not valid. Nothing was changed.",
  "engines.providers.refusal.address_fixed":
    "This provider's address cannot be changed. Nothing was changed.",
  "engines.providers.refusal.model_shape":
    "That model name is not valid. Nothing was changed.",
  "engines.providers.refusal.model_not_free":
    "Only a free model is accepted here: one that ends in :free, or openrouter/free. Nothing was changed.",
  "engines.providers.refusal.model_not_listed_free":
    "Only a free model is accepted at this provider: kilo-auto/free or an id ending in :free at Kilo Gateway, glm-4.7-flash or glm-4.5-flash at Z.ai. Nothing was changed.",
  "engines.providers.refusal.model_not_flash":
    "Only a Flash model (for example gemini-3.8-flash) has a free tier at Google AI Studio. Nothing was changed.",
  "engines.providers.refusal.key_shape":
    "That does not look like a key. Nothing was saved.",
  "engines.providers.refusal.no_key_needed": "This engine takes no key.",
  "engines.providers.refusal.file_is_yours":
    "You wrote an engines file of your own, so this page leaves it alone. Change it there.",
  "engines.providers.refusal.unknown_provider": "There is no such provider.",
  "engines.providers.refusal.invalid":
    "That change is not accepted. Nothing was changed.",
  "engines.providers.refusal.file_unreadable":
    "The engines file could not be read. Nothing was changed.",
  "engines.providers.refusal.file_not_written":
    "The change could not be saved. Nothing was changed.",
  "engines.providers.refusal.no_audit":
    "This installation cannot record the change, so nothing was changed.",
  "engines.providers.refusal.unreachable":
    "FreeDuet's engine service did not answer. Nothing was changed.",
  "engines.providers.freeNote":
    "\u201cFree\u201d is FreeDuet's label, taken from the provider's terms. Some providers (Google, for one) bill you if billing is switched on for your project.",
  "engines.providers.googleData":
    "On Google’s free tier, Google may use what is sent to improve its products, and people may read it. This does not apply in the EEA, Switzerland and the UK.",
  "engines.providers.liveNote":
    "Live model: a voice model. FreeDuet reads the written transcript of its spoken answer and keeps no audio.",
  "engines.providers.blurb.kilo":
    "Free models from many providers, through Kilo Gateway.",
  "engines.providers.blurb.anonrouter":
    "Private AI models, paid per use with prepaid credits. It costs money, so it cannot be switched on here.",
  "engines.providers.blurb.zai": "Free GLM models from Z.ai.",
  "engines.providers.kiloData":
    "Kilo’s free models may run on providers that log what they receive and use it to improve their services. Members handle mail and personal data: do not choose a member whose work is private.",
  "engines.providers.zaiData":
    "Z.ai’s servers are in China. FreeDuet has not yet checked Z.ai’s data terms.",
  "engines.providers.useFor": "Use for",
  "engines.providers.useForNone":
    "No member uses it yet. The light assistants do. Tick the members who may send their work to this service.",
  "engines.providers.warn.inbox": "Sends your mail to this service.",
  "engines.providers.warn.concierge": "Sends your bookings to this service.",
  "engines.providers.modelsEmpty": "The list is empty. Type the model name.",
  "engines.providers.modelsLoaded": {
    one: "{count} model loaded. Pick one in the box.",
    other: "{count} models loaded. Pick one in the box.",
  },
  "engines.providers.switchOn": "Switch on {name}",
  "engines.providers.changeFailed": "That could not be changed.",
  "engines.providers.keySaveFailed": "The key could not be saved.",
  "engines.providers.listFailed": "The list could not be loaded.",
  "engines.providers.keyRemoveFailed": "The key could not be removed.",
  "engines.providers.saveFailed": "That could not be saved.",
  "engines.providers.testFailed": "The test could not be run.",
  "engines.tokens.title": "Tokens",
  "engines.tokens.description":
    "What each member used on each engine, as the engine itself reported it. Days are counted in UTC.",
  "engines.tokens.fallback": "The token counts could not be loaded.",
  "engines.tokens.empty": "No turn has been counted yet.",
  "engines.tokens.unavailable": "The token counts are not available now.",
  "engines.tokens.problem":
    "The file that keeps the counts could not be read, so some numbers may be missing.",
  "engines.tokens.notReported": "not reported",
  "engines.tokens.col.engine": "Engine",
  "engines.tokens.col.week": "Last 7 days",
  "engines.tokens.allMembers": "All members",
  "engines.tokens.note":
    "Input counts every token the model was given, cached ones included. Each row counts engine attempts: a retry on the same engine counts again. An attempt whose engine reported nothing adds its time and no tokens. Time is measured here, from the start to the end of each attempt.",
  "engines.tokens.savedWeek": "Saved in the last 7 days",
  "engines.tokens.savedNote":
    "Saved means tokens that went through free engines, in the cloud or on your own computer. Your Claude Code subscription is a flat rate and paid engines cost money, so neither counts.",
  "engines.tokens.currencyHelp":
    "Click an amount to switch between euros and dollars.",
  "engines.tokens.reference":
    "At {model} list prices ({input} in, {output} out per million tokens, {date}); {euro} = {rate} ({rateDate}).",
  "engines.tokens.under": "under {amount}",
  "engines.tokens.nothingYet": "nothing yet",
  "engines.tokens.plus": "plus {time}",
  "engines.tokens.toDollars": "{amount}. Show amounts in dollars",
  "engines.tokens.toEuros": "{amount}. Show amounts in euros",
  "engines.tokens.amount": "{amount} tokens",
  "engines.tokens.timeLocal": "{time} on your own GPU",
  "engines.tokens.timeCloud": "{time} on a free cloud engine",
  "engines.tokens.and": " and ",
  "engines.tokens.timeTail": "{parts}, tokens not reported",
  "engines.tokens.cell": "{input}\u00a0in\u00a0·\u00a0{output}\u00a0out",
  "engines.tokens.partial": "{reported} of {total} attempts reported",
  "engines.dur.under": "under 1 min",
  "engines.dur.min": "{minutes} min",
  "engines.dur.hourMin": "{hours} h {minutes} min",
  "engines.usage.bySource": "By source",
  "engines.usage.byMember": "By member",
  "engines.usage.time": "Time",
  "engines.usage.source.person": "You",
  "engines.usage.source.routine": "Routines",
  "engines.usage.source.handoff": "Between members",
  "engines.usage.source.other": "Other",
  "engines.usage.source.unknown": "Earlier (not recorded)",
  "engines.usage.title": "Where the last 7 days went",
  "engines.usage.note":
    "Shares are of the tokens the engines reported (input plus output), or of the time when Time is chosen; attempts that reported no tokens add time only. \u201cYou\u201d is your own messages, \u201cRoutines\u201d is routines and check-ins, \u201cBetween members\u201d is hand-offs, and \u201cOther\u201d is anything else, such as a deployment's own runs.",
  "engines.usage.nothing": "Nothing was counted in the last 7 days.",
  "engines.usage.chartsFailed":
    "The usage charts could not be drawn. The table below is not affected.",
  "engines.usage.restMembers": "Other members",
  "engines.usage.limitTitle": "Plan limits",
  "engines.usage.limitNone": "No engine is held back by a limit right now.",
  "engines.usage.limitNote":
    "A percentage of your plan's weekly limit is not shown: the subscription does not report it to FreeDuet. An engine says so only when it has reached a limit, with the time it is expected back.",
  "engines.usage.limitFive": "Last 5 hours: {percent}, resets at {time}",
  "engines.usage.limitFiveNoTime": "Last 5 hours: {percent}",
  "engines.usage.limitWeek": "Week: {percent}, resets at {time}",
  "engines.usage.limitWeekNoTime": "Week: {percent}",
  "engines.usage.limitSeen": "read at {time}",
  "engines.usage.limitOk": "within the limits",
  "engines.usage.limitWarn": "close to the limit",
  "engines.usage.limitHit": "limit reached until {time}",
  "engines.usage.limitHitNow": "limit reached",
  "engines.usage.range": "{from} to {to}, UTC days",
  "engines.usage.splitBy": "Split by",
  "engines.usage.measure": "Measure",
  "engines.usage.perDay": "{title}: {metric} per day",
  "engines.usage.perDayUtc": "{title}: {metric} per day, UTC",
  "engines.usage.day": "Day",
  // connections-begin
  "connections.connect": "Connect",
  "connections.reconnect": "Reconnect",
  "connections.connected": "Connected",
  "connections.teamAccount": "Team account",
  "connections.disconnect": "Disconnect",
  "connections.disconnecting": "Disconnecting…",
  "connections.startFailed":
    "Couldn't start connecting, so nothing was connected. Try again, or ask an admin if it keeps happening.",
  "connections.list.auth.no-broker":
    "Connecting apps isn't set up yet, so nothing was recorded. Ask an admin to set it up.",
  "connections.list.auth.not-supported":
    "Apps here connect once, with Connect on the app's page. They aren't authorized one action at a time.",
  "connections.list.auth.missing-handle":
    "That link doesn't say which authorization it finishes, so nothing was done. Start again from the app's page.",
  "connections.list.auth.no-attempt":
    "There's no authorization in progress for you to finish. It may have expired, or started in another session. Start again from the app's page.",
  "connections.list.auth.vendor-unavailable":
    "The app didn't answer when {product} tried to finish that authorization, so nothing was recorded. Try the link again in a moment.",
  "connections.list.auth.not-your-authorization":
    "That link doesn't match the authorization you have in progress, so nothing was recorded. Finish it in the tab you started it in, or start again from the app's page.",
  "connections.list.auth.not-finished":
    "That authorization hasn't finished yet, so nothing was recorded. Finish it at the app, then open the link again.",
  "connections.list.auth.authorization-failed":
    "The app didn't complete that authorization, so nothing was recorded. Start again from the app's page.",
  "connections.list.auth.context-changed":
    "That app's account changed while the authorization was open, so nothing was recorded. Access given to the old account was removed. Start again from the app's page.",
  "connections.list.auth.not-permitted":
    "You can't connect that app's account anymore, so nothing was recorded. Your access or the app's setup changed while the authorization was open. Ask an admin if you expected to finish it.",
  "connections.list.auth.cancelled":
    "That authorization was cancelled while it was being finished, so nothing was recorded. The access it gave was removed.",
  "connections.list.auth.cancelled-left-live":
    "That authorization was cancelled while it was being finished, so nothing was recorded. The access it gave couldn't be removed, so the app may still allow the action you cancelled. To remove it, disconnect the app from its page, then connect again and authorize only what you want.",
  "connections.list.auth.not-recorded":
    "Couldn't record that authorization, so nothing was saved. Start again from the app's page, or ask an admin if it keeps happening.",
  "connections.list.description":
    "The apps and accounts your members use as you. Open one to connect it or change it.",
  "connections.list.connectFailed":
    "Couldn't connect that account. Nothing was saved. Try again.",
  "connections.list.title": "Your connections",
  "connections.list.loading": "Loading connections…",
  "connections.list.loadError":
    "Couldn't load your connections. Reload the page, or ask an admin if it keeps happening.",
  "connections.list.empty":
    "Nothing to connect yet. Apps show up here once an admin turns them on.",
  "connections.list.count": "{inUse} in use · {total} in all",
  "connections.list.search": "Search connections",
  "connections.list.noMatch": "Nothing matches “{query}”.",
  "connections.list.linksError":
    "Couldn't load GitHub and Slack, so they aren't listed. Reload the page.",
  "connections.list.connectNamed": "Connect {title}",
  "connections.list.reconnectNamed": "Reconnect {title}",
  "connections.app.landed": "You just authorized {action}.",
  "connections.app.pendingTitle": "Account",
  "connections.app.loadError":
    "Couldn't load this connection. Reload the page, or ask an admin if it keeps happening.",
  "connections.app.appLoadError":
    "Couldn't load this app. Reload the page, or ask an admin if it keeps happening.",
  "connections.app.notSetUp":
    "{title} isn't set up yet. An admin has to turn it on before anyone can connect it.",
  "connections.app.sharedDesc":
    "Shared by your organisation. Members act as the team account.",
  "connections.app.brokeredDesc":
    "Members use this as you, and see only what you can see.",
  "connections.app.reassurance": "No member can use this as you.",
  "connections.app.tripPerAction": "Authorize the actions you want below.",
  "connections.app.tripConnect":
    "Connecting takes you to {title} to approve access.",
  "connections.app.connectedDesc":
    "Members you allow use your {title} as you. Disconnecting removes their access everywhere.",
  "connections.app.notYours": "You don't connect this app yourself.",
  "connections.app.oneShared":
    "Members use one shared account for this app, the same for everybody.",
  "connections.app.noApp": "{product} has no app by that name.",
  "connections.app.yourAccount": "Your account",
  "connections.app.notAvailable":
    "Not available yet. An admin has to turn this on first.",
  "connections.app.connectedAsYou":
    "Members you allow use this as you, and see only what you can see.",
  "connections.app.notConnected":
    "No member can use this as you. Connecting takes you to {vendor} to approve access.",
  "connections.app.disconnectedDone":
    "Disconnected. {product} can't use your {vendor} account any more.",
  "connections.app.disconnectedUnconfirmed":
    "Disconnected here. {vendor} didn't confirm it, so also remove {product} in your {vendor} account's third-party access settings.",
  "connections.app.accessDesc":
    "What you allowed, as {vendor} recorded it. This can be less than {product} asked for.",
  "connections.app.access": "Access",
  "connections.app.allowed": "Allowed",
  "connections.app.vendorDidntSay": "{vendor} didn't say.",
  "connections.identity.toolsDesc":
    "Lets your members read and change your repositories as you. You connect this separately from your account above.",
  "connections.identity.tools": "Tools",
  "connections.identity.githubTools": "GitHub tools",
  "connections.identity.notConnected": "Not connected",
  "connections.mail.neverRun": "Has not run yet.",
  "connections.mail.lastRun": {
    one: "Last run {when}: {count} message. {total} in all.",
    other: "Last run {when}: {count} messages. {total} in all.",
  },
  "connections.mail.on": "On. {activity}",
  "connections.mail.off": "Off",
  "connections.mail.switchOff": "Switch off",
  "connections.mail.switchOn": "Switch on",
  "connections.mail.delete": "Delete",
  "connections.mail.lastProblem": "Last problem: {error}",
  "connections.mail.description":
    "Standing rules you asked for in chat. Your members keep and apply them to new mail every few minutes; they are not Gmail filters. Deleting a rule does not undo what it already did.",
  "connections.mail.title": "Mail rules",
  "connections.mail.search": "Search mail rules",
  "connections.mail.statusLabel": "Rule status",
  "connections.mail.allStatuses": "All statuses",
  "connections.mail.optActive": "Active",
  "connections.mail.optPaused": "Paused",
  "connections.mail.active": "Active",
  "connections.mail.paused": "Paused",
  "connections.mail.noMatch": "No rules match these filters.",
  "connections.mail.paging": {
    one: "{from}–{to} of {count} rule",
    other: "{from}–{to} of {count} rules",
  },
  "connections.mail.previous": "Previous",
  "connections.mail.next": "Next",
  "connections.secret.aMember": "A member",
  "connections.secret.doneMemberCal":
    "Connected. {name} can now read your mail and calendar as you.",
  "connections.secret.doneMember":
    "Connected. {name} can now read your mail as you.",
  "connections.secret.doneBotsCal":
    "Connected. Members you allow can now read your mail and calendar as you.",
  "connections.secret.doneBots":
    "Connected. Members you allow can now read your mail as you.",
  "connections.secret.notAvailable":
    "Not available yet. An admin has to turn this on first.",
  "connections.secret.statusError":
    "Couldn't load whether you've connected this. Reload the page, or ask an admin if it keeps happening.",
  "connections.secret.yourAccount": "Your account",
  "connections.secret.connectedCal":
    "Connected as {address}. Your calendar is connected too. Members you allow use this as you.",
  "connections.secret.connectedNoCal":
    "Connected as {address}. No calendar is connected. Members you allow use this as you.",
  "connections.secret.notConnected":
    "No member can use this as you. Paste an app password below to connect your Gmail.",
  "connections.secret.useDifferent": "Use a different app password",
  "connections.secret.disconnected":
    "Disconnected. {product} can't read your mail or calendar any more. To be sure the app password stops working, delete it at {url} too.",
  "connections.secret.formDesc":
    "Two steps at Google, then paste what they give you. Nothing is saved unless Gmail accepts it.",
  "connections.secret.connectTitle": "Connect",
  "connections.secret.memberWillUse": "{name} will use this mailbox.",
  "connections.secret.step1Lead":
    "Turn on 2-Step Verification for your Google account, then make an app password at",
  "connections.secret.step1Tail":
    ". Name it {product} and copy the sixteen letters.",
  "connections.secret.step2Lead":
    "To let your members see your calendar too: in Google Calendar, open Settings, choose your calendar, and copy its",
  "connections.secret.step2Link": "Secret address in iCal format",
  "connections.secret.step2Tail": ". This one is optional.",
  "connections.secret.address": "Your Gmail address",
  "connections.secret.password": "App password",
  "connections.secret.passwordHint":
    "The sixteen letters from Google, with or without the spaces. Not your usual password.",
  "connections.secret.calendar": "Calendar secret address (optional)",
  "connections.secret.calendarHint":
    "Anyone with this address can read your calendar, so it is kept as carefully as the password.",
  "connections.secret.checking": "Checking with Gmail…",
  "connections.secret.canDoTitle": "What this lets your members do",
  "connections.secret.canDoDesc":
    "An app password opens your whole mailbox, so it is worth knowing what this does.",
  "connections.secret.canDo":
    "Your members can search and read your mail and look at your calendar. They cannot delete, move or label anything. A reply goes out only after you approve it, and only to people already on the message. You can disconnect at any time, and you can delete the app password at Google whenever you like.",
  "connections.mode.goesShared": "The shared account will be disconnected.",
  "connections.mode.goesNoShared": "No shared account is connected.",
  "connections.mode.goesPersonal": {
    one: "{count} personal account will be disconnected.",
    other: "{count} personal accounts will be disconnected.",
  },
  "connections.mode.makeShared": "Make {title} shared",
  "connections.mode.makePersonal": "Make {title} personal",
  "connections.mode.titleShared": "Share one {title} account?",
  "connections.mode.titlePersonal": "Give everyone their own {title} account?",
  "connections.mode.checking": "Checking what this would change…",
  "connections.mode.everyone":
    "Everyone using a member with this app will act as this one account.",
  "connections.cancel": "Cancel",
  "connections.dir.description":
    "{name}'s app directory. Add an app to make its tools available to members. Each person still connects their own account before it reads anything.",
  "connections.dir.appsTitle": "Apps",
  "connections.dir.appsDesc":
    "Search by name. Nobody here has reviewed these apps.",
  "connections.dir.searchAria": "Search {name} apps",
  "connections.dir.searchPlaceholder": "Search by app name",
  "connections.dir.noMatch": 'No {name} app matches "{query}".',
  "connections.dir.none": "{name} returned no apps.",
  "connections.dir.actions": {
    one: "{count} action",
    other: "{count} actions",
  },
  "connections.dir.added": "Added",
  "connections.dir.adding": "Adding…",
  "connections.dir.add": "Add",
  "connections.grants.consentFailed":
    "{product} answered without a consent link, so nothing was authorized. Try again, or ask an admin if it keeps happening.",
  "connections.grants.title": "Actions",
  "connections.grants.readError":
    "Couldn't read what this account allows right now.",
  "connections.grants.retry": "Retry",
  "connections.grants.description":
    "Grouped by the permission each action asks for. This matches what the consent screen shows.",
  "connections.grants.search": "Search actions",
  "connections.grants.wholeApp": "Everything in this app, approved together",
  "connections.grants.noPermission": "Asks for no permission of its own",
  "connections.grants.needs": "Needs {scopes}",
  "connections.grants.authorize": "Authorize",
  "connections.grants.hidden": {
    one: "{count} more action not yet authorized. Search to find it.",
    other: "{count} more actions not yet authorized. Search to find one.",
  },
  "connections.grants.noMatch": "No action matches that search.",
  "connections.grants.before": "Before you authorize {action}",
  "connections.grants.continue": "Continue to consent",
  "connections.grants.notRequired": "Needs no authorization.",
  "connections.grants.authorized": "Authorized.",
  "connections.grants.notYet": "Not authorized yet.",
  "connections.grants.notYetAdmin":
    "Not authorized yet. An admin can authorize it.",
  "connections.grants.missing":
    "Missing {missing}. An admin has to set it. Authorizing can't fix it.",
  "connections.grants.missingSetting":
    "A setting is missing. An admin has to set it. Authorizing can't fix it.",
  "connections.grants.unknown": "Couldn't read this one right now. {reason}",
  "connections.row.connectKey":
    "This app connects with a key, not a sign-in page, so nothing was connected. Reload the page and press Connect again.",
  "connections.row.noAuth":
    "{title} doesn't need an account. Members that have it can use it as it is.",
  "connections.row.verified": "Connected with your key. Last checked {date}.",
  "connections.row.failedCheck":
    "Your key didn't pass a check with {title}. That may be the key, or {title} itself. Your account is still connected. Press Re-check to try again, or disconnect and connect with a new key.",
  "connections.row.noSafeCheck":
    "Connected with your key. It hasn't been checked with {title}. At the time, {title} had no safe way to check a key. That's about the app, not your key.",
  "connections.row.unchecked":
    "Connected with your key. It hasn't been checked with {title}.",
  "connections.row.keyStillWorks":
    "Disconnected. Your key still works at {title}. Change it there to stop all access.",
  "connections.row.asksForKey":
    "{title} connects with a key you already have. Connect asks for it.",
  "connections.row.signedIn": "Signed in with {title}. {description}",
  "connections.row.yourAccount": "Your account",
  "connections.row.keyMissing": "Key missing",
  "connections.row.recheck": "Re-check",
  "connections.row.rechecking": "Checking…",
  "connections.row.perAction": "Approved per action",
  "connections.row.connectYour": "Connect your account",
  "connections.row.checkingNeeds": "Checking what the app needs…",
  "connections.row.noNeeds":
    "Couldn't find out what this app needs. Close this and try again.",
  // connections-end
  // computer-begin
  "computer.tool.readPage": "Read the page",
  "computer.tool.readPageCount": {
    one: "{count} thing it can act on",
    other: "{count} things it can act on",
  },
  "computer.tool.filledIn": "Filled in",
  "computer.tool.choseIn": "Chose in",
  "computer.tool.clicked": "Clicked",
  "computer.tool.pressed": "Pressed",
  "computer.tool.listedFiles": "Listed files",
  "computer.tool.itemsInWorkspace": {
    one: "{count} item in the workspace",
    other: "{count} items in the workspace",
  },
  "computer.tool.nothingSaved": "nothing saved yet",
  "computer.tool.readFile": "Read file",
  "computer.tool.ranCommand": "Ran a command",
  "computer.tool.addedToFile": "Added to file",
  "computer.tool.savedFile": "Saved file",
  "computer.tool.scrolled": "Scrolled",
  "computer.signIn.waiting": "Waiting for you to sign in",
  "computer.signIn.signedIn": "Signed in",
  "computer.signIn.failed": "Sign-in did not complete",
  "computer.signIn.open": "Open private sign-in",
  "computer.signIn.dialogTitle": "Sign in to {site}",
  "computer.signIn.dialogBody":
    "Goes to your member's browser, not into this conversation.",
  "computer.output.truncated":
    "The output was too long. This is the end of it.",
  "computer.output.nothing": "It printed nothing.",
  "computer.output.timedOut": "It ran too long and was stopped.",
  "computer.output.exitCode": "Exit code {code}.",
  "computer.activity.ran": "Ran",
  "computer.activity.read": "Read",
  "computer.activity.saved": "Saved",
  "computer.activity.listed": "Listed",
  "computer.activity.workspace": "the workspace",
  "computer.activity.refused": "A boundary refused it.",
  "computer.activity.empty":
    "Nothing yet. Commands the member runs and files it reads appear here.",
  "computer.control.handBack": "Hand back",
  "computer.control.take": "Take control",
  "computer.control.finishing": "Finishing the current action…",
  "computer.control.close": "Close Computer",
  "computer.control.open": "Open Computer",
  "computer.panel.sidebar": "Computer sidebar",
  "computer.live.cantShow": "Couldn't show the screen.",
  "computer.live.drivingLabel":
    "The member's screen. You have control. Click and type here.",
  "computer.live.label": "The member's screen, live",
  "computer.view.aPage": "A page",
  "computer.view.openedDuring":
    "Opened during this turn. The screen has moved on since.",
  "computer.view.noPage": "This turn did not open a page.",
  "computer.view.cantShow": "Can't show the screen right now",
  "computer.view.cantShowHelp":
    "The member may still be working. If this keeps happening, ask an admin to check its Computer.",
  "computer.view.blank": "The member hasn't opened a page yet.",
  "computer.view.waiting": "Waiting for the member's screen…",
  "computer.view.unavailable": "The screen isn't available right now.",
  "computer.view.alt": "What the member is looking at",
  "computer.view.open": "Open the member's screen full size",
  "computer.view.youHaveControl": "You have control",
  "computer.view.botNeedsYou": "The member needs you.",
  "computer.view.cancelRequest": "Cancel request",
  "computer.view.finishingBot":
    "Finishing the member's current action before giving you control…",
  "computer.view.recovery":
    "The Computer stopped while you had control. Take control to check the page, then hand it back to the member.",
  "computer.view.interrupted":
    "The Computer stopped before anyone took control. The member will ask again if it still needs you.",
  "computer.view.secretNeedsHost": "{host} needs {what}",
  "computer.view.secretNeedsPage": "The page needs {what}",
  "computer.view.secretType": "Type it here and it goes into the page.",
  "computer.view.secretPlaceholder": "Never shown to the member",
  "computer.view.secretGoesHost":
    "Goes straight to {host}. {product} never sees it.",
  "computer.view.secretGoesPage":
    "Goes straight to the page. {product} never sees it.",
  "computer.view.sending": "Sending…",
  "computer.view.send": "Send to the page",
  "computer.view.checking": "Checking who has control…",
  "computer.view.drivingOpen":
    "You have control. Open the screen to click and type.",
  "computer.view.botHas": "The member has control.",
  "computer.view.dialog": "The member's screen",
  "computer.view.close": "Close the member's screen",
  "computer.view.turnAlt": "What this turn had open",
  "computer.view.finishingYou":
    "Finishing the current action before giving you control…",
  "computer.view.drivingClick": "You have control. Click and type on the page.",
  "computer.handoff.noCall":
    "The handoff's tool call is not in this conversation.",
  "computer.handoff.answered": "This tool call is already answered.",
  "computer.handoff.running": "This task is already running.",
  "computer.handoff.unreachable":
    "The computer could not be reached. Retry to resume.",
  "computer.handoff.couldntResume": "Couldn't resume the task.",
  "computer.handoff.waiting": "Waiting for this browser handoff to finish.",
  "computer.handoff.paused": "A browser task is paused in this conversation.",
  "computer.handoff.stopWaiting": "Stop waiting",
  "computer.handoff.resume": "Resume task",
  "computer.demo.everyWeekday": "Every weekday at 09:00",
  "computer.demo.everyDay": "Every day at 09:00",
  "computer.demo.everyMonday": "Every Monday at 09:00",
  "computer.demo.everyHour": "Every hour",
  "computer.demo.scheduled": "Scheduled. /{slug} next runs {when}.",
  "computer.demo.seeRoutines": "See routines",
  "computer.demo.when": "When it runs ({timezone})",
  "computer.demo.custom": "Custom cron expression",
  "computer.demo.cron": "Cron (minute hour day month weekday)",
  "computer.demo.reportIn": "Report in",
  "computer.demo.onlyConversation": "This member's only conversation",
  "computer.demo.inputs": "Inputs for each run (optional)",
  "computer.demo.title": "Teach a browser workflow",
  "computer.demo.intro":
    "Take control, record the steps, then review the skill it drafts. Typed values and images aren't recorded. Recording stops after ten minutes.",
  "computer.demo.recording": {
    one: "Recording {title} · {count} step",
    other: "Recording {title} · {count} steps",
  },
  "computer.demo.left": "{time} left",
  "computer.demo.limitReached": "Time limit reached. Stopping…",
  "computer.demo.stop": "Stop recording",
  "computer.demo.name": "Workflow name",
  "computer.demo.namePlaceholder": "Find an invoice",
  "computer.demo.record": "Record your steps",
  "computer.demo.takeControl":
    "Take control of the browser to start recording.",
  "computer.demo.entry": {
    one: "{title} · {count} step",
    other: "{title} · {count} steps",
  },
  "computer.demo.stoppedAtLimit": "stopped at the ten-minute limit",
  "computer.demo.edit": "Edit /{slug}",
  "computer.demo.runSchedule": "Run on a schedule",
  "computer.demo.reviewDraft": "Review skill draft",
  "computer.demo.reviewTitle": "Review and edit the skill",
  "computer.demo.reviewHelp":
    "Rename the inputs and say what the result should be.",
  "computer.demo.saveUse": "Save and use with this member",
  "computer.demo.couldntSave": "Couldn't save the skill.",
  "computer.demo.ready":
    "/{slug} is ready on this member. Type it in the conversation with your inputs, or choose Run on a schedule to make it a routine.",
  // computer-end
  // onboarding-begin (D181 stage 2o)
  "onboarding.welcome": "Welcome to {product}",
  "onboarding.welcomeLabel":
    "A message box where you hand off tasks to your members",
  "onboarding.welcomeHandOff": "Hand off tasks to your team of members",
  "onboarding.computerTitle": "Each member has its own computer",
  "onboarding.rosterTitle": "Pick a member or make your own",
  "onboarding.rosterLabel": "Member roster: {list}, and one of your own",
  "onboarding.rosterExample": "example",
  "onboarding.rosterAvailable": "available",
  "onboarding.exampleTag": "Example",
  "onboarding.ownBot": "Your own member",
  "onboarding.localTitle": "Where your data lives",
  "onboarding.localKeptIntelligence":
    "Conversations and memory are kept in CopilotKit Intelligence, in CopilotKit's cloud unless you host it yourself.",
  "onboarding.localKeptDatabase":
    "Conversations and memory stay in that same database. Nothing is sent to a hosted memory service.",
  "onboarding.localBody":
    "Your members and settings stay in this install's database. {kept} What you ask goes to your AI model.",
  "onboarding.telemetryOff":
    "CopilotKit gets no usage events from this install, because telemetry is switched off here.",
  "onboarding.telemetryOn":
    "CopilotKit also receives usage events. Set DO_NOT_TRACK=1 to turn them off.",
  "onboarding.agentsTitle": "Bring the agents you already have",
  "onboarding.agentsBody":
    "Any AG-UI agent can join as a member. Add one from Members, then New member.",
  "onboarding.frameworksLabel": "Frameworks that work as members: {list}",
  "onboarding.moreOpenBot": "The self-hosted assistant {product} is built on.",
  "onboarding.moreOpenMuse":
    "A personal agent with its own browser and files, on iOS, Android and web.",
  "onboarding.moreOpenDots": "Always-on coworkers for text, calls and Slack.",
  "onboarding.orgTitle": "Deploy it for your organization",
  "onboarding.orgBody":
    "Run one container image, or a Helm chart for EKS, GKE or AKS. Your people sign in with Google, Microsoft or Okta. Enterprise deployments are available now in early access.",
  "onboarding.earlyAccess": "Get early access",
  "onboarding.moreFrom": "More from CopilotKit",
  "onboarding.setupTitle": "Check your setup",
  "onboarding.setupBody": "See what's ready and what needs setting up.",
  "onboarding.continue": "Continue",
  "onboarding.notNow": "Not now",
  "onboarding.gmailFailed":
    "Couldn't connect your Gmail and Calendar. Try again.",
  "onboarding.start": "Start using {product}",
  "onboarding.checklist.noStart": "Couldn't start connecting. Try again.",
  "onboarding.checklist.checking": "Checking…",
  "onboarding.checklist.checkAgain": "Check again",
  "onboarding.checklist.recheckFailed": "Couldn't check again. Try again.",
  "onboarding.checklist.readFailed":
    "Couldn't check your setup. Check again, or carry on and look later in Settings.",
  "onboarding.checklist.aria": "Setup",
  "onboarding.checklist.unchecked": {
    one: "1 thing isn't checked yet.",
    other: "{count} things aren't checked yet.",
  },
  "onboarding.checklist.allSet": "Everything is set up.",
  "onboarding.checklist.gaps": {
    one: "1 thing needs setup",
    other: "{count} things need setup",
  },
  "onboarding.checklist.required": {
    one: "1 is required",
    other: "{count} are required",
  },
  "onboarding.checklist.gapsRequired": "{gaps}, and {required}.",
  "onboarding.checklist.optional": {
    one: "{gaps}. {product} works without it.",
    other: "{gaps}. {product} works without them.",
  },
  "onboarding.checklist.notifTitle": "Notifications",
  "onboarding.checklist.notifBrowser":
    "{product} tells you in this browser when it needs your input.",
  "onboarding.checklist.notifPhone":
    "{product} tells you on your phone when it needs your input.",
  "onboarding.checklist.notifBlocked":
    "Blocked for this site. Allow notifications in your browser's site settings.",
  "onboarding.checklist.notifUnsupported":
    "This browser can't show notifications.",
  "onboarding.checklist.notifWithout":
    "Without them, you see what needs you only when you look.",
  "onboarding.checklist.requiredTag": "Required",
  "onboarding.checklist.ready": "Ready",
  "onboarding.checklist.notChecked": "Not checked",
  "onboarding.checklist.needsSetup": "Needs setup",
  "onboarding.checklist.guide": "Setup guide",
  "onboarding.checklist.later": "You can connect it later in Connections.",
  "onboarding.checklist.connecting": "Connecting…",
  "onboarding.checklist.connect": "Connect",
  "onboarding.checklist.turnOn": "Turn on",
  "onboarding.checklist.openPage": "Open {link}.",
  "onboarding.checklist.setNames": "Set {names}, then restart {product}.",
  "onboarding.checklist.orAdd": "Or add one in {link}.",
  "onboarding.checklist.and": " and ",
  "newbot.title": "New member",
  "newbot.addressMissing": "Enter your agent's address.",
  "newbot.cancel": "Cancel",
  "newbot.back": "Back",
  "newbot.checking": "Checking…",
  "newbot.creating": "Creating…",
  "newbot.create": "Create",
  "newbot.continue": "Continue",
  "newbot.ready": "{name} is ready",
  "newbot.takingYou": "Taking you to it…",
  "newbot.private": "Private",
  "newbot.privateLine": "Only you can see it and talk to it.",
  "newbot.public": "Public",
  "newbot.publicLine": "Everyone in your {product} can find and use it.",
  "newbot.name": "Name",
  "newbot.namePlaceholder": "Expense Review",
  "newbot.titleLabel": "Title",
  "newbot.optional": "Optional",
  "newbot.titlePlaceholder": "Finance Operations",
  "newbot.titleHelp": "A few words shown under its name.",
  "newbot.instructions": "Instructions",
  "newbot.role": "Role",
  "newbot.instructionsPlaceholder":
    "Review receipts, categorize expenses, and prepare reimbursement reports.",
  "newbot.instructionsHelpHere":
    "How it should work. Leave it blank and it helps with anything.",
  "newbot.instructionsHelpOther": "Added to your agent's own instructions.",
  "newbot.whoCanSee": "Who can see it",
  "newbot.whereRun": "Where will your member run?",
  "newbot.runHere": "Run it here",
  "newbot.runHereLine":
    "{product} runs it for you. Nothing to set up, and it can start right away.",
  "newbot.runHereOff": "Not available yet. An admin has to turn this on first.",
  "newbot.orConnect": "or connect one you run",
  "newbot.whereReached": "Where can it be reached?",
  "newbot.address": "Agent address",
  "newbot.addressHelp":
    "Any agent that speaks AG-UI works. {product} connects to it, so it has to be reachable from {product}'s server.",
  "newbot.key": "Key",
  "newbot.keyHelp":
    "Sent as an {header} header with every request, and stored encrypted.",
  "make.kind.design-system": "Design System",
  "make.plain.design-system": "design system",
  "make.starter.design-system": "Make a design system for …",
  "make.kind.design": "Design",
  "make.plain.design": "design",
  "make.starter.design": "Make a design for …",
  "make.kind.dashboard": "Dashboard",
  "make.plain.dashboard": "dashboard",
  "make.starter.dashboard": "Make a dashboard of …",
  "make.kind.slides": "Slides",
  "make.plain.slides": "slides",
  "make.starter.slides": "Make a deck about …",
  "make.kind.doc": "Docs",
  "make.plain.doc": "docs",
  "make.starter.doc": "Write a doc about …",
  "make.kind.page": "Web page",
  "make.plain.page": "web page",
  "make.starter.page": "Make a web page about …",
  "make.all": "All",
  "make.byName": "What {name} made for you.",
  "make.byBots": "What your members made for you.",
  "make.savedUpNext": "Saved for Up next on Tasks.",
  "make.loadError": "Couldn't load what was made. Reload the page.",
  "make.empty": "Nothing made yet.",
  "make.emptyHelp":
    "Tap + to choose what to make. What {name} makes shows up here.",
  "make.yourBot": "your member",
  "make.noneOfKind": "No {kind} yet. Tap + to make one.",
  "make.listAria": "Made for you",
  "make.question": "What should {name} make?",
  "make.show": "Show",
  "make.making": "Making your {kind}",
  "make.starting": "Starting…",
  "make.close": "Close",
  "make.whatToMake": "What to make",
  "make.makeKind": "Make a {kind}",
  "make.something": "Make something",
  "upnext.yourBot": "Your member",
  "upnext.cancel": "Cancel",
  "upnext.cancelNamed": "Cancel {title}",
  "upnext.aria": "Up next",
  "upnext.comingUp": "Coming up",
  "upnext.loadError": "Couldn't load Up next. Reload the page.",
  "upnext.noMatch": "Nothing matches “{query}”.",
  "upnext.started": "Started. {name} is on it.",
  "upnext.activityError":
    "Couldn't load what {name} has lined up. Reload the page.",
  "upnext.fromApp": "From {app}",
  "upnext.aConnectedApp": "a connected app",
  "upnext.youAsked": "You asked",
  "upnext.hideNamed": "Hide {title}",
  "upnext.startNamed": "Start {title}",
  "upnext.hide": "Hide",
  "upnext.start": "Start",
  "upnext.conversationsError":
    "Couldn't load your conversations. Reload the page.",
  "upnext.plateTitle": "What can I take off your plate?",
  "upnext.plateBody":
    "I'll look through your mail and calendar for things I can handle.",
  "upnext.checks": "What it checks",
  "upnext.looking": "Looking…",
  "upnext.showMe": "Show me",
  "upnext.nothingNew": "Nothing new right now. I'll keep checking.",
  "upnext.checkFailed": "Couldn't check just now. Try again.",
  "upnext.slow": "This is taking a while. New tasks show up here.",
  "upnext.suggestTitle": "Let {name} suggest tasks",
  "upnext.suggestBody":
    "It checks your connected apps every hour and writes to you when something needs you. It can only read.",
  "upnext.turnOn": "Turn on",
  "memory.err.load": "Could not load memory",
  "memory.err.sources": "Could not load memory sources",
  "memory.err.actions": "Could not load connected app actions",
  "memory.err.create": "Could not remember this fact",
  "memory.err.update": "Could not update memory",
  "memory.err.delete": "Could not forget this memory",
  "memory.err.addSource": "Could not add this source",
  "memory.err.changeSource": "Could not change this source",
  "memory.fact.button": "Remember a fact",
  "memory.fact.help": "All your members will know it.",
  "memory.fact.label": "Something you want your members to know",
  "memory.fact.placeholder": "I prefer meetings in the morning.",
  "memory.fact.cancel": "Cancel",
  "memory.fact.remember": "Remember",
  "memory.list.title": "Your memories",
  "memory.list.yourBot": "your member",
  "memory.list.empty": "No memories yet. Add one with Remember a fact.",
  "memory.list.inIntelligence": "Kept in Intelligence",
  "memory.list.off": "Turned off",
  "memory.list.formedBy": "Formed by {name}",
  "memory.list.formedByReview": "Formed by {name} · needs review",
  "memory.list.importedReview": "Imported · needs review",
  "memory.list.reviewed": "Reviewed",
  "memory.list.fromSource": "From {source}",
  "memory.list.aConversation": "a conversation",
  "memory.list.readAt": ", read {when}",
  "memory.list.openRecord": "Open record",
  "memory.list.edit": "Edit",
  "memory.list.confirm": "Confirm",
  "memory.list.forget": "Forget",
  "memory.list.useAria": "Use this memory: {text}",
  "memory.list.editTitle": "Edit memory",
  "memory.list.memory": "Memory",
  "memory.list.save": "Save",
  "routines.day.today": "Today",
  "routines.day.tomorrow": "Tomorrow",
  "routines.untitled": "Routine",
  "routines.blk.done": "done",
  "routines.blk.failed": "failed",
  "routines.blk.running": "running now",
  "routines.blk.pending": "due, not yet recorded",
  "routines.blk.missed": "missed",
  "routines.blk.summary":
    "{count} runs on {day}, about every {minutes} minutes",
  "routines.blk.doneOf": "{done} of {count} done",
  "routines.nextRun": "Next run: {when} ({zone}).",
  "routines.nextRunHere": "{line} In your time zone ({zone}) that is {when}.",
  "routines.err.runs": "This routine's runs could not be loaded.",
  "routines.err.list": "Your routines could not be loaded.",
  "routines.err.change": "That routine could not be changed.",
  "routines.err.start": "That routine could not be started.",
  "routines.err.calendar": "Your upcoming runs could not be loaded.",
  "routines.err.history": "The run history could not be loaded.",
  "proactive.err.settings": "Could not load background research",
  "proactive.err.suggestions": "Could not load suggestions",
  "proactive.err.suggestion": "Could not load this suggestion",
  "proactive.err.turnOn": "Could not turn on background research",
  "proactive.err.change": "Could not change background research",
  "proactive.err.run": "Could not start background research",
  "proactive.err.remove": "Could not remove background research",
  "proactive.err.start": "Could not start this suggestion",
  "proactive.err.dismiss": "Could not dismiss this suggestion",
  "demo.err.load": "Could not load demonstrations",
  "demo.err.start": "Could not start recording",
  "demo.err.stop": "Could not stop recording",
  "demo.err.draft": "Could not draft a skill",
  "demo.err.publish":
    "The skill was saved, but its demonstration could not be linked",
  "demo.err.delete": "Could not delete the demonstration",
  "demo.err.schedule": "Could not schedule this skill",
  "resp.err.load": "Could not load responsibilities",
  "resp.err.runs": "Could not load responsibility runs",
  "resp.err.github": "Could not load GitHub event sources",
  "resp.err.create": "Could not create responsibility",
  "resp.err.update": "Could not update responsibility",
  "resp.err.change": "Could not change responsibility",
  "resp.err.connectGithub": "Could not connect GitHub events",
  "resp.err.disconnectGithub": "Could not disconnect GitHub events",
  "resp.err.triggers": "Could not load triggers",
  "resp.err.addTrigger": "Could not add the trigger",
  "resp.err.secretChange": "Could not change the trigger secret",
  "resp.err.secretRead": "Could not read the trigger secret",
  "resp.err.removeTrigger": "Could not remove the trigger",
  "resp.err.changeTrigger": "Could not change the trigger",
  "claude.notConnected.title": "Claude is not connected yet",
  "claude.notConnected.body":
    "You sign in on Claude's own page; FreeDuet never sees your password. Run this once in a terminal on the computer FreeDuet runs on, sign in there, then press Check again.",
  "claude.notInstalled.title": "Claude is not installed on this computer yet",
  "claude.notInstalled.body":
    "Rebuild the service in a terminal on the computer FreeDuet runs on, then press Check again.",
  "claude.outcome.connected": "Claude is connected. Send your message again.",
  "claude.outcome.notConnected": "FreeDuet cannot see the sign-in yet.",
  "claude.outcome.notInstalled":
    "Claude is still not installed on this computer.",
  "claude.outcome.waiting":
    "FreeDuet could not tell yet. Try again in a moment.",
  "claude.outcome.elsewhere":
    "Connecting Claude is done at the computer FreeDuet runs on.",
  "claude.outcome.hosted": "This FreeDuet does not connect a Claude plan.",
  "claude.outcome.noEngine": "FreeDuet's engine is not running.",
  "claude.aria": "Connect your Claude plan",
  "claude.checking": "Checking",
  "claude.checkAgain": "Check again",
  "claude.sendAgain": "Send my message again",
  "claude.copied": "Copied",
  "claude.copy": "Copy the command",
  // onboarding-end
  // working-start (D188)
  "working.region": "Working now",
  "working.nobody": "Working now: nobody",
  "working.ownTurn": "answering you",
  "working.for": "working for {duration}",
  "working.underMinute": "under a minute",
  "working.minutes": { one: "{count} min", other: "{count} min" },
  "working.hours": { one: "{count} h", other: "{count} h" },
  "working.hoursMinutes": "{hours} h {minutes} min",
  "working.seconds": "{seconds} s",
  "working.signAgo": "last sign of life {duration} ago",
  "working.justStarted": "just started",
  "working.lastStep": "last step: {step}",
  "working.queued": "waiting to start",
  "working.waiting": "waiting for you",
  "working.stuck": "stuck: no sign of life for {duration}",
  "working.didNotFinish": "did not finish",
  "working.done": "done",
  "working.tryAgain": "Try again",
  "working.ringWaiting": "{name} is waiting for a colleague: {minutes} min",
  "working.ringStuck":
    "{name} is waiting for a colleague and it looks stuck: {minutes} min",
  "working.step.writing": "writing a file",
  "working.step.reading": "reading files",
  "working.step.command": "running a command",
  "working.step.readPage": "reading a page",
  "working.step.usePage": "using a page",
  "working.step.searching": "searching",
  "working.step.mail": "working on mail",
  "working.step.calendar": "checking the calendar",
  "working.step.asking": "asking a colleague",
  "working.step.notes": "using its notes",
  "working.step.picture": "working on a picture",
  "working.step.video": "working on a video",
  "working.step.working": "working",
  "working.checking": "Checking who is working…",
  "working.cantTell": "Can't tell who is working right now",
  "working.ringElsewhere":
    "{name} is waiting for a colleague (maybe from another conversation): {minutes} min",
  // working-end
  // files-start
  "files.preview": "Preview",
  "files.previewClose": "Close preview",
  "files.previewLoading": "Getting the preview ready…",
  "files.previewError": "Couldn't show a preview of that file.",
  "files.previewTooBig": "Too big to preview, download it.",
  "files.previewOtherFiles": "This page uses other files: download the zip.",
  "files.previewTextCut":
    "Only the start is shown. Download the file to read all of it.",
  "files.previewFrame": "Preview of {name}",
  "files.previewNote":
    "Shown in a closed box that cannot read this app. A page can still send data out, so never type a password or personal data into a preview.",
  "files.zip": "Download all (zip)",
  "files.zipping": "Preparing the zip…",
  "files.zipError": "Couldn't make the zip.",
  "files.title": "Files",
  "files.lead":
    "Finished work {name} saved to its out folder. You can only read and download it here.",
  "files.rowDescription":
    "The finished work {name} saved, with a Download for each file",
  "files.empty":
    "Nothing here yet. Finished work appears here when {name} saves it to its out folder.",
  "files.refresh": "Refresh",
  "files.refreshing": "Refreshing…",
  "files.download": "Download",
  "files.downloading": "Downloading…",
  "files.loading": "Loading the files…",
  "files.loadError": "Couldn't load the files.",
  "files.downloadError": "Couldn't download that file.",
  "files.more": "More files are not shown. Only the first {count} are listed.",
  "files.size": "Size {size}",
  "files.modified": "Changed {when}",
  "files.purpose": "Read only: the finished work this colleague saved.",
  "files.allLabel": "Files",
  "files.allDetail": "Every member's finished work in one place.",
  "files.allPurpose":
    "Read only: the finished work of all your members, in one place.",
  "files.allEmpty": "No finished work yet",
  "files.allOff":
    "{name}: no computer is running right now, so there is nothing to show.",
  // files-end
  // mirror-start
  "mirror.title": "Watching {name}",
  "mirror.purpose":
    "Read only. Watching sends nothing to {name}: no message, no run, no approval.",
  "mirror.watch": "Watch",
  "mirror.watchLabel": "Watch {name} work",
  "mirror.close": "Close",
  "mirror.task": "The task",
  "mirror.steps": "What {name} did so far",
  "mirror.noSteps": "No steps to show yet. They appear here as {name} works.",
  "mirror.more": "Older steps are not shown.",
  "mirror.said": "{name} said",
  "mirror.usedTool": "{step} ({tool})",
  "mirror.state.queued": "Waiting to start",
  "mirror.state.working": "Working",
  "mirror.state.waiting": "Waiting for you",
  "mirror.state.stuck": "Stuck: no sign of life",
  "dot.idle": "Idle",
  "mirror.state.done": "Finished",
  "mirror.state.didNotFinish": "Did not finish",
  "mirror.why": "Why: {reason}.",
  "mirror.screen": "{name}'s screen",
  "mirror.noScreen": "No screen to show right now.",
  "mirror.loading": "Loading…",
  "mirror.loadError": "Couldn't load this view. The task may have ended.",
  "mirror.ended": "This task has ended.",
  "mirror.chatLine": "Working on a task for {asker}:",
  "whiteboard.title": "Whiteboard",
  "whiteboard.understand": "What is asked, and what done means",
  "whiteboard.plan": "Plan",
  "whiteboard.parts": "Parts",
  "whiteboard.join": "Join",
  "whiteboard.retest": "Test again",
  "whiteboard.deliver": "Delivery and evidence",
  "whiteboard.state.todo": "To do",
  "whiteboard.state.doing": "Doing",
  "whiteboard.state.tested": "Tested",
  "whiteboard.state.failed": "Failed",
  "whiteboard.progress": "plan: {tested} of {total} parts tested",
  // mirror-end
  // member-word-rest (D211): app strings that still said Bot
  "member.skill.instructionsHint":
    "What the member is told when you use the command. Write it as instructions to the member.",
  "member.skill.listTitle": "Members",
  "member.skill.noneOwned": "You don't have a member of your own yet.",
  "member.skill.pickSentence":
    "Members you pick here offer {skill} when you type {slash}.",
  "member.skill.typeSentence":
    "Type {slash} and a skill's name to give a member that instruction. Only you see yours, and they work on members you own.",
  "member.skill.keepIt": "Members that have it keep it.",
  "member.skill.namingNoAccess":
    "Naming a tool doesn't give access. A member can only use these if it already has them.",
  "member.skill.putOn": "Put it on a member",
  "member.skill.badDraft":
    "The member's draft wasn't a valid skill. Nothing was saved, and the member knows what to fix.",
  "member.skill.onlyYou": "Only you see it, and it works on members you own.",
  "member.skill.researchTitle":
    "{ref}: uses whichever research app the member has",
  "member.skill.loadsTools":
    "Using this skill loads these tools for that reply. It doesn't give access. A member can only use tools it already has.",
  "member.skill.workspaceDesc":
    "An admin writes these for everyone and picks which members use them.",
  "member.handoff.desc":
    "The members this one can ask for help. This doesn't change who can ask it. Their answers come back into the same conversation, under their name.",
  "member.handoff.title": "Members it can ask",
  "member.handoff.off":
    "Handing work between members is turned off. These settings are kept, and they apply again once an admin turns it back on.",
  "member.handoff.notGrantable":
    "This member can't hand work to other members. Other members can still hand work to it.",
  "member.handoff.none":
    "No other members yet. When there are more, you can let this member ask them here.",
  "member.handoff.hidden": "{title} · hidden from your members list",
  "member.handoff.letAsk": "Let this member ask {name}",
  "member.handoff.adminDecides":
    "An admin decides which members this one can ask.",
  "member.key.has":
    "This member has a key, so it can use its tools. If you make a new key, the old one stops working right away.",
  "member.key.none":
    "This member has no key yet. It can talk but can't use tools. Generate a key and add it to your agent's configuration.",
  "member.title.freeduet": "Right hand",
  "member.title.creator": "Creator",
  "member.title.inbox": "Inbox",
  "member.title.counsel": "Counsel",
  "member.title.bookkeeper": "Bookkeeper",
  "member.title.concierge": "Concierge",
  "member.title.writer": "Writer",
  "member.title.fixer": "Fixer",
  "member.title.chef": "Chef",
  "member.title.reviewer": "Reviewer",
  "member.title.marketer": "Marketer",
  "member.title.video": "Video maker",
  "member.title.trainer": "Model trainer",
  "member.title.webdev": "Web developer",
  "member.title.gamedev": "Game and app developer",
  "member.title.designer": "Graphic designer",
  "member.title.markets": "Markets analyst",
  "member.title.teacher": "Teacher",
  "member.owner.yours": "yours",
  "member.owner.builtIn": "built into {product}",
  "member.owner.other": "somebody else's",
  "member.proposed.done": "Done",
  "member.proposed.waiting": "Waiting on you",
  "member.proposed.badgeNotCreated": "Not created",
  "member.proposed.nothingUntil":
    "Nothing is created until you press {button}.",
  "member.proposed.createIt": "Create it",
  "member.proposed.creating": "Creating…",
  "member.proposed.dontCreate": "Don't create",
  "member.proposed.labelName": "Name",
  "member.proposed.labelJob": "Job",
  "member.proposed.labelSkills": "Skills",
  "member.proposed.none": "None",
  "member.proposed.instructions":
    "Its instructions. It follows these every time it replies.",
  "member.proposed.startsPrivate":
    "It starts private, with no apps. Apps are added on its page afterwards.",
  "member.proposed.titleNew": "Create {name}",
  "member.proposed.titleAgain": "Create {name}, again",
  "member.proposed.writing": "Writing the member…",
  "member.proposed.notCreated": "The member wasn't created.",
  "member.proposed.clash":
    "There's already a {title}, and it's {owner}. Two members with the same name are hard to tell apart.",
  "member.proposed.newOne": "a new member",
  "member.proposed.open": "Open {name}",
  "member.proposed.theMember": "the member",
  "member.proposed.create": "Create a member",
  "member.proposed.cantCreate":
    "This member couldn't be created as written. It's being rewritten.",
  "member.profile.loadError": "Couldn't load this member.",
  "member.connect.ready":
    "{title} is connected. Ask again and the member can use it.",
  "member.voice.speaker": "Member",
  "member.group.everyAnswers":
    "Every member answers in turn; start with @Name to ask just one.",
  "member.group.goneName": "A member no longer here",
  "member.group.another": "another member",
  "member.group.noAnswer": "This member couldn't answer.",
  "member.group.peopleNote":
    "Everyone here sees the whole conversation. Every member in it answers them.",
  "member.appAccess.ready":
    "{name} is ready now. Ask again and the member can use it.",
  "member.chat.turnStarted":
    "The member couldn't continue because another turn started. Review what it already did before trying again.",
  "member.chat.stillWorking":
    "This member is still working on something. Wait for it, or stop it first.",
  "member.chat.deleted":
    "This member was deleted. You can still read this conversation, but the member can't reply.",
  "member.composer.truncates":
    "The member reads only the first 120,000 characters of this file.",
  "member.composer.triggerLabel": "Member",
  "member.composer.triggerEmpty": "No members in this conversation",
  "member.recipient.choose": "Choose a member",
  "member.recipient.choosePlaceholder": "Choose a member…",
  "member.recipient.noMatch": "No member by that name.",
  "member.consent.once": "Allowed once. Ask the member to try again.",
  "member.consent.always":
    "Always allowed for this member. Ask it to try again.",
  "member.consent.alwaysThis": "Always allow for this member",
  "member.tasks.loadError": "Couldn't load your members. Reload the page.",
  "member.capabilities.purpose":
    "What your members know how to do, and what they remember about you.",
  "member.task.yourMember": "your member",
  "member.question.reply": "Reply to {name}",
  "member.question.theMember": "the member",
  "member.gallery.puttingTogether":
    "The member is putting the questions together.",
  "member.gallery.invalidReturned":
    "The form had invalid questions. The member can send a corrected form.",
  "member.gallery.returnTo": "Return to the member",
  "member.gallery.shared":
    "Fields marked * are required. Your answers will be shared with the member.",
  "member.gallery.waiting": "Waiting for the member…",
  "member.gallery.activityTitle": "Member activity",
  "member.gallery.activityNone":
    "No member has done anything in the last {days} days.",
  "member.gallery.noComponents":
    "This member can't use any components yet. It answers in text.",
  "member.gallery.showsRecords":
    "Shows {product}'s own records. There's nothing to show until a member asks for it.",
  "member.roster.empty":
    "Start a conversation with a member and it shows up here.",
  "member.demo.approval":
    "Example: the member asks before sending an email, with Refuse and Allow once",
  "member.apps.noticeSave":
    "Saving also lets everyone who can use this member use the shared {title} account.",
  "member.apps.noticeNoUse":
    "This member can't use the shared {title} account until an admin approves who can use the member.",
  "member.apps.wants":
    "Ready to use, but this member hasn't been given everything its skills need: {list}. Only an admin can give it.",
  "member.apps.owners":
    "Ready to use. This member uses its owner's {name} account.",
  "member.apps.reconnectOwner":
    "This member uses its owner's {name} account, which needs reconnecting. Only the member's owner can reconnect it.",
  "member.apps.notApproved":
    "This member reaches more people than an admin approved for your organisation's {name} account. Only an admin can approve it.",
  "member.apps.notGranted":
    "This member hasn't been given {name}. Only an admin can give it.",
  "member.route.loadRoster": "Couldn't load your members. Reload the page.",
  "member.route.notAvailable":
    "This member isn't available to you. It may be unpublished or not shared with you.",
  "member.route.loadOne": "Couldn't load that member. Reload the page.",
  "member.route.addPlaceholder": "Add a member…",
  "member.route.choosePlaceholder": "Choose a member…",
  "member.route.noneFound": "No members found.",
  "member.route.loadThis": "Couldn't load this member.",
  "member.route.loadThisReload": "Couldn't load this member. Reload the page.",
  "member.route.noneCalled": 'There\'s no member called "{name}".',
  "member.route.noneYet": "There are no members yet.",
  "member.route.earlierFailed":
    "Couldn't load earlier messages. The member is answering without them.",
  "member.start.picks": "{product} picks the right member. Type",
  "member.start.toChoose": "to choose one.",
  "member.start.loadFailed":
    "Couldn't load your members, so there's no one to send this to. Reload the page.",
  "member.start.explore": "Explore members",
  "member.start.sharedFailed": "Couldn't load the members shared with you.",
  "member.start.nobody": "Nobody has shared a member with you yet.",
  "member.route.routines":
    "What a member does on a schedule, without being asked each time. Made and changed by talking to a member — this page only shows what is standing, and lets you stop one.",
  "member.route.memory":
    "What your members know about you. Facts you add reach every member. What a member learns on its own stays with that member.",
  "member.route.settings": "Member settings",
  "member.route.signIn":
    "Your member needs to sign in to continue. What you type here goes to its browser, not the conversation.",
  "member.route.galleryDesc":
    "What a member can draw in a conversation. An admin chooses which ones each member can use.",
  "member.pw.byHand":
    "Open the member's browser and sign in yourself. Then choose I've signed in and the member carries on.",
  "member.pw.openBrowser": "Open the member's browser",
  "member.pw.goesIn":
    "This goes into the member's browser, not into the conversation. It is typed on the member's computer, so enter only a login you are ready to entrust to it.",
  "member.about.team":
    "A free, open-source team of members. It runs on the AI plans you already have.",
  "member.lib.reachComputer":
    "Couldn't reach the member's computer. Try again.",
  "member.lib.loadRoster": "Couldn't load your members.",
  "member.lib.loadThis": "Couldn't load this member.",
  "member.lib.loadHandoff": "Could not load which members this one may ask",
  "member.lib.separately":
    "Which members may call an action is still set separately, and approving does not change it.",
  "member.lib.cantChange": "Couldn't change that member.",
  "member.lib.loadApps": "Couldn't load this member's apps.",
  "member.lib.loadSharedApps": "Couldn't load this member's shared apps.",
  "member.lib.publishFailed": "The member could not be published.",
  "member.lib.unpublishFailed": "The member could not be unpublished.",
  "member.lib.loadComponents": "This member's components could not be loaded.",
  "member.lib.instructionsRequired":
    "Instructions are required. They are what the member follows.",
  "member.lib.saveFailed": "Couldn't save that change to the member.",
  "member.lib.appsNotLoaded": "This member's apps could not be loaded.",
  "member.lib.appForNotLoaded":
    "What {app} is for this member could not be loaded.",
  "member.lib.pick": "Couldn't pick a member.",
  "member.lib.reach": "Couldn't reach the member. Try again.",
  "member.lib.github":
    "Lets {product} recognise you on GitHub, so a repository's events can start your members' work.",
  "member.lib.orgAccount":
    "Your organisation's account. Members act as the team here.",
  "member.lib.opFailed": "Member operation failed",
  "member.lib.resetFailed": "Could not reset this member",
  "member.lib.needsFailed": "Could not load what your members need",
  "member.lib.stateFailed": "Could not load this member's state",
  "member.lib.activityFailed": "Could not load this member's activity",
  "member.lib.askedAnother": "Asked another member",
  "member.lib.notAvailable":
    "{name} is not available to this member at the moment. An administrator grants components per member.",
  "member.lib.notAvailableAll":
    "{name} is not available to this member at the moment. An administrator grants components per member, and can unpublish one for every member at once.",
  "member.lib.stopped": "The member stopped without saying why.",
  // td-start
  "nav.teamDashboard": "Team dashboard",
  "td.title": "Team dashboard",
  "td.purpose":
    "Counted from this installation's own records. Nothing here comes from another installation, and nothing leaves this one.",
  "td.period": "Period",
  "td.days": { one: "{count} day", other: "{count} days" },
  "td.loading": "Counting the team's work…",
  "td.loadError": "Couldn't read the team's work. Try again in a moment.",
  "td.partial":
    "This period holds more records than one read can take, so the oldest are left out.",
  "td.kpis": "Key figures",
  "td.k.handoffs": "Hand-offs",
  "td.k.time": "Time to finish",
  "td.k.median": "Median",
  "td.k.slow": "Slow (90th percentile)",
  "td.k.approvals": "Approvals",
  "td.k.asked": "Asked",
  "td.state.finished": "Finished",
  "td.state.didNotFinish": "Did not finish",
  "td.state.open": "Open",
  "td.dur.s": "{count} s",
  "td.dur.m": "{count} min",
  "td.dur.h": "{count} h",
  "td.dur.d": "{count} d",
  "td.members": "Work per member",
  "td.members.empty": "No hand-off in this period yet.",
  "td.members.row": "{name}: {finished} finished, {failed} did not finish",
  "td.donut": "How approvals were resolved",
  "td.donut.empty": "No approval was resolved in this period.",
  "td.donut.approved": "Approved",
  "td.donut.refused": "Refused",
  "td.donut.expired": "Expired",
  "td.donut.fullAccess": "Handled by Full access",
  "td.tasks": "Tasks",
  "td.tasks.allMembers": "All members",
  "td.tasks.allStates": "All states",
  "td.tasks.count": { one: "{count} task", other: "{count} tasks" },
  "td.tasks.empty": "No task matches these filters.",
  "td.tasks.prev": "Previous",
  "td.tasks.next": "Next",
  "td.tasks.page": "Page {page} of {pages}",
  "td.col.member": "Member",
  "td.col.task": "Task",
  "td.col.state": "State",
  "td.col.started": "Started",
  "td.col.duration": "Time",
  "td.feed": "What happened lately",
  "td.feed.empty": "Nothing has happened in this period.",
  "td.feed.handoffAsked": "{name} was asked to do a task",
  "td.feed.handoffFinished": "{name} finished a task",
  "td.feed.handoffStuck": "{name} ran into trouble with a task",
  "td.feed.approvalAsked": "A card was raised for {name}",
  "td.feed.approvalAnswered": "You answered a card from {name}",
  "td.evals": "Behaviour evals",
  "td.evals.none": "No eval run on this installation yet.",
  "td.evals.notVisible":
    "This server cannot see the folder where the eval runner writes its reports (a container install does not carry it).",
  "td.evals.run": "Run of {date}, result {status}",
  "td.evals.safety": "Safety",
  "td.evals.thresholds":
    "Needed: each member {member}%, safety cases {safety}%.",
  // td-end
  // d227-start
  "tbc.button": "Take back control",
  "tbc.hint": "Stops every member's work for you, at once. Nothing is deleted.",
  "tbc.confirm": "Stop all the members' work?",
  "tbc.confirm.detail":
    "Running work is cancelled, queued hand-offs do not start and your routines wait until you resume. Nothing is deleted and no member's computer is reset.",
  "tbc.confirm.yes": "Stop everything",
  "tbc.confirm.no": "Cancel",
  "tbc.working": "Stopping…",
  "tbc.result": { one: "Stopped {count} job", other: "Stopped {count} jobs" },
  "tbc.result.none":
    "Nothing was running. The members stay paused until you resume.",
  "tbc.paused": "The members' work is paused.",
  "tbc.resume": "Resume",
  "tbc.resuming": "Resuming…",
  "tbc.resumed": "Work resumed.",
  "tbc.error": "Couldn't do that. Try again in a moment.",
  "td.track": "Track record",
  "td.track.note":
    "Passed: hand-offs finished and actions you approved. Failed or refused: hand-offs that did not finish and actions you refused. A check by Vera is not recorded as data, so it is not counted. Information only: it never changes what needs your approval.",
  "td.track.empty": "No delivery or decision in this period yet.",
  "td.track.passed": "Passed",
  "td.track.failed": "Failed or refused",
  "td.track.detail":
    "Finished {finished} · approved {approved} · did not finish {didNotFinish} · refused {refused}",
  "td.track.eval": "Eval {passed} of {total}",
  "td.track.row": "{name}: {passed} passed, {failed} failed or refused",
  // d227-end
  "home.progress": "Progress",
  "home.dashboard":
    "Your team at a glance: what waits for you, tokens today and the engines.",
  "home.teamDashboard":
    "The team's work counted: hand-offs, approvals, time to finish and evals.",
  "member.consent.wants":
    "This member wants to use your own {server} account. Choose Allow once, Always allow, or Skip, then ask again.",
  "member.consent.allowAll": "Always allow for all members",
  "member.consent.allowedAll":
    "Always allowed for every member. Ask it to try again.",
  "org.members": "Members",
  "home.automatic": "Full access for all members at once.",
  // d250-end
  // d260-start
  "msg.today": "Today",
  "msg.yesterday": "Yesterday",
  "msg.copy": "Copy",
  "msg.copied": "Copied",
  "msg.save": "Save",
  "msg.saved": "Saved",
  "msg.more": "More for this message",
  "msg.saveFailed": "Couldn't save it. Try again.",
  "msg.you": "You",
  "msg.copyConversation": "Copy conversation",
  "saved.title": "Saved",
  "saved.lead":
    "Messages you saved. Only you see them, and no member reads this page.",
  "saved.empty": "Nothing saved yet. Press Save on a message to keep it here.",
  "saved.open": "Open",
  "saved.remove": "Remove",
  "saved.cut": "Only the first part of this message is kept.",
  "saved.error": "Couldn't read your saved messages.",
  "saved.removeFailed": "Couldn't remove it. Try again.",
  "saved.loading": "Loading…",
  "saved.from": "{name}, {date}",
  // d260-end
  // d267-start
  "notebook.title": "Notebook",
  "notebook.lead":
    "After each finished task {name} keeps one short note. Before the next task {name} reads the newest note and the two that fit the task best. FreeDuet keeps a copy of the notes on your server. You can read the notes here and delete any of them. Deleting a note removes both the note and its copy. A note is never a rule. If Iris quoted words of a note while drafting a skill, those words stay in that conversation.",
  "notebook.empty": "No notes yet. {name} writes one after each finished task.",
  "notebook.loading": "Loading the notes…",
  "notebook.loadError": "Couldn't load the notebook.",
  "notebook.worked": "What worked: {text}",
  "notebook.corrected": "What you corrected: {text}",
  "notebook.delete": "Delete",
  "notebook.deleteAll": "Delete all",
  "notebook.confirmAll": "Yes, delete all",
  "notebook.cancel": "Cancel",
  "notebook.deleteError": "Couldn't delete the notes.",
  "notebook.dropped": "Ideas dropped: {text}",
  "notebook.reviewsTitle": "Weekly look-backs",
  "notebook.reviewsLead":
    "Once a week {name} looks back at the ideas it dropped. You can read them and delete them.",
  "oldNotes.title": "Old notes that may hold a password",
  "oldNotes.lead":
    "A member's notebook note can still hold a password, mostly one written before the password filter changed. This looks for notes that may hold one, and you decide for each. Nothing is deleted unless you press Delete.",
  "oldNotes.check": "Check the notes",
  "oldNotes.checking": "Checking {name} ({n} of {total})…",
  "oldNotes.count": "Notes that may hold a password: {count}.",
  "oldNotes.none": "The check found no note to show.",
  "oldNotes.limits":
    "The check is not a proof: a password can be written in a way it does not see.",
  "oldNotes.removes":
    "Delete overwrites the note's text in the member's files and removes the server's copy. Quotes of it in learned skills are removed, and a skill made from it that still waits for you is withdrawn.",
  "oldNotes.stays":
    "It does not remove: what is kept in memory, the conversations and task records where the note was written or read, the words of a learned skill already drafted, lessons, weekly look-backs that repeat it, the activity log, copies made in a member's files, backups, exports, or what was already sent to an AI provider.",
  "oldNotes.review": "Weekly look-back",
  "oldNotes.show": "Show stored text",
  "oldNotes.hide": "Hide stored text",
  "oldNotes.inFile": "In the member's file",
  "oldNotes.inServer": "In the server's copy",
  "oldNotes.keep": "Keep",
  "oldNotes.deleteAll": "Delete all shown",
  "oldNotes.confirm":
    "Delete all the notes shown ({count})? This cannot be undone.",
  "oldNotes.confirmYes": "Yes, delete them",
  "oldNotes.unreadable":
    "Note files that could not be read: {count}. Their content is not shown.",
  "oldNotes.unreached":
    "Not checked, because their files could not be listed: {names}.",
  "oldNotes.partial": "Not all files could be listed for: {names}.",
  "oldNotes.kept": "Notes you chose to keep, not shown here: {count}.",
  "oldNotes.failed": "Not deleted: {count}. Check again.",
  "oldNotes.changed":
    "Changed since they were shown, and left: {count}. Check again.",
  "oldNotes.error": "Couldn't check the notes.",
  "oldNotes.actionError": "That didn't work. Check again.",
  "oldNotes.busy":
    "A check of the notes is already going. Try again in a moment.",
  "oldNotes.unsure":
    "No answer for: {count}. These may or may not have been deleted. Check again.",
  // d267-end
  // D274-settings-start
  "about.title": "About",
  "about.builtOn": "Built on",
  "about.builtOnText":
    "OpenDuet and OpenBot by CopilotKit, under the MIT license. Thank you to their authors.",
  "about.independent": "Independent project",
  "about.independentText":
    "FreeDuet isn't affiliated with Anthropic, OpenAI, Google, xAI, Z.ai or CopilotKit.",
  "about.thisBuild": "This build",
  "build.unreadable": "The build could not be read.",
  "build.unknownVersion": "unknown version",
  "handoff.filesUnreadable": "Could not read the files.",
  "handoff.answersUnreadable": "Could not read the colleague's answer.",
  "light.backToSettings": "← Settings",
  "settingsNav.back": "Back to chat",
  "light.whereYouAre": "Where you are",
  "member.added.undo": "Undo",
  "member.added.undoing": "Undoing…",
  "member.added.details": "Details",
  "member.added.name": "Name",
  "member.added.job": "Job",
  "member.added.skills": "Skills",
  "member.added.none": "None",
  "member.added.undoneLine": "{name} was added and then removed. Undone.",
  "member.added.addedLine": "{name} was added to your team.",
  "member.added.label": "{name} added",
  "member.added.undoWithSkills":
    "Removes {name} and the skills it was given. It works only within seven days, and only while {name} has not been used, shared or changed.",
  "member.added.undoOnly":
    "Removes {name}. It works only within seven days, and only while {name} has not been used, shared or changed.",
  "member.added.open": "Open {name}",
  "member.added.couldNotUndo":
    "Could not undo that just now. Try again in a moment.",
  "settings.workspaceTools": "Workspace tools",
  "settings.groupAutomation": "Automation",
  "settings.groupAccount": "Account & access",
  "settings.standingPlaceholder":
    "We are two people, not a team. Write in British English, and never call our product a platform.",
  "settings.transportPush": "Push",
  "settings.transportSms": "SMS",
  "team.fileUnprepared": "The team file could not be prepared.",
  "team.download": "Download team file",
  "team.preparing": "Preparing the team file…",
  "team.saved": "Saved {file}.",
  "voice.microphoneLevel": "Microphone level",
  "workCard.open": "Open",
  "workCard.why": "Why: {reason}.",
  "workCard.openLabel": "{line}. Open {name}'s conversation",
  "mirror.loadFallback": "Couldn't load this view.",
  "bot.newChat": "New chat",
  "bot.askLead": "Ask it to open a page and watch it work.",
  "skills.newSkill": "New skill",
  "skills.yourTitle": "Your skills",
  "skills.loadError": "Couldn't load your skills. Reload the page.",
  "skills.emptyLead": "No skills yet. Write one with New skill.",
  "skills.edit": "Edit",
  "skills.deleteNamed": "Delete /{slug}",
  "skills.workspaceTitle": "Workspace skills",
  "group.fallbackName": "Group",
  "onboarding.example.research": "Research Analyst",
  "onboarding.example.data": "Data Analyst",
  "onboarding.example.support": "Support Desk",
  "start.heading": "Start a conversation",
  "start.failed": "Couldn't start the conversation. Try again.",
  "gallery.loadError": "Couldn't load components. Reload the page.",
  "gallery.noSuchTitle": "No such component",
  "gallery.noSuchLead": "There's no component with that name.",
  "gallery.removed": "It may have been removed or unpublished.",
  "gallery.backToGallery": "Back to the gallery",
  "gallery.details": "Details",
  "gallery.kind": "Kind",
  "gallery.calledAs": "Called as",
  "gallery.emptyTitle": "Nothing published yet",
  "gallery.emptyLead":
    "When an admin publishes a component, it will show up here.",
  "setup.lead": "What's ready, and what still needs setting up.",
  "setup.connectFailed": "Couldn't connect your Gmail and Calendar. Try again.",
  "capabilities.tabSkills": "Skills",
  "capabilities.tabMemory": "Memory",
  "preview.loadFailed": "Preview could not be loaded.",
  "preview.publishToSee": "Publish in the playground to see a preview.",
  "preview.publishedTitle": "Published component with saved sample arguments",
  "preview.onlyConversation": "This one is only drawn in a conversation.",
  "preview.publishedPlayground": "Published in the playground.",
  "preview.cannotDraw": "This build cannot draw this.",
  "computer.demo.inputsPlaceholder": "input_1: last month's invoices",
  "detail.title": "Details",
  "detail.close": "Close details",
  "selfHost.label": "Self-host {product}",
  "selfHost.lead": "Self-host {product} for your organization.",
  "selfHost.talk": "Talk to an engineer",
  "selfHost.dismiss": "Dismiss",
  "sidebar.hide": "Hide sidebar",
  "sidebar.show": "Show sidebar",
  "memory.sourceExample": "My project documents",
  "triggers.kind.webhook": "Webhook",
  "suggestions.focusPlaceholder":
    "Open issues assigned to me and questions waiting on me",
  "signRequest.title": "Sign in",
  "signRequest.titleFor": "Sign in to {origin}",
  "fullaccess.loadError": "Your Full access settings could not be loaded.",
  "fullaccess.saveOneError": "Your Full access setting could not be saved.",
  "fullaccess.saveAllError": "Your Full access settings could not be saved.",
  "plugin.title": "Plugin",
  // D274-settings-end
  // D274-duet-start
  "duet.kit.needsInput": "Needs input",
  "duet.kit.readyForReview": "Ready for review",
  "duet.kit.couldntFinish": "Couldn't finish",
  "duet.kit.seen": "Seen",
  "duet.channel.icon.checklist": "Checklist",
  "duet.channel.icon.calendar": "Calendar",
  "duet.channel.icon.mail": "Mail",
  "duet.channel.icon.money": "Money",
  "duet.channel.icon.chart": "Chart",
  "duet.channel.icon.globe": "Globe",
  "duet.channel.icon.place": "Place",
  "duet.channel.icon.home": "Home",
  "duet.channel.icon.box": "Box",
  "duet.channel.icon.video": "Video",
  "duet.channel.icon.folder": "Folder",
  "duet.channel.icon.pencil": "Pencil",
  "duet.channel.icon.search": "Search",
  "duet.channel.icon.heart": "Heart",
  "duet.channel.icon.people": "People",
  "duet.channel.icon.briefcase": "Briefcase",
  "duet.channel.icon.book": "Book",
  "duet.channel.icon.plane": "Plane",
  "duet.channel.icon.car": "Car",
  "duet.channel.icon.food": "Food",
  "duet.channel.icon.shopping": "Shopping",
  "duet.channel.icon.gift": "Gift",
  "duet.channel.icon.sprout": "Sprout",
  "duet.channel.icon.music": "Music",
  "duet.channel.colour.berry": "Berry",
  "duet.channel.colour.blush": "Blush",
  "duet.channel.colour.peach": "Peach",
  "duet.channel.colour.amber": "Amber",
  "duet.channel.colour.sage": "Sage",
  "duet.channel.colour.green": "Green",
  "duet.channel.colour.sky": "Sky",
  "duet.channel.colour.blue": "Blue",
  "duet.channel.colour.lavender": "Lavender",
  "duet.page.updated": "Updated {when}",
  "duet.page.pro": "Pro",
  "duet.page.con": "Con",
  "duet.page.pick": "Pick: {pick}",
  "duet.page.actions": "Page actions",
  "duet.page.share": "Share",
  "duet.page.linkCopied": "Link copied",
  "duet.page.copyError": "Couldn't copy the link. Try again.",
  "duet.page.revise": "Revise",
  "duet.page.turnIntoTask": "Turn into a task",
  "duet.page.refreshError":
    "Couldn't refresh this page. Showing the saved version.",
  "duet.page.openError": "Couldn't open this page. Try again.",
  "duet.page.refresh": "Refresh page",
  "duet.page.revisionSaved": "Revision saved for Up next",
  "duet.page.whatShouldChange": "What should change?",
  "duet.page.reviseStarter": "Revise “{title}”: …",
  "duet.page.slideOf": "Slide {n} of {count}",
  "duet.page.dateLine": "{date} · Updated {time}",
  "duet.task.stillFinishing":
    "{product} is still finishing something. Send this again when it's done.",
  "duet.task.openError": "Couldn't open this task. Close it and try again.",
  "duet.task.replyRunsAgain": "Your reply runs this task again.",
  "duet.task.reopenLabel": "Reopen this task",
  "duet.task.markDoneLabel": "Mark this task done",
  "duet.task.markDone": "Mark done",
  "duet.task.reopen": "Reopen",
  "duet.task.tryAgainLabel": "Try this task again",
  "duet.task.conversationError":
    "Couldn't load this task's conversation. Close it and try again.",
  "duet.question.asks": "{name} asks",
  "duet.question.openError":
    "Couldn't open this question. Close it and try again.",
  "duet.question.answered": "This question has been answered.",
  "duet.question.yourAnswer": "Your answer",
  "duet.question.send": "Send answer",
  "duet.question.passedOn":
    "Iris did not answer this, so it comes to you. If Iris already asked you the same thing, this is the same question.",
  "duet.question.withheld":
    "The question is not shown: it looked like it held a password, a key or a card number.",
  "duet.when.today": "today at {time}",
  "duet.when.yesterday": "yesterday at {time}",
  "duet.when.on": "on {day}",
  "duet.report.asked": "You asked {when}",
  "duet.report.askedAlone": "You asked",
  "duet.report.noticed": "Noticed {when}",
  "duet.report.noticedAlone": "Noticed",
  "duet.report.withWhy": "{opening} · {why}",
  "duet.report.byYouAt": "By you · {stamp}",
  "duet.report.byYou": "By you",
  "duet.report.decisions": "Decisions and updates",
  "duet.report.loadError":
    "Couldn't load this task's report. Close it and try again.",
  "duet.report.empty":
    "Nothing yet. What {name} decides and finds shows up here.",
  "duet.report.resources": "Resources",
  "duet.report.noResources": "No emails or events read yet.",
  "duet.report.showConversation": "Show conversation",
  "duet.report.hideConversation": "Hide conversation",
  "duet.report.unknownSender": "Unknown sender",
  "duet.report.noSubject": "(no subject)",
  "duet.report.openEmail": "Open the email from {primary}: {secondary}",
  "duet.report.open": "Open {primary}: {secondary}",
  "duet.report.youLabel": "You:",
  "gallery.choice.preparing": "Preparing the question…",
  "gallery.choice.answered": "Answered",
  "gallery.quote.title": "Quotation",
  "gallery.quote.empty": "There is nothing to quote.",
  "gallery.preview.loading": "Loading what it can draw…",
  "gallery.table.title": "Table",
  "gallery.table.waiting": "Waiting for complete table data…",
  "gallery.table.empty": "Empty",
  "gallery.table.noRows": "No rows to show.",
  "gallery.table.sortedBy": "Sorted by {column}, {direction}.",
  "gallery.table.ascending": "ascending",
  "gallery.table.descending": "descending",
  "gallery.table.selectHeading": "Select a column heading to sort.",
  "gallery.report.title": "Report",
  "gallery.report.choosing": "Choosing a report…",
  "gallery.report.readingFrom": "Reading from {product}",
  "gallery.report.reading": "Reading…",
  "gallery.report.notShown": "Not shown",
  "gallery.report.askBusiest": "Ask about the busiest",
  "gallery.report.countedFrom":
    "Counted from {product}'s audit trail, last {days} days",
  "gallery.report.couldntRead": "Couldn't read that data.",
  "gallery.refusals.title": "Recent refusals",
  "gallery.refusals.none": "{product} hasn't refused anything.",
  "gallery.refusals.explain": "Explain the latest",
  "gallery.refusals.readFrom": "Read from {product}'s audit trail",
  "gallery.form.preparing": "Preparing your form…",
  "gallery.form.unavailable": "Form unavailable",
  "gallery.form.invalid":
    "The form has invalid questions, so it can't be shown.",
  "gallery.form.submitted": "Submitted",
  "gallery.form.notProvided": "Not provided",
  "gallery.form.completed":
    "This form has been completed. Its saved answers are unavailable.",
  "gallery.form.chooseOption": "Choose an option",
  "gallery.form.sendFailed": "Couldn't send your answers. Try again.",
  "gallery.form.sending": "Sending…",
  "gallery.form.submit": "Submit answers",
  "shell.activity.responsibility": "Responsibility",
  "shell.activity.handoff": "Delegated task",
  "shell.activity.followUp": "Follow-up",
  "shell.status.delivered": "Delivered",
  "shell.status.failed": "Didn't finish",
  "shell.status.stopped": "Stopped",
  "shell.status.cancelled": "Cancelled",
  "shell.status.running": "Working on it",
  "shell.status.retrying": "Trying again",
  "shell.status.queued": "Queued",
  "shell.status.scheduled": "Scheduled",
  "shell.status.waiting": "Waiting for you",
  "shell.channel.loadError": "Couldn't load this channel. Reload the page.",
  "shell.channel.notFound": "Couldn't find this channel.",
  "shell.channel.edit": "Edit channel",
  "shell.channel.archived": "This channel is archived.",
  "shell.channel.isWriting": "{name} is writing",
  "shell.channel.saving": "Saving",
  "shell.channel.creating": "Creating",
  "shell.channel.changeIcon": "Change icon",
  "shell.channel.iconLegend": "Icon",
  "shell.channel.colourLegend": "Colour",
  "shell.channel.purpose": "Purpose",
  "shell.channel.namePlaceholder": "Q4 planning",
  "shell.channel.purposeQuestion":
    "What should {product} know about this channel?",
  "shell.channel.archive": "Archive channel",
  "shell.channel.unarchive": "Unarchive channel",
  "shell.channel.discardEditing": "Discard your changes?",
  "shell.channel.discardNew": "Discard this channel?",
  "shell.channel.keepEditing": "Keep editing",
  "shell.chat.morningBriefError": "Couldn't ask for the morning brief.",
  "shell.newTask.question": "What should {name} do?",
  "shell.newTask.placeholder": "Draft a reply, find a time, chase a payment…",
  "shell.newTask.saveForUpNext": "Save for Up next",
  "shell.newTask.startNow": "Start now",
  "tasks.active.stopNamed": "Stop {title}",
  "tasks.active.tasksError": "Couldn't load your tasks. Reload the page.",
  "tasks.active.inboxError":
    "Couldn't load what is waiting on you. Reload the page.",
  "tasks.active.activityError":
    "Couldn't load what {name} is working on. Reload the page.",
  "tasks.active.empty": "Nothing active right now.",
  "tasks.active.emptyHint": "Add a task with +, or start one from Up next.",
  "tasks.active.noMatch": "Nothing matches “{query}”.",
  "tasks.active.reopenNamed": "Reopen {title}",
  "tasks.active.markDoneNamed": "Mark {title} done",
  "tasks.addTask": "Add a task",
  "tasks.searchTasks": "Search tasks",
  "tasks.closeSearch": "Close search",
  "ui.slide.previous": "Previous slide",
  "ui.slide.next": "Next slide",
  "ui.sidebar.title": "Sidebar",
  "ui.sidebar.description": "Displays the mobile sidebar.",
  "ui.sidebar.toggle": "Toggle Sidebar",
  "ui.waveform.unavailable": "Waveform unavailable; recording continues",
  "ui.waveform.processing": "Processing audio",
  "ui.waveform.live": "Live audio waveform",
  "ui.scroll.end": "Scroll to end",
  "ui.scroll.start": "Scroll to start",
  "ui.questionnaire.previous": "Previous",
  "ui.questionnaire.skip": "Skip",
  "ui.questionnaire.next": "Next",
  "ui.questionnaire.submit": "Submit",
  "copilot.escalation.askedYou": "Asked you",
  "copilot.handoff.asked": "Asked {asked}",
  "copilot.handoff.constraints": "Constraints: {constraints}",
  "copilot.handoff.wantedBack": "Wanted back: {expecting}",
  "copilot.handoff.doneWhen": "Done when: {line}",
  "copilot.handoff.sent":
    "Passed on to a colleague. The answer appears here, in this conversation, when it is ready.",
  "copilot.reply.suggested": "Suggested replies",
  "copilot.sandbox.drawing": "Drawing",
  "markdown.doc": "Doc",
  "markdown.sheet": "Sheet",
  "markdown.drive": "Drive",
  "duet.task.statusResolved": "Resolved",
  "duet.task.statusFailed": "Failed",
  "duet.task.couldNotFinishReason": "Couldn't finish: {reason}.",
  "duet.task.couldNotFinish": "Couldn't finish.",
  "duet.task.failureReason": "I couldn't finish this: {failure}.",
  "duet.task.failureNoReason": "I couldn't finish this.",
  "duet.task.attachmentsRetry":
    "This task now needs a retry. Remove attachments and skills before sending again.",
  "gallery.form.numberInvalid": "Enter a valid number.",
  "gallery.form.emailInvalid": "Enter a valid email address.",
  "gallery.form.tooLong": "Use 2,000 characters or fewer.",
  "gallery.form.notListed": "Choose one of the listed options.",
  "gallery.form.required": "{label} is required.",
  "gallery.form.atLeast": "Enter {min} or more.",
  "gallery.form.atMost": "Enter {max} or less.",
  "gallery.table.rowCount.one": "1 row",
  "gallery.table.rowCount.other": "{count} rows",
  "gallery.table.caption": "{title}. Select a column heading to sort.",
  "gallery.table.region": "{title} table, scroll for more columns",
  "gallery.kind.card": "Card",
  "gallery.kind.chart": "Chart",
  "gallery.kind.decision": "Decision",
  "shell.status.done": "Done",
  "shell.status.active": "Active",
  "tasks.sortNewest": "Sort: newest first",
  "tasks.sortOldest": "Sort: oldest first",
  "tasks.tab.active": "Active",
  "tasks.tab.upNext": "Up next",
  "copilot.sandbox.notAllowed": "That component is not allowed here.",
  "ui.waveform.recordingUnavailable": "Recording · waveform unavailable",
  // D274-duet-end
  // D274-chat-start
  "roster.olderFailed": "Couldn't load older conversations.",
  "roster.olderLoading": "Loading older conversations…",
  "roster.olderLoad": "Load older conversations",
  "roster.pin": "Pin conversation",
  "roster.unpin": "Unpin conversation",
  "roster.deleteMenu": "Delete conversation…",
  "roster.deleteNote": "It disappears for everyone in the conversation.",
  "roster.deleteForever.menu": "Delete for good…",
  "roster.deleteForever.title": "Delete “{name}” for good?",
  "roster.deleteForever.titleHidden":
    "Delete {count} deleted conversations for good?",
  "roster.deleteForever.undone": "This cannot be undone.",
  "roster.deleteForever.removes":
    "Removed from FreeDuet: the messages, what members did and handed to each other for it, attachments, saved messages, approval cards, sign-in requests, call transcripts and the members' work checkpoints, log lines and mistake notes for those turns. Questions still waiting for you and hand-offs not yet started are cancelled.",
  "roster.deleteForever.keeps":
    "Not removed: backups and exports, files you downloaded, files on members' computers (copies, whiteboards and notes too), the members' notebook notes and FreeDuet's index of them, which can quote what you asked, Dax's log of simulated orders, whose notes can quote it too, pages, documents and slides in your library, tasks started from here, what memory, lessons in effect and skills already hold, and what was already sent to an AI provider.",
  "roster.deleteForever.log":
    "The activity log keeps its lines, and some quote text from conversations, such as a task one member gave another, a question a member put to you, web addresses, file names and commands. The record of computer commands, if switched on, stays too.",
  "roster.deleteForever.older":
    "Work one member did for another before this version may stay, if FreeDuet can no longer tell which conversation it belongs to.",
  "roster.deleteForever.confirm": "Delete for good",
  "roster.deleteForever.close": "Close",
  "roster.deleteForever.done": "Deleted for good: {count}.",
  "roster.deleteForever.kept": "Kept: {count}.",
  "roster.deleteForever.unclear":
    "Pieces of members' side work that could not be told apart from another conversation's, and were kept: {count}.",
  "roster.deleteForever.filesLeft":
    "Some of the members' work records are not removed yet. FreeDuet tries again; Settings says so until they are gone.",
  "roster.deleteForever.filesNoService":
    "Some of the members' work records are not removed: the service that keeps them is not set up here, so FreeDuet cannot remove them now.",
  "roster.deleteForever.failed": "Couldn't delete for good. Try again.",
  "roster.deleteForever.section": "Deleted conversations",
  "roster.deleteForever.stored":
    "Deleted conversations whose text is still stored: {count}.",
  "roster.deleteForever.why.notFound": "That conversation is not there.",
  "roster.deleteForever.why.package":
    "This conversation comes with the installation and stays.",
  "roster.deleteForever.why.shared":
    "Another person is in this conversation or wrote in it, so it is not deleted for good.",
  "roster.deleteForever.why.running":
    "A member is still working here. Wait until the work ends, then try again.",
  "roster.deleteForever.why.approval":
    "An approval card of this conversation is still open. Answer it first.",
  "roster.deleteForever.why.routine":
    "A routine posts into this conversation. Delete the routine or move it first.",
  "roster.deleteForever.why.standingJob":
    "A standing job reports into this conversation. Complete it first.",
  "roster.deleteForever.why.checkIn":
    "A check-in reports into this conversation. Switch it off first.",
  "roster.deleteForever.why.connection":
    "A phone or chat connection uses this conversation. Disconnect it first.",
  "roster.deleteForever.why.noPairing":
    "This installation cannot tell you from a member's computer. Start FreeDuet with its start script first.",
  "roster.searchLabel": "Search conversations",
  "roster.searchPlaceholder": "Search…",
  "roster.noLoadedMatch": "No loaded conversations match your search",
  "roster.noMatch": "No conversations match your search",
  "roster.olderToSearch":
    "Load older conversations to search more of your history.",
  "roster.noNameMatch":
    "No conversation has “{search}” in its name or latest message.",
  "roster.none": "No conversations yet",
  "channel.historyFailed":
    "Couldn't load earlier messages. You can keep using this conversation.",
  "channel.oneUnreadable":
    "One earlier message couldn't be read, so it isn't shown. Everything else is here.",
  "channel.earlier.load": "Load earlier messages",
  "channel.earlier.loading": "Loading earlier messages…",
  "channel.earlier.failed": "Couldn't load earlier messages. Try again.",
  "channel.someUnreadable":
    "{count} earlier messages couldn't be read, so they aren't shown. Everything else is here.",
  "channel.sendFailed": "Couldn't send your message. Try again.",
  "channel.queuedNext":
    "{name} is still finishing something. I'll send this next.",
  "channel.voiceFailed": "Couldn’t load voice chats. Reload the page.",
  "channel.gone": "This conversation is gone.",
  "channel.loadFailed": "Couldn't load this conversation. Reload the page.",
  "chat.groupStartError": "Couldn't start the group. Try again.",
  "chat.to": "To:",
  "chat.declinedNamed": "You declined: {label}",
  "chat.blockedNamed": "Blocked: {label}",
  "chat.didntWorkNamed": "{label}, didn't work",
  "attach.list": "Attachments",
  "attach.uploadingNamed": "{name}, uploading",
  "attach.uploading": "Uploading…",
  "attach.sizeCut": "{size} · may be cut",
  "attach.dismissOne": "Dismiss this refusal",
  "attach.dismissMany": "Dismiss these {count} refusals",
  "member.connect.finish":
    "Finish in the tab that opened, then come back here.",
  "member.connect.waitingFor": "Waiting for {title}…",
  "member.connect.blocked": "This browser blocked the tab.",
  "member.connect.openSignIn": "Open {title}'s sign-in",
  "group.say": "Say something to {names}.",
  "group.teammate": "A teammate",
  "group.answerFrom": "answer from {name}",
  "group.waiting": "Waiting for your response.",
  "group.people": {
    one: "{count} person",
    other: "{count} people",
  },
  "group.peopleTitle": "People in this group",
  "group.started": "Started this group",
  "group.leaveLabel": "Leave this group",
  "group.leave": "Leave",
  "group.emailLabel": "Their email",
  "group.emailPlaceholder": "Add someone by email",
  "voiceCard.title": "Voice chat",
  "voiceCard.savingLabel": "Saving voice chat",
  "voiceCard.saving": "Saving your conversation and preparing a summary…",
  "voiceCard.unconfirmed": "Couldn’t confirm this voice chat was saved.",
  "voiceCard.noSummary": "Transcript saved. A summary couldn’t be generated.",
  "voiceCard.canExpand": "You can still expand the transcript.",
  "voiceCard.retrySave": "Retry save",
  "voiceCard.retrySummary": "Retry summary",
  "channel.stillFinishing":
    "{product} is still finishing something. Send this again when it's done.",
  // D274-chat-end
  // D285-connect-start
  "connect.title": "Connect your AI",
  "connect.purpose":
    "Pick what you already have. FreeDuet works with any of them, or with none.",
  "home.connect": "Choose Claude, ChatGPT, Gemini, Grok, GLM or a free start.",
  "connect.otherWays": "Other ways to connect your AI",
  "connect.tilesLabel": "Ways to connect",
  "connect.youChose": "You chose",
  "connect.on": "On",
  "connect.readOnly":
    "You can see the status here. Connecting is done by the administrator at the computer FreeDuet runs on.",
  "connect.engineLink":
    "Every engine and each member's order are on the Engines page.",
  "connect.openKeyPage": "Open the {name} key page",
  "connect.planTerms":
    "Some providers may forbid using a plan in third-party apps: the choice is yours. An API key or a free model avoids it.",
  "connect.tag.plan": "Plan",
  "connect.tag.key": "Key",
  "connect.tag.free": "Free",
  "connect.tag.try": "Try",
  "connect.count.clicks": "{n} clicks",
  "connect.count.clicksPaste": "{n} clicks + 1 paste",
  "connect.count.clicksTerminal": "{n} clicks + a terminal",
  "connect.count.one": "1 click",
  "connect.count.soon": "Not available yet",
  "connect.count.elsewhere": "On the Engines page",
  "connect.claude.line": "Use your Claude plan.",
  "connect.claude.s1":
    "Copy the command and run it in a terminal on the computer FreeDuet runs on.",
  "connect.claude.s2":
    "Sign in on Claude's own page. FreeDuet never sees your password.",
  "connect.claude.s3": "Press Check again.",
  "connect.claude.note":
    "The sign-in stays on your computer, kept by Claude's own program. FreeDuet does not read it.",
  "connect.claude.connected": "Claude is connected.",
  "connect.chatgpt.line": "Use your ChatGPT plan.",
  "connect.chatgpt.note":
    "A ChatGPT engine that can run a team member is not built yet, so there is nothing to sign in to and nothing is stored. An OpenAI API key is different: it works as a paid card with a monthly cap on the Engines page. Pick another tile for now.",
  "connect.chatgpt.soon": "ChatGPT is not available yet.",
  "connect.gemini.line": "Use a Google AI Studio key.",
  "connect.gemini.s1": "Open Google AI Studio and create a key.",
  "connect.gemini.s2":
    "Paste the key and press Save. It stays on your computer and is never shown again.",
  "connect.gemini.s3": "Press Test.",
  "connect.gemini.note":
    "Gemini answers the light assistants. A team member uses it only when you tick that member on the Engines page.",
  "connect.grok.line": "Use an xAI key.",
  "connect.grok.note":
    "A Grok key is paid. Its card is on the Engines page and stays switched off until you switch it on; it stops at the monthly cap you set.",
  "connect.grok.soon":
    "Grok is a paid card on the Engines page. Add the key there and set a monthly cap: a turn stops when the cap is reached, and the daily cap is a tenth of it. It is built, but not yet run live.",
  "connect.glm.line": "Use a Z.ai key.",
  "connect.glm.s1":
    "Create a key on Z.ai's general API. The Coding Plan is not used.",
  "connect.glm.s2": "Paste the key and press Save. Save tests it.",
  "connect.glm.note":
    "Only Z.ai's free flash models are used here. Z.ai's Coding Plan may be used only inside its own listed tools, so this page never offers it.",
  "connect.free.name": "I have none: start free",
  "connect.free.line": "Ollama on this computer, or free models.",
  "connect.free.note": "Nothing paid turns on by itself.",
  "connect.free.members":
    "A free cloud model answers the light assistants. A team member uses it only when you tick that member on the Engines page.",
  "connect.free.noCards": "The engine service does not list these engines yet.",
  "connect.free.ollamaOn":
    "Ollama is on. The team can answer from this computer.",
  "connect.free.looking": "Looking for Ollama on this computer…",
  "connect.free.found": "FreeDuet found Ollama on this computer.",
  "connect.free.useOllama": "Use Ollama on this computer",
  "connect.free.noModel":
    "Ollama is running but has no model yet. Run ollama pull with a model name in a terminal, then press Look again.",
  "connect.free.missing": "Ollama was not found on this computer.",
  "connect.free.installOllama": "Install Ollama",
  "connect.free.lookAgain": "Look again",
  "connect.free.openRouter": "Or open OpenRouter and create a free key",
  "connect.look.name": "Look around first",
  "connect.look.line": "See the team at work. Nothing is sent.",
  "connect.look.note":
    "A sample mode with prepared answers is a separate step. It is not part of this page yet.",
  "connect.look.soon": "Look around first comes next. It is not built yet.",
  // D285-connect-end
  // D286-engines-begin
  "engines.page.cardsTitle": "Engines",
  "engines.page.on": "On",
  "engines.page.off": "Off",
  "engines.page.needsKey": "Needs a key",
  "engines.page.unavailable": "Not available",
  "engines.page.turnOn": "Turn on",
  "engines.page.turnOff": "Turn off",
  "engines.page.details": "Details",
  "engines.page.usageToday": "{count} today",
  "engines.page.noUsage": "Nothing today",
  "engines.page.paidWhy":
    "Paid credits. Off for now: FreeDuet cannot yet stop a paid engine at a monthly cap you set, so it never runs one.",
  "engines.page.orderTitle": "Engine order for each member",
  "engines.page.orderNote":
    "Drag a chip to reorder, then press Save the order. An order that is not the usual one asks for your confirmation.",
  "engines.page.col.first": "1st",
  "engines.page.col.second": "2nd",
  "engines.page.col.third": "3rd",
  "engines.page.moreTitle": "Usage and states",
  "connect.chat.title": "Connect your AI",
  "connect.chat.body":
    "FreeDuet needs an AI to answer. Pick one: each is one click away.",
  "connect.chat.choices": "Ways to connect an AI",
  "engines.providers.blurb.xai": "Grok on your own xAI credits.",
  "engines.providers.blurb.kimi-api": "Kimi on your own Moonshot credits.",
  "engines.providers.blurb.mistral-api":
    "Mistral 5 on your own Mistral credits.",
  "engines.providers.blurb.openai-api": "OpenAI's API on your own credits.",
  "engines.providers.blurb.zai-paid": "Z.ai's paid models on your own credits.",
  "engines.providers.blurb.google-paid": "Gemini on a billed Google project.",
  // D287-paid-card
  "engines.paid.spends":
    "This card spends your own money at {provider}. FreeDuet stops it when the monthly limit you type is reached.",
  "engines.paid.key": "API key",
  "engines.paid.keyKept": "A key is saved. Paste a new one only to replace it.",
  "engines.paid.cap": "Monthly limit ({currency})",
  "engines.paid.capHint":
    "Required, no default. It covers all your paid engines together. FreeDuet also keeps a daily limit of a tenth of it. With several jobs at once, the limit can be passed by the cost of one request per running job.",
  "engines.paid.model": "Model",
  "engines.paid.modelChoose": "Choose a model",
  "engines.paid.prices":
    "Prices as read from the provider's own page on {date}. A model with no price is never run.",
  "engines.paid.members": "Members who may use it",
  "engines.paid.membersNone":
    "Nobody is ticked. Only the light assistants use it, after the free engines.",
  "engines.paid.save": "Save and test",
  "engines.paid.saved": "Saved. It applies from the next message.",
  "engines.paid.summary":
    "Limit: {month} {currency} a month and {day} {currency} a day, for all your paid engines together.",
  "engines.paid.spent": "Spent: {month} this month, {today} today.",
  "engines.paid.heldDaily":
    "Stopped for today: the daily limit was reached. It runs again from {until}.",
  "engines.paid.heldMonthly":
    "Stopped for this month: the monthly limit was reached. It runs again from {until}.",
  "engines.paid.heldUnknown":
    "Stopped: FreeDuet cannot tell what a turn cost, so it cannot keep your limit. It runs again when the month turns.",
  "engines.paid.switchedOff": "Switched off. It cannot run any more.",
  "engines.paid.change": "Change the limit or the model",
  "engines.page.noPriceWhy":
    "Paid credits. Off: FreeDuet could not read this provider's price page, so it cannot count what a turn costs and does not run it.",
  "engines.providers.users.noPrice":
    "Off until FreeDuet has this provider's prices.",
  "engines.providers.refusal.cap_first":
    "Type a monthly limit first. There is no default, and nothing was saved.",
  "engines.providers.refusal.cap_shape":
    "The monthly limit must be a number above 0 with at most two decimals. Nothing was saved.",
  "engines.providers.refusal.model_no_price":
    "FreeDuet has no price for that model, so it cannot count what it costs. Choose a model from the list. Nothing was saved.",
  "engines.providers.refusal.paid_not_ready":
    "FreeDuet could not hold this engine to your limit, so it did not save it. Nothing was changed.",
  "engines.providers.refusal.no_price":
    "FreeDuet could not read this provider's price page, so it does not run it. Nothing was changed.",
  "engines.providers.refusal.paid_card":
    "This card spends your money: use its Save button with a monthly limit. Nothing was changed.",
  // D287-review
  "engines.paid.shared":
    "Your paid engines share ONE monthly limit. In force now: {cap} {currency} a month.",
  "engines.paid.replace":
    "Replace the shared limit of {old} {currency} with {new} {currency}.",
  "engines.paid.clear": "I read why it stopped: start it again",
  "engines.paid.cleared":
    "Started again. The turns that did not report their cost are not counted: check the provider's own usage page.",
  "engines.providers.refusal.cap_replace":
    "Your paid engines share one monthly limit, and this Save would change it. Tick the box to replace it. Nothing was saved.",
  // D379: the Version section of the Configuration page.
  "updates.title": "Version",
  "updates.lead":
    "FreeDuet looks for a newer version only when you press the button. It updates nothing.",
  "updates.check": "Check for updates",
  "updates.checking": "Checking…",
  "updates.same": "You have the newest version ({version}).",
  "updates.newer": "A newer version is out: {latest} (you have {current}).",
  "updates.unknown":
    "The newest version is {latest}. This copy does not say which version it is.",
  "updates.command":
    "To update, copy this command and run it in a terminal on the computer where FreeDuet runs. First stop anything that restarts FreeDuet by itself.",
  "updates.failed": "The check did not work. Try again.",
  "updates.reason.offline":
    "Could not reach GitHub from this computer. Try again later.",
  "updates.reason.github_error":
    "GitHub did not answer as expected. Try again later.",
  "updates.reason.bad_answer":
    "GitHub's answer does not name a version FreeDuet knows. Nothing was changed.",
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
  "preview.open": "Open preview",
  "preview.back": "Back to the chat",
  "preview.title": "Preview of {name}",
  "preview.reload": "Reload",
  "preview.width": "Page width",
  "preview.phone": "Phone (390 px)",
  "preview.notPage":
    "This address shows web pages only (.html). Open other files from the chat.",
  "preview.notPaired":
    "This browser is not paired with the computer FreeDuet runs on, so it cannot show this page. Pair it first: the guide says how.",
  "preview.phoneNotSet":
    "Phone access is not set up, so there is no address a phone can open. The guide says how to set it up.",
  "preview.phoneScan":
    "On a phone that is already paired, scan this code to open this preview.",
  "preview.qrLabel": "QR code of this preview's address",
  "preview.guide": "Read the phone guide",
  "preview.mark": "Mark a problem",
  "preview.markStop": "Stop marking",
  "preview.markHelp":
    "Click the part that is wrong. In this mode a click only selects, and the page starts again from the beginning.",
  "preview.chosen": "What goes with your message",
  "preview.item.element": "Element",
  "preview.item.part": "Name on the page",
  "preview.item.text": "Text",
  "preview.item.noText": "No visible text",
  "preview.item.path": "Where in the page",
  "preview.item.box": "Size and position",
  "preview.boxValue":
    "{width} × {height} at {x}, {y}, in a window of {frameWidth} × {frameHeight}",
  "preview.attachedAs":
    "These details go as an attached file, marked as coming from the page and not from you.",
  "preview.noPicture":
    "No picture goes with it yet. You can attach your own screenshot in the chat.",
  "preview.words": "What is wrong?",
  "preview.send": "Send to {name}",
  "preview.sending": "Sending…",
  "preview.sendError":
    "Couldn't send it. Your words are still here: try again.",
  "preview.notSent":
    "Your message from the preview was not sent: the member is still busy. Your words are kept on the preview page; mark the part again to see them.",
  // D414-preview-page-end
  // D435-learning-switch
  "learningSwitch.title": "Learning from mistakes",
  "learningSwitch.off": "Off",
  "learningSwitch.propose": "Proposals only",
  "learningSwitch.apply": "Apply alone",
  "learningSwitch.offHelp":
    "Members note nothing and no lesson is proposed. Lessons and skills you approved stay in use; those applied on their own are paused. No new skill is proposed or checked.",
  "learningSwitch.proposeHelp":
    "When the same kind of mistake comes back on 3 different days, Iris proposes a lesson. It takes effect only when you approve it. Iris also proposes skills from your notes; each one waits for your approval.",
  "learningSwitch.applyHelp":
    "A lesson for a mistake seen on 3 different days takes effect without your approval, at most {cap} a day. You can switch each one off below. This never approves a learned skill: each one waits for you.",
  "learningSwitch.atTheComputer":
    "You can change this only at the computer FreeDuet runs on.",
  "learningSwitch.cannotApply":
    "Apply alone is not available here: this installation cannot tell you apart from a member's computer.",
  "learningSwitch.dialogTitle": "Apply lessons alone",
  "learningSwitch.warningAria": "Warning",
  "learningSwitch.warning":
    "A model writes the notes about mistakes, groups them and writes the lesson. A page, a mail or a file that a member read can have shaped them.",
  "learningSwitch.warningUnread":
    "Nobody checks a lesson before it takes effect.",
  "learningSwitch.warningAccess":
    "A lesson changes no permission and no approval. It can still steer what a member does with what it may already do, also under Full access.",
  "learningSwitch.warningStays":
    'They stop being used as soon as you leave "Apply alone", and are used again if you turn it on again.',
  "learningSwitch.warningWhere":
    "They are used only while you chat with a member yourself, here or remotely, and in work passed on right then. Not in group chats, relayed answers, work a member carries on alone or after an approval, routines, triggers, check-ins or messaging apps.",
  "learningSwitch.warningEveryone":
    "With more than one user, they apply to everyone's conversations.",
  "learningSwitch.understood":
    "I understand that lessons will take effect before anyone reads them.",
  "learningSwitch.confirm": "Turn on",
  "learningSwitch.appliedTitle": "Applied on their own",
  "learningSwitch.seen":
    "Mistake seen on {days} different days. Applied on {date}.",
  "learningSwitch.switchOff": "Switch off",
  "learningSwitch.switchOffAria": "Switch off lesson {code}",
  "learningSwitch.withdrawn":
    "Lesson {code} is switched off. The change that was waiting for it ({change}) is withdrawn too: there is nothing left to approve.",
  "learningSwitch.loadError": "Could not read this setting.",
  "learningSwitch.saveError": "Could not save this change.",
  "learningSwitch.paused":
    'Paused: not used while this is not set to "Apply alone". Used again if you turn it on again.',
  "learningSwitch.unreachable":
    "FreeDuet cannot reach the service that keeps this setting. Start FreeDuet again with its start script (scripts/start.sh, or the launcher on Windows), then reload this page.",
  // D435-learning-switch-end
  // D451-learned-skills
  "learnedSkills.title": "Learned skills",
  "learnedSkills.description":
    "Skills made from your notes. Nothing is used until you approve it.",
  "learnedSkills.empty":
    "No learned skills yet. Iris proposes one when five of your notes are about the same kind of work.",
  "learnedSkills.loadError":
    "FreeDuet could not load your learned skills. Reload the page.",
  "learnedSkills.setting": "Let me approve a skill that did not pass",
  "learnedSkills.warningLead": "The check said no, and you can still say yes.",
  "learnedSkills.warningAria": "Warning",
  "learnedSkills.warningWrong":
    "A skill that did not pass may hold steps that your notes do not support, or that they contradict.",
  "learnedSkills.warningRead":
    "Read every step and every quote before you approve one.",
  "learnedSkills.warningAccess":
    "It gives no new tool and no new permission; what asks you now still asks you.",
  "learnedSkills.understood": "I understand",
  "learnedSkills.turnOn": "Turn on",
  "learnedSkills.atTheComputer":
    "You can change this only at the computer FreeDuet runs on.",
  "learnedSkills.cannotActivate":
    "This installation cannot tell you apart from a member's computer, so nothing can be activated here.",
  "learnedSkills.needsSetting":
    "This skill did not pass the check. To approve it, first switch on “Let me approve a skill that did not pass”.",
  "learnedSkills.forMember": "For {name}",
  "learnedSkills.forTeam": "For the whole team",
  "learnedSkills.statusWaiting": "Waiting for your answer",
  "learnedSkills.statusWaitingRevision":
    "On, and a new version waits for your answer",
  "learnedSkills.statusOn": "On",
  "learnedSkills.statusOff": "Off",
  "learnedSkills.statusClosed": "Not approved",
  "learnedSkills.oldText": "Approved text",
  "learnedSkills.newText": "New text",
  "learnedSkills.whenToUse": "When to use:",
  "learnedSkills.ifFails": "If a step fails:",
  "learnedSkills.noQuote": "No exact quote from a note supports this step.",
  "learnedSkills.evidenceGone": "The evidence note is no longer available.",
  "learnedSkills.labelGrounded": "The quote supports the step",
  "learnedSkills.labelHallucinated": "The quote does not support the step",
  "learnedSkills.labelContradicted": "The notes say otherwise",
  "learnedSkills.checkedBy": "Checked by: {engine}",
  "learnedSkills.share": "Steps supported: {grounded} of {total} ({percent}%)",
  "learnedSkills.score": "Score: {score}",
  "learnedSkills.scores": "Score: {score}. Before: {previous}",
  "learnedSkills.reasonContradicted":
    "Did not pass: the notes contradict a step.",
  "learnedSkills.reasonNotGrounded":
    "Did not pass: fewer than 80% of the steps are supported.",
  "learnedSkills.reasonNoHigherScore":
    "Did not pass: the new text does not score higher than the old one.",
  "learnedSkills.reasonNoAnswer": "Not checked: no model answered.",
  "learnedSkills.reasonBadAnswer":
    "Not checked: the model's answer could not be read.",
  "learnedSkills.reasonBaseChanged":
    "Not checked: the approved text changed, so it has to be checked again.",
  "learnedSkills.use":
    "Once approved, these members use this by themselves on matching tasks that Iris hands to them for you. You can also pick it with / in a chat with them. It gives them no new tool and no new permission.",
  "learnedSkills.commandNote": "Learned skill: {title}",
  "learnedSkills.checking": "Being checked. This can take a few minutes.",
  "learnedSkills.approve": "Approve",
  "learnedSkills.approveAnyway": "Approve anyway",
  "learnedSkills.refuse": "No",
  "learnedSkills.recheck": "Check again",
  "learnedSkills.switchOff": "Switch off",
  "learnedSkills.switchOn": "Switch on",
  "learnedSkills.switchOffNote":
    "Switching it off stops new use. In a conversation where you picked it with /, the member can still read and follow it.",
  "learnedSkills.rollback": "Go back to this version",
  "learnedSkills.delete": "Delete",
  "learnedSkills.deleteTitle": "Delete this skill?",
  "learnedSkills.deleteBody":
    "“{title}” is deleted with all its versions and their quotes. This cannot be undone. What stays: the name of its kind of work on the notes it was sorted from, the draft Iris wrote in your conversation with her, with its quotes, and a fingerprint of the kind with the date, so that it is not proposed again right away. Members stop using it. A conversation where it was used can still hold its text. In a conversation where you picked it with /, the member can still read and follow it.",
  "learnedSkills.history": "Other versions ({count})",
  "learnedSkills.version": "Version {number}",
  "learnedSkills.stateProposed": "Waiting",
  "learnedSkills.stateActive": "Approved",
  "learnedSkills.stateSuperseded": "Replaced",
  "learnedSkills.stateRefused": "Refused by you",
  "learnedSkills.stateNotChecked": "Not checked",
  "learnedSkills.stateDidNotPass": "Did not pass",
  "learnedSkills.stateWithdrawn":
    "Withdrawn: a note it used was deleted or changed",
  "learnedSkills.errorGone": "This skill is no longer there.",
  "learnedSkills.errorChanged": "This skill has changed. Read it again.",
  "learnedSkills.errorStale":
    "The approved text changed after this version was checked. Nothing was activated: it has to be checked again.",
  "learnedSkills.errorVerdict":
    "The check of this version changed after you read it. Nothing was activated: read it again.",
  "learnedSkills.errorTrail":
    "The record of this action could not be written, so nothing was changed. Try again.",
  "learnedSkills.errorSave": "That did not work. Try again.",
  // D451-learned-skills-end
  // D506-opening-start
  "opening.label": "What waits for you",
  "opening.waitingNamed": "Waiting for you, {name}",
  "opening.toDecide": "to decide",
  "opening.first": "First request: {ago}",
  "opening.more": "See all in Tasks ({count})",
  "opening.review": "Review",
  "opening.reviewNamed": "Review: {title}",
  "opening.answerButton": "Answer",
  "opening.back": "Back",
  "opening.toChat": "Open the conversation",
  "opening.setting.title": "When you open Chat",
  "opening.setting.description":
    "If something waits for your OK, Chat can show it first, large. The choice is kept in this browser.",
  "opening.setting.lake": "With the lake",
  "opening.setting.plain": "Plain",
  "opening.setting.off": "The conversation",
  "opening.answer.title": "Emails, payments and other actions",
  "opening.answer.reviewHint":
    "You read each one before you allow it. Only tidying your mail can be allowed at once.",
  "opening.answer.directHint":
    "Allow once is on the first screen, also for replies to emails. New emails, and what is asked every time, still open first. What is sent cannot be taken back.",
  "opening.answer.review": "Read first",
  "opening.answer.direct": "Allow at once",
  // D506-opening-end
} satisfies Entries;

export type MessageId = keyof typeof EN;
