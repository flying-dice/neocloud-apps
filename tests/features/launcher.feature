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
    When I activate Search or press Cmd/Ctrl+K
    Then the UIKit search field receives focus
    When I type a title or description fragment
    Then the grid shows matching apps only
    And pressing Enter opens the first match in a window
    And the window menu button receives keyboard focus
    And returning Home shows all apps with search collapsed
    And returning Home from the keyboard focuses the front app's tile

  Scenario: Clear or dismiss search without moving the controls
    Given I have opened search on a phone with more apps than fit on screen
    When I type a query with no matches
    Then the launcher shows an empty result and the search controls stay in place
    When I activate Clear
    Then all apps return and the UIKit search field stays focused
    When I activate Cancel or press Escape
    Then search closes and focus returns to Search

  Scenario: See a flat launcher in light and dark
    Given I open Home in either appearance
    Then the canvas, Search and app tiles use opaque solid backgrounds
    And light and dark app colors have readable symbol contrast
    And Search aligns with the centered grid at tablet widths
    When I activate Search or open a window menu
    Then controls use flat surfaces and visible focus or selection accents
    And the window preview uses an outline

  Scenario: Use the device safe areas
    Given the device has top, side and bottom safe area insets
    Then Home keeps its grid and controls inside the safe area with no launcher status bar
    When the phone keyboard appears in search
    Then I can type above the keyboard and scroll the results above the controls
    When I open an app
    Then its window and the Home control are inside the safe area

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
