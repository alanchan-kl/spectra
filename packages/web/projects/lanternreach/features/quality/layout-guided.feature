@lanternreach @quality @layout @regression
Feature: Layout of the guided first game
  As a new player on a small phone
  I want Wren's introduction and pointer to fit the screen
  So that I can follow the guide without scrolling

  Background:
    Given I prefer reduced motion
    And I have never played before
    And the next game is drawn from seed 1

  Scenario: The guided morning card with Wren's introduction fits
    When I choose "Show me around" on first launch
    Then Wren introduces stage 1
    And the screen fits without sideways scroll
    And every control is at least 44px
    And nothing in the "event-card" section is cut off
    And the "begin-day" button is fully on screen

  Scenario: The pointer prompt fits
    Given I chose "Show me around" on first launch
    When I begin the day
    Then the pointer hint is fully on screen
    And the screen fits without sideways scroll
    And every control is at least 44px
