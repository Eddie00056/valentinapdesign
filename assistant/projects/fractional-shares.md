# Fractional Shares
Summary: I designed fractional shares at Questrade from 0→1, so people can invest by dollar amount instead of buying whole shares.

Why: Questrade had removed trading commissions, which opened new ways to grow. A full share of a big company can cost hundreds of dollars, so fractional shares made it more affordable to start.

Goal: make investing accessible to new investors without slowing down advanced traders.

My role: I led the design end to end. I validated the idea with research, got leadership's buy-in, iterated through usability testing, and oversaw design handoff and QA. I partnered with product on the alpha launch, and designed an in-app survey so we could learn from it.
Team: 4 engineering teams, 3 product managers, 1 UX researcher.
Timeline: the whole project took 4 months. The design itself took 3 weeks, across both apps.

Story:
One feature, two personas, two design languages. Newer investors want the simplest way to invest small amounts, and it could be the main reason they use the platform. Active traders see it as an extra tool for precision and managing risk. They use different apps, so the feature works the same everywhere, but each app shows it in its own way.
- Research: 228 customer interviews.
- The long-term vision covered US and Canadian stocks, market and limit orders, buying, selling and changing orders. The first release was US stocks, market orders and buying only, to get people their first fractional share and grow from there.
- The hard part was shipping for two platforms with two design directions at once. To get to market fast, I worked with engineering and product to cut the project into smaller releases. One shared foundation underneath, with the interface fitted to each app.
- I split the experience into two needs: finding which stocks can be bought in fractions, and placing the trade.

Finding them: the beta had a small "Fractional" label at the top of the stock page. If you're new to fractional shares, that label alone doesn't tell you what it means or why it matters. The public release used a clearer message, "Fractional shares available for AAPL". In the active trader app, the same message was fitted around the chart so it didn't get in the way.

Placing the trade, everyday app: ordering was four separate screens: pick the order type, enter how many shares, enter your price, then review. Fractions would have added another decision. Instead of adding a step, I turned four screens into one. You type a dollar amount and see right away how many shares it buys, with a one-tap switch between dollars and shares.

Placing the trade, EdgeMobile (the active trader app): traders already had a compact form they knew, so I added one new option to it instead of a new flow.

Errors: limit orders didn't support fractions yet. The first version was a red error. The final one tells people what to do: "Switch to market order to buy 1.5 shares, as limit orders don't support fractional trading yet." It's in blue instead of red, because they didn't do anything wrong.

Results, first month:
- $33M in total value traded. This is the value of the trades, not Questrade's revenue. If someone asks how much revenue it made, say that: $33M is what people traded in the first month, and revenue isn't a number I share.
- 65K trades, about $507 each on average.
- 47K clients used it.
- Nominated for the UX Design Awards, Fall 2025. It's a nomination, not a win.

