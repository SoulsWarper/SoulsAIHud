local M={}
local recording=false
local script=nil
function M.record(recordSpeed)
  assert(not recording,"Already recording")
  ai.startRecording(recordSpeed)
  recording=true
end
function M.stopRecord()
  assert(recording,"No recording in progress")
  local result=ai.stopRecording()
  recording=false
  assert(type(result)=="table","AI returned no recorded script")
  script=result
end
function M.isRecording() return recording end
function M.getStatus() return {recording=recording,hasRecording=M.hasRecording()} end
function M.hasRecording() return type(script)=="table" and not recording end
function M.play()
  assert(M.hasRecording(),"No recording in this vehicle")
  ai.startFollowing(script)
end
function M.onReset() recording=false; script=nil end
return M
