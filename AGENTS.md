# Working on ReLink

## ReLink authorship

- Include the following trailer in every commit you create for ReLink, including merge and squash commits. Leave a blank line before the trailer block and include the line only once.

  `Co-authored-by: Jalaj Maheshwari <95935366+jaaaalebiii@users.noreply.github.com>`

- Credit [Jalaj Maheshwari](https://github.com/jaaaalebiii) as co-author in every pull request description. Preserve the trailer in the final commit message when merging. Do not rewrite earlier commits to add credit.

## Development

ReLink is a classroom research prototype for comparing road repair schedules. Keep synthetic examples clearly labelled. Keep the demo usable offline.

- Start with README.md. The scheduler lives in frontend/src/engine.ts. The Python reference scorer is in backend/api.py.
- Edit the example graphs in backend/fixtures.py. Regenerate the travel-time table with python -m backend.build_data.
- After solver changes, run the Python and frontend tests and python scripts/check_results.py. Test both the two-road order and the two-crew tie.
- After UI changes, build the frontend, refresh the offline HTML and check map controls, playback, the plan table and CSV export.
- Record provenance and explicitly distinguish estimated repair durations from observed measurements in any new case study.
