// ==========================================================================
//  js/studio.js - MANEKIN AI 試着スタジオ総合エンジン
//  仮想試着マネキン制御、手持ち服のブラウザ完結AI背景透過＆形状自動認識、
//  位置・サイズ微調整、AIコーデ診断、保存ルックブック、MySQL状態同期を担当します。
// ==========================================================================

// ==========================================================================
//  1. 定数・アップロード一時状態・スタジオタブ切り替え制御
// ==========================================================================
// MANEKIN AIスタジオ上部のメインタブ（クローゼット / コーデ作成 / 保存済み）を切り替えます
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
function renderManekinStudio(activeTab = 'create') {
    // HTML 要素 #studio-closet-badge を取得して変数 closetBadge に格納します
    const closetBadge = document.getElementById('studio-closet-badge');
    // 条件（closetBadge）が成り立つか判定し、該当する場合の処理を実行します
    if (closetBadge) closetBadge.textContent = AppState.myCloset.length;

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
                        <select class="closet-cat-select" aria-label="カテゴリ変更" onchange="updateClosetItemCategory('${item.id}', this.value)">
                            <option value="OUTER" ${item.category === 'OUTER' ? 'selected' : ''}>アウター</option>
                            <option value="TOPS" ${item.category === 'TOPS' ? 'selected' : ''}>トップス</option>
                            <option value="BOTTOMS" ${item.category === 'BOTTOMS' ? 'selected' : ''}>ボトムス</option>
                        </select>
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


// 3列試着画面の左カラム「1. 手持ちの服」一覧カードを描画します（クリック着用対応）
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
            <div class="studio-item-card ${isWearing ? 'is-active' : ''}" onclick="toggleWearItem('${item.id}', true)" title="${isWearing ? 'クリックして脱がす' : 'クリックしてマネキンに試着'}">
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

    // 定数 favIds を宣言し、値（Array.isArray(AppState.favorites) ? Ap…）をセットします
    const favIds = Array.isArray(AppState.favorites) ? AppState.favorites : [];
    const favIdSet = new Set(favIds.map(id => Number(id)).filter(id => !isNaN(id) && id > 0));
    // 全商品マスター SAMPLE_PRODUCTS から条件に合う商品を検索・抽出して allFavProducts に入れます
    const allFavProducts = SAMPLE_PRODUCTS.filter(p => favIdSet.has(Number(p.id)));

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
                <p style="font-size: 0.78rem; line-height: 1.5; margin-bottom: 0;">商品一覧でハート（♥）を押してお気に入り登録すると、ここに表示されてマネキンに試着できます。</p>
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
            <div class="studio-item-card ${isWearing ? 'is-active' : ''}" onclick="toggleWearItem(${product.id}, false)" title="${isWearing ? 'クリックして脱がす' : 'クリックしてマネキンに試着'}">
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


// ==========================================================================
//  3. マネキン試着・着脱操作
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
        const chosenScale = !isOwned
            ? (BRAND_SIZE_SCALES[chosenBrandSize] || 100)
            : 100;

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

        const sizeNote = !isOwned ? `（${chosenBrandSize}サイズ）` : '';
        // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
        showToastNotification(`「${targetItem.name}」${sizeNote}をマネキンに試着しました`);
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
function syncWornBrandSizesFromFavorites() {
    if (!AppState || !AppState.currentOutfit) return;
    const slots = ['outer', 'tops', 'bottoms'];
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
    }
}


// カテゴリ文字列('OUTER'/'TOPS'/'BOTTOMS')をマネキンスロット名('outer'/'tops'/'bottoms')へ小文字正規化します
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
function resetMannequinOutfit(silent = false) {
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
function clearMannequin() {
    // 【関数呼出】resetMannequinOutfit()：マネキンの全3部位の服をすべて脱がせて初期状態に戻す
    resetMannequinOutfit(false);
}


// 画像読み込み失敗(onerror)時にカテゴリに応じた代用ブランド画像パスを返します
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
// 試着室表示用の「余白トリミング済み画像＋解剖学的ランドマーク＋3Dフィット補正画像」キャッシュ
const _trimmedStageGarmentCache = new Map();
const _garmentMetricsCache = new Map();
const _fittedStageGarmentCache = new Map();
const _openFrontOuterCache = new Map();

// 画像の透明余白をぴったりトリミングし、元の縦横比を一切変えずに正規化PNGと解剖学的特徴（肩位置・襟・身頃幅・ウエスト幅・重心）を同時計測します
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

                // 2. 服本体のランドマーク（肩ライン・襟元Y・身頃コア幅・ウエストバンド幅・水平重心）を精密計測します
                let shoulderFrac = 0.16;
                let collarYFrac = 0.04;
                let torsoWidthFrac = 0.56;
                let waistWidthFrac = 0.72;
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

                    // 中央帯（44%〜56%）の最上端から実際の襟ぐり位置（collarYFrac）を計測します
                    const colX1 = Math.max(minX, Math.round(minX + bW * 0.44));
                    const colX2 = Math.min(maxX, Math.round(minX + bW * 0.56));
                    for (let y = minY; y <= maxY; y++) {
                        let hit = false;
                        for (let x = colX1; x <= colX2; x++) {
                            if (px[(y * sw + x) * 4 + 3] > 24) {
                                hit = true;
                                break;
                            }
                        }
                        if (hit) {
                            collarYFrac = Math.max(0.0, Math.min(0.30, (y - minY) / bH));
                            break;
                        }
                    }

                    // 胴体コア幅（y=55%〜80%）を中央から左右へ透明隙間(>2px)に当たるまで走査し、開いた袖を除いた身頃幅を算出します
                    const centerPxX = Math.max(minX, Math.min(maxX, Math.round(minX + bW * centerXFrac)));
                    const torsoY1 = Math.round(minY + bH * 0.55);
                    const torsoY2 = Math.round(minY + bH * 0.80);
                    const torsoSpans = [];
                    for (let y = torsoY1; y <= torsoY2; y++) {
                        let lEdge = centerPxX;
                        let rEdge = centerPxX;
                        let gapL = 0;
                        for (let x = centerPxX; x >= minX; x--) {
                            if (px[(y * sw + x) * 4 + 3] > 24) {
                                lEdge = x;
                                gapL = 0;
                            } else if (++gapL > 2) {
                                break;
                            }
                        }
                        let gapR = 0;
                        for (let x = centerPxX; x <= maxX; x++) {
                            if (px[(y * sw + x) * 4 + 3] > 24) {
                                rEdge = x;
                                gapR = 0;
                            } else if (++gapR > 2) {
                                break;
                            }
                        }
                        if (rEdge > lEdge) torsoSpans.push((rEdge - lEdge + 1) / bW);
                    }
                    if (torsoSpans.length >= 3) {
                        torsoSpans.sort((a, b) => a - b);
                        const medTorso = torsoSpans[Math.floor(torsoSpans.length / 2)];
                        torsoWidthFrac = Math.max(0.38, Math.min(0.95, medTorso));
                    }

                    // ボトムスのウエストバンド幅（上部 y=3%〜12%）を計測して腰幅へピタッと合わせます
                    const wY1 = Math.round(minY + bH * 0.03);
                    const wY2 = Math.round(minY + bH * 0.12);
                    let wSum = 0, wCnt = 0;
                    for (let y = wY1; y <= wY2; y++) {
                        let rMin = maxX + 1, rMax = -1;
                        for (let x = minX; x <= maxX; x++) {
                            if (px[(y * sw + x) * 4 + 3] > 24) {
                                if (x < rMin) rMin = x;
                                if (x > rMax) rMax = x;
                            }
                        }
                        if (rMax >= rMin) {
                            wSum += (rMax - rMin + 1) / bW;
                            wCnt++;
                        }
                    }
                    if (wCnt > 0) {
                        waistWidthFrac = Math.max(0.35, Math.min(1.00, wSum / wCnt));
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
                    collarYFrac,
                    torsoWidthFrac,
                    waistWidthFrac,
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

// 平置き服の輪郭内にだけ立体円柱シェーディング（体への巻き付き感）を付与します
function applyBodyWrapShadingToCanvas(canvas, slot) {
    if (!canvas || !canvas.width || !canvas.height) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';

    // 体の丸みに沿う左右エッジシャドウ＋中央ハイライト
    const horiz = ctx.createLinearGradient(0, 0, w, 0);
    horiz.addColorStop(0.0, 'rgba(15, 23, 42, 0.14)');
    horiz.addColorStop(0.16, 'rgba(15, 23, 42, 0.04)');
    horiz.addColorStop(0.5, 'rgba(255, 255, 255, 0.06)');
    horiz.addColorStop(0.84, 'rgba(15, 23, 42, 0.04)');
    horiz.addColorStop(1.0, 'rgba(15, 23, 42, 0.14)');
    ctx.fillStyle = horiz;
    ctx.fillRect(0, 0, w, h);

    // 首元・ウエスト・裾に自然な奥行きシャドウを追加
    const vert = ctx.createLinearGradient(0, 0, 0, h);
    if (slot === 'bottoms') {
        vert.addColorStop(0.0, 'rgba(15, 23, 42, 0.10)');
        vert.addColorStop(0.14, 'rgba(0, 0, 0, 0)');
        vert.addColorStop(0.88, 'rgba(0, 0, 0, 0)');
        vert.addColorStop(1.0, 'rgba(15, 23, 42, 0.08)');
    } else {
        vert.addColorStop(0.0, 'rgba(15, 23, 42, 0.07)');
        vert.addColorStop(0.20, 'rgba(0, 0, 0, 0)');
        vert.addColorStop(0.86, 'rgba(0, 0, 0, 0)');
        vert.addColorStop(1.0, 'rgba(15, 23, 42, 0.10)');
    }
    ctx.fillStyle = vert;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
}

// 試着室専用に立体シェーディング（およびアウター前開き合成）を施したPNGを生成・キャッシュします（元画像は汚しません）
async function getFittedStageImageAsync(srcUrl, slot, { openFront = false } = {}) {
    const trimmedSrc = await getTrimmedStageImageAsync(srcUrl);
    if (!trimmedSrc || typeof document === 'undefined' || typeof Image === 'undefined') {
        return trimmedSrc;
    }
    const cacheMap = (slot === 'outer' && openFront) ? _openFrontOuterCache : _fittedStageGarmentCache;
    const cacheKey = `${slot}:${openFront ? 'open:' : ''}${trimmedSrc}`;
    if (cacheMap.has(cacheKey)) {
        return cacheMap.get(cacheKey);
    }

    return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
            try {
                const w = img.naturalWidth || img.width;
                const h = img.naturalHeight || img.height;
                if (!w || !h) return resolve(trimmedSrc);
                const canvas = document.createElement('canvas');
                canvas.width = w;
                canvas.height = h;
                const ctx = canvas.getContext('2d');

                if (slot === 'outer' && openFront) {
                    // 肩幅・袖位置を保ったまま、前身頃中央だけを裾へ向けて自然に観音開きし、中のトップスを見せます
                    const strips = 24;
                    const stripH = h / strips;
                    const halfW = w / 2;
                    for (let i = 0; i < strips; i++) {
                        const sy = i * stripH;
                        const sh = (i === strips - 1) ? (h - sy) : (stripH + 0.5);
                        const t = i / (strips - 1);
                        const gapHalf = w * (t < 0.12 ? 0.015 : (0.02 + Math.min(0.115, (t - 0.12) * 0.13)));
                        const sideTargetW = Math.max(4, halfW - gapHalf);
                        ctx.drawImage(img, 0, sy, halfW, sh, 0, sy, sideTargetW, sh);
                        ctx.drawImage(img, halfW, sy, halfW, sh, halfW + gapHalf, sy, sideTargetW, sh);

                        // 開いた前立ての内側にうっすら落とし影を付けて羽織り立体感を出します
                        const shadowW = Math.max(4, Math.round(w * 0.025));
                        const lGrad = ctx.createLinearGradient(sideTargetW - shadowW, 0, sideTargetW, 0);
                        lGrad.addColorStop(0, 'rgba(0,0,0,0)');
                        lGrad.addColorStop(1, 'rgba(15,23,42,0.22)');
                        ctx.save();
                        ctx.globalCompositeOperation = 'source-atop';
                        ctx.fillStyle = lGrad;
                        ctx.fillRect(sideTargetW - shadowW, sy, shadowW, sh);
                        const rStart = halfW + gapHalf;
                        const rGrad = ctx.createLinearGradient(rStart, 0, rStart + shadowW, 0);
                        rGrad.addColorStop(0, 'rgba(15,23,42,0.22)');
                        rGrad.addColorStop(1, 'rgba(0,0,0,0)');
                        ctx.fillStyle = rGrad;
                        ctx.fillRect(rStart, sy, shadowW, sh);
                        ctx.restore();
                    }
                } else {
                    ctx.drawImage(img, 0, 0, w, h);
                }

                applyBodyWrapShadingToCanvas(canvas, slot);
                const outUrl = canvas.toDataURL('image/png');
                if (_garmentMetricsCache.has(trimmedSrc) && !_garmentMetricsCache.has(outUrl)) {
                    _garmentMetricsCache.set(outUrl, _garmentMetricsCache.get(trimmedSrc));
                }
                cacheMap.set(cacheKey, outUrl);
                resolve(outUrl);
            } catch (e) {
                resolve(trimmedSrc);
            }
        };
        img.onerror = () => resolve(trimmedSrc);
        img.src = trimmedSrc;
    });
}

// 画像の透明余白をぴったりトリミングし、元の縦横比（アスペクト比）を一切変えずに最大辺 maxSide px に正規化した PNG DataURL を返します
async function normalizeGarmentImageDataUrl(srcUrl, maxSide = 680) {
    const res = await analyzeAndNormalizeGarment(srcUrl, maxSide);
    return res.dataUrl || srcUrl;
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

// 体型タイプ別のマネキン身体寸法（SVG描画と服自動フィットの共通基準値）
function getMannequinBodyMetrics(bodyType = 'standard') {
    const key = (bodyType === 'men' || bodyType === 'women') ? bodyType : 'standard';
    const map = {
        men: { shoulderHalf: 54, chestHalf: 42, waistHalf: 35, hipHalf: 41, neckHalf: 12, armWidth: 11, neckBaseY: 91, shoulderY: 102, waistY: 214, hipY: 254, ankleY: 446 },
        standard: { shoulderHalf: 50, chestHalf: 39, waistHalf: 32, hipHalf: 40, neckHalf: 11, armWidth: 10, neckBaseY: 91, shoulderY: 102, waistY: 214, hipY: 254, ankleY: 446 },
        women: { shoulderHalf: 45, chestHalf: 35, waistHalf: 28, hipHalf: 42, neckHalf: 9.5, armWidth: 9, neckBaseY: 91, shoulderY: 102, waistY: 214, hipY: 254, ankleY: 446 }
    };
    return map[key];
}

// マネキン試着室（280x480）の解剖学的アンカー基準座標（位置・サイズ微調整なしで全身が完璧に揃います）
const MANNEQUIN_ANCHORS = {
    SHOULDER_Y: 102,   // アウター・トップスの「実際の肩ライン」を揃える高さ（フードは自然に上へ出る）
    TOPS_BODY_H: 134,  // トップスの肩〜裾の統一丈（102px → 236px）
    OUTER_BODY_H: 146, // ショートアウターの肩〜裾の統一丈（102px → 248px：トップスを綺麗に包む）
    COAT_BODY_H: 220,  // ロングコートの肩〜裾の統一丈（102px → 322px：自然な膝丈）
    WAIST_Y: 210,      // ボトムスのウエスト開始位置（トップス裾236pxと自然に接続）
    BOTTOMS_H: 234     // ボトムスのウエスト〜足首の統一丈（210px → 444px）
};

// 試着室に服を表示するとき、各服本来の縦横比（naturalWidth / naturalHeight）を崩さず、
// マネキンの肩幅・胸幅・腰幅・首元位置へ吸い付くように自動フィットさせます
function applySmartSlotFit(imgElem, slot) {
    if (!imgElem) return;
    const nw = imgElem.naturalWidth || 0;
    const nh = imgElem.naturalHeight || 0;
    if (!nw || !nh) return;

    const origSrc = imgElem.getAttribute('data-orig-src') || imgElem.src;
    const metrics = _garmentMetricsCache.get(origSrc) || _garmentMetricsCache.get(imgElem.src) || null;
    const ratioWH = nw / nh;
    const ratioHW = nh / nw;
    const shoulderFrac = metrics ? metrics.shoulderFrac : (slot === 'outer' ? 0.18 : 0.15);
    const collarYFrac = (metrics && typeof metrics.collarYFrac === 'number') ? metrics.collarYFrac : 0.04;
    const torsoWidthFrac = (metrics && typeof metrics.torsoWidthFrac === 'number') ? metrics.torsoWidthFrac : 0.56;
    const waistWidthFrac = (metrics && typeof metrics.waistWidthFrac === 'number') ? metrics.waistWidthFrac : 0.72;
    const centerXFrac = metrics ? metrics.centerXFrac : 0.5;

    const avatarProfile = (typeof getAvatarProfile === 'function') ? getAvatarProfile() : { bodyType: 'standard' };
    const body = getMannequinBodyMetrics(avatarProfile.bodyType);

    let targetW = 0;
    let targetH = 0;
    let slotTop = null;
    let autoShiftX = 0;

    if (slot === 'tops') {
        // 身頃コア幅をマネキン胸幅へ合わせつつ、着丈基準とブレンドして袖が張る服でも体にフィットさせます
        const desiredTorsoW = body.chestHalf * 2 * 1.18;
        const wByTorso = desiredTorsoW / torsoWidthFrac;
        const bodyRatio = Math.max(0.55, 1 - shoulderFrac);
        const desiredBodyH = (body.waistY + 22) - body.shoulderY;
        const wByLen = (desiredBodyH / bodyRatio) * ratioWH;
        targetW = wByTorso * 0.58 + wByLen * 0.42;
        const minW = body.shoulderHalf * 2 * 1.06;
        const maxW = body.shoulderHalf * 2 * 1.62;
        targetW = Math.max(minW, Math.min(maxW, targetW));
        targetH = targetW / ratioWH;

        slotTop = Math.round(body.shoulderY - targetH * shoulderFrac);
        const minCollarTop = body.neckBaseY - 6;
        if (slotTop + targetH * collarYFrac < minCollarTop) {
            slotTop = Math.ceil(minCollarTop - targetH * collarYFrac);
        }
        slotTop = Math.max(18, slotTop);
        autoShiftX = Math.round((0.5 - centerXFrac) * targetW * 0.65);
    } else if (slot === 'outer') {
        const desiredTorsoW = body.chestHalf * 2 * 1.32;
        const wByTorso = desiredTorsoW / torsoWidthFrac;
        const bodyRatio = Math.max(0.55, 1 - shoulderFrac);
        const isLongCoat = (ratioHW > 1.38);
        const desiredBodyH = isLongCoat ? MANNEQUIN_ANCHORS.COAT_BODY_H : MANNEQUIN_ANCHORS.OUTER_BODY_H;
        const wByLen = (desiredBodyH / bodyRatio) * ratioWH;
        targetW = wByTorso * 0.55 + wByLen * 0.45;
        const minW = body.shoulderHalf * 2 * 1.18;
        const maxW = body.shoulderHalf * 2 * 1.82;
        targetW = Math.max(minW, Math.min(maxW, targetW));
        targetH = targetW / ratioWH;
        const maxOuterH = isLongCoat ? 305 : 230;
        if (targetH > maxOuterH) {
            targetH = maxOuterH;
            targetW = targetH * ratioWH;
        }

        slotTop = Math.round((body.shoulderY - 2) - targetH * shoulderFrac);
        const minCollarTop = body.neckBaseY - 8;
        if (slotTop + targetH * collarYFrac < minCollarTop) {
            slotTop = Math.ceil(minCollarTop - targetH * collarYFrac);
        }
        slotTop = Math.max(14, slotTop);
        autoShiftX = Math.round((0.5 - centerXFrac) * targetW * 0.65);
    } else if (slot === 'bottoms') {
        const desiredWaistW = body.hipHalf * 2 * 1.04;
        const wByWaist = desiredWaistW / waistWidthFrac;
        const desiredLen = (body.ankleY + 2) - (body.waistY - 2);
        const wByLen = desiredLen * ratioWH;
        targetW = wByWaist * 0.52 + wByLen * 0.48;
        const minW = body.hipHalf * 2 * 1.00;
        const maxW = body.hipHalf * 2 * 1.90;
        targetW = Math.max(minW, Math.min(maxW, targetW));
        targetH = Math.min(254, targetW / ratioWH);
        targetW = targetH * ratioWH;
        slotTop = body.waistY - 4;
        autoShiftX = Math.round((0.5 - centerXFrac) * targetW * 0.65);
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

}

// ==========================================================================
//  3.5 マイモデル（利用者の顔写真・肌の色・体型シルエット再現）
// ==========================================================================
function getDefaultAvatarProfile() {
    return {
        enabled: true,
        skinColor: '#E8BC9E',
        bodyType: 'standard', // 'standard' | 'men' | 'women'
        faceImage: '',
        faceScale: 100,
        faceOffsetY: 0,
        faceBrightness: 100,
        compareMode: false
    };
}

function getAvatarProfile() {
    const base = getDefaultAvatarProfile();
    const fromState = (typeof AppState !== 'undefined' && AppState.avatarProfile && typeof AppState.avatarProfile === 'object')
        ? AppState.avatarProfile
        : null;
    const fromOffsets = (typeof AppState !== 'undefined' && AppState.fittingOffsets && AppState.fittingOffsets._avatarProfile && typeof AppState.fittingOffsets._avatarProfile === 'object')
        ? AppState.fittingOffsets._avatarProfile
        : null;
    const merged = Object.assign(base, fromOffsets || {}, fromState || {});
    if (!/^#[0-9a-fA-F]{6}$/.test(String(merged.skinColor || ''))) {
        merged.skinColor = '#E8BC9E';
    }
    if (!['standard', 'men', 'women'].includes(merged.bodyType)) {
        merged.bodyType = 'standard';
    }
    return merged;
}

function syncAvatarProfileIntoOffsets(profile) {
    if (typeof AppState === 'undefined') return;
    const p = profile || getAvatarProfile();
    AppState.avatarProfile = { ...p };
    if (!AppState.fittingOffsets || typeof AppState.fittingOffsets !== 'object') {
        AppState.fittingOffsets = (typeof getDefaultFittingOffsets === 'function') ? getDefaultFittingOffsets() : {};
    }
    AppState.fittingOffsets._avatarProfile = { ...p };
}

function computeSkinShades(hex) {
    const clean = /^#?([0-9a-fA-F]{6})$/.exec(String(hex || '#E8BC9E'));
    const h = clean ? clean[1] : 'E8BC9E';
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    const toHex = (nr, ng, nb) => '#' + [nr, ng, nb].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
    return {
        base: `#${h.toUpperCase()}`,
        highlight: toHex(r + (255 - r) * 0.22, g + (255 - g) * 0.20, b + (255 - b) * 0.18),
        midShadow: toHex(r * 0.87, g * 0.84, b * 0.82),
        deepShadow: toHex(r * 0.72, g * 0.67, b * 0.64),
        outline: toHex(r * 0.60, g * 0.55, b * 0.52)
    };
}

// getMannequinBodyMetrics() の身体寸法に厳密一致する立体マネキンSVGを生成します
function buildMannequinBodySvg(skinHex = '#E8BC9E', bodyType = 'standard', hasFacePhoto = false, viewBox = '0 0 280 480', wornFlags = {}) {
    const shades = computeSkinShades(skinHex);
    const body = getMannequinBodyMetrics(bodyType);
    const shoulderHalf = body.shoulderHalf;
    const chestHalf = body.chestHalf;
    const waistHalf = body.waistHalf;
    const hipHalf = body.hipHalf;
    const neckHalf = body.neckHalf;
    const armWidth = body.armWidth;
    const armTuck = wornFlags && wornFlags.hasUpper ? 4 : 0;
    const hasBottoms = !!(wornFlags && wornFlags.hasBottoms);

    const cx = 140;
    const sL = cx - shoulderHalf;
    const sR = cx + shoulderHalf;
    const cL = cx - chestHalf;
    const cR = cx + chestHalf;
    const wL = cx - waistHalf;
    const wR = cx + waistHalf;
    const hL = cx - hipHalf;
    const hR = cx + hipHalf;
    const gradSuffix = viewBox === '0 0 280 480' ? 'stage' : 'modal';

    const faceFeatures = hasFacePhoto ? '' : `
        <g opacity="0.24" fill="${shades.deepShadow}">
            <path d="M127 42 Q132 40 136 42" stroke="${shades.deepShadow}" stroke-width="1.3" fill="none" stroke-linecap="round"/>
            <path d="M144 42 Q148 40 153 42" stroke="${shades.deepShadow}" stroke-width="1.3" fill="none" stroke-linecap="round"/>
            <path d="M140 44 L139 53 L142 54" stroke="${shades.deepShadow}" stroke-width="1.1" fill="none" stroke-linecap="round"/>
            <path d="M134 61 Q140 64 146 61" stroke="${shades.deepShadow}" stroke-width="1.2" fill="none" stroke-linecap="round"/>
        </g>
    `;

    const shoesMarkup = hasBottoms ? `
        <g class="mannequin-studio-shoes">
            <path d="M${cx - 28} 449 L${cx - 35} 465 C${cx - 37} 469 ${cx - 21} 470 ${cx - 16} 466 L${cx - 13} 449 Z" fill="#1e293b"/>
            <path d="M${cx + 13} 449 L${cx + 16} 466 C${cx + 21} 470 ${cx + 37} 469 ${cx + 35} 465 L${cx + 28} 449 Z" fill="#1e293b"/>
        </g>
    ` : '';

    return `
        <svg viewBox="${viewBox}" xmlns="http://www.w3.org/2000/svg" class="mannequin-avatar-svg" role="img" aria-label="マネキンシルエット">
            <defs>
                <linearGradient id="skinBodyGrad_${gradSuffix}" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stop-color="${shades.midShadow}"/>
                    <stop offset="30%" stop-color="${shades.highlight}"/>
                    <stop offset="55%" stop-color="${shades.base}"/>
                    <stop offset="100%" stop-color="${shades.midShadow}"/>
                </linearGradient>
                <radialGradient id="skinHeadGrad_${gradSuffix}" cx="45%" cy="38%" r="60%">
                    <stop offset="0%" stop-color="${shades.highlight}"/>
                    <stop offset="65%" stop-color="${shades.base}"/>
                    <stop offset="100%" stop-color="${shades.midShadow}"/>
                </radialGradient>
                <linearGradient id="skinLimbGrad_${gradSuffix}" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stop-color="${shades.midShadow}"/>
                    <stop offset="45%" stop-color="${shades.highlight}"/>
                    <stop offset="100%" stop-color="${shades.deepShadow}"/>
                </linearGradient>
            </defs>

            <!-- 足元接地シャドウ -->
            <ellipse cx="140" cy="469" rx="52" ry="7" fill="rgba(15, 23, 42, 0.14)"/>

            <!-- 左腕・右手（服着用時は袖内に収まるよう4px内側へ調整し、手先を自然に見せます） -->
            <path d="M${sL + 3 + armTuck} 106 C${sL - 5 + armTuck} 128 ${sL - 8 + armTuck} 182 ${sL - 10 + armTuck} 234 C${sL - 11 + armTuck} 248 ${sL - 8 + armTuck} 262 ${sL - 4 + armTuck} 264 C${sL + armTuck} 265 ${sL + 3 + armTuck} 254 ${sL + 5 + armTuck} 236 L${sL + armWidth + armTuck} 168 L${cL + 2} 134 Z"
                  fill="url(#skinLimbGrad_${gradSuffix})" stroke="${shades.outline}" stroke-width="0.6" stroke-opacity="0.45"/>
            <path d="M${sR - 3 - armTuck} 106 C${sR + 5 - armTuck} 128 ${sR + 8 - armTuck} 182 ${sR + 10 - armTuck} 234 C${sR + 11 - armTuck} 248 ${sR + 8 - armTuck} 262 ${sR + 4 - armTuck} 264 C${sR - armTuck} 265 ${sR - 3 - armTuck} 254 ${sR - 5 - armTuck} 236 L${sR - armWidth - armTuck} 168 L${cR - 2} 134 Z"
                  fill="url(#skinLimbGrad_${gradSuffix})" stroke="${shades.outline}" stroke-width="0.6" stroke-opacity="0.45"/>

            <!-- 両脚・足首・足先 -->
            <path d="M${hL + 3} 256 L${cx - 32} 348 L${cx - 28} 448 L${cx - 34} 465 C${cx - 36} 468 ${cx - 21} 469 ${cx - 17} 466 L${cx - 14} 448 L${cx - 8} 346 L${cx - 3} 276 L${cx + 3} 276 L${cx + 8} 346 L${cx + 14} 448 L${cx + 17} 466 C${cx + 21} 469 ${cx + 36} 468 ${cx + 34} 465 L${cx + 28} 448 L${cx + 32} 348 L${hR - 3} 256 Z"
                  fill="url(#skinBodyGrad_${gradSuffix})" stroke="${shades.outline}" stroke-width="0.6" stroke-opacity="0.45"/>
            ${shoesMarkup}

            <!-- 胴体・腰（Y=102 肩ライン 〜 Y=214 ウエスト 〜 Y=260 ヒップ） -->
            <path d="M${cx - neckHalf} 88
                     Q${cx - neckHalf - 8} 97 ${sL} 102
                     C${sL - 5} 104 ${sL - 3} 118 ${cL} 132
                     L${wL} 214
                     C${hL} 226 ${hL - 2} 248 ${hL + 3} 260
                     Q${cx} 274 ${hR - 3} 260
                     C${hR + 2} 248 ${hR} 226 ${wR} 214
                     L${cR} 132
                     C${sR + 3} 118 ${sR + 5} 104 ${sR} 102
                     Q${cx + neckHalf + 8} 97 ${cx + neckHalf} 88 Z"
                  fill="url(#skinBodyGrad_${gradSuffix})" stroke="${shades.outline}" stroke-width="0.7" stroke-opacity="0.45"/>

            <!-- 首・鎖骨シャドウ -->
            <path d="M${cx - neckHalf} 68 L${cx - neckHalf} 94 Q${cx} 104 ${cx + neckHalf} 94 L${cx + neckHalf} 68 Z"
                  fill="url(#skinBodyGrad_${gradSuffix})"/>
            <ellipse cx="140" cy="74" rx="${neckHalf}" ry="5" fill="${shades.deepShadow}" opacity="0.22"/>
            <path d="M${cx - 20} 106 Q${cx - 7} 110 ${cx - 2} 108 M${cx + 20} 106 Q${cx + 7} 110 ${cx + 2} 108"
                  stroke="${shades.deepShadow}" stroke-width="1.2" fill="none" opacity="0.32" stroke-linecap="round"/>

            <!-- 頭部（Y=18..74） -->
            <ellipse cx="140" cy="46" rx="22" ry="27" fill="url(#skinHeadGrad_${gradSuffix})" stroke="${shades.outline}" stroke-width="0.7" stroke-opacity="0.4"/>
            ${faceFeatures}
        </svg>
    `;
}

// 試着室ステージ上のマイモデル（顔写真・肌の色・体型）を更新します
function renderMannequinAvatar() {
    const profile = getAvatarProfile();
    const avatarLayer = document.getElementById('mannequin-avatar-layer');
    const bodyEl = document.getElementById('mannequin-avatar-body');
    const faceWrap = document.getElementById('mannequin-avatar-face-wrap');
    const faceImg = document.getElementById('mannequin-avatar-face-img');
    const avatarBtn = document.getElementById('btn-open-avatar-modal');
    const compareBtn = document.getElementById('btn-stage-compare-mode');

    const outfit = (typeof AppState !== 'undefined' && AppState.currentOutfit) ? AppState.currentOutfit : {};
    const hasBothUpper = !!(outfit.tops && outfit.tops.image) && !!(outfit.outer && outfit.outer.image);

    if (avatarBtn) {
        avatarBtn.classList.toggle('is-active', !!profile.enabled);
        avatarBtn.textContent = profile.enabled ? '👤 マイモデル ON' : '👤 顔・肌設定';
    }
    if (compareBtn) {
        compareBtn.style.display = (profile.enabled && hasBothUpper) ? 'inline-flex' : 'none';
        compareBtn.textContent = profile.compareMode ? '着用表示に戻す' : '並べて比較';
        compareBtn.classList.toggle('is-active', !!profile.compareMode);
    }

    if (!avatarLayer || !bodyEl) return;

    const showAvatar = !!profile.enabled && !(hasBothUpper && profile.compareMode);
    avatarLayer.classList.toggle('is-active', showAvatar);

    if (!showAvatar) {
        bodyEl.innerHTML = '';
        if (faceWrap) faceWrap.style.display = 'none';
        return;
    }

    const hasFace = !!(profile.faceImage && typeof profile.faceImage === 'string');
    const wornFlags = {
        hasUpper: !!(outfit.tops && outfit.tops.image) || !!(outfit.outer && outfit.outer.image),
        hasBottoms: !!(outfit.bottoms && outfit.bottoms.image)
    };
    bodyEl.innerHTML = buildMannequinBodySvg(profile.skinColor, profile.bodyType, hasFace, '0 0 280 480', wornFlags);

    if (faceWrap && faceImg) {
        if (hasFace) {
            faceWrap.style.display = 'block';
            faceImg.src = profile.faceImage;
            const fScale = Math.max(70, Math.min(135, Number(profile.faceScale) || 100)) / 100;
            const fY = Math.max(-20, Math.min(20, Number(profile.faceOffsetY) || 0));
            const fBright = Math.max(75, Math.min(130, Number(profile.faceBrightness) || 100));
            faceWrap.style.setProperty('--face-scale', String(fScale));
            faceWrap.style.setProperty('--face-y', `${fY}px`);
            faceImg.style.filter = `brightness(${fBright}%) contrast(1.03)`;
        } else {
            faceWrap.style.display = 'none';
            faceImg.removeAttribute('src');
        }
    }
}

function toggleStageCompareMode() {
    const profile = getAvatarProfile();
    profile.compareMode = !profile.compareMode;
    syncAvatarProfileIntoOffsets(profile);
    renderMannequinStage();
    syncStudioStateToBackend({ immediate: true });
}

// 顔写真モーダル内の編集中ドラフト状態
let _avatarModalDraft = null;

// Canvas上の顔（または上部の肌色クラスタ）領域を推定して矩形 { x, y, w, h } を返します
async function detectFaceRegionFromCanvas(canvas) {
    const w = canvas.width;
    const h = canvas.height;
    if (typeof window !== 'undefined' && typeof window.FaceDetector === 'function') {
        try {
            const detector = new window.FaceDetector({ fastMode: true, maxDetectedFaces: 1 });
            const faces = await detector.detect(canvas);
            if (faces && faces.length > 0 && faces[0].boundingBox) {
                const b = faces[0].boundingBox;
                if (b.width > 16 && b.height > 16) {
                    return { x: b.x, y: b.y, w: b.width, h: b.height };
                }
            }
        } catch (err) {
            // FaceDetector 非対応時は下の肌クラスタ解析へフォールバック
        }
    }

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const data = ctx.getImageData(0, 0, w, h).data;
    const scanMaxY = Math.floor(h * 0.78);
    let minSX = w, maxSX = 0, minSY = h, maxSY = 0, sCount = 0;
    for (let y = 0; y < scanMaxY; y += 2) {
        for (let x = 0; x < w; x += 2) {
            const i = (y * w + x) * 4;
            if (data[i + 3] < 120) continue;
            if (isSkinToneRGB(data[i], data[i + 1], data[i + 2])) {
                sCount++;
                if (x < minSX) minSX = x;
                if (x > maxSX) maxSX = x;
                if (y < minSY) minSY = y;
                if (y > maxSY) maxSY = y;
            }
        }
    }
    if (sCount >= 40 && maxSX > minSX + 16 && maxSY > minSY + 16) {
        const bw = maxSX - minSX;
        const bh = Math.min(maxSY - minSY, bw * 1.38);
        return { x: minSX, y: minSY, w: bw, h: bh };
    }
    return {
        x: Math.round(w * 0.22),
        y: Math.round(h * 0.12),
        w: Math.round(w * 0.56),
        h: Math.round(h * 0.56)
    };
}

// 顔領域の中央付近（頬・額）から代表肌色を中央値サンプリングして #RRGGBB で返します
function extractSkinToneFromCanvas(canvas, faceBox) {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const w = canvas.width;
    const h = canvas.height;
    const bx = Math.max(0, Math.round(faceBox.x + faceBox.w * 0.22));
    const by = Math.max(0, Math.round(faceBox.y + faceBox.h * 0.22));
    const bw = Math.max(8, Math.min(w - bx, Math.round(faceBox.w * 0.56)));
    const bh = Math.max(8, Math.min(h - by, Math.round(faceBox.h * 0.56)));
    const px = ctx.getImageData(bx, by, bw, bh).data;

    const rs = [], gs = [], bs = [];
    for (let i = 0; i < px.length; i += 4) {
        if (px[i + 3] < 180) continue;
        const r = px[i], g = px[i + 1], b = px[i + 2];
        if (isSkinToneRGB(r, g, b)) {
            rs.push(r);
            gs.push(g);
            bs.push(b);
        }
    }
    if (rs.length < 12) {
        for (let i = 0; i < px.length; i += 8) {
            if (px[i + 3] >= 180 && (px[i] + px[i + 1] + px[i + 2]) > 140) {
                rs.push(px[i]);
                gs.push(px[i + 1]);
                bs.push(px[i + 2]);
            }
        }
    }
    if (rs.length === 0) return '#E8BC9E';
    rs.sort((a, b) => a - b);
    gs.sort((a, b) => a - b);
    bs.sort((a, b) => a - b);
    const mid = Math.floor(rs.length / 2);
    const toHex = (n) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, '0');
    return `#${toHex(rs[mid])}${toHex(gs[mid])}${toHex(bs[mid])}`.toUpperCase();
}

// アップロードされた顔写真から顔領域を切り抜き、背景除去（任意）＋肌色自動抽出＋軽量DataURL化を行います
async function processUserFacePhoto(file) {
    const srcUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (ev) => resolve(ev.target.result);
        reader.onerror = () => reject(new Error('顔写真の読み込みに失敗しました'));
        reader.readAsDataURL(file);
    });
    const img = await new Promise((resolve, reject) => {
        const im = new Image();
        im.onload = () => resolve(im);
        im.onerror = () => reject(new Error('画像デコードに失敗しました'));
        im.src = srcUrl;
    });

    const nw = img.naturalWidth || img.width;
    const nh = img.naturalHeight || img.height;
    const scanScale = Math.min(1, 512 / Math.max(nw, nh));
    const sw = Math.max(1, Math.round(nw * scanScale));
    const sh = Math.max(1, Math.round(nh * scanScale));
    const scanCanvas = document.createElement('canvas');
    scanCanvas.width = sw;
    scanCanvas.height = sh;
    scanCanvas.getContext('2d').drawImage(img, 0, 0, sw, sh);

    const faceBox = await detectFaceRegionFromCanvas(scanCanvas);
    const extractedSkinHex = extractSkinToneFromCanvas(scanCanvas, faceBox);

    // 顔周りに程よく余裕を持たせて縦長ポートレート（240x280）にクロップします
    const padX = faceBox.w * 0.28;
    const padTop = faceBox.h * 0.34;
    const padBottom = faceBox.h * 0.24;
    const cx1 = Math.max(0, (faceBox.x - padX) / scanScale);
    const cy1 = Math.max(0, (faceBox.y - padTop) / scanScale);
    const cwOrig = Math.min(nw - cx1, (faceBox.w + padX * 2) / scanScale);
    const chOrig = Math.min(nh - cy1, (faceBox.h + padTop + padBottom) / scanScale);

    const cropCanvas = document.createElement('canvas');
    cropCanvas.width = 240;
    cropCanvas.height = 280;
    cropCanvas.getContext('2d').drawImage(img, cx1, cy1, cwOrig, chOrig, 0, 0, 240, 280);
    let finalFaceDataUrl = cropCanvas.toDataURL('image/png');

    // 背景透過モジュールが読み込み済みであれば背景もクリーンに切り抜きます（未ロード・失敗時はそのまま使用）
    if (window.imglyRemoveBackground) {
        try {
            const cropBlob = await new Promise((res) => cropCanvas.toBlob(res, 'image/png'));
            if (cropBlob) {
                const outBlob = await window.imglyRemoveBackground(cropBlob, { model: 'small' });
                finalFaceDataUrl = await new Promise((res) => {
                    const r = new FileReader();
                    r.onload = (ev) => res(ev.target.result);
                    r.onerror = () => res(finalFaceDataUrl);
                    r.readAsDataURL(outBlob);
                });
            }
        } catch (bgErr) {
            console.warn('顔写真の背景透過をスキップしました:', bgErr);
        }
    }

    return {
        faceDataUrl: finalFaceDataUrl,
        extractedSkinHex
    };
}

function openAvatarProfileModal() {
    _avatarModalDraft = { ...getAvatarProfile() };
    const modal = document.getElementById('avatar-profile-modal');
    const toggle = document.getElementById('avatar-enabled-toggle');
    const colorPicker = document.getElementById('avatar-skin-color-picker');
    const scaleInput = document.getElementById('avatar-face-scale');
    const offYInput = document.getElementById('avatar-face-offset-y');
    const brightInput = document.getElementById('avatar-face-brightness');

    if (toggle) toggle.checked = !!_avatarModalDraft.enabled;
    if (colorPicker) colorPicker.value = _avatarModalDraft.skinColor || '#E8BC9E';
    if (scaleInput) scaleInput.value = _avatarModalDraft.faceScale || 100;
    if (offYInput) offYInput.value = _avatarModalDraft.faceOffsetY || 0;
    if (brightInput) brightInput.value = _avatarModalDraft.faceBrightness || 100;

    setAvatarSkinColor(_avatarModalDraft.skinColor || '#E8BC9E');
    setAvatarBodyType(_avatarModalDraft.bodyType || 'standard');
    updateAvatarModalPreview();
    if (modal) modal.classList.add('active');
}

function closeAvatarProfileModal() {
    const modal = document.getElementById('avatar-profile-modal');
    if (modal) modal.classList.remove('active');
    _avatarModalDraft = null;
}

function triggerAvatarFaceUpload() {
    const input = document.getElementById('avatar-face-upload-input');
    if (input) {
        input.value = '';
        input.click();
    }
}

async function handleAvatarFacePhotoUpload(e) {
    const file = e && e.target && e.target.files ? e.target.files[0] : null;
    if (e && e.target) e.target.value = '';
    if (!file) return;

    showToastNotification('📷 顔写真を解析して肌の色を自動抽出しています...');
    try {
        const res = await processUserFacePhoto(file);
        if (!_avatarModalDraft) _avatarModalDraft = { ...getAvatarProfile() };
        _avatarModalDraft.faceImage = res.faceDataUrl;
        _avatarModalDraft.skinColor = res.extractedSkinHex;
        _avatarModalDraft.enabled = true;

        const toggle = document.getElementById('avatar-enabled-toggle');
        if (toggle) toggle.checked = true;
        setAvatarSkinColor(res.extractedSkinHex);
        updateAvatarModalPreview();
        showToastNotification(`✨ 顔写真と肌の色（${res.extractedSkinHex}）を自動設定しました！`);
    } catch (err) {
        console.error('顔写真処理エラー:', err);
        showToastNotification(`⚠️ 顔写真の処理に失敗しました（${err.message || '別の画像をお試しください'}）`);
    }
}

function clearAvatarFacePhoto() {
    if (!_avatarModalDraft) _avatarModalDraft = { ...getAvatarProfile() };
    _avatarModalDraft.faceImage = '';
    updateAvatarModalPreview();
    showToastNotification('顔写真を外しました（肌色マネキンのみ残ります）');
}

function reExtractAvatarSkinTone() {
    if (!_avatarModalDraft || !_avatarModalDraft.faceImage) {
        showToastNotification('先に顔写真を設定してください');
        return;
    }
    const img = new Image();
    img.onload = () => {
        const c = document.createElement('canvas');
        c.width = img.naturalWidth || 240;
        c.height = img.naturalHeight || 280;
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        const hex = extractSkinToneFromCanvas(c, { x: 0, y: 0, w: c.width, h: c.height });
        setAvatarSkinColor(hex);
        showToastNotification(`🎨 顔写真から肌の色（${hex}）を再抽出しました`);
    };
    img.src = _avatarModalDraft.faceImage;
}

function setAvatarSkinColor(hex) {
    if (!/^#[0-9a-fA-F]{6}$/.test(String(hex || ''))) return;
    const upper = String(hex).toUpperCase();
    if (!_avatarModalDraft) _avatarModalDraft = { ...getAvatarProfile() };
    _avatarModalDraft.skinColor = upper;
    const picker = document.getElementById('avatar-skin-color-picker');
    if (picker) picker.value = upper;
    document.querySelectorAll('.avatar-skin-swatches .skin-swatch-btn').forEach(btn => {
        btn.classList.toggle('active', String(btn.getAttribute('data-skin') || '').toUpperCase() === upper);
    });
    updateAvatarModalPreview();
}

function setAvatarBodyType(bodyType) {
    if (!['standard', 'men', 'women'].includes(bodyType)) return;
    if (!_avatarModalDraft) _avatarModalDraft = { ...getAvatarProfile() };
    _avatarModalDraft.bodyType = bodyType;
    document.querySelectorAll('.avatar-body-pills .avatar-body-btn').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-body-type') === bodyType);
    });
    updateAvatarModalPreview();
}

function updateAvatarModalPreview() {
    if (!_avatarModalDraft) _avatarModalDraft = { ...getAvatarProfile() };
    const toggle = document.getElementById('avatar-enabled-toggle');
    const scaleInput = document.getElementById('avatar-face-scale');
    const offYInput = document.getElementById('avatar-face-offset-y');
    const brightInput = document.getElementById('avatar-face-brightness');

    if (toggle) _avatarModalDraft.enabled = !!toggle.checked;
    if (scaleInput) _avatarModalDraft.faceScale = Number(scaleInput.value) || 100;
    if (offYInput) _avatarModalDraft.faceOffsetY = Number(offYInput.value) || 0;
    if (brightInput) _avatarModalDraft.faceBrightness = Number(brightInput.value) || 100;

    const scaleVal = document.getElementById('avatar-face-scale-val');
    const offYVal = document.getElementById('avatar-face-offset-y-val');
    const brightVal = document.getElementById('avatar-face-brightness-val');
    if (scaleVal) scaleVal.textContent = `${_avatarModalDraft.faceScale}%`;
    if (offYVal) offYVal.textContent = `${_avatarModalDraft.faceOffsetY}px`;
    if (brightVal) brightVal.textContent = `${_avatarModalDraft.faceBrightness}%`;

    const previewBox = document.getElementById('avatar-modal-preview');
    if (!previewBox) return;
    const hasFace = !!_avatarModalDraft.faceImage;
    const svgHtml = buildMannequinBodySvg(_avatarModalDraft.skinColor, _avatarModalDraft.bodyType, hasFace, '50 10 180 155');
    const faceHtml = hasFace
        ? `<div class="avatar-modal-face-wrap" style="--face-scale:${_avatarModalDraft.faceScale / 100};--face-y:${_avatarModalDraft.faceOffsetY}px;">
               <img src="${_avatarModalDraft.faceImage}" alt="顔プレビュー" class="mannequin-avatar-face-img" style="filter:brightness(${_avatarModalDraft.faceBrightness}%) contrast(1.03);">
           </div>`
        : '';
    previewBox.innerHTML = `<div class="avatar-modal-stage-inner">${svgHtml}${faceHtml}</div>`;
}

function saveAndCloseAvatarProfileModal() {
    if (!_avatarModalDraft) return;
    syncAvatarProfileIntoOffsets({ ..._avatarModalDraft });
    closeAvatarProfileModal();
    renderMannequinStage();
    syncStudioStateToBackend({ immediate: true });
    showToastNotification(_avatarModalDraft && _avatarModalDraft.enabled
        ? '👤 マイモデル（顔・肌設定）を試着室に反映しました！'
        : 'マイモデル設定を保存しました');
}


// ==========================================================================
//  3.6 Gemini AI 画像生成連携（商品整形・リアルマネキン試着画像・白背景透過・上限管理）
// ==========================================================================
const _aiImageQuotaState = {
    checked: false,
    configured: true,
    quotaExceeded: false,
    remaining: null,
    limit: null
};
const _aiTryonResultCache = new Map();
let _aiTryonDebounceTimer = null;
let _aiTryonRequestSeq = 0;
let _aiTryonModeEnabled = true;
let _aiTryonActiveKey = '';

function getAiApiBaseUrl() {
    if (typeof getApiBaseUrl === 'function') return getApiBaseUrl();
    if (typeof window !== 'undefined' && window.location) {
        return (window.location.protocol === 'file:' || window.location.port !== '8080') ? 'http://127.0.0.1:8080' : '';
    }
    return 'http://127.0.0.1:8080';
}

// 白スタジオ背景生成画像の外周からフラッドフィルして透明PNG化します（服内部の白は保護）
function removeSolidWhiteBackgroundToPng(srcDataUrl) {
    if (!srcDataUrl || typeof document === 'undefined' || typeof Image === 'undefined') {
        return Promise.resolve(srcDataUrl);
    }
    return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
            try {
                const nw = img.naturalWidth || img.width;
                const nh = img.naturalHeight || img.height;
                if (!nw || !nh) return resolve(srcDataUrl);
                const maxSide = 900;
                const scale = Math.min(1, maxSide / Math.max(nw, nh));
                const w = Math.max(1, Math.round(nw * scale));
                const h = Math.max(1, Math.round(nh * scale));

                const canvas = document.createElement('canvas');
                canvas.width = w;
                canvas.height = h;
                const ctx = canvas.getContext('2d', { willReadFrequently: true });
                ctx.drawImage(img, 0, 0, w, h);

                const imgData = ctx.getImageData(0, 0, w, h);
                const px = imgData.data;
                const total = w * h;
                const bgMask = new Uint8Array(total);
                const queue = new Int32Array(total);
                let head = 0;
                let tail = 0;

                // 四隅の実際の純白スタジオ背景色をサンプリングし、オフホワイトのマネキン本体や銀台座を誤透過しないように保護します
                let bgR = 255, bgG = 255, bgB = 255, bgCnt = 0;
                const cornerPts = [
                    [Math.min(2, w - 1), Math.min(2, h - 1)],
                    [Math.max(0, w - 3), Math.min(2, h - 1)],
                    [Math.min(2, w - 1), Math.max(0, h - 3)],
                    [Math.max(0, w - 3), Math.max(0, h - 3)]
                ];
                let sumR = 0, sumG = 0, sumB = 0;
                cornerPts.forEach(([cx, cy]) => {
                    const p = (cy * w + cx) * 4;
                    if (px[p + 3] >= 200 && px[p] >= 235 && px[p + 1] >= 235 && px[p + 2] >= 235) {
                        sumR += px[p];
                        sumG += px[p + 1];
                        sumB += px[p + 2];
                        bgCnt++;
                    }
                });
                if (bgCnt > 0) {
                    bgR = Math.round(sumR / bgCnt);
                    bgG = Math.round(sumG / bgCnt);
                    bgB = Math.round(sumB / bgCnt);
                }

                const isNearWhite = (idx) => {
                    const p = idx * 4;
                    const a = px[p + 3];
                    if (a < 25) return true;
                    const r = px[p], g = px[p + 1], b = px[p + 2];
                    const maxC = Math.max(r, g, b);
                    const minC = Math.min(r, g, b);
                    const dist = Math.hypot(r - bgR, g - bgG, b - bgB);
                    return dist <= 18 && r >= 238 && g >= 238 && b >= 238 && (maxC - minC) <= 12;
                };

                const pushSeed = (x, y) => {
                    const idx = y * w + x;
                    if (!bgMask[idx] && isNearWhite(idx)) {
                        bgMask[idx] = 1;
                        queue[tail++] = idx;
                    }
                };

                for (let x = 0; x < w; x++) {
                    pushSeed(x, 0);
                    pushSeed(x, h - 1);
                }
                for (let y = 1; y < h - 1; y++) {
                    pushSeed(0, y);
                    pushSeed(w - 1, y);
                }

                while (head < tail) {
                    const idx = queue[head++];
                    const x = idx % w;
                    const y = (idx - x) / w;
                    if (x > 0) pushSeed(x - 1, y);
                    if (x < w - 1) pushSeed(x + 1, y);
                    if (y > 0) pushSeed(x, y - 1);
                    if (y < h - 1) pushSeed(x, y + 1);
                }

                for (let i = 0; i < total; i++) {
                    if (bgMask[i]) {
                        px[i * 4 + 3] = 0;
                    } else {
                        const x = i % w;
                        const y = (i - x) / w;
                        const touchesBg = (
                            (x > 0 && bgMask[i - 1]) ||
                            (x < w - 1 && bgMask[i + 1]) ||
                            (y > 0 && bgMask[i - w]) ||
                            (y < h - 1 && bgMask[i + w])
                        );
                        if (touchesBg) {
                            const p = i * 4;
                            const maxC = Math.max(px[p], px[p + 1], px[p + 2]);
                            const minC = Math.min(px[p], px[p + 1], px[p + 2]);
                            if (px[p] >= 232 && px[p + 1] >= 232 && px[p + 2] >= 232 && (maxC - minC) <= 14) {
                                px[p + 3] = Math.min(px[p + 3], 125);
                            }
                        }
                    }
                }

                ctx.putImageData(imgData, 0, 0);
                resolve(canvas.toDataURL('image/png'));
            } catch (err) {
                resolve(srcDataUrl);
            }
        };
        img.onerror = () => resolve(srcDataUrl);
        img.src = srcDataUrl;
    });
}

function _applyAiQuotaPayload(data) {
    if (!data || typeof data !== 'object') return;
    _aiImageQuotaState.checked = true;
    if (typeof data.configured === 'boolean') _aiImageQuotaState.configured = data.configured;
    if (typeof data.quota_exceeded === 'boolean') _aiImageQuotaState.quotaExceeded = data.quota_exceeded;
    if (typeof data.remaining === 'number') _aiImageQuotaState.remaining = data.remaining;
    if (typeof data.limit === 'number') _aiImageQuotaState.limit = data.limit;
    if (data.code === 'QUOTA_EXCEEDED') _aiImageQuotaState.quotaExceeded = true;
    if (data.code === 'API_KEY_MISSING' || data.code === 'API_KEY_INVALID') _aiImageQuotaState.configured = false;
}

async function fetchAiImageStatus() {
    if (typeof isMobileLocalStorageMode === 'function' && isMobileLocalStorageMode()) {
        _aiImageQuotaState.checked = true;
        _aiImageQuotaState.configured = false;
        return _aiImageQuotaState;
    }
    try {
        const res = await fetch(`${getAiApiBaseUrl()}/api/ai-image/status`, {
            credentials: 'include',
            cache: 'no-store'
        });
        if (res.ok) {
            const data = await res.json();
            _applyAiQuotaPayload(data);
        }
    } catch (e) { }
    return _aiImageQuotaState;
}

async function requestAiNormalizedGarmentImage({ image, category, name, isWornPhoto }) {
    if (typeof isMobileLocalStorageMode === 'function' && isMobileLocalStorageMode()) {
        return { ok: false, code: 'MOBILE_OFFLINE', message: 'オフライン版ではAI画像生成は利用できません。' };
    }
    try {
        const res = await fetch(`${getAiApiBaseUrl()}/api/ai-image/normalize-garment`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
                image,
                category,
                name,
                is_worn_photo: !!isWornPhoto
            })
        });
        const data = await res.json().catch(() => ({}));
        _applyAiQuotaPayload(data);
        if (!res.ok || data.status !== 'success' || !data.image) {
            return {
                ok: false,
                code: data.code || (res.status === 429 ? 'QUOTA_EXCEEDED' : 'GENERATION_FAILED'),
                message: data.message || '商品風画像の生成に失敗しました。'
            };
        }
        const transparentPng = await removeSolidWhiteBackgroundToPng(data.image);
        return {
            ok: true,
            image: transparentPng,
            cached: !!data.cached,
            remaining: data.remaining
        };
    } catch (err) {
        return { ok: false, code: 'NETWORK_ERROR', message: err.message || 'サーバー接続エラー' };
    }
}

async function requestAiTryonMannequinImage(payload) {
    if (typeof isMobileLocalStorageMode === 'function' && isMobileLocalStorageMode()) {
        return { ok: false, code: 'MOBILE_OFFLINE', message: 'オフライン版ではAI着用画像生成は利用できません。' };
    }
    try {
        const res = await fetch(`${getAiApiBaseUrl()}/api/ai-image/tryon-mannequin`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify(payload)
        });
        const data = await res.json().catch(() => ({}));
        _applyAiQuotaPayload(data);
        if (!res.ok || data.status !== 'success' || !data.image) {
            return {
                ok: false,
                code: data.code || (res.status === 429 ? 'QUOTA_EXCEEDED' : 'GENERATION_FAILED'),
                message: data.message || 'マネキン着用画像の生成に失敗しました。'
            };
        }
        const transparentPng = await removeSolidWhiteBackgroundToPng(data.image);
        return {
            ok: true,
            image: transparentPng,
            cached: !!data.cached,
            remaining: data.remaining
        };
    } catch (err) {
        return { ok: false, code: 'NETWORK_ERROR', message: err.message || 'サーバー接続エラー' };
    }
}

function buildAiTryonOutfitKey(outfit, avatarProfile) {
    const safeOutfit = outfit || {};
    const p = avatarProfile || {};
    const slotStr = ['outer', 'tops', 'bottoms'].map(k => {
        const it = safeOutfit[k];
        if (!it || !it.image) return `${k}:none`;
        const imgKey = it.image.startsWith('data:')
            ? `data:${it.image.length}:${it.image.slice(0, 48)}:${it.image.slice(-24)}`
            : it.image;
        return `${k}:${it.id || ''}:${imgKey}`;
    }).join('|');
    const faceKey = (p.enabled && p.faceImage)
        ? `face:${p.faceImage.length}:${p.faceImage.slice(-24)}`
        : 'face:none';
    return `${slotStr}||av:${p.enabled ? 1 : 0}:${p.skinColor || ''}:${p.bodyType || ''}:${faceKey}`;
}

function updateStageAiTryonUI({ state = 'hidden', imageUrl = '', message = '' } = {}) {
    const modelWrap = document.getElementById('mannequin-model-wrap');
    const aiLayer = document.getElementById('mannequin-ai-tryon-layer');
    const aiImg = document.getElementById('mannequin-ai-tryon-img');
    const loadingOverlay = document.getElementById('mannequin-ai-loading-overlay');
    const bar = document.getElementById('stage-ai-tryon-bar');
    const statusEl = document.getElementById('stage-ai-tryon-status');
    const toggleBtn = document.getElementById('btn-toggle-ai-tryon');
    const retryBtn = document.getElementById('btn-retry-ai-tryon');
    const keyBtn = document.getElementById('btn-config-ai-key');

    const showAiImage = (state === 'ready' && !!imageUrl && _aiTryonModeEnabled);
    if (modelWrap) modelWrap.classList.toggle('has-ai-tryon-image', showAiImage);
    if (aiLayer) aiLayer.style.display = showAiImage ? 'flex' : 'none';
    if (loadingOverlay) loadingOverlay.style.display = (state === 'loading') ? 'flex' : 'none';
    if (aiImg) {
        if (showAiImage) aiImg.src = imageUrl;
        else if (state === 'hidden') aiImg.removeAttribute('src');
    }

    if (!bar || !statusEl) return;
    if (state === 'hidden') {
        bar.style.display = 'none';
        return;
    }
    bar.style.display = 'inline-flex';
    statusEl.classList.remove('is-loading', 'is-quota-exceeded');
    if (keyBtn) keyBtn.style.display = (state === 'unconfigured') ? 'inline-flex' : 'none';

    if (state === 'loading') {
        statusEl.classList.add('is-loading');
        statusEl.textContent = '✨ AIマネキン着用画像を生成中...';
        if (toggleBtn) toggleBtn.style.display = 'none';
        if (retryBtn) retryBtn.style.display = 'none';
    } else if (state === 'ready') {
        const remTxt = (typeof _aiImageQuotaState.remaining === 'number') ? ` (残${_aiImageQuotaState.remaining}回)` : '';
        statusEl.textContent = _aiTryonModeEnabled
            ? `✨ AIマネキン着用表示中${remTxt}`
            : `2D調整表示中${remTxt}`;
        if (toggleBtn) {
            toggleBtn.style.display = 'inline-flex';
            toggleBtn.textContent = _aiTryonModeEnabled ? '2D調整表示' : '✨ AI着用表示';
        }
        if (retryBtn) retryBtn.style.display = 'inline-flex';
    } else if (state === 'quota_exceeded') {
        statusEl.classList.add('is-quota-exceeded');
        statusEl.textContent = message || '本日のAI生成回数は終了しました（2D表示中）';
        if (toggleBtn) toggleBtn.style.display = 'none';
        if (retryBtn) retryBtn.style.display = 'none';
    } else if (state === 'unconfigured') {
        statusEl.textContent = 'AI着用画像生成:';
        if (toggleBtn) toggleBtn.style.display = 'none';
        if (retryBtn) retryBtn.style.display = 'none';
    } else {
        statusEl.textContent = message || '2D試着表示中';
        if (toggleBtn) toggleBtn.style.display = 'none';
        if (retryBtn) retryBtn.style.display = 'inline-flex';
    }
}

function openAiKeyConfigModal() {
    const modal = document.getElementById('ai-key-config-modal');
    const input = document.getElementById('ai-gemini-key-input');
    if (input) input.value = '';
    if (modal) {
        modal.classList.add('active');
        if (input) setTimeout(() => input.focus(), 60);
    }
}

function closeAiKeyConfigModal() {
    const modal = document.getElementById('ai-key-config-modal');
    if (modal) modal.classList.remove('active');
}

async function saveAiKeyConfig(e) {
    if (e && e.preventDefault) e.preventDefault();
    const input = document.getElementById('ai-gemini-key-input');
    const btn = document.getElementById('btn-save-ai-key');
    const apiKey = (input && input.value) ? input.value.trim() : '';
    if (!apiKey) {
        showToastNotification('⚠️ Gemini APIキーを入力してください');
        return;
    }

    if (btn) {
        btn.disabled = true;
        btn.textContent = '保存中...';
    }
    try {
        const res = await fetch(`${getAiApiBaseUrl()}/api/ai-image/config`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ api_key: apiKey })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || data.status !== 'success') {
            throw new Error(data.message || 'APIキーの保存に失敗しました');
        }
        _applyAiQuotaPayload(data);
        closeAiKeyConfigModal();
        showToastNotification('✨ Gemini APIキーを保存しました！AIマネキン着用画像を生成します');
        forceRegenerateAiTryon();
    } catch (err) {
        showToastNotification(`⚠️ ${err.message || 'サーバー接続を確認してください'}`);
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.textContent = '保存してAI着用画像を生成';
        }
    }
}

function scheduleAiTryonGeneration(outfit, avatarProfile, { force = false } = {}) {
    if (_aiTryonDebounceTimer) {
        clearTimeout(_aiTryonDebounceTimer);
        _aiTryonDebounceTimer = null;
    }
    const safeOutfit = outfit || {};
    const hasAnyGarment = !!(
        (safeOutfit.outer && safeOutfit.outer.image) ||
        (safeOutfit.tops && safeOutfit.tops.image) ||
        (safeOutfit.bottoms && safeOutfit.bottoms.image)
    );
    if (!hasAnyGarment) {
        _aiTryonActiveKey = '';
        updateStageAiTryonUI({ state: 'hidden' });
        return;
    }

    const key = buildAiTryonOutfitKey(safeOutfit, avatarProfile);
    _aiTryonActiveKey = key;

    if (!_aiTryonModeEnabled && !force) {
        const cached = _aiTryonResultCache.get(key);
        if (cached) {
            updateStageAiTryonUI({ state: 'ready', imageUrl: cached });
        } else {
            updateStageAiTryonUI({ state: '2d', message: '2D調整表示中' });
        }
        return;
    }

    if (!force && _aiTryonResultCache.has(key)) {
        updateStageAiTryonUI({ state: 'ready', imageUrl: _aiTryonResultCache.get(key) });
        return;
    }

    if (typeof isMobileLocalStorageMode === 'function' && isMobileLocalStorageMode()) {
        updateStageAiTryonUI({ state: 'hidden' });
        return;
    }

    if (_aiImageQuotaState.checked && !_aiImageQuotaState.configured) {
        updateStageAiTryonUI({ state: 'unconfigured' });
        return;
    }
    if (_aiImageQuotaState.quotaExceeded) {
        updateStageAiTryonUI({ state: 'quota_exceeded', message: '本日のAI画像生成回数は終了しました（明日またお試しください）' });
        return;
    }

    const seq = ++_aiTryonRequestSeq;
    updateStageAiTryonUI({ state: 'loading' });

    const runCall = async () => {
        if (!_aiImageQuotaState.checked) {
            await fetchAiImageStatus();
        }
        if (seq !== _aiTryonRequestSeq || _aiTryonActiveKey !== key) return;
        if (!_aiImageQuotaState.configured) {
            updateStageAiTryonUI({ state: 'unconfigured' });
            return;
        }
        if (_aiImageQuotaState.quotaExceeded) {
            updateStageAiTryonUI({ state: 'quota_exceeded', message: '本日のAI画像生成回数は終了しました（明日またお試しください）' });
            return;
        }

        const payload = {
            outer_image: safeOutfit.outer ? safeOutfit.outer.image : '',
            outer_name: safeOutfit.outer ? safeOutfit.outer.name : '',
            tops_image: safeOutfit.tops ? safeOutfit.tops.image : '',
            tops_name: safeOutfit.tops ? safeOutfit.tops.name : '',
            bottoms_image: safeOutfit.bottoms ? safeOutfit.bottoms.image : '',
            bottoms_name: safeOutfit.bottoms ? safeOutfit.bottoms.name : '',
            avatar_profile: {
                enabled: !!(avatarProfile && avatarProfile.enabled),
                skinColor: (avatarProfile && avatarProfile.skinColor) || '#E8BC9E',
                skin_customized: !!(avatarProfile && avatarProfile.skinColor && String(avatarProfile.skinColor).toUpperCase() !== '#E8BC9E'),
                bodyType: (avatarProfile && avatarProfile.bodyType) || 'standard',
                faceImage: (avatarProfile && avatarProfile.enabled && avatarProfile.faceImage) ? avatarProfile.faceImage : ''
            }
        };

        const res = await requestAiTryonMannequinImage(payload);
        if (seq !== _aiTryonRequestSeq || _aiTryonActiveKey !== key) return;

        if (res.ok && res.image) {
            _aiTryonResultCache.set(key, res.image);
            updateStageAiTryonUI({ state: 'ready', imageUrl: res.image });
        } else if (res.code === 'QUOTA_EXCEEDED') {
            updateStageAiTryonUI({ state: 'quota_exceeded', message: res.message || '本日のAI画像生成回数は終了しました' });
            showToastNotification('⚠️ 本日のAI画像生成回数は終了しました（通常の2D試着で表示します）');
        } else if (res.code === 'API_KEY_MISSING' || res.code === 'API_KEY_INVALID') {
            updateStageAiTryonUI({ state: 'unconfigured' });
        } else {
            updateStageAiTryonUI({ state: 'error', message: 'AI生成エラー（2D試着表示中）' });
        }
    };

    if (force) {
        runCall();
    } else {
        _aiTryonDebounceTimer = setTimeout(runCall, 450);
    }
}

function toggleAiTryonViewMode() {
    _aiTryonModeEnabled = !_aiTryonModeEnabled;
    if (_aiTryonActiveKey && _aiTryonResultCache.has(_aiTryonActiveKey)) {
        updateStageAiTryonUI({ state: 'ready', imageUrl: _aiTryonResultCache.get(_aiTryonActiveKey) });
    } else {
        renderMannequinStage();
    }
}

function forceRegenerateAiTryon() {
    _aiTryonModeEnabled = true;
    if (_aiTryonActiveKey) _aiTryonResultCache.delete(_aiTryonActiveKey);
    const outfit = (typeof AppState !== 'undefined' && AppState.currentOutfit) ? AppState.currentOutfit : {};
    scheduleAiTryonGeneration(outfit, getAvatarProfile(), { force: true });
}


// 中央「2. 試着室」の3部位画像レイヤー・着用中クイックスロットバー・ブランド品合計価格ボタンを再描画します
function renderMannequinStage() {
    // 定数 outfit を宣言し、値（AppState.currentOutfit || {}）をセットします
    const outfit = AppState.currentOutfit || {};
    const avatarProfile = getAvatarProfile();
    // トップスとアウターが両方着用されているとき：アバター有効時は前開き重ね着（比較ON時のみ左右並置）
    const modelWrap = document.getElementById('mannequin-model-wrap');
    const hasBothUpper = !!(outfit.tops && outfit.tops.image) && !!(outfit.outer && outfit.outer.image);
    const useSideBySide = hasBothUpper && (!avatarProfile.enabled || !!avatarProfile.compareMode);
    const hasUpperAndBottoms = !!(
        ((outfit.tops && outfit.tops.image) || (outfit.outer && outfit.outer.image)) &&
        (outfit.bottoms && outfit.bottoms.image)
    );
    const useOpenFrontOuter = hasBothUpper && !!avatarProfile.enabled && !useSideBySide;
    if (modelWrap) {
        modelWrap.classList.toggle('has-tops-and-outer', useSideBySide);
        modelWrap.classList.toggle('has-avatar-active', !!avatarProfile.enabled && !useSideBySide);
        modelWrap.classList.toggle('has-upper-and-bottoms', hasUpperAndBottoms);
    }
    renderMannequinAvatar();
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
                // キャッシュ済みの立体シェーディング／前開き済み画像があれば即利用し、未キャッシュなら非同期生成して差し替えます
                const originalSrc = item.image;
                const trimmedCached = _trimmedStageGarmentCache.get(originalSrc);
                const useOpenFront = (slot === 'outer' && useOpenFrontOuter);
                const fittedCached = trimmedCached
                    ? (useOpenFront
                        ? _openFrontOuterCache.get(`outer:open:${trimmedCached}`)
                        : _fittedStageGarmentCache.get(`${slot}:${trimmedCached}`))
                    : null;
                const displaySrc = fittedCached || trimmedCached || originalSrc;
                layerContent.innerHTML = `<img src="${displaySrc}" alt="${item.name}" class="layer-img" draggable="false" data-orig-src="${originalSrc}" onload="applySmartSlotFit(this, '${slot}')" onerror="this.onerror=null;this.src='${fallback}';">`;
                const renderedImg = layerContent.querySelector('img.layer-img');
                if (renderedImg && renderedImg.complete && renderedImg.naturalWidth > 0) {
                    applySmartSlotFit(renderedImg, slot);
                }
                if (!fittedCached || !_garmentMetricsCache.has(originalSrc)) {
                    getFittedStageImageAsync(originalSrc, slot, { openFront: useOpenFront }).then(fittedSrc => {
                        const currentImg = layerContent.querySelector('img.layer-img');
                        if (!currentImg || currentImg.getAttribute('data-orig-src') !== originalSrc) return;
                        if (fittedSrc && fittedSrc !== currentImg.src) {
                            currentImg.src = fittedSrc;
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
                // 定数 sizeBadge を宣言し、値（(!item.isOwned && item.size) ? ...）をセットします
                const sizeBadge = (!item.isOwned && item.size) ? ` [${item.size}]` : '';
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

    // 選択中の服に対する試着室内ダイレクトサイズバー・選択枠を同期します
    syncStageSelectionUI();

    // 服が着用されているときはAIで「実際にマネキンが服を着ている画像」を生成して透過表示します
    scheduleAiTryonGeneration(outfit, avatarProfile);
}


// ==========================================================================
//  4. フィット感・位置(X/Y)・XS〜XLサイズ・自由拡大率のリアルタイム微調整
// ==========================================================================
// 部位別の X/Y オフセット・ブランドサイズ換算スケール・自由拡大率を CSS transform として各服画像に即時適用します
function applyFittingOffsets() {
    // 定数 offsets を宣言し、値（AppState.fittingOffsets || {}）をセットします
    const offsets = AppState.fittingOffsets || {};
    // 定数 slots を宣言し、値（['outer', 'tops', 'bottoms']）をセットします
    const slots = ['outer', 'tops', 'bottoms'];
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
        // 条件（item && !item.isOwned）が成り立つか判定し、該当する場合の処理を実行します
        if (item && !item.isOwned) {
            // お気に入り登録時の服ごとのサイズを最優先で反映します（未設定なら基準 M = 100%）
            const favSize = (typeof getFavoriteProductSize === 'function' && item.id)
                ? getFavoriteProductSize(item.id)
                : null;
            const bSize = favSize || item.size || off.brandSize || 'M';
            item.size = bSize;
            // 変数・配列項目 effectiveScale の値を更新・計算します
            effectiveScale = BRAND_SIZE_SCALES[bSize] || 100;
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

}


// 試着室内で現在選択している服スロット（未選択時は null）
let _selectedStageSlot = null;


// 試着室内の服を選択（または解除）し、選択枠・リサイズハンドル・下部コンパクトサイズバーを同期します
function selectStageSlot(slotKey) {
    const outfit = AppState.currentOutfit || {};
    if (slotKey && outfit[slotKey] && outfit[slotKey].image) {
        _selectedStageSlot = slotKey;
        AppState.activeAdjustSlot = slotKey;
    } else {
        _selectedStageSlot = null;
    }
    syncStageSelectionUI();
}


// 選択中の服に合わせて試着室内の選択枠とコンパクトサイズバーを描画します
function syncStageSelectionUI() {
    const outfit = AppState.currentOutfit || {};
    const slots = ['outer', 'tops', 'bottoms'];

    if (_selectedStageSlot && (!outfit[_selectedStageSlot] || !outfit[_selectedStageSlot].image)) {
        _selectedStageSlot = null;
    }

    slots.forEach(slot => {
        const slotElem = document.getElementById(`layer-${slot}`);
        if (slotElem) {
            slotElem.classList.toggle('is-selected', slot === _selectedStageSlot);
        }
    });

    const bar = document.getElementById('stage-size-bar');
    if (!bar) return;

    if (!_selectedStageSlot) {
        bar.style.display = 'none';
        bar.innerHTML = '';
        return;
    }

    const slot = _selectedStageSlot;
    const item = outfit[slot];
    const offsets = AppState.fittingOffsets || {};
    const off = offsets[slot] || { x: 0, y: 0, scale: 100, brandSize: 'M', customScale: 100 };
    const slotLabel = getCategoryNameJP(slot.toUpperCase());

    if (!item.isOwned) {
        const favSize = (typeof getFavoriteProductSize === 'function' && item.id)
            ? getFavoriteProductSize(item.id)
            : null;
        const currentSize = favSize || item.size || off.brandSize || 'M';
        const pillsHtml = BRAND_SIZE_LIST.map(sz => (
            `<button type="button" class="stage-size-pill${sz === currentSize ? ' active' : ''}" onclick="setStageBrandSize('${slot}', '${sz}')">${sz}</button>`
        )).join('');
        bar.innerHTML = `
            <span class="stage-size-slot-label">${slotLabel}</span>
            <div class="stage-size-pills">${pillsHtml}</div>
        `;
    } else {
        const currentScale = Math.round((off.customScale !== undefined) ? off.customScale : (off.scale || 100));
        bar.innerHTML = `
            <span class="stage-size-slot-label">${slotLabel}</span>
            <button type="button" class="stage-scale-btn" onclick="stepStageCustomScale('${slot}', -5)" aria-label="小さくする">－</button>
            <span class="stage-scale-val">${currentScale}%</span>
            <button type="button" class="stage-scale-btn" onclick="stepStageCustomScale('${slot}', 5)" aria-label="大きくする">＋</button>
        `;
    }

    bar.style.display = 'inline-flex';
}


// ブランド商品の規格サイズ（XS〜XL）を試着室内から直接切り替えて即時反映・保存します
function setStageBrandSize(slotKey, sizeName, options = {}) {
    const slot = slotKey || _selectedStageSlot || AppState.activeAdjustSlot || 'outer';
    const validSize = BRAND_SIZE_LIST.includes(sizeName) ? sizeName : 'M';
    const immediateSave = options.immediateSave !== false;

    if (!AppState.fittingOffsets) {
        AppState.fittingOffsets = (typeof getDefaultFittingOffsets === 'function')
            ? getDefaultFittingOffsets()
            : { outer: { x: 0, y: 0, scale: 100, brandSize: 'M', customScale: 100 }, tops: { x: 0, y: 0, scale: 100, brandSize: 'M', customScale: 100 }, bottoms: { x: 0, y: 0, scale: 100, brandSize: 'M', customScale: 100 }, _autoFitV2: true };
    }
    if (!AppState.fittingOffsets[slot]) {
        AppState.fittingOffsets[slot] = { x: 0, y: 0, scale: 100, brandSize: 'M', customScale: 100 };
    }

    AppState.fittingOffsets[slot].brandSize = validSize;
    AppState.fittingOffsets[slot].scale = BRAND_SIZE_SCALES[validSize] || 100;
    AppState.fittingOffsets._autoFitV2 = true;

    const worn = AppState.currentOutfit && AppState.currentOutfit[slot];
    if (worn && !worn.isOwned) {
        worn.size = validSize;
        if (worn.id && AppState.favoriteSizes) {
            AppState.favoriteSizes[String(worn.id)] = validSize;
            if (typeof lsSetJson === 'function' && AppState.currentUser && AppState.currentUser.id && typeof isMobileLocalStorageMode === 'function' && isMobileLocalStorageMode()) {
                lsSetJson(`manekin_ls_favorite_sizes_${AppState.currentUser.id}`, AppState.favoriteSizes);
            }
        }
    }

    applyFittingOffsets();
    syncStageSelectionUI();
    if (typeof renderStudioBrandList === 'function') renderStudioBrandList();
    syncStudioStateToBackend({ immediate: immediateSave });
}


// 手持ち服の見た目拡大率（60%〜140%）を試着室内から直接更新します
function applyStageCustomScale(slotKey, nextPct, options = {}) {
    const slot = slotKey || _selectedStageSlot || AppState.activeAdjustSlot || 'outer';
    const clamped = Math.max(60, Math.min(140, Math.round(Number(nextPct) || 100)));
    const immediateSave = !!options.immediateSave;

    if (!AppState.fittingOffsets) {
        AppState.fittingOffsets = (typeof getDefaultFittingOffsets === 'function')
            ? getDefaultFittingOffsets()
            : { outer: { x: 0, y: 0, scale: 100, brandSize: 'M', customScale: 100 }, tops: { x: 0, y: 0, scale: 100, brandSize: 'M', customScale: 100 }, bottoms: { x: 0, y: 0, scale: 100, brandSize: 'M', customScale: 100 }, _autoFitV2: true };
    }
    if (!AppState.fittingOffsets[slot]) {
        AppState.fittingOffsets[slot] = { x: 0, y: 0, scale: 100, brandSize: 'M', customScale: 100 };
    }

    AppState.fittingOffsets[slot].scale = clamped;
    AppState.fittingOffsets[slot].customScale = clamped;
    AppState.fittingOffsets._autoFitV2 = true;

    applyFittingOffsets();
    syncStageSelectionUI();
    syncStudioStateToBackend({ immediate: immediateSave });
}


// コンパクトバーの「－」「＋」ボタンで手持ち服サイズをステップ変更します
function stepStageCustomScale(slotKey, delta) {
    const slot = slotKey || _selectedStageSlot || AppState.activeAdjustSlot || 'outer';
    const off = (AppState.fittingOffsets && AppState.fittingOffsets[slot]) || {};
    const current = (off.customScale !== undefined) ? off.customScale : (off.scale || 100);
    applyStageCustomScale(slot, current + delta, { immediateSave: true });
}


// ドラッグやピンチの倍率から、ブランド商品なら最寄りの XS〜XL へ、手持ち服なら自由%へ適用します
function applyScaleByRatio(slot, startScale, ratio) {
    const item = AppState.currentOutfit && AppState.currentOutfit[slot];
    if (!item) return;
    const rawScale = startScale * ratio;

    if (!item.isOwned) {
        let bestSize = 'M';
        let bestDiff = Infinity;
        BRAND_SIZE_LIST.forEach(sz => {
            const diff = Math.abs((BRAND_SIZE_SCALES[sz] || 100) - rawScale);
            if (diff < bestDiff) {
                bestDiff = diff;
                bestSize = sz;
            }
        });
        const curSize = item.size || (AppState.fittingOffsets[slot] && AppState.fittingOffsets[slot].brandSize) || 'M';
        if (bestSize !== curSize) {
            setStageBrandSize(slot, bestSize, { immediateSave: false });
        }
    } else {
        applyStageCustomScale(slot, rawScale, { immediateSave: false });
    }
}


// 現在のスロットの基準拡大率(%)を返します
function getCurrentSlotScalePct(slot) {
    const item = AppState.currentOutfit && AppState.currentOutfit[slot];
    const off = (AppState.fittingOffsets && AppState.fittingOffsets[slot]) || {};
    if (item && !item.isOwned) {
        const favSize = (typeof getFavoriteProductSize === 'function' && item.id) ? getFavoriteProductSize(item.id) : null;
        const bSize = favSize || item.size || off.brandSize || 'M';
        return BRAND_SIZE_SCALES[bSize] || 100;
    }
    return (off.customScale !== undefined) ? off.customScale : (off.scale || 100);
}


// 試着室内の服レイヤーを「ドラッグで移動」「右下ハンドル／2本指ピンチでサイズ変更」できるように初期化します
function initStageGarmentDrag() {
    const slots = ['outer', 'tops', 'bottoms'];
    const MIN_X = -120;
    const MAX_X = 120;
    const MIN_Y = -120;
    const MAX_Y = 120;

    // 1. 試着室の空きスペースをクリック／タップしたら選択解除します
    const stageBox = document.getElementById('mannequin-stage-box');
    if (stageBox && stageBox.dataset.stageInteractBound !== '1') {
        stageBox.dataset.stageInteractBound = '1';

        stageBox.addEventListener('pointerdown', (e) => {
            if (e.target.closest('.layer-slot.has-item') ||
                e.target.closest('#stage-size-bar') ||
                e.target.closest('#stage-save-popover') ||
                e.target.closest('#btn-stage-save-outfit') ||
                e.target.closest('#btn-stage-reset-size') ||
                e.target.closest('#wearing-slots-bar')) {
                return;
            }
            selectStageSlot(null);
        });

        // 2. スマホ2本指ピンチイン／ピンチアウトで選択中の服サイズを直接調整します
        let pinchSlot = null;
        let pinchStartDist = 0;
        let pinchStartScale = 100;
        let pinchChanged = false;

        stageBox.addEventListener('touchstart', (e) => {
            if (!e.touches || e.touches.length !== 2) return;
            const t1 = e.touches[0];
            const t2 = e.touches[1];
            const hitSlotEl = (e.target && e.target.closest) ? e.target.closest('.layer-slot.has-item') : null;
            let targetSlot = hitSlotEl ? hitSlotEl.id.replace('layer-', '') : _selectedStageSlot;
            const outfit = AppState.currentOutfit || {};
            if (!targetSlot || !outfit[targetSlot] || !outfit[targetSlot].image) {
                targetSlot = slots.find(k => outfit[k] && outfit[k].image) || null;
            }
            if (!targetSlot) return;

            e.preventDefault();
            pinchSlot = targetSlot;
            pinchStartDist = Math.max(20, Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY));
            pinchStartScale = getCurrentSlotScalePct(targetSlot);
            pinchChanged = false;
            selectStageSlot(targetSlot);
        }, { passive: false });

        stageBox.addEventListener('touchmove', (e) => {
            if (!pinchSlot || !e.touches || e.touches.length !== 2) return;
            e.preventDefault();
            const t1 = e.touches[0];
            const t2 = e.touches[1];
            const curDist = Math.max(12, Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY));
            const ratio = curDist / pinchStartDist;
            if (Math.abs(ratio - 1) >= 0.02) pinchChanged = true;
            applyScaleByRatio(pinchSlot, pinchStartScale, ratio);
        }, { passive: false });

        const endPinch = (e) => {
            if (!pinchSlot) return;
            if (e.touches && e.touches.length >= 2) return;
            const finishedSlot = pinchSlot;
            pinchSlot = null;
            if (pinchChanged && finishedSlot) {
                syncStudioStateToBackend({ immediate: true });
            }
        };
        stageBox.addEventListener('touchend', endPinch);
        stageBox.addEventListener('touchcancel', endPinch);
    }

    slots.forEach(slot => {
        const slotElem = document.getElementById(`layer-${slot}`);
        if (!slotElem || slotElem.dataset.dragBound === '1') return;
        slotElem.dataset.dragBound = '1';

        // 3. 右下リサイズハンドル（PCマウス＆スマホ1本指ドラッグ両対応）
        const resizeHandle = slotElem.querySelector('.layer-resize-handle');
        if (resizeHandle) {
            let isResizing = false;
            let resizePointerId = null;
            let resizeTouchId = null;
            let centerX = 0;
            let centerY = 0;
            let startDist = 1;
            let startScale = 100;
            let resized = false;

            const beginResize = (clientX, clientY) => {
                const outfit = AppState.currentOutfit || {};
                if (!outfit[slot] || !outfit[slot].image) return false;
                const rect = slotElem.getBoundingClientRect();
                centerX = rect.left + rect.width / 2;
                centerY = rect.top + rect.height / 2;
                startDist = Math.max(24, Math.hypot(clientX - centerX, clientY - centerY));
                startScale = getCurrentSlotScalePct(slot);
                isResizing = true;
                resized = false;
                slotElem.classList.add('is-dragging');
                selectStageSlot(slot);
                return true;
            };

            const updateResize = (clientX, clientY) => {
                if (!isResizing) return;
                const curDist = Math.max(12, Math.hypot(clientX - centerX, clientY - centerY));
                const ratio = curDist / startDist;
                if (Math.abs(ratio - 1) >= 0.02) resized = true;
                applyScaleByRatio(slot, startScale, ratio);
            };

            const endResize = () => {
                if (!isResizing) return;
                isResizing = false;
                const pid = resizePointerId;
                resizePointerId = null;
                resizeTouchId = null;
                slotElem.classList.remove('is-dragging');
                if (pid !== null) {
                    try { resizeHandle.releasePointerCapture(pid); } catch (err) { }
                }
                if (resized) {
                    syncStudioStateToBackend({ immediate: true });
                }
            };

            resizeHandle.addEventListener('pointerdown', (e) => {
                if (e.pointerType === 'touch') return;
                if (e.pointerType === 'mouse' && e.button !== 0) return;
                if (!beginResize(e.clientX, e.clientY)) return;
                e.preventDefault();
                e.stopPropagation();
                resizePointerId = e.pointerId;
                try { resizeHandle.setPointerCapture(e.pointerId); } catch (err) { }
            });

            window.addEventListener('pointermove', (e) => {
                if (!isResizing || resizePointerId === null || resizePointerId !== e.pointerId) return;
                e.preventDefault();
                updateResize(e.clientX, e.clientY);
            }, { passive: false });

            window.addEventListener('pointerup', (e) => {
                if (resizePointerId !== null && resizePointerId === e.pointerId) endResize();
            });
            window.addEventListener('pointercancel', (e) => {
                if (resizePointerId !== null && resizePointerId === e.pointerId) endResize();
            });

            resizeHandle.addEventListener('touchstart', (e) => {
                if (!e.touches || e.touches.length !== 1) return;
                const touch = e.touches[0];
                if (!beginResize(touch.clientX, touch.clientY)) return;
                e.preventDefault();
                e.stopPropagation();
                resizeTouchId = touch.identifier;
            }, { passive: false });

            window.addEventListener('touchmove', (e) => {
                if (!isResizing || resizeTouchId === null || !e.touches) return;
                for (let i = 0; i < e.touches.length; i++) {
                    if (e.touches[i].identifier === resizeTouchId) {
                        e.preventDefault();
                        updateResize(e.touches[i].clientX, e.touches[i].clientY);
                        break;
                    }
                }
            }, { passive: false });

            const finishResizeTouch = (e) => {
                if (resizeTouchId === null || !e.changedTouches) return;
                for (let i = 0; i < e.changedTouches.length; i++) {
                    if (e.changedTouches[i].identifier === resizeTouchId) {
                        endResize();
                        break;
                    }
                }
            };
            window.addEventListener('touchend', finishResizeTouch);
            window.addEventListener('touchcancel', finishResizeTouch);
        }

        // 4. 服本体のドラッグ移動（PCマウス＆スマホ1本指タッチ両対応）
        let isDragging = false;
        let activePointerId = null;
        let activeTouchId = null;
        let startClientX = 0;
        let startClientY = 0;
        let startOffX = 0;
        let startOffY = 0;
        let stageScale = 1;
        let moved = false;

        const beginDrag = (clientX, clientY) => {
            const outfit = AppState.currentOutfit || {};
            if (!outfit[slot] || !outfit[slot].image) return false;

            if (!AppState.fittingOffsets) {
                AppState.fittingOffsets = (typeof getDefaultFittingOffsets === 'function')
                    ? getDefaultFittingOffsets()
                    : { outer: { x: 0, y: 0, scale: 100, brandSize: 'M', customScale: 100 }, tops: { x: 0, y: 0, scale: 100, brandSize: 'M', customScale: 100 }, bottoms: { x: 0, y: 0, scale: 100, brandSize: 'M', customScale: 100 }, _autoFitV2: true };
            }
            if (!AppState.fittingOffsets[slot]) {
                AppState.fittingOffsets[slot] = { x: 0, y: 0, scale: 100, brandSize: 'M', customScale: 100 };
            }
            AppState.fittingOffsets._autoFitV2 = true;

            const modelWrap = document.getElementById('mannequin-model-wrap');
            if (modelWrap && modelWrap.offsetWidth > 0) {
                stageScale = modelWrap.getBoundingClientRect().width / modelWrap.offsetWidth || 1;
            } else {
                stageScale = 1;
            }

            isDragging = true;
            startClientX = clientX;
            startClientY = clientY;
            startOffX = Number(AppState.fittingOffsets[slot].x) || 0;
            startOffY = Number(AppState.fittingOffsets[slot].y) || 0;
            moved = false;

            slotElem.classList.add('is-dragging');
            selectStageSlot(slot);
            return true;
        };

        const updateDrag = (clientX, clientY) => {
            if (!isDragging) return;
            const dx = (clientX - startClientX) / stageScale;
            const dy = (clientY - startClientY) / stageScale;
            if (Math.abs(dx) >= 2 || Math.abs(dy) >= 2) {
                moved = true;
            }

            const nextX = Math.max(MIN_X, Math.min(MAX_X, Math.round(startOffX + dx)));
            const nextY = Math.max(MIN_Y, Math.min(MAX_Y, Math.round(startOffY + dy)));

            AppState.fittingOffsets[slot].x = nextX;
            AppState.fittingOffsets[slot].y = nextY;
            AppState.fittingOffsets._autoFitV2 = true;

            applyFittingOffsets();
        };

        const endDrag = () => {
            if (!isDragging) return;
            isDragging = false;
            const pointerIdToRelease = activePointerId;
            activePointerId = null;
            activeTouchId = null;
            slotElem.classList.remove('is-dragging');
            if (pointerIdToRelease !== null) {
                try { slotElem.releasePointerCapture(pointerIdToRelease); } catch (err) { }
            }
            if (moved) {
                syncStudioStateToBackend({ immediate: true });
            }
        };

        slotElem.addEventListener('pointerdown', (e) => {
            if (e.target && e.target.closest && e.target.closest('.layer-resize-handle')) return;
            if (e.pointerType === 'touch') return;
            if (e.pointerType === 'mouse' && e.button !== 0) return;
            if (!beginDrag(e.clientX, e.clientY)) return;
            e.preventDefault();
            e.stopPropagation();
            activePointerId = e.pointerId;
            try { slotElem.setPointerCapture(e.pointerId); } catch (err) { }
        });

        window.addEventListener('pointermove', (e) => {
            if (!isDragging || activePointerId === null || activePointerId !== e.pointerId) return;
            e.preventDefault();
            updateDrag(e.clientX, e.clientY);
        }, { passive: false });

        window.addEventListener('pointerup', (e) => {
            if (activePointerId !== null && activePointerId === e.pointerId) endDrag();
        });

        window.addEventListener('pointercancel', (e) => {
            if (activePointerId !== null && activePointerId === e.pointerId) endDrag();
        });

        slotElem.addEventListener('touchstart', (e) => {
            if (e.target && e.target.closest && e.target.closest('.layer-resize-handle')) return;
            if (!e.touches || e.touches.length !== 1) return;
            const touch = e.touches[0];
            if (!beginDrag(touch.clientX, touch.clientY)) return;
            e.preventDefault();
            e.stopPropagation();
            activeTouchId = touch.identifier;
        }, { passive: false });

        window.addEventListener('touchmove', (e) => {
            if (!isDragging || activeTouchId === null || !e.touches) return;
            if (e.touches.length >= 2) {
                endDrag();
                return;
            }
            for (let i = 0; i < e.touches.length; i++) {
                if (e.touches[i].identifier === activeTouchId) {
                    e.preventDefault();
                    updateDrag(e.touches[i].clientX, e.touches[i].clientY);
                    break;
                }
            }
        }, { passive: false });

        const finishTouch = (e) => {
            if (activeTouchId === null || !e.changedTouches) return;
            for (let i = 0; i < e.changedTouches.length; i++) {
                if (e.changedTouches[i].identifier === activeTouchId) {
                    endDrag();
                    break;
                }
            }
        };

        window.addEventListener('touchend', finishTouch);
        window.addEventListener('touchcancel', finishTouch);
    });
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initStageGarmentDrag);
} else {
    initStageGarmentDrag();
}


// 試着室内で着用中のすべての服をデフォルトの位置（x:0, y:0）とサイズ（手持ち服 100% / ブランド商品 M）へ一括で戻します
function resetAllStageSizes() {
    const outfit = AppState.currentOutfit || {};
    const slots = ['outer', 'tops', 'bottoms'];
    const wornSlots = slots.filter(slot => outfit[slot] && outfit[slot].image);

    if (wornSlots.length === 0) {
        showToastNotification('マネキンに服が着用されていません');
        return;
    }

    if (!AppState.fittingOffsets) {
        AppState.fittingOffsets = (typeof getDefaultFittingOffsets === 'function') ? getDefaultFittingOffsets() : {};
    }
    const preservedAvatar = AppState.avatarProfile || AppState.fittingOffsets._avatarProfile || null;

    let favSizeUpdated = false;
    slots.forEach(slot => {
        AppState.fittingOffsets[slot] = {
            x: 0,
            y: 0,
            scale: 100,
            brandSize: 'M',
            customScale: 100
        };
        const worn = outfit[slot];
        if (worn && !worn.isOwned) {
            worn.size = 'M';
            if (worn.id && AppState.favoriteSizes) {
                AppState.favoriteSizes[String(worn.id)] = 'M';
                favSizeUpdated = true;
            }
        }
    });
    AppState.fittingOffsets._autoFitV2 = true;
    if (preservedAvatar) {
        AppState.fittingOffsets._avatarProfile = { ...preservedAvatar };
    }

    if (favSizeUpdated && typeof lsSetJson === 'function' && AppState.currentUser && AppState.currentUser.id && typeof isMobileLocalStorageMode === 'function' && isMobileLocalStorageMode()) {
        lsSetJson(`manekin_ls_favorite_sizes_${AppState.currentUser.id}`, AppState.favoriteSizes);
    }

    applyFittingOffsets();
    syncStageSelectionUI();
    if (typeof renderStudioBrandList === 'function') renderStudioBrandList();
    syncStudioStateToBackend({ immediate: true });
    showToastNotification('デフォルトの位置・サイズに戻しました');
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
//  5. 保存済みコーデ（Lookbook）＆一括カート追加
// ==========================================================================

// 試着室内のコーデ保存ポップオーバーを閉じます
function closeStageSavePopover() {
    const popover = document.getElementById('stage-save-popover');
    const btn = document.getElementById('btn-stage-save-outfit');
    if (popover) popover.style.display = 'none';
    if (btn) {
        btn.classList.remove('active');
        btn.setAttribute('aria-expanded', 'false');
    }
}


// 試着室右上の保存マークボタン押下時にコーデ保存ポップオーバーを開閉します
function toggleStageSavePopover() {
    const popover = document.getElementById('stage-save-popover');
    const btn = document.getElementById('btn-stage-save-outfit');
    if (!popover) return;

    const isHidden = popover.style.display === 'none' || popover.style.display === '';
    if (!isHidden) {
        closeStageSavePopover();
        return;
    }

    if (!AppState.currentUser || !AppState.currentUser.id || (typeof isServerUserId === 'function' && !isServerUserId(AppState.currentUser.id))) {
        showToastNotification('⚠️ コーデを保存するにはログインが必要です');
        return;
    }

    const wornItems = Object.values(AppState.currentOutfit).filter(Boolean);
    if (wornItems.length === 0) {
        showToastNotification('マネキンに服を1着以上着せてから保存してください');
        return;
    }

    selectStageSlot(null);

    popover.style.display = 'block';
    if (btn) {
        btn.classList.add('active');
        btn.setAttribute('aria-expanded', 'true');
    }

    const input = document.getElementById('outfit-name-input');
    if (input) input.focus();
}


// 試着室外クリックや Esc キーでコーデ保存ポップオーバーを閉じます
document.addEventListener('click', (event) => {
    const popover = document.getElementById('stage-save-popover');
    if (!popover || popover.style.display === 'none' || popover.style.display === '') return;
    const btn = document.getElementById('btn-stage-save-outfit');
    if (popover.contains(event.target) || (btn && btn.contains(event.target))) return;
    closeStageSavePopover();
});

document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
        closeStageSavePopover();
    }
});


// コーデ保存用の人気シーンチップ押下時にそのタイトル名をテキスト入力欄へ入力します
function applyPresetName(name) {
    // HTML 要素 #outfit-name-input を取得して変数 input に格納します
    const input = document.getElementById('outfit-name-input');
    // 条件（input）が成り立つか判定し、該当する場合の処理を実行します
    if (input) {
        input.value = name;
        input.focus();
    }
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
        AppState.savedOutfits.unshift(newOutfit);
        if (typeof lsSetJson === 'function') {
            // 【関数呼出】lsSetJson()：スマホ版の保存箱（localStorage）へデータを安全に保存する
            lsSetJson(`manekin_ls_outfits_${userId}`, AppState.savedOutfits);
        }
        // 【関数呼出】showToastNotification()：画面右下に通知メッセージ（トースト）を表示する
        showToastNotification(`「${title}」を保存しました！`);
        if (input) input.value = '';
        closeStageSavePopover();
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
    // スマホ画面で「手持ちの服」や「お気に入り商品」サブタブを開いていた場合も、試着室へ即切り替えて結果を視認できるようにします
    if (typeof switchMobileStudioView === 'function') {
        switchMobileStudioView('mannequin');
    }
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
//  6. モーダル無しのダイレクトAI手持ち服登録（背景透過・形状/色判定・即時表示）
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

// 1件の手持ち服アイテムを MySQL（PC版）または localStorage（スマホ・デモ版）へ保存・更新して AppState.myCloset に反映します
async function persistSingleClosetItem(newItem, userId) {
    _closetMutationSeq++;
    const upsertLocalList = () => {
        if (!Array.isArray(AppState.myCloset)) AppState.myCloset = [];
        const existingIdx = AppState.myCloset.findIndex(it => it && String(it.id) === String(newItem.id));
        if (existingIdx >= 0) {
            AppState.myCloset[existingIdx] = { ...AppState.myCloset[existingIdx], ...newItem };
        } else {
            AppState.myCloset.unshift(newItem);
        }
    };

    // スマホ＆デモ版は localStorage へ保存
    if (typeof isMobileLocalStorageMode === 'function' && isMobileLocalStorageMode()) {
        upsertLocalList();
        if (typeof lsSetJson === 'function') {
            lsSetJson('manekin_ls_closet_' + userId, AppState.myCloset);
        }
        return true;
    }

    // PC版は Python API (/api/closet/add) 経由で MySQL へ保存（同一ID時は上書き更新）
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
    upsertLocalList();
    return true;
}

// 既存の手持ち服カードのカテゴリを1タップで変更し、MySQL・着用中スロット・画面へ即時反映します
async function updateClosetItemCategory(itemId, newCategory) {
    if (!['OUTER', 'TOPS', 'BOTTOMS'].includes(newCategory)) return;
    const targetItem = (AppState.myCloset || []).find(it => it && String(it.id) === String(itemId));
    if (!targetItem || targetItem.category === newCategory) return;

    const oldCategory = targetItem.category;
    const oldSeason = targetItem.season;
    const oldName = targetItem.name;
    const oldSlot = getSlotKeyByCategory(oldCategory);
    const newSlot = getSlotKeyByCategory(newCategory);

    targetItem.category = newCategory;
    if (newCategory === 'OUTER' && (!oldSeason || oldSeason === '通年')) {
        targetItem.season = '秋冬';
    }
    const oldCatJP = getCategoryNameJP(oldCategory);
    const newCatJP = getCategoryNameJP(newCategory);
    if (oldName && oldCatJP && oldName.endsWith(` ${oldCatJP}`)) {
        targetItem.name = `${oldName.slice(0, -oldCatJP.length)}${newCatJP}`;
    }

    // 現在マネキン着用中なら対応スロットも付け替えます
    let studioChanged = false;
    if (AppState.currentOutfit && oldSlot && newSlot && oldSlot !== newSlot) {
        const worn = AppState.currentOutfit[oldSlot];
        if (worn && String(worn.id) === String(itemId)) {
            AppState.currentOutfit[oldSlot] = null;
            AppState.currentOutfit[newSlot] = {
                ...worn,
                name: targetItem.name,
                category: newCategory
            };
            studioChanged = true;
        }
    }

    const userId = AppState.currentUser && AppState.currentUser.id;
    try {
        if (userId && (typeof isServerUserId !== 'function' || isServerUserId(userId))) {
            await persistSingleClosetItem(targetItem, userId);
        }
        if (studioChanged && typeof syncStudioStateToBackend === 'function') {
            syncStudioStateToBackend({ immediate: true });
        }
        renderManekinStudio(AppState.studioActiveTab);
        showToastNotification(`「${targetItem.name}」のジャンルを${newCatJP}に変更しました`);
    } catch (err) {
        targetItem.category = oldCategory;
        targetItem.season = oldSeason;
        targetItem.name = oldName;
        renderManekinStudio(AppState.studioActiveTab);
        showToastNotification(`⚠️ ジャンル変更の保存に失敗しました（${err.message || '通信エラー'}）`);
    }
}

// アップロード確認モーダルで編集中の手持ち服ドラフト
let _closetUploadDraft = null;

// 着用写真の全身から上半身・下半身だけを Canvas で切り抜きます
function cropGarmentRegionDataUrl(srcDataUrl, mode, bounds) {
    if (!srcDataUrl || mode === 'full' || typeof document === 'undefined' || typeof Image === 'undefined') {
        return Promise.resolve(srcDataUrl);
    }
    return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
            try {
                const nw = img.naturalWidth || img.width;
                const nh = img.naturalHeight || img.height;
                if (!nw || !nh) return resolve(srcDataUrl);
                const safeBounds = bounds || { upperStartY: 0.20, upperEndY: 0.68, lowerStartY: 0.45 };
                let y1Frac = 0;
                let y2Frac = 1;
                if (mode === 'upper') {
                    y1Frac = Math.max(0, Math.min(0.45, safeBounds.upperStartY ?? 0.20));
                    y2Frac = Math.max(y1Frac + 0.25, Math.min(0.85, safeBounds.upperEndY ?? 0.68));
                } else if (mode === 'lower') {
                    y1Frac = Math.max(0.25, Math.min(0.70, safeBounds.lowerStartY ?? 0.45));
                    y2Frac = 1.0;
                }
                const sy = Math.floor(nh * y1Frac);
                const sh = Math.max(10, Math.ceil(nh * (y2Frac - y1Frac)));
                const c = document.createElement('canvas');
                c.width = nw;
                c.height = sh;
                const ctx = c.getContext('2d');
                ctx.clearRect(0, 0, nw, sh);
                ctx.drawImage(img, 0, sy, nw, sh, 0, 0, nw, sh);
                resolve(c.toDataURL('image/png'));
            } catch (err) {
                resolve(srcDataUrl);
            }
        };
        img.onerror = () => resolve(srcDataUrl);
        img.src = srcDataUrl;
    });
}

// 手持ち服登録確認モーダルを開き、AI判定結果・AI商品化画像・ジャンル修正UI・着用写真切抜きバーを表示します
async function openClosetConfirmModal({ userId, originalDataUrl, bgRemovedDataUrl, aiNormalizedDataUrl, aiGenNotice, analysis, fileName }) {
    const detectedCategory = (analysis && analysis.category) ? analysis.category : 'TOPS';
    const detectedColor = (analysis && analysis.color) ? analysis.color : 'BLACK';
    const isWorn = !!(analysis && analysis.isWornPhoto);
    const defaultCropMode = (isWorn && (detectedCategory === 'TOPS' || detectedCategory === 'OUTER'))
        ? 'upper'
        : ((isWorn && detectedCategory === 'BOTTOMS') ? 'lower' : 'full');

    _closetUploadDraft = {
        userId,
        fileName,
        originalDataUrl: originalDataUrl || bgRemovedDataUrl,
        bgRemovedDataUrl,
        rawPreviewUrl: bgRemovedDataUrl,
        aiNormalizedDataUrl: aiNormalizedDataUrl || '',
        imageSource: aiNormalizedDataUrl ? 'ai' : 'raw',
        previewUrl: aiNormalizedDataUrl || bgRemovedDataUrl,
        category: detectedCategory,
        color: detectedColor,
        isWornPhoto: isWorn,
        bounds: (analysis && analysis.garmentCropBounds) || { upperStartY: 0.20, upperEndY: 0.68, lowerStartY: 0.45 },
        cropMode: defaultCropMode,
        customNameEdited: false
    };

    const modal = document.getElementById('closet-confirm-modal');
    const previewImg = document.getElementById('closet-confirm-preview-img');
    const aiBadge = document.getElementById('closet-confirm-ai-badge');
    const aiGenStatus = document.getElementById('closet-confirm-ai-gen-status');
    const sourceToggle = document.getElementById('closet-confirm-source-toggle');
    const cropBar = document.getElementById('closet-confirm-crop-bar');
    const nameInput = document.getElementById('closet-confirm-name');
    const colorSelect = document.getElementById('closet-confirm-color');

    if (aiBadge) {
        aiBadge.textContent = isWorn
            ? `📸 着用写真を検出しました：AI推定「${getCategoryNameJP(detectedCategory)}」（必要なら下でジャンル変更可）`
            : `✨ AI推定：${getCategoryNameJP(detectedCategory)} / ${getColorNameJP(detectedColor)}（ワンタップで変更可能）`;
    }
    if (aiGenStatus) {
        if (aiNormalizedDataUrl) {
            aiGenStatus.style.display = 'block';
            aiGenStatus.className = 'closet-confirm-ai-gen-status is-success';
            aiGenStatus.textContent = '✨ AIでブランド商品と同じ整ったカタチ・真正面状態に再生成しました';
        } else if (aiGenNotice) {
            aiGenStatus.style.display = 'block';
            aiGenStatus.className = 'closet-confirm-ai-gen-status is-warn';
            aiGenStatus.textContent = aiGenNotice;
        } else {
            aiGenStatus.style.display = 'none';
        }
    }
    if (sourceToggle) {
        sourceToggle.style.display = aiNormalizedDataUrl ? 'flex' : 'none';
    }
    if (cropBar) {
        cropBar.style.display = isWorn ? 'block' : 'none';
    }
    if (colorSelect) {
        colorSelect.value = detectedColor;
        colorSelect.onchange = () => {
            if (!_closetUploadDraft) return;
            _closetUploadDraft.color = colorSelect.value;
            if (!_closetUploadDraft.customNameEdited && nameInput) {
                nameInput.value = `${getColorNameJP(_closetUploadDraft.color)} ${getCategoryNameJP(_closetUploadDraft.category)}`;
            }
        };
    }
    if (nameInput) {
        nameInput.value = `${getColorNameJP(detectedColor)} ${getCategoryNameJP(detectedCategory)}`;
        nameInput.oninput = () => {
            if (_closetUploadDraft) _closetUploadDraft.customNameEdited = true;
        };
    }

    selectClosetConfirmCategory(detectedCategory, { skipCropAutoSwitch: true });
    await setClosetConfirmCropMode(defaultCropMode);
    setClosetConfirmImageSource(aiNormalizedDataUrl ? 'ai' : 'raw');
    if (previewImg && _closetUploadDraft.previewUrl) {
        previewImg.src = _closetUploadDraft.previewUrl;
    }
    if (modal) modal.classList.add('active');
}

function setClosetConfirmImageSource(srcMode) {
    if (!['ai', 'raw'].includes(srcMode)) return;
    if (_closetUploadDraft) {
        if (srcMode === 'ai' && _closetUploadDraft.aiNormalizedDataUrl) {
            _closetUploadDraft.imageSource = 'ai';
            _closetUploadDraft.previewUrl = _closetUploadDraft.aiNormalizedDataUrl;
        } else {
            _closetUploadDraft.imageSource = 'raw';
            _closetUploadDraft.previewUrl = _closetUploadDraft.rawPreviewUrl || _closetUploadDraft.bgRemovedDataUrl;
        }
        const previewImg = document.getElementById('closet-confirm-preview-img');
        if (previewImg) previewImg.src = _closetUploadDraft.previewUrl;
    }
    document.querySelectorAll('#closet-confirm-source-toggle .crop-mode-btn').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-source-mode') === srcMode);
    });
}

async function regenerateClosetConfirmWithAi() {
    if (!_closetUploadDraft) return;
    const draft = _closetUploadDraft;
    const btn = document.getElementById('btn-closet-regen-ai');
    const aiGenStatus = document.getElementById('closet-confirm-ai-gen-status');
    const sourceToggle = document.getElementById('closet-confirm-source-toggle');
    const nameInput = document.getElementById('closet-confirm-name');

    if (btn) {
        btn.disabled = true;
        btn.textContent = '✨ AI商品化を生成中...';
    }
    if (aiGenStatus) {
        aiGenStatus.style.display = 'block';
        aiGenStatus.className = 'closet-confirm-ai-gen-status';
        aiGenStatus.textContent = `⏳ 「${getCategoryNameJP(draft.category)}」を商品と同じきれいな状態に再生成しています...`;
    }

    const res = await requestAiNormalizedGarmentImage({
        image: draft.originalDataUrl || draft.bgRemovedDataUrl,
        category: draft.category,
        name: (nameInput && nameInput.value) || '',
        isWornPhoto: draft.isWornPhoto
    });

    if (btn) {
        btn.disabled = false;
        btn.textContent = '🔄 選択ジャンルで商品風に再生成';
    }
    if (!_closetUploadDraft || _closetUploadDraft !== draft) return;

    if (res.ok && res.image) {
        draft.aiNormalizedDataUrl = res.image;
        if (sourceToggle) sourceToggle.style.display = 'flex';
        setClosetConfirmImageSource('ai');
        if (aiGenStatus) {
            aiGenStatus.className = 'closet-confirm-ai-gen-status is-success';
            const remTxt = (typeof res.remaining === 'number') ? `（本日残り ${res.remaining} 回）` : '';
            aiGenStatus.textContent = `✨ 「${getCategoryNameJP(draft.category)}」の商品風画像を生成しました${remTxt}`;
        }
    } else {
        if (aiGenStatus) {
            aiGenStatus.className = 'closet-confirm-ai-gen-status is-warn';
            aiGenStatus.textContent = res.message || 'AI生成に失敗しました（元の切抜き画像を使用できます）';
        }
        showToastNotification(res.message || '⚠️ AI再生成に失敗しました');
    }
}

function closeClosetConfirmModal() {
    const modal = document.getElementById('closet-confirm-modal');
    if (modal) modal.classList.remove('active');
    _closetUploadDraft = null;
}

function selectClosetConfirmCategory(cat, options = {}) {
    if (!['OUTER', 'TOPS', 'BOTTOMS'].includes(cat)) return;
    if (_closetUploadDraft) {
        _closetUploadDraft.category = cat;
        const nameInput = document.getElementById('closet-confirm-name');
        if (nameInput && !_closetUploadDraft.customNameEdited) {
            nameInput.value = `${getColorNameJP(_closetUploadDraft.color)} ${getCategoryNameJP(cat)}`;
        }
        if (!options.skipCropAutoSwitch && _closetUploadDraft.isWornPhoto) {
            const autoCrop = (cat === 'BOTTOMS') ? 'lower' : 'upper';
            setClosetConfirmCropMode(autoCrop);
        }
    }
    document.querySelectorAll('#closet-confirm-cat-grid .closet-cat-btn').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-confirm-cat') === cat);
    });
}

async function setClosetConfirmCropMode(mode) {
    if (!['full', 'upper', 'lower'].includes(mode)) return;
    document.querySelectorAll('#closet-confirm-crop-bar .crop-mode-btn').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-crop-mode') === mode);
    });
    if (!_closetUploadDraft) return;
    _closetUploadDraft.cropMode = mode;
    const cropped = await cropGarmentRegionDataUrl(_closetUploadDraft.bgRemovedDataUrl, mode, _closetUploadDraft.bounds);
    if (!_closetUploadDraft || _closetUploadDraft.cropMode !== mode) return;
    _closetUploadDraft.rawPreviewUrl = cropped || _closetUploadDraft.bgRemovedDataUrl;
    if (_closetUploadDraft.imageSource !== 'ai') {
        _closetUploadDraft.previewUrl = _closetUploadDraft.rawPreviewUrl;
        const previewImg = document.getElementById('closet-confirm-preview-img');
        if (previewImg) previewImg.src = _closetUploadDraft.previewUrl;
    }
}

async function confirmSaveClosetDraft() {
    if (!_closetUploadDraft) return;
    const draft = _closetUploadDraft;
    const nameInput = document.getElementById('closet-confirm-name');
    const colorSelect = document.getElementById('closet-confirm-color');
    const saveBtn = document.getElementById('btn-closet-confirm-save');

    const finalCategory = draft.category || 'TOPS';
    const finalColor = (colorSelect && colorSelect.value) || draft.color || 'BLACK';
    const rawName = (nameInput && nameInput.value) ? nameInput.value.trim() : '';
    const baseName = rawName || `${getColorNameJP(finalColor)} ${getCategoryNameJP(finalCategory)}`;
    const autoSeason = finalCategory === 'OUTER' ? '秋冬' : '通年';

    if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.textContent = '保存中...';
    }
    try {
        updateDirectClosetProgress('📐 縦横比とサイズ感を自動整列中...', '試着室でズレずに揃うように画像を最適化しています', 78);
        const sourceImg = (draft.imageSource === 'ai' && draft.aiNormalizedDataUrl)
            ? draft.aiNormalizedDataUrl
            : (draft.rawPreviewUrl || draft.bgRemovedDataUrl);
        const normalizedDataUrl = await normalizeGarmentImageDataUrl(sourceImg, 680);
        _trimmedStageGarmentCache.set(normalizedDataUrl, normalizedDataUrl);

        const nowTs = Date.now();
        const newItem = {
            id: `c-${draft.userId}-${nowTs}`,
            user_id: draft.userId,
            name: baseName,
            category: finalCategory,
            color: finalColor,
            season: autoSeason,
            image: normalizedDataUrl,
            isOwned: true
        };

        updateDirectClosetProgress('💾 マイクローゼットに登録中...', `「${baseName}」を保存しています`, 92);
        await persistSingleClosetItem(newItem, draft.userId);
        updateDirectClosetProgress('✅ 登録完了！', `「${baseName}」をマイクローゼットに表示しました`, 100);
        closeClosetConfirmModal();
        renderManekinStudio(AppState.studioActiveTab);
        showToastNotification(`✨ 「${baseName}（${getCategoryNameJP(finalCategory)}）」を登録しました！`);
    } catch (err) {
        console.error('クローゼット確定保存エラー:', err);
        showToastNotification(`⚠️ 登録に失敗しました（${err.message || 'サーバー接続を確認してください'}）`);
    } finally {
        if (saveBtn) {
            saveBtn.disabled = false;
            saveBtn.textContent = 'この内容でクローゼットに登録';
        }
        setTimeout(() => hideDirectClosetProgress(), 650);
    }
}

// 「手持ちの服を登録する」ボタン押下時：入力モーダルを開かず、直接ファイル選択ダイアログを起動します
function openAddClosetModal() {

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

// ファイル選択直後に実行：AI背景削除 → 形状・色判定 → AI商品風再生成 → 確認モーダル表示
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

        // 2. 形状（カテゴリ）＆代表カラーを AI 自動判定（着用写真・平置き両対応、ファイル名ヒント併用）
        updateDirectClosetProgress('🔍 服の種類・カラーをAI判定中...', '着用写真・平置きを判別してジャンルを識別しています', 58);
        const analysis = await analyzeClothingItemShape(bgRemovedDataUrl, file.name || '');
        if (analysis && !analysis.isValid) {
            hideDirectClosetProgress();
            showToastNotification(`⚠️ 登録できません: ${analysis.title || '服の写真を選択してください'}`);
            return;
        }

        // 3. 人が着ている服やシワ・崩れのある服を、商品写真と同じ綺麗な状態にAI再生成
        let aiNormalizedDataUrl = '';
        let aiGenNotice = '';
        if (typeof isMobileLocalStorageMode !== 'function' || !isMobileLocalStorageMode()) {
            if (!_aiImageQuotaState.checked) await fetchAiImageStatus();
            if (!_aiImageQuotaState.configured) {
                aiGenNotice = '※ .env に GEMINI_API_KEY を設定すると、着用写真やシワのある服を商品と同じ状態にAI再生成できます。';
            } else if (_aiImageQuotaState.quotaExceeded) {
                aiGenNotice = '本日のAI画像生成回数は終了しました（切り抜き画像で登録できます）。';
            } else {
                updateDirectClosetProgress('✨ 商品と同じ綺麗な状態にAI再生成中...', '着用写真やカタチの崩れを平置き商品風に整えています', 78);
                const genRes = await requestAiNormalizedGarmentImage({
                    image: originalDataUrl,
                    category: analysis.category || 'TOPS',
                    name: `${getColorNameJP(analysis.color || 'BLACK')} ${getCategoryNameJP(analysis.category || 'TOPS')}`,
                    isWornPhoto: !!analysis.isWornPhoto
                });
                if (genRes.ok && genRes.image) {
                    aiNormalizedDataUrl = genRes.image;
                } else if (genRes.code === 'QUOTA_EXCEEDED') {
                    aiGenNotice = genRes.message || '本日のAI画像生成回数は終了しました。';
                } else if (genRes.code !== 'API_KEY_MISSING' && genRes.code !== 'API_KEY_INVALID') {
                    aiGenNotice = 'AI商品化を一時スキップしました（下の再生成ボタンで再試行できます）。';
                }
            }
        }

        // 4. 確認モーダルを開き、AI再生成画像／元画像切替・ジャンル変更ができるようにします
        hideDirectClosetProgress();
        await openClosetConfirmModal({
            userId,
            originalDataUrl,
            bgRemovedDataUrl,
            aiNormalizedDataUrl,
            aiGenNotice,
            analysis,
            fileName: file.name || ''
        });
    } catch (err) {
        console.error('ダイレクト手持ち服登録エラー:', err);
        hideDirectClosetProgress();
        showToastNotification(`⚠️ 登録に失敗しました（${err.message || 'サーバー接続を確認してください'}）`);
    }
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


// RGB ピクセルが人物の肌トーンに該当するか YCbCr + RGB 条件で判定します（着用写真の顔・首・腕・脚を服形状から分離するため）
function isSkinToneRGB(r, g, b) {
    if (r <= 65 || g <= 35 || b <= 20) return false;
    if (r <= g || r <= b) return false;
    if ((r - Math.min(g, b)) <= 12) return false;
    const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
    const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
    return cb >= 75 && cb <= 130 && cr >= 131 && cr <= 176;
}


// アップロード画像から背景除去後の「本来の縦横比を保ったシルエット」・肌領域分離（着用写真対応）・重ね着判定 ＋ 白背景MobileNet推論で服種別と不正画像を判定します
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
                const skinMask = new Uint8Array(cw * ch);
                let fgCount = 0;
                let skinCount = 0;
                let nonSkinFgCount = 0;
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
                            if (isSkinToneRGB(r, g, b)) {
                                skinMask[y * cw + x] = 1;
                                skinCount++;
                            } else {
                                nonSkinFgCount++;
                            }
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
                        desc: 'アウター・トップス・ボトムスがはっきりと写った写真を選択してください。'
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
                        desc: '四角い写真や背景が検出されました。アウター・トップス・ボトムスの写真を選択してください。'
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

                // 着用写真（人が服を着て撮影した写真）かどうかを肌比率・頭部〜肩シルエット変化から判定します
                let topFgCount = 0, topSkinCount = 0;
                let bottomFgCount = 0, bottomSkinCount = 0;
                const topBandY = Math.round(minY + boxH * 0.28);
                const bottomBandY = Math.round(minY + boxH * 0.78);
                for (let y = minY; y <= maxY; y++) {
                    for (let x = minX; x <= maxX; x++) {
                        if (!mask[y * cw + x]) continue;
                        if (y <= topBandY) {
                            topFgCount++;
                            if (skinMask[y * cw + x]) topSkinCount++;
                        }
                        if (y >= bottomBandY) {
                            bottomFgCount++;
                            if (skinMask[y * cw + x]) bottomSkinCount++;
                        }
                    }
                }
                const skinRatio = fgCount > 0 ? (skinCount / fgCount) : 0;
                const topSkinRatio = topFgCount > 0 ? (topSkinCount / topFgCount) : 0;
                const bottomSkinRatio = bottomFgCount > 0 ? (bottomSkinCount / bottomFgCount) : 0;
                const hasHeadNeckProfile = (
                    sliceWidths[0] < 0.48 &&
                    (sliceWidths[2] >= sliceWidths[0] * 1.35 || sliceWidths[3] >= sliceWidths[0] * 1.45)
                );
                const isWornPhoto = (
                    (skinRatio >= 0.045) ||
                    (topSkinRatio >= 0.14 && hasHeadNeckProfile) ||
                    (skinRatio >= 0.025 && hasHeadNeckProfile)
                );

                // 着用写真時は頭部〜首を除外して「服本体だけ」の縦横比・股下・重ね着を計算します
                let garmentStartY = minY;
                if (isWornPhoto && hasHeadNeckProfile && topSkinRatio >= 0.06) {
                    const maxCapY = Math.round(minY + boxH * 0.32);
                    for (let y = minY; y <= maxCapY; y++) {
                        let rowSpanMin = maxX + 1, rowSpanMax = -1;
                        for (let x = minX; x <= maxX; x++) {
                            if (mask[y * cw + x]) {
                                if (x < rowSpanMin) rowSpanMin = x;
                                if (x > rowSpanMax) rowSpanMax = x;
                            }
                        }
                        if (rowSpanMax >= rowSpanMin && (rowSpanMax - rowSpanMin + 1) >= boxW * 0.62) {
                            garmentStartY = y;
                            break;
                        }
                    }
                }

                const garmentMask = new Uint8Array(cw * ch);
                let gMinX = cw, gMaxX = 0, gMinY = ch, gMaxY = 0;
                let gFgCount = 0;
                for (let y = garmentStartY; y <= maxY; y++) {
                    for (let x = minX; x <= maxX; x++) {
                        const pos = y * cw + x;
                        if (mask[pos] && !skinMask[pos]) {
                            garmentMask[pos] = 1;
                            gFgCount++;
                            if (x < gMinX) gMinX = x;
                            if (x > gMaxX) gMaxX = x;
                            if (y < gMinY) gMinY = y;
                            if (y > gMaxY) gMaxY = y;
                        }
                    }
                }
                if (gFgCount < 80 || gMaxX <= gMinX || gMaxY <= gMinY) {
                    gMinX = minX; gMaxX = maxX; gMinY = garmentStartY; gMaxY = maxY;
                    for (let y = gMinY; y <= gMaxY; y++) {
                        for (let x = gMinX; x <= gMaxX; x++) {
                            if (mask[y * cw + x]) garmentMask[y * cw + x] = 1;
                        }
                    }
                }

                const gBoxW = Math.max(1, gMaxX - gMinX + 1);
                const gBoxH = Math.max(1, gMaxY - gMinY + 1);
                const gAspectRatio = gBoxH / gBoxW;
                let gCrotchSlices = 0;
                let gTopW = topW;
                let gBottomW = bottomW;
                let gTopIsConnected = topIsConnected;
                const gSliceWidths = [];
                const gSliceHasGap = [];
                const gSliceH = gBoxH / 10.0;
                for (let s = 0; s < 10; s++) {
                    const sy1 = Math.floor(gMinY + s * gSliceH);
                    const sy2 = Math.min(ch, Math.floor(gMinY + (s + 1) * gSliceH));
                    let rowCount = 0;
                    const colPresent = new Uint8Array(gBoxW);
                    for (let dx = 0; dx < gBoxW; dx++) {
                        const x = gMinX + dx;
                        for (let y = sy1; y < sy2; y++) {
                            if (garmentMask[y * cw + x]) {
                                colPresent[dx] = 1;
                                rowCount++;
                                break;
                            }
                        }
                    }
                    const minGapCols = Math.max(3, Math.round(gBoxW * 0.06));
                    const midStart = Math.floor(gBoxW * 0.35);
                    const midEnd = Math.ceil(gBoxW * 0.65);
                    let maxCenterEmptyRun = 0, curEmptyRun = 0;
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
                    for (let dx = midEnd; dx < gBoxW; dx++) if (colPresent[dx]) { hasRight = true; break; }
                    const hasGap = (hasLeft && hasRight && maxCenterEmptyRun >= minGapCols);
                    gSliceHasGap.push(hasGap);
                    gSliceWidths.push(rowCount / gBoxW);
                    if (hasGap && s >= 5) gCrotchSlices++;
                }
                if (gSliceWidths.length === 10) {
                    gTopW = (gSliceWidths[0] + gSliceWidths[1]) / 2;
                    gBottomW = (gSliceWidths[8] + gSliceWidths[9]) / 2;
                    gTopIsConnected = !gSliceHasGap[1] && !gSliceHasGap[2];
                }

                // 前開きアウター重ね着検出（中央のインナーと左右の羽織パネルの色差が大きい＆左右パネルが同色）
                let hasOpenFrontLayering = false;
                if (isWornPhoto || nonSkinFgCount > 200) {
                    const sampleAvgRGB = (x1Frac, x2Frac, y1Frac, y2Frac) => {
                        let sr = 0, sg = 0, sb = 0, sc = 0;
                        const sx1 = Math.max(gMinX, Math.round(gMinX + gBoxW * x1Frac));
                        const sx2 = Math.min(gMaxX, Math.round(gMinX + gBoxW * x2Frac));
                        const sy1 = Math.max(gMinY, Math.round(gMinY + gBoxH * y1Frac));
                        const sy2 = Math.min(gMaxY, Math.round(gMinY + gBoxH * y2Frac));
                        for (let y = sy1; y <= sy2; y++) {
                            for (let x = sx1; x <= sx2; x++) {
                                if (!garmentMask[y * cw + x]) continue;
                                const pIdx = (y * cw + x) * 4;
                                sr += data[pIdx];
                                sg += data[pIdx + 1];
                                sb += data[pIdx + 2];
                                sc++;
                            }
                        }
                        return sc >= 18 ? [sr / sc, sg / sc, sb / sc] : null;
                    };
                    const cRGB = sampleAvgRGB(0.42, 0.58, 0.15, 0.72);
                    const lRGB = sampleAvgRGB(0.20, 0.34, 0.18, 0.72);
                    const rRGB = sampleAvgRGB(0.66, 0.80, 0.18, 0.72);
                    if (cRGB && lRGB && rRGB) {
                        const sideSymDiff = Math.hypot(lRGB[0] - rRGB[0], lRGB[1] - rRGB[1], lRGB[2] - rRGB[2]);
                        const sideAvg = [(lRGB[0] + rRGB[0]) / 2, (lRGB[1] + rRGB[1]) / 2, (lRGB[2] + rRGB[2]) / 2];
                        const centerVsSideDiff = Math.hypot(cRGB[0] - sideAvg[0], cRGB[1] - sideAvg[1], cRGB[2] - sideAvg[2]);
                        if (sideSymDiff < 55 && centerVsSideDiff >= 52) {
                            hasOpenFrontLayering = true;
                        }
                    }
                }

                // 着用写真では頭部・肌を除いた服領域の数値、平置きでは全体数値を採用します
                const effAspect = isWornPhoto ? gAspectRatio : aspectRatio;
                const effCrotch = isWornPhoto ? gCrotchSlices : crotchSlices;
                const effTopW = isWornPhoto ? gTopW : topW;
                const effTopIsConnected = isWornPhoto ? gTopIsConnected : topIsConnected;

                // 着用写真専用の服本体のみを切り出した白背景 Canvas（MobileNetの誤判定・人物顔への引っ張りを解消）
                let mnGarmentCanvas = null;
                if (isWornPhoto && gBoxW >= 24 && gBoxH >= 24) {
                    mnGarmentCanvas = document.createElement('canvas');
                    mnGarmentCanvas.width = cw;
                    mnGarmentCanvas.height = ch;
                    const mgCtx = mnGarmentCanvas.getContext('2d');
                    mgCtx.fillStyle = '#ffffff';
                    mgCtx.fillRect(0, 0, cw, ch);
                    const gScale = Math.min((cw - 16) / gBoxW, (ch - 16) / gBoxH);
                    const gDrawW = Math.max(1, Math.round(gBoxW * gScale));
                    const gDrawH = Math.max(1, Math.round(gBoxH * gScale));
                    const gOffX = Math.floor((cw - gDrawW) / 2);
                    const gOffY = Math.floor((ch - gDrawH) / 2);
                    mgCtx.drawImage(canvas, gMinX, gMinY, gBoxW, gBoxH, gOffX, gOffY, gDrawW, gDrawH);
                }

                const scores = {
                    BOTTOMS: 10,
                    TOPS: 10,
                    OUTER: 10
                };

                // --- 1. BOTTOMS（パンツ・スラックス・スカート） ---
                if (effCrotch >= 2 && effTopIsConnected) scores.BOTTOMS += 65;
                else if (effCrotch === 1 && effAspect >= 1.38 && effTopIsConnected) scores.BOTTOMS += 35;
                if (effAspect >= 1.45 && effTopW <= 0.78) scores.BOTTOMS += 30;
                if (effAspect >= 1.60) scores.BOTTOMS += 20;
                if (isWornPhoto && topSkinRatio >= 0.12 && bottomSkinRatio < 0.08 && effCrotch === 0) {
                    scores.BOTTOMS -= 25;
                }
                if (isWornPhoto && bottomSkinRatio >= 0.12 && topSkinRatio < 0.06) {
                    scores.BOTTOMS += 35;
                }

                // --- 2. TOPS（ボタンシャツ・デニムシャツ・カーディガン・パーカー・Tシャツ・ニット） ---
                // 通常丈（effAspect <= 1.48）で連続ジッパーが無い上半身服は、基本 TOPS を優先します
                if (effAspect >= 0.70 && effAspect <= 1.48 && effCrotch <= 1) scores.TOPS += 42;
                if (isCenteredSolidGarment && effCrotch <= 1) scores.TOPS += 38;
                if (symmetry >= 0.65 && shoulderW >= 0.55) scores.TOPS += 25;
                if (shoulderW > bottomW + 0.08 && effCrotch <= 1) scores.TOPS += 15;
                if (isHoodieLikeShape && !hasContinuousZipper) scores.TOPS += 25;
                // ジッパーではなくボタンがある服は確実にトップスとして扱います
                if (hasButtonRow && effAspect < 1.52) {
                    scores.TOPS += 55;
                    scores.OUTER -= 35;
                }

                // --- 3. OUTER（明確な連続ジッパー付きアウター・ロングコート・ブルゾン・前開き重ね着） ---
                if (isCenteredSolidGarment && effCrotch <= 1) scores.OUTER += 20;
                if (effAspect >= 1.52 && effAspect <= 2.3 && effCrotch === 0) scores.OUTER += 75; // ロングコート丈
                // 明確な連続ジッパーがある服はアウターとして強く加点します
                if (hasContinuousZipper) {
                    scores.OUTER += 75;
                    scores.TOPS -= 15;
                }
                if (hasOpenFrontLayering) {
                    scores.OUTER += 55;
                }
                if (isHoodieLikeShape && hasContinuousZipper) {
                    scores.OUTER += 25;
                }

                // --- 4. ファイル名ヒント（ボタン・シャツ系はTOPS、ジッパー・ジャケット・コート系はOUTERへ誘導） ---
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
                    }
                }

                // --- 5. 白背景Canvas（＋着用写真時は服のみ切抜きCanvas）に対する MobileNet AI推論 ---
                let isNonClothingAi = false;
                let mnDebug = [];
                try {
                    // 【関数呼出】getMobileNetModel()：画像分類AIモデル（MobileNet）を初回のみロードして取得する
                    const model = await getMobileNetModel();
                    if (model) {
                        const rawPreds = await model.classify(mnCanvas, 5);
                        const garmentPreds = (isWornPhoto && mnGarmentCanvas)
                            ? await model.classify(mnGarmentCanvas, 5)
                            : null;
                        const primaryPreds = (garmentPreds && garmentPreds.length > 0) ? garmentPreds : rawPreds;

                        if (primaryPreds && primaryPreds.length > 0) {
                            mnDebug = primaryPreds.map(p => `${p.className}(${Math.round(p.probability * 100)}%)`);
                            const top = primaryPreds[0];
                            const topLabel = (top.className || '').toLowerCase();

                            // 着用写真では鏡越しのスマホ等が誤検知されやすいため cellular / phone を除外します
                            const nonClothingKeywords = isWornPhoto
                                ? ['dog', 'cat', 'bird', 'animal', 'pizza', 'sandwich', 'burger', 'food', 'car', 'vehicle', 'truck', 'traffic', 'computer', 'laptop', 'book', 'bottle', 'cup', 'mug', 'desk', 'chair', 'table']
                                : ['dog', 'cat', 'bird', 'animal', 'pizza', 'sandwich', 'burger', 'food', 'car', 'vehicle', 'truck', 'traffic', 'computer', 'laptop', 'cellular', 'phone', 'book', 'bottle', 'cup', 'mug', 'desk', 'chair', 'table'];
                            for (const kw of nonClothingKeywords) {
                                if (topLabel.includes(kw) && top.probability > 0.35) {
                                    isNonClothingAi = true;
                                    break;
                                }
                            }
                            if (topLabel.match(/running shoe|shoe|sneaker|boot|loafer|sandal|clog|cleat|slipper|hat|cap|bonnet|beret|helmet|sombrero|mortarboard|beanie/) && top.probability > 0.45 && !isCenteredSolidGarment && !isWornPhoto) {
                                isNonClothingAi = true;
                            }

                            const mnCatMax = { BOTTOMS: 0, TOPS: 0, OUTER: 0 };
                            const applyPredSet = (preds, boostMult) => {
                                if (!preds) return;
                                preds.forEach((pred, idx) => {
                                    const lbl = (pred.className || '').toLowerCase();
                                    const prob = pred.probability || 0;
                                    if (prob < 0.08) return;
                                    const weight = Math.round(Math.min(78, Math.max(18, prob * 95)) * (idx === 0 ? 1.0 : 0.72) * boostMult);

                                    if (lbl.match(/jean|pant|trouser|skirt|miniskirt|overskirt|shorts|swimming trunks|sarong/)) {
                                        if (effCrotch >= 1 || effAspect >= 1.48) {
                                            mnCatMax.BOTTOMS = Math.max(mnCatMax.BOTTOMS, weight);
                                        } else {
                                            mnCatMax.TOPS = Math.max(mnCatMax.TOPS, Math.round(weight * 0.6));
                                        }
                                    } else if (lbl.match(/cardigan|sweatshirt|jersey|t-shirt|shirt|sweater|hoodie|pullover|polo|vest|maillot|blouse|pajama|apron|wool|velvet|gown|dress/)) {
                                        mnCatMax.TOPS = Math.max(mnCatMax.TOPS, weight);
                                    } else if (lbl.match(/lab coat|suit|blazer/)) {
                                        if (hasContinuousZipper || hasOpenFrontLayering || effAspect >= 1.52 || (isWornPhoto && lbl.match(/suit|blazer/))) {
                                            mnCatMax.OUTER = Math.max(mnCatMax.OUTER, weight);
                                        } else {
                                            mnCatMax.TOPS = Math.max(mnCatMax.TOPS, Math.round(weight * 0.8));
                                        }
                                    } else if (lbl.match(/trench|overcoat|fur coat|coat|jacket|parka|windbreaker|cloak|cape|poncho|bulletproof vest|kimono|abaya|academic gown/)) {
                                        if (hasButtonRow && !hasContinuousZipper && !hasOpenFrontLayering && effAspect < 1.52) {
                                            mnCatMax.OUTER = Math.max(mnCatMax.OUTER, Math.round(weight * 0.25));
                                        } else {
                                            mnCatMax.OUTER = Math.max(mnCatMax.OUTER, weight);
                                        }
                                    }
                                });
                            };
                            if (garmentPreds && garmentPreds.length > 0) {
                                applyPredSet(garmentPreds, 1.15);
                                applyPredSet(rawPreds, 0.75);
                            } else {
                                applyPredSet(rawPreds, 1.0);
                            }
                            Object.keys(mnCatMax).forEach(k => { scores[k] += mnCatMax[k]; });
                        }
                    }
                } catch (e) {
                    console.warn('AIモデル判定スキップ:', e);
                }

                console.log('🔍 [AI形状判定]', {
                    fileNameHint,
                    isWornPhoto,
                    skinRatio: Number(skinRatio.toFixed(3)),
                    trueAspect: Number(aspectRatio.toFixed(2)),
                    garmentAspect: Number(gAspectRatio.toFixed(2)),
                    hasOpenFrontLayering,
                    hasContinuousZipper,
                    hasButtonRow,
                    mobileNet: mnDebug,
                    scores
                });

                if (isNonClothingAi) {
                    return resolve({
                        isValid: false,
                        category: null,
                        confidence: 0,
                        title: '対象アイテムではありません',
                        desc: 'アウター・トップス・ボトムスの写真を撮影または選択してください。'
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
                        desc: 'アウター・トップス・ボトムスのいずれかの形状がはっきりわかる写真をご使用ください。'
                    });
                }

                // 定数 catNames を宣言し、値（{）をセットします
                const catNames = {
                    // オブジェクトの 'OUTER' プロパティ値を設定します
                    OUTER: 'アウター (コート/ジャケット形状)',
                    // オブジェクトの 'BOTTOMS' プロパティ値を設定します
                    BOTTOMS: 'ボトムス (パンツ/スラックス形状)',
                    // オブジェクトの 'TOPS' プロパティ値を設定します
                    TOPS: 'トップス (Tシャツ/シャツ/スウェット形状)'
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
                        // 着用写真では肌色ピクセルを除外して「服の色」だけを正しく集計します
                        if (skinMask[y * cw + x] && nonSkinFgCount >= 30) continue;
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

                // 着用写真の切抜き用正規化座標（元画像の 0..1 比率）を算出します
                const upperStartFrac = Math.max(0, Math.min(0.45, ((garmentStartY - offsetY) / Math.max(1, drawH)) - 0.03));
                const upperEndFrac = Math.max(upperStartFrac + 0.30, Math.min(0.88, ((gMinY - offsetY + gBoxH * 0.65) / Math.max(1, drawH))));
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
                        upperStartY: Number(upperStartFrac.toFixed(3)),
                        upperEndY: Number(upperEndFrac.toFixed(3)),
                        lowerStartY: Number(lowerStartFrac.toFixed(3))
                    },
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
        AppState.myCloset = (Array.isArray(saved) ? saved : []).filter(it => it && ['OUTER', 'TOPS', 'BOTTOMS'].includes(it.category));
        const closetBadge = document.getElementById('studio-closet-badge');
        if (closetBadge) closetBadge.textContent = AppState.myCloset.length;
        const mobClosetCnt = document.getElementById('mob-closet-cnt');
        if (mobClosetCnt) mobClosetCnt.textContent = AppState.myCloset.length;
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
                    // 部位カテゴリ（OUTER / TOPS / BOTTOMS）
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

                // アプリ全体状態 AppState.myCloset を最新値（対象カテゴリのみ）に更新します
                AppState.myCloset = mysqlItems.filter(it => it && ['OUTER', 'TOPS', 'BOTTOMS'].includes(it.category));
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
    days: [],
    locationName: '愛知・名古屋',
    provider: 'Open-Meteo / JMA',
    fetchedAt: 0
};
let _selectedWeeklyDayIndex = 0;
let _weeklyStylingGender = 'MEN';

// WMO 天気コードをアイコン・日本語天候・雨雪晴フラグへデコードします
function decodeWmoWeather(code) {
    const c = Number(code);
    if (c === 0 || c === 1) {
        return { icon: '☀️', text: c === 0 ? '快晴' : '晴れ', isRain: false, isSnow: false, isSunny: true };
    }
    if (c === 2) {
        return { icon: '⛅', text: '晴れ時々曇り', isRain: false, isSnow: false, isSunny: true };
    }
    if (c === 3 || c === 45 || c === 48) {
        return { icon: '☁️', text: c === 3 ? 'くもり' : '霧・くもり', isRain: false, isSnow: false, isSunny: false };
    }
    if ((c >= 51 && c <= 67) || (c >= 80 && c <= 82)) {
        return { icon: '🌧️', text: (c >= 63 || c >= 81) ? 'しっかり雨' : '小雨・にわか雨', isRain: true, isSnow: false, isSunny: false };
    }
    if ((c >= 71 && c <= 77) || c === 85 || c === 86) {
        return { icon: '❄️', text: '雪・みぞれ', isRain: false, isSnow: true, isSunny: false };
    }
    if (c >= 95) {
        return { icon: '⛈️', text: '雷雨', isRain: true, isSnow: false, isSunny: false };
    }
    return { icon: '🌤️', text: '穏やかな天気', isRain: false, isSnow: false, isSunny: true };
}

// 現在日時（月・時間帯）から愛知（名古屋）の推定気温を算出するフォールバック関数
function calculateEstimatedTemperature(date = new Date()) {
    const month = date.getMonth() + 1;
    const hour = date.getHours();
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
    if (hour >= 10 && hour <= 16) return base.day;
    if ((hour >= 7 && hour < 10) || (hour > 16 && hour <= 20)) return Math.round((base.day + base.night) / 2);
    return base.night;
}

// オフライン・APIタイムアウト時用の7日間推定予報データを生成します
function buildEstimatedWeeklyDays(baseDate = new Date()) {
    const weekdayNames = ['日', '月', '火', '水', '木', '金', '土'];
    const monthBaseRanges = {
        1: [2, 10], 2: [3, 11], 3: [6, 15], 4: [11, 20],
        5: [16, 25], 6: [20, 27], 7: [24, 32], 8: [25, 34],
        9: [20, 28], 10: [14, 23], 11: [9, 17], 12: [4, 12]
    };
    const deltas = [0, -1, -2, 1, 2, -1, 0];
    const codes = [1, 2, 61, 1, 0, 3, 2];
    const pops = [10, 20, 70, 15, 10, 30, 20];
    const days = [];

    for (let i = 0; i < 7; i++) {
        const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + i);
        const m = d.getMonth() + 1;
        const rng = monthBaseRanges[m] || [10, 18];
        const tMin = rng[0] + deltas[i];
        const tMax = rng[1] + deltas[i];
        const w = decodeWmoWeather(codes[i]);
        const iso = `${d.getFullYear()}-${String(m).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        days.push({
            index: i,
            isoDate: iso,
            month: m,
            date: d.getDate(),
            weekday: weekdayNames[d.getDay()],
            dayLabel: i === 0 ? '今日' : (i === 1 ? '明日' : `${m}/${d.getDate()}`),
            dateLabel: `${m}/${d.getDate()}(${weekdayNames[d.getDay()]})`,
            tempMin: tMin,
            tempMax: tMax,
            pop: pops[i],
            weatherCode: codes[i],
            icon: w.icon,
            weatherText: w.text,
            isRain: w.isRain,
            isSnow: w.isSnow,
            isSunny: w.isSunny
        });
    }
    return days;
}

// 1週間先までの天気予報（Open-Meteo 7日予報 ＋ 気象庁JMA名古屋当日補完）を取得します
async function fetchWeeklyWeatherForecast() {
    const now = Date.now();
    if (_weeklyStylingWeatherCache.days.length === 7 && (now - _weeklyStylingWeatherCache.fetchedAt < 600000)) {
        return _weeklyStylingWeatherCache;
    }

    const fallbackDays = buildEstimatedWeeklyDays(new Date());
    let days = fallbackDays;
    let provider = '推定予報';

    try {
        const omCtrl = new AbortController();
        const omTimer = setTimeout(() => omCtrl.abort(), 3000);
        const omUrl = 'https://api.open-meteo.com/v1/forecast?latitude=35.1815&longitude=136.9066&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&current=temperature_2m,weather_code&forecast_days=7&timezone=Asia%2FTokyo';
        const omRes = await fetch(omUrl, { signal: omCtrl.signal });
        clearTimeout(omTimer);

        if (omRes.ok) {
            const omData = await omRes.json();
            const daily = omData && omData.daily;
            if (daily && Array.isArray(daily.time) && daily.time.length >= 7) {
                const weekdayNames = ['日', '月', '火', '水', '木', '金', '土'];
                days = daily.time.slice(0, 7).map((iso, idx) => {
                    const parts = String(iso).split('-').map(n => parseInt(n, 10));
                    const dObj = new Date(parts[0], (parts[1] || 1) - 1, parts[2] || 1);
                    const wCode = (daily.weather_code && daily.weather_code[idx] !== undefined) ? daily.weather_code[idx] : 1;
                    const wInfo = decodeWmoWeather(wCode);
                    const tMax = Math.round(Number(daily.temperature_2m_max[idx]));
                    const tMin = Math.round(Number(daily.temperature_2m_min[idx]));
                    const pop = (daily.precipitation_probability_max && daily.precipitation_probability_max[idx] !== null)
                        ? Math.round(Number(daily.precipitation_probability_max[idx]))
                        : (wInfo.isRain ? 70 : 15);
                    const m = dObj.getMonth() + 1;
                    const dt = dObj.getDate();
                    const wd = weekdayNames[dObj.getDay()];
                    return {
                        index: idx,
                        isoDate: iso,
                        month: m,
                        date: dt,
                        weekday: wd,
                        dayLabel: idx === 0 ? '今日' : (idx === 1 ? '明日' : `${m}/${dt}`),
                        dateLabel: `${m}/${dt}(${wd})`,
                        tempMin: isNaN(tMin) ? fallbackDays[idx].tempMin : tMin,
                        tempMax: isNaN(tMax) ? fallbackDays[idx].tempMax : tMax,
                        pop: isNaN(pop) ? 10 : pop,
                        weatherCode: wCode,
                        icon: wInfo.icon,
                        weatherText: wInfo.text,
                        isRain: wInfo.isRain || pop >= 55,
                        isSnow: wInfo.isSnow,
                        isSunny: wInfo.isSunny
                    };
                });
                provider = 'Open-Meteo 週間予報';
            }
        }
    } catch (omErr) {
        // フォールバックの推定予報を使用
    }

    // 気象庁（JMA）名古屋の公式当日天候で今日(0日目)の表記を補完（タイムアウト2秒）
    try {
        const jmaCtrl = new AbortController();
        const jmaTimer = setTimeout(() => jmaCtrl.abort(), 2000);
        const jmaRes = await fetch('https://www.jma.go.jp/bosai/forecast/data/forecast/230000.json', { signal: jmaCtrl.signal });
        clearTimeout(jmaTimer);
        if (jmaRes.ok && days[0]) {
            const jmaData = await jmaRes.json();
            const area0 = jmaData && jmaData[0] && jmaData[0].timeSeries && jmaData[0].timeSeries[0] && jmaData[0].timeSeries[0].areas && jmaData[0].timeSeries[0].areas[0];
            if (area0 && area0.weathers && area0.weathers[0]) {
                const jmaWeather = area0.weathers[0].replace(/[\s\u3000]+/g, ' ').trim();
                days[0].weatherText = jmaWeather;
                if (jmaWeather.includes('雨')) {
                    days[0].icon = '🌧️';
                    days[0].isRain = true;
                } else if (jmaWeather.includes('雪')) {
                    days[0].icon = '❄️';
                    days[0].isSnow = true;
                } else if (jmaWeather.includes('曇') && !jmaWeather.includes('晴')) {
                    days[0].icon = '☁️';
                }
            }
            provider = provider === '推定予報' ? '気象庁(JMA)' : 'Open-Meteo + 気象庁';
        }
    } catch (jmaErr) { }

    _weeklyStylingWeatherCache = {
        days,
        locationName: '愛知・名古屋',
        provider,
        fetchedAt: now
    };
    return _weeklyStylingWeatherCache;
}

// 気温・天候からその日の天気に応じた先取りアラート文言を生成します
function buildWeeklyWeatherHighlight(days) {
    if (!Array.isArray(days) || days.length < 2) return null;
    const today = days[0];
    const upcoming = days.slice(1);

    const coldest = upcoming.reduce((best, d) => (d.tempMin < best.tempMin ? d : best), upcoming[0]);
    if (coldest && (coldest.tempMin <= 7 || (today.tempMin - coldest.tempMin) >= 4)) {
        return {
            dayIndex: coldest.index,
            text: `🥶 ${coldest.dateLabel}は最低${coldest.tempMin}℃の冷え込み予報：早めの防寒アウター準備がおすすめ`
        };
    }
    const rainDay = upcoming.find(d => d.isRain || d.pop >= 50);
    if (rainDay) {
        return {
            dayIndex: rainDay.index,
            text: `☔ ${rainDay.dateLabel}は雨予報（降水確率${rainDay.pop}%）：撥水・防風アウターやイージーパンツが活躍`
        };
    }
    const swingDay = upcoming.find(d => (d.tempMax - d.tempMin) >= 10);
    if (swingDay) {
        return {
            dayIndex: swingDay.index,
            text: `🧥 ${swingDay.dateLabel}は寒暖差${swingDay.tempMax - swingDay.tempMin}℃：脱ぎ着しやすい羽織りが便利`
        };
    }
    const warmest = upcoming.reduce((best, d) => (d.tempMax > best.tempMax ? d : best), upcoming[0]);
    return {
        dayIndex: warmest.index,
        text: `✨ ${warmest.dateLabel}は最高${warmest.tempMax}℃の過ごしやすい陽気：軽めシャツ＆スラックス日和`
    };
}

// 指定日・性別に応じたブランド商品の実データおすすめコーデを算出します
function getWeeklyOutfitPlanForDay(dayObj, dayIdx = 0, genderKey = _weeklyStylingGender) {
    const products = (typeof SAMPLE_PRODUCTS !== 'undefined' && Array.isArray(SAMPLE_PRODUCTS)) ? SAMPLE_PRODUCTS : [];
    const gender = (genderKey === 'WOMEN') ? 'WOMEN' : 'MEN';
    const d = dayObj || buildEstimatedWeeklyDays()[0];
    const tMax = Number(d.tempMax ?? 16);
    const tMin = Number(d.tempMin ?? 8);
    const swing = tMax - tMin;

    let tier = 'mild';
    if (tMax <= 13 || tMin <= 6 || d.isSnow) {
        tier = 'cold';
    } else if (d.isRain || (d.pop || 0) >= 55) {
        tier = 'rain';
    } else if (tMax <= 18 || swing >= 10) {
        tier = 'chilly';
    } else if (tMax >= 25) {
        tier = 'warm';
    }

    const menPlans = {
        cold: [
            { outerId: 4, topsId: 6, bottomsId: 10, tag: '防寒ボア', reason: `最低${tMin}℃の冷え込みには、暖かなボアジャケット×メランジニットでしっかり防寒。` },
            { outerId: 3, topsId: 8, bottomsId: 9, tag: '防風レザー', reason: `最高${tMax}℃の寒い日に、風を通さないレザージャケットと上品ワインニットが好相性。` }
        ],
        rain: [
            { outerId: 1, topsId: 7, bottomsId: 10, tag: '撥水・雨対策', reason: `降水確率${d.pop}%の雨予報。撥水性のあるトレンチ×軽快ナイロンカーゴが快適です。` },
            { outerId: 3, topsId: 5, bottomsId: 11, tag: '雨の日クリーン', reason: `雨や肌寒さに対応できるレザー羽織りとアンクル丈スラックスで裾濡れを軽減。` }
        ],
        chilly: [
            { outerId: 1, topsId: 6, bottomsId: 9, tag: '寒暖差対応', reason: `寒暖差${swing}℃に対応しやすいトレンチ×ニット。朝晩は羽織り、昼はすっきり決まります。` },
            { outerId: 2, topsId: 7, bottomsId: 11, tag: 'ジャケット日和', reason: `最高${tMax}℃にぴったりな軽量テーラード×オックスフォードシャツの大人きれいめコーデ。` }
        ],
        mild: [
            { outerId: 2, topsId: 5, bottomsId: 12, tag: '軽快レイヤード', reason: `${tMin}〜${tMax}℃の過ごしやすい陽気。テーラード×ジップフーディで抜け感のある着こなしに。` },
            { outerId: null, topsId: 7, bottomsId: 9, tag: 'シャツスタイル', reason: `穏やかな${tMax}℃前後の気温には、主役になる水色シャツ×美脚スラックスがおすすめ。` }
        ],
        warm: [
            { outerId: null, topsId: 7, bottomsId: 11, tag: '快適クール', reason: `最高${tMax}℃の暖かさには、通気性の良いシャツ×アンクルスラックスで涼しげに。` },
            { outerId: null, topsId: 5, bottomsId: 10, tag: 'アクティブ軽快', reason: `日中の気温高めな日に合わせやすい軽量トップス×2WAYパンツの組み合わせ。` }
        ]
    };

    const womenPlans = {
        cold: [
            { outerId: 15, topsId: 17, bottomsId: 21, tag: '中綿防寒', reason: `最低${tMin}℃の寒さに、スタンドカラーパフジャケット×シャギーニットで首元まで暖かく。` },
            { outerId: 14, topsId: 18, bottomsId: 24, tag: '冬ウォーム', reason: `最高${tMax}℃の寒い日は軽量パフジャケット×肉厚スウェットの快適レイヤードが◎。` }
        ],
        rain: [
            { outerId: 16, topsId: 19, bottomsId: 21, tag: '雨・防風', reason: `降水確率${d.pop}%の予報に。風雨を防ぐレザージャケット×ジップパーカーの安心コーデ。` },
            { outerId: 13, topsId: 18, bottomsId: 24, tag: '天候対策', reason: `雨が気になる日もイージーワイドパンツとスタンドカラー羽織りでストレスフリーに。` }
        ],
        chilly: [
            { outerId: 13, topsId: 17, bottomsId: 22, tag: '寒暖差対応', reason: `寒暖差${swing}℃に便利なフリースジャケット×シャギーニットで温度調節も自在。` },
            { outerId: 16, topsId: 20, bottomsId: 23, tag: 'きれいめ甘辛', reason: `昼${tMax}℃・朝晩${tMin}℃に、シアートップス×レザー羽織りのこなれたギャップコーデ。` }
        ],
        mild: [
            { outerId: 13, topsId: 19, bottomsId: 22, tag: 'こなれカジュアル', reason: `${tMin}〜${tMax}℃の穏やかな日に、軽やかなジップパーカー×ライトブルーデニムが映えます。` },
            { outerId: null, topsId: 17, bottomsId: 21, tag: '1枚主役ニット', reason: `日中の過ごしやすさにぴったりなシャギーニット×ハイウエストデニムの王道バランス。` }
        ],
        warm: [
            { outerId: null, topsId: 20, bottomsId: 22, tag: '軽やかシアー', reason: `最高${tMax}℃の陽気には、透け感のあるドット柄カットソー×ライトデニムで涼しげに。` },
            { outerId: null, topsId: 18, bottomsId: 24, tag: 'リラックス', reason: `暖かな日にぴったりなルーズスウェット×イージーパンツの軽快スタイル。` }
        ]
    };

    const table = gender === 'WOMEN' ? womenPlans : menPlans;
    const candidates = table[tier] || table.mild;
    const picked = candidates[Math.abs(Number(dayIdx) || 0) % candidates.length];

    const findProd = (pid) => (pid ? products.find(p => p.id === pid) || null : null);
    const outerProd = findProd(picked.outerId);
    const topsProd = findProd(picked.topsId);
    const bottomsProd = findProd(picked.bottomsId);
    const brandItems = [outerProd, topsProd, bottomsProd].filter(Boolean);
    const totalPrice = brandItems.reduce((sum, p) => sum + (Number(p.price) || 0), 0);

    const headlineParts = brandItems.map(p => p.name.length > 14 ? `${p.name.slice(0, 14)}…` : p.name);
    const headline = `${d.dayLabel}（${d.tempMin}℃〜${d.tempMax}℃ / ${d.icon}${d.weatherText}）のおすすめ：${headlineParts.join(' × ')}`;

    return {
        tier,
        badgeTag: picked.tag,
        headline,
        reason: picked.reason,
        outerProd,
        topsProd,
        bottomsProd,
        brandItems,
        totalPrice
    };
}

// 1週間の天気予報を集計し、7日間の平均気温・平均最高/最低・代表天候を算出します
function summarizeWeeklyWeather(daysInput) {
    const days = (Array.isArray(daysInput) && daysInput.length > 0)
        ? daysInput
        : buildEstimatedWeeklyDays(new Date());
    const n = days.length;
    let sumMin = 0, sumMax = 0, sumMid = 0, rainyDays = 0, snowyDays = 0;
    days.forEach(d => {
        const mn = Number(d.tempMin ?? 10);
        const mx = Number(d.tempMax ?? 18);
        sumMin += mn;
        sumMax += mx;
        sumMid += (mn + mx) / 2;
        if (d.isRain || (Number(d.pop) || 0) >= 55) rainyDays++;
        if (d.isSnow) snowyDays++;
    });

    const avgTemp = Number((sumMid / n).toFixed(1));
    const avgTempMin = Math.round(sumMin / n);
    const avgTempMax = Math.round(sumMax / n);
    const dominantIsSnow = snowyDays >= 2;
    const dominantIsRain = !dominantIsSnow && rainyDays >= 3;

    let icon = '☀️';
    let weatherSummaryText = '晴れ中心';
    if (dominantIsSnow) {
        icon = '❄️';
        weatherSummaryText = '雪・冷え込み中心';
    } else if (dominantIsRain) {
        icon = '🌧️';
        weatherSummaryText = `雨の日多め (${rainyDays}日)`;
    } else if (rainyDays >= 1) {
        icon = '⛅';
        weatherSummaryText = `晴れ・曇り中心 (雨${rainyDays}日)`;
    }

    const first = days[0];
    const last = days[n - 1];
    const dateRangeLabel = `${first.month}/${first.date}〜${last.month}/${last.date}`;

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
function getWeeklyBestOutfitPlan(summary, genderKey = _weeklyStylingGender) {
    const s = summary || summarizeWeeklyWeather();
    const synthDay = {
        dayLabel: '週間平均',
        tempMin: s.avgTempMin,
        tempMax: s.avgTempMax,
        pop: s.dominantIsRain ? 65 : 20,
        icon: s.icon,
        weatherText: s.weatherSummaryText,
        isRain: s.dominantIsRain,
        isSnow: s.dominantIsSnow
    };

    const plan = getWeeklyOutfitPlanForDay(synthDay, 0, genderKey);
    const products = (typeof SAMPLE_PRODUCTS !== 'undefined' && Array.isArray(SAMPLE_PRODUCTS)) ? SAMPLE_PRODUCTS : [];
    const gender = (genderKey === 'WOMEN') ? 'WOMEN' : 'MEN';
    const avgT = Number(s.avgTemp ?? 15);
    const swing = s.avgTempMax - s.avgTempMin;

    // 平均気温ベースでもう一段階精密に最適1着を決定
    let override = null;
    if (avgT <= 10 || s.dominantIsSnow) {
        override = gender === 'WOMEN'
            ? { outerId: 15, topsId: 17, bottomsId: 21, tag: '週間ベスト・防寒', reason: `1週間平均 ${avgT}℃（最低平均${s.avgTempMin}℃）の寒さに、スタンドカラーパフジャケット×シャギーニットが今週のベスト。` }
            : { outerId: 4, topsId: 6, bottomsId: 10, tag: '週間ベスト・防寒', reason: `1週間平均 ${avgT}℃（最低平均${s.avgTempMin}℃）の寒さに、暖かなボアジャケット×ニットの組み合わせが最適です。` };
    } else if (s.dominantIsRain) {
        override = gender === 'WOMEN'
            ? { outerId: 16, topsId: 19, bottomsId: 21, tag: '週間ベスト・雨対策', reason: `今週は雨予報が多め（平均${avgT}℃）。風雨に強いレザージャケット×ジップパーカーが安心です。` }
            : { outerId: 1, topsId: 7, bottomsId: 10, tag: '週間ベスト・撥水', reason: `今週は雨の日が多め（平均${avgT}℃）。撥水ギャバジン素材のトレンチコート×ナイロンカーゴが活躍します。` };
    } else if (avgT <= 17) {
        override = gender === 'WOMEN'
            ? { outerId: 13, topsId: 17, bottomsId: 22, tag: '週間ベスト・羽織り', reason: `1週間平均 ${avgT}℃（寒暖差${swing}℃）には、軽くて暖かいフリースジャケット×シャギーニットの重ね着が最適です。` }
            : { outerId: 1, topsId: 6, bottomsId: 9, tag: '週間ベスト・寒暖差', reason: `1週間平均 ${avgT}℃（寒暖差${swing}℃）には、トレンチコート×ニット×美脚スラックスの組み合わせが1番映えます。` };
    } else if (avgT <= 22) {
        override = gender === 'WOMEN'
            ? { outerId: 13, topsId: 19, bottomsId: 22, tag: '週間ベスト・快適', reason: `1週間平均 ${avgT}℃の過ごしやすい1週間。フルジップパーカー×ライトデニムがバランス抜群です。` }
            : { outerId: 2, topsId: 7, bottomsId: 11, tag: '週間ベスト・快適', reason: `1週間平均 ${avgT}℃の過ごしやすい1週間。テーラードジャケット×オックスフォードシャツが好印象です。` };
    } else {
        override = gender === 'WOMEN'
            ? { outerId: null, topsId: 20, bottomsId: 22, tag: '週間ベスト・軽快', reason: `1週間平均 ${avgT}℃の暖かさに合わせて、シアーカットソー×ライトブルーデニムの軽快コーデがおすすめです。` }
            : { outerId: null, topsId: 7, bottomsId: 11, tag: '週間ベスト・軽快', reason: `1週間平均 ${avgT}℃の暖かさに、オックスフォードシャツ×アンクルスラックスの爽やかな1コーデが最適です。` };
    }

    const findProd = (pid) => (pid ? products.find(p => p.id === pid) || null : null);
    const outerProd = findProd(override.outerId);
    const topsProd = findProd(override.topsId);
    const bottomsProd = findProd(override.bottomsId);
    const brandItems = [outerProd, topsProd, bottomsProd].filter(Boolean);
    const totalPrice = brandItems.reduce((sum, p) => sum + (Number(p.price) || 0), 0);
    const headlineParts = brandItems.map(p => p.name.length > 15 ? `${p.name.slice(0, 15)}…` : p.name);

    return {
        tier: plan.tier,
        badgeTag: override.tag,
        headline: `週間ベストコーデ：${headlineParts.join(' × ')}`,
        reason: override.reason,
        outerProd,
        topsProd,
        bottomsProd,
        brandItems,
        totalPrice
    };
}

// 1週間予報カード全体を描画します（1週間の平均気温・天候に基づくベスト1コーデ表示）
function renderWeeklyStylingBanner() {
    const cache = _weeklyStylingWeatherCache;
    const days = (cache && Array.isArray(cache.days) && cache.days.length > 0)
        ? cache.days
        : buildEstimatedWeeklyDays(new Date());

    const summary = summarizeWeeklyWeather(days);
    const plan = getWeeklyBestOutfitPlan(summary, _weeklyStylingGender);

    // 性別トグルボタン状態
    document.querySelectorAll('#weekly-gender-toggle .weekly-gender-btn').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-weekly-gender') === _weeklyStylingGender);
    });

    // ヘッダーバッジ＆1週間平均気温サマリーピル
    const badgeElem = document.getElementById('today-styling-badge');
    if (badgeElem) {
        badgeElem.innerHTML = `WEEKLY AI STYLING ・ <span>${summary.dateRangeLabel} 愛知・名古屋 (${cache.provider || '週間予報'})</span>`;
    }
    const avgPillElem = document.getElementById('weekly-avg-summary-pill');
    if (avgPillElem) {
        avgPillElem.textContent = `${summary.icon} 1週間平均 ${summary.avgTemp}℃（最高${summary.avgTempMax}℃ / 最低${summary.avgTempMin}℃）・${summary.weatherSummaryText}`;
    }

    // おすすめ1コーデのタイトル・理由・商品チップ
    const titleElem = document.getElementById('today-styling-title');
    if (titleElem) {
        titleElem.textContent = plan.headline;
    }
    const reasonElem = document.getElementById('weekly-styling-reason');
    if (reasonElem) {
        reasonElem.textContent = plan.reason;
    }

    const itemsElem = document.getElementById('weekly-recommend-items');
    if (itemsElem) {
        itemsElem.innerHTML = plan.brandItems.map(p => `
            <a href="#product?id=${p.id}" class="weekly-prod-chip" title="${p.name}の詳細を見る">
                <img src="${p.image}" alt="${p.name}" class="weekly-prod-thumb">
                <span class="weekly-prod-meta">
                    <span class="weekly-prod-cat">${getCategoryNameJP(p.category)}</span>
                    <span class="weekly-prod-name">${p.name}</span>
                    <span class="weekly-prod-price">¥${Number(p.price || 0).toLocaleString()}</span>
                </span>
            </a>
        `).join('');
    }

    const applyBtn = document.getElementById('btn-apply-today-styling');
    if (applyBtn) {
        applyBtn.textContent = 'この週間おすすめを試着';
    }
    const cartBtn = document.getElementById('btn-cart-weekly-styling');
    if (cartBtn) {
        cartBtn.textContent = `一式カートへ (¥${plan.totalPrice.toLocaleString()})`;
    }
}

function selectWeeklyForecastDay(dayIdx) {
    const idx = Math.max(0, Math.min(6, parseInt(dayIdx, 10) || 0));
    _selectedWeeklyDayIndex = idx;
    renderWeeklyStylingBanner();
}

function setWeeklyStylingGender(genderKey) {
    _weeklyStylingGender = (genderKey === 'WOMEN') ? 'WOMEN' : 'MEN';
    renderWeeklyStylingBanner();
}

// 起動時・スタジオ遷移時に7日間天気予報を取得して WEEKLY AI STYLING カードを最新化します
async function updateTodaySeasonalStyling() {
    if (_weeklyStylingWeatherCache.days.length === 7 && (Date.now() - _weeklyStylingWeatherCache.fetchedAt < 600000)) {
        renderWeeklyStylingBanner();
        return;
    }
    _weeklyStylingWeatherCache = {
        days: buildEstimatedWeeklyDays(new Date()),
        locationName: '愛知・名古屋',
        provider: '読込中...',
        fetchedAt: 0
    };
    renderWeeklyStylingBanner();

    try {
        await fetchWeeklyWeatherForecast();
        renderWeeklyStylingBanner();
    } catch (e) {
        // 初期の推定週間予報を維持
    }
}

// 1週間の平均気温・天候に最適なおすすめコーデをマネキンへワンクリック試着させます
function applyWeeklyForecastLook() {
    const days = (_weeklyStylingWeatherCache.days && _weeklyStylingWeatherCache.days.length === 7)
        ? _weeklyStylingWeatherCache.days
        : buildEstimatedWeeklyDays(new Date());
    const summary = summarizeWeeklyWeather(days);
    const plan = getWeeklyBestOutfitPlan(summary, _weeklyStylingGender);

    const makeWorn = (prod) => {
        if (!prod) return null;
        const favSize = (typeof getFavoriteProductSize === 'function') ? getFavoriteProductSize(prod.id) : null;
        return {
            id: prod.id,
            name: prod.name,
            category: prod.category,
            color: prod.color || 'STANDARD',
            size: favSize || 'M',
            price: prod.price,
            image: prod.image,
            isOwned: false
        };
    };

    AppState.currentOutfit = {
        outer: makeWorn(plan.outerProd),
        tops: makeWorn(plan.topsProd),
        bottoms: makeWorn(plan.bottomsProd)
    };
    syncStudioStateToBackend({ immediate: true });
    showToastNotification(`【1週間平均 ${summary.avgTemp}℃】${plan.badgeTag}コーデを試着室にセットしました`);
    switchStudioTab('create');
    if (typeof switchMobileStudioView === 'function') {
        switchMobileStudioView('mannequin');
    }
}

// 1週間おすすめコーデのブランド服をまとめてカートに追加し、そのまま購入へ導きます
async function addWeeklyForecastItemsToCart() {
    const days = (_weeklyStylingWeatherCache.days && _weeklyStylingWeatherCache.days.length === 7)
        ? _weeklyStylingWeatherCache.days
        : buildEstimatedWeeklyDays(new Date());
    const summary = summarizeWeeklyWeather(days);
    const plan = getWeeklyBestOutfitPlan(summary, _weeklyStylingGender);
    if (!plan.brandItems || plan.brandItems.length === 0) return;

    if (!Array.isArray(AppState.cart)) AppState.cart = [];
    const prevCart = JSON.parse(JSON.stringify(AppState.cart));

    plan.brandItems.forEach(prod => {
        const favSize = (typeof getFavoriteProductSize === 'function') ? getFavoriteProductSize(prod.id) : null;
        const chosenSize = favSize || 'M';
        const existing = AppState.cart.find(c => c && c.id === prod.id && c.size === chosenSize);
        if (existing) {
            existing.quantity = (existing.quantity || 1) + 1;
        } else {
            AppState.cart.push({
                id: prod.id,
                name: prod.name,
                category: prod.category,
                color: prod.color || 'BLACK',
                size: chosenSize,
                price: prod.price || 0,
                quantity: 1,
                image: prod.image || getCategoryFallbackImage(prod.category)
            });
        }
    });

    if (typeof updateCartBadge === 'function') updateCartBadge();

    if (AppState.currentUser && (typeof isServerUserId !== 'function' || isServerUserId(AppState.currentUser.id))) {
        if (typeof syncCartToBackend === 'function') {
            const ok = await syncCartToBackend();
            if (!ok) {
                AppState.cart = prevCart;
                if (typeof updateCartBadge === 'function') updateCartBadge();
                showToastNotification('⚠️ カートのMySQL保存に失敗しました（サーバー接続を確認してください）');
                return;
            }
        }
    }
    showToastNotification(`🛒 週間おすすめコーデ（${plan.brandItems.length}点）をカートに追加しました！`);
}

// 既存コード互換ラッパー
function applyTodaySeasonalPresetLook() {
    applyWeeklyForecastLook();
}

// 再代入可能な変数 _studioStateSyncTimer を宣言し、値（null）をセットします
let _studioStateSyncTimer = null;
// 再代入可能な変数 _studioStateSyncSeq を宣言し、値（0）をセットします
let _studioStateSyncSeq = 0;
// 再代入可能な変数 _lastStudioSyncErrorToastAt を宣言し、値（0）をセットします
let _lastStudioSyncErrorToastAt = 0;


// 現在のマネキン着用状態・位置調整を MySQL（POST /api/studio-state/save）へ送信します（keepalive対応）
async function sendStudioStateRequest(targetUserId, outfitSnapshot, offsetsSnapshot) {
    // 条件（typeof isServerUserId === 'function' && !isServerUse…）が成り立つか判定し、該当する場合の処理を実行します
    // 【関数呼出】isServerUserId()：会員IDがデータベース発行の正しい正の数字かどうかを判定する
    if (typeof isServerUserId === 'function' && !isServerUserId(targetUserId)) {
        // 処理結果の基準値として false を呼び出し元へ返して関数を終了します
        return false;
    }
    // 自動整列導入後の手動ドラッグ・微調整位置が再読み込みで初期化されないようバージョンフラグを必ず付与します
    if (offsetsSnapshot && typeof offsetsSnapshot === 'object') {
        offsetsSnapshot._autoFitV2 = true;
    }
    // 【関数呼出】isMobileLocalStorageMode()：スマホ＆デモ版（localStorage保存）かPC版（MySQL接続）かを判定する
    if (typeof isMobileLocalStorageMode === 'function' && isMobileLocalStorageMode()) {
        if (typeof lsSetJson === 'function') {
            // 【関数呼出】lsSetJson()：スマホ版の保存箱（localStorage）へデータを安全に保存する
            lsSetJson('manekin_ls_studio_' + targetUserId, {
                current_outfit: outfitSnapshot,
                fitting_offsets: offsetsSnapshot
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
    // 【関数呼出】getDefaultFittingOffsets()：マネキン試着時の服の初期位置・サイズ倍率のデフォルト値を返す
    const offsetsSnapshot = JSON.parse(JSON.stringify(AppState.fittingOffsets || getDefaultFittingOffsets()));
    if (AppState.avatarProfile && !offsetsSnapshot._avatarProfile) {
        offsetsSnapshot._avatarProfile = JSON.parse(JSON.stringify(AppState.avatarProfile));
    }
    // 結果（sendStudioStateRequest(targetUserId, outfitSnaps…）を呼び出し元へ返却します
    // 【関数呼出】sendStudioStateRequest()：マネキンの着用服・位置調整をMySQLまたは保存箱へ保存送信する
    return sendStudioStateRequest(targetUserId, outfitSnapshot, offsetsSnapshot);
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
    const outfitSnapshot = JSON.parse(JSON.stringify(AppState.currentOutfit || { outer: null, tops: null, bottoms: null }));
    // 元配列・元オブジェクトへの参照切り離し（ディープコピー）を作成して offsetsSnapshot に保存します
    // 【関数呼出】getDefaultFittingOffsets()：マネキン試着時の服の初期位置・サイズ倍率のデフォルト値を返す
    const offsetsSnapshot = JSON.parse(JSON.stringify(AppState.fittingOffsets || getDefaultFittingOffsets()));
    if (AppState.avatarProfile && !offsetsSnapshot._avatarProfile) {
        offsetsSnapshot._avatarProfile = JSON.parse(JSON.stringify(AppState.avatarProfile));
    }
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
            const rawOutfit = saved.current_outfit || {};
            AppState.currentOutfit = {
                outer: rawOutfit.outer || null,
                tops: rawOutfit.tops || null,
                bottoms: rawOutfit.bottoms || null
            };
            // 自動整列エンジン導入前の古い手動 x/y ズレが残らないよう、未バージョン時は位置を 0 に正規化します（ブランドサイズは保持）
            const rawOff = saved.fitting_offsets || getDefaultFittingOffsets();
            if (!rawOff._autoFitV2) {
                const cleanOff = getDefaultFittingOffsets();
                ['outer', 'tops', 'bottoms'].forEach(k => {
                    if (rawOff[k] && rawOff[k].brandSize) {
                        cleanOff[k].brandSize = rawOff[k].brandSize;
                        cleanOff[k].scale = BRAND_SIZE_SCALES[rawOff[k].brandSize] || 100;
                    }
                });
                cleanOff._autoFitV2 = true;
                if (rawOff._avatarProfile) {
                    cleanOff._avatarProfile = rawOff._avatarProfile;
                }
                AppState.fittingOffsets = cleanOff;
            } else {
                AppState.fittingOffsets = rawOff;
            }
            AppState.avatarProfile = (AppState.fittingOffsets && AppState.fittingOffsets._avatarProfile)
                ? { ...getDefaultAvatarProfile(), ...AppState.fittingOffsets._avatarProfile }
                : getDefaultAvatarProfile();
        } else {
            AppState.currentOutfit = { outer: null, tops: null, bottoms: null };
            // 【関数呼出】getDefaultFittingOffsets()：マネキン試着時の服の初期位置・サイズ倍率のデフォルト値を返す
            AppState.fittingOffsets = getDefaultFittingOffsets();
            AppState.fittingOffsets._autoFitV2 = true;
            AppState.avatarProfile = getDefaultAvatarProfile();
        }
        // 【関数呼出】renderMannequinStage()：中央のマネキン試着室（3部位の服レイヤー・着用バー・合計金額）を描き直す
        if (typeof renderMannequinStage === 'function') renderMannequinStage();
        // 【関数呼出】renderStudioClosetList()：3列試着画面の左カラム「手持ちの服」一覧カードを描き直す
        if (typeof renderStudioClosetList === 'function') renderStudioClosetList();
        // 【関数呼出】renderStudioBrandList()：3列試着画面の右カラム「ブランド商品」一覧を描き直す
        if (typeof renderStudioBrandList === 'function') renderStudioBrandList();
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
            AppState.currentOutfit = {
                outer: rawOutfit.outer || null,
                tops: rawOutfit.tops || null,
                bottoms: rawOutfit.bottoms || null
            };
            // 自動整列エンジン導入前の古い手動 x/y ズレが残らないよう、未バージョン時は位置を 0 に正規化します（ブランドサイズは保持）
            const rawOff = data.studio_state.fitting_offsets || getDefaultFittingOffsets();
            if (!rawOff._autoFitV2) {
                const cleanOff = getDefaultFittingOffsets();
                ['outer', 'tops', 'bottoms'].forEach(k => {
                    if (rawOff[k] && rawOff[k].brandSize) {
                        cleanOff[k].brandSize = rawOff[k].brandSize;
                        cleanOff[k].scale = BRAND_SIZE_SCALES[rawOff[k].brandSize] || 100;
                    }
                });
                cleanOff._autoFitV2 = true;
                if (rawOff._avatarProfile) {
                    cleanOff._avatarProfile = rawOff._avatarProfile;
                }
                AppState.fittingOffsets = cleanOff;
            } else {
                AppState.fittingOffsets = rawOff;
            }
            AppState.avatarProfile = (AppState.fittingOffsets && AppState.fittingOffsets._avatarProfile)
                ? { ...getDefaultAvatarProfile(), ...AppState.fittingOffsets._avatarProfile }
                : getDefaultAvatarProfile();
            // 上記の if 条件に当てはまらなかった場合の分岐処理です
        } else {
            // アプリ全体状態 AppState.currentOutfit を最新値（{ outer: null, tops: null, bottoms: null }）に更新します
            AppState.currentOutfit = { outer: null, tops: null, bottoms: null };
            // アプリ全体状態 AppState.fittingOffsets を最新値（getDefaultFittingOffsets()）に更新します
            // 【関数呼出】getDefaultFittingOffsets()：マネキン試着時の服の初期位置・サイズ倍率のデフォルト値を返す
            AppState.fittingOffsets = getDefaultFittingOffsets();
            AppState.fittingOffsets._autoFitV2 = true;
            AppState.avatarProfile = getDefaultAvatarProfile();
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
// 英語カテゴリ('OUTER'/'TOPS'/'BOTTOMS')を見やすい日本語表示名へ変換する補助関数です
function getCategoryNameJP(cat) {
    // 値（cat)）に応じて処理ケースを分岐する switch 文を開始します
    switch (cat) {
        // 値が 'OUTER' 系だった場合、対応値 'アウター' を即返却します
        case 'OUTER': return 'アウター';
        // 値が 'TOPS' 系だった場合、対応値 'トップス' を即返却します
        case 'TOPS': return 'トップス';
        // 値が 'BOTTOMS' 系だった場合、対応値 'ボトムス' を即返却します
        case 'BOTTOMS': return 'ボトムス';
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
// 変数・配列項目 window.bumpClosetMutationSeq の値を更新・計算します
window.bumpClosetMutationSeq = bumpClosetMutationSeq;
window.updateTodaySeasonalStyling = updateTodaySeasonalStyling;
window.applyTodaySeasonalPresetLook = applyTodaySeasonalPresetLook;
window.syncWornBrandSizesFromFavorites = syncWornBrandSizesFromFavorites;
window.handleDirectClosetFileUpload = handleDirectClosetFileUpload;
window.normalizeGarmentImageDataUrl = normalizeGarmentImageDataUrl;
window.applySmartSlotFit = applySmartSlotFit;
window.updateClosetItemCategory = updateClosetItemCategory;
window.openClosetConfirmModal = openClosetConfirmModal;
window.closeClosetConfirmModal = closeClosetConfirmModal;
window.selectClosetConfirmCategory = selectClosetConfirmCategory;
window.setClosetConfirmCropMode = setClosetConfirmCropMode;
window.confirmSaveClosetDraft = confirmSaveClosetDraft;
window.getDefaultAvatarProfile = getDefaultAvatarProfile;
window.getAvatarProfile = getAvatarProfile;
window.openAvatarProfileModal = openAvatarProfileModal;
window.closeAvatarProfileModal = closeAvatarProfileModal;
window.triggerAvatarFaceUpload = triggerAvatarFaceUpload;
window.handleAvatarFacePhotoUpload = handleAvatarFacePhotoUpload;
window.clearAvatarFacePhoto = clearAvatarFacePhoto;
window.reExtractAvatarSkinTone = reExtractAvatarSkinTone;
window.setAvatarSkinColor = setAvatarSkinColor;
window.setAvatarBodyType = setAvatarBodyType;
window.updateAvatarModalPreview = updateAvatarModalPreview;
window.saveAndCloseAvatarProfileModal = saveAndCloseAvatarProfileModal;
window.toggleStageCompareMode = toggleStageCompareMode;
window.renderMannequinAvatar = renderMannequinAvatar;
window.decodeWmoWeather = decodeWmoWeather;
window.fetchWeeklyWeatherForecast = fetchWeeklyWeatherForecast;
window.getWeeklyOutfitPlanForDay = getWeeklyOutfitPlanForDay;
window.renderWeeklyStylingBanner = renderWeeklyStylingBanner;
window.selectWeeklyForecastDay = selectWeeklyForecastDay;
window.setWeeklyStylingGender = setWeeklyStylingGender;
window.applyWeeklyForecastLook = applyWeeklyForecastLook;
window.addWeeklyForecastItemsToCart = addWeeklyForecastItemsToCart;
window.summarizeWeeklyWeather = summarizeWeeklyWeather;
window.getWeeklyBestOutfitPlan = getWeeklyBestOutfitPlan;
window.setClosetConfirmImageSource = setClosetConfirmImageSource;
window.regenerateClosetConfirmWithAi = regenerateClosetConfirmWithAi;
window.toggleAiTryonViewMode = toggleAiTryonViewMode;
window.forceRegenerateAiTryon = forceRegenerateAiTryon;
window.removeSolidWhiteBackgroundToPng = removeSolidWhiteBackgroundToPng;
window.buildAiTryonOutfitKey = buildAiTryonOutfitKey;
window.getMannequinBodyMetrics = getMannequinBodyMetrics;
window.openAiKeyConfigModal = openAiKeyConfigModal;
window.closeAiKeyConfigModal = closeAiKeyConfigModal;
window.saveAiKeyConfig = saveAiKeyConfig;
