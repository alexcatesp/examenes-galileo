import { useEffect, useMemo, useRef, useState } from 'react';
import type { BloqueCodigo } from '../lib/bloques';
import { useIdioma } from '../lib/i18n';
import type { Cuadro, PerfilEditor, Respuesta } from '../lib/tipos';
import { fuenteWeb } from '../lib/web/fuente';
import { documentoPrevio } from '../lib/web/previa';
import { EditorIDE } from './EditorIDE';
import { CodigoOriginal } from './PanelesCodigo';
import { sangrarConTab } from './sangria';

/** El boceto se pinta como imagen: así un SVG no puede ejecutar nada. */
function Boceto({ svg }: { svg: string }) {
  const { t } = useIdioma();
  return (
    <figure className="boceto">
      <figcaption>{t('ideBoceto')}</figcaption>
      <img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`} alt={t('ideBoceto')} draggable={false} />
    </figure>
  );
}

function Previa({ html, css, claseBody }: { html: string; css?: string; claseBody?: string }) {
  const { t } = useIdioma();
  const [conClase, setConClase] = useState(false);
  const [alto, setAlto] = useState(220);
  const actual = useMemo(() => documentoPrevio(html, css, conClase ? claseBody : undefined), [html, css, conClase, claseBody]);
  const [doc, setDoc] = useState(actual);
  useEffect(() => {
    const espera = setTimeout(() => setDoc(actual), 250);
    return () => clearTimeout(espera);
  }, [actual]);
  return (
    <section className="previa" aria-label={t('previa')}>
      <div className="previa-titulo">
        <strong>{t('previa')}</strong>
        <span>{t('previaNota')}</span>
        {claseBody && (
          <label><input type="checkbox" checked={conClase} onChange={(e) => setConClase(e.target.checked)} /> {t('previaClase', { c: claseBody })}</label>
        )}
      </div>
      {/* Sin allow-scripts: no ejecuta nada. `inert` y pointer-events evitan que robe el foco, que bloquearía el examen. */}
      <div className="previa-marco">
        <iframe
          title={t('previa')}
          sandbox="allow-same-origin"
          srcDoc={doc}
          tabIndex={-1}
          inert
          style={{ height: alto }}
          onLoad={(e) => setAlto(Math.max(220, (e.currentTarget.contentDocument?.documentElement.scrollHeight ?? 0) + 4))}
        />
      </div>
    </section>
  );
}

interface Props {
  perfil: PerfilEditor;
  bloques: BloqueCodigo[];
  id: string;
  respuesta: Respuesta | undefined;
  alResponder: (r: Respuesta) => void;
}

/** Perfil `cuadros`: original o boceto, un cuadro por apartado y, si procede, la vista previa. */
export function PanelCuadros({ perfil, bloques, id, respuesta, alResponder }: Props) {
  const { t } = useIdioma();
  const original = bloques[0];
  const cuadros = perfil.cuadros ?? [];
  const valorDe = (c: Cuadro) => respuesta?.cuadros?.[c.id] ?? (c.desdeOriginal ? original?.codigo ?? '' : '');
  // Los editores se crean una vez: leen lo último a través de esta referencia.
  const ultimo = useRef({ valorDe, respuesta });
  ultimo.current = { valorDe, respuesta };
  const cambiar = (cid: string, texto: string) =>
    alResponder({ valor: '', cuadros: { ...ultimo.current.respuesta?.cuadros, [cid]: texto } });

  const fuenteDe = (ref: string | undefined): string | undefined => {
    if (!ref) return undefined;
    if (ref === 'original') return original?.codigo ?? '';
    const c = cuadros.find((x) => x.id === ref);
    return c && ultimo.current.valorDe(c);
  };
  const previa = perfil.vistaPrevia;
  const primerCodigo = cuadros.find((c) => c.tipo === 'codigo')?.id;
  const mostrarOriginal = original && !cuadros.some((c) => c.desdeOriginal);

  const izquierda = mostrarOriginal && (
    <div key="original">
      {original.lenguaje === 'svg' ? <Boceto svg={original.codigo} /> : <CodigoOriginal bloque={original} fichero={perfil.fichero} />}
    </div>
  );
  const pintar = (c: Cuadro) => (
    <div className="cuadro" key={c.id}>
      <label className="etiqueta" htmlFor={`cuadro-${id}-${c.id}`}>{t('apartado', { l: c.id })}</label>
      {c.tipo === 'codigo' ? (
        <EditorIDE
          key={`${id}-${c.id}`}
          valor={valorDe(c)}
          fichero={c.fichero ?? c.lenguaje ?? ''}
          lenguaje={c.lenguaje}
          autoEscritura={c.autoEscritura}
          sugerencias={c.ayudas && fuenteWeb(c.lenguaje ?? '', c.ayudas, () => fuenteDe(c.lenguaje === 'css' ? previa?.html : previa?.css) ?? '')}
          foco={c.id === primerCodigo}
          alCambiar={(v) => cambiar(c.id, v)}
        />
      ) : (
        <textarea
          id={`cuadro-${id}-${c.id}`}
          className="texto-libre corto"
          wrap="soft"
          spellCheck={false}
          value={valorDe(c)}
          onChange={(e) => cambiar(c.id, e.target.value)}
          onKeyDown={(e) => sangrarConTab(e, (v) => cambiar(c.id, v))}
        />
      )}
    </div>
  );

  if (!previa) {
    return (
      <div className="paneles paneles-referencia">
        {izquierda}
        <div className="cuadros-pila">{cuadros.map(pintar)}</div>
      </div>
    );
  }
  return (
    <div className="paneles">
      <div className="cuadros-fila">
        {izquierda}
        {cuadros.filter((c) => c.tipo === 'codigo').map(pintar)}
      </div>
      <Previa html={fuenteDe(previa.html) ?? ''} css={fuenteDe(previa.css)} claseBody={previa.claseBody} />
      <div className="cuadros-fila">{cuadros.filter((c) => c.tipo === 'texto').map(pintar)}</div>
    </div>
  );
}
