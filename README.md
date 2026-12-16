# TapeSquawk

**Stop watching. Start listening.**

TapeSquawk is a browser tool that turns the Time & Sales tape on Tradovate and NinjaTrader Web into sound and voice, so you can hear what the tape is doing without staring at it. The basic version is free. A one-time $15 Premium code unlocks everything.

It is read-only. It never places, changes or cancels orders.

## What it does

### Free

- Beeps for every print above your minimum size, with a different sound for buys and sells
- Voice callouts for big prints, for example "Buy 25 at 5 0 8"
- Price calls each time price crosses your chosen step
- Price alerts at levels you type in
- Four built-in sound themes, your choice of voice and speed
- Mute and unmute with Alt+M

### Premium (one-time $15)

- Sweep calls when several prints on one side hit within a short window
- Absorption calls when heavy buying or selling at one price fails to push through it, for example "Sells absorbed 150 at 2 9 0"
- Delta calls: buy size minus sell size, spoken every few minutes, with a live readout in the panel
- Session callouts in New York time: Asia open, London killzone, silver bullets, the 8:30 news, the New York open and the cash close, with an optional heads-up before each
- Session levels: arm the prior day, Asia, London and opening range highs and lows as alerts in one click
- "Tape fast" and "Tape quiet" calls when the pace of prints changes
- Alerts that re-arm themselves, and a heads-up as price gets close
- Your own sound files, your own synth sounds, separate buy and sell voices, your own wording, and presets

## Get Premium

1. Buy the [TapeSquawk Premium code](https://buymeacoffee.com/tapesquawk/e/610659) on Buy Me a Coffee. It is a one-time $15, not a subscription.
2. Your code is shown right after you pay.
3. In the TapeSquawk panel, open Settings (the gear), type the code in the **Premium code** box and press **Unlock**.

The code is saved in that browser, for that site. On the other site, or on another browser or computer of your own, type it in again. It is for you only, so please don't share it. Lost your code? Email [tapesquawk@gmail.com](mailto:tapesquawk@gmail.com) from the address you paid with.

## Install

1. Install the Tampermonkey browser extension (Chrome, Brave, Edge or Firefox).
2. Click [Install TapeSquawk](https://raw.githubusercontent.com/tapesquawk/tapesquawk/main/tapesquawk.user.js). Tampermonkey opens an install page. Click Install.
3. Open Tradovate (trader.tradovate.com) or NinjaTrader Web (web-trader.ninjatrader.com) in your browser, with a Time & Sales window showing its time, price and size columns.
4. In the TapeSquawk panel, press **Pick tape**, then click any row in Time & Sales. Press Esc if you change your mind.
5. Press **Test sound** to check your volume.

New to it? The [step-by-step tutorial](TUTORIAL.md) walks through every setting, with pictures.

Tampermonkey checks this page for new versions and updates the script on its own.

**Panel doesn't show up in Chrome, Brave or Edge?** Newer versions of these browsers block userscripts until you allow them. Open your extensions page, find Tampermonkey, and turn on **Allow User Scripts** (newer versions) or **Developer mode** (older versions). Tampermonkey's [FAQ](https://accounts.tampermonkey.net/faq.php?q=Q209) has the current steps. Firefox needs nothing extra.

## Is it safe?

- **Read-only.** It reads the Time & Sales text on your screen. It never touches your account, positions or orders, and it contains no order code.
- **Nothing leaves your browser.** TapeSquawk makes no network requests. Your settings and sound files stay in your browser's own storage. The prop firm discount links and the small links at the bottom of the panel only open when you click them. They are plain text, with no tracking code or remote images. If it can't find the tape it can show a debug report on screen, and copying that report is up to you. One thing to know about voices: any voice marked "(online)" in the voice list is made on your browser maker's servers, so the spoken words (such as "Buy 25 at 5 0 8") are sent there. Pick a voice without that mark to keep everything on your computer.
- **One plain file.** There is no hidden or scrambled code. You can read all of it in [tapesquawk.user.js](tapesquawk.user.js). Your Premium code is checked inside your browser and is never sent anywhere.
- **Easy to remove.** Delete it from Tampermonkey at any time.

## Prop firm discounts and affiliate links

The panel has a **Prop firm discounts** line that opens a short list of offers, each with a promo code and a link. These are affiliate links: TapeSquawk may earn a commission if you sign up through one, at no extra cost to you. Offers change, so check the firm's own site before you buy. TapeSquawk never plays spoken ads.

| Firm | Offer | Code | Link |
|---|---|---|---|
| Bulenox | Up to 89% off qualification accounts | `TAPESQUAWK` | [Get deal](https://bulenox.com/member/aff/go/bobby992) |
| Vest Markets | 2.5% off evaluation purchases | `ELTAPESQUAWK` | [Get deal](https://next.vestmarkets.com/r/eltapesquawk) |

Run a prop firm and want to be listed? Email [tapesquawk@gmail.com](mailto:tapesquawk@gmail.com?subject=TapeSquawk%20prop%20firm%20listing).

## Good to know

- Check your prop firm's rules before using it.
- TapeSquawk reads the trading web page, so a Tradovate or NinjaTrader update can break it until it is fixed.
- It runs on the Tradovate web trader (trader.tradovate.com) and on the new NinjaTrader Web (web-trader.ninjatrader.com). Settings, alerts and sound files are kept separately for each site, so set them up once on each.
- It needs the Time & Sales timestamp, price and size columns showing.
- It is built for NQ and MNQ. It needs prices shown with one or two decimal places, so markets quoted another way (whole numbers, some currencies and treasuries) may not be picked up.
- Keep the trading tab visible. Browsers slow down hidden and minimized tabs, so calls can arrive late or not at all. A separate window you can see is fine.
- After you reload the page, click anywhere on it once. Browsers block sound until you do.
- If the Time & Sales window is closed or rebuilt, TapeSquawk says "Tape lost" and you need to press **Pick tape** again. Price alerts do not work until you do.
- Premium is a one-time payment for the features listed above. It does not change the limits in this list.
- Session levels (prior day, Asia, London, opening range) come only from prints TapeSquawk saw while the page was open. If it was closed for part of a session, check the levels against your chart and type over them in Settings.
- Absorption and delta are estimates worked out from the buy and sell colors in Time & Sales. TapeSquawk cannot see resting or hidden orders, so this is not iceberg detection.
- Levels and alerts are for one market at a time. If you point Time & Sales at another market, clear them first.
- It is a sound tool only. It does not give trading advice.

## Support

- How to use it: read the [tutorial](TUTORIAL.md).
- Tutorials, updates and discounts by email: [sign up here](https://forms.gle/Kef6KLPM1ohk3DDF6). It takes under a minute.
- Found a problem or want a feature? [Open an issue](https://github.com/tapesquawk/tapesquawk/issues). If **Pick tape** says it can't find the tape, a debug report opens on screen. Check it for account details first, then include a screenshot of it, or email it instead.
- Updates and demos: follow [@TapeSquawkApp](https://x.com/TapeSquawkApp) on X and [@tapesquawk](https://www.tiktok.com/@tapesquawk) on TikTok.
- Business or private questions: [tapesquawk@gmail.com](mailto:tapesquawk@gmail.com).
- If it helps your trading, you can [buy me a coffee](https://buymeacoffee.com/tapesquawk), or use the link at the bottom of the panel. It helps me keep it working when the trading sites change things.

## License

The basic version of TapeSquawk is free to use for your own trading, and Premium features need a code. It is not open source. You may not copy, redistribute, resell or modify it, share a Premium code, or get around the Premium lock without permission. See [LICENSE](LICENSE).

TapeSquawk is not affiliated with, endorsed by, or sponsored by Tradovate or NinjaTrader. Trading futures involves risk of loss.
