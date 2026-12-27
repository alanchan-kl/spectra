@lanternreach @quality @regression
Feature: Theme assets
  As a player
  I want the game's fonts and pixel art to come with the game and stay crisp
  So that it looks right anywhere, with no outside requests

  Background:
    Given I prefer reduced motion

  Scenario: Fonts and sprites are served by the game itself
    Given I am watching for requests that leave the game
    And I am following the "wedding" run
    And I have started a new game
    When I play day 1 up to its night
    Then no request left the game
    And the "Pixelify Sans" font is loaded
    And the "DotGothic16" font is loaded

  Scenario: Portraits and the town are drawn without smoothing
    Given the next game is drawn from seed 1
    And I have started a new game
    And the town has been drawn
    And I have begun the day
    When I talk to Rosa
    Then the portrait and the town are scaled pixel for pixel
