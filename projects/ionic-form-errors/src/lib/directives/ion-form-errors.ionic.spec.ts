import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { defineCustomElement, IonInput } from '@ionic/core/components/ion-input.js';
import { expect, it } from 'vitest';
import { IonFormErrorsDirective } from './ion-form-errors.directive';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, IonFormErrorsDirective],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <ion-input ngDefaultControl [formControl]="email" [ionFormErrors]="messages" />
  `,
})
class IonicInputHost {
  readonly email = new FormControl('', [Validators.required, Validators.email]);
  readonly messages = { required: 'Required', email: 'Invalid email' };
}

it('updates and clears errorText on an Ionic input when validation changes', async () => {
  defineCustomElement();
  const fixture = TestBed.createComponent(IonicInputHost);
  const { email, messages } = fixture.componentInstance;
  fixture.detectChanges();

  const input: HTMLIonInputElement = fixture.nativeElement.querySelector('ion-input');
  expect(input).toBeInstanceOf(IonInput);
  await input.getInputElement();
  expect(input.errorText).toBe('');

  email.markAsDirty();
  fixture.detectChanges();
  expect(input.errorText).toBe(messages.required);

  email.setValue('invalid');
  fixture.detectChanges();
  expect(input.errorText).toBe(messages.email);

  email.setValue('user@example.com');
  fixture.detectChanges();
  expect(input.errorText).toBe('');
});
