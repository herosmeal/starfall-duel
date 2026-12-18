# starfall-duel

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/herosmeal/starfall-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/herosmeal/starfall-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Starfall Duel** is a complete, original card duel in a single static page — no build step, no assets, no network requests. You are Wren the Cardwright, duelling Madame Vesper, the fox-masked Lantern Keeper, on a moonlit rooftop. Reduce her to 0 HP before dawn breaks at round 12. Every match is determined by its seed, so a seed is a shareable, replayable challenge.

**The duel.** Three lanes. Each round you both get lanterns (3, growing to 6) to spend on cards: click a card, then a lane to commit it — click a placed card to take it back. When both sides have committed, the lanes clash: higher power wins the lane and the excess wounds the loser; an empty lane lets a card hit at full power. First commit alternates every round, so neither duelist always gets to counter the other.

**The elements.** Four suits in a beating cycle, told apart by colour and shape: Tide douses Flame, Flame melts Stone, Stone breaks Gale, Gale scatters Tide — the beating element adds +2 clash power. Two or more of your lane cards sharing an element resonate for +1 each. Vesper's tell at the top of the table names the element her lanterns burn, so her plan is readable and counterable.

**The cards.** A 20-card pool (26-card decks): Guards that raise Shield when they hold a lane, Pierce cards that wound deeper, a Mirror Moth that copies the opposing lane +1, an Echo Monolith that grows with allies, an Anchor that ignores the element bonus, and tricks that draw, heal, surge your lanterns or sap hers. Live projections under every VS medallion show exactly what each lane will deal or take before you commit.

**The opponent.** Vesper searches her placements against your committed lanes — Novice plays greedily, Adept searches pairs (and occasionally holds a card back), Master searches triples and values guards, tricks and lethal. Difficulty is chosen on the title screen.

**Feel.** Cards slide, flip and snap; clashes burst in the winning element's colour with damage floaters and portrait shake; every sound — slides, flips, clash thuds, shield chimes, a plucked-lantern music loop — is synthesized with WebAudio, and every visual is canvas vector art.

**Controls.** Mouse: click cards, lanes and buttons. Keyboard: `1`–`7` select a card, `Enter` ends the turn, `H` help, `M` mute, `R` restart.

Deterministic screenshot scenes for the dossier: `?shot=table|title|win|loss&seed=7`.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=k2gx7yjv&utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
