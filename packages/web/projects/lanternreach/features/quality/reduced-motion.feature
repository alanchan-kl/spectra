@lanternreach @quality @a11y @regression
Feature: Reduced motion
  As a player who is sensitive to motion
  I want animation off when my device asks for it
  So that the game is comfortable to play

  Background:
    Given I am following the "truth" run

  Scenario: With reduced motion the night shows its end state at once
    Given I prefer reduced motion
    And I have started a new game
    When I play day 1 up to its night
    Then every hop of the night is shown at once
    And the meters show the engine's state after day 1's night
    And there is no button to show the whole night
    And no hop is animated

  Scenario: With reduced motion people are at their spots at once
    Given I prefer reduced motion
    And I have started a new game
    And the town has been drawn
    And I am watching who can be tapped during the stroll
    When I begin the day without waiting
    Then nobody walks to their spot
    And every tap target sits where its person stands on day 1
    And nobody walked

  Scenario: Without reduced motion the night animates
    Given I have started a new game
    When I play day 1 up to its night
    Then the night's hops are animated
