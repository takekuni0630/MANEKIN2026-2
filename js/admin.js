// ==========================================================================
//  MANEKIN FASHION - 管理者コンソール制御 (js/admin.js)
//  ・新商品の追加 / 削除
//  ・おすすめ商品（HOME PICK UP 4枠）の変更・並び替え
//  ・クーポン新規作成＆全会員／個別会員への即時配布
//  ※ MySQL バックエンド API (port 8080) を優先利用し、未起動環境でも
//    localStorage（manekin_admin_*）で顧客サイトと完全連動します。
// ==========================================================================

const ADMIN_LS_KEYS = {
    CUSTOM_PRODUCTS: 'manekin_admin_custom_products',
    FEATURED_IDS: 'manekin_admin_featured_ids',
    COUPON_CAMPAIGNS: 'manekin_admin_coupon_campaigns',
    DISTRIBUTED_COUPONS: 'manekin_admin_distributed_coupons'
};

const AdminState = {
    backendOnline: false,
    activeTab: 'products',
    customProducts: [],
    featuredIds: [],
    featuredFilter: 'ALL',
    users: [],
    campaigns: [],
    uploadedImageDataUrl: '',
    rawUploadedImageDataUrl: '',
    transparentUploadedImageDataUrl: '',
    usingTransparentImage: true,
    isRemovingBg: false,
    bgRemovalJobId: 0
};

// Base SAMPLE_PRODUCTS の初期スナップショット（リセット用）
const BASE_MASTER_PRODUCTS = (typeof SAMPLE_PRODUCTS !== 'undefined' && Array.isArray(SAMPLE_PRODUCTS))
    ? SAMPLE_PRODUCTS.map(p => ({ ...p }))
    : [];

const DEFAULT_FEATURED_IDS = BASE_MASTER_PRODUCTS
    .filter(p => p.isFeatured)
    .slice(0, 4)
    .map(p => Number(p.id));

// バックエンドAPIのベースURLを解決します（js/config.js を共通利用）
function getAdminApiBaseUrl() {
    if (typeof window !== 'undefined' && typeof window.getManekinApiBaseUrl === 'function') {
        return window.getManekinApiBaseUrl();
    }
    if (window.location.protocol !== 'file:' && (window.location.port === '8080' || window.location.protocol === 'https:' || window.__MANEKIN_API_ORIGIN__ === 'self')) {
        return '';
    }
    const host = (window.location.protocol !== 'file:' && window.location.hostname) ? window.location.hostname : '127.0.0.1';
    return `http://${host}:8080`;
}

function resolveAdminMediaUrl(url) {
    if (typeof window !== 'undefined' && typeof window.resolveManekinMediaUrl === 'function') {
        return window.resolveManekinMediaUrl(url);
    }
    return url || '';
}

function adminLsGet(key, fallback) {
    try {
        const raw = localStorage.getItem(key);
        if (raw === null || raw === undefined) return fallback;
        return JSON.parse(raw);
    } catch (_) {
        return fallback;
    }
}

function adminLsSet(key, val) {
    try {
        localStorage.setItem(key, JSON.stringify(val));
    } catch (e) {
        console.warn('Admin localStorage保存エラー:', e);
    }
}

function showAdminToast(message) {
    const container = document.getElementById('admin-toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = 'toast-message';
    toast.textContent = message;
    container.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('show'));
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

function escapeHtml(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function getAllAdminProducts() {
    const merged = [...AdminState.customProducts, ...BASE_MASTER_PRODUCTS];
    const seen = new Set();
    return merged.filter(p => {
        const id = Number(p.id);
        if (seen.has(id)) return false;
        seen.add(id);
        return true;
    });
}

function updateSyncBadgeUI(isOnline) {
    AdminState.backendOnline = !!isOnline;
    const badge = document.getElementById('admin-sync-badge');
    const label = document.getElementById('admin-sync-label');
    if (!badge || !label) return;
    badge.classList.toggle('is-online', !!isOnline);
    badge.classList.toggle('is-local', !isOnline);
    label.textContent = isOnline ? 'MySQLサーバー連携中' : 'ローカル保存モード';
}

// ==========================================================================
//  タブ切り替え
// ==========================================================================
function switchAdminTab(tabName) {
    const valid = ['products', 'featured', 'coupons'];
    const target = valid.includes(tabName) ? tabName : 'products';
    AdminState.activeTab = target;

    document.querySelectorAll('.admin-panel').forEach(el => {
        el.classList.toggle('active', el.id === `admin-panel-${target}`);
    });
    document.querySelectorAll('[data-admin-tab]').forEach(el => {
        el.classList.toggle('active', el.getAttribute('data-admin-tab') === target);
    });

    if (window.location.hash !== `#${target}`) {
        history.replaceState(null, '', `#${target}`);
    }

    if (target === 'featured') {
        renderAdminFeaturedSlots();
        renderAdminFeaturedCatalog();
    } else if (target === 'coupons') {
        renderAdminUserPicker();
        renderAdminCouponHistory();
    }
}

// ==========================================================================
//  初期ロード（MySQL API 優先 + localStorage 同期）
// ==========================================================================
async function loadAdminAllData() {
    const apiBase = getAdminApiBaseUrl();
    let online = false;

    try {
        const res = await fetch(`${apiBase}/api/admin/store-config`, {
            credentials: 'include',
            cache: 'no-store'
        });
        if (res.ok) {
            const data = await res.json();
            if (data && data.status === 'success') {
                online = true;
                AdminState.customProducts = (Array.isArray(data.custom_products) ? data.custom_products : []).map(p => ({
                    ...p,
                    image: resolveAdminMediaUrl(p && p.image ? p.image : '')
                }));
                AdminState.featuredIds = (data.has_featured_override && Array.isArray(data.featured_ids))
                    ? data.featured_ids.map(Number)
                    : [...DEFAULT_FEATURED_IDS];
                // ローカル側も最新状態にミラー保存（顧客側フォールバックとの整合性確保）
                adminLsSet(ADMIN_LS_KEYS.CUSTOM_PRODUCTS, AdminState.customProducts);
                adminLsSet(ADMIN_LS_KEYS.FEATURED_IDS, AdminState.featuredIds);
            }
        }
    } catch (_) {
        online = false;
    }

    if (!online) {
        AdminState.customProducts = adminLsGet(ADMIN_LS_KEYS.CUSTOM_PRODUCTS, []);
        const lsFeatured = adminLsGet(ADMIN_LS_KEYS.FEATURED_IDS, null);
        AdminState.featuredIds = (Array.isArray(lsFeatured) && lsFeatured.length > 0)
            ? lsFeatured.map(Number)
            : [...DEFAULT_FEATURED_IDS];
    }

    updateSyncBadgeUI(online);
    await refreshAdminCouponsAndUsers();
    renderAdminKpis();
    renderAdminCustomProducts();
    renderAdminFeaturedSlots();
    renderAdminFeaturedCatalog();
    updateAdminProductPreview();
    updateAdminCouponPreview();
}

async function refreshAdminCouponsAndUsers() {
    const apiBase = getAdminApiBaseUrl();
    if (AdminState.backendOnline) {
        try {
            const [uRes, cRes] = await Promise.all([
                fetch(`${apiBase}/api/admin/users`, { credentials: 'include', cache: 'no-store' }),
                fetch(`${apiBase}/api/admin/coupons`, { credentials: 'include', cache: 'no-store' })
            ]);
            if (uRes.ok) {
                const uData = await uRes.json();
                AdminState.users = Array.isArray(uData.users) ? uData.users : [];
            }
            if (cRes.ok) {
                const cData = await cRes.json();
                AdminState.campaigns = Array.isArray(cData.campaigns) ? cData.campaigns : [];
            }
        } catch (_) { }
    } else {
        const lsUsers = adminLsGet('manekin_ls_users', []);
        AdminState.users = (Array.isArray(lsUsers) ? lsUsers : []).map(u => {
            const coupons = adminLsGet(`manekin_ls_coupons_${u.id}`, []);
            const activeCnt = Array.isArray(coupons) ? coupons.filter(c => !c.is_used).length : 0;
            return {
                id: u.id,
                name: u.name || '会員',
                email: u.email || '',
                points: u.points || 0,
                activeCoupons: activeCnt
            };
        });
        AdminState.campaigns = adminLsGet(ADMIN_LS_KEYS.COUPON_CAMPAIGNS, []);
    }

    renderAdminKpis();
    renderAdminUserPicker();
    renderAdminCouponHistory();
}

function renderAdminKpis() {
    const allProducts = getAllAdminProducts();
    const totalEl = document.getElementById('kpi-total-products');
    const customEl = document.getElementById('kpi-custom-products');
    const featEl = document.getElementById('kpi-featured-count');
    const campEl = document.getElementById('kpi-coupon-campaigns');
    const distEl = document.getElementById('kpi-coupon-distributed');
    const userEl = document.getElementById('kpi-users-count');

    if (totalEl) totalEl.innerHTML = `${allProducts.length} <span class="admin-kpi-unit">点</span>`;
    if (customEl) customEl.textContent = `追加商品: ${AdminState.customProducts.length}点`;
    if (featEl) featEl.innerHTML = `${AdminState.featuredIds.length} <span class="admin-kpi-unit">/ 4枠</span>`;
    if (campEl) campEl.innerHTML = `${AdminState.campaigns.length} <span class="admin-kpi-unit">件</span>`;
    const totalDist = AdminState.campaigns.reduce((sum, c) => sum + Number(c.distributed_count || 0), 0);
    if (distEl) distEl.textContent = `累計配布: ${totalDist}枚`;
    if (userEl) userEl.innerHTML = `${AdminState.users.length} <span class="admin-kpi-unit">名</span>`;
}

// ==========================================================================
//  TAB 1: 新商品の追加
// ==========================================================================
function readBlobAsDataUrl(blob) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('画像の読み込みに失敗しました'));
        reader.onload = (ev) => resolve(ev.target.result);
        reader.readAsDataURL(blob);
    });
}

function loadImageElement(src) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('画像のデコードに失敗しました'));
        img.src = src;
    });
}

function canvasToBlob(canvas, type = 'image/png') {
    return new Promise((resolve) => {
        canvas.toBlob((b) => resolve(b), type);
    });
}

function compressImageFileToDataUrl(file, maxSide = 900) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('画像の読み込みに失敗しました'));
        reader.onload = (ev) => {
            const rawUrl = ev.target.result;
            const img = new Image();
            img.onload = () => {
                const nw = img.naturalWidth || img.width;
                const nh = img.naturalHeight || img.height;
                const scale = Math.min(1, maxSide / Math.max(nw, nh));
                const cw = Math.max(1, Math.round(nw * scale));
                const ch = Math.max(1, Math.round(nh * scale));
                const canvas = document.createElement('canvas');
                canvas.width = cw;
                canvas.height = ch;
                const ctx = canvas.getContext('2d');
                ctx.clearRect(0, 0, cw, ch);
                ctx.drawImage(img, 0, 0, cw, ch);
                const isPng = /png|webp/i.test(file.type || file.name || '');
                resolve(isPng ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.9));
            };
            img.onerror = () => resolve(rawUrl);
            img.src = rawUrl;
        };
        reader.readAsDataURL(file);
    });
}

// 画像の外周がすでに透過済みPNGかどうかを判定します
function isImageAlreadyTransparent(canvas) {
    const w = canvas.width;
    const h = canvas.height;
    if (w < 4 || h < 4) return false;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const data = ctx.getImageData(0, 0, w, h).data;
    let borderTotal = 0;
    let transparentBorder = 0;
    const stepX = Math.max(1, Math.floor(w / 40));
    const stepY = Math.max(1, Math.floor(h / 40));
    for (let x = 0; x < w; x += stepX) {
        borderTotal += 2;
        if (data[(x) * 4 + 3] < 24) transparentBorder++;
        if (data[((h - 1) * w + x) * 4 + 3] < 24) transparentBorder++;
    }
    for (let y = 0; y < h; y += stepY) {
        borderTotal += 2;
        if (data[(y * w) * 4 + 3] < 24) transparentBorder++;
        if (data[(y * w + (w - 1)) * 4 + 3] < 24) transparentBorder++;
    }
    return borderTotal > 0 && (transparentBorder / borderTotal) >= 0.65;
}

// 透過後の余白をきれいにトリミングし、試着室・商品カードに映える透過PNG DataURLを生成します
async function trimTransparentBoundsToPngDataUrl(srcUrl, maxSide = 900) {
    const img = await loadImageElement(srcUrl);
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    const workCanvas = document.createElement('canvas');
    workCanvas.width = w;
    workCanvas.height = h;
    const wCtx = workCanvas.getContext('2d', { willReadFrequently: true });
    wCtx.clearRect(0, 0, w, h);
    wCtx.drawImage(img, 0, 0, w, h);

    const imgData = wCtx.getImageData(0, 0, w, h).data;
    let minX = w, minY = h, maxX = -1, maxY = -1;
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            if (imgData[(y * w + x) * 4 + 3] > 20) {
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
            }
        }
    }
    if (maxX < minX || maxY < minY) {
        return workCanvas.toDataURL('image/png');
    }

    const cropW = maxX - minX + 1;
    const cropH = maxY - minY + 1;
    const pad = Math.round(Math.max(cropW, cropH) * 0.04);
    const outRawW = cropW + pad * 2;
    const outRawH = cropH + pad * 2;
    const scale = Math.min(1, maxSide / Math.max(outRawW, outRawH));
    const finalW = Math.max(1, Math.round(outRawW * scale));
    const finalH = Math.max(1, Math.round(outRawH * scale));

    const outCanvas = document.createElement('canvas');
    outCanvas.width = finalW;
    outCanvas.height = finalH;
    const oCtx = outCanvas.getContext('2d');
    oCtx.clearRect(0, 0, finalW, finalH);
    oCtx.drawImage(
        workCanvas,
        minX, minY, cropW, cropH,
        Math.round(pad * scale), Math.round(pad * scale),
        Math.max(1, Math.round(cropW * scale)), Math.max(1, Math.round(cropH * scale))
    );
    return outCanvas.toDataURL('image/png');
}

// オフライン・CDN障害時でも動く Canvas 外周フラッドフィル背景透過フォールバック
function removeBackgroundEdgeFloodFill(canvas) {
    const w = canvas.width;
    const h = canvas.height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;

    // 四隅の平均色を背景色として推定
    const corners = [
        [0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1],
        [Math.floor(w / 2), 0], [0, Math.floor(h / 2)], [w - 1, Math.floor(h / 2)]
    ];
    let bgR = 0, bgG = 0, bgB = 0;
    corners.forEach(([cx, cy]) => {
        const idx = (cy * w + cx) * 4;
        bgR += data[idx];
        bgG += data[idx + 1];
        bgB += data[idx + 2];
    });
    bgR /= corners.length;
    bgG /= corners.length;
    bgB /= corners.length;

    const tol = 46;
    const visited = new Uint8Array(w * h);
    const queue = new Int32Array(w * h);
    let head = 0, tail = 0;

    const colorDist = (idx) => {
        const dr = data[idx] - bgR;
        const dg = data[idx + 1] - bgG;
        const db = data[idx + 2] - bgB;
        return Math.sqrt(dr * dr + dg * dg + db * db);
    };

    const tryPush = (x, y) => {
        if (x < 0 || x >= w || y < 0 || y >= h) return;
        const pos = y * w + x;
        if (visited[pos]) return;
        const idx = pos * 4;
        if (data[idx + 3] < 16 || colorDist(idx) <= tol) {
            visited[pos] = 1;
            queue[tail++] = pos;
        }
    };

    for (let x = 0; x < w; x++) {
        tryPush(x, 0);
        tryPush(x, h - 1);
    }
    for (let y = 0; y < h; y++) {
        tryPush(0, y);
        tryPush(w - 1, y);
    }

    while (head < tail) {
        const pos = queue[head++];
        data[pos * 4 + 3] = 0;
        const x = pos % w;
        const y = (pos - x) / w;
        tryPush(x + 1, y);
        tryPush(x - 1, y);
        tryPush(x, y + 1);
        tryPush(x, y - 1);
    }

    ctx.putImageData(imgData, 0, 0);
    return canvas.toDataURL('image/png');
}

function setAdminBgRemovalUI({ visible = false, text = '', pct = 0, done = false, showToggle = false }) {
    const box = document.getElementById('admin-bg-status-box');
    const textEl = document.getElementById('admin-bg-status-text');
    const pctEl = document.getElementById('admin-bg-status-pct');
    const trackEl = document.getElementById('admin-bg-progress-track');
    const fillEl = document.getElementById('admin-bg-progress-fill');
    const toggleBtn = document.getElementById('btn-admin-bg-toggle');
    const zone = document.getElementById('admin-upload-dropzone');
    const submitBtn = document.getElementById('btn-admin-submit-product');

    if (box) {
        box.style.display = visible ? 'flex' : 'none';
        box.classList.toggle('is-done', !!done);
    }
    if (textEl) textEl.textContent = text;
    if (pctEl) {
        pctEl.style.display = done ? 'none' : 'inline';
        pctEl.textContent = `${Math.max(0, Math.min(100, Math.round(pct)))}%`;
    }
    if (trackEl) trackEl.style.display = done ? 'none' : 'block';
    if (fillEl) fillEl.style.width = `${Math.max(0, Math.min(100, Math.round(pct)))}%`;
    if (toggleBtn) {
        toggleBtn.style.display = showToggle ? 'inline-block' : 'none';
        toggleBtn.textContent = AdminState.usingTransparentImage ? '元の画像を使う' : '背景透過画像に戻す';
    }
    if (zone) zone.classList.toggle('is-processing', !!AdminState.isRemovingBg);
    if (submitBtn) {
        submitBtn.disabled = !!AdminState.isRemovingBg;
        submitBtn.textContent = AdminState.isRemovingBg ? 'AI背景透過処理中...' : '新商品をストアに追加する';
    }
}

function toggleAdminTransparentPreview() {
    if (!AdminState.rawUploadedImageDataUrl || !AdminState.transparentUploadedImageDataUrl) return;
    AdminState.usingTransparentImage = !AdminState.usingTransparentImage;
    AdminState.uploadedImageDataUrl = AdminState.usingTransparentImage
        ? AdminState.transparentUploadedImageDataUrl
        : AdminState.rawUploadedImageDataUrl;
    setAdminBgRemovalUI({
        visible: true,
        text: AdminState.usingTransparentImage
            ? '✅ AI背景透過を適用中（透過PNG）'
            : '元の画像を表示中（背景透過オフ）',
        pct: 100,
        done: true,
        showToggle: true
    });
    updateAdminProductPreview();
}

async function runAdminAiBackgroundRemoval(rawDataUrl, onProgress) {
    // 1. 解析用に最大1024pxへ縮小してCanvas化
    const img = await loadImageElement(rawDataUrl);
    const nw = img.naturalWidth || img.width;
    const nh = img.naturalHeight || img.height;
    const scale = Math.min(1, 1024 / Math.max(nw, nh));
    const cw = Math.max(1, Math.round(nw * scale));
    const ch = Math.max(1, Math.round(nh * scale));
    const workCanvas = document.createElement('canvas');
    workCanvas.width = cw;
    workCanvas.height = ch;
    const ctx = workCanvas.getContext('2d', { willReadFrequently: true });
    ctx.clearRect(0, 0, cw, ch);
    ctx.drawImage(img, 0, 0, cw, ch);

    // すでに背景透過済みのPNGならそのまま余白トリミングのみ実施
    if (isImageAlreadyTransparent(workCanvas)) {
        if (onProgress) onProgress('透過済みPNGの余白を調整中...', 95);
        const trimmed = await trimTransparentBoundsToPngDataUrl(workCanvas.toDataURL('image/png'), 900);
        return { dataUrl: trimmed, mode: 'already_transparent' };
    }

    // 2. @imgly/background-removal（ブラウザ完結AI）を優先実行
    try {
        let removeBgFunc = window.imglyRemoveBackground;
        if (!removeBgFunc) {
            if (onProgress) onProgress('AI背景透過モジュールを読み込み中...', 10);
            const mod = await import('https://cdn.jsdelivr.net/npm/@imgly/background-removal/+esm');
            removeBgFunc = mod.removeBackground;
            window.imglyRemoveBackground = removeBgFunc;
            window.imglyAiReady = true;
        }
        const inputBlob = await canvasToBlob(workCanvas, 'image/png');
        const outBlob = await removeBgFunc(inputBlob || rawDataUrl, {
            model: 'small',
            progress: (key, current, total) => {
                if (total > 0 && onProgress) {
                    const pct = Math.min(95, Math.max(10, Math.round((current / total) * 90)));
                    const msg = (String(key).includes('model') || String(key).includes('onnx'))
                        ? 'AIモデルを読み込み中...'
                        : 'AIで服の背景を自動透過中...';
                    onProgress(msg, pct);
                }
            }
        });
        if (onProgress) onProgress('透過PNGの余白を整えています...', 96);
        const outDataUrl = await readBlobAsDataUrl(outBlob);
        const trimmed = await trimTransparentBoundsToPngDataUrl(outDataUrl, 900);
        return { dataUrl: trimmed, mode: 'ai' };
    } catch (aiErr) {
        console.warn('管理者AI背景透過フォールバック発動:', aiErr);
        if (onProgress) onProgress('高速背景透過（エッジ解析）を実行中...', 85);
        const fallbackUrl = removeBackgroundEdgeFloodFill(workCanvas);
        const trimmed = await trimTransparentBoundsToPngDataUrl(fallbackUrl, 900);
        return { dataUrl: trimmed, mode: 'fallback' };
    }
}

async function handleAdminProductImageSelect(e) {
    const file = e && e.target && e.target.files ? e.target.files[0] : null;
    if (!file) return;
    const jobId = ++AdminState.bgRemovalJobId;
    try {
        const rawDataUrl = await compressImageFileToDataUrl(file, 1024);
        if (jobId !== AdminState.bgRemovalJobId) return;

        AdminState.rawUploadedImageDataUrl = rawDataUrl;
        AdminState.transparentUploadedImageDataUrl = '';
        AdminState.uploadedImageDataUrl = rawDataUrl;
        AdminState.usingTransparentImage = true;
        AdminState.isRemovingBg = true;

        const nameLabel = document.getElementById('admin-upload-filename');
        if (nameLabel) nameLabel.textContent = `選択済み: ${file.name}`;
        // 商品名が未入力ならファイル名（拡張子なし）を自動セット
        const nameInput = document.getElementById('admin-prod-name');
        if (nameInput && !nameInput.value.trim()) {
            nameInput.value = file.name.replace(/\.[^/.]+$/, '').trim();
        }
        updateAdminProductPreview();
        setAdminBgRemovalUI({
            visible: true,
            text: '✨ AIで商品画像の背景を自動透過しています...',
            pct: 8,
            done: false,
            showToggle: false
        });

        const result = await runAdminAiBackgroundRemoval(rawDataUrl, (msg, pct) => {
            if (jobId !== AdminState.bgRemovalJobId) return;
            setAdminBgRemovalUI({
                visible: true,
                text: `✨ ${msg}`,
                pct,
                done: false,
                showToggle: false
            });
        });

        if (jobId !== AdminState.bgRemovalJobId) return;
        AdminState.isRemovingBg = false;
        AdminState.transparentUploadedImageDataUrl = result.dataUrl;
        AdminState.uploadedImageDataUrl = result.dataUrl;
        AdminState.usingTransparentImage = true;

        const doneMsg = result.mode === 'already_transparent'
            ? '✅ 透過済みPNGを検出しました（余白を自動調整）'
            : (result.mode === 'ai'
                ? '✅ AI背景透過が完了しました（透過PNG）'
                : '✅ 背景透過が完了しました（エッジ自動透過PNG）');

        setAdminBgRemovalUI({
            visible: true,
            text: doneMsg,
            pct: 100,
            done: true,
            showToggle: result.mode !== 'already_transparent'
        });
        updateAdminProductPreview();
    } catch (err) {
        if (jobId !== AdminState.bgRemovalJobId) return;
        AdminState.isRemovingBg = false;
        setAdminBgRemovalUI({ visible: false });
        showAdminToast(`⚠️ ${err.message || '画像の処理に失敗しました'}`);
    }
}

function getSelectedAdminProductImage() {
    return AdminState.uploadedImageDataUrl || '';
}

function updateAdminProductPreview() {
    const name = ((document.getElementById('admin-prod-name') || {}).value || '').trim() || '新商品名を入力してください';
    const nameEn = ((document.getElementById('admin-prod-name-en') || {}).value || '').trim() || 'New Collection Item';
    const gender = (document.getElementById('admin-prod-gender') || {}).value || 'MEN';
    const cat = (document.getElementById('admin-prod-category') || {}).value || 'TOPS';
    const price = Number((document.getElementById('admin-prod-price') || {}).value || 0);
    const isNew = !!(document.getElementById('admin-prod-is-new') || {}).checked;
    const isFeatured = !!(document.getElementById('admin-prod-is-featured') || {}).checked;
    const imgSrc = getSelectedAdminProductImage() || 'assets/images/men/オーバードレープダブルトレンチコート.png';

    const imgEl = document.getElementById('preview-prod-img');
    const catEl = document.getElementById('preview-prod-cat');
    const nameEl = document.getElementById('preview-prod-name');
    const nameEnEl = document.getElementById('preview-prod-name-en');
    const priceEl = document.getElementById('preview-prod-price');
    const badgeNew = document.getElementById('preview-badge-new');
    const badgeFeat = document.getElementById('preview-badge-featured');

    if (imgEl) imgEl.src = imgSrc;
    if (catEl) catEl.textContent = `${gender} / ${cat}`;
    if (nameEl) nameEl.textContent = name;
    if (nameEnEl) nameEnEl.textContent = nameEn;
    if (priceEl) priceEl.innerHTML = `¥${Math.max(0, price).toLocaleString()} <span class="price-tax">税込</span>`;
    if (badgeNew) badgeNew.style.display = isNew ? 'inline-block' : 'none';
    if (badgeFeat) {
        badgeFeat.style.display = isFeatured ? 'inline-block' : 'none';
        badgeFeat.style.top = isNew ? '38px' : '12px';
    }
}

function resetAdminProductForm() {
    const form = document.getElementById('admin-add-product-form');
    if (form) form.reset();
    AdminState.bgRemovalJobId++;
    AdminState.isRemovingBg = false;
    AdminState.uploadedImageDataUrl = '';
    AdminState.rawUploadedImageDataUrl = '';
    AdminState.transparentUploadedImageDataUrl = '';
    AdminState.usingTransparentImage = true;
    const fileInput = document.getElementById('admin-prod-file');
    if (fileInput) fileInput.value = '';
    const nameLabel = document.getElementById('admin-upload-filename');
    if (nameLabel) nameLabel.textContent = 'クリックまたはドラッグで商品画像を選択（PNG / JPG）';
    setAdminBgRemovalUI({ visible: false });
    updateAdminProductPreview();
}

async function handleAdminAddProduct(e) {
    if (e) e.preventDefault();
    if (AdminState.isRemovingBg) {
        showAdminToast('⏳ AI背景透過の処理完了まで少々お待ちください');
        return;
    }
    const name = ((document.getElementById('admin-prod-name') || {}).value || '').trim();
    const nameEn = ((document.getElementById('admin-prod-name-en') || {}).value || '').trim();
    const gender = (document.getElementById('admin-prod-gender') || {}).value || 'MEN';
    const category = (document.getElementById('admin-prod-category') || {}).value || 'TOPS';
    const price = Math.max(0, Math.round(Number((document.getElementById('admin-prod-price') || {}).value || 0)));
    const material = ((document.getElementById('admin-prod-material') || {}).value || '').trim();
    const sku = ((document.getElementById('admin-prod-sku') || {}).value || '').trim();
    const description = ((document.getElementById('admin-prod-desc') || {}).value || '').trim();
    const specsRaw = ((document.getElementById('admin-prod-specs') || {}).value || '').trim();
    const specs = specsRaw
        ? specsRaw.split(/\r?\n/).map(s => s.replace(/^[・\-*\s]+/, '').trim()).filter(Boolean)
        : [];
    const isNew = !!(document.getElementById('admin-prod-is-new') || {}).checked;
    const isFeatured = !!(document.getElementById('admin-prod-is-featured') || {}).checked;
    const image = getSelectedAdminProductImage();

    if (!name) {
        showAdminToast('⚠️ 商品名を入力してください');
        return;
    }
    if (!image) {
        showAdminToast('⚠️ 商品画像を選択してください');
        return;
    }

    const submitBtn = document.getElementById('btn-admin-submit-product');
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = '登録中...';
    }

    const payload = {
        name,
        nameEn: nameEn || name,
        gender,
        category,
        price,
        image,
        isNew,
        isFeatured,
        description: description || `${name}。洗練されたシルエットと着心地を兼ね備えた新作アイテムです。`,
        material: material || '綿 100%',
        sku,
        specs
    };

    try {
        let created = null;
        if (AdminState.backendOnline) {
            const apiBase = getAdminApiBaseUrl();
            const res = await fetch(`${apiBase}/api/admin/products`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify(payload)
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok || data.status !== 'success') {
                throw new Error(data.message || 'API保存エラー');
            }
            created = data.product ? {
                ...data.product,
                image: resolveAdminMediaUrl(data.product.image)
            } : null;
        } else {
            const maxId = getAllAdminProducts().reduce((mx, p) => Math.max(mx, Number(p.id) || 0), 100);
            const nextId = maxId + 1;
            created = {
                ...payload,
                id: nextId,
                sku: payload.sku || `MNK-2026-C${nextId}`,
                isCustom: true,
                createdAt: new Date().toLocaleString('ja-JP')
            };
        }

        AdminState.customProducts.unshift(created);
        if (created.isFeatured) {
            AdminState.featuredIds = [Number(created.id), ...AdminState.featuredIds.filter(id => id !== Number(created.id))].slice(0, 4);
            adminLsSet(ADMIN_LS_KEYS.FEATURED_IDS, AdminState.featuredIds);
        }
        adminLsSet(ADMIN_LS_KEYS.CUSTOM_PRODUCTS, AdminState.customProducts);

        resetAdminProductForm();
        renderAdminKpis();
        renderAdminCustomProducts();
        renderAdminFeaturedSlots();
        renderAdminFeaturedCatalog();
        showAdminToast(`✨ 新商品「${created.name}」をストアに追加しました`);
    } catch (err) {
        showAdminToast(`⚠️ 登録に失敗しました: ${err.message || '通信エラー'}`);
    } finally {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = '新商品をストアに追加する';
        }
    }
}

async function deleteAdminCustomProduct(productId) {
    const target = AdminState.customProducts.find(p => Number(p.id) === Number(productId));
    if (!target) return;
    if (!confirm(`追加商品「${target.name}」をストアから削除しますか？`)) return;

    try {
        if (AdminState.backendOnline) {
            const apiBase = getAdminApiBaseUrl();
            const res = await fetch(`${apiBase}/api/admin/products/${productId}`, {
                method: 'DELETE',
                credentials: 'include'
            });
            if (!res.ok) throw new Error('削除に失敗しました');
        }
        AdminState.customProducts = AdminState.customProducts.filter(p => Number(p.id) !== Number(productId));
        AdminState.featuredIds = AdminState.featuredIds.filter(id => Number(id) !== Number(productId));
        adminLsSet(ADMIN_LS_KEYS.CUSTOM_PRODUCTS, AdminState.customProducts);
        adminLsSet(ADMIN_LS_KEYS.FEATURED_IDS, AdminState.featuredIds);

        renderAdminKpis();
        renderAdminCustomProducts();
        renderAdminFeaturedSlots();
        renderAdminFeaturedCatalog();
        showAdminToast(`「${target.name}」を削除しました`);
    } catch (err) {
        showAdminToast(`⚠️ ${err.message || '削除に失敗しました'}`);
    }
}

function renderAdminCustomProducts() {
    const grid = document.getElementById('admin-custom-products-grid');
    if (!grid) return;

    if (!AdminState.customProducts || AdminState.customProducts.length === 0) {
        grid.innerHTML = `<div class="admin-empty-box">まだ管理画面から追加された新商品はありません。上のフォームから新商品を登録するとここに表示されます。</div>`;
        return;
    }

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
function setFeaturedCatalogFilter(filterKey) {
    AdminState.featuredFilter = filterKey;
    document.querySelectorAll('#admin-featured-filter-pills .filter-pill').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-feat-filter') === filterKey);
    });
    renderAdminFeaturedCatalog();
}

function toggleFeaturedProductSelection(productId) {
    const pid = Number(productId);
    const idx = AdminState.featuredIds.indexOf(pid);
    if (idx >= 0) {
        AdminState.featuredIds.splice(idx, 1);
    } else {
        if (AdminState.featuredIds.length >= 4) {
            showAdminToast('おすすめ商品は最大4着まで選択できます（入れ替えるには先に1つ外してください）');
            return;
        }
        AdminState.featuredIds.push(pid);
    }
    renderAdminKpis();
    renderAdminFeaturedSlots();
    renderAdminFeaturedCatalog();
}

function moveFeaturedProductOrder(index, delta) {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= AdminState.featuredIds.length) return;
    const arr = [...AdminState.featuredIds];
    const tmp = arr[index];
    arr[index] = arr[nextIdx];
    arr[nextIdx] = tmp;
    AdminState.featuredIds = arr;
    renderAdminFeaturedSlots();
    renderAdminFeaturedCatalog();
}

function resetFeaturedToDefault() {
    AdminState.featuredIds = [...DEFAULT_FEATURED_IDS];
    renderAdminKpis();
    renderAdminFeaturedSlots();
    renderAdminFeaturedCatalog();
    showAdminToast('おすすめ選択を初期の4着に戻しました（「変更をストアに保存」で確定します）');
}

async function saveAdminFeaturedProducts() {
    if (AdminState.featuredIds.length === 0) {
        showAdminToast('⚠️ おすすめ商品を1着以上選択してください');
        return;
    }

    const btn = document.getElementById('btn-save-featured');
    if (btn) {
        btn.disabled = true;
        btn.textContent = '保存中...';
    }

    try {
        if (AdminState.backendOnline) {
            const apiBase = getAdminApiBaseUrl();
            const res = await fetch(`${apiBase}/api/admin/featured`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ featured_ids: AdminState.featuredIds })
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok || data.status !== 'success') {
                throw new Error(data.message || '保存エラー');
            }
        }
        adminLsSet(ADMIN_LS_KEYS.FEATURED_IDS, AdminState.featuredIds);
        showAdminToast('✨ HOMEのおすすめ商品を更新しました！顧客サイトへ反映されます');
    } catch (err) {
        showAdminToast(`⚠️ 保存に失敗しました: ${err.message || '通信エラー'}`);
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.textContent = '変更をストアに保存';
        }
    }
}

function renderAdminFeaturedSlots() {
    const grid = document.getElementById('admin-featured-slots-grid');
    const counter = document.getElementById('admin-featured-counter');
    if (!grid) return;
    if (counter) counter.textContent = `${AdminState.featuredIds.length} / 4 選択中`;

    const allMap = new Map(getAllAdminProducts().map(p => [Number(p.id), p]));
    const html = [];
    for (let i = 0; i < 4; i++) {
        const pid = AdminState.featuredIds[i];
        const prod = pid ? allMap.get(Number(pid)) : null;
        if (!prod) {
            html.push(`
                <div class="admin-featured-slot-card is-empty">
                    <div>
                        <strong>PICK UP #${i + 1}</strong><br>
                        下の商品一覧から選択してください
                    </div>
                </div>
            `);
        } else {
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
    grid.innerHTML = html.join('');
}

function renderAdminFeaturedCatalog() {
    const grid = document.getElementById('admin-featured-catalog-grid');
    if (!grid) return;

    const filter = AdminState.featuredFilter || 'ALL';
    const kw = ((document.getElementById('admin-featured-search') || {}).value || '').trim().toLowerCase();

    const filtered = getAllAdminProducts().filter(p => {
        if (filter === 'MEN' || filter === 'WOMEN') {
            if (p.gender !== filter) return false;
        } else if (filter === 'OUTER' || filter === 'TOPS' || filter === 'BOTTOMS') {
            if (p.category !== filter) return false;
        }
        if (kw) {
            const hay = `${p.name || ''} ${p.nameEn || ''} ${p.sku || ''}`.toLowerCase();
            if (!hay.includes(kw)) return false;
        }
        return true;
    });

    if (filtered.length === 0) {
        grid.innerHTML = `<div class="admin-empty-box">条件に一致する商品がありません。</div>`;
        return;
    }

    grid.innerHTML = filtered.map(p => {
        const rankIdx = AdminState.featuredIds.indexOf(Number(p.id));
        const isPicked = rankIdx >= 0;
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
    }).join('');
}

// ==========================================================================
//  TAB 3: クーポン新規作成・配布
// ==========================================================================
function setAdminCouponPct(pct) {
    const input = document.getElementById('admin-coupon-pct');
    if (input) input.value = pct;
    document.querySelectorAll('.admin-pct-chip').forEach(btn => {
        btn.classList.toggle('active', btn.textContent.trim().startsWith(`${pct}%`));
    });
    updateAdminCouponPreview();
}

function generateRandomCouponCode() {
    const pct = Math.max(1, Math.min(90, Number((document.getElementById('admin-coupon-pct') || {}).value || 10)));
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let rand = '';
    for (let i = 0; i < 4; i++) {
        rand += chars[Math.floor(Math.random() * chars.length)];
    }
    const codeInput = document.getElementById('admin-coupon-code');
    if (codeInput) codeInput.value = `MNK${pct}${rand}`;
    updateAdminCouponPreview();
}

function updateAdminCouponPreview() {
    const name = ((document.getElementById('admin-coupon-name') || {}).value || '').trim() || 'スペシャル割引クーポン';
    const code = ((document.getElementById('admin-coupon-code') || {}).value || '').trim() || 'COUPON';
    const pct = Math.max(1, Math.min(90, Math.round(Number((document.getElementById('admin-coupon-pct') || {}).value || 10))));

    const rateEl = document.getElementById('preview-coupon-rate');
    const nameEl = document.getElementById('preview-coupon-name');
    const codeEl = document.getElementById('preview-coupon-code');
    if (rateEl) rateEl.textContent = `${pct}% OFF`;
    if (nameEl) nameEl.textContent = name;
    if (codeEl) codeEl.textContent = code;

    document.querySelectorAll('.admin-pct-chip').forEach(btn => {
        btn.classList.toggle('active', btn.textContent.trim().startsWith(`${pct}%`));
    });
}

function handleCouponTargetChange(mode) {
    const picker = document.getElementById('admin-user-picker');
    const allCard = document.getElementById('radio-card-target-all');
    const selCard = document.getElementById('radio-card-target-selected');
    if (allCard) allCard.classList.toggle('active', mode === 'all');
    if (selCard) selCard.classList.toggle('active', mode === 'selected');
    if (picker) picker.style.display = (mode === 'selected') ? 'block' : 'none';
}

function toggleSelectAllCouponUsers() {
    const boxes = Array.from(document.querySelectorAll('#admin-user-picker-list input[type="checkbox"]'));
    if (boxes.length === 0) return;
    const allChecked = boxes.every(b => b.checked);
    boxes.forEach(b => { b.checked = !allChecked; });
}

function renderAdminUserPicker() {
    const list = document.getElementById('admin-user-picker-list');
    if (!list) return;

    if (!AdminState.users || AdminState.users.length === 0) {
        list.innerHTML = `<div style="font-size:0.76rem; color:#777; padding:10px;">登録済み会員が見つかりません（全会員配布にすると今後のログイン時にも受け取れます）。</div>`;
        return;
    }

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

async function handleAdminDistributeCoupon(e) {
    if (e) e.preventDefault();
    const name = ((document.getElementById('admin-coupon-name') || {}).value || '').trim();
    const code = ((document.getElementById('admin-coupon-code') || {}).value || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    const pct = Math.max(1, Math.min(90, Math.round(Number((document.getElementById('admin-coupon-pct') || {}).value || 10))));
    const discountRate = Number((pct / 100).toFixed(2));
    const discountLabel = `${pct}% OFF`;
    const targetRadio = document.querySelector('input[name="coupon-target"]:checked');
    const targetType = targetRadio ? targetRadio.value : 'all';

    let selectedUserIds = [];
    if (targetType === 'selected') {
        selectedUserIds = Array.from(document.querySelectorAll('#admin-user-picker-list input[type="checkbox"]:checked'))
            .map(b => b.value);
        if (selectedUserIds.length === 0) {
            showAdminToast('⚠️ 配布する会員を1名以上選択してください');
            return;
        }
    }

    if (!name || !code) {
        showAdminToast('⚠️ クーポン名とクーポンコードを入力してください');
        return;
    }

    const btn = document.getElementById('btn-distribute-coupon');
    if (btn) {
        btn.disabled = true;
        btn.textContent = '配布中...';
    }

    try {
        let distributedCount = 0;
        if (AdminState.backendOnline) {
            const apiBase = getAdminApiBaseUrl();
            const res = await fetch(`${apiBase}/api/admin/coupons/distribute`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({
                    code,
                    name,
                    discount_pct: pct,
                    discount_rate: discountRate,
                    discount_label: discountLabel,
                    target_type: targetType,
                    user_ids: selectedUserIds
                })
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok || data.status !== 'success') {
                throw new Error(data.message || '配布に失敗しました');
            }
            distributedCount = Number((data.campaign && data.campaign.distributed_count) || 0);
            // デモアカウントやスマホ版でも受け取れるようローカル共通配布キューへもミラー保存します
            const globalPool = adminLsGet(ADMIN_LS_KEYS.DISTRIBUTED_COUPONS, []);
            globalPool.unshift({
                id: (data.campaign && data.campaign.id) || Date.now(),
                code,
                name,
                discount_rate: discountRate,
                discount_label: discountLabel,
                target_type: targetType,
                target_user_ids: selectedUserIds,
                created_at: new Date().toLocaleString('ja-JP')
            });
            adminLsSet(ADMIN_LS_KEYS.DISTRIBUTED_COUPONS, globalPool);
        } else {
            // ローカル保存モードでも顧客側のお会計・マイページへ即時反映されるよう配布保存します
            const createdAt = new Date().toLocaleString('ja-JP');
            const targetUsers = (targetType === 'selected')
                ? AdminState.users.filter(u => selectedUserIds.includes(String(u.id)))
                : AdminState.users;

            targetUsers.forEach(u => {
                const key = `manekin_ls_coupons_${u.id}`;
                const list = adminLsGet(key, []);
                if (!list.some(c => c && c.code === code && !c.is_used)) {
                    list.unshift({
                        id: Date.now() + Math.floor(Math.random() * 1000),
                        code,
                        name,
                        discount_rate: discountRate,
                        discount_label: discountLabel,
                        is_used: 0,
                        created_at: createdAt
                    });
                    adminLsSet(key, list);
                    distributedCount++;
                }
            });

            // 全会員配布の場合は未読込・新規ログイン会員にも自動配布できるよう共通配布キューへ保存
            const globalPool = adminLsGet(ADMIN_LS_KEYS.DISTRIBUTED_COUPONS, []);
            globalPool.unshift({
                id: Date.now(),
                code,
                name,
                discount_rate: discountRate,
                discount_label: discountLabel,
                target_type: targetType,
                target_user_ids: selectedUserIds,
                created_at: createdAt
            });
            adminLsSet(ADMIN_LS_KEYS.DISTRIBUTED_COUPONS, globalPool);

            const lsCampaigns = adminLsGet(ADMIN_LS_KEYS.COUPON_CAMPAIGNS, []);
            lsCampaigns.unshift({
                id: Date.now(),
                code,
                name,
                discount_rate: discountRate,
                discount_label: discountLabel,
                target_type: targetType,
                distributed_count: distributedCount || (targetType === 'all' ? Math.max(1, targetUsers.length) : selectedUserIds.length),
                used_count: 0,
                created_at: createdAt
            });
            adminLsSet(ADMIN_LS_KEYS.COUPON_CAMPAIGNS, lsCampaigns);
        }

        await refreshAdminCouponsAndUsers();
        generateRandomCouponCode();
        showAdminToast(`🎉 クーポン「${code}（${discountLabel}）」を配布しました（${distributedCount}名）`);
    } catch (err) {
        showAdminToast(`⚠️ ${err.message || 'クーポン配布に失敗しました'}`);
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.textContent = 'クーポンを作成して配布する';
        }
    }
}

async function deleteAdminCouponCampaign(campaignId) {
    const target = AdminState.campaigns.find(c => Number(c.id) === Number(campaignId));
    if (!target) return;
    if (!confirm(`クーポン「${target.name} (${target.code})」を削除しますか？（未使用の配布分も取り消されます）`)) return;

    try {
        const targetCodeUpper = String(target.code || '').trim().toUpperCase();
        if (AdminState.backendOnline) {
            const apiBase = getAdminApiBaseUrl();
            const res = await fetch(`${apiBase}/api/admin/coupons/${campaignId}`, {
                method: 'DELETE',
                credentials: 'include'
            });
            if (!res.ok) throw new Error('削除に失敗しました');
        } else {
            const lsCampaigns = adminLsGet(ADMIN_LS_KEYS.COUPON_CAMPAIGNS, [])
                .filter(c => Number(c.id) !== Number(campaignId));
            adminLsSet(ADMIN_LS_KEYS.COUPON_CAMPAIGNS, lsCampaigns);
        }

        // MySQL連携中／ローカル保存モード問わず、同一ブラウザ内のテストアカウント・ローカル会員保有分からも確実に削除します
        const globalPool = adminLsGet(ADMIN_LS_KEYS.DISTRIBUTED_COUPONS, [])
            .filter(c => String((c && c.code) || '').trim().toUpperCase() !== targetCodeUpper);
        adminLsSet(ADMIN_LS_KEYS.DISTRIBUTED_COUPONS, globalPool);

        try {
            const lsKeys = [];
            for (let i = 0; i < localStorage.length; i++) {
                const k = localStorage.key(i);
                if (k && k.startsWith('manekin_ls_coupons_')) lsKeys.push(k);
            }
            lsKeys.forEach(key => {
                const list = adminLsGet(key, []).filter(c => !(c && String(c.code || '').trim().toUpperCase() === targetCodeUpper && !c.is_used));
                adminLsSet(key, list);
            });
        } catch (_) { }

        await refreshAdminCouponsAndUsers();
        showAdminToast(`クーポン「${target.code}」を削除しました`);
    } catch (err) {
        showAdminToast(`⚠️ ${err.message || '削除に失敗しました'}`);
    }
}

function renderAdminCouponHistory() {
    const list = document.getElementById('admin-coupon-history-list');
    if (!list) return;

    if (!AdminState.campaigns || AdminState.campaigns.length === 0) {
        list.innerHTML = `<div class="admin-empty-box">まだ配布したクーポンはありません。左のフォームから新規作成・配布してください。</div>`;
        return;
    }

    list.innerHTML = AdminState.campaigns.map(c => {
        const targetLabel = c.target_type === 'selected' ? '指定会員へ配布' : '全会員へ一斉配布';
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
    }).join('');
}

// ドラッグ＆ドロップ画像アップロード対応
function setupAdminDropzone() {
    const zone = document.getElementById('admin-upload-dropzone');
    if (!zone) return;
    ['dragenter', 'dragover'].forEach(ev => {
        zone.addEventListener(ev, (e) => {
            e.preventDefault();
            zone.classList.add('is-dragover');
        });
    });
    ['dragleave', 'drop'].forEach(ev => {
        zone.addEventListener(ev, (e) => {
            e.preventDefault();
            zone.classList.remove('is-dragover');
        });
    });
    zone.addEventListener('drop', (e) => {
        const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        if (file) {
            handleAdminProductImageSelect({ target: { files: [file] } });
        }
    });
}

document.addEventListener('DOMContentLoaded', async () => {
    setupAdminDropzone();
    const initialHash = (window.location.hash || '').replace('#', '');
    if (['products', 'featured', 'coupons'].includes(initialHash)) {
        switchAdminTab(initialHash);
    }
    await loadAdminAllData();
});
