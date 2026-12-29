import SwiftUI

struct HomeView:View {
    @EnvironmentObject private var model:AppModel
    @State private var showCreate = false
    @State private var showJoin = false
    @State private var showProfile = false
    var body:some View {
        VStack(spacing:0){
            HStack {Text("Bemi").font(Tuned.font(36,.black)).italic().tracking(-2);Spacer();if let user = model.user {Button{showProfile = true}label:{AvatarView(person:user,size:49)}.accessibilityLabel("Your profile")}}.padding(.horizontal,21).padding(.vertical,9)
            ScrollView {
                VStack(spacing:12){
                    VStack(alignment:.leading,spacing:4){Text("My channels").font(Tuned.font(41,.black)).tracking(-1.8);Text("Your people are here.").font(Tuned.font(18,.regular))}.frame(maxWidth:.infinity,alignment:.leading).padding(.horizontal,10).padding(.bottom,6)
                    if let active = model.activeChannel {
                        Button{model.showRoom = true}label:{HStack{Image(systemName:"waveform");Text(model.connection == .connected ? "You’re tuned in" : "Your channel is waiting");Spacer();Image(systemName:"arrow.right")}.font(Tuned.font(13)).padding(12).background(Tuned.yellow).clipShape(RoundedRectangle(cornerRadius:12))}
                        .accessibilityLabel("Return to \(active.name)")
                    }
                    if let first = model.channels.first {
                        FeaturedChannel(channel:first){Task {await model.openChannel(first)}}
                        ForEach(Array(model.channels.dropFirst())){c in ChannelRow(channel:c){Task{await model.openChannel(c)}}}
                    } else {
                        VStack(spacing:23){Image(systemName:"antenna.radiowaves.left.and.right").font(.system(size:44)).foregroundStyle(Tuned.yellow);Text("Find your people’s\nfrequency.").font(Tuned.font(31,.black)).multilineTextAlignment(.center);Text("A private place to say a little,\nor nothing at all.").font(Tuned.font(15,.regular)).multilineTextAlignment(.center).foregroundStyle(Tuned.cream.opacity(0.8));PrimaryButton(title:"Create your first channel",icon:"plus"){showCreate = true}}
                            .padding(.horizontal,24).padding(.vertical,38).background(Tuned.ink).foregroundStyle(Tuned.cream).clipShape(RoundedRectangle(cornerRadius:24)).padding(.top,14)
                    }
                }.padding(.horizontal,10).padding(.top,9).padding(.bottom,24)
            }.refreshable{await model.refreshChannels()}
            HStack {Button{showCreate = true}label:{Label("Create channel",systemImage:"plus.square")};Divider().frame(height:22);Button{showJoin = true}label:{Label("Join with code",systemImage:"ticket")}}.font(Tuned.font(14)).buttonStyle(.plain).frame(maxWidth:.infinity).padding(.horizontal,14).padding(.vertical,18)
        }.foregroundStyle(Tuned.ink).background(Tuned.purple.ignoresSafeArea())
        .sheet(isPresented:$showCreate,onDismiss:{Task{await model.openPendingChannel()}}){CreateChannelView()}
        .sheet(isPresented:$showJoin,onDismiss:{Task{await model.openPendingChannel()}}){JoinChannelView()}
        .sheet(isPresented:$showProfile){ProfileView()}
        .fullScreenCover(isPresented:$model.showRoom){RoomView()}
        .task {while !Task.isCancelled {await model.refreshChannels();try? await Task.sleep(for:.seconds(8))}}
    }
}
struct FeaturedChannel:View {
    @EnvironmentObject private var model:AppModel
    let channel:Channel;var action:()->Void
    var friends:[Person]{channel.members.filter{$0.id != model.user?.id && $0.listening == true}}
    var body:some View {
        VStack(alignment:.leading,spacing:12){
            HStack {Label("Private",systemImage:"lock.fill").font(Tuned.font(16,.heavy));Spacer();ChannelDigits(number:channel.number)}
            Text(channel.name).font(Tuned.font(34,.black)).tracking(-1).lineLimit(2)
            if friends.isEmpty {VStack(spacing:12){Image(systemName:"person.2.fill").font(.system(size:33));Text("Better with your people.").font(Tuned.font(15))}.foregroundStyle(Tuned.cream.opacity(0.6)).frame(maxWidth:.infinity,minHeight:130)}
            else {HStack(spacing:17){ForEach(Array(friends.prefix(2).enumerated()),id:\.element.id){i,p in PhotoTile(person:p,compact:true).rotationEffect(.degrees(i == 0 ? -3 : 3))}}.padding(.horizontal,17)}
            Text(friends.isEmpty ? "No one listening yet" : "\(friends.count) friend\(friends.count == 1 ? "" : "s") listening").font(Tuned.font(14,.regular)).frame(maxWidth:.infinity)
            PrimaryButton(title:"Join channel",action:action)
        }.padding(20).background(Tuned.ink).foregroundStyle(Tuned.cream).clipShape(RoundedRectangle(cornerRadius:24))
    }
}
struct ChannelRow:View {
    @EnvironmentObject private var model:AppModel
    let channel:Channel;let action:()->Void
    var friends:[Person]{channel.members.filter{$0.id != model.user?.id && $0.listening == true}}
    var body:some View {
        Button(action:action){
            VStack(alignment:.leading,spacing:9){
                HStack{Text(channel.name).font(Tuned.font(friends.isEmpty ? 19 : 24,.heavy)).lineLimit(1);Spacer();ChannelDigits(number:channel.number,color:friends.isEmpty ? Tuned.ink : Tuned.yellow)}
                if let first = friends.first {HStack{AvatarView(person:first,size:41);Circle().fill(Tuned.yellow).frame(width:7,height:7);Text("\(friends.count) listening").font(Tuned.font(13,.regular));Spacer();Text("Join").font(Tuned.font(17,.heavy)).padding(.horizontal,17).padding(.vertical,8).foregroundStyle(Tuned.ink).background(Tuned.cream).clipShape(RoundedRectangle(cornerRadius:12))}}
                else {Text("No one listening").font(Tuned.font(12,.regular))}
            }.padding(.horizontal,19).padding(.vertical,13).foregroundStyle(friends.isEmpty ? Tuned.ink : Tuned.cream).background(friends.isEmpty ? Color.clear : Tuned.ink).clipShape(RoundedRectangle(cornerRadius:21)).overlay(RoundedRectangle(cornerRadius:21).stroke(Tuned.ink,lineWidth:1.5))
        }.buttonStyle(.plain)
    }
}
