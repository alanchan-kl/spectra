@lanternreach @onboarding @smoke
Feature: Begin
  As a player
  I want the game to wait for my first tap
  So that the title and its music start when I am ready

  Scenario: Tapping to begin opens the title
    Given I open the game
    When I tap to begin
    Then the title screen is shown
    And the screen fits without sideways scroll

  Scenario: A game in progress resumes straight to the day
    Given my saved game is a seed 7 game whose day has begun
    And I open the game
    When I tap to begin
    Then the day screen is shown
    And the title screen is not shown
