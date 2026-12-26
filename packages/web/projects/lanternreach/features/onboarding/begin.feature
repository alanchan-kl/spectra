@lanternreach @onboarding @smoke
Feature: Begin
  As a player
  I want the game to wait for my first tap
  So that the title and its music start when I am ready

  Scenario: Tapping to begin opens the title
    Given I open the game for the first time
    When I tap to begin
    Then the title screen is shown
    And the screen fits without sideways scroll
