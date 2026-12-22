Feature: Choose another Docker

  Scenario: Reject a bare host and port
    Given the "connect-invalid" screen
    Then I see "The address is not one Docker can be reached at."
