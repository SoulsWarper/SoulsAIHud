local specs = {
  lookAheadKv = "number",
  minStTargetDist = "number",
  planErrorSmoothing = "bool",
  str = "number",
  stt = "number",
  staticFrictionCoefMult = "number",
  throttleKp = "number",
  targetSpeedSmootherRate = "number",
  throttleTcs = "onoff",
  understeerThrottleControl = "onoff",
  oversteerThrottleControl = "onoff",
  underSteerBrakeControl = "onoff",
  abBrakeControl = "onoff",
  turnForceCoef = "number",
  springForceIntegratorDispLim = "number",
  edgeDist = "number",
  applyWidthMarginOffset = "bool",
  driveStyle = "text",
  awarenessForceCoef = "number",
  trafficWaitTime = "number",
  enableElectrics = "bool",
}
local M = {}
local targetById = {}
local hotkeyProfilePath = '/settings/souls_aihud_hotkey.json'
local hotkeyRequest = 0
local function finite(v) return type(v)=="number" and v==v and math.abs(v)<math.huge end
local function literal(v)
  if type(v)=="string" then return string.format("%q", v) end
  if type(v)=="boolean" then return tostring(v) end
  if finite(v) then return string.format("%.17g",v) end
  error("Unsupported value")
end
local function tab(t)
  local parts = {}
  for k,v in pairs(t) do parts[#parts+1] = "["..literal(k).."]="..literal(v) end
  table.sort(parts)
  return "{"..table.concat(parts,",").."}"
end
local function oneOf(v, list)
  for _,x in ipairs(list) do if v==x then return true end end
  return false
end
local function validateParams(p)
  assert(type(p)=="table", "Missing parameters")
  local out={}
  for k,v in pairs(p) do
    local kind=specs[k]
    assert(kind, "Unknown parameter: "..tostring(k))
    assert((kind=="number" and finite(v)) or (kind=="bool" and type(v)=="boolean") or
      (kind=="onoff" and oneOf(v,{"on","off"})) or
      (kind=="text" and type(v)=="string" and #v<=64 and v:match("^[%w_%.%-]+$")), "Invalid parameter: "..k)
    out[k]=v
  end
  return out
end
local function validateOptions(o)
  assert(type(o)=="table", "Missing options")
  assert(finite(o.speed) and o.speed>=0 and o.speed<=1000,"Speed must be 0..1000 km/h (HUD guard)")
  assert(finite(o.risk) and o.risk>=0 and o.risk<=1,"Risk must be 0..1")
  assert(finite(o.laps) and o.laps>=1 and o.laps<=100 and o.laps%1==0,"Invalid laps")
  assert(oneOf(o.speedMode,{"limit","set","legal","off"}),"Invalid speed mode")
  assert(oneOf(o.lane,{"on","off"}),"Invalid lane option")
  assert(oneOf(o.avoid,{"auto","on","off"}),"Invalid avoidance option")
  assert(oneOf(o.profile,{"Back","ForwBack","default"}),"Invalid profile")
  assert(oneOf(o.traction,{1,2}),"Invalid traction model")
  assert(type(o.racing)=="boolean","Invalid racing option")
  assert(oneOf(o.debug,{"keep","off","speeds","target","route","trajectory"}),"Invalid debug option")
  assert(finite(o.drivability) and o.drivability>=0 and o.drivability<=1,"Invalid drivability (0..1)")
  assert(type(o.recovery)=="boolean","Invalid recovery option")
  assert(type(o.overrideEnabled)=="boolean" and type(o.overrideSteering)=="boolean" and type(o.overridePedals)=="boolean","Invalid takeover switches")
  assert(finite(o.overrideSteerThreshold) and o.overrideSteerThreshold>=0.01 and o.overrideSteerThreshold<=1,"Steering threshold must be 0.01..1")
  assert(finite(o.overridePedalThreshold) and o.overridePedalThreshold>=0.01 and o.overridePedalThreshold<=1,"Pedal threshold must be 0.01..1")
  return o
end
local function gps()
  local r=core_groundMarkers and core_groundMarkers.routePathTmp
  if type(r)=="table" and #r>0 then
    local p=r[#r]
    if p and p.x and p.y then return p,#r end
  end
  return nil,0
end
local function resolve()
  local p=gps(); assert(p,"No GPS route: select a destination first")
  local g=map.getMap(); assert(g and g.nodes,"Road graph unavailable")
  local best,bd=nil,math.huge
  for n,nd in pairs(g.nodes) do
    if nd.pos then
      local dx,dy=nd.pos.x-p.x,nd.pos.y-p.y
      local d=dx*dx+dy*dy
      if d<bd then best,bd=n,d end
    end
  end
  assert(best~=nil,"No road waypoint")
  return tostring(best),math.sqrt(bd)
end
local function getVehicle(expected)
  local v=be:getPlayerVehicle(0)
  assert(v,"No active vehicle")
  local id=v:getID()
  if expected then assert(id==expected,"Vehicle changed; refresh HUD") end
  return v,id
end
local function emit(kind,data) guihooks.trigger(kind,data) end
-- A separate GE-side snapshot makes the bind independent of the UI lifecycle.
-- Only fully validated profiles are eligible for a keyboard start.
local function hotkeyProfile(o,p)
  validateOptions(o)
  local params=validateParams(p)
  for k in pairs(specs) do assert(params[k]~=nil, "Missing parameter: "..k) end
  local options={}
  for _,k in ipairs({"speed","risk","laps","speedMode","lane","avoid","profile","traction","racing","debug","drivability","recovery","overrideEnabled","overrideSteering","overridePedals","overrideSteerThreshold","overridePedalThreshold"}) do
    options[k]=o[k]
  end
  return {version=1,o=options,p=params}
end
local function hotkeyNotice(message,ok)
  if log then log(ok and "I" or "W","SoulsAIHud",message) end
  emit("SoulsAIHudHotkeyNotice",{message=message,ok=ok})
  if guihooks and type(guihooks.message)=="function" then
    pcall(guihooks.message,message,4,"souls_aihud_hotkey")
  end
end
function M.saveHotkeyProfile(o,p)
  local ok,err=pcall(function()
    local profile=hotkeyProfile(o,p)
    assert(jsonWriteFile(hotkeyProfilePath,profile,true)~=false,"Cannot write hotkey profile")
    local saved=jsonReadFile(hotkeyProfilePath)
    assert(type(saved)=="table" and saved.version==1 and type(saved.o)=="table" and type(saved.p)=="table","Cannot read saved hotkey profile")
    for k,v in pairs(profile.o) do
      local actual=saved.o[k]
      assert(actual==v or (finite(actual) and finite(v) and math.abs(actual-v)<=1e-12*math.max(1,math.abs(v))),"Hotkey profile verification failed: "..k)
    end
    for k,v in pairs(profile.p) do
      local actual=saved.p[k]
      assert(actual==v or (finite(actual) and finite(v) and math.abs(actual-v)<=1e-12*math.max(1,math.abs(v))),"Hotkey profile verification failed: "..k)
    end
  end)
  if not ok then hotkeyNotice("Профиль клавиши AI не сохранён: "..tostring(err),false) end
  return ok
end
function M.startFromBinding()
  local ok,err=pcall(function()
    local v,id=getVehicle()
    assert(gps(),"Сначала укажи цель GPS")
    local saved=jsonReadFile(hotkeyProfilePath)
    assert(type(saved)=="table" and saved.version==1,"Сначала открой Souls AI и нажми «Сохранить»")
    local profile=hotkeyProfile(saved.o,saved.p)
    hotkeyRequest=hotkeyRequest-1
    -- Use a distinct negative request ID so HUD acknowledgements cannot collide.
    M.dispatch("start",id,hotkeyRequest,profile.o,profile.p)
  end)
  if not ok then hotkeyNotice("Souls AI: "..tostring(err),false) end
  return ok
end
local function reportCode(id)
  local keys={}
  for k in pairs(specs) do keys[#keys+1]=literal(k) end
  table.sort(keys)
  return "local s=ai.getState(); local p=ai.getParameters(); local q={}; for _,k in ipairs({"..table.concat(keys,",").."}) do local v=p[k]; if type(v)=='number' or type(v)=='string' or type(v)=='boolean' then q[k]=v end end; guihooks.trigger('SoulsAIHudVehicle',{id="..id..",mode=s.mode or 'unknown',debug=s.debugMode or 'off',speedMode=s.speedMode or 'off',routeSpeed=s.routeSpeed,risk=s.extAggression,lane=s.driveInLaneFlag,avoid=s.extAvoidCars,drivability=s.cutOffDrivability,params=q,script=extensions.souls_aihudScript and extensions.souls_aihudScript.getStatus() or {recording=false,hasRecording=false},gearbox=extensions.souls_aihudGearbox and extensions.souls_aihudGearbox.getStatus() or {pending=false},override=extensions.souls_aihudOverride and extensions.souls_aihudOverride.getStatus() or {armed=false,installed=false}})"
end
local function send(v,id,code,action,request)
  local feedback="guihooks.trigger('SoulsAIHudResult',{id="..id..",request="..request..",action="..literal(action)..",ok=ok,message=ok and 'Vehicle Lua completed' or tostring(err)})"
  local hotkeyFeedback=""
  if request<0 then
    hotkeyFeedback="; if obj and obj.queueGameEngineLua then obj:queueGameEngineLua('if extensions.souls_aihud then extensions.souls_aihud.onHotkeyResult("..id..","..request..",'..tostring(ok)..','..string.format('%q',ok and '' or tostring(err))..') end') end"
  end
  v:queueLuaCommand("local ok,err=pcall(function() "..code.." end); "..feedback..hotkeyFeedback.."; local ok2,err2=pcall(function() "..reportCode(id).." end); if not ok2 then print('[Souls AI HUD] '..tostring(err2)) end")
end
local function extra(o)
  return "ai.setSpeed("..literal(o.speed/3.6).."); ai.setSpeedMode("..literal(o.speedMode).."); ai.setAggression("..literal(o.risk).."); ai.setAvoidCars("..literal(o.avoid).."); ai.driveInLane("..literal(o.lane).."); ai.setRacing("..literal(o.racing).."); ai.setSpeedProfileMode("..(o.profile=="default" and "nil" or literal(o.profile)).."); ai.setTractionModel("..literal(o.traction).."); ai.setCutOffDrivability("..literal(o.drivability).."); ai.setRecoverOnCrash("..literal(o.recovery)..");"
end
local overrideRef="extensions.souls_aihudOverride"
local gearboxRef="extensions.souls_aihudGearbox"
local function gearboxStartChunk()
  local mode
  if settings and type(settings.getValue)=="function" then
    local ok,value=pcall(settings.getValue,"defaultGearboxBehavior")
    if ok and oneOf(value,{"arcade","realistic"}) then mode=value end
  end
  return "assert(not (extensions.souls_aihudScript and extensions.souls_aihudScript.isRecording()), 'Finish recording first'); if not "..gearboxRef.." then extensions.load('souls_aihudGearbox') end; assert("..gearboxRef..", 'Gearbox restore extension unavailable'); "..gearboxRef..".cancel(); ", gearboxRef..".arm("..(mode and literal(mode) or "nil").."); "
end
local function gearboxFinishChunk(reason)
  return "if "..gearboxRef.." then "..gearboxRef..".finish("..literal(reason)..") end; "
end
local function disarmChunk()
  return "if "..overrideRef.." then "..overrideRef..".disarm() end; "
end
local function takeoverChunk(o)
  local c={enabled=o.overrideEnabled,steering=o.overrideSteering,pedals=o.overridePedals,steerThreshold=o.overrideSteerThreshold,pedalThreshold=o.overridePedalThreshold}
  if not o.overrideEnabled then return disarmChunk() end
  return "if not "..overrideRef.." then extensions.load('souls_aihudOverride') end; assert("..overrideRef..", 'Manual takeover extension unavailable'); "..overrideRef..".configure("..tab(c).."); "
end
local function armChunk(o,request)
  if not o.overrideEnabled then return "" end
  return "if ai.getState().mode~='disabled' then "..overrideRef..".arm("..literal(request)..") end; "
end
local function debugChunk(mode)
  if mode=="keep" then return "local dm=ai.getState().debugMode; if dm=='rays' or dm=='all' then ai.setVehicleDebugMode({debugMode='off'}) end;" end
  return "ai.setVehicleDebugMode({debugMode="..literal(mode).."});"
end
function M.poll()
  local v=be:getPlayerVehicle(0)
  local _,n=gps()
  if not v then emit('SoulsAIHudContext',{id=-1,routePoints=n}); return end
  local id=v:getID()
  local speed=0
  pcall(function() speed=v:getVelocity():length()*3.6 end)
  local target=targetById[id]
  emit('SoulsAIHudContext',{id=id,speed=speed,routePoints=n,target=target and target.name or '',offset=target and target.offset or nil})
  v:queueLuaCommand("local ok,err=pcall(function() "..reportCode(id).." end); if not ok then print('[Souls AI HUD] '..tostring(err)) end")
end
local function waypoint(n)
  assert(type(n)=="string" and #n<=64 and n:match("^[%w_%.%-]+$"),"Invalid waypoint name")
  local g=map.getMap(); assert(g and g.nodes and g.nodes[n],"Unknown waypoint: "..n)
  return n
end
local function pathList(nodes)
  assert(type(nodes)=="table" and #nodes>=1 and #nodes<=256,"Expected 1..256 waypoints")
  local out={}; for i,n in ipairs(nodes) do out[i]=literal(waypoint(n)) end
  return "{"..table.concat(out,",").."}"
end
local function speedsTable(speeds)
  assert(type(speeds)=="table","Missing waypoint speeds")
  local out={}; local count=0
  for n,s in pairs(speeds) do count=count+1; assert(count<=256 and finite(s) and s>=0,"Invalid waypoint speed"); out[waypoint(n)]=s/3.6 end
  return tab(out)
end
local function newSession(o,request,command,applyExtras,p)
  local gi,ga=gearboxStartChunk()
  local code=gi..disarmChunk()..takeoverChunk(o).."ai.setMode('disabled'); "..command.."; "..ga..armChunk(o,request)
  if applyExtras then code=code..extra(o).." ai.setParameters("..tab(p).."); " end
  return code..debugChunk(o.debug)
end
local scriptRef="extensions.souls_aihudScript"
local function scriptInit() return "if not "..scriptRef.." then extensions.load('souls_aihudScript') end; assert("..scriptRef..", 'Script extension unavailable'); " end
function M.dispatch(action,expected,request,o,p,arg)
  local ok,err=pcall(function()
    assert(finite(request) and request%1==0,"Invalid request")
    local v,id=getVehicle(expected)
    local code
    if action=="start" then
      o=validateOptions(o); p=validateParams(p)
      local node,dist=resolve()
      local opts={noOfLaps=o.laps,driveInLane=o.lane,avoidCars=o.avoid,routeSpeed=o.speed/3.6,routeSpeedMode=(o.speedMode=="set" and "set" or "limit"),aggression=o.risk}
      local path=tab(opts):sub(1,-2)..",wpTargetList={"..literal(node).."}}"
      local gearInit,gearArm=gearboxStartChunk()
      code=gearInit..disarmChunk()..takeoverChunk(o).."ai.setMode('disabled'); ai.setRacing("..literal(o.racing).."); ai.setCutOffDrivability("..literal(o.drivability).."); ai.driveUsingPath("..path.."); "..gearArm..armChunk(o,request)..extra(o).." ai.setParameters("..tab(p).."); "..debugChunk(o.debug)
      targetById[id]={name=node,offset=dist,token=request}
    elseif action=="apply" then
      o=validateOptions(o); p=validateParams(p)
      code=takeoverChunk(o)..armChunk(o,request)..extra(o).." ai.setParameters("..tab(p).."); "..debugChunk(o.debug)
      if targetById[id] then targetById[id].token=request end
    elseif action=="quickDrive" then
      assert(type(arg)=="table" and finite(arg.speed) and arg.speed>=0 and arg.speed<=1000,"Invalid speed (0..1000 km/h)")
      assert(finite(arg.risk) and arg.risk>=0 and arg.risk<=1,"Invalid risk (0..1)")
      code="ai.setSpeed("..literal(arg.speed/3.6).."); ai.setAggression("..literal(arg.risk)..");"
    elseif action=="params" then code="ai.setParameters("..tab(validateParams(p))..");"
    elseif action=="stop" then code=disarmChunk().."if extensions.souls_aihudScript and extensions.souls_aihudScript.isRecording() then extensions.souls_aihudScript.stopRecord() else ai.setMode('disabled') end;"..gearboxFinishChunk("manual-stop"); targetById[id]=nil
    elseif action=="brake" then code="if extensions.souls_aihudScript and extensions.souls_aihudScript.isRecording() then extensions.souls_aihudScript.stopRecord() end; ai.setMode('stop');"; targetById[id]=nil
    elseif action=="debug" then
      assert(oneOf(arg,{"off","speeds","target","route","trajectory"}),"Invalid debug mode"); code=debugChunk(arg)
    elseif action=="dump" then code="ai.dumpParameters(); dump(ai.getState());"
    elseif action=="dumpRoute" then code="ai.dumpCurrentRoute();"
    elseif action=="stopPoint" then assert(finite(arg) and arg>=0,"Invalid stop distance"); code="ai.setStopPoint(nil,"..literal(arg)..");"
    elseif action=="clearStopPoint" then code="ai.setStopPoint(nil);"
    elseif action=="advancedStart" then
      o=validateOptions(o); p=validateParams(p); assert(type(arg)=="table" and oneOf(arg.kind,{"targets","path"}),"Invalid route type")
      local nodes=pathList(arg.nodes); local speeds=speedsTable(arg.speeds)
      local opts={noOfLaps=o.laps,driveInLane=o.lane,avoidCars=o.avoid,routeSpeed=o.speed/3.6,routeSpeedMode=(o.speedMode=="set" and "set" or "limit"),aggression=o.risk}
      local route=tab(opts):sub(1,-2)..","..(arg.kind=="path" and "path" or "wpTargetList").."="..nodes..",wpSpeeds="..speeds.."}"
      code=newSession(o,request,"ai.setRacing("..literal(o.racing).."); ai.setCutOffDrivability("..literal(o.drivability).."); ai.driveUsingPath("..route..")",true,p); targetById[id]=nil
    elseif action=="setPath" then
      local nodes=pathList(arg.nodes); code="assert(ai.getState().mode=='manual','Manual mode required'); ai.setPath("..nodes..");"; targetById[id]=nil
    elseif action=="setTarget" then
      o=validateOptions(o); p=validateParams(p); code=newSession(o,request,"ai.setMode('manual'); ai.setTarget("..literal(waypoint(arg))..")",true,p); targetById[id]=nil
    elseif action=="aggressionMode" then
      assert(oneOf(arg,{"fixed","rubberBand"}),"Invalid aggression mode"); code="ai.setAggressionMode("..(arg=="fixed" and "nil" or literal(arg))..");"
    elseif action=="laneChange" then
      assert(type(arg)=="table" and finite(arg.distance) and arg.distance>0 and finite(arg.offset),"Invalid lane change"); code="ai.laneChange(nil,"..literal(arg.distance)..","..literal(arg.offset)..");"
    elseif action=="stopPointAdv" then
      assert(type(arg)=="table" and finite(arg.distance) and arg.distance>=0 and type(arg.avoidJunction)=="boolean","Invalid stop point"); code="ai.setStopPoint(nil,"..literal(arg.distance)..",{avoidJunction="..literal(arg.avoidJunction).."});"
    elseif action=="clearSpeed" then code="ai.setSpeed(nil);"
    elseif action=="mode" or action=="span" then
      o=validateOptions(o); assert(action=="span" or oneOf(arg,{"random","traffic","flee","chase","follow"}),"Invalid mode")
      local cmd=action=="span" and ("ai.spanMap("..literal(o.drivability)..")") or ("ai.setMode("..literal(arg)..")")
      code=newSession(o,request,cmd,false); targetById[id]=nil
    elseif action=="targetObject" then assert(finite(arg) and arg%1==0 and arg>=-1,"Invalid target ID"); code="ai.setTargetObjectID("..literal(arg)..");"
    elseif action=="pullOver" then assert(type(arg)=="boolean","Invalid pull over"); code="ai.setPullOver("..literal(arg)..");"
    elseif action=="fastPhysics" then assert(type(arg)=="boolean","Invalid fast physics"); code="ai.setEnableFastPhysicsforTraffic("..literal(arg)..");"
    elseif action=="slotTraffic" then
      o=validateOptions(o); assert(type(arg)=="table" and finite(arg.x) and finite(arg.y) and finite(arg.z) and finite(arg.speed) and arg.speed>=0,"Invalid slot target")
      local cmd="ai.setSlotTrafficTarget("..literal(arg.x)..","..literal(arg.y)..","..literal(arg.z)..","..literal(arg.speed/3.6)..")"
      local gi,ga=gearboxStartChunk()
      code="if ai.getState().mode=='slotTraffic' then "..cmd.." else "..gi..disarmChunk()..takeoverChunk(o).."ai.setMode('disabled'); "..cmd.."; "..ga..armChunk(o,request).." end; "..debugChunk(o.debug); targetById[id]=nil
    elseif action=="record" then
      assert(type(arg)=="boolean","Invalid record speed switch"); code=scriptInit().."assert(not "..scriptRef..".isRecording(), 'Already recording'); "..disarmChunk().."ai.setMode('disabled');"..gearboxFinishChunk("before-recording")..scriptRef..".record("..literal(arg)..");"; targetById[id]=nil
    elseif action=="stopRecord" then code=scriptInit()..scriptRef..".stopRecord();"
    elseif action=="play" then
      assert(arg==true,"Replay not confirmed"); o=validateOptions(o); code=scriptInit().."assert("..scriptRef..".hasRecording(),'No recording in this vehicle'); "..newSession(o,request,scriptRef..".play()",false); targetById[id]=nil
    elseif action=="stopScript" then code=disarmChunk().."if "..scriptRef.." and "..scriptRef..".isRecording() then "..scriptRef..".stopRecord() else ai.scriptStop() end;"..gearboxFinishChunk("script-stop"); targetById[id]=nil
    elseif action=="scriptDebug" then assert(oneOf(arg,{"off","all"}),"Invalid script debug"); code="ai.setScriptDebugMode("..literal(arg)..");"
    elseif action=="edgeLane" or action=="roadContinuation" then
      assert(type(arg)=="table","Missing edge"); local a,b=literal(waypoint(arg.from)),literal(waypoint(arg.to)); local fn=action=="edgeLane" and "getEdgeLaneConfig" or "roadNaturalContinuation"; code="print('[Souls AI HUD] "..fn..": '..tostring(ai."..fn.."("..a..","..b..")));"
    elseif action=="log" then code="ai.startStopDataLog('SoulsAIHud');"
    else error("Unknown action") end
    send(v,id,code,action,request)
    M.poll()
  end)
  if not ok then
    emit('SoulsAIHudResult',{id=expected,request=request,action=action,ok=false,message=tostring(err)})
    if finite(request) and request<0 then hotkeyNotice("Souls AI: "..tostring(err),false) end
  end
end
function M.onHotkeyResult(id,request,ok,message)
  if not finite(request) or request>=0 then return end
  if ok then hotkeyNotice("Souls AI: команда запуска GPS выполнена",true)
  else hotkeyNotice("Souls AI: "..tostring(message),false) end
end
function M.onManualOverride(id,token)
  if targetById[id] and targetById[id].token==token then targetById[id]=nil end
end
-- A vehicle switch is not the end of an AI session.
-- Vehicle Lua gates takeover by playerInfo.firstPlayerSeated instead.
function M.onClientEndMission() targetById={} end
return M
