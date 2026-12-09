(() => {
  const menus = [];

  for (const select of document.querySelectorAll('select')) {
    const menu = document.createElement('details');
    menu.className = 'select-menu';
    const summary = document.createElement('summary');
    const value = document.createElement('span');
    value.id = select.id + '-display';
    summary.append(value);
    const label = select.labels[0];
    if (label) {
      label.id ||= select.id + '-label';
      summary.setAttribute('aria-labelledby', label.id + ' ' + value.id);
      label.addEventListener('click', event => {
        event.preventDefault();
        summary.focus();
        summary.click();
      });
    }
    const hint = select.getAttribute('aria-describedby');
    if (hint) summary.setAttribute('aria-describedby', hint);

    const list = document.createElement('div');
    list.className = 'select-menu-options';
    menu.append(summary, list);
    select.after(menu);
    select.hidden = true;
    menus.push(menu);

    function updateSelection() {
      value.textContent = select.selectedOptions[0]?.text ?? '';
      for (const [index, button] of Array.from(list.children).entries()) {
        button.setAttribute('aria-pressed', String(index === select.selectedIndex));
      }
    }

    function buildOptions() {
      const buttons = Array.from(select.options, (option, index) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = option.text;
        button.disabled = option.disabled;
        button.addEventListener('click', () => {
          menu.open = false;
          summary.focus();
          if (select.selectedIndex === index) return;
          select.selectedIndex = index;
          select.dispatchEvent(new Event('change', { bubbles: true }));
        });
        return button;
      });
      list.replaceChildren(...buttons);
      updateSelection();
    }

    buildOptions();
    new MutationObserver(buildOptions).observe(select, { childList: true, subtree: true, attributes: true });
    select.addEventListener('change', updateSelection);
    select.addEventListener('select-display', updateSelection);
    summary.addEventListener('click', () => {
      if (!menu.open) for (const other of menus) if (other !== menu) other.open = false;
      updateSelection();
    });
    menu.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || !menu.open) return;
      event.preventDefault();
      menu.open = false;
      summary.focus();
    });
  }

  document.addEventListener('pointerdown', event => {
    for (const menu of menus) {
      if (!menu.contains(event.target)) menu.open = false;
    }
  });
})();
