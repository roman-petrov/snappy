@powershell -NoProfile -ExecutionPolicy Bypass -Command "irm https://mise.run/powershell | iex"
@set "PATH=%USERPROFILE%\.local\bin;%LOCALAPPDATA%\mise\shims;%PATH%"
@call mise install --locked
