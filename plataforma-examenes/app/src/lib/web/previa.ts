// Documento de la vista previa. Se pinta en un <iframe> sin permiso para ejecutar scripts.

/**
 * Nada sale de la página: ni imágenes, ni marcos, ni hojas externas. Así la vista previa no sirve para abrir
 * otra web durante el examen ni para enviar datos fuera.
 */
const POLITICA = "default-src 'none'; style-src 'unsafe-inline'; img-src data:";

export function documentoPrevio(html: string, css?: string, claseBody?: string): string {
  const cabeza = `<!DOCTYPE html><meta http-equiv="Content-Security-Policy" content="${POLITICA}">`;
  const cuerpo = claseBody ? `<body class="${claseBody}">` : '';
  // La hoja va al final: las reglas valen igual y no hay que tocar el HTML del alumno.
  const hoja = css === undefined ? '' : `\n<style>${css.replace(/<\/(style)/gi, '<\\/$1')}</style>`;
  return cabeza + cuerpo + html + hoja;
}
