// Portable, per-user updates. The downloaded shortcut always remains a usable
// offline copy. Only the fixed Mosslight release feed supplies Windows updates.
#define NOMINMAX
#include "updates.h"
#include "out/version.h"
#include <windows.h>
#include <commctrl.h>
#include <shlobj.h>
#include <winhttp.h>
#include <bcrypt.h>
#include <wincrypt.h>
#include <winrt/Windows.Data.Json.h>
#include <winrt/Windows.Foundation.Collections.h>
#include <array>
#include <atomic>
#include <filesystem>
#include <stdexcept>
#include <memory>
#include <optional>
#include <sstream>
#include <thread>
#include <vector>

#pragma comment(lib, "windowsapp.lib")
#pragma comment(lib, "comctl32.lib")
#pragma comment(lib, "winhttp.lib")
#pragma comment(lib, "bcrypt.lib")
#pragma comment(lib, "crypt32.lib")
#pragma comment(lib, "version.lib")
#pragma comment(lib, "shell32.lib")
#pragma comment(lib, "advapi32.lib")
#pragma comment(lib, "ole32.lib")
#pragma comment(linker, "/manifestdependency:\"type='win32' name='Microsoft.Windows.Common-Controls' version='6.0.0.0' processorArchitecture='*' publicKeyToken='6595b64144ccf1df' language='*'\"")

namespace updates {
using namespace winrt::Windows::Data::Json;
using std::wstring;
using std::filesystem::path;
using Bytes = std::vector<BYTE>;
using Version = std::array<unsigned, 3>;
constexpr DWORD maxGame = 128 * 1024 * 1024;
constexpr wchar_t repo[] = L"/nathanpannn/Mosslight/releases/download/";
constexpr wchar_t feed[] = L"/repos/nathanpannn/Mosslight/releases?per_page=10";
constexpr int bot = 41898282; // GitHub Actions
constexpr WPARAM checkLimitMs = 4500;

wstring version() {
    constexpr wchar_t tag[] = L"v" VERSION_TEXT;
    return tag;
}

static Version parse(const wstring& tag) {
    if (tag.empty() || tag[0] != L'v') throw std::invalid_argument("tag");
    Version numbers{};
    size_t i = 1;
    for (size_t part = 0; part < numbers.size(); ++part) {
        auto& n = numbers[part];
        if (i >= tag.size() || tag[i] < L'0' || tag[i] > L'9') throw std::invalid_argument("version");
        size_t first = i;
        while (i < tag.size() && tag[i] >= L'0' && tag[i] <= L'9') {
            n = n * 10 + tag[i++] - L'0';
            if (n > 65535 || (i > first + 1 && tag[first] == L'0')) throw std::invalid_argument("component");
        }
        if (part + 1 < numbers.size() && (i == tag.size() || tag[i++] != L'.')) throw std::invalid_argument("separator");
    }
    if (tag.substr(i) != L"-alpha") throw std::invalid_argument("channel");
    return numbers;
}

struct Release {
    wstring tag, digest;
    DWORD size{};
    wstring name() const { return L"Mosslight-" + tag + L"-win-x64.exe"; }
    wstring endpoint() const { return repo + tag + L"/" + name(); }
    bool valid() const {
        return size > 0 && size <= maxGame && digest.size() == 64 &&
               digest.find_first_not_of(L"0123456789abcdef") == wstring::npos;
    }
};

static std::optional<Release> newer(const std::string& json, Version current) {
    std::optional<Release> best;
    for (auto const& entry : JsonArray::Parse(winrt::to_hstring(json))) {
        try {
            auto release = entry.GetObject();
            if (release.GetNamedBoolean(L"draft") || !release.GetNamedBoolean(L"prerelease") ||
                release.GetNamedObject(L"author").GetNamedNumber(L"id") != bot) continue;
            Release item{release.GetNamedString(L"tag_name").c_str()};
            auto number = parse(item.tag);
            if (number <= current) continue;
            for (auto const& value : release.GetNamedArray(L"assets")) {
                auto asset = value.GetObject();
                if (asset.GetNamedString(L"name") != item.name() ||
                    asset.GetNamedString(L"state") != L"uploaded" ||
                    asset.GetNamedObject(L"uploader").GetNamedNumber(L"id") != bot ||
                    asset.GetNamedString(L"browser_download_url") != L"https://github.com" + item.endpoint()) continue;
                const double size = asset.GetNamedNumber(L"size");
                const wstring digest{asset.GetNamedString(L"digest")};
                if (!(size > 0 && size <= maxGame) || size != DWORD(size) || digest.compare(0, 7, L"sha256:")) continue;
                item.size = DWORD(size);
                item.digest = digest.substr(7);
                if (item.valid()) {
                    best = item;
                    current = number;
                    break;
                }
            }
        } catch (...) { /* Ignore unrecognized releases. */ }
    }
    return best;
}

static wstring sha256(const Bytes& bytes) {
    BYTE hash[32];
    if (BCryptHash(BCRYPT_SHA256_ALG_HANDLE, nullptr, 0, const_cast<BYTE*>(bytes.data()),
                   DWORD(bytes.size()), hash, sizeof hash) < 0) throw std::runtime_error("hash");
    constexpr wchar_t hex[] = L"0123456789abcdef";
    wstring result;
    for (auto b : hash) { result += hex[b >> 4]; result += hex[b & 15]; }
    return result;
}

struct Transfer {
    std::atomic<bool> cancel{false};
    std::atomic<unsigned> percent{0};
};

using Http = std::unique_ptr<void, decltype(&WinHttpCloseHandle)>;
static Bytes fetch(const Release* item, Transfer& state) {
    Http session(WinHttpOpen(L"Mosslight-Windows", WINHTTP_ACCESS_TYPE_AUTOMATIC_PROXY,
        nullptr, nullptr, 0), WinHttpCloseHandle);
    if (!session || !WinHttpSetTimeouts(session.get(), 3000, 4000, 5000, item ? 15000 : 3500)) return {};
    const DWORD limit = item ? item->size : 1024 * 1024;
    wstring host = item ? L"github.com" : L"api.github.com";
    wstring uri = item ? item->endpoint() : feed;
    for (int hop = 0; hop <= 1; ++hop) {
        Http server(WinHttpConnect(session.get(), host.c_str(), INTERNET_DEFAULT_HTTPS_PORT, 0), WinHttpCloseHandle);
        if (!server) return {};
        Http request(WinHttpOpenRequest(server.get(), L"GET", uri.c_str(), nullptr, nullptr, nullptr,
                                       WINHTTP_FLAG_SECURE), WinHttpCloseHandle);
        auto h = request.get();
        DWORD disabled = WINHTTP_DISABLE_REDIRECTS | WINHTTP_DISABLE_COOKIES | WINHTTP_DISABLE_AUTHENTICATION;
        if (!h || !WinHttpSetOption(h, WINHTTP_OPTION_DISABLE_FEATURE, &disabled, sizeof disabled) ||
            !WinHttpSendRequest(h, nullptr, 0, nullptr, 0, 0, 0) || !WinHttpReceiveResponse(h, nullptr)) return {};
        DWORD status{}, size = sizeof status;
        if (!WinHttpQueryHeaders(h, WINHTTP_QUERY_STATUS_CODE | WINHTTP_QUERY_FLAG_NUMBER,
                                  nullptr, &status, &size, nullptr)) return {};
        if (item && !hop && (status == 302 || status == 307)) {
            wchar_t location[8192]{};
            size = sizeof location;
            if (!WinHttpQueryHeaders(h, WINHTTP_QUERY_LOCATION, nullptr, location, &size, nullptr)) return {};
            host = L"release-assets.githubusercontent.com";
            wstring prefix = L"https://" + host;
            uri = location;
            if (uri.find(prefix + L"/") != 0) return {};
            uri.erase(0, prefix.size());
            continue;
        }
        if (status != 200) return {};
        Bytes result;
        if (item) result.reserve(limit);
        BYTE buffer[65536];
        while (!state.cancel) {
            DWORD read{};
            if (!WinHttpReadData(h, buffer, sizeof buffer, &read) || result.size() + read > limit) return {};
            if (!read) return result;
            result.insert(result.end(), buffer, buffer + read);
            if (item) state.percent = unsigned(result.size() * 100 / limit);
        }
        break;
    }
    return {};
}

// Two private slots let a running game install its successor without replacing
// the active binary. A protected, atomic pointer is the only startup record.
struct Slot {
    Release release;
    char id = 'A';
    path file(const path& dir) const { return dir / (id == 'A' ? L"game-A.exe" : L"game-B.exe"); }
};

static Bytes protect(Bytes data, bool seal) {
    DATA_BLOB in{DWORD(data.size()), data.data()}, out{};
    if (!(seal ? CryptProtectData(&in, L"Mosslight", nullptr, nullptr, nullptr, CRYPTPROTECT_UI_FORBIDDEN, &out)
               : CryptUnprotectData(&in, nullptr, nullptr, nullptr, nullptr, CRYPTPROTECT_UI_FORBIDDEN, &out)))
        throw std::runtime_error("update record");
    std::unique_ptr<void, decltype(&LocalFree)> holder(out.pbData, LocalFree);
    return Bytes(out.pbData, out.pbData + out.cbData);
}

static winrt::handle openLocked(const path& file) {
    HANDLE h = CreateFileW(file.c_str(), GENERIC_READ, FILE_SHARE_READ, nullptr,
                           OPEN_EXISTING, FILE_FLAG_OPEN_REPARSE_POINT, nullptr);
    if (h == INVALID_HANDLE_VALUE) throw std::runtime_error("open");
    return winrt::handle(h);
}

static Bytes readFile(HANDLE h, DWORD limit) {
    LARGE_INTEGER length{};
    if (!GetFileSizeEx(h, &length) || length.QuadPart < 1 || length.QuadPart > limit)
        throw std::runtime_error("length");
    Bytes data(length.LowPart);
    DWORD read{};
    if (!ReadFile(h, data.data(), length.LowPart, &read, nullptr) || read != length.LowPart)
        throw std::runtime_error("read");
    return data;
}

static void writeAtomic(const path& file, const Bytes& data) {
    const path temp = file.wstring() + L"." + std::to_wstring(GetCurrentProcessId()) + L".part";
    HANDLE h = CreateFileW(temp.c_str(), GENERIC_WRITE, 0, nullptr, CREATE_NEW, FILE_ATTRIBUTE_NORMAL, nullptr);
    if (h == INVALID_HANDLE_VALUE) throw std::runtime_error("create");
    DWORD count{};
    const bool done = WriteFile(h, data.data(), DWORD(data.size()), &count, nullptr) &&
                      count == data.size() && FlushFileBuffers(h);
    CloseHandle(h);
    if (!done || !MoveFileExW(temp.c_str(), file.c_str(), MOVEFILE_REPLACE_EXISTING | MOVEFILE_WRITE_THROUGH)) {
        DeleteFileW(temp.c_str());
        throw std::runtime_error("commit");
    }
}

static Bytes record(const Slot& slot) {
    const auto& r = slot.release;
    std::ostringstream text;
    text << slot.id << ' ' << winrt::to_string(r.tag) << ' ' << r.size << ' ' << winrt::to_string(r.digest);
    const auto line = text.str();
    return protect(Bytes(line.begin(), line.end()), true);
}

static std::optional<Slot> active(const path& dir) noexcept {
    try {
        auto data = protect(readFile(openLocked(dir / L"current.dat").get(), 4096), false);
        std::istringstream text(std::string(data.begin(), data.end()));
        Slot slot;
        std::string tag, digest;
        if (!(text >> slot.id >> tag >> slot.release.size >> digest) || (slot.id != 'A' && slot.id != 'B'))
            return {};
        slot.release.tag.assign(tag.begin(), tag.end());
        slot.release.digest.assign(digest.begin(), digest.end());
        parse(slot.release.tag);
        if (slot.release.valid()) return slot;
    } catch (...) {}
    return {};
}

static winrt::handle verified(const path& dir, const Slot& slot) {
    const auto file = slot.file(dir);
    const auto& item = slot.release;
    auto lock = openLocked(file);
    auto data = readFile(lock.get(), item.size);
    if (data.size() != item.size || sha256(data) != item.digest) throw std::runtime_error("digest");
    DWORD ignored{};
    Bytes info(GetFileVersionInfoSizeW(file.c_str(), &ignored));
    void* value{};
    UINT length{};
    if (info.empty() || !GetFileVersionInfoW(file.c_str(), 0, DWORD(info.size()), info.data()) ||
        !VerQueryValueW(info.data(), L"\\StringFileInfo\\040904B0\\ProductVersion", &value, &length) ||
        !length || L"v" + wstring(static_cast<wchar_t*>(value)) != item.tag)
        throw std::runtime_error("version");
    return lock;
}

static bool launch(const path& exe, bool updated) {
    STARTUPINFOW startup{sizeof startup};
    PROCESS_INFORMATION child{};
    wstring command = L"\"" + exe.wstring() + L"\"" + (updated ? L" --updated" : L"");
    if (!CreateProcessW(exe.c_str(), command.data(), nullptr, nullptr, FALSE, 0, nullptr,
                        exe.parent_path().c_str(), &startup, &child)) return false;
    CloseHandle(child.hThread);
    // A successful CreateProcess can still be followed by a loader failure.
    DWORD status{};
    const bool failed = WaitForSingleObject(child.hProcess, 300) == WAIT_OBJECT_0 &&
                        GetExitCodeProcess(child.hProcess, &status) && status != 0;
    CloseHandle(child.hProcess);
    return !failed;
}

using StartGame = bool (*)(const path&, bool);
static bool useCached(const path& dir, const Slot& slot, Version current, StartGame startGame) {
    if (parse(slot.release.tag) <= current) return false;
    const auto lock = verified(dir, slot);
    return startGame(slot.file(dir), false);
}

static bool install(const path& dir, const Release& offered, const Bytes& game, StartGame startGame) {
    if (!offered.valid() || game.size() != offered.size || sha256(game) != offered.digest) return false;
    std::filesystem::create_directories(dir);
    const auto old = active(dir);
    if (old && parse(old->release.tag) > parse(offered.tag)) return false;
    const Slot next{offered, old && old->id == 'A' ? 'B' : 'A'};
    writeAtomic(next.file(dir), game);
    const auto lock = verified(dir, next);
    const auto pointer = dir / L"current.dat";
    writeAtomic(pointer, record(next));
    if (startGame(next.file(dir), true)) return true;
    if (old) writeAtomic(pointer, record(*old));
    else DeleteFileW(pointer.c_str());
    return false;
}

static bool elevated() {
    HANDLE h{};
    if (!OpenProcessToken(GetCurrentProcess(), TOKEN_QUERY, &h)) return true;
    winrt::handle token(h);
    TOKEN_ELEVATION level{};
    DWORD bytes{};
    return !GetTokenInformation(token.get(), TokenElevation, &level, sizeof level, &bytes) ||
           level.TokenIsElevated;
}

struct Progress {
    Transfer transfer;
    std::atomic<bool> done{false};
    bool downloading{};
    bool accepted{};
    Bytes data;
};

static HRESULT CALLBACK tick(HWND dialog, UINT message, WPARAM elapsed, LPARAM, LONG_PTR param) {
    auto& state = *reinterpret_cast<Progress*>(param);
    if (message == TDN_CREATED && !state.downloading)
        SendMessage(dialog, TDM_SET_PROGRESS_BAR_MARQUEE, TRUE, 24);
    if (message == TDN_TIMER) {
        if (state.downloading)
            SendMessage(dialog, TDM_SET_PROGRESS_BAR_POS, state.transfer.percent.load(), 0);
        if (state.done || (!state.downloading && elapsed >= checkLimitMs)) {
            state.accepted = state.done.load();
            SendMessage(dialog, TDM_CLICK_BUTTON, IDCANCEL, 0);
        }
    }
    return S_OK;
}

static TASKDIALOGCONFIG dialogConfig() {
    TASKDIALOGCONFIG dialog{sizeof dialog};
    dialog.dwFlags = TDF_USE_HICON_MAIN | TDF_ALLOW_DIALOG_CANCELLATION | TDF_SIZE_TO_CONTENT;
    dialog.hMainIcon = LoadIcon(GetModuleHandle(nullptr), MAKEINTRESOURCE(1));
    dialog.pszWindowTitle = L"Mosslight  ·  The Living Valley";
    return dialog;
}

// The UI stays responsive even when DNS, a proxy or GitHub is slow. The
// worker owns its buffers and never writes files or starts a process.
static Bytes transfer(std::optional<Release> item = {}) {
    auto state = std::make_shared<Progress>();
    state->downloading = bool(item);
    std::thread([state, item] {
        try { state->data = fetch(item ? &*item : nullptr, state->transfer); } catch (...) {}
        state->done = true;
    }).detach();
    if (!item) {
        for (int i = 0; i < 15 && !state->done; ++i) Sleep(20);
        if (state->done) return std::move(state->data);
    }
    auto dialog = dialogConfig();
    dialog.dwFlags |= TDF_CALLBACK_TIMER | (item ? TDF_SHOW_PROGRESS_BAR : TDF_SHOW_MARQUEE_PROGRESS_BAR);
    const wstring heading = item ? L"Downloading Mosslight " + item->tag : L"Checking for updates…";
    const wstring copy = L"You can start " + version() + L" at any time.";
    dialog.pszMainInstruction = heading.c_str();
    dialog.pszContent = copy.c_str();
    TASKDIALOG_BUTTON button{IDCANCEL, L"Play current version"};
    dialog.pButtons = &button;
    dialog.cButtons = 1;
    dialog.pfCallback = tick;
    dialog.lpCallbackData = reinterpret_cast<LONG_PTR>(state.get());
    if (FAILED(TaskDialogIndirect(&dialog, nullptr, nullptr, nullptr)) || !state->accepted) {
        state->transfer.cancel = true;
        return {};
    }
    if (item && state->data.empty()) throw std::runtime_error("download");
    return std::move(state->data);
}

static bool offer(const Release& item) {
    auto dialog = dialogConfig();
    const wstring heading = L"Mosslight " + item.tag + L" is available";
    const wstring text = L"Update from " + version() + L" now? The Windows app will download " +
        std::to_wstring((item.size + 999999) / 1000000) + L" MB from GitHub and start the new game. "
        L"Your saves and settings stay in place.\n\nThis Windows alpha is unsigned.";
    dialog.pszMainInstruction = heading.c_str();
    dialog.pszContent = text.c_str();
    TASKDIALOG_BUTTON buttons[]{{IDYES, L"Update and play"}, {IDCANCEL, L"Play current version"}};
    dialog.pButtons = buttons;
    dialog.cButtons = 2;
    dialog.nDefaultButton = IDYES;
    int result{};
    return SUCCEEDED(TaskDialogIndirect(&dialog, &result, nullptr, nullptr)) && result == IDYES;
}

bool onLaunch(const wchar_t* args) noexcept {
    // Shift always starts the embedded version. Never launch a per-user
    // download with an elevated token, or recheck immediately after upgrading.
    if ((GetAsyncKeyState(VK_SHIFT) & 0x8000) || !wcscmp(args, L"--updated") || elevated()) return false;
    bool installing = false;
    try {
        winrt::handle mutex(CreateMutexW(nullptr, FALSE, L"Local\\MosslightUpdateCheck"));
        if (!mutex) return false;
        auto acquired = WaitForSingleObject(mutex.get(), 1500);
        if (acquired == WAIT_TIMEOUT) return true;
        if (acquired != WAIT_OBJECT_0 && acquired != WAIT_ABANDONED) return false;
        struct Unlock {
            HANDLE handle;
            ~Unlock() { ReleaseMutex(handle); }
        } unlock{mutex.get()};
        if (FindWindowW(L"MosslightWindow", nullptr)) return true;
        PWSTR local{};
        if (FAILED(SHGetKnownFolderPath(FOLDERID_LocalAppData, 0, nullptr, &local))) return false;
        path dir = path(local) / L"Mosslight" / L"Updates";
        CoTaskMemFree(local);
        auto current = parse(version());
        if (const auto slot = active(dir)) {
            try { if (useCached(dir, *slot, current, launch)) return true; }
            catch (...) { /* Fall back to the embedded game and allow repair. */ }
        }
        const auto metadata = transfer();
        if (metadata.empty()) return false;
        const auto item = newer(std::string(metadata.begin(), metadata.end()), current);
        if (!item || !offer(*item)) return false;
        installing = true;
        const auto game = transfer(item);
        if (game.empty()) return false;
        if (install(dir, *item, game, launch)) return true;
    } catch (...) { /* Startup must still work without a network or writable cache. */ }
    if (installing) MessageBoxW(nullptr, L"The update could not be downloaded, verified or installed. "
        L"Mosslight will open your current version and try again next time.",
        L"Mosslight", MB_OK | MB_ICONINFORMATION);
    return false;
}
}
