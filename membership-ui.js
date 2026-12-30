/* Carmezat membership screen. The endpoint, not the UI, decides whether sign-in is enabled. */
(()=>{
  'use strict';
  const el=id=>document.getElementById(id);
  const tr=(a,b)=>document.documentElement.lang==='en'?b:a;
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let cfg=null, user=null, profile=null, complete=false, mode='login', step='methods', method='', identifier='', busy=false, message='', returnFocus=null;
  const modal=()=>el('cmMembership');
  async function call(action,body={}){
    const r=await fetch('/api/membership',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...body}),cache:'no-store'});
    let data;try{data=await r.json()}catch{data={code:'unavailable'}}
    if(!r.ok||!data.ok)throw Object.assign(new Error('Membership'),{code:data.code||'unavailable'});
    return data;
  }
  async function getConfig(){
    try{const r=await fetch('/api/membership',{credentials:'same-origin',cache:'no-store'});const d=await r.json();cfg=d.ok?d:{enabled:false,methods:{}}}catch{cfg={enabled:false,methods:{}}}
  }
  const isOpen=()=>modal()?.classList.contains('open');
  const enabled=m=>!!cfg?.enabled&&!!cfg.methods?.[m];
  const text=()=>{
    const login=el('headerLogin'),register=el('headerRegister'),mLogin=el('menuLogin'),mRegister=el('menuRegister');
    for(const b of [login,mLogin])if(b)b.textContent=user?tr('Hesabım','My Account'):tr('Giriş Yap','Sign In');
    for(const b of [register,mRegister])if(b){b.hidden=!!user;b.style.display=user?'none':''}
    const sep=document.querySelector('.cm-account-divider');if(sep)sep.style.display=user?'none':'';
  };
  const errorText=(code)=>code==='rate'?tr('Çok fazla deneme yapıldı. Lütfen biraz sonra tekrar deneyin.','Too many attempts. Please try again later.'):code==='session'?tr('Oturumunuz sona erdi. Tekrar giriş yapın.','Your session expired. Please sign in again.'):code==='unavailable'?tr('Üyelik hizmeti şu anda kullanılamıyor.','Membership is currently unavailable.'):tr('İşlem doğrulanamadı. Bilgilerinizi kontrol edip tekrar deneyin.','Could not verify the request. Check your details and try again.');
  function legal(){
    if(!cfg?.enabled)return '';
    return '<p class="cm-membership-legal">'+tr('Devam etmeden önce kişisel verilerinizin işlenmesine ilişkin ','Before continuing, review the ')+'<a href="'+esc(cfg.privacy)+'" target="_blank" rel="noopener">'+tr('KVKK Aydınlatma Metni','Privacy Notice')+'</a>'+tr('’ni inceleyin.','. ' )+'</p>';
  }
  const methodIcons={"google":"<svg viewBox=\"0 0 48 48\" aria-hidden=\"true\" focusable=\"false\"><path fill=\"#EA4335\" d=\"M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z\"/><path fill=\"#4285F4\" d=\"M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.95-2.23 5.43-4.74 7.11l7.73 6C44.44 37.96 46.98 31.82 46.98 24.55Z\"/><path fill=\"#FBBC05\" d=\"M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.58.28-3.12.78-4.59l-7.97-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.53 2.56 10.78l7.97-6.19Z\"/><path fill=\"#34A853\" d=\"M24 48c6.48 0 11.93-2.13 15.93-5.87l-7.73-6c-2.15 1.45-4.92 2.31-8.2 2.31-6.26 0-11.57-4.22-13.46-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z\"/></svg>","apple":"<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" focusable=\"false\"><path fill=\"#161918\" d=\"M17.05 20.28c-.96.94-2.02.79-3.05.35-1.09-.45-2.08-.47-3.23 0-1.43.62-2.18.44-3.04-.35C2.86 15.25 3.58 7.59 9.11 7.31c1.34.07 2.29.75 3.08.81 1.18-.24 2.31-.93 3.57-.84 1.52.12 2.67.72 3.43 1.83-3.14 1.89-2.4 6.04.52 7.22-.58 1.52-1.36 3.04-2.66 3.95ZM12.03 7.25C11.89 4.99 13.7 3.12 15.85 3c.3 2.61-2.36 4.56-3.82 4.25Z\"/></svg>","sms":"<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" focusable=\"false\" fill=\"none\" stroke=\"#176349\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 4.5h16a1.5 1.5 0 0 1 1.5 1.5v10a1.5 1.5 0 0 1-1.5 1.5H9l-5.5 3v-3H4A1.5 1.5 0 0 1 2.5 16V6A1.5 1.5 0 0 1 4 4.5Z\"/><circle cx=\"7.5\" cy=\"11\" r=\".8\" fill=\"#176349\" stroke=\"none\"/><circle cx=\"12\" cy=\"11\" r=\".8\" fill=\"#176349\" stroke=\"none\"/><circle cx=\"16.5\" cy=\"11\" r=\".8\" fill=\"#176349\" stroke=\"none\"/></svg>"};
  const button=(key,label)=>'<button type="button" class="cm-sign-method" data-method="'+key+'" '+(!enabled(key)||busy?'disabled':'')+'>'+(methodIcons[key]||'')+'<span>'+esc(label)+'</span></button>';
  function passwordPreview(){
    const registering=mode==='register';
    const field=(id,label,type,placeholder,autocomplete)=>'<label class="cm-account-field" for="'+id+'"><span>'+esc(label)+'</span><input id="'+id+'" type="'+type+'" placeholder="'+esc(placeholder)+'" autocomplete="'+autocomplete+'" disabled></label>';
    const loginFields=field('cmAccountIdentifier',tr('E-posta veya cep telefonu','Email or mobile phone'),'text',tr('E-posta adresiniz veya telefonunuz','Your email address or phone'),'username')+
       field('cmAccountPassword',tr('Parola','Password'),'password',tr('Parolanız','Your password'),'current-password');
    const registerFields=field('cmAccountName',tr('Ad Soyad','Full name'),'text',tr('Adınız ve soyadınız','Your first and last name'),'name')+
       field('cmAccountEmail',tr('E-posta adresi','Email address'),'email',tr('E-posta adresiniz','Your email address'),'email')+
       field('cmAccountPhone',tr('Cep telefonu','Mobile phone'),'tel',tr('05XX XXX XX XX','Mobile phone number'),'tel')+
       field('cmAccountPassword',tr('Parola','Password'),'password',tr('Bir parola oluşturun','Create a password'),'new-password')+
       field('cmAccountConfirm',tr('Parola tekrar','Confirm password'),'password',tr('Parolanızı tekrar girin','Enter your password again'),'new-password');
    return '<p class="cm-membership-status">'+(cfg?.enabled?tr('Parolalı giriş ve kayıt henüz açılmadı.','Password sign-in and registration are not enabled yet.'):tr('Üyelik işlemleri yakında kullanıma açılacaktır.','Membership will be available soon.'))+'</p><div class="cm-account-credentials" role="group">'+
      (registering?registerFields:loginFields+'<button class="cm-account-forgot" type="button" disabled>'+tr('Parolamı unuttum','Forgot password?')+'</button>')+
      '<button class="cm-account-submit" type="button" disabled>'+tr(registering?'Üye Ol':'Giriş Yap',registering?'Sign Up':'Sign In')+'</button></div><div class="cm-account-or">'+tr('veya','or')+'</div>';
  }
  function render(){
    if(!isOpen())return;
    const title=el('cmMembershipTitle'),body=el('cmMembershipBody');
    title.textContent=user?tr('Hesabım','My Account'):mode==='register'?tr('Üye Ol','Sign Up'):tr('Giriş Yap','Sign In');
    let h='';
    if(user){
      if(!complete){
        h='<p>'+tr('Hesabınızı tamamlayın.','Complete your account.')+'</p>'+legal()+'<form data-form="complete"><label>'+tr('Ad Soyad','Full name')+'<input name="name" autocomplete="name" maxlength="100" required minlength="2" value="'+esc(profile?.name||user.name||'')+'"></label><label class="cm-terms"><input type="checkbox" name="terms" required><span><a href="'+esc(cfg.terms)+'" target="_blank" rel="noopener">'+tr('Üyelik Sözleşmesi','Membership Agreement')+'</a>'+tr('’ni okudum, kabul ediyorum.',' — I have read and accept it.')+'</span></label><button class="cm-membership-submit" '+(busy?'disabled':'')+'>'+tr('Üyeliği tamamla','Complete membership')+'</button></form>';
      }else{
        h='<div class="cm-member-summary"><strong>'+esc(profile?.name||user.name||'')+'</strong><span>'+esc(user.email||user.phone||'')+'</span></div><div class="cm-eids-status"><strong>'+tr('EİDS Kimlik ve Yetki Doğrulaması','EİDS identity and authorization')+'</strong><span>'+tr('Resmî EİDS bağlantısı henüz etkin değil.','The official EİDS connection is not active yet.')+'</span></div>';
      }
      h+='<button class="cm-sign-method cm-account-logout" type="button" data-action="logout" '+(busy?'disabled':'')+'>'+tr('Çıkış Yap','Sign Out')+'</button>';
    }else{
      h='<div class="cm-sign-tabs"><button type="button" data-mode="login" '+(mode==='login'?'aria-current="true"':'')+'>'+tr('Giriş Yap','Sign In')+'</button><button type="button" data-mode="register" '+(mode==='register'?'aria-current="true"':'')+'>'+tr('Üye Ol','Sign Up')+'</button></div>';
      if(step==='methods'){
        const registering=mode==='register';
        h+=passwordPreview()+legal()+'<div class="cm-sign-methods">'+button('google',registering?tr('Google ile üye ol','Sign up with Google'):tr('Google ile giriş yap','Sign in with Google'))+button('apple',registering?tr('Apple ile üye ol','Sign up with Apple'):tr('Apple ile giriş yap','Sign in with Apple'))+button('sms',registering?tr('SMS ile üye ol','Sign up with SMS'):tr('SMS ile giriş yap','Sign in with SMS'))+(enabled('email')?button('email',tr('E-posta ile devam et','Continue with email')):'')+'</div>';
      }else if(step==='identifier'){
        h+=legal()+'<form data-form="send"><label>'+ (method==='sms'?tr('Cep telefonu','Mobile phone'):tr('E-posta adresi','Email address'))+'<input name="identifier" type="'+(method==='sms'?'tel':'email')+'" autocomplete="'+(method==='sms'?'tel':'email')+'" required maxlength="'+(method==='sms'?20:254)+'" '+(method==='sms'?'placeholder="05xx xxx xx xx"':'placeholder="ornek@mail.com"')+'></label><button class="cm-membership-submit" '+(busy?'disabled':'')+'>'+tr('Doğrulama kodu gönder','Send verification code')+'</button></form><button class="cm-membership-back" type="button" data-action="back">'+tr('Diğer giriş yöntemleri','Other sign-in methods')+'</button>';
      }else if(step==='verify'){
        h+='<p>'+tr('Size gönderilen 6 haneli doğrulama kodunu girin.','Enter the 6-digit code sent to you.')+'</p><form data-form="verify"><label>'+tr('Doğrulama kodu','Verification code')+'<input name="token" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required></label><button class="cm-membership-submit" '+(busy?'disabled':'')+'>'+tr('Doğrula ve devam et','Verify and continue')+'</button></form><button class="cm-membership-back" type="button" data-action="back">'+tr('Farklı yöntem seç','Choose another method')+'</button>';
      }
    }
    body.innerHTML=h;
    el('cmMembershipMessage').textContent=message;
  }
  async function session(){
    if(!cfg?.enabled)return;
    try{const d=await call('session');user=d.user;profile=d.profile;complete=d.complete}
    catch(e){if(e.code==='session'){user=null;profile=null;complete=false}}
    text();
  }
  async function open(next='login'){
    if(!isOpen())returnFocus=document.activeElement;
    mode=next==='register'?'register':'login';step='methods';method='';identifier='';message='';busy=false;
    modal().classList.add('open');render();el('cmMembershipClose').focus({preventScroll:true});
    await getConfig();await session();render();
  }
  function close(){modal().classList.remove('open');el('cmMembershipBody').innerHTML='';el('cmMembershipMessage').textContent='';identifier='';message='';if(returnFocus?.isConnected&&returnFocus.getClientRects().length)returnFocus.focus({preventScroll:true});returnFocus=null}
  function phone(value){let s=value.replace(/[^0-9+]/g,'');if(/^05[0-9]{9}$/.test(s))s='+90'+s.slice(1);else if(/^5[0-9]{9}$/.test(s))s='+90'+s;return s}
  modal().addEventListener('click',async(e)=>{
    if(e.target===modal()||e.target.closest('#cmMembershipClose')){close();return}
    const m=e.target.closest('[data-mode]');if(m){mode=m.dataset.mode;step='methods';message='';identifier='';render();return}
    const action=e.target.closest('[data-action]')?.dataset.action;
    if(action==='back'){step='methods';identifier='';message='';render();return}
    if(action==='logout'&&!busy){
      busy=true;try{await call('logout');user=null;profile=null;complete=false;step='methods';mode='login';text()}catch(e){message=errorText(e.code)}finally{busy=false;render()}return;
    }
    const key=e.target.closest('[data-method]')?.dataset.method;
    if(!key||!enabled(key)||busy)return;
    if(key==='sms'||key==='email'){method=key;step='identifier';message='';render();el('cmMembershipBody').querySelector('input')?.focus();return}
    busy=true;message='';render();
    try{const d=await call('oauth',{provider:key,notice:true});location.assign(d.url)}catch(e){message=errorText(e.code);busy=false;render()}
  });
  modal().addEventListener('submit',async(e)=>{
    const f=e.target;if(!(f instanceof HTMLFormElement)||!f.dataset.form)return;e.preventDefault();if(busy||!cfg?.enabled)return;
    const data=new FormData(f),type=f.dataset.form;busy=true;message='';const submit=f.querySelector('button[type="submit"],button:not([type])');if(submit)submit.disabled=true;
    try{
      if(type==='send'){
        identifier=String(data.get('identifier')||'').trim();if(method==='sms')identifier=phone(identifier);
        await call('send_code',{method,identifier,mode,notice:true});step='verify';
      }else if(type==='verify'){
        await call('verify_code',{method,identifier,token:String(data.get('token')||'')});identifier='';await session();if(!user)throw Object.assign(Error(),{code:'session'});
      }else if(type==='complete'){
        const d=await call('complete',{name:String(data.get('name')||'').trim(),acceptTerms:data.has('terms'),termsVersion:cfg.termsVersion,kvkkVersion:cfg.kvkkVersion});user=d.user;profile=d.profile;complete=d.complete;text();
      }
    }catch(e){message=errorText(e.code)}finally{busy=false;render()}
  });
  modal().addEventListener('keydown',e=>{
    if(e.key!=='Tab'||!isOpen())return;
    const items=Array.from(modal().querySelectorAll('button:not([disabled]),a[href],input:not([disabled])')).filter(x=>x.getClientRects().length);
    if(!items.length)return;
    if(e.shiftKey&&document.activeElement===items[0]){e.preventDefault();items.at(-1).focus()}
    else if(!e.shiftKey&&document.activeElement===items.at(-1)){e.preventDefault();items[0].focus()}
  });
  window.cmMembership={open,close,isOpen,syncLanguage(){text();render()},async init(){await getConfig();await session();const u=new URL(location.href),result=u.searchParams.get('membership');if(result){u.searchParams.delete('membership');history.replaceState(history.state,'',u.pathname+u.search+u.hash);await open();if(result!=='account'){message=errorText(result==='unavailable'?'unavailable':'auth');render()}}}};
})();
