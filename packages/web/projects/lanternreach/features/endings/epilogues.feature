@lanternreach @endings @regression @slow
Feature: Epilogues and badges
  As a player
  I want each ending to tell me what happened next and which badges I earned
  So that every game adds to my collection

  Scenario: A full win shows its epilogue as new, with its badges
    Given I am following a careful run that reveals the truth
    And I have started a new game
    When I play the run to its ending
    Then the epilogue for the run's secret and ending is shown
    And the epilogue is marked as new
    And the ending shows every badge the game awards for the run as earned

  Scenario: Reloading the ending keeps the epilogue and badges and counts the game once
    Given I am following a careful run that reveals the truth
    And I have started a new game
    And I have played the run to its ending
    When I return to the game
    Then the ending screen is shown
    And the epilogue for the run's secret and ending is shown
    And the epilogue is marked as new
    And the ending shows the "clean-hands" badge as earned
    And the Journal counts 1 game played

  Scenario: A second game with the same secret and ending shows the epilogue without New
    Given I am following a careful run that reveals the truth
    And my Journal already holds the epilogue for that secret and ending
    And I have started a new game
    When I play the run to its ending
    Then the epilogue for the run's secret and ending is shown
    And the epilogue is not marked as new

  Scenario: A guided win shows the epilogue and no badges
    Given I have never played before
    And the next game is drawn from seed 1
    And I chose "Show me around" on first launch
    When I play the guided game to its ending
    Then the ending is "truth"
    And the epilogue for the run's secret and ending is shown
    And the ending shows no badges
