@lanternreach @day @regression
Feature: Day events
  As a player
  I want town events to change who I can talk to and what I learn
  So that each day plays differently

  Background:
    Given I prefer reduced motion
    And I am following the "truth" run
    And I have started a new game

  Scenario: On day 2 a stranger names someone who knows something
    Given I have played day 1 up to its night
    When I continue from the night
    Then I am on day 2 of 4
    And the morning card shows the "stranger" event
    And the morning card says the stranger's tip from the engine

  Scenario: The stranger's tip and the clues so far go into the notebook
    Given I have played day 1
    And I have begun the day
    When I open the notebook
    Then the notebook holds the innkeeper's tip from the engine
    And the notebook lists exactly the clues the engine has found by day 2

  Scenario: On day 3 the morning card says Pip is ill
    Given I have played day 1
    And I have played day 2 up to its night
    When I continue from the night
    Then the morning card shows the "pip-ill" event

  Scenario: On day 3 Pip is absent and everyone else is there
    Given I have played day 1
    And I have played day 2
    When I begin the day
    Then everyone but Pip can be talked to

  Scenario: On day 3 the others still take whispers
    Given I have played day 1
    And I have played day 2
    And I have begun the day
    When I talk to Gus
    Then I am offered cards to whisper
    And no note says Pip is ill
