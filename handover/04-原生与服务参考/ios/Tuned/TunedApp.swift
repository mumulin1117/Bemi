import SwiftUI

@main struct TunedApp: App {
    @StateObject private var model = AppModel()
    @Environment(\.scenePhase) private var scenePhase
    var body:some Scene {
        WindowGroup {
            RootView().environmentObject(model).preferredColorScheme(.light)
                .task {await model.bootstrap()}
                .onChange(of:scenePhase){_,phase in model.sceneChanged(phase)}
        }
    }
}
struct RootView:View {
    @EnvironmentObject private var model:AppModel
    var body:some View {
        Group {if model.user == nil {SetupView()} else {HomeView()}}
            .tint(Tuned.ink)
            .alert("A little heads-up",isPresented:Binding(get:{model.error != nil},set:{if !$0{model.error = nil}})){Button("OK"){model.error = nil}} message:{Text(model.error ?? "")}
    }
}
