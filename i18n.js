(function () {
  const translations = {
    ja: {
      pageTitle: 'TypeStamp - 文字スタンプメーカー',
      subtitle: '好きな文字と色でオリジナルスタンプを作ろう',
      textLabel: '文字',
      textPlaceholder: '例: ABCD',
      textHint: '自動グリッドは入力文字を正方形に近い形で自動配置します。改行を入れると自分でレイアウトを決められます。スクロールモードでは長めの文章もOKです。',
      layoutModeLabel: '配置モード',
      layoutAuto: '自動グリッド',
      layoutManual: '改行どおり',
      textColorLabel: '文字色',
      bgColorLabel: '背景色',
      bgTransparentLabel: '背景を透過する',
      fontLabel: 'フォント',
      fontGothicBold: 'ゴシック(太字)',
      fontGothicRegular: 'ゴシック(標準)',
      fontSerif: '明朝/セリフ',
      fontMono: '等幅',
      fontImpact: 'Impact',
      fontRounded: '丸文字',
      sizeLabel: '画像サイズ',
      size128: '128 x 128 (Slack標準)',
      size256: '256 x 256 (高画質)',
      size512: '512 x 512',
      paddingLabel: '余白:',
      spacingLabel: '文字間隔:',
      scrollEnabledLabel: '文字をスクロールさせる',
      scrollDirectionLabel: '方向',
      dirLeft: '右から左へ',
      dirRight: '左から右へ',
      dirUp: '下から上へ',
      dirDown: '上から下へ',
      scrollSpeedLabel: '速さ:',
      scrollHint: 'スクロールを有効にすると「GIFをダウンロード」でアニメーションGIFとして保存されます。',
      downloadPng: 'PNGをダウンロード',
      downloadGif: 'GIFをダウンロード',
      generatingGif: 'GIF生成中...',
      previewHint: 'プレビュー(実寸表示)',
    },
    en: {
      pageTitle: 'TypeStamp - Text Stamp Maker',
      subtitle: 'Create your own stamp with any text and color',
      textLabel: 'Text',
      textPlaceholder: 'e.g. ABCD',
      textHint: 'Auto grid arranges your characters into a near-square grid. Add line breaks to lay it out yourself. Scroll mode also works well with longer text.',
      layoutModeLabel: 'Layout mode',
      layoutAuto: 'Auto grid',
      layoutManual: 'Follow line breaks',
      textColorLabel: 'Text color',
      bgColorLabel: 'Background color',
      bgTransparentLabel: 'Transparent background',
      fontLabel: 'Font',
      fontGothicBold: 'Gothic (bold)',
      fontGothicRegular: 'Gothic (regular)',
      fontSerif: 'Serif / Mincho',
      fontMono: 'Monospace',
      fontImpact: 'Impact',
      fontRounded: 'Rounded',
      sizeLabel: 'Image size',
      size128: '128 x 128 (Slack standard)',
      size256: '256 x 256 (high quality)',
      size512: '512 x 512',
      paddingLabel: 'Padding:',
      spacingLabel: 'Letter spacing:',
      scrollEnabledLabel: 'Scroll the text',
      scrollDirectionLabel: 'Direction',
      dirLeft: 'Right to left',
      dirRight: 'Left to right',
      dirUp: 'Bottom to top',
      dirDown: 'Top to bottom',
      scrollSpeedLabel: 'Speed:',
      scrollHint: 'When scrolling is enabled, "Download GIF" saves it as an animated GIF.',
      downloadPng: 'Download PNG',
      downloadGif: 'Download GIF',
      generatingGif: 'Generating GIF...',
      previewHint: 'Preview (actual size)',
    },
  };

  function detectLocale() {
    const langs = (navigator.languages && navigator.languages.length)
      ? navigator.languages
      : [navigator.language || navigator.userLanguage || 'en'];
    for (const l of langs) {
      if (l && l.toLowerCase().startsWith('ja')) return 'ja';
    }
    return 'en';
  }

  const locale = detectLocale();
  const dict = translations[locale] || translations.en;

  function t(key) {
    return dict[key] || translations.en[key] || key;
  }

  function applyStaticTranslations() {
    document.documentElement.lang = locale;
    if (dict.pageTitle) document.title = dict.pageTitle;

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const value = t(el.getAttribute('data-i18n'));
      if (value) el.textContent = value;
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const value = t(el.getAttribute('data-i18n-placeholder'));
      if (value) el.setAttribute('placeholder', value);
    });
  }

  window.I18N = { t, locale, applyStaticTranslations };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applyStaticTranslations);
  } else {
    applyStaticTranslations();
  }
})();
