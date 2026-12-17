Feature: Browse notes in the Notes window
  As a Notes user, I want the approved iPad layout to fit my window so that I can move between folders and read or edit a note.

  Scenario: Browse folders and notes on iPad
    Given the Notes demo is open at 1032 by 1376
    Then the folders, grouped notes and editor are visible together
    And the selected folder and note are tinted
    And the window uses Framework7's iOS controls and icons, bundled with the app
    And the section headings are 17 pt regular in the secondary grey
    And each row's preview, time and folder are in the card's half-black grey

  Scenario: Wait for notes to load
    Given the Notes API has not answered yet
    Then the folders and the list show placeholder rows in the shape of the real ones
    And no empty state, count or New Note button is shown
    When the notes arrive
    Then the rows take the placeholders' place

  Scenario: Navigate from a compact window
    Given the Notes demo is open at 768 pixels wide
    When I open Folders and choose Work
    Then the folders drawer closes and the Work list stays beside the editor
    When I resize to 360 pixels wide and open a note
    Then the selected note occupies the window without horizontal overflow
    When I use Back to Work
    Then the Work list is visible again

  Scenario: Read the grouped list in dark mode
    Given the Notes demo is open at 1032 by 1376 in dark mode
    Then the note list and detail follow the dark appearance
    And the note groups and selected note remain distinguishable

  Scenario: Dismiss menus, forms and alerts quickly
    Given a note is open at 1032 by 1376
    When I open and dismiss the note's menu, and replace it with Move to folder, faster than a transition
    Then no menu or backdrop is left on screen and focus returns to the More button
    And a menu open while the window crosses a breakpoint closes
    When I dismiss New Folder and Delete Folder as they open
    Then each opens again and works from the keyboard

  Scenario: Type while the software keyboard is up
    Given a short note or a long note of many lines is open on an iPhone, upright or turned
    When the keyboard takes the bottom of the window while I type
    Then the text I am typing stays focused and kept
    And the line with the caret is readable, below the note's translucent bar and above the keyboard
