# Personal Financial Planning Scenario Planner

A polished, beginner-friendly website for exploring a **simplified** personal financial plan. Change ages, savings, spending, a one-time future expense, or economic assumptions and the page updates immediately.

This project was designed for an AI coding workshop. It is intentionally built with plain HTML, CSS, and JavaScript so that it is easy to understand, inexpensive to host, and simple to change.

> **Important:** This is an educational demonstration, not financial, tax, investment, or legal advice. The results are illustrations—not predictions or guarantees.

## What the app includes

- Conservative, Moderate, and Optimistic scenarios
- Editable investment return, income growth, and inflation assumptions
- An optional inflation-adjusted future expense
- Estimated savings at retirement and immediately after the future expense
- Inflation-adjusted first-year retirement spending
- A simple 4% / 25× spending target, gap or surplus, and plain-language outlook
- A responsive year-by-year SVG chart with an equivalent data table
- A side-by-side comparison of all three scenarios
- Helpful validation and calculation explanations
- Buttons to load a workshop example, reset the planner, and print or save a PDF
- Responsive, keyboard-friendly, high-contrast design
- No account, database, backend, cookies, analytics, API keys, or third-party services

All calculations happen in the visitor’s browser. The app does not save or transmit any form entry.

## Project files

```text
personal-financial-planner/
├── index.html                       Main page and accessible content
├── styles.css                       Layout, visual design, mobile, and print styles
├── financial-model.js               Standalone projection calculations
├── app.js                           Form, validation, chart, table, and button behavior
├── tests/
│   └── financial-model.test.js      Repeatable calculation tests
├── README.md                        This beginner-friendly guide
├── LICENSE                          MIT open-source license
├── .gitignore                       Files Git should ignore
└── .nojekyll                        Tells GitHub Pages no site build is needed
```

There is no package file and nothing to install.

## Preview the site locally

### Easiest method

1. Open the project folder on your computer.
2. Double-click `index.html`.
3. The planner opens in your default web browser.

The site uses relative file paths and regular browser scripts, so it works this way without a local server.

### Optional local-server method

This method more closely resembles public hosting.

1. Open Terminal on macOS/Linux, or PowerShell on Windows.
2. Change into this project folder.
3. Start Python’s small built-in web server:

   **macOS or Linux**

   ```bash
   python3 -m http.server 8000
   ```

   **Windows**

   ```powershell
   py -m http.server 8000
   ```

4. Open [http://localhost:8000](http://localhost:8000) in a browser.
5. When finished, return to the terminal and press `Ctrl+C` to stop the server.

If Python is not installed, use the easiest method above.

## Suggested manual test

1. Open the site. Confirm results are visible immediately.
2. Select each of the three scenario cards. Confirm assumptions and results change.
3. Change an assumption. Confirm that scenario shows a **Customized** label.
4. Enter a retirement age that is not later than current age. Confirm a helpful error appears, then correct it.
5. Turn on **Include a future expense**, try both Age and Calendar year, and confirm the expense appears in the chart and table.
6. Select **Load workshop example**. Under the Moderate preset, the displayed values should be approximately:
   - savings after the education expense: **$402,441**;
   - savings at retirement: **$3,025,876**;
   - first-year retirement spending: **$112,943**;
   - illustrative target: **$2,823,564**;
   - surplus: **$202,312**.
7. Select **Reset planner** and confirm the original starting values return.
8. Select **Print / save as PDF**. In the browser print window, choose a PDF destination if you want a file.
9. Resize the browser to a phone-sized width. Confirm the form stacks into one column and the page itself does not scroll sideways.
10. Press `Tab`, `Shift+Tab`, arrow keys, `Space`, and `Enter` to navigate and operate the controls without a mouse.

### Optional automated calculation test

If Node.js is installed, run:

```bash
node tests/financial-model.test.js
```

Expected final line:

```text
All financial model tests passed.
```

No packages are downloaded when this test runs.

## Publish publicly with GitHub Pages

GitHub Pages can host this project from a public repository on GitHub Free. The simplest route uses only the GitHub website.

### Part 1: Create the repository

1. Sign in at [github.com](https://github.com). Create a free account first if needed.
2. In the upper-right corner, select the **+** menu, then **New repository**.
3. In **Repository name**, enter `personal-financial-planner`.
4. Optionally add a short description, such as `A workshop-friendly personal finance scenario planner`.
5. Choose **Public**. Public visibility is needed for GitHub Pages on a free personal account.
6. Leave **Add a README file**, `.gitignore`, and license initialization options turned off because this project already includes them.
7. Select **Create repository**.

### Part 2: Upload these files in a web browser

1. On the empty repository page, select **uploading an existing file**. If the repository is not empty, use **Add file → Upload files**.
2. On your computer, open this project folder.
3. Select the **contents inside the folder**, not the outer folder itself. Include:
   - `index.html`
   - `styles.css`
   - `financial-model.js`
   - `app.js`
   - `README.md`
   - `LICENSE`
   - `.gitignore`
   - `.nojekyll`
   - the `tests` folder
4. Drag those items onto the GitHub upload page. If files beginning with a dot are hidden, turn on hidden files in your computer’s file browser (`Cmd+Shift+.` on macOS, **View → Show → Hidden items** on Windows, or `Ctrl+H` in many Linux file browsers).
5. Confirm that `index.html` will be at the repository’s top level—not inside another project folder.
6. In the commit-message box, enter `Create financial scenario planner`.
7. Choose to commit directly to the `main` branch, then select **Commit changes**. If GitHub labels the button **Propose changes**, select it and follow the prompt to merge the change into `main`.

GitHub’s official upload guide is here: [Adding a file to a repository](https://docs.github.com/en/repositories/working-with-files/managing-files/adding-a-file-to-a-repository).

### Part 3: Turn on GitHub Pages

1. In the repository, select **Settings**. If it is hidden, open the repository’s dropdown menu and select **Settings**.
2. In the left sidebar, under **Code and automation**, select **Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
4. In the branch dropdown, choose `main`.
5. In the folder dropdown, choose `/(root)`.
6. Select **Save**.
7. Wait for deployment. GitHub says publication can take up to 10 minutes.
8. Return to **Settings → Pages** and select **Visit site** when it appears.

The public address normally follows this pattern:

```text
https://YOUR-USERNAME.github.io/personal-financial-planner/
```

Replace `YOUR-USERNAME` with your GitHub username. Repository names are case-sensitive in the URL, so keeping the lowercase name above is easiest.

The official Pages instructions are here: [Configuring a publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

### Command-line alternative

If you are comfortable with Git, create a new, empty public repository on GitHub and run these commands from this project folder. Replace `YOUR-USERNAME` first.

```bash
git init
git add .
git commit -m "Create financial scenario planner"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/personal-financial-planner.git
git push -u origin main
```

Then complete **Part 3** above.

## Make future changes with Codex

1. Keep this project folder as the working folder in Codex.
2. Describe the change in plain language. For example:

   ```text
   Change the workshop example to start at age 40 and add a short explanation below the chart. Keep the site accessible and test the calculations afterward.
   ```

3. Ask Codex to inspect the existing files, make the change, and test it—not just provide sample code.
4. Preview `index.html` locally and check the changed behavior.
5. Publish the update:
   - on GitHub.com, upload the changed files and commit them to `main`; or
   - with Git, run `git add .`, `git commit -m "Describe the change"`, and `git push`.
6. GitHub Pages republishes changes from `main` automatically. Allow a few minutes, then refresh the public website.

Good requests explain the desired outcome and audience. You do not need to tell Codex which lines to edit. Never add passwords, account details, private financial records, or API keys to this public project.

## Calculation assumptions and limitations

The model is deliberately transparent and simplified:

- Projections run once per year from current age through retirement age.
- Starting savings receive the selected constant annual investment return.
- Contributions begin at 12 times the monthly amount, grow with the selected income-growth rate, and are treated as arriving at year-end.
- Income grows at the income-growth rate; current expenses grow with inflation.
- Income and current expenses create an affordability warning. Unused income is **not** automatically added to savings, because that would invent a saving decision the user did not enter.
- Retirement spending and the optional major expense are entered in today’s dollars and increased with inflation to their future years.
- A major expense is deducted once, after that year’s return and contribution. If savings cannot cover it, savings stop at $0 and the unfunded amount is reported; borrowing is not modeled.
- The illustrative retirement target is first-year retirement spending divided by 4%, which is the same as multiplying spending by 25.
- “Appears on track” means projected savings meet that target and the major expense is fully funded. “Close to the target” means the gap is 10% or less. These labels are educational shorthand.
- All displayed future results are nominal future dollars unless the page explicitly says “today’s dollars.” Values are rounded only for display.
- The model does **not** include taxes, investment fees, market volatility, sequence-of-returns risk, debt or interest, employer matching, pensions, Social Security, healthcare shocks, insurance, required distributions, or withdrawals after retirement.
- Real financial plans change over time. A constant-return illustration cannot predict actual investment performance or whether money will last.

## Accessibility and privacy notes

- Semantic headings, fieldsets, labels, error messages, tables, native controls, skip links, and visible keyboard focus are included.
- Chart lines use both color and different dash patterns. The full selected-scenario data is also available in an HTML table.
- The layout adapts to small screens, and wide tables have their own labeled scroll areas.
- Reduced-motion and print preferences are supported.
- There are no network calls, analytics, cookies, form submissions, service workers, or browser-storage calls in the code.
- Hosting providers such as GitHub may keep ordinary server access logs under their own policies; the app itself does not collect visitor data.

## License

This project is available under the [MIT License](LICENSE). You may use, copy, change, and share it, subject to the license terms.

