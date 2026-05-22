/**
 * Ejecuta scripts pensados para navegador (document.getElementById, Resumen.innerHTML)
 * en un entorno mínimo para React Native.
 */
export interface RunFormScriptResult {
  html: string;
  error?: string;
}

export function runFormScript(
  scriptSource: string,
  valueLookup: (fieldRef: string) => string,
): RunFormScriptResult {
  const trimmed = (scriptSource ?? '').trim();
  if (!trimmed) {
    return { html: '' };
  }

  let innerHtmlCaptured = '';

  const documentMock = {
    getElementById: (id: string) => {
      const v = valueLookup(id);
      return { value: v };
    },
  };

  const Resumen: { innerHTML?: string } = {};
  Object.defineProperty(Resumen, 'innerHTML', {
    configurable: true,
    enumerable: true,
    get() {
      return innerHtmlCaptured;
    },
    set(v: unknown) {
      innerHtmlCaptured = v == null ? '' : String(v);
    },
  });

  try {
    const fn = new Function('document', 'Resumen', trimmed);
    fn(documentMock, Resumen);
    return { html: innerHtmlCaptured };
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    return { html: '', error: msg };
  }
}
