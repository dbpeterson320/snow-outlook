# Davenport

Couch games for one TV and every phone. Open the page on the TV, point each phone's camera at the square, play. No accounts, no app, nothing saved online.

Try it alone on one phone: `demo.html` (three pretend players join you).

| Game | Players | What it is |
| --- | --- | --- |
| Big Whoops | 1 to 8 | Snowmobile race down a bumpy trail. Phones steer up and down and boost. |
| Shhh, Moose | 1 to 8 | One button. Hold to tiptoe, let go before the moose wakes. |
| Three-Part Monster | 2 to 8 | Everyone draws a head, a middle or feet in secret, then names and votes. |
| The Big Chair | 2 to 8 | One person answers about themselves, everyone else guesses. |

## How it fits together

- This folder is the whole site. Any plain web host works. No build step. Its tests are kept with the task that made it.
- The TV page runs every rule and draws the whole picture (`tv.js`, `game-*.js`). Phones only show the control the TV asks for (`phone.js`). To add a game, add one `game-*.js` and a script tag.
- `net.js` is the wire. Normally phones talk to the TV straight across the Wi-Fi (WebRTC), after the free public PeerJS service introduces them. Names and drawings do not go through that service.
- Helping whoever is behind: in the race they go a bit faster and find gas sooner. With the moose, a full belly slows the leader.

