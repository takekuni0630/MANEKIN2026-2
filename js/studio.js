// ==========================================================================
//  js/studio.js - MANEKIN AI 試着スタジオ総合エンジン
//  仮想試着マネキン制御、手持ち服のブラウザ完結AI背景透過＆形状自動認識、
//  位置・サイズ微調整、AIコーデ診断、保存ルックブック、MySQL状態同期を担当します。
// ==========================================================================

// ==========================================================================
//  1. 定数・アップロード一時状態・スタジオタブ切り替え制御
// ==========================================================================
// 登録モーダルですぐ試せるサンプル手持ち服（帽子・パンツ・靴等）のプリセット辞書を定義します
const PRESET_CLOSET_PRESETS = {
    // オブジェクトの 'black_cap' プロパティ値を設定します
    'black_cap': {
        // 商品名またはアイテム名称
        name: 'クラシック コットンキャップ',
        // 部位カテゴリ（OUTER / TOPS / BOTTOMS / HAT / SHOES）
        category: 'HAT',
        // カラー名
        color: 'BLACK',
        // 着用シーズン
        season: '通年',
        // 画像ファイルパスまたは DataURL
        image: 'data:image/svg+xml;charset=UTF-8,%3Csvg%20width%3D%22300%22%20height%3D%22200%22%20viewBox%3D%220%200%20300%20200%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22capGrad%22%20x1%3D%220%25%22%20y1%3D%220%25%22%20x2%3D%22100%25%22%20y2%3D%22100%25%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%232a2a2a%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23111111%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Cpath%20d%3D%22M70%20120%20C75%2060%20140%2040%20200%2055%20C215%2060%20230%2080%20235%20115%20C205%20122%20140%20128%2070%20120%20Z%22%20fill%3D%22url(%23capGrad)%22%20stroke%3D%22%23111111%22%20stroke-width%3D%223%22%2F%3E%3Cpath%20d%3D%22M45%20125%20C85%20120%20165%20122%20235%20115%20C260%20118%20275%20125%20268%20138%20C240%20150%20170%20148%2055%20140%20C42%20138%2038%20130%2045%20125%20Z%22%20fill%3D%22%23111111%22%2F%3E%3Ccircle%20cx%3D%22155%22%20cy%3D%2248%22%20r%3D%225%22%20fill%3D%22%23444444%22%2F%3E%3Cpath%20d%3D%22M155%2052%20Q150%2085%20145%20124%22%20stroke%3D%22rgba(255%2C255%2C255%2C0.18)%22%20stroke-width%3D%221.5%22%20fill%3D%22none%22%2F%3E%3Ctext%20x%3D%2250%25%22%20y%3D%22180%22%20text-anchor%3D%22middle%22%20fill%3D%22%23888888%22%20font-size%3D%2212%22%20font-family%3D%22sans-serif%22%20letter-spacing%3D%222%22%20font-weight%3D%22600%22%3ECLASSIC%20CAP%3C%2Ftext%3E%3C%2Fsvg%3E'
    },
    // オブジェクトの 'black_pants' プロパティ値を設定します
    'black_pants': {
        // 商品名またはアイテム名称
        name: '黒ワイドスラックス',
        // 部位カテゴリ（OUTER / TOPS / BOTTOMS / HAT / SHOES）
        category: 'BOTTOMS',
        // カラー名
        color: 'BLACK',
        // 着用シーズン
        season: '通年',
        // 画像ファイルパスまたは DataURL
        image: 'assets/images/men/ストレートレープセミフレアスラックス.png'
    },
    // オブジェクトの 'white_sneakers' プロパティ値を設定します
    'white_sneakers': {
        // 商品名またはアイテム名称
        name: '白レザースニーカー',
        // 部位カテゴリ（OUTER / TOPS / BOTTOMS / HAT / SHOES）
        category: 'SHOES',
        // カラー名
        color: 'WHITE',
        // 着用シーズン
        season: '通年',
        // 画像ファイルパスまたは DataURL
        image: 'data:image/svg+xml;charset=UTF-8,%3Csvg%20width%3D%22300%22%20height%3D%22300%22%20viewBox%3D%220%200%20300%20300%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Crect%20fill%3D%22%23f3f4f6%22%20width%3D%22300%22%20height%3D%22300%22%2F%3E%3Cpath%20d%3D%22M40%20200%20C40%20170%2090%20150%20140%20150%20C170%20150%20200%20130%20230%20140%20C260%20150%20270%20180%20270%20210%20L40%20210%20Z%22%20fill%3D%22%23ffffff%22%20stroke%3D%22%23111111%22%20stroke-width%3D%226%22%20stroke-linejoin%3D%22round%22%2F%3E%3Cpath%20d%3D%22M40%20210%20L270%20210%20L270%20230%20C270%20235%20265%20240%20260%20240%20L50%20240%20C45%20240%2040%20235%2040%20230%20Z%22%20fill%3D%22%23e5e7eb%22%20stroke%3D%22%23111111%22%20stroke-width%3D%226%22%2F%3E%3Cpath%20d%3D%22M150%20150%20L180%20170%20M170%20150%20L200%20170%22%20stroke%3D%22%239ca3af%22%20stroke-width%3D%224%22%20stroke-linecap%3D%22round%22%2F%3E%3Ctext%20x%3D%2250%25%22%20y%3D%22270%22%20text-anchor%3D%22middle%22%20fill%3D%22%236b7280%22%20font-size%3D%2214%22%20font-family%3D%22sans-serif%22%20letter-spacing%3D%221%22%3ESNEAKERS%3C%2Ftext%3E%3C%2Fsvg%3E'
    },
    // オブジェクトの 'grey_hoodie' プロパティ値を設定します
    'grey_hoodie': {
        // 商品名またはアイテム名称
        name: 'ヘビーウェイト グレーパーカー',
        // 部位カテゴリ（OUTER / TOPS / BOTTOMS / HAT / SHOES）
        category: 'TOPS',
        // カラー名
        color: 'GREY',
        // 着用シーズン
        season: '秋冬',
        // 画像ファイルパスまたは DataURL
        image: 'assets/images/men/アーバングレイジップフーディ.png'
    },
    // オブジェクトの 'white_tshirt' プロパティ値を設定します
    'white_tshirt': {
        // 商品名またはアイテム名称
        name: 'スカイオックスフォードシャツ',
        // 部位カテゴリ（OUTER / TOPS / BOTTOMS / HAT / SHOES）
        category: 'TOPS',
        // カラー名
        color: 'BLUE',
        // 着用シーズン
        season: '春夏',
        // 画像ファイルパスまたは DataURL
        image: 'assets/images/men/スカイオックスフォードシャツ.png'
    },
    // オブジェクトの 'denim_jacket' プロパティ値を設定します
    'denim_jacket': {
        // 商品名またはアイテム名称
        name: 'オーバーサイズ デニムジャケット',
        // 部位カテゴリ（OUTER / TOPS / BOTTOMS / HAT / SHOES）
        category: 'OUTER',
        // カラー名
        color: 'BLUE',
        // 着用シーズン
        season: '春秋',
        // 画像ファイルパスまたは DataURL
        image: 'assets/images/men/リラックスダブルブレストテーラードジャケット.png'
    },
    // チャックが少し開いていて首元・胸元からインナーが見えるハーフジップジャケットのプリセットです
    'zipper_jacket': {
        name: 'ハーフジップ ナイロンジャケット (チャック開き)',
        category: 'OUTER',
        color: 'BLACK',
        season: '春秋',
        image: 'data:image/svg+xml;charset=UTF-8,%3Csvg%20width%3D%22400%22%20height%3D%22420%22%20viewBox%3D%220%200%20400%20420%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22jGrad%22%20x1%3D%220%25%22%20y1%3D%220%25%22%20x2%3D%22100%25%22%20y2%3D%22100%25%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%2327272a%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2318181b%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22colGrad%22%20x1%3D%220%25%22%20y1%3D%220%25%22%20x2%3D%220%25%22%20y2%3D%22100%25%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%233f3f46%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2327272a%22%2F%3E%3C%2FlinearGradient%3E%3Cfilter%20id%3D%22shd%22%20x%3D%22-10%25%22%20y%3D%22-10%25%22%20width%3D%22120%25%22%20height%3D%22120%25%22%3E%3CfeDropShadow%20dx%3D%220%22%20dy%3D%224%22%20stdDeviation%3D%224%22%20flood-opacity%3D%220.25%22%2F%3E%3C%2Ffilter%3E%3C%2Fdefs%3E%3Cpath%20d%3D%22M120%2070%20L30%20180%20L65%20205%20L125%20150%20Z%22%20fill%3D%22url(%23jGrad)%22%20stroke%3D%22%2309090b%22%20stroke-width%3D%222%22%2F%3E%3Cpath%20d%3D%22M280%2070%20L370%20180%20L335%20205%20L275%20150%20Z%22%20fill%3D%22url(%23jGrad)%22%20stroke%3D%22%2309090b%22%20stroke-width%3D%222%22%2F%3E%3Cpath%20d%3D%22M120%2070%20C105%20130%2095%20210%2095%20280%20L105%20360%20L295%20360%20L305%20280%20C305%20210%20295%20130%20280%2070%20L235%2060%20L218%2068%20L200%20180%20L182%2068%20L165%2060%20Z%22%20fill%3D%22url(%23jGrad)%22%20stroke%3D%22%2309090b%22%20stroke-width%3D%222.5%22%20filter%3D%22url(%23shd)%22%2F%3E%3Cpolygon%20points%3D%22160%2C58%20185%2C68%20155%2C115%20135%2C70%22%20fill%3D%22url(%23colGrad)%22%20stroke%3D%22%2309090b%22%20stroke-width%3D%222%22%2F%3E%3Cpolygon%20points%3D%22240%2C58%20215%2C68%20245%2C115%20265%2C70%22%20fill%3D%22url(%23colGrad)%22%20stroke%3D%22%2309090b%22%20stroke-width%3D%222%22%2F%3E%3Cline%20x1%3D%22200%22%20y1%3D%22180%22%20x2%3D%22200%22%20y2%3D%22360%22%20stroke%3D%22%23a1a1aa%22%20stroke-width%3D%223%22%20stroke-dasharray%3D%223%2C2%22%2F%3E%3Cline%20x1%3D%22200%22%20y1%3D%22180%22%20x2%3D%22200%22%20y2%3D%22360%22%20stroke%3D%22%2352525b%22%20stroke-width%3D%221%22%2F%3E%3Cpath%20d%3D%22M183%2070%20L199%20180%22%20stroke%3D%22%23a1a1aa%22%20stroke-width%3D%222%22%20stroke-dasharray%3D%222%2C2%22%2F%3E%3Cpath%20d%3D%22M217%2070%20L201%20180%22%20stroke%3D%22%23a1a1aa%22%20stroke-width%3D%222%22%20stroke-dasharray%3D%222%2C2%22%2F%3E%3Crect%20x%3D%22195%22%20y%3D%22175%22%20width%3D%2210%22%20height%3D%2212%22%20rx%3D%222%22%20fill%3D%22%23e4e4e7%22%20stroke%3D%22%233f3f46%22%20stroke-width%3D%221.5%22%2F%3E%3Cpath%20d%3D%22M197%20187%20L197%20205%20L203%20205%20L203%20187%20Z%22%20fill%3D%22%23a1a1aa%22%20stroke%3D%22%233f3f46%22%20stroke-width%3D%221.2%22%2F%3E%3Ccircle%20cx%3D%22200%22%20cy%3D%22201%22%20r%3D%221.5%22%20fill%3D%22%233f3f46%22%2F%3E%3Crect%20x%3D%22105%22%20y%3D%22348%22%20width%3D%22190%22%20height%3D%2215%22%20rx%3D%223%22%20fill%3D%22%2327272a%22%20stroke%3D%22%2309090b%22%20stroke-width%3D%221.5%22%2F%3E%3Cpolygon%20points%3D%2230%2C180%2040%2C172%2070%2C198%2062%2C207%22%20fill%3D%22%2327272a%22%20stroke%3D%22%2309090b%22%20stroke-width%3D%221.5%22%2F%3E%3Cpolygon%20points%3D%22370%2C180%20360%2C172%20330%2C198%20338%2C207%22%20fill%3D%22%2327272a%22%20stroke%3D%22%2309090b%22%20stroke-width%3D%221.5%22%2F%3E%3Cline%20x1%3D%22125%22%20y1%3D%22190%22%20x2%3D%22165%22%20y2%3D%22190%22%20stroke%3D%22%2352525b%22%20stroke-width%3D%222.5%22%2F%3E%3Crect%20x%3D%22125%22%20y%3D%22196%22%20width%3D%2235%22%20height%3D%224%22%20fill%3D%22%233b82f6%22%20rx%3D%221%22%2F%3E%3Ctext%20x%3D%2250%25%22%20y%3D%22395%22%20text-anchor%3D%22middle%22%20fill%3D%22%2371717a%22%20font-size%3D%2211%22%20font-family%3D%22sans-serif%22%20letter-spacing%3D%222%22%20font-weight%3D%22700%22%3EHALF-ZIP%20JACKET%3C%2Ftext%3E%3C%2Fsvg%3E'
    },
    // チャックが全開に開いていてインナーが全体から見えるチェックパディングジャケットです
    'check_puff_jacket': {
        name: 'チェックパディングジャケット (チャック全開)',
        category: 'OUTER',
        color: 'BROWN',
        season: '秋冬',
        image: 'assets/images/men/チェックパディングジャケット_チャック開き.png'
    }
};


// 手持ち服登録モーダルで今選択・透過済みの表示用画像 DataURL を一時保持する変数です
let currentClosetUploadDataUrl = '';
// AI背景透過をかける前の元の画像 DataURL を保持し、「元画像に戻す」に使う変数です
let originalClosetUploadDataUrl = '';
// 現在選択中の画像に背景透過処理が完了しているかを示すフラグです
let isCurrentUploadTransparent = false;


// MANEKIN AIスタジオ上部のメインタブ（ホーム / クローゼット / お気に入り / コーデ作成 / 保存済み / プロフィール）を切り替えます
function switchStudioTab(tabKey) {
    // メディアクエリの画面設計（992px以下）の時だけ、独立したお気に入り画面を開かず、コーデ作成画面内の「お気に入り商品」列へ誘導します
    if (tabKey === 'favorites' && window.innerWidth <= 992) {
        tabKey = 'create';
        setTimeout(() => {
            if (typeof switchMobileStudioView === 'function') {
                // 【関数呼出】switchMobileStudioView()：スマホ表示時の「試着室／手持ち服／ブランド服」3タブを切り替える
                switchMobileStudioView('brand');
            }
        }, 50);
    }

    // アプリ全体状態 AppState.studioActiveTab を最新値（tabKey）に更新します
    AppState.studioActiveTab = tabKey;

    // 配列の中の要素を 1 件ずつ取り出して順番にコールバック処理を実行します
    document.querySelectorAll('.studio-tab-btn').forEach(btn => {
        // 条件に応じて要素の CSS クラスを ON / OFF 切り替えします（btn.classList.toggle('active', btn.getAttr…）
        btn.classList.toggle('active', btn.getAttribute('data-studio-tab') === tabKey);
    });

    // 配列の中の要素を 1 件ずつ取り出して順番にコールバック処理を実行します
    document.querySelectorAll('.studio-pane').forEach(pane => {
        // 要素から CSS クラスを外して強調や表示を戻します（pane.classList.remove('active');）
        pane.classList.remove('active');
    });
    // HTML 要素 #対象ID を取得して変数 targetPane に格納します
    const targetPane = document.getElementById(`studio-pane-${tabKey}`);
    // 条件（targetPane）が成り立つか判定し、該当する場合の処理を実行します
    if (targetPane) {
        // 要素に CSS クラスを付与して見た目・表示状態を変更します（targetPane.classList.add('active');）
        targetPane.classList.add('active');
    }

    // 【関数呼出】renderManekinStudio()：試着スタジオ全体の会員表示・件数バッジ・各タブの描画を最新化する
    renderManekinStudio(tabKey);
}


// スタジオ画面全体のヘッダー会員情報・件数バッジ・各タブの最新描画を統括して更新します
function renderManekinStudio(activeTab = 'create') {
    // HTML 要素 #studio-user-name を取得して変数 userNameElem に格納します
    const userNameElem = document.getElementById('studio-user-name');
    // HTML 要素 #studio-avatar-char を取得して変数 avatarCharElem に格納します
    const avatarCharElem = document.getElementById('studio-avatar-char');
    // 条件（AppState.currentUser）が成り立つか判定し、該当する場合の処理を実行します
    if (AppState.currentUser) {
        // 条件（userNameElem）が成り立つか判定し、該当する場合の処理を実行します
        if (userNameElem) userNameElem.textContent = AppState.currentUser.name || '会員 様';
        // 条件（avatarCharElem）が成り立つか判定し、該当する場合の処理を実行します
        if (avatarCharElem) avatarCharElem.textContent = (AppState.currentUser.name || 'M').charAt(0);
        // 上記の if 条件に当てはまらなかった場合の分岐処理です
    } else {
        // 条件（userNameElem）が成り立つか判定し、該当する場合の処理を実行します
        if (userNameElem) userNameElem.textContent = 'ゲスト 様';
        // 条件（avatarCharElem）が成り立つか判定し、該当する場合の処理を実行します
        if (avatarCharElem) avatarCharElem.textContent = 'G';
    }

    // HTML 要素 #studio-closet-badge を取得して変数 closetBadge に格納します
    const closetBadge = document.getElementById('studio-closet-badge');
    // 条件（closetBadge）が成り立つか判定し、該当する場合の処理を実行します
    if (closetBadge) closetBadge.textContent = AppState.myCloset.length;

    // HTML 要素 #studio-fav-badge を取得して変数 favBadge に格納します
    const favBadge = document.getElementById('studio-fav-badge');
    // 条件（favBadge）が成り立つか判定し、該当する場合の処理を実行します
    if (favBadge) favBadge.textContent = AppState.favorites.length;

    // HTML 要素 #studio-saved-badge を取得して変数 savedBadge に格納します
    const savedBadge = document.getElementById('studio-saved-badge');
    // 条件（savedBadge）が成り立つか判定し、該当する場合の処理を実行します
    if (savedBadge) savedBadge.textContent = AppState.savedOutfits.length;

    // HTML 要素 #mob-closet-cnt を取得して変数 mobClosetCnt に格納します
    const mobClosetCnt = document.getElementById('mob-closet-cnt');
    // 条件（mobClosetCnt）が成り立つか判定し、該当する場合の処理を実行します
    if (mobClosetCnt) mobClosetCnt.textContent = AppState.myCloset.length;

    // HTML 要素 #mob-brand-fav-cnt を取得して変数 mobBrandFavCnt に格納します
    const mobBrandFavCnt = document.getElementById('mob-brand-fav-cnt');
    // 条件（mobBrandFavCnt）が成り立つか判定し、該当する場合の処理を実行します
    if (mobBrandFavCnt) mobBrandFavCnt.textContent = AppState.favorites.length;

    // HTML 要素 #home-stat-closet を取得して変数 homeCloset に格納します
    const homeCloset = document.getElementById('home-stat-closet');
    // 条件（homeCloset）が成り立つか判定し、該当する場合の処理を実行します
    if (homeCloset) homeCloset.innerHTML = `${AppState.myCloset.length} <small>点</small>`;

    // HTML 要素 #home-stat-saved を取得して変数 homeSaved に格納します
    const homeSaved = document.getElementById('home-stat-saved');
    // 条件（homeSaved）が成り立つか判定し、該当する場合の処理を実行します
    if (homeSaved) homeSaved.innerHTML = `${AppState.savedOutfits.length} <small>組</small>`;

    // HTML 要素 #home-stat-fav を取得して変数 homeFav に格納します
    const homeFav = document.getElementById('home-stat-fav');
    // 条件（homeFav）が成り立つか判定し、該当する場合の処理を実行します
    if (homeFav) homeFav.innerHTML = `${AppState.favorites.length} <small>点</small>`;

    // HTML 要素 #prof-display-name を取得して変数 profName に格納します
    const profName = document.getElementById('prof-display-name');
    // HTML 要素 #prof-display-email を取得して変数 profEmail に格納します
    const profEmail = document.getElementById('prof-display-email');
    // 条件（AppState.currentUser）が成り立つか判定し、該当する場合の処理を実行します
    if (AppState.currentUser) {
        // 条件（profName）が成り立つか判定し、該当する場合の処理を実行します
        if (profName) profName.textContent = AppState.currentUser.name || '会員 様';
        // 条件（profEmail）が成り立つか判定し、該当する場合の処理を実行します
        if (profEmail) profEmail.textContent = AppState.currentUser.email || '';
        // 上記の if 条件に当てはまらなかった場合の分岐処理です
    } else {
        // 条件（profName）が成り立つか判定し、該当する場合の処理を実行します
        if (profName) profName.textContent = 'ゲスト 様';
        // 条件（profEmail）が成り立つか判定し、該当する場合の処理を実行します
        if (profEmail) profEmail.textContent = '未ログイン（ログインが必要です）';
    }

    // 【関数呼出】syncGenderToggleUI()：ツールバーのMEN／WOMEN性別ボタンの選択状態を最新に揃える
    syncGenderToggleUI();

    // 値（activeTab)）に応じて処理ケースを分岐する switch 文を開始します
    switch (activeTab) {
        // 値が 'home' だった場合の専用処理ルートです
        case 'home':
            // 本日の気温・季節に連動した TODAY'S AI STYLING を動的更新します
            if (typeof updateTodaySeasonalStyling === 'function') {
                // 【関数呼出】updateTodaySeasonalStyling()：気象庁の気温を取得して本日のAIスタイリング提案バナーを最新化する
                updateTodaySeasonalStyling();
            }
            // 現在の case / ループ処理をここで抜けます
            break;
        // 値が 'closet' だった場合の専用処理ルートです
        case 'closet':
            // 【関数呼出】renderPaneClosetGrid()：スタジオ「マイクローゼット」タブの手持ち服カード一覧を描き直す
            renderPaneClosetGrid();
            // 現在の case / ループ処理をここで抜けます
            break;
        // 値が 'favorites' だった場合の専用処理ルートです
        case 'favorites':
            // 【関数呼出】renderStudioFavoritesGrid()：スタジオ「お気に入り商品」タブの商品カード一覧を描き直す
            renderStudioFavoritesGrid();
            // 現在の case / ループ処理をここで抜けます
            break;
        // 値が 'create' だった場合の専用処理ルートです
        case 'create':
            // 【関数呼出】renderStudioClosetList()：3列試着画面の左カラム「手持ちの服」一覧カードを描き直す
            renderStudioClosetList();
            // 【関数呼出】renderStudioBrandList()：3列試着画面の右カラム「ブランド商品」一覧を描き直す
            renderStudioBrandList();
            // 【関数呼出】renderMannequinStage()：中央のマネキン試着室（5部位の服レイヤー・着用バー・合計金額）を描き直す
            renderMannequinStage();
            // 【関数呼出】updateAIStylingComment()：現在の着用コーデを解析してAIスコアとスタイリングアドバイスを更新する
            updateAIStylingComment();
            // 現在の case / ループ処理をここで抜けます
            break;
        // 値が 'saved' だった場合の専用処理ルートです
        case 'saved':
            // 【関数呼出】renderSavedOutfitsGrid()：「保存したコーデ」タブに保存済みコーデ一覧カードを描き直す
            renderSavedOutfitsGrid();
            // 現在の case / ループ処理をここで抜けます
            break;
        // 値が 'profile' だった場合の専用処理ルートです
        case 'profile':
            // 現在の case / ループ処理をここで抜けます
            break;
    }
}


// ==========================================================================
//  2. ブランド規格サイズ定数・手持ち服棚／ブランド一覧／お気に入りペイン描画
// ==========================================================================
// ブランド販売商品のサイズ調整スライダー(0〜4)に対応するサイズ名配列です
const BRAND_SIZE_LIST = ['XS', 'S', 'M', 'L', 'XL'];
// XS〜XL の各サイズ選択時にマネキン上で服画像を拡大縮小する倍率(%)マップです
const BRAND_SIZE_SCALES = {
    // オブジェクトの 'XS' プロパティ値を設定します
    'XS': 88,
    // オブジェクトの 'S' プロパティ値を設定します
    'S': 94,
    // オブジェクトの 'M' プロパティ値を設定します
    'M': 100,
    // オブジェクトの 'L' プロパティ値を設定します
    'L': 106,
    // オブジェクトの 'XL' プロパティ値を設定します
    'XL': 112
};


// スタジオ「マイクローゼット」タブ内に所有している服カード一覧を描画します
function renderPaneClosetGrid() {
    // HTML 要素 #closet-items-grid を取得して変数 grid に格納します
    const grid = document.getElementById('closet-items-grid');
    // 条件（!grid）が成り立つか判定し、該当する場合の処理を実行します
    if (!grid) return;

    // 定数 filter を宣言し、値（AppState.studioClosetFilter || 'ALL'）をセットします
    const filter = AppState.studioClosetFilter || 'ALL';
    // 定数 items を宣言し、値（(filter === 'ALL')）をセットします
    const items = (filter === 'ALL')
        // 三項演算子・真(True)の場合の選択値（AppState.myCloset）
        ? AppState.myCloset
        // 三項演算子・偽(False)の場合の選択値（AppState.myCloset.filter(item => item.cate…）
        : AppState.myCloset.filter(item => item.category === filter);

    // 対象データが 0 件（空）だった場合の専用メッセージ／空表示ルートを判定します
    if (items.length === 0) {
        // テンプレートリテラルで組み立てた HTML を要素 grid 内に書き込んで画面を更新します
        grid.innerHTML = `
            <div class="closet-empty-card">
                <div class="closet-empty-icon">🧥</div>
                <h3 class="closet-empty-title">まだ手持ちの服が登録されていません</h3>
                <p class="closet-empty-desc">お気に入りの服やよく着る服を登録すると、ブランド商品とのコーディネートを試着できます。</p>
                <button class="btn btn-primary" onclick="openAddClosetModal()">+ 手持ちの服を登録する</button>
            </div>
        `;
        // 条件を満たさないため、以降の処理を行わずここで関数を早期終了します
        return;
    }

    // 配列の各アイテムを順番に加工・HTMLカード化して新しい配列に変換します
    grid.innerHTML = items.map(item => {
        // 定数 isWearing を宣言し、値（isItemWearing(item)）をセットします
        // 【関数呼出】isItemWearing()：指定した服が現在マネキンに着用されているかどうかを判定する
        const isWearing = isItemWearing(item);
        // 定数 colorHex を宣言し、値（getColorHex(item.color)）をセットします
        // 【関数呼出】getColorHex()：色名（BLACK/NAVY等）を画面表示用の16進カラーコード（#111等）に変換する
        const colorHex = getColorHex(item.color);

        // 変数値を埋め込んだテンプレートリテラル文字列（HTMLカードやテキスト）を生成して呼び出し元へ返します
        return `
            <div class="closet-card ${isWearing ? 'is-wearing' : ''}">
                <div class="closet-card-thumb-wrap">
                    <img src="${item.image}" alt="${item.name}" class="closet-card-img" onerror="this.src='assets/images/men/スカイオックスフォードシャツ.png'">
                    <span class="closet-badge-owned">手持ち服</span>
                    ${isWearing ? '<span class="closet-badge-wearing">● 着用中</span>' : ''}
                </div>
                <div class="closet-card-body">
                    <div class="closet-card-meta">
                        <span class="closet-card-cat">${getCategoryNameJP(item.category)}</span>
                        <span class="closet-color-dot" style="background-color: ${colorHex};" title="${item.color}"></span>
                    </div>
                    <h4 class="closet-card-name">${item.name}</h4>
                    <p class="closet-card-season">季節: ${item.season || '通年'}</p>
                    <div class="closet-card-actions">
                        <button class="btn-wear-toggle ${isWearing ? 'is-active' : ''}" onclick="toggleWearItem('${item.id}', true)">
                            ${isWearing ? '試着を外す' : 'マネキンに着せる'}
                        </button>
                        <button class="btn-closet-del" onclick="deleteClosetItem('${item.id}')" title="削除">
                            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                        </button>
                    </div>
                </div>
            </div>
        `;
        // 上で配列ごとに生成した HTML 文字列を 1 つの連続した HTML テキストに連結します
    }).join('');
}


// 3列試着画面の左カラム「1. 手持ちの服」一覧カードを描画します（クリック着用＆ドラッグ対応）
function renderStudioClosetList() {
    // HTML 要素 #studio-closet-list を取得して変数 list に格納します
    const list = document.getElementById('studio-closet-list');
    // 条件（!list）が成り立つか判定し、該当する場合の処理を実行します
    if (!list) return;

    // 定数 filter を宣言し、値（AppState.studioClosetFilter || 'ALL'）をセットします
    const filter = AppState.studioClosetFilter || 'ALL';
    // 定数 items を宣言し、値（(filter === 'ALL')）をセットします
    const items = (filter === 'ALL')
        // 三項演算子・真(True)の場合の選択値（AppState.myCloset）
        ? AppState.myCloset
        // 三項演算子・偽(False)の場合の選択値（AppState.myCloset.filter(item => item.cate…）
        : AppState.myCloset.filter(item => item.category === filter);

    // 対象データが 0 件（空）だった場合の専用メッセージ／空表示ルートを判定します
    if (items.length === 0) {
        // テンプレートリテラルで組み立てた HTML を要素 list 内に書き込んで画面を更新します
        list.innerHTML = `
            <div style="text-align: center; padding: 30px 10px; color: var(--color-gray-medium);">
                <p style="font-size: 0.85rem; margin-bottom: 12px;">該当する手持ち服がありません</p>
                <button class="btn btn-outline-xs" onclick="openAddClosetModal()">+ 手持ち服を登録</button>
            </div>
        `;
        // 条件を満たさないため、以降の処理を行わずここで関数を早期終了します
        return;
    }

    // 配列の各アイテムを順番に加工・HTMLカード化して新しい配列に変換します
    list.innerHTML = items.map(item => {
        // 定数 isWearing を宣言し、値（isItemWearing(item)）をセットします
        // 【関数呼出】isItemWearing()：指定した服が現在マネキンに着用されているかどうかを判定する
        const isWearing = isItemWearing(item);
        // 定数 colorHex を宣言し、値（getColorHex(item.color)）をセットします
        // 【関数呼出】getColorHex()：色名（BLACK/NAVY等）を画面表示用の16進カラーコード（#111等）に変換する
        const colorHex = getColorHex(item.color);
        // 定数 fallback を宣言し、値（getCategoryFallbackImage(item.category…）をセットします
        // 【関数呼出】getCategoryFallbackImage()：画像読み込み失敗時にカテゴリ別の代用画像パスを返す
        const fallback = getCategoryFallbackImage(item.category);

        // 変数値を埋め込んだテンプレートリテラル文字列（HTMLカードやテキスト）を生成して呼び出し元へ返します
        return `
            <div class="studio-item-card ${isWearing ? 'is-active' : ''}" draggable="true" ondragstart="handleCardDragStart(event, '${item.id}', true)" onclick="toggleWearItem('${item.id}', true)" title="${isWearing ? 'クリックして脱がす' : 'クリックまたはドラッグしてマネキンに試着'}">
                <img src="${item.image}" alt="${item.name}" class="studio-item-card-img" onerror="this.onerror=null;this.src='${fallback}';" >
                <div class="studio-item-card-info">
                    <div class="studio-card-cat-row">
                        <span class="studio-card-cat">${getCategoryNameJP(item.category)}</span>
                        <span class="closet-color-dot" style="background-color: ${colorHex}; width: 9px; height: 9px;" title="${item.color}"></span>
                    </div>
                    <div class="studio-card-name" title="${item.name}">${item.name}</div>
                    <div class="studio-card-sub">${item.season || '通年'}</div>
                </div>
                ${isWearing ? '<span class="studio-card-badge-wearing">着用中</span>' : ''}
            </div>
            `;
        // 上で配列ごとに生成した HTML 文字列を 1 つの連続した HTML テキストに連結します
    }).join('');
}


// マイクローゼットタブのカテゴリ絞り込みボタン押下時の再描画処理です
function handlePaneClosetFilter(cat) {
    // アプリ全体状態 AppState.studioClosetFilter を最新値（cat）に更新します
    AppState.studioClosetFilter = cat;
    // 配列の中の要素を 1 件ずつ取り出して順番にコールバック処理を実行します
    document.querySelectorAll('#pane-closet-filter-bar .filter-pill').forEach(btn => {
        // 条件に応じて要素の CSS クラスを ON / OFF 切り替えします（btn.classList.toggle('active', btn.getAttr…）
        btn.classList.toggle('active', btn.getAttribute('data-cat') === cat);
    });
    // 【関数呼出】renderPaneClosetGrid()：スタジオ「マイクローゼット」タブの手持ち服カード一覧を描き直す
    renderPaneClosetGrid();
}


// 3列スタジオ左カラムのカテゴリチップ絞り込み時の再描画処理です
function handleStudioClosetFilter(cat) {
    // アプリ全体状態 AppState.studioClosetFilter を最新値（cat）に更新します
    AppState.studioClosetFilter = cat;
    // 配列の中の要素を 1 件ずつ取り出して順番にコールバック処理を実行します
    document.querySelectorAll('#col-closet-filter .mini-chip').forEach(btn => {
        // 条件に応じて要素の CSS クラスを ON / OFF 切り替えします（btn.classList.toggle('active', btn.getAttr…）
        btn.classList.toggle('active', btn.getAttribute('data-cat') === cat);
    });
    // 【関数呼出】renderStudioClosetList()：3列試着画面の左カラム「手持ちの服」一覧カードを描き直す
    renderStudioClosetList();
}


// 3列試着画面の右カラム「3. ブランド商品」リスト（お気に入りフィルタ・カテゴリ絞込反映）を描画します
function renderStudioBrandList() {
    // HTML 要素 #studio-brand-list を取得して変数 list に格納します
    const list = document.getElementById('studio-brand-list');
    // 条件（!list）が成り立つか判定し、該当する場合の処理を実行します
    if (!list) return;

    // 定数 filter を宣言し、値（AppState.studioBrandFilter || 'ALL'）をセットします
    const filter = AppState.studioBrandFilter || 'ALL';
    // 定数 gender を宣言し、値（AppState.studioGender || 'MEN'）をセットします
    const gender = AppState.studioGender || 'MEN';

    // 定数 favIds を宣言し、値（Array.isArray(AppState.favorites) ? Ap…）をセットします
    const favIds = Array.isArray(AppState.favorites) ? AppState.favorites : [];
    // 全商品マスター SAMPLE_PRODUCTS から条件に合う商品を検索・抽出して allFavProducts に入れます
    const allFavProducts = SAMPLE_PRODUCTS.filter(p => favIds.includes(p.id));

    // HTML 要素 #mob-brand-fav-cnt を取得して変数 mobBrandFavCnt に格納します
    const mobBrandFavCnt = document.getElementById('mob-brand-fav-cnt');
    // 条件（mobBrandFavCnt）が成り立つか判定し、該当する場合の処理を実行します
    if (mobBrandFavCnt) {
        // 文字要素 mobBrandFavCnt の表示テキストを新しい値へ書き換えます（HTML解釈なし・XSS安全）
        mobBrandFavCnt.textContent = allFavProducts.length;
    }

    // お気に入りに設定された商品を性別問わずすべて全件表示します
    let products = [...allFavProducts];
    // 条件（filter !== 'ALL'）が成り立つか判定し、該当する場合の処理を実行します
    if (filter !== 'ALL') {
        // 変数・配列項目 products の値を更新・計算します
        products = products.filter(p => p.category === filter);
    }

    // 対象データが 0 件（空）だった場合の専用メッセージ／空表示ルートを判定します
    if (allFavProducts.length === 0) {
        // テンプレートリテラルで組み立てた HTML を要素 list 内に書き込んで画面を更新します
        list.innerHTML = `
            <div style="text-align: center; padding: 40px 16px; color: var(--color-gray-medium);">
                <div style="font-size: 2rem; margin-bottom: 8px; color: var(--color-accent); opacity: 0.85;">♥</div>
                <p style="font-size: 0.88rem; font-weight: 600; color: var(--color-black); margin-bottom: 6px;">お気に入りの服がありません</p>
                <p style="font-size: 0.78rem; line-height: 1.5; margin-bottom: 14px;">商品一覧でハート（♥）を押してお気に入り登録すると、ここに表示されてマネキンに試着できます。</p>
                <a href="#items" class="btn btn-outline-xs" style="display: inline-block; padding: 6px 16px; font-size: 0.75rem;">商品一覧を見に行く</a>
            </div>
        `;
        // 条件を満たさないため、以降の処理を行わずここで関数を早期終了します
        return;
    }

    // 対象データが 0 件（空）だった場合の専用メッセージ／空表示ルートを判定します
    if (products.length === 0) {
        // テンプレートリテラルで組み立てた HTML を要素 list 内に書き込んで画面を更新します
        list.innerHTML = `
            <div style="text-align: center; padding: 36px 12px; color: var(--color-gray-medium);">
                <p style="font-size: 0.85rem; font-weight: 600; color: var(--color-dark); margin-bottom: 6px;">該当するお気に入りアイテムがありません</p>
                <p style="font-size: 0.75rem; color: var(--color-gray-medium); line-height: 1.4;">上のカテゴリ切り替えで「ALL」を選択するか、商品一覧でお気に入り（♥）を追加してください。</p>
            </div>
        `;
        // 条件を満たさないため、以降の処理を行わずここで関数を早期終了します
        return;
    }

    // 配列の各アイテムを順番に加工・HTMLカード化して新しい配列に変換します
    list.innerHTML = products.map(product => {
        // 定数 isWearing を宣言し、値（isItemWearing(product)）をセットします
        // 【関数呼出】isItemWearing()：指定した服が現在マネキンに着用されているかどうかを判定する
        const isWearing = isItemWearing(product);
        // 定数 fallback を宣言し、値（getCategoryFallbackImage(product.categ…）をセットします
        // 【関数呼出】getCategoryFallbackImage()：画像読み込み失敗時にカテゴリ別の代用画像パスを返す
        const fallback = getCategoryFallbackImage(product.category);
        // お気に入り登録時に決めた商品ごとのサイズと、基準M(100%)に対する倍率を取得します
        const favSize = (typeof getFavoriteProductSize === 'function') ? getFavoriteProductSize(product.id) : 'M';
        const scalePct = BRAND_SIZE_SCALES[favSize] || 100;

        // 変数値を埋め込んだテンプレートリテラル文字列（HTMLカードやテキスト）を生成して呼び出し元へ返します
        return `
            <div class="studio-item-card ${isWearing ? 'is-active' : ''}" draggable="true" ondragstart="handleCardDragStart(event, ${product.id}, false)" onclick="toggleWearItem(${product.id}, false)" title="${isWearing ? 'クリックして脱がす' : 'クリックまたはドラッグしてマネキンに試着'}">
                <img src="${product.image}" alt="${product.name}" class="studio-item-card-img" onerror="this.onerror=null;this.src='${fallback}';">
                <div class="studio-item-card-info">
                    <div class="studio-card-cat-row">
                        <span class="studio-card-cat">${product.category}</span>
                        <button type="button" class="studio-brand-size-pill" onclick="event.stopPropagation(); openFavoriteSizeModal(${product.id}, true)" title="お気に入り登録サイズを変更（試着室に即反映）">${favSize} (${scalePct}%)</button>
                    </div>
                    <div class="studio-card-name" title="${product.name}">${product.name}</div>
                    <div class="studio-card-sub">¥${product.price.toLocaleString()}</div>
                </div>
                ${isWearing ? '<span class="studio-card-badge-wearing">着用中</span>' : ''}
            </div>
        `;
        // 上で配列ごとに生成した HTML 文字列を 1 つの連続した HTML テキストに連結します
    }).join('');
}


// 右カラムブランド商品一覧のカテゴリ絞り込みチップ切替処理です
function handleStudioBrandFilter(cat) {
    // アプリ全体状態 AppState.studioBrandFilter を最新値（cat）に更新します
    AppState.studioBrandFilter = cat;
    // 配列の中の要素を 1 件ずつ取り出して順番にコールバック処理を実行します
    document.querySelectorAll('#col-brand-filter .mini-chip').forEach(btn => {
        // 条件に応じて要素の CSS クラスを ON / OFF 切り替えします（btn.classList.toggle('active', btn.getAttr…）
        btn.classList.toggle('active', btn.getAttribute('data-brand-cat') === cat);
    });
    // 【関数呼出】renderStudioBrandList()：3列試着画面の右カラム「ブランド商品」一覧を描き直す
    renderStudioBrandList();
}


// 右カラムの「お気に入り商品のみ表示」トグルボタン状態を切り替えます
function toggleBrandFavFilter(chk) {
    // アプリ全体状態 AppState.studioBrandFavOnly を最新値（chk.checked）に更新します
    AppState.studioBrandFavOnly = chk.checked;
    // 【関数呼出】renderStudioBrandList()：3列試着画面の右カラム「ブランド商品」一覧を描き直す
    renderStudioBrandList();
}


// スタジオ「お気に入り商品」タブにハート登録済み商品カード一覧を描画します
function renderStudioFavoritesGrid() {
    // HTML 要素 #studio-fav-grid を取得して変数 grid に格納します
    const grid = document.getElementById('studio-fav-grid');
    // 条件（!grid）が成り立つか判定し、該当する場合の処理を実行します
    if (!grid) return;

    // 全商品マスター SAMPLE_PRODUCTS から条件に合う商品を検索・抽出して favProducts に入れます
    const favProducts = SAMPLE_PRODUCTS.filter(p => AppState.favorites.includes(p.id));

    // 対象データが 0 件（空）だった場合の専用メッセージ／空表示ルートを判定します
    if (favProducts.length === 0) {
        // テンプレートリテラルで組み立てた HTML を要素 grid 内に書き込んで画面を更新します
        grid.innerHTML = `
            <div class="closet-empty-card" >
                <div class="closet-empty-icon">♥</div>
                <h3 class="closet-empty-title">お気に入りに登録されたアイテムはありません</h3>
                <p class="closet-empty-desc">商品一覧でお気に入り（ハート）を登録すると、ここに一覧表示されワンクリックでマネキンに着せ替えることができます。</p>
                <a href="#items" class="btn btn-primary">商品コレクションを見る</a>
            </div>
            `;
        // 条件を満たさないため、以降の処理を行わずここで関数を早期終了します
        return;
    }

    // 配列の各アイテムを順番に加工・HTMLカード化して新しい配列に変換します
    grid.innerHTML = favProducts.map(product => {
        // 定数 isWearing を宣言し、値（isItemWearing(product)）をセットします
        // 【関数呼出】isItemWearing()：指定した服が現在マネキンに着用されているかどうかを判定する
        const isWearing = isItemWearing(product);
        // 変数値を埋め込んだテンプレートリテラル文字列（HTMLカードやテキスト）を生成して呼び出し元へ返します
        return `
            <article class="product-card" data - id="${product.id}" >
                <div class="product-img-wrapper" onclick="toggleWearItem(${product.id}, false); switchStudioTab('create');">
                    <img src="${product.image}" alt="${product.name}" class="product-img" onerror="this.src='assets/images/men/スカイオックスフォードシャツ.png'">
                    <span class="badge-new" style="background: var(--color-black);">試着する</span>
                </div>
                <div class="product-info">
                    <span class="product-category">${product.category}</span>
                    <h3 class="product-name" onclick="toggleWearItem(${product.id}, false); switchStudioTab('create');">${product.name}</h3>
                    <p class="product-price">¥${product.price.toLocaleString()}</p>
                    <button class="btn btn-primary btn-block btn-sm mt-2" onclick="toggleWearItem(${product.id}, false); switchStudioTab('create');">
                        ${isWearing ? '試着中 (スタジオを開く)' : 'マネキンに着せて試着する'}
                    </button>
                </div>
            </article>
            `;
        // 上で配列ごとに生成した HTML 文字列を 1 つの連続した HTML テキストに連結します
    }).join('');
}


// ==========================================================================
//  3. マネキン試着・着脱・ドラッグ＆ドロップ・クイックピッカー操作
// ==========================================================================
// 渡されたアイテムが現在マネキンの対応部位スロットに着用されているか真偽値で判定します
function isItemWearing(item) {
    // 定数 outfit を宣言し、値（AppState.currentOutfit）をセットします
    const outfit = AppState.currentOutfit;
    // 条件（!outfit）が成り立つか判定し、該当する場合の処理を実行します
    if (!outfit) return false;
    // 配列要素やインデックスを順番に繰り返すループ処理（for (const slotKey in outfit) {）を開始します
    for (const slotKey in outfit) {
        // 定数 worn を宣言し、値（outfit[slotKey]）をセットします
        const worn = outfit[slotKey];
        // 条件（worn && String(worn.id) === String(item.id)）が成り立つか判定し、該当する場合の処理を実行します
        if (worn && String(worn.id) === String(item.id)) {
            // 処理結果の基準値として true を呼び出し元へ返して関数を終了します
            return true;
        }
    }
    // 処理結果の基準値として false を呼び出し元へ返して関数を終了します
    return false;
}


// アイテムカード押下時に「着ていなければマネキンに着用 / 着用中なら脱ぐ」を切り替え、AI診断＆MySQL同期します
function toggleWearItem(itemId, isOwned) {
    // 再代入可能な変数 targetItem を宣言し、値（null）をセットします
    let targetItem = null;
    // 条件（isOwned）が成り立つか判定し、該当する場合の処理を実行します
    if (isOwned) {
        // 変数・配列項目 targetItem の値を更新・計算します
        targetItem = AppState.myCloset.find(c => String(c.id) === String(itemId));
        // 上記の if 条件に当てはまらなかった場合の分岐処理です
    } else {
        // 変数・配列項目 targetItem の値を更新・計算します
        targetItem = SAMPLE_PRODUCTS.find(p => p.id === parseInt(itemId, 10));
    }

    // 条件（!targetItem）が成り立つか判定し、該当する場合の処理を実行します
    if (!targetItem) return;

    // 定数 slotKey を宣言し、値（getSlotKeyByCategory(targetItem.catego…）をセットします
    // 【関数呼出】getSlotKeyByCategory()：カテゴリ名（TOPS等）をマネキンスロット名（tops等）へ変換する
    const slotKey = getSlotKeyByCategory(targetItem.category);
    // 条件（!slotKey）が成り立つか判定し、該当する場合の処理を実行します
    if (!slotKey) return;

    // 定数 currentWorn を宣言し、値（AppState.currentOutfit[slotKey]）をセットします
    const currentWorn = AppState.currentOutfit[slotKey];
    // 条件（currentWorn && String(currentWorn.id) === String(tar…）が成り立つか判定し、該当する場合の処理を実行します
    if (currentWorn && String(currentWorn.id) === String(targetItem.id)) {
        // 変数・配列項目 AppState.currentOutfit[slotKey] の値を更新・計算します
        AppState.currentOutfit[slotKey] = null;
        // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
        showToastNotification(`「${targetItem.name}」を外しました`);
        // 上記の if 条件に当てはまらなかった場合の分岐処理です
    } else {
        // ブランド商品は「お気に入り登録時に選んだサイズ」をそのまま試着サイズとして採用します（手持ち服は基準M）
        const chosenBrandSize = (!isOwned && typeof getFavoriteProductSize === 'function')
            ? getFavoriteProductSize(targetItem.id)
            : (targetItem.size || 'M');
        const chosenScale = (!isOwned && slotKey !== 'shoes' && slotKey !== 'hat')
            ? (BRAND_SIZE_SCALES[chosenBrandSize] || 100)
            : 100;

        // 変数・配列項目 AppState.currentOutfit[slotKey] の値を更新・計算します
        AppState.currentOutfit[slotKey] = {
            // レコード・商品・コーデを識別する ID プロパティをセットします
            id: targetItem.id,
            // 商品名またはアイテム名称
            name: targetItem.name,
            // 部位カテゴリ（OUTER / TOPS / BOTTOMS / HAT / SHOES）
            category: targetItem.category,
            // カラー名
            color: targetItem.color || (targetItem.colors ? targetItem.colors[0] : 'BLACK'),
            // お気に入り登録時の選択サイズ（手持ち服は基準 'M'）
            size: chosenBrandSize,
            // 単価・価格（円）
            price: targetItem.price || 0,
            // 画像ファイルパスまたは DataURL
            image: targetItem.image,
            // ユーザーの手持ち私物であるかどうかのフラグ
            isOwned: !!isOwned
        };

        // 位置ズレを防いで常に揃った位置・登録サイズ感で表示されるよう、スロットの位置オフセットを自動整列にリセットします
        if (!AppState.fittingOffsets) {
            AppState.fittingOffsets = getDefaultFittingOffsets();
        }
        AppState.fittingOffsets[slotKey] = {
            x: 0,
            y: 0,
            scale: chosenScale,
            brandSize: chosenBrandSize,
            customScale: 100
        };

        const sizeNote = (!isOwned && slotKey !== 'shoes' && slotKey !== 'hat') ? `（${chosenBrandSize}サイズ）` : '';
        // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
        showToastNotification(`「${targetItem.name}」${sizeNote}をマネキンに試着しました`);
        // アプリ全体状態 AppState.activeAdjustSlot を最新値（slotKey）に更新します
        AppState.activeAdjustSlot = slotKey;
    }

    // メモリ上の最新変更をバックエンド API 経由で MySQL へ同期保存します
    // 【関数呼出】syncStudioStateToBackend()：試着や微調整の連続操作を220msまとめてMySQLへ自動保存予約する
    syncStudioStateToBackend({ immediate: true });

    // 【関数呼出】renderMannequinStage()：中央のマネキン試着室（5部位の服レイヤー・着用バー・合計金額）を描き直す
    renderMannequinStage();
    // 【関数呼出】renderStudioClosetList()：3列試着画面の左カラム「手持ちの服」一覧カードを描き直す
    renderStudioClosetList();
    // 【関数呼出】renderStudioBrandList()：3列試着画面の右カラム「ブランド商品」一覧を描き直す
    renderStudioBrandList();
    // 【関数呼出】updateAIStylingComment()：現在の着用コーデを解析してAIスコアとスタイリングアドバイスを更新する
    updateAIStylingComment();
}


// お気に入り登録サイズ（AppState.favoriteSizes）が読み込まれた・変更されたとき、現在マネキンに着用中のブランド服サイズへ即時連動させます
function syncWornBrandSizesFromFavorites() {
    if (!AppState || !AppState.currentOutfit) return;
    const slots = ['outer', 'tops', 'bottoms', 'shoes', 'hat'];
    let changed = false;
    slots.forEach(slotKey => {
        const item = AppState.currentOutfit[slotKey];
        if (!item || item.isOwned) return;
        const favSize = (typeof getFavoriteProductSize === 'function') ? getFavoriteProductSize(item.id) : 'M';
        if (item.size !== favSize) {
            item.size = favSize;
            changed = true;
        }
        if (AppState.fittingOffsets && AppState.fittingOffsets[slotKey]) {
            if (AppState.fittingOffsets[slotKey].brandSize !== favSize) {
                AppState.fittingOffsets[slotKey].brandSize = favSize;
                AppState.fittingOffsets[slotKey].scale = BRAND_SIZE_SCALES[favSize] || 100;
                changed = true;
            }
        }
    });
    if (changed) {
        if (typeof renderMannequinStage === 'function') renderMannequinStage();
        if (typeof syncStudioStateToBackend === 'function') syncStudioStateToBackend({ immediate: false });
    } else if (typeof updateStageBaseSizeIndicator === 'function') {
        updateStageBaseSizeIndicator();
    }
}


// カテゴリ文字列('OUTER'/'TOPS'等)をマネキンスロット名('outer'/'tops'等)へ小文字正規化します
function getSlotKeyByCategory(category) {
    // 値（category)）に応じて処理ケースを分岐する switch 文を開始します
    switch (category) {
        // 値が 'OUTER' 系だった場合、対応値 'outer' を即返却します
        case 'OUTER': return 'outer';
        // 値が 'TOPS' 系だった場合、対応値 'tops' を即返却します
        case 'TOPS': return 'tops';
        // 値が 'BOTTOMS' 系だった場合、対応値 'bottoms' を即返却します
        case 'BOTTOMS': return 'bottoms';
        // 値が 'SHOES' 系だった場合、対応値 'shoes' を即返却します
        case 'SHOES': return 'shoes';
        // 値が 'HAT' 系だった場合、対応値 'hat' を即返却します
        case 'HAT': case 'HATS': case 'CAP': return 'hat';
        // オブジェクトの 'default' プロパティ値を設定します
        default: return 'tops';
    }
}


// 指定した部位スロット('hat'〜'shoes')の服だけをマネキンから脱がせて MySQL 同期します
function unwearSlot(slotKey) {
    // 条件（AppState.currentOutfit[slotKey]）が成り立つか判定し、該当する場合の処理を実行します
    if (AppState.currentOutfit[slotKey]) {
        // 定数 name を宣言し、値（AppState.currentOutfit[slotKey].name）をセットします
        const name = AppState.currentOutfit[slotKey].name;
        // 変数・配列項目 AppState.currentOutfit[slotKey] の値を更新・計算します
        AppState.currentOutfit[slotKey] = null;
        // メモリ上の最新変更をバックエンド API 経由で MySQL へ同期保存します
        // 【関数呼出】syncStudioStateToBackend()：試着や微調整の連続操作を220msまとめてMySQLへ自動保存予約する
        syncStudioStateToBackend({ immediate: true });
        // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
        showToastNotification(`「${name}」を外しました`);

        // 【関数呼出】renderMannequinStage()：中央のマネキン試着室（5部位の服レイヤー・着用バー・合計金額）を描き直す
        renderMannequinStage();
        // 【関数呼出】renderStudioClosetList()：3列試着画面の左カラム「手持ちの服」一覧カードを描き直す
        renderStudioClosetList();
        // 【関数呼出】renderStudioBrandList()：3列試着画面の右カラム「ブランド商品」一覧を描き直す
        renderStudioBrandList();
        // 【関数呼出】updateAIStylingComment()：現在の着用コーデを解析してAIスコアとスタイリングアドバイスを更新する
        updateAIStylingComment();
    }
}


// マネキンの全5部位を一度に空に戻します（UI更新あり）
function resetMannequinOutfit(silent = false) {
    // アプリ全体状態 AppState.currentOutfit を最新値（{）に更新します
    AppState.currentOutfit = {
        // オブジェクトの 'hat' プロパティ値を設定します
        hat: null,
        // オブジェクトの 'outer' プロパティ値を設定します
        outer: null,
        // オブジェクトの 'tops' プロパティ値を設定します
        tops: null,
        // オブジェクトの 'bottoms' プロパティ値を設定します
        bottoms: null,
        // オブジェクトの 'shoes' プロパティ値を設定します
        shoes: null
    };
    // メモリ上の最新変更をバックエンド API 経由で MySQL へ同期保存します
    // 【関数呼出】syncStudioStateToBackend()：試着や微調整の連続操作を220msまとめてMySQLへ自動保存予約する
    syncStudioStateToBackend({ immediate: true });
    // 条件（!silent）が成り立つか判定し、該当する場合の処理を実行します
    if (!silent) {
        // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
        showToastNotification('マネキンの着用服をすべてクリアしました');
    }

    // 【関数呼出】renderMannequinStage()：中央のマネキン試着室（5部位の服レイヤー・着用バー・合計金額）を描き直す
    renderMannequinStage();
    // 【関数呼出】renderStudioClosetList()：3列試着画面の左カラム「手持ちの服」一覧カードを描き直す
    renderStudioClosetList();
    // 【関数呼出】renderStudioBrandList()：3列試着画面の右カラム「ブランド商品」一覧を描き直す
    renderStudioBrandList();
    // 【関数呼出】updateAIStylingComment()：現在の着用コーデを解析してAIスコアとスタイリングアドバイスを更新する
    updateAIStylingComment();
}


// ツールバー「全身クリア」ボタン押下時にマネキンの服をすべてリセットして通知します
function clearMannequin() {
    // 【関数呼出】resetMannequinOutfit()：マネキンの全5部位の服をすべて脱がせて初期状態に戻す
    resetMannequinOutfit(false);
}


// 画像読み込み失敗(onerror)時にカテゴリに応じた代用ブランド画像パスを返します
function getCategoryFallbackImage(category) {
    // 値（category)）に応じて処理ケースを分岐する switch 文を開始します
    switch (category) {
        // 値が 'SHOES' だった場合の専用処理ルートです
        case 'SHOES':
            // 結果（"data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns…）を呼び出し元へ返却します
            return "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20140%2065%22%3E%3Cpath%20d%3D%22M15%2048%20C25%2048%2C%2035%2046%2C%2045%2040%20C55%2032%2C%2065%2022%2C%2085%2020%20C95%2019%2C%20110%2025%2C%20125%2038%20C132%2044%2C%20130%2050%2C%20120%2052%20L15%2052%20Z%22%20fill%3D%22%23ffffff%22%20stroke%3D%22%2394a3b8%22%20stroke-width%3D%222%22%2F%3E%3Cpath%20d%3D%22M10%2052%20L128%2052%20C132%2052%2C%20132%2058%2C%20126%2058%20L10%2058%20C6%2058%2C%206%2052%2C%2010%2052%20Z%22%20fill%3D%22%23e2e8f0%22%20stroke%3D%22%2364748b%22%20stroke-width%3D%221.5%22%2F%3E%3Cpath%20d%3D%22M65%2026%20L80%2032%20M60%2031%20L75%2037%20M55%2036%20L70%2042%22%20stroke%3D%22%2364748b%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%2F%3E%3C%2Fsvg%3E";
        // 値が 'BOTTOMS' だった場合の専用処理ルートです
        case 'BOTTOMS':
            // 結果（'assets/images/men/ストレートレープセミフレアスラックス.png'）を呼び出し元へ返却します
            return 'assets/images/men/ストレートレープセミフレアスラックス.png';
        // 値が 'OUTER' だった場合の専用処理ルートです
        case 'OUTER':
            // 結果（'assets/images/men/オーバードレープダブルトレンチコート.png'）を呼び出し元へ返却します
            return 'assets/images/men/オーバードレープダブルトレンチコート.png';
        // 値が 'HAT': case 'HATS': case 'CAP' だった場合の専用処理ルートです
        case 'HAT': case 'HATS': case 'CAP':
            // 結果（"data:image/svg+xml;charset=UTF-8,%3Csvg%20width…）を呼び出し元へ返却します
            return "data:image/svg+xml;charset=UTF-8,%3Csvg%20width%3D%22300%22%20height%3D%22200%22%20viewBox%3D%220%200%20300%20200%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22capGrad%22%20x1%3D%220%25%22%20y1%3D%220%25%22%20x2%3D%22100%25%22%20y2%3D%22100%25%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%232a2a2a%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23111111%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Cpath%20d%3D%22M70%20120%20C75%2060%20140%2040%20200%2055%20C215%2060%20230%2080%20235%20115%20C205%20122%20140%20128%2070%20120%20Z%22%20fill%3D%22url(%23capGrad)%22%20stroke%3D%22%23111111%22%20stroke-width%3D%223%22%2F%3E%3Cpath%20d%3D%22M45%20125%20C85%20120%20165%20122%20235%20115%20C260%20118%20275%20125%20268%20138%20C240%20150%20170%20148%2055%20140%20C42%20138%2038%20130%2045%20125%20Z%22%20fill%3D%22%23111111%22%2F%3E%3Ccircle%20cx%3D%22155%22%20cy%3D%2248%22%20r%3D%225%22%20fill%3D%22%23444444%22%2F%3E%3Cpath%20d%3D%22M155%2052%20Q150%2085%20145%20124%22%20stroke%3D%22rgba(255%2C255%2C255%2C0.18)%22%20stroke-width%3D%221.5%22%20fill%3D%22none%22%2F%3E%3C%2Fsvg%3E";
        // 値が 'TOPS' だった場合の専用処理ルートです
        case 'TOPS':
        // どの case にも該当しなかった場合の既定（デフォルト）処理です
        default:
            // 結果（'assets/images/men/アーバングレイジップフーディ.png'）を呼び出し元へ返却します
            return 'assets/images/men/アーバングレイジップフーディ.png';
    }
}


// 古いデータに含まれる旧ファイル名画像を現行フォルダの実在画像パスへメモリ補正します
function migrateOldBrokenAssets() {
    // ブラウザ旧ストレージに残っていた manekin* データを完全消去して MySQL 単一運用を保ちます
    if (typeof purgeAllManekinLocalStorage === 'function') {
        // ブラウザ旧ストレージに残っていた manekin* データを完全消去して MySQL 単一運用を保ちます
        // 【関数呼出】purgeAllManekinLocalStorage()：PC版利用時に不要な古いスマホ用localStorageデータを掃除する
        purgeAllManekinLocalStorage();
    }

    // まだログインしていない（またはサーバー発行会員IDでない）状態かを安全チェックします
    if (!AppState.currentUser) {
        // 条件を満たさないため、以降の処理を行わずここで関数を早期終了します
        return;
    }

    // 定数 defaultSneaker を宣言し、値（getCategoryFallbackImage('SHOES')）をセットします
    // 【関数呼出】getCategoryFallbackImage()：画像読み込み失敗時にカテゴリ別の代用画像パスを返す
    const defaultSneaker = getCategoryFallbackImage('SHOES');
    // 条件（Array.isArray(AppState.myCloset)）が成り立つか判定し、該当する場合の処理を実行します
    if (Array.isArray(AppState.myCloset)) {
        // 配列の中の要素を 1 件ずつ取り出して順番にコールバック処理を実行します
        AppState.myCloset.forEach(item => {
            // 条件（!item）が成り立つか判定し、該当する場合の処理を実行します
            if (!item) return;
            // 条件（!item.image || item.image.includes('pants_black.jpg'…）が成り立つか判定し、該当する場合の処理を実行します
            if (!item.image || item.image.includes('pants_black.jpg') || item.image.includes('tapered_black.jpg')) {
                // 変数・配列項目 item.image の値を更新・計算します
                item.image = 'assets/images/men/ストレートレープセミフレアスラックス.png';
                // 前の if が偽で、かつ（item.image.includes('shoes_white.jpg')）を満たす場合の別条件分岐です
            } else if (item.image.includes('shoes_white.jpg')) {
                // 変数・配列項目 item.image の値を更新・計算します
                item.image = defaultSneaker;
                // 前の if が偽で、かつ（item.image.includes('sweat_grey.jpg') || item.image.…）を満たす場合の別条件分岐です
            } else if (item.image.includes('sweat_grey.jpg') || item.image.includes('sweat_white.jpg')) {
                // 変数・配列項目 item.image の値を更新・計算します
                item.image = 'assets/images/men/アーバングレイジップフーディ.png';
                // 前の if が偽で、かつ（item.image.includes('tshirt_white.jpg') || item.imag…）を満たす場合の別条件分岐です
            } else if (item.image.includes('tshirt_white.jpg') || item.image.includes('tshirt_black.jpg')) {
                // 変数・配列項目 item.image の値を更新・計算します
                item.image = 'assets/images/men/スカイオックスフォードシャツ.png';
            }
        });
    }

    // 再代入可能な変数 outfitChanged を宣言し、値（false）をセットします
    let outfitChanged = false;
    // 条件（AppState.currentOutfit）が成り立つか判定し、該当する場合の処理を実行します
    if (AppState.currentOutfit) {
        // 配列要素やインデックスを順番に繰り返すループ処理（for (const slotKey in AppState.currentOutfit) {）を開始します
        for (const slotKey in AppState.currentOutfit) {
            // 条件（slotKey.startsWith("data:image")）が成り立つか判定し、該当する場合の処理を実行します
            if (slotKey.startsWith("data:image")) {
                // オブジェクトから該当キーの着用データ・項目を削除します（delete AppState.currentOutfit[slotKey];）
                delete AppState.currentOutfit[slotKey];
                // 変数・配列項目 outfitChanged の値を更新・計算します
                outfitChanged = true;
            }
        }
        // 配列要素やインデックスを順番に繰り返すループ処理（for (const slot in AppState.currentOutfit) {）を開始します
        for (const slot in AppState.currentOutfit) {
            // 定数 item を宣言し、値（AppState.currentOutfit[slot]）をセットします
            const item = AppState.currentOutfit[slot];
            // 条件（item && item.image）が成り立つか判定し、該当する場合の処理を実行します
            if (item && item.image) {
                // 条件（item.image.includes('pants_black.jpg') || item.image…）が成り立つか判定し、該当する場合の処理を実行します
                if (item.image.includes('pants_black.jpg') || item.image.includes('tapered_black.jpg')) {
                    // 変数・配列項目 item.image の値を更新・計算します
                    item.image = 'assets/images/men/ストレートレープセミフレアスラックス.png';
                    // 変数・配列項目 outfitChanged の値を更新・計算します
                    outfitChanged = true;
                    // 前の if が偽で、かつ（item.image.includes('shoes_white.jpg')）を満たす場合の別条件分岐です
                } else if (item.image.includes('shoes_white.jpg')) {
                    // 変数・配列項目 item.image の値を更新・計算します
                    item.image = defaultSneaker;
                    // 変数・配列項目 outfitChanged の値を更新・計算します
                    outfitChanged = true;
                    // 前の if が偽で、かつ（item.image.includes('sweat_grey.jpg') || item.image.…）を満たす場合の別条件分岐です
                } else if (item.image.includes('sweat_grey.jpg') || item.image.includes('sweat_white.jpg')) {
                    // 変数・配列項目 item.image の値を更新・計算します
                    item.image = 'assets/images/men/アーバングレイジップフーディ.png';
                    // 変数・配列項目 outfitChanged の値を更新・計算します
                    outfitChanged = true;
                    // 前の if が偽で、かつ（item.image.includes('tshirt_white.jpg') || item.imag…）を満たす場合の別条件分岐です
                } else if (item.image.includes('tshirt_white.jpg') || item.image.includes('tshirt_black.jpg')) {
                    // 変数・配列項目 item.image の値を更新・計算します
                    item.image = 'assets/images/men/スカイオックスフォードシャツ.png';
                    // 変数・配列項目 outfitChanged の値を更新・計算します
                    outfitChanged = true;
                }
            }
        }
    }
    // 条件（outfitChanged）が成り立つか判定し、該当する場合の処理を実行します
    if (outfitChanged) {
        // メモリ上の最新変更をバックエンド API 経由で MySQL へ同期保存します
        // 【関数呼出】syncStudioStateToBackend()：試着や微調整の連続操作を220msまとめてMySQLへ自動保存予約する
        syncStudioStateToBackend({ immediate: true });
    }
}


// ==========================================================================
//  画像サイズ正規化（透明余白の自動トリミング・縦横比厳守）＆ アウター前開き自動生成
// ==========================================================================
// 試着室表示用の「余白トリミング済み画像＋解剖学的ランドマーク（肩ライン位置・重心・縦横比）」キャッシュ
const _trimmedStageGarmentCache = new Map();
const _garmentMetricsCache = new Map();

// 画像の透明余白をぴったりトリミングし、元の縦横比を一切変えずに正規化PNGと解剖学的特徴（肩位置・重心）を同時計測します
function analyzeAndNormalizeGarment(srcUrl, maxSide = 680) {
    return new Promise((resolve) => {
        if (!srcUrl) return resolve({ dataUrl: srcUrl, metrics: null });
        const img = new Image();
        if (!srcUrl.startsWith('data:')) {
            img.crossOrigin = 'anonymous';
        }
        img.onload = () => {
            try {
                const nw = img.naturalWidth || img.width;
                const nh = img.naturalHeight || img.height;
                if (!nw || !nh) return resolve({ dataUrl: srcUrl, metrics: null });

                // 1. ピクセル走査して服本体の正確な外接矩形（バウンディングボックス）を取得します
                const scanScale = Math.min(1, 360 / Math.max(nw, nh));
                const sw = Math.max(1, Math.round(nw * scanScale));
                const sh = Math.max(1, Math.round(nh * scanScale));
                const scanCanvas = document.createElement('canvas');
                scanCanvas.width = sw;
                scanCanvas.height = sh;
                const sCtx = scanCanvas.getContext('2d', { willReadFrequently: true });
                sCtx.drawImage(img, 0, 0, sw, sh);

                const px = sCtx.getImageData(0, 0, sw, sh).data;
                let minX = sw, minY = sh, maxX = -1, maxY = -1;
                for (let y = 0; y < sh; y++) {
                    for (let x = 0; x < sw; x++) {
                        if (px[(y * sw + x) * 4 + 3] > 24) {
                            if (x < minX) minX = x;
                            if (x > maxX) maxX = x;
                            if (y < minY) minY = y;
                            if (y > maxY) maxY = y;
                        }
                    }
                }

                // 2. 服本体の「肩ライン位置(shoulderFrac)」と「身頃の水平重心(centerXFrac)」を計測します
                let shoulderFrac = 0.16;
                let centerXFrac = 0.5;
                if (maxX > minX && maxY > minY) {
                    const bW = maxX - minX + 1;
                    const bH = maxY - minY + 1;
                    // 上から走査して横幅が全体の68%以上に達する最初の行を「肩ライン」とみなします（パーカーのフード分を自動吸収！）
                    for (let y = minY; y <= maxY; y++) {
                        let rMin = maxX + 1, rMax = -1;
                        for (let x = minX; x <= maxX; x++) {
                            if (px[(y * sw + x) * 4 + 3] > 24) {
                                if (x < rMin) rMin = x;
                                if (x > rMax) rMax = x;
                            }
                        }
                        if (rMax >= rMin && (rMax - rMin + 1) >= bW * 0.68) {
                            shoulderFrac = Math.max(0.06, Math.min(0.42, (y - minY) / bH));
                            break;
                        }
                    }
                    // 身頃（縦25%〜80%）の水平重心を計算し、袖の左右非対称による中心ズレを自動補正します
                    let cxSum = 0, cxCnt = 0;
                    const cy1 = Math.round(minY + bH * 0.25);
                    const cy2 = Math.round(minY + bH * 0.80);
                    for (let y = cy1; y <= cy2; y++) {
                        for (let x = minX; x <= maxX; x++) {
                            if (px[(y * sw + x) * 4 + 3] > 24) {
                                cxSum += (x - minX) / bW;
                                cxCnt++;
                            }
                        }
                    }
                    if (cxCnt > 20) {
                        centerXFrac = Math.max(0.38, Math.min(0.62, cxSum / cxCnt));
                    }
                }

                // 3. 透明余白を2%だけ残してタイトに切り抜き、元の縦横比（cropW / cropH）を100%保ったPNGを生成します
                let cropX = 0, cropY = 0, cropW = nw, cropH = nh;
                if (maxX > minX && maxY > minY) {
                    const padX = Math.max(2, Math.round((maxX - minX) * 0.015));
                    const padY = Math.max(2, Math.round((maxY - minY) * 0.015));
                    const sMinX = Math.max(0, minX - padX);
                    const sMinY = Math.max(0, minY - padY);
                    const sMaxX = Math.min(sw - 1, maxX + padX);
                    const sMaxY = Math.min(sh - 1, maxY + padY);
                    cropX = Math.max(0, Math.floor(sMinX / scanScale));
                    cropY = Math.max(0, Math.floor(sMinY / scanScale));
                    cropW = Math.min(nw - cropX, Math.ceil((sMaxX - sMinX + 1) / scanScale));
                    cropH = Math.min(nh - cropY, Math.ceil((sMaxY - sMinY + 1) / scanScale));
                }

                const outScale = Math.min(1, maxSide / Math.max(cropW, cropH));
                const outW = Math.max(1, Math.round(cropW * outScale));
                const outH = Math.max(1, Math.round(cropH * outScale));

                const outCanvas = document.createElement('canvas');
                outCanvas.width = outW;
                outCanvas.height = outH;
                const oCtx = outCanvas.getContext('2d');
                oCtx.clearRect(0, 0, outW, outH);
                oCtx.drawImage(img, cropX, cropY, cropW, cropH, 0, 0, outW, outH);

                const dataUrl = outCanvas.toDataURL('image/png');
                const metrics = {
                    w: outW,
                    h: outH,
                    ratioWH: outW / outH,
                    ratioHW: outH / outW,
                    shoulderFrac,
                    centerXFrac
                };
                _garmentMetricsCache.set(srcUrl, metrics);
                _garmentMetricsCache.set(dataUrl, metrics);
                resolve({ dataUrl, metrics });
            } catch (e) {
                resolve({ dataUrl: srcUrl, metrics: null });
            }
        };
        img.onerror = () => resolve({ dataUrl: srcUrl, metrics: null });
        img.src = srcUrl;
    });
}

// 画像の透明余白をぴったりトリミングし、元の縦横比（アスペクト比）を一切変えずに最大辺 maxSide px に正規化した PNG DataURL を返します
async function normalizeGarmentImageDataUrl(srcUrl, maxSide = 680) {
    const res = await analyzeAndNormalizeGarment(srcUrl, maxSide);
    return res.dataUrl || srcUrl;
}

// アウター画像の中央を上から下まで真っ直ぐ一直線に背景透過（前開き加工）した PNG DataURL を自動生成します
function createCenterOpenOuterDataUrl(normalizedDataUrl) {
    return new Promise((resolve) => {
        if (!normalizedDataUrl) return resolve(normalizedDataUrl);
        const img = new Image();
        if (!normalizedDataUrl.startsWith('data:')) {
            img.crossOrigin = 'anonymous';
        }
        img.onload = () => {
            try {
                const w = img.naturalWidth || img.width;
                const h = img.naturalHeight || img.height;
                if (!w || !h) return resolve(normalizedDataUrl);

                const canvas = document.createElement('canvas');
                canvas.width = w;
                canvas.height = h;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, w, h);

                // 真ん中一直線を背景透過（幅はアウター全体幅の約16%＝インナーが自然に見える幅）
                const slitWidth = Math.max(14, Math.round(w * 0.16));
                const slitX = Math.round((w - slitWidth) / 2);

                ctx.save();
                ctx.globalCompositeOperation = 'destination-out';
                ctx.fillStyle = '#000000';
                ctx.fillRect(slitX, 0, slitWidth, h);
                ctx.restore();

                resolve(canvas.toDataURL('image/png'));
            } catch (e) {
                resolve(normalizedDataUrl);
            }
        };
        img.onerror = () => resolve(normalizedDataUrl);
        img.src = normalizedDataUrl;
    });
}

// 試着室に表示する服画像（既存ブランド画像や過去登録画像も含む）の透明余白を非同期トリミング＆ランドマーク計測してキャッシュします
async function getTrimmedStageImageAsync(srcUrl) {
    if (!srcUrl) return srcUrl;
    if (_trimmedStageGarmentCache.has(srcUrl) && _garmentMetricsCache.has(srcUrl)) {
        return _trimmedStageGarmentCache.get(srcUrl);
    }
    const res = await analyzeAndNormalizeGarment(srcUrl, 520);
    const trimmed = (res && res.dataUrl) ? res.dataUrl : srcUrl;
    _trimmedStageGarmentCache.set(srcUrl, trimmed);
    return trimmed;
}

// マネキン試着室（280x480）の解剖学的アンカー基準座標（位置・サイズ微調整なしで全身が完璧に揃います）
const MANNEQUIN_ANCHORS = {
    SHOULDER_Y: 102,   // アウター・トップスの「実際の肩ライン」を揃える高さ（フードは自然に上へ出る）
    TOPS_BODY_H: 136,  // トップスの肩〜裾の統一丈（102px → 238px）
    OUTER_BODY_H: 148, // ショートアウターの肩〜裾の統一丈（102px → 250px：トップスを綺麗に包む）
    COAT_BODY_H: 222,  // ロングコートの肩〜裾の統一丈（102px → 324px：自然な膝丈）
    WAIST_Y: 218,      // ボトムスのウエスト開始位置（トップス裾238pxの内側20pxに自然に接続）
    BOTTOMS_H: 228,    // ボトムスのウエスト〜足首の統一丈（218px → 446px）
    HEAD_BASE_Y: 66,   // 帽子の下端基準位置
    FLOOR_Y: 470       // 靴の底面（マネキン台座）位置
};

// 試着室に服を表示するとき、各服本来の縦横比（naturalWidth / naturalHeight）を絶対に崩さず、
// 「肩ライン」「ウエスト」「重心X」「足元」の解剖学的基準へ自動配置します（位置・サイズ微調整ゼロで綺麗に表示）
function applySmartSlotFit(imgElem, slot) {
    if (!imgElem) return;
    const nw = imgElem.naturalWidth || 0;
    const nh = imgElem.naturalHeight || 0;
    if (!nw || !nh) return;

    const origSrc = imgElem.getAttribute('data-orig-src') || imgElem.src;
    const metrics = _garmentMetricsCache.get(origSrc) || _garmentMetricsCache.get(imgElem.src) || null;
    const ratioWH = nw / nh;
    const ratioHW = nh / nw;
    const shoulderFrac = metrics ? metrics.shoulderFrac : (slot === 'outer' ? 0.20 : 0.16);
    const centerXFrac = metrics ? metrics.centerXFrac : 0.5;

    let targetW = 0;
    let targetH = 0;
    let slotTop = null;
    let autoShiftX = 0;

    if (slot === 'tops') {
        // 肩〜裾のボディ丈を全トップス統一（136px）にするため、フード等の肩上高さを除いた比率で全体高さを逆算します
        const bodyRatio = Math.max(0.55, 1 - shoulderFrac);
        targetH = MANNEQUIN_ANCHORS.TOPS_BODY_H / bodyRatio;
        targetW = targetH * ratioWH;
        if (targetW > 186) {
            targetW = 186;
            targetH = targetW / ratioWH;
        } else if (targetW < 122) {
            targetW = 122;
            targetH = Math.min(220, targetW / ratioWH);
            targetW = targetH * ratioWH;
        }
        // 実測した肩ライン（targetH * shoulderFrac）が正確に ANCHOR_SHOULDER_Y (102px) に一致するよう slot の top を決定！
        slotTop = Math.max(18, Math.round(MANNEQUIN_ANCHORS.SHOULDER_Y - targetH * shoulderFrac));
        autoShiftX = Math.round((0.5 - centerXFrac) * targetW * 0.65);
    } else if (slot === 'outer') {
        const bodyRatio = Math.max(0.55, 1 - shoulderFrac);
        const isLongCoat = (ratioHW > 1.38);
        const desiredBodyH = isLongCoat ? MANNEQUIN_ANCHORS.COAT_BODY_H : MANNEQUIN_ANCHORS.OUTER_BODY_H;
        targetH = desiredBodyH / bodyRatio;
        targetW = targetH * ratioWH;
        if (isLongCoat) {
            if (targetW < 152) {
                targetW = 152;
                targetH = Math.min(305, targetW / ratioWH);
                targetW = targetH * ratioWH;
            }
            if (targetW > 206) {
                targetW = 206;
                targetH = targetW / ratioWH;
            }
        } else {
            if (targetW > 206) {
                targetW = 206;
                targetH = targetW / ratioWH;
            } else if (targetW < 154) {
                targetW = 154;
                targetH = Math.min(235, targetW / ratioWH);
                targetW = targetH * ratioWH;
            }
        }
        // アウターも肩ラインを正確に ANCHOR_SHOULDER_Y (102px) に揃えるので、中のトップスと肩が1mmもズレません！
        slotTop = Math.max(14, Math.round(MANNEQUIN_ANCHORS.SHOULDER_Y - targetH * shoulderFrac));
        autoShiftX = Math.round((0.5 - centerXFrac) * targetW * 0.65);
    } else if (slot === 'bottoms') {
        targetH = MANNEQUIN_ANCHORS.BOTTOMS_H;
        targetW = targetH * ratioWH;
        if (targetW > 168) {
            targetW = 168;
            targetH = targetW / ratioWH;
        } else if (targetW < 96) {
            targetW = 96;
            targetH = Math.min(246, targetW / ratioWH);
            targetW = targetH * ratioWH;
        }
        slotTop = MANNEQUIN_ANCHORS.WAIST_Y;
        autoShiftX = Math.round((0.5 - centerXFrac) * targetW * 0.65);
    } else if (slot === 'hat') {
        targetW = 84;
        targetH = targetW / ratioWH;
        if (targetH > 46) {
            targetH = 46;
            targetW = targetH * ratioWH;
        }
        slotTop = Math.max(6, Math.round(MANNEQUIN_ANCHORS.HEAD_BASE_Y - targetH));
    } else if (slot === 'shoes') {
        targetW = 104;
        targetH = targetW / ratioWH;
        if (targetH > 48) {
            targetH = 48;
            targetW = targetH * ratioWH;
        }
        slotTop = Math.round(MANNEQUIN_ANCHORS.FLOOR_Y - targetH);
    }

    if (targetW > 0 && targetH > 0) {
        imgElem.style.width = `${Math.round(targetW)}px`;
        imgElem.style.height = `${Math.round(targetH)}px`;
        imgElem.style.maxWidth = 'none';
        imgElem.style.maxHeight = 'none';
        imgElem.style.transform = autoShiftX !== 0 ? `translateX(${autoShiftX}px)` : '';

        const slotElem = document.getElementById(`layer-${slot}`);
        if (slotElem && slotTop !== null) {
            slotElem.style.top = `${slotTop}px`;
            slotElem.style.width = `${Math.round(targetW)}px`;
            slotElem.style.height = `${Math.round(targetH)}px`;
            // 拡大縮小の基準点も「実測した肩ライン（tops/outer）」に合わせることで、XS〜XLを変えても肩が絶対に上下ズレしません！
            if (slot === 'tops' || slot === 'outer') {
                slotElem.style.transformOrigin = `50% ${Math.round(shoulderFrac * 100)}%`;
            } else if (slot === 'bottoms') {
                slotElem.style.transformOrigin = '50% 0%';
            } else {
                slotElem.style.transformOrigin = '50% 100%';
            }
        }
    }

    // トップスとアウター両方着用時は、アウターがインナーを左右から自然に覆うように微調整します
    if (slot === 'tops' || slot === 'outer') {
        syncOuterOverTopsHarmony();
    }
}

// アウターとトップスを同時着用しているとき、アウターがトップスの身頃を自然に包み込むよう横幅と帽子位置を調和させます
function syncOuterOverTopsHarmony() {
    const topsImg = document.querySelector('#layer-content-tops img.layer-img');
    const outerImg = document.querySelector('#layer-content-outer img.layer-img');
    const outerSlot = document.getElementById('layer-outer');
    if (topsImg && outerImg && outerSlot) {
        const tW = parseFloat(topsImg.style.width) || 0;
        const oW = parseFloat(outerImg.style.width) || 0;
        const oH = parseFloat(outerImg.style.height) || 0;
        if (tW > 0 && oW > 0 && oH > 0 && oW < tW * 1.05) {
            const boost = Math.min(1.16, (tW * 1.06) / oW);
            const newW = Math.round(oW * boost);
            const newH = Math.round(oH * boost);
            outerImg.style.width = `${newW}px`;
            outerImg.style.height = `${newH}px`;
            outerSlot.style.width = `${newW}px`;
            outerSlot.style.height = `${newH}px`;
        }
    }

    // 帽子を着用している場合、パーカーのフード等とぶつからないよう帽子を自然な頭位置へ自動配置します
    const hatSlot = document.getElementById('layer-hat');
    const hatImg = document.querySelector('#layer-content-hat img.layer-img');
    if (hatSlot && hatImg) {
        const hatH = parseFloat(hatImg.style.height) || 44;
        const topsSlot = document.getElementById('layer-tops');
        const outerSlotEl = document.getElementById('layer-outer');
        const topsTop = (topsSlot && topsSlot.classList.contains('has-item')) ? (parseFloat(topsSlot.style.top) || 74) : 74;
        const outerTop = (outerSlotEl && outerSlotEl.classList.contains('has-item')) ? (parseFloat(outerSlotEl.style.top) || 66) : 74;
        const upperTop = Math.min(topsTop, outerTop);
        const idealHatTop = Math.max(4, Math.min(Math.round(upperTop - hatH + 6), Math.round(MANNEQUIN_ANCHORS.HEAD_BASE_Y - hatH)));
        hatSlot.style.top = `${idealHatTop}px`;
    }
}

// 試着室上部の「基準サイズ表示バー」にマネキン基準（M=100%）と着用中アイテムごとのサイズを分かりやすく表示します
function updateStageBaseSizeIndicator() {
    const activeSizesElem = document.getElementById('stage-active-sizes');
    if (!activeSizesElem) return;

    const outfit = AppState.currentOutfit || {};
    const offsets = AppState.fittingOffsets || {};
    const slots = [
        { key: 'outer', label: 'アウター' },
        { key: 'tops', label: 'トップス' },
        { key: 'bottoms', label: 'ボトムス' },
        { key: 'hat', label: '帽子' },
        { key: 'shoes', label: '靴' }
    ];

    const parts = [];
    slots.forEach(({ key, label }) => {
        const item = outfit[key];
        if (!item) return;
        const isFreeSlot = (key === 'shoes' || key === 'hat');
        if (!item.isOwned && !isFreeSlot) {
            const sz = (typeof getFavoriteProductSize === 'function' && item.id)
                ? getFavoriteProductSize(item.id)
                : (item.size || (offsets[key] && offsets[key].brandSize) || 'M');
            const pct = BRAND_SIZE_SCALES[sz] || 100;
            parts.push(`${label}: ${sz}(${pct}%)`);
        } else if (item.isOwned) {
            const pct = (offsets[key] && offsets[key].customScale !== undefined)
                ? offsets[key].customScale
                : 100;
            parts.push(`${label}: 手持ち(基準M・${pct}%)`);
        } else {
            parts.push(`${label}: FREE(基準M)`);
        }
    });

    activeSizesElem.textContent = parts.length > 0
        ? parts.join(' / ')
        : '未着用（お気に入り登録時のサイズで自動反映）';
}


// 中央「2. 試着室」の5部位画像レイヤー・着用中クイックスロットバー・ブランド品合計価格ボタンを再描画します
function renderMannequinStage() {
    // 定数 outfit を宣言し、値（AppState.currentOutfit || {}）をセットします
    const outfit = AppState.currentOutfit || {};
    // 定数 slots を宣言し、値（['shoes', 'bottoms', 'tops', 'outer', …）をセットします
    const slots = ['shoes', 'bottoms', 'tops', 'outer', 'hat'];

    // 配列の中の要素を 1 件ずつ取り出して順番にコールバック処理を実行します
    slots.forEach(slot => {
        // HTML 要素 #対象ID を取得して変数 slotElem に格納します
        const slotElem = document.getElementById(`layer-${slot}`);
        // HTML 要素 #対象ID を取得して変数 layerContent に格納します
        const layerContent = document.getElementById(`layer-content-${slot}`);
        // 定数 item を宣言し、値（outfit[slot]）をセットします
        const item = outfit[slot];

        // 条件（slotElem）が成り立つか判定し、該当する場合の処理を実行します
        if (slotElem) {
            // 条件に応じて要素の CSS クラスを ON / OFF 切り替えします（slotElem.classList.toggle('has-item', !!(i…）
            slotElem.classList.toggle('has-item', !!(item && item.image));
        }

        // 条件（layerContent）が成り立つか判定し、該当する場合の処理を実行します
        if (layerContent) {
            // 条件（item && item.image）が成り立つか判定し、該当する場合の処理を実行します
            if (item && item.image) {
                // 定数 fallback を宣言し、値（getCategoryFallbackImage(item.category…）をセットします
                // 【関数呼出】getCategoryFallbackImage()：画像読み込み失敗時にカテゴリ別の代用画像パスを返す
                const fallback = getCategoryFallbackImage(item.category);
                // キャッシュ済みの余白トリミング画像があれば即利用し、未キャッシュなら非同期トリミングして差し替えます（縦横比・サイズ感統一）
                const originalSrc = item.image;
                const displaySrc = _trimmedStageGarmentCache.get(originalSrc) || originalSrc;
                layerContent.innerHTML = `<img src="${displaySrc}" alt="${item.name}" class="layer-img" data-orig-src="${originalSrc}" onload="applySmartSlotFit(this, '${slot}')" onerror="this.onerror=null;this.src='${fallback}';">`;
                const renderedImg = layerContent.querySelector('img.layer-img');
                if (renderedImg && renderedImg.complete && renderedImg.naturalWidth > 0) {
                    applySmartSlotFit(renderedImg, slot);
                }
                if (!_trimmedStageGarmentCache.has(originalSrc) || !_garmentMetricsCache.has(originalSrc)) {
                    getTrimmedStageImageAsync(originalSrc).then(trimmedSrc => {
                        const currentImg = layerContent.querySelector('img.layer-img');
                        if (!currentImg || currentImg.getAttribute('data-orig-src') !== originalSrc) return;
                        if (trimmedSrc && trimmedSrc !== currentImg.src) {
                            currentImg.src = trimmedSrc;
                        } else if (currentImg.complete && currentImg.naturalWidth > 0) {
                            applySmartSlotFit(currentImg, slot);
                        }
                    });
                }
                // 上記の if 条件に当てはまらなかった場合の分岐処理です
            } else {
                // 生成・変換した HTML 文字列を要素 layerContent の中身として描画します
                layerContent.innerHTML = '';
            }
        }
    });

    // HTML 要素 #wearing-slots-bar を取得して変数 slotsBar に格納します
    const slotsBar = document.getElementById('wearing-slots-bar');
    // 条件（slotsBar）が成り立つか判定し、該当する場合の処理を実行します
    if (slotsBar) {
        // 定数 chipsHtml を宣言し、値（[]）をセットします
        const chipsHtml = [];
        // 配列要素やインデックスを順番に繰り返すループ処理（for (const slotKey of slots) {）を開始します
        for (const slotKey of slots) {
            // 定数 item を宣言し、値（outfit[slotKey]）をセットします
            const item = outfit[slotKey];
            // 条件（item）が成り立つか判定し、該当する場合の処理を実行します
            if (item) {
                // 定数 badgeLabel を宣言し、値（item.isOwned ? '手持ち' : 'ブランド'）をセットします
                const badgeLabel = item.isOwned ? '手持ち' : 'ブランド';
                // 定数 isFreeSlot を宣言し、値（(slotKey === 'shoes' || slotKey === 'h…）をセットします
                const isFreeSlot = (slotKey === 'shoes' || slotKey === 'hat');
                // 定数 sizeBadge を宣言し、値（(!item.isOwned && item.size && !isFree…）をセットします
                const sizeBadge = (!item.isOwned && item.size && !isFreeSlot) ? ` [${item.size}]` : '';
                // 配列の末尾に新しい要素を追加します（chipsHtml.push(`）
                chipsHtml.push(`
                    <span class="wearing-chip">
                        <span>${getCategoryNameJP(item.category)}: ${item.name}${sizeBadge} (${badgeLabel})</span>
                        <button class="wearing-chip-del" onclick="unwearSlot('${slotKey}')" title="脱がせる">×</button>
                    </span>
                `);
            }
        }
        // 生成・変換した HTML 文字列を要素 slotsBar の中身として描画します
        slotsBar.innerHTML = chipsHtml.join('');
    }

    // 再代入可能な変数 brandCount を宣言し、値（0）をセットします
    let brandCount = 0;
    // 再代入可能な変数 brandPrice を宣言し、値（0）をセットします
    let brandPrice = 0;
    // 配列要素やインデックスを順番に繰り返すループ処理（for (const slotKey of slots) {）を開始します
    for (const slotKey of slots) {
        // 定数 item を宣言し、値（outfit[slotKey]）をセットします
        const item = outfit[slotKey];
        // 条件（item && !item.isOwned）が成り立つか判定し、該当する場合の処理を実行します
        if (item && !item.isOwned) {
            // 変数・配列項目 brandCount の値を更新・計算します
            brandCount++;
            // 変数・配列項目 brandPrice の値を更新・計算します
            brandPrice += (item.price || 0);
        }
    }

    // HTML 要素 #brand-sum-count を取得して変数 countElem に格納します
    const countElem = document.getElementById('brand-sum-count');
    // 条件（countElem）が成り立つか判定し、該当する場合の処理を実行します
    if (countElem) countElem.textContent = `${brandCount}点`;

    // HTML 要素 #brand-sum-price を取得して変数 priceElem に格納します
    const priceElem = document.getElementById('brand-sum-price');
    // 条件（priceElem）が成り立つか判定し、該当する場合の処理を実行します
    if (priceElem) priceElem.textContent = `¥${brandPrice.toLocaleString()}`;

    // HTML 要素 #btn-add-brand-to-cart を取得して変数 cartBtn に格納します
    const cartBtn = document.getElementById('btn-add-brand-to-cart');
    // 条件（cartBtn）が成り立つか判定し、該当する場合の処理を実行します
    if (cartBtn) {
        // 変数・配列項目 cartBtn.disabled の値を更新・計算します
        cartBtn.disabled = (brandCount === 0);
    }

    // 【関数呼出】applyFittingOffsets()：服の上下左右位置・ブランドサイズ・拡大率をCSS transformで即座に反映する
    applyFittingOffsets();

    // HTML 要素 #fitting-adjust-panel を取得して変数 adjustPanel に格納します
    const adjustPanel = document.getElementById('fitting-adjust-panel');
    // 条件（adjustPanel && adjustPanel.style.display !== 'none'）が成り立つか判定し、該当する場合の処理を実行します
    if (adjustPanel && adjustPanel.style.display !== 'none') {
        // 【関数呼出】syncAdjustPanelUI()：選択部位の服に合わせて調整スライダーやサイズ数値を画面へ同期表示する
        syncAdjustPanelUI();
    }
}


// 着用中スロットチップ押下時の処理：着ていれば調整パネル対象切替、未着用ならクイックピッカーを開きます
function handleStageSlotClick(slotKey) {
    // 定数 outfit を宣言し、値（AppState.currentOutfit || {}）をセットします
    const outfit = AppState.currentOutfit || {};
    // 定数 item を宣言し、値（outfit[slotKey]）をセットします
    const item = outfit[slotKey];

    // 条件（item）が成り立つか判定し、該当する場合の処理を実行します
    if (item) {
        // 【関数呼出】unwearSlot()：マネキンの指定部位（帽子・トップス等）の服だけを脱がせて保存する
        unwearSlot(slotKey);
        // 上記の if 条件に当てはまらなかった場合の分岐処理です
    } else {
        // 【関数呼出】openStageQuickPicker()：未着用部位のクリック時にすぐ着せられる服の簡易選択リストを表示する
        openStageQuickPicker(slotKey);
    }
}


// 未着用部位を選んだとき、手持ち服やブランド服からすぐ着せられる簡易選択リストを表示します
function openStageQuickPicker(slotKey) {
    // HTML 要素 #stage-quick-picker を取得して変数 picker に格納します
    const picker = document.getElementById('stage-quick-picker');
    // HTML 要素 #quick-picker-title を取得して変数 title に格納します
    const title = document.getElementById('quick-picker-title');
    // HTML 要素 #quick-picker-body を取得して変数 body に格納します
    const body = document.getElementById('quick-picker-body');
    // 条件（!picker || !body）が成り立つか判定し、該当する場合の処理を実行します
    if (!picker || !body) return;

    // 定数 catNameMap を宣言し、値（{）をセットします
    const catNameMap = {
        // オブジェクトの 'outer' プロパティ値を設定します
        outer: { name: 'アウター', cat: 'OUTER' },
        // オブジェクトの 'tops' プロパティ値を設定します
        tops: { name: 'トップス', cat: 'TOPS' },
        // オブジェクトの 'bottoms' プロパティ値を設定します
        bottoms: { name: 'ボトムス', cat: 'BOTTOMS' },
        // オブジェクトの 'shoes' プロパティ値を設定します
        shoes: { name: '靴', cat: 'SHOES' },
        // オブジェクトの 'hat' プロパティ値を設定します
        hat: { name: '帽子', cat: 'HAT' }
    };
    // 定数 catInfo を宣言し、値（catNameMap[slotKey] || { name: 'アイテム',…）をセットします
    const catInfo = catNameMap[slotKey] || { name: 'アイテム', cat: 'ALL' };
    // 条件（title）が成り立つか判定し、該当する場合の処理を実行します
    if (title) title.textContent = `${catInfo.name} を選択して試着`;

    // 定数 myItems を宣言し、値（AppState.myCloset.filter(c => c.catego…）をセットします
    const myItems = AppState.myCloset.filter(c => c.category === catInfo.cat);
    // 全商品マスター SAMPLE_PRODUCTS から条件に合う商品を検索・抽出して brandItems に入れます
    const brandItems = SAMPLE_PRODUCTS.filter(p => p.category === catInfo.cat && (!p.gender || p.gender === AppState.studioGender));

    // 再代入可能な変数 html を宣言し、値（''）をセットします
    let html = '';
    // 対象データが 0 件（空）だった場合の専用メッセージ／空表示ルートを判定します
    if (myItems.length === 0 && brandItems.length === 0) {
        // 変数・配列項目 html の値を更新・計算します
        html = '<p style="grid-column: 1/-1; text-align: center; color: #94a3b8; font-size: 0.75rem; padding: 12px;">選択できるアイテムがありません</p>';
        // 上記の if 条件に当てはまらなかった場合の分岐処理です
    } else {
        // 配列の中の要素を 1 件ずつ取り出して順番にコールバック処理を実行します
        myItems.forEach(item => {
            // 定数 fb を宣言し、値（getCategoryFallbackImage(item.category…）をセットします
            // 【関数呼出】getCategoryFallbackImage()：画像読み込み失敗時にカテゴリ別の代用画像パスを返す
            const fb = getCategoryFallbackImage(item.category);
            // 変数・配列項目 html の値を更新・計算します
            html += `
            <div class="quick-picker-card" onclick="toggleWearItem('${item.id}', true); closeStageQuickPicker();" title="${item.name}" >
                <img src="${item.image}" alt="${item.name}" onerror="this.onerror=null;this.src='${fb}';">
                    <div class="quick-picker-card-name">${item.name}</div>
                    <span style="font-size: 0.6rem; color: #0284c7; font-weight: 600;">[手持ち]</span>
                </div>
        `;
        });
        // 配列の中の要素を 1 件ずつ取り出して順番にコールバック処理を実行します
        brandItems.forEach(p => {
            // 定数 fb を宣言し、値（getCategoryFallbackImage(p.category)）をセットします
            // 【関数呼出】getCategoryFallbackImage()：画像読み込み失敗時にカテゴリ別の代用画像パスを返す
            const fb = getCategoryFallbackImage(p.category);
            // 変数・配列項目 html の値を更新・計算します
            html += `
            <div class="quick-picker-card" onclick="toggleWearItem(${p.id}, false); closeStageQuickPicker();" title="${p.name}" >
                <img src="${p.image}" alt="${p.name}" onerror="this.onerror=null;this.src='${fb}';">
                    <div class="quick-picker-card-name">${p.name}</div>
                    <span style="font-size: 0.6rem; color: #e11d48; font-weight: 600;">¥${p.price.toLocaleString()}</span>
                </div>
        `;
        });
    }

    // 生成・変換した HTML 文字列を要素 body の中身として描画します
    body.innerHTML = html;
    // JavaScript から直接 CSS インラインスタイルを変更して見た目を更新します（picker.style.display = 'block';）
    picker.style.display = 'block';

    // 【関数呼出】handleStudioClosetFilter()：3列試着画面の左カラム（手持ち服）をカテゴリ絞り込みして再描画する
    handleStudioClosetFilter(catInfo.cat);
    // 【関数呼出】handleStudioBrandFilter()：右カラムのブランド商品一覧をカテゴリ絞り込みして再描画する
    handleStudioBrandFilter(catInfo.cat);
}


// 簡易部位選択ポップアップ要素を DOM から取り除きます
function closeStageQuickPicker() {
    // HTML 要素 #stage-quick-picker を取得して変数 picker に格納します
    const picker = document.getElementById('stage-quick-picker');
    // 条件（picker）が成り立つか判定し、該当する場合の処理を実行します
    if (picker) picker.style.display = 'none';
}


// 左右リストの服カードをドラッグ開始したとき、アイテム識別情報を dataTransfer に格納します
function handleCardDragStart(event, itemId, isOwned) {
    // ドラッグ中のアイテム種類とIDを文字列データとしてブラウザの転送領域へ格納します
    event.dataTransfer.setData('text/plain', JSON.stringify({ itemId, isOwned }));
    // 変数・配列項目 event.dataTransfer.effectAllowed の値を更新・計算します
    event.dataTransfer.effectAllowed = 'copy';
}


// マネキンステージ上にドラッグカーソルが乗ったとき、ドロップ許可スタイルを付けます
function handleStageDragOver(event) {
    // 【関数呼出】preventDefault()：ブラウザ標準のドロップ禁止動作を止めて、服カードのドロップを許可する組み込み関数
    event.preventDefault();
    // 変数・配列項目 event.dataTransfer.dropEffect の値を更新・計算します
    event.dataTransfer.dropEffect = 'copy';
    // HTML 要素 #mannequin-stage-box を取得して変数 box に格納します
    const box = document.getElementById('mannequin-stage-box');
    // 条件（box）が成り立つか判定し、該当する場合の処理を実行します
    if (box) box.classList.add('is-dragover');
}


// ドラッグがマネキンステージ領域から離れたとき、ハイライト枠を消します
function handleStageDragLeave(event) {
    // HTML 要素 #mannequin-stage-box を取得して変数 box に格納します
    const box = document.getElementById('mannequin-stage-box');
    // 条件（box）が成り立つか判定し、該当する場合の処理を実行します
    if (box) box.classList.remove('is-dragover');
}


// マネキンステージへ服カードがドロップされたとき、その服をマネキンへ着せ替えます
function handleStageDrop(event) {
    // 【関数呼出】preventDefault()：ドロップ時にブラウザが画像を別タブで開く等の標準動作を止める組み込み関数
    event.preventDefault();
    // HTML 要素 #mannequin-stage-box を取得して変数 box に格納します
    const box = document.getElementById('mannequin-stage-box');
    // 条件（box）が成り立つか判定し、該当する場合の処理を実行します
    if (box) box.classList.remove('is-dragover');

    // 通信失敗や処理エラーで画面が止まらないよう try ブロックで監視開始します
    try {
        // 定数 data を宣言し、値（JSON.parse(event.dataTransfer.getData(…）をセットします
        const data = JSON.parse(event.dataTransfer.getData('text/plain'));
        // 条件（data && data.itemId !== undefined）が成り立つか判定し、該当する場合の処理を実行します
        if (data && data.itemId !== undefined) {
            // 【関数呼出】toggleWearItem()：服カードクリック時にマネキンへの「着せる／脱がす」を切り替えて保存する
            toggleWearItem(data.itemId, !!data.isOwned);
        }
        // try ブロック内で通信エラーや例外が発生したときに受け止めて安全に処理する catch ブロックです
    } catch (e) {
        // 開発者ツール(F12)のコンソールへデバッグ／エラーログを記録します
        console.error('Drop error:', e);
    }
}


// ==========================================================================
//  4. フィット感・位置(X/Y)・XS〜XLサイズ・自由拡大率のリアルタイム微調整
// ==========================================================================
// 部位別の X/Y オフセット・ブランドサイズ換算スケール・自由拡大率を CSS transform として各服画像に即時適用します
function applyFittingOffsets() {
    // 定数 offsets を宣言し、値（AppState.fittingOffsets || {}）をセットします
    const offsets = AppState.fittingOffsets || {};
    // 定数 slots を宣言し、値（['outer', 'tops', 'bottoms', 'shoes', …）をセットします
    const slots = ['outer', 'tops', 'bottoms', 'shoes', 'hat'];
    // 定数 outfit を宣言し、値（AppState.currentOutfit || {}）をセットします
    const outfit = AppState.currentOutfit || {};

    // 配列の中の要素を 1 件ずつ取り出して順番にコールバック処理を実行します
    slots.forEach(slot => {
        // HTML 要素 #対象ID を取得して変数 layerElem に格納します
        const layerElem = document.getElementById(`layer-${slot}`);
        // 条件（!layerElem）が成り立つか判定し、該当する場合の処理を実行します
        if (!layerElem) return;
        // 定数 off を宣言し、値（offsets[slot] || { x: 0, y: 0, scale: …）をセットします
        const off = offsets[slot] || { x: 0, y: 0, scale: 100, brandSize: 'M' };
        // 定数 item を宣言し、値（outfit[slot]）をセットします
        const item = outfit[slot];

        // 再代入可能な変数 effectiveScale を宣言し、値（100）をセットします
        let effectiveScale = 100;
        // 定数 isFreeScaleSlot を宣言し、値（(slot === 'shoes' || slot === 'hat')）をセットします
        const isFreeScaleSlot = (slot === 'shoes' || slot === 'hat');
        // 条件（!isFreeScaleSlot && item && !item.isOwned）が成り立つか判定し、該当する場合の処理を実行します
        if (!isFreeScaleSlot && item && !item.isOwned) {
            // お気に入り登録時の服ごとのサイズを最優先で反映します（未設定なら基準 M = 100%）
            const favSize = (typeof getFavoriteProductSize === 'function' && item.id)
                ? getFavoriteProductSize(item.id)
                : null;
            const bSize = favSize || item.size || off.brandSize || 'M';
            item.size = bSize;
            // 変数・配列項目 effectiveScale の値を更新・計算します
            effectiveScale = BRAND_SIZE_SCALES[bSize] || 100;
            // 前の if が偽で、かつ（item && (item.isOwned || isFreeScaleSlot)）を満たす場合の別条件分岐です
        } else if (item && (item.isOwned || isFreeScaleSlot)) {
            // 変数・配列項目 effectiveScale の値を更新・計算します
            effectiveScale = (off.customScale !== undefined) ? off.customScale : (off.scale || 100);
            // 上記の if 条件に当てはまらなかった場合の分岐処理です
        } else {
            // 変数・配列項目 effectiveScale の値を更新・計算します
            effectiveScale = (off.customScale !== undefined) ? off.customScale : (off.scale || 100);
        }

        // JavaScript から直接 CSS インラインスタイルを変更して見た目を更新します（layerElem.style.setProperty('--offset-x', …）
        layerElem.style.setProperty('--offset-x', `${off.x || 0}px`);
        // JavaScript から直接 CSS インラインスタイルを変更して見た目を更新します（layerElem.style.setProperty('--offset-y', …）
        layerElem.style.setProperty('--offset-y', `${off.y || 0}px`);
        // JavaScript から直接 CSS インラインスタイルを変更して見た目を更新します（layerElem.style.setProperty('--scale', eff…）
        layerElem.style.setProperty('--scale', effectiveScale / 100);
    });

    // 試着室上部の基準サイズ表示バーも常に最新状態に揃えます
    updateStageBaseSizeIndicator();
}


// ツールバー「位置・サイズ微調整」パネルの表示／非表示を切り替えます
function toggleFittingAdjustPanel() {
    // HTML 要素 #fitting-adjust-panel を取得して変数 panel に格納します
    const panel = document.getElementById('fitting-adjust-panel');
    // HTML 要素 #btn-toggle-adjust-mode を取得して変数 btn に格納します
    const btn = document.getElementById('btn-toggle-adjust-mode');
    // 条件（!panel）が成り立つか判定し、該当する場合の処理を実行します
    if (!panel) return;

    // 定数 isHidden を宣言し、値（panel.style.display === 'none' || pane…）をセットします
    const isHidden = panel.style.display === 'none' || panel.style.display === '';
    // JavaScript から直接 CSS インラインスタイルを変更して見た目を更新します（panel.style.display = isHidden ? 'block' :…）
    panel.style.display = isHidden ? 'block' : 'none';
    // 条件（btn）が成り立つか判定し、該当する場合の処理を実行します
    if (btn) btn.classList.toggle('active', isHidden);

    // 条件（isHidden）が成り立つか判定し、該当する場合の処理を実行します
    if (isHidden) {
        // 【関数呼出】syncAdjustPanelUI()：選択部位の服に合わせて調整スライダーやサイズ数値を画面へ同期表示する
        syncAdjustPanelUI();
    }
}


// 調整パネル内の部位タブ(帽子/アウター/トップス/ボトムス/靴)を切り替えます
function switchAdjustSlot(slotKey) {
    // アプリ全体状態 AppState.activeAdjustSlot を最新値（slotKey）に更新します
    AppState.activeAdjustSlot = slotKey;
    // 配列の中の要素を 1 件ずつ取り出して順番にコールバック処理を実行します
    document.querySelectorAll('#adjust-slot-tabs .adjust-tab-btn').forEach(btn => {
        // 条件に応じて要素の CSS クラスを ON / OFF 切り替えします（btn.classList.toggle('active', btn.getAttr…）
        btn.classList.toggle('active', btn.getAttribute('data-adjust-slot') === slotKey);
    });
    // 【関数呼出】syncAdjustPanelUI()：選択部位の服に合わせて調整スライダーやサイズ数値を画面へ同期表示する
    syncAdjustPanelUI();
}


// 現在選択中の部位が「販売商品(XS〜XL)」か「手持ち服(%自由拡大)」かに合わせて調整スライダーと数値を同期表示します
function syncAdjustPanelUI() {
    // 定数 slotKey を宣言し、値（AppState.activeAdjustSlot || 'outer'）をセットします
    const slotKey = AppState.activeAdjustSlot || 'outer';
    // 配列の中の要素を 1 件ずつ取り出して順番にコールバック処理を実行します
    document.querySelectorAll('#adjust-slot-tabs .adjust-tab-btn').forEach(btn => {
        // 条件に応じて要素の CSS クラスを ON / OFF 切り替えします（btn.classList.toggle('active', btn.getAttr…）
        btn.classList.toggle('active', btn.getAttribute('data-adjust-slot') === slotKey);
    });
    // 定数 offsets を宣言し、値（AppState.fittingOffsets || {}）をセットします
    const offsets = AppState.fittingOffsets || {};
    // 定数 off を宣言し、値（offsets[slotKey] || { x: 0, y: 0, scal…）をセットします
    const off = offsets[slotKey] || { x: 0, y: 0, scale: 100, brandSize: 'M', customScale: 100 };
    // 定数 outfit を宣言し、値（AppState.currentOutfit || {}）をセットします
    const outfit = AppState.currentOutfit || {};
    // 定数 item を宣言し、値（outfit[slotKey]）をセットします
    const item = outfit[slotKey];
    // 定数 isFreeScaleSlot を宣言し、値（(slotKey === 'shoes' || slotKey === 'h…）をセットします
    const isFreeScaleSlot = (slotKey === 'shoes' || slotKey === 'hat');

    // HTML 要素 #slider-adjust-y を取得して変数 sliderY に格納します
    const sliderY = document.getElementById('slider-adjust-y');
    // HTML 要素 #slider-adjust-x を取得して変数 sliderX に格納します
    const sliderX = document.getElementById('slider-adjust-x');
    // HTML 要素 #val-adjust-y を取得して変数 valY に格納します
    const valY = document.getElementById('val-adjust-y');
    // HTML 要素 #val-adjust-x を取得して変数 valX に格納します
    const valX = document.getElementById('val-adjust-x');

    // HTML 要素 #adjust-item-badge を取得して変数 badgeElem に格納します
    const badgeElem = document.getElementById('adjust-item-badge');
    // HTML 要素 #adjust-item-name を取得して変数 nameElem に格納します
    const nameElem = document.getElementById('adjust-item-name');
    // HTML 要素 #adjust-item-type-desc を取得して変数 descElem に格納します
    const descElem = document.getElementById('adjust-item-type-desc');
    // HTML 要素 #adjust-row-scale-brand を取得して変数 rowBrand に格納します
    const rowBrand = document.getElementById('adjust-row-scale-brand');
    // HTML 要素 #adjust-row-scale-free を取得して変数 rowFree に格納します
    const rowFree = document.getElementById('adjust-row-scale-free');
    // HTML 要素 #.adjust-hint を取得して変数 hintElem に格納します
    const hintElem = document.querySelector('.adjust-hint') || document.getElementById('adjust-hint-text');

    // HTML 要素 #slider-adjust-brand-size を取得して変数 sliderBrandSize に格納します
    const sliderBrandSize = document.getElementById('slider-adjust-brand-size');
    // HTML 要素 #val-adjust-brand-size を取得して変数 valBrandSize に格納します
    const valBrandSize = document.getElementById('val-adjust-brand-size');
    // HTML 要素 #btn-brand-size-minus を取得して変数 btnBrandMinus に格納します
    const btnBrandMinus = document.getElementById('btn-brand-size-minus');
    // HTML 要素 #btn-brand-size-plus を取得して変数 btnBrandPlus に格納します
    const btnBrandPlus = document.getElementById('btn-brand-size-plus');

    // HTML 要素 #slider-adjust-scale を取得して変数 sliderScale に格納します
    const sliderScale = document.getElementById('slider-adjust-scale');
    // HTML 要素 #val-adjust-scale を取得して変数 valScale に格納します
    const valScale = document.getElementById('val-adjust-scale');

    // 条件（sliderY）が成り立つか判定し、該当する場合の処理を実行します
    if (sliderY) sliderY.value = off.y || 0;
    // 条件（sliderX）が成り立つか判定し、該当する場合の処理を実行します
    if (sliderX) sliderX.value = off.x || 0;
    // 条件（valY）が成り立つか判定し、該当する場合の処理を実行します
    if (valY) valY.textContent = `${off.y > 0 ? '+' : ''}${off.y || 0}px`;
    // 条件（valX）が成り立つか判定し、該当する場合の処理を実行します
    if (valX) valX.textContent = `${off.x > 0 ? '+' : ''}${off.x || 0}px`;

    // 条件（!item）が成り立つか判定し、該当する場合の処理を実行します
    if (!item) {
        // 条件（badgeElem）が成り立つか判定し、該当する場合の処理を実行します
        if (badgeElem) {
            // 変数・配列項目 badgeElem.className の値を更新・計算します
            badgeElem.className = 'adjust-item-tag empty';
            // 文字要素 badgeElem の表示テキストを新しい値へ書き換えます（HTML解釈なし・XSS安全）
            badgeElem.textContent = '未着用';
        }
        // 条件（nameElem）が成り立つか判定し、該当する場合の処理を実行します
        // 【関数呼出】getCategoryNameJP()：英語のカテゴリ名（TOPS等）を日本語名（トップス等）に変換する
        if (nameElem) nameElem.textContent = `${getCategoryNameJP(slotKey.toUpperCase())}（未着用）`;
        // 条件（descElem）が成り立つか判定し、該当する場合の処理を実行します
        if (descElem) descElem.textContent = isFreeScaleSlot ? '自由サイズ調整（70%〜140%）' : '試着すると調整可能';

        // 条件（sliderY）が成り立つか判定し、該当する場合の処理を実行します
        if (sliderY) sliderY.disabled = true;
        // 条件（sliderX）が成り立つか判定し、該当する場合の処理を実行します
        if (sliderX) sliderX.disabled = true;

        // 条件（isFreeScaleSlot）が成り立つか判定し、該当する場合の処理を実行します
        if (isFreeScaleSlot) {
            // 条件（rowBrand）が成り立つか判定し、該当する場合の処理を実行します
            if (rowBrand) rowBrand.style.display = 'none';
            // 条件（rowFree）が成り立つか判定し、該当する場合の処理を実行します
            if (rowFree) rowFree.style.display = 'flex';
            // 条件（sliderScale）が成り立つか判定し、該当する場合の処理を実行します
            if (sliderScale) {
                // 変数・配列項目 sliderScale.disabled の値を更新・計算します
                sliderScale.disabled = true;
                // 入力フォーム部品 sliderScale の現在の入力値を更新・リセットします
                sliderScale.value = (off.customScale !== undefined) ? off.customScale : (off.scale || 100);
            }
            // 条件（valScale）が成り立つか判定し、該当する場合の処理を実行します
            if (valScale) valScale.textContent = `${(off.customScale !== undefined) ? off.customScale : (off.scale || 100)}%`;
            // 条件（hintElem）が成り立つか判定し、該当する場合の処理を実行します
            if (hintElem) hintElem.textContent = `💡 ${slotKey === 'hat' ? '帽子' : '靴'}をクローゼットから着用すると、マネキンに合わせてサイズ（70%〜140%）や位置を自由に微調整できます`;
            // 上記の if 条件に当てはまらなかった場合の分岐処理です
        } else {
            // 条件（rowBrand）が成り立つか判定し、該当する場合の処理を実行します
            if (rowBrand) rowBrand.style.display = 'flex';
            // 条件（rowFree）が成り立つか判定し、該当する場合の処理を実行します
            if (rowFree) rowFree.style.display = 'none';
            // 条件（sliderBrandSize）が成り立つか判定し、該当する場合の処理を実行します
            if (sliderBrandSize) sliderBrandSize.disabled = true;
            // 条件（btnBrandMinus）が成り立つか判定し、該当する場合の処理を実行します
            if (btnBrandMinus) btnBrandMinus.disabled = true;
            // 条件（btnBrandPlus）が成り立つか判定し、該当する場合の処理を実行します
            if (btnBrandPlus) btnBrandPlus.disabled = true;
            // 条件（hintElem）が成り立つか判定し、該当する場合の処理を実行します
            if (hintElem) hintElem.textContent = '💡 クローゼットまたは商品一覧から服を選んでマネキンに試着してください';
        }
        // 条件を満たさないため、以降の処理を行わずここで関数を早期終了します
        return;
    }

    // 条件（sliderY）が成り立つか判定し、該当する場合の処理を実行します
    if (sliderY) sliderY.disabled = false;
    // 条件（sliderX）が成り立つか判定し、該当する場合の処理を実行します
    if (sliderX) sliderX.disabled = false;
    // 条件（sliderBrandSize）が成り立つか判定し、該当する場合の処理を実行します
    if (sliderBrandSize) sliderBrandSize.disabled = false;
    // 条件（sliderScale）が成り立つか判定し、該当する場合の処理を実行します
    if (sliderScale) sliderScale.disabled = false;

    // 条件（isFreeScaleSlot）が成り立つか判定し、該当する場合の処理を実行します
    if (isFreeScaleSlot) {
        // 条件（badgeElem）が成り立つか判定し、該当する場合の処理を実行します
        if (badgeElem) {
            // 変数・配列項目 badgeElem.className の値を更新・計算します
            badgeElem.className = 'adjust-item-tag closet';
            // 文字要素 badgeElem の表示テキストを新しい値へ書き換えます（HTML解釈なし・XSS安全）
            badgeElem.textContent = slotKey === 'hat' ? '🧢 帽子' : '👟 靴';
        }
        // 条件（nameElem）が成り立つか判定し、該当する場合の処理を実行します
        if (nameElem) nameElem.textContent = item.name;
        // 条件（descElem）が成り立つか判定し、該当する場合の処理を実行します
        if (descElem) descElem.textContent = '自由サイズ調整（70%〜140%）';

        // 条件（rowBrand）が成り立つか判定し、該当する場合の処理を実行します
        if (rowBrand) rowBrand.style.display = 'none';
        // 条件（rowFree）が成り立つか判定し、該当する場合の処理を実行します
        if (rowFree) rowFree.style.display = 'flex';

        // 定数 currentScale を宣言し、値（(off.customScale !== undefined) ? off.…）をセットします
        const currentScale = (off.customScale !== undefined) ? off.customScale : (off.scale || 100);
        // 条件（sliderScale）が成り立つか判定し、該当する場合の処理を実行します
        if (sliderScale) sliderScale.value = currentScale;
        // 条件（valScale）が成り立つか判定し、該当する場合の処理を実行します
        if (valScale) valScale.textContent = `${currentScale}%`;

        // 条件（hintElem）が成り立つか判定し、該当する場合の処理を実行します
        if (hintElem) hintElem.textContent = `💡 ${slotKey === 'hat' ? '帽子' : '靴'}はスライダーで大きさを70%〜140%まで自由に拡大・縮小できます（自動保存）`;

        // 前の if が偽で、かつ（!item.isOwned）を満たす場合の別条件分岐です
    } else if (!item.isOwned) {
        // 条件（badgeElem）が成り立つか判定し、該当する場合の処理を実行します
        if (badgeElem) {
            // 変数・配列項目 badgeElem.className の値を更新・計算します
            badgeElem.className = 'adjust-item-tag brand';
            // 文字要素 badgeElem の表示テキストを新しい値へ書き換えます（HTML解釈なし・XSS安全）
            badgeElem.textContent = '🏷️ 販売商品';
        }
        // 条件（nameElem）が成り立つか判定し、該当する場合の処理を実行します
        if (nameElem) nameElem.textContent = item.name;
        // 条件（descElem）が成り立つか判定し、該当する場合の処理を実行します
        if (descElem) descElem.textContent = '規格サイズ（XS〜XL）';

        // 条件（rowBrand）が成り立つか判定し、該当する場合の処理を実行します
        if (rowBrand) rowBrand.style.display = 'flex';
        // 条件（rowFree）が成り立つか判定し、該当する場合の処理を実行します
        if (rowFree) rowFree.style.display = 'none';

        // 定数 currentSize を宣言し、値（off.brandSize || item.size || 'M'）をセットします
        const currentSize = off.brandSize || item.size || 'M';
        // 定数 sizeIdx を宣言し、値（BRAND_SIZE_LIST.indexOf(currentSize)）をセットします
        const sizeIdx = BRAND_SIZE_LIST.indexOf(currentSize);
        // 定数 validIdx を宣言し、値（(sizeIdx >= 0) ? sizeIdx : 2）をセットします
        const validIdx = (sizeIdx >= 0) ? sizeIdx : 2;

        // 条件（sliderBrandSize）が成り立つか判定し、該当する場合の処理を実行します
        if (sliderBrandSize) sliderBrandSize.value = validIdx;
        // 条件（valBrandSize）が成り立つか判定し、該当する場合の処理を実行します
        if (valBrandSize) valBrandSize.textContent = BRAND_SIZE_LIST[validIdx];

        // 配列の中の要素を 1 件ずつ取り出して順番にコールバック処理を実行します
        document.querySelectorAll('#brand-size-ticks .brand-size-tick').forEach(tick => {
            // 定数 tIdx を宣言し、値（parseInt(tick.getAttribute('data-size-…）をセットします
            const tIdx = parseInt(tick.getAttribute('data-size-idx'), 10);
            // 条件に応じて要素の CSS クラスを ON / OFF 切り替えします（tick.classList.toggle('active', tIdx === v…）
            tick.classList.toggle('active', tIdx === validIdx);
        });

        // 条件（btnBrandMinus）が成り立つか判定し、該当する場合の処理を実行します
        if (btnBrandMinus) btnBrandMinus.disabled = (validIdx <= 0);
        // 条件（btnBrandPlus）が成り立つか判定し、該当する場合の処理を実行します
        if (btnBrandPlus) btnBrandPlus.disabled = (validIdx >= BRAND_SIZE_LIST.length - 1);

        // 条件（hintElem）が成り立つか判定し、該当する場合の処理を実行します
        if (hintElem) hintElem.textContent = '💡 販売商品はXS〜XLのサイズ規格でマネキン上の表示サイズが変わります（自動保存）';

        // 上記の if 条件に当てはまらなかった場合の分岐処理です
    } else {
        // 条件（badgeElem）が成り立つか判定し、該当する場合の処理を実行します
        if (badgeElem) {
            // 変数・配列項目 badgeElem.className の値を更新・計算します
            badgeElem.className = 'adjust-item-tag closet';
            // 文字要素 badgeElem の表示テキストを新しい値へ書き換えます（HTML解釈なし・XSS安全）
            badgeElem.textContent = '👕 マイクローゼット';
        }
        // 条件（nameElem）が成り立つか判定し、該当する場合の処理を実行します
        if (nameElem) nameElem.textContent = item.name;
        // 条件（descElem）が成り立つか判定し、該当する場合の処理を実行します
        if (descElem) descElem.textContent = '自由サイズ調整（見た目補正）';

        // 条件（rowBrand）が成り立つか判定し、該当する場合の処理を実行します
        if (rowBrand) rowBrand.style.display = 'none';
        // 条件（rowFree）が成り立つか判定し、該当する場合の処理を実行します
        if (rowFree) rowFree.style.display = 'flex';

        // 定数 currentScale を宣言し、値（(off.customScale !== undefined) ? off.…）をセットします
        const currentScale = (off.customScale !== undefined) ? off.customScale : (off.scale || 100);
        // 条件（sliderScale）が成り立つか判定し、該当する場合の処理を実行します
        if (sliderScale) sliderScale.value = currentScale;
        // 条件（valScale）が成り立つか判定し、該当する場合の処理を実行します
        if (valScale) valScale.textContent = `${currentScale}%`;

        // 条件（hintElem）が成り立つか判定し、該当する場合の処理を実行します
        if (hintElem) hintElem.textContent = '💡 手持ちの服はブランドによって実寸が異なるため、見た目の大きさを自由に調整できます（自動保存）';
    }
}


// ブランド商品の規格サイズスライダー(0〜4)またはタグ押下時に XS〜XL サイズ設定を更新し、MySQL保存します
function handleBrandSizeInput(val) {
    // 定数 slotKey を宣言し、値（AppState.activeAdjustSlot || 'outer'）をセットします
    const slotKey = AppState.activeAdjustSlot || 'outer';
    // 条件（slotKey === 'shoes' || slotKey === 'hat'）が成り立つか判定し、該当する場合の処理を実行します
    if (slotKey === 'shoes' || slotKey === 'hat') return;

    // 条件（!AppState.fittingOffsets[slotKey]）が成り立つか判定し、該当する場合の処理を実行します
    if (!AppState.fittingOffsets[slotKey]) {
        // 変数・配列項目 AppState.fittingOffsets[slotKey] の値を更新・計算します
        AppState.fittingOffsets[slotKey] = { x: 0, y: 0, scale: 100, brandSize: 'M', customScale: 100 };
    }

    // 定数 idx を宣言し、値（parseInt(val, 10)）をセットします
    const idx = parseInt(val, 10);
    // 定数 clampedIdx を宣言し、値（Math.max(0, Math.min(BRAND_SIZE_LIST.l…）をセットします
    const clampedIdx = Math.max(0, Math.min(BRAND_SIZE_LIST.length - 1, idx));
    // 定数 sizeName を宣言し、値（BRAND_SIZE_LIST[clampedIdx]）をセットします
    const sizeName = BRAND_SIZE_LIST[clampedIdx];
    // 定数 targetScale を宣言し、値（BRAND_SIZE_SCALES[sizeName] || 100）をセットします
    const targetScale = BRAND_SIZE_SCALES[sizeName] || 100;

    // 変数・配列項目 AppState.fittingOffsets[slotKey]… の値を更新・計算します
    AppState.fittingOffsets[slotKey].brandSize = sizeName;
    // 変数・配列項目 AppState.fittingOffsets[slotKey]… の値を更新・計算します
    AppState.fittingOffsets[slotKey].scale = targetScale;

    // 条件（AppState.currentOutfit && AppState.currentOutfit[slo…）が成り立つか判定し、該当する場合の処理を実行します
    if (AppState.currentOutfit && AppState.currentOutfit[slotKey]) {
        // 変数・配列項目 AppState.currentOutfit[slotKey].… の値を更新・計算します
        AppState.currentOutfit[slotKey].size = sizeName;
        // ブランド商品の場合はお気に入り登録サイズマップにも連動反映します
        const worn = AppState.currentOutfit[slotKey];
        if (!worn.isOwned && worn.id && AppState.favoriteSizes) {
            AppState.favoriteSizes[String(worn.id)] = sizeName;
        }
    }

    // HTML 要素 #slider-adjust-brand-size を取得して変数 slider に格納します
    const slider = document.getElementById('slider-adjust-brand-size');
    // 条件（slider）が成り立つか判定し、該当する場合の処理を実行します
    if (slider) slider.value = clampedIdx;

    // HTML 要素 #val-adjust-brand-size を取得して変数 valElem に格納します
    const valElem = document.getElementById('val-adjust-brand-size');
    // 条件（valElem）が成り立つか判定し、該当する場合の処理を実行します
    if (valElem) valElem.textContent = sizeName;

    // 配列の中の要素を 1 件ずつ取り出して順番にコールバック処理を実行します
    document.querySelectorAll('#brand-size-ticks .brand-size-tick').forEach(tick => {
        // 定数 tIdx を宣言し、値（parseInt(tick.getAttribute('data-size-…）をセットします
        const tIdx = parseInt(tick.getAttribute('data-size-idx'), 10);
        // 条件に応じて要素の CSS クラスを ON / OFF 切り替えします（tick.classList.toggle('active', tIdx === c…）
        tick.classList.toggle('active', tIdx === clampedIdx);
    });

    // HTML 要素 #btn-brand-size-minus を取得して変数 btnMinus に格納します
    const btnMinus = document.getElementById('btn-brand-size-minus');
    // HTML 要素 #btn-brand-size-plus を取得して変数 btnPlus に格納します
    const btnPlus = document.getElementById('btn-brand-size-plus');
    // 条件（btnMinus）が成り立つか判定し、該当する場合の処理を実行します
    if (btnMinus) btnMinus.disabled = (clampedIdx <= 0);
    // 条件（btnPlus）が成り立つか判定し、該当する場合の処理を実行します
    if (btnPlus) btnPlus.disabled = (clampedIdx >= BRAND_SIZE_LIST.length - 1);

    // 【関数呼出】applyFittingOffsets()：服の上下左右位置・ブランドサイズ・拡大率をCSS transformで即座に反映する
    applyFittingOffsets();

    // メモリ上の最新変更をバックエンド API 経由で MySQL へ同期保存します
    // 【関数呼出】syncStudioStateToBackend()：試着や微調整の連続操作を220msまとめてMySQLへ自動保存予約する
    syncStudioStateToBackend({ immediate: false });
}


// ブランドサイズの「＋／－」ボタンで 1 段階サイズを上下させます
function stepBrandSize(delta) {
    // 定数 slotKey を宣言し、値（AppState.activeAdjustSlot || 'outer'）をセットします
    const slotKey = AppState.activeAdjustSlot || 'outer';
    // 条件（slotKey === 'shoes' || slotKey === 'hat'）が成り立つか判定し、該当する場合の処理を実行します
    if (slotKey === 'shoes' || slotKey === 'hat') return;

    // 定数 off を宣言し、値（(AppState.fittingOffsets && AppState.f…）をセットします
    const off = (AppState.fittingOffsets && AppState.fittingOffsets[slotKey]) || {};
    // 定数 outfit を宣言し、値（AppState.currentOutfit || {}）をセットします
    const outfit = AppState.currentOutfit || {};
    // 定数 item を宣言し、値（outfit[slotKey]）をセットします
    const item = outfit[slotKey];
    // 定数 currentSize を宣言し、値（off.brandSize || (item && item.size) |…）をセットします
    const currentSize = off.brandSize || (item && item.size) || 'M';
    // 定数 currentIdx を宣言し、値（BRAND_SIZE_LIST.indexOf(currentSize)）をセットします
    const currentIdx = BRAND_SIZE_LIST.indexOf(currentSize);
    // 定数 baseIdx を宣言し、値（(currentIdx >= 0) ? currentIdx : 2）をセットします
    const baseIdx = (currentIdx >= 0) ? currentIdx : 2;
    // 【関数呼出】handleBrandSizeInput()：ブランド商品のサイズ（XS〜XL）変更をマネキン表示とDBへ反映する
    handleBrandSizeInput(baseIdx + delta);
}


// 上下Y・左右X・自由拡大率%スライダーが動いたとき、即座にマネキン表示へ反映して MySQL 自動保存を予約します
function handleAdjustInput(prop, val) {
    // 定数 slotKey を宣言し、値（AppState.activeAdjustSlot || 'outer'）をセットします
    const slotKey = AppState.activeAdjustSlot || 'outer';

    // 条件（!AppState.fittingOffsets[slotKey]）が成り立つか判定し、該当する場合の処理を実行します
    if (!AppState.fittingOffsets[slotKey]) {
        // 変数・配列項目 AppState.fittingOffsets[slotKey] の値を更新・計算します
        AppState.fittingOffsets[slotKey] = { x: 0, y: 0, scale: 100, brandSize: 'M', customScale: 100 };
    }

    // 定数 numVal を宣言し、値（parseInt(val, 10)）をセットします
    const numVal = parseInt(val, 10);
    // 変数・配列項目 AppState.fittingOffsets[slotKey]… の値を更新・計算します
    AppState.fittingOffsets[slotKey][prop] = numVal;
    // 条件（prop === 'scale'）が成り立つか判定し、該当する場合の処理を実行します
    if (prop === 'scale') {
        // 変数・配列項目 AppState.fittingOffsets[slotKey]… の値を更新・計算します
        AppState.fittingOffsets[slotKey].customScale = numVal;
    }

    // 条件（prop === 'y'）が成り立つか判定し、該当する場合の処理を実行します
    if (prop === 'y') {
        // HTML 要素 #val-adjust-y を取得して変数 valElem に格納します
        const valElem = document.getElementById('val-adjust-y');
        // 条件（valElem）が成り立つか判定し、該当する場合の処理を実行します
        if (valElem) valElem.textContent = `${numVal > 0 ? '+' : ''}${numVal}px`;
        // 前の if が偽で、かつ（prop === 'x'）を満たす場合の別条件分岐です
    } else if (prop === 'x') {
        // HTML 要素 #val-adjust-x を取得して変数 valElem に格納します
        const valElem = document.getElementById('val-adjust-x');
        // 条件（valElem）が成り立つか判定し、該当する場合の処理を実行します
        if (valElem) valElem.textContent = `${numVal > 0 ? '+' : ''}${numVal}px`;
        // 前の if が偽で、かつ（prop === 'scale'）を満たす場合の別条件分岐です
    } else if (prop === 'scale') {
        // HTML 要素 #val-adjust-scale を取得して変数 valElem に格納します
        const valElem = document.getElementById('val-adjust-scale');
        // 条件（valElem）が成り立つか判定し、該当する場合の処理を実行します
        if (valElem) valElem.textContent = `${numVal}%`;
    }

    // 【関数呼出】applyFittingOffsets()：服の上下左右位置・ブランドサイズ・拡大率をCSS transformで即座に反映する
    applyFittingOffsets();

    // メモリ上の最新変更をバックエンド API 経由で MySQL へ同期保存します
    // 【関数呼出】syncStudioStateToBackend()：試着や微調整の連続操作を220msまとめてMySQLへ自動保存予約する
    syncStudioStateToBackend({ immediate: false });
}


// X/Y/拡大率の micro 微調整ボタン（▲▼◀▶＋－）押下時に値を指定刻みで変更します
function stepAdjust(prop, delta) {
    // 定数 slotKey を宣言し、値（AppState.activeAdjustSlot || 'outer'）をセットします
    const slotKey = AppState.activeAdjustSlot || 'outer';

    // 条件（!AppState.fittingOffsets[slotKey]）が成り立つか判定し、該当する場合の処理を実行します
    if (!AppState.fittingOffsets[slotKey]) {
        // 変数・配列項目 AppState.fittingOffsets[slotKey] の値を更新・計算します
        AppState.fittingOffsets[slotKey] = { x: 0, y: 0, scale: 100, brandSize: 'M', customScale: 100 };
    }

    // 再代入可能な変数 current を宣言し、値（AppState.fittingOffsets[slotKey][prop]）をセットします
    let current = AppState.fittingOffsets[slotKey][prop];
    // 条件（current === undefined）が成り立つか判定し、該当する場合の処理を実行します
    if (current === undefined) {
        // 変数・配列項目 current の値を更新・計算します
        current = (prop === 'scale') ? 100 : 0;
    }
    // 定数 nextVal を宣言し、値（current + delta）をセットします
    const nextVal = current + delta;
    // 【関数呼出】handleAdjustInput()：位置（X/Y）や拡大率スライダーの変更をマネキンへ反映し自動保存を予約する
    handleAdjustInput(prop, nextVal);

    // HTML 要素 #対象ID を取得して変数 slider に格納します
    const slider = document.getElementById(`slider-adjust-${prop}`);
    // 条件（slider）が成り立つか判定し、該当する場合の処理を実行します
    if (slider) slider.value = nextVal;
}


// 現在調整中の部位（位置・拡大・サイズ）を初期値へリセットします
function resetFittingOffsets() {
    // 定数 slotKey を宣言し、値（AppState.activeAdjustSlot || 'outer'）をセットします
    const slotKey = AppState.activeAdjustSlot || 'outer';

    // 変数・配列項目 AppState.fittingOffsets[slotKey] の値を更新・計算します
    AppState.fittingOffsets[slotKey] = {
        // 左右位置ズレ量 X（初期値 0）
        x: 0,
        // 上下位置ズレ量 Y（初期値 0）
        y: 0,
        // 拡大率 %（初期値 100）
        scale: 100,
        // ブランド商品用の規格サイズ（初期値 'M'）
        brandSize: 'M',
        // 手持ち登録服用の拡大率 %（初期値 100）
        customScale: 100
    };

    // 条件（AppState.currentOutfit && AppState.currentOutfit[slo…）が成り立つか判定し、該当する場合の処理を実行します
    if (AppState.currentOutfit && AppState.currentOutfit[slotKey] && !AppState.currentOutfit[slotKey].isOwned) {
        // 変数・配列項目 AppState.currentOutfit[slotKey].… の値を更新・計算します
        AppState.currentOutfit[slotKey].size = 'M';
    }

    // 【関数呼出】syncAdjustPanelUI()：選択部位の服に合わせて調整スライダーやサイズ数値を画面へ同期表示する
    syncAdjustPanelUI();
    // 【関数呼出】applyFittingOffsets()：服の上下左右位置・ブランドサイズ・拡大率をCSS transformで即座に反映する
    applyFittingOffsets();
    // メモリ上の最新変更をバックエンド API 経由で MySQL へ同期保存します
    // 【関数呼出】syncStudioStateToBackend()：試着や微調整の連続操作を220msまとめてMySQLへ自動保存予約する
    syncStudioStateToBackend({ immediate: true });
    // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
    // 【関数呼出】getCategoryNameJP()：英語のカテゴリ名（TOPS等）を日本語名（トップス等）に変換する
    showToastNotification(`「${getCategoryNameJP(slotKey.toUpperCase())}」の位置とサイズをリセットしました`);
}


// ツールバーの MEN / WOMEN マネキン性別ボタンの表示(.active)を AppState.studioGender に揃えます
function syncGenderToggleUI() {
    // 定数 gender を宣言し、値（AppState.studioGender || 'MEN'）をセットします
    const gender = AppState.studioGender || 'MEN';
    // HTML 要素 #btn-gender-men を取得して変数 btnMen に格納します
    const btnMen = document.getElementById('btn-gender-men');
    // HTML 要素 #btn-gender-women を取得して変数 btnWomen に格納します
    const btnWomen = document.getElementById('btn-gender-women');
    // 条件（btnMen）が成り立つか判定し、該当する場合の処理を実行します
    if (btnMen) btnMen.classList.toggle('active', gender === 'MEN');
    // 条件（btnWomen）が成り立つか判定し、該当する場合の処理を実行します
    if (btnWomen) btnWomen.classList.toggle('active', gender === 'WOMEN');
}


// マネキン性別モデルを 'MEN' または 'WOMEN' へ切り替え、着用ステージ更新＆MySQL保存します
function setMannequinGender(gender) {
    // アプリ全体状態 AppState.studioGender を最新値（gender）に更新します
    AppState.studioGender = gender;
    // 【関数呼出】syncGenderToggleUI()：ツールバーのMEN／WOMEN性別ボタンの選択状態を最新に揃える
    syncGenderToggleUI();
    // メモリ上の最新変更をバックエンド API 経由で MySQL へ同期保存します
    // 【関数呼出】syncStudioStateToBackend()：試着や微調整の連続操作を220msまとめてMySQLへ自動保存予約する
    syncStudioStateToBackend({ immediate: true });

    // 【関数呼出】renderStudioBrandList()：3列試着画面の右カラム「ブランド商品」一覧を描き直す
    renderStudioBrandList();

    // マネキン性別変更に合わせて TODAY'S AI STYLING の提案内容も更新します
    if (typeof updateTodaySeasonalStyling === 'function') {
        // 【関数呼出】updateTodaySeasonalStyling()：気象庁の気温を取得して本日のAIスタイリング提案バナーを最新化する
        updateTodaySeasonalStyling();
    }

    // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
    showToastNotification(`マネキンモデルを「${gender}」に切り替えました`);
}


// スマホ表示幅のとき「マネキン試着室／手持ちの服／ブランド商品」の3列切り替えタブを制御します
function switchMobileStudioView(viewKey) {
    // アプリ全体状態 AppState.studioMobileView を最新値（viewKey）に更新します
    AppState.studioMobileView = viewKey;

    // 配列の中の要素を 1 件ずつ取り出して順番にコールバック処理を実行します
    document.querySelectorAll('.mobile-tab-btn').forEach(btn => {
        // 条件に応じて要素の CSS クラスを ON / OFF 切り替えします（btn.classList.toggle('active', btn.getAttr…）
        btn.classList.toggle('active', btn.getAttribute('data-mobile-view') === viewKey);
    });

    // HTML 要素 #col-studio-closet を取得して変数 colCloset に格納します
    const colCloset = document.getElementById('col-studio-closet');
    // HTML 要素 #col-studio-mannequin を取得して変数 colMannequin に格納します
    const colMannequin = document.getElementById('col-studio-mannequin');
    // HTML 要素 #col-studio-brand を取得して変数 colBrand に格納します
    const colBrand = document.getElementById('col-studio-brand');

    // 条件（colCloset）が成り立つか判定し、該当する場合の処理を実行します
    if (colCloset) colCloset.classList.toggle('mobile-active', viewKey === 'closet');
    // 条件（colMannequin）が成り立つか判定し、該当する場合の処理を実行します
    if (colMannequin) colMannequin.classList.toggle('mobile-active', viewKey === 'mannequin');
    // 条件（colBrand）が成り立つか判定し、該当する場合の処理を実行します
    if (colBrand) colBrand.classList.toggle('mobile-active', viewKey === 'brand');
}


// ==========================================================================
//  5. AIスタイリング自動診断・保存済みコーデ（Lookbook）＆一括カート追加
// ==========================================================================

// 現在着せている服の組み合わせ（アウター・シルエット・部位充実度）を解析し、AIスコア・アドバイス文を更新します
function updateAIStylingComment() {
    // 定数 outfit を宣言し、値（AppState.currentOutfit || {}）をセットします
    const outfit = AppState.currentOutfit || {};
    // HTML 要素 #ai-comment-text を取得して変数 commentElem に格納します
    const commentElem = document.getElementById('ai-comment-text');
    // HTML 要素 #ai-tags-wrap を取得して変数 tagsElem に格納します
    const tagsElem = document.getElementById('ai-tags-wrap');
    // HTML 要素 #ai-score-val を取得して変数 scoreValElem に格納します
    const scoreValElem = document.getElementById('ai-score-val');
    // HTML 要素 #ai-score-stars を取得して変数 scoreStarsElem に格納します
    const scoreStarsElem = document.getElementById('ai-score-stars');

    // 定数 wornItems を宣言し、値（Object.values(outfit).filter(Boolean)）をセットします
    const wornItems = Object.values(outfit).filter(Boolean);

    // 対象データが 0 件（空）だった場合の専用メッセージ／空表示ルートを判定します
    if (wornItems.length === 0) {
        // 条件（commentElem）が成り立つか判定し、該当する場合の処理を実行します
        if (commentElem) {
            // 文字要素 commentElem の表示テキストを新しい値へ書き換えます（HTML解釈なし・XSS安全）
            commentElem.textContent = '左側の「手持ちの服」または右側の「お気に入り商品」をクリックすると、マネキンが試着しAIスタイリストがリアルタイムでコーディネート診断を行います。';
        }
        // 条件（tagsElem）が成り立つか判定し、該当する場合の処理を実行します
        if (tagsElem) tagsElem.innerHTML = '<span class="ai-tag">#試着待ち</span>';
        // 条件（scoreValElem）が成り立つか判定し、該当する場合の処理を実行します
        if (scoreValElem) scoreValElem.textContent = '--点';
        // 条件（scoreStarsElem）が成り立つか判定し、該当する場合の処理を実行します
        if (scoreStarsElem) scoreStarsElem.textContent = '';
        // 条件を満たさないため、以降の処理を行わずここで関数を早期終了します
        return;
    }

    // 定数 hasBottoms を宣言し、値（!!outfit.bottoms）をセットします
    const hasBottoms = !!outfit.bottoms;
    // 定数 hasTops を宣言し、値（!!outfit.tops）をセットします
    const hasTops = !!outfit.tops;
    // 定数 hasOuter を宣言し、値（!!outfit.outer）をセットします
    const hasOuter = !!outfit.outer;
    // 定数 hasShoes を宣言し、値（!!outfit.shoes）をセットします
    const hasShoes = !!outfit.shoes;
    // 定数 hasHat を宣言し、値（!!outfit.hat）をセットします
    const hasHat = !!outfit.hat;

    // 再代入可能な変数 comment を宣言し、値（''）をセットします
    let comment = '';
    // 再代入可能な変数 tags を宣言し、値（[]）をセットします
    let tags = [];
    // 再代入可能な変数 score を宣言し、値（95）をセットします
    let score = 95;

    // 条件（hasBottoms && hasShoes && outfit.bottoms.color === '…）が成り立つか判定し、該当する場合の処理を実行します
    if (hasBottoms && hasShoes && outfit.bottoms.color === 'BLACK' && outfit.shoes.color === 'WHITE' && hasTops) {
        // 変数・配列項目 comment の値を更新・計算します
        comment = `「${outfit.bottoms.name}」と「${outfit.tops.name}」の組み合わせは落ち着いた印象を与えます。足元の「${outfit.shoes.name}」がアクセントとなり、視線が自然に抜けるバランスの良いカジュアルコーデです。`;
        // 条件（hasOuter）が成り立つか判定し、該当する場合の処理を実行します
        if (hasOuter) {
            // 変数・配列項目 comment の値を更新・計算します
            comment += ` さらに「${outfit.outer.name}」を羽織ることで、程よい大人の上品さとこなれ感がプラスされます。`;
            // 変数・配列項目 tags の値を更新・計算します
            tags = ['#大人の品格', '#モノトーン+1', '#Aラインシルエット'];
            // 変数・配列項目 score の値を更新・計算します
            score = 98;
            // 上記の if 条件に当てはまらなかった場合の分岐処理です
        } else {
            // 変数・配列項目 tags の値を更新・計算します
            tags = ['#キレイめカジュアル', '#通学デイリー', '#モノトーンアクセント'];
            // 変数・配列項目 score の値を更新・計算します
            score = 95;
        }
    }
    // 前の if が偽で、かつ（hasOuter && hasBottoms）を満たす場合の別条件分岐です
    else if (hasOuter && hasBottoms) {
        // 変数・配列項目 comment の値を更新・計算します
        comment = `「${outfit.outer.name}」の優美なドレープ感が全体のシルエットを引き締めています。ボトムスに「${outfit.bottoms.name}」を合わせることで、現代的で清潔感のあるミニマルな装いに仕上がっています。`;
        // 変数・配列項目 tags の値を更新・計算します
        tags = ['#スマートシルエット', '#都会派モード', '#大人の休日'];
        // 変数・配列項目 score の値を更新・計算します
        score = 96;
    }
    // 前の if が偽で、かつ（hasTops && hasBottoms）を満たす場合の別条件分岐です
    else if (hasTops && hasBottoms) {
        // 変数・配列項目 comment の値を更新・計算します
        comment = `「${outfit.tops.name}」と「${outfit.bottoms.name}」の明度バランスが非常に美しく調和しています。手持ち服の日常感にブランドの上質さが加わり、抜け感のある洗練されたスタイルです。`;
        // 変数・配列項目 tags の値を更新・計算します
        tags = ['#黄金バランス', '#デイリーシック', '#着回し自在'];
        // 変数・配列項目 score の値を更新・計算します
        score = 94;
    }
    // 上記の if 条件に当てはまらなかった場合の分岐処理です
    else {
        // 定数 singleItem を宣言し、値（wornItems[0]）をセットします
        const singleItem = wornItems[0];
        // 変数・配列項目 comment の値を更新・計算します
        comment = `「${singleItem.name}」を着用中。美しいカッティングが際立っています。さらに相性の良い${hasTops ? 'ボトムスや靴' : 'トップスやアウター'} を組み合わせると、全体のトータルバランスを診断できます。`;
        // 変数・配列項目 tags の値を更新・計算します
        tags = ['#シルエット重視', '#スタイリング途中'];
        // 変数・配列項目 score の値を更新・計算します
        score = 90;
    }

    // 条件（hasHat && outfit.hat）が成り立つか判定し、該当する場合の処理を実行します
    if (hasHat && outfit.hat) {
        // 変数・配列項目 comment の値を更新・計算します
        comment += ` 頭元の「${outfit.hat.name}」が全体のアイキャッチとなり、こなれたストリート感を演出しています。`;
        // 条件（!tags.includes('#アクセント小物')）が成り立つか判定し、該当する場合の処理を実行します
        if (!tags.includes('#アクセント小物')) tags.push('#アクセント小物');
    }

    // 条件（commentElem）が成り立つか判定し、該当する場合の処理を実行します
    if (commentElem) commentElem.textContent = comment;
    // 条件（tagsElem）が成り立つか判定し、該当する場合の処理を実行します
    if (tagsElem) {
        // 生成・変換した HTML 文字列を要素 tagsElem の中身として描画します
        tagsElem.innerHTML = tags.map(t => `<span class="ai-tag">${t}</span>`).join('');
    }
    // 条件（scoreValElem）が成り立つか判定し、該当する場合の処理を実行します
    if (scoreValElem) scoreValElem.textContent = `${score}点`;
    // 条件（scoreStarsElem）が成り立つか判定し、該当する場合の処理を実行します
    if (scoreStarsElem) scoreStarsElem.textContent = '';
}


// コーデ保存用の人気シーンチップ押下時にそのタイトル名をテキスト入力欄へ入力します
function applyPresetName(name) {
    // HTML 要素 #outfit-name-input を取得して変数 input に格納します
    const input = document.getElementById('outfit-name-input');
    // 条件（input）が成り立つか判定し、該当する場合の処理を実行します
    if (input) input.value = name;
}


// 再代入可能な変数 _outfitsMutationSeq を宣言し、値（0）をセットします
let _outfitsMutationSeq = 0;


// 現在マネキンに着せているコーデに名前とAIコメントを添えて MySQL saved_outfits へ保存します
async function handleSaveOutfit(e) {
    // 【関数呼出】preventDefault()：フォーム送信によるブラウザ標準のページ再読み込みを止める組み込み関数
    if (e) e.preventDefault();

    // まだログインしていない（またはサーバー発行会員IDでない）状態かを安全チェックします
    // 【関数呼出】isServerUserId()：会員IDがデータベース発行の正しい正の数字かどうかを判定する
    if (!AppState.currentUser || !AppState.currentUser.id || (typeof isServerUserId === 'function' && !isServerUserId(AppState.currentUser.id))) {
        // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
        showToastNotification('⚠️ コーデをMySQLに保存するにはログインが必要です');
        // 条件を満たさないため、以降の処理を行わずここで関数を早期終了します
        return;
    }

    // 定数 wornItems を宣言し、値（Object.values(AppState.currentOutfit).…）をセットします
    const wornItems = Object.values(AppState.currentOutfit).filter(Boolean);
    // 対象データが 0 件（空）だった場合の専用メッセージ／空表示ルートを判定します
    if (wornItems.length === 0) {
        // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
        showToastNotification('マネキンに服を1着以上着せてから保存してください');
        // 条件を満たさないため、以降の処理を行わずここで関数を早期終了します
        return;
    }

    // 定数 userId を宣言し、値（AppState.currentUser.id）をセットします
    const userId = AppState.currentUser.id;
    // HTML 要素 #outfit-name-input を取得して変数 input に格納します
    const input = document.getElementById('outfit-name-input');
    // 定数 title を宣言し、値（(input && input.value.trim()) ? input.…）をセットします
    const title = (input && input.value.trim()) ? input.value.trim() : 'マイスタイリングコーデ';

    // HTML 要素 #ai-comment-text を取得して変数 commentElem に格納します
    const commentElem = document.getElementById('ai-comment-text');
    // 定数 comment を宣言し、値（commentElem ? commentElem.textContent …）をセットします
    const comment = commentElem ? commentElem.textContent : '';

    // 変数・配列項目 _outfitsMutationSeq の値を更新・計算します
    _outfitsMutationSeq++;
    // 定数 newOutfit を宣言し、値（{）をセットします
    const newOutfit = {
        // レコード・商品・コーデを識別する ID プロパティをセットします
        id: 'outfit-' + userId + '-' + Date.now(),
        // MySQL でどの会員アカウントのデータか区別するための user_id をセットします
        user_id: userId,
        // モーダル見出しまたはコーデ保存タイトル
        title: title,
        // 登録・保存日付文字列
        date: new Date().toLocaleDateString('ja-JP', { year: 'numeric', month: '2-digit', day: '2-digit' }),
        // AIスタイリストからの診断コメント本文
        comment: comment,
        // 対象商品・着用アイテムの一覧データです
        items: JSON.parse(JSON.stringify(AppState.currentOutfit))
    };

    // スマホ版の場合は localStorage にコーディネートを保存します
    // 【関数呼出】isMobileLocalStorageMode()：スマホ＆デモ版（localStorage保存）かPC版（MySQL接続）かを判定する
    if (typeof isMobileLocalStorageMode === 'function' && isMobileLocalStorageMode()) {
        AppState.savedOutfits.unshift(newOutfit);
        if (typeof lsSetJson === 'function') {
            // 【関数呼出】lsSetJson()：スマホ版の保存箱（localStorage）へデータを安全に保存する
            lsSetJson(`manekin_ls_outfits_${userId}`, AppState.savedOutfits);
        }
        // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
        showToastNotification(`「${title}」を保存しました！`);
        if (input) input.value = '';
        // 【関数呼出】renderManekinStudio()：試着スタジオ全体の会員表示・件数バッジ・各タブの描画を最新化する
        renderManekinStudio(AppState.studioActiveTab);
        return;
    }

    // 定数 apiBase を宣言し、値（(typeof getApiBaseUrl === 'function')）をセットします
    const apiBase = (typeof getApiBaseUrl === 'function')
        // 三項演算子・真(True)の場合の選択値（getApiBaseUrl()）
        // 【関数呼出】getApiBaseUrl()：通信先のPythonサーバーのURL（http://127.0.0.1:8080等）を返す
        ? getApiBaseUrl()
        // 三項演算子・偽(False)の場合の選択値（((window.location.protocol === 'file:' || …）
        : ((window.location.protocol === 'file:' || window.location.port !== '8080') ? 'http://127.0.0.1:8080' : '');
    // 通信失敗や処理エラーで画面が止まらないよう try ブロックで監視開始します
    try {
        // Flask バックエンド API（/api/outfits/save）へ非同期リクエストを送信し、応答を待ち受けます
        const res = await fetch(`${apiBase}/api/outfits/save`, {
            // HTTP 通信メソッド（GET=取得 / POST=送信作成 / DELETE=削除）を指定します
            method: 'POST',
            // サーバーへ送るデータの形式が JSON であることを伝える Content-Type ヘッダです
            headers: { 'Content-Type': 'application/json' },
            // Cookie（HttpOnly の manekin_session）を API リクエストに同梱送信する必須指定です
            credentials: 'include',
            // JavaScript オブジェクトを JSON 文字列へ変換して送信ボディに乗せます
            body: JSON.stringify({
                // MySQL でどの会員アカウントのデータか区別するための user_id をセットします
                user_id: userId,
                // レコード・商品・コーデを識別する ID プロパティをセットします
                id: newOutfit.id,
                // モーダル見出しまたはコーデ保存タイトル
                title: newOutfit.title,
                // 登録・保存日付文字列
                date: newOutfit.date,
                // AIスタイリストからの診断コメント本文
                comment: newOutfit.comment,
                // 対象商品・着用アイテムの一覧データです
                items: newOutfit.items
            })
        });
        // HTTP 応答ステータスがエラー（4xx / 5xx）だった場合に例外として異常ルートへ飛ばします
        if (!res.ok) throw new Error('API Error');

        // まだログインしていない（またはサーバー発行会員IDでない）状態かを安全チェックします
        if (!AppState.currentUser || String(AppState.currentUser.id) !== String(userId)) return;
        // 新規追加された最新データを配列 AppState.savedOutfits の先頭へ挿入して即画面反映します
        AppState.savedOutfits.unshift(newOutfit);
        // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
        showToastNotification(`「${title}」をMySQLに保存しました！`);
        // 条件（input）が成り立つか判定し、該当する場合の処理を実行します
        if (input) input.value = '';
        // 【関数呼出】renderManekinStudio()：試着スタジオ全体の会員表示・件数バッジ・各タブの描画を最新化する
        renderManekinStudio(AppState.studioActiveTab);
        // try ブロック内で通信エラーや例外が発生したときに受け止めて安全に処理する catch ブロックです
    } catch (err) {
        // 開発者ツール(F12)のコンソールへデバッグ／エラーログを記録します
        console.warn('MySQLコーデ保存失敗:', err);
        // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
        showToastNotification('⚠️ MySQLへのコーディネート保存に失敗しました（サーバー・DB接続を確認してください）');
    }
}


// 「保存したコーデ（ルックブック）」タブ内にカード形式で保存コーデ一覧と「このコーデを再現」「削除」を描画します
function renderSavedOutfitsGrid() {
    // HTML 要素 #saved-outfits-grid を取得して変数 grid に格納します
    const grid = document.getElementById('saved-outfits-grid');
    // 条件（!grid）が成り立つか判定し、該当する場合の処理を実行します
    if (!grid) return;

    // 対象データが 0 件（空）だった場合の専用メッセージ／空表示ルートを判定します
    if (AppState.savedOutfits.length === 0) {
        // テンプレートリテラルで組み立てた HTML を要素 grid 内に書き込んで画面を更新します
        grid.innerHTML = `
            <div class="closet-empty-card" >
                <div class="closet-empty-icon">📖</div>
                <h3 class="closet-empty-title">保存したコーディネートはありません</h3>
                <p class="closet-empty-desc">コーデ作成スタジオで組み合わせを作り、名前を付けて保存するとここにルックブックとしてストックされます。</p>
                <button class="btn btn-primary" onclick="switchStudioTab('create')">コーデを作成する</button>
            </div>
            `;
        // 条件を満たさないため、以降の処理を行わずここで関数を早期終了します
        return;
    }

    // 配列の各アイテムを順番に加工・HTMLカード化して新しい配列に変換します
    grid.innerHTML = AppState.savedOutfits.map(outfit => {
        // 定数 items を宣言し、値（outfit.items || {}）をセットします
        const items = outfit.items || {};
        // 定数 itemList を宣言し、値（Object.values(items).filter(Boolean)）をセットします
        const itemList = Object.values(items).filter(Boolean);

        // 定数 stripsHtml を宣言し、値（itemList.map(it => `）をセットします
        const stripsHtml = itemList.map(it => `
            <div class="saved-strip-item" title="${it.name}" >
                <img src="${it.image}" alt="${it.name}" class="saved-strip-img" onerror="this.src='assets/images/men/スカイオックスフォードシャツ.png'">
                    <span class="saved-strip-tag">${it.isOwned ? '手持ち' : 'ブランド'}</span>
                </div>
        `).join('');

        // 変数値を埋め込んだテンプレートリテラル文字列（HTMLカードやテキスト）を生成して呼び出し元へ返します
        return `
            <div class="saved-outfit-card" >
                <div class="saved-outfit-header">
                    <div>
                        <h4 class="saved-outfit-title">${outfit.title}</h4>
                        <span class="saved-outfit-date">保存日: ${outfit.date}</span>
                    </div>
                    <button class="btn-closet-del" onclick="deleteSavedOutfit('${outfit.id}')" title="削除">
                        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                    </button>
                </div>
                <div class="saved-items-preview-strip">
                    ${stripsHtml}
                </div>
                <div class="saved-comment-excerpt">
                    ${outfit.comment || 'AIスタイリング診断'}
                </div>
                <div class="saved-outfit-actions">
                    <button class="btn-restore-outfit" onclick="restoreOutfit('${outfit.id}')">
                        このコーデをマネキンに再現
                    </button>
                </div>
            </div>
            `;
        // 上で配列ごとに生成した HTML 文字列を 1 つの連続した HTML テキストに連結します
    }).join('');
}


// 保存済みコーデカードからクリックで当時の服5部位を一括再試着させ、試着タブへ切り替えます
function restoreOutfit(outfitId) {
    // 定数 target を宣言し、値（AppState.savedOutfits.find(o => o.id =…）をセットします
    const target = AppState.savedOutfits.find(o => o.id === outfitId);
    // 条件（!target）が成り立つか判定し、該当する場合の処理を実行します
    if (!target) return;

    // アプリ全体状態 AppState.currentOutfit を最新値（JSON.parse(JSON.stringify(target.items…）に更新します
    AppState.currentOutfit = JSON.parse(JSON.stringify(target.items));
    // メモリ上の最新変更をバックエンド API 経由で MySQL へ同期保存します
    // 【関数呼出】syncStudioStateToBackend()：試着や微調整の連続操作を220msまとめてMySQLへ自動保存予約する
    syncStudioStateToBackend({ immediate: true });

    // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
    showToastNotification(`「${target.title}」をマネキンに復元しました`);
    // 【関数呼出】switchStudioTab()：MANEKIN AIスタジオ上部のタブ（ホーム／クローゼット／試着／保存済み等）を切り替える
    switchStudioTab('create');
}


// 指定した保存済みコーデを削除します（スマホ版はlocalStorage、PC版はMySQL）
async function deleteSavedOutfit(outfitId) {
    // まだログインしていない（またはサーバー発行会員IDでない）状態かを安全チェックします
    // 【関数呼出】isServerUserId()：会員IDがデータベース発行の正しい正の数字かどうかを判定する
    if (!AppState.currentUser || !AppState.currentUser.id || (typeof isServerUserId === 'function' && !isServerUserId(AppState.currentUser.id))) {
        // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
        showToastNotification('⚠️ ログインが必要です');
        // 条件を満たさないため、以降の処理を行わずここで関数を早期終了します
        return;
    }
    // 定数 userId を宣言し、値（AppState.currentUser.id）をセットします
    const userId = AppState.currentUser.id;
    // 条件（!confirm('この保存コーディネートを削除しますか？')）が成り立つか判定し、該当する場合の処理を実行します
    if (!confirm('この保存コーディネートを削除しますか？')) return;

    // 変数・配列項目 _outfitsMutationSeq の値を更新・計算します
    _outfitsMutationSeq++;

    // スマホ版の場合は localStorage から保存コーデを削除します
    // 【関数呼出】isMobileLocalStorageMode()：スマホ＆デモ版（localStorage保存）かPC版（MySQL接続）かを判定する
    if (typeof isMobileLocalStorageMode === 'function' && isMobileLocalStorageMode()) {
        AppState.savedOutfits = AppState.savedOutfits.filter(o => o.id !== outfitId);
        if (typeof lsSetJson === 'function') {
            // 【関数呼出】lsSetJson()：スマホ版の保存箱（localStorage）へデータを安全に保存する
            lsSetJson(`manekin_ls_outfits_${userId}`, AppState.savedOutfits);
        }
        // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
        showToastNotification('コーディネートを削除しました');
        // 【関数呼出】renderSavedOutfitsGrid()：「保存したコーデ」タブに保存済みコーデ一覧カードを描き直す
        renderSavedOutfitsGrid();
        // 【関数呼出】renderManekinStudio()：試着スタジオ全体の会員表示・件数バッジ・各タブの描画を最新化する
        renderManekinStudio(AppState.studioActiveTab);
        return;
    }

    // 定数 apiBase を宣言し、値（(typeof getApiBaseUrl === 'function')）をセットします
    const apiBase = (typeof getApiBaseUrl === 'function')
        // 三項演算子・真(True)の場合の選択値（getApiBaseUrl()）
        // 【関数呼出】getApiBaseUrl()：通信先のPythonサーバーのURL（http://127.0.0.1:8080等）を返す
        ? getApiBaseUrl()
        // 三項演算子・偽(False)の場合の選択値（((window.location.protocol === 'file:' || …）
        : ((window.location.protocol === 'file:' || window.location.port !== '8080') ? 'http://127.0.0.1:8080' : '');

    // 通信失敗や処理エラーで画面が止まらないよう try ブロックで監視開始します
    try {
        // Flask バックエンド API（/api/outfits/delete/${encodeURIComponent）へ非同期リクエストを送信し、応答を待ち受けます
        const res = await fetch(`${apiBase}/api/outfits/delete/${encodeURIComponent(outfitId)}?user_id=${userId}`, {
            // HTTP 通信メソッド（GET=取得 / POST=送信作成 / DELETE=削除）を指定します
            method: 'DELETE',
            // Cookie（HttpOnly の manekin_session）を API リクエストに同梱送信する必須指定です
            credentials: 'include'
        });
        // HTTP 応答ステータスがエラー（4xx / 5xx）だった場合に例外として異常ルートへ飛ばします
        if (!res.ok) throw new Error('API Error');

        // まだログインしていない（またはサーバー発行会員IDでない）状態かを安全チェックします
        if (!AppState.currentUser || String(AppState.currentUser.id) !== String(userId)) return;
        // アプリ全体状態 AppState.savedOutfits を最新値（AppState.savedOutfits.filter(o => o.id…）に更新します
        AppState.savedOutfits = AppState.savedOutfits.filter(o => o.id !== outfitId);
        // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
        showToastNotification('コーディネートを削除しました');
        // 【関数呼出】renderSavedOutfitsGrid()：「保存したコーデ」タブに保存済みコーデ一覧カードを描き直す
        renderSavedOutfitsGrid();
        // 【関数呼出】renderManekinStudio()：試着スタジオ全体の会員表示・件数バッジ・各タブの描画を最新化する
        renderManekinStudio(AppState.studioActiveTab);
        // try ブロック内で通信エラーや例外が発生したときに受け止めて安全に処理する catch ブロックです
    } catch (err) {
        // 開発者ツール(F12)のコンソールへデバッグ／エラーログを記録します
        console.warn('MySQLコーデ削除失敗:', err);
        // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
        showToastNotification('⚠️ MySQLからのコーディネート削除に失敗しました（サーバー接続を確認してください）');
    }
}


// ログイン会員の保存済みコーディネート一覧を取得します（スマホ版はlocalStorage、PC版はMySQL）
async function syncOutfitsFromBackend() {
    // まだログインしていない（またはサーバー発行会員IDでない）状態かを安全チェックします
    if (!AppState.currentUser || !AppState.currentUser.id) {
        // アプリ全体状態 AppState.savedOutfits を最新値（[]）に更新します
        AppState.savedOutfits = [];
        // 条件を満たさないため、以降の処理を行わずここで関数を早期終了します
        return;
    }
    // 定数 targetUserId を宣言し、値（AppState.currentUser.id）をセットします
    const targetUserId = AppState.currentUser.id;
    // 条件（typeof isServerUserId === 'function' && !isServerUse…）が成り立つか判定し、該当する場合の処理を実行します
    // 【関数呼出】isServerUserId()：会員IDがデータベース発行の正しい正の数字かどうかを判定する
    if (typeof isServerUserId === 'function' && !isServerUserId(targetUserId)) {
        // アプリ全体状態 AppState.savedOutfits を最新値（[]）に更新します
        AppState.savedOutfits = [];
        // 条件を満たさないため、以降の処理を行わずここで関数を早期終了します
        return;
    }

    // スマホ版の場合は localStorage から保存済みコーデ一覧を取得します
    // 【関数呼出】isMobileLocalStorageMode()：スマホ＆デモ版（localStorage保存）かPC版（MySQL接続）かを判定する
    if (typeof isMobileLocalStorageMode === 'function' && isMobileLocalStorageMode()) {
        const savedOutfits = (typeof lsGetJson === 'function')
            // 【関数呼出】lsGetJson()：スマホ版の保存箱（localStorage）からデータを安全に取り出す
            ? lsGetJson(`manekin_ls_outfits_${targetUserId}`, [])
            : [];
        AppState.savedOutfits = Array.isArray(savedOutfits) ? savedOutfits : [];
        const savedBadge = document.getElementById('studio-saved-badge');
        if (savedBadge) savedBadge.textContent = AppState.savedOutfits.length;
        const homeSaved = document.getElementById('home-stat-saved');
        if (homeSaved) homeSaved.innerHTML = `${AppState.savedOutfits.length} <small>組</small>`;
        if (AppState.studioActiveTab === 'saved') {
            // 【関数呼出】renderSavedOutfitsGrid()：「保存したコーデ」タブに保存済みコーデ一覧カードを描き直す
            renderSavedOutfitsGrid();
        }
        return;
    }

    // 定数 fetchStartSeq を宣言し、値（_outfitsMutationSeq）をセットします
    const fetchStartSeq = _outfitsMutationSeq;
    // 通信失敗や処理エラーで画面が止まらないよう try ブロックで監視開始します
    try {
        // 定数 apiBase を宣言し、値（(typeof getApiBaseUrl === 'function')）をセットします
        const apiBase = (typeof getApiBaseUrl === 'function')
            // 三項演算子・真(True)の場合の選択値（getApiBaseUrl()）
            // 【関数呼出】getApiBaseUrl()：通信先のPythonサーバーのURL（http://127.0.0.1:8080等）を返す
            ? getApiBaseUrl()
            // 三項演算子・偽(False)の場合の選択値（((window.location.protocol === 'file:' || …）
            : ((window.location.protocol === 'file:' || window.location.port !== '8080') ? 'http://127.0.0.1:8080' : '');
        // Flask バックエンド API（/api/outfits/${targetUserId}）へ非同期リクエストを送信し、応答を待ち受けます
        const res = await fetch(`${apiBase}/api/outfits/${targetUserId}`, {
            // Cookie（HttpOnly の manekin_session）を API リクエストに同梱送信する必須指定です
            credentials: 'include',
            // ブラウザが昔の通信結果をキャッシュ再利用しないよう 'no-store' を指定します
            cache: 'no-store'
        });
        // 条件（res.ok）が成り立つか判定し、該当する場合の処理を実行します
        if (res.ok) {
            // サーバーから届いた HTTP レスポンスボディを JSON オブジェクトとして読み取り data に入れます
            const data = await res.json();
            // まだログインしていない（またはサーバー発行会員IDでない）状態かを安全チェックします
            if (!AppState.currentUser || String(AppState.currentUser.id) !== String(targetUserId)) return;
            // 条件（fetchStartSeq !== _outfitsMutationSeq）が成り立つか判定し、該当する場合の処理を実行します
            if (fetchStartSeq !== _outfitsMutationSeq) return;
            // 条件（Array.isArray(data.outfits)）が成り立つか判定し、該当する場合の処理を実行します
            if (Array.isArray(data.outfits)) {
                // アプリ全体状態 AppState.savedOutfits を最新値（data.outfits）に更新します
                AppState.savedOutfits = data.outfits;
                // HTML 要素 #studio-saved-badge を取得して変数 savedBadge に格納します
                const savedBadge = document.getElementById('studio-saved-badge');
                // 条件（savedBadge）が成り立つか判定し、該当する場合の処理を実行します
                if (savedBadge) savedBadge.textContent = data.outfits.length;
                // HTML 要素 #home-stat-saved を取得して変数 homeSaved に格納します
                const homeSaved = document.getElementById('home-stat-saved');
                // 条件（homeSaved）が成り立つか判定し、該当する場合の処理を実行します
                if (homeSaved) homeSaved.innerHTML = `${data.outfits.length} <small>組</small>`;
                // 条件（AppState.studioActiveTab === 'saved'）が成り立つか判定し、該当する場合の処理を実行します
                if (AppState.studioActiveTab === 'saved') {
                    // 【関数呼出】renderSavedOutfitsGrid()：「保存したコーデ」タブに保存済みコーデ一覧カードを描き直す
                    renderSavedOutfitsGrid();
                }
            }
        }
        // try ブロック内で通信エラーや例外が発生したときに受け止めて安全に処理する catch ブロックです
    } catch (e) {
        // 開発者ツール(F12)のコンソールへデバッグ／エラーログを記録します
        console.warn('MySQLからの保存コーデ取得に失敗しました:', e);
    }
}


// 現在マネキンで試着中のブランド販売商品をまとめてショッピングカートに追加し、MySQL同期します
async function addCurrentBrandItemsToCart() {
    // 条件（!AppState.cart || !Array.isArray(AppState.cart)）が成り立つか判定し、該当する場合の処理を実行します
    if (!AppState.cart || !Array.isArray(AppState.cart)) {
        // アプリ全体状態 AppState.cart を最新値（[]）に更新します
        AppState.cart = [];
    }
    // 定数 outfit を宣言し、値（AppState.currentOutfit || {}）をセットします
    const outfit = AppState.currentOutfit || {};
    // 定数 brandItems を宣言し、値（Object.values(outfit).filter(it => it …）をセットします
    const brandItems = Object.values(outfit).filter(it => it && !it.isOwned);

    // 対象データが 0 件（空）だった場合の専用メッセージ／空表示ルートを判定します
    if (brandItems.length === 0) {
        // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
        showToastNotification('現在マネキンが着用しているお気に入り商品はありません');
        // 条件を満たさないため、以降の処理を行わずここで関数を早期終了します
        return;
    }

    // 元配列・元オブジェクトへの参照切り離し（ディープコピー）を作成して prevCart に保存します
    const prevCart = JSON.parse(JSON.stringify(AppState.cart || []));

    // 定数 offsets を宣言し、値（AppState.fittingOffsets || {}）をセットします
    const offsets = AppState.fittingOffsets || {};
    // 配列の中の要素を 1 件ずつ取り出して順番にコールバック処理を実行します
    brandItems.forEach(item => {
        // 条件（!item）が成り立つか判定し、該当する場合の処理を実行します
        if (!item) return;
        // 定数 slotKey を宣言し、値（getSlotKeyByCategory(item.category) ||…）をセットします
        // 【関数呼出】getSlotKeyByCategory()：カテゴリ名（TOPS等）をマネキンスロット名（tops等）へ変換する
        const slotKey = getSlotKeyByCategory(item.category) || 'tops';
        // 定数 off を宣言し、値（offsets[slotKey] || {}）をセットします
        const off = offsets[slotKey] || {};
        // 定数 chosenSize を宣言し、値（item.size || off.brandSize || 'M'）をセットします
        const chosenSize = item.size || off.brandSize || 'M';

        // 定数 existing を宣言し、値（AppState.cart.find(c => c && c.id === …）をセットします
        const existing = AppState.cart.find(c => c && c.id === item.id && c.size === chosenSize);
        // 条件（existing）が成り立つか判定し、該当する場合の処理を実行します
        if (existing) {
            // 変数・配列項目 existing.quantity の値を更新・計算します
            existing.quantity = (existing.quantity || 1) + 1;
            // 上記の if 条件に当てはまらなかった場合の分岐処理です
        } else {
            // 配列の末尾に新しい要素を追加します（AppState.cart.push({）
            AppState.cart.push({
                // レコード・商品・コーデを識別する ID プロパティをセットします
                id: item.id,
                // 商品名またはアイテム名称
                name: item.name || '商品',
                // 部位カテゴリ（OUTER / TOPS / BOTTOMS / HAT / SHOES）
                category: item.category || 'TOPS',
                // カラー名
                color: item.color || 'BLACK',
                // 選択サイズ
                size: chosenSize,
                // 単価・価格（円）
                price: item.price || 0,
                // 数量
                quantity: 1,
                // 画像ファイルパスまたは DataURL
                // 【関数呼出】getCategoryFallbackImage()：画像読み込み失敗時にカテゴリ別の代用画像パスを返す
                image: item.image || getCategoryFallbackImage(item.category)
            });
        }
    });

    // 【関数呼出】updateCartBadge()：画面右上のカートアイコンにある購入点数の数字バッジを更新する
    updateCartBadge();

    // 条件（AppState.currentUser && (typeof isServerUserId !== '…）が成り立つか判定し、該当する場合の処理を実行します
    // 【関数呼出】isServerUserId()：会員IDがデータベース発行の正しい正の数字かどうかを判定する
    if (AppState.currentUser && (typeof isServerUserId !== 'function' || isServerUserId(AppState.currentUser.id))) {
        // 条件（typeof syncCartToBackend === 'function'）が成り立つか判定し、該当する場合の処理を実行します
        if (typeof syncCartToBackend === 'function') {
            // 定数 ok を宣言し、値（await syncCartToBackend()）をセットします
            // 【関数呼出】syncCartToBackend()：現在のカートの中身をサーバー（MySQL）またはlocalStorageへ保存する
            const ok = await syncCartToBackend();
            // 条件（!ok）が成り立つか判定し、該当する場合の処理を実行します
            if (!ok) {
                // アプリ全体状態 AppState.cart を最新値（prevCart）に更新します
                AppState.cart = prevCart;
                // 【関数呼出】updateCartBadge()：画面右上のカートアイコンにある購入点数の数字バッジを更新する
                updateCartBadge();
                // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
                showToastNotification('⚠️ MySQLへのカート保存に失敗しました（サーバー接続を確認してください）');
                // 条件を満たさないため、以降の処理を行わずここで関数を早期終了します
                return;
            }
        }
    }
    // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
    showToastNotification(`試着中のブランドアイテム（${brandItems.length}点）をカートに追加しMySQLへ保存しました！`);
}


// 現在編集中のクローゼットアイテムID（新規登録時はnull）
let editingClosetItemId = null;

// ==========================================================================
//  6. モーダル無しのダイレクトAI手持ち服登録（背景透過・形状/色判定・アウター2種自動生成・即時表示）
// ==========================================================================
// 色コード（BLACK / NAVY / BLUE / GREEN / RED 等）を自動命名用の日本語名へ変換します
function getColorNameJP(colorCode) {
    const map = {
        BLACK: 'ブラック',
        WHITE: 'ホワイト',
        CHARCOAL: 'チャコール',
        GREY: 'グレー',
        NAVY: 'ネイビー',
        BLUE: 'ブルー',
        BEIGE: 'ベージュ',
        BROWN: 'ブラウン',
        GREEN: 'グリーン',
        RED: 'レッド',
        PINK: 'ピンク',
        PURPLE: 'パープル',
        YELLOW: 'イエロー',
        OTHER: 'カラー'
    };
    return map[String(colorCode || 'BLACK').toUpperCase()] || 'カラー';
}

// ダイレクト登録中のフローティング進捗バナーを表示・更新します
function updateDirectClosetProgress(title, sub, pct) {
    const banner = document.getElementById('closet-ai-progress-banner');
    const titleEl = document.getElementById('closet-ai-progress-title');
    const subEl = document.getElementById('closet-ai-progress-sub');
    const fillEl = document.getElementById('closet-ai-progress-fill');
    const pctEl = document.getElementById('closet-ai-progress-pct');
    if (banner) banner.style.display = 'block';
    if (titleEl && title) titleEl.textContent = title;
    if (subEl && sub) subEl.textContent = sub;
    if (typeof pct === 'number') {
        const clamped = Math.max(0, Math.min(100, Math.round(pct)));
        if (fillEl) fillEl.style.width = `${clamped}%`;
        if (pctEl) pctEl.textContent = `${clamped}%`;
    }
}

// ダイレクト登録中のフローティング進捗バナーを閉じます
function hideDirectClosetProgress() {
    const banner = document.getElementById('closet-ai-progress-banner');
    if (banner) banner.style.display = 'none';
}

// 1件の手持ち服アイテムを MySQL（PC版）または localStorage（スマホ・デモ版）へ保存して AppState.myCloset に追加します
async function persistSingleClosetItem(newItem, userId) {
    _closetMutationSeq++;
    // スマホ＆デモ版は localStorage へ保存
    if (typeof isMobileLocalStorageMode === 'function' && isMobileLocalStorageMode()) {
        AppState.myCloset.unshift(newItem);
        if (typeof lsSetJson === 'function') {
            lsSetJson('manekin_ls_closet_' + userId, AppState.myCloset);
        }
        return true;
    }

    // PC版は Python API (/api/closet/add) 経由で MySQL へ保存
    const apiBase = (typeof getApiBaseUrl === 'function')
        ? getApiBaseUrl()
        : ((window.location.protocol === 'file:' || window.location.port !== '8080') ? 'http://127.0.0.1:8080' : '');

    const res = await fetch(`${apiBase}/api/closet/add`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
            user_id: userId,
            id: newItem.id,
            name: newItem.name,
            category: newItem.category,
            color: newItem.color,
            season: newItem.season,
            image: newItem.image,
            isOwned: true,
            isPurchased: false
        })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.status !== 'success') {
        throw new Error(data.message || 'API Error');
    }
    if (!AppState.currentUser || String(AppState.currentUser.id) !== String(userId)) {
        return false;
    }
    AppState.myCloset.unshift(newItem);
    return true;
}

// 「手持ちの服を登録する」ボタン押下時：入力モーダルを開かず、直接ファイル選択ダイアログを起動します
function openAddClosetModal() {
    editingClosetItemId = null;

    // 未ログインの場合はログイン案内を表示して安全に終了します
    if (!AppState.currentUser || !AppState.currentUser.id || (typeof isServerUserId === 'function' && !isServerUserId(AppState.currentUser.id))) {
        showToastNotification('⚠️ 手持ち服を登録するにはログインが必要です');
        return;
    }

    const directInput = document.getElementById('direct-closet-upload-input');
    if (directInput) {
        directInput.value = '';
        directInput.click();
    } else {
        showToastNotification('⚠️ 画像選択入力が見つかりませんでした');
    }
}

// ファイル選択直後に実行：AI背景削除 → 形状・色判定 → 縦横比維持サイズ正規化 → アウター時は2種（通常＋真ん中一直線前開き）を自動登録して即表示します
async function handleDirectClosetFileUpload(e) {
    const file = e && e.target && e.target.files ? e.target.files[0] : null;
    if (e && e.target) e.target.value = '';
    if (!file) return;

    if (!AppState.currentUser || !AppState.currentUser.id || (typeof isServerUserId === 'function' && !isServerUserId(AppState.currentUser.id))) {
        showToastNotification('⚠️ 手持ち服を登録するにはログインが必要です');
        return;
    }
    const userId = AppState.currentUser.id;

    try {
        updateDirectClosetProgress('🪄 AIが服の背景を自動削除しています...', '服の輪郭を抽出しています', 12);

        // 1. 元画像を読み込みつつ AI 背景削除を実行（失敗時は元画像へフォールバック）
        const originalDataUrl = await new Promise((resolve, reject) => {
            const r = new FileReader();
            r.onload = (ev) => resolve(ev.target.result);
            r.onerror = () => reject(new Error('画像の読み込みに失敗しました'));
            r.readAsDataURL(file);
        });

        let bgRemovedDataUrl = originalDataUrl;
        try {
            const bgBlob = await runAiBackgroundRemoval(file);
            bgRemovedDataUrl = await new Promise((resolve, reject) => {
                const r = new FileReader();
                r.onload = (ev) => resolve(ev.target.result);
                r.onerror = () => reject(new Error('背景削除画像の変換に失敗しました'));
                r.readAsDataURL(bgBlob);
            });
        } catch (bgErr) {
            console.warn('AI背景削除フォールバック（元画像を使用）:', bgErr);
            bgRemovedDataUrl = originalDataUrl;
        }

        // 2. 形状（カテゴリ）＆代表カラーを AI 自動判定（ファイル名ヒントも併用）
        updateDirectClosetProgress('🔍 服の種類・カラーをAI判定中...', 'アウター・トップス・ボトムス・靴・帽子を識別しています', 60);
        const analysis = await analyzeClothingItemShape(bgRemovedDataUrl, file.name || '');
        if (analysis && !analysis.isValid) {
            hideDirectClosetProgress();
            showToastNotification(`⚠️ 登録できません: ${analysis.title || '服の写真を選択してください'}`);
            return;
        }

        const detectedCategory = (analysis && analysis.category) ? analysis.category : 'TOPS';
        const detectedColor = (analysis && analysis.color) ? analysis.color : 'BLACK';
        const autoSeason = detectedCategory === 'OUTER' ? '秋冬' : '通年';
        const baseName = `${getColorNameJP(detectedColor)} ${getCategoryNameJP(detectedCategory)}`;

        // 3. 透明余白を自動トリミング＆縦横比を変えずに正規化（試着室で全アイテムが同じサイズ感・位置に揃う）
        updateDirectClosetProgress('📐 縦横比とサイズ感を自動整列中...', '試着室でズレずに揃うように画像を最適化しています', 74);
        const normalizedDataUrl = await normalizeGarmentImageDataUrl(bgRemovedDataUrl, 680);
        // 既にトリミング済みなので試着室キャッシュにも事前登録して即表示します
        _trimmedStageGarmentCache.set(normalizedDataUrl, normalizedDataUrl);

        const nowTs = Date.now();
        if (detectedCategory === 'OUTER') {
            // 4-A. アウターの場合：背景削除された通常版＋真ん中一直線背景削除（前開き）版の2パターンを両方登録！
            updateDirectClosetProgress('✂️ アウター検出！前開き版も自動作成中...', '真ん中一直線を透過したアウターも一緒に登録します', 84);
            const openOuterDataUrl = await createCenterOpenOuterDataUrl(normalizedDataUrl);
            _trimmedStageGarmentCache.set(openOuterDataUrl, openOuterDataUrl);

            const closedOuterItem = {
                id: `c-${userId}-${nowTs}`,
                user_id: userId,
                name: baseName,
                category: 'OUTER',
                color: detectedColor,
                season: autoSeason,
                image: normalizedDataUrl,
                isOwned: true
            };
            const openOuterItem = {
                id: `c-${userId}-${nowTs + 1}`,
                user_id: userId,
                name: `${baseName} (前開き)`,
                category: 'OUTER',
                color: detectedColor,
                season: autoSeason,
                image: openOuterDataUrl,
                isOwned: true
            };

            updateDirectClosetProgress('💾 2パターンのアウターを登録中...', '通常版と前開き版をマイクローゼットに保存しています', 94);
            await persistSingleClosetItem(closedOuterItem, userId);
            await persistSingleClosetItem(openOuterItem, userId);

            updateDirectClosetProgress('✅ 登録完了！', '2パターンのアウターをマイクローゼットに表示しました', 100);
            renderManekinStudio(AppState.studioActiveTab);
            showToastNotification(`✨ アウターを自動認識！「${baseName}」と「${baseName} (前開き)」の2種類を登録しました！`);
        } else {
            // 4-B. アウター以外のカテゴリは通常版を即時登録！
            const newItem = {
                id: `c-${userId}-${nowTs}`,
                user_id: userId,
                name: baseName,
                category: detectedCategory,
                color: detectedColor,
                season: autoSeason,
                image: normalizedDataUrl,
                isOwned: true
            };

            updateDirectClosetProgress('💾 マイクローゼットに登録中...', `「${baseName}」を保存しています`, 92);
            await persistSingleClosetItem(newItem, userId);

            updateDirectClosetProgress('✅ 登録完了！', `「${baseName}」をマイクローゼットに表示しました`, 100);
            renderManekinStudio(AppState.studioActiveTab);
            showToastNotification(`✨ 「${baseName}」をAI自動判定でマイクローゼットに登録しました！`);
        }
    } catch (err) {
        console.error('ダイレクト手持ち服登録エラー:', err);
        showToastNotification(`⚠️ 登録に失敗しました（${err.message || 'サーバー接続を確認してください'}）`);
    } finally {
        setTimeout(() => hideDirectClosetProgress(), 650);
    }
}

// 登録済みの手持ち服を編集（くり抜き・情報更新）するモーダルを開きます
function openEditClosetModal(itemId) {
    // IDの型（数値／文字列）の違いを吸収して確実に該当アイテムを検索します
    const item = AppState.myCloset.find(c => String(c.id) === String(itemId) || (Number(c.id) && Number(c.id) === Number(itemId)));
    if (!item) {
        // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
        showToastNotification('⚠️ 指定された服が見つかりませんでした');
        return null;
    }

    editingClosetItemId = item.id;

    const modal = document.getElementById('modal-add-closet');
    if (!modal) return null;

    modal.classList.add('open');
    modal.classList.add('active');
    modal.onclick = function (e) {
        // 【関数呼出】closeAddClosetModal()：手持ち服登録・編集モーダルを閉じて入力内容をリセットする
        if (e.target === modal) closeAddClosetModal();
    };

    // タイトルと保存ボタンの文言を「編集」用に更新
    const title = document.getElementById('modal-add-closet-title');
    if (title) title.textContent = '手持ちの服を編集する';
    const subtext = document.querySelector('#modal-add-closet .modal-subtext');
    if (subtext) subtext.textContent = '登録済みの服の画像やチャック隙間のくり抜き、服の情報を更新できます。';
    const submitBtn = document.getElementById('btn-closet-submit');
    if (submitBtn) submitBtn.textContent = '変更を保存する';

    // 既存の服データをフォームとプレビューに反映
    const nameInput = document.getElementById('closet-item-name');
    if (nameInput) nameInput.value = item.name || '';

    const catRadio = document.querySelector(`input[name="closet_category"][value="${item.category}"]`);
    if (catRadio) catRadio.checked = true;

    const colorSelect = document.getElementById('closet-item-color');
    if (colorSelect && item.color) colorSelect.value = item.color;

    const seasonSelect = document.getElementById('closet-item-season');
    if (seasonSelect && item.season) seasonSelect.value = item.season;

    // 画像データのセット（前回の古い画像が残らないよう厳密に更新）
    originalClosetUploadDataUrl = item.image;
    currentClosetUploadDataUrl = item.image;
    isCurrentUploadTransparent = true;

    // プレビュー表示更新
    // 【関数呼出】updateClosetPreviewUI()：モーダル内の服プレビュー画像とAI透過ボタン表示を最新に更新する
    updateClosetPreviewUI(item.image, true);

    // AI透過・くり抜きアクションバーを表示（即座にくり抜きツールを使えるようにする）
    const actionBtns = document.getElementById('ai-action-btns');
    if (actionBtns) {
        actionBtns.style.display = 'flex';
    }

    // チャックくり抜きエディタがもし開いていたら一旦閉じる
    const cutoutPanel = document.getElementById('zipper-cutout-panel');
    if (cutoutPanel) cutoutPanel.style.display = 'none';

    // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
    showToastNotification(`「${item.name}」の編集画面を開きました。「✂️ チャック・襟の隙間くり抜き」で自由に加工できます`);
    return item;
}

// 登録済みの服の「チャック・襟元の隙間くり抜き」を直接開くショートカット
function openEditClosetCutout(itemId) {
    // 【関数呼出】openEditClosetModal()：登録済みの手持ち服を編集・くり抜きするためのモーダルを開く
    const item = openEditClosetModal(itemId);
    if (!item) return;

    // モーダルオープン直後に、対象アイテムの正確な画像を引数に渡してチャックくり抜きエディタを直接起動
    setTimeout(() => {
        // 【関数呼出】openZipperCutoutEditor()：チャックや襟元の隙間を手動で透明にくり抜く専用エディタを開く
        openZipperCutoutEditor(item.image);
    }, 120);
}

// 手持ち服登録・編集モーダルを閉じてフォーム入力と画像をリセットします
function closeAddClosetModal() {
    // HTML 要素 #modal-add-closet を取得して変数 modal に格納します
    const modal = document.getElementById('modal-add-closet');
    // 条件（modal）が成り立つか判定し、該当する場合の処理を実行します
    if (modal) {
        // 要素から CSS クラスを外して強調や表示を戻します（modal.classList.remove('open');）
        modal.classList.remove('open');
        // 要素から CSS クラスを外して強調や表示を戻します（modal.classList.remove('active');）
        modal.classList.remove('active');
    }

    editingClosetItemId = null;
    cutoutInitialDataUrl = '';
    isCutoutEditorOpening = false;
    const title = document.getElementById('modal-add-closet-title');
    if (title) title.textContent = '手持ちの服を登録する';
    const subtext = document.querySelector('#modal-add-closet .modal-subtext');
    if (subtext) subtext.textContent = '登録した服は、マネキン試着スタジオでいつでもブランド商品と組み合わせられます。';
    const submitBtn = document.getElementById('btn-closet-submit');
    if (submitBtn) submitBtn.textContent = 'クローゼットに登録する';
    // 変数・配列項目 currentClosetUploadDataUrl の値を更新・計算します
    currentClosetUploadDataUrl = '';
    // 変数・配列項目 originalClosetUploadDataUrl の値を更新・計算します
    originalClosetUploadDataUrl = '';
    // 変数・配列項目 isCurrentUploadTransparent の値を更新・計算します
    isCurrentUploadTransparent = false;
    // 変数・配列項目 currentAiAnalysisResult の値を更新・計算します
    currentAiAnalysisResult = null;
    // 【関数呼出】updateAiDiagnosisUI()：モーダル内のAI診断ステータス表示（解析中／成功／エラー）を書き換える
    updateAiDiagnosisUI(null);

    // HTML 要素 #closet-img-preview を取得して変数 preview に格納します
    const preview = document.getElementById('closet-img-preview');
    // HTML 要素 #closet-img-placeholder を取得して変数 placeholder に格納します
    const placeholder = document.getElementById('closet-img-placeholder');
    // HTML 要素 #preview-badge-transparent を取得して変数 badgeTrans に格納します
    const badgeTrans = document.getElementById('preview-badge-transparent');
    // HTML 要素 #ai-action-btns を取得して変数 actionBtns に格納します
    const actionBtns = document.getElementById('ai-action-btns');
    // HTML 要素 #ai-processing-overlay を取得して変数 overlay に格納します
    const overlay = document.getElementById('ai-processing-overlay');
    // チャック隙間くり抜きエディタパネルを取得します
    const cutoutPanel = document.getElementById('zipper-cutout-panel');

    // 条件（cutoutPanel）が成り立つか判定し、該当する場合の処理を実行します
    if (cutoutPanel) cutoutPanel.style.display = 'none';

    // 条件（preview）が成り立つか判定し、該当する場合の処理を実行します
    if (preview) {
        // JavaScript から直接 CSS インラインスタイルを変更して見た目を更新します（preview.style.display = 'none';）
        preview.style.display = 'none';
        // 要素から CSS クラスを外して強調や表示を戻します（preview.classList.remove('is-transparent')…）
        preview.classList.remove('is-transparent');
    }
    // 条件（badgeTrans）が成り立つか判定し、該当する場合の処理を実行します
    if (badgeTrans) badgeTrans.style.display = 'none';
    // 条件（actionBtns）が成り立つか判定し、該当する場合の処理を実行します
    if (actionBtns) actionBtns.style.display = 'none';
    // 条件（overlay）が成り立つか判定し、該当する場合の処理を実行します
    if (overlay) overlay.style.display = 'none';
    // 条件（placeholder）が成り立つか判定し、該当する場合の処理を実行します
    if (placeholder) placeholder.style.display = 'block';

    // HTML 要素 #form-add-closet を取得して変数 form に格納します
    const form = document.getElementById('form-add-closet');
    // 条件（form）が成り立つか判定し、該当する場合の処理を実行します
    if (form) form.reset();
}


// アップロードされた高解像度画像を、AI認識とDB保存に丁度いい最大辺長へ Canvas で縮小圧縮します
function resizeImageForAi(imageSource, maxDim = 1024) {
    // 条件（typeof Image === 'undefined'）が成り立つか判定し、該当する場合の処理を実行します
    if (typeof Image === 'undefined') return Promise.resolve(imageSource);
    // 非同期完了を await で待てる Promise オブジェクトを作成して返します
    return new Promise((resolve) => {
        // Canvas 画像処理・ピクセル解析を行うために画像オブジェクト Image() を作成します
        const img = new Image();
        // 変数・配列項目 img.crossOrigin の値を更新・計算します
        img.crossOrigin = 'anonymous';
        // 変数・配列項目 img.onload の値を更新・計算します
        img.onload = () => {
            // 再代入可能な変数 width を宣言し、値（img.width）をセットします
            let width = img.width;
            // 再代入可能な変数 height を宣言し、値（img.height）をセットします
            let height = img.height;
            // 条件（width <= maxDim && height <= maxDim）が成り立つか判定し、該当する場合の処理を実行します
            if (width <= maxDim && height <= maxDim) {
                // 非同期 Promise を完了し、結果値（imageSource）を呼び出し元へ返します
                resolve(imageSource);
                // 条件を満たさないため、以降の処理を行わずここで関数を早期終了します
                return;
            }
            // 条件（width > height）が成り立つか判定し、該当する場合の処理を実行します
            if (width > height) {
                // 変数・配列項目 height の値を更新・計算します
                height = Math.round((height * maxDim) / width);
                // 変数・配列項目 width の値を更新・計算します
                width = maxDim;
                // 上記の if 条件に当てはまらなかった場合の分岐処理です
            } else {
                // 変数・配列項目 width の値を更新・計算します
                width = Math.round((width * maxDim) / height);
                // 変数・配列項目 height の値を更新・計算します
                height = maxDim;
            }
            // 画像の縮小・ピクセル色解析を行うためのメモリ上お絵描き領域(Canvas)を作ります
            const canvas = document.createElement('canvas');
            // 変数・配列項目 canvas.width の値を更新・計算します
            canvas.width = width;
            // 変数・配列項目 canvas.height の値を更新・計算します
            canvas.height = height;
            // 定数 ctx を宣言し、値（canvas.getContext('2d')）をセットします
            const ctx = canvas.getContext('2d');
            // 元の画像を圧縮用 Canvas 領域へ縮小描画します
            ctx.drawImage(img, 0, 0, width, height);
            // 縮小した Canvas 画像を PNG バイナリ形式（Blob）へ変換開始します
            canvas.toBlob((blob) => {
                // 非同期 Promise を完了し、結果値（blob || imageSource）を呼び出し元へ返します
                resolve(blob || imageSource);
                // Canvas 画像を PNG 形式（透過対応）で書き出す処理を閉じます
            }, 'image/png');
        };
        // 変数・配列項目 img.onerror の値を更新・計算します
        img.onerror = () => resolve(imageSource);

        // 条件（typeof imageSource === 'string'）が成り立つか判定し、該当する場合の処理を実行します
        if (typeof imageSource === 'string') {
            // 変数・配列項目 img.src の値を更新・計算します
            img.src = imageSource;
            // 前の if が偽で、かつ（imageSource instanceof Blob）を満たす場合の別条件分岐です
        } else if (imageSource instanceof Blob) {
            // 変数・配列項目 img.src の値を更新・計算します
            img.src = URL.createObjectURL(imageSource);
            // 上記の if 条件に当てはまらなかった場合の分岐処理です
        } else {
            // 非同期 Promise を完了し、結果値（imageSource）を呼び出し元へ返します
            resolve(imageSource);
        }
    });
}


// ブラウザAI（@imgly/background-removal）を優先使用（失敗時はCanvasエッジ自動透過フォールバック）して服の背景を透明化します
async function runAiBackgroundRemoval(imageSource) {
    // 再代入可能な変数 removeBgFunc を宣言し、値（window.imglyRemoveBackground）をセットします
    let removeBgFunc = window.imglyRemoveBackground;
    // 条件（!removeBgFunc）が成り立つか判定し、該当する場合の処理を実行します
    if (!removeBgFunc) {
        // 通信失敗や処理エラーで画面が止まらないよう try ブロックで監視開始します
        try {
            // 定数 mod を宣言し、値（await import('https://cdn.jsdelivr.net…）をセットします
            const mod = await import('https://cdn.jsdelivr.net/npm/@imgly/background-removal/+esm');
            // 変数・配列項目 removeBgFunc の値を更新・計算します
            removeBgFunc = mod.removeBackground;
            // 変数・配列項目 window.imglyRemoveBackground の値を更新・計算します
            window.imglyRemoveBackground = removeBgFunc;
            // 変数・配列項目 window.imglyAiReady の値を更新・計算します
            window.imglyAiReady = true;
            // try ブロック内で通信エラーや例外が発生したときに受け止めて安全に処理する catch ブロックです
        } catch (e) {
            // 開発者ツール(F12)のコンソールへデバッグ／エラーログを記録します
            console.error('AIモジュール読み込みエラー:', e);
            // 処理を中断して呼び出し元の catch へエラー内容（throw new Error('AI背景削除モジュールをロードできませんでした。ネ…）を渡します
            throw new Error('AI背景削除モジュールをロードできませんでした。ネットワーク接続を確認してください。');
        }
    }

    // HTML 要素 #ai-processing-overlay を取得して変数 overlay に格納します
    const overlay = document.getElementById('ai-processing-overlay');
    // HTML 要素 #ai-progress-fill を取得して変数 progressFill に格納します
    const progressFill = document.getElementById('ai-progress-fill');
    // HTML 要素 #ai-progress-percent を取得して変数 progressPct に格納します
    const progressPct = document.getElementById('ai-progress-percent');
    // HTML 要素 #ai-status-subtitle を取得して変数 subtitle に格納します
    const subtitle = document.getElementById('ai-status-subtitle');

    // 条件（overlay）が成り立つか判定し、該当する場合の処理を実行します
    if (overlay) overlay.style.display = 'flex';
    // 条件（progressFill）が成り立つか判定し、該当する場合の処理を実行します
    if (progressFill) progressFill.style.width = '0%';
    // 条件（progressPct）が成り立つか判定し、該当する場合の処理を実行します
    if (progressPct) progressPct.textContent = '0%';
    // 条件（subtitle）が成り立つか判定し、該当する場合の処理を実行します
    if (subtitle) subtitle.textContent = 'AIモデルを初期化中...';

    // 定数 resizedSource を宣言し、値（await resizeImageForAi(imageSource, 10…）をセットします
    // 【関数呼出】resizeImageForAi()：アップロード写真をAI解析＆DB保存しやすいサイズへCanvasで縮小圧縮する
    const resizedSource = await resizeImageForAi(imageSource, 1024);

    // 定数 config を宣言し、値（{）をセットします
    const config = {
        // オブジェクトの 'model' プロパティ値を設定します
        model: 'small',
        // オブジェクトの 'progress' プロパティ値を設定します
        progress: (key, current, total) => {
            // 条件（total > 0）が成り立つか判定し、該当する場合の処理を実行します
            if (total > 0) {
                // 定数 pct を宣言し、値（Math.min(100, Math.round((current / to…）をセットします
                const pct = Math.min(100, Math.round((current / total) * 100));
                // ダイレクト登録中のフローティング進捗バナーにもリアルタイム進捗を連動させます
                if (typeof updateDirectClosetProgress === 'function') {
                    const mappedPct = 12 + Math.round(pct * 0.45);
                    const phaseMsg = (key.includes('model') || key.includes('onnx'))
                        ? `AIモデル読込中... (${pct}%)`
                        : `服の背景を切り抜き中... (${pct}%)`;
                    updateDirectClosetProgress('🪄 AIが服の背景を自動削除しています...', phaseMsg, mappedPct);
                }
                // 条件（progressFill）が成り立つか判定し、該当する場合の処理を実行します
                if (progressFill) progressFill.style.width = `${pct}%`;
                // 条件（progressPct）が成り立つか判定し、該当する場合の処理を実行します
                if (progressPct) progressPct.textContent = `${pct}%`;
                // 条件（subtitle）が成り立つか判定し、該当する場合の処理を実行します
                if (subtitle) {
                    // 条件（key.includes('model') || key.includes('onnx')）が成り立つか判定し、該当する場合の処理を実行します
                    if (key.includes('model') || key.includes('onnx')) {
                        // 文字要素 subtitle の表示テキストを新しい値へ書き換えます（HTML解釈なし・XSS安全）
                        subtitle.textContent = `AIモデル読込中... (${pct}%)`;
                        // 上記の if 条件に当てはまらなかった場合の分岐処理です
                    } else {
                        // 文字要素 subtitle の表示テキストを新しい値へ書き換えます（HTML解釈なし・XSS安全）
                        subtitle.textContent = `服の輪郭をAI解析・透過処理中... (${pct}%)`;
                    }
                }
            }
        }
    };

    // 通信失敗や処理エラーで画面が止まらないよう try ブロックで監視開始します
    try {
        // 定数 outputBlob を宣言し、値（await removeBgFunc(resizedSource, conf…）をセットします
        const outputBlob = await removeBgFunc(resizedSource, config);
        // 条件（overlay）が成り立つか判定し、該当する場合の処理を実行します
        if (overlay) overlay.style.display = 'none';
        // 結果（outputBlob）を呼び出し元へ返却します
        return outputBlob;
        // try ブロック内で通信エラーや例外が発生したときに受け止めて安全に処理する catch ブロックです
    } catch (err) {
        // 条件（overlay）が成り立つか判定し、該当する場合の処理を実行します
        if (overlay) overlay.style.display = 'none';
        // 処理を中断して呼び出し元の catch へエラー内容（throw err;）を渡します
        throw err;
    }
}


// プレビュー領域にアップロード画像（透過済/元画像）と「AI透過済」「やり直し」ボタン状態を反映します
function updateClosetPreviewUI(imgUrl, isTransparent = false) {
    // HTML 要素 #closet-img-preview を取得して変数 preview に格納します
    const preview = document.getElementById('closet-img-preview');
    // HTML 要素 #closet-preview-img を取得して変数 previewImg に格納します
    const previewImg = document.getElementById('closet-preview-img');
    // HTML 要素 #closet-img-placeholder を取得して変数 placeholder に格納します
    const placeholder = document.getElementById('closet-img-placeholder');
    // HTML 要素 #preview-badge-transparent を取得して変数 badgeTrans に格納します
    const badgeTrans = document.getElementById('preview-badge-transparent');
    // HTML 要素 #ai-action-btns を取得して変数 actionBtns に格納します
    const actionBtns = document.getElementById('ai-action-btns');

    // 条件（preview && previewImg && placeholder）が成り立つか判定し、該当する場合の処理を実行します
    if (preview && previewImg && placeholder) {
        // 変数・配列項目 previewImg.src の値を更新・計算します
        previewImg.src = imgUrl;
        // JavaScript から直接 CSS インラインスタイルを変更して見た目を更新します（preview.style.display = 'flex';）
        preview.style.display = 'flex';
        // JavaScript から直接 CSS インラインスタイルを変更して見た目を更新します（placeholder.style.display = 'none';）
        placeholder.style.display = 'none';

        // 条件（isTransparent）が成り立つか判定し、該当する場合の処理を実行します
        if (isTransparent) {
            // 要素に CSS クラスを付与して見た目・表示状態を変更します（preview.classList.add('is-transparent');）
            preview.classList.add('is-transparent');
            // 条件（badgeTrans）が成り立つか判定し、該当する場合の処理を実行します
            if (badgeTrans) badgeTrans.style.display = 'block';
            // 上記の if 条件に当てはまらなかった場合の分岐処理です
        } else {
            // 要素から CSS クラスを外して強調や表示を戻します（preview.classList.remove('is-transparent')…）
            preview.classList.remove('is-transparent');
            // 条件（badgeTrans）が成り立つか判定し、該当する場合の処理を実行します
            if (badgeTrans) badgeTrans.style.display = 'none';
        }

        // 条件（actionBtns）が成り立つか判定し、該当する場合の処理を実行します
        if (actionBtns) {
            // JavaScript から直接 CSS インラインスタイルを変更して見た目を更新します（actionBtns.style.display = 'flex';）
            actionBtns.style.display = 'flex';
            // HTML 要素 #btn-re-remove-bg を取得して変数 btnReRemove に格納します
            const btnReRemove = document.getElementById('btn-re-remove-bg');
            // HTML 要素 #btn-restore-original を取得して変数 btnRestore に格納します
            const btnRestore = document.getElementById('btn-restore-original');
            // 条件（btnReRemove）が成り立つか判定し、該当する場合の処理を実行します
            if (btnReRemove) btnReRemove.style.display = isTransparent ? 'none' : 'inline-block';
            // 条件（btnRestore）が成り立つか判定し、該当する場合の処理を実行します
            if (btnRestore) btnRestore.style.display = isTransparent ? 'inline-block' : 'none';
        }
    }
}


// 再代入可能な変数 currentAiAnalysisResult を宣言し、値（null）をセットします
let currentAiAnalysisResult = null;
// 再代入可能な変数 _mobilenetModelPromise を宣言し、値（null）をセットします
let _mobilenetModelPromise = null;


// TensorFlow.js の MobileNet 画像分類モデルを初回だけロードしてキャッシュ返却するシングルトン関数です
function getMobileNetModel() {
    // 条件（!window.mobilenet）が成り立つか判定し、該当する場合の処理を実行します
    if (!window.mobilenet) return Promise.resolve(null);
    // 条件（!_mobilenetModelPromise）が成り立つか判定し、該当する場合の処理を実行します
    if (!_mobilenetModelPromise) {
        // 高精度版 MobileNet v2 (alpha: 1.0) をロードしてパーカー・ジャケット等の認識精度を最大化します
        _mobilenetModelPromise = window.mobilenet.load({ version: 2, alpha: 1.0 }).catch(err => {
            // 開発者ツール(F12)のコンソールへデバッグ／エラーログを記録します
            console.warn('MobileNetモデルのロードをスキップしました (形状幾何学解析でフォールバック動作):', err);
            // 処理結果の基準値として null を呼び出し元へ返して関数を終了します
            return null;
        });
    }
    // 結果（_mobilenetModelPromise）を呼び出し元へ返却します
    return _mobilenetModelPromise;
}


// モーダル内の AI 形状診断ボックスを「解析中 / 認識成功 / 要確認エラー」の見た目に書き換えます
function updateAiDiagnosisUI(result, isAnalyzing = false) {
    // HTML 要素 #ai-diagnosis-card を取得して変数 card に格納します
    const card = document.getElementById('ai-diagnosis-card');
    // HTML 要素 #ai-diag-badge を取得して変数 badge に格納します
    const badge = document.getElementById('ai-diag-badge');
    // HTML 要素 #ai-diag-badge-text を取得して変数 badgeText に格納します
    const badgeText = document.getElementById('ai-diag-badge-text');
    // HTML 要素 #ai-diag-spinner を取得して変数 spinner に格納します
    const spinner = document.getElementById('ai-diag-spinner');
    // HTML 要素 #ai-diag-confidence を取得して変数 confidence に格納します
    const confidence = document.getElementById('ai-diag-confidence');
    // HTML 要素 #ai-diag-title を取得して変数 title に格納します
    const title = document.getElementById('ai-diag-title');
    // HTML 要素 #ai-diag-desc を取得して変数 desc に格納します
    const desc = document.getElementById('ai-diag-desc');

    // 条件（!card）が成り立つか判定し、該当する場合の処理を実行します
    if (!card) return;

    // 条件（isAnalyzing）が成り立つか判定し、該当する場合の処理を実行します
    if (isAnalyzing) {
        // JavaScript から直接 CSS インラインスタイルを変更して見た目を更新します（card.style.display = 'block';）
        card.style.display = 'block';
        // 変数・配列項目 card.className の値を更新・計算します
        card.className = 'ai-diagnosis-card is-analyzing';
        // 条件（badgeText）が成り立つか判定し、該当する場合の処理を実行します
        if (badgeText) badgeText.textContent = 'AI形状・アイテム診断中...';
        // 条件（spinner）が成り立つか判定し、該当する場合の処理を実行します
        if (spinner) spinner.style.display = 'inline-block';
        // 条件（confidence）が成り立つか判定し、該当する場合の処理を実行します
        if (confidence) confidence.textContent = '';
        // 条件（title）が成り立つか判定し、該当する場合の処理を実行します
        if (title) title.textContent = '被写体の形状を解析中';
        // 条件（desc）が成り立つか判定し、該当する場合の処理を実行します
        if (desc) desc.textContent = 'アウター、ボトムス、トップス、靴、帽子のいずれかかAIが判定しています...';
        // 条件を満たさないため、以降の処理を行わずここで関数を早期終了します
        return;
    }

    // 条件（!result）が成り立つか判定し、該当する場合の処理を実行します
    if (!result) {
        // JavaScript から直接 CSS インラインスタイルを変更して見た目を更新します（card.style.display = 'none';）
        card.style.display = 'none';
        // 条件を満たさないため、以降の処理を行わずここで関数を早期終了します
        return;
    }

    // JavaScript から直接 CSS インラインスタイルを変更して見た目を更新します（card.style.display = 'block';）
    card.style.display = 'block';
    // 条件（spinner）が成り立つか判定し、該当する場合の処理を実行します
    if (spinner) spinner.style.display = 'none';

    // 条件（result.isValid）が成り立つか判定し、該当する場合の処理を実行します
    if (result.isValid) {
        // 変数・配列項目 card.className の値を更新・計算します
        card.className = 'ai-diagnosis-card is-valid';
        // 条件（badgeText）が成り立つか判定し、該当する場合の処理を実行します
        if (badgeText) badgeText.textContent = 'AI形状・カラー判定: OK';
        // 条件（confidence）が成り立つか判定し、該当する場合の処理を実行します
        if (confidence) confidence.textContent = `${result.confidence}% 適合`;
        // 条件（title）が成り立つか判定し、該当する場合の処理を実行します
        if (title) {
            if (result.colorLabel) {
                title.innerHTML = `${result.title}<div style="margin-top: 5px; font-size: 0.8rem; font-weight: 700; color: #fbbf24; display: flex; align-items: center; gap: 6px;"><span>🎨 AIカラー診断:</span> <span style="background: rgba(251,191,36,0.2); padding: 1px 8px; border-radius: 6px; border: 1px solid rgba(251,191,36,0.4);">${result.colorLabel}</span></div>`;
            } else {
                title.textContent = result.title;
            }
        }
        // 条件（desc）が成り立つか判定し、該当する場合の処理を実行します
        if (desc) desc.textContent = result.desc;

        // 条件（result.category）が成り立つか判定し、該当する場合の処理を実行します
        if (result.category) {
            // CSS セレクタに最初に一致した HTML 要素を取得して変数 radio に入れます
            const radio = document.querySelector(`input[name="closet_category"][value="${result.category}"]`);
            // 条件（radio）が成り立つか判定し、該当する場合の処理を実行します
            if (radio) {
                // 変数・配列項目 radio.checked の値を更新・計算します
                radio.checked = true;
            }
        }

        // AI診断されたカラーをマイクローゼット登録フォームの選択欄へ自動反映します
        if (result.color) {
            const colorSelect = document.getElementById('closet-item-color');
            if (colorSelect) {
                colorSelect.value = result.color;
            }
        }
        // 上記の if 条件に当てはまらなかった場合の分岐処理です
    } else {
        // 変数・配列項目 card.className の値を更新・計算します
        card.className = 'ai-diagnosis-card is-invalid';
        // 条件（badgeText）が成り立つか判定し、該当する場合の処理を実行します
        if (badgeText) badgeText.textContent = '⚠️ 登録不可（非対象）';
        // 条件（confidence）が成り立つか判定し、該当する場合の処理を実行します
        if (confidence) confidence.textContent = '判定不可';
        // 条件（title）が成り立つか判定し、該当する場合の処理を実行します
        if (title) title.textContent = result.title;
        // 条件（desc）が成り立つか判定し、該当する場合の処理を実行します
        if (desc) desc.textContent = result.desc;
    }
}


// アップロード画像から背景除去後の「本来の縦横比を保ったシルエット」・左右対称性・股下有無・中央縫い目 ＋ 白背景MobileNet推論で服種別と不正画像を判定します
async function analyzeClothingItemShape(source, fileNameHint = '') {
    // 非同期完了を await で待てる Promise オブジェクトを作成して返します
    return new Promise((resolve) => {
        // Canvas 画像処理・ピクセル解析を行うために画像オブジェクト Image() を作成します
        const img = new Image();
        // 変数・配列項目 img.crossOrigin の値を更新・計算します
        img.crossOrigin = 'anonymous';

        // 変数・配列項目 img.onload の値を更新・計算します
        img.onload = async () => {
            // 通信失敗や処理エラーで画面が止まらないよう try ブロックで監視開始します
            try {
                // 画像本来の縦横比（naturalWidth / naturalHeight）を一切潰さず（正方形に引き伸ばさず）224x224 Canvas 内に収めて描画します
                const nw = img.naturalWidth || img.width || 224;
                const nh = img.naturalHeight || img.height || 224;
                const cw = 224;
                const ch = 224;
                const fitScale = Math.min((cw - 16) / nw, (ch - 16) / nh);
                const drawW = Math.max(1, Math.round(nw * fitScale));
                const drawH = Math.max(1, Math.round(nh * fitScale));
                const offsetX = Math.floor((cw - drawW) / 2);
                const offsetY = Math.floor((ch - drawH) / 2);

                const canvas = document.createElement('canvas');
                canvas.width = cw;
                canvas.height = ch;
                const ctx = canvas.getContext('2d', { willReadFrequently: true });
                ctx.clearRect(0, 0, cw, ch);
                ctx.drawImage(img, offsetX, offsetY, drawW, drawH);

                // MobileNet推論用には、学習データと同じ白背景（#ffffff）に合成した専用Canvasを用意します（透明=黒背景による誤判定を防止）
                const mnCanvas = document.createElement('canvas');
                mnCanvas.width = cw;
                mnCanvas.height = ch;
                const mnCtx = mnCanvas.getContext('2d');
                mnCtx.fillStyle = '#ffffff';
                mnCtx.fillRect(0, 0, cw, ch);
                mnCtx.drawImage(img, offsetX, offsetY, drawW, drawH);

                // ピクセル配列を取得します
                const imgData = ctx.getImageData(0, 0, cw, ch);
                const data = imgData.data;

                // 描画領域内がすでに背景透過済みかを判定します
                let alphaSumInDraw = 0;
                const drawPixels = drawW * drawH;
                for (let y = offsetY; y < offsetY + drawH; y++) {
                    for (let x = offsetX; x < offsetX + drawW; x++) {
                        alphaSumInDraw += data[(y * cw + x) * 4 + 3];
                    }
                }
                const isAlreadyTransparent = (alphaSumInDraw / Math.max(1, drawPixels)) < 240;

                // 非透過画像の場合のみ、描画領域の四隅から背景色を推定します
                let bgR = 255, bgG = 255, bgB = 255, bgSamples = 0;
                const cornerCoords = [
                    [offsetX + 3, offsetY + 3],
                    [offsetX + drawW - 4, offsetY + 3],
                    [offsetX + 3, offsetY + drawH - 4],
                    [offsetX + drawW - 4, offsetY + drawH - 4]
                ];
                for (const [cx, cy] of cornerCoords) {
                    const sx = Math.max(0, Math.min(cw - 1, cx));
                    const sy = Math.max(0, Math.min(ch - 1, cy));
                    const idx = (sy * cw + sx) * 4;
                    if (data[idx + 3] > 200) {
                        bgR = (bgSamples === 0 ? 0 : bgR) + data[idx];
                        bgG = (bgSamples === 0 ? 0 : bgG) + data[idx + 1];
                        bgB = (bgSamples === 0 ? 0 : bgB) + data[idx + 2];
                        bgSamples++;
                    }
                }
                if (bgSamples > 0) {
                    bgR /= bgSamples;
                    bgG /= bgSamples;
                    bgB /= bgSamples;
                }

                const mask = new Uint8Array(cw * ch);
                let fgCount = 0;
                let minX = cw, maxX = 0, minY = ch, maxY = 0;
                let sumR = 0, sumG = 0, sumB = 0;

                for (let y = offsetY; y < offsetY + drawH; y++) {
                    for (let x = offsetX; x < offsetX + drawW; x++) {
                        const idx = (y * cw + x) * 4;
                        const r = data[idx];
                        const g = data[idx + 1];
                        const b = data[idx + 2];
                        const a = data[idx + 3];

                        let isFg = false;
                        if (isAlreadyTransparent) {
                            isFg = a > 35;
                        } else {
                            const diff = Math.hypot(r - bgR, g - bgG, b - bgB);
                            isFg = (diff > 25) || (a < 220);
                        }

                        if (isFg) {
                            mask[y * cw + x] = 1;
                            fgCount++;
                            sumR += r;
                            sumG += g;
                            sumB += b;
                            if (x < minX) minX = x;
                            if (x > maxX) maxX = x;
                            if (y < minY) minY = y;
                            if (y > maxY) maxY = y;
                        }
                    }
                }

                const coverage = fgCount / Math.max(1, drawPixels);
                if (coverage < 0.03 || fgCount < 180) {
                    return resolve({
                        isValid: false,
                        category: null,
                        confidence: 0,
                        title: 'アイテムが検出できません',
                        desc: '服や靴、帽子がはっきりと写った写真を選択してください。'
                    });
                }

                // 本来の縦横比を保ったまま服本体のバウンディングボックスを計算します
                const boxW = Math.max(1, maxX - minX + 1);
                const boxH = Math.max(1, maxY - minY + 1);
                const aspectRatio = boxH / boxW;
                const boxFillRatio = fgCount / (boxW * boxH);

                if (boxFillRatio > 0.96 && coverage > 0.90) {
                    return resolve({
                        isValid: false,
                        category: null,
                        confidence: 0,
                        title: '服の形状が認識できません',
                        desc: '四角い写真や背景が検出されました。アウター・トップス・ボトムス・靴・帽子の写真を選択してください。'
                    });
                }

                // 左右対称性スコアを計算（正面撮影の服は 0.72〜0.95 と高く、横向き靴は 0.35〜0.62 と低い）
                let symMatch = 0;
                let symUnion = 0;
                for (let y = minY; y <= maxY; y++) {
                    for (let dx = 0; dx < boxW; dx++) {
                        const lx = minX + dx;
                        const rx = maxX - dx;
                        const aFg = mask[y * cw + lx];
                        const bFg = mask[y * cw + rx];
                        if (aFg || bFg) {
                            symUnion++;
                            if (aFg && bFg) symMatch++;
                        }
                    }
                }
                const symmetry = symUnion > 0 ? (symMatch / symUnion) : 0.5;

                // 縦10スライスで幅分布・股下（左右2脚の分離）・袖の張り出しを解析します
                const sliceH = boxH / 10.0;
                const sliceWidths = [];
                const sliceHasCenterGap = [];
                let crotchSlices = 0;
                let maxSliceIdx = 0;
                let maxSliceWidth = 0;

                for (let s = 0; s < 10; s++) {
                    const sy1 = Math.floor(minY + s * sliceH);
                    const sy2 = Math.min(ch, Math.floor(minY + (s + 1) * sliceH));
                    let rowCount = 0;
                    const colPresent = new Uint8Array(boxW);

                    for (let dx = 0; dx < boxW; dx++) {
                        const x = minX + dx;
                        for (let y = sy1; y < sy2; y++) {
                            if (mask[y * cw + x]) {
                                colPresent[dx] = 1;
                                rowCount++;
                                break;
                            }
                        }
                    }

                    // 1pxのノイズを無視しつつ、中央付近にしっかりした隙間（幅の6%以上）があり左右両側に前景があるか判定します
                    const minGapCols = Math.max(3, Math.round(boxW * 0.06));
                    const midStart = Math.floor(boxW * 0.35);
                    const midEnd = Math.ceil(boxW * 0.65);
                    let maxCenterEmptyRun = 0;
                    let curEmptyRun = 0;
                    for (let dx = midStart; dx < midEnd; dx++) {
                        if (!colPresent[dx]) {
                            curEmptyRun++;
                            if (curEmptyRun > maxCenterEmptyRun) maxCenterEmptyRun = curEmptyRun;
                        } else {
                            curEmptyRun = 0;
                        }
                    }
                    let hasLeft = false, hasRight = false;
                    for (let dx = 0; dx < midStart; dx++) if (colPresent[dx]) { hasLeft = true; break; }
                    for (let dx = midEnd; dx < boxW; dx++) if (colPresent[dx]) { hasRight = true; break; }
                    const hasCrotchGap = (hasLeft && hasRight && maxCenterEmptyRun >= minGapCols);
                    sliceHasCenterGap.push(hasCrotchGap);

                    const wRatio = rowCount / boxW;
                    sliceWidths.push(wRatio);
                    if (wRatio > maxSliceWidth) {
                        maxSliceWidth = wRatio;
                        maxSliceIdx = s;
                    }
                    if (hasCrotchGap && s >= 5) {
                        crotchSlices++;
                    }
                }

                const topW = (sliceWidths[0] + sliceWidths[1]) / 2;
                const shoulderW = (sliceWidths[1] + sliceWidths[2] + sliceWidths[3]) / 3;
                const midW = (sliceWidths[4] + sliceWidths[5]) / 2;
                const bottomW = (sliceWidths[8] + sliceWidths[9]) / 2;
                const topIsConnected = !sliceHasCenterGap[1] && !sliceHasCenterGap[2];

                // 1) 上部30%の水平重心（topCentroidX: 0〜1）を計測
                //    ・パーカーのフードや服の襟元は中央付近（0.36〜0.64）に集中
                //    ・横向き靴の履き口・かかとは左右どちらかに大きく偏る（<0.35 または >0.65）
                let topXSum = 0;
                let topXCnt = 0;
                const topLimitY = Math.round(minY + boxH * 0.30);
                for (let y = minY; y <= topLimitY; y++) {
                    for (let x = minX; x <= maxX; x++) {
                        if (mask[y * cw + x]) {
                            topXSum += (x - minX) / boxW;
                            topXCnt++;
                        }
                    }
                }
                const topCentroidX = topXCnt > 0 ? (topXSum / topXCnt) : 0.5;

                // 2) 身頃中央（x: 35%〜65%, y: 25%〜75%）の詰まり率（torsoFill: 0〜1）を計測
                //    ・パーカー・トップス・アウターは身頃中央がぎっしり布で埋まっている（0.72〜1.00）
                //    ・左右2足の靴は中央に縦の隙間があり極端に低い（<0.45）
                let torsoHit = 0;
                let torsoTotal = 0;
                const tx1 = Math.round(minX + boxW * 0.35);
                const tx2 = Math.round(minX + boxW * 0.65);
                const ty1 = Math.round(minY + boxH * 0.25);
                const ty2 = Math.round(minY + boxH * 0.75);
                for (let y = ty1; y <= ty2; y++) {
                    for (let x = tx1; x <= tx2; x++) {
                        torsoTotal++;
                        if (mask[y * cw + x]) torsoHit++;
                    }
                }
                const torsoFill = torsoTotal > 0 ? (torsoHit / torsoTotal) : 0;

                // 正面撮影の「中央に頭/襟/フードがあり身頃がしっかり詰まった服」かを判定するガードフラグ
                const isCenteredSolidGarment = (
                    aspectRatio >= 0.72 &&
                    torsoFill >= 0.68 &&
                    topCentroidX >= 0.34 &&
                    topCentroidX <= 0.66
                );

                // パーカー（フーディ）特有のシルエット判定：上部中央にフードの山があり、中段で肩・袖に広がり、身頃が詰まっている
                const isHoodieLikeShape = (
                    isCenteredSolidGarment &&
                    crotchSlices <= 1 &&
                    aspectRatio >= 0.78 &&
                    aspectRatio <= 1.60 &&
                    sliceWidths[0] < 0.60 &&
                    midW >= 0.58 &&
                    torsoFill >= 0.75
                );

                // 中央縦ライン解析：「連続した1本のジッパー（OUTER）」か「点在する2Dボタン粒（TOPS）」かを識別します
                const centerX = Math.round(minX + boxW * 0.5);
                const yStartP = Math.round(minY + boxH * 0.18);
                const yEndP = Math.round(minY + boxH * 0.88);
                const centerDiffs = [];
                const dotScores = [];
                let sideTexSum = 0;
                let sideTexCnt = 0;

                for (let y = yStartP; y < yEndP; y++) {
                    const xL = Math.max(minX, centerX - 7);
                    const xR = Math.min(maxX, centerX + 7);
                    const iL = (y * cw + xL) * 4;
                    const iR = (y * cw + xR) * 4;
                    if (!mask[y * cw + xL] || !mask[y * cw + xR]) {
                        centerDiffs.push(0);
                        dotScores.push(0);
                        continue;
                    }
                    const refR = (data[iL] + data[iR]) / 2;
                    const refG = (data[iL + 1] + data[iR + 1]) / 2;
                    const refB = (data[iL + 2] + data[iR + 2]) / 2;

                    const yU = Math.max(minY, y - 5);
                    const yD = Math.min(maxY, y + 5);
                    const hasVRef = !!(mask[yU * cw + centerX] && mask[yD * cw + centerX]);
                    const iU = (yU * cw + centerX) * 4;
                    const iD = (yD * cw + centerX) * 4;
                    const vRefR = (data[iU] + data[iD]) / 2;
                    const vRefG = (data[iU + 1] + data[iD + 1]) / 2;
                    const vRefB = (data[iU + 2] + data[iD + 2]) / 2;

                    let bestCenterDiff = 0;
                    let bestDotDiff = 0;
                    for (let dx = -2; dx <= 2; dx++) {
                        const cx = Math.max(minX, Math.min(maxX, centerX + dx));
                        if (!mask[y * cw + cx]) continue;
                        const ic = (y * cw + cx) * 4;
                        const dh_ = Math.abs(data[ic] - refR) + Math.abs(data[ic + 1] - refG) + Math.abs(data[ic + 2] - refB);
                        if (dh_ > bestCenterDiff) bestCenterDiff = dh_;
                        if (hasVRef) {
                            const dv_ = Math.abs(data[ic] - vRefR) + Math.abs(data[ic + 1] - vRefG) + Math.abs(data[ic + 2] - vRefB);
                            // 2D粒スコア＝左右差と上下差の最小値（縦一本のジッパーは上下差が小さいため低く、ボタン粒だけ高く反応する）
                            const d2 = Math.min(dh_, dv_);
                            if (d2 > bestDotDiff) bestDotDiff = d2;
                        }
                    }
                    centerDiffs.push(bestCenterDiff);
                    dotScores.push(bestDotDiff);

                    // 比較用：中央から離れた脇側の通常生地テクスチャ量（ニットの編み目と本物のジッパーを区別するため）
                    const sL1 = Math.max(minX, centerX - 16);
                    const sL2 = Math.max(minX, centerX - 12);
                    if (mask[y * cw + sL1] && mask[y * cw + sL2]) {
                        const i1 = (y * cw + sL1) * 4;
                        const i2 = (y * cw + sL2) * 4;
                        sideTexSum += Math.abs(data[i1] - data[i2]) + Math.abs(data[i1 + 1] - data[i2 + 1]) + Math.abs(data[i1 + 2] - data[i2 + 2]);
                        sideTexCnt++;
                    }
                }

                const centerPlacketScore = centerDiffs.length > 10
                    ? (centerDiffs.reduce((a, b) => a + b, 0) / centerDiffs.length)
                    : 0;
                const sideFabricTexture = sideTexCnt > 10 ? (sideTexSum / sideTexCnt) : 20;
                const zipRows = centerDiffs.filter(v => v >= 42).length;
                const zipContinuityRatio = centerDiffs.length > 0 ? (zipRows / centerDiffs.length) : 0;

                // 2Dボタン粒検出：同色系の小さなボタンでも「左右＋上下の両方から浮いた点」が3個以上あれば検出します
                const meanDot = dotScores.length > 0 ? (dotScores.reduce((a, b) => a + b, 0) / dotScores.length) : 0;
                const dotThresh = Math.max(16, meanDot * 1.48);
                let buttonShortPeaks = 0;
                let inPeak = false;
                let peakLen = 0;
                for (let i = 0; i < dotScores.length; i++) {
                    if (dotScores[i] >= dotThresh) {
                        if (!inPeak) { inPeak = true; peakLen = 1; }
                        else peakLen++;
                    } else if (inPeak) {
                        if (peakLen >= 1 && peakLen <= 8) buttonShortPeaks++;
                        inPeak = false;
                        peakLen = 0;
                    }
                }
                if (inPeak && peakLen >= 1 && peakLen <= 8) buttonShortPeaks++;

                // 連続した1本の明確なジッパー（全高の85%以上に途切れず強い縦線があり、周囲生地の模様より明確に強い）
                // ※シャツの前立て（同じ布の折り目）やボタン列をジッパーと誤認しないよう厳格化
                const hasContinuousZipper = (
                    isCenteredSolidGarment &&
                    crotchSlices <= 1 &&
                    zipContinuityRatio >= 0.85 &&
                    centerPlacketScore >= Math.max(80, sideFabricTexture * 1.6)
                );

                // ボタン列（連続ジッパーではなく、中央縦ラインに独立した2Dボタン粒が3個以上並んでいる）
                const hasButtonRow = (
                    isCenteredSolidGarment &&
                    crotchSlices <= 1 &&
                    !hasContinuousZipper &&
                    buttonShortPeaks >= 3
                );

                const scores = {
                    BOTTOMS: 10,
                    SHOES: 10,
                    HAT: 10,
                    TOPS: 10,
                    OUTER: 10
                };

                // --- 1. BOTTOMS（パンツ・スラックス・スカート） ---
                if (crotchSlices >= 2 && topIsConnected) scores.BOTTOMS += 65;
                else if (crotchSlices === 1 && aspectRatio >= 1.38 && topIsConnected) scores.BOTTOMS += 35;
                if (aspectRatio >= 1.45 && topW <= 0.78) scores.BOTTOMS += 30;
                if (aspectRatio >= 1.60) scores.BOTTOMS += 20;

                // --- 2. TOPS（ボタンシャツ・デニムシャツ・カーディガン・パーカー・Tシャツ・ニット） ---
                // 通常丈（aspectRatio <= 1.48）で連続ジッパーが無い上半身服は、基本 TOPS を優先します
                if (aspectRatio >= 0.70 && aspectRatio <= 1.48 && crotchSlices <= 1) scores.TOPS += 42;
                if (isCenteredSolidGarment && crotchSlices <= 1) scores.TOPS += 38;
                if (symmetry >= 0.65 && shoulderW >= 0.55) scores.TOPS += 25;
                if (shoulderW > bottomW + 0.08 && crotchSlices <= 1) scores.TOPS += 15;
                if (isHoodieLikeShape && !hasContinuousZipper) scores.TOPS += 25;
                // ジッパーではなくボタンがある服は確実にトップスとして扱います
                if (hasButtonRow && aspectRatio < 1.52) {
                    scores.TOPS += 55;
                    scores.OUTER -= 35;
                }

                // --- 3. OUTER（明確な連続ジッパー付きアウター・ロングコート・ブルゾン） ---
                if (isCenteredSolidGarment && crotchSlices <= 1) scores.OUTER += 20;
                if (aspectRatio >= 1.52 && aspectRatio <= 2.3 && crotchSlices === 0) scores.OUTER += 75; // ロングコート丈
                // 明確な連続ジッパーがある服はアウターとして強く加点します
                if (hasContinuousZipper) {
                    scores.OUTER += 75;
                    scores.TOPS -= 15;
                }
                if (isHoodieLikeShape && hasContinuousZipper) {
                    scores.OUTER += 25;
                }

                // --- 4. SHOES（靴・スニーカー・ブーツ：横長・片側偏り・平底など明確な靴形状のみ加点し、正面の服は完全除外） ---
                if (!isCenteredSolidGarment) {
                    if (aspectRatio <= 0.70 && bottomW >= 0.72 && topW <= 0.62) scores.SHOES += 52;
                    if ((topCentroidX < 0.36 || topCentroidX > 0.64) && aspectRatio <= 0.85 && bottomW > topW + 0.16) scores.SHOES += 42;
                    if (symmetry < 0.58 && aspectRatio <= 0.90) scores.SHOES += 22;
                } else {
                    // 中央にフード・襟があり身頃が詰まった服シルエットは絶対に靴ではないため強く減点します
                    scores.SHOES -= 85;
                }

                // --- 5. HAT（キャップ・ハット・ニット帽） ---
                if (aspectRatio >= 0.40 && aspectRatio <= 0.85 && crotchSlices === 0) scores.HAT += 25;
                if (sliceWidths[0] < 0.42 && sliceWidths[2] > 0.62 && symmetry >= 0.65 && aspectRatio <= 0.86) scores.HAT += 45;
                if (aspectRatio > 0.90 || isHoodieLikeShape) scores.HAT -= 35;

                // --- 6. ファイル名ヒント（ボタン・シャツ系はTOPS、ジッパー・ジャケット・コート系はOUTERへ誘導） ---
                const fn = String(fileNameHint || '').toLowerCase();
                if (fn) {
                    if (fn.match(/button|cardigan|shirt|polo|blouse|henley|chambray|oxford|ボタン|カーディガン|シャツ|ポロ|ブラウス|ヘンリー|オックスフォード/)) {
                        scores.TOPS += 75;
                    } else if (fn.match(/zip|zipper|coat|jacket|outer|blouson|trench|down|vest|ジップ|チャック|コート|ジャケット|アウター|ブルゾン|ダウン|トレンチ/)) {
                        scores.OUTER += 70;
                    } else if (fn.match(/hoodie|parka|sweat|knit|sweater|tops|tshirt|t-shirt|パーカー|フーディ|スウェット|ニット|セーター|トップス|カットソー|トレーナー/)) {
                        scores.TOPS += 65;
                    } else if (fn.match(/pant|jean|denim|slack|trouser|skirt|bottom|short|chino|パンツ|ジーンズ|デニム|スラックス|スカート|ボトムス|チノ/)) {
                        scores.BOTTOMS += 65;
                    } else if (fn.match(/shoe|sneaker|boot|loafer|sandal|heel|靴|シューズ|スニーカー|ブーツ|ローファー|サンダル/)) {
                        scores.SHOES += 65;
                    } else if (fn.match(/hat|cap|beanie|beret|帽子|キャップ|ハット|ニット帽/)) {
                        scores.HAT += 65;
                    }
                }

                // --- 7. 白背景Canvasに対する MobileNet AI推論（各カテゴリ最大1件の最高スコアのみ採用） ---
                let isNonClothingAi = false;
                let mnDebug = [];
                try {
                    // 【関数呼出】getMobileNetModel()：画像分類AIモデル（MobileNet）を初回のみロードして取得する
                    const model = await getMobileNetModel();
                    if (model) {
                        const predictions = await model.classify(mnCanvas, 5);
                        if (predictions && predictions.length > 0) {
                            mnDebug = predictions.map(p => `${p.className}(${Math.round(p.probability * 100)}%)`);
                            const top = predictions[0];
                            const topLabel = (top.className || '').toLowerCase();

                            const nonClothingKeywords = [
                                'dog', 'cat', 'bird', 'animal', 'pizza', 'sandwich', 'burger', 'food',
                                'car', 'vehicle', 'truck', 'traffic', 'computer', 'laptop', 'cellular',
                                'phone', 'book', 'bottle', 'cup', 'mug', 'desk', 'chair', 'table'
                            ];
                            for (const kw of nonClothingKeywords) {
                                if (topLabel.includes(kw) && top.probability > 0.35) {
                                    isNonClothingAi = true;
                                    break;
                                }
                            }

                            // ImageNetには「ボタンダウンシャツ」クラスが無く lab coat / suit / jean 等と誤判定しやすいため、
                            // 連続ジッパーなし＆通常丈（<1.50）の場合はボタンシャツ類を TOPS として正しく保護します
                            const mnCatMax = { BOTTOMS: 0, SHOES: 0, HAT: 0, TOPS: 0, OUTER: 0 };
                            predictions.forEach((pred, idx) => {
                                const lbl = (pred.className || '').toLowerCase();
                                const prob = pred.probability || 0;
                                if (prob < 0.08) return;
                                const weight = Math.round(Math.min(75, Math.max(18, prob * 95)) * (idx === 0 ? 1.0 : 0.72));

                                if (lbl.match(/running shoe|shoe|sneaker|boot|loafer|sandal|clog|cleat|slipper/)) {
                                    if (!isCenteredSolidGarment || prob >= 0.65) {
                                        mnCatMax.SHOES = Math.max(mnCatMax.SHOES, weight);
                                    }
                                } else if (lbl.match(/hat|cap|bonnet|beret|helmet|sombrero|mortarboard|beanie/)) {
                                    if (!isHoodieLikeShape || prob >= 0.65) {
                                        mnCatMax.HAT = Math.max(mnCatMax.HAT, weight);
                                    }
                                } else if (lbl.match(/jean|pant|trouser|skirt|miniskirt|overskirt|shorts|swimming trunks|sarong/)) {
                                    // デニムシャツが "jean, denim" と出ても、股下なし＆通常丈ならボトムスにしません
                                    if (crotchSlices >= 1 || aspectRatio >= 1.48) {
                                        mnCatMax.BOTTOMS = Math.max(mnCatMax.BOTTOMS, weight);
                                    } else {
                                        mnCatMax.TOPS = Math.max(mnCatMax.TOPS, Math.round(weight * 0.6));
                                    }
                                } else if (lbl.match(/cardigan|sweatshirt|jersey|t-shirt|shirt|sweater|hoodie|pullover|polo|vest|maillot|blouse|pajama|apron|wool|velvet|gown|dress/)) {
                                    mnCatMax.TOPS = Math.max(mnCatMax.TOPS, weight);
                                } else if (lbl.match(/lab coat|suit|blazer/)) {
                                    // 襟付きボタンシャツは ImageNet で lab coat / suit になりやすいため、ジッパー無し＆通常丈なら TOPS 扱い
                                    if (hasContinuousZipper || aspectRatio >= 1.52) {
                                        mnCatMax.OUTER = Math.max(mnCatMax.OUTER, weight);
                                    } else {
                                        mnCatMax.TOPS = Math.max(mnCatMax.TOPS, Math.round(weight * 0.8));
                                    }
                                } else if (lbl.match(/trench|overcoat|fur coat|coat|jacket|parka|windbreaker|cloak|cape|poncho|bulletproof vest|kimono|abaya|academic gown/)) {
                                    if (hasButtonRow && !hasContinuousZipper && aspectRatio < 1.52) {
                                        // ボタン付き通常丈シャツは OUTER へ誤爆させない
                                        mnCatMax.OUTER = Math.max(mnCatMax.OUTER, Math.round(weight * 0.25));
                                    } else {
                                        mnCatMax.OUTER = Math.max(mnCatMax.OUTER, weight);
                                    }
                                }
                            });
                            Object.keys(mnCatMax).forEach(k => { scores[k] += mnCatMax[k]; });
                        }
                    }
                } catch (e) {
                    console.warn('AIモデル判定スキップ:', e);
                }

                console.log('🔍 [AI形状判定]', {
                    fileNameHint,
                    trueAspect: Number(aspectRatio.toFixed(2)),
                    symmetry: Number(symmetry.toFixed(2)),
                    topCentroidX: Number(topCentroidX.toFixed(2)),
                    torsoFill: Number(torsoFill.toFixed(2)),
                    hasContinuousZipper,
                    hasButtonRow,
                    zipContinuityRatio: Number(zipContinuityRatio.toFixed(2)),
                    buttonShortPeaks,
                    centerPlacketScore: Math.round(centerPlacketScore),
                    sideFabricTexture: Math.round(sideFabricTexture),
                    mobileNet: mnDebug,
                    scores
                });

                if (isNonClothingAi) {
                    return resolve({
                        isValid: false,
                        category: null,
                        confidence: 0,
                        title: 'ファッションアイテムではありません',
                        desc: '服や靴、帽子の写真ではありません。アウター、トップス、ボトムス、靴、帽子を撮影または選択してください。'
                    });
                }

                let bestCategory = 'TOPS';
                let highestScore = -1;
                for (const cat in scores) {
                    if (scores[cat] > highestScore) {
                        highestScore = scores[cat];
                        bestCategory = cat;
                    }
                }

                if (highestScore < 40) {
                    return resolve({
                        isValid: false,
                        category: null,
                        confidence: 0,
                        title: '服の形状が特定できません',
                        desc: 'アウター、ボトムス、トップス、靴、帽子のいずれかの形状がはっきりわかる写真をご使用ください。'
                    });
                }

                // 定数 catNames を宣言し、値（{）をセットします
                const catNames = {
                    // オブジェクトの 'OUTER' プロパティ値を設定します
                    OUTER: 'アウター (コート/ジャケット形状)',
                    // オブジェクトの 'BOTTOMS' プロパティ値を設定します
                    BOTTOMS: 'ボトムス (パンツ/スラックス形状)',
                    // オブジェクトの 'TOPS' プロパティ値を設定します
                    TOPS: 'トップス (Tシャツ/スウェット形状)',
                    // オブジェクトの 'SHOES' プロパティ値を設定します
                    SHOES: '靴 (スニーカー/シューズ形状)',
                    // オブジェクトの 'HAT' プロパティ値を設定します
                    HAT: '帽子 (キャップ/ハット形状)'
                };

                // 定数 confidence を宣言し、値（Math.min(99, Math.max(82, Math.round(h…）をセットします
                const confidence = Math.min(99, Math.max(82, Math.round(highestScore * 0.95)));

                // 前景ピクセルごとの色相・彩度・クロマ（RGB差）投票で代表カラーを高精度検出します
                // （単純なRGB平均だと水色シャツや柄物・白いハイライト混在の服が白やグレーに誤判定されるため、ピクセル単位で投票集計します）
                const colorVotes = {
                    BLACK: 0, WHITE: 0, CHARCOAL: 0, GREY: 0,
                    NAVY: 0, BLUE: 0, BEIGE: 0, BROWN: 0,
                    GREEN: 0, RED: 0, PINK: 0, PURPLE: 0, YELLOW: 0
                };
                const colorLabelMap = {
                    BLACK: 'BLACK (ブラック・黒)',
                    WHITE: 'WHITE (ホワイト・白)',
                    CHARCOAL: 'CHARCOAL (チャコール・濃灰)',
                    GREY: 'GREY (グレー・灰)',
                    NAVY: 'NAVY (ネイビー・紺)',
                    BLUE: 'BLUE (ブルー・青・水色)',
                    BEIGE: 'BEIGE (ベージュ・生成)',
                    BROWN: 'BROWN (ブラウン・茶)',
                    GREEN: 'GREEN (グリーン・カーキ)',
                    RED: 'RED (レッド・ワイン)',
                    PINK: 'PINK (ピンク)',
                    PURPLE: 'PURPLE (パープル・紫)',
                    YELLOW: 'YELLOW (イエロー・黄)'
                };

                for (let y = minY; y <= maxY; y++) {
                    for (let x = minX; x <= maxX; x++) {
                        if (!mask[y * cw + x]) continue;
                        const pIdx = (y * cw + x) * 4;
                        const pa = data[pIdx + 3];
                        // 半透明のエッジにじみピクセルは色誤差の原因になるため除外します
                        if (isAlreadyTransparent && pa < 120) continue;

                        const pr = data[pIdx];
                        const pg = data[pIdx + 1];
                        const pb = data[pIdx + 2];
                        const maxC = Math.max(pr, pg, pb);
                        const minC = Math.min(pr, pg, pb);
                        const chroma = maxC - minC; // 0〜255 の色味強さ

                        const rf = pr / 255, gf = pg / 255, bf = pb / 255;
                        const cMax = maxC / 255, cMin = minC / 255;
                        let h = 0, s = 0, l = (cMax + cMin) / 2;
                        if (cMax !== cMin) {
                            const d = cMax - cMin;
                            s = l > 0.5 ? d / (2 - cMax - cMin) : d / (cMax + cMin);
                            if (cMax === rf) h = ((gf - bf) / d + (gf < bf ? 6 : 0)) / 6;
                            else if (cMax === gf) h = ((bf - rf) / d + 2) / 6;
                            else h = ((rf - gf) / d + 4) / 6;
                        }
                        const hue = h * 360;
                        const sat = s * 100;
                        const light = l * 100;

                        let bucket = 'GREY';
                        let voteWeight = 1.0;

                        if (light < 16 || maxC < 42) {
                            bucket = 'BLACK';
                        } else if (chroma < 16 && !(pb - pr >= 12 && hue >= 180 && hue <= 255)) {
                            // ほぼ無彩色（R≒G≒B）のピクセルのみ白・グレー・チャコールへ投票
                            if (light >= 82) {
                                bucket = 'WHITE';
                                voteWeight = 0.85; // 白い光沢・ボタンに引っ張られすぎないよう少し抑える
                            } else if (light >= 44) {
                                bucket = 'GREY';
                            } else {
                                bucket = 'CHARCOAL';
                            }
                        } else {
                            // 有彩色（淡い水色・ベージュ・カーキ・ワイン等も確実に色として認識します）
                            voteWeight = 1.35;
                            if (hue >= 175 && hue <= 258) {
                                bucket = (light < 32) ? 'NAVY' : 'BLUE';
                            } else if (hue >= 75 && hue < 175) {
                                bucket = 'GREEN';
                            } else if (hue >= 45 && hue < 75) {
                                if (light > 68 && sat < 55) bucket = 'BEIGE';
                                else if (light < 42) bucket = 'BROWN';
                                else bucket = (sat >= 42) ? 'YELLOW' : 'BEIGE';
                            } else if (hue >= 14 && hue < 45) {
                                bucket = (light <= 46) ? 'BROWN' : 'BEIGE';
                            } else if (hue >= 325 || hue < 14) {
                                bucket = (light > 68 && sat < 75) ? 'PINK' : 'RED';
                            } else {
                                bucket = 'PURPLE';
                            }
                        }
                        colorVotes[bucket] += voteWeight;
                    }
                }

                let detectedColor = 'BLACK';
                let bestColorVotes = -1;
                Object.keys(colorVotes).forEach(cKey => {
                    if (colorVotes[cKey] > bestColorVotes) {
                        bestColorVotes = colorVotes[cKey];
                        detectedColor = cKey;
                    }
                });
                const detectedColorLabel = colorLabelMap[detectedColor] || 'OTHER (その他)';
                console.log('🎨 [AIカラー判定]', { detectedColor, detectedColorLabel, colorVotes });

                // 最終結果を resolve() に渡して非同期 Promise を完了させます
                resolve({
                    // 有効なファッションアイテム画像として許可するかどうかの真偽値
                    isValid: true,
                    // 部位カテゴリ（OUTER / TOPS / BOTTOMS / HAT / SHOES）
                    category: bestCategory,
                    // AI 形状判定の信頼度スコア（%）
                    confidence: confidence,
                    // AI 検出カラー
                    color: detectedColor,
                    // AI 検出カラー表示ラベル
                    colorLabel: detectedColorLabel,
                    // モーダル見出しまたはコーデ保存タイトル
                    title: `✨ AI形状認識: ${catNames[bestCategory]}`,
                    // 画面に表示する補足説明文
                    desc: `マイクローゼットに登録可能です。カテゴリとカラー（${detectedColorLabel}）を自動判定しました。`
                });

                // try ブロック内で通信エラーや例外が発生したときに受け止めて安全に処理する catch ブロックです
            } catch (err) {
                // 開発者ツール(F12)のコンソールへデバッグ／エラーログを記録します
                console.error('形状解析エラー:', err);
                // 最終結果を resolve() に渡して非同期 Promise を完了させます
                resolve({
                    // 有効なファッションアイテム画像として許可するかどうかの真偽値
                    isValid: true,
                    // 部位カテゴリ（OUTER / TOPS / BOTTOMS / HAT / SHOES）
                    category: 'TOPS',
                    // AI 形状判定の信頼度スコア（%）
                    confidence: 80,
                    // AI 検出カラー
                    color: 'BLACK',
                    colorLabel: 'BLACK (ブラック・黒)',
                    // モーダル見出しまたはコーデ保存タイトル
                    title: '✨ 形状解析完了',
                    // 画面に表示する補足説明文
                    desc: 'マイクローゼットに登録可能です。'
                });
            }
        };

        // 変数・配列項目 img.onerror の値を更新・計算します
        img.onerror = () => {
            // 最終結果を resolve() に渡して非同期 Promise を完了させます
            resolve({
                // 有効なファッションアイテム画像として許可するかどうかの真偽値
                isValid: false,
                // 部位カテゴリ（OUTER / TOPS / BOTTOMS / HAT / SHOES）
                category: null,
                // AI 形状判定の信頼度スコア（%）
                confidence: 0,
                // モーダル見出しまたはコーデ保存タイトル
                title: '画像の読み込みに失敗しました',
                // 画面に表示する補足説明文
                desc: '有効な画像ファイルを選択してください。'
            });
        };

        // 条件（typeof source === 'string'）が成り立つか判定し、該当する場合の処理を実行します
        if (typeof source === 'string') {
            // 変数・配列項目 img.src の値を更新・計算します
            img.src = source;
            // 前の if が偽で、かつ（source instanceof Blob）を満たす場合の別条件分岐です
        } else if (source instanceof Blob) {
            // 変数・配列項目 img.src の値を更新・計算します
            img.src = URL.createObjectURL(source);
            // 上記の if 条件に当てはまらなかった場合の分岐処理です
        } else {
            // 最終結果を resolve() に渡して非同期 Promise を完了させます
            resolve({
                // 有効なファッションアイテム画像として許可するかどうかの真偽値
                isValid: false,
                // 部位カテゴリ（OUTER / TOPS / BOTTOMS / HAT / SHOES）
                category: null,
                // AI 形状判定の信頼度スコア（%）
                confidence: 0,
                // モーダル見出しまたはコーデ保存タイトル
                title: '無効な画像データです',
                // 画面に表示する補足説明文
                desc: '画像を選択してください。'
            });
        }
    });
}


// 写真選択後の背景透過パイプライン：AI切抜→プレビュー反映→形状認識による自動カテゴリセットを順次実行します
async function processClosetImageWithAi(source) {
    // 通信失敗や処理エラーで画面が止まらないよう try ブロックで監視開始します
    try {
        // 定数 blob を宣言し、値（await runAiBackgroundRemoval(source)）をセットします
        // 【関数呼出】runAiBackgroundRemoval()：ブラウザAIまたはエッジ透過で服の写真の背景を透明に切り抜く
        const blob = await runAiBackgroundRemoval(source);
        // 選択された画像ファイルをブラウザメモリ内 DataURL へ変換するための FileReader を生成します
        const reader = new FileReader();
        // 変数・配列項目 reader.onload の値を更新・計算します
        reader.onload = async function (evt) {
            // 変数・配列項目 currentClosetUploadDataUrl の値を更新・計算します
            currentClosetUploadDataUrl = evt.target.result;
            // 変数・配列項目 isCurrentUploadTransparent の値を更新・計算します
            isCurrentUploadTransparent = true;
            // 【関数呼出】updateClosetPreviewUI()：モーダル内の服プレビュー画像とAI透過ボタン表示を最新に更新する
            updateClosetPreviewUI(currentClosetUploadDataUrl, true);
            // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
            showToastNotification('✨ AIが服の背景を綺麗に切り抜きました！');

            // 【関数呼出】updateAiDiagnosisUI()：モーダル内のAI診断ステータス表示（解析中／成功／エラー）を書き換える
            updateAiDiagnosisUI(null, true);
            // 変数・配列項目 currentAiAnalysisResult の値を更新・計算します
            // 【関数呼出】analyzeClothingItemShape()：背景除去後の服シルエットとAI推論で服の種類と不正画像かを判定する
            currentAiAnalysisResult = await analyzeClothingItemShape(currentClosetUploadDataUrl);
            // 【関数呼出】updateAiDiagnosisUI()：モーダル内のAI診断ステータス表示（解析中／成功／エラー）を書き換える
            updateAiDiagnosisUI(currentAiAnalysisResult, false);
        };
        // 選択ファイルをブラウザ内でそのまま画像表示できる DataURL 文字列へ非同期変換開始します
        reader.readAsDataURL(blob);
        // try ブロック内で通信エラーや例外が発生したときに受け止めて安全に処理する catch ブロックです
    } catch (err) {
        // 開発者ツール(F12)のコンソールへデバッグ／エラーログを記録します
        console.warn('AI背景削除に失敗、元画像を使用:', err);
        // 変数・配列項目 currentClosetUploadDataUrl の値を更新・計算します
        currentClosetUploadDataUrl = originalClosetUploadDataUrl;
        // 変数・配列項目 isCurrentUploadTransparent の値を更新・計算します
        isCurrentUploadTransparent = false;
        // 【関数呼出】updateClosetPreviewUI()：モーダル内の服プレビュー画像とAI透過ボタン表示を最新に更新する
        updateClosetPreviewUI(currentClosetUploadDataUrl, false);
        // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
        showToastNotification('AI背景切り抜きをスキップし、元の写真を設定しました');

        // 【関数呼出】updateAiDiagnosisUI()：モーダル内のAI診断ステータス表示（解析中／成功／エラー）を書き換える
        updateAiDiagnosisUI(null, true);
        // 変数・配列項目 currentAiAnalysisResult の値を更新・計算します
        // 【関数呼出】analyzeClothingItemShape()：背景除去後の服シルエットとAI推論で服の種類と不正画像かを判定する
        currentAiAnalysisResult = await analyzeClothingItemShape(currentClosetUploadDataUrl);
        // 【関数呼出】updateAiDiagnosisUI()：モーダル内のAI診断ステータス表示（解析中／成功／エラー）を書き換える
        updateAiDiagnosisUI(currentAiAnalysisResult, false);
    }
}


// サンプルプリセットチップ（黒キャップ・白スニーカー等）が選ばれたときにフォームへ名前・カテゴリ・画像を自動セットします
function selectPresetImage(presetKey, presetName) {
    // 定数 preset を宣言し、値（PRESET_CLOSET_PRESETS[presetKey]）をセットします
    const preset = PRESET_CLOSET_PRESETS[presetKey];
    // 条件（!preset）が成り立つか判定し、該当する場合の処理を実行します
    if (!preset) return;

    // 変数・配列項目 originalClosetUploadDataUrl の値を更新・計算します
    originalClosetUploadDataUrl = preset.image;
    // 変数・配列項目 currentClosetUploadDataUrl の値を更新・計算します
    currentClosetUploadDataUrl = preset.image;
    // 変数・配列項目 isCurrentUploadTransparent の値を更新・計算します
    isCurrentUploadTransparent = false;

    // 【関数呼出】updateClosetPreviewUI()：モーダル内の服プレビュー画像とAI透過ボタン表示を最新に更新する
    updateClosetPreviewUI(preset.image, false);

    // HTML 要素 #closet-item-name を取得して変数 nameInput に格納します
    const nameInput = document.getElementById('closet-item-name');
    // 条件（nameInput）が成り立つか判定し、該当する場合の処理を実行します
    if (nameInput) nameInput.value = preset.name;

    // CSS セレクタに最初に一致した HTML 要素を取得して変数 catRadio に入れます
    const catRadio = document.querySelector(`input[name="closet_category"][value="${preset.category}"]`);
    // 条件（catRadio）が成り立つか判定し、該当する場合の処理を実行します
    if (catRadio) catRadio.checked = true;

    // HTML 要素 #closet-item-color を取得して変数 colorSelect に格納します
    const colorSelect = document.getElementById('closet-item-color');
    // 条件（colorSelect）が成り立つか判定し、該当する場合の処理を実行します
    if (colorSelect) colorSelect.value = preset.color;

    // HTML 要素 #closet-item-season を取得して変数 seasonSelect に格納します
    const seasonSelect = document.getElementById('closet-item-season');
    // 条件（seasonSelect）が成り立つか判定し、該当する場合の処理を実行します
    if (seasonSelect) seasonSelect.value = preset.season;

    // 変数・配列項目 currentAiAnalysisResult の値を更新・計算します
    currentAiAnalysisResult = {
        // 有効なファッションアイテム画像として許可するかどうかの真偽値
        isValid: true,
        // 部位カテゴリ（OUTER / TOPS / BOTTOMS / HAT / SHOES）
        category: preset.category,
        // AI 形状判定の信頼度スコア（%）
        confidence: 100,
        // モーダル見出しまたはコーデ保存タイトル
        title: `✨ クイック写真: ${preset.name}`,
        // 画面に表示する補足説明文
        desc: '公式アイテムとしてマイクローゼットに登録可能です。'
    };
    // 【関数呼出】updateAiDiagnosisUI()：モーダル内のAI診断ステータス表示（解析中／成功／エラー）を書き換える
    updateAiDiagnosisUI(currentAiAnalysisResult, false);
}


// ==========================================================================
//  6-B. チャック・襟元の隙間くり抜き／消しゴム・定規・ガード板エディタ
// ==========================================================================
// エディタ用のキャンバス要素
let cutoutCanvas = null;
let cutoutCtx = null;
// 定規ガイドプレビュー用Canvas
let cutoutGuideCanvas = null;
let cutoutGuideCtx = null;
// 編集履歴スタック（Undo用）
let cutoutHistory = [];
// 現在選択中のツール（'eraser', 'line-eraser'）
let currentCutoutTool = 'eraser';
// 消しゴムブラシの直径（px）
let eraserBrushSize = 24;
// ドラッグ描画中フラグ
let isCutoutDrawing = false;
// 直線定規の始点・描画中フラグ
let lineEraserStart = null;
let isLineDrawing = false;
let lastLineSnapped = null;
// エディタ開始時の元DataURL
let cutoutInitialDataUrl = '';

// URL（相対パスやBase64）から画像を安全かつ確実に読み込み、HTMLImageElement を返すヘルパー
async function loadSafeImageElement(srcUrl) {
    if (!srcUrl) throw new Error('画像URLが空です');

    // すでに data: URL の場合はそのままロード（同一メモリのためCanvas汚染なし）
    if (srcUrl.startsWith('data:')) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = () => reject(new Error('DataURL画像の読み込みに失敗しました'));
            img.src = srcUrl;
        });
    }

    // 日本語ファイル名やスペースを含むパスを安全にURLエンコード
    const encodedUrl = encodeURI(srcUrl);

    // 相対パスや通常URLの場合、CORSエラーとCanvas汚染を回避するために fetch して DataURL（Blob）への変換を最優先
    try {
        const res = await fetch(encodedUrl);
        if (res.ok) {
            const blob = await res.blob();
            const dataUrl = await new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => resolve(reader.result);
                reader.onerror = reject;
                reader.readAsDataURL(blob);
            });
            return new Promise((resolve, reject) => {
                const img = new Image();
                img.onload = () => resolve(img);
                img.onerror = reject;
                img.src = dataUrl;
            });
        }
    } catch (fetchErr) {
        console.warn('fetchによる画像取得をスキップ、直接Imageロードに切り替えます:', fetchErr);
    }

    // fetchがスキップされた場合のフォールバック: まず anonymous（CORS許可モード）で試行し、失敗時は直接Imageロード
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => {
            // anonymousが拒否された場合、最終フォールバックとして通常モードで描画
            const directImg = new Image();
            directImg.onload = () => resolve(directImg);
            directImg.onerror = () => reject(new Error('画像の読み込みに失敗しました'));
            directImg.src = encodedUrl;
        };
        img.src = encodedUrl;
    });
}

// くり抜きエディタの多重起動防止フラグ
let isCutoutEditorOpening = false;

// チャック隙間くり抜きエディタを開く
async function openZipperCutoutEditor(overrideUrl) {
    // 引数でURLが渡された場合はそれを最優先し、無ければ現在のアップロード画像を使用
    const targetUrl = overrideUrl || currentClosetUploadDataUrl || originalClosetUploadDataUrl;
    if (!targetUrl) {
        // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
        showToastNotification('先に服の写真を選択してください');
        return;
    }
    const panel = document.getElementById('zipper-cutout-panel');
    if (!panel) return;
    panel.style.display = 'block';

    const canvas = document.getElementById('cutout-canvas');
    cutoutCanvas = canvas;
    cutoutCtx = canvas.getContext('2d', { willReadFrequently: true });

    const guideCanvas = document.getElementById('cutout-guide-canvas');
    cutoutGuideCanvas = guideCanvas;
    if (guideCanvas) {
        cutoutGuideCtx = guideCanvas.getContext('2d');
    }

    const hint = document.getElementById('cutout-status-hint');

    // すでに同じ画像でキャンバス描画が完了している場合は再読み込みをスキップして操作可能状態を維持
    if (cutoutInitialDataUrl === targetUrl && canvas && canvas.width > 0 && canvas.height > 0) {
        if (hint) hint.textContent = 'ドラッグまたはなぞって隙間を消せます';
        try {
            // 【関数呼出】setCutoutTool()：くり抜きエディタの道具（フリーハンド消しゴム／直線定規）を切り替える
            setCutoutTool(currentCutoutTool || 'eraser');
            panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        } catch (_) { }
        return;
    }

    // 多重起動ガード（並行で2回呼び出された場合は重複処理を防ぐ）
    if (isCutoutEditorOpening) return;
    isCutoutEditorOpening = true;

    cutoutInitialDataUrl = targetUrl;
    if (hint) hint.textContent = '⏳ 服の画像を読み込み中...';

    let isDrawnSuccessfully = false;

    try {
        // 【関数呼出】loadSafeImageElement()：画像URLやBase64データを安全に読み込んでHTMLImageElementとして返す
        const img = await loadSafeImageElement(targetUrl);
        let w = img.width || 400;
        let h = img.height || 400;

        // 作業しやすい適度な解像度（最大800px）に調整
        if (w > 800 || h > 800) {
            if (w > h) {
                h = Math.round((h * 800) / w);
                w = 800;
            } else {
                w = Math.round((w * 800) / h);
                h = 800;
            }
        }
        canvas.width = w;
        canvas.height = h;
        if (guideCanvas) {
            guideCanvas.width = w;
            guideCanvas.height = h;
        }

        cutoutCtx.clearRect(0, 0, w, h);
        cutoutCtx.drawImage(img, 0, 0, w, h);
        isDrawnSuccessfully = true;

        // 画像描画が完了した時点で即座にステータスを操作可能に更新（エラー誤表示を完全防止）
        if (hint) hint.textContent = 'ドラッグまたはなぞって隙間を消せます';

        // 履歴の初期化（ブラウザのCORS制約でgetImageDataが例外を出しても描画自体は成功させる安全策）
        try {
            cutoutHistory = [cutoutCtx.getImageData(0, 0, w, h)];
        } catch (secErr) {
            console.warn('Canvas getImageData restriction:', secErr);
            cutoutHistory = [];
        }

        try {
            // 【関数呼出】initCutoutCanvasEvents()：くり抜きCanvasのマウス・タッチ操作イベントを登録する
            initCutoutCanvasEvents();
            // 【関数呼出】setCutoutTool()：くり抜きエディタの道具（フリーハンド消しゴム／直線定規）を切り替える
            setCutoutTool(currentCutoutTool || 'eraser');
        } catch (eventErr) {
            console.warn('ツール初期化警告:', eventErr);
        }

        try {
            panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        } catch (_) { }
    } catch (err) {
        console.error('くり抜きエディタの画像読み込みエラー:', err);
        // キャンバスへの描画がすでに成功している場合はエラー案内を出さない
        if (!isDrawnSuccessfully) {
            // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
            showToastNotification('⚠️ 服の写真の読み込みに失敗しました');
            if (hint) hint.textContent = '⚠️ 画像の読み込みに失敗しました。もう一度お試しください。';
        } else {
            if (hint) hint.textContent = 'ドラッグまたはなぞって隙間を消せます';
        }
    } finally {
        isCutoutEditorOpening = false;
    }
}

// チャック隙間くり抜きエディタを閉じる（反映またはキャンセル）
function closeZipperCutoutEditor(applyChanges = false) {
    const panel = document.getElementById('zipper-cutout-panel');
    if (panel) panel.style.display = 'none';
    cutoutInitialDataUrl = '';
    isCutoutEditorOpening = false;

    if (applyChanges && cutoutCanvas) {
        try {
            const dataUrl = cutoutCanvas.toDataURL('image/png');
            currentClosetUploadDataUrl = dataUrl;
            isCurrentUploadTransparent = true;
            // 【関数呼出】updateClosetPreviewUI()：モーダル内の服プレビュー画像とAI透過ボタン表示を最新に更新する
            updateClosetPreviewUI(dataUrl, true);

            // 登録済みの服の編集中の場合、即座に手持ち服データと試着室マネキンにも反映
            if (editingClosetItemId) {
                const target = AppState.myCloset.find(c => String(c.id) === String(editingClosetItemId));
                if (target) {
                    target.image = dataUrl;
                    // マネキンが現在この服を着ていればステージも即座に再描画
                    // 【関数呼出】getSlotKeyByCategory()：カテゴリ名（TOPS等）をマネキンスロット名（tops等）へ変換する
                    const slotKey = getSlotKeyByCategory(target.category);
                    if (AppState.wearingOutfit && AppState.wearingOutfit[slotKey] && String(AppState.wearingOutfit[slotKey].id) === String(target.id)) {
                        AppState.wearingOutfit[slotKey].image = dataUrl;
                        // 【関数呼出】renderMannequinStage()：中央のマネキン試着室（5部位の服レイヤー・着用バー・合計金額）を描き直す
                        renderMannequinStage();
                    }
                    // 【関数呼出】renderStudioClosetList()：3列試着画面の左カラム「手持ちの服」一覧カードを描き直す
                    renderStudioClosetList();
                    // 【関数呼出】renderPaneClosetGrid()：スタジオ「マイクローゼット」タブの手持ち服カード一覧を描き直す
                    renderPaneClosetGrid();
                }
            }

            // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
            showToastNotification('✨ チャック・隙間を透過しました！「変更を保存する」で確定できます');
        } catch (e) {
            console.error('Canvas書き出しエラー:', e);
            // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
            showToastNotification('⚠️ 画像の書き出しに失敗しました');
        }
    }
}

// ツール切り替え（消しゴム / 直線消し（定規））
function setCutoutTool(tool) {
    currentCutoutTool = tool;
    const btnEraser = document.getElementById('tool-eraser');
    const btnLine = document.getElementById('tool-line-eraser');
    const sliderBox = document.getElementById('cutout-size-slider-box');
    const hint = document.getElementById('cutout-status-hint');
    const wrapper = document.getElementById('cutout-canvas-wrapper');

    if (btnEraser) btnEraser.classList.toggle('active', tool === 'eraser');
    if (btnLine) btnLine.classList.toggle('active', tool === 'line-eraser');

    if (sliderBox) sliderBox.style.display = 'flex';

    if (wrapper) {
        wrapper.classList.toggle('mode-line-eraser', tool === 'line-eraser');
    }

    if (hint) {
        if (tool === 'line-eraser') {
            hint.textContent = '📏 定規モード: 始点から終点までドラッグすると、狙った角度で一直線にまっすぐ消せます（Shiftキーで垂直・水平固定）';
        } else {
            hint.textContent = '💡 マウスや指でなぞった部分を透明に消します（消しゴムサイズ調整可）';
        }
    }
}

// 消しゴムブラシサイズの変更
function updateEraserSize(val) {
    eraserBrushSize = parseInt(val, 10) || 24;
    const label = document.getElementById('eraser-size-val');
    if (label) label.textContent = `${eraserBrushSize}px`;
}

// 円形消去（フリーハンド用）
function eraseCircle(cx, cy, radius) {
    if (!cutoutCtx || !cutoutCanvas) return;
    cutoutCtx.save();
    cutoutCtx.globalCompositeOperation = 'destination-out';
    cutoutCtx.beginPath();
    cutoutCtx.arc(cx, cy, radius, 0, Math.PI * 2);
    cutoutCtx.fill();
    cutoutCtx.restore();
}

// 直線消去（直線定規用）
function eraseLine(x0, y0, x1, y1, width) {
    if (!cutoutCtx || !cutoutCanvas) return;
    cutoutCtx.save();
    cutoutCtx.globalCompositeOperation = 'destination-out';
    cutoutCtx.lineWidth = width;
    cutoutCtx.lineCap = 'round';
    cutoutCtx.lineJoin = 'round';
    cutoutCtx.beginPath();
    cutoutCtx.moveTo(x0, y0);
    cutoutCtx.lineTo(x1, y1);
    cutoutCtx.stroke();
    cutoutCtx.restore();
}

// 定規ガイドプレビューを描画（オーバーレイCanvas）
function drawStraightGuideLine(x0, y0, x1, y1, width) {
    if (!cutoutGuideCtx || !cutoutGuideCanvas) return;
    cutoutGuideCtx.clearRect(0, 0, cutoutGuideCanvas.width, cutoutGuideCanvas.height);

    cutoutGuideCtx.save();
    // 半透明の赤い消去幅帯（実際に消える範囲）
    cutoutGuideCtx.strokeStyle = 'rgba(239, 68, 68, 0.35)';
    cutoutGuideCtx.lineWidth = width;
    cutoutGuideCtx.lineCap = 'round';
    cutoutGuideCtx.beginPath();
    cutoutGuideCtx.moveTo(x0, y0);
    cutoutGuideCtx.lineTo(x1, y1);
    cutoutGuideCtx.stroke();

    // 赤い点線の定規中心線
    cutoutGuideCtx.strokeStyle = '#ef4444';
    cutoutGuideCtx.lineWidth = 2;
    cutoutGuideCtx.setLineDash([6, 4]);
    cutoutGuideCtx.beginPath();
    cutoutGuideCtx.moveTo(x0, y0);
    cutoutGuideCtx.lineTo(x1, y1);
    cutoutGuideCtx.stroke();

    // 始点と終点のマーカー
    cutoutGuideCtx.setLineDash([]);
    cutoutGuideCtx.fillStyle = '#ef4444';
    cutoutGuideCtx.beginPath();
    cutoutGuideCtx.arc(x0, y0, 4, 0, Math.PI * 2);
    cutoutGuideCtx.arc(x1, y1, 4, 0, Math.PI * 2);
    cutoutGuideCtx.fill();

    // 定規の幅バッジ表示
    const midX = (x0 + x1) / 2;
    const midY = (y0 + y1) / 2;
    cutoutGuideCtx.fillStyle = 'rgba(0, 0, 0, 0.75)';
    cutoutGuideCtx.beginPath();
    cutoutGuideCtx.roundRect(midX - 30, midY - 11, 60, 20, 4);
    cutoutGuideCtx.fill();
    cutoutGuideCtx.fillStyle = '#ffffff';
    cutoutGuideCtx.font = '11px sans-serif';
    cutoutGuideCtx.textAlign = 'center';
    cutoutGuideCtx.textBaseline = 'middle';
    cutoutGuideCtx.fillText(`📏 ${width}px`, midX, midY);

    cutoutGuideCtx.restore();
}

function clearStraightGuideLine() {
    if (!cutoutGuideCtx || !cutoutGuideCanvas) return;
    cutoutGuideCtx.clearRect(0, 0, cutoutGuideCanvas.width, cutoutGuideCanvas.height);
}

// 直線計算（ドラッグした任意の角度で一直線に定規引き。勝手な縦横吸着は行わず自由な斜め線に対応、Shiftキー押下時のみ垂直・水平固定）
function applyRulerSnap(startX, startY, curX, curY, isShiftKey = false) {
    if (!isShiftKey) {
        // 勝手な縦・横への強制吸着は行わず、ユーザーが狙った角度の直線をそのまま維持
        return { x: curX, y: curY };
    }

    // Shiftキーが押されている場合のみ垂直または水平に固定
    const dx = Math.abs(curX - startX);
    const dy = Math.abs(curY - startY);
    if (dy >= dx) {
        return { x: startX, y: curY }; // 垂直線
    } else {
        return { x: curX, y: startY }; // 水平線
    }
}

// キャンバスのマウス・タッチイベント登録
function initCutoutCanvasEvents() {
    if (!cutoutCanvas) return;
    if (cutoutCanvas._eventsBound) return;
    cutoutCanvas._eventsBound = true;

    function getCanvasCoords(e) {
        const rect = cutoutCanvas.getBoundingClientRect();
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        const scaleX = cutoutCanvas.width / rect.width;
        const scaleY = cutoutCanvas.height / rect.height;
        return {
            x: Math.round((clientX - rect.left) * scaleX),
            y: Math.round((clientY - rect.top) * scaleY)
        };
    }

    // マウス操作
    cutoutCanvas.addEventListener('mousedown', (e) => {
        // 【関数呼出】getCanvasCoords()：マウス・タッチ位置をCanvas内部の正確なXY座標へ変換する
        const { x, y } = getCanvasCoords(e);
        if (currentCutoutTool === 'line-eraser') {
            isLineDrawing = true;
            lineEraserStart = { x, y };
            lastLineSnapped = { x, y };
            // 【関数呼出】drawStraightGuideLine()：直線定規モードのガイド線プレビューをオーバーレイCanvasへ描画する
            drawStraightGuideLine(x, y, x, y, eraserBrushSize);
        } else {
            isCutoutDrawing = true;
            // 【関数呼出】eraseCircle()：くり抜きCanvas上で指定座標を丸く透明に消去する
            eraseCircle(x, y, eraserBrushSize / 2);
        }
    });

    window.addEventListener('mousemove', (e) => {
        if (isLineDrawing && currentCutoutTool === 'line-eraser' && lineEraserStart) {
            // 【関数呼出】getCanvasCoords()：マウス・タッチ位置をCanvas内部の正確なXY座標へ変換する
            const { x, y } = getCanvasCoords(e);
            // 【関数呼出】applyRulerSnap()：直線定規の終点座標を計算する（Shift押下時は水平・垂直に固定）
            lastLineSnapped = applyRulerSnap(lineEraserStart.x, lineEraserStart.y, x, y, e.shiftKey);
            // 【関数呼出】drawStraightGuideLine()：直線定規モードのガイド線プレビューをオーバーレイCanvasへ描画する
            drawStraightGuideLine(lineEraserStart.x, lineEraserStart.y, lastLineSnapped.x, lastLineSnapped.y, eraserBrushSize);
        } else if (isCutoutDrawing && currentCutoutTool === 'eraser') {
            // 【関数呼出】getCanvasCoords()：マウス・タッチ位置をCanvas内部の正確なXY座標へ変換する
            const { x, y } = getCanvasCoords(e);
            // 【関数呼出】eraseCircle()：くり抜きCanvas上で指定座標を丸く透明に消去する
            eraseCircle(x, y, eraserBrushSize / 2);
        }
    });

    window.addEventListener('mouseup', (e) => {
        if (isLineDrawing && currentCutoutTool === 'line-eraser' && lineEraserStart) {
            isLineDrawing = false;
            // 【関数呼出】clearStraightGuideLine()：直線定規のガイド線プレビューを消去する
            clearStraightGuideLine();
            if (lastLineSnapped) {
                // 【関数呼出】eraseLine()：くり抜きCanvas上で2点間を一直線に透明に消去する
                eraseLine(lineEraserStart.x, lineEraserStart.y, lastLineSnapped.x, lastLineSnapped.y, eraserBrushSize);
                // 【関数呼出】saveCutoutState()：「1手戻す（Undo）」用に現在のくり抜きCanvas画像を履歴へ保存する
                saveCutoutState();
                // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
                showToastNotification('📏 まっすぐ直線でくり抜きました');
            }
            lineEraserStart = null;
            lastLineSnapped = null;
        } else if (isCutoutDrawing) {
            isCutoutDrawing = false;
            // 【関数呼出】saveCutoutState()：「1手戻す（Undo）」用に現在のくり抜きCanvas画像を履歴へ保存する
            saveCutoutState();
        }
    });

    // タッチ操作（スマートフォン / タブレット）
    cutoutCanvas.addEventListener('touchstart', (e) => {
        // 【関数呼出】preventDefault()：指でなぞった時にブラウザ標準の画面スクロールが動くのを止める組み込み関数
        e.preventDefault();
        // 【関数呼出】getCanvasCoords()：マウス・タッチ位置をCanvas内部の正確なXY座標へ変換する
        const { x, y } = getCanvasCoords(e);
        if (currentCutoutTool === 'line-eraser') {
            isLineDrawing = true;
            lineEraserStart = { x, y };
            lastLineSnapped = { x, y };
            // 【関数呼出】drawStraightGuideLine()：直線定規モードのガイド線プレビューをオーバーレイCanvasへ描画する
            drawStraightGuideLine(x, y, x, y, eraserBrushSize);
        } else {
            isCutoutDrawing = true;
            // 【関数呼出】eraseCircle()：くり抜きCanvas上で指定座標を丸く透明に消去する
            eraseCircle(x, y, eraserBrushSize / 2);
        }
    }, { passive: false });

    cutoutCanvas.addEventListener('touchmove', (e) => {
        if (isLineDrawing && currentCutoutTool === 'line-eraser' && lineEraserStart) {
            // 【関数呼出】preventDefault()：定規でなぞり中にブラウザ標準の画面スクロールが動くのを止める組み込み関数
            e.preventDefault();
            // 【関数呼出】getCanvasCoords()：マウス・タッチ位置をCanvas内部の正確なXY座標へ変換する
            const { x, y } = getCanvasCoords(e);
            // 【関数呼出】applyRulerSnap()：直線定規の終点座標を計算する（Shift押下時は水平・垂直に固定）
            lastLineSnapped = applyRulerSnap(lineEraserStart.x, lineEraserStart.y, x, y, false);
            // 【関数呼出】drawStraightGuideLine()：直線定規モードのガイド線プレビューをオーバーレイCanvasへ描画する
            drawStraightGuideLine(lineEraserStart.x, lineEraserStart.y, lastLineSnapped.x, lastLineSnapped.y, eraserBrushSize);
        } else if (isCutoutDrawing && currentCutoutTool === 'eraser') {
            // 【関数呼出】preventDefault()：消しゴムでなぞり中にブラウザ標準の画面スクロールが動くのを止める組み込み関数
            e.preventDefault();
            // 【関数呼出】getCanvasCoords()：マウス・タッチ位置をCanvas内部の正確なXY座標へ変換する
            const { x, y } = getCanvasCoords(e);
            // 【関数呼出】eraseCircle()：くり抜きCanvas上で指定座標を丸く透明に消去する
            eraseCircle(x, y, eraserBrushSize / 2);
        }
    }, { passive: false });

    cutoutCanvas.addEventListener('touchend', (e) => {
        if (isLineDrawing && currentCutoutTool === 'line-eraser' && lineEraserStart) {
            isLineDrawing = false;
            // 【関数呼出】clearStraightGuideLine()：直線定規のガイド線プレビューを消去する
            clearStraightGuideLine();
            if (lastLineSnapped) {
                // 【関数呼出】eraseLine()：くり抜きCanvas上で2点間を一直線に透明に消去する
                eraseLine(lineEraserStart.x, lineEraserStart.y, lastLineSnapped.x, lastLineSnapped.y, eraserBrushSize);
                // 【関数呼出】saveCutoutState()：「1手戻す（Undo）」用に現在のくり抜きCanvas画像を履歴へ保存する
                saveCutoutState();
                // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
                showToastNotification('📏 まっすぐ直線でくり抜きました');
            }
            lineEraserStart = null;
            lastLineSnapped = null;
        } else if (isCutoutDrawing) {
            isCutoutDrawing = false;
            // 【関数呼出】saveCutoutState()：「1手戻す（Undo）」用に現在のくり抜きCanvas画像を履歴へ保存する
            saveCutoutState();
        }
    });
}

// 編集履歴を保存
function saveCutoutState() {
    if (!cutoutCtx || !cutoutCanvas) return;
    const snap = cutoutCtx.getImageData(0, 0, cutoutCanvas.width, cutoutCanvas.height);
    cutoutHistory.push(snap);
    if (cutoutHistory.length > 20) cutoutHistory.shift();
}

// 1手戻す (Undo)
function undoCutoutAction() {
    if (cutoutHistory.length <= 1) {
        // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
        showToastNotification('これ以上戻せません');
        return;
    }
    cutoutHistory.pop();
    const prev = cutoutHistory[cutoutHistory.length - 1];
    cutoutCtx.putImageData(prev, 0, 0);
    // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
    showToastNotification('1手戻しました');
}

// 初期状態に戻す
function resetCutoutCanvas() {
    if (!cutoutInitialDataUrl) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
        cutoutCtx.clearRect(0, 0, cutoutCanvas.width, cutoutCanvas.height);
        cutoutCtx.drawImage(img, 0, 0, cutoutCanvas.width, cutoutCanvas.height);
        cutoutHistory = [cutoutCtx.getImageData(0, 0, cutoutCanvas.width, cutoutCanvas.height)];
        // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
        showToastNotification('初期状態にリセットしました');
    };
    img.src = cutoutInitialDataUrl;
}


// ファイル入力欄(<input type='file'>)で選ばれた写真を FileReader で読み込み、AI背景削除・形状分析を開始します
function handleClosetImageSelect(e) {
    // 定数 file を宣言し、値（e.target.files[0]）をセットします
    const file = e.target.files[0];
    // 条件（!file）が成り立つか判定し、該当する場合の処理を実行します
    if (!file) return;

    // 選択された画像ファイルをブラウザメモリ内 DataURL へ変換するための FileReader を生成します
    const reader = new FileReader();
    // 変数・配列項目 reader.onload の値を更新・計算します
    reader.onload = async function (evt) {
        // 変数・配列項目 originalClosetUploadDataUrl の値を更新・計算します
        originalClosetUploadDataUrl = evt.target.result;
        // 変数・配列項目 currentClosetUploadDataUrl の値を更新・計算します
        currentClosetUploadDataUrl = evt.target.result;
        // 変数・配列項目 isCurrentUploadTransparent の値を更新・計算します
        isCurrentUploadTransparent = false;

        // 【関数呼出】updateAiDiagnosisUI()：モーダル内のAI診断ステータス表示（解析中／成功／エラー）を書き換える
        updateAiDiagnosisUI(null, true);

        // HTML 要素 #check-auto-remove-bg を取得して変数 autoRemove に格納します
        const autoRemove = document.getElementById('check-auto-remove-bg')?.checked;

        // 条件（autoRemove）が成り立つか判定し、該当する場合の処理を実行します
        if (autoRemove) {
            // 【関数呼出】updateClosetPreviewUI()：モーダル内の服プレビュー画像とAI透過ボタン表示を最新に更新する
            updateClosetPreviewUI(originalClosetUploadDataUrl, false);
            // 選んだ画像またはリサイズ済み画像に対して AI 背景透過と形状分析パイプラインを実行します
            // 【関数呼出】processClosetImageWithAi()：選択写真をAI背景透過→プレビュー反映→形状認識による自動カテゴリ設定まで実行する
            await processClosetImageWithAi(file);
            // 上記の if 条件に当てはまらなかった場合の分岐処理です
        } else {
            // 【関数呼出】updateClosetPreviewUI()：モーダル内の服プレビュー画像とAI透過ボタン表示を最新に更新する
            updateClosetPreviewUI(originalClosetUploadDataUrl, false);
            // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
            showToastNotification('服の写真を読み込みました');
            // 変数・配列項目 currentAiAnalysisResult の値を更新・計算します
            // 【関数呼出】analyzeClothingItemShape()：背景除去後の服シルエットとAI推論で服の種類と不正画像かを判定する
            currentAiAnalysisResult = await analyzeClothingItemShape(originalClosetUploadDataUrl);
            // 【関数呼出】updateAiDiagnosisUI()：モーダル内のAI診断ステータス表示（解析中／成功／エラー）を書き換える
            updateAiDiagnosisUI(currentAiAnalysisResult, false);
        }
    };
    // 選択ファイルをブラウザ内でそのまま画像表示できる DataURL 文字列へ非同期変換開始します
    reader.readAsDataURL(file);
}


// 「もう一度 AI で背景を切り抜く」手動やり直しボタンが押されたときの再処理関数です
async function triggerManualBgRemoval() {
    // 定数 target を宣言し、値（originalClosetUploadDataUrl || current…）をセットします
    const target = originalClosetUploadDataUrl || currentClosetUploadDataUrl;
    // 条件（!target）が成り立つか判定し、該当する場合の処理を実行します
    if (!target) {
        // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
        showToastNotification('先に服の写真を選択してください');
        // 条件を満たさないため、以降の処理を行わずここで関数を早期終了します
        return;
    }
    // 選んだ画像またはリサイズ済み画像に対して AI 背景透過と形状分析パイプラインを実行します
    // 【関数呼出】processClosetImageWithAi()：選択写真をAI背景透過→プレビュー反映→形状認識による自動カテゴリ設定まで実行する
    await processClosetImageWithAi(target);
}


// 背景透過前の元の写真へワンクリックで切り替えるボタン処理です
async function restoreOriginalUploadImage() {
    // 条件（!originalClosetUploadDataUrl）が成り立つか判定し、該当する場合の処理を実行します
    if (!originalClosetUploadDataUrl) return;
    // 変数・配列項目 currentClosetUploadDataUrl の値を更新・計算します
    currentClosetUploadDataUrl = originalClosetUploadDataUrl;
    // 変数・配列項目 isCurrentUploadTransparent の値を更新・計算します
    isCurrentUploadTransparent = false;
    // 【関数呼出】updateClosetPreviewUI()：モーダル内の服プレビュー画像とAI透過ボタン表示を最新に更新する
    updateClosetPreviewUI(originalClosetUploadDataUrl, false);
    // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
    showToastNotification('元の写真に戻しました');

    // 【関数呼出】updateAiDiagnosisUI()：モーダル内のAI診断ステータス表示（解析中／成功／エラー）を書き換える
    updateAiDiagnosisUI(null, true);
    // 変数・配列項目 currentAiAnalysisResult の値を更新・計算します
    // 【関数呼出】analyzeClothingItemShape()：背景除去後の服シルエットとAI推論で服の種類と不正画像かを判定する
    currentAiAnalysisResult = await analyzeClothingItemShape(originalClosetUploadDataUrl);
    // 【関数呼出】updateAiDiagnosisUI()：モーダル内のAI診断ステータス表示（解析中／成功／エラー）を書き換える
    updateAiDiagnosisUI(currentAiAnalysisResult, false);
}


// ==========================================================================
//  7. クローゼット MySQL CRUD ＆ スタジオ試着状態のデバウンス自動保存
// ==========================================================================
// 再代入可能な変数 _closetMutationSeq を宣言し、値（0）をセットします
let _closetMutationSeq = 0;


// クローゼットの登録・削除時に最新操作を保証する連番ミューテーションカウンタを進めます
function bumpClosetMutationSeq() {
    // 変数・配列項目 _closetMutationSeq の値を更新・計算します
    _closetMutationSeq++;
}


// 「クローゼットに登録する」送信時処理：入力チェック・POST /api/closet/add 保存・UI再描画・モーダル閉鎖を行います
async function handleAddClosetItem(e) {
    // 【関数呼出】preventDefault()：フォーム送信によるブラウザ標準のページ再読み込みを止める組み込み関数
    if (e) e.preventDefault();

    // 条件（!currentClosetUploadDataUrl）が成り立つか判定し、該当する場合の処理を実行します
    if (!currentClosetUploadDataUrl) {
        // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
        showToastNotification('⚠️ 服の写真を選択または撮影してください');
        // HTML 要素 #closet-upload-box を取得して変数 uploadBox に格納します
        const uploadBox = document.getElementById('closet-upload-box');
        // 条件（uploadBox）が成り立つか判定し、該当する場合の処理を実行します
        if (uploadBox) uploadBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
        // 条件を満たさないため、以降の処理を行わずここで関数を早期終了します
        return;
    }

    // 条件（currentAiAnalysisResult && !currentAiAnalysisResult.…）が成り立つか判定し、該当する場合の処理を実行します
    if (currentAiAnalysisResult && !currentAiAnalysisResult.isValid) {
        // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
        showToastNotification(`⚠️ 登録できません: ${currentAiAnalysisResult.title}。アウター、ボトムス、トップス、靴、帽子の写真のみ登録可能です`);
        // HTML 要素 #ai-diagnosis-card を取得して変数 diagCard に格納します
        const diagCard = document.getElementById('ai-diagnosis-card');
        // 条件（diagCard）が成り立つか判定し、該当する場合の処理を実行します
        if (diagCard) diagCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
        // 条件を満たさないため、以降の処理を行わずここで関数を早期終了します
        return;
    }

    // HTML 要素 #closet-item-name を取得して変数 nameInput に格納します
    const nameInput = document.getElementById('closet-item-name');
    // 定数 name を宣言し、値（nameInput ? nameInput.value.trim() : '…）をセットします
    const name = nameInput ? nameInput.value.trim() : '';
    // 条件（!name）が成り立つか判定し、該当する場合の処理を実行します
    if (!name) {
        // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
        showToastNotification('服の名前を入力してください');
        // 条件（nameInput）が成り立つか判定し、該当する場合の処理を実行します
        if (nameInput) nameInput.focus();
        // 条件を満たさないため、以降の処理を行わずここで関数を早期終了します
        return;
    }

    // まだログインしていない（またはサーバー発行会員IDでない）状態かを安全チェックします
    // 【関数呼出】isServerUserId()：会員IDがデータベース発行の正しい正の数字かどうかを判定する
    if (!AppState.currentUser || !AppState.currentUser.id || (typeof isServerUserId === 'function' && !isServerUserId(AppState.currentUser.id))) {
        // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
        showToastNotification('⚠️ クローゼットをMySQLに保存するにはログインが必要です');
        // 条件を満たさないため、以降の処理を行わずここで関数を早期終了します
        return;
    }
    // 定数 userId を宣言し、値（AppState.currentUser.id）をセットします
    const userId = AppState.currentUser.id;

    // CSS セレクタに最初に一致した HTML 要素を取得して変数 catInput に入れます
    const catInput = document.querySelector('input[name="closet_category"]:checked');
    // 定数 category を宣言し、値（catInput ? catInput.value : 'BOTTOMS'）をセットします
    const category = catInput ? catInput.value : 'BOTTOMS';

    // HTML 要素 #closet-item-color を取得して変数 colorSelect に格納します
    const colorSelect = document.getElementById('closet-item-color');
    // 定数 color を宣言し、値（colorSelect ? colorSelect.value : 'BLA…）をセットします
    const color = colorSelect ? colorSelect.value : 'BLACK';

    // HTML 要素 #closet-item-season を取得して変数 seasonSelect に格納します
    const seasonSelect = document.getElementById('closet-item-season');
    // 定数 season を宣言し、値（seasonSelect ? seasonSelect.value : '通…）をセットします
    const season = seasonSelect ? seasonSelect.value : '通年';

    // HTML 要素 #btn-closet-submit を取得して変数 submitBtn に格納します
    const submitBtn = document.getElementById('btn-closet-submit');
    // 定数 originalBtnText を宣言し、値（submitBtn ? submitBtn.textContent : ''）をセットします
    const originalBtnText = submitBtn ? submitBtn.textContent : '';
    // 条件（submitBtn）が成り立つか判定し、該当する場合の処理を実行します
    if (submitBtn) {
        // 変数・配列項目 submitBtn.disabled の値を更新・計算します
        submitBtn.disabled = true;
        // 文字要素 submitBtn の表示テキストを新しい値へ書き換えます（HTML解釈なし・XSS安全）
        submitBtn.textContent = 'MySQLへ登録中...';
    }

    // 変数・配列項目 _closetMutationSeq の値を更新・計算します
    _closetMutationSeq++;

    const isEdit = !!editingClosetItemId;
    const targetItemId = isEdit ? editingClosetItemId : ('c-' + userId + '-' + Date.now());

    // 定数 newItem を宣言し、値（{）をセットします
    const newItem = {
        // レコード・商品・コーデを識別する ID プロパティをセットします
        id: targetItemId,
        // MySQL でどの会員アカウントのデータか区別するための user_id をセットします
        user_id: userId,
        // 商品名またはアイテム名称
        name: name,
        // 部位カテゴリ（OUTER / TOPS / BOTTOMS / HAT / SHOES）
        category: category,
        // カラー名
        color: color,
        // 着用シーズン
        season: season,
        // 画像ファイルパスまたは DataURL
        image: currentClosetUploadDataUrl,
        // ユーザーの手持ち私物であるかどうかのフラグ
        isOwned: true
    };

    // 【関数呼出】isMobileLocalStorageMode()：スマホ＆デモ版（localStorage保存）かPC版（MySQL接続）かを判定する
    if (typeof isMobileLocalStorageMode === 'function' && isMobileLocalStorageMode()) {
        if (isEdit) {
            const idx = AppState.myCloset.findIndex(c => String(c.id) === String(targetItemId));
            if (idx !== -1) {
                AppState.myCloset[idx] = { ...AppState.myCloset[idx], ...newItem };
            } else {
                AppState.myCloset.unshift(newItem);
            }
            if (AppState.currentOutfit) {
                Object.keys(AppState.currentOutfit).forEach(k => {
                    if (AppState.currentOutfit[k] && String(AppState.currentOutfit[k].id) === String(targetItemId)) {
                        AppState.currentOutfit[k].image = newItem.image;
                        AppState.currentOutfit[k].name = newItem.name;
                    }
                });
            }
        } else {
            AppState.myCloset.unshift(newItem);
        }
        if (typeof lsSetJson === 'function') {
            // 【関数呼出】lsSetJson()：スマホ版の保存箱（localStorage）へデータを安全に保存する
            lsSetJson('manekin_ls_closet_' + userId, AppState.myCloset);
        }
        const successMsg = isEdit
            ? `「${name}」の変更（くり抜き等）を保存しました！`
            : `「${name}」をマイクローゼットに登録しました！`;
        // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
        showToastNotification(successMsg);
        // 【関数呼出】closeAddClosetModal()：手持ち服登録・編集モーダルを閉じて入力内容をリセットする
        closeAddClosetModal();
        // 【関数呼出】renderManekinStudio()：試着スタジオ全体の会員表示・件数バッジ・各タブの描画を最新化する
        renderManekinStudio(AppState.studioActiveTab);
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = originalBtnText || 'クローゼットに登録する';
        }
        return;
    }

    // 定数 apiBase を宣言し、値（(typeof getApiBaseUrl === 'function')）をセットします
    const apiBase = (typeof getApiBaseUrl === 'function')
        // 三項演算子・真(True)の場合の選択値（getApiBaseUrl()）
        // 【関数呼出】getApiBaseUrl()：通信先のPythonサーバーのURL（http://127.0.0.1:8080等）を返す
        ? getApiBaseUrl()
        // 三項演算子・偽(False)の場合の選択値（((window.location.protocol === 'file:' || …）
        : ((window.location.protocol === 'file:' || window.location.port !== '8080') ? 'http://127.0.0.1:8080' : '');

    // 通信失敗や処理エラーで画面が止まらないよう try ブロックで監視開始します
    try {
        // Flask バックエンド API（/api/closet/add）へ非同期リクエストを送信し、応答を待ち受けます
        const res = await fetch(`${apiBase}/api/closet/add`, {
            // HTTP 通信メソッド（GET=取得 / POST=送信作成 / DELETE=削除）を指定します
            method: 'POST',
            // サーバーへ送るデータの形式が JSON であることを伝える Content-Type ヘッダです
            headers: { 'Content-Type': 'application/json' },
            // Cookie（HttpOnly の manekin_session）を API リクエストに同梱送信する必須指定です
            credentials: 'include',
            // JavaScript オブジェクトを JSON 文字列へ変換して送信ボディに乗せます
            body: JSON.stringify({
                // MySQL でどの会員アカウントのデータか区別するための user_id をセットします
                user_id: userId,
                // レコード・商品・コーデを識別する ID プロパティをセットします
                id: newItem.id,
                // 商品名またはアイテム名称
                name: newItem.name,
                // 部位カテゴリ（OUTER / TOPS / BOTTOMS / HAT / SHOES）
                category: newItem.category,
                // カラー名
                color: newItem.color,
                // 着用シーズン
                season: newItem.season,
                // 画像ファイルパスまたは DataURL
                image: newItem.image,
                // ユーザーの手持ち私物であるかどうかのフラグ
                isOwned: true,
                // ストアで購入してクローゼット取り込みされた品かどうかのフラグ
                isPurchased: false
            })
        });
        // サーバーから届いた HTTP レスポンスボディを JSON オブジェクトとして読み取り data に入れます
        const data = await res.json().catch(() => ({}));
        // HTTP 応答ステータスがエラー（4xx / 5xx）だった場合に例外として異常ルートへ飛ばします
        if (!res.ok || data.status !== 'success') {
            // 処理を中断して呼び出し元の catch へエラー内容（throw new Error(data.message || 'API Error…）を渡します
            throw new Error(data.message || 'API Error');
        }
        // まだログインしていない（またはサーバー発行会員IDでない）状態かを安全チェックします
        if (!AppState.currentUser || String(AppState.currentUser.id) !== String(userId)) return;

        // データの更新または新規追加
        if (isEdit) {
            const idx = AppState.myCloset.findIndex(c => String(c.id) === String(targetItemId));
            if (idx !== -1) {
                AppState.myCloset[idx] = { ...AppState.myCloset[idx], ...newItem };
            } else {
                AppState.myCloset.unshift(newItem);
            }
            // 着用中アイテムの画像も即時更新
            if (AppState.currentOutfit) {
                Object.keys(AppState.currentOutfit).forEach(k => {
                    if (AppState.currentOutfit[k] && String(AppState.currentOutfit[k].id) === String(targetItemId)) {
                        AppState.currentOutfit[k].image = newItem.image;
                        AppState.currentOutfit[k].name = newItem.name;
                    }
                });
            }
        } else {
            AppState.myCloset.unshift(newItem);
        }

        // 開発者ツール(F12)のコンソールへデバッグ／エラーログを記録します
        console.log('✨ [MySQL] マイクローゼットにアイテムを保存しました:', data);
        const successMsg = isEdit
            ? `「${name}」の変更（くり抜き等）を保存しました！`
            : `「${name}」をマイクローゼット(MySQL)に登録しました！`;
        // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
        showToastNotification(successMsg);
        // 【関数呼出】closeAddClosetModal()：手持ち服登録・編集モーダルを閉じて入力内容をリセットする
        closeAddClosetModal();
        // 【関数呼出】renderManekinStudio()：試着スタジオ全体の会員表示・件数バッジ・各タブの描画を最新化する
        renderManekinStudio(AppState.studioActiveTab);
        // 着用中コーデの最新状態をバックエンド同期
        if (typeof syncStudioStateToBackend === 'function') {
            // 【関数呼出】syncStudioStateToBackend()：試着や微調整の連続操作を220msまとめてMySQLへ自動保存予約する
            syncStudioStateToBackend({ immediate: true });
        }
        // try ブロック内で通信エラーや例外が発生したときに受け止めて安全に処理する catch ブロックです
    } catch (err) {
        // 開発者ツール(F12)のコンソールへデバッグ／エラーログを記録します
        console.warn('MySQLクローゼット保存エラー:', err);
        // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
        showToastNotification(`⚠️ MySQLへの手持ち服保存に失敗しました（${err.message || 'サーバー接続を確認してください'}）`);
        // 成功・失敗に関わらず最後に必ず実行される後始末(finally)ブロックです
    } finally {
        // 条件（submitBtn）が成り立つか判定し、該当する場合の処理を実行します
        if (submitBtn) {
            // 変数・配列項目 submitBtn.disabled の値を更新・計算します
            submitBtn.disabled = false;
            // 文字要素 submitBtn の表示テキストを新しい値へ書き換えます（HTML解釈なし・XSS安全）
            submitBtn.textContent = originalBtnText || 'クローゼットに登録する';
        }
    }
}


// マイクローゼットから指定アイテムを MySQL（DELETE /api/closet/delete/...）と着用中スロット両方から削除します
async function deleteClosetItem(itemId) {
    // まだログインしていない（またはサーバー発行会員IDでない）状態かを安全チェックします
    // 【関数呼出】isServerUserId()：会員IDがデータベース発行の正しい正の数字かどうかを判定する
    if (!AppState.currentUser || !AppState.currentUser.id || (typeof isServerUserId === 'function' && !isServerUserId(AppState.currentUser.id))) {
        // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
        showToastNotification('⚠️ ログインが必要です');
        // 条件を満たさないため、以降の処理を行わずここで関数を早期終了します
        return;
    }
    // 定数 userId を宣言し、値（AppState.currentUser.id）をセットします
    const userId = AppState.currentUser.id;
    // 条件（!confirm('この手持ちの服をクローゼットから削除しますか？')）が成り立つか判定し、該当する場合の処理を実行します
    if (!confirm('この手持ちの服をクローゼットから削除しますか？')) return;

    // 【関数呼出】isMobileLocalStorageMode()：スマホ＆デモ版（localStorage保存）かPC版（MySQL接続）かを判定する
    if (typeof isMobileLocalStorageMode === 'function' && isMobileLocalStorageMode()) {
        let wasWearingDeleted = false;
        for (const slotKey in AppState.currentOutfit) {
            if (AppState.currentOutfit[slotKey] && String(AppState.currentOutfit[slotKey].id) === String(itemId)) {
                AppState.currentOutfit[slotKey] = null;
                wasWearingDeleted = true;
            }
        }
        if (wasWearingDeleted) {
            // 【関数呼出】syncStudioStateToBackend()：試着や微調整の連続操作を220msまとめてMySQLへ自動保存予約する
            await syncStudioStateToBackend({ immediate: true });
        }
        AppState.myCloset = AppState.myCloset.filter(c => String(c.id) !== String(itemId));
        _closetMutationSeq++;
        if (typeof lsSetJson === 'function') {
            // 【関数呼出】lsSetJson()：スマホ版の保存箱（localStorage）へデータを安全に保存する
            lsSetJson('manekin_ls_closet_' + userId, AppState.myCloset);
        }
        // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
        showToastNotification('手持ちの服を削除しました');
        // 【関数呼出】renderManekinStudio()：試着スタジオ全体の会員表示・件数バッジ・各タブの描画を最新化する
        renderManekinStudio(AppState.studioActiveTab);
        return;
    }

    // 定数 apiBase を宣言し、値（(typeof getApiBaseUrl === 'function')）をセットします
    const apiBase = (typeof getApiBaseUrl === 'function')
        // 三項演算子・真(True)の場合の選択値（getApiBaseUrl()）
        // 【関数呼出】getApiBaseUrl()：通信先のPythonサーバーのURL（http://127.0.0.1:8080等）を返す
        ? getApiBaseUrl()
        // 三項演算子・偽(False)の場合の選択値（((window.location.protocol === 'file:' || …）
        : ((window.location.protocol === 'file:' || window.location.port !== '8080') ? 'http://127.0.0.1:8080' : '');

    // 通信失敗や処理エラーで画面が止まらないよう try ブロックで監視開始します
    try {
        // Flask バックエンド API（/api/closet/delete/${encodeURIComponent）へ非同期リクエストを送信し、応答を待ち受けます
        const res = await fetch(`${apiBase}/api/closet/delete/${encodeURIComponent(itemId)}?user_id=${userId}`, {
            // HTTP 通信メソッド（GET=取得 / POST=送信作成 / DELETE=削除）を指定します
            method: 'DELETE',
            // Cookie（HttpOnly の manekin_session）を API リクエストに同梱送信する必須指定です
            credentials: 'include'
        });
        // HTTP 応答ステータスがエラー（4xx / 5xx）だった場合に例外として異常ルートへ飛ばします
        if (!res.ok) throw new Error('Delete failed');
        // まだログインしていない（またはサーバー発行会員IDでない）状態かを安全チェックします
        if (!AppState.currentUser || String(AppState.currentUser.id) !== String(userId)) return;

        // 再代入可能な変数 wasWearingDeleted を宣言し、値（false）をセットします
        let wasWearingDeleted = false;
        // 配列要素やインデックスを順番に繰り返すループ処理（for (const slotKey in AppState.currentOutfit) {）を開始します
        for (const slotKey in AppState.currentOutfit) {
            // 条件（AppState.currentOutfit[slotKey] && String(AppState.c…）が成り立つか判定し、該当する場合の処理を実行します
            if (AppState.currentOutfit[slotKey] && String(AppState.currentOutfit[slotKey].id) === String(itemId)) {
                // 変数・配列項目 AppState.currentOutfit[slotKey] の値を更新・計算します
                AppState.currentOutfit[slotKey] = null;
                // 変数・配列項目 wasWearingDeleted の値を更新・計算します
                wasWearingDeleted = true;
            }
        }
        // 条件（wasWearingDeleted）が成り立つか判定し、該当する場合の処理を実行します
        if (wasWearingDeleted) {
            // メモリ上の最新変更をバックエンド API 経由で MySQL へ同期保存します
            // 【関数呼出】syncStudioStateToBackend()：試着や微調整の連続操作を220msまとめてMySQLへ自動保存予約する
            await syncStudioStateToBackend({ immediate: true });
        }

        // アプリ全体状態 AppState.myCloset を最新値（AppState.myCloset.filter(c => String(c…）に更新します
        AppState.myCloset = AppState.myCloset.filter(c => String(c.id) !== String(itemId));
        // 変数・配列項目 _closetMutationSeq の値を更新・計算します
        _closetMutationSeq++;

        // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
        showToastNotification('手持ちの服をMySQLから削除しました');
        // 【関数呼出】renderManekinStudio()：試着スタジオ全体の会員表示・件数バッジ・各タブの描画を最新化する
        renderManekinStudio(AppState.studioActiveTab);
        // try ブロック内で通信エラーや例外が発生したときに受け止めて安全に処理する catch ブロックです
    } catch (err) {
        // 開発者ツール(F12)のコンソールへデバッグ／エラーログを記録します
        console.warn('MySQLクローゼット削除エラー:', err);
        // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
        showToastNotification('⚠️ MySQLから手持ち服を削除できませんでした（サーバー接続を確認してください）');
    }
}


// ログイン会員の登録服＆購入済み服を MySQL（GET /api/closet/...）から取得してスタジオへ反映します
async function syncClosetFromBackend() {
    // まだログインしていない（またはサーバー発行会員IDでない）状態かを安全チェックします
    if (!AppState.currentUser || !AppState.currentUser.id) {
        // アプリ全体状態 AppState.myCloset を最新値（[]）に更新します
        AppState.myCloset = [];
        // 条件を満たさないため、以降の処理を行わずここで関数を早期終了します
        return;
    }
    // 定数 targetUserId を宣言し、値（AppState.currentUser.id）をセットします
    const targetUserId = AppState.currentUser.id;
    // 条件（typeof isServerUserId === 'function' && !isServerUse…）が成り立つか判定し、該当する場合の処理を実行します
    // 【関数呼出】isServerUserId()：会員IDがデータベース発行の正しい正の数字かどうかを判定する
    if (typeof isServerUserId === 'function' && !isServerUserId(targetUserId)) {
        // アプリ全体状態 AppState.myCloset を最新値（[]）に更新します
        AppState.myCloset = [];
        // 条件を満たさないため、以降の処理を行わずここで関数を早期終了します
        return;
    }

    // 【関数呼出】isMobileLocalStorageMode()：スマホ＆デモ版（localStorage保存）かPC版（MySQL接続）かを判定する
    if (typeof isMobileLocalStorageMode === 'function' && isMobileLocalStorageMode()) {
        // 【関数呼出】lsGetJson()：スマホ版の保存箱（localStorage）からデータを安全に取り出す
        let saved = (typeof lsGetJson === 'function') ? lsGetJson('manekin_ls_closet_' + targetUserId, null) : null;
        if (!Array.isArray(saved)) {
            // 【関数呼出】getDefaultMobileClosetItems()：スマホ版の初回起動時に入れるサンプル手持ち服3点セットを返す
            saved = (typeof getDefaultMobileClosetItems === 'function') ? getDefaultMobileClosetItems() : [];
            if (typeof lsSetJson === 'function') {
                // 【関数呼出】lsSetJson()：スマホ版の保存箱（localStorage）へデータを安全に保存する
                lsSetJson('manekin_ls_closet_' + targetUserId, saved);
            }
        }
        AppState.myCloset = saved;
        const closetBadge = document.getElementById('studio-closet-badge');
        if (closetBadge) closetBadge.textContent = AppState.myCloset.length;
        const mobClosetCnt = document.getElementById('mob-closet-cnt');
        if (mobClosetCnt) mobClosetCnt.textContent = AppState.myCloset.length;
        const homeCloset = document.getElementById('home-stat-closet');
        if (homeCloset) homeCloset.innerHTML = `${AppState.myCloset.length} <small>点</small>`;
        // 【関数呼出】renderStudioClosetList()：3列試着画面の左カラム「手持ちの服」一覧カードを描き直す
        if (typeof renderStudioClosetList === 'function') renderStudioClosetList();
        if (AppState.studioActiveTab === 'closet' && typeof renderPaneClosetGrid === 'function') {
            // 【関数呼出】renderPaneClosetGrid()：スタジオ「マイクローゼット」タブの手持ち服カード一覧を描き直す
            renderPaneClosetGrid();
        }
        return;
    }

    // 定数 fetchStartSeq を宣言し、値（_closetMutationSeq）をセットします
    const fetchStartSeq = _closetMutationSeq;
    // 通信失敗や処理エラーで画面が止まらないよう try ブロックで監視開始します
    try {
        // 定数 apiBase を宣言し、値（(typeof getApiBaseUrl === 'function')）をセットします
        const apiBase = (typeof getApiBaseUrl === 'function')
            // 三項演算子・真(True)の場合の選択値（getApiBaseUrl()）
            // 【関数呼出】getApiBaseUrl()：通信先のPythonサーバーのURL（http://127.0.0.1:8080等）を返す
            ? getApiBaseUrl()
            // 三項演算子・偽(False)の場合の選択値（((window.location.protocol === 'file:' || …）
            : ((window.location.protocol === 'file:' || window.location.port !== '8080') ? 'http://127.0.0.1:8080' : '');
        // Flask バックエンド API（/api/closet/${targetUserId}）へ非同期リクエストを送信し、応答を待ち受けます
        const res = await fetch(`${apiBase}/api/closet/${targetUserId}`, {
            // Cookie（HttpOnly の manekin_session）を API リクエストに同梱送信する必須指定です
            credentials: 'include',
            // ブラウザが昔の通信結果をキャッシュ再利用しないよう 'no-store' を指定します
            cache: 'no-store'
        });
        // 条件（res.ok）が成り立つか判定し、該当する場合の処理を実行します
        if (res.ok) {
            // サーバーから届いた HTTP レスポンスボディを JSON オブジェクトとして読み取り data に入れます
            const data = await res.json();
            // まだログインしていない（またはサーバー発行会員IDでない）状態かを安全チェックします
            if (!AppState.currentUser || String(AppState.currentUser.id) !== String(targetUserId)) return;
            // 条件（fetchStartSeq !== _closetMutationSeq）が成り立つか判定し、該当する場合の処理を実行します
            if (fetchStartSeq !== _closetMutationSeq) return;
            // 条件（data.closet_items && Array.isArray(data.closet_items…）が成り立つか判定し、該当する場合の処理を実行します
            if (data.closet_items && Array.isArray(data.closet_items)) {
                // 定数 mysqlItems を宣言し、値（data.closet_items.map(it => ({）をセットします
                const mysqlItems = data.closet_items.map(it => ({
                    // レコード・商品・コーデを識別する ID プロパティをセットします
                    id: it.item_uid || it.id,
                    // 紐づくブランド商品の元 ID
                    productId: it.product_id,
                    // 商品名またはアイテム名称
                    name: it.name,
                    // 部位カテゴリ（OUTER / TOPS / BOTTOMS / HAT / SHOES）
                    category: it.category,
                    // カラー名
                    color: it.color,
                    // 着用シーズン
                    season: it.season || '通年',
                    // 画像ファイルパスまたは DataURL
                    image: it.image || it.image_url,
                    // ユーザーの手持ち私物であるかどうかのフラグ
                    isOwned: Boolean(it.is_owned),
                    // ストアで購入してクローゼット取り込みされた品かどうかのフラグ
                    isPurchased: Boolean(it.is_purchased),
                    // 単価・価格（円）
                    price: it.price || 0,
                    // 購入した日付
                    purchaseDate: it.purchase_date
                }));

                // アプリ全体状態 AppState.myCloset を最新値（mysqlItems）に更新します
                AppState.myCloset = mysqlItems;
                // 開発者ツール(F12)のコンソールへデバッグ／エラーログを記録します
                console.log(`✨ [MySQL] マイクローゼット同期完了 (user_id=${targetUserId}): ${AppState.myCloset.length} 点`);

                // HTML 要素 #studio-closet-badge を取得して変数 closetBadge に格納します
                const closetBadge = document.getElementById('studio-closet-badge');
                // 条件（closetBadge）が成り立つか判定し、該当する場合の処理を実行します
                if (closetBadge) closetBadge.textContent = AppState.myCloset.length;
                // HTML 要素 #mob-closet-cnt を取得して変数 mobClosetCnt に格納します
                const mobClosetCnt = document.getElementById('mob-closet-cnt');
                // 条件（mobClosetCnt）が成り立つか判定し、該当する場合の処理を実行します
                if (mobClosetCnt) mobClosetCnt.textContent = AppState.myCloset.length;
                // HTML 要素 #home-stat-closet を取得して変数 homeCloset に格納します
                const homeCloset = document.getElementById('home-stat-closet');
                // 条件（homeCloset）が成り立つか判定し、該当する場合の処理を実行します
                if (homeCloset) homeCloset.innerHTML = `${AppState.myCloset.length} <small>点</small>`;

                // 条件（typeof renderStudioClosetList === 'function'）が成り立つか判定し、該当する場合の処理を実行します
                // 【関数呼出】renderStudioClosetList()：3列試着画面の左カラム「手持ちの服」一覧カードを描き直す
                if (typeof renderStudioClosetList === 'function') renderStudioClosetList();
                // 条件（AppState.studioActiveTab === 'closet' && typeof rend…）が成り立つか判定し、該当する場合の処理を実行します
                if (AppState.studioActiveTab === 'closet' && typeof renderPaneClosetGrid === 'function') {
                    // 【関数呼出】renderPaneClosetGrid()：スタジオ「マイクローゼット」タブの手持ち服カード一覧を描き直す
                    renderPaneClosetGrid();
                }
            }
        }
        // try ブロック内で通信エラーや例外が発生したときに受け止めて安全に処理する catch ブロックです
    } catch (e) {
        // 開発者ツール(F12)のコンソールへデバッグ／エラーログを記録します
        console.warn('MySQLクローゼット取得エラー:', e);
    }
}


// ==========================================================================
//  TODAY'S AI STYLING: 現在の気温・日時・季節に応じた動的コーデ提案エンジン
// ==========================================================================

// 気温キャッシュ（過度なAPI通信を防ぐため5分間有効）
let _todayStylingWeatherCache = {
    temp: null,
    tempMin: null,
    tempMax: null,
    weatherText: '',
    locationName: '愛知・名古屋',
    provider: 'JMA',
    fetchedAt: 0
};

// 現在日時（月・時間帯）から愛知（名古屋）のリアルな推定気温を算出するフォールバック関数
function calculateEstimatedTemperature(date = new Date()) {
    const month = date.getMonth() + 1; // 1〜12月
    const hour = date.getHours();       // 0〜23時
    const monthBaseTemps = {
        1: { day: 9, night: 2 },
        2: { day: 10, night: 2 },
        3: { day: 14, night: 5 },
        4: { day: 20, night: 10 },
        5: { day: 24, night: 15 },
        6: { day: 27, night: 20 },
        7: { day: 32, night: 24 },
        8: { day: 34, night: 25 },
        9: { day: 28, night: 20 },
        10: { day: 23, night: 14 },
        11: { day: 16, night: 9 },
        12: { day: 12, night: 4 }
    };
    const base = monthBaseTemps[month] || { day: 18, night: 12 };
    if (hour >= 10 && hour <= 16) {
        return base.day;
    } else if ((hour >= 7 && hour < 10) || (hour > 16 && hour <= 20)) {
        return Math.round((base.day + base.night) / 2);
    }
    return base.night;
}

// 気象庁（JMA）公式予報・アメダスから愛知県（名古屋）の最低気温・最高気温・現在気温・天候を取得する非同期関数
async function fetchCurrentTemperature() {
    const now = Date.now();
    // 5分以内のキャッシュがあれば再利用
    if (_todayStylingWeatherCache.temp !== null && (now - _todayStylingWeatherCache.fetchedAt < 300000)) {
        return _todayStylingWeatherCache;
    }
    // デフォルトの愛知推定気温を即座に計算
    // 【関数呼出】calculateEstimatedTemperature()：気象庁APIが使えない時の代用として現在月・時間帯から名古屋の推定気温を計算する
    const estimatedTemp = calculateEstimatedTemperature(new Date());
    let result = {
        temp: estimatedTemp,
        tempMin: Math.max(estimatedTemp - 5, 0),
        tempMax: estimatedTemp + 4,
        weatherText: '心地よい秋晴れ',
        locationName: '愛知・名古屋',
        provider: '気象庁(JMA)',
        fetchedAt: now
    };

    // 1. 気象庁（JMA）公式APIから愛知県（名古屋）の予報（最低・最高気温・天候）を取得
    try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 2500);

        const jmaRes = await fetch('https://www.jma.go.jp/bosai/forecast/data/forecast/230000.json', {
            signal: controller.signal
        });
        clearTimeout(timeoutId);

        if (jmaRes.ok) {
            const jmaData = await jmaRes.json();
            let parsedMin = null;
            let parsedMax = null;
            let parsedWeather = '晴れ';

            // 天気テキストの抽出（西部: 名古屋）
            try {
                if (jmaData[0] && jmaData[0].timeSeries && jmaData[0].timeSeries[0] && jmaData[0].timeSeries[0].areas) {
                    const area0 = jmaData[0].timeSeries[0].areas[0];
                    if (area0 && area0.weathers && area0.weathers[0]) {
                        parsedWeather = area0.weathers[0].replace(/[\s\u3000]+/g, ' ').trim();
                    }
                }
            } catch (we) { }

            // 気温（最低・最高）の抽出（名古屋: 51106）
            try {
                if (jmaData[0] && jmaData[0].timeSeries && jmaData[0].timeSeries[2] && jmaData[0].timeSeries[2].areas) {
                    for (const a of jmaData[0].timeSeries[2].areas) {
                        if (a.area && (a.area.code === '51106' || a.area.name === '名古屋')) {
                            const nums = (a.temps || []).map(t => parseInt(t, 10)).filter(n => !isNaN(n));
                            if (nums.length > 0) {
                                parsedMin = Math.min(...nums);
                                parsedMax = Math.max(...nums);
                            }
                            break;
                        }
                    }
                }
                // 週間予報から補完
                if (parsedMin === null && jmaData[1] && jmaData[1].timeSeries && jmaData[1].timeSeries[1] && jmaData[1].timeSeries[1].areas) {
                    for (const a of jmaData[1].timeSeries[1].areas) {
                        if (a.area && (a.area.code === '51106' || a.area.name === '名古屋')) {
                            const minNums = (a.tempsMin || []).map(t => parseInt(t, 10)).filter(n => !isNaN(n));
                            const maxNums = (a.tempsMax || []).map(t => parseInt(t, 10)).filter(n => !isNaN(n));
                            if (minNums.length > 0) parsedMin = minNums[0];
                            if (maxNums.length > 0) parsedMax = maxNums[0];
                            break;
                        }
                    }
                }
            } catch (te) { }

            if (parsedMin !== null) {
                result.tempMin = parsedMin;
                result.tempMax = (parsedMax !== null) ? parsedMax : (parsedMin + 7);
                result.weatherText = parsedWeather;
                result.provider = '気象庁(JMA)';
                result.locationName = '愛知・名古屋';
            }
        }
    } catch (jmaErr) {
        // JMA失敗時はフォールバック
    }

    // 2. 気象庁アメダス最新実況から「現在の観測気温」を取得（タイムアウト2秒）
    try {
        const amedasCtrl = new AbortController();
        const amedasTimer = setTimeout(() => amedasCtrl.abort(), 2000);
        const timeRes = await fetch('https://www.jma.go.jp/bosai/amedas/data/latest_time.txt', { signal: amedasCtrl.signal });
        if (timeRes.ok) {
            const timeTxt = (await timeRes.text()).trim();
            const formattedTime = timeTxt.replace(/[-T:]/g, '').split('+')[0];
            const dataRes = await fetch(`https://www.jma.go.jp/bosai/amedas/data/map/${formattedTime}.json`, { signal: amedasCtrl.signal });
            clearTimeout(amedasTimer);
            if (dataRes.ok) {
                const mapData = await dataRes.json();
                const nagoyaAmedas = mapData['51106'];
                if (nagoyaAmedas && nagoyaAmedas.temp && typeof nagoyaAmedas.temp[0] === 'number') {
                    result.temp = Math.round(nagoyaAmedas.temp[0]);
                }
            }
        }
    } catch (amedasErr) {
        // アメダス取得に失敗した場合はOpen-Meteoで現在気温を補完
        if (result.temp === estimatedTemp) {
            try {
                const omCtrl = new AbortController();
                const omTimer = setTimeout(() => omCtrl.abort(), 1500);
                const omRes = await fetch('https://api.open-meteo.com/v1/forecast?latitude=35.1815&longitude=136.9066&current=temperature_2m&timezone=Asia%2FTokyo', { signal: omCtrl.signal });
                clearTimeout(omTimer);
                if (omRes.ok) {
                    const omData = await omRes.json();
                    if (omData && omData.current && typeof omData.current.temperature_2m === 'number') {
                        result.temp = Math.round(omData.current.temperature_2m);
                    }
                }
            } catch (oe) { }
        }
    }

    _todayStylingWeatherCache = result;
    return result;
}

// 現在の日時から季節情報（春・夏・秋・冬）と季節ラベルを判定
function getCurrentSeasonInfo(date = new Date()) {
    const month = date.getMonth() + 1; // 1〜12月
    if (month >= 3 && month <= 5) {
        return { key: 'spring', name: '春', sub: '春の陽気' };
    } else if (month >= 6 && month <= 8) {
        return { key: 'summer', name: '夏', sub: '初夏・真夏' };
    } else if (month >= 9 && month <= 11) {
        return { key: 'autumn', name: '秋', sub: '深まる秋' };
    } else {
        return { key: 'winter', name: '冬', sub: '冬の寒さ' };
    }
}

// 季節ごとのAI提案コーデデータ（MEN / WOMEN それぞれのアイテム・タイトル・説明文）
const SEASONAL_STYLING_PLANS = {
    spring: {
        MEN: {
            title: (temp, w) => `気温${temp}℃・爽やかな春風に映える「スカイオックスフォードシャツ」スタイル`,
            desc: (temp) => `過ごしやすい気温${temp}℃の春風に合わせて、清潔感溢れる「スカイ オックス フォードシャツ」を主役に。手持ちの軽快なスラックスと白スニーカーを合わせることで、好印象な大人のスマートカジュアルが完成します。`,
            outfit: {
                outerId: null,
                topsId: 7, // スカイ オックス フォードシャツ
                bottomsId: 9, // ストレートレープセミフレアスラックス
                shoesName: 'クラシック 白レザースニーカー'
            }
        },
        WOMEN: {
            title: (temp, w) => `気温${temp}℃・春風に揺れる「シアーヘンリーネック × ライトデニム」`,
            desc: (temp) => `軽やかな気温${temp}℃の春にぴったりな「ドット柄シアーヘンリーネッククロップドTシャツ」に、手持ちのライトデニムを合わせて、爽やかで抜け感のある春の旬コーデに。`,
            outfit: {
                outerId: null,
                topsId: 108, // ドット柄シアーヘンリーネッククロップドTシャツ
                bottomsId: 110, // ライトインディゴデニム
                shoesName: 'キャンバススニーカー'
            }
        }
    },
    summer: {
        MEN: {
            title: (temp, w) => `気温${temp}℃・夏の暑さを涼しく乗り切る「軽快アンクルスラックス」コーデ`,
            desc: (temp) => `気温${temp}℃の夏日でも涼しく快適に。「スマートアンクルテーパードイージースラックス」ですっきりとした足元を演出し、シンプルながら洗練された都会的サマーカジュアルに。`,
            outfit: {
                outerId: null,
                topsId: 7, // スカイオックスフォードシャツ
                bottomsId: 11, // スマートアンクルテーパードイージースラックス
                shoesName: 'クラシック 白レザースニーカー'
            }
        },
        WOMEN: {
            title: (temp, w) => `気温${temp}℃・真夏のストリートカジュアル「クロップドT × バギーデニム」`,
            desc: (temp) => `気温${temp}℃の暑い日も涼しげにキマる「クロップドTシャツ」にワイドなデニムを合わせて、開放感とトレンド感を両立したアクティブな夏コーデ。`,
            outfit: {
                outerId: null,
                topsId: 108,
                bottomsId: 111, // バギーデニム
                shoesName: 'サンダル/スニーカー'
            }
        }
    },
    autumn: {
        MEN: {
            title: (temp, w) => `気温${temp}℃・深まる秋の寒暖差に映える「手持ち黒ボトムス × ダブルトレンチコート」`,
            desc: (temp) => `肌寒さを感じる気温${temp}℃に最適。ブランド人気No.1の「オーバードレープ ダブルトレンチコート」にチャコールニットを重ね着。手持ちの黒ボトムスと合わせるだけで、こなれ感のある都会的な秋冬スマートカジュアルが完成します。`,
            outfit: {
                outerId: 1, // オーバードレープ ダブルトレンチコート
                topsId: 6,  // チャコール ブーク ニット
                bottomsId: 9, // ストレートレープセミフレアスラックス
                shoesName: 'クラシック 白レザースニーカー'
            }
        },
        WOMEN: {
            title: (temp, w) => `気温${temp}℃・秋めく街に映える「フリースジャケット × ワイドデニム」`,
            desc: (temp) => `気温${temp}℃の秋の風に寄り添う、ふんわり暖かい「フリースジャケット」にインディゴデニムを合わせた王道カジュアル。手持ちのスニーカーと合わせて親しみやすいスタイルに。`,
            outfit: {
                outerId: 101, // フリースジャケット
                topsId: 106,  // ヘビーウェイトルーズクルーネックスウェット
                bottomsId: 109, // ハイウエストワイドドレープタックトラウザー(インディゴデニム)
                shoesName: '白レザースニーカー'
            }
        }
    },
    winter: {
        MEN: {
            title: (temp, w) => `気温${temp}℃・真冬の冷え込みもおしゃれに包む「暖かボアジャケット × ニット」`,
            desc: (temp) => `冷え込む気温${temp}℃の冬を乗り切る、保温性抜群の「バッファローチェックボアジップジャケット」とニットのレイヤード。手持ちのパンツと合わせるだけで季節感あふれるトレンド防寒スタイルに。`,
            outfit: {
                outerId: 4, // バッファローチェックボアジップジャケット
                topsId: 6, // チャコール ブーク ニット
                bottomsId: 10, // 2WAYデタッチャブルナイロンカーゴパンツ
                shoesName: 'ボリュームソールスニーカー'
            }
        },
        WOMEN: {
            title: (temp, w) => `気温${temp}℃・真冬の寒さを防ぐ「グリッドパフジャケット × シャギーニット」`,
            desc: (temp) => `凍えるような気温${temp}℃でも抜群の暖かさを誇る「グリッドパフジャケット」とふわふわのシャギーニット。手持ちのスウェットパンツと合わせた旬の冬コーデ。`,
            outfit: {
                outerId: 102, // グリッドパフジャケット
                topsId: 105, // シャギーニットオーバーサイズクルーネックセーター
                bottomsId: 112, // タックイージーワイドスウェットパンツ
                shoesName: 'スニーカー'
            }
        }
    }
};

// バナー描画用内部ヘルパー
function renderTodayStylingBanner(temp, weatherText, seasonInfo, gender, month, date, locationName = '愛知・名古屋', tempMin = null, tempMax = null, provider = '気象庁(JMA)') {
    const badgeElem = document.getElementById('today-styling-badge');
    const titleElem = document.getElementById('today-styling-title');
    const descElem = document.getElementById('today-styling-desc');
    const btnElem = document.getElementById('btn-apply-today-styling');
    if (!titleElem || !descElem) return;

    const planGroup = SEASONAL_STYLING_PLANS[seasonInfo.key] || SEASONAL_STYLING_PLANS.autumn;
    const plan = planGroup[gender] || planGroup.MEN;

    const hasMinMax = (tempMin !== null && tempMax !== null);
    const minMaxLabel = hasMinMax ? `最低${tempMin}℃ / 最高${tempMax}℃ (現在${temp}℃)` : `気温${temp}℃`;

    if (badgeElem) {
        badgeElem.innerHTML = `TODAY'S AI STYLING ・ <span>${seasonInfo.name}（${month}月${date}日 ${locationName} ${minMaxLabel} / ${weatherText} 【${provider}】）</span>`;
    }
    const rawTitle = plan.title(tempMin !== null ? tempMin : temp, weatherText);
    const cleanTitle = rawTitle.replace(/^気温\d+℃・/, '');
    const titlePrefix = hasMinMax ? `【${locationName} 最低${tempMin}℃ / 最高${tempMax}℃】` : `【${locationName} 気温${temp}℃】`;
    titleElem.textContent = `${titlePrefix}${cleanTitle}`;

    // 最低気温と朝晩の寒暖差に合わせたアドバイス文
    let adviceText = '';
    if (hasMinMax) {
        const diff = tempMax - tempMin;
        if (diff >= 7) {
            adviceText = `【気象庁予報：最低${tempMin}℃ / 最高${tempMax}℃】寒暖差が${diff}℃と大きいため、朝晩の冷え込みに備えて羽織れるアウターが快適です。`;
        } else {
            adviceText = `【気象庁予報：最低${tempMin}℃ / 最高${tempMax}℃】肌寒さを防ぎ快適に過ごせるコーデです。`;
        }
    }
    descElem.textContent = adviceText ? `${adviceText} ${plan.desc(tempMin !== null ? tempMin : temp)}` : plan.desc(temp);

    if (btnElem) {
        btnElem.textContent = `最低${tempMin !== null ? tempMin : temp}℃対応の${seasonInfo.name}おすすめを試着する`;
    }
}

// TODAY'S AI STYLING バナーの気温と提案テキストを更新（気象庁JMAの愛知・名古屋最低気温と連動）
async function updateTodaySeasonalStyling() {
    const now = new Date();
    const month = now.getMonth() + 1;
    const date = now.getDate();
    // 【関数呼出】getCurrentSeasonInfo()：現在の日付から季節（春・夏・秋・冬）と季節ラベルを判定する
    const seasonInfo = getCurrentSeasonInfo(now);
    const gender = (AppState.studioGender === 'WOMEN') ? 'WOMEN' : 'MEN';

    // 1. まず即座に愛知の推定気温で仮描画（待たずに即時表示）
    // 【関数呼出】calculateEstimatedTemperature()：気象庁APIが使えない時の代用として現在月・時間帯から名古屋の推定気温を計算する
    const initialTemp = calculateEstimatedTemperature(now);
    // 【関数呼出】renderTodayStylingBanner()：ホーム画面の「TODAY'S AI STYLING」バナーに気温とコーデ提案を描画する
    renderTodayStylingBanner(initialTemp, '穏やか', seasonInfo, gender, month, date, '愛知・名古屋', Math.max(initialTemp - 5, 0), initialTemp + 4, '気象庁(JMA)推定');

    // 2. 非同期で気象庁（JMA）公式から名古屋の最低気温・最高気温・現在気温を取得してスムーズに更新
    try {
        // 【関数呼出】fetchCurrentTemperature()：気象庁APIから愛知県（名古屋）の最低・最高・現在気温と天候を取得する
        const weather = await fetchCurrentTemperature();
        if (weather && weather.temp !== null) {
            // 【関数呼出】renderTodayStylingBanner()：ホーム画面の「TODAY'S AI STYLING」バナーに気温とコーデ提案を描画する
            renderTodayStylingBanner(
                weather.temp,
                weather.weatherText,
                seasonInfo,
                gender,
                month,
                date,
                weather.locationName || '愛知・名古屋',
                weather.tempMin,
                weather.tempMax,
                weather.provider || '気象庁(JMA)'
            );
        }
    } catch (e) {
        // エラー時は初期描画を維持
    }
}

// 季節・現在日時に合わせたおすすめコーデを一括でマネキンに着せ替えます
function applyTodaySeasonalPresetLook() {
    const now = new Date();
    // 【関数呼出】getCurrentSeasonInfo()：現在の日付から季節（春・夏・秋・冬）と季節ラベルを判定する
    const seasonInfo = getCurrentSeasonInfo(now);
    const gender = (AppState.studioGender === 'WOMEN') ? 'WOMEN' : 'MEN';
    const planGroup = SEASONAL_STYLING_PLANS[seasonInfo.key] || SEASONAL_STYLING_PLANS.autumn;
    const plan = planGroup[gender] || planGroup.MEN;

    const newOutfit = {
        hat: null,
        outer: null,
        tops: null,
        bottoms: null,
        shoes: null
    };

    // アウター
    if (plan.outfit.outerId) {
        const outerProd = SAMPLE_PRODUCTS.find(p => p.id === plan.outfit.outerId);
        if (outerProd) {
            newOutfit.outer = {
                id: outerProd.id,
                name: outerProd.name,
                category: outerProd.category,
                color: outerProd.color || 'STANDARD',
                price: outerProd.price,
                image: outerProd.image,
                isOwned: false
            };
        }
    }

    // トップス
    if (plan.outfit.topsId) {
        const topsProd = SAMPLE_PRODUCTS.find(p => p.id === plan.outfit.topsId);
        if (topsProd) {
            newOutfit.tops = {
                id: topsProd.id,
                name: topsProd.name,
                category: topsProd.category,
                color: topsProd.color || 'STANDARD',
                price: topsProd.price,
                image: topsProd.image,
                isOwned: false
            };
        }
    }

    // ボトムス（手持ち服があればそれを優先、なければ商品）
    const ownedBottom = AppState.myCloset.find(c => c.category === 'BOTTOMS');
    if (ownedBottom) {
        newOutfit.bottoms = {
            id: ownedBottom.id,
            name: ownedBottom.name,
            category: ownedBottom.category,
            color: ownedBottom.color,
            isOwned: true,
            image: ownedBottom.image
        };
    } else if (plan.outfit.bottomsId) {
        const botProd = SAMPLE_PRODUCTS.find(p => p.id === plan.outfit.bottomsId);
        if (botProd) {
            newOutfit.bottoms = {
                id: botProd.id,
                name: botProd.name,
                category: botProd.category,
                color: botProd.color || 'STANDARD',
                price: botProd.price,
                image: botProd.image,
                isOwned: false
            };
        }
    }

    // シューズ
    const ownedShoes = AppState.myCloset.find(c => c.category === 'SHOES');
    if (ownedShoes) {
        newOutfit.shoes = {
            id: ownedShoes.id,
            name: ownedShoes.name,
            category: ownedShoes.category,
            color: ownedShoes.color,
            isOwned: true,
            image: ownedShoes.image
        };
    } else {
        newOutfit.shoes = {
            id: 'c_shoes_fallback',
            name: plan.outfit.shoesName || 'クラシック 白レザースニーカー',
            category: 'SHOES',
            color: 'WHITE',
            isOwned: true,
            // 【関数呼出】getCategoryFallbackImage()：画像読み込み失敗時にカテゴリ別の代用画像パスを返す
            image: getCategoryFallbackImage('SHOES')
        };
    }

    AppState.currentOutfit = newOutfit;
    // 【関数呼出】syncStudioStateToBackend()：試着や微調整の連続操作を220msまとめてMySQLへ自動保存予約する
    syncStudioStateToBackend({ immediate: true });
    const minText = (_todayStylingWeatherCache.tempMin !== null) ? ` 最低${_todayStylingWeatherCache.tempMin}℃対応` : '';
    // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
    showToastNotification(`【気象庁 名古屋${minText}】${seasonInfo.name}のおすすめコーデをマネキンにセットしました`);
    // 【関数呼出】switchStudioTab()：MANEKIN AIスタジオ上部のタブ（ホーム／クローゼット／試着／保存済み等）を切り替える
    switchStudioTab('create');
}

// 既存互換用ラッパー
function applyPresetLook(lookKey) {
    // 【関数呼出】applyTodaySeasonalPresetLook()：現在の季節・気温に合わせたおすすめコーデをマネキンへ一括着せ替えする
    applyTodaySeasonalPresetLook();
}


// 再代入可能な変数 _studioStateSyncTimer を宣言し、値（null）をセットします
let _studioStateSyncTimer = null;
// 再代入可能な変数 _studioStateSyncSeq を宣言し、値（0）をセットします
let _studioStateSyncSeq = 0;
// 再代入可能な変数 _lastStudioSyncErrorToastAt を宣言し、値（0）をセットします
let _lastStudioSyncErrorToastAt = 0;


// 現在のマネキン着用状態・位置調整・性別設定を MySQL（POST /api/studio-state/save）へ送信します（keepalive対応）
async function sendStudioStateRequest(targetUserId, outfitSnapshot, offsetsSnapshot, genderSnapshot) {
    // 条件（typeof isServerUserId === 'function' && !isServerUse…）が成り立つか判定し、該当する場合の処理を実行します
    // 【関数呼出】isServerUserId()：会員IDがデータベース発行の正しい正の数字かどうかを判定する
    if (typeof isServerUserId === 'function' && !isServerUserId(targetUserId)) {
        // 処理結果の基準値として false を呼び出し元へ返して関数を終了します
        return false;
    }
    // 【関数呼出】isMobileLocalStorageMode()：スマホ＆デモ版（localStorage保存）かPC版（MySQL接続）かを判定する
    if (typeof isMobileLocalStorageMode === 'function' && isMobileLocalStorageMode()) {
        if (typeof lsSetJson === 'function') {
            // 【関数呼出】lsSetJson()：スマホ版の保存箱（localStorage）へデータを安全に保存する
            lsSetJson('manekin_ls_studio_' + targetUserId, {
                current_outfit: outfitSnapshot,
                fitting_offsets: offsetsSnapshot,
                studio_gender: genderSnapshot
            });
        }
        return true;
    }
    // 定数 apiBase を宣言し、値（(typeof getApiBaseUrl === 'function')）をセットします
    const apiBase = (typeof getApiBaseUrl === 'function')
        // 三項演算子・真(True)の場合の選択値（getApiBaseUrl()）
        // 【関数呼出】getApiBaseUrl()：通信先のPythonサーバーのURL（http://127.0.0.1:8080等）を返す
        ? getApiBaseUrl()
        // 三項演算子・偽(False)の場合の選択値（((window.location.protocol === 'file:' || …）
        : ((window.location.protocol === 'file:' || window.location.port !== '8080') ? 'http://127.0.0.1:8080' : '');
    // 通信失敗や処理エラーで画面が止まらないよう try ブロックで監視開始します
    try {
        // Flask バックエンド API（/api/studio-state/save）へ非同期リクエストを送信し、応答を待ち受けます
        const res = await fetch(`${apiBase}/api/studio-state/save`, {
            // HTTP 通信メソッド（GET=取得 / POST=送信作成 / DELETE=削除）を指定します
            method: 'POST',
            // サーバーへ送るデータの形式が JSON であることを伝える Content-Type ヘッダです
            headers: { 'Content-Type': 'application/json' },
            // Cookie（HttpOnly の manekin_session）を API リクエストに同梱送信する必須指定です
            credentials: 'include',
            // JavaScript オブジェクトを JSON 文字列へ変換して送信ボディに乗せます
            body: JSON.stringify({
                // MySQL でどの会員アカウントのデータか区別するための user_id をセットします
                user_id: targetUserId,
                // マネキンの全5部位着用状態オブジェクトを送信データにセットします
                current_outfit: outfitSnapshot,
                // 部位ごとの X/Y・拡大率・サイズ設定マップを送信データにセットします
                fitting_offsets: offsetsSnapshot,
                // 現在のマネキン性別設定（'MEN' / 'WOMEN'）をセットします
                studio_gender: genderSnapshot
            })
        });
        // HTTP 応答ステータスがエラー（4xx / 5xx）だった場合に例外として異常ルートへ飛ばします
        if (!res.ok) throw new Error('Studio state save failed');
        // 処理結果の基準値として true を呼び出し元へ返して関数を終了します
        return true;
        // try ブロック内で通信エラーや例外が発生したときに受け止めて安全に処理する catch ブロックです
    } catch (e) {
        // 開発者ツール(F12)のコンソールへデバッグ／エラーログを記録します
        console.warn('MySQLスタジオ状態保存エラー:', e);
        // 定数 now を宣言し、値（Date.now()）をセットします
        const now = Date.now();
        // 条件（now - _lastStudioSyncErrorToastAt > 3000）が成り立つか判定し、該当する場合の処理を実行します
        if (now - _lastStudioSyncErrorToastAt > 3000) {
            // 変数・配列項目 _lastStudioSyncErrorToastAt の値を更新・計算します
            _lastStudioSyncErrorToastAt = now;
            // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
            showToastNotification('⚠️ スタジオ試着状態のMySQL保存に失敗しました（サーバー接続を確認してください）');
        }
        // 処理結果の基準値として false を呼び出し元へ返して関数を終了します
        return false;
    }
}


// 遅延保存(デバウンス)待ちのスタジオ変更が残っていればタイマーを即解除して先に MySQL 送信を完了させます
function flushPendingStudioStateSync() {
    // 条件（!_studioStateSyncTimer）が成り立つか判定し、該当する場合の処理を実行します
    if (!_studioStateSyncTimer) return Promise.resolve(false);
    // 遅延実行タイマーのセットまたは重複防止用キャンセルを行います
    clearTimeout(_studioStateSyncTimer);
    // 変数・配列項目 _studioStateSyncTimer の値を更新・計算します
    _studioStateSyncTimer = null;

    // まだログインしていない（またはサーバー発行会員IDでない）状態かを安全チェックします
    // 【関数呼出】isServerUserId()：会員IDがデータベース発行の正しい正の数字かどうかを判定する
    if (!AppState.currentUser || (typeof isServerUserId === 'function' && !isServerUserId(AppState.currentUser.id))) {
        // 結果（Promise.resolve(false)）を呼び出し元へ返却します
        return Promise.resolve(false);
    }
    // 定数 targetUserId を宣言し、値（AppState.currentUser.id）をセットします
    const targetUserId = AppState.currentUser.id;
    // 元配列・元オブジェクトへの参照切り離し（ディープコピー）を作成して outfitSnapshot に保存します
    const outfitSnapshot = JSON.parse(JSON.stringify(AppState.currentOutfit || { hat: null, outer: null, tops: null, bottoms: null, shoes: null }));
    // 元配列・元オブジェクトへの参照切り離し（ディープコピー）を作成して offsetsSnapshot に保存します
    // 【関数呼出】getDefaultFittingOffsets()：マネキン試着時の服の初期位置・サイズ倍率のデフォルト値を返す
    const offsetsSnapshot = JSON.parse(JSON.stringify(AppState.fittingOffsets || getDefaultFittingOffsets()));
    // 定数 genderSnapshot を宣言し、値（(AppState.studioGender === 'WOMEN') ? …）をセットします
    const genderSnapshot = (AppState.studioGender === 'WOMEN') ? 'WOMEN' : 'MEN';
    // 結果（sendStudioStateRequest(targetUserId, outfitSnaps…）を呼び出し元へ返却します
    // 【関数呼出】sendStudioStateRequest()：マネキンの着用服・位置調整・性別をMySQLまたは保存箱へ保存送信する
    return sendStudioStateRequest(targetUserId, outfitSnapshot, offsetsSnapshot, genderSnapshot);
}


// 試着や位置微調整の連続操作をまとめるデバウンス付き(220ms後)MySQL自動保存スケジューラです
function syncStudioStateToBackend(options = {}) {
    // まだログインしていない（またはサーバー発行会員IDでない）状態かを安全チェックします
    // 【関数呼出】isServerUserId()：会員IDがデータベース発行の正しい正の数字かどうかを判定する
    if (!AppState.currentUser || (typeof isServerUserId === 'function' && !isServerUserId(AppState.currentUser.id))) {
        // 結果（Promise.resolve(false)）を呼び出し元へ返却します
        return Promise.resolve(false);
    }
    // 定数 targetUserId を宣言し、値（AppState.currentUser.id）をセットします
    const targetUserId = AppState.currentUser.id;
    // 定数 immediate を宣言し、値（!!options.immediate）をセットします
    const immediate = !!options.immediate;

    // 条件（_studioStateSyncTimer）が成り立つか判定し、該当する場合の処理を実行します
    if (_studioStateSyncTimer) {
        // 遅延実行タイマーのセットまたは重複防止用キャンセルを行います
        clearTimeout(_studioStateSyncTimer);
        // 変数・配列項目 _studioStateSyncTimer の値を更新・計算します
        _studioStateSyncTimer = null;
    }

    // 元配列・元オブジェクトへの参照切り離し（ディープコピー）を作成して outfitSnapshot に保存します
    const outfitSnapshot = JSON.parse(JSON.stringify(AppState.currentOutfit || { hat: null, outer: null, tops: null, bottoms: null, shoes: null }));
    // 元配列・元オブジェクトへの参照切り離し（ディープコピー）を作成して offsetsSnapshot に保存します
    // 【関数呼出】getDefaultFittingOffsets()：マネキン試着時の服の初期位置・サイズ倍率のデフォルト値を返す
    const offsetsSnapshot = JSON.parse(JSON.stringify(AppState.fittingOffsets || getDefaultFittingOffsets()));
    // 定数 genderSnapshot を宣言し、値（(AppState.studioGender === 'WOMEN') ? …）をセットします
    const genderSnapshot = (AppState.studioGender === 'WOMEN') ? 'WOMEN' : 'MEN';
    // 定数 seq を宣言し、値（++_studioStateSyncSeq）をセットします
    const seq = ++_studioStateSyncSeq;

    // 条件（immediate）が成り立つか判定し、該当する場合の処理を実行します
    if (immediate) {
        // 結果（sendStudioStateRequest(targetUserId, outfitSnaps…）を呼び出し元へ返却します
        // 【関数呼出】sendStudioStateRequest()：マネキンの着用服・位置調整・性別をMySQLまたは保存箱へ保存送信する
        return sendStudioStateRequest(targetUserId, outfitSnapshot, offsetsSnapshot, genderSnapshot);
    }

    // 非同期完了を await で待てる Promise オブジェクトを作成して返します
    return new Promise((resolve) => {
        // 遅延実行タイマーのセットまたは重複防止用キャンセルを行います
        _studioStateSyncTimer = setTimeout(async () => {
            // 変数・配列項目 _studioStateSyncTimer の値を更新・計算します
            _studioStateSyncTimer = null;
            // まだログインしていない（またはサーバー発行会員IDでない）状態かを安全チェックします
            if (!AppState.currentUser || String(AppState.currentUser.id) !== String(targetUserId) || seq !== _studioStateSyncSeq) {
                // 非同期 Promise を完了し、結果値（false）を呼び出し元へ返します
                resolve(false);
                // 条件を満たさないため、以降の処理を行わずここで関数を早期終了します
                return;
            }
            // 定数 ok を宣言し、値（await sendStudioStateRequest(targetUse…）をセットします
            // 【関数呼出】sendStudioStateRequest()：マネキンの着用服・位置調整・性別をMySQLまたは保存箱へ保存送信する
            const ok = await sendStudioStateRequest(targetUserId, outfitSnapshot, offsetsSnapshot, genderSnapshot);
            // 非同期 Promise を完了し、結果値（ok）を呼び出し元へ返します
            resolve(ok);
            // 上の処理を指定ミリ秒後（400ms 後）に実行するタイマー呼び出しを閉じます
        }, 400);
    });
}


// ログイン後・スタジオ遷移時に MySQL（GET /api/studio-state/...）から前回の試着服と微調整値を復元します
async function syncStudioStateFromBackend() {
    // まだログインしていない（またはサーバー発行会員IDでない）状態かを安全チェックします
    // 【関数呼出】isServerUserId()：会員IDがデータベース発行の正しい正の数字かどうかを判定する
    if (!AppState.currentUser || (typeof isServerUserId === 'function' && !isServerUserId(AppState.currentUser.id))) {
        // 条件を満たさないため、以降の処理を行わずここで関数を早期終了します
        return;
    }
    // 定数 targetUserId を宣言し、値（AppState.currentUser.id）をセットします
    const targetUserId = AppState.currentUser.id;

    // 【関数呼出】isMobileLocalStorageMode()：スマホ＆デモ版（localStorage保存）かPC版（MySQL接続）かを判定する
    if (typeof isMobileLocalStorageMode === 'function' && isMobileLocalStorageMode()) {
        // 【関数呼出】lsGetJson()：スマホ版の保存箱（localStorage）からデータを安全に取り出す
        const saved = (typeof lsGetJson === 'function') ? lsGetJson('manekin_ls_studio_' + targetUserId, null) : null;
        if (saved && typeof saved === 'object') {
            AppState.currentOutfit = saved.current_outfit || { hat: null, outer: null, tops: null, bottoms: null, shoes: null };
            // 自動整列エンジン導入前の古い手動 x/y ズレが残らないよう、未バージョン時は位置を 0 に正規化します（ブランドサイズは保持）
            const rawOff = saved.fitting_offsets || getDefaultFittingOffsets();
            if (!rawOff._autoFitV2) {
                const cleanOff = getDefaultFittingOffsets();
                ['hat', 'outer', 'tops', 'bottoms', 'shoes'].forEach(k => {
                    if (rawOff[k] && rawOff[k].brandSize) {
                        cleanOff[k].brandSize = rawOff[k].brandSize;
                        cleanOff[k].scale = BRAND_SIZE_SCALES[rawOff[k].brandSize] || 100;
                    }
                });
                cleanOff._autoFitV2 = true;
                AppState.fittingOffsets = cleanOff;
            } else {
                AppState.fittingOffsets = rawOff;
            }
            AppState.studioGender = (saved.studio_gender === 'WOMEN') ? 'WOMEN' : 'MEN';
        } else {
            AppState.currentOutfit = { hat: null, outer: null, tops: null, bottoms: null, shoes: null };
            // 【関数呼出】getDefaultFittingOffsets()：マネキン試着時の服の初期位置・サイズ倍率のデフォルト値を返す
            AppState.fittingOffsets = getDefaultFittingOffsets();
            AppState.fittingOffsets._autoFitV2 = true;
            AppState.studioGender = 'MEN';
        }
        // 【関数呼出】syncGenderToggleUI()：ツールバーのMEN／WOMEN性別ボタンの選択状態を最新に揃える
        syncGenderToggleUI();
        // 【関数呼出】renderMannequinStage()：中央のマネキン試着室（5部位の服レイヤー・着用バー・合計金額）を描き直す
        if (typeof renderMannequinStage === 'function') renderMannequinStage();
        // 【関数呼出】renderStudioClosetList()：3列試着画面の左カラム「手持ちの服」一覧カードを描き直す
        if (typeof renderStudioClosetList === 'function') renderStudioClosetList();
        // 【関数呼出】renderStudioBrandList()：3列試着画面の右カラム「ブランド商品」一覧を描き直す
        if (typeof renderStudioBrandList === 'function') renderStudioBrandList();
        // 【関数呼出】updateAIStylingComment()：現在の着用コーデを解析してAIスコアとスタイリングアドバイスを更新する
        if (typeof updateAIStylingComment === 'function') updateAIStylingComment();
        return;
    }

    // 定数 fetchStartSeq を宣言し、値（_studioStateSyncSeq）をセットします
    const fetchStartSeq = _studioStateSyncSeq;
    // 定数 apiBase を宣言し、値（(typeof getApiBaseUrl === 'function')）をセットします
    const apiBase = (typeof getApiBaseUrl === 'function')
        // 三項演算子・真(True)の場合の選択値（getApiBaseUrl()）
        // 【関数呼出】getApiBaseUrl()：通信先のPythonサーバーのURL（http://127.0.0.1:8080等）を返す
        ? getApiBaseUrl()
        // 三項演算子・偽(False)の場合の選択値（((window.location.protocol === 'file:' || …）
        : ((window.location.protocol === 'file:' || window.location.port !== '8080') ? 'http://127.0.0.1:8080' : '');

    // 通信失敗や処理エラーで画面が止まらないよう try ブロックで監視開始します
    try {
        // Flask バックエンド API（/api/studio-state/${targetUserId}）へ非同期リクエストを送信し、応答を待ち受けます
        const res = await fetch(`${apiBase}/api/studio-state/${targetUserId}`, {
            // Cookie（HttpOnly の manekin_session）を API リクエストに同梱送信する必須指定です
            credentials: 'include',
            // ブラウザが昔の通信結果をキャッシュ再利用しないよう 'no-store' を指定します
            cache: 'no-store'
        });
        // HTTP 応答ステータスがエラー（4xx / 5xx）だった場合に例外として異常ルートへ飛ばします
        if (!res.ok) throw new Error('Studio state fetch failed');
        // サーバーから届いた HTTP レスポンスボディを JSON オブジェクトとして読み取り data に入れます
        const data = await res.json();
        // まだログインしていない（またはサーバー発行会員IDでない）状態かを安全チェックします
        if (!AppState.currentUser || String(AppState.currentUser.id) !== String(targetUserId)) return;
        // 条件（fetchStartSeq !== _studioStateSyncSeq）が成り立つか判定し、該当する場合の処理を実行します
        if (fetchStartSeq !== _studioStateSyncSeq) return;

        // 条件（data.exists && data.studio_state）が成り立つか判定し、該当する場合の処理を実行します
        if (data.exists && data.studio_state) {
            // アプリ全体状態 AppState.currentOutfit を最新値（data.studio_state.current_outfit || { …）に更新します
            AppState.currentOutfit = data.studio_state.current_outfit || { hat: null, outer: null, tops: null, bottoms: null, shoes: null };
            // 自動整列エンジン導入前の古い手動 x/y ズレが残らないよう、未バージョン時は位置を 0 に正規化します（ブランドサイズは保持）
            const rawOff = data.studio_state.fitting_offsets || getDefaultFittingOffsets();
            if (!rawOff._autoFitV2) {
                const cleanOff = getDefaultFittingOffsets();
                ['hat', 'outer', 'tops', 'bottoms', 'shoes'].forEach(k => {
                    if (rawOff[k] && rawOff[k].brandSize) {
                        cleanOff[k].brandSize = rawOff[k].brandSize;
                        cleanOff[k].scale = BRAND_SIZE_SCALES[rawOff[k].brandSize] || 100;
                    }
                });
                cleanOff._autoFitV2 = true;
                AppState.fittingOffsets = cleanOff;
            } else {
                AppState.fittingOffsets = rawOff;
            }
            // アプリ全体状態 AppState.studioGender を最新値（(data.studio_state.studio_gender === '…）に更新します
            AppState.studioGender = (data.studio_state.studio_gender === 'WOMEN') ? 'WOMEN' : 'MEN';
            // 上記の if 条件に当てはまらなかった場合の分岐処理です
        } else {
            // アプリ全体状態 AppState.currentOutfit を最新値（{ hat: null, outer: null, tops: null, …）に更新します
            AppState.currentOutfit = { hat: null, outer: null, tops: null, bottoms: null, shoes: null };
            // アプリ全体状態 AppState.fittingOffsets を最新値（getDefaultFittingOffsets()）に更新します
            // 【関数呼出】getDefaultFittingOffsets()：マネキン試着時の服の初期位置・サイズ倍率のデフォルト値を返す
            AppState.fittingOffsets = getDefaultFittingOffsets();
            AppState.fittingOffsets._autoFitV2 = true;
            // アプリ全体状態 AppState.studioGender を最新値（'MEN'）に更新します
            AppState.studioGender = 'MEN';
        }

        // 【関数呼出】syncGenderToggleUI()：ツールバーのMEN／WOMEN性別ボタンの選択状態を最新に揃える
        syncGenderToggleUI();
        // 条件（typeof renderMannequinStage === 'function'）が成り立つか判定し、該当する場合の処理を実行します
        // 【関数呼出】renderMannequinStage()：中央のマネキン試着室（5部位の服レイヤー・着用バー・合計金額）を描き直す
        if (typeof renderMannequinStage === 'function') renderMannequinStage();
        // 条件（typeof renderStudioClosetList === 'function'）が成り立つか判定し、該当する場合の処理を実行します
        // 【関数呼出】renderStudioClosetList()：3列試着画面の左カラム「手持ちの服」一覧カードを描き直す
        if (typeof renderStudioClosetList === 'function') renderStudioClosetList();
        // 条件（typeof renderStudioBrandList === 'function'）が成り立つか判定し、該当する場合の処理を実行します
        // 【関数呼出】renderStudioBrandList()：3列試着画面の右カラム「ブランド商品」一覧を描き直す
        if (typeof renderStudioBrandList === 'function') renderStudioBrandList();
        // 条件（typeof updateAIStylingComment === 'function'）が成り立つか判定し、該当する場合の処理を実行します
        // 【関数呼出】updateAIStylingComment()：現在の着用コーデを解析してAIスコアとスタイリングアドバイスを更新する
        if (typeof updateAIStylingComment === 'function') updateAIStylingComment();
        // try ブロック内で通信エラーや例外が発生したときに受け止めて安全に処理する catch ブロックです
    } catch (e) {
        // 開発者ツール(F12)のコンソールへデバッグ／エラーログを記録します
        console.warn('MySQLスタジオ状態取得エラー:', e);
    }
}


// 身長・体型・好みのテイスト設定をメモリ反映してスタジオプロフィール完了通知を出します
function handleSaveBodyProfile(e) {
    // 【関数呼出】preventDefault()：フォーム送信によるブラウザ標準のページ再読み込みを止める組み込み関数
    e.preventDefault();
    // HTML 要素 #body-height を取得して変数 height に格納します
    const height = document.getElementById('body-height')?.value || 172;
    // HTML 要素 #body-type を取得して変数 type に格納します
    const type = document.getElementById('body-type')?.value || 'REGULAR';
    // HTML 要素 #style-taste を取得して変数 taste に格納します
    const taste = document.getElementById('style-taste')?.value || 'MINIMAL';

    // アプリ全体状態 AppState.userBodyProfile を最新値（{ height, bodyType: type, styleTaste: …）に更新します
    AppState.userBodyProfile = { height, bodyType: type, styleTaste: taste };

    // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
    showToastNotification('体型および好みの設定を反映しました');
}


// ==========================================================================
//  8. 日本語カテゴリ／カラーHEX変換・通知用補助ヘルパー関数
// ==========================================================================
// 英語カテゴリ('HAT'〜'SHOES')を見やすい日本語表示名へ変換する補助関数です
function getCategoryNameJP(cat) {
    // 値（cat)）に応じて処理ケースを分岐する switch 文を開始します
    switch (cat) {
        // 値が 'OUTER' 系だった場合、対応値 'アウター' を即返却します
        case 'OUTER': return 'アウター';
        // 値が 'TOPS' 系だった場合、対応値 'トップス' を即返却します
        case 'TOPS': return 'トップス';
        // 値が 'BOTTOMS' 系だった場合、対応値 'ボトムス' を即返却します
        case 'BOTTOMS': return 'ボトムス';
        // 値が 'SHOES' 系だった場合、対応値 '靴' を即返却します
        case 'SHOES': return '靴';
        // 値が 'HAT' 系だった場合、対応値 '帽子' を即返却します
        case 'HAT': case 'HATS': case 'CAP': return '帽子';
        // オブジェクトの 'default' プロパティ値を設定します
        default: return cat;
    }
}


// カラー名('BLACK'/'WHITE'/'NAVY'等)からAIカラーパレットドット用の16進カラーコードを返します
function getColorHex(colorName) {
    // 値（colorName)）に応じて処理ケースを分岐する switch 文を開始します
    switch (colorName) {
        // 値が 'BLACK' 系だった場合、対応値 '#111111' を即返却します
        case 'BLACK': return '#111111';
        // 値が 'WHITE' 系だった場合、対応値 '#ffffff' を即返却します
        case 'WHITE': return '#ffffff';
        // 値が 'CHARCOAL' 系だった場合、対応値 '#333333' を即返却します
        case 'CHARCOAL': return '#333333';
        // 値が 'GREY' 系だった場合、対応値 '#888888' を即返却します
        case 'GREY': case 'ASH GREY': case 'HEATHER GREY': return '#888888';
        // 値が 'NAVY' 系だった場合、対応値 '#1a2a44' を即返却します
        case 'NAVY': return '#1a2a44';
        // 値が 'BEIGE' 系だった場合、対応値 '#e8ddcb' を即返却します
        case 'BEIGE': case 'ECRU': return '#e8ddcb';
        // 値が 'BROWN' 系だった場合、対応値 '#593822' を即返却します
        case 'BROWN': case 'DARK BROWN': return '#593822';
        // 値が 'BLUE' 系だった場合、対応値 '#2b5876' を即返却します
        case 'BLUE': case 'VINTAGE BLUE': return '#3b82f6';
        case 'GREEN': case 'KHAKI': case 'OLIVE': return '#4b6043';
        case 'RED': case 'WINE': case 'BURGUNDY': return '#b91c1c';
        case 'PINK': return '#ec7aa0';
        case 'PURPLE': return '#7c5cbf';
        case 'YELLOW': return '#eab308';
        // オブジェクトの 'default' プロパティ値を設定します
        default: return '#666666';
    }
}


// toast.js の showToast があればそちらを使い、無ければコンソール代替する通知ラッパーです
function showToastNotification(message) {
    // 条件（typeof showToast === 'function'）が成り立つか判定し、該当する場合の処理を実行します
    if (typeof showToast === 'function') {
        // 画面右下のトースト通知バナーで操作結果や案内メッセージをユーザーへ知らせます
        showToast(message);
    }
}

// 変数・配列項目 window.syncClosetFromBackend の値を更新・計算します
window.syncClosetFromBackend = syncClosetFromBackend;
// 変数・配列項目 window.syncOutfitsFromBackend の値を更新・計算します
window.syncOutfitsFromBackend = syncOutfitsFromBackend;
// メモリ上の最新変更をバックエンド API 経由で MySQL へ同期保存します
window.syncStudioStateToBackend = syncStudioStateToBackend;
// 変数・配列項目 window.syncStudioStateFromBacken… の値を更新・計算します
window.syncStudioStateFromBackend = syncStudioStateFromBackend;
// デバウンス待ち中の試着変更があれば先に MySQL へ確定送信してから後続処理へ進みます
window.flushPendingStudioStateSync = flushPendingStudioStateSync;
// 変数・配列項目 window.syncGenderToggleUI の値を更新・計算します
window.syncGenderToggleUI = syncGenderToggleUI;
// 変数・配列項目 window.bumpClosetMutationSeq の値を更新・計算します
window.bumpClosetMutationSeq = bumpClosetMutationSeq;
window.updateTodaySeasonalStyling = updateTodaySeasonalStyling;
window.applyTodaySeasonalPresetLook = applyTodaySeasonalPresetLook;
window.syncWornBrandSizesFromFavorites = syncWornBrandSizesFromFavorites;
window.handleDirectClosetFileUpload = handleDirectClosetFileUpload;
window.normalizeGarmentImageDataUrl = normalizeGarmentImageDataUrl;
window.createCenterOpenOuterDataUrl = createCenterOpenOuterDataUrl;
window.applySmartSlotFit = applySmartSlotFit;
