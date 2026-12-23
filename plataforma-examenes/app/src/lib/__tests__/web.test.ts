import { describe, expect, it } from 'vitest';
import { generarMd, respondida } from '../entrega';
import type { Estado, Examen } from '../tipos';
import { sugerirCss, sugerirHtml, sugerirNombresHtml } from '../web/autocompletar';
import { cierreSobrante } from '../web/cierre';
import { documentoPrevio } from '../web/previa';

const nombres = (texto: string) => sugerirNombresHtml(texto, texto.length)?.items ?? [];

describe('sugerencias de CSS', () => {
  it('propone propiedades, valores y las clases del HTML', () => {
    expect(sugerirCss('h1 { col', 8, '')!.items[0].insertar).toBe('color: ;');
    expect(sugerirCss('h1 { color: na', 14, '')!.items.map((i) => i.etiqueta)).toContain('navy');
    expect(sugerirCss('.av', 3, '<p class="aviso">')!.items[0].insertar).toBe('.aviso');
  });
});

describe('sugerencias de HTML', () => {
  it('completas: explican para qué sirve la etiqueta', () => {
    expect(sugerirHtml('<na', 3, '')!.items[0].doc).not.toBe('');
  });
  it('solo nombres: ni explicación ni plantillas', () => {
    expect(nombres('<na')).toMatchObject([{ etiqueta: 'nav', doc: '', insertar: 'nav></nav>', cursor: 4 }]);
    expect(nombres('<im')[0].insertar).toBe('img>');
    expect(nombres('<ul')[0].insertar).toBe('ul></ul>');
    expect(nombres('<html')[0].insertar).toBe('html></html>');
    expect(nombres('<body>\n  <nav>\n    <a>x</a>\n  </').map((i) => i.etiqueta)).toEqual(['nav', 'body']);
  });
  it('solo nombres: no regala la cabecera del documento', () => {
    for (const t of ['<!', '<html l', '<html lang="e', '<meta c', '<meta name="v']) expect(nombres(t)).toEqual([]);
  });
});

describe('vista previa', () => {
  it('no carga nada de fuera y el CSS no puede salirse de su etiqueta', () => {
    const d = documentoPrevio('<h1>Hola</h1>', 'h1 { color: red } </style><img src=x>', 'oscuro');
    expect(d).toContain("default-src 'none'");
    expect(d).toContain('<body class="oscuro"><h1>Hola</h1>');
    expect(d.match(/<\/style>/g)).toHaveLength(1);
  });
});

describe('un cuadro por apartado en la entrega', () => {
  const pregunta = {
    id: 'B2', tipo: 'codigo' as const, lenguaje: 'css', enunciado: '**(a)** uno **(b)** dos', opciones: [],
    editor: { perfil: 'cuadros' as const, cuadros: [
      { id: 'a', tipo: 'codigo' as const, lenguaje: 'css', fichero: 'estilos.css' },
      { id: 'b', tipo: 'texto' as const },
    ] },
  };
  const examen = { id: 'X', ra: 'RA2', partes: [{ id: 'B', titulo: 'B', preguntas: [pregunta] }] } as unknown as Examen;
  const estado = (cuadros: Record<string, string>) =>
    ({ codigo: 'AAAABBBBCCCC', inicio: 0, respuestas: { B2: { valor: '', cuadros } } }) as unknown as Estado;
  it('escribe cada apartado por separado', () => {
    const md = generarMd(examen, estado({ a: 'h1 { color: navy; }' }), 60000, false);
    expect(md).toContain('**Respuesta a) — código (estilos.css):**\n\n```css\nh1 { color: navy; }\n```');
    expect(md).toContain('**Respuesta b):**\n\n_(sin responder)_');
  });
  it('cuenta como respondida si hay algo en algún cuadro', () => {
    expect(respondida({ valor: '', cuadros: { a: ' ', b: '' } })).toBe(false);
    expect(respondida({ valor: '', cuadros: { b: 'algo' } })).toBe(true);
  });
});

describe('cierre escrito a mano con el cierre automático activo', () => {
  it('sustituye el cierre automático en vez de duplicarlo', () => {
    expect(cierreSobrante('<nav><a>x</a</a></nav>', 12)).toBe(4);
  });
  it('respeta los cierres de elementos anidados', () => {
    expect(cierreSobrante('<div><div>x</div</div>', 16)).toBe(0);
    expect(cierreSobrante('<p>x</p', 7)).toBe(0);
  });
});
