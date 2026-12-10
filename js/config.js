// ==========================================================================
//  MANEKIN FASHION - フロントエンド環境接続設定 (js/config.js)
//  ・ローカル開発（XAMPP / localhost:8080）と外部クラウド公開（Render / Railway /
//    VPS / GitHub Pages＋外部API）のAPI接続先を1か所で統一管理します。
// ==========================================================================

(function (global) {
    const defaultConfig = {
        /**
         * バックエンド Flask API のベース URL（末尾スラッシュなし）
         * - 空文字 ''（既定）: 自動判定
         *     * Flask が HTML と API を同一ドメインで配信している場合（Render / Railway / VPS / :8080）→ 同一オリジン ''
         *     * XAMPP（Apache ポート80等）から開いている場合 → http://<現在のホスト名>:8080
         * - 別ドメイン構成（例: フロントを GitHub Pages、API を Render に置く場合）:
         *     * 'https://your-manekin-api.onrender.com' のように指定してください
         */
        API_BASE_URL: ''
    };

    global.MANEKIN_CONFIG = Object.assign({}, defaultConfig, global.MANEKIN_CONFIG || {});

    /**
     * 現在環境に応じたバックエンド API のベース URL を返します。
     */
    global.getManekinApiBaseUrl = function getManekinApiBaseUrl() {
        const configured = (global.MANEKIN_CONFIG && typeof global.MANEKIN_CONFIG.API_BASE_URL === 'string')
            ? global.MANEKIN_CONFIG.API_BASE_URL.trim().replace(/\/+$/, '')
            : '';
        if (configured) {
            return configured;
        }
        try {
            const loc = global.location;
            if (loc && loc.protocol !== 'file:' && (loc.port === '8080' || loc.protocol === 'https:' || global.__MANEKIN_API_ORIGIN__ === 'self')) {
                return '';
            }
            const host = (loc && loc.protocol !== 'file:' && loc.hostname) ? loc.hostname : '127.0.0.1';
            return `http://${host}:8080`;
        } catch (_) {
            return 'http://127.0.0.1:8080';
        }
    };

    /**
     * 外部APIサーバー（明示的な API_BASE_URL）が設定されているかを返します。
     */
    global.hasExplicitManekinApiBaseUrl = function hasExplicitManekinApiBaseUrl() {
        return !!(global.MANEKIN_CONFIG && typeof global.MANEKIN_CONFIG.API_BASE_URL === 'string' && global.MANEKIN_CONFIG.API_BASE_URL.trim());
    };

    /**
     * DB配信画像（api/images/custom/...）等を、XAMPP経由・別ドメイン経由でも正しく表示できるURLに解決します。
     */
    global.resolveManekinMediaUrl = function resolveManekinMediaUrl(rawUrl) {
        if (!rawUrl || typeof rawUrl !== 'string') return '';
        const trimmed = rawUrl.trim();
        if (!trimmed) return '';
        if (/^(data:|blob:|https?:\/\/)/i.test(trimmed)) {
            return trimmed;
        }
        if (trimmed.startsWith('api/') || trimmed.startsWith('/api/')) {
            const base = global.getManekinApiBaseUrl();
            const path = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
            return base ? `${base}${path}` : path;
        }
        return trimmed;
    };
})(typeof window !== 'undefined' ? window : globalThis);
