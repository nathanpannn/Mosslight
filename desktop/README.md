# Mosslight for Windows

Download the file ending in **-win-x64.exe** from the [newest release](https://github.com/nathanpannn/Mosslight/releases/latest) and double-click it. The game opens in its own window, with no game installer or local server. This build is unsigned.

The app targets Windows 10 or 11 on x64 and requires the [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/) and hardware-accelerated WebGL 2. If WebView2 is unavailable, download **Mosslight.html** instead and open it in a compatible desktop browser.

Use **F11** for fullscreen, **Esc** for settings and **F1** for WebView2 SDK notices. Follow the glowing tracks with **WASD** and left-click the first crate. Press **U** for stories. See the [player guide](../GUIDE.md#controls) for the full controls.

The app serves the embedded game from memory. Progress and preferences live in the app profile under `%LOCALAPPDATA%\Mosslight\WebView2`. You can move the executable without moving your save. The browser edition uses separate storage.

## Updates

If you have an older copy, download **Mosslight-v0.5.0-win-x64.exe** or a later stable release once. Earlier launchers only recognize prereleases. You can rename it to **Mosslight.exe** and keep using that file or a shortcut to it. The title bar shows the version actually running.

On each normal launch, the app checks the public Mosslight GitHub releases. If a new stable Windows release is available, choose **Update and play** to download, verify and start it, or **Play current version** to skip. The check times out after a few seconds. Offline play uses the last verified version available on this PC. No GitHub login or administrator rights are needed.

The app accepts Windows x64 releases from this project's GitHub Actions publisher. It checks the download size, SHA-256 digest from GitHub and embedded product version. The build remains unsigned. Two update slots and a Windows-protected version record live in `%LOCALAPPDATA%\Mosslight\Updates`, separate from the save folder. Only the update check and approved download use GitHub. Save files stay local.

Hold **Shift** while opening the original file to bypass the updater and run its bundled version. Running as administrator also bypasses updates. If you need to reset the updater, close the game and rename just the **Updates** folder. Keep the **WebView2** folder for your saves.

## Build from source

Use Visual Studio 2022 with the x64 C++ build tools and Windows SDK. Restore Microsoft.Web.WebView2 1.0.4370.26 to the NuGet global packages folder. One way is to use the .NET SDK from this folder in PowerShell.

```powershell
dotnet new classlib --output out/restore
dotnet add out/restore package Microsoft.Web.WebView2 --version 1.0.4370.26
.\build.cmd
```

The script embeds the repository's **Mosslight.html**, the app icon and the SDK license and notices into a single executable in **out**. It links the loader and C++ runtime statically. The WebView2 Runtime itself stays on the player's machine.

If you edit the game source, run `npm ci`, `npm test` and `npm run build` from the repository root before running `desktop\build.cmd`.

The default version comes from `version.txt`. To reproduce the version number of a particular tag, check out that tag and pass the numeric part to the build script, for example `.\build.cmd 0.5.0`.

Run `.\build.cmd 0.5.0 test` to include the native updater tests. They use a temporary directory under **out** and launch a copy of the test program. For a separate online check, run `.\out\update-tests.exe --live` from this folder. It checks the current Windows release without executing the download.

The test build also starts the packaged game with `--smoke-test` in a hidden window. It uses a new temporary WebView2 profile and skips the updater. Exit code 0 confirms that Mosslight drew the first frame and the WebGL 2 context passed its error check. Code 2 indicates a startup timeout or window failure, and 3 indicates a WebView2 or navigation failure. Hosted runners without a working graphics runtime report a warning. A local test build treats either failure as an error.
