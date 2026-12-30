# Phone as Remote

Control your slides from your phone. Scan a QR code, click Allow, and present from anywhere in the room.
No account, and nothing to install on the phone.

<p>
  <img src="docs/pc.png" alt="PC window with a QR code" height="420">
  <img src="docs/phone.png" alt="Phone screen with Next, Back and Black buttons and a timer" height="420">
</p>

## Install (Windows)

1. Download the newest `Phone-as-Remote-Setup` file from the
   [Releases page](https://github.com/Ra-Fat/phone-slide-remote/releases) and open it.
2. Windows may say **"Windows protected your PC"**. This appears because the installer is not signed, which
   costs money every year. If you downloaded it from this project's Releases page, click **More info**, then
   **Run anyway**.
3. If **Windows Firewall** asks, tick both private and public networks and click **Allow access**. The phone
   cannot connect without this.

## Use

1. Open Phone as Remote on the PC. The phone must be on the same Wi-Fi.
2. Scan the QR code with the phone camera and open the link.
3. Click **Allow** on the PC.
4. Open your slides in full screen and **click on them once**. Keys go to the window you clicked last.
5. Use **Next**, **Back** and **Black** on the phone. The timer runs on the phone.

It presses normal keys (Right, Left and B), so it is made for PowerPoint, Google Slides and full-screen PDFs.
Many PDF readers ignore the Black button.

## If the phone cannot connect

- **School or office Wi-Fi** often stops devices from reaching each other. Turn on the phone's hotspot, connect
  the PC to it, and scan the new code.
- **Clicked Cancel on the firewall question?** Search Windows for "Allow an app through Windows Firewall" and
  tick Phone as Remote.
- **VPN or several networks?** Choose another entry in the Network list under the QR code.
- **Phone screen turned off?** Turn it on again. The phone reconnects by itself.

## Security

- Each start creates a new random code, and phones without it are refused.
- You must click Allow for a new phone. Only one phone can connect at a time, and Disconnect removes it.
- The phone can only send three actions: next, back and black screen. It cannot send commands or other keys.
- Everything stays on your local network.

**Known limit:** the connection uses plain HTTP, so it is not encrypted. Someone on the same Wi-Fi with the right
tools could read it, including the pairing code, and could copy the connection to change your slides. On a network
you do not trust, use your phone's hotspot.

## Development

You need Node.js 24 or newer.

```
npm install
npm start          # build and open the app
npm test           # automatic tests
npm run dist:win   # make the Windows installer in release/ (run this on Windows)
```

| Folder | Contents |
|---|---|
| `src/app/` | Next.js pages, kept very small |
| `src/pc-window/` | What you see on the PC |
| `src/phone-remote/` | What you see on the phone |
| `src/electron/` | PC app: window, phone connection, network, key presses |
| `src/shared/` | Messages and the allowed action list, used by both sides |
| `tests/` | Automatic tests, in the same folders as `src/` |

## License

[MIT](LICENSE)
