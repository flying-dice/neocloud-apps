Feature: Open the Pages workspace on NeoCloud
  # requirements/stories/019-open-the-pages-workspace-on-neocloud.md

  Scenario: Open Pages at its app mount
    Given a stock NeoCloud node with the Pages archive installed
    When I open the slashless Pages app address
    Then Framework7 controls load using the app's packaged assets
    And the app health endpoint reports "ok"

  Scenario: Browse the Pages workspace at both viewport sizes
    Given I have unlocked Pages and the connected provider has sites
    When I open Pages on a tablet
    Then the sidebar, Sites list and selected site's detail are visible
    When I open Pages on a phone
    Then the full-width Pages root shows Sites, Settings and Server Log with hosting status below
    And the root has no Back button
    When I select Sites
    Then the Sites list is shown and I can open a site's detail
    When I go back from the list to Pages and select Sites again
    Then the Sites list opens again

  Scenario: Hosting is unavailable on a stock node
    Given no operator-installed hosting capability
    When I open the Pages workspace
    Then the server status says "Hosting unavailable"
    And there are no published sites
    When I open Server Log
    Then I see why the log has no entries

  Scenario: Publish and remove an approved site
    Given I have unlocked Pages with the node's application access code
    When I add an approved folder with an available port
    Then its configured address appears and I can filter the list by its name or folder
    When I confirm Remove Site
    Then the site leaves the list and its folder is untouched

  Scenario: Preserve form input when publication fails
    Given I have unlocked Pages with the node's application access code
    When a provider refusal prevents publication
    Then the error is shown and the form keeps what I typed

  Scenario: Retry a failed site refresh
    Given I have loaded sites from the provider
    When the provider becomes unavailable on refresh
    Then Pages reports the problem and keeps the last known sites
    And I can try the refresh again
