(() => {
const rows=document.getElementById('bondRepoRows');
const status=document.getElementById('bondRepoStatus');
const search=document.getElementById('bondRepoSearch');
const editor=document.getElementById('bondRepoEditor');
const form=document.getElementById('bondRepoForm');
const formStatus=document.getElementById('bondRepoFormStatus');
let items=[],pollTimer=0,editingStorageKey='';
const fields=['name','issueDate','maturityDate','couponRate','couponIntervalMonths','faceValue','description'];
const show=value=>value===undefined||value===null||value===''?'—':String(value);
function render(){
  const query=normalizedKey(search.value);
  const filtered=items.filter(item=>!query||normalizedKey(item.symbol).includes(query)||normalizedKey(item.name).includes(query));
  rows.replaceChildren();
  for(const item of filtered){
    const tr=document.createElement('tr');
    const values=[item.symbol,item.name,item.issueDate,item.maturityDate,item.couponRate==null?'':String(item.couponRate)+'٪',item.couponIntervalMonths==null?'':String(item.couponIntervalMonths)+' ماه',item.faceValue==null?'':Number(item.faceValue).toLocaleString('fa-IR'),item.description];
    for(const value of values){const td=document.createElement('td');td.textContent=show(value);tr.appendChild(td);}
    const td=document.createElement('td'),button=document.createElement('button');button.type='button';button.className='btn-soft';button.textContent='ویرایش';button.addEventListener('click',()=>edit(item));td.appendChild(button);tr.appendChild(td);rows.appendChild(tr);
  }
  if(!filtered.length){const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=9;td.textContent=items.length?'نتیجه‌ای یافت نشد.':'هنوز اطلاعاتی ثبت نشده است.';tr.appendChild(td);rows.appendChild(tr);}
}
function edit(item){
  form.reset();formStatus.textContent='';editor.hidden=false;form.elements.symbol.readOnly=!!item;editingStorageKey=item?.storageKey||'';
  form.elements.symbol.value=item?.symbol||'';
  document.getElementById('bondRepoFormTitle').textContent=item?'ویرایش اطلاعات دستی '+item.symbol:'ثبت مشخصات اوراق';
  for(const field of fields){
    const input=form.elements[field];input.value=item?.manual?.[field]??'';
    if(input.tagName!=='SELECT')input.placeholder=item?.[field]!=null&&item?.[field]!==''?String(item[field]):(field==='issueDate'||field==='maturityDate'?'۱۴۰۵/۰۱/۰۱':'');
  }
  editor.scrollIntoView({behavior:'smooth',block:'start'});
}
async function load(){
  const response=await fetch('/api/bond-database',{cache:'no-store'});
  const data=await response.json();if(!response.ok)throw Error(data.message||'دریافت اطلاعات ناموفق بود.');
  items=data.data;window.bondDatabaseItems=items;window.dispatchEvent(new Event('bond-database-updated'));render();
  status.textContent=data.sync?.running?data.sync.message:(data.sync?.message||`${items.length.toLocaleString('fa-IR')} نماد در پایگاه داده`);
  document.getElementById('bondRepoSync').disabled=!!data.sync?.running;
  clearTimeout(pollTimer);if(data.sync?.running)pollTimer=setTimeout(()=>load().catch(report),3000);
}
function report(error){status.textContent=error.message||'ارتباط با سرور برقرار نشد.';}
search.addEventListener('input',render);
document.getElementById('bondRepoNew').addEventListener('click',()=>edit(null));
document.getElementById('bondRepoCancel').addEventListener('click',()=>{editor.hidden=true;});
document.getElementById('bondRepoSync').addEventListener('click',async()=>{
  try{const response=await fetch('/api/bond-database/sync',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});const data=await response.json();if(!response.ok)throw Error(data.message);await load();}catch(error){report(error);}
});
form.addEventListener('submit',async event=>{
  event.preventDefault();formStatus.textContent='در حال ذخیره…';
  try{const payload=Object.fromEntries(new FormData(form));if(editingStorageKey)payload.storageKey=editingStorageKey;const response=await fetch('/api/bond-database',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});const data=await response.json();if(!response.ok)throw Error(data.message);editor.hidden=true;await load();status.textContent='مشخصات اوراق ذخیره شد.';}catch(error){formStatus.textContent=error.message||'ذخیره انجام نشد.';}
});
load().catch(report);
})();
