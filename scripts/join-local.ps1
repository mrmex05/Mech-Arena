param([Parameter(Mandatory)][string]$UserId,[Parameter(Mandatory)][string]$DisplayName,[string]$EventId=[guid]::NewGuid().ToString(),[string]$Source="local")
$body=@{source=$Source;externalUserId=$UserId;displayName=$DisplayName;eventId=$EventId}|ConvertTo-Json -Compress
Invoke-RestMethod -Method Post -Uri "http://127.0.0.1:4173/api/join" -ContentType "application/json; charset=utf-8" -Headers @{Authorization="Bearer "+$env:MECH_JOIN_TOKEN} -Body ([Text.Encoding]::UTF8.GetBytes($body))
