import { DwgForm } from '@core/components/form/form';
import { DwgFormSectionName } from '@core/components/form/form_section/form_section_name/form_section_name';
import { DwgFormSectionAddress } from '@core/components/form/form_section/form_section_address/form_section_address';
import { DwgInputText } from '@core/components/form/form_field/input_text/input_text';
import { apiPost } from '@core/scripts/api';
import { recaptchaCallback } from '@core/scripts/recaptcha';
import { loggedIn } from '@core/scripts/session';
import { internalHref } from '@core/scripts/url';

import html from './register_form.html';

import './register_form.scss';
import '@core/components/form/form_section/form_section_name/form_section_name';
import '@core/components/form/form_section/form_section_address/form_section_address';
import '@core/components/form/form_field/input_text/input_text';

/** Data describing the registration form */
export declare interface RegisterFormData {
  email: string;
  first_name: string;
  last_name: string;
  phone: string;
  address_line1: string;
  address_line2: string;
  city: string;
  state: string;
  zip: string;
  country: string;
  expect_activated: boolean;
  expect_logged_in: boolean;
  verification_code: string;
  password: string;
}

export class SjfRegisterForm extends DwgForm<RegisterFormData> {
  private section_name!: DwgFormSectionName;
  private section_address!: DwgFormSectionAddress;
  private register_email!: DwgInputText;
  private register_phone!: DwgInputText;
  private code_field!: DwgInputText;
  private password_field1!: DwgInputText;
  private password_field2!: DwgInputText;
  private form_button_details!: HTMLButtonElement;
  private status_message_details!: HTMLDivElement;
  private form_button_code!: HTMLButtonElement;
  private status_message_code!: HTMLDivElement;
  private form_button_password!: HTMLButtonElement;
  private status_message_password!: HTMLDivElement;
  private mailing_notice!: HTMLDivElement;

  private active_status_message!: HTMLDivElement;

  constructor() {
    super();
    this.htmlString = html;
    this.configureForm([
      'section_name',
      'section_address',
      'register_email',
      'register_phone',
      'code_field',
      'password_field1',
      'password_field2',
    ]);
    this.configureElements(
      'mailing_notice',
      'form_button_details',
      'status_message_details',
      'form_button_code',
      'status_message_code',
      'form_button_password',
      'status_message_password'
    );
  }

  protected override async _parsedCallback(): Promise<void> {
    if (await loggedIn()) {
      location.href = internalHref('profile');
      return;
    }
    this.active_status_message = this.status_message_details;
    this.form_button_details.addEventListener('click', () => this.submitDetails());
    this.form_button_code.addEventListener('click', () => this.submitCode());
    this.form_button_password.addEventListener('click', () => this.submitPassword());
  }

  private submitDetails(): void {
    if (!this.validate()) {
      return;
    }
    recaptchaCallback(
      async () => {
        const res = await apiPost('register', this.getData());
        if (!res.success) {
          this.errorStatus(this.status_message_details, res.error_message ?? 'Unable to register');
          return;
        }
        for (const el of [
          this.section_name,
          this.section_address,
          this.register_email,
          this.register_phone,
        ]) {
          el.disable();
        }
        this.form_button_details.classList.remove('show');
        this.mailing_notice.classList.remove('show');
        this.status_message_details.classList.remove('show');
        this.code_field.classList.add('show');
        this.code_field.addValidators('required');
        this.form_button_code.classList.add('show');
        this.status_message_code.classList.add('show');
        this.active_status_message = this.status_message_code;
      },
      this.form_button_details,
      this.status_message_details,
      'Creating Account'
    );
  }

  private submitCode(): void {
    if (!this.validate()) {
      return;
    }
    recaptchaCallback(
      async () => {
        const res = await apiPost('verify_email', this.getData());
        if (!res.success) {
          this.errorStatus(this.status_message_code, res.error_message ?? 'Unable to verify email');
          return;
        }
        this.code_field.disable();
        this.form_button_code.classList.remove('show');
        this.status_message_code.classList.remove('show');
        this.password_field1.classList.add('show');
        this.password_field1.addValidators('required', 'password');
        this.password_field2.classList.add('show');
        this.password_field2.addValidators(
          'required',
          'password',
          'equals=password_field1=Passwords must match'
        );
        this.form_button_password.classList.add('show');
        this.status_message_password.classList.add('show');
        this.active_status_message = this.status_message_password;
      },
      this.form_button_code,
      this.status_message_code,
      'Verifying Email'
    );
  }

  private submitPassword(): void {
    if (!this.validate()) {
      return;
    }
    recaptchaCallback(
      async () => {
        const res = await apiPost('activate_account', this.getData());
        if (res.success) {
          location.href = internalHref('profile');
        } else {
          this.errorStatus(
            this.status_message_password,
            res.error_message ?? 'Unable to set password'
          );
        }
      },
      this.form_button_password,
      this.status_message_password,
      'Creating Account'
    );
  }

  protected override postValidate(valid: boolean): void {
    if (valid) {
      this.messageStatus(this.active_status_message, '');
    } else {
      this.errorStatus(this.active_status_message, 'Please fix the validation errors');
    }
  }

  override getData(): RegisterFormData {
    const name = this.section_name.getData();
    const address = this.section_address.getData();
    return {
      email: this.register_email.getData().trim(),
      first_name: name.first,
      last_name: name.last,
      phone: this.register_phone.getData(),
      address_line1: address.line1,
      address_line2: address.line2,
      city: address.city,
      state: address.state,
      zip: address.zip,
      country: this.section_address.getOutputData().line3,
      expect_activated: false,
      expect_logged_in: false,
      verification_code: this.code_field.getData(),
      password: this.password_field1.getData(),
    };
  }

  protected override _setData(_data: RegisterFormData): void {
    console.error('Not implemented');
  }
}

customElements.define('sjf-register-form', SjfRegisterForm);

declare global {
  interface HTMLElementTagNameMap {
    'sjf-register-form': SjfRegisterForm;
  }
}
