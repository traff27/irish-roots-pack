(function(){
  var API='https://api.irishrootspack.com';
  // The link in the welcome email is /intake/#t=TOKEN (the fragment never leaves the browser). Older emails use ?t=TOKEN: accept it, then remove it from the address bar.
  var t='';
  var hm=location.hash.match(/[#&]t=([A-Za-z0-9_-]+)/);
  if(hm){t=hm[1]}
  else{var qm=location.search.match(/[?&]t=([A-Za-z0-9_-]+)/);if(qm){t=qm[1];try{history.replaceState(null,'','/intake/#t='+t)}catch(e){}}}
  var form=document.getElementById('intake-form'),msg=document.getElementById('intake-msg'),wrap=document.getElementById('intake-wrap');
  function show(id){wrap.hidden=true;document.getElementById(id).hidden=false;window.scrollTo(0,0)}
  function bad(){show('intake-bad')}
  function locked(){show('intake-locked')}
  function done(){show('intake-done')}
  function say(text,strong){msg.textContent='';var p=document.createElement('p');p.className=strong?'note':'small';p.textContent=text;msg.appendChild(p)}
  if(!t){bad();return}
  document.getElementById('intake-token').value=t;
  var up=document.getElementById('intake-upload-link');if(up)up.href='/upload/#t='+t;
  var startFs=document.getElementById('start-fs'),certFs=document.getElementById('cert-auth-fs');
  fetch(API+'/intake/check?t='+encodeURIComponent(t)).then(function(r){return r.json()}).then(function(d){
    if(!d.ok)return bad();
    if(d.locked)return locked();
    document.getElementById('intake-hello').textContent=d.applicants>1&&d.applicant>1?'Hello. This is the form for applicant '+d.applicant+' of '+d.applicants+'. Please answer with your own details.':'Hello '+d.first_name+'.';
    if(d.applicant>1&&startFs){startFs.hidden=true;startFs.removeAttribute('data-group-required')} // the start choice belongs to the person who ordered
    if(d.cert_ordering&&certFs){certFs.hidden=false;certFs.setAttribute('data-group-required','q18_cert_authority')}
    if(d.submitted)say('We already have your answers. Sending this form again will update them.',false);
  }).catch(function(){});
  function questionName(el){
    var fs=el.closest('fieldset'),lg=fs&&fs.querySelector('legend'),lab=el.closest('label'),sp=lab&&lab.querySelector('span');
    var q=lg?lg.textContent.trim():'this question';
    return sp&&sp.textContent.trim()?q+' ('+sp.textContent.trim()+')':q;
  }
  form.addEventListener('change',function(e){var fs=e.target.closest('fieldset.invalid');if(fs)fs.classList.remove('invalid')});
  form.addEventListener('input',function(e){var el=e.target;if(el.getAttribute('aria-invalid')){el.removeAttribute('aria-invalid');el.removeAttribute('aria-describedby')}});
  form.addEventListener('submit',function(e){
    e.preventDefault();
    var req=form.querySelectorAll('[required]');
    for(var i=0;i<req.length;i++){if(!req[i].value.trim()){
      req[i].setAttribute('aria-invalid','true');req[i].setAttribute('aria-describedby','intake-msg');
      say('Please answer: '+questionName(req[i])+'. It is needed to check your route.',true);
      req[i].focus();return}}
    var groups=form.querySelectorAll('fieldset[data-group-required]');
    for(var g=0;g<groups.length;g++){var nm=groups[g].getAttribute('data-group-required');if(groups[g].hidden)continue;
      if(!form.querySelector('input[name="'+nm+'"]:checked')){
        groups[g].classList.add('invalid');
        say('Please answer: '+groups[g].querySelector('legend').textContent.trim()+'.',true);
        groups[g].querySelector('input').focus();return}}
    var btn=document.getElementById('intake-submit');btn.disabled=true;btn.textContent='Sending...';
    fetch(API+'/intake',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams(new FormData(form)).toString()})
      .then(function(r){return r.json().then(function(d){return [r.status,d]})})
      .then(function(x){if(x[1].ok)return done();if(x[0]===403)return bad();if(x[0]===409)return locked();throw 0})
      .catch(function(){btn.disabled=false;btn.textContent='Send my answers';say('Sorry, something went wrong. Please try again, or reply to your welcome email with your answers.',true)});
  });
})();
