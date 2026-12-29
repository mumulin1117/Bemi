import SwiftUI

struct RoomView:View {
    @EnvironmentObject private var model:AppModel
    @Environment(\.dismiss) private var dismiss
    @State private var showInvite = false
    @State private var showDetails = false
    @State private var selectedPerson:Person?
    private var room:Channel?{model.activeChannel}
    private var status:String {model.connection == .connecting ? "Connecting" : model.connection == .disconnected ? "Offline" : model.paused ? "Paused" : "Connected"}
    var body:some View {
        VStack(spacing:0){
            HStack(spacing:12){HeaderButton(icon:"arrow.left",label:"Back to channels"){model.stopTalking();dismiss()};Button{model.stopTalking();showDetails = true}label:{Text(room?.name ?? "Your channel").font(Tuned.font(29,.black)).tracking(-1).lineLimit(1).minimumScaleFactor(0.7).frame(maxWidth:.infinity)}.buttonStyle(.plain);HeaderButton(icon:"person.badge.plus",label:"Invite friends"){model.stopTalking();showInvite = true}}.padding(.horizontal,19).padding(.vertical,13)
            ScrollView {
                VStack(spacing:0){
                    HStack{Label("Private",systemImage:"lock.fill").font(Tuned.font(15,.heavy));Spacer();HStack(spacing:5){Circle().fill(model.connection == .connected && !model.paused ? Tuned.yellow : .gray).frame(width:7,height:7);Text(status).font(Tuned.font(12,.semibold))};Spacer();ChannelDigits(number:room?.number ?? 1)}.padding(.bottom,27)
                    if model.listeners.isEmpty {
                        Button{showInvite = true}label:{VStack(spacing:13){Image(systemName:"person.badge.plus").font(.system(size:40));Text("Make room for your people.").font(Tuned.font(16,.heavy));Text("Invite a friend →").font(Tuned.font(13)).foregroundStyle(Tuned.yellow)}.frame(maxWidth:.infinity,minHeight:178).overlay(RoundedRectangle(cornerRadius:24).stroke(Tuned.cream.opacity(0.4),style:StrokeStyle(lineWidth:1.5,dash:[5])))}.buttonStyle(.plain)
                    }else{
                        HStack(spacing:15){ForEach(Array(model.listeners.prefix(2).enumerated()),id:\.element.id){i,p in Button{model.stopTalking();selectedPerson = p}label:{PhotoTile(person:p,speaking:model.speakerID == p.id,muted:model.mutedIDs.contains(p.id)).frame(maxWidth:153).rotationEffect(.degrees(i == 0 ? -4 : 4))}.buttonStyle(.plain)}}.frame(maxWidth:.infinity).opacity(model.paused ? 0.55 : 1)
                    }
                    VStack(spacing:9){
                        Text(subtitle).font(Tuned.font(13,.regular)).foregroundStyle(Tuned.cream.opacity(0.85)).multilineTextAlignment(.center)
                        HStack(spacing:6){Text(model.channelStateTitle).font(Tuned.font(20,.heavy)).tracking(-0.5).multilineTextAlignment(.center);if model.canHold && !model.transmitting && !model.acquiring{Image(systemName:"waveform").font(.system(size:19))}}.foregroundStyle(Tuned.yellow)
                        if model.transmitting{Text(String(format:"00:%02d / 00:30",model.elapsed)).font(.system(size:13,weight:.medium,design:.monospaced)).foregroundStyle(Tuned.yellow)}
                    }.frame(maxWidth:.infinity).padding(.top,25).padding(.bottom,37)
                    let size:CGFloat = needsRecovery ? 168 : 202
                    ZStack(alignment:.top){
                        VStack(spacing:10){Image(systemName:micIcon).font(.system(size:61,weight:.bold));Text(model.micLabel).font(Tuned.font(22,.black)).tracking(-0.7).lineLimit(1).minimumScaleFactor(0.8)}
                            .foregroundStyle(Tuned.ink).frame(width:size,height:size).background(model.canHold ? (model.transmitting ? Tuned.yellow.opacity(0.84) : Tuned.yellow) : Color.gray.opacity(0.9)).clipShape(Circle()).overlay(Circle().stroke(.black,lineWidth:6)).scaleEffect(model.transmitting ? 0.96 : 1).accessibilityHidden(true)
                            .overlay(HoldSurface(enabled:model.canHold,label:model.micLabel,onDown:model.beginTalking,onUp:model.stopTalking).clipShape(Circle()))
                        if let user = model.user {AvatarView(person:user,size:58).overlay(Circle().stroke(Tuned.cream,lineWidth:3)).offset(y:-28).allowsHitTesting(false)}
                    }
                    Text(model.transmitting ? "Release to finish" : model.speakerID != nil && model.speakerID != model.user?.id ? "Hold when they finish" : model.canHold ? "Release to finish" : "You choose when to listen.").font(Tuned.font(14,.regular)).foregroundStyle(Tuned.cream.opacity(0.85)).padding(.top,18)
                    if needsRecovery {recovery.buttonStyle(.plain).font(Tuned.font(14,.heavy)).foregroundStyle(Tuned.yellow).padding(.top,13)}
                    if let message = model.statusMessage {Text(message).font(Tuned.font(12,.regular)).foregroundStyle(Tuned.yellow).multilineTextAlignment(.center).padding(.top,12)}
                }.padding(.horizontal,20).padding(.vertical,21).background(Tuned.ink).foregroundStyle(Tuned.cream).clipShape(RoundedRectangle(cornerRadius:25)).padding(.horizontal,10).padding(.top,7).padding(.bottom,17)
            }
            HStack {Button{model.setPaused(!model.paused)}label:{Label(model.paused ? "Resume listening" : "Pause listening",systemImage:model.paused ? "play.circle" : "pause.circle")};Divider().frame(height:22);Button{model.leaveChannel();dismiss()}label:{Label("Leave channel",systemImage:"rectangle.portrait.and.arrow.right")}}.font(Tuned.font(13)).buttonStyle(.plain).frame(maxWidth:.infinity).padding(.vertical,18).padding(.horizontal,14)
        }.foregroundStyle(Tuned.ink).background(Tuned.purple.ignoresSafeArea())
        .sheet(isPresented:$showInvite){if let room{InviteView(channel:room)}}
        .sheet(isPresented:$showDetails){if let room{ChannelDetailsView(channel:room)}}
        .sheet(item:$selectedPerson){person in FriendView(person:person).presentationDetents([.height(390)])}
        .onDisappear{model.stopTalking()}
    }
    private var needsRecovery:Bool {model.connection == .disconnected || model.paused || !model.microphoneAllowed || model.listeners.isEmpty}
    private var subtitle:String {if model.connection != .connected{return "Your voice isn’t being sent."};if model.paused{return "You won’t hear or send audio."};if model.transmitting{return "Your friends can hear you."};if model.listeners.isEmpty{return "Invite a friend to get things started."};return "They’re right here with you."}
    private var micIcon:String {if model.connection == .disconnected{return "wifi.slash"};if model.paused{return "pause.circle.fill"};if !model.microphoneAllowed{return "mic.slash.fill"};if model.speakerID != nil && model.speakerID != model.user?.id{return "speaker.wave.2.fill"};return "mic.fill"}
    @ViewBuilder private var recovery:some View {
        if model.connection == .disconnected {Button("Reconnect →"){Task{await model.reconnect()}}}
        else if model.paused {Button("Resume listening →"){model.setPaused(false)}}
        else if !model.microphoneAllowed {Button("Enable microphone in Settings →"){if let url = URL(string:UIApplication.openSettingsURLString){UIApplication.shared.open(url)}}}
        else if model.listeners.isEmpty {Button("Invite friends →"){showInvite = true}}
    }
}
struct FriendView:View {
    @EnvironmentObject private var model:AppModel
    let person:Person
    var body:some View {SheetScaffold(title:person.name){VStack(spacing:20){AvatarView(person:person,size:95);Text("A little company, whenever you need it.").font(Tuned.font(14,.regular));Toggle("Mute \(person.name)",isOn:Binding(get:{model.mutedIDs.contains(person.id)},set:{_ in model.toggleMute(person.id)})).font(Tuned.font(17)).tint(Tuned.ink);Text("Muted friends can still hear you. Their audio won’t play on this device.").font(Tuned.font(12,.regular)).foregroundStyle(Tuned.ink.opacity(0.65))}.frame(maxWidth:.infinity)}}
}
