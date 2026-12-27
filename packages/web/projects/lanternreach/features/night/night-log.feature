@lanternreach @night @regression
Feature: Night log
  As a player
  I want to watch my rumour spread hop by hop
  So that I see exactly what my whisper did

  Background:
    Given I am following the "truth" run
    And the game clock is under test control
    And I have started a new game
    And I have begun the day and the clock is paused

  Scenario: Hops appear one at a time, in engine order, with the engine's words
    When I whisper as the run says on day 1
    Then no hop is shown yet
    And as the night plays, each hop appears in engine order with the engine's words

  Scenario: The meters move hop by hop to the saved result
    When I whisper as the run says on day 1
    Then the meters show the night's starting values
    And as the night plays, the meters move one hop at a time to the night's result
    And the save holds the engine's night, and the meters match it

  Scenario: Show the whole night reveals every hop at once
    Given I have whispered as the run says on day 1
    When I ask to see the whole night before any hop is shown
    Then every hop of the night is shown
    And there is no button to show the whole night
    And the meters show the engine's state after day 1's night

  Scenario: Continue works in the middle of the night
    Given I have whispered as the run says on day 1
    And the first hop has been shown
    When I continue from the night
    Then I am on day 2 of 4
    And the meters show the engine's state after day 1
