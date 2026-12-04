# Lecture Studio Portable 0.15.15 — STEP 04 continuous model creation lesson

Rework STEP 04 pages 2–12 with separate diagrams, matching Python excerpts and linked spoken narration, preserving the first scene, original code files, existing embedded images and all phase counts. Include original import statements, full input/output print calls, success and file information from the existing complete script without changing it. Illustrate expected values rather than claiming that Python/Unreal have run. Preserve custom local notes and references; migrate only matching legacy defaults. Static checks verify every targeted phase, original code and image payload integrity, and note migration; browser coverage traverses every updated phase in instructor, popup and LAN views before publication.

# Lecture Studio Portable 0.15.14 — STEP 04 test model introduction diagrams

Only STEP 04 first scene demo phases 1 and 2 use new dark vector diagrams. The first compares image classification with a small numeric test model; the second shows the three exact arithmetic paths and the expected reference output for comparison across PyTorch, ONNX Runtime and Unreal NNE. Course and embedded image payloads, phase count, notes, commands and all other renderers are unchanged. Unit tests check the diagram labels and arithmetic; browser tests cover both phases, slide bounds, progress track and synchronized instructor/local/LAN displays. Existing Windows CI checks the package before publishing.

# Lecture Studio Portable 0.15.13 — Align STEP 03 4-1 and 4-2 visuals with narration

Update only the first two venvSetup phase visuals. Phase 1 compares shared interpreter package versions and separate project environments. Phase 2 illustrates Explorer address-bar PowerShell launch, the project working directory, mkdir AI, and the resulting folder. The course and embedded image payloads are unchanged, and phase 3/4 output is identical. Tests check the exact relevant labels and verify both visuals in the instructor, local popup and LAN views, including slide bounds. Existing CI validates the Windows portable package before release.

# Lecture Studio Portable 0.15.12 — STEP 03 command fit and continuous narration

Shrink only the long PyTorch demo command to 17px, preserving its exact text and single-line layout. Replace reused venv phases on STEP 03 pages 6–8 with the existing course topics and matching commands/table/verification, retaining four phase IDs per page. Match known stale phase defaults and preserve independent authored edits. Static checks verify unchanged code and images, new narration, and legacy migration. Browser tests check text bounds and actual command text in instructor preview, local popup and LAN receiver, and the later phase transition. The existing Windows release workflow runs all functional, launcher, and browser validation before publication.

# Lecture Studio Portable 0.15.11 — STEP 03 venv-to-install transition

Remove the redundant folder-structure scene (stable source ID 4) and archive its local/backup notes and references. Preserve the remaining scene IDs and four-phase counts. Align the venv sequence and actual pip/PyTorch command visuals; update only matching previous defaults and preserve custom notes. The existing code files, package versions, other scenes and images are unchanged. Tests pin the new 68-scene snapshot, check narration and commands, verify saved edit migration/retired data, and exercise the direct transition on instructor and student screens. Existing CI verifies the portable package before publication.

# Lecture Studio Portable 0.15.10 — Unified phase progress indicators

All demo tracks use the existing STEP 01 completed/current/upcoming colors and unchanged marker geometry. Removed the former 16-marker truncation so longer practices show their actual phase counts. Tests check marker states for 1–22 phases, common palette rules, all 69 scenes, and the actual colors and marker geometry on instructor preview, local student popup and LAN receiver. Course and image payloads are byte-identical. Existing CI validates the portable package before publication.

# Lecture Studio Portable 0.15.9 — Remove student-facing placeholder and example suffixes

Both virtual-environment package panels render empty instead of a placeholder when no packages are selected. Visual labels drop redundant example suffixes; selected student-facing captions and subtitles remove presentation metadata. All notes, source scene IDs, practice phases, code files, embedded images, control behavior and persistence stay unchanged. Functional tests exercise every phase/environment combination and pin the updated course snapshot. Browser tests exercise the two package destinations in the instructor preview and both student receivers. Existing CI builds and verifies the portable package before release.

# Lecture Studio Portable 0.15.8 — Remove generic demo headers

The shared demo renderer omits generic demo header labels and fallback text while preserving right-aligned phase tracks, specific practice titles, controls, all authored content, scene IDs and embedded images. Unit coverage checks empty and explicit titles and phase track markup; browser coverage checks the common header across all 69 scenes, every STEP 01 phase, and the student popup. Existing portable build, functional/security, launcher and browser verification precede release publication.

# Lecture Studio Portable 0.15.7 — STEP 03 phase 4-3 transition

Only STEP 03 scene 4 phase 3 narration and its full scene narration are updated. Phase 4-2, 4-4, the 17 authored phase digests, all code files, embedded images, demo behavior, scene IDs, and GitHub synchronization behavior remain unchanged. A regression test checks the preceding exact phase text, full narration consistency, old-default-only migration, custom edits, and null phases. Windows packaging, functional/security tests, launcher and browser verification run in the existing CI workflow before publishing.

# Lecture Studio Portable 0.15.6 — Author notes and opt-in private GitHub synchronization

All 17 non-null authored phase texts checked against the uploaded backup SHA256 digests; six changes, eleven already identical. Existing 69 scenes, code files and visual data are unchanged. Existing local edits and private reference images remain in data; no uploaded image bytes committed to the public repository. GitHub synchronization is disabled by default and uses a local authenticated teacher-only API, fixed GitHub HTTPS endpoint, private repository validation, Windows DPAPI via a bundled .NET Framework x64 helper (credentials only on standard input/output; no PowerShell process), optimistic file SHA, retry, and durable local save first. Tests use a mock GitHub endpoint, and actual Windows DPAPI round-trip; no user GitHub credentials or remote private repository have been configured.

# Lecture Studio Portable 0.15.5 — Clickable Python download resource

The STEP 03 installation table and selected-stage detail render the fixed official Python release URL as an escaped, allowlisted anchor with target=_blank and rel=noopener noreferrer. Base mode retains the link. Browser tests exercise both link locations on the local popup and LAN student page with an explicitly stubbed destination, assert no opener and no navigation of the lecture page, then continue synchronization. No external network dependency is introduced; actual access to python.org requires internet. All 69 scene data and embedded images remain byte-identical.

# Lecture Studio Portable 0.15.4 — Remove redundant STEP 03 scene

Removed the former STEP 03 page 2 (Python/Unreal roles). Page 1 leads directly to the five-phase Python installation, now page 2. All remaining scene IDs and code files retain their previous values. Retired source ID 1 is archived in teacher data and backups. Tests cover both previous default introduction versions, custom note/reference preservation, and shifted installation/version/venv scenes. Total 69 scenes.

# Lecture Studio Portable 0.15.3 — Python installation in STEP 03

One five-phase Python 3.14 installation scene before version confirmation. C:\Python314 is the base interpreter location in all STEP 03 default commands, visuals and narration. Existing STEP 03 stable scene IDs remain unchanged and source ID 9 is new. Tests cover the new installation sequence, 70 scenes, preserved user notes and reference records, exact old-default refresh, and unchanged other courses. The application's Windows build and browser tests do not install Python packages or validate Unreal execution on student machines.

# Lecture Studio Portable 0.15.2 — STEP 02 full narration review

All 15 STEP 02 phases reviewed. Tests verify step/whole narration parity, separation of interface selection and runtime registry lookup, temporary return replacement, migration from 0.15.0 and 0.15.1 defaults, and preservation of custom notes and reference records. Existing code and visuals are unchanged. Unreal compile/run is not covered by these tests.

# Lecture Studio Portable 0.15.1 — STEP 02 narration continuity

STEP 02 pages 1–3: revised introduction, interface selection and runtime-only Actor setup. The two introductory pages retain 2 and 4 phases; practice retains 9 phases. The content tests cover whole/phase narration parity, exact previous-default refresh, custom edits and reference preservation; the existing Windows build and browser/launcher tests remain required. Unreal compilation and inference are not verified by these tests.

# Lecture Studio Portable 0.15.0 — Split NNE curriculum

Six courses, 69 scenes: STEP 01 environment only (11), STEP 02 Runtime verification (3 scenes, 9 practice phases), STEP 03 (9), STEP 04 (12), STEP 05 actual inference (8 scenes, 18 practice phases), STEP 06 (26). STEP 05 final header and CPP remain byte-identical to 0.14.10. Tests verify cumulative diffs, the intermediate and final runtime checks, the unchanged final code, legacy 22/23-phase notes and teacher reference migration, preservation of retired notes, explicit edits/deletions, popup/LAN blackout boundaries, and existing clipboard behavior. Actual Unreal Engine project compilation and model execution remain classroom-side checks. See CI for Windows build and browser results.

---

# Lecture Studio Portable 0.14.10 — Clipboard reference images

Teacher notes support image clipboard paste in the selected narration and a dedicated clipboard attachment dialog, including replacement. Browser tests dispatch ClipboardEvent/DataTransfer with actual PNG blobs, exercise the read button with a simulated ClipboardItem and denied permission, cancellation, text paste pass-through, persistence and existing student privacy checks. This is not a manual test of the user's Windows clipboard or browser permission settings. The existing validated image and data paths are unchanged; course data and code are retained. See CI for package verification.

---

# Lecture Studio Portable 0.14.9 — Instructor-only note references

Latest narration and the exact selected example are retained. Private references are stored within existing teacher-only edits, exported/imported with version 2 notes backups, escaped when displayed, restricted to raster data URLs, and stripped from student packets. Browser checks exercise selection/upload, dialog, zoom, private payload, and restore after reload; server tests cover teacher-only storage. The supplied original diagram is distributed separately in a private JSON backup, not exposed in public HTML or static assets. See CI for actual Windows results.

---

# Lecture Studio Portable 0.14.8 — Single-line statements and latest narration

C++ split declarations, conditions, calls and comparison expressions, and Python split individual calls were joined without changing non-whitespace code. Structured data lists and block boundaries remain. All cumulative diffs and full source are synchronized; generic code phase ranges map to the previous phase order. The supplied 8-9 narration is verbatim. Static tests pin code hashes ignoring whitespace, verify diff continuity, phase counts and notes migration; Chrome checks the single-line runtime diff and existing classroom behavior. Actual UE/Python execution in the classroom project is not performed; see CI for package tests.

---
# Lecture Studio Portable 0.14.7 — Single ModelData guard

STEP 01 8-5 checks only CheckRuntime() in BeginPlay. The sole ModelData validity guard remains in RunInference, which is BlueprintCallable. The 8-7 checkpoint still uses the temporary false return; final unassigned ModelData now produces its expected Error diagnostic in 8-23. The supplied latest narration is incorporated; only guard-related narration and explanatory scenes are revised. Static tests check cumulative and final code, approved narration hashes, migration of known prior notes, and the missing-model log; browser regression checks the final verification slide and existing popup/LAN phase transitions. STEP 02–06 are unchanged. Actual Unreal project compilation and output require separate verification; see CI for Windows portable and browser results.

---

# Lecture Studio Portable 0.14.6 — Runtime name checkpoint

STEP 01 page 8 now has 23 phases. The intermediate CheckRuntime return and RunInference stub are removed in the next code phases. Source snapshot tests verify cumulative diffs, supplied narration, old 22-phase notes migration, and code-free student packets. Chrome tests verify blackout → visible 8-7 → blackout on both local popup and LAN receivers, including reverse navigation. Unreal Engine build and real runtime log output require verification in the user's UE project; the slide shows expected output, not a captured run. See CI for actual Windows package and browser results.

---

# Lecture Studio Portable 0.14.4 — plugin discovery and model formats

The 7-1/7-2 diagrams and narration were updated. The comparison distinguishes PyTorch checkpoint conventions, TensorFlow SavedModel, LiteRT/TFLite, and ONNX; the former exact shipped 7-1/7-2 phase overrides follow the new default, while distinct custom edits remain intact. All other course data and embedded images are unchanged. Browser regression checks include both new diagrams and the synchronized student popup. See CI for verification results.

---

# Lecture Studio Portable 0.14.3 — slide phase counter removal

The shared slide header no longer renders the numeric `current / total 단계` label. Phase tracks, instructor controls, saved narration, and all 86 scenes remain unchanged. Browser tests assert the absence of the label across scenes and STEP 01 phases.

---

# Lecture Studio Portable 0.14.2 — ONNX introduction and legacy narration migration

The new 7-2 introduction precedes plugin enablement. Existing six-phase local narration and imported JSON backups are mapped into seven phases without changing the original phase notes. The new intro retains the default note unless separately edited. Source data checks pin the approved course snapshot and verify all eight author-edited phase notes verbatim by SHA-256 (including full narration consistency). Browser tests exercise the new diagram, student popup, and importing a legacy six-phase backup. CI results are recorded in the associated build, not asserted here before the run.

---

# Lecture Studio Portable 0.14.0 — native launcher verification scope

The launcher is rebuilt in WPF with embedded XAML resource dictionaries and native custom window chrome. Its dark palette is derived from the reference site. The existing portable server endpoints, local control key, NTFS ACL restriction, bundled Node process, and data directory remain intact. The Windows workflow compiles the real executable and a separate verification executable sharing exactly the launcher source and embedded resources. It uses an isolated package copy and temporary port, renders the account and server screens, verifies startup and shutdown, validates password confirmation and saved hash, and captures the live LAN menu when available. This entry is the planned verification scope, not a claim of success before the workflow finishes. Screenshots are WPF renderings, not independent visual inspection on a user's PC. Web content changes are version-only.

---

# Lecture Studio Portable 0.13.4 — STEP 01 illustration update

STEP 01 only: remove the global white SVG backing plate for course 01, directly change the opening and NNE diagram palettes, practice plugin card and feature edge-mask colors. The original embedded images, course content, feature source samples, masks and geometry are not changed. The browser test walks all 12 STEP 01 pages and demo phases, asserts transparent SVG backing and no non-input white rectangles, records the phase audit and screenshots. This entry is the verification plan; see the associated successful CI run for the result. Visual review of screenshot artifacts and separate classroom PCs are not asserted here. STEP 02–06 remain outside this illustration update.

---

# Lecture Studio Portable 0.13.3 — instructor home cleanup

Removed the promotional home hero and summary card; the course list is the first section. Added static and browser assertions for the functional home. Original 86-scene and image data are unchanged. Windows/browser checks run in CI; this entry describes the scope, not a completed manual test.

---

# Lecture Studio Portable 0.13.2 — dark palette verification scope

Reference: https://liquidglass.onemorethink.dev/docs/ai, upstream `288d8fcf9eb53ad73dccf5593eaea914e9b6b156` (`src/styles.css`, dark site tokens). Background #08090a, surface #0d0e10, stage #121315, foreground #f4f4f5, secondary #8e8f98, brand #3291ff. The palette is shared by normal, lightweight and GPU fallback modes. The original illustration pixels, chart series, pen swatches and course data are preserved. The browser workflow asserts computed colors and captures its existing screenshots; successful CI is required for release. This entry defines the new checks, not a claim that they already passed. Manual comparison with the live reference, actual classroom devices, and long sessions are not verified by this entry.

---

# Lecture Studio Portable 0.13.1 검증 기록

검증일: 2026-12-02 (한국 시간). 기준: v0.12.3 `270904135a9e928438291ad530ff191a36ad479c`.

v0.13.0 공개 빌드 및 Pages 배포 성공 후, 전자칠판 메뉴 제목·굵기 선택의 대비를 보정한 v0.13.1입니다.

## UI·공식 라이브러리

팔레트·배경·타이포그래피·간격·레이아웃·컴포넌트·선택/대기/오류 상태·전환 효과를 개편했습니다. 새 홈과 공통 테마를 강사 작업 공간, 로그인·학생·전자칠판·편집/코드/명단 창에 적용했습니다. Windows 실행 창은 동일 팔레트의 네이티브 컨트롤을 사용합니다. 브라우저 권한·확인창은 브라우저의 기본 UI입니다.

공식 Liquid Glass UI commit `288d8fcf9eb53ad73dccf5593eaea914e9b6b156`의 원본 32개 파일을 그대로 포함하고 SHA-256을 빌드 때 확인합니다. 실제 GlassLayer·GlassCard·GlassButton과 WebGL2 엔진을 사용하며 셰이더를 다시 구현하지 않았습니다. 대본·코드·강의 캔버스에는 선명한 표면을 사용합니다.

## 기능·보안·데이터

패키지 런타임 Node v26.14.0의 서버 테스트: **22개 통과**.

- COURSES·IMAGES SHA-256이 기존 기준과 일치: 6개 차시·86개 장면·삽입 이미지 보존.
- 팝업 직접 열기·재사용·종료·차단 안내와 구버전 갱신.
- 페이지/차시 변경의 펜 종료와 대기 획 취소, 같은 페이지 단계 이동의 펜 유지.
- 계정 해시·인증·만료·교체·로그아웃, 학생 쓰기 차단, Host/Origin/서브넷 제한, 실제 사설 LAN socket의 강사 로그인 거부.
- 학생 스트림·늦은 참여·공유 링크·검은 화면·다중 학생 필기·실행 취소·장면 초기화.
- 대본/내용 저장·재시작 복원, 비공개 대본/계정/명단 제외.
- 새 CSS/JS/라이선스의 LAN 제공과 정확한 allowlist. 소스·data·환경 파일 미제공.

기존 Portable 데이터 복원 중 IIFE 내부 notesMode를 외부에서 대입하던 오류를 callback으로 수정했습니다. 저장 키·account.json·teacher-data.json·원본 장면 인덱스·이전 백업 형식은 변경하지 않았습니다.

## 실제 브라우저 자동 조작

이 Windows PC의 설치된 **Chrome**, headless 실행에서 아래 검증을 통과했습니다. 테스트 전용 계정·대본과 임시 data를 사용했으며 실제 사용자 데이터는 사용하지 않았습니다.

- 로그인, 공식 WebGL2 첫 프레임(data-glass-ready), 홈 카드/버튼.
- 6개 차시 선택과 전체 **86개 장면**의 실제 DOM 렌더링.
- 일반 학생 팝업 연결·단축키 전달·종료 시 자동 닫기.
- 같은 PC의 실제 사설 LAN 주소에서 이름 입력·장면 동기화. 학생 화면의 강사 폼/비공개 대본 제외.
- 실제 포인터 펜 획 → LAN 학생 캔버스 픽셀 생성 → Ctrl+Z 후 픽셀 제거. 단계 이동 중 펜 유지와 페이지 이동 시 펜 종료.
- 단계별 대본 수정·저장, Portable data 반영, 재로드·재로그인 후 복원.
- 전체 코드·완성 코드·명단 다이얼로그와 C++ 실습 검은 화면.
- 1440px 화면, 1366×768 강사 화면 높이, 390px 홈에서 가로 넘침 없음.
- 가벼운 모드 선택/재로드 유지, WebGL2 미지원 모의 환경 로그인/기능, 4논리 CPU 및 reduced-motion의 자동 가벼운 모드, GPU context loss 모의 이벤트 후 복원.
- 브라우저 pageerror **0**, 실패 응답 **0**, 외부 네트워크 요청 **0**. 로컬 자산 외의 요청을 차단한 상태에서 수행했습니다.

`physical-ai/ui/test/browser.mjs`에 재현 절차가 있으며 CI에서도 같은 검증 후 릴리스합니다. 캡처는 CI 검증 artifact로 보관합니다. 로컬 Edge headless는 실행 환경의 crashpad pipe 오류로 시작하지 못해 **Edge 조작은 미검증**입니다.

## Windows 패키지

Windows x64 EXE 컴파일과 공식 Node ZIP SHA-256 검증을 통과했습니다. 별도의 테스트 복사본을 실제 Windows에서 실행해 새 팔레트의 실행 창, LAN 주소·명단 영역과 서버 시작을 확인했고 /health가 ready=true를 반환했습니다. 실행 창 종료 후 서버도 종료했습니다. 배포 ZIP의 data에는 테스트 계정을 넣지 않았습니다.

## 오프라인·성능과 미검증 범위

React·UI SDK·CSS·엔진은 로컬 번들입니다. 런타임 npm/CDN/웹 폰트가 필요 없습니다. 별도 하드웨어의 인터넷 완전 차단 시험은 하지 않았으며 외부 요청 차단과 기록으로 외부 의존성이 없음을 확인했습니다.

자동 모드는 보고된 메모리 4GB 이하, 논리 CPU 4개 이하, reduced-motion 또는 WebGL2 미지원에서 가볍게 표시합니다. 수동 선택을 보존하고 GPU context loss 때 즉시 가볍게 전환합니다. 공유 엔진, 최대 14개 조작부, live Card 미사용으로 작업량을 제한합니다. 화면 밖 뷰/정지 프레임 중지는 공식 엔진의 기능을 사용합니다.

**실제 저사양 PC/GPU의 프레임률·온도·메모리·배터리, 별도 학원 학생 PC와 공유기/AP isolation/VLAN/기관 방화벽, 대규모 동시 접속, 장시간 수업·절전 복귀, 모든 USB/파일 시스템 조합은 미검증입니다.** 같은 PC의 LAN IP 접속은 별도 기기 검증을 대신하지 않습니다. 방화벽·보안 설정을 변경하지 않았습니다.

Windows x64 EXE는 기본 .NET Framework용이며 서명되지 않았습니다. 강사 loopback 제한, 학생 읽기 전용, 신뢰된 내부망 HTTP 운영 범위를 유지합니다. 업데이트 전에 서버를 종료하고 data를 백업·보존하세요.

---

아래는 이전 버전의 당시 기록입니다. v0.13.1의 현재 상태는 위 내용을 기준으로 합니다.

# Lecture Studio Portable 0.12.3 검증 범위

페이지 또는 차시를 넘기면 펜이 자동으로 종료됩니다. 같은 페이지에서 시연 단계가 바뀌면 펜 모드를 유지합니다. 자동 테스트에서 페이지 전환 직후 펜 재시작, 차시 변경, 이전 장면의 필기 초기화를 확인합니다.

---

# Lecture Studio Portable 0.12.2 검증 범위

v0.12.2에서는 강의 시작 시 일반 팝업을 바로 열도록 변경하고 기존 주소 표시줄 없는 앱 모드 메뉴와 전송 경로를 제거했습니다. 팝업 재사용·종료·차단 안내·구버전 갱신 로직의 모의 테스트와 기존 강의 데이터 일치·JavaScript 구문 검사를 통과했습니다. 실제 Windows 브라우저와 별도 학원 PC 조작은 미검증입니다. 원격 필기 동기화와 기존 데이터 구조는 유지합니다.

---

# Lecture Studio Portable 0.12.1 변경 검증 범위

v0.12.1은 강사 로컬 전자칠판의 필기를 LAN 학생에게 전송하도록 변경합니다. 필기 형식 검증, 학생 쓰기 차단, 2개 학생 스트림과 늦은 참여, Ctrl+Z에 해당하는 스냅샷 변경, 검은 화면, 장면 초기화 테스트를 추가했습니다. 배포 워크플로가 서버 테스트를 실행합니다. 실제 별도 학원 PC 및 브라우저 펜 조작은 별도 확인이 필요합니다.

---

아래는 이전 v0.12.0의 검증 기록입니다.

# Lecture Studio Portable 0.12.0 검증 기록

검증일: 2026-12-02 (한국 시간). 기준: `main` v0.11.22, `098c74e8ecb252a288840d76df03d64891a73072`.

## 기능·보안 자동 검증

번들 Node.js v26.14.0 Windows x64로 `node --test physical-ai/server/test/*.test.mjs` 실행: **18개 통과**.

- 기존 9개: 미설정 차단, scrypt 비밀번호, Origin/이름 검증, 로그인 제한, 학생/위조 토큰 조작 차단, SSE/늦은 참여/시연/링크/종료, 대본 제거, 강사 교체, 로그아웃, 세션/heartbeat 만료, 전송 도중 폐기된 토큰 재검증.
- Portable 7개: 최초 계정의 loopback+런처 키 필요/동시 생성 차단/해시 저장 및 재시작, Host·Origin·DNS rebinding·서브넷 제한, 실제 LAN socket 강사 로그인 거부, LAN에서 탈취된 강사 토큰의 모든 제어·데이터 접근 차단, 정적 파일 allowlist, 원격 학생 모드 강제, 명단의 강사/런처 한정 공개, 대본·내용 저장의 분리와 재시작 복원.
- 콘텐츠 2개: COURSES와 IMAGES의 SHA-256이 기준 원본과 동일, 6개 차시·86개 장면, 외부 렌더링 자산 의존성 없음.

개인 데이터 파일·서버 소스·환경 파일을 정적 제공하지 않는 것도 검사했습니다. 브라우저 링크의 정상 최상위 문서 이동은 허용하고 교차 출처 API 요청은 차단합니다. IPv4 같은 사설 서브넷으로 범위를 제한하며 Proxy/X-Forwarded-For로 loopback 권한을 얻을 수 없습니다.

## Windows 실행·브라우저 검증

Windows의 .NET Framework C# 컴파일러로 **실제 x64 GUI EXE**를 생성했습니다. 공식 Node x64 ZIP의 SHA-256을 확인하고 `node.exe`와 라이선스를 패키지에 포함했습니다. 별도 Node 설치 또는 npm 패키지 설치가 필요 없습니다. 최초 계정이 없는 배포 패키지와 별도의 가상 테스트 계정을 가진 검증 복사본을 분리했습니다.

이 Windows PC에서 실행 창과 Chrome을 사용해 확인했습니다.

- 최초 로컬 계정 생성 화면, 기본 계정 없음, 저장된 테스트 계정으로 서버 재실행.
- 내부 IP 자동 감지 및 선택 목록, 주소 복사 결과가 학생 URL과 일치함, 강사 화면 열기 버튼이 localhost 로그인 화면을 여는 동작.
- localhost 강사 로그인, 실제 사설 LAN IP 주소로 학생 접속 시 이름 입력만 표시되는 동작.
- 이름 입력 후 대기 → 강의 시작 → 현재 장면 및 시연 단계(1/5 → 2/5) 수신.
- 내용·공유 링크 편집, 학생 화면 반영 및 링크의 새 탭 열기.
- 8페이지 blackout(학생 본문 검은 화면, 공유 링크 숨김).
- 강의 종료 후 대기 화면, 런처 서버 종료 후 실제 창 종료 및 학생 재연결 표시.
- 실행 창의 접속 학생 수 1명 및 이름 표시(다른 학생 화면에는 명단 없음).
- 편집 후 '휴대형 data 저장됨', `data/teacher-data.json` 저장, 다시 로그인했을 때 편집본 복원.
- 로컬 수강생 팝업이 기존 transport로 연결되고 같은 장면·시연 단계 표시.

변경한 inline script와 개별 JS/MJS 파일 구문도 확인했습니다. 기존 전자칠판/Ctrl+Z/키보드 전달/누적 diff/로컬 앱 코드는 수정하지 않았으며, 이 버전에서 해당 영역의 원본 코드 보존을 비교했습니다. 이번 검증에서 별도 앱 모드 창 실행·실제 펜 입력/Ctrl+Z·모든 단축키의 수동 동작 전체를 다시 시험하지는 않았습니다.

초기 실행 검증에서는 사용 중인 포트 및 제한된 실행 환경의 브라우저 접근 문제가 있었습니다. 별도의 테스트 포트와 실제 Windows 실행 환경에서 검증했으며, 포트 충돌 메시지를 종료 후에도 남기도록 보완했습니다. 정상 문서 이동을 교차 출처 API와 구분하도록 수정한 뒤 보안 테스트를 재실행했습니다.

## 미검증 항목·운영 범위

**실제 별도 학원 학생 PC, 학원 공유기/AP isolation/VLAN/기관 방화벽은 미검증입니다.** 같은 PC에서 loopback 및 사설 LAN IP로 접속한 검증은 별도 기기 검증을 대신하지 않습니다. 수업 전 학생 PC 1대로 접속·이름·장면 전환·시연·링크·종료를 확인해야 합니다.

대규모 동시 접속 부하, 장시간 수업/절전·재개, 이동식 USB의 모든 파일 시스템/권한 조합, 기관 백신/서명 정책, 실제 방화벽 규칙 적용은 미검증입니다. 이번 작업에서 방화벽·보안 설정을 변경하지 않았습니다. EXE는 서명되지 않았습니다.

LAN HTTP는 암호화되지 않으므로 신뢰된 내부망에서만 사용합니다. 외부 링크나 개발 도구 설치에는 인터넷 또는 사전 다운로드가 필요합니다. 단일 강의실/동시에 한 강사/단일 서버 프로세스용입니다. 전자칠판 펜 획의 LAN 전송이나 영구 출석부는 포함하지 않습니다.
