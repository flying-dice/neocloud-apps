Feature: Know why services do not load
  Story: ../../requirements/stories/012-recover-when-nothing-loads.md
  Scenario: Distinguish no service manager from a healthy empty list
    Given the provider has no service manager
    When I open Services
    Then I see why the service manager is unavailable
    When a service manager with no approved services answers and I retry
    Then I see the healthy empty state

  Scenario: Load the inventory as soon as Services is ready
    Given the browser is still loading the Services module
    Then the page does not request service data yet
    When the Services module finishes loading
    Then I see the approved services without entering credentials
