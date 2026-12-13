/*
 * The conflicts of interest page (/conflicts-of-interest/): shows the public
 * register and sends declarations to the COI register Apps Script
 * (scripts/google-apps-script/coi-register.gs). See docs/coi-register.md.
 */
(function () {
  'use strict';

  // ------------------------------------------------------------ the register
  var register = document.getElementById('coiRegister');
  if (register) {
    fetch(register.dataset.endpoint, { credentials: 'omit' })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (!data || !data.ok) throw new Error('unavailable');
        showRegister(data.entries || []);
      })
      .catch(function () {
        register.innerHTML = '';
        register.appendChild(el('p', 'coi-register__empty', 'The register could not be loaded just now. Please try again later.'));
      });
  }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function formatDate(iso) {
    var d = new Date(iso + 'T12:00:00Z');
    return isNaN(d) ? iso : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  }

  function showRegister(entries) {
    register.innerHTML = '';
    if (!entries.length) {
      register.appendChild(el('p', 'coi-register__empty', 'No declarations have been published yet.'));
      return;
    }
    entries.forEach(function (e) {
      var card = el('article', 'coi-entry');
      card.appendChild(el('h3', 'coi-entry__name', e.name));
      card.appendChild(el('p', 'coi-entry__meta', [e.institution, e.roles].filter(Boolean).join(' · ')));
      if (e.nothing_to_declare || !(e.interests || []).length) {
        card.appendChild(el('p', 'coi-entry__none', 'Nothing to declare'));
      } else {
        var list = el('ul', 'coi-entry__interests');
        e.interests.forEach(function (x) {
          var item = el('li');
          item.appendChild(el('strong', null, x.type));
          var detail = [x.organisation, x.description].filter(Boolean).join(': ');
          var extra = [x.paid, x.period].filter(Boolean).join(', ');
          item.appendChild(document.createTextNode(' ' + detail + (extra ? ' (' + extra + ')' : '')));
          list.appendChild(item);
        });
        card.appendChild(list);
      }
      card.appendChild(el('p', 'coi-entry__date', 'Declared ' + formatDate(e.declared)));
      register.appendChild(card);
    });
  }

  // ------------------------------------------------------------ the form
  var form = document.getElementById('coiForm');
  if (!form) return;
  var started = Date.now();
  var status = document.getElementById('coiStatus');
  var submit = document.getElementById('coiSubmit');
  var interests = document.getElementById('coiInterests');
  var template = document.getElementById('coiInterestTemplate');
  var nothing = document.getElementById('coiNothing');
  var standing = document.getElementById('coiStanding');
  var specific = document.getElementById('coiSpecific');
  var addButton = document.getElementById('coiAdd');
  var roleOther = document.getElementById('coiRoleOther');

  function say(text, kind) {
    status.textContent = text;
    status.className = 'cf-form-status' + (kind ? ' cf-form-status--' + kind : '');
  }

  function addInterest() {
    var node = template.content.firstElementChild.cloneNode(true);
    var n = interests.children.length + 1;
    node.querySelectorAll('[data-k]').forEach(function (field) {
      field.id = 'coi-i' + n + '-' + field.dataset.k + '-' + started;
      var label = field.closest('.cf-field').querySelector('label');
      if (label) label.htmlFor = field.id;
    });
    node.querySelector('.coi-interest__remove').addEventListener('click', function () {
      node.remove();
      if (!interests.children.length && !nothing.checked) addInterest();
      renumber();
    });
    interests.appendChild(node);
    renumber();
  }

  function renumber() {
    var items = interests.querySelectorAll('.coi-interest');
    items.forEach(function (item, i) {
      item.querySelector('.coi-interest__title').textContent = 'Interest ' + (i + 1);
      item.querySelector('.coi-interest__remove').hidden = items.length < 2;
    });
  }

  function kind() {
    var checked = form.querySelector('input[name="kind"]:checked');
    return checked ? checked.value : '';
  }

  function update() {
    var k = kind();
    standing.hidden = k !== 'standing';
    specific.hidden = k !== 'specific' && k !== 'report';
    // The same section serves a declaration about a decision and a report about someone else.
    document.getElementById('coiSpecificTitle').textContent = k === 'report' ? 'The possible conflict' : 'The decision or activity';
    document.getElementById('coiPersonWrap').hidden = k !== 'report';
    document.getElementById('coiHandling').hidden = k !== 'specific';
    document.getElementById('coiTypesRequired').hidden = k === 'report';
    document.getElementById('coiTypesOptional').hidden = k !== 'report';
    document.getElementById('coiTypesHint').hidden = k !== 'report';
    var conflictLabel = document.getElementById('coiConflictLabel');
    conflictLabel.firstChild.textContent = k === 'report' ? 'What do you know? ' : 'What is the conflict? ';
    document.getElementById('coi-conflict').placeholder = k === 'report' ? 'What you know, and how you know it' : 'For example: one applicant is my PhD student';
    document.querySelector('#coiAccurate [data-declare]').hidden = k === 'report';
    document.querySelector('#coiAccurate [data-report]').hidden = k !== 'report';
    interests.hidden = addButton.hidden = nothing.checked;
    if (!nothing.checked && !interests.children.length) addInterest();
    roleOther.hidden = !form.querySelector('input[name="roles"][value="Other"]').checked;
  }

  addButton.addEventListener('click', addInterest);
  form.addEventListener('change', update);
  update();

  // Cloudflare Turnstile, when the page has a site key.
  var captchaBox = document.getElementById('coiCaptcha'), widget = null;
  function renderCaptcha() {
    if (!captchaBox) return;
    if (!window.turnstile) { setTimeout(renderCaptcha, 300); return; }
    widget = window.turnstile.render(captchaBox, { sitekey: captchaBox.dataset.sitekey });
  }
  renderCaptcha();

  // Checks what the browser cannot, and returns the first problem.
  function problems() {
    var bad = [];
    function need(field, ok) { if (!ok) { bad.push(field); field.classList.add('coi-invalid'); } else field.classList.remove('coi-invalid'); }
    form.querySelectorAll('[required]:not([type="radio"]):not([type="checkbox"])').forEach(function (f) { need(f, f.checkValidity()); });
    var roles = form.querySelectorAll('input[name="roles"]:checked');
    need(form.querySelector('input[name="roles"]').closest('fieldset'), roles.length > 0);
    if (!roleOther.hidden) need(document.getElementById('coi-role-other'), !!document.getElementById('coi-role-other').value.trim());
    need(form.querySelector('input[name="kind"]').closest('fieldset'), !!kind());
    if (kind() === 'standing' && !nothing.checked) {
      interests.querySelectorAll('[data-k="type"], [data-k="organisation"], [data-k="description"]').forEach(function (f) { need(f, !!f.value.trim()); });
    }
    if (kind() === 'specific' || kind() === 'report') {
      need(document.getElementById('coi-decision'), !!document.getElementById('coi-decision').value.trim());
      need(document.getElementById('coi-conflict'), !!document.getElementById('coi-conflict').value.trim());
    }
    if (kind() === 'report') need(document.getElementById('coi-person'), !!document.getElementById('coi-person').value.trim());
    if (kind() === 'specific') {
      need(form.querySelector('input[name="conflict_types"]').closest('fieldset'), !!form.querySelector('input[name="conflict_types"]:checked'));
      need(form.querySelector('input[name="handling"]').closest('fieldset'), !!form.querySelector('input[name="handling"]:checked'));
    }
    form.querySelectorAll('.coi-confirm input').forEach(function (f) { need(f.closest('label'), f.checked); });
    return bad;
  }

  function gather() {
    var v = function (name) { var f = form.elements[name]; return f ? String(f.value || '').trim() : ''; };
    var payload = {
      website: v('website'), started: started,
      first_name: v('first_name'), last_name: v('last_name'), email: v('email'), institution: v('institution'),
      roles: Array.prototype.map.call(form.querySelectorAll('input[name="roles"]:checked'), function (b) { return b.value; }),
      role_other: v('role_other'), kind: kind(),
      nothing: kind() === 'standing' && nothing.checked,
      publish: kind() === 'standing' && document.getElementById('coiPublish').checked,
      interests: [],
      person: kind() === 'report' ? v('person') : '',
      decision: kind() !== 'standing' ? v('decision') : '',
      conflict_types: kind() !== 'standing' ? Array.prototype.map.call(form.querySelectorAll('input[name="conflict_types"]:checked'), function (b) { return b.value; }) : [],
      conflict: kind() !== 'standing' ? v('conflict') : '',
      handling: kind() === 'specific' ? ((form.querySelector('input[name="handling"]:checked') || {}).value || '') : '',
      accurate: form.elements.accurate.checked, privacy: form.elements.privacy.checked,
      captcha: widget !== null && window.turnstile ? window.turnstile.getResponse(widget) || '' : ''
    };
    if (kind() === 'standing' && !nothing.checked) {
      interests.querySelectorAll('.coi-interest').forEach(function (item) {
        var x = {};
        item.querySelectorAll('[data-k]').forEach(function (f) { x[f.dataset.k] = String(f.value || '').trim(); });
        payload.interests.push(x);
      });
    }
    return payload;
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    form.classList.add('cf-form--validated');
    var bad = problems();
    if (bad.length) {
      say('Please complete the highlighted fields.', 'error');
      bad[0].scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    var payload = gather();
    if (widget !== null && !payload.captcha) { say('Please wait a moment for the robot check below to finish, then submit again.', 'error'); return; }
    submit.disabled = true;
    say('Sending your declaration…', 'info');
    // text/plain keeps this a simple request, which Apps Script accepts from another site.
    fetch(form.dataset.endpoint, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload) })
      .then(function (r) { return r.json(); })
      .then(function (result) {
        if (!result || !result.ok) throw new Error(result && result.error || 'The declaration could not be sent.');
        var done = el('div', 'coi-done');
        done.setAttribute('tabindex', '-1');
        done.appendChild(el('h3', null, payload.kind === 'report' ? 'Report received' : 'Declaration received'));
        done.appendChild(el('p', null, result.message || 'Thank you. Your declaration has been recorded.'));
        if (result.reference) done.appendChild(el('p', 'coi-done__ref', 'Reference: ' + result.reference + '. A copy has been emailed to you.'));
        form.replaceWith(done);
        done.focus();
      })
      .catch(function (error) {
        say(error.message + ' If this keeps happening, please email eeg101costaction@gmail.com.', 'error');
        submit.disabled = false;
        if (widget !== null && window.turnstile) window.turnstile.reset(widget);
      });
  });
})();
