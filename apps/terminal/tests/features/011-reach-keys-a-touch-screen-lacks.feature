Feature: Reach the keys a touch screen lacks (story 011)
  Find special keys above the touch keyboard.

  Scenario: Reach the extra keys
    Given the "fresh" screen
    Then I see "Escape"
    And I see "Tab"
    And I see "Control"
    And I see "Up Arrow"
    And I see "Down Arrow"
    And I see "Left Arrow"
    And I see "Right Arrow"
