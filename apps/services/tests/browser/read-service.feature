Feature: Read a service
  Story: ../../requirements/stories/004-read-a-service.md
  Scenario: Read the operator-approved status fields
    Given a service reports its state, start mode and process ID
    When I select the service
    Then I see the reported status and settings in words
    And unavailable definition data is identified explicitly
    And there are no controls for changing service state or settings
