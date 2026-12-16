(() => {
const form=document.getElementById('calculatorMessageSettings');if(!form)return;
const status=document.getElementById('calcMessageSettingsStatus');
async function loadSettings(){
  const response=await fetch('/api/calculator-message/settings',{cache:'no-store'});const data=await response.json();if(!response.ok)throw Error(data.message);
  document.getElementById('calcMessageChannel').value=data.channel;document.getElementById('calcBaleChatId').value=data.chatId;document.getElementById('calcSmsPhone').value=data.smsPhone;
  document.getElementById('calcBaleTokenState').textContent=data.hasToken?'توکن ربات ذخیره شده است.':'توکن ذخیره نشده است.';
}
form.addEventListener('submit',async event=>{event.preventDefault();status.textContent='در حال ذخیره…';
  try{const response=await fetch('/api/calculator-message/settings',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({channel:document.getElementById('calcMessageChannel').value,chatId:document.getElementById('calcBaleChatId').value,botToken:document.getElementById('calcBaleToken').value,smsPhone:document.getElementById('calcSmsPhone').value})});const data=await response.json();if(!response.ok)throw Error(data.message);document.getElementById('calcBaleToken').value='';await loadSettings();status.textContent='تنظیمات ذخیره شد.';}catch(error){status.textContent=error.message||'ذخیره تنظیمات انجام نشد.';}
});
loadSettings().catch(error=>{status.textContent=error.message||'دریافت تنظیمات ناموفق بود.';});
})();
