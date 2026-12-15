# TapeSquawk

**Stop watching. Start listening.**

TapeSquawk is a free browser tool that turns the Tradovate Time & Sales tape into sound and voice, so you can hear what the tape is doing without staring at it.

It is read-only. It never places, changes or cancels orders.

## What it does

- Beeps for every print above your minimum size, with a different sound for buys and sells
- Voice callouts for big prints, for example "Buy 25 at 5 0 8"
- Sweep calls when several prints on one side hit within a short window
- Price calls each time price crosses your chosen step
- Price alerts at levels you type in, or arm the prior day, Asia, London and opening range highs and lows in one click
- Session callouts in New York time: Asia open, London killzone, silver bullets, the 8:30 news, the New York open and the cash close, with an optional heads-up before each
- "Tape fast" and "Tape quiet" calls when the pace of prints changes
- Your own sounds, voices and wording, plus quick presets
- Mute and unmute with Alt+M

## Install

1. Install the Tampermonkey browser extension (Chrome, Brave, Edge or Firefox).
2. Click [Install TapeSquawk](https://raw.githubusercontent.com/tapesquawk/tapesquawk/main/tapesquawk.user.js). Tampermonkey opens an install page. Click Install.
3. Open Tradovate in your browser (trader.tradovate.com) with a Time & Sales window showing its time, price and size columns.
4. In the TapeSquawk panel, press **Pick tape**, then click any row in Time & Sales.
5. Press **Test sound** to check your volume.

Tampermonkey checks this page for new versions and updates the script on its own.

**Panel doesn't show up in Chrome, Brave or Edge?** Newer versions of these browsers block userscripts until you allow them. Open your extensions page, find Tampermonkey, and turn on **Allow User Scripts** (newer versions) or **Developer mode** (older versions). Tampermonkey's [FAQ](https://accounts.tampermonkey.net/faq.php?q=Q209) has the current steps. Firefox needs nothing extra.

## Is it safe?

- **Read-only.** It reads the Time & Sales text on your screen. It never touches your account, positions or orders, and it contains no order code.
- **Nothing leaves your browser.** It makes no network requests. Your settings and sound files stay in your browser's own storage. The sponsor spot and the small links at the bottom of the panel only open when you click them. The sponsor spot is plain text, with no tracking code or remote images. If it can't find the tape it can show a debug report on screen, and copying that report is up to you.
- **One plain file.** There is no hidden or scrambled code. You can read all of it in [tapesquawk.user.js](tapesquawk.user.js).
- **Easy to remove.** Delete it from Tampermonkey at any time.

## Sponsors and affiliate links

TapeSquawk is free. The panel has one small sponsor spot. A paid or affiliate link there is marked "Sponsored", and TapeSquawk may earn money if you buy through it. It never plays spoken ads.

Want to advertise? [Contact us](https://github.com/tapesquawk/tapesquawk/issues).

## Good to know

- Check your prop firm's rules before using it.
- TapeSquawk reads the Tradovate web page, so a Tradovate update can break it until it is fixed.
- It runs on the Tradovate web trader at trader.tradovate.com. If you have moved to the new NinjaTrader Web, it will not run there yet.
- It needs the Time & Sales timestamp, price and size columns showing.
- It is a sound tool only. It does not give trading advice.

## Support

- Found a problem or want a feature? [Open an issue](https://github.com/tapesquawk/tapesquawk/issues). If **Pick tape** says it can't find the tape, a debug report opens on screen. Please include a screenshot of it.
- If it helps your trading, you can [buy me a coffee](https://buymeacoffee.com/tapesquawk), or use the link at the bottom of the panel. It helps me keep it working when Tradovate changes things.

## License

TapeSquawk is free to use for your own trading, but it is not open source. You may not copy, redistribute, resell or modify it without permission. See [LICENSE](LICENSE).

TapeSquawk is not affiliated with, endorsed by, or sponsored by Tradovate. Trading futures involves risk of loss.
