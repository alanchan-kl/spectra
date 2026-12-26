@lanternreach @save @regression
Feature: Damaged saves
  As a player
  I want a broken or outdated save to be cleared with a notice
  So that the game never crashes and I can always start again

  Background:
    Given I prefer reduced motion

  Scenario Outline: A damaged save is cleared with a notice
    Given my save is <problem>
    When I return to the game
    Then the title shows a save notice
    And no save is kept

    Examples: <problem>
      | problem                    |
      | not JSON at all            |
      | an old save version        |
      | valid JSON, wrong shape    |
      | a night with no night log  |
      | a doubt value out of range |

  Scenario Outline: A new game starts after a damaged save
    Given my save is <problem>
    And I have returned to the game
    When I start a new game from the title
    Then I am on day 1 of 4
    And both meters are empty
    And no save notice is shown

    Examples: <problem>
      | problem                    |
      | not JSON at all            |
      | an old save version        |
      | valid JSON, wrong shape    |
      | a night with no night log  |
      | a doubt value out of range |

  Scenario: A returning first-version player is told the town has changed
    Given I have a save from the first version of the game
    When I return to the game
    Then the title shows the notice that the town has changed
    And neither the old nor the new save is kept

  Scenario: A healthy save shows no notice
    Given I am following the "truth" run
    And I have started a new game
    When I return to the game
    Then the day screen is shown
    And no save notice is shown
