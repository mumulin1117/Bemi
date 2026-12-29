import SwiftUI

struct SetupView:View {
    @EnvironmentObject private var model:AppModel
    @State private var server = ""
    @State private var name = ""
    @State private var avatar = "jamie"
    @State private var accessKey = ""
    var body:some View {
        ScrollView {VStack(alignment:.leading,spacing:22){
            Text("Bemi").font(Tuned.font(37,.black)).italic().tracking(-2)
            HStack(spacing:16){Image("mia").resizable().scaledToFill().frame(width:140,height:154).clipShape(RoundedRectangle(cornerRadius:28)).rotationEffect(.degrees(-6));Image("alex").resizable().scaledToFill().frame(width:140,height:154).clipShape(RoundedRectangle(cornerRadius:28)).rotationEffect(.degrees(6))}.frame(maxWidth:.infinity).padding(.vertical,12)
            PageHeading(title:"A little less\nfar apart.",subtitle:"Your people. One frequency.")
            Field(title:"Voice server",placeholder:"https://voice.yourdomain.com",value:$server,cap:.never).keyboardType(.URL)
            Field(title:"Your name",placeholder:"What do your friends call you?",value:$name,cap:.words)
            AvatarPicker(selection:$avatar,name:name)
            DisclosureGroup("Server access key (if required)"){SecureField("Access key",text:$accessKey).textInputAutocapitalization(.never).autocorrectionDisabled().padding(14).background(Color.white).clipShape(RoundedRectangle(cornerRadius:13)).overlay(RoundedRectangle(cornerRadius:13).stroke(Tuned.ink,lineWidth:1.5))}.font(Tuned.font(13,.regular))
            PrimaryButton(title:model.busy ? "Connecting…" : "Find your frequency",disabled:model.busy || name.trimmingCharacters(in:.whitespaces).count < 2 || server.isEmpty){Task{await model.configure(raw:server,name:name,avatar:avatar,key:accessKey)}}
            Text("Use the same voice server as your friends. Your device keeps its sign-in in Keychain. Microphone access is requested when you enter a channel.").font(Tuned.font(12,.regular)).foregroundStyle(Tuned.ink.opacity(0.7))
        }.padding(24)}.background(Tuned.purple.ignoresSafeArea()).foregroundStyle(Tuned.ink).scrollDismissesKeyboard(.interactively).onAppear{server = model.savedEndpoint}
    }
}
struct AvatarPicker:View {
    @Binding var selection:String
    var name:String
    var body:some View {HStack(spacing:16){ForEach(["jamie","mia","alex","initials"],id:\.self){choice in Button{selection = choice}label:{AvatarView(person:Person(id:choice,name:name.isEmpty ? "You" : name,avatar:choice),size:51).padding(4).overlay(Circle().stroke(selection == choice ? Tuned.yellow : .clear,lineWidth:4))}.buttonStyle(.plain).accessibilityLabel("Choose \(choice) avatar").accessibilityAddTraits(selection == choice ? .isSelected : [])}}.frame(maxWidth:.infinity)}
}
struct CreateChannelView:View {
    @EnvironmentObject private var model:AppModel
    @State private var name = ""
    @State private var description = ""
    @State private var created:Channel?
    var body:some View {
        if let created {InviteView(channel:created)}
        else {SheetScaffold(title:"Create a channel"){
            PageHeading(title:"A little closer,\none channel at a time.",subtitle:"Give your people a place to drop in.")
            Field(title:"Channel name",placeholder:"e.g. Night Owls",value:$name)
            Field(title:"A little about this channel",placeholder:"Late-night chats, weekend plans…",value:$description)
            Label("Just your people. Only friends with your invite can join.",systemImage:"lock.fill").font(Tuned.font(13,.regular)).padding(.vertical,10)
            PrimaryButton(title:model.busy ? "Creating…" : "Create channel",disabled:model.busy || !(2...26).contains(name.trimmingCharacters(in:.whitespaces).count) || description.count > 90){Task{created = await model.createChannel(name:name,description:description)}}
        }}
    }
}
struct InviteView:View {
    @EnvironmentObject private var model:AppModel
    @Environment(\.dismiss) private var dismiss
    let channel:Channel
    @State private var copied = false
    var live:Channel{model.channels.first{$0.id == channel.id} ?? channel}
    var body:some View {SheetScaffold(title:"Invite friends"){
        VStack(spacing:18){Image(systemName:"person.badge.plus").font(.system(size:42,weight:.bold)).padding(20).background(Tuned.yellow).clipShape(RoundedRectangle(cornerRadius:25)).rotationEffect(.degrees(-5));Text("Good company\nis one invite away.").font(Tuned.font(30,.black)).multilineTextAlignment(.center);Text("Bring your people to \(live.name).").font(Tuned.font(14,.regular))}.frame(maxWidth:.infinity)
        VStack(spacing:20){Text("PRIVATE CHANNEL INVITE").font(Tuned.font(10,.heavy)).tracking(1.4).foregroundStyle(Tuned.cream.opacity(0.65));Text(live.name).font(Tuned.font(25,.black));Text(live.code).font(.system(size:26,weight:.bold,design:.monospaced)).tracking(2).foregroundStyle(Tuned.yellow).minimumScaleFactor(0.7).lineLimit(1).textSelection(.enabled);Text("Share this code with your friends.").font(Tuned.font(13,.regular));PrimaryButton(title:copied ? "Code copied" : "Copy invite code",icon:copied ? "checkmark" : "doc.on.doc"){UIPasteboard.general.string = live.code;copied = true}}.padding(24).frame(maxWidth:.infinity).background(Tuned.ink).foregroundStyle(Tuned.cream).clipShape(RoundedRectangle(cornerRadius:25))
        ShareLink(item:"Join \(live.name) on Bemi. Invite code: \(live.code). Voice server: \(model.endpoint?.absoluteString ?? "")"){Label("Share with a friend",systemImage:"square.and.arrow.up").font(Tuned.font(16)).frame(maxWidth:.infinity).padding(13).overlay(RoundedRectangle(cornerRadius:13).stroke(Tuned.ink,lineWidth:1.5))}
        if model.activeChannel?.id != live.id {PrimaryButton(title:"Enter channel"){model.pendingOpen = live;dismiss()}}
        Text("Your friend should connect to the same server, then choose Join with code. Anyone with this code can join; share it with people you know.").font(Tuned.font(13,.regular)).foregroundStyle(Tuned.ink.opacity(0.7))
    }}
}
struct JoinChannelView:View {
    @EnvironmentObject private var model:AppModel
    @Environment(\.dismiss) private var dismiss
    @State private var code = ""
    @State private var found:Channel?
    var body:some View {SheetScaffold(title:"Join a channel"){
        PageHeading(title:"Your people\nsaved you a spot.",subtitle:"Enter the invite code they shared with you.")
        Field(title:"Invite code",placeholder:"Enter code",value:$code,cap:.characters).onChange(of:code){_,_ in found = nil}
        PrimaryButton(title:model.busy ? "Looking…" : "Find channel",disabled:model.busy || code.isEmpty){Task{found = await model.previewInvite(code)}}
        if let found {VStack(alignment:.leading,spacing:18){HStack{Label("Private",systemImage:"lock.fill");Spacer();ChannelDigits(number:found.number)};Text(found.name).font(Tuned.font(29,.black));Text(found.description).font(Tuned.font(14,.regular));HStack{ForEach(found.members.prefix(5)){p in AvatarView(person:p,size:42)}};PrimaryButton(title:"Join channel",disabled:model.busy){Task{if let joined = await model.joinInvite(code) {model.pendingOpen = joined;dismiss()}}}}.padding(23).background(Tuned.ink).foregroundStyle(Tuned.cream).clipShape(RoundedRectangle(cornerRadius:24))}
        Text("You’ll see who’s here before you join. You choose when to speak.").font(Tuned.font(13,.regular)).foregroundStyle(Tuned.ink.opacity(0.65))
    }}
}
struct ProfileView:View {
    @EnvironmentObject private var model:AppModel
    @State private var name = ""
    @State private var avatar = "jamie"
    @State private var confirmDelete = false
    @State private var saved = false
    @Environment(\.dismiss) private var dismiss
    var body:some View {SheetScaffold(title:"Your space"){
        if let user = model.user{VStack(spacing:13){AvatarView(person:user,size:98);Text(user.name).font(Tuned.font(32,.black));Text("Here for the little moments.").font(Tuned.font(14,.regular))}.frame(maxWidth:.infinity)}
        Field(title:"Your name",placeholder:"Your name",value:$name,cap:.words)
        AvatarPicker(selection:$avatar,name:name)
        PrimaryButton(title:saved ? "Profile saved" : "Save profile",icon:"checkmark",disabled:model.busy || !(2...26).contains(name.trimmingCharacters(in:.whitespaces).count)){Task{saved = await model.updateProfile(name:name,avatar:avatar)}}
        Toggle("Quiet mode",isOn:$model.quietMode).font(Tuned.font(17)).tint(Tuned.ink)
        Text("Join channels with listening paused. You can resume whenever you’re ready.").font(Tuned.font(13,.regular)).foregroundStyle(Tuned.ink.opacity(0.7))
        Divider()
        VStack(alignment:.leading,spacing:12){Text("A little help").font(Tuned.font(21,.heavy));Text("Hold the yellow mic to talk. Release to finish. One person speaks at a time, for up to 30 seconds.\n\nKeep Bemi open while you talk. Listening pauses when the app goes into the background.\n\nVoice is live. There’s no conversation recording or replay history.").font(Tuned.font(14,.regular))}
        Text("Connected to \(model.endpoint?.absoluteString ?? "")").font(.system(size:11,design:.monospaced)).textSelection(.enabled)
        Button("Delete my account",role:.destructive){confirmDelete = true}.font(Tuned.font(14)).frame(maxWidth:.infinity)
    }.onAppear{name = model.user?.name ?? "";avatar = model.user?.avatar ?? "jamie"}
    .confirmationDialog("Delete your account and owned channels?",isPresented:$confirmDelete,titleVisibility:.visible){Button("Delete account",role:.destructive){Task{if await model.deleteAccount(){dismiss()}}};Button("Cancel",role:.cancel){}} message:{Text("Your owned channels will close for everyone. Other channel memberships will be removed. This cannot be undone.")}}
}
struct ChannelDetailsView:View {
    @EnvironmentObject private var model:AppModel
    @Environment(\.dismiss) private var dismiss
    let channel:Channel
    @State private var name = ""
    @State private var description = ""
    @State private var confirmDelete = false
    @State private var confirmRotate = false
    @State private var saved = false
    private var current:Channel{model.activeChannel?.id == channel.id ? model.activeChannel! : model.channels.first{$0.id == channel.id} ?? channel}
    var body:some View {SheetScaffold(title:"Channel details"){
        VStack(spacing:16){ChannelDigits(number:current.number,color:Tuned.ink);Text(current.name).font(Tuned.font(31,.black));Text(current.description).font(Tuned.font(14,.regular))}.frame(maxWidth:.infinity)
        Text("People · \(current.members.count)").font(Tuned.font(16,.heavy))
        ForEach(current.members){person in HStack{AvatarView(person:person);VStack(alignment:.leading,spacing:3){Text(person.name + (person.id == model.user?.id ? " (you)" : "")).font(Tuned.font(16,.heavy));Text(person.listening == true ? "Listening now" : "Not listening").font(Tuned.font(12,.regular))};Spacer();if person.id == current.ownerId{Text("OWNER").font(Tuned.font(9,.heavy))}}}
        if current.ownerId == model.user?.id {
            Divider();Field(title:"Channel name",placeholder:"Channel name",value:$name);Field(title:"About this channel",placeholder:"A place for your people",value:$description)
            PrimaryButton(title:saved ? "Changes saved" : "Save changes",icon:"checkmark",disabled:!(2...26).contains(name.trimmingCharacters(in:.whitespaces).count) || description.count > 90){Task{saved = await model.editChannel(current,name:name,description:description)}}
            OutlineButton(title:"Reset invite code",icon:"arrow.clockwise"){confirmRotate = true}
        }
        Button(current.ownerId == model.user?.id ? "Delete channel" : "Leave this channel",role:.destructive){confirmDelete = true}.font(Tuned.font(15)).frame(maxWidth:.infinity).padding(.top,12)
    }.onAppear{name = current.name;description = current.description}
    .confirmationDialog("Change the invite code?",isPresented:$confirmRotate,titleVisibility:.visible){Button("Reset code"){Task{_ = await model.rotateInvite(current)}}} message:{Text("Existing members stay. The old invite will stop working.")}
    .confirmationDialog(current.ownerId == model.user?.id ? "Delete this channel for everyone?" : "Leave this channel?",isPresented:$confirmDelete,titleVisibility:.visible){Button(current.ownerId == model.user?.id ? "Delete channel" : "Leave channel",role:.destructive){Task{if await model.removeChannel(current){dismiss()}}};Button("Cancel",role:.cancel){}}
    }
}
