@lanternreach @quality @layout @regression
Feature: Layout of the Journal
  As a player with a full collection
  I want every Journal tab and the longest epilogue to fit
  So that I can read everything I have found

  Background:
    Given I prefer reduced motion
    And my Journal holds the full collection
    And I have opened the title
    And I have opened the Journal

  Scenario: Every Journal tab fits with Close on screen
    When I go through every Journal tab
    Then every screen I passed through fitted

  Scenario: The longest epilogue fits when open
    When I open the "smuggling" epilogue for the "truth" ending
    Then that epilogue's text is shown
    And nothing in the "journal-screen" section is cut off
    And the "close-journal" button is fully on screen
