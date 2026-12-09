# Talenteo — Gestion du Temps (prototype)

A clickable prototype of the Talenteo HR time-management module: work shifts, planning models, and the weekly planning with drafts and publishing.

There is no backend. All data is mock data kept in a zustand store and saved in `localStorage`. The interface is in French.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + production build
npm run lint     # oxlint
```

Stack: Vite, React 18, TypeScript, MUI v6, react-router-dom, zustand (persist), dayjs (`fr`), `@untitled-ui/icons-react`.

## Routes

| Route | Screen |
| --- | --- |
| `/planning` | Planning by week or month: grid, cell panel, day panel, paint mode, rest alerts, assign a model, publish |
| `/modeles` | Planning models (Actifs / Archivés tabs) |
| `/modeles/nouveau` | Create a model (`?from=<id>` duplicates one) |
| `/modeles/:id` | Edit a model |
| `/horaires` | Work shifts: list, create or edit dialog, detail panel with history |
| `/kitchen-sink` | Every shared component in all its states |
| anything else | Redirects to `/planning` |

## Data

- "Aujourd'hui" is fixed to **Sunday 15 November 2026**. Weeks run Sunday to Saturday; Friday and Saturday are the weekend.
- The seed has 7 employees, 9 shifts, 3 models and 6 assignments from 1 November, plus 2 drafts:
  - Sofiane, 18 Nov: Après-midi → Matin. This causes the rest conflict.
  - Rachid, 17 Nov: Non planifié → Matin.
- **Réinitialiser les données** at the bottom of the sidebar restores the seed.

## Screen sizes

| Width | Layout |
| --- | --- |
| < 600 px (phone) | Menu in a drawer, day list instead of the week grid, bottom sheets, 2-column model cycle |
| 600–768 px (tablet) | Same as phone, with the full 7-column model cycle |
| 769–1279 px (small laptop) | Sidebar collapsed by default, model summary under the cycle, planning panels float over the grid |
| 1280–1439 px (desktop) | Full layout as in Figma; planning panels float over the grid |
| ≥ 1440 px (wide) | Planning panels dock beside the page and the sidebar collapses while they are open |

## Dark mode

The sun / moon button in the top bar switches between light and dark mode. The choice is saved in the browser. All colours come from the tokens in `src/theme.ts`, written as CSS variables for each mode.

## Error mode: `?fail=1`

Add `?fail=1` to any URL. Every save, delete, archive, assignment and publish then fails, with a red toast and nothing changed. The mode lasts for the browser tab's session. `?fail=0` turns it off.

## Test scenario (definition of done)

1. **Create a shift.** On **Horaires de travail**, click **Nouvel horaire**. Enter code `SO`, name "Soir", 16:00 → 00:00 and a colour, then click **Enregistrer**.
2. **Use it in a 14-day model.** On **Modèles de planning**, click **Nouveau modèle**. Name it, use **+7** to get 14 days, pick `SO` in the palette and click days to paint them. Paint some days **Repos**, then click **Enregistrer**.
3. **Assign the model to a team.** On **Planning**, click **Affecter un modèle**:
   - Step 1: choose the model and a start date.
   - Step 2: Équipe de travail = Atelier A.
   - Step 3: keep the manual changes, then click **Affecter en brouillon**.

   The drafts appear in the grid with dashed borders.
4. **Fix a rest conflict.** Before step 3, or after a reset: click Sofiane's cell on **Wed 18 Nov**. It has a ⚠ and shows "8 h de repos, en dessous du minimum de 11 h". In the panel, click **Rétablir** or choose another shift. The alert disappears.
5. **Publish part of the changes.** Click **Publier (n)**, untick one employee or one day, then click **Publier n modifications**. The unticked drafts stay drafts.
6. **Archive a model, and fail to delete an assigned one.** On **Modèles de planning**, open the ⋮ menu:
   - **Archiver** moves the model to the Archivés tab.
   - **Supprimer** on an assigned model is refused with "Ce modèle est affecté à N employés…".
7. **Persistence.** Refresh the page and the data is still there. **Réinitialiser les données** brings back the seed.
8. **Responsive.** Everything works at 375 px (day list, bottom sheets) and at 1440 px.

## Planning tips

- Click a **day header** to open the day panel: staffing, absentees, alerts, and assigning a shift or a model to the day.
- Click a shift in **Affecter un horaire** to enter paint mode, then click or drag over cells. Press **Escape** or **Terminer** to stop.
- Tick employees in the grid, then **Affecter un modèle → Employés cochés dans le planning** targets only them.
- **Mois** shows the whole month: one column per day with the shift code, monthly hours against the target (weekly hours × 52 / 12, prorated to the contract), and a ⚑ on public holidays. On mobile it is a calendar: dots mark days with unplanned employees (orange), rest conflicts (red) and absences (green); tap a day to see its employees and alerts, tap it again for the day panel.
