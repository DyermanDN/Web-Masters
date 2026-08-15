(() => {
  const replacements = [
    [/evaluaci\uFFFDn/g, 'evaluaci\u00f3n'],
    [/acad\uFFFDmica/g, 'acad\u00e9mica'],
    [/acad\uFFFDmico/g, 'acad\u00e9mico'],
    [/Necesitar\uFFFDs/g, 'Necesitar\u00e1s'],
    [/conexi\uFFFDn/g, 'conexi\u00f3n'],
    [/\uFFFDrea/g, '\u00e1rea'],
    [/inter\uFFFDs/g, 'inter\u00e9s'],
    [/aqu\uFFFD/g, 'aqu\u00ed'],
    [/est\uFFFD/g, 'est\u00e1'],
    [/postulaci\uFFFDn/g, 'postulaci\u00f3n'],
    [/Eval\uFFFDa/g, 'Eval\u00faa'],
    [/maestr\uFFFDas/g, 'maestr\u00edas'],
    [/contin\uFFFDa/g, 'contin\u00faa'],
    [/acompa\uFFFDarte/g, 'acompa\u00f1arte'],
    [/Pa\uFFFDs/g, 'Pa\u00eds'],
    [/informaci\uFFFDn/g, 'informaci\u00f3n'],
    [/Contrase\uFFFDa/g, 'Contrase\u00f1a'],
    [/contrase\uFFFDa/g, 'contrase\u00f1a'],
    [/may\uFFFDscula/g, 'may\u00fascula'],
    [/n\uFFFDmero/g, 'n\u00famero'],
    [/\u001a/g, '\u2192']
  ];

  function repair(value) {
    return replacements.reduce((copy, [pattern, next]) => copy.replace(pattern, next), value);
  }

  function repairDom() {
    if (!document.body) return;
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      if (!node.nodeValue || (!node.nodeValue.includes('\uFFFD') && !node.nodeValue.includes('\u001a'))) continue;
      const next = repair(node.nodeValue);
      if (next !== node.nodeValue) node.nodeValue = next;
    }
    document.querySelectorAll('[aria-label],[title],[placeholder]').forEach(element => {
      ['aria-label', 'title', 'placeholder'].forEach(attribute => {
        const value = element.getAttribute(attribute);
        if (!value || (!value.includes('\uFFFD') && !value.includes('\u001a'))) return;
        element.setAttribute(attribute, repair(value));
      });
    });
  }

  repairDom();
  let scheduled = false;
  const observer = new MutationObserver(() => {
    if (scheduled) return;
    scheduled = true;
    queueMicrotask(() => {
      scheduled = false;
      repairDom();
    });
  });
  observer.observe(document.documentElement, { childList: true, characterData: true, subtree: true });
})();
