Feature: Use any size of window

  Scenario: Reach the machine from the phone sidebar
    Given the "places" screen
    When I tap "This Machine"
    Then I see "Processor"
    And I see "Memory"
