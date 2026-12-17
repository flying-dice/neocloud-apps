Feature: Browse approved services
  Story: ../../requirements/stories/001-browse-services.md
  Scenario: Read a list even when one approved name cannot be read
    Given a manager returns running, starting, stopped, failed and unreadable service records
    When I open Services
    Then I see the approved names in natural order and a warning for the unreadable record
    And the unreadable record has an explanation in its own detail
    And the application sends only read requests
