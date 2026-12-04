import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ThemeService } from '../../services/theme';
import { CartService } from '../../services/cart';
import { obtenerUrlImagen } from '../../globalconfig/api-config';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './profile.html',
  styleUrl: './profile.css'
})
export class Profile implements OnInit {
  router = inject(Router);
  http = inject(HttpClient);
  cdr = inject(ChangeDetectorRef);
  themeService = inject(ThemeService);
  cartService = inject(CartService);

  tabActivo: string = 'socio';
  cargando: boolean = true;
  toastMsg: string = '';
  rolUsuario: string = 'cliente';
  menuLateralAbierto: boolean = true;

  usuario: any = {};
  historial: any[] = [];
  cupones: any[] = [];
  ordenesExpandidas: Set<number> = new Set();

  editNombre: string = '';
  editEmail: string = '';
  editEmailRecuperacion: string = '';
  editPass: string = '';
  editDni: string = '';
  editTelefono: string = '';

  correoParaCodigo: string = '';
  codigoVerificacionPass: string = '';
  pasoCambioPassword: number = 1;
  enviandoCodigo: boolean = false;
  mensajeCambioPass: { tipo: 'exito' | 'error'; texto: string } | null = null;

  ngOnInit() {
    const guardado = typeof localStorage !== 'undefined' ? localStorage.getItem('usuario_cactus') : null;
    if (!guardado) {
      this.router.navigate(['/login']);
      return;
    }

    const user = JSON.parse(guardado);
    this.rolUsuario = user.rol || 'cliente';

    if (this.rolUsuario === 'empleado') {
      this.tabActivo = 'info';
    }

    const idUsuario = user.idUsuario || user.id_usuario;
    this.cargarDatos(idUsuario);
  }

  cargarDatos(id_usuario: number) {
    this.cargando = true;
    this.http.get<any>(`https://backend-museo-production.up.railway.app/api/perfil/cargar/${id_usuario}`).subscribe({
      next: (res) => {
        if (res.success) {
          this.usuario = res.usuario;
          const visitas = parseInt(this.usuario.visitas_presenciales ?? this.usuario.visitasPresenciales) || 0;
          const comprados = parseInt(this.usuario.productos_comprados ?? this.usuario.productosComprados) || 0;

          this.usuario.datos_nivel = this.calcularNivelSocio(visitas);
          this.usuario.plantas_acumuladas = res.datos_nivel?.plantas_acumuladas ?? (comprados % 4);
          this.usuario.progreso_plantas = res.datos_nivel?.progreso_plantas ?? ((this.usuario.plantas_acumuladas / 4) * 100);

          this.historial = res.historial || [];
          this.cupones = res.cupones || [];

          this.editNombre = this.usuario.nombre || '';
          this.editEmail = this.usuario.email || '';
          this.editEmailRecuperacion = this.usuario.email_recuperacion || this.usuario.emailRecuperacion || '';
          this.editDni = this.usuario.dni || '';
          this.editTelefono = this.usuario.telefono || '';
          this.correoParaCodigo = this.editEmailRecuperacion || this.editEmail || '';

          localStorage.setItem('usuario_cactus', JSON.stringify(this.usuario));
        }
        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.mostrarToast('Error al conectar con el servidor.');
        this.cargando = false;
        this.cdr.detectChanges();
      }
    });
  }

  calcularNivelSocio(visitasTotales: number) {
    let nivel = 0;
    let descuento = 0;
    let progreso = 0;
    let metaNivel = 3;
    let visitasNivelActual = visitasTotales;
    let textoNext = 'Nivel 1 (2% Dcto)';

    if (visitasTotales >= 51) {
      nivel = 5; descuento = 15; progreso = 100; metaNivel = 20;
      visitasNivelActual = 20; textoNext = '¡Nivel Máximo Alcanzado!';
    } else if (visitasTotales >= 31) {
      nivel = 4; descuento = 10; metaNivel = 20;
      visitasNivelActual = visitasTotales - 31;
      progreso = (visitasNivelActual / metaNivel) * 100;
      textoNext = 'Nivel 5 (15% Dcto)';
    } else if (visitasTotales >= 16) {
      nivel = 3; descuento = 7; metaNivel = 15;
      visitasNivelActual = visitasTotales - 16;
      progreso = (visitasNivelActual / metaNivel) * 100;
      textoNext = 'Nivel 4 (10% Dcto)';
    } else if (visitasTotales >= 8) {
      nivel = 2; descuento = 5; metaNivel = 8;
      visitasNivelActual = visitasTotales - 8;
      progreso = (visitasNivelActual / metaNivel) * 100;
      textoNext = 'Nivel 3 (7% Dcto)';
    } else if (visitasTotales >= 3) {
      nivel = 1; descuento = 2; metaNivel = 5;
      visitasNivelActual = visitasTotales - 3;
      progreso = (visitasNivelActual / metaNivel) * 100;
      textoNext = 'Nivel 2 (5% Dcto)';
    } else {
      nivel = 0; descuento = 0; metaNivel = 3;
      visitasNivelActual = visitasTotales;
      progreso = (visitasNivelActual / metaNivel) * 100;
      textoNext = 'Nivel 1 (2% Dcto)';
    }

    return {
      nivel,
      descuento,
      progreso,
      visitasNivelActual,
      metaNivel,
      textoNext,
      beneficios: descuento > 0
        ? `Descuento permanente del ${descuento}% en todas tus compras en tienda.`
        : 'Aún no tienes beneficios fijos. ¡Sigue visitándonos para subir de nivel!'
    };
  }

  cambiarTab(tab: string) {
    this.tabActivo = tab;
  }

  toggleOrden(id: number) {
    this.ordenesExpandidas.has(id) ? this.ordenesExpandidas.delete(id) : this.ordenesExpandidas.add(id);
  }

  esCuponDeCompra(codigo: string): boolean {
    return (codigo || '').toUpperCase().startsWith('MOKA-');
  }

  obtenerUrlImagen(ruta: string, carpeta: string = 'cactus'): string {
    return obtenerUrlImagen(ruta, carpeta, '/assets/images/museo/logo-cafe.png');
  }

  getRutaImagen(item: any): string {
    if (typeof item === 'string') {
      return this.obtenerUrlImagen(item);
    }
    const estilo = (item?.estilo_seleccionado || item?.estiloSeleccionado || '').trim().toLowerCase();
    const variantes = item?.producto?.variantes;
    if (estilo && estilo !== 'estándar' && estilo !== 'estandar' && estilo !== 'principal' && Array.isArray(variantes)) {
      const varMatch = variantes.find((v: any) =>
        (v.nombre_variante || v.nombreVariante || '').trim().toLowerCase() === estilo
      );
      const rutaVar = varMatch?.ruta_imagen || varMatch?.rutaImagen;
      if (rutaVar) {
        return this.obtenerUrlImagen(rutaVar, 'var');
      }
    }
    const img = item?.imagen_url || item?.imagenUrl || item?.producto?.imagen_url || '';
    const tipo = item?.tipo_producto || item?.producto?.tipo || item?.producto?.tipoProducto || 'cactus';
    return this.obtenerUrlImagen(img, tipo);
  }

  get alertaDni(): string {
    if (!this.editDni) return '';
    const limpio = this.editDni.trim();
    if (limpio.length > 8) {
      return `¡Alerta! El DNI supera los 8 dígitos permitidos (actualmente tiene ${limpio.length}).`;
    }
    if (!/^\d+$/.test(limpio)) {
      return 'El DNI solo debe contener dígitos numéricos.';
    }
    return '';
  }

  get alertaTelefono(): string {
    if (!this.editTelefono) return '';
    const sinEspacios = this.editTelefono.replace(/\s+/g, '');
    if (sinEspacios.length > 9) {
      return `¡Alerta! El número de teléfono supera los 9 dígitos permitidos (actualmente tiene ${sinEspacios.length}).`;
    }
    if (!/^\d+$/.test(sinEspacios)) {
      return 'El número de teléfono solo debe contener dígitos.';
    }
    return '';
  }

  get alertaPassword(): string {
    if (!this.editPass) return '';
    const pass = this.editPass.trim();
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
    if (pass.length > 0 && pass.length < 6) {
      return 'Contraseña débil: Usa al menos 6 caracteres combinando letras y números.';
    }
    if (/^\d+$/.test(pass)) {
      return 'Contraseña poco segura: Contiene solo números. Añade letras para mayor seguridad.';
    }
    return '';
  }

  actualizarPerfil() {
    if (this.alertaDni) {
      this.mostrarToast(this.alertaDni);
      return;
    }
    if (this.alertaTelefono) {
      this.mostrarToast(this.alertaTelefono);
      return;
    }
    this.cargando = true;
    const idUsuario = this.usuario.idUsuario || this.usuario.id_usuario;
    const payload = {
      id_usuario: idUsuario,
      nombre: this.editNombre,
      email: this.editEmail,
      email_recuperacion: this.editEmailRecuperacion,
      dni: this.editDni,
      telefono: this.editTelefono
    };

    this.http.post<any>('https://backend-museo-production.up.railway.app/api/perfil/actualizar', payload).subscribe({
      next: (res) => {
        if (res.success) {
          this.mostrarToast(res.mensaje || 'Perfil actualizado correctamente.');
          this.usuario.nombre = this.editNombre;
          this.usuario.dni = this.editDni;
          this.usuario.telefono = this.editTelefono;
          this.usuario.email_recuperacion = this.editEmailRecuperacion;
          if (!this.correoParaCodigo) {
            this.correoParaCodigo = this.editEmailRecuperacion || this.editEmail;
          }
          localStorage.setItem('usuario_cactus', JSON.stringify(this.usuario));
        } else {
          this.mostrarToast(res.mensaje || 'No se pudo actualizar el perfil.');
        }
        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.mostrarToast(err.error?.mensaje || 'Error al actualizar el perfil.');
        this.cargando = false;
        this.cdr.detectChanges();
      }
    });
  }

  solicitarCodigoCambioPassword() {
    const correo = (this.correoParaCodigo || '').trim();
    if (!correo || !correo.includes('@')) {
      this.mensajeCambioPass = { tipo: 'error', texto: 'Ingresa un correo válido para recibir el código.' };
      return;
    }

    this.enviandoCodigo = true;
    this.mensajeCambioPass = null;

    this.http.post<any>('https://backend-museo-production.up.railway.app/api/auth/recuperar/solicitar', { email: correo }).subscribe({
      next: (res) => {
        this.enviandoCodigo = false;
        if (res.success) {
          this.pasoCambioPassword = 2;
          this.mensajeCambioPass = {
            tipo: 'exito',
            texto: res.mensaje || `Se envió un código de 6 dígitos a ${correo}.`
          };
        } else {
          this.mensajeCambioPass = { tipo: 'error', texto: res.mensaje || 'No se pudo enviar el código.' };
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.enviandoCodigo = false;
        this.mensajeCambioPass = {
          tipo: 'error',
          texto: err.error?.mensaje || 'No se encontró una cuenta asociada a ese correo.'
        };
        this.cdr.detectChanges();
      }
    });
  }

  confirmarCambioPasswordConCodigo() {
    if (!this.codigoVerificacionPass.trim() || !this.editPass.trim()) {
      this.mensajeCambioPass = { tipo: 'error', texto: 'Ingresa el código de 6 dígitos y tu nueva contraseña.' };
      return;
    }

    this.enviandoCodigo = true;
    this.mensajeCambioPass = null;

    this.http.post<any>('https://backend-museo-production.up.railway.app/api/auth/recuperar/cambiar', {
      email: this.correoParaCodigo.trim(),
      codigo: this.codigoVerificacionPass.trim(),
      nueva_password: this.editPass.trim()
    }).subscribe({
      next: (res) => {
        this.enviandoCodigo = false;
        if (res.success) {
          this.mostrarToast('¡Contraseña restablecida con éxito!');
          this.mensajeCambioPass = { tipo: 'exito', texto: '¡Tu contraseña ha sido actualizada correctamente!' };
          this.editPass = '';
          this.codigoVerificacionPass = '';
          this.pasoCambioPassword = 1;
        } else {
          this.mensajeCambioPass = { tipo: 'error', texto: res.mensaje || 'Código inválido o expirado.' };
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.enviandoCodigo = false;
        this.mensajeCambioPass = {
          tipo: 'error',
          texto: err.error?.mensaje || 'Código inválido o expirado.'
        };
        this.cdr.detectChanges();
      }
    });
  }

  eliminarCuenta() {
    if (confirm('ALERTA: Esta acción es irreversible. ¿Deseas eliminar tu cuenta, progreso y premios permanentemente?')) {
      const idUsuario = this.usuario.idUsuario || this.usuario.id_usuario;
      this.http.delete<any>(`https://backend-museo-production.up.railway.app/api/perfil/eliminar/${idUsuario}`).subscribe({
        next: (res) => {
          if (res.success) {
            localStorage.removeItem('usuario_cactus');
            localStorage.removeItem('token_cactus');
            this.router.navigate(['/']);
          } else {
            this.mostrarToast(res.mensaje || 'Error al eliminar la cuenta.');
          }
        },
        error: () => {
          this.mostrarToast('Error al eliminar la cuenta.');
        }
      });
    }
  }

  abrirPDF(id_reserva: number) {
    window.open(`https://backend-museo-production.up.railway.app/api/pedidos/comprobante/${id_reserva}`, '_blank');
  }

  irTienda() { this.router.navigate(['/']); }
  irPanelEmpleado() { this.router.navigate(['/empleado/dashboard']); }
  irPanelAdmin() { this.router.navigate(['/admin/panel']); }

  cerrarSesion() {
    localStorage.removeItem('usuario_cactus');
    localStorage.removeItem('token_cactus');
    this.cartService.desconectarSesion();
    this.router.navigate(['/login']);
  }

  mostrarToast(msg: string) {
    this.toastMsg = msg;
    setTimeout(() => { this.toastMsg = ''; this.cdr.detectChanges(); }, 3500);
  }
}
