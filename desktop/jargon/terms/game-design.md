# Game design terms

188 terms: 15 core entries that the translator already uses, plus 173 more collected from the glossaries listed at the end.

> **Every entry here is unchecked.** Plain meanings are short paraphrases of the source, not quotes. Open the source link before relying on one.

The core entries have the full format: plain meaning, when to use it and when not, what it gets confused with, and the messy phrases people type. The extra terms have the term, a plain meaning, any close twin that appears in the same list, and the source. Use-when notes and messy phrases for those are still to be written.

## Core entries (in the translator)

### Hitbox
- **Plain meaning:** The invisible shape of an attack that decides where it can hit.
- **Use when:** You are tuning where an attack reaches or what it can hit.
- **Not when:** You mean the area of a character that can be hit (that is the hurtbox).
- **Often confused with Hurtbox:** The hitbox is the attack's damaging area; the hurtbox is the area of a character that can receive the hit.
- **Messy phrases:** hit box, attack box, attack area, damage area of the attack, area that deals damage, attack collider
- **Source:** [Hitbox vs. Hurtbox (Game Design Skills)](https://gamedesignskills.com/game-design/hitbox-vs-hurtbox/)

### Hurtbox
- **Plain meaning:** The invisible shape around a character that decides where it can be hit.
- **Use when:** Attacks hit when they look like they missed, or miss when they look like they hit, on the target's side.
- **Not when:** You are adjusting the reach of the attack itself (that is the hitbox).
- **Often confused with Hitbox:** The hurtbox receives hits; the hitbox delivers them.
- **Messy phrases:** hurt box, damage box, vulnerable area, where a character can get hit, area that takes damage, body collider for damage
- **Source:** [Hitbox vs. Hurtbox (Game Design Skills)](https://gamedesignskills.com/game-design/hitbox-vs-hurtbox/)

### Hit-stop
- **Plain meaning:** Both fighters freeze for a split second when a hit lands, so the hit feels heavy.
- **Use when:** You want hits to feel heavier or punchier at the moment of contact.
- **Not when:** You mean the victim being unable to act after the hit (that is hitstun), or the camera moving (that is screen shake).
- **Often confused with Hitstun:** Hit-stop freezes both sides at impact; hitstun is the time the target cannot act afterwards.
- **Often confused with Screen shake:** Hit-stop pauses the characters; screen shake moves the camera.
- **Messy phrases:** hitstop, hit stop, hitfreeze, hit freeze, freeze frame on hit, pause on impact, freeze when a hit lands, hit lag
- **Source:** [Thoughts on Hitstop (Sakurai, Famitsu column vol. 490)](https://www.sourcegaming.info/2015/11/11/thoughts-on-hitstop-sakurais-famitsu-column-vol-490-1/)

### Hitstun
- **Plain meaning:** After getting hit, the target is stuck and cannot act for a moment.
- **Use when:** You want getting hit to interrupt the enemy or the player, or to allow combos.
- **Not when:** You mean the brief freeze of both characters on impact (that is hit-stop).
- **Often confused with Hit-stop:** Hitstun is the target being unable to act; hit-stop is both sides freezing for a moment at impact.
- **Messy phrases:** hit stun, stagger after hit, stunned after getting hit, cant act after being hit, flinch time, hit reaction lock
- **Source:** [Stunning Detail (Critical Points)](https://critpoints.net/2016/08/14/stunning-detail/)

### Invincibility frames
- **Plain meaning:** For a short time the player cannot take damage, usually right after being hit or while dodging.
- **Use when:** You want the player protected for a moment after a hit or during a dodge or roll.
- **Not when:** You mean the target being stuck after a hit (hitstun) or enemies warning before attacks (telegraphing).
- **Messy phrases:** i-frames, iframes, i frames, invulnerability frames, mercy invincibility, cant be hit for a moment, immune after getting hit, invincible while dodging
- **Source:** [Invincibility (Digital Game Mechanics wiki, WPI)](https://dgmiwiki.wpi.edu/mechanic/invincibility)

### Difficulty curve
- **Plain meaning:** How the game gets harder as you go through it.
- **Use when:** You are planning how challenge should rise across levels or the run.
- **Not when:** You want the game to adjust live to the player (that is dynamic difficulty).
- **Often confused with Dynamic difficulty adjustment:** A difficulty curve is planned ahead; dynamic difficulty changes during play based on performance.
- **Messy phrases:** difficulty ramp, difficulty progression, game gets harder over time, ramp up the challenge, difficulty spike, pacing of challenge
- **Source:** [Game difficulty (Wikipedia)](https://en.wikipedia.org/wiki/Game_difficulty)

### Dynamic difficulty adjustment
- **Plain meaning:** The game changes how hard it is while you play, based on how well you are doing.
- **Use when:** You want difficulty to react to the player during play.
- **Not when:** You mean a planned rise in difficulty across levels (that is the difficulty curve).
- **Often confused with Difficulty curve:** Dynamic difficulty reacts to the player as they play; a difficulty curve is the planned increase set in advance.
- **Messy phrases:** dda, dynamic difficulty, adaptive difficulty, rubber banding difficulty, game gets easier if you struggle, auto adjust difficulty, difficulty adapts to the player
- **Source:** [Dynamic game difficulty balancing (Wikipedia)](https://en.wikipedia.org/wiki/Dynamic_game_difficulty_balancing)

### Telegraphing
- **Plain meaning:** An enemy shows clearly what it is about to do before it attacks, so the player can react.
- **Use when:** You want enemy attacks to be readable and fair to dodge.
- **Not when:** You want the game to adjust how hard it is (dynamic difficulty) or protect the player after a hit (invincibility frames).
- **Messy phrases:** telegraph, attack telegraph, wind-up, windup before attack, warn before an attack, show the attack coming, attack tell, enemy tells
- **Source:** [Enemy Attacks and Telegraphing (Mike Stout, Game Developer)](https://www.gamedeveloper.com/design/enemy-attacks-and-telegraphing)

### Game feel
- **Plain meaning:** How it feels in your hands to control the game: responsive, weighty, smooth, or floaty.
- **Use when:** You are describing the overall feel of controlling the game, not one specific effect.
- **Not when:** You mean adding specific effects like particles, sound and shake on top (that is juice).
- **Often confused with Juice:** Game feel is the whole sensation of control; juice is the added feedback effects that improve it.
- **Messy phrases:** feel of the controls, controls feel, tactile feel, feels good to play, responsiveness, game feels floaty, game feels stiff, kinesthetics
- **Source:** [Game feel (Wikipedia)](https://en.wikipedia.org/wiki/Game_feel)

### Juice
- **Plain meaning:** Adding animations, effects, sounds and screen shake so actions feel satisfying.
- **Use when:** You want to add feedback effects on top of an action that already works.
- **Not when:** You mean how the controls themselves respond (game feel) or the game's main repeated activity (core loop).
- **Often confused with Game feel:** Juice is the added effects; game feel is the overall sensation those effects contribute to.
- **Messy phrases:** juicing, juicy, game juice, add polish effects, make it feel satisfying, add feedback effects, more particles and sound
- **Source:** [Juicing (GDQuest glossary)](https://school.gdquest.com/glossary/juicing)

### Screen shake
- **Plain meaning:** The camera shakes briefly so an explosion or hit feels stronger.
- **Use when:** You want an impact, explosion or landing to feel bigger on screen.
- **Not when:** You want the characters themselves to pause (hit-stop) or the controller to vibrate (that is rumble, not in this glossary).
- **Often confused with Hit-stop:** Screen shake moves the camera; hit-stop freezes the characters.
- **Messy phrases:** screenshake, camera shake, shake the screen, shake the camera, camera rumble, screen jolt
- **Source:** [Game feel (Wikipedia)](https://en.wikipedia.org/wiki/Game_feel)

### Delta time
- **Plain meaning:** The time since the last frame, used so movement runs at the same speed on fast and slow computers.
- **Use when:** Something moves faster or slower depending on the frame rate.
- **Not when:** You mean the main repeated activity of the game (that is the core loop).
- **Messy phrases:** deltatime, dt, time.deltatime, frame time, time since last frame, frame rate independent movement, speed changes with fps
- **Source:** [Time.deltaTime (Unity Scripting API)](https://docs.unity3d.com/6000.2/Documentation/ScriptReference/Time-deltaTime.html)

### Core loop
- **Plain meaning:** The main set of actions the player repeats most often.
- **Use when:** You are talking about what the player does over and over and why it stays fun.
- **Not when:** You mean the code that runs every frame (delta time and the update loop) or how difficulty rises over time (difficulty curve).
- **Messy phrases:** core game loop, gameplay loop, main loop of play, what the player does over and over, moment to moment loop, repeatable cycle of play
- **Source:** [Core game loop (Unity glossary)](https://unity.com/glossary/core-game-loop)

### Coyote time
- **Plain meaning:** The player can still jump for a moment after running off a ledge.
- **Use when:** Players complain they pressed jump at the edge and fell anyway.
- **Not when:** The jump was pressed slightly before landing (that is input buffering).
- **Often confused with Input buffering:** Coyote time forgives a jump pressed too late after leaving a ledge; input buffering forgives one pressed too early before landing.
- **Messy phrases:** coyote jump, late jump grace, jump after leaving a ledge, jump just after running off, ledge grace period, ledge forgiveness
- **Source:** [Celeste and Forgiveness (Maddy Thorson)](https://maddymakesgames.com/articles/celeste_and_forgiveness/index.html)

### Input buffering
- **Plain meaning:** If the player presses a button a little too early, the game remembers it and does the action as soon as it can.
- **Use when:** Players press jump or attack just before landing or before an animation ends and it gets ignored.
- **Not when:** The press came just after leaving a ledge (that is coyote time).
- **Often confused with Coyote time:** Input buffering handles presses that are too early; coyote time handles a jump that is too late after leaving a ledge.
- **Messy phrases:** jump buffering, jump buffer, buffer the input, press jump before landing, remember the button press, early input grace, input buffer
- **Source:** [Celeste and Forgiveness (Maddy Thorson)](https://maddymakesgames.com/articles/celeste_and_forgiveness/index.html)

## More terms, by subtopic

### Core loop, rules and progression

| Term | Plain meaning | Often confused with | Source |
|---|---|---|---|
| Game mechanics | The rules for how the game works and what is possible in it. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Gameplay | How the player interacts with the game through its rules, challenges, story and interface. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Compulsion loop | A repeating cycle of actions and rewards that keeps players playing. | Progression system | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Progression system | The mechanics that decide how a player's character gets better over time. | Compulsion loop | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Gating | Design that controls when new levels, abilities or elements are introduced. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Experience point (XP) | Points that measure progress toward the next character level. | Stat point | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Level scaling | Adjusting enemy or player strength so fights stay about as hard as levels change. | Dynamic difficulty | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Dynamic game difficulty balancing | The game adjusts its own difficulty in real time to how well the player is doing. | Difficulty; Rubber banding | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Rubber banding | Help that lets trailing players catch up, or position snapping caused by network delay. | Dynamic game difficulty balancing | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Difficulty | The challenge level a player picks, which changes enemies, resources or time limits. | Dynamic game difficulty balancing | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Skill tree | A branching set of skills unlocked as a character progresses. | Technology tree | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Technology tree | Branching technologies researched in a strategy game to shape a faction. | Skill tree | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Stat point | Points the player spreads across a character's attributes. | Experience point (XP) | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Respecing | Taking points back out of a skill tree and spending them again, usually for a cost. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Unlock | Getting access to content that was unavailable until a condition was met. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Upgrade | Making an item or character more powerful, often by crafting or levelling. | Power-up | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Perks | Permanent bonuses added to a character. | Power-up | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Power-up | An object that gives a temporary extra ability or boost. | Perks | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| New Game Plus | Replaying a finished game while keeping characters, stats or gear. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Metagame | Things outside the main game, like unlocks, that change later playthroughs. | Meta | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Meta | The strongest strategies available at the moment. | Metagame | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Grinding | Doing repetitive, time-consuming actions before you can move on. | Farming | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Farming | Repeating a fight or quest to collect more of its rewards. | Grinding | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Gold sink | Activities that take currency out of players' hands to shrink the money supply. | Mudflation | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Mudflation | Endgame players pile up currency and drive down the price of rare items. | Gold sink | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Energy | A resource pool that limits special abilities, or a free-to-play limit on play time. | Cooldown | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Action point (AP) | Part of a turn that limits how many actions a player can take. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Min-maxing | Building a character by maximising wanted traits and sacrificing the rest. | Buildcrafting | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Buildcrafting | Choosing gear and equipment to get the most out of a character. | Min-maxing; Theorycraft | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Theorycraft | Using maths to work out the best way to play. | Buildcrafting | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Build order | The best sequence of actions in a building-based strategy game. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Agency | Techniques that make players feel in control while the game reacts to them. | Reactivity | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Reactivity | How the game world responds to and changes with the player's choices. | Agency | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Emergent gameplay | Play that comes from player creativity rather than from designed structure. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Replay value | How enjoyable a game is to play again. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Point of no return | A point after which the player can't go back to earlier areas. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Softlock | A state where progress becomes impossible without the game crashing. | Kill screen | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Kill screen | A stage where a bug stops progress and play becomes unpredictable or impossible. | Softlock | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |

### Combat and feel

| Term | Plain meaning | Often confused with | Source |
|---|---|---|---|
| Cooldown | The minimum wait after using an ability before it can be used again. | Energy | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Animation priority | An action's animation must finish before new input takes effect. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Frame-perfect | An action that has to be done within a single frame. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Frame advantage | How many frames sooner one character can act than the other after an attack or block. | Blockstun | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Blockstun | The time between blocking an attack and returning to idle stance. | Frame advantage; Stun lock | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Stun lock | Being unable to act for a long time because of repeated stuns. | Blockstun | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Knock-back | Being thrown backward by an attack and unable to change direction while recovering. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Combo | Attacks strung together while the opponent can't respond. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Critical hit | A strike that does more damage than usual, often on a weak point. | Headshot | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Headshot | A hit to the head that does extra, often fatal, damage. | Critical hit | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Hit marker | A visual effect shown each time the player lands a hit. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Hitscan | Hit detection along a line with no travel time. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Collision detection | Computing when two or more game objects intersect. | Clipping | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Clipping | Keeping players inside world limits, or hiding parts that can't be seen when rendering. | Collision detection; Invisible wall | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Invisible wall | An unseen barrier that blocks movement even though the terrain continues. | Clipping | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Area of effect (AoE) | An effect that hits everything in an area rather than one target. | Splash damage | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Splash damage | Area damage around an impact point, often weaker further away. | Area of effect (AoE) | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Damage over time (DoT) | An effect that lowers health over time, like poison. | Heal over time (HoT); Tick | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Heal over time (HoT) | An effect that restores health over time; the opposite of DoT. | Damage over time (DoT) | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Tick | One periodic step of damage or healing from a DoT or HoT. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Damage per second (DPS) | A measure of offensive power, or a character built to deal damage. | Time to kill | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Time to kill | The average time needed to kill an opponent in a fight. | Damage per second (DPS) | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Buff | A temporary boost to a character's stats, or a change that makes something stronger. | Nerf; Status effect | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Nerf | A change that weakens an item, tactic or character for balance. | Buff | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Status effect | Any effect outside a character's normal baseline, including buffs and debuffs. | Buff | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Proc | A random event that triggers a temporary power or boost. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Aggro | Drawing enemies' hostile attention, or managing that attention. | Kiting | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Kiting | Luring an enemy away to split a group, set a trap or let teammates attack. | Aggro | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Crowd control | Techniques that limit how many enemies are fighting you at once. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Flashing invulnerability | Short immunity after taking damage, shown by the character blinking. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Health | A number for how much damage a character can take before going down. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Life | One of several retries; losing them all usually means starting over. | Health | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Revive | Bringing a defeated character back without removing them from play. | Respawn | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Respawn | An entity reappearing after it died or was destroyed. | Revive | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Down-but-not-out (DBNO) | A near-death state where teammates can still revive you. | Revive | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Tank | A tough character that draws enemy attacks away from teammates. | Glass cannon | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Glass cannon | A character built for maximum damage at the cost of defence. | Tank | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Bullet sponge | An enemy that takes unrealistically many hits to defeat. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Boss | A much stronger computer-controlled opponent, often at the end of a level. | Superboss | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Superboss | An optional boss far stronger than the main final boss. | Boss | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Auto-aim | Locking onto or near targets to make aiming easier. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Circle strafing | Moving in a circle around an enemy while keeping your aim on them. | Strafing | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Strafing | Moving sideways to dodge while keeping the camera on an enemy. | Circle strafing | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Rocket jumping | Using an explosion at your feet to jump higher than normal. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Double jump | A second jump in mid-air before touching the ground again. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Footsies | Fighting-game movement back and forth to position and avoid attacks. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Cover system | Taking cover from ranged attacks behind objects in the world. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Cheese | A cheap, overly easy tactic that needs little skill. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |

### Balance and economy

| Term | Plain meaning | Often confused with | Source |
|---|---|---|---|
| Balance | Keeping multiplayer fair between characters and options. | Power creep | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Power creep | New content slowly makes older content too weak, unbalancing the game. | Power spike | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Power spike | A sudden big jump in a character's relative strength. | Power creep | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Overpowered (OP) | Too strong for the game's balance. | Underpowered | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Underpowered | Too weak to be balanced. | Overpowered (OP) | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Best-in-slot (BiS) | The best possible item or ability for a given slot. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Item level | A number for an item's power; characters below it can't equip it. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Drop rate | The chance of getting a particular item. | RNG | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| RNG | Random number generation, used for drops and spawn rates. | Drop rate | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Loot system | How treasure is shared out among cooperating players. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Loot box | A reward container with random items. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Battle pass | A tiered reward track earned by playing and doing challenges. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |

### Levels, worlds and structure

| Term | Plain meaning | Often confused with | Source |
|---|---|---|---|
| Level | A location in the game, a character's rank, or a wave. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Game world | Where the game's action takes place, including its levels. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Open world | A world where players choose the order they visit areas. | Sandbox game | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Sandbox game | A game giving creative freedom to pursue any goal or none. | Open world | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Overworld | The area connecting other areas in an open world. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Checkpoint | A point you restart from after dying, instead of the level's start. | Save point | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Save point | A place where progress can be saved. | Checkpoint; Autosave | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Autosave | Saving progress automatically. | Save point | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Quicksave | Saving or loading with one button, usually into one slot. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Save scumming | Reloading saves to force a result you want. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Fast travel | Teleporting between parts of the world you've already found. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Fog of war | Hiding map areas and enemy units you can't currently see. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Environmental storytelling | Telling story through the world's design rather than cutscenes. | Cutscene | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Cutscene | A segment that only gives story and exposition. | Environmental storytelling | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Dialog tree | A menu of branching dialogue choices with a character. | Dialog wheel | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Dialog wheel | Dialogue choices shown by emotional tone rather than exact words. | Dialog tree | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Quest | An objective-based activity that moves the story or character forward. | Side quest | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Main quest | The chain of quests that must be finished to complete the game. | Side quest | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Side quest | An optional quest that doesn't move the main story. | Main quest | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Secret level | A level reached only through hidden tasks. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Destructible environment | A level where walls and surfaces can be damaged and destroyed. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Procedural generation | Creating game elements, especially worlds, with algorithms and randomness. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Heat map | An overhead map showing where events like deaths happened most. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Test room | A hidden developer level for testing movement and controls. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| End game | Play at the climax of the story, or after finishing it. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Endless mode | A mode testing how long you can survive a continuing threat. | Horde mode | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Horde mode | A co-op mode defending against tougher and tougher enemy waves. | Endless mode | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Time attack | A mode about finishing as fast as possible. | Score attack | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Score attack | A mode about earning the highest score. | Time attack | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Skirmish mode | Quick battles outside the main campaign, common in strategy games. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Game mode | A distinct setup that changes mechanics, like campaign or endless. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Permadeath | When a character dies you restart from the beginning, not a save. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Roguelike | A genre with procedural levels, turn-based action and permadeath. | Roguelite | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Roguelite | A game with some roguelike features but not all. | Roguelike | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Metroidvania | An exploration genre where items found in the world open new paths. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |

### Camera, interface and presentation

| Term | Plain meaning | Often confused with | Source |
|---|---|---|---|
| Interface | On-screen graphics that show information and help interaction, like health bars and maps. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Inventory | A menu where collected items can be used or equipped. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Field of view (FOV) | How much of the game world is visible on screen. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Dead zone | A screen region for free look, or an analog-stick sensitivity setting. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Head bob | First-person camera movement that imitates walking. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| First-person | A view from the character's own eyes. | Third person | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Third person | A view where the player character is visible on screen. | First-person | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Flip-screen | The world is split into single screens that switch when you reach an edge. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Frame rate | How fast the game's graphics are drawn, in frames per second. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Lag | A delay between an action and its result, often from the network. | Ping | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Ping | Network delay in online games, or marking a map spot for allies. | Lag | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Kill feed | An on-screen list of recent events like kills. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Quick time event (QTE) | A short button prompt you must hit in time. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Adaptive music | Music that changes with player actions and game state. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |

### Multiplayer and modes

| Term | Plain meaning | Often confused with | Source |
|---|---|---|---|
| Asymmetric gameplay | Multiplayer where each player has a different role or experience. | Asynchronous gameplay | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Asynchronous gameplay | Players don't play at the same time, usually taking turns. | Asymmetric gameplay | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Drop-in, drop-out | Players can join or leave anytime without penalty. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Co-op | Players team up against computer opponents. | Player versus player (PvP) | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Player versus environment (PvE) | Fighting computer-controlled enemies. | Player versus player (PvP) | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Player versus player (PvP) | Competing against other human players. | Player versus environment (PvE) | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Matchmaking | Pairing players by skill, style or goals. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Turn-based game | Players take turns, waiting for the others to finish. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Loadout | A saved set of gear and abilities chosen before a match. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Spawn | Where a character or item appears in the world. | Respawn | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Camping | Staying in one place to ambush players. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Raid | A group mission against a very strong boss or opponents. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Season | A planned content period with new themes or modes. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Patch | An update that adds content, fixes bugs or rebalances. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |

### Making games

| Term | Plain meaning | Often confused with | Source |
|---|---|---|---|
| Game design | Using design and aesthetics to create a game. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Game engine | The underlying code a game runs on. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Game jam | A short event to build a game from scratch, often on a theme. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Alpha release | An early, incomplete version for testing core features. | Beta release | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Beta release | A later test version for feedback and bug fixing before launch. | Alpha release | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Animatic | A partly animated storyboard with sound, used early in development. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Debug mode | A hidden feature developers use to test the game. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Level editor | A tool for placing objects or creating levels. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Adaptive AI | AI that changes play, environments or NPC behaviour to fit the player. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Non-player character (NPC) | A character the computer controls. | Player-character | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Player-character | The character the human player controls. | Non-player character (NPC) | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |
| Localization | Adapting a game for another region through translation and cultural changes. |  | [Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms) |

## Sources

- [Wikipedia: Glossary of video game terms](https://en.wikipedia.org/wiki/Glossary_of_video_game_terms)
- Core entries: the source named on each entry

Player slang, platform names and business terms from the video game glossary were left out. Part of the H to Z section was read from a mirror copy of the same Wikipedia page.
