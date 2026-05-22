import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { BaseInputProps, commonStyles } from '../common';
import { CONFIG } from '../../../../config';
import { runFormScript } from './runFormScript';

export interface ScriptInputProps extends BaseInputProps {
  /** Valores actuales indexados por formFieldID / fieldRef (fila de tabla o campos del formulario). */
  valueContext: Record<string, unknown>;
}

export function wrapScriptHtmlFragment(fragment: string): string {
  const safe = fragment === undefined || fragment === null ? '' : String(fragment);
  const sanitized = safe.replace(/<\/(body|html)\s*>/gi, '');
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, Roboto, sans-serif; padding: 10px; margin: 0; font-size: 15px; color: #222; line-height: 1.4; }
  h1 { font-size: 1.25rem; margin: 0 0 8px; font-weight: 700; }
  p { margin: 8px 0; }
</style></head><body>${sanitized}</body></html>`;
}

export const ScriptInput: React.FC<ScriptInputProps> = ({
  field,
  value,
  onChange,
  error,
  valueContext,
}) => {
  const { width } = useWindowDimensions();
  const [previewHtml, setPreviewHtml] = useState(() =>
    value === undefined || value === null ? '' : String(value),
  );
  const [runError, setRunError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setPreviewHtml(value === undefined || value === null ? '' : String(value));
  }, [value]);

  const lookup = useCallback(
    (fieldRef: string) => {
      const raw = valueContext[fieldRef];
      if (raw === undefined || raw === null) {
        return '';
      }
      return String(raw);
    },
    [valueContext],
  );

  const handleMostrar = () => {
    const source =
      typeof field.dataDef === 'string' ? field.dataDef : String(field.dataDef ?? '');
    setRunError(null);
    setLoading(true);
    try {
      const { html, error: err } = runFormScript(source, lookup);
      const finalHtml = html ?? '';
      if (err) {
        setRunError(err);
        setPreviewHtml('');
        onChange('');
      } else {
        setPreviewHtml(finalHtml);
        onChange(finalHtml);
      }
    } finally {
      setLoading(false);
    }
  };

  const webWidth = Math.max(280, width - 48);
  const webHeight = Math.min(320, Math.max(180, previewHtml ? 260 : 0));

  return (
    <View style={commonStyles.inputContainer}>
      <Text style={commonStyles.label}>
        {field.description}
        {field.requiered && <Text style={commonStyles.required}> *</Text>}
      </Text>

      <TouchableOpacity
        style={styles.mostrarBtn}
        onPress={handleMostrar}
        disabled={loading}
        activeOpacity={0.85}
      >
        {loading ? (
          <ActivityIndicator color={CONFIG.COLORS.primary} />
        ) : (
          <Text style={styles.mostrarBtnText}>Mostrar</Text>
        )}
      </TouchableOpacity>

      {runError ? <Text style={styles.scriptError}>{runError}</Text> : null}

      {previewHtml ? (
        <View style={[styles.webWrap, { width: webWidth, height: webHeight }]}>
          <WebView
            originWhitelist={['*']}
            source={{ html: wrapScriptHtmlFragment(previewHtml) }}
            style={styles.webview}
            scrollEnabled
            nestedScrollEnabled
          />
        </View>
      ) : null}

      {error ? <Text style={commonStyles.errorText}>{error}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  mostrarBtn: {
    borderWidth: 1,
    borderColor: '#CFCFCF',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#FAFAFA',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
  mostrarBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: CONFIG.COLORS.secondaryText,
  },
  webWrap: {
    marginTop: 12,
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    alignSelf: 'stretch',
  },
  webview: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    opacity: 0.99,
  },
  scriptError: {
    marginTop: 8,
    fontSize: 13,
    color: '#C62828',
  },
});
