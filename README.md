# Español a diario

Static phone app. No server, no login, no AI inside.

## Put it on GitHub Pages

1. On github.com, make a new repository, for example `espanol`. Public.
2. Unzip `espanol-site.zip`. In a terminal, inside that folder (`index.html` must be at the top level):

   ```
   git init -b main
   git add .
   git commit -m "Español a diario"
   git remote add origin https://github.com/YOURNAME/espanol.git
   git push -u origin main
   ```

   Without a terminal: **Add file > Upload files** and drag the files in. GitHub takes 100 files at a time, so do three rounds: everything except `audio`, then the first half of `audio`, then the rest. Drag the folder itself, so the files stay inside `audio`.
3. **Settings > Pages > Branch: main, folder / (root) > Save**. After a minute or two the address shows there: `https://NAME.github.io/espanol/`.
4. Open the address in Safari on the iPhone.

To update: copy the new files over the old ones and push again. Phones fetch the new version in the background and use it the next time the app is opened. Progress stays.

## Add to Home Screen (iPhone)

Safari > Share > Add to Home Screen > Add. Open it from the new icon from then on. Progress in the Safari tab does not move over by itself.

## Folders

| Folder | What |
|---|---|
| `index.html`, `css`, `js`, `data`, `audio`, `fonts`, `icons`, `sw.js`, `manifest.json` | the app |
| `content` | everything written by hand, one item per line. Edit here |
| `build` | `build.py` checks the content and makes `data`; `audio.py` speaks it; `hear.py` lets a recogniser test the ear-test clips; `finish.py` makes fonts, icons and `sw.js` |
| `tests` | `unit.mjs`, `e2e.py`, `run3.sh` |

Rebuild: `python3 build/build.py --dict && python3 build/audio.py && python3 build/finish.py && node tests/unit.mjs && tests/run3.sh`
