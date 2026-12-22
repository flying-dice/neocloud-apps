Feature: Create a container
  A failed creation leaves the form available for corrections.

  Scenario: Dismissing the name conflict returns to the form
    Given the "create-failure" screen
    Then I see "Couldn’t Create “web”"
    When I tap "OK"
    Then I see "Choose Image"
