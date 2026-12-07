function InlineOrderInfo({info, setInfo, errors, initialTime}) {
  const [expanded, setExpanded] = useState(false);
  const [scan, setScan] = useState(false);
  const [scanError, setScanError] = useState('');
  const update = (key,value) => setInfo(previous => ({...previous,[key]:value}));
  const scanResult = raw => {
    const problem = numberMessage(raw);
    setScan(false);
    setScanError(problem);
    if (!problem) update('number', raw.trim());
  };
  const today = C.date();
  const summary = [];
  if (errors.date) summary.push('订单日期待修正');
  else if (info.date !== initialTime) {
    const [dayPart,time] = info.date.split('T');
    const [year,month,day] = dayPart.split('-');
    summary.push((year === today.slice(0,4) ? '' : year+'年') + Number(month)+'月'+Number(day)+'日 '+time);
  }
  return <section className="qo-order-info" aria-label="订单信息">
    <h2>订单信息</h2>
    <div className="qo-inline-field">
      <label htmlFor="qo-number">订单编号</label>
      <div className="qo-number-box">
        <input id="qo-number" value={info.number} placeholder="选填，可扫描小票" autoComplete="off"
          aria-invalid={!!errors.number} onChange={e => {setScanError(''); update('number',e.target.value);}}/>
        <button aria-label="扫码输入订单编号" onClick={() => setScan(true)}>{glyph('bi-b-scan')}</button>
      </div>
    </div>
    {(scanError || errors.number) && <p role="alert">{scanError || errors.number}</p>}
    <div id="qo-extra" hidden={!expanded}>
      <div className="qo-inline-field"><label htmlFor="qo-date">订单日期</label>
        <input id="qo-date" type="datetime-local" step="60" value={info.date} max={today+'T23:59'} aria-invalid={!!errors.date}
          onChange={e => update('date',e.target.value)}/></div>
      {errors.date && <p role="alert">{errors.date}</p>}
    </div>
    <button className="qo-more-info" aria-label="更多订单信息" aria-expanded={expanded} aria-controls="qo-extra"
      onClick={() => setExpanded(value => !value)}>
      <span>{expanded ? '收起更多订单信息' : summary.join(' · ') || '更多订单信息'}</span><i aria-hidden="true"/>
    </button>
    <OrderCodeScanner visible={scan} onClose={() => setScan(false)} onScan={scanResult}/>
  </section>;
}

function normalizeAmountInput(raw) {
  const ascii = raw.replace(/[０-９．，]/g, char => String.fromCharCode(char.charCodeAt(0) - 0xfee0));
  return ascii.replace(',', '.').replace(/^\./, '0.').replace(/^0+(?=\d)/, '');
}

function RecordedItemEditor({row, projects, onCancel, onDelete, onSave}) {
  const [draft, setDraft] = useState(() => ({...row}));
  const update = (field, value) => setDraft(previous => ({...previous, [field]:value}));
  const amountError = draft.amount.length > 12 ? '金额最多12个字符' : amountMessage(draft.amount);
  const quantityError = quantityMessage(draft.quantity);
  return <div className="quick-order qo-record-editor">
    <Nav title="编辑已添加商品" back={onCancel}/>
    <main className="qo-edit-fields">
      <label htmlFor="record-project">开票商品</label>
      <select id="record-project" value={draft.product} onChange={e => setDraft(previous => ({...previous, product:e.target.value, snapshot:undefined}))}>
        {!projects.some(p => p.id === row.product) && <option value={row.product}>{product(row.product,row.snapshot).name}</option>}
        {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
      <label htmlFor="record-quantity">数量（{product(draft.product).unit}）</label>
      <input id="record-quantity" inputMode="decimal" value={draft.quantity} onChange={e => update('quantity',e.target.value)} />
      {quantityError && <p role="alert">{quantityError}</p>}
      <label htmlFor="record-amount">商品总价（元）</label>
      <input id="record-amount" inputMode="decimal" value={draft.amount} onFocus={e => e.currentTarget.select()}
        onChange={e => update('amount',normalizeAmountInput(e.target.value))} />
      {amountError && <p role="alert">{amountError}</p>}
    </main>
    <div className="qo-edit-actions">
      <Button color="outline" className="qo-delete-record" onClick={onDelete}>删除</Button>
      <Button disabled={!!(quantityError || amountError)} onClick={() => onSave(draft)}>保存修改</Button>
    </div>
  </div>;
}

function CurrentQuantity({value, unit, onChange}) {
  const [open, setOpen] = useState(false);
  const group = React.useRef(null);
  const badge = React.useRef(null);
  const original = React.useRef(value);
  const error = quantityMessage(value);
  const step = delta => {
    // Preserve the fractional digits when changing the whole-unit count.
    const [whole, fraction] = value.split('.');
    const next = String(BigInt(whole) + BigInt(delta));
    onChange(fraction ? next + '.' + fraction : next);
  };
  const close = () => {
    ReactDOM.flushSync(() => setOpen(false));
    badge.current?.focus({preventScroll:true});
  };
  if (!open) return <button ref={badge} type="button" className="qo-quantity" aria-expanded={false}
    aria-label={'修改数量，当前 '+value+' '+unit}
    onPointerDown={e=>{if(e.button===0)e.preventDefault();}} onClick={() => {
      original.current = value;
      ReactDOM.flushSync(() => setOpen(true));
      group.current?.focus({preventScroll:true});
    }}><span>×{value} {unit}</span></button>;
  return <div className="qo-qty-editor" ref={group} tabIndex={-1} role="group" aria-label="调整商品数量"
    onBlur={e => {if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget) && !error) setOpen(false);}}
    onKeyDown={e => {
      if (e.key === 'Escape') {onChange(original.current); close();}
      if (e.key === 'Enter' && e.target.tagName === 'INPUT' && !error) {e.preventDefault(); close();}
    }}>
    <div className="qo-stepper" onPointerDown={e=>{
      if(e.button===0 && e.target.closest('button'))e.preventDefault();
    }}>
      <button type="button" aria-label="减少数量" disabled={!!error || Number(value) <= 1} onClick={() => step(-1)}>−</button>
      <label><input aria-label="当前商品数量" inputMode="decimal" value={value} aria-invalid={!!error}
        onFocus={e => e.target.select()} onChange={e => onChange(e.target.value.replace(/[０-９．]/g, c => String.fromCharCode(c.charCodeAt(0)-0xfee0)))}/>
        <small>{unit}</small></label>
      <button type="button" aria-label="增加数量" disabled={!!error} onClick={() => step(1)}>＋</button>
    </div>
    {error && <small role="alert">{error}</small>}
  </div>;
}

function CurrentItemInput({selected, selectedProject, inputId, onReplace, onQuantity, amountField, changeAmount, setPreviewKeys}) {
  return <section className="qo-current-item" aria-label="当前开票商品">
          <div className="qo-item-head">
            {onReplace ? <button className="qo-project" aria-label={'更换开票商品：'+selectedProject.name} onClick={onReplace}>{selectedProject.name}<span>⌄</span></button> : <strong className="qo-project">{selectedProject.name}</strong>}
            <CurrentQuantity key={selected.lineId} value={selected.quantity} unit={selectedProject.unit} onChange={quantity => onQuantity(quantity)}/>
          </div>
          <div className="qo-money">
            <label htmlFor={inputId}>商品总价</label>
            <span className={'qo-amount-entry' + (selected.amount.length > 8 ? ' long' : '')}>
              <small aria-hidden="true">¥</small>
              <input ref={amountField} id={inputId} aria-label="商品总价" type="text" inputMode="decimal"
                enterKeyHint="done" autoComplete="off" autoFocus placeholder="0.00" value={selected.amount}
                onPointerUp={e => {if (e.pointerType === 'mouse' && e.currentTarget.closest('.p3-app')) setPreviewKeys(true);}}
                onChange={e => changeAmount(e.target.value)}
                onBlur={e => {
                  if (!e.relatedTarget?.closest?.('.quick-order button, .qo-compose button, .qo-qty-editor')) setPreviewKeys(false);
                  if (selected.amount.endsWith('.')) changeAmount(selected.amount.slice(0,-1));
                }}
                onKeyDown={e => {if (e.key === 'Enter') {e.preventDefault(); e.currentTarget.blur();}}}/>
              {selected.amount !== '' && <button type="button" className="qo-clear-amount" aria-label="清空当前商品金额"
                onMouseDown={e => e.preventDefault()} onClick={() => {
                  changeAmount('');
                  amountField.current?.focus({preventScroll:true});
                }}>
                <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
                  <circle cx="10" cy="10" r="8" fill="currentColor"/>
                  <path d="m7 7 6 6m0-6-6 6" stroke="white" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
              </button>}
            </span>
          </div>
        </section>;
}

function AmountKeys({amountField, changeAmount, setPreviewKeys}) {
  const pressPreviewKey = key => {
    const input = amountField.current;
    if (!input) return;
    let start = input.selectionStart, end = input.selectionEnd;
    const insert = key === '退格' ? '' : key;
    if (!insert && start === end) start = Math.max(0,start - 1);
    const next = input.value.slice(0,start) + insert + input.value.slice(end);
    let value;
    ReactDOM.flushSync(() => { value = changeAmount(next); });
    input.focus({preventScroll:true});
    if (value !== null) {
      const caret = Math.max(0,start + insert.length + value.length - next.length);
      input.setSelectionRange(caret,caret);
    }
  };
  return <div className="qo-preview-keys" role="group" aria-label="金额键盘"
          onBlur={e => {if (!e.currentTarget.contains(e.relatedTarget) && e.relatedTarget !== amountField.current) setPreviewKeys(false);}}>
          {['1','2','3','4','5','6','7','8','9','.','0','退格'].map(key =>
            <button key={key} type="button"
              aria-label={key} onMouseDown={e => e.preventDefault()} onClick={() => pressPreviewKey(key)}>
              {key === '退格' ? '⌫' : key}
            </button>)}
        </div>;
}

function ProductOptions({projects,onSelect}) {
  return projects.map(p => <button className="qo-option" key={p.id} onClick={() => onSelect(p)}>
    <span>{p.name}</span><small>{p.unit}</small><span aria-hidden="true">›</span></button>);
}

function acceptedAmount(raw) {
  const value=normalizeAmountInput(raw);
  return value === '' || (value.length<=12 && /^\d+(\.\d{0,2})?$/.test(value)) ? value : null;
}

function ProductEntrySheet({projects, initial, onCancel, onSave}) {
  const [draft,setDraft]=useState(()=>({
    product:initial?.product || (projects.length===1 ? projects[0].id : ''),
    quantity:initial?.quantity ?? '1', amount:initial?.amount ?? ''
  }));
  const [choosing,setChoosing]=useState(!draft.product);
  const [previewKeys,setPreviewKeys]=useState(false);
  const amountField=React.useRef(null);
  const item=projects.find(p=>p.id===draft.product);
  const changeAmount=raw=>{
    const amount=acceptedAmount(raw);
    if(amount!==null)setDraft(prev=>({...prev,amount}));
    return amount;
  };
  const selectProduct=p=>{
    ReactDOM.flushSync(()=>{
      setDraft(prev=>({...prev,product:p.id}));
      setChoosing(false);
    });
    amountField.current?.focus();amountField.current?.select();
  };
  if(choosing || !item)return <div className="qo-sheet">
    <div className="qo-sheet-head"><h2>选择开票商品</h2><button onClick={onCancel}>取消</button></div>
    <ProductOptions projects={projects} onSelect={selectProduct}/>
  </div>;
  return <div className="qo-compose" onClickCapture={e=>{
    if(e.target.closest('button') && !e.target.closest('.qo-preview-keys, .qo-clear-amount'))setPreviewKeys(false);
  }}>
    <div className="qo-sheet-head"><h2>添加开票商品</h2><button onClick={onCancel}>取消</button></div>
    <CurrentItemInput selected={draft} selectedProject={item} inputId="compose-amount" amountField={amountField}
      onReplace={projects.length>1 ? ()=>setChoosing(true) : null}
      onQuantity={quantity=>setDraft(prev=>({...prev,quantity}))} changeAmount={changeAmount} setPreviewKeys={setPreviewKeys}/>
    {previewKeys && <AmountKeys amountField={amountField} changeAmount={changeAmount} setPreviewKeys={setPreviewKeys}/>}
    <Button disabled={!!quantityMessage(draft.quantity) || !!amountMessage(draft.amount)} onClick={()=>onSave(draft)}>保存商品</Button>
  </div>;
}

function QuickOrder({recordId, order=null, origin, addMode='bottom'}) {
  const inlineAdd=addMode==='inline', popupAdd=addMode==='popup';
  const formPath = order ? '/edit/' + order.id : '/new';
  const detailPath = order && (origin === 'query' ? '/query-order/' : '/order/') + order.id;
  const [originalRev] = useState(order?.rev);
  const projects = C.projects();
  const nextLineId = React.useRef(0);
  const makeLine = p => ({lineId:nextLineId.current++, product:p.id, amount:'', quantity:'1', recorded:false});
  const [initialRows] = useState(() => {
    if (!order) return projects.length === 1 ? [makeLine(projects[0])] : [];
    return order.items.map(item => ({
      lineId:nextLineId.current++, product:item.product, amount:C.money(item.cents),
      quantity:String(item.quantity ?? 1), recorded:true, snapshot:item.snapshot
    }));
  });
  const [rows, setRows] = useState(initialRows);
  const deletedRecordId = React.useRef(null);
  const editingRecord = rows.find(row => row.recorded && String(row.lineId) === recordId);
  useEffect(() => {
    if (recordId === undefined) deletedRecordId.current=null;
    else if (!editingRecord && deletedRecordId.current !== recordId) location.replace('#'+formPath+(origin === 'query' ? '?from=query' : ''));
  }, [recordId, editingRecord, formPath, origin]);
  const active = rows.findIndex(row => !row.recorded);
  const [panel, setPanel] = useState('');
  const [initialTime] = useState(() => C.dateTime());
  const [initialInfo] = useState(() => order
    ? {number:order.number, date:C.orderMinute(order), invoiceNote:order.invoiceNote || ''}
    : {number:'', date:initialTime, invoiceNote:''});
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
  const orderRows = rows.filter(row => row.recorded || (!popupAdd && Number(row.amount) !== 0));
  const total = orderRows.reduce((sum, row) => sum + Math.round(Number(row.amount) * 100), 0);
  const validItems = orderRows.length > 0 && orderRows.every(row => !amountMessage(row.amount) && !quantityMessage(row.quantity));
  useEffect(()=>{
    setPreviewKeys(false);
    setPanel(popupAdd && selected?.amount ? 'compose' : '');
  },[addMode]);
  const saveComposedLine = fields => {
    const line = {...fields,lineId:selected?.lineId ?? nextLineId.current++,recorded:true};
    setRows(previous=>[...previous.filter(row=>row.recorded),line]);
    setPanel('');
  };
  const canAdd = projects.length > 0 && validItems && orderRows.length === rows.length;
  const infoErrors = {number:numberMessage(info.number), date:orderMinuteError(info.date), invoiceNote:invoiceNoteMessage(info.invoiceNote)};
  const canCreate = validItems && !Object.values(infoErrors).some(Boolean);
  const changeRow = (patch, index = active) => setRows(previous => previous.map((r, i) => i === index ? {...r, ...patch} : r));
  React.useLayoutEffect(() => {
    if (previewKeys) amountField.current?.scrollIntoView({block:'nearest'});
  }, [previewKeys, active]);
  // Commit the selected row and close its modal before focusing inside the tap gesture.
  const editAmount = updateSelection => {
    ReactDOM.flushSync(() => {
      updateSelection();
      setPanel('');
    });
    amountField.current?.focus();
    amountField.current?.select();
  };
  const choose = p => editAmount(() => {
    if (panel === 'replace') changeRow({product:p.id});
    else {
      const added = makeLine(p);
      setRows(previous => [...previous.map(row => row.recorded ? row : {...row, recorded:true}), added]);
    }
  });
  const addProduct = () => {
    if (projects.length === 1) choose(projects[0]);
    else setPanel('add');
  };
  const deleteRecordedLine = async row => {
    const item = product(row.product,row.snapshot);
    const confirmed = await dialog.confirm({
      title:'删除' + item.name + '？',
      content:row.quantity + ' ' + item.unit + ' · ¥' + C.money(Math.round(Number(row.amount) * 100)),
      okText:'删除', cancelText:'保留'
    });
    if (!confirmed) return;
    if (recordId === String(row.lineId)) {
      deletedRecordId.current=recordId;
      history.back();
    }
    setRows(previous => previous.filter(r => r.lineId !== row.lineId));
  };
  const changeAmount = (raw, index = active) => {
    const value=acceptedAmount(raw);
    if(value!==null)changeRow({amount:value},index);
    return value;
  };
  const saveOrder = async () => {
    if (!canCreate || saving.current) return;
    saving.current = true;
    try {
      const route = location.hash;
      const confirmed = await dialog.confirm({
        title:order ? '确认保存修改？' : '确认创建开票订单？',
        content:'共 ' + orderRows.length + ' 行商品，开票金额 ¥' + C.money(total) + (order ? '。保存后原开票二维码失效，请将新码交给顾客。' : ''),
        cancelText:'继续编辑', okText:order ? '确认保存' : '确认创建'
      });
      if (!confirmed || location.hash !== route) return;
      const commitOrder = () => C.save({...info, date:info.date.slice(0,10), time:info.date.slice(11), items:orderRows.map(row => ({
        product:row.product, quantity:Number(row.quantity), cents:Math.round(Number(row.amount)*100)
      }))},order?.id,originalRev);
      const saved = navigator.locks ? await navigator.locks.request(C.KEY+'-save',commitOrder) : commitOrder();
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
    if (!changed || await dialog.confirm({
      title:order ? '放弃本次修改？' : '放弃本次建单？',
      content:'未保存的商品和订单信息将丢失。', okText:'放弃', cancelText:'继续填写'
    })) go(detailPath || '/invoicing');
  };
  const addButton = <button className="qo-add" disabled={!canAdd} onClick={addProduct}>＋ 添加商品</button>;
  const records = rows.filter(row => row.recorded).reverse();
  const lineList = () => <div className="qo-lines" aria-label="已录商品">
    <div className="qo-lines-heading"><span>商品</span><span>数量</span><span>小计</span></div>
    {records.map(row => {
      const item = product(row.product,row.snapshot);
      return <div className="qo-recorded-line" key={row.lineId}>
        <button type="button" className="qo-line-edit" onClick={() => go(formPath+'/record/'+row.lineId)}>
          <b>{item.name}</b><small>{row.quantity} {item.unit}</small>
          <strong>{amountMessage(row.amount) ? '待填金额' : '¥' + C.money(Math.round(Number(row.amount)*100))}</strong>
        </button>
        <button type="button" className="qo-line-delete" aria-label={'删除'+item.name+'，小计'+C.money(Math.round(Number(row.amount)*100))+'元'} onClick={()=>deleteRecordedLine(row)}>删除</button>
      </div>;
    })}
  </div>;
  return <div ref={screen}><div className="quick-order" hidden={!!editingRecord} onClickCapture={e => {
    if (e.target.closest('button') && !e.target.closest('.qo-preview-keys, .qo-clear-amount')) setPreviewKeys(false);
  }}>
    <Nav title={order ? '修改订单' : '手动录单开票'} back={back}/>
    {popupAdd && <div className="qo-pinned-add"><Button disabled={!projects.length} onClick={()=>setPanel('compose')}>＋ 添加商品</Button></div>}
    <main className="qo-entry-sections">
      <section className={'qo-project-section' + (rows.length ? '' : ' qo-first')} aria-label="开票商品">
      {popupAdd ? <>
        {records.length>0 && lineList()}
        {!projects.length && <p className="quiet">本门店暂无可用开票商品</p>}
      </> : !rows.length ? (projects.length ? <button type="button" className="qo-select-first" aria-haspopup="dialog"
        onClick={addProduct}>选择开票商品<span aria-hidden="true">›</span></button>
        : <p className="quiet">本门店暂无可用开票商品</p>) : <>
        {selected && <CurrentItemInput selected={selected} selectedProject={selectedProject} inputId="qo-amount"
          onReplace={projects.length>1 ? ()=>setPanel('replace') : null} onQuantity={quantity=>changeRow({quantity})}
          amountField={amountField} changeAmount={changeAmount} setPreviewKeys={setPreviewKeys}/>}
        {inlineAdd && addButton}
        {records.length > 0 && lineList()}
      </>}
      </section>
      <InlineOrderInfo initialTime={initialTime} info={info} setInfo={setInfo} errors={infoErrors}/>
      <section className="qo-order-info qo-invoice-note">
        <h2><label htmlFor="qo-invoice-note">发票备注</label></h2>
        <textarea id="qo-invoice-note" rows={2} value={info.invoiceNote} placeholder="选填，内容将显示在发票票面"
          aria-invalid={!!infoErrors.invoiceNote} onChange={e=>setInfo({...info,invoiceNote:e.target.value})}/>
        {infoErrors.invoiceNote && <p role="alert">{infoErrors.invoiceNote}</p>}
      </section>
    </main>
    {(popupAdd || rows.length > 0) && <div className="qo-dock">
        {!popupAdd && previewKeys && !panel && <AmountKeys amountField={amountField} changeAmount={changeAmount} setPreviewKeys={setPreviewKeys}/>}
        <div className={inlineAdd || popupAdd ? "qo-actions qo-submit-only" : "qo-actions"}>
        {!inlineAdd && !popupAdd && addButton}
        <button className="qo-submit" disabled={!canCreate} onClick={saveOrder}><span>{order ? '保存修改' : '创建订单'}</span><span className="qo-submit-total">¥{C.money(total)}</span></button>
        </div>
      </div>}
    <HotPopup visible={popupAdd && panel==='compose'} onClose={()=>setPanel('')}>
      {popupAdd && panel==='compose' && <ProductEntrySheet projects={projects} initial={selected} onSave={saveComposedLine} onCancel={()=>setPanel('')}/>}
    </HotPopup>
    <HotPopup visible={panel === 'add' || panel === 'replace'} onClose={() => setPanel('')}>
      <div className="qo-sheet"><div className="qo-sheet-head"><h2>{!rows.length ? '选择开票商品' : panel === 'replace' ? '更换开票商品' : '添加开票商品'}</h2><button onClick={() => setPanel('')}>取消</button></div>
        <ProductOptions projects={projects} onSelect={choose}/>
      </div>
    </HotPopup>

    </div>
    {editingRecord && <RecordedItemEditor key={editingRecord.lineId} row={editingRecord} projects={projects}
      onDelete={()=>deleteRecordedLine(editingRecord)} onCancel={() => history.back()} onSave={draft => {
        setRows(previous => previous.map(row => row.lineId === draft.lineId ? draft : row));
        history.back();
      }}/>}
  </div>;
}
