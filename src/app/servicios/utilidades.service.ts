import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class UtilidadesService {

  constructor() { }

  async urlAArchivo(url: string, nombreArchivo: string): Promise<File> {
    const respuesta = await fetch(url);
    const blob = await respuesta.blob();
    return new File([blob], nombreArchivo, { type: blob.type });
  }
}