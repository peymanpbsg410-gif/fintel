(()=>{
const host=document.getElementById("ytmAdvancedCalculator");
if(!host)return;
const root=host.attachShadow({mode:"open"});
root.innerHTML="<style>\n:host{font-family:Vazirmatn,Tahoma,sans-serif;color:#182b33;background:#f4f7f6;font-size:14px}*{box-sizing:border-box}body{margin:0}button,input,select{font:inherit}.shell{max-width:1180px;margin:auto;padding:34px 24px 60px}.top{display:flex;align-items:center;justify-content:space-between;margin-bottom:40px}.brand{display:flex;gap:11px;align-items:center;font-weight:800;font-size:17px}.mark{display:grid;place-items:center;background:#087f6b;color:white;border-radius:11px;width:40px;height:40px;font-size:22px}.badge{background:#e3f3ee;color:#087f6b;border-radius:100px;padding:8px 14px;font-size:12px;font-weight:700}.intro{margin-bottom:28px}.eyebrow{color:#07816b;font-weight:700;font-size:12px}.intro h1{font-size:30px;margin:8px 0 7px;letter-spacing:-1px}.intro p{color:#72818a;margin:0;line-height:2}.layout{display:grid;grid-template-columns:1.2fr .8fr;gap:22px;align-items:start}.card{background:white;border:1px solid #e6eeeb;border-radius:18px;box-shadow:0 8px 30px #183f3010}.form-card{padding:25px}.section-title{font-size:16px;font-weight:800;margin:0 0 5px}.section-desc{color:#91a0a4;font-size:12px;margin:0 0 22px}.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}.field label{display:block;font-weight:700;font-size:12px;margin-bottom:8px}.field input,.field select{width:100%;height:48px;border:1px solid #dce7e3;border-radius:9px;background:#fff;color:#24383d;padding:0 12px;outline:none}.field input:focus,.field select:focus{border-color:#07816b;box-shadow:0 0 0 3px #07816b17}.field small{display:block;color:#98a6a8;font-size:11px;margin-top:6px}.ltr{direction:ltr;text-align:right}.divider{border:0;border-top:1px solid #edf2f0;margin:24px 0}.button{width:100%;border:0;border-radius:10px;background:#087f6b;color:white;font-weight:800;height:51px;cursor:pointer;margin-top:23px}.button:hover{background:#066b5a}.error{display:none;color:#b33d3d;background:#fff1f0;padding:12px;border-radius:9px;margin-top:15px;line-height:1.8}.result{overflow:hidden}.result-head{background:#103f39;color:white;padding:24px}.result-head .caption{color:#a9cbc2;font-size:12px}.yield{font-size:40px;font-weight:800;direction:ltr;text-align:right;margin:12px 0 2px}.result-head p{color:#b0ccc5;font-size:12px;margin:0}.result-body{padding:8px 23px 20px}.row{display:flex;justify-content:space-between;gap:15px;padding:15px 0;border-bottom:1px solid #edf2f0;color:#71827f;font-size:12px}.row strong{color:#243d39;font-size:13px;direction:ltr;text-align:left}.note{padding:16px;background:#f2f8f5;border-radius:10px;color:#698078;font-size:11px;line-height:2;margin-top:18px}.schedule{margin-top:22px;padding:24px;overflow:auto}.schedule h2{font-size:15px;margin:0 0 7px}.schedule p{font-size:12px;color:#81918d}.schedule table{width:100%;border-collapse:collapse;white-space:nowrap;text-align:right;font-size:12px}.schedule th,.schedule td{padding:13px 10px;border-bottom:1px solid #edf2f0}.schedule th{color:#92a09d;font-weight:600}.schedule td{direction:rtl}.footer{color:#9daaa7;font-size:11px;margin-top:24px;text-align:center;line-height:2}@media(max-width:760px){.shell{padding:22px 16px}.top{margin-bottom:30px}.layout{grid-template-columns:1fr}.intro h1{font-size:24px}.form-card{padding:20px}.grid{gap:14px}.badge{font-size:10px}.schedule{padding:18px}}\ntr.selected{background:#cdf4e6;color:#004839;font-weight:bold}.scroll{max-height:440px;overflow:auto}th{position:sticky;top:0;background:#f4f7f6}.schedule th{color:#48635a}.layout>*{min-width:0}.field small,.section-desc{color:#61746e}.result-head input,.result-head select{height:41px}.result-head label{margin-top:10px}.result-head button{background:#bdf4df;color:#103f39}.yield{font-size:28px;overflow-wrap:anywhere}.schedule p{color:#546860;line-height:2}.jump{border:0;color:#066b5a;background:#e2f6ef;padding:7px 12px;border-radius:8px;cursor:pointer}.meta{display:flex;flex-wrap:wrap;gap:8px;margin-top:18px}.meta span{background:#eef5f2;color:#41675d;border:1px solid #dbe8e3;border-radius:100px;padding:6px 11px;font-size:11px;font-weight:700}.result-head .meta{margin-top:18px}.result-head .meta span{background:#1b554c;color:#c9e8df;border-color:#2d6a60}.share{margin-top:22px;padding:24px}.share-actions{display:flex;flex-wrap:wrap;gap:9px;margin-top:16px}.share-actions .jump{font-weight:700}.share-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin-top:16px}.share-grid .field input{height:42px}.share-status{color:#41675d;font-size:12px;font-weight:700;margin-top:12px;min-height:18px}@media(max-width:760px){.share-grid{grid-template-columns:1fr}}\n:host{color:#182f2d;background:#f4f7f5}body{background:radial-gradient(circle at 8% 0%,#e4f3ed 0,transparent 32%),#f4f7f5}.shell{max-width:1240px;padding-top:26px}.top{padding:0 0 22px;border-bottom:1px solid #dfe9e5;margin-bottom:36px}.brand small{display:block;font-size:10px;font-weight:500;color:#7d908a;margin-top:3px}.mark{width:46px;height:46px;border-radius:14px;box-shadow:0 8px 18px #087f6b26}.top-actions{display:flex;align-items:center;gap:12px}.icon-button,.close-button{display:inline-flex;align-items:center;justify-content:center;gap:7px;border:1px solid #d9e7e1;background:#fff;color:#284a41;padding:10px 14px;border-radius:11px;font-weight:700;cursor:pointer}.icon-button svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linejoin:round}.intro{margin-bottom:30px}.intro h1{font-size:29px;color:#173b35}.intro p{font-size:13px}.card{border-color:#e0ebe6;box-shadow:0 12px 35px #2148370b}.form-card,.schedule{padding:26px}.section-title{color:#203c36}.field label{color:#36524a}.field input,.field select{background:#fbfdfc}.button,.jump,.icon-button{transition:background .18s,transform .18s}.button:hover,.jump:hover,.icon-button:hover{transform:translateY(-1px)}.jump{font-weight:700;margin:4px 0}.result-head{background:linear-gradient(145deg,#123f38,#17594b)}.schedule h2{color:#23443b}.scroll{border:1px solid #edf2f0;border-radius:12px;margin-top:12px}dialog{border:0;border-radius:20px;max-width:620px;width:calc(100% - 32px);padding:0;color:#18372f;box-shadow:0 25px 90px #0c332d55}dialog::backdrop{background:#0c2420a6}.settings-header{display:flex;align-items:center;justify-content:space-between;padding:24px 26px;border-bottom:1px solid #edf3ef}.settings-header h2{margin:4px 0 0;font-size:21px}.close-button{width:38px;height:38px;padding:0;font-size:24px;font-weight:400}.settings-section{padding:24px 26px;border-bottom:1px solid #edf3ef}.settings-section .section-desc{line-height:1.9;margin-bottom:12px}.settings-section:last-child{border-bottom:0}.share-grid{margin-bottom:12px}.share-status{line-height:1.8}.badge{white-space:nowrap}@media(max-width:760px){.shell{padding:20px 15px 45px}.top{margin-bottom:28px}.form-card,.schedule{padding:20px}.brand small{font-size:9px}.badge{display:none}.icon-button{padding:9px 10px}.intro h1{font-size:24px}}\n:host{display:block;direction:rtl;background:transparent;font-family:inherit}.shell{padding:26px 24px 40px}.assumption{font-size:12px;line-height:2;color:#576d65;background:#eef6f3;padding:12px;border-radius:10px}.schedule table{min-width:620px}\n:host{color:#123B36} .card{background:#f5faf7;border-color:#A9CDB8;color:#123B36}.top{border-color:#A9CDB8}.brand,.intro h1,.section-title,.schedule h2,.field label,.row strong{color:#123B36}.intro p,.section-desc,.field small,.schedule p,.row{color:#315b52}.mark,.button,#excel,#sendBale{background:#123B36!important;color:#fff!important}.button:hover{background:#245e52!important}.badge,.jump,.meta span,.assumption{background:#d7e9df;color:#123B36;border-color:#A9CDB8}.field input,.field select{background:#fff;color:#123B36;border-color:#8db9a1}.result-head{background:linear-gradient(145deg,#123B36,#286f62);color:#fff}.result-head .field label,.result-head b,.result-head .yield{color:#fff}.result-head button{background:#A9CDB8;color:#123B36}.schedule th{background:#c9dfd2;color:#123B36;opacity:1}.schedule td{color:#123B36;font-size:13px;font-weight:650;font-variant-numeric:tabular-nums}.schedule tr.selected td{background:#A9CDB8;color:#123B36}.scroll{border-color:#A9CDB8}\n:host-context(html[data-theme=\"dark\"]){color:#E4EEEA}:host-context(html[data-theme=\"dark\"]) .card,:host-context(html[data-theme=\"dark\"]) dialog{background:#123B36;color:#E4EEEA;border-color:#3E8E7E}:host-context(html[data-theme=\"dark\"]) .brand,:host-context(html[data-theme=\"dark\"]) .intro h1,:host-context(html[data-theme=\"dark\"]) .section-title,:host-context(html[data-theme=\"dark\"]) .schedule h2,:host-context(html[data-theme=\"dark\"]) .field label,:host-context(html[data-theme=\"dark\"]) .row strong{color:#E4EEEA}:host-context(html[data-theme=\"dark\"]) .intro p,:host-context(html[data-theme=\"dark\"]) .section-desc,:host-context(html[data-theme=\"dark\"]) .field small,:host-context(html[data-theme=\"dark\"]) .schedule p,:host-context(html[data-theme=\"dark\"]) .row{color:#c5ddd0}:host-context(html[data-theme=\"dark\"]) .field input,:host-context(html[data-theme=\"dark\"]) .field select{background:#0c2724;color:#F2FAF6;border-color:#3E8E7E}:host-context(html[data-theme=\"dark\"]) .badge,:host-context(html[data-theme=\"dark\"]) .jump,:host-context(html[data-theme=\"dark\"]) .meta span,:host-context(html[data-theme=\"dark\"]) .assumption{background:#245e52;color:#E4EEEA;border-color:#3E8E7E}:host-context(html[data-theme=\"dark\"]) .schedule th{background:#245e52;color:#fff}:host-context(html[data-theme=\"dark\"]) .schedule td{color:#F2FAF6}:host-context(html[data-theme=\"dark\"]) .schedule tr.selected td{background:#A9CDB8;color:#123B36}\n.lookup-mode,.symbol-lookup{margin-bottom:18px}.symbol-lookup[hidden]{display:none}.symbol-lookup small{line-height:1.8;font-size:12px;color:#315b52}:host-context(html[data-theme=\"dark\"]) .symbol-lookup small{color:#c5ddd0}</style><main class=\"shell\">\n<header class=\"top\"><div class=\"brand\"><span class=\"mark\" aria-hidden=\"true\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" width=\"25\" height=\"25\"><rect x=\"4\" y=\"2.5\" width=\"16\" height=\"19\" rx=\"3\"/><path d=\"M8 6.5h8v3H8zM8 13h.01M12 13h.01M16 13h.01M8 17h.01M12 17h.01M16 17h.01\"/></svg></span><span>محاسبه‌گر اوراق<small>بازده تا سررسید و سود روزانه</small></span></div><div class=\"top-actions\"><span class=\"badge\">تقویم شمسی</span><button type=\"button\" id=\"openSettings\" class=\"icon-button\" aria-label=\"باز کردن تنظیمات\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M12 8.7a3.3 3.3 0 1 0 0 6.6 3.3 3.3 0 0 0 0-6.6Z M19.2 13.4l1.2.9-1.2 2.1-1.5-.4a7.8 7.8 0 0 1-2.4 1.4l-.3 1.6h-2.4l-.3-1.6a7.8 7.8 0 0 1-2.4-1.4l-1.5.4-1.2-2.1 1.2-.9a7.5 7.5 0 0 1 0-2.8l-1.2-.9 1.2-2.1 1.5.4a7.8 7.8 0 0 1 2.4-1.4l.3-1.6h2.4l.3 1.6a7.8 7.8 0 0 1 2.4 1.4l1.5-.4 1.2 2.1-1.2.9a7.5 7.5 0 0 1 0 2.8Z\"/></svg><span>تنظیمات</span></button></div></header>\n<section class=\"intro\"><h1>سود روزانه و بازده تا سررسید</h1><p>ابتدا جدول‌های اوراق را بسازید. برای مشاهده سود انباشته، تاریخ خرید را وارد کنید.</p></section>\n<div class=\"layout\"><form id=\"terms\" class=\"card form-card\"><h2 class=\"section-title\">۱ · مشخصات اوراق</h2><p class=\"section-desc\">برای اوراق بدون کوپن نرخ را صفر بگذارید.</p><div class=\"field lookup-mode\"><label for=\"symbolMode\">روش ورود اطلاعات</label><select id=\"symbolMode\"><option value=\"auto\">جست‌وجوی خودکار نماد</option><option value=\"manual\">ورود دستی</option></select></div><div id=\"symbolLookup\" class=\"field symbol-lookup\"><label for=\"symbolSearch\">جست‌وجوی نماد اوراق</label><input id=\"symbolSearch\" type=\"search\" list=\"symbolOptions\" autocomplete=\"off\" placeholder=\"نام نماد را وارد کنید\"><datalist id=\"symbolOptions\"></datalist><small id=\"symbolStatus\" role=\"status\" aria-live=\"polite\">نام نماد را وارد و انتخاب کنید.</small></div><div class=\"grid\">\n<div class=\"field\"><label for=\"issue\">تاریخ انتشار</label><input id=\"issue\" class=\"ltr\" value=\"\" placeholder=\"1402/01/01\" required><small>سال / ماه / روز</small></div>\n<div class=\"field\"><label for=\"maturity\">تاریخ سررسید</label><input id=\"maturity\" class=\"ltr\" value=\"\" placeholder=\"1405/01/01\" required><small>سال / ماه / روز</small></div>\n<div class=\"field\"><label for=\"face\">ارزش اسمی (ریال)</label><input id=\"face\" class=\"ltr\" inputmode=\"decimal\" value=\"\" required></div>\n<div class=\"field\"><label for=\"rate\">نرخ سود سالانه (درصد)</label><input id=\"rate\" class=\"ltr\" inputmode=\"decimal\" value=\"\" required></div>\n<div class=\"field\"><label for=\"months\">فاصله پرداخت کوپن</label><select id=\"months\"><option value=\"\">انتخاب کنید</option><option value=\"1\">ماهانه</option><option value=\"2\">هر ۲ ماه</option><option value=\"3\">هر ۳ ماه</option><option value=\"4\">هر ۴ ماه</option><option value=\"6\">هر ۶ ماه</option><option value=\"12\">سالانه</option></select></div>\n</div><button class=\"button\">ساخت جدول‌های اوراق</button><div class=\"error\" role=\"alert\" id=\"error\"></div>\n<div class=\"meta\"><span>مبنای سال: ۳۶۵ / ۳۶۶ روز</span><span>سود انباشته تا روز پرداخت</span></div></form>\n<aside class=\"card result\"><form class=\"result-head\" id=\"trade\"><b>۲ · خرید و بازده (YTM)</b><div class=\"grid\">\n<div class=\"field\"><label for=\"purchase\">تاریخ خرید</label><input id=\"purchase\" class=\"ltr\" value=\"\" placeholder=\"1403/04/15\"><small>سال / ماه / روز</small></div>\n<div class=\"field\"><label for=\"price\">قیمت خرید (ریال)</label><input id=\"price\" class=\"ltr\" inputmode=\"decimal\" value=\"\"></div>\n</div>\n<div class=\"field\"><label for=\"priceType\">نوع قیمت خرید</label><select id=\"priceType\"><option value=\"clean\">قیمت پاک (بدون سود انباشته)</option><option value=\"dirty\">قیمت کثیف (با سود انباشته)</option></select></div>\n<button class=\"button\">محاسبه بازده</button><div class=\"yield\" id=\"yield\">—</div><p id=\"message\" role=\"status\"></p></form><div class=\"result-body\" aria-live=\"polite\">\n<div class=\"row\">سود انباشته در تاریخ خرید<strong id=\"accrued\">—</strong></div>\n<div class=\"row\">قیمت با سود انباشته<strong id=\"dirty\">—</strong></div>\n<div class=\"row\">قیمت پاک<strong id=\"clean\">—</strong></div>\n<div class=\"meta\"><span>بازده مؤثر سالانه</span><span>تنزیل: ۳۶۵ روز</span></div></div></aside></div>\n<dialog id=\"settingsDialog\" aria-labelledby=\"settingsTitle\"><div class=\"settings-header\"><div><span class=\"eyebrow\">مدیریت حساب و ارتباطات</span><h2 id=\"settingsTitle\">تنظیمات</h2></div><button type=\"button\" id=\"closeSettings\" class=\"close-button\" aria-label=\"بستن تنظیمات\">×</button></div><section class=\"settings-section\"><h2 class=\"section-title\">حساب کاربری</h2><p class=\"section-desc\">نام کاربری و گذرواژه ورود را تغییر دهید.</p><form id=\"accountForm\"><div class=\"share-grid\"><div class=\"field\"><label for=\"accountUsername\">نام کاربری جدید</label><input id=\"accountUsername\" autocomplete=\"username\" required></div><div class=\"field\"><label for=\"accountCurrent\">گذرواژه فعلی</label><input id=\"accountCurrent\" type=\"password\" autocomplete=\"current-password\" required></div><div class=\"field\"><label for=\"accountPassword\">گذرواژه جدید</label><input id=\"accountPassword\" type=\"password\" minlength=\"12\" autocomplete=\"new-password\" required></div><div class=\"field\"><label for=\"accountConfirm\">تکرار گذرواژه جدید</label><input id=\"accountConfirm\" type=\"password\" minlength=\"12\" autocomplete=\"new-password\" required></div></div><div class=\"share-actions\"><button class=\"jump\" type=\"submit\">ذخیره تغییرات حساب</button><button class=\"jump\" type=\"button\" id=\"logout\">خروج از حساب</button></div><div id=\"accountStatus\" class=\"share-status\" role=\"status\"></div></form></section><section class=\"settings-section\"><h2 class=\"section-title\">ارسال نتیجه به بله</h2><p class=\"section-desc\">متن نتیجه را کپی کنید یا با ربات بله مستقیم ارسال نمایید.</p>\n<div class=\"share-actions\"><button type=\"button\" id=\"copyBale\" class=\"jump\">کپی متن نتیجه</button><button type=\"button\" id=\"openBale\" class=\"jump\">کپی و باز کردن بله</button><button type=\"button\" id=\"sendBale\" class=\"jump\" style=\"background:#087f6b;color:white\">ارسال با ربات</button></div>\n<p class=\"section-desc\">کپی نتیجه و باز کردن بله فعال است. ارسال مستقیم به بله نیازمند اتصال ربات به سرور فینتل است.</p>\n<div class=\"share-status\" id=\"baleStatus\" role=\"status\"></div></section></dialog>\n<section class=\"card schedule\"><h2>جریان‌های نقدی آینده</h2><p id=\"scope\"></p><div class=\"scroll\"><table><thead><tr><th>شروع دوره</th><th>پرداخت</th><th>روزهای دوره</th><th>سود دوره</th><th>اصل</th><th>جمع دریافتی</th></tr></thead><tbody id=\"cashflows\"></tbody></table></div></section>\n<section class=\"card schedule\"><h2>جدول سود روزانه</h2><p>طبق نمونه، روز انتشار و دو روز بعد صفر است؛ روز سوم سود سه روز ثبت می‌شود. روز پرداخت، مبلغ کامل کوپن و از فردای آن سود دوره جدید نمایش داده می‌شود.</p>\n<button id=\"excel\" type=\"button\" class=\"jump\" style=\"background:#087f6b;color:white;margin-bottom:10px\">دانلود اکسل سود روزانه و جریان‌های نقدی</button>\n<a id=\"excelLink\" class=\"jump\" hidden>دریافت فایل اکسل</a>\n<span id=\"excelStatus\" role=\"status\"></span>\n<button id=\"jump\" class=\"jump\">نمایش ردیف خرید</button> <span id=\"status\"></span>\n<div class=\"scroll\" id=\"viewport\"><table><thead><tr><th>تاریخ شمسی</th><th>سود روزشمار انباشته</th><th>روز دوره</th><th>مبنای سالانه</th><th>کوپن پرداختی</th></tr></thead><tbody id=\"daily\"></tbody></table></div></section></main>";

const formatter = new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn',{year:'numeric',month:'numeric',day:'numeric',timeZone:'UTC'});
const dayMs = 86400000;
function persianParts(timestamp){const parts=formatter.formatToParts(new Date(timestamp));return ['year','month','day'].map(key=>Number(parts.find(part=>part.type===key).value));}
function compareDates(first,second){for(let index=0;index<3;index++){if(first[index]!==second[index])return first[index]-second[index];}return 0;}
function toTimestamp(year,month,day){let low=Date.UTC(year+620,0,1),high=Date.UTC(year+623,0,1);const target=[year,month,day];while(low<=high){const middle=low+Math.floor((high-low)/dayMs/2)*dayMs;const difference=compareDates(persianParts(middle),target);if(difference===0)return middle;if(difference<0)low=middle+dayMs;else high=middle-dayMs;}throw new Error('تاریخ شمسی واردشده معتبر نیست.');}
function parseDate(value){const normalized=value.replace(/[۰-۹]/g,character=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(character)).replace(/[٠-٩]/g,character=>'٠١٢٣٤٥٦٧٨٩'.indexOf(character)).trim();const match=normalized.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/);if(!match)throw new Error('تاریخ‌ها را به شکل ۱۴۰۳/۰۱/۰۱ وارد کنید.');const [,year,month,day]=match.map(Number);if(year<1200||year>1600||month<1||month>12||day<1||day>31)throw new Error('تاریخ شمسی واردشده معتبر نیست.');return toTimestamp(year,month,day);}
function monthLength(year,month){if(month<=6)return 31;if(month<=11)return 30;return Math.round((toTimestamp(year+1,1,1)-toTimestamp(year,12,1))/dayMs);}
function subtractMonths(timestamp,months){const [year,month,day]=persianParts(timestamp);const total=year*12+month-1-months;const targetYear=Math.floor(total/12),targetMonth=total%12+1;return toTimestamp(targetYear,targetMonth,Math.min(day,monthLength(targetYear,targetMonth)));}
function addMonths(timestamp,months){return subtractMonths(timestamp,-months);}
function numberValue(id){const normalized=root.getElementById(id).value.replace(/[۰-۹]/g,character=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(character)).replace(/[٠-٩]/g,character=>'٠١٢٣٤٥٦٧٨٩'.indexOf(character)).replace(/[،,\s]/g,'').replace('٫','.');return normalized===''?NaN:Number(normalized);}
function groupPriceInput(){
  const input=field('price');
  const caret=input.selectionStart??input.value.length;
  const raw=input.value;
  const digits=raw.replace(/[^\d.]/g,'');
  const parts=digits.split('.');
  const grouped=parts[0].replace(/\B(?=(\d{3})+(?!\d))/g,',')+(parts.length>1?'.'+parts[1]:'');
  if(grouped===raw)return;
  input.value=grouped;
  const before=raw.slice(0,caret).replace(/\D/g,'').length;
  let position=0,count=0;
  while(position<grouped.length&&count<before){if(/\d/.test(grouped[position]))count++;position++;}
  input.setSelectionRange(position,position);
}
function dateText(timestamp){return persianParts(timestamp).map((value,index)=>index?String(value).padStart(2,'0'):value).join('/');}
function money(value){return new Intl.NumberFormat('fa-IR',{maximumFractionDigits:2}).format(value)+' ریال';}
const field=id=>root.getElementById(id);
const fmt=new Intl.NumberFormat('fa-IR',{maximumFractionDigits:4}).format;
const fixed15=value=>Number(value).toFixed(15);
function ledger(issue,end,face,rate,months){
  if(issue>=end || !(face>0 && rate>=0 && Number.isFinite(face*(1+rate)))) throw Error('سررسید باید بعد از انتشار، ارزش اسمی مثبت و نرخ نامنفی باشد.');
  const payments=new Set([end]);
  if(rate){
    for(let index=1;;index++){
      const date=addMonths(issue,index*months);
      if(date>=end)break;
      payments.add(date);
    }
  }
  const rows=new Map(), flows=[];
  let start=issue, years=0, calendarEnd=0, calendarLength;
  let anniversary=issue, nextAnniversary=issue, yearIndex=0;
  for(const payment of [...payments].sort((left,right)=>left-right)){
    if(start>=nextAnniversary){
      anniversary=nextAnniversary;
      nextAnniversary=addMonths(issue,12*++yearIndex);
    }
    const length=(nextAnniversary-anniversary)/dayMs;
    const duration=(payment-start)/dayMs;
    const unit=face*rate/length;
    const adjustment=rate*months/12;
    const coupon=unit*duration;
    if(start===issue)rows.set(issue,{date:issue,length,days:0,balance:0,coupon:0,years:0});
    for(let days=1;days<=duration;days++){
      const date=start+days*dayMs;
      if(date>calendarEnd){
        const year=persianParts(date-dayMs)[0];
        calendarEnd=toTimestamp(year+1,1,1);
        calendarLength=(calendarEnd-toTimestamp(year,1,1))/dayMs;
      }
      years+=1/calendarLength;
      const fraction=duration===1?1:(days-1)/(duration-1);
      const amount=unit*days*(1-adjustment*(1-fraction));
      const balance=date-issue<3*dayMs && date!==payment?0:amount;
      rows.set(date,{date,length,days,balance,coupon:date===payment?coupon:0,years});
    }
    const principal=payment===end?face:0;
    flows.push({start,date:payment,years,coupon,principal,amount:coupon+principal});
    start=payment;
  }
  return {rows,flows,end};
}
function annualYield(flows,row,price){
  if(!flows.length)throw Error('برای محاسبه بازده، جریان نقدی آینده وجود ندارد.');
  const presentValue=logRate=>flows.reduce((sum,flow)=>sum+flow.amount*Math.exp(-logRate*((flow.date-row.date)/dayMs/365)),0);
  const difference=logRate=>presentValue(logRate)-price;
  let low=-36, high=700;
  if(difference(low)<0||difference(high)>0)throw Error('بازده خارج از محدوده قابل محاسبه است. قیمت را بررسی کنید.');
  for(let step=0;step<200;step++){
    const mid=(low+high)/2;
    if(difference(mid)>0) low=mid; else high=mid;
  }
  return Math.expm1((low+high)/2);
}
function xlsxArchive(files){
  const encoder=new TextEncoder(), parts=[], directory=[];
  let offset=0;
  const word=value=>[value&255,(value>>>8)&255];
  const long=value=>[...word(value),...word(value>>>16)];
  for(const [path,xml] of Object.entries(files)){
    const name=encoder.encode(path), data=encoder.encode(xml);
    let crc=-1;
    for(const byte of data){
      crc^=byte;
      for(let bit=0;bit<8;bit++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);
    }
    const info=[...word(20),0,0,0,0,0,0,33,0,...long(~crc),...long(data.length),...long(data.length),...word(name.length),0,0];
    const header=new Uint8Array([80,75,3,4,...info,...name]);
    parts.push(header,data);
    directory.push(new Uint8Array([80,75,1,2,20,0,...info,...Array(10).fill(0),...long(offset),...name]));
    offset+=header.length+data.length;
  }
  const count=word(directory.length), size=directory.reduce((total,item)=>total+item.length,0);
  const footer=new Uint8Array([80,75,5,6,0,0,0,0,...count,...count,...long(size),...long(offset),0,0]);
  return new Blob([...parts,...directory,footer],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
function excelReport(ledgerData,payments){
  const main='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const pack='http://schemas.openxmlformats.org/package/2006';
  const links=items=>'<Relationships xmlns="'+pack+'/relationships">'+items.map(([type,target],index)=>'<Relationship Id="rId'+(index+1)+'" Type="'+rel+'/'+type+'" Target="'+target+'"/>').join('')+'</Relationships>';
  function sheet(headers,records,amounts){
    const rows=[headers,...records].map((values,index)=>{
      const columns=values.map((value,column)=>{
        if(typeof value==='string')return '<c t="inlineStr" s="'+(index?0:1)+'"><is><t>'+value+'</t></is></c>';
        return '<c s="'+(amounts.includes(column)?2:0)+'"><v>'+value+'</v></c>';
      });
      return '<row r="'+(index+1)+'" ht="22" customHeight="1">'+columns.join('')+'</row>';
    });
    return '<worksheet xmlns="'+main+'"><sheetViews><sheetView rightToLeft="1" workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="'+headers.length+'" width="27" customWidth="1"/></cols><sheetData>'+rows.join('')+'</sheetData><autoFilter ref="A1:'+String.fromCharCode(64+headers.length)+rows.length+'"/></worksheet>';
  }
  const types={'workbook.xml':'sheet.main','styles.xml':'styles','worksheets/sheet1.xml':'worksheet','worksheets/sheet2.xml':'worksheet'};
  return xlsxArchive({
    '[Content_Types].xml':'<Types xmlns="'+pack+'/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+Object.entries(types).map(([path,type])=>'<Override PartName="/xl/'+path+'" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.'+type+'+xml"/>').join('')+'</Types>',
    '_rels/.rels':links([['officeDocument','xl/workbook.xml']]),
    'xl/_rels/workbook.xml.rels':links([['worksheet','worksheets/sheet1.xml'],['worksheet','worksheets/sheet2.xml'],['styles','styles.xml']]),
    'xl/workbook.xml':'<workbook xmlns="'+main+'" xmlns:r="'+rel+'"><sheets><sheet name="سود روزانه" sheetId="1" r:id="rId1"/><sheet name="جریان‌های نقدی آینده" sheetId="2" r:id="rId2"/></sheets></workbook>',
    'xl/styles.xml':'<styleSheet xmlns="'+main+'"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.000000000000000"/></numFmts><fonts count="2"><font><name val="Tahoma"/><sz val="11"/></font><font><name val="Tahoma"/><b/><color rgb="FFFFFFFF"/><sz val="11"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF087F6B"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf xfId="0" fontId="0" fillId="0" borderId="0" numFmtId="0"/><xf xfId="0" fontId="1" fillId="2" borderId="0" numFmtId="0" applyFill="1" applyFont="1"/><xf xfId="0" fontId="0" fillId="0" borderId="0" numFmtId="164" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>',
    'xl/worksheets/sheet1.xml':sheet(['تاریخ شمسی','سود انباشته (ریال)','روز دوره','مبنای سالانه','کوپن پرداختی (ریال)'],Array.from(ledgerData.rows.values(),row=>[dateText(row.date),row.balance,row.days,row.length,row.coupon]),[1,4]),
    'xl/worksheets/sheet2.xml':sheet(['شروع دوره','تاریخ پرداخت','روزهای دوره','سود دوره (ریال)','اصل (ریال)','جمع دریافتی (ریال)'],payments.map(flow=>[dateText(flow.start),dateText(flow.date),(flow.date-flow.start)/dayMs,flow.coupon,flow.principal,flow.amount]),[3,4,5])
  });
}
let exportFlows=[];
field('excel').onclick=()=>{
  if(!book)build();
  if(!book){
    field('excelStatus').textContent='ابتدا اطلاعات اوراق را اصلاح کنید.';
    return;
  }
  try{
    const link=field('excelLink');
    if(link.href.startsWith('blob:'))URL.revokeObjectURL(link.href);
    link.href=URL.createObjectURL(excelReport(book,exportFlows));
    link.download='YTM-'+dateText(book.end).replaceAll('/','-')+'.xlsx';
    link.hidden=false;
    field('excelStatus').textContent='فایل آماده است؛ اگر دانلود خودکار شروع نشد، روی «دریافت فایل اکسل» بزنید.';
    link.click();
  }catch(error){
    field('excelStatus').textContent='ساخت فایل اکسل ناموفق بود: '+error.message;
  }
};
let book,chosen;
const cells=values=>values.map(value=>'<td><bdi>'+value+'</bdi></td>').join('');
function showFlows(flows,title){
  exportFlows=flows;
  field('excel').disabled=false;
  field('scope').textContent=title;
  field('cashflows').innerHTML=flows.map(flow=>'<tr>'+cells([dateText(flow.start),dateText(flow.date),fmt((flow.date-flow.start)/dayMs),fmt(flow.coupon),fmt(flow.principal),fmt(flow.amount)])+'</tr>').join('');
}
function clearTrade(){
  for(const id of ['yield','accrued','dirty','clean'])field(id).textContent='—';
  field('yield').title='';
  field('baleStatus').textContent='';
  field('message').textContent='';
  chosen?.classList.remove('selected');
  chosen=null;
  field('jump').disabled=true;
}
function quote(){
  clearTrade();
  if(!book){field('message').textContent='ابتدا جدول‌ها را بسازید.';return;}
  showFlows(book.flows,'همه پرداخت‌ها از انتشار تا سررسید');
  try{
    if(!field('purchase').value.trim()) throw Error('تاریخ خرید را وارد کنید.');
    const date=parseDate(field('purchase').value);
    const row=book.rows.get(date);
    if(!row||date>=book.end)throw Error('خرید باید از انتشار تا قبل از سررسید باشد.');
    chosen=field('day'+date);
    chosen.classList.add('selected');
    field('jump').disabled=false;
    field('viewport').scrollTop=chosen.offsetTop-field('daily').offsetTop-140;
    const accrued=row.balance;
    field('accrued').textContent=fixed15(accrued)+' ریال';
    const future=book.flows.filter(flow=>flow.date>=date);
    showFlows(future,'پرداخت‌ها از '+dateText(date)+' (کوپن روز خرید متعلق به خریدار فرض شده است).');
    const price=numberValue('price');
    if(!Number.isFinite(price)||price<=0)throw Error('قیمت باید یک عدد مثبت باشد.');
    const dirty=field('priceType').value==='clean'?price+accrued:price;
    if(dirty<row.balance)throw Error('قیمت نباید کمتر از سود انباشته باشد.');
    field('dirty').textContent=money(dirty);
    field('clean').textContent=money(dirty-accrued);
    const ytm=annualYield(future,row,dirty);
    field('yield').textContent=(ytm*100).toFixed(2)+'%';
    field('yield').title=String(ytm);
  }catch(error){field('message').textContent=error.message}
}

function resetBook(){
  const link=field('excelLink');
  if(link.href.startsWith('blob:'))URL.revokeObjectURL(link.href);
  link.removeAttribute('href');
  link.hidden=true;
  field('excelStatus').textContent='';
  book=null;
  clearTrade();
  for(const id of ['daily','cashflows','scope','status'])field(id).textContent='';
  field('error').style.display='none';
  field('message').textContent='ابتدا جدول‌ها را بسازید.';
}
function build(){
  resetBook();
  try{
    const rate=numberValue('rate')/100;
    const months=numberValue('months');
    if(rate>0&&(!Number.isFinite(months)||months<=0))throw Error('فاصله پرداخت کوپن را انتخاب کنید.');
    book=ledger(parseDate(field('issue').value),parseDate(field('maturity').value),numberValue('face'),rate,rate===0?0:months);
    field('daily').innerHTML=Array.from(book.rows.values(),row=>'<tr id="day'+row.date+'">'+cells([dateText(row.date),fixed15(row.balance),fmt(row.days),fmt(row.length),fmt(row.coupon)])+'</tr>').join('');
    field('status').textContent=fmt(book.rows.size-1)+' روز تا سررسید از تاریخ انتشار';
    field('viewport').scrollTop=0;
    quote();
  }catch(error){
    field('error').textContent=error.message;
    field('error').style.display='block';
  }
}
function baleText(){
  if(field('yield').textContent==='—')return '';
  return [
    'نتیجه محاسبه بازده اوراق (YTM)',
    'تاریخ انتشار: '+field('issue').value,
    'تاریخ سررسید: '+field('maturity').value,
    'تاریخ خرید: '+field('purchase').value,
    'ارزش اسمی: '+field('face').value+' ریال',
    'قیمت خرید: '+field('price').value+' ریال',
    'سود انباشته: '+field('accrued').textContent,
    'قیمت با سود انباشته: '+field('dirty').textContent,
    'قیمت پاک: '+field('clean').textContent,
    'بازده مؤثر سالانه: '+field('yield').textContent,
    'YTM خام: '+(field('yield').title||field('yield').textContent)
  ].join('\n');
}
async function copyBaleText(){
  const text=baleText();
  if(!text){field('baleStatus').textContent='ابتدا نتیجه محاسبه را بدست آورید.';return false;}
  try{
    await navigator.clipboard.writeText(text);
  }catch(error){
    const area=document.createElement('textarea');
    area.value=text;
    area.style.position='fixed';
    area.style.opacity='0';
    document.body.appendChild(area);
    area.select();
    const copied=document.execCommand('copy');
    area.remove();
    if(!copied){field('baleStatus').textContent='کپی خودکار نشد؛ اجازه دسترسی به کلیپ بورد را بدهید.';return false;}
  }
  field('baleStatus').textContent='متن نتیجه کپی شد.';
  return true;
}
async function sendBaleMessage(){field('baleStatus').textContent='ارسال مستقیم هنوز به سرور فینتل متصل نشده است؛ می‌توانید متن را کپی کنید.';}
field('openSettings').onclick=()=>field('settingsDialog').showModal();
field('closeSettings').onclick=()=>field('settingsDialog').close();
field('accountForm').onsubmit=async event=>{
  event.preventDefault();
  const status=field('accountStatus');
  const password=field('accountPassword').value;
  if(password!==field('accountConfirm').value){status.textContent='تکرار گذرواژه یکسان نیست.';return;}
  status.textContent='در حال ذخیره…';
  try{
    const response=await fetch('/api/auth/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:field('accountUsername').value.trim(),currentPassword:field('accountCurrent').value,password})});
    if(!response.ok)throw new Error();
    location.reload();
  }catch(error){status.textContent='تغییر انجام نشد؛ گذرواژه فعلی و تنظیمات سرویس را بررسی کنید.';}
};
field('logout').onclick=async()=>{
  try{await fetch('/api/auth/logout',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});location.replace('/');}
  catch(error){field('accountStatus').textContent='خروج انجام نشد؛ دوباره تلاش کنید.';}
};
field('copyBale').onclick=()=>copyBaleText();
field('openBale').onclick=async()=>{if(await copyBaleText())window.open('https://web.bale.ai/','_blank','noopener');};
field('sendBale').onclick=sendBaleMessage;
field('price').addEventListener('input',groupPriceInput);
field('terms').oninput=resetBook;
field('terms').onsubmit=event=>{event.preventDefault();build()};
field('trade').oninput=quote;
field('trade').onsubmit=event=>{event.preventDefault();if(book)quote();else build()};
field('jump').onclick=()=>chosen?.scrollIntoView({block:'center'});
const symbolMode=field('symbolMode');
const symbolSearch=field('symbolSearch');
const symbolOptions=field('symbolOptions');
const symbolStatus=field('symbolStatus');
let symbolRequest=0,symbolTimer=0;
function calculatorSymbols(){
  const symbols=new Map();
  for(const row of debtMarketRows){
    const symbol=marketSymbolAndBoard(row).symbol;
    const key=normalizedKey(symbol);
    if(key&&symbol!=='—'&&!symbols.has(key))symbols.set(key,{symbol,row});
  }
  for(const row of ifbMarketRows){
    const key=normalizedKey(row.symbol);
    if(key&&!symbols.has(key))symbols.set(key,{symbol:row.symbol,row});
  }
  return [...symbols.values()];
}
function refreshCalculatorSymbols(){
  const query=normalizedKey(symbolSearch.value);
  const entries=calculatorSymbols().filter(item=>!query||normalizedKey(item.symbol).includes(query)).slice(0,100);
  symbolOptions.replaceChildren(...entries.map(item=>{
    const option=document.createElement('option');
    option.value=item.symbol;
    return option;
  }));
  return entries;
}
function clearCalculatorTerms(){
  for(const id of ['issue','maturity','face','rate','months'])field(id).value='';
  resetBook();
}
function calculatorDate(value){
  const text=String(value??'').replace(/[۰-۹]/g,char=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(char)).replace(/[٠-٩]/g,char=>'٠١٢٣٤٥٦٧٨٩'.indexOf(char)).trim();
  const match=text.match(/^(\d{4})[\/-](\d{1,2})[\/-](\d{1,2})/);
  if(!match)return '';
  const year=Number(match[1]),month=Number(match[2]),day=Number(match[3]);
  if(year>=1200&&year<=1600){
    try{return dateText(parseDate(`${year}/${month}/${day}`));}catch(error){return '';}
  }
  if(year>=1900&&year<=2200){
    const date=new Date(Date.UTC(year,month-1,day));
    if(date.getUTCFullYear()===year&&date.getUTCMonth()===month-1&&date.getUTCDate()===day)return dateText(date.getTime());
  }
  return '';
}
async function loadCalculatorSymbol(item,request){
  symbolStatus.textContent='در حال دریافت مشخصات '+item.symbol+'…';
  const code=apiField(item.row,['insCode','inscode']);
  const requests=[fetch('/api/ifb/instrument?symbol='+encodeURIComponent(item.symbol),{cache:'no-store'})];
  if(code)requests.push(fetch('/api/instrument/details?insCode='+encodeURIComponent(code),{cache:'no-store'}));
  const results=await Promise.allSettled(requests.map(async promise=>{
    const response=await promise;
    if(!response.ok)return null;
    const data=await response.json();
    return data&&data.success!==false?data:null;
  }));
  if(request!==symbolRequest||symbolMode.value!=='auto')return;
  const sources=[...results.map(result=>result.status==='fulfilled'?result.value:null).filter(Boolean),item.row];
  const read=keys=>{
    for(const source of sources){const value=apiField(source,keys);if(value!==null)return value;}
    return null;
  };
  const issue=calculatorDate(read(['issueDate','issue_date','issuanceDate']));
  const maturity=calculatorDate(read(['maturityDate','maturity_date','maturity']));
  const face=apiNumber(read(['faceValue','face_value','nominalValue']));
  const rate=apiNumber(read(['couponRate','coupon_rate','interestRate']));
  const months=apiNumber(read(['couponIntervalMonths','coupon_interval_months']));
  if(issue)field('issue').value=issue;
  if(maturity)field('maturity').value=maturity;
  if(face!==null&&face>0)field('face').value=String(face);
  if(rate!==null&&rate>=0)field('rate').value=String(rate);
  if(months!==null&&[1,2,3,4,6,12].includes(months))field('months').value=String(months);
  const missing=[];
  if(!field('issue').value)missing.push('تاریخ انتشار');
  if(!field('maturity').value)missing.push('تاریخ سررسید');
  if(!field('face').value)missing.push('ارزش اسمی');
  if(field('rate').value==='')missing.push('نرخ سود');
  if(rate!==0&&!field('months').value)missing.push('فاصله پرداخت کوپن');
  symbolStatus.textContent=missing.length?'اطلاعات دریافت شد؛ '+missing.join('، ')+' در منبع موجود نیست و باید دستی تکمیل شود.':'مشخصات '+item.symbol+' دریافت شد.';
}
function findCalculatorSymbol(){
  clearTimeout(symbolTimer);
  const request=++symbolRequest;
  clearCalculatorTerms();
  const query=normalizedKey(symbolSearch.value);
  const entries=refreshCalculatorSymbols();
  if(!query){symbolStatus.textContent='نام نماد را وارد و انتخاب کنید.';return;}
  const item=entries.find(entry=>normalizedKey(entry.symbol)===query);
  if(!item){symbolStatus.textContent=entries.length?'نماد موردنظر را از پیشنهادها انتخاب کنید.':'نماد در فهرست دریافت‌شده پیدا نشد.';return;}
  symbolTimer=setTimeout(()=>loadCalculatorSymbol(item,request),350);
}
symbolSearch.addEventListener('input',findCalculatorSymbol);
symbolSearch.addEventListener('change',findCalculatorSymbol);
symbolSearch.addEventListener('focus',refreshCalculatorSymbols);
symbolMode.addEventListener('change',()=>{
  ++symbolRequest;
  clearTimeout(symbolTimer);
  field('symbolLookup').hidden=symbolMode.value!=='auto';
  symbolSearch.value='';
  clearCalculatorTerms();
  symbolStatus.textContent='نام نماد را وارد و انتخاب کنید.';
});

resetBook();

})();
