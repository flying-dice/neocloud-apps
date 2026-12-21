Feature: End a session I no longer need (story 019)
  Ending a session ends its shell and takes it out of the list. Ending one whose shell runs asks first (story 016).

  Scenario: Touch and hold a session to end it
    Given the "list" screen
    When I touch and hold "neocloud@vos-dev: ~/notes"
    And I tap "End Session"
    Then I see "End this session?"
    When I tap "End Session"
    Then I don't see "neocloud@vos-dev: ~/notes"
    And I see "neocloud@vos-dev: /var/log"

  Scenario: Swipe a session to end it
    Given the "list" screen
    When I swipe left on "neocloud@vos-dev: /var/log"
    And I tap "End"
    Then I see "End this session?"
    When I tap "End Session"
    Then I don't see "neocloud@vos-dev: /var/log"

  Scenario: End the open session from its menu
    Given the "session" screen
    When I tap "More"
    And I tap "End Session"
    And I tap "End Session"
    Then I don't see "neocloud@vos-dev: ~/notes"

  Scenario: Cancel keeps the session
    Given the "end-alert" screen
    When I tap "Cancel"
    Then I don't see "End this session?"
    And I see "neocloud@vos-dev: ~/notes"

  Scenario: A session whose shell has ended goes without asking
    Given the "list" screen
    When I touch and hold "Session 3"
    And I tap "End Session"
    Then I don't see "End this session?"
    And I don't see "Session 3"
