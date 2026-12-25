import FamilyControls
import SwiftUI

/// Apple's `FamilyActivityPicker` inside a navigation bar with Cancel and Done.
///
/// The picker shows app names and icons only inside this system view; the app receives opaque
/// tokens. `onFinish` gets the selection on Done and `nil` on Cancel.
struct TattvaActivityPickerScreen: View {
  @State private var selection: FamilyActivitySelection
  private let onFinish: @MainActor (FamilyActivitySelection?) -> Void

  init(
    initialSelection: FamilyActivitySelection,
    onFinish: @escaping @MainActor (FamilyActivitySelection?) -> Void
  ) {
    _selection = State(initialValue: initialSelection)
    self.onFinish = onFinish
  }

  var body: some View {
    NavigationStack {
      FamilyActivityPicker(selection: $selection)
        .navigationTitle("Choose what to shield")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
          ToolbarItem(placement: .cancellationAction) {
            Button("Cancel") {
              onFinish(nil)
            }
          }
          ToolbarItem(placement: .confirmationAction) {
            Button("Done") {
              onFinish(selection)
            }
          }
        }
    }
    .preferredColorScheme(.dark)
  }
}
