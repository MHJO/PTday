// 현재 테마 적용
function applyTheme(theme) {
  const selectedTheme = theme || "purple";

  document.documentElement.dataset.theme = selectedTheme;
}

// 다크 모드 적용
function applyDarkMode(enabled) {
  document.documentElement.dataset.mode = enabled ? "dark" : "light";
}

// IndexedDB에 저장된 설정 불러오기
async function loadThemeSettings() {
  try {
    await openDB();

    const savedTheme = await getSetting("theme");
    const savedDarkMode = await getSetting("darkMode");

    applyTheme(savedTheme || "purple");
    applyDarkMode(savedDarkMode === true);
  } catch (error) {
    console.error("테마 설정 불러오기 실패:", error);

    applyTheme("purple");
    applyDarkMode(false);
  }
}

// 페이지 로드 시 실행
loadThemeSettings();
