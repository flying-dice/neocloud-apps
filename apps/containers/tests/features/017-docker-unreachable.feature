Feature: Recover when Docker is unreachable

  Scenario: Choose another daemon while disconnected
    Given the "unreachable" screen
    Then I see "Can’t Reach Docker"
    When I tap "Connect to Another Docker…"
    Then I see "Connect to Docker"
