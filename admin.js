(function(){
  var API='https://api.irishrootspack.com';
  var token=null; // memory only
  // Stage keys are unchanged in the Worker; their meaning follows Terms section 4 (what has been completed and sent).
  var STAGES={'new':'nothing sent yet','review':'route and certificate list sent','certs':'certificate check and form answers sent','delivered':'pack delivered'};
  function stg(k){return STAGES[k]||k}
  var form=document.getElementById('admin-form'),inp=document.getElementById('admin-token'),msg=document.getElementById('admin-msg'),
      out=document.getElementById('admin-out'),ordersEl=document.getElementById('admin-orders'),rows=document.getElementById('admin-rows'),
      detail=document.getElementById('admin-detail'),body=document.getElementById('admin-detail-body');
  function say(t,err){msg.textContent='';if(!t)return;var p=document.createElement('p');p.className=err?'note admin-err':'small';p.textContent=t;msg.appendChild(p)}
  function el(tag,text,cls){var e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e}
  function api(path){return fetch(API+path,{headers:{authorization:'Bearer '+token},cache:'no-store',referrerPolicy:'no-referrer'}).then(function(r){
    if(r.status===401){signOut(true);throw new Error('auth')}
    return r.json().then(function(d){if(!r.ok||!d.ok)throw new Error(d.error||('http '+r.status));return d})})}
  function size(n){return n>=1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB'}
  function download(f){
    say('Downloading '+f.name+'…',false);
    fetch(API+'/admin/file?key='+encodeURIComponent(f.key),{headers:{authorization:'Bearer '+token},cache:'no-store',referrerPolicy:'no-referrer'}).then(function(r){
      if(r.status===401){signOut(true);throw new Error('auth')}
      if(!r.ok)throw new Error('http '+r.status);return r.blob()}).then(function(b){
      var u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=f.name;document.body.appendChild(a);a.click();a.remove();
      setTimeout(function(){URL.revokeObjectURL(u)},4000);say('')}).catch(function(e){if(e.message!=='auth')say('Could not download that file ('+e.message+').',true)})}
  function showFiles(sid){
    var sec=el('section');sec.appendChild(el('h3','Uploaded documents'));body.appendChild(sec);
    api('/admin/files?session='+encodeURIComponent(sid)).then(function(d){
      if(!d.files.length){sec.appendChild(el('p','No documents uploaded yet.','small'));return}
      var ul=el('ul');ul.className='upload-files';
      d.files.forEach(function(f){var li=el('li');li.appendChild(el('span','Applicant '+f.applicant+': '+f.name,'fname'));
        li.appendChild(el('span',size(f.size)+', '+fmt(f.uploaded),'small muted'));
        var b=el('button','Download','btn btn-ghost small-btn');b.type='button';b.setAttribute('aria-label','Download '+f.name);b.addEventListener('click',function(){download(f)});
        li.appendChild(b);ul.appendChild(li)});
      sec.appendChild(ul);sec.appendChild(el('p','Files are deleted automatically with the order (see "Deletes on" above).','small muted'));
    }).catch(function(e){if(e.message!=='auth')sec.appendChild(el('p','Could not load uploaded files ('+e.message+').','small'))})}
  function signOut(expired){token=null;inp.value='';ordersEl.hidden=true;detail.hidden=true;rows.textContent='';body.textContent='';out.hidden=true;form.querySelector('#admin-go').hidden=false;inp.parentNode.hidden=false;say(expired?'That token was not accepted.':'Signed out.',!!expired)}
  function sessionFromHash(){var m=location.hash.match(/[#&]session=([A-Za-z0-9_]+)/);return m?m[1]:null}
  function fmt(d){return d?new Date(d).toLocaleString('en-GB',{timeZone:'Europe/London',dateStyle:'medium',timeStyle:'short'}):''}
  function loadOrders(){
    return api('/admin/orders').then(function(d){
      rows.textContent='';
      d.orders.sort(function(a,b){return a.created<b.created?1:-1}).forEach(function(o){
        var tr=document.createElement('tr');
        tr.appendChild(el('td',fmt(o.created)));tr.appendChild(el('td',o.session.slice(0,18)+'…'));tr.appendChild(el('td',o.email));
        tr.appendChild(el('td',stg(o.stage)+(o.cert_ordering?' (+certificates)':'')));tr.appendChild(el('td',o.intake?'received':'waiting'));tr.appendChild(el('td',o.deletesOn));
        var td=document.createElement('td'),b=el('button','Read answers','btn btn-ghost small-btn');b.type='button';
        b.setAttribute('aria-label','Read intake answers for order '+o.session.slice(0,18));
        b.addEventListener('click',function(){openSession(o.session)});td.appendChild(b);tr.appendChild(td);rows.appendChild(tr)});
      ordersEl.hidden=false;if(!d.orders.length)say('No orders held.',false);
    })}
  function openSession(sid){
    say('Loading…',false);
    api('/admin/intake?session='+encodeURIComponent(sid)).then(function(d){
      say('');body.textContent='';
      body.appendChild(el('p',d.name+' <'+d.email+'>, order '+d.session+'. Stage: '+stg(d.stage)+(d.delivered?' (delivered '+fmt(d.delivered)+')':'')+'. Deletes on '+d.deletesOn+'.'+(d.cert_ordering?' CERTIFICATE ORDERING BOUGHT.':''),'admin-meta'));
      if(!d.intakes.length)body.appendChild(el('p','No intake answers received yet.'));
      d.intakes.forEach(function(it){
        body.appendChild(el('h3','Applicant '+it.applicant+' of '+d.applicants+' (received '+fmt(it.submittedAt)+')'));
        body.appendChild(el('p','Triage: '+it.triage.route,'admin-meta'));
        if(it.triage.flags&&it.triage.flags.length){var ul=document.createElement('ul');it.triage.flags.forEach(function(f){ul.appendChild(el('li',f))});body.appendChild(ul)}
        var dl=document.createElement('dl');dl.className='admin-answers';
        it.answers.forEach(function(a){if(!a.value)return;dl.appendChild(el('dt',a.label));dl.appendChild(el('dd',a.value))});
        body.appendChild(dl)});
      showFiles(d.session);
      detail.hidden=false;detail.focus();
    }).catch(function(e){if(e.message!=='auth')say('Could not load that order ('+e.message+').',true)})}
  form.addEventListener('submit',function(e){
    e.preventDefault();token=inp.value.trim();if(!token)return;inp.value='';say('Checking…',false);
    loadOrders().then(function(){say('');out.hidden=false;form.querySelector('#admin-go').hidden=true;inp.parentNode.hidden=true;var s=sessionFromHash();if(s)openSession(s)})
      .catch(function(e){if(e.message!=='auth')say('Could not load orders ('+e.message+').',true)})});
  out.addEventListener('click',function(){signOut(false)});
  window.addEventListener('pagehide',function(){token=null});
})();
