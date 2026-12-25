// The game runs at a stable, private origin so that moving the executable
// between folders does not disconnect it from its local save.
#include <windows.h>
#include <roapi.h>
#include <shlobj.h>
#include <shlwapi.h>
#include <wrl.h>
#include <string>
#include <algorithm>
#include "WebView2.h"
#include "updates.h"

using Microsoft::WRL::Callback;
using Microsoft::WRL::ComPtr;
constexpr wchar_t page[] = L"https://mosslight.invalid/index.html";
static const std::wstring windowTitle = L"Mosslight  ·  The Living Valley  ·  " + updates::version();
static const wchar_t* title = windowTitle.c_str();
constexpr UINT toggleScreen = WM_APP + 1, notices = WM_APP + 2, failed = WM_APP + 3;
static HWND window;
static ComPtr<ICoreWebView2Controller> controller;
static ComPtr<ICoreWebView2> web;
static ComPtr<ICoreWebView2Environment> environment;
static WINDOWPLACEMENT saved = {sizeof(WINDOWPLACEMENT)};
static bool fullscreen = false;
static bool checking = false;
static bool pendingCheck = false;
static int checkResult = 2;
static ULONGLONG deadline = 0;

// The package check gets its own profile, window class and bounded lifetime.
// It only passes once the embedded game renders a frame with a live context.
static void checkFrame() {
    if (GetTickCount64() >= deadline) {
        PostMessage(window, WM_CLOSE, 0, 0);
        return;
    }
    if (!web || pendingCheck) return;
    pendingCheck = true;
    HRESULT status = web->ExecuteScript(
        LR"JS((()=>{
            const c=document.querySelector('#world'),s=document.querySelector('#splash');
            if(!c||!s||!s.hidden||c.width<1||c.height<1)return false;
            const gl=c.getContext('webgl2');
            return !!gl&&!gl.isContextLost()&&gl.getError()===0;
        })())JS",
        Callback<ICoreWebView2ExecuteScriptCompletedHandler>(
            [](HRESULT hr, LPCWSTR result) -> HRESULT {
                pendingCheck = false;
                if (window && SUCCEEDED(hr) && result && !wcscmp(result,L"true")) {
                    checkResult = 0;
                    PostMessage(window, WM_CLOSE, 0, 0);
                }
                return S_OK;
            }).Get());
    if (FAILED(status)) pendingCheck = false;
}

struct Resource {
    const BYTE* data;
    DWORD size;
};

static Resource resource(WORD id) {
    HRSRC item = FindResource(nullptr, MAKEINTRESOURCE(id), RT_RCDATA);
    return {static_cast<const BYTE*>(LockResource(LoadResource(nullptr, item))),
            SizeofResource(nullptr, item)};
}

static INT_PTR CALLBACK about(HWND dialog, UINT msg, WPARAM wp, LPARAM) {
    if (msg == WM_INITDIALOG) {
        std::wstring all;
        for (WORD id : {WORD(102), WORD(103)}) {
            const auto r = resource(id);
            if (!r.size || !r.data) continue;
            std::wstring part(r.size, L'\0');
            part.resize(MultiByteToWideChar(CP_UTF8, 0, reinterpret_cast<const char*>(r.data),
                                            r.size, part.data(), r.size));
            for (auto c : part) {
                if (c == L'\n') all += L'\r';
                if (c != L'\r') all += c;
            }
            all += L"\r\n\r\n";
        }
        SetDlgItemText(dialog, 105, all.c_str());
        SendMessage(GetDlgItem(dialog, 105), EM_SETSEL, 0, 0);
        return TRUE;
    }
    if (msg == WM_COMMAND && (LOWORD(wp) == IDOK || LOWORD(wp) == IDCANCEL)) {
        EndDialog(dialog, 0);
        return TRUE;
    }
    return FALSE;
}

static void resizeView() {
    if (!controller) return;
    RECT bounds{};
    GetClientRect(window, &bounds);
    if (bounds.right && bounds.bottom) controller->put_Bounds(bounds);
    controller->put_IsVisible(!IsIconic(window));
}

static void toggleFullscreen() {
    if (!fullscreen) {
        GetWindowPlacement(window, &saved);
        MONITORINFO m{sizeof(MONITORINFO)};
        GetMonitorInfo(MonitorFromWindow(window, MONITOR_DEFAULTTONEAREST), &m);
        const RECT& r = m.rcMonitor;
        fullscreen = true;
        SetWindowLongPtr(window, GWL_STYLE, WS_POPUP | WS_VISIBLE);
        SetWindowPos(window, HWND_TOP, r.left, r.top, r.right - r.left, r.bottom - r.top,
                     SWP_FRAMECHANGED | SWP_NOOWNERZORDER);
    } else {
        fullscreen = false;
        SetWindowLongPtr(window, GWL_STYLE, WS_OVERLAPPEDWINDOW | WS_VISIBLE);
        SetWindowPlacement(window, &saved);
        SetWindowPos(window, nullptr, 0, 0, 0, 0, SWP_FRAMECHANGED | SWP_NOZORDER |
                     SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE);
    }
    resizeView();
}

static LRESULT CALLBACK procedure(HWND hwnd, UINT msg, WPARAM wp, LPARAM lp) {
    switch (msg) {
    case WM_SIZE:
        resizeView();
        return 0;
    case WM_MOVE:
        if (controller) controller->NotifyParentWindowPositionChanged();
        break;
    case WM_DPICHANGED: {
        auto r = reinterpret_cast<RECT*>(lp);
        if (!fullscreen) SetWindowPos(hwnd, nullptr, r->left, r->top, r->right - r->left,
                                      r->bottom - r->top, SWP_NOZORDER | SWP_NOACTIVATE);
        return 0;
    }
    case WM_SETFOCUS:
        if (controller) controller->MoveFocus(COREWEBVIEW2_MOVE_FOCUS_REASON_PROGRAMMATIC);
        return 0;
    case toggleScreen:
        toggleFullscreen();
        return 0;
    case notices:
        DialogBox(GetModuleHandle(nullptr), MAKEINTRESOURCE(104), hwnd, about);
        return 0;
    case WM_TIMER:
        if (checking && wp == 1) { checkFrame(); return 0; }
        break;
    case failed:
        if (checking) { checkResult = 3; DestroyWindow(hwnd); return 0; }
        MessageBox(hwnd, L"Mosslight couldn't start the game view.\n\n"
            L"Check that the Microsoft Edge WebView2 Runtime is installed and your local "
            L"save folder is writable. You can also open Mosslight.html from the release "
            L"in a WebGL 2 browser.", title, MB_ICONERROR);
        DestroyWindow(hwnd);
        return 0;
    case WM_DESTROY:
        if (controller) controller->Close();
        web.Reset();
        controller.Reset();
        environment.Reset();
        window = nullptr;
        PostQuitMessage(0);
        return 0;
    }
    return DefWindowProc(hwnd, msg, wp, lp);
}

static HRESULT serve(ICoreWebView2*, ICoreWebView2WebResourceRequestedEventArgs* event) {
    ComPtr<ICoreWebView2WebResourceRequest> request;
    LPWSTR uri = nullptr;
    if (FAILED(event->get_Request(&request)) || FAILED(request->get_Uri(&uri))) return E_FAIL;
    bool mainPage = uri && wcscmp(uri, page) == 0;
    CoTaskMemFree(uri);
    ComPtr<IStream> data;
    if (mainPage) {
        auto game = resource(101);
        if (game.data && game.size) data.Attach(SHCreateMemStream(game.data, game.size));
        if (!data) return E_FAIL;
    }
    ComPtr<ICoreWebView2WebResourceResponse> response;
    HRESULT hr = environment->CreateWebResourceResponse(data.Get(), mainPage ? 200 : 204,
        mainPage ? L"OK" : L"No Content",
        L"Content-Type: text/html; charset=utf-8\r\nCache-Control: no-store", &response);
    return FAILED(hr) ? hr : event->put_Response(response.Get());
}

static HRESULT controllerReady(HRESULT status, ICoreWebView2Controller* view) {
    if (!window) return S_OK;
    auto fail = []() { PostMessage(window, failed, 0, 0); return S_OK; };
    if (FAILED(status) || !view || FAILED(view->get_CoreWebView2(&web))) return fail();
    controller = view;
    ComPtr<ICoreWebView2Settings> settings;
    if (SUCCEEDED(web->get_Settings(&settings))) {
        settings->put_AreDefaultContextMenusEnabled(FALSE);
        settings->put_AreDevToolsEnabled(FALSE);
        settings->put_IsZoomControlEnabled(FALSE);
        settings->put_IsStatusBarEnabled(FALSE);
    }
    EventRegistrationToken token{};
    if (FAILED(web->AddWebResourceRequestedFilter(L"https://mosslight.invalid/*",
                                                   COREWEBVIEW2_WEB_RESOURCE_CONTEXT_ALL)) ||
        FAILED(web->add_WebResourceRequested(
            Callback<ICoreWebView2WebResourceRequestedEventHandler>(serve).Get(), &token))) return fail();

    web->add_NavigationStarting(Callback<ICoreWebView2NavigationStartingEventHandler>(
        [](ICoreWebView2*, ICoreWebView2NavigationStartingEventArgs* e) -> HRESULT {
            LPWSTR uri = nullptr;
            e->get_Uri(&uri);
            if (!uri || wcscmp(uri, page)) e->put_Cancel(TRUE);
            CoTaskMemFree(uri);
            return S_OK;
        }).Get(), &token);
    web->add_NavigationCompleted(Callback<ICoreWebView2NavigationCompletedEventHandler>(
        [](ICoreWebView2*, ICoreWebView2NavigationCompletedEventArgs* e) -> HRESULT {
            BOOL ok = FALSE;
            e->get_IsSuccess(&ok);
            COREWEBVIEW2_WEB_ERROR_STATUS error{};
            e->get_WebErrorStatus(&error);
            if (window && !ok && error != COREWEBVIEW2_WEB_ERROR_STATUS_OPERATION_CANCELED)
                PostMessage(window, failed, 0, 0);
            return S_OK;
        }).Get(), &token);
    controller->add_AcceleratorKeyPressed(Callback<ICoreWebView2AcceleratorKeyPressedEventHandler>(
        [](ICoreWebView2Controller*, ICoreWebView2AcceleratorKeyPressedEventArgs* e) -> HRESULT {
            UINT key{};
            COREWEBVIEW2_KEY_EVENT_KIND kind{};
            INT bits{};
            e->get_VirtualKey(&key);
            e->get_KeyEventKind(&kind);
            e->get_KeyEventLParam(&bits);
            if (key == VK_F11 || key == VK_F1) {
                e->put_Handled(TRUE);
                if (kind == COREWEBVIEW2_KEY_EVENT_KIND_KEY_DOWN && !(bits & (1 << 30)))
                    PostMessage(window, key == VK_F11 ? toggleScreen : notices, 0, 0);
            }
            return S_OK;
        }).Get(), &token);
    resizeView();
    if (FAILED(web->Navigate(page))) return fail();
    if (GetForegroundWindow() == window) view->MoveFocus(COREWEBVIEW2_MOVE_FOCUS_REASON_PROGRAMMATIC);
    return S_OK;
}

static HRESULT start() {
    std::wstring folder;
    if (checking) {
        wchar_t temp[MAX_PATH + 1]{};
        DWORD n = GetTempPathW(MAX_PATH + 1, temp);
        if (!n || n > MAX_PATH) return E_FAIL;
        folder = std::wstring(temp) + L"Mosslight-QA-" + std::to_wstring(GetCurrentProcessId())
            + L"-" + std::to_wstring(GetTickCount64());
        if (!CreateDirectory(folder.c_str(), nullptr)) return HRESULT_FROM_WIN32(GetLastError());
    } else {
        PWSTR local = nullptr;
        HRESULT hr = SHGetKnownFolderPath(FOLDERID_LocalAppData, 0, nullptr, &local);
        if (FAILED(hr)) return hr;
        folder = std::wstring(local) + L"\\Mosslight";
        CoTaskMemFree(local);
        if (!CreateDirectory(folder.c_str(), nullptr) && GetLastError() != ERROR_ALREADY_EXISTS)
            return HRESULT_FROM_WIN32(GetLastError());
        folder += L"\\WebView2";
    }
    return CreateCoreWebView2EnvironmentWithOptions(nullptr, folder.c_str(), nullptr,
        Callback<ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler>(
        [](HRESULT status, ICoreWebView2Environment* env) -> HRESULT {
            if (!window) return S_OK;
            if (FAILED(status) || !env) {
                PostMessage(window, failed, 0, 0);
                return S_OK;
            }
            environment = env;
            if (FAILED(env->CreateCoreWebView2Controller(window,
                Callback<ICoreWebView2CreateCoreWebView2ControllerCompletedHandler>(controllerReady).Get())))
                PostMessage(window, failed, 0, 0);
            return S_OK;
        }).Get());
}

int WINAPI wWinMain(HINSTANCE instance, HINSTANCE, PWSTR args, int show) {
    SetProcessDpiAwarenessContext(DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2);
    // Reopen a running game instead of writing to one save from two windows.
    // Windows PowerShell can put a space after the last argument.
    std::wstring command(args);
    command.erase(command.find_last_not_of(L" \r\n\t") + 1);
    checking = command == L"--smoke-test";
    if (HWND existing = FindWindow(L"MosslightWindow", nullptr); existing && !checking) {
        if (IsIconic(existing)) ShowWindow(existing, SW_RESTORE);
        SetForegroundWindow(existing);
        return 0;
    }
    if (FAILED(RoInitialize(RO_INIT_SINGLETHREADED))) return 1;
    if (!checking && updates::onLaunch(args)) {
        RoUninitialize();
        return 0;
    }
    WNDCLASS wc{};
    wc.hInstance = instance;
    wc.lpfnWndProc = procedure;
    wc.lpszClassName = checking ? L"MosslightTestWindow" : L"MosslightWindow";
    wc.hCursor = LoadCursor(nullptr, IDC_ARROW);
    wc.hIcon = LoadIcon(instance, MAKEINTRESOURCE(1));
    wc.hbrBackground = CreateSolidBrush(RGB(28, 49, 42));
    RegisterClass(&wc);
    RECT work{};
    SystemParametersInfo(SPI_GETWORKAREA, 0, &work, 0);
    RECT frame{0, 0, 1280, 720};
    AdjustWindowRectExForDpi(&frame, WS_OVERLAPPEDWINDOW, FALSE, 0, GetDpiForSystem());
    int width = (std::min)(frame.right - frame.left, work.right - work.left);
    int height = (std::min)(frame.bottom - frame.top, work.bottom - work.top);
    window = CreateWindow(wc.lpszClassName, title, WS_OVERLAPPEDWINDOW,
        (work.left + work.right - width) / 2, (work.top + work.bottom - height) / 2,
        width, height, nullptr, nullptr, instance, nullptr);
    if (window) {
        if (checking) {
            deadline = GetTickCount64() + 90000;
            if (!SetTimer(window, 1, 500, nullptr)) PostMessage(window, failed, 0, 0);
        } else ShowWindow(window, show);
        if (FAILED(start())) PostMessage(window, failed, 0, 0);
        MSG event{};
        while (GetMessage(&event, nullptr, 0, 0) > 0) {
            TranslateMessage(&event);
            DispatchMessage(&event);
        }
    }
    UnregisterClass(wc.lpszClassName, instance);
    DeleteObject(wc.hbrBackground);
    RoUninitialize();
    return checking ? checkResult : 0;
}
