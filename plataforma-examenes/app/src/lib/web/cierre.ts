/**
 * Quien cierra las etiquetas a mano no debe acabar con dos cierres (`</a></a>`) por culpa del cierre automático.
 * Al escribir el `>` de un `</a>` justo delante de otro `</a>`, dice cuántos caracteres sobran detrás del cursor:
 * los del cierre automático, si con el nuevo hay más cierres que aperturas; si no, 0 (elementos anidados).
 */
export function cierreSobrante(texto: string, pos: number): number {
  const m = /<\/([\w-]+)$/.exec(texto.slice(0, pos));
  if (!m) return 0;
  const cierre = `</${m[1]}>`;
  if (!texto.startsWith(cierre, pos)) return 0;
  const abren = texto.match(new RegExp(`<${m[1]}(?=[\\s>])`, 'g'))?.length ?? 0;
  const cierran = texto.split(cierre).length - 1 + 1;
  return cierran > abren ? cierre.length : 0;
}
