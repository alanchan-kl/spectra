@lanternreach @day @regression
Feature: The moved-up wedding
  As a player close to the truth
  I want the wedding to move up only when I can still win tonight
  So that the surprise is fair

  Background:
    Given I prefer reduced motion

  Scenario: With the proof found, the morning card says it is my last day
    Given my saved game is on day 3 of seed 1, with the proof found
    When I return to the game
    Then the morning card shows the "moved-up" event
    And the morning card says "The wedding is moved up! Tomorrow's festival is today: this is your last day."

  Scenario: With the proof found, day 3 becomes the last day
    Given my saved game is on day 3 of seed 1, with the proof found
    And I have returned to the game
    When I begin the day
    Then I am on day 3 of 3
    And the save says the last day is 3

  Scenario: Without the proof, day 3 is quiet
    Given my saved game is on day 3 of seed 1, without the proof
    When I return to the game
    Then the morning card shows the "quiet" event
    And the morning card does not mention "moved up"

  Scenario: Without the proof, the game keeps its four days
    Given my saved game is on day 3 of seed 1, without the proof
    And I have returned to the game
    When I begin the day
    Then I am on day 3 of 4
