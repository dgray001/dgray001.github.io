import { DwgForm } from '@core/components/form/form';
import { recaptchaCallback } from '@core/scripts/recaptcha';
import { DwgInputText } from '@core/components/form/form_field/input_text/input_text';
import { DwgSelect } from '@core/components/form/form_field/select/select';
import { apiPost } from '@core/scripts/api';

import html from './donate_form.html';

import './donate_form.scss';
import '@core/components/form/form_field/input_text/input_text';
import '@core/components/form/form_field/select/select';

/** Data describing the donate form */
export declare interface DonateFormData {
  amount: number;
  frequency: string;
}

interface DonatePostData {
  amount_cents: number;
  frequency: string;
}

export class CufDonateForm extends DwgForm<DonateFormData> {
  private donate_amount!: DwgInputText;
  private donate_frequency!: DwgSelect;
  private donate_form_button!: HTMLButtonElement;
  private donate_form_status_message!: HTMLDivElement;

  constructor() {
    super();
    this.htmlString = html;
    this.configureForm(['donate_amount', 'donate_frequency']);
    this.configureElements('donate_form_button', 'donate_form_status_message');
  }

  protected override async _parsedCallback(): Promise<void> {
    if (DEV || STAGING) {
      this.setTestData();
    }
    this.donate_form_button.addEventListener('click', () => {
      if (!this.validate()) {
        return;
      }
      recaptchaCallback(
        async () => {
          const res = await apiPost<{ url: string }>('donate', this.getDonatePostData());
          if (!res.success || !res.data) {
            this.errorStatus(
              this.donate_form_status_message,
              res.error_message ?? 'An unknown error occurred trying to start the payment'
            );
            return false;
          }
          location.assign(res.data.url);
          return true;
        },
        this.donate_form_button,
        this.donate_form_status_message,
        'Sending'
      );
    });
  }

  protected override postValidate(valid: boolean): void {
    if (valid) {
      this.donate_form_status_message.classList.remove('error');
      this.donate_form_status_message.innerText = '';
    } else {
      this.donate_form_status_message.classList.add('error');
      this.donate_form_status_message.innerText = 'Please fix the validation errors';
    }
  }

  override getData(): DonateFormData {
    return {
      amount: this.getDonationAmount(),
      frequency: this.donate_frequency.getData(),
    };
  }

  private getDonationAmount(): number {
    return parseFloat(this.donate_amount.getData().replace('$', ''));
  }

  protected override _setData(_data: DonateFormData): void {
    console.error('Not implemented');
  }

  private getDonatePostData(): DonatePostData {
    const { amount, frequency } = this.getData();
    return { amount_cents: Math.round(amount * 100), frequency };
  }
}

customElements.define('cuf-donate-form', CufDonateForm);

declare global {
  interface HTMLElementTagNameMap {
    'cuf-donate-form': CufDonateForm;
  }
}
