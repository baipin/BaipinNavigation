/* Translate only authored UI labels; user content and form values stay untouched. */
(() => {
    const language = () => {
        try {
            const saved = localStorage.getItem('navi_language');
            if (saved === 'sc' || saved === 'tc') return saved;
        } catch {}
        return /zh-(CN|SG|MY)/i.test(navigator.language || '') ? 'sc' : 'tc';
    };
    window.naviUiLanguage = language;
    window.naviUiText = (simple, traditional) => language() === 'sc' ? simple : traditional;
    window.naviUiLocale = () => language() === 'sc' ? 'zh-CN' : 'zh-HK';
    document.documentElement.lang = window.naviUiLocale();
    window.naviRenderUiLabels = () => {
        const lang = language();
        document.querySelectorAll('[data-ui-sc]').forEach(element => {
            // A widget may have replaced its initial loading label with live data.
            if ([element.dataset.uiSc, element.dataset.uiTc].includes(element.textContent)) {
                element.textContent = element.getAttribute('data-ui-' + lang);
            }
        });
        for (const attribute of ['label', 'placeholder', 'title', 'aria-label']) {
            document.querySelectorAll('[data-ui-' + attribute + '-sc]').forEach(element => {
                const simple = element.getAttribute('data-ui-' + attribute + '-sc');
                const traditional = element.getAttribute('data-ui-' + attribute + '-tc');
                if ([simple, traditional].includes(element.getAttribute(attribute))) {
                    element.setAttribute(attribute, lang === 'sc' ? simple : traditional);
                }
            });
        }
    };
    document.addEventListener('DOMContentLoaded', window.naviRenderUiLabels);
    new MutationObserver(window.naviRenderUiLabels).observe(document.documentElement, {attributes:true, attributeFilter:['lang']});
})();
