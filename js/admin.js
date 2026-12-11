// ==========================================================================
//  MANEKIN FASHION - 管理者コンソール制御 (js/admin.js)
//  ・新商品の追加 / 削除
//  ・おすすめ商品（HOME PICK UP 4枠）の変更・並び替え
//  ・クーポン新規作成＆全会員／個別会員への即時配布
//  ※ MySQL バックエンド API (port 8080) を優先利用し、未起動環境でも
//    localStorage（manekin_admin_*）で顧客サイトと完全連動します。
// ==========================================================================

const ADMIN_LS_KEYS = {
    // 設定・データ項目「CUSTOM_PRODUCTS」の値を定義します
    CUSTOM_PRODUCTS: 'manekin_admin_custom_products',
    // 設定・データ項目「FEATURED_IDS」の値を定義します
    FEATURED_IDS: 'manekin_admin_featured_ids',
    // 設定・データ項目「COUPON_CAMPAIGNS」の値を定義します
    COUPON_CAMPAIGNS: 'manekin_admin_coupon_campaigns',
    // 設定・データ項目「DISTRIBUTED_COUPONS」の値を定義します
    DISTRIBUTED_COUPONS: 'manekin_admin_distributed_coupons'
};

// 定数 AdminState を用意し、算出結果や参照値をセットします
const AdminState = {
    // 設定・データ項目「backendOnline」の値を定義します
    backendOnline: false,
    // 設定・データ項目「activeTab」の値を定義します
    activeTab: 'products',
    // 設定・データ項目「customProducts」の値を定義します
    customProducts: [],
    // 設定・データ項目「featuredIds」の値を定義します
    featuredIds: [],
    // 設定・データ項目「featuredFilter」の値を定義します
    featuredFilter: 'ALL',
    // 設定・データ項目「users」の値を定義します
    users: [],
    // 設定・データ項目「campaigns」の値を定義します
    campaigns: [],
    // 設定・データ項目「uploadedImageDataUrl」の値を定義します
    uploadedImageDataUrl: '',
    // 設定・データ項目「rawUploadedImageDataUrl」の値を定義します
    rawUploadedImageDataUrl: '',
    // 設定・データ項目「transparentUploadedImageDataUrl」の値を定義します
    transparentUploadedImageDataUrl: '',
    // 設定・データ項目「usingTransparentImage」の値を定義します
    usingTransparentImage: true,
    // 設定・データ項目「isRemovingBg」の値を定義します
    isRemovingBg: false,
    // 設定・データ項目「bgRemovalJobId」の値を定義します
    bgRemovalJobId: 0
};

// Base SAMPLE_PRODUCTS の初期スナップショット（リセット用）
const BASE_MASTER_PRODUCTS = (typeof SAMPLE_PRODUCTS !== 'undefined' && Array.isArray(SAMPLE_PRODUCTS))
    ? SAMPLE_PRODUCTS.map(p => ({ ...p }))
    : [];

// 定数 DEFAULT_FEATURED_IDS を用意し、算出結果や参照値をセットします
const DEFAULT_FEATURED_IDS = BASE_MASTER_PRODUCTS
    .filter(p => p.isFeatured)
    .slice(0, 4)
    .map(p => Number(p.id));

// バックエンドAPIのベースURLを解決します（js/config.js を共通利用）
// ==========================================================================
// 【関数】getAdminApiBaseUrl()
// 【役割】管理者サイトから通信するバックエンドFlask APIのベースURLを返す係
// 【具体的な処理内容】
//   ・js/config.js の共通関数を利用し、同一ドメイン／XAMPP／外部APIを自動解決します
// ==========================================================================
function getAdminApiBaseUrl() {
    // 条件（typeof window !== 'undefined' && typeof windo…）を満たすか判定し、該当する場合の処理を実行します
    if (typeof window !== 'undefined' && typeof window.getManekinApiBaseUrl === 'function') {
        // 処理結果（window.getManekinApiBaseUrl();）を呼び出し元へ返却します
        return window.getManekinApiBaseUrl();
    }
    // 条件（window.location.protocol !== 'file:' && (wind…）を満たすか判定し、該当する場合の処理を実行します
    if (window.location.protocol !== 'file:' && (window.location.port === '8080' || window.location.protocol === 'https:' || window.__MANEKIN_API_ORIGIN__ === 'self')) {
        // 処理結果（'';）を呼び出し元へ返却します
        return '';
    }
    // 定数 host を用意し、算出結果や参照値をセットします
    const host = (window.location.protocol !== 'file:' && window.location.hostname) ? window.location.hostname : '127.0.0.1';
    // 処理結果（`http://${host}:8080`;）を呼び出し元へ返却します
    return `http://${host}:8080`;
}

// ==========================================================================
// 【関数】resolveAdminMediaUrl(url)
// 【役割】管理者サイト上でDB配信商品画像パスを表示可能な完全URLへ変換する係
// 【具体的な処理内容】
//   ・js/config.js の resolveManekinMediaUrl を経由して画像URLを解決します
// ==========================================================================
function resolveAdminMediaUrl(url) {
    // 条件（typeof window !== 'undefined' && typeof windo…）を満たすか判定し、該当する場合の処理を実行します
    if (typeof window !== 'undefined' && typeof window.resolveManekinMediaUrl === 'function') {
        // 処理結果（window.resolveManekinMediaUrl(url);）を呼び出し元へ返却します
        return window.resolveManekinMediaUrl(url);
    }
    // 処理結果（url || '';）を呼び出し元へ返却します
    return url || '';
}

// ==========================================================================
// 【関数】adminLsGet(key, fallback)
// 【役割】管理者サイト用のlocalStorageデータを安全にJSON読み込みする係
// 【具体的な処理内容】
//   ・指定キーの値を取り出してJSON解析し、未保存時はfallbackを返します
// ==========================================================================
function adminLsGet(key, fallback) {
    // 通信失敗や想定外エラーで画面が止まらないよう例外監視ブロックを開始します
    try {
        // ブラウザの保存領域（localStorage）から保存済みデータを取り出します
        const raw = localStorage.getItem(key);
        // 条件（raw === null || raw === undefined）を満たすか判定し、該当する場合の処理を実行します
        if (raw === null || raw === undefined) return fallback;
        // 処理結果（JSON.parse(raw);）を呼び出し元へ返却します
        return JSON.parse(raw);
    // tryブロック内で発生したエラーを受け止めて安全にフォールバック処理を行います
    } catch (_) {
        // 処理結果（fallback;）を呼び出し元へ返却します
        return fallback;
    }
}

// ==========================================================================
// 【関数】adminLsSet(key, val)
// 【役割】管理者サイト用のデータをlocalStorageへJSON保存する係
// 【具体的な処理内容】
//   ・顧客サイトと共有するローカルキーへJSON文字列として書き込みます
// ==========================================================================
function adminLsSet(key, val) {
    // 通信失敗や想定外エラーで画面が止まらないよう例外監視ブロックを開始します
    try {
        // ブラウザの保存領域（localStorage）へ最新データを書き込みます
        localStorage.setItem(key, JSON.stringify(val));
    // tryブロック内で発生したエラーを受け止めて安全にフォールバック処理を行います
    } catch (e) {
        // 開発者ツールのコンソールへ診断ログを出力します
        console.warn('Admin localStorage保存エラー:', e);
    }
}

// ==========================================================================
// 【関数】showAdminToast(message)
// 【役割】管理者画面右下に操作結果やエラーのトースト通知を3秒間表示する係
// 【具体的な処理内容】
//   ・トースト要素を生成・表示し、一定時間後にフェードアウト削除します
// ==========================================================================
function showAdminToast(message) {
    // HTML要素 #admin-toast-container を取得して変数 container に格納します
    const container = document.getElementById('admin-toast-container');
    // 条件（!container）を満たすか判定し、該当する場合の処理を実行します
    if (!container) return;
    // 定数 toast を用意し、算出結果や参照値をセットします
    const toast = document.createElement('div');
    // toast.className の値を最新状態へ更新します
    toast.className = 'toast-message';
    // 対象要素の表示テキストを最新の文字列へ安全に書き換えます
    toast.textContent = message;
    // 処理関数 container.appendChild() を呼び出して画面更新またはデータ処理を実行します
    container.appendChild(toast);
    // 要素にCSSクラスを追加して表示状態やアニメーションを適用します
    requestAnimationFrame(() => toast.classList.add('show'));
    // 処理関数 setTimeout() を呼び出して画面更新またはデータ処理を実行します
    setTimeout(() => {
        // 要素からCSSクラスを外して元の表示状態へ戻します
        toast.classList.remove('show');
        // 処理関数 setTimeout() を呼び出して画面更新またはデータ処理を実行します
        setTimeout(() => toast.remove(), 300);
    // 後続処理に必要なデータ整形・状態更新を実行します
    }, 3000);
}

// ==========================================================================
// 【関数】escapeHtml(str)
// 【役割】画面へ埋め込む文字列のHTML特殊文字をエスケープしてXSSを防ぐ係
// 【具体的な処理内容】
//   ・& < > " ' を安全なHTML実体参照へ置換します
// ==========================================================================
function escapeHtml(str) {
    // 処理結果（String(str || '')）を呼び出し元へ返却します
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// ==========================================================================
// 【関数】getAllAdminProducts()
// 【役割】管理者追加商品と初期商品マスターを重複排除して統合一覧を返す係
// 【具体的な処理内容】
//   ・customProductsを先頭、BASE_MASTER_PRODUCTSを後続にして商品ID重複を除きます
// ==========================================================================
function getAllAdminProducts() {
    // 定数 merged を用意し、算出結果や参照値をセットします
    const merged = [...AdminState.customProducts, ...BASE_MASTER_PRODUCTS];
    // 定数 seen を用意し、算出結果や参照値をセットします
    const seen = new Set();
    // 配列から条件に一致する要素だけを抽出して絞り込みます
    return merged.filter(p => {
        // 定数 id を用意し、算出結果や参照値をセットします
        const id = Number(p.id);
        // 条件（seen.has(id)）を満たすか判定し、該当する場合の処理を実行します
        if (seen.has(id)) return false;
        // 処理関数 seen.add() を呼び出して画面更新またはデータ処理を実行します
        seen.add(id);
        // 処理結果（true;）を呼び出し元へ返却します
        return true;
    });
}

// ==========================================================================
// 【関数】updateSyncBadgeUI(isOnline)
// 【役割】管理者ヘッダー右上の接続バッジ（MySQL連携中／ローカル保存モード）を切り替える係
// 【具体的な処理内容】
//   ・バックエンド接続状態に応じてバッジの色クラスとラベル文言を更新します
// ==========================================================================
function updateSyncBadgeUI(isOnline) {
    // AdminState.backendOnline の値を最新状態へ更新します
    AdminState.backendOnline = !!isOnline;
    // HTML要素 #admin-sync-badge を取得して変数 badge に格納します
    const badge = document.getElementById('admin-sync-badge');
    // HTML要素 #admin-sync-label を取得して変数 label に格納します
    const label = document.getElementById('admin-sync-label');
    // 条件（!badge || !label）を満たすか判定し、該当する場合の処理を実行します
    if (!badge || !label) return;
    // 条件に応じて要素のCSSクラスをON/OFF切り替えして見た目を更新します
    badge.classList.toggle('is-online', !!isOnline);
    // 条件に応じて要素のCSSクラスをON/OFF切り替えして見た目を更新します
    badge.classList.toggle('is-local', !isOnline);
    // 対象要素の表示テキストを最新の文字列へ安全に書き換えます
    label.textContent = isOnline ? 'MySQLサーバー連携中' : 'ローカル保存モード';
}

// ==========================================================================
//  タブ切り替え
// ==========================================================================
// ==========================================================================
// 【関数】switchAdminTab(tabName)
// 【役割】管理者サイトの3タブ（新商品追加／おすすめ変更／クーポン配布）を切り替える係
// 【具体的な処理内容】
//   ・対象パネルをアクティブ化し、タブに応じた一覧・フォーム表示を最新化します
// ==========================================================================
function switchAdminTab(tabName) {
    // 定数 valid を用意し、算出結果や参照値をセットします
    const valid = ['products', 'featured', 'coupons'];
    // 定数 target を用意し、算出結果や参照値をセットします
    const target = valid.includes(tabName) ? tabName : 'products';
    // AdminState.activeTab の値を最新状態へ更新します
    AdminState.activeTab = target;

    // 配列内の全要素に対して1件ずつ順番に処理を実行します
    document.querySelectorAll('.admin-panel').forEach(el => {
        // 条件に応じて要素のCSSクラスをON/OFF切り替えして見た目を更新します
        el.classList.toggle('active', el.id === `admin-panel-${target}`);
    });
    // 配列内の全要素に対して1件ずつ順番に処理を実行します
    document.querySelectorAll('[data-admin-tab]').forEach(el => {
        // 条件に応じて要素のCSSクラスをON/OFF切り替えして見た目を更新します
        el.classList.toggle('active', el.getAttribute('data-admin-tab') === target);
    });

    // 条件（window.location.hash !== `#${target}`）を満たすか判定し、該当する場合の処理を実行します
    if (window.location.hash !== `#${target}`) {
        // 処理関数 history.replaceState() を呼び出して画面更新またはデータ処理を実行します
        history.replaceState(null, '', `#${target}`);
    }

    // 条件（target === 'featured'）を満たすか判定し、該当する場合の処理を実行します
    if (target === 'featured') {
        // 処理関数 renderAdminFeaturedSlots() を呼び出して画面更新またはデータ処理を実行します
        renderAdminFeaturedSlots();
        // 処理関数 renderAdminFeaturedCatalog() を呼び出して画面更新またはデータ処理を実行します
        renderAdminFeaturedCatalog();
    // 前の条件に当てはまらず、別の条件（target === 'coupons'）を満たす場合の分岐処理です
    } else if (target === 'coupons') {
        // 処理関数 renderAdminUserPicker() を呼び出して画面更新またはデータ処理を実行します
        renderAdminUserPicker();
        // 処理関数 renderAdminCouponHistory() を呼び出して画面更新またはデータ処理を実行します
        renderAdminCouponHistory();
    }
}

// ==========================================================================
//  初期ロード（MySQL API 優先 + localStorage 同期）
// ==========================================================================
// ==========================================================================
// 【関数】loadAdminAllData()
// 【役割】管理者サイト起動時にMySQLまたはlocalStorageから全管理データを読み込む係
// 【具体的な処理内容】
//   ・追加商品・おすすめ4点・会員一覧・クーポン履歴を読み込んで全KPIとUIを描画します
// ==========================================================================
async function loadAdminAllData() {
    // 定数 apiBase を用意し、算出結果や参照値をセットします
    const apiBase = getAdminApiBaseUrl();
    // 変数 online を用意し、算出結果や参照値をセットします
    let online = false;

    // 通信失敗や想定外エラーで画面が止まらないよう例外監視ブロックを開始します
    try {
        // バックエンドAPIサーバーへ非同期HTTPリクエストを送信して最新データをやり取りします
        const res = await fetch(`${apiBase}/api/admin/store-config`, {
            // 設定・データ項目「credentials」の値を定義します
            credentials: 'include',
            // 設定・データ項目「cache」の値を定義します
            cache: 'no-store'
        });
        // 条件（res.ok）を満たすか判定し、該当する場合の処理を実行します
        if (res.ok) {
            // 定数 data を用意し、算出結果や参照値をセットします
            const data = await res.json();
            // 条件（data && data.status === 'success'）を満たすか判定し、該当する場合の処理を実行します
            if (data && data.status === 'success') {
                // online の値を最新状態へ更新します
                online = true;
                // 配列の各要素を変換・加工した新しい配列を生成します
                AdminState.customProducts = (Array.isArray(data.custom_products) ? data.custom_products : []).map(p => ({
                    ...p,
                    // 設定・データ項目「image」の値を定義します
                    image: resolveAdminMediaUrl(p && p.image ? p.image : '')
                }));
                // AdminState.featuredIds の値を最新状態へ更新します
                AdminState.featuredIds = (data.has_featured_override && Array.isArray(data.featured_ids))
                    ? data.featured_ids.map(Number)
                    : [...DEFAULT_FEATURED_IDS];
                // ローカル側も最新状態にミラー保存（顧客側フォールバックとの整合性確保）
                adminLsSet(ADMIN_LS_KEYS.CUSTOM_PRODUCTS, AdminState.customProducts);
                // ブラウザの保存領域（localStorage）へ最新データを書き込みます
                adminLsSet(ADMIN_LS_KEYS.FEATURED_IDS, AdminState.featuredIds);
            }
        }
    // tryブロック内で発生したエラーを受け止めて安全にフォールバック処理を行います
    } catch (_) {
        // online の値を最新状態へ更新します
        online = false;
    }

    // 条件（!online）を満たすか判定し、該当する場合の処理を実行します
    if (!online) {
        // ブラウザの保存領域（localStorage）から保存済みデータを取り出します
        AdminState.customProducts = adminLsGet(ADMIN_LS_KEYS.CUSTOM_PRODUCTS, []);
        // ブラウザの保存領域（localStorage）から保存済みデータを取り出します
        const lsFeatured = adminLsGet(ADMIN_LS_KEYS.FEATURED_IDS, null);
        // AdminState.featuredIds の値を最新状態へ更新します
        AdminState.featuredIds = (Array.isArray(lsFeatured) && lsFeatured.length > 0)
            ? lsFeatured.map(Number)
            : [...DEFAULT_FEATURED_IDS];
    }

    // 処理関数 updateSyncBadgeUI() を呼び出して画面更新またはデータ処理を実行します
    updateSyncBadgeUI(online);
    // 処理関数 refreshAdminCouponsAndUsers() を呼び出して画面更新またはデータ処理を実行します
    await refreshAdminCouponsAndUsers();
    // 処理関数 renderAdminKpis() を呼び出して画面更新またはデータ処理を実行します
    renderAdminKpis();
    // 処理関数 renderAdminCustomProducts() を呼び出して画面更新またはデータ処理を実行します
    renderAdminCustomProducts();
    // 処理関数 renderAdminFeaturedSlots() を呼び出して画面更新またはデータ処理を実行します
    renderAdminFeaturedSlots();
    // 処理関数 renderAdminFeaturedCatalog() を呼び出して画面更新またはデータ処理を実行します
    renderAdminFeaturedCatalog();
    // 処理関数 updateAdminProductPreview() を呼び出して画面更新またはデータ処理を実行します
    updateAdminProductPreview();
    // 処理関数 updateAdminCouponPreview() を呼び出して画面更新またはデータ処理を実行します
    updateAdminCouponPreview();
}

// ==========================================================================
// 【関数】refreshAdminCouponsAndUsers()
// 【役割】管理者画面の会員一覧とクーポン配布履歴を最新データで再取得する係
// 【具体的な処理内容】
//   ・MySQL APIまたはlocalStorageから会員とキャンペーンを取得し画面を再描画します
// ==========================================================================
async function refreshAdminCouponsAndUsers() {
    // 定数 apiBase を用意し、算出結果や参照値をセットします
    const apiBase = getAdminApiBaseUrl();
    // 条件（AdminState.backendOnline）を満たすか判定し、該当する場合の処理を実行します
    if (AdminState.backendOnline) {
        // 通信失敗や想定外エラーで画面が止まらないよう例外監視ブロックを開始します
        try {
            // 後続処理に必要なデータ整形・状態更新を実行します
            const [uRes, cRes] = await Promise.all([
                // バックエンドAPIサーバーへ非同期HTTPリクエストを送信して最新データをやり取りします
                fetch(`${apiBase}/api/admin/users`, { credentials: 'include', cache: 'no-store' }),
                // バックエンドAPIサーバーへ非同期HTTPリクエストを送信して最新データをやり取りします
                fetch(`${apiBase}/api/admin/coupons`, { credentials: 'include', cache: 'no-store' })
            ]);
            // 条件（uRes.ok）を満たすか判定し、該当する場合の処理を実行します
            if (uRes.ok) {
                // 定数 uData を用意し、算出結果や参照値をセットします
                const uData = await uRes.json();
                // AdminState.users の値を最新状態へ更新します
                AdminState.users = Array.isArray(uData.users) ? uData.users : [];
            }
            // 条件（cRes.ok）を満たすか判定し、該当する場合の処理を実行します
            if (cRes.ok) {
                // 定数 cData を用意し、算出結果や参照値をセットします
                const cData = await cRes.json();
                // AdminState.campaigns の値を最新状態へ更新します
                AdminState.campaigns = Array.isArray(cData.campaigns) ? cData.campaigns : [];
            }
        // tryブロック内で発生したエラーを受け止めて安全にフォールバック処理を行います
        } catch (_) { }
    // 上記のいずれの条件にも当てはまらなかった場合の分岐処理を実行します
    } else {
        // ブラウザの保存領域（localStorage）から保存済みデータを取り出します
        const lsUsers = adminLsGet('manekin_ls_users', []);
        // 配列の各要素を変換・加工した新しい配列を生成します
        AdminState.users = (Array.isArray(lsUsers) ? lsUsers : []).map(u => {
            // ブラウザの保存領域（localStorage）から保存済みデータを取り出します
            const coupons = adminLsGet(`manekin_ls_coupons_${u.id}`, []);
            // 配列から条件に一致する要素だけを抽出して絞り込みます
            const activeCnt = Array.isArray(coupons) ? coupons.filter(c => !c.is_used).length : 0;
            // 処理結果（{）を呼び出し元へ返却します
            return {
                // 設定・データ項目「id」の値を定義します
                id: u.id,
                // 設定・データ項目「name」の値を定義します
                name: u.name || '会員',
                // 設定・データ項目「email」の値を定義します
                email: u.email || '',
                // 設定・データ項目「points」の値を定義します
                points: u.points || 0,
                // 設定・データ項目「activeCoupons」の値を定義します
                activeCoupons: activeCnt
            };
        });
        // ブラウザの保存領域（localStorage）から保存済みデータを取り出します
        AdminState.campaigns = adminLsGet(ADMIN_LS_KEYS.COUPON_CAMPAIGNS, []);
    }

    // 処理関数 renderAdminKpis() を呼び出して画面更新またはデータ処理を実行します
    renderAdminKpis();
    // 処理関数 renderAdminUserPicker() を呼び出して画面更新またはデータ処理を実行します
    renderAdminUserPicker();
    // 処理関数 renderAdminCouponHistory() を呼び出して画面更新またはデータ処理を実行します
    renderAdminCouponHistory();
}

// ==========================================================================
// 【関数】renderAdminKpis()
// 【役割】管理者画面上部のKPIカード（総商品数・おすすめ枠・クーポン件数・会員数）を更新する係
// 【具体的な処理内容】
//   ・AdminStateの最新件数を集計して各KPI表示要素へ反映します
// ==========================================================================
function renderAdminKpis() {
    // 定数 allProducts を用意し、算出結果や参照値をセットします
    const allProducts = getAllAdminProducts();
    // HTML要素 #kpi-total-products を取得して変数 totalEl に格納します
    const totalEl = document.getElementById('kpi-total-products');
    // HTML要素 #kpi-custom-products を取得して変数 customEl に格納します
    const customEl = document.getElementById('kpi-custom-products');
    // HTML要素 #kpi-featured-count を取得して変数 featEl に格納します
    const featEl = document.getElementById('kpi-featured-count');
    // HTML要素 #kpi-coupon-campaigns を取得して変数 campEl に格納します
    const campEl = document.getElementById('kpi-coupon-campaigns');
    // HTML要素 #kpi-coupon-distributed を取得して変数 distEl に格納します
    const distEl = document.getElementById('kpi-coupon-distributed');
    // HTML要素 #kpi-users-count を取得して変数 userEl に格納します
    const userEl = document.getElementById('kpi-users-count');

    // 組み立てたHTML文字列を対象要素の中身へ差し込んで画面表示を更新します
    if (totalEl) totalEl.innerHTML = `${allProducts.length} <span class="admin-kpi-unit">点</span>`;
    // 対象要素の表示テキストを最新の文字列へ安全に書き換えます
    if (customEl) customEl.textContent = `追加商品: ${AdminState.customProducts.length}点`;
    // 組み立てたHTML文字列を対象要素の中身へ差し込んで画面表示を更新します
    if (featEl) featEl.innerHTML = `${AdminState.featuredIds.length} <span class="admin-kpi-unit">/ 4枠</span>`;
    // 組み立てたHTML文字列を対象要素の中身へ差し込んで画面表示を更新します
    if (campEl) campEl.innerHTML = `${AdminState.campaigns.length} <span class="admin-kpi-unit">件</span>`;
    // 定数 totalDist を用意し、算出結果や参照値をセットします
    const totalDist = AdminState.campaigns.reduce((sum, c) => sum + Number(c.distributed_count || 0), 0);
    // 対象要素の表示テキストを最新の文字列へ安全に書き換えます
    if (distEl) distEl.textContent = `累計配布: ${totalDist}枚`;
    // 組み立てたHTML文字列を対象要素の中身へ差し込んで画面表示を更新します
    if (userEl) userEl.innerHTML = `${AdminState.users.length} <span class="admin-kpi-unit">名</span>`;
}

// ==========================================================================
//  TAB 1: 新商品の追加
// ==========================================================================
// ==========================================================================
// 【関数】readBlobAsDataUrl(blob)
// 【役割】Blob画像データをブラウザで扱えるDataURL文字列へ非同期変換する係
// 【具体的な処理内容】
//   ・FileReaderを使ってBlobをBase64 DataURLとして読み込みます
// ==========================================================================
function readBlobAsDataUrl(blob) {
    // 処理結果（new Promise((resolve, reject) => {）を呼び出し元へ返却します
    return new Promise((resolve, reject) => {
        // 定数 reader を用意し、算出結果や参照値をセットします
        const reader = new FileReader();
        // reader.onerror の値を最新状態へ更新します
        reader.onerror = () => reject(new Error('画像の読み込みに失敗しました'));
        // reader.onload の値を最新状態へ更新します
        reader.onload = (ev) => resolve(ev.target.result);
        // 処理関数 reader.readAsDataURL() を呼び出して画面更新またはデータ処理を実行します
        reader.readAsDataURL(blob);
    });
}

// ==========================================================================
// 【関数】loadImageElement(src)
// 【役割】画像URLやDataURLをHTMLImageElementとして非同期デコードする係
// 【具体的な処理内容】
//   ・onload完了後のImageオブジェクトをPromiseで返します
// ==========================================================================
function loadImageElement(src) {
    // 処理結果（new Promise((resolve, reject) => {）を呼び出し元へ返却します
    return new Promise((resolve, reject) => {
        // 定数 img を用意し、算出結果や参照値をセットします
        const img = new Image();
        // img.onload の値を最新状態へ更新します
        img.onload = () => resolve(img);
        // img.onerror の値を最新状態へ更新します
        img.onerror = () => reject(new Error('画像のデコードに失敗しました'));
        // img.src の値を最新状態へ更新します
        img.src = src;
    });
}

// ==========================================================================
// 【関数】canvasToBlob(canvas, type = 'image/png')
// 【役割】Canvas描画内容をPNG等のバイナリBlobへ非同期変換する係
// 【具体的な処理内容】
//   ・canvas.toBlobをPromiseラップして扱いやすくします
// ==========================================================================
function canvasToBlob(canvas, type = 'image/png') {
    // 処理結果（new Promise((resolve) => {）を呼び出し元へ返却します
    return new Promise((resolve) => {
        // 処理関数 canvas.toBlob() を呼び出して画面更新またはデータ処理を実行します
        canvas.toBlob((b) => resolve(b), type);
    });
}

// ==========================================================================
// 【関数】compressImageFileToDataUrl(file, maxSide = 900)
// 【役割】選択された商品画像ファイルを指定サイズ以内に縮小圧縮してDataURL化する係
// 【具体的な処理内容】
//   ・大きすぎる写真をCanvasでリサイズし、通信・保存しやすい容量へ最適化します
// ==========================================================================
function compressImageFileToDataUrl(file, maxSide = 900) {
    // 処理結果（new Promise((resolve, reject) => {）を呼び出し元へ返却します
    return new Promise((resolve, reject) => {
        // 定数 reader を用意し、算出結果や参照値をセットします
        const reader = new FileReader();
        // reader.onerror の値を最新状態へ更新します
        reader.onerror = () => reject(new Error('画像の読み込みに失敗しました'));
        // reader.onload の値を最新状態へ更新します
        reader.onload = (ev) => {
            // 定数 rawUrl を用意し、算出結果や参照値をセットします
            const rawUrl = ev.target.result;
            // 定数 img を用意し、算出結果や参照値をセットします
            const img = new Image();
            // img.onload の値を最新状態へ更新します
            img.onload = () => {
                // 定数 nw を用意し、算出結果や参照値をセットします
                const nw = img.naturalWidth || img.width;
                // 定数 nh を用意し、算出結果や参照値をセットします
                const nh = img.naturalHeight || img.height;
                // 定数 scale を用意し、算出結果や参照値をセットします
                const scale = Math.min(1, maxSide / Math.max(nw, nh));
                // 定数 cw を用意し、算出結果や参照値をセットします
                const cw = Math.max(1, Math.round(nw * scale));
                // 定数 ch を用意し、算出結果や参照値をセットします
                const ch = Math.max(1, Math.round(nh * scale));
                // 定数 canvas を用意し、算出結果や参照値をセットします
                const canvas = document.createElement('canvas');
                // canvas.width の値を最新状態へ更新します
                canvas.width = cw;
                // canvas.height の値を最新状態へ更新します
                canvas.height = ch;
                // 定数 ctx を用意し、算出結果や参照値をセットします
                const ctx = canvas.getContext('2d');
                // 処理関数 ctx.clearRect() を呼び出して画面更新またはデータ処理を実行します
                ctx.clearRect(0, 0, cw, ch);
                // 処理関数 ctx.drawImage() を呼び出して画面更新またはデータ処理を実行します
                ctx.drawImage(img, 0, 0, cw, ch);
                // 定数 isPng を用意し、算出結果や参照値をセットします
                const isPng = /png|webp/i.test(file.type || file.name || '');
                // 処理関数 resolve() を呼び出して画面更新またはデータ処理を実行します
                resolve(isPng ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.9));
            };
            // img.onerror の値を最新状態へ更新します
            img.onerror = () => resolve(rawUrl);
            // img.src の値を最新状態へ更新します
            img.src = rawUrl;
        };
        // 処理関数 reader.readAsDataURL() を呼び出して画面更新またはデータ処理を実行します
        reader.readAsDataURL(file);
    });
}

// 画像の外周がすでに透過済みPNGかどうかを判定します
// ==========================================================================
// 【関数】isImageAlreadyTransparent(canvas)
// 【役割】選択された画像の外周がすでに背景透過済みPNGかを判定する係
// 【具体的な処理内容】
//   ・外周ピクセルの透明度割合を調べ、透過済みならAI背景削除をスキップできるようにします
// ==========================================================================
function isImageAlreadyTransparent(canvas) {
    // 定数 w を用意し、算出結果や参照値をセットします
    const w = canvas.width;
    // 定数 h を用意し、算出結果や参照値をセットします
    const h = canvas.height;
    // 条件（w < 4 || h < 4）を満たすか判定し、該当する場合の処理を実行します
    if (w < 4 || h < 4) return false;
    // 定数 ctx を用意し、算出結果や参照値をセットします
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    // 定数 data を用意し、算出結果や参照値をセットします
    const data = ctx.getImageData(0, 0, w, h).data;
    // 変数 borderTotal を用意し、算出結果や参照値をセットします
    let borderTotal = 0;
    // 変数 transparentBorder を用意し、算出結果や参照値をセットします
    let transparentBorder = 0;
    // 定数 stepX を用意し、算出結果や参照値をセットします
    const stepX = Math.max(1, Math.floor(w / 40));
    // 定数 stepY を用意し、算出結果や参照値をセットします
    const stepY = Math.max(1, Math.floor(h / 40));
    // 対象データを1件ずつ順番に処理する繰り返しループを実行します
    for (let x = 0; x < w; x += stepX) {
        // borderTotal の値を最新状態へ更新します
        borderTotal += 2;
        // 条件（data[(x) * 4 + 3] < 24）を満たすか判定し、該当する場合の処理を実行します
        if (data[(x) * 4 + 3] < 24) transparentBorder++;
        // 条件（data[((h - 1) * w + x) * 4 + 3] < 24）を満たすか判定し、該当する場合の処理を実行します
        if (data[((h - 1) * w + x) * 4 + 3] < 24) transparentBorder++;
    }
    // 対象データを1件ずつ順番に処理する繰り返しループを実行します
    for (let y = 0; y < h; y += stepY) {
        // borderTotal の値を最新状態へ更新します
        borderTotal += 2;
        // 条件（data[(y * w) * 4 + 3] < 24）を満たすか判定し、該当する場合の処理を実行します
        if (data[(y * w) * 4 + 3] < 24) transparentBorder++;
        // 条件（data[(y * w + (w - 1)) * 4 + 3] < 24）を満たすか判定し、該当する場合の処理を実行します
        if (data[(y * w + (w - 1)) * 4 + 3] < 24) transparentBorder++;
    }
    // 処理結果（borderTotal > 0 && (transparentBorder / b…）を呼び出し元へ返却します
    return borderTotal > 0 && (transparentBorder / borderTotal) >= 0.65;
}

// 透過後の余白をきれいにトリミングし、試着室・商品カードに映える透過PNG DataURLを生成します
// ==========================================================================
// 【関数】trimTransparentBoundsToPngDataUrl(srcUrl, maxSide = 900)
// 【役割】背景透過後の余分な透明余白を自動トリミングして透過PNGを生成する係
// 【具体的な処理内容】
//   ・不透明ピクセルの外接矩形を検出し、均一な余白付きで綺麗に中央配置します
// ==========================================================================
async function trimTransparentBoundsToPngDataUrl(srcUrl, maxSide = 900) {
    // 定数 img を用意し、算出結果や参照値をセットします
    const img = await loadImageElement(srcUrl);
    // 定数 w を用意し、算出結果や参照値をセットします
    const w = img.naturalWidth || img.width;
    // 定数 h を用意し、算出結果や参照値をセットします
    const h = img.naturalHeight || img.height;
    // 定数 workCanvas を用意し、算出結果や参照値をセットします
    const workCanvas = document.createElement('canvas');
    // workCanvas.width の値を最新状態へ更新します
    workCanvas.width = w;
    // workCanvas.height の値を最新状態へ更新します
    workCanvas.height = h;
    // 定数 wCtx を用意し、算出結果や参照値をセットします
    const wCtx = workCanvas.getContext('2d', { willReadFrequently: true });
    // 処理関数 wCtx.clearRect() を呼び出して画面更新またはデータ処理を実行します
    wCtx.clearRect(0, 0, w, h);
    // 処理関数 wCtx.drawImage() を呼び出して画面更新またはデータ処理を実行します
    wCtx.drawImage(img, 0, 0, w, h);

    // 定数 imgData を用意し、算出結果や参照値をセットします
    const imgData = wCtx.getImageData(0, 0, w, h).data;
    // 変数 minX を用意し、算出結果や参照値をセットします
    let minX = w, minY = h, maxX = -1, maxY = -1;
    // 対象データを1件ずつ順番に処理する繰り返しループを実行します
    for (let y = 0; y < h; y++) {
        // 対象データを1件ずつ順番に処理する繰り返しループを実行します
        for (let x = 0; x < w; x++) {
            // 条件（imgData[(y * w + x) * 4 + 3] > 20）を満たすか判定し、該当する場合の処理を実行します
            if (imgData[(y * w + x) * 4 + 3] > 20) {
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
    // 条件（maxX < minX || maxY < minY）を満たすか判定し、該当する場合の処理を実行します
    if (maxX < minX || maxY < minY) {
        // 処理結果（workCanvas.toDataURL('image/png');）を呼び出し元へ返却します
        return workCanvas.toDataURL('image/png');
    }

    // 定数 cropW を用意し、算出結果や参照値をセットします
    const cropW = maxX - minX + 1;
    // 定数 cropH を用意し、算出結果や参照値をセットします
    const cropH = maxY - minY + 1;
    // 定数 pad を用意し、算出結果や参照値をセットします
    const pad = Math.round(Math.max(cropW, cropH) * 0.04);
    // 定数 outRawW を用意し、算出結果や参照値をセットします
    const outRawW = cropW + pad * 2;
    // 定数 outRawH を用意し、算出結果や参照値をセットします
    const outRawH = cropH + pad * 2;
    // 定数 scale を用意し、算出結果や参照値をセットします
    const scale = Math.min(1, maxSide / Math.max(outRawW, outRawH));
    // 定数 finalW を用意し、算出結果や参照値をセットします
    const finalW = Math.max(1, Math.round(outRawW * scale));
    // 定数 finalH を用意し、算出結果や参照値をセットします
    const finalH = Math.max(1, Math.round(outRawH * scale));

    // 定数 outCanvas を用意し、算出結果や参照値をセットします
    const outCanvas = document.createElement('canvas');
    // outCanvas.width の値を最新状態へ更新します
    outCanvas.width = finalW;
    // outCanvas.height の値を最新状態へ更新します
    outCanvas.height = finalH;
    // 定数 oCtx を用意し、算出結果や参照値をセットします
    const oCtx = outCanvas.getContext('2d');
    // 処理関数 oCtx.clearRect() を呼び出して画面更新またはデータ処理を実行します
    oCtx.clearRect(0, 0, finalW, finalH);
    // 処理関数 oCtx.drawImage() を呼び出して画面更新またはデータ処理を実行します
    oCtx.drawImage(
        workCanvas,
        // 後続処理に必要なデータ整形・状態更新を実行します
        minX, minY, cropW, cropH,
        // 処理関数 Math.round() を呼び出して画面更新またはデータ処理を実行します
        Math.round(pad * scale), Math.round(pad * scale),
        // 処理関数 Math.max() を呼び出して画面更新またはデータ処理を実行します
        Math.max(1, Math.round(cropW * scale)), Math.max(1, Math.round(cropH * scale))
    );
    // 処理結果（outCanvas.toDataURL('image/png');）を呼び出し元へ返却します
    return outCanvas.toDataURL('image/png');
}

// オフライン・CDN障害時でも動く Canvas 外周フラッドフィル背景透過フォールバック
// ==========================================================================
// 【関数】removeBackgroundEdgeFloodFill(canvas)
// 【役割】オフラインやAI読込失敗時にCanvas外周フラッドフィルで背景を自動透過する係
// 【具体的な処理内容】
//   ・画像四隅から背景色を推定し、外周と繋がる同系色ピクセルを透明化します
// ==========================================================================
function removeBackgroundEdgeFloodFill(canvas) {
    // 定数 w を用意し、算出結果や参照値をセットします
    const w = canvas.width;
    // 定数 h を用意し、算出結果や参照値をセットします
    const h = canvas.height;
    // 定数 ctx を用意し、算出結果や参照値をセットします
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    // 定数 imgData を用意し、算出結果や参照値をセットします
    const imgData = ctx.getImageData(0, 0, w, h);
    // 定数 data を用意し、算出結果や参照値をセットします
    const data = imgData.data;

    // 四隅の平均色を背景色として推定
    const corners = [
        // 後続処理に必要なデータ整形・状態更新を実行します
        [0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1],
        // 後続処理に必要なデータ整形・状態更新を実行します
        [Math.floor(w / 2), 0], [0, Math.floor(h / 2)], [w - 1, Math.floor(h / 2)]
    ];
    // 変数 bgR を用意し、算出結果や参照値をセットします
    let bgR = 0, bgG = 0, bgB = 0;
    // 配列内の全要素に対して1件ずつ順番に処理を実行します
    corners.forEach(([cx, cy]) => {
        // 定数 idx を用意し、算出結果や参照値をセットします
        const idx = (cy * w + cx) * 4;
        // bgR の値を最新状態へ更新します
        bgR += data[idx];
        // bgG の値を最新状態へ更新します
        bgG += data[idx + 1];
        // bgB の値を最新状態へ更新します
        bgB += data[idx + 2];
    });
    // 後続処理に必要なデータ整形・状態更新を実行します
    bgR /= corners.length;
    // 後続処理に必要なデータ整形・状態更新を実行します
    bgG /= corners.length;
    // 後続処理に必要なデータ整形・状態更新を実行します
    bgB /= corners.length;

    // 定数 tol を用意し、算出結果や参照値をセットします
    const tol = 46;
    // 定数 visited を用意し、算出結果や参照値をセットします
    const visited = new Uint8Array(w * h);
    // 定数 queue を用意し、算出結果や参照値をセットします
    const queue = new Int32Array(w * h);
    // 変数 head を用意し、算出結果や参照値をセットします
    let head = 0, tail = 0;

    // 定数 colorDist を用意し、算出結果や参照値をセットします
    const colorDist = (idx) => {
        // 定数 dr を用意し、算出結果や参照値をセットします
        const dr = data[idx] - bgR;
        // 定数 dg を用意し、算出結果や参照値をセットします
        const dg = data[idx + 1] - bgG;
        // 定数 db を用意し、算出結果や参照値をセットします
        const db = data[idx + 2] - bgB;
        // 処理結果（Math.sqrt(dr * dr + dg * dg + db * db);）を呼び出し元へ返却します
        return Math.sqrt(dr * dr + dg * dg + db * db);
    };

    // 定数 tryPush を用意し、算出結果や参照値をセットします
    const tryPush = (x, y) => {
        // 条件（x < 0 || x >= w || y < 0 || y >= h）を満たすか判定し、該当する場合の処理を実行します
        if (x < 0 || x >= w || y < 0 || y >= h) return;
        // 定数 pos を用意し、算出結果や参照値をセットします
        const pos = y * w + x;
        // 条件（visited[pos]）を満たすか判定し、該当する場合の処理を実行します
        if (visited[pos]) return;
        // 定数 idx を用意し、算出結果や参照値をセットします
        const idx = pos * 4;
        // 条件（data[idx + 3] < 16 || colorDist(idx) <= tol）を満たすか判定し、該当する場合の処理を実行します
        if (data[idx + 3] < 16 || colorDist(idx) <= tol) {
            // visited[pos] の値を最新状態へ更新します
            visited[pos] = 1;
            // 後続処理に必要なデータ整形・状態更新を実行します
            queue[tail++] = pos;
        }
    };

    // 対象データを1件ずつ順番に処理する繰り返しループを実行します
    for (let x = 0; x < w; x++) {
        // 処理関数 tryPush() を呼び出して画面更新またはデータ処理を実行します
        tryPush(x, 0);
        // 処理関数 tryPush() を呼び出して画面更新またはデータ処理を実行します
        tryPush(x, h - 1);
    }
    // 対象データを1件ずつ順番に処理する繰り返しループを実行します
    for (let y = 0; y < h; y++) {
        // 処理関数 tryPush() を呼び出して画面更新またはデータ処理を実行します
        tryPush(0, y);
        // 処理関数 tryPush() を呼び出して画面更新またはデータ処理を実行します
        tryPush(w - 1, y);
    }

    // 継続条件を満たすあいだ繰り返し処理を実行します
    while (head < tail) {
        // 定数 pos を用意し、算出結果や参照値をセットします
        const pos = queue[head++];
        // 後続処理に必要なデータ整形・状態更新を実行します
        data[pos * 4 + 3] = 0;
        // 定数 x を用意し、算出結果や参照値をセットします
        const x = pos % w;
        // 定数 y を用意し、算出結果や参照値をセットします
        const y = (pos - x) / w;
        // 処理関数 tryPush() を呼び出して画面更新またはデータ処理を実行します
        tryPush(x + 1, y);
        // 処理関数 tryPush() を呼び出して画面更新またはデータ処理を実行します
        tryPush(x - 1, y);
        // 処理関数 tryPush() を呼び出して画面更新またはデータ処理を実行します
        tryPush(x, y + 1);
        // 処理関数 tryPush() を呼び出して画面更新またはデータ処理を実行します
        tryPush(x, y - 1);
    }

    // 処理関数 ctx.putImageData() を呼び出して画面更新またはデータ処理を実行します
    ctx.putImageData(imgData, 0, 0);
    // 処理結果（canvas.toDataURL('image/png');）を呼び出し元へ返却します
    return canvas.toDataURL('image/png');
}

// ==========================================================================
// 【関数】setAdminBgRemovalUI({ visible = false, text = '', pct = 0, done = false, showToggle = false })
// 【役割】新商品追加フォーム内のAI背景透過進捗バーと完了・切替ボタンを更新する係
// 【具体的な処理内容】
//   ・処理中は登録ボタンをロックし、完了後に元画像との切替ボタンを表示します
// ==========================================================================
function setAdminBgRemovalUI({ visible = false, text = '', pct = 0, done = false, showToggle = false }) {
    // HTML要素 #admin-bg-status-box を取得して変数 box に格納します
    const box = document.getElementById('admin-bg-status-box');
    // HTML要素 #admin-bg-status-text を取得して変数 textEl に格納します
    const textEl = document.getElementById('admin-bg-status-text');
    // HTML要素 #admin-bg-status-pct を取得して変数 pctEl に格納します
    const pctEl = document.getElementById('admin-bg-status-pct');
    // HTML要素 #admin-bg-progress-track を取得して変数 trackEl に格納します
    const trackEl = document.getElementById('admin-bg-progress-track');
    // HTML要素 #admin-bg-progress-fill を取得して変数 fillEl に格納します
    const fillEl = document.getElementById('admin-bg-progress-fill');
    // HTML要素 #btn-admin-bg-toggle を取得して変数 toggleBtn に格納します
    const toggleBtn = document.getElementById('btn-admin-bg-toggle');
    // HTML要素 #admin-upload-dropzone を取得して変数 zone に格納します
    const zone = document.getElementById('admin-upload-dropzone');
    // HTML要素 #btn-admin-submit-product を取得して変数 submitBtn に格納します
    const submitBtn = document.getElementById('btn-admin-submit-product');

    // 条件（box）を満たすか判定し、該当する場合の処理を実行します
    if (box) {
        // 対象要素のインラインCSSスタイルを動的に更新します
        box.style.display = visible ? 'flex' : 'none';
        // 条件に応じて要素のCSSクラスをON/OFF切り替えして見た目を更新します
        box.classList.toggle('is-done', !!done);
    }
    // 対象要素の表示テキストを最新の文字列へ安全に書き換えます
    if (textEl) textEl.textContent = text;
    // 条件（pctEl）を満たすか判定し、該当する場合の処理を実行します
    if (pctEl) {
        // 対象要素のインラインCSSスタイルを動的に更新します
        pctEl.style.display = done ? 'none' : 'inline';
        // 対象要素の表示テキストを最新の文字列へ安全に書き換えます
        pctEl.textContent = `${Math.max(0, Math.min(100, Math.round(pct)))}%`;
    }
    // 対象要素のインラインCSSスタイルを動的に更新します
    if (trackEl) trackEl.style.display = done ? 'none' : 'block';
    // 対象要素のインラインCSSスタイルを動的に更新します
    if (fillEl) fillEl.style.width = `${Math.max(0, Math.min(100, Math.round(pct)))}%`;
    // 条件（toggleBtn）を満たすか判定し、該当する場合の処理を実行します
    if (toggleBtn) {
        // 対象要素のインラインCSSスタイルを動的に更新します
        toggleBtn.style.display = showToggle ? 'inline-block' : 'none';
        // 対象要素の表示テキストを最新の文字列へ安全に書き換えます
        toggleBtn.textContent = AdminState.usingTransparentImage ? '元の画像を使う' : '背景透過画像に戻す';
    }
    // 条件に応じて要素のCSSクラスをON/OFF切り替えして見た目を更新します
    if (zone) zone.classList.toggle('is-processing', !!AdminState.isRemovingBg);
    // 条件（submitBtn）を満たすか判定し、該当する場合の処理を実行します
    if (submitBtn) {
        // submitBtn.disabled の値を最新状態へ更新します
        submitBtn.disabled = !!AdminState.isRemovingBg;
        // 対象要素の表示テキストを最新の文字列へ安全に書き換えます
        submitBtn.textContent = AdminState.isRemovingBg ? 'AI背景透過処理中...' : '新商品をストアに追加する';
    }
}

// ==========================================================================
// 【関数】toggleAdminTransparentPreview()
// 【役割】新商品追加プレビューで「背景透過画像」と「元の画像」をワンクリック切替する係
// 【具体的な処理内容】
//   ・透過済みデータと元データを切り替え、リアルタイムプレビューへ即時反映します
// ==========================================================================
function toggleAdminTransparentPreview() {
    // 条件（!AdminState.rawUploadedImageDataUrl || !Admin…）を満たすか判定し、該当する場合の処理を実行します
    if (!AdminState.rawUploadedImageDataUrl || !AdminState.transparentUploadedImageDataUrl) return;
    // AdminState.usingTransparentImage の値を最新状態へ更新します
    AdminState.usingTransparentImage = !AdminState.usingTransparentImage;
    // AdminState.uploadedImageDataUrl の値を最新状態へ更新します
    AdminState.uploadedImageDataUrl = AdminState.usingTransparentImage
        ? AdminState.transparentUploadedImageDataUrl
        : AdminState.rawUploadedImageDataUrl;
    // 処理関数 setAdminBgRemovalUI() を呼び出して画面更新またはデータ処理を実行します
    setAdminBgRemovalUI({
        // 設定・データ項目「visible」の値を定義します
        visible: true,
        // 設定・データ項目「text」の値を定義します
        text: AdminState.usingTransparentImage
            ? '✅ AI背景透過を適用中（透過PNG）'
            : '元の画像を表示中（背景透過オフ）',
        // 設定・データ項目「pct」の値を定義します
        pct: 100,
        // 設定・データ項目「done」の値を定義します
        done: true,
        // 設定・データ項目「showToggle」の値を定義します
        showToggle: true
    });
    // 処理関数 updateAdminProductPreview() を呼び出して画面更新またはデータ処理を実行します
    updateAdminProductPreview();
}

// ==========================================================================
// 【関数】runAdminAiBackgroundRemoval(rawDataUrl, onProgress)
// 【役割】選択された商品画像に対してAI背景透過（失敗時はエッジ透過）を実行する係
// 【具体的な処理内容】
//   ・透過済み判定→@imgly/background-removal実行→余白トリミングの順で透過PNGを返します
// ==========================================================================
async function runAdminAiBackgroundRemoval(rawDataUrl, onProgress) {
    // 1. 解析用に最大1024pxへ縮小してCanvas化
    const img = await loadImageElement(rawDataUrl);
    // 定数 nw を用意し、算出結果や参照値をセットします
    const nw = img.naturalWidth || img.width;
    // 定数 nh を用意し、算出結果や参照値をセットします
    const nh = img.naturalHeight || img.height;
    // 定数 scale を用意し、算出結果や参照値をセットします
    const scale = Math.min(1, 1024 / Math.max(nw, nh));
    // 定数 cw を用意し、算出結果や参照値をセットします
    const cw = Math.max(1, Math.round(nw * scale));
    // 定数 ch を用意し、算出結果や参照値をセットします
    const ch = Math.max(1, Math.round(nh * scale));
    // 定数 workCanvas を用意し、算出結果や参照値をセットします
    const workCanvas = document.createElement('canvas');
    // workCanvas.width の値を最新状態へ更新します
    workCanvas.width = cw;
    // workCanvas.height の値を最新状態へ更新します
    workCanvas.height = ch;
    // 定数 ctx を用意し、算出結果や参照値をセットします
    const ctx = workCanvas.getContext('2d', { willReadFrequently: true });
    // 処理関数 ctx.clearRect() を呼び出して画面更新またはデータ処理を実行します
    ctx.clearRect(0, 0, cw, ch);
    // 処理関数 ctx.drawImage() を呼び出して画面更新またはデータ処理を実行します
    ctx.drawImage(img, 0, 0, cw, ch);

    // すでに背景透過済みのPNGならそのまま余白トリミングのみ実施
    if (isImageAlreadyTransparent(workCanvas)) {
        // 条件（onProgress) onProgress('透過済みPNGの余白を調整中...', 95）を満たすか判定し、該当する場合の処理を実行します
        if (onProgress) onProgress('透過済みPNGの余白を調整中...', 95);
        // 定数 trimmed を用意し、算出結果や参照値をセットします
        const trimmed = await trimTransparentBoundsToPngDataUrl(workCanvas.toDataURL('image/png'), 900);
        // 処理結果（{ dataUrl: trimmed, mode: 'already_transp…）を呼び出し元へ返却します
        return { dataUrl: trimmed, mode: 'already_transparent' };
    }

    // 2. @imgly/background-removal（ブラウザ完結AI）を優先実行
    try {
        // 変数 removeBgFunc を用意し、算出結果や参照値をセットします
        let removeBgFunc = window.imglyRemoveBackground;
        // 条件（!removeBgFunc）を満たすか判定し、該当する場合の処理を実行します
        if (!removeBgFunc) {
            // 条件（onProgress) onProgress('AI背景透過モジュールを読み込み中...'…）を満たすか判定し、該当する場合の処理を実行します
            if (onProgress) onProgress('AI背景透過モジュールを読み込み中...', 10);
            // 定数 mod を用意し、算出結果や参照値をセットします
            const mod = await import('https://cdn.jsdelivr.net/npm/@imgly/background-removal/+esm');
            // removeBgFunc の値を最新状態へ更新します
            removeBgFunc = mod.removeBackground;
            // 関数／変数 imglyRemoveBackground をHTMLのonclickや他ファイルから呼べるようグローバル公開します
            window.imglyRemoveBackground = removeBgFunc;
            // 関数／変数 imglyAiReady をHTMLのonclickや他ファイルから呼べるようグローバル公開します
            window.imglyAiReady = true;
        }
        // 定数 inputBlob を用意し、算出結果や参照値をセットします
        const inputBlob = await canvasToBlob(workCanvas, 'image/png');
        // 定数 outBlob を用意し、算出結果や参照値をセットします
        const outBlob = await removeBgFunc(inputBlob || rawDataUrl, {
            // 設定・データ項目「model」の値を定義します
            model: 'small',
            // 設定・データ項目「progress」の値を定義します
            progress: (key, current, total) => {
                // 条件（total > 0 && onProgress）を満たすか判定し、該当する場合の処理を実行します
                if (total > 0 && onProgress) {
                    // 定数 pct を用意し、算出結果や参照値をセットします
                    const pct = Math.min(95, Math.max(10, Math.round((current / total) * 90)));
                    // 定数 msg を用意し、算出結果や参照値をセットします
                    const msg = (String(key).includes('model') || String(key).includes('onnx'))
                        ? 'AIモデルを読み込み中...'
                        : 'AIで服の背景を自動透過中...';
                    // 処理関数 onProgress() を呼び出して画面更新またはデータ処理を実行します
                    onProgress(msg, pct);
                }
            }
        });
        // 条件（onProgress) onProgress('透過PNGの余白を整えています...', 96）を満たすか判定し、該当する場合の処理を実行します
        if (onProgress) onProgress('透過PNGの余白を整えています...', 96);
        // 定数 outDataUrl を用意し、算出結果や参照値をセットします
        const outDataUrl = await readBlobAsDataUrl(outBlob);
        // 定数 trimmed を用意し、算出結果や参照値をセットします
        const trimmed = await trimTransparentBoundsToPngDataUrl(outDataUrl, 900);
        // 処理結果（{ dataUrl: trimmed, mode: 'ai' };）を呼び出し元へ返却します
        return { dataUrl: trimmed, mode: 'ai' };
    // tryブロック内で発生したエラーを受け止めて安全にフォールバック処理を行います
    } catch (aiErr) {
        // 開発者ツールのコンソールへ診断ログを出力します
        console.warn('管理者AI背景透過フォールバック発動:', aiErr);
        // 条件（onProgress) onProgress('高速背景透過（エッジ解析）を実行中...'…）を満たすか判定し、該当する場合の処理を実行します
        if (onProgress) onProgress('高速背景透過（エッジ解析）を実行中...', 85);
        // 定数 fallbackUrl を用意し、算出結果や参照値をセットします
        const fallbackUrl = removeBackgroundEdgeFloodFill(workCanvas);
        // 定数 trimmed を用意し、算出結果や参照値をセットします
        const trimmed = await trimTransparentBoundsToPngDataUrl(fallbackUrl, 900);
        // 処理結果（{ dataUrl: trimmed, mode: 'fallback' };）を呼び出し元へ返却します
        return { dataUrl: trimmed, mode: 'fallback' };
    }
}

// ==========================================================================
// 【関数】handleAdminProductImageSelect(e)
// 【役割】ファイル選択またはドロップ時に商品名自動入力とAI背景透過を開始する係
// 【具体的な処理内容】
//   ・選択画像をプレビュー表示しつつ非同期でAI背景透過し、完了後に透過PNGへ差し替えます
// ==========================================================================
async function handleAdminProductImageSelect(e) {
    // 定数 file を用意し、算出結果や参照値をセットします
    const file = e && e.target && e.target.files ? e.target.files[0] : null;
    // 条件（!file）を満たすか判定し、該当する場合の処理を実行します
    if (!file) return;
    // 定数 jobId を用意し、算出結果や参照値をセットします
    const jobId = ++AdminState.bgRemovalJobId;
    // 通信失敗や想定外エラーで画面が止まらないよう例外監視ブロックを開始します
    try {
        // 定数 rawDataUrl を用意し、算出結果や参照値をセットします
        const rawDataUrl = await compressImageFileToDataUrl(file, 1024);
        // 条件（jobId !== AdminState.bgRemovalJobId）を満たすか判定し、該当する場合の処理を実行します
        if (jobId !== AdminState.bgRemovalJobId) return;

        // AdminState.rawUploadedImageDataUrl の値を最新状態へ更新します
        AdminState.rawUploadedImageDataUrl = rawDataUrl;
        // AdminState.transparentUploadedImageDa… の値を最新状態へ更新します
        AdminState.transparentUploadedImageDataUrl = '';
        // AdminState.uploadedImageDataUrl の値を最新状態へ更新します
        AdminState.uploadedImageDataUrl = rawDataUrl;
        // AdminState.usingTransparentImage の値を最新状態へ更新します
        AdminState.usingTransparentImage = true;
        // AdminState.isRemovingBg の値を最新状態へ更新します
        AdminState.isRemovingBg = true;

        // HTML要素 #admin-upload-filename を取得して変数 nameLabel に格納します
        const nameLabel = document.getElementById('admin-upload-filename');
        // 対象要素の表示テキストを最新の文字列へ安全に書き換えます
        if (nameLabel) nameLabel.textContent = `選択済み: ${file.name}`;
        // 商品名が未入力ならファイル名（拡張子なし）を自動セット
        const nameInput = document.getElementById('admin-prod-name');
        // 条件（nameInput && !nameInput.value.trim()）を満たすか判定し、該当する場合の処理を実行します
        if (nameInput && !nameInput.value.trim()) {
            // nameInput.value の値を最新状態へ更新します
            nameInput.value = file.name.replace(/\.[^/.]+$/, '').trim();
        }
        // 処理関数 updateAdminProductPreview() を呼び出して画面更新またはデータ処理を実行します
        updateAdminProductPreview();
        // 処理関数 setAdminBgRemovalUI() を呼び出して画面更新またはデータ処理を実行します
        setAdminBgRemovalUI({
            // 設定・データ項目「visible」の値を定義します
            visible: true,
            // 設定・データ項目「text」の値を定義します
            text: '✨ AIで商品画像の背景を自動透過しています...',
            // 設定・データ項目「pct」の値を定義します
            pct: 8,
            // 設定・データ項目「done」の値を定義します
            done: false,
            // 設定・データ項目「showToggle」の値を定義します
            showToggle: false
        });

        // 定数 result を用意し、算出結果や参照値をセットします
        const result = await runAdminAiBackgroundRemoval(rawDataUrl, (msg, pct) => {
            // 条件（jobId !== AdminState.bgRemovalJobId）を満たすか判定し、該当する場合の処理を実行します
            if (jobId !== AdminState.bgRemovalJobId) return;
            // 処理関数 setAdminBgRemovalUI() を呼び出して画面更新またはデータ処理を実行します
            setAdminBgRemovalUI({
                // 設定・データ項目「visible」の値を定義します
                visible: true,
                // 設定・データ項目「text」の値を定義します
                text: `✨ ${msg}`,
                pct,
                // 設定・データ項目「done」の値を定義します
                done: false,
                // 設定・データ項目「showToggle」の値を定義します
                showToggle: false
            });
        });

        // 条件（jobId !== AdminState.bgRemovalJobId）を満たすか判定し、該当する場合の処理を実行します
        if (jobId !== AdminState.bgRemovalJobId) return;
        // AdminState.isRemovingBg の値を最新状態へ更新します
        AdminState.isRemovingBg = false;
        // AdminState.transparentUploadedImageDa… の値を最新状態へ更新します
        AdminState.transparentUploadedImageDataUrl = result.dataUrl;
        // AdminState.uploadedImageDataUrl の値を最新状態へ更新します
        AdminState.uploadedImageDataUrl = result.dataUrl;
        // AdminState.usingTransparentImage の値を最新状態へ更新します
        AdminState.usingTransparentImage = true;

        // 定数 doneMsg を用意し、算出結果や参照値をセットします
        const doneMsg = result.mode === 'already_transparent'
            ? '✅ 透過済みPNGを検出しました（余白を自動調整）'
            : (result.mode === 'ai'
                ? '✅ AI背景透過が完了しました（透過PNG）'
                : '✅ 背景透過が完了しました（エッジ自動透過PNG）');

        // 処理関数 setAdminBgRemovalUI() を呼び出して画面更新またはデータ処理を実行します
        setAdminBgRemovalUI({
            // 設定・データ項目「visible」の値を定義します
            visible: true,
            // 設定・データ項目「text」の値を定義します
            text: doneMsg,
            // 設定・データ項目「pct」の値を定義します
            pct: 100,
            // 設定・データ項目「done」の値を定義します
            done: true,
            // 設定・データ項目「showToggle」の値を定義します
            showToggle: result.mode !== 'already_transparent'
        });
        // 処理関数 updateAdminProductPreview() を呼び出して画面更新またはデータ処理を実行します
        updateAdminProductPreview();
    // tryブロック内で発生したエラーを受け止めて安全にフォールバック処理を行います
    } catch (err) {
        // 条件（jobId !== AdminState.bgRemovalJobId）を満たすか判定し、該当する場合の処理を実行します
        if (jobId !== AdminState.bgRemovalJobId) return;
        // AdminState.isRemovingBg の値を最新状態へ更新します
        AdminState.isRemovingBg = false;
        // 処理関数 setAdminBgRemovalUI() を呼び出して画面更新またはデータ処理を実行します
        setAdminBgRemovalUI({ visible: false });
        // 画面右下に操作結果や注意メッセージのトースト通知を表示します
        showAdminToast(`⚠️ ${err.message || '画像の処理に失敗しました'}`);
    }
}

// ==========================================================================
// 【関数】getSelectedAdminProductImage()
// 【役割】現在フォームで選択確定している商品画像DataURLを返す係
// 【具体的な処理内容】
//   ・AdminState.uploadedImageDataUrl の値を取得して返します
// ==========================================================================
function getSelectedAdminProductImage() {
    // 処理結果（AdminState.uploadedImageDataUrl || '';）を呼び出し元へ返却します
    return AdminState.uploadedImageDataUrl || '';
}

function updateAdminProductPreview() {
    // 定数 name を用意し、算出結果や参照値をセットします
    const name = ((document.getElementById('admin-prod-name') || {}).value || '').trim() || '新商品名を入力してください';
    // 定数 nameEn を用意し、算出結果や参照値をセットします
    const nameEn = ((document.getElementById('admin-prod-name-en') || {}).value || '').trim() || 'New Collection Item';
    // 定数 gender を用意し、算出結果や参照値をセットします
    const gender = (document.getElementById('admin-prod-gender') || {}).value || 'MEN';
    // 定数 cat を用意し、算出結果や参照値をセットします
    const cat = (document.getElementById('admin-prod-category') || {}).value || 'TOPS';
    // 定数 price を用意し、算出結果や参照値をセットします
    const price = Number((document.getElementById('admin-prod-price') || {}).value || 0);
    // 定数 isNew を用意し、算出結果や参照値をセットします
    const isNew = !!(document.getElementById('admin-prod-is-new') || {}).checked;
    // 定数 isFeatured を用意し、算出結果や参照値をセットします
    const isFeatured = !!(document.getElementById('admin-prod-is-featured') || {}).checked;
    // 定数 imgSrc を用意し、算出結果や参照値をセットします
    const imgSrc = getSelectedAdminProductImage() || 'assets/images/men/オーバードレープダブルトレンチコート.png';

    // HTML要素 #preview-prod-img を取得して変数 imgEl に格納します
    const imgEl = document.getElementById('preview-prod-img');
    // HTML要素 #preview-prod-cat を取得して変数 catEl に格納します
    const catEl = document.getElementById('preview-prod-cat');
    // HTML要素 #preview-prod-name を取得して変数 nameEl に格納します
    const nameEl = document.getElementById('preview-prod-name');
    // HTML要素 #preview-prod-name-en を取得して変数 nameEnEl に格納します
    const nameEnEl = document.getElementById('preview-prod-name-en');
    // HTML要素 #preview-prod-price を取得して変数 priceEl に格納します
    const priceEl = document.getElementById('preview-prod-price');
    // HTML要素 #preview-badge-new を取得して変数 badgeNew に格納します
    const badgeNew = document.getElementById('preview-badge-new');
    // HTML要素 #preview-badge-featured を取得して変数 badgeFeat に格納します
    const badgeFeat = document.getElementById('preview-badge-featured');

    // 条件（imgEl）を満たすか判定し、該当する場合の処理を実行します
    if (imgEl) imgEl.src = imgSrc;
    // 対象要素の表示テキストを最新の文字列へ安全に書き換えます
    if (catEl) catEl.textContent = `${gender} / ${cat}`;
    // 対象要素の表示テキストを最新の文字列へ安全に書き換えます
    if (nameEl) nameEl.textContent = name;
    // 対象要素の表示テキストを最新の文字列へ安全に書き換えます
    if (nameEnEl) nameEnEl.textContent = nameEn;
    // 組み立てたHTML文字列を対象要素の中身へ差し込んで画面表示を更新します
    if (priceEl) priceEl.innerHTML = `¥${Math.max(0, price).toLocaleString()} <span class="price-tax">税込</span>`;
    // 対象要素のインラインCSSスタイルを動的に更新します
    if (badgeNew) badgeNew.style.display = isNew ? 'inline-block' : 'none';
    // 条件（badgeFeat）を満たすか判定し、該当する場合の処理を実行します
    if (badgeFeat) {
        // 対象要素のインラインCSSスタイルを動的に更新します
        badgeFeat.style.display = isFeatured ? 'inline-block' : 'none';
        // 対象要素のインラインCSSスタイルを動的に更新します
        badgeFeat.style.top = isNew ? '38px' : '12px';
    }
}

// ==========================================================================
// 【関数】resetAdminProductForm()
// 【役割】新商品追加フォームと画像アップロード・背景透過状態をすべて初期化する係
// 【具体的な処理内容】
//   ・入力欄・ファイル選択・進捗表示・プレビューを初期状態へ戻します
// ==========================================================================
function resetAdminProductForm() {
    // HTML要素 #admin-add-product-form を取得して変数 form に格納します
    const form = document.getElementById('admin-add-product-form');
    // 条件（form) form.reset(）を満たすか判定し、該当する場合の処理を実行します
    if (form) form.reset();
    // 後続処理に必要なデータ整形・状態更新を実行します
    AdminState.bgRemovalJobId++;
    // AdminState.isRemovingBg の値を最新状態へ更新します
    AdminState.isRemovingBg = false;
    // AdminState.uploadedImageDataUrl の値を最新状態へ更新します
    AdminState.uploadedImageDataUrl = '';
    // AdminState.rawUploadedImageDataUrl の値を最新状態へ更新します
    AdminState.rawUploadedImageDataUrl = '';
    // AdminState.transparentUploadedImageDa… の値を最新状態へ更新します
    AdminState.transparentUploadedImageDataUrl = '';
    // AdminState.usingTransparentImage の値を最新状態へ更新します
    AdminState.usingTransparentImage = true;
    // HTML要素 #admin-prod-file を取得して変数 fileInput に格納します
    const fileInput = document.getElementById('admin-prod-file');
    // 条件（fileInput）を満たすか判定し、該当する場合の処理を実行します
    if (fileInput) fileInput.value = '';
    // HTML要素 #admin-upload-filename を取得して変数 nameLabel に格納します
    const nameLabel = document.getElementById('admin-upload-filename');
    // 対象要素の表示テキストを最新の文字列へ安全に書き換えます
    if (nameLabel) nameLabel.textContent = 'クリックまたはドラッグで商品画像を選択（PNG / JPG）';
    // 処理関数 setAdminBgRemovalUI() を呼び出して画面更新またはデータ処理を実行します
    setAdminBgRemovalUI({ visible: false });
    // 処理関数 updateAdminProductPreview() を呼び出して画面更新またはデータ処理を実行します
    updateAdminProductPreview();
}

// ==========================================================================
// 【関数】handleAdminAddProduct(e)
// 【役割】新商品追加フォーム送信時にMySQL（またはlocalStorage）へ新商品を登録する係
// 【具体的な処理内容】
//   ・入力検証後に POST /api/admin/products を呼び出し、一覧・おすすめ候補・KPIを更新します
// ==========================================================================
async function handleAdminAddProduct(e) {
    // 条件（e) e.preventDefault(）を満たすか判定し、該当する場合の処理を実行します
    if (e) e.preventDefault();
    // 条件（AdminState.isRemovingBg）を満たすか判定し、該当する場合の処理を実行します
    if (AdminState.isRemovingBg) {
        // 画面右下に操作結果や注意メッセージのトースト通知を表示します
        showAdminToast('⏳ AI背景透過の処理完了まで少々お待ちください');
        // これ以降の処理を行わず、ここで関数を終了します
        return;
    }
    // 定数 name を用意し、算出結果や参照値をセットします
    const name = ((document.getElementById('admin-prod-name') || {}).value || '').trim();
    // 定数 nameEn を用意し、算出結果や参照値をセットします
    const nameEn = ((document.getElementById('admin-prod-name-en') || {}).value || '').trim();
    // 定数 gender を用意し、算出結果や参照値をセットします
    const gender = (document.getElementById('admin-prod-gender') || {}).value || 'MEN';
    // 定数 category を用意し、算出結果や参照値をセットします
    const category = (document.getElementById('admin-prod-category') || {}).value || 'TOPS';
    // 定数 price を用意し、算出結果や参照値をセットします
    const price = Math.max(0, Math.round(Number((document.getElementById('admin-prod-price') || {}).value || 0)));
    // 定数 material を用意し、算出結果や参照値をセットします
    const material = ((document.getElementById('admin-prod-material') || {}).value || '').trim();
    // 定数 sku を用意し、算出結果や参照値をセットします
    const sku = ((document.getElementById('admin-prod-sku') || {}).value || '').trim();
    // 定数 description を用意し、算出結果や参照値をセットします
    const description = ((document.getElementById('admin-prod-desc') || {}).value || '').trim();
    // 定数 specsRaw を用意し、算出結果や参照値をセットします
    const specsRaw = ((document.getElementById('admin-prod-specs') || {}).value || '').trim();
    // 定数 specs を用意し、算出結果や参照値をセットします
    const specs = specsRaw
        ? specsRaw.split(/\r?\n/).map(s => s.replace(/^[・\-*\s]+/, '').trim()).filter(Boolean)
        : [];
    // 定数 isNew を用意し、算出結果や参照値をセットします
    const isNew = !!(document.getElementById('admin-prod-is-new') || {}).checked;
    // 定数 isFeatured を用意し、算出結果や参照値をセットします
    const isFeatured = !!(document.getElementById('admin-prod-is-featured') || {}).checked;
    // 定数 image を用意し、算出結果や参照値をセットします
    const image = getSelectedAdminProductImage();

    // 条件（!name）を満たすか判定し、該当する場合の処理を実行します
    if (!name) {
        // 画面右下に操作結果や注意メッセージのトースト通知を表示します
        showAdminToast('⚠️ 商品名を入力してください');
        // これ以降の処理を行わず、ここで関数を終了します
        return;
    }
    // 条件（!image）を満たすか判定し、該当する場合の処理を実行します
    if (!image) {
        // 画面右下に操作結果や注意メッセージのトースト通知を表示します
        showAdminToast('⚠️ 商品画像を選択してください');
        // これ以降の処理を行わず、ここで関数を終了します
        return;
    }

    // HTML要素 #btn-admin-submit-product を取得して変数 submitBtn に格納します
    const submitBtn = document.getElementById('btn-admin-submit-product');
    // 条件（submitBtn）を満たすか判定し、該当する場合の処理を実行します
    if (submitBtn) {
        // submitBtn.disabled の値を最新状態へ更新します
        submitBtn.disabled = true;
        // 対象要素の表示テキストを最新の文字列へ安全に書き換えます
        submitBtn.textContent = '登録中...';
    }

    // 定数 payload を用意し、算出結果や参照値をセットします
    const payload = {
        name,
        // 設定・データ項目「nameEn」の値を定義します
        nameEn: nameEn || name,
        gender,
        category,
        price,
        image,
        isNew,
        isFeatured,
        // 設定・データ項目「description」の値を定義します
        description: description || `${name}。洗練されたシルエットと着心地を兼ね備えた新作アイテムです。`,
        // 設定・データ項目「material」の値を定義します
        material: material || '綿 100%',
        sku,
        specs
    };

    // 通信失敗や想定外エラーで画面が止まらないよう例外監視ブロックを開始します
    try {
        // 変数 created を用意し、算出結果や参照値をセットします
        let created = null;
        // 条件（AdminState.backendOnline）を満たすか判定し、該当する場合の処理を実行します
        if (AdminState.backendOnline) {
            // 定数 apiBase を用意し、算出結果や参照値をセットします
            const apiBase = getAdminApiBaseUrl();
            // バックエンドAPIサーバーへ非同期HTTPリクエストを送信して最新データをやり取りします
            const res = await fetch(`${apiBase}/api/admin/products`, {
                // 設定・データ項目「method」の値を定義します
                method: 'POST',
                // 設定・データ項目「headers」の値を定義します
                headers: { 'Content-Type': 'application/json' },
                // 設定・データ項目「credentials」の値を定義します
                credentials: 'include',
                // 設定・データ項目「body」の値を定義します
                body: JSON.stringify(payload)
            });
            // 定数 data を用意し、算出結果や参照値をセットします
            const data = await res.json().catch(() => ({}));
            // 条件（!res.ok || data.status !== 'success'）を満たすか判定し、該当する場合の処理を実行します
            if (!res.ok || data.status !== 'success') {
                // 処理続行できないエラーを発生させ、呼び出し元のcatchブロックへ通知します
                throw new Error(data.message || 'API保存エラー');
            }
            // created の値を最新状態へ更新します
            created = data.product ? {
                ...data.product,
                // 設定・データ項目「image」の値を定義します
                image: resolveAdminMediaUrl(data.product.image)
            // 後続処理に必要なデータ整形・状態更新を実行します
            } : null;
        // 上記のいずれの条件にも当てはまらなかった場合の分岐処理を実行します
        } else {
            // 定数 maxId を用意し、算出結果や参照値をセットします
            const maxId = getAllAdminProducts().reduce((mx, p) => Math.max(mx, Number(p.id) || 0), 100);
            // 定数 nextId を用意し、算出結果や参照値をセットします
            const nextId = maxId + 1;
            // created の値を最新状態へ更新します
            created = {
                ...payload,
                // 設定・データ項目「id」の値を定義します
                id: nextId,
                // 設定・データ項目「sku」の値を定義します
                sku: payload.sku || `MNK-2026-C${nextId}`,
                // 設定・データ項目「isCustom」の値を定義します
                isCustom: true,
                // 設定・データ項目「createdAt」の値を定義します
                createdAt: new Date().toLocaleString('ja-JP')
            };
        }

        // 処理関数 AdminState.customProducts.unshift() を呼び出して画面更新またはデータ処理を実行します
        AdminState.customProducts.unshift(created);
        // 条件（created.isFeatured）を満たすか判定し、該当する場合の処理を実行します
        if (created.isFeatured) {
            // 配列から条件に一致する要素だけを抽出して絞り込みます
            AdminState.featuredIds = [Number(created.id), ...AdminState.featuredIds.filter(id => id !== Number(created.id))].slice(0, 4);
            // ブラウザの保存領域（localStorage）へ最新データを書き込みます
            adminLsSet(ADMIN_LS_KEYS.FEATURED_IDS, AdminState.featuredIds);
        }
        // ブラウザの保存領域（localStorage）へ最新データを書き込みます
        adminLsSet(ADMIN_LS_KEYS.CUSTOM_PRODUCTS, AdminState.customProducts);

        // 処理関数 resetAdminProductForm() を呼び出して画面更新またはデータ処理を実行します
        resetAdminProductForm();
        // 処理関数 renderAdminKpis() を呼び出して画面更新またはデータ処理を実行します
        renderAdminKpis();
        // 処理関数 renderAdminCustomProducts() を呼び出して画面更新またはデータ処理を実行します
        renderAdminCustomProducts();
        // 処理関数 renderAdminFeaturedSlots() を呼び出して画面更新またはデータ処理を実行します
        renderAdminFeaturedSlots();
        // 処理関数 renderAdminFeaturedCatalog() を呼び出して画面更新またはデータ処理を実行します
        renderAdminFeaturedCatalog();
        // 画面右下に操作結果や注意メッセージのトースト通知を表示します
        showAdminToast(`✨ 新商品「${created.name}」をストアに追加しました`);
    // tryブロック内で発生したエラーを受け止めて安全にフォールバック処理を行います
    } catch (err) {
        // 画面右下に操作結果や注意メッセージのトースト通知を表示します
        showAdminToast(`⚠️ 登録に失敗しました: ${err.message || '通信エラー'}`);
    // 成功・失敗にかかわらず最後に必ず実行する後処理（ボタン復帰等）を行います
    } finally {
        // 条件（submitBtn）を満たすか判定し、該当する場合の処理を実行します
        if (submitBtn) {
            // submitBtn.disabled の値を最新状態へ更新します
            submitBtn.disabled = false;
            // 対象要素の表示テキストを最新の文字列へ安全に書き換えます
            submitBtn.textContent = '新商品をストアに追加する';
        }
    }
}

// ==========================================================================
// 【関数】deleteAdminCustomProduct(productId)
// 【役割】管理者が追加したカスタム商品をストアとMySQLから削除する係
// 【具体的な処理内容】
//   ・確認後に DELETE /api/admin/products/<id> を実行し、DB画像とおすすめ枠からも除外します
// ==========================================================================
async function deleteAdminCustomProduct(productId) {
    // 定数 target を用意し、算出結果や参照値をセットします
    const target = AdminState.customProducts.find(p => Number(p.id) === Number(productId));
    // 条件（!target）を満たすか判定し、該当する場合の処理を実行します
    if (!target) return;
    // 条件（!confirm(`追加商品「${target.name}」をストアから削除しますか？`)）を満たすか判定し、該当する場合の処理を実行します
    if (!confirm(`追加商品「${target.name}」をストアから削除しますか？`)) return;

    // 通信失敗や想定外エラーで画面が止まらないよう例外監視ブロックを開始します
    try {
        // 条件（AdminState.backendOnline）を満たすか判定し、該当する場合の処理を実行します
        if (AdminState.backendOnline) {
            // 定数 apiBase を用意し、算出結果や参照値をセットします
            const apiBase = getAdminApiBaseUrl();
            // バックエンドAPIサーバーへ非同期HTTPリクエストを送信して最新データをやり取りします
            const res = await fetch(`${apiBase}/api/admin/products/${productId}`, {
                // 設定・データ項目「method」の値を定義します
                method: 'DELETE',
                // 設定・データ項目「credentials」の値を定義します
                credentials: 'include'
            });
            // 条件（!res.ok) throw new Error('削除に失敗しました'）を満たすか判定し、該当する場合の処理を実行します
            if (!res.ok) throw new Error('削除に失敗しました');
        }
        // 配列から条件に一致する要素だけを抽出して絞り込みます
        AdminState.customProducts = AdminState.customProducts.filter(p => Number(p.id) !== Number(productId));
        // 配列から条件に一致する要素だけを抽出して絞り込みます
        AdminState.featuredIds = AdminState.featuredIds.filter(id => Number(id) !== Number(productId));
        // ブラウザの保存領域（localStorage）へ最新データを書き込みます
        adminLsSet(ADMIN_LS_KEYS.CUSTOM_PRODUCTS, AdminState.customProducts);
        // ブラウザの保存領域（localStorage）へ最新データを書き込みます
        adminLsSet(ADMIN_LS_KEYS.FEATURED_IDS, AdminState.featuredIds);

        // 処理関数 renderAdminKpis() を呼び出して画面更新またはデータ処理を実行します
        renderAdminKpis();
        // 処理関数 renderAdminCustomProducts() を呼び出して画面更新またはデータ処理を実行します
        renderAdminCustomProducts();
        // 処理関数 renderAdminFeaturedSlots() を呼び出して画面更新またはデータ処理を実行します
        renderAdminFeaturedSlots();
        // 処理関数 renderAdminFeaturedCatalog() を呼び出して画面更新またはデータ処理を実行します
        renderAdminFeaturedCatalog();
        // 画面右下に操作結果や注意メッセージのトースト通知を表示します
        showAdminToast(`「${target.name}」を削除しました`);
    // tryブロック内で発生したエラーを受け止めて安全にフォールバック処理を行います
    } catch (err) {
        // 画面右下に操作結果や注意メッセージのトースト通知を表示します
        showAdminToast(`⚠️ ${err.message || '削除に失敗しました'}`);
    }
}

// ==========================================================================
// 【関数】renderAdminCustomProducts()
// 【役割】追加済みカスタム商品一覧グリッドを管理者画面へ描画する係
// 【具体的な処理内容】
//   ・追加済み商品カードと削除ボタンを並べ、0件時は案内メッセージを表示します
// ==========================================================================
function renderAdminCustomProducts() {
    // HTML要素 #admin-custom-products-grid を取得して変数 grid に格納します
    const grid = document.getElementById('admin-custom-products-grid');
    // 条件（!grid）を満たすか判定し、該当する場合の処理を実行します
    if (!grid) return;

    // 条件（!AdminState.customProducts || AdminState.cust…）を満たすか判定し、該当する場合の処理を実行します
    if (!AdminState.customProducts || AdminState.customProducts.length === 0) {
        // 組み立てたHTML文字列を対象要素の中身へ差し込んで画面表示を更新します
        grid.innerHTML = `<div class="admin-empty-box">まだ管理画面から追加された新商品はありません。上のフォームから新商品を登録するとここに表示されます。</div>`;
        // これ以降の処理を行わず、ここで関数を終了します
        return;
    }

    // 組み立てたHTML文字列を対象要素の中身へ差し込んで画面表示を更新します
    grid.innerHTML = AdminState.customProducts.map(p => `
        <div class="admin-custom-card">
            <div class="admin-custom-card-img-wrap">
                <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" class="admin-custom-card-img">
                ${p.isNew ? '<span class="product-badge badge-new">NEW</span>' : ''}
            </div>
            <div class="admin-custom-card-body">
                <span class="admin-custom-card-meta">${escapeHtml(p.gender)} / ${escapeHtml(p.category)} ・ ${escapeHtml(p.sku || '')}</span>
                <div class="admin-custom-card-name">${escapeHtml(p.name)}</div>
                <div class="admin-custom-card-price">¥${Number(p.price || 0).toLocaleString()}</div>
                <div class="admin-custom-card-foot">
                    <span class="admin-custom-card-meta">ID: ${p.id}</span>
                    <button type="button" class="admin-btn-danger-xs" onclick="deleteAdminCustomProduct(${p.id})">削除</button>
                </div>
            </div>
        </div>
    `).join('');
}

// ==========================================================================
//  TAB 2: おすすめ商品の変更
// ==========================================================================
// ==========================================================================
// 【関数】setFeaturedCatalogFilter(filterKey)
// 【役割】おすすめ商品選択カタログの絞り込みボタン（ALL/MEN/WOMEN/カテゴリ）を切り替える係
// 【具体的な処理内容】
//   ・フィルタ状態を更新し、ボタンハイライトとカタログ一覧を再描画します
// ==========================================================================
function setFeaturedCatalogFilter(filterKey) {
    // AdminState.featuredFilter の値を最新状態へ更新します
    AdminState.featuredFilter = filterKey;
    // 配列内の全要素に対して1件ずつ順番に処理を実行します
    document.querySelectorAll('#admin-featured-filter-pills .filter-pill').forEach(btn => {
        // 条件に応じて要素のCSSクラスをON/OFF切り替えして見た目を更新します
        btn.classList.toggle('active', btn.getAttribute('data-feat-filter') === filterKey);
    });
    // 処理関数 renderAdminFeaturedCatalog() を呼び出して画面更新またはデータ処理を実行します
    renderAdminFeaturedCatalog();
}

// ==========================================================================
// 【関数】toggleFeaturedProductSelection(productId)
// 【役割】おすすめ商品選択カードを押したときに最大4枠の選択ON/OFFを切り替える係
// 【具体的な処理内容】
//   ・選択済みなら解除、未選択で4枠未満なら追加して上部4枠スロットへ反映します
// ==========================================================================
function toggleFeaturedProductSelection(productId) {
    // 定数 pid を用意し、算出結果や参照値をセットします
    const pid = Number(productId);
    // 定数 idx を用意し、算出結果や参照値をセットします
    const idx = AdminState.featuredIds.indexOf(pid);
    // 条件（idx >= 0）を満たすか判定し、該当する場合の処理を実行します
    if (idx >= 0) {
        // 処理関数 AdminState.featuredIds.splice() を呼び出して画面更新またはデータ処理を実行します
        AdminState.featuredIds.splice(idx, 1);
    // 上記のいずれの条件にも当てはまらなかった場合の分岐処理を実行します
    } else {
        // 条件（AdminState.featuredIds.length >= 4）を満たすか判定し、該当する場合の処理を実行します
        if (AdminState.featuredIds.length >= 4) {
            // 画面右下に操作結果や注意メッセージのトースト通知を表示します
            showAdminToast('おすすめ商品は最大4着まで選択できます（入れ替えるには先に1つ外してください）');
            // これ以降の処理を行わず、ここで関数を終了します
            return;
        }
        // 処理関数 AdminState.featuredIds.push() を呼び出して画面更新またはデータ処理を実行します
        AdminState.featuredIds.push(pid);
    }
    // 処理関数 renderAdminKpis() を呼び出して画面更新またはデータ処理を実行します
    renderAdminKpis();
    // 処理関数 renderAdminFeaturedSlots() を呼び出して画面更新またはデータ処理を実行します
    renderAdminFeaturedSlots();
    // 処理関数 renderAdminFeaturedCatalog() を呼び出して画面更新またはデータ処理を実行します
    renderAdminFeaturedCatalog();
}

// ==========================================================================
// 【関数】moveFeaturedProductOrder(index, delta)
// 【役割】上部4枠おすすめスロットの表示順を左右ボタンで入れ替える係
// 【具体的な処理内容】
//   ・配列インデックスを入れ替えてスロットとカタログの番号バッジを更新します
// ==========================================================================
function moveFeaturedProductOrder(index, delta) {
    // 定数 nextIdx を用意し、算出結果や参照値をセットします
    const nextIdx = index + delta;
    // 条件（nextIdx < 0 || nextIdx >= AdminState.featured…）を満たすか判定し、該当する場合の処理を実行します
    if (nextIdx < 0 || nextIdx >= AdminState.featuredIds.length) return;
    // 定数 arr を用意し、算出結果や参照値をセットします
    const arr = [...AdminState.featuredIds];
    // 定数 tmp を用意し、算出結果や参照値をセットします
    const tmp = arr[index];
    // arr[index] の値を最新状態へ更新します
    arr[index] = arr[nextIdx];
    // arr[nextIdx] の値を最新状態へ更新します
    arr[nextIdx] = tmp;
    // AdminState.featuredIds の値を最新状態へ更新します
    AdminState.featuredIds = arr;
    // 処理関数 renderAdminFeaturedSlots() を呼び出して画面更新またはデータ処理を実行します
    renderAdminFeaturedSlots();
    // 処理関数 renderAdminFeaturedCatalog() を呼び出して画面更新またはデータ処理を実行します
    renderAdminFeaturedCatalog();
}

// ==========================================================================
// 【関数】resetFeaturedToDefault()
// 【役割】おすすめ商品4枠の選択状態を初期のデフォルト4着へ戻す係
// 【具体的な処理内容】
//   ・DEFAULT_FEATURED_IDS を復元し、保存前のプレビュー状態へ切り替えます
// ==========================================================================
function resetFeaturedToDefault() {
    // AdminState.featuredIds の値を最新状態へ更新します
    AdminState.featuredIds = [...DEFAULT_FEATURED_IDS];
    // 処理関数 renderAdminKpis() を呼び出して画面更新またはデータ処理を実行します
    renderAdminKpis();
    // 処理関数 renderAdminFeaturedSlots() を呼び出して画面更新またはデータ処理を実行します
    renderAdminFeaturedSlots();
    // 処理関数 renderAdminFeaturedCatalog() を呼び出して画面更新またはデータ処理を実行します
    renderAdminFeaturedCatalog();
    // 画面右下に操作結果や注意メッセージのトースト通知を表示します
    showAdminToast('おすすめ選択を初期の4着に戻しました（「変更をストアに保存」で確定します）');
}

// ==========================================================================
// 【関数】saveAdminFeaturedProducts()
// 【役割】選択中のおすすめ4商品をMySQL（およびlocalStorage）へ保存確定する係
// 【具体的な処理内容】
//   ・PUT /api/admin/featured へID配列を送信し、顧客サイトHOMEへ反映させます
// ==========================================================================
async function saveAdminFeaturedProducts() {
    // 条件（AdminState.featuredIds.length === 0）を満たすか判定し、該当する場合の処理を実行します
    if (AdminState.featuredIds.length === 0) {
        // 画面右下に操作結果や注意メッセージのトースト通知を表示します
        showAdminToast('⚠️ おすすめ商品を1着以上選択してください');
        // これ以降の処理を行わず、ここで関数を終了します
        return;
    }

    // HTML要素 #btn-save-featured を取得して変数 btn に格納します
    const btn = document.getElementById('btn-save-featured');
    // 条件（btn）を満たすか判定し、該当する場合の処理を実行します
    if (btn) {
        // btn.disabled の値を最新状態へ更新します
        btn.disabled = true;
        // 対象要素の表示テキストを最新の文字列へ安全に書き換えます
        btn.textContent = '保存中...';
    }

    // 通信失敗や想定外エラーで画面が止まらないよう例外監視ブロックを開始します
    try {
        // 条件（AdminState.backendOnline）を満たすか判定し、該当する場合の処理を実行します
        if (AdminState.backendOnline) {
            // 定数 apiBase を用意し、算出結果や参照値をセットします
            const apiBase = getAdminApiBaseUrl();
            // バックエンドAPIサーバーへ非同期HTTPリクエストを送信して最新データをやり取りします
            const res = await fetch(`${apiBase}/api/admin/featured`, {
                // 設定・データ項目「method」の値を定義します
                method: 'PUT',
                // 設定・データ項目「headers」の値を定義します
                headers: { 'Content-Type': 'application/json' },
                // 設定・データ項目「credentials」の値を定義します
                credentials: 'include',
                // 設定・データ項目「body」の値を定義します
                body: JSON.stringify({ featured_ids: AdminState.featuredIds })
            });
            // 定数 data を用意し、算出結果や参照値をセットします
            const data = await res.json().catch(() => ({}));
            // 条件（!res.ok || data.status !== 'success'）を満たすか判定し、該当する場合の処理を実行します
            if (!res.ok || data.status !== 'success') {
                // 処理続行できないエラーを発生させ、呼び出し元のcatchブロックへ通知します
                throw new Error(data.message || '保存エラー');
            }
        }
        // ブラウザの保存領域（localStorage）へ最新データを書き込みます
        adminLsSet(ADMIN_LS_KEYS.FEATURED_IDS, AdminState.featuredIds);
        // 画面右下に操作結果や注意メッセージのトースト通知を表示します
        showAdminToast('✨ HOMEのおすすめ商品を更新しました！顧客サイトへ反映されます');
    // tryブロック内で発生したエラーを受け止めて安全にフォールバック処理を行います
    } catch (err) {
        // 画面右下に操作結果や注意メッセージのトースト通知を表示します
        showAdminToast(`⚠️ 保存に失敗しました: ${err.message || '通信エラー'}`);
    // 成功・失敗にかかわらず最後に必ず実行する後処理（ボタン復帰等）を行います
    } finally {
        // 条件（btn）を満たすか判定し、該当する場合の処理を実行します
        if (btn) {
            // btn.disabled の値を最新状態へ更新します
            btn.disabled = false;
            // 対象要素の表示テキストを最新の文字列へ安全に書き換えます
            btn.textContent = '変更をストアに保存';
        }
    }
}

// ==========================================================================
// 【関数】renderAdminFeaturedSlots()
// 【役割】現在選択中のおすすめ4枠（SLOT 1〜4）の並び替えカードを描画する係
// 【具体的な処理内容】
//   ・選択商品と順番入替・解除ボタンを4枠グリッドで表示します
// ==========================================================================
function renderAdminFeaturedSlots() {
    // HTML要素 #admin-featured-slots-grid を取得して変数 grid に格納します
    const grid = document.getElementById('admin-featured-slots-grid');
    // HTML要素 #admin-featured-counter を取得して変数 counter に格納します
    const counter = document.getElementById('admin-featured-counter');
    // 条件（!grid）を満たすか判定し、該当する場合の処理を実行します
    if (!grid) return;
    // 対象要素の表示テキストを最新の文字列へ安全に書き換えます
    if (counter) counter.textContent = `${AdminState.featuredIds.length} / 4 選択中`;

    // 配列の各要素を変換・加工した新しい配列を生成します
    const allMap = new Map(getAllAdminProducts().map(p => [Number(p.id), p]));
    // 定数 html を用意し、算出結果や参照値をセットします
    const html = [];
    // 対象データを1件ずつ順番に処理する繰り返しループを実行します
    for (let i = 0; i < 4; i++) {
        // 定数 pid を用意し、算出結果や参照値をセットします
        const pid = AdminState.featuredIds[i];
        // 定数 prod を用意し、算出結果や参照値をセットします
        const prod = pid ? allMap.get(Number(pid)) : null;
        // 条件（!prod）を満たすか判定し、該当する場合の処理を実行します
        if (!prod) {
            // 処理関数 html.push() を呼び出して画面更新またはデータ処理を実行します
            html.push(`
                <div class="admin-featured-slot-card is-empty">
                    <div>
                        <strong>PICK UP #${i + 1}</strong><br>
                        下の商品一覧から選択してください
                    </div>
                </div>
            `);
        // 上記のいずれの条件にも当てはまらなかった場合の分岐処理を実行します
        } else {
            // 処理関数 html.push() を呼び出して画面更新またはデータ処理を実行します
            html.push(`
                <div class="admin-featured-slot-card">
                    <div class="admin-slot-top-bar">
                        <span>PICK UP #${i + 1}</span>
                        <button type="button" class="admin-slot-remove-btn" onclick="toggleFeaturedProductSelection(${prod.id})" title="おすすめから外す">×</button>
                    </div>
                    <div class="admin-slot-img-wrap">
                        <img src="${escapeHtml(prod.image)}" alt="${escapeHtml(prod.name)}">
                    </div>
                    <div class="admin-slot-body">
                        <div class="admin-slot-name">${escapeHtml(prod.name)}</div>
                        <div class="admin-slot-price">¥${Number(prod.price || 0).toLocaleString()}</div>
                        <div class="admin-slot-order-btns">
                            <button type="button" class="admin-slot-order-btn" onclick="moveFeaturedProductOrder(${i}, -1)" ${i === 0 ? 'disabled' : ''}>← 左へ</button>
                            <button type="button" class="admin-slot-order-btn" onclick="moveFeaturedProductOrder(${i}, 1)" ${i >= AdminState.featuredIds.length - 1 ? 'disabled' : ''}>右へ →</button>
                        </div>
                    </div>
                </div>
            `);
        }
    }
    // 組み立てたHTML文字列を対象要素の中身へ差し込んで画面表示を更新します
    grid.innerHTML = html.join('');
}

// ==========================================================================
// 【関数】renderAdminFeaturedCatalog()
// 【役割】おすすめ商品を選ぶための全商品カタロググリッドを描画する係
// 【具体的な処理内容】
//   ・性別・カテゴリ・検索キーワードで絞り込み、選択中ランクバッジ付きで並べます
// ==========================================================================
function renderAdminFeaturedCatalog() {
    // HTML要素 #admin-featured-catalog-grid を取得して変数 grid に格納します
    const grid = document.getElementById('admin-featured-catalog-grid');
    // 条件（!grid）を満たすか判定し、該当する場合の処理を実行します
    if (!grid) return;

    // 定数 filter を用意し、算出結果や参照値をセットします
    const filter = AdminState.featuredFilter || 'ALL';
    // 定数 kw を用意し、算出結果や参照値をセットします
    const kw = ((document.getElementById('admin-featured-search') || {}).value || '').trim().toLowerCase();

    // 配列から条件に一致する要素だけを抽出して絞り込みます
    const filtered = getAllAdminProducts().filter(p => {
        // 条件（filter === 'MEN' || filter === 'WOMEN'）を満たすか判定し、該当する場合の処理を実行します
        if (filter === 'MEN' || filter === 'WOMEN') {
            // 条件（p.gender !== filter）を満たすか判定し、該当する場合の処理を実行します
            if (p.gender !== filter) return false;
        // 前の条件に当てはまらず、別の条件（filter === 'OUTER' || filter === 'TOPS' || fi…）を満たす場合の分岐処理です
        } else if (filter === 'OUTER' || filter === 'TOPS' || filter === 'BOTTOMS') {
            // 条件（p.category !== filter）を満たすか判定し、該当する場合の処理を実行します
            if (p.category !== filter) return false;
        }
        // 条件（kw）を満たすか判定し、該当する場合の処理を実行します
        if (kw) {
            // 定数 hay を用意し、算出結果や参照値をセットします
            const hay = `${p.name || ''} ${p.nameEn || ''} ${p.sku || ''}`.toLowerCase();
            // 条件（!hay.includes(kw)）を満たすか判定し、該当する場合の処理を実行します
            if (!hay.includes(kw)) return false;
        }
        // 処理結果（true;）を呼び出し元へ返却します
        return true;
    });

    // 条件（filtered.length === 0）を満たすか判定し、該当する場合の処理を実行します
    if (filtered.length === 0) {
        // 組み立てたHTML文字列を対象要素の中身へ差し込んで画面表示を更新します
        grid.innerHTML = `<div class="admin-empty-box">条件に一致する商品がありません。</div>`;
        // これ以降の処理を行わず、ここで関数を終了します
        return;
    }

    // 組み立てたHTML文字列を対象要素の中身へ差し込んで画面表示を更新します
    grid.innerHTML = filtered.map(p => {
        // 定数 rankIdx を用意し、算出結果や参照値をセットします
        const rankIdx = AdminState.featuredIds.indexOf(Number(p.id));
        // 定数 isPicked を用意し、算出結果や参照値をセットします
        const isPicked = rankIdx >= 0;
        // 処理結果（`）を呼び出し元へ返却します
        return `
            <button type="button" class="admin-pick-card ${isPicked ? 'is-picked' : ''}" onclick="toggleFeaturedProductSelection(${p.id})">
                <div class="admin-pick-img-wrap">
                    <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}">
                    ${isPicked ? `<span class="admin-pick-rank-badge">おすすめ #${rankIdx + 1}</span>` : ''}
                    ${p.isCustom ? '<span class="admin-pick-custom-badge">追加商品</span>' : ''}
                </div>
                <div class="admin-pick-body">
                    <span class="admin-pick-cat">${escapeHtml(p.gender)} / ${escapeHtml(p.category)}</span>
                    <span class="admin-pick-name">${escapeHtml(p.name)}</span>
                    <span class="admin-pick-price">¥${Number(p.price || 0).toLocaleString()}</span>
                </div>
            </button>
        `;
    // 後続処理に必要なデータ整形・状態更新を実行します
    }).join('');
}

// ==========================================================================
//  TAB 3: クーポン新規作成・配布
// ==========================================================================
// ==========================================================================
// 【関数】setAdminCouponPct(pct)
// 【役割】クーポン割引率のクイックボタン（5%〜50%）押下時に入力欄へ値をセットする係
// 【具体的な処理内容】
//   ・割引率入力値を更新し、チップ選択状態とチケットプレビューを同期します
// ==========================================================================
function setAdminCouponPct(pct) {
    // HTML要素 #admin-coupon-pct を取得して変数 input に格納します
    const input = document.getElementById('admin-coupon-pct');
    // 条件（input）を満たすか判定し、該当する場合の処理を実行します
    if (input) input.value = pct;
    // 配列内の全要素に対して1件ずつ順番に処理を実行します
    document.querySelectorAll('.admin-pct-chip').forEach(btn => {
        // 条件に応じて要素のCSSクラスをON/OFF切り替えして見た目を更新します
        btn.classList.toggle('active', btn.textContent.trim().startsWith(`${pct}%`));
    });
    // 処理関数 updateAdminCouponPreview() を呼び出して画面更新またはデータ処理を実行します
    updateAdminCouponPreview();
}

// ==========================================================================
// 【関数】generateRandomCouponCode()
// 【役割】ランダムな英数字のクーポンコードを自動生成して入力欄へセットする係
// 【具体的な処理内容】
//   ・重複しにくいコード文字列を生成し、クーポンプレビューへ即時反映します
// ==========================================================================
function generateRandomCouponCode() {
    // 定数 pct を用意し、算出結果や参照値をセットします
    const pct = Math.max(1, Math.min(90, Number((document.getElementById('admin-coupon-pct') || {}).value || 10)));
    // 定数 chars を用意し、算出結果や参照値をセットします
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    // 変数 rand を用意し、算出結果や参照値をセットします
    let rand = '';
    // 対象データを1件ずつ順番に処理する繰り返しループを実行します
    for (let i = 0; i < 4; i++) {
        // rand の値を最新状態へ更新します
        rand += chars[Math.floor(Math.random() * chars.length)];
    }
    // HTML要素 #admin-coupon-code を取得して変数 codeInput に格納します
    const codeInput = document.getElementById('admin-coupon-code');
    // 条件（codeInput）を満たすか判定し、該当する場合の処理を実行します
    if (codeInput) codeInput.value = `MNK${pct}${rand}`;
    // 処理関数 updateAdminCouponPreview() を呼び出して画面更新またはデータ処理を実行します
    updateAdminCouponPreview();
}

// ==========================================================================
// 【関数】updateAdminCouponPreview()
// 【役割】入力中のクーポン名・コード・割引率をチケット風プレビューへ即時反映する係
// 【具体的な処理内容】
//   ・プレビューカードの割引表示・名称・コードをリアルタイム更新します
// ==========================================================================
function updateAdminCouponPreview() {
    // 定数 name を用意し、算出結果や参照値をセットします
    const name = ((document.getElementById('admin-coupon-name') || {}).value || '').trim() || 'スペシャル割引クーポン';
    // 定数 code を用意し、算出結果や参照値をセットします
    const code = ((document.getElementById('admin-coupon-code') || {}).value || '').trim() || 'COUPON';
    // 定数 pct を用意し、算出結果や参照値をセットします
    const pct = Math.max(1, Math.min(90, Math.round(Number((document.getElementById('admin-coupon-pct') || {}).value || 10))));

    // HTML要素 #preview-coupon-rate を取得して変数 rateEl に格納します
    const rateEl = document.getElementById('preview-coupon-rate');
    // HTML要素 #preview-coupon-name を取得して変数 nameEl に格納します
    const nameEl = document.getElementById('preview-coupon-name');
    // HTML要素 #preview-coupon-code を取得して変数 codeEl に格納します
    const codeEl = document.getElementById('preview-coupon-code');
    // 対象要素の表示テキストを最新の文字列へ安全に書き換えます
    if (rateEl) rateEl.textContent = `${pct}% OFF`;
    // 対象要素の表示テキストを最新の文字列へ安全に書き換えます
    if (nameEl) nameEl.textContent = name;
    // 対象要素の表示テキストを最新の文字列へ安全に書き換えます
    if (codeEl) codeEl.textContent = code;

    // 配列内の全要素に対して1件ずつ順番に処理を実行します
    document.querySelectorAll('.admin-pct-chip').forEach(btn => {
        // 条件に応じて要素のCSSクラスをON/OFF切り替えして見た目を更新します
        btn.classList.toggle('active', btn.textContent.trim().startsWith(`${pct}%`));
    });
}

// ==========================================================================
// 【関数】handleCouponTargetChange(mode)
// 【役割】クーポン配布対象（全会員／特定会員を指定）のラジオ切替を処理する係
// 【具体的な処理内容】
//   ・特定会員選択時だけ会員チェックリストを表示します
// ==========================================================================
function handleCouponTargetChange(mode) {
    // HTML要素 #admin-user-picker を取得して変数 picker に格納します
    const picker = document.getElementById('admin-user-picker');
    // HTML要素 #radio-card-target-all を取得して変数 allCard に格納します
    const allCard = document.getElementById('radio-card-target-all');
    // HTML要素 #radio-card-target-selected を取得して変数 selCard に格納します
    const selCard = document.getElementById('radio-card-target-selected');
    // 条件に応じて要素のCSSクラスをON/OFF切り替えして見た目を更新します
    if (allCard) allCard.classList.toggle('active', mode === 'all');
    // 条件に応じて要素のCSSクラスをON/OFF切り替えして見た目を更新します
    if (selCard) selCard.classList.toggle('active', mode === 'selected');
    // 対象要素のインラインCSSスタイルを動的に更新します
    if (picker) picker.style.display = (mode === 'selected') ? 'block' : 'none';
}

// ==========================================================================
// 【関数】toggleSelectAllCouponUsers()
// 【役割】特定会員配布時のチェックボックスを一括ON/OFFする係
// 【具体的な処理内容】
//   ・会員ピッカー内の全チェックボックスを指定状態へ揃えます
// ==========================================================================
function toggleSelectAllCouponUsers() {
    // 定数 boxes を用意し、算出結果や参照値をセットします
    const boxes = Array.from(document.querySelectorAll('#admin-user-picker-list input[type="checkbox"]'));
    // 条件（boxes.length === 0）を満たすか判定し、該当する場合の処理を実行します
    if (boxes.length === 0) return;
    // 定数 allChecked を用意し、算出結果や参照値をセットします
    const allChecked = boxes.every(b => b.checked);
    // 配列内の全要素に対して1件ずつ順番に処理を実行します
    boxes.forEach(b => { b.checked = !allChecked; });
}

// ==========================================================================
// 【関数】renderAdminUserPicker()
// 【役割】クーポン個別配布用の登録会員一覧チェックリストを描画する係
// 【具体的な処理内容】
//   ・MySQL（またはlocalStorage）の会員名・メール・所持クーポン枚数を一覧表示します
// ==========================================================================
function renderAdminUserPicker() {
    // HTML要素 #admin-user-picker-list を取得して変数 list に格納します
    const list = document.getElementById('admin-user-picker-list');
    // 条件（!list）を満たすか判定し、該当する場合の処理を実行します
    if (!list) return;

    // 条件（!AdminState.users || AdminState.users.length …）を満たすか判定し、該当する場合の処理を実行します
    if (!AdminState.users || AdminState.users.length === 0) {
        // 組み立てたHTML文字列を対象要素の中身へ差し込んで画面表示を更新します
        list.innerHTML = `<div style="font-size:0.76rem; color:#777; padding:10px;">登録済み会員が見つかりません（全会員配布にすると今後のログイン時にも受け取れます）。</div>`;
        // これ以降の処理を行わず、ここで関数を終了します
        return;
    }

    // 組み立てたHTML文字列を対象要素の中身へ差し込んで画面表示を更新します
    list.innerHTML = AdminState.users.map(u => `
        <label class="admin-user-check-row">
            <span class="admin-user-check-left">
                <input type="checkbox" value="${escapeHtml(u.id)}">
                <span class="admin-user-check-meta">
                    <strong>${escapeHtml(u.name)} (ID: ${escapeHtml(u.id)})</strong>
                    <small>${escapeHtml(u.email)}</small>
                </span>
            </span>
            <span class="admin-user-coupon-mini">所持: ${Number(u.activeCoupons || 0)}枚</span>
        </label>
    `).join('');
}

// ==========================================================================
// 【関数】handleAdminDistributeCoupon(e)
// 【役割】クーポン作成フォーム送信時に全会員または指定会員へクーポンを配布する係
// 【具体的な処理内容】
//   ・POST /api/admin/coupons/distribute でMySQLへ保存配布し、履歴とKPIを更新します
// ==========================================================================
async function handleAdminDistributeCoupon(e) {
    // 条件（e) e.preventDefault(）を満たすか判定し、該当する場合の処理を実行します
    if (e) e.preventDefault();
    // 定数 name を用意し、算出結果や参照値をセットします
    const name = ((document.getElementById('admin-coupon-name') || {}).value || '').trim();
    // 定数 code を用意し、算出結果や参照値をセットします
    const code = ((document.getElementById('admin-coupon-code') || {}).value || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    // 定数 pct を用意し、算出結果や参照値をセットします
    const pct = Math.max(1, Math.min(90, Math.round(Number((document.getElementById('admin-coupon-pct') || {}).value || 10))));
    // 定数 discountRate を用意し、算出結果や参照値をセットします
    const discountRate = Number((pct / 100).toFixed(2));
    // 定数 discountLabel を用意し、算出結果や参照値をセットします
    const discountLabel = `${pct}% OFF`;
    // セレクタ条件に一致するHTML要素を取得して変数 targetRadio に格納します
    const targetRadio = document.querySelector('input[name="coupon-target"]:checked');
    // 定数 targetType を用意し、算出結果や参照値をセットします
    const targetType = targetRadio ? targetRadio.value : 'all';

    // 変数 selectedUserIds を用意し、算出結果や参照値をセットします
    let selectedUserIds = [];
    // 条件（targetType === 'selected'）を満たすか判定し、該当する場合の処理を実行します
    if (targetType === 'selected') {
        // selectedUserIds の値を最新状態へ更新します
        selectedUserIds = Array.from(document.querySelectorAll('#admin-user-picker-list input[type="checkbox"]:checked'))
            .map(b => b.value);
        // 条件（selectedUserIds.length === 0）を満たすか判定し、該当する場合の処理を実行します
        if (selectedUserIds.length === 0) {
            // 画面右下に操作結果や注意メッセージのトースト通知を表示します
            showAdminToast('⚠️ 配布する会員を1名以上選択してください');
            // これ以降の処理を行わず、ここで関数を終了します
            return;
        }
    }

    // 条件（!name || !code）を満たすか判定し、該当する場合の処理を実行します
    if (!name || !code) {
        // 画面右下に操作結果や注意メッセージのトースト通知を表示します
        showAdminToast('⚠️ クーポン名とクーポンコードを入力してください');
        // これ以降の処理を行わず、ここで関数を終了します
        return;
    }

    // HTML要素 #btn-distribute-coupon を取得して変数 btn に格納します
    const btn = document.getElementById('btn-distribute-coupon');
    // 条件（btn）を満たすか判定し、該当する場合の処理を実行します
    if (btn) {
        // btn.disabled の値を最新状態へ更新します
        btn.disabled = true;
        // 対象要素の表示テキストを最新の文字列へ安全に書き換えます
        btn.textContent = '配布中...';
    }

    // 通信失敗や想定外エラーで画面が止まらないよう例外監視ブロックを開始します
    try {
        // 変数 distributedCount を用意し、算出結果や参照値をセットします
        let distributedCount = 0;
        // 条件（AdminState.backendOnline）を満たすか判定し、該当する場合の処理を実行します
        if (AdminState.backendOnline) {
            // 定数 apiBase を用意し、算出結果や参照値をセットします
            const apiBase = getAdminApiBaseUrl();
            // バックエンドAPIサーバーへ非同期HTTPリクエストを送信して最新データをやり取りします
            const res = await fetch(`${apiBase}/api/admin/coupons/distribute`, {
                // 設定・データ項目「method」の値を定義します
                method: 'POST',
                // 設定・データ項目「headers」の値を定義します
                headers: { 'Content-Type': 'application/json' },
                // 設定・データ項目「credentials」の値を定義します
                credentials: 'include',
                // 設定・データ項目「body」の値を定義します
                body: JSON.stringify({
                    code,
                    name,
                    // 設定・データ項目「discount_pct」の値を定義します
                    discount_pct: pct,
                    // 設定・データ項目「discount_rate」の値を定義します
                    discount_rate: discountRate,
                    // 設定・データ項目「discount_label」の値を定義します
                    discount_label: discountLabel,
                    // 設定・データ項目「target_type」の値を定義します
                    target_type: targetType,
                    // 設定・データ項目「user_ids」の値を定義します
                    user_ids: selectedUserIds
                })
            });
            // 定数 data を用意し、算出結果や参照値をセットします
            const data = await res.json().catch(() => ({}));
            // 条件（!res.ok || data.status !== 'success'）を満たすか判定し、該当する場合の処理を実行します
            if (!res.ok || data.status !== 'success') {
                // 処理続行できないエラーを発生させ、呼び出し元のcatchブロックへ通知します
                throw new Error(data.message || '配布に失敗しました');
            }
            // distributedCount の値を最新状態へ更新します
            distributedCount = Number((data.campaign && data.campaign.distributed_count) || 0);
            // デモアカウントやスマホ版でも受け取れるようローカル共通配布キューへもミラー保存します
            const globalPool = adminLsGet(ADMIN_LS_KEYS.DISTRIBUTED_COUPONS, []);
            // 処理関数 globalPool.unshift() を呼び出して画面更新またはデータ処理を実行します
            globalPool.unshift({
                // 設定・データ項目「id」の値を定義します
                id: (data.campaign && data.campaign.id) || Date.now(),
                code,
                name,
                // 設定・データ項目「discount_rate」の値を定義します
                discount_rate: discountRate,
                // 設定・データ項目「discount_label」の値を定義します
                discount_label: discountLabel,
                // 設定・データ項目「target_type」の値を定義します
                target_type: targetType,
                // 設定・データ項目「target_user_ids」の値を定義します
                target_user_ids: selectedUserIds,
                // 設定・データ項目「created_at」の値を定義します
                created_at: new Date().toLocaleString('ja-JP')
            });
            // ブラウザの保存領域（localStorage）へ最新データを書き込みます
            adminLsSet(ADMIN_LS_KEYS.DISTRIBUTED_COUPONS, globalPool);
        // 上記のいずれの条件にも当てはまらなかった場合の分岐処理を実行します
        } else {
            // ローカル保存モードでも顧客側のお会計・マイページへ即時反映されるよう配布保存します
            const createdAt = new Date().toLocaleString('ja-JP');
            // 定数 targetUsers を用意し、算出結果や参照値をセットします
            const targetUsers = (targetType === 'selected')
                ? AdminState.users.filter(u => selectedUserIds.includes(String(u.id)))
                : AdminState.users;

            // 配列内の全要素に対して1件ずつ順番に処理を実行します
            targetUsers.forEach(u => {
                // 定数 key を用意し、算出結果や参照値をセットします
                const key = `manekin_ls_coupons_${u.id}`;
                // ブラウザの保存領域（localStorage）から保存済みデータを取り出します
                const list = adminLsGet(key, []);
                // 条件（!list.some(c => c && c.code === code && !c.is…）を満たすか判定し、該当する場合の処理を実行します
                if (!list.some(c => c && c.code === code && !c.is_used)) {
                    // 処理関数 list.unshift() を呼び出して画面更新またはデータ処理を実行します
                    list.unshift({
                        // 設定・データ項目「id」の値を定義します
                        id: Date.now() + Math.floor(Math.random() * 1000),
                        code,
                        name,
                        // 設定・データ項目「discount_rate」の値を定義します
                        discount_rate: discountRate,
                        // 設定・データ項目「discount_label」の値を定義します
                        discount_label: discountLabel,
                        // 設定・データ項目「is_used」の値を定義します
                        is_used: 0,
                        // 設定・データ項目「created_at」の値を定義します
                        created_at: createdAt
                    });
                    // ブラウザの保存領域（localStorage）へ最新データを書き込みます
                    adminLsSet(key, list);
                    // 後続処理に必要なデータ整形・状態更新を実行します
                    distributedCount++;
                }
            });

            // 全会員配布の場合は未読込・新規ログイン会員にも自動配布できるよう共通配布キューへ保存
            const globalPool = adminLsGet(ADMIN_LS_KEYS.DISTRIBUTED_COUPONS, []);
            // 処理関数 globalPool.unshift() を呼び出して画面更新またはデータ処理を実行します
            globalPool.unshift({
                // 設定・データ項目「id」の値を定義します
                id: Date.now(),
                code,
                name,
                // 設定・データ項目「discount_rate」の値を定義します
                discount_rate: discountRate,
                // 設定・データ項目「discount_label」の値を定義します
                discount_label: discountLabel,
                // 設定・データ項目「target_type」の値を定義します
                target_type: targetType,
                // 設定・データ項目「target_user_ids」の値を定義します
                target_user_ids: selectedUserIds,
                // 設定・データ項目「created_at」の値を定義します
                created_at: createdAt
            });
            // ブラウザの保存領域（localStorage）へ最新データを書き込みます
            adminLsSet(ADMIN_LS_KEYS.DISTRIBUTED_COUPONS, globalPool);

            // ブラウザの保存領域（localStorage）から保存済みデータを取り出します
            const lsCampaigns = adminLsGet(ADMIN_LS_KEYS.COUPON_CAMPAIGNS, []);
            // 処理関数 lsCampaigns.unshift() を呼び出して画面更新またはデータ処理を実行します
            lsCampaigns.unshift({
                // 設定・データ項目「id」の値を定義します
                id: Date.now(),
                code,
                name,
                // 設定・データ項目「discount_rate」の値を定義します
                discount_rate: discountRate,
                // 設定・データ項目「discount_label」の値を定義します
                discount_label: discountLabel,
                // 設定・データ項目「target_type」の値を定義します
                target_type: targetType,
                // 設定・データ項目「distributed_count」の値を定義します
                distributed_count: distributedCount || (targetType === 'all' ? Math.max(1, targetUsers.length) : selectedUserIds.length),
                // 設定・データ項目「used_count」の値を定義します
                used_count: 0,
                // 設定・データ項目「created_at」の値を定義します
                created_at: createdAt
            });
            // ブラウザの保存領域（localStorage）へ最新データを書き込みます
            adminLsSet(ADMIN_LS_KEYS.COUPON_CAMPAIGNS, lsCampaigns);
        }

        // 処理関数 refreshAdminCouponsAndUsers() を呼び出して画面更新またはデータ処理を実行します
        await refreshAdminCouponsAndUsers();
        // 処理関数 generateRandomCouponCode() を呼び出して画面更新またはデータ処理を実行します
        generateRandomCouponCode();
        // 画面右下に操作結果や注意メッセージのトースト通知を表示します
        showAdminToast(`🎉 クーポン「${code}（${discountLabel}）」を配布しました（${distributedCount}名）`);
    // tryブロック内で発生したエラーを受け止めて安全にフォールバック処理を行います
    } catch (err) {
        // 画面右下に操作結果や注意メッセージのトースト通知を表示します
        showAdminToast(`⚠️ ${err.message || 'クーポン配布に失敗しました'}`);
    // 成功・失敗にかかわらず最後に必ず実行する後処理（ボタン復帰等）を行います
    } finally {
        // 条件（btn）を満たすか判定し、該当する場合の処理を実行します
        if (btn) {
            // btn.disabled の値を最新状態へ更新します
            btn.disabled = false;
            // 対象要素の表示テキストを最新の文字列へ安全に書き換えます
            btn.textContent = 'クーポンを作成して配布する';
        }
    }
}

// ==========================================================================
// 【関数】deleteAdminCouponCampaign(campaignId)
// 【役割】配布済みクーポンキャンペーンを取り消し・削除し未使用分を回収する係
// 【具体的な処理内容】
//   ・MySQLの未使用クーポンとローカル保存分の両方を削除して履歴を更新します
// ==========================================================================
async function deleteAdminCouponCampaign(campaignId) {
    // 定数 target を用意し、算出結果や参照値をセットします
    const target = AdminState.campaigns.find(c => Number(c.id) === Number(campaignId));
    // 条件（!target）を満たすか判定し、該当する場合の処理を実行します
    if (!target) return;
    // 条件（!confirm(`クーポン「${target.name} (${target.code}…）を満たすか判定し、該当する場合の処理を実行します
    if (!confirm(`クーポン「${target.name} (${target.code})」を削除しますか？（未使用の配布分も取り消されます）`)) return;

    // 通信失敗や想定外エラーで画面が止まらないよう例外監視ブロックを開始します
    try {
        // 定数 targetCodeUpper を用意し、算出結果や参照値をセットします
        const targetCodeUpper = String(target.code || '').trim().toUpperCase();
        // 条件（AdminState.backendOnline）を満たすか判定し、該当する場合の処理を実行します
        if (AdminState.backendOnline) {
            // 定数 apiBase を用意し、算出結果や参照値をセットします
            const apiBase = getAdminApiBaseUrl();
            // バックエンドAPIサーバーへ非同期HTTPリクエストを送信して最新データをやり取りします
            const res = await fetch(`${apiBase}/api/admin/coupons/${campaignId}`, {
                // 設定・データ項目「method」の値を定義します
                method: 'DELETE',
                // 設定・データ項目「credentials」の値を定義します
                credentials: 'include'
            });
            // 条件（!res.ok) throw new Error('削除に失敗しました'）を満たすか判定し、該当する場合の処理を実行します
            if (!res.ok) throw new Error('削除に失敗しました');
        // 上記のいずれの条件にも当てはまらなかった場合の分岐処理を実行します
        } else {
            // ブラウザの保存領域（localStorage）から保存済みデータを取り出します
            const lsCampaigns = adminLsGet(ADMIN_LS_KEYS.COUPON_CAMPAIGNS, [])
                .filter(c => Number(c.id) !== Number(campaignId));
            // ブラウザの保存領域（localStorage）へ最新データを書き込みます
            adminLsSet(ADMIN_LS_KEYS.COUPON_CAMPAIGNS, lsCampaigns);
        }

        // MySQL連携中／ローカル保存モード問わず、同一ブラウザ内のテストアカウント・ローカル会員保有分からも確実に削除します
        const globalPool = adminLsGet(ADMIN_LS_KEYS.DISTRIBUTED_COUPONS, [])
            .filter(c => String((c && c.code) || '').trim().toUpperCase() !== targetCodeUpper);
        // ブラウザの保存領域（localStorage）へ最新データを書き込みます
        adminLsSet(ADMIN_LS_KEYS.DISTRIBUTED_COUPONS, globalPool);

        // 通信失敗や想定外エラーで画面が止まらないよう例外監視ブロックを開始します
        try {
            // 定数 lsKeys を用意し、算出結果や参照値をセットします
            const lsKeys = [];
            // 対象データを1件ずつ順番に処理する繰り返しループを実行します
            for (let i = 0; i < localStorage.length; i++) {
                // 定数 k を用意し、算出結果や参照値をセットします
                const k = localStorage.key(i);
                // 条件（k && k.startsWith('manekin_ls_coupons_')) lsK…）を満たすか判定し、該当する場合の処理を実行します
                if (k && k.startsWith('manekin_ls_coupons_')) lsKeys.push(k);
            }
            // 配列内の全要素に対して1件ずつ順番に処理を実行します
            lsKeys.forEach(key => {
                // ブラウザの保存領域（localStorage）から保存済みデータを取り出します
                const list = adminLsGet(key, []).filter(c => !(c && String(c.code || '').trim().toUpperCase() === targetCodeUpper && !c.is_used));
                // ブラウザの保存領域（localStorage）へ最新データを書き込みます
                adminLsSet(key, list);
            });
        // tryブロック内で発生したエラーを受け止めて安全にフォールバック処理を行います
        } catch (_) { }

        // 処理関数 refreshAdminCouponsAndUsers() を呼び出して画面更新またはデータ処理を実行します
        await refreshAdminCouponsAndUsers();
        // 画面右下に操作結果や注意メッセージのトースト通知を表示します
        showAdminToast(`クーポン「${target.code}」を削除しました`);
    // tryブロック内で発生したエラーを受け止めて安全にフォールバック処理を行います
    } catch (err) {
        // 画面右下に操作結果や注意メッセージのトースト通知を表示します
        showAdminToast(`⚠️ ${err.message || '削除に失敗しました'}`);
    }
}

// ==========================================================================
// 【関数】renderAdminCouponHistory()
// 【役割】配布済みクーポンキャンペーン履歴カード（配布数・使用済み数・取消ボタン）を描画する係
// 【具体的な処理内容】
//   ・最新順にキャンペーンカードを表示し、0件時は案内メッセージを表示します
// ==========================================================================
function renderAdminCouponHistory() {
    // HTML要素 #admin-coupon-history-list を取得して変数 list に格納します
    const list = document.getElementById('admin-coupon-history-list');
    // 条件（!list）を満たすか判定し、該当する場合の処理を実行します
    if (!list) return;

    // 条件（!AdminState.campaigns || AdminState.campaigns…）を満たすか判定し、該当する場合の処理を実行します
    if (!AdminState.campaigns || AdminState.campaigns.length === 0) {
        // 組み立てたHTML文字列を対象要素の中身へ差し込んで画面表示を更新します
        list.innerHTML = `<div class="admin-empty-box">まだ配布したクーポンはありません。左のフォームから新規作成・配布してください。</div>`;
        // これ以降の処理を行わず、ここで関数を終了します
        return;
    }

    // 組み立てたHTML文字列を対象要素の中身へ差し込んで画面表示を更新します
    list.innerHTML = AdminState.campaigns.map(c => {
        // 定数 targetLabel を用意し、算出結果や参照値をセットします
        const targetLabel = c.target_type === 'selected' ? '指定会員へ配布' : '全会員へ一斉配布';
        // 処理結果（`）を呼び出し元へ返却します
        return `
            <div class="admin-coupon-history-card">
                <div class="admin-coupon-history-top">
                    <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                        <span class="admin-coupon-code-pill">${escapeHtml(c.code)}</span>
                        <span class="admin-coupon-rate-pill">${escapeHtml(c.discount_label || `${Math.round((c.discount_rate || 0.1) * 100)}% OFF`)}</span>
                    </div>
                    <button type="button" class="admin-btn-danger-xs" onclick="deleteAdminCouponCampaign(${c.id})">取消・削除</button>
                </div>
                <div class="admin-coupon-history-name">${escapeHtml(c.name)}</div>
                <div class="admin-coupon-history-stats">
                    <span>${targetLabel} ・ 配布 ${Number(c.distributed_count || 0)}枚 / 使用済み ${Number(c.used_count || 0)}枚</span>
                    <span>${escapeHtml(c.created_at || '')}</span>
                </div>
            </div>
        `;
    // 後続処理に必要なデータ整形・状態更新を実行します
    }).join('');
}

// ドラッグ＆ドロップ画像アップロード対応
// ==========================================================================
// 【関数】setupAdminDropzone()
// 【役割】商品画像アップロードエリアにドラッグ＆ドロップイベントを登録する係
// 【具体的な処理内容】
//   ・ドラッグ中の強調表示とドロップ時の画像自動読込・背景透過を連携します
// ==========================================================================
function setupAdminDropzone() {
    // HTML要素 #admin-upload-dropzone を取得して変数 zone に格納します
    const zone = document.getElementById('admin-upload-dropzone');
    // 条件（!zone）を満たすか判定し、該当する場合の処理を実行します
    if (!zone) return;
    // 配列内の全要素に対して1件ずつ順番に処理を実行します
    ['dragenter', 'dragover'].forEach(ev => {
        // 処理関数 zone.addEventListener() を呼び出して画面更新またはデータ処理を実行します
        zone.addEventListener(ev, (e) => {
            // 処理関数 e.preventDefault() を呼び出して画面更新またはデータ処理を実行します
            e.preventDefault();
            // 要素にCSSクラスを追加して表示状態やアニメーションを適用します
            zone.classList.add('is-dragover');
        });
    });
    // 配列内の全要素に対して1件ずつ順番に処理を実行します
    ['dragleave', 'drop'].forEach(ev => {
        // 処理関数 zone.addEventListener() を呼び出して画面更新またはデータ処理を実行します
        zone.addEventListener(ev, (e) => {
            // 処理関数 e.preventDefault() を呼び出して画面更新またはデータ処理を実行します
            e.preventDefault();
            // 要素からCSSクラスを外して元の表示状態へ戻します
            zone.classList.remove('is-dragover');
        });
    });
    // 「drop」イベント発生時に実行される処理リスナーを登録します
    zone.addEventListener('drop', (e) => {
        // 定数 file を用意し、算出結果や参照値をセットします
        const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        // 条件（file）を満たすか判定し、該当する場合の処理を実行します
        if (file) {
            // 処理関数 handleAdminProductImageSelect() を呼び出して画面更新またはデータ処理を実行します
            handleAdminProductImageSelect({ target: { files: [file] } });
        }
    });
}

// 「DOMContentLoaded」イベント発生時に実行される処理リスナーを登録します
document.addEventListener('DOMContentLoaded', async () => {
    // 処理関数 setupAdminDropzone() を呼び出して画面更新またはデータ処理を実行します
    setupAdminDropzone();
    // 定数 initialHash を用意し、算出結果や参照値をセットします
    const initialHash = (window.location.hash || '').replace('#', '');
    // 条件（['products', 'featured', 'coupons'].includes(…）を満たすか判定し、該当する場合の処理を実行します
    if (['products', 'featured', 'coupons'].includes(initialHash)) {
        // 処理関数 switchAdminTab() を呼び出して画面更新またはデータ処理を実行します
        switchAdminTab(initialHash);
    }
    // 処理関数 loadAdminAllData() を呼び出して画面更新またはデータ処理を実行します
    await loadAdminAllData();
});
