import { Component, inject, input, output, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators, FormGroup } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { SelectModule } from 'primeng/select';
import { DividerModule } from 'primeng/divider';
import { RegisterType, TipoIdentificacion } from '../../models/auth.model';

@Component({
  selector: 'feature-auth-register-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    InputTextModule,
    PasswordModule,
    SelectModule,
    DividerModule
  ],
  templateUrl: './register-form.component.html'
})
export class RegisterFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder).nonNullable;

  readonly type = input.required<RegisterType>();
  readonly theme = input<'glass' | 'light'>('glass');
  readonly idTypes = input.required<TipoIdentificacion[]>();
  readonly isLoading = input<boolean>(false);
  readonly isAdminMode = input<boolean>(false);

  readonly formSubmitted = output<any>();

  readonly generoOptions = [
    { label: 'Masculino', value: 'Masculino' },
    { label: 'Femenino', value: 'Femenino' },
    { label: 'Otro', value: 'Otro' }
  ];

  readonly gradoOptions = [
    { label: '10º Grado', value: 10 },
    { label: '11º Grado', value: 11 }
  ];

  readonly registerForm = this.fb.group({
    identificacion: ['', [Validators.required]],
    idTipoIdentificacion: ['', [Validators.required]],
    nombres: ['', [Validators.required, Validators.minLength(2)]],
    apellidos: ['', [Validators.required]],
    telefono: ['', [Validators.required]],
    direccion: ['', [Validators.required]],
    correo: ['', [Validators.required, Validators.email]],
    clave: ['', [Validators.required, Validators.minLength(6)]],
    genero: [''],
    grado: [null as number | null]
  });

  ngOnInit() {
    const isStudent = this.type() === 'estudiante';
    const isAdmin = this.isAdminMode();

    if (isAdmin) {
      this.registerForm.get('clave')?.clearValidators();
    }
    if (isStudent || isAdmin) {
      this.registerForm.get('genero')?.setValidators([Validators.required]);
    }

    if (isStudent) {
      this.registerForm.get('grado')?.setValidators([Validators.required]);
    }

    this.registerForm.get('clave')?.updateValueAndValidity();
    this.registerForm.get('genero')?.updateValueAndValidity();
    this.registerForm.get('grado')?.updateValueAndValidity();
  }

  submit() {
    if (this.registerForm.valid) {
      this.formSubmitted.emit(this.registerForm.getRawValue());
    } else {
      this.registerForm.markAllAsTouched();
    }
  }

  reset() {
    this.registerForm.reset();
  }
}
