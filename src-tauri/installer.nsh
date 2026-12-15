!macro NSIS_HOOK_POSTUNINSTALL
  ; Keep user data. Remove only the startup entry owned by this installation.
  ReadRegStr $0 HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "Lock In"
  StrCmp $0 '"$INSTDIR\lock-in.exe" --auto' 0 +2
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "Lock In"
!macroend
