// Fintelmp - شمسی کامل + بالک جداگانه + حفظ دیتا
let bonds=[
{s:"اخزا 212",cat:"اخزا",code:"606256",isin:"IRO6B6062561",last:885400,close:884100,vol:154200,val:136.5,coupon:0,face:1000000,mat:"2027-03-15",issue:"2024-03-15",pub:"خزانه‌داری",period:"بدون کوپن (تنزیلی)",ytmIfb:31.2},
{s:"اخزا 211",cat:"اخزا",code:"606198",isin:"IRO6B6061981",last:912300,close:911000,vol:98200,val:89.4,coupon:0,face:1000000,mat:"2026-12-20",issue:"2023-12-20",pub:"خزانه‌داری",period:"بدون کوپن",ytmIfb:30.1},
{s:"اراد 212",cat:"اراد",code:"604312",isin:"IRO6D6043121",last:985000,close:984200,vol:45200,val:44.5,coupon:18,face:1000000,mat:"2028-06-10",issue:"2023-06-10",pub:"دولت-اسناد",period:"سالانه",ytmIfb:29.4},
{s:"اراد 208",cat:"اراد",code:"604188",isin:"IRO6D6041881",last:991200,close:990500,vol:31200,val:30.9,coupon:20,face:1000000,mat:"2027-09-01",issue:"2022-09-01",pub:"دولت-اسناد",period:"سالانه",ytmIfb:29.8},
{s:"گام 0512",cat:"گام",code:"709812",isin:"IRO6G7098121",last:920500,close:919800,vol:62300,val:57.3,coupon:0,face:1000000,mat:"2027-01-25",issue:"2024-01-25",pub:"بانک تجارت",period:"تنزیلی",ytmIfb:32.5},
{s:"اجاد 42",cat:"اجاد",code:"711042",isin:"IRO6J7110421",last:945000,close:943500,vol:28400,val:26.8,coupon:12,face:1000000,mat:"2027-07-12",issue:"2023-07-12",pub:"شرکت صنعتی",period:"سالانه",ytmIfb:31.8}
];
let profits=[];try{profits=JSON.parse(localStorage.getItem("profits")||"[]");}catch(e){profits=[];}
let dailyProfitRecords=[];let dailyProfitSelectedIsin="";try{const savedDailyProfits=JSON.parse(localStorage.getItem("fintelmp_daily_profit_v1")||"[]");if(Array.isArray(savedDailyProfits))dailyProfitRecords=savedDailyProfits;}catch(e){dailyProfitRecords=[];}

try{let v2=JSON.parse(localStorage.getItem("profits_v2")||"[]");if(v2.length&&!profits.length){profits=v2;localStorage.setItem("profits",JSON.stringify(profits));}}catch(e){}
let currentBond=bonds[0].s, filterCat="all", charts={},liveUpdateTime=null,liveRequestActive=false,debtMarketRows=[],debtMarketDisplayedRows=[],debtMarketCategoryFilter="all",ifbMarketRows=[],ifbMarketMap=new Map(),ifbDetailRequest=0,marketSortColumn="symbol",marketSortDirection="asc",relativeMarketScores=new WeakMap(),debtMarketChartsSignature="",currentAuthUser=null;
let marketHistoryDays=[],selectedMarketHistoryDate="",marketHistoryLoadActive=false,marketArchiveViewData=null,marketArchiveIfbRows=[],marketArchiveIfbMap=new Map(),marketHistorySettings={backupTime:"21:00"},liveMarketStale=false,liveRetryTimer=0;
const marketHistoryArchiveCache=new Map();
let selectedBondDetailCache=new Map(),selectedBondHolderCache=new Map();
const LIVE_REFRESH_MS=60000;
const MARKET_TABLE_PAGE_SIZE = 100;
let marketTablePage = 0, marketSearchTimer = 0;
let relativeScoreRowsCache = null, relativeScoreScopeCache = null, relativeScoreIfbCache = null;
let marketChartRowsCache = null, marketChartScopeCache = null, marketChartIfbCache = null;
let marketSummaryRowsCache = null, marketSummaryScopeCache = null, marketSummaryIfbCache = null;

let xlsxLoadPromise = null;
function ensureXlsxLoaded() {
  if (window.XLSX) return Promise.resolve(window.XLSX);
  if (xlsxLoadPromise) return xlsxLoadPromise;
  xlsxLoadPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js";
    script.async = true;
    script.onload = () => {
      if (window.XLSX) resolve(window.XLSX);
      else { xlsxLoadPromise = null; reject(new Error("Excel library did not initialize")); }
    };
    script.onerror = () => {
      xlsxLoadPromise = null;
      reject(new Error("Excel library could not be downloaded"));
    };
    document.head.appendChild(script);
  });
  return xlsxLoadPromise;
}

bonds.forEach(b=>{b.live=false;});
function saveP(){localStorage.setItem("profits",JSON.stringify(profits));}
function div(a,b){return Math.floor(a/b);}function mod(a,b){return a-Math.floor(a/b)*b;}
function jalCal(jy){var breaks=[-61,9,38,199,426,686,756,818,1111,1181,1210,1635,2060,2097,2192,2262,2324,2394,2456,3178],bl=breaks.length,gy=jy+621,leapJ=-14,jp=breaks[0],jm,jump,leap,leapG,march,n,i;for(i=1;i<bl;i++){jm=breaks[i];jump=jm-jp;if(jy<jm)break;leapJ=leapJ+div(jump,33)*8+div(mod(jump,33),4);jp=jm;}n=jy-jp;leapJ=leapJ+div(n,33)*8+div(mod(n,33)+3,4);if(mod(jump,33)===4&&jump-n===4)leapJ+=1;leapG=div(gy,4)-div((div(gy,100)+1)*3,4)-150;march=20+leapJ-leapG;if(jump-n<6)n=n-jump+div(jump+4,33)*33;leap=mod(mod(n+1,33)-1,4);if(leap===-1)leap=4;return{leap:leap,gy:gy,march:march};}
function g2d(gy,gm,gd){var d=div((gy+div(gm-8,6)+100100)*1461,4)+div(153*mod(gm+9,12)+2,5)+gd-34840408;d=d-div(div(gy+100100+div(gm-8,6),100)*3,4)+752;return d;}
function d2g(jdn){var j=4*jdn+139361631;j=j+div(div(4*jdn+183187720,146097)*3,4)*4-3908;var i=div(mod(j,1461),4)*5+308;var gd=div(mod(i,153),5)+1;var gm=mod(div(i,153),12)+1;var gy=div(j,1461)-100100+div(8-gm,6);return{gy:gy,gm:gm,gd:gd};}
function d2j(jdn){var gy=d2g(jdn).gy,jy=gy-621,r=jalCal(jy),jdn1f=g2d(gy,3,r.march),jd,jm,k;k=jdn-jdn1f;if(k>=0){if(k<=185){jm=1+div(k,31);jd=mod(k,31)+1;return{jy:jy,jm:jm,jd:jd};}else k-=186;}else{jy-=1;k+=179;if(r.leap===1)k+=1;}jm=7+div(k,30);jd=mod(k,30)+1;return{jy:jy,jm:jm,jd:jd};}
function toJalaali(gy,gm,gd){return d2j(g2d(gy,gm,gd));}
function j2d(jy,jm,jd){var r=jalCal(jy);return g2d(r.gy,3,r.march)+(jm-1)*31-div(jm,7)*(jm-7)+jd-1;}
function j2g(jy,jm,jd){return d2g(j2d(jy,jm,jd));}
function faNum(x){return String(x).replace(/[0-9]/g,d=>"۰۱۲۳۴۵۶۷۸۹"[d]);}
function pad2(n){return String(n).padStart(2,"0");}
function persianDateParts(year,month,day){
  const date=new Date(Date.UTC(year,month-1,day,12));
  const parts=new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn",{timeZone:"UTC",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(date);
  const value=Object.fromEntries(parts.filter(part=>part.type==="year"||part.type==="month"||part.type==="day").map(part=>[part.type,part.value]));
  return value;
}
function formatJalali(iso){if(!iso)return "—";let s=String(iso).slice(0,10).split("-");if(s.length!==3)return String(iso);let [year,month,day]=s.map(Number);if(!year||month<1||month>12||day<1||day>31)return String(iso);let j=persianDateParts(year,month,day);return j.year+"/"+j.month+"/"+j.day;}
function formatJalaliShort(iso){return formatJalali(iso);}
function jalToday(){const parts=new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn",{timeZone:"Asia/Tehran",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());const value=Object.fromEntries(parts.filter(part=>part.type==="year"||part.type==="month"||part.type==="day").map(part=>[part.type,part.value]));return value.year+"/"+value.month+"/"+value.day;}
function fullBondName(b){const labels={اخزا:"اسناد خزانه اسلامی",اراد:"اسناد مرابحه عام دولت",گام:"گواهی اعتبار مولد",اجاد:"صکوک اجاره",akhza:"اسناد خزانه اسلامی",arad:"اسناد مرابحه عام دولت",sukuk:"صکوک",mosharekat:"اوراق مشارکت",other:"اوراق بدهی"};const title=b.categoryLabel||labels[b.cat]||"اوراق بدهی";return title+" — نماد "+b.s+(b.code&&b.code!=="—"?" | شناسه "+b.code:"");}
function faToEn(s){return String(s==null?"":s).replace(/[۰-۹]/g,d=>"۰۱۲۳۴۵۶۷۸۹".indexOf(d)).replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/٬|،|,/g,"").trim();}
function apiNumber(value){if(value==null||value==="")return null;const n=Number(faToEn(String(value)).replace(/[^0-9.+-]/g,""));return Number.isFinite(n)?n:null;}
function apiField(record,keys){for(const key of keys){if(record&&record[key]!=null&&record[key]!=="")return record[key];}return null;}
function extractQuoteRows(payload,depth=0){
  if(depth>4||payload==null)return[];
  if(Array.isArray(payload))return payload.flatMap(item=>extractQuoteRows(item,depth+1));
  if(typeof payload!=="object")return[];
  for(const key of ["data","quotes","items","results","result","instruments"]){if(payload[key]!=null)return extractQuoteRows(payload[key],depth+1);}
  if(payload.symbol!=null||payload.lVal18AFC!=null)return[payload];
  if(["last","lastPrice","last_price","price","pDrCotVal","close","closePrice","pClosing","pc","قیمت","آخرین معامله"].some(k=>payload[k]!=null))return[payload];
  return Object.entries(payload).filter(([,value])=>value&&typeof value==="object").flatMap(([key,value])=>extractQuoteRows({...value,_key:key},depth+1));
}
function normalizeArabicPersianText(value){return String(value==null?"":value).normalize("NFKC").replace(/[يى]/g,"ی").replace(/ك/g,"ک").replace(/[أإآٱ]/g,"ا").replace(/ة/g,"ه").replace(/[ؤ]/g,"و").replace(/[ئ]/g,"ی").replace(/[\u064B-\u065F\u0670\u06D6-\u06EDـ]/g,"").replace(/[\u200c\u200f\u202a-\u202e]/g," ").toLocaleLowerCase("fa-IR");}
function normalizedKey(value){return faToEn(normalizeArabicPersianText(value)).replace(/\s+/g,"").trim();}
function quoteForBond(row){
  const last=apiNumber(apiField(row,["last","lastPrice","last_price","price","pDrCotVal","pl","قیمت آخرین","آخرین معامله"]));
  const close=apiNumber(apiField(row,["close","closePrice","close_price","pClosing","pc","closingPrice","قیمت پایانی"]));
  const volume=apiNumber(apiField(row,["volume","vol","qTotTran5J","qTotTran","حجم"]));
  let value=apiNumber(apiField(row,["value_m_toman","valueMillionToman","turnover_m_toman","tradeValueM","val","ارزش_میلیون_تومان"]));
  if(value==null){const rawValue=apiNumber(apiField(row,["tradeValue","trade_value","qTotCap","totalValue"]));if(rawValue!=null)value=rawValue/10000000;}
  if((last==null||last<=0)&&(close==null||close<=0))return null;
  return{last:last>0?last:close,close:close>0?close:last,volume,value};
}
function findBondForQuote(row){
  const keys=[row.symbol,row.lVal18AFC,row.s,row.ticker,row.name,row.lVal30,row.instrumentName,row.Symbol,row.SYMBOL,row["نماد"],row._key,row.code,row.insCode,row.instrumentId,row.instrumentID,row.isin,row.ISIN].map(normalizedKey).filter(Boolean);
  return bonds.find(b=>[b.s,b.code,b.isin].some(k=>keys.includes(normalizedKey(k))));
}
function setMarketStatus(state,detail){
  const label=document.getElementById("marketLiveState"),updated=document.getElementById("marketLiveUpdated"),dot=document.getElementById("marketLiveDot"),panel=label&&label.closest(".market-status-stat");
  if(!label||!updated||!dot)return;
  if(marketArchiveViewData&&state!=="archive"){
    state="archive";
    const captures=Array.isArray(marketArchiveViewData.captures)?marketArchiveViewData.captures:[];
    const latest=captures[captures.length-1];
    detail=`نمای تاریخی ${formatJalali(marketArchiveViewData.date)}${latest?` • آخرین ثبت ${marketHistoryTime(latest.capturedAt)}`:""}`;
  }
  const messages={loading:"در حال دریافت قیمت‌ها...",live:"قیمت بازار به‌روز است",stale:"اتصال برقرار نشد",idle:"در انتظار اتصال به بازار",archive:"نمای تاریخی بازار"};
  label.textContent=messages[state]||state;updated.textContent=detail||"";
  dot.className="market-live-dot"+(state==="live"?" is-live":state==="loading"?" is-loading":state==="stale"?" is-stale":"");
  if(panel)panel.dataset.state=state;
}
function formatQuote(value,live,digits=0){const n=Number(value)||0;const shown=digits?n.toLocaleString("fa-IR",{minimumFractionDigits:digits,maximumFractionDigits:digits}):n.toLocaleString("fa-IR");return live?shown:`<span class="sample-value">${shown}</span><small class="sample-tag">نمونه</small>`;}
function liveTimestamp(){return liveUpdateTime?new Date(liveUpdateTime).toLocaleTimeString("fa-IR",{hour:"2-digit",minute:"2-digit",second:"2-digit"}):"";}
function normDate(v){if(v==null||v==="")return "";if(v instanceof Date&&!isNaN(v))return v.toISOString().slice(0,10);if(typeof v==="number"&&v>20000&&v<60000){const d=new Date(Math.round((v-25569)*86400*1000));return d.toISOString().slice(0,10);}let s=faToEn(String(v)).replace(/\\/g,"/").split(" ")[0].split("T")[0].replace(/\//g,"-").replace(/\.|_/g,"-");let p=s.split("-");if(p.length!==3)return s;let y=parseInt(p[0],10),m=parseInt(p[1],10),d=parseInt(p[2],10);if(!(y>0&&m>=1&&m<=12&&d>=1&&d<=31))return s;if(y>=1300&&y<=1500){try{let g=j2g(y,m,d);return g.gy+"-"+pad2(g.gm)+"-"+pad2(g.gd);}catch(e){return s;}}if(y>=1900&&y<=2100){return y+"-"+pad2(m)+"-"+pad2(d);}return s;}
function updateHeaderDateTime(){try{const now=new Date(),dateNode=document.getElementById("liveDate"),clockNode=document.getElementById("liveClock");if(dateNode)dateNode.textContent=jalToday();if(clockNode)clockNode.textContent=now.toLocaleTimeString("fa-IR",{timeZone:"Asia/Tehran",hour:"2-digit",minute:"2-digit",second:"2-digit"});}catch(e){}}
updateHeaderDateTime();
setInterval(updateHeaderDateTime,1000);
const sidebarNav=document.getElementById("mainNavigation");
const sidebarToggle=document.getElementById("sidebarToggle");
const sidebarClose=document.getElementById("sidebarClose");
function setSidebarCollapsed(collapsed){
  if(!sidebarNav||!sidebarToggle)return;
  const desktop=window.matchMedia("(min-width: 1101px)").matches;
  sidebarNav.classList.toggle("is-compact",desktop&&collapsed);
  sidebarNav.classList.toggle("is-collapsed",!desktop&&collapsed);
  sidebarNav.setAttribute("aria-hidden",String(!desktop&&collapsed));
  sidebarToggle.setAttribute("aria-expanded",String(!collapsed));
  sidebarToggle.setAttribute("aria-label",collapsed?"باز کردن فهرست":"جمع کردن فهرست");
  sidebarToggle.setAttribute("title",collapsed?"باز کردن فهرست":"جمع کردن فهرست");
  document.body.classList.toggle("sidebar-collapsed",collapsed);
  document.body.classList.toggle("sidebar-compact",desktop&&collapsed);
}
if(sidebarToggle)sidebarToggle.addEventListener("click",()=>{const collapsed=sidebarNav.classList.contains("is-collapsed")||sidebarNav.classList.contains("is-compact");setSidebarCollapsed(!collapsed);if(collapsed){const active=sidebarNav.querySelector(".tab.active");if(active)active.focus({preventScroll:true});}else sidebarToggle.focus({preventScroll:true});});
if(sidebarClose)sidebarClose.addEventListener("click",()=>{setSidebarCollapsed(true);sidebarToggle.focus({preventScroll:true});});
setSidebarCollapsed(true);
document.querySelectorAll(".tab").forEach(b=>b.onclick=()=>{
  document.querySelectorAll(".tab").forEach(x=>x.classList.remove("active"));
  document.querySelectorAll(".page").forEach(x=>x.classList.remove("active"));
  b.classList.add("active");
  document.getElementById(b.dataset.tab).classList.add("active");
  if(b.dataset.tab==="history")loadMarketHistoryDays();
  if(window.matchMedia("(max-width: 1100px)").matches)setSidebarCollapsed(true);
});
document.querySelectorAll("[data-settings-section]").forEach(button=>button.addEventListener("click",()=>{const target=button.dataset.settingsSection;document.querySelectorAll("[data-settings-section]").forEach(item=>{const active=item===button;item.classList.toggle("active",active);item.setAttribute("aria-pressed",String(active));});document.querySelectorAll(".settings-panel").forEach(panel=>{const active=panel.id==="settings-"+target+"-panel";panel.hidden=!active;panel.classList.toggle("active",active);});}));
const reportPreferencesForm=document.getElementById("reportPreferencesForm");
if(reportPreferencesForm){try{const saved=JSON.parse(localStorage.getItem("fintelmp_report_preferences_v1")||"{}");document.getElementById("reportTime").value=saved.time||"15:00";document.getElementById("baleMobile").value=saved.baleMobile||"";document.getElementById("reportEmail").value=saved.email||"";}catch(error){}reportPreferencesForm.addEventListener("submit",event=>{event.preventDefault();const message=document.getElementById("reportPreferencesMessage"),rawPhone=faToEn(document.getElementById("baleMobile").value.trim()),email=document.getElementById("reportEmail").value.trim(),time=faToEn(document.getElementById("reportTime").value.trim());if(!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)){message.textContent="ساعت را به شکل ۲۴ساعته HH:MM وارد کنید؛ نمونه: 15:00.";return;}if(rawPhone&&!/^(?:\+98|0098|0)?9\d{9}$/.test(rawPhone)){message.textContent="شمارهٔ موبایل را با قالب 09xxxxxxxxx یا +989xxxxxxxxx وارد کنید.";return;}try{localStorage.setItem("fintelmp_report_preferences_v1",JSON.stringify({time,baleMobile:rawPhone,email}));message.textContent="تنظیمات این دستگاه ذخیره شد. برای ارسال واقعی، اتصال بله و ایمیل باید فعال شود.";}catch(error){message.textContent="ذخیرهٔ تنظیمات در این مرورگر انجام نشد.";}});}
document.querySelectorAll("#catChips .chip").forEach(c=>c.onclick=()=>{document.querySelectorAll("#catChips .chip").forEach(x=>x.classList.remove("active"));c.classList.add("active");filterCat=c.dataset.cat;renderTable();});
const legacySearchBox=document.getElementById("searchBox");if(legacySearchBox)legacySearchBox.oninput=()=>renderTable();
const legacySortBox=document.getElementById("sortBox");if(legacySortBox)legacySortBox.onchange=()=>renderTable();
const debtMarketSearch=document.getElementById("debtMarketSearch");if(debtMarketSearch)debtMarketSearch.oninput=()=>{marketTablePage=0;clearTimeout(marketSearchTimer);marketSearchTimer=setTimeout(renderDebtMarketTable,120);};
const debtMarketSortSelect=document.getElementById("debtMarketSort");if(debtMarketSortSelect)debtMarketSortSelect.onchange=()=>{marketSortColumn=debtMarketSortSelect.value;marketSortDirection=defaultMarketSortDirection(marketSortColumn);marketTablePage=0;renderDebtMarketTable();};
const marketCategoryNav=document.getElementById("debtMarketCategories");if(marketCategoryNav)marketCategoryNav.addEventListener("click",event=>{const button=event.target.closest("[data-market-category]");if(!button)return;debtMarketCategoryFilter=button.dataset.marketCategory;marketTablePage=0;marketCategoryNav.querySelectorAll(".market-category").forEach(item=>item.classList.toggle("active",item===button));renderDebtMarketTable();renderTable();renderBondInfo();});
const marketExportButton=document.getElementById("marketExportBtn");if(marketExportButton)marketExportButton.addEventListener("click",exportDebtMarketExcel);
const createUserButton=document.getElementById("createUserBtn");if(createUserButton)createUserButton.addEventListener("click",addUser);
const accountEditForm=document.getElementById("accountEditForm");if(accountEditForm)accountEditForm.addEventListener("submit",updateAccount);
async function logoutFromSite(){try{await fetch("/api/auth/logout",{method:"POST",headers:{"Content-Type":"application/json"},body:"{}"});}finally{location.replace("/");}}
["logoutBtn","headerLogoutBtn"].forEach(id=>{const button=document.getElementById(id);if(button)button.addEventListener("click",logoutFromSite);});
const marketAutoRefresh=document.getElementById("marketAutoRefresh");if(marketAutoRefresh)marketAutoRefresh.addEventListener("change",()=>marketAutoRefresh.setAttribute("aria-label",marketAutoRefresh.checked?"دریافت خودکار هر ۳۰ ثانیه فعال است":"دریافت خودکار خاموش است"));
const marketTableHead=document.querySelector(".market-universe-table thead");if(marketTableHead)marketTableHead.addEventListener("click",event=>{const button=event.target.closest("[data-market-sort]");if(!button)return;const column=button.dataset.marketSort;if(marketSortColumn===column)marketSortDirection=marketSortDirection==="asc"?"desc":"asc";else{marketSortColumn=column;marketSortDirection=defaultMarketSortDirection(column);}marketTablePage=0;const select=document.getElementById("debtMarketSort");if(select)select.value=column;renderDebtMarketTable();});const marketTableBody=document.getElementById("debtMarketTable");if(marketTableBody)marketTableBody.addEventListener("click",event=>{const button=event.target.closest("[data-market-details]");if(button)openDebtMarketDetails(button.dataset.marketDetails);});const marketHistoryDetail=document.getElementById("marketHistoryDetail");if(marketHistoryDetail)marketHistoryDetail.addEventListener("click",event=>{const button=event.target.closest("[data-market-details]");if(button)openDebtMarketDetails(button.dataset.marketDetails);});
const detailModal=document.getElementById("modal");if(detailModal){detailModal.addEventListener("click",event=>{if(event.target===detailModal||event.target.closest("#modalCloseButton"))closeModal();});document.addEventListener("keydown",event=>{if(event.key==="Escape"&&detailModal.classList.contains("open"))closeModal();});}
document.getElementById("themeBtn").onclick=()=>{const h=document.documentElement;h.dataset.theme=h.dataset.theme==="light"?"dark":"light";localStorage.setItem("theme",h.dataset.theme);renderDebtMarketTable();};
document.documentElement.dataset.theme=localStorage.getItem("theme")||"light";
function yfrac(d1,d2){return (new Date(d2)-new Date(d1))/365/86400000;}
function cashflows(b,buyDate){let cf=[],dt=[];const m=new Date(b.mat);if(b.coupon>0){for(let y=new Date(buyDate).getFullYear()+1;y<=m.getFullYear();y++){let d=new Date(y,2,15);if(d<=m){cf.push(Math.round(b.face*b.coupon/100));dt.push(d);}}if(cf.length>8)cf=cf.slice(-8),dt=dt.slice(-8);}cf.push(b.face);dt.push(m);return{cf,dt};}
function xirrYield(price,cf,dt,settle){let lo=-0.2,hi=2;for(let i=0;i<80;i++){let mid=(lo+hi)/2,npv=-price;cf.forEach((c,k)=>{npv+=c/Math.pow(1+mid,Math.max(0,yfrac(settle,dt[k])));});if(npv>0)lo=mid;else hi=mid;}return (lo+hi)/2;}
function metrics(b,buyPrice,buyDate,scheduledPayments){const{cf,dt}=Array.isArray(scheduledPayments)?{cf:scheduledPayments.map(item=>item.amount),dt:scheduledPayments.map(item=>new Date(item.date+"T00:00:00Z"))}:cashflows(b,buyDate);const y=xirrYield(buyPrice,cf,dt,new Date(buyDate));let pv=0,d=0,c=0;cf.forEach((v,k)=>{const t=Math.max(.01,yfrac(new Date(buyDate),dt[k]));const p=v/Math.pow(1+y,t);pv+=p;d+=t*p;c+=t*(t+1)*p;});const mac=d/pv;const score=relativeMarketScoreForBond(b);return{ytm:y*100,mac,mod:mac/(1+y),cnv:c/(pv*Math.pow(1+y,2)),score};}
function enrich(b){return{...b,...metrics(b,b.last,new Date())};}
function bondDate(value){if(!value)return"";let normalized=normDate(value);if(!/^\d{4}-\d{2}-\d{2}$/.test(normalized))normalized=normDate(formatMarketDate(value));return/^\d{4}-\d{2}-\d{2}$/.test(normalized)?normalized:"";}
function bondCatalog(){
  const records=new Map();
  bonds.forEach(b=>records.set(normalizedKey(b.s),{...b,isSample:true}));
  debtMarketRows.forEach(row=>{
    const {symbol,board}=marketSymbolAndBoard(row);if(!symbol||symbol==="—")return;
    const isin=String(apiField(row,["isin","ISIN","ISINCode","cIsin"])||"").trim().toUpperCase();
    let key=normalizedKey(symbol);if(!key)return;
    const prior=records.get(key);
    const old=records.get(key)||{};
    if(old.marketRow&&latestMarketRow(old.marketRow,row)===old.marketRow)return;const quote=quoteForBond(row);const category=debtMarketCategory(row);const info=ifbMarketInfo(row);
    const record={...old,s:old.s||symbol,cat:old.cat||category,categoryLabel:old.categoryLabel||debtMarketCategoryName(category),name:apiField(row,["name","lVal30","lvc"])||old.name||"",marketRow:row,marketBoard:board,insCode:String(apiField(row,["insCode","inscode"])||old.insCode||""),code:String(apiField(row,["insCode","inscode","code"])||old.code||"—"),isin:apiField(row,["isin","ISIN","ISINCode"])||old.isin||"—",quoteSource:String(apiField(row,["priceSource","price_source"])||""),tradeDate:apiField(row,["tradeDate","dEven"]),tradeTime:apiField(row,["tradeTime","hEvenShow","hEven"]),live:Boolean(quote)};
    if(quote){record.last=quote.last;record.close=quote.close;record.vol=quote.volume;record.val=quote.value;}
    const marketMaturity=bondDate(apiField(row,["maturityDate","maturity_date","mat","maturity"])||(info&&info.maturityDate));
    if(marketMaturity)record.mat=marketMaturity;
    if(info){record.ytmIfb=apiNumber(info.ytm)??record.ytmIfb;record.ifbId=info.ifbId||record.ifbId;record.ifbUrl=info.ifbUrl||record.ifbUrl;if(info.maturityDate)record.mat=bondDate(info.maturityDate)||record.mat;}
    records.set(key,record);
  });
  ifbMarketRows.forEach(info=>{
    const symbol=canonicalBondSymbol(info),key=normalizedKey(symbol);if(!key)return;
    const old=records.get(key)||{s:symbol,cat:"other",categoryLabel:"اوراق بدهی",code:"—",isin:"—",last:null,close:null,vol:null,val:null,coupon:null,face:null,issue:null,pub:null,period:null,live:false,isSample:false};
    if(apiNumber(info.ytm)!=null)old.ytmIfb=apiNumber(info.ytm);
    if(info.maturityDate)old.mat=bondDate(info.maturityDate)||old.mat;
    old.ifbId=info.ifbId||old.ifbId;old.ifbUrl=info.ifbUrl||old.ifbUrl;
    records.set(key,old);
  });
  selectedBondDetailCache.forEach((state,key)=>{
    const record=records.get(key),detail=state&&state.data;if(!record||!detail)return;
    record.ifbDetails=detail;record.ifbId=detail.ifbId||record.ifbId;record.ifbUrl=detail.ifbUrl||record.ifbUrl;
    if(detail.maturityDate)record.mat=bondDate(detail.maturityDate)||record.mat;
    if(detail.couponRate!=null)record.coupon=apiNumber(detail.couponRate);
    if(detail.faceValue!=null)record.face=apiNumber(detail.faceValue);
    if(detail.issuer)record.pub=detail.issuer;if(detail.couponInterval)record.period=detail.couponInterval;
    if(detail.couponIntervalMonths)record.couponIntervalMonths=apiNumber(detail.couponIntervalMonths);
    if(detail.firstCouponDate)record.firstCouponDate=detail.firstCouponDate;
    if(detail.ytm!=null)record.ytmIfb=apiNumber(detail.ytm);
    if(detail.marketMaker)record.marketMaker=detail.marketMaker;
  });
  selectedBondHolderCache.forEach((state,key)=>{const record=records.get(key);if(record)record.shareholderState=state;});
  return Array.from(records.values()).sort((a,b)=>String(a.s).localeCompare(String(b.s),"fa"));
}
function getBondBySymbol(symbol=currentBond){const key=normalizedKey(symbol);return bondCatalog().find(b=>normalizedKey(b.s)===key)||null;}
function renderBondDrop(f) {
  const el = document.getElementById("bondDrop");
  if (!el) return;
  const input = document.getElementById("bondSearch");
  const q = (f != null ? f : (input && input.value) || "").trim();
  const query = normalizedKey(q);
  const catalog = bondCatalog();
  const list = catalog.filter(b =>
    !query || [b.s, b.code, b.insCode, b.ifbId, b.isin, b.name, b.categoryLabel, b.cat]
      .some(value => normalizedKey(value).includes(query))
  );
  const limit = 80;
  const items = list.slice(0, limit).map(b =>
    '<div class="drop-item" role="button" tabindex="0" data-bond-symbol="' + escapeHtml(b.s) + '"><span><b dir="rtl">' + escapeHtml(b.s) + '</b> <small dir="ltr">' + escapeHtml(b.insCode || (b.code && b.code !== "—" ? b.code : b.ifbId) || "—") + '</small></span><span class="badge">' + escapeHtml(b.categoryLabel || b.cat || "اوراق بدهی") + '</span></div>'
  ).join("");
  const count = catalog.length
    ? '<div class="drop-count" style="padding:8px 12px;font-size:11px;color:var(--muted)">' + faNum(list.length) + ' مورد از ' + faNum(catalog.length) + ' ورقه' + (list.length > limit ? ' • نمایش ' + faNum(limit) + ' مورد نخست؛ برای محدودکردن نتایج جست‌وجو کنید' : '') + '</div>'
    : "";
  el.innerHTML = count + (items || '<div class="drop-item">' + (catalog.length ? "موردی با این جست‌وجو پیدا نشد" : "فهرست اوراق پس از دریافت اطلاعات بازار بارگذاری می‌شود.") + '</div>');
  el.classList.add("open");
}
function renderBondDropIfOpen() {
  const el = document.getElementById("bondDrop");
  if (el && el.classList.contains("open")) renderBondDrop();
}
function selectBond(s){const b=getBondBySymbol(s);if(!b)return;currentBond=b.s;document.getElementById("bondSearch").value=b.s;document.getElementById("bondDrop").classList.remove("open");renderBondInfo();loadSelectedBondData();}
document.addEventListener("click",e=>{if(!e.target.closest(".search-select")){let d=document.getElementById("bondDrop");if(d)d.classList.remove("open");}});
function initBondSelect(){const input=document.getElementById("bondSearch");if(input){input.value=currentBond;input.addEventListener("input",()=>renderBondDrop());input.addEventListener("focus",()=>{if(normalizedKey(input.value)===normalizedKey(currentBond)){input.select();renderBondDrop("");}else renderBondDrop();});}const drop=document.getElementById("bondDrop");if(drop){drop.addEventListener("click",event=>{const item=event.target.closest("[data-bond-symbol]");if(item)selectBond(item.dataset.bondSymbol);});drop.addEventListener("keydown",event=>{const item=event.target.closest("[data-bond-symbol]");if(item&&(event.key==="Enter"||event.key===" ")){event.preventDefault();selectBond(item.dataset.bondSymbol);}});}}
function buildLiveApiUrl(endpoint){return new URL(endpoint,window.location.href);}
async function refreshLivePrices(manual=false){
  if(liveRequestActive)return;liveRequestActive=true;let retryLive=false,retryDelay=3500;
  const button=document.getElementById("refreshBtn"),input=document.getElementById("apiUrl"),endpoint=(input&&input.value.trim())||"/api/tsetmc/debt-market";
  if(button){button.disabled=true;button.classList.add("is-busy");}
  setMarketStatus("loading","در حال دریافت فهرست کامل نمادهای بازار بدهی");
  let timer;
  const ytmUpdatePromise=manual?loadIfbMarketData(true):null;
  try{
    if(input)localStorage.setItem("liveApiUrl",endpoint);
    const controller=new AbortController();timer=setTimeout(()=>controller.abort(),30000);
    const url=buildLiveApiUrl(endpoint);
    const response=await fetch(url.toString(),{method:"GET",headers:{Accept:"application/json"},cache:"no-store",signal:controller.signal});
    const payload=await response.json().catch(()=>null);
    if(!response.ok)throw new Error((payload&&(payload.message||payload.error))||("پاسخ سرور: "+response.status));
    if(payload&&payload.success===false)throw new Error(payload.message||payload.error||"سرویس دریافت قیمت خطا برگرداند.");
    const rows=extractQuoteRows(payload).filter(row=>apiField(row,["symbol","lVal18AFC"])!=null);
    if(payload&&payload.loading&&!rows.length){retryLive=true;retryDelay=2200;setMarketStatus("loading","در حال دریافت تازهٔ بازار؛ آخرین داده پس از آماده‌شدن خودکار نمایش داده می‌شود.");const hint=document.getElementById("marketDataHint");if(hint)hint.textContent="دریافت اولیه از TSETMC در پس‌زمینه انجام می‌شود.";return;}
    if(!rows.length)throw new Error("فهرست نمادهای بازار در پاسخ API پیدا نشد.");
    debtMarketRows=rows;
    let matched=0;
    rows.forEach(row=>{const bond=findBondForQuote(row),quote=quoteForBond(row);if(!bond||!quote)return;bond.last=quote.last;bond.close=quote.close;if(quote.volume!=null)bond.vol=quote.volume;if(quote.value!=null)bond.val=quote.value;bond.live=true;bond.quoteTime=apiField(row,["timestamp","time","updatedAt","updated_at","asOf","date"]);matched++;});
    liveUpdateTime=Date.parse(payload&&payload.lastUpdated)||Date.now();
    const stale=Boolean(payload&&payload.stale);liveMarketStale=stale;retryLive=stale||Boolean(payload&&payload.refreshing);
    const updateDetail=`${faNum(rows.length)} نماد در فهرست بازار • ${liveTimestamp()}${matched?` • ${faNum(matched)} نماد منتخب برای تحلیل`:""}${stale?" • آخرین داده ذخیره‌شده":""}`;
    setMarketStatus(stale?"stale":"live",updateDetail);
    const hint=document.getElementById("marketDataHint");if(hint)hint.textContent=`${stale?"اتصال تازه برقرار نشد؛ آخرین فهرست دریافت‌شده نمایش داده می‌شود":"فهرست کامل بازار بدهی دریافت شد"} • ${faNum(rows.length)} نماد • آخرین به‌روزرسانی ${liveTimestamp()}.`;
    renderBondDropIfOpen();renderDebtMarketTable();renderTable();renderBondInfo();loadSelectedBondData();
  }catch(error){
    const detail=liveUpdateTime?`آخرین دریافت موفق: ${liveTimestamp()} • قیمت تازه در دسترس نیست.`:"اتصال API برقرار نشد؛ سرویس محلی را بررسی کنید.";
    setMarketStatus("stale",detail);
    const hint=document.getElementById("marketDataHint");if(hint)hint.textContent=error.name==="AbortError"?"پاسخ API در زمان مقرر نرسید. نشانی سرویس و روشن بودن بک‌اند را بررسی کنید.":`${detail} (${error.message||"خطای شبکه یا دسترسی"})`;
    renderDebtMarketTable();
    if(manual)console.warn("Fintelmp live prices:",error);
  }finally{
    if(ytmUpdatePromise)ytmUpdatePromise.catch(()=>{});
    clearTimeout(timer);liveRequestActive=false;
    if(retryLive){clearTimeout(liveRetryTimer);liveRetryTimer=setTimeout(()=>{liveRetryTimer=0;if(!document.hidden&&!marketArchiveViewData)refreshLivePrices(false);},retryDelay);}else{clearTimeout(liveRetryTimer);liveRetryTimer=0;}
    if(button){button.disabled=false;button.classList.remove("is-busy");}
  }
}
async function fetchFromIFB(manual,force=false){
  const b=getBondBySymbol(),status=document.getElementById("ifbStatus");if(!b||!status)return;
  const key=normalizedKey(b.s),hasIfb=Boolean(b.ifbId||ifbMarketMap.has(key)||(b.marketRow&&ifbMarketInfo(b.marketRow)));
  if(!hasIfb){status.textContent="اطلاعات رسمی IFB برای این نماد در دسترس نیست.";return;}
  const previous=selectedBondDetailCache.get(key);if(!manual&&!force&&previous&&(previous.status==="ready"||previous.status==="loading"))return;
  selectedBondDetailCache.set(key,{status:"loading",data:previous&&previous.data||null});renderBondInfo();
  try{
    const response=await fetch("/api/ifb/instrument?symbol="+encodeURIComponent(b.s),{cache:"no-store"});
    const result=await response.json();
    if(!response.ok||!result||!result.success)throw new Error(result&&result.message?result.message:"دریافت اطلاعات انجام نشد.");
    selectedBondDetailCache.set(key,{status:"ready",data:result});
  }catch(error){
    selectedBondDetailCache.set(key,{status:"error",data:previous&&previous.data||null,message:error&&error.message||"دریافت اطلاعات از IFB انجام نشد"});
    if(manual)alert(error&&error.message?error.message:"سرویس اطلاعات IFB در دسترس نیست.");
  }
  if(normalizedKey(currentBond)===key){renderBondInfo();renderTable();}
}
function loadSelectedBondData(force=false){
  const b=getBondBySymbol();if(!b)return Promise.resolve();const key=normalizedKey(b.s),tasks=[];
  const ifbState=selectedBondDetailCache.get(key),hasIfb=Boolean(b.ifbId||ifbMarketMap.has(key)||(b.marketRow&&ifbMarketInfo(b.marketRow)));
  if(hasIfb&&(force||!ifbState||ifbState.status==="error"))tasks.push(fetchFromIFB(false,force));
  const holderState=selectedBondHolderCache.get(key);
  if(b.insCode&&(force||!holderState||holderState.status==="error")){
    selectedBondHolderCache.set(key,{status:"loading",data:[]});
    if(normalizedKey(currentBond)===key)renderBondInfo();
    tasks.push((async()=>{
      try{
        const response=await fetch("/api/tsetmc/shareholders?insCode="+encodeURIComponent(b.insCode),{cache:"no-store"});const payload=await response.json();
        if(!response.ok||!payload||payload.success!==true)throw new Error(payload&&payload.message||"دریافت فهرست سهامداران انجام نشد.");
        selectedBondHolderCache.set(key,{status:"ready",data:Array.isArray(payload.data)?payload.data:[]});
      }catch(error){selectedBondHolderCache.set(key,{status:"error",data:[],message:error&&error.message||"دریافت فهرست سهامداران انجام نشد."});}
      if(normalizedKey(currentBond)===key)renderBondInfo();
    })());
  }
  return Promise.all(tasks);
}
function specRow(label,value){return "<div><span>"+escapeHtml(label)+"</span><b dir=\"auto\">"+escapeHtml(value)+"</b></div>";}
function specGroup(title,sub,rows){return `<section class="glass spec-group"><header class="spec-head"><h3>${title}</h3><p>${sub}</p></header><div class="info-grid">${rows}</div></section>`;}
function bondCouponSchedule(b){
  const today=new Date().toISOString().slice(0,10),maturity=bondDate(b.mat),face=apiNumber(b.face),coupon=apiNumber(b.coupon),detail=b.ifbDetails||{};let payments=[];
  if(Array.isArray(detail.couponPayments))payments=detail.couponPayments.map(item=>({date:bondDate(item.date),amount:apiNumber(item.amount),principal:false,official:true})).filter(item=>item.date&&item.amount!=null&&item.date>=today);
  if(!payments.length&&b.isSample&&maturity&&face>0){try{const flow=cashflows({...b,mat:maturity,face,coupon:coupon==null?0:coupon},new Date());payments=flow.cf.map((amount,index)=>({date:flow.dt[index].toISOString().slice(0,10),amount,principal:index===flow.cf.length-1,official:false})).filter(item=>item.date>=today);}catch(error){payments=[];}}
  if(!payments.length&&coupon!=null&&coupon>0&&face>0&&maturity){
    const interval=apiNumber(detail.couponIntervalMonths)||apiNumber(b.couponIntervalMonths),first=bondDate(detail.firstCouponDate||b.firstCouponDate);
    if(interval&&first){let date=first,guard=0;while(date<today&&date<=maturity&&guard++<240)date=addBondMonths(date,interval);while(date<=maturity&&guard++<480){payments.push({date,amount:face*coupon/100*interval/12,principal:false,official:true});date=addBondMonths(date,interval);}}
  }
  if(maturity&&face>0&&maturity>=today){const principal=payments.find(item=>item.date===maturity);if(principal){if(!principal.principal)principal.amount+=face;principal.principal=true;}else payments.push({date:maturity,amount:face,principal:true,official:Boolean(detail.success)});}
  return payments.sort((a,b)=>a.date.localeCompare(b.date));
}
function addBondMonths(iso,months){const [year,month,day]=iso.split("-").map(Number),base=new Date(Date.UTC(year,month-1+months,1)),last=new Date(Date.UTC(base.getUTCFullYear(),base.getUTCMonth()+1,0)).getUTCDate();base.setUTCDate(Math.min(day,last));return base.toISOString().slice(0,10);}
function renderBondInfo(){
  const b=getBondBySymbol();if(!b)return;
  const price=apiNumber(b.close)||apiNumber(b.last),face=apiNumber(b.face),coupon=apiNumber(b.coupon),maturity=bondDate(b.mat),schedule=bondCouponSchedule(b),details=b.ifbDetails||{},today=new Date().toISOString().slice(0,10),interval=apiNumber(details.couponIntervalMonths)||apiNumber(b.couponIntervalMonths),firstCoupon=bondDate(details.firstCouponDate||b.firstCouponDate),hasOfficialFutureCoupons=Array.isArray(details.couponPayments)&&details.couponPayments.some(item=>bondDate(item.date)>=today),hasGeneratedCouponSchedule=coupon>0&&interval>0&&Boolean(firstCoupon),scheduleIsReliable=Boolean(b.isSample||coupon===0||hasOfficialFutureCoupons||hasGeneratedCouponSchedule);let m=null;
  if(price>0&&face>0&&coupon!=null&&maturity&&schedule.length&&scheduleIsReliable){try{const calculated=metrics({...b,last:price,close:price,face,coupon,mat:maturity},price,new Date(),schedule);if(Number.isFinite(calculated.ytm))m=calculated;}catch(error){m=null;}}
  const officialYtm=apiNumber(b.ytmIfb),score=b.marketRow?marketScore(b.marketRow):relativeMarketScoreForBond(b),last=apiNumber(b.last),close=apiNumber(b.close),quoteSource=b.quoteSource==="marketwatch"?"معامله زنده بازار":b.live?"آخرین قیمت ثبت‌شده":b.isSample?"مقدار نمونه":"قیمت بازار موجود نیست";
  document.getElementById("infoTitle").textContent=b.s;
  document.getElementById("bondFullName").textContent=fullBondName(b);

  const hero=document.getElementById("bondHeroMeta");
  if(hero)hero.innerHTML=
    `<div class="hero-pill"><span>قیمت پایانی</span><b>${close==null?"—":close.toLocaleString("fa-IR")}</b><small>${quoteSource} • ریال</small></div>`+
    `<div class="hero-pill"><span>YTM</span><b>${officialYtm!=null?faNum(officialYtm.toFixed(2)):m?faNum(m.ytm.toFixed(2)):"—"}${officialYtm!=null||m?"٪":""}</b><small>${officialYtm!=null?"اعلامی IFB":m?"محاسباتی":"دادهٔ بازده موجود نیست"}</small></div>`+
    `<div class="hero-pill"><span>امتیاز نسبی</span><b>${formatRelativeScore(score??(m&&m.score))}</b><small>از ۱۰۰</small></div>`+
    `<div class="hero-pill"><span>سررسید</span><b>${maturity?formatJalaliShort(maturity):"—"}</b><small>${escapeHtml(b.period||"اطلاعات دوره در دسترس نیست")}</small></div>`;

  const couponType=coupon==null?"در اطلاعات رسمی ثبت نشده":coupon>0?`کوپن‌دار ${faNum(coupon)}٪`:"تنزیلی (بدون کوپن)";
  const categoryLabel=b.categoryLabel||({اخزا:"اسناد خزانه",اراد:"اراد",گام:"گام",اجاد:"صکوک",akhza:"اسناد خزانه",arad:"اراد",sukuk:"صکوک",mosharekat:"مشارکت",other:"سایر اوراق"}[b.cat]||b.cat||"اوراق بدهی");
  const detailState=selectedBondDetailCache.get(normalizedKey(b.s));const status=document.getElementById("ifbStatus");
  if(status){const hasIfb=Boolean(b.ifbId||ifbMarketMap.has(normalizedKey(b.s))||(b.marketRow&&ifbMarketInfo(b.marketRow)));status.textContent=detailState&&detailState.status==="loading"?"در حال دریافت اطلاعات رسمی...":detailState&&detailState.status==="ready"?"اطلاعات رسمی IFB به‌روز شد":detailState&&detailState.status==="error"?"دریافت اطلاعات رسمی IFB ناموفق بود":hasIfb?"دریافت مشخصات رسمی با انتخاب نماد انجام می‌شود.":"اطلاعات تکمیلی IFB برای این نماد موجود نیست.";}
  document.getElementById("bondInfo").innerHTML=
    specGroup("هویت اوراق","شناسه رسمی و ناشر",
      specRow("نماد",b.s)+
      specRow("شناسه بازار",b.insCode||b.code||"—")+
      specRow("شناسه IFB",b.ifbId||"—")+
      specRow("ISIN",b.isin||"—")+
      specRow("دسته",categoryLabel)+
      specRow("تابلو",b.marketBoard&&b.marketBoard!=="—"?faNum(b.marketBoard):"—")+
      specRow("ناشر",b.pub||"—")+specRow("بازارگردان",b.marketMaker||"—"))+
    specGroup("انتشار و کوپن","ساختار زمانی و جریان نقدی",
      specRow("نوع کوپن",couponType)+
      specRow("دوره پرداخت",b.period||"—")+
      specRow("نرخ کوپن سالانه",coupon==null?"—":faNum(coupon)+"٪")+
      specRow("ارزش اسمی",face==null?"—":face.toLocaleString("fa-IR")+" ریال")+
      specRow("تاریخ انتشار",b.issue?formatJalali(bondDate(b.issue)||b.issue):"—")+
      specRow("تاریخ سررسید",maturity?formatJalali(maturity):"—")+
      specRow("نوع ابزار",b.ifbDetails&&b.ifbDetails.instrumentType||"—"))+
    specGroup("قیمت و بازده","داده بازار و شاخص‌های ریسک",
      specRow("آخرین معامله",last==null?"—":last.toLocaleString("fa-IR")+" ریال")+
      specRow("قیمت پایانی بازار",close==null?"—":close.toLocaleString("fa-IR")+" ریال")+
      specRow("تاریخ و ساعت معامله",[b.tradeDate?formatMarketDate(b.tradeDate):"",b.tradeTime?formatMarketTime(b.tradeTime):""].filter(Boolean).join(" • ")||"—")+
      specRow("YTM اعلامی IFB",officialYtm==null?"—":faNum(officialYtm.toFixed(2))+"٪")+
      specRow("YTM محاسباتی",m?faNum(m.ytm.toFixed(2))+"٪":"—")+
      specRow("دیرش مکیلی",m?faNum(m.mac.toFixed(2))+" سال":"—")+
      specRow("امتیاز نسبی",score==null?"—":formatRelativeScore(score)+" از ۱۰۰"));

  const bondHolderTable=document.getElementById("bondHolderTable");
  const holderState=selectedBondHolderCache.get(normalizedKey(b.s))||null,bondHolders=holderState&&Array.isArray(holderState.data)?holderState.data:[];
  if(bondHolderTable)bondHolderTable.innerHTML=holderRows(b,holderState);
  const bondHolderCount=document.getElementById("bondHolderCount");
  if(bondHolderCount)bondHolderCount.textContent=holderState&&holderState.status==="loading"?"در حال دریافت...":`${faNum(bondHolders.length)} سهامدار`;

  const futureCoupons=schedule.filter(item=>!item.principal),nextPayment=schedule[0]||null,couponInterval=apiNumber(b.couponIntervalMonths||(b.ifbDetails&&b.ifbDetails.couponIntervalMonths))||(b.isSample?12:null),dailyAcc=face!=null&&coupon!=null?Math.round(face*coupon/100/365):null,perCoupon=(futureCoupons[0]&&futureCoupons[0].amount)??(face!=null&&coupon!=null&&couponInterval?face*coupon/100*couponInterval/12:null),annualCoupon=face!=null&&coupon!=null?face*coupon/100:null;
  const paymentText=nextPayment?formatJalali(nextPayment.date):"—";
  document.getElementById("couponSummary").innerHTML=`<div class="pro-grid">
    <div class="pro-card"><span>سود انباشته روزانه</span><b>${dailyAcc==null?"—":dailyAcc.toLocaleString("fa-IR")}</b><small>${dailyAcc==null?"نرخ یا ارزش اسمی در دسترس نیست":"ریال در روز"}</small></div>
    <div class="pro-card"><span>مبلغ هر کوپن دوره‌ای</span><b>${perCoupon==null?"—":Math.round(perCoupon).toLocaleString("fa-IR")}</b><small>ریال به ازای هر ورقه</small></div>
    <div class="pro-card"><span>کوپن باقی‌مانده</span><b>${futureCoupons.length?faNum(futureCoupons.length):schedule.length?"۰":"—"}</b><small>دوره تا سررسید</small></div>
    <div class="pro-card"><span>پرداخت بعدی</span><b>${paymentText}</b></div>
    <div class="pro-card"><span>جمع کوپن سالانه</span><b>${annualCoupon==null?"—":Math.round(annualCoupon).toLocaleString("fa-IR")}</b><small>ریال به ازای هر ورقه</small></div>
    <div class="pro-card"><span>سوابق سود روزانه</span><b>${faNum(profits.filter(p=>p.s===currentBond).length)}</b><small>رکورد ثبت‌شده</small></div>
  </div>`;
  document.getElementById("nextCouponBadge").textContent="پرداخت بعدی: "+paymentText;
  renderCouponsPerBond();
}
function renderCouponsPerBond(){const b=getBondBySymbol(),body=document.getElementById("couponTable");if(!b||!body)return;const schedule=bondCouponSchedule(b);body.innerHTML=schedule.map((item,index)=>`<tr><td>${faNum(index+1)}</td><td>${formatJalali(item.date)}</td><td>${Math.round(item.amount).toLocaleString("fa-IR")}</td><td>${item.principal?(item.amount>apiNumber(b.face)?"کوپن + اصل در سررسید":"اصل در سررسید"):"کوپن دوره‌ای"}</td></tr>`).join("")||'<tr><td colspan="4" class="empty-state">برای این نماد برنامهٔ پرداخت رسمی یا اطلاعات کافی برای محاسبه ثبت نشده است.</td></tr>';}
function openBond(s){
  const b=bonds.find(x=>x.s===s);if(!b)return;
  const m=metrics(b,b.last,new Date());
  document.getElementById("modalBody").innerHTML=
    "<h2>"+escapeHtml(b.s)+" <span class=\"badge\">"+escapeHtml(b.cat)+"</span></h2>"+
    "<p style=\"font-size:12px\">"+escapeHtml(fullBondName(b))+"</p>"+
    "<p>آخرین: <b>"+escapeHtml(b.last.toLocaleString("fa-IR"))+"</b> • پایانی: "+escapeHtml(b.close.toLocaleString("fa-IR"))+"</p>"+
    "<p>کوپن "+escapeHtml(faNum(b.coupon))+"٪ • انتشار "+escapeHtml(formatJalali(b.issue))+" • سررسید "+escapeHtml(formatJalali(b.mat))+" • ناشر "+escapeHtml(b.pub)+"</p>"+
    "<div class=\"result\">YTM: <b>"+escapeHtml(faNum(m.ytm.toFixed(2)))+"٪</b> • مکیلی: "+escapeHtml(faNum(m.mac.toFixed(2)))+" • تعدیل‌شده: "+escapeHtml(faNum(m.mod.toFixed(2)))+" • تحدب: "+escapeHtml(faNum(m.cnv.toFixed(2)))+" • امتیاز: <b>"+escapeHtml(formatRelativeScore(m.score))+"</b></div>";
  document.getElementById("modal").classList.add("open");
}
function closeModal(){const modal=document.getElementById("modal");if(!modal)return;modal.classList.remove("open","market-detail-open");modal.setAttribute("aria-hidden","true");ifbDetailRequest++;}
function renderTable(){
  const body=document.getElementById("bondTable");
  if(!body){renderUsers();return;}
  const search=document.getElementById("searchBox"),sortSelect=document.getElementById("sortBox");
  if(!search||!sortSelect)return;
  const q=(search.value||"").trim(),sort=sortSelect.value;
  let rows=bonds.map(enrich).filter(b=>(filterCat==="all"||b.cat===filterCat)&&(!q||b.s.includes(q)));
  if(sort==="ytm")rows.sort((a,b)=>b.ytm-a.ytm);if(sort==="score")rows.sort((a,b)=>b.score-a.score);if(sort==="volume")rows.sort((a,b)=>b.vol-a.vol);if(sort==="duration")rows.sort((a,b)=>a.mac-b.mac);
  document.getElementById("bondTable").innerHTML=rows.map(b=>`<tr><td class="symbol-cell"><b>${b.s}</b><small>${b.code}</small></td><td><span class="badge">${b.cat}</span></td><td>${formatQuote(b.last,b.live)}</td><td>${formatQuote(b.close,b.live)}</td><td>${formatQuote(b.vol,b.live)}</td><td>${formatQuote(b.val,b.live,1)}</td><td class="ytm">${faNum(b.ytm.toFixed(2))}٪${b.live?"":`<small class="sample-tag">با قیمت نمونه</small>`}</td><td class="score">${formatRelativeScore(b.score)}</td><td><button class="btn-soft" onclick="openBond('${b.s}')">جزئیات</button></td></tr>`).join("")||`<tr><td colspan="9" class="empty-state">نمادی با این مشخصات پیدا نشد.</td></tr>`;
  renderUsers();
}
function holderRows(b,state){if(state&&state.status==="loading")return'<tr><td colspan="3" class="empty-state">در حال دریافت سهامداران از TSETMC…</td></tr>';if(state&&state.status==="error")return'<tr><td colspan="3" class="empty-state">دریافت اطلاعات سهامداران ناموفق بود؛ نماد را دوباره انتخاب کنید.</td></tr>';const holders=state&&Array.isArray(state.data)?state.data:[];if(holders.length)return holders.map(holder=>`<tr><td>${escapeHtml(holder.name||"—")}</td><td>${escapeHtml(formatMarketNumber(holder.shares))}</td><td>${escapeHtml(formatMarketNumber(holder.percent,3))}٪</td></tr>`).join("");return'<tr><td colspan="3" class="empty-state">'+(b.insCode?"برای این نماد اطلاعات سهامدار در TSETMC ثبت نشده است.":"شناسهٔ بازار این نماد برای دریافت فهرست سهامداران موجود نیست.")+'</td></tr>';}
function installPasswordVisibility(){
  document.querySelectorAll('input[type="password"]').forEach(input=>{
    if(input.parentElement&&input.parentElement.classList.contains("password-field"))return;
    const wrapper=document.createElement("span");wrapper.className="password-field";input.parentNode.insertBefore(wrapper,input);wrapper.appendChild(input);
    const toggle=document.createElement("button");toggle.type="button";toggle.className="password-visibility-toggle";toggle.textContent="نمایش";toggle.setAttribute("aria-pressed","false");toggle.setAttribute("aria-label","نمایش رمز عبور");
    toggle.addEventListener("click",()=>{const visible=input.type==="password";input.type=visible?"text":"password";toggle.textContent=visible?"پنهان":"نمایش";toggle.setAttribute("aria-pressed",String(visible));toggle.setAttribute("aria-label",visible?"پنهان کردن رمز عبور":"نمایش رمز عبور");});wrapper.appendChild(toggle);
  });
}
installPasswordVisibility();
async function updateAccount(event){
  event.preventDefault();
  const username=document.getElementById("editUsername").value.trim(),currentPassword=document.getElementById("editCurrentPassword").value,newPassword=document.getElementById("editNewPassword").value,message=document.getElementById("accountMessage"),button=document.getElementById("updateAccountBtn");
  if(username.length<3||username.length>40||(newPassword&&(newPassword.length<8||newPassword.length>256))){message.textContent="نام کاربری باید ۳ تا ۴۰ نویسه و رمز جدید دست‌کم ۸ نویسه باشد.";return;}
  button.disabled=true;message.textContent="";
  try{const response=await fetch("/api/auth/account",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username,currentPassword,password:newPassword})}),result=await response.json();if(!response.ok)throw new Error(result.message||"ویرایش حساب انجام نشد.");currentAuthUser.username=result.username;const chip=document.getElementById("userChip");if(chip)chip.textContent=result.username;const info=document.getElementById("sessionInfo");if(info)info.textContent="وارد شده‌اید با نام کاربری «"+result.username+"».";document.getElementById("editCurrentPassword").value="";document.getElementById("editNewPassword").value="";message.textContent="اطلاعات حساب با موفقیت به‌روزرسانی شد.";if(currentAuthUser.role==="admin")await renderUsers();}
  catch(error){message.textContent=error.message||"ارتباط با سرور برقرار نشد.";}
  finally{button.disabled=false;}
}
async function addUser(){
  const username=document.getElementById("newUser").value.trim(),password=document.getElementById("newPass").value,message=document.getElementById("userMessage");
  if(username.length<3||password.length<8){message.textContent="نام کاربری دست‌کم ۳ نویسه و رمز عبور دست‌کم ۸ نویسه باشد.";return;}
  try{const response=await fetch("/api/auth/users",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username,password})}),result=await response.json();if(!response.ok)throw new Error(result.message||"ایجاد کاربر انجام نشد.");document.getElementById("newUser").value="";document.getElementById("newPass").value="";message.textContent="کاربر با موفقیت ایجاد شد.";await renderUsers();}
  catch(error){message.textContent=error.message||"ارتباط با سرور برقرار نشد.";}
}
async function renderUsers(){
  const el=document.getElementById("userList");if(!el||!currentAuthUser||currentAuthUser.role!=="admin")return;
  try{const response=await fetch("/api/auth/users",{cache:"no-store"}),result=await response.json();if(!response.ok)throw new Error(result.message||"دریافت فهرست کاربران انجام نشد.");el.replaceChildren(...result.users.map(username=>{const item=document.createElement("li");item.className="settings-user-item";const row=document.createElement("div");row.className="settings-user-row";const name=document.createElement("span");name.textContent=username;const edit=document.createElement("button");edit.type="button";edit.className="btn-soft settings-user-edit-toggle";edit.textContent="ویرایش";edit.setAttribute("aria-expanded","false");row.append(name,edit);const form=document.createElement("form");form.className="settings-managed-user-form";form.hidden=true;form.innerHTML='<label>نام کاربری جدید<input name="newUsername" minlength="3" maxlength="40" required></label><label>رمز عبور جدید <small>(برای حفظ رمز فعلی خالی بگذارید)</small><input name="password" type="password" minlength="8" maxlength="256" autocomplete="new-password"></label><button type="submit" class="btn-primary">ذخیرهٔ کاربر</button><p class="settings-copy" aria-live="polite"></p>';form.elements.newUsername.value=username;form.dataset.username=username;item.append(row,form);return item;}));}catch(error){el.textContent=error.message||"فهرست کاربران در دسترس نیست.";}
}
document.getElementById("userList")?.addEventListener("click",event=>{const button=event.target.closest(".settings-user-edit-toggle");if(!button)return;const form=button.closest(".settings-user-item")?.querySelector(".settings-managed-user-form");if(!form)return;form.hidden=!form.hidden;button.setAttribute("aria-expanded",String(!form.hidden));button.textContent=form.hidden?"ویرایش":"بستن";});
document.getElementById("userList")?.addEventListener("submit",async event=>{
  const form=event.target.closest(".settings-managed-user-form");if(!form)return;event.preventDefault();const button=form.querySelector('button[type="submit"]'),message=form.querySelector(".settings-copy"),newUsername=form.elements.newUsername.value.trim(),password=form.elements.password.value;
  if(newUsername.length<3||newUsername.length>40||(password&&(password.length<8||password.length>256))){message.textContent="نام کاربری باید ۳ تا ۴۰ نویسه و رمز جدید دست‌کم ۸ نویسه باشد.";return;}
  button.disabled=true;message.textContent="";
  try{const response=await fetch("/api/auth/users/update",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username:form.dataset.username,newUsername,password})}),result=await response.json();if(!response.ok)throw new Error(result.message||"ویرایش کاربر انجام نشد.");if(currentAuthUser.username===form.dataset.username){currentAuthUser.username=result.username;const chip=document.getElementById("userChip");if(chip)chip.textContent=result.username;const info=document.getElementById("sessionInfo");if(info)info.textContent="وارد شده‌اید با نام کاربری «"+result.username+"».";}message.textContent="اطلاعات کاربر ذخیره شد.";await renderUsers();}
  catch(error){message.textContent=error.message||"ارتباط با سرور برقرار نشد.";}
  finally{button.disabled=false;}
});
async function loadAuthSettings(){
  try{const response=await fetch("/api/auth/me",{cache:"no-store"});if(!response.ok)return;currentAuthUser=await response.json();const chip=document.getElementById("userChip");if(chip)chip.textContent=currentAuthUser.username;const editUsername=document.getElementById("editUsername");if(editUsername)editUsername.value=currentAuthUser.username;const headerLogout=document.getElementById("headerLogoutBtn");if(headerLogout)headerLogout.hidden=false;const info=document.getElementById("sessionInfo");if(info)info.textContent="وارد شده‌اید با نام کاربری «"+currentAuthUser.username+"».";const management=document.getElementById("userManagement");if(management)management.hidden=currentAuthUser.role!=="admin";const isAdmin=currentAuthUser.role==="admin",historySettingsNav=document.getElementById("marketHistorySettingsNav"),historySettingsCard=document.getElementById("marketHistoryBackupSettings"),shareholderSettingsNav=document.getElementById("shareholderScheduleSettingsNav"),shareholderSettingsCard=document.getElementById("shareholderScheduleSettingsCard"),shareholderCaptureButton=document.getElementById("shareholderCaptureNow");if(historySettingsNav)historySettingsNav.hidden=!isAdmin;if(historySettingsCard)historySettingsCard.hidden=!isAdmin;if(shareholderSettingsNav)shareholderSettingsNav.hidden=!isAdmin;if(shareholderSettingsCard)shareholderSettingsCard.hidden=!isAdmin;if(shareholderCaptureButton)shareholderCaptureButton.hidden=!isAdmin;loadMarketHistorySettings();if(isAdmin){renderUsers();loadShareholderScheduleSettings();}}catch(error){}
}
const apiUrlInput=document.getElementById("apiUrl");
if(apiUrlInput){const savedApiUrl=localStorage.getItem("liveApiUrl");if(savedApiUrl)apiUrlInput.value=savedApiUrl;}
document.getElementById("refreshBtn").onclick=()=>refreshLivePrices(true);
const saveApiButton=document.getElementById("saveApiBtn");if(saveApiButton)saveApiButton.onclick=()=>refreshLivePrices(true);
function escapeHtml(value){return String(value==null?"":value).replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));}
function formatMarketNumber(value,digits=0){const n=apiNumber(value);return n==null?"—":n.toLocaleString("fa-IR",{minimumFractionDigits:digits?1:0,maximumFractionDigits:digits});}
function formatMarketTime(value){if(value==null||value==="")return "—";const s=String(value).trim();if(/^\d{1,6}$/.test(s)){const t=s.padStart(6,"0");return `${t.slice(0,2)}:${t.slice(2,4)}:${t.slice(4,6)}`;}return s;}
function renderDebtMarketTableLegacy(){
  const body=document.getElementById("debtMarketTable");if(!body)return;
  const query=normalizedKey(document.getElementById("debtMarketSearch").value||""),sort=document.getElementById("debtMarketSort").value;
  let rows=debtMarketRows.filter(row=>!query||[row.symbol,row.name,row.category].some(value=>normalizedKey(value).includes(query)));
  const numeric=(row,keys)=>apiNumber(apiField(row,keys));
  if(sort==="value")rows.sort((a,b)=>(numeric(b,["value_m_toman","tradeValue","qTotCap"])??-Infinity)-(numeric(a,["value_m_toman","tradeValue","qTotCap"])??-Infinity));
  if(sort==="volume")rows.sort((a,b)=>(numeric(b,["volume","qTotTran5J"])??-Infinity)-(numeric(a,["volume","qTotTran5J"])??-Infinity));
  if(sort==="change")rows.sort((a,b)=>(numeric(b,["priceChangePercent","percent"])??-Infinity)-(numeric(a,["priceChangePercent","percent"])??-Infinity));
  if(sort==="last")rows.sort((a,b)=>(numeric(b,["last","pDrCotVal"])??-Infinity)-(numeric(a,["last","pDrCotVal"])??-Infinity));
  if(sort==="symbol")rows.sort((a,b)=>String(a.symbol||"").localeCompare(String(b.symbol||""),"fa"));
  body.innerHTML=rows.map(row=>{
    const symbol=marketSymbolAndBoard(row).symbol,name=String(apiField(row,["name","lVal30"])||"—");
    const change=numeric(row,["priceChangePercent","percent"]),changeClass=change==null?"market-change-flat":change>0?"market-change-up":change<0?"market-change-down":"market-change-flat";
    const changeText=change==null?"—":`${change>0?"+":""}${change.toLocaleString("fa-IR",{maximumFractionDigits:2})}٪`;
    return `<tr><td class="symbol-cell"><b>${escapeHtml(symbol)}</b></td><td class="market-name">${escapeHtml(name)}</td><td>${formatMarketNumber(apiField(row,["last","pDrCotVal"]))}</td><td>${formatMarketNumber(apiField(row,["close","pClosing"]))}</td><td class="${changeClass}">${changeText}</td><td>${formatMarketNumber(apiField(row,["volume","qTotTran5J"]))}</td><td>${formatMarketNumber(apiField(row,["value_m_toman","tradeValueM"]),1)}</td><td>${escapeHtml(formatMarketTime(apiField(row,["tradeTime","hEvenShow","hEven"])))}</td></tr>`;
  }).join("")||`<tr><td colspan="8" class="empty-state">${debtMarketRows.length?"نمادی با این جست‌وجو پیدا نشد.":"فهرست بازار پس از روشن شدن سرویس نمایش داده می‌شود."}</td></tr>`;
  const count=document.getElementById("debtMarketCount");if(count)count.textContent=`${faNum(rows.length)} از ${faNum(debtMarketRows.length)} نماد`;
}
function debtMarketCategory(row){const symbol=normalizedKey(apiField(row,["symbol","lVal18AFC","lva"])),name=normalizedKey(apiField(row,["name","lVal30","lvc"])),combined=symbol+name,apiCategory=normalizedKey(apiField(row,["category","type"]));if(/^اخزا/.test(symbol)||/اسنادخزانه|اخزا/.test(name))return"akhza";if(/^اراد/.test(symbol)||/مرابحهعامدولت|اوراقدولتی/.test(name)||apiCategory==="اوراقدولتی")return"arad";if(/^گام|^اگ\d|گام/.test(combined))return"gam";if(/مشارکت/.test(name)||/^مش/.test(symbol))return"mosharekat";if(/صکوک/.test(name)||/^ص/.test(symbol))return"sukuk";return"other";}
function debtMarketCategoryName(key){return({akhza:"اسناد خزانه",arad:"اراد",sukuk:"صکوک",mosharekat:"مشارکت",gam:"گام",other:"سایر اوراق"})[key]||"اوراق بدهی";}
function marketBoardNumber(row){
  const value=apiField(row,["boardNumber","board_number","boardNo","marketBoard","market_board","tabloNumber","tabloNo","tablo","board"]);
  if(value==null)return null;
  const normalized=normalizedKey(value);
  if(/عمده|فروشی|چهار/.test(normalized))return 4;
  if(/سه/.test(normalized))return 3;
  if(/دو/.test(normalized))return 2;
  if(/یک|اول/.test(normalized))return 1;
  const digits=faToEn(String(value)).match(/(?:^|\D)([1-4])(?:\D|$)/);
  return digits?Number(digits[1]):null;
}
function activeMarketIfbRows(){return marketArchiveViewData?marketArchiveIfbRows:ifbMarketRows;}
function activeMarketIfbMap(){return marketArchiveViewData?marketArchiveIfbMap:ifbMarketMap;}
let symbolIdentityCache={rows:null,archive:null,database:null,catalog:null,map:new Map(),aliases:new Map()};
function symbolIdentityMap(){
  const rows=marketArchiveViewData&&Array.isArray(marketArchiveViewData.captures)?marketArchiveViewData.captures.flatMap(capture=>capture.rows||[]):debtMarketRows;
  const database=window.bondDatabaseItems||null;
  if(symbolIdentityCache.rows===debtMarketRows&&symbolIdentityCache.archive===marketArchiveViewData&&symbolIdentityCache.database===database&&symbolIdentityCache.catalog===activeMarketIfbMap())return symbolIdentityCache.map;
  const groups=new Map(),catalog=activeMarketIfbMap();
  const add=(isin,symbol)=>{isin=String(isin||'').trim().toUpperCase();symbol=String(symbol||'').trim();if(!isin||!symbol||symbol==='—')return;const list=groups.get(isin)||[];list.push(symbol);groups.set(isin,list);};
  rows.forEach(item=>add(apiField(item,['isin','ISIN','ISINCode','cIsin']),apiField(item,['symbol','lVal18AFC','lva'])));
  const aliases=new Map();
  (database||[]).forEach(item=>{
    const canonical=String(item.symbol||'').trim();if(!canonical)return;
    [canonical,...(item.aliases||[])].forEach(alias=>aliases.set(normalizedKey(alias),canonical));
    [item.isin,...(item.isins||[])].forEach(isin=>{add(isin,canonical);(item.aliases||[]).forEach(alias=>add(isin,alias));});
  });
  const map=new Map();
  groups.forEach((symbols,isin)=>{const unique=[...new Set(symbols)];unique.sort((left,right)=>Number(catalog.has(normalizedKey(right)))-Number(catalog.has(normalizedKey(left)))||normalizedKey(left).length-normalizedKey(right).length);map.set(isin,unique[0]);});
  symbolIdentityCache={rows:debtMarketRows,archive:marketArchiveViewData,database,catalog,map,aliases};
  return map;
}
function canonicalBondSymbol(row){
  const raw=String(apiField(row,['symbol','lVal18AFC','lva'])||'').trim();
  const isin=String(apiField(row,['isin','ISIN','ISINCode','cIsin'])||'').trim().toUpperCase();
  const identityMap=symbolIdentityMap();
  const known=symbolIdentityCache.aliases.get(normalizedKey(raw))||(isin&&identityMap.get(isin))||raw;
  const key=normalizedKey(known);
  if(key==='اراد2544')return 'اراد254';
  if(/^اراد\d{3}[1-4]$/.test(key)){
    const base=key.slice(0,-1), database=window.bondDatabaseItems||[];
    const match=database.find(item=>normalizedKey(item.symbol)===base);
    if(match&&(!isin||!match.isin||String(match.isin).toUpperCase()===isin))return match.symbol;
  }
  return known;
}
function marketSymbolAndBoard(row){
  const raw=String(apiField(row,["symbol","lVal18AFC","lva"])||"").trim();
  const canonical=canonicalBondSymbol(row);
  const compact=faNum(faToEn(canonical).replace(/\s+/g,"").trim());
  const explicitBoard=marketBoardNumber(row);
  const rawKey=normalizedKey(raw),canonicalKey=normalizedKey(canonical);
  if(canonicalKey&&rawKey!==canonicalKey){const suffix=rawKey.startsWith(canonicalKey)?rawKey.slice(canonicalKey.length):"";return{symbol:compact,board:faNum(explicitBoard??(/^[1-4]$/.test(suffix)?Number(suffix):"—"))};}
  if(!compact)return{symbol:"—",board:explicitBoard==null?"—":faNum(explicitBoard)};
  const directKey=normalizedKey(canonical);
  const catalog=activeMarketIfbMap();
  if(catalog.has(directKey))return{symbol:compact,board:explicitBoard==null?"—":faNum(explicitBoard)};
  const normalized=normalizedKey(canonical);
  const match=normalized.match(/^(.+?)([1-4])$/);
  if(match){
    const baseKey=normalizedKey(match[1]);
    const knownBase=catalog.has(baseKey);
    const knownAradBoardCode=/^اراد\d{3}$/.test(match[1]);
    if(knownBase||knownAradBoardCode)
      return{symbol:faNum(match[1]),board:faNum(explicitBoard==null?Number(match[2]):explicitBoard)};
  }
  return{symbol:compact,board:explicitBoard==null?"—":faNum(explicitBoard)};
}function formatMarketDate(value) {
  if (value == null || value === "") return "";
  const raw = faToEn(String(value)).trim();
  let parts = null;
  if (/^\d{8}$/.test(raw)) {
    parts = [Number(raw.slice(0, 4)), Number(raw.slice(4, 6)), Number(raw.slice(6, 8))];
  } else {
    const match = raw.match(/(\d{4})[./-](\d{1,2})[./-](\d{1,2})/);
    if (match) parts = match.slice(1).map(Number);
  }
  if (!parts) return String(value);
  const [year, month, day] = parts;
  if (month < 1 || month > 12 || day < 1 || day > 31) return String(value);
  if (year >= 1300 && year <= 1500) return year + "/" + pad2(month) + "/" + pad2(day);
  if (year < 1900 || year > 2100) return String(value);
  const jalali = persianDateParts(year, month, day);
  return jalali.year + "/" + jalali.month + "/" + jalali.day;
}
function marketNumeric(row, keys) {
  return apiNumber(apiField(row, keys));
}
function marketHistoryTime(value){if(!value)return"—";const parsed=new Date(value);return Number.isNaN(parsed.getTime())?String(value):parsed.toLocaleTimeString("fa-IR",{timeZone:"Asia/Tehran",hour:"2-digit",minute:"2-digit"});}
function marketHistoryPercent(value){const number=Number(value);if(!Number.isFinite(number))return"—";return`${number>0?"+":""}${number.toLocaleString("fa-IR",{maximumFractionDigits:2})}٪`;}
function marketDetailsKey(row){const code=String(apiField(row,["insCode","inscode"])||"").trim();if(code)return code;const symbol=String(apiField(row,["symbol","lVal18AFC","lva"])||"").trim();return symbol?"symbol:"+normalizedKey(symbol):"";}
function marketRowMatchesDetailsKey(row,key){const value=String(key||"");if(value.startsWith("symbol:"))return normalizedKey(apiField(row,["symbol","lVal18AFC","lva"])||"")===value.slice(7);return String(apiField(row,["insCode","inscode"])||"")===value;}
function marketHistoryDayButtonLabel(day){const state=day.status==="finalized"?"نهایی‌شده":day.status==="no_data"?"بدون داده":"در انتظار ثبت";return`<button type="button" class="market-history-day-button${day.date===selectedMarketHistoryDate?" is-selected":""}" data-market-history-date="${escapeHtml(day.date)}" aria-pressed="${day.date===selectedMarketHistoryDate}"><span><b>${escapeHtml(formatJalali(day.date))}</b><small>${escapeHtml(state)}</small></span><span class="market-history-day-count">${day.status==="no_data"?"۰":"۱"} تصویر</span></button>`;}
function renderMarketHistoryDays(){const container=document.getElementById("marketHistoryDays");if(!container)return;if(!marketHistoryDays.length){container.innerHTML='<div class="market-history-empty">هنوز سابقه‌ای ثبت نشده است. نخستین ثبت پس از استقرار نسخهٔ جدید انجام می‌شود.</div>';return;}container.innerHTML=marketHistoryDays.map(marketHistoryDayButtonLabel).join("");}
function marketHistoryStat(label,value,detail=""){return`<div class="market-history-stat"><span>${escapeHtml(label)}</span><b>${value}</b>${detail?`<small>${escapeHtml(detail)}</small>`:""}</div>`;}
function renderMarketHistoryDay(archive){
  const target=document.getElementById("marketHistoryDetail");if(!target)return;
  const captures=Array.isArray(archive.captures)?archive.captures:[],latest=captures[captures.length-1];
  if(!latest){target.innerHTML=`<div class="market-history-day-head"><div><span class="eyebrow">${archive.status==="no_data"?"بدون ثبت":"گزارش روزانه"}</span><h3>${escapeHtml(formatJalali(archive.date))}</h3></div></div><div class="market-history-empty">برای این تاریخ تصویر کامل بازار ذخیره نشده است. اگر سرویس در ساعت تنظیم‌شده در دسترس نباشد، آن روز بدون تصویر ثبت می‌شود.</div>`;return;}
  const allRows=Array.isArray(latest.rows)?latest.rows:[],allTradedRows=marketRowsForArchiveDate(allRows,archive.date),tradedRows=uniqueMarketRows(allTradedRows).sort((a,b)=>(Number(b.tradeValue)||0)-(Number(a.tradeValue)||0));
  const time=marketHistoryTime(latest.capturedAt),backupTime=archive.backupTime||marketHistorySettings.backupTime||"21:00",isScheduled=Boolean(latest.snapshot&&latest.snapshot.finalCapture),state=isScheduled?"تصویر ثبت‌شده در ساعت "+faNum(backupTime):"آخرین تصویر سابقهٔ قدیمی";
  const totalVolume=allTradedRows.reduce((sum,row)=>sum+(marketNumeric(row,["volume","qTotTran5J","vol"])||0),0),totalValue=allTradedRows.reduce((sum,row)=>sum+(marketNumeric(row,["tradeValue","value"])||0),0);
  const tableRows=tradedRows.map(row=>{
    const {symbol,board}=marketSymbolAndBoard(row),category=debtMarketCategoryName(debtMarketCategory(row)),last=marketNumeric(row,["last","pDrCotVal","lastPrice"]),close=marketNumeric(row,["close","pClosing"]),change=marketNumeric(row,["priceChangePercent","percent"]),changeClass=change==null?"market-change-flat":change>0?"market-change-up":change<0?"market-change-down":"market-change-flat",info=ifbMarketInfo(row),maturity=formatMarketDate(apiField(row,["maturityDate","maturity_date","mat"])||(info&&info.maturityDate))||"—",ytm=marketYtm(row),score=marketScore(row),tradeDate=formatMarketDate(apiField(row,["tradeDate","dEven","trade_date"]))||"—",tradeTime=formatMarketTime(apiField(row,["tradeTime","hEvenShow","hEven"])),detailKey=marketDetailsKey(row);
    return`<tr><td><b>${escapeHtml(symbol||"—")}</b></td><td>${detailKey?`<button type="button" class="market-detail-button" data-market-details="${escapeHtml(detailKey)}">جزئیات</button>`:"—"}</td><td>${escapeHtml(board||"—")}</td><td>${escapeHtml(category)}</td><td>${formatMarketNumber(last)}</td><td>${formatMarketNumber(close)}</td><td class="${changeClass}">${change==null?"—":marketHistoryPercent(change)}</td><td>${formatMarketNumber(marketNumeric(row,["volume","qTotTran5J","vol"]))}</td><td>${escapeHtml(tradeDate)}${tradeTime!=="—"?`<small>${escapeHtml(tradeTime)}</small>`:""}</td><td>${escapeHtml(maturity)}</td><td>${ytm==null?"—":formatMarketNumber(ytm,1)+"٪"}</td><td>${score==null?"—":formatMarketNumber(score)}</td></tr>`;
  }).join("");
  target.innerHTML=`<div class="market-history-day-head"><div><span class="eyebrow">${escapeHtml(state)}</span><h3>${escapeHtml(formatJalali(archive.date))}</h3><p>${isScheduled?`ثبت در ساعت ${faNum(backupTime)} به وقت تهران`:"زمان آخرین تصویر سابقهٔ قبلی"} · ${escapeHtml(time)}</p></div><span class="market-history-status-pill${archive.status==="finalized"?" is-final":""}">${escapeHtml(archive.status==="finalized"?"نهایی‌شده":"ثبت‌شده")}</span></div><div class="market-history-stats">${marketHistoryStat("نمادهای معامله‌شده",faNum(tradedRows.length))}${marketHistoryStat("حجم معامله‌شده",formatMarketNumber(totalVolume))}${marketHistoryStat("ارزش معامله‌شده (میلیون تومان)",formatMarketNumber(totalValue/10000000,1))}${marketHistoryStat("کل نمادهای دریافت‌شده",faNum((latest.snapshot&&latest.snapshot.count)||allRows.length))}</div><section class="market-history-section"><div class="market-history-section-heading"><h4>همهٔ نمادهای معامله‌شده در نمای کامل بازار</h4><span>${faNum(tradedRows.length)} نماد · همان فیلتر بازار زنده</span></div><div class="table-scroll market-history-table-scroll"><table class="market-history-table"><thead><tr><th>نماد</th><th>جزئیات</th><th>تابلو</th><th>دستهٔ اوراق</th><th>آخرین قیمت</th><th>قیمت پایانی</th><th>تغییر روز</th><th>حجم معامله</th><th>تاریخ و زمان معامله</th><th>سررسید</th><th>YTM</th><th>امتیاز</th></tr></thead><tbody>${tableRows||'<tr><td colspan="12">برای این روز نماد معامله‌شده‌ای در تصویر ذخیره‌شده وجود ندارد.</td></tr>'}</tbody></table></div></section><p class="market-history-footnote">گزارش بر اساس داده‌های تجمیعی بازار است و ریز هر اجرای سفارش منفرد را نمایش نمی‌دهد.</p>`;
}async function fetchMarketHistoryArchive(dayKey){
  if(marketHistoryArchiveCache.has(dayKey)){const cached=marketHistoryArchiveCache.get(dayKey);marketHistoryArchiveCache.delete(dayKey);marketHistoryArchiveCache.set(dayKey,cached);return cached;}
  const response=await fetch("/api/market-history/day?date="+encodeURIComponent(dayKey),{cache:"no-store"}),payload=await response.json();
  if(!response.ok||!payload.success||!payload.day)throw new Error(payload.message||"سابقهٔ این روز دریافت نشد.");
  marketHistoryArchiveCache.set(dayKey,payload.day);while(marketHistoryArchiveCache.size>10)marketHistoryArchiveCache.delete(marketHistoryArchiveCache.keys().next().value);return payload.day;
}
async function loadMarketHistoryDay(dayKey){
  const status=document.getElementById("marketHistoryStatus"),detail=document.getElementById("marketHistoryDetail");if(!dayKey)return;
  selectedMarketHistoryDate=dayKey;renderMarketHistoryDays();if(status)status.textContent="در حال خواندن سابقهٔ "+formatJalali(dayKey)+"…";
  if(detail)detail.innerHTML='<div class="market-history-empty">در حال بارگذاری گزارش روز…</div>';
  try{const archive=await fetchMarketHistoryArchive(dayKey);applyMarketArchiveView(archive);if(status)status.textContent="گزارش بازار به‌روزرسانی شد.";}
  catch(error){if(status)status.textContent=error.message||"اتصال به سابقهٔ بازار برقرار نشد.";if(detail)detail.innerHTML='<div class="market-history-empty">بارگذاری گزارش انجام نشد؛ دوباره تازه‌سازی کنید.</div>';}
}
async function loadMarketHistoryDays(){if(marketHistoryLoadActive)return;marketHistoryLoadActive=true;const status=document.getElementById("marketHistoryStatus");if(status)status.textContent="در حال دریافت فهرست روزهای ثبت‌شده…";try{const response=await fetch("/api/market-history/days",{cache:"no-store"});const payload=await response.json();if(!response.ok||!payload.success)throw new Error(payload.message||"فهرست سابقه دریافت نشد.");marketHistoryDays=Array.isArray(payload.days)?payload.days:[];if(!marketHistoryDays.some(day=>day.date===selectedMarketHistoryDate))selectedMarketHistoryDate=marketHistoryDays.length?marketHistoryDays[0].date:"";renderMarketHistoryDays();renderMarketHistoryDateOptions();if(selectedMarketHistoryDate&&document.getElementById("history")?.classList.contains("active"))await loadMarketHistoryDay(selectedMarketHistoryDate);else{const detail=document.getElementById("marketHistoryDetail");if(detail)detail.innerHTML='<div class="market-history-empty">برای دیدن گزارش، یک تاریخ را از فهرست یا نمای کامل بازار انتخاب کنید.</div>';if(status)status.textContent=marketHistoryDays.length?"برای مشاهدهٔ یک روز، تاریخ را انتخاب کنید.":"روزهای بازار از زمان استقرار نسخهٔ جدید ثبت می‌شوند.";}}catch(error){if(status)status.textContent=error.message||"اتصال به سرویس سابقه برقرار نشد.";}finally{marketHistoryLoadActive=false;}}
const marketHistoryDaysNode=document.getElementById("marketHistoryDays");if(marketHistoryDaysNode)marketHistoryDaysNode.addEventListener("click",event=>{const button=event.target.closest("[data-market-history-date]");if(button)loadMarketHistoryDay(button.dataset.marketHistoryDate);});
const marketHistoryRefreshButton=document.getElementById("marketHistoryRefresh");if(marketHistoryRefreshButton)marketHistoryRefreshButton.addEventListener("click",loadMarketHistoryDays);
function invalidateMarketViewCaches(){relativeScoreRowsCache=null;relativeScoreIfbCache=null;marketChartRowsCache=null;marketChartIfbCache=null;marketSummaryRowsCache=null;marketSummaryIfbCache=null;}
function renderMarketHistoryDateOptions(){
  const select=document.getElementById("marketHistoryMarketDate");if(!select)return;
  const selected=marketArchiveViewData?marketArchiveViewData.date:"";
  select.innerHTML='<option value="">بازار زندهٔ امروز</option>'+marketHistoryDays.map(day=>{
    const status=day.status==="finalized"?"نهایی‌شده":day.status==="no_data"?"بدون داده":"در حال ثبت";
    return'<option value="'+escapeHtml(day.date)+'">'+escapeHtml(formatJalali(day.date))+" · "+status+"</option>";
  }).join("");
  select.value=selected;
}
function updateMarketHistoryCutoffDisplay(){
  const label=document.getElementById("marketHistoryCutoffDisplay");if(label)label.textContent=faNum(marketHistorySettings.backupTime||"21:00");
}
function updateMarketHistoryMarketControls(){
  const notice=document.getElementById("marketHistoryMarketNotice"),state=document.getElementById("marketHistoryMarketState"),returnButton=document.getElementById("marketHistoryReturnLive");
  if(!marketArchiveViewData){if(notice){notice.hidden=true;notice.textContent="";}if(state)state.textContent="ثبت روزانه از ۱۶ آذر ۱۴۰۵ آغاز شده است.";if(returnButton)returnButton.hidden=true;return;}
  const captures=Array.isArray(marketArchiveViewData.captures)?marketArchiveViewData.captures:[],latest=captures[captures.length-1],status=marketArchiveViewData.status==="finalized"?"نهایی‌شده":marketArchiveViewData.status==="no_data"?"بدون داده":"در حال ثبت",legacy=Boolean(latest&&(!Array.isArray(latest.ifbCatalog)||!latest.snapshot||!latest.snapshot.finalCapture));
  if(notice){notice.hidden=false;notice.textContent=`نمای تاریخی ${formatJalali(marketArchiveViewData.date)} · ${status}${latest?` · ثبت در ${marketHistoryTime(latest.capturedAt)}`:""}؛ ${legacy?"آخرین تصویر موجود از سابقهٔ نسخهٔ قبلی نمایش داده می‌شود.":"تصویر کامل ساعت تنظیم‌شده نمایش داده می‌شود."}${legacy?" YTM و امتیاز تاریخی در آرشیو نسخهٔ قبلی ذخیره نشده است.":""}`;}
  if(state)state.textContent=`نمایش ${formatJalali(marketArchiveViewData.date)} · ${captures.length?"۱ ثبت":"بدون ثبت"}`;
  if(returnButton)returnButton.hidden=false;
}
function applyMarketArchiveView(archive){
  marketArchiveViewData=archive;selectedMarketHistoryDate=archive.date;
  debtMarketCategoryFilter="all";marketTablePage=0;
  const marketSearch=document.getElementById("debtMarketSearch");if(marketSearch)marketSearch.value="";
  const categoryNav=document.getElementById("debtMarketCategories");if(categoryNav)categoryNav.querySelectorAll("[data-market-category]").forEach(item=>item.classList.toggle("active",item.dataset.marketCategory==="all"));
  const captures=Array.isArray(archive.captures)?archive.captures:[],latest=captures[captures.length-1];
  marketArchiveIfbRows=latest&&Array.isArray(latest.ifbCatalog)?latest.ifbCatalog:[];
  marketArchiveIfbMap=new Map(marketArchiveIfbRows.map(item=>[normalizedKey(item.symbol),item]));
  invalidateMarketViewCaches();renderMarketHistoryDays();renderMarketHistoryDateOptions();updateMarketHistoryMarketControls();renderDebtMarketTable();renderMarketHistoryDay(archive);setMarketStatus("archive","");
}
async function loadMarketArchiveView(dayKey){
  const select=document.getElementById("marketHistoryMarketDate"),state=document.getElementById("marketHistoryMarketState");
  if(!dayKey){returnToLiveMarket();return;}
  if(select)select.disabled=true;if(state)state.textContent="در حال دریافت نمای بازار "+formatJalali(dayKey)+"…";
  try{const archive=await fetchMarketHistoryArchive(dayKey);applyMarketArchiveView(archive);}
  catch(error){
    if(select)select.value="";marketArchiveViewData=null;marketArchiveIfbRows=[];marketArchiveIfbMap=new Map();invalidateMarketViewCaches();updateMarketHistoryMarketControls();renderMarketHistoryDateOptions();renderDebtMarketTable();
    if(state)state.textContent=error.message||"دریافت سابقه انجام نشد.";
    setMarketStatus(liveUpdateTime?"live":"idle",liveUpdateTime?"آخرین دریافت موفق: "+liveTimestamp():"در انتظار اتصال به بازار");
  }finally{if(select)select.disabled=false;}
}
function returnToLiveMarket(){
  marketArchiveViewData=null;marketArchiveIfbRows=[];marketArchiveIfbMap=new Map();invalidateMarketViewCaches();renderMarketHistoryDateOptions();updateMarketHistoryMarketControls();renderDebtMarketTable();
  setMarketStatus(liveUpdateTime?"live":"idle",liveUpdateTime?`آخرین دریافت موفق: ${liveTimestamp()}`:"در انتظار اتصال به بازار");
}
document.getElementById("marketHistoryMarketDate")?.addEventListener("change",event=>loadMarketArchiveView(event.target.value));
document.getElementById("marketHistoryReturnLive")?.addEventListener("click",returnToLiveMarket);
async function loadMarketHistorySettings(){
  try{const response=await fetch("/api/market-history/settings",{cache:"no-store"}),payload=await response.json();if(!response.ok||!payload.success)throw new Error(payload.message||"تنظیمات ساعت سابقه دریافت نشد.");marketHistorySettings=payload.settings||{backupTime:"21:00"};const input=document.getElementById("marketHistoryBackupTime");if(input)input.value=marketHistorySettings.backupTime||"21:00";updateMarketHistoryCutoffDisplay();}
  catch(error){const message=document.getElementById("marketHistorySettingsMessage");if(message)message.textContent=error.message||"دریافت ساعت ثبت بازار انجام نشد.";}
}
async function loadShareholderScheduleSettings(){
  try{
    const [settingsResponse,statusResponse]=await Promise.all([
      fetch("/api/shareholders/settings",{cache:"no-store"}),
      fetch("/api/shareholders/status",{cache:"no-store"})
    ]);
    const settingsPayload=await settingsResponse.json();
    if(!settingsResponse.ok||!settingsPayload.success)throw new Error(settingsPayload.message||"زمان‌بندی سهامداران دریافت نشد.");
    const times=settingsPayload.settings&&Array.isArray(settingsPayload.settings.captureTimes)?settingsPayload.settings.captureTimes:["09:00","13:00","18:00"];
    times.forEach((value,index)=>{const input=document.getElementById("shareholderCaptureTime"+(index+1));if(input)input.value=value;});
    const statusPayload=await statusResponse.json();
    if(!statusResponse.ok||!statusPayload.success)throw new Error(statusPayload.message||"وضعیت دریافت سهامداران قابل خواندن نیست.");
    const status=statusPayload.lastRun,output=document.getElementById("shareholderScheduleStatus");
    if(output)output.textContent=status?((status.message||"وضعیت دریافت مشخص است.")+(status.completedCount!=null?" · "+faNum(status.completedCount)+" از "+faNum(status.universeCount||0)+" ورقه":"")+(status.updatedAt?" · "+status.updatedAt.slice(11,16):"")):"هنوز تصویری ثبت نشده است؛ برای آغاز، از بخش تحلیل سهامداران «دریافت تصویر همین حالا» را بزنید.";
  }catch(error){const output=document.getElementById("shareholderScheduleStatus");if(output)output.textContent=error.message||"وضعیت تنظیمات سهامداران دریافت نشد.";}
}
document.getElementById("shareholderScheduleSettingsForm")?.addEventListener("submit",async event=>{
  event.preventDefault();
  const inputs=[1,2,3].map(index=>document.getElementById("shareholderCaptureTime"+index)),message=document.getElementById("shareholderScheduleSettingsMessage"),button=event.currentTarget.querySelector('button[type="submit"]'),captureTimes=inputs.map(input=>faToEn(input&&input.value||""));
  if(captureTimes.some(value=>!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value))){if(message)message.textContent="هر ساعت را با قالب ۲۴ساعته HH:MM وارد کنید؛ نمونه: 15:30.";return;}
  if(new Set(captureTimes).size!==3){if(message)message.textContent="سه ساعت دریافت باید متفاوت باشند.";return;}
  if(button)button.disabled=true;if(message)message.textContent="در حال ذخیرهٔ زمان‌بندی…";
  try{const response=await fetch("/api/shareholders/settings",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({captureTimes})}),payload=await response.json();if(!response.ok||!payload.success)throw new Error(payload.message||"ذخیرهٔ زمان‌بندی انجام نشد.");const saved=payload.settings.captureTimes;saved.forEach((value,index)=>{if(inputs[index])inputs[index].value=value;});if(message)message.textContent="سه نوبت دریافت روی "+saved.map(faNum).join("، ")+" به وقت تهران ذخیره شد؛ زمان‌بندی جدید حداکثر تا چند ثانیه دیگر فعال می‌شود.";}
  catch(error){if(message)message.textContent=error.message||"ذخیرهٔ زمان‌بندی انجام نشد.";}
  finally{if(button)button.disabled=false;}
});
document.getElementById("marketHistorySettingsForm")?.addEventListener("submit",async event=>{
  event.preventDefault();const input=document.getElementById("marketHistoryBackupTime"),message=document.getElementById("marketHistorySettingsMessage"),button=event.currentTarget.querySelector('button[type="submit"]'),backupTime=faToEn(input&&input.value||"");
  if(!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(backupTime)){if(message)message.textContent="ساعت را با قالب ۲۴ساعته وارد کنید.";return;}
  if(button)button.disabled=true;if(message)message.textContent="در حال ذخیره…";
  try{const response=await fetch("/api/market-history/settings",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({backupTime})}),payload=await response.json();if(!response.ok||!payload.success)throw new Error(payload.message||"ذخیرهٔ ساعت انجام نشد.");marketHistorySettings=payload.settings;updateMarketHistoryCutoffDisplay();if(message)message.textContent=`ساعت ثبت روزانه روی ${faNum(backupTime)} به وقت تهران ذخیره شد.`;}
  catch(error){if(message)message.textContent=error.message||"ذخیرهٔ ساعت انجام نشد.";}
  finally{if(button)button.disabled=false;}
});
function ifbMarketInfo(row) {
  const symbol = apiField(row, ["symbol", "lVal18AFC", "lva"]);
  const catalog=activeMarketIfbMap();
  return catalog.get(normalizedKey(symbol)) || catalog.get(normalizedKey(marketSymbolAndBoard(row).symbol)) || null;
}
function marketYtm(row) {
  const direct = marketNumeric(row, ["ytm", "ytmPercent", "yieldToMaturity"]);
  if (direct != null) return direct;
  const official = ifbMarketInfo(row);
  return official ? apiNumber(official.ytm) : null;
}
function marketDaysToMaturity(row) {
  const info = ifbMarketInfo(row);
  const maturity = apiField(row, ["maturityDate", "maturity_date", "mat", "maturity"]) || (info && info.maturityDate);
  let maturityIso = normDate(maturity);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(maturityIso)) maturityIso = normDate(formatMarketDate(maturity));
  const todayIso = normDate(marketArchiveViewData?marketArchiveViewData.date:jalToday());
  if (!/^\d{4}-\d{2}-\d{2}$/.test(maturityIso) || !/^\d{4}-\d{2}-\d{2}$/.test(todayIso)) return null;
  const days = Math.round((Date.parse(maturityIso + "T00:00:00Z") - Date.parse(todayIso + "T00:00:00Z")) / 86400000);
  return Number.isFinite(days) && days >= 0 ? days : null;
}
function sameMarketRows(left, right) {
  return left === right || (
    Array.isArray(left) && Array.isArray(right) &&
    left.length === right.length &&
    left.every((row, index) => row === right[index])
  );
}
function calculateRelativeMarketScores(rows, categoryScope) {
  const activeIfbRows=activeMarketIfbRows();
  if (relativeScoreScopeCache === categoryScope &&
      relativeScoreIfbCache === activeIfbRows &&
      sameMarketRows(rows, relativeScoreRowsCache)) return;
  relativeScoreRowsCache = rows.slice();
  relativeScoreScopeCache = categoryScope;
  relativeScoreIfbCache = activeIfbRows;
  relativeMarketScores = new WeakMap();
  const cohort = categoryScope === "all" ? rows : rows.filter(row => debtMarketCategory(row) === categoryScope);
  const observations = cohort.map(row => ({
    row,
    values: [
      marketNumeric(row, ["last", "pDrCotVal", "lastPrice", "last_price"]),
      marketYtm(row),
      marketDaysToMaturity(row)
    ]
  })).filter(item => item.values.every(value => value != null && Number.isFinite(value)) && item.values[0] > 0);
  if (observations.length < 2) return;

  const directions = [-1, 1, -1];
  const normalizedColumns = directions.map((direction, index) => {
    const values = observations.map(item => item.values[index]);
    const minimum = Math.min(...values);
    const maximum = Math.max(...values);
    const range = maximum - minimum;
    return values.map(value => {
      if (range === 0) return 0.5;
      return direction > 0 ? (value - minimum) / range : (maximum - value) / range;
    });
  });
  const means = normalizedColumns.map(column => column.reduce((sum, value) => sum + value, 0) / column.length);
  const deviations = normalizedColumns.map((column, index) => Math.sqrt(column.reduce((sum, value) => sum + Math.pow(value - means[index], 2), 0) / column.length));
  const correlations = normalizedColumns.map((left, leftIndex) => normalizedColumns.map((right, rightIndex) => {
    if (leftIndex === rightIndex) return 1;
    const covariance = left.reduce((sum, value, index) => sum + (value - means[leftIndex]) * (right[index] - means[rightIndex]), 0);
    const denominator = deviations[leftIndex] * deviations[rightIndex] * left.length;
    return denominator > 1e-12 ? Math.max(-1, Math.min(1, covariance / denominator)) : 0;
  }));
  const information = deviations.map((deviation, index) => deviation * correlations[index].reduce((sum, correlation) => sum + (1 - correlation), 0));
  const totalInformation = information.reduce((sum, value) => sum + value, 0);
  if (!(totalInformation > 1e-12)) return;
  const weights = information.map(value => value / totalInformation);
  const weightedScores = observations.map((item, rowIndex) => ({
    row: item.row,
    value: normalizedColumns.reduce((sum, column, criterionIndex) => sum + weights[criterionIndex] * column[rowIndex], 0)
  }));
  const minimumScore = Math.min(...weightedScores.map(item => item.value));
  const maximumScore = Math.max(...weightedScores.map(item => item.value));
  const scoreRange = maximumScore - minimumScore;
  if (!(scoreRange > 1e-12)) return;
  weightedScores.forEach(item => {
    const relativeScore = item.value === maximumScore ? 100 : item.value === minimumScore ? 0 : ((item.value - minimumScore) / scoreRange) * 100;
    relativeMarketScores.set(item.row, Math.round(relativeScore));
  });
}
function relativeMarketScoreForBond(bond) {
  if (!bond) return null;
  const symbol = normalizedKey(bond.s);
  const row = marketRowsForDisplay().find(item => normalizedKey(marketSymbolAndBoard(item).symbol) === symbol);
  return row ? marketScore(row) : null;
}
function formatRelativeScore(value) {
  return value == null ? "—" : faNum(Math.round(value));
}
function marketScore(row) {
  return relativeMarketScores.get(row) ?? null;
}
function iranTodayJalaliKey(){
  try{
    const parts=new Intl.DateTimeFormat("en-US-u-ca-gregory-nu-latn",{timeZone:"Asia/Tehran",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
    const dateParts=Object.fromEntries(parts.filter(part=>part.type==="year"||part.type==="month"||part.type==="day").map(part=>[part.type,part.value]));
    const jalali=persianDateParts(Number(dateParts.year),Number(dateParts.month),Number(dateParts.day));
    return String(jalali.year)+pad2(jalali.month)+pad2(jalali.day);
  }catch(error){
    const now=new Date();
    const jalali=persianDateParts(now.getFullYear(),now.getMonth()+1,now.getDate());
    return String(jalali.year)+pad2(jalali.month)+pad2(jalali.day);
  }
}
function marketTradeDateKey(row){
  const value=apiField(row,["tradeDate","dEven","trade_date","lastTradeDate","last_trade_date"]);
  return value==null||value===""?"":faToEn(formatMarketDate(value)).replace(/\D/g,"");
}
function marketRowsForArchiveDate(rows,dateValue){
  const dayKey=faToEn(formatMarketDate(dateValue)).replace(/\D/g,"");
  if(!dayKey)return[];
  return (Array.isArray(rows)?rows:[]).filter(row=>{
    if(marketTradeDateKey(row)!==dayKey)return false;
    const volume=marketNumeric(row,["volume","qTotTran5J","vol"]);
    return volume!=null&&volume>0;
  });
}
function latestMarketRow(first,second){
  const rank=row=>{
    const date=marketTradeDateKey(row)||'';
    const raw=String(apiField(row,['tradeTime','hEvenShow','hEven'])||'');
    const digits=faToEn(raw).replace(/\D/g,'').padStart(6,'0');
    const volume=marketNumeric(row,['volume','qTotTran5J','vol'])||0;
    return [date,digits,volume>0?1:0,volume];
  };
  const left=rank(first),right=rank(second);
  for(let index=0;index<left.length;index++){if(right[index]>left[index])return second;if(right[index]<left[index])return first;}
  return first;
}
function uniqueMarketRows(rows){
  const unique=new Map();
  for(const row of rows){
    const display=marketSymbolAndBoard(row).symbol;
    const key=normalizedKey(display)||String(apiField(row,['isin','ISIN','cIsin','insCode'])||'');
    if(!key){unique.set(Symbol(),row);continue;}
    unique.set(key,unique.has(key)?latestMarketRow(unique.get(key),row):row);
  }
  return [...unique.values()];
}
function marketRowsForDisplay() {
  const activeRows=marketArchiveViewData
    ? (Array.isArray(marketArchiveViewData.captures)&&marketArchiveViewData.captures.length?marketArchiveViewData.captures[marketArchiveViewData.captures.length-1].rows||[]:[])
    : debtMarketRows;
  const todayKey=marketArchiveViewData?marketArchiveViewData.date:iranTodayJalaliKey();
  const todaysRows=marketRowsForArchiveDate(activeRows,todayKey);
  if(!marketArchiveViewData&&!todaysRows.length&&liveMarketStale)return uniqueMarketRows(activeRows.filter(row=>{const volume=marketNumeric(row,["volume","qTotTran5J","vol"]);return volume!=null&&volume>0;}));
  return uniqueMarketRows(todaysRows);
}
async function loadIfbMarketData(forceRefresh = false) {
  try {
    const endpoint = forceRefresh ? "/api/ifb/market-data?refresh=1" : "/api/ifb/market-data";
    const response = await fetch(endpoint, { cache: "no-store" });
    if (!response.ok) return;
    const payload = await response.json();
    if (!payload || payload.success !== true || !Array.isArray(payload.data)) return;
    ifbMarketRows = payload.data;
    ifbMarketMap = new Map(ifbMarketRows.map(item => [normalizedKey(item.symbol), item]));
    renderBondDropIfOpen();
    renderDebtMarketTable();
    renderTable();
    renderBondInfo();
    loadSelectedBondData();
  } catch (error) {
    console.warn("دریافت بازده فرابورس ناموفق بود.", error);
  }
}
function updateDebtMarketSummary(){
  const allRows=marketRowsForDisplay();
  const activeIfbRows=activeMarketIfbRows();
  if (marketSummaryScopeCache === debtMarketCategoryFilter &&
      marketSummaryIfbCache === activeIfbRows &&
      sameMarketRows(allRows, marketSummaryRowsCache)) return;
  marketSummaryRowsCache = allRows.slice();
  marketSummaryScopeCache = debtMarketCategoryFilter;
  marketSummaryIfbCache = activeIfbRows;
  const scopedRows=debtMarketCategoryFilter==="all"?allRows:allRows.filter(row=>debtMarketCategory(row)===debtMarketCategoryFilter);
  const scopeName=debtMarketCategoryFilter==="all"?"کل بازار":debtMarketCategoryName(debtMarketCategoryFilter);
  const bestYtm=scopedRows.map(row=>({row,value:marketYtm(row)})).filter(item=>item.value!=null&&Number.isFinite(item.value)).sort((a,b)=>b.value-a.value)[0];
  const scoredRows=scopedRows.map(row=>({row,value:marketScore(row)})).filter(item=>item.value!=null&&Number.isFinite(item.value));
  const bestScore=scoredRows.sort((a,b)=>b.value-a.value)[0];
  const totalEl=document.getElementById("debtMarketTotal"),totalNote=document.getElementById("debtMarketTotalNote"),aradEl=document.getElementById("debtAradTotal"),aradNote=document.getElementById("debtAradLeaderNote"),activeEl=document.getElementById("debtMarketActive"),activeNote=document.getElementById("debtMarketActiveNote"),updatedEl=document.getElementById("debtMarketUpdated");
  if(totalEl)totalEl.textContent=faNum(scopedRows.length);
  const periodName=marketArchiveViewData?formatJalali(marketArchiveViewData.date):"امروز";
  const totalLabel=document.querySelector("#debtMarketTotal")?.closest(".stat")?.querySelector("span"),activeLabel=document.querySelector("#debtMarketActive")?.closest(".stat")?.querySelector("span");
  if(totalLabel)totalLabel.textContent="نمادهای معامله‌شده "+periodName;
  if(activeLabel)activeLabel.textContent="امتیاز برتر میان معاملات "+periodName;
  if(totalNote)totalNote.textContent="نمادهای معامله‌شده "+periodName+" در "+scopeName;
  if(aradEl)aradEl.textContent=bestYtm?marketSymbolAndBoard(bestYtm.row).symbol:"—";
  if(aradNote)aradNote.textContent=bestYtm?"YTM "+formatMarketNumber(bestYtm.value,1)+"٪ • برترین نماد در "+scopeName:"YTM معتبر در "+scopeName+" موجود نیست";
  if(activeEl)activeEl.textContent=bestScore?marketSymbolAndBoard(bestScore.row).symbol:"—";
  if(activeNote)activeNote.textContent=bestScore?"امتیاز "+formatMarketNumber(bestScore.value)+" • از "+faNum(scoredRows.length)+" نماد در "+scopeName:"امتیاز معتبر در "+scopeName+" موجود نیست";
  if(updatedEl){const captures=marketArchiveViewData&&Array.isArray(marketArchiveViewData.captures)?marketArchiveViewData.captures:[];updatedEl.textContent=marketArchiveViewData?(captures.length?marketHistoryTime(captures[captures.length-1].capturedAt):"بدون ثبت"):(liveTimestamp()||"—");}
}
function defaultMarketSortDirection(column){
  return ["symbol","board","category","maturity"].includes(column)?"asc":"desc";
}
function marketSortValue(row,column){
  if(column==="symbol")return marketSymbolAndBoard(row).symbol;
  if(column==="board"){const board=marketSymbolAndBoard(row).board;return board==="—"?null:apiNumber(board);}
  if(column==="category")return debtMarketCategoryName(debtMarketCategory(row));
  if(column==="last")return marketNumeric(row,["last","pDrCotVal"]);
  if(column==="close")return marketNumeric(row,["close","pClosing"]);
  if(column==="change")return marketNumeric(row,["priceChangePercent","percent"]);
  if(column==="volume")return marketNumeric(row,["volume","qTotTran5J","vol"]);
  if(column==="tradeTime"){
    const date=marketTradeDateKey(row);
    const time=faToEn(String(apiField(row,["tradeTime","hEvenShow","hEven"])||"")).replace(/\D/g,"").padStart(6,"0").slice(-6);
    return date?Number(date+time):null;
  }
  if(column==="maturity"){
    const info=ifbMarketInfo(row);
    const value=apiField(row,["maturityDate","maturity_date","mat"])||(info&&info.maturityDate);
    const digits=value==null?"":faToEn(formatMarketDate(value)).replace(/\D/g,"");
    return digits?Number(digits):null;
  }
  if(column==="ytm")return marketYtm(row);
  if(column==="score")return marketScore(row);
  if(column==="details")return marketDetailsKey(row)?1:0;
  return null;
}
function sortMarketRows(rows,column,direction){
  const multiplier=direction==="desc"?-1:1;
  rows.sort((left,right)=>{
    const a=marketSortValue(left,column),b=marketSortValue(right,column);
    if(a==null||a==="")return b==null||b===""?0:1;
    if(b==null||b==="")return -1;
    const compared=typeof a==="number"&&typeof b==="number"?a-b:String(a).localeCompare(String(b),"fa",{numeric:true,sensitivity:"base"});
    return compared*multiplier;
  });
}
function updateMarketSortHeaders(){
  const head=document.querySelector(".market-universe-table thead");
  if(!head)return;
  head.querySelectorAll("[data-market-sort]").forEach(button=>{
    const active=button.dataset.marketSort===marketSortColumn;
    const direction=active?marketSortDirection:"none";
    button.dataset.sortDirection=direction;
    const header=button.closest("th");
    if(header)header.setAttribute("aria-sort",active?(direction==="asc"?"ascending":"descending"):"none");
    button.setAttribute("aria-label","مرتب‌سازی بر اساس "+button.textContent.trim()+(active?"؛ ترتیب "+(direction==="asc"?"صعودی":"نزولی"):""));
  });
}
function drawDebtMarketCharts(rows) {
  const scopeName = debtMarketCategoryFilter === "all" ? "کل اوراق" : debtMarketCategoryName(debtMarketCategoryFilter);
  const scopeElement = document.getElementById("marketChartScope");
  if (scopeElement) scopeElement.textContent = scopeName;
  const activeIfbRows=activeMarketIfbRows();
  if (marketChartScopeCache === debtMarketCategoryFilter &&
      marketChartIfbCache === activeIfbRows &&
      sameMarketRows(rows, marketChartRowsCache)) return;
  marketChartRowsCache = rows.slice();
  marketChartScopeCache = debtMarketCategoryFilter;
  marketChartIfbCache = activeIfbRows;

  const cohort = rows.filter(row => debtMarketCategoryFilter === "all" || debtMarketCategory(row) === debtMarketCategoryFilter);
  const chartRows = cohort.map(row => ({
    row,
    symbol: marketSymbolAndBoard(row).symbol,
    board: marketSymbolAndBoard(row).board,
    name: String(apiField(row, ["name", "lVal30", "lvc"]) || "نام در سرویس ثبت نشده"),
    category: debtMarketCategoryName(debtMarketCategory(row)),
    ytm: marketYtm(row),
    score: marketScore(row),
    last: marketNumeric(row, ["last", "pDrCotVal"]),
    maturity: formatMarketDate(apiField(row, ["maturityDate", "maturity_date", "mat"]) || (ifbMarketInfo(row) && ifbMarketInfo(row).maturityDate)) || "—",
    volume: marketNumeric(row, ["volume", "qTotTran5J", "vol"]),
    tradeDate: formatMarketDate(apiField(row, ["tradeDate", "dEven"])) || "—",
    tradeTime: formatMarketTime(apiField(row, ["tradeTime", "hEvenShow", "hEven"])) || "—"
  })).filter(item => item.symbol && item.ytm != null && item.score != null && Number.isFinite(item.ytm) && Number.isFinite(item.score))
    .sort((left, right) => right.ytm - left.ytm);
  const chartTop = chartRows.slice(0, 15);
  const smallCohort=chartTop.length<=4;
  const statusText = chartRows.length
    ? "نمایش " + faNum(chartTop.length) + " از " + faNum(chartRows.length) + " نماد؛ خط فیروزه‌ای YTM و خط ارغوانی امتیاز را نشان می‌دهد. روی هر نقطه مکث کنید تا مشخصات نماد را ببینید."
    : "برای این دسته، نمادی با YTM و امتیاز معتبر هم‌زمان وجود ندارد.";
  const chartStatus = document.getElementById("debtMarketCombinedStatus");
  if (chartStatus) chartStatus.textContent = statusText;

  const signature = JSON.stringify({
    scope: debtMarketCategoryFilter,
    rows: chartTop.map(item => [item.symbol, item.board, item.name, item.ytm, item.score, item.last, item.maturity, item.volume, item.tradeDate, item.tradeTime]),
    count: chartRows.length
  });
  if (signature === debtMarketChartsSignature) return;
  debtMarketChartsSignature = signature;

  const container = document.getElementById("debtMarketCombinedChart");
  if (!container) return;
  container.classList.toggle("is-small-cohort",smallCohort);
  if (!chartTop.length) {
    container.innerHTML = '<div class="market-chart-empty">دادهٔ هم‌زمانی برای نمایش وجود ندارد.</div>';
    return;
  }
  const width = smallCohort?Math.max(560,chartTop.length*155+190):Math.max(960,chartTop.length*76+150);
  const height = 440;
  const plot = { left: 76, right: width - 76, top: 32, bottom: height - 118 };
  const plotWidth = plot.right - plot.left;
  const plotHeight = plot.bottom - plot.top;
  const ytmMaximum = Math.max(5, Math.ceil(Math.max(...chartTop.map(item => item.ytm), 1) / 5) * 5);
  const pointX = index => plot.left + plotWidth * (index + .5) / chartTop.length;
  const ytmY = value => plot.bottom - Math.max(0, value) / ytmMaximum * plotHeight;
  const scoreY = value => plot.bottom - Math.max(0, Math.min(100, value)) / 100 * plotHeight;
  const grid = [0, 25, 50, 75, 100].map(percent => {
    const y = plot.bottom - plotHeight * percent / 100;
    const ytmTick = (ytmMaximum * percent / 100).toLocaleString("fa-IR", { maximumFractionDigits: 1 });
    return '<g class="market-plot-grid"><line x1="' + plot.left + '" y1="' + y + '" x2="' + plot.right + '" y2="' + y + '"/><text x="' + (plot.left - 12) + '" y="' + (y + 4) + '" text-anchor="end" class="market-plot-axis-label">' + faNum(percent) + '</text><text x="' + (plot.right + 12) + '" y="' + (y + 4) + '" text-anchor="start" class="market-plot-axis-label">' + ytmTick + '٪</text></g>';
  }).join("");
  const ytmPoints = chartTop.map((item, index) => pointX(index).toFixed(1) + "," + ytmY(item.ytm).toFixed(1)).join(" ");
  const scorePoints = chartTop.map((item, index) => pointX(index).toFixed(1) + "," + scoreY(item.score).toFixed(1)).join(" ");
  const pointRadius=smallCohort?7:5.5,hitRadius=smallCohort?18:13;
  const marks = chartTop.map((item, index) => {
    const center = pointX(index), ytmPos = ytmY(item.ytm), scorePos = scoreY(item.score);
    return '<g class="market-chart-points">' +
      '<circle class="market-plot-hit" cx="' + center.toFixed(1) + '" cy="' + ytmPos.toFixed(1) + '" r="' + hitRadius + '" data-chart-index="' + index + '" data-chart-metric="ytm" tabindex="0" role="button" aria-label="' + escapeHtml(item.symbol + "، YTM " + formatMarketNumber(item.ytm, 1) + " درصد") + '"/>' +
      '<circle class="market-plot-point market-plot-ytm-point" cx="' + center.toFixed(1) + '" cy="' + ytmPos.toFixed(1) + '" r="' + pointRadius + '" pointer-events="none"/>' +
      '<circle class="market-plot-hit" cx="' + center.toFixed(1) + '" cy="' + scorePos.toFixed(1) + '" r="' + hitRadius + '" data-chart-index="' + index + '" data-chart-metric="score" tabindex="0" role="button" aria-label="' + escapeHtml(item.symbol + "، امتیاز " + formatMarketNumber(item.score)) + '"/>' +
      '<circle class="market-plot-point market-plot-score-point" cx="' + center.toFixed(1) + '" cy="' + scorePos.toFixed(1) + '" r="' + pointRadius + '" pointer-events="none"/></g>';
  }).join("");
  const labels = chartTop.map((item, index) => {
    const x = pointX(index) + 8;
    return smallCohort?'<text class="market-plot-symbol" x="' + pointX(index).toFixed(1) + '" y="' + (plot.bottom + 25) + '" text-anchor="middle" direction="rtl" unicode-bidi="plaintext">' + escapeHtml(item.symbol) + '</text>':'<text class="market-plot-symbol" x="' + x.toFixed(1) + '" y="' + (plot.bottom + 18) + '" transform="rotate(-42 ' + x.toFixed(1) + ' ' + (plot.bottom + 18) + ')" text-anchor="end" direction="rtl" unicode-bidi="plaintext">' + escapeHtml(item.symbol) + '</text>';
  }).join("");
  const svg = '<svg class="market-analytics-plot" viewBox="0 0 ' + width + ' ' + height + '" width="' + width + '" height="' + height + '" role="img" aria-label="نمودار نقطه‌ای متصل YTM و امتیاز برای ' + faNum(chartTop.length) + ' نماد">' +
    '<defs><filter id="marketLineGlow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.2" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>' +
    grid + '<line class="market-plot-axis" x1="' + plot.left + '" y1="' + plot.top + '" x2="' + plot.left + '" y2="' + plot.bottom + '"/><line class="market-plot-axis" x1="' + plot.right + '" y1="' + plot.top + '" x2="' + plot.right + '" y2="' + plot.bottom + '"/><line class="market-plot-axis" x1="' + plot.left + '" y1="' + plot.bottom + '" x2="' + plot.right + '" y2="' + plot.bottom + '"/>' +
    '<text class="market-plot-axis-title" x="19" y="' + (plot.top + plotHeight / 2) + '" transform="rotate(-90 19 ' + (plot.top + plotHeight / 2) + ')" text-anchor="middle">امتیاز</text><text class="market-plot-axis-title" x="' + (width - 18) + '" y="' + (plot.top + plotHeight / 2) + '" transform="rotate(90 ' + (width - 18) + ' ' + (plot.top + plotHeight / 2) + ')" text-anchor="middle">YTM (٪)</text>' +
    '<polyline class="market-plot-ytm-line" points="' + ytmPoints + '"/><polyline class="market-plot-score-line" points="' + scorePoints + '"/>' + marks + labels + '</svg>';
  container.innerHTML = svg;
  let tooltip = document.getElementById("marketChartTooltip");
  if (!tooltip) { tooltip = document.createElement("div"); tooltip.id = "marketChartTooltip"; tooltip.className = "market-chart-tooltip"; tooltip.setAttribute("role", "tooltip"); document.body.appendChild(tooltip); }
  const showTooltip = (point, clientX, clientY) => {
    const item = chartTop[Number(point.dataset.chartIndex)];
    if (!item) return;
    const metric = point.dataset.chartMetric === "ytm" ? "YTM" : "امتیاز";
    tooltip.innerHTML = '<div class="market-tooltip-head"><span>' + escapeHtml(item.symbol) + '</span><small>تابلو ' + escapeHtml(item.board) + '</small></div>' +
      '<div class="market-tooltip-name">' + escapeHtml(item.name) + '</div><div class="market-tooltip-grid">' +
      '<div><small>YTM</small><b>' + escapeHtml(formatMarketNumber(item.ytm, 1) + "٪") + '</b></div><div><small>امتیاز</small><b>' + escapeHtml(formatMarketNumber(item.score)) + '</b></div>' +
      '<div><small>آخرین قیمت</small><b>' + escapeHtml(item.last == null ? "—" : formatMarketNumber(item.last) + " ریال") + '</b></div><div><small>سررسید</small><b>' + escapeHtml(item.maturity) + '</b></div>' +
      '<div><small>دسته اوراق</small><b>' + escapeHtml(item.category) + '</b></div><div><small>حجم معامله</small><b>' + escapeHtml(item.volume == null ? "—" : formatMarketNumber(item.volume)) + '</b></div></div>' +
      '<div class="market-tooltip-foot">نقطهٔ انتخاب‌شده: ' + metric + ' · معامله ' + escapeHtml([item.tradeDate, item.tradeTime].filter(value => value !== "—").join("، ") || "زمان ثبت نشده") + '</div>';
    tooltip.classList.add("is-visible");
    const x = Math.min(clientX + 16, window.innerWidth - 340), y = Math.min(clientY + 16, window.innerHeight - 230);
    tooltip.style.left = Math.max(10, x) + "px"; tooltip.style.top = Math.max(10, y) + "px";
  };
  container.onpointerover = event => { const point = event.target.closest(".market-plot-hit"); if (point) showTooltip(point, event.clientX, event.clientY); };
  container.onpointermove = event => { const point = event.target.closest(".market-plot-hit"); if (point && tooltip.classList.contains("is-visible")) showTooltip(point, event.clientX, event.clientY); };
  container.onpointerleave = () => tooltip.classList.remove("is-visible");
  container.onfocusin = event => { const point = event.target.closest(".market-plot-hit"); if (point) { const rect = point.getBoundingClientRect(); showTooltip(point, rect.left + rect.width / 2, rect.top + rect.height / 2); } };
  container.onfocusout = () => tooltip.classList.remove("is-visible");
}
function renderDebtMarketPagination(totalRows, pageCount, pageStart) {
  const body = document.getElementById("debtMarketTable");
  const tableWrap = body && body.closest(".market-universe-table");
  if (!tableWrap) return;
  let pager = document.getElementById("debtMarketPagination");
  if (!pager) {
    pager = document.createElement("nav");
    pager.id = "debtMarketPagination";
    pager.className = "market-pagination";
    pager.setAttribute("aria-label", "صفحه‌های فهرست اوراق");
    pager.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:12px;margin:10px 2px;padding:8px 4px;color:var(--muted);font-size:12px";
    tableWrap.insertAdjacentElement("afterend", pager);
    pager.addEventListener("click", event => {
      const button = event.target.closest("[data-market-page]");
      if (!button || button.disabled) return;
      marketTablePage = Number(button.dataset.marketPage) || 0;
      const wrap = document.querySelector(".market-universe-table");
      if (wrap) wrap.scrollTop = 0;
      renderDebtMarketTable();
    });
  }
  const first = totalRows ? pageStart + 1 : 0;
  const last = Math.min(totalRows, pageStart + MARKET_TABLE_PAGE_SIZE);
  const previousPage = Math.max(0, marketTablePage - 1);
  const nextPage = Math.min(pageCount - 1, marketTablePage + 1);
  pager.hidden = pageCount <= 1;
  pager.innerHTML =
    '<span>نمایش ' + faNum(first) + ' تا ' + faNum(last) + ' از ' + faNum(totalRows) + '</span>' +
    '<div style="display:flex;align-items:center;gap:8px">' +
    '<button type="button" class="btn-soft market-page-button" data-market-page="' + previousPage + '"' + (marketTablePage <= 0 ? ' disabled' : '') + '>قبلی</button>' +
    '<span>صفحه ' + faNum(marketTablePage + 1) + ' از ' + faNum(pageCount) + '</span>' +
    '<button type="button" class="btn-soft market-page-button" data-market-page="' + nextPage + '"' + (marketTablePage >= pageCount - 1 ? ' disabled' : '') + '>بعدی</button>' +
    '</div>';
}
function renderDebtMarketTable() {
  const body = document.getElementById("debtMarketTable");
  if (!body) return;
  const search = document.getElementById("debtMarketSearch");
  const sortSelect = document.getElementById("debtMarketSort");
  const query = normalizedKey(search && search.value || "");
  const sort = marketSortColumn || (sortSelect && sortSelect.value) || "symbol";
  const marketRows = marketRowsForDisplay();
  calculateRelativeMarketScores(marketRows, debtMarketCategoryFilter);
  drawDebtMarketCharts(marketRows);
  const scoreScope = document.getElementById("debtMarketScoreScope");
  if (scoreScope) scoreScope.textContent = debtMarketCategoryFilter === "all" ? "کل اوراق" : debtMarketCategoryName(debtMarketCategoryFilter);

  const counts = { all: marketRows.length, arad: 0, akhza: 0, sukuk: 0, mosharekat: 0, gam: 0, other: 0 };
  marketRows.forEach(row => counts[debtMarketCategory(row)]++);
  document.querySelectorAll("[data-category-count]").forEach(element => {
    const key = element.dataset.categoryCount;
    if (counts[key] != null) element.textContent = faNum(counts[key]);
  });
  let rows = marketRows.filter(row => {
    const symbol = apiField(row, ["symbol", "lVal18AFC", "lva"]);
    const name = apiField(row, ["name", "lVal30", "lvc"]);
    const category = debtMarketCategory(row);
    const searchMatches = !query || [symbol, marketSymbolAndBoard(row).symbol, name, debtMarketCategoryName(category)].some(value => normalizedKey(value).includes(query));
    return (debtMarketCategoryFilter === "all" || category === debtMarketCategoryFilter) && searchMatches;
  });
  sortMarketRows(rows, sort, marketSortDirection);
  debtMarketDisplayedRows=rows;
  const pageCount = Math.max(1, Math.ceil(rows.length / MARKET_TABLE_PAGE_SIZE));
  marketTablePage = Math.min(marketTablePage, pageCount - 1);
  const pageStart = marketTablePage * MARKET_TABLE_PAGE_SIZE;
  const pageRows = rows.slice(pageStart, pageStart + MARKET_TABLE_PAGE_SIZE);
  renderDebtMarketPagination(rows.length, pageCount, pageStart);

  body.innerHTML = pageRows.map(row => {
    const {symbol,board} = marketSymbolAndBoard(row);
    const category = debtMarketCategory(row);
    const source = String(apiField(row, ["priceSource", "price_source"]) || "");
    const detailKey = marketDetailsKey(row);
    const change = marketNumeric(row, ["priceChangePercent", "percent"]);
    const date = apiField(row, ["tradeDate", "dEven"]);
    const time = apiField(row, ["tradeTime", "hEvenShow", "hEven"]);
    const hasTradeStamp = Boolean(date || time);
    const changeClass = change == null ? "market-change-flat" : change > 0 ? "market-change-up" : change < 0 ? "market-change-down" : "market-change-flat";
    const changeText = change == null || (change === 0 && source !== "marketwatch" && !hasTradeStamp) ? "—" : (change > 0 ? "+" : "") + change.toLocaleString("fa-IR", { maximumFractionDigits: 2 }) + "٪";
    const sourceLabel = source === "marketwatch" ? "زنده" : source === "ifb" ? "فرابورس" : source === "ifbCatalog" ? "فهرست فرابورس" : "";
    const sourceClass = source === "marketwatch" ? "market-source-live" : "market-source-recorded";
    const tradeDateText = formatMarketDate(date);
    const tradeTimeText = time && formatMarketTime(time) !== "—" ? formatMarketTime(time) : "";
    const tradeStamp = [tradeDateText, tradeTimeText].filter(Boolean).join(" • ") || "—";
    const ytm = marketYtm(row);
    const score = marketScore(row);
    const ytmInfo = ifbMarketInfo(row);
    const maturity = formatMarketDate(ytmInfo && ytmInfo.maturityDate) || "—";
    const ytmTitle = ytmInfo && ytmInfo.ytmDate ? ' title="گزارش YTM فرابورس • ' + escapeHtml(formatMarketDate(ytmInfo.ytmDate)) + '"' : "";
    return '<tr>' +
      '<td class="symbol-cell"><div class="market-symbol-wrap"><b>' + escapeHtml(symbol) + '</b></div></td>' +
      '<td>' + (detailKey ? '<button type="button" class="market-detail-button" data-market-details="' + escapeHtml(detailKey) + '">جزئیات</button>' : '—') + '</td>' +
      '<td><span class="market-board-badge">' + escapeHtml(board) + '</span></td>' +
      '<td><span class="market-type-badge">' + escapeHtml(debtMarketCategoryName(category)) + '</span></td>' +
      '<td class="market-last-price">' + formatMarketNumber(apiField(row, ["last", "pDrCotVal"])) + (sourceLabel ? '<small class="market-price-source ' + sourceClass + '">' + sourceLabel + '</small>' : '') + '</td>' +
      '<td>' + formatMarketNumber(apiField(row, ["close", "pClosing"])) + '</td>' +
      '<td class="' + changeClass + '">' + changeText + '</td>' +
      '<td>' + formatMarketNumber(apiField(row, ["volume", "qTotTran5J"])) + '</td>' +
      '<td class="market-trade-time" title="' + escapeHtml(tradeStamp) + '">' + (tradeDateText || tradeTimeText ? '<span>' + escapeHtml(tradeDateText || "—") + '</span>' + (tradeTimeText ? '<span>' + escapeHtml(tradeTimeText) + '</span>' : '') : '—') + '</td>' +
      '<td class="market-maturity">' + escapeHtml(maturity) + '</td>' +
      '<td class="market-metric-empty market-ytm-value"' + ytmTitle + '>' + (ytm == null ? "—" : formatMarketNumber(ytm, 1) + "٪") + '</td>' +
      '<td class="market-metric-empty market-score-value">' + (score == null ? "—" : formatMarketNumber(score)) + '</td>' +

      '</tr>';
  }).join("") || '<tr><td colspan="12" class="empty-state">' + (marketRows.length ? "نمادی با این جست‌وجو پیدا نشد." : marketArchiveViewData ? "برای این تاریخ ثبت کامل بازار موجود نیست." : debtMarketRows.length || ifbMarketRows.length ? "امروز معامله‌ای برای نمایش ثبت نشده است." : "فهرست بازار پس از روشن شدن سرویس نمایش داده می‌شود.") + '</td></tr>';
  const count = document.getElementById("debtMarketCount");
  if (count) count.textContent = faNum(rows.length) + " از " + faNum(marketRows.length) + " نماد";
  if(marketExportButton){const categoryLabel=debtMarketCategoryFilter==="all"?"همهٔ اوراق":debtMarketCategoryName(debtMarketCategoryFilter);marketExportButton.textContent="خروجی اکسل · "+categoryLabel;marketExportButton.title="دریافت خروجی اکسل از نمادهای نمایش‌داده‌شده در دستهٔ "+categoryLabel;}
  updateMarketSortHeaders();
  updateDebtMarketSummary();
}
async function exportDebtMarketExcel(){
  try { await ensureXlsxLoaded(); } catch (error) { alert("کتابخانهٔ اکسل بارگذاری نشد. اتصال اینترنت را بررسی و دوباره تلاش کنید."); return; }
  if(typeof XLSX==="undefined"){alert("کتابخانهٔ اکسل بارگذاری نشده است.");return;}
  if(!debtMarketDisplayedRows.length){alert("در این دسته نمادی برای خروجی وجود ندارد.");return;}
  const headers=["نماد","تابلو","دسته اوراق","آخرین قیمت (ریال)","قیمت پایانی (ریال)","تغییر روز (درصد)","حجم معامله","تاریخ معامله","زمان معامله","سررسید","YTM (درصد)","امتیاز"];
  const records=debtMarketDisplayedRows.map(row=>{
    const {symbol,board}=marketSymbolAndBoard(row),info=ifbMarketInfo(row);
    return [symbol,board,debtMarketCategoryName(debtMarketCategory(row)),marketNumeric(row,["last","pDrCotVal"]),marketNumeric(row,["close","pClosing"]),marketNumeric(row,["priceChangePercent","percent"]),marketNumeric(row,["volume","qTotTran5J","vol"]),formatMarketDate(apiField(row,["tradeDate","dEven"]))||"—",formatMarketTime(apiField(row,["tradeTime","hEvenShow","hEven"])),formatMarketDate(apiField(row,["maturityDate","maturity_date","mat"])||(info&&info.maturityDate))||"—",marketYtm(row),marketScore(row)];
  });
  const sheet=XLSX.utils.aoa_to_sheet([headers,...records]);sheet["!cols"]=[{wch:18},{wch:9},{wch:18},{wch:20},{wch:20},{wch:16},{wch:18},{wch:15},{wch:13},{wch:15},{wch:14},{wch:12}];
  const workbook=XLSX.utils.book_new();XLSX.utils.book_append_sheet(workbook,sheet,"نمادهای بازار");
  const categoryNames={all:"all",arad:"arad",akhza:"akhza",sukuk:"sukuk",mosharekat:"mosharekat",gam:"gam",other:"other"};
  const exportDate=marketArchiveViewData?formatJalali(marketArchiveViewData.date):jalToday();
  XLSX.writeFile(workbook,"Fintelmp-"+(categoryNames[debtMarketCategoryFilter]||"market")+"-"+exportDate.replace(/\//g,"-")+".xlsx");
}
function renderDebtMarketDetails(row, info, loading, holdersState, historical=false) {
  const symbol = marketSymbolAndBoard(row).symbol;
  const name = String(apiField(row, ["name", "lVal30"]) || "نام در سرویس ثبت نشده");
  const isLive = apiField(row, ["priceSource", "price_source"]) === "marketwatch";
  const sourceLabel = historical ? "تصویر تاریخی · "+formatJalali(marketArchiveViewData.date) : isLive ? "قیمت زنده بازار" : "آخرین قیمت ثبت‌شده";
  const sourceClass = !historical && isLive ? "market-detail-source-live" : "market-detail-source-recorded";
  const dateTime = [formatMarketDate(apiField(row, ["tradeDate", "dEven"])), formatMarketTime(apiField(row, ["tradeTime", "hEvenShow", "hEven"]))]
    .filter(value => value && value !== "—").join(" • ") || "—";
  const change = marketNumeric(row, ["priceChangePercent", "percent"]);
  const rawTradeValue = marketNumeric(row, ["tradeValue", "value"]);
  const value = marketNumeric(row, ["value_m_toman", "tradeValueM"]) ?? (rawTradeValue == null ? null : rawTradeValue / 10000000);
  const ytm = apiNumber(info.ytm) ?? marketYtm(row);
  const score = marketScore(row);
  const detailRows = [
    ["دسته اوراق", debtMarketCategoryName(debtMarketCategory(row))],
    ["آخرین معامله", formatMarketNumber(apiField(row, ["last", "pDrCotVal"])) + " ریال"],
    ["قیمت پایانی", formatMarketNumber(apiField(row, ["close", "pClosing"])) + " ریال"],
    ["تاریخ و زمان معامله", dateTime],
    ["تغییر روز", change == null ? "—" : formatMarketNumber(change, 2) + "٪"],
    ["حجم", formatMarketNumber(apiField(row, ["volume", "qTotTran5J"]))],
    ["ارزش معامله", formatMarketNumber(value, 1) + " میلیون تومان"],
    ["YTM فرابورس", ytm == null ? "—" : formatMarketNumber(ytm, 1) + "٪"],
    ["امتیاز", score == null ? "—" : formatMarketNumber(score)],
    ["تاریخ گزارش YTM", formatMarketDate(info.ytmDate) || "—"],
    ["تاریخ سررسید", formatMarketDate(info.maturityDate) || "—"],
    ["ناشر", info.issuer || "—"],
    ["بازارگردان", info.marketMaker || "—"],
    ["نرخ سود اسمی", info.couponRate == null ? "—" : formatMarketNumber(info.couponRate) + "٪"],
    ["ارزش اسمی هر ورقه", info.faceValue == null ? "—" : formatMarketNumber(info.faceValue, 2) + " ریال"]
  ];
  const payments = Array.isArray(info.couponPayments) ? info.couponPayments : [];
  const couponMarkup = payments.length
    ? '<div class="market-detail-table-wrap"><table><thead><tr><th>تاریخ پرداخت</th><th>مبلغ سود هر ورقه (ریال)</th></tr></thead><tbody>' +
      payments.map(payment => '<tr><td>' + escapeHtml(formatMarketDate(payment.date) || "—") + '</td><td>' + escapeHtml(formatMarketNumber(payment.amount, 2)) + '</td></tr>').join("") +
      '</tbody></table></div>'
    : '<p class="market-table-empty">' + (historical ? "جدول پرداخت‌های کوپن در تصویر روزانهٔ این تاریخ ذخیره نشده است." : loading ? "در حال دریافت جدول رسمی پرداخت‌ها از فرابورس…" : "جدول تاریخ و مبلغ کوپن برای این نماد در پاسخ فرابورس موجود نیست.") + '</p>';
  const holders = holdersState && Array.isArray(holdersState.data) ? holdersState.data : [];
  const holderMarkup = holders.length
    ? '<div class="market-detail-table-wrap"><table><thead><tr><th>سهامدار ثبت‌شده</th><th>تعداد اوراق</th><th>درصد</th></tr></thead><tbody>' +
      holders.map(holder => '<tr><td class="market-shareholder-name">' + escapeHtml(holder.name || "—") + '</td><td>' + escapeHtml(formatMarketNumber(holder.shares)) + '</td><td>' + escapeHtml(formatMarketNumber(holder.percent, 3)) + '٪</td></tr>').join("") +
      '</tbody></table></div>'
    : '<p class="market-table-empty">' + (historical ? "فهرست سهامداران در تصویر روزانهٔ این تاریخ ذخیره نشده است." : holdersState && holdersState.loading ? "در حال دریافت سهامداران از TSETMC…" : holdersState && holdersState.error ? "دریافت فهرست سهامداران از TSETMC انجام نشد." : "فهرست سهامداران این نماد در پاسخ TSETMC موجود نیست.") + '</p>';
  const link = info.ifbUrl
    ? '<a class="market-ifb-link" href="' + escapeHtml(info.ifbUrl) + '" target="_blank" rel="noopener noreferrer">مشاهده صفحه‌ی نماد در فرابورس ↗</a>'
    : "";
  const modalBody = document.getElementById("modalBody");
  modalBody.innerHTML =
    '<div class="market-detail">' +
      '<header class="market-detail-hero">' +
        '<div class="market-detail-title"><span class="market-detail-kicker">نمای کامل نماد</span><h2>' + escapeHtml(symbol) + '</h2><p>' + escapeHtml(name) + '</p></div>' +
        '<span class="market-detail-source ' + sourceClass + '"><i aria-hidden="true"></i>' + sourceLabel + '</span>' +
      '</header>' +
      '<div class="market-detail-grid">' + detailRows.map(item => '<div class="market-detail-item"><small>' + escapeHtml(item[0]) + '</small><b>' + escapeHtml(item[1]) + '</b></div>').join("") + '</div>' +
      '<div class="market-detail-sections">' +
        '<section class="market-detail-section"><div class="market-detail-section-head"><div><b>تاریخ و مبلغ کوپن‌ها</b><small>دادهٔ جدول رسمی فرابورس • مبلغ برای هر ورقه</small></div><span class="market-detail-count">' + escapeHtml(faNum(payments.length) + " پرداخت") + '</span></div>' + couponMarkup + '</section>' +
        '<section class="market-detail-section"><div class="market-detail-section-head"><div><b>سهامداران اوراق</b><small>منبع: TSETMC</small></div><span class="market-detail-count">' + escapeHtml(faNum(holders.length) + " سهامدار") + '</span></div>' + holderMarkup + '</section>' +
      '</div>' +
      (link ? '<div class="market-ifb-actions">' + link + '</div>' : "") +
    '</div>';
}
async function openDebtMarketDetails(insCode) {
  const historical=Boolean(marketArchiveViewData),captures=historical&&Array.isArray(marketArchiveViewData.captures)?marketArchiveViewData.captures:[],latest=captures[captures.length-1];
  const sourceRows=historical?(latest&&Array.isArray(latest.rows)?latest.rows:[]):debtMarketRows;
  const row = sourceRows.find(item => marketRowMatchesDetailsKey(item, insCode));
  if (!row) return;
  const symbol = marketSymbolAndBoard(row).symbol;
  const rowInsCode=String(apiField(row,["insCode","inscode"])||"");
  const requestId = ++ifbDetailRequest;
  const marketInfo = ifbMarketInfo(row) || {};
  const modal = document.getElementById("modal");
  let currentInfo = { ...marketInfo };
  const holdersState = { loading: !historical, data: [], error: false };
  const update = loading => {
    if (requestId !== ifbDetailRequest || !modal.classList.contains("open")) return;
    renderDebtMarketDetails(row, currentInfo, loading, holdersState, historical);
  };
  modal.classList.add("open", "market-detail-open");
  modal.setAttribute("aria-hidden", "false");
  update(!historical);
  if(historical)return;
  const infoTask = (async () => {
    try {
      const response = await fetch("/api/instrument/details?insCode=" + encodeURIComponent(rowInsCode), { cache: "no-store" });
      const detail = await response.json();
      if (response.ok && detail && detail.success) currentInfo = { ...marketInfo, ...detail };
    } catch (error) {
      // The live market information remains visible if IFB is temporarily unavailable.
    }
    update(false);
  })();
  const holdersTask = (async () => {
    try {
      const response = await fetch("/api/tsetmc/shareholders?insCode=" + encodeURIComponent(rowInsCode), { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok || !payload || payload.success !== true) throw new Error("TSETMC response failed");
      holdersState.data = Array.isArray(payload.data) ? payload.data : [];
    } catch (error) {
      holdersState.error = true;
    }
    holdersState.loading = false;
    update(!currentInfo.couponPayments);
  })();
  await Promise.all([infoTask, holdersTask]);
}
function dailyProfitHeaderKey(value){
  const header=faToEn(String(value==null?"":value)).toLowerCase().replace(/ي/g,"ی").replace(/ك/g,"ک").replace(/[\s_\-().:]/g,"");
  if(header==="isin"||header.includes("isin")||header==="شناسهبینالمللی")return "isin";
  if(["symbol","symbolname","bondname","instrumentname","نماد","نامنماد","ناماوراق","نامورقه"].includes(header))return "symbol";
  if(header==="date"||header.includes("date")||header.includes("تاریخ"))return "date";
  if(header==="profit"||header==="dailyprofit"||header.includes("dailyprofit")||header.includes("سودروزانه"))return "profit";
  return "";
}
function normalizeDailyProfitIsin(value){
  const isin=faToEn(String(value==null?"":value)).trim().replace(/\s+/g,"").toUpperCase();
  const match=(window.bondDatabaseItems||[]).find(item=>[item.isin,...(item.isins||[])].some(code=>String(code||'').trim().toUpperCase()===isin));
  return match&&match.isin?String(match.isin).trim().toUpperCase():isin;
}
function parseDailyProfitDate(value){
  const date=normDate(value);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date))return "";
  const parts=date.split("-").map(Number),check=new Date(Date.UTC(parts[0],parts[1]-1,parts[2]));
  return check.getUTCFullYear()===parts[0]&&check.getUTCMonth()===parts[1]-1&&check.getUTCDate()===parts[2]?date:"";
}
function reportDailyProfitImport(message,isError){
  const report=document.getElementById("dailyProfitImportReport");
  if(!report)return;
  report.textContent=message;
  report.hidden=false;
  report.classList.toggle("is-error",Boolean(isError));
}
function renderDailyProfitTable(){
  const body=document.getElementById("dailyProfitTable");
  if(!body)return;
  const query=normalizedKey((document.getElementById("dailyProfitSearch")||{}).value||"");
  let selectedIsin=normalizeDailyProfitIsin(dailyProfitSelectedIsin);
  let selectedRecord=selectedIsin?dailyProfitRecords.find(record=>normalizeDailyProfitIsin(record.isin)===selectedIsin):null;
  if(selectedIsin&&!selectedRecord){dailyProfitSelectedIsin="";selectedIsin="";}
  const count=document.getElementById("dailyProfitCount");
  const symbolsCount=document.getElementById("dailyProfitSymbols");

  const filterState=document.getElementById("dailyProfitFilterState");
  const tableHead=document.getElementById("dailyProfitHeadRow");

  const historyTitle=document.getElementById("dailyProfitHistoryTitle");
  const historyCard=document.querySelector(".daily-profit-history-card");
  const importCard=document.querySelector(".daily-profit-import-card");
  const pageHeading=document.querySelector(".daily-profit-heading");

  if(count)count.textContent=faNum(dailyProfitRecords.length);
  if(symbolsCount)symbolsCount.textContent=faNum(new Set(dailyProfitRecords.map(record=>normalizeDailyProfitIsin(record.isin))).size);

  if(filterState){
    filterState.hidden=!selectedRecord;
    filterState.innerHTML=selectedRecord?'<span>جدول سود روزانهٔ نماد <b>'+escapeHtml(selectedRecord.symbol||"—")+'</b></span><button type="button" onclick="clearDailyProfitSymbolFilter()">بازگشت به فهرست نمادها</button>':"";
  }
  if(historyTitle)historyTitle.textContent=selectedRecord?"جدول سود روزانهٔ "+(selectedRecord.symbol||"نماد"):"نمادهای بارگذاری‌شده";
  const detailView=Boolean(selectedRecord);
  if(historyCard)historyCard.classList.toggle("is-detail-view",detailView);
  if(importCard)importCard.classList.toggle("is-hidden",detailView);
  if(pageHeading)pageHeading.classList.toggle("is-detail-view",detailView);
  const profitText=value=>{
    if(value==null||value==="")return "—";
    const profit=Number(value);
    return Number.isFinite(profit)?profit.toLocaleString("fa-IR",{maximumFractionDigits:4}):"—";
  };
  if(selectedIsin){
    if(tableHead)tableHead.innerHTML="<th>تاریخ</th><th>سود روزانه (ریال)</th><th>عملیات</th>";
    const rows=dailyProfitRecords.map((record,index)=>({record,index})).filter(item=>{
      if(normalizeDailyProfitIsin(item.record.isin)!==selectedIsin)return false;
      const values=[item.record.isin,canonicalBondSymbol(item.record),item.record.date];
      return !query||values.some(value=>normalizedKey(value||"").includes(query));
    }).sort((a,b)=>String(b.record.date||"").localeCompare(String(a.record.date||"")));
    body.innerHTML=rows.map(item=>{
      const record=item.record;
      return '<tr><td>'+escapeHtml(record.date?formatJalali(record.date):"—")+'</td><td class="daily-profit-value">'+profitText(record.profit)+'</td><td><button type="button" class="daily-profit-delete" onclick="removeDailyProfitRecord('+item.index+')" aria-label="حذف رکورد سود روزانه">حذف</button></td></tr>';
    }).join("")||'<tr><td colspan="3" class="daily-profit-empty">رکوردی برای این نماد پیدا نشد.</td></tr>';
    return;
  }
  if(tableHead)tableHead.innerHTML="<th>ISIN</th><th>نام نماد</th><th>آخرین تاریخ ثبت</th><th>سود روز جاری (ریال)</th><th>عملیات</th>";
  const todayIso=parseDailyProfitDate(jalToday());
  const symbolMap=new Map();
  dailyProfitRecords.forEach(record=>{
    const isin=normalizeDailyProfitIsin(record.isin);
    if(!isin)return;
    let item=symbolMap.get(isin);
    if(!item){item={isin:isin,symbol:canonicalBondSymbol(record)||"—",latestRecord:record,todayRecord:null};symbolMap.set(isin,item);}
    if(String(record.date||"")>=String(item.latestRecord.date||"")){item.latestRecord=record;item.symbol=canonicalBondSymbol(record)||item.symbol;}
    if(String(record.date||"")===todayIso)item.todayRecord=record;
  });


  const items=Array.from(symbolMap.values()).filter(item=>{

    const values=[item.isin,item.symbol];
    return !query||values.some(value=>normalizedKey(value||"").includes(query));
  }).sort((a,b)=>String(a.symbol||"").localeCompare(String(b.symbol||""),"fa"));
  body.innerHTML=items.map(item=>{



    return '<tr><td class="daily-profit-is-in" dir="ltr">'+escapeHtml(item.isin)+'</td><td><button type="button" class="daily-profit-symbol-button" data-daily-profit-symbol="'+escapeHtml(item.isin)+'" aria-label="نمایش جدول سود روزانه '+escapeHtml(item.symbol)+'">'+escapeHtml(item.symbol)+'</button></td><td>'+escapeHtml(item.latestRecord.date?formatJalali(item.latestRecord.date):"—")+'</td><td class="daily-profit-value">'+profitText(item.todayRecord?item.todayRecord.profit:null)+'</td><td><button type="button" class="daily-profit-symbol-delete" data-delete-daily-profit-symbol="'+escapeHtml(item.isin)+'" aria-label="حذف همهٔ سوابق نماد '+escapeHtml(item.symbol)+'" title="حذف کامل نماد">حذف نماد</button></td></tr>';
  }).join("")||(dailyProfitRecords.length?'<tr><td colspan="5" class="daily-profit-empty">نمادی با این جست‌وجو پیدا نشد.</td></tr>':'<tr><td colspan="5" class="daily-profit-empty">هنوز نمادی بارگذاری نشده است.</td></tr>');
}
function selectDailyProfitSymbol(isin){
  dailyProfitSelectedIsin=normalizeDailyProfitIsin(isin);
  const search=document.getElementById("dailyProfitSearch");
  if(search)search.value="";
  renderDailyProfitTable();
  const filterState=document.getElementById("dailyProfitFilterState");
  if(filterState&&!filterState.hidden)filterState.scrollIntoView({behavior:"smooth",block:"nearest"});
}
function clearDailyProfitSymbolFilter(){
  dailyProfitSelectedIsin="";
  renderDailyProfitTable();
}
function removeDailyProfitRecord(index){
  index=Number(index);
  if(!Number.isInteger(index)||index<0||index>=dailyProfitRecords.length)return;
  const next=dailyProfitRecords.slice();
  next.splice(index,1);
  try{localStorage.setItem("fintelmp_daily_profit_v1",JSON.stringify(next));}
  catch(error){reportDailyProfitImport("ذخیرهٔ تغییر در مرورگر انجام نشد.",true);return;}
  dailyProfitRecords=next;
  renderDailyProfitTable();
}
function removeDailyProfitSymbol(isin){
  const normalizedIsin=normalizeDailyProfitIsin(isin);
  if(!normalizedIsin)return;
  const record=dailyProfitRecords.find(item=>normalizeDailyProfitIsin(item.isin)===normalizedIsin);
  if(!record)return;
  const symbol=record.symbol||normalizedIsin;
  const removedCount=dailyProfitRecords.filter(item=>normalizeDailyProfitIsin(item.isin)===normalizedIsin).length;
  const confirmation="تمام "+faNum(removedCount)+" سابقهٔ سود روزانهٔ نماد "+symbol+" به‌طور کامل از حافظهٔ این مرورگر حذف شود؟ این کار برگشت‌پذیر نیست.";
  if(!window.confirm(confirmation))return;
  const next=dailyProfitRecords.filter(item=>normalizeDailyProfitIsin(item.isin)!==normalizedIsin);
  let remainingArchived=[];
  try{
    const savedArchives=JSON.parse(localStorage.getItem("fintelmp_daily_profit_archived_v1")||"[]");
    if(Array.isArray(savedArchives))remainingArchived=savedArchives.filter(value=>normalizeDailyProfitIsin(value)!==normalizedIsin);
  }catch(error){}
  try{
    if(remainingArchived.length)localStorage.setItem("fintelmp_daily_profit_archived_v1",JSON.stringify(remainingArchived));
    else localStorage.removeItem("fintelmp_daily_profit_archived_v1");
    localStorage.setItem("fintelmp_daily_profit_v1",JSON.stringify(next));
  }catch(error){reportDailyProfitImport("ذخیرهٔ تغییر در مرورگر انجام نشد.",true);return;}
  dailyProfitRecords=next;
  if(normalizeDailyProfitIsin(dailyProfitSelectedIsin)===normalizedIsin)dailyProfitSelectedIsin="";
  renderDailyProfitTable();
  reportDailyProfitImport("تمام سوابق نماد "+symbol+" از حافظهٔ مرورگر حذف شد.",false);
}
async function downloadDailyProfitTemplate(){
  try { await ensureXlsxLoaded(); } catch (error) { reportDailyProfitImport("بارگذاری ابزار اکسل انجام نشد. اتصال اینترنت را بررسی و دوباره تلاش کنید.", true); return; }
  if(typeof XLSX==="undefined"){reportDailyProfitImport("کتابخانهٔ اکسل بارگذاری نشده است.",true);return;}
  const sheet=XLSX.utils.aoa_to_sheet([["ISIN","نام نماد","تاریخ","سود روزانه"]]);
  sheet["!cols"]=[{wch:22},{wch:22},{wch:16},{wch:18}];
  const workbook=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook,sheet,"سود روزانه");
  XLSX.writeFile(workbook,"Fintelmp-daily-profit-template.xlsx");
}
async function uploadDailyProfitExcel(input){
  const file=input&&input.files&&input.files[0];
  if(!file)return;
  const fileName=document.getElementById("dailyProfitFileName");
  if(fileName)fileName.textContent=file.name;
  try { await ensureXlsxLoaded(); } catch (error) { reportDailyProfitImport("بارگذاری ابزار اکسل انجام نشد. اتصال اینترنت را بررسی و دوباره تلاش کنید.", true); input.value=""; return; }
  if(typeof XLSX==="undefined"){reportDailyProfitImport("کتابخانهٔ اکسل بارگذاری نشده است. اتصال اینترنت را بررسی کنید.",true);input.value="";return;}
  const reader=new FileReader();
  reader.onload=function(event){
    try{
      const workbook=XLSX.read(event.target.result,{type:"array"});
      const sheetName=workbook.SheetNames[0];
      if(!sheetName)throw new Error("برگه‌ای در فایل پیدا نشد.");
      const data=XLSX.utils.sheet_to_json(workbook.Sheets[sheetName],{header:1,defval:"",raw:true});
      let headerIndex=-1,columns={};
      for(let rowIndex=0;rowIndex<Math.min(data.length,10);rowIndex++){
        const candidate={};
        (data[rowIndex]||[]).forEach((cell,columnIndex)=>{const key=dailyProfitHeaderKey(cell);if(key&&candidate[key]===undefined)candidate[key]=columnIndex;});
        if(["isin","symbol","date","profit"].every(key=>candidate[key]!==undefined)){headerIndex=rowIndex;columns=candidate;break;}
      }
      if(headerIndex<0){reportDailyProfitImport("ستون‌های لازم پیدا نشد. فایل باید شامل ISIN، نام نماد، تاریخ و سود روزانه باشد.",true);return;}
      const next=dailyProfitRecords.slice(),indexByKey=new Map(next.map((record,index)=>[normalizeDailyProfitIsin(record.isin)+"|"+record.date,index]));
      let added=0,updated=0,invalid=0;
      for(let rowIndex=headerIndex+1;rowIndex<data.length;rowIndex++){
        const row=data[rowIndex]||[];
        if(row.every(value=>String(value==null?"":value).trim()===""))continue;
        const isin=String(row[columns.isin]==null?"":row[columns.isin]).trim();
        const symbol=String(row[columns.symbol]==null?"":row[columns.symbol]).trim();
        const date=parseDailyProfitDate(row[columns.date]);
        const rawProfit=faToEn(String(row[columns.profit]==null?"":row[columns.profit])).replace(/[٬،,]/g,"").replace(/\s/g,"");
        const profit=rawProfit===""?NaN:Number(rawProfit);
        if(!isin||!symbol||!date||!Number.isFinite(profit)){invalid++;continue;}
        const normalizedIsin=normalizeDailyProfitIsin(isin),key=normalizedIsin+"|"+date,existing=indexByKey.get(key);
        const record={isin:normalizedIsin,symbol:symbol,date:date,profit:profit,updatedAt:jalToday()};
        if(existing!==undefined){next[existing]=record;updated++;}
        else{indexByKey.set(key,next.length);next.push(record);added++;}
      }
      if(added+updated===0){reportDailyProfitImport("رکورد معتبری برای ثبت پیدا نشد. ردیف‌های نامعتبر: "+faNum(invalid),true);return;}
      try{localStorage.setItem("fintelmp_daily_profit_v1",JSON.stringify(next));}
      catch(error){reportDailyProfitImport("ذخیرهٔ اطلاعات در مرورگر انجام نشد. فضای ذخیره‌سازی مرورگر را بررسی کنید.",true);return;}
      dailyProfitRecords=next;
      dailyProfitSelectedIsin="";
      const dailyProfitSearch=document.getElementById("dailyProfitSearch");if(dailyProfitSearch)dailyProfitSearch.value="";
      renderDailyProfitTable();
      reportDailyProfitImport("بارگذاری تجمعی انجام شد؛ سوابق قبلی حفظ شدند. رکورد جدید: "+faNum(added)+"، به‌روزرسانی‌شده: "+faNum(updated)+"، نامعتبر: "+faNum(invalid),false);
    }catch(error){reportDailyProfitImport("خواندن فایل اکسل انجام نشد: "+(error&&error.message?error.message:"ساختار فایل نامعتبر است."),true);}
  };
  reader.onerror=function(){reportDailyProfitImport("خواندن فایل اکسل انجام نشد.",true);};
  reader.readAsArrayBuffer(file);
  input.value="";
}
const dailyProfitTableBody=document.getElementById("dailyProfitTable");
if(dailyProfitTableBody)dailyProfitTableBody.addEventListener("click",event=>{const deleteButton=event.target.closest("[data-delete-daily-profit-symbol]");if(deleteButton){removeDailyProfitSymbol(deleteButton.dataset.deleteDailyProfitSymbol);return;}const button=event.target.closest("[data-daily-profit-symbol]");if(button)selectDailyProfitSymbol(button.dataset.dailyProfitSymbol);});
window.addEventListener('bond-database-updated',()=>{invalidateMarketViewCaches();renderBondDropIfOpen();renderBondInfo();renderTable();renderDebtMarketTable();renderDailyProfitTable();});
loadAuthSettings();initBondSelect();renderBondInfo();renderTable();renderDebtMarketTable();renderDailyProfitTable();
loadMarketHistoryDays();
setMarketStatus("idle","قیمت‌های اولیه نمونه هستند");
refreshLivePrices(false);
loadIfbMarketData();
setInterval(()=>{const autoRefresh=document.getElementById("marketAutoRefresh");if(!document.hidden&&(!autoRefresh||autoRefresh.checked))refreshLivePrices(false);},LIVE_REFRESH_MS);
setInterval(()=>{if(!document.hidden)loadIfbMarketData();},24*60*60*1000);
