(function(){
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
(() => {
  const {
    useEffect,
    useState,
    useRef
  } = React;
  const assets = 'assets/meta-pos/';
  const iconFiles = {
    'bi-b-arrow-left': 'back.svg',
    'bi-b-scan': 'scan.svg',
    'bi-b-search': 'search.svg',
    'bi-b-success': 'success.svg'
  };
  const actionNames = {
    'bi-b-close': '关闭',
    'bi-b-delete': '移除',
    'bi-b-select-down': '选择',
    'bi-b-arrow-right': '查看',
    'bi-b-arrow-down': '展开',
    'bi-b-arrow-up': '收起'
  };
  function Icon({
    name,
    fontSize = 20
  }) {
    if (iconFiles[name]) return React.createElement("span", {
      className: 'meta-icon icon-' + name,
      "aria-hidden": "true"
    }, React.createElement("img", {
      src: assets + iconFiles[name],
      alt: ""
    }));
    return actionNames[name] ? React.createElement("span", {
      className: "icon-word",
      "aria-hidden": "true"
    }, actionNames[name]) : null;
  }
  function Button({
    children,
    color = 'primary',
    className = '',
    full = true,
    size = 'large',
    ...props
  }) {
    return React.createElement("button", _extends({}, props, {
      className: 'meta-button ' + color + ' ' + size + ' ' + (full ? 'full ' : '') + className
    }), children);
  }
  function NavBar({
    children,
    onBack,
    right
  }) {
    return React.createElement("div", {
      className: "meta-navbar"
    }, React.createElement("button", {
      className: "meta-back",
      "aria-label": "\u8FD4\u56DE",
      onClick: onBack
    }, React.createElement(Icon, {
      name: "bi-b-arrow-left"
    })), React.createElement("div", {
      className: "meta-title"
    }, children), React.createElement("div", {
      className: "meta-nav-right"
    }, right));
  }
  function FieldItem({
    title,
    children
  }) {
    return React.createElement("div", {
      className: "meta-field"
    }, React.createElement("div", {
      className: "meta-field-label"
    }, title), React.createElement("div", {
      className: "meta-field-control"
    }, children));
  }
  function Input({
    onChange,
    value,
    ...props
  }) {
    return React.createElement("input", _extends({}, props, {
      className: "meta-input",
      value: value,
      onChange: e => onChange?.(e.target.value)
    }));
  }
  function Search({
    value,
    onChange,
    onSearch,
    placeholder
  }) {
    return React.createElement("form", {
      className: "meta-search",
      role: "search",
      onSubmit: e => {
        e.preventDefault();
        onSearch(value);
      }
    }, React.createElement("input", {
      "aria-label": "\u67E5\u8BE2\u8BA2\u5355\u53F7",
      type: "search",
      enterKeyHint: "search",
      value: value,
      placeholder: placeholder,
      onChange: e => onChange(e.target.value)
    }), React.createElement("button", {
      type: "submit",
      "aria-label": "\u67E5\u8BE2"
    }, React.createElement("svg", {
      width: "20",
      height: "20",
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "1.7",
      strokeLinecap: "round",
      "aria-hidden": "true",
      focusable: "false"
    }, React.createElement("circle", {
      cx: "10.5",
      cy: "10.5",
      r: "6.75"
    }), React.createElement("path", {
      d: "m15.5 15.5 5 5"
    }))));
  }
  const device = document.querySelector('.p3-app');
  const layers = [];
  function openDeviceDialog(el, dismiss) {
    const layer = el.parentElement;
    const previous = document.activeElement;
    const background = layers.at(-1) || device.querySelector('.p3-view');
    background.inert = true;
    layers.push(layer);
    el.show();
    const onKey = event => {
      if (layers.at(-1) !== layer) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        dismiss();
        return;
      }
      if (event.key !== 'Tab') return;
      const controls = [...el.querySelectorAll('button:not(:disabled),input:not(:disabled),textarea:not(:disabled),select:not(:disabled),a[href]')].filter(node => node.getClientRects().length);
      const first = controls[0],
        last = controls.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    el.addEventListener('keydown', onKey);
    return () => {
      el.removeEventListener('keydown', onKey);
      el.close();
      layers.splice(layers.indexOf(layer), 1);
      device.querySelector('.p3-view').inert = layers.length > 0;
      if (layers.length) layers.at(-1).inert = false;
      if (previous?.isConnected && !previous.closest('[inert]')) previous.focus({
        preventScroll: true
      });
    };
  }
  function HotPopup({
    visible,
    children,
    onClose
  }) {
    const ref = useRef(null),
      close = useRef(onClose),
      backdropPress = useRef(false);
    close.current = onClose;
    useEffect(() => {
      if (!visible) return;
      const el = ref.current;
      if (device) return openDeviceDialog(el, () => close.current?.());
      el.showModal();
      return () => el.close();
    }, [visible]);
    if (!visible) return null;
    const sheet = React.createElement("dialog", {
      className: "meta-sheet",
      ref: ref,
      onCancel: e => {
        e.preventDefault();
        onClose?.();
      },
      onClick: e => {
        if (!device && e.target === ref.current) onClose?.();
      }
    }, children);
    return device ? ReactDOM.createPortal(React.createElement("div", {
      className: "p3-layer",
      onPointerDownCapture: e => {
        backdropPress.current = e.target === e.currentTarget;
      },
      onPointerCancel: () => {
        backdropPress.current = false;
      },
      onClick: e => {
        if (backdropPress.current && e.target === e.currentTarget) onClose?.();
        backdropPress.current = false;
      }
    }, sheet), device) : sheet;
  }
  function HotDatePicker({
    visible,
    value,
    max,
    onClose,
    onConfirm,
    title
  }) {
    const [v, setV] = useState('');
    useEffect(() => {
      if (visible) setV(DemoCore.date(value || new Date()));
    }, [visible]);
    return React.createElement(HotPopup, {
      visible: visible,
      onClose: onClose
    }, React.createElement("div", {
      className: "popup-title"
    }, title), React.createElement("div", {
      className: "date-picker-body"
    }, React.createElement("label", {
      htmlFor: "sale-date-picker"
    }, "\u5B9E\u9645\u9500\u552E\u5B8C\u6210\u65E5\u671F"), React.createElement("input", {
      id: "sale-date-picker",
      type: "date",
      value: v,
      max: DemoCore.date(max || new Date()),
      onChange: e => setV(e.target.value)
    }), React.createElement(Button, {
      onClick: () => {
        if (v) onConfirm(new Date(v + 'T12:00:00'));
      }
    }, "\u786E\u5B9A"), React.createElement(Button, {
      color: "normal",
      onClick: onClose
    }, "\u53D6\u6D88")));
  }
  const toast = {
    show({
      message
    }) {
      const n = document.createElement('div');
      n.className = 'meta-toast';
      n.setAttribute('role', 'status');
      n.textContent = message;
      (device || document.body).append(n);
      setTimeout(() => n.remove(), 1800);
    }
  };
  const dialog = {
    confirm({
      title,
      content,
      okText = '确认',
      cancelText = '取消'
    }) {
      return new Promise(resolve => {
        const el = document.createElement('dialog');
        el.className = 'meta-confirm';
        const heading = document.createElement('h2'),
          body = document.createElement('p'),
          actions = document.createElement('div'),
          no = document.createElement('button'),
          yes = document.createElement('button');
        heading.textContent = title;
        body.textContent = content;
        no.textContent = cancelText;
        yes.textContent = okText;
        no.className = 'meta-button outline';
        yes.className = 'meta-button primary';
        actions.className = 'confirm-actions';
        actions.append(no, yes);
        el.append(heading, body, actions);
        const host = device ? document.createElement('div') : document.body;
        if (device) {
          host.className = 'p3-layer';
          device.append(host);
        }
        host.append(el);
        let closeDialog,
          settled = false;
        const finish = v => {
          if (settled) return;
          settled = true;
          closeDialog();
          el.remove();
          if (device) host.remove();
          resolve(v);
        };
        no.onclick = () => finish(false);
        yes.onclick = () => finish(true);
        el.oncancel = e => {
          e.preventDefault();
          finish(false);
        };
        if (device) closeDialog = openDeviceDialog(el, () => finish(false));else {
          el.showModal();
          closeDialog = () => el.close();
        }
        no.focus();
      });
    }
  };
  window.MetaPOS = {
    Button,
    NavBar,
    FieldItem,
    Input,
    Search,
    HotPopup,
    HotDatePicker,
    Icon,
    dialog,
    toast
  };
})();
function InlineOrderInfo({
  info,
  setInfo,
  errors,
  initialTime
}) {
  const [expanded, setExpanded] = useState(false);
  const [scan, setScan] = useState(false);
  const [scanError, setScanError] = useState('');
  const update = (key, value) => setInfo(previous => ({
    ...previous,
    [key]: value
  }));
  const scanResult = raw => {
    const problem = numberMessage(raw);
    setScan(false);
    setScanError(problem);
    if (!problem) update('number', raw.trim());
  };
  const today = C.date();
  const summary = [];
  if (errors.date) summary.push('订单日期待修正');else if (info.date !== initialTime) {
    const [dayPart, time] = info.date.split('T');
    const [year, month, day] = dayPart.split('-');
    summary.push((year === today.slice(0, 4) ? '' : year + '年') + Number(month) + '月' + Number(day) + '日 ' + time);
  }
  return React.createElement("section", {
    className: "qo-order-info",
    "aria-label": "\u8BA2\u5355\u4FE1\u606F"
  }, React.createElement("h2", null, "\u8BA2\u5355\u4FE1\u606F"), React.createElement("div", {
    className: "qo-inline-field"
  }, React.createElement("label", {
    htmlFor: "qo-number"
  }, "\u8BA2\u5355\u7F16\u53F7"), React.createElement("div", {
    className: "qo-number-box"
  }, React.createElement("input", {
    id: "qo-number",
    value: info.number,
    placeholder: "\u9009\u586B\uFF0C\u53EF\u626B\u63CF\u5C0F\u7968",
    autoComplete: "off",
    "aria-invalid": !!errors.number,
    onChange: e => {
      setScanError('');
      update('number', e.target.value);
    }
  }), React.createElement("button", {
    "aria-label": "\u626B\u7801\u8F93\u5165\u8BA2\u5355\u7F16\u53F7",
    onClick: () => setScan(true)
  }, glyph('bi-b-scan')))), (scanError || errors.number) && React.createElement("p", {
    role: "alert"
  }, scanError || errors.number), React.createElement("div", {
    id: "qo-extra",
    hidden: !expanded
  }, React.createElement("div", {
    className: "qo-inline-field"
  }, React.createElement("label", {
    htmlFor: "qo-date"
  }, "\u8BA2\u5355\u65E5\u671F"), React.createElement("input", {
    id: "qo-date",
    type: "datetime-local",
    step: "60",
    value: info.date,
    max: today + 'T23:59',
    "aria-invalid": !!errors.date,
    onChange: e => update('date', e.target.value)
  })), errors.date && React.createElement("p", {
    role: "alert"
  }, errors.date)), React.createElement("button", {
    className: "qo-more-info",
    "aria-label": "\u66F4\u591A\u8BA2\u5355\u4FE1\u606F",
    "aria-expanded": expanded,
    "aria-controls": "qo-extra",
    onClick: () => setExpanded(value => !value)
  }, React.createElement("span", null, expanded ? '收起更多订单信息' : summary.join(' · ') || '更多订单信息'), React.createElement("i", {
    "aria-hidden": "true"
  })), React.createElement(OrderCodeScanner, {
    visible: scan,
    onClose: () => setScan(false),
    onScan: scanResult
  }));
}
function normalizeAmountInput(raw) {
  const ascii = raw.replace(/[０-９．，]/g, char => String.fromCharCode(char.charCodeAt(0) - 0xfee0));
  return ascii.replace(',', '.').replace(/^\./, '0.').replace(/^0+(?=\d)/, '');
}
function RecordedItemEditor({
  row,
  projects,
  onCancel,
  onDelete,
  onSave
}) {
  const [draft, setDraft] = useState(() => ({
    ...row
  }));
  const update = (field, value) => setDraft(previous => ({
    ...previous,
    [field]: value
  }));
  const amountError = draft.amount.length > 12 ? '金额最多12个字符' : amountMessage(draft.amount);
  const quantityError = quantityMessage(draft.quantity);
  return React.createElement("div", {
    className: "quick-order qo-record-editor"
  }, React.createElement(Nav, {
    title: "\u7F16\u8F91\u5DF2\u6DFB\u52A0\u5546\u54C1",
    back: onCancel
  }), React.createElement("main", {
    className: "qo-edit-fields"
  }, React.createElement("label", {
    htmlFor: "record-project"
  }, "\u5F00\u7968\u5546\u54C1"), React.createElement("select", {
    id: "record-project",
    value: draft.product,
    onChange: e => setDraft(previous => ({
      ...previous,
      product: e.target.value,
      snapshot: undefined
    }))
  }, !projects.some(p => p.id === row.product) && React.createElement("option", {
    value: row.product
  }, product(row.product, row.snapshot).name), projects.map(p => React.createElement("option", {
    key: p.id,
    value: p.id
  }, p.name))), React.createElement("label", {
    htmlFor: "record-quantity"
  }, "\u6570\u91CF\uFF08", product(draft.product).unit, "\uFF09"), React.createElement("input", {
    id: "record-quantity",
    inputMode: "decimal",
    value: draft.quantity,
    onChange: e => update('quantity', e.target.value)
  }), quantityError && React.createElement("p", {
    role: "alert"
  }, quantityError), React.createElement("label", {
    htmlFor: "record-amount"
  }, "\u5546\u54C1\u603B\u4EF7\uFF08\u5143\uFF09"), React.createElement("input", {
    id: "record-amount",
    inputMode: "decimal",
    value: draft.amount,
    onFocus: e => e.currentTarget.select(),
    onChange: e => update('amount', normalizeAmountInput(e.target.value))
  }), amountError && React.createElement("p", {
    role: "alert"
  }, amountError)), React.createElement("div", {
    className: "qo-edit-actions"
  }, React.createElement(Button, {
    color: "outline",
    className: "qo-delete-record",
    onClick: onDelete
  }, "\u5220\u9664"), React.createElement(Button, {
    disabled: !!(quantityError || amountError),
    onClick: () => onSave(draft)
  }, "\u4FDD\u5B58\u4FEE\u6539")));
}
function CurrentQuantity({
  value,
  unit,
  onChange
}) {
  const [open, setOpen] = useState(false);
  const group = React.useRef(null);
  const badge = React.useRef(null);
  const original = React.useRef(value);
  const error = quantityMessage(value);
  const step = delta => {
    const [whole, fraction] = value.split('.');
    const next = String(BigInt(whole) + BigInt(delta));
    onChange(fraction ? next + '.' + fraction : next);
  };
  const close = () => {
    ReactDOM.flushSync(() => setOpen(false));
    badge.current?.focus({
      preventScroll: true
    });
  };
  if (!open) return React.createElement("button", {
    ref: badge,
    type: "button",
    className: "qo-quantity",
    "aria-expanded": false,
    "aria-label": '修改数量，当前 ' + value + ' ' + unit,
    onPointerDown: e => {
      if (e.button === 0) e.preventDefault();
    },
    onClick: () => {
      original.current = value;
      ReactDOM.flushSync(() => setOpen(true));
      group.current?.focus({
        preventScroll: true
      });
    }
  }, React.createElement("span", null, "\xD7", value, " ", unit));
  return React.createElement("div", {
    className: "qo-qty-editor",
    ref: group,
    tabIndex: -1,
    role: "group",
    "aria-label": "\u8C03\u6574\u5546\u54C1\u6570\u91CF",
    onBlur: e => {
      if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget) && !error) setOpen(false);
    },
    onKeyDown: e => {
      if (e.key === 'Escape') {
        onChange(original.current);
        close();
      }
      if (e.key === 'Enter' && e.target.tagName === 'INPUT' && !error) {
        e.preventDefault();
        close();
      }
    }
  }, React.createElement("div", {
    className: "qo-stepper",
    onPointerDown: e => {
      if (e.button === 0 && e.target.closest('button')) e.preventDefault();
    }
  }, React.createElement("button", {
    type: "button",
    "aria-label": "\u51CF\u5C11\u6570\u91CF",
    disabled: !!error || Number(value) <= 1,
    onClick: () => step(-1)
  }, "\u2212"), React.createElement("label", null, React.createElement("input", {
    "aria-label": "\u5F53\u524D\u5546\u54C1\u6570\u91CF",
    inputMode: "decimal",
    value: value,
    "aria-invalid": !!error,
    onFocus: e => e.target.select(),
    onChange: e => onChange(e.target.value.replace(/[０-９．]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xfee0)))
  }), React.createElement("small", null, unit)), React.createElement("button", {
    type: "button",
    "aria-label": "\u589E\u52A0\u6570\u91CF",
    disabled: !!error,
    onClick: () => step(1)
  }, "\uFF0B")), error && React.createElement("small", {
    role: "alert"
  }, error));
}
function CurrentItemInput({
  selected,
  selectedProject,
  inputId,
  onReplace,
  onQuantity,
  amountField,
  changeAmount,
  setPreviewKeys
}) {
  return React.createElement("section", {
    className: "qo-current-item",
    "aria-label": "\u5F53\u524D\u5F00\u7968\u5546\u54C1"
  }, React.createElement("div", {
    className: "qo-item-head"
  }, onReplace ? React.createElement("button", {
    className: "qo-project",
    "aria-label": '更换开票商品：' + selectedProject.name,
    onClick: onReplace
  }, selectedProject.name, React.createElement("span", null, "\u2304")) : React.createElement("strong", {
    className: "qo-project"
  }, selectedProject.name), React.createElement(CurrentQuantity, {
    key: selected.lineId,
    value: selected.quantity,
    unit: selectedProject.unit,
    onChange: quantity => onQuantity(quantity)
  })), React.createElement("div", {
    className: "qo-money"
  }, React.createElement("label", {
    htmlFor: inputId
  }, "\u5546\u54C1\u603B\u4EF7"), React.createElement("span", {
    className: 'qo-amount-entry' + (selected.amount.length > 8 ? ' long' : '')
  }, React.createElement("small", {
    "aria-hidden": "true"
  }, "\xA5"), React.createElement("input", {
    ref: amountField,
    id: inputId,
    "aria-label": "\u5546\u54C1\u603B\u4EF7",
    type: "text",
    inputMode: "decimal",
    enterKeyHint: "done",
    autoComplete: "off",
    autoFocus: true,
    placeholder: "0.00",
    value: selected.amount,
    onPointerUp: e => {
      if (e.pointerType === 'mouse' && e.currentTarget.closest('.p3-app')) setPreviewKeys(true);
    },
    onChange: e => changeAmount(e.target.value),
    onBlur: e => {
      if (!e.relatedTarget?.closest?.('.quick-order button, .qo-compose button, .qo-qty-editor')) setPreviewKeys(false);
      if (selected.amount.endsWith('.')) changeAmount(selected.amount.slice(0, -1));
    },
    onKeyDown: e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        e.currentTarget.blur();
      }
    }
  }), selected.amount !== '' && React.createElement("button", {
    type: "button",
    className: "qo-clear-amount",
    "aria-label": "\u6E05\u7A7A\u5F53\u524D\u5546\u54C1\u91D1\u989D",
    onMouseDown: e => e.preventDefault(),
    onClick: () => {
      changeAmount('');
      amountField.current?.focus({
        preventScroll: true
      });
    }
  }, React.createElement("svg", {
    width: "20",
    height: "20",
    viewBox: "0 0 20 20",
    "aria-hidden": "true"
  }, React.createElement("circle", {
    cx: "10",
    cy: "10",
    r: "8",
    fill: "currentColor"
  }), React.createElement("path", {
    d: "m7 7 6 6m0-6-6 6",
    stroke: "white",
    strokeWidth: "1.5",
    strokeLinecap: "round"
  }))))));
}
function AmountKeys({
  amountField,
  changeAmount,
  setPreviewKeys
}) {
  const pressPreviewKey = key => {
    const input = amountField.current;
    if (!input) return;
    let start = input.selectionStart,
      end = input.selectionEnd;
    const insert = key === '退格' ? '' : key;
    if (!insert && start === end) start = Math.max(0, start - 1);
    const next = input.value.slice(0, start) + insert + input.value.slice(end);
    let value;
    ReactDOM.flushSync(() => {
      value = changeAmount(next);
    });
    input.focus({
      preventScroll: true
    });
    if (value !== null) {
      const caret = Math.max(0, start + insert.length + value.length - next.length);
      input.setSelectionRange(caret, caret);
    }
  };
  return React.createElement("div", {
    className: "qo-preview-keys",
    role: "group",
    "aria-label": "\u91D1\u989D\u952E\u76D8",
    onBlur: e => {
      if (!e.currentTarget.contains(e.relatedTarget) && e.relatedTarget !== amountField.current) setPreviewKeys(false);
    }
  }, ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '退格'].map(key => React.createElement("button", {
    key: key,
    type: "button",
    "aria-label": key,
    onMouseDown: e => e.preventDefault(),
    onClick: () => pressPreviewKey(key)
  }, key === '退格' ? '⌫' : key)));
}
function ProductOptions({
  projects,
  onSelect
}) {
  return projects.map(p => React.createElement("button", {
    className: "qo-option",
    key: p.id,
    onClick: () => onSelect(p)
  }, React.createElement("span", null, p.name), React.createElement("small", null, p.unit), React.createElement("span", {
    "aria-hidden": "true"
  }, "\u203A")));
}
function acceptedAmount(raw) {
  const value = normalizeAmountInput(raw);
  return value === '' || value.length <= 12 && /^\d+(\.\d{0,2})?$/.test(value) ? value : null;
}
function ProductEntrySheet({
  projects,
  initial,
  onCancel,
  onSave
}) {
  const [draft, setDraft] = useState(() => ({
    product: initial?.product || (projects.length === 1 ? projects[0].id : ''),
    quantity: initial?.quantity ?? '1',
    amount: initial?.amount ?? ''
  }));
  const [choosing, setChoosing] = useState(!draft.product);
  const [previewKeys, setPreviewKeys] = useState(false);
  const amountField = React.useRef(null);
  const item = projects.find(p => p.id === draft.product);
  const changeAmount = raw => {
    const amount = acceptedAmount(raw);
    if (amount !== null) setDraft(prev => ({
      ...prev,
      amount
    }));
    return amount;
  };
  const selectProduct = p => {
    ReactDOM.flushSync(() => {
      setDraft(prev => ({
        ...prev,
        product: p.id
      }));
      setChoosing(false);
    });
    amountField.current?.focus();
    amountField.current?.select();
  };
  if (choosing || !item) return React.createElement("div", {
    className: "qo-sheet"
  }, React.createElement("div", {
    className: "qo-sheet-head"
  }, React.createElement("h2", null, "\u9009\u62E9\u5F00\u7968\u5546\u54C1"), React.createElement("button", {
    onClick: onCancel
  }, "\u53D6\u6D88")), React.createElement(ProductOptions, {
    projects: projects,
    onSelect: selectProduct
  }));
  return React.createElement("div", {
    className: "qo-compose",
    onClickCapture: e => {
      if (e.target.closest('button') && !e.target.closest('.qo-preview-keys, .qo-clear-amount')) setPreviewKeys(false);
    }
  }, React.createElement("div", {
    className: "qo-sheet-head"
  }, React.createElement("h2", null, "\u6DFB\u52A0\u5F00\u7968\u5546\u54C1"), React.createElement("button", {
    onClick: onCancel
  }, "\u53D6\u6D88")), React.createElement(CurrentItemInput, {
    selected: draft,
    selectedProject: item,
    inputId: "compose-amount",
    amountField: amountField,
    onReplace: projects.length > 1 ? () => setChoosing(true) : null,
    onQuantity: quantity => setDraft(prev => ({
      ...prev,
      quantity
    })),
    changeAmount: changeAmount,
    setPreviewKeys: setPreviewKeys
  }), previewKeys && React.createElement(AmountKeys, {
    amountField: amountField,
    changeAmount: changeAmount,
    setPreviewKeys: setPreviewKeys
  }), React.createElement(Button, {
    disabled: !!quantityMessage(draft.quantity) || !!amountMessage(draft.amount),
    onClick: () => onSave(draft)
  }, "\u4FDD\u5B58\u5546\u54C1"));
}
function QuickOrder({
  recordId,
  order = null,
  origin,
  addMode = 'bottom'
}) {
  const inlineAdd = addMode === 'inline',
    popupAdd = addMode === 'popup';
  const formPath = order ? '/edit/' + order.id : '/new';
  const detailPath = order && (origin === 'query' ? '/query-order/' : '/order/') + order.id;
  const [originalRev] = useState(order?.rev);
  const projects = C.projects();
  const nextLineId = React.useRef(0);
  const makeLine = p => ({
    lineId: nextLineId.current++,
    product: p.id,
    amount: '',
    quantity: '1',
    recorded: false
  });
  const [initialRows] = useState(() => {
    if (!order) return projects.length === 1 ? [makeLine(projects[0])] : [];
    return order.items.map(item => ({
      lineId: nextLineId.current++,
      product: item.product,
      amount: C.money(item.cents),
      quantity: String(item.quantity ?? 1),
      recorded: true,
      snapshot: item.snapshot
    }));
  });
  const [rows, setRows] = useState(initialRows);
  const deletedRecordId = React.useRef(null);
  const editingRecord = rows.find(row => row.recorded && String(row.lineId) === recordId);
  useEffect(() => {
    if (recordId === undefined) deletedRecordId.current = null;else if (!editingRecord && deletedRecordId.current !== recordId) location.replace('#' + formPath + (origin === 'query' ? '?from=query' : ''));
  }, [recordId, editingRecord, formPath, origin]);
  const active = rows.findIndex(row => !row.recorded);
  const [panel, setPanel] = useState('');
  const [initialTime] = useState(() => C.dateTime());
  const [initialInfo] = useState(() => order ? {
    number: order.number,
    date: C.orderMinute(order),
    invoiceNote: order.invoiceNote || ''
  } : {
    number: '',
    date: initialTime,
    invoiceNote: ''
  });
  const [info, setInfo] = useState(initialInfo);
  const saving = React.useRef(false);
  const amountField = React.useRef(null);
  const [previewKeys, setPreviewKeys] = useState(false);
  const screen = React.useRef(null);
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const resize = () => {
      if (viewport.scale === 1) screen.current?.style.setProperty('--visible-height', viewport.height + 'px');
    };
    resize();
    viewport.addEventListener('resize', resize);
    return () => viewport.removeEventListener('resize', resize);
  }, []);
  const selected = rows[active];
  const selectedProject = selected && product(selected.product);
  const orderRows = rows.filter(row => row.recorded || !popupAdd && Number(row.amount) !== 0);
  const total = orderRows.reduce((sum, row) => sum + Math.round(Number(row.amount) * 100), 0);
  const validItems = orderRows.length > 0 && orderRows.every(row => !amountMessage(row.amount) && !quantityMessage(row.quantity));
  useEffect(() => {
    setPreviewKeys(false);
    setPanel(popupAdd && selected?.amount ? 'compose' : '');
  }, [addMode]);
  const saveComposedLine = fields => {
    const line = {
      ...fields,
      lineId: selected?.lineId ?? nextLineId.current++,
      recorded: true
    };
    setRows(previous => [...previous.filter(row => row.recorded), line]);
    setPanel('');
  };
  const canAdd = projects.length > 0 && validItems && orderRows.length === rows.length;
  const infoErrors = {
    number: numberMessage(info.number),
    date: orderMinuteError(info.date),
    invoiceNote: invoiceNoteMessage(info.invoiceNote)
  };
  const canCreate = validItems && !Object.values(infoErrors).some(Boolean);
  const changeRow = (patch, index = active) => setRows(previous => previous.map((r, i) => i === index ? {
    ...r,
    ...patch
  } : r));
  React.useLayoutEffect(() => {
    if (previewKeys) amountField.current?.scrollIntoView({
      block: 'nearest'
    });
  }, [previewKeys, active]);
  const editAmount = updateSelection => {
    ReactDOM.flushSync(() => {
      updateSelection();
      setPanel('');
    });
    amountField.current?.focus();
    amountField.current?.select();
  };
  const choose = p => editAmount(() => {
    if (panel === 'replace') changeRow({
      product: p.id
    });else {
      const added = makeLine(p);
      setRows(previous => [...previous.map(row => row.recorded ? row : {
        ...row,
        recorded: true
      }), added]);
    }
  });
  const addProduct = () => {
    if (projects.length === 1) choose(projects[0]);else setPanel('add');
  };
  const deleteRecordedLine = async row => {
    const item = product(row.product, row.snapshot);
    const confirmed = await dialog.confirm({
      title: '删除' + item.name + '？',
      content: row.quantity + ' ' + item.unit + ' · ¥' + C.money(Math.round(Number(row.amount) * 100)),
      okText: '删除',
      cancelText: '保留'
    });
    if (!confirmed) return;
    if (recordId === String(row.lineId)) {
      deletedRecordId.current = recordId;
      history.back();
    }
    setRows(previous => previous.filter(r => r.lineId !== row.lineId));
  };
  const changeAmount = (raw, index = active) => {
    const value = acceptedAmount(raw);
    if (value !== null) changeRow({
      amount: value
    }, index);
    return value;
  };
  const saveOrder = async () => {
    if (!canCreate || saving.current) return;
    saving.current = true;
    try {
      const route = location.hash;
      const confirmed = await dialog.confirm({
        title: order ? '确认保存修改？' : '确认创建开票订单？',
        content: '共 ' + orderRows.length + ' 行商品，开票金额 ¥' + C.money(total) + (order ? '。保存后原开票二维码失效，请将新码交给顾客。' : ''),
        cancelText: '继续编辑',
        okText: order ? '确认保存' : '确认创建'
      });
      if (!confirmed || location.hash !== route) return;
      const commitOrder = () => C.save({
        ...info,
        date: info.date.slice(0, 10),
        time: info.date.slice(11),
        items: orderRows.map(row => ({
          product: row.product,
          quantity: Number(row.quantity),
          cents: Math.round(Number(row.amount) * 100)
        }))
      }, order?.id, originalRev);
      const saved = navigator.locks ? await navigator.locks.request(C.KEY + '-save', commitOrder) : commitOrder();
      go(detailPath || '/order/' + saved.id);
      notify(order ? '订单已修改，已生成新二维码' : '订单已创建');
    } catch (e) {
      notify(e.message);
    } finally {
      saving.current = false;
    }
  };
  const back = async () => {
    const changed = JSON.stringify(rows) !== JSON.stringify(initialRows) || JSON.stringify(info) !== JSON.stringify(initialInfo);
    if (!changed || (await dialog.confirm({
      title: order ? '放弃本次修改？' : '放弃本次建单？',
      content: '未保存的商品和订单信息将丢失。',
      okText: '放弃',
      cancelText: '继续填写'
    }))) go(detailPath || '/invoicing');
  };
  const addButton = React.createElement("button", {
    className: "qo-add",
    disabled: !canAdd,
    onClick: addProduct
  }, "\uFF0B \u6DFB\u52A0\u5546\u54C1");
  const records = rows.filter(row => row.recorded).reverse();
  const lineList = () => React.createElement("div", {
    className: "qo-lines",
    "aria-label": "\u5DF2\u5F55\u5546\u54C1"
  }, React.createElement("div", {
    className: "qo-lines-heading"
  }, React.createElement("span", null, "\u5546\u54C1"), React.createElement("span", null, "\u6570\u91CF"), React.createElement("span", null, "\u5C0F\u8BA1")), records.map(row => {
    const item = product(row.product, row.snapshot);
    return React.createElement("div", {
      className: "qo-recorded-line",
      key: row.lineId
    }, React.createElement("button", {
      type: "button",
      className: "qo-line-edit",
      onClick: () => go(formPath + '/record/' + row.lineId)
    }, React.createElement("b", null, item.name), React.createElement("small", null, row.quantity, " ", item.unit), React.createElement("strong", null, amountMessage(row.amount) ? '待填金额' : '¥' + C.money(Math.round(Number(row.amount) * 100)))), React.createElement("button", {
      type: "button",
      className: "qo-line-delete",
      "aria-label": '删除' + item.name + '，小计' + C.money(Math.round(Number(row.amount) * 100)) + '元',
      onClick: () => deleteRecordedLine(row)
    }, "\u5220\u9664"));
  }));
  return React.createElement("div", {
    ref: screen
  }, React.createElement("div", {
    className: "quick-order",
    hidden: !!editingRecord,
    onClickCapture: e => {
      if (e.target.closest('button') && !e.target.closest('.qo-preview-keys, .qo-clear-amount')) setPreviewKeys(false);
    }
  }, React.createElement(Nav, {
    title: order ? '修改订单' : '手动录单开票',
    back: back
  }), popupAdd && React.createElement("div", {
    className: "qo-pinned-add"
  }, React.createElement(Button, {
    disabled: !projects.length,
    onClick: () => setPanel('compose')
  }, "\uFF0B \u6DFB\u52A0\u5546\u54C1")), React.createElement("main", {
    className: "qo-entry-sections"
  }, React.createElement("section", {
    className: 'qo-project-section' + (rows.length ? '' : ' qo-first'),
    "aria-label": "\u5F00\u7968\u5546\u54C1"
  }, popupAdd ? React.createElement(React.Fragment, null, records.length > 0 && lineList(), !projects.length && React.createElement("p", {
    className: "quiet"
  }, "\u672C\u95E8\u5E97\u6682\u65E0\u53EF\u7528\u5F00\u7968\u5546\u54C1")) : !rows.length ? projects.length ? React.createElement("button", {
    type: "button",
    className: "qo-select-first",
    "aria-haspopup": "dialog",
    onClick: addProduct
  }, "\u9009\u62E9\u5F00\u7968\u5546\u54C1", React.createElement("span", {
    "aria-hidden": "true"
  }, "\u203A")) : React.createElement("p", {
    className: "quiet"
  }, "\u672C\u95E8\u5E97\u6682\u65E0\u53EF\u7528\u5F00\u7968\u5546\u54C1") : React.createElement(React.Fragment, null, selected && React.createElement(CurrentItemInput, {
    selected: selected,
    selectedProject: selectedProject,
    inputId: "qo-amount",
    onReplace: projects.length > 1 ? () => setPanel('replace') : null,
    onQuantity: quantity => changeRow({
      quantity
    }),
    amountField: amountField,
    changeAmount: changeAmount,
    setPreviewKeys: setPreviewKeys
  }), inlineAdd && addButton, records.length > 0 && lineList())), React.createElement(InlineOrderInfo, {
    initialTime: initialTime,
    info: info,
    setInfo: setInfo,
    errors: infoErrors
  }), React.createElement("section", {
    className: "qo-order-info qo-invoice-note"
  }, React.createElement("h2", null, React.createElement("label", {
    htmlFor: "qo-invoice-note"
  }, "\u53D1\u7968\u5907\u6CE8")), React.createElement("textarea", {
    id: "qo-invoice-note",
    rows: 2,
    value: info.invoiceNote,
    placeholder: "\u9009\u586B\uFF0C\u5185\u5BB9\u5C06\u663E\u793A\u5728\u53D1\u7968\u7968\u9762",
    "aria-invalid": !!infoErrors.invoiceNote,
    onChange: e => setInfo({
      ...info,
      invoiceNote: e.target.value
    })
  }), infoErrors.invoiceNote && React.createElement("p", {
    role: "alert"
  }, infoErrors.invoiceNote))), (popupAdd || rows.length > 0) && React.createElement("div", {
    className: "qo-dock"
  }, !popupAdd && previewKeys && !panel && React.createElement(AmountKeys, {
    amountField: amountField,
    changeAmount: changeAmount,
    setPreviewKeys: setPreviewKeys
  }), React.createElement("div", {
    className: inlineAdd || popupAdd ? "qo-actions qo-submit-only" : "qo-actions"
  }, !inlineAdd && !popupAdd && addButton, React.createElement("button", {
    className: "qo-submit",
    disabled: !canCreate,
    onClick: saveOrder
  }, React.createElement("span", null, order ? '保存修改' : '创建订单'), React.createElement("span", {
    className: "qo-submit-total"
  }, "\xA5", C.money(total))))), React.createElement(HotPopup, {
    visible: popupAdd && panel === 'compose',
    onClose: () => setPanel('')
  }, popupAdd && panel === 'compose' && React.createElement(ProductEntrySheet, {
    projects: projects,
    initial: selected,
    onSave: saveComposedLine,
    onCancel: () => setPanel('')
  })), React.createElement(HotPopup, {
    visible: panel === 'add' || panel === 'replace',
    onClose: () => setPanel('')
  }, React.createElement("div", {
    className: "qo-sheet"
  }, React.createElement("div", {
    className: "qo-sheet-head"
  }, React.createElement("h2", null, !rows.length ? '选择开票商品' : panel === 'replace' ? '更换开票商品' : '添加开票商品'), React.createElement("button", {
    onClick: () => setPanel('')
  }, "\u53D6\u6D88")), React.createElement(ProductOptions, {
    projects: projects,
    onSelect: choose
  })))), editingRecord && React.createElement(RecordedItemEditor, {
    key: editingRecord.lineId,
    row: editingRecord,
    projects: projects,
    onDelete: () => deleteRecordedLine(editingRecord),
    onCancel: () => history.back(),
    onSave: draft => {
      setRows(previous => previous.map(row => row.lineId === draft.lineId ? draft : row));
      history.back();
    }
  }));
}
const {
  useState,
  useEffect,
  useMemo
} = React;
const {
  Button,
  NavBar,
  FieldItem,
  Input,
  Icon,
  HotPopup,
  HotDatePicker,
  Search,
  dialog,
  toast
} = window.MetaPOS;
const C = window.DemoCore;
const product = (id, snapshot) => snapshot || C.getProject(id);
const fmtTime = t => new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false
}).format(t).replaceAll('/', '-');
const notify = message => toast.show({
  message
});
const go = path => {
  const [current, params = ''] = location.hash.slice(1).split('?');
  const fromQuery = /^\/(query-order|refund-order)\//.test(current) || new URLSearchParams(params).get('from') === 'query';
  if (fromQuery && path.startsWith('/order/')) path = path.replace('/order/', '/query-order/');
  if (fromQuery && /^\/(edit|receipt|resend|invoice|application)\//.test(path) && !path.includes('?')) path += '?from=query';
  location.hash = path;
  (document.querySelector('.p3-view') || window).scrollTo(0, 0);
};
const qrPayload = o => JSON.stringify({
  scene: 'retail-invoice',
  orderId: o.id,
  revision: o.rev
});
function glyph(name, size = 20) {
  return React.createElement(Icon, {
    name: name,
    fontSize: size
  });
}
function useData() {
  const [db, setDb] = useState(C.read);
  useEffect(() => {
    const update = () => setDb(C.read());
    window.addEventListener('storage', update);
    window.addEventListener('invoice-data', update);
    const timer = setInterval(() => C.tick(), 500);
    return () => {
      clearInterval(timer);
      window.removeEventListener('storage', update);
      window.removeEventListener('invoice-data', update);
    };
  }, []);
  return db;
}
function Nav({
  title,
  back,
  right
}) {
  return React.createElement("div", {
    className: "nav"
  }, React.createElement(NavBar, {
    fixed: false,
    perch: false,
    onBack: back,
    right: right
  }, title));
}
function Footer({
  children
}) {
  return React.createElement("div", {
    className: "footer"
  }, children);
}
function KV({
  label,
  children
}) {
  return React.createElement("div", {
    className: "kv"
  }, React.createElement("dt", null, label), React.createElement("dd", null, children || '—'));
}
function Status({
  o
}) {
  const status = C.invoiceStatus(o);
  return React.createElement("span", {
    className: "order-status-tag",
    "data-status": status
  }, status);
}
const sourceLabels = {
  manual: '手动创建',
  sync: '商家系统同步'
};
function orderAmountCents(o) {
  const goods = o.source === 'sync' ? o.sale?.goods : o.items;
  return goods ? sumCents(goods) : null;
}
function orderAmountText(o) {
  const cents = orderAmountCents(o);
  return cents === null ? '—' : detailMoney(cents);
}
function InvoiceRecordCard({
  o,
  detailPrefix = '/order/',
  showLocation = false
}) {
  return React.createElement("button", {
    className: "record invoice-record-card",
    onClick: () => go(detailPrefix + o.id)
  }, React.createElement("span", {
    className: "record-heading"
  }, React.createElement("span", {
    className: "record-title"
  }, React.createElement("strong", null, o.number || '—')), React.createElement(Status, {
    o: o
  })), showLocation && React.createElement("span", {
    className: "record-location"
  }, C.STORES[o.store]?.name || o.store, " \xB7 ", C.STORES[o.store]?.code || o.store, (o.sale?.register || o.device) && ' · ' + (o.sale?.register || o.device)), React.createElement("span", {
    className: "record-summary"
  }, React.createElement("span", null, "\u8BA2\u5355\u91D1\u989D"), React.createElement("b", null, orderAmountText(o)), React.createElement("span", null, "\u8BA2\u5355\u65E5\u671F"), React.createElement("time", null, C.orderMinute(o).replace('T', ' ')), React.createElement("span", null, "\u8BA2\u5355\u6765\u6E90"), React.createElement("span", null, sourceLabels[o.source] || '来源未知')));
}
function QRImage({
  order
}) {
  const uri = useMemo(() => {
    const qr = qrcode(0, 'M');
    qr.addData(qrPayload(order));
    qr.make();
    return qr.createDataURL(5, 4);
  }, [order.id, order.rev]);
  return React.createElement("img", {
    className: "qr-image",
    src: uri,
    alt: "\u8BA2\u5355\u5F00\u7968\u7533\u8BF7\u4E8C\u7EF4\u7801"
  });
}
function Home() {
  const unavailable = () => notify('请进入电子发票办理开票业务');
  const currentStore = C.activeStore();
  return React.createElement("div", {
    className: "pos-home"
  }, React.createElement("div", {
    className: "pos-hero",
    role: "img",
    "aria-label": (currentStore?.name || '门店') + '，门店编号 ' + (currentStore?.code || currentStore?.id || '')
  }, React.createElement("div", {
    className: "pos-pending-title"
  }, "\u5F85\u5904\u7406\u8BA2\u5355")), React.createElement("div", {
    className: "pos-empty"
  }, glyph('bi-b-order', 44), React.createElement("div", null, "\u6682\u65E0\u8BA2\u5355\uFF0C\u70B9\u51FB\u5237\u65B0")), React.createElement("section", {
    className: "pos-section"
  }, React.createElement("h2", null, "\u95E8\u5E97\u6536\u94F6"), React.createElement("div", {
    className: "pos-grid"
  }, [['收款', 'bi-b-pay'], ['退款', 'bi-c-after'], ['账本', 'bi-b-list'], ['结算', 'bi-financial-center'], ['门店交易统计', 'bi-transaction-report']].map(([name, icon]) => React.createElement("button", {
    className: "pos-tile",
    onClick: unavailable,
    key: name
  }, React.createElement("span", {
    className: "icon-tile"
  }, glyph(icon, 28)), React.createElement("span", null, name))))), React.createElement("section", {
    className: "pos-section"
  }, React.createElement("h2", null, "\u95E8\u5E97\u5E94\u7528"), React.createElement("div", {
    className: "pos-grid"
  }, React.createElement("button", {
    className: "pos-tile",
    onClick: unavailable
  }, React.createElement("span", {
    className: "icon-tile"
  }, glyph('bi-c-wallet-fill', 28)), React.createElement("span", null, "\u793C\u54C1\u5361")), C.entryVisible() && React.createElement("button", {
    className: "pos-tile invoice-entry",
    onClick: () => go('/invoicing')
  }, React.createElement("span", {
    className: "icon-tile"
  }, glyph('bi-b-note', 28)), React.createElement("span", null, "\u7535\u5B50\u53D1\u7968")))), React.createElement("div", {
    className: "bottom-home"
  }));
}
function InvoiceHome({
  openNew
}) {
  return React.createElement("div", {
    className: "screen"
  }, React.createElement(Nav, {
    title: "\u7535\u5B50\u53D1\u7968",
    back: () => go('/')
  }), React.createElement("main", {
    className: "invoice-home"
  }, React.createElement("div", {
    className: "invoice-entries"
  }, C.manualAvailable() && React.createElement("a", {
    className: "invoice-function-card",
    href: "#/new",
    onClick: openNew
  }, React.createElement("svg", {
    className: "invoice-entry-icon",
    viewBox: "0 0 24 24",
    "aria-hidden": "true",
    focusable: "false"
  }, React.createElement("path", {
    d: "M14 3H6a1.5 1.5 0 0 0-1.5 1.5v15A1.5 1.5 0 0 0 6 21h12a1.5 1.5 0 0 0 1.5-1.5V8.5L14 3Z"
  }), React.createElement("path", {
    d: "M14 3v5.5h5.5M8.75 14h6.5M12 10.75v6.5"
  })), React.createElement("span", null, "\u624B\u52A8\u5F00\u7968")), React.createElement("a", {
    className: "invoice-function-card",
    href: "#/orders"
  }, React.createElement("svg", {
    className: "invoice-entry-icon",
    viewBox: "0 0 24 24",
    "aria-hidden": "true",
    focusable: "false"
  }, React.createElement("rect", {
    x: "3.5",
    y: "3.5",
    width: "17",
    height: "17",
    rx: "2"
  }), React.createElement("path", {
    d: "M7.5 8h1m3 0h5m-9 4h1m3 0h5m-9 4h1m3 0h5"
  })), React.createElement("span", null, "\u95E8\u5E97\u5F00\u7968\u8BA2\u5355\u8BB0\u5F55")), React.createElement("a", {
    className: "invoice-function-card",
    href: "#/query"
  }, React.createElement("svg", {
    className: "invoice-entry-icon",
    viewBox: "0 0 24 24",
    "aria-hidden": "true",
    focusable: "false"
  }, React.createElement("circle", {
    cx: "10.5",
    cy: "10.5",
    r: "6.75"
  }), React.createElement("path", {
    d: "m15.5 15.5 5 5"
  })), React.createElement("span", null, "\u5F00\u7968\u8BA2\u5355\u67E5\u8BE2")))));
}
function OrderCodeScanner({
  visible,
  onClose,
  onScan,
  invoiceQR = false
}) {
  const [error, setError] = useState('');
  const video = React.useRef(null),
    stream = React.useRef(null),
    timer = React.useRef(null),
    live = React.useRef(false),
    callback = React.useRef(onScan);
  callback.current = onScan;
  const attempt = React.useRef(0);
  const stop = () => {
    attempt.current++;
    stream.current?.getTracks().forEach(t => t.stop());
    stream.current = null;
    clearInterval(timer.current);
  };
  const deliver = raw => {
    const code = String(raw ?? '').trim();
    if (!live.current || !code) return;
    live.current = false;
    stop();
    callback.current(code);
  };
  const close = () => {
    live.current = false;
    stop();
    onClose();
  };
  useEffect(() => {
    live.current = visible;
    setError('');
    if (!visible) {
      stop();
      return;
    }
    if (invoiceQR) startCamera();
    let buffer = '',
      last = 0;
    const onResult = event => {
      if (event.source !== window.parent || event.origin !== location.origin || event.data?.type !== 'invoice-scan-result') return;
      deliver(event.data.code);
    };
    const onKey = event => {
      if (event.key === 'Enter' && buffer) {
        event.preventDefault();
        deliver(buffer);
        buffer = '';
        return;
      }
      if (event.key.length === 1 && !event.ctrlKey && !event.altKey && !event.metaKey) {
        const now = Date.now();
        if (now - last > 150) buffer = '';
        last = now;
        buffer = (buffer + event.key).slice(-2048);
      }
    };
    window.addEventListener('message', onResult);
    window.addEventListener('keydown', onKey, true);
    return () => {
      live.current = false;
      stop();
      window.removeEventListener('message', onResult);
      window.removeEventListener('keydown', onKey, true);
    };
  }, [visible, invoiceQR]);
  const startCamera = async () => {
    stop();
    setError('');
    const run = attempt.current;
    const active = () => live.current && run === attempt.current;
    if (!navigator.mediaDevices?.getUserMedia || !invoiceQR && typeof window.BarcodeDetector !== 'function') {
      setError('当前设备不支持摄像头识码，可使用扫码枪或手动输入订单号。');
      return;
    }
    try {
      const detector = invoiceQR ? null : new BarcodeDetector({
        formats: ['qr_code', 'code_128', 'ean_13']
      });
      const media = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: 'environment'
        }
      });
      if (!active() || !video.current) {
        media.getTracks().forEach(track => track.stop());
        return;
      }
      stream.current = media;
      const preview = video.current;
      preview.srcObject = media;
      await preview.play();
      if (!active()) return;
      const canvas = invoiceQR && document.createElement('canvas');
      const ctx = canvas && canvas.getContext('2d', {
        willReadFrequently: true
      });
      let reading = false;
      timer.current = setInterval(async () => {
        if (reading || !active() || preview.readyState < 2) return;
        reading = true;
        try {
          let code;
          if (invoiceQR) {
            const scale = Math.min(1, 800 / Math.max(preview.videoWidth, preview.videoHeight));
            canvas.width = Math.round(preview.videoWidth * scale);
            canvas.height = Math.round(preview.videoHeight * scale);
            ctx.drawImage(preview, 0, 0, canvas.width, canvas.height);
            const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
            code = window.jsQR(frame.data, frame.width, frame.height)?.data;
          } else {
            code = (await detector.detect(preview))[0]?.rawValue;
          }
          if (active() && code) deliver(code);
        } catch {} finally {
          reading = false;
        }
      }, 350);
    } catch {
      if (active()) {
        stop();
        setError('无法打开摄像头，请检查摄像头权限，或手动输入订单号。');
      }
    }
  };
  return React.createElement(HotPopup, {
    visible: visible,
    onClose: close
  }, React.createElement("div", {
    className: "popup-title"
  }, invoiceQR ? '扫描开票二维码' : '扫描订单号', React.createElement("button", {
    className: "icon-button",
    onClick: close
  }, "\u5173\u95ED")), React.createElement("div", {
    className: "scanner-body"
  }, React.createElement("div", {
    className: "scanner-window"
  }, React.createElement("video", {
    ref: video,
    muted: true,
    playsInline: true
  }), React.createElement(Icon, {
    name: "bi-b-scan"
  })), React.createElement("p", null, invoiceQR ? '请扫描小票上的开票二维码' : '请扫描原消费订单的条码或二维码'), React.createElement("p", {
    className: "quiet"
  }, "\u4E5F\u53EF\u4F7F\u7528\u8BBE\u5907\u626B\u7801\u67AA\u8F93\u5165\u8BA2\u5355\u53F7"), error && React.createElement("p", {
    className: "inline-error",
    role: "alert"
  }, error), (!invoiceQR || error) && React.createElement(Button, {
    onClick: startCamera
  }, error ? '重试摄像头' : '启用摄像头扫码'), React.createElement(Button, {
    color: "normal",
    onClick: close
  }, "\u8FD4\u56DE\u624B\u52A8\u8F93\u5165")));
}
function initialInvoiceQuery() {
  const store = C.activeStore();
  return {
    number: '',
    store: store.code || store.id,
    register: '',
    results: null,
    error: ''
  };
}
function InvoiceQuery({
  db,
  form,
  setForm
}) {
  const [scanner, setScanner] = useState('');
  const update = patch => setForm(previous => ({
    ...previous,
    error: '',
    ...patch
  }));
  const lookup = (term, byReceipt = false, byId = false) => {
    const value = term.trim();
    if (!value) {
      update({
        error: '请输入销售订单号'
      });
      return;
    }
    const store = form.store.trim(),
      register = form.register.trim();
    const candidates = byId ? db.orders.filter(o => C.inBrand(o) && o.id === value) : C.queryOrders(value, db);
    const matches = candidates.filter(o => byReceipt || (!store || store === (C.STORES[o.store]?.code || o.store)) && (!register || register === (o.sale?.register || o.device)));
    update({
      number: byReceipt ? form.number : value,
      results: matches.length > 1 ? matches.map(o => o.id) : null,
      error: matches.length ? '' : '未查询到订单，请核对订单信息或扫描小票上的开票二维码'
    });
    if (matches.length === 1) go('/query-order/' + matches[0].id);
  };
  const onScan = raw => {
    const text = raw.trim();
    let term = text,
      isQR = false;
    try {
      const payload = JSON.parse(text);
      if (typeof payload?.orderId === 'string') {
        term = payload.orderId;
        isQR = true;
      }
    } catch {}
    const legacy = text.match(/#\/apply\/([^/]+)\//);
    if (legacy) {
      try {
        term = decodeURIComponent(legacy[1]);
        isQR = true;
      } catch {
        setScanner('');
        update({
          error: '无法识别开票二维码，请重新扫码'
        });
        return;
      }
    }
    const byReceipt = scanner === 'receipt' || isQR;
    setScanner('');
    lookup(term, byReceipt, isQR);
  };
  const back = () => {
    if (form.results) update({
      results: null
    });else {
      setForm(initialInvoiceQuery());
      go('/invoicing');
    }
  };
  return React.createElement("div", {
    className: "screen invoice-query-page"
  }, React.createElement(Nav, {
    title: form.results ? '查询结果' : '开票订单查询',
    back: back
  }), form.results ? React.createElement("main", {
    className: "content"
  }, React.createElement("div", {
    className: "records"
  }, form.results.map(id => {
    const order = db.orders.find(o => o.id === id && C.inBrand(o));
    return order && React.createElement(InvoiceRecordCard, {
      key: id,
      o: order,
      showLocation: true,
      detailPrefix: "/query-order/"
    });
  }))) : React.createElement("main", {
    className: "content"
  }, React.createElement("p", {
    className: "lookup-scope"
  }, "\u53EF\u67E5\u8BE2\u54C1\u724C\u4E0B\u7684\u8BA2\u5355\u3002"), React.createElement("section", {
    className: "section lookup-receipt"
  }, React.createElement("h2", null, "\u65B9\u5F0F\u4E00 \xB7 \u626B\u63CF\u5C0F\u7968\u4E0A\u7684\u5F00\u7968\u4E8C\u7EF4\u7801"), React.createElement(Button, {
    type: "button",
    onClick: () => setScanner('receipt')
  }, React.createElement(Icon, {
    name: "bi-b-scan"
  }), "\u626B\u4E00\u626B")), React.createElement("form", {
    className: "section lookup-form",
    noValidate: true,
    onSubmit: e => {
      e.preventDefault();
      lookup(form.number);
    }
  }, React.createElement("h2", null, "\u65B9\u5F0F\u4E8C \xB7 \u8F93\u5165\u9500\u552E\u8BA2\u5355\u53F7\u67E5\u8BE2\u8BA2\u5355"), React.createElement("label", {
    htmlFor: "lookup-number"
  }, "\u8BA2\u5355\u53F7 ", React.createElement("b", {
    "aria-hidden": "true"
  }, "*")), React.createElement("div", {
    className: "qo-number-box"
  }, React.createElement("input", {
    id: "lookup-number",
    required: true,
    autoComplete: "off",
    value: form.number,
    placeholder: "\u8BF7\u8F93\u5165\u9500\u552E\u8BA2\u5355\u53F7",
    onChange: e => update({
      number: e.target.value
    })
  }), React.createElement("button", {
    type: "button",
    "aria-label": "\u626B\u7801\u8F93\u5165\u8BA2\u5355\u53F7",
    onClick: () => setScanner('number')
  }, React.createElement(Icon, {
    name: "bi-b-scan"
  }))), React.createElement("label", {
    htmlFor: "lookup-store"
  }, "\u95E8\u5E97\u7F16\u53F7 ", React.createElement("small", null, "\uFF08\u9009\u586B\uFF09")), React.createElement("input", {
    id: "lookup-store",
    value: form.store,
    placeholder: "\u8BF7\u8F93\u5165\u95E8\u5E97\u7F16\u53F7",
    onChange: e => update({
      store: e.target.value
    })
  }), React.createElement("label", {
    htmlFor: "lookup-register"
  }, "\u6536\u94F6\u673A\u53F7 ", React.createElement("small", null, "\uFF08\u9009\u586B\uFF09")), React.createElement("input", {
    id: "lookup-register",
    value: form.register,
    placeholder: "\u8BF7\u8F93\u5165\u6536\u94F6\u673A\u53F7",
    onChange: e => update({
      register: e.target.value
    })
  }), form.error && React.createElement("p", {
    role: "alert"
  }, form.error), React.createElement(Button, {
    type: "submit",
    color: "outline"
  }, "\u67E5\u8BE2\u8BA2\u5355"))), React.createElement(OrderCodeScanner, {
    visible: !!scanner,
    invoiceQR: scanner === 'receipt',
    onClose: () => setScanner(''),
    onScan: onScan
  }));
}
const emptyRecordFilters = {
  scope: 'store',
  start: '',
  end: '',
  minAmount: '',
  maxAmount: '',
  source: ''
};
const initialRecordSearch = {
  query: '',
  submitted: '',
  status: '全部',
  filters: emptyRecordFilters
};
function filterAmountCents(value) {
  return value === '' ? null : Math.round(Number(value) * 100);
}
function recordAmountError({
  minAmount,
  maxAmount
}) {
  const values = [minAmount, maxAmount].filter(value => value !== '');
  if (values.some(value => !/^\d+(\.\d{1,2})?$/.test(value) || !Number.isSafeInteger(filterAmountCents(value)))) {
    return '金额须为非负数，最多两位小数';
  }
  return minAmount && maxAmount && filterAmountCents(minAmount) > filterAmountCents(maxAmount) ? '最高金额不能低于最低金额' : '';
}
function OrderList({
  db,
  search,
  setSearch
}) {
  const [draft, setDraft] = useState(null);
  const {
    query,
    submitted,
    status,
    filters
  } = search;
  const update = patch => setSearch(previous => ({
    ...previous,
    ...patch
  }));
  const activeFilters = Boolean(filters.scope === 'device' || filters.start || filters.end || filters.minAmount || filters.maxAmount || filters.source);
  const badRange = draft?.start && draft?.end && draft.start > draft.end;
  const amountError = draft ? recordAmountError(draft) : '';
  const minCents = filterAmountCents(filters.minAmount);
  const maxCents = filterAmountCents(filters.maxAmount);
  const orders = C.listOrders(filters.scope, submitted, db).filter(o => {
    if (filters.source && o.source !== filters.source) return false;
    if (minCents !== null || maxCents !== null) {
      const cents = orderAmountCents(o);
      if (cents === null || minCents !== null && cents < minCents || maxCents !== null && cents > maxCents) return false;
    }
    const minute = C.orderMinute(o);
    if (filters.start && minute < filters.start || filters.end && minute > filters.end) return false;
    return status === '全部' || C.invoiceStatus(o) === status;
  }).sort((a, b) => b.createdAt - a.createdAt);
  return React.createElement("div", {
    className: "screen"
  }, React.createElement(Nav, {
    title: "\u95E8\u5E97\u5F00\u7968\u8BA2\u5355\u8BB0\u5F55",
    back: () => {
      setSearch(initialRecordSearch);
      go('/invoicing');
    }
  }), React.createElement("div", {
    className: "search-area records-search"
  }, React.createElement(Search, {
    value: query,
    placeholder: "\u8F93\u5165\u8BA2\u5355\u7F16\u53F7",
    onChange: v => update(v ? {
      query: v
    } : {
      query: '',
      submitted: ''
    }),
    onSearch: v => update({
      submitted: v.trim()
    })
  }), React.createElement("button", {
    type: "button",
    className: "records-filter-trigger",
    "data-active": activeFilters,
    "aria-haspopup": "dialog",
    "aria-expanded": !!draft,
    "aria-label": activeFilters ? '筛选（已生效）' : '筛选',
    title: activeFilters ? '筛选（已生效）' : '筛选',
    onClick: () => setDraft({
      ...filters
    })
  }, React.createElement("svg", {
    width: "20",
    height: "20",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.7",
    strokeLinejoin: "round",
    "aria-hidden": "true",
    focusable: "false"
  }, React.createElement("path", {
    d: "M3 4.5h18l-7 8.25v6.1l-4 1.9v-8z"
  })))), React.createElement("div", {
    className: "filter-tabs",
    role: "tablist",
    "aria-label": "\u5F00\u7968\u72B6\u6001"
  }, ['全部', '未开票', '开票中', '已开票'].map(t => React.createElement("button", {
    role: "tab",
    "aria-selected": status === t,
    className: status === t ? 'active' : '',
    key: t,
    onClick: () => update({
      status: t
    })
  }, t))), React.createElement("div", {
    className: "records invoice-records"
  }, orders.map(o => React.createElement(InvoiceRecordCard, {
    key: o.id,
    o: o
  }))), !orders.length && React.createElement("div", {
    className: "empty"
  }, React.createElement("p", null, submitted || activeFilters ? '未找到符合条件的订单' : '暂无开票订单')), React.createElement(HotPopup, {
    visible: !!draft,
    onClose: () => setDraft(null)
  }, draft && React.createElement("div", {
    className: "qo-sheet record-filters"
  }, React.createElement("div", {
    className: "qo-sheet-head"
  }, React.createElement("h2", null, "\u7B5B\u9009\u5F00\u7968\u8BA2\u5355"), React.createElement("button", {
    onClick: () => setDraft(null)
  }, "\u53D6\u6D88")), React.createElement("label", {
    htmlFor: "record-start"
  }, "\u8BA2\u5355\u5F00\u59CB\u65F6\u95F4"), React.createElement("input", {
    id: "record-start",
    type: "datetime-local",
    step: "60",
    value: draft.start,
    onChange: e => setDraft({
      ...draft,
      start: e.target.value
    })
  }), React.createElement("label", {
    htmlFor: "record-end"
  }, "\u8BA2\u5355\u7ED3\u675F\u65F6\u95F4"), React.createElement("input", {
    id: "record-end",
    type: "datetime-local",
    step: "60",
    value: draft.end,
    onChange: e => setDraft({
      ...draft,
      end: e.target.value
    })
  }), badRange && React.createElement("p", {
    role: "alert"
  }, "\u7ED3\u675F\u65F6\u95F4\u4E0D\u80FD\u65E9\u4E8E\u5F00\u59CB\u65F6\u95F4"), React.createElement("fieldset", {
    className: "record-amount-range"
  }, React.createElement("legend", null, "\u8BA2\u5355\u91D1\u989D\uFF08\u5143\uFF09"), React.createElement("div", null, React.createElement("input", {
    "aria-label": "\u6700\u4F4E\u91D1\u989D",
    placeholder: "\u6700\u4F4E\u91D1\u989D",
    inputMode: "decimal",
    value: draft.minAmount,
    onChange: e => setDraft({
      ...draft,
      minAmount: e.target.value
    })
  }), React.createElement("span", null, "\u81F3"), React.createElement("input", {
    "aria-label": "\u6700\u9AD8\u91D1\u989D",
    placeholder: "\u6700\u9AD8\u91D1\u989D",
    inputMode: "decimal",
    value: draft.maxAmount,
    onChange: e => setDraft({
      ...draft,
      maxAmount: e.target.value
    })
  })), amountError && React.createElement("p", {
    role: "alert"
  }, amountError)), React.createElement("fieldset", null, React.createElement("legend", null, "\u8BA2\u5355\u6765\u6E90"), [['', '全部'], ...Object.entries(sourceLabels)].map(([value, label]) => React.createElement("label", {
    key: value
  }, React.createElement("input", {
    type: "radio",
    name: "record-source-filter",
    value: value,
    checked: draft.source === value,
    onChange: () => setDraft({
      ...draft,
      source: value,
      scope: 'store'
    })
  }), label))), draft.source === 'manual' && React.createElement("fieldset", null, React.createElement("legend", null, "\u624B\u52A8\u521B\u5EFA\u8BA2\u5355\u8303\u56F4"), [['store', '全门店'], ['device', '本机创建']].map(([value, label]) => React.createElement("label", {
    key: value
  }, React.createElement("input", {
    type: "radio",
    name: "record-scope-filter",
    value: value,
    checked: draft.scope === value,
    onChange: () => setDraft({
      ...draft,
      scope: value
    })
  }), label))), React.createElement("div", {
    className: "qo-actions"
  }, React.createElement(Button, {
    color: "outline",
    onClick: () => setDraft({
      ...emptyRecordFilters
    })
  }, "\u91CD\u7F6E"), React.createElement(Button, {
    disabled: !!badRange || !!amountError,
    onClick: () => {
      update({
        filters: draft
      });
      setDraft(null);
    }
  }, "\u786E\u5B9A")))));
}
const amountMessage = (value, optional = false) => optional && value === '' ? '' : !/^\d+(\.\d{1,2})?$/.test(value) || Number(value) <= 0 ? '请输入大于0的金额，最多两位小数' : '';
const quantityMessage = value => !/^\d+(\.\d+)?$/.test(value) || !Number.isFinite(Number(value)) || Number(value) <= 0 ? '数量须大于0' : '';
const numberMessage = value => C.textLength(value.trim()) > 36 ? '订单编号最多36个字符' : value.trim() && !/^[A-Za-z0-9]+$/.test(value.trim()) ? '订单编号仅支持英文字母和数字' : '';
const dateMessage = value => !/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(new Date(value + 'T00:00:00').getTime()) ? '请选择有效的订单日期' : value > C.date() ? '订单日期不能晚于今天' : '';
const orderMinuteError = value => {
  if (!/^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/.test(value)) return '请选择订单日期和时间';
  return dateMessage(value.slice(0, 10));
};
const invoiceNoteMessage = value => C.textLength(value) > 200 ? '发票备注最多200个字符' : '';
const receiptDateFormat = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'UTC',
  year: 'numeric',
  month: 'long',
  day: 'numeric'
});
function receiptExpiryDate(saleDate, days) {
  const start = Date.parse(saleDate + 'T00:00:00Z');
  if (!Number.isFinite(start) || !Number.isInteger(days) || days <= 0) return '';
  const end = new Date(start + days * 86400000);
  return Number.isFinite(end.getTime()) ? receiptDateFormat.format(end) : '';
}
function Receipt({
  o
}) {
  const amount = Number(C.money(C.total(o))).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  const {
    logo,
    qrExpireDays
  } = C.receiptSettings(o.brandId || C.STORES[o.store]?.brandId);
  const expiryDate = receiptExpiryDate(o.date, qrExpireDays);
  return React.createElement("div", {
    className: "receipt invoice-receipt"
  }, React.createElement("div", {
    className: "receipt-brand"
  }, React.createElement("img", {
    src: logo || 'assets/receipt-logo.png',
    alt: logo ? '品牌 Logo' : '收钱吧'
  }), !logo && React.createElement("div", null, "shouqianba.com")), React.createElement("div", {
    className: "receipt-instructions"
  }, React.createElement("p", null, "\u8BF7\u626B\u63CF\u4E0B\u65B9\u4E8C\u7EF4\u7801\uFF0C\u5F00\u5177\u7535\u5B50\u53D1\u7968"), React.createElement("p", {
    className: "receipt-english"
  }, "Please scan QR code for e-invoice")), React.createElement("div", {
    className: "receipt-invoice-amount"
  }, React.createElement("p", null, "\u672C\u6B21\u5F00\u7968\u91D1\u989D\uFF1A\xA5", amount), React.createElement("p", {
    className: "receipt-english"
  }, "Fapiao Amount: \xA5", amount)), React.createElement(QRImage, {
    order: o
  }), expiryDate && React.createElement("p", {
    className: "receipt-validity"
  }, "\u6709\u6548\u671F\u81F3", expiryDate), React.createElement("div", {
    className: "dashed"
  }), React.createElement("div", {
    className: "receipt-fields"
  }, React.createElement("p", null, "\u95E8\u5E97\u540D\u79F0\uFF1A", C.STORES[o.store].name), React.createElement("p", null, "\u95E8\u5E97\u7F16\u53F7\uFF1A", C.STORES[o.store].code || o.store), React.createElement("p", null, "\u8BA2\u5355\u7F16\u53F7\uFF1A", o.number), React.createElement("p", null, "\u8BBE\u5907\u7F16\u53F7\uFF1A", o.device || '—'), React.createElement("p", null, "\u8BA2\u5355\u65E5\u671F\uFF1A", C.orderMinute(o).replace('T', ' '))), React.createElement("div", {
    className: "receipt-support"
  }, "\u6536\u94B1\u5427\u63D0\u4F9B\u6280\u672F\u670D\u52A1\u652F\u6301\u3002"));
}
function ReceiptPage({
  o
}) {
  const receipt = React.createElement(Receipt, {
    o: o
  });
  return React.createElement(React.Fragment, null, React.createElement("div", {
    className: "screen"
  }, React.createElement(Nav, {
    title: "\u4E8C\u7EF4\u7801\u5C0F\u7968",
    back: () => go('/order/' + o.id)
  }), React.createElement("div", {
    className: "receipt-shell"
  }, receipt), React.createElement(Footer, null, React.createElement(Button, {
    onClick: () => window.print()
  }, "\u6253\u5370"))), ReactDOM.createPortal(React.createElement("div", {
    className: "print-visible"
  }, receipt), document.body));
}
const sumCents = lines => lines.reduce((sum, line) => sum + line.cents, 0);
const detailMoney = cents => (cents < 0 ? '−¥' : '¥') + C.money(Math.abs(cents));
function returnedQuantityLabel(item) {
  const quantity = Number(item.returned);
  if (!(quantity > 0)) return '';
  return quantity >= Number(item.quantity) ? '已退货' : `已退 ${quantity} ${item.unit}`;
}
function GoodsSection({
  goods,
  returned = false
}) {
  return React.createElement("section", {
    className: "section order-goods",
    "aria-label": returned ? '退换货商品' : '商品信息'
  }, React.createElement("h2", {
    className: "order-goods-heading"
  }, React.createElement("span", null, "\u5546\u54C1\u540D\u79F0"), React.createElement("span", null, "\u6570\u91CF"), React.createElement("span", null, "\u5C0F\u8BA1")), goods.map((item, i) => {
    const label = !returned || item.direction === 'charge' ? returnedQuantityLabel(item) : '';
    return React.createElement("div", {
      className: "sale-goods-line",
      key: i
    }, React.createElement("div", null, React.createElement("strong", null, item.name), label && React.createElement("small", null, label), item.spec && React.createElement("p", {
      className: "quiet"
    }, item.spec)), React.createElement("span", null, item.quantity, " ", item.unit), React.createElement("b", null, detailMoney(returned ? C.returnLineCents(item) : item.cents)));
  }));
}
function PaymentSection({
  payments,
  returned = false
}) {
  return React.createElement("section", {
    className: "section"
  }, React.createElement("h2", null, "\u4EA4\u6613\u65B9\u5F0F"), React.createElement("dl", {
    className: "kv-wrap"
  }, payments.map((p, i) => {
    const cents = returned ? C.returnLineCents(p) : p.cents;
    return React.createElement(KV, {
      key: i,
      label: p.name
    }, (cents > 0 ? '+' : '') + detailMoney(cents));
  })));
}
function RetailSaleSections({
  o,
  origin
}) {
  const {
    goods = [],
    payments = [],
    returns = []
  } = o.sale;
  const suffix = origin === 'query' ? '?from=query' : '';
  return React.createElement(React.Fragment, null, goods.length > 0 && React.createElement(GoodsSection, {
    goods: goods
  }), payments.length > 0 && React.createElement(PaymentSection, {
    payments: payments
  }), returns.length > 0 && React.createElement("section", {
    className: "section sale-link-section"
  }, React.createElement("button", {
    className: "order-action",
    onClick: () => go('/sale-returns/' + o.id + suffix)
  }, React.createElement("strong", null, "\u9000\u6362\u8D27\u8BA2\u5355"), React.createElement("span", null, returns.length, " \u7B14 \xB7 ", detailMoney(returns.reduce((sum, r) => sum + C.returnNetCents(r), 0)), " \u203A"))));
}
function SaleReturns({
  o,
  returnNo,
  origin
}) {
  const suffix = origin === 'query' ? '?from=query' : '';
  const listPath = '/sale-returns/' + o.id;
  const store = C.STORES[o.store];
  const returns = o.sale?.returns || [];
  const record = returns.find(r => encodeURIComponent(r.number) === returnNo);
  if (!record) return React.createElement("div", {
    className: "screen"
  }, React.createElement(Nav, {
    title: "\u9000\u6362\u8D27\u8BA2\u5355",
    back: () => go('/order/' + o.id)
  }), React.createElement("main", {
    className: "content"
  }, returns.map(r => React.createElement("button", {
    key: r.number,
    className: "record return-record",
    onClick: () => go(listPath + '/' + encodeURIComponent(r.number) + suffix)
  }, React.createElement("span", {
    className: "row"
  }, React.createElement("strong", null, r.number), React.createElement("b", null, detailMoney(C.returnNetCents(r)))), React.createElement("span", {
    className: "quiet"
  }, C.dateTime(new Date(r.at)).replace('T', ' '))))));
  return React.createElement("div", {
    className: "screen"
  }, React.createElement(Nav, {
    title: "\u9000\u6362\u8D27\u8BA2\u5355\u8BE6\u60C5",
    back: () => go(listPath + suffix)
  }), React.createElement("main", {
    className: "content order-detail-sections"
  }, React.createElement("section", {
    className: "section"
  }, React.createElement("h2", null, "\u8BA2\u5355\u4FE1\u606F"), React.createElement("dl", {
    className: "kv-wrap"
  }, React.createElement(KV, {
    label: "\u9000\u6362\u8D27\u5355\u53F7"
  }, record.number), React.createElement(KV, {
    label: "\u8BA2\u5355\u91D1\u989D"
  }, React.createElement("strong", null, detailMoney(C.returnNetCents(record)))), React.createElement(KV, {
    label: "\u539F\u8BA2\u5355\u53F7"
  }, o.number), React.createElement(KV, {
    label: "\u95E8\u5E97\u540D\u79F0"
  }, store.name), React.createElement(KV, {
    label: "\u95E8\u5E97\u53F7"
  }, store.code || o.store), React.createElement(KV, {
    label: "\u9000\u6362\u8D27\u65F6\u95F4"
  }, C.dateTime(new Date(record.at)).replace('T', ' ')))), record.goods?.length > 0 && React.createElement(GoodsSection, {
    goods: record.goods,
    returned: true
  }), record.payments?.length > 0 && React.createElement(PaymentSection, {
    payments: record.payments,
    returned: true
  })));
}
const recordStatusLabels = {
  '蓝票开票中': '开票中',
  '蓝票开票成功': '开票成功',
  '红票开票中': '红冲中',
  '红票开票成功': '已红冲',
  '红票开票失败': '红冲失败'
};
function RequestException({
  request
}) {
  const status = C.requestStatus(request);
  if (!['蓝票开票中', '红票开票中', '红票开票失败'].includes(status)) return null;
  const reason = typeof request.reason === 'string' && request.reason.trim();
  return reason ? React.createElement("span", {
    className: "request-exception"
  }, reason) : null;
}
function ApplicationList({
  o
}) {
  const requests = [...C.applicationRecords(o)].sort((a, b) => b.submittedAt - a.submittedAt);
  return React.createElement("section", {
    className: "section request-list"
  }, React.createElement("h2", null, "\u5F00\u7968\u8BB0\u5F55"), requests.length === 0 && React.createElement("p", {
    className: "quiet"
  }, "\u6682\u65E0\u5F00\u7968\u8BB0\u5F55"), requests.map(r => React.createElement("button", {
    key: r.id,
    className: "request-link",
    onClick: () => go('/application/' + o.id + '/' + r.id)
  }, React.createElement("span", {
    className: "request-copy"
  }, React.createElement("span", {
    className: "request-top"
  }, React.createElement("b", null, "\xA5 ", C.money(r.cents)), React.createElement("span", {
    className: r.redFailed ? 'danger-text' : ''
  }, recordStatusLabels[C.requestStatus(r)])), React.createElement("span", {
    className: "request-meta"
  }, "\u53D1\u8D77\u65F6\u95F4\uFF1A", React.createElement("time", null, C.dateTime(r.submittedAt).replace('T', ' '))), React.createElement(RequestException, {
    request: r
  })), React.createElement("span", {
    className: "request-chevron",
    "aria-hidden": "true"
  }))));
}
function ApplicationDetail({
  o,
  request: r
}) {
  const status = C.requestStatus(r);
  const updatedAt = C.requestStatusTime(o, r);
  const processing = status === '蓝票开票中' || status === '红票开票中';
  const queryResult = () => {
    C.tick();
    const latest = C.order(o.id);
    const request = latest && C.applicationRecords(latest).find(item => item.id === r.id);
    notify(request ? recordStatusLabels[C.requestStatus(request)] : '未找到这条开票记录');
  };
  return React.createElement("div", {
    className: "screen"
  }, React.createElement(Nav, {
    title: "\u5F00\u7968\u8BB0\u5F55\u8BE6\u60C5",
    back: () => go('/order/' + o.id)
  }), React.createElement("main", {
    className: "content"
  }, React.createElement("section", {
    className: "section"
  }, React.createElement("div", {
    className: "request-heading"
  }, React.createElement("h2", null, "\u57FA\u672C\u4FE1\u606F"), React.createElement("span", {
    className: r.redFailed ? 'danger-text' : ''
  }, recordStatusLabels[status])), React.createElement(RequestException, {
    request: r
  }), React.createElement("dl", {
    className: "kv-wrap"
  }, React.createElement(KV, {
    label: "\u7533\u8BF7\u91D1\u989D"
  }, React.createElement("strong", null, detailMoney(r.cents))), React.createElement(KV, {
    label: "\u53D1\u8D77\u65F6\u95F4"
  }, fmtTime(r.submittedAt)), React.createElement(KV, {
    label: "\u66F4\u65B0\u65F6\u95F4"
  }, updatedAt != null ? fmtTime(updatedAt) : '—'))), React.createElement("section", {
    className: "section"
  }, React.createElement("h2", null, "\u8D2D\u65B9\u4FE1\u606F"), React.createElement("dl", {
    className: "kv-wrap"
  }, React.createElement(KV, {
    label: "\u53D1\u7968\u62AC\u5934"
  }, r.buyer.title), r.buyer.type === 'company' && React.createElement(KV, {
    label: "\u8D2D\u65B9\u7A0E\u53F7"
  }, r.buyer.taxId), React.createElement(KV, {
    label: "\u63A5\u6536\u90AE\u7BB1"
  }, r.buyer.email))), React.createElement("section", {
    className: "section"
  }, React.createElement("h2", null, "\u5F00\u7968\u4FE1\u606F"), React.createElement("dl", {
    className: "kv-wrap"
  }, React.createElement(KV, {
    label: "\u9500\u65B9\u4E3B\u4F53"
  }, r.seller), React.createElement(KV, {
    label: "\u9500\u65B9\u7A0E\u53F7"
  }, r.sellerTaxNo), React.createElement(KV, {
    label: "\u53D1\u7968\u53F7\u7801"
  }, r.blue?.number), React.createElement(KV, {
    label: "\u53D1\u7968\u91D1\u989D"
  }, r.blue && detailMoney(r.blue.cents)), r.invoiceNote && React.createElement(KV, {
    label: "\u53D1\u7968\u5907\u6CE8"
  }, React.createElement("span", {
    className: "invoice-note-text"
  }, r.invoiceNote))))), processing && React.createElement(Footer, null, React.createElement(Button, {
    onClick: queryResult
  }, "\u67E5\u8BE2\u5F00\u7968\u7ED3\u679C")));
}
function OrderDetail({
  o,
  origin
}) {
  const unissued = !o.postSale?.full && !o.cancelled && !o.application && !o.invoice;
  const canResend = Boolean(C.resendableRequest(o));
  const status = C.invoiceStatus(o);
  const revoke = async () => {
    const approved = await dialog.confirm({
      title: o.invoice ? '确认整单退票？' : '撤销这笔订单？',
      content: o.invoice ? '确认后，本次申请已开具的发票将全额红冲。' : '撤销后，顾客将无法使用此订单二维码申请开票。',
      okText: o.invoice ? '确认退票' : '确认撤销',
      cancelText: o.invoice ? '暂不退票' : '暂不撤销'
    });
    if (approved) {
      try {
        C.cancel(o.id);
        notify(o.invoice ? '已提交整单退票' : '订单已撤销');
      } catch (e) {
        notify(e.message);
      }
    }
  };
  return React.createElement("div", {
    className: "screen"
  }, React.createElement(Nav, {
    title: "\u8BA2\u5355\u5F00\u7968\u8BE6\u60C5",
    back: () => go(origin === 'query' || origin === 'refund' ? '/query' : '/orders'),
    right: C.canEditOrder(o) ? React.createElement("button", {
      className: "nav-revoke",
      onClick: revoke
    }, "\u64A4\u9500") : null
  }), React.createElement("main", {
    className: "content order-detail-sections"
  }, status === '未开票' && React.createElement("section", {
    className: "section invoice-overview center"
  }, React.createElement("div", {
    className: "quiet"
  }, "\u5F00\u7968\u91D1\u989D"), React.createElement("div", {
    className: "big-amount amount"
  }, "\xA5", C.money(C.total(o))), o.postSale?.stage === 'neverIssued' && React.createElement("p", {
    className: "quiet"
  }, "\u65E0\u53EF\u5F00\u7968\u91D1\u989D"), unissued && React.createElement(React.Fragment, null, React.createElement(QRImage, {
    order: o
  }), React.createElement("p", {
    className: "quiet"
  }, "\u8BF7\u987E\u5BA2\u626B\u7801\u7533\u8BF7\u5F00\u7968"))), o.cancelled && (o.invoice || o.application) && o.refund?.status !== 'success' && React.createElement("div", {
    className: "hint"
  }, o.refund?.status === 'failed' ? '关联发票红冲失败，请联系品牌财务处理。' : o.refund ? '关联发票正在全额红冲，请稍后查看结果。' : o.application && !o.invoice ? '系统正在处理关联开票申请。如后续出票成功，将自动全额红冲。' : '订单开票二维码已失效。'), React.createElement("section", {
    className: "section"
  }, React.createElement("div", {
    className: "order-info-heading"
  }, React.createElement("h2", null, "\u8BA2\u5355\u4FE1\u606F"), React.createElement("span", {
    className: "order-source-tag"
  }, sourceLabels[o.source] || '来源未知'), React.createElement(Status, {
    o: o
  })), React.createElement("dl", {
    className: "kv-wrap"
  }, React.createElement(KV, {
    label: "\u8BA2\u5355\u7F16\u53F7"
  }, o.number), React.createElement(KV, {
    label: "\u8BA2\u5355\u91D1\u989D"
  }, React.createElement("strong", null, orderAmountText(o))), React.createElement(KV, {
    label: "\u95E8\u5E97\u540D\u79F0"
  }, C.STORES[o.store].name), React.createElement(KV, {
    label: "\u95E8\u5E97\u53F7"
  }, C.STORES[o.store].code || o.store), React.createElement(KV, {
    label: "\u8BA2\u5355\u65E5\u671F"
  }, C.orderMinute(o).replace('T', ' ')), React.createElement(KV, {
    label: "\u521B\u5EFA\u65F6\u95F4"
  }, fmtTime(o.createdAt)), o.source === 'sync' && o.note && React.createElement(KV, {
    label: "\u8BA2\u5355\u5907\u6CE8"
  }, o.note), o.invoiceNote && React.createElement(KV, {
    label: "\u53D1\u7968\u5907\u6CE8"
  }, React.createElement("span", {
    className: "invoice-note-text"
  }, o.invoiceNote)))), o.source === 'sync' && o.sale && React.createElement(RetailSaleSections, {
    o: o,
    origin: origin
  }), o.source !== 'sync' && React.createElement(GoodsSection, {
    goods: o.items.map(line => {
      const {
        name,
        spec,
        unit
      } = product(line.product, line.snapshot);
      return {
        name,
        spec,
        unit,
        quantity: line.quantity ?? 1,
        cents: line.cents,
        returned: line.returned
      };
    })
  }), React.createElement(ApplicationList, {
    o: o
  })), unissued && React.createElement(Footer, null, C.canEditOrder(o) && React.createElement(Button, {
    color: "outline",
    onClick: () => go('/edit/' + o.id)
  }, "\u4FEE\u6539"), React.createElement(Button, {
    onClick: () => go('/receipt/' + o.id)
  }, "\u6253\u5370\u4E8C\u7EF4\u7801")), canResend && React.createElement(Footer, null, o.source === 'manual' && React.createElement(Button, {
    color: "outline",
    onClick: revoke
  }, "\u6574\u5355\u9000\u7968"), React.createElement(Button, {
    onClick: () => go('/resend/' + o.id)
  }, "\u91CD\u53D1\u90AE\u4EF6")));
}
function ResendInvoice({
  o,
  request
}) {
  const previous = o.deliveries?.filter(d => d.invoiceNumber === request.blue.number).at(-1)?.email || request.buyer.email || '';
  const [email, setEmail] = useState(previous),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  const submit = () => {
    if (busy) return;
    setError('');
    setBusy(true);
    try {
      C.resend(o.id, email, request.blue.number);
      go('/order/' + o.id);
      notify('已提交重发邮件');
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  return React.createElement("div", {
    className: "screen"
  }, React.createElement(Nav, {
    title: "\u91CD\u53D1\u90AE\u4EF6",
    back: () => go('/order/' + o.id)
  }), React.createElement("main", {
    className: "content"
  }, React.createElement("section", {
    className: "section resend-form"
  }, React.createElement(FieldItem, {
    title: React.createElement("label", {
      htmlFor: "resend-email"
    }, "\u63A5\u6536\u90AE\u7BB1")
  }, React.createElement(Input, {
    id: "resend-email",
    type: "email",
    value: email,
    onChange: v => {
      setEmail(v);
      setError('');
    },
    placeholder: "\u8BF7\u8F93\u5165\u63A5\u6536\u90AE\u7BB1"
  })), error && React.createElement("div", {
    className: "inline-error",
    role: "alert"
  }, error))), React.createElement(Footer, null, React.createElement(Button, {
    onClick: submit,
    disabled: busy
  }, "\u786E\u8BA4\u53D1\u9001")));
}
function invoicePdf(o, red) {
  const {
    jsPDF
  } = window.jspdf;
  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a5'
  });
  pdf.addFileToVFS('invoice.ttf', window.INVOICE_FONT);
  pdf.addFont('invoice.ttf', 'InvoiceCJK', 'normal');
  pdf.setFont('InvoiceCJK');
  const ink = '#C92A2A',
    sign = red ? '-' : '';
  const tax = o.items.reduce((s, i) => s + Math.round(i.cents - i.cents / (1 + product(i.product, i.snapshot).rate)), 0);
  pdf.setFontSize(8);
  const noteLines = o.invoiceNote ? pdf.splitTextToSize('备注：' + o.invoiceNote, 182) : [];
  const itemPages = Math.ceil(o.items.length / 5);
  const pageCount = itemPages + Math.ceil(Math.max(0, noteLines.length - 3) / 26);
  for (let pageIndex = 0; pageIndex < pageCount; pageIndex++) {
    if (pageIndex) pdf.addPage();
    if (pageIndex >= itemPages) {
      const start = 3 + (pageIndex - itemPages) * 26;
      pdf.setFontSize(12);
      pdf.text('发票备注（续）', 14, 16);
      pdf.setFontSize(8);
      pdf.text(noteLines.slice(start, start + 26), 14, 24);
      pdf.text('第 ' + (pageIndex + 1) + ' / ' + pageCount + ' 页', 190, 141, {
        align: 'right'
      });
      continue;
    }
    pdf.setTextColor(ink);
    pdf.setDrawColor(ink);
    pdf.setFontSize(18);
    pdf.text('电子发票（普通发票）', 105, 18, {
      align: 'center'
    });
    pdf.setFontSize(8);
    pdf.text('演示票样', 190, 10, {
      align: 'right'
    });
    pdf.text('发票号码：' + (red ? o.refund.number || 'H' + o.invoice.number : o.invoice.number), 12, 30);
    pdf.text('开票日期：' + C.date(new Date(red ? o.refund.completedAt : o.invoice.issuedAt)), 132, 30);
    pdf.rect(10, 35, 190, 30);
    pdf.setFontSize(9);
    pdf.text('购买方：' + o.application.title, 14, 44);
    pdf.text('销售方：' + (o.seller || C.STORES[o.store].seller), 108, 44);
    pdf.setFontSize(7);
    pdf.text('纳税人识别号：' + (o.application.taxId || '—'), 14, 55);
    pdf.text('订单编号：' + (o.number || o.id), 108, 55);
    pdf.rect(10, 65, 190, 48);
    pdf.setFontSize(9);
    pdf.text('项目名称', 14, 73);
    pdf.text('规格型号', 75, 73);
    pdf.text('单位', 98, 73);
    pdf.text('数量', 115, 73);
    pdf.text('金额', 145, 73);
    pdf.text('税额', 180, 73);
    pdf.line(10, 77, 200, 77);
    o.items.slice(pageIndex * 5, pageIndex * 5 + 5).forEach((i, k) => {
      const p = product(i.product, i.snapshot),
        vat = Math.round(i.cents - i.cents / (1 + p.rate));
      pdf.text(p.name, 14, 84 + k * 6);
      pdf.text(p.spec || '—', 75, 84 + k * 6);
      pdf.text(p.unit, 98, 84 + k * 6);
      pdf.text(sign + String(i.quantity ?? 1), 115, 84 + k * 6);
      pdf.text(sign + C.money(i.cents - vat), 156, 84 + k * 6, {
        align: 'right'
      });
      pdf.text(sign + C.money(vat), 192, 84 + k * 6, {
        align: 'right'
      });
    });
    pdf.setFontSize(10);
    pdf.text('价税合计：' + sign + '¥' + C.money(C.total(o)), 14, 120);
    if (pageIndex === itemPages - 1 && noteLines.length) {
      pdf.setFontSize(8);
      pdf.text(noteLines.slice(0, 3), 14, 126);
    }
    pdf.setFontSize(7);
    pdf.text('仅供功能演示，非真实发票。', 14, 141);
    pdf.text('第 ' + (pageIndex + 1) + ' / ' + pageCount + ' 页', 190, 141, {
      align: 'right'
    });
    if (red) {
      pdf.setTextColor(ink);
      pdf.setFontSize(26);
      pdf.text('红字发票', 104, 108, {
        align: 'center'
      });
    }
  }
  return pdf;
}
function InvoicePreview({
  o,
  red,
  backPath
}) {
  const [blob, setBlob] = useState('');
  useEffect(() => {
    const pdf = invoicePdf(o, red),
      url = URL.createObjectURL(pdf.output('blob'));
    setBlob(url);
    return () => URL.revokeObjectURL(url);
  }, [o.id, o.invoice.number, red]);
  const tax = o.items.reduce((s, i) => s + Math.round(i.cents - i.cents / (1 + product(i.product, i.snapshot).rate)), 0),
    sign = red ? '-' : '';
  return React.createElement("div", {
    className: "screen"
  }, React.createElement(Nav, {
    title: red ? '红字发票' : '电子发票',
    back: () => go(backPath || '/order/' + o.id)
  }), React.createElement("main", {
    className: "content"
  }, React.createElement("div", {
    className: "invoice-sheet"
  }, React.createElement("div", {
    className: "row info"
  }, React.createElement("span", null, "\u7535\u5B50\u53D1\u7968"), React.createElement("span", null, "\u6F14\u793A\u7968\u6837")), React.createElement("h1", null, "\u7535\u5B50\u53D1\u7968\uFF08\u666E\u901A\u53D1\u7968\uFF09"), React.createElement("div", {
    className: "info"
  }, "\u53D1\u7968\u53F7\u7801\uFF1A", red ? o.refund.number || 'H' + o.invoice.number : o.invoice.number, React.createElement("br", null), "\u5F00\u7968\u65E5\u671F\uFF1A", C.date(new Date(red ? o.refund.completedAt : o.invoice.issuedAt)), React.createElement("br", null), "\u8D2D\u4E70\u65B9\uFF1A", o.application.title, React.createElement("br", null), "\u9500\u552E\u65B9\uFF1A", o.seller || C.STORES[o.store].seller), React.createElement("table", null, React.createElement("thead", null, React.createElement("tr", null, React.createElement("th", null, "\u9879\u76EE\u540D\u79F0"), React.createElement("th", null, "\u89C4\u683C\u578B\u53F7"), React.createElement("th", null, "\u5355\u4F4D"), React.createElement("th", null, "\u6570\u91CF"), React.createElement("th", null, "\u91D1\u989D"))), React.createElement("tbody", null, o.items.map((i, k) => React.createElement("tr", {
    key: k
  }, React.createElement("td", null, product(i.product, i.snapshot).name), React.createElement("td", null, product(i.product, i.snapshot).spec || '—'), React.createElement("td", null, product(i.product, i.snapshot).unit), React.createElement("td", null, sign, i.quantity ?? 1), React.createElement("td", null, sign, C.money(i.cents - Math.round(i.cents - i.cents / (1 + product(i.product, i.snapshot).rate)))))))), red && React.createElement("div", {
    className: "watermark"
  }, "\u7EA2\u5B57\u53D1\u7968"), React.createElement("div", {
    className: "info"
  }, "\u7A0E\u989D\uFF1A", sign, "\xA5", C.money(tax), React.createElement("br", null), "\u4EF7\u7A0E\u5408\u8BA1\uFF1A", sign, "\xA5", C.money(C.total(o))), o.invoiceNote && React.createElement("p", {
    className: "invoice-note-text"
  }, "\u5907\u6CE8\uFF1A", o.invoiceNote))), React.createElement(Footer, null, React.createElement(Button, {
    color: "outline",
    onClick: () => {
      if (blob) window.open(blob, '_blank');
    }
  }, "\u6253\u5F00 PDF"), React.createElement(Button, {
    onClick: () => invoicePdf(o, red).save((red ? '红字发票_' : '电子发票_') + o.id + '.pdf')
  }, "\u4E0B\u8F7D PDF")));
}
function App() {
  const [invoiceQuery, setInvoiceQuery] = useState(initialInvoiceQuery);
  const [recordSearch, setRecordSearch] = useState(initialRecordSearch);
  const db = useData(),
    [route, setRoute] = useState(location.hash.slice(1) || '/');
  useEffect(() => {
    const onRoute = () => {
      setRoute(location.hash.slice(1) || '/');
      (document.querySelector('.p3-view') || window).scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onRoute);
    return () => window.removeEventListener('hashchange', onRoute);
  }, []);
  const [pathname, params = ''] = route.split('?');
  const [, section, id, rev, role] = pathname.split('/'),
    o = db.orders.find(x => x.id === id && C.inBrand(x));
  const origin = ['query-order', 'refund-order'].includes(section) || new URLSearchParams(params).get('from') === 'query' ? 'query' : undefined;
  useEffect(() => {
    const review = document.body.classList.contains('p3-review') || document.referrer.includes('review.html');
    if (review && ['qr', 'order', 'query-order', 'refund-order'].includes(section) && o) window.parent.postMessage({
      type: 'invoice-active-order',
      id: o.id,
      rev: o.rev
    }, location.origin === 'null' ? '*' : location.origin);
  }, [route, o?.rev]);
  if (section === 'new' && !C.manualAvailable()) return React.createElement("div", {
    className: "screen"
  }, React.createElement(Nav, {
    title: "\u624B\u52A8\u5F55\u5355\u5F00\u7968",
    back: () => go('/invoicing')
  }), React.createElement("main", {
    className: "content"
  }, React.createElement("div", {
    className: "empty"
  }, React.createElement("p", null, "\u672C\u95E8\u5E97\u672A\u5F00\u901A\u624B\u52A8\u5F55\u5355\u5F00\u7968"))));
  if (section === 'invoicing') return React.createElement(InvoiceHome, {
    openNew: event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      go('/new');
      ReactDOM.flushSync(() => setRoute('/new'));
    }
  });
  if (section === 'query' || section === 'refund') return React.createElement(InvoiceQuery, {
    db: db,
    form: invoiceQuery,
    setForm: setInvoiceQuery
  });
  if (section === 'orders') return React.createElement(OrderList, {
    db: db,
    search: recordSearch,
    setSearch: setRecordSearch
  });
  const addMode = document.body.classList.contains('p3-review') ? db.demoSettings?.reviewAddPosition : 'bottom';
  if (section === 'new') return React.createElement(QuickOrder, {
    addMode: addMode,
    recordId: id === 'record' ? rev : undefined
  });
  if (!section) return React.createElement(Home, null);
  if (!o) return React.createElement("div", {
    className: "screen"
  }, React.createElement(Nav, {
    title: "\u7535\u5B50\u53D1\u7968",
    back: () => go(origin === 'query' ? '/query' : '/orders')
  }), React.createElement("div", {
    className: "not-found"
  }, "\u672A\u627E\u5230\u8FD9\u7B14\u8BA2\u5355"));
  if (section === 'sale-returns' && o.source === 'sync' && o.sale?.returns?.length) {
    return React.createElement(SaleReturns, {
      o: o,
      returnNo: rev,
      origin: origin
    });
  }
  if (section === 'application') {
    const request = C.applicationRecords(o).find(r => r.id === rev);
    if (!request) return React.createElement(OrderDetail, {
      o: o,
      origin: origin
    });
    if ((role === 'blue' || role === 'red') && request[role]) {
      const preview = {
        ...o,
        items: request.items,
        invoiceNote: request.invoiceNote || '',
        seller: request.seller,
        application: request.buyer,
        invoice: request.blue,
        refund: request.red && {
          number: request.red.number,
          completedAt: request.red.issuedAt
        }
      };
      return React.createElement(InvoicePreview, {
        key: request[role].number,
        o: preview,
        red: role === 'red',
        backPath: '/application/' + o.id + '/' + rev
      });
    }
    return React.createElement(ApplicationDetail, {
      o: o,
      request: request
    });
  }
  if (section === 'edit') return C.canEditOrder(o) ? React.createElement(QuickOrder, {
    addMode: addMode,
    key: o.id,
    order: o,
    origin: origin,
    recordId: rev === 'record' || rev === 'item' ? role : undefined
  }) : React.createElement(OrderDetail, {
    o: o,
    origin: origin
  });
  if (section === 'resend') {
    const request = C.resendableRequest(o);
    return request ? React.createElement(ResendInvoice, {
      key: request.blue.number,
      o: o,
      request: request
    }) : React.createElement(OrderDetail, {
      o: o,
      origin: origin
    });
  }
  if (section === 'qr') return React.createElement(OrderDetail, {
    o: o,
    origin: origin
  });
  if (section === 'query-order' || section === 'refund-order') return React.createElement(OrderDetail, {
    o: o,
    origin: "query"
  });
  if (section === 'order') return React.createElement(OrderDetail, {
    o: o,
    origin: origin
  });
  if (section === 'receipt') return !o.postSale?.full && !o.cancelled && !o.application ? React.createElement(ReceiptPage, {
    o: o
  }) : React.createElement(OrderDetail, {
    o: o,
    origin: origin
  });
  if (section === 'invoice') return o.invoice && (rev !== 'red' || o.refund?.status === 'success') ? React.createElement(InvoicePreview, {
    key: o.id + '/' + rev,
    o: o,
    red: rev === 'red'
  }) : React.createElement(OrderDetail, {
    o: o,
    origin: origin
  });
  return React.createElement(Home, null);
}
ReactDOM.createRoot(document.getElementById('root')).render(React.createElement(App, null));
})();
