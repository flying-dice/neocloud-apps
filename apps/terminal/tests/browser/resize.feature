Feature: Follow the window size
  See requirements/stories/004-follow-the-window-size.md.

  Scenario: Resize an attached window
    Given Terminal has started a session and reported its size
    When I shrink the viewport
    Then the session receives its updated size within the valid bounds

  Scenario: Measure the first grid after xterm renders
    Given the canvas has settled and xterm has no character cell measurements yet
    When the measurements become available and Terminal renders fresh output
    Then the session receives the measured grid with the viewport unchanged
    And the Session sheet shows the same dimensions

  Scenario: Draw output rows at the card's pitch
    Given the card's session at 834, 980, 1032, 1280, 1376, 393 and 360 points wide
    Then xterm draws its rows as far apart as the console island declares them
    And that is the card's 29 points from 700 wide and 23.5 points on a phone

  Scenario: Hide and show the window in the launcher
    Given Terminal runs in a launcher window on a 402 × 874 phone
    When the launcher hides the window for its Home Screen and the phone turns
    Then Terminal measures nothing and raises no error while hidden
    And shown again, the same window refits to its new size and still takes keys
