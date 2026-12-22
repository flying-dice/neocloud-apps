Feature: Inspect a registration

  Scenario: Read a remote address
    Given the "list" screen
    When I tap "Build Bot"
    Then I see "ws://build.example.com:5424/acp"
    And I see "Notes"

  Scenario: Inspect a container
    Given the "list" screen
    When I tap "Infra Sysadmin"
    Then I see "sysadmin:latest"
    And I see "sysadmin-acp"
    And I see "/srv"

  Scenario: Read a program command
    Given the "list" screen
    When I tap "Local Helper"
    Then I see "/usr/local/bin/helper-acp"

  Scenario: Check an assistant and return
    Given the "card" screen
    When I tap "check"
    Then I see "OK"
    When I tap "OK"
    Then I don't see "OK"
    And I see "sysadmin:latest"

  Scenario: Open container logs
    Given the "card" screen
    When I tap "logs"
    Then I see "Reload"
    And I see "Done"

  Scenario: Close the logs
    Given the "logs" screen
    When I tap "Done"
    Then I see "Edit"
    And I don't see "Reload"
