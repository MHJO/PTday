// ========================================
// PTday - 이용 내역
// ========================================

// DOM 요소
const backBtn = document.getElementById("backBtn");
const historyList = document.getElementById("historyList");

const filterButtons = document.querySelectorAll(".history-tabs button");
const startDateInput = document.getElementById("startDate");
const endDateInput = document.getElementById("endDate");
const resetPeriodBtn = document.getElementById("resetPeriodBtn");

const editAttendanceModal = document.getElementById("editAttendanceModal");
const editAttendanceDate = document.getElementById("editAttendanceDate");
const closeEditModal = document.getElementById("closeEditModal");
const cancelEditBtn = document.getElementById("cancelEditBtn");
const saveEditBtn = document.getElementById("saveEditBtn");

// 결제 수정 모달 DOM
const editPaymentModal = document.getElementById("editPaymentModal");
const editPaymentDate = document.getElementById("editPaymentDate");
const editBaseCount = document.getElementById("editBaseCount");
const editBonusCount = document.getElementById("editBonusCount");
const editTotalCount = document.getElementById("editTotalCount");
const editPaymentPrice = document.getElementById("editPaymentPrice");
const editPaymentMemo = document.getElementById("editPaymentMemo");

const closePaymentEditModal = document.getElementById("closePaymentEditModal");
const cancelPaymentEditBtn = document.getElementById("cancelPaymentEditBtn");
const savePaymentEditBtn = document.getElementById("savePaymentEditBtn");

// 현재 수정 중인 결제 ID
let editingPaymentId = null;

// 현재 선택된 필터
let currentFilter = "all";

// 현재 수정 중인 출석 ID
let editingAttendanceId = null;

// 데이터
let attendanceData = [];
let paymentData = [];

// ========================================
// 페이지 초기화
// ========================================
async function initHistory() {
  try {
    await openDB();

    attendanceData = await getAllData("attendance");
    paymentData = await getAllData("payments");

    renderHistory("all");
  } catch (error) {
    console.error("이용 내역 초기화 실패:", error);
  }
}

// ========================================
// 이용 내역 출력
// ========================================
function renderHistory() {
  // 출석 데이터 가공
  const attendanceList = attendanceData.map((item) => ({
    id: item.id,
    type: "attendance",
    date: item.date,
    title: "PT 출석",
    description: `${item.count}회차`,
  }));

  // 결제 데이터 가공
  const paymentList = paymentData.map((item) => ({
    id: item.id,
    type: "payment",
    date: item.date,
    title: `${item.totalCount}회 이용권 결제`,
    description: `${Number(item.price).toLocaleString()}원`,
  }));

  // 출석 + 결제 데이터 통합
  let historyListData = [...attendanceList, ...paymentList];

  // 종류별 필터
  if (currentFilter !== "all") {
    historyListData = historyListData.filter(
      (item) => item.type === currentFilter,
    );
  }

  // 기간 필터
  const startDate = startDateInput.value;
  const endDate = endDateInput.value;

  if (startDate && endDate && startDate > endDate) {
    historyList.innerHTML = `
        <div class="history-empty">
            종료일은 시작일보다 빠를 수 없습니다.
        </div>
    `;
    return;
  }

  // 날짜 최신순 정렬
  historyListData.sort((a, b) => {
    return b.date.localeCompare(a.date);
  });

  // 데이터가 없는 경우
  if (historyListData.length === 0) {
    historyList.innerHTML = `
            <div class="history-empty">
                조회된 이용 내역이 없습니다.
            </div>
        `;
    return;
  }

  // HTML 생성
  historyList.innerHTML = historyListData
    .map(
      (item) => `
        <div class="history-item">

            <div class="history-info">
                <span class="history-date">
                    ${item.date.replaceAll("-", ".")}
                </span>

                <span class="history-title">
                    ${item.title}
                </span>
            </div>

            <div class="history-right">
                <div class="history-type ${item.type}">
                    ${item.description}
                </div>

                ${
                  item.type === "attendance"
                    ? `
                        <button class="edit-attendance-btn" data-id="${item.id}">수정</button>
                        <button class="delete-attendance-btn" data-id="${item.id}">삭제</button>
                    `
                    : `
                        <button class="edit-payment-btn" data-id="${item.id}">수정</button>
                        <button class="delete-payment-btn" data-id="${item.id}">삭제</button>
                    `
                }
            </div>

        </div>
    `,
    )
    .join("");
}

// ========================================
// 출석 기록 삭제
// ========================================
async function deleteAttendanceRecord(id) {
  const confirmDelete = confirm("해당 출석 기록을 삭제하시겠습니까?");

  if (!confirmDelete) return;

  try {
    // IndexedDB에서 삭제
    await deleteData("attendance", Number(id));

    // 메모리 데이터에서도 삭제
    attendanceData = attendanceData.filter((item) => item.id !== Number(id));

    // 출석 회차 재계산
    await refreshAttendanceHistoryCounts();

    // 목록 갱신
    renderHistory();

    alert("출석 기록이 삭제되었습니다.");
  } catch (error) {
    console.error("출석 기록 삭제 실패:", error);
    alert("출석 기록 삭제 중 오류가 발생했습니다.");
  }
}

// ========================================
// 출석 회차 재계산
// ========================================
async function refreshAttendanceHistoryCounts() {
  const paymentIds = [
    ...new Set(
      attendanceData
        .filter((item) => item.paymentId != null)
        .map((item) => item.paymentId),
    ),
  ];

  for (const paymentId of paymentIds) {
    const records = attendanceData
      .filter((item) => item.paymentId === paymentId)
      .sort((a, b) => a.date.localeCompare(b.date));

    for (let i = 0; i < records.length; i++) {
      records[i].count = i + 1;

      await updateData("attendance", records[i]);
    }
  }
}

// ========================================
// 출석 수정 모달 열기
// ========================================
function openEditAttendanceModal(id) {
  const attendance = attendanceData.find((item) => item.id === Number(id));

  if (!attendance) return;

  editingAttendanceId = attendance.id;

  editAttendanceDate.value = attendance.date;

  editAttendanceModal.classList.add("active");
}

// ========================================
// 출석 기록 수정
// ========================================
async function updateAttendanceRecord() {
  if (editingAttendanceId === null) return;

  const newDate = editAttendanceDate.value;

  if (!newDate) {
    alert("출석 날짜를 선택해 주세요.");
    return;
  }

  // 기존 출석 기록 확인
  const attendance = attendanceData.find(
    (item) => item.id === editingAttendanceId,
  );

  if (!attendance) return;

  // 다른 출석 기록과 날짜 중복 확인
  const duplicate = attendanceData.some(
    (item) => item.id !== editingAttendanceId && item.date === newDate,
  );

  if (duplicate) {
    alert("해당 날짜에 이미 출석 기록이 있습니다.");
    return;
  }

  try {
    // 날짜 변경
    attendance.date = newDate;

    // IndexedDB 업데이트
    await updateData("attendance", attendance);

    // 출석 회차 재계산
    await refreshAttendanceHistoryCounts();

    // 모달 닫기
    editAttendanceModal.classList.remove("active");
    editingAttendanceId = null;

    // 목록 갱신
    renderHistory();

    alert("출석 기록이 수정되었습니다.");
  } catch (error) {
    console.error("출석 기록 수정 실패:", error);
    alert("출석 기록 수정 중 오류가 발생했습니다.");
  }
}

/* =====================================
 결제 수정 
 ===================================== */
function openEditPaymentModal(id) {
  const payment = paymentData.find((item) => item.id === Number(id));

  if (!payment) return;

  editingPaymentId = payment.id;

  editPaymentDate.value = payment.date;
  editBaseCount.value = payment.baseCount;
  editBonusCount.value = payment.bonusCount;
  editTotalCount.value = payment.totalCount;
  editPaymentPrice.value = payment.price;
  editPaymentMemo.value = payment.memo || "";

  editPaymentModal.classList.add("active");
}

// ========================================
// 횟수 변경 시 자동계산
// ========================================
function calculateEditTotalCount() {
  const baseCount = Number(editBaseCount.value) || 0;
  const bonusCount = Number(editBonusCount.value) || 0;

  editTotalCount.value = baseCount + bonusCount;
}

editBaseCount.addEventListener("input", calculateEditTotalCount);
editBonusCount.addEventListener("input", calculateEditTotalCount);

// ========================================
// 결제 내역 수정 저장
// ========================================
async function updatePaymentRecord() {
  if (editingPaymentId === null) return;

  const payment = paymentData.find((item) => item.id === editingPaymentId);

  if (!payment) return;

  const newDate = editPaymentDate.value;
  const baseCount = Number(editBaseCount.value);
  const bonusCount = Number(editBonusCount.value);
  const totalCount = baseCount + bonusCount;
  const price = Number(editPaymentPrice.value);
  const memo = editPaymentMemo.value.trim();

  // 입력값 검증
  if (!newDate) {
    alert("결제 날짜를 선택해 주세요.");
    return;
  }

  if (!Number.isInteger(baseCount) || baseCount < 1) {
    alert("기본 횟수는 1회 이상 입력해 주세요.");
    return;
  }

  if (!Number.isInteger(bonusCount) || bonusCount < 0) {
    alert("보너스 횟수는 0회 이상 입력해 주세요.");
    return;
  }

  if (!Number.isFinite(price) || price < 0) {
    alert("올바른 결제 금액을 입력해 주세요.");
    return;
  }

  // 해당 결제 건에 연결된 출석 횟수 확인
  const usedCount = attendanceData.filter(
    (item) => Number(item.paymentId) === Number(payment.id),
  ).length;

  if (totalCount < usedCount) {
    alert(
      `이미 ${usedCount}회 출석한 이용권입니다.\n총 이용 횟수는 ${usedCount}회 이상이어야 합니다.`,
    );
    return;
  }

  try {
    payment.date = newDate;
    payment.baseCount = baseCount;
    payment.bonusCount = bonusCount;
    payment.totalCount = totalCount;
    payment.price = price;
    payment.memo = memo;

    await updateData("payments", payment);

    editPaymentModal.classList.remove("active");
    editingPaymentId = null;

    renderHistory();

    alert("결제 내역이 수정되었습니다.");
  } catch (error) {
    console.error("결제 내역 수정 실패:", error);
    alert("결제 내역 수정 중 오류가 발생했습니다.");
  }
}

// ========================================
// 결제 내역 삭제
// ========================================
async function deletePaymentRecord(id) {
  const paymentId = Number(id);

  // 해당 결제 건에 연결된 출석 기록 확인
  const linkedAttendance = attendanceData.filter(
    (item) => Number(item.paymentId) === paymentId,
  );

  // 출석 기록이 있으면 삭제 차단
  if (linkedAttendance.length > 0) {
    alert(
      `해당 결제 건에 연결된 출석 기록이 ${linkedAttendance.length}건 있습니다.\n출석 기록이 남아 있어 삭제할 수 없습니다.`,
    );
    return;
  }

  // 삭제 확인
  const confirmDelete = confirm(
    "해당 결제 내역을 삭제하시겠습니까?\n삭제한 내역은 복구할 수 없습니다.",
  );

  if (!confirmDelete) return;

  try {
    // IndexedDB에서 삭제
    await deleteData("payments", paymentId);

    // 메모리 데이터에서도 삭제
    paymentData = paymentData.filter((item) => item.id !== paymentId);

    // 목록 갱신
    renderHistory();

    alert("결제 내역이 삭제되었습니다.");
  } catch (error) {
    console.error("결제 내역 삭제 실패:", error);
    alert("결제 내역 삭제 중 오류가 발생했습니다.");
  }
}

// ========================================
// 이벤트
// ========================================

// ========================================
// 필터 버튼 이벤트
// ========================================
filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    // 선택된 필터 변경
    currentFilter = button.dataset.filter;

    // 버튼 활성화 상태 변경
    filterButtons.forEach((btn) => {
      btn.classList.remove("active");
    });

    button.classList.add("active");

    renderHistory();
  });
});

// ========================================
// 기간 조회 이벤트
// ========================================
startDateInput.addEventListener("change", renderHistory);
endDateInput.addEventListener("change", renderHistory);

// ========================================
// 기간 초기화
// ========================================
resetPeriodBtn.addEventListener("click", () => {
  startDateInput.value = "";
  endDateInput.value = "";

  renderHistory();
});

// ========================================
//  출석 수정 / 삭제 버튼 이벤트
// ========================================
historyList.addEventListener("click", async (event) => {
  const editAttendanceBtn = event.target.closest(".edit-attendance-btn");
  const deleteAttendanceBtn = event.target.closest(".delete-attendance-btn");

  const editPaymentBtn = event.target.closest(".edit-payment-btn");
  const deletePaymentBtn = event.target.closest(".delete-payment-btn");

  // 출석 수정
  if (editAttendanceBtn) {
    openEditAttendanceModal(editAttendanceBtn.dataset.id);
    return;
  }

  // 출석 삭제
  if (deleteAttendanceBtn) {
    await deleteAttendanceRecord(deleteAttendanceBtn.dataset.id);
    return;
  }

  // 결제 수정
  if (editPaymentBtn) {
    openEditPaymentModal(editPaymentBtn.dataset.id);
    return;
  }

  // 결제 삭제
  if (deletePaymentBtn) {
    await deletePaymentRecord(deletePaymentBtn.dataset.id);
    return;
  }
});

// 결제 수정 저장
savePaymentEditBtn.addEventListener("click", updatePaymentRecord);

// ========================================
// 수정 모달 닫기
// ========================================
function closeEditAttendanceModal() {
  editAttendanceModal.classList.remove("active");
  editingAttendanceId = null;
}

// 결제 수정 모달 닫기
function closeEditPaymentModal() {
  editPaymentModal.classList.remove("active");
  editingPaymentId = null;
}

closeEditModal.addEventListener("click", closeEditAttendanceModal);
cancelEditBtn.addEventListener("click", closeEditAttendanceModal);
closePaymentEditModal.addEventListener("click", closeEditPaymentModal);
cancelPaymentEditBtn.addEventListener("click", closeEditPaymentModal);

// ========================================
// 실행
// ========================================
initHistory();
