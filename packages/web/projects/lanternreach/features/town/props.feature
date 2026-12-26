@lanternreach @town @regression
Feature: Props
  As a player
  I want every prop in the square to answer a tap without changing my game, except the fountain
  So that I can play with the town and make one wish per game

  Background:
    Given I prefer reduced motion

  Scenario: Every prop is a full-size button that never changes the game
    Given the next game is drawn from seed 1
    And I have started a new game
    And I have begun the day
    When I tap every prop in turn
    Then every prop was one full-size button on screen that opened nobody
    And at least 8 props were reached by a finger
    And the game was not changed
    And no wish is made
    And there is no separate wish button
    And the props come after the people in page order

  Scenario: Two fountain taps make no wish
    Given I am following the "wedding" run
    And I have started a new game
    And I have begun the day
    When I tap the fountain 2 times
    Then no wish is made
    And the save says the wish is unused

  Scenario: The fountain count starts again each day
    Given I am following the "wedding" run
    And I have started a new game
    And I have begun the day
    And I have tapped the fountain 2 times
    And I have finished day 1 as the run says
    And I have begun the day
    When I tap the fountain 2 times
    Then no wish is made

  Scenario: The third fountain tap in a day makes the wish the engine decides
    Given I am following the "wedding" run
    And I have started a new game
    And I have begun the day
    And I have finished day 1 as the run says
    And I have begun the day
    And I have tapped the fountain 2 times
    When I tap the fountain 1 time
    Then the wish reveals the trait the engine picks
    And the save holds the wish as the engine makes it

  Scenario: A second wish is never granted
    Given I am following the "wedding" run
    And I have started a new game
    And I have begun the day
    And I have finished day 1 as the run says
    And I have begun the day
    And I have made the fountain wish
    When I tap the fountain 3 times
    Then no wish is made
    And the save has not changed since the wish

  Scenario: The person the wish revealed gets a notebook page
    Given I am following the "wedding" run
    And I have started a new game
    And I have begun the day
    And I have finished day 1 as the run says
    And I have begun the day
    And I have made the fountain wish
    When I open the notebook
    Then the notebook has a page for the person the wish revealed

  Scenario: Fountain taps during a conversation do not count
    Given I am following the "wedding" run
    And I have started a new game
    And I have begun the day
    And I have talked to Rosa
    When I tap the fountain 3 times
    Then no wish is made
    And the save says the wish is unused

  Scenario: After the conversation, three fountain taps make the wish
    Given I am following the "wedding" run
    And I have started a new game
    And I have begun the day
    And I have talked to Rosa
    And I have tapped the fountain 3 times
    And I have left the conversation
    When I tap the fountain 3 times
    Then the wish toast says "A wish comes true!"
    And the save says the wish is used

  Scenario: A person standing by a tree still gets the tap
    Given the next game is drawn from the first seed with someone by the west tree on day 1
    And I have started a new game
    And I have begun the day
    When I tap where that person and the tree overlap
    Then the conversation with that person opens

  Scenario: With reduced motion a prop tap still glows briefly
    Given the next game is drawn from seed 1
    And I have started a new game
    And I have begun the day
    When I tap the fountain 1 time
    Then the town shows the "fountain" effect
    And the town is still again within 5 seconds
