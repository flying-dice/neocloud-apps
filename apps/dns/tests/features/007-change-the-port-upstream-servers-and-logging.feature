Feature: Change the port, upstream servers and logging

  Scenario: Explain the port range
    Given the "port-problem" screen
    Then I see "A number from 1 to 65535."

  Scenario: Explain how upstream servers are tried
    Given the "upstream" screen
    Then I see "Names the server doesn’t hold are asked of these, in order."
    And I see "Add Server"
