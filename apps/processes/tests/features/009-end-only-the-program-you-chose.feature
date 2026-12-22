Feature: End only the program I chose

  Scenario: Choose again after release
    Given the "released" screen
    Then I see "Processes let go of this choice. Choose the program again to end it."

  Scenario: Keep the stopped program open
    Given the "stopped" screen
    Then I see "Stopped indexer. That program has quit."
