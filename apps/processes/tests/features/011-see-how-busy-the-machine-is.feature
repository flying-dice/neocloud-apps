Feature: See how busy the machine is

  Scenario: Compare processor and memory
    Given the "machine" screen
    Then I see "40.6%"
    And I see "9.1 GB of 16 GB"

  Scenario: Wait for a second sample
    Given the "first-reading-machine" screen
    Then I see "CPU needs two readings. It appears after the next refresh."
