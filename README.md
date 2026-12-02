# ClassKernel

Fast, offline-first classroom management for teachers. A small Windows desktop app (Tauri 2, ~10 MB):
**no accounts, no server, no internet** (unless you ask it to check for an update). Everything is saved as plain `.csv` and `.md` files in a folder you choose.

![The Lesson page: tap a seat to record behaviour or attendance](docs/images/lesson.png)

**[Read the full documentation and user guide →](docs/README.md)**

## Install

Download the Windows installer (`.exe`) from the [Releases](../../releases) page and run it. On first launch, pick
a folder for your data — ideally inside OneDrive or Google Drive, so it's backed up and synced.

Once installed, it updates itself when you ask: **Settings → General → Updates → Check for updates**.

The teaching tools (timer, clock, graph makers, block on a slope, collisions, generator, electromagnetic induction, circuit builder, photoelectric effect, reaction rates, chemical equilibrium, galvanic and electrolytic cells, periodic table…) also open in any browser, with nothing
to install, grouped under Classroom, Assessment tools, Physics and Chemistry: **[ClassKernel tools](https://j4ckr4bbit.github.io/ClassKernel/)**.

## What it does

| Page | |
| --- | --- |
| **Home** | Every class as a card in its own colour, with one-tap **Seating**, **Marks** and **Lesson**, plus your switched-on tools. |
| **Attendance** | One-tap Present / Absent / Late / Excused register, with rates and history. |
| **Seats** | Named seating plans. Seat students by hand, or **Randomise** with hidden keep-apart, keep-together and sit-at-the-front rules — once per lesson, then a PIN to reseat. Prints on one landscape A4 page headed with the class, room, plan and date, for cover teachers. |
| **Lesson** | The seating plan is the interface: tap a seat to log behaviour, attendance, a trip **OUTSIDE** the classroom or a note, from a list, a grid of tiles or rings around the seat; behaviour and attendance taps can be undone from their message. Batch entry, a random student picker, a full-screen or side-panel teaching mode, **Start lesson** (marks the class present; Randomise starts it too) and **End lesson** to save the seat history. |
| **Behaviour** | Filterable behaviour log and Outside log. |
| **Notes** | Quick notes from lessons (tagged; Submit, Draft or Escape), detailed notes in sections (*Work ethic*, *Behaviour*, *Assessment*…), and the IEB's **Form F** teacher comment, printed ready to sign. One student's notes can be read by section. |
| **Marks** | Tests as a single mark or per question (tagged by topic and cognitive level), keyboard-first mark entry with a calculator beside it, a read-only **View** and a class **Markbook** (each named in the top bar, with its Back), informal / examination **weighting**, and spreadsheet **templates** to fill in and import. SA levels or symbols. |
| **Class** | Class details, colour and Markdown notes. |
| **Settings** | **General** (privacy mode, display size, Light / Dark / Match Windows and green or St Benedict's navy-and-gold colours, time zone, the parent-report header, classes and students from a spreadsheet, the data folder and backups), **Behaviour** (your behaviour buttons, each with a three-character code and an icon), **Teaching mode** (including the student pop-up style), **Assessments** (topic bank by grade — grades can share one list — cognitive levels, weighting), **Tools** and **.xlsx Export**. For the class chosen in the top bar: **Students** (with Adam numbers), the **room-layout designer** and **seating rules**. |

Made for a classroom touch panel: large buttons, a **privacy mode** that keeps marks and notes covered on the big
screen, and seats and dialogs that also work from the keyboard and with a screen reader. When Windows is set
to show fewer animations, the seat shuffle and the student picker calm down too. A **dark theme** (or Match Windows) and a
**navy-and-gold** colour scheme (St Benedict's College's colours) are chosen on each computer; printing is always in
the light colours.

**Optional tools**, off until switched on in Settings → Tools:

| Tool | |
| --- | --- |
| **Class & student dashboards** | How the class and each student are doing: behaviour, answers, attendance, marks, topic strengths, seating insights. |
| **Parent reports** | One-page A4 reports per student for parent evenings. |
| **Test timer** | Full-screen countdown with reading and writing phases; keeps running as a pop-up. |
| **Clock** | Full-screen analog or flip clock, any time zone. |
| **Stopwatch** | LED-style lab stopwatch with laps. |
| **Graph paper generator** | Grids and axes at an exact mm size, saved as a 300 dpi PNG. |
| **Practical graph plotter** | Readings in; graph, line of best fit, gradient and R² out. |
| **Motion graph builder** | x–t, v–t and a–t graphs from one journey, so they always agree. |
| **Block on a slope** | An inclined-plane question run: the block stays put or slides as Fnet = ma says, with its free-body diagrams to scale, a v–t graph and the memo; a hanging mass over a pulley, tilt until it slips, cut the string. |
| **Collisions and impulse** | Two trolleys collide (stick, bounce, or a spring pushes them apart): momentum and Eₖ before and after, v–t, p–t and F–t graphs with the impulse shaded, and the memo; compare at double the contact time. |
| **Generator** | An AC (slip rings) or DC (commutator) generator turned steadily or by hand on a crank, with Φ, ΔΦ/Δt and the emf drawn against time or the angle of rotation as it turns; compare at half speed. |
| **Electromagnetic induction** | A magnet pushed into and pulled out of a coil with a centre-zero galvanometer and Lenz's induced poles; a magnet dropped through 200-, 400- and 800-turn coils with the emf–time trace, three trials per coil and the peak emf against N; two coils on an iron ring with a switch or AC. |
| **Circuit builder** | Exam-style circuits (IEC symbols) built on a grid and run: the meters read, the lamps glow with their power, the current moves; saved as a 300 dpi PNG for a paper. |
| **Photoelectric effect and spectra** | Light on a metal in a photocell: photons in, photoelectrons out (or none below f₀), the Eₖ(max)–f graph and the memo with the data sheet's constants; hydrogen's energy levels and line spectrum, and the discharge tubes' fingerprints. |
| **Reaction rates** | Collision theory in a beaker: acid particles hit a metal, effective only with Eₖ ≥ Eₐ and the right orientation; temperature, concentration, surface area and a catalyst, with the Maxwell–Boltzmann curve and the gas formed against time. |
| **Chemical equilibrium** | The water-transfer and snowball models of a dynamic equilibrium with their graphs; N₂O₄ ⇌ 2NO₂ in a sealed tube (hot and ice water) and a syringe (pushed in, pulled out), with the molecules, concentration–time and rate–time graphs, Kc and Qc; cobalt chloride's seven tubes (heat, cold, water, HCl, AgNO₃) with the results table and why. |
| **Chemistry reference** | The periodic table, colour-coded and tap-for-details (shell and Aufbau diagrams, configurations, ionisation energies…), common substances with their structures, bond enthalpies and polarity, the polyatomic ions with Lewis diagrams, a quiz, the data sheet's tables and an equation balancer. |
| **Titration simulator** | A burette, a flask, the usual acids, bases and indicators, and the pH curve as the titrant runs in. |
| **Galvanic cell animator** | An animated galvanic cell: electrons, ions, the salt bridge and a voltmeter that follows the Nernst equation, with the memo under it. |
| **Electrolytic cell** | A DC supply drives the cell: what forms at each electrode and why (by E°, with the concentrated-chloride exception), the ions, bubbles, plating and sludge, and Faraday's law for the current and time. |
| **Class noise meter** | Shows the room's noise against a limit and warns the class when it's too loud. |

## Your data

One folder of plain files that open in Excel or Notepad — one sub-folder per class. Saves are atomic, a backup of
the whole folder is taken on this computer at every launch (today's all kept, plus the last of each of the 14 days
before; on this computer, so Drive isn't re-uploading it each time), and times are stored in UTC. Changes are saved on this computer at once and sent to the (synced) folder together, every
2 minutes and at natural pauses (End lesson, Done, switching class, closing the app), so Google Drive isn't uploading
after every tap. If Google Drive or OneDrive hasn't started when the app does, it waits, then carries on from its own
copy on this computer and joins the changes back when the folder returns. See
[Your data and backups](docs/user-guide/11-your-data.md) and the [data file reference](docs/data-files.md).

## Development

```bash
npm install
npm run dev            # UI in a browser with an in-memory demo class
npm test               # unit tests
npm run test:e2e       # browser tests (first time: npx playwright install chromium)
npm run docs:screenshots  # retake the user guide's pictures
npm run tauri dev      # desktop app (needs Rust)
npm run tauri build    # Windows installer
npm run build:tools    # the tools website, into dist-tools/
```

React + TypeScript + Vite and Zustand on a minimal Rust (Tauri 2) backend. The screens live in `src/components/`,
with Settings and Marks each in a folder of their own (one file per tab or screen). CI runs the tests and builds the
installer on every push; tagging `v*` publishes a release. See [Development](docs/development.md), and
[`src/plugins/README.md`](src/plugins/README.md) to add a tool.
