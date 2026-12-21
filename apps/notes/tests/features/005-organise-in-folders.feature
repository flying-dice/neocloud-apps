Feature: Add and delete folders
  A new folder shows at once; a deleted folder is gone, once the person has confirmed.

  Scenario: Saving a new folder adds it
    Given the "new-folder-named" screen
    When I tap "Save"
    Then I see "Garden"

  Scenario: Confirming the delete removes the folder
    Given the "delete-folder" screen
    When I tap "Delete"
    Then I don't see "Work"

  Scenario: Cancelling keeps the folder
    Given the "delete-folder" screen
    When I tap "Cancel"
    Then I see "Work"

  Scenario: Correct a name already in use
    Given the "name-taken" screen
    When I tap "OK"
    Then I see "New Folder"
    Then I see "Save"
