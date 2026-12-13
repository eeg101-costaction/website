# Conflicts of interest register

**www.eeg101.eu/conflicts-of-interest/** explains who should declare and what,
shows the public register and has the declaration form. Behind it is one Google
Apps Script web app, `scripts/google-apps-script/coi-register.gs`, owned by the
EEG101 admin account. Everything private stays in Google; this repository holds
only the code.

## The COST rules it follows

COST's rules on conflicts of interests apply to every Action through Article 14 of
the Action Grant Agreement:
- the *Rules and Principles for COST Activities* (level A, COST 088/21, v2.0 of
  1 November 2026, Article 5);
- the *Annotated Rules for COST Actions* (level C, COST 094/21, v4.0 of 1 October
  2026, part II, and III.2.7 on breaches).

The page and the form follow them:

| COST rule | Where it is in the register |
| --- | --- |
| Definition: a financial, economic or other personal interest that might compromise, or be perceived to compromise, impartiality and independence (level A 5.1) | Quoted on the page |
| Situations: same procedure as a participant; same research unit (now or soon); close family or personal relationship; professional dependence (now, recently or soon) or competition; close cooperation such as joint publications; standing to benefit; any other reason for bias (level A 5.1) | "What to declare", the interest types and the "Which of these describe it?" options |
| Anyone involved who encounters a conflict must declare it (level A 5.3.1) | Specific declarations; everyone in a role is also asked for a standing declaration |
| Anyone aware of an undeclared conflict must disclose it (level A 5.3.1) | "Report about someone else" |
| The person concerned can disclose their interest and the facts; the Action MC decides whether a conflict exists, and its decision is final (level C II.3.2) | "What happens next"; the Chair or Vice Chair writes to the person; columns MC decision and minutes |
| Confirmed conflict: no part in that MC decision or networking activity; taking part invalidates the decision (level C II.3.3) | "What happens next"; the specific form asks people not to take part until they hear back |
| Found afterwards: the MC assesses the impact and mitigates it, or justifies not doing so (level C II.3.3) | "What happens next" |
| Mentioned in minutes (level A 5.3.3); the MC reports conflicts to the COST Administration (level C 3.7) | Columns MC decision and minutes, Reported to COST Administration |
| Failure to declare, or to disclose, is a gross breach (level C III.2.7) | "What happens next" |
| Confidentiality of evaluations (level A 5.2) | The confirmation box people tick |
| In doubt, consult the Scientific or Administrative Officer (level C II.1) | "What to declare" |

Incompatibilities (level C 4.2: CSO delegates, COST National Coordinators,
Scientific Committee members, COST staff, the Action's proposal evaluators and
its Rapporteur may not be MC or WG members) are checked when people join, not here.
Grant reviews follow the same rules in the grants portal: a reviewer who declares
a conflict cannot score that application, and any scores they gave are cleared.

## How it works

- **Three kinds of entry.**
  - A *standing declaration* lists all of someone's current interests (or "nothing to
    declare"). People send one when they take on a role, at least once a year and
    whenever something changes.
  - A *specific declaration* is about one decision, for example a grant
    application from their own student. It says what they propose: step aside,
    ask for a decision, or ask for advice. It also ticks which of COST's
    situations apply.
  - A *report about someone else* is for a possible conflict that someone has
    not declared. It is handled in confidence; the person concerned is given the
    chance to respond.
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
  declarations, reports, the review columns, and the details of relationships
  with other people: family, dependence, same research unit, cooperation and
  competition. Only their type is shown, because they name someone else.
- **Columns for the Chair and Vice Chair:**
  - Status: New, Under review, Referred to the MC, Resolved, or No conflict found;
  - On public register; Handling agreed; Reviewed by;
  - MC decision and minutes; Reported to COST Administration.

  If it concerns the Chair, the Vice Chair handles it, and the other way round.
  Put both of you in `COI_NOTIFY`.
- **Spam protection:** Cloudflare Turnstile (the same key as the grants form), a
  hidden trap field, a minimum time to fill in the form, and a limit on how many
  declarations can be sent per hour.

The form's options (roles, types of interest, types of conflict, proposed handling) are in
`_data/coi.yml`. They must match `COI_ROLES`, `COI_INTEREST_TYPES`,
`COI_CONFLICT_TYPES` and `COI_HANDLING` in the script, which rejects anything else.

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
