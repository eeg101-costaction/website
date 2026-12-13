# Conflicts of interest register

**www.eeg101.eu/conflicts-of-interest/** explains who should declare and what,
shows the public register and has the declaration form. Behind it is one Google
Apps Script web app, `scripts/google-apps-script/coi-register.gs`, owned by the
EEG101 admin account. Everything private stays in Google; this repository holds
only the code.

## How it works

- **Two kinds of declaration.**
  - A *standing declaration* lists all of someone's current interests (or "nothing to
    declare"). People send one when they take on a role, at least once a year and
    whenever something changes.
  - A *specific declaration* is about one decision, for example a grant
    application from their own student. It says what they propose: step aside,
    take part if agreed, or ask for advice.
- **Each declaration** becomes a row in the **Declarations** tab of the private
  *EEG101 Conflicts of Interest Register* spreadsheet, with a reference such as
  `EEG101-COI-0001`. The declarant gets a copy by email. The addresses in the
  `COI_NOTIFY` script property get an email for each one, with a link to the sheet.
- **The public register** shows, for each person, their latest standing
  declaration, but only if:
  1. they ticked "Publish on the public register"; and
  2. the Chair or Vice Chair has ticked **On public register** on that row.

  A newer declaration shows once it is ticked; until then the previous ticked one
  stays up. A newer declaration *without* the publish box removes the person
  straight away. The register updates within five minutes.
- **Never published:** email addresses, "how it relates to EEG101", specific
  declarations, the review columns, and the details of a close personal or
  professional relationship (only its type is shown, because it names someone
  else).
- **Columns for the Chair and Vice Chair:** Status (New / Reviewed / Closed),
  On public register, Handling agreed, Reviewed by. Use them to record what was
  agreed, especially for specific declarations, and reply to the declarant by
  email.
- **Spam protection:** Cloudflare Turnstile (the same key as the grants form), a
  hidden trap field, a minimum time to fill in the form, and a limit on how many
  declarations can be sent per hour.

The form's options (roles, types of interest, proposed handling) are in
`_data/coi.yml`. They must match `COI_ROLES`, `COI_INTEREST_TYPES` and
`COI_HANDLING` in the script, which rejects anything else.

## Setting it up (once)

1. Signed in as the EEG101 admin account (use a private window if you have
   several Google accounts), go to **script.google.com → New project**. Name it
   *EEG101 COI register*.
2. Replace the contents of `Code.gs` with `scripts/google-apps-script/coi-register.gs`
   and save.
3. Choose **setUpCoiRegister** in the function list and press **Run**. Allow the
   permissions it asks for. It creates the spreadsheet in the account's Drive;
   the log shows its link. Share the spreadsheet only with the Chair and Vice Chair.
4. **Project Settings → Script properties**, add:
   - `COI_NOTIFY`: the addresses to tell about new declarations, separated by commas;
   - `TURNSTILE_SECRET`: the same Turnstile secret key as in the grants script.
5. **Deploy → New deployment → Web app**: Execute as *Me*, Who has access
   *Anyone*. Copy the `/exec` URL.
6. Paste it into `coi_register_endpoint` in `_data/site.yml`. Until then the page
   says the form opens soon.
7. In Cloudflare Turnstile, check that `www.eeg101.eu` is among the widget's hostnames.
   It already is if the grants form works.

To change the code later: paste the new version, then **Deploy → Manage
deployments → pencil → Version: New version → Deploy**. The URL stays the same.

## Tests

`node scripts/google-apps-script/coi-test/run.cjs` runs the script against
in-memory fakes of the Google services. It checks saving, the emails, what is
and is not published, validation, the robot check and the hourly limit.

## Records

Declarations are kept until 12 months after the end of the Action, unless there
is a documented reason to keep them longer (see the privacy notice). To correct
or delete one, edit or delete its row. To take someone off the register at once,
untick **On public register**.
