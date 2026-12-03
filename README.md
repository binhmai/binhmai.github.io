# Binh Khanh Mai — Academic Homepage (`binhmai.github.io`)

Zero-build static academic website for **Dr. Binh Khanh Mai** (Research Assistant Professor, Department of Chemistry, University of Pittsburgh).

## Project Structure

```text
binhmai.github.io/
├── index.html                 # Main page
├── styles.css                 # Modern Editorial Academic theme (Light & Dark mode)
├── app.js                     # Search, topic/year filters, BibTeX copy, lightbox
├── .nojekyll                  # Tells GitHub Pages to serve files directly (no build)
├── data/
│   ├── profile.json           # Bio, research directions, timeline, awards, social links
│   └── publications.json      # Single source of truth for all 102 publications & covers
├── assets/images/             # Self-contained headshot, hero banner, covers & TOCs
└── scripts/
    └── add_paper.py           # Helper to add new papers directly from a DOI
```

## Preview Locally

```bash
python -m http.server 8000
```
Then open `http://localhost:8000` in your browser.

## Deploy to `https://binhmai.github.io`

1. Create a **public** repository on GitHub named **`binhmai.github.io`** under the `binhmai` account.
2. Push this folder to the `main` branch:
   ```bash
   git init
   git branch -M main
   git add .
   git commit -m "Initial launch of binhmai.github.io"
   git remote add origin https://github.com/binhmai/binhmai.github.io.git
   git push -u origin main
   ```
3. In GitHub: **Settings → Pages → Source: Deploy from a branch (`main` / `/ (root)`)**.
4. Your site will be live at **https://binhmai.github.io** within ~1 minute!

## Updating Content

- **Add a new publication by DOI:**
  ```bash
  python scripts/add_paper.py 10.1021/jacs.xxxxxx --category "Biocatalysis"
  ```
- **Add Google Scholar, ORCID, LinkedIn, or CV PDF links:**
  Edit the `"links"` array in `data/profile.json` and fill in the `"href"` fields (empty links are hidden automatically).
- **Add cover/TOC graphics for a new paper:**
  Drop images into `assets/images/pubs/` and list them under that paper's `"images"` array in `data/publications.json`.
