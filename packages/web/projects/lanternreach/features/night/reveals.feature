@lanternreach @night @regression
Feature: Night reveals
  As a player
  I want the night log to name what it reveals, once, where it happened
  So that I learn who is who and what the town did

  Background:
    Given I prefer reduced motion

  Scenario: Day 1's night reveals the ally
    Given I am following the "truth" run
    And I have started a new game
    When I play day 1 up to its night
    Then the night shows the "ally" chip once
    And the night shows no "blabbermouth" chip

  Scenario: A hop through the blabbermouth shows its chip once
    Given I am following the "truth" run
    And I have started a new game
    And I have played day 1
    When I play day 2 up to its night
    Then the night shows the "blabbermouth" chip once
    And the blabbermouth's hop says "can't keep a secret!"
    And the night shows no "ally" chip

  Scenario: The market earns a chip only on hops it really changed
    Given I am following the "caught" run
    And I have started a new game
    And I have played day 1
    When I play day 2 up to its night
    Then the night shows an event chip for each hop the engine says the market changed

  Scenario: Bram's patrol shows on the hop it doubled
    Given I am following the "caught" run
    And I have started a new game
    And I have played day 1
    And I have played day 2
    When I play day 3 up to its night
    Then the patrol hop shows the "Bram on patrol" chip
