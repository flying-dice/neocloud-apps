// The item in front: a container's card, or an image's, a volume's, a network's or a recipe's, or nothing open.
import SwiftUI

struct DetailView: View {
    @Environment(Store.self) private var store
    @Binding var sheet: SheetRoute?
    var wide = false

    var body: some View {
        let place = store.place ?? .all
        Group {
            switch store.selection {
            case .none:
                let noun = place.holdsContainers ? "Container" : String(place.title.dropLast())
                // A container place's empty panel carries the containers' symbol, in a stack as in All Containers.
                ContentUnavailableView("No \(noun) Open", systemImage: place.holdsContainers ? Place.all.symbol : place.symbol)
            case .container(let id):
                if store.container(id) != nil { ContainerCardView(containerID: id, sheet: $sheet) } else { GoneView(noun: "container") }
            case .image(let id):
                if let image = store.images.first(where: { $0.id == id }) { ImageCardView(image: image, sheet: $sheet) } else { GoneView(noun: "image") }
            case .volume(let name):
                if let volume = store.volumes.first(where: { $0.name == name }) { VolumeCardView(volume: volume) } else { GoneView(noun: "volume") }
            case .network(let name):
                if let network = store.networks.first(where: { $0.name == name }) { NetworkCardView(network: network) } else { GoneView(noun: "network") }
            case .recipe(let id):
                if store.recipes.contains(where: { $0.id == id }) { RecipeCardView(recipeID: id, sheet: $sheet) } else { GoneView(noun: "recipe") }
            }
        }
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            // iPad: the place's + is the outermost item of the item's bar, open or not (STYLE-GUIDE rule 20), and the
            // expand button leads it (rule 19).
            if wide {
                // A stack has none (nothing can be added to what Compose made); its list keeps ⋯.
                if store.canAdd(to: place) { ToolbarItem(placement: .primaryAction) { AddButton(place: place, sheet: $sheet) } }
                ToolbarItem(placement: .topBarLeading) { ExpandButton() }
            }
        }
        .toolbar(removing: .sidebarToggle)
    }
}

/// As iPadOS Notes: expand the item to fill the window (hiding the list), and collapse back (rule 19).
struct ExpandButton: View {
    @Environment(\.expansion) private var expansion
    var body: some View {
        if let toggle = expansion.toggle {
            Button(action: toggle) {
                Image(systemName: expansion.expanded ? "arrow.down.right.and.arrow.up.left" : "arrow.up.left.and.arrow.down.right")
            }
            .accessibilityLabel(expansion.expanded ? "Exit Full Screen" : "Full Screen")
        }
    }
}

/// The item went while it was open (story 020): say so, rather than show stale settings.
struct GoneView: View {
    let noun: String
    var body: some View {
        ContentUnavailableView("This \(noun.capitalized) Is Gone", systemImage: "exclamationmark.triangle",
                               description: Text("It was removed outside Containers."))
    }
}
