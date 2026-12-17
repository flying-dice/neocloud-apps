Feature: Use Services in a narrow window
  Story: ../../requirements/stories/014-use-in-a-narrow-window.md
  Scenario: Navigate the compact layout by touch from a slashless mount
    Given I open the compact app without the trailing slash in light or dark mode
    When I tap through filters, the list and a service
    Then I can read its detail and return to the list and filters

  Scenario: Keep my place at every review size
    Given I have searched for a service and opened it on an iPad
    When the window changes between the phone, landscape phone, iPad and desktop sizes
    Then each size shows the card's panes without horizontal scrolling
    And the search, the open service and the list's scroll position are kept
    And the description field stays in view when a software keyboard shortens the window
