// Part of the AgentsGlass prototype; see AgentsGlass.swift for build, run and capture instructions.

import SwiftUI
import UIKit

// MARK: - Self-test

@MainActor func selfTest() -> Bool {
    var ok = true
    func check(_ name: String, _ c: Bool) { print((c ? "PASS " : "FAIL ") + name); if !c { ok = false } }

    // 001 browse
    let m1 = Model()
    check("001 chats are newest used first", m1.sortedChats.map(\.id) == [11, 12, 13, 14])
    check("001 agent subtitle: address, Container, command", sampleAgents.map(\.subtitle) == ["Container", "ws://build.example.com:5424/acp", "/usr/local/bin/helper-acp"])
    check("001 initials from the name", initials("Claude Code") == "CC" && initials("helper") == "H" && initials("") == "?")
    check("001 relative times", ago(0) == "now" && ago(5) == "5 min" && ago(120) == "2 h" && ago(30 * 60) == "Yesterday" && ago(3 * 24 * 60) == "3 d")
    check("001 chat list shows at most 200", { let m = Model(); m.chats = (0..<250).map { Chat(id: $0, title: "c\($0)", agent: 1, updated: $0) }; return m.sortedChats.count == 200 && m.sortedChats.first?.id == 249 }())
    check("001 empty: no chat open and no agents", { let m = Model(); m.apply(script: "empty"); return m.agents.isEmpty && m.chats.isEmpty && m.openChat == nil }())
    check("001 a removed agent's chat still names something", { let m = Model(); m.chats.append(Chat(id: 50, title: "x", agent: 99, updated: 1)); return m.agentName(m.chats.last!) == "Removed agent" }())

    // 002 add: type first
    let m2 = Model(); m2.startAdd()
    check("002 add opens the type picker with three types", m2.picker && Kind.allCases.count == 3 && m2.form == nil)
    m2.chooseType(.container)
    check("002 choosing a type opens its form and closes the picker", !m2.picker && m2.form?.kind == .container && m2.form?.editing == nil)
    check("002 default folders: / remote, /workspace container, none for program", AgentForm(kind: .remote).folder == "/" && AgentForm(kind: .container).folder == "/workspace" && AgentForm(kind: .program).folder == "")
    check("002 save is off until the name and required fields are filled", !m2.canSave)
    check("002 required fields per type", !requiredFilled(AgentForm(kind: .remote)) && { var f = AgentForm(kind: .remote); f.name = "a"; f.url = "ws://h/x"; return requiredFilled(f) }()
          && { var f = AgentForm(kind: .container); f.name = "a"; f.image = "i"; return !requiredFilled(f) }() && { var f = AgentForm(kind: .container); f.name = "a"; f.image = "i"; f.command = "c"; return requiredFilled(f) }()
          && { var f = AgentForm(kind: .program); f.name = "a"; f.command = "c"; f.folder = "/x"; return requiredFilled(f) }() && { var f = AgentForm(kind: .program); f.name = "a"; f.command = "c"; f.folder = ""; return !requiredFilled(f) }())
    check("002 a blank name alone is not an error (it only gates Save)", formIssue(AgentForm(kind: .remote)) == nil)
    check("002 name over 80 refused", { var f = AgentForm(kind: .remote); f.name = String(repeating: "n", count: 81); return formIssue(f)?.field == .name }() && { var f = AgentForm(kind: .remote); f.name = String(repeating: "n", count: 80); return formIssue(f) == nil }())
    check("002 picture types: PNG, JPEG, WebP only", pictureIssue("a.png") == nil && pictureIssue("a.JPG") == nil && pictureIssue("a.webp") == nil && pictureIssue("a.svg") != nil && pictureIssue("a") != nil)

    // 003 remote
    check("003 ws and wss accepted", addressIssue("ws://example.com:5424/acp") == nil && addressIssue("wss://example.com/acp") == nil && addressIssue("WS://x.io") == nil)
    check("003 http refused with an example", addressIssue("http://example.com")?.contains("ws://example.com:5424/acp") == true)
    check("003 embedded user and password refused and say where the token goes", addressIssue("ws://sam:pw@host/acp")?.contains("Token") == true && addressIssue("ws://sam@host")?.contains("Token") == true)
    check("003 no host refused", addressIssue("ws://") != nil && addressIssue("ws:///path") != nil)
    check("003 address over 2000 refused", addressIssue("ws://h/" + String(repeating: "a", count: 2000)) != nil)
    check("003 token over 4000 refused", { var f = AgentForm(kind: .remote); f.token = String(repeating: "t", count: 4001); return formIssue(f)?.field == .token }())
    check("003 first problem only, in field order", { var f = AgentForm(kind: .remote); f.name = String(repeating: "n", count: 81); f.url = "http://x"; return formIssue(f)?.field == .name }())
    let m3 = Model(); m3.chooseType(.remote); m3.form!.name = "Bot"; m3.form!.url = "ws://b.example.com/acp"; m3.form!.token = "fake-token-0000"
    check("003 save enabled when valid", m3.canSave)
    m3.saveForm()
    check("003 saved agent appears and the form closes", m3.agents.last?.name == "Bot" && m3.agents.last?.hasToken == true && m3.form == nil)
    check("003 the token value is not kept on the agent record", !String(describing: m3.agents.last!).contains("fake-token-0000"))
    let m3b = Model(); m3b.startEdit(2)
    check("003 token placeholder is Unchanged when one is kept, None otherwise", m3b.form!.hadToken && AgentForm(kind: .remote).hadToken == false)
    m3b.form!.removeToken = true; m3b.saveForm()
    check("003 Remove Token clears it", m3b.agent(2)?.hasToken == false)
    let m3c = Model(); m3c.startEdit(2); m3c.form!.name = "Build Bot 2"; m3c.saveForm()
    check("003 editing without touching the token keeps it", m3c.agent(2)?.hasToken == true)

    // 004 container
    let m4 = Model(); m4.chooseType(.container); m4.form!.name = "Coder"; m4.form!.image = "node:22"; m4.form!.command = "agent"
    check("004 save enabled with name, image and command", m4.canSave)
    check("004 skills folder defaults to /root/.claude/skills", m4.form!.skillsDir == "/root/.claude/skills")
    m4.form!.folder = "workspace"
    check("004 relative work folder refused with an example", formIssue(m4.form!)?.field == .folder && formIssue(m4.form!)!.text.contains("/workspace"))
    m4.form!.folder = "/workspace"; m4.saveForm()
    check("004 container agent saved with its image", m4.agents.last?.image == "node:22" && m4.agents.last?.kind == .container)

    // 005 program
    let m5 = Model(); m5.chooseType(.program); m5.form!.name = "Helper"; m5.form!.command = "helper"
    check("005 folder is required for a program", !m5.canSave)
    m5.form!.folder = "/nowhere/at/all"
    check("005 a folder that does not exist passes the format check", m5.canSave && formIssue(m5.form!) == nil)
    m5.saveForm()
    check("005 Save reports a missing folder in the form footer and stays open", m5.form != nil && m5.issue?.field == .folder && m5.issue!.text.contains("/nowhere/at/all") && !m5.agents.contains { $0.name == "Helper" })
    m5.form!.folder = "/Users/sam/Projects"; m5.form!.serverIssue = nil; m5.saveForm()
    check("005 an existing folder saves", m5.agents.contains { $0.name == "Helper" } && m5.form == nil)

    // 006 edit
    let m6 = Model(); m6.startEdit(1)
    check("006 edit opens the agent's own values and cannot change type", m6.form?.kind == .container && m6.form?.name == "Claude Code" && m6.form?.editing == 1 && m6.form?.title == "Edit Agent")
    check("006 an untouched edit is not dirty", !m6.dirty)
    m6.form!.name = "Claude Code 2"; m6.saveForm()
    check("006 saving edits the agent in place", m6.agent(1)?.name == "Claude Code 2" && m6.agents.count == 3 && m6.chats.count == 4)
    check("006 editing keeps the agent's chats", m6.chats.filter { $0.agent == 1 }.count == 2)
    check("006 edit is reachable from the chat menu and the row", { let m = Model(); m.open(11); m.menu = true; m.startEdit(m.current!.id); return m.form?.editing == 1 && !m.menu }())

    // 007 remove
    check("007 container message names chats, containers, volumes and the image", removeAgentMessage(.container).contains("containers") && removeAgentMessage(.container).contains("volumes") && removeAgentMessage(.container).contains("image stays"))
    check("007 remote and program keep chats readable", removeAgentMessage(.remote).contains("readable") && removeAgentMessage(.program).contains("readable") && removeAgentMessage(.remote) == removeAgentMessage(.program))
    let m7 = Model(); m7.open(12); m7.removeAgent(2)
    check("007 removing a remote agent keeps its chats", m7.agent(2) == nil && m7.chats.contains { $0.id == 12 } && m7.transcripts[12] != nil)
    let m7b = Model(); m7b.removeAgent(1)
    check("007 removing a container agent deletes its chats", m7b.chats.map(\.id) == [12, 13] && m7b.transcripts[11] == nil && m7b.transcripts[14] == nil)
    check("007 removal closes the form and returns to the sidebar", m7b.form == nil && m7b.column == .sidebar)

    // 008 discard
    let m8 = Model(); m8.startEdit(2); m8.cancelForm()
    check("008 cancel on an untouched form leaves at once", m8.form == nil && !m8.discard)
    m8.startEdit(2); m8.form!.name += "!"; m8.cancelForm()
    check("008 cancel on a changed form asks", m8.form != nil && m8.discard)
    m8.discard = false; check("008 Keep Editing keeps the changes", m8.form!.name.hasSuffix("!"))
    m8.cancelForm(); m8.closeForm()
    check("008 Discard Changes leaves the agent unchanged", m8.form == nil && m8.agent(2)?.name == "Build Bot")
    let m8b = Model(); m8b.startAdd(); m8b.chooseType(.remote); m8b.cancelForm()
    check("008 a new blank form leaves without asking", m8b.form == nil && !m8b.discard)

    // 009 start a chat
    let m9 = Model(); m9.startBlank(3)
    check("009 tapping an agent opens a blank chat and creates nothing", m9.blankAgent == 3 && m9.openChat == nil && m9.chats.count == 4 && m9.column == .detail)
    check("009 a blank chat has no stored chat yet and shows the New chat title", m9.chat == nil && m9.current?.id == 3 && defaultTitle == "New chat")
    m9.startBlank(2); check("009 a second blank chat replaces the first, still none created", m9.blankAgent == 2 && m9.chats.count == 4)
    check("009 opening an existing chat clears the blank one", { m9.open(13); return m9.blankAgent == nil && m9.openChat == 13 }())

    // 010 send
    let m10 = Model(); m10.startBlank(3); m10.composer = "   "; m10.send()
    check("010 blank message says Write something first and creates nothing", m10.composerError == "Write something first." && m10.chats.count == 4 && !m10.streaming)
    m10.composer = "Summarise the open issues\nand group them by label"; m10.send()
    check("010 first message creates the chat, titled by its first line", m10.chat?.title == "Summarise the open issues" && m10.chats.count == 5 && m10.blankAgent == nil)
    check("010 the new chat is at the top of the list", m10.sortedChats.first?.id == m10.openChat)
    check("010 the message is in the transcript and the agent is working", m10.items == [.user("Summarise the open issues\nand group them by label")] && m10.streaming && m10.composer == "")
    check("010 title clipped to 48", chatTitle(String(repeating: "a", count: 60)).count == 48 && chatTitle(String(repeating: "a", count: 48)).count == 48 && chatTitle("short") == "short")
    check("010 title skips leading blank lines; empty falls back", chatTitle("\n\n  hello \nworld") == "hello" && chatTitle("  \n ") == defaultTitle)
    m10.reply("Here is a summary.")
    check("010 reply is appended and working ends", m10.items.last == .assistant("Here is a summary.") && !m10.streaming)
    let m10b = Model(); m10b.open(14); let before = m10b.chat!.updated; m10b.composer = "And the tests?"; m10b.send()
    check("010 a later message moves the chat to the top and keeps its title", m10b.sortedChats.first?.id == 14 && m10b.chat?.title == "Rename the settings module" && m10b.chat!.updated > before)
    check("010 transcripts group consecutive tools into one row", transcriptRows([.user("a"), .tool("x"), .tool("y"), .tool("z"), .assistant("b"), .tool("q")]).count == 4 && transcriptRows([.tool("x"), .tool("y")]) == [.tools(["x", "y"], 0)])
    check("010 a lone tool stays a row of its own", transcriptRows([.tool("x"), .assistant("b")]) == [.tools(["x"], 0), .item(.assistant("b"), 1)])
    check("010 the sample transcript shows its 3 tools as one row", transcriptRows(sampleTranscripts[11]!).filter { if case .tools = $0 { return true } else { return false } }.count == 1)

    // 011 permission
    let m11 = Model(); m11.open(11)
    check("011 the open request is pending", m11.pendingPermission)
    let k11 = m11.currentRequest!.key; m11.arm(k11); m11.answer("once", key: k11)
    check("011 choosing records the option and ends the request", !m11.pendingPermission && { if case .permission(let p) = m11.items.last! { return p.chosen == "once" } else { return false } }())
    check("011 the agent's options are offered as given (allow and refuse)", { if case .permission(let p) = sampleTranscripts[11]!.last! { return p.options.map(\.label) == ["Allow Once", "Always Allow", "Refuse"] && p.options.last?.allow == false } else { return false } }())

    // 012 stop
    let m12 = Model(); m12.open(12); m12.composer = "go"; m12.send(); m12.stop()
    check("012 Stop ends working, keeps what was said and notes that it stopped", !m12.streaming && m12.items.count == 4 && m12.items.contains(.user("go")) && m12.items.last == .note("You stopped the agent."))

    // 013 come back
    check("013 a chat reopens with its transcript", { let m = Model(); m.open(11); return m.items.count == sampleTranscripts[11]!.count }())
    check("013 a chat with no stored items opens empty rather than failing", { let m = Model(); m.open(13); return m.items.isEmpty && m.chat?.title != nil }())

    // 014 delete chat
    check("014 container chats mention container and data", deleteChatMessage(.container).contains("container") && deleteChatMessage(.container).contains("data"))
    check("014 other chats do not mention a container", !deleteChatMessage(.remote).contains("container") && !deleteChatMessage(.program).contains("container"))
    let m14 = Model(); m14.open(12); m14.requestDeleteChat(12); m14.confirmDeleteChat(12)
    check("014 deleting removes the chat and its transcript and returns to the list", !m14.chats.contains { $0.id == 12 } && m14.transcripts[12] == nil && m14.openChat == nil && m14.column == .sidebar)
    let m14b = Model(); m14b.open(11); m14b.requestDeleteChat(11); m14b.confirmDeleteChat(11)
    check("014 background work asks a second question first and keeps the chat", m14b.alert == .stopWork(11) && m14b.chats.contains { $0.id == 11 })
    m14b.deleteChat(11); check("014 confirming the second question deletes", !m14b.chats.contains { $0.id == 11 } && m14b.alert == nil)
    let m14c = Model(); m14c.open(11); m14c.requestDeleteChat(11); m14c.cancelAlert()
    check("014 cancelling changes nothing", m14c.chats.count == 4 && m14c.openChat == 11)

    // 015 env and MCP
    check("015 env names must be unique", envIssue([EnvRow(name: "A", value: "1"), EnvRow(name: "A", value: "2")])?.contains("A") == true && envIssue([EnvRow(name: "A", value: "1"), EnvRow(name: "B", value: "2")]) == nil)
    check("015 a keychain row needs service and account", envIssue([EnvRow(name: "K", keychain: true, service: "github")]) != nil && envIssue([EnvRow(name: "K", keychain: true, service: "github", account: "sam")]) == nil)
    check("015 a value with no name is refused; an empty row is ignored", envIssue([EnvRow(name: "", value: "x")]) != nil && envIssue([EnvRow()]) == nil)
    check("015 MCP names unique", mcpIssue([McpServer(name: "a", command: "x"), McpServer(name: "a", command: "y")]) != nil && mcpIssue([McpServer(name: "a", command: "x"), McpServer(name: "b", command: "y")]) == nil)
    check("015 stdio needs a command; http needs an http(s) address", mcpIssue([McpServer(name: "a")]) != nil && mcpIssue([McpServer(name: "a", stdio: false, url: "ftp://x")]) != nil && mcpIssue([McpServer(name: "a", stdio: false, url: "https://x/mcp")]) == nil)
    check("015 remote agents do not take environment rows", { var f = AgentForm(kind: .remote); f.env = [EnvRow(name: "A", value: "1"), EnvRow(name: "A", value: "2")]; return formIssue(f) == nil }())
    check("015 sample keychain row shows service and account, never a value", sampleAgents[0].env[1].keychain && sampleAgents[0].env[1].value.isEmpty)

    // 016 skills
    let m16 = Model(); m16.chooseType(.container); m16.form!.name = "S"; m16.form!.image = "i"; m16.form!.command = "c"; m16.form!.skills = ["triage"]; m16.saveForm()
    check("016 chosen skills are saved on a container agent", m16.agents.last?.skills == ["triage"])
    let m16b = Model(); m16b.chooseType(.remote); m16b.form!.name = "R"; m16b.form!.url = "ws://h/a"; m16b.form!.skills = ["triage"]; m16b.saveForm()
    check("016 other types never keep skills or an image", m16b.agents.last?.skills == [])

    // 017 Docker
    let m17 = Model(); m17.dockerUp = false
    check("017 only container agents need Docker", m17.engineDown(.container) && !m17.engineDown(.remote) && !m17.engineDown(.program) && !m17.engineDown(nil))
    m17.startBlank(1); m17.composer = "hi"; m17.send()
    check("017 sending to a container agent with Docker down is refused and says why", m17.composerError?.contains("Docker") == true && m17.chats.count == 4)
    m17.startBlank(2); m17.composer = "hi"; m17.send()
    check("017 a remote agent chats with Docker down", m17.chats.count == 5 && m17.composerError == nil)
    m17.chooseType(.container); m17.form!.name = "C"; m17.form!.image = "i"; m17.form!.command = "c"
    check("017 a container form cannot be saved with Docker down", !m17.canSave)
    m17.chooseType(.remote); m17.form!.name = "R"; m17.form!.url = "ws://h/a"; check("017 a remote form can", m17.canSave)

    // 018 failure
    let m18 = Model(); m18.apply(script: "loadfail"); check("018 a load failure is shown with Retry and clears on retry", m18.loadFailed && { m18.retry(); return !m18.loadFailed }())
    check("018 a save refused by the machine keeps what was typed", { let m = Model(); m.chooseType(.program); m.form!.name = "P"; m.form!.command = "c"; m.form!.folder = "/missing"; m.saveForm(); return m.form?.name == "P" && m.form?.folder == "/missing" && m.dirty }())


    // review round 1
    let mo = Model(); mo.apply(script: "orphan")
    check("007 a removed agent's chat stays openable, read-only, and can be deleted", mo.orphan && mo.current == nil && !mo.items.isEmpty && { mo.deleteChat(12); return mo.chat == nil }())
    let md1 = Model(); md1.startBlank(1); md1.composer = "draft a"; md1.open(12)
    check("010 a draft stays with its own chat", md1.composer == "" && { md1.startBlank(1); return md1.composer == "draft a" }() && { md1.composer = ""; md1.open(12); md1.composer = "b"; md1.open(11); md1.open(12); return md1.composer == "b" }())
    let mw = Model(); mw.open(12); mw.composer = "x"; mw.send(); mw.composer = "y"; mw.send()
    check("010 a second message is not sent while the agent works", mw.items.filter { if case .user = $0 { return true } else { return false } }.count == 2 && mw.composer == "y")
    let mp = Model(); mp.open(11); mp.transcripts[11]!.append(.permission(PermissionRequest(title: "Second?", detail: "ls", options: [PermissionOption(id: "ok", label: "Allow Once", allow: true)])))
    let firstIdx = mp.items.count - 2, secondIdx = mp.items.count - 1
    mp.selectNextRequest(); let kp = mp.currentRequest!.key; mp.arm(kp); mp.answer("ok", key: kp)
    check("011 choosing answers the request that was tapped, not the last one", { if case .permission(let p) = mp.items[firstIdx], p.chosen == nil { return true } else { return false } }() && { if case .permission(let p) = mp.items[secondIdx] { return p.chosen == "ok" } else { return false } }())
    let mq = Model(); mq.open(11); mq.transcripts[11]!.append(.assistant("later")); mq.transcripts[11]!.append(.tool("x"))
    check("011 a request stays pending however many items follow it", mq.pendingPermission)
    mq.composer = "hello"; mq.send()
    check("011 a pending request counts as waiting: no send, and Stop is offered", mq.waiting && mq.items.last == .tool("x"))
    mq.stop()
    check("012 Stop with a request waiting marks it stopped", !mq.pendingPermission && !mq.waiting && mq.items.contains { if case .permission(let p) = $0 { return p.chosen == "__stopped" } else { return false } })
    let mt = Model(); mt.open(12); mt.composer = "go"; mt.send(); mt.timeout()
    check("010 giving up on a silent agent ends working and says so, keeping the message", !mt.streaming && mt.items.contains(.user("go")) && { if case .note(let s) = mt.items.last! { return s.contains("didn’t answer") } else { return false } }())
    let mf = Model(); mf.open(11); mf.freshSession()
    check("013 a fresh session is announced in the chat", { if case .note(let s) = mf.items.last! { return s.contains("afresh") } else { return false } }())
    let mdm = Model(); mdm.open(12); mdm.composer = "go"; mdm.send(); mdm.deleteChat(12)
    check("014 deleting the open chat mid-turn ends the work indicator", !mdm.streaming && mdm.openChat == nil && mdm.composer == "")
    let mtk = Model(); mtk.startEdit(2); mtk.form!.removeToken = true; mtk.form!.token = "fake-new-token"; mtk.saveForm()
    check("003 Remove Token then typing a new one keeps the new one", mtk.agent(2)?.hasToken == true)
    check("015 form errors follow the order the sections are drawn (environment before folder)", { var f = AgentForm(kind: .container); f.folder = "x"; f.env = [EnvRow(name: "A", value: "1"), EnvRow(name: "A", value: "2")]; return formIssue(f)?.field == .env }())
    check("015 an MCP address with no host is refused", mcpIssue([McpServer(name: "a", stdio: false, url: "https://")]) != nil && mcpIssue([McpServer(name: "a", stdio: false, url: "http://:80/x")]) != nil)
    check("003 an address with a port but no host is refused", addressIssue("ws://:5424/acp") != nil && addressIssue("ws://h:5424/acp") == nil)
    let mb = Model(); mb.startBlank(3); mb.composer = "   "; mb.send()
    check("010 a blank send clears the spaces so the placeholder returns", mb.composer == "" && mb.composerError == "Write something first.")
    check("001 the details popover is per agent and clears when a chat starts", { let m = Model(); m.info = 2; m.startBlank(3); return m.info == nil }())

    // long content (decision 013): the rules, the fixtures that exercise them, and what the engine can measure.
    // What the self-test cannot measure is how SwiftUI wraps and cuts text; the images show it.
    check("013 the rules: prose wraps; names and titles are cut at the end; paths, addresses, tool rows and image names in the middle; code, tables and commands scroll in their box; fields scroll their own text",
          fit(.message) == .wrap && fit(.thought) == .wrap && fit(.planStep) == .wrap && fit(.note) == .wrap
          && fit(.chatTitle) == .ellipsisTail && fit(.agentName) == .ellipsisTail
          && fit(.filePath) == .ellipsisMiddle && fit(.address) == .ellipsisMiddle && fit(.toolRow) == .ellipsisMiddle && fit(.imageName) == .ellipsisMiddle
          && fit(.codeBlock) == .scrollInside && fit(.table) == .scrollInside && fit(.command) == .scrollInside && fit(.fieldText) == .scrollsOwn)
    check("013 every kind of content has a rule, and none of them widens the page", Content.allCases.count == 14 && Content.allCases.allSatisfy { [.wrap, .ellipsisTail, .ellipsisMiddle, .scrollInside, .scrollsOwn].contains(fit($0)) })
    let longReply = longTranscript.compactMap { item -> [Block]? in if case .assistant(let t) = item { return blocks(of: t) } else { return nil } }.first ?? []
    func isCode(_ b: Block) -> Bool { if case .code = b { return true } else { return false } }
    func isTable(_ b: Block) -> Bool { if case .table = b { return true } else { return false } }
    func isProse(_ b: Block) -> Bool { switch b { case .paragraph, .bullets, .heading: return true; default: return false } }
    check("013 a reply with a fenced code block and a table has one of each, and both scroll inside their box", longReply.filter(isCode).count == 1 && longReply.filter(isTable).count == 1 && longReply.filter { isCode($0) || isTable($0) }.allSatisfy { $0.fit == .scrollInside })
    check("013 prose, headings and bullets in a reply wrap", !longReply.filter(isProse).isEmpty && longReply.filter(isProse).allSatisfy { $0.fit == .wrap })
    check("013 a table row is not read as prose", blocks(of: "| a | b |\n| - | - |\n| 1 | 2 |\nafter").map { $0.fit } == [.scrollInside, .wrap])
    check("013 a tool row cuts only the first tool: one tool is cut whole, a group keeps its count and 'and N more'", toolSummary(["Read x"]) == ("", "Read x", "") && toolSummary(["a", "b", "c"]) == ("3 tools: ", "a", " and 2 more") && toolSummary([]) == ("", "", ""))
    check("013 the long fixtures sit at the limits, not past them", longAgentName.count == Limits.name && longAddress.count <= Limits.url && longChat.title.count <= Limits.title && longChat.title.count > 40 && longUrl.count > 100 && longWord.count > 80)
    check("013 a wide code line needs to scroll at the narrowest width (360 less 16 margins and 12 box padding each side)", needsScroll(wideCodeLine, size: 15, container: 360 - 32 - 24) && !needsScroll("npm test", size: 15, container: 360 - 32 - 24))
    check("013 a long command in a permission request needs to scroll; a short one does not", needsScroll(longPermissionCommand, size: 13, container: 360 - 32 - 28 - 16) && !needsScroll("npm test", size: 13, container: 360 - 32 - 28 - 16))
    check("013 a long path in a changed-file row is wider than the row, so the row cuts it in the middle", monoWidth(longPath, size: 13) > 360 - 32 - 24 - 32 - 60)
    check("013 the composer's placeholder names a short agent, says 'the agent' past 28 characters so the composer never grows, and keeps 'or stop' whole", composerPlaceholder(agent: "Build Bot", answering: false) == "Message Build Bot" && composerPlaceholder(agent: longAgentName, answering: false) == "Message the agent"
          && composerPlaceholder(agent: String(repeating: "a", count: 28), answering: false).hasPrefix("Message a") && composerPlaceholder(agent: longAgentName, answering: true) == "Answer the request above, or stop")
    let mlc = Model(); mlc.apply(script: "longcontent")
    check("013 longcontent opens the long chat with the long agents beside the usual ones", mlc.openChat == 19 && mlc.agents.count == 5 && mlc.agent(21)?.name == longAgentName && mlc.chat?.agent == 21 && mlc.column == .detail)
    check("013 the usual state has none of it", Model().agents.count == 3 && Model().chats.count == 4 && Model().transcripts[19] == nil && !Model().agents.contains { $0.name == longAgentName })
    check("013 the long transcript has the content kinds the rule covers: a message with a URL and an unbroken word, a thought, tool rows, a changed file and a pending request",
          longTranscript.contains { if case .user(let t) = $0 { return t.contains(longUrl) && t.contains(longWord) } else { return false } } && longTranscript.contains { if case .thought = $0 { return true } else { return false } }
          && longTranscript.contains { if case .file = $0 { return true } else { return false } } && mlc.pendingPermission && transcriptRows(longTranscript).filter { if case .tools = $0 { return true } else { return false } }.count == 2)
    let mlf = Model(); mlf.apply(script: "longcontent,edit:21")
    check("013 the long container agent's form opens with every long value kept whole (the fields cut or scroll them; nothing is shortened)", mlf.form?.name == longAgentName && mlf.form?.image == longImage && mlf.form?.command == longCommand && mlf.form?.env.first?.value == longUrl)


    // 014: the composer defaults to the oldest waiting request; the next one then takes its place
    let mg = Model(); mg.open(11); mg.transcripts[11]!.append(.permission(PermissionRequest(title: "Second?", detail: "ls", options: [PermissionOption(id: "ok", label: "Allow Once", allow: true)])))
    let w0 = mg.waitingRequests
    check("D014 the queue lists the oldest request first", w0.count == 2 && w0[0] < w0[1])
    let g1 = mg.currentRequest!.key; mg.arm(g1); mg.answer("once", key: g1)
    check("D014 answering the first leaves the second waiting, and it moves into the composer", mg.waitingRequests == [w0[1]] && mg.waiting)
    let g2 = mg.currentRequest!.key; mg.arm(g2); mg.answer("ok", key: g2)
    check("D014 with nothing left to answer the composer is the message field again", mg.waitingRequests.isEmpty && !mg.pendingPermission)

    // review round 2: per-request arming with a stable identity, stale taps, emphasis, and navigating to queued requests
    func waitingChoice(_ m: Model, _ i: Int) -> String? { if case .permission(let p) = m.items[i] { return p.chosen } else { return nil } }
    let second = Item.permission(PermissionRequest(title: "Second?", detail: "ls", options: [
        PermissionOption(id: "once", label: "Allow Once", allow: true, kind: .allowOnce), PermissionOption(id: "no", label: "Refuse", allow: false, kind: .rejectOnce)]))
    let ma = Model(); ma.open(11); let ka = ma.currentRequest!.key, ia = ma.currentRequest!.index
    check("D014 a tap before the request is armed does nothing", !ma.answer("once", key: ka) && waitingChoice(ma, ia) == nil)
    ma.arm(ka)
    check("D014 once armed, the bar answers its request and disarms", ma.answer("once", key: ka) && waitingChoice(ma, ia) == "once" && ma.armedKey == nil)
    check("D014 a late second tap on an answered request changes nothing", !ma.answer("no", key: ka) && waitingChoice(ma, ia) == "once")
    let mc = Model(); mc.open(11); mc.transcripts[11]!.append(second)
    let c1 = mc.currentRequest!.key; mc.arm(c1); mc.answer("once", key: c1)
    let c2 = mc.currentRequest!.key
    check("D014 consecutive requests have their own identity, and the next one starts unarmed", c1 != c2 && mc.armedKey == nil && !mc.answer("once", key: c2) && mc.pendingPermission)
    check("D014 the bar's pause ending for a request it no longer shows arms nothing", { mc.arm(c1); return mc.armedKey == nil }())
    let mx = Model(); mx.chats.append(Chat(id: 30, title: "Copy", agent: 1, updated: 1)); mx.transcripts[30] = sampleTranscripts[11]
    mx.open(11); let x11 = mx.currentRequest!.key; mx.arm(x11); mx.open(30)
    check("D014 the same place in another chat is another request: switching chats disarms, and the old key answers nothing",
          mx.currentRequest!.key != x11 && mx.armedKey == nil && !mx.answer("once", key: x11) && mx.pendingPermission && mx.transcripts[11] == sampleTranscripts[11])
    let mo2 = Model(); mo2.open(11); let ko = mo2.currentRequest!.key; mo2.arm(ko)
    check("D014 an option the request did not offer is refused", !mo2.answer("bogus", key: ko) && mo2.pendingPermission)
    mo2.stop()
    check("012 Stop disarms the bar, so a tap after it does nothing", mo2.armedKey == nil && !mo2.answer("once", key: ko))
    let once = PermissionOption(id: "once", label: "Allow Once", allow: true, kind: .allowOnce), always = PermissionOption(id: "always", label: "Always Allow", allow: true, kind: .allowAlways)
    let no = PermissionOption(id: "no", label: "Refuse", allow: false, kind: .rejectOnce), vague = PermissionOption(id: "yes", label: "Yes", allow: true)
    func req(_ o: [PermissionOption]) -> PermissionRequest { PermissionRequest(title: "t", detail: "d", options: o) }
    check("011 only an option marked allow-once is filled, wherever the agent lists it", prominentOption(req([once, always, no])) == "once" && prominentOption(req([always, no, once])) == "once" && prominentOption(req([no, once])) == "once")
    check("011 a persistent allow is never filled, even as the only allow", prominentOption(req([always, no])) == nil && always.persistent && !once.persistent)
    check("011 an allow of unknown scope is not filled, and nothing is inferred from its label or place", prominentOption(req([vague, no])) == nil && prominentOption(req([PermissionOption(id: "x", label: "Allow Once", allow: true), no])) == nil)
    check("011 the samples mark their persistent option", { if case .permission(let p) = sampleTranscripts[11]!.last! { return p.options.filter(\.persistent).map(\.id) == ["always"] } else { return false } }())
    // review note 22807: choosing a specific queued request, and answering only it
    let mn = Model(); mn.open(11); mn.transcripts[11]!.append(second)
    let (n1, n2) = (mn.waitingRequests[0], mn.waitingRequests[1]); let k1 = mn.currentRequest!.key; mn.arm(k1)
    mn.selectNextRequest()
    check("D014 Next request moves the bar to the second request, answers nothing and disarms",
          mn.currentRequest!.index == n2 && mn.waitingRequests == [n1, n2] && mn.armedKey == nil && mn.requestPosition! == (1, 2))
    check("D014 after Next request, the first request's armed key or a stale arm answers nothing",
          !mn.answer("once", key: k1) && { mn.arm(k1); return mn.armedKey == nil }() && waitingChoice(mn, n1) == nil)
    let k2 = mn.currentRequest!.key
    check("D014 the selected request is unarmed until its own pause ends", !mn.answer("once", key: k2) && waitingChoice(mn, n2) == nil)
    mn.arm(k2)
    check("D014 brief task 4: answering the second request leaves the first waiting and unarmed",
          mn.answer("no", key: k2) && waitingChoice(mn, n2) == "no" && waitingChoice(mn, n1) == nil
          && mn.waitingRequests == [n1] && mn.currentRequest!.index == n1 && mn.armedKey == nil && mn.selectedRequest == nil)
    let wrapQueue = Model(); wrapQueue.open(11); wrapQueue.transcripts[11]!.append(second); wrapQueue.selectNextRequest(); wrapQueue.selectNextRequest()
    check("D014 Next request wraps back to the first", wrapQueue.currentRequest!.index == wrapQueue.waitingRequests[0])
    check("D014 with one request, Next request does nothing", { let m = Model(); m.open(11); let k = m.currentRequest!.key; m.arm(k); m.selectNextRequest(); return m.currentRequest!.key == k && m.armedKey == k }())
    check("D014 the selection is per chat: opening a chat or Stop clears it",
          { let m = Model(); m.open(11); m.transcripts[11]!.append(second); m.selectNextRequest(); m.open(11); return m.selectedRequest == nil && m.currentRequest!.index == m.waitingRequests[0] }()
          && { let m = Model(); m.open(11); m.transcripts[11]!.append(second); m.selectNextRequest(); m.stop(); return m.selectedRequest == nil && m.currentRequest == nil }())
    check("D014 the bar answers only when it can: not while Docker is down or for a removed agent's chat (the card then keeps the command)",
          { let m = Model(); m.open(11); let a = m.barAnswers; m.dockerUp = false; return a && !m.barAnswers }()
          && { let m = Model(); m.open(12); m.transcripts[12]!.append(second); let a = m.barAnswers; m.removeAgent(2); m.open(12); return a && !m.barAnswers }())

    // MR review: reselecting the open chat must not disarm it (its arming task would not run again)
    let rs = Model(); rs.open(11); rs.transcripts[11]!.append(second); rs.selectNextRequest(); rs.selectChat(12); rs.selectChat(11)
    let rk = rs.currentRequest!.key; rs.arm(rk); rs.column = .sidebar; rs.selectChat(11)
    check("D014 tapping the open chat's row keeps its arming and shows the detail", rs.armedKey == rk && rs.currentRequest!.key == rk && rs.column == .detail && rs.answer("once", key: rk))
    check("D014 selecting another chat still disarms; explicit open still reopens", { let m = Model(); m.open(11); let k = m.currentRequest!.key; m.arm(k); m.open(11); let a = m.armedKey == nil; m.arm(k); m.selectChat(12); return a && m.armedKey == nil }()
          && { let m = Model(); m.startBlank(2); m.composer = "x"; m.selectAgent(2); return m.blankAgent == 2 && m.composer == "x" }())
    // brief task 0: a request arrives while typing
    let ar = Model(); ar.apply(script: "chat:12,arrival"); ar.composer = " "; ar.scheduleArrival()
    check("D014 arrival waits for non-blank text", ar.arrivalChat == 12)
    ar.composer = "Please also"; ar.deliverArrival(to: 12)
    check("D014 an arrived request takes the bar unarmed and keeps the draft", ar.barAnswers && ar.armedKey == nil && ar.composer == "Please also")
    check("D014 an arrival for a chat no longer open does nothing", { let m = Model(); m.open(12); m.open(14); let n = m.transcripts[12]!.count; m.deliverArrival(to: 12); return m.transcripts[12]!.count == n }())
    check("F020 a Fleet address with credentials says so without naming a Token field", { var f = AgentForm(kind: .remote); f.name = "a"; f.url = "ws://u:p@h/acp"; let t = fleetFormIssue(f, stored: nil)?.text ?? ""; return t == fleetCredentialIssue && !t.contains("Token") }()
          && addressIssue("ws://u:p@h/acp")?.contains("Token") == true)

    // MR review round 4
    let once2 = PermissionOption(id: "once2", label: "Allow This Time", allow: true, kind: .allowOnce)
    check("011 with two allow-once options only the first, in the agent's order, is filled", prominentOption(req([always, once, once2])) == "once" && prominentOption(req([no, once2, once])) == "once2")
    let rb = Model(); rb.open(11); let rbk = rb.currentRequest!.key; rb.arm(rbk); let rbShown = rb.shown; rb.open(12); rb.open(11)
    check("D014 returning to a chat shows its request unarmed: the same key restarts its pause, and a tap right away does nothing",
          rb.currentRequest!.key == rbk && rb.armedKey == nil && rb.shown == rbShown + 2 && !rb.answer("once", key: rbk) && rb.pendingPermission
          && { rb.arm(rbk); return rb.answer("once", key: rbk) }())
    let cq = Model(); cq.open(11); cq.transcripts[11]!.append(second)
    let q1 = cq.currentRequest!.key; cq.arm(q1); let q1ok = cq.answer("once", key: q1); let q2 = cq.currentRequest!.key
    check("D014 consecutive requests: the second waits for its own arming, then is answered on the guarded path",
          q1ok && q1 != q2 && !cq.answer("no", key: q2) && { cq.arm(q2); return cq.answer("no", key: q2) }() && !cq.pendingPermission)
    let si = Model(); si.chooseType(.program); si.form!.name = "P"; si.form!.command = "c"; si.form!.folder = "/missing"; si.saveForm()
    let siDirty = si.dirty, siIssue = si.issue?.field
    si.form!.name = "P2"
    check("018 a Save refusal stays while other fields change", siIssue == .folder && si.issue?.field == .folder && siDirty)
    si.form!.folder = "/missing2"
    check("018 editing the refused field clears the refusal", si.form?.serverIssue == nil && si.issue == nil && si.canSave)
    si.form!.folder = "/Users/sam/Projects"; si.saveForm()
    check("018 the corrected form can be saved again", si.form == nil && si.agents.contains { $0.name == "P2" })
    check("008 a Save refusal alone does not make a form dirty", { let m = Model(); m.startEdit(3); m.form!.serverIssue = FormIssue(field: .folder, text: "x"); return !m.dirty }())
    check("D014 the launch script runs once for any number of scenes", { let m = Model(); launch(m, script: "chat:12"); launch(m, script: "chat:11"); return m.launched && m.openChat == 12 }())
    check("012 Stop is in the chat's menu only while the agent waits and the bar can't show it",
          { let m = Model(); m.open(11); let a = !m.stopInMenu; m.dockerUp = false; let b = m.stopInMenu; m.stop(); return a && b && !m.stopInMenu && !m.pendingPermission }()
          && { let m = Model(); m.open(12); m.streaming = true; m.removeAgent(2); m.open(12); m.streaming = true; return m.orphan && m.stopInMenu }()
          && { let m = Model(); m.open(14); m.dockerUp = false; return !m.stopInMenu }())

    // story 020: the remote-only Fleet variant (opt-in with `--keys fleet`)
    check("F020 the full pilot is the default: not Fleet, with all three kinds", !Model().fleet && Set(Model().agents.map(\.kind)) == Set(Kind.allCases))
    let fl = Model(); fl.apply(script: "fleet")
    check("F020 fleet shows remote registrations only, No Chats, and nothing open",
          fl.fleet && fl.agents.count == 4 && fl.agents.allSatisfy { $0.kind == .remote && !$0.hasToken && $0.folder.hasPrefix("/") }
          && fl.sortedChats.isEmpty && fl.openChat == nil && fl.blankAgent == nil && fl.column == .sidebar)
    check("F020 sample addresses are credential-free WebSocket addresses", fleetAgents.allSatisfy { !$0.url.contains("@") && ($0.url.hasPrefix("ws://") || $0.url.hasPrefix("wss://")) })
    fl.startBlank(32)
    check("F020 a row opens its registration's detail and creates no chat", fl.blankAgent == 32 && fl.current?.name == "Docs Writer" && fl.column == .detail && fl.chats.isEmpty)
    fl.composer = "hello"; fl.send()
    check("F020 the composer is disabled: nothing is sent and no chat is created", fl.chats.isEmpty && fl.openChat == nil && !fl.streaming && fl.composerError == nil)
    check("F020 the reason names the missing provider", fleetChatReason.contains("ACP provider"))
    check("F020 launch fleet,detail opens the first registration", { let m = Model(); m.apply(script: "fleet,detail"); return m.blankAgent == 31 && m.column == .detail }()
          && { let m = Model(); m.apply(script: "fleet,detail:33"); return m.current?.name == "Release Captain" }())
    check("F020 launch fleet,add opens the type picker with no form", { let m = Model(); m.apply(script: "fleet,add"); return m.fleet && m.picker && m.form == nil }())
    let fa = Model(); fa.apply(script: "fleet"); fa.startAdd()
    check("F020 the picker explains Container and Program and only Remote opens an editor",
          fleetUnavailableReason(.remote) == nil && fleetUnavailableReason(.container) != nil && fleetUnavailableReason(.program) != nil
          && { fa.chooseType(.container); return fa.form == nil && fa.picker }() && { fa.chooseType(.program); return fa.form == nil }()
          && { fa.chooseType(.remote); return fa.form?.kind == .remote && !fa.picker }())
    check("F020 outside Fleet every type still opens", { let m = Model(); m.chooseType(.program); return m.form?.kind == .program }())
    fa.form!.name = "Ops Agent"; fa.form!.url = "wss://ops.example.com/acp"; fa.form!.folder = ""
    check("F020 the work folder is required", !fa.canSave)
    fa.form!.folder = "srv/ops"
    check("F020 a relative work folder is refused", fa.issue?.field == .folder && !fa.canSave)
    fa.form!.folder = "/srv/ops"; fa.form!.url = "wss://admin:pw@ops.example.com/acp"
    check("F020 credentials in the address are refused", fa.issue?.field == .url && !fa.canSave)
    fa.form!.url = "  WSS://Ops.Example.COM/ACP/Path  "
    check("F020 a valid draft can be saved", fa.canSave && fa.issue == nil)
    fa.saveForm()
    check("F020 saving stores the normalised address (scheme and host lower case, path kept) and closes",
          fa.form == nil && fa.agents.last?.url == "wss://ops.example.com/ACP/Path" && fa.agents.last?.name == "Ops Agent" && fa.agents.last?.folder == "/srv/ops")
    let fr = Model(); fr.apply(script: "fleet,form:remote,fleet-draft"); fr.saveForm()
    check("F020 a rejected save shows why and keeps every field of the draft",
          fr.form != nil && fr.issue?.field == .name && fr.issue!.text.contains("Build Bot") && fr.dirty
          && fr.form?.name == "Build Bot" && fr.form?.url == "wss://build-eu.example.com/acp" && fr.form?.folder == "/srv/agents/build-eu" && fr.agents.count == 4)
    fr.cancelForm()
    check("F020 Cancel with changes asks; Keep Editing keeps every field", fr.discard && fr.form != nil && { fr.discard = false; return fr.form?.folder == "/srv/agents/build-eu" && fr.form?.url == "wss://build-eu.example.com/acp" }())
    fr.form!.name = "Build Bot EU"; fr.saveForm()
    check("F020 fixing the rejected field saves the retained draft", fr.form == nil && fr.agents.contains { $0.name == "Build Bot EU" && $0.folder == "/srv/agents/build-eu" })
    check("F020 a clean Cancel closes at once", { let m = Model(); m.apply(script: "fleet,edit:32"); m.cancelForm(); return m.form == nil && !m.discard }())
    check("F020 a new or changed address must fit in 2,000 characters after normalisation",
          { var f = AgentForm(kind: .remote); f.name = "a"; f.folder = "/"; let a = "ws://h/" + String(repeating: "a", count: 1993)
            f.url = "  " + a + "  "; let ok = a.count == 2000 && fleetFormIssue(f, stored: nil) == nil
            f.url = a + "b"; return ok && fleetFormIssue(f, stored: nil)?.field == .url }())
    let fg = Model(); fg.apply(script: "fleet,edit:34")
    check("F020 an older registration with a longer address stays editable while the address is unchanged",
          legacyAddress.count > Limits.url && fg.issue == nil && { fg.form!.name = "Legacy Gateway (old)"; return fg.canSave }())
    fg.form!.url += "x"
    check("F020 changing that address applies the limit", fg.issue?.field == .url && !fg.canSave)
    fg.form!.url = legacyAddress; fg.saveForm()
    check("F020 saving it unchanged keeps the stored address exactly", fg.agent(34)?.url == legacyAddress && fg.agent(34)?.name == "Legacy Gateway (old)")
    let fx = Model(); fx.apply(script: "fleet,edit:33"); fx.form!.name = "Renamed"; fx.alert = .removeAgent(33)
    check("F020 removal is asked, names the stored agent and says what it leaves", fx.alert == .removeAgent(33) && fx.agent(33)?.name == "Release Captain"
          && fleetRemoveMessage.contains("registry") && !fleetRemoveMessage.contains("chat"))
    fx.cancelAlert()
    check("F020 cancelling removal keeps the registration and the draft", fx.agent(33) != nil && fx.form?.name == "Renamed")
    fx.startBlank(33); fx.form = nil; fx.removeAgent(33)
    check("F020 confirming removal removes it and returns to the list", fx.agent(33) == nil && fx.blankAgent == nil && fx.column == .sidebar && fx.agents.count == 3)
    check("F020 launch keys pick Fleet's first registration when none is named", { let m = Model(); m.apply(script: "fleet,edit"); return m.form?.editing == 31 && m.defaultRemoteId() == 31 }()
          && Model().defaultRemoteId() == 2 && Model().defaultRemoteId(orContainer: true) == 1)

    // contrast, computed from the real colours (text 4.5:1; symbols and large bold text 3:1)
    for (n, style) in [("light", UIUserInterfaceStyle.light), ("dark", .dark)] {
        let t = UITraitCollection(userInterfaceStyle: style)
        func rgba(_ c: UIColor) -> (CGFloat, CGFloat, CGFloat, CGFloat) { var r: CGFloat = 0, g: CGFloat = 0, b: CGFloat = 0, a: CGFloat = 0; c.resolvedColor(with: t).getRed(&r, green: &g, blue: &b, alpha: &a); return (r, g, b, a) }
        func flat(_ c: UIColor, _ over: UIColor, alpha: CGFloat? = nil) -> UIColor {
            let f = rgba(c), b = rgba(over), a = alpha ?? f.3
            return UIColor(red: f.0 * a + b.0 * (1 - a), green: f.1 * a + b.1 * (1 - a), blue: f.2 * a + b.2 * (1 - a), alpha: 1)
        }
        func lum(_ c: UIColor) -> CGFloat {
            let v = rgba(c); func ch(_ x: CGFloat) -> CGFloat { x <= 0.03928 ? x / 12.92 : pow((x + 0.055) / 1.055, 2.4) }
            return 0.2126 * ch(v.0) + 0.7152 * ch(v.1) + 0.0722 * ch(v.2)
        }
        func ratio(_ a: UIColor, _ b: UIColor) -> CGFloat { let x = lum(a), y = lum(b); return (max(x, y) + 0.05) / (min(x, y) + 0.05) }
        func test(_ name: String, _ fg: UIColor, _ bg: UIColor, _ need: CGFloat) {
            let r = ratio(fg, bg); print(String(format: "INFO %@ %@ %.2f", n, name, r)); check("NFR \(n) \(name) >= \(need)", r >= need)
        }
        let ground = UIColor.systemBackground, row = UIColor.secondarySystemGroupedBackground, sidebar = UIColor.systemGroupedBackground
        // The person's bubble is the system's translucent secondary fill, so its label text sits on roughly the ground.
        test("label on own bubble", UIColor.label, ground, 4.5)
        test("tint text on ground", Hue.tint, ground, 4.5)
        test("tint text on sidebar", Hue.tint, sidebar, 4.5)
        test("red error on ground", Hue.removed, ground, 4.5)
        test("green added on card", Hue.added, .secondarySystemBackground, 4.5)
        test("red removed on card", Hue.removed, .secondarySystemBackground, 4.5)
        test("request text on its card", .label, flat(Hue.request, ground, alpha: 0.10), 4.5)
        test("request symbol on its card", Hue.request, flat(Hue.request, ground, alpha: 0.10), 3)
        let card = flat(Hue.request, ground, alpha: 0.10)
        print(String(format: "INFO %@ system secondaryLabel on ground %.2f (why Hue.sub exists)", n, ratio(flat(.secondaryLabel, ground), ground)))
        test("secondary text on request card", flat(Hue.sub, card), card, 4.5)
        test("secondary text on ground", flat(Hue.sub, ground), ground, 4.5)
        test("secondary text on sidebar", flat(Hue.sub, sidebar), sidebar, 4.5)
        test("secondary text on list row", flat(Hue.sub, row), row, 4.5)
        test("secondary text on plan card", flat(Hue.sub, .secondarySystemBackground), .secondarySystemBackground, 4.5)
        for k in Kind.allCases {
            test("\(k.rawValue) symbol on its tile (sidebar row)", Hue.kind(k), flat(Hue.kind(k), row, alpha: 0.16), 3)
            test("\(k.rawValue) symbol on its tile (ground)", Hue.kind(k), flat(Hue.kind(k), ground, alpha: 0.16), 3)
        }
        test("code text on code box", .label, flat(.tertiarySystemFill, ground), 4.5)
    }
    return ok
}
