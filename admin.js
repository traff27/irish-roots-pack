(function(){
  var API='https://api.irishrootspack.com';
  var token=null; // memory only
  var form=document.getElementById('admin-form'),inp=document.getElementById('admin-token'),msg=document.getElementById('admin-msg'),
      out=document.getElementById('admin-out'),ordersEl=document.getElementById('admin-orders'),rows=document.getElementById('admin-rows'),
      detail=document.getElementById('admin-detail'),body=document.getElementById('admin-detail-body');
  function say(t,err){msg.textContent='';if(!t)return;var p=document.createElement('p');p.className=err?'note admin-err':'small';p.textContent=t;msg.appendChild(p)}
  function el(tag,text,cls){var e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e}
  function api(path){return fetch(API+path,{headers:{authorization:'Bearer '+token},cache:'no-store',referrerPolicy:'no-referrer'}).then(function(r){
    if(r.status===401){signOut(true);throw new Error('auth')}
    return r.json().then(function(d){if(!r.ok||!d.ok)throw new Error(d.error||('http '+r.status));return d})})}
  function signOut(expired){token=null;inp.value='';ordersEl.hidden=true;detail.hidden=true;rows.textContent='';body.textContent='';out.hidden=true;form.querySelector('#admin-go').hidden=false;inp.parentNode.hidden=false;say(expired?'That token was not accepted.':'Signed out.',!!expired)}
  function sessionFromHash(){var m=location.hash.match(/[#&]session=([A-Za-z0-9_]+)/);return m?m[1]:null}
  function fmt(d){return d?new Date(d).toLocaleString('en-GB',{timeZone:'Europe/London',dateStyle:'medium',timeStyle:'short'}):''}
  function loadOrders(){
    return api('/admin/orders').then(function(d){
      rows.textContent='';
      d.orders.sort(function(a,b){return a.created<b.created?1:-1}).forEach(function(o){
        var tr=document.createElement('tr');
        tr.appendChild(el('td',fmt(o.created)));tr.appendChild(el('td',o.session.slice(0,18)+'…'));tr.appendChild(el('td',o.email));
        tr.appendChild(el('td',o.stage+(o.cert_ordering?' (+certificates)':'')));tr.appendChild(el('td',o.intake?'received':'waiting'));tr.appendChild(el('td',o.deletesOn));
        var td=document.createElement('td'),b=el('button','Read answers','btn btn-ghost small-btn');b.type='button';
        b.setAttribute('aria-label','Read intake answers for order '+o.session.slice(0,18));
        b.addEventListener('click',function(){openSession(o.session)});td.appendChild(b);tr.appendChild(td);rows.appendChild(tr)});
      ordersEl.hidden=false;if(!d.orders.length)say('No orders held.',false);
    })}
  function openSession(sid){
    say('Loading…',false);
    api('/admin/intake?session='+encodeURIComponent(sid)).then(function(d){
      say('');body.textContent='';
      body.appendChild(el('p',d.name+' <'+d.email+'>, order '+d.session+'. Stage: '+d.stage+(d.delivered?' (delivered '+fmt(d.delivered)+')':'')+'. Deletes on '+d.deletesOn+'.'+(d.cert_ordering?' CERTIFICATE ORDERING BOUGHT.':''),'admin-meta'));
      if(!d.intakes.length)body.appendChild(el('p','No intake answers received yet.'));
      d.intakes.forEach(function(it){
        body.appendChild(el('h3','Applicant '+it.applicant+' of '+d.applicants+' (received '+fmt(it.submittedAt)+')'));
        body.appendChild(el('p','Triage: '+it.triage.route,'admin-meta'));
        if(it.triage.flags&&it.triage.flags.length){var ul=document.createElement('ul');it.triage.flags.forEach(function(f){ul.appendChild(el('li',f))});body.appendChild(ul)}
        var dl=document.createElement('dl');dl.className='admin-answers';
        it.answers.forEach(function(a){if(!a.value)return;dl.appendChild(el('dt',a.label));dl.appendChild(el('dd',a.value))});
        body.appendChild(dl)});
      detail.hidden=false;detail.focus();
    }).catch(function(e){if(e.message!=='auth')say('Could not load that order ('+e.message+').',true)})}
  form.addEventListener('submit',function(e){
    e.preventDefault();token=inp.value.trim();if(!token)return;inp.value='';say('Checking…',false);
    loadOrders().then(function(){say('');out.hidden=false;form.querySelector('#admin-go').hidden=true;inp.parentNode.hidden=true;var s=sessionFromHash();if(s)openSession(s)})
      .catch(function(e){if(e.message!=='auth')say('Could not load orders ('+e.message+').',true)})});
  out.addEventListener('click',function(){signOut(false)});
  window.addEventListener('pagehide',function(){token=null});
})();
