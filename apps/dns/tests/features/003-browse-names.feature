Feature: Browse names

  Scenario: Open a wildcard answer
    Given the "name-wildcard" screen
    Then I see "lab.home"
    And I see "*.lab.home"
    And I see "10.0.0.5"

  Scenario: Start an empty list
    Given the "empty" screen
    Then I see "No Names"
    When I tap "Add Name"
    Then I see "New Name"

  Scenario: Offer recovery after a failed read
    Given the "failed" screen
    Then I see "Names Didn’t Load"
    And I see "Try Again"

  Scenario: Read other addresses
    Given the "name" screen
    Then I see "192.168.1.21"
    And I see "fd00::20"
