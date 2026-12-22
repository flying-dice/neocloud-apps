Feature: Validate the container's settings
  A problem names the setting that needs attention.

  Scenario: An invalid name shows the naming rules
    Given the "new-invalid" screen
    Then I see "A name starts with a letter or digit, uses only letters, digits, “.”, “_” and “-”, and has at least 2 characters."
