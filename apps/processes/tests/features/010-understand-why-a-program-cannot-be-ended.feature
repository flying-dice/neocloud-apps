Feature: Understand why a program can't be ended

  Scenario: Ask an administrator
    Given the "system" screen
    Then I see "This program belongs to a user with more rights than Processes. Ask an administrator to end it."

  Scenario: Wait for a new program
    Given the "too-soon" screen
    Then I see "This program has only just started, so Processes can’t tell it apart from another one yet. Choose it again in a moment."

  Scenario: Identify an exited child
    Given the "zombie" screen
    Then I see "This program has exited, but the program that started it hasn’t cleared it. Only its parent can clear it."

  Scenario: Protect the host
    Given the "own" screen
    Then I see "Processes runs inside this program, so it can’t stop it."
