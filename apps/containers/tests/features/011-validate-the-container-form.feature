Feature: Validate the container's settings

  Scenario: Identify an invalid name
    Given the "new-invalid" screen
    Then I see "A name starts with a letter or digit, uses only letters, digits, “.”, “_” and “-”, and has at least 2 characters."
