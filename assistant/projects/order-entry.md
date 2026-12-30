# Order entry on Questrade Pro
Summary: I led the redesign of order entry on Questrade Pro, Questrade's new platform for active traders. The goal was speed without mistakes.

My role: I led order entry end to end: research, synthesis, design, and defining how every input behaves.
Team: 2 engineering teams, 1 design system designer, 1 UX researcher, over 5 months of design. The UX researcher helped recruit the right traders. The design system designer set the visual foundations, like type, color and spacing. I defined how the inputs are structured and behave, and documented it. Together with engineering we turned that into reusable components.

Story:
Questrade wanted to grow its active trader community, so we rebuilt the whole advanced platform on a new foundation. I owned order entry, the moment a decision turns into money moving.

The trade desk told me no one complained about order entry, and traders knew it inside out. These were expert users who'd built habits around the tool, so asking about the form would only have led to small tweaks. I started with existing clients, saw that, and changed the research. Instead I looked at their whole journey: how they find an idea, decide and act. I interviewed 50 active traders. Traders decide on charts, news and the option chain, and come to order entry to act. So its job is to be fast and exact at that moment.

Showing only what matters: each trader now sees what applies to them. Two routing fields were shown to all 800K clients. One only applies to US stocks and the other to Canadian ones, and only 12 clients, with special permission from the trade desk, could use them. So they moved out of the way. I brought engineering and the trade desk together to decide which fields were needed, when, and for whom. Nothing traders relied on was taken away; they just had less to read at any one moment.

Layout: traders build their own workspace out of widgets and watch several at once. A trader checks the chart, the quote and their positions while placing an order. A horizontal form took space from those, so the form became a single column that fits beside them. I also tried two columns, but fields appear and disappear depending on the order, and one column stays easy to read top to bottom. Labels sit beside the fields, which keeps the form short and quick to scan.

Bracket orders: a trader sets a price to take a profit and a price to limit a loss, in advance. Not everyone needs that on every trade. I explored toggles and an overflow menu, and chose to reveal the extra fields only when asked for. Simple trades stay simple, and there's room to add more later. When fields appear, the widget grows in a predictable way, so traders can see what changed.

Every field works the same: there was no design system, so I defined how every input behaves. For fields with an option inside, like quantity in shares or dollars, I compared two places for the option. Next to the label it becomes a dropdown: open it, then pick, which is two extra actions every time. Inside the field it's a toggle: one tap to switch, and the unit sits with the number so the order reads at a glance. The rule: if a control changes a value, it lives inside that value. Once you've learned one field, you know the next. The pattern started in order entry and other parts of the platform adopted it. I also defined validation, error messages and the error states.

Buy and sell: the original had two separate buttons. I proposed a toggle at the top, because choosing a side first seemed closer to how traders think, and it let us show errors early, like selling more shares than you own. The team was split, so I tested both versions with active traders doing real tasks [confirm how many]. Traders were focused on price and quantity across several windows, and separate buttons made the choice more deliberate, even compared to a toggle with a "Buy HOOD" button. We prioritized preventing wrong-side orders over showing errors early. Traders often forgot to change the toggle. It was task-based testing on a tight timeline, not live trading. The switch at the top led to more errors in testing. It can sound absurd that two buttons needed their own study, but it was the first time the company had researched it. The answer became the pattern across Questrade's trading platforms.

Options: placing an options trade took 15 steps, which I mapped out myself, against an industry average of about 7. Traders think of a strategy as just a way of trading options, so I folded strategies into options. That let order entry split in two, so the right one opens from wherever you start. On the option chain, you click the price and the order is already started. The original scope kept the chain as a research tool only. The research showed traders decide there, so I pushed to let them trade there too. Splitting the widgets also made it simpler for engineering to build.

What we did first: I found two opportunities, making order entry faster and making it smarter. The second needed much more back-end work. With engineering leads and leadership, we agreed the beta would focus on speed.

After the beta: we added an estimated order total, and an estimated profit and loss on bracket orders, so traders didn't have to work it out themselves.

Results:
- Options trades went from 15 steps to 7.
- In the first week of the beta, about 18K people used the new platform, where order entry was a core piece.
- 3x fewer errors when placing a stock trade.
- 60K options contracts traded.
- Options made up 0.5% of trades on the new platform vs 0.2% on our other platforms, 2.5x.

If someone asks about a "60% faster" or "65% faster" figure, say plainly that it's about steps, not a timed measurement: an options trade went from 15 steps to 7.

What I'd do next time: ship a smaller slice earlier and use working AI prototypes to test in days, for example the buy/sell test in week two instead of month three. The first release aimed to launch with nearly everything, and I'd break it up more. I'd also measure the time to place an order, and how many people place an options trade from the option chain.

Things NOT to say: week-one retention, satisfaction scores or NPS, any revenue impact credited to order entry alone, any bracketed fact as if it's confirmed.
