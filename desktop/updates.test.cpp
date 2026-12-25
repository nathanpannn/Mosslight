// Compiled with the same version resource as the Windows app. No player
// profiles are opened. The optional online check never runs a downloaded app.
#include "updates.cpp"
#include <iostream>
using namespace updates;

static void check(bool condition, const char* what) {
    if (!condition) throw std::runtime_error(what);
    std::cout << "OK  " << what << '\n';
}

static std::string entry(std::string tag, std::string hash = std::string(64, 'a')) {
    const auto name = "Mosslight-" + tag + "-win-x64.exe";
    return R"({"prerelease":false,"draft":false,"author":{"id":41898282},"tag_name":")" + tag +
        R"(","assets":[{"uploader":{"id":41898282},"state":"uploaded","size":123,"name":")" + name +
        R"(","browser_download_url":"https://github.com/nathanpannn/Mosslight/releases/download/)" +
        tag + "/" + name + R"(","digest":"sha256:)" + hash + R"("}]})";
}

static void metadata() {
    const auto before = parse(L"v0.3.9");
    auto json = "[" + entry("v0.3.10") + "," + entry("v0.3.9") + "]";
    auto best = newer(json, before);
    check(best && best->tag == L"v0.3.10", "numeric version ordering");
    check(!newer(json, parse(L"v0.3.10")), "equal and older releases skipped");
    auto reject = [&](std::string input) { return !newer("[" + input + "]", before); };
    check(reject(entry("v1.0.0-alpha")) && reject(entry("v9.0.0-beta")) && reject(entry("v1.0.0/other")) &&
          reject(entry("v1.0.0","bad")), "reject malformed versions and digests");
    const auto correct = entry("v1.0.0");
    for (const auto& [from,to] : std::vector<std::pair<std::string,std::string>>{
        {R"("draft":false)",R"("draft":true)"}, {R"("prerelease":false)",R"("prerelease":true)"}, {"41898282","1"}, {"github.com","example.org"}, {"uploaded","new"},
        {"-win-x64.exe",".zip"}, {"123","900000000"}}) {
        auto bad = correct;
        bad.replace(bad.find(from), from.size(), to);
        check(reject(bad), "reject untrusted release data");
    }
    check(sha256(Bytes{'a','b','c'}) == L"ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
          "Windows SHA-256 matches known data");
}

static void exercise(const path& dir, const Release& item, const Bytes& game) {
    auto pretend = [](const path&, bool updated) { return updated; };
    auto offline = [](const path&, bool updated) { return !updated; };
    check(!active(dir), "empty cache");
    check(!install(dir, item, Bytes{1,2,3}, pretend), "truncated download rejected");
    auto damaged = game;
    damaged.back() ^= 1;
    check(!install(dir,item,damaged,pretend), "corrupted download rejected");
    Release wrong = item;
    wrong.tag = L"v99.98.97";
    bool refused = false;
    try { install(dir,wrong,game,pretend); } catch (...) { refused = true; }
    check(refused && !active(dir), "product version mismatch rejected");
    check(install(dir,item,game,pretend), "verified update installed");
    auto old = active(dir).value();
    check(useCached(dir,old,{0,0,0},offline), "older launcher opens cached upgrade offline");
    check(!useCached(dir,old,parse(item.tag),offline), "no relaunch loop");
    check(!install(dir,item,game,offline) && active(dir)->id == old.id, "failed launch restores previous slot");
    check(install(dir,item,game,pretend) && active(dir)->id != old.id, "second update switches slots");
    auto next = active(dir).value();
    writeAtomic(next.file(dir),damaged);
    refused = false;
    try { useCached(dir,next,{0,0,0},offline); } catch (...) { refused = true; }
    check(refused, "cached binary checked again before launch");
    writeAtomic(dir / L"current.dat",Bytes{0,1,2});
    check(!active(dir), "unreadable cache record ignored");
    for (auto file : {old.file(dir),next.file(dir),dir / L"current.dat"}) std::filesystem::remove(file);
}

int wmain(int argc, wchar_t** argv) {
    try {
        winrt::init_apartment(winrt::apartment_type::single_threaded);
        if (argc == 2 && !wcscmp(argv[1], L"--updated")) {
            // Only the local test runner is launched in this part of the test.
            if (onLaunch(argv[1])) return 1;
            winrt::handle event(OpenEventW(EVENT_MODIFY_STATE, FALSE, L"Local\\MosslightLaunchTest"));
            return event && SetEvent(event.get()) ? 0 : 1;
        }
        const path dir = std::filesystem::current_path() / L"out" /
            (L"updater-test-" + std::to_wstring(GetCurrentProcessId()));
        if (!std::filesystem::create_directories(dir)) throw std::runtime_error("test path exists");
        metadata();
        if (argc == 2 && !wcscmp(argv[1], L"--live")) {
            Transfer state;
            auto data = fetch(nullptr,state);
            check(!data.empty(), "GitHub release list available");
            auto item = newer(std::string(data.begin(),data.end()),{0,0,0}).value();
            std::cout << winrt::to_string(item.tag) << "  " << item.size << " bytes\n";
            auto game = fetch(&item,state);
            check(game.size() == item.size && sha256(game) == item.digest, "live Windows download verified");
            exercise(dir,item,game);
        } else {
            Release item{version()};
            const auto app = path(L"out") / item.name();
            auto image = LoadLibraryExW(app.c_str(), nullptr, LOAD_LIBRARY_AS_IMAGE_RESOURCE | LOAD_LIBRARY_AS_DATAFILE);
            if (!image) throw std::runtime_error("game resource load failed");
            auto manifest = FindResourceW(image, MAKEINTRESOURCEW(1), RT_MANIFEST);
            if (!manifest) throw std::runtime_error("application manifest missing");
            const auto data = static_cast<const char*>(LockResource(LoadResource(image, manifest)));
            const std::string xml(data,SizeofResource(image, manifest));
            FreeLibrary(image);
            check(xml.find("Microsoft.Windows.Common-Controls") != std::string::npos, "app embeds Windows dialog support");
            auto game = readFile(openLocked(app).get(),maxGame);
            item.size = DWORD(game.size());
            item.digest = sha256(game);
            exercise(dir,item,game);
            auto self = readFile(openLocked(argv[0]).get(), maxGame);
            item.size = DWORD(self.size());
            item.digest = sha256(self);
            winrt::handle event(CreateEventW(nullptr, TRUE, FALSE, L"Local\\MosslightLaunchTest"));
            check(event && install(dir,item,self,launch) &&
                  WaitForSingleObject(event.get(), 10000) == WAIT_OBJECT_0, "launch verified local test process once");
            const path file = active(dir).value().file(dir);
            for (int i = 0; i < 100 && !DeleteFileW(file.c_str()); ++i) Sleep(50);
            std::filesystem::remove(dir / L"current.dat");
        }
        std::filesystem::remove(dir);
        return 0;
    } catch (const winrt::hresult_error& error) {
        std::wcerr << error.message().c_str() << '\n';
    } catch (const std::exception& error) {
        std::cerr << error.what() << '\n';
    }
    return 1;
}
