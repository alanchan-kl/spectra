@lanternreach @town @regression
Feature: Ambient town life
  As a player
  I want chimney smoke and gulls in the square, unless my device asks for less motion
  So that the town feels lived in and stays comfortable

  Scenario: Smoke and gulls run on a quiet day
    Given my saved game is the first day the engine draws "quiet"
    And I have returned to the game, with the town drawn
    When I begin the day
    Then the town's ambient life is "on"
    And a picture of the town is attached

  Scenario: Reduced motion turns ambient life off
    Given I prefer reduced motion
    And my saved game is the first day the engine draws "quiet"
    And I have returned to the game, with the town drawn
    When I begin the day
    Then the town's ambient life is "off"
