@lanternreach @endings @regression
Feature: Endings
  As a player
  I want every run to end the way the rules decide
  So that my choices matter

  Background:
    Given I prefer reduced motion

  Scenario: A new game starts on day 1 with empty meters
    Given the next game is drawn from seed 1
    When I start a new game
    Then I am on day 1 of 4
    And both meters are empty
    And the save is the engine's new game for seed 1

  Scenario Outline: The <run> run reaches its ending and the screen matches the engine
    Given I am following the "<run>" run
    And I have started a new game
    When I play the run to its ending
    Then the ending is "<ending>"
    And the ending title reads "<title>"
    And the meters show the engine's final state
    And the save matches the engine's final state
    And the epilogue for the run's secret and ending is shown

    Examples: <run>
      | run          | ending  | title              |
      | truth        | truth   | Truth revealed     |
      | hollow       | hollow  | Hollow victory     |
      | wedding      | wedding | Wedding goes ahead |
      | caught       | caught  | Caught             |
      | caught-early | caught  | Caught             |

  Scenario: Suspicion 5/5 ends the run at once
    Given I am following the "caught-early" run
    And I have started a new game
    When I play the run to its ending
    Then the ending is "caught"
    And no further day is offered
    And the meters show the engine's doubt with suspicion 5/5
    And the run ended before day 4

  Scenario Outline: The <run> ending shows the engine's grade
    Given I am following the "<run>" run
    And I have started a new game
    When I play the run to its ending
    Then the ending shows the engine's grade

    Examples: <run>
      | run        |
      | truth      |
      | loud-truth |
      | hollow     |
      | wedding    |
      | caught     |

  Scenario: Play again returns to a fresh title with no save
    Given I am following the "wedding" run
    And I have started a new game
    And I have played the run to its ending
    When I play again from the ending
    Then the title screen is shown
    And no save is kept

  Scenario: A new game after Play again starts afresh
    Given I am following the "wedding" run
    And I have started a new game
    And I have played the run to its ending
    And I have played again from the ending
    When I start a new game from the title
    Then I am on day 1 of 4
    And both meters are empty

  Scenario: A day offers exactly one whisper
    Given I am following the "wedding" run
    And I have started a new game
    When I play day 1 up to its night
    Then the day screen is gone
    And there is no whisper button
    And the save holds 1 whisper
    And the save is on the night phase
