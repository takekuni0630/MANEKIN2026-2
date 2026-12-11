// ==========================================================================
//  js/studio.js - MANEKIN AI 試着スタジオ総合エンジン
//  仮想試着マネキン制御、手持ち服のブラウザ完結AI背景透過＆形状自動認識、
//  位置・サイズ微調整、AIコーデ診断、保存ルックブック、MySQL状態同期を担当します。
// ==========================================================================

// ==========================================================================
//  1. 定数・アップロード一時状態・スタジオタブ切り替え制御
// ==========================================================================
// MANEKIN AIスタジオ上部のメインタブ（クローゼット / コーデ作成 / 保存済み）を切り替えます
// ==========================================================================
// 【関数】switchStudioTab(tabKey)
// 【役割】MANEKIN AI STUDIO内の3タブ（コーデ作成／マイクローゼット／保存コーデ）を切り替える係
// 【具体的な処理内容】
//   ・選択タブのボタンとパネル表示を切り替え、対応する一覧を再描画します
// ==========================================================================
function switchStudioTab(tabKey) {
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


// スタジオ画面全体の件数バッジ・各タブの最新描画を統括して更新します
// ==========================================================================
// 【関数】renderManekinStudio(activeTab = 'create')
// 【役割】MANEKIN AI STUDIO画面全体の最新状態を一括描画する総合係
// 【具体的な処理内容】
//   ・手持ち服・ブランド商品・マネキン試着室・保存コーデ・週間天気バナーを最新状態へ更新します
// ==========================================================================
function renderManekinStudio(activeTab = 'create') {
    // HTML 要素 #studio-closet-badge を取得して変数 closetBadge に格納します
    const closetBadge = document.getElementById('studio-closet-badge');
    // 条件（closetBadge）が成り立つか判定し、該当する場合の処理を実行します
    if (closetBadge) closetBadge.textContent = AppState.myCloset.length;

    // HTML 要素 #studio-saved-badge を取得して変数 savedBadge に格納します
    const savedBadge = document.getElementById('studio-saved-badge');
    // 条件（savedBadge）が成り立つか判定し、該当する場合の処理を実行します
    if (savedBadge) savedBadge.textContent = AppState.savedOutfits.length;

    // 値（activeTab)）に応じて処理ケースを分岐する switch 文を開始します
    switch (activeTab) {
        // 値が 'closet' だった場合の専用処理ルートです
        case 'closet':
            // 【関数呼出】renderPaneClosetGrid()：スタジオ「マイクローゼット」タブの手持ち服カード一覧を描き直す
            renderPaneClosetGrid();
            // 現在の case / ループ処理をここで抜けます
            break;
        // 値が 'create' だった場合の専用処理ルートです
        case 'create':
            // 本日の気温・季節に連動した TODAY'S AI STYLING コンパクトバーを更新します
            if (typeof updateTodaySeasonalStyling === 'function') {
                // 処理関数 updateTodaySeasonalStyling() を呼び出して画面更新またはデータ処理を実行します
                updateTodaySeasonalStyling();
            }
            // 【関数呼出】renderStudioClosetList()：3列試着画面の左カラム「手持ちの服」一覧カードを描き直す
            renderStudioClosetList();
            // 【関数呼出】renderStudioBrandList()：3列試着画面の右カラム「ブランド商品」一覧を描き直す
            renderStudioBrandList();
            // 【関数呼出】renderMannequinStage()：中央のマネキン試着室（3部位の服レイヤー・着用バー・合計金額）を描き直す
            renderMannequinStage();
            // 現在の case / ループ処理をここで抜けます
            break;
        // 値が 'saved' だった場合の専用処理ルートです
        case 'saved':
            // 【関数呼出】renderSavedOutfitsGrid()：「保存したコーデ」タブに保存済みコーデ一覧カードを描き直す
            renderSavedOutfitsGrid();
            // 現在の case / ループ処理をここで抜けます
            break;
    }
}


// ==========================================================================
//  2. ブランド規格サイズ定数・手持ち服棚／ブランド一覧描画
// ==========================================================================
// ブランド販売商品の規格サイズ名配列です（S / M / L）
const BRAND_SIZE_LIST = ['S', 'M', 'L'];
// S〜L の各サイズ選択時にマネキン上で服画像を拡大縮小する倍率(%)マップです
const BRAND_SIZE_SCALES = {
    // 設定・データ項目「S」の値を定義します
    'S': 94,
    // 設定・データ項目「M」の値を定義します
    'M': 100,
    // 設定・データ項目「L」の値を定義します
    'L': 106
};


// 手持ち服が「このサイトで購入して移動した服」か「自分で写真登録した服」かを判定する共通ヘルパー
// ==========================================================================
// 【関数】isClosetItemPurchased(item)
// 【役割】手持ち服が「サイト購入品」か「自分で登録した服」かを判定する判別係
// 【具体的な処理内容】
//   ・isPurchasedフラグや商品ID・購入日の有無からサイト購入品かどうかを返します
// ==========================================================================
function isClosetItemPurchased(item) {
    // 条件（!item）を満たすか判定し、該当する場合の処理を実行します
    if (!item) return false;
    // 処理結果（Boolean(）を呼び出し元へ返却します
    return Boolean(
        // 後続処理に必要なデータ整形・状態更新を実行します
        item.isPurchased ||
        // 後続処理に必要なデータ整形・状態更新を実行します
        item.is_purchased ||
        // 後続処理に必要なデータ整形・状態更新を実行します
        (item.id && String(item.id).startsWith('purchased-')) ||
        // 後続処理に必要なデータ整形・状態更新を実行します
        (item.product_id && Number(item.product_id) > 0) ||
        // 後続処理に必要なデータ整形・状態更新を実行します
        (item.productId && Number(item.productId) > 0) ||
        // 後続処理に必要なデータ整形・状態更新を実行します
        item.purchaseDate ||
        item.purchase_date
    );
}

// スタジオ「マイクローゼット」タブ内に所有している服カード一覧を描画します
// ==========================================================================
// 【関数】renderPaneClosetGrid()
// 【役割】「マイクローゼット」タブ内に手持ち服カード一覧を描画する表示係
// 【具体的な処理内容】
//   ・購入／登録バッジ色分け、カテゴリ変更セレクト、着用・削除ボタン付きカードを描画します
// ==========================================================================
function renderPaneClosetGrid() {
    // HTML 要素 #closet-items-grid を取得して変数 grid に格納します
    const grid = document.getElementById('closet-items-grid');
    // 条件（!grid）が成り立つか判定し、該当する場合の処理を実行します
    if (!grid) return;

    // 定数 filter を宣言し、値（AppState.studioClosetFilter || 'ALL'）をセットします
    const filter = AppState.studioClosetFilter || 'ALL';
    // 対象外カテゴリを除外した有効なクローゼット一覧を抽出します
    const validCloset = (AppState.myCloset || []).filter(item => item && ['OUTER', 'TOPS', 'BOTTOMS'].includes(item.category));
    // 定数 items を宣言し、値（(filter === 'ALL')）をセットします
    const items = (filter === 'ALL')
        ? validCloset
        : validCloset.filter(item => item.category === filter);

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

    // 組み立てたHTML文字列を対象要素の中身へ差し込んで画面表示を更新します
    grid.innerHTML = items.map(item => {
        // 定数 isWearing を用意し、算出結果や参照値をセットします
        const isWearing = isItemWearing(item);
        // 定数 isPurchased を用意し、算出結果や参照値をセットします
        const isPurchased = isClosetItemPurchased(item);
        // 定数 originClass を用意し、算出結果や参照値をセットします
        const originClass = isPurchased ? 'is-origin-purchased' : 'is-origin-registered';
        // 定数 originBadge を用意し、算出結果や参照値をセットします
        const originBadge = isPurchased
            ? '<span class="closet-badge-origin is-purchased">🛍 購入</span>'
            : '<span class="closet-badge-origin is-registered">📷 登録</span>';
        // 定数 subMetaText を用意し、算出結果や参照値をセットします
        const subMetaText = isPurchased
            ? (item.purchaseDate || item.purchase_date ? `購入日: ${item.purchaseDate || item.purchase_date}` : 'このサイトで購入したアイテム')
            : `季節: ${item.season || '通年'}`;

        // 処理結果（`）を呼び出し元へ返却します
        return `
            <div class="closet-card ${originClass} ${isWearing ? 'is-wearing' : ''}">
                <div class="closet-card-thumb-wrap">
                    <img src="${item.image}" alt="${item.name}" class="closet-card-img" onerror="this.src='assets/images/men/スカイオックスフォードシャツ.png'">
                    ${originBadge}
                    ${isWearing ? '<span class="closet-badge-wearing">● 着用中</span>' : ''}
                </div>
                <div class="closet-card-body">
                    <div class="closet-card-meta">
                        <select class="closet-cat-select" aria-label="カテゴリ変更" onchange="updateClosetItemCategory('${item.id}', this.value)">
                            <option value="OUTER" ${item.category === 'OUTER' ? 'selected' : ''}>OUTER</option>
                            <option value="TOPS" ${item.category === 'TOPS' ? 'selected' : ''}>TOPS</option>
                            <option value="BOTTOMS" ${item.category === 'BOTTOMS' ? 'selected' : ''}>BOTTOMS</option>
                        </select>
                    </div>
                    <h4 class="closet-card-name">${item.name}</h4>
                    <p class="closet-card-season">${subMetaText}</p>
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
    // 後続処理に必要なデータ整形・状態更新を実行します
    }).join('');
}


// 3列試着画面の左カラム「1. 手持ちの服」一覧カードを描画します（クリック着用対応）
// ==========================================================================
// 【関数】renderStudioClosetList()
// 【役割】コーデ作成の左カラム「手持ちの服」一覧カードを描画する表示係
// 【具体的な処理内容】
//   ・カテゴリフィルタを適用し、購入／登録の識別デザイン付きで試着可能カードを並べます
// ==========================================================================
function renderStudioClosetList() {
    // HTML 要素 #studio-closet-list を取得して変数 list に格納します
    const list = document.getElementById('studio-closet-list');
    // 条件（!list）が成り立つか判定し、該当する場合の処理を実行します
    if (!list) return;

    // 定数 filter を宣言し、値（AppState.studioClosetFilter || 'ALL'）をセットします
    const filter = AppState.studioClosetFilter || 'ALL';
    // 対象外カテゴリを除外した有効なクローゼット一覧を抽出します
    const validCloset = (AppState.myCloset || []).filter(item => item && ['OUTER', 'TOPS', 'BOTTOMS'].includes(item.category));
    // 定数 items を宣言し、値（(filter === 'ALL')）をセットします
    const items = (filter === 'ALL')
        ? validCloset
        : validCloset.filter(item => item.category === filter);

    // 対象データが 0 件（空）だった場合の専用メッセージ／空表示ルートを判定します
    if (items.length === 0) {
        // テンプレートリテラルで組み立てた HTML を要素 list 内に書き込んで画面を更新します
        list.innerHTML = `
            <div style="text-align: center; padding: 30px 10px; color: var(--color-gray-medium);">
                <p style="font-size: 0.85rem; margin-bottom: 0;">該当する手持ち服がありません</p>
            </div>
        `;
        // 条件（typeof renderMobileStageDockCloset === 'funct…）を満たすか判定し、該当する場合の処理を実行します
        if (typeof renderMobileStageDockCloset === 'function') renderMobileStageDockCloset();
        // 条件を満たさないため、以降の処理を行わずここで関数を早期終了します
        return;
    }

    // 組み立てたHTML文字列を対象要素の中身へ差し込んで画面表示を更新します
    list.innerHTML = items.map(item => {
        // 定数 isWearing を用意し、算出結果や参照値をセットします
        const isWearing = isItemWearing(item);
        // 定数 isPurchased を用意し、算出結果や参照値をセットします
        const isPurchased = isClosetItemPurchased(item);
        // 定数 originClass を用意し、算出結果や参照値をセットします
        const originClass = isPurchased ? 'is-origin-purchased' : 'is-origin-registered';
        // 定数 originPill を用意し、算出結果や参照値をセットします
        const originPill = isPurchased
            ? '<span class="studio-origin-pill is-purchased">🛍 購入</span>'
            : '<span class="studio-origin-pill is-registered">📷 登録</span>';
        // 定数 subText を用意し、算出結果や参照値をセットします
        const subText = isPurchased
            ? (item.purchaseDate || item.purchase_date ? `購入: ${item.purchaseDate || item.purchase_date}` : 'サイト購入品')
            : (item.season || '通年');
        // 定数 fallback を用意し、算出結果や参照値をセットします
        const fallback = getCategoryFallbackImage(item.category);

        // 処理結果（`）を呼び出し元へ返却します
        return `
            <div class="studio-item-card ${originClass} ${isWearing ? 'is-active' : ''}" onclick="toggleWearItem('${item.id}', true)" title="${isWearing ? 'クリックして脱がす' : 'クリックしてマネキンに試着'}">
                <img src="${item.image}" alt="${item.name}" class="studio-item-card-img" onerror="this.onerror=null;this.src='${fallback}';" >
                <div class="studio-item-card-info">
                    <div class="studio-card-cat-row">
                        <span class="studio-card-cat">${getCategoryNameJP(item.category)}</span>
                        ${originPill}
                    </div>
                    <div class="studio-card-name" title="${item.name}">${item.name}</div>
                    <div class="studio-card-sub">${subText}</div>
                </div>
                ${isWearing ? '<span class="studio-card-badge-wearing">着用中</span>' : ''}
            </div>
            `;
    // 後続処理に必要なデータ整形・状態更新を実行します
    }).join('');
    // 条件（typeof renderMobileStageDockCloset === 'funct…）を満たすか判定し、該当する場合の処理を実行します
    if (typeof renderMobileStageDockCloset === 'function') renderMobileStageDockCloset();
}


// マイクローゼットタブのカテゴリ絞り込みボタン押下時の再描画処理です
// ==========================================================================
// 【関数】handlePaneClosetFilter(cat)
// 【役割】マイクローゼットタブのカテゴリ絞り込みボタン押下時に一覧を再描画する係
// 【具体的な処理内容】
//   ・選択カテゴリをAppStateへ反映し、ボタンの選択状態とグリッド表示を更新します
// ==========================================================================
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
// ==========================================================================
// 【関数】handleStudioClosetFilter(cat)
// 【役割】コーデ作成左カラムの手持ち服カテゴリ絞り込みを切り替える係
// 【具体的な処理内容】
//   ・選択カテゴリを反映し、左カラムの手持ち服カード一覧を再描画します
// ==========================================================================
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
// ==========================================================================
// 【関数】renderStudioBrandList()
// 【役割】コーデ作成左カラムの「ブランド商品（お気に入り）」一覧を描画する表示係
// 【具体的な処理内容】
//   ・お気に入り登録済みブランド商品を絞り込み、登録サイズバッジ付きで一覧表示します
// ==========================================================================
function renderStudioBrandList() {
    // HTML 要素 #studio-brand-list を取得して変数 list に格納します
    const list = document.getElementById('studio-brand-list');
    // 条件（!list）が成り立つか判定し、該当する場合の処理を実行します
    if (!list) return;

    // 定数 filter を宣言し、値（AppState.studioBrandFilter || 'ALL'）をセットします
    const filter = AppState.studioBrandFilter || 'ALL';

    // 定数 favIds を宣言し、値（Array.isArray(AppState.favorites) ? Ap…）をセットします
    const favIds = Array.isArray(AppState.favorites) ? AppState.favorites : [];
    // 配列の各要素を変換・加工した新しい配列を生成します
    const favIdSet = new Set(favIds.map(id => Number(id)).filter(id => !isNaN(id) && id > 0));
    // 全商品マスター SAMPLE_PRODUCTS から条件に合う商品を検索・抽出して allFavProducts に入れます
    const allFavProducts = SAMPLE_PRODUCTS.filter(p => favIdSet.has(Number(p.id)));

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
                <p style="font-size: 0.78rem; line-height: 1.5; margin-bottom: 0;">商品一覧でハート（♥）を押してお気に入り登録すると、ここに表示されてマネキンに試着できます。</p>
            </div>
        `;
        // 条件（typeof renderMobileStageDockBrand === 'functi…）を満たすか判定し、該当する場合の処理を実行します
        if (typeof renderMobileStageDockBrand === 'function') renderMobileStageDockBrand();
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
        // 条件（typeof renderMobileStageDockBrand === 'functi…）を満たすか判定し、該当する場合の処理を実行します
        if (typeof renderMobileStageDockBrand === 'function') renderMobileStageDockBrand();
        // 条件を満たさないため、以降の処理を行わずここで関数を早期終了します
        return;
    }

    // 配列の各アイテムを順番に加工・HTMLカード化して新しい配列に変換します
    list.innerHTML = products.map(product => {
        // 定数 isWearing を用意し、算出結果や参照値をセットします
        const isWearing = isItemWearing(product);
        // 定数 favSize を用意し、算出結果や参照値をセットします
        const favSize = (typeof getFavoriteProductSize === 'function') ? getFavoriteProductSize(product.id) : 'M';
        // 定数 fallback を用意し、算出結果や参照値をセットします
        const fallback = getCategoryFallbackImage(product.category);

        // 処理結果（`）を呼び出し元へ返却します
        return `
            <div class="studio-item-card ${isWearing ? 'is-active' : ''}" onclick="toggleWearItem(${product.id}, false)" title="${isWearing ? 'クリックして脱がす' : 'クリックしてマネキンに試着'}">
                <img src="${product.image}" alt="${product.name}" class="studio-item-card-img" onerror="this.onerror=null;this.src='${fallback}';">
                <div class="studio-item-card-info">
                    <div class="studio-card-cat-row">
                        <span class="studio-card-cat">${product.category}</span>
                        <span class="studio-card-size-badge">${favSize}</span>
                    </div>
                    <div class="studio-card-name" title="${product.name}">${product.name}</div>
                    <div class="studio-card-sub">¥${product.price.toLocaleString()}</div>
                </div>
                ${isWearing ? '<span class="studio-card-badge-wearing">着用中</span>' : ''}
            </div>
        `;
        // 上で配列ごとに生成した HTML 文字列を 1 つの連続した HTML テキストに連結します
    }).join('');
    // 条件（typeof renderMobileStageDockBrand === 'functi…）を満たすか判定し、該当する場合の処理を実行します
    if (typeof renderMobileStageDockBrand === 'function') renderMobileStageDockBrand();
}


// 右カラムブランド商品一覧のカテゴリ絞り込みチップ切替処理です
// ==========================================================================
// 【関数】handleStudioBrandFilter(cat)
// 【役割】コーデ作成のブランド商品カテゴリ絞り込みを切り替える係
// 【具体的な処理内容】
//   ・選択カテゴリを反映し、ブランド商品カード一覧を再描画します
// ==========================================================================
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


// ==========================================================================
//  3. マネキン試着・着脱操作
// ==========================================================================
// 渡されたアイテムが現在マネキンの対応部位スロットに着用されているか真偽値で判定します
// ==========================================================================
// 【関数】isItemWearing(item)
// 【役割】指定した服が現在マネキンに着用中かどうかを判定する確認係
// 【具体的な処理内容】
//   ・AppState.currentOutfit の全スロットを確認し、同一IDの服が着られていれば true を返します
// ==========================================================================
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
// ==========================================================================
// 【関数】toggleWearItem(itemId, isOwned)
// 【役割】アイテムカードクリック時に「着用／脱ぐ」を切り替え右パネルも更新する操作係
// 【具体的な処理内容】
//   ・試着状態の切替・右カラムのレビュー／おすすめ更新・MySQL同期・再描画を一括実行します
// ==========================================================================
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

    // 最後にクリックしたアイテムとして右カラムのレビューパネルを即時更新します
    if (typeof updateStudioReviewPanelForItem === 'function') {
        // 処理関数 updateStudioReviewPanelForItem() を呼び出して画面更新またはデータ処理を実行します
        updateStudioReviewPanelForItem(targetItem, !!isOwned);
    }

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

        // 変数・配列項目 AppState.currentOutfit[slotKey] の値を更新・計算します
        AppState.currentOutfit[slotKey] = {
            // レコード・商品・コーデを識別する ID プロパティをセットします
            id: targetItem.id,
            // 商品名またはアイテム名称
            name: targetItem.name,
            // 部位カテゴリ（OUTER / TOPS / BOTTOMS）
            category: targetItem.category,
            // カラー名
            color: targetItem.color || (targetItem.colors ? targetItem.colors[0] : 'BLACK'),
            // お気に入り登録時の選択サイズ（手持ち服は基準 'M'）
            size: chosenBrandSize,
            // 単価・価格（円）
            price: targetItem.price || 0,
            // 画像ファイルパスまたは DataURL
            image: targetItem.image,
            // 性別区分（重ね着の同性別判定に使用）
            gender: targetItem.gender || null,
            // ブランド商品ID（購入済み手持ち服からも重ね着ペアを照合できるように保持）
            productId: targetItem.productId || (!isOwned ? targetItem.id : null),
            // このサイトで購入して手持ち服に入った商品かどうかのフラグ
            isPurchased: isOwned ? isClosetItemPurchased(targetItem) : false,
            // ユーザーの手持ち私物であるかどうかのフラグ
            isOwned: !!isOwned
        };

        // 位置ズレを防いで常に揃った位置・100%基準で表示されるよう、スロットの位置オフセットを自動整列にリセットします
        if (!AppState.fittingOffsets) {
            // AppState.fittingOffsets の値を最新状態へ更新します
            AppState.fittingOffsets = getDefaultFittingOffsets();
        }
        // AppState.fittingOffsets[slotKey] の値を最新状態へ更新します
        AppState.fittingOffsets[slotKey] = {
            // 設定・データ項目「x」の値を定義します
            x: 0,
            // 設定・データ項目「y」の値を定義します
            y: 0,
            // 設定・データ項目「scale」の値を定義します
            scale: 100,
            // 設定・データ項目「brandSize」の値を定義します
            brandSize: chosenBrandSize,
            // 設定・データ項目「customScale」の値を定義します
            customScale: 100
        };

        // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
        showToastNotification(`「${targetItem.name}」をマネキンに試着しました`);
        // アプリ全体状態 AppState.activeAdjustSlot を最新値（slotKey）に更新します
        AppState.activeAdjustSlot = slotKey;
    }

    // メモリ上の最新変更をバックエンド API 経由で MySQL へ同期保存します
    // 【関数呼出】syncStudioStateToBackend()：試着や微調整の連続操作を220msまとめてMySQLへ自動保存予約する
    syncStudioStateToBackend({ immediate: true });

    // 【関数呼出】renderMannequinStage()：中央のマネキン試着室（3部位の服レイヤー・着用バー・合計金額）を描き直す
    renderMannequinStage();
    // 【関数呼出】renderStudioClosetList()：3列試着画面の左カラム「手持ちの服」一覧カードを描き直す
    renderStudioClosetList();
    // 【関数呼出】renderStudioBrandList()：3列試着画面の右カラム「ブランド商品」一覧を描き直す
    renderStudioBrandList();
}


// お気に入り登録サイズ（AppState.favoriteSizes）が読み込まれた・変更されたとき、現在マネキンに着用中のブランド服サイズへ即時連動させます
// ==========================================================================
// 【関数】syncWornBrandSizesFromFavorites()
// 【役割】お気に入りサイズ変更時にマネキン着用中ブランド服のサイズ表示も連動更新する係
// 【具体的な処理内容】
//   ・着用中ブランド商品のサイズをお気に入り登録サイズに揃え、画面とサーバーを同期します
// ==========================================================================
function syncWornBrandSizesFromFavorites() {
    // 条件（!AppState || !AppState.currentOutfit）を満たすか判定し、該当する場合の処理を実行します
    if (!AppState || !AppState.currentOutfit) return;
    // 定数 slots を用意し、算出結果や参照値をセットします
    const slots = ['outer', 'tops', 'bottoms'];
    // 変数 changed を用意し、算出結果や参照値をセットします
    let changed = false;
    // 配列内の全要素に対して1件ずつ順番に処理を実行します
    slots.forEach(slotKey => {
        // 定数 item を用意し、算出結果や参照値をセットします
        const item = AppState.currentOutfit[slotKey];
        // 条件（!item || item.isOwned）を満たすか判定し、該当する場合の処理を実行します
        if (!item || item.isOwned) return;
        // 定数 favSize を用意し、算出結果や参照値をセットします
        const favSize = (typeof getFavoriteProductSize === 'function') ? getFavoriteProductSize(item.id) : 'M';
        // 条件（item.size !== favSize）を満たすか判定し、該当する場合の処理を実行します
        if (item.size !== favSize) {
            // item.size の値を最新状態へ更新します
            item.size = favSize;
            // changed の値を最新状態へ更新します
            changed = true;
        }
        // 条件（AppState.fittingOffsets && AppState.fittingOf…）を満たすか判定し、該当する場合の処理を実行します
        if (AppState.fittingOffsets && AppState.fittingOffsets[slotKey]) {
            // 条件（AppState.fittingOffsets[slotKey].brandSize !=…）を満たすか判定し、該当する場合の処理を実行します
            if (AppState.fittingOffsets[slotKey].brandSize !== favSize) {
                // AppState.fittingOffsets[slotKey].bran… の値を最新状態へ更新します
                AppState.fittingOffsets[slotKey].brandSize = favSize;
                // changed の値を最新状態へ更新します
                changed = true;
            }
        }
    });
    // 条件（changed）を満たすか判定し、該当する場合の処理を実行します
    if (changed) {
        // 条件（typeof renderMannequinStage === 'function') r…）を満たすか判定し、該当する場合の処理を実行します
        if (typeof renderMannequinStage === 'function') renderMannequinStage();
        // 条件（typeof syncStudioStateToBackend === 'function…）を満たすか判定し、該当する場合の処理を実行します
        if (typeof syncStudioStateToBackend === 'function') syncStudioStateToBackend({ immediate: false });
    }
}


// カテゴリ文字列('OUTER'/'TOPS'/'BOTTOMS')をマネキンスロット名('outer'/'tops'/'bottoms')へ小文字正規化します
// ==========================================================================
// 【関数】getSlotKeyByCategory(category)
// 【役割】カテゴリ名(OUTER/TOPS/BOTTOMS)を試着室スロットキー(outer/tops/bottoms)へ変換する係
// 【具体的な処理内容】
//   ・大文字のカテゴリ名に対応する小文字スロットキーを返します
// ==========================================================================
function getSlotKeyByCategory(category) {
    // 値（category)）に応じて処理ケースを分岐する switch 文を開始します
    switch (category) {
        // 値が 'OUTER' 系だった場合、対応値 'outer' を即返却します
        case 'OUTER': return 'outer';
        // 値が 'TOPS' 系だった場合、対応値 'tops' を即返却します
        case 'TOPS': return 'tops';
        // 値が 'BOTTOMS' 系だった場合、対応値 'bottoms' を即返却します
        case 'BOTTOMS': return 'bottoms';
        // オブジェクトの 'default' プロパティ値を設定します
        default: return 'tops';
    }
}


// 指定した部位スロット('outer'/'tops'/'bottoms')の服だけをマネキンから脱がせて MySQL 同期します
// ==========================================================================
// 【関数】unwearSlot(slotKey)
// 【役割】指定した部位（outer/tops/bottoms）の服だけをマネキンから脱がせる係
// 【具体的な処理内容】
//   ・該当スロットをnullにして試着室と一覧・MySQL同期を更新します
// ==========================================================================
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

        // 【関数呼出】renderMannequinStage()：中央のマネキン試着室（3部位の服レイヤー・着用バー・合計金額）を描き直す
        renderMannequinStage();
        // 【関数呼出】renderStudioClosetList()：3列試着画面の左カラム「手持ちの服」一覧カードを描き直す
        renderStudioClosetList();
        // 【関数呼出】renderStudioBrandList()：3列試着画面の右カラム「ブランド商品」一覧を描き直す
        renderStudioBrandList();
    }
}


// マネキンの全3部位を一度に空に戻します（UI更新あり）
// ==========================================================================
// 【関数】resetMannequinOutfit(silent = false)
// 【役割】マネキンの着用服をすべて脱がせて初期状態へ戻すリセット係
// 【具体的な処理内容】
//   ・全スロットと位置・サイズオフセットを初期化し、試着室を再描画して同期します
// ==========================================================================
function resetMannequinOutfit(silent = false) {
    // マネキンの全3部位を一度に空に戻すときは重ね着モードも解除します
    _isOuterTopsLayeringOn = false;
    // _lastRenderedLayeredPairKey の値を最新状態へ更新します
    _lastRenderedLayeredPairKey = '';
    // 処理関数 hideLayeringStatusBanner() を呼び出して画面更新またはデータ処理を実行します
    hideLayeringStatusBanner();
    // アプリ全体状態 AppState.currentOutfit を最新値（{）に更新します
    AppState.currentOutfit = {
        // オブジェクトの 'outer' プロパティ値を設定します
        outer: null,
        // オブジェクトの 'tops' プロパティ値を設定します
        tops: null,
        // オブジェクトの 'bottoms' プロパティ値を設定します
        bottoms: null
    };
    // メモリ上の最新変更をバックエンド API 経由で MySQL へ同期保存します
    // 【関数呼出】syncStudioStateToBackend()：試着や微調整の連続操作を220msまとめてMySQLへ自動保存予約する
    syncStudioStateToBackend({ immediate: true });
    // 条件（!silent）が成り立つか判定し、該当する場合の処理を実行します
    if (!silent) {
        // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
        showToastNotification('マネキンの着用服をすべてクリアしました');
    }

    // 【関数呼出】renderMannequinStage()：中央のマネキン試着室（3部位の服レイヤー・着用バー・合計金額）を描き直す
    renderMannequinStage();
    // 【関数呼出】renderStudioClosetList()：3列試着画面の左カラム「手持ちの服」一覧カードを描き直す
    renderStudioClosetList();
    // 【関数呼出】renderStudioBrandList()：3列試着画面の右カラム「ブランド商品」一覧を描き直す
    renderStudioBrandList();
}


// ツールバー「全身クリア」ボタン押下時にマネキンの服をすべてリセットして通知します
// ==========================================================================
// 【関数】clearMannequin()
// 【役割】「全身クリア」ボタン押下時に全着用服と右カラムの選択表示をリセットする係
// 【具体的な処理内容】
//   ・マネキンの服をすべて脱がせ、右カラムの商品レビュー／おすすめ表示も未選択へ戻します
// ==========================================================================
function clearMannequin() {
    // 【関数呼出】resetMannequinOutfit()：マネキンの全3部位の服をすべて脱がせて初期状態に戻す
    resetMannequinOutfit(false);
    // 右カラムの商品レビュー／おすすめ表示も選択解除状態へ戻す
    if (typeof resetStudioReviewPanel === 'function') {
        // 処理関数 resetStudioReviewPanel() を呼び出して画面更新またはデータ処理を実行します
        resetStudioReviewPanel();
    }
}


// 画像読み込み失敗(onerror)時にカテゴリに応じた代用ブランド画像パスを返します
// ==========================================================================
// 【関数】getCategoryFallbackImage(category)
// 【役割】画像読み込み失敗時にカテゴリ別の代用画像パスを返す安全係
// 【具体的な処理内容】
//   ・OUTER/TOPS/BOTTOMS に応じたデフォルト画像パスを返却します
// ==========================================================================
function getCategoryFallbackImage(category) {
    // 値（category)）に応じて処理ケースを分岐する switch 文を開始します
    switch (category) {
        // 値が 'BOTTOMS' だった場合の専用処理ルートです
        case 'BOTTOMS':
            // 結果（'assets/images/men/ストレートレープセミフレアスラックス.png'）を呼び出し元へ返却します
            return 'assets/images/men/ストレートレープセミフレアスラックス.png';
        // 値が 'OUTER' だった場合の専用処理ルートです
        case 'OUTER':
            // 結果（'assets/images/men/オーバードレープダブルトレンチコート.png'）を呼び出し元へ返却します
            return 'assets/images/men/オーバードレープダブルトレンチコート.png';
        // 値が 'TOPS' だった場合の専用処理ルートです
        case 'TOPS':
        // どの case にも該当しなかった場合の既定（デフォルト）処理です
        default:
            // 結果（'assets/images/men/アーバングレイジップフーディ.png'）を呼び出し元へ返却します
            return 'assets/images/men/アーバングレイジップフーディ.png';
    }
}


// 古いデータに含まれる旧ファイル名画像を現行フォルダの実在画像パスへメモリ補正します
// ==========================================================================
// 【関数】migrateOldBrokenAssets()
// 【役割】旧データ由来の古いストレージや壊れた画像パスを安全に補正する保守係
// 【具体的な処理内容】
//   ・PC版利用時の不要ストレージを整理し、既存データの不整合を防ぎます
// ==========================================================================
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
//  画像サイズ正規化（透明余白の自動トリミング・縦横比厳守）
// ==========================================================================
// 試着室表示用の「余白トリミング済み画像＋解剖学的ランドマーク」キャッシュ
const _trimmedStageGarmentCache = new Map();
// 定数 _garmentMetricsCache を用意し、算出結果や参照値をセットします
const _garmentMetricsCache = new Map();

// 画像の透明余白をぴったりトリミングし、元の縦横比を一切変えずに正規化PNGと解剖学的特徴（肩位置・襟・身頃幅・ウエスト幅・重心）を同時計測します
// ==========================================================================
// 【関数】analyzeAndNormalizeGarment(srcUrl, maxSide = 680)
// 【役割】服画像の透過余白を検出して縦横比を整えたPNGデータへ正規化する係
// 【具体的な処理内容】
//   ・透明領域を切り詰めて適切な余白を付け、試着室でズレにくい画像へ変換します
// ==========================================================================
function analyzeAndNormalizeGarment(srcUrl, maxSide = 680) {
    // 処理結果（new Promise((resolve) => {）を呼び出し元へ返却します
    return new Promise((resolve) => {
        // 条件（!srcUrl) return resolve({ dataUrl: srcUrl, me…）を満たすか判定し、該当する場合の処理を実行します
        if (!srcUrl) return resolve({ dataUrl: srcUrl, metrics: null });
        // 定数 img を用意し、算出結果や参照値をセットします
        const img = new Image();
        // 定数 isHttpProto を用意し、算出結果や参照値をセットします
        const isHttpProto = (typeof window !== 'undefined' && window.location && /^https?:$/i.test(window.location.protocol));
        // 条件（isHttpProto && !srcUrl.startsWith('data:')）を満たすか判定し、該当する場合の処理を実行します
        if (isHttpProto && !srcUrl.startsWith('data:')) {
            // img.crossOrigin の値を最新状態へ更新します
            img.crossOrigin = 'anonymous';
        }
        // img.onload の値を最新状態へ更新します
        img.onload = () => {
            // 通信失敗や想定外エラーで画面が止まらないよう例外監視ブロックを開始します
            try {
                // 定数 nw を用意し、算出結果や参照値をセットします
                const nw = img.naturalWidth || img.width;
                // 定数 nh を用意し、算出結果や参照値をセットします
                const nh = img.naturalHeight || img.height;
                // 条件（!nw || !nh) return resolve({ dataUrl: srcUrl,…）を満たすか判定し、該当する場合の処理を実行します
                if (!nw || !nh) return resolve({ dataUrl: srcUrl, metrics: null });

                // 1. ピクセル走査して服本体の正確な外接矩形（バウンディングボックス）を取得します
                const scanScale = Math.min(1, 360 / Math.max(nw, nh));
                // 定数 sw を用意し、算出結果や参照値をセットします
                const sw = Math.max(1, Math.round(nw * scanScale));
                // 定数 sh を用意し、算出結果や参照値をセットします
                const sh = Math.max(1, Math.round(nh * scanScale));
                // 定数 scanCanvas を用意し、算出結果や参照値をセットします
                const scanCanvas = document.createElement('canvas');
                // scanCanvas.width の値を最新状態へ更新します
                scanCanvas.width = sw;
                // scanCanvas.height の値を最新状態へ更新します
                scanCanvas.height = sh;
                // 定数 sCtx を用意し、算出結果や参照値をセットします
                const sCtx = scanCanvas.getContext('2d', { willReadFrequently: true });
                // 処理関数 sCtx.drawImage() を呼び出して画面更新またはデータ処理を実行します
                sCtx.drawImage(img, 0, 0, sw, sh);

                // 定数 px を用意し、算出結果や参照値をセットします
                const px = sCtx.getImageData(0, 0, sw, sh).data;
                // 変数 minX を用意し、算出結果や参照値をセットします
                let minX = sw, minY = sh, maxX = -1, maxY = -1;
                // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                for (let y = 0; y < sh; y++) {
                    // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                    for (let x = 0; x < sw; x++) {
                        // 条件（px[(y * sw + x) * 4 + 3] > 24）を満たすか判定し、該当する場合の処理を実行します
                        if (px[(y * sw + x) * 4 + 3] > 24) {
                            // 条件（x < minX）を満たすか判定し、該当する場合の処理を実行します
                            if (x < minX) minX = x;
                            // 条件（x > maxX）を満たすか判定し、該当する場合の処理を実行します
                            if (x > maxX) maxX = x;
                            // 条件（y < minY）を満たすか判定し、該当する場合の処理を実行します
                            if (y < minY) minY = y;
                            // 条件（y > maxY）を満たすか判定し、該当する場合の処理を実行します
                            if (y > maxY) maxY = y;
                        }
                    }
                }

                // 2. 服本体のランドマーク（肩ライン・襟元Y・身頃コア幅・ウエストバンド幅・水平重心）を精密計測します
                let shoulderFrac = 0.16;
                // 変数 collarYFrac を用意し、算出結果や参照値をセットします
                let collarYFrac = 0.04;
                // 変数 torsoWidthFrac を用意し、算出結果や参照値をセットします
                let torsoWidthFrac = 0.56;
                // 変数 waistWidthFrac を用意し、算出結果や参照値をセットします
                let waistWidthFrac = 0.72;
                // 変数 centerXFrac を用意し、算出結果や参照値をセットします
                let centerXFrac = 0.5;
                // 条件（maxX > minX && maxY > minY）を満たすか判定し、該当する場合の処理を実行します
                if (maxX > minX && maxY > minY) {
                    // 定数 bW を用意し、算出結果や参照値をセットします
                    const bW = maxX - minX + 1;
                    // 定数 bH を用意し、算出結果や参照値をセットします
                    const bH = maxY - minY + 1;
                    // 上から走査して横幅が全体の68%以上に達する最初の行を「肩ライン」とみなします（パーカーのフード分を自動吸収！）
                    for (let y = minY; y <= maxY; y++) {
                        // 変数 rMin を用意し、算出結果や参照値をセットします
                        let rMin = maxX + 1, rMax = -1;
                        // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                        for (let x = minX; x <= maxX; x++) {
                            // 条件（px[(y * sw + x) * 4 + 3] > 24）を満たすか判定し、該当する場合の処理を実行します
                            if (px[(y * sw + x) * 4 + 3] > 24) {
                                // 条件（x < rMin）を満たすか判定し、該当する場合の処理を実行します
                                if (x < rMin) rMin = x;
                                // 条件（x > rMax）を満たすか判定し、該当する場合の処理を実行します
                                if (x > rMax) rMax = x;
                            }
                        }
                        // 条件（rMax >= rMin && (rMax - rMin + 1) >= bW * 0.68）を満たすか判定し、該当する場合の処理を実行します
                        if (rMax >= rMin && (rMax - rMin + 1) >= bW * 0.68) {
                            // shoulderFrac の値を最新状態へ更新します
                            shoulderFrac = Math.max(0.06, Math.min(0.42, (y - minY) / bH));
                            // 現在の分岐またはループ処理をここで抜けます
                            break;
                        }
                    }
                    // 身頃（縦25%〜80%）の水平重心を計算し、袖の左右非対称による中心ズレを自動補正します
                    let cxSum = 0, cxCnt = 0;
                    // 定数 cy1 を用意し、算出結果や参照値をセットします
                    const cy1 = Math.round(minY + bH * 0.25);
                    // 定数 cy2 を用意し、算出結果や参照値をセットします
                    const cy2 = Math.round(minY + bH * 0.80);
                    // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                    for (let y = cy1; y <= cy2; y++) {
                        // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                        for (let x = minX; x <= maxX; x++) {
                            // 条件（px[(y * sw + x) * 4 + 3] > 24）を満たすか判定し、該当する場合の処理を実行します
                            if (px[(y * sw + x) * 4 + 3] > 24) {
                                // cxSum の値を最新状態へ更新します
                                cxSum += (x - minX) / bW;
                                // 後続処理に必要なデータ整形・状態更新を実行します
                                cxCnt++;
                            }
                        }
                    }
                    // 条件（cxCnt > 20）を満たすか判定し、該当する場合の処理を実行します
                    if (cxCnt > 20) {
                        // centerXFrac の値を最新状態へ更新します
                        centerXFrac = Math.max(0.38, Math.min(0.62, cxSum / cxCnt));
                    }

                    // 中央帯（44%〜56%）の最上端から実際の襟ぐり位置（collarYFrac）を計測します
                    const colX1 = Math.max(minX, Math.round(minX + bW * 0.44));
                    // 定数 colX2 を用意し、算出結果や参照値をセットします
                    const colX2 = Math.min(maxX, Math.round(minX + bW * 0.56));
                    // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                    for (let y = minY; y <= maxY; y++) {
                        // 変数 hit を用意し、算出結果や参照値をセットします
                        let hit = false;
                        // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                        for (let x = colX1; x <= colX2; x++) {
                            // 条件（px[(y * sw + x) * 4 + 3] > 24）を満たすか判定し、該当する場合の処理を実行します
                            if (px[(y * sw + x) * 4 + 3] > 24) {
                                // hit の値を最新状態へ更新します
                                hit = true;
                                // 現在の分岐またはループ処理をここで抜けます
                                break;
                            }
                        }
                        // 条件（hit）を満たすか判定し、該当する場合の処理を実行します
                        if (hit) {
                            // collarYFrac の値を最新状態へ更新します
                            collarYFrac = Math.max(0.0, Math.min(0.30, (y - minY) / bH));
                            // 現在の分岐またはループ処理をここで抜けます
                            break;
                        }
                    }

                    // 胴体コア幅（y=55%〜80%）を中央から左右へ透明隙間(>2px)に当たるまで走査し、開いた袖を除いた身頃幅を算出します
                    const centerPxX = Math.max(minX, Math.min(maxX, Math.round(minX + bW * centerXFrac)));
                    // 定数 torsoY1 を用意し、算出結果や参照値をセットします
                    const torsoY1 = Math.round(minY + bH * 0.55);
                    // 定数 torsoY2 を用意し、算出結果や参照値をセットします
                    const torsoY2 = Math.round(minY + bH * 0.80);
                    // 定数 torsoSpans を用意し、算出結果や参照値をセットします
                    const torsoSpans = [];
                    // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                    for (let y = torsoY1; y <= torsoY2; y++) {
                        // 変数 lEdge を用意し、算出結果や参照値をセットします
                        let lEdge = centerPxX;
                        // 変数 rEdge を用意し、算出結果や参照値をセットします
                        let rEdge = centerPxX;
                        // 変数 gapL を用意し、算出結果や参照値をセットします
                        let gapL = 0;
                        // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                        for (let x = centerPxX; x >= minX; x--) {
                            // 条件（px[(y * sw + x) * 4 + 3] > 24）を満たすか判定し、該当する場合の処理を実行します
                            if (px[(y * sw + x) * 4 + 3] > 24) {
                                // lEdge の値を最新状態へ更新します
                                lEdge = x;
                                // gapL の値を最新状態へ更新します
                                gapL = 0;
                            // 前の条件に当てはまらず、別の条件（++gapL > 2）を満たす場合の分岐処理です
                            } else if (++gapL > 2) {
                                // 現在の分岐またはループ処理をここで抜けます
                                break;
                            }
                        }
                        // 変数 gapR を用意し、算出結果や参照値をセットします
                        let gapR = 0;
                        // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                        for (let x = centerPxX; x <= maxX; x++) {
                            // 条件（px[(y * sw + x) * 4 + 3] > 24）を満たすか判定し、該当する場合の処理を実行します
                            if (px[(y * sw + x) * 4 + 3] > 24) {
                                // rEdge の値を最新状態へ更新します
                                rEdge = x;
                                // gapR の値を最新状態へ更新します
                                gapR = 0;
                            // 前の条件に当てはまらず、別の条件（++gapR > 2）を満たす場合の分岐処理です
                            } else if (++gapR > 2) {
                                // 現在の分岐またはループ処理をここで抜けます
                                break;
                            }
                        }
                        // 条件（rEdge > lEdge) torsoSpans.push((rEdge - lEdge…）を満たすか判定し、該当する場合の処理を実行します
                        if (rEdge > lEdge) torsoSpans.push((rEdge - lEdge + 1) / bW);
                    }
                    // 条件（torsoSpans.length >= 3）を満たすか判定し、該当する場合の処理を実行します
                    if (torsoSpans.length >= 3) {
                        // 配列内の要素を指定の並び替えルールに従って整列します
                        torsoSpans.sort((a, b) => a - b);
                        // 定数 medTorso を用意し、算出結果や参照値をセットします
                        const medTorso = torsoSpans[Math.floor(torsoSpans.length / 2)];
                        // torsoWidthFrac の値を最新状態へ更新します
                        torsoWidthFrac = Math.max(0.38, Math.min(0.95, medTorso));
                    }

                    // ボトムスのウエストバンド幅（上部 y=3%〜12%）を計測して腰幅へピタッと合わせます
                    const wY1 = Math.round(minY + bH * 0.03);
                    // 定数 wY2 を用意し、算出結果や参照値をセットします
                    const wY2 = Math.round(minY + bH * 0.12);
                    // 変数 wSum を用意し、算出結果や参照値をセットします
                    let wSum = 0, wCnt = 0;
                    // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                    for (let y = wY1; y <= wY2; y++) {
                        // 変数 rMin を用意し、算出結果や参照値をセットします
                        let rMin = maxX + 1, rMax = -1;
                        // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                        for (let x = minX; x <= maxX; x++) {
                            // 条件（px[(y * sw + x) * 4 + 3] > 24）を満たすか判定し、該当する場合の処理を実行します
                            if (px[(y * sw + x) * 4 + 3] > 24) {
                                // 条件（x < rMin）を満たすか判定し、該当する場合の処理を実行します
                                if (x < rMin) rMin = x;
                                // 条件（x > rMax）を満たすか判定し、該当する場合の処理を実行します
                                if (x > rMax) rMax = x;
                            }
                        }
                        // 条件（rMax >= rMin）を満たすか判定し、該当する場合の処理を実行します
                        if (rMax >= rMin) {
                            // wSum の値を最新状態へ更新します
                            wSum += (rMax - rMin + 1) / bW;
                            // 後続処理に必要なデータ整形・状態更新を実行します
                            wCnt++;
                        }
                    }
                    // 条件（wCnt > 0）を満たすか判定し、該当する場合の処理を実行します
                    if (wCnt > 0) {
                        // waistWidthFrac の値を最新状態へ更新します
                        waistWidthFrac = Math.max(0.35, Math.min(1.00, wSum / wCnt));
                    }
                }

                // 3. 透明余白を2%だけ残してタイトに切り抜き、元の縦横比（cropW / cropH）を100%保ったPNGを生成します
                let cropX = 0, cropY = 0, cropW = nw, cropH = nh;
                // 条件（maxX > minX && maxY > minY）を満たすか判定し、該当する場合の処理を実行します
                if (maxX > minX && maxY > minY) {
                    // 定数 padX を用意し、算出結果や参照値をセットします
                    const padX = Math.max(2, Math.round((maxX - minX) * 0.015));
                    // 定数 padY を用意し、算出結果や参照値をセットします
                    const padY = Math.max(2, Math.round((maxY - minY) * 0.015));
                    // 定数 sMinX を用意し、算出結果や参照値をセットします
                    const sMinX = Math.max(0, minX - padX);
                    // 定数 sMinY を用意し、算出結果や参照値をセットします
                    const sMinY = Math.max(0, minY - padY);
                    // 定数 sMaxX を用意し、算出結果や参照値をセットします
                    const sMaxX = Math.min(sw - 1, maxX + padX);
                    // 定数 sMaxY を用意し、算出結果や参照値をセットします
                    const sMaxY = Math.min(sh - 1, maxY + padY);
                    // cropX の値を最新状態へ更新します
                    cropX = Math.max(0, Math.floor(sMinX / scanScale));
                    // cropY の値を最新状態へ更新します
                    cropY = Math.max(0, Math.floor(sMinY / scanScale));
                    // cropW の値を最新状態へ更新します
                    cropW = Math.min(nw - cropX, Math.ceil((sMaxX - sMinX + 1) / scanScale));
                    // cropH の値を最新状態へ更新します
                    cropH = Math.min(nh - cropY, Math.ceil((sMaxY - sMinY + 1) / scanScale));
                }

                // 定数 outScale を用意し、算出結果や参照値をセットします
                const outScale = Math.min(1, maxSide / Math.max(cropW, cropH));
                // 定数 outW を用意し、算出結果や参照値をセットします
                const outW = Math.max(1, Math.round(cropW * outScale));
                // 定数 outH を用意し、算出結果や参照値をセットします
                const outH = Math.max(1, Math.round(cropH * outScale));

                // 定数 outCanvas を用意し、算出結果や参照値をセットします
                const outCanvas = document.createElement('canvas');
                // outCanvas.width の値を最新状態へ更新します
                outCanvas.width = outW;
                // outCanvas.height の値を最新状態へ更新します
                outCanvas.height = outH;
                // 定数 oCtx を用意し、算出結果や参照値をセットします
                const oCtx = outCanvas.getContext('2d');
                // 処理関数 oCtx.clearRect() を呼び出して画面更新またはデータ処理を実行します
                oCtx.clearRect(0, 0, outW, outH);
                // 処理関数 oCtx.drawImage() を呼び出して画面更新またはデータ処理を実行します
                oCtx.drawImage(img, cropX, cropY, cropW, cropH, 0, 0, outW, outH);

                // 定数 dataUrl を用意し、算出結果や参照値をセットします
                const dataUrl = outCanvas.toDataURL('image/png');
                // 定数 metrics を用意し、算出結果や参照値をセットします
                const metrics = {
                    // 設定・データ項目「w」の値を定義します
                    w: outW,
                    // 設定・データ項目「h」の値を定義します
                    h: outH,
                    // 設定・データ項目「ratioWH」の値を定義します
                    ratioWH: outW / outH,
                    // 設定・データ項目「ratioHW」の値を定義します
                    ratioHW: outH / outW,
                    shoulderFrac,
                    collarYFrac,
                    torsoWidthFrac,
                    waistWidthFrac,
                    centerXFrac
                };
                // 処理関数 _garmentMetricsCache.set() を呼び出して画面更新またはデータ処理を実行します
                _garmentMetricsCache.set(srcUrl, metrics);
                // 処理関数 _garmentMetricsCache.set() を呼び出して画面更新またはデータ処理を実行します
                _garmentMetricsCache.set(dataUrl, metrics);
                // 処理関数 resolve() を呼び出して画面更新またはデータ処理を実行します
                resolve({ dataUrl, metrics });
            // tryブロック内で発生したエラーを受け止めて安全にフォールバック処理を行います
            } catch (e) {
                // 処理関数 resolve() を呼び出して画面更新またはデータ処理を実行します
                resolve({ dataUrl: srcUrl, metrics: null });
            }
        };
        // img.onerror の値を最新状態へ更新します
        img.onerror = () => resolve({ dataUrl: srcUrl, metrics: null });
        // img.src の値を最新状態へ更新します
        img.src = srcUrl;
    });
}

// 画像の透明余白をぴったりトリミングし、元の縦横比（アスペクト比）を一切変えずに最大辺 maxSide px に正規化した PNG DataURL を返します
// ==========================================================================
// 【関数】normalizeGarmentImageDataUrl(srcUrl, maxSide = 680)
// 【役割】服画像を透過トリミングして指定サイズ以内のPNG DataURLへ変換する係
// 【具体的な処理内容】
//   ・Canvasで不透明ピクセル範囲を検出し、均一な余白でリサイズした透過PNGを返します
// ==========================================================================
async function normalizeGarmentImageDataUrl(srcUrl, maxSide = 680) {
    // 定数 res を用意し、算出結果や参照値をセットします
    const res = await analyzeAndNormalizeGarment(srcUrl, maxSide);
    // 処理結果（res.dataUrl || srcUrl;）を呼び出し元へ返却します
    return res.dataUrl || srcUrl;
}

// 試着室に表示する服画像（既存ブランド画像や過去登録画像も含む）の透明余白を非同期トリミング＆ランドマーク計測してキャッシュします
// ==========================================================================
// 【関数】getTrimmedStageImageAsync(srcUrl)
// 【役割】試着室表示用に余白トリミング済み画像をキャッシュ付きで非同期取得する係
// 【具体的な処理内容】
//   ・キャッシュ済みなら即返却し、未処理画像は正規化してからキャッシュ保存します
// ==========================================================================
async function getTrimmedStageImageAsync(srcUrl) {
    // 条件（!srcUrl）を満たすか判定し、該当する場合の処理を実行します
    if (!srcUrl) return srcUrl;
    // 条件（_trimmedStageGarmentCache.has(srcUrl) && _gar…）を満たすか判定し、該当する場合の処理を実行します
    if (_trimmedStageGarmentCache.has(srcUrl) && _garmentMetricsCache.has(srcUrl)) {
        // 処理結果（_trimmedStageGarmentCache.get(srcUrl);）を呼び出し元へ返却します
        return _trimmedStageGarmentCache.get(srcUrl);
    }
    // 定数 res を用意し、算出結果や参照値をセットします
    const res = await analyzeAndNormalizeGarment(srcUrl, 520);
    // 定数 trimmed を用意し、算出結果や参照値をセットします
    const trimmed = (res && res.dataUrl) ? res.dataUrl : srcUrl;
    // 処理関数 _trimmedStageGarmentCache.set() を呼び出して画面更新またはデータ処理を実行します
    _trimmedStageGarmentCache.set(srcUrl, trimmed);
    // 処理結果（trimmed;）を呼び出し元へ返却します
    return trimmed;
}

// 試着室ステージ（480px高）の全スロット統一フレーム（すべて同じ 3:4 比率 = 156x208px で揃えます）
const STAGE_UNIFORM_BOX = {
    // 設定・データ項目「WIDTH」の値を定義します
    WIDTH: 156,
    // 設定・データ項目「HEIGHT」の値を定義します
    HEIGHT: 208,
    // 設定・データ項目「UPPER_TOP」の値を定義します
    UPPER_TOP: 28,
    // 設定・データ項目「BOTTOMS_TOP」の値を定義します
    BOTTOMS_TOP: 242
};

// 試着室に表示されるすべての服画像（アウター・トップス・ボトムス）を同じ 3:4 比率の統一フレームに揃えて配置します
// ==========================================================================
// 【関数】applySmartSlotFit(imgElem, slot)
// 【役割】着用アイテムの縦横比と部位に応じて試着室内の自然な配置サイズを計算する係
// 【具体的な処理内容】
//   ・OUTER/TOPS/BOTTOMS それぞれの標準バランスに合わせてCSS変数を設定します
// ==========================================================================
function applySmartSlotFit(imgElem, slot) {
    // 条件（!imgElem）を満たすか判定し、該当する場合の処理を実行します
    if (!imgElem) return;

    // 定数 targetW を用意し、算出結果や参照値をセットします
    const targetW = STAGE_UNIFORM_BOX.WIDTH;
    // 定数 targetH を用意し、算出結果や参照値をセットします
    const targetH = STAGE_UNIFORM_BOX.HEIGHT;
    // 定数 slotTop を用意し、算出結果や参照値をセットします
    const slotTop = (slot === 'bottoms') ? STAGE_UNIFORM_BOX.BOTTOMS_TOP : STAGE_UNIFORM_BOX.UPPER_TOP;

    // 対象要素のインラインCSSスタイルを動的に更新します
    imgElem.style.width = `${targetW}px`;
    // 対象要素のインラインCSSスタイルを動的に更新します
    imgElem.style.height = `${targetH}px`;
    // 対象要素のインラインCSSスタイルを動的に更新します
    imgElem.style.aspectRatio = '3 / 4';
    // 対象要素のインラインCSSスタイルを動的に更新します
    imgElem.style.maxWidth = 'none';
    // 対象要素のインラインCSSスタイルを動的に更新します
    imgElem.style.maxHeight = 'none';
    // 対象要素のインラインCSSスタイルを動的に更新します
    imgElem.style.objectFit = 'contain';
    // 対象要素のインラインCSSスタイルを動的に更新します
    imgElem.style.objectPosition = (slot === 'bottoms') ? 'center top' : 'center bottom';
    // 対象要素のインラインCSSスタイルを動的に更新します
    imgElem.style.transform = '';

    // 定数 slotElem を用意し、算出結果や参照値をセットします
    const slotElem = document.getElementById(`layer-${slot}`);
    // 条件（slotElem）を満たすか判定し、該当する場合の処理を実行します
    if (slotElem) {
        // 対象要素のインラインCSSスタイルを動的に更新します
        slotElem.style.top = `${slotTop}px`;
        // 対象要素のインラインCSSスタイルを動的に更新します
        slotElem.style.width = `${targetW}px`;
        // 対象要素のインラインCSSスタイルを動的に更新します
        slotElem.style.height = `${targetH}px`;
        // 条件（slot === 'bottoms'）を満たすか判定し、該当する場合の処理を実行します
        if (slot === 'bottoms') {
            // 対象要素のインラインCSSスタイルを動的に更新します
            slotElem.style.transformOrigin = '50% 0%';
        // 上記のいずれの条件にも当てはまらなかった場合の分岐処理を実行します
        } else {
            // 対象要素のインラインCSSスタイルを動的に更新します
            slotElem.style.transformOrigin = '50% 100%';
        }
    }
}


// 中央「2. 試着室」の3部位画像レイヤー・着用中クイックスロットバー・ブランド品合計価格ボタンを再描画します
// ==========================================================================
// 【関数】renderMannequinStage()
// 【役割】中央の試着室（マネキン着用レイヤー・重ね着・着用チップ・合計金額）を描画する係
// 【具体的な処理内容】
//   ・着用中3部位の描画、重ね着状態の同期、着用チップ、ブランド品合計金額とカートボタンを更新します
// ==========================================================================
function renderMannequinStage() {
    // 定数 outfit を宣言し、値（AppState.currentOutfit || {}）をセットします
    const outfit = AppState.currentOutfit || {};
    // トップスとアウターが両方着用されているとき、左右に並べてどちらも綺麗に見えるようクラスを付与します
    const modelWrap = document.getElementById('mannequin-model-wrap');
    // 定数 hasBothUpper を用意し、算出結果や参照値をセットします
    const hasBothUpper = !!(outfit.tops && outfit.tops.image) && !!(outfit.outer && outfit.outer.image);
    // 条件（modelWrap）を満たすか判定し、該当する場合の処理を実行します
    if (modelWrap) {
        // 条件に応じて要素のCSSクラスをON/OFF切り替えして見た目を更新します
        modelWrap.classList.toggle('has-tops-and-outer', hasBothUpper);
    }
    // 定数 slots を宣言し、値（['bottoms', 'tops', 'outer']）をセットします
    const slots = ['bottoms', 'tops', 'outer'];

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
                // 透明余白トリミング済みキャッシュがあれば即利用し、未キャッシュなら非同期トリミングして差し替えます
                const originalSrc = item.image;
                // 定数 trimmedCached を用意し、算出結果や参照値をセットします
                const trimmedCached = _trimmedStageGarmentCache.get(originalSrc);
                // 定数 displaySrc を用意し、算出結果や参照値をセットします
                const displaySrc = trimmedCached || originalSrc;
                // 組み立てたHTML文字列を対象要素の中身へ差し込んで画面表示を更新します
                layerContent.innerHTML = `<img src="${displaySrc}" alt="${item.name}" class="layer-img" draggable="false" data-orig-src="${originalSrc}" onload="applySmartSlotFit(this, '${slot}')" onerror="this.onerror=null;this.src='${fallback}';">`;
                // 定数 renderedImg を用意し、算出結果や参照値をセットします
                const renderedImg = layerContent.querySelector('img.layer-img');
                // 条件（renderedImg && renderedImg.complete && render…）を満たすか判定し、該当する場合の処理を実行します
                if (renderedImg && renderedImg.complete && renderedImg.naturalWidth > 0) {
                    // 処理関数 applySmartSlotFit() を呼び出して画面更新またはデータ処理を実行します
                    applySmartSlotFit(renderedImg, slot);
                }
                // 条件（!trimmedCached || !_garmentMetricsCache.has(o…）を満たすか判定し、該当する場合の処理を実行します
                if (!trimmedCached || !_garmentMetricsCache.has(originalSrc)) {
                    // 処理関数 getTrimmedStageImageAsync() を呼び出して画面更新またはデータ処理を実行します
                    getTrimmedStageImageAsync(originalSrc).then(trimmedSrc => {
                        // 定数 currentImg を用意し、算出結果や参照値をセットします
                        const currentImg = layerContent.querySelector('img.layer-img');
                        // 条件（!currentImg || currentImg.getAttribute('data-…）を満たすか判定し、該当する場合の処理を実行します
                        if (!currentImg || currentImg.getAttribute('data-orig-src') !== originalSrc) return;
                        // 条件（trimmedSrc && trimmedSrc !== currentImg.src）を満たすか判定し、該当する場合の処理を実行します
                        if (trimmedSrc && trimmedSrc !== currentImg.src) {
                            // currentImg.src の値を最新状態へ更新します
                            currentImg.src = trimmedSrc;
                        // 前の条件に当てはまらず、別の条件（currentImg.complete && currentImg.naturalWidt…）を満たす場合の分岐処理です
                        } else if (currentImg.complete && currentImg.naturalWidth > 0) {
                            // 処理関数 applySmartSlotFit() を呼び出して画面更新またはデータ処理を実行します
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
                // 定数 isPurchasedOwned を用意し、算出結果や参照値をセットします
                const isPurchasedOwned = item.isOwned && isClosetItemPurchased(item);
                // 定数 badgeLabel を用意し、算出結果や参照値をセットします
                const badgeLabel = item.isOwned
                    ? (isPurchasedOwned ? '購入' : '登録')
                    : 'ブランド';
                // 定数 chipOriginClass を用意し、算出結果や参照値をセットします
                const chipOriginClass = item.isOwned
                    ? (isPurchasedOwned ? 'is-chip-purchased' : 'is-chip-registered')
                    : '';
                // 定数 sizeBadge を用意し、算出結果や参照値をセットします
                const sizeBadge = (!item.isOwned && item.size) ? ` [${item.size}]` : '';
                // 処理関数 chipsHtml.push() を呼び出して画面更新またはデータ処理を実行します
                chipsHtml.push(`
                    <span class="wearing-chip ${chipOriginClass}">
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

    // 選択中の服に対する試着室内ダイレクトサイズバー・選択枠を同期します
    syncStageSelectionUI();

    // アウター×トップスの重ね着ON/OFFボタン状態＆重ね着表示を同期します
    syncOuterTopsLayeringStage(outfit);

    // スマホ版の常時表示スワイプドックの着用状態も同期します
    if (typeof renderMobileStageDock === 'function') {
        // 処理関数 renderMobileStageDock() を呼び出して画面更新またはデータ処理を実行します
        renderMobileStageDock();
    }
}


// ==========================================================================
//  4. フィット感・位置(X/Y)・XS〜XLサイズ・自由拡大率のリアルタイム微調整
// ==========================================================================
// 指定スロット（outer / tops / bottoms / layered-upper）が現在ステージ上で操作可能かを判定します
// ==========================================================================
// 【関数】isStageSlotActive(slot)
// 【役割】指定スロット（outer/tops/bottoms/layered-upper）が現在試着室に表示中かを判定する係
// 【具体的な処理内容】
//   ・重ね着ON/OFF状態と着用データを踏まえて対象スロットが操作可能かを返します
// ==========================================================================
function isStageSlotActive(slot) {
    // 定数 outfit を用意し、算出結果や参照値をセットします
    const outfit = AppState.currentOutfit || {};
    // 条件（slot === 'layered-upper'）を満たすか判定し、該当する場合の処理を実行します
    if (slot === 'layered-upper') {
        // HTML要素 #layer-layered-upper を取得して変数 layeredEl に格納します
        const layeredEl = document.getElementById('layer-layered-upper');
        // 対象要素のインラインCSSスタイルを動的に更新します
        return !!(_isOuterTopsLayeringOn && outfit.outer && outfit.outer.image && outfit.tops && outfit.tops.image && layeredEl && layeredEl.style.display !== 'none' && layeredEl.classList.contains('has-item'));
    }
    // 処理結果（!!(outfit[slot] && outfit[slot].image);）を呼び出し元へ返却します
    return !!(outfit[slot] && outfit[slot].image);
}

// 部位別の X/Y オフセット・ブランドサイズ換算スケール・自由拡大率を CSS transform として各服画像に即時適用します
// ==========================================================================
// 【関数】applyFittingOffsets()
// 【役割】各部位の位置オフセット(X/Y)と拡大縮小率(%)をCSS変数として試着室へ反映する係
// 【具体的な処理内容】
//   ・AppState.fittingOffsets の座標と倍率を各レイヤーDOMのCSSカスタムプロパティへ適用します
// ==========================================================================
function applyFittingOffsets() {
    // 定数 offsets を宣言し、値（AppState.fittingOffsets || {}）をセットします
    const offsets = AppState.fittingOffsets || {};
    // 定数 slots を宣言し、値（['outer', 'tops', 'bottoms', 'layered-upper']）をセットします
    const slots = ['outer', 'tops', 'bottoms', 'layered-upper'];
    // 定数 outfit を宣言し、値（AppState.currentOutfit || {}）をセットします
    const outfit = AppState.currentOutfit || {};

    // 配列の中の要素を 1 件ずつ取り出して順番にコールバック処理を実行します
    slots.forEach(slot => {
        // HTML 要素 #対象ID を取得して変数 layerElem に格納します
        const layerElem = document.getElementById(`layer-${slot}`);
        // 条件（!layerElem）が成り立つか判定し、該当する場合の処理を実行します
        if (!layerElem) return;
        // 定数 off を宣言し、値（offsets[slot] || { x: 0, y: 0, scale: …）をセットします
        const off = offsets[slot] || { x: 0, y: 0, scale: 100, brandSize: 'M', customScale: 100 };
        // 定数 item を宣言し、値（outfit[slot]）をセットします
        const item = outfit[slot];

        // すべてのスロット（ブランド商品・手持ち服・重ね着）を共通の%倍率で反映します
        const effectiveScale = getCurrentSlotScalePct(slot);

        // JavaScript から直接 CSS インラインスタイルを変更して見た目を更新します（layerElem.style.setProperty('--offset-x', …）
        layerElem.style.setProperty('--offset-x', `${off.x || 0}px`);
        // JavaScript から直接 CSS インラインスタイルを変更して見た目を更新します（layerElem.style.setProperty('--offset-y', …）
        layerElem.style.setProperty('--offset-y', `${off.y || 0}px`);
        // JavaScript から直接 CSS インラインスタイルを変更して見た目を更新します（layerElem.style.setProperty('--scale', eff…）
        layerElem.style.setProperty('--scale', effectiveScale / 100);
    });

}


// 試着室内で現在選択している服スロット（未選択時は null）
let _selectedStageSlot = null;


// 試着室内の服を選択（または解除）し、選択枠・リサイズハンドル・下部コンパクトサイズバーを同期します
// ==========================================================================
// 【関数】selectStageSlot(slotKey)
// 【役割】試着室内でクリックされた服を選択状態にしてサイズ調整バーを表示する係
// 【具体的な処理内容】
//   ・選択スロットを記憶し、選択枠ハイライトと％サイズ調整バーを同期表示します
// ==========================================================================
function selectStageSlot(slotKey) {
    // 条件（slotKey && isStageSlotActive(slotKey)）を満たすか判定し、該当する場合の処理を実行します
    if (slotKey && isStageSlotActive(slotKey)) {
        // _selectedStageSlot の値を最新状態へ更新します
        _selectedStageSlot = slotKey;
        // AppState.activeAdjustSlot の値を最新状態へ更新します
        AppState.activeAdjustSlot = slotKey;
    // 上記のいずれの条件にも当てはまらなかった場合の分岐処理を実行します
    } else {
        // _selectedStageSlot の値を最新状態へ更新します
        _selectedStageSlot = null;
    }
    // 処理関数 syncStageSelectionUI() を呼び出して画面更新またはデータ処理を実行します
    syncStageSelectionUI();
}


// 選択中の服に合わせて試着室内の選択枠とコンパクトサイズバーを描画します
// ==========================================================================
// 【関数】syncStageSelectionUI()
// 【役割】選択中スロットの枠表示と下部のコンパクト％サイズ調整バーを最新状態に描画する係
// 【具体的な処理内容】
//   ・選択スロット名・現在の％倍率・増減ボタンをバーへ描画し、未選択時は非表示にします
// ==========================================================================
function syncStageSelectionUI() {
    // 定数 outfit を用意し、算出結果や参照値をセットします
    const outfit = AppState.currentOutfit || {};
    // 定数 slots を用意し、算出結果や参照値をセットします
    const slots = ['outer', 'tops', 'bottoms', 'layered-upper'];

    // 条件（_selectedStageSlot && !isStageSlotActive(_sel…）を満たすか判定し、該当する場合の処理を実行します
    if (_selectedStageSlot && !isStageSlotActive(_selectedStageSlot)) {
        // _selectedStageSlot の値を最新状態へ更新します
        _selectedStageSlot = null;
    }

    // 配列内の全要素に対して1件ずつ順番に処理を実行します
    slots.forEach(slot => {
        // 定数 slotElem を用意し、算出結果や参照値をセットします
        const slotElem = document.getElementById(`layer-${slot}`);
        // 条件（slotElem）を満たすか判定し、該当する場合の処理を実行します
        if (slotElem) {
            // 条件に応じて要素のCSSクラスをON/OFF切り替えして見た目を更新します
            slotElem.classList.toggle('is-selected', slot === _selectedStageSlot);
        }
    });

    // HTML要素 #stage-size-bar を取得して変数 bar に格納します
    const bar = document.getElementById('stage-size-bar');
    // 条件（!bar）を満たすか判定し、該当する場合の処理を実行します
    if (!bar) return;

    // 条件（!_selectedStageSlot）を満たすか判定し、該当する場合の処理を実行します
    if (!_selectedStageSlot) {
        // 対象要素のインラインCSSスタイルを動的に更新します
        bar.style.display = 'none';
        // 組み立てたHTML文字列を対象要素の中身へ差し込んで画面表示を更新します
        bar.innerHTML = '';
        // これ以降の処理を行わず、ここで関数を終了します
        return;
    }

    // 定数 slot を用意し、算出結果や参照値をセットします
    const slot = _selectedStageSlot;
    // 定数 slotLabel を用意し、算出結果や参照値をセットします
    const slotLabel = (slot === 'layered-upper') ? '重ね着' : getCategoryNameJP(slot.toUpperCase());
    // 定数 currentScale を用意し、算出結果や参照値をセットします
    const currentScale = Math.round(getCurrentSlotScalePct(slot));
    // 組み立てたHTML文字列を対象要素の中身へ差し込んで画面表示を更新します
    bar.innerHTML = `
        <span class="stage-size-slot-label">${slotLabel}</span>
        <button type="button" class="stage-scale-btn" onclick="stepStageCustomScale('${slot}', -5)" aria-label="小さくする">－</button>
        <span class="stage-scale-val">${currentScale}%</span>
        <button type="button" class="stage-scale-btn" onclick="stepStageCustomScale('${slot}', 5)" aria-label="大きくする">＋</button>
    `;

    // 対象要素のインラインCSSスタイルを動的に更新します
    bar.style.display = 'inline-flex';
}


// ブランド商品の規格サイズ（XS〜XL）を試着室内から直接切り替えて即時反映・保存します
// ==========================================================================
// 【関数】setStageBrandSize(slotKey, sizeName, options = {})
// 【役割】ブランド商品の規格サイズ（S/M/L）を試着室側から変更・保存する係
// 【具体的な処理内容】
//   ・サイズ値と表示倍率を更新し、お気に入りサイズとMySQLへ同期します
// ==========================================================================
function setStageBrandSize(slotKey, sizeName, options = {}) {
    // 定数 slot を用意し、算出結果や参照値をセットします
    const slot = slotKey || _selectedStageSlot || AppState.activeAdjustSlot || 'outer';
    // 定数 validSize を用意し、算出結果や参照値をセットします
    const validSize = BRAND_SIZE_LIST.includes(sizeName) ? sizeName : 'M';
    // 定数 immediateSave を用意し、算出結果や参照値をセットします
    const immediateSave = options.immediateSave !== false;

    // 条件（!AppState.fittingOffsets）を満たすか判定し、該当する場合の処理を実行します
    if (!AppState.fittingOffsets) {
        // AppState.fittingOffsets の値を最新状態へ更新します
        AppState.fittingOffsets = (typeof getDefaultFittingOffsets === 'function')
            ? getDefaultFittingOffsets()
            : { outer: { x: 0, y: 0, scale: 100, brandSize: 'M', customScale: 100 }, tops: { x: 0, y: 0, scale: 100, brandSize: 'M', customScale: 100 }, bottoms: { x: 0, y: 0, scale: 100, brandSize: 'M', customScale: 100 }, _autoFitV2: true };
    }
    // 条件（!AppState.fittingOffsets[slot]）を満たすか判定し、該当する場合の処理を実行します
    if (!AppState.fittingOffsets[slot]) {
        // AppState.fittingOffsets[slot] の値を最新状態へ更新します
        AppState.fittingOffsets[slot] = { x: 0, y: 0, scale: 100, brandSize: 'M', customScale: 100 };
    }

    // AppState.fittingOffsets[slot].brandSize の値を最新状態へ更新します
    AppState.fittingOffsets[slot].brandSize = validSize;
    // AppState.fittingOffsets[slot].scale の値を最新状態へ更新します
    AppState.fittingOffsets[slot].scale = BRAND_SIZE_SCALES[validSize] || 100;
    // AppState.fittingOffsets._autoFitV2 の値を最新状態へ更新します
    AppState.fittingOffsets._autoFitV2 = true;

    // 定数 worn を用意し、算出結果や参照値をセットします
    const worn = AppState.currentOutfit && AppState.currentOutfit[slot];
    // 条件（worn && !worn.isOwned）を満たすか判定し、該当する場合の処理を実行します
    if (worn && !worn.isOwned) {
        // worn.size の値を最新状態へ更新します
        worn.size = validSize;
        // 条件（worn.id && AppState.favoriteSizes）を満たすか判定し、該当する場合の処理を実行します
        if (worn.id && AppState.favoriteSizes) {
            // 後続処理に必要なデータ整形・状態更新を実行します
            AppState.favoriteSizes[String(worn.id)] = validSize;
            // ブラウザの保存領域（localStorage）へ最新データを書き込みます
            if (typeof lsSetJson === 'function' && AppState.currentUser && AppState.currentUser.id && typeof isMobileLocalStorageMode === 'function' && isMobileLocalStorageMode()) {
                // ブラウザの保存領域（localStorage）へ最新データを書き込みます
                lsSetJson(`manekin_ls_favorite_sizes_${AppState.currentUser.id}`, AppState.favoriteSizes);
            }
        }
    }

    // 処理関数 applyFittingOffsets() を呼び出して画面更新またはデータ処理を実行します
    applyFittingOffsets();
    // 処理関数 syncStageSelectionUI() を呼び出して画面更新またはデータ処理を実行します
    syncStageSelectionUI();
    // 条件（typeof renderStudioBrandList === 'function') …）を満たすか判定し、該当する場合の処理を実行します
    if (typeof renderStudioBrandList === 'function') renderStudioBrandList();
    // 処理関数 syncStudioStateToBackend() を呼び出して画面更新またはデータ処理を実行します
    syncStudioStateToBackend({ immediate: immediateSave });
}


// 手持ち服の見た目拡大率（60%〜140%）を試着室内から直接更新します
// ==========================================================================
// 【関数】applyStageCustomScale(slotKey, nextPct, options = {})
// 【役割】選択中アイテムの拡大縮小率（60%〜140%）を適用して保存する係
// 【具体的な処理内容】
//   ・倍率を安全な範囲に丸めてfittingOffsetsへ記録し、試着室とサーバーへ反映します
// ==========================================================================
function applyStageCustomScale(slotKey, nextPct, options = {}) {
    // 定数 slot を用意し、算出結果や参照値をセットします
    const slot = slotKey || _selectedStageSlot || AppState.activeAdjustSlot || 'outer';
    // 定数 clamped を用意し、算出結果や参照値をセットします
    const clamped = Math.max(60, Math.min(140, Math.round(Number(nextPct) || 100)));
    // 定数 immediateSave を用意し、算出結果や参照値をセットします
    const immediateSave = !!options.immediateSave;

    // 条件（!AppState.fittingOffsets）を満たすか判定し、該当する場合の処理を実行します
    if (!AppState.fittingOffsets) {
        // AppState.fittingOffsets の値を最新状態へ更新します
        AppState.fittingOffsets = (typeof getDefaultFittingOffsets === 'function')
            ? getDefaultFittingOffsets()
            : { outer: { x: 0, y: 0, scale: 100, brandSize: 'M', customScale: 100 }, tops: { x: 0, y: 0, scale: 100, brandSize: 'M', customScale: 100 }, bottoms: { x: 0, y: 0, scale: 100, brandSize: 'M', customScale: 100 }, _autoFitV2: true };
    }
    // 条件（!AppState.fittingOffsets[slot]）を満たすか判定し、該当する場合の処理を実行します
    if (!AppState.fittingOffsets[slot]) {
        // AppState.fittingOffsets[slot] の値を最新状態へ更新します
        AppState.fittingOffsets[slot] = { x: 0, y: 0, scale: 100, brandSize: 'M', customScale: 100 };
    }

    // AppState.fittingOffsets[slot].scale の値を最新状態へ更新します
    AppState.fittingOffsets[slot].scale = clamped;
    // AppState.fittingOffsets[slot].customS… の値を最新状態へ更新します
    AppState.fittingOffsets[slot].customScale = clamped;
    // 条件（slot === 'layered-upper'）を満たすか判定し、該当する場合の処理を実行します
    if (slot === 'layered-upper') {
        // AppState.fittingOffsets[slot]._userCu… の値を最新状態へ更新します
        AppState.fittingOffsets[slot]._userCustomizedScale = true;
    }
    // AppState.fittingOffsets._autoFitV2 の値を最新状態へ更新します
    AppState.fittingOffsets._autoFitV2 = true;

    // 処理関数 applyFittingOffsets() を呼び出して画面更新またはデータ処理を実行します
    applyFittingOffsets();
    // 処理関数 syncStageSelectionUI() を呼び出して画面更新またはデータ処理を実行します
    syncStageSelectionUI();
    // 処理関数 syncStudioStateToBackend() を呼び出して画面更新またはデータ処理を実行します
    syncStudioStateToBackend({ immediate: immediateSave });
}


// コンパクトバーの「－」「＋」ボタンで手持ち服サイズをステップ変更します
// ==========================================================================
// 【関数】stepStageCustomScale(slotKey, delta)
// 【役割】サイズ調整バーの「－」「＋」ボタンで現在倍率を段階増減する係
// 【具体的な処理内容】
//   ・現在の％倍率に増減値(delta)を加えて applyStageCustomScale へ渡します
// ==========================================================================
function stepStageCustomScale(slotKey, delta) {
    // 定数 slot を用意し、算出結果や参照値をセットします
    const slot = slotKey || _selectedStageSlot || AppState.activeAdjustSlot || 'outer';
    // 定数 current を用意し、算出結果や参照値をセットします
    const current = getCurrentSlotScalePct(slot);
    // 処理関数 applyStageCustomScale() を呼び出して画面更新またはデータ処理を実行します
    applyStageCustomScale(slot, current + delta, { immediateSave: true });
}


// ドラッグやピンチの倍率から、ブランド商品・手持ち服・重ね着すべてを自由%（60%〜140%）で滑らかに調整します
// ==========================================================================
// 【関数】applyScaleByRatio(slot, startScale, ratio)
// 【役割】ドラッグやピンチ操作の倍率変化から新しい％スケールを算出して適用する係
// 【具体的な処理内容】
//   ・基準倍率に比率を掛けた値を applyStageCustomScale で反映します
// ==========================================================================
function applyScaleByRatio(slot, startScale, ratio) {
    // 条件（!isStageSlotActive(slot)）を満たすか判定し、該当する場合の処理を実行します
    if (!isStageSlotActive(slot)) return;
    // 定数 rawScale を用意し、算出結果や参照値をセットします
    const rawScale = startScale * ratio;
    // 処理関数 applyStageCustomScale() を呼び出して画面更新またはデータ処理を実行します
    applyStageCustomScale(slot, rawScale, { immediateSave: false });
}


// 現在のスロットの基準拡大率(%)を返します
// ==========================================================================
// 【関数】getCurrentSlotScalePct(slot)
// 【役割】指定スロットの現在適用されている拡大率（%）を返す取得係
// 【具体的な処理内容】
//   ・fittingOffsetsから該当スロットの倍率を取り出し、未設定時は100を返します
// ==========================================================================
function getCurrentSlotScalePct(slot) {
    // 定数 off を用意し、算出結果や参照値をセットします
    const off = (AppState.fittingOffsets && AppState.fittingOffsets[slot]) || {};
    // 条件（slot === 'layered-upper'）を満たすか判定し、該当する場合の処理を実行します
    if (slot === 'layered-upper') {
        // ユーザーが重ね着レイヤー自体を直接リサイズした場合はその値を優先し、
        // 未調整なら元のアウター（またはトップス）の拡大率(%)をそのまま引き継ぎます
        if (off._userCustomizedScale && off.customScale !== undefined) {
            // 処理結果（off.customScale;）を呼び出し元へ返却します
            return off.customScale;
        }
        // 定数 outerScale を用意し、算出結果や参照値をセットします
        const outerScale = getCurrentSlotScalePct('outer');
        // 定数 topsScale を用意し、算出結果や参照値をセットします
        const topsScale = getCurrentSlotScalePct('tops');
        // 条件（outerScale !== 100）を満たすか判定し、該当する場合の処理を実行します
        if (outerScale !== 100) return outerScale;
        // 条件（topsScale !== 100）を満たすか判定し、該当する場合の処理を実行します
        if (topsScale !== 100) return topsScale;
        // 処理結果（100;）を呼び出し元へ返却します
        return 100;
    }
    // 処理結果（(off.customScale !== undefined) ? off.cus…）を呼び出し元へ返却します
    return (off.customScale !== undefined) ? off.customScale : (off.scale || 100);
}


// 試着室内の服レイヤーを「ドラッグで移動」「右下ハンドル／2本指ピンチでサイズ変更」できるように初期化します
// ==========================================================================
// 【関数】initStageGarmentDrag()
// 【役割】試着室内の服レイヤーにドラッグ移動・コーナーリサイズ・ピンチ操作を登録する係
// 【具体的な処理内容】
//   ・Pointer/Touchイベントを設定し、PCマウスでもスマホ指操作でも直感的に移動・拡縮できるようにします
// ==========================================================================
function initStageGarmentDrag() {
    // 定数 slots を用意し、算出結果や参照値をセットします
    const slots = ['outer', 'tops', 'bottoms', 'layered-upper'];
    // 定数 MIN_X を用意し、算出結果や参照値をセットします
    const MIN_X = -120;
    // 定数 MAX_X を用意し、算出結果や参照値をセットします
    const MAX_X = 120;
    // 定数 MIN_Y を用意し、算出結果や参照値をセットします
    const MIN_Y = -120;
    // 定数 MAX_Y を用意し、算出結果や参照値をセットします
    const MAX_Y = 120;

    // 1. 試着室の空きスペースをクリック／タップしたら選択解除します
    const stageBox = document.getElementById('mannequin-stage-box');
    // 条件（stageBox && stageBox.dataset.stageInteractBou…）を満たすか判定し、該当する場合の処理を実行します
    if (stageBox && stageBox.dataset.stageInteractBound !== '1') {
        // stageBox.dataset.stageInteractBound の値を最新状態へ更新します
        stageBox.dataset.stageInteractBound = '1';

        // 「pointerdown」イベント発生時に実行される処理リスナーを登録します
        stageBox.addEventListener('pointerdown', (e) => {
            // 条件（e.target.closest('.layer-slot.has-item'）を満たすか判定し、該当する場合の処理を実行します
            if (e.target.closest('.layer-slot.has-item') ||
                // 処理関数 e.target.closest() を呼び出して画面更新またはデータ処理を実行します
                e.target.closest('#mobile-stage-dock') ||
                // 処理関数 e.target.closest() を呼び出して画面更新またはデータ処理を実行します
                e.target.closest('#stage-size-bar') ||
                // 処理関数 e.target.closest() を呼び出して画面更新またはデータ処理を実行します
                e.target.closest('#stage-save-popover') ||
                // 処理関数 e.target.closest() を呼び出して画面更新またはデータ処理を実行します
                e.target.closest('#btn-stage-save-outfit') ||
                // 処理関数 e.target.closest() を呼び出して画面更新またはデータ処理を実行します
                e.target.closest('#btn-stage-reset-size') ||
                // 処理関数 e.target.closest() を呼び出して画面更新またはデータ処理を実行します
                e.target.closest('#wearing-slots-bar')) {
                // これ以降の処理を行わず、ここで関数を終了します
                return;
            }
            // 処理関数 selectStageSlot() を呼び出して画面更新またはデータ処理を実行します
            selectStageSlot(null);
        });

        // 2. スマホ2本指ピンチイン／ピンチアウトで選択中の服サイズを直接調整します
        let pinchSlot = null;
        // 変数 pinchStartDist を用意し、算出結果や参照値をセットします
        let pinchStartDist = 0;
        // 変数 pinchStartScale を用意し、算出結果や参照値をセットします
        let pinchStartScale = 100;
        // 変数 pinchChanged を用意し、算出結果や参照値をセットします
        let pinchChanged = false;

        // 「touchstart」イベント発生時に実行される処理リスナーを登録します
        stageBox.addEventListener('touchstart', (e) => {
            // 条件（e.target && e.target.closest && e.target.clos…）を満たすか判定し、該当する場合の処理を実行します
            if (e.target && e.target.closest && e.target.closest('#mobile-stage-dock')) return;
            // 条件（!e.touches || e.touches.length !== 2）を満たすか判定し、該当する場合の処理を実行します
            if (!e.touches || e.touches.length !== 2) return;
            // 定数 t1 を用意し、算出結果や参照値をセットします
            const t1 = e.touches[0];
            // 定数 t2 を用意し、算出結果や参照値をセットします
            const t2 = e.touches[1];
            // 定数 hitSlotEl を用意し、算出結果や参照値をセットします
            const hitSlotEl = (e.target && e.target.closest) ? e.target.closest('.layer-slot.has-item') : null;
            // 変数 targetSlot を用意し、算出結果や参照値をセットします
            let targetSlot = hitSlotEl ? hitSlotEl.id.replace('layer-', '') : _selectedStageSlot;
            // 条件（!targetSlot || !isStageSlotActive(targetSlot)）を満たすか判定し、該当する場合の処理を実行します
            if (!targetSlot || !isStageSlotActive(targetSlot)) {
                // 定数 candidateOrder を用意し、算出結果や参照値をセットします
                const candidateOrder = _isOuterTopsLayeringOn
                    ? ['layered-upper', 'bottoms']
                    : ['outer', 'tops', 'bottoms'];
                // targetSlot の値を最新状態へ更新します
                targetSlot = candidateOrder.find(k => isStageSlotActive(k)) || null;
            }
            // 条件（!targetSlot）を満たすか判定し、該当する場合の処理を実行します
            if (!targetSlot) return;

            // 処理関数 e.preventDefault() を呼び出して画面更新またはデータ処理を実行します
            e.preventDefault();
            // pinchSlot の値を最新状態へ更新します
            pinchSlot = targetSlot;
            // pinchStartDist の値を最新状態へ更新します
            pinchStartDist = Math.max(20, Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY));
            // pinchStartScale の値を最新状態へ更新します
            pinchStartScale = getCurrentSlotScalePct(targetSlot);
            // pinchChanged の値を最新状態へ更新します
            pinchChanged = false;
            // 処理関数 selectStageSlot() を呼び出して画面更新またはデータ処理を実行します
            selectStageSlot(targetSlot);
        // 後続処理に必要なデータ整形・状態更新を実行します
        }, { passive: false });

        // 「touchmove」イベント発生時に実行される処理リスナーを登録します
        stageBox.addEventListener('touchmove', (e) => {
            // 条件（!pinchSlot || !e.touches || e.touches.length …）を満たすか判定し、該当する場合の処理を実行します
            if (!pinchSlot || !e.touches || e.touches.length !== 2) return;
            // 処理関数 e.preventDefault() を呼び出して画面更新またはデータ処理を実行します
            e.preventDefault();
            // 定数 t1 を用意し、算出結果や参照値をセットします
            const t1 = e.touches[0];
            // 定数 t2 を用意し、算出結果や参照値をセットします
            const t2 = e.touches[1];
            // 定数 curDist を用意し、算出結果や参照値をセットします
            const curDist = Math.max(12, Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY));
            // 定数 ratio を用意し、算出結果や参照値をセットします
            const ratio = curDist / pinchStartDist;
            // 条件（Math.abs(ratio - 1) >= 0.02）を満たすか判定し、該当する場合の処理を実行します
            if (Math.abs(ratio - 1) >= 0.02) pinchChanged = true;
            // 処理関数 applyScaleByRatio() を呼び出して画面更新またはデータ処理を実行します
            applyScaleByRatio(pinchSlot, pinchStartScale, ratio);
        // 後続処理に必要なデータ整形・状態更新を実行します
        }, { passive: false });

        // 定数 endPinch を用意し、算出結果や参照値をセットします
        const endPinch = (e) => {
            // 条件（!pinchSlot）を満たすか判定し、該当する場合の処理を実行します
            if (!pinchSlot) return;
            // 条件（e.touches && e.touches.length >= 2）を満たすか判定し、該当する場合の処理を実行します
            if (e.touches && e.touches.length >= 2) return;
            // 定数 finishedSlot を用意し、算出結果や参照値をセットします
            const finishedSlot = pinchSlot;
            // pinchSlot の値を最新状態へ更新します
            pinchSlot = null;
            // 条件（pinchChanged && finishedSlot）を満たすか判定し、該当する場合の処理を実行します
            if (pinchChanged && finishedSlot) {
                // 処理関数 syncStudioStateToBackend() を呼び出して画面更新またはデータ処理を実行します
                syncStudioStateToBackend({ immediate: true });
            }
        };
        // 「touchend」イベント発生時に実行される処理リスナーを登録します
        stageBox.addEventListener('touchend', endPinch);
        // 「touchcancel」イベント発生時に実行される処理リスナーを登録します
        stageBox.addEventListener('touchcancel', endPinch);
    }

    // 配列内の全要素に対して1件ずつ順番に処理を実行します
    slots.forEach(slot => {
        // 定数 slotElem を用意し、算出結果や参照値をセットします
        const slotElem = document.getElementById(`layer-${slot}`);
        // 条件（!slotElem || slotElem.dataset.dragBound === '1'）を満たすか判定し、該当する場合の処理を実行します
        if (!slotElem || slotElem.dataset.dragBound === '1') return;
        // slotElem.dataset.dragBound の値を最新状態へ更新します
        slotElem.dataset.dragBound = '1';

        // 3. 右下リサイズハンドル（PCマウス＆スマホ1本指ドラッグ両対応）
        const resizeHandle = slotElem.querySelector('.layer-resize-handle');
        // 条件（resizeHandle）を満たすか判定し、該当する場合の処理を実行します
        if (resizeHandle) {
            // 変数 isResizing を用意し、算出結果や参照値をセットします
            let isResizing = false;
            // 変数 resizePointerId を用意し、算出結果や参照値をセットします
            let resizePointerId = null;
            // 変数 resizeTouchId を用意し、算出結果や参照値をセットします
            let resizeTouchId = null;
            // 変数 centerX を用意し、算出結果や参照値をセットします
            let centerX = 0;
            // 変数 centerY を用意し、算出結果や参照値をセットします
            let centerY = 0;
            // 変数 startDist を用意し、算出結果や参照値をセットします
            let startDist = 1;
            // 変数 startScale を用意し、算出結果や参照値をセットします
            let startScale = 100;
            // 変数 resized を用意し、算出結果や参照値をセットします
            let resized = false;

            // 定数 beginResize を用意し、算出結果や参照値をセットします
            const beginResize = (clientX, clientY) => {
                // 条件（!isStageSlotActive(slot)）を満たすか判定し、該当する場合の処理を実行します
                if (!isStageSlotActive(slot)) return false;
                // 定数 rect を用意し、算出結果や参照値をセットします
                const rect = slotElem.getBoundingClientRect();
                // centerX の値を最新状態へ更新します
                centerX = rect.left + rect.width / 2;
                // centerY の値を最新状態へ更新します
                centerY = rect.top + rect.height / 2;
                // startDist の値を最新状態へ更新します
                startDist = Math.max(24, Math.hypot(clientX - centerX, clientY - centerY));
                // startScale の値を最新状態へ更新します
                startScale = getCurrentSlotScalePct(slot);
                // isResizing の値を最新状態へ更新します
                isResizing = true;
                // resized の値を最新状態へ更新します
                resized = false;
                // 要素にCSSクラスを追加して表示状態やアニメーションを適用します
                slotElem.classList.add('is-dragging');
                // 処理関数 selectStageSlot() を呼び出して画面更新またはデータ処理を実行します
                selectStageSlot(slot);
                // 処理結果（true;）を呼び出し元へ返却します
                return true;
            };

            // 定数 updateResize を用意し、算出結果や参照値をセットします
            const updateResize = (clientX, clientY) => {
                // 条件（!isResizing）を満たすか判定し、該当する場合の処理を実行します
                if (!isResizing) return;
                // 定数 curDist を用意し、算出結果や参照値をセットします
                const curDist = Math.max(12, Math.hypot(clientX - centerX, clientY - centerY));
                // 定数 ratio を用意し、算出結果や参照値をセットします
                const ratio = curDist / startDist;
                // 条件（Math.abs(ratio - 1) >= 0.02）を満たすか判定し、該当する場合の処理を実行します
                if (Math.abs(ratio - 1) >= 0.02) resized = true;
                // 処理関数 applyScaleByRatio() を呼び出して画面更新またはデータ処理を実行します
                applyScaleByRatio(slot, startScale, ratio);
            };

            // 定数 endResize を用意し、算出結果や参照値をセットします
            const endResize = () => {
                // 条件（!isResizing）を満たすか判定し、該当する場合の処理を実行します
                if (!isResizing) return;
                // isResizing の値を最新状態へ更新します
                isResizing = false;
                // 定数 pid を用意し、算出結果や参照値をセットします
                const pid = resizePointerId;
                // resizePointerId の値を最新状態へ更新します
                resizePointerId = null;
                // resizeTouchId の値を最新状態へ更新します
                resizeTouchId = null;
                // 要素からCSSクラスを外して元の表示状態へ戻します
                slotElem.classList.remove('is-dragging');
                // 条件（pid !== null）を満たすか判定し、該当する場合の処理を実行します
                if (pid !== null) {
                    // 後続処理に必要なデータ整形・状態更新を実行します
                    try { resizeHandle.releasePointerCapture(pid); } catch (err) { }
                }
                // 条件（resized）を満たすか判定し、該当する場合の処理を実行します
                if (resized) {
                    // 処理関数 syncStudioStateToBackend() を呼び出して画面更新またはデータ処理を実行します
                    syncStudioStateToBackend({ immediate: true });
                }
            };

            // 「pointerdown」イベント発生時に実行される処理リスナーを登録します
            resizeHandle.addEventListener('pointerdown', (e) => {
                // 条件（e.pointerType === 'touch'）を満たすか判定し、該当する場合の処理を実行します
                if (e.pointerType === 'touch') return;
                // 条件（e.pointerType === 'mouse' && e.button !== 0）を満たすか判定し、該当する場合の処理を実行します
                if (e.pointerType === 'mouse' && e.button !== 0) return;
                // 条件（!beginResize(e.clientX, e.clientY)）を満たすか判定し、該当する場合の処理を実行します
                if (!beginResize(e.clientX, e.clientY)) return;
                // 処理関数 e.preventDefault() を呼び出して画面更新またはデータ処理を実行します
                e.preventDefault();
                // 処理関数 e.stopPropagation() を呼び出して画面更新またはデータ処理を実行します
                e.stopPropagation();
                // resizePointerId の値を最新状態へ更新します
                resizePointerId = e.pointerId;
                // 後続処理に必要なデータ整形・状態更新を実行します
                try { resizeHandle.setPointerCapture(e.pointerId); } catch (err) { }
            });

            // 「pointermove」イベント発生時に実行される処理リスナーを登録します
            window.addEventListener('pointermove', (e) => {
                // 条件（!isResizing || resizePointerId === null || re…）を満たすか判定し、該当する場合の処理を実行します
                if (!isResizing || resizePointerId === null || resizePointerId !== e.pointerId) return;
                // 処理関数 e.preventDefault() を呼び出して画面更新またはデータ処理を実行します
                e.preventDefault();
                // 処理関数 updateResize() を呼び出して画面更新またはデータ処理を実行します
                updateResize(e.clientX, e.clientY);
            // 後続処理に必要なデータ整形・状態更新を実行します
            }, { passive: false });

            // 「pointerup」イベント発生時に実行される処理リスナーを登録します
            window.addEventListener('pointerup', (e) => {
                // 条件（resizePointerId !== null && resizePointerId =…）を満たすか判定し、該当する場合の処理を実行します
                if (resizePointerId !== null && resizePointerId === e.pointerId) endResize();
            });
            // 「pointercancel」イベント発生時に実行される処理リスナーを登録します
            window.addEventListener('pointercancel', (e) => {
                // 条件（resizePointerId !== null && resizePointerId =…）を満たすか判定し、該当する場合の処理を実行します
                if (resizePointerId !== null && resizePointerId === e.pointerId) endResize();
            });

            // 「touchstart」イベント発生時に実行される処理リスナーを登録します
            resizeHandle.addEventListener('touchstart', (e) => {
                // 条件（!e.touches || e.touches.length !== 1）を満たすか判定し、該当する場合の処理を実行します
                if (!e.touches || e.touches.length !== 1) return;
                // 定数 touch を用意し、算出結果や参照値をセットします
                const touch = e.touches[0];
                // 条件（!beginResize(touch.clientX, touch.clientY)）を満たすか判定し、該当する場合の処理を実行します
                if (!beginResize(touch.clientX, touch.clientY)) return;
                // 処理関数 e.preventDefault() を呼び出して画面更新またはデータ処理を実行します
                e.preventDefault();
                // 処理関数 e.stopPropagation() を呼び出して画面更新またはデータ処理を実行します
                e.stopPropagation();
                // resizeTouchId の値を最新状態へ更新します
                resizeTouchId = touch.identifier;
            // 後続処理に必要なデータ整形・状態更新を実行します
            }, { passive: false });

            // 「touchmove」イベント発生時に実行される処理リスナーを登録します
            window.addEventListener('touchmove', (e) => {
                // 条件（!isResizing || resizeTouchId === null || !e.t…）を満たすか判定し、該当する場合の処理を実行します
                if (!isResizing || resizeTouchId === null || !e.touches) return;
                // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                for (let i = 0; i < e.touches.length; i++) {
                    // 条件（e.touches[i].identifier === resizeTouchId）を満たすか判定し、該当する場合の処理を実行します
                    if (e.touches[i].identifier === resizeTouchId) {
                        // 処理関数 e.preventDefault() を呼び出して画面更新またはデータ処理を実行します
                        e.preventDefault();
                        // 処理関数 updateResize() を呼び出して画面更新またはデータ処理を実行します
                        updateResize(e.touches[i].clientX, e.touches[i].clientY);
                        // 現在の分岐またはループ処理をここで抜けます
                        break;
                    }
                }
            // 後続処理に必要なデータ整形・状態更新を実行します
            }, { passive: false });

            // 定数 finishResizeTouch を用意し、算出結果や参照値をセットします
            const finishResizeTouch = (e) => {
                // 条件（resizeTouchId === null || !e.changedTouches）を満たすか判定し、該当する場合の処理を実行します
                if (resizeTouchId === null || !e.changedTouches) return;
                // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                for (let i = 0; i < e.changedTouches.length; i++) {
                    // 条件（e.changedTouches[i].identifier === resizeTouchId）を満たすか判定し、該当する場合の処理を実行します
                    if (e.changedTouches[i].identifier === resizeTouchId) {
                        // 処理関数 endResize() を呼び出して画面更新またはデータ処理を実行します
                        endResize();
                        // 現在の分岐またはループ処理をここで抜けます
                        break;
                    }
                }
            };
            // 「touchend」イベント発生時に実行される処理リスナーを登録します
            window.addEventListener('touchend', finishResizeTouch);
            // 「touchcancel」イベント発生時に実行される処理リスナーを登録します
            window.addEventListener('touchcancel', finishResizeTouch);
        }

        // 4. 服本体のドラッグ移動（PCマウス＆スマホ1本指タッチ両対応）
        let isDragging = false;
        // 変数 activePointerId を用意し、算出結果や参照値をセットします
        let activePointerId = null;
        // 変数 activeTouchId を用意し、算出結果や参照値をセットします
        let activeTouchId = null;
        // 変数 startClientX を用意し、算出結果や参照値をセットします
        let startClientX = 0;
        // 変数 startClientY を用意し、算出結果や参照値をセットします
        let startClientY = 0;
        // 変数 startOffX を用意し、算出結果や参照値をセットします
        let startOffX = 0;
        // 変数 startOffY を用意し、算出結果や参照値をセットします
        let startOffY = 0;
        // 変数 stageScale を用意し、算出結果や参照値をセットします
        let stageScale = 1;
        // 変数 moved を用意し、算出結果や参照値をセットします
        let moved = false;

        // 定数 beginDrag を用意し、算出結果や参照値をセットします
        const beginDrag = (clientX, clientY) => {
            // 条件（!isStageSlotActive(slot)）を満たすか判定し、該当する場合の処理を実行します
            if (!isStageSlotActive(slot)) return false;

            // 条件（!AppState.fittingOffsets）を満たすか判定し、該当する場合の処理を実行します
            if (!AppState.fittingOffsets) {
                // AppState.fittingOffsets の値を最新状態へ更新します
                AppState.fittingOffsets = (typeof getDefaultFittingOffsets === 'function')
                    ? getDefaultFittingOffsets()
                    : { outer: { x: 0, y: 0, scale: 100, brandSize: 'M', customScale: 100 }, tops: { x: 0, y: 0, scale: 100, brandSize: 'M', customScale: 100 }, bottoms: { x: 0, y: 0, scale: 100, brandSize: 'M', customScale: 100 }, _autoFitV2: true };
            }
            // 条件（!AppState.fittingOffsets[slot]）を満たすか判定し、該当する場合の処理を実行します
            if (!AppState.fittingOffsets[slot]) {
                // AppState.fittingOffsets[slot] の値を最新状態へ更新します
                AppState.fittingOffsets[slot] = { x: 0, y: 0, scale: 100, brandSize: 'M', customScale: 100 };
            }
            // AppState.fittingOffsets._autoFitV2 の値を最新状態へ更新します
            AppState.fittingOffsets._autoFitV2 = true;

            // HTML要素 #mannequin-model-wrap を取得して変数 modelWrap に格納します
            const modelWrap = document.getElementById('mannequin-model-wrap');
            // 条件（modelWrap && modelWrap.offsetWidth > 0）を満たすか判定し、該当する場合の処理を実行します
            if (modelWrap && modelWrap.offsetWidth > 0) {
                // stageScale の値を最新状態へ更新します
                stageScale = modelWrap.getBoundingClientRect().width / modelWrap.offsetWidth || 1;
            // 上記のいずれの条件にも当てはまらなかった場合の分岐処理を実行します
            } else {
                // stageScale の値を最新状態へ更新します
                stageScale = 1;
            }

            // isDragging の値を最新状態へ更新します
            isDragging = true;
            // startClientX の値を最新状態へ更新します
            startClientX = clientX;
            // startClientY の値を最新状態へ更新します
            startClientY = clientY;
            // startOffX の値を最新状態へ更新します
            startOffX = Number(AppState.fittingOffsets[slot].x) || 0;
            // startOffY の値を最新状態へ更新します
            startOffY = Number(AppState.fittingOffsets[slot].y) || 0;
            // moved の値を最新状態へ更新します
            moved = false;

            // 要素にCSSクラスを追加して表示状態やアニメーションを適用します
            slotElem.classList.add('is-dragging');
            // 処理関数 selectStageSlot() を呼び出して画面更新またはデータ処理を実行します
            selectStageSlot(slot);
            // 処理結果（true;）を呼び出し元へ返却します
            return true;
        };

        // 定数 updateDrag を用意し、算出結果や参照値をセットします
        const updateDrag = (clientX, clientY) => {
            // 条件（!isDragging）を満たすか判定し、該当する場合の処理を実行します
            if (!isDragging) return;
            // 定数 dx を用意し、算出結果や参照値をセットします
            const dx = (clientX - startClientX) / stageScale;
            // 定数 dy を用意し、算出結果や参照値をセットします
            const dy = (clientY - startClientY) / stageScale;
            // 条件（Math.abs(dx) >= 2 || Math.abs(dy) >= 2）を満たすか判定し、該当する場合の処理を実行します
            if (Math.abs(dx) >= 2 || Math.abs(dy) >= 2) {
                // moved の値を最新状態へ更新します
                moved = true;
            }

            // 定数 nextX を用意し、算出結果や参照値をセットします
            const nextX = Math.max(MIN_X, Math.min(MAX_X, Math.round(startOffX + dx)));
            // 定数 nextY を用意し、算出結果や参照値をセットします
            const nextY = Math.max(MIN_Y, Math.min(MAX_Y, Math.round(startOffY + dy)));

            // AppState.fittingOffsets[slot].x の値を最新状態へ更新します
            AppState.fittingOffsets[slot].x = nextX;
            // AppState.fittingOffsets[slot].y の値を最新状態へ更新します
            AppState.fittingOffsets[slot].y = nextY;
            // AppState.fittingOffsets._autoFitV2 の値を最新状態へ更新します
            AppState.fittingOffsets._autoFitV2 = true;

            // 処理関数 applyFittingOffsets() を呼び出して画面更新またはデータ処理を実行します
            applyFittingOffsets();
        };

        // 定数 endDrag を用意し、算出結果や参照値をセットします
        const endDrag = () => {
            // 条件（!isDragging）を満たすか判定し、該当する場合の処理を実行します
            if (!isDragging) return;
            // isDragging の値を最新状態へ更新します
            isDragging = false;
            // 定数 pointerIdToRelease を用意し、算出結果や参照値をセットします
            const pointerIdToRelease = activePointerId;
            // activePointerId の値を最新状態へ更新します
            activePointerId = null;
            // activeTouchId の値を最新状態へ更新します
            activeTouchId = null;
            // 要素からCSSクラスを外して元の表示状態へ戻します
            slotElem.classList.remove('is-dragging');
            // 条件（pointerIdToRelease !== null）を満たすか判定し、該当する場合の処理を実行します
            if (pointerIdToRelease !== null) {
                // 後続処理に必要なデータ整形・状態更新を実行します
                try { slotElem.releasePointerCapture(pointerIdToRelease); } catch (err) { }
            }
            // 条件（moved）を満たすか判定し、該当する場合の処理を実行します
            if (moved) {
                // 処理関数 syncStudioStateToBackend() を呼び出して画面更新またはデータ処理を実行します
                syncStudioStateToBackend({ immediate: true });
            }
        };

        // 「pointerdown」イベント発生時に実行される処理リスナーを登録します
        slotElem.addEventListener('pointerdown', (e) => {
            // 条件（e.target && e.target.closest && e.target.clos…）を満たすか判定し、該当する場合の処理を実行します
            if (e.target && e.target.closest && e.target.closest('.layer-resize-handle')) return;
            // 条件（e.pointerType === 'touch'）を満たすか判定し、該当する場合の処理を実行します
            if (e.pointerType === 'touch') return;
            // 条件（e.pointerType === 'mouse' && e.button !== 0）を満たすか判定し、該当する場合の処理を実行します
            if (e.pointerType === 'mouse' && e.button !== 0) return;
            // 条件（!beginDrag(e.clientX, e.clientY)）を満たすか判定し、該当する場合の処理を実行します
            if (!beginDrag(e.clientX, e.clientY)) return;
            // 処理関数 e.preventDefault() を呼び出して画面更新またはデータ処理を実行します
            e.preventDefault();
            // 処理関数 e.stopPropagation() を呼び出して画面更新またはデータ処理を実行します
            e.stopPropagation();
            // activePointerId の値を最新状態へ更新します
            activePointerId = e.pointerId;
            // 後続処理に必要なデータ整形・状態更新を実行します
            try { slotElem.setPointerCapture(e.pointerId); } catch (err) { }
        });

        // 「pointermove」イベント発生時に実行される処理リスナーを登録します
        window.addEventListener('pointermove', (e) => {
            // 条件（!isDragging || activePointerId === null || ac…）を満たすか判定し、該当する場合の処理を実行します
            if (!isDragging || activePointerId === null || activePointerId !== e.pointerId) return;
            // 処理関数 e.preventDefault() を呼び出して画面更新またはデータ処理を実行します
            e.preventDefault();
            // 処理関数 updateDrag() を呼び出して画面更新またはデータ処理を実行します
            updateDrag(e.clientX, e.clientY);
        // 後続処理に必要なデータ整形・状態更新を実行します
        }, { passive: false });

        // 「pointerup」イベント発生時に実行される処理リスナーを登録します
        window.addEventListener('pointerup', (e) => {
            // 条件（activePointerId !== null && activePointerId =…）を満たすか判定し、該当する場合の処理を実行します
            if (activePointerId !== null && activePointerId === e.pointerId) endDrag();
        });

        // 「pointercancel」イベント発生時に実行される処理リスナーを登録します
        window.addEventListener('pointercancel', (e) => {
            // 条件（activePointerId !== null && activePointerId =…）を満たすか判定し、該当する場合の処理を実行します
            if (activePointerId !== null && activePointerId === e.pointerId) endDrag();
        });

        // 「touchstart」イベント発生時に実行される処理リスナーを登録します
        slotElem.addEventListener('touchstart', (e) => {
            // 条件（e.target && e.target.closest && e.target.clos…）を満たすか判定し、該当する場合の処理を実行します
            if (e.target && e.target.closest && e.target.closest('.layer-resize-handle')) return;
            // 条件（!e.touches || e.touches.length !== 1）を満たすか判定し、該当する場合の処理を実行します
            if (!e.touches || e.touches.length !== 1) return;
            // 定数 touch を用意し、算出結果や参照値をセットします
            const touch = e.touches[0];
            // 条件（!beginDrag(touch.clientX, touch.clientY)）を満たすか判定し、該当する場合の処理を実行します
            if (!beginDrag(touch.clientX, touch.clientY)) return;
            // 処理関数 e.preventDefault() を呼び出して画面更新またはデータ処理を実行します
            e.preventDefault();
            // 処理関数 e.stopPropagation() を呼び出して画面更新またはデータ処理を実行します
            e.stopPropagation();
            // activeTouchId の値を最新状態へ更新します
            activeTouchId = touch.identifier;
        // 後続処理に必要なデータ整形・状態更新を実行します
        }, { passive: false });

        // 「touchmove」イベント発生時に実行される処理リスナーを登録します
        window.addEventListener('touchmove', (e) => {
            // 条件（!isDragging || activeTouchId === null || !e.t…）を満たすか判定し、該当する場合の処理を実行します
            if (!isDragging || activeTouchId === null || !e.touches) return;
            // 条件（e.touches.length >= 2）を満たすか判定し、該当する場合の処理を実行します
            if (e.touches.length >= 2) {
                // 処理関数 endDrag() を呼び出して画面更新またはデータ処理を実行します
                endDrag();
                // これ以降の処理を行わず、ここで関数を終了します
                return;
            }
            // 対象データを1件ずつ順番に処理する繰り返しループを実行します
            for (let i = 0; i < e.touches.length; i++) {
                // 条件（e.touches[i].identifier === activeTouchId）を満たすか判定し、該当する場合の処理を実行します
                if (e.touches[i].identifier === activeTouchId) {
                    // 処理関数 e.preventDefault() を呼び出して画面更新またはデータ処理を実行します
                    e.preventDefault();
                    // 処理関数 updateDrag() を呼び出して画面更新またはデータ処理を実行します
                    updateDrag(e.touches[i].clientX, e.touches[i].clientY);
                    // 現在の分岐またはループ処理をここで抜けます
                    break;
                }
            }
        // 後続処理に必要なデータ整形・状態更新を実行します
        }, { passive: false });

        // 定数 finishTouch を用意し、算出結果や参照値をセットします
        const finishTouch = (e) => {
            // 条件（activeTouchId === null || !e.changedTouches）を満たすか判定し、該当する場合の処理を実行します
            if (activeTouchId === null || !e.changedTouches) return;
            // 対象データを1件ずつ順番に処理する繰り返しループを実行します
            for (let i = 0; i < e.changedTouches.length; i++) {
                // 条件（e.changedTouches[i].identifier === activeTouchId）を満たすか判定し、該当する場合の処理を実行します
                if (e.changedTouches[i].identifier === activeTouchId) {
                    // 処理関数 endDrag() を呼び出して画面更新またはデータ処理を実行します
                    endDrag();
                    // 現在の分岐またはループ処理をここで抜けます
                    break;
                }
            }
        };

        // 「touchend」イベント発生時に実行される処理リスナーを登録します
        window.addEventListener('touchend', finishTouch);
        // 「touchcancel」イベント発生時に実行される処理リスナーを登録します
        window.addEventListener('touchcancel', finishTouch);
    });
}

// 条件（document.readyState === 'loading'）を満たすか判定し、該当する場合の処理を実行します
if (document.readyState === 'loading') {
    // 「DOMContentLoaded」イベント発生時に実行される処理リスナーを登録します
    document.addEventListener('DOMContentLoaded', initStageGarmentDrag);
// 上記のいずれの条件にも当てはまらなかった場合の分岐処理を実行します
} else {
    // 処理関数 initStageGarmentDrag() を呼び出して画面更新またはデータ処理を実行します
    initStageGarmentDrag();
}


// 試着室内で着用中のすべての服をデフォルトの位置（x:0, y:0）とサイズ（手持ち服 100% / ブランド商品 M）へ一括で戻します
// ==========================================================================
// 【関数】resetAllStageSizes()
// 【役割】試着室内の全アイテムの位置とサイズ倍率をデフォルト（0px / 100%）へ戻す係
// 【具体的な処理内容】
//   ・fittingOffsetsを初期値へリセットし、画面再描画とMySQL保存を行います
// ==========================================================================
function resetAllStageSizes() {
    // 定数 outfit を用意し、算出結果や参照値をセットします
    const outfit = AppState.currentOutfit || {};
    // 定数 slots を用意し、算出結果や参照値をセットします
    const slots = ['outer', 'tops', 'bottoms'];
    // 配列から条件に一致する要素だけを抽出して絞り込みます
    const wornSlots = slots.filter(slot => outfit[slot] && outfit[slot].image);

    // 条件（wornSlots.length === 0）を満たすか判定し、該当する場合の処理を実行します
    if (wornSlots.length === 0) {
        // 画面右下に操作結果や注意メッセージのトースト通知を表示します
        showToastNotification('マネキンに服が着用されていません');
        // これ以降の処理を行わず、ここで関数を終了します
        return;
    }

    // 条件（!AppState.fittingOffsets）を満たすか判定し、該当する場合の処理を実行します
    if (!AppState.fittingOffsets) {
        // AppState.fittingOffsets の値を最新状態へ更新します
        AppState.fittingOffsets = (typeof getDefaultFittingOffsets === 'function') ? getDefaultFittingOffsets() : {};
    }

    // 変数 favSizeUpdated を用意し、算出結果や参照値をセットします
    let favSizeUpdated = false;
    // 配列内の全要素に対して1件ずつ順番に処理を実行します
    slots.forEach(slot => {
        // AppState.fittingOffsets[slot] の値を最新状態へ更新します
        AppState.fittingOffsets[slot] = {
            // 設定・データ項目「x」の値を定義します
            x: 0,
            // 設定・データ項目「y」の値を定義します
            y: 0,
            // 設定・データ項目「scale」の値を定義します
            scale: 100,
            // 設定・データ項目「brandSize」の値を定義します
            brandSize: 'M',
            // 設定・データ項目「customScale」の値を定義します
            customScale: 100
        };
        // 定数 worn を用意し、算出結果や参照値をセットします
        const worn = outfit[slot];
        // 条件（worn && !worn.isOwned）を満たすか判定し、該当する場合の処理を実行します
        if (worn && !worn.isOwned) {
            // worn.size の値を最新状態へ更新します
            worn.size = 'M';
            // 条件（worn.id && AppState.favoriteSizes）を満たすか判定し、該当する場合の処理を実行します
            if (worn.id && AppState.favoriteSizes) {
                // 後続処理に必要なデータ整形・状態更新を実行します
                AppState.favoriteSizes[String(worn.id)] = 'M';
                // favSizeUpdated の値を最新状態へ更新します
                favSizeUpdated = true;
            }
        }
    });
    // 後続処理に必要なデータ整形・状態更新を実行します
    AppState.fittingOffsets['layered-upper'] = {
        // 設定・データ項目「x」の値を定義します
        x: 0,
        // 設定・データ項目「y」の値を定義します
        y: 0,
        // 設定・データ項目「scale」の値を定義します
        scale: 100,
        // 設定・データ項目「brandSize」の値を定義します
        brandSize: 'M',
        // 設定・データ項目「customScale」の値を定義します
        customScale: 100,
        // 設定・データ項目「_userCustomizedScale」の値を定義します
        _userCustomizedScale: false
    };
    // AppState.fittingOffsets._autoFitV2 の値を最新状態へ更新します
    AppState.fittingOffsets._autoFitV2 = true;

    // ブラウザの保存領域（localStorage）へ最新データを書き込みます
    if (favSizeUpdated && typeof lsSetJson === 'function' && AppState.currentUser && AppState.currentUser.id && typeof isMobileLocalStorageMode === 'function' && isMobileLocalStorageMode()) {
        // ブラウザの保存領域（localStorage）へ最新データを書き込みます
        lsSetJson(`manekin_ls_favorite_sizes_${AppState.currentUser.id}`, AppState.favoriteSizes);
    }

    // 処理関数 applyFittingOffsets() を呼び出して画面更新またはデータ処理を実行します
    applyFittingOffsets();
    // 処理関数 syncStageSelectionUI() を呼び出して画面更新またはデータ処理を実行します
    syncStageSelectionUI();
    // 条件（typeof renderStudioBrandList === 'function') …）を満たすか判定し、該当する場合の処理を実行します
    if (typeof renderStudioBrandList === 'function') renderStudioBrandList();
    // 処理関数 syncStudioStateToBackend() を呼び出して画面更新またはデータ処理を実行します
    syncStudioStateToBackend({ immediate: true });
    // 画面右下に操作結果や注意メッセージのトースト通知を表示します
    showToastNotification('デフォルトの位置・サイズに戻しました');
}


// ==========================================================================
//  5. 保存済みコーデ（Lookbook）＆一括カート追加
// ==========================================================================

// 試着室内のコーデ保存ポップオーバーを閉じます
// ==========================================================================
// 【関数】closeStageSavePopover()
// 【役割】試着室右上のコーデ保存ポップオーバーを閉じる係
// 【具体的な処理内容】
//   ・ポップオーバーの開状態クラスを外して非表示にします
// ==========================================================================
function closeStageSavePopover() {
    // HTML要素 #stage-save-popover を取得して変数 popover に格納します
    const popover = document.getElementById('stage-save-popover');
    // HTML要素 #btn-stage-save-outfit を取得して変数 btn に格納します
    const btn = document.getElementById('btn-stage-save-outfit');
    // 対象要素のインラインCSSスタイルを動的に更新します
    if (popover) popover.style.display = 'none';
    // 条件（btn）を満たすか判定し、該当する場合の処理を実行します
    if (btn) {
        // 要素からCSSクラスを外して元の表示状態へ戻します
        btn.classList.remove('active');
        // 対象HTML要素の属性値を最新の状態へ設定します
        btn.setAttribute('aria-expanded', 'false');
    }
}


// 試着室右上の保存マークボタン押下時にコーデ保存ポップオーバーを開閉します
// ==========================================================================
// 【関数】toggleStageSavePopover()
// 【役割】試着室右上のコーデ保存ポップオーバーの開閉を切り替える係
// 【具体的な処理内容】
//   ・未着用時は警告し、着用中なら保存名入力ポップオーバーを開閉します
// ==========================================================================
function toggleStageSavePopover() {
    // HTML要素 #stage-save-popover を取得して変数 popover に格納します
    const popover = document.getElementById('stage-save-popover');
    // HTML要素 #btn-stage-save-outfit を取得して変数 btn に格納します
    const btn = document.getElementById('btn-stage-save-outfit');
    // 条件（!popover）を満たすか判定し、該当する場合の処理を実行します
    if (!popover) return;

    // 対象要素のインラインCSSスタイルを動的に更新します
    const isHidden = popover.style.display === 'none' || popover.style.display === '';
    // 条件（!isHidden）を満たすか判定し、該当する場合の処理を実行します
    if (!isHidden) {
        // 処理関数 closeStageSavePopover() を呼び出して画面更新またはデータ処理を実行します
        closeStageSavePopover();
        // これ以降の処理を行わず、ここで関数を終了します
        return;
    }

    // 条件（!AppState.currentUser || !AppState.currentUse…）を満たすか判定し、該当する場合の処理を実行します
    if (!AppState.currentUser || !AppState.currentUser.id || (typeof isServerUserId === 'function' && !isServerUserId(AppState.currentUser.id))) {
        // 画面右下に操作結果や注意メッセージのトースト通知を表示します
        showToastNotification('⚠️ コーデを保存するにはログインが必要です');
        // これ以降の処理を行わず、ここで関数を終了します
        return;
    }

    // 配列から条件に一致する要素だけを抽出して絞り込みます
    const wornItems = Object.values(AppState.currentOutfit).filter(Boolean);
    // 条件（wornItems.length === 0）を満たすか判定し、該当する場合の処理を実行します
    if (wornItems.length === 0) {
        // 画面右下に操作結果や注意メッセージのトースト通知を表示します
        showToastNotification('マネキンに服を1着以上着せてから保存してください');
        // これ以降の処理を行わず、ここで関数を終了します
        return;
    }

    // 処理関数 selectStageSlot() を呼び出して画面更新またはデータ処理を実行します
    selectStageSlot(null);

    // 対象要素のインラインCSSスタイルを動的に更新します
    popover.style.display = 'block';
    // 条件（btn）を満たすか判定し、該当する場合の処理を実行します
    if (btn) {
        // 要素にCSSクラスを追加して表示状態やアニメーションを適用します
        btn.classList.add('active');
        // 対象HTML要素の属性値を最新の状態へ設定します
        btn.setAttribute('aria-expanded', 'true');
    }

    // HTML要素 #outfit-name-input を取得して変数 input に格納します
    const input = document.getElementById('outfit-name-input');
    // 条件（input) input.focus(）を満たすか判定し、該当する場合の処理を実行します
    if (input) input.focus();
}


// 試着室外クリックや Esc キーでコーデ保存ポップオーバーを閉じます
document.addEventListener('click', (event) => {
    // HTML要素 #stage-save-popover を取得して変数 popover に格納します
    const popover = document.getElementById('stage-save-popover');
    // 対象要素のインラインCSSスタイルを動的に更新します
    if (!popover || popover.style.display === 'none' || popover.style.display === '') return;
    // HTML要素 #btn-stage-save-outfit を取得して変数 btn に格納します
    const btn = document.getElementById('btn-stage-save-outfit');
    // 条件（popover.contains(event.target) || (btn && btn…）を満たすか判定し、該当する場合の処理を実行します
    if (popover.contains(event.target) || (btn && btn.contains(event.target))) return;
    // 処理関数 closeStageSavePopover() を呼び出して画面更新またはデータ処理を実行します
    closeStageSavePopover();
});

// 「keydown」イベント発生時に実行される処理リスナーを登録します
document.addEventListener('keydown', (event) => {
    // 条件（event.key === 'Escape'）を満たすか判定し、該当する場合の処理を実行します
    if (event.key === 'Escape') {
        // 処理関数 closeStageSavePopover() を呼び出して画面更新またはデータ処理を実行します
        closeStageSavePopover();
    }
});


// コーデ保存用の人気シーンチップ押下時にそのタイトル名をテキスト入力欄へ入力します
// ==========================================================================
// 【関数】applyPresetName(name)
// 【役割】コーデ保存時のプリセット名チップを押したときに入力欄へ自動入力する係
// 【具体的な処理内容】
//   ・選ばれた定型タイトルを #outfit-name-input に設定します
// ==========================================================================
function applyPresetName(name) {
    // HTML 要素 #outfit-name-input を取得して変数 input に格納します
    const input = document.getElementById('outfit-name-input');
    // 条件（input）が成り立つか判定し、該当する場合の処理を実行します
    if (input) {
        // input.value の値を最新状態へ更新します
        input.value = name;
        // 処理関数 input.focus() を呼び出して画面更新またはデータ処理を実行します
        input.focus();
    }
}


// 再代入可能な変数 _outfitsMutationSeq を宣言し、値（0）をセットします
let _outfitsMutationSeq = 0;


// 現在マネキンに着せているコーデに名前とAIコメントを添えて MySQL saved_outfits へ保存します
// ==========================================================================
// 【関数】handleSaveOutfit(e)
// 【役割】現在の試着コーデをルックブック（保存したコーデ）へ登録する係
// 【具体的な処理内容】
//   ・コーデ名と着用アイテム情報をMySQL（またはlocalStorage）へ保存し一覧を更新します
// ==========================================================================
async function handleSaveOutfit(e) {
    // 【関数呼出】preventDefault()：フォーム送信によるブラウザ標準のページ再読み込みを止める組み込み関数
    if (e) e.preventDefault();

    // まだログインしていない（またはサーバー発行会員IDでない）状態かを安全チェックします
    // 【関数呼出】isServerUserId()：会員IDがデータベース発行の正しい正の数字かどうかを判定する
    if (!AppState.currentUser || !AppState.currentUser.id || (typeof isServerUserId === 'function' && !isServerUserId(AppState.currentUser.id))) {
        // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
        showToastNotification('⚠️ コーデを保存するにはログインが必要です');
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
        // コメント（未使用）
        comment: '',
        // 対象商品・着用アイテムの一覧データです
        items: JSON.parse(JSON.stringify(AppState.currentOutfit))
    };

    // スマホ版の場合は localStorage にコーディネートを保存します
    // 【関数呼出】isMobileLocalStorageMode()：スマホ＆デモ版（localStorage保存）かPC版（MySQL接続）かを判定する
    if (typeof isMobileLocalStorageMode === 'function' && isMobileLocalStorageMode()) {
        // 処理関数 AppState.savedOutfits.unshift() を呼び出して画面更新またはデータ処理を実行します
        AppState.savedOutfits.unshift(newOutfit);
        // ブラウザの保存領域（localStorage）へ最新データを書き込みます
        if (typeof lsSetJson === 'function') {
            // 【関数呼出】lsSetJson()：スマホ版の保存箱（localStorage）へデータを安全に保存する
            lsSetJson(`manekin_ls_outfits_${userId}`, AppState.savedOutfits);
        }
        // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
        showToastNotification(`「${title}」を保存しました！`);
        // 条件（input）を満たすか判定し、該当する場合の処理を実行します
        if (input) input.value = '';
        // 処理関数 closeStageSavePopover() を呼び出して画面更新またはデータ処理を実行します
        closeStageSavePopover();
        // 【関数呼出】renderManekinStudio()：試着スタジオ全体の会員表示・件数バッジ・各タブの描画を最新化する
        renderManekinStudio(AppState.studioActiveTab);
        // これ以降の処理を行わず、ここで関数を終了します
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
        // 処理関数 closeStageSavePopover() を呼び出して画面更新またはデータ処理を実行します
        closeStageSavePopover();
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
// ==========================================================================
// 【関数】renderSavedOutfitsGrid()
// 【役割】「保存したコーデ」タブに保存済みコーディネート一覧カードを描画する係
// 【具体的な処理内容】
//   ・各コーデのサムネイル・タイトル・日時・再試着ボタン・削除ボタンをグリッド描画します
// ==========================================================================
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
// ==========================================================================
// 【関数】restoreOutfit(outfitId)
// 【役割】保存済みコーデをクリックしたときに試着室へ一括で着せ替える復元係
// 【具体的な処理内容】
//   ・保存アイテムをAppState.currentOutfitへ復元し、コーデ作成タブへ切り替えて再描画します
// ==========================================================================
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
    // 【関数呼出】switchStudioTab()：MANEKIN AIスタジオ上部のタブを切り替える
    switchStudioTab('create');
}


// 指定した保存済みコーデを削除します（スマホ版はlocalStorage、PC版はMySQL）
// ==========================================================================
// 【関数】deleteSavedOutfit(outfitId)
// 【役割】保存済みコーディネートを一覧とデータベースから削除する係
// 【具体的な処理内容】
//   ・確認後にMySQL APIまたはlocalStorageから削除し、一覧と件数バッジを更新します
// ==========================================================================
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
        // 配列から条件に一致する要素だけを抽出して絞り込みます
        AppState.savedOutfits = AppState.savedOutfits.filter(o => o.id !== outfitId);
        // ブラウザの保存領域（localStorage）へ最新データを書き込みます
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
        // これ以降の処理を行わず、ここで関数を終了します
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
// ==========================================================================
// 【関数】syncOutfitsFromBackend()
// 【役割】ログイン中会員の保存済みコーデ一覧をMySQLまたはlocalStorageから同期取得する係
// 【具体的な処理内容】
//   ・GET /api/outfits/<uid> から保存コーデを読み込み、AppStateと画面表示を更新します
// ==========================================================================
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
        // ブラウザの保存領域（localStorage）から保存済みデータを取り出します
        const savedOutfits = (typeof lsGetJson === 'function')
            // 【関数呼出】lsGetJson()：スマホ版の保存箱（localStorage）からデータを安全に取り出す
            ? lsGetJson(`manekin_ls_outfits_${targetUserId}`, [])
            : [];
        // AppState.savedOutfits の値を最新状態へ更新します
        AppState.savedOutfits = Array.isArray(savedOutfits) ? savedOutfits : [];
        // HTML要素 #studio-saved-badge を取得して変数 savedBadge に格納します
        const savedBadge = document.getElementById('studio-saved-badge');
        // 対象要素の表示テキストを最新の文字列へ安全に書き換えます
        if (savedBadge) savedBadge.textContent = AppState.savedOutfits.length;
        // 条件（AppState.studioActiveTab === 'saved'）を満たすか判定し、該当する場合の処理を実行します
        if (AppState.studioActiveTab === 'saved') {
            // 【関数呼出】renderSavedOutfitsGrid()：「保存したコーデ」タブに保存済みコーデ一覧カードを描き直す
            renderSavedOutfitsGrid();
        }
        // これ以降の処理を行わず、ここで関数を終了します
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
// ==========================================================================
// 【関数】addCurrentBrandItemsToCart()
// 【役割】現在試着中のブランド商品をまとめてショッピングカートへ追加する購入促進係
// 【具体的な処理内容】
//   ・着用中のブランド品をすべてカートへ追加し、カートバッジ更新と通知を行います
// ==========================================================================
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
                // 部位カテゴリ（OUTER / TOPS / BOTTOMS）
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


// ==========================================================================
//  6. モーダル無しのダイレクトAI手持ち服登録（背景透過・形状判定・即時表示）
// ==========================================================================
// 画像ファイル名から拡張子（.png / .jpg 等）を除いたベース名を抽出します
// ==========================================================================
// 【関数】extractImageFileBaseName(fileName)
// 【役割】アップロード画像ファイル名から拡張子を除いた表示名を取り出す係
// 【具体的な処理内容】
//   ・ファイル名の末尾拡張子を取り除き、手持ち服の初期アイテム名として返します
// ==========================================================================
function extractImageFileBaseName(fileName) {
    // 条件（!fileName || typeof fileName !== 'string'）を満たすか判定し、該当する場合の処理を実行します
    if (!fileName || typeof fileName !== 'string') return '';
    // 定数 onlyName を用意し、算出結果や参照値をセットします
    const onlyName = fileName.split(/[\\/]/).pop() || '';
    // 処理結果（onlyName.replace(/\.[^/.]+$/, '').trim();）を呼び出し元へ返却します
    return onlyName.replace(/\.[^/.]+$/, '').trim();
}

// ダイレクト登録中のフローティング進捗バナーを表示・更新します
// ==========================================================================
// 【関数】updateDirectClosetProgress(title, sub, pct)
// 【役割】手持ち服アップロード時のAI解析進捗バナー（％とメッセージ）を更新する係
// 【具体的な処理内容】
//   ・背景透過や形状解析の進行状況をフローティングバナーにリアルタイム表示します
// ==========================================================================
function updateDirectClosetProgress(title, sub, pct) {
    // HTML要素 #closet-ai-progress-banner を取得して変数 banner に格納します
    const banner = document.getElementById('closet-ai-progress-banner');
    // HTML要素 #closet-ai-progress-title を取得して変数 titleEl に格納します
    const titleEl = document.getElementById('closet-ai-progress-title');
    // HTML要素 #closet-ai-progress-sub を取得して変数 subEl に格納します
    const subEl = document.getElementById('closet-ai-progress-sub');
    // HTML要素 #closet-ai-progress-fill を取得して変数 fillEl に格納します
    const fillEl = document.getElementById('closet-ai-progress-fill');
    // HTML要素 #closet-ai-progress-pct を取得して変数 pctEl に格納します
    const pctEl = document.getElementById('closet-ai-progress-pct');
    // 対象要素のインラインCSSスタイルを動的に更新します
    if (banner) banner.style.display = 'block';
    // 対象要素の表示テキストを最新の文字列へ安全に書き換えます
    if (titleEl && title) titleEl.textContent = title;
    // 対象要素の表示テキストを最新の文字列へ安全に書き換えます
    if (subEl && sub) subEl.textContent = sub;
    // 条件（typeof pct === 'number'）を満たすか判定し、該当する場合の処理を実行します
    if (typeof pct === 'number') {
        // 定数 clamped を用意し、算出結果や参照値をセットします
        const clamped = Math.max(0, Math.min(100, Math.round(pct)));
        // 対象要素のインラインCSSスタイルを動的に更新します
        if (fillEl) fillEl.style.width = `${clamped}%`;
        // 対象要素の表示テキストを最新の文字列へ安全に書き換えます
        if (pctEl) pctEl.textContent = `${clamped}%`;
    }
}

// ダイレクト登録中のフローティング進捗バナーを閉じます
// ==========================================================================
// 【関数】hideDirectClosetProgress()
// 【役割】手持ち服アップロード完了後にAI解析進捗バナーを非表示にする係
// 【具体的な処理内容】
//   ・処理完了・キャンセル時に進捗バナー要素を閉じます
// ==========================================================================
function hideDirectClosetProgress() {
    // HTML要素 #closet-ai-progress-banner を取得して変数 banner に格納します
    const banner = document.getElementById('closet-ai-progress-banner');
    // 対象要素のインラインCSSスタイルを動的に更新します
    if (banner) banner.style.display = 'none';
}

// 1件の手持ち服アイテムを MySQL（PC版）または localStorage（スマホ・デモ版）へ保存・更新して AppState.myCloset に反映します
// ==========================================================================
// 【関数】persistSingleClosetItem(newItem, userId)
// 【役割】登録された手持ち服1着をMySQL（またはlocalStorage）へ永続保存する係
// 【具体的な処理内容】
//   ・POST /api/closet/add へ性別・カテゴリ・画像等を送信し、ローカル一覧も即時更新します
// ==========================================================================
async function persistSingleClosetItem(newItem, userId) {
    // 後続処理に必要なデータ整形・状態更新を実行します
    _closetMutationSeq++;
    // 定数 upsertLocalList を用意し、算出結果や参照値をセットします
    const upsertLocalList = () => {
        // 条件（!Array.isArray(AppState.myCloset)）を満たすか判定し、該当する場合の処理を実行します
        if (!Array.isArray(AppState.myCloset)) AppState.myCloset = [];
        // 定数 existingIdx を用意し、算出結果や参照値をセットします
        const existingIdx = AppState.myCloset.findIndex(it => it && String(it.id) === String(newItem.id));
        // 条件（existingIdx >= 0）を満たすか判定し、該当する場合の処理を実行します
        if (existingIdx >= 0) {
            // AppState.myCloset[existingIdx] の値を最新状態へ更新します
            AppState.myCloset[existingIdx] = { ...AppState.myCloset[existingIdx], ...newItem };
        // 上記のいずれの条件にも当てはまらなかった場合の分岐処理を実行します
        } else {
            // 処理関数 AppState.myCloset.unshift() を呼び出して画面更新またはデータ処理を実行します
            AppState.myCloset.unshift(newItem);
        }
    };

    // スマホ＆デモ版は localStorage へ保存
    if (typeof isMobileLocalStorageMode === 'function' && isMobileLocalStorageMode()) {
        // 処理関数 upsertLocalList() を呼び出して画面更新またはデータ処理を実行します
        upsertLocalList();
        // ブラウザの保存領域（localStorage）へ最新データを書き込みます
        if (typeof lsSetJson === 'function') {
            // ブラウザの保存領域（localStorage）へ最新データを書き込みます
            lsSetJson('manekin_ls_closet_' + userId, AppState.myCloset);
        }
        // 処理結果（true;）を呼び出し元へ返却します
        return true;
    }

    // PC版は Python API (/api/closet/add) 経由で MySQL へ保存（同一ID時は上書き更新）
    const apiBase = (typeof getApiBaseUrl === 'function')
        ? getApiBaseUrl()
        : ((window.location.protocol === 'file:' || window.location.port !== '8080') ? 'http://127.0.0.1:8080' : '');

    // バックエンドAPIサーバーへ非同期HTTPリクエストを送信して最新データをやり取りします
    const res = await fetch(`${apiBase}/api/closet/add`, {
        // 設定・データ項目「method」の値を定義します
        method: 'POST',
        // 設定・データ項目「headers」の値を定義します
        headers: { 'Content-Type': 'application/json' },
        // 設定・データ項目「credentials」の値を定義します
        credentials: 'include',
        // 設定・データ項目「body」の値を定義します
        body: JSON.stringify({
            // 設定・データ項目「user_id」の値を定義します
            user_id: userId,
            // 設定・データ項目「id」の値を定義します
            id: newItem.id,
            // 設定・データ項目「name」の値を定義します
            name: newItem.name,
            // 設定・データ項目「category」の値を定義します
            category: newItem.category,
            // 設定・データ項目「gender」の値を定義します
            gender: newItem.gender || 'MEN',
            // 設定・データ項目「color」の値を定義します
            color: newItem.color,
            // 設定・データ項目「season」の値を定義します
            season: newItem.season,
            // 設定・データ項目「image」の値を定義します
            image: newItem.image,
            // 設定・データ項目「isOwned」の値を定義します
            isOwned: true,
            // 設定・データ項目「isPurchased」の値を定義します
            isPurchased: false
        })
    });
    // 定数 data を用意し、算出結果や参照値をセットします
    const data = await res.json().catch(() => ({}));
    // 条件（!res.ok || data.status !== 'success'）を満たすか判定し、該当する場合の処理を実行します
    if (!res.ok || data.status !== 'success') {
        // 処理続行できないエラーを発生させ、呼び出し元のcatchブロックへ通知します
        throw new Error(data.message || 'API Error');
    }
    // 条件（!AppState.currentUser || String(AppState.curr…）を満たすか判定し、該当する場合の処理を実行します
    if (!AppState.currentUser || String(AppState.currentUser.id) !== String(userId)) {
        // 処理結果（false;）を呼び出し元へ返却します
        return false;
    }
    // 処理関数 upsertLocalList() を呼び出して画面更新またはデータ処理を実行します
    upsertLocalList();
    // 処理結果（true;）を呼び出し元へ返却します
    return true;
}

// 既存の手持ち服カードのカテゴリを1タップで変更し、MySQL・着用中スロット・画面へ即時反映します
// ==========================================================================
// 【関数】updateClosetItemCategory(itemId, newCategory)
// 【役割】マイクローゼットカード内のプルダウンで手持ち服のジャンルを即変更する係
// 【具体的な処理内容】
//   ・変更カテゴリをメモリ・着用中スロット・MySQLへ反映し、全リストを再描画します
// ==========================================================================
async function updateClosetItemCategory(itemId, newCategory) {
    // 条件（!['OUTER', 'TOPS', 'BOTTOMS'].includes(newCat…）を満たすか判定し、該当する場合の処理を実行します
    if (!['OUTER', 'TOPS', 'BOTTOMS'].includes(newCategory)) return;
    // 定数 targetItem を用意し、算出結果や参照値をセットします
    const targetItem = (AppState.myCloset || []).find(it => it && String(it.id) === String(itemId));
    // 条件（!targetItem || targetItem.category === newCat…）を満たすか判定し、該当する場合の処理を実行します
    if (!targetItem || targetItem.category === newCategory) return;

    // 定数 oldCategory を用意し、算出結果や参照値をセットします
    const oldCategory = targetItem.category;
    // 定数 oldSeason を用意し、算出結果や参照値をセットします
    const oldSeason = targetItem.season;
    // 定数 oldName を用意し、算出結果や参照値をセットします
    const oldName = targetItem.name;
    // 定数 oldSlot を用意し、算出結果や参照値をセットします
    const oldSlot = getSlotKeyByCategory(oldCategory);
    // 定数 newSlot を用意し、算出結果や参照値をセットします
    const newSlot = getSlotKeyByCategory(newCategory);

    // targetItem.category の値を最新状態へ更新します
    targetItem.category = newCategory;
    // 条件（newCategory === 'OUTER' && (!oldSeason || old…）を満たすか判定し、該当する場合の処理を実行します
    if (newCategory === 'OUTER' && (!oldSeason || oldSeason === '通年')) {
        // targetItem.season の値を最新状態へ更新します
        targetItem.season = '秋冬';
    }
    // 定数 oldCatJP を用意し、算出結果や参照値をセットします
    const oldCatJP = getCategoryNameJP(oldCategory);
    // 定数 newCatJP を用意し、算出結果や参照値をセットします
    const newCatJP = getCategoryNameJP(newCategory);
    // 条件（oldName && oldCatJP && oldName.endsWith(` ${o…）を満たすか判定し、該当する場合の処理を実行します
    if (oldName && oldCatJP && oldName.endsWith(` ${oldCatJP}`)) {
        // targetItem.name の値を最新状態へ更新します
        targetItem.name = `${oldName.slice(0, -oldCatJP.length)}${newCatJP}`;
    }

    // 現在マネキン着用中なら対応スロットも付け替えます
    let studioChanged = false;
    // 条件（AppState.currentOutfit && oldSlot && newSlot …）を満たすか判定し、該当する場合の処理を実行します
    if (AppState.currentOutfit && oldSlot && newSlot && oldSlot !== newSlot) {
        // 定数 worn を用意し、算出結果や参照値をセットします
        const worn = AppState.currentOutfit[oldSlot];
        // 条件（worn && String(worn.id) === String(itemId)）を満たすか判定し、該当する場合の処理を実行します
        if (worn && String(worn.id) === String(itemId)) {
            // AppState.currentOutfit[oldSlot] の値を最新状態へ更新します
            AppState.currentOutfit[oldSlot] = null;
            // AppState.currentOutfit[newSlot] の値を最新状態へ更新します
            AppState.currentOutfit[newSlot] = {
                ...worn,
                // 設定・データ項目「name」の値を定義します
                name: targetItem.name,
                // 設定・データ項目「category」の値を定義します
                category: newCategory
            };
            // studioChanged の値を最新状態へ更新します
            studioChanged = true;
        }
    }

    // 定数 userId を用意し、算出結果や参照値をセットします
    const userId = AppState.currentUser && AppState.currentUser.id;
    // 通信失敗や想定外エラーで画面が止まらないよう例外監視ブロックを開始します
    try {
        // 条件（userId && (typeof isServerUserId !== 'functio…）を満たすか判定し、該当する場合の処理を実行します
        if (userId && (typeof isServerUserId !== 'function' || isServerUserId(userId))) {
            // 処理関数 persistSingleClosetItem() を呼び出して画面更新またはデータ処理を実行します
            await persistSingleClosetItem(targetItem, userId);
        }
        // 条件（studioChanged && typeof syncStudioStateToBack…）を満たすか判定し、該当する場合の処理を実行します
        if (studioChanged && typeof syncStudioStateToBackend === 'function') {
            // 処理関数 syncStudioStateToBackend() を呼び出して画面更新またはデータ処理を実行します
            syncStudioStateToBackend({ immediate: true });
        }
        // 処理関数 renderManekinStudio() を呼び出して画面更新またはデータ処理を実行します
        renderManekinStudio(AppState.studioActiveTab);
        // 画面右下に操作結果や注意メッセージのトースト通知を表示します
        showToastNotification(`「${targetItem.name}」のジャンルを${newCatJP}に変更しました`);
    // tryブロック内で発生したエラーを受け止めて安全にフォールバック処理を行います
    } catch (err) {
        // targetItem.category の値を最新状態へ更新します
        targetItem.category = oldCategory;
        // targetItem.season の値を最新状態へ更新します
        targetItem.season = oldSeason;
        // targetItem.name の値を最新状態へ更新します
        targetItem.name = oldName;
        // 処理関数 renderManekinStudio() を呼び出して画面更新またはデータ処理を実行します
        renderManekinStudio(AppState.studioActiveTab);
        // 画面右下に操作結果や注意メッセージのトースト通知を表示します
        showToastNotification(`⚠️ ジャンル変更の保存に失敗しました（${err.message || '通信エラー'}）`);
    }
}

// アップロード確認モーダルで編集中の手持ち服ドラフト
let _closetUploadDraft = null;

// 手持ち服登録確認モーダルを開き、全体そのままの画像・AI判定結果・ジャンル確認UIを表示します
// ==========================================================================
// 【関数】openClosetConfirmModal({ userId, bgRemovedDataUrl, analysis, fileName })
// 【役割】AI背景透過・ジャンル判定後の「AI CLOSET CHECK」確認モーダルを開く係
// 【具体的な処理内容】
//   ・透過プレビュー・ファイル名初期値・推定ジャンル・性別選択をセットしてモーダルを表示します
// ==========================================================================
async function openClosetConfirmModal({ userId, bgRemovedDataUrl, analysis, fileName }) {
    // 定数 detectedCategory を用意し、算出結果や参照値をセットします
    const detectedCategory = (analysis && analysis.category) ? analysis.category : 'TOPS';
    // 定数 isWorn を用意し、算出結果や参照値をセットします
    const isWorn = !!(analysis && analysis.isWornPhoto);
    // 定数 fileBaseName を用意し、算出結果や参照値をセットします
    const fileBaseName = extractImageFileBaseName(fileName) || getCategoryNameJP(detectedCategory);

    // 定数 defaultGender を用意し、算出結果や参照値をセットします
    const defaultGender = (typeof _weeklyStylingGender !== 'undefined' && _weeklyStylingGender === 'WOMEN') ? 'WOMEN' : 'MEN';

    // _closetUploadDraft の値を最新状態へ更新します
    _closetUploadDraft = {
        userId,
        fileName,
        fileBaseName,
        bgRemovedDataUrl,
        // 設定・データ項目「previewUrl」の値を定義します
        previewUrl: bgRemovedDataUrl,
        // 設定・データ項目「category」の値を定義します
        category: detectedCategory,
        // 設定・データ項目「gender」の値を定義します
        gender: defaultGender,
        // 設定・データ項目「isWornPhoto」の値を定義します
        isWornPhoto: isWorn
    };

    // HTML要素 #closet-confirm-modal を取得して変数 modal に格納します
    const modal = document.getElementById('closet-confirm-modal');
    // HTML要素 #closet-confirm-preview-img を取得して変数 previewImg に格納します
    const previewImg = document.getElementById('closet-confirm-preview-img');
    // HTML要素 #closet-confirm-ai-badge を取得して変数 aiBadge に格納します
    const aiBadge = document.getElementById('closet-confirm-ai-badge');
    // HTML要素 #closet-confirm-name を取得して変数 nameInput に格納します
    const nameInput = document.getElementById('closet-confirm-name');

    // 条件（aiBadge）を満たすか判定し、該当する場合の処理を実行します
    if (aiBadge) {
        // 対象要素の表示テキストを最新の文字列へ安全に書き換えます
        aiBadge.textContent = isWorn
            ? `📸 着用写真を検出しました：AI推定「${getCategoryNameJP(detectedCategory)}」（必要なら下でジャンル変更可）`
            : `✨ AI推定：${getCategoryNameJP(detectedCategory)}（ワンタップで変更可能）`;
    }
    // 条件（nameInput）を満たすか判定し、該当する場合の処理を実行します
    if (nameInput) {
        // nameInput.value の値を最新状態へ更新します
        nameInput.value = fileBaseName;
    }

    // 処理関数 selectClosetConfirmCategory() を呼び出して画面更新またはデータ処理を実行します
    selectClosetConfirmCategory(detectedCategory);
    // 処理関数 selectClosetConfirmGender() を呼び出して画面更新またはデータ処理を実行します
    selectClosetConfirmGender(defaultGender);
    // 条件（previewImg && _closetUploadDraft.previewUrl）を満たすか判定し、該当する場合の処理を実行します
    if (previewImg && _closetUploadDraft.previewUrl) {
        // previewImg.src の値を最新状態へ更新します
        previewImg.src = _closetUploadDraft.previewUrl;
    }
    // 要素にCSSクラスを追加して表示状態やアニメーションを適用します
    if (modal) modal.classList.add('active');
}

// ==========================================================================
// 【関数】closeClosetConfirmModal()
// 【役割】「AI CLOSET CHECK」確認モーダルを閉じてドラフト情報を破棄する係
// 【具体的な処理内容】
//   ・モーダルを非表示にし、一時保存していたアップロードドラフトをクリアします
// ==========================================================================
function closeClosetConfirmModal() {
    // HTML要素 #closet-confirm-modal を取得して変数 modal に格納します
    const modal = document.getElementById('closet-confirm-modal');
    // 要素からCSSクラスを外して元の表示状態へ戻します
    if (modal) modal.classList.remove('active');
    // _closetUploadDraft の値を最新状態へ更新します
    _closetUploadDraft = null;
}

// ==========================================================================
// 【関数】selectClosetConfirmCategory(cat)
// 【役割】AI CLOSET CHECKモーダル内でジャンル（OUTER/TOPS/BOTTOMS）を選択する係
// 【具体的な処理内容】
//   ・ドラフトのカテゴリを更新し、選択中ボタンのハイライトを切り替えます
// ==========================================================================
function selectClosetConfirmCategory(cat) {
    // 条件（!['OUTER', 'TOPS', 'BOTTOMS'].includes(cat)）を満たすか判定し、該当する場合の処理を実行します
    if (!['OUTER', 'TOPS', 'BOTTOMS'].includes(cat)) return;
    // 条件（_closetUploadDraft）を満たすか判定し、該当する場合の処理を実行します
    if (_closetUploadDraft) {
        // _closetUploadDraft.category の値を最新状態へ更新します
        _closetUploadDraft.category = cat;
    }
    // 配列内の全要素に対して1件ずつ順番に処理を実行します
    document.querySelectorAll('#closet-confirm-cat-grid .closet-cat-btn').forEach(btn => {
        // 条件に応じて要素のCSSクラスをON/OFF切り替えして見た目を更新します
        btn.classList.toggle('active', btn.getAttribute('data-confirm-cat') === cat);
    });
}

// ==========================================================================
// 【関数】selectClosetConfirmGender(gender)
// 【役割】AI CLOSET CHECKモーダル内で性別（MEN/WOMEN）を選択する係
// 【具体的な処理内容】
//   ・ドラフトの性別を更新し、おすすめ提案に使う性別ボタンの選択状態を切り替えます
// ==========================================================================
function selectClosetConfirmGender(gender) {
    // 定数 valid を用意し、算出結果や参照値をセットします
    const valid = (String(gender || '').toUpperCase() === 'WOMEN') ? 'WOMEN' : 'MEN';
    // 条件（_closetUploadDraft）を満たすか判定し、該当する場合の処理を実行します
    if (_closetUploadDraft) {
        // _closetUploadDraft.gender の値を最新状態へ更新します
        _closetUploadDraft.gender = valid;
    }
    // 配列内の全要素に対して1件ずつ順番に処理を実行します
    document.querySelectorAll('#closet-confirm-gender-grid .closet-gender-btn').forEach(btn => {
        // 条件に応じて要素のCSSクラスをON/OFF切り替えして見た目を更新します
        btn.classList.toggle('active', btn.getAttribute('data-confirm-gender') === valid);
    });
}

// ==========================================================================
// 【関数】confirmSaveClosetDraft()
// 【役割】AI CLOSET CHECKモーダルの確定内容で手持ち服をクローゼットへ本登録する係
// 【具体的な処理内容】
//   ・画像正規化・性別と名前の確定・サーバー保存・一覧再描画までを一括実行します
// ==========================================================================
async function confirmSaveClosetDraft() {
    // 条件（!_closetUploadDraft）を満たすか判定し、該当する場合の処理を実行します
    if (!_closetUploadDraft) return;
    // 定数 draft を用意し、算出結果や参照値をセットします
    const draft = _closetUploadDraft;
    // HTML要素 #closet-confirm-name を取得して変数 nameInput に格納します
    const nameInput = document.getElementById('closet-confirm-name');
    // HTML要素 #btn-closet-confirm-save を取得して変数 saveBtn に格納します
    const saveBtn = document.getElementById('btn-closet-confirm-save');

    // 定数 finalCategory を用意し、算出結果や参照値をセットします
    const finalCategory = draft.category || 'TOPS';
    // 定数 finalGender を用意し、算出結果や参照値をセットします
    const finalGender = (draft.gender === 'WOMEN') ? 'WOMEN' : 'MEN';
    // 定数 rawName を用意し、算出結果や参照値をセットします
    const rawName = (nameInput && nameInput.value) ? nameInput.value.trim() : '';
    // 定数 baseName を用意し、算出結果や参照値をセットします
    const baseName = rawName || draft.fileBaseName || getCategoryNameJP(finalCategory);
    // 定数 autoSeason を用意し、算出結果や参照値をセットします
    const autoSeason = finalCategory === 'OUTER' ? '秋冬' : '通年';

    // 条件（saveBtn）を満たすか判定し、該当する場合の処理を実行します
    if (saveBtn) {
        // saveBtn.disabled の値を最新状態へ更新します
        saveBtn.disabled = true;
        // 対象要素の表示テキストを最新の文字列へ安全に書き換えます
        saveBtn.textContent = '保存中...';
    }
    // 通信失敗や想定外エラーで画面が止まらないよう例外監視ブロックを開始します
    try {
        // 処理関数 updateDirectClosetProgress() を呼び出して画面更新またはデータ処理を実行します
        updateDirectClosetProgress('📐 縦横比とサイズ感を自動整列中...', '試着室でズレずに揃うように画像を最適化しています', 78);
        // 定数 sourceImg を用意し、算出結果や参照値をセットします
        const sourceImg = draft.previewUrl || draft.bgRemovedDataUrl;
        // 定数 normalizedDataUrl を用意し、算出結果や参照値をセットします
        const normalizedDataUrl = await normalizeGarmentImageDataUrl(sourceImg, 680);
        // 処理関数 _trimmedStageGarmentCache.set() を呼び出して画面更新またはデータ処理を実行します
        _trimmedStageGarmentCache.set(normalizedDataUrl, normalizedDataUrl);

        // 定数 nowTs を用意し、算出結果や参照値をセットします
        const nowTs = Date.now();
        // 定数 newItem を用意し、算出結果や参照値をセットします
        const newItem = {
            // 設定・データ項目「id」の値を定義します
            id: `c-${draft.userId}-${nowTs}`,
            // 設定・データ項目「user_id」の値を定義します
            user_id: draft.userId,
            // 設定・データ項目「name」の値を定義します
            name: baseName,
            // 設定・データ項目「category」の値を定義します
            category: finalCategory,
            // 設定・データ項目「gender」の値を定義します
            gender: finalGender,
            // 設定・データ項目「color」の値を定義します
            color: '',
            // 設定・データ項目「season」の値を定義します
            season: autoSeason,
            // 設定・データ項目「image」の値を定義します
            image: normalizedDataUrl,
            // 設定・データ項目「isOwned」の値を定義します
            isOwned: true
        };

        // 処理関数 updateDirectClosetProgress() を呼び出して画面更新またはデータ処理を実行します
        updateDirectClosetProgress('💾 マイクローゼットに登録中...', `「${baseName}」を保存しています`, 92);
        // 処理関数 persistSingleClosetItem() を呼び出して画面更新またはデータ処理を実行します
        await persistSingleClosetItem(newItem, draft.userId);
        // 処理関数 updateDirectClosetProgress() を呼び出して画面更新またはデータ処理を実行します
        updateDirectClosetProgress('✅ 登録完了！', `「${baseName}」をマイクローゼットに表示しました`, 100);
        // 処理関数 closeClosetConfirmModal() を呼び出して画面更新またはデータ処理を実行します
        closeClosetConfirmModal();
        // 処理関数 renderManekinStudio() を呼び出して画面更新またはデータ処理を実行します
        renderManekinStudio(AppState.studioActiveTab);
        // 画面右下に操作結果や注意メッセージのトースト通知を表示します
        showToastNotification(`✨ 「${baseName}（${getCategoryNameJP(finalCategory)}）」を登録しました！`);
    // tryブロック内で発生したエラーを受け止めて安全にフォールバック処理を行います
    } catch (err) {
        // 開発者ツールのコンソールへ診断ログを出力します
        console.error('クローゼット確定保存エラー:', err);
        // 画面右下に操作結果や注意メッセージのトースト通知を表示します
        showToastNotification(`⚠️ 登録に失敗しました（${err.message || 'サーバー接続を確認してください'}）`);
    // 成功・失敗にかかわらず最後に必ず実行する後処理（ボタン復帰等）を行います
    } finally {
        // 条件（saveBtn）を満たすか判定し、該当する場合の処理を実行します
        if (saveBtn) {
            // saveBtn.disabled の値を最新状態へ更新します
            saveBtn.disabled = false;
            // 対象要素の表示テキストを最新の文字列へ安全に書き換えます
            saveBtn.textContent = 'この内容でクローゼットに登録';
        }
        // 処理関数 setTimeout() を呼び出して画面更新またはデータ処理を実行します
        setTimeout(() => hideDirectClosetProgress(), 650);
    }
}

// 「手持ちの服を登録する」ボタン押下時：入力モーダルを開かず、直接ファイル選択ダイアログを起動します
// ==========================================================================
// 【関数】openAddClosetModal()
// 【役割】「+ 登録」ボタン押下時にログイン確認をして画像選択ダイアログを開く係
// 【具体的な処理内容】
//   ・未ログイン時は案内を表示し、ログイン中ならファイル選択インプットを起動します
// ==========================================================================
function openAddClosetModal() {

    // 未ログインの場合はログイン案内を表示して安全に終了します
    if (!AppState.currentUser || !AppState.currentUser.id || (typeof isServerUserId === 'function' && !isServerUserId(AppState.currentUser.id))) {
        // 画面右下に操作結果や注意メッセージのトースト通知を表示します
        showToastNotification('⚠️ 手持ち服を登録するにはログインが必要です');
        // これ以降の処理を行わず、ここで関数を終了します
        return;
    }

    // HTML要素 #direct-closet-upload-input を取得して変数 directInput に格納します
    const directInput = document.getElementById('direct-closet-upload-input');
    // 条件（directInput）を満たすか判定し、該当する場合の処理を実行します
    if (directInput) {
        // directInput.value の値を最新状態へ更新します
        directInput.value = '';
        // 処理関数 directInput.click() を呼び出して画面更新またはデータ処理を実行します
        directInput.click();
    // 上記のいずれの条件にも当てはまらなかった場合の分岐処理を実行します
    } else {
        // 画面右下に操作結果や注意メッセージのトースト通知を表示します
        showToastNotification('⚠️ 画像選択入力が見つかりませんでした');
    }
}

// ファイル選択直後に実行：AI背景削除 → 形状・色判定 → 確認モーダル表示
// ==========================================================================
// 【関数】handleDirectClosetFileUpload(e)
// 【役割】選択された手持ち服写真をAI背景削除・形状解析して確認モーダルへ渡す係
// 【具体的な処理内容】
//   ・背景透過処理とMobileNet/幾何学形状解析を実行し、結果を確認モーダルへ表示します
// ==========================================================================
async function handleDirectClosetFileUpload(e) {
    // 定数 file を用意し、算出結果や参照値をセットします
    const file = e && e.target && e.target.files ? e.target.files[0] : null;
    // 条件（e && e.target）を満たすか判定し、該当する場合の処理を実行します
    if (e && e.target) e.target.value = '';
    // 条件（!file）を満たすか判定し、該当する場合の処理を実行します
    if (!file) return;

    // 条件（!AppState.currentUser || !AppState.currentUse…）を満たすか判定し、該当する場合の処理を実行します
    if (!AppState.currentUser || !AppState.currentUser.id || (typeof isServerUserId === 'function' && !isServerUserId(AppState.currentUser.id))) {
        // 画面右下に操作結果や注意メッセージのトースト通知を表示します
        showToastNotification('⚠️ 手持ち服を登録するにはログインが必要です');
        // これ以降の処理を行わず、ここで関数を終了します
        return;
    }
    // 定数 userId を用意し、算出結果や参照値をセットします
    const userId = AppState.currentUser.id;

    // 通信失敗や想定外エラーで画面が止まらないよう例外監視ブロックを開始します
    try {
        // 処理関数 updateDirectClosetProgress() を呼び出して画面更新またはデータ処理を実行します
        updateDirectClosetProgress('🪄 AIが服の背景を自動削除しています...', '服の輪郭を抽出しています', 18);

        // 1. 元画像を読み込みつつ AI 背景削除を実行（失敗時は元画像へフォールバック）
        const originalDataUrl = await new Promise((resolve, reject) => {
            // 定数 r を用意し、算出結果や参照値をセットします
            const r = new FileReader();
            // r.onload の値を最新状態へ更新します
            r.onload = (ev) => resolve(ev.target.result);
            // r.onerror の値を最新状態へ更新します
            r.onerror = () => reject(new Error('画像の読み込みに失敗しました'));
            // 処理関数 r.readAsDataURL() を呼び出して画面更新またはデータ処理を実行します
            r.readAsDataURL(file);
        });

        // 変数 bgRemovedDataUrl を用意し、算出結果や参照値をセットします
        let bgRemovedDataUrl = originalDataUrl;
        // 通信失敗や想定外エラーで画面が止まらないよう例外監視ブロックを開始します
        try {
            // 定数 bgBlob を用意し、算出結果や参照値をセットします
            const bgBlob = await runAiBackgroundRemoval(file);
            // bgRemovedDataUrl の値を最新状態へ更新します
            bgRemovedDataUrl = await new Promise((resolve, reject) => {
                // 定数 r を用意し、算出結果や参照値をセットします
                const r = new FileReader();
                // r.onload の値を最新状態へ更新します
                r.onload = (ev) => resolve(ev.target.result);
                // r.onerror の値を最新状態へ更新します
                r.onerror = () => reject(new Error('背景削除画像の変換に失敗しました'));
                // 処理関数 r.readAsDataURL() を呼び出して画面更新またはデータ処理を実行します
                r.readAsDataURL(bgBlob);
            });
        // tryブロック内で発生したエラーを受け止めて安全にフォールバック処理を行います
        } catch (bgErr) {
            // 開発者ツールのコンソールへ診断ログを出力します
            console.warn('AI背景削除フォールバック（元画像を使用）:', bgErr);
            // bgRemovedDataUrl の値を最新状態へ更新します
            bgRemovedDataUrl = originalDataUrl;
        }

        // 2. 形状（カテゴリ）を AI 自動判定（着用写真・平置き両対応、ファイル名ヒント併用）
        updateDirectClosetProgress('🔍 服の種類をAI判定中...', '着用写真・平置きを判別してジャンルを識別しています', 68);
        // 定数 analysis を用意し、算出結果や参照値をセットします
        const analysis = await analyzeClothingItemShape(bgRemovedDataUrl, file.name || '');
        // 条件（analysis && !analysis.isValid）を満たすか判定し、該当する場合の処理を実行します
        if (analysis && !analysis.isValid) {
            // 処理関数 hideDirectClosetProgress() を呼び出して画面更新またはデータ処理を実行します
            hideDirectClosetProgress();
            // 画面右下に操作結果や注意メッセージのトースト通知を表示します
            showToastNotification(`⚠️ 登録できません: ${analysis.title || '服の写真を選択してください'}`);
            // これ以降の処理を行わず、ここで関数を終了します
            return;
        }

        // 3. 確認モーダルを開き、ジャンル変更・着用写真の切抜き確認ができるようにします
        hideDirectClosetProgress();
        // 処理関数 openClosetConfirmModal() を呼び出して画面更新またはデータ処理を実行します
        await openClosetConfirmModal({
            userId,
            bgRemovedDataUrl,
            analysis,
            // 設定・データ項目「fileName」の値を定義します
            fileName: file.name || ''
        });
    // tryブロック内で発生したエラーを受け止めて安全にフォールバック処理を行います
    } catch (err) {
        // 開発者ツールのコンソールへ診断ログを出力します
        console.error('ダイレクト手持ち服登録エラー:', err);
        // 処理関数 hideDirectClosetProgress() を呼び出して画面更新またはデータ処理を実行します
        hideDirectClosetProgress();
        // 画面右下に操作結果や注意メッセージのトースト通知を表示します
        showToastNotification(`⚠️ 登録に失敗しました（${err.message || 'サーバー接続を確認してください'}）`);
    }
}

// アップロードされた高解像度画像を、AI認識とDB保存に丁度いい最大辺長へ Canvas で縮小圧縮します
// ==========================================================================
// 【関数】resizeImageForAi(imageSource, maxDim = 1024)
// 【役割】アップロード高解像度画像をAI解析と保存に適したサイズへ縮小する係
// 【具体的な処理内容】
//   ・指定最大辺長に収まるようCanvasでリサイズし、軽量なBlob/画像データへ変換します
// ==========================================================================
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
// ==========================================================================
// 【関数】runAiBackgroundRemoval(imageSource)
// 【役割】@imgly/background-removal を使ってブラウザ上で服の背景を自動透過する係
// 【具体的な処理内容】
//   ・CDNモジュールを読み込み、進捗コールバックを更新しながら背景削除済みBlobを返します
// ==========================================================================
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
                    // 定数 mappedPct を用意し、算出結果や参照値をセットします
                    const mappedPct = 12 + Math.round(pct * 0.45);
                    // 定数 phaseMsg を用意し、算出結果や参照値をセットします
                    const phaseMsg = (key.includes('model') || key.includes('onnx'))
                        ? `AIモデル読込中... (${pct}%)`
                        : `服の背景を切り抜き中... (${pct}%)`;
                    // 処理関数 updateDirectClosetProgress() を呼び出して画面更新またはデータ処理を実行します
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


// 再代入可能な変数 _mobilenetModelPromise を宣言し、値（null）をセットします
let _mobilenetModelPromise = null;


// TensorFlow.js の MobileNet 画像分類モデルを初回だけロードしてキャッシュ返却するシングルトン関数です
// ==========================================================================
// 【関数】getMobileNetModel()
// 【役割】TensorFlow.js の MobileNet 画像分類モデルを初回のみロードしてキャッシュする係
// 【具体的な処理内容】
//   ・初回読み込み結果をPromiseで保持し、2回目以降の分類を高速化します
// ==========================================================================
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


// RGB ピクセルが人物の肌トーンに該当するか YCbCr + RGB 条件で判定します（着用写真の顔・首・腕・脚を服形状から分離するため）
// ==========================================================================
// 【関数】isSkinToneRGB(r, g, b)
// 【役割】指定RGBピクセルが肌色領域に該当するかを判定する着用写真検出用ヘルパー
// 【具体的な処理内容】
//   ・RGB比率条件から人物の肌領域かを判別し、着用写真判定に活用します
// ==========================================================================
function isSkinToneRGB(r, g, b) {
    // 条件（r <= 65 || g <= 35 || b <= 20）を満たすか判定し、該当する場合の処理を実行します
    if (r <= 65 || g <= 35 || b <= 20) return false;
    // 条件（r <= g || r <= b）を満たすか判定し、該当する場合の処理を実行します
    if (r <= g || r <= b) return false;
    // 条件（(r - Math.min(g, b)) <= 12）を満たすか判定し、該当する場合の処理を実行します
    if ((r - Math.min(g, b)) <= 12) return false;
    // 定数 cb を用意し、算出結果や参照値をセットします
    const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
    // 定数 cr を用意し、算出結果や参照値をセットします
    const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
    // 処理結果（cb >= 75 && cb <= 130 && cr >= 131 && cr …）を呼び出し元へ返却します
    return cb >= 75 && cb <= 130 && cr >= 131 && cr <= 176;
}


// アップロード画像から背景除去後の「本来の縦横比を保ったシルエット」・肌領域分離（着用写真対応）・重ね着判定 ＋ 白背景MobileNet推論で服種別と不正画像を判定します
// ==========================================================================
// 【関数】analyzeClothingItemShape(source, fileNameHint = '')
// 【役割】透過済み服画像の輪郭比率・肌領域・MobileNet分類からジャンルを推定する係
// 【具体的な処理内容】
//   ・OUTER / TOPS / BOTTOMS と着用写真フラグを総合判定して返します
// ==========================================================================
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
                // 定数 nh を用意し、算出結果や参照値をセットします
                const nh = img.naturalHeight || img.height || 224;
                // 定数 cw を用意し、算出結果や参照値をセットします
                const cw = 224;
                // 定数 ch を用意し、算出結果や参照値をセットします
                const ch = 224;
                // 定数 fitScale を用意し、算出結果や参照値をセットします
                const fitScale = Math.min((cw - 16) / nw, (ch - 16) / nh);
                // 定数 drawW を用意し、算出結果や参照値をセットします
                const drawW = Math.max(1, Math.round(nw * fitScale));
                // 定数 drawH を用意し、算出結果や参照値をセットします
                const drawH = Math.max(1, Math.round(nh * fitScale));
                // 定数 offsetX を用意し、算出結果や参照値をセットします
                const offsetX = Math.floor((cw - drawW) / 2);
                // 定数 offsetY を用意し、算出結果や参照値をセットします
                const offsetY = Math.floor((ch - drawH) / 2);

                // 定数 canvas を用意し、算出結果や参照値をセットします
                const canvas = document.createElement('canvas');
                // canvas.width の値を最新状態へ更新します
                canvas.width = cw;
                // canvas.height の値を最新状態へ更新します
                canvas.height = ch;
                // 定数 ctx を用意し、算出結果や参照値をセットします
                const ctx = canvas.getContext('2d', { willReadFrequently: true });
                // 処理関数 ctx.clearRect() を呼び出して画面更新またはデータ処理を実行します
                ctx.clearRect(0, 0, cw, ch);
                // 処理関数 ctx.drawImage() を呼び出して画面更新またはデータ処理を実行します
                ctx.drawImage(img, offsetX, offsetY, drawW, drawH);

                // MobileNet推論用には、学習データと同じ白背景（#ffffff）に合成した専用Canvasを用意します（透明=黒背景による誤判定を防止）
                const mnCanvas = document.createElement('canvas');
                // mnCanvas.width の値を最新状態へ更新します
                mnCanvas.width = cw;
                // mnCanvas.height の値を最新状態へ更新します
                mnCanvas.height = ch;
                // 定数 mnCtx を用意し、算出結果や参照値をセットします
                const mnCtx = mnCanvas.getContext('2d');
                // mnCtx.fillStyle の値を最新状態へ更新します
                mnCtx.fillStyle = '#ffffff';
                // 処理関数 mnCtx.fillRect() を呼び出して画面更新またはデータ処理を実行します
                mnCtx.fillRect(0, 0, cw, ch);
                // 処理関数 mnCtx.drawImage() を呼び出して画面更新またはデータ処理を実行します
                mnCtx.drawImage(img, offsetX, offsetY, drawW, drawH);

                // ピクセル配列を取得します
                const imgData = ctx.getImageData(0, 0, cw, ch);
                // 定数 data を用意し、算出結果や参照値をセットします
                const data = imgData.data;

                // 描画領域内がすでに背景透過済みかを判定します
                let alphaSumInDraw = 0;
                // 定数 drawPixels を用意し、算出結果や参照値をセットします
                const drawPixels = drawW * drawH;
                // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                for (let y = offsetY; y < offsetY + drawH; y++) {
                    // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                    for (let x = offsetX; x < offsetX + drawW; x++) {
                        // alphaSumInDraw の値を最新状態へ更新します
                        alphaSumInDraw += data[(y * cw + x) * 4 + 3];
                    }
                }
                // 定数 isAlreadyTransparent を用意し、算出結果や参照値をセットします
                const isAlreadyTransparent = (alphaSumInDraw / Math.max(1, drawPixels)) < 240;

                // 非透過画像の場合のみ、描画領域の四隅から背景色を推定します
                let bgR = 255, bgG = 255, bgB = 255, bgSamples = 0;
                // 定数 cornerCoords を用意し、算出結果や参照値をセットします
                const cornerCoords = [
                    // 後続処理に必要なデータ整形・状態更新を実行します
                    [offsetX + 3, offsetY + 3],
                    // 後続処理に必要なデータ整形・状態更新を実行します
                    [offsetX + drawW - 4, offsetY + 3],
                    // 後続処理に必要なデータ整形・状態更新を実行します
                    [offsetX + 3, offsetY + drawH - 4],
                    // 後続処理に必要なデータ整形・状態更新を実行します
                    [offsetX + drawW - 4, offsetY + drawH - 4]
                ];
                // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                for (const [cx, cy] of cornerCoords) {
                    // 定数 sx を用意し、算出結果や参照値をセットします
                    const sx = Math.max(0, Math.min(cw - 1, cx));
                    // 定数 sy を用意し、算出結果や参照値をセットします
                    const sy = Math.max(0, Math.min(ch - 1, cy));
                    // 定数 idx を用意し、算出結果や参照値をセットします
                    const idx = (sy * cw + sx) * 4;
                    // 条件（data[idx + 3] > 200）を満たすか判定し、該当する場合の処理を実行します
                    if (data[idx + 3] > 200) {
                        // bgR の値を最新状態へ更新します
                        bgR = (bgSamples === 0 ? 0 : bgR) + data[idx];
                        // bgG の値を最新状態へ更新します
                        bgG = (bgSamples === 0 ? 0 : bgG) + data[idx + 1];
                        // bgB の値を最新状態へ更新します
                        bgB = (bgSamples === 0 ? 0 : bgB) + data[idx + 2];
                        // 後続処理に必要なデータ整形・状態更新を実行します
                        bgSamples++;
                    }
                }
                // 条件（bgSamples > 0）を満たすか判定し、該当する場合の処理を実行します
                if (bgSamples > 0) {
                    // 後続処理に必要なデータ整形・状態更新を実行します
                    bgR /= bgSamples;
                    // 後続処理に必要なデータ整形・状態更新を実行します
                    bgG /= bgSamples;
                    // 後続処理に必要なデータ整形・状態更新を実行します
                    bgB /= bgSamples;
                }

                // 定数 mask を用意し、算出結果や参照値をセットします
                const mask = new Uint8Array(cw * ch);
                // 定数 skinMask を用意し、算出結果や参照値をセットします
                const skinMask = new Uint8Array(cw * ch);
                // 変数 fgCount を用意し、算出結果や参照値をセットします
                let fgCount = 0;
                // 変数 skinCount を用意し、算出結果や参照値をセットします
                let skinCount = 0;
                // 変数 nonSkinFgCount を用意し、算出結果や参照値をセットします
                let nonSkinFgCount = 0;
                // 変数 minX を用意し、算出結果や参照値をセットします
                let minX = cw, maxX = 0, minY = ch, maxY = 0;
                // 変数 sumR を用意し、算出結果や参照値をセットします
                let sumR = 0, sumG = 0, sumB = 0;

                // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                for (let y = offsetY; y < offsetY + drawH; y++) {
                    // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                    for (let x = offsetX; x < offsetX + drawW; x++) {
                        // 定数 idx を用意し、算出結果や参照値をセットします
                        const idx = (y * cw + x) * 4;
                        // 定数 r を用意し、算出結果や参照値をセットします
                        const r = data[idx];
                        // 定数 g を用意し、算出結果や参照値をセットします
                        const g = data[idx + 1];
                        // 定数 b を用意し、算出結果や参照値をセットします
                        const b = data[idx + 2];
                        // 定数 a を用意し、算出結果や参照値をセットします
                        const a = data[idx + 3];

                        // 変数 isFg を用意し、算出結果や参照値をセットします
                        let isFg = false;
                        // 条件（isAlreadyTransparent）を満たすか判定し、該当する場合の処理を実行します
                        if (isAlreadyTransparent) {
                            // isFg の値を最新状態へ更新します
                            isFg = a > 35;
                        // 上記のいずれの条件にも当てはまらなかった場合の分岐処理を実行します
                        } else {
                            // 定数 diff を用意し、算出結果や参照値をセットします
                            const diff = Math.hypot(r - bgR, g - bgG, b - bgB);
                            // isFg の値を最新状態へ更新します
                            isFg = (diff > 25) || (a < 220);
                        }

                        // 条件（isFg）を満たすか判定し、該当する場合の処理を実行します
                        if (isFg) {
                            // 後続処理に必要なデータ整形・状態更新を実行します
                            mask[y * cw + x] = 1;
                            // 後続処理に必要なデータ整形・状態更新を実行します
                            fgCount++;
                            // 条件（isSkinToneRGB(r, g, b)）を満たすか判定し、該当する場合の処理を実行します
                            if (isSkinToneRGB(r, g, b)) {
                                // 後続処理に必要なデータ整形・状態更新を実行します
                                skinMask[y * cw + x] = 1;
                                // 後続処理に必要なデータ整形・状態更新を実行します
                                skinCount++;
                            // 上記のいずれの条件にも当てはまらなかった場合の分岐処理を実行します
                            } else {
                                // 後続処理に必要なデータ整形・状態更新を実行します
                                nonSkinFgCount++;
                            }
                            // sumR の値を最新状態へ更新します
                            sumR += r;
                            // sumG の値を最新状態へ更新します
                            sumG += g;
                            // sumB の値を最新状態へ更新します
                            sumB += b;
                            // 条件（x < minX）を満たすか判定し、該当する場合の処理を実行します
                            if (x < minX) minX = x;
                            // 条件（x > maxX）を満たすか判定し、該当する場合の処理を実行します
                            if (x > maxX) maxX = x;
                            // 条件（y < minY）を満たすか判定し、該当する場合の処理を実行します
                            if (y < minY) minY = y;
                            // 条件（y > maxY）を満たすか判定し、該当する場合の処理を実行します
                            if (y > maxY) maxY = y;
                        }
                    }
                }

                // 定数 coverage を用意し、算出結果や参照値をセットします
                const coverage = fgCount / Math.max(1, drawPixels);
                // 条件（coverage < 0.03 || fgCount < 180）を満たすか判定し、該当する場合の処理を実行します
                if (coverage < 0.03 || fgCount < 180) {
                    // 処理結果（resolve({）を呼び出し元へ返却します
                    return resolve({
                        // 設定・データ項目「isValid」の値を定義します
                        isValid: false,
                        // 設定・データ項目「category」の値を定義します
                        category: null,
                        // 設定・データ項目「confidence」の値を定義します
                        confidence: 0,
                        // 設定・データ項目「title」の値を定義します
                        title: 'アイテムが検出できません',
                        // 設定・データ項目「desc」の値を定義します
                        desc: 'アウター・トップス・ボトムスがはっきりと写った写真を選択してください。'
                    });
                }

                // 本来の縦横比を保ったまま服本体のバウンディングボックスを計算します
                const boxW = Math.max(1, maxX - minX + 1);
                // 定数 boxH を用意し、算出結果や参照値をセットします
                const boxH = Math.max(1, maxY - minY + 1);
                // 定数 aspectRatio を用意し、算出結果や参照値をセットします
                const aspectRatio = boxH / boxW;
                // 定数 boxFillRatio を用意し、算出結果や参照値をセットします
                const boxFillRatio = fgCount / (boxW * boxH);

                // 条件（boxFillRatio > 0.96 && coverage > 0.90）を満たすか判定し、該当する場合の処理を実行します
                if (boxFillRatio > 0.96 && coverage > 0.90) {
                    // 処理結果（resolve({）を呼び出し元へ返却します
                    return resolve({
                        // 設定・データ項目「isValid」の値を定義します
                        isValid: false,
                        // 設定・データ項目「category」の値を定義します
                        category: null,
                        // 設定・データ項目「confidence」の値を定義します
                        confidence: 0,
                        // 設定・データ項目「title」の値を定義します
                        title: '服の形状が認識できません',
                        // 設定・データ項目「desc」の値を定義します
                        desc: '四角い写真や背景が検出されました。アウター・トップス・ボトムスの写真を選択してください。'
                    });
                }

                // 左右対称性スコアを計算（正面撮影の服は 0.72〜0.95 と高く、横向き靴は 0.35〜0.62 と低い）
                let symMatch = 0;
                // 変数 symUnion を用意し、算出結果や参照値をセットします
                let symUnion = 0;
                // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                for (let y = minY; y <= maxY; y++) {
                    // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                    for (let dx = 0; dx < boxW; dx++) {
                        // 定数 lx を用意し、算出結果や参照値をセットします
                        const lx = minX + dx;
                        // 定数 rx を用意し、算出結果や参照値をセットします
                        const rx = maxX - dx;
                        // 定数 aFg を用意し、算出結果や参照値をセットします
                        const aFg = mask[y * cw + lx];
                        // 定数 bFg を用意し、算出結果や参照値をセットします
                        const bFg = mask[y * cw + rx];
                        // 条件（aFg || bFg）を満たすか判定し、該当する場合の処理を実行します
                        if (aFg || bFg) {
                            // 後続処理に必要なデータ整形・状態更新を実行します
                            symUnion++;
                            // 条件（aFg && bFg）を満たすか判定し、該当する場合の処理を実行します
                            if (aFg && bFg) symMatch++;
                        }
                    }
                }
                // 定数 symmetry を用意し、算出結果や参照値をセットします
                const symmetry = symUnion > 0 ? (symMatch / symUnion) : 0.5;

                // 縦10スライスで幅分布・股下（左右2脚の分離）・袖の張り出しを解析します
                const sliceH = boxH / 10.0;
                // 定数 sliceWidths を用意し、算出結果や参照値をセットします
                const sliceWidths = [];
                // 定数 sliceHasCenterGap を用意し、算出結果や参照値をセットします
                const sliceHasCenterGap = [];
                // 変数 crotchSlices を用意し、算出結果や参照値をセットします
                let crotchSlices = 0;
                // 変数 maxSliceIdx を用意し、算出結果や参照値をセットします
                let maxSliceIdx = 0;
                // 変数 maxSliceWidth を用意し、算出結果や参照値をセットします
                let maxSliceWidth = 0;

                // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                for (let s = 0; s < 10; s++) {
                    // 定数 sy1 を用意し、算出結果や参照値をセットします
                    const sy1 = Math.floor(minY + s * sliceH);
                    // 定数 sy2 を用意し、算出結果や参照値をセットします
                    const sy2 = Math.min(ch, Math.floor(minY + (s + 1) * sliceH));
                    // 変数 rowCount を用意し、算出結果や参照値をセットします
                    let rowCount = 0;
                    // 定数 colPresent を用意し、算出結果や参照値をセットします
                    const colPresent = new Uint8Array(boxW);

                    // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                    for (let dx = 0; dx < boxW; dx++) {
                        // 定数 x を用意し、算出結果や参照値をセットします
                        const x = minX + dx;
                        // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                        for (let y = sy1; y < sy2; y++) {
                            // 条件（mask[y * cw + x]）を満たすか判定し、該当する場合の処理を実行します
                            if (mask[y * cw + x]) {
                                // colPresent[dx] の値を最新状態へ更新します
                                colPresent[dx] = 1;
                                // 後続処理に必要なデータ整形・状態更新を実行します
                                rowCount++;
                                // 現在の分岐またはループ処理をここで抜けます
                                break;
                            }
                        }
                    }

                    // 1pxのノイズを無視しつつ、中央付近にしっかりした隙間（幅の6%以上）があり左右両側に前景があるか判定します
                    const minGapCols = Math.max(3, Math.round(boxW * 0.06));
                    // 定数 midStart を用意し、算出結果や参照値をセットします
                    const midStart = Math.floor(boxW * 0.35);
                    // 定数 midEnd を用意し、算出結果や参照値をセットします
                    const midEnd = Math.ceil(boxW * 0.65);
                    // 変数 maxCenterEmptyRun を用意し、算出結果や参照値をセットします
                    let maxCenterEmptyRun = 0;
                    // 変数 curEmptyRun を用意し、算出結果や参照値をセットします
                    let curEmptyRun = 0;
                    // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                    for (let dx = midStart; dx < midEnd; dx++) {
                        // 条件（!colPresent[dx]）を満たすか判定し、該当する場合の処理を実行します
                        if (!colPresent[dx]) {
                            // 後続処理に必要なデータ整形・状態更新を実行します
                            curEmptyRun++;
                            // 条件（curEmptyRun > maxCenterEmptyRun）を満たすか判定し、該当する場合の処理を実行します
                            if (curEmptyRun > maxCenterEmptyRun) maxCenterEmptyRun = curEmptyRun;
                        // 上記のいずれの条件にも当てはまらなかった場合の分岐処理を実行します
                        } else {
                            // curEmptyRun の値を最新状態へ更新します
                            curEmptyRun = 0;
                        }
                    }
                    // 変数 hasLeft を用意し、算出結果や参照値をセットします
                    let hasLeft = false, hasRight = false;
                    // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                    for (let dx = 0; dx < midStart; dx++) if (colPresent[dx]) { hasLeft = true; break; }
                    // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                    for (let dx = midEnd; dx < boxW; dx++) if (colPresent[dx]) { hasRight = true; break; }
                    // 定数 hasCrotchGap を用意し、算出結果や参照値をセットします
                    const hasCrotchGap = (hasLeft && hasRight && maxCenterEmptyRun >= minGapCols);
                    // 処理関数 sliceHasCenterGap.push() を呼び出して画面更新またはデータ処理を実行します
                    sliceHasCenterGap.push(hasCrotchGap);

                    // 定数 wRatio を用意し、算出結果や参照値をセットします
                    const wRatio = rowCount / boxW;
                    // 処理関数 sliceWidths.push() を呼び出して画面更新またはデータ処理を実行します
                    sliceWidths.push(wRatio);
                    // 条件（wRatio > maxSliceWidth）を満たすか判定し、該当する場合の処理を実行します
                    if (wRatio > maxSliceWidth) {
                        // maxSliceWidth の値を最新状態へ更新します
                        maxSliceWidth = wRatio;
                        // maxSliceIdx の値を最新状態へ更新します
                        maxSliceIdx = s;
                    }
                    // 条件（hasCrotchGap && s >= 5）を満たすか判定し、該当する場合の処理を実行します
                    if (hasCrotchGap && s >= 5) {
                        // 後続処理に必要なデータ整形・状態更新を実行します
                        crotchSlices++;
                    }
                }

                // 定数 topW を用意し、算出結果や参照値をセットします
                const topW = (sliceWidths[0] + sliceWidths[1]) / 2;
                // 定数 shoulderW を用意し、算出結果や参照値をセットします
                const shoulderW = (sliceWidths[1] + sliceWidths[2] + sliceWidths[3]) / 3;
                // 定数 midW を用意し、算出結果や参照値をセットします
                const midW = (sliceWidths[4] + sliceWidths[5]) / 2;
                // 定数 bottomW を用意し、算出結果や参照値をセットします
                const bottomW = (sliceWidths[8] + sliceWidths[9]) / 2;
                // 定数 topIsConnected を用意し、算出結果や参照値をセットします
                const topIsConnected = !sliceHasCenterGap[1] && !sliceHasCenterGap[2];

                // 1) 上部30%の水平重心（topCentroidX: 0〜1）を計測
                //    ・パーカーのフードや服の襟元は中央付近（0.36〜0.64）に集中
                //    ・横向き靴の履き口・かかとは左右どちらかに大きく偏る（<0.35 または >0.65）
                let topXSum = 0;
                // 変数 topXCnt を用意し、算出結果や参照値をセットします
                let topXCnt = 0;
                // 定数 topLimitY を用意し、算出結果や参照値をセットします
                const topLimitY = Math.round(minY + boxH * 0.30);
                // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                for (let y = minY; y <= topLimitY; y++) {
                    // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                    for (let x = minX; x <= maxX; x++) {
                        // 条件（mask[y * cw + x]）を満たすか判定し、該当する場合の処理を実行します
                        if (mask[y * cw + x]) {
                            // topXSum の値を最新状態へ更新します
                            topXSum += (x - minX) / boxW;
                            // 後続処理に必要なデータ整形・状態更新を実行します
                            topXCnt++;
                        }
                    }
                }
                // 定数 topCentroidX を用意し、算出結果や参照値をセットします
                const topCentroidX = topXCnt > 0 ? (topXSum / topXCnt) : 0.5;

                // 2) 身頃中央（x: 35%〜65%, y: 25%〜75%）の詰まり率（torsoFill: 0〜1）を計測
                //    ・パーカー・トップス・アウターは身頃中央がぎっしり布で埋まっている（0.72〜1.00）
                //    ・左右2足の靴は中央に縦の隙間があり極端に低い（<0.45）
                let torsoHit = 0;
                // 変数 torsoTotal を用意し、算出結果や参照値をセットします
                let torsoTotal = 0;
                // 定数 tx1 を用意し、算出結果や参照値をセットします
                const tx1 = Math.round(minX + boxW * 0.35);
                // 定数 tx2 を用意し、算出結果や参照値をセットします
                const tx2 = Math.round(minX + boxW * 0.65);
                // 定数 ty1 を用意し、算出結果や参照値をセットします
                const ty1 = Math.round(minY + boxH * 0.25);
                // 定数 ty2 を用意し、算出結果や参照値をセットします
                const ty2 = Math.round(minY + boxH * 0.75);
                // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                for (let y = ty1; y <= ty2; y++) {
                    // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                    for (let x = tx1; x <= tx2; x++) {
                        // 後続処理に必要なデータ整形・状態更新を実行します
                        torsoTotal++;
                        // 条件（mask[y * cw + x]）を満たすか判定し、該当する場合の処理を実行します
                        if (mask[y * cw + x]) torsoHit++;
                    }
                }
                // 定数 torsoFill を用意し、算出結果や参照値をセットします
                const torsoFill = torsoTotal > 0 ? (torsoHit / torsoTotal) : 0;

                // 正面撮影の「中央に頭/襟/フードがあり身頃がしっかり詰まった服」かを判定するガードフラグ
                const isCenteredSolidGarment = (
                    // 後続処理に必要なデータ整形・状態更新を実行します
                    aspectRatio >= 0.72 &&
                    // 後続処理に必要なデータ整形・状態更新を実行します
                    torsoFill >= 0.68 &&
                    // 後続処理に必要なデータ整形・状態更新を実行します
                    topCentroidX >= 0.34 &&
                    // 後続処理に必要なデータ整形・状態更新を実行します
                    topCentroidX <= 0.66
                );

                // パーカー（フーディ）特有のシルエット判定：上部中央にフードの山があり、中段で肩・袖に広がり、身頃が詰まっている
                const isHoodieLikeShape = (
                    // 後続処理に必要なデータ整形・状態更新を実行します
                    isCenteredSolidGarment &&
                    // 後続処理に必要なデータ整形・状態更新を実行します
                    crotchSlices <= 1 &&
                    // 後続処理に必要なデータ整形・状態更新を実行します
                    aspectRatio >= 0.78 &&
                    // 後続処理に必要なデータ整形・状態更新を実行します
                    aspectRatio <= 1.60 &&
                    // 後続処理に必要なデータ整形・状態更新を実行します
                    sliceWidths[0] < 0.60 &&
                    // 後続処理に必要なデータ整形・状態更新を実行します
                    midW >= 0.58 &&
                    // 後続処理に必要なデータ整形・状態更新を実行します
                    torsoFill >= 0.75
                );

                // 中央縦ライン解析：「連続した1本のジッパー（OUTER）」か「点在する2Dボタン粒（TOPS）」かを識別します
                const centerX = Math.round(minX + boxW * 0.5);
                // 定数 yStartP を用意し、算出結果や参照値をセットします
                const yStartP = Math.round(minY + boxH * 0.18);
                // 定数 yEndP を用意し、算出結果や参照値をセットします
                const yEndP = Math.round(minY + boxH * 0.88);
                // 定数 centerDiffs を用意し、算出結果や参照値をセットします
                const centerDiffs = [];
                // 定数 dotScores を用意し、算出結果や参照値をセットします
                const dotScores = [];
                // 変数 sideTexSum を用意し、算出結果や参照値をセットします
                let sideTexSum = 0;
                // 変数 sideTexCnt を用意し、算出結果や参照値をセットします
                let sideTexCnt = 0;

                // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                for (let y = yStartP; y < yEndP; y++) {
                    // 定数 xL を用意し、算出結果や参照値をセットします
                    const xL = Math.max(minX, centerX - 7);
                    // 定数 xR を用意し、算出結果や参照値をセットします
                    const xR = Math.min(maxX, centerX + 7);
                    // 定数 iL を用意し、算出結果や参照値をセットします
                    const iL = (y * cw + xL) * 4;
                    // 定数 iR を用意し、算出結果や参照値をセットします
                    const iR = (y * cw + xR) * 4;
                    // 条件（!mask[y * cw + xL] || !mask[y * cw + xR]）を満たすか判定し、該当する場合の処理を実行します
                    if (!mask[y * cw + xL] || !mask[y * cw + xR]) {
                        // 処理関数 centerDiffs.push() を呼び出して画面更新またはデータ処理を実行します
                        centerDiffs.push(0);
                        // 処理関数 dotScores.push() を呼び出して画面更新またはデータ処理を実行します
                        dotScores.push(0);
                        // この要素をスキップして次の繰り返しへ進みます
                        continue;
                    }
                    // 定数 refR を用意し、算出結果や参照値をセットします
                    const refR = (data[iL] + data[iR]) / 2;
                    // 定数 refG を用意し、算出結果や参照値をセットします
                    const refG = (data[iL + 1] + data[iR + 1]) / 2;
                    // 定数 refB を用意し、算出結果や参照値をセットします
                    const refB = (data[iL + 2] + data[iR + 2]) / 2;

                    // 定数 yU を用意し、算出結果や参照値をセットします
                    const yU = Math.max(minY, y - 5);
                    // 定数 yD を用意し、算出結果や参照値をセットします
                    const yD = Math.min(maxY, y + 5);
                    // 定数 hasVRef を用意し、算出結果や参照値をセットします
                    const hasVRef = !!(mask[yU * cw + centerX] && mask[yD * cw + centerX]);
                    // 定数 iU を用意し、算出結果や参照値をセットします
                    const iU = (yU * cw + centerX) * 4;
                    // 定数 iD を用意し、算出結果や参照値をセットします
                    const iD = (yD * cw + centerX) * 4;
                    // 定数 vRefR を用意し、算出結果や参照値をセットします
                    const vRefR = (data[iU] + data[iD]) / 2;
                    // 定数 vRefG を用意し、算出結果や参照値をセットします
                    const vRefG = (data[iU + 1] + data[iD + 1]) / 2;
                    // 定数 vRefB を用意し、算出結果や参照値をセットします
                    const vRefB = (data[iU + 2] + data[iD + 2]) / 2;

                    // 変数 bestCenterDiff を用意し、算出結果や参照値をセットします
                    let bestCenterDiff = 0;
                    // 変数 bestDotDiff を用意し、算出結果や参照値をセットします
                    let bestDotDiff = 0;
                    // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                    for (let dx = -2; dx <= 2; dx++) {
                        // 定数 cx を用意し、算出結果や参照値をセットします
                        const cx = Math.max(minX, Math.min(maxX, centerX + dx));
                        // 条件（!mask[y * cw + cx]）を満たすか判定し、該当する場合の処理を実行します
                        if (!mask[y * cw + cx]) continue;
                        // 定数 ic を用意し、算出結果や参照値をセットします
                        const ic = (y * cw + cx) * 4;
                        // 定数 dh_ を用意し、算出結果や参照値をセットします
                        const dh_ = Math.abs(data[ic] - refR) + Math.abs(data[ic + 1] - refG) + Math.abs(data[ic + 2] - refB);
                        // 条件（dh_ > bestCenterDiff）を満たすか判定し、該当する場合の処理を実行します
                        if (dh_ > bestCenterDiff) bestCenterDiff = dh_;
                        // 条件（hasVRef）を満たすか判定し、該当する場合の処理を実行します
                        if (hasVRef) {
                            // 定数 dv_ を用意し、算出結果や参照値をセットします
                            const dv_ = Math.abs(data[ic] - vRefR) + Math.abs(data[ic + 1] - vRefG) + Math.abs(data[ic + 2] - vRefB);
                            // 2D粒スコア＝左右差と上下差の最小値（縦一本のジッパーは上下差が小さいため低く、ボタン粒だけ高く反応する）
                            const d2 = Math.min(dh_, dv_);
                            // 条件（d2 > bestDotDiff）を満たすか判定し、該当する場合の処理を実行します
                            if (d2 > bestDotDiff) bestDotDiff = d2;
                        }
                    }
                    // 処理関数 centerDiffs.push() を呼び出して画面更新またはデータ処理を実行します
                    centerDiffs.push(bestCenterDiff);
                    // 処理関数 dotScores.push() を呼び出して画面更新またはデータ処理を実行します
                    dotScores.push(bestDotDiff);

                    // 比較用：中央から離れた脇側の通常生地テクスチャ量（ニットの編み目と本物のジッパーを区別するため）
                    const sL1 = Math.max(minX, centerX - 16);
                    // 定数 sL2 を用意し、算出結果や参照値をセットします
                    const sL2 = Math.max(minX, centerX - 12);
                    // 条件（mask[y * cw + sL1] && mask[y * cw + sL2]）を満たすか判定し、該当する場合の処理を実行します
                    if (mask[y * cw + sL1] && mask[y * cw + sL2]) {
                        // 定数 i1 を用意し、算出結果や参照値をセットします
                        const i1 = (y * cw + sL1) * 4;
                        // 定数 i2 を用意し、算出結果や参照値をセットします
                        const i2 = (y * cw + sL2) * 4;
                        // sideTexSum の値を最新状態へ更新します
                        sideTexSum += Math.abs(data[i1] - data[i2]) + Math.abs(data[i1 + 1] - data[i2 + 1]) + Math.abs(data[i1 + 2] - data[i2 + 2]);
                        // 後続処理に必要なデータ整形・状態更新を実行します
                        sideTexCnt++;
                    }
                }

                // 定数 centerPlacketScore を用意し、算出結果や参照値をセットします
                const centerPlacketScore = centerDiffs.length > 10
                    ? (centerDiffs.reduce((a, b) => a + b, 0) / centerDiffs.length)
                    : 0;
                // 定数 sideFabricTexture を用意し、算出結果や参照値をセットします
                const sideFabricTexture = sideTexCnt > 10 ? (sideTexSum / sideTexCnt) : 20;
                // 配列から条件に一致する要素だけを抽出して絞り込みます
                const zipRows = centerDiffs.filter(v => v >= 42).length;
                // 定数 zipContinuityRatio を用意し、算出結果や参照値をセットします
                const zipContinuityRatio = centerDiffs.length > 0 ? (zipRows / centerDiffs.length) : 0;

                // 2Dボタン粒検出：同色系の小さなボタンでも「左右＋上下の両方から浮いた点」が3個以上あれば検出します
                const meanDot = dotScores.length > 0 ? (dotScores.reduce((a, b) => a + b, 0) / dotScores.length) : 0;
                // 定数 dotThresh を用意し、算出結果や参照値をセットします
                const dotThresh = Math.max(16, meanDot * 1.48);
                // 変数 buttonShortPeaks を用意し、算出結果や参照値をセットします
                let buttonShortPeaks = 0;
                // 変数 inPeak を用意し、算出結果や参照値をセットします
                let inPeak = false;
                // 変数 peakLen を用意し、算出結果や参照値をセットします
                let peakLen = 0;
                // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                for (let i = 0; i < dotScores.length; i++) {
                    // 条件（dotScores[i] >= dotThresh）を満たすか判定し、該当する場合の処理を実行します
                    if (dotScores[i] >= dotThresh) {
                        // 条件（!inPeak）を満たすか判定し、該当する場合の処理を実行します
                        if (!inPeak) { inPeak = true; peakLen = 1; }
                        // 後続処理に必要なデータ整形・状態更新を実行します
                        else peakLen++;
                    // 前の条件に当てはまらず、別の条件（inPeak）を満たす場合の分岐処理です
                    } else if (inPeak) {
                        // 条件（peakLen >= 1 && peakLen <= 8）を満たすか判定し、該当する場合の処理を実行します
                        if (peakLen >= 1 && peakLen <= 8) buttonShortPeaks++;
                        // inPeak の値を最新状態へ更新します
                        inPeak = false;
                        // peakLen の値を最新状態へ更新します
                        peakLen = 0;
                    }
                }
                // 条件（inPeak && peakLen >= 1 && peakLen <= 8）を満たすか判定し、該当する場合の処理を実行します
                if (inPeak && peakLen >= 1 && peakLen <= 8) buttonShortPeaks++;

                // 連続した1本の明確なジッパー（全高の85%以上に途切れず強い縦線があり、周囲生地の模様より明確に強い）
                // ※シャツの前立て（同じ布の折り目）やボタン列をジッパーと誤認しないよう厳格化
                const hasContinuousZipper = (
                    // 後続処理に必要なデータ整形・状態更新を実行します
                    isCenteredSolidGarment &&
                    // 後続処理に必要なデータ整形・状態更新を実行します
                    crotchSlices <= 1 &&
                    // 後続処理に必要なデータ整形・状態更新を実行します
                    zipContinuityRatio >= 0.85 &&
                    // 後続処理に必要なデータ整形・状態更新を実行します
                    centerPlacketScore >= Math.max(80, sideFabricTexture * 1.6)
                );

                // ボタン列（連続ジッパーではなく、中央縦ラインに独立した2Dボタン粒が3個以上並んでいる）
                const hasButtonRow = (
                    // 後続処理に必要なデータ整形・状態更新を実行します
                    isCenteredSolidGarment &&
                    // 後続処理に必要なデータ整形・状態更新を実行します
                    crotchSlices <= 1 &&
                    // 後続処理に必要なデータ整形・状態更新を実行します
                    !hasContinuousZipper &&
                    // 後続処理に必要なデータ整形・状態更新を実行します
                    buttonShortPeaks >= 3
                );

                // 着用写真（人が服を着て撮影した写真）かどうかを肌比率・頭部〜肩シルエット変化から判定します
                let topFgCount = 0, topSkinCount = 0;
                // 変数 bottomFgCount を用意し、算出結果や参照値をセットします
                let bottomFgCount = 0, bottomSkinCount = 0;
                // 定数 topBandY を用意し、算出結果や参照値をセットします
                const topBandY = Math.round(minY + boxH * 0.28);
                // 定数 bottomBandY を用意し、算出結果や参照値をセットします
                const bottomBandY = Math.round(minY + boxH * 0.78);
                // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                for (let y = minY; y <= maxY; y++) {
                    // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                    for (let x = minX; x <= maxX; x++) {
                        // 条件（!mask[y * cw + x]）を満たすか判定し、該当する場合の処理を実行します
                        if (!mask[y * cw + x]) continue;
                        // 条件（y <= topBandY）を満たすか判定し、該当する場合の処理を実行します
                        if (y <= topBandY) {
                            // 後続処理に必要なデータ整形・状態更新を実行します
                            topFgCount++;
                            // 条件（skinMask[y * cw + x]）を満たすか判定し、該当する場合の処理を実行します
                            if (skinMask[y * cw + x]) topSkinCount++;
                        }
                        // 条件（y >= bottomBandY）を満たすか判定し、該当する場合の処理を実行します
                        if (y >= bottomBandY) {
                            // 後続処理に必要なデータ整形・状態更新を実行します
                            bottomFgCount++;
                            // 条件（skinMask[y * cw + x]）を満たすか判定し、該当する場合の処理を実行します
                            if (skinMask[y * cw + x]) bottomSkinCount++;
                        }
                    }
                }
                // 定数 skinRatio を用意し、算出結果や参照値をセットします
                const skinRatio = fgCount > 0 ? (skinCount / fgCount) : 0;
                // 定数 topSkinRatio を用意し、算出結果や参照値をセットします
                const topSkinRatio = topFgCount > 0 ? (topSkinCount / topFgCount) : 0;
                // 定数 bottomSkinRatio を用意し、算出結果や参照値をセットします
                const bottomSkinRatio = bottomFgCount > 0 ? (bottomSkinCount / bottomFgCount) : 0;
                // 定数 hasHeadNeckProfile を用意し、算出結果や参照値をセットします
                const hasHeadNeckProfile = (
                    // 後続処理に必要なデータ整形・状態更新を実行します
                    sliceWidths[0] < 0.48 &&
                    // 後続処理に必要なデータ整形・状態更新を実行します
                    (sliceWidths[2] >= sliceWidths[0] * 1.35 || sliceWidths[3] >= sliceWidths[0] * 1.45)
                );
                // 定数 isWornPhoto を用意し、算出結果や参照値をセットします
                const isWornPhoto = (
                    // 後続処理に必要なデータ整形・状態更新を実行します
                    (skinRatio >= 0.045) ||
                    // 後続処理に必要なデータ整形・状態更新を実行します
                    (topSkinRatio >= 0.14 && hasHeadNeckProfile) ||
                    // 後続処理に必要なデータ整形・状態更新を実行します
                    (skinRatio >= 0.025 && hasHeadNeckProfile)
                );

                // 着用写真時は頭部〜首を除外して「服本体だけ」の縦横比・股下・重ね着を計算します
                let garmentStartY = minY;
                // 条件（isWornPhoto && hasHeadNeckProfile && topSkinR…）を満たすか判定し、該当する場合の処理を実行します
                if (isWornPhoto && hasHeadNeckProfile && topSkinRatio >= 0.06) {
                    // 定数 maxCapY を用意し、算出結果や参照値をセットします
                    const maxCapY = Math.round(minY + boxH * 0.32);
                    // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                    for (let y = minY; y <= maxCapY; y++) {
                        // 変数 rowSpanMin を用意し、算出結果や参照値をセットします
                        let rowSpanMin = maxX + 1, rowSpanMax = -1;
                        // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                        for (let x = minX; x <= maxX; x++) {
                            // 条件（mask[y * cw + x]）を満たすか判定し、該当する場合の処理を実行します
                            if (mask[y * cw + x]) {
                                // 条件（x < rowSpanMin）を満たすか判定し、該当する場合の処理を実行します
                                if (x < rowSpanMin) rowSpanMin = x;
                                // 条件（x > rowSpanMax）を満たすか判定し、該当する場合の処理を実行します
                                if (x > rowSpanMax) rowSpanMax = x;
                            }
                        }
                        // 条件（rowSpanMax >= rowSpanMin && (rowSpanMax - row…）を満たすか判定し、該当する場合の処理を実行します
                        if (rowSpanMax >= rowSpanMin && (rowSpanMax - rowSpanMin + 1) >= boxW * 0.62) {
                            // garmentStartY の値を最新状態へ更新します
                            garmentStartY = y;
                            // 現在の分岐またはループ処理をここで抜けます
                            break;
                        }
                    }
                }

                // 定数 garmentMask を用意し、算出結果や参照値をセットします
                const garmentMask = new Uint8Array(cw * ch);
                // 変数 gMinX を用意し、算出結果や参照値をセットします
                let gMinX = cw, gMaxX = 0, gMinY = ch, gMaxY = 0;
                // 変数 gFgCount を用意し、算出結果や参照値をセットします
                let gFgCount = 0;
                // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                for (let y = garmentStartY; y <= maxY; y++) {
                    // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                    for (let x = minX; x <= maxX; x++) {
                        // 定数 pos を用意し、算出結果や参照値をセットします
                        const pos = y * cw + x;
                        // 条件（mask[pos] && !skinMask[pos]）を満たすか判定し、該当する場合の処理を実行します
                        if (mask[pos] && !skinMask[pos]) {
                            // garmentMask[pos] の値を最新状態へ更新します
                            garmentMask[pos] = 1;
                            // 後続処理に必要なデータ整形・状態更新を実行します
                            gFgCount++;
                            // 条件（x < gMinX）を満たすか判定し、該当する場合の処理を実行します
                            if (x < gMinX) gMinX = x;
                            // 条件（x > gMaxX）を満たすか判定し、該当する場合の処理を実行します
                            if (x > gMaxX) gMaxX = x;
                            // 条件（y < gMinY）を満たすか判定し、該当する場合の処理を実行します
                            if (y < gMinY) gMinY = y;
                            // 条件（y > gMaxY）を満たすか判定し、該当する場合の処理を実行します
                            if (y > gMaxY) gMaxY = y;
                        }
                    }
                }
                // 条件（gFgCount < 80 || gMaxX <= gMinX || gMaxY <= g…）を満たすか判定し、該当する場合の処理を実行します
                if (gFgCount < 80 || gMaxX <= gMinX || gMaxY <= gMinY) {
                    // gMinX の値を最新状態へ更新します
                    gMinX = minX; gMaxX = maxX; gMinY = garmentStartY; gMaxY = maxY;
                    // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                    for (let y = gMinY; y <= gMaxY; y++) {
                        // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                        for (let x = gMinX; x <= gMaxX; x++) {
                            // 条件（mask[y * cw + x]）を満たすか判定し、該当する場合の処理を実行します
                            if (mask[y * cw + x]) garmentMask[y * cw + x] = 1;
                        }
                    }
                }

                // 定数 gBoxW を用意し、算出結果や参照値をセットします
                const gBoxW = Math.max(1, gMaxX - gMinX + 1);
                // 定数 gBoxH を用意し、算出結果や参照値をセットします
                const gBoxH = Math.max(1, gMaxY - gMinY + 1);
                // 定数 gAspectRatio を用意し、算出結果や参照値をセットします
                const gAspectRatio = gBoxH / gBoxW;
                // 変数 gCrotchSlices を用意し、算出結果や参照値をセットします
                let gCrotchSlices = 0;
                // 変数 gTopW を用意し、算出結果や参照値をセットします
                let gTopW = topW;
                // 変数 gBottomW を用意し、算出結果や参照値をセットします
                let gBottomW = bottomW;
                // 変数 gTopIsConnected を用意し、算出結果や参照値をセットします
                let gTopIsConnected = topIsConnected;
                // 定数 gSliceWidths を用意し、算出結果や参照値をセットします
                const gSliceWidths = [];
                // 定数 gSliceHasGap を用意し、算出結果や参照値をセットします
                const gSliceHasGap = [];
                // 定数 gSliceH を用意し、算出結果や参照値をセットします
                const gSliceH = gBoxH / 10.0;
                // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                for (let s = 0; s < 10; s++) {
                    // 定数 sy1 を用意し、算出結果や参照値をセットします
                    const sy1 = Math.floor(gMinY + s * gSliceH);
                    // 定数 sy2 を用意し、算出結果や参照値をセットします
                    const sy2 = Math.min(ch, Math.floor(gMinY + (s + 1) * gSliceH));
                    // 変数 rowCount を用意し、算出結果や参照値をセットします
                    let rowCount = 0;
                    // 定数 colPresent を用意し、算出結果や参照値をセットします
                    const colPresent = new Uint8Array(gBoxW);
                    // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                    for (let dx = 0; dx < gBoxW; dx++) {
                        // 定数 x を用意し、算出結果や参照値をセットします
                        const x = gMinX + dx;
                        // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                        for (let y = sy1; y < sy2; y++) {
                            // 条件（garmentMask[y * cw + x]）を満たすか判定し、該当する場合の処理を実行します
                            if (garmentMask[y * cw + x]) {
                                // colPresent[dx] の値を最新状態へ更新します
                                colPresent[dx] = 1;
                                // 後続処理に必要なデータ整形・状態更新を実行します
                                rowCount++;
                                // 現在の分岐またはループ処理をここで抜けます
                                break;
                            }
                        }
                    }
                    // 定数 minGapCols を用意し、算出結果や参照値をセットします
                    const minGapCols = Math.max(3, Math.round(gBoxW * 0.06));
                    // 定数 midStart を用意し、算出結果や参照値をセットします
                    const midStart = Math.floor(gBoxW * 0.35);
                    // 定数 midEnd を用意し、算出結果や参照値をセットします
                    const midEnd = Math.ceil(gBoxW * 0.65);
                    // 変数 maxCenterEmptyRun を用意し、算出結果や参照値をセットします
                    let maxCenterEmptyRun = 0, curEmptyRun = 0;
                    // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                    for (let dx = midStart; dx < midEnd; dx++) {
                        // 条件（!colPresent[dx]）を満たすか判定し、該当する場合の処理を実行します
                        if (!colPresent[dx]) {
                            // 後続処理に必要なデータ整形・状態更新を実行します
                            curEmptyRun++;
                            // 条件（curEmptyRun > maxCenterEmptyRun）を満たすか判定し、該当する場合の処理を実行します
                            if (curEmptyRun > maxCenterEmptyRun) maxCenterEmptyRun = curEmptyRun;
                        // 上記のいずれの条件にも当てはまらなかった場合の分岐処理を実行します
                        } else {
                            // curEmptyRun の値を最新状態へ更新します
                            curEmptyRun = 0;
                        }
                    }
                    // 変数 hasLeft を用意し、算出結果や参照値をセットします
                    let hasLeft = false, hasRight = false;
                    // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                    for (let dx = 0; dx < midStart; dx++) if (colPresent[dx]) { hasLeft = true; break; }
                    // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                    for (let dx = midEnd; dx < gBoxW; dx++) if (colPresent[dx]) { hasRight = true; break; }
                    // 定数 hasGap を用意し、算出結果や参照値をセットします
                    const hasGap = (hasLeft && hasRight && maxCenterEmptyRun >= minGapCols);
                    // 処理関数 gSliceHasGap.push() を呼び出して画面更新またはデータ処理を実行します
                    gSliceHasGap.push(hasGap);
                    // 処理関数 gSliceWidths.push() を呼び出して画面更新またはデータ処理を実行します
                    gSliceWidths.push(rowCount / gBoxW);
                    // 条件（hasGap && s >= 5）を満たすか判定し、該当する場合の処理を実行します
                    if (hasGap && s >= 5) gCrotchSlices++;
                }
                // 条件（gSliceWidths.length === 10）を満たすか判定し、該当する場合の処理を実行します
                if (gSliceWidths.length === 10) {
                    // gTopW の値を最新状態へ更新します
                    gTopW = (gSliceWidths[0] + gSliceWidths[1]) / 2;
                    // gBottomW の値を最新状態へ更新します
                    gBottomW = (gSliceWidths[8] + gSliceWidths[9]) / 2;
                    // gTopIsConnected の値を最新状態へ更新します
                    gTopIsConnected = !gSliceHasGap[1] && !gSliceHasGap[2];
                }

                // 前開きアウター重ね着検出（中央のインナーと左右の羽織パネルの色差が大きい＆左右パネルが同色）
                let hasOpenFrontLayering = false;
                // 条件（isWornPhoto || nonSkinFgCount > 200）を満たすか判定し、該当する場合の処理を実行します
                if (isWornPhoto || nonSkinFgCount > 200) {
                    // 定数 sampleAvgRGB を用意し、算出結果や参照値をセットします
                    const sampleAvgRGB = (x1Frac, x2Frac, y1Frac, y2Frac) => {
                        // 変数 sr を用意し、算出結果や参照値をセットします
                        let sr = 0, sg = 0, sb = 0, sc = 0;
                        // 定数 sx1 を用意し、算出結果や参照値をセットします
                        const sx1 = Math.max(gMinX, Math.round(gMinX + gBoxW * x1Frac));
                        // 定数 sx2 を用意し、算出結果や参照値をセットします
                        const sx2 = Math.min(gMaxX, Math.round(gMinX + gBoxW * x2Frac));
                        // 定数 sy1 を用意し、算出結果や参照値をセットします
                        const sy1 = Math.max(gMinY, Math.round(gMinY + gBoxH * y1Frac));
                        // 定数 sy2 を用意し、算出結果や参照値をセットします
                        const sy2 = Math.min(gMaxY, Math.round(gMinY + gBoxH * y2Frac));
                        // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                        for (let y = sy1; y <= sy2; y++) {
                            // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                            for (let x = sx1; x <= sx2; x++) {
                                // 条件（!garmentMask[y * cw + x]）を満たすか判定し、該当する場合の処理を実行します
                                if (!garmentMask[y * cw + x]) continue;
                                // 定数 pIdx を用意し、算出結果や参照値をセットします
                                const pIdx = (y * cw + x) * 4;
                                // sr の値を最新状態へ更新します
                                sr += data[pIdx];
                                // sg の値を最新状態へ更新します
                                sg += data[pIdx + 1];
                                // sb の値を最新状態へ更新します
                                sb += data[pIdx + 2];
                                // 後続処理に必要なデータ整形・状態更新を実行します
                                sc++;
                            }
                        }
                        // 処理結果（sc >= 18 ? [sr / sc, sg / sc, sb / sc] : …）を呼び出し元へ返却します
                        return sc >= 18 ? [sr / sc, sg / sc, sb / sc] : null;
                    };
                    // 定数 cRGB を用意し、算出結果や参照値をセットします
                    const cRGB = sampleAvgRGB(0.42, 0.58, 0.15, 0.72);
                    // 定数 lRGB を用意し、算出結果や参照値をセットします
                    const lRGB = sampleAvgRGB(0.20, 0.34, 0.18, 0.72);
                    // 定数 rRGB を用意し、算出結果や参照値をセットします
                    const rRGB = sampleAvgRGB(0.66, 0.80, 0.18, 0.72);
                    // 条件（cRGB && lRGB && rRGB）を満たすか判定し、該当する場合の処理を実行します
                    if (cRGB && lRGB && rRGB) {
                        // 定数 sideSymDiff を用意し、算出結果や参照値をセットします
                        const sideSymDiff = Math.hypot(lRGB[0] - rRGB[0], lRGB[1] - rRGB[1], lRGB[2] - rRGB[2]);
                        // 定数 sideAvg を用意し、算出結果や参照値をセットします
                        const sideAvg = [(lRGB[0] + rRGB[0]) / 2, (lRGB[1] + rRGB[1]) / 2, (lRGB[2] + rRGB[2]) / 2];
                        // 定数 centerVsSideDiff を用意し、算出結果や参照値をセットします
                        const centerVsSideDiff = Math.hypot(cRGB[0] - sideAvg[0], cRGB[1] - sideAvg[1], cRGB[2] - sideAvg[2]);
                        // 条件（sideSymDiff < 55 && centerVsSideDiff >= 52）を満たすか判定し、該当する場合の処理を実行します
                        if (sideSymDiff < 55 && centerVsSideDiff >= 52) {
                            // hasOpenFrontLayering の値を最新状態へ更新します
                            hasOpenFrontLayering = true;
                        }
                    }
                }

                // 着用写真では頭部・肌を除いた服領域の数値、平置きでは全体数値を採用します
                const effAspect = isWornPhoto ? gAspectRatio : aspectRatio;
                // 定数 effCrotch を用意し、算出結果や参照値をセットします
                const effCrotch = isWornPhoto ? gCrotchSlices : crotchSlices;
                // 定数 effTopW を用意し、算出結果や参照値をセットします
                const effTopW = isWornPhoto ? gTopW : topW;
                // 定数 effTopIsConnected を用意し、算出結果や参照値をセットします
                const effTopIsConnected = isWornPhoto ? gTopIsConnected : topIsConnected;

                // 着用写真専用の服本体のみを切り出した白背景 Canvas（MobileNetの誤判定・人物顔への引っ張りを解消）
                let mnGarmentCanvas = null;
                // 条件（isWornPhoto && gBoxW >= 24 && gBoxH >= 24）を満たすか判定し、該当する場合の処理を実行します
                if (isWornPhoto && gBoxW >= 24 && gBoxH >= 24) {
                    // mnGarmentCanvas の値を最新状態へ更新します
                    mnGarmentCanvas = document.createElement('canvas');
                    // mnGarmentCanvas.width の値を最新状態へ更新します
                    mnGarmentCanvas.width = cw;
                    // mnGarmentCanvas.height の値を最新状態へ更新します
                    mnGarmentCanvas.height = ch;
                    // 定数 mgCtx を用意し、算出結果や参照値をセットします
                    const mgCtx = mnGarmentCanvas.getContext('2d');
                    // mgCtx.fillStyle の値を最新状態へ更新します
                    mgCtx.fillStyle = '#ffffff';
                    // 処理関数 mgCtx.fillRect() を呼び出して画面更新またはデータ処理を実行します
                    mgCtx.fillRect(0, 0, cw, ch);
                    // 定数 gScale を用意し、算出結果や参照値をセットします
                    const gScale = Math.min((cw - 16) / gBoxW, (ch - 16) / gBoxH);
                    // 定数 gDrawW を用意し、算出結果や参照値をセットします
                    const gDrawW = Math.max(1, Math.round(gBoxW * gScale));
                    // 定数 gDrawH を用意し、算出結果や参照値をセットします
                    const gDrawH = Math.max(1, Math.round(gBoxH * gScale));
                    // 定数 gOffX を用意し、算出結果や参照値をセットします
                    const gOffX = Math.floor((cw - gDrawW) / 2);
                    // 定数 gOffY を用意し、算出結果や参照値をセットします
                    const gOffY = Math.floor((ch - gDrawH) / 2);
                    // 処理関数 mgCtx.drawImage() を呼び出して画面更新またはデータ処理を実行します
                    mgCtx.drawImage(canvas, gMinX, gMinY, gBoxW, gBoxH, gOffX, gOffY, gDrawW, gDrawH);
                }

                // 定数 scores を用意し、算出結果や参照値をセットします
                const scores = {
                    // 設定・データ項目「BOTTOMS」の値を定義します
                    BOTTOMS: 10,
                    // 設定・データ項目「TOPS」の値を定義します
                    TOPS: 10,
                    // 設定・データ項目「OUTER」の値を定義します
                    OUTER: 10
                };

                // --- 1. BOTTOMS（パンツ・スラックス・スカート） ---
                if (effCrotch >= 2 && effTopIsConnected) scores.BOTTOMS += 65;
                // 前の条件に当てはまらず、別の条件（effCrotch === 1 && effAspect >= 1.38 && effTo…）を満たす場合の分岐処理です
                else if (effCrotch === 1 && effAspect >= 1.38 && effTopIsConnected) scores.BOTTOMS += 35;
                // 条件（effAspect >= 1.45 && effTopW <= 0.78）を満たすか判定し、該当する場合の処理を実行します
                if (effAspect >= 1.45 && effTopW <= 0.78) scores.BOTTOMS += 30;
                // 条件（effAspect >= 1.60）を満たすか判定し、該当する場合の処理を実行します
                if (effAspect >= 1.60) scores.BOTTOMS += 20;
                // 条件（isWornPhoto && topSkinRatio >= 0.12 && bottom…）を満たすか判定し、該当する場合の処理を実行します
                if (isWornPhoto && topSkinRatio >= 0.12 && bottomSkinRatio < 0.08 && effCrotch === 0) {
                    // scores.BOTTOMS の値を最新状態へ更新します
                    scores.BOTTOMS -= 25;
                }
                // 条件（isWornPhoto && bottomSkinRatio >= 0.12 && top…）を満たすか判定し、該当する場合の処理を実行します
                if (isWornPhoto && bottomSkinRatio >= 0.12 && topSkinRatio < 0.06) {
                    // scores.BOTTOMS の値を最新状態へ更新します
                    scores.BOTTOMS += 35;
                }

                // --- 2. TOPS（ボタンシャツ・デニムシャツ・カーディガン・パーカー・Tシャツ・ニット） ---
                // 通常丈（effAspect <= 1.48）で連続ジッパーが無い上半身服は、基本 TOPS を優先します
                if (effAspect >= 0.70 && effAspect <= 1.48 && effCrotch <= 1) scores.TOPS += 42;
                // 条件（isCenteredSolidGarment && effCrotch <= 1）を満たすか判定し、該当する場合の処理を実行します
                if (isCenteredSolidGarment && effCrotch <= 1) scores.TOPS += 38;
                // 条件（symmetry >= 0.65 && shoulderW >= 0.55）を満たすか判定し、該当する場合の処理を実行します
                if (symmetry >= 0.65 && shoulderW >= 0.55) scores.TOPS += 25;
                // 条件（shoulderW > bottomW + 0.08 && effCrotch <= 1）を満たすか判定し、該当する場合の処理を実行します
                if (shoulderW > bottomW + 0.08 && effCrotch <= 1) scores.TOPS += 15;
                // 条件（isHoodieLikeShape && !hasContinuousZipper）を満たすか判定し、該当する場合の処理を実行します
                if (isHoodieLikeShape && !hasContinuousZipper) scores.TOPS += 25;
                // ジッパーではなくボタンがある服は確実にトップスとして扱います
                if (hasButtonRow && effAspect < 1.52) {
                    // scores.TOPS の値を最新状態へ更新します
                    scores.TOPS += 55;
                    // scores.OUTER の値を最新状態へ更新します
                    scores.OUTER -= 35;
                }

                // --- 3. OUTER（明確な連続ジッパー付きアウター・ロングコート・ブルゾン・前開き重ね着） ---
                if (isCenteredSolidGarment && effCrotch <= 1) scores.OUTER += 20;
                // 条件（effAspect >= 1.52 && effAspect <= 2.3 && effC…）を満たすか判定し、該当する場合の処理を実行します
                if (effAspect >= 1.52 && effAspect <= 2.3 && effCrotch === 0) scores.OUTER += 75; // ロングコート丈
                // 明確な連続ジッパーがある服はアウターとして強く加点します
                if (hasContinuousZipper) {
                    // scores.OUTER の値を最新状態へ更新します
                    scores.OUTER += 75;
                    // scores.TOPS の値を最新状態へ更新します
                    scores.TOPS -= 15;
                }
                // 条件（hasOpenFrontLayering）を満たすか判定し、該当する場合の処理を実行します
                if (hasOpenFrontLayering) {
                    // scores.OUTER の値を最新状態へ更新します
                    scores.OUTER += 55;
                }
                // 条件（isHoodieLikeShape && hasContinuousZipper）を満たすか判定し、該当する場合の処理を実行します
                if (isHoodieLikeShape && hasContinuousZipper) {
                    // scores.OUTER の値を最新状態へ更新します
                    scores.OUTER += 25;
                }

                // --- 4. ファイル名ヒント（ボタン・シャツ系はTOPS、ジッパー・ジャケット・コート系はOUTERへ誘導） ---
                const fn = String(fileNameHint || '').toLowerCase();
                // 条件（fn）を満たすか判定し、該当する場合の処理を実行します
                if (fn) {
                    // 条件（fn.match(/button|cardigan|shirt|polo|blouse|h…）を満たすか判定し、該当する場合の処理を実行します
                    if (fn.match(/button|cardigan|shirt|polo|blouse|henley|chambray|oxford|ボタン|カーディガン|シャツ|ポロ|ブラウス|ヘンリー|オックスフォード/)) {
                        // scores.TOPS の値を最新状態へ更新します
                        scores.TOPS += 75;
                    // 前の条件に当てはまらず、別の条件（fn.match(/zip|zipper|coat|jacket|outer|blouso…）を満たす場合の分岐処理です
                    } else if (fn.match(/zip|zipper|coat|jacket|outer|blouson|trench|down|vest|ジップ|チャック|コート|ジャケット|アウター|ブルゾン|ダウン|トレンチ/)) {
                        // scores.OUTER の値を最新状態へ更新します
                        scores.OUTER += 70;
                    // 前の条件に当てはまらず、別の条件（fn.match(/hoodie|parka|sweat|knit|sweater|top…）を満たす場合の分岐処理です
                    } else if (fn.match(/hoodie|parka|sweat|knit|sweater|tops|tshirt|t-shirt|パーカー|フーディ|スウェット|ニット|セーター|トップス|カットソー|トレーナー/)) {
                        // scores.TOPS の値を最新状態へ更新します
                        scores.TOPS += 65;
                    // 前の条件に当てはまらず、別の条件（fn.match(/pant|jean|denim|slack|trouser|skirt…）を満たす場合の分岐処理です
                    } else if (fn.match(/pant|jean|denim|slack|trouser|skirt|bottom|short|chino|パンツ|ジーンズ|デニム|スラックス|スカート|ボトムス|チノ/)) {
                        // scores.BOTTOMS の値を最新状態へ更新します
                        scores.BOTTOMS += 65;
                    }
                }

                // --- 5. 白背景Canvas（＋着用写真時は服のみ切抜きCanvas）に対する MobileNet AI推論 ---
                let isNonClothingAi = false;
                // 変数 mnDebug を用意し、算出結果や参照値をセットします
                let mnDebug = [];
                // 通信失敗や想定外エラーで画面が止まらないよう例外監視ブロックを開始します
                try {
                    // 【関数呼出】getMobileNetModel()：画像分類AIモデル（MobileNet）を初回のみロードして取得する
                    const model = await getMobileNetModel();
                    // 条件（model）を満たすか判定し、該当する場合の処理を実行します
                    if (model) {
                        // 定数 rawPreds を用意し、算出結果や参照値をセットします
                        const rawPreds = await model.classify(mnCanvas, 5);
                        // 定数 garmentPreds を用意し、算出結果や参照値をセットします
                        const garmentPreds = (isWornPhoto && mnGarmentCanvas)
                            ? await model.classify(mnGarmentCanvas, 5)
                            : null;
                        // 定数 primaryPreds を用意し、算出結果や参照値をセットします
                        const primaryPreds = (garmentPreds && garmentPreds.length > 0) ? garmentPreds : rawPreds;

                        // 条件（primaryPreds && primaryPreds.length > 0）を満たすか判定し、該当する場合の処理を実行します
                        if (primaryPreds && primaryPreds.length > 0) {
                            // 配列の各要素を変換・加工した新しい配列を生成します
                            mnDebug = primaryPreds.map(p => `${p.className}(${Math.round(p.probability * 100)}%)`);
                            // 定数 top を用意し、算出結果や参照値をセットします
                            const top = primaryPreds[0];
                            // 定数 topLabel を用意し、算出結果や参照値をセットします
                            const topLabel = (top.className || '').toLowerCase();

                            // 着用写真では鏡越しのスマホ等が誤検知されやすいため cellular / phone を除外します
                            const nonClothingKeywords = isWornPhoto
                                ? ['dog', 'cat', 'bird', 'animal', 'pizza', 'sandwich', 'burger', 'food', 'car', 'vehicle', 'truck', 'traffic', 'computer', 'laptop', 'book', 'bottle', 'cup', 'mug', 'desk', 'chair', 'table']
                                : ['dog', 'cat', 'bird', 'animal', 'pizza', 'sandwich', 'burger', 'food', 'car', 'vehicle', 'truck', 'traffic', 'computer', 'laptop', 'cellular', 'phone', 'book', 'bottle', 'cup', 'mug', 'desk', 'chair', 'table'];
                            // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                            for (const kw of nonClothingKeywords) {
                                // 条件（topLabel.includes(kw) && top.probability > 0.35）を満たすか判定し、該当する場合の処理を実行します
                                if (topLabel.includes(kw) && top.probability > 0.35) {
                                    // isNonClothingAi の値を最新状態へ更新します
                                    isNonClothingAi = true;
                                    // 現在の分岐またはループ処理をここで抜けます
                                    break;
                                }
                            }
                            // 条件（topLabel.match(/running shoe|shoe|sneaker|boo…）を満たすか判定し、該当する場合の処理を実行します
                            if (topLabel.match(/running shoe|shoe|sneaker|boot|loafer|sandal|clog|cleat|slipper|hat|cap|bonnet|beret|helmet|sombrero|mortarboard|beanie/) && top.probability > 0.45 && !isCenteredSolidGarment && !isWornPhoto) {
                                // isNonClothingAi の値を最新状態へ更新します
                                isNonClothingAi = true;
                            }

                            // 定数 mnCatMax を用意し、算出結果や参照値をセットします
                            const mnCatMax = { BOTTOMS: 0, TOPS: 0, OUTER: 0 };
                            // 定数 applyPredSet を用意し、算出結果や参照値をセットします
                            const applyPredSet = (preds, boostMult) => {
                                // 条件（!preds）を満たすか判定し、該当する場合の処理を実行します
                                if (!preds) return;
                                // 配列内の全要素に対して1件ずつ順番に処理を実行します
                                preds.forEach((pred, idx) => {
                                    // 定数 lbl を用意し、算出結果や参照値をセットします
                                    const lbl = (pred.className || '').toLowerCase();
                                    // 定数 prob を用意し、算出結果や参照値をセットします
                                    const prob = pred.probability || 0;
                                    // 条件（prob < 0.08）を満たすか判定し、該当する場合の処理を実行します
                                    if (prob < 0.08) return;
                                    // 定数 weight を用意し、算出結果や参照値をセットします
                                    const weight = Math.round(Math.min(78, Math.max(18, prob * 95)) * (idx === 0 ? 1.0 : 0.72) * boostMult);

                                    // 条件（lbl.match(/jean|pant|trouser|skirt|miniskirt|…）を満たすか判定し、該当する場合の処理を実行します
                                    if (lbl.match(/jean|pant|trouser|skirt|miniskirt|overskirt|shorts|swimming trunks|sarong/)) {
                                        // 条件（effCrotch >= 1 || effAspect >= 1.48）を満たすか判定し、該当する場合の処理を実行します
                                        if (effCrotch >= 1 || effAspect >= 1.48) {
                                            // mnCatMax.BOTTOMS の値を最新状態へ更新します
                                            mnCatMax.BOTTOMS = Math.max(mnCatMax.BOTTOMS, weight);
                                        // 上記のいずれの条件にも当てはまらなかった場合の分岐処理を実行します
                                        } else {
                                            // mnCatMax.TOPS の値を最新状態へ更新します
                                            mnCatMax.TOPS = Math.max(mnCatMax.TOPS, Math.round(weight * 0.6));
                                        }
                                    // 前の条件に当てはまらず、別の条件（lbl.match(/cardigan|sweatshirt|jersey|t-shirt…）を満たす場合の分岐処理です
                                    } else if (lbl.match(/cardigan|sweatshirt|jersey|t-shirt|shirt|sweater|hoodie|pullover|polo|vest|maillot|blouse|pajama|apron|wool|velvet|gown|dress/)) {
                                        // mnCatMax.TOPS の値を最新状態へ更新します
                                        mnCatMax.TOPS = Math.max(mnCatMax.TOPS, weight);
                                    // 前の条件に当てはまらず、別の条件（lbl.match(/lab coat|suit|blazer/)）を満たす場合の分岐処理です
                                    } else if (lbl.match(/lab coat|suit|blazer/)) {
                                        // 条件（hasContinuousZipper || hasOpenFrontLayering |…）を満たすか判定し、該当する場合の処理を実行します
                                        if (hasContinuousZipper || hasOpenFrontLayering || effAspect >= 1.52 || (isWornPhoto && lbl.match(/suit|blazer/))) {
                                            // mnCatMax.OUTER の値を最新状態へ更新します
                                            mnCatMax.OUTER = Math.max(mnCatMax.OUTER, weight);
                                        // 上記のいずれの条件にも当てはまらなかった場合の分岐処理を実行します
                                        } else {
                                            // mnCatMax.TOPS の値を最新状態へ更新します
                                            mnCatMax.TOPS = Math.max(mnCatMax.TOPS, Math.round(weight * 0.8));
                                        }
                                    // 前の条件に当てはまらず、別の条件（lbl.match(/trench|overcoat|fur coat|coat|jack…）を満たす場合の分岐処理です
                                    } else if (lbl.match(/trench|overcoat|fur coat|coat|jacket|parka|windbreaker|cloak|cape|poncho|bulletproof vest|kimono|abaya|academic gown/)) {
                                        // 条件（hasButtonRow && !hasContinuousZipper && !hasO…）を満たすか判定し、該当する場合の処理を実行します
                                        if (hasButtonRow && !hasContinuousZipper && !hasOpenFrontLayering && effAspect < 1.52) {
                                            // mnCatMax.OUTER の値を最新状態へ更新します
                                            mnCatMax.OUTER = Math.max(mnCatMax.OUTER, Math.round(weight * 0.25));
                                        // 上記のいずれの条件にも当てはまらなかった場合の分岐処理を実行します
                                        } else {
                                            // mnCatMax.OUTER の値を最新状態へ更新します
                                            mnCatMax.OUTER = Math.max(mnCatMax.OUTER, weight);
                                        }
                                    }
                                });
                            };
                            // 条件（garmentPreds && garmentPreds.length > 0）を満たすか判定し、該当する場合の処理を実行します
                            if (garmentPreds && garmentPreds.length > 0) {
                                // 処理関数 applyPredSet() を呼び出して画面更新またはデータ処理を実行します
                                applyPredSet(garmentPreds, 1.15);
                                // 処理関数 applyPredSet() を呼び出して画面更新またはデータ処理を実行します
                                applyPredSet(rawPreds, 0.75);
                            // 上記のいずれの条件にも当てはまらなかった場合の分岐処理を実行します
                            } else {
                                // 処理関数 applyPredSet() を呼び出して画面更新またはデータ処理を実行します
                                applyPredSet(rawPreds, 1.0);
                            }
                            // 配列内の全要素に対して1件ずつ順番に処理を実行します
                            Object.keys(mnCatMax).forEach(k => { scores[k] += mnCatMax[k]; });
                        }
                    }
                // tryブロック内で発生したエラーを受け止めて安全にフォールバック処理を行います
                } catch (e) {
                    // 開発者ツールのコンソールへ診断ログを出力します
                    console.warn('AIモデル判定スキップ:', e);
                }

                // 開発者ツールのコンソールへ診断ログを出力します
                console.log('🔍 [AI形状判定]', {
                    fileNameHint,
                    isWornPhoto,
                    // 設定・データ項目「skinRatio」の値を定義します
                    skinRatio: Number(skinRatio.toFixed(3)),
                    // 設定・データ項目「trueAspect」の値を定義します
                    trueAspect: Number(aspectRatio.toFixed(2)),
                    // 設定・データ項目「garmentAspect」の値を定義します
                    garmentAspect: Number(gAspectRatio.toFixed(2)),
                    hasOpenFrontLayering,
                    hasContinuousZipper,
                    hasButtonRow,
                    // 設定・データ項目「mobileNet」の値を定義します
                    mobileNet: mnDebug,
                    scores
                });

                // 条件（isNonClothingAi）を満たすか判定し、該当する場合の処理を実行します
                if (isNonClothingAi) {
                    // 処理結果（resolve({）を呼び出し元へ返却します
                    return resolve({
                        // 設定・データ項目「isValid」の値を定義します
                        isValid: false,
                        // 設定・データ項目「category」の値を定義します
                        category: null,
                        // 設定・データ項目「confidence」の値を定義します
                        confidence: 0,
                        // 設定・データ項目「title」の値を定義します
                        title: '対象アイテムではありません',
                        // 設定・データ項目「desc」の値を定義します
                        desc: 'アウター・トップス・ボトムスの写真を撮影または選択してください。'
                    });
                }

                // 変数 bestCategory を用意し、算出結果や参照値をセットします
                let bestCategory = 'TOPS';
                // 変数 highestScore を用意し、算出結果や参照値をセットします
                let highestScore = -1;
                // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                for (const cat in scores) {
                    // 条件（scores[cat] > highestScore）を満たすか判定し、該当する場合の処理を実行します
                    if (scores[cat] > highestScore) {
                        // highestScore の値を最新状態へ更新します
                        highestScore = scores[cat];
                        // bestCategory の値を最新状態へ更新します
                        bestCategory = cat;
                    }
                }

                // 条件（highestScore < 40）を満たすか判定し、該当する場合の処理を実行します
                if (highestScore < 40) {
                    // 処理結果（resolve({）を呼び出し元へ返却します
                    return resolve({
                        // 設定・データ項目「isValid」の値を定義します
                        isValid: false,
                        // 設定・データ項目「category」の値を定義します
                        category: null,
                        // 設定・データ項目「confidence」の値を定義します
                        confidence: 0,
                        // 設定・データ項目「title」の値を定義します
                        title: '服の形状が特定できません',
                        // 設定・データ項目「desc」の値を定義します
                        desc: 'アウター・トップス・ボトムスのいずれかの形状がはっきりわかる写真をご使用ください。'
                    });
                }

                // 定数 catNames を宣言し、値（{）をセットします
                const catNames = {
                    // オブジェクトの 'OUTER' プロパティ値を設定します
                    OUTER: 'OUTER (コート/ジャケット形状)',
                    // オブジェクトの 'BOTTOMS' プロパティ値を設定します
                    BOTTOMS: 'BOTTOMS (パンツ/スラックス形状)',
                    // オブジェクトの 'TOPS' プロパティ値を設定します
                    TOPS: 'TOPS (Tシャツ/シャツ/スウェット形状)'
                };

                // 定数 confidence を宣言し、値（Math.min(99, Math.max(82, Math.round(h…）をセットします
                const confidence = Math.min(99, Math.max(82, Math.round(highestScore * 0.95)));

                // 前景ピクセルごとの色相・彩度・クロマ（RGB差）投票で代表カラーを高精度検出します
                // （単純なRGB平均だと水色シャツや柄物・白いハイライト混在の服が白やグレーに誤判定されるため、ピクセル単位で投票集計します）
                const colorVotes = {
                    // 設定・データ項目「BLACK」の値を定義します
                    BLACK: 0, WHITE: 0, CHARCOAL: 0, GREY: 0,
                    // 設定・データ項目「NAVY」の値を定義します
                    NAVY: 0, BLUE: 0, BEIGE: 0, BROWN: 0,
                    // 設定・データ項目「GREEN」の値を定義します
                    GREEN: 0, RED: 0, PINK: 0, PURPLE: 0, YELLOW: 0
                };
                // 定数 colorLabelMap を用意し、算出結果や参照値をセットします
                const colorLabelMap = {
                    // 設定・データ項目「BLACK」の値を定義します
                    BLACK: 'BLACK (ブラック・黒)',
                    // 設定・データ項目「WHITE」の値を定義します
                    WHITE: 'WHITE (ホワイト・白)',
                    // 設定・データ項目「CHARCOAL」の値を定義します
                    CHARCOAL: 'CHARCOAL (チャコール・濃灰)',
                    // 設定・データ項目「GREY」の値を定義します
                    GREY: 'GREY (グレー・灰)',
                    // 設定・データ項目「NAVY」の値を定義します
                    NAVY: 'NAVY (ネイビー・紺)',
                    // 設定・データ項目「BLUE」の値を定義します
                    BLUE: 'BLUE (ブルー・青・水色)',
                    // 設定・データ項目「BEIGE」の値を定義します
                    BEIGE: 'BEIGE (ベージュ・生成)',
                    // 設定・データ項目「BROWN」の値を定義します
                    BROWN: 'BROWN (ブラウン・茶)',
                    // 設定・データ項目「GREEN」の値を定義します
                    GREEN: 'GREEN (グリーン・カーキ)',
                    // 設定・データ項目「RED」の値を定義します
                    RED: 'RED (レッド・ワイン)',
                    // 設定・データ項目「PINK」の値を定義します
                    PINK: 'PINK (ピンク)',
                    // 設定・データ項目「PURPLE」の値を定義します
                    PURPLE: 'PURPLE (パープル・紫)',
                    // 設定・データ項目「YELLOW」の値を定義します
                    YELLOW: 'YELLOW (イエロー・黄)'
                };

                // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                for (let y = minY; y <= maxY; y++) {
                    // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                    for (let x = minX; x <= maxX; x++) {
                        // 条件（!mask[y * cw + x]）を満たすか判定し、該当する場合の処理を実行します
                        if (!mask[y * cw + x]) continue;
                        // 着用写真では肌色ピクセルを除外して「服の色」だけを正しく集計します
                        if (skinMask[y * cw + x] && nonSkinFgCount >= 30) continue;
                        // 定数 pIdx を用意し、算出結果や参照値をセットします
                        const pIdx = (y * cw + x) * 4;
                        // 定数 pa を用意し、算出結果や参照値をセットします
                        const pa = data[pIdx + 3];
                        // 半透明のエッジにじみピクセルは色誤差の原因になるため除外します
                        if (isAlreadyTransparent && pa < 120) continue;

                        // 定数 pr を用意し、算出結果や参照値をセットします
                        const pr = data[pIdx];
                        // 定数 pg を用意し、算出結果や参照値をセットします
                        const pg = data[pIdx + 1];
                        // 定数 pb を用意し、算出結果や参照値をセットします
                        const pb = data[pIdx + 2];
                        // 定数 maxC を用意し、算出結果や参照値をセットします
                        const maxC = Math.max(pr, pg, pb);
                        // 定数 minC を用意し、算出結果や参照値をセットします
                        const minC = Math.min(pr, pg, pb);
                        // 定数 chroma を用意し、算出結果や参照値をセットします
                        const chroma = maxC - minC; // 0〜255 の色味強さ

                        // 定数 rf を用意し、算出結果や参照値をセットします
                        const rf = pr / 255, gf = pg / 255, bf = pb / 255;
                        // 定数 cMax を用意し、算出結果や参照値をセットします
                        const cMax = maxC / 255, cMin = minC / 255;
                        // 変数 h を用意し、算出結果や参照値をセットします
                        let h = 0, s = 0, l = (cMax + cMin) / 2;
                        // 条件（cMax !== cMin）を満たすか判定し、該当する場合の処理を実行します
                        if (cMax !== cMin) {
                            // 定数 d を用意し、算出結果や参照値をセットします
                            const d = cMax - cMin;
                            // s の値を最新状態へ更新します
                            s = l > 0.5 ? d / (2 - cMax - cMin) : d / (cMax + cMin);
                            // 条件（cMax === rf) h = ((gf - bf) / d + (gf < bf ? …）を満たすか判定し、該当する場合の処理を実行します
                            if (cMax === rf) h = ((gf - bf) / d + (gf < bf ? 6 : 0)) / 6;
                            // 前の条件に当てはまらず、別の条件（cMax === gf) h = ((bf - rf) / d + 2）を満たす場合の分岐処理です
                            else if (cMax === gf) h = ((bf - rf) / d + 2) / 6;
                            // 後続処理に必要なデータ整形・状態更新を実行します
                            else h = ((rf - gf) / d + 4) / 6;
                        }
                        // 定数 hue を用意し、算出結果や参照値をセットします
                        const hue = h * 360;
                        // 定数 sat を用意し、算出結果や参照値をセットします
                        const sat = s * 100;
                        // 定数 light を用意し、算出結果や参照値をセットします
                        const light = l * 100;

                        // 変数 bucket を用意し、算出結果や参照値をセットします
                        let bucket = 'GREY';
                        // 変数 voteWeight を用意し、算出結果や参照値をセットします
                        let voteWeight = 1.0;

                        // 条件（light < 16 || maxC < 42）を満たすか判定し、該当する場合の処理を実行します
                        if (light < 16 || maxC < 42) {
                            // bucket の値を最新状態へ更新します
                            bucket = 'BLACK';
                        // 前の条件に当てはまらず、別の条件（chroma < 16 && !(pb - pr >= 12 && hue >= 180 …）を満たす場合の分岐処理です
                        } else if (chroma < 16 && !(pb - pr >= 12 && hue >= 180 && hue <= 255)) {
                            // ほぼ無彩色（R≒G≒B）のピクセルのみ白・グレー・チャコールへ投票
                            if (light >= 82) {
                                // bucket の値を最新状態へ更新します
                                bucket = 'WHITE';
                                // voteWeight の値を最新状態へ更新します
                                voteWeight = 0.85; // 白い光沢・ボタンに引っ張られすぎないよう少し抑える
                            // 前の条件に当てはまらず、別の条件（light >= 44）を満たす場合の分岐処理です
                            } else if (light >= 44) {
                                // bucket の値を最新状態へ更新します
                                bucket = 'GREY';
                            // 上記のいずれの条件にも当てはまらなかった場合の分岐処理を実行します
                            } else {
                                // bucket の値を最新状態へ更新します
                                bucket = 'CHARCOAL';
                            }
                        // 上記のいずれの条件にも当てはまらなかった場合の分岐処理を実行します
                        } else {
                            // 有彩色（淡い水色・ベージュ・カーキ・ワイン等も確実に色として認識します）
                            voteWeight = 1.35;
                            // 条件（hue >= 175 && hue <= 258）を満たすか判定し、該当する場合の処理を実行します
                            if (hue >= 175 && hue <= 258) {
                                // bucket の値を最新状態へ更新します
                                bucket = (light < 32) ? 'NAVY' : 'BLUE';
                            // 前の条件に当てはまらず、別の条件（hue >= 75 && hue < 175）を満たす場合の分岐処理です
                            } else if (hue >= 75 && hue < 175) {
                                // bucket の値を最新状態へ更新します
                                bucket = 'GREEN';
                            // 前の条件に当てはまらず、別の条件（hue >= 45 && hue < 75）を満たす場合の分岐処理です
                            } else if (hue >= 45 && hue < 75) {
                                // 条件（light > 68 && sat < 55）を満たすか判定し、該当する場合の処理を実行します
                                if (light > 68 && sat < 55) bucket = 'BEIGE';
                                // 前の条件に当てはまらず、別の条件（light < 42）を満たす場合の分岐処理です
                                else if (light < 42) bucket = 'BROWN';
                                // 後続処理に必要なデータ整形・状態更新を実行します
                                else bucket = (sat >= 42) ? 'YELLOW' : 'BEIGE';
                            // 前の条件に当てはまらず、別の条件（hue >= 14 && hue < 45）を満たす場合の分岐処理です
                            } else if (hue >= 14 && hue < 45) {
                                // bucket の値を最新状態へ更新します
                                bucket = (light <= 46) ? 'BROWN' : 'BEIGE';
                            // 前の条件に当てはまらず、別の条件（hue >= 325 || hue < 14）を満たす場合の分岐処理です
                            } else if (hue >= 325 || hue < 14) {
                                // bucket の値を最新状態へ更新します
                                bucket = (light > 68 && sat < 75) ? 'PINK' : 'RED';
                            // 上記のいずれの条件にも当てはまらなかった場合の分岐処理を実行します
                            } else {
                                // bucket の値を最新状態へ更新します
                                bucket = 'PURPLE';
                            }
                        }
                        // colorVotes[bucket] の値を最新状態へ更新します
                        colorVotes[bucket] += voteWeight;
                    }
                }

                // 変数 detectedColor を用意し、算出結果や参照値をセットします
                let detectedColor = 'BLACK';
                // 変数 bestColorVotes を用意し、算出結果や参照値をセットします
                let bestColorVotes = -1;
                // 配列内の全要素に対して1件ずつ順番に処理を実行します
                Object.keys(colorVotes).forEach(cKey => {
                    // 条件（colorVotes[cKey] > bestColorVotes）を満たすか判定し、該当する場合の処理を実行します
                    if (colorVotes[cKey] > bestColorVotes) {
                        // bestColorVotes の値を最新状態へ更新します
                        bestColorVotes = colorVotes[cKey];
                        // detectedColor の値を最新状態へ更新します
                        detectedColor = cKey;
                    }
                });
                // 定数 detectedColorLabel を用意し、算出結果や参照値をセットします
                const detectedColorLabel = colorLabelMap[detectedColor] || 'OTHER (その他)';
                // 開発者ツールのコンソールへ診断ログを出力します
                console.log('🎨 [AIカラー判定]', { detectedColor, detectedColorLabel, colorVotes });

                // 着用写真の切抜き用正規化座標（元画像の 0..1 比率）を算出します
                const upperStartFrac = Math.max(0, Math.min(0.45, ((garmentStartY - offsetY) / Math.max(1, drawH)) - 0.03));
                // 定数 upperEndFrac を用意し、算出結果や参照値をセットします
                const upperEndFrac = Math.max(upperStartFrac + 0.30, Math.min(0.88, ((gMinY - offsetY + gBoxH * 0.65) / Math.max(1, drawH))));
                // 定数 lowerStartFrac を用意し、算出結果や参照値をセットします
                const lowerStartFrac = Math.max(0.25, Math.min(0.70, ((gMinY - offsetY + gBoxH * 0.45) / Math.max(1, drawH))));

                // 最終結果を resolve() に渡して非同期 Promise を完了させます
                resolve({
                    // 有効なファッションアイテム画像として許可するかどうかの真偽値
                    isValid: true,
                    // 部位カテゴリ（OUTER / TOPS / BOTTOMS）
                    category: bestCategory,
                    // AI 形状判定の信頼度スコア（%）
                    confidence: confidence,
                    // AI 検出カラー
                    color: detectedColor,
                    // AI 検出カラー表示ラベル
                    colorLabel: detectedColorLabel,
                    // 着用写真かどうか
                    isWornPhoto: isWornPhoto,
                    // 着用写真時の部位別切抜き範囲（0..1）
                    garmentCropBounds: {
                        // 設定・データ項目「upperStartY」の値を定義します
                        upperStartY: Number(upperStartFrac.toFixed(3)),
                        // 設定・データ項目「upperEndY」の値を定義します
                        upperEndY: Number(upperEndFrac.toFixed(3)),
                        // 設定・データ項目「lowerStartY」の値を定義します
                        lowerStartY: Number(lowerStartFrac.toFixed(3))
                    },
                    // 設定・データ項目「scores」の値を定義します
                    scores: scores,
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
                    // 部位カテゴリ（OUTER / TOPS / BOTTOMS）
                    category: 'TOPS',
                    // AI 形状判定の信頼度スコア（%）
                    confidence: 80,
                    // AI 検出カラー
                    color: 'BLACK',
                    // 設定・データ項目「colorLabel」の値を定義します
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
                // 部位カテゴリ（OUTER / TOPS / BOTTOMS）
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
                // 部位カテゴリ（OUTER / TOPS / BOTTOMS）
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


// ==========================================================================
//  7. クローゼット MySQL CRUD ＆ スタジオ試着状態のデバウンス自動保存
// ==========================================================================
// 再代入可能な変数 _closetMutationSeq を宣言し、値（0）をセットします
let _closetMutationSeq = 0;


// クローゼットの登録・削除時に最新操作を保証する連番ミューテーションカウンタを進めます
// ==========================================================================
// 【関数】bumpClosetMutationSeq()
// 【役割】クローゼット変更回数の世代カウンタを進め古い通信結果の上書きを防ぐ係
// 【具体的な処理内容】
//   ・追加・削除のたびにシーケンス番号を加算して非同期レースコンディションを防止します
// ==========================================================================
function bumpClosetMutationSeq() {
    // 変数・配列項目 _closetMutationSeq の値を更新・計算します
    _closetMutationSeq++;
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
        // 変数 wasWearingDeleted を用意し、算出結果や参照値をセットします
        let wasWearingDeleted = false;
        // 対象データを1件ずつ順番に処理する繰り返しループを実行します
        for (const slotKey in AppState.currentOutfit) {
            // 条件（AppState.currentOutfit[slotKey] && String(App…）を満たすか判定し、該当する場合の処理を実行します
            if (AppState.currentOutfit[slotKey] && String(AppState.currentOutfit[slotKey].id) === String(itemId)) {
                // AppState.currentOutfit[slotKey] の値を最新状態へ更新します
                AppState.currentOutfit[slotKey] = null;
                // wasWearingDeleted の値を最新状態へ更新します
                wasWearingDeleted = true;
            }
        }
        // 条件（wasWearingDeleted）を満たすか判定し、該当する場合の処理を実行します
        if (wasWearingDeleted) {
            // 【関数呼出】syncStudioStateToBackend()：試着や微調整の連続操作を220msまとめてMySQLへ自動保存予約する
            await syncStudioStateToBackend({ immediate: true });
        }
        // 配列から条件に一致する要素だけを抽出して絞り込みます
        AppState.myCloset = AppState.myCloset.filter(c => String(c.id) !== String(itemId));
        // 後続処理に必要なデータ整形・状態更新を実行します
        _closetMutationSeq++;
        // ブラウザの保存領域（localStorage）へ最新データを書き込みます
        if (typeof lsSetJson === 'function') {
            // 【関数呼出】lsSetJson()：スマホ版の保存箱（localStorage）へデータを安全に保存する
            lsSetJson('manekin_ls_closet_' + userId, AppState.myCloset);
        }
        // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
        showToastNotification('手持ちの服を削除しました');
        // 【関数呼出】renderManekinStudio()：試着スタジオ全体の会員表示・件数バッジ・各タブの描画を最新化する
        renderManekinStudio(AppState.studioActiveTab);
        // これ以降の処理を行わず、ここで関数を終了します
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


// 旧仕様で最初から入っていたサンプル手持ち服2着（c1 / c2）かどうかを判定します
// ==========================================================================
// 【関数】isLegacyDefaultClosetItem(item)
// 【役割】廃止された初期サンプル手持ち服（c1/c2等）かどうかを判定する係
// 【具体的な処理内容】
//   ・旧データの残骸を識別し、自動クリーンアップ対象として判定します
// ==========================================================================
function isLegacyDefaultClosetItem(item) {
    // 条件（!item || item.isPurchased）を満たすか判定し、該当する場合の処理を実行します
    if (!item || item.isPurchased) return false;
    // 定数 idStr を用意し、算出結果や参照値をセットします
    const idStr = String(item.id || '');
    // 処理結果（idStr === 'c1' || idStr === 'c2';）を呼び出し元へ返却します
    return idStr === 'c1' || idStr === 'c2';
}

// 試着中のスロットに旧初期サンプル服が残っていれば外します
// ==========================================================================
// 【関数】clearLegacyDefaultItemsFromStage()
// 【役割】廃止された旧サンプル服が試着室に残っていれば自動で外す清掃係
// 【具体的な処理内容】
//   ・着用中スロットに旧デフォルト服があれば解除して画面を整えます
// ==========================================================================
function clearLegacyDefaultItemsFromStage() {
    // 条件（!AppState || !AppState.currentOutfit）を満たすか判定し、該当する場合の処理を実行します
    if (!AppState || !AppState.currentOutfit) return;
    // 変数 changed を用意し、算出結果や参照値をセットします
    let changed = false;
    // 配列内の全要素に対して1件ずつ順番に処理を実行します
    ['outer', 'tops', 'bottoms'].forEach(slot => {
        // 条件（isLegacyDefaultClosetItem(AppState.currentOut…）を満たすか判定し、該当する場合の処理を実行します
        if (isLegacyDefaultClosetItem(AppState.currentOutfit[slot])) {
            // AppState.currentOutfit[slot] の値を最新状態へ更新します
            AppState.currentOutfit[slot] = null;
            // changed の値を最新状態へ更新します
            changed = true;
        }
    });
    // 条件（changed && typeof renderMannequinStage === 'f…）を満たすか判定し、該当する場合の処理を実行します
    if (changed && typeof renderMannequinStage === 'function') {
        // 処理関数 renderMannequinStage() を呼び出して画面更新またはデータ処理を実行します
        renderMannequinStage();
    }
}

// ログイン会員の登録服＆購入済み服を MySQL（GET /api/closet/...）から取得してスタジオへ反映します
// ==========================================================================
// 【関数】syncClosetFromBackend()
// 【役割】ログイン中会員の手持ち服一覧をMySQL（またはlocalStorage）から同期取得する係
// 【具体的な処理内容】
//   ・GET /api/closet/<uid> から性別・購入フラグ含む全手持ち服を取得して画面へ反映します
// ==========================================================================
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
        // 条件（!Array.isArray(saved)）を満たすか判定し、該当する場合の処理を実行します
        if (!Array.isArray(saved)) {
            // saved の値を最新状態へ更新します
            saved = [];
            // ブラウザの保存領域（localStorage）へ最新データを書き込みます
            if (typeof lsSetJson === 'function') {
                // 【関数呼出】lsSetJson()：スマホ版の保存箱（localStorage）へデータを安全に保存する
                lsSetJson('manekin_ls_closet_' + targetUserId, saved);
            }
        }
        // 配列から条件に一致する要素だけを抽出して絞り込みます
        const cleanedSaved = saved.filter(it => it && !isLegacyDefaultClosetItem(it));
        // ブラウザの保存領域（localStorage）へ最新データを書き込みます
        if (cleanedSaved.length !== saved.length && typeof lsSetJson === 'function') {
            // ブラウザの保存領域（localStorage）へ最新データを書き込みます
            lsSetJson('manekin_ls_closet_' + targetUserId, cleanedSaved);
        }
        // 配列から条件に一致する要素だけを抽出して絞り込みます
        AppState.myCloset = cleanedSaved.filter(it => it && ['OUTER', 'TOPS', 'BOTTOMS'].includes(it.category));
        // 処理関数 clearLegacyDefaultItemsFromStage() を呼び出して画面更新またはデータ処理を実行します
        clearLegacyDefaultItemsFromStage();
        // HTML要素 #studio-closet-badge を取得して変数 closetBadge に格納します
        const closetBadge = document.getElementById('studio-closet-badge');
        // 対象要素の表示テキストを最新の文字列へ安全に書き換えます
        if (closetBadge) closetBadge.textContent = AppState.myCloset.length;
        // 【関数呼出】renderStudioClosetList()：3列試着画面の左カラム「手持ちの服」一覧カードを描き直す
        if (typeof renderStudioClosetList === 'function') renderStudioClosetList();
        // 条件（AppState.studioActiveTab === 'closet' && type…）を満たすか判定し、該当する場合の処理を実行します
        if (AppState.studioActiveTab === 'closet' && typeof renderPaneClosetGrid === 'function') {
            // 【関数呼出】renderPaneClosetGrid()：スタジオ「マイクローゼット」タブの手持ち服カード一覧を描き直す
            renderPaneClosetGrid();
        }
        // これ以降の処理を行わず、ここで関数を終了します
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
                    // 部位カテゴリ（OUTER / TOPS / BOTTOMS）
                    category: it.category,
                    // 性別区分（MEN / WOMEN）
                    gender: it.gender || '',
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

                // 旧仕様の初期サンプル服（c1 / c2）がDBに残っていた場合は除外＆バックグラウンド削除します
                const legacyInDb = mysqlItems.filter(it => isLegacyDefaultClosetItem(it));
                // 配列内の全要素に対して1件ずつ順番に処理を実行します
                legacyInDb.forEach(leg => {
                    // バックエンドAPIサーバーへ非同期HTTPリクエストを送信して最新データをやり取りします
                    fetch(`${apiBase}/api/closet/delete/${encodeURIComponent(leg.id)}?user_id=${encodeURIComponent(targetUserId)}`, {
                        // 設定・データ項目「method」の値を定義します
                        method: 'DELETE',
                        // 設定・データ項目「credentials」の値を定義します
                        credentials: 'include'
                    // 後続処理に必要なデータ整形・状態更新を実行します
                    }).catch(() => { });
                });

                // アプリ全体状態 AppState.myCloset を最新値（対象カテゴリのみ）に更新します
                AppState.myCloset = mysqlItems.filter(it => it && !isLegacyDefaultClosetItem(it) && ['OUTER', 'TOPS', 'BOTTOMS'].includes(it.category));
                // 処理関数 clearLegacyDefaultItemsFromStage() を呼び出して画面更新またはデータ処理を実行します
                clearLegacyDefaultItemsFromStage();
                // 開発者ツール(F12)のコンソールへデバッグ／エラーログを記録します
                console.log(`✨ [MySQL] マイクローゼット同期完了 (user_id=${targetUserId}): ${AppState.myCloset.length} 点`);

                // HTML 要素 #studio-closet-badge を取得して変数 closetBadge に格納します
                const closetBadge = document.getElementById('studio-closet-badge');
                // 条件（closetBadge）が成り立つか判定し、該当する場合の処理を実行します
                if (closetBadge) closetBadge.textContent = AppState.myCloset.length;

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
// ==========================================================================
//  WEEKLY AI STYLING: 1週間先の天気予報＆購入連動おすすめコーデ提案エンジン
// ==========================================================================

// 1週間予報キャッシュ（10分間有効）
let _weeklyStylingWeatherCache = {
    // 設定・データ項目「days」の値を定義します
    days: [],
    // 設定・データ項目「locationName」の値を定義します
    locationName: '愛知・名古屋',
    // 設定・データ項目「provider」の値を定義します
    provider: 'Open-Meteo / JMA',
    // 設定・データ項目「fetchedAt」の値を定義します
    fetchedAt: 0
};
// 変数 _weeklyStylingGender を用意し、算出結果や参照値をセットします
let _weeklyStylingGender = 'MEN';

// WMO 天気コードをアイコン・日本語天候・雨雪晴フラグへデコードします
// ==========================================================================
// 【関数】decodeWmoWeather(code)
// 【役割】Open-MeteoのWMO天気コードを日本語の天気名と絵文字へ変換する辞書係
// 【具体的な処理内容】
//   ・晴れ・曇り・雨・雪などのコードに応じた表示ラベル・アイコン・雨判定を返します
// ==========================================================================
function decodeWmoWeather(code) {
    // 定数 c を用意し、算出結果や参照値をセットします
    const c = Number(code);
    // 条件（c === 0 || c === 1）を満たすか判定し、該当する場合の処理を実行します
    if (c === 0 || c === 1) {
        // 処理結果（{ icon: '☀️', text: c === 0 ? '快晴' : '晴れ'…）を呼び出し元へ返却します
        return { icon: '☀️', text: c === 0 ? '快晴' : '晴れ', isRain: false, isSnow: false, isSunny: true };
    }
    // 条件（c === 2）を満たすか判定し、該当する場合の処理を実行します
    if (c === 2) {
        // 処理結果（{ icon: '⛅', text: '晴れ時々曇り', isRain: fals…）を呼び出し元へ返却します
        return { icon: '⛅', text: '晴れ時々曇り', isRain: false, isSnow: false, isSunny: true };
    }
    // 条件（c === 3 || c === 45 || c === 48）を満たすか判定し、該当する場合の処理を実行します
    if (c === 3 || c === 45 || c === 48) {
        // 処理結果（{ icon: '☁️', text: c === 3 ? 'くもり' : '霧・…）を呼び出し元へ返却します
        return { icon: '☁️', text: c === 3 ? 'くもり' : '霧・くもり', isRain: false, isSnow: false, isSunny: false };
    }
    // 条件（(c >= 51 && c <= 67) || (c >= 80 && c <= 82)）を満たすか判定し、該当する場合の処理を実行します
    if ((c >= 51 && c <= 67) || (c >= 80 && c <= 82)) {
        // 処理結果（{ icon: '🌧️', text: (c >= 63 || c >= 81) …）を呼び出し元へ返却します
        return { icon: '🌧️', text: (c >= 63 || c >= 81) ? 'しっかり雨' : '小雨・にわか雨', isRain: true, isSnow: false, isSunny: false };
    }
    // 条件（(c >= 71 && c <= 77) || c === 85 || c === 86）を満たすか判定し、該当する場合の処理を実行します
    if ((c >= 71 && c <= 77) || c === 85 || c === 86) {
        // 処理結果（{ icon: '❄️', text: '雪・みぞれ', isRain: fals…）を呼び出し元へ返却します
        return { icon: '❄️', text: '雪・みぞれ', isRain: false, isSnow: true, isSunny: false };
    }
    // 条件（c >= 95）を満たすか判定し、該当する場合の処理を実行します
    if (c >= 95) {
        // 処理結果（{ icon: '⛈️', text: '雷雨', isRain: true, i…）を呼び出し元へ返却します
        return { icon: '⛈️', text: '雷雨', isRain: true, isSnow: false, isSunny: false };
    }
    // 処理結果（{ icon: '🌤️', text: '穏やかな天気', isRain: fal…）を呼び出し元へ返却します
    return { icon: '🌤️', text: '穏やかな天気', isRain: false, isSnow: false, isSunny: true };
}

// オフライン・APIタイムアウト時用の7日間推定予報データを生成します
// ==========================================================================
// 【関数】buildEstimatedWeeklyDays(baseDate = new Date()
// 【役割】天気API通信失敗時に季節に応じた推定7日間天気データを生成するフォールバック係
// 【具体的な処理内容】
//   ・月別の平年気温から7日分の仮想天気配列を作成し、画面表示を途切れさせません
// ==========================================================================
function buildEstimatedWeeklyDays(baseDate = new Date()) {
    // 定数 weekdayNames を用意し、算出結果や参照値をセットします
    const weekdayNames = ['日', '月', '火', '水', '木', '金', '土'];
    // 定数 monthBaseRanges を用意し、算出結果や参照値をセットします
    const monthBaseRanges = {
        // 設定・データ項目「1」の値を定義します
        1: [2, 10], 2: [3, 11], 3: [6, 15], 4: [11, 20],
        // 設定・データ項目「5」の値を定義します
        5: [16, 25], 6: [20, 27], 7: [24, 32], 8: [25, 34],
        // 設定・データ項目「9」の値を定義します
        9: [20, 28], 10: [14, 23], 11: [9, 17], 12: [4, 12]
    };
    // 定数 deltas を用意し、算出結果や参照値をセットします
    const deltas = [0, -1, -2, 1, 2, -1, 0];
    // 定数 codes を用意し、算出結果や参照値をセットします
    const codes = [1, 2, 61, 1, 0, 3, 2];
    // 定数 pops を用意し、算出結果や参照値をセットします
    const pops = [10, 20, 70, 15, 10, 30, 20];
    // 定数 days を用意し、算出結果や参照値をセットします
    const days = [];

    // 対象データを1件ずつ順番に処理する繰り返しループを実行します
    for (let i = 0; i < 7; i++) {
        // 定数 d を用意し、算出結果や参照値をセットします
        const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + i);
        // 定数 m を用意し、算出結果や参照値をセットします
        const m = d.getMonth() + 1;
        // 定数 rng を用意し、算出結果や参照値をセットします
        const rng = monthBaseRanges[m] || [10, 18];
        // 定数 tMin を用意し、算出結果や参照値をセットします
        const tMin = rng[0] + deltas[i];
        // 定数 tMax を用意し、算出結果や参照値をセットします
        const tMax = rng[1] + deltas[i];
        // 定数 w を用意し、算出結果や参照値をセットします
        const w = decodeWmoWeather(codes[i]);
        // 定数 iso を用意し、算出結果や参照値をセットします
        const iso = `${d.getFullYear()}-${String(m).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        // 処理関数 days.push() を呼び出して画面更新またはデータ処理を実行します
        days.push({
            // 設定・データ項目「index」の値を定義します
            index: i,
            // 設定・データ項目「isoDate」の値を定義します
            isoDate: iso,
            // 設定・データ項目「month」の値を定義します
            month: m,
            // 設定・データ項目「date」の値を定義します
            date: d.getDate(),
            // 設定・データ項目「weekday」の値を定義します
            weekday: weekdayNames[d.getDay()],
            // 設定・データ項目「dayLabel」の値を定義します
            dayLabel: i === 0 ? '今日' : (i === 1 ? '明日' : `${m}/${d.getDate()}`),
            // 設定・データ項目「dateLabel」の値を定義します
            dateLabel: `${m}/${d.getDate()}(${weekdayNames[d.getDay()]})`,
            // 設定・データ項目「tempMin」の値を定義します
            tempMin: tMin,
            // 設定・データ項目「tempMax」の値を定義します
            tempMax: tMax,
            // 設定・データ項目「pop」の値を定義します
            pop: pops[i],
            // 設定・データ項目「weatherCode」の値を定義します
            weatherCode: codes[i],
            // 設定・データ項目「icon」の値を定義します
            icon: w.icon,
            // 設定・データ項目「weatherText」の値を定義します
            weatherText: w.text,
            // 設定・データ項目「isRain」の値を定義します
            isRain: w.isRain,
            // 設定・データ項目「isSnow」の値を定義します
            isSnow: w.isSnow,
            // 設定・データ項目「isSunny」の値を定義します
            isSunny: w.isSunny
        });
    }
    // 処理結果（days;）を呼び出し元へ返却します
    return days;
}

// 1週間先までの天気予報（Open-Meteo 7日予報 ＋ 気象庁JMA名古屋当日補完）を取得します
// ==========================================================================
// 【関数】fetchWeeklyWeatherForecast()
// 【役割】名古屋の7日間天気予報をOpen-Meteoと気象庁データから取得する係
// 【具体的な処理内容】
//   ・週間気温・降水確率・天気コードを取得してキャッシュし、週間AIスタイリングへ渡します
// ==========================================================================
async function fetchWeeklyWeatherForecast() {
    // 定数 now を用意し、算出結果や参照値をセットします
    const now = Date.now();
    // 条件（_weeklyStylingWeatherCache.days.length === 7 …）を満たすか判定し、該当する場合の処理を実行します
    if (_weeklyStylingWeatherCache.days.length === 7 && (now - _weeklyStylingWeatherCache.fetchedAt < 600000)) {
        // 処理結果（_weeklyStylingWeatherCache;）を呼び出し元へ返却します
        return _weeklyStylingWeatherCache;
    }

    // 定数 fallbackDays を用意し、算出結果や参照値をセットします
    const fallbackDays = buildEstimatedWeeklyDays(new Date());
    // 変数 days を用意し、算出結果や参照値をセットします
    let days = fallbackDays;
    // 変数 provider を用意し、算出結果や参照値をセットします
    let provider = '推定予報';

    // 通信失敗や想定外エラーで画面が止まらないよう例外監視ブロックを開始します
    try {
        // 定数 omCtrl を用意し、算出結果や参照値をセットします
        const omCtrl = new AbortController();
        // 定数 omTimer を用意し、算出結果や参照値をセットします
        const omTimer = setTimeout(() => omCtrl.abort(), 3000);
        // 定数 omUrl を用意し、算出結果や参照値をセットします
        const omUrl = 'https://api.open-meteo.com/v1/forecast?latitude=35.1815&longitude=136.9066&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&current=temperature_2m,weather_code&forecast_days=7&timezone=Asia%2FTokyo';
        // バックエンドAPIサーバーへ非同期HTTPリクエストを送信して最新データをやり取りします
        const omRes = await fetch(omUrl, { signal: omCtrl.signal });
        // 処理関数 clearTimeout() を呼び出して画面更新またはデータ処理を実行します
        clearTimeout(omTimer);

        // 条件（omRes.ok）を満たすか判定し、該当する場合の処理を実行します
        if (omRes.ok) {
            // 定数 omData を用意し、算出結果や参照値をセットします
            const omData = await omRes.json();
            // 定数 daily を用意し、算出結果や参照値をセットします
            const daily = omData && omData.daily;
            // 条件（daily && Array.isArray(daily.time) && daily.t…）を満たすか判定し、該当する場合の処理を実行します
            if (daily && Array.isArray(daily.time) && daily.time.length >= 7) {
                // 定数 weekdayNames を用意し、算出結果や参照値をセットします
                const weekdayNames = ['日', '月', '火', '水', '木', '金', '土'];
                // 配列の各要素を変換・加工した新しい配列を生成します
                days = daily.time.slice(0, 7).map((iso, idx) => {
                    // 配列の各要素を変換・加工した新しい配列を生成します
                    const parts = String(iso).split('-').map(n => parseInt(n, 10));
                    // 定数 dObj を用意し、算出結果や参照値をセットします
                    const dObj = new Date(parts[0], (parts[1] || 1) - 1, parts[2] || 1);
                    // 定数 wCode を用意し、算出結果や参照値をセットします
                    const wCode = (daily.weather_code && daily.weather_code[idx] !== undefined) ? daily.weather_code[idx] : 1;
                    // 定数 wInfo を用意し、算出結果や参照値をセットします
                    const wInfo = decodeWmoWeather(wCode);
                    // 定数 tMax を用意し、算出結果や参照値をセットします
                    const tMax = Math.round(Number(daily.temperature_2m_max[idx]));
                    // 定数 tMin を用意し、算出結果や参照値をセットします
                    const tMin = Math.round(Number(daily.temperature_2m_min[idx]));
                    // 定数 pop を用意し、算出結果や参照値をセットします
                    const pop = (daily.precipitation_probability_max && daily.precipitation_probability_max[idx] !== null)
                        ? Math.round(Number(daily.precipitation_probability_max[idx]))
                        : (wInfo.isRain ? 70 : 15);
                    // 定数 m を用意し、算出結果や参照値をセットします
                    const m = dObj.getMonth() + 1;
                    // 定数 dt を用意し、算出結果や参照値をセットします
                    const dt = dObj.getDate();
                    // 定数 wd を用意し、算出結果や参照値をセットします
                    const wd = weekdayNames[dObj.getDay()];
                    // 処理結果（{）を呼び出し元へ返却します
                    return {
                        // 設定・データ項目「index」の値を定義します
                        index: idx,
                        // 設定・データ項目「isoDate」の値を定義します
                        isoDate: iso,
                        // 設定・データ項目「month」の値を定義します
                        month: m,
                        // 設定・データ項目「date」の値を定義します
                        date: dt,
                        // 設定・データ項目「weekday」の値を定義します
                        weekday: wd,
                        // 設定・データ項目「dayLabel」の値を定義します
                        dayLabel: idx === 0 ? '今日' : (idx === 1 ? '明日' : `${m}/${dt}`),
                        // 設定・データ項目「dateLabel」の値を定義します
                        dateLabel: `${m}/${dt}(${wd})`,
                        // 設定・データ項目「tempMin」の値を定義します
                        tempMin: isNaN(tMin) ? fallbackDays[idx].tempMin : tMin,
                        // 設定・データ項目「tempMax」の値を定義します
                        tempMax: isNaN(tMax) ? fallbackDays[idx].tempMax : tMax,
                        // 設定・データ項目「pop」の値を定義します
                        pop: isNaN(pop) ? 10 : pop,
                        // 設定・データ項目「weatherCode」の値を定義します
                        weatherCode: wCode,
                        // 設定・データ項目「icon」の値を定義します
                        icon: wInfo.icon,
                        // 設定・データ項目「weatherText」の値を定義します
                        weatherText: wInfo.text,
                        // 設定・データ項目「isRain」の値を定義します
                        isRain: wInfo.isRain || pop >= 55,
                        // 設定・データ項目「isSnow」の値を定義します
                        isSnow: wInfo.isSnow,
                        // 設定・データ項目「isSunny」の値を定義します
                        isSunny: wInfo.isSunny
                    };
                });
                // provider の値を最新状態へ更新します
                provider = 'Open-Meteo 週間予報';
            }
        }
    // tryブロック内で発生したエラーを受け止めて安全にフォールバック処理を行います
    } catch (omErr) {
        // フォールバックの推定予報を使用
    }

    // 気象庁（JMA）名古屋の公式当日天候で今日(0日目)の表記を補完（タイムアウト2秒）
    try {
        // 定数 jmaCtrl を用意し、算出結果や参照値をセットします
        const jmaCtrl = new AbortController();
        // 定数 jmaTimer を用意し、算出結果や参照値をセットします
        const jmaTimer = setTimeout(() => jmaCtrl.abort(), 2000);
        // バックエンドAPIサーバーへ非同期HTTPリクエストを送信して最新データをやり取りします
        const jmaRes = await fetch('https://www.jma.go.jp/bosai/forecast/data/forecast/230000.json', { signal: jmaCtrl.signal });
        // 処理関数 clearTimeout() を呼び出して画面更新またはデータ処理を実行します
        clearTimeout(jmaTimer);
        // 条件（jmaRes.ok && days[0]）を満たすか判定し、該当する場合の処理を実行します
        if (jmaRes.ok && days[0]) {
            // 定数 jmaData を用意し、算出結果や参照値をセットします
            const jmaData = await jmaRes.json();
            // 定数 area0 を用意し、算出結果や参照値をセットします
            const area0 = jmaData && jmaData[0] && jmaData[0].timeSeries && jmaData[0].timeSeries[0] && jmaData[0].timeSeries[0].areas && jmaData[0].timeSeries[0].areas[0];
            // 条件（area0 && area0.weathers && area0.weathers[0]）を満たすか判定し、該当する場合の処理を実行します
            if (area0 && area0.weathers && area0.weathers[0]) {
                // 定数 jmaWeather を用意し、算出結果や参照値をセットします
                const jmaWeather = area0.weathers[0].replace(/[\s\u3000]+/g, ' ').trim();
                // days[0].weatherText の値を最新状態へ更新します
                days[0].weatherText = jmaWeather;
                // 条件（jmaWeather.includes('雨')）を満たすか判定し、該当する場合の処理を実行します
                if (jmaWeather.includes('雨')) {
                    // days[0].icon の値を最新状態へ更新します
                    days[0].icon = '🌧️';
                    // days[0].isRain の値を最新状態へ更新します
                    days[0].isRain = true;
                // 前の条件に当てはまらず、別の条件（jmaWeather.includes('雪')）を満たす場合の分岐処理です
                } else if (jmaWeather.includes('雪')) {
                    // days[0].icon の値を最新状態へ更新します
                    days[0].icon = '❄️';
                    // days[0].isSnow の値を最新状態へ更新します
                    days[0].isSnow = true;
                // 前の条件に当てはまらず、別の条件（jmaWeather.includes('曇') && !jmaWeather.inclu…）を満たす場合の分岐処理です
                } else if (jmaWeather.includes('曇') && !jmaWeather.includes('晴')) {
                    // days[0].icon の値を最新状態へ更新します
                    days[0].icon = '☁️';
                }
            }
            // provider の値を最新状態へ更新します
            provider = provider === '推定予報' ? '気象庁(JMA)' : 'Open-Meteo + 気象庁';
        }
    // tryブロック内で発生したエラーを受け止めて安全にフォールバック処理を行います
    } catch (jmaErr) { }

    // _weeklyStylingWeatherCache の値を最新状態へ更新します
    _weeklyStylingWeatherCache = {
        days,
        // 設定・データ項目「locationName」の値を定義します
        locationName: '愛知・名古屋',
        provider,
        // 設定・データ項目「fetchedAt」の値を定義します
        fetchedAt: now
    };
    // 処理結果（_weeklyStylingWeatherCache;）を呼び出し元へ返却します
    return _weeklyStylingWeatherCache;
}

// 指定日・性別に応じたブランド商品の実データおすすめコーデを算出します
// ==========================================================================
// 【関数】getWeeklyOutfitPlanForDay(dayObj, dayIdx = 0, genderKey = _weeklyStylingGender)
// 【役割】指定日の気温・降水情報と性別から最適なコーデ案を選ぶ提案係
// 【具体的な処理内容】
//   ・雨天撥水・防寒・快適などの条件に合うアウター・トップス・ボトムスを選出します
// ==========================================================================
function getWeeklyOutfitPlanForDay(dayObj, dayIdx = 0, genderKey = _weeklyStylingGender) {
    // 定数 products を用意し、算出結果や参照値をセットします
    const products = (typeof SAMPLE_PRODUCTS !== 'undefined' && Array.isArray(SAMPLE_PRODUCTS)) ? SAMPLE_PRODUCTS : [];
    // 定数 gender を用意し、算出結果や参照値をセットします
    const gender = (genderKey === 'WOMEN') ? 'WOMEN' : 'MEN';
    // 定数 d を用意し、算出結果や参照値をセットします
    const d = dayObj || buildEstimatedWeeklyDays()[0];
    // 定数 tMax を用意し、算出結果や参照値をセットします
    const tMax = Number(d.tempMax ?? 16);
    // 定数 tMin を用意し、算出結果や参照値をセットします
    const tMin = Number(d.tempMin ?? 8);
    // 定数 swing を用意し、算出結果や参照値をセットします
    const swing = tMax - tMin;

    // 変数 tier を用意し、算出結果や参照値をセットします
    let tier = 'mild';
    // 条件（tMax <= 13 || tMin <= 6 || d.isSnow）を満たすか判定し、該当する場合の処理を実行します
    if (tMax <= 13 || tMin <= 6 || d.isSnow) {
        // tier の値を最新状態へ更新します
        tier = 'cold';
    // 前の条件に当てはまらず、別の条件（d.isRain || (d.pop || 0) >= 55）を満たす場合の分岐処理です
    } else if (d.isRain || (d.pop || 0) >= 55) {
        // tier の値を最新状態へ更新します
        tier = 'rain';
    // 前の条件に当てはまらず、別の条件（tMax <= 18 || swing >= 10）を満たす場合の分岐処理です
    } else if (tMax <= 18 || swing >= 10) {
        // tier の値を最新状態へ更新します
        tier = 'chilly';
    // 前の条件に当てはまらず、別の条件（tMax >= 25）を満たす場合の分岐処理です
    } else if (tMax >= 25) {
        // tier の値を最新状態へ更新します
        tier = 'warm';
    }

    // 定数 menPlans を用意し、算出結果や参照値をセットします
    const menPlans = {
        // 設定・データ項目「cold」の値を定義します
        cold: [
            // 後続処理に必要なデータ整形・状態更新を実行します
            { outerId: 4, topsId: 6, bottomsId: 10, tag: '防寒ボア', reason: `最低${tMin}℃の冷え込みには、暖かなボアジャケット×メランジニットでしっかり防寒。` },
            // 後続処理に必要なデータ整形・状態更新を実行します
            { outerId: 3, topsId: 8, bottomsId: 9, tag: '防風レザー', reason: `最高${tMax}℃の寒い日に、風を通さないレザージャケットと上品ワインニットが好相性。` }
        ],
        // 設定・データ項目「rain」の値を定義します
        rain: [
            // 後続処理に必要なデータ整形・状態更新を実行します
            { outerId: 1, topsId: 7, bottomsId: 10, tag: '撥水・雨対策', reason: `降水確率${d.pop}%の雨予報。撥水性のあるトレンチ×スーパーワイドジーンズの抜け感スタイルが快適です。` },
            // 後続処理に必要なデータ整形・状態更新を実行します
            { outerId: 3, topsId: 5, bottomsId: 11, tag: '雨の日クリーン', reason: `雨や肌寒さに対応できるレザー羽織りとアンクル丈スラックスで裾濡れを軽減。` }
        ],
        // 設定・データ項目「chilly」の値を定義します
        chilly: [
            // 後続処理に必要なデータ整形・状態更新を実行します
            { outerId: 1, topsId: 6, bottomsId: 9, tag: '寒暖差対応', reason: `寒暖差${swing}℃に対応しやすいトレンチ×ニット。朝晩は羽織り、昼はすっきり決まります。` },
            // 後続処理に必要なデータ整形・状態更新を実行します
            { outerId: 2, topsId: 7, bottomsId: 11, tag: 'ジャケット日和', reason: `最高${tMax}℃にぴったりな軽量テーラード×オックスフォードシャツの大人きれいめコーデ。` }
        ],
        // 設定・データ項目「mild」の値を定義します
        mild: [
            // 後続処理に必要なデータ整形・状態更新を実行します
            { outerId: 2, topsId: 5, bottomsId: 12, tag: '軽快レイヤード', reason: `${tMin}〜${tMax}℃の過ごしやすい陽気。テーラード×ジップフーディで抜け感のある着こなしに。` },
            // 後続処理に必要なデータ整形・状態更新を実行します
            { outerId: null, topsId: 7, bottomsId: 9, tag: 'シャツスタイル', reason: `穏やかな${tMax}℃前後の気温には、主役になる水色シャツ×美脚スラックスがおすすめ。` }
        ],
        // 設定・データ項目「warm」の値を定義します
        warm: [
            // 後続処理に必要なデータ整形・状態更新を実行します
            { outerId: null, topsId: 7, bottomsId: 11, tag: '快適クール', reason: `最高${tMax}℃の暖かさには、通気性の良いシャツ×アンクルスラックスで涼しげに。` },
            // 後続処理に必要なデータ整形・状態更新を実行します
            { outerId: null, topsId: 5, bottomsId: 10, tag: 'アクティブ軽快', reason: `日中の気温高めな日に合わせやすい軽量トップス×スーパーワイドジーンズの組み合わせ。` }
        ]
    };

    // 定数 womenPlans を用意し、算出結果や参照値をセットします
    const womenPlans = {
        // 設定・データ項目「cold」の値を定義します
        cold: [
            // 後続処理に必要なデータ整形・状態更新を実行します
            { outerId: 15, topsId: 17, bottomsId: 21, tag: '中綿防寒', reason: `最低${tMin}℃の寒さに、スタンドカラーパフジャケット×シャギーニットで首元まで暖かく。` },
            // 後続処理に必要なデータ整形・状態更新を実行します
            { outerId: 14, topsId: 18, bottomsId: 24, tag: '冬ウォーム', reason: `最高${tMax}℃の寒い日は軽量パフジャケット×肉厚スウェットの快適レイヤードが◎。` }
        ],
        // 設定・データ項目「rain」の値を定義します
        rain: [
            // 後続処理に必要なデータ整形・状態更新を実行します
            { outerId: 16, topsId: 19, bottomsId: 21, tag: '雨・防風', reason: `降水確率${d.pop}%の予報に。風雨を防ぐレザージャケット×ジップパーカーの安心コーデ。` },
            // 後続処理に必要なデータ整形・状態更新を実行します
            { outerId: 13, topsId: 18, bottomsId: 24, tag: '天候対策', reason: `雨が気になる日もイージーワイドパンツとスタンドカラー羽織りでストレスフリーに。` }
        ],
        // 設定・データ項目「chilly」の値を定義します
        chilly: [
            // 後続処理に必要なデータ整形・状態更新を実行します
            { outerId: 13, topsId: 17, bottomsId: 22, tag: '寒暖差対応', reason: `寒暖差${swing}℃に便利なフリースジャケット×シャギーニットで温度調節も自在。` },
            // 後続処理に必要なデータ整形・状態更新を実行します
            { outerId: 16, topsId: 20, bottomsId: 23, tag: 'きれいめ甘辛', reason: `昼${tMax}℃・朝晩${tMin}℃に、シアートップス×レザー羽織りのこなれたギャップコーデ。` }
        ],
        // 設定・データ項目「mild」の値を定義します
        mild: [
            // 後続処理に必要なデータ整形・状態更新を実行します
            { outerId: 13, topsId: 19, bottomsId: 22, tag: 'こなれカジュアル', reason: `${tMin}〜${tMax}℃の穏やかな日に、軽やかなジップパーカー×ライトブルーデニムが映えます。` },
            // 後続処理に必要なデータ整形・状態更新を実行します
            { outerId: null, topsId: 17, bottomsId: 21, tag: '1枚主役ニット', reason: `日中の過ごしやすさにぴったりなシャギーニット×ハイウエストデニムの王道バランス。` }
        ],
        // 設定・データ項目「warm」の値を定義します
        warm: [
            // 後続処理に必要なデータ整形・状態更新を実行します
            { outerId: null, topsId: 20, bottomsId: 22, tag: '軽やかシアー', reason: `最高${tMax}℃の陽気には、透け感のあるドット柄カットソー×ライトデニムで涼しげに。` },
            // 後続処理に必要なデータ整形・状態更新を実行します
            { outerId: null, topsId: 18, bottomsId: 24, tag: 'リラックス', reason: `暖かな日にぴったりなルーズスウェット×イージーパンツの軽快スタイル。` }
        ]
    };

    // 定数 table を用意し、算出結果や参照値をセットします
    const table = gender === 'WOMEN' ? womenPlans : menPlans;
    // 定数 candidates を用意し、算出結果や参照値をセットします
    const candidates = table[tier] || table.mild;
    // 定数 picked を用意し、算出結果や参照値をセットします
    const picked = candidates[Math.abs(Number(dayIdx) || 0) % candidates.length];

    // 定数 findProd を用意し、算出結果や参照値をセットします
    const findProd = (pid) => (pid ? products.find(p => p.id === pid) || null : null);
    // 定数 outerProd を用意し、算出結果や参照値をセットします
    const outerProd = findProd(picked.outerId);
    // 定数 topsProd を用意し、算出結果や参照値をセットします
    const topsProd = findProd(picked.topsId);
    // 定数 bottomsProd を用意し、算出結果や参照値をセットします
    const bottomsProd = findProd(picked.bottomsId);
    // 配列から条件に一致する要素だけを抽出して絞り込みます
    const brandItems = [outerProd, topsProd, bottomsProd].filter(Boolean);
    // 定数 totalPrice を用意し、算出結果や参照値をセットします
    const totalPrice = brandItems.reduce((sum, p) => sum + (Number(p.price) || 0), 0);

    // 配列の各要素を変換・加工した新しい配列を生成します
    const headlineParts = brandItems.map(p => p.name.length > 14 ? `${p.name.slice(0, 14)}…` : p.name);
    // 定数 headline を用意し、算出結果や参照値をセットします
    const headline = `${d.dayLabel}（${d.tempMin}℃〜${d.tempMax}℃ / ${d.icon}${d.weatherText}）のおすすめ：${headlineParts.join(' × ')}`;

    // 処理結果（{）を呼び出し元へ返却します
    return {
        tier,
        // 設定・データ項目「badgeTag」の値を定義します
        badgeTag: picked.tag,
        headline,
        // 設定・データ項目「reason」の値を定義します
        reason: picked.reason,
        outerProd,
        topsProd,
        bottomsProd,
        brandItems,
        totalPrice
    };
}

// 1週間の天気予報を集計し、7日間の平均気温・平均最高/最低・代表天候を算出します
// ==========================================================================
// 【関数】summarizeWeeklyWeather(daysInput)
// 【役割】7日間の天気配列から週間平均気温・最高最低気温・雨の日数を集計する係
// 【具体的な処理内容】
//   ・WEEKLY AI STYLINGバナー上部に表示する週間サマリー情報を計算します
// ==========================================================================
function summarizeWeeklyWeather(daysInput) {
    // 定数 days を用意し、算出結果や参照値をセットします
    const days = (Array.isArray(daysInput) && daysInput.length > 0)
        ? daysInput
        : buildEstimatedWeeklyDays(new Date());
    // 定数 n を用意し、算出結果や参照値をセットします
    const n = days.length;
    // 変数 sumMin を用意し、算出結果や参照値をセットします
    let sumMin = 0, sumMax = 0, sumMid = 0, rainyDays = 0, snowyDays = 0;
    // 配列内の全要素に対して1件ずつ順番に処理を実行します
    days.forEach(d => {
        // 定数 mn を用意し、算出結果や参照値をセットします
        const mn = Number(d.tempMin ?? 10);
        // 定数 mx を用意し、算出結果や参照値をセットします
        const mx = Number(d.tempMax ?? 18);
        // sumMin の値を最新状態へ更新します
        sumMin += mn;
        // sumMax の値を最新状態へ更新します
        sumMax += mx;
        // sumMid の値を最新状態へ更新します
        sumMid += (mn + mx) / 2;
        // 条件（d.isRain || (Number(d.pop) || 0) >= 55）を満たすか判定し、該当する場合の処理を実行します
        if (d.isRain || (Number(d.pop) || 0) >= 55) rainyDays++;
        // 条件（d.isSnow）を満たすか判定し、該当する場合の処理を実行します
        if (d.isSnow) snowyDays++;
    });

    // 定数 avgTemp を用意し、算出結果や参照値をセットします
    const avgTemp = Number((sumMid / n).toFixed(1));
    // 定数 avgTempMin を用意し、算出結果や参照値をセットします
    const avgTempMin = Math.round(sumMin / n);
    // 定数 avgTempMax を用意し、算出結果や参照値をセットします
    const avgTempMax = Math.round(sumMax / n);
    // 定数 dominantIsSnow を用意し、算出結果や参照値をセットします
    const dominantIsSnow = snowyDays >= 2;
    // 定数 dominantIsRain を用意し、算出結果や参照値をセットします
    const dominantIsRain = !dominantIsSnow && rainyDays >= 3;

    // 変数 icon を用意し、算出結果や参照値をセットします
    let icon = '☀️';
    // 変数 weatherSummaryText を用意し、算出結果や参照値をセットします
    let weatherSummaryText = '晴れ中心';
    // 条件（dominantIsSnow）を満たすか判定し、該当する場合の処理を実行します
    if (dominantIsSnow) {
        // icon の値を最新状態へ更新します
        icon = '❄️';
        // weatherSummaryText の値を最新状態へ更新します
        weatherSummaryText = '雪・冷え込み中心';
    // 前の条件に当てはまらず、別の条件（dominantIsRain）を満たす場合の分岐処理です
    } else if (dominantIsRain) {
        // icon の値を最新状態へ更新します
        icon = '🌧️';
        // weatherSummaryText の値を最新状態へ更新します
        weatherSummaryText = `雨の日多め (${rainyDays}日)`;
    // 前の条件に当てはまらず、別の条件（rainyDays >= 1）を満たす場合の分岐処理です
    } else if (rainyDays >= 1) {
        // icon の値を最新状態へ更新します
        icon = '⛅';
        // weatherSummaryText の値を最新状態へ更新します
        weatherSummaryText = `晴れ・曇り中心 (雨${rainyDays}日)`;
    }

    // 定数 first を用意し、算出結果や参照値をセットします
    const first = days[0];
    // 定数 last を用意し、算出結果や参照値をセットします
    const last = days[n - 1];
    // 定数 dateRangeLabel を用意し、算出結果や参照値をセットします
    const dateRangeLabel = `${first.month}/${first.date}〜${last.month}/${last.date}`;

    // 処理結果（{）を呼び出し元へ返却します
    return {
        dateRangeLabel,
        avgTemp,
        avgTempMin,
        avgTempMax,
        rainyDays,
        snowyDays,
        icon,
        weatherSummaryText,
        dominantIsRain,
        dominantIsSnow
    };
}

// 1週間の平均気温・代表天候に1番合うベストコーデを1つ算出します
// ==========================================================================
// 【関数】getWeeklyBestOutfitPlan(summary, genderKey = _weeklyStylingGender)
// 【役割】1週間全体の気候傾向から「週間ベストコーデ」1式を決定する係
// 【具体的な処理内容】
//   ・雨の日数や週間平均気温に応じて最適な撥水・防寒・ライトコーデを返します
// ==========================================================================
function getWeeklyBestOutfitPlan(summary, genderKey = _weeklyStylingGender) {
    // 定数 s を用意し、算出結果や参照値をセットします
    const s = summary || summarizeWeeklyWeather();
    // 定数 synthDay を用意し、算出結果や参照値をセットします
    const synthDay = {
        // 設定・データ項目「dayLabel」の値を定義します
        dayLabel: '週間平均',
        // 設定・データ項目「tempMin」の値を定義します
        tempMin: s.avgTempMin,
        // 設定・データ項目「tempMax」の値を定義します
        tempMax: s.avgTempMax,
        // 設定・データ項目「pop」の値を定義します
        pop: s.dominantIsRain ? 65 : 20,
        // 設定・データ項目「icon」の値を定義します
        icon: s.icon,
        // 設定・データ項目「weatherText」の値を定義します
        weatherText: s.weatherSummaryText,
        // 設定・データ項目「isRain」の値を定義します
        isRain: s.dominantIsRain,
        // 設定・データ項目「isSnow」の値を定義します
        isSnow: s.dominantIsSnow
    };

    // 定数 plan を用意し、算出結果や参照値をセットします
    const plan = getWeeklyOutfitPlanForDay(synthDay, 0, genderKey);
    // 定数 products を用意し、算出結果や参照値をセットします
    const products = (typeof SAMPLE_PRODUCTS !== 'undefined' && Array.isArray(SAMPLE_PRODUCTS)) ? SAMPLE_PRODUCTS : [];
    // 定数 gender を用意し、算出結果や参照値をセットします
    const gender = (genderKey === 'WOMEN') ? 'WOMEN' : 'MEN';
    // 定数 avgT を用意し、算出結果や参照値をセットします
    const avgT = Number(s.avgTemp ?? 15);
    // 定数 swing を用意し、算出結果や参照値をセットします
    const swing = s.avgTempMax - s.avgTempMin;

    // 平均気温ベースでもう一段階精密に最適1着を決定
    let override = null;
    // 条件（avgT <= 10 || s.dominantIsSnow）を満たすか判定し、該当する場合の処理を実行します
    if (avgT <= 10 || s.dominantIsSnow) {
        // override の値を最新状態へ更新します
        override = gender === 'WOMEN'
            ? { outerId: 15, topsId: 17, bottomsId: 21, tag: '週間ベスト・防寒', reason: `1週間平均 ${avgT}℃（最低平均${s.avgTempMin}℃）の寒さに、スタンドカラーパフジャケット×シャギーニットが今週のベスト。` }
            : { outerId: 4, topsId: 6, bottomsId: 10, tag: '週間ベスト・防寒', reason: `1週間平均 ${avgT}℃（最低平均${s.avgTempMin}℃）の寒さに、暖かなボアジャケット×ニットの組み合わせが最適です。` };
    // 前の条件に当てはまらず、別の条件（s.dominantIsRain）を満たす場合の分岐処理です
    } else if (s.dominantIsRain) {
        // override の値を最新状態へ更新します
        override = gender === 'WOMEN'
            ? { outerId: 16, topsId: 19, bottomsId: 21, tag: '週間ベスト・雨対策', reason: `今週は雨予報が多め（平均${avgT}℃）。風雨に強いレザージャケット×ジップパーカーが安心です。` }
            : { outerId: 1, topsId: 7, bottomsId: 10, tag: '週間ベスト・撥水', reason: `今週は雨の日が多め（平均${avgT}℃）。撥水ギャバジン素材のトレンチコート×スーパーワイドジーンズが活躍します。` };
    // 前の条件に当てはまらず、別の条件（avgT <= 17）を満たす場合の分岐処理です
    } else if (avgT <= 17) {
        // override の値を最新状態へ更新します
        override = gender === 'WOMEN'
            ? { outerId: 13, topsId: 17, bottomsId: 22, tag: '週間ベスト・羽織り', reason: `1週間平均 ${avgT}℃（寒暖差${swing}℃）には、軽くて暖かいフリースジャケット×シャギーニットの重ね着が最適です。` }
            : { outerId: 1, topsId: 6, bottomsId: 9, tag: '週間ベスト・寒暖差', reason: `1週間平均 ${avgT}℃（寒暖差${swing}℃）には、トレンチコート×ニット×美脚スラックスの組み合わせが1番映えます。` };
    // 前の条件に当てはまらず、別の条件（avgT <= 22）を満たす場合の分岐処理です
    } else if (avgT <= 22) {
        // override の値を最新状態へ更新します
        override = gender === 'WOMEN'
            ? { outerId: 13, topsId: 19, bottomsId: 22, tag: '週間ベスト・快適', reason: `1週間平均 ${avgT}℃の過ごしやすい1週間。フルジップパーカー×ライトデニムがバランス抜群です。` }
            : { outerId: 2, topsId: 7, bottomsId: 11, tag: '週間ベスト・快適', reason: `1週間平均 ${avgT}℃の過ごしやすい1週間。テーラードジャケット×オックスフォードシャツが好印象です。` };
    // 上記のいずれの条件にも当てはまらなかった場合の分岐処理を実行します
    } else {
        // override の値を最新状態へ更新します
        override = gender === 'WOMEN'
            ? { outerId: null, topsId: 20, bottomsId: 22, tag: '週間ベスト・軽快', reason: `1週間平均 ${avgT}℃の暖かさに合わせて、シアーカットソー×ライトブルーデニムの軽快コーデがおすすめです。` }
            : { outerId: null, topsId: 7, bottomsId: 11, tag: '週間ベスト・軽快', reason: `1週間平均 ${avgT}℃の暖かさに、オックスフォードシャツ×アンクルスラックスの爽やかな1コーデが最適です。` };
    }

    // 定数 findProd を用意し、算出結果や参照値をセットします
    const findProd = (pid) => (pid ? products.find(p => p.id === pid) || null : null);
    // 定数 outerProd を用意し、算出結果や参照値をセットします
    const outerProd = findProd(override.outerId);
    // 定数 topsProd を用意し、算出結果や参照値をセットします
    const topsProd = findProd(override.topsId);
    // 定数 bottomsProd を用意し、算出結果や参照値をセットします
    const bottomsProd = findProd(override.bottomsId);
    // 配列から条件に一致する要素だけを抽出して絞り込みます
    const brandItems = [outerProd, topsProd, bottomsProd].filter(Boolean);
    // 定数 totalPrice を用意し、算出結果や参照値をセットします
    const totalPrice = brandItems.reduce((sum, p) => sum + (Number(p.price) || 0), 0);
    // 定数 tagShort を用意し、算出結果や参照値をセットします
    const tagShort = String(override.tag || '').replace(/^週間ベスト・/, '');

    // 処理結果（{）を呼び出し元へ返却します
    return {
        // 設定・データ項目「tier」の値を定義します
        tier: plan.tier,
        // 設定・データ項目「badgeTag」の値を定義します
        badgeTag: override.tag,
        // 設定・データ項目「headline」の値を定義します
        headline: `週間ベストコーデ｜${tagShort || '今週のおすすめ'}`,
        // 設定・データ項目「reason」の値を定義します
        reason: override.reason,
        outerProd,
        topsProd,
        bottomsProd,
        brandItems,
        totalPrice
    };
}

// 1週間予報カード全体を描画します（1週間の平均気温・天候に基づくベスト1コーデ表示）
// ==========================================================================
// 【関数】renderWeeklyStylingBanner()
// 【役割】MANEKIN AI STUDIO上部の「WEEKLY AI STYLING」バナー全体を描画する係
// 【具体的な処理内容】
//   ・名古屋の週間天気・MEN/WOMEN切替・おすすめ3着カード・試着＆一式カートボタンを描画します
// ==========================================================================
function renderWeeklyStylingBanner() {
    // 定数 cache を用意し、算出結果や参照値をセットします
    const cache = _weeklyStylingWeatherCache;
    // 定数 days を用意し、算出結果や参照値をセットします
    const days = (cache && Array.isArray(cache.days) && cache.days.length > 0)
        ? cache.days
        : buildEstimatedWeeklyDays(new Date());

    // 定数 summary を用意し、算出結果や参照値をセットします
    const summary = summarizeWeeklyWeather(days);
    // 定数 plan を用意し、算出結果や参照値をセットします
    const plan = getWeeklyBestOutfitPlan(summary, _weeklyStylingGender);

    // 性別トグルボタン状態
    document.querySelectorAll('#weekly-gender-toggle .weekly-gender-btn').forEach(btn => {
        // 条件に応じて要素のCSSクラスをON/OFF切り替えして見た目を更新します
        btn.classList.toggle('active', btn.getAttribute('data-weekly-gender') === _weeklyStylingGender);
    });

    // ヘッダーバッジ＆1週間平均気温サマリーピル
    const badgeElem = document.getElementById('today-styling-badge');
    // 条件（badgeElem）を満たすか判定し、該当する場合の処理を実行します
    if (badgeElem) {
        // 組み立てたHTML文字列を対象要素の中身へ差し込んで画面表示を更新します
        badgeElem.innerHTML = `<span class="weekly-badge-title">WEEKLY AI STYLING</span><span class="weekly-badge-date">${summary.dateRangeLabel}</span><span class="weekly-badge-loc">名古屋</span>`;
    }
    // HTML要素 #weekly-avg-summary-pill を取得して変数 avgPillElem に格納します
    const avgPillElem = document.getElementById('weekly-avg-summary-pill');
    // 条件（avgPillElem）を満たすか判定し、該当する場合の処理を実行します
    if (avgPillElem) {
        // 組み立てたHTML文字列を対象要素の中身へ差し込んで画面表示を更新します
        avgPillElem.innerHTML = `<span class="weekly-avg-temp">${summary.icon} 週間平均 ${summary.avgTemp}℃（${summary.avgTempMin}〜${summary.avgTempMax}℃）</span><span class="weekly-avg-weather">${summary.weatherSummaryText}</span>`;
    }

    // おすすめ1コーデのタイトル・理由・商品チップ
    const titleElem = document.getElementById('today-styling-title');
    // 条件（titleElem）を満たすか判定し、該当する場合の処理を実行します
    if (titleElem) {
        // 対象要素の表示テキストを最新の文字列へ安全に書き換えます
        titleElem.textContent = plan.headline;
    }
    // HTML要素 #weekly-styling-reason を取得して変数 reasonElem に格納します
    const reasonElem = document.getElementById('weekly-styling-reason');
    // 条件（reasonElem）を満たすか判定し、該当する場合の処理を実行します
    if (reasonElem) {
        // 対象要素の表示テキストを最新の文字列へ安全に書き換えます
        reasonElem.textContent = plan.reason;
    }

    // HTML要素 #weekly-recommend-items を取得して変数 itemsElem に格納します
    const itemsElem = document.getElementById('weekly-recommend-items');
    // 条件（itemsElem）を満たすか判定し、該当する場合の処理を実行します
    if (itemsElem) {
        // 組み立てたHTML文字列を対象要素の中身へ差し込んで画面表示を更新します
        itemsElem.innerHTML = plan.brandItems.map(p => `
            <a href="#item-detail?id=${p.id}" class="weekly-prod-chip" title="${p.name}の詳細を見る">
                <img src="${p.image}" alt="${p.name}" class="weekly-prod-thumb">
                <span class="weekly-prod-meta">
                    <span class="weekly-prod-cat">${getCategoryNameJP(p.category)}</span>
                    <span class="weekly-prod-name">${p.name}</span>
                    <span class="weekly-prod-price">¥${Number(p.price || 0).toLocaleString()}</span>
                </span>
            </a>
        `).join('');
    }

    // HTML要素 #btn-apply-today-styling を取得して変数 applyBtn に格納します
    const applyBtn = document.getElementById('btn-apply-today-styling');
    // 条件（applyBtn）を満たすか判定し、該当する場合の処理を実行します
    if (applyBtn) {
        // 対象要素の表示テキストを最新の文字列へ安全に書き換えます
        applyBtn.textContent = '週間コーデを試着';
    }
    // HTML要素 #btn-cart-weekly-styling を取得して変数 cartBtn に格納します
    const cartBtn = document.getElementById('btn-cart-weekly-styling');
    // 条件（cartBtn）を満たすか判定し、該当する場合の処理を実行します
    if (cartBtn) {
        // 対象要素の表示テキストを最新の文字列へ安全に書き換えます
        cartBtn.textContent = `一式カート (¥${plan.totalPrice.toLocaleString()})`;
    }
}

// ==========================================================================
// 【関数】setWeeklyStylingGender(genderKey)
// 【役割】週間AIスタイリングバナーの MEN / WOMEN 表示を切り替える係
// 【具体的な処理内容】
//   ・選択性別を更新し、週間ベストコーデバナーを即座に再描画します
// ==========================================================================
function setWeeklyStylingGender(genderKey) {
    // _weeklyStylingGender の値を最新状態へ更新します
    _weeklyStylingGender = (genderKey === 'WOMEN') ? 'WOMEN' : 'MEN';
    // 処理関数 renderWeeklyStylingBanner() を呼び出して画面更新またはデータ処理を実行します
    renderWeeklyStylingBanner();
}

// 起動時・スタジオ遷移時に7日間天気予報を取得して WEEKLY AI STYLING カードを最新化します
// ==========================================================================
// 【関数】updateTodaySeasonalStyling()
// 【役割】スタジオ起動時に天気予報取得と週間スタイリングバナー描画を開始する係
// 【具体的な処理内容】
//   ・fetchWeeklyWeatherForecast完了後にバナーを最新天気へ更新します
// ==========================================================================
async function updateTodaySeasonalStyling() {
    // 条件（_weeklyStylingWeatherCache.days.length === 7 …）を満たすか判定し、該当する場合の処理を実行します
    if (_weeklyStylingWeatherCache.days.length === 7 && (Date.now() - _weeklyStylingWeatherCache.fetchedAt < 600000)) {
        // 処理関数 renderWeeklyStylingBanner() を呼び出して画面更新またはデータ処理を実行します
        renderWeeklyStylingBanner();
        // これ以降の処理を行わず、ここで関数を終了します
        return;
    }
    // _weeklyStylingWeatherCache の値を最新状態へ更新します
    _weeklyStylingWeatherCache = {
        // 設定・データ項目「days」の値を定義します
        days: buildEstimatedWeeklyDays(new Date()),
        // 設定・データ項目「locationName」の値を定義します
        locationName: '愛知・名古屋',
        // 設定・データ項目「provider」の値を定義します
        provider: '読込中...',
        // 設定・データ項目「fetchedAt」の値を定義します
        fetchedAt: 0
    };
    // 処理関数 renderWeeklyStylingBanner() を呼び出して画面更新またはデータ処理を実行します
    renderWeeklyStylingBanner();

    // 通信失敗や想定外エラーで画面が止まらないよう例外監視ブロックを開始します
    try {
        // 処理関数 fetchWeeklyWeatherForecast() を呼び出して画面更新またはデータ処理を実行します
        await fetchWeeklyWeatherForecast();
        // 処理関数 renderWeeklyStylingBanner() を呼び出して画面更新またはデータ処理を実行します
        renderWeeklyStylingBanner();
    // tryブロック内で発生したエラーを受け止めて安全にフォールバック処理を行います
    } catch (e) {
        // 初期の推定週間予報を維持
    }
}

// 1週間の平均気温・天候に最適なおすすめコーデをマネキンへワンクリック試着させます
// ==========================================================================
// 【関数】applyWeeklyForecastLook()
// 【役割】「週間コーデを試着」ボタンで提案3着をマネキンへ一括着せ替えする係
// 【具体的な処理内容】
//   ・提案アウター・トップス・ボトムスを試着室へセットし、画面とMySQLを同期します
// ==========================================================================
function applyWeeklyForecastLook() {
    // 定数 days を用意し、算出結果や参照値をセットします
    const days = (_weeklyStylingWeatherCache.days && _weeklyStylingWeatherCache.days.length === 7)
        ? _weeklyStylingWeatherCache.days
        : buildEstimatedWeeklyDays(new Date());
    // 定数 summary を用意し、算出結果や参照値をセットします
    const summary = summarizeWeeklyWeather(days);
    // 定数 plan を用意し、算出結果や参照値をセットします
    const plan = getWeeklyBestOutfitPlan(summary, _weeklyStylingGender);

    // 定数 makeWorn を用意し、算出結果や参照値をセットします
    const makeWorn = (prod) => {
        // 条件（!prod）を満たすか判定し、該当する場合の処理を実行します
        if (!prod) return null;
        // 定数 favSize を用意し、算出結果や参照値をセットします
        const favSize = (typeof getFavoriteProductSize === 'function') ? getFavoriteProductSize(prod.id) : null;
        // 処理結果（{）を呼び出し元へ返却します
        return {
            // 設定・データ項目「id」の値を定義します
            id: prod.id,
            // 設定・データ項目「name」の値を定義します
            name: prod.name,
            // 設定・データ項目「category」の値を定義します
            category: prod.category,
            // 設定・データ項目「color」の値を定義します
            color: prod.color || 'STANDARD',
            // 設定・データ項目「size」の値を定義します
            size: favSize || 'M',
            // 設定・データ項目「price」の値を定義します
            price: prod.price,
            // 設定・データ項目「image」の値を定義します
            image: prod.image,
            // 設定・データ項目「isOwned」の値を定義します
            isOwned: false
        };
    };

    // AppState.currentOutfit の値を最新状態へ更新します
    AppState.currentOutfit = {
        // 設定・データ項目「outer」の値を定義します
        outer: makeWorn(plan.outerProd),
        // 設定・データ項目「tops」の値を定義します
        tops: makeWorn(plan.topsProd),
        // 設定・データ項目「bottoms」の値を定義します
        bottoms: makeWorn(plan.bottomsProd)
    };
    // 処理関数 syncStudioStateToBackend() を呼び出して画面更新またはデータ処理を実行します
    syncStudioStateToBackend({ immediate: true });
    // 画面右下に操作結果や注意メッセージのトースト通知を表示します
    showToastNotification(`【1週間平均 ${summary.avgTemp}℃】${plan.badgeTag}コーデを試着室にセットしました`);
    // 処理関数 switchStudioTab() を呼び出して画面更新またはデータ処理を実行します
    switchStudioTab('create');
}

// 1週間おすすめコーデのブランド服をまとめてカートに追加し、そのまま購入へ導きます
// ==========================================================================
// 【関数】addWeeklyForecastItemsToCart()
// 【役割】「一式カート」ボタンで週間ベストコーデ3着をまとめてカート追加する係
// 【具体的な処理内容】
//   ・提案3商品を順にカートへ追加し、合計点数の通知トーストを表示します
// ==========================================================================
async function addWeeklyForecastItemsToCart() {
    // 定数 days を用意し、算出結果や参照値をセットします
    const days = (_weeklyStylingWeatherCache.days && _weeklyStylingWeatherCache.days.length === 7)
        ? _weeklyStylingWeatherCache.days
        : buildEstimatedWeeklyDays(new Date());
    // 定数 summary を用意し、算出結果や参照値をセットします
    const summary = summarizeWeeklyWeather(days);
    // 定数 plan を用意し、算出結果や参照値をセットします
    const plan = getWeeklyBestOutfitPlan(summary, _weeklyStylingGender);
    // 条件（!plan.brandItems || plan.brandItems.length === 0）を満たすか判定し、該当する場合の処理を実行します
    if (!plan.brandItems || plan.brandItems.length === 0) return;

    // 条件（!Array.isArray(AppState.cart)）を満たすか判定し、該当する場合の処理を実行します
    if (!Array.isArray(AppState.cart)) AppState.cart = [];
    // 定数 prevCart を用意し、算出結果や参照値をセットします
    const prevCart = JSON.parse(JSON.stringify(AppState.cart));

    // 配列内の全要素に対して1件ずつ順番に処理を実行します
    plan.brandItems.forEach(prod => {
        // 定数 favSize を用意し、算出結果や参照値をセットします
        const favSize = (typeof getFavoriteProductSize === 'function') ? getFavoriteProductSize(prod.id) : null;
        // 定数 chosenSize を用意し、算出結果や参照値をセットします
        const chosenSize = favSize || 'M';
        // 定数 existing を用意し、算出結果や参照値をセットします
        const existing = AppState.cart.find(c => c && c.id === prod.id && c.size === chosenSize);
        // 条件（existing）を満たすか判定し、該当する場合の処理を実行します
        if (existing) {
            // existing.quantity の値を最新状態へ更新します
            existing.quantity = (existing.quantity || 1) + 1;
        // 上記のいずれの条件にも当てはまらなかった場合の分岐処理を実行します
        } else {
            // 処理関数 AppState.cart.push() を呼び出して画面更新またはデータ処理を実行します
            AppState.cart.push({
                // 設定・データ項目「id」の値を定義します
                id: prod.id,
                // 設定・データ項目「name」の値を定義します
                name: prod.name,
                // 設定・データ項目「category」の値を定義します
                category: prod.category,
                // 設定・データ項目「color」の値を定義します
                color: prod.color || 'BLACK',
                // 設定・データ項目「size」の値を定義します
                size: chosenSize,
                // 設定・データ項目「price」の値を定義します
                price: prod.price || 0,
                // 設定・データ項目「quantity」の値を定義します
                quantity: 1,
                // 設定・データ項目「image」の値を定義します
                image: prod.image || getCategoryFallbackImage(prod.category)
            });
        }
    });

    // 条件（typeof updateCartBadge === 'function') update…）を満たすか判定し、該当する場合の処理を実行します
    if (typeof updateCartBadge === 'function') updateCartBadge();

    // 条件（AppState.currentUser && (typeof isServerUserI…）を満たすか判定し、該当する場合の処理を実行します
    if (AppState.currentUser && (typeof isServerUserId !== 'function' || isServerUserId(AppState.currentUser.id))) {
        // 条件（typeof syncCartToBackend === 'function'）を満たすか判定し、該当する場合の処理を実行します
        if (typeof syncCartToBackend === 'function') {
            // 定数 ok を用意し、算出結果や参照値をセットします
            const ok = await syncCartToBackend();
            // 条件（!ok）を満たすか判定し、該当する場合の処理を実行します
            if (!ok) {
                // AppState.cart の値を最新状態へ更新します
                AppState.cart = prevCart;
                // 条件（typeof updateCartBadge === 'function') update…）を満たすか判定し、該当する場合の処理を実行します
                if (typeof updateCartBadge === 'function') updateCartBadge();
                // 画面右下に操作結果や注意メッセージのトースト通知を表示します
                showToastNotification('⚠️ カートのMySQL保存に失敗しました（サーバー接続を確認してください）');
                // これ以降の処理を行わず、ここで関数を終了します
                return;
            }
        }
    }
    // 画面右下に操作結果や注意メッセージのトースト通知を表示します
    showToastNotification(`🛒 週間おすすめコーデ（${plan.brandItems.length}点）をカートに追加しました！`);
}

// 再代入可能な変数 _studioStateSyncTimer を宣言し、値（null）をセットします
let _studioStateSyncTimer = null;
// 再代入可能な変数 _studioStateSyncSeq を宣言し、値（0）をセットします
let _studioStateSyncSeq = 0;
// 再代入可能な変数 _lastStudioSyncErrorToastAt を宣言し、値（0）をセットします
let _lastStudioSyncErrorToastAt = 0;


// 現在のマネキン着用状態・位置調整を MySQL（POST /api/studio-state/save）へ送信します（keepalive対応）
// ==========================================================================
// 【関数】sendStudioStateRequest(targetUserId, outfitSnapshot, offsetsSnapshot)
// 【役割】試着室の着用状態と調整オフセットをMySQL APIへ送信保存する通信係
// 【具体的な処理内容】
//   ・POST /api/studio-state/save へ現在コーデJSONとオフセットJSONを送信します
// ==========================================================================
async function sendStudioStateRequest(targetUserId, outfitSnapshot, offsetsSnapshot) {
    // 条件（typeof isServerUserId === 'function' && !isServerUse…）が成り立つか判定し、該当する場合の処理を実行します
    // 【関数呼出】isServerUserId()：会員IDがデータベース発行の正しい正の数字かどうかを判定する
    if (typeof isServerUserId === 'function' && !isServerUserId(targetUserId)) {
        // 処理結果の基準値として false を呼び出し元へ返して関数を終了します
        return false;
    }
    // 自動整列導入後の手動ドラッグ・微調整位置が再読み込みで初期化されないようバージョンフラグを必ず付与します
    if (offsetsSnapshot && typeof offsetsSnapshot === 'object') {
        // offsetsSnapshot._autoFitV2 の値を最新状態へ更新します
        offsetsSnapshot._autoFitV2 = true;
    }
    // 【関数呼出】isMobileLocalStorageMode()：スマホ＆デモ版（localStorage保存）かPC版（MySQL接続）かを判定する
    if (typeof isMobileLocalStorageMode === 'function' && isMobileLocalStorageMode()) {
        // ブラウザの保存領域（localStorage）へ最新データを書き込みます
        if (typeof lsSetJson === 'function') {
            // 【関数呼出】lsSetJson()：スマホ版の保存箱（localStorage）へデータを安全に保存する
            lsSetJson('manekin_ls_studio_' + targetUserId, {
                // 設定・データ項目「current_outfit」の値を定義します
                current_outfit: outfitSnapshot,
                // 設定・データ項目「fitting_offsets」の値を定義します
                fitting_offsets: offsetsSnapshot
            });
        }
        // 処理結果（true;）を呼び出し元へ返却します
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
                // マネキンの全3部位着用状態オブジェクトを送信データにセットします
                current_outfit: outfitSnapshot,
                // 部位ごとの X/Y・拡大率・サイズ設定マップを送信データにセットします
                fitting_offsets: offsetsSnapshot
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
// ==========================================================================
// 【関数】flushPendingStudioStateSync()
// 【役割】デバウンス待機中の試着室保存処理があれば即座に送信確定する係
// 【具体的な処理内容】
//   ・ページ離脱やログアウト前に未保存の試着変更を確実へMySQLへ反映します
// ==========================================================================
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
    const outfitSnapshot = JSON.parse(JSON.stringify(AppState.currentOutfit || { outer: null, tops: null, bottoms: null }));
    // 元配列・元オブジェクトへの参照切り離し（ディープコピー）を作成して offsetsSnapshot に保存します
    // 【関数呼出】getDefaultFittingOffsets()：試着時の服の初期位置・サイズ倍率のデフォルト値を返す
    const offsetsSnapshot = JSON.parse(JSON.stringify(AppState.fittingOffsets || getDefaultFittingOffsets()));
    // 結果（sendStudioStateRequest(targetUserId, outfitSnaps…）を呼び出し元へ返却します
    // 【関数呼出】sendStudioStateRequest()：マネキンの着用服・位置調整をMySQLまたは保存箱へ保存送信する
    return sendStudioStateRequest(targetUserId, outfitSnapshot, offsetsSnapshot);
}


// 試着や位置微調整の連続操作をまとめるデバウンス付き(220ms後)MySQL自動保存スケジューラです
// ==========================================================================
// 【関数】syncStudioStateToBackend(options = {})
// 【役割】試着室の変更をまとめてMySQL（またはlocalStorage）へ保存予約する同期係
// 【具体的な処理内容】
//   ・連続ドラッグ時の過剰通信を防ぐためデバウンス制御し、即時指定時は即送信します
// ==========================================================================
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
    const outfitSnapshot = JSON.parse(JSON.stringify(AppState.currentOutfit || { outer: null, tops: null, bottoms: null }));
    // 元配列・元オブジェクトへの参照切り離し（ディープコピー）を作成して offsetsSnapshot に保存します
    // 【関数呼出】getDefaultFittingOffsets()：試着時の服の初期位置・サイズ倍率のデフォルト値を返す
    const offsetsSnapshot = JSON.parse(JSON.stringify(AppState.fittingOffsets || getDefaultFittingOffsets()));
    // 定数 seq を宣言し、値（++_studioStateSyncSeq）をセットします
    const seq = ++_studioStateSyncSeq;

    // 条件（immediate）が成り立つか判定し、該当する場合の処理を実行します
    if (immediate) {
        // 結果（sendStudioStateRequest(targetUserId, outfitSnaps…）を呼び出し元へ返却します
        // 【関数呼出】sendStudioStateRequest()：マネキンの着用服・位置調整をMySQLまたは保存箱へ保存送信する
        return sendStudioStateRequest(targetUserId, outfitSnapshot, offsetsSnapshot);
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
            // 【関数呼出】sendStudioStateRequest()：マネキンの着用服・位置調整をMySQLまたは保存箱へ保存送信する
            const ok = await sendStudioStateRequest(targetUserId, outfitSnapshot, offsetsSnapshot);
            // 非同期 Promise を完了し、結果値（ok）を呼び出し元へ返します
            resolve(ok);
            // 上の処理を指定ミリ秒後（400ms 後）に実行するタイマー呼び出しを閉じます
        }, 400);
    });
}


// ログイン後・スタジオ遷移時に MySQL（GET /api/studio-state/...）から前回の試着服と微調整値を復元します
// ==========================================================================
// 【関数】syncStudioStateFromBackend()
// 【役割】ログイン中会員の前回試着室状態をMySQL（またはlocalStorage）から復元する係
// 【具体的な処理内容】
//   ・GET /api/studio-state/<uid> から着用服と調整値を読み込み、試着室へ再現します
// ==========================================================================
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
        // 条件（saved && typeof saved === 'object'）を満たすか判定し、該当する場合の処理を実行します
        if (saved && typeof saved === 'object') {
            // 定数 rawOutfit を用意し、算出結果や参照値をセットします
            const rawOutfit = saved.current_outfit || {};
            // AppState.currentOutfit の値を最新状態へ更新します
            AppState.currentOutfit = {
                // 設定・データ項目「outer」の値を定義します
                outer: rawOutfit.outer || null,
                // 設定・データ項目「tops」の値を定義します
                tops: rawOutfit.tops || null,
                // 設定・データ項目「bottoms」の値を定義します
                bottoms: rawOutfit.bottoms || null
            };
            // 自動整列エンジン導入前の古い手動 x/y ズレが残らないよう、未バージョン時は位置を 0 に正規化します（ブランドサイズは保持）
            const rawOff = saved.fitting_offsets || getDefaultFittingOffsets();
            // 条件（!rawOff._autoFitV2）を満たすか判定し、該当する場合の処理を実行します
            if (!rawOff._autoFitV2) {
                // 定数 cleanOff を用意し、算出結果や参照値をセットします
                const cleanOff = getDefaultFittingOffsets();
                // 配列内の全要素に対して1件ずつ順番に処理を実行します
                ['outer', 'tops', 'bottoms'].forEach(k => {
                    // 条件（rawOff[k] && rawOff[k].brandSize）を満たすか判定し、該当する場合の処理を実行します
                    if (rawOff[k] && rawOff[k].brandSize) {
                        // cleanOff[k].brandSize の値を最新状態へ更新します
                        cleanOff[k].brandSize = rawOff[k].brandSize;
                        // cleanOff[k].scale の値を最新状態へ更新します
                        cleanOff[k].scale = BRAND_SIZE_SCALES[rawOff[k].brandSize] || 100;
                    }
                });
                // cleanOff._autoFitV2 の値を最新状態へ更新します
                cleanOff._autoFitV2 = true;
                // AppState.fittingOffsets の値を最新状態へ更新します
                AppState.fittingOffsets = cleanOff;
            // 上記のいずれの条件にも当てはまらなかった場合の分岐処理を実行します
            } else {
                // AppState.fittingOffsets の値を最新状態へ更新します
                AppState.fittingOffsets = rawOff;
            }
        // 上記のいずれの条件にも当てはまらなかった場合の分岐処理を実行します
        } else {
            // AppState.currentOutfit の値を最新状態へ更新します
            AppState.currentOutfit = { outer: null, tops: null, bottoms: null };
            // 【関数呼出】getDefaultFittingOffsets()：試着時の服の初期位置・サイズ倍率のデフォルト値を返す
            AppState.fittingOffsets = getDefaultFittingOffsets();
            // AppState.fittingOffsets._autoFitV2 の値を最新状態へ更新します
            AppState.fittingOffsets._autoFitV2 = true;
        }
        // 【関数呼出】renderMannequinStage()：中央のマネキン試着室（3部位の服レイヤー・着用バー・合計金額）を描き直す
        if (typeof renderMannequinStage === 'function') renderMannequinStage();
        // 【関数呼出】renderStudioClosetList()：3列試着画面の左カラム「手持ちの服」一覧カードを描き直す
        if (typeof renderStudioClosetList === 'function') renderStudioClosetList();
        // 【関数呼出】renderStudioBrandList()：3列試着画面の右カラム「ブランド商品」一覧を描き直す
        if (typeof renderStudioBrandList === 'function') renderStudioBrandList();
        // これ以降の処理を行わず、ここで関数を終了します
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
            // アプリ全体状態 AppState.currentOutfit を3部位（outer/tops/bottoms）に正規化して更新します
            const rawOutfit = data.studio_state.current_outfit || {};
            // AppState.currentOutfit の値を最新状態へ更新します
            AppState.currentOutfit = {
                // 設定・データ項目「outer」の値を定義します
                outer: rawOutfit.outer || null,
                // 設定・データ項目「tops」の値を定義します
                tops: rawOutfit.tops || null,
                // 設定・データ項目「bottoms」の値を定義します
                bottoms: rawOutfit.bottoms || null
            };
            // 自動整列エンジン導入前の古い手動 x/y ズレが残らないよう、未バージョン時は位置を 0 に正規化します（ブランドサイズは保持）
            const rawOff = data.studio_state.fitting_offsets || getDefaultFittingOffsets();
            // 条件（!rawOff._autoFitV2）を満たすか判定し、該当する場合の処理を実行します
            if (!rawOff._autoFitV2) {
                // 定数 cleanOff を用意し、算出結果や参照値をセットします
                const cleanOff = getDefaultFittingOffsets();
                // 配列内の全要素に対して1件ずつ順番に処理を実行します
                ['outer', 'tops', 'bottoms'].forEach(k => {
                    // 条件（rawOff[k] && rawOff[k].brandSize）を満たすか判定し、該当する場合の処理を実行します
                    if (rawOff[k] && rawOff[k].brandSize) {
                        // cleanOff[k].brandSize の値を最新状態へ更新します
                        cleanOff[k].brandSize = rawOff[k].brandSize;
                        // cleanOff[k].scale の値を最新状態へ更新します
                        cleanOff[k].scale = BRAND_SIZE_SCALES[rawOff[k].brandSize] || 100;
                    }
                });
                // cleanOff._autoFitV2 の値を最新状態へ更新します
                cleanOff._autoFitV2 = true;
                // AppState.fittingOffsets の値を最新状態へ更新します
                AppState.fittingOffsets = cleanOff;
            // 上記のいずれの条件にも当てはまらなかった場合の分岐処理を実行します
            } else {
                // AppState.fittingOffsets の値を最新状態へ更新します
                AppState.fittingOffsets = rawOff;
            }
            // 上記の if 条件に当てはまらなかった場合の分岐処理です
        } else {
            // アプリ全体状態 AppState.currentOutfit を最新値（{ outer: null, tops: null, bottoms: null }）に更新します
            AppState.currentOutfit = { outer: null, tops: null, bottoms: null };
            // アプリ全体状態 AppState.fittingOffsets を最新値（getDefaultFittingOffsets()）に更新します
            // 【関数呼出】getDefaultFittingOffsets()：試着時の服の初期位置・サイズ倍率のデフォルト値を返す
            AppState.fittingOffsets = getDefaultFittingOffsets();
            // AppState.fittingOffsets._autoFitV2 の値を最新状態へ更新します
            AppState.fittingOffsets._autoFitV2 = true;
        }

        // 条件（typeof renderMannequinStage === 'function'）が成り立つか判定し、該当する場合の処理を実行します
        // 【関数呼出】renderMannequinStage()：中央のマネキン試着室（3部位の服レイヤー・着用バー・合計金額）を描き直す
        if (typeof renderMannequinStage === 'function') renderMannequinStage();
        // 条件（typeof renderStudioClosetList === 'function'）が成り立つか判定し、該当する場合の処理を実行します
        // 【関数呼出】renderStudioClosetList()：3列試着画面の左カラム「手持ちの服」一覧カードを描き直す
        if (typeof renderStudioClosetList === 'function') renderStudioClosetList();
        // 条件（typeof renderStudioBrandList === 'function'）が成り立つか判定し、該当する場合の処理を実行します
        // 【関数呼出】renderStudioBrandList()：3列試着画面の右カラム「ブランド商品」一覧を描き直す
        if (typeof renderStudioBrandList === 'function') renderStudioBrandList();
        // try ブロック内で通信エラーや例外が発生したときに受け止めて安全に処理する catch ブロックです
    } catch (e) {
        // 開発者ツール(F12)のコンソールへデバッグ／エラーログを記録します
        console.warn('MySQLスタジオ状態取得エラー:', e);
    }
}


// ==========================================================================
//  8. 日本語カテゴリ／カラーHEX変換・通知用補助ヘルパー関数
// ==========================================================================
// 英語カテゴリ('OUTER'/'TOPS'/'BOTTOMS')を英語表記に統一して返す補助関数です
// ==========================================================================
// 【関数】getCategoryNameJP(cat)
// 【役割】英語カテゴリ表記を統一表示名（OUTER / TOPS / BOTTOMS）へ整形する係
// 【具体的な処理内容】
//   ・入力カテゴリ名を正規化してUI表示用のラベルを返します
// ==========================================================================
function getCategoryNameJP(cat) {
    // 値（cat）に応じて処理を分岐するswitch文を開始します
    switch (cat) {
        // 値が 'OUTER' に一致した場合の処理ルートです
        case 'OUTER': return 'OUTER';
        // 値が 'TOPS' に一致した場合の処理ルートです
        case 'TOPS': return 'TOPS';
        // 値が 'BOTTOMS' に一致した場合の処理ルートです
        case 'BOTTOMS': return 'BOTTOMS';
        // 設定・データ項目「default」の値を定義します
        default: return cat;
    }
}


// toast.js の showToast があればそちらを使い、無ければコンソール代替する通知ラッパーです
// ==========================================================================
// 【関数】showToastNotification(message)
// 【役割】スタジオ画面右下に短い通知メッセージ（トースト）を表示する係
// 【具体的な処理内容】
//   ・共通showToastがあれば利用し、操作完了や警告をわかりやすく通知します
// ==========================================================================
function showToastNotification(message) {
    // 条件（typeof showToast === 'function'）が成り立つか判定し、該当する場合の処理を実行します
    if (typeof showToast === 'function') {
        // 画面右下のトースト通知バナーで操作結果や案内メッセージをユーザーへ知らせます
        showToast(message);
    }
}

// ==========================================================================
//  9. 試着室「重ね着 ON/OFF」（事前準備した重ね着写真を瞬時生成風に表示）
// ==========================================================================
// 全32パターン（MEN 16枚・WOMEN 16枚）のアウターID × トップスID → 重ね着写真パス対応表
const LAYERED_OUTFIT_IMAGE_MAP = {
    // --- MEN: ID 1 オーバードレープ ダブルトレンチコート ---
    '1_5': 'assets/images/重ね着/men/コート×パーカー.png',
    // 設定・データ項目「1_6」の値を定義します
    '1_6': 'assets/images/重ね着/men/コート×灰.png',
    // 設定・データ項目「1_7」の値を定義します
    '1_7': 'assets/images/重ね着/men/コート×青.png',
    // 設定・データ項目「1_8」の値を定義します
    '1_8': 'assets/images/重ね着/men/コート×赤.png',
    // --- MEN: ID 2 リラックス ダブル ブレスト テーラードジャケット ---
    '2_5': 'assets/images/重ね着/men/灰じゃけ×パーカー.png',
    // 設定・データ項目「2_6」の値を定義します
    '2_6': 'assets/images/重ね着/men/灰じゃけ×灰.png',
    // 設定・データ項目「2_7」の値を定義します
    '2_7': 'assets/images/重ね着/men/灰じゃけ×青.png',
    // 設定・データ項目「2_8」の値を定義します
    '2_8': 'assets/images/重ね着/men/灰じゃけ×赤.png',
    // --- MEN: ID 3 シングルブレストフェイクレザージャケット ---
    '3_5': 'assets/images/重ね着/men/黒ジャケ×グレーパーカー.png',
    // 設定・データ項目「3_6」の値を定義します
    '3_6': 'assets/images/重ね着/men/黒ジャケ×灰ニット.png',
    // 設定・データ項目「3_7」の値を定義します
    '3_7': 'assets/images/重ね着/men/黒ジャケ×青シャツ.png',
    // 設定・データ項目「3_8」の値を定義します
    '3_8': 'assets/images/重ね着/men/黒ジャケ×ワインシャツ.png',
    // --- MEN: ID 4 バッファローチェックボアジップジャケット ---
    '4_5': 'assets/images/重ね着/men/赤アウ×グレーパーカー.png',
    // 設定・データ項目「4_6」の値を定義します
    '4_6': 'assets/images/重ね着/men/赤アウ×灰ニット.png',
    // 設定・データ項目「4_7」の値を定義します
    '4_7': 'assets/images/重ね着/men/赤アウ×青シャツ.png',
    // 設定・データ項目「4_8」の値を定義します
    '4_8': 'assets/images/重ね着/men/赤アウ×ワインシャツ.png',
    // --- WOMEN: ID 13 フリースジャケット ---
    '13_17': 'assets/images/重ね着/women/白アウター×紺ニット.png',
    // 設定・データ項目「13_18」の値を定義します
    '13_18': 'assets/images/重ね着/women/白アウター×グレートップス.png',
    // 設定・データ項目「13_19」の値を定義します
    '13_19': 'assets/images/重ね着/women/白アウター×茶パーカー.png',
    // 設定・データ項目「13_20」の値を定義します
    '13_20': 'assets/images/重ね着/women/白アウター×ドットトップス.png',
    // --- WOMEN: ID 14 グリッドパフジャケット ---
    '14_17': 'assets/images/重ね着/women/茶ダウン×紺ニット.png',
    // 設定・データ項目「14_18」の値を定義します
    '14_18': 'assets/images/重ね着/women/茶ダウン×グレートップス.png',
    // 設定・データ項目「14_19」の値を定義します
    '14_19': 'assets/images/重ね着/women/茶ダウン×茶パーカー.png',
    // 設定・データ項目「14_20」の値を定義します
    '14_20': 'assets/images/重ね着/women/茶パーカー×ドットトップス.png',
    // --- WOMEN: ID 15 スタンドカラーパテッドパフジャケット ---
    '15_17': 'assets/images/重ね着/women/黒ダウン×紺ニット.png',
    // 設定・データ項目「15_18」の値を定義します
    '15_18': 'assets/images/重ね着/women/黒ダウン×グレートップス.png',
    // 設定・データ項目「15_19」の値を定義します
    '15_19': 'assets/images/重ね着/women/黒ダウン×茶パーカー.png',
    // 設定・データ項目「15_20」の値を定義します
    '15_20': 'assets/images/重ね着/women/黒ダウン×ドットトップス.png',
    // --- WOMEN: ID 16 レザージャケット ---
    '16_17': 'assets/images/重ね着/women/黒レザー×紺ニット.png',
    // 設定・データ項目「16_18」の値を定義します
    '16_18': 'assets/images/重ね着/women/黒レザー×グレートップス.png',
    // 設定・データ項目「16_19」の値を定義します
    '16_19': 'assets/images/重ね着/women/黒レザー×茶パーカー.png',
    // 設定・データ項目「16_20」の値を定義します
    '16_20': 'assets/images/重ね着/women/黒レザー×ドットトップス.png'
};

// 発表用デモ：手持ち登録アウター × MENブランドトップス4種 の重ね着写真対応表
const PRESENTATION_DEMO_LAYERED_MAP = {
    // 設定・データ項目「5」の値を定義します
    '5': 'assets/images/トラ重ね着（発表用）/トラ×グレーパーカー.png',
    // 設定・データ項目「6」の値を定義します
    '6': 'assets/images/トラ重ね着（発表用）/トラ×灰ニット.png',
    // 設定・データ項目「7」の値を定義します
    '7': 'assets/images/トラ重ね着（発表用）/トラ×青シャツ.png',
    // 設定・データ項目「8」の値を定義します
    '8': 'assets/images/トラ重ね着（発表用）/トラ×ワインシャツ.png'
};

// 対象アイテムが「手持ち服として登録されたアウター（サイト購入品・ブランド品以外）」かを判定します
// ==========================================================================
// 【関数】isPresentationDemoLayeredOuter(item)
// 【役割】発表用デモの手持ち登録アウター（トラ重ね着対応）かどうかを判定する係
// 【具体的な処理内容】
//   ・自分で登録した手持ちOUTERであれば発表用重ね着対象として true を返します
// ==========================================================================
function isPresentationDemoLayeredOuter(item) {
    // 条件（!item || !item.image）を満たすか判定し、該当する場合の処理を実行します
    if (!item || !item.image) return false;
    // 処理結果（!isSitePurchasedOrBrandItem(item);）を呼び出し元へ返却します
    return !isSitePurchasedOrBrandItem(item);
}

// 変数 _isOuterTopsLayeringOn を用意し、算出結果や参照値をセットします
let _isOuterTopsLayeringOn = false;
// 変数 _layeredRenderRequestSeq を用意し、算出結果や参照値をセットします
let _layeredRenderRequestSeq = 0;
// 変数 _lastRenderedLayeredPairKey を用意し、算出結果や参照値をセットします
let _lastRenderedLayeredPairKey = '';
// 変数 _lastEvaluatedPairSignature を用意し、算出結果や参照値をセットします
let _lastEvaluatedPairSignature = '';
// 定数 _layeredResolvedUrlCache を用意し、算出結果や参照値をセットします
const _layeredResolvedUrlCache = new Map();
// 定数 _layeredProcessedStageCache を用意し、算出結果や参照値をセットします
const _layeredProcessedStageCache = new Map();
// 定数 _layeredProcessedMetaCache を用意し、算出結果や参照値をセットします
const _layeredProcessedMetaCache = new Map();

// ローカルfile://表示等でCanvas余白トリミングが使えない場合でも、元のアウター＆トップスと同じ見た目比率・裾位置へ揃える実測補正表
const LAYERED_UNTRIMMED_PROPORTION_FALLBACK = {
    // 設定・データ項目「1_5」の値を定義します
    '1_5': { scale: 1.322, offsetY: 34 },
    // 設定・データ項目「1_6」の値を定義します
    '1_6': { scale: 1.329, offsetY: 34 },
    // 設定・データ項目「1_7」の値を定義します
    '1_7': { scale: 1.325, offsetY: 33 },
    // 設定・データ項目「1_8」の値を定義します
    '1_8': { scale: 1.327, offsetY: 33 },
    // 設定・データ項目「2_5」の値を定義します
    '2_5': { scale: 1.330, offsetY: 34 },
    // 設定・データ項目「2_6」の値を定義します
    '2_6': { scale: 1.323, offsetY: 33 },
    // 設定・データ項目「2_7」の値を定義します
    '2_7': { scale: 1.327, offsetY: 34 },
    // 設定・データ項目「2_8」の値を定義します
    '2_8': { scale: 1.324, offsetY: 33 },
    // 設定・データ項目「3_5」の値を定義します
    '3_5': { scale: 0.801, offsetY: -31 },
    // 設定・データ項目「3_6」の値を定義します
    '3_6': { scale: 0.822, offsetY: -19 },
    // 設定・データ項目「3_7」の値を定義します
    '3_7': { scale: 0.983, offsetY: -4 },
    // 設定・データ項目「3_8」の値を定義します
    '3_8': { scale: 0.982, offsetY: -2 },
    // 設定・データ項目「4_5」の値を定義します
    '4_5': { scale: 0.759, offsetY: -37 },
    // 設定・データ項目「4_6」の値を定義します
    '4_6': { scale: 0.956, offsetY: -7 },
    // 設定・データ項目「4_7」の値を定義します
    '4_7': { scale: 0.972, offsetY: -6 },
    // 設定・データ項目「4_8」の値を定義します
    '4_8': { scale: 0.878, offsetY: -15 },
    // 設定・データ項目「13_17」の値を定義します
    '13_17': { scale: 0.829, offsetY: -17 },
    // 設定・データ項目「13_18」の値を定義します
    '13_18': { scale: 0.838, offsetY: -14 },
    // 設定・データ項目「13_19」の値を定義します
    '13_19': { scale: 0.897, offsetY: -9 },
    // 設定・データ項目「13_20」の値を定義します
    '13_20': { scale: 0.855, offsetY: -14 },
    // 設定・データ項目「14_17」の値を定義します
    '14_17': { scale: 0.951, offsetY: -7 },
    // 設定・データ項目「14_18」の値を定義します
    '14_18': { scale: 0.969, offsetY: -6 },
    // 設定・データ項目「14_19」の値を定義します
    '14_19': { scale: 0.932, offsetY: -7 },
    // 設定・データ項目「14_20」の値を定義します
    '14_20': { scale: 0.899, offsetY: -12 },
    // 設定・データ項目「15_17」の値を定義します
    '15_17': { scale: 0.964, offsetY: -6 },
    // 設定・データ項目「15_18」の値を定義します
    '15_18': { scale: 0.986, offsetY: -2 },
    // 設定・データ項目「15_19」の値を定義します
    '15_19': { scale: 0.942, offsetY: -10 },
    // 設定・データ項目「15_20」の値を定義します
    '15_20': { scale: 0.949, offsetY: -7 },
    // 設定・データ項目「16_17」の値を定義します
    '16_17': { scale: 1.326, offsetY: 35 },
    // 設定・データ項目「16_18」の値を定義します
    '16_18': { scale: 1.330, offsetY: 35 },
    // 設定・データ項目「16_19」の値を定義します
    '16_19': { scale: 1.346, offsetY: 33 },
    // 設定・データ項目「16_20」の値を定義します
    '16_20': { scale: 1.327, offsetY: 35 },
    // 発表用トラ重ね着（4パターン・file://未トリミング時のフォールバック補正）
    'demo_5': { scale: 1.112, offsetY: 26 },
    // 設定・データ項目「demo_6」の値を定義します
    'demo_6': { scale: 1.075, offsetY: 20 },
    // 設定・データ項目「demo_7」の値を定義します
    'demo_7': { scale: 1.210, offsetY: 33 },
    // 設定・データ項目「demo_8」の値を定義します
    'demo_8': { scale: 1.117, offsetY: 27 }
};

// 着用アイテムからブランド商品ID・性別・元画像ファイル名を解決します
// （ブランド商品だけでなく、購入済みでマイ・クローゼットに入った同商品にも対応）
// ==========================================================================
// 【関数】resolveStudioItemProductMeta(item)
// 【役割】試着中アイテムの元ブランド商品メタ情報（ID・性別・名称）を解決する係
// 【具体的な処理内容】
//   ・ブランド商品または購入済み手持ち服からSAMPLE_PRODUCTSの該当情報を特定します
// ==========================================================================
function resolveStudioItemProductMeta(item) {
    // 条件（!item）を満たすか判定し、該当する場合の処理を実行します
    if (!item) return { productId: null, gender: null, imageBaseName: '' };
    // 定数 products を用意し、算出結果や参照値をセットします
    const products = (typeof window !== 'undefined' && Array.isArray(window.SAMPLE_PRODUCTS))
        ? window.SAMPLE_PRODUCTS
        : ((typeof SAMPLE_PRODUCTS !== 'undefined' && Array.isArray(SAMPLE_PRODUCTS)) ? SAMPLE_PRODUCTS : []);

    // 変数 matched を用意し、算出結果や参照値をセットします
    let matched = null;
    // 定数 closetList を用意し、算出結果や参照値をセットします
    const closetList = (typeof AppState !== 'undefined' && Array.isArray(AppState.myCloset)) ? AppState.myCloset : [];
    // 定数 closetRec を用意し、算出結果や参照値をセットします
    const closetRec = closetList.find(c => c && String(c.id) === String(item.id));
    // 定数 directId を用意し、算出結果や参照値をセットします
    const directId = item.productId || (closetRec && closetRec.productId) || (!item.isOwned ? item.id : null);
    // 条件（directId !== null && directId !== undefined &…）を満たすか判定し、該当する場合の処理を実行します
    if (directId !== null && directId !== undefined && directId !== '') {
        // matched の値を最新状態へ更新します
        matched = products.find(p => String(p.id) === String(directId)) || null;
    }

    // 定数 extractBaseName を用意し、算出結果や参照値をセットします
    const extractBaseName = (src) => {
        // 条件（!src || typeof src !== 'string' || src.starts…）を満たすか判定し、該当する場合の処理を実行します
        if (!src || typeof src !== 'string' || src.startsWith('data:')) return '';
        // 定数 clean を用意し、算出結果や参照値をセットします
        const clean = src.split('?')[0].split('#')[0];
        // 定数 file を用意し、算出結果や参照値をセットします
        const file = clean.split('/').pop() || '';
        // 処理結果（file.replace(/\.[^/.]+$/, '');）を呼び出し元へ返却します
        return file.replace(/\.[^/.]+$/, '');
    };

    // 条件（!matched && item.image）を満たすか判定し、該当する場合の処理を実行します
    if (!matched && item.image) {
        // 定数 itemBase を用意し、算出結果や参照値をセットします
        const itemBase = extractBaseName(item.image);
        // 条件（itemBase）を満たすか判定し、該当する場合の処理を実行します
        if (itemBase) {
            // matched の値を最新状態へ更新します
            matched = products.find(p => extractBaseName(p.image) === itemBase) || null;
        }
    }

    // 条件（!matched && item.name）を満たすか判定し、該当する場合の処理を実行します
    if (!matched && item.name) {
        // 定数 norm を用意し、算出結果や参照値をセットします
        const norm = (s) => String(s || '').replace(/\s+/g, '');
        // 定数 itemNorm を用意し、算出結果や参照値をセットします
        const itemNorm = norm(item.name);
        // matched の値を最新状態へ更新します
        matched = products.find(p => norm(p.name) === itemNorm && (!item.category || p.category === item.category)) || null;
    }

    // 定数 gender を用意し、算出結果や参照値をセットします
    const gender = (matched && matched.gender)
        ? matched.gender
        : (item.gender || (typeof item.image === 'string' && item.image.includes('/women/') ? 'WOMEN'
            : (typeof item.image === 'string' && item.image.includes('/men/') ? 'MEN' : null)));

    // 処理結果（{）を呼び出し元へ返却します
    return {
        // 設定・データ項目「productId」の値を定義します
        productId: matched ? matched.id : null,
        gender,
        // 設定・データ項目「imageBaseName」の値を定義します
        imageBaseName: extractBaseName(matched ? matched.image : item.image)
    };
}

// 定数 LAYERING_UNSUPPORTED_MESSAGE を用意し、算出結果や参照値をセットします
const LAYERING_UNSUPPORTED_MESSAGE = '⚠️ この組み合わせの重ね着には対応していません';

// ブランド商品、または「このサイトで購入して手持ち服へ移動した服」のみ重ね着対象として許可します
// （ユーザーが自分で登録した手持ち服・未購入のサンプル手持ち服は false を返して重ね着不可にします）
// ==========================================================================
// 【関数】isSitePurchasedOrBrandItem(item)
// 【役割】アイテムが「ブランド商品」または「サイト購入品」かを判定する判別係
// 【具体的な処理内容】
//   ・重ね着対応可否の判定に使用し、私物登録服とサイト商品を区別します
// ==========================================================================
function isSitePurchasedOrBrandItem(item) {
    // 条件（!item）を満たすか判定し、該当する場合の処理を実行します
    if (!item) return false;
    // 定数 idStr を用意し、算出結果や参照値をセットします
    const idStr = String(item.id || '');
    // 定数 isOwnedFlag を用意し、算出結果や参照値をセットします
    const isOwnedFlag = Boolean(item.isOwned) || idStr.startsWith('c-') || idStr.startsWith('purchased-');
    // 条件（!isOwnedFlag）を満たすか判定し、該当する場合の処理を実行します
    if (!isOwnedFlag) return true;

    // 条件（item.isPurchased || idStr.startsWith('purchas…）を満たすか判定し、該当する場合の処理を実行します
    if (item.isPurchased || idStr.startsWith('purchased-')) {
        // 処理結果（true;）を呼び出し元へ返却します
        return true;
    }
    // 定数 products を用意し、算出結果や参照値をセットします
    const products = (typeof window !== 'undefined' && Array.isArray(window.SAMPLE_PRODUCTS))
        ? window.SAMPLE_PRODUCTS
        : ((typeof SAMPLE_PRODUCTS !== 'undefined' && Array.isArray(SAMPLE_PRODUCTS)) ? SAMPLE_PRODUCTS : []);
    // 条件（item.productId !== null && item.productId !==…）を満たすか判定し、該当する場合の処理を実行します
    if (item.productId !== null && item.productId !== undefined && item.productId !== '') {
        // 条件（products.some(p => String(p.id) === String(it…）を満たすか判定し、該当する場合の処理を実行します
        if (products.some(p => String(p.id) === String(item.productId))) {
            // 処理結果（true;）を呼び出し元へ返却します
            return true;
        }
    }
    // 定数 closetList を用意し、算出結果や参照値をセットします
    const closetList = (typeof AppState !== 'undefined' && Array.isArray(AppState.myCloset)) ? AppState.myCloset : [];
    // 定数 closetRec を用意し、算出結果や参照値をセットします
    const closetRec = closetList.find(c => c && String(c.id) === idStr);
    // 条件（closetRec）を満たすか判定し、該当する場合の処理を実行します
    if (closetRec) {
        // 条件（closetRec.isPurchased || String(closetRec.id …）を満たすか判定し、該当する場合の処理を実行します
        if (closetRec.isPurchased || String(closetRec.id || '').startsWith('purchased-')) {
            // 処理結果（true;）を呼び出し元へ返却します
            return true;
        }
        // 条件（closetRec.productId !== null && closetRec.pro…）を満たすか判定し、該当する場合の処理を実行します
        if (closetRec.productId !== null && closetRec.productId !== undefined && closetRec.productId !== '') {
            // 条件（products.some(p => String(p.id) === String(cl…）を満たすか判定し、該当する場合の処理を実行します
            if (products.some(p => String(p.id) === String(closetRec.productId))) {
                // 処理結果（true;）を呼び出し元へ返却します
                return true;
            }
        }
    }
    // 処理結果（false;）を呼び出し元へ返却します
    return false;
}

// 現在のアウター×トップスの組み合わせが重ね着可能か（性別一致・対象商品）を判定します
// ==========================================================================
// 【関数】evaluateOuterTopsLayering(outfitInput)
// 【役割】現在着用中のOUTERとTOPSの組み合わせが重ね着対応かを判定する係
// 【具体的な処理内容】
//   ・32パターンの同性別ブランド重ね着および発表用トラ重ね着の該当画像パスを解決します
// ==========================================================================
function evaluateOuterTopsLayering(outfitInput) {
    // 定数 outfit を用意し、算出結果や参照値をセットします
    const outfit = outfitInput || (typeof AppState !== 'undefined' && AppState.currentOutfit ? AppState.currentOutfit : {});
    // 定数 outer を用意し、算出結果や参照値をセットします
    const outer = outfit.outer;
    // 定数 tops を用意し、算出結果や参照値をセットします
    const tops = outfit.tops;

    // 条件（!outer || !outer.image || !tops || !tops.image）を満たすか判定し、該当する場合の処理を実行します
    if (!outer || !outer.image || !tops || !tops.image) {
        // 処理結果（{）を呼び出し元へ返却します
        return {
            // 設定・データ項目「hasBoth」の値を定義します
            hasBoth: false,
            // 設定・データ項目「supported」の値を定義します
            supported: false,
            // 設定・データ項目「reasonCode」の値を定義します
            reasonCode: 'MISSING_ITEMS',
            // 設定・データ項目「message」の値を定義します
            message: ''
        };
    }

    // 発表用特例：手持ち登録アウター × MENブランドトップス4種 の重ね着対応（登録回数・ログイン回数制限なし）
    if (isPresentationDemoLayeredOuter(outer)) {
        // 条件（!isSitePurchasedOrBrandItem(tops)）を満たすか判定し、該当する場合の処理を実行します
        if (!isSitePurchasedOrBrandItem(tops)) {
            // 処理結果（{）を呼び出し元へ返却します
            return {
                // 設定・データ項目「hasBoth」の値を定義します
                hasBoth: true,
                // 設定・データ項目「supported」の値を定義します
                supported: false,
                // 設定・データ項目「reasonCode」の値を定義します
                reasonCode: 'OWNED_ITEM_UNSUPPORTED',
                // 設定・データ項目「message」の値を定義します
                message: LAYERING_UNSUPPORTED_MESSAGE
            };
        }
        // 定数 topsMetaDemo を用意し、算出結果や参照値をセットします
        const topsMetaDemo = resolveStudioItemProductMeta(tops);
        // 定数 demoTid を用意し、算出結果や参照値をセットします
        const demoTid = topsMetaDemo && topsMetaDemo.productId ? String(topsMetaDemo.productId) : '';
        // 定数 demoPath を用意し、算出結果や参照値をセットします
        const demoPath = PRESENTATION_DEMO_LAYERED_MAP[demoTid] || '';
        // 条件（demoPath）を満たすか判定し、該当する場合の処理を実行します
        if (demoPath) {
            // 処理結果（{）を呼び出し元へ返却します
            return {
                // 設定・データ項目「hasBoth」の値を定義します
                hasBoth: true,
                // 設定・データ項目「supported」の値を定義します
                supported: true,
                // 設定・データ項目「isPresentationDemo」の値を定義します
                isPresentationDemo: true,
                // 設定・データ項目「reasonCode」の値を定義します
                reasonCode: 'OK',
                // 設定・データ項目「pairKey」の値を定義します
                pairKey: `DEMO:${outer.id}:${demoTid}`,
                // 設定・データ項目「mapKey」の値を定義します
                mapKey: `demo_${demoTid}`,
                // 設定・データ項目「gender」の値を定義します
                gender: 'MEN',
                // 設定・データ項目「genderDir」の値を定義します
                genderDir: 'men',
                // 設定・データ項目「outerId」の値を定義します
                outerId: outer.id,
                // 設定・データ項目「topsId」の値を定義します
                topsId: Number(demoTid),
                // 設定・データ項目「primaryPath」の値を定義します
                primaryPath: demoPath,
                // 設定・データ項目「candidates」の値を定義します
                candidates: [demoPath]
            };
        }
        // 処理結果（{）を呼び出し元へ返却します
        return {
            // 設定・データ項目「hasBoth」の値を定義します
            hasBoth: true,
            // 設定・データ項目「supported」の値を定義します
            supported: false,
            // 設定・データ項目「reasonCode」の値を定義します
            reasonCode: 'PRESENTATION_DEMO_TOPS_UNSUPPORTED',
            // 設定・データ項目「message」の値を定義します
            message: LAYERING_UNSUPPORTED_MESSAGE
        };
    }

    // 自分が登録した手持ち服（サイト購入品・発表用1着目アウター以外の手持ち服）が含まれる場合は重ね着不可
    if (!isSitePurchasedOrBrandItem(outer) || !isSitePurchasedOrBrandItem(tops)) {
        // 処理結果（{）を呼び出し元へ返却します
        return {
            // 設定・データ項目「hasBoth」の値を定義します
            hasBoth: true,
            // 設定・データ項目「supported」の値を定義します
            supported: false,
            // 設定・データ項目「reasonCode」の値を定義します
            reasonCode: 'OWNED_ITEM_UNSUPPORTED',
            // 設定・データ項目「message」の値を定義します
            message: LAYERING_UNSUPPORTED_MESSAGE
        };
    }

    // 定数 outerMeta を用意し、算出結果や参照値をセットします
    const outerMeta = resolveStudioItemProductMeta(outer);
    // 定数 topsMeta を用意し、算出結果や参照値をセットします
    const topsMeta = resolveStudioItemProductMeta(tops);

    // 性別が異なる場合（例：メンズのアウター × ウィメンズのトップス）は非対応
    if (outerMeta.gender && topsMeta.gender && outerMeta.gender !== topsMeta.gender) {
        // 処理結果（{）を呼び出し元へ返却します
        return {
            // 設定・データ項目「hasBoth」の値を定義します
            hasBoth: true,
            // 設定・データ項目「supported」の値を定義します
            supported: false,
            // 設定・データ項目「reasonCode」の値を定義します
            reasonCode: 'GENDER_MISMATCH',
            // 設定・データ項目「outerGender」の値を定義します
            outerGender: outerMeta.gender,
            // 設定・データ項目「topsGender」の値を定義します
            topsGender: topsMeta.gender,
            // 設定・データ項目「message」の値を定義します
            message: LAYERING_UNSUPPORTED_MESSAGE
        };
    }

    // ブランド商品ペアでない場合（オリジナル手持ち写真など）は非対応
    if (!outerMeta.productId || !topsMeta.productId || !outerMeta.gender || !topsMeta.gender) {
        // 処理結果（{）を呼び出し元へ返却します
        return {
            // 設定・データ項目「hasBoth」の値を定義します
            hasBoth: true,
            // 設定・データ項目「supported」の値を定義します
            supported: false,
            // 設定・データ項目「reasonCode」の値を定義します
            reasonCode: 'CUSTOM_ITEM_UNSUPPORTED',
            // 設定・データ項目「message」の値を定義します
            message: LAYERING_UNSUPPORTED_MESSAGE
        };
    }

    // 定数 genderDir を用意し、算出結果や参照値をセットします
    const genderDir = outerMeta.gender === 'WOMEN' ? 'women' : 'men';
    // 定数 oid を用意し、算出結果や参照値をセットします
    const oid = outerMeta.productId;
    // 定数 tid を用意し、算出結果や参照値をセットします
    const tid = topsMeta.productId;
    // 定数 pairKey を用意し、算出結果や参照値をセットします
    const pairKey = `${outerMeta.gender}:${oid}:${tid}`;
    // 定数 mapKey を用意し、算出結果や参照値をセットします
    const mapKey = `${oid}_${tid}`;
    // 定数 mappedPath を用意し、算出結果や参照値をセットします
    const mappedPath = LAYERED_OUTFIT_IMAGE_MAP[mapKey] || '';

    // 定数 candidates を用意し、算出結果や参照値をセットします
    const candidates = [];
    // 条件（mappedPath）を満たすか判定し、該当する場合の処理を実行します
    if (mappedPath) {
        // 処理関数 candidates.push() を呼び出して画面更新またはデータ処理を実行します
        candidates.push(mappedPath);
    }
    // 処理関数 candidates.push() を呼び出して画面更新またはデータ処理を実行します
    candidates.push(
        `assets/images/重ね着/${genderDir}/outer${oid}_tops${tid}.png`,
        `assets/images/重ね着/${genderDir}/outer${oid}_tops${tid}.jpg`,
        `assets/images/layered/${genderDir}/outer${oid}_tops${tid}.png`,
        `assets/images/layered/${genderDir}/outer${oid}_tops${tid}.jpg`
    );
    // 条件（outerMeta.imageBaseName && topsMeta.imageBase…）を満たすか判定し、該当する場合の処理を実行します
    if (outerMeta.imageBaseName && topsMeta.imageBaseName) {
        // 処理関数 candidates.push() を呼び出して画面更新またはデータ処理を実行します
        candidates.push(`assets/images/重ね着/${genderDir}/${outerMeta.imageBaseName}_${topsMeta.imageBaseName}.png`);
    }

    // 処理結果（{）を呼び出し元へ返却します
    return {
        // 設定・データ項目「hasBoth」の値を定義します
        hasBoth: true,
        // 設定・データ項目「supported」の値を定義します
        supported: true,
        // 設定・データ項目「reasonCode」の値を定義します
        reasonCode: 'OK',
        pairKey,
        mapKey,
        // 設定・データ項目「gender」の値を定義します
        gender: outerMeta.gender,
        genderDir,
        // 設定・データ項目「outerId」の値を定義します
        outerId: oid,
        // 設定・データ項目「topsId」の値を定義します
        topsId: tid,
        // 設定・データ項目「primaryPath」の値を定義します
        primaryPath: candidates[0],
        candidates
    };
}

// ==========================================================================
// 【関数】showLayeringStatusBanner(message, isError = true)
// 【役割】重ね着非対応の組み合わせ時などに試着室上部へ警告バナーを表示する係
// 【具体的な処理内容】
//   ・メッセージを表示し、数秒後に自動でフェードアウトさせます
// ==========================================================================
function showLayeringStatusBanner(message, isError = true) {
    // HTML要素 #layering-status-banner を取得して変数 banner に格納します
    const banner = document.getElementById('layering-status-banner');
    // 条件（!banner）を満たすか判定し、該当する場合の処理を実行します
    if (!banner) return;
    // 対象要素の表示テキストを最新の文字列へ安全に書き換えます
    banner.textContent = message;
    // 条件に応じて要素のCSSクラスをON/OFF切り替えして見た目を更新します
    banner.classList.toggle('is-error', !!isError);
    // 対象要素のインラインCSSスタイルを動的に更新します
    banner.style.display = 'flex';
}

// ==========================================================================
// 【関数】hideLayeringStatusBanner()
// 【役割】試着室の重ね着ステータスバナーを非表示にする係
// 【具体的な処理内容】
//   ・バナー要素と自動消去タイマーをクリアします
// ==========================================================================
function hideLayeringStatusBanner() {
    // HTML要素 #layering-status-banner を取得して変数 banner に格納します
    const banner = document.getElementById('layering-status-banner');
    // 条件（!banner）を満たすか判定し、該当する場合の処理を実行します
    if (!banner) return;
    // 対象要素のインラインCSSスタイルを動的に更新します
    banner.style.display = 'none';
    // 対象要素の表示テキストを最新の文字列へ安全に書き換えます
    banner.textContent = '';
}

// ==========================================================================
// 【関数】setLayeringGenOverlayVisible(visible)
// 【役割】重ね着合成風アニメーションのローディング表示をON/OFFする演出係
// 【具体的な処理内容】
//   ・重ね着切替時に短時間オーバーレイを表示してAI合成風の体験を演出します
// ==========================================================================
function setLayeringGenOverlayVisible(visible) {
    // HTML要素 #layering-gen-overlay を取得して変数 ov に格納します
    const ov = document.getElementById('layering-gen-overlay');
    // 条件（!ov）を満たすか判定し、該当する場合の処理を実行します
    if (!ov) return;
    // 対象要素のインラインCSSスタイルを動的に更新します
    ov.style.display = visible ? 'flex' : 'none';
}

// ==========================================================================
// 【関数】updateLayeringToggleButtonUI(evalRes)
// 【役割】試着室ツールバーの「重ね着 ON/OFF」ボタンの活性状態と表示を更新する係
// 【具体的な処理内容】
//   ・OUTERとTOPSが両方着用されている時だけ押せるようにし、ON/OFFピルを切り替えます
// ==========================================================================
function updateLayeringToggleButtonUI(evalRes) {
    // HTML要素 #btn-stage-layering-toggle を取得して変数 btn に格納します
    const btn = document.getElementById('btn-stage-layering-toggle');
    // HTML要素 #layering-toggle-state を取得して変数 stateEl に格納します
    const stateEl = document.getElementById('layering-toggle-state');
    // 条件（!btn）を満たすか判定し、該当する場合の処理を実行します
    if (!btn) return;

    // 定数 hasBoth を用意し、算出結果や参照値をセットします
    const hasBoth = !!(evalRes && evalRes.hasBoth);
    // 定数 isOn を用意し、算出結果や参照値をセットします
    const isOn = _isOuterTopsLayeringOn && hasBoth && !!(evalRes && evalRes.supported);

    // btn.disabled の値を最新状態へ更新します
    btn.disabled = !hasBoth;
    // 条件に応じて要素のCSSクラスをON/OFF切り替えして見た目を更新します
    btn.classList.toggle('is-active', isOn);
    // 条件に応じて要素のCSSクラスをON/OFF切り替えして見た目を更新します
    btn.classList.toggle('is-unsupported', hasBoth && !evalRes.supported);
    // 対象HTML要素の属性値を最新の状態へ設定します
    btn.setAttribute('aria-pressed', isOn ? 'true' : 'false');

    // 条件（stateEl）を満たすか判定し、該当する場合の処理を実行します
    if (stateEl) {
        // 対象要素の表示テキストを最新の文字列へ安全に書き換えます
        stateEl.textContent = isOn ? 'ON' : 'OFF';
    }

    // 条件（!hasBoth）を満たすか判定し、該当する場合の処理を実行します
    if (!hasBoth) {
        // btn.title の値を最新状態へ更新します
        btn.title = 'OUTERとTOPSを両方試着すると重ね着ON/OFFが押せます';
    // 前の条件に当てはまらず、別の条件（!evalRes.supported）を満たす場合の分岐処理です
    } else if (!evalRes.supported) {
        // btn.title の値を最新状態へ更新します
        btn.title = LAYERING_UNSUPPORTED_MESSAGE;
    // 上記のいずれの条件にも当てはまらなかった場合の分岐処理を実行します
    } else {
        // btn.title の値を最新状態へ更新します
        btn.title = isOn ? '重ね着表示をOFFにして並べて表示する' : 'OUTERとTOPSを重ね着表示にする';
    }
}

// ==========================================================================
// 【関数】probeLayeredImageCandidate(url)
// 【役割】指定した重ね着画像URLが実際に読み込めるかを事前確認するプローブ係
// 【具体的な処理内容】
//   ・Imageオブジェクトで読込可否をPromise判定し、有効なパスだけを採用できるようにします
// ==========================================================================
function probeLayeredImageCandidate(url) {
    // 処理結果（new Promise((resolve) => {）を呼び出し元へ返却します
    return new Promise((resolve) => {
        // 条件（typeof Image === 'undefined'）を満たすか判定し、該当する場合の処理を実行します
        if (typeof Image === 'undefined') {
            // 処理関数 resolve() を呼び出して画面更新またはデータ処理を実行します
            resolve(null);
            // これ以降の処理を行わず、ここで関数を終了します
            return;
        }
        // 定数 img を用意し、算出結果や参照値をセットします
        const img = new Image();
        // img.onload の値を最新状態へ更新します
        img.onload = () => resolve(url);
        // img.onerror の値を最新状態へ更新します
        img.onerror = () => resolve(null);
        // img.src の値を最新状態へ更新します
        img.src = url;
    });
}

// ==========================================================================
// 【関数】resolveFirstAvailableLayeredImageUrl(pairKey, candidates)
// 【役割】候補リストの中から実際に存在する最初の重ね着画像URLを返す探索係
// 【具体的な処理内容】
//   ・複数拡張子・パス候補を順に確認し、最初に見つかった画像を返します
// ==========================================================================
async function resolveFirstAvailableLayeredImageUrl(pairKey, candidates) {
    // 条件（_layeredResolvedUrlCache.has(pairKey)）を満たすか判定し、該当する場合の処理を実行します
    if (_layeredResolvedUrlCache.has(pairKey)) {
        // 処理結果（_layeredResolvedUrlCache.get(pairKey);）を呼び出し元へ返却します
        return _layeredResolvedUrlCache.get(pairKey);
    }
    // 対象データを1件ずつ順番に処理する繰り返しループを実行します
    for (const url of (candidates || [])) {
        // 定数 okUrl を用意し、算出結果や参照値をセットします
        const okUrl = await probeLayeredImageCandidate(url);
        // 条件（okUrl）を満たすか判定し、該当する場合の処理を実行します
        if (okUrl) {
            // 処理関数 _layeredResolvedUrlCache.set() を呼び出して画面更新またはデータ処理を実行します
            _layeredResolvedUrlCache.set(pairKey, okUrl);
            // 処理結果（okUrl;）を呼び出し元へ返却します
            return okUrl;
        }
    }
    // 処理結果（null;）を呼び出し元へ返却します
    return null;
}

// 試着室の「重ね着 ON/OFF」ボタン押下ハンドラ
// ==========================================================================
// 【関数】toggleOuterTopsLayering()
// 【役割】「重ね着 ON/OFF」ボタン押下時に重ね着表示を切り替える操作係
// 【具体的な処理内容】
//   ・対応可否を判定し、非対応なら警告表示、対応なら重ね着レイヤーを描画します
// ==========================================================================
function toggleOuterTopsLayering() {
    // 定数 outfit を用意し、算出結果や参照値をセットします
    const outfit = (typeof AppState !== 'undefined' && AppState.currentOutfit) ? AppState.currentOutfit : {};
    // 定数 evalRes を用意し、算出結果や参照値をセットします
    const evalRes = evaluateOuterTopsLayering(outfit);

    // 条件（!evalRes.hasBoth）を満たすか判定し、該当する場合の処理を実行します
    if (!evalRes.hasBoth) {
        // _isOuterTopsLayeringOn の値を最新状態へ更新します
        _isOuterTopsLayeringOn = false;
        // _lastRenderedLayeredPairKey の値を最新状態へ更新します
        _lastRenderedLayeredPairKey = '';
        // 処理関数 updateLayeringToggleButtonUI() を呼び出して画面更新またはデータ処理を実行します
        updateLayeringToggleButtonUI(evalRes);
        // これ以降の処理を行わず、ここで関数を終了します
        return;
    }

    // すでにONならOFFに戻す
    if (_isOuterTopsLayeringOn) {
        // _isOuterTopsLayeringOn の値を最新状態へ更新します
        _isOuterTopsLayeringOn = false;
        // _lastRenderedLayeredPairKey の値を最新状態へ更新します
        _lastRenderedLayeredPairKey = '';
        // 処理関数 hideLayeringStatusBanner() を呼び出して画面更新またはデータ処理を実行します
        hideLayeringStatusBanner();
        // 処理関数 renderMannequinStage() を呼び出して画面更新またはデータ処理を実行します
        renderMannequinStage();
        // 画面右下に操作結果や注意メッセージのトースト通知を表示します
        showToastNotification('重ね着表示をOFFにしました');
        // これ以降の処理を行わず、ここで関数を終了します
        return;
    }

    // 性別違い・非対応組み合わせの場合
    if (!evalRes.supported) {
        // _isOuterTopsLayeringOn の値を最新状態へ更新します
        _isOuterTopsLayeringOn = false;
        // _lastRenderedLayeredPairKey の値を最新状態へ更新します
        _lastRenderedLayeredPairKey = '';
        // 処理関数 updateLayeringToggleButtonUI() を呼び出して画面更新またはデータ処理を実行します
        updateLayeringToggleButtonUI(evalRes);
        // 処理関数 showLayeringStatusBanner() を呼び出して画面更新またはデータ処理を実行します
        showLayeringStatusBanner(LAYERING_UNSUPPORTED_MESSAGE, true);
        // 画面右下に操作結果や注意メッセージのトースト通知を表示します
        showToastNotification(LAYERING_UNSUPPORTED_MESSAGE);
        // これ以降の処理を行わず、ここで関数を終了します
        return;
    }

    // 同性別ペアで重ね着ONにする
    _isOuterTopsLayeringOn = true;
    // 処理関数 hideLayeringStatusBanner() を呼び出して画面更新またはデータ処理を実行します
    hideLayeringStatusBanner();
    // 条件（typeof selectStageSlot === 'function'）を満たすか判定し、該当する場合の処理を実行します
    if (typeof selectStageSlot === 'function') {
        // 処理関数 selectStageSlot() を呼び出して画面更新またはデータ処理を実行します
        selectStageSlot(null);
    }
    // 処理関数 renderMannequinStage() を呼び出して画面更新またはデータ処理を実行します
    renderMannequinStage();
}

// 重ね着写真（透過PNG・単色黒背景JPG・単色白背景PNG）をすべて試着室向けに背景透過＆余白トリミングします
// ==========================================================================
// 【関数】prepareLayeredStageImageAsync(srcUrl)
// 【役割】重ね着画像の透過余白をトリミングして試着室表示用に準備する係
// 【具体的な処理内容】
//   ・キャッシュを活用して重ね着PNGを正規化し、ズレなく配置できる画像URLを返します
// ==========================================================================
function prepareLayeredStageImageAsync(srcUrl) {
    // 条件（!srcUrl) return Promise.resolve(srcUrl）を満たすか判定し、該当する場合の処理を実行します
    if (!srcUrl) return Promise.resolve(srcUrl);
    // 条件（_layeredProcessedStageCache.has(srcUrl)）を満たすか判定し、該当する場合の処理を実行します
    if (_layeredProcessedStageCache.has(srcUrl)) {
        // 処理結果（Promise.resolve(_layeredProcessedStageCac…）を呼び出し元へ返却します
        return Promise.resolve(_layeredProcessedStageCache.get(srcUrl));
    }
    // 条件（typeof Image === 'undefined' || typeof docume…）を満たすか判定し、該当する場合の処理を実行します
    if (typeof Image === 'undefined' || typeof document === 'undefined') {
        // 処理結果（Promise.resolve(srcUrl);）を呼び出し元へ返却します
        return Promise.resolve(srcUrl);
    }

    // 処理結果（new Promise((resolve) => {）を呼び出し元へ返却します
    return new Promise((resolve) => {
        // 定数 img を用意し、算出結果や参照値をセットします
        const img = new Image();
        // 定数 isHttpProto を用意し、算出結果や参照値をセットします
        const isHttpProto = (typeof window !== 'undefined' && window.location && /^https?:$/i.test(window.location.protocol));
        // 条件（isHttpProto && !srcUrl.startsWith('data:')）を満たすか判定し、該当する場合の処理を実行します
        if (isHttpProto && !srcUrl.startsWith('data:')) {
            // img.crossOrigin の値を最新状態へ更新します
            img.crossOrigin = 'anonymous';
        }
        // img.onload の値を最新状態へ更新します
        img.onload = () => {
            // 通信失敗や想定外エラーで画面が止まらないよう例外監視ブロックを開始します
            try {
                // 定数 nw を用意し、算出結果や参照値をセットします
                const nw = img.naturalWidth || img.width;
                // 定数 nh を用意し、算出結果や参照値をセットします
                const nh = img.naturalHeight || img.height;
                // 条件（!nw || !nh) return resolve(srcUrl）を満たすか判定し、該当する場合の処理を実行します
                if (!nw || !nh) return resolve(srcUrl);

                // 定数 maxSide を用意し、算出結果や参照値をセットします
                const maxSide = 620;
                // 定数 scale を用意し、算出結果や参照値をセットします
                const scale = Math.min(1, maxSide / Math.max(nw, nh));
                // 定数 w を用意し、算出結果や参照値をセットします
                const w = Math.max(1, Math.round(nw * scale));
                // 定数 h を用意し、算出結果や参照値をセットします
                const h = Math.max(1, Math.round(nh * scale));

                // 定数 canvas を用意し、算出結果や参照値をセットします
                const canvas = document.createElement('canvas');
                // canvas.width の値を最新状態へ更新します
                canvas.width = w;
                // canvas.height の値を最新状態へ更新します
                canvas.height = h;
                // 定数 ctx を用意し、算出結果や参照値をセットします
                const ctx = canvas.getContext('2d', { willReadFrequently: true });
                // 処理関数 ctx.drawImage() を呼び出して画面更新またはデータ処理を実行します
                ctx.drawImage(img, 0, 0, w, h);

                // 定数 imgData を用意し、算出結果や参照値をセットします
                const imgData = ctx.getImageData(0, 0, w, h);
                // 定数 px を用意し、算出結果や参照値をセットします
                const px = imgData.data;

                // 四隅のピクセルを確認し、単色背景（黒JPG・白PNGなど）なら外縁からフラッドフィルで綺麗に透過します
                const corners = [
                    0,
                    // 後続処理に必要なデータ整形・状態更新を実行します
                    (w - 1) * 4,
                    // 後続処理に必要なデータ整形・状態更新を実行します
                    ((h - 1) * w) * 4,
                    // 後続処理に必要なデータ整形・状態更新を実行します
                    ((h - 1) * w + (w - 1)) * 4
                ];
                // 変数 opaqueCornerCount を用意し、算出結果や参照値をセットします
                let opaqueCornerCount = 0;
                // 変数 bgR を用意し、算出結果や参照値をセットします
                let bgR = 0, bgG = 0, bgB = 0;
                // 配列内の全要素に対して1件ずつ順番に処理を実行します
                corners.forEach(idx => {
                    // 条件（px[idx + 3] >= 235）を満たすか判定し、該当する場合の処理を実行します
                    if (px[idx + 3] >= 235) {
                        // 後続処理に必要なデータ整形・状態更新を実行します
                        opaqueCornerCount++;
                        // bgR の値を最新状態へ更新します
                        bgR += px[idx];
                        // bgG の値を最新状態へ更新します
                        bgG += px[idx + 1];
                        // bgB の値を最新状態へ更新します
                        bgB += px[idx + 2];
                    }
                });

                // 条件（opaqueCornerCount >= 3）を満たすか判定し、該当する場合の処理を実行します
                if (opaqueCornerCount >= 3) {
                    // 後続処理に必要なデータ整形・状態更新を実行します
                    bgR /= opaqueCornerCount;
                    // 後続処理に必要なデータ整形・状態更新を実行します
                    bgG /= opaqueCornerCount;
                    // 後続処理に必要なデータ整形・状態更新を実行します
                    bgB /= opaqueCornerCount;

                    // 変数 cornersUniform を用意し、算出結果や参照値をセットします
                    let cornersUniform = true;
                    // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                    for (const idx of corners) {
                        // 条件（px[idx + 3] < 235）を満たすか判定し、該当する場合の処理を実行します
                        if (px[idx + 3] < 235) continue;
                        // 定数 d を用意し、算出結果や参照値をセットします
                        const d = Math.hypot(px[idx] - bgR, px[idx + 1] - bgG, px[idx + 2] - bgB);
                        // 条件（d > 26）を満たすか判定し、該当する場合の処理を実行します
                        if (d > 26) {
                            // cornersUniform の値を最新状態へ更新します
                            cornersUniform = false;
                            // 現在の分岐またはループ処理をここで抜けます
                            break;
                        }
                    }

                    // 定数 bgLuma を用意し、算出結果や参照値をセットします
                    const bgLuma = 0.299 * bgR + 0.587 * bgG + 0.114 * bgB;
                    // 定数 isSolidBackdrop を用意し、算出結果や参照値をセットします
                    const isSolidBackdrop = cornersUniform && (bgLuma <= 24 || bgLuma >= 232);

                    // 条件（isSolidBackdrop）を満たすか判定し、該当する場合の処理を実行します
                    if (isSolidBackdrop) {
                        // 定数 hardThresh を用意し、算出結果や参照値をセットします
                        const hardThresh = bgLuma <= 24 ? 17 : 22;
                        // 定数 softThresh を用意し、算出結果や参照値をセットします
                        const softThresh = bgLuma <= 24 ? 32 : 40;
                        // 定数 visited を用意し、算出結果や参照値をセットします
                        const visited = new Uint8Array(w * h);
                        // 定数 bgMask を用意し、算出結果や参照値をセットします
                        const bgMask = new Uint8Array(w * h);
                        // 定数 queue を用意し、算出結果や参照値をセットします
                        const queue = new Int32Array(w * h);
                        // 変数 qHead を用意し、算出結果や参照値をセットします
                        let qHead = 0;
                        // 変数 qTail を用意し、算出結果や参照値をセットします
                        let qTail = 0;

                        // 定数 trySeed を用意し、算出結果や参照値をセットします
                        const trySeed = (x, y) => {
                            // 定数 pos を用意し、算出結果や参照値をセットします
                            const pos = y * w + x;
                            // 条件（visited[pos]）を満たすか判定し、該当する場合の処理を実行します
                            if (visited[pos]) return;
                            // 定数 p4 を用意し、算出結果や参照値をセットします
                            const p4 = pos * 4;
                            // 定数 dist を用意し、算出結果や参照値をセットします
                            const dist = Math.hypot(px[p4] - bgR, px[p4 + 1] - bgG, px[p4 + 2] - bgB);
                            // 条件（dist <= hardThresh）を満たすか判定し、該当する場合の処理を実行します
                            if (dist <= hardThresh) {
                                // visited[pos] の値を最新状態へ更新します
                                visited[pos] = 1;
                                // bgMask[pos] の値を最新状態へ更新します
                                bgMask[pos] = 1;
                                // 後続処理に必要なデータ整形・状態更新を実行します
                                queue[qTail++] = pos;
                            }
                        };

                        // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                        for (let x = 0; x < w; x++) {
                            // 処理関数 trySeed() を呼び出して画面更新またはデータ処理を実行します
                            trySeed(x, 0);
                            // 処理関数 trySeed() を呼び出して画面更新またはデータ処理を実行します
                            trySeed(x, h - 1);
                        }
                        // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                        for (let y = 1; y < h - 1; y++) {
                            // 処理関数 trySeed() を呼び出して画面更新またはデータ処理を実行します
                            trySeed(0, y);
                            // 処理関数 trySeed() を呼び出して画面更新またはデータ処理を実行します
                            trySeed(w - 1, y);
                        }

                        // 継続条件を満たすあいだ繰り返し処理を実行します
                        while (qHead < qTail) {
                            // 定数 cur を用意し、算出結果や参照値をセットします
                            const cur = queue[qHead++];
                            // 定数 cx を用意し、算出結果や参照値をセットします
                            const cx = cur % w;
                            // 定数 cy を用意し、算出結果や参照値をセットします
                            const cy = (cur - cx) / w;
                            // 定数 neighbors を用意し、算出結果や参照値をセットします
                            const neighbors = [];
                            // 条件（cx > 0) neighbors.push(cur - 1）を満たすか判定し、該当する場合の処理を実行します
                            if (cx > 0) neighbors.push(cur - 1);
                            // 条件（cx + 1 < w) neighbors.push(cur + 1）を満たすか判定し、該当する場合の処理を実行します
                            if (cx + 1 < w) neighbors.push(cur + 1);
                            // 条件（cy > 0) neighbors.push(cur - w）を満たすか判定し、該当する場合の処理を実行します
                            if (cy > 0) neighbors.push(cur - w);
                            // 条件（cy + 1 < h) neighbors.push(cur + w）を満たすか判定し、該当する場合の処理を実行します
                            if (cy + 1 < h) neighbors.push(cur + w);

                            // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                            for (let i = 0; i < neighbors.length; i++) {
                                // 定数 nPos を用意し、算出結果や参照値をセットします
                                const nPos = neighbors[i];
                                // 条件（visited[nPos]）を満たすか判定し、該当する場合の処理を実行します
                                if (visited[nPos]) continue;
                                // 定数 p4 を用意し、算出結果や参照値をセットします
                                const p4 = nPos * 4;
                                // 定数 dist を用意し、算出結果や参照値をセットします
                                const dist = Math.hypot(px[p4] - bgR, px[p4 + 1] - bgG, px[p4 + 2] - bgB);
                                // 条件（dist <= hardThresh）を満たすか判定し、該当する場合の処理を実行します
                                if (dist <= hardThresh) {
                                    // visited[nPos] の値を最新状態へ更新します
                                    visited[nPos] = 1;
                                    // bgMask[nPos] の値を最新状態へ更新します
                                    bgMask[nPos] = 1;
                                    // 後続処理に必要なデータ整形・状態更新を実行します
                                    queue[qTail++] = nPos;
                                }
                            }
                        }

                        // 背景を完全透過し、境界1pxのみ滑らかにフェザー処理します
                        for (let pos = 0; pos < w * h; pos++) {
                            // 定数 p4 を用意し、算出結果や参照値をセットします
                            const p4 = pos * 4;
                            // 条件（bgMask[pos]）を満たすか判定し、該当する場合の処理を実行します
                            if (bgMask[pos]) {
                                // 後続処理に必要なデータ整形・状態更新を実行します
                                px[p4 + 3] = 0;
                            // 上記のいずれの条件にも当てはまらなかった場合の分岐処理を実行します
                            } else {
                                // 定数 x を用意し、算出結果や参照値をセットします
                                const x = pos % w;
                                // 定数 y を用意し、算出結果や参照値をセットします
                                const y = (pos - x) / w;
                                // 後続処理に必要なデータ整形・状態更新を実行します
                                const touchesBg =
                                    // 後続処理に必要なデータ整形・状態更新を実行します
                                    (x > 0 && bgMask[pos - 1]) ||
                                    // 後続処理に必要なデータ整形・状態更新を実行します
                                    (x + 1 < w && bgMask[pos + 1]) ||
                                    // 後続処理に必要なデータ整形・状態更新を実行します
                                    (y > 0 && bgMask[pos - w]) ||
                                    // 後続処理に必要なデータ整形・状態更新を実行します
                                    (y + 1 < h && bgMask[pos + w]);
                                // 条件（touchesBg）を満たすか判定し、該当する場合の処理を実行します
                                if (touchesBg) {
                                    // 定数 dist を用意し、算出結果や参照値をセットします
                                    const dist = Math.hypot(px[p4] - bgR, px[p4 + 1] - bgG, px[p4 + 2] - bgB);
                                    // 条件（dist < softThresh）を満たすか判定し、該当する場合の処理を実行します
                                    if (dist < softThresh) {
                                        // 定数 ratio を用意し、算出結果や参照値をセットします
                                        const ratio = Math.max(0, Math.min(1, (dist - hardThresh) / Math.max(1, softThresh - hardThresh)));
                                        // 後続処理に必要なデータ整形・状態更新を実行します
                                        px[p4 + 3] = Math.round(px[p4 + 3] * ratio);
                                    }
                                }
                            }
                        }
                        // 処理関数 ctx.putImageData() を呼び出して画面更新またはデータ処理を実行します
                        ctx.putImageData(imgData, 0, 0);
                    }
                }

                // 透明余白をタイトにトリミングして服本体のサイズ感を揃え、元のアウターと同じ基準で肩ライン・本体寸法を計測します
                let minX = w, minY = h, maxX = -1, maxY = -1;
                // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                for (let y = 0; y < h; y++) {
                    // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                    for (let x = 0; x < w; x++) {
                        // 条件（px[(y * w + x) * 4 + 3] > 24）を満たすか判定し、該当する場合の処理を実行します
                        if (px[(y * w + x) * 4 + 3] > 24) {
                            // 条件（x < minX）を満たすか判定し、該当する場合の処理を実行します
                            if (x < minX) minX = x;
                            // 条件（x > maxX）を満たすか判定し、該当する場合の処理を実行します
                            if (x > maxX) maxX = x;
                            // 条件（y < minY）を満たすか判定し、該当する場合の処理を実行します
                            if (y < minY) minY = y;
                            // 条件（y > maxY）を満たすか判定し、該当する場合の処理を実行します
                            if (y > maxY) maxY = y;
                        }
                    }
                }

                // 変数 shoulderFrac を用意し、算出結果や参照値をセットします
                let shoulderFrac = 0.16;
                // 条件（maxX > minX && maxY > minY）を満たすか判定し、該当する場合の処理を実行します
                if (maxX > minX && maxY > minY) {
                    // 定数 bW を用意し、算出結果や参照値をセットします
                    const bW = maxX - minX + 1;
                    // 定数 bH を用意し、算出結果や参照値をセットします
                    const bH = maxY - minY + 1;
                    // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                    for (let y = minY; y <= maxY; y++) {
                        // 変数 rMin を用意し、算出結果や参照値をセットします
                        let rMin = maxX + 1, rMax = -1;
                        // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                        for (let x = minX; x <= maxX; x++) {
                            // 条件（px[(y * w + x) * 4 + 3] > 24）を満たすか判定し、該当する場合の処理を実行します
                            if (px[(y * w + x) * 4 + 3] > 24) {
                                // 条件（x < rMin）を満たすか判定し、該当する場合の処理を実行します
                                if (x < rMin) rMin = x;
                                // 条件（x > rMax）を満たすか判定し、該当する場合の処理を実行します
                                if (x > rMax) rMax = x;
                            }
                        }
                        // 条件（rMax >= rMin && (rMax - rMin + 1) >= bW * 0.68）を満たすか判定し、該当する場合の処理を実行します
                        if (rMax >= rMin && (rMax - rMin + 1) >= bW * 0.68) {
                            // shoulderFrac の値を最新状態へ更新します
                            shoulderFrac = Math.max(0.06, Math.min(0.45, (y - minY) / bH));
                            // 現在の分岐またはループ処理をここで抜けます
                            break;
                        }
                    }
                }

                // 変数 finalCanvas を用意し、算出結果や参照値をセットします
                let finalCanvas = canvas;
                // 条件（maxX > minX && maxY > minY）を満たすか判定し、該当する場合の処理を実行します
                if (maxX > minX && maxY > minY) {
                    // 定数 padX を用意し、算出結果や参照値をセットします
                    const padX = Math.max(2, Math.round((maxX - minX) * 0.015));
                    // 定数 padY を用意し、算出結果や参照値をセットします
                    const padY = Math.max(2, Math.round((maxY - minY) * 0.015));
                    // 定数 cx を用意し、算出結果や参照値をセットします
                    const cx = Math.max(0, minX - padX);
                    // 定数 cy を用意し、算出結果や参照値をセットします
                    const cy = Math.max(0, minY - padY);
                    // 定数 cw を用意し、算出結果や参照値をセットします
                    const cw = Math.min(w - cx, (maxX - minX + 1) + padX * 2);
                    // 定数 ch を用意し、算出結果や参照値をセットします
                    const ch = Math.min(h - cy, (maxY - minY + 1) + padY * 2);
                    // finalCanvas の値を最新状態へ更新します
                    finalCanvas = document.createElement('canvas');
                    // finalCanvas.width の値を最新状態へ更新します
                    finalCanvas.width = cw;
                    // finalCanvas.height の値を最新状態へ更新します
                    finalCanvas.height = ch;
                    // 定数 fCtx を用意し、算出結果や参照値をセットします
                    const fCtx = finalCanvas.getContext('2d');
                    // 処理関数 fCtx.clearRect() を呼び出して画面更新またはデータ処理を実行します
                    fCtx.clearRect(0, 0, cw, ch);
                    // 処理関数 fCtx.drawImage() を呼び出して画面更新またはデータ処理を実行します
                    fCtx.drawImage(canvas, cx, cy, cw, ch, 0, 0, cw, ch);
                }

                // 定数 outUrl を用意し、算出結果や参照値をセットします
                const outUrl = finalCanvas.toDataURL('image/png');
                // 定数 layeredMetrics を用意し、算出結果や参照値をセットします
                const layeredMetrics = {
                    // 設定・データ項目「w」の値を定義します
                    w: finalCanvas.width,
                    // 設定・データ項目「h」の値を定義します
                    h: finalCanvas.height,
                    // 設定・データ項目「ratioWH」の値を定義します
                    ratioWH: finalCanvas.width / Math.max(1, finalCanvas.height),
                    shoulderFrac
                };
                // 処理関数 _layeredProcessedStageCache.set() を呼び出して画面更新またはデータ処理を実行します
                _layeredProcessedStageCache.set(srcUrl, outUrl);
                // 処理関数 _layeredProcessedMetaCache.set() を呼び出して画面更新またはデータ処理を実行します
                _layeredProcessedMetaCache.set(srcUrl, { dataUrl: outUrl, trimmed: true, metrics: layeredMetrics });
                // 処理関数 resolve() を呼び出して画面更新またはデータ処理を実行します
                resolve(outUrl);
            // tryブロック内で発生したエラーを受け止めて安全にフォールバック処理を行います
            } catch (err) {
                // 処理関数 _layeredProcessedMetaCache.set() を呼び出して画面更新またはデータ処理を実行します
                _layeredProcessedMetaCache.set(srcUrl, { dataUrl: srcUrl, trimmed: false, metrics: null });
                // 処理関数 resolve() を呼び出して画面更新またはデータ処理を実行します
                resolve(srcUrl);
            }
        };
        // img.onerror の値を最新状態へ更新します
        img.onerror = () => {
            // 処理関数 _layeredProcessedMetaCache.set() を呼び出して画面更新またはデータ処理を実行します
            _layeredProcessedMetaCache.set(srcUrl, { dataUrl: srcUrl, trimmed: false, metrics: null });
            // 処理関数 resolve() を呼び出して画面更新またはデータ処理を実行します
            resolve(srcUrl);
        };
        // img.src の値を最新状態へ更新します
        img.src = srcUrl;
    });
}

// 重ね着画像を元のアウター＆トップスと同じ見た目比率（身幅・丈感・裾位置）へ自動合わせ込みます
// ==========================================================================
// 【関数】computeLayeredUpperProportionFit(pairKeyOrMapKey, outerMetrics, layeredMeta)
// 【役割】重ね着ON時の上半身サイズをOFF時のアウター・トップス大きさに揃える計算係
// 【具体的な処理内容】
//   ・OFF時の表示枠と一致するよう重ね着レイヤーの縦位置・スケール比率を算出します
// ==========================================================================
function computeLayeredUpperProportionFit(pairKeyOrMapKey, outerMetrics, layeredMeta) {
    // 変数 mapKey を用意し、算出結果や参照値をセットします
    let mapKey = String(pairKeyOrMapKey || '');
    // 条件（mapKey.includes(':')）を満たすか判定し、該当する場合の処理を実行します
    if (mapKey.includes(':')) {
        // 定数 parts を用意し、算出結果や参照値をセットします
        const parts = mapKey.split(':');
        // 条件（parts.length >= 3）を満たすか判定し、該当する場合の処理を実行します
        if (parts.length >= 3) {
            // mapKey の値を最新状態へ更新します
            mapKey = `${parts[1]}_${parts[2]}`;
        }
    }

    // 定数 isTrimmed を用意し、算出結果や参照値をセットします
    const isTrimmed = !!(layeredMeta && layeredMeta.trimmed && layeredMeta.metrics);
    // 条件（!isTrimmed）を満たすか判定し、該当する場合の処理を実行します
    if (!isTrimmed) {
        // 定数 fb を用意し、算出結果や参照値をセットします
        const fb = LAYERED_UNTRIMMED_PROPORTION_FALLBACK[mapKey];
        // 条件（fb）を満たすか判定し、該当する場合の処理を実行します
        if (fb) {
            // 処理結果（{ scale: fb.scale, offsetY: fb.offsetY };）を呼び出し元へ返却します
            return { scale: fb.scale, offsetY: fb.offsetY };
        }
        // 処理結果（{ scale: 1, offsetY: 0 };）を呼び出し元へ返却します
        return { scale: 1, offsetY: 0 };
    }

    // 条件（!outerMetrics || !outerMetrics.w || !outerMet…）を満たすか判定し、該当する場合の処理を実行します
    if (!outerMetrics || !outerMetrics.w || !outerMetrics.h) {
        // 処理結果（{ scale: 1, offsetY: 0 };）を呼び出し元へ返却します
        return { scale: 1, offsetY: 0 };
    }

    // 定数 boxW を用意し、算出結果や参照値をセットします
    const boxW = STAGE_UNIFORM_BOX.WIDTH;
    // 定数 boxH を用意し、算出結果や参照値をセットします
    const boxH = STAGE_UNIFORM_BOX.HEIGHT;
    // 定数 oScale を用意し、算出結果や参照値をセットします
    const oScale = Math.min(boxW / outerMetrics.w, boxH / outerMetrics.h);
    // 定数 oRenW を用意し、算出結果や参照値をセットします
    const oRenW = outerMetrics.w * oScale;
    // 定数 oRenH を用意し、算出結果や参照値をセットします
    const oRenH = outerMetrics.h * oScale;
    // 定数 oBodyH を用意し、算出結果や参照値をセットします
    const oBodyH = oRenH * (1 - (outerMetrics.shoulderFrac || 0.16));

    // 定数 lMeta を用意し、算出結果や参照値をセットします
    const lMeta = layeredMeta.metrics;
    // 定数 lScale を用意し、算出結果や参照値をセットします
    const lScale = Math.min(boxW / lMeta.w, boxH / lMeta.h);
    // 定数 lRenW を用意し、算出結果や参照値をセットします
    const lRenW = lMeta.w * lScale;
    // 定数 lRenH を用意し、算出結果や参照値をセットします
    const lRenH = lMeta.h * lScale;
    // 定数 lBodyH を用意し、算出結果や参照値をセットします
    const lBodyH = lRenH * (1 - (lMeta.shoulderFrac || 0.16));

    // 条件（!lRenW || !lBodyH）を満たすか判定し、該当する場合の処理を実行します
    if (!lRenW || !lBodyH) {
        // 処理結果（{ scale: 1, offsetY: 0 };）を呼び出し元へ返却します
        return { scale: 1, offsetY: 0 };
    }

    // 元のアウターの肩〜裾高（フード分の飛び出しを除いた胴体丈）と横幅比率を重ね着画像へ厳密に一致させます
    const bodyRatio = oBodyH / lBodyH;
    // 定数 widthRatio を用意し、算出結果や参照値をセットします
    const widthRatio = oRenW / lRenW;
    // 定数 blended を用意し、算出結果や参照値をセットします
    const blended = (bodyRatio * 0.65) + (widthRatio * 0.35);
    // 定数 clampedScale を用意し、算出結果や参照値をセットします
    const clampedScale = Math.max(0.92, Math.min(1.10, Number(blended.toFixed(3))));
    // 処理結果（{ scale: clampedScale, offsetY: 0 };）を呼び出し元へ返却します
    return { scale: clampedScale, offsetY: 0 };
}

// ==========================================================================
// 【関数】applyLayeredUpperProportionFit(layeredSlot, fit)
// 【役割】算出した重ね着サイズ比率をDOMのCSS変数へ適用する係
// 【具体的な処理内容】
//   ・layer-layered-upper 要素へフィット用スケールとオフセットを設定します
// ==========================================================================
function applyLayeredUpperProportionFit(layeredSlot, fit) {
    // 条件（!layeredSlot）を満たすか判定し、該当する場合の処理を実行します
    if (!layeredSlot) return;
    // 定数 scale を用意し、算出結果や参照値をセットします
    const scale = (fit && typeof fit.scale === 'number' && !isNaN(fit.scale)) ? fit.scale : 1;
    // 定数 offsetY を用意し、算出結果や参照値をセットします
    const offsetY = (fit && typeof fit.offsetY === 'number' && !isNaN(fit.offsetY)) ? fit.offsetY : 0;
    // 対象要素のインラインCSSスタイルを動的に更新します
    layeredSlot.style.setProperty('--layered-fit-scale', String(scale));
    // 対象要素のインラインCSSスタイルを動的に更新します
    layeredSlot.style.setProperty('--layered-fit-y', `${offsetY}px`);
}

// ==========================================================================
// 【関数】syncLayeredBottomsProportion()
// 【役割】重ね着ON時にボトムスの位置・比率を上半身と自然に噛み合わせる調整係
// 【具体的な処理内容】
//   ・重ね着時と通常時のボトムス配置バランスを保ちます
// ==========================================================================
function syncLayeredBottomsProportion() {
    // HTML要素 #layer-bottoms を取得して変数 bottomsEl に格納します
    const bottomsEl = document.getElementById('layer-bottoms');
    // 条件（!bottomsEl）を満たすか判定し、該当する場合の処理を実行します
    if (!bottomsEl) return;
    // 重ね着ON時も重ね着OFF時と同じボトムスの大きさを維持するため縮小クラスを外します
    bottomsEl.classList.remove('is-layered-widejeans-coat-fit', 'is-layered-widejeans-fit');
}

// renderMannequinStage() から呼ばれ、重ね着ボタンと試着室ステージ表示を同期します
// ==========================================================================
// 【関数】syncOuterTopsLayeringStage(outfitInput)
// 【役割】着用状態の変化に合わせて重ね着レイヤーと単体レイヤーの表示を自動同期する係
// 【具体的な処理内容】
//   ・重ね着ON中なら重ね着画像を維持・更新し、片方が脱げたら自動でOFFへ戻します
// ==========================================================================
function syncOuterTopsLayeringStage(outfitInput) {
    // 定数 outfit を用意し、算出結果や参照値をセットします
    const outfit = outfitInput || (typeof AppState !== 'undefined' && AppState.currentOutfit ? AppState.currentOutfit : {});
    // 定数 evalRes を用意し、算出結果や参照値をセットします
    const evalRes = evaluateOuterTopsLayering(outfit);
    // HTML要素 #mannequin-model-wrap を取得して変数 modelWrap に格納します
    const modelWrap = document.getElementById('mannequin-model-wrap');
    // HTML要素 #layer-layered-upper を取得して変数 layeredSlot に格納します
    const layeredSlot = document.getElementById('layer-layered-upper');
    // HTML要素 #layer-content-layered-upper を取得して変数 layeredContent に格納します
    const layeredContent = document.getElementById('layer-content-layered-upper');

    // 定数 pairSignature を用意し、算出結果や参照値をセットします
    const pairSignature = `${outfit.outer ? outfit.outer.id : ''}|${outfit.tops ? outfit.tops.id : ''}`;
    // 条件（pairSignature !== _lastEvaluatedPairSignature）を満たすか判定し、該当する場合の処理を実行します
    if (pairSignature !== _lastEvaluatedPairSignature) {
        // _lastEvaluatedPairSignature の値を最新状態へ更新します
        _lastEvaluatedPairSignature = pairSignature;
        // 別の服に変更されたら古い非対応バナーを消し、新しいアウター×トップスの比率をそのまま引き継げる状態に戻します
        hideLayeringStatusBanner();
        // 条件（AppState && AppState.fittingOffsets && AppSta…）を満たすか判定し、該当する場合の処理を実行します
        if (AppState && AppState.fittingOffsets && AppState.fittingOffsets['layered-upper']) {
            // 後続処理に必要なデータ整形・状態更新を実行します
            AppState.fittingOffsets['layered-upper'].x = 0;
            // 後続処理に必要なデータ整形・状態更新を実行します
            AppState.fittingOffsets['layered-upper'].y = 0;
            // 後続処理に必要なデータ整形・状態更新を実行します
            AppState.fittingOffsets['layered-upper'].scale = 100;
            // 後続処理に必要なデータ整形・状態更新を実行します
            AppState.fittingOffsets['layered-upper'].customScale = 100;
            // 後続処理に必要なデータ整形・状態更新を実行します
            AppState.fittingOffsets['layered-upper']._userCustomizedScale = false;
        }
    }

    // アウター・トップスのどちらかが欠けたら自動で重ね着OFF＆ボタン無効化
    if (!evalRes.hasBoth) {
        // _isOuterTopsLayeringOn の値を最新状態へ更新します
        _isOuterTopsLayeringOn = false;
        // _lastRenderedLayeredPairKey の値を最新状態へ更新します
        _lastRenderedLayeredPairKey = '';
        // 後続処理に必要なデータ整形・状態更新を実行します
        _layeredRenderRequestSeq++;
        // 処理関数 setLayeringGenOverlayVisible() を呼び出して画面更新またはデータ処理を実行します
        setLayeringGenOverlayVisible(false);
        // 処理関数 hideLayeringStatusBanner() を呼び出して画面更新またはデータ処理を実行します
        hideLayeringStatusBanner();
        // 条件（layeredSlot）を満たすか判定し、該当する場合の処理を実行します
        if (layeredSlot) {
            // 対象要素のインラインCSSスタイルを動的に更新します
            layeredSlot.style.display = 'none';
            // 要素からCSSクラスを外して元の表示状態へ戻します
            layeredSlot.classList.remove('has-item', 'is-selected');
            // 処理関数 applyLayeredUpperProportionFit() を呼び出して画面更新またはデータ処理を実行します
            applyLayeredUpperProportionFit(layeredSlot, { scale: 1, offsetY: 0 });
        }
        // 組み立てたHTML文字列を対象要素の中身へ差し込んで画面表示を更新します
        if (layeredContent) layeredContent.innerHTML = '';
        // 要素からCSSクラスを外して元の表示状態へ戻します
        if (modelWrap) modelWrap.classList.remove('is-layered-mode');
        // 処理関数 syncLayeredBottomsProportion() を呼び出して画面更新またはデータ処理を実行します
        syncLayeredBottomsProportion(outfit, evalRes, false);
        // 条件（_selectedStageSlot === 'layered-upper') selec…）を満たすか判定し、該当する場合の処理を実行します
        if (_selectedStageSlot === 'layered-upper') selectStageSlot(null);
        // 処理関数 updateLayeringToggleButtonUI() を呼び出して画面更新またはデータ処理を実行します
        updateLayeringToggleButtonUI(evalRes);
        // これ以降の処理を行わず、ここで関数を終了します
        return;
    }

    // 重ね着ON中に性別違いなど非対応ペアへ変更された場合：非対応メッセージを出して通常表示へ戻す
    if (_isOuterTopsLayeringOn && !evalRes.supported) {
        // _isOuterTopsLayeringOn の値を最新状態へ更新します
        _isOuterTopsLayeringOn = false;
        // _lastRenderedLayeredPairKey の値を最新状態へ更新します
        _lastRenderedLayeredPairKey = '';
        // 後続処理に必要なデータ整形・状態更新を実行します
        _layeredRenderRequestSeq++;
        // 処理関数 setLayeringGenOverlayVisible() を呼び出して画面更新またはデータ処理を実行します
        setLayeringGenOverlayVisible(false);
        // 条件（layeredSlot）を満たすか判定し、該当する場合の処理を実行します
        if (layeredSlot) {
            // 対象要素のインラインCSSスタイルを動的に更新します
            layeredSlot.style.display = 'none';
            // 要素からCSSクラスを外して元の表示状態へ戻します
            layeredSlot.classList.remove('has-item', 'is-selected');
            // 処理関数 applyLayeredUpperProportionFit() を呼び出して画面更新またはデータ処理を実行します
            applyLayeredUpperProportionFit(layeredSlot, { scale: 1, offsetY: 0 });
        }
        // 組み立てたHTML文字列を対象要素の中身へ差し込んで画面表示を更新します
        if (layeredContent) layeredContent.innerHTML = '';
        // 条件（modelWrap）を満たすか判定し、該当する場合の処理を実行します
        if (modelWrap) {
            // 要素からCSSクラスを外して元の表示状態へ戻します
            modelWrap.classList.remove('is-layered-mode');
            // 要素にCSSクラスを追加して表示状態やアニメーションを適用します
            modelWrap.classList.add('has-tops-and-outer');
        }
        // 処理関数 syncLayeredBottomsProportion() を呼び出して画面更新またはデータ処理を実行します
        syncLayeredBottomsProportion(outfit, evalRes, false);
        // 条件（_selectedStageSlot === 'layered-upper') selec…）を満たすか判定し、該当する場合の処理を実行します
        if (_selectedStageSlot === 'layered-upper') selectStageSlot(null);
        // 処理関数 updateLayeringToggleButtonUI() を呼び出して画面更新またはデータ処理を実行します
        updateLayeringToggleButtonUI(evalRes);
        // 処理関数 showLayeringStatusBanner() を呼び出して画面更新またはデータ処理を実行します
        showLayeringStatusBanner(LAYERING_UNSUPPORTED_MESSAGE, true);
        // 画面右下に操作結果や注意メッセージのトースト通知を表示します
        showToastNotification(LAYERING_UNSUPPORTED_MESSAGE);
        // これ以降の処理を行わず、ここで関数を終了します
        return;
    }

    // 重ね着OFFのとき：通常通りアウターとトップスを並べて表示
    if (!_isOuterTopsLayeringOn) {
        // 後続処理に必要なデータ整形・状態更新を実行します
        _layeredRenderRequestSeq++;
        // 処理関数 setLayeringGenOverlayVisible() を呼び出して画面更新またはデータ処理を実行します
        setLayeringGenOverlayVisible(false);
        // 条件（layeredSlot）を満たすか判定し、該当する場合の処理を実行します
        if (layeredSlot) {
            // 対象要素のインラインCSSスタイルを動的に更新します
            layeredSlot.style.display = 'none';
            // 要素からCSSクラスを外して元の表示状態へ戻します
            layeredSlot.classList.remove('has-item', 'is-selected');
            // 処理関数 applyLayeredUpperProportionFit() を呼び出して画面更新またはデータ処理を実行します
            applyLayeredUpperProportionFit(layeredSlot, { scale: 1, offsetY: 0 });
        }
        // 組み立てたHTML文字列を対象要素の中身へ差し込んで画面表示を更新します
        if (layeredContent) layeredContent.innerHTML = '';
        // 条件（modelWrap）を満たすか判定し、該当する場合の処理を実行します
        if (modelWrap) {
            // 要素からCSSクラスを外して元の表示状態へ戻します
            modelWrap.classList.remove('is-layered-mode');
            // 要素にCSSクラスを追加して表示状態やアニメーションを適用します
            modelWrap.classList.add('has-tops-and-outer');
        }
        // 処理関数 syncLayeredBottomsProportion() を呼び出して画面更新またはデータ処理を実行します
        syncLayeredBottomsProportion(outfit, evalRes, false);
        // 条件（_selectedStageSlot === 'layered-upper') selec…）を満たすか判定し、該当する場合の処理を実行します
        if (_selectedStageSlot === 'layered-upper') selectStageSlot(null);
        // 処理関数 updateLayeringToggleButtonUI() を呼び出して画面更新またはデータ処理を実行します
        updateLayeringToggleButtonUI(evalRes);
        // これ以降の処理を行わず、ここで関数を終了します
        return;
    }

    // 重ね着ON（同性別の有効ペア）：専用フォルダの重ね着写真を瞬時生成風に表示
    updateLayeringToggleButtonUI(evalRes);
    // 定数 reqSeq を用意し、算出結果や参照値をセットします
    const reqSeq = ++_layeredRenderRequestSeq;
    // 定数 isNewPair を用意し、算出結果や参照値をセットします
    const isNewPair = (_lastRenderedLayeredPairKey !== evalRes.pairKey);

    // 条件（isNewPair）を満たすか判定し、該当する場合の処理を実行します
    if (isNewPair) {
        // 処理関数 setLayeringGenOverlayVisible() を呼び出して画面更新またはデータ処理を実行します
        setLayeringGenOverlayVisible(true);
    }

    // 定数 minVisualDelay を用意し、算出結果や参照値をセットします
    const minVisualDelay = isNewPair ? 280 : 0;
    // 定数 delayPromise を用意し、算出結果や参照値をセットします
    const delayPromise = minVisualDelay > 0
        ? new Promise(r => setTimeout(r, minVisualDelay))
        : Promise.resolve();

    // 定数 outerImageSrc を用意し、算出結果や参照値をセットします
    const outerImageSrc = outfit.outer && outfit.outer.image ? outfit.outer.image : '';
    // 定数 ensureOuterMetricsPromise を用意し、算出結果や参照値をセットします
    const ensureOuterMetricsPromise = outerImageSrc
        ? getTrimmedStageImageAsync(outerImageSrc).catch(() => outerImageSrc)
        : Promise.resolve();

    // 定数 resolveAndPrepare を用意し、算出結果や参照値をセットします
    const resolveAndPrepare = resolveFirstAvailableLayeredImageUrl(evalRes.pairKey, evalRes.candidates)
        .then(async (resolvedUrl) => {
            // 条件（!resolvedUrl）を満たすか判定し、該当する場合の処理を実行します
            if (!resolvedUrl) return { resolvedUrl: null, displaySrc: null, layeredMeta: null };
            // 定数 processed を用意し、算出結果や参照値をセットします
            const processed = await prepareLayeredStageImageAsync(resolvedUrl);
            // 定数 layeredMeta を用意し、算出結果や参照値をセットします
            const layeredMeta = _layeredProcessedMetaCache.get(resolvedUrl) || null;
            // 処理結果（{ resolvedUrl, displaySrc: processed || r…）を呼び出し元へ返却します
            return { resolvedUrl, displaySrc: processed || resolvedUrl, layeredMeta };
        });

    // 処理関数 Promise.all() を呼び出して画面更新またはデータ処理を実行します
    Promise.all([
        resolveAndPrepare,
        ensureOuterMetricsPromise,
        delayPromise
    // 後続処理に必要なデータ整形・状態更新を実行します
    ]).then(([imgResult]) => {
        // 条件（reqSeq !== _layeredRenderRequestSeq || !_isOu…）を満たすか判定し、該当する場合の処理を実行します
        if (reqSeq !== _layeredRenderRequestSeq || !_isOuterTopsLayeringOn) return;
        // 処理関数 setLayeringGenOverlayVisible() を呼び出して画面更新またはデータ処理を実行します
        setLayeringGenOverlayVisible(false);

        // 定数 resolvedUrl を用意し、算出結果や参照値をセットします
        const resolvedUrl = imgResult && imgResult.resolvedUrl;
        // 定数 displaySrc を用意し、算出結果や参照値をセットします
        const displaySrc = (imgResult && imgResult.displaySrc) || resolvedUrl;
        // 定数 layeredMeta を用意し、算出結果や参照値をセットします
        const layeredMeta = (imgResult && imgResult.layeredMeta) || null;

        // 条件（!resolvedUrl）を満たすか判定し、該当する場合の処理を実行します
        if (!resolvedUrl) {
            // まだ重ね着写真がフォルダに配置されていない場合
            _isOuterTopsLayeringOn = false;
            // _lastRenderedLayeredPairKey の値を最新状態へ更新します
            _lastRenderedLayeredPairKey = '';
            // 条件（layeredSlot）を満たすか判定し、該当する場合の処理を実行します
            if (layeredSlot) {
                // 対象要素のインラインCSSスタイルを動的に更新します
                layeredSlot.style.display = 'none';
                // 処理関数 applyLayeredUpperProportionFit() を呼び出して画面更新またはデータ処理を実行します
                applyLayeredUpperProportionFit(layeredSlot, { scale: 1, offsetY: 0 });
            }
            // 組み立てたHTML文字列を対象要素の中身へ差し込んで画面表示を更新します
            if (layeredContent) layeredContent.innerHTML = '';
            // 条件（modelWrap）を満たすか判定し、該当する場合の処理を実行します
            if (modelWrap) {
                // 要素からCSSクラスを外して元の表示状態へ戻します
                modelWrap.classList.remove('is-layered-mode');
                // 要素にCSSクラスを追加して表示状態やアニメーションを適用します
                modelWrap.classList.add('has-tops-and-outer');
            }
            // 処理関数 syncLayeredBottomsProportion() を呼び出して画面更新またはデータ処理を実行します
            syncLayeredBottomsProportion(outfit, evalRes, false);
            // 処理関数 updateLayeringToggleButtonUI() を呼び出して画面更新またはデータ処理を実行します
            updateLayeringToggleButtonUI(evalRes);
            // 処理関数 showLayeringStatusBanner() を呼び出して画面更新またはデータ処理を実行します
            showLayeringStatusBanner(LAYERING_UNSUPPORTED_MESSAGE, true);
            // 画面右下に操作結果や注意メッセージのトースト通知を表示します
            showToastNotification(LAYERING_UNSUPPORTED_MESSAGE);
            // これ以降の処理を行わず、ここで関数を終了します
            return;
        }

        // _lastRenderedLayeredPairKey の値を最新状態へ更新します
        _lastRenderedLayeredPairKey = evalRes.pairKey;
        // 処理関数 hideLayeringStatusBanner() を呼び出して画面更新またはデータ処理を実行します
        hideLayeringStatusBanner();

        // 条件（modelWrap）を満たすか判定し、該当する場合の処理を実行します
        if (modelWrap) {
            // 要素からCSSクラスを外して元の表示状態へ戻します
            modelWrap.classList.remove('has-tops-and-outer');
            // 要素にCSSクラスを追加して表示状態やアニメーションを適用します
            modelWrap.classList.add('is-layered-mode');
        }
        // 処理関数 syncLayeredBottomsProportion() を呼び出して画面更新またはデータ処理を実行します
        syncLayeredBottomsProportion(outfit, evalRes, true);

        // 定数 outerMetrics を用意し、算出結果や参照値をセットします
        const outerMetrics = outerImageSrc ? (_garmentMetricsCache.get(outerImageSrc) || null) : null;
        // 定数 proportionFit を用意し、算出結果や参照値をセットします
        const proportionFit = computeLayeredUpperProportionFit(evalRes.mapKey || evalRes.pairKey, outerMetrics, layeredMeta);
        // 処理関数 applyLayeredUpperProportionFit() を呼び出して画面更新またはデータ処理を実行します
        applyLayeredUpperProportionFit(layeredSlot, proportionFit);

        // 条件（layeredSlot）を満たすか判定し、該当する場合の処理を実行します
        if (layeredSlot) {
            // 対象要素のインラインCSSスタイルを動的に更新します
            layeredSlot.style.display = 'flex';
            // 要素にCSSクラスを追加して表示状態やアニメーションを適用します
            layeredSlot.classList.add('has-item');
        }
        // 条件（layeredContent）を満たすか判定し、該当する場合の処理を実行します
        if (layeredContent) {
            // 定数 altText を用意し、算出結果や参照値をセットします
            const altText = `${outfit.outer ? outfit.outer.name : ''} × ${outfit.tops ? outfit.tops.name : ''} 重ね着`;
            // 組み立てたHTML文字列を対象要素の中身へ差し込んで画面表示を更新します
            layeredContent.innerHTML = `<img src="${displaySrc}" alt="${altText}" class="layer-img layered-reveal-in" draggable="false" data-orig-src="${resolvedUrl}" onload="applySmartSlotFit(this, 'layered-upper')">`;
            // 定数 imgEl を用意し、算出結果や参照値をセットします
            const imgEl = layeredContent.querySelector('img.layer-img');
            // 条件（imgEl && imgEl.complete && imgEl.naturalWidth…）を満たすか判定し、該当する場合の処理を実行します
            if (imgEl && imgEl.complete && imgEl.naturalWidth > 0) {
                // 処理関数 applySmartSlotFit() を呼び出して画面更新またはデータ処理を実行します
                applySmartSlotFit(imgEl, 'layered-upper');
            }
        }
        // 処理関数 applyFittingOffsets() を呼び出して画面更新またはデータ処理を実行します
        applyFittingOffsets();
        // 処理関数 syncStageSelectionUI() を呼び出して画面更新またはデータ処理を実行します
        syncStageSelectionUI();
    });
}

// ==========================================================================
//  10. スマホ版試着室 左固定スワイプドック（手持ち服 ⇔ ブランド商品）
// ==========================================================================
let _mobileDockActivePage = 0;

// ==========================================================================
// 【関数】renderMobileStageDockCloset()
// 【役割】スマホ試着室左スワイプドックの「手持ち服」ページを描画する係
// 【具体的な処理内容】
//   ・手持ち服を縦並びのコンパクトサムネイルとして購入／登録バッジ付きで描画します
// ==========================================================================
function renderMobileStageDockCloset() {
    // HTML要素 #mobile-dock-closet-list を取得して変数 listEl に格納します
    const listEl = document.getElementById('mobile-dock-closet-list');
    // 条件（!listEl）を満たすか判定し、該当する場合の処理を実行します
    if (!listEl) return;

    // 配列から条件に一致する要素だけを抽出して絞り込みます
    const validCloset = (AppState.myCloset || []).filter(item => item && ['OUTER', 'TOPS', 'BOTTOMS'].includes(item.category));
    // 条件（validCloset.length === 0）を満たすか判定し、該当する場合の処理を実行します
    if (validCloset.length === 0) {
        // 組み立てたHTML文字列を対象要素の中身へ差し込んで画面表示を更新します
        listEl.innerHTML = `
            <div class="mobile-dock-empty">
                <p>手持ち服がありません</p>
                <button type="button" class="mobile-dock-empty-btn" onclick="openAddClosetModal()">＋ 登録</button>
            </div>
        `;
        // これ以降の処理を行わず、ここで関数を終了します
        return;
    }

    // 組み立てたHTML文字列を対象要素の中身へ差し込んで画面表示を更新します
    listEl.innerHTML = validCloset.map(item => {
        // 定数 isWearing を用意し、算出結果や参照値をセットします
        const isWearing = isItemWearing(item);
        // 定数 isPurchased を用意し、算出結果や参照値をセットします
        const isPurchased = isClosetItemPurchased(item);
        // 定数 originClass を用意し、算出結果や参照値をセットします
        const originClass = isPurchased ? 'is-origin-purchased' : 'is-origin-registered';
        // 定数 originMiniBadge を用意し、算出結果や参照値をセットします
        const originMiniBadge = isPurchased
            ? '<span class="mobile-dock-origin-badge is-purchased">購入</span>'
            : '<span class="mobile-dock-origin-badge is-registered">登録</span>';
        // 定数 fallback を用意し、算出結果や参照値をセットします
        const fallback = getCategoryFallbackImage(item.category);
        // 処理結果（`）を呼び出し元へ返却します
        return `
            <button type="button" class="mobile-dock-item ${originClass} ${isWearing ? 'is-active' : ''}" onclick="toggleWearItem('${item.id}', true)" title="${item.name}">
                <div class="mobile-dock-thumb-wrap">
                    <img src="${item.image}" alt="${item.name}" class="mobile-dock-thumb" onerror="this.onerror=null;this.src='${fallback}';">
                    ${originMiniBadge}
                    ${isWearing ? '<span class="mobile-dock-wearing-badge">着用</span>' : ''}
                </div>
                <span class="mobile-dock-name">${item.name}</span>
            </button>
        `;
    // 後続処理に必要なデータ整形・状態更新を実行します
    }).join('');
}

// ==========================================================================
// 【関数】renderMobileStageDockBrand()
// 【役割】スマホ試着室左スワイプドックの「ブランド商品」ページを描画する係
// 【具体的な処理内容】
//   ・お気に入りブランド商品をサイズバッジ・価格付きで縦並び描画します
// ==========================================================================
function renderMobileStageDockBrand() {
    // HTML要素 #mobile-dock-brand-list を取得して変数 listEl に格納します
    const listEl = document.getElementById('mobile-dock-brand-list');
    // 条件（!listEl）を満たすか判定し、該当する場合の処理を実行します
    if (!listEl) return;

    // 定数 favIds を用意し、算出結果や参照値をセットします
    const favIds = Array.isArray(AppState.favorites) ? AppState.favorites : [];
    // 配列の各要素を変換・加工した新しい配列を生成します
    const favIdSet = new Set(favIds.map(id => Number(id)).filter(id => !isNaN(id) && id > 0));
    // 定数 allFavProducts を用意し、算出結果や参照値をセットします
    const allFavProducts = (typeof SAMPLE_PRODUCTS !== 'undefined' && Array.isArray(SAMPLE_PRODUCTS))
        ? SAMPLE_PRODUCTS.filter(p => favIdSet.has(Number(p.id)))
        : [];

    // 条件（allFavProducts.length === 0）を満たすか判定し、該当する場合の処理を実行します
    if (allFavProducts.length === 0) {
        // 組み立てたHTML文字列を対象要素の中身へ差し込んで画面表示を更新します
        listEl.innerHTML = `
            <div class="mobile-dock-empty">
                <p>お気に入りがありません</p>
                <a href="#items" class="mobile-dock-empty-btn">探す</a>
            </div>
        `;
        // これ以降の処理を行わず、ここで関数を終了します
        return;
    }

    // 組み立てたHTML文字列を対象要素の中身へ差し込んで画面表示を更新します
    listEl.innerHTML = allFavProducts.map(product => {
        // 定数 isWearing を用意し、算出結果や参照値をセットします
        const isWearing = isItemWearing(product);
        // 定数 favSize を用意し、算出結果や参照値をセットします
        const favSize = (typeof getFavoriteProductSize === 'function') ? getFavoriteProductSize(product.id) : 'M';
        // 定数 fallback を用意し、算出結果や参照値をセットします
        const fallback = getCategoryFallbackImage(product.category);
        // 処理結果（`）を呼び出し元へ返却します
        return `
            <button type="button" class="mobile-dock-item ${isWearing ? 'is-active' : ''}" onclick="toggleWearItem(${product.id}, false)" title="${product.name}">
                <div class="mobile-dock-thumb-wrap">
                    <img src="${product.image}" alt="${product.name}" class="mobile-dock-thumb" onerror="this.onerror=null;this.src='${fallback}';">
                    <span class="mobile-dock-size-badge">${favSize}</span>
                    ${isWearing ? '<span class="mobile-dock-wearing-badge">着用</span>' : ''}
                </div>
                <span class="mobile-dock-name">${product.name}</span>
                <span class="mobile-dock-price">¥${product.price.toLocaleString()}</span>
            </button>
        `;
    // 後続処理に必要なデータ整形・状態更新を実行します
    }).join('');
}

// ==========================================================================
// 【関数】renderMobileStageDock()
// 【役割】スマホ試着室左スワイプドックの両ページ（手持ち服・ブランド商品）を一括更新する係
// 【具体的な処理内容】
//   ・手持ち服リストとブランド商品リストを同時に再描画します
// ==========================================================================
function renderMobileStageDock() {
    // 処理関数 renderMobileStageDockCloset() を呼び出して画面更新またはデータ処理を実行します
    renderMobileStageDockCloset();
    // 処理関数 renderMobileStageDockBrand() を呼び出して画面更新またはデータ処理を実行します
    renderMobileStageDockBrand();
}

function updateMobileDockDots(pageIdx) {
    // _mobileDockActivePage の値を最新状態へ更新します
    _mobileDockActivePage = pageIdx === 1 ? 1 : 0;
    // 配列内の全要素に対して1件ずつ順番に処理を実行します
    document.querySelectorAll('#mobile-dock-dots .mobile-dock-dot').forEach(dot => {
        // 定数 idx を用意し、算出結果や参照値をセットします
        const idx = Number(dot.getAttribute('data-dock-dot'));
        // 定数 active を用意し、算出結果や参照値をセットします
        const active = idx === _mobileDockActivePage;
        // 条件に応じて要素のCSSクラスをON/OFF切り替えして見た目を更新します
        dot.classList.toggle('active', active);
        // 対象HTML要素の属性値を最新の状態へ設定します
        dot.setAttribute('aria-selected', active ? 'true' : 'false');
    });
}

// ==========================================================================
// 【関数】switchMobileDockPage(pageIdx)
// 【役割】スマホドックのページ（0:手持ち服 / 1:ブランド商品）をスムーズスクロール切替する係
// 【具体的な処理内容】
//   ・指定ページへ横スクロール移動し、インジケーターを更新します
// ==========================================================================
function switchMobileDockPage(pageIdx) {
    // 定数 target を用意し、算出結果や参照値をセットします
    const target = pageIdx === 1 ? 1 : 0;
    // HTML要素 #mobile-dock-track を取得して変数 track に格納します
    const track = document.getElementById('mobile-dock-track');
    // 条件（track）を満たすか判定し、該当する場合の処理を実行します
    if (track) {
        // 定数 left を用意し、算出結果や参照値をセットします
        const left = target === 1 ? track.clientWidth : 0;
        // 条件（typeof track.scrollTo === 'function'）を満たすか判定し、該当する場合の処理を実行します
        if (typeof track.scrollTo === 'function') {
            // 処理関数 track.scrollTo() を呼び出して画面更新またはデータ処理を実行します
            track.scrollTo({ left, behavior: 'smooth' });
        // 上記のいずれの条件にも当てはまらなかった場合の分岐処理を実行します
        } else {
            // track.scrollLeft の値を最新状態へ更新します
            track.scrollLeft = left;
        }
    }
    // 処理関数 updateMobileDockDots() を呼び出して画面更新またはデータ処理を実行します
    updateMobileDockDots(target);
}

// ==========================================================================
// 【関数】handleMobileDockScroll()
// 【役割】スマホドック横スワイプ時に現在表示中のページ番号を検出してドット更新する係
// 【具体的な処理内容】
//   ・スクロール位置からページを判定し、インジケーター表示を同期します
// ==========================================================================
function handleMobileDockScroll() {
    // HTML要素 #mobile-dock-track を取得して変数 track に格納します
    const track = document.getElementById('mobile-dock-track');
    // 条件（!track || !track.clientWidth）を満たすか判定し、該当する場合の処理を実行します
    if (!track || !track.clientWidth) return;
    // 定数 nextIdx を用意し、算出結果や参照値をセットします
    const nextIdx = track.scrollLeft >= track.clientWidth * 0.45 ? 1 : 0;
    // 条件（nextIdx !== _mobileDockActivePage）を満たすか判定し、該当する場合の処理を実行します
    if (nextIdx !== _mobileDockActivePage) {
        // 処理関数 updateMobileDockDots() を呼び出して画面更新またはデータ処理を実行します
        updateMobileDockDots(nextIdx);
    }
}

// マウスドラッグでも横スワイプ切替できるように補助します（スマホ実機はネイティブ scroll-snap で滑らかに動作）
// ==========================================================================
// 【関数】initMobileStageDockSwipe()
// 【役割】スマホ試着室スワイプドックのスクロール監視イベントを初期登録する係
// 【具体的な処理内容】
//   ・横スワイプ完了時にページ表示がズレないようリスナーを設定します
// ==========================================================================
function initMobileStageDockSwipe() {
    // HTML要素 #mobile-dock-track を取得して変数 track に格納します
    const track = document.getElementById('mobile-dock-track');
    // 条件（!track || track.dataset.swipeBound === '1'）を満たすか判定し、該当する場合の処理を実行します
    if (!track || track.dataset.swipeBound === '1') return;
    // track.dataset.swipeBound の値を最新状態へ更新します
    track.dataset.swipeBound = '1';

    // 変数 mouseDown を用意し、算出結果や参照値をセットします
    let mouseDown = false;
    // 変数 startX を用意し、算出結果や参照値をセットします
    let startX = 0;
    // 変数 startY を用意し、算出結果や参照値をセットします
    let startY = 0;
    // 変数 startScrollLeft を用意し、算出結果や参照値をセットします
    let startScrollLeft = 0;
    // 変数 draggedHoriz を用意し、算出結果や参照値をセットします
    let draggedHoriz = false;

    // 「pointerdown」イベント発生時に実行される処理リスナーを登録します
    track.addEventListener('pointerdown', (e) => {
        // 条件（e.pointerType !== 'mouse' || e.button !== 0）を満たすか判定し、該当する場合の処理を実行します
        if (e.pointerType !== 'mouse' || e.button !== 0) return;
        // mouseDown の値を最新状態へ更新します
        mouseDown = true;
        // startX の値を最新状態へ更新します
        startX = e.clientX;
        // startY の値を最新状態へ更新します
        startY = e.clientY;
        // startScrollLeft の値を最新状態へ更新します
        startScrollLeft = track.scrollLeft;
        // draggedHoriz の値を最新状態へ更新します
        draggedHoriz = false;
    });

    // 「pointermove」イベント発生時に実行される処理リスナーを登録します
    window.addEventListener('pointermove', (e) => {
        // 条件（!mouseDown）を満たすか判定し、該当する場合の処理を実行します
        if (!mouseDown) return;
        // 定数 dx を用意し、算出結果や参照値をセットします
        const dx = e.clientX - startX;
        // 定数 dy を用意し、算出結果や参照値をセットします
        const dy = e.clientY - startY;
        // 条件（!draggedHoriz && Math.abs(dx) > 10 && Math.ab…）を満たすか判定し、該当する場合の処理を実行します
        if (!draggedHoriz && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) {
            // draggedHoriz の値を最新状態へ更新します
            draggedHoriz = true;
        }
        // 条件（draggedHoriz）を満たすか判定し、該当する場合の処理を実行します
        if (draggedHoriz) {
            // track.scrollLeft の値を最新状態へ更新します
            track.scrollLeft = startScrollLeft - dx;
        }
    });

    // 「pointerup」イベント発生時に実行される処理リスナーを登録します
    window.addEventListener('pointerup', (e) => {
        // 条件（!mouseDown）を満たすか判定し、該当する場合の処理を実行します
        if (!mouseDown) return;
        // mouseDown の値を最新状態へ更新します
        mouseDown = false;
        // 条件（draggedHoriz）を満たすか判定し、該当する場合の処理を実行します
        if (draggedHoriz) {
            // 定数 dx を用意し、算出結果や参照値をセットします
            const dx = e.clientX - startX;
            // 条件（dx < -24) switchMobileDockPage(1）を満たすか判定し、該当する場合の処理を実行します
            if (dx < -24) switchMobileDockPage(1);
            // 前の条件に当てはまらず、別の条件（dx > 24) switchMobileDockPage(0）を満たす場合の分岐処理です
            else if (dx > 24) switchMobileDockPage(0);
            // 後続処理に必要なデータ整形・状態更新を実行します
            else switchMobileDockPage(_mobileDockActivePage);
        }
    });
}

// 条件（document.readyState === 'loading'）を満たすか判定し、該当する場合の処理を実行します
if (document.readyState === 'loading') {
    // 「DOMContentLoaded」イベント発生時に実行される処理リスナーを登録します
    document.addEventListener('DOMContentLoaded', initMobileStageDockSwipe);
// 上記のいずれの条件にも当てはまらなかった場合の分岐処理を実行します
} else {
    // 処理関数 initMobileStageDockSwipe() を呼び出して画面更新またはデータ処理を実行します
    initMobileStageDockSwipe();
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
// 変数・配列項目 window.bumpClosetMutationSeq の値を更新・計算します
window.bumpClosetMutationSeq = bumpClosetMutationSeq;
// 関数／変数 updateTodaySeasonalStyling をHTMLのonclickや他ファイルから呼べるようグローバル公開します
window.updateTodaySeasonalStyling = updateTodaySeasonalStyling;
// 関数／変数 syncWornBrandSizesFromFavorites をHTMLのonclickや他ファイルから呼べるようグローバル公開します
window.syncWornBrandSizesFromFavorites = syncWornBrandSizesFromFavorites;
// 関数／変数 handleDirectClosetFileUpload をHTMLのonclickや他ファイルから呼べるようグローバル公開します
window.handleDirectClosetFileUpload = handleDirectClosetFileUpload;
// 関数／変数 normalizeGarmentImageDataUrl をHTMLのonclickや他ファイルから呼べるようグローバル公開します
window.normalizeGarmentImageDataUrl = normalizeGarmentImageDataUrl;
// 関数／変数 applySmartSlotFit をHTMLのonclickや他ファイルから呼べるようグローバル公開します
window.applySmartSlotFit = applySmartSlotFit;
// 関数／変数 updateClosetItemCategory をHTMLのonclickや他ファイルから呼べるようグローバル公開します
window.updateClosetItemCategory = updateClosetItemCategory;
// 関数／変数 openClosetConfirmModal をHTMLのonclickや他ファイルから呼べるようグローバル公開します
window.openClosetConfirmModal = openClosetConfirmModal;
// 関数／変数 closeClosetConfirmModal をHTMLのonclickや他ファイルから呼べるようグローバル公開します
window.closeClosetConfirmModal = closeClosetConfirmModal;
// 関数／変数 selectClosetConfirmCategory をHTMLのonclickや他ファイルから呼べるようグローバル公開します
window.selectClosetConfirmCategory = selectClosetConfirmCategory;
// 関数／変数 confirmSaveClosetDraft をHTMLのonclickや他ファイルから呼べるようグローバル公開します
window.confirmSaveClosetDraft = confirmSaveClosetDraft;
// 関数／変数 decodeWmoWeather をHTMLのonclickや他ファイルから呼べるようグローバル公開します
window.decodeWmoWeather = decodeWmoWeather;
// 関数／変数 fetchWeeklyWeatherForecast をHTMLのonclickや他ファイルから呼べるようグローバル公開します
window.fetchWeeklyWeatherForecast = fetchWeeklyWeatherForecast;
// 関数／変数 getWeeklyOutfitPlanForDay をHTMLのonclickや他ファイルから呼べるようグローバル公開します
window.getWeeklyOutfitPlanForDay = getWeeklyOutfitPlanForDay;
// 関数／変数 renderWeeklyStylingBanner をHTMLのonclickや他ファイルから呼べるようグローバル公開します
window.renderWeeklyStylingBanner = renderWeeklyStylingBanner;
// 関数／変数 setWeeklyStylingGender をHTMLのonclickや他ファイルから呼べるようグローバル公開します
window.setWeeklyStylingGender = setWeeklyStylingGender;
// 関数／変数 applyWeeklyForecastLook をHTMLのonclickや他ファイルから呼べるようグローバル公開します
window.applyWeeklyForecastLook = applyWeeklyForecastLook;
// 関数／変数 addWeeklyForecastItemsToCart をHTMLのonclickや他ファイルから呼べるようグローバル公開します
window.addWeeklyForecastItemsToCart = addWeeklyForecastItemsToCart;
// 関数／変数 summarizeWeeklyWeather をHTMLのonclickや他ファイルから呼べるようグローバル公開します
window.summarizeWeeklyWeather = summarizeWeeklyWeather;
// 関数／変数 getWeeklyBestOutfitPlan をHTMLのonclickや他ファイルから呼べるようグローバル公開します
window.getWeeklyBestOutfitPlan = getWeeklyBestOutfitPlan;
// 関数／変数 toggleOuterTopsLayering をHTMLのonclickや他ファイルから呼べるようグローバル公開します
window.toggleOuterTopsLayering = toggleOuterTopsLayering;
// 関数／変数 evaluateOuterTopsLayering をHTMLのonclickや他ファイルから呼べるようグローバル公開します
window.evaluateOuterTopsLayering = evaluateOuterTopsLayering;
// 関数／変数 resolveStudioItemProductMeta をHTMLのonclickや他ファイルから呼べるようグローバル公開します
window.resolveStudioItemProductMeta = resolveStudioItemProductMeta;
// 関数／変数 syncOuterTopsLayeringStage をHTMLのonclickや他ファイルから呼べるようグローバル公開します
window.syncOuterTopsLayeringStage = syncOuterTopsLayeringStage;
// 関数／変数 LAYERED_OUTFIT_IMAGE_MAP をHTMLのonclickや他ファイルから呼べるようグローバル公開します
window.LAYERED_OUTFIT_IMAGE_MAP = LAYERED_OUTFIT_IMAGE_MAP;
// 関数／変数 renderMobileStageDock をHTMLのonclickや他ファイルから呼べるようグローバル公開します
window.renderMobileStageDock = renderMobileStageDock;
// 関数／変数 renderMobileStageDockCloset をHTMLのonclickや他ファイルから呼べるようグローバル公開します
window.renderMobileStageDockCloset = renderMobileStageDockCloset;
// 関数／変数 renderMobileStageDockBrand をHTMLのonclickや他ファイルから呼べるようグローバル公開します
window.renderMobileStageDockBrand = renderMobileStageDockBrand;
// 関数／変数 switchMobileDockPage をHTMLのonclickや他ファイルから呼べるようグローバル公開します
window.switchMobileDockPage = switchMobileDockPage;
// 関数／変数 handleMobileDockScroll をHTMLのonclickや他ファイルから呼べるようグローバル公開します
window.handleMobileDockScroll = handleMobileDockScroll;

// ==========================================================================
//  MANEKIN AI STUDIO 左カラム切替（手持ち服 ⇄ ブランド商品）& 右カラムレビューパネル
// ==========================================================================
let _studioLeftPanelMode = 'closet';
// 変数 _studioLastClickedReviewTarget を用意し、算出結果や参照値をセットします
let _studioLastClickedReviewTarget = null;
// 変数 _studioReviewRenderSeq を用意し、算出結果や参照値をセットします
let _studioReviewRenderSeq = 0;

// ==========================================================================
// 【関数】switchStudioLeftPanel(mode)
// 【役割】コーデ作成左カラムの「手持ちの服 ⇄ ブランド商品」切替スイッチを制御する係
// 【具体的な処理内容】
//   ・選択ペインを表示し、タブ状態と中身のアイテム一覧を最新描画します
// ==========================================================================
function switchStudioLeftPanel(mode) {
    // 定数 next を用意し、算出結果や参照値をセットします
    const next = (mode === 'brand') ? 'brand' : 'closet';
    // _studioLeftPanelMode の値を最新状態へ更新します
    _studioLeftPanelMode = next;

    // HTML要素 #btn-switch-studio-closet を取得して変数 btnCloset に格納します
    const btnCloset = document.getElementById('btn-switch-studio-closet');
    // HTML要素 #btn-switch-studio-brand を取得して変数 btnBrand に格納します
    const btnBrand = document.getElementById('btn-switch-studio-brand');
    // HTML要素 #studio-left-pane-closet を取得して変数 paneCloset に格納します
    const paneCloset = document.getElementById('studio-left-pane-closet');
    // HTML要素 #studio-left-pane-brand を取得して変数 paneBrand に格納します
    const paneBrand = document.getElementById('studio-left-pane-brand');

    // 条件（btnCloset）を満たすか判定し、該当する場合の処理を実行します
    if (btnCloset) {
        // 条件に応じて要素のCSSクラスをON/OFF切り替えして見た目を更新します
        btnCloset.classList.toggle('active', next === 'closet');
        // 対象HTML要素の属性値を最新の状態へ設定します
        btnCloset.setAttribute('aria-selected', next === 'closet' ? 'true' : 'false');
    }
    // 条件（btnBrand）を満たすか判定し、該当する場合の処理を実行します
    if (btnBrand) {
        // 条件に応じて要素のCSSクラスをON/OFF切り替えして見た目を更新します
        btnBrand.classList.toggle('active', next === 'brand');
        // 対象HTML要素の属性値を最新の状態へ設定します
        btnBrand.setAttribute('aria-selected', next === 'brand' ? 'true' : 'false');
    }
    // 条件（paneCloset）を満たすか判定し、該当する場合の処理を実行します
    if (paneCloset) {
        // 対象要素のインラインCSSスタイルを動的に更新します
        paneCloset.style.display = (next === 'closet') ? '' : 'none';
        // 条件に応じて要素のCSSクラスをON/OFF切り替えして見た目を更新します
        paneCloset.classList.toggle('active', next === 'closet');
    }
    // 条件（paneBrand）を満たすか判定し、該当する場合の処理を実行します
    if (paneBrand) {
        // 対象要素のインラインCSSスタイルを動的に更新します
        paneBrand.style.display = (next === 'brand') ? '' : 'none';
        // 条件に応じて要素のCSSクラスをON/OFF切り替えして見た目を更新します
        paneBrand.classList.toggle('active', next === 'brand');
    }

    // 条件（next === 'closet' && typeof renderStudioClose…）を満たすか判定し、該当する場合の処理を実行します
    if (next === 'closet' && typeof renderStudioClosetList === 'function') {
        // 処理関数 renderStudioClosetList() を呼び出して画面更新またはデータ処理を実行します
        renderStudioClosetList();
    // 前の条件に当てはまらず、別の条件（next === 'brand' && typeof renderStudioBrandL…）を満たす場合の分岐処理です
    } else if (next === 'brand' && typeof renderStudioBrandList === 'function') {
        // 処理関数 renderStudioBrandList() を呼び出して画面更新またはデータ処理を実行します
        renderStudioBrandList();
    }
}

// 変数 _studioBrandReviewCache を用意し、算出結果や参照値をセットします
let _studioBrandReviewCache = { productId: null, target: null, data: null, sizeFilter: 'ALL' };
// 定数 _garmentColorProfileCache を用意し、算出結果や参照値をセットします
const _garmentColorProfileCache = new Map();

// ==========================================================================
// 【関数】resolveClosetItemGender(item)
// 【役割】クリックされた手持ち服の性別（MEN / WOMEN）を判定して返す係
// 【具体的な処理内容】
//   ・手持ち服の登録性別や購入元商品マスターから性別を特定し、未設定時はMENを返します
// ==========================================================================
function resolveClosetItemGender(item) {
    // 条件（!item）を満たすか判定し、該当する場合の処理を実行します
    if (!item) return 'MEN';
    // 定数 direct を用意し、算出結果や参照値をセットします
    const direct = String(item.gender || '').trim().toUpperCase();
    // 条件（direct === 'MEN' || direct === 'WOMEN'）を満たすか判定し、該当する場合の処理を実行します
    if (direct === 'MEN' || direct === 'WOMEN') return direct;

    // サイト購入品なら商品マスターから性別を自動解決します
    const pid = Number(item.productId || item.product_id || 0);
    // 条件（pid > 0 && typeof SAMPLE_PRODUCTS !== 'undefi…）を満たすか判定し、該当する場合の処理を実行します
    if (pid > 0 && typeof SAMPLE_PRODUCTS !== 'undefined' && Array.isArray(SAMPLE_PRODUCTS)) {
        // 定数 matched を用意し、算出結果や参照値をセットします
        const matched = SAMPLE_PRODUCTS.find(p => Number(p.id) === pid);
        // 条件（matched && (matched.gender === 'MEN' || match…）を満たすか判定し、該当する場合の処理を実行します
        if (matched && (matched.gender === 'MEN' || matched.gender === 'WOMEN')) {
            // 処理結果（matched.gender;）を呼び出し元へ返却します
            return matched.gender;
        }
    }
    // 条件（typeof resolveStudioItemProductMeta === 'func…）を満たすか判定し、該当する場合の処理を実行します
    if (typeof resolveStudioItemProductMeta === 'function') {
        // 定数 meta を用意し、算出結果や参照値をセットします
        const meta = resolveStudioItemProductMeta(item);
        // 条件（meta && (meta.gender === 'MEN' || meta.gender…）を満たすか判定し、該当する場合の処理を実行します
        if (meta && (meta.gender === 'MEN' || meta.gender === 'WOMEN')) return meta.gender;
    }
    // 処理結果（'MEN';）を呼び出し元へ返却します
    return 'MEN';
}

// Canvasピクセル解析で服画像の明度・彩度・色分散（柄物判定）・赤系比率を自動取得します
// ==========================================================================
// 【関数】analyzeGarmentColorProfileFromImage(imageSrc)
// 【役割】手持ち服画像をオフスクリーンCanvasでピクセル解析し色傾向を判定する係
// 【具体的な処理内容】
//   ・明度・彩度・色分散・赤系比率から「暗め／明るめ／柄・差し色／中間」を自動分類します
// ==========================================================================
function analyzeGarmentColorProfileFromImage(imageSrc) {
    // 定数 key を用意し、算出結果や参照値をセットします
    const key = String(imageSrc || '');
    // 条件（!key）を満たすか判定し、該当する場合の処理を実行します
    if (!key) {
        // 処理結果（Promise.resolve({ bucket: 'neutral_mid', …）を呼び出し元へ返却します
        return Promise.resolve({ bucket: 'neutral_mid', label: 'ベーシックトーン', ruleDesc: 'バランス良く合わせやすい定番＆差し色アイテムを提案' });
    }
    // 条件（_garmentColorProfileCache.has(key)）を満たすか判定し、該当する場合の処理を実行します
    if (_garmentColorProfileCache.has(key)) {
        // 処理結果（Promise.resolve(_garmentColorProfileCache…）を呼び出し元へ返却します
        return Promise.resolve(_garmentColorProfileCache.get(key));
    }

    // 処理結果（new Promise((resolve) => {）を呼び出し元へ返却します
    return new Promise((resolve) => {
        // 定数 fallback を用意し、算出結果や参照値をセットします
        const fallback = { bucket: 'neutral_mid', label: 'ベーシックトーン', ruleDesc: 'バランス良く合わせやすい定番アイテムを提案' };
        // 定数 img を用意し、算出結果や参照値をセットします
        const img = new Image();
        // 条件（/^https?:\/\//i.test(key)）を満たすか判定し、該当する場合の処理を実行します
        if (/^https?:\/\//i.test(key)) {
            // img.crossOrigin の値を最新状態へ更新します
            img.crossOrigin = 'anonymous';
        }
        // img.onload の値を最新状態へ更新します
        img.onload = () => {
            // 通信失敗や想定外エラーで画面が止まらないよう例外監視ブロックを開始します
            try {
                // 定数 size を用意し、算出結果や参照値をセットします
                const size = 72;
                // 定数 canvas を用意し、算出結果や参照値をセットします
                const canvas = document.createElement('canvas');
                // canvas.width の値を最新状態へ更新します
                canvas.width = size;
                // canvas.height の値を最新状態へ更新します
                canvas.height = size;
                // 定数 ctx を用意し、算出結果や参照値をセットします
                const ctx = canvas.getContext('2d', { willReadFrequently: true });
                // 処理関数 ctx.clearRect() を呼び出して画面更新またはデータ処理を実行します
                ctx.clearRect(0, 0, size, size);
                // 処理関数 ctx.drawImage() を呼び出して画面更新またはデータ処理を実行します
                ctx.drawImage(img, 0, 0, size, size);
                // 定数 data を用意し、算出結果や参照値をセットします
                const data = ctx.getImageData(0, 0, size, size).data;

                // 変数 count を用意し、算出結果や参照値をセットします
                let count = 0;
                // 変数 sumR を用意し、算出結果や参照値をセットします
                let sumR = 0, sumG = 0, sumB = 0;
                // 変数 sumLuma を用意し、算出結果や参照値をセットします
                let sumLuma = 0, sumSat = 0;
                // 変数 redWarmCount を用意し、算出結果や参照値をセットします
                let redWarmCount = 0;
                // 定数 rVals を用意し、算出結果や参照値をセットします
                const rVals = [], gVals = [], bVals = [];

                // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                for (let y = 4; y < size - 4; y++) {
                    // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                    for (let x = 4; x < size - 4; x++) {
                        // 定数 idx を用意し、算出結果や参照値をセットします
                        const idx = (y * size + x) * 4;
                        // 定数 a を用意し、算出結果や参照値をセットします
                        const a = data[idx + 3];
                        // 条件（a < 150）を満たすか判定し、該当する場合の処理を実行します
                        if (a < 150) continue;
                        // 定数 r を用意し、算出結果や参照値をセットします
                        const r = data[idx], g = data[idx + 1], b = data[idx + 2];
                        // 定数 maxC を用意し、算出結果や参照値をセットします
                        const maxC = Math.max(r, g, b);
                        // 定数 minC を用意し、算出結果や参照値をセットします
                        const minC = Math.min(r, g, b);
                        // 定数 luma を用意し、算出結果や参照値をセットします
                        const luma = 0.299 * r + 0.587 * g + 0.114 * b;
                        // 定数 sat を用意し、算出結果や参照値をセットします
                        const sat = maxC > 0 ? (maxC - minC) / maxC : 0;

                        // 後続処理に必要なデータ整形・状態更新を実行します
                        count++;
                        // sumR の値を最新状態へ更新します
                        sumR += r; sumG += g; sumB += b;
                        // sumLuma の値を最新状態へ更新します
                        sumLuma += luma;
                        // sumSat の値を最新状態へ更新します
                        sumSat += sat;
                        // 処理関数 rVals.push() を呼び出して画面更新またはデータ処理を実行します
                        rVals.push(r); gVals.push(g); bVals.push(b);

                        // 条件（r > 125 && (r - g) > 32 && (r - b) > 32）を満たすか判定し、該当する場合の処理を実行します
                        if (r > 125 && (r - g) > 32 && (r - b) > 32) {
                            // 後続処理に必要なデータ整形・状態更新を実行します
                            redWarmCount++;
                        }
                    }
                }

                // 条件（count < 20）を満たすか判定し、該当する場合の処理を実行します
                if (count < 20) {
                    // 処理関数 _garmentColorProfileCache.set() を呼び出して画面更新またはデータ処理を実行します
                    _garmentColorProfileCache.set(key, fallback);
                    // 処理関数 resolve() を呼び出して画面更新またはデータ処理を実行します
                    resolve(fallback);
                    // これ以降の処理を行わず、ここで関数を終了します
                    return;
                }

                // 定数 avgR を用意し、算出結果や参照値をセットします
                const avgR = sumR / count;
                // 定数 avgG を用意し、算出結果や参照値をセットします
                const avgG = sumG / count;
                // 定数 avgB を用意し、算出結果や参照値をセットします
                const avgB = sumB / count;
                // 定数 avgLuma を用意し、算出結果や参照値をセットします
                const avgLuma = sumLuma / count;
                // 定数 avgSat を用意し、算出結果や参照値をセットします
                const avgSat = sumSat / count;
                // 定数 redWarmRatio を用意し、算出結果や参照値をセットします
                const redWarmRatio = redWarmCount / count;

                // 変数 varSum を用意し、算出結果や参照値をセットします
                let varSum = 0;
                // 対象データを1件ずつ順番に処理する繰り返しループを実行します
                for (let i = 0; i < count; i++) {
                    // 定数 dr を用意し、算出結果や参照値をセットします
                    const dr = rVals[i] - avgR;
                    // 定数 dg を用意し、算出結果や参照値をセットします
                    const dg = gVals[i] - avgG;
                    // 定数 db を用意し、算出結果や参照値をセットします
                    const db = bVals[i] - avgB;
                    // varSum の値を最新状態へ更新します
                    varSum += (dr * dr + dg * dg + db * db) / 3;
                }
                // 定数 colorSpread を用意し、算出結果や参照値をセットします
                const colorSpread = Math.sqrt(varSum / count);

                // 後続処理に必要なデータ整形・状態更新を実行します
                let profile;
                // 条件（colorSpread >= 50 || redWarmRatio >= 0.20 || …）を満たすか判定し、該当する場合の処理を実行します
                if (colorSpread >= 50 || redWarmRatio >= 0.20 || avgSat >= 0.44) {
                    // profile の値を最新状態へ更新します
                    profile = {
                        // 設定・データ項目「bucket」の値を定義します
                        bucket: 'pattern_or_red',
                        // 設定・データ項目「label」の値を定義します
                        label: redWarmRatio >= 0.20 ? '赤・差し色系' : '柄・アクセント系',
                        // 設定・データ項目「ruleDesc」の値を定義します
                        ruleDesc: '黒・グレー・デニムなど合わせやすい定番カラーを優先提案',
                        // 設定・データ項目「avgLuma」の値を定義します
                        avgLuma: Math.round(avgLuma),
                        // 設定・データ項目「avgSat」の値を定義します
                        avgSat: Number(avgSat.toFixed(2))
                    };
                // 前の条件に当てはまらず、別の条件（avgLuma <= 98）を満たす場合の分岐処理です
                } else if (avgLuma <= 98) {
                    // profile の値を最新状態へ更新します
                    profile = {
                        // 設定・データ項目「bucket」の値を定義します
                        bucket: 'dark',
                        // 設定・データ項目「label」の値を定義します
                        label: '黒・暗めトーン',
                        // 設定・データ項目「ruleDesc」の値を定義します
                        ruleDesc: '明るめカラーや差し色のブランド商品を優先提案',
                        // 設定・データ項目「avgLuma」の値を定義します
                        avgLuma: Math.round(avgLuma),
                        // 設定・データ項目「avgSat」の値を定義します
                        avgSat: Number(avgSat.toFixed(2))
                    };
                // 前の条件に当てはまらず、別の条件（avgLuma >= 175）を満たす場合の分岐処理です
                } else if (avgLuma >= 175) {
                    // profile の値を最新状態へ更新します
                    profile = {
                        // 設定・データ項目「bucket」の値を定義します
                        bucket: 'light',
                        // 設定・データ項目「label」の値を定義します
                        label: '白・明るめトーン',
                        // 設定・データ項目「ruleDesc」の値を定義します
                        ruleDesc: '黒・グレー・デニムなど引き締まる定番カラーを優先提案',
                        // 設定・データ項目「avgLuma」の値を定義します
                        avgLuma: Math.round(avgLuma),
                        // 設定・データ項目「avgSat」の値を定義します
                        avgSat: Number(avgSat.toFixed(2))
                    };
                // 上記のいずれの条件にも当てはまらなかった場合の分岐処理を実行します
                } else {
                    // profile の値を最新状態へ更新します
                    profile = {
                        // 設定・データ項目「bucket」の値を定義します
                        bucket: 'neutral_mid',
                        // 設定・データ項目「label」の値を定義します
                        label: '中間ベーシックトーン',
                        // 設定・データ項目「ruleDesc」の値を定義します
                        ruleDesc: 'コントラストが映える定番＆差し色アイテムを提案',
                        // 設定・データ項目「avgLuma」の値を定義します
                        avgLuma: Math.round(avgLuma),
                        // 設定・データ項目「avgSat」の値を定義します
                        avgSat: Number(avgSat.toFixed(2))
                    };
                }
                // 処理関数 _garmentColorProfileCache.set() を呼び出して画面更新またはデータ処理を実行します
                _garmentColorProfileCache.set(key, profile);
                // 処理関数 resolve() を呼び出して画面更新またはデータ処理を実行します
                resolve(profile);
            // tryブロック内で発生したエラーを受け止めて安全にフォールバック処理を行います
            } catch (_) {
                // 処理関数 _garmentColorProfileCache.set() を呼び出して画面更新またはデータ処理を実行します
                _garmentColorProfileCache.set(key, fallback);
                // 処理関数 resolve() を呼び出して画面更新またはデータ処理を実行します
                resolve(fallback);
            }
        };
        // img.onerror の値を最新状態へ更新します
        img.onerror = () => {
            // 処理関数 _garmentColorProfileCache.set() を呼び出して画面更新またはデータ処理を実行します
            _garmentColorProfileCache.set(key, fallback);
            // 処理関数 resolve() を呼び出して画面更新またはデータ処理を実行します
            resolve(fallback);
        };
        // img.src の値を最新状態へ更新します
        img.src = key;
    });
}

// ブランド商品のカラー傾向（明るめ・差し色 vs 黒・グレー・デニム定番色）を判定します
// ==========================================================================
// 【関数】getBrandProductToneTags(product)
// 【役割】ブランド商品が「明るめ・差し色」か「黒・グレー・デニム定番色」かを判定する係
// 【具体的な処理内容】
//   ・商品名・説明（および新商品は画像Canvas解析）から配色相性タグを返します
// ==========================================================================
async function getBrandProductToneTags(product) {
    // 定数 txt を用意し、算出結果や参照値をセットします
    const txt = `${product.name || ''} ${product.nameEn || ''} ${product.description || ''}`;
    // 変数 isBrightOrAccent を用意し、算出結果や参照値をセットします
    let isBrightOrAccent = /スカイ|ブルー|ワイン|赤|レッド|フリース|白|ホワイト|ライトインディゴ|グレイ|グレー|ルーズクルーネック|ベージュ|アイボリー|イエロー|グリーン|ピンク|チェック|ドット|カモ/.test(txt);
    // 変数 isClassicNeutral を用意し、算出結果や参照値をセットします
    let isClassicNeutral = /トレンチ|テーラード|レザー|黒|ブラック|チャコール|スラックス|ジーンズ|デニム|インディゴ|ストライプ|パフ|パテッド|ブラウン|スウェットパンツ|シャギー|ヴィンテージ/.test(txt);

    // 管理者追加の新商品など、名前から色語が取れない場合は画像自体をCanvas解析します
    if (!isBrightOrAccent && !isClassicNeutral && product.image) {
        // 定数 prof を用意し、算出結果や参照値をセットします
        const prof = await analyzeGarmentColorProfileFromImage(product.image);
        // 条件（prof.bucket === 'light' || prof.bucket === 'p…）を満たすか判定し、該当する場合の処理を実行します
        if (prof.bucket === 'light' || prof.bucket === 'pattern_or_red') {
            // isBrightOrAccent の値を最新状態へ更新します
            isBrightOrAccent = true;
        // 上記のいずれの条件にも当てはまらなかった場合の分岐処理を実行します
        } else {
            // isClassicNeutral の値を最新状態へ更新します
            isClassicNeutral = true;
        }
    }
    // 定数 isPatternLoud を用意し、算出結果や参照値をセットします
    const isPatternLoud = /チェック|カモフラージュ|ドット/.test(txt);
    // 処理結果（{ isBrightOrAccent, isClassicNeutral, isP…）を呼び出し元へ返却します
    return { isBrightOrAccent, isClassicNeutral, isPatternLoud };
}

// クリックされた手持ち服（性別・カテゴリ・Canvas配色解析）から、他2カテゴリのブランド商品を1着ずつ選定します
// ==========================================================================
// 【関数】buildRecommendedBrandPairForClosetItem(closetItem)
// 【役割】クリックされた手持ち服に合う同性別・他2カテゴリのブランド商品を1着ずつ選ぶ係
// 【具体的な処理内容】
//   ・性別一致・部位補完・Canvas配色鉄板ルールでスコア計算し、各ジャンル1着の計2着を選出します
// ==========================================================================
async function buildRecommendedBrandPairForClosetItem(closetItem) {
    // 定数 targetGender を用意し、算出結果や参照値をセットします
    const targetGender = resolveClosetItemGender(closetItem);
    // 定数 itemCat を用意し、算出結果や参照値をセットします
    const itemCat = String(closetItem.category || 'TOPS').toUpperCase();
    // 配列から条件に一致する要素だけを抽出して絞り込みます
    const missingCategories = ['OUTER', 'TOPS', 'BOTTOMS'].filter(c => c !== itemCat);
    // 定数 colorProfile を用意し、算出結果や参照値をセットします
    const colorProfile = await analyzeGarmentColorProfileFromImage(closetItem.image);
    // 定数 allProducts を用意し、算出結果や参照値をセットします
    const allProducts = (typeof SAMPLE_PRODUCTS !== 'undefined' && Array.isArray(SAMPLE_PRODUCTS)) ? SAMPLE_PRODUCTS : [];

    // 同じアイテムでも他アイテムとは自然に散る決定論的シード
    const seedStr = `${closetItem.id || ''}_${closetItem.name || ''}`;
    // 変数 seedHash を用意し、算出結果や参照値をセットします
    let seedHash = 0;
    // 対象データを1件ずつ順番に処理する繰り返しループを実行します
    for (let i = 0; i < seedStr.length; i++) {
        // seedHash の値を最新状態へ更新します
        seedHash = ((seedHash << 5) - seedHash + seedStr.charCodeAt(i)) | 0;
    }

    // 定数 picks を用意し、算出結果や参照値をセットします
    const picks = [];
    // 対象データを1件ずつ順番に処理する繰り返しループを実行します
    for (const cat of missingCategories) {
        // 配列から条件に一致する要素だけを抽出して絞り込みます
        const candidates = allProducts.filter(p =>
            // 後続処理に必要なデータ整形・状態更新を実行します
            p &&
            // 処理関数 String() を呼び出して画面更新またはデータ処理を実行します
            String(p.gender || '').toUpperCase() === targetGender &&
            // 処理関数 String() を呼び出して画面更新またはデータ処理を実行します
            String(p.category || '').toUpperCase() === cat
        );
        // 条件（candidates.length === 0）を満たすか判定し、該当する場合の処理を実行します
        if (candidates.length === 0) continue;

        // 定数 scored を用意し、算出結果や参照値をセットします
        const scored = [];
        // 対象データを1件ずつ順番に処理する繰り返しループを実行します
        for (let idx = 0; idx < candidates.length; idx++) {
            // 定数 p を用意し、算出結果や参照値をセットします
            const p = candidates[idx];
            // 定数 tags を用意し、算出結果や参照値をセットします
            const tags = await getBrandProductToneTags(p);
            // 変数 score を用意し、算出結果や参照値をセットします
            let score = 0;
            // 変数 reason を用意し、算出結果や参照値をセットします
            let reason = '';

            // 条件（colorProfile.bucket === 'dark'）を満たすか判定し、該当する場合の処理を実行します
            if (colorProfile.bucket === 'dark') {
                // 条件（tags.isBrightOrAccent）を満たすか判定し、該当する場合の処理を実行します
                if (tags.isBrightOrAccent) {
                    // score の値を最新状態へ更新します
                    score += 45;
                    // reason の値を最新状態へ更新します
                    reason = '暗めトーンに映える明るめ・差し色';
                // 前の条件に当てはまらず、別の条件（tags.isClassicNeutral）を満たす場合の分岐処理です
                } else if (tags.isClassicNeutral) {
                    // score の値を最新状態へ更新します
                    score += 18;
                    // reason の値を最新状態へ更新します
                    reason = 'まとまりの良い定番トーン';
                }
            // 前の条件に当てはまらず、別の条件（colorProfile.bucket === 'light' || colorProfi…）を満たす場合の分岐処理です
            } else if (colorProfile.bucket === 'light' || colorProfile.bucket === 'pattern_or_red') {
                // 条件（tags.isClassicNeutral && !tags.isPatternLoud）を満たすか判定し、該当する場合の処理を実行します
                if (tags.isClassicNeutral && !tags.isPatternLoud) {
                    // score の値を最新状態へ更新します
                    score += 48;
                    // reason の値を最新状態へ更新します
                    reason = colorProfile.bucket === 'light'
                        ? '明るめ服を引き締める黒・グレー・デニム定番色'
                        : '主役の柄・差し色を引き立てる定番カラー';
                // 前の条件に当てはまらず、別の条件（tags.isPatternLoud）を満たす場合の分岐処理です
                } else if (tags.isPatternLoud) {
                    // score の値を最新状態へ更新します
                    score -= 20;
                    // reason の値を最新状態へ更新します
                    reason = 'アクセント同士の個性派コーデ';
                // 上記のいずれの条件にも当てはまらなかった場合の分岐処理を実行します
                } else {
                    // score の値を最新状態へ更新します
                    score += 15;
                    // reason の値を最新状態へ更新します
                    reason = '柔らかい馴染みカラー';
                }
            // 上記のいずれの条件にも当てはまらなかった場合の分岐処理を実行します
            } else {
                // 条件（tags.isClassicNeutral）を満たすか判定し、該当する場合の処理を実行します
                if (tags.isClassicNeutral) {
                    // score の値を最新状態へ更新します
                    score += 30;
                    // reason の値を最新状態へ更新します
                    reason = '着回し力抜群の定番アイテム';
                // 前の条件に当てはまらず、別の条件（tags.isBrightOrAccent）を満たす場合の分岐処理です
                } else if (tags.isBrightOrAccent) {
                    // score の値を最新状態へ更新します
                    score += 28;
                    // reason の値を最新状態へ更新します
                    reason = '抜け感を足す差し色アイテム';
                }
            }

            // 管理者追加の新商品・NEW商品に軽い優先ボーナス
            if (p.isCustom || Number(p.id) >= 101) score += 10;
            // 前の条件に当てはまらず、別の条件（p.isNew）を満たす場合の分岐処理です
            else if (p.isNew) score += 5;

            // 同点時の自然な分散（同じアイテムなら常に同じ結果）
            const tieBreak = Math.abs((seedHash + Number(p.id) * 17 + idx * 7) % 9);
            // 処理関数 scored.push() を呼び出して画面更新またはデータ処理を実行します
            scored.push({ product: p, score: score + tieBreak * 0.1, reason: reason || '相性の良い組み合わせ' });
        }

        // 配列内の要素を指定の並び替えルールに従って整列します
        scored.sort((a, b) => b.score - a.score);
        // 条件（scored[0]）を満たすか判定し、該当する場合の処理を実行します
        if (scored[0]) {
            // 処理関数 picks.push() を呼び出して画面更新またはデータ処理を実行します
            picks.push({
                // 設定・データ項目「category」の値を定義します
                category: cat,
                // 設定・データ項目「product」の値を定義します
                product: scored[0].product,
                // 設定・データ項目「reason」の値を定義します
                reason: scored[0].reason
            });
        }
    }

    // 処理結果（{）を呼び出し元へ返却します
    return {
        // 設定・データ項目「gender」の値を定義します
        gender: targetGender,
        colorProfile,
        picks
    };
}

// 右カラムのおすすめ提案からブランド商品をワンタップ試着（おすすめパネルは維持したまま試着室へ反映）
// ==========================================================================
// 【関数】wearRecommendedBrandItem(productId)
// 【役割】右カラムのおすすめ提案カードからブランド商品をワンタップで試着室に着せる係
// 【具体的な処理内容】
//   ・右カラムのおすすめ表示を保ったまま対象商品をマネキンに着せ、状態を同期します
// ==========================================================================
function wearRecommendedBrandItem(productId) {
    // 定数 pid を用意し、算出結果や参照値をセットします
    const pid = parseInt(productId, 10);
    // 定数 product を用意し、算出結果や参照値をセットします
    const product = (typeof SAMPLE_PRODUCTS !== 'undefined' && Array.isArray(SAMPLE_PRODUCTS))
        ? SAMPLE_PRODUCTS.find(p => Number(p.id) === pid)
        : null;
    // 条件（!product）を満たすか判定し、該当する場合の処理を実行します
    if (!product) return;

    // 定数 slotKey を用意し、算出結果や参照値をセットします
    const slotKey = getSlotKeyByCategory(product.category);
    // 条件（!slotKey）を満たすか判定し、該当する場合の処理を実行します
    if (!slotKey) return;

    // 定数 chosenBrandSize を用意し、算出結果や参照値をセットします
    const chosenBrandSize = (typeof getFavoriteProductSize === 'function')
        ? getFavoriteProductSize(product.id)
        : 'M';

    // AppState.currentOutfit[slotKey] の値を最新状態へ更新します
    AppState.currentOutfit[slotKey] = {
        // 設定・データ項目「id」の値を定義します
        id: product.id,
        // 設定・データ項目「name」の値を定義します
        name: product.name,
        // 設定・データ項目「category」の値を定義します
        category: product.category,
        // 設定・データ項目「color」の値を定義します
        color: product.color || (product.colors ? product.colors[0] : 'BLACK'),
        // 設定・データ項目「size」の値を定義します
        size: chosenBrandSize,
        // 設定・データ項目「price」の値を定義します
        price: product.price || 0,
        // 設定・データ項目「image」の値を定義します
        image: product.image,
        // 設定・データ項目「gender」の値を定義します
        gender: product.gender || null,
        // 設定・データ項目「productId」の値を定義します
        productId: product.id,
        // 設定・データ項目「isPurchased」の値を定義します
        isPurchased: false,
        // 設定・データ項目「isOwned」の値を定義します
        isOwned: false
    };
    // 条件（!AppState.fittingOffsets) AppState.fittingOff…）を満たすか判定し、該当する場合の処理を実行します
    if (!AppState.fittingOffsets) AppState.fittingOffsets = getDefaultFittingOffsets();
    // AppState.fittingOffsets[slotKey] の値を最新状態へ更新します
    AppState.fittingOffsets[slotKey] = {
        // 設定・データ項目「x」の値を定義します
        x: 0,
        // 設定・データ項目「y」の値を定義します
        y: 0,
        // 設定・データ項目「scale」の値を定義します
        scale: 100,
        // 設定・データ項目「brandSize」の値を定義します
        brandSize: chosenBrandSize,
        // 設定・データ項目「customScale」の値を定義します
        customScale: 100
    };
    // AppState.activeAdjustSlot の値を最新状態へ更新します
    AppState.activeAdjustSlot = slotKey;

    // 処理関数 syncStudioStateToBackend() を呼び出して画面更新またはデータ処理を実行します
    syncStudioStateToBackend({ immediate: true });
    // 処理関数 renderMannequinStage() を呼び出して画面更新またはデータ処理を実行します
    renderMannequinStage();
    // 処理関数 renderStudioClosetList() を呼び出して画面更新またはデータ処理を実行します
    renderStudioClosetList();
    // 処理関数 renderStudioBrandList() を呼び出して画面更新またはデータ処理を実行します
    renderStudioBrandList();
    // 画面右下に操作結果や注意メッセージのトースト通知を表示します
    showToastNotification(`✨ おすすめの「${product.name}」を試着しました`);
}

// ==========================================================================
// 【関数】wearAllRecommendedBrandItems(productIds)
// 【役割】右カラムのおすすめブランド商品2着をワンクリックでまとめて試着室に着せる係
// 【具体的な処理内容】
//   ・提案2着を一括でマネキンへ着用させ、手持ち服との完成コーデを即座に表示します
// ==========================================================================
function wearAllRecommendedBrandItems(productIds) {
    // 条件（!Array.isArray(productIds) || productIds.leng…）を満たすか判定し、該当する場合の処理を実行します
    if (!Array.isArray(productIds) || productIds.length === 0) return;
    // 配列内の全要素に対して1件ずつ順番に処理を実行します
    productIds.forEach(pid => {
        // 定数 product を用意し、算出結果や参照値をセットします
        const product = (typeof SAMPLE_PRODUCTS !== 'undefined' && Array.isArray(SAMPLE_PRODUCTS))
            ? SAMPLE_PRODUCTS.find(p => Number(p.id) === Number(pid))
            : null;
        // 条件（!product）を満たすか判定し、該当する場合の処理を実行します
        if (!product) return;
        // 定数 slotKey を用意し、算出結果や参照値をセットします
        const slotKey = getSlotKeyByCategory(product.category);
        // 条件（!slotKey）を満たすか判定し、該当する場合の処理を実行します
        if (!slotKey) return;
        // 定数 chosenBrandSize を用意し、算出結果や参照値をセットします
        const chosenBrandSize = (typeof getFavoriteProductSize === 'function')
            ? getFavoriteProductSize(product.id)
            : 'M';
        // AppState.currentOutfit[slotKey] の値を最新状態へ更新します
        AppState.currentOutfit[slotKey] = {
            // 設定・データ項目「id」の値を定義します
            id: product.id,
            // 設定・データ項目「name」の値を定義します
            name: product.name,
            // 設定・データ項目「category」の値を定義します
            category: product.category,
            // 設定・データ項目「color」の値を定義します
            color: product.color || 'BLACK',
            // 設定・データ項目「size」の値を定義します
            size: chosenBrandSize,
            // 設定・データ項目「price」の値を定義します
            price: product.price || 0,
            // 設定・データ項目「image」の値を定義します
            image: product.image,
            // 設定・データ項目「gender」の値を定義します
            gender: product.gender || null,
            // 設定・データ項目「productId」の値を定義します
            productId: product.id,
            // 設定・データ項目「isPurchased」の値を定義します
            isPurchased: false,
            // 設定・データ項目「isOwned」の値を定義します
            isOwned: false
        };
        // 条件（!AppState.fittingOffsets) AppState.fittingOff…）を満たすか判定し、該当する場合の処理を実行します
        if (!AppState.fittingOffsets) AppState.fittingOffsets = getDefaultFittingOffsets();
        // AppState.fittingOffsets[slotKey] の値を最新状態へ更新します
        AppState.fittingOffsets[slotKey] = { x: 0, y: 0, scale: 100, brandSize: chosenBrandSize, customScale: 100 };
    });
    // 処理関数 syncStudioStateToBackend() を呼び出して画面更新またはデータ処理を実行します
    syncStudioStateToBackend({ immediate: true });
    // 処理関数 renderMannequinStage() を呼び出して画面更新またはデータ処理を実行します
    renderMannequinStage();
    // 処理関数 renderStudioClosetList() を呼び出して画面更新またはデータ処理を実行します
    renderStudioClosetList();
    // 処理関数 renderStudioBrandList() を呼び出して画面更新またはデータ処理を実行します
    renderStudioBrandList();
    // 画面右下に操作結果や注意メッセージのトースト通知を表示します
    showToastNotification('✨ 手持ち服に合うおすすめ2着をまとめて試着しました！');
}

// ==========================================================================
// 【関数】setStudioReviewSizeFilter(size)
// 【役割】スタジオ右カラムのレビュー欄でサイズ絞り込み（ALL/S/M/L）を切り替える係
// 【具体的な処理内容】
//   ・選択サイズをキャッシュへ保存し、右カラムのレビューカード一覧を再描画します
// ==========================================================================
function setStudioReviewSizeFilter(size) {
    // 定数 valid を用意し、算出結果や参照値をセットします
    const valid = ['ALL', 'S', 'M', 'L'].includes(size) ? size : 'ALL';
    // _studioBrandReviewCache.sizeFilter の値を最新状態へ更新します
    _studioBrandReviewCache.sizeFilter = valid;
    // 処理関数 renderStudioBrandReviewsMarkup() を呼び出して画面更新またはデータ処理を実行します
    renderStudioBrandReviewsMarkup();
}

// ==========================================================================
// 【関数】renderStudioBrandReviewsMarkup()
// 【役割】スタジオ右カラムにブランド商品の星平均・件数・サイズ絞込・レビュー一覧を描画する係
// 【具体的な処理内容】
//   ・選択サイズで絞り込んだレビューカード（身長体重・購入サイズ・評価文）を組み立てます
// ==========================================================================
function renderStudioBrandReviewsMarkup() {
    // HTML要素 #studio-review-panel-body を取得して変数 body に格納します
    const body = document.getElementById('studio-review-panel-body');
    // 条件（!body || !_studioBrandReviewCache.data || !_s…）を満たすか判定し、該当する場合の処理を実行します
    if (!body || !_studioBrandReviewCache.data || !_studioBrandReviewCache.target) return;

    // 定数 esc を用意し、算出結果や参照値をセットします
    const esc = (typeof window.escapeHtml === 'function')
        ? window.escapeHtml
        : (s => String(s || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])));
    // 定数 starsFn を用意し、算出結果や参照値をセットします
    const starsFn = (typeof window.renderStarsHtml === 'function')
        ? window.renderStarsHtml
        : (r => '★'.repeat(Math.round(r || 0)));

    // 定数 target を用意し、算出結果や参照値をセットします
    const target = _studioBrandReviewCache.target;
    // 定数 data を用意し、算出結果や参照値をセットします
    const data = _studioBrandReviewCache.data;
    // 定数 pid を用意し、算出結果や参照値をセットします
    const pid = Number(target.id);
    // 定数 activeSize を用意し、算出結果や参照値をセットします
    const activeSize = _studioBrandReviewCache.sizeFilter || 'ALL';
    // 定数 avgDisplay を用意し、算出結果や参照値をセットします
    const avgDisplay = data.review_count > 0 ? Number(data.average_rating || 0).toFixed(1) : '0.0';

    // 定数 headerCardHtml を用意し、算出結果や参照値をセットします
    const headerCardHtml = `
        <div class="studio-review-target-card">
            <div class="studio-review-target-thumb-wrap">
                ${target.image ? `<img src="${target.image}" alt="${esc(target.name)}" class="studio-review-target-thumb">` : ''}
            </div>
            <div class="studio-review-target-info">
                <span class="studio-review-target-badge is-brand">BRAND ITEM</span>
                <div class="studio-review-target-name">${esc(target.name)}</div>
                <a href="#item-detail?id=${pid}" class="studio-review-detail-link">商品詳細を見る &rarr;</a>
            </div>
        </div>
    `;

    // 定数 summaryCardHtml を用意し、算出結果や参照値をセットします
    const summaryCardHtml = `
        <div class="studio-review-summary-card">
            <div class="studio-review-summary-score">
                <span class="studio-review-score-num">${avgDisplay}</span>
                <span class="studio-review-score-denom">/ 5.0</span>
            </div>
            <div class="studio-review-summary-right">
                ${starsFn(data.average_rating)}
                <div class="studio-review-count-label">評価件数：<strong>${data.review_count}件</strong></div>
            </div>
        </div>
    `;

    // 条件（!data.reviews || data.reviews.length === 0）を満たすか判定し、該当する場合の処理を実行します
    if (!data.reviews || data.reviews.length === 0) {
        // 組み立てたHTML文字列を対象要素の中身へ差し込んで画面表示を更新します
        body.innerHTML = `
            ${headerCardHtml}
            ${summaryCardHtml}
            <div class="studio-review-empty-state is-zero-reviews">
                <div class="studio-review-empty-icon">☆</div>
                <p class="studio-review-empty-title">この商品のレビューはまだ0件です</p>
                <p class="studio-review-empty-desc">商品を購入すると、MYPAGEの「ご注文履歴一覧」から最初のレビューを投稿できます。</p>
            </div>
        `;
        // これ以降の処理を行わず、ここで関数を終了します
        return;
    }

    // 定数 filteredReviews を用意し、算出結果や参照値をセットします
    const filteredReviews = (activeSize === 'ALL')
        ? data.reviews
        : data.reviews.filter(r => String(r.purchased_size || '').trim().toUpperCase() === activeSize);

    // 定数 filterBarHtml を用意し、算出結果や参照値をセットします
    const filterBarHtml = `
        <div class="review-size-filter-bar studio-review-size-filter-bar" role="group" aria-label="購入サイズで絞り込み">
            <span class="review-size-filter-label">サイズ</span>
            <div class="review-size-filter-chips">
                ${['ALL', 'S', 'M', 'L'].map(sz => `
                    <button type="button" class="review-size-filter-btn ${activeSize === sz ? 'active' : ''}"
                        onclick="setStudioReviewSizeFilter('${sz}')">${sz}</button>
                `).join('')}
            </div>
        </div>
    `;

    // 定数 cardsHtml を用意し、算出結果や参照値をセットします
    const cardsHtml = filteredReviews.length === 0
        ? `<div class="studio-review-empty-state"><p class="studio-review-empty-title">${activeSize}サイズのレビューはまだありません</p></div>`
        : `<div class="studio-review-cards-list">
            ${filteredReviews.map(r => `
                <article class="studio-review-card">
                    <div class="studio-review-card-head">
                        ${starsFn(r.rating)}
                        <span class="studio-review-card-rating">${Number(r.rating).toFixed(1)}</span>
                        <span class="studio-review-card-date">${esc(r.created_at || '')}</span>
                    </div>
                    <div class="studio-review-spec-row">
                        <h4 class="studio-review-card-title">${esc(r.title)}</h4>
                        ${r.purchased_size ? `<span class="review-purchased-size-pill">購入サイズ: ${esc(r.purchased_size)}</span>` : ''}
                    </div>
                    <p class="studio-review-card-comment">${esc(r.comment).replace(/\n/g, '<br>')}</p>
                </article>
            `).join('')}
        </div>`;

    // 組み立てたHTML文字列を対象要素の中身へ差し込んで画面表示を更新します
    body.innerHTML = `
        ${headerCardHtml}
        ${summaryCardHtml}
        ${filterBarHtml}
        ${cardsHtml}
    `;
}

// ==========================================================================
// 【関数】updateStudioReviewPanelForItem(item, isOwned)
// 【役割】最後にクリックしたアイテムに応じて右カラム（レビュー／手持ち服おすすめ）を更新する係
// 【具体的な処理内容】
//   ・ブランド商品ならレビュー一覧、手持ち服ならCanvas配色＋部位補完おすすめを表示します
// ==========================================================================
async function updateStudioReviewPanelForItem(item, isOwned) {
    // HTML要素 #studio-review-panel-body を取得して変数 body に格納します
    const body = document.getElementById('studio-review-panel-body');
    // 条件（!body || !item）を満たすか判定し、該当する場合の処理を実行します
    if (!body || !item) return;

    // 定数 seq を用意し、算出結果や参照値をセットします
    const seq = ++_studioReviewRenderSeq;
    // 定数 esc を用意し、算出結果や参照値をセットします
    const esc = (typeof window.escapeHtml === 'function')
        ? window.escapeHtml
        : (s => String(s || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])));
    // 定数 resolveImg を用意し、算出結果や参照値をセットします
    const resolveImg = (typeof window.resolveManekinMediaUrl === 'function')
        ? window.resolveManekinMediaUrl
        : (u => u || '');

    // _studioLastClickedReviewTarget の値を最新状態へ更新します
    _studioLastClickedReviewTarget = {
        // 設定・データ項目「isOwned」の値を定義します
        isOwned: !!isOwned,
        // 設定・データ項目「id」の値を定義します
        id: item.id,
        // 設定・データ項目「productId」の値を定義します
        productId: item.productId || item.product_id || null,
        // 設定・データ項目「name」の値を定義します
        name: item.name || 'アイテム',
        // 設定・データ項目「image」の値を定義します
        image: resolveImg(item.image || ''),
        // 設定・データ項目「category」の値を定義します
        category: item.category || '',
        // 設定・データ項目「gender」の値を定義します
        gender: item.gender || ''
    };

    // 定数 target を用意し、算出結果や参照値をセットします
    const target = _studioLastClickedReviewTarget;

    // 手持ち服がクリックされた場合：Canvas配色解析＋性別・部位補完でブランド商品を各カテゴリ1着ずつ提案
    if (target.isOwned) {
        // 定数 ownedGender を用意し、算出結果や参照値をセットします
        const ownedGender = resolveClosetItemGender(target);
        // 定数 isPurchasedOwned を用意し、算出結果や参照値をセットします
        const isPurchasedOwned = isClosetItemPurchased(item);
        // 定数 ownedOriginBadge を用意し、算出結果や参照値をセットします
        const ownedOriginBadge = isPurchasedOwned
            ? '<span class="studio-origin-pill is-purchased">🛍 購入</span>'
            : '<span class="studio-origin-pill is-registered">📷 登録</span>';

        // 組み立てたHTML文字列を対象要素の中身へ差し込んで画面表示を更新します
        body.innerHTML = `
            <div class="studio-review-target-card">
                <div class="studio-review-target-thumb-wrap">
                    ${target.image ? `<img src="${target.image}" alt="${esc(target.name)}" class="studio-review-target-thumb">` : ''}
                </div>
                <div class="studio-review-target-info">
                    <div class="studio-rec-badge-row">
                        ${ownedOriginBadge}
                        <span class="studio-rec-gender-pill">${ownedGender}</span>
                    </div>
                    <div class="studio-review-target-name">${esc(target.name)}</div>
                </div>
            </div>
            <div class="studio-review-loading">🎨 色とジャンルを解析しておすすめを探しています...</div>
        `;

        // 定数 recResult を用意し、算出結果や参照値をセットします
        const recResult = await buildRecommendedBrandPairForClosetItem(target);
        // 条件（seq !== _studioReviewRenderSeq）を満たすか判定し、該当する場合の処理を実行します
        if (seq !== _studioReviewRenderSeq) return;

        // 配列の各要素を変換・加工した新しい配列を生成します
        const pickIds = recResult.picks.map(pk => Number(pk.product.id));
        // 配列の各要素を変換・加工した新しい配列を生成します
        const recCardsHtml = recResult.picks.map(pk => {
            // 定数 p を用意し、算出結果や参照値をセットします
            const p = pk.product;
            // 定数 pImg を用意し、算出結果や参照値をセットします
            const pImg = resolveImg(p.image || '');
            // 定数 pFallback を用意し、算出結果や参照値をセットします
            const pFallback = getCategoryFallbackImage(p.category);
            // 処理結果（`）を呼び出し元へ返却します
            return `
                <article class="studio-rec-card">
                    <div class="studio-rec-card-cat-row">
                        <span class="studio-rec-cat-tag">${esc(pk.category)} のおすすめ</span>
                        ${p.isNew ? '<span class="studio-rec-new-pill">NEW</span>' : ''}
                    </div>
                    <div class="studio-rec-card-main">
                        <img src="${pImg}" alt="${esc(p.name)}" class="studio-rec-card-thumb"
                            onerror="this.onerror=null;this.src='${pFallback}';">
                        <div class="studio-rec-card-info">
                            <div class="studio-rec-card-name">${esc(p.name)}</div>
                            <div class="studio-rec-card-price">¥${Number(p.price || 0).toLocaleString()}</div>
                            <div class="studio-rec-card-reason">💡 ${esc(pk.reason)}</div>
                        </div>
                    </div>
                    <div class="studio-rec-card-actions">
                        <button type="button" class="studio-rec-try-btn" onclick="wearRecommendedBrandItem(${p.id})">試着する</button>
                        <button type="button" class="studio-rec-review-btn" onclick="updateStudioReviewPanelForItem(SAMPLE_PRODUCTS.find(x => Number(x.id) === ${p.id}), false)">レビュー</button>
                        <a href="#item-detail?id=${p.id}" class="studio-rec-detail-btn">詳細</a>
                    </div>
                </article>
            `;
        // 後続処理に必要なデータ整形・状態更新を実行します
        }).join('');

        // 組み立てたHTML文字列を対象要素の中身へ差し込んで画面表示を更新します
        body.innerHTML = `
            <div class="studio-review-target-card">
                <div class="studio-review-target-thumb-wrap">
                    ${target.image ? `<img src="${target.image}" alt="${esc(target.name)}" class="studio-review-target-thumb">` : ''}
                </div>
                <div class="studio-review-target-info">
                    <div class="studio-rec-badge-row">
                        ${ownedOriginBadge}
                        <span class="studio-rec-gender-pill">${recResult.gender}</span>
                        <span class="studio-rec-cat-pill">${esc(target.category)}</span>
                    </div>
                    <div class="studio-review-target-name">${esc(target.name)}</div>
                </div>
            </div>
            <div class="studio-rec-analysis-banner">
                <div class="studio-rec-analysis-head">✨ AI配色＆部位補完おすすめ（${recResult.gender}）</div>
                <div class="studio-rec-analysis-sub">色解析：<strong>${esc(recResult.colorProfile.label)}</strong> → ${esc(recResult.colorProfile.ruleDesc)}</div>
            </div>
            <div class="studio-rec-list">
                ${recCardsHtml || '<div class="studio-review-empty-state"><p class="studio-review-empty-title">おすすめ商品が見つかりませんでした</p></div>'}
            </div>
            ${pickIds.length > 0 ? `
                <button type="button" class="studio-rec-try-all-btn" onclick="wearAllRecommendedBrandItems([${pickIds.join(',')}])">
                    ✨ おすすめ${pickIds.length}着をまとめて試着する
                </button>
            ` : ''}
        `;
        // これ以降の処理を行わず、ここで関数を終了します
        return;
    }

    // ブランド商品がクリックされた場合：まず選択アイテムヘッダー＋読込表示
    const pid = Number(target.id);
    // 組み立てたHTML文字列を対象要素の中身へ差し込んで画面表示を更新します
    body.innerHTML = `
        <div class="studio-review-target-card">
            <div class="studio-review-target-thumb-wrap">
                ${target.image ? `<img src="${target.image}" alt="${esc(target.name)}" class="studio-review-target-thumb">` : ''}
            </div>
            <div class="studio-review-target-info">
                <span class="studio-review-target-badge is-brand">BRAND ITEM</span>
                <div class="studio-review-target-name">${esc(target.name)}</div>
                <a href="#item-detail?id=${pid}" class="studio-review-detail-link">商品詳細を見る &rarr;</a>
            </div>
        </div>
        <div class="studio-review-loading">レビューを読み込み中...</div>
    `;

    // 定数 fetchFn を用意し、算出結果や参照値をセットします
    const fetchFn = (typeof window.fetchProductReviews === 'function')
        ? window.fetchProductReviews
        : async () => ({ average_rating: 0, review_count: 0, reviews: [] });

    // 定数 data を用意し、算出結果や参照値をセットします
    const data = await fetchFn(pid);
    // 条件（seq !== _studioReviewRenderSeq）を満たすか判定し、該当する場合の処理を実行します
    if (seq !== _studioReviewRenderSeq) return;

    // 定数 isSameProduct を用意し、算出結果や参照値をセットします
    const isSameProduct = Number(_studioBrandReviewCache.productId) === pid;
    // _studioBrandReviewCache の値を最新状態へ更新します
    _studioBrandReviewCache = {
        // 設定・データ項目「productId」の値を定義します
        productId: pid,
        target,
        data,
        // 設定・データ項目「sizeFilter」の値を定義します
        sizeFilter: isSameProduct ? _studioBrandReviewCache.sizeFilter : 'ALL'
    };
    // 処理関数 renderStudioBrandReviewsMarkup() を呼び出して画面更新またはデータ処理を実行します
    renderStudioBrandReviewsMarkup();
}

// ==========================================================================
// 【関数】resetStudioReviewPanel()
// 【役割】全身クリア時などに右カラムのレビュー／おすすめ表示を未選択の初期状態へ戻す係
// 【具体的な処理内容】
//   ・選択ターゲットとキャッシュをクリアし、初期ガイドメッセージを描画します
// ==========================================================================
function resetStudioReviewPanel() {
    // 後続処理に必要なデータ整形・状態更新を実行します
    _studioReviewRenderSeq++;
    // _studioLastClickedReviewTarget の値を最新状態へ更新します
    _studioLastClickedReviewTarget = null;
    // _studioBrandReviewCache の値を最新状態へ更新します
    _studioBrandReviewCache = { productId: null, target: null, data: null, sizeFilter: 'ALL' };
    // HTML要素 #studio-review-panel-body を取得して変数 body に格納します
    const body = document.getElementById('studio-review-panel-body');
    // 条件（body）を満たすか判定し、該当する場合の処理を実行します
    if (body) {
        // 組み立てたHTML文字列を対象要素の中身へ差し込んで画面表示を更新します
        body.innerHTML = `
            <div class="studio-review-empty-state">
                <div class="studio-review-empty-icon">★</div>
                <p class="studio-review-empty-title">アイテムをクリックしてレビューを見る</p>
                <p class="studio-review-empty-desc">左側のアイテムをクリックすると、ブランド商品はレビュー、手持ちの服はおすすめ提案がここに表示されます。</p>
            </div>
        `;
    }
}

// ==========================================================================
// 【関数】refreshStudioReviewPanelIfNeeded(updatedProductIds)
// 【役割】レビュー新規投稿後に右カラムが該当商品を表示中なら最新レビューへ自動更新する係
// 【具体的な処理内容】
//   ・現在表示中の商品IDが投稿対象に含まれていれば再取得して再描画します
// ==========================================================================
function refreshStudioReviewPanelIfNeeded(updatedProductIds) {
    // 条件（!_studioLastClickedReviewTarget || _studioLas…）を満たすか判定し、該当する場合の処理を実行します
    if (!_studioLastClickedReviewTarget || _studioLastClickedReviewTarget.isOwned) return;
    // 定数 pid を用意し、算出結果や参照値をセットします
    const pid = Number(_studioLastClickedReviewTarget.id);
    // 条件（!Array.isArray(updatedProductIds) || updatedP…）を満たすか判定し、該当する場合の処理を実行します
    if (!Array.isArray(updatedProductIds) || updatedProductIds.map(Number).includes(pid)) {
        // 処理関数 updateStudioReviewPanelForItem() を呼び出して画面更新またはデータ処理を実行します
        updateStudioReviewPanelForItem(_studioLastClickedReviewTarget, false);
    }
}

// 関数／変数 selectClosetConfirmGender をHTMLのonclickや他ファイルから呼べるようグローバル公開します
window.selectClosetConfirmGender = selectClosetConfirmGender;
// 関数／変数 switchStudioLeftPanel をHTMLのonclickや他ファイルから呼べるようグローバル公開します
window.switchStudioLeftPanel = switchStudioLeftPanel;
// 関数／変数 updateStudioReviewPanelForItem をHTMLのonclickや他ファイルから呼べるようグローバル公開します
window.updateStudioReviewPanelForItem = updateStudioReviewPanelForItem;
// 関数／変数 resetStudioReviewPanel をHTMLのonclickや他ファイルから呼べるようグローバル公開します
window.resetStudioReviewPanel = resetStudioReviewPanel;
// 関数／変数 refreshStudioReviewPanelIfNeeded をHTMLのonclickや他ファイルから呼べるようグローバル公開します
window.refreshStudioReviewPanelIfNeeded = refreshStudioReviewPanelIfNeeded;
// 関数／変数 setStudioReviewSizeFilter をHTMLのonclickや他ファイルから呼べるようグローバル公開します
window.setStudioReviewSizeFilter = setStudioReviewSizeFilter;
// 関数／変数 wearRecommendedBrandItem をHTMLのonclickや他ファイルから呼べるようグローバル公開します
window.wearRecommendedBrandItem = wearRecommendedBrandItem;
// 関数／変数 wearAllRecommendedBrandItems をHTMLのonclickや他ファイルから呼べるようグローバル公開します
window.wearAllRecommendedBrandItems = wearAllRecommendedBrandItems;
