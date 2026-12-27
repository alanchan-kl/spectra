@lanternreach @town @regression
Feature: Bram's patrol
  As a player
  I want Bram to walk his patrol loop and stop when I talk to him
  So that the patrol feels alive but I can still reach him

  Background:
    Given my saved game is the first day the engine draws "patrol"
    And the game clock is under test control
    And I have returned to the game, with the town drawn
    And I am watching Bram's patrol

  Scenario: Bram walks his loop and can be tapped only where he stops
    When I begin the day without waiting
    Then Bram sets off on his patrol and his button is gone while he walks
    And Bram stops at a patrol stop with his button over him
    And a picture of the town is attached

  Scenario: Bram stays put while I talk to him
    Given I have begun the day
    And Bram has stopped at a patrol stop
    When I talk to Bram
    Then Bram stays where he stopped well past his usual pause
    And Bram walked, his button never showed while he walked, and only the morning stroll raised the stroll flag
