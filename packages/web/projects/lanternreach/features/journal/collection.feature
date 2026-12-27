@lanternreach @journal @regression @slow
Feature: Collection
  As a player
  I want the Journal to keep the epilogues and badges each game earned
  So that I can collect them all

  Scenario: The Journal records a finished run
    Given I prefer reduced motion
    And I am following the "truth" run
    And I have started a new game
    And I have played the run to its ending
    And I have played again from the ending
    When I open the Journal
    Then the run's secret is marked found
    And the "truth" ending is seen
    And the best grade is the engine's grade for the run
    And the Journal counts 1 game played

  Scenario: The Journal opens on the epilogues collected
    Given I am following a careful run that reveals the truth
    And I have started a new game
    And I have played the run to its ending
    And I have played again from the ending
    When I open the Journal
    Then the Epilogues tab is selected
    And the Epilogues tab reads "Epilogues 1/16"

  Scenario: A collected epilogue opens to its text
    Given I prefer reduced motion
    And I am following a careful run that reveals the truth
    And I have started a new game
    And I have played the run to its ending
    And I have played again from the ending
    And I have opened the Journal
    When I open the run's epilogue
    Then it expands to the epilogue for the run's secret and ending

  Scenario: The Badges tab shows what was earned
    Given I prefer reduced motion
    And I am following a careful run that reveals the truth
    And I have started a new game
    And I have played the run to its ending
    And I have played again from the ending
    And I have opened the Journal
    When I open the Badges tab
    Then the Badges tab is selected
    And the Journal shows the "clean-hands" badge as earned
    And the Journal shows the "master" badge as not earned
