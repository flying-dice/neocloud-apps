Feature: Delete a name

  Scenario: Keep an address after cancelling
    Given the "delete" screen
    Then I see "Delete plex.home at 192.168.1.20?"
    When I tap "Cancel"
    Then I see "192.168.1.20"
    And I see "fd00::20"
