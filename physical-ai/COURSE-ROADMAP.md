# Unreal Engine 기반 Physical AI 및 디지털 트윈 개발자 양성 과정

개정 기준: 2026-12-12 · Lecture Studio v0.15.69

## 1. 교육 목표 및 운영 기준

Unreal Engine에서 물체 분류용 가상 작업 환경을 구축하고 가상 카메라 → 이미지 전처리 → NNE 추론 → 작업 상태 관리 → 가상 로봇 분류까지 구현한다. 이후 ROS 2와 MoveIt 2를 연결하여 경로를 검증하고 실제 SO-101 로봇과 카메라를 연동한다. 실제 로봇 관절 상태를 가상 모델에 반영해 관제 시스템을 완성한다. 마지막에는 LeRobot을 활용하여 기존 규칙 기반 제어와 학습 기반 로봇 제어를 비교하고 ACT 행동 정책을 평가한다.

교육 정체성은 AI 모델 연구나 일반 게임 제작이 아니라 **Unreal Engine 중심의 실시간 3D 시뮬레이션·디지털 트윈·AI·로봇 시스템 개발**이다. Python과 C++을 모두 주요 개발 언어로 사용한다.

- 대상: 프로그래밍 입문자부터 시작할 수 있도록 기초 기술을 선행한다.
- 전체 목표: 900시간. 현재 배정된 정규 교육 651시간과 팀 프로젝트 240시간(80시간씩 3회), 미배정 교육시간 9시간이다. 실제 강의 제작 및 수업량 검토에 따라 미배정 시간을 편성한다.
- 900시간 목표는 주 5일, 하루 8시간 기준 22.5주(112.5일 상당, 휴일 제외)이며, 배정된 891시간은 111.375일 상당이다. 프로젝트 기간에는 오전 4시간 기술 교육, 오후 4시간 팀 프로젝트를 진행한다.
- 기본 목표: 물체를 정해진 위치에 한 개씩 투입하는 분류 시스템. 무작위 위치·다중 물체 인식, 고급 자세 추정은 심화 범위다. 카메라 캘리브레이션과 객체 탐지는 기초 실습으로 먼저 이해한다.
- STEP은 Lecture Studio의 프로젝트 실습 차시 번호이며, 900시간 정규 교과목 번호와 동일하지 않다. STEP 01~08은 기존 강의 구성 완료, STEP 09~30은 개발 예정이다. 선행 교과목 M01은 별도 강의로 구성했으며, [M01 강의 운영 및 실습안](M01-LECTURE-PLAN.md)을 참고한다.

## 2. 전체 개발 스택

| 영역 | 필수 기술 | 교육·활용 범위 |
|---|---|---|
| 개발 언어 | C++, Python | Unreal C++과 AI·로봇·백엔드 Python 모두 독립 교육 |
| 개발 환경 | Windows, Ubuntu 24.04, Git, GitHub, Visual Studio, VS Code | 운영체제·버전 관리·협업·디버깅 |
| 3D 엔진 | Unreal Engine 5.8, Blueprint, UMG, Chaos, SceneCapture2D | 시뮬레이션·가상 센서·물리·관제 |
| AI·영상 | PyTorch, Torchvision, NumPy, Pillow, OpenCV, YOLO | 데이터 처리·전이 학습·이미지 분류/탐지·캘리브레이션 |
| 추론 | ONNX, ONNX Runtime, NNE | Python과 Unreal에서 입력·출력 일치 검증 |
| 수학·모델 | 벡터·행렬·Quaternion·FK·IK, URDF·SRDF·TF | 좌표계·관절·로봇 모델과 경로 계획 이해 |
| 통신·서버 | TCP/IP, HTTP, JSON, REST API, WebSocket, FastAPI, SQLite | 작업 요청, 장비 상태, 이력 관리; 로봇의 저수준 제어와 분리 |
| 로봇 미들웨어 | ROS 2 Jazzy, rclpy, rclcpp, MoveIt 2, ros2_control, RViz2, CMake, colcon | 메시지·경로 계획·하드웨어 제어 인터페이스 |
| 실제 로봇 | SO-101 리더·팔로워, USB 카메라, LeRobot, Feetech SDK | 캘리브레이션·안전한 동작·센서·관절 제어 |
| 로봇 학습 | LeRobotDataset, ACT, PyTorch | 시연 데이터 수집·기존 정책 학습·평가 |
| DevOps·검증 | GitHub Actions, Docker, pytest, Unreal Insights | 테스트·환경 재현·성능·배포 |
| 비교·심화 | Isaac Sim, MuJoCo, OpenUSD, VLM·VLA, 강화학습 | 개념·시연·선택 심화; 필수 환경에 모두 설치하지 않음 |

FastAPI와 SQLite를 기본 백엔드 실습 조합으로 제안한다. ASP.NET Core 및 PostgreSQL은 선택 확장이다. 모델·엔진·ROS·LeRobot의 정확한 버전 조합은 강의 개설 전 검증하고 고정한다. AI용 Windows 가상환경과 ROS/LeRobot용 Linux 환경은 필요 시 분리한다.

## 3. 900시간 정규 커리큘럼

| 모듈 | 교과목 | 시간 | 세부 교육 내용 | 개발 스택 |
|---|---|---:|---|---|
| M01 | 개발 기초·Git·Linux | 15 | 프로그래밍 개론 83분 / Windows 개발 환경 218분 / Git·GitHub 302분 / Linux 215분 = 818분, 편성 여유 82분 | Windows·Ubuntu·VS·VS Code·Git |
| M02 | C++ 프로그래밍 | 96 | 기본 문법 16h / 함수·포인터·참조 20h / 객체지향 20h / 메모리·RAII 12h / STL·자료구조 12h / Template·Lambda·스마트 포인터 8h / 비동기·디버깅 8h | C++·Visual Studio |
| M03 | Python 프로그래밍 | 80 | 환경·pip·venv·디버깅 8h / 기본 문법 12h / 함수·자료구조·모듈 12h / 객체지향 12h / 파일·JSON·CSV·예외 처리 12h / NumPy·Pandas·Matplotlib 12h / Thread·asyncio·Queue 8h / assert·pytest 4h | Python·VS Code·NumPy·Pandas·Matplotlib·pytest |
| M04 | 프로그래밍·로봇 수학 | 24 | 벡터·내적·외적 8h / 행렬·좌표 변환 8h / 회전·Quaternion 8h | C++·Python·Unreal Math |
| M05 | Unreal Engine 기초 | 88 | Editor·Level·Asset 8h / Blueprint 12h / UObject·리플렉션 16h / 게임 프레임워크 12h / Actor·Component·Spawn·생명주기 12h / Transform·Attachment·Collision 12h / UMG 8h / Timer·Delegate·비동기 8h | UE 5.8·C++·Blueprint·UMG |
| M06 | AI·이미지 인식·OpenCV | 76 | NNE·Python AI 환경·ONNX 추론 16h / 신경망 학습 12h / 이미지·Tensor 12h / 사전 학습 CNN 8h / OpenCV 12h / YOLO 객체 탐지 8h / 카메라 캘리브레이션·좌표 추출 기초 8h | PyTorch·Torchvision·NumPy·Pillow·OpenCV·ONNX·ONNX Runtime·NNE |
| M07 | 서버·네트워크·DB | 44 | TCP/IP·Socket 8h / HTTP·JSON 8h / REST API 12h / SQL·CRUD 8h / WebSocket·Unreal 통신 8h | FastAPI·SQLite·HTTP·REST·WebSocket |
| M08 | Unreal 컴퓨터 비전·가상 로봇 | 76 | 가상 작업 환경 8h / SceneCapture2D·Render Target 10h / 합성 데이터셋 10h / 전용 모델·전이 학습 8h / ONNX·NNE 전처리 일치 검증 12h / 가상 로봇·관절·좌표계 10h / Chaos·충돌·그리퍼 10h / 상태 머신·가상 분류 통합 8h | Unreal C++·NNE·Chaos·Python·PyTorch |
| M09 | ROS 2·MoveIt 2 | 56 | Ubuntu·ROS 환경 8h / Node·Topic·Service·Action 12h / Unreal 브리지 8h / URDF·SRDF·TF·RViz2 10h / FK·IK·MoveIt 2·경로 계획·충돌 12h / 계획 궤적 Unreal 적용 6h | Ubuntu 24.04·ROS 2 Jazzy·rclpy·rclcpp·MoveIt 2·ros2_control·colcon·CMake |
| M10 | 실제 로봇 제어 | 24 | SO-101 구조·ID·캘리브레이션 6h / 리더·팔로워·관절 명령·안전 6h / 하드웨어 인터페이스 4h / 실제 카메라·추론·추가 안전 검증 8h | SO-101·LeRobot·Feetech SDK·USB 카메라 |
| M11 | 디지털 트윈 | 16 | 실제·가상 좌표계 4h / 관절 상태 동기화 6h / 통신 지연·상태 불일치·관제 6h | Unreal·ROS 2·UMG·실시간 상태 |
| M12 | 로봇 모방학습 | 24 | 전통 제어와 학습 기반 제어 4h / LeRobot·리더·팔로워 4h / 카메라·관절·행동 데이터 수집 4h / ACT 활용 및 학습 4h / 로봇 정책 평가 4h / VLM·VLA·강화학습 개념 4h | LeRobot·LeRobotDataset·ACT·PyTorch·사전 학습 정책 |
| M13 | 검증·최적화·DevOps | 32 | 관제 UI·작업 이력 8h / 로그·자동 테스트 6h / 성능·비동기·자원 관리 6h / 예외·정지·복구 6h / Docker·환경 고정·배포 6h | GitHub Actions·Docker·pytest·Unreal Insights |
| | 배정된 정규 교육 합계 | 651 | | |
| | 팀 프로젝트 합계 | 240 | P01~P03 각 80h | |
| | 현재 배정 합계 | 891 | | |
| | 미배정 교육시간 | 9 | 후속 모듈의 실제 강의량 확인 후 결정 | |
| | 목표 총합 | 900 | | |

M01은 비전공자를 대상으로 프로그래밍 개론, 컴퓨터의 정보 처리, 파일·경로, Windows 개발 환경, Git 협업, Linux 실습을 개념 순서에 맞게 전면 재구성한 26장면·163단계의 별도 교과목이다. 프로그래밍 개론은 로봇 팔 예시를 중심으로 0과 1·기계어·프로그래밍 언어·소스 코드와 소스 파일·컴파일러·CPU의 명령 실행까지 이어서 설명하고, 이어서 하나의 게임 사례를 중심으로 CPU의 계산과 비교, RAM 단독 소개와 CPU의 명령·값 읽기 및 결과 기록, SSD의 파일 저장 및 로딩, GPU의 화면 연산, 작업 관리자 시연을 설명한다. 3페이지 마지막에는 전체 프로그램 실행 흐름을 정리하고 게임의 값과 처리 규칙을 구분하는 4페이지 데이터와 로직으로 연결한다. 2-11과 3-8의 학습 확인을 실행 과정 정리로 변경하여 M01 유형별 예상 시간은 설명 164분, 시연 425분, 실습 152분, 검증 77분으로 편성한다. 순수 수업 예상은 13시간 38분(818분), 편성은 15시간이고 운영 여유 82분을 포함한다. 다른 교과목을 임의로 변경하지 않고 미배정 시간은 9시간으로 남긴다. 수강생 실측값은 아직 없다.

Python 80시간은 독립 교육 시수다. M06~M13 및 프로젝트에서도 계속 사용한다. C++ 96시간과 Unreal 기초·응용 164시간을 확보하여 Unreal 프로그래밍 중심의 정체성을 유지한다. AI 모델 내부 구조의 직접 설계는 최소화하고 기존 모델과 라이브러리 활용에 집중한다.

### M01 프로그래밍 개론 · 3페이지 세부 로드맵

3페이지 「컴퓨터 안에서 누가 일할까?」는 CPU의 역할부터 RAM·SSD·GPU의 역할을 하나의 게임 사례로 연결하는 8단계로 구성한다. RAM 소개와 CPU·RAM 간의 정보 처리 과정을 분리하여 각 화면에서 설명하는 개념과 시연이 일치하도록 한다.

| 단계 | 제목 | 유형 | 예상 시간 | 주요 시연 및 학습 내용 |
|---|---|---|---:|---|
| 3-1 | CPU는 명령을 실행하는 부품 | 설명 | 1분 | CPU 그림, 명령 실행 역할 도입 |
| 3-2 | CPU는 어떤 일을 할까? | 설명 | 3분 | 몬스터 체력 80에서 공격력 30을 빼고, 결과 50을 비교하는 계산 |
| 3-3 | RAM은 어떤 일을 할까? | 설명 | 1분 | 실행에 필요한 명령과 값의 보관, RAM 모듈 그림만 표시 |
| 3-4 | RAM과 CPU의 역할 | 설명 | 3분 | 명령과 값 읽기 → CPU 계산 → 결과 50을 RAM에 기록, RAM의 휘발성 |
| 3-5 | SSD는 어떤 일을 할까? | 설명 | 4분 | 게임 파일의 영구 보관, RAM 로딩 및 저장 장치 기록 |
| 3-6 | GPU는 어떤 일을 할까? | 설명 | 4분 | CPU의 게임 규칙 처리와 GPU의 화면 연산 |
| 3-7 | 작업 관리자로 실제 컴퓨터 확인 | 시연 | 6분 | Windows 작업 관리자에서 CPU·RAM·SSD·GPU 확인 |
| 3-8 | 컴퓨터 안에서 프로그램이 실행되는 과정 | 설명 | 3분 | 부품의 협력 과정 정리, 4페이지 데이터와 로직으로 연결 |
| | **3페이지 합계 (8단계)** | 설명 19분 / 시연 6분 | **25분** | |

기존 RAM 설명 4분을 3-3의 1분과 3-4의 3분으로 나누었다. 이에 따라 M01은 26장면·163단계이며 프로그래밍 개론 83분, M01 전체 818분, 정규 교육 편성 15시간을 유지한다. 실제 강의 소요 시간은 수업 후 별도로 검증한다.

## 4. 운영 일정 및 프로젝트

| 구간 | 정규 교육 | 팀 프로젝트 | 합계 | 모듈 배분 |
|---|---:|---:|---:|---|
| A · 기초 교육 | 411 | 0 | 411 | M01 15h / M02 96h / M03 80h / M04 24h / M05 88h / M06 76h / M07 32h |
| B · 1차 프로젝트 기간 | 80 | 80 | 160 | M07 12h / M08 68h |
| C · 2차 프로젝트 기간 | 80 | 80 | 160 | M08 8h / M09 56h / M10 16h |
| D · 3차 프로젝트 기간 | 80 | 80 | 160 | M10 8h / M11 16h / M12 24h / M13 32h |
| 배정 합계 | 651 | 240 | 891 | |
| 미배정 | 9 | 0 | 9 | 실제 강의량 검토 후 배정 |
| 목표 합계 | 660 | 240 | 900 | |

- A: 현재 411시간 정규 교육(강의·개별 실습). 선행 기술 및 STEP 01~08을 학습한다. M01은 15시간 편성을 기준으로 하되 완료 후 다음 교과목으로 진행한다.
- B: 오전 4h: 서버 마무리·합성 데이터·전용 모델·가상 로봇 기초. 오후 4h: P01. 먼저 필요한 기술부터 오전에 교육한다.
- C: 오전 4h: 가상 분류 통합·ROS 2·MoveIt 2·안전한 실물 제어. 오후 4h: P02. 실물 검증 전에는 모의 제어로 작업한다.
- D: 오전 4h: 실제 카메라·디지털 트윈·모방학습·통합 검증. 오후 4h: P03. 필요한 모델 학습은 공유 학습 서버를 활용한다.

### 팀 프로젝트 산출물

| 프로젝트 | 주제 | 시간 | 필수 산출물 |
|---|---|---:|---|
| P01 | AI 비전 기반 스마트팩토리 시뮬레이션 | 80 | 가상 작업 환경, 데이터 생성, 분류·탐지, 서버·DB와 Unreal 관제 연동 |
| P02 | ROS 2 기반 로봇 자동화 및 디지털 트윈 | 80 | 가상 로봇 분류, ROS 2·MoveIt 2 계획, 안전한 고정 위치 SO-101 제어 및 기본 상태 시각화 |
| P03 | 학습 기반 Physical AI 통합 시스템 | 80 | 모방학습·행동 정책 평가, 가상·실제 환경 상태 연동, 관제·예외 처리 또는 팀별 심화 주제 |
| | 합계 | 240 | |

- P01 종료: 가상 이미지 획득 → AI 결과 → 작업 이력 저장 및 관제 표시. ROS 2나 실제 로봇은 선행 요구 사항이 아니다.
- P02 종료: 가상 로봇 분류, 경로 계획·상태 수신 검증, 안전 조건을 충족한 고정 위치 실물 작업. 실제 장비 검증에 실패하면 모의 제어 결과와 제한 사항을 제출한다.
- P03 종료: 기존 시스템을 통합하고 모방학습 정책 또는 팀별 심화 과제를 추가한다. 실제 평가 시 성공률·실패 사례·정지·복구·재현 방법을 기록한다.
- 3차 프로젝트는 스마트팩토리·물류 자동화·불량품 검사·원격 로봇 조작 등으로 확장 가능하되, Unreal 가상 작업 환경과 실제 또는 검증된 모의 로봇 제어의 연결을 필수 평가 대상으로 한다.

## 5. Lecture Studio 프로젝트 실습 로드맵 (STEP 01~30)

기존 26차시의 번호와 내용은 유지한다. STEP 27~30은 기본 분류 시스템을 완성한 뒤 학습 기반 제어를 확장하는 계획이다.

| STEP | 차시 | 실습 및 종료 조건 | 상태 |
|---|---|---|---|
| 01 | Physical AI 개발 환경 준비 | UE 프로젝트와 NNE 모듈 설정 | 기존 강의 |
| 02 | NNE CPU 런타임 확인 | CPU Runtime 확보 | 기존 강의 |
| 03 | Python AI 개발 환경 구축 | PyTorch·ONNX Runtime 환경 | 기존 강의 |
| 04 | 테스트용 ONNX 모델 제작 | 동일 입력에 같은 계산 결과 | 기존 강의 |
| 05 | Unreal NNE로 AI 모델 실행 | Unreal에서 추론 PASS | 기존 강의 |
| 06 | 신경망 학습시키기 | Weight·Bias를 데이터로 학습 | 기존 강의 |
| 07 | 이미지 데이터와 Tensor | RGB·NCHW 전처리 검증 | 기존 강의 |
| 08 | 이미지 인식 모델의 이해와 활용 | 경량 사전 학습 모델로 이미지 추론 | 강의 구성 완료 |
| 09 | Unreal 가상 물체 분류 환경 구축 | 작업대·분류함·3종 물체·Spawn 구조 | 예정 |
| 10 | 가상 카메라와 Render Target | SceneCapture2D 촬영 및 이미지 읽기 | 예정 |
| 11 | 이미지 데이터셋 생성 및 분류 모델 준비 | 자동 라벨 저장·학습/검증 분리·기존 모델 재사용 | 예정 |
| 12 | Unreal NNE 기반 물체 인식 | 3종 전용 모델 ONNX 변환 및 Unreal 전처리·추론 비교 | 예정 |
| 13 | 가상 로봇 팔 구현 | SO-101을 참조한 관절 계층 및 그리퍼 표현 | 예정 |
| 14 | 로봇 관절과 좌표계 | 관절 각·한계·단위·좌표 변환 검증 | 예정 |
| 15 | 물리 기반 물체 잡기 및 이동 | 충돌·그리퍼·제약을 적용한 안전한 가상 이동 | 예정 |
| 16 | AI와 가상 로봇의 행동 연결 | 분류 결과를 작업 상태 머신으로 연결 | 예정 |
| 17 | 가상 물체 자동 분류 시스템 완성 | 인식부터 분류까지 가상 환경 통합 시연 | 예정 |
| 18 | ROS 2 개발 환경 구축 | Node·Topic·Service·Action 및 통신 확인 | 예정 |
| 19 | Unreal과 ROS 2 통신 | 명령·상태 인터페이스 및 좌표 변환 | 예정 |
| 20 | MoveIt 2 경로 계획 | URDF·SRDF·충돌 환경·관절 한계·모의 제어 | 예정 |
| 21 | Unreal 가상 로봇에 계획 경로 적용 | 계획 관절 궤적 시각화·재생·상태 확인 | 예정 |
| 22 | 실제 SO-101 로봇 제어 | 구동 인터페이스·캘리브레이션·정지·저속 검증 | 예정 |
| 23 | 실제 카메라 연결 | 실제 RGB 데이터와 모델 입력 규칙 일치 확인 | 예정 |
| 24 | 가상 로봇과 실제 로봇 상태 동기화 | 관절 피드백 및 상태 차이 표시 | 예정 |
| 25 | Physical AI 관제 시스템 | UMG·작업 이력·실패 상태·정지 조작 | 예정 |
| 26 | 최종 통합 및 검증 | 실제 분류 시연·실패/정지/복구 검증 | 예정 |
| 27 | LeRobot과 로봇 행동 데이터 | 리더·팔로워 조작, 카메라·관절·행동 동기 기록, 에피소드 검사 | 예정 · Robot Learning |
| 28 | ACT 행동 모델 활용 및 학습 | 기존 ACT 구현, 데이터 분리, 학습·검증 및 체크포인트 관리 | 예정 · Robot Learning |
| 29 | 학습된 행동 정책의 실제 로봇 평가 | 제한된 작업 공간에서 추론, 성공률·실패 유형 평가, 안전 정지 | 예정 · Robot Learning |
| 30 | 학습 기반 Physical AI 확장 및 Sim-to-Real | 정책과 관제 연동, 가상·실제 환경 차이 평가, VLM·VLA·강화학습 개념 | 예정 · Robot Learning |

### 교과목과 STEP의 대응

| 실습 차시 | 주 교육 모듈 | 구현 관점 |
|---|---|---|
| STEP 01~08 | M03·M05 선행, M06 | AI 기초와 Unreal NNE, 이미지 모델 추론 |
| STEP 09~12 | M08 전반 48h, M06의 OpenCV·탐지·캘리브레이션 응용 | Unreal 가상 작업 환경·가상 카메라·데이터셋·전용 모델 |
| STEP 13~17 | M08 후반 28h | 가상 로봇·물리·상태 머신·가상 분류 |
| STEP 18~21 | M01 선행, M09 | ROS 2, 좌표계, 경로 계획, Unreal 브리지 |
| STEP 22~23 | M10 | SO-101 제어·실제 카메라 |
| STEP 24 | M11 | 실시간 관절 및 실제·가상 상태 동기화 |
| STEP 25~26 | M07·M13 | 관제, 작업 이력, 통합 검증, 배포 |
| STEP 27~30 | M12 | LeRobot 데이터 수집·ACT·정책 평가·심화 개념 |

위 매핑은 교육 연계표이며 별도의 추가 시수로 계산하지 않는다. P03 기간 중 일부 통합·검증 활동과 모방학습은 오전 교육을 병행하며 순차적으로 진행한다.

## 6. 최신 Physical AI 교육과정 참고 및 반영

| 참고 과정 | 공개 시수 및 특징 | 우리 과정 반영 |
|---|---|---|
| 두산로보틱스 ROKEY 13기 | 845h, Python 126h, Computer Vision 230h, ROS 132h, DevOps 36h, 실무 321h(OT 포함) | Python 독립 교육 80h, OpenCV·YOLO, ROS 2, 배포·검증, 팀 프로젝트 |
| 동국대학교 DAPIER 3기 | 720h, C/C++·Python 72h, Linux·ROS 2 104h, OpenCV 비전 72h, 딥러닝 80h, 로봇 모방학습 80h, 시뮬레이션 88h, 캡스톤 208h, 기타 16h | C++·Python·ROS 2·로봇 기구학·모방학습을 필수 기초 범위에 포함 |
| Hugging Face LeRobot 공식 학습 흐름 | 원격 조작 → 데이터 기록 → 행동 정책 학습 → 배포·평가 | SO-101 리더·팔로워와 ACT를 활용하는 STEP 27~30 |
| NVIDIA Isaac Sim 공식 환경 | 로봇 시뮬레이션 및 Sim-to-Real, 높은 메모리·GPU 요구 조건 | Unreal을 주 시뮬레이터로 유지하고 Isaac Sim은 고성능 장비에서 비교·심화 |

참고 과정의 시수를 그대로 복제한 것이 아니라 Unreal 중심 개발자 교육, 비전공자 기초, 보유 장비 및 900시간 운영 조건에 맞게 재편성한 것이다. 공개 커리큘럼은 운영 기관의 변경 가능성이 있다.

## 7. 장비·검증 조건 및 교육 범위

- STEP 08의 MobileNetV3 Small ImageNet 가중치는 사용법을 배우는 예제이며 큐브·원통·구체용 전용 모델이 아니다. 기본 모델의 224×224 입력 및 채널 정규화 규칙을 따른다. STEP 07의 96×96 예제와 구분한다.
- STEP 11에서는 Unreal 생성 이미지와 정답 라벨을 저장하고 실제 카메라 사진으로 별도의 검증을 실시한다. 모델 선택 및 전이 학습 범위는 데이터와 CPU/RAM 환경에 맞춰 확정한다.
- STEP 17의 가상 시스템은 실제 하드웨어의 안전성 검증을 대신하지 않는다. 물리 시뮬레이션과 실제 관절 특성을 구별한다.
- STEP 20~22의 SO-101용 MoveIt 2 호환 컨트롤러, 로봇 모델, 통신 방식 및 실제 안전한 작업 범위는 구현·검증 후 확정한다. 경로 계획 성공은 실물 실행 성공과 다르다.
- 실패 또는 확신도가 낮은 인식 결과는 로봇 이동을 유발하지 않도록 하고, 중복 작업·충돌·통신 끊김·실행 실패에 대한 정지 및 복구를 검증한다.

- 수강생 PC는 RAM 16GB를 전제로 한다. Unreal은 경량 장면·낮은 렌더링 부하·CPU 추론 위주로 운용한다. Isaac Sim은 공식 최소 RAM 32GB 및 RTX 4080급 요구 조건을 고려하여 공유 고성능 장비에서 선택적으로 시연한다.
- ROS 2·MoveIt 2는 별도 Ubuntu 환경을 권장하며, 실제 SO-101 연결 전에 모의 제어와 좌표계·관절 한계·정지 경로를 검증한다. 하드웨어 드라이버 또는 ros2_control 연동은 개설 전 검증 과제다.
- ACT 24시간 교육은 데이터 수집과 기존 정책 활용·학습·평가의 입문 범위다. 모델 훈련에 필요한 GPU·시간·데이터는 사전 실험으로 산정한다. 학습용 서버 또는 사전 준비 모델을 사용할 수 있으며 학생 PC에서 대형 정책 학습을 필수로 요구하지 않는다.
- 학습 정책의 성공률은 데이터와 환경에 따라 달라지며 실제 로봇의 자율 실행을 보장하지 않는다. 저속·제한된 작업 영역·관절 제한·통신 감시·비상 정지를 갖춘 감독 환경에서만 평가한다. Unreal의 관제 명령은 하드웨어 안전 제어를 대체하지 않는다.
- 필수 범위 제외: CNN·Transformer·VLA 아키텍처 직접 구현, 대규모 모델 학습, 강화학습 심화, CUDA 직접 개발, 고급 3D 모델링, Kubernetes. Isaac Sim·MuJoCo·OpenUSD는 비교 및 선택 심화.

## 8. 참고 자료

확인 기준: 2026-12-10.

- ROKEY 13기 공식 과정: https://dr-rokey.com/regular
- ROKEY 세부 교육 시수: https://dr-rokey.com/introduction
- DAPIER 3기 공식 과정: https://paaicampus.com/
- LeRobot 공식 문서: https://huggingface.co/docs/lerobot/main/en/index
- Isaac Sim 6.2 공식 요구 사항: https://docs.isaacsim.omniverse.nvidia.com/6.2.0/installation/requirements.html
- Torchvision MobileNetV3 Small: https://docs.pytorch.org/vision/stable/models/generated/torchvision.models.mobilenet_v3_small.html
- PyTorch Hub 예제 이미지: https://pytorch.org/hub/pytorch_vision_mobilenet_v2/
- MoveIt 2 컨트롤러 설정: https://moveit.picknik.ai/main/doc/examples/controller_configuration/controller_configuration_tutorial.html

이 문서는 과정 편성 및 개발 계획이다. STEP 09~30, 실제 하드웨어 연동, ACT 학습·평가는 아직 완성된 Lecture Studio 강의나 실제 검증 결과를 의미하지 않는다.
