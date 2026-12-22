Feature: Open a site's address

  Scenario: Read both ways to reach Blog
    Given the "site" screen
    Then I see "studio.local:8081"
    And I see "blog.home"

  Scenario: Explain when disabled addresses work
    Given the "site-off" screen
    Then I see "The site is off. Its addresses work once it’s on."
