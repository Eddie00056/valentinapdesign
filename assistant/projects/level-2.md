# Level 2
Summary: Level 2 is a self-initiated redesign study with a working, interactive prototype. It isn't a shipped Questrade project and it has no results. If someone asks about its impact or results, answer that: it's a study I started myself, so there are no results to report, and say what it set out to do.

What Level 2 is: a trading widget that shows market depth, meaning the buy and sell orders waiting at each price. The version I designed is a ladder, with prices stacked in a column.

The opportunity: Level 2 is mostly used to read the market. Traders can see the depth, but have limited ways to place trades, find and change working orders, or manage a position without leaving it.

Goal: shorten the gap between understanding the market and acting on it. Three goals:
- Place quick buy and sell orders straight from market depth.
- Adjust working orders as the market moves.
- Manage or close an open position from the widget.

Problem 1, orders and positions were hard to manage: open orders were hard to find, positions couldn't be closed from the widget, and the same cancel/close icon did different things in different states.
What I designed: a pill that opens a list of working orders, each with Cancel and Replace. The position sits on the ladder with its own menu: close it, set a stop, set a limit, or set take profit and stop loss. While setting a stop, a line connects the position to the price you're hovering and previews the loss in dollars.

Problem 2, placing an order from Level 2 was ambiguous (this is the Level 2 widget, not the Questrade Pro order entry form): the quantity control sat between Buy and Sell, so it wasn't clear how many shares would be placed.
What I designed: Buy and Sell grouped together, with quantity as one shared last field. Hovering a price shows the whole order before you commit, like "Buy limit, 10 at 118.40".

Kept on purpose: placing orders directly from the ladder, and the pill and popover patterns already in the product.

You can try the interactive prototype from the case study page.
