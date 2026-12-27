@lanternreach @quality @layout @regression
Feature: Layout of the night and the ending
  As a player on a small phone
  I want the longest night logs and every ending to fit
  So that Continue and Play again are always within reach

  Background:
    Given I prefer reduced motion

  Scenario: Every night and the ending of a full run fit
    Given I am following the "truth" run
    And I have started a new game
    When I play the run to its ending, checking each night's layout
    Then every screen I passed through fitted
    And the screen fits without sideways scroll
    And every control is at least 44px
    And the "play-again" button is fully on screen

  Scenario: The guided ending checklist fits
    Given my path is guided stage 2
    And my saved game is the finished guided game of seed 1
    When I return to the game
    Then the ending checklist is shown
    And the screen fits without sideways scroll
    And every control is at least 44px
    And the "play-again" button is fully on screen

  Scenario: The full ending with all five checks fits
    Given my path is guided stage 2
    And my saved game is the finished "caught" run
    When I return to the game
    Then the ending checklist has 5 checks
    And the screen fits without sideways scroll
    And every control is at least 44px
    And the ending tip is shown
    And the "play-again" button is fully on screen

  Scenario: The ending with a new epilogue and two badges fits
    Given my Journal and save are from a careful win that just earned a new epilogue and two badges
    When I return to the game
    Then the ending shows the epilogue with 2 badges earned
    And the screen fits without sideways scroll
    And every control is at least 44px
    And nothing in the "epilogue" section is cut off
    And the "play-again" button is fully on screen
