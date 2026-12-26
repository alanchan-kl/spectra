@lanternreach @quality @layout @regression
Feature: Layout of the title and first launch
  As a player on a small phone
  I want the opening screens to fit, with every control big enough to tap
  So that I can start without zooming or scrolling

  Background:
    Given I prefer reduced motion

  Scenario: Fast double taps do not zoom the page
    When I open the title
    Then double-tap zoom is off and pinch zoom is still allowed

  Scenario: The title fits
    When I open the title
    Then the screen fits without sideways scroll
    And every control is at least 44px

  Scenario: How to play fits over the title
    Given I have opened the title
    When I open How to play
    Then the How to play sheet is shown
    And the screen fits without sideways scroll
    And every control is at least 44px
    And the "close-modal" button is fully on screen

  Scenario: The first-time question fits, both answers big enough to tap
    Given I have never played before
    And I open the game
    When I tap to begin
    Then the first-time question is shown
    And the screen fits without sideways scroll
    And every control is at least 44px
    And the "show-me-around" button is fully on screen
    And the "know-the-way" button is fully on screen
