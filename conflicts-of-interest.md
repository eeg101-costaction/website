---
layout: page
title: "Conflicts of interest"
subtitle: "Declare any interests that could affect your work in EEG101"
description: "The EEG101 conflicts of interest register: who should declare, what to declare, how declarations are handled, and the form to submit one."
permalink: /conflicts-of-interest/
---
{%- comment -%}
  The form posts to the COI register Apps Script
  (scripts/google-apps-script/coi-register.gs), which also serves the public
  register as JSON. Options come from _data/coi.yml. See docs/coi-register.md.
{%- endcomment -%}
{%- assign endpoint = site.data.site.coi_register_endpoint -%}
{%- assign captcha = site.data.site.grants_turnstile_site_key -%}

EEG101 makes decisions about grants, events, appointments, publications and how COST funds are spent. To keep those decisions fair and open, everyone involved in EEG101's activities declares any interests that could affect, or could be seen to affect, their judgement. This register follows the COST rules on conflicts of interests, which apply to every COST Action through its Grant Agreement.

COST defines a conflict of interests as a situation where "any person involved in the conduct of a COST activity or susceptible to influence it has, directly or indirectly, a financial, economic, or other personal interest, which might compromise or be perceived to compromise their impartiality and independence".

Declaring an interest is not an accusation, and most interests need no action at all. It means the right people know, so that decisions can be made openly.

<div class="row g-4 coi-intro">
<div class="col-12 col-lg-6" markdown="1">

## Who should declare

Under the COST rules, anyone involved in an EEG101 activity who has a conflict must declare it. We ask these people to send a standing declaration as well:

- The Action Chair, Vice Chair and Grant Holder Scientific Representative
- The Grant Awarding and Science Communication Coordinators, and other leads
- Working Group leaders and co-leaders, and the Core Group
- Management Committee members, substitutes and observers
- Grant evaluation committee members and grant reviewers
- Event and Training School organisers
- Grant Holder institution staff who manage EEG101 funds

## When

- When you take on a role in EEG101
- At least once a year, and whenever something changes
- As soon as you become aware of a conflict with a specific decision or activity, and before you take part in it

## If someone else has a conflict

The COST rules say that if someone does not declare a conflict, anyone who knows about it must disclose it. You can report it with the form below. Reports are handled in confidence. The person concerned is given the chance to respond before anything is decided.

</div>
<div class="col-12 col-lg-6" markdown="1">

## What to declare

**Financial and professional interests**, such as:

- working for, or advising, a company that makes EEG hardware, software or services
- paid consultancy, advisory board membership or paid speaking
- shares or other financial interests in such a company
- research funding, equipment or in-kind support from a company
- patents, licences or royalties related to EEG
- leadership or editorial roles in other organisations, journals or projects that overlap with EEG101

**Relationships with someone affected by a decision**, as listed in the COST rules:

- you are taking part in the same procedure, for example you applied to the same grant call you are reviewing
- you work, or will work, in the same research unit
- a close family or personal relationship: relative, spouse, partner or close friend
- professional dependence, now, recently or soon: for example supervisor, student or line manager
- professional competition
- close cooperation, for example joint publications

**Anything else** that means you could benefit directly or indirectly, or could not be impartial.

If in doubt, declare it. You can also ask the Chair or Vice Chair, or EEG101's COST Scientific Officer, for advice.

</div>
</div>

## What happens next

The Chair or Vice Chair reads each declaration, and handles anything that concerns the other. If a conflict with a specific decision is clear, the person steps aside and this is recorded. If whether a conflict exists needs deciding, the Management Committee decides, as the COST rules require. The person concerned can explain their interest first, but takes no part in that discussion, and the Management Committee's decision is final.

A person with a confirmed conflict takes no part in that decision or activity. Any scores or recommendations they have already given are set aside. If a conflict comes to light after a decision, the Management Committee assesses its impact and takes steps to put it right, or records why none are needed. Conflicts are recorded in the meeting minutes and reported to the COST Administration. Under the COST rules, failing to declare a conflict is a gross breach of the rules for COST Actions, and taking part in a decision despite a confirmed conflict makes that decision invalid.

Standing declarations can be shown on the public register below, if you choose. Declarations about a specific decision, and reports, are never published. Concerns about conduct more generally are covered by our [Code of Conduct]({{ '/code-of-conduct/' | relative_url }}).

<p class="coi-sources">Sources: COST <a href="https://www.cost.eu/funding/documents-guidelines/" target="_blank" rel="noopener">Rules and Principles for COST Activities</a> (level A, COST 088/21, version 2.0, Article 5) and <a href="https://cost.eu/Annotated_Rules_for_COST_Actions_C" target="_blank" rel="noopener">Annotated Rules for COST Actions</a> (level C, COST 094/21, version 4.0, part II and III.2.7).</p>

{::nomarkdown}
<h2 id="register">The public register</h2>
{% if endpoint and endpoint != "" %}
<p>Standing declarations from people who chose to publish them, after a check by the Chair or Vice Chair. Each person's latest declaration is shown.</p>
<div id="coiRegister" class="coi-register" data-endpoint="{{ endpoint }}" aria-live="polite">
  <p class="coi-register__empty">Loading the register…</p>
</div>
{% else %}
<p>The register opens soon.</p>
{% endif %}

<h2 id="declare">Submit a declaration</h2>
{% if endpoint and endpoint != "" %}
<form id="coiForm" class="cf-sign coi-form" data-endpoint="{{ endpoint }}" novalidate>
  <div class="coi-trap" aria-hidden="true"><label>Website <input name="website" tabindex="-1" autocomplete="off"></label></div>

  <div class="cf-form-grid">
    <div class="cf-field">
      <label for="coi-first">First name <span class="cf-required" aria-hidden="true">*</span></label>
      <input id="coi-first" name="first_name" class="cf-input cf-data" required autocomplete="given-name">
    </div>
    <div class="cf-field">
      <label for="coi-last">Last name <span class="cf-required" aria-hidden="true">*</span></label>
      <input id="coi-last" name="last_name" class="cf-input cf-data" required autocomplete="family-name">
    </div>
    <div class="cf-field">
      <label for="coi-email">Email <span class="cf-required" aria-hidden="true">*</span></label>
      <input id="coi-email" name="email" type="email" class="cf-input cf-data" required autocomplete="email" aria-describedby="coi-email-help">
      <p class="cf-field__help" id="coi-email-help">For a copy of your declaration and any follow-up. Never published.</p>
    </div>
    <div class="cf-field">
      <label for="coi-inst">Institution <span class="cf-required" aria-hidden="true">*</span></label>
      <input id="coi-inst" name="institution" class="cf-input cf-data" required autocomplete="organization">
    </div>

    <fieldset class="cf-field cf-field--wide coi-fieldset">
      <legend>Your EEG101 roles <span class="cf-required" aria-hidden="true">*</span></legend>
      <div class="coi-choices">
        {% for role in site.data.coi.roles %}
        <label class="cf-consent"><input type="checkbox" name="roles" value="{{ role }}"><span>{{ role }}</span></label>
        {% endfor %}
      </div>
      <div class="coi-sub" id="coiRoleOther" hidden>
        <label for="coi-role-other" class="coi-label">Your other role <span class="cf-required" aria-hidden="true">*</span></label>
        <input id="coi-role-other" name="role_other" class="cf-input cf-data">
      </div>
    </fieldset>

    <fieldset class="cf-field cf-field--wide coi-fieldset">
      <legend>What kind of declaration is this? <span class="cf-required" aria-hidden="true">*</span></legend>
      <label class="cf-consent"><input type="radio" name="kind" value="standing" required><span><strong>Standing declaration</strong>: all your current interests that relate to EEG101 (when you take on a role, once a year, or when something changes)</span></label>
      <label class="cf-consent"><input type="radio" name="kind" value="specific" required><span><strong>Specific decision or activity</strong>: a conflict about one decision, for example a grant application, an appointment or a speaker invitation</span></label>
      <label class="cf-consent"><input type="radio" name="kind" value="report" required><span><strong>Report about someone else</strong>: a possible conflict that someone else has not declared. Handled in confidence</span></label>
    </fieldset>
  </div>

  <div id="coiStanding" class="coi-section" hidden>
    <h3>Your interests</h3>
    <label class="cf-consent coi-nothing"><input type="checkbox" name="nothing" id="coiNothing"><span>I have nothing to declare</span></label>
    <div id="coiInterests"></div>
    <button type="button" class="btn btn-outline-primary btn-sm" id="coiAdd">Add another interest</button>
    <div class="coi-publish">
      <label class="cf-consent"><input type="checkbox" name="publish" id="coiPublish"><span>Publish this declaration on the public register: my name, institution, EEG101 roles and the interests above (or that I have nothing to declare). Email addresses are never shown, and for relationships with other people only the type is shown.</span></label>
      <p class="cf-field__help">People in leadership roles are encouraged to publish. You can withdraw it at any time by sending a new declaration without this box ticked.</p>
    </div>
  </div>

  <div id="coiSpecific" class="coi-section" hidden>
    <h3 id="coiSpecificTitle">The decision or activity</h3>
    <div class="cf-form-grid">
      <div class="cf-field cf-field--wide" id="coiPersonWrap" hidden>
        <label for="coi-person">Who does the possible conflict involve? <span class="cf-required" aria-hidden="true">*</span></label>
        <input id="coi-person" name="person" class="cf-input cf-data" maxlength="200">
      </div>
      <div class="cf-field cf-field--wide">
        <label for="coi-decision">What decision or activity is it about? <span class="cf-required" aria-hidden="true">*</span></label>
        <textarea id="coi-decision" name="decision" class="cf-input cf-data" rows="2" maxlength="1500" placeholder="For example: reviewing applications in the 2027 STSM call"></textarea>
      </div>
      <fieldset class="cf-field cf-field--wide coi-fieldset">
        <legend>Which of these describe it? <span class="cf-required" aria-hidden="true" id="coiTypesRequired">*</span><span class="cf-optional" id="coiTypesOptional" hidden>optional</span></legend>
        <p class="cf-field__help" id="coiTypesHint" hidden>Read "I" as the person concerned.</p>
        {% for t in site.data.coi.conflict_types %}
        <label class="cf-consent"><input type="checkbox" name="conflict_types" value="{{ t }}"><span>{{ t }}</span></label>
        {% endfor %}
      </fieldset>
      <div class="cf-field cf-field--wide">
        <label for="coi-conflict" id="coiConflictLabel">What is the conflict? <span class="cf-required" aria-hidden="true">*</span></label>
        <textarea id="coi-conflict" name="conflict" class="cf-input cf-data" rows="3" maxlength="1500" placeholder="For example: one applicant is my PhD student"></textarea>
        <p class="cf-field__help">Held privately by the Chair and Vice Chair. Never published.</p>
      </div>
      <fieldset class="cf-field cf-field--wide coi-fieldset" id="coiHandling">
        <legend>What do you propose? <span class="cf-required" aria-hidden="true">*</span></legend>
        {% for option in site.data.coi.handling %}
        <label class="cf-consent"><input type="radio" name="handling" value="{{ option }}"><span>{{ option }}</span></label>
        {% endfor %}
        <p class="cf-field__help">Until you hear back, please do not take part in the decision or activity.</p>
      </fieldset>
    </div>
  </div>

  <div class="coi-confirm">
    <label class="cf-consent" id="coiAccurate"><input type="checkbox" name="accurate" required><span data-declare>This declaration is complete and accurate to the best of my knowledge. I will declare any new conflict as soon as I become aware of it, and take no part in an EEG101 decision or activity where I may have a conflict until it has been handled. I will keep confidential anything I learn in an EEG101 evaluation or decision.</span><span data-report hidden>I am making this report in good faith, and it is accurate to the best of my knowledge. I will keep it confidential.</span></label>
    <label class="cf-consent"><input type="checkbox" name="privacy" required><span>I consent to EEG101 keeping these details to manage conflicts of interest, as described in the <a href="{{ '/privacy/' | relative_url }}#conflicts-of-interest">privacy notice</a>.</span></label>
  </div>

  {% if captcha and captcha != "" %}<div id="coiCaptcha" class="coi-captcha" data-sitekey="{{ captcha }}"></div>{% endif %}

  <div class="cf-form-actions coi-actions">
    <button type="submit" class="btn btn-gold btn-lg" id="coiSubmit">Submit declaration</button>
    <p class="cf-form-status" id="coiStatus" role="alert"></p>
  </div>
</form>

<template id="coiInterestTemplate">
  <div class="coi-interest">
    <div class="coi-interest__head">
      <h4 class="coi-interest__title">Interest</h4>
      <button type="button" class="coi-interest__remove">Remove</button>
    </div>
    <div class="cf-form-grid">
      <div class="cf-field cf-field--wide">
        <label>Type of interest <span class="cf-required" aria-hidden="true">*</span></label>
        <select data-k="type" class="cf-input cf-data">
          <option value="">Choose a type</option>
          {% for t in site.data.coi.interest_types %}<option>{{ t }}</option>{% endfor %}
        </select>
      </div>
      <div class="cf-field cf-field--wide">
        <label>Organisation, or the person concerned <span class="cf-required" aria-hidden="true">*</span></label>
        <input data-k="organisation" class="cf-input cf-data" maxlength="200">
      </div>
      <div class="cf-field cf-field--wide">
        <label>Description <span class="cf-required" aria-hidden="true">*</span></label>
        <textarea data-k="description" class="cf-input cf-data" rows="2" maxlength="1500" placeholder="For example: member of the scientific advisory board"></textarea>
      </div>
      <div class="cf-field cf-field--wide">
        <label>How could it relate to EEG101? <span class="cf-optional">optional</span></label>
        <textarea data-k="relevance" class="cf-input cf-data" rows="2" maxlength="1500"></textarea>
        <p class="cf-field__help">Held privately. Not shown on the register.</p>
      </div>
      <div class="cf-field">
        <label>Paid or unpaid <span class="cf-optional">optional</span></label>
        <select data-k="paid" class="cf-input cf-data"><option value="">Prefer not to say</option><option value="yes">Paid</option><option value="no">Unpaid</option></select>
      </div>
      <div class="cf-field">
        <label>When <span class="cf-optional">optional</span></label>
        <input data-k="period" class="cf-input cf-data" maxlength="200" placeholder="For example: 2024 to present">
      </div>
    </div>
  </div>
</template>
{% else %}
<p>The declaration form opens soon. Until then, please email declarations to <a href="mailto:{{ site.data.site.email }}">{{ site.data.site.email }}</a>.</p>
{% endif %}

{% if endpoint and endpoint != "" %}
{% if captcha and captcha != "" %}<script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" async defer></script>{% endif %}
<script src="{{ '/assets/js/coi-register.js' | relative_url }}" defer></script>
{% endif %}
{:/nomarkdown}
