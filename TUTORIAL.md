# TapeSquawk™ tutorial

This guide takes you from a fresh install to a tape you can hear. The first five sections cover the free version and take about five minutes. The rest covers Premium.

Not installed yet? Follow the [install steps in the README](README.md#install) first, then come back here.

**Prefer to watch?** This 2-minute video covers the install and sections 1 to 5. Sound on.

https://github.com/user-attachments/assets/991d5653-e519-4e8f-bc14-8136f5e8ae8c

**Contents**

1. [The panel](#1-the-panel)
2. [Pick the tape](#2-pick-the-tape)
3. [Auto sizes and the three numbers](#3-auto-sizes-and-the-three-numbers)
4. [Sound and voice](#4-sound-and-voice)
5. [Price alerts](#5-price-alerts)
6. [Unlock Premium](#6-unlock-premium)
7. [Sweeps and tape speed](#7-sweeps-and-tape-speed-premium)
8. [Absorption and delta](#8-absorption-and-delta-premium)
9. [Session callouts and session levels](#9-session-callouts-and-session-levels-premium)
10. [Smarter alerts](#10-smarter-alerts-premium)
11. [Your own sounds, voices and presets](#11-your-own-sounds-voices-and-presets-premium)
12. [If something goes wrong](#12-if-something-goes-wrong)
13. [TapeSquawk for Vest](#13-tapesquawk-for-vest)

---

## 1. The panel

<img src="tut-panel.png" width="300" alt="The TapeSquawk panel">

On Tradovate the panel starts in the order bar above the chart, a little left of the price scale. If that bar is not on screen, and on NinjaTrader Web, it starts in the bottom right corner. Drag the yellow header to move it. Double-click the header to send it back to its starting spot.

The three small buttons at the top right:

- **Speaker**: mutes the tape calls. Alt+M does the same. Price alerts still sound while muted.
- **Gear**: opens and closes Settings.
- **Minus**: collapses the panel down to its header.

The main controls:

| Control | What it does |
|---|---|
| **Pick tape** | Tells TapeSquawk which window is your Time & Sales. |
| **Test sound** | Plays a sample so you can check your volume. |
| **Sound on** | Untick to silence the tape prints. Price alerts still sound. |
| **Voice** | Untick for beeps only, with nothing spoken. |
| **MIN SIZE, BIG SIZE, CALL EVERY** | The three numbers that decide what you hear. See section 3. |
| **Auto sizes** | Sets MIN SIZE and BIG SIZE for you from the tape you picked. The list beside it chooses less or more sound. See section 3. |
| **Price alerts** | Type a price and press **Add alert**. See section 5. |
| **Status line** | Shows the last call. The dot is grey until a tape is picked and green while it is listening. |

## 2. Pick the tape

You do this each time you open or reload the trading page.

1. Make sure a Time & Sales window is open and shows its time, price and size columns.
2. Press **Pick tape**. The status line says "Now click a row in Time & Sales".
3. Click any row in Time & Sales. The status line changes to "Listening..." and the dot turns green.
4. Press **Test sound**.

Changed your mind? Press Esc. If you don't click a row within 15 seconds, it cancels on its own.

If the status line says "Only 2 prints showing", wait for a few more trades and pick again. If it says "No tape found", a debug report opens on screen. Check it for account details, then send a screenshot of it to [tapesquawk@gmail.com](mailto:tapesquawk@gmail.com).

## 3. Auto sizes and the three numbers

Three boxes decide how much you hear.

- **MIN SIZE**: the smallest print that makes a sound. Anything smaller is silent. Buys and sells have different sounds.
- **BIG SIZE**: prints this size or larger are also spoken, for example "Buy 25 at 9 1 8". They get a stronger sound too.
- **CALL EVERY**: speaks the price each time it crosses this many points. With 10, you hear the price at every 10 points. Set it to 0 to turn it off.

Prices are spoken as the last three digits before the decimal point, so 25918.75 is "9 1 8".

**Auto sizes** is on when you first install TapeSquawk. It fills in MIN SIZE and BIG SIZE for you.

- Every market and every hour has its own normal print size. A 5 lot stands out on NQ at night and is noise on MNQ at the New York open.
- Auto sizes counts what the tape printed in the last few minutes and picks sizes that give about 20 beeps and 3 spoken calls a minute.
- It makes a first estimate from the rows on screen when you pick the tape, settles in under a minute, and keeps adjusting as the tape gets busier or quieter.
- While it is on, the MIN SIZE and BIG SIZE boxes show its numbers and cannot be typed in. Before a tape is picked they show three dots.
- The list beside it sets how much you hear: **Less sound**, **Normal** or **More sound**.
- With Premium it also sets the sweep size and the absorption size in Settings.

Auto sizes only changes how much you hear. It does not judge the market.

**To type your own sizes**, untick **Auto sizes**. The boxes go back to your own numbers, which start at 5 and 25. Tune them by ear:

- Beeping nonstop? Raise **MIN SIZE** until you only hear the prints you care about.
- Voice talking over itself? Raise **BIG SIZE**.

If you updated from an older version and had typed your own sizes, Auto sizes starts off so nothing changes for you. Tick it to try it.

## 4. Sound and voice

Press the gear, then open **Sound** or **Voice**.

<img src="tut-settings.png" width="300" alt="Settings in the free version">

**Sound**

- **Sound theme**: Classic beeps, Soft pings, Arcade or Geiger ticks. Pick one and press **Test sound**.
- **Volume**: sets the level for beeps and voice together.

**Voice**

- **Voice**: the list comes from your browser and computer. When you pick one, it speaks a sample.
- **Speed**: how fast it talks. Faster keeps up better with a busy tape.
- **Say the buy / sell word**: untick to hear "25 at 9 1 8" without the word "Buy".
- **Say price on big prints**: untick to hear "Buy 25" only.

A voice marked "(online)" is made on your browser maker's servers, so the spoken words are sent there. Pick a voice without that mark to keep everything on your computer.

## 5. Price alerts

<img src="tut-alerts.png" width="300" alt="Price alerts with level chips and the alert settings">

1. Pick the tape first. Alerts only work while TapeSquawk is listening.
2. Type a price in the **Price** box and press **Add alert** or Enter.
3. The alert appears as a yellow chip. Click a chip to remove it.

When a print crosses the price, an alarm plays, the voice says "Alert 9 5 0", and the status line shows the alert. In the free version each alert fires once and is then removed.

Alerts are saved, so they are still there after a reload. They are for one market at a time. If you point Time & Sales at another market, TapeSquawk notices the jump in price and asks you to check your alerts.

## 6. Unlock Premium

Everything above is free. Premium is a one-time $15 and unlocks the rest of this guide. Locked items are marked **PREMIUM** in Settings, and clicking one shows the offer.

1. Buy the [TapeSquawk Premium code](https://buymeacoffee.com/tapesquawk/e/610659). Your code is shown right after you pay.
2. Press the gear, type the code in the **Premium code** box and press **Unlock**. The picture in section 4 shows where the box is.
3. The box changes to "Premium is active".

The code is saved in that browser for that site. Type it in again on the other trading site, or on another browser or computer of your own. Please don't share it.

## 7. Sweeps and tape speed (Premium)

<img src="tut-sweeps-absorption.png" width="300" alt="Sweep, tape speed, absorption and delta settings">

**Sweeps.** When several prints on the same side land together, TapeSquawk adds them up and makes one call instead of many.

- If they hit more than one price, it is called a sweep: "Buy 45 sweep to 9 1 9".
- If they all hit one price, you hear the total: "Buy 45 at 9 1 9".

Settings:

- **Group sweeps into one call**: turns this on or off.
- **Sweep min size**: the smallest total that gets a sweep call. Auto sizes sets it while it is on. With your own sizes, start at 40 and raise it if you hear too many.
- **Group window (ms)**: how close together in time the prints must be.

**Failed sweeps.** With **Failed sweep calls** on, TapeSquawk watches each sweep that pushes price to a new 5 minute high or low. If price is back through the sweep's starting price 30 seconds later, you hear two notes and "Buy sweep failed" or "Sell sweep failed", and the status line shows it for a few seconds. It needs a minute of listening first, and it calls at most once a minute for each side. It tells you what the tape just did. It does not predict what comes next.

**Tape speed.** With **Tape fast / quiet calls** on, you hear "Tape fast" when prints start arriving much faster than normal, and "Tape quiet" when they dry up. It needs about 90 seconds of listening before it knows what normal is. **Fast = times normal** sets how big the jump must be.

## 8. Absorption and delta (Premium)

**Absorption** is heavy buying or selling at one price that fails to push through it. You hear, for example, "Sells absorbed 150 at 2 9 0".

- **Size traded at one price**: how much must trade there. Auto sizes sets it while it is on. With your own sizes it starts at 30.
- **Within (seconds)**: how quickly it must happen. The default is 5.

It takes at least three prints, so one large trade alone is not called absorption. The price also has to hold for two seconds. After a call, the same price stays quiet for 30 seconds.

**Delta** is buy size minus sell size. Once the tape is picked, a line under the status shows it live: "Delta +70 this 5 min · +70 since pick".

- **Delta calls**: speaks the number at the end of each interval, for example "Delta plus 120".
- **Say delta every (minutes)**: the length of the interval.
- **Only if at least**: stays quiet unless delta is at least this big. 0 means always speak.

**Delta divergence.** With **Delta divergence calls** on, TapeSquawk looks at each 5 minute block as it ends. If the block made a new 30 minute low while buying outweighed selling, you hear three notes and "Divergence at the low". If it made a new 30 minute high while selling outweighed buying, you hear "Divergence at the high". It needs 30 minutes of listening first. Like the failed sweep call, it describes the tape and does not predict it.

All three are estimates worked out from the buy and sell colors in Time & Sales. TapeSquawk cannot see resting or hidden orders, so this is not iceberg detection.

## 9. Session callouts and session levels (Premium)

<img src="tut-sessions-levels.png" width="300" alt="Session callouts and session levels settings">

**Session callouts** speak the key times of the day, in New York time:

- Asia open (8:00 pm)
- London killzone (2:00 am)
- London silver bullet (3:00 am)
- New York killzone (7:00 am)
- 8:30 news
- New York open (9:30 am)
- NY AM silver bullet (10:00 am)
- NY PM silver bullet (2:00 pm)
- Cash close (4:00 pm)

Untick any you don't want. **Warn me this many minutes before** adds a heads-up, such as "New York open in 5 minutes". Set it to 0 for no warning. **Say "9 o'clock hour done"** adds a call at the top of each hour.

Callouts are skipped on weekends and during the daily break from 5 to 6 pm. They do not know about market holidays.

**Session levels** track four ranges from the prints TapeSquawk sees:

| Level | Covers (New York time) |
|---|---|
| Prev day | Yesterday's full range |
| Asia | 8 pm to midnight |
| London | 2 am to 5 am |
| Opening range | From 9:30 am, for the number of minutes you set (15 by default) |

To use them:

1. Open **Session levels** in Settings and check the highs and lows.
2. Type over any value that is missing or wrong.
3. Press **Arm these levels**, or **Arm session levels** on the main panel.

Each level becomes an alert chip with a short name: PDH and PDL, AH and AL, LH and LL, ORH and ORL. When one is hit you hear its name, for example "Alert P D high 9 9 0". Arming again replaces the old level alerts with the current ones. Alerts you typed in yourself are kept.

The levels come only from prints seen while the page was open. If the page was closed for part of a session, check them against your chart before you arm them.

## 10. Smarter alerts (Premium)

Open **Alert behavior** in Settings.

- **Re-arm after price moves away**: instead of firing once and disappearing, an alert stays and arms itself again once price has moved away by the number of points you set. A chip that is waiting to re-arm looks faded.
- **Heads-up within**: gives an early warning, such as "Approaching 9 5 0", when price gets within this many points. 0 turns it off.

## 11. Your own sounds, voices and presets (Premium)

<img src="tut-sound.png" width="300" alt="Sound settings with the synth and sound file slots">

**Build your own beep.** In **Sound**, choose the theme **My synth**, then set the wave, the buy and sell pitch, and the length.

**Use your own sound files.** Choose the theme **Custom files**, then open **Your own sound files**. There are six slots: Buy, Sell, Big buy, Big sell, Sweep and Price alert.

- **Load** picks a file from your computer. Any short clip works, including your own recorded voice. The limit is 1.5 MB each.
- The play button previews it, and the × removes it.
- The price alert clip is used whichever theme you choose.

<img src="tut-voice.png" width="300" alt="Voice settings">

**Separate voices.** In **Voice**, set a different **Buy voice** and **Sell voice**, or keep one voice and change the **Buy pitch** and **Sell pitch**, so you can tell the side by ear.

**Your wording.** Replace the words Buy, Sell, Sweep and Alert with your own, up to 20 characters each.

**Presets.** The **Preset** list at the top of Settings changes how TapeSquawk behaves in one step. It does not change how it sounds.

| Preset | What it sets |
|---|---|
| Scalper | Auto sizes on at **More sound**, price call every 5 points, with sweeps, tape speed, absorption and delta on |
| Calm | Auto sizes on at **Less sound**, price call every 25 points, tape speed and delta calls off |
| Alerts only | Tape sounds off. You hear price alerts and session callouts only. |

Scalper and Calm no longer carry fixed sizes, so they fit whichever market you picked. Set things the way you like, then press **Save current as My preset** to add your own to the list. A preset you saved in an older version keeps its own sizes and turns Auto sizes off when you use it.

## 12. If something goes wrong

| Problem | What to do |
|---|---|
| The panel doesn't show up | Your browser may be blocking userscripts. See the [install notes in the README](README.md#install). |
| No sound after reloading the page | Click anywhere on the page once. Browsers block sound until you do. Then pick the tape again. |
| You hear "Tape lost" | The Time & Sales window was closed or rebuilt. Press **Pick tape** again. Price alerts do not work until you do. |
| Calls arrive late | Keep the trading tab visible. Browsers slow down hidden and minimized tabs. A separate window you can see is fine. |
| Buys and sells sound the wrong way round | TapeSquawk reads the buy and sell colors in Time & Sales. Make sure the rows are colored. |
| Too much or too little sound | With Auto sizes on, change the list beside it to **Less sound** or **More sound**. With your own sizes, raise or lower **MIN SIZE** and **BIG SIZE**. |
| The MIN SIZE and BIG SIZE boxes won't let you type | Auto sizes is on. Untick **Auto sizes** to type your own. |
| Nothing is picked up on your market | It is tested on NQ and MNQ and needs prices with one or two decimal places. |
| The panel is off the screen or in the way | Double-click its yellow header, or open Settings and press **Reset panel position**. |
| Settings are missing on the other site | Settings, alerts and sound files are kept separately for Tradovate and NinjaTrader Web. Set them up once on each. |

Still stuck? [Open an issue](https://github.com/tapesquawk/tapesquawk/issues) or email [tapesquawk@gmail.com](mailto:tapesquawk@gmail.com).

Want new tutorials and updates by email? [Sign up here](https://forms.gle/Kef6KLPM1ohk3DDF6). It takes under a minute.

---

TapeSquawk is a sound tool only. It is read-only, it never places orders, and it does not give trading advice. Check your prop firm's rules before using it. Trading futures involves risk of loss.

[Back to the README](README.md) · [@TapeSquawkApp on X](https://x.com/TapeSquawkApp) · [@tapesquawk on TikTok](https://www.tiktok.com/@tapesquawk)

---

## 13. TapeSquawk for Vest

TapeSquawk for Vest is a separate script for the Trades list on Vest Markets (next.vestmarkets.com). It is free, with nothing locked, so there is no Premium code to enter. Install it from the [README](README.md#install).

### Where it is

<img src="tut-vest-strip.png" width="260" alt="The TapeSquawk strip inside Vest's Book / Trades card">

It is built into Vest's page. Look in the card that has the **Book** and **Trades** tabs:

- **The strip**, right under the two tabs: the TapeSquawk logo, a dot (green while listening), the last call, a speaker button to mute, and a gear button that opens the panel.
- **The line under the strip**: the Vest discount code, a coffee link and the TapeSquawk page on X.
- **The panel** opens beside the card when you click the gear. It has the same controls as sections 1 to 5 and 7 to 11 of this tutorial. Drag its header to move it. The minus button closes it.

### Start listening

1. Open a market, for example NAS100-PERP.
2. Click the **Trades** tab. The dot turns green and the calls start. There is no **Pick tape** step.
3. Leave the box above the list on **USD**.

The **Book** tab has no trades to read, so the strip says "Open Trades" and waits. Go back to **Trades** and it carries on.

### The three numbers on Vest

Vest shows size in dollars, so the sizes are dollar amounts. Type them as `25K`, `250K` or `1.5M`. Auto sizes, failed sweep calls and divergence calls are not in the Vest script, so you set the sizes yourself.

| Box | Starts at | What it means |
|---|---|---|
| MIN SIZE $ | 25K | Smaller prints stay silent |
| BIG SIZE $ | 250K | Prints this size or larger are spoken, for example "Buy 300 K at 5 8 8" |
| CALL EVERY | 10 | Says the price each time it crosses this many points. 0 turns it off |

### One trade, one call

Vest lists one large trade as many small rows. TapeSquawk joins rows that have the same side, price and second, so twenty $32K rows are called once as "Sell 638 K". A run through several prices on one side is called once as a sweep, for example "Sell 638 K sweep to 5 7 6". The sweep size is in Settings under **Sweeps**, and starts at 250K.

On a fast tape some calls are skipped so that each call you hear is finished.

### Free, and how to support it

<img src="tut-vest-support.png" width="700" alt="The support card beside Vest's discount code box">

The panel has your options: the Vest link and code `ELTAPESQUAWK`, and a **Buy me a coffee** button. When you open Vest's purchase window with an empty discount code box, a small card beside the box offers the code. It types the code only if you click **Use**. It never replaces a code that is already there and never buys anything. **Not now** hides it for that visit, and **Don't show again** turns it off. The code is an affiliate code: TapeSquawk earns a commission when it is used.

### Settings that are only on Vest

<img src="tut-vest-settings.png" width="290" alt="The settings that are only on Vest">

At the bottom of Settings:

- **Show inside Vest's Book / Trades card**: turn it off to get the floating panel instead.
- **Show the discount, coffee and X line under the strip**
- **Listen by itself when the Trades tab is open**: turn it off to use **Pick tape** by hand.
- **Show the support card at Vest's checkout**
- **Check report**: shows what TapeSquawk reads from the page. Send a screenshot of it if something looks wrong. Check it for account details first.
