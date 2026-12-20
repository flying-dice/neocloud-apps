// New Name, as Contacts' New Contact: a sheet with Cancel and Add in its bar, the fields ready to type in, and a
// question before typing is thrown away.
import SwiftUI

extension View {
    /// New Name over whichever layout is showing.
    func newNameSheet() -> some View { modifier(NewNameSheet()) }
}

private struct NewNameSheet: ViewModifier {
    @Environment(Navigation.self) private var nav
    func body(content: Content) -> some View {
        @Bindable var nav = nav
        content.sheet(isPresented: $nav.adding) { NewNameView() }
    }
}

struct NewNameView: View {
    @Environment(Store.self) private var store
    @Environment(Navigation.self) private var nav
    @FocusState private var focus: Field?

    var body: some View {
        @Bindable var nav = nav
        NavigationStack {
            Form {
                Section {
                    LabeledContent("Name") {
                        TextField("nas.home", text: $nav.draft.name)
                            // The value at the trailing edge, as Settings' Configure IP › Manual sets its fields.
                            .multilineTextAlignment(.trailing)
                            .focused($focus, equals: .name)
                            .submitLabel(.next)
                            .onSubmit { nav.draft.touched.insert(.name); focus = .address }
                    }
                    LabeledContent("Address") {
                        TextField("192.168.1.10", text: $nav.draft.address)
                            .multilineTextAlignment(.trailing)
                            .focused($focus, equals: .address)
                            .keyboardType(.numbersAndPunctuation)
                            .submitLabel(.done)
                            .onSubmit { nav.draft.touched.insert(.address); if nav.draft.canAdd { add() } }
                    }
                } footer: {
                    // One sentence that says what to do, once the person has left the field or pressed Return; never
                    // while typing (story 004).
                    if let problem = nav.draft.problem {
                        Text(problem).foregroundStyle(.red)
                    }
                }
                .textInputAutocapitalization(.never)
                .autocorrectionDisabled()
                Section {
                    Toggle("Every Name Under It", isOn: $nav.draft.subdomains)
                } footer: {
                    Text("Also answers for names under it, like files.\(example).")
                }
            }
            .navigationTitle("New Name")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { if nav.draft.isEmpty { nav.adding = false } else { nav.askDiscard = true } }
                        // As Contacts: the question comes from Cancel (a popover on iPad, an action sheet on iPhone).
                        // Contacts' own words, measured on iOS 18.6: a question as the title, Discard Changes, Keep Editing.
                        .confirmationDialog("Are you sure you want to discard this new name?", isPresented: $nav.askDiscard,
                                            titleVisibility: .visible) {
                            Button("Discard Changes", role: .destructive) { nav.adding = false }
                            Button("Keep Editing", role: .cancel) {}
                        }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Add") { add() }.fontWeight(.semibold).disabled(!nav.draft.canAdd)
                }
            }
            // Leaving a field shows its problem (story 004).
            .onChange(of: focus) { old, _ in if let old { nav.draft.touched.insert(old) } }
            .onChange(of: nav.draft.name) { nav.draft.refusal = nil }
            .onChange(of: nav.draft.address) { nav.draft.refusal = nil }
            .onAppear {
                // New things open ready to use (STYLE-GUIDE rule 16), unless a capture opens it with typing done.
                if nav.draft.touched.isEmpty { DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { focus = .name } }
            }
        }
        .interactiveDismissDisabled(!nav.draft.isEmpty)
    }

    private var example: String {
        let name = Rules.name(nav.draft.name)
        return name.isEmpty || Rules.nameProblem(name) != nil ? "nas.home" : name
    }

    /// Adds, closes, and opens the new name, shown even where the search would have hidden it (story 004).
    private func add() {
        switch store.add(name: nav.draft.name, address: nav.draft.address, subdomains: nav.draft.subdomains) {
        case .added(let id):
            nav.adding = false
            nav.choose(id)
        case .refused(let reason):
            nav.draft.refusal = reason
        }
    }
}
