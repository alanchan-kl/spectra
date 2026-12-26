@lanternreach @endings @regression @slow
Feature: A full run at real speed
  As a player
  I want a whole game with every stroll and animated night to play through
  So that the game works as it is really played

  Scenario: Four days with animated nights reach Truth revealed
    Given I am following the "truth" run
    And I have started a new game
    When I play the run to its ending, watching each night's first hop
    Then the ending is "truth"
    And the ending title reads "Truth revealed"
    And the meters show the engine's final state
    And the save matches the engine's final state
