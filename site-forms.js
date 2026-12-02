/* One submission handler for every Mavocado enquiry form. */
(() => {
 'use strict';
 const recipient = 'hello@mavocado.design';
 const endpoint = 'https://formsubmit.co/ajax/' + recipient;
 const pending = new WeakSet();
 document.querySelectorAll('.footer-eyebrow').forEach(el => {
  if (el.textContent.trim().toLowerCase() === 'quick links') el.textContent = 'QUICK LINKS';
 });
 function statusFor(form) {
  let status = form.querySelector('.form-status,[role="status"]');
  if (!status) {
   status = document.createElement('p'); status.className = 'form-status';
   form.appendChild(status);
  }
  status.setAttribute('role','status'); status.setAttribute('aria-live','polite');
  status.tabIndex = -1;
  return status;
 }
 document.addEventListener('submit', async event => {
  const form = event.target;
  if (!(form instanceof HTMLFormElement) || !form.action.startsWith('https://formsubmit.co/')) return;
  // Prevent the older page-specific handlers from sending a second request.
  event.preventDefault(); event.stopImmediatePropagation();
  if (pending.has(form) || !form.reportValidity()) return;
  const status = statusFor(form);
  const button = event.submitter || form.querySelector('button[type="submit"],input[type="submit"]');
  const payload = new FormData(form);
  if (String(payload.get('_honey') || '').trim()) return;
  const audit = form.dataset.directForm === 'audit' || Boolean(form.querySelector('[name="review"]'));
  const ebook = form.matches('.ebook-form,.ebook-signup');
  const kind = audit ? 'Free UX Audit Request' : ebook ? 'eBook Request' : 'Project Enquiry';
  payload.set('_subject', 'Mavocado Design — ' + kind);
  payload.set('_template', 'table');
  payload.set('_captcha', 'false');
  payload.set('_url', location.href);
  payload.set('request_type', kind);
  payload.set('page_url', location.href);
  const service = form.querySelector('select[name="service"]');
  if (service) payload.set('service', service.selectedOptions[0]?.textContent || service.value);
  pending.add(form);
  if (button) button.disabled = true;
  form.setAttribute('aria-busy','true');
  status.dataset.state = 'sending'; status.textContent = 'Sending your request…';
  form.querySelectorAll('.enquiry-error').forEach(el => el.hidden = true);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  try {
   const response = await fetch(endpoint, {method:'POST', body:JSON.stringify(Object.fromEntries(payload)), headers:{'Content-Type':'application/json',Accept:'application/json'}, signal:controller.signal});
   const result = await response.json();
   if (!response.ok || (result.success !== true && result.success !== 'true')) {
    throw new Error(result.message || 'The submission service could not accept your request.');
   }
   status.dataset.state = 'success';
   document.dispatchEvent(new CustomEvent('mavocado:form-success',{detail:{kind:ebook ? 'ebook' : audit ? 'audit' : 'project'}}));
   status.textContent = 'Thank you. Your request has been submitted. We’ll reply to the email address you provided.';
   form.reset();
   if (ebook) form.querySelectorAll('.ebook-download').forEach(el => el.hidden = false);
   const panel = form.closest('.contact-form-panel');
   const success = panel?.querySelector('.enquiry-success');
   if (form.hasAttribute('data-contact-form') && success) {
    form.hidden = true;
    const intro = panel.querySelector('.enquiry-intro');
    if (intro) intro.hidden = true;
    const copy = success.querySelector('p');
    if (copy) copy.textContent = 'Thank you. Your enquiry has been submitted. We’ll review the details and reply to the email address you provided.';
    success.hidden = false; success.focus();
   } else status.focus({preventScroll:true});
  } catch (error) {
   status.dataset.state = 'error';
   status.textContent = error.name === 'AbortError'
    ? 'We couldn’t confirm your submission in time. Your details are still here. Try again or email ' + recipient + '.'
    : 'Your request could not be sent. Your details are still here. Try again or email ' + recipient + '.';
   status.focus({preventScroll:true});
  } finally {
   clearTimeout(timer); pending.delete(form);
   if (button) button.disabled = false;
   form.removeAttribute('aria-busy');
  }
 }, true);
})();

/* Preselect the development service for detail-page enquiries. */
(() => {
 function selectDevelopment(){document.querySelectorAll('select[name="service"]').forEach(select=>{if([...select.options].some(option=>option.value==='development')){select.value='development';select.dispatchEvent(new Event('change',{bubbles:true}));}});}
 if(new URLSearchParams(location.search).get('service')==='website-development') selectDevelopment();
 document.addEventListener('click',event=>{if(event.target instanceof Element && event.target.closest('[data-service="development"],a[href*="service=website-development"]'))selectDevelopment();},true);
})();
/* Mavocado project enquiry confirmation */
document.addEventListener('mavocado:form-success', event => {
  if (event.detail?.kind !== 'project' || !window.HTMLDialogElement?.prototype.showModal) return;

  let popup = document.querySelector('#mavocado-thank-you');
  if (!popup) {
    const style = document.createElement('style');
    style.textContent = `
      #mavocado-thank-you {
        box-sizing: border-box;
        position: fixed;
        inset: 0;
        margin: auto;
        width: min(750px, calc(100% - 32px));
        max-height: calc(100% - 32px);
        overflow: auto;
        padding: clamp(32px, 9vh, 88px) clamp(24px, 6vw, 52px);
        border: 1px solid #353535;
        border-radius: 30px;
        background: #1c1c1c;
        color: #f5f5f5;
        text-align: left;
      }
      #mavocado-thank-you::backdrop { background: rgb(0 0 0 / 75%); }
      #mavocado-thank-you .thanks-dot {
        display: block;
        width: 36px;
        height: 36px;
        margin-bottom: 32px;
        border-radius: 50%;
        background: #b8f019;
      }
      #mavocado-thank-you h2 {
        margin: 0;
        color: #f5f5f5;
        font-size: clamp(32px, 7vw, 56px);
        font-weight: 500;
        line-height: 1.12;
      }
      #mavocado-thank-you p {
        margin: 24px 0 32px;
        color: #c7c7c7;
        font-size: clamp(16px, 3vw, 20px);
        line-height: 1.6;
      }
      #mavocado-thank-you a {
        display: inline-block;
        padding: 16px 22px;
        background: #b8f019;
        color: #171717;
        font-weight: 600;
        text-decoration: none;
      }
      #mavocado-thank-you button {
        position: absolute;
        top: 12px;
        right: 12px;
        width: 44px;
        height: 44px;
        border: 0;
        background: transparent;
        color: #f5f5f5;
        font-size: 24px;
        cursor: pointer;
      }
      #mavocado-thank-you :focus-visible {
        outline: 2px solid #fff;
        outline-offset: 3px;
      }
    `;
    document.head.append(style);

    popup = document.createElement('dialog');
    popup.id = 'mavocado-thank-you';
    popup.setAttribute('aria-labelledby', 'mavocado-thanks-title');
    popup.setAttribute('aria-describedby', 'mavocado-thanks-copy');
    popup.innerHTML = `
      <button type="button" aria-label="Close confirmation" autofocus>×</button>
      <span class="thanks-dot" aria-hidden="true"></span>
      <h2 id="mavocado-thanks-title">Your message<br>is on its way.</h2>
      <p id="mavocado-thanks-copy">Thanks for sharing your project. We’ll review your enquiry and reply to the email address you provided.</p>
      <a href="./">Back to Homepage <span aria-hidden="true">→</span></a>
    `;
    popup.querySelector('button').addEventListener('click', () => popup.close());
    document.body.append(popup);
  }

  queueMicrotask(() => {
    if (!popup.open) popup.showModal();
  });
});
