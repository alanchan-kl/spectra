@lanternreach @save @regression
Feature: Save and resume
  As a player
  I want my game saved after every whisper and every night
  So that closing the app never loses my progress

  Background:
    Given I prefer reduced motion
    And I am following the "truth" run

  Scenario: Starting a game saves it at once
    When I start a new game
    Then the save is on the day phase

  Scenario: Whispering saves the game
    Given I have started a new game
    When I play day 1 up to its night
    Then the save matches the engine after day 1's whisper

  Scenario: Ending the night saves the game
    Given I have started a new game
    And I have played day 1 up to its night
    When I continue from the night
    Then the day screen is shown
    And the save matches the engine after day 1

  Scenario: Reloading on day 2 resumes day 2 with the same meters
    Given I have started a new game
    And I have played day 1
    When I return to the game
    Then the day screen is shown
    And I am on day 2 of 4
    And the meters show the engine's state after day 1
    And the save matches the engine after day 1

  Scenario: Reloading mid-night resumes the same night
    Given I have started a new game
    And I have played day 1 up to its night
    When I return to the game
    Then the night screen shows day 1's completed log
    And the meters show the engine's state after day 1's night

  Scenario: A resumed night carries on to day 2 without losing the whisper
    Given I have started a new game
    And I have played day 1 up to its night
    And I have returned to the game
    When I continue from the night
    Then I am on day 2 of 4
    And the save holds 1 whisper

  Scenario: Reloading on the ending screen shows the same ending
    Given I have started a new game
    And I have played the run to its ending
    When I return to the game
    Then the ending is "truth"
    And the meters show the engine's final state

  Scenario: Start over wipes the save
    Given I have started a new game
    And I have played day 1 up to its night
    When I start over from the menu
    And I return to the game
    Then the title screen is shown
    And no save is kept
