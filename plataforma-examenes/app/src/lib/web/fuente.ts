// Une las sugerencias de HTML/CSS (funciones puras) con el autocompletado de CodeMirror.
import { type Completion, type CompletionContext, type CompletionResult, type CompletionSource, pickedCompletion } from '@codemirror/autocomplete';
import type { EditorView } from '@codemirror/view';
import type { Ayudas } from '../tipos';
import { type Propuesta, sugerirCss, sugerirHtml, sugerirNombresHtml } from './autocompletar';

function aResultado(p: Propuesta | null): CompletionResult | null {
  if (!p) return null;
  const options: Completion[] = p.items.slice(0, 40).map((s) => ({
    label: s.firma,
    detail: s.doc || undefined,
    apply: (vista: EditorView, c: Completion, desde: number, hasta: number) => {
      // Las plantillas de varias líneas respetan la sangría de la línea en la que se insertan.
      const linea = vista.state.doc.lineAt(desde);
      const sangria = /^\s*/.exec(linea.text)![0].slice(0, desde - linea.from);
      const conSangria = (t: string) => t.replace(/\n/g, `\n${sangria}`);
      vista.dispatch({
        changes: { from: desde, to: hasta, insert: conSangria(s.insertar) },
        selection: { anchor: desde + conSangria(s.insertar.slice(0, s.cursor)).length },
        scrollIntoView: true,
        annotations: pickedCompletion.of(c),
        userEvent: 'input.complete',
      });
    },
  }));
  return { from: p.desde, to: p.hasta, options, filter: false };
}

/** `otro` devuelve el documento compañero: el HTML si se escribe CSS (clases e id), y al revés. */
export function fuenteWeb(lenguaje: string, ayudas: Ayudas, otro: () => string): CompletionSource | undefined {
  const texto = (c: CompletionContext) => c.state.doc.toString();
  if (lenguaje === 'css') return (c) => aResultado(sugerirCss(texto(c), c.pos, otro(), c.explicit));
  if (lenguaje === 'html') {
    return ayudas === 'nombres'
      ? (c) => aResultado(sugerirNombresHtml(texto(c), c.pos, c.explicit))
      : (c) => aResultado(sugerirHtml(texto(c), c.pos, otro(), c.explicit));
  }
  return undefined;
}
