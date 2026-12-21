Feature: Find a note

  Scenario: Find words across folders
    Given the "folder" screen
    When I tap "Search"
    When I type "BEANS milk"
    Then I see "Results from All Folders"
    Then I see "Shopping"
    Then I see "1 Note"
    Then I don't see "Shell rollout"

  Scenario: Read the whole unmatched query
    Given the "search-empty" screen
    Then I see "No Results for “zebra crossing”"
