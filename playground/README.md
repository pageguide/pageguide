# PageGuide learning playground

Open `playground.html` from the main site (or run `npm run dev`). The hero’s
**Learn tutorial** link and the **Open playground** link below the demos both
lead here. All relative paths also work on GitHub Pages.

## Three lessons

1. **Understand a change** (`c3`): inspect the greeting, request an empty-name
   fallback, and compare simulated before/after webpage snapshots.
2. **Find a logic bug** (`c2`): trace a shipping fee computed from the original
   subtotal rather than the discounted amount.
3. **Spot unnecessary code** (`c1`): compare two identical return paths.

The tutorial shell (`tutorial.js`) unlocks each knowledge check after the
required evidence has been opened. Answers receive explanatory feedback;
there are no survey questions or submissions. Progress lasts for the current
page session, and Reset restarts the active lesson. No real commands, models,
or native applications are run. Named agents and outputs are scripted.

The terminal's cream guidance strip, bright prompt, and pale-blue TRY bar are
styled by the inline `#tutorial-terminal-skin` block in `terminal.html`. Keeping
this skin inside the document avoids a dark fallback when an external stylesheet
is missing or cached incorrectly. It applies to both shell and agent modes.

The local iframe and tutorial shell communicate using a small `postMessage`
protocol. Both validate the message’s origin and source. The shell accepts
progress/reset events; the terminal accepts only known lesson IDs, not commands.
External requests are limited to optional Google Fonts. The reference-site
attribution link opens only when clicked.

## Source and adaptation

The local `terminal.html`, `syntax-highlight.js`, and `terminal-input.js` were
adapted from the PageGuide Terminal Study supplied as the reference:

- https://briantruong23.github.io/pageguide-terminal-survey/
- https://briantruong23.github.io/pageguide-terminal-survey/pg-playground.html

The terminal implementation, three example repositories, source/evidence
viewer, diagrams, and simulated snapshots are brought over locally rather than
embedding the remote study. The surrounding tutorial page, lesson navigation,
feedback, completion flow, site entry points, and command shortcut layout are
implemented in this repository. Claude prompts use `/pg`; Codex prompts use
`$pg`. Fake model version labels and browser survey persistence are removed.

## Browser regression test

Install Playwright for development (not needed to run the static site):

```sh
npm install --no-save playwright
npx playwright install chromium
node tests/playground.cjs
```

The test starts an isolated local server on an available port and closes it
when finished. If Playwright is installed elsewhere, set
`PAGEGUIDE_PLAYWRIGHT_MODULE` to its module path.
