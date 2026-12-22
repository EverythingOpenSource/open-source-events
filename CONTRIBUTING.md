# Contribution guideline

Thank you for helping keep this list up to date! Every event lives in [README.md](README.md), grouped by month.

## Before you start

Please make sure that:

- The event isn't already on the list.
- The event is an Open Source event.
- The event name is spelled correctly.
- You have a link to the event's official website, where others can learn more about it.

## How to add an event

If you haven't contributed on GitHub before, GitHub's guide to [contributing to a project](https://docs.github.com/en/get-started/exploring-projects-on-github/contributing-to-a-project) walks through these steps in more detail.

1. **Fork** this repository, using the **Fork** button at the top of the repository page.
2. **Clone** your fork and create a branch for your change:

   ```bash
   git clone https://github.com/<your-username>/open-source-events.git
   cd open-source-events
   git checkout -b add-<event-name>
   ```

   Replace the placeholders before you run these commands:

   - `<your-username>`: your GitHub username, for example `https://github.com/octocat/open-source-events.git`.
   - `<event-name>`: a short name for your branch, usually the event's name in lowercase with hyphens, for example `git checkout -b add-pycon-us-2027`.

3. **Edit `README.md`.** Add the event under the right month, in date order (see the rules below).
4. **Commit and push** your change:

   ```bash
   git add README.md
   git commit -m "Add <Event name> to <Month> events"
   git push origin add-<event-name>
   ```

   Replace `<Event name>` and `<Month>` in the commit message, for example `"Add PyCon US 2027 to May events"`. In the push command, `<event-name>` is the same as in step 2.

5. **Open a pull request** from your branch to `main`. The pull request template has a short checklist. Please go through it before you submit.

You can also make small changes without cloning: open `README.md` on GitHub, click the pencil icon, and GitHub will create the fork and branch for you.

## Event format

Copy this example and replace the details:

```markdown
- [Event name 2027](https://event-site.org/)
    > Date: 4th - 5th September, 2027 || Mode: In-person || Location: Venue, City, Country.
```

- **Name:** the event's official name, including the year.
- **Link:** the event's official website, not a social media post or a ticketing page.
- **Date:** the day with its ending (`1st`, `2nd`, `3rd`, `4th`), the month and the year. Use a spaced dash for a range: `4th - 5th September, 2027`. For a single day, write `4th September, 2027`.
- **Mode:** one of these values:

  | Mode | Use it when |
  |---|---|
  | `In-person` | The event happens only at a venue. |
  | `Online` | The event happens only online. |
  | `Hybrid` | People can attend at the venue or online. |
  | `Pending` | The organisers haven't said yet. |

- **Location:** the venue (when it's known), the city and the country, ending with a full stop: `Venue, City, Country.`
  - If only the city is known, write `City, Country.`
  - If nothing has been announced, write `Pending.`
  - For an online-only event, write `Online.`

## Keeping the list consistent

- Put each event under the month it starts in.
- Keep the events in each month in date order. When two events start on the same day, put the shorter one first.
- Indent the details line with four spaces and start it with `>`, so it shows as a quote under the event.
- Leave a blank line between events.
- Update an event when its details are announced, for example when a `Pending` mode or location becomes known.

Thank you! If you think anything in this guide could be better, please open an issue or contact us at everythingopensource@gmail.com.
