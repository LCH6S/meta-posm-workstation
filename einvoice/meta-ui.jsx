// Meta POS components. Visual source: Meta-Pos-App / 相关规范 and refund/search/detail screens.
(() => {
  const {useEffect,useState,useRef}=React;
  const assets='assets/meta-pos/';
  const iconFiles={'bi-b-arrow-left':'back.svg','bi-b-scan':'scan.svg','bi-b-search':'search.svg','bi-b-success':'success.svg'};
  const actionNames={'bi-b-close':'关闭','bi-b-delete':'移除','bi-b-select-down':'选择','bi-b-arrow-right':'查看','bi-b-arrow-down':'展开','bi-b-arrow-up':'收起'};
  function Icon({name,fontSize=20}){
    if(iconFiles[name])return <span className={'meta-icon icon-'+name} aria-hidden="true"><img src={assets+iconFiles[name]} alt=""/></span>;
    return actionNames[name]?<span className="icon-word" aria-hidden="true">{actionNames[name]}</span>:null;
  }
  function Button({children,color='primary',className='',full=true,size='large',...props}){return <button {...props} className={'meta-button '+color+' '+size+' '+(full?'full ':'')+className}>{children}</button>;}
  function NavBar({children,onBack,right}){return <div className="meta-navbar"><button className="meta-back" aria-label="返回" onClick={onBack}><Icon name="bi-b-arrow-left"/></button><div className="meta-title">{children}</div><div className="meta-nav-right">{right}</div></div>;}
  function FieldItem({title,children}){return <div className="meta-field"><div className="meta-field-label">{title}</div><div className="meta-field-control">{children}</div></div>;}
  function Input({onChange,value,...props}){return <input {...props} className="meta-input" value={value} onChange={e=>onChange?.(e.target.value)}/>;}
  function Search({value,onChange,onSearch,placeholder}){
    return <form className="meta-search" role="search" onSubmit={e=>{e.preventDefault();onSearch(value);}}>
      <input aria-label="查询订单号" type="search" enterKeyHint="search" value={value}
        placeholder={placeholder} onChange={e=>onChange(e.target.value)}/>
      <button type="submit" aria-label="查询">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true" focusable="false">
          <circle cx="10.5" cy="10.5" r="6.75"/><path d="m15.5 15.5 5 5"/>
        </svg>
      </button>
    </form>;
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
      if (event.key === 'Escape') {event.preventDefault(); dismiss(); return;}
      if (event.key !== 'Tab') return;
      const controls = [...el.querySelectorAll('button:not(:disabled),input:not(:disabled),textarea:not(:disabled),select:not(:disabled),a[href]')].filter(node => node.getClientRects().length);
      const first = controls[0], last = controls.at(-1);
      if (event.shiftKey && document.activeElement === first) {event.preventDefault(); last?.focus();}
      else if (!event.shiftKey && document.activeElement === last) {event.preventDefault(); first?.focus();}
    };
    el.addEventListener('keydown', onKey);
    return () => {
      el.removeEventListener('keydown', onKey);
      el.close();
      layers.splice(layers.indexOf(layer),1);
      device.querySelector('.p3-view').inert = layers.length > 0;
      if (layers.length) layers.at(-1).inert = false;
      if (previous?.isConnected && !previous.closest('[inert]')) previous.focus({preventScroll:true});
    };
  }
  function HotPopup({visible,children,onClose}){
    const ref=useRef(null), close=useRef(onClose), backdropPress=useRef(false);
    close.current=onClose;
    useEffect(()=>{
      if(!visible)return;
      const el=ref.current;
      if(device)return openDeviceDialog(el,()=>close.current?.());
      el.showModal();
      return ()=>el.close();
    },[visible]);
    if(!visible)return null;
    const sheet=<dialog className="meta-sheet" ref={ref} onCancel={e=>{e.preventDefault();onClose?.();}} onClick={e=>{if(!device && e.target===ref.current)onClose?.();}}>{children}</dialog>;
    return device ? ReactDOM.createPortal(<div className="p3-layer"
      onPointerDownCapture={e=>{backdropPress.current=e.target===e.currentTarget;}}
      onPointerCancel={()=>{backdropPress.current=false;}}
      onClick={e=>{
        if(backdropPress.current && e.target===e.currentTarget)onClose?.();
        backdropPress.current=false;
      }}>{sheet}</div>,device) : sheet;
  }
  function HotDatePicker({visible,value,max,onClose,onConfirm,title}){
    const [v,setV]=useState('');useEffect(()=>{if(visible)setV(DemoCore.date(value||new Date()));},[visible]);
    return <HotPopup visible={visible} onClose={onClose}><div className="popup-title">{title}</div><div className="date-picker-body"><label htmlFor="sale-date-picker">实际销售完成日期</label><input id="sale-date-picker" type="date" value={v} max={DemoCore.date(max||new Date())} onChange={e=>setV(e.target.value)}/><Button onClick={()=>{if(v)onConfirm(new Date(v+'T12:00:00'));}}>确定</Button><Button color="normal" onClick={onClose}>取消</Button></div></HotPopup>;
  }
  const toast={show({message}){const n=document.createElement('div');n.className='meta-toast';n.setAttribute('role','status');n.textContent=message;(device || document.body).append(n);setTimeout(()=>n.remove(),1800);}};
  const dialog={confirm({title,content,okText='确认',cancelText='取消'}){return new Promise(resolve=>{const el=document.createElement('dialog');el.className='meta-confirm';const heading=document.createElement('h2'),body=document.createElement('p'),actions=document.createElement('div'),no=document.createElement('button'),yes=document.createElement('button');heading.textContent=title;body.textContent=content;no.textContent=cancelText;yes.textContent=okText;no.className='meta-button outline';yes.className='meta-button primary';actions.className='confirm-actions';actions.append(no,yes);el.append(heading,body,actions);const host=device ? document.createElement('div') : document.body;
  if(device){host.className='p3-layer';device.append(host);}host.append(el);
  let closeDialog,settled=false;const finish=v=>{if(settled)return;settled=true;closeDialog();el.remove();if(device)host.remove();resolve(v);};no.onclick=()=>finish(false);yes.onclick=()=>finish(true);el.oncancel=e=>{e.preventDefault();finish(false);};if(device)closeDialog=openDeviceDialog(el,()=>finish(false));else{el.showModal();closeDialog=()=>el.close();}no.focus();});}};
  window.MetaPOS={Button,NavBar,FieldItem,Input,Search,HotPopup,HotDatePicker,Icon,dialog,toast};
})();
