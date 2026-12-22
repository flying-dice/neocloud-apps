Feature: Manage volumes
  A removed volume leaves the list, once the person has confirmed.

  Scenario: Confirming removes the volume
    Given the "volume-remove" screen
    When I tap "Remove Volume"
    Then I don't see "build-cache"

  Scenario: Pruning removes only unused volumes
    Given the "prune-volumes" screen
    When I tap "Remove Unused Volumes"
    Then I see "Removed 2 volumes"
    And I see "notes-data"
    And I don't see "build-cache"
