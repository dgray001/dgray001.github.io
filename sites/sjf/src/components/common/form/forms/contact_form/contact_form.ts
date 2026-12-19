import { DwgForm } from '@core/components/form/form';
import { DwgTextArea } from '@core/components/form/form_field/text_area/text_area';
import { apiPost } from '@core/scripts/api';
import { recaptchaCallback } from '@core/scripts/recaptcha';
import { loggedIn } from '@core/scripts/session';
import { internalHref } from '@core/scripts/url';

import html from './contact_form.html';

import './contact_form.scss';
import '@core/components/form/form_field/text_area/text_area';

/** Data describing the contact form */
export declare interface ContactFormData {
  message: string;
}

export class SjfContactForm extends DwgForm<ContactFormData> {
  private message!: DwgTextArea;
  private policy_checkbox!: HTMLInputElement;
  private form_wrapper!: HTMLDivElement;
  private contact_form_button!: HTMLButtonElement;
  private contact_form_status_message!: HTMLDivElement;

  constructor() {
    super();
    this.htmlString = html;
    this.configureForm(['message']);
    this.configureElements(
      'policy_checkbox',
      'form_wrapper',
      'contact_form_button',
      'contact_form_status_message'
    );
  }

  protected override async _parsedCallback(): Promise<void> {
    this.classList.toggle('logged-in', await loggedIn());
    this.querySelector<HTMLAnchorElement>('#login-link')!.href =
      internalHref('login?redirect=contact');
    this.querySelector<HTMLAnchorElement>('#register-link')!.href = internalHref('register');
    this.policy_checkbox.addEventListener('change', () => {
      this.classList.toggle('accepted', this.policy_checkbox.checked);
    });
    this.contact_form_button.addEventListener('click', () => {
      if (!this.validate()) {
        return;
      }
      recaptchaCallback(
        async () => {
          const res = await apiPost('contact', this.getData());
          if (res.success) {
            this.successStatus(
              this.contact_form_status_message,
              'Message sent. You are now in line for a reply.'
            );
            this.form_wrapper.remove();
          } else {
            this.errorStatus(
              this.contact_form_status_message,
              res.error_message ?? 'An unknown error occurred sending the form'
            );
          }
        },
        this.contact_form_button,
        this.contact_form_status_message,
        'Sending'
      );
    });
  }

  protected override postValidate(valid: boolean): void {
    if (valid) {
      this.messageStatus(this.contact_form_status_message, '');
    } else {
      this.errorStatus(this.contact_form_status_message, 'Please fix the validation errors');
    }
  }

  override getData(): ContactFormData {
    return { message: this.message.getData() };
  }

  protected override _setData(_data: ContactFormData): void {
    console.error('Not implemented');
  }
}

customElements.define('sjf-contact-form', SjfContactForm);

declare global {
  interface HTMLElementTagNameMap {
    'sjf-contact-form': SjfContactForm;
  }
}
