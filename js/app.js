/* ========================================
   1. 달력 기본 설정
======================================== */

// 현재 날짜
const today = new Date();

// 현재 표시 중인 달력의 연도와 월
let currentYear = today.getFullYear();
let currentMonth = today.getMonth();

/* ========================================
   2. 기본 설정
======================================== */
// IndexedDB에서 불러올 데이터
let attendanceData = [];
let paymentData = [];

/* ========================================
   3. 날짜 형식 변환
======================================== */

function formatDate(year, month, day) {
  const mm = String(month + 1).padStart(2, "0");
  const dd = String(day).padStart(2, "0");

  return `${year}-${mm}-${dd}`;
}

// 오늘 날짜 문자열
function getTodayString() {
  return formatDate(today.getFullYear(), today.getMonth(), today.getDate());
}

/* ========================================
   4. 이용권 정보 갱신
======================================== */

/* ========================================
   현재 이용권 정보
======================================== */

// 가장 최근에 등록한 결제 건 가져오기
function getCurrentPayment() {
  if (paymentData.length === 0) {
    return null;
  }

  return [...paymentData].sort((a, b) => b.id - a.id)[0];
}

// 특정 이용권의 출석 횟수 계산
function getUsedCount(paymentId) {
  return attendanceData.filter((item) => item.paymentId === paymentId).length;
}

/* ========================================
   이용권 정보 갱신
======================================== */
/* ========================================
   잔여 횟수 알림
======================================== */

async function updateTicketAlert(remaining) {
  const alertSection = document.getElementById("ticketAlertSection");
  const alertTitle = document.getElementById("ticketAlertTitle");
  const alertMessage = document.getElementById("ticketAlertMessage");

  try {
    const alertEnabled = await getSetting("ticketAlertEnabled");
    const alertThreshold = await getSetting("alertCount");

    if (alertEnabled === false) {
      alertSection.hidden = true;
      return;
    }

    const threshold = alertThreshold ?? 3;

    if (remaining > threshold) {
      alertSection.hidden = true;
      return;
    }

    if (remaining <= 0) {
      alertTitle.textContent = "이용권 소진 안내";
      alertMessage.textContent =
        "이용권을 모두 사용했습니다. 새로운 이용권을 등록해 주세요.";
    } else {
      alertTitle.textContent = "PT 이용권 재결제 안내";
      alertMessage.textContent = `잔여 횟수가 ${remaining}회 남았습니다. 재등록을 준비해 주세요.`;
    }

    alertSection.hidden = false;
  } catch (error) {
    console.error("잔여 횟수 알림 처리 실패:", error);
    alertSection.hidden = true;
  }
}

function updateTicketInfo() {
  const currentPayment = getCurrentPayment();

  // 등록된 이용권이 없는 경우
  if (!currentPayment) {
    document.getElementById("remainingCount").textContent = 0;
    document.getElementById("usageText").textContent = "0 / 0회";
    document.getElementById("usageProgress").style.width = "0%";

    // 알림 영역 숨기기
    document.getElementById("ticketAlertSection").hidden = true;

    return;
  }

  // 최근 결제일 표시
  lastPaymentDate.textContent = currentPayment.date.replaceAll("-", ".");

  const totalCount = currentPayment.totalCount;
  const usedCount = getUsedCount(currentPayment.id);
  const remainingCount = Math.max(totalCount - usedCount, 0);

  document.getElementById("remainingCount").textContent = remainingCount;

  document.getElementById("usageText").textContent =
    `${usedCount} / ${totalCount}회`;

  const progress = Math.min((usedCount / totalCount) * 100, 100);

  document.getElementById("usageProgress").style.width = `${progress}%`;

  // 잔여 횟수 알림 갱신
  updateTicketAlert(remainingCount);
}

/* ========================================
   5. 달력 생성
======================================== */

function renderCalendar() {
  const calendarDays = document.getElementById("calendarDays");
  const currentMonthElement = document.getElementById("currentMonth");

  const firstDay = new Date(currentYear, currentMonth, 1).getDay();

  const lastDate = new Date(currentYear, currentMonth + 1, 0).getDate();

  currentMonthElement.textContent = `${currentYear}년 ${currentMonth + 1}월`;

  calendarDays.innerHTML = "";

  // 첫 번째 날짜 이전의 빈 공간
  for (let i = 0; i < firstDay; i++) {
    const emptyDay = document.createElement("div");
    emptyDay.classList.add("empty");

    calendarDays.appendChild(emptyDay);
  }

  // 날짜 생성
  for (let day = 1; day <= lastDate; day++) {
    const dateString = formatDate(currentYear, currentMonth, day);

    const dayElement = document.createElement("div");

    dayElement.textContent = day;

    // 오늘 날짜
    if (dateString === getTodayString()) {
      dayElement.classList.add("today");
    }

    // 출석 데이터 확인
    const attendance = attendanceData.find((item) => item.date === dateString);

    if (attendance) {
      dayElement.classList.add("attendance");

      dayElement.innerHTML = `
                ${day}
                <small>${attendance.count}회</small>
            `;
    }

    // 결제 데이터 확인
    const payment = paymentData.find((item) => item.date === dateString);

    if (payment) {
      dayElement.classList.add("payment");
    }

    calendarDays.appendChild(dayElement);
  }
}

/* ========================================
   7. 이전 달 / 다음 달 이동
======================================== */

document.getElementById("prevMonth").addEventListener("click", () => {
  currentMonth--;

  if (currentMonth < 0) {
    currentMonth = 11;
    currentYear--;
  }

  renderCalendar();
});

document.getElementById("nextMonth").addEventListener("click", () => {
  currentMonth++;

  if (currentMonth > 11) {
    currentMonth = 0;
    currentYear++;
  }

  renderCalendar();
});

/* ========================================
   8. 오늘 PT 출석 등록
======================================== */

/* ========================================
   출석 데이터 정렬 및 회차 재계산
======================================== */
// ========================================
// 출석 횟수 재계산
// ========================================
async function refreshAttendanceCounts() {
  // 결제 건별로 출석 기록 분류
  const paymentIds = [
    ...new Set(
      attendanceData
        .filter((item) => item.paymentId != null)
        .map((item) => item.paymentId),
    ),
  ];

  // 결제 건별 출석 횟수 재계산
  for (const paymentId of paymentIds) {
    const records = attendanceData
      .filter((item) => item.paymentId === paymentId)
      .sort((a, b) => a.date.localeCompare(b.date));

    for (let i = 0; i < records.length; i++) {
      records[i].count = i + 1;

      // IndexedDB 업데이트
      await updateData("attendance", records[i]);
    }
  }

  // 화면 갱신
  updateTicketInfo();
  renderCalendar();
}

/* ========================================
   출석 등록
======================================== */

async function registerAttendance(date) {
  // 중복 출석 확인
  const alreadyAttended = attendanceData.some((item) => item.date === date);

  if (alreadyAttended) {
    alert("해당 날짜에는 이미 출석 기록이 있습니다.");
    return false;
  }

  // 현재 이용권 확인
  const currentPayment = getCurrentPayment();

  if (!currentPayment) {
    alert("먼저 PT 이용권을 결제해 주세요.");
    return false;
  }

  // 현재 이용권 사용 횟수
  const usedCount = getUsedCount(currentPayment.id);

  // 잔여 횟수 확인
  if (usedCount >= currentPayment.totalCount) {
    alert("이용권 횟수를 모두 사용했습니다.");
    return false;
  }

  try {
    const attendance = {
      date: date,
      paymentId: currentPayment.id,
      count: usedCount + 1,
    };

    const id = await addData("attendance", attendance);

    attendanceData.push({
      id: id,
      ...attendance,
    });

    await refreshAttendanceCounts();

    alert("PT 출석이 등록되었습니다!");

    return true;
  } catch (error) {
    console.error("출석 등록 실패:", error);

    alert("출석 등록 중 오류가 발생했습니다.");

    return false;
  }
}

/* ========================================
   오늘 출석 버튼
======================================== */

document.getElementById("attendanceBtn").addEventListener("click", () => {
  registerAttendance(getTodayString());
});

/* ========================================
   과거 출석 등록 팝업
======================================== */

const attendanceModal = document.getElementById("attendanceModal");

const pastAttendanceDate = document.getElementById("pastAttendanceDate");

// 팝업 열기
document.getElementById("pastAttendanceBtn").addEventListener("click", () => {
  // 오늘 날짜를 기준으로 미래 날짜 선택 제한
  pastAttendanceDate.max = getTodayString();

  // 기본 날짜는 어제
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);

  pastAttendanceDate.value = formatDate(
    yesterday.getFullYear(),
    yesterday.getMonth(),
    yesterday.getDate(),
  );

  attendanceModal.classList.add("active");
});

// 팝업 닫기
function closeAttendanceModal() {
  attendanceModal.classList.remove("active");
}

document
  .getElementById("closeAttendanceModal")
  .addEventListener("click", closeAttendanceModal);

document
  .getElementById("cancelAttendanceBtn")
  .addEventListener("click", closeAttendanceModal);

// 과거 출석 등록
document
  .getElementById("confirmAttendanceBtn")
  .addEventListener("click", async () => {
    const selectedDate = pastAttendanceDate.value;

    if (!selectedDate) {
      alert("출석 날짜를 선택해 주세요.");
      return;
    }

    if (selectedDate >= getTodayString()) {
      alert("과거 날짜만 등록할 수 있습니다.");
      return;
    }

    // 등록 처리
    await registerAttendance(selectedDate);

    // 팝업 닫기
    closeAttendanceModal();
  });

/* ========================================
   9. 데이터베이스 초기화
======================================== */

async function initApp() {
  try {
    // DB 연결
    await openDB();

    // 저장된 출석 기록 불러오기
    attendanceData = await getAllData("attendance");

    // 저장된 결제 기록 불러오기
    paymentData = await getAllData("payments");

    // 화면 초기화
    updateTicketInfo();
    renderCalendar();
  } catch (error) {
    console.error("PTday 초기화 실패:", error);
  }
}

/* ========================================
   10. 결제 등록
======================================== */
// ========================================
// 결제 등록 팝업
// ========================================

const paymentModal = document.getElementById("paymentModal");

const baseCountInput = document.getElementById("baseCount");
const bonusCountInput = document.getElementById("bonusCount");
const totalPaymentCount = document.getElementById("totalPaymentCount");

// 총 이용 횟수 자동 계산
function calculateTotalPaymentCount() {
  const baseCount = Number(baseCountInput.value) || 0;
  const bonusCount = Number(bonusCountInput.value) || 0;

  totalPaymentCount.textContent = `${baseCount + bonusCount}회`;
}

// 결제 팝업 열기
document.getElementById("paymentBtn").addEventListener("click", async () => {
  try {
    await openDB();

    // 저장된 이용권 설정 불러오기
    const defaultBaseCount = await getSetting("defaultBaseCount");
    const defaultBonusCount = await getSetting("defaultBonusCount");

    // 입력값 초기화
    document.getElementById("paymentDate").value = getTodayString();

    baseCountInput.value = defaultBaseCount ?? 10;
    bonusCountInput.value = defaultBonusCount ?? 0;

    document.getElementById("paymentPrice").value = "";
    document.getElementById("paymentMemo").value = "";

    calculateTotalPaymentCount();

    paymentModal.classList.add("active");
  } catch (error) {
    console.error("이용권 설정 불러오기 실패:", error);
    alert("이용권 설정을 불러오지 못했습니다.");
  }
});

// 횟수 변경 이벤트
baseCountInput.addEventListener("input", calculateTotalPaymentCount);
bonusCountInput.addEventListener("input", calculateTotalPaymentCount);

// 결제 팝업 닫기
function closePaymentModal() {
  paymentModal.classList.remove("active");
}

document
  .getElementById("closePaymentModal")
  .addEventListener("click", closePaymentModal);

document
  .getElementById("cancelPaymentBtn")
  .addEventListener("click", closePaymentModal);

// ========================================
// 결제 등록
// ========================================

document
  .getElementById("confirmPaymentBtn")
  .addEventListener("click", async () => {
    const date = document.getElementById("paymentDate").value;
    const baseCount = Number(baseCountInput.value);
    const bonusCount = Number(bonusCountInput.value);
    const price = Number(document.getElementById("paymentPrice").value);
    const memo = document.getElementById("paymentMemo").value.trim();

    const totalCount = baseCount + bonusCount;

    // 입력값 검사
    if (!date) {
      alert("결제일을 선택해 주세요.");
      return;
    }

    if (!Number.isInteger(baseCount) || baseCount < 1) {
      alert("기본 횟수는 1회 이상 입력해 주세요.");
      return;
    }

    if (!Number.isInteger(bonusCount) || bonusCount < 0) {
      alert("보너스 횟수를 확인해 주세요.");
      return;
    }

    if (!Number.isFinite(price) || price < 0) {
      alert("결제 금액을 확인해 주세요.");
      return;
    }

    // 기존 이용권 소진 여부 확인
    const currentPayment = getCurrentPayment();

    if (currentPayment) {
      const usedCount = getUsedCount(currentPayment.id);

      if (usedCount < currentPayment.totalCount) {
        alert(
          `현재 이용권이 아직 ${currentPayment.totalCount - usedCount}회 남아 있습니다.`,
        );
        return;
      }
    }

    // 결제 데이터 생성
    const payment = {
      date,
      baseCount,
      bonusCount,
      totalCount,
      price,
      memo,
      createdAt: new Date().toISOString(),
    };

    try {
      const id = await addData("payments", payment);

      payment.id = id;
      paymentData.push(payment);

      paymentData.sort((a, b) => a.date.localeCompare(b.date));

      updateTicketInfo();
      renderCalendar();

      closePaymentModal();

      alert(`${totalCount}회 이용권이 등록되었습니다.`);
    } catch (error) {
      console.error("결제 등록 오류:", error);
      alert("결제 등록 중 오류가 발생했습니다.");
    }
  });

historyBtn.addEventListener("click", () => {
  location.href = "history.html";
});

settingsBtn.addEventListener("click", () => {
  location.href = "settings.html";
});

// 앱 실행
initApp();
