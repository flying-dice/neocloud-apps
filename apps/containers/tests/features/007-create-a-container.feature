Feature: Create a container

  Scenario: Return to the form after a name conflict
    Given the "create-failure" screen
    Then I see "Couldn’t Create “web”"
    When I tap "OK"
    Then I see "Choose Image"
