Feature: Know when a folder is missing

  Scenario: Isolate missing folders
    Given the "filter-missing" screen
    Then I see "Portfolio"
    And I see "The folder is not there."
    And I don't see "Blog"

  Scenario: Explain why Portfolio is unavailable
    Given the "site-missing" screen
    Then I see "The folder is not there. Portfolio isn’t served until its folder is back."
