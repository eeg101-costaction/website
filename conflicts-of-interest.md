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

EEG101 makes decisions about grants, events, appointments, publications and how COST funds are spent. To keep those decisions fair and open, we ask the people who make or influence them to declare any interests that could affect, or could be seen to affect, their judgement.

Declaring an interest is not an accusation, and most interests need no action at all. It simply means the right people know, so that decisions can be made openly.

<div class="row g-4 coi-intro">
<div class="col-12 col-lg-6" markdown="1">

## Who should declare

- The Action Chair, Vice Chair and Core Group
- Working Group leaders and vice-leaders
- Management Committee members and substitutes
- Grant reviewers and grants committee members, for each call
- Event organisers who choose speakers or spend Action funds

Any other member is welcome to declare too.

## When

- When you take on a role in EEG101
- At least once a year, and whenever something changes
- Before a specific decision or activity where you have a conflict, for example a grant application from your own student

</div>
<div class="col-12 col-lg-6" markdown="1">

## What to declare

- Working for, or advising, a company that makes EEG hardware, software or services
- Paid consultancy, advisory board membership or paid speaking
- Shares or other financial interests in such a company
- Research funding, equipment or in-kind support from a company
- Patents, licences or royalties related to EEG
- Leadership or editorial roles in other organisations, journals or projects that overlap with EEG101
- A close personal or professional relationship with someone affected by a decision: a partner or family member, your own student or supervisor, or a current close collaborator

If a reasonable person might think it could affect your judgement, declare it.

</div>
</div>

## What happens next

The Chair or Vice Chair reads each declaration. For a specific decision, they agree with you how it is handled: usually you step aside from that decision, or you take part with the interest noted. Standing declarations can be shown on the public register below if you choose; declarations about a specific decision are never published. If you have a concern about someone's undeclared conflict, contact the [Action Chair or Vice Chair]({{ '/coordination/' | relative_url }}) in confidence, as set out in our [Code of Conduct]({{ '/code-of-conduct/' | relative_url }}).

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
    </fieldset>
  </div>

  <div id="coiStanding" class="coi-section" hidden>
    <h3>Your interests</h3>
    <label class="cf-consent coi-nothing"><input type="checkbox" name="nothing" id="coiNothing"><span>I have nothing to declare</span></label>
    <div id="coiInterests"></div>
    <button type="button" class="btn btn-outline-primary btn-sm" id="coiAdd">Add another interest</button>
    <div class="coi-publish">
      <label class="cf-consent"><input type="checkbox" name="publish" id="coiPublish"><span>Publish this declaration on the public register: my name, institution, EEG101 roles and the interests above (or that I have nothing to declare). Email addresses are never shown, and for a relationship only its type is shown.</span></label>
      <p class="cf-field__help">People in leadership roles are encouraged to publish. You can withdraw it at any time by sending a new declaration without this box ticked.</p>
    </div>
  </div>

  <div id="coiSpecific" class="coi-section" hidden>
    <h3>The decision or activity</h3>
    <div class="cf-form-grid">
      <div class="cf-field cf-field--wide">
        <label for="coi-decision">What decision or activity is it about? <span class="cf-required" aria-hidden="true">*</span></label>
        <textarea id="coi-decision" name="decision" class="cf-input cf-data" rows="2" maxlength="1500" placeholder="For example: reviewing applications in the 2027 STSM call"></textarea>
      </div>
      <div class="cf-field cf-field--wide">
        <label for="coi-conflict">What is the conflict? <span class="cf-required" aria-hidden="true">*</span></label>
        <textarea id="coi-conflict" name="conflict" class="cf-input cf-data" rows="3" maxlength="1500" placeholder="For example: one applicant is my PhD student"></textarea>
        <p class="cf-field__help">Held privately by the Chair and Vice Chair. Never published.</p>
      </div>
      <fieldset class="cf-field cf-field--wide coi-fieldset">
        <legend>What do you propose? <span class="cf-required" aria-hidden="true">*</span></legend>
        {% for option in site.data.coi.handling %}
        <label class="cf-consent"><input type="radio" name="handling" value="{{ option }}"><span>{{ option }}</span></label>
        {% endfor %}
      </fieldset>
    </div>
  </div>

  <div class="coi-confirm">
    <label class="cf-consent"><input type="checkbox" name="accurate" required><span>This declaration is complete and accurate to the best of my knowledge, and I will update it if anything changes.</span></label>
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
