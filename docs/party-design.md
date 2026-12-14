# Big Bang Arcade · Party play

The player should only have to send one invitation for the night. A party is separate from the match, so a friend can join mid-game, watch, vote in the lobby and take a seat next round. The original walkable lobby, solo sports and timing challenges remain available.

## What informed the build

| Reference | What we took into the arcade |
| --- | --- |
| [Xbox Multiplayer Activity](https://learn.microsoft.com/en-us/gaming/gdk/docs/services/multiplayer/mpa/live-mpa-overview?view=gdk-2604) | A link launches the intended session, and a rejoin action remains visible. |
| [PlayStation session sharing](https://blog.playstation.com/2024/05/01/introducing-a-new-way-to-invite-ps5-players-into-your-multiplayer-sessions/) | Offer QR, native share and copy on the same room card. Generate QR locally. |
| [Nintendo GameShare](https://www.nintendo.com/us/whatsnew/learn-all-about-how-you-can-share-compatible-games-with-your-friends/) | One host sets up the game. Friends use a nickname and browser. |
| [Epic lobby interface](https://dev.epicgames.com/documentation/unreal-engine/lobbies-interface-in-unreal-engine) | Store readiness and votes per member, support promotion and separate room state from match state. |
| [Apple Game Center challenges](https://developer.apple.com/help/app-store-connect/configure-game-center/manage-challenges/) | Share a completed run and return later to see a friend’s best response. |

The X posts below are creator demonstrations and claims, not independent tests of their software or retention.

- [Iron Run](https://x.com/thami_tsa/status/2131886829842681861) shows a small group sharing a browser racing game. Make a few familiar tables work well together.
- [Tycoonist](https://x.com/yugpatel/status/2109910945074172313) and [Rumble Reef](https://x.com/GogineniG43246/status/2112687884671320562) put a short join path first. Keep a game invitation usable without an app install.
- [Egg Heist](https://x.com/zafkiv/status/2120497499077050481) highlights the appeal of a simple shared objective. Team Bowl gives different skill levels a shared score.
- [Alex Castle](https://x.com/Alexxcastlee/status/2132178190265123116) highlights an AI-assisted build and instant invitations. [Only1elite](https://x.com/elite_developer/status/2082073735117344939) shows the utility of a room code. Use both a shareable URL and a manual code.

## Games and assistance

- 9-Ball and arcade 8-Ball support two players or alternating-shot doubles. Partners sit in seats 1 and 3, and 2 and 4. In 8-Ball a legal pot assigns groups. Early or foul eights lose. There are no called pockets.
- Bowling is the arcade three-frame sprint, including fill balls. Two to four can compete individually. Four can play in pairs with combined scores.
- Air Hockey is first to five. Each player defends the bottom of their display. The red client simulates, the blue client sends a paddle target and acknowledges the goal after seeing the puck cross. Rejoins preserve confirmed goals and reset the rally. This is casual play. Neither streamed inputs nor a compromised pair of clients should be trusted for ranked prizes.
- Solo Pool, Bowling and both Big Bang Roll modes offer seven-day score links. The server computes scores from shots. A comparison shows the best submission per player.
- Pick for us ranks eligible tables by votes, group size and the previous game. Coach tip tries up to 24 shots in copies of the current table, then suggests aim and power. It never fires or moves the controls. No external AI service, account data transfer to a model, or model subscription is required. For a future conversational coach, limit observations to the public game state. A suggestion should never commit a move.
- Rooms expire after 24 hours. Seven-day challenges accept 64 friends. Up to eight can join a room. Ready players take seats in join order, others watch. Host handoff occurs on explicit promotion, leaving or a 45-second absence. Closing the panel keeps the party and rejoin button. A player leaving an active seat cancels that round.
- A new profile can receive one referral credit in its first day from an older player. The first eligible finish qualifies once. Real-time matches need at least two scoring actions and ten seconds. The daily cap is ten credits per inviter over a rolling 24 hours. Both sides earn 25 social points. These track progress only. Party badges appear at 3, 5, 10, 25 and 50 qualifying friends. No tokens, purchases or cash balances change. Guests are profiles, not proof of distinct humans.

## Test and rollout

Run `npm test` on a clean checkout. The database test runs the migration in PGlite and exercises the exact edge handler with a local PostgREST adapter and synthetic guest identities. It does not verify production credentials or network latency. Run `node tools/party-preview.mjs` and open the printed loopback URL for three 390px clients using a shared in-memory referee and BroadcastChannel. Use this screen for room and sports checks. Nickname creation, sharing to other devices and solo challenge submission require the deployed integrations.

For staging, apply the additive party migration after the existing player migrations. Validate that the private schema is not exposed through the Data API. The store RPC requires service role. Only the identity RPC accepts ordinary player credentials. The edge service reuses the existing profile check. Keep gateway JWT validation enabled. The function reads exact allowed origins from `ARCADE_PARTY_ORIGINS`, with the arcade apex and www as defaults. The guest bridge accepts same-origin arcade POST requests and requires `BBA_PARTY_ANON_JWT`, the project's legacy **anon** JWT in server environment settings. It rejects service-role configuration. Do not change anonymous Auth settings. For staging use an explicit isolated origin in both the edge and guest allowlists. Publish no credentials in the client or repository.

Before merging, use two independent devices and a spectator against staging. Verify guest and signed-in entry, a fresh QR scan, network drop, duplicate moves, stale host transfer, room expiry, end-game transitions, the referral cap and opt-out tracking. Validate Realtime throughput on mobile networks. Realtime carries untrusted movement and preset reactions, so keep the feature casual and separate from any tournament or redeemable reward. To roll back, revert the launcher changes first. The additive tables can remain private without modifying existing account data.
