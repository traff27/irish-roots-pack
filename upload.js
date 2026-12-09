(function(){
  var API='https://api.irishrootspack.com';
  // Link from the welcome email: /upload/#t=TOKEN (the same private token as the intake form; the fragment never leaves the browser).
  var hm=location.hash.match(/[#&]t=([A-Za-z0-9_-]+)/),t=hm?hm[1]:'';
  var MAX=10*1024*1024,OK=/\.(pdf|jpe?g|png|heic|heif)$/i;
  var wrap=document.getElementById('up-wrap'),form=document.getElementById('up-form'),inp=document.getElementById('up-file'),
      msg=document.getElementById('up-msg'),list=document.getElementById('up-list'),empty=document.getElementById('up-empty'),go=document.getElementById('up-go');
  function show(id){wrap.hidden=true;document.getElementById(id).hidden=false}
  function say(text,err){msg.textContent='';if(!text)return;var p=document.createElement('p');p.className=err?'note':'small';p.textContent=text;msg.appendChild(p)}
  function size(n){return n>=1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB'}
  function render(files){
    list.textContent='';empty.hidden=files.length>0;
    files.forEach(function(f){
      var li=document.createElement('li'),nm=document.createElement('span');nm.className='fname';nm.textContent=f.name;
      var meta=document.createElement('span');meta.className='small muted';meta.textContent=size(f.size)+', uploaded '+new Date(f.uploaded).toLocaleString('en-GB',{timeZone:'Europe/London',dateStyle:'medium',timeStyle:'short'});
      var b=document.createElement('button');b.type='button';b.className='btn btn-ghost small-btn';b.textContent='Remove';b.setAttribute('aria-label','Remove '+f.name);
      b.addEventListener('click',function(){remove(f)});
      li.appendChild(nm);li.appendChild(meta);li.appendChild(b);list.appendChild(li)});
  }
  function load(){
    return fetch(API+'/upload/check?t='+encodeURIComponent(t),{cache:'no-store',referrerPolicy:'no-referrer'}).then(function(r){return r.json()}).then(function(d){
      if(!d.ok)return show('up-bad');
      if(d.locked)return show('up-locked');
      document.getElementById('up-hello').textContent=d.applicants>1?'Hello. These uploads are for applicant '+d.applicant+' of '+d.applicants+'.':'Hello '+d.first_name+'.';
      render(d.files||[]);
    });
  }
  function remove(f){
    say('Removing '+f.name+'…');
    fetch(API+'/upload/delete',{method:'POST',headers:{'content-type':'text/plain'},body:JSON.stringify({t:t,id:f.id}),referrerPolicy:'no-referrer'})
      .then(function(r){return r.json()}).then(function(d){if(!d.ok)throw 0;say(f.name+' removed.');return load()})
      .catch(function(){say('Sorry, we could not remove that file. Please email hello@irishrootspack.com.',true)});
  }
  function sendOne(file){
    var fd=new FormData();fd.append('t',t);fd.append('file',file,file.name);
    return fetch(API+'/upload',{method:'POST',body:fd,referrerPolicy:'no-referrer'}).then(function(r){return r.json().then(function(d){return [r.status,d]})})
      .then(function(x){if(x[1].ok)return null;var e=x[1].error;
        return e==='too_big'?'is over 10 MB':e==='bad_type'?'isn\u2019t a PDF, JPG, PNG or HEIC file':e==='too_many'?'couldn\u2019t be added: you\u2019ve reached 30 files':e==='locked'?'couldn\u2019t be added: uploads are closed':'couldn\u2019t be uploaded'});
  }
  if(!t){show('up-bad');return}
  load().catch(function(){say('We couldn\u2019t reach our server. Please try again in a minute.',true)});
  form.addEventListener('submit',function(e){
    e.preventDefault();
    var files=[].slice.call(inp.files||[]);
    if(!files.length){inp.setAttribute('aria-invalid','true');say('Please choose at least one file.',true);inp.focus();return}
    inp.removeAttribute('aria-invalid');
    var problems=[],todo=[];
    files.forEach(function(f){if(f.size>MAX)problems.push(f.name+' is over 10 MB');else if(!OK.test(f.name))problems.push(f.name+' isn\u2019t a PDF, JPG, PNG or HEIC file');else todo.push(f)});
    go.disabled=true;var done=0;
    (function next(){
      if(!todo.length){go.disabled=false;inp.value='';
        say((done?done+' file'+(done>1?'s':'')+' uploaded. ':'')+(problems.length?'Not uploaded: '+problems.join('; ')+'.':'Thank you.'),problems.length>0);
        return load().catch(function(){})}
      var f=todo.shift();say('Uploading '+f.name+'…');
      sendOne(f).then(function(err){if(err)problems.push(f.name+' '+err);else done++;next()})
        .catch(function(){problems.push(f.name+' couldn\u2019t be uploaded (connection problem)');next()});
    })();
  });
})();
