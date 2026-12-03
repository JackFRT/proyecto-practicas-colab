import { Component, OnInit, OnDestroy, inject, signal, ChangeDetectorRef } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { ThemeService } from '../../services/theme';

@Component({
  selector: 'app-about',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './about.html',
  styleUrl: './about.css'
})
export class About implements OnInit, OnDestroy {
  http = inject(HttpClient);
  cdr = inject(ChangeDetectorRef);
  themeService = inject(ThemeService);

  noticias: any[] = [];
  noticiaActualIndex: number = 0;

  finalDuration: number = 12000;

  currentProgress = signal<number>(0);

  intervaloPase: any;
  intervaloProgreso: any;

  tarjetaActiva: number | null = null;

  getRutaImagen(nombreArchivo: string, carpeta: string = 'news'): string {
    if (!nombreArchivo) return '/assets/images/museo/museo.jpg';
    if (nombreArchivo.startsWith('http') || nombreArchivo.startsWith('/assets')) {
      return nombreArchivo;
    }
    return `https://backend-museo-production.up.railway.app/api/archivos/images/${carpeta}/${nombreArchivo}`;
  }

  ngOnInit() {
    const urlAPI = 'https://backend-museo-production.up.railway.app/api/publico/inicio';

    this.http.get<any>(urlAPI).subscribe({
      next: (data) => {
        this.noticias = (data.noticias || []).sort((a: any, b: any) => (a.prioridad ?? 99) - (b.prioridad ?? 99));
        this.iniciarCarruselConProgreso();
        this.cdr.detectChanges();
      },
      error: (err) => console.error("Error en noticias:", err)
    });
  }

  toggleTarjeta(index: number) {
    this.tarjetaActiva = this.tarjetaActiva === index ? null : index;
  }

  moverNoticia(direccion: number) {
    if (this.noticias.length <= 1) return;

    this.noticiaActualIndex += direccion;

    if (this.noticiaActualIndex >= this.noticias.length) {
      this.noticiaActualIndex = 0;
    } else if (this.noticiaActualIndex < 0) {
      this.noticiaActualIndex = this.noticias.length - 1;
    }

    this.iniciarCarruselConProgreso();
  }

  cambiarNoticia(index: number) {
    this.noticiaActualIndex = index;
    this.iniciarCarruselConProgreso();
  }

  iniciarCarruselConProgreso() {
    clearInterval(this.intervaloPase);
    clearInterval(this.intervaloProgreso);
    this.currentProgress.set(0);

    if (this.noticias.length > 1) {
      this.intervaloPase = setInterval(() => {
        if (typeof document !== 'undefined' && document.hidden) return;
        this.moverNoticia(1);
      }, this.finalDuration);

      // Actualización optimizada cada 500ms en lugar de 50ms para reducir consumo de CPU
      const step = 100 / (this.finalDuration / 500);

      this.intervaloProgreso = setInterval(() => {
        if (typeof document !== 'undefined' && document.hidden) return;
        this.currentProgress.update(prev => Math.min(100, prev + step));
      }, 500);
    }
  }

  ngOnDestroy() {
    clearInterval(this.intervaloPase);
    clearInterval(this.intervaloProgreso);
  }
}
