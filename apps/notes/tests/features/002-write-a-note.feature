Feature: Write a note

  Scenario: Write and reopen a new note
    Given the "list" screen
    When I tap "New Note"
    When I type "Weekend plans"
    When I tap "All Notes"
    When I tap "Weekend plans"
    Then I see "More"

  Scenario: See how much space remains
    Given the "near-limit" screen
    Then I see "19,240 of 20,000 characters"
