# Working on ReLink

## ReLink authorship

Include both lines exactly once at the end of every ReLink commit you create, including merge and squash commits. Leave a blank line before the pair.

```text
Co-authored-by: Jalaj Maheshwari <95935366+jaaaalebiii@users.noreply.github.com>
Co-authored-by: Shubham Chitrakar <180023629+shhubidi@users.noreply.github.com>
```

Credit [Jalaj Maheshwari](https://github.com/jaaaalebiii) and [Shubham Chitrakar](https://github.com/shhubidi) as co-authors in every pull request description. Preserve both trailers in the final commit message when merging. Do not rewrite earlier commits to add credit.

## Development

ReLink is a classroom research prototype for comparing road repair schedules. Keep synthetic examples clearly labelled. Keep the demo usable offline.

- Start with README.md. The scheduler lives in frontend/src/engine.ts. The Python reference scorer is in backend/api.py.
- Edit the example graphs in backend/fixtures.py. Regenerate the travel-time table with python -m backend.build_data.
- After solver changes, run the Python and frontend tests and python scripts/check_results.py. Test both the two-road order and the two-crew tie.
- After UI changes, build the frontend, refresh the offline HTML and check map controls, playback, the plan table and CSV export.
- Record provenance and explicitly distinguish estimated repair durations from observed measurements in any new case study.

## Web design

- Avoid unnecessary secondary labels and descriptions. Let the layout do the explaining.
- Never invent testimonials, logos, user counts or stats.
- Before calling any page done, run Design Slop Cop against its local or preview URL. Review each finding, fix genuine issues, and rerun the check. Report any unresolved findings or unavailable checks.
- Ask before installing any design or checking tools, dependencies, or browsers, including downloads triggered by npx.
- Before building a page, read or draft a project-specific DESIGN.md. Run `designmd lint DESIGN.md`, resolve errors and review warnings. Use those decisions when building the page.
- Check the rendered page with `design-slop-cop <url> --json`. Inspect desktop and mobile layouts as well.
