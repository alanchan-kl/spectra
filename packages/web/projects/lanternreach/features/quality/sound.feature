@lanternreach @quality @sound @regression
Feature: Sound
  As a player
  I want one switch that turns the music and effects off, and remembers it
  So that the game is quiet when I need it to be

  Scenario: Sound starts on, behind a full-size switch
    Given I have opened the title
    When I open How to play
    Then the sound switch reads "On" and is pressed
    And the sound switch is at least 44px tall

  Scenario: Turning the sound off shows at once and is saved
    Given I have opened the title
    And I have opened How to play
    When I turn the sound off
    Then the sound switch reads "Off" and is not pressed
    And the sound choice is saved as "off"

  Scenario: The sound choice survives a reload
    Given I have opened the title
    And I have opened How to play
    And I have turned the sound off
    When I return to the game
    And I open How to play
    Then the sound switch reads "Off" and is not pressed

  @slow
  Scenario: A full run with sound on plays to the ending
    Given I am following the "truth" run
    And I have started a new game
    When I play the run to its ending
    Then the ending is "truth"
