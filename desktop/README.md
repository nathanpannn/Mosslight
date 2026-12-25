# Mosslight for Windows

Download the file ending in **-win-x64.exe** from the [newest release](https://github.com/nathanpannn/Mosslight/releases) and double-click it. The game opens in its own window, with no game installer or local server. This preview is unsigned.

The app targets Windows 10 or 11 on x64 and requires the [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/) and hardware-accelerated WebGL 2. If WebView2 is unavailable, download **Mosslight.html** instead and open it in a compatible desktop browser.

Use **F11** for fullscreen, **Esc** for settings and **F1** for WebView2 SDK notices. Follow the glowing tracks with **WASD** and left-click the first crate. Press **U** for stories. See the [game guide](../README.md) for the full controls.

The app serves the embedded game from memory. Progress and preferences live in the app profile under `%LOCALAPPDATA%\Mosslight\WebView2`. You can move the executable without moving your save. The browser edition uses separate storage.

## Build from source

Use Visual Studio 2022 with the x64 C++ build tools and Windows SDK. Restore Microsoft.Web.WebView2 1.0.4370.26 to the NuGet global packages folder. One way is to use the .NET SDK from this folder in PowerShell.

```powershell
dotnet new classlib --output out/restore
dotnet add out/restore package Microsoft.Web.WebView2 --version 1.0.4370.26
.\build.cmd
```

The script embeds the repository's **Mosslight.html**, the app icon and the SDK license and notices into a single executable in **out**. It links the loader and C++ runtime statically. The WebView2 Runtime itself stays on the player's machine.

If you edit the game source, run `npm ci`, `npm test` and `npm run build` from the repository root before running `desktop\build.cmd`.

The default version comes from `version.txt`. To reproduce the version number of a particular tag, check out that tag and pass the numeric part to the build script, for example `.\build.cmd 0.3.0`.
