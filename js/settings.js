const themeButtons = document.querySelectorAll(".theme-option");
const darkModeToggle = document.querySelector("#darkModeToggle");

// 현재 테마 버튼 표시
function updateThemeButtons(theme) {
  themeButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.theme === theme);
  });
}

// 테마 선택
themeButtons.forEach((button) => {
  button.addEventListener("click", async () => {
    const theme = button.dataset.theme;

    try {
      await saveSetting("theme", theme);

      applyTheme(theme);
      updateThemeButtons(theme);
    } catch (error) {
      console.error("테마 저장 실패:", error);
      alert("테마 저장 중 오류가 발생했습니다.");
    }
  });
});

// 다크 모드 변경
darkModeToggle.addEventListener("change", async () => {
  const enabled = darkModeToggle.checked;

  try {
    await saveSetting("darkMode", enabled);
    applyDarkMode(enabled);
  } catch (error) {
    console.error("다크 모드 저장 실패:", error);
    alert("다크 모드 설정 저장에 실패했습니다.");

    darkModeToggle.checked = !enabled;
  }
});

// 저장된 설정을 설정 페이지에 표시
async function initSettings() {
  try {
    // IndexedDB 초기화
    await openDB();

    const theme = (await getSetting("theme")) || "purple";
    const darkMode = await getSetting("darkMode");

    updateThemeButtons(theme);
    darkModeToggle.checked = darkMode === true;
  } catch (error) {
    console.error("설정 초기화 실패:", error);
  }
}

initSettings();

// ========================================
// 엑셀 내보내기
// ========================================

const excelExportBtn = document.querySelector("#excelExportBtn");

excelExportBtn.addEventListener("click", async () => {
  try {
    await openDB();

    // IndexedDB 데이터 조회
    const attendanceData = await getAllData("attendance");
    const paymentData = await getAllData("payments");

    // 출석 내역 시트 데이터
    const attendanceRows = attendanceData.map((item) => ({
      "출석 ID": item.id,
      "출석 날짜": item.date,
      "결제 ID": item.paymentId,
      "이용 횟수": item.count,
    }));

    // 결제 내역 시트 데이터
    const paymentRows = paymentData.map((item) => ({
      "결제 ID": item.id,
      "결제 날짜": item.date,
      "기본 횟수": item.baseCount,
      "보너스 횟수": item.bonusCount,
      "총 횟수": item.totalCount,
      "결제 금액": item.price,
      메모: item.memo || "",
    }));

    // 엑셀 파일 생성
    const workbook = XLSX.utils.book_new();

    const attendanceSheet = XLSX.utils.json_to_sheet(attendanceRows, {
      header: ["출석 ID", "출석 날짜", "결제 ID", "이용 횟수"],
    });

    const paymentSheet = XLSX.utils.json_to_sheet(paymentRows, {
      header: [
        "결제 ID",
        "결제 날짜",
        "기본 횟수",
        "보너스 횟수",
        "총 횟수",
        "결제 금액",
        "메모",
      ],
    });

    // 시트 추가
    XLSX.utils.book_append_sheet(workbook, attendanceSheet, "출석 내역");

    XLSX.utils.book_append_sheet(workbook, paymentSheet, "결제 내역");

    // 파일 다운로드
    const today = new Date().toISOString().slice(0, 10);

    XLSX.writeFile(workbook, `PTday_데이터_${today}.xlsx`);

    alert("엑셀 파일이 저장되었습니다.");
  } catch (error) {
    console.error("엑셀 내보내기 실패:", error);
    alert("엑셀 내보내기 중 오류가 발생했습니다.");
  }
});

// ========================================
// 엑셀 업로드
// ========================================

const excelImportBtn = document.querySelector("#excelImportBtn");
const excelFileInput = document.querySelector("#excelFileInput");

// 업로드 버튼 클릭 → 파일 선택창 열기
excelImportBtn.addEventListener("click", () => {
  excelFileInput.click();
});

// 날짜 형식 검증
function isValidDate(value) {
  if (typeof value !== "string") {
    return false;
  }

  const match = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);

  if (!match) {
    return false;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const date = new Date(year, month - 1, day);

  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

// 엑셀 날짜를 YYYY-MM-DD 형식으로 변환
function normalizeExcelDate(value) {
  let date;

  if (value instanceof Date) {
    if (isNaN(value.getTime())) return null;

    date = [
      value.getFullYear(),
      String(value.getMonth() + 1).padStart(2, "0"),
      String(value.getDate()).padStart(2, "0"),
    ].join("-");
  } else if (typeof value === "string") {
    date = value.trim();
  } else {
    return null;
  }

  return isValidDate(date) ? date : null;
}

// 숫자 ID 검증
function isValidId(value) {
  return Number.isInteger(Number(value)) && Number(value) > 0;
}

// 파일 선택 이벤트
excelFileInput.addEventListener("change", async () => {
  const file = excelFileInput.files[0];

  if (!file) return;

  try {
    await openDB();

    // 엑셀 파일 읽기
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, {
      type: "array",
      cellDates: true,
    });

    // 필요한 시트 확인
    if (
      !workbook.SheetNames.includes("출석 내역") ||
      !workbook.SheetNames.includes("결제 내역")
    ) {
      throw new Error(
        "올바른 PTday 엑셀 파일이 아닙니다.\n출석 내역과 결제 내역 시트가 필요합니다.",
      );
    }

    // 시트 데이터 변환
    const attendanceRows = XLSX.utils.sheet_to_json(
      workbook.Sheets["출석 내역"],
      { defval: null },
    );

    const paymentRows = XLSX.utils.sheet_to_json(workbook.Sheets["결제 내역"], {
      defval: null,
    });

    // 기존 데이터 조회
    const existingAttendance = await getAllData("attendance");
    const existingPayments = await getAllData("payments");

    const existingAttendanceIds = new Set(
      existingAttendance.map((item) => Number(item.id)),
    );

    const existingPaymentIds = new Set(
      existingPayments.map((item) => Number(item.id)),
    );

    // 업로드 파일 내부 ID 중복 검사
    const attendanceIds = new Set();
    const paymentIds = new Set();

    const newAttendance = [];
    const newPayments = [];

    // 결제 데이터 검증
    for (const row of paymentRows) {
      const id = Number(row["결제 ID"]);
      const date = normalizeExcelDate(row["결제 날짜"]);
      const baseCount = Number(row["기본 횟수"]);
      const bonusCount = Number(row["보너스 횟수"]);
      const totalCount = Number(row["총 횟수"]);
      const price = Number(row["결제 금액"]);

      if (!isValidId(id)) {
        throw new Error("결제 ID가 올바르지 않습니다.");
      }

      if (paymentIds.has(id)) {
        throw new Error(`결제 ID ${id}가 파일에 중복되어 있습니다.`);
      }

      paymentIds.add(id);

      if (!isValidDate(date)) {
        throw new Error(`결제 ID ${id}의 날짜가 올바르지 않습니다.`);
      }

      if (
        !Number.isInteger(baseCount) ||
        baseCount < 1 ||
        !Number.isInteger(bonusCount) ||
        bonusCount < 0 ||
        !Number.isInteger(totalCount) ||
        totalCount !== baseCount + bonusCount
      ) {
        throw new Error(`결제 ID ${id}의 이용 횟수가 올바르지 않습니다.`);
      }

      if (!Number.isFinite(price) || price < 0) {
        throw new Error(`결제 ID ${id}의 금액이 올바르지 않습니다.`);
      }

      // 기존 ID는 건너뛰기
      if (existingPaymentIds.has(id)) continue;

      newPayments.push({
        id,
        date,
        baseCount,
        bonusCount,
        totalCount,
        price,
        memo: row["메모"] == null ? "" : String(row["메모"]),
      });
    }

    // 기존 결제 + 새로 추가할 결제 ID
    const availablePaymentIds = new Set([
      ...existingPaymentIds,
      ...newPayments.map((item) => item.id),
    ]);

    // 출석 데이터 검증
    for (const row of attendanceRows) {
      const id = Number(row["출석 ID"]);
      const date = normalizeExcelDate(row["출석 날짜"]);
      const paymentId = row["결제 ID"];
      const count = Number(row["이용 횟수"]);

      if (!isValidId(id)) {
        throw new Error("출석 ID가 올바르지 않습니다.");
      }

      if (attendanceIds.has(id)) {
        throw new Error(`출석 ID ${id}가 파일에 중복되어 있습니다.`);
      }

      attendanceIds.add(id);

      if (!isValidDate(date)) {
        throw new Error(`출석 ID ${id}의 날짜가 올바르지 않습니다.`);
      }

      if (!Number.isInteger(count) || count < 1) {
        throw new Error(`출석 ID ${id}의 이용 횟수가 올바르지 않습니다.`);
      }

      const normalizedPaymentId =
        paymentId == null || paymentId === "" ? null : Number(paymentId);

      if (
        normalizedPaymentId !== null &&
        !availablePaymentIds.has(normalizedPaymentId)
      ) {
        throw new Error(
          `출석 ID ${id}가 참조하는 결제 ID ${normalizedPaymentId}가 존재하지 않습니다.`,
        );
      }

      // 기존 ID는 건너뛰기
      if (existingAttendanceIds.has(id)) continue;

      newAttendance.push({
        id,
        date,
        paymentId: normalizedPaymentId,
        count,
      });
    }

    // 업로드할 데이터가 있는지 확인
    if (newAttendance.length === 0 && newPayments.length === 0) {
      alert(
        "새롭게 등록할 데이터가 없습니다.\n이미 등록된 데이터이거나 빈 파일입니다.",
      );
      return;
    }

    // 업로드 확인
    const confirmUpload = confirm(
      `엑셀 데이터를 등록하시겠습니까?\n\n` +
        `결제 내역: ${newPayments.length}건\n` +
        `출석 내역: ${newAttendance.length}건\n\n` +
        `기존 데이터는 유지됩니다.`,
    );

    if (!confirmUpload) return;

    // 결제 데이터 먼저 등록
    for (const payment of newPayments) {
      await addData("payments", payment);
    }

    // 출석 데이터 등록
    for (const attendance of newAttendance) {
      await addData("attendance", attendance);
    }

    alert(
      `엑셀 업로드가 완료되었습니다.\n\n` +
        `결제 내역: ${newPayments.length}건\n` +
        `출석 내역: ${newAttendance.length}건`,
    );
  } catch (error) {
    console.error("엑셀 업로드 실패:", error);
    alert(error.message || "엑셀 업로드 중 오류가 발생했습니다.");
  } finally {
    // 같은 파일을 다시 선택할 수 있도록 초기화
    excelFileInput.value = "";
  }
});

// JSON 데이터 백업
const jsonBackupBtn = document.querySelector("#jsonBackupBtn");

jsonBackupBtn.addEventListener("click", async () => {
  try {
    await openDB();

    // IndexedDB 데이터 가져오기
    const attendanceData = await getAllData("attendance");
    const paymentData = await getAllData("payments");
    const settingsData = await getAllData("settings");

    // 백업 데이터 구성
    const backupData = {
      app: "PTday",
      version: 1,
      exportedAt: new Date().toISOString(),
      data: {
        attendance: attendanceData,
        payments: paymentData,
        settings: settingsData,
      },
    };

    // JSON 문자열 변환
    const jsonString = JSON.stringify(backupData, null, 4);

    // 다운로드 파일 생성
    const blob = new Blob([jsonString], {
      type: "application/json;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;

    const today = new Date().toISOString().slice(0, 10);
    link.download = `PTday_Backup_${today}.json`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);

    alert("JSON 데이터 백업이 완료되었습니다.");
  } catch (error) {
    console.error("JSON 백업 실패:", error);
    alert("JSON 데이터 백업 중 오류가 발생했습니다.");
  }
});

// JSON 데이터 복원
const jsonRestoreBtn = document.querySelector("#jsonRestoreBtn");
const jsonRestoreFile = document.querySelector("#jsonRestoreFile");

// 복원 버튼 클릭
jsonRestoreBtn.addEventListener("click", () => {
  jsonRestoreFile.click();
});

// JSON 파일 선택
jsonRestoreFile.addEventListener("change", async () => {
  const file = jsonRestoreFile.files[0];

  if (!file) return;

  try {
    await openDB();

    // JSON 파일 읽기
    const text = await file.text();
    const backupData = JSON.parse(text);

    // 백업 파일 기본 구조 검증
    if (
      backupData.app !== "PTday" ||
      backupData.version !== 1 ||
      !backupData.data
    ) {
      throw new Error("올바른 PTday 백업 파일이 아닙니다.");
    }

    const { attendance, payments, settings } = backupData.data;

    if (
      !Array.isArray(attendance) ||
      !Array.isArray(payments) ||
      !Array.isArray(settings)
    ) {
      throw new Error("백업 파일의 데이터 구조가 올바르지 않습니다.");
    }

    // 데이터 확인
    const confirmed = confirm(
      "JSON 데이터를 복원하시겠습니까?\n\n" +
        "현재 저장된 출석 및 결제 내역과 설정이 모두 교체됩니다.\n" +
        "복원 전 현재 데이터를 별도로 백업하는 것을 권장합니다.",
    );

    if (!confirmed) return;

    // 기존 데이터 삭제
    const existingAttendance = await getAllData("attendance");
    const existingPayments = await getAllData("payments");
    const existingSettings = await getAllData("settings");

    for (const item of existingAttendance) {
      await deleteData("attendance", item.id);
    }

    for (const item of existingPayments) {
      await deleteData("payments", item.id);
    }

    for (const item of existingSettings) {
      await deleteData("settings", item.key);
    }

    // 백업 데이터 복원
    for (const item of payments) {
      await addData("payments", item);
    }

    for (const item of attendance) {
      await addData("attendance", item);
    }

    for (const item of settings) {
      await addData("settings", item);
    }

    alert("JSON 데이터 복원이 완료되었습니다.");

    // 화면 갱신
    location.reload();
  } catch (error) {
    console.error("JSON 복원 실패:", error);
    alert(error.message || "JSON 데이터 복원 중 오류가 발생했습니다.");
  } finally {
    jsonRestoreFile.value = "";
  }
});

// 전체 데이터 초기화
const dataResetBtn = document.querySelector("#dataResetBtn");

dataResetBtn.addEventListener("click", async () => {
  // 1차 확인
  const firstConfirm = confirm(
    "정말 모든 데이터를 초기화하시겠습니까?\n\n" +
      "출석 내역, 결제 내역, 앱 설정이 모두 삭제됩니다.",
  );

  if (!firstConfirm) return;

  // 2차 확인
  const secondConfirm = confirm(
    "삭제된 데이터는 복구할 수 없습니다.\n\n" + "초기화를 진행하시겠습니까?",
  );

  if (!secondConfirm) return;

  try {
    await openDB();

    // 출석 내역 삭제
    const attendanceData = await getAllData("attendance");

    for (const item of attendanceData) {
      await deleteData("attendance", item.id);
    }

    // 결제 내역 삭제
    const paymentData = await getAllData("payments");

    for (const item of paymentData) {
      await deleteData("payments", item.id);
    }

    // 설정 정보 삭제
    const settingsData = await getAllData("settings");

    for (const item of settingsData) {
      await deleteData("settings", item.key);
    }

    alert("모든 데이터가 초기화되었습니다.");

    // 화면 새로고침
    location.reload();
  } catch (error) {
    console.error("데이터 초기화 실패:", error);
    alert("데이터 초기화 중 오류가 발생했습니다.");
  }
});
