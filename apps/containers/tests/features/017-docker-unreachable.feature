Feature: Recover when Docker is unreachable
  People can choose another Docker when this one is unavailable.

  Scenario: An unreachable daemon offers another connection
    Given the "unreachable" screen
    Then I see "Can’t Reach Docker"
    When I tap "Connect to Another Docker…"
    Then I see "Connect to Docker"
