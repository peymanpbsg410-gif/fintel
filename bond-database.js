(() => {
const rows=document.getElementById('bondRepoRows');
const status=document.getElementById('bondRepoStatus');
const search=document.getElementById('bondRepoSearch');
const filterCount=document.getElementById('bondRepoFilterCount');
const filterInputs=[...document.querySelectorAll('[data-bond-filter]')];
const sortButtons=[...document.querySelectorAll('[data-bond-sort]')];
const editor=document.getElementById('bondRepoEditor');
const list=document.getElementById('bondRepoList');
const form=document.getElementById('bondRepoForm');
const formStatus=document.getElementById('bondRepoFormStatus');
const syncButton=document.getElementById('bondRepoSync');
const overlay=document.getElementById('bondSyncOverlay');
const overlayMessage=document.getElementById('bondSyncMessage');
let items=[],pollTimer=0,editingStorageKey='',editingStorageSymbol='',syncLocked=false,renderPending=true,searchTimer=0,itemsSignature='';
let sortKey='',sortDirection=1;
const sortCollator=new Intl.Collator('fa',{numeric:true,sensitivity:'base'});
const fields=['name','issueDate','maturityDate','couponRate','couponIntervalMonths','faceValue','description'];
const show=value=>value===undefined||value===null||value===''?'—':String(value);
const filterText=value=>normalizedKey(value??'').replace(/[٬،,]/g,'').replace(/٫/g,'.');
function filterValue(value,key){const text=filterText(value);return key==='issueDate'||key==='maturityDate'?text.replace(/[-.]/g,'/'):text;}
function sortValue(item,key){
  if(key==='source')return item.isManual?'دستی':'فرابورس';
  if(key==='frozen')return item.isFrozen?1:0;
  const value=item[key];
  if(value===null||value===undefined||String(value).trim()==='')return null;
  if(key==='issueDate'||key==='maturityDate'){
    const raw=faToEn(value).trim(),parts=raw.match(/^(\d{4})[/.-](\d{1,2})[/.-](\d{1,2})$/);
    if(!parts||Number(parts[2])<1||Number(parts[2])>12||Number(parts[3])<1||Number(parts[3])>31)return null;
    const normalized=normDate(raw);
    return /^\d{4}-\d{2}-\d{2}$/.test(normalized)?normalized:null;
  }
  if(['couponRate','couponIntervalMonths','faceValue'].includes(key)){
    const number=Number(faToEn(value).replace('٫','.'));
    return Number.isFinite(number)?number:null;
  }
  return String(value).trim();
}
function updateSortHeaders(){
  for(const button of sortButtons){
    const active=button.dataset.bondSort===sortKey,header=button.closest('th');
    if(active)header.setAttribute('aria-sort',sortDirection===1?'ascending':'descending');else header.removeAttribute('aria-sort');
    button.querySelector('span').textContent=active?(sortDirection===1?'↑':'↓'):'↕';
  }
}
function setSyncLocked(locked,message){
  syncLocked=locked;syncButton.disabled=locked;overlay.hidden=!locked;
  for(const element of [document.querySelector('header.header'),document.getElementById('sidebarToggle'),document.getElementById('mainNavigation'),document.querySelector('main'),document.querySelector('footer.site-footer')])if(element)element.inert=locked;
  if(message)overlayMessage.textContent=message;
  if(locked)overlay.focus();
}
function render(){
  if(!document.getElementById('bond-repository').classList.contains('active')){renderPending=true;return;}
  renderPending=false;
  const query=normalizedKey(search.value);
  const filters=filterInputs.map(input=>({key:input.dataset.bondFilter,value:filterValue(input.value,input.dataset.bondFilter)})).filter(filter=>filter.value);
  const activeItems=items.filter(item=>!item.isMatured);
  const filtered=activeItems.filter(item=>{
    if(query&&!normalizedKey(item.symbol).includes(query)&&!normalizedKey(item.name).includes(query)&&!(item.aliases||[]).some(alias=>normalizedKey(alias).includes(query)))return false;
    return filters.every(({key,value})=>{
      if(key==='source')return (item.isManual?'manual':'ifb')===value;
      if(key==='frozen')return (item.isFrozen?'yes':'no')===value;
      if(key==='symbol')return [item.symbol,...(item.aliases||[])].some(symbol=>filterValue(symbol,key).includes(value));
      return filterValue(item[key],key).includes(value);
    });
  });
  if(sortKey){
    const values=new Map(filtered.map(item=>[item,sortValue(item,sortKey)]));
    filtered.sort((first,second)=>{
      const left=values.get(first),right=values.get(second);
      if(left===null||right===null)return left===right?0:left===null?1:-1;
      return sortDirection*(typeof left==='number'&&typeof right==='number'?left-right:sortCollator.compare(left,right));
    });
  }
  filterCount.textContent=`${filtered.length.toLocaleString('fa-IR')} مورد از ${activeItems.length.toLocaleString('fa-IR')} اوراق سررسیدنشده`;
  const fragment=document.createDocumentFragment();
  for(const item of filtered){
    const tr=document.createElement('tr');
    const values=[item.symbol,item.name,item.issueDate,item.maturityDate,item.couponRate==null?'':String(item.couponRate)+'٪',item.couponIntervalMonths==null?'':String(item.couponIntervalMonths)+' ماه',item.faceValue==null?'':Number(item.faceValue).toLocaleString('fa-IR'),item.description];
    const instrumentUrl=item.ifbUrl||(item.ifbId?`https://www.ifb.ir/Instrumentsmfi.aspx?id=${encodeURIComponent(item.ifbId)}`:'');
    for(let i=0;i<values.length;i++){
      const td=document.createElement('td');
      if(i===0&&instrumentUrl&&values[i]){
        const a=document.createElement('a');
        a.href=instrumentUrl;
        a.target='_blank';
        a.rel='noopener noreferrer';
        a.className='bond-symbol-link';
        a.textContent=show(values[i]);
        a.title='?????? ?? ???? ????';
        td.appendChild(a);
      }else{
        td.textContent=show(values[i]);
      }
      tr.appendChild(td);
    }
    const sourceCell=document.createElement('td'),badge=document.createElement('span');badge.className='bond-source'+(item.isManual?' manual':'');badge.textContent=item.isManual?'دستی':'فرابورس';sourceCell.appendChild(badge);tr.appendChild(sourceCell);
    const freezeCell=document.createElement('td'),freezeLabel=document.createElement('label'),freeze=document.createElement('input');freezeLabel.className='bond-freeze-control';freeze.type='checkbox';freeze.checked=!!item.isFrozen;freeze.setAttribute('aria-label','تثبیت اطلاعات '+item.symbol);freeze.addEventListener('change',async()=>{
      const requested=freeze.checked;
      const prev=!!item.isFrozen;
      item.isFrozen=requested;
      for(const entry of items){
        if(entry===item) continue;
        const sameIsin=item.isin&&entry.isin&&item.isin===entry.isin;
        const keys=new Set(item.storageKeys||[item.storageKey]);
        const sharesKey=(entry.storageKeys||[entry.storageKey]).some(k=>keys.has(k));
        if(sameIsin||sharesKey) entry.isFrozen=requested;
      }
      itemsSignature=JSON.stringify(items);
      window.bondDatabaseItems=items;
      render();
      status.textContent=requested?('????????? '+item.symbol+' ???? ??.'):('???? ????????? '+item.symbol+' ??????? ??.');
      try{
        const response=await fetch('/api/bond-database/freeze',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({storageKey:item.storageKey,frozen:requested})});
        const data=await response.json().catch(()=>({}));
        if(!response.ok)throw Error(data.message||'????? ????? ???? ?????? ???.');
      }catch(error){
        for(const entry of items){
          const sameIsin=item.isin&&entry.isin&&item.isin===entry.isin;
          const keys=new Set(item.storageKeys||[item.storageKey]);
          const sharesKey=(entry.storageKeys||[entry.storageKey]).some(k=>keys.has(k));
          if(entry===item||sameIsin||sharesKey) entry.isFrozen=prev;
        }
        itemsSignature=JSON.stringify(items);window.bondDatabaseItems=items;render();
        report(error);
      }
    });freezeLabel.append(freeze,document.createTextNode('تثبیت'));freezeCell.appendChild(freezeLabel);tr.appendChild(freezeCell);
    const refreshCell=document.createElement('td'),refresh=document.createElement('button');refresh.type='button';refresh.className='btn-soft';refresh.textContent='به‌روزرسانی';refresh.setAttribute('aria-label','به‌روزرسانی '+item.symbol);refresh.disabled=!!(item.isFrozen||item.isManual);refresh.title=refresh.disabled?'اوراق تثبیت‌شده یا ثبت‌شده به‌صورت دستی به‌روزرسانی نمی‌شوند':'دریافت مشخصات همین نماد از فرابورس';refresh.addEventListener('click',async()=>{refresh.disabled=true;refresh.textContent='?? ??? ??????...';try{const response=await fetch('/api/bond-database/refresh',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({storageKey:item.storageKey})});const data=await response.json();if(!response.ok)throw Error(data.message||'????????? ???? ?????? ???.');const updated=data.item||(data.changes?Object.assign({},item,data.changes,data.updatedAt?{updatedAt:data.updatedAt}:{ }):null);if(updated){const idx=items.findIndex(entry=>(entry.storageKeys||[entry.storageKey]).some(k=>((item.storageKeys||[item.storageKey]).includes(k))));if(idx>=0){items[idx]=Object.assign({},items[idx],data.changes||{},data.updatedAt?{updatedAt:data.updatedAt}:{},data.item||{});}else{const idx2=items.indexOf(item);if(idx2>=0)items[idx2]=Object.assign({},item,data.changes||{},data.updatedAt?{updatedAt:data.updatedAt}:{},data.item||{});}itemsSignature=JSON.stringify(items);window.bondDatabaseItems=items;window.dispatchEvent(new Event('bond-database-updated'));render();}else{await load();}status.textContent='??????? '+(data.symbol||item.symbol)+' ????????? ??.'+(data.nameAvailable?'':' ??? ????? ?? ???? ???? ????? ???? ? ?? ???? ???? ???? ???? ???? ???.');}catch(error){report(error);}finally{const current=items.find(entry=>(entry.storageKeys||[entry.storageKey]).includes(item.storageKey))||item;refresh.disabled=!!(current.isFrozen||current.isManual);refresh.textContent='?????????';}});refreshCell.appendChild(refresh);tr.appendChild(refreshCell);
    const td=document.createElement('td'),button=document.createElement('button');button.type='button';button.className='btn-soft';button.textContent='ویرایش';button.addEventListener('click',()=>edit(item));td.appendChild(button);tr.appendChild(td);fragment.appendChild(tr);
  }
  if(!filtered.length){const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=12;td.textContent=query||filters.length?'نتیجه‌ای برای فیلترهای انتخاب‌شده یافت نشد.':'اوراق سررسیدنشده‌ای ثبت نشده است.';tr.appendChild(td);fragment.appendChild(tr);}
  rows.replaceChildren(fragment);
}
function edit(item){
  form.reset();formStatus.textContent='';list.hidden=true;editor.hidden=false;form.elements.symbol.readOnly=!!item;editingStorageKey=item?.storageKey||'';editingStorageSymbol=item?.storageSymbol||'';
  form.elements.symbol.value=item?.symbol||'';
  document.getElementById('bondRepoFormTitle').textContent=item?'ویرایش اطلاعات دستی '+item.symbol:'ثبت مشخصات اوراق';
  for(const field of fields){const input=form.elements[field];input.value=item?.manual?.[field]??'';if(input.tagName!=='SELECT')input.placeholder=item?.[field]!=null&&item?.[field]!==''?String(item[field]):(field==='issueDate'||field==='maturityDate'?'۱۴۰۵/۰۱/۰۱':'');}
  editor.scrollIntoView({block:'start'});document.getElementById('bondRepoFormTitle').focus({preventScroll:true});
}
function closeEditor(){editor.hidden=true;list.hidden=false;document.getElementById('bondRepoNew').focus({preventScroll:true});}
async function load(){
  const response=await fetch('/api/bond-database',{cache:'no-store'});
  const data=await response.json();if(!response.ok)throw Error(data.message||'دریافت اطلاعات ناموفق بود.');
  const nextItems=Array.isArray(data.data)?data.data:[],signature=JSON.stringify(nextItems);
  if(signature!==itemsSignature){items=nextItems;itemsSignature=signature;window.bondDatabaseItems=items;window.dispatchEvent(new Event('bond-database-updated'));render();}
  const running=!!data.sync?.running;setSyncLocked(running,data.sync?.message||'لطفاً تا پایان دریافت اطلاعات فرابورس منتظر بمانید.');
  status.textContent=data.sync?.message||`${items.filter(item=>!item.isMatured).length.toLocaleString('fa-IR')} نماد سررسیدنشده در پایگاه داده`;
  clearTimeout(pollTimer);if(running)pollTimer=setTimeout(poll,3000);
}
function report(error){status.textContent=error.message||'ارتباط با سرور برقرار نشد.';}
function poll(){load().catch(error=>{report(error);if(syncLocked){overlayMessage.textContent='ارتباط با سرور قطع شد؛ در حال تلاش مجدد برای بررسی وضعیت…';pollTimer=setTimeout(poll,3000);}});}
search.addEventListener('input',()=>{clearTimeout(searchTimer);searchTimer=setTimeout(render,120);});
for(const button of sortButtons)button.addEventListener('click',()=>{
  const key=button.dataset.bondSort;
  if(sortKey===key)sortDirection=-sortDirection;else{sortKey=key;sortDirection=1;}
  updateSortHeaders();render();
});
for(const input of filterInputs)input.addEventListener(input.tagName==='SELECT'?'change':'input',()=>{clearTimeout(searchTimer);searchTimer=setTimeout(render,input.tagName==='SELECT'?0:120);});
document.getElementById('bondRepoClearFilters').addEventListener('click',()=>{clearTimeout(searchTimer);search.value='';for(const input of filterInputs)input.value='';render();search.focus();});
document.querySelector('[data-tab="bond-repository"]').addEventListener('click',()=>{if(renderPending)render();});
window.addEventListener('tablo-edit-maturity',event=>{
  const item=event.detail?.item||null,symbol=event.detail?.symbol||'';
  document.querySelector('[data-tab="bond-repository"]').click();
  search.value=item?.symbol||symbol;render();edit(item);
  if(!item)form.elements.symbol.value=symbol;
  form.elements.maturityDate.focus({preventScroll:true});
});
document.getElementById('bondRepoNew').addEventListener('click',()=>edit(null));
document.getElementById('bondRepoCancel').addEventListener('click',closeEditor);
document.getElementById('bondRepoBack').addEventListener('click',closeEditor);
const refreshVisibleButton=document.getElementById('bondRepoRefreshVisible');
async function refreshItemsBulk(list){
  const total=list.length;
  if(!total){status.textContent='????? ???? ????????? ???? ?????.';return;}
  let done=0,ok=0,failed=0;
  const queue=list.slice();
  const workers=Array.from({length:Math.min(4,queue.length)},()=> (async()=>{
    while(queue.length){
      const item=queue.shift();
      try{
        const response=await fetch('/api/bond-database/refresh',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({storageKey:item.storageKey})});
        const data=await response.json();
        if(!response.ok)throw Error(data.message||'????????? ?????? ???.');
        const idx=items.findIndex(entry=>(entry.storageKeys||[entry.storageKey]).some(k=>((item.storageKeys||[item.storageKey]).includes(k))));
        if(idx>=0){items[idx]=Object.assign({},items[idx],data.changes||{},data.updatedAt?{updatedAt:data.updatedAt}:{},data.item||{});itemsSignature=JSON.stringify(items);window.bondDatabaseItems=items;}
        ok++;
      }catch(_){failed++;}
      done++;
      status.textContent=`????????? ????? ??????????????: ${done.toLocaleString('fa-IR')} ?? ${total.toLocaleString('fa-IR')} (????: ${ok.toLocaleString('fa-IR')}? ??????: ${failed.toLocaleString('fa-IR')})`;
    }
  })());
  await Promise.all(workers);
  window.dispatchEvent(new Event('bond-database-updated'));
  render();
  status.textContent=`????????? ????? ?????????????? ???? ??: ${ok.toLocaleString('fa-IR')} ????? ${failed.toLocaleString('fa-IR')} ?????? ?? ${total.toLocaleString('fa-IR')} ????.`;
}
if(refreshVisibleButton)refreshVisibleButton.addEventListener('click',async()=>{
  if(syncLocked)return;
  const query=normalizedKey(search.value);
  const filters=filterInputs.map(input=>({key:input.dataset.bondFilter,value:filterValue(input.value,input.dataset.bondFilter)})).filter(filter=>filter.value);
  const candidates=items.filter(item=>!item.isMatured&&!item.isFrozen&&!item.isManual).filter(item=>{
    if(query&&!normalizedKey(item.symbol).includes(query)&&!normalizedKey(item.name).includes(query)&&!(item.aliases||[]).some(alias=>normalizedKey(alias).includes(query)))return false;
    return filters.every(({key,value})=>{
      if(key==='source')return (item.isManual?'manual':'ifb')===value;
      if(key==='frozen')return (item.isFrozen?'yes':'no')===value;
      if(key==='symbol')return [item.symbol,...(item.aliases||[])].some(symbol=>filterValue(symbol,key).includes(value));
      return filterValue(item[key],key).includes(value);
    });
  });
  refreshVisibleButton.disabled=true;
  try{await refreshItemsBulk(candidates);}finally{refreshVisibleButton.disabled=false;}
});
syncButton.addEventListener('click',async()=>{
  if(syncLocked)return;setSyncLocked(true,'در حال ارسال درخواست به‌روزرسانی…');
  try{const response=await fetch('/api/bond-database/sync',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});const data=await response.json();if(!response.ok&&response.status!==409){setSyncLocked(false);throw Error(data.message||'درخواست به‌روزرسانی ثبت نشد.');}poll();}
  catch(error){report(error);if(syncLocked){overlayMessage.textContent='در حال بررسی وضعیت درخواست…';pollTimer=setTimeout(poll,3000);}}
});
document.getElementById('bondRepoExport').addEventListener('click',async()=>{
  try{
    const XLSX=await ensureXlsxLoaded();
    const header=['نماد','نام اوراق','تاریخ انتشار','تاریخ سررسید','نرخ سود (درصد)','دوره پرداخت سود (ماه)','ارزش اسمی (ریال)','توضیحات','منبع اطلاعات'];
    const data=items.filter(item=>!item.isMatured).map(item=>[item.symbol||'',item.name||'',item.issueDate||'',item.maturityDate||'',item.couponRate??'',item.couponIntervalMonths??'',item.faceValue??'',item.description||'',item.isManual?'دستی':'فرابورس']);
    const sheet=XLSX.utils.aoa_to_sheet([header,...data]);sheet['!cols']=[{wch:17},{wch:38},{wch:18},{wch:18},{wch:18},{wch:24},{wch:22},{wch:45},{wch:18}];sheet['!autofilter']={ref:XLSX.utils.encode_range({s:{r:0,c:0},e:{r:data.length,c:header.length-1}})};
    const workbook=XLSX.utils.book_new();workbook.Workbook={Views:[{RTL:true}]};XLSX.utils.book_append_sheet(workbook,sheet,'پایگاه داده اوراق');XLSX.writeFile(workbook,'Fintelmp-bond-database.xlsx');
  }catch(error){report(Error('خروجی اکسل آماده نشد؛ اتصال اینترنت و بارگذاری کتابخانه اکسل را بررسی کنید.'));}
});
form.addEventListener('submit',async event=>{
  event.preventDefault();formStatus.textContent='در حال ذخیره…';
  try{const payload=Object.fromEntries(new FormData(form));if(editingStorageKey){payload.storageKey=editingStorageKey;payload.storageSymbol=editingStorageSymbol;}const response=await fetch('/api/bond-database',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});const data=await response.json();if(!response.ok)throw Error(data.message);closeEditor();await load();status.textContent='مشخصات اوراق به‌صورت دستی ذخیره شد.';}catch(error){formStatus.textContent=error.message||'ذخیره انجام نشد.';}
});
window.bondDatabaseReady=load().catch(error=>{report(error);if(syncLocked){overlayMessage.textContent='ارتباط با سرور قطع شد؛ در حال تلاش مجدد برای بررسی وضعیت…';pollTimer=setTimeout(poll,3000);}throw error;});
window.bondDatabaseReady.catch(()=>{});
})();
