# Order entry on Questrade's advanced platform
Link: [case study link]
Summary: I led the redesign of order entry on Questrade Pro, Questrade's new platform for active traders. The goal was speed without mistakes.

My role: I led order entry end to end: research, synthesis, design, and defining how every input behaves.
Team: 2 engineering teams, 1 design system designer, 1 UX researcher [confirm what the researcher did]. The design system designer turned the input behavior I defined into reusable components [confirm the split].

Story:
Questrade wanted to grow its active trader community, so we rebuilt the whole advanced platform on a new foundation. I owned order entry, the moment a decision turns into money moving.

The trade desk told me no one complained about order entry, and traders knew it inside out. These were expert users who'd built habits around the tool, so instead of asking about the form, I looked at their whole journey: how they find an idea, decide and act [confirm number of traders and method]. Traders decide on charts, news and the option chain, and come to order entry to act. So its job is to be fast and exact at that moment.

Showing only what matters: each trader now sees what applies to them. Routing fields were shown to all 800K clients but needed by only 12, so they moved out of the way. The form became a single column that fits next to the chart and Level 2.

Every field works the same: there was no design system, so I defined how every input behaves. For fields with an option inside, like quantity in shares or dollars, the toggle lives inside the field: one tap to switch, and the unit sits with the number so the order reads at a glance. The rule: if a control changes a value, it lives inside that value.

Buy and sell: I proposed a toggle at the top, which let us show errors early, like selling more shares than you own. The team was split, so I tested both versions with active traders doing real tasks [confirm how many]. Traders were focused on price and quantity across several windows, and separate buttons made the choice more deliberate, even compared to a toggle with a "Buy HOOD" button. We prioritized preventing wrong-side orders over showing errors early. It was task-based testing on a tight timeline.

Options: placing an options trade took 15 steps [confirm 15 vs 16], against an industry average of about 7. Traders think of a strategy as just a way of trading options, so I folded strategies into options. That let order entry split in two, so the right one opens from wherever you start. On the option chain, you click the price and the order is already started.

Results:
- Options trades went from 15 steps to [7, confirm].
- In the first week of the beta, about 18K people used the new platform, where order entry was a core piece.
- Options made up 0.5% of trades on the new platform vs 0.2% on our other platforms, 2.5x.

What I'd do next time: ship a smaller slice earlier and use working AI prototypes to test in days, for example the buy/sell test in week two instead of month three.

Things NOT to say: week-one retention, trading volume, satisfaction scores or NPS, any revenue impact credited to order entry alone, any bracketed fact as if it's confirmed.
