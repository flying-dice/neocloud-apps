Feature: Keep or discard unsaved changes

  Scenario: Continue an unfinished edit
    Given the "discard" screen
    When I tap "Keep Editing"
    Then I see "Edit Site"

  Scenario: Discard an unfinished edit
    Given the "discard" screen
    When I tap "Discard Changes"
    Then I see "Served to everyone on your network."
