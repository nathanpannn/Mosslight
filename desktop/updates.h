#pragma once
#include <string>

namespace updates {
    std::wstring version();
    // True when another instance has taken over this launch.
    bool onLaunch(const wchar_t* args) noexcept;
}
