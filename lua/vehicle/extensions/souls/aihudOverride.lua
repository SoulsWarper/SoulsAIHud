-- Souls AI HUD 1.1: input-driven takeover; no game file replacements.
local M = {}
local config = {enabled=false, steering=true, pedals=true, steerThreshold=0.12, pedalThreshold=0.05}
local armed, reason, token = false, nil, nil
local originals, wrappers = {}, {}
local abs = math.abs
local function localFilter(filter, source)
  -- Be conservative: ignore AI and any explicit non-local source.
  return (source == nil or source == 'local') and
    (filter == 0 or filter == 1 or filter == 2 or filter == 3)
end
local function active()
  if not armed or not config.enabled then return false end
  if playerInfo and playerInfo.anyPlayerSeated == false then armed=false; return false end
  if not ai or not ai.getState then return false end
  local s=ai.getState()
  if not s or s.mode=='disabled' then armed=false; return false end
  return true
end
local function takeover(kind, value)
  if not active() then return end
  armed=false -- disarm before setMode, which may itself emit input events
  local ok, err=pcall(ai.setMode,'disabled')
  if not ok then
    armed=true
    pcall(guihooks.trigger,'SoulsAIHudOverride',{id=obj:getID(),control=kind,ok=false,message=tostring(err)})
    return
  end
  reason=kind
  if extensions and extensions.souls_aihudGearbox then
    pcall(extensions.souls_aihudGearbox.finish, "manual-override")
  end
  if obj and obj.queueGameEngineLua and token then
    pcall(function() obj:queueGameEngineLua(string.format('if extensions.souls_aihud then extensions.souls_aihud.onManualOverride(%d,%d) end',obj:getID(),token)) end)
  end
  pcall(guihooks.trigger,'SoulsAIHudOverride',{id=obj:getID(),control=kind,value=value,ok=true})
end
local function consider(kind,value,filter,source)
  if not armed or not config.enabled or not localFilter(filter,source) or type(value)~='number' then return end
  if kind=='steering' then
    if config.steering and abs(value)>=config.steerThreshold then takeover(kind,value) end
  elseif kind=='throttle' or kind=='brake' or kind=='clutch' or kind=='parkingbrake' then
    if config.pedals and abs(value)>=config.pedalThreshold then takeover(kind,value) end
  end
end
local function install()
  assert(input and type(input.event)=='function','input.event unavailable')
  if wrappers.event and input.event==wrappers.event then return end
  -- Do not stack wrappers if another extension changed input.event after installation.
  assert(not wrappers.event,'input.event replaced by another extension; reload vehicle')
  local function wrap(name, make)
    if type(input[name])~='function' then return end
    local orig=input[name]
    originals[name]=orig; wrappers[name]=make(orig); input[name]=wrappers[name]
  end
  wrap('event',function(orig) return function(kind,value,filter,angle,lockType,timestamp,source,...)
    consider(kind,value,filter,source)
    return orig(kind,value,filter,angle,lockType,timestamp,source,...)
  end end)
  -- These helpers can invoke the private local event(), bypassing input.event.
  wrap('kbdSteer',function(orig) return function(isRight,value,filter,...)
    consider('steering',value,filter,nil)
    return orig(isRight,value,filter,...)
  end end)
  wrap('padAccelerateBrake',function(orig) return function(value,filter,...)
    if type(value)=='number' then consider(value>=0 and 'throttle' or 'brake',abs(value),filter,nil) end
    return orig(value,filter,...)
  end end)
  wrap('toggleEvent',function(orig) return function(kind,...)
    if kind=='parkingbrake' and config.pedals then takeover(kind,1) end
    return orig(kind,...)
  end end)
end
function M.configure(c)
  if c.enabled then install() end
  armed=false
  config=c
end
function M.arm(session)
  reason=nil; token=session
  if config.enabled then install(); armed=true end
end
function M.disarm() armed=false; token=nil end
function M.getStatus()
  if armed then active() end
  return {armed=armed,reason=reason,installed=wrappers.event~=nil and input.event==wrappers.event}
end
function M.onReset() M.disarm(); reason=nil end
function M.onExtensionUnloaded()
  M.disarm()
  for name,wrapper in pairs(wrappers) do
    if input and input[name]==wrapper then input[name]=originals[name] end
  end
end
return M
