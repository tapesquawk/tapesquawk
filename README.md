# TapeSquawk™

**Stop watching. Start listening.**

**Hear it in 30 seconds.** Sound on.

https://github.com/user-attachments/assets/36665d7e-8eac-46cc-8540-d184b576939f

TapeSquawk is a browser tool that turns the tape into sound and voice, so you can hear what it is doing without staring at it. It works on the Time & Sales window of Tradovate and NinjaTrader Web, and on the Trades list of Vest Markets.

On Tradovate and NinjaTrader Web the basic version is free, and a one-time $15 Premium code unlocks everything. [TapeSquawk for Vest](#tapesquawk-for-vest) is free, with nothing locked.

It is read-only. It never places, changes or cancels orders.

## What it does

The two lists below are for Tradovate and NinjaTrader Web. On Vest everything in both lists is free.

### Free

- **Auto sizes**: TapeSquawk counts what the tape you picked has been printing and sets the sizes for you, so it sounds right on NQ, MNQ or another market, at the open or overnight. You can still type your own
- Beeps for every print above the minimum size, with a different sound for buys and sells
- Voice callouts for big prints, for example "Buy 25 at 5 0 8"
- Price calls each time price crosses your chosen step
- Price alerts at levels you type in
- Four built-in sound themes, your choice of voice and speed
- Mute and unmute with Alt+M

### Premium (one-time $15)

- Sweep calls when several prints on one side hit within a short window
- Failed sweep calls: a sweep pushes to a new 5 minute high or low, and 30 seconds later price is back where the sweep started. You hear "Buy sweep failed"
- Absorption calls when heavy buying or selling at one price fails to push through it, for example "Sells absorbed 150 at 2 9 0"
- Delta calls: buy size minus sell size, spoken every few minutes, with a live readout in the panel
- Delta divergence calls: a new 30 minute low while buying outweighs selling, or a new 30 minute high while selling outweighs buying
- Session callouts in New York time: Asia open, London killzone, silver bullets, the 8:30 news, the New York open and the cash close, with an optional heads-up before each
- Session levels: arm the prior day, Asia, London and opening range highs and lows as alerts in one click
- "Tape fast" and "Tape quiet" calls when the pace of prints changes
- Alerts that re-arm themselves, and a heads-up as price gets close
- Your own sound files, your own synth sounds, separate buy and sell voices, your own wording, and presets

## TapeSquawk for Vest

A separate script for the Trades list on [Vest Markets](https://next.vestmarkets.com/r/eltapesquawk) (next.vestmarkets.com). It is free, with every feature unlocked.

- **Built into Vest's page.** A slim strip sits inside the Book / Trades card and shows the last call, with a mute button and a button for the panel. There is no floating box unless you ask for one in Settings.
- **Nothing to pick.** Open the **Trades** tab and it starts listening. On the **Book** tab it waits.
- **Sizes are dollars.** Vest shows size in dollars, so MIN SIZE and BIG SIZE are dollar amounts. They start at 25K and 250K, and you can type `10K`, `250K` or `1.5M`.
- **One trade, one call.** Vest lists a large trade as many small rows. Rows with the same side, price and second are joined into one print, and a run through several prices is called once as a sweep, for example "Sell 638 K sweep to 5 7 6".
- **Calls are not cut off.** On a fast tape some calls are skipped, but each one you hear is whole.

**Free, and how to support it.** If TapeSquawk for Vest is useful to you, sign up or buy on Vest with the link above or the code `ELTAPESQUAWK`, or [buy me a coffee](https://buymeacoffee.com/tapesquawk). The link and code are affiliate offers: TapeSquawk earns a commission when they are used.

## Get Premium

Premium is for the Tradovate and NinjaTrader Web script. The Vest script needs no code.


1. Buy the [TapeSquawk Premium code](https://buymeacoffee.com/tapesquawk/e/610659) on Buy Me a Coffee. It is a one-time $15, not a subscription.
2. Your code is shown right after you pay.
3. In the TapeSquawk panel, open Settings (the gear), type the code in the **Premium code** box and press **Unlock**.

The code is saved in that browser, for that site. On the other site, or on another browser or computer of your own, type it in again. It is for you only, so please don't share it. Lost your code? Email [tapesquawk@gmail.com](mailto:tapesquawk@gmail.com) from the address you paid with.

## Install

**New to Tampermonkey? Watch the 2-minute install and setup video.** It shows every click, for Tradovate and NinjaTrader Web. Sound on.

https://github.com/user-attachments/assets/991d5653-e519-4e8f-bc14-8136f5e8ae8c

1. Install the Tampermonkey browser extension (Chrome, Brave, Edge or Firefox).
2. Click the install link for the site you trade on. Tampermonkey opens an install page. Click Install.
   - [Install for Tradovate and NinjaTrader Web](https://raw.githubusercontent.com/tapesquawk/tapesquawk/main/tapesquawk.user.js)
   - [Install for Vest](https://raw.githubusercontent.com/tapesquawk/tapesquawk/main/tapesquawk-vest.user.js)

**On Tradovate or NinjaTrader Web**

3. Open Tradovate (trader.tradovate.com) or NinjaTrader Web (web-trader.ninjatrader.com) in your browser, with a Time & Sales window showing its time, price and size columns.
4. In the TapeSquawk panel, press **Pick tape**, then click any row in Time & Sales. Press Esc if you change your mind.
5. Press **Test sound** to check your volume.

**On Vest**

3. Open a market on next.vestmarkets.com, for example NAS100-PERP, and reload the page once.
4. Click the **Trades** tab, beside **Book**. The TapeSquawk strip under the tabs shows a green dot and starts calling prints. Leave the box above the list on **USD**.
5. Click the gear in the strip to open the panel, then press **Test sound** to check your volume.

The two scripts are separate. Install the one you need, or both.

New to it? The [step-by-step tutorial](TUTORIAL.md) walks through every setting, with pictures.

Tampermonkey checks this page for new versions and updates the script on its own.

**Panel doesn't show up in Chrome, Brave or Edge?** Newer versions of these browsers block userscripts until you allow them. Open your extensions page, find Tampermonkey, and turn on **Allow User Scripts** (newer versions) or **Developer mode** (older versions). Tampermonkey's [FAQ](https://accounts.tampermonkey.net/faq.php?q=Q209) has the current steps. Firefox needs nothing extra.

## Is it safe?

- **Read-only.** It reads the Time & Sales text on your screen. It never touches your account, positions or orders, and it contains no order code.
- **On Vest, what it adds to the page.** The strip and one line under it inside the Book / Trades card, and a small support card beside Vest's discount code box when that box is empty. The card types the TapeSquawk code into the box only if you click **Use**. It never replaces a code that is already there, and it never applies a code, buys or submits anything. Settings turns the strip, the line and the card off.
- **Nothing leaves your browser.** TapeSquawk makes no network requests. Your settings and sound files stay in your browser's own storage. The small links at the bottom of the panel only open when you click them. They are plain text, with no tracking code or remote images. If it can't find the tape it can show a debug report on screen, and copying that report is up to you. One thing to know about voices: any voice marked "(online)" in the voice list is made on your browser maker's servers, so the spoken words (such as "Buy 25 at 5 0 8") are sent there. Pick a voice without that mark to keep everything on your computer.
- **One plain file.** There is no hidden or scrambled code. You can read all of it in [tapesquawk.user.js](tapesquawk.user.js). Your Premium code is checked inside your browser and is never sent anywhere.
- **Easy to remove.** Delete it from Tampermonkey at any time.

## Good to know

- Check your prop firm's rules before using it.
- TapeSquawk reads the trading web page, so a Tradovate, NinjaTrader or Vest update can break it until it is fixed.
- It runs on the Tradovate web trader (trader.tradovate.com) and on the new NinjaTrader Web (web-trader.ninjatrader.com). Settings, alerts and sound files are kept separately for each site, so set them up once on each.
- It needs the Time & Sales timestamp, price and size columns showing.
- It is tested on NQ and MNQ. Auto sizes sets the sizes from whatever tape you pick, so other markets such as ES, MES or MGC should work too. It needs prices shown with one or two decimal places, so markets quoted another way (whole numbers, some currencies and treasuries) may not be picked up.
- Auto sizes only changes how much you hear. It counts recent prints and aims for about 20 beeps and 3 spoken calls a minute. It needs under a minute of tape to settle and keeps adjusting through the day.
- On Tradovate the panel starts in the order bar above the chart. Drag the yellow header to move it, and double-click the header to send it back.
- Keep the trading tab visible. Browsers slow down hidden and minimized tabs, so calls can arrive late or not at all. A separate window you can see is fine.
- After you reload the page, click anywhere on it once. Browsers block sound until you do.
- If the Time & Sales window is closed or rebuilt, TapeSquawk says "Tape lost" and you need to press **Pick tape** again. Price alerts do not work until you do.
- Premium is a one-time payment for the features listed above. It does not change the limits in this list.
- Session levels (prior day, Asia, London, opening range) come only from prints TapeSquawk saw while the page was open. If it was closed for part of a session, check the levels against your chart and type over them in Settings.
- Absorption, delta and divergence are estimates worked out from the buy and sell colors in Time & Sales. TapeSquawk cannot see resting or hidden orders, so this is not iceberg detection.
- Failed sweep and divergence calls describe what the tape just did. They do not predict what it does next.
- Levels and alerts are for one market at a time. If you point Time & Sales at another market, clear them first.
- On Vest it listens while the **Trades** tab is showing. On the **Book** tab it pauses, and it warns you out loud if a price alert is armed. Sizes there are dollars, so keep the box above the list on **USD**.
- It is a sound tool only. It does not give trading advice.

## Support

- How to use it: read the [tutorial](TUTORIAL.md).
- Tutorials and updates by email: [sign up here](https://forms.gle/Kef6KLPM1ohk3DDF6). It takes under a minute.
- Found a problem or want a feature? [Open an issue](https://github.com/tapesquawk/tapesquawk/issues). If **Pick tape** says it can't find the tape, a debug report opens on screen. Check it for account details first, then include a screenshot of it, or email it instead.
- Updates and demos: follow [@TapeSquawkApp](https://x.com/TapeSquawkApp) on X and [@tapesquawk](https://www.tiktok.com/@tapesquawk) on TikTok.
- Business or private questions: [tapesquawk@gmail.com](mailto:tapesquawk@gmail.com).
- If it helps your trading, you can [buy me a coffee](https://buymeacoffee.com/tapesquawk), or use the link at the bottom of the panel. It helps me keep it working when the trading sites change things.

## License

The basic version of TapeSquawk is free to use for your own trading, and Premium features need a code. TapeSquawk for Vest is free to use for your own trading. Neither is open source. You may not copy, redistribute, resell or modify it, share a Premium code, or get around the Premium lock without permission. See [LICENSE](LICENSE).

TapeSquawk is not affiliated with, endorsed by, or sponsored by Tradovate, NinjaTrader or Vest Markets. Trading futures involves risk of loss.
