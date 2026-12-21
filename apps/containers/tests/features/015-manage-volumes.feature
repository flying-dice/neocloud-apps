Feature: Manage volumes
  A removed volume leaves the list, once the person has confirmed.

  Scenario: Confirming removes the volume
    Given the "volume-remove" screen
    When I tap "Remove Volume"
    Then I don't see "build-cache"
