const { useState, useEffect, useMemo } = React;
const { Button, NavBar, FieldItem, Input, Icon, HotPopup, HotDatePicker, Search, dialog, toast } = window.MetaPOS;
const C = window.DemoCore;
const product = (id,snapshot) => snapshot || C.getProject(id);
const fmtTime = t => new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(t).replaceAll('/', '-');
const notify = message => toast.show({ message });
const go = path => {
  const [current,params='']=location.hash.slice(1).split('?');
  const fromQuery=/^\/(query-order|refund-order)\//.test(current)||new URLSearchParams(params).get('from')==='query';
  if(fromQuery&&path.startsWith('/order/'))path=path.replace('/order/','/query-order/');
  if(fromQuery&&/^\/(edit|receipt|resend|invoice|application)\//.test(path)&&!path.includes('?'))path+='?from=query';
  location.hash=path;(document.querySelector('.p3-view') || window).scrollTo(0,0);
};
// QR carries order identity in this local Demo; production uses the existing consumer application entry.
const qrPayload = o => JSON.stringify({ scene: 'retail-invoice', orderId: o.id, revision: o.rev });
function glyph(name, size = 20) { return <Icon name={name} fontSize={size} />; }
function useData() {
  const [db, setDb] = useState(C.read);
  useEffect(() => {
    const update = () => setDb(C.read());
    window.addEventListener('storage', update); window.addEventListener('invoice-data', update);
    const timer = setInterval(() => C.tick(), 500);
    return () => { clearInterval(timer); window.removeEventListener('storage', update); window.removeEventListener('invoice-data', update); };
  }, []);
  return db;
}
function Nav({ title, back, right }) { return <div className="nav"><NavBar fixed={false} perch={false} onBack={back} right={right}>{title}</NavBar></div>; }
function Footer({ children }) { return <div className="footer">{children}</div>; }
function KV({ label, children }) { return <div className="kv"><dt>{label}</dt><dd>{children || '—'}</dd></div>; }
function Status({ o }) {
  const status = C.invoiceStatus(o);
  return <span className="order-status-tag" data-status={status}>{status}</span>;
}
const sourceLabels = {manual:'手动创建', sync:'商家系统同步'};
function orderAmountCents(o) {
  const goods = o.source === 'sync' ? o.sale?.goods : o.items;
  return goods ? sumCents(goods) : null;
}
function orderAmountText(o) {
  const cents = orderAmountCents(o);
  return cents === null ? '—' : detailMoney(cents);
}
function InvoiceRecordCard({o,detailPrefix='/order/',showLocation=false}) {
  return <button className="record invoice-record-card" onClick={()=>go(detailPrefix+o.id)}>
    <span className="record-heading">
      <span className="record-title"><strong>{o.number || '—'}</strong></span>
      <Status o={o}/>
    </span>
    {showLocation && <span className="record-location">{C.STORES[o.store]?.name || o.store} · {C.STORES[o.store]?.code || o.store}{(o.sale?.register || o.device) && ' · '+(o.sale?.register || o.device)}</span>}
    <span className="record-summary"><span>订单金额</span><b>{orderAmountText(o)}</b>
      <span>订单日期</span><time>{C.orderMinute(o).replace('T',' ')}</time>
      <span>订单来源</span><span>{sourceLabels[o.source] || '来源未知'}</span></span>
  </button>;
}
function QRImage({ order }) {
  const uri = useMemo(() => {
    const qr = qrcode(0, 'M'); qr.addData(qrPayload(order)); qr.make(); return qr.createDataURL(5, 4);
  }, [order.id, order.rev]);
  return <img className="qr-image" src={uri} alt="订单开票申请二维码" />;
}
function Home() {
  const unavailable = () => notify('请进入电子发票办理开票业务');
  const currentStore=C.activeStore();
  return <div className="pos-home">
    <div className="pos-hero" role="img" aria-label={(currentStore?.name||'门店')+'，门店编号 '+(currentStore?.code||currentStore?.id||'')}><div className="pos-pending-title">待处理订单</div></div>
    <div className="pos-empty">{glyph('bi-b-order', 44)}<div>暂无订单，点击刷新</div></div>
    <section className="pos-section"><h2>门店收银</h2><div className="pos-grid">
      {[['收款','bi-b-pay'],['退款','bi-c-after'],['账本','bi-b-list'],['结算','bi-financial-center'],['门店交易统计','bi-transaction-report']].map(([name, icon]) => <button className="pos-tile" onClick={unavailable} key={name}><span className="icon-tile">{glyph(icon, 28)}</span><span>{name}</span></button>)}
    </div></section>
    <section className="pos-section"><h2>门店应用</h2><div className="pos-grid">
      <button className="pos-tile" onClick={unavailable}><span className="icon-tile">{glyph('bi-c-wallet-fill', 28)}</span><span>礼品卡</span></button>
      {C.entryVisible()&&<button className="pos-tile invoice-entry" onClick={() => go('/invoicing')}><span className="icon-tile">{glyph('bi-b-note', 28)}</span><span>电子发票</span></button>}
    </div></section><div className="bottom-home" />
  </div>;
}
function InvoiceHome({openNew}) {
  return <div className="screen"><Nav title="电子发票" back={() => go('/')}/><main className="invoice-home">
    <div className="invoice-entries">
      {C.manualAvailable() && <a className="invoice-function-card" href="#/new" onClick={openNew}>
        <svg className="invoice-entry-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M14 3H6a1.5 1.5 0 0 0-1.5 1.5v15A1.5 1.5 0 0 0 6 21h12a1.5 1.5 0 0 0 1.5-1.5V8.5L14 3Z"/><path d="M14 3v5.5h5.5M8.75 14h6.5M12 10.75v6.5"/></svg>
        <span>手动开票</span>
      </a>}
      <a className="invoice-function-card" href="#/orders">
        <svg className="invoice-entry-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3.5" y="3.5" width="17" height="17" rx="2"/><path d="M7.5 8h1m3 0h5m-9 4h1m3 0h5m-9 4h1m3 0h5"/></svg>
        <span>门店开票订单记录</span>
      </a>
      <a className="invoice-function-card" href="#/query">
        <svg className="invoice-entry-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="10.5" cy="10.5" r="6.75"/><path d="m15.5 15.5 5 5"/></svg>
        <span>开票订单查询</span>
      </a>
    </div>
  </main></div>;
}
function OrderCodeScanner({visible,onClose,onScan,invoiceQR=false}) {
  const [error,setError]=useState('');
  const video=React.useRef(null),stream=React.useRef(null),timer=React.useRef(null),live=React.useRef(false),callback=React.useRef(onScan);
  callback.current=onScan;
  const attempt=React.useRef(0);
  const stop=()=>{attempt.current++;stream.current?.getTracks().forEach(t=>t.stop());stream.current=null;clearInterval(timer.current);};
  const deliver=raw=>{const code=String(raw??'').trim();if(!live.current||!code)return;live.current=false;stop();callback.current(code);};
  const close=()=>{live.current=false;stop();onClose();};
  useEffect(()=>{
    live.current=visible;setError('');if(!visible){stop();return;}
    if(invoiceQR) startCamera();
    let buffer='',last=0;
    const onResult=event=>{if(event.source!==window.parent||event.origin!==location.origin||event.data?.type!=='invoice-scan-result')return;deliver(event.data.code);};
    const onKey=event=>{if(event.key==='Enter'&&buffer){event.preventDefault();deliver(buffer);buffer='';return;}if(event.key.length===1&&!event.ctrlKey&&!event.altKey&&!event.metaKey){const now=Date.now();if(now-last>150)buffer='';last=now;buffer=(buffer+event.key).slice(-2048);}};
    window.addEventListener('message',onResult);window.addEventListener('keydown',onKey,true);
    return()=>{live.current=false;stop();window.removeEventListener('message',onResult);window.removeEventListener('keydown',onKey,true);};
  },[visible,invoiceQR]);
  const startCamera=async()=>{
    stop();
    setError('');
    const run=attempt.current;
    const active=()=>live.current && run===attempt.current;
    if(!navigator.mediaDevices?.getUserMedia || (!invoiceQR && typeof window.BarcodeDetector!=='function')){
      setError('当前设备不支持摄像头识码，可使用扫码枪或手动输入订单号。');
      return;
    }
    try {
      const detector=invoiceQR ? null : new BarcodeDetector({formats:['qr_code','code_128','ean_13']});
      const media=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'environment'}});
      if(!active() || !video.current){media.getTracks().forEach(track=>track.stop());return;}
      stream.current=media;
      const preview=video.current;
      preview.srcObject=media;
      await preview.play();
      if(!active())return;
      const canvas=invoiceQR && document.createElement('canvas');
      const ctx=canvas && canvas.getContext('2d',{willReadFrequently:true});
      let reading=false;
      timer.current=setInterval(async()=>{
        if(reading || !active() || preview.readyState<2)return;
        reading=true;
        try {
          let code;
          if(invoiceQR){
            const scale=Math.min(1,800/Math.max(preview.videoWidth,preview.videoHeight));
            canvas.width=Math.round(preview.videoWidth*scale);
            canvas.height=Math.round(preview.videoHeight*scale);
            ctx.drawImage(preview,0,0,canvas.width,canvas.height);
            const frame=ctx.getImageData(0,0,canvas.width,canvas.height);
            code=window.jsQR(frame.data,frame.width,frame.height)?.data;
          } else {
            code=(await detector.detect(preview))[0]?.rawValue;
          }
          if(active() && code)deliver(code);
        } catch { /* Retry on the next camera frame. */ } finally {reading=false;}
      },350);
    } catch {
      if(active()){
        stop();
        setError('无法打开摄像头，请检查摄像头权限，或手动输入订单号。');
      }
    }
  };
  return <HotPopup visible={visible} onClose={close}><div className="popup-title">{invoiceQR ? '扫描开票二维码' : '扫描订单号'}<button className="icon-button" onClick={close}>关闭</button></div><div className="scanner-body"><div className="scanner-window"><video ref={video} muted playsInline/><Icon name="bi-b-scan"/></div><p>{invoiceQR ? '请扫描小票上的开票二维码' : '请扫描原消费订单的条码或二维码'}</p><p className="quiet">也可使用设备扫码枪输入订单号</p>{error&&<p className="inline-error" role="alert">{error}</p>}{(!invoiceQR || error) && <Button onClick={startCamera}>{error ? '重试摄像头' : '启用摄像头扫码'}</Button>}<Button color="normal" onClick={close}>返回手动输入</Button></div></HotPopup>;
}

function initialInvoiceQuery() {
  const store = C.activeStore();
  return {number:'',store:store.code || store.id,register:'',results:null,error:''};
}

function InvoiceQuery({db, form, setForm}) {
  const [scanner,setScanner] = useState('');
  const update = patch => setForm(previous => ({...previous,error:'',...patch}));
  const lookup = (term, byReceipt=false, byId=false) => {
    const value = term.trim();
    if (!value) {update({error:'请输入销售订单号'});return;}
    const store = form.store.trim(), register = form.register.trim();
    const candidates=byId ? db.orders.filter(o=>C.inBrand(o) && o.id===value) : C.queryOrders(value,db);
    const matches = candidates.filter(o => byReceipt ||
      ((!store || store === (C.STORES[o.store]?.code || o.store)) &&
       (!register || register === (o.sale?.register || o.device))));
    update({number:byReceipt ? form.number : value, results:matches.length > 1 ? matches.map(o => o.id) : null,
      error:matches.length ? '' : '未查询到订单，请核对订单信息或扫描小票上的开票二维码'});
    if (matches.length === 1) go('/query-order/' + matches[0].id);
  };
  const onScan = raw => {
    const text = raw.trim();
    let term = text, isQR = false;
    try {
      const payload = JSON.parse(text);
      if (typeof payload?.orderId === 'string') {term=payload.orderId;isQR=true;}
    } catch { /* Order numbers and legacy QR URLs are plain text. */ }
    const legacy = text.match(/#\/apply\/([^/]+)\//);
    if (legacy) {
      try {term=decodeURIComponent(legacy[1]);isQR=true;}
      catch {setScanner('');update({error:'无法识别开票二维码，请重新扫码'});return;}
    }
    const byReceipt = scanner === 'receipt' || isQR;
    setScanner('');
    lookup(term,byReceipt,isQR);
  };
  const back = () => {
    if (form.results) update({results:null});
    else {setForm(initialInvoiceQuery());go('/invoicing');}
  };
  return <div className="screen invoice-query-page"><Nav title={form.results ? '查询结果' : '开票订单查询'} back={back}/>
    {form.results ? <main className="content"><div className="records">{form.results.map(id => {
      const order=db.orders.find(o => o.id===id && C.inBrand(o));
      return order && <InvoiceRecordCard key={id} o={order} showLocation detailPrefix="/query-order/"/>;
    })}</div></main> : <main className="content">
      <p className="lookup-scope">可查询品牌下的订单。</p>
      <section className="section lookup-receipt"><h2>方式一 · 扫描小票上的开票二维码</h2>
        <Button type="button" onClick={() => setScanner('receipt')}><Icon name="bi-b-scan"/>扫一扫</Button>
      </section>
      <form className="section lookup-form" noValidate onSubmit={e => {e.preventDefault();lookup(form.number);}}>
        <h2>方式二 · 输入销售订单号查询订单</h2>
        <label htmlFor="lookup-number">订单号 <b aria-hidden="true">*</b></label>
        <div className="qo-number-box"><input id="lookup-number" required autoComplete="off" value={form.number} placeholder="请输入销售订单号" onChange={e => update({number:e.target.value})}/>
          <button type="button" aria-label="扫码输入订单号" onClick={() => setScanner('number')}><Icon name="bi-b-scan"/></button></div>
        <label htmlFor="lookup-store">门店编号 <small>（选填）</small></label>
        <input id="lookup-store" value={form.store} placeholder="请输入门店编号" onChange={e => update({store:e.target.value})}/>
        <label htmlFor="lookup-register">收银机号 <small>（选填）</small></label>
        <input id="lookup-register" value={form.register} placeholder="请输入收银机号" onChange={e => update({register:e.target.value})}/>
        {form.error && <p role="alert">{form.error}</p>}
        <Button type="submit" color="outline">查询订单</Button>
      </form>
    </main>}
    <OrderCodeScanner visible={!!scanner} invoiceQR={scanner==='receipt'} onClose={() => setScanner('')} onScan={onScan}/>
  </div>;
}

const emptyRecordFilters = {scope:'store', start:'', end:'', minAmount:'', maxAmount:'', source:''};
const initialRecordSearch = {query:'', submitted:'', status:'全部', filters:emptyRecordFilters};

function filterAmountCents(value) {
  return value === '' ? null : Math.round(Number(value) * 100);
}
function recordAmountError({minAmount, maxAmount}) {
  const values = [minAmount, maxAmount].filter(value => value !== '');
  if (values.some(value => !/^\d+(\.\d{1,2})?$/.test(value) || !Number.isSafeInteger(filterAmountCents(value)))) {
    return '金额须为非负数，最多两位小数';
  }
  return minAmount && maxAmount && filterAmountCents(minAmount) > filterAmountCents(maxAmount)
    ? '最高金额不能低于最低金额' : '';
}
function OrderList({db, search, setSearch}) {
  const [draft, setDraft] = useState(null);
  const {query, submitted, status, filters} = search;
  const update = patch => setSearch(previous => ({...previous,...patch}));
  const activeFilters = Boolean(filters.scope === 'device' || filters.start || filters.end || filters.minAmount || filters.maxAmount || filters.source);
  const badRange = draft?.start && draft?.end && draft.start > draft.end;
  const amountError = draft ? recordAmountError(draft) : '';
  const minCents = filterAmountCents(filters.minAmount);
  const maxCents = filterAmountCents(filters.maxAmount);
  const orders = C.listOrders(filters.scope,submitted,db).filter(o => {
    if (filters.source && o.source !== filters.source) return false;
    if (minCents !== null || maxCents !== null) {
      const cents = orderAmountCents(o);
      if (cents === null || (minCents !== null && cents < minCents) || (maxCents !== null && cents > maxCents)) return false;
    }
    const minute = C.orderMinute(o);
    if ((filters.start && minute < filters.start) || (filters.end && minute > filters.end)) return false;
    return status === '全部' || C.invoiceStatus(o) === status;
  }).sort((a,b) => b.createdAt - a.createdAt);
  return <div className="screen">
    <Nav title="门店开票订单记录" back={() => {setSearch(initialRecordSearch); go('/invoicing');}}/>
    <div className="search-area records-search">
      <Search value={query} placeholder="输入订单编号" onChange={v => update(v ? {query:v} : {query:'',submitted:''})}
        onSearch={v => update({submitted:v.trim()})}/>
      <button type="button" className="records-filter-trigger" data-active={activeFilters}
        aria-haspopup="dialog" aria-expanded={!!draft} aria-label={activeFilters ? '筛选（已生效）' : '筛选'}
        title={activeFilters ? '筛选（已生效）' : '筛选'} onClick={() => setDraft({...filters})}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
          strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M3 4.5h18l-7 8.25v6.1l-4 1.9v-8z"/></svg>
      </button>
    </div>
    <div className="filter-tabs" role="tablist" aria-label="开票状态">{['全部','未开票','开票中','已开票'].map(t =>
      <button role="tab" aria-selected={status === t} className={status === t ? 'active' : ''} key={t} onClick={() => update({status:t})}>{t}</button>)}</div>
    <div className="records invoice-records">{orders.map(o=><InvoiceRecordCard key={o.id} o={o}/>)}</div>
    {!orders.length && <div className="empty"><p>{submitted || activeFilters ? '未找到符合条件的订单' : '暂无开票订单'}</p></div>}
    <HotPopup visible={!!draft} onClose={() => setDraft(null)}>
      {draft && <div className="qo-sheet record-filters">
        <div className="qo-sheet-head"><h2>筛选开票订单</h2><button onClick={() => setDraft(null)}>取消</button></div>
        <label htmlFor="record-start">订单开始时间</label>
        <input id="record-start" type="datetime-local" step="60" value={draft.start} onChange={e=>setDraft({...draft,start:e.target.value})}/>
        <label htmlFor="record-end">订单结束时间</label>
        <input id="record-end" type="datetime-local" step="60" value={draft.end} onChange={e=>setDraft({...draft,end:e.target.value})}/>
        {badRange && <p role="alert">结束时间不能早于开始时间</p>}
        <fieldset className="record-amount-range"><legend>订单金额（元）</legend>
          <div><input aria-label="最低金额" placeholder="最低金额" inputMode="decimal" value={draft.minAmount} onChange={e=>setDraft({...draft,minAmount:e.target.value})}/>
          <span>至</span><input aria-label="最高金额" placeholder="最高金额" inputMode="decimal" value={draft.maxAmount} onChange={e=>setDraft({...draft,maxAmount:e.target.value})}/></div>
          {amountError && <p role="alert">{amountError}</p>}
        </fieldset>
        <fieldset><legend>订单来源</legend>
          {[['','全部'],...Object.entries(sourceLabels)].map(([value,label]) =>
            <label key={value}><input type="radio" name="record-source-filter" value={value} checked={draft.source === value}
              onChange={()=>setDraft({...draft,source:value,scope:'store'})}/>{label}</label>)}
        </fieldset>
        {draft.source === 'manual' && <fieldset><legend>手动创建订单范围</legend>
          {[['store','全门店'],['device','本机创建']].map(([value,label]) =>
            <label key={value}><input type="radio" name="record-scope-filter" value={value} checked={draft.scope === value}
              onChange={()=>setDraft({...draft,scope:value})}/>{label}</label>)}
        </fieldset>}
        <div className="qo-actions"><Button color="outline" onClick={()=>setDraft({...emptyRecordFilters})}>重置</Button>
          <Button disabled={!!badRange || !!amountError} onClick={()=>{update({filters:draft});setDraft(null);}}>确定</Button></div>
      </div>}
    </HotPopup>
  </div>;
}
const amountMessage=(value,optional=false)=>optional&&value===''?'':!/^\d+(\.\d{1,2})?$/.test(value)||Number(value)<=0?'请输入大于0的金额，最多两位小数':'';
const quantityMessage=value=>!/^\d+(\.\d+)?$/.test(value)||!Number.isFinite(Number(value))||Number(value)<=0?'数量须大于0':'';
const numberMessage=value=>C.textLength(value.trim())>36?'订单编号最多36个字符':value.trim()&&!/^[A-Za-z0-9]+$/.test(value.trim())?'订单编号仅支持英文字母和数字':'';
const dateMessage=value=>!/^\d{4}-\d{2}-\d{2}$/.test(value)||Number.isNaN(new Date(value+'T00:00:00').getTime())?'请选择有效的订单日期':value>C.date()?'订单日期不能晚于今天':'';
const orderMinuteError = value => {
  if (!/^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/.test(value)) return '请选择订单日期和时间';
  return dateMessage(value.slice(0,10));
};
const invoiceNoteMessage=value=>C.textLength(value)>200?'发票备注最多200个字符':'';
const receiptDateFormat = new Intl.DateTimeFormat('zh-CN', {
  timeZone:'UTC', year:'numeric', month:'long', day:'numeric'
});
function receiptExpiryDate(saleDate, days) {
  const start=Date.parse(saleDate+'T00:00:00Z');
  if (!Number.isFinite(start) || !Number.isInteger(days) || days <= 0) return '';
  const end = new Date(start + days * 86400000);
  return Number.isFinite(end.getTime()) ? receiptDateFormat.format(end) : '';
}
function Receipt({o}) {
  const amount=Number(C.money(C.total(o))).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
  const {logo,qrExpireDays}=C.receiptSettings(o.brandId || C.STORES[o.store]?.brandId);
  const expiryDate = receiptExpiryDate(o.date, qrExpireDays);
  return <div className="receipt invoice-receipt">
    <div className="receipt-brand"><img src={logo || 'assets/receipt-logo.png'} alt={logo ? '品牌 Logo' : '收钱吧'}/>
      {!logo && <div>shouqianba.com</div>}</div>
    <div className="receipt-instructions"><p>请扫描下方二维码，开具电子发票</p><p className="receipt-english">Please scan QR code for e-invoice</p></div>
    <div className="receipt-invoice-amount"><p>本次开票金额：¥{amount}</p><p className="receipt-english">Fapiao Amount: ¥{amount}</p></div>
    <QRImage order={o}/>
    {expiryDate && <p className="receipt-validity">有效期至{expiryDate}</p>}
    <div className="dashed"/>
    <div className="receipt-fields"><p>门店名称：{C.STORES[o.store].name}</p><p>门店编号：{C.STORES[o.store].code||o.store}</p>
      <p>订单编号：{o.number}</p><p>设备编号：{o.device || '—'}</p><p>订单日期：{C.orderMinute(o).replace('T',' ')}</p></div>
    <div className="receipt-support">收钱吧提供技术服务支持。</div>
  </div>;
}
function ReceiptPage({o}) {
  const receipt=<Receipt o={o}/>;
  return <><div className="screen"><Nav title="二维码小票" back={()=>go('/order/'+o.id)}/>
    <div className="receipt-shell">{receipt}</div><Footer><Button onClick={()=>window.print()}>打印</Button></Footer></div>
    {ReactDOM.createPortal(<div className="print-visible">{receipt}</div>,document.body)}</>;
}
const sumCents = lines => lines.reduce((sum, line) => sum + line.cents, 0);
const detailMoney = cents => (cents < 0 ? '−¥' : '¥') + C.money(Math.abs(cents));

function returnedQuantityLabel(item) {
  const quantity = Number(item.returned);
  if (!(quantity > 0)) return '';
  return quantity >= Number(item.quantity) ? '已退货' : `已退 ${quantity} ${item.unit}`;
}

function GoodsSection({goods, returned=false}) {
  return <section className="section order-goods" aria-label={returned ? '退换货商品' : '商品信息'}>
    <h2 className="order-goods-heading"><span>商品名称</span><span>数量</span><span>小计</span></h2>
    {goods.map((item,i) => {
      const label = !returned || item.direction === 'charge' ? returnedQuantityLabel(item) : '';
      return <div className="sale-goods-line" key={i}>
        <div><strong>{item.name}</strong>{label && <small>{label}</small>}
          {item.spec && <p className="quiet">{item.spec}</p>}</div>
        <span>{item.quantity} {item.unit}</span><b>{detailMoney(returned ? C.returnLineCents(item) : item.cents)}</b>
      </div>;
    })}
  </section>;
}

function PaymentSection({payments, returned=false}) {
  return <section className="section"><h2>交易方式</h2>
    <dl className="kv-wrap">{payments.map((p,i) => {
      const cents = returned ? C.returnLineCents(p) : p.cents;
      return <KV key={i} label={p.name}>{(cents > 0 ? '+' : '') + detailMoney(cents)}</KV>;
    })}</dl>
  </section>;
}

function RetailSaleSections({o,origin}) {
  const {goods=[],payments=[],returns=[]} = o.sale;
  const suffix = origin === 'query' ? '?from=query' : '';
  return <>
    {goods.length > 0 && <GoodsSection goods={goods}/>}
    {payments.length > 0 && <PaymentSection payments={payments}/>}
    {returns.length > 0 && <section className="section sale-link-section"><button className="order-action" onClick={() => go('/sale-returns/'+o.id+suffix)}>
      <strong>退换货订单</strong><span>{returns.length} 笔 · {detailMoney(returns.reduce((sum,r)=>sum+C.returnNetCents(r),0))} ›</span></button></section>}
  </>;
}

function SaleReturns({o,returnNo,origin}) {
  const suffix = origin === 'query' ? '?from=query' : '';
  const listPath = '/sale-returns/'+o.id;
  const store = C.STORES[o.store];
  const returns = o.sale?.returns || [];
  const record = returns.find(r => encodeURIComponent(r.number) === returnNo);
  if (!record) return <div className="screen"><Nav title="退换货订单" back={() => go('/order/'+o.id)}/>
    <main className="content">{returns.map(r => <button key={r.number} className="record return-record" onClick={() => go(listPath+'/'+encodeURIComponent(r.number)+suffix)}>
      <span className="row"><strong>{r.number}</strong><b>{detailMoney(C.returnNetCents(r))}</b></span><span className="quiet">{C.dateTime(new Date(r.at)).replace('T',' ')}</span>
    </button>)}</main></div>;
  return <div className="screen"><Nav title="退换货订单详情" back={() => go(listPath+suffix)}/>
    <main className="content order-detail-sections"><section className="section"><h2>订单信息</h2><dl className="kv-wrap">
      <KV label="退换货单号">{record.number}</KV><KV label="订单金额"><strong>{detailMoney(C.returnNetCents(record))}</strong></KV><KV label="原订单号">{o.number}</KV><KV label="门店名称">{store.name}</KV>
      <KV label="门店号">{store.code || o.store}</KV><KV label="退换货时间">{C.dateTime(new Date(record.at)).replace('T',' ')}</KV></dl></section>
      {record.goods?.length > 0 && <GoodsSection goods={record.goods} returned/>}
      {record.payments?.length > 0 && <PaymentSection payments={record.payments} returned/>}</main></div>;
}
const recordStatusLabels = {
  '蓝票开票中':'开票中', '蓝票开票成功':'开票成功',
  '红票开票中':'红冲中', '红票开票成功':'已红冲', '红票开票失败':'红冲失败'
};
function RequestException({request}) {
  const status = C.requestStatus(request);
  if (!['蓝票开票中','红票开票中','红票开票失败'].includes(status)) return null;
  const reason = typeof request.reason === 'string' && request.reason.trim();
  return reason ? <span className="request-exception">{reason}</span> : null;
}
function ApplicationList({o}) {
  const requests = [...C.applicationRecords(o)].sort((a,b) => b.submittedAt-a.submittedAt);
  return <section className="section request-list"><h2>开票记录</h2>
    {requests.length === 0 && <p className="quiet">暂无开票记录</p>}
    {requests.map(r => <button key={r.id} className="request-link" onClick={() => go('/application/'+o.id+'/'+r.id)}>
      <span className="request-copy">
        <span className="request-top"><b>¥ {C.money(r.cents)}</b>
          <span className={r.redFailed ? 'danger-text' : ''}>{recordStatusLabels[C.requestStatus(r)]}</span>
        </span>
        <span className="request-meta">发起时间：<time>{C.dateTime(r.submittedAt).replace('T',' ')}</time></span>
        <RequestException request={r}/>
      </span>
      <span className="request-chevron" aria-hidden="true"/>
    </button>)}
  </section>;
}

function ApplicationDetail({o, request:r}) {
  const status = C.requestStatus(r);
  const updatedAt = C.requestStatusTime(o,r);
  const processing = status === '蓝票开票中' || status === '红票开票中';
  const queryResult = () => {
    C.tick();
    const latest = C.order(o.id);
    const request = latest && C.applicationRecords(latest).find(item => item.id === r.id);
    notify(request ? recordStatusLabels[C.requestStatus(request)] : '未找到这条开票记录');
  };
  return <div className="screen"><Nav title="开票记录详情" back={() => go('/order/'+o.id)}/>
    <main className="content"><section className="section">
      <div className="request-heading"><h2>基本信息</h2><span className={r.redFailed ? 'danger-text' : ''}>{recordStatusLabels[status]}</span></div>
      <RequestException request={r}/>
      <dl className="kv-wrap"><KV label="申请金额"><strong>{detailMoney(r.cents)}</strong></KV>
        <KV label="发起时间">{fmtTime(r.submittedAt)}</KV>
        <KV label="更新时间">{updatedAt != null ? fmtTime(updatedAt) : '—'}</KV></dl>
    </section>
    <section className="section"><h2>购方信息</h2><dl className="kv-wrap">
      <KV label="发票抬头">{r.buyer.title}</KV>{r.buyer.type === 'company' && <KV label="购方税号">{r.buyer.taxId}</KV>}
      <KV label="接收邮箱">{r.buyer.email}</KV></dl></section>
    <section className="section"><h2>开票信息</h2><dl className="kv-wrap">
      <KV label="销方主体">{r.seller}</KV><KV label="销方税号">{r.sellerTaxNo}</KV>
      <KV label="发票号码">{r.blue?.number}</KV>
      <KV label="发票金额">{r.blue && detailMoney(r.blue.cents)}</KV>
      {r.invoiceNote && <KV label="发票备注"><span className="invoice-note-text">{r.invoiceNote}</span></KV>}
    </dl></section></main>
    {processing && <Footer><Button onClick={queryResult}>查询开票结果</Button></Footer>}
  </div>;
}
function OrderDetail({ o, origin }) {
  const unissued=!o.postSale?.full&&!o.cancelled&&!o.application&&!o.invoice;
  const canResend=Boolean(C.resendableRequest(o));
  const status = C.invoiceStatus(o);
  const revoke = async () => {
    const approved = await dialog.confirm({ title: o.invoice ? '确认整单退票？' : '撤销这笔订单？', content: o.invoice ? '确认后，本次申请已开具的发票将全额红冲。' : '撤销后，顾客将无法使用此订单二维码申请开票。', okText: o.invoice ? '确认退票' : '确认撤销', cancelText: o.invoice ? '暂不退票' : '暂不撤销' });
    if (approved) { try { C.cancel(o.id); notify(o.invoice ? '已提交整单退票' : '订单已撤销'); } catch(e) { notify(e.message); } }
  };
  return <div className="screen"><Nav title="订单开票详情" back={() => go(origin === 'query' || origin === 'refund' ? '/query' : '/orders')} right={C.canEditOrder(o)?<button className="nav-revoke" onClick={revoke}>撤销</button>:null}/>
    <main className="content order-detail-sections">
      {status === '未开票' && <section className="section invoice-overview center">
        <div className="quiet">开票金额</div>
        <div className="big-amount amount">¥{C.money(C.total(o))}</div>
        {o.postSale?.stage === 'neverIssued' && <p className="quiet">无可开票金额</p>}
        {unissued&&<><QRImage order={o}/><p className="quiet">请顾客扫码申请开票</p></>}
      </section>}
      {o.cancelled && (o.invoice||o.application) && o.refund?.status !== 'success' && <div className="hint">{o.refund?.status === 'failed' ? '关联发票红冲失败，请联系品牌财务处理。' : o.refund ? '关联发票正在全额红冲，请稍后查看结果。' : o.application && !o.invoice ? '系统正在处理关联开票申请。如后续出票成功，将自动全额红冲。' : '订单开票二维码已失效。'}</div>}
      <section className="section"><div className="order-info-heading"><h2>订单信息</h2>
        <span className="order-source-tag">{sourceLabels[o.source] || '来源未知'}</span>
        <Status o={o}/></div>
        <dl className="kv-wrap">
        <KV label="订单编号">{o.number}</KV>
        <KV label="订单金额"><strong>{orderAmountText(o)}</strong></KV>
        <KV label="门店名称">{C.STORES[o.store].name}</KV><KV label="门店号">{C.STORES[o.store].code || o.store}</KV>
        <KV label="订单日期">{C.orderMinute(o).replace('T',' ')}</KV><KV label="创建时间">{fmtTime(o.createdAt)}</KV>
        {o.source === 'sync' && o.note && <KV label="订单备注">{o.note}</KV>}
        {o.invoiceNote && <KV label="发票备注"><span className="invoice-note-text">{o.invoiceNote}</span></KV>}
      </dl></section>
      {o.source === 'sync' && o.sale && <RetailSaleSections o={o} origin={origin}/>}
      {o.source !== 'sync' && <GoodsSection goods={o.items.map(line => {
        const {name, spec, unit} = product(line.product, line.snapshot);
        return {name, spec, unit, quantity:line.quantity ?? 1, cents:line.cents, returned:line.returned};
      })}/>}
      <ApplicationList o={o}/>
    </main>
    {unissued&&<Footer>{C.canEditOrder(o)&&<Button color="outline" onClick={() => go('/edit/' + o.id)}>修改</Button>}<Button onClick={() => go('/receipt/' + o.id)}>打印二维码</Button></Footer>}
    {canResend&&<Footer>{o.source === 'manual' && <Button color="outline" onClick={revoke}>整单退票</Button>}<Button onClick={()=>go('/resend/'+o.id)}>重发邮件</Button></Footer>}
  </div>;
}
function ResendInvoice({o,request}) {
  const previous=o.deliveries?.filter(d => d.invoiceNumber === request.blue.number).at(-1)?.email || request.buyer.email || '';
  const [email,setEmail]=useState(previous),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const submit=()=>{if(busy)return;setError('');setBusy(true);try{C.resend(o.id,email,request.blue.number);go('/order/'+o.id);notify('已提交重发邮件');}catch(e){setError(e.message);}finally{setBusy(false);}};
  return <div className="screen"><Nav title="重发邮件" back={()=>go('/order/'+o.id)}/><main className="content"><section className="section resend-form"><FieldItem title={<label htmlFor="resend-email">接收邮箱</label>}><Input id="resend-email" type="email" value={email} onChange={v=>{setEmail(v);setError('');}} placeholder="请输入接收邮箱"/></FieldItem>{error&&<div className="inline-error" role="alert">{error}</div>}</section></main><Footer><Button onClick={submit} disabled={busy}>确认发送</Button></Footer></div>;
}
function invoicePdf(o, red) {
  const {jsPDF} = window.jspdf;
  const pdf = new jsPDF({orientation:'landscape',unit:'mm',format:'a5'});
  pdf.addFileToVFS('invoice.ttf',window.INVOICE_FONT);pdf.addFont('invoice.ttf','InvoiceCJK','normal');pdf.setFont('InvoiceCJK');
  const ink='#C92A2A',sign=red?'-':'';
  const tax=o.items.reduce((s,i)=>s+Math.round(i.cents-i.cents/(1+product(i.product,i.snapshot).rate)),0);
  pdf.setFontSize(8);
  const noteLines=o.invoiceNote ? pdf.splitTextToSize('备注：'+o.invoiceNote,182) : [];
  const itemPages=Math.ceil(o.items.length/5);
  const pageCount=itemPages + Math.ceil(Math.max(0,noteLines.length-3)/26);
  for(let pageIndex=0;pageIndex<pageCount;pageIndex++){
    if(pageIndex)pdf.addPage();
    if (pageIndex >= itemPages) {
      const start=3+(pageIndex-itemPages)*26;
      pdf.setFontSize(12);pdf.text('发票备注（续）',14,16);
      pdf.setFontSize(8);pdf.text(noteLines.slice(start,start+26),14,24);
      pdf.text('第 '+(pageIndex+1)+' / '+pageCount+' 页',190,141,{align:'right'});
      continue;
    }
    pdf.setTextColor(ink);pdf.setDrawColor(ink);pdf.setFontSize(18);pdf.text('电子发票（普通发票）',105,18,{align:'center'});
    pdf.setFontSize(8);pdf.text('演示票样',190,10,{align:'right'});pdf.text('发票号码：'+(red ? o.refund.number || 'H'+o.invoice.number : o.invoice.number),12,30);pdf.text('开票日期：'+C.date(new Date(red?o.refund.completedAt:o.invoice.issuedAt)),132,30);
    pdf.rect(10,35,190,30);pdf.setFontSize(9);pdf.text('购买方：'+o.application.title,14,44);pdf.text('销售方：'+(o.seller || C.STORES[o.store].seller),108,44);
    pdf.setFontSize(7);pdf.text('纳税人识别号：'+(o.application.taxId||'—'),14,55);pdf.text('订单编号：'+(o.number||o.id),108,55);
    pdf.rect(10,65,190,48);pdf.setFontSize(9);pdf.text('项目名称',14,73);pdf.text('规格型号',75,73);pdf.text('单位',98,73);pdf.text('数量',115,73);pdf.text('金额',145,73);pdf.text('税额',180,73);pdf.line(10,77,200,77);
    o.items.slice(pageIndex*5,pageIndex*5+5).forEach((i,k)=>{const p=product(i.product,i.snapshot),vat=Math.round(i.cents-i.cents/(1+p.rate));pdf.text(p.name,14,84+k*6);pdf.text(p.spec||'—',75,84+k*6);pdf.text(p.unit,98,84+k*6);pdf.text(sign+String(i.quantity??1),115,84+k*6);pdf.text(sign+C.money(i.cents-vat),156,84+k*6,{align:'right'});pdf.text(sign+C.money(vat),192,84+k*6,{align:'right'});});
    pdf.setFontSize(10);pdf.text('价税合计：'+sign+'¥'+C.money(C.total(o)),14,120);
    if (pageIndex===itemPages-1 && noteLines.length) {pdf.setFontSize(8);pdf.text(noteLines.slice(0,3),14,126);}
    pdf.setFontSize(7);pdf.text('仅供功能演示，非真实发票。',14,141);pdf.text('第 '+(pageIndex+1)+' / '+pageCount+' 页',190,141,{align:'right'});
    if(red){pdf.setTextColor(ink);pdf.setFontSize(26);pdf.text('红字发票',104,108,{align:'center'});}
  }
  return pdf;
}
function InvoicePreview({ o, red, backPath }) {
  const [blob,setBlob] = useState('');
  useEffect(() => { const pdf=invoicePdf(o,red),url=URL.createObjectURL(pdf.output('blob'));setBlob(url);return()=>URL.revokeObjectURL(url); },[o.id,o.invoice.number,red]);
  const tax=o.items.reduce((s,i)=>s+Math.round(i.cents-i.cents/(1+product(i.product,i.snapshot).rate)),0),sign=red?'-':'';
  return <div className="screen"><Nav title={red?'红字发票':'电子发票'} back={() => go(backPath || '/order/'+o.id)}/><main className="content"><div className="invoice-sheet"><div className="row info"><span>电子发票</span><span>演示票样</span></div><h1>电子发票（普通发票）</h1><div className="info">发票号码：{red ? o.refund.number || 'H'+o.invoice.number : o.invoice.number}<br/>开票日期：{C.date(new Date(red?o.refund.completedAt:o.invoice.issuedAt))}<br/>购买方：{o.application.title}<br/>销售方：{(o.seller || C.STORES[o.store].seller)}</div><table><thead><tr><th>项目名称</th><th>规格型号</th><th>单位</th><th>数量</th><th>金额</th></tr></thead><tbody>{o.items.map((i,k)=><tr key={k}><td>{product(i.product,i.snapshot).name}</td><td>{product(i.product,i.snapshot).spec||'—'}</td><td>{product(i.product,i.snapshot).unit}</td><td>{sign}{i.quantity ?? 1}</td><td>{sign}{C.money(i.cents-Math.round(i.cents-i.cents/(1+product(i.product,i.snapshot).rate)))}</td></tr>)}</tbody></table>{red&&<div className="watermark">红字发票</div>}<div className="info">税额：{sign}¥{C.money(tax)}<br/>价税合计：{sign}¥{C.money(C.total(o))}</div>{o.invoiceNote && <p className="invoice-note-text">备注：{o.invoiceNote}</p>}</div></main><Footer><Button color="outline" onClick={()=>{if(blob)window.open(blob,'_blank');}}>打开 PDF</Button><Button onClick={()=>invoicePdf(o,red).save((red?'红字发票_':'电子发票_')+o.id+'.pdf')}>下载 PDF</Button></Footer></div>;
}
function App() {
  const [invoiceQuery,setInvoiceQuery] = useState(initialInvoiceQuery);
  const [recordSearch,setRecordSearch] = useState(initialRecordSearch);
  const db=useData(),[route,setRoute]=useState(location.hash.slice(1)||'/');
  useEffect(()=>{const onRoute=()=>{setRoute(location.hash.slice(1)||'/');(document.querySelector('.p3-view') || window).scrollTo(0,0);};window.addEventListener('hashchange',onRoute);return()=>window.removeEventListener('hashchange',onRoute);},[]);
  const [pathname,params='']=route.split('?');
  const [,section,id,rev,role]=pathname.split('/'),o=db.orders.find(x=>x.id===id&&C.inBrand(x));
  const origin=['query-order','refund-order'].includes(section)||new URLSearchParams(params).get('from')==='query'?'query':undefined;
  useEffect(()=>{const review=document.body.classList.contains('p3-review') || document.referrer.includes('review.html');if(review&&['qr','order','query-order','refund-order'].includes(section)&&o)window.parent.postMessage({type:'invoice-active-order',id:o.id,rev:o.rev},location.origin==='null'?'*':location.origin);},[route,o?.rev]);
  if(section==='new'&&!C.manualAvailable())return <div className="screen"><Nav title="手动录单开票" back={()=>go('/invoicing')}/><main className="content"><div className="empty"><p>本门店未开通手动录单开票</p></div></main></div>;
  if(section==='invoicing')return <InvoiceHome openNew={event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    go('/new');
    ReactDOM.flushSync(() => setRoute('/new'));
  }}/>;
  if(section==='query'||section==='refund')return <InvoiceQuery db={db} form={invoiceQuery} setForm={setInvoiceQuery}/>;
  if(section==='orders')return <OrderList db={db} search={recordSearch} setSearch={setRecordSearch}/>;
  const inlineAdd=document.body.classList.contains('p3-review') && db.demoSettings?.reviewAddPosition==='inline';
  if(section==='new')return <QuickOrder inlineAdd={inlineAdd} recordId={id === 'record' ? rev : undefined}/>;
  if(!section)return <Home/>;
  if(!o)return <div className="screen"><Nav title="电子发票" back={()=>go(origin==='query'?'/query':'/orders')}/><div className="not-found">未找到这笔订单</div></div>;
  if(section==='sale-returns' && o.source==='sync' && o.sale?.returns?.length) {
    return <SaleReturns o={o} returnNo={rev} origin={origin}/>;
  }
  if(section==='application') {
    const request=C.applicationRecords(o).find(r => r.id === rev);
    if (!request) return <OrderDetail o={o} origin={origin}/>;
    if ((role==='blue'||role==='red') && request[role]) {
      const preview={...o, items:request.items, invoiceNote:request.invoiceNote || '', seller:request.seller, application:request.buyer, invoice:request.blue,
        refund:request.red && {number:request.red.number, completedAt:request.red.issuedAt}};
      return <InvoicePreview key={request[role].number} o={preview} red={role==='red'} backPath={'/application/'+o.id+'/'+rev}/>;
    }
    return <ApplicationDetail o={o} request={request}/>;
  }
  if(section==='edit')return C.canEditOrder(o)?<QuickOrder inlineAdd={inlineAdd} key={o.id} order={o} origin={origin} recordId={rev==='record'||rev==='item'?role:undefined}/>:<OrderDetail o={o} origin={origin}/>;
  if(section==='resend') {
    const request=C.resendableRequest(o);
    return request ? <ResendInvoice key={request.blue.number} o={o} request={request}/> : <OrderDetail o={o} origin={origin}/>;
  }
  if(section==='qr')return <OrderDetail o={o} origin={origin}/>;
  if(section==='query-order'||section==='refund-order')return <OrderDetail o={o} origin="query"/>;
  if(section==='order')return <OrderDetail o={o} origin={origin}/>;
  if(section==='receipt')return !o.postSale?.full&&!o.cancelled&&!o.application?<ReceiptPage o={o}/>:<OrderDetail o={o} origin={origin}/>;
  if(section==='invoice')return o.invoice&&(rev!=='red'||o.refund?.status==='success')?<InvoicePreview key={o.id+'/'+rev} o={o} red={rev==='red'}/>:<OrderDetail o={o} origin={origin}/>;
  return <Home/>;
}
ReactDOM.createRoot(document.getElementById('root')).render(<App/>);
