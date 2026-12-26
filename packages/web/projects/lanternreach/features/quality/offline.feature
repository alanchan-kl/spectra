@lanternreach @quality @offline @regression
Feature: Offline play
  As a player on a phone
  I want the game to work after one visit with no network
  So that I can play anywhere

  Background:
    Given I prefer reduced motion
    And I am following the "wedding" run
    And I have played once online until the game was stored offline

  Scenario: The game reloads offline with its town and fonts
    When I go offline
    And I return to the game
    Then the day screen is shown
    And the town has been drawn
    And the "Pixelify Sans" font is loaded

  @slow
  Scenario: A whole run plays offline and saves as it goes
    Given I have gone offline and returned to the game
    When I play the run to its ending
    Then the ending is "wedding"
    And the meters show the engine's final state
    And the save matches the engine's final state
    And no request failed while offline
