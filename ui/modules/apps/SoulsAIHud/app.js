/* Souls AI HUD 1.4.2 — floating root-level UI window */
(function(){
"use strict";
var PARAMS=[{"key":"lookAheadKv","def":0.6,"kind":"number","step":0.01,"group":"Руление","label":"Скоростное упреждение","hint":"Коэффициент скоростного упреждения руления: большее значение обычно переносит цель дальше вперёд и усиливает срезку. Точная формула 0.40 не подтверждена. По умолчанию: 0.6."},{"key":"minStTargetDist","def":4.5,"kind":"number","step":0.1,"group":"Руление","label":"Минимальная дистанция цели","hint":"Минимальная дистанция до цели руления, м. В тестах малые значения делали руление резким, большие — более ранним. Точное взаимодействие с lookAheadKv неизвестно. По умолчанию: 4.5."},{"key":"planErrorSmoothing","def":true,"kind":"bool","step":null,"group":"Руление","label":"Сглаживание ошибки плана","hint":"Включает сглаживание ошибки плана. Может влиять на устойчивость и задержку коррекции; точный алгоритм и эффект на прицепе не установлены. По умолчанию: true."},{"key":"str","def":1,"kind":"number","step":0.01,"group":"Руление","label":"str","hint":"Числовой коэффициент str. Точное назначение в доступном справочнике не раскрыто. По умолчанию: 1."},{"key":"stt","def":0.5,"kind":"number","step":0.01,"group":"Руление","label":"stt","hint":"Числовой коэффициент stt. Точное назначение в доступном справочнике не раскрыто. По умолчанию: 0.5."},{"key":"staticFrictionCoefMult","def":0.95,"kind":"number","step":0.01,"group":"Скорость и тяга","label":"Множитель сцепления","hint":"Множитель расчётного сцепления. В наших тестах влияет на планируемые скорости в поворотах, эффект зависит от риска и покрытия. Не меняет физику шин. По умолчанию: 0.95."},{"key":"throttleKp","def":0.5,"kind":"number","step":0.01,"group":"Скорость и тяга","label":"Коэффициент газа","hint":"Предположительно пропорциональный коэффициент регулятора газа. В предыдущих испытаниях заметный эффект не установлен. По умолчанию: 0.5."},{"key":"targetSpeedSmootherRate","def":10,"kind":"number","step":1,"group":"Скорость и тяга","label":"Сглаживание скорости","hint":"Предполагаемая скорость сглаживания целевой скорости. Точная формула и влияние на ходу не установлены. По умолчанию: 10."},{"key":"throttleTcs","def":"on","kind":"onoff","step":null,"group":"Скорость и тяга","label":"Контроль пробуксовки","hint":"Переключатель контроля пробуксовки газом; конкретный алгоритм штатного AI не раскрыт. По умолчанию: on."},{"key":"understeerThrottleControl","def":"on","kind":"onoff","step":null,"group":"Стабилизация","label":"Газ при недостаточной поворачиваемости","hint":"Предположительно корректирует газ при недостаточной поворачиваемости; on — включено, off — выключено. По умолчанию: on."},{"key":"oversteerThrottleControl","def":"on","kind":"onoff","step":null,"group":"Стабилизация","label":"Газ при избыточной поворачиваемости","hint":"Предположительно корректирует газ при избыточной поворачиваемости; точная логика неизвестна. По умолчанию: on."},{"key":"underSteerBrakeControl","def":"on","kind":"onoff","step":null,"group":"Стабилизация","label":"Торможение при недостаточной поворачиваемости","hint":"Предположительно регулирует торможение при недостаточной поворачиваемости; это не настройка штатной ESC автомобиля. По умолчанию: on."},{"key":"abBrakeControl","def":"on","kind":"onoff","step":null,"group":"Стабилизация","label":"abBrakeControl","hint":"Переключатель алгоритма торможения AI. Расшифровка ab и точная логика не установлены. По умолчанию: on."},{"key":"turnForceCoef","def":2,"kind":"number","step":0.1,"group":"Планировщик","label":"Коэффициент turnForce","hint":"Коэффициент силы поворота планировщика (предположительно). В испытаниях изменение не дало видимого эффекта. По умолчанию: 2."},{"key":"springForceIntegratorDispLim","def":0.1,"kind":"number","step":0.01,"group":"Планировщик","label":"Лимит смещения интегратора","hint":"Предполагаемый предел смещения интегратора пружинной оптимизации пути. Отдельно ещё не проверен. По умолчанию: 0.1."},{"key":"edgeDist","def":0,"kind":"number","step":0.1,"group":"Планировщик","label":"edgeDist","hint":"Предполагаемый отступ от границы дорожного коридора. Значения от −2 до 4 не дали видимого эффекта при изменении на ходу. По умолчанию: 0."},{"key":"applyWidthMarginOffset","def":true,"kind":"bool","step":null,"group":"Планировщик","label":"Учёт ширины","hint":"Предположительно включает учёт запаса по ширине. В совместных тестах с edgeDist эффекта не обнаружено. По умолчанию: true."},{"key":"driveStyle","def":"default","kind":"text","step":null,"group":"Планировщик","label":"Стиль вождения","hint":"Строковое обозначение стиля вождения. Подтверждено default; остальные значения требуют проверки. По умолчанию: default."},{"key":"awarenessForceCoef","def":0.25,"kind":"number","step":0.01,"group":"Окружение","label":"awarenessForceCoef","hint":"Предположительно коэффициент реакции на окружение. Точная логика и единицы неизвестны. По умолчанию: 0.25."},{"key":"trafficWaitTime","def":2,"kind":"number","step":0.1,"group":"Окружение","label":"Время ожидания","hint":"Предположительно время ожидания в дорожном трафике. Точные условия применения не установлены. По умолчанию: 2."},{"key":"enableElectrics","def":true,"kind":"bool","step":null,"group":"Окружение","label":"Электрооборудование","hint":"Предположительно разрешает AI управлять электрооборудованием. Конкретный набор устройств не подтверждён. По умолчанию: true."}];
var ROOT='/ui/modules/apps/SoulsAIHud/';
var STORE='souls.aihud.v1';
var groups=[];
PARAMS.forEach(function(p){var g=groups.find(function(x){return x.name===p.group;}); if(!g){g={name:p.group,items:[]};groups.push(g);} g.items.push(p);});
function defaults(){var p={};PARAMS.forEach(function(x){p[x.key]=x.def;});return p;}
function personal(risk){var p=defaults();p.lookAheadKv=1;p.minStTargetDist=8;return {o:{speed:400,risk:risk,laps:1,speedMode:'limit',lane:'off',avoid:'auto',profile:'ForwBack',traction:2,racing:false,debug:'keep',drivability:0,recovery:false,overrideEnabled:true,overrideSteering:true,overridePedals:true,overrideSteerThreshold:0.12,overridePedalThreshold:0.05},p:p};}
function valid(p,v){if(p.kind==='number')return typeof v==='number'&&isFinite(v);if(p.kind==='bool')return typeof v==='boolean';if(p.kind==='onoff')return v==='on'||v==='off';return typeof v==='string'&&/^[a-zA-Z0-9_.-]{1,64}$/.test(v);}
function normalize(x){var y=personal(1);if(!x||typeof x!=='object')return y;var o=x.o||{};var p=x.p||{};Object.keys(y.o).forEach(function(k){var v=o[k];if(typeof v===typeof y.o[k]&&v!==null)y.o[k]=v;});if(['keep','off','speeds','target','route','trajectory'].indexOf(y.o.debug)<0)y.o.debug='off';PARAMS.forEach(function(s){if(valid(s,p[s.key]))y.p[s.key]=p[s.key];});return y;}
function clone(x){return JSON.parse(JSON.stringify(x));}
function load(){try{return JSON.parse(localStorage.getItem(STORE))||{};}catch(e){return {};}}
function persist(x){try{localStorage.setItem(STORE,JSON.stringify(x));return true;}catch(e){return false;}}
function literal(v){if(v===null||v===undefined)return 'nil';if(typeof v==='number'){if(!isFinite(v))throw Error('Non-finite number');return String(v);}if(typeof v==='boolean')return String(v);if(typeof v==='string'){if(!/^[a-zA-Z0-9_.-]{1,64}$/.test(v))throw Error('Invalid string: '+v);return '"'+v+'"';}if(Array.isArray(v))return '{'+v.map(literal).join(',')+'}';if(typeof v==='object')return '{'+Object.keys(v).map(function(k){return '['+literal(k)+']='+literal(v[k]);}).join(',')+'}';throw Error('Invalid value');}
function check(c){var o=c.o; if(!Number.isFinite(o.speed)||o.speed<0||o.speed>1000)throw Error('Скорость: 0–1000 км/ч');if(!Number.isFinite(o.risk)||o.risk<0||o.risk>1)throw Error('Risk: 0–1');if(!Number.isInteger(o.laps)||o.laps<1||o.laps>100)throw Error('Круги: 1–100');if(!Number.isFinite(o.drivability)||o.drivability<0||o.drivability>1)throw Error('Drivability: 0–1');['overrideSteerThreshold','overridePedalThreshold'].forEach(function(k){if(!Number.isFinite(o[k])||o[k]<0.01||o[k]>1)throw Error('Порог перехвата: 0.01–1');});PARAMS.forEach(function(p){if(!valid(p,c.p[p.key]))throw Error('Проверь '+p.key);});}
function steppedNumber(current,step,direction,min,max){
  if(!Number.isFinite(current)||!Number.isFinite(step)||step<=0||(direction!==1&&direction!==-1))return null;
  // Remove binary floating point noise while preserving off-grid fractional values.
  var next=Number((current+direction*step).toPrecision(15));
  if(!Number.isFinite(next))return null;
  if(Number.isFinite(min))next=Math.max(min,next);
  if(Number.isFinite(max))next=Math.min(max,next);
  return next;
}
angular.module('beamng.apps').directive('saiStep',function stepDirective(){
  return {restrict:'A',require:'ngModel',link:function(scope,element,attrs,model){
    var input=element[0], wrap=input.parentNode;
    var up=wrap.querySelector('[data-sai-step-up]'), down=wrap.querySelector('[data-sai-step-down]');
    function stepSize(){return Number(scope.$eval(attrs.saiStep));}
    function bound(name){
      var raw=input.getAttribute(name);
      return raw===null||raw===''?NaN:Number(raw);
    }
    function updateTitle(){
      var s=stepSize();
      if(up)up.title='Увеличить на '+s;
      if(down)down.title='Уменьшить на '+s;
    }
    function apply(direction){
      if(input.disabled||input.readOnly)return;
      var current=input.valueAsNumber;
      if(!Number.isFinite(current))return; // do not overwrite an unfinished/invalid edit
      var next=steppedNumber(current,stepSize(),direction,bound('min'),bound('max'));
      if(next===null||next===current)return;
      // Let Angular's number-input parser and validators handle the new value.
      input.value=String(next);
      var event=input.ownerDocument.createEvent('Event');
      event.initEvent('input',true,false);
      input.dispatchEvent(event);
    }
    function onUp(e){e.preventDefault();e.stopPropagation();apply(1);}
    function onDown(e){e.preventDefault();e.stopPropagation();apply(-1);}
    function onPress(e){e.preventDefault();e.stopPropagation();} // keep input focus
    function onKey(e){
      if(e.altKey||e.ctrlKey||e.metaKey)return;
      var d=e.key==='ArrowUp'||e.keyCode===38?1:e.key==='ArrowDown'||e.keyCode===40?-1:0;
      if(!d)return;
      e.preventDefault();e.stopPropagation();apply(d);
    }
    input.addEventListener('keydown',onKey,true);
    if(up){up.addEventListener('mousedown',onPress);up.addEventListener('click',onUp);}
    if(down){down.addEventListener('mousedown',onPress);down.addEventListener('click',onDown);}
    var unwatch=scope.$watch(attrs.saiStep,updateTitle);
    updateTitle();
    scope.$on('$destroy',function(){
      unwatch();input.removeEventListener('keydown',onKey,true);
      if(up){up.removeEventListener('mousedown',onPress);up.removeEventListener('click',onUp);}
      if(down){down.removeEventListener('mousedown',onPress);down.removeEventListener('click',onDown);}
    });
  }};
});
angular.module('beamng.apps').directive('saiChoice',function choiceDirective(){
  return {restrict:'E',require:'ngModel',link:function(scope,element,attrs,model){
    var host=element[0], doc=host.ownerDocument, open=false, dead=false, values=[], buttons=[];
    var trigger=doc.createElement('button'), list=doc.createElement('div');
    host.classList.add('sai-choice');
    trigger.type='button';trigger.className='sai-choice-trigger';
    trigger.setAttribute('aria-expanded','false');
    list.className='sai-choice-list';list.setAttribute('role','group');list.hidden=true;
    host.appendChild(trigger);host.appendChild(list);
    function render(){
      var current=model.$viewValue, found=values.indexOf(current)!==-1;
      trigger.textContent=(found?String(current):'—')+(open?'  ▴':'  ▾');
      trigger.setAttribute('aria-expanded',String(open));
      buttons.forEach(function(b,i){
        var selected=values[i]===current;
        b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',String(selected));
      });
    }
    function setOpen(value,focus){
      if(dead)return;
      open=!!value;list.hidden=!open;render();
      if(focus)trigger.focus();
    }
    function rebuild(next){
      values=Array.isArray(next)?next.slice():[];
      while(list.firstChild)list.removeChild(list.firstChild);
      buttons=values.map(function(value){
        var b=doc.createElement('button');b.type='button';b.textContent=String(value);
        b.addEventListener('click',function(e){
          e.stopPropagation();if(dead)return;
          scope.$evalAsync(function(){
            if(dead)return;
            model.$setViewValue(value,'click');
            if(model.$setTouched)model.$setTouched();
            setOpen(false,true);
          });
        });
        list.appendChild(b);return b;
      });
      render();
    }
    function toggle(e){e.stopPropagation();setOpen(!open,false);}
    function outside(e){if(open&&!host.contains(e.target))setOpen(false,false);}
    function key(e){if(open&&(e.key==='Escape'||e.keyCode===27)){e.preventDefault();e.stopPropagation();setOpen(false,true);}}
    model.$render=render;
    trigger.addEventListener('click',toggle);
    host.addEventListener('keydown',key);
    doc.addEventListener('mousedown',outside,true);
    var unwatchOptions=scope.$watchCollection(attrs.saiOptions,rebuild);
    var unwatchTab=scope.$watch('tab',function(){setOpen(false,false);});
    var unwatchCollapse=scope.$watch('collapsed',function(){setOpen(false,false);});
    scope.$on('$destroy',function(){
      dead=true;doc.removeEventListener('mousedown',outside,true);
      host.removeEventListener('keydown',key);trigger.removeEventListener('click',toggle);
      unwatchOptions();unwatchTab();unwatchCollapse();
    });
    rebuild(scope.$eval(attrs.saiOptions));
  }};
});
function defaultWindowRect(vw,vh){
  return {x:Math.max(0,vw-Math.min(390,vw)-24),y:Math.max(0,Math.min(90,vh-Math.min(580,vh))),w:390,h:580,collapsed:false};
}
function fitWindowRect(rect,vw,vh,visibleHeight){
  vw=Math.max(1,vw);vh=Math.max(1,vh);
  function n(v,d){return typeof v==='number'&&isFinite(v)?v:d;}
  function clamp(v,min,max){return Math.max(min,Math.min(v,max));}
  var d=defaultWindowRect(vw,vh), r=rect||{};
  var w=clamp(n(r.w,d.w),Math.min(300,vw),vw);
  var h=clamp(n(r.h,d.h),Math.min(300,vh),vh);
  var collapsed=r.collapsed===true;
  var displayH=collapsed?clamp(n(visibleHeight,140),1,vh):h;
  return {x:Math.round(clamp(n(r.x,d.x),0,Math.max(0,vw-w))),y:Math.round(clamp(n(r.y,d.y),0,Math.max(0,vh-displayH))),w:Math.round(w),h:Math.round(h),collapsed:collapsed};
}
function attachFloatingGeometry(scope,element,$window){
  var panel=element[0], doc=panel.ownerDocument, key='souls.aihud.window.v1';
  var saved=null, dead=false, gesture=null, frame=null, observer=null;
  var header=panel.querySelector('header');
  var grips=Array.prototype.slice.call(panel.querySelectorAll('[data-sai-resize]'));
  function viewport(){return {w:Math.max(1,$window.innerWidth||doc.documentElement.clientWidth||1),h:Math.max(1,$window.innerHeight||doc.documentElement.clientHeight||1)};}
  try{saved=JSON.parse($window.localStorage.getItem(key));}catch(e){}
  var vp=viewport(), rect=fitWindowRect(saved||defaultWindowRect(vp.w,vp.h),vp.w,vp.h);
  scope.collapsed=rect.collapsed;
  function paint(){
    if(dead)return;
    var vp=viewport();
    rect.collapsed=scope.collapsed===true;
    rect=fitWindowRect(rect,vp.w,vp.h,rect.collapsed?panel.getBoundingClientRect().height:undefined);
    panel.style.width=rect.w+'px';panel.style.height=rect.collapsed?'auto':rect.h+'px';
    panel.style.maxHeight=vp.h+'px';
    if(rect.collapsed)rect=fitWindowRect(rect,vp.w,vp.h,panel.getBoundingClientRect().height);
    panel.style.left=rect.x+'px';panel.style.top=rect.y+'px';
  }
  function schedule(){
    if(dead||frame!==null)return;
    if(typeof $window.requestAnimationFrame!=='function'){paint();return;}
    frame=$window.requestAnimationFrame(function(){frame=null;paint();});
  }
  function save(){try{$window.localStorage.setItem(key,JSON.stringify(rect));}catch(e){}}
  function end(e){
    if(!gesture)return;
    gesture=null;panel.classList.remove('sai-moving');
    doc.removeEventListener('mousemove',move,true);doc.removeEventListener('mouseup',end,true);
    $window.removeEventListener('blur',end);
    paint();save();
    if(e&&e.type==='mouseup'){e.preventDefault();e.stopPropagation();}
  }
  function move(e){
    if(!gesture)return;
    e.preventDefault();e.stopPropagation();
    var dx=e.clientX-gesture.mx,dy=e.clientY-gesture.my, vp=viewport(), start=gesture.rect;
    if(gesture.kind==='move'){rect.x=start.x+dx;rect.y=start.y+dy;}
    else {
      if(gesture.kind.indexOf('e')!==-1)rect.w=Math.max(Math.min(300,vp.w),Math.min(vp.w-start.x,start.w+dx));
      if(!scope.collapsed&&gesture.kind.indexOf('s')!==-1)rect.h=Math.max(Math.min(300,vp.h),Math.min(vp.h-start.y,start.h+dy));
    }
    paint();
  }
  function begin(e,kind){
    if(dead||e.button!==0||gesture)return;
    if(kind==='move'){
      var target=e.target;
      while(target&&target!==header){
        if(/^(BUTTON|INPUT|SELECT|TEXTAREA|A)$/.test(target.tagName||''))return;
        target=target.parentNode;
      }
    }
    if(scope.collapsed&&kind==='s')return;
    e.preventDefault();e.stopPropagation();paint();
    gesture={kind:kind,mx:e.clientX,my:e.clientY,rect:{x:rect.x,y:rect.y,w:rect.w,h:rect.h}};
    panel.classList.add('sai-moving');
    doc.addEventListener('mousemove',move,true);doc.addEventListener('mouseup',end,true);
    $window.addEventListener('blur',end);
  }
  function drag(e){begin(e,'move');}
  function resize(e){begin(e,e.currentTarget.getAttribute('data-sai-resize'));}
  function resizeViewport(){paint();schedule();}
  function reset(){
    end();
    var vp=viewport();
    rect=defaultWindowRect(vp.w,vp.h);rect.collapsed=scope.collapsed===true;paint();save();schedule();
  }
  scope.resetWindowGeometry=reset;
  panel.style.position='absolute';panel.style.right='auto';panel.style.bottom='auto';
  panel.style.pointerEvents='auto';panel.style.margin='0';
  if(header)header.addEventListener('mousedown',drag);
  grips.forEach(function(g){g.addEventListener('mousedown',resize);});
  $window.addEventListener('resize',resizeViewport);
  var unwatch=scope.$watch('collapsed',function(v,old){paint();if(v!==old)save();schedule();});
  var unwatchHeight;
  if(typeof $window.ResizeObserver==='function'){observer=new $window.ResizeObserver(schedule);observer.observe(panel);}
  else unwatchHeight=scope.$watch(function(){return scope.collapsed?panel.offsetHeight:0;},schedule);
  paint();schedule();
  scope.$on('$destroy',function(){
    end();dead=true;
    if(frame!==null&&typeof $window.cancelAnimationFrame==='function')$window.cancelAnimationFrame(frame);
    if(observer)observer.disconnect();
    if(unwatchHeight)unwatchHeight();
    unwatch();
    if(header)header.removeEventListener('mousedown',drag);
    grips.forEach(function(g){g.removeEventListener('mousedown',resize);});
    $window.removeEventListener('resize',resizeViewport);
  });
}
angular.module('beamng.apps').directive('soulsAiHud',['$rootScope','$compile','$window',function floatingLauncherFactory($rootScope,$compile,$window){
  // The actual window lives under the root UI scope, not the current HUD layout.
  // An explicit close destroys the window; changing layouts does not.
  var instance=null, dismissed=false;
  function open(){
    if(instance)return;
    var doc=$window.document;
    if(!doc.body)return;
    var layer=doc.createElement('div'), windowScope=$rootScope.$new(true);
    layer.setAttribute('data-souls-ai-overlay','true');
    layer.style.cssText='position:fixed;top:0;left:0;right:0;bottom:0;z-index:2147483000;pointer-events:none;';
    var current={scope:windowScope,layer:layer};
    instance=current;dismissed=false;
    function cleanup(){
      if(instance===current)instance=null;
      angular.element(layer).remove();
    }
    windowScope.$on('$destroy',cleanup);
    windowScope.closeWindow=function(){if(instance!==current)return;dismissed=true;windowScope.$destroy();};
    try{
      doc.body.appendChild(layer);
      var node=$compile('<souls-ai-hud-window></souls-ai-hud-window>')(windowScope);
      angular.element(layer).append(node);
    }catch(e){windowScope.$destroy();throw e;}
  }
  return {restrict:'EA',replace:true,scope:true,
    template:'<div style="width:100%;height:100%;pointer-events:none;"><button type="button" ng-show="!saiWindowOpen()" ng-click="saiOpenWindow()" style="pointer-events:auto;background:#243141;color:#e8edf5;border:1px solid #485b71;border-radius:4px;padding:4px 8px;cursor:pointer;font:12px Segoe UI,Arial,sans-serif;">Открыть Souls AI</button></div>',
    link:function(scope){
      scope.saiWindowOpen=function(){return !!instance;};
      scope.saiOpenWindow=open;
      if(!dismissed)open();
    }};
}]);
angular.module('beamng.apps').directive('soulsAiHudWindow',['$interval','$window',function($interval,$window){return {restrict:'EA',replace:true,templateUrl:ROOT+'app.html',link:function(scope,element){
  var saved=load(), pending=null, lastContext=0,lastVehicle=0, seq=Math.floor(Date.now()%1000000000), dead=false;
  scope.cfg=normalize(saved.config);scope.groups=groups;scope.tab='main';scope.collapsed=false;scope.ctx={id:-1};scope.actual=null;scope.overrideNotice='';scope.message='Ожидание Lua…';scope.isError=false;scope.slotName='A';scope.slots=saved.slots||{};scope.stopDistance=20;scope.age='';
  scope.adv={routeKind:'targets',nodes:'',speeds:'',aggressionMode:'fixed',laneDist:30,laneOffset:1,avoidJunction:false,mode:'random',targetId:-1,x:0,y:0,z:0,slotSpeed:20,fastPhysics:false,recordSpeed:false,confirmReplay:false,queryFrom:'',queryTo:'',scriptDebug:'off'};
  scope.debugHelp={speeds:'Расчётная траектория и планируемая скорость на нодах.',target:'Целевые точки руления; назначение отдельных цветов не установлено.',route:'Маршрут по дорожному графу.',trajectory:'Фактическая траектория движения.',off:'Отключить визуальную отладку.'}; scope.help=''; scope.showHelp=function(t){scope.help=t||'';}; scope.hideHelp=function(){scope.help='';};
  scope.advNodes=function(){var a=scope.adv.nodes.trim().split(/[\s,;]+/).filter(Boolean);if(!a.length||a.length>256)throw Error('Укажи от 1 до 256 нод');a.forEach(function(n){if(!/^[a-zA-Z0-9_.-]{1,64}$/.test(n))throw Error('Некорректное имя ноды: '+n);});return a;};
  scope.advSpeeds=function(){var a=Object.create(null);scope.adv.speeds.trim().split(/[\n,;]+/).filter(function(x){return x.trim();}).forEach(function(x){var m=x.trim().match(/^([a-zA-Z0-9_.-]{1,64})\s*=\s*(\d+(?:\.\d+)?)$/);if(!m||!Number.isFinite(+m[2]))throw Error('Скорости: node=80 (км/ч)');a[m[1]]=+m[2];});return a;};
  scope.advanced=function(kind){try{var a=scope.adv,arg;switch(kind){
    case 'advancedStart':arg={kind:a.routeKind,nodes:scope.advNodes(),speeds:scope.advSpeeds()};break;
    case 'setPath':arg={nodes:scope.advNodes()};break;case 'setTarget':arg=scope.advNodes()[0];break;
    case 'aggressionMode':arg=a.aggressionMode;break;
    case 'laneChange':arg={distance:a.laneDist,offset:a.laneOffset};break;
    case 'stopPointAdv':arg={distance:scope.stopDistance,avoidJunction:a.avoidJunction};break;
    case 'mode':arg=a.mode;break;
    case 'targetObject':arg=a.targetId;break;
    case 'slotTraffic':arg={x:a.x,y:a.y,z:a.z,speed:a.slotSpeed};break;
    case 'fastPhysics':arg=a.fastPhysics;break;
    case 'record':arg=a.recordSpeed;break;
    case 'play':if(!a.confirmReplay)throw Error('Подтверди возможность телепортации при воспроизведении.');arg=true;break;
    case 'edgeLane':case 'roadContinuation':arg={from:a.queryFrom.trim(),to:a.queryTo.trim()};break;
    case 'scriptDebug':arg=a.scriptDebug;break;
    case 'pullOver':arg=true;break;case 'cancelPullOver':kind='pullOver';arg=false;break;
    default:arg=null;
  }scope.action(kind,arg);}catch(e){tell(e.message,true);}};
  scope.enums={speedMode:['limit','set','legal','off'],lane:['on','off'],avoid:['auto','on','off'],profile:['ForwBack','Back','default'],traction:[1,2],debug:['keep','off','speeds','target','route','trajectory']};
  scope.hasVehicle=function(){return scope.ctx.id>=0 && Date.now()-lastContext<3500;};
  scope.canStart=function(){return scope.hasVehicle()&&scope.ctx.routePoints>0&&!pending;};
  scope.isBusy=function(){return !!pending;};
  scope.mode=function(){if(!scope.hasVehicle())return 'НЕТ СВЯЗИ';if(!scope.actual||Date.now()-lastVehicle>3500)return 'ОЖИДАНИЕ';if(scope.actual.mode==='disabled')return 'OFF';if(scope.actual.mode==='stop')return 'STOPPING';return String(scope.actual.mode||'?').toUpperCase();};
  scope.active=function(){return scope.mode()!=='OFF'&&scope.mode()!=='ОЖИДАНИЕ'&&scope.mode()!=='НЕТ СВЯЗИ';};
  function tell(m,e){scope.message=m;scope.isError=!!e;}
  function engine(code){if(!window.bngApi||typeof window.bngApi.engineLua!=='function')throw Error('bngApi недоступен');window.bngApi.engineLua(code);}
  function call(body){engine('if not extensions.souls_aihud then extensions.load("souls_aihud") end; if extensions.souls_aihud then extensions.souls_aihud.'+body+' end');}
  function poll(){if(dead)return;try{call('poll()');}catch(e){tell(e.message,true);}if(pending&&Date.now()-pending.at>5000){pending=null;tell('Нет ответа Vehicle Lua. Проверь консоль.',true);} }
  function save(){
    if(!persist({config:scope.cfg,slots:scope.slots}))tell('Локальное сохранение недоступно.',true);
    // Invalid unsaved fields must never replace the last valid keyboard profile.
    try{check(scope.cfg);call('saveHotkeyProfile('+literal(scope.cfg.o)+','+literal(scope.cfg.p)+')');}
    catch(e){tell('Профиль клавиши AI не сохранён: '+e.message,true);}
  }
  scope.save=function(){try{check(scope.cfg);save();tell('Настройки сохранены в UI.');}catch(e){tell(e.message,true);}};
  scope.preset=function(id){scope.cfg=personal(id==='daily'?.6:1);if(id==='stock'){scope.cfg.p=defaults();scope.cfg.o.risk=.3;scope.cfg.o.speed=100;scope.cfg.o.lane='on';}tell('Профиль загружен в редактор. Нажми Применить или Старт.');};
  scope.resetParam=function(p){scope.cfg.p[p.key]=p.def;};
  scope.resetParams=function(){scope.cfg.p=defaults();tell('Параметры сброшены в редакторе.');};
  scope.saveSlot=function(){try{check(scope.cfg);scope.slots[scope.slotName]=clone(scope.cfg);save();tell('Профиль '+scope.slotName+' сохранён.');}catch(e){tell(e.message,true);}};
  scope.loadSlot=function(){if(!scope.slots[scope.slotName]){tell('Слот пуст.',true);return;}scope.cfg=normalize(scope.slots[scope.slotName]);tell('Профиль загружен в редактор.');};
  scope.readActual=function(){if(!scope.actual||Date.now()-lastVehicle>3500){tell('Нет свежих данных AI.',true);return;}var a=scope.actual;PARAMS.forEach(function(p){if(a.params&&valid(p,a.params[p.key]))scope.cfg.p[p.key]=a.params[p.key];});if(Number.isFinite(a.routeSpeed))scope.cfg.o.speed=Math.round(a.routeSpeed*3600)/1000;if(Number.isFinite(a.risk))scope.cfg.o.risk=a.risk;if(scope.enums.speedMode.indexOf(a.speedMode)>=0)scope.cfg.o.speedMode=a.speedMode;if(scope.enums.lane.indexOf(a.lane)>=0)scope.cfg.o.lane=a.lane;if(scope.enums.avoid.indexOf(a.avoid)>=0)scope.cfg.o.avoid=a.avoid;if(Number.isFinite(a.drivability))scope.cfg.o.drivability=a.drivability;tell('Считаны доступные значения; профиль скорости, traction, racing и recovery остаются в редакторе.');};
  scope.action=function(action,arg){if(!scope.hasVehicle()){tell('Нет активного автомобиля.',true);return;}if(pending&&action!=='stop'&&action!=='brake')return;try{var o={},p={};if(['start','apply','advancedStart','mode','slotTraffic','span','play','setTarget'].indexOf(action)>=0){if(action!=='apply')scope.overrideNotice='';check(scope.cfg);o=scope.cfg.o;p=scope.cfg.p;}else if(action==='quickDrive'){var speed=scope.cfg.o.speed,risk=scope.cfg.o.risk;if(!Number.isFinite(speed)||speed<0||speed>1000)throw Error('Скорость: 0–1000 км/ч');if(!Number.isFinite(risk)||risk<0||risk>1)throw Error('Risk: 0–1');arg={speed:speed,risk:risk};}else if(action==='params'){PARAMS.forEach(function(s){if(!valid(s,scope.cfg.p[s.key]))throw Error('Проверь '+s.key);});p=scope.cfg.p;}if(action==='stopPoint'&&(!Number.isFinite(arg)||arg<0))throw Error('Некорректная дистанция');var n=++seq;call('dispatch('+[action,scope.ctx.id,n,o,p,arg].map(literal).join(',')+')');pending={n:n,at:Date.now(),action:action};tell('Команда отправлена: '+action);if(['start','apply','params','advancedStart','mode','slotTraffic','span','play','setTarget','quickDrive'].indexOf(action)>=0)save();}catch(e){tell(e.message,true);}};
  scope.$on('SoulsAIHudContext',function(_,d){scope.$evalAsync(function(){if(!d)return;lastContext=Date.now();if(scope.ctx.id!==d.id){scope.actual=null;scope.overrideNotice='';lastVehicle=0;pending=null;}scope.ctx=d;});});
  scope.$on('SoulsAIHudVehicle',function(_,d){scope.$evalAsync(function(){if(d&&d.id===scope.ctx.id){scope.actual=d;lastVehicle=Date.now();}});});
  scope.$on('SoulsAIHudOverride',function(_,d){scope.$evalAsync(function(){if(!d||d.id!==scope.ctx.id)return;var names={steering:'руль',throttle:'газ',brake:'тормоз',parkingbrake:'ручник'};scope.overrideNotice=d.ok?'Ручное управление: '+(names[d.control]||d.control):'Ошибка перехвата: '+d.message;tell(scope.overrideNotice,!d.ok);poll();});});
  scope.$on('SoulsAIHudHotkeyNotice',function(_,d){scope.$evalAsync(function(){if(d&&d.message)tell(d.message,!d.ok);});});
  scope.$on('SoulsAIHudResult',function(_,d){scope.$evalAsync(function(){if(!d||!pending||d.request!==pending.n)return;pending=null;tell(d.ok?'Выполнено в Vehicle Lua: '+d.action:d.message,!d.ok);});});
  attachFloatingGeometry(scope,element,$window);
  var timer=$interval(poll,750);poll();scope.$on('$destroy',function(){dead=true;$interval.cancel(timer);});
}};}]);
})();
