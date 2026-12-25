# PTday

나만의 PT 출석 관리 앱

## 1. 프로젝트 소개

PTday는 개인 PT 출석 기록, 이용권 결제 및 잔여 횟수 관리 등을 위한 앱이다.

- 웹 기반으로 제작
- Android WebView를 이용하여 APK 제공
- IndexedDB를 이용한 데이터 저장
- GitHub Actions를 통한 APK 빌드 및 배포

---

## 2. 전체 프로젝트 구조

```text
PTday/
│
├── android/                       # Android APK 프로젝트
│   ├── app/
│   │   ├── build.gradle            # 앱 빌드 및 의존성 설정
│   │   └── src/main/
│   │       ├── AndroidManifest.xml # Android 앱 기본 설정
│   │       │
│   │       ├── java/com/ptday/app/
│   │       │   └── MainActivity.java
│   │       │                         # WebView 실행 및 Android 동작 제어
│   │       │
│   │       └── assets/             # APK에 포함되는 웹 파일
│   │           ├── index.html      # 홈 화면
│   │           ├── history.html    # 이용내역 화면
│   │           ├── settings.html   # 설정 화면
│   │           ├── css/            # CSS 파일
│   │           ├── js/             # JavaScript 파일
│   │           │   └── vendor/
│   │           │       └── xlsx.full.min.js
│   │           ├── icons/          # 앱 아이콘 관련 파일
│   │           ├── manifest.json
│   │           └── service-worker.js
│   │
│   ├── build.gradle                # Android 프로젝트 설정
│   ├── settings.gradle             # Gradle 프로젝트 구성
│   └── gradle.properties           # Gradle 실행 환경 설정
│
├── assets/
│   └── icons/                      # 웹앱 아이콘
│
├── css/                            # 웹사이트 CSS
│   ├── style.css                   # 공통 스타일
│   ├── history.css                 # 이용내역 화면 스타일
│   └── settings.css                # 설정 화면 스타일
│
├── js/                             # 웹사이트 JavaScript
│   ├── app.js                      # 홈 화면 기능
│   ├── db.js                       # IndexedDB 데이터 관리
│   ├── history.js                  # 이용내역 기능
│   ├── settings.js                 # 설정 및 데이터 관리
│   ├── thema.js                    # 테마 및 다크모드
│   └── ticket-settings.js          # 이용권 설정 기능
│
├── index.html                      # 홈 화면
├── history.html                    # 이용내역 화면
├── settings.html                   # 설정 화면
├── manifest.json                   # 웹앱 설치 및 표시 설정
├── service-worker.js               # 웹앱 캐시 관리
├── icon-preview.png                # 아이콘 미리보기
└── README.md                       # 프로젝트 설명 및 문서
```

---

## 3. 웹사이트 파일 역할

### HTML

| 파일          | 역할                                                         |
| ------------- | ------------------------------------------------------------ |
| index.html    | 홈 화면. PT 이용권 정보, 출석 캘린더, 출석 등록 및 결제 등록 |
| history.html  | 이용내역 화면. 출석 및 결제 기록 조회, 수정, 삭제            |
| settings.html | 설정 화면. 데이터 백업 및 복원, 테마, 이용권 설정            |

### CSS

| 파일             | 역할                         |
| ---------------- | ---------------------------- |
| css/style.css    | 전체 공통 디자인 및 레이아웃 |
| css/history.css  | 이용내역 화면 전용 디자인    |
| css/settings.css | 설정 화면 전용 디자인        |

### JavaScript

| 파일                  | 역할                                                                                   |
| --------------------- | -------------------------------------------------------------------------------------- |
| js/app.js             | 홈 화면 기능. 달력, 출석 등록, 이용권 정보 및 결제 등록                                |
| js/db.js              | IndexedDB 데이터베이스 생성, 조회, 추가, 수정, 삭제 및 설정 저장                       |
| js/history.js         | 이용내역 조회, 날짜 필터, 출석 및 결제 기록 수정과 삭제                                |
| js/settings.js        | 설정 화면 기능. 테마 변경, 엑셀 내보내기 및 가져오기, JSON 백업 및 복원, 데이터 초기화 |
| js/thema.js           | 테마 및 다크모드 적용과 설정 불러오기                                                  |
| js/ticket-settings.js | 기본 이용 횟수, 추가 횟수, 잔여 횟수 알림 설정                                         |

### 기타 파일

| 파일              | 역할                                                     |
| ----------------- | -------------------------------------------------------- |
| manifest.json     | 앱 이름, 아이콘, 시작 페이지, 화면 표시 방식 등 PWA 설정 |
| service-worker.js | 웹앱 파일 캐싱 및 오프라인 접근 지원                     |
| assets/icons/     | 웹앱 아이콘 이미지                                       |
| icon-preview.png  | 아이콘 확인용 미리보기 이미지                            |

---

## 4. Android APK 파일 역할

### Android 주요 설정

| 파일                                     | 역할                                                                  |
| ---------------------------------------- | --------------------------------------------------------------------- |
| android/build.gradle                     | Android Gradle 플러그인 버전 설정                                     |
| android/settings.gradle                  | 프로젝트 이름 및 모듈 구성                                            |
| android/gradle.properties                | AndroidX 및 Gradle 실행 옵션                                          |
| android/app/build.gradle                 | applicationId, SDK 버전, 앱 버전, Java 버전 및 라이브러리 의존성 설정 |
| android/app/src/main/AndroidManifest.xml | 앱 이름, 실행 액티비티, 화면 방향 및 앱 기본 설정                     |

### MainActivity.java

위치:

`android/app/src/main/java/com/ptday/app/MainActivity.java`

역할:

- Android 앱 실행
- WebView 생성 및 표시
- JavaScript 활성화
- DOM Storage 활성화
- WebViewAssetLoader를 이용한 APK 내부 웹 파일 로딩
- Android 네비게이션 뒤로가기 처리

**Android 전용 기능을 수정할 때 우선 확인해야 하는 파일이다.**

### Android assets

위치:

`android/app/src/main/assets/`

APK에 포함되어 실제 Android 앱에서 사용하는 HTML, CSS, JavaScript 및 이미지 파일이 들어 있다.

| 폴더 및 파일             | 역할              |
| ------------------------ | ----------------- |
| assets/index.html        | APK 홈 화면       |
| assets/history.html      | APK 이용내역 화면 |
| assets/settings.html     | APK 설정 화면     |
| assets/css/              | APK 화면 디자인   |
| assets/js/               | APK 화면 기능     |
| assets/js/vendor/        | 외부 라이브러리   |
| assets/icons/            | 앱 아이콘 이미지  |
| assets/manifest.json     | 웹앱 설정 파일    |
| assets/service-worker.js | 서비스 워커 파일  |

현재 Android 설정 화면은 엑셀 라이브러리를 외부 CDN이 아닌 `js/vendor/xlsx.full.min.js`에서 불러온다.

---

## 5. 파일 수정 시 주의사항

### 가장 중요한 규칙: 웹사이트와 APK 파일 구분

PTday에는 웹사이트용 파일과 Android APK용 파일이 별도로 존재한다.

예를 들어 홈 화면 HTML 파일은 두 곳에 존재한다.

- 웹사이트: `index.html`
- APK: `android/app/src/main/assets/index.html`

JavaScript도 마찬가지다.

- 웹사이트: `js/app.js`
- APK: `android/app/src/main/assets/js/app.js`

CSS 역시 동일한 구조다.

**웹사이트 파일을 수정했다고 APK에 자동으로 반영되는 것은 아니다.**

따라서 수정하려는 대상에 따라 올바른 파일을 선택해야 한다.

### 수정 대상별 주요 파일

| 수정하려는 기능             | 확인할 파일                               |
| --------------------------- | ----------------------------------------- |
| 홈 화면 디자인              | css/style.css                             |
| 홈 화면 기능                | js/app.js                                 |
| 이용내역 디자인             | css/history.css                           |
| 이용내역 기능 및 날짜 필터  | js/history.js                             |
| 설정 화면 디자인            | css/settings.css                          |
| 설정 및 백업 기능           | js/settings.js                            |
| 데이터 저장 및 수정         | js/db.js                                  |
| 테마 및 다크모드            | js/thema.js                               |
| 이용권 기본 설정            | js/ticket-settings.js                     |
| Android 앱 실행 및 뒤로가기 | MainActivity.java                         |
| Android 앱 기본 설정        | AndroidManifest.xml                       |
| APK 빌드 설정               | android/app/build.gradle                  |
| 앱 아이콘                   | assets/icons/ 및 Android 아이콘 관련 설정 |

### 주의사항

1. 웹사이트 기능을 수정할 때는 루트 폴더의 파일을 확인한다.
2. APK 기능을 수정할 때는 Android assets 폴더의 파일도 확인한다.
3. 웹사이트와 APK의 동일한 기능을 수정한다면 양쪽 파일의 변경 사항을 확인한다.
4. Android 전용 기능은 MainActivity.java에서 수정한다.
5. 데이터 구조를 변경할 때는 db.js와 기존 저장 데이터의 호환성을 확인한다.
6. 기존 데이터가 삭제되거나 초기화되지 않도록 주의한다.

---

## 6. 데이터 저장 방식

PTday는 IndexedDB를 사용한다.

- 데이터베이스 이름: PTdayDB
- 데이터베이스 버전: 1
- 주요 관리 파일: js/db.js

주요 기능:

- 출석 기록 저장 및 조회
- 결제 기록 저장 및 조회
- 출석 및 결제 기록 수정
- 출석 및 결제 기록 삭제
- 앱 설정 저장 및 조회

데이터베이스 구조를 변경할 때는 기존 사용자 데이터와의 호환성을 반드시 확인한다.
