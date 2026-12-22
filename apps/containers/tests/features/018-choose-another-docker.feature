Feature: Choose another Docker
  A Docker address needs its transport scheme.

  Scenario: A bare host and port show the address rule
    Given the "connect-invalid" screen
    Then I see "The address is not one Docker can be reached at."
