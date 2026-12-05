-- Restore the player's configured shifting behavior when a HUD AI session ends.
local M = {}
local pending, fallback, last = false, nil, nil
local function valid(mode) return mode == 'arcade' or mode == 'realistic' end
local function preferred()
  if settings and type(settings.getValue) == 'function' then
    local ok, value = pcall(settings.getValue, 'defaultGearboxBehavior')
    if ok and valid(value) then return value end
  end
  if valid(fallback) then return fallback end
end
local function report(ok, mode, reason, message)
  last = {ok=ok, mode=mode, reason=reason, message=message}
  if guihooks and obj then
    pcall(guihooks.trigger, 'SoulsAIHudGearbox', {id=obj:getID(), ok=ok, mode=mode, reason=reason, message=message})
  end
  if not ok then print('[Souls AI HUD] Gearbox restore: '..tostring(message)) end
end
function M.cancel() pending=false; fallback=nil; last=nil end
function M.arm(defaultMode)
  pending=true; fallback=valid(defaultMode) and defaultMode or nil; last=nil
end
function M.finish(reason)
  if not pending then return end
  local s=ai and ai.getState and ai.getState()
  if not s or s.mode ~= 'disabled' then return end
  pending=false -- exactly once, never change the gearbox while driving manually
  local mode=preferred(); fallback=nil
  if not mode then report(false,nil,reason,'defaultGearboxBehavior unavailable'); return end
  local c=controller and controller.mainController
  if not c or type(c.setGearboxMode)~='function' then
    report(false,mode,reason,'setGearboxMode unavailable'); return
  end
  local ok, err=pcall(c.setGearboxMode,mode)
  if ok then report(true,mode,reason,nil) else report(false,mode,reason,tostring(err)) end
end
function M.updateGFX() if pending then M.finish('ai-ended') end end
function M.getStatus() return {pending=pending,last=last} end
-- A reset cancels the old route and lets the stock controller initialize normally.
function M.onReset() M.cancel() end
function M.onExtensionUnloaded() M.cancel() end
return M
