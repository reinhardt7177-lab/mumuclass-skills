---
name: mumu-brand
description: 앱·게임에 무무클래스 공통 첫 화면을 붙이는 스킬. 새싹 마크가 나오는 무무클래스 로딩 화면과, 표지 아래의 "made by 불곰코끼리 · 무무클래스 홈페이지 · @mumuclass 인스타" 버튼을 넣는다. "무무 로딩 붙여줘", "무무 표지", "로딩 화면 넣어줘", "메이드 바이 불곰코끼리", "무무클래스 링크랑 인스타 넣어줘" 같은 요청이나, 새 무무 앱의 첫 화면을 만들 때 쓴다.
---

# 무무 공통 첫 화면

두 부품을 넣는다. 라이브러리가 필요 없어 React, 바닐라, Phaser, Next.js 어디에나 붙는다.

- `<mumu-splash>`: 크림색 로딩 화면. 2초쯤 뒤 저절로 넘어가고, 누르면 바로 넘어간다. 모든 앱이 똑같이 쓴다.
- `<mumu-credit>`: 표지 아래 한 줄. 색과 테두리는 앱에 맞춘다.

**표지 그림·제목·화풍·배치는 이 스킬이 정하지 않는다.** 앱마다 달라야 하니 `craft-consult`로 따로 정한다. 다른 앱의 표지를 베끼지 않는다.

## 먼저 확인: 누구의 앱인가

기본값에는 무무클래스 이름·새싹 마크·"made by 불곰코끼리"·홈페이지·인스타가 들어 있다. **무무클래스 앱이 아니면 그대로 넣지 않는다.** 사용자에게 자기 이름·로고·주소를 물어, 앱에 복사된 `mumu/mumu-brand.js`의 문구와 `HOME`·`INSTA`, `mumuclass.webp`를 바꾼 뒤 쓴다.

## 순서

1. 앱의 첫 화면 코드와 이미 있는 로딩·만든이 표시를 먼저 본다. 있으면 겹치지 않게 바꿀지 사용자에게 묻는다.
2. 설치한다. SCRIPT는 이 폴더의 `scripts/install.mjs` 절대 경로다.
   ```text
   node "SCRIPT" "앱 폴더" --wait img/cover.webp --skip-on room
   ```
   - `--wait`: 로딩 동안 미리 받을 표지 그림. 쉼표로 여러 장. 8초가 지나면 기다리지 않는다.
   - `--skip-on`: 이 주소 값(`?` 뒤)이 있으면 로딩을 건너뛴다. `?room=…`처럼 방으로 바로 들어가는 앱에만 쓴다.
   - `#123456`처럼 `#`으로 방에 들어가는 앱은 `--skip-on`이 듣지 않는다. `<mumu-splash>` 바로 뒤에서 직접 뺀다: `<script>if (/^#\d{6}$/.test(location.hash)) document.querySelector('mumu-splash').remove()</script>`
   - `index.html`이 `public/` 안에 있는 앱(Cloudflare Workers 정적 파일 등)은 앱 폴더 대신 `public` 폴더를 준다.
   - 두 번 실행해도 `index.html`은 한 번만 고친다. 부품 파일은 최신으로 덮어쓴다.
3. 표지 아래에 `<mumu-credit></mumu-credit>`을 놓고 앱의 색에 맞춘다.
   ```css
   mumu-credit { font-size: 18px; --mumu-text: #fff; --mumu-ink: #1c1714; --mumu-paper: #fbf1d9; --mumu-hover: #ffe6a0; --mumu-line: 3px; --mumu-radius: 12px; }
   ```
   배경 그림에 글자가 묻히면 `--mumu-plate: rgb(0 0 0 / 0.6)`로 "made by" 뒤에 판을 깔고 `--mumu-indent: 0`을 준다.
   표지에만 둔다. 놀이 중에는 학생이 잘못 누르지 않게 보이지 않아야 한다.
4. 표지의 등장 연출이나 소리를 로딩 뒤에 시작하려면 `window.addEventListener('mumu:done', …, { once: true })`를 쓴다.
5. 실제 화면으로 확인한다: 큰 화면, 1024×768, 휴대폰 가로·세로에서 로딩이 넘어가는지, 버튼이 다른 것과 겹치지 않는지, 두 링크 주소가 맞는지. 그다음 배포는 사용자가 말할 때만 한다.

## 앱 종류별

- **React + TypeScript:** 태그를 그대로 쓰고, 형식 오류가 나면 `src/mumu.d.ts`에 넣는다.
  ```ts
  import type { HTMLAttributes } from 'react'
  declare module 'react' { namespace JSX { interface IntrinsicElements { 'mumu-credit': HTMLAttributes<HTMLElement> } } }
  ```
- **Next.js:** `index.html`이 없으므로 파일만 복사된다. 루트 레이아웃에 `<Script type="module" src="/mumu/mumu-brand.js" />`와 `<mumu-splash>`를 넣고, 로딩은 첫 화면 경로에서만 나오게 한다.
- **화면 전체를 캔버스로 그리는 게임:** `<mumu-credit hidden>`을 캔버스 위에 두고, 표지일 때만 `hidden`을 뺀다.
- **화면을 통째로 확대·축소하는 게임:** `<mumu-credit>`의 `font-size`를 게임 좌표 기준으로 크게 준다. 화면에서 버튼 높이가 44px보다 작아지지 않는지 본다.

## 고칠 때

문구·주소·모양은 `assets/mumu-brand.js` 한 곳에서 고친다. 이미 넣은 앱은 저절로 바뀌지 않으니 설치를 다시 실행하고 배포해야 한다.
마크는 무무클래스 공식 새싹 마크(`assets/mumuclass.webp`)다. 다시 그리거나 색을 바꾸지 않는다.
