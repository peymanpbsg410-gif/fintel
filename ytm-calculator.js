(()=>{
const host=document.getElementById("ytmAdvancedCalculator");
if(!host)return;
const root=host.attachShadow({mode:"open"});
root.innerHTML="<style>\n:host{font-family:Vazirmatn,Tahoma,sans-serif;color:#182b33;background:#f4f7f6;font-size:14px}*{box-sizing:border-box}body{margin:0}button,input,select{font:inherit}.shell{max-width:1180px;margin:auto;padding:34px 24px 60px}.top{display:flex;align-items:center;justify-content:space-between;margin-bottom:40px}.brand{display:flex;gap:11px;align-items:center;font-weight:800;font-size:17px}.mark{display:grid;place-items:center;background:#087f6b;color:white;border-radius:11px;width:40px;height:40px;font-size:22px}.badge{background:#e3f3ee;color:#087f6b;border-radius:100px;padding:8px 14px;font-size:12px;font-weight:700}.intro{margin-bottom:28px}.eyebrow{color:#07816b;font-weight:700;font-size:12px}.intro h1{font-size:30px;margin:8px 0 7px;letter-spacing:-1px}.intro p{color:#72818a;margin:0;line-height:2}.layout{display:grid;grid-template-columns:1.2fr .8fr;gap:22px;align-items:start}.card{background:white;border:1px solid #e6eeeb;border-radius:18px;box-shadow:0 8px 30px #183f3010}.form-card{padding:25px}.section-title{font-size:16px;font-weight:800;margin:0 0 5px}.section-desc{color:#91a0a4;font-size:12px;margin:0 0 22px}.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}.field label{display:block;font-weight:700;font-size:12px;margin-bottom:8px}.field input,.field select{width:100%;height:48px;border:1px solid #dce7e3;border-radius:9px;background:#fff;color:#24383d;padding:0 12px;outline:none}.field input:focus,.field select:focus{border-color:#07816b;box-shadow:0 0 0 3px #07816b17}.field small{display:block;color:#98a6a8;font-size:11px;margin-top:6px}.ltr{direction:ltr;text-align:right}.divider{border:0;border-top:1px solid #edf2f0;margin:24px 0}.button{width:100%;border:0;border-radius:10px;background:#087f6b;color:white;font-weight:800;height:51px;cursor:pointer;margin-top:23px}.button:hover{background:#066b5a}.error{display:none;color:#b33d3d;background:#fff1f0;padding:12px;border-radius:9px;margin-top:15px;line-height:1.8}.result{overflow:hidden}.result-head{background:#103f39;color:white;padding:24px}.result-head .caption{color:#a9cbc2;font-size:12px}.yield{font-size:40px;font-weight:800;direction:ltr;text-align:right;margin:12px 0 2px}.result-head p{color:#b0ccc5;font-size:12px;margin:0}.result-body{padding:8px 23px 20px}.row{display:flex;justify-content:space-between;gap:15px;padding:15px 0;border-bottom:1px solid #edf2f0;color:#71827f;font-size:12px}.row strong{color:#243d39;font-size:13px;direction:ltr;text-align:left}.note{padding:16px;background:#f2f8f5;border-radius:10px;color:#698078;font-size:11px;line-height:2;margin-top:18px}.schedule{margin-top:22px;padding:24px;overflow:auto}.schedule h2{font-size:15px;margin:0 0 7px}.schedule p{font-size:12px;color:#81918d}.schedule table{width:100%;border-collapse:collapse;white-space:nowrap;text-align:right;font-size:12px}.schedule th,.schedule td{padding:13px 10px;border-bottom:1px solid #edf2f0}.schedule th{color:#92a09d;font-weight:600}.schedule td{direction:rtl}.footer{color:#9daaa7;font-size:11px;margin-top:24px;text-align:center;line-height:2}@media(max-width:760px){.shell{padding:22px 16px}.top{margin-bottom:30px}.layout{grid-template-columns:1fr}.intro h1{font-size:24px}.form-card{padding:20px}.grid{gap:14px}.badge{font-size:10px}.schedule{padding:18px}}\ntr.selected{background:#cdf4e6;color:#004839;font-weight:bold}.scroll{max-height:440px;overflow:auto}th{position:sticky;top:0;background:#f4f7f6}.schedule th{color:#48635a}.layout>*{min-width:0}.field small,.section-desc{color:#61746e}.result-head input,.result-head select{height:41px}.result-head label{margin-top:10px}.result-head button{background:#bdf4df;color:#103f39}.yield{font-size:28px;overflow-wrap:anywhere}.schedule p{color:#546860;line-height:2}.jump{border:0;color:#066b5a;background:#e2f6ef;padding:7px 12px;border-radius:8px;cursor:pointer}.meta{display:flex;flex-wrap:wrap;gap:8px;margin-top:18px}.meta span{background:#eef5f2;color:#41675d;border:1px solid #dbe8e3;border-radius:100px;padding:6px 11px;font-size:11px;font-weight:700}.result-head .meta{margin-top:18px}.result-head .meta span{background:#1b554c;color:#c9e8df;border-color:#2d6a60}.share{margin-top:22px;padding:24px}.share-actions{display:flex;flex-wrap:wrap;gap:9px;margin-top:16px}.share-actions .jump{font-weight:700}.share-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin-top:16px}.share-grid .field input{height:42px}.share-status{color:#41675d;font-size:12px;font-weight:700;margin-top:12px;min-height:18px}@media(max-width:760px){.share-grid{grid-template-columns:1fr}}\n:host{color:#182f2d;background:#f4f7f5}body{background:radial-gradient(circle at 8% 0%,#e4f3ed 0,transparent 32%),#f4f7f5}.shell{max-width:1240px;padding-top:26px}.top{padding:0 0 22px;border-bottom:1px solid #dfe9e5;margin-bottom:36px}.brand small{display:block;font-size:10px;font-weight:500;color:#7d908a;margin-top:3px}.mark{width:46px;height:46px;border-radius:14px;box-shadow:0 8px 18px #087f6b26}.top-actions{display:flex;align-items:center;gap:12px}.icon-button,.close-button{display:inline-flex;align-items:center;justify-content:center;gap:7px;border:1px solid #d9e7e1;background:#fff;color:#284a41;padding:10px 14px;border-radius:11px;font-weight:700;cursor:pointer}.icon-button svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linejoin:round}.intro{margin-bottom:30px}.intro h1{font-size:29px;color:#173b35}.intro p{font-size:13px}.card{border-color:#e0ebe6;box-shadow:0 12px 35px #2148370b}.form-card,.schedule{padding:26px}.section-title{color:#203c36}.field label{color:#36524a}.field input,.field select{background:#fbfdfc}.button,.jump,.icon-button{transition:background .18s,transform .18s}.button:hover,.jump:hover,.icon-button:hover{transform:translateY(-1px)}.jump{font-weight:700;margin:4px 0}.result-head{background:linear-gradient(145deg,#123f38,#17594b)}.schedule h2{color:#23443b}.scroll{border:1px solid #edf2f0;border-radius:12px;margin-top:12px}dialog{border:0;border-radius:20px;max-width:620px;width:calc(100% - 32px);padding:0;color:#18372f;box-shadow:0 25px 90px #0c332d55}dialog::backdrop{background:#0c2420a6}.settings-header{display:flex;align-items:center;justify-content:space-between;padding:24px 26px;border-bottom:1px solid #edf3ef}.settings-header h2{margin:4px 0 0;font-size:21px}.close-button{width:38px;height:38px;padding:0;font-size:24px;font-weight:400}.settings-section{padding:24px 26px;border-bottom:1px solid #edf3ef}.settings-section .section-desc{line-height:1.9;margin-bottom:12px}.settings-section:last-child{border-bottom:0}.share-grid{margin-bottom:12px}.share-status{line-height:1.8}.badge{white-space:nowrap}@media(max-width:760px){.shell{padding:20px 15px 45px}.top{margin-bottom:28px}.form-card,.schedule{padding:20px}.brand small{font-size:9px}.badge{display:none}.icon-button{padding:9px 10px}.intro h1{font-size:24px}}\n:host{display:block;direction:rtl;background:transparent;font-family:inherit}.shell{padding:26px 24px 40px}.assumption{font-size:12px;line-height:2;color:#576d65;background:#eef6f3;padding:12px;border-radius:10px}.schedule table{min-width:620px}\n:host{color:#123B36} .card{background:#f5faf7;border-color:#A9CDB8;color:#123B36}.top{border-color:#A9CDB8}.brand,.intro h1,.section-title,.schedule h2,.field label,.row strong{color:#123B36}.intro p,.section-desc,.field small,.schedule p,.row{color:#315b52}.mark,.button,#excel,#sendBale{background:#123B36!important;color:#fff!important}.button:hover{background:#245e52!important}.badge,.jump,.meta span,.assumption{background:#d7e9df;color:#123B36;border-color:#A9CDB8}.field input,.field select{background:#fff;color:#123B36;border-color:#8db9a1}.result-head{background:linear-gradient(145deg,#123B36,#286f62);color:#fff}.result-head .field label,.result-head b,.result-head .yield{color:#fff}.result-head button{background:#A9CDB8;color:#123B36}.schedule th{background:#c9dfd2;color:#123B36;opacity:1}.schedule td{color:#123B36;font-size:13px;font-weight:650;font-variant-numeric:tabular-nums}.schedule tr.selected td{background:#A9CDB8;color:#123B36}.scroll{border-color:#A9CDB8}\n:host-context(html[data-theme=\"dark\"]){color:#E4EEEA}:host-context(html[data-theme=\"dark\"]) .card,:host-context(html[data-theme=\"dark\"]) dialog{background:#123B36;color:#E4EEEA;border-color:#3E8E7E}:host-context(html[data-theme=\"dark\"]) .brand,:host-context(html[data-theme=\"dark\"]) .intro h1,:host-context(html[data-theme=\"dark\"]) .section-title,:host-context(html[data-theme=\"dark\"]) .schedule h2,:host-context(html[data-theme=\"dark\"]) .field label,:host-context(html[data-theme=\"dark\"]) .row strong{color:#E4EEEA}:host-context(html[data-theme=\"dark\"]) .intro p,:host-context(html[data-theme=\"dark\"]) .section-desc,:host-context(html[data-theme=\"dark\"]) .field small,:host-context(html[data-theme=\"dark\"]) .schedule p,:host-context(html[data-theme=\"dark\"]) .row{color:#c5ddd0}:host-context(html[data-theme=\"dark\"]) .field input,:host-context(html[data-theme=\"dark\"]) .field select{background:#0c2724;color:#F2FAF6;border-color:#3E8E7E}:host-context(html[data-theme=\"dark\"]) .badge,:host-context(html[data-theme=\"dark\"]) .jump,:host-context(html[data-theme=\"dark\"]) .meta span,:host-context(html[data-theme=\"dark\"]) .assumption{background:#245e52;color:#E4EEEA;border-color:#3E8E7E}:host-context(html[data-theme=\"dark\"]) .schedule th{background:#245e52;color:#fff}:host-context(html[data-theme=\"dark\"]) .schedule td{color:#F2FAF6}:host-context(html[data-theme=\"dark\"]) .schedule tr.selected td{background:#A9CDB8;color:#123B36}\n.lookup-mode,.symbol-lookup{margin-bottom:18px}.symbol-lookup[hidden]{display:none}.symbol-lookup small{line-height:1.8;font-size:12px;color:#315b52}:host-context(html[data-theme=\"dark\"]) .symbol-lookup small{color:#c5ddd0}.calculator-tabs{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:24px}.calculator-tab{border:1px solid #8db9a1;border-radius:11px;background:#e4eeea;color:#123b36;padding:11px 16px;font:inherit;font-weight:700;cursor:pointer}.calculator-tab.active{background:#123b36;color:#fff}.calculator-panel[hidden]{display:none}.fee-card{padding:24px;margin-bottom:20px}.fee-table{overflow:auto}.fee-table table{min-width:720px;width:100%;border-collapse:collapse}.fee-table th,.fee-table td{padding:10px 7px;text-align:right;border-bottom:1px solid #a9cdb8}.fee-table th{background:#c9dfd2;color:#123b36}.fee-table input{width:100%;min-width:100px;padding:10px;border:1px solid #8db9a1;border-radius:8px;background:#fff;color:#123b36;font:inherit}.fee-table td:first-child input{min-width:170px}.fee-inputs{margin-top:20px}.fee-hint{font-size:12px;color:#315b52}.fee-error{color:#a22935;line-height:1.8}.fee-result[hidden]{display:none}.fee-final{font-size:16px;font-weight:800}.send-preview{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.9;background:#e4eeea;color:#123b36;padding:16px;border-radius:10px}.send-preview:empty{display:none}:host-context(html[data-theme=\"dark\"]) .calculator-tab{background:#123b36;color:#e4eeea}:host-context(html[data-theme=\"dark\"]) .calculator-tab.active{background:#a9cdb8;color:#123b36}:host-context(html[data-theme=\"dark\"]) .fee-table th{background:#245e52;color:#fff}:host-context(html[data-theme=\"dark\"]) .fee-table input{background:#0c2724;color:#f2faf6}:host-context(html[data-theme=\"dark\"]) .fee-hint{color:#c5ddd0}:host-context(html[data-theme=\"dark\"]) .send-preview{background:#0c2724;color:#e4eeea}\n:host{--calc-space:clamp(16px,1.7vw,24px)}\n.shell{max-width:none;padding:0}\n.top{margin-bottom:20px;padding:0 0 20px;gap:16px}\n.brand{min-width:0;line-height:1.4}\n.brand small{font-size:12px;line-height:1.7}\n.calculator-tabs{gap:8px;margin-bottom:24px;padding:7px;border:1px solid #a9cdb8;border-radius:15px;background:rgba(169,205,184,.18)}\n.calculator-tab{min-height:46px;padding:10px 18px;line-height:1.5}\n.intro{margin-bottom:20px}\n.intro h1{font-size:clamp(22px,2vw,29px);line-height:1.45;letter-spacing:0}\n.intro p{font-size:14px;line-height:1.9}\n.layout{grid-template-columns:minmax(0,1.2fr) minmax(300px,.8fr);gap:var(--calc-space)}\n.card{min-width:0;border-radius:18px}\n.form-card,.schedule,.fee-card{padding:var(--calc-space)}\n.section-title,.schedule h2{font-size:17px;line-height:1.6}\n.section-desc{font-size:13px;line-height:1.8}\n.grid{gap:16px}\n.field label{font-size:13px;line-height:1.6}\n.field input,.field select{min-width:0;min-height:46px;font-size:14px}\n.field small{font-size:12px;line-height:1.8}\n.result-head{padding:var(--calc-space)}\n.result-body{padding:8px var(--calc-space) 20px}\n.row{align-items:center;gap:14px;line-height:1.8}\n.row strong,.yield,.schedule td{font-variant-numeric:tabular-nums}\n.row strong{overflow-wrap:anywhere}\n.schedule,.fee-card{margin-top:var(--calc-space)}\n.scroll{max-width:100%;overscroll-behavior-inline:contain;scrollbar-width:thin}\n.schedule th,.schedule td,.fee-table th,.fee-table td{padding:13px 10px;vertical-align:middle}\n.fee-table input{min-height:42px}\n.button{min-height:48px;line-height:1.5}\n.send-preview{max-height:320px;overflow:auto}\n.calculator-panel[hidden]{display:none}\n:host-context(html[data-theme=\"dark\"]) .calculator-tabs{background:rgba(18,59,54,.65);border-color:#3e8e7e}\n@media(max-width:900px){.layout{grid-template-columns:1fr}}\n@media(max-width:600px){.shell{padding:0}.top{margin-bottom:16px}.calculator-tabs{display:grid;grid-template-columns:1fr;gap:6px}.calculator-tab{width:100%;text-align:center}.grid{grid-template-columns:1fr}.form-card,.schedule,.fee-card{padding:16px}.result-head{padding:18px}.result-body{padding-inline:18px}.schedule table{min-width:620px}}\n.symbol-search-wrap{position:relative}.symbol-suggestions{position:absolute;z-index:50;top:calc(100% + 6px);right:0;left:0;max-height:260px;overflow:auto;background:#fff;color:#123b36;border:1px solid #a9cdb8;border-radius:12px;box-shadow:0 12px 30px #123b3633;padding:5px}.symbol-suggestions[hidden]{display:none}.symbol-suggestion{display:flex;width:100%;text-align:right;align-items:center;justify-content:space-between;gap:12px;border:0;background:transparent;color:inherit;border-radius:8px;padding:10px 12px;cursor:pointer}.symbol-suggestion:hover,.symbol-suggestion[aria-selected=\"true\"]{background:#e4eeea}.symbol-suggestion small{color:#45675f}.symbol-suggestion-empty{padding:12px;color:#45675f}:host-context([data-theme=\"dark\"]) .symbol-suggestions{background:#193b37;color:#eef8f3;border-color:#4d8175}:host-context([data-theme=\"dark\"]) .symbol-suggestion:hover,:host-context([data-theme=\"dark\"]) .symbol-suggestion[aria-selected=\"true\"]{background:#315d53}:host-context([data-theme=\"dark\"]) .symbol-suggestion small{color:#c7ddd4}.fee-save-actions{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin-top:16px}.fee-save-actions .fee-hint{margin:0}.fee-save-actions .button{margin:0}.top{gap:16px;align-items:center}.brand{gap:12px}.brand .mark{display:grid;place-items:center;flex:none}.calculator-tabs{gap:8px;padding:6px}.calculator-tab{display:inline-flex;align-items:center;justify-content:center;gap:9px;min-height:48px;padding:10px 16px;line-height:1.5}.calculator-tab svg{width:20px;height:20px;flex:none;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}.calculator-panel .intro{margin-bottom:18px}.calculator-panel .intro h1{line-height:1.5}.calculator-panel .card{border-radius:18px}.fee-card{padding:clamp(16px,2vw,24px)}.fee-table table{min-width:720px}.fee-table input{min-height:42px}.fee-save-actions{padding-top:4px}.fee-save-actions .button{min-height:44px}.fee-save-actions .fee-hint{line-height:1.7}@media(max-width:650px){.calculator-tabs{display:flex;overflow-x:auto}.calculator-tab{flex:0 0 auto;font-size:13px}.top{align-items:flex-start}.fee-save-actions{align-items:stretch;flex-direction:column}.fee-save-actions .button{width:100%}}@media(prefers-reduced-motion:reduce){.calculator-tab{transition:none}}.purchase-quantity-card{padding:var(--calc-space,22px);min-width:0}.purchase-quantity-card .section-desc{line-height:1.9}.purchase-quantity-card .field{margin-top:16px}.purchase-quantity-result{margin-top:18px;padding:4px 14px;border:1px solid #a9cdb8;border-radius:14px;background:rgba(169,205,184,.12)}.purchase-quantity-result .row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 0;line-height:1.7}.purchase-quantity-result strong{font-variant-numeric:tabular-nums;text-align:left;white-space:nowrap}.purchase-quantity-total strong{font-size:1.2em}.purchase-quantity-status,.purchase-quantity-note{font-size:13px;line-height:1.8;margin:12px 0 0}.purchase-quantity-note{opacity:.8}:host-context(html[data-theme=\"dark\"]) .purchase-quantity-result{border-color:#3e8e7e;background:rgba(169,205,184,.08)}@media(min-width:1101px){.layout{grid-template-columns:minmax(0,1.05fr) minmax(0,1fr) minmax(0,.9fr)}}@media(max-width:1100px){.purchase-quantity-card{grid-column:1/-1}}@media(max-width:600px){.purchase-quantity-result .row{flex-wrap:wrap}.purchase-quantity-result strong{margin-inline-start:auto}}\n.layout{align-items:stretch;gap:20px}\n.layout>.card{height:100%;box-shadow:0 14px 36px rgba(18,59,54,.09);overflow:hidden}\n.layout .form-card,.layout .purchase-quantity-card{padding:24px}\n.layout .section-title{font-size:18px;line-height:1.7;letter-spacing:0}\n.layout .section-desc{font-size:13px;line-height:1.9;margin-top:5px}\n.layout .field label{font-size:13px;line-height:1.7}\n.layout .field input,.layout .field select{min-height:48px;font-size:14px}\n.layout .grid{gap:14px}\n.layout .result-head{padding:24px}\n.layout .result-head .field input,.layout .result-head .field select{min-height:46px}\n.layout .result-body{padding:10px 24px 20px}\n.layout .row{font-size:13px;line-height:1.8;align-items:center}\n.layout .row strong{font-size:14px;font-variant-numeric:tabular-nums}\n.purchase-quantity-card{background:linear-gradient(160deg,#f9fdfa,#eaf4ee)}\n.purchase-quantity-result{background:rgba(169,205,184,.16)}\n:host-context(html[data-theme=\"dark\"]) .purchase-quantity-card{background:#123b36}\n@media(min-width:1101px){.layout{grid-template-columns:minmax(0,1.15fr) minmax(0,1fr) minmax(0,.9fr)}.purchase-quantity-card{grid-column:auto}}\n@media(max-width:1100px){.layout>.card{height:auto}.purchase-quantity-card{grid-column:1/-1}}\n@media(max-width:760px){.layout{grid-template-columns:minmax(0,1fr)}.purchase-quantity-card{grid-column:auto}.layout .form-card,.layout .purchase-quantity-card,.layout .result-head{padding:20px}}\n</style><main class=\"shell\">\n<header class=\"top\"><div class=\"brand\"><span class=\"mark\" aria-hidden=\"true\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" width=\"25\" height=\"25\"><rect x=\"4\" y=\"2.5\" width=\"16\" height=\"19\" rx=\"3\"/><path d=\"M8 6.5h8v3H8zM8 13h.01M12 13h.01M16 13h.01M8 17h.01M12 17h.01M16 17h.01\"/></svg></span><span>محاسبه‌گر اوراق<small>بازده تا سررسید و سود روزانه</small></span></div><div class=\"top-actions\"><span class=\"badge\">تقویم شمسی</span></div></header>\n<nav class=\"calculator-tabs\" role=\"tablist\" aria-label=\"بخش‌های محاسبه‌گر\"><button type=\"button\" class=\"calculator-tab active\" data-calculator-panel=\"yield\" role=\"tab\" aria-selected=\"true\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M4 19V5m0 14h16M7 15l4-4 3 2 5-6M16 7h3v3\"/></svg><span>سود روزانه و بازده تا سررسید</span></button><button type=\"button\" class=\"calculator-tab\" data-calculator-panel=\"fees\" role=\"tab\" aria-selected=\"false\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><rect x=\"4\" y=\"3\" width=\"16\" height=\"18\" rx=\"3\"/><path d=\"M8 7h8M8 12h2m4 0h2M8 16h2m4 0h2\"/></svg><span>محاسبه کارمزد</span></button></nav><section id=\"yieldPanel\" class=\"calculator-panel\"><section class=\"intro\"><h1>سود روزانه و بازده تا سررسید</h1><p>ابتدا جدول‌های اوراق را بسازید. برای مشاهده سود انباشته، تاریخ خرید را وارد کنید.</p></section>\n<div class=\"layout\"><form id=\"terms\" class=\"card form-card\"><h2 class=\"section-title\">۱ · مشخصات اوراق</h2><p class=\"section-desc\">برای اوراق بدون کوپن نرخ را صفر بگذارید.</p><div class=\"field lookup-mode\"><label for=\"symbolMode\">روش ورود اطلاعات</label><select id=\"symbolMode\"><option value=\"auto\">جست‌وجو در پایگاه داده اوراق</option><option value=\"manual\">ورود دستی</option></select></div><div id=\"symbolLookup\" class=\"field symbol-lookup\"><label for=\"symbolSearch\">جست‌وجوی نماد اوراق</label><div class=\"symbol-search-wrap\"><input id=\"symbolSearch\" type=\"search\" autocomplete=\"off\" role=\"combobox\" aria-autocomplete=\"list\" aria-expanded=\"false\" aria-controls=\"symbolOptions\" placeholder=\"نام نماد را وارد کنید\"><div id=\"symbolOptions\" class=\"symbol-suggestions\" role=\"listbox\" hidden></div></div><small id=\"symbolStatus\" role=\"status\" aria-live=\"polite\">نام نماد را وارد و انتخاب کنید.</small></div><div class=\"grid\">\n<div class=\"field\"><label for=\"issue\">تاریخ انتشار</label><input id=\"issue\" class=\"ltr\" value=\"\" placeholder=\"1402/01/01\" required><small>سال / ماه / روز</small></div>\n<div class=\"field\"><label for=\"maturity\">تاریخ سررسید</label><input id=\"maturity\" class=\"ltr\" value=\"\" placeholder=\"1405/01/01\" required><small>سال / ماه / روز</small></div>\n<div class=\"field\"><label for=\"face\">ارزش اسمی (ریال)</label><input id=\"face\" class=\"ltr\" inputmode=\"decimal\" value=\"\" required></div>\n<div class=\"field\"><label for=\"rate\">نرخ سود سالانه (درصد)</label><input id=\"rate\" class=\"ltr\" inputmode=\"decimal\" value=\"\" required></div>\n<div class=\"field\"><label for=\"months\">فاصله پرداخت کوپن</label><select id=\"months\"><option value=\"\">انتخاب کنید</option><option value=\"1\">ماهانه</option><option value=\"2\">هر ۲ ماه</option><option value=\"3\">هر ۳ ماه</option><option value=\"4\">هر ۴ ماه</option><option value=\"6\">هر ۶ ماه</option><option value=\"12\">سالانه</option></select></div>\n</div><button class=\"button\">ساخت جدول‌های اوراق</button><div class=\"error\" role=\"alert\" id=\"error\"></div>\n<div class=\"meta\"><span>مبنای سال: ۳۶۵ / ۳۶۶ روز</span><span>سود انباشته تا روز پرداخت</span></div></form>\n<aside class=\"card result\"><form class=\"result-head\" id=\"trade\"><b>۲ · خرید و بازده (YTM)</b><div class=\"grid\">\n<div class=\"field\"><label for=\"purchase\">تاریخ خرید</label><input id=\"purchase\" class=\"ltr\" value=\"\" placeholder=\"1403/04/15\"><small>سال / ماه / روز</small></div>\n<div class=\"field\"><label for=\"price\">قیمت خرید (ریال)</label><input id=\"price\" class=\"ltr\" inputmode=\"decimal\" value=\"\"></div>\n</div>\n<div class=\"field\"><label for=\"priceType\">نوع قیمت خرید</label><select id=\"priceType\"><option value=\"clean\">قیمت پاک (بدون سود انباشته)</option><option value=\"dirty\">قیمت کثیف (با سود انباشته)</option></select></div>\n<button class=\"button\">محاسبه بازده</button><div class=\"yield\" id=\"yield\">—</div><p id=\"message\" role=\"status\"></p></form><div class=\"result-body\" aria-live=\"polite\">\n<div class=\"row\">سود انباشته در تاریخ خرید<strong id=\"accrued\">—</strong></div>\n<div class=\"row\">قیمت با سود انباشته<strong id=\"dirty\">—</strong></div>\n<div class=\"row\">قیمت پاک<strong id=\"clean\">—</strong></div>\n<div class=\"meta\"><span>بازده مؤثر سالانه</span><span>تنزیل: ۳۶۵ روز</span></div></div></aside>\n<section class=\"card purchase-quantity-card\" aria-labelledby=\"purchaseQuantityTitle\"><h2 id=\"purchaseQuantityTitle\" class=\"section-title\">۳ · تعداد خرید</h2><p class=\"section-desc\">بودجه را وارد کنید تا تعداد قابل خرید با قیمت شامل سود انباشته محاسبه شود.</p><div class=\"field\"><label for=\"purchaseBudget\">مبلغ بودجه (ریال)</label><input id=\"purchaseBudget\" class=\"ltr\" inputmode=\"decimal\" autocomplete=\"off\" placeholder=\"مبلغ را وارد کنید\"></div><div class=\"purchase-quantity-result\" aria-live=\"polite\"><div class=\"row\">قیمت هر ورقه با سود انباشته<strong id=\"purchaseUnitPrice\">—</strong></div><div class=\"row purchase-quantity-total\">تعداد قابل خرید<strong id=\"purchaseQuantity\">—</strong></div><div class=\"row\">مبلغ کل خرید<strong id=\"purchaseTotal\">—</strong></div><div class=\"row\">مانده بودجه<strong id=\"purchaseRemaining\">—</strong></div></div><p id=\"purchaseQuantityStatus\" class=\"purchase-quantity-status\" role=\"status\">ابتدا بازده را محاسبه کنید.</p><p class=\"purchase-quantity-note\">تعداد به پایین گرد می‌شود؛ کارمزد در این محاسبه لحاظ نشده است.</p></section></div>\n\n<section class=\"card schedule\"><h2>جریان‌های نقدی آینده</h2><p id=\"scope\"></p><div class=\"scroll\"><table><thead><tr><th>شروع دوره</th><th>پرداخت</th><th>روزهای دوره</th><th>سود دوره</th><th>اصل</th><th>جمع دریافتی</th></tr></thead><tbody id=\"cashflows\"></tbody></table></div></section>\n<section class=\"card schedule\"><h2>جدول سود روزانه</h2><p>طبق نمونه، روز انتشار و دو روز بعد صفر است؛ روز سوم سود سه روز ثبت می‌شود. روز پرداخت، مبلغ کامل کوپن و از فردای آن سود دوره جدید نمایش داده می‌شود.</p>\n<button id=\"excel\" type=\"button\" class=\"jump\" style=\"background:#087f6b;color:white;margin-bottom:10px\">دانلود اکسل سود روزانه و جریان‌های نقدی</button>\n<a id=\"excelLink\" class=\"jump\" hidden>دریافت فایل اکسل</a>\n<span id=\"excelStatus\" role=\"status\"></span>\n<button id=\"jump\" class=\"jump\">نمایش ردیف خرید</button> <span id=\"status\"></span>\n<div class=\"scroll\" id=\"viewport\"><table><thead><tr><th>تاریخ شمسی</th><th>سود روزشمار انباشته</th><th>روز دوره</th><th>مبنای سالانه</th><th>کوپن پرداختی</th></tr></thead><tbody id=\"daily\"></tbody></table></div></section><section class=\"card fee-card\"><h2 class=\"section-title\">ارسال اطلاعات</h2><pre id=\"sendPreview\" class=\"send-preview\" aria-label=\"متن ارسالی\"></pre><button id=\"sendInformation\" type=\"button\" class=\"button\">ارسال اطلاعات</button><p id=\"sendStatus\" role=\"status\" aria-live=\"polite\"></p></section></section><section id=\"feePanel\" class=\"calculator-panel\" hidden>\n<div class=\"intro\"><h1>محاسبه کارمزد خرید و فروش</h1><p>ضریب هر ردیف به درصد ارزش معامله وارد می‌شود. سقف خالی یعنی بدون سقف.</p></div>\n<section class=\"card fee-card\"><h2 class=\"section-title\">ضرایب و سقف کارمزد</h2><p class=\"section-desc\">مقادیر را مطابق قرارداد و تعرفه موردنظر وارد کنید؛ ضریب صفر یعنی بدون کارمزد.</p><div class=\"scroll fee-table\"><table><thead><tr><th>عنوان</th><th>ضریب خرید (٪)</th><th>سقف خرید (ریال)</th><th>ضریب فروش (٪)</th><th>سقف فروش (ریال)</th></tr></thead><tbody id=\"feeRates\"></tbody></table></div><div class=\"fee-save-actions\"><button id=\"feeSave\" class=\"button\" type=\"button\">ذخیره ضرایب و سقف‌ها</button><button id=\"feeReload\" class=\"button\" type=\"button\">دریافت مجدد ضرایب</button><p id=\"feeSaveStatus\" class=\"fee-hint\" role=\"status\" aria-live=\"polite\">در حال دریافت ضرایب مشترک از سرور…</p></div></section>\n<form id=\"feeForm\" class=\"card fee-card\"><h2 class=\"section-title\">جزئیات معامله</h2><div class=\"grid fee-inputs\"><div class=\"field\"><label for=\"feeSide\">نوع معامله</label><select id=\"feeSide\"><option value=\"buy\">خرید</option><option value=\"sell\">فروش</option></select></div><div class=\"field\"><label for=\"feeQuantity\">تعداد اوراق</label><input id=\"feeQuantity\" inputmode=\"numeric\" required></div><div class=\"field\"><label for=\"feePrice\">قیمت پاک هر ورقه (ریال)</label><input id=\"feePrice\" inputmode=\"decimal\" required></div><div class=\"field\"><label for=\"feeAccrued\">سود انباشته هر ورقه (ریال)</label><input id=\"feeAccrued\" inputmode=\"decimal\" value=\"0\" required></div></div><button class=\"button\" type=\"submit\">محاسبه کارمزد و مبلغ معامله</button><p id=\"feeError\" class=\"fee-error\" role=\"status\"></p><div id=\"feeResult\" class=\"fee-result\" aria-live=\"polite\" hidden><div class=\"row\"><span>ارزش معامله</span><strong id=\"feeGross\"></strong></div><div class=\"row\"><span>جمع سود انباشته</span><strong id=\"feeAccruedTotal\"></strong></div><div id=\"feeBreakdown\"></div><div class=\"row\"><span>جمع کارمزد</span><strong id=\"feeTotal\"></strong></div><div class=\"row fee-final\"><span id=\"feeFinalLabel\"></span><strong id=\"feeFinal\"></strong></div></div></form>\n</section>\n</main>";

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
let book,chosen,purchaseDirtyPrice=null;
const cells=values=>values.map(value=>'<td><bdi>'+value+'</bdi></td>').join('');
function showFlows(flows,title){
  exportFlows=flows;
  field('excel').disabled=false;
  field('scope').textContent=title;
  field('cashflows').innerHTML=flows.map(flow=>'<tr>'+cells([dateText(flow.start),dateText(flow.date),fmt((flow.date-flow.start)/dayMs),fmt(flow.coupon),fmt(flow.principal),fmt(flow.amount)])+'</tr>').join('');
}
function clearTrade(){
  purchaseDirtyPrice=null;updatePurchaseQuantity();
  for(const id of ['yield','accrued','dirty','clean'])field(id).textContent='—';
  field('yield').title='';
  field('sendStatus').textContent='';
  field('sendPreview').textContent='';
  field('message').textContent='';
  chosen?.classList.remove('selected');
  chosen=null;
  field('jump').disabled=true;
}
function updatePurchaseQuantity(){
  const ids=['purchaseUnitPrice','purchaseQuantity','purchaseTotal','purchaseRemaining'];
  for(const id of ids)field(id).textContent='—';
  if(!(Number.isFinite(purchaseDirtyPrice)&&purchaseDirtyPrice>0)){
    field('purchaseQuantityStatus').textContent='ابتدا بازده را محاسبه کنید.';return;
  }
  field('purchaseUnitPrice').textContent=money(purchaseDirtyPrice);
  const raw=field('purchaseBudget').value.trim();
  if(!raw){field('purchaseQuantityStatus').textContent='مبلغ بودجه را وارد کنید.';return;}
  const normalized=raw.replace(/[۰-۹]/g,character=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(character)).replace(/[٠-٩]/g,character=>'٠١٢٣٤٥٦٧٨٩'.indexOf(character)).replace(/[٬،,\s]/g,'').replace('٫','.');
  const budget=Number(normalized);
  if(!normalized||!Number.isFinite(budget)||budget<0||budget>Number.MAX_SAFE_INTEGER){field('purchaseQuantityStatus').textContent='مبلغ بودجه معتبر و نامنفی وارد کنید.';return;}
  let quantity=Math.floor(budget/purchaseDirtyPrice);
  if(!Number.isSafeInteger(quantity)){field('purchaseQuantityStatus').textContent='مبلغ خارج از محدوده محاسبه است.';return;}
  while(quantity>0&&quantity*purchaseDirtyPrice>budget)quantity--;
  const total=quantity*purchaseDirtyPrice,remaining=Math.max(0,budget-total);
  field('purchaseQuantity').textContent=new Intl.NumberFormat('fa-IR').format(quantity)+' ورقه';
  field('purchaseTotal').textContent=money(total);
  field('purchaseRemaining').textContent=money(remaining);
  field('purchaseQuantityStatus').textContent=quantity?'تعداد بر اساس قیمت هر ورقه در تاریخ خرید محاسبه شد.':'با این بودجه خرید یک ورقه امکان‌پذیر نیست.';
}
field('purchaseBudget').addEventListener('input',updatePurchaseQuantity);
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
    purchaseDirtyPrice=dirty;updatePurchaseQuantity();
    refreshSendPreview();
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
    'نماد: '+(field('symbolSearch').value.trim()||'—'),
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
function refreshSendPreview(){field('sendPreview').textContent=baleText();}
field('sendInformation').addEventListener('click',async()=>{
  const text=baleText();if(!text){field('sendStatus').textContent='ابتدا بازده را محاسبه کنید.';return;}
  const button=field('sendInformation');button.disabled=true;field('sendStatus').textContent='در حال آماده‌سازی ارسال…';
  try{
    const response=await fetch('/api/calculator-message/settings',{cache:'no-store'});const settings=await response.json();if(!response.ok)throw Error(settings.message);
    if(settings.channel==='sms'){
      if(!settings.smsPhone)throw Error('شماره گیرنده پیامک را در تنظیمات وارد کنید.');
      location.href='sms:'+settings.smsPhone+'?body='+encodeURIComponent(text);
      field('sendStatus').textContent='متن برای برنامه پیامک آماده شد؛ ارسال نهایی را در برنامه پیامک انجام دهید.';
    }else{
      const result=await fetch('/api/calculator-message/send',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text})});const payload=await result.json();if(!result.ok)throw Error(payload.message);
      field('sendStatus').textContent='اطلاعات به بله ارسال شد.';
    }
  }catch(error){field('sendStatus').textContent=error.message||'ارسال انجام نشد.';}finally{button.disabled=false;}
});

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
let symbolEntries=[],symbolActive=-1;
function calculatorSymbols(){
  const unique=new Map();
  for(const row of (window.bondDatabaseItems||[])){
    const symbol=canonicalBondSymbol(row)||row.symbol, key=normalizedKey(symbol);
    const existing=unique.get(key);
    if(!existing||(!existing.row.isManual&&row.isManual))unique.set(key,{symbol,row});
  }
  return [...unique.values()];
}
function closeCalculatorSuggestions(){symbolOptions.hidden=true;symbolSearch.setAttribute('aria-expanded','false');symbolSearch.removeAttribute('aria-activedescendant');symbolActive=-1;}
function refreshCalculatorSymbols(){
  const query=normalizedKey(symbolSearch.value);
  symbolEntries=calculatorSymbols().map(item=>({item,keys:[item.symbol,item.row.name,...(item.row.aliases||[])].map(normalizedKey)}))
    .filter(entry=>!query||entry.keys.some(key=>key.includes(query)))
    .sort((left,right)=>Number(right.keys[0].startsWith(query))-Number(left.keys[0].startsWith(query))||left.item.symbol.localeCompare(right.item.symbol,'fa'))
    .slice(0,60).map(entry=>entry.item);
  symbolOptions.replaceChildren();symbolActive=-1;
  if(!symbolEntries.length){const empty=document.createElement('div');empty.className='symbol-suggestion-empty';empty.textContent='نمادی پیدا نشد.';symbolOptions.appendChild(empty);}
  symbolEntries.forEach((item,index)=>{const option=document.createElement('button');option.type='button';option.id='calculator-symbol-option-'+index;option.className='symbol-suggestion';option.setAttribute('role','option');option.setAttribute('aria-selected','false');const title=document.createElement('b');title.textContent=item.symbol;const name=document.createElement('small');name.textContent=item.row.name||'اوراق بدهی';option.append(title,name);option.addEventListener('pointerdown',event=>event.preventDefault());option.addEventListener('click',()=>chooseCalculatorSymbol(item));symbolOptions.appendChild(option);});
  symbolOptions.hidden=false;symbolSearch.setAttribute('aria-expanded','true');return symbolEntries;
}
function chooseCalculatorSymbol(item){
  clearTimeout(symbolTimer);const request=++symbolRequest;clearCalculatorTerms();symbolSearch.value=item.symbol;closeCalculatorSuggestions();loadCalculatorSymbol(item,request);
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
  if(request!==symbolRequest||symbolMode.value!=='auto')return;
  const stillSelected=()=>request===symbolRequest&&symbolMode.value==='auto'&&normalizedKey(symbolSearch.value)===normalizedKey(item.symbol);
  const applySource=source=>{
    const issue=calculatorDate(apiField(source,['issueDate','issue_date','issuanceDate']));
    const maturity=calculatorDate(apiField(source,['maturityDate','maturity_date','maturity']));
    const face=apiNumber(apiField(source,['faceValue','face_value','nominalValue']));
    const rate=apiNumber(apiField(source,['couponRate','coupon_rate','interestRate']));
    const months=apiNumber(apiField(source,['couponIntervalMonths','coupon_interval_months']));
    let changed=false;
    const fill=(id,value)=>{if(value!==''&&!field(id).value){field(id).value=String(value);changed=true;}};
    fill('issue',issue);fill('maturity',maturity);
    if(face!==null&&face>0)fill('face',face);
    if(rate!==null&&rate>=0)fill('rate',rate);
    if(months!==null&&[1,2,3,4,6,12].includes(months))fill('months',months);
    if(changed)resetBook();
  };
  const missingFields=()=>{
    const missing=[];
    if(!field('issue').value)missing.push('تاریخ انتشار');
    if(!field('maturity').value)missing.push('تاریخ سررسید');
    if(!field('face').value)missing.push('ارزش اسمی');
    if(field('rate').value==='')missing.push('نرخ سود');
    if(field('rate').value!=='0'&&!field('months').value)missing.push('فاصله پرداخت کوپن');
    return missing;
  };
  applySource(item.row);
  if(!missingFields().length){symbolStatus.textContent='مشخصات '+item.symbol+' از پایگاه داده دریافت شد.';return;}
  symbolStatus.textContent='مشخصات ثبت‌شده نمایش داده شد؛ در حال بررسی اطلاعات تکمیلی فرابورس…';
  let unavailable=false;
  try{
    const response=await fetch('/api/ifb/instrument?symbol='+encodeURIComponent(item.symbol),{cache:'no-store'});
    const data=await response.json();
    if(!response.ok||!data.success||normalizedKey(data.symbol)!==normalizedKey(item.symbol))throw new Error('unavailable');
    if(!stillSelected())return;
    applySource(data);
  }catch(error){unavailable=true;}
  if(!stillSelected())return;
  const missing=missingFields();
  symbolStatus.textContent=missing.length
    ? (unavailable?'اطلاعات تکمیلی فرابورس در دسترس نیست؛ ':'در اطلاعات ثبت‌شده موجود نیست: ')+missing.join('، ')+'؛ لطفاً دستی تکمیل کنید.'
    : 'مشخصات '+item.symbol+' دریافت شد.';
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
symbolSearch.addEventListener('blur',()=>setTimeout(closeCalculatorSuggestions,120));
symbolSearch.addEventListener('keydown',event=>{
  if(event.key==='Escape'){closeCalculatorSuggestions();return;}
  if(event.key==='ArrowDown'||event.key==='ArrowUp'){
    event.preventDefault();if(symbolOptions.hidden)refreshCalculatorSymbols();if(!symbolEntries.length)return;
    symbolActive=(symbolActive+(event.key==='ArrowDown'?1:-1)+symbolEntries.length)%symbolEntries.length;
    [...symbolOptions.querySelectorAll('[role="option"]')].forEach((option,index)=>option.setAttribute('aria-selected',String(index===symbolActive)));
    const active=symbolOptions.querySelector('#calculator-symbol-option-'+symbolActive);if(active){symbolSearch.setAttribute('aria-activedescendant',active.id);active.scrollIntoView({block:'nearest'});}return;
  }
  if(event.key==='Enter'&&!symbolOptions.hidden&&symbolActive>=0){event.preventDefault();chooseCalculatorSymbol(symbolEntries[symbolActive]);}
});
window.addEventListener('bond-database-updated',()=>{if(root.activeElement===symbolSearch)refreshCalculatorSymbols();});
symbolMode.addEventListener('change',()=>{
  ++symbolRequest;
  clearTimeout(symbolTimer);
  field('symbolLookup').hidden=symbolMode.value!=='auto';
  symbolSearch.value='';
  clearCalculatorTerms();
  symbolStatus.textContent='نام نماد را وارد و انتخاب کنید.';
});

const feeStorageKey='fintelmp_fee_rates_v1';
const feeNames=['کارگزاری','سازمان بورس','سپرده‌گذاری','رایان بورس','مدیریت فناوری','مالیات'];
let feeRows=feeNames.map(name=>({name,buyRate:'',buyCap:'',sellRate:'',sellCap:''}));
let feeRevision=0,feeReady=false,feeDirty=false,feeLoading=false;
let oldFeeDraft=null;
try{const saved=JSON.parse(localStorage.getItem(feeStorageKey)||'null');if(Array.isArray(saved)&&saved.length===feeNames.length)oldFeeDraft=feeRows.map((row,index)=>({...row,...saved[index]}));}catch(error){}
function feeNumeric(value){const text=String(value??'').replace(/[۰-۹]/g,char=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(char)).replace(/[٠-٩]/g,char=>'٠١٢٣٤٥٦٧٨٩'.indexOf(char)).replace(/[٬،,\s]/g,'').replace('٫','.');return text===''?NaN:Number(text);}
function invalidateFee(){field('feeResult').hidden=true;field('feeError').textContent='';}
function drawFeeRows(){
  const body=field('feeRates');body.replaceChildren();
  feeRows.forEach((row,index)=>{const tr=document.createElement('tr');for(const key of ['name','buyRate','buyCap','sellRate','sellCap']){const td=document.createElement('td'),input=document.createElement('input');input.value=row[key];input.setAttribute('aria-label',feeNames[index]+' '+({'name':'عنوان','buyRate':'ضریب خرید','buyCap':'سقف خرید','sellRate':'ضریب فروش','sellCap':'سقف فروش'}[key]));if(key!=='name')input.inputMode='decimal';input.addEventListener('input',()=>{feeRows[index][key]=input.value;feeDirty=true;invalidateFee();field('feeSaveStatus').textContent='تغییرات جدید هنوز روی سرور ذخیره نشده‌اند.';});td.appendChild(input);tr.appendChild(td);}body.appendChild(tr);});
}
function setFeeInputsDisabled(disabled){for(const input of field('feeRates').querySelectorAll('input'))input.disabled=disabled;}
field('feeSave').addEventListener('click',async()=>{
  for(const row of feeRows){
    if(!row.name.trim()){field('feeSaveStatus').textContent='عنوان همه ردیف‌ها را وارد کنید.';return;}
    for(const key of ['buyRate','buyCap','sellRate','sellCap']){
      const text=String(row[key]).trim();if(!text)continue;
      const value=feeNumeric(text);
      if(!Number.isFinite(value)||value<0||(key.endsWith('Rate')&&value>100)){
        field('feeSaveStatus').textContent='ضریب‌ها باید بین صفر تا ۱۰۰ و سقف‌ها عدد نامنفی باشند.';return;
      }
    }
  }
  if(!feeReady){field('feeSaveStatus').textContent='ابتدا ضرایب مشترک را از سرور دریافت کنید.';return;}
  const button=field('feeSave');button.disabled=true;field('feeReload').disabled=true;setFeeInputsDisabled(true);field('feeSaveStatus').textContent='در حال ذخیره روی سرور…';
  try{
    const response=await fetch('/api/shared-fee-settings',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({rows:feeRows,revision:feeRevision})});
    const data=await response.json();if(!response.ok)throw Error(data.message||'ذخیره در سرور انجام نشد.');
    feeRows=data.rows;feeRevision=data.revision;feeDirty=false;drawFeeRows();
    field('feeSaveStatus').textContent='ضرایب در سرور ذخیره شدند و برای همه کاربران قابل مشاهده‌اند.';
  }catch(error){field('feeSaveStatus').textContent=error.message||'ارتباط با سرور برقرار نشد؛ تغییرات ذخیره نشده‌اند.';}
  finally{button.disabled=false;field('feeReload').disabled=false;setFeeInputsDisabled(false);}
});
async function loadSharedFees(force=false){
  if(feeLoading)return;
  if(feeDirty&&!force)return;
  if(feeDirty&&force&&!confirm('تغییرات ذخیره‌نشده کنار گذاشته و ضرایب سرور دریافت شوند؟'))return;
  feeLoading=true;field('feeReload').disabled=true;field('feeSave').disabled=true;setFeeInputsDisabled(true);
  field('feeSaveStatus').textContent='در حال دریافت ضرایب مشترک از سرور…';
  try{
    const response=await fetch('/api/shared-fee-settings',{cache:'no-store'});const data=await response.json();
    if(!response.ok)throw Error(data.message||'دریافت ضرایب انجام نشد.');
    feeRevision=data.revision;feeReady=true;feeDirty=false;
    if(Array.isArray(data.rows)&&data.rows.length===feeNames.length){feeRows=data.rows;field('feeSaveStatus').textContent='ضرایب مشترک از سرور دریافت شدند.';}
    else if(oldFeeDraft){feeRows=oldFeeDraft;feeDirty=true;field('feeSaveStatus').textContent='مقادیر قبلی این مرورگر بازیابی شدند؛ برای اشتراک با کاربران، دکمه ذخیره را بزنید.';}
    else{feeRows=feeNames.map(name=>({name,buyRate:'',buyCap:'',sellRate:'',sellCap:''}));field('feeSaveStatus').textContent='هنوز ضرایب مشترکی ثبت نشده است.';}
    drawFeeRows();invalidateFee();
  }catch(error){field('feeSaveStatus').textContent=error.message||'دریافت از سرور انجام نشد؛ دوباره تلاش کنید.';}
  finally{feeLoading=false;field('feeReload').disabled=false;field('feeSave').disabled=false;setFeeInputsDisabled(false);}
}
field('feeReload').addEventListener('click',()=>loadSharedFees(true));
function calculateFees(){
  invalidateFee();
  const quantity=feeNumeric(field('feeQuantity').value),price=feeNumeric(field('feePrice').value),accrued=feeNumeric(field('feeAccrued').value),side=field('feeSide').value;
  if(!Number.isSafeInteger(quantity)||quantity<=0||!Number.isFinite(price)||price<=0||!Number.isFinite(accrued)||accrued<0){field('feeError').textContent='تعداد صحیح مثبت، قیمت مثبت و سود انباشته نامنفی وارد کنید.';return;}
  const gross=quantity*price,accruedTotal=quantity*accrued;
  if(!Number.isSafeInteger(Math.round(gross))||!Number.isSafeInteger(Math.round(accruedTotal))){field('feeError').textContent='مبلغ معامله بیش از محدوده قابل محاسبه است.';return;}
  let total=0;const values=[];
  for(const row of feeRows){
    const rate=feeNumeric(row[side+'Rate']),capRaw=String(row[side+'Cap']).trim(),cap=capRaw?feeNumeric(capRaw):null;
    if(!row.name.trim()||!Number.isFinite(rate)||rate<0||rate>100||(cap!==null&&(!Number.isFinite(cap)||cap<0))){field('feeError').textContent='عنوان و ضریب معتبر همه ردیف‌های '+(side==='buy'?'خرید':'فروش')+' را وارد کنید؛ سقف باید نامنفی باشد.';return;}
    const amount=Math.round(Math.min(gross*rate/100,cap===null?Infinity:cap));
    if(!Number.isSafeInteger(amount)){field('feeError').textContent='کارمزد خارج از محدوده قابل محاسبه است.';return;}
    total+=amount;values.push({name:row.name,amount});
  }
  const final=Math.round(gross+accruedTotal+(side==='buy'?total:-total));
  if(!Number.isSafeInteger(final)||final<0){field('feeError').textContent='مبلغ نهایی معتبر نیست؛ ضرایب را بررسی کنید.';return;}
  field('feeGross').textContent=money(gross);field('feeAccruedTotal').textContent=money(accruedTotal);field('feeTotal').textContent=money(total);field('feeFinal').textContent=money(final);field('feeFinalLabel').textContent=side==='buy'?'مبلغ پرداختی':'مبلغ دریافتی';
  const breakdown=field('feeBreakdown');breakdown.replaceChildren();for(const value of values){const row=document.createElement('div'),label=document.createElement('span'),amount=document.createElement('strong');row.className='row';label.textContent=value.name;amount.textContent=money(value.amount);row.append(label,amount);breakdown.appendChild(row);}field('feeResult').hidden=false;
}
field('feeForm').addEventListener('input',invalidateFee);field('feeForm').addEventListener('submit',event=>{event.preventDefault();calculateFees();});
for(const button of root.querySelectorAll('[data-calculator-panel]'))button.addEventListener('click',()=>{for(const tab of root.querySelectorAll('[data-calculator-panel]')){const active=tab===button;tab.classList.toggle('active',active);tab.setAttribute('aria-selected',String(active));}field('yieldPanel').hidden=button.dataset.calculatorPanel!=='yield';field('feePanel').hidden=button.dataset.calculatorPanel!=='fees';if(button.dataset.calculatorPanel==='fees'&&feeReady&&!feeDirty)loadSharedFees();});
drawFeeRows();
loadSharedFees();

resetBook();

})();
