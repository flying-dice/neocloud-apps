Feature: Add a name

  Scenario: Correct an address in the name field
    Given the "new-problem" screen
    Then I see "That’s an address. Put it in Address, and a name here, like nas.home."

  Scenario: Open the newly added answer
    Given the "new" screen
    When I type "desk.home"
    And I tap "Address"
    And I type "10.0.0.8"
    And I tap "Add"
    Then I see "desk.home"
    And I see "10.0.0.8"
    And I see "Delete Name"
