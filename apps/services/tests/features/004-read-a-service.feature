Feature: Read a service

  Scenario: Read the program and arguments
    Given the "service" screen
    Then I see "/usr/sbin/nginx"
    And I see "Arguments"

  Scenario: Distinguish missing and unsupported settings
    Given the "service-unreported" screen
    Then I see "Start Automatically, Not Available"
    And I see "Restart, Not Supported"

  Scenario: Explain why variable values are hidden
    Given the "service-end" screen
    Then I see "Environment"
    And I see "Only the environment’s variable names are shown: their values can hold passwords and keys."
