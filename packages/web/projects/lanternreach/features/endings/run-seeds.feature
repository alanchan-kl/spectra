@lanternreach @endings @regression
Feature: Scripted runs
  As a tester of the game
  I want every scripted run to still reach its ending in the engine
  So that a rebalance names the run to re-pick instead of failing somewhere else

  Scenario Outline: The engine still ends the <run> run the same way
    When the engine replays the "<run>" run
    Then it ends in "<ending>" after <days> days

    Examples: <run>
      | run          | ending  | days |
      | truth        | truth   | 4    |
      | hollow       | hollow  | 4    |
      | wedding      | wedding | 4    |
      | caught       | caught  | 4    |
      | caught-early | caught  | 2    |
