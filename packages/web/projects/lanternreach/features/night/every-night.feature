@lanternreach @night @regression
Feature: Every night agrees with the engine
  As a player
  I want what each night shows to be exactly what the rules decided
  So that I can trust the meters

  Scenario: After each of the 4 nights the log, the meters and the save agree
    Given I prefer reduced motion
    And I am following the "truth" run
    And I have started a new game
    When I play the run to its ending, keeping a record of each night
    Then the ending screen is shown
    And every night showed the engine's hops, meters and save
