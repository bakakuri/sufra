/* auth: sign in, sign up, password reset, onboarding (13+, birthday) */
const CITIES=['თბილისი','ბათუმი','ქუთაისი','რუსთავი','გორი','ზუგდიდი','ფოთი','ხაშური','სამტრედია','სენაკი','ზესტაფონი','მარნეული','თელავი','ახალციხე','ქობულეთი','ოზურგეთი','კასპი','ჭიათურა','წყალტუბო','საგარეჯო','გარდაბანი','ბორჯომი','ტყიბული','ხონი','ბოლნისი','ახალქალაქი','გურჯაანი','მცხეთა','ყვარელი','ახმეტა','ლაგოდეხი','სიღნაღი','ამბროლაური','მესტია','სტეფანწმინდა'];
function authErr(e){const m=String(e?.message||e||'');
 if(/Invalid login credentials/i.test(m))return 'ელფოსტა ან პაროლი არასწორია';
 if(/Email not confirmed/i.test(m))return 'ჯერ დაადასტურე ელფოსტა. ბმული ფოსტაში გამოგიგზავნეთ';
 if(/already registered|already been registered/i.test(m))return 'ეს ელფოსტა უკვე დარეგისტრირებულია. შედი ან აღადგინე პაროლი';
 if(/Password should|at least/i.test(m))return 'პაროლი მინიმუმ 8 სიმბოლო უნდა იყოს';
 if(/rate limit|too many/i.test(m))return 'ძალიან ბევრი მცდელობა. სცადე ცოტა ხანში';
 if(/invalid.*email|Unable to validate email/i.test(m))return 'ელფოსტის მისამართი არასწორია';
 return errMsg(e)}
/* someone who came by a friend's link is greeted as invited, and starts on the sign-up form */
const authInvited=()=>!!(store.get('pendinv',null)||store.get('pendjoin',null));
const AUTHF=[['users','კლასისა და კურსის ჯგუფები: შენები ერთ ადგილას'],['cal','ლექციების ცხრილი, გამოცდები, კონსპექტები'],['msg','ჩატი, ისტორიები, კლიპები'],['dice','ნარდი, ჯოკერი, დომინო მეგობრებთან']];
/* the sign-in screens as the app's: the mark and the name in a row, the line under it, then the form straight on the page */
function authShell(inner,feats,cls=''){const el=$('#auth');el.hidden=false;const b=$('#boot');if(b)b.remove();
 el.innerHTML=`<div class="auth-in aapp ${cls}">${cls==='aon'?'':`<div class="aapp-brand"><span class="logo">${kLogo()}</span><p>კლასელები, კურსელები და მეგობრები ერთ ადგილას</p></div>`}${feats&&authInvited()?`<div class="auth-inv" role="note"><span aria-hidden="true">🎁</span><span><b>მეგობარი გიწვევს Peera-ზე</b><small id="auth_gift">დარეგისტრირდი და შენებს აქ ნახავ</small></span></div>`:''}<div class="aapp-body">${inner}</div></div>`}
const aFld=(id,icn,ph,attrs='')=>`<label class="afld">${ic(icn)}<input id="${id}" placeholder="${ph}" aria-label="${ph}" ${attrs}>${id==='a_p'?`<button type="button" class="afeye" data-a="afeye" aria-label="პაროლის ჩვენება">${ic('eye')}</button>`:''}</label>`;
A.afeye=t=>{const i=$('#a_p');if(!i)return;const on=i.type==='password';i.type=on?'text':'password';t.innerHTML=ic(on?'eyeoff':'eye');t.setAttribute('aria-label',on?'პაროლის დამალვა':'პაროლის ჩვენება')};
function showAuth(mode='in',user){if(mode==='in'&&!user&&authInvited())mode='up';
 if(mode==='reset'){authShell(`<h2>პაროლის აღდგენა</h2><p class="note">შეიყვანე ელფოსტა და გამოგიგზავნით ბმულს ახალი პაროლისთვის.</p><form class="form0" id="af"><label class="fld">ელფოსტა<input id="a_e" type="email" autocomplete="email" required></label><p class="aerr" id="aerr" role="alert"></p><button class="btn wide">ბმულის გაგზავნა</button></form><button class="trb" data-a="authmode" data-m="in">შესვლაზე დაბრუნება</button>`);
  $('#af').onsubmit=async e=>{e.preventDefault();const b=$('#af button');b.disabled=true;try{const{error}=await sb.auth.resetPasswordForEmail($('#a_e').value.trim(),{redirectTo:location.origin});if(error)throw error;$('#aerr').textContent='ბმული გაიგზავნა. შეამოწმე ფოსტა, სპამის საქაღალდეც.';$('#aerr').classList.add('ok')}catch(x){$('#aerr').textContent=authErr(x)}b.disabled=false};return}
 if(mode==='newpass'){authShell(`<h2>ახალი პაროლი</h2><form class="form0" id="af"><label class="fld">ახალი პაროლი<input id="a_p" type="password" minlength="8" autocomplete="new-password" required></label><p class="aerr" id="aerr" role="alert"></p><button class="btn wide">შენახვა</button></form>`);
  $('#af').onsubmit=async e=>{e.preventDefault();try{const{error}=await sb.auth.updateUser({password:$('#a_p').value});if(error)throw error;toast('პაროლი შეიცვალა');afterLogin()}catch(x){$('#aerr').textContent=authErr(x)}};return}
 const up=mode==='up';
 authShell(`<div class="aseg" role="tablist"><button data-a="authmode" data-m="in" aria-pressed="${!up}">შესვლა</button><button data-a="authmode" data-m="up" aria-pressed="${up}">რეგისტრაცია</button></div>
 <form class="form0 aform" id="af">${up?aFld('a_n','user','სახელი','autocomplete="name" maxlength="60" required'):''}
 ${aFld('a_e','mail','ელფოსტა','type="email" autocomplete="email" required')}
 ${aFld('a_p','lock','პაროლი',`type="password" minlength="8" autocomplete="${up?'new-password':'current-password'}" required`)}
 <p class="aerr" id="aerr" role="alert"></p><button class="btn wide">${up?'ანგარიშის შექმნა':'შესვლა'}</button></form>
 ${up?'<p class="aapp-note">რეგისტრაციით ეთანხმები Peera-ს <button type="button" class="trb" data-a="rules">წესებს</button> და <button type="button" class="trb" data-a="privacy">კონფიდენციალურობის პოლიტიკას</button>. 13 წლამდე რეგისტრაცია არ შეიძლება.</p>':'<button class="trb aapp-link" data-a="authmode" data-m="reset">პაროლი დაგავიწყდა?</button>'}`,true);
 if(up&&authInvited()&&typeof invRules==='function')invRules().then(R=>{const g=$('#auth_gift');if(g&&R.welcome)g.textContent=`რეგისტრაციისას ${R.welcome} მონეტა საჩუქრად`}).catch(()=>{});
 $('#af').onsubmit=async e=>{e.preventDefault();const b=$('#af button.btn');b.disabled=true;$('#aerr').textContent='';$('#aerr').classList.remove('ok');
  const email=$('#a_e').value.trim(),password=$('#a_p').value;
  try{if(up){const{data,error}=await sb.auth.signUp({email,password,options:{data:{name:$('#a_n').value.trim()},emailRedirectTo:location.origin}});if(error)throw error;
    if(!data.session){$('#aerr').textContent='თითქმის მზადაა! ელფოსტაზე დადასტურების ბმული გამოგიგზავნეთ. დააჭირე და შემდეგ შედი.';$('#aerr').classList.add('ok');b.disabled=false;return}}
   else{const{error}=await sb.auth.signInWithPassword({email,password});if(error)throw error}
   await afterLogin()}catch(x){$('#aerr').textContent=authErr(x);b.disabled=false}}}
A.authmode=t=>showAuth(t.dataset.m,true);
function showOnboarding(){
 const max=new Date();max.setFullYear(max.getFullYear()-13);const mx=max.toISOString().slice(0,10);
 authShell(`<div class="aon-h"><h2>მოგესალმებით Peera-ზე</h2></div><div class="aon-b"><p class="aon-t">რამდენიმე რამ შენზე, რომ მეგობრებმა გიპოვონ.</p>
 <form class="form0 aonf" id="of"><label class="aofl"><span>სახელი</span><input id="o_n" maxlength="60" required value="${esc(ME.name||'')}" placeholder=" "></label>
 <label class="aofl"><span>მომხმარებლის სახელი</span><input id="o_u" maxlength="24" pattern="[a-z0-9_.]{3,24}" placeholder=" " autocapitalize="none" spellcheck="false"></label>
 <label class="aofl aodate"><span>დაბადების თარიღი</span><input id="o_b" type="date" max="${mx}" min="1900-01-01" required>${ic('chev')}</label>
 <label class="aofl"><span>ქალაქი</span><input id="o_c" list="cities" maxlength="60" placeholder=" "></label><datalist id="cities">${CITIES.map(c=>`<option value="${c}">`).join('')}</datalist>
 <p class="aon-n">დაბადების თარიღი სხვებს არ უჩანთ: საჭიროა ასაკის შესამოწმებლად (გაცნობა მხოლოდ 18+).</p>
 <p class="aerr" id="aerr" role="alert"></p><button class="btn wide">დაწყება</button></form><button class="trb aapp-link" data-a="signout">სხვა ანგარიშით შესვლა</button></div>`,false,'aon');
 $('#o_u').oninput=e=>{e.target.value=e.target.value.toLowerCase().replace(/[^a-z0-9_.]/g,'')};
 {const ob=$('#o_b'),sy=()=>ob.closest('.aofl').classList.toggle('empty',!ob.value);ob.addEventListener('input',sy);ob.addEventListener('change',sy);sy()}
 $('#of').onsubmit=async e=>{e.preventDefault();const b=$('#of button.btn');b.disabled=true;
  try{if(typeof invClaim==='function')await invClaim();await rpc('complete_onboarding',{p_name:$('#o_n').value.trim(),p_birthday:$('#o_b').value,p_username:$('#o_u').value.trim(),p_city:$('#o_c').value.trim()});ME=await rpc('my_profile');store.set('fsw',ME.id);$('#auth').hidden=true;enterApp()}
  catch(x){$('#aerr').textContent=/username|unique/i.test(x.message)?'ეს მომხმარებლის სახელი დაკავებულია':errMsg(x);b.disabled=false}}}
A.signout=async()=>{await sb.auth.signOut();location.hash='';location.reload()};
let AFTER=false;
/* without internet the app still opens, on the games tab: games against the computer need nothing from the server.
   a few plain profile fields are kept on the phone for that; back online, the page reloads by itself */
const ME_OFF='me_off',ME_KEEP=['id','name','username','hue','avatar_url','coins','coins_cash','rating','home_region','look','lang','verified'];
function meKeep(){try{if(ME&&ME.id&&!ME.offline){const o={};for(const k of ME_KEEP)if(ME[k]!==undefined)o[k]=ME[k];store.set(ME_OFF,o)}}catch(e){}}
const netDown=e=>!navigator.onLine||/failed to fetch|networkerror|load failed|network request failed|fetch failed/i.test(String(e&&(e.message||e)));
function bootOffline(){const c=store.get(ME_OFF,null);if(!c||!c.id||ME)return false;ME=Object.assign({},c,{onboarded:true,offline:true});AFTER=true;$('#auth').hidden=true;$('#boot')?.remove();enterApp();
 const back=()=>{window.removeEventListener('online',back);setTimeout(()=>location.reload(),600)};window.addEventListener('online',back);return true}
async function afterLogin(){if(AFTER)return;AFTER=true;
 try{for(let i=0;i<4&&!ME;i++){ME=await rpc('my_profile');if(!ME)await new Promise(r=>setTimeout(r,700))}}catch(e){AFTER=false;ME=null;if(netDown(e)&&bootOffline())return;toast(errMsg(e));showAuth('in');return}
 meKeep();
 if(!ME){AFTER=false;showAuth('in');toast('პროფილი ვერ მოიძებნა. სცადე ხელახლა');return}
 if(!ME.onboarded){showOnboarding();return}
 $('#auth').hidden=true;$('#boot')?.remove();enterApp()}
sb.auth.onAuthStateChange((ev)=>{if(ev==='PASSWORD_RECOVERY'){AFTER=false;showAuth('newpass')}else if(ev==='SIGNED_OUT'&&ME){ME=null;location.reload()}});
/* a link from an email that was already used or is too old comes back with an error in the address: say so in words, and clear it */
function linkErr(){const h=location.hash||'';if(!/(^#|&)error(_code)?=/.test(h))return '';let p;try{p=new URLSearchParams(h.slice(1))}catch(e){return ''}
 try{history.replaceState(history.state,'',location.pathname+location.search)}catch(e){}
 return p.get('error_code')==='otp_expired'||/expired|invalid/i.test(p.get('error_description')||'')?'ეს ბმული უკვე გამოყენებულია ან ვადა გაუვიდა. მოითხოვე ახალი.':'ბმული ვერ გაიხსნა. სცადე ხელახლა.'}
async function bootAuth(){const{data:{session}}=await sb.auth.getSession();if(location.hash.includes('type=recovery'))return;const le=linkErr();
 if(!session){if(!navigator.onLine&&bootOffline())return;showAuth('in');if(le){const e=$('#aerr');if(e)e.textContent=le}return}afterLogin();if(le)toast(le)}
