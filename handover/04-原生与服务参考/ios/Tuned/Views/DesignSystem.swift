import SwiftUI

enum Tuned {
    static let purple = Color(red:0.741,green:0.533,blue:1)
    static let ink = Color(red:0.082,green:0.078,blue:0.098)
    static let yellow = Color(red:0.976,green:0.953,blue:0.369)
    static let cream = Color(red:1,green:0.996,blue:0.969)
    static let lilac = Color(red:0.827,green:0.698,blue:0.961)
    static func font(_ size:CGFloat,_ weight:Font.Weight = .bold) -> Font { .system(size:size,weight:weight,design:.rounded) }
}
struct AvatarView: View {
    let person: Person
    var size: CGFloat = 46
    var body: some View {
        Group {
            if person.avatar != "initials" {Image(person.avatar).resizable().scaledToFill()}
            else {ZStack {Tuned.lilac;Text(String(person.name.prefix(1)).uppercased()).font(Tuned.font(size*0.45,.black)).foregroundStyle(Tuned.ink)}}
        }.frame(width:size,height:size).clipShape(Circle()).overlay(Circle().stroke(Tuned.ink,lineWidth:2))
    }
}
struct ChannelDigits: View {
    let number:Int
    var color:Color = Tuned.yellow
    var body:some View {Text(String(format:"%02d",number)).font(.custom("DSEG7Classic-Bold",size:29)).foregroundStyle(color).accessibilityLabel("Channel \(number)")}
}
struct PrimaryButton: View {
    var title:String
    var icon:String? = "arrow.right"
    var disabled = false
    var action:()->Void
    var body: some View {
        Button(action:action) {HStack(spacing:10){Text(title);if let icon {Image(systemName:icon)}}.font(Tuned.font(17,.heavy)).frame(maxWidth:.infinity).frame(minHeight:49).background(Tuned.yellow).foregroundStyle(Tuned.ink).clipShape(RoundedRectangle(cornerRadius:17)).overlay(RoundedRectangle(cornerRadius:17).stroke(Tuned.ink,lineWidth:1.5))}
            .buttonStyle(.plain).disabled(disabled).opacity(disabled ? 0.45 : 1)
    }
}
struct OutlineButton:View {
    let title:String
    var icon:String? = nil
    var action:()->Void
    var body:some View {Button(action:action){Label(title,systemImage:icon ?? "arrow.right").font(Tuned.font(14)).frame(maxWidth:.infinity,minHeight:46).foregroundStyle(Tuned.ink).overlay(RoundedRectangle(cornerRadius:13).stroke(Tuned.ink,lineWidth:1.4))}.buttonStyle(.plain)}
}
struct HeaderButton:View {
    let icon:String;let label:String;var action:()->Void
    var body:some View {Button(action:action){Image(systemName:icon).font(.system(size:21,weight:.bold)).frame(width:44,height:44).overlay(RoundedRectangle(cornerRadius:13).stroke(Tuned.ink,lineWidth:1.5))}.buttonStyle(.plain).foregroundStyle(Tuned.ink).accessibilityLabel(label)}
}
struct PhotoTile:View {
    let person:Person
    var speaking = false
    var muted = false
    var compact = false
    var body:some View {
        VStack(spacing:7){
            ZStack(alignment:.bottom){
                Group {if person.avatar != "initials" {Image(person.avatar).resizable().scaledToFill()}else{ZStack{Tuned.lilac;Text(String(person.name.prefix(1))).font(Tuned.font(60,.black)).foregroundStyle(Tuned.ink)}}}
                    .frame(maxWidth:.infinity).frame(height:compact ? 112 : 178).clipped()
                if !compact {HStack(spacing:4){Circle().fill(Tuned.yellow).frame(width:6,height:6);Text(person.name).font(Tuned.font(13,.heavy)).lineLimit(1);Text("· \(muted ? "Muted" : speaking ? "Talking" : "Listening")").font(Tuned.font(11,.regular)).lineLimit(1)}.frame(maxWidth:.infinity).padding(.vertical,9).background(Tuned.ink)}
            }.clipShape(RoundedRectangle(cornerRadius:26)).overlay(RoundedRectangle(cornerRadius:26).stroke(speaking ? Tuned.yellow : Tuned.cream,lineWidth:3))
            if compact {HStack(spacing:5){Circle().fill(Tuned.yellow).frame(width:8,height:8);Text(person.name).font(Tuned.font(16,.heavy)).lineLimit(1)}}
        }.foregroundStyle(Tuned.cream)
    }
}
struct Field:View {
    let title:String;let placeholder:String
    @Binding var value:String
    var cap:TextInputAutocapitalization = .sentences
    var body:some View {VStack(alignment:.leading,spacing:8){Text(title).font(Tuned.font(14));TextField(placeholder,text:$value).textInputAutocapitalization(cap).autocorrectionDisabled().font(Tuned.font(16,.regular)).padding(14).background(Color.white).clipShape(RoundedRectangle(cornerRadius:13)).overlay(RoundedRectangle(cornerRadius:13).stroke(Tuned.ink,lineWidth:1.5))}.foregroundStyle(Tuned.ink)}
}
struct PageHeading:View {
    let title:String;let subtitle:String
    var body:some View {VStack(alignment:.leading,spacing:12){Text(title).font(Tuned.font(31,.black)).tracking(-1);Text(subtitle).font(Tuned.font(15,.regular)).foregroundStyle(Tuned.ink.opacity(0.7))}.frame(maxWidth:.infinity,alignment:.leading).padding(.vertical,15)}
}
struct SheetScaffold<Content:View>:View {
    let title:String
    @ViewBuilder var content:Content
    @Environment(\.dismiss) private var dismiss
    var body:some View {NavigationStack {ScrollView {VStack(alignment:.leading,spacing:22){content}.padding(23)}.scrollDismissesKeyboard(.interactively).background(Tuned.purple).navigationTitle(title).navigationBarTitleDisplayMode(.inline).toolbar {ToolbarItem(placement:.topBarTrailing){Button("Done"){dismiss()}.foregroundStyle(Tuned.ink)}}.toolbarBackground(Tuned.purple,for:.navigationBar).toolbarBackground(.visible,for:.navigationBar)}.tint(Tuned.ink)}
}
