# Stories: requirements/stories/025-use-containers-on-neocloud.md
# Scope: requirements/designs/003-neocloud-migration.md
Feature: Browse and inspect the containers assigned to this deployment
  As a Containers operator
  I want to open the workspace and see scoped metadata
  So that I can check a container without giving the browser Docker credentials

  Scenario: Open scoped Docker inventory directly
    Given the packaged Containers app is mounted at /apps/containers without a trailing slash
    When I open or reload it
    Then the scoped inventory appears without an access code or a Lock Docker action
    When I inspect a container
    Then I see its read-only metadata and unavailable actions have an explanation

  Scenario: Navigate between containers and details
    Given a wide or compact touch-enabled browser
    When I open a container with a long image name
    Then the list and inspector coexist on wide screens and a back action restores the compact list
    And the viewport does not scroll horizontally

  Scenario: Recover from a Docker refusal
    Given Docker is unreachable
    When I open Containers
    Then loading and provider refusal are distinct from an empty inventory
    When I retry after Docker recovers
    Then the scoped list is shown

  Scenario: Keep the boundaries around Docker and recipes
    Given the Containers workspace is open
    Then recipe mutations require the workspace request header
    And requests to change Docker state are refused
    And the compatibility Docker API still requires its configured bearer

  Scenario: Draw skeletons while Docker answers
    Given the fixture provider that serves the approved card's containers
    When the inventory, a container, its output and the Images list are each held before they answer
    Then each pane draws the Kit's skeleton with one hidden status naming what is loading
    And no Loading or Reading line is drawn
    And the first container row lands where its placeholder was

  Scenario: Keep keyboard focus while the window is resized
    Given app-gateway is open beside the list at desktop width
    When its row has focus and the window narrows to a tablet and widens again
    Then the row keeps focus
    When the window narrows to a phone and widens to a tablet and a desktop
    Then the inspector's title has focus
    When the sidebar's Images has focus and the window narrows to a tablet and widens again
    Then the sidebar button has focus at the tablet and the sidebar title at the desktop
    And the search field keeps focus through tablet and desktop widths
