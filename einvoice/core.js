(function (root) {
  'use strict';
  const KEY = 'meta-pos-store-invoice-20261113-v1';
  const CURRENT_BRAND_ID='700001', CURRENT_DEVICE_ID='POS-002-01';
  const STORES = {
    sqb002: { id: 'sqb002', brandId: CURRENT_BRAND_ID, name: '悦投直连测试门店', device: 'POS-002-01', seller: '悦投服饰（上海）有限公司', sellerTaxNo: '91310000DEMO000001' },
    sqb003: { id: 'sqb003', brandId: CURRENT_BRAND_ID, name: '悦投服饰静安店', device: 'POS-003-01', seller: '悦投服饰（上海）有限公司', sellerTaxNo: '91310000DEMO000001' }
  };
  STORES.sqb900={id:'sqb900',brandId:'700002',name:'其他品牌示例门店',device:'POS-900-01',seller:'其他品牌演示有限公司',sellerTaxNo:'DEMOOTHERBRAND001'};
  const PRODUCTS = [
    { id: 'clothes', name: '服装', category: '服装', spec: '', unit: '件', rate: 0.13 },
    { id: 'shoes', name: '鞋子', category: '鞋', spec: '', unit: '双', rate: 0.13 },
    { id: 'accessory', name: '服饰配件', category: '配件', spec: '', unit: '件', rate: 0.13 },
    { id: 'bag', name: '箱包', category: '箱包', spec: '', unit: '个', rate: 0.13 }
  ];
  const date = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  const clock = new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Shanghai',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const dateTime = (d = new Date()) => date(d) + 'T' + clock.format(d);
  const orderMinute = o => o.date + 'T' + (o.time || '00:00');
  const canEditOrder = o => o.source === 'manual' && invoiceStatus(o) === '未开票' && !o.postSale?.full && !o.refund;
  const textLength = value => Array.from(String(value ?? '')).length;
  const limitText = (value,max) => Array.from(String(value ?? '')).slice(0,max).join('');
  const sumAmounts = lines => lines.reduce((sum, line) => sum + line.cents, 0);
  const total = o => sumAmounts(o.items);
  const money = n => (n / 100).toFixed(2);
  let cache;
  function projects(db = read()) {
    const allowed = db.storeCatalog?.sqb002?.productIds;
    const favorites=new Set(db.demoSettings?.favoriteProducts || []);
    return PRODUCTS.filter(p=>!Array.isArray(allowed) || allowed.includes(p.id))
      .map(p=>({...p,favorite:favorites.has(p.id)}))
      .sort((a,b)=>Number(b.favorite)-Number(a.favorite));
  }
  function manualAvailable(db=read()) {
    const settings=db.demoSettings;
    if (!settings?.manualInvoiceEnabled) return false;
    const selected=(settings.manualStoreIds || []).includes('sqb002');
    return settings.manualScope==='specified' ? selected : !selected;
  }
  function receiptSettings(brandId) {
    const demoDefaults = brandId === CURRENT_BRAND_ID ? {qrExpireDays:30} : {};
    return {...demoDefaults, ...read().brandReceipts?.[brandId]};
  }
  function setReceiptSettings(patch) {
    return commit(db => {
      db.brandReceipts ||= {};
      db.brandReceipts[CURRENT_BRAND_ID] = {...db.brandReceipts[CURRENT_BRAND_ID], ...patch};
    });
  }
  function requestSnapshot(o, buyer, items, submittedAt, requestSource = buyer.requestSource || 'customer') {
    const {type, title, taxId, email} = buyer;
    const {seller, sellerTaxNo} = STORES[o.store];
    return {requestSource, submittedAt, invoiceNote:o.invoiceNote || '', buyer:{type, title, taxId, email}, seller, sellerTaxNo,
      items:items.map(item => ({...item})), cents:sumAmounts(items)};
  }

  // The six fixed retail examples previously stored a flat ticket history.
  // Red tickets explicitly reference their original blue ticket number.
  function retailRequests(o) {
    if (!o.application) return [];
    const history = o.postSale.history;
    const blueTickets = history.filter(ticket => !ticket.original);
    const requests = blueTickets.map((blue, index) => {
      const red = history.find(ticket => ticket.original === blue.number);
      const submittedAt = index ? o.sale.returns[index-1].at : o.application.submittedAt;
      // Each garment in these fixtures costs 100 yuan.
      const items = [{product:'clothes', quantity:blue.cents / 10000, cents:blue.cents}];
      return {...requestSnapshot(o, o.application, items, submittedAt, index ? 'afterSale' : 'customer'),
        id:String(index+1), blue, red, reversing:blue.state === '红冲中', reason:blue.reason,
        reversalStartedAt:blue.state === '红冲中' ? o.sale.returns[index]?.at : undefined};
    });
    if (o.postSale.stage === 'reissuing' && total(o) > 0) {
      requests.push({...requestSnapshot(o, o.application, o.items, o.sale.returns[0].at, 'afterSale'),
        id:String(requests.length+1)});
    }
    return requests;
  }

  function applicationRecords(o) {
    if (o.requests) return o.requests;
    if (!o.application) return [];
    if (o.postSale) return retailRequests(o);
    const snapshot = o.application.snapshot || requestSnapshot(o, o.application, o.items, o.application.submittedAt);
    const blue = o.invoice && {...o.invoice, cents:snapshot.cents};
    const red = o.refund?.status === 'success' && blue ? {number:o.refund.number || 'H'+blue.number,
      issuedAt:o.refund.completedAt, cents:-snapshot.cents, original:blue.number} : null;
    return [{...snapshot, id:'1', blue, red, reversing:!!o.refund && !red,
      reversalStartedAt:o.refund?.startedAt ?? o.cancelledAt,
      reason:o.refund ? o.refund.reason : o.application.reason}];
  }

  const normalize = db => { for (const [id,store] of Object.entries(db.storeCatalog||{})) STORES[id]={...STORES[id],...store}; for (const o of db.orders) { o.source ??= 'manual'; if(!o.brandId&&brandOf(o))o.brandId=brandOf(o); if (!String(o.number??'').trim()) o.number=o.id; for (const i of o.items) if (i.quantity == null) i.quantity = 1; } return db; };
  const read = () => { try { return normalize(JSON.parse(localStorage.getItem(KEY)) || cache || seed()); } catch { return normalize(cache || seed()); } };
  const write = db => { cache = db; try { localStorage.setItem(KEY, JSON.stringify(db)); } catch {} root.dispatchEvent(new Event('invoice-data')); return db; };
  // Pending fixtures deliberately omit dueAt; external review can explicitly issue them.
  function processingSamples(now = Date.now(), today = date()) {
    const purchaser = { type: 'company', title: '上海悦行科技有限公司', taxId: '91310000MA1DEMO001', email: 'finance@example.com' };
    return [
      [{ product: 'clothes', cents: 26800, quantity: 2 }],
      [{ product: 'shoes', cents: 39800, quantity: 1 }, { product: 'accessory', cents: 20000, quantity: 2 }],
      [{ product: 'bag', cents: 128000, quantity: 1 }]
    ].map((items, index) => ({ id: 'KPPROCESSING00' + (index + 1), number: 'XS20261115P00' + (index + 1), date: today, time:clock.format(now), note: '', store: 'sqb002', device: 'POS-002-01', rev: 1, createdAt: now - (index + 1) * 60000, updatedAt: now - (index + 1) * 30000, cancelled: false, items, application: { ...purchaser, submittedAt: now - (index + 1) * 30000 }, invoice: null, refund: null, log: [{ text: '消费者已提交开票申请', at: now - (index + 1) * 30000 }] }));
  }
  function blueExceptionSample(now = Date.now()) {
    const order = processingSamples(now)[0];
    order.id = 'KPCHANNELBLUE01';
    order.number = 'CHANNEL01';
    order.application.reason = '开票员未登录认证，请联系开票员完成登录认证。';
    return order;
  }
  // Example upstream retail data, kept separate from invoice lines and red-letter refunds.
  function sampleRetailSale(createdAt, number='SYNC1001', giftCardCents=3000) {
    return {
      goods:[
        {name:'圆领针织衫',spec:'藏青色 / M',quantity:1,unit:'件',cents:19800},
        {name:'格纹围巾',spec:'灰色 / 均码',quantity:1,unit:'条',cents:10000,returned:1}
      ],
      payments:[{name:'微信支付',cents:29800-giftCardCents}, ...(giftCardCents ? [{name:'礼品卡',cents:giftCardCents}] : [])],
      excluded:giftCardCents ? [{name:'礼品卡',cents:giftCardCents}] : [],
      returns:[{number:number+'-T1',at:createdAt+15*60000,cents:10000,
        goods:[{name:'格纹围巾',spec:'灰色 / 均码',quantity:1,unit:'条',cents:10000}],
        payments:[{name:'微信支付',cents:10000}]}]
    };
  }
  // Older return orders store refunded amounts as positive magnitudes without direction.
  const returnLineCents = line => line.direction === 'charge' ? Math.abs(line.cents) : -Math.abs(line.cents);
  function returnNetCents(record) {
    const lines = record.goods?.length ? record.goods : record.payments;
    return lines?.length ? lines.reduce((total,line)=>total + returnLineCents(line),0) : returnLineCents(record);
  }
  function exchangeSample(now = Date.now()) {
    const saleOrder = syncedSample(now);
    const number = 'EXCHANGE01';
    const sale = sampleRetailSale(saleOrder.createdAt,number,0);
    const exchange = sale.returns[0];
    exchange.goods.push({name:'针织围巾',spec:'米色 / 均码',unit:'条',quantity:1,cents:15000,direction:'charge'});
    exchange.payments.push({name:'微信支付',cents:15000,direction:'charge'});
    exchange.direction='charge';
    exchange.cents=returnNetCents(exchange);
    return {...saleOrder,id:'KPEXCHANGE01',number,sale,updatedAt:exchange.at,
      items:[{product:'clothes',quantity:1,cents:19800},{product:'accessory',quantity:1,cents:15000}]};
  }
  function syncedSample(now = Date.now()) {
    const createdAt = now - 3600000;
    return {id:'KPSYNCDEMO01', number:'SYNC1001', source:'sync', brandId:CURRENT_BRAND_ID,
      store:'sqb002', device:null, date:date(new Date(createdAt)), time:clock.format(createdAt), createdAt, updatedAt:createdAt,
      sale:sampleRetailSale(createdAt), note:'', rev:1, cancelled:false, items:[{product:'clothes',cents:16800,quantity:1}],
      application:null, invoice:null, refund:null, log:[{text:'系统同步开票订单',at:createdAt}]};
  }
  function issuedSamples(now = Date.now(), afterSale = false) {
    const samples = afterSale ? [
      {source:'sync', number:'SYNC1003', product:'clothes', giftCardCents:0},
      {source:'sync', number:'SYNC1004', product:'clothes', giftCardCents:3000}
    ] : [
      {source:'manual', number:'M1002', product:'shoes', name:'休闲鞋', unit:'双', cents:39900},
      {source:'sync', number:'SYNC1002', product:'bag', name:'托特包', unit:'个', cents:68000},
      {source:'sync', number:'SYNC1005', serial:5, requestSource:'system', product:'bag', name:'通勤包', unit:'个', cents:45800},
      {source:'manual', number:'M1003', serial:6, product:'clothes', cents:26800},
      {source:'manual', number:'M1004', serial:7, product:'accessory', cents:8900},
      {source:'manual', number:'M1005', serial:8, product:'bag', cents:52800}
    ];
    return samples.map((sample, i) => {
      const serial = sample.serial ?? ((afterSale ? 3 : 1) + i);
      const createdAt = now - serial * 600000;
      const sale = afterSale ? sampleRetailSale(createdAt,sample.number,sample.giftCardCents) : null;
      const submittedAt = (sale ? sale.returns[0].at : createdAt) + 60000;
      const issuedAt = submittedAt + 30000;
      const invoiceCents = sale ? sumAmounts(sale.payments) + sale.returns.reduce((total,r)=>total+returnNetCents(r),0) - sample.giftCardCents : sample.cents;
      const o = {
        id:'KPISSUEDDEMO0'+serial, number:sample.number, source:sample.source,
        brandId:CURRENT_BRAND_ID, store:'sqb002', device:sample.source === 'manual' ? CURRENT_DEVICE_ID : null,
        date:date(new Date(createdAt)), time:clock.format(createdAt), createdAt, updatedAt:issuedAt,
        note:'', rev:1, cancelled:false, refund:null,
        items:[{product:sample.product,quantity:1,cents:invoiceCents}],
        application:{requestSource:sample.requestSource || 'customer',type:'company',title:'上海悦行科技有限公司',taxId:'91310000MA1DEMO001',email:'finance@example.com',submittedAt},
        invoice:{number:'2600000000000000190'+serial,issuedAt},
        log:[{text:'发票已开具',at:issuedAt},{text:sample.requestSource === 'system' ? '系统自动发起开票申请' : '消费者已提交开票申请',at:submittedAt},
          {text:sample.source === 'sync' ? '系统同步开票订单' : '订单已创建',at:createdAt}]
      };
      if (sample.source === 'sync') o.sale = sale || {
        goods:[{name:sample.name,unit:sample.unit,quantity:1,cents:sample.cents}],
        payments:[{name:'微信支付',cents:sample.cents}], returns:[], excluded:[]
      };
      return o;
    });
  }
  function postSaleSamples(now = Date.now()) {
    const cases = [
      {code:'01',returned:1,stage:'reissuing'},
      {code:'02',returned:1,stage:'reissued'},
      {code:'03',returned:3,stage:'reversing'},
      {code:'04',returned:3,stage:'reversed'},
      {code:'05',returned:3,stage:'neverIssued'},
      {code:'06',returned:3,stage:'reversed',repeat:true},
      {code:'07',returned:3,stage:'reversing',redReason:'渠道处理红冲请求超时。'}
    ];
    return cases.map(({code,returned,stage,repeat,redReason}) => {
      const createdAt = now - (90 + Number(code))*60000;
      const at = minutes => createdAt + minutes*60000;
      const number = 'AFTER'+code;
      const unit = 10000, gross = 3*unit, remaining = (3-returned)*unit;
      const item = {name:'棉质短袖',spec:'白色 / M',unit:'件'};
      const returns = (repeat ? [1,2] : [returned]).map((quantity,i) => ({
        number:number+'-T'+(i+1), at:at(30+i*20), cents:quantity*unit,
        goods:[{...item,quantity,cents:quantity*unit}], payments:[{name:'微信支付',cents:quantity*unit}]
      }));
      const history = [];
      const ticket = (label,cents,minute,state,original) => {
        const entry = {label,cents,issuedAt:at(minute),state,number:'26000000000000003'+code+(history.length+1),original};
        history.push(entry);
        return entry;
      };
      let invoice=null, application=null;
      if (stage !== 'neverIssued') {
        application = {type:'company',title:'上海悦行科技有限公司',taxId:'91310000MA1DEMO001',email:'finance@example.com',submittedAt:at(5)};
        const old = ticket('首次蓝票',gross,10,stage==='reversing' ? '红冲中' : '已红冲');
        if (redReason) old.reason = redReason;
        if (stage !== 'reversing') ticket('红票',-gross,32,'已开具',old.number);
        if (stage === 'reissued' || repeat) {
          const blue = ticket('重开蓝票',2*unit,35,repeat ? '已红冲' : '当前有效');
          if (repeat) ticket('红票',-2*unit,52,'已开具',blue.number);
          else invoice = {number:blue.number,issuedAt:blue.issuedAt};
        }
      }
      return {
        id:'KPAFTER'+code,number,source:'sync',brandId:CURRENT_BRAND_ID,store:'sqb002',device:null,
        date:date(new Date(createdAt)), time:clock.format(createdAt), createdAt,updatedAt:at(repeat ? 52 : 35),
        note:'',rev:1,cancelled:false,refund:null,application,invoice,log:[],
        items:remaining ? [{product:'clothes',quantity:3-returned,cents:remaining}] : [],
        sale:{goods:[{...item,quantity:3,cents:gross,returned}], payments:[{name:'微信支付',cents:gross}], returns,excluded:[]},
        postSale:{stage,full:returned===3,history}
      };
    });
  }
  function seed() {
    const now = Date.now(), today = date();
    const make = (id, number, cents, extra = {}) => ({ id, number, date: today, time:clock.format(now), note: '', store: 'sqb002', device: 'POS-002-01', rev: 1, createdAt: now - 600000, updatedAt: now - 600000, cancelled: false, items: [{ product: 'clothes', cents }], application: null, invoice: null, refund: null, log: [{ text: '订单已创建', at: now - 600000 }], ...extra });
    const purchaser = { type: 'company', title: '上海悦行科技有限公司', taxId: '91310000MA1DEMO001', email: 'finance@example.com' };
    const orders = [
      make('KP202611130006', 'XS202611130006', 128000, { createdAt: now - 50000 }),
      make('KP202611130005', 'XS202611130005', 89900, { items: [{ product: 'clothes', cents: 59900 }, { product: 'accessory', cents: 30000 }], application: { ...purchaser, submittedAt: now - 120000 }, invoice: { number: '26000000000000000005', issuedAt: now - 90000 } }),
      make('KP202611130004', 'XS202611130004', 36000, { application: { ...purchaser, submittedAt: now - 300000 }, invoice: { number: '26000000000000000004', issuedAt: now - 280000 }, refund: { status: 'success', startedAt: now - 200000, completedAt: now - 195000 } }),
      make('KP202611130003', '', 25900, { cancelled: true, cancelledAt: now - 300000 }),
      make('KP202611130002', 'OTHER20261113', 56900, { store: 'sqb003', device: 'POS-003-01' }),
      make('KP202611130001', 'LOCALOTHERDEVICE', 15900, { device: 'POS-002-02' })
    ];
    return { version: 1, sequence: 6, orders: [exchangeSample(now), blueExceptionSample(now), ...postSaleSamples(now), ...issuedSamples(now,true), ...issuedSamples(now), syncedSample(now), ...processingSamples(now, today), ...orders, otherBrandSample(now)], samplePacks: ['processing-v1','brand-scope-v1','sync-source-v1','issued-orders-v1','issued-after-sale-v1','post-sale-v1','request-source-v1','manual-issued-v1','channel-exceptions-v1','mixed-exchange-v1'], lastCreated: orders[0].id };
  }
  function brandOf(order){return String(order.brandId||STORES[order.store]?.brandId||'');}
  function inBrand(order){return brandOf(order)===CURRENT_BRAND_ID;}
  function listOrders(scope='device',query='',db=read()){
    const q=String(query||'').trim();
    const inScope = o => scope === 'brand' || (o.store === STORES.sqb002.id && (scope === 'store' || o.device === CURRENT_DEVICE_ID));
    return db.orders.filter(o => inBrand(o) && inScope(o)).filter(o => !q || o.number.includes(q) || o.id.includes(q));
  }
  function queryOrders(query,db=read()){
    const q=String(query||'').trim();return q?listOrders('brand','',db).filter(o=>o.number===q):[];
  }
  function otherBrandSample(now=Date.now()) {return {id:'KPOtherBrand001',number:'OTHERBRAND001',brandId:'700002',date:date(),note:'',store:'sqb900',device:'POS-900-01',rev:1,createdAt:now-45000,updatedAt:now-30000,cancelled:false,items:[{product:'clothes',cents:88800,quantity:1}],application:{type:'company',title:'其他品牌购方示例',taxId:'DEMOOTHERBUYER001',email:'demo@example.com',submittedAt:now-40000},invoice:{number:'26000000000000000900',issuedAt:now-30000},refund:null,log:[]};}
  function commit(fn) { const db = read(); const value = fn(db); write(db); return value; }
  function log(o, text) { o.log.unshift({ text, at: Date.now() }); }
  const order = id => read().orders.find(o => o.id === id&&inBrand(o));
  function validate(input) {
    if (textLength(String(input.number??'').trim()) > 36) throw new Error('订单编号最多36个字符');
    if (String(input.number??'').trim() && !/^[A-Za-z0-9]+$/.test(String(input.number).trim())) throw new Error('订单编号仅支持英文字母和数字');
    if (textLength(input.invoiceNote) > 200) throw new Error('发票备注最多200个字符');
    if (textLength(input.note) > 200) throw new Error('订单备注最多200个字符');
    if (!input.items.length) throw new Error('请选择至少一个开票商品');
    if (input.items.some(i => !PRODUCTS.some(p => p.id === i.product))) throw new Error('开票商品已更新，请重新选择开票商品');
    if (input.items.some(i => !Number.isSafeInteger(i.cents) || i.cents <= 0)) throw new Error('每个商品的金额须大于 0，最多保留两位小数');
    if (input.items.some(i => !Number.isFinite(i.quantity) || i.quantity <= 0)) throw new Error('每个商品的数量须大于 0');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date) || Number.isNaN(new Date(input.date + 'T00:00:00').getTime())) throw new Error('请选择有效的订单日期');
    if (input.time != null && !/^([01]\d|2[0-3]):[0-5]\d$/.test(input.time)) throw new Error('请选择有效的订单时间');
    if (input.date > date()) throw new Error('订单日期不能晚于今天');
    if (total(input) > 10000000000) throw new Error('订单金额超出本次演示支持范围');
  }
  function save(input, id, expectedRev) {
    validate(input);
    return commit(db => {
      const now = Date.now();
      if (!id && !manualAvailable(db)) throw new Error('本门店未开通手动录单开票');
      const active={...STORES.sqb002,id:'sqb002',brandId:CURRENT_BRAND_ID,device:CURRENT_DEVICE_ID};
      db.storeCatalog ||= {};db.storeCatalog[active.id]={...db.storeCatalog[active.id],...active};
      const availableIds=new Set(projects(db).map(p=>p.id));
      const original=id && db.orders.find(o=>o.id===id && inBrand(o));
      for (const item of original?.items || []) availableIds.add(item.product);
      if (input.items.some(item=>!availableIds.has(item.product))) throw new Error('本门店可用商品已更新，请重新选择');
      const number=String(input.number || '').trim() || (id || '');
      if (number && db.orders.some(o=>inBrand(o) && o.id!==id && o.number===number)) {
        throw new Error('销售订单号在本品牌内已存在，请核对原订单');
      }
      db.projectCatalog ||= {};
      input.items=input.items.map(i=>{const snapshot={...PRODUCTS.find(p=>p.id===i.product)};db.projectCatalog[i.product]=snapshot;return {...i,snapshot};});
      if (id) {
        const o = db.orders.find(x => x.id === id&&inBrand(x));
        if (o && o.source !== 'manual') throw new Error('系统同步订单不可修改');
        if (!o || !canEditOrder(o) || o.rev !== expectedRev) throw new Error('订单状态已变化，无法修改，请查看最新订单');
        Object.assign(o, input, { number:String(input.number||'').trim()||o.id, rev: o.rev + 1, updatedAt: now }); log(o, '订单已修改，生成新开票二维码');
        db.lastCreated = id; return o;
      }
      let generated;do{db.sequence++;generated='KP'+date().replaceAll('-', '')+String(db.sequence).padStart(4, '0');}while(db.orders.some(o=>o.id===generated||o.number===generated));
      const o = { ...input, source:'manual', number:String(input.number||'').trim()||generated, id: generated, brandId:CURRENT_BRAND_ID, store: active.id, device: active.device, rev: 1, createdAt: now, updatedAt: now, cancelled: false, application: null, invoice: null, refund: null, log: [{ text: '订单已创建', at: now }] };
      db.orders.unshift(o); db.lastCreated = o.id; return o;
    });
  }
  function apply(id, rev, purchaser) {
    if (!purchaser.title.trim()) throw new Error('请填写发票抬头');
    if (purchaser.type === 'company' && !/^[A-Z0-9]{15,20}$/i.test(purchaser.taxId.trim())) throw new Error('请填写有效的纳税人识别号');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(purchaser.email)) throw new Error('请填写有效的接收邮箱');
    return commit(db => {
      const o = db.orders.find(x => x.id === id);
      if (!o || o.cancelled) throw new Error('订单已取消，无法申请开票');
      if (o.postSale?.full) throw new Error('订单已全额退货，无可开票金额');
      if (o.rev !== Number(rev)) throw new Error('二维码已更新，请向门店获取新二维码');
      if (invoiceStatus(o) !== '未开票' || o.refund) throw new Error('该订单已提交申请，请勿重复申请');
      const submittedAt = Date.now();
      o.application = { ...purchaser, submittedAt, dueAt: submittedAt + 6500,
        snapshot:requestSnapshot(o, purchaser, o.items, submittedAt, 'customer') };
      log(o, '消费者已提交开票申请'); return o;
    });
  }
  function cancel(id) {
    return commit(db => {
      const o = db.orders.find(x => x.id === id && inBrand(x));
      if (!o || !canEditOrder(o)) throw new Error('仅未申请的手动订单可撤销');
      o.cancelled = true;
      o.cancelledAt = Date.now();
      log(o, '订单已撤销，开票二维码失效');
      return o;
    });
  }
  function reverseInvoice(id, expectedNumber) {
    return commit(db => {
      const o = db.orders.find(x => x.id === id && inBrand(x));
      const current = resendableRequest(o);
      if (o?.source !== 'manual' || !current || current.blue.number !== expectedNumber)
        throw new Error('当前发票已无法退票，请查看最新状态');
      const startedAt = Date.now();
      o.refund = {status:'processing', startedAt, dueAt:startedAt+4500};
      log(o, '已提交整单退票，关联发票全额红冲中');
      return o;
    });
  }
  function requestStatus(request) {
    if (request.red) return '红票开票成功';
    if (request.reversing || request.redFailed) return '红票开票中';
    return request.blue ? '蓝票开票成功' : '蓝票开票中';
  }
  function requestStatusTime(o, request) {
    if (request.red) return request.red.issuedAt;
    if (request.reversing || request.redFailed) {
      // Older fixed full-return examples have one return event that initiated the reversal.
      const returns = o.sale?.returns;
      return request.reversalStartedAt ?? (o.postSale?.stage === 'reversing' && returns?.length === 1 ? returns[0].at : undefined);
    }
    return request.blue ? request.blue.issuedAt : request.submittedAt;
  }
  function resendableRequest(o) {
    if (!o || o.cancelled || o.refund) return null;
    const latest = applicationRecords(o).reduce((last, r) =>
      !last || r.submittedAt >= last.submittedAt ? r : last, null);
    return latest && requestStatus(latest) === '蓝票开票成功' ? latest : null;
  }
  function resend(id, email, expectedNumber) {
    const recipient = String(email || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) throw new Error('请填写有效的接收邮箱');
    return commit(db => {
      const o = db.orders.find(x => x.id === id&&inBrand(x));
      const request = resendableRequest(o);
      if (!request || (expectedNumber && expectedNumber !== request.blue.number)) throw new Error('当前发票状态已变化，请返回订单详情查看');
      if (!o.deliveries) o.deliveries = [];
      o.deliveries.push({ email: recipient, invoiceNumber: request.blue.number, submittedAt: Date.now(), status: 'submitted' });
      return o;
    });
  }
  function tick(now = Date.now()) {
    const db = read(); let changed = false;
    for (const o of db.orders) {
      if (o.application?.dueAt <= now && !o.invoice) {
        o.invoice = { number: '26' + String(o.application.submittedAt).padStart(18, '0'), issuedAt: now };
        delete o.application.reason;
        log(o, '发票已开具'); changed = true;
        if (o.legacyReverseOnIssue || o.cancelled) { delete o.legacyReverseOnIssue; o.cancelled=false; o.refund = { status: 'processing', startedAt:now, dueAt:now + 4500 }; log(o, '取消后出票成功，系统自动全额红冲'); }
      }
      if (o.refund?.status === 'processing' && o.refund.dueAt <= now) {
        o.refund.status = 'success'; delete o.refund.reason; o.refund.completedAt = now; log(o, '关联发票全额红冲成功'); changed = true;
      }
    }
    if (changed) write(db);
  }
  function invoiceStatus(o) {
    const requests = applicationRecords(o);
    if (o.invoice || requests.some(request => request.blue)) return '已开票';
    if (requests.length) return '开票中';
    return o.source === 'manual' && o.cancelled ? '已取消' : '未开票';
  }
  root.DemoCore = { KEY, STORES, PRODUCTS, returnLineCents, returnNetCents, receiptSettings, setReceiptSettings, CURRENT_BRAND_ID, CURRENT_DEVICE_ID, inBrand, listOrders, queryOrders, dateTime, orderMinute, canEditOrder, applicationRecords, requestStatus, requestStatusTime, resendableRequest, projects, getProject:id=>PRODUCTS.find(p=>p.id===id)||read().projectCatalog?.[id]||{id,name:"开票商品",unit:"件",spec:"",rate:0.13}, activeStore:()=>({...STORES.sqb002,id:"sqb002",brandId:CURRENT_BRAND_ID,device:CURRENT_DEVICE_ID}), manualAvailable, entryVisible:()=>read().demoSettings?.invoiceEntryVisible!==false, setDemoSettings:values=>commit(db=>{db.demoSettings={...db.demoSettings,...values};}), date, money, total, textLength, limitText, read, write, seed, order, save, apply, cancel, reverseInvoice, resend, tick, invoiceStatus };
  const initial = read();let migrated=!localStorage.getItem(KEY);
  if (!initial.samplePacks?.includes('processing-v1')) {
    for (const sample of processingSamples()) if (!initial.orders.some(o => o.id === sample.id)) initial.orders.push(sample);
    initial.samplePacks = [...(initial.samplePacks || []), 'processing-v1'];migrated=true;
  }
  if(!initial.samplePacks?.includes('brand-scope-v1')){
    if(!initial.orders.some(o=>o.id==='KPOtherBrand001'))initial.orders.push(otherBrandSample());
    initial.samplePacks=[...(initial.samplePacks||[]),'brand-scope-v1'];migrated=true;
  }
  if(!initial.samplePacks.includes('sync-source-v1')){
    if (!initial.orders.some(o => o.id === 'KPSYNCDEMO01')) initial.orders.unshift(syncedSample());
    initial.samplePacks.push('sync-source-v1'); migrated=true;
  }
  const existingSyncSample = initial.orders.find(o => o.id === 'KPSYNCDEMO01' && o.source === 'sync' && o.number === 'SYNC1001');
  if (existingSyncSample && !existingSyncSample.sale) {
    existingSyncSample.sale = sampleRetailSale(existingSyncSample.createdAt);
    migrated = true;
  }
  if (!initial.samplePacks.includes('issued-orders-v1')) {
    const added = issuedSamples().filter(sample => !initial.orders.some(o => o.id === sample.id));
    initial.orders.unshift(...added);
    initial.samplePacks.push('issued-orders-v1');
    migrated = true;
  }
  if (!initial.samplePacks.includes('issued-after-sale-v1')) {
    const added = issuedSamples(Date.now(),true).filter(sample => !initial.orders.some(o => o.id === sample.id));
    initial.orders.unshift(...added);
    initial.samplePacks.push('issued-after-sale-v1');
    migrated = true;
  }
  if (!initial.samplePacks.includes('post-sale-v1')) {
    initial.orders.unshift(...postSaleSamples().filter(sample => !initial.orders.some(o => o.id === sample.id)));
    initial.samplePacks.push('post-sale-v1'); migrated = true;
  }
  if (!initial.samplePacks.includes('request-source-v1')) {
    const sample = issuedSamples().find(o => o.application.requestSource === 'system');
    if (!initial.orders.some(o => o.id === sample.id)) initial.orders.unshift(sample);
    initial.samplePacks.push('request-source-v1');
    migrated = true;
  }
  if (!initial.samplePacks.includes('manual-issued-v1')) {
    const additions = issuedSamples().filter(sample => sample.source === 'manual' &&
      !initial.orders.some(o => o.id === sample.id));
    initial.orders.unshift(...additions);
    initial.samplePacks.push('manual-issued-v1');
    migrated = true;
  }
  if (!initial.samplePacks.includes('channel-exceptions-v1')) {
    const examples = [blueExceptionSample(), postSaleSamples().find(o => o.id === 'KPAFTER07')];
    initial.orders.unshift(...examples.filter(example => !initial.orders.some(o => o.id === example.id)));
    initial.samplePacks.push('channel-exceptions-v1');
    migrated = true;
  }
  if (!initial.samplePacks.includes('mixed-exchange-v1')) {
    const sample = exchangeSample();
    if (!initial.orders.some(o => o.id === sample.id)) initial.orders.unshift(sample);
    initial.samplePacks.push('mixed-exchange-v1');
    migrated = true;
  }
  // Old versions marked both withdrawal and reversal as cancellation.
  for (const o of initial.orders) {
    if (o.cancelled && (o.invoice || o.application || o.requests?.length || o.source !== 'manual')) {
      if (o.refund && !o.refund.startedAt) o.refund.startedAt = o.cancelledAt;
      if (o.application && !o.invoice && !o.refund && !o.postSale) o.legacyReverseOnIssue = true;
      o.cancelled = false;
      delete o.cancelledAt;
      migrated = true;
    }
    if (o.refund?.status === 'failed') {
      o.refund.status = 'processing';
      o.refund.reason ||= '红冲尚未完成，请联系品牌财务核实处理进度。';
      delete o.refund.dueAt;
      migrated = true;
    }
    for (const r of o.requests || []) {
      if (!r.redFailed) continue;
      delete r.redFailed;
      r.reversing = !r.red;
      if (!r.red) r.reason ||= '红冲尚未完成，请联系品牌财务核实处理进度。';
      migrated = true;
    }
    if (o.postSale && !o.requests) {
      o.requests = retailRequests(o);
      migrated = true;
    } else if (!o.postSale && o.application && !o.application.snapshot) {
      o.application.snapshot = requestSnapshot(o, o.application, o.items, o.application.submittedAt);
      migrated = true;
    }
  }
  if(migrated)write(initial);
})(window);
