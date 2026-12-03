import { Component, inject, ChangeDetectorRef, OnInit, OnDestroy } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Moka } from '../../services/moka'; 
import { CartService } from '../../services/cart';

@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [FormsModule, RouterLink, CommonModule],
  templateUrl: './auth.html',
  styleUrl: './auth.css'
})
export class Auth implements OnInit, OnDestroy {
  http = inject(HttpClient);
  router = inject(Router);
  cdr = inject(ChangeDetectorRef);
  mokaService = inject(Moka);
  cartService = inject(CartService);

  isLoginMode: boolean = true;
  isRecuperarMode: boolean = false; 
  showPassword: boolean = false;
  
  nombre: string = '';
  email: string = '';
  emailRecuperacion: string = '';
  password: string = '';
  dni: string = '';
  telefono: string = '';
  websiteHp: string = '';
  codigoRecuperacion: string = ''; 
  pasoRecuperacion: number = 1; 
  
  mensajeError: string = '';
  mensajeExito: string = '';
  cargando: boolean = false;

  mokaTexto: string = '';
  mokaImg: string = 'barista_saludando.webp';

  ngOnInit() {
      const saludo = this.mokaService.interactuarAuth();
      this.mokaTexto = "¡Hola! Estoy aquí para asegurarme de que entres a salvo al museo.";
      this.mokaImg = saludo.imagen;
      this.mokaService.dispararEvento(this.mokaTexto, 'barista_saludando.webp', false);
  }

  ngOnDestroy() {
      this.mokaService.passwordVisible = false;
  }

  toggleMode() {
    this.isLoginMode = !this.isLoginMode;
    this.isRecuperarMode = false;
    this.showPassword = false;
    this.limpiarMensajes();
    
    this.mokaTexto = this.isLoginMode ? "¿De vuelta al Oasis? ¡Qué alegría!" : "¡Genial! Una nueva cuenta. Te prometo muchos beneficios.";
    this.mokaImg = "barista_feliz.webp";
    this.mokaService.dispararEvento(this.mokaTexto, this.mokaImg, false);
  }

  abrirRecuperacion(event: Event) {
    event.preventDefault();
    this.isRecuperarMode = true;
    this.pasoRecuperacion = 1;
    this.showPassword = false;
    this.limpiarMensajes();
    
    this.mokaTexto = "Uy... ¿olvidaste la llave? No te preocupes, yo te ayudo a recuperarla.";
    this.mokaImg = "barista_emocionada.webp";
    this.mokaService.dispararEvento(this.mokaTexto, this.mokaImg, false);
  }

  volverLogin() {
    this.isRecuperarMode = false;
    this.isLoginMode = true;
    this.showPassword = false;
    this.limpiarMensajes();
  }

  limpiarMensajes() {
    this.mensajeError = '';
    this.mensajeExito = '';
    this.password = '';
    this.codigoRecuperacion = '';
  }

  togglePassword() {
      this.showPassword = !this.showPassword;
      this.mokaService.passwordVisible = this.showPassword; 
      
      const reaccion = this.mokaService.reaccionarPassword(this.showPassword);
      this.mokaService.dispararEvento(reaccion.texto, reaccion.imagen, true);
  }

  interactuarMoka() {
      const reaccion = this.mokaService.interactuar();
      this.mokaTexto = reaccion.texto;
      this.mokaImg = reaccion.imagen;
  }

  get alertaDni(): string {
    if (!this.dni) return '';
    const limpio = this.dni.trim();
    if (limpio.length > 8) {
      return `¡Alerta! El DNI no debe superar los 8 dígitos (ingresaste ${limpio.length}).`;
    }
    if (!/^\d+$/.test(limpio)) {
      return 'El DNI solo debe contener números.';
    }
    return '';
  }

  get alertaTelefono(): string {
    if (!this.telefono) return '';
    const sinEspacios = this.telefono.replace(/\s+/g, '');
    if (sinEspacios.length > 9) {
      return `¡Alerta! El número de teléfono supera los 9 dígitos permitidos (ingresaste ${sinEspacios.length}).`;
    }
    if (!/^\d+$/.test(sinEspacios)) {
      return 'El número de teléfono solo debe contener dígitos.';
    }
    return '';
  }

  get alertaPassword(): string {
    if (!this.password) return '';
    const pass = this.password.trim();
    const lower = pass.toLowerCase();
    const genericas = [
      '123456', '1234567', '12345678', '123456789', '1234567890',
      '12345', '1234', 'password', 'contraseña', 'contrasena',
      'admin', 'admin123', 'qwerty', 'qwerty123', '111111',
      '000000', 'abcdef', 'abc123', 'cafe123', 'cactus123', 'usuario', '123123'
    ];
    if (
      genericas.includes(lower) ||
      /^(\w)\1{3,}$/.test(lower) ||
      '0123456789'.includes(lower) ||
      '9876543210'.includes(lower)
    ) {
      return '¡Atención! Esta contraseña es muy genérica e insegura. Usa una combinación más difícil de adivinar.';
    }
    if (!this.isLoginMode && pass.length > 0 && pass.length < 6) {
      return 'Contraseña débil: Te recomendamos usar al menos 6 caracteres combinando letras y números.';
    }
    if (!this.isLoginMode && /^\d+$/.test(pass)) {
      return 'Contraseña poco segura: Contiene solo números. Añade letras para mayor seguridad.';
    }
    return '';
  }

  onSubmit() {
    if (this.websiteHp && this.websiteHp.trim().length > 0) {
      this.mensajeError = "Actividad automatizada detectada y bloqueada.";
      return;
    }

    if (this.isRecuperarMode) {
      this.procesarRecuperacion();
      return;
    }

    if (!this.email || !this.password || (!this.isLoginMode && !this.nombre)) {
      this.mensajeError = "Por favor, completa todos los campos requeridos.";
      return;
    }

    if (!this.isLoginMode && this.alertaDni) {
      this.mensajeError = this.alertaDni;
      return;
    }

    if (!this.isLoginMode && this.alertaTelefono) {
      this.mensajeError = this.alertaTelefono;
      return;
    }

    this.cargando = true;
    this.mensajeError = '';
    this.mensajeExito = '';

    if (this.isLoginMode) {
      this.http.post<any>('https://backend-museo-production.up.railway.app/api/auth/login', { 
        email: this.email, 
        password: this.password,
        websiteHp: this.websiteHp
      }).subscribe({
        next: (res) => {
          this.cargando = false;
          if (res.success) {
            // Guardamos los datos del usuario
            localStorage.setItem('usuario_cactus', JSON.stringify(res.usuario));
            localStorage.setItem('token_cactus', res.token);
            this.cartService.sincronizarConSesion();
            
            if (res.usuario.rol === 'admin') {
              this.router.navigate(['/admin/panel']);
            } else if (res.usuario.rol === 'empleado') {
              this.router.navigate(['/empleado/dashboard']);
            } else {
              this.router.navigate(['/']); 
            }
          } else {
            this.mensajeError = res.mensaje || "Correo o contraseña incorrectos.";
            this.mokaService.dispararEvento("Uy, parece que hubo un error con tus datos. ¡Inténtalo de nuevo!", "barista_sad.webp", true);
          }
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.cargando = false;
          this.mensajeError = "Error de servidor.";
          this.mokaService.dispararEvento("Ay... no me pude conectar con la base de datos.", "barista_asustada.webp", true);
          this.cdr.detectChanges();
        }
      });

    } else {
      const payload = { 
        nombre: this.nombre, 
        email: this.email, 
        email_recuperacion: this.emailRecuperacion,
        password: this.password, 
        dni: this.dni, 
        telefono: this.telefono,
        websiteHp: this.websiteHp
      };

      this.http.post<any>('https://backend-museo-production.up.railway.app/api/auth/registro', payload).subscribe({
        next: (res) => {
          this.cargando = false;
          if (res.success) {
            this.mensajeExito = "¡Cuenta creada con éxito! Por favor inicia sesión.";
            this.isLoginMode = true; 
            this.password = ''; 
            this.mokaService.dispararEvento("¡Registro exitoso! Ahora pon tu correo y entremos.", "barista_emocionada.webp", true);
          } else {
            this.mensajeError = res.mensaje || "Error al registrar.";
            this.mokaService.dispararEvento("Ese correo ya parece tener dueño. ¡Intenta con otro!", "barista_sad.webp", true);
          }
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.cargando = false;
          this.mensajeError = "Error de servidor.";
          this.mokaService.dispararEvento("Ay... no me pude conectar con la base de datos.", "barista_asustada.webp", true);
          this.cdr.detectChanges();
        }
      });
    }
  }

  procesarRecuperacion() {
    if (this.pasoRecuperacion === 1) {
      if (!this.email) { this.mensajeError = "Ingresa tu correo."; return; }
      
      this.cargando = true;
      
      this.http.post<any>('https://backend-museo-production.up.railway.app/api/auth/recuperar/solicitar', { email: this.email }).subscribe({
        next: (res) => {
          this.cargando = false;
          if (res.success) {
            this.mensajeExito = "Te hemos enviado un código de 6 dígitos a tu correo.";
            this.mensajeError = '';
            this.pasoRecuperacion = 2;
          } else { this.mensajeError = res.mensaje; }
          this.cdr.detectChanges();
        },
        error: () => { this.cargando = false; this.mensajeError = "Error de servidor."; this.cdr.detectChanges(); }
      });
    } 
    else if (this.pasoRecuperacion === 2) {
      if (!this.codigoRecuperacion || !this.password) { this.mensajeError = "Completa los campos."; return; }
      
      this.cargando = true;
      
      this.http.post<any>('https://backend-museo-production.up.railway.app/api/auth/recuperar/cambiar', { 
          email: this.email, 
          codigo: this.codigoRecuperacion, 
          nueva_password: this.password 
      }).subscribe({
        next: (res) => {
          this.cargando = false;
          if (res.success) {
            this.mensajeExito = "¡Contraseña actualizada! Ya puedes iniciar sesión.";
            setTimeout(() => this.volverLogin(), 2500);
          } else { this.mensajeError = res.mensaje; }
          this.cdr.detectChanges();
        },
        error: () => { this.cargando = false; this.mensajeError = "Error de servidor."; this.cdr.detectChanges(); }
      });
    }
  }
}