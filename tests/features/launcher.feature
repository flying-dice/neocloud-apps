Feature: UIKit Apps desktop
  Scenario: Open the launcher at its mount root
    Given NeoCloud serves the launcher HTML at both forms of a path mount and at the root of an app host
    When I visit the app or revision mount with or without a trailing slash, or visit the app host
    Then the launcher renders its styled UI and loads apps from the registry on that mount
    And the browser makes no launcher asset requests outside that mount
    And its Home Screen metadata and artwork resolve within that mount
    And the opened URL is preserved

  Scenario: Find and open a registered app
    Given the app registry has entries with titles, descriptions and legacy icons
    When I tap the field below the app grid or press Cmd/Ctrl+K
    Then the UIKit search field receives focus
    When I type a title or description fragment
    Then the grid shows matching apps only
    And pressing Enter opens the first match in a window
    And the window menu button receives keyboard focus
    And returning Home shows all apps with an empty search field
    And returning Home from the keyboard focuses the front app's tile

  Scenario: Clear search without moving the field
    Given I have opened search on a phone with more apps than fit on screen
    When I type a query with no matches
    Then the launcher shows an empty result and the field stays in place
    When I activate Clear
    Then all apps return and the UIKit search field stays focused
    When I press Escape with a query
    Then the full grid returns and the field is focused

  Scenario: See the search field beneath the original Home grid
    Given I open Home in either appearance
    Then Search is a single editable rounded field below the icons
    And the field is opaque with a neutral border and a magnifier

  Scenario: Use the device safe areas
    Given the device has top, side and bottom safe area insets
    Then Home keeps its grid and controls inside the safe area with no launcher status bar
    When the phone keyboard appears in search
    Then I can type above the keyboard and scroll the results above the controls
    When I open an app
    Then its surface fills the viewport with controls inside the safe area

  Scenario: Use the installed phone launcher
    Given I launch Apps from the phone Home Screen
    Then the wallpaper extends behind the status indicators
    And the wallpaper fills the screen to its bottom edge
    And the app rows start at the top with 18 CSS pixels between rows
    And Search sits 12 CSS pixels above the bottom safe area
    When I open a dark app in light appearance
    Then the window menu uses light ink
    And no launcher Home bar covers the app
    When I choose Home Screen in the window menu
    Then the launcher returns without unloading the app

  Scenario: Turn a phone with an app open
    Given the launcher is on a touch phone on its side
    When I open an app
    Then it fills the screen edge to edge with no resize corner
    And no launcher Home bar covers its bottom edge
    And its window menu offers Home Screen instead of layouts
    When I turn the phone upright and back
    Then the app stays loaded and edge to edge
    When I open an app on a touch tablet, upright or on its side, or on a desktop
    Then it opens in a floating window with a resize corner, the Home bar and layout choices

  Scenario: Set a window layout and restore it
    Given the launcher is at desktop width with an app open
    When I select a split layout from the UIKit window popover
    Then the window takes the chosen half
    And the layout persists after reload
    When I drag the window to a corner
    Then a quarter-size preview appears before I release
    And the window snaps to that quarter

  Scenario: Hide and reopen apps at phone width
    Given the launcher is at phone width with open apps
    When I return Home and select an open app
    Then its iframe is still loaded
    And only the selected app is visible
    And split layouts are absent from its window popover

  Scenario: Install without external UI dependencies
    Given an Apps release archive
    Then the archive contains the launcher and its self-contained Fleet UIKit bundle
    And the manifest and Home Screen artwork use the documented catalog-compatible paths
