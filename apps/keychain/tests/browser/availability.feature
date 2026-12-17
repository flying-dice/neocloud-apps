Feature: Understand whether Keychain can open
  As a person opening Keychain on NeoCloud
  I want to understand whether the node can access its credential store

  Scenario: Read the checking state before JavaScript
    Given the sealed Keychain app at the slashless app mount
    When I open the app with JavaScript disabled
    Then the opening state is visible without a health request

  Scenario Outline: Open Keychain without a host credential adapter
    Given the sealed Keychain app and its read-only availability response
    When I open it on <device> in <appearance>
    Then I see Keychain unavailable and why
    And no credential controls, requests, or browser storage are used
    And the page fits the viewport and loads the bundled toolkit from its mount
    And I can open and leave the Library with accessible controls at narrower widths

    Examples:
      | device        | appearance |
      | iPhone        | light      |
      | iPhone        | dark       |
      | Minimum phone | light      |
      | Minimum phone | dark       |
      | iPad mini     | light      |
      | iPad mini     | dark       |
      | iPad          | light      |
      | iPad          | dark       |

  Scenario: See a pending check and retry a failed check with the keyboard
    Given the availability response is pending
    When I open Keychain
    Then I see that Keychain is opening
    When the health request fails
    Then a live announcement explains the error and offers Retry
    When I activate Retry by keyboard
    Then I see the pending check and cannot submit it again
    And keyboard focus is visible when the unavailable answer arrives

  Scenario Outline: Recover by touch when the health response is unusable
    Given the health check encounters <problem>
    When I open Keychain
    Then a live announcement explains the error and offers Retry
    When I tap the 44 pixel Retry target
    Then I see Keychain unavailable when the host response arrives

    Examples:
      | problem             |
      | unsupported adapter |
      | invalid JSON        |
      | empty explanation   |
      | offline            |
      | timeout            |
