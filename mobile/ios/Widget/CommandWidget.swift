import WidgetKit
import SwiftUI

struct Entry: TimelineEntry { let date: Date }
struct Provider: TimelineProvider {
    func placeholder(in context: Context) -> Entry { Entry(date: Date()) }
    func getSnapshot(in context: Context, completion: @escaping (Entry) -> Void) {
        completion(placeholder(in: context))
    }
    func getTimeline(in context: Context, completion: @escaping (Timeline<Entry>) -> Void) {
        completion(Timeline(entries: [placeholder(in: context)], policy: .never))
    }
}
@main struct CommandWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "MiladCommand", provider: Provider()) { _ in
            VStack {
                Image("icon-192").resizable().scaledToFit()
                Text("میلاد کامند").font(.headline).foregroundStyle(.mint)
            }
            .containerBackground(Color(red: 0.03, green: 0.12, blue: 0.12), for: .widget)
            .widgetURL(URL(string:"miladcommand://home"))
        }
        .configurationDisplayName("میلاد کامند")
        .description("باز کردن نوار ابزار")
        .supportedFamilies([.systemSmall])
    }
}
