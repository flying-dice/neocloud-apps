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
    When I search with a title or description fragment
    Then the UIKit search field shows matching apps only
    And pressing Enter opens the first match in a window
    And returning Home and pressing Escape in search clears the filter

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
