@lanternreach @onboarding @regression @slow
Feature: Guided path
  As a new player
  I want each finished guided game to explain itself and unlock the next stage
  So that I learn one rule at a time

  Background:
    Given I have never played before
    And the next game is drawn from seed 1
    And I chose "Show me around" on first launch

  Scenario: A finished guided game explains its ending
    When I play the guided game to its ending
    Then the ending is "truth"
    And the ending checklist matches the game's own explanation
    And no grade is shown

  Scenario: Reloading the ending moves the path on only once
    Given I have played the guided game to its ending
    When I return to the game
    And I play again and start the next game
    Then my path is saved as guided stage 2
    And Wren introduces stage 2
    And I see the suspicion meter
