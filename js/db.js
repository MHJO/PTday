/* ========================================
   1. 데이터베이스 기본 설정
======================================== */

const DB_NAME = "PTdayDB";
const DB_VERSION = 1;

let db;

/* ========================================
   2. 데이터베이스 생성 및 연결
======================================== */

function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    // 데이터베이스 최초 생성 또는 버전 변경
    request.onupgradeneeded = (event) => {
      const database = event.target.result;

      // 출석 기록 저장소
      if (!database.objectStoreNames.contains("attendance")) {
        const attendanceStore = database.createObjectStore("attendance", {
          keyPath: "id",
          autoIncrement: true,
        });

        attendanceStore.createIndex("date", "date", { unique: false });
      }

      // 결제 기록 저장소
      if (!database.objectStoreNames.contains("payments")) {
        const paymentStore = database.createObjectStore("payments", {
          keyPath: "id",
          autoIncrement: true,
        });

        paymentStore.createIndex("date", "date", { unique: false });
      }

      // 앱 설정 저장소
      if (!database.objectStoreNames.contains("settings")) {
        database.createObjectStore("settings", {
          keyPath: "key",
        });
      }
    };

    // 연결 성공
    request.onsuccess = (event) => {
      db = event.target.result;

      resolve(db);
    };

    // 연결 실패
    request.onerror = (event) => {
      console.error("데이터베이스 연결 실패:", event.target.error);

      reject(event.target.error);
    };
  });
}

/* ========================================
   3. 데이터 추가
======================================== */

function addData(storeName, data) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, "readwrite");

    const store = transaction.objectStore(storeName);

    const request = store.add(data);

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      reject(request.error);
    };
  });
}

/* ========================================
   4. 전체 데이터 조회
======================================== */

function getAllData(storeName) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, "readonly");

    const store = transaction.objectStore(storeName);

    const request = store.getAll();

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      reject(request.error);
    };
  });
}

/* ========================================
   5. 데이터 삭제
======================================== */

function deleteData(storeName, id) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, "readwrite");

    const store = transaction.objectStore(storeName);

    const request = store.delete(id);

    request.onsuccess = () => {
      resolve(true);
    };

    request.onerror = () => {
      reject(request.error);
    };
  });
}

/* ========================================
   6. 설정 데이터 저장
======================================== */

function saveSetting(key, value) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("settings", "readwrite");

    const store = transaction.objectStore("settings");

    const request = store.put({
      key: key,
      value: value,
    });

    request.onsuccess = () => {
      resolve(true);
    };

    request.onerror = () => {
      reject(request.error);
    };
  });
}

/* ========================================
   7. 설정 데이터 조회
======================================== */

function getSetting(key) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("settings", "readonly");

    const store = transaction.objectStore("settings");

    const request = store.get(key);

    request.onsuccess = () => {
      resolve(request.result?.value);
    };

    request.onerror = () => {
      reject(request.error);
    };
  });
}

/* ========================================
   데이터 수정
======================================== */

function updateData(storeName, data) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, "readwrite");

    const store = transaction.objectStore(storeName);

    const request = store.put(data);

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      reject(request.error);
    };
  });
}
