@lanternreach @day @regression
Feature: Talking to the town
  As a player
  I want each person to tell me what they know, one new hint a day
  So that I gather clues before I whisper

  Background:
    Given I prefer reduced motion
    And the next game is drawn from seed 4
    And I have started a new game
    And I have begun the day

  Scenario: Talking to someone shows their hint
    When I talk to Rosa
    Then Rosa's hint from the engine is shown
    And the save records hints heard from Rosa

  Scenario: A hint heard goes into the notebook
    Given I have talked to Rosa
    When I open the notebook
    Then the notebook holds Rosa's hint, under her name

  Scenario: Escape closes the notebook and I am back in town
    Given I have opened the notebook
    When I press Escape
    Then the notebook is closed
    And Rosa can be talked to

  Scenario: Only one new hint a day
    Given I have talked to Rosa
    And I have left the conversation
    When I talk to Gus
    Then no hint is shown
    And Gus says "Gus has nothing new to tell you"
    And the save records hints heard from Rosa

  Scenario: The day's hint stays with the person who gave it
    Given I have talked to Rosa
    And I have left the conversation
    And I have talked to Gus
    And I have left the conversation
    When I talk to Rosa
    Then Rosa's hint from the engine is shown

  Scenario: Corin has no hint to give
    When I talk to Corin
    Then the conversation opens with no hint
    And the save records no hints heard

  Scenario: Talking to Corin does not use up the day's hint
    Given I have talked to Corin
    And I have left the conversation
    When I talk to Rosa
    Then Rosa's hint from the engine is shown

  Scenario: A reload after talking keeps the day going
    Given I have talked to Rosa
    When I return to the game
    Then the day screen is shown
    And the morning card is gone
    And I am on day 1 of 4

  Scenario: A hint heard before a reload is given again
    Given I have talked to Rosa
    And I have returned to the game
    When I talk to Rosa
    Then Rosa's hint from the engine is shown

  Scenario: The notebook keeps a hint across a reload
    Given I have talked to Rosa
    And I have returned to the game
    When I open the notebook
    Then the notebook holds Rosa's hint, under her name
