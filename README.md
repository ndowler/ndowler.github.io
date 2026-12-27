# ndowler.github.io

Interactive demos for the [Lab](https://nickdowler.com/lab/) on nickdowler.com. GitHub Pages serves each folder at `https://ndowler.github.io/<folder>/`, and the website embeds the same page, so a demo only needs editing here.

No build step, no dependencies, no live AI. All people and data are fictional.

| Path | What it is |
|---|---|
| `lab-kit/` | Shared styles, theme and the script that reports a demo's height to the page embedding it |
| `<demo>/index.html` | Markup, styles and page code for one demo |
| `<demo>/logic.js` | The demo's rules as plain functions, with no page code |
| `tests/` | Tests for each `logic.js` |

## Work on a demo

```sh
python -m http.server 4400
node --test
```

Open `http://localhost:4400/<demo>/`. Add `?embed=1` to see it the way the website shows it, and `&theme=dark` for dark mode.

## Add a demo

Create the folder here, then add an entry to `src/data/lab.ts` in the website repo.
