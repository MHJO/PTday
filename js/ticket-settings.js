// ========================================
// 이용권 설정
// ========================================

const defaultBaseCount = document.querySelector("#defaultBaseCount");
const defaultBonusCount = document.querySelector("#defaultBonusCount");
const alertCount = document.querySelector("#alertCount");
const ticketAlertToggle = document.querySelector("#ticketAlertToggle");
const saveTicketSettingsBtn = document.querySelector("#saveTicketSettingsBtn");

// 기본 설정값
const DEFAULT_TICKET_SETTINGS = {
  defaultBaseCount: 10,
  defaultBonusCount: 0,
  alertCount: 3,
  ticketAlertEnabled: true,
};

// 설정 불러오기
async function loadTicketSettings() {
  try {
    await openDB();

    const baseCount = await getSetting("defaultBaseCount");
    const bonusCount = await getSetting("defaultBonusCount");
    const alert = await getSetting("alertCount");
    const alertEnabled = await getSetting("ticketAlertEnabled");

    defaultBaseCount.value =
      baseCount ?? DEFAULT_TICKET_SETTINGS.defaultBaseCount;

    defaultBonusCount.value =
      bonusCount ?? DEFAULT_TICKET_SETTINGS.defaultBonusCount;

    alertCount.value = alert ?? DEFAULT_TICKET_SETTINGS.alertCount;

    ticketAlertToggle.checked =
      alertEnabled ?? DEFAULT_TICKET_SETTINGS.ticketAlertEnabled;
  } catch (error) {
    console.error("이용권 설정 불러오기 실패:", error);
  }
}

// 설정 저장
async function saveTicketSettings() {
  const baseCount = Number(defaultBaseCount.value);
  const bonusCount = Number(defaultBonusCount.value);
  const alertThreshold = Number(alertCount.value);

  // 입력값 검증
  if (!Number.isInteger(baseCount) || baseCount < 1) {
    alert("기본 이용 횟수는 1회 이상 입력해 주세요.");
    return;
  }

  if (!Number.isInteger(bonusCount) || bonusCount < 0) {
    alert("기본 보너스 횟수는 0회 이상 입력해 주세요.");
    return;
  }

  if (!Number.isInteger(alertThreshold) || alertThreshold < 0) {
    alert("잔여 횟수 알림 기준은 0회 이상 입력해 주세요.");
    return;
  }

  try {
    await openDB();

    await saveSetting("defaultBaseCount", baseCount);
    await saveSetting("defaultBonusCount", bonusCount);
    await saveSetting("alertCount", alertThreshold);
    await saveSetting("ticketAlertEnabled", ticketAlertToggle.checked);

    alert("이용권 설정이 저장되었습니다.");
  } catch (error) {
    console.error("이용권 설정 저장 실패:", error);
    alert("이용권 설정 저장 중 오류가 발생했습니다.");
  }
}

// 저장 버튼 이벤트
saveTicketSettingsBtn.addEventListener("click", saveTicketSettings);

// 페이지 초기화
loadTicketSettings();
