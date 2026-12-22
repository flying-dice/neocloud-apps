Feature: See each part of the machine

  Scenario: Inspect individual cores
    Given the "machine" screen
    When I tap "Processor"
    Then I see "Core 1"
    And I see "Core 8"

  Scenario: Break down memory
    Given the "machine" screen
    When I tap "Memory"
    Then I see "Used"
    And I see "Free"
    And I see "Total"
